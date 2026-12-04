import type Anthropic from "@anthropic-ai/sdk";
import { decrypt } from "./crypto";
import { supabaseServer } from "./supabase/server";

type Ctx = { userId: string; agentId: string };
const MAX = 6000;

// Block private/local addresses (basic SSRF protection)
function safeUrl(raw: string) {
  const u = new URL(raw);
  if (u.protocol !== "https:") throw new Error("Only https:// URLs are allowed");
  const h = u.hostname;
  if (h === "localhost" || /^(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h) || h.endsWith(".internal") || h === "[::1]")
    throw new Error("Private addresses are blocked");
  return u;
}
function calc(expr: string) {
  if (!/^[0-9+\-*/().%^\s,eE]+$/.test(expr)) throw new Error("Only numbers and + - * / ^ % ( ) are allowed");
  // eslint-disable-next-line no-new-func
  const v = Function(`"use strict"; return (${expr.replace(/\^/g, "**")});`)();
  if (typeof v !== "number" || !isFinite(v)) throw new Error("Not a finite number");
  return String(v);
}

export const TOOL_DEFS: Record<string, Anthropic.Tool[]> = {
  calculator: [{ name: "calculator", description: "Evaluate a math expression.", input_schema: { type: "object", properties: { expression: { type: "string" } }, required: ["expression"] } }],
  web_research: [{ name: "web_research", description: "Search the web for current information.", input_schema: { type: "object", properties: { query: { type: "string" } }, required: ["query"] } }],
  memory: [
    { name: "memory_store", description: "Save a fact to long-term memory.", input_schema: { type: "object", properties: { key: { type: "string" }, value: { type: "string" } }, required: ["key", "value"] } },
    { name: "memory_recall", description: "Recall saved facts matching a keyword (empty = all).", input_schema: { type: "object", properties: { keyword: { type: "string" } } } },
  ],
  api_connector: [{ name: "api_connector", description: "HTTP GET a public HTTPS API and return the response text.", input_schema: { type: "object", properties: { url: { type: "string" } }, required: ["url"] } }],
  web_scraper: [{ name: "web_scraper", description: "Fetch a public web page and return its visible text.", input_schema: { type: "object", properties: { url: { type: "string" } }, required: ["url"] } }],
  notifications: [{ name: "send_notification", description: "Send a message via the user's connected Slack or Discord webhook.", input_schema: { type: "object", properties: { provider: { type: "string", enum: ["slack", "discord"] }, message: { type: "string" } }, required: ["provider", "message"] } }],
};

export async function runTool(name: string, input: any, ctx: Ctx): Promise<string> {
  try {
    switch (name) {
      case "calculator": return calc(String(input.expression));
      case "web_research": {
        const key = process.env.TAVILY_API_KEY;
        if (!key) return "[DEMO MODE] Web Research is not configured (no TAVILY_API_KEY). No real search was performed. Tell the user.";
        const r = await fetch("https://api.tavily.com/search", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` }, body: JSON.stringify({ query: String(input.query), max_results: 5, include_answer: true }) });
        if (!r.ok) return `Search failed (${r.status})`;
        const d = await r.json();
        return (`Answer: ${d.answer ?? "n/a"}\n` + (d.results ?? []).map((x: any) => `- ${x.title} (${x.url}): ${x.content}`).join("\n")).slice(0, MAX);
      }
      case "memory_store": {
        const sb = supabaseServer();
        const { error } = await sb.from("memories").insert({ user_id: ctx.userId, agent_id: ctx.agentId, key: String(input.key).slice(0, 200), value: String(input.value).slice(0, 2000) });
        return error ? `Error: ${error.message}` : "Saved.";
      }
      case "memory_recall": {
        const sb = supabaseServer();
        let q = sb.from("memories").select("key,value").eq("agent_id", ctx.agentId).limit(20);
        if (input.keyword) q = q.ilike("key", `%${String(input.keyword).replace(/[%_]/g, "")}%`);
        const { data } = await q;
        return data?.length ? data.map((m) => `${m.key}: ${m.value}`).join("\n") : "No memories found.";
      }
      case "api_connector":
      case "web_scraper": {
        const u = safeUrl(String(input.url));
        const r = await fetch(u, { redirect: "error", signal: AbortSignal.timeout(10_000), headers: { "User-Agent": "VeltrixBot/1.0" } });
        let t = await r.text();
        if (name === "web_scraper") t = t.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<[^>]+>/g, " ").replace(/\s+/g, " ");
        return t.slice(0, MAX);
      }
      case "send_notification": {
        const sb = supabaseServer();
        const { data } = await sb.from("integrations").select("config_encrypted").eq("provider", input.provider).eq("status", "connected").maybeSingle();
        if (!data?.config_encrypted) return `${input.provider} is not connected. Ask the user to connect it in Integrations.`;
        const url = JSON.parse(decrypt(data.config_encrypted)).url as string;
        const body = input.provider === "slack" ? { text: String(input.message) } : { content: String(input.message) };
        const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
        return r.ok ? "Notification sent." : `Failed (${r.status})`;
      }
    }
    return `Unknown tool ${name}`;
  } catch (e: any) { return `Tool error: ${e.message}`; }
}
