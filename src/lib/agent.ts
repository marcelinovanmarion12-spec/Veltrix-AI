import Anthropic from "@anthropic-ai/sdk";
import { BRAINS, brainById } from "./brains";
import { TOOL_DEFS, runTool } from "./tools";

export const anthropic = () => new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
export const DEFAULT_MODEL = () => process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";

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
// Runs the tool loop, streaming text and tool events. Returns final text and tools used.
export async function runAgent(a: AgentCfg, history: Anthropic.MessageParam[], userId: string, emit: Emit) {
  const client = anthropic(); const tools = buildTools(a); const system = buildSystem(a);
  const msgs = [...history]; const used: { name: string; input: unknown; result: string }[] = []; let text = "";
  for (let i = 0; i < Math.min(Math.max(a.max_iterations, 1), 15); i++) {
    const stream = client.messages.stream({ model: a.model, max_tokens: 2048, temperature: a.temperature, system, messages: msgs, ...(tools.length ? { tools } : {}) });
    stream.on("text", (t) => { text += t; emit({ type: "text", text: t }); });
    const final = await stream.finalMessage();
    if (final.stop_reason !== "tool_use") break;
    msgs.push({ role: "assistant", content: final.content });
    const results: Anthropic.ToolResultBlockParam[] = [];
    for (const b of final.content) if (b.type === "tool_use") {
      emit({ type: "tool_start", name: b.name, input: b.input });
      const result = await runTool(b.name, b.input, { userId, agentId: a.id });
      used.push({ name: b.name, input: b.input, result: result.slice(0, 500) });
      emit({ type: "tool_result", name: b.name, result: result.slice(0, 300) });
      results.push({ type: "tool_result", tool_use_id: b.id, content: result });
    }
    msgs.push({ role: "user", content: results });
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
