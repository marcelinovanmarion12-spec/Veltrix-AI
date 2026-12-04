import { z } from "zod";
import { supabaseServer } from "@/lib/supabase/server";
import { anthropic, DEFAULT_MODEL, runAgent, type AgentCfg } from "@/lib/agent";
import { rateLimit } from "@/lib/ratelimit";

export const maxDuration = 60;
const Body = z.object({ workflowId: z.string().uuid(), input: z.string().max(4000).default("") });

// Executes nodes in order following edges from the trigger. Node types: trigger, agent, condition, notify
export async function POST(req: Request) {
  const sb = supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  if (!rateLimit(`wf:${user.id}`, 10)) return Response.json({ error: "Too many requests" }, { status: 429 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ error: "Invalid input" }, { status: 400 });
  const { data: wf } = await sb.from("workflows").select("*").eq("id", p.data.workflowId).single();
  if (!wf) return Response.json({ error: "Workflow not found" }, { status: 404 });

  const log: string[] = []; let current = p.data.input; let status = "success";
  const nodes: any[] = wf.nodes, edges: any[] = wf.edges;
  let node: any = nodes.find((n) => n.data?.kind === "trigger");
  if (!node) return Response.json({ error: "Add a Trigger node first" }, { status: 400 });
  const seen = new Set<string>();
  try {
    while (node && !seen.has(node.id) && seen.size < 25) {
      seen.add(node.id); const d = node.data ?? {}; log.push(`▶ ${d.label ?? d.kind}`);
      let nextHandle: string | undefined;
      if (d.kind === "agent" && d.agentId) {
        const { data: agent } = await sb.from("agents").select("*").eq("id", d.agentId).single();
        if (!agent) throw new Error("Agent for node not found");
        const r = await runAgent(agent as AgentCfg, [{ role: "user", content: `${d.prompt ? d.prompt + "\n\n" : ""}${current}` }], user.id, () => {});
        current = r.text; log.push(`  agent output: ${current.slice(0, 200)}`);
      } else if (d.kind === "condition") {
        const ok = current.toLowerCase().includes(String(d.contains ?? "").toLowerCase());
        nextHandle = ok ? "yes" : "no"; log.push(`  contains "${d.contains}"? ${ok}`);
      } else if (d.kind === "notify") {
        const { runTool } = await import("@/lib/tools");
        log.push("  " + (await runTool("send_notification", { provider: d.provider ?? "slack", message: current }, { userId: user.id, agentId: "" })));
      }
      const edge = edges.find((e) => e.source === node.id && (!nextHandle || e.sourceHandle === nextHandle || !e.sourceHandle));
      node = edge ? nodes.find((n) => n.id === edge.target) : null;
    }
  } catch (e: any) { status = "error"; log.push(`✖ ${e.message}`); }
  void anthropic; void DEFAULT_MODEL;
  await sb.from("execution_logs").insert({ user_id: user.id, kind: "workflow", ref_id: wf.id, name: wf.name, status, detail: log.join("\n") });
  return Response.json({ status, log });
}
