import type Anthropic from "@anthropic-ai/sdk";
import { BRAINS, brainById } from "./brains";
import { TOOL_DEFS, runTool } from "./tools";

// Works with any OpenAI-compatible provider: Google Gemini, OpenRouter, Google Gemini, OpenAI, Ollama...
const BASE = () => (process.env.AI_BASE_URL || "https://generativelanguage.googleapis.com/v1beta/openai").replace(/\/$/, "");
export const DEFAULT_MODEL = () => process.env.AI_MODEL || "gemini-2.5-flash";
const pickModel = (m?: string) => (!m || m === "default" || /^(claude|llama)/.test(m) ? DEFAULT_MODEL() : m);

export type AgentCfg = { id: string; name: string; system_prompt: string; model: string; temperature: number; max_iterations: number; brain_mode: string; brains: string[]; memory_enabled: boolean };

export function resolveBrains(a: AgentCfg) {
  const ids = a.brain_mode === "all" ? BRAINS.map((b) => b.id) : a.brains;
  return ids.map(brainById).filter(Boolean) as typeof BRAINS;
}
export function buildSystem(a: AgentCfg) {
  const brains = resolveBrains(a);
  const skills = brains.filter((b) => b.kind === "skill").map((b) => `- ${b.name}: ${b.skill}`).join("\n");
  const unavailable = brains.filter((b) => b.kind === "service").map((b) => b.name).join(", ");
  return `${a.system_prompt || `You are ${a.name}, a helpful AI agent.`}

You are "${a.name}", built on Veltrix AI. Enabled capabilities:
${skills || "(no skill brains)"}
Enabled tools are provided via function calling; use them when they help and say which you used.
${unavailable ? `These capabilities are selected but NOT connected, so you cannot perform them: ${unavailable}. If asked, say so honestly.` : ""}
If a tool result begins with [DEMO MODE], tell the user the feature is not configured. Never invent tool results.`;
}
export function buildTools(a: AgentCfg): Anthropic.Tool[] {
  const ids = new Set(resolveBrains(a).map((b) => b.id));
  const tools = [...ids].flatMap((id) => TOOL_DEFS[id] ?? []);
  if (!a.memory_enabled) return tools.filter((t) => !t.name.startsWith("memory"));
  return tools;
}

type Emit = (e: Record<string, unknown>) => void;
type ToolCall = { id: string; name: string; args: string };

// Streams one chat completion. Calls onText for each text piece. Returns text + tool calls.
export async function llmStream(opts: { model?: string; temperature?: number; messages: any[]; tools?: any[]; maxTokens?: number }, onText: (t: string) => void) {
  const key = process.env.AI_API_KEY;
  if (!key) throw new Error("AI_API_KEY is not set on the server. Add it in your Vercel environment variables.");
  const body: any = { model: pickModel(opts.model), temperature: opts.temperature ?? 0.7, max_tokens: opts.maxTokens ?? 2048, stream: true, messages: opts.messages };
  if (opts.tools?.length) { body.tools = opts.tools.map((t) => ({ type: "function", function: { name: t.name, description: t.description, parameters: t.input_schema } })); body.tool_choice = "auto"; }
  const res = await fetch(`${BASE()}/chat/completions`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` }, body: JSON.stringify(body) });
  if (!res.ok || !res.body) throw new Error(`AI provider error ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const reader = res.body.getReader(); const dec = new TextDecoder(); let buf = ""; let text = ""; const calls: Record<number, ToolCall> = {};
  for (;;) {
    const { done, value } = await reader.read(); if (done) break;
    buf += dec.decode(value, { stream: true }); const lines = buf.split("\n"); buf = lines.pop()!;
    for (const line of lines) {
      if (!line.startsWith("data:")) continue; const data = line.slice(5).trim(); if (!data || data === "[DONE]") continue;
      let j: any; try { j = JSON.parse(data); } catch { continue; }
      const d = j.choices?.[0]?.delta; if (!d) continue;
      if (d.content) { text += d.content; onText(d.content); }
      for (const tc of d.tool_calls ?? []) {
        const c = (calls[tc.index ?? 0] ??= { id: "", name: "", args: "" });
        if (tc.id) c.id = tc.id; if (tc.function?.name) c.name += tc.function.name; if (tc.function?.arguments) c.args += tc.function.arguments;
      }
    }
  }
  return { text, toolCalls: Object.values(calls).filter((c) => c.name) };
}

export async function runAgent(a: AgentCfg, history: { role: "user" | "assistant"; content: string }[], userId: string, emit: Emit) {
  const tools = buildTools(a); const msgs: any[] = [{ role: "system", content: buildSystem(a) }, ...history];
  const used: { name: string; input: unknown; result: string }[] = []; let text = "";
  for (let i = 0; i < Math.min(Math.max(a.max_iterations, 1), 15); i++) {
    const r = await llmStream({ model: a.model, temperature: Number(a.temperature), messages: msgs, tools }, (t) => { text += t; emit({ type: "text", text: t }); });
    if (!r.toolCalls.length) break;
    msgs.push({ role: "assistant", content: r.text || null, tool_calls: r.toolCalls.map((c) => ({ id: c.id || `call_${c.name}`, type: "function", function: { name: c.name, arguments: c.args || "{}" } })) });
    for (const c of r.toolCalls) {
      let input: any = {}; try { input = JSON.parse(c.args || "{}"); } catch {}
      emit({ type: "tool_start", name: c.name, input });
      const result = await runTool(c.name, input, { userId, agentId: a.id });
      used.push({ name: c.name, input, result: result.slice(0, 500) });
      emit({ type: "tool_result", name: c.name, result: result.slice(0, 300) });
      msgs.push({ role: "tool", tool_call_id: c.id || `call_${c.name}`, content: result });
    }
  }
  return { text, used };
}

export function sse(fn: (emit: Emit) => Promise<void>) {
  const enc = new TextEncoder();
  return new Response(new ReadableStream({
    async start(c) {
      const emit: Emit = (e) => c.enqueue(enc.encode(`data: ${JSON.stringify(e)}\n\n`));
      try { await fn(emit); } catch (e: any) { emit({ type: "error", message: e.message ?? "Unknown error" }); }
      emit({ type: "done" }); c.close();
    },
  }), { headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform" } });
}
