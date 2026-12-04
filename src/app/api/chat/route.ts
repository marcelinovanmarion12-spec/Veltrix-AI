import { z } from "zod";
import { supabaseServer } from "@/lib/supabase/server";
import { runAgent, sse, type AgentCfg } from "@/lib/agent";
import { rateLimit } from "@/lib/ratelimit";

export const maxDuration = 60;
const Body = z.object({ agentId: z.string().uuid(), conversationId: z.string().uuid().nullable(), message: z.string().min(1).max(8000) });

export async function POST(req: Request) {
  const sb = supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  if (!rateLimit(`chat:${user.id}`, 20)) return new Response("Too many requests", { status: 429 });
  if (!process.env.ANTHROPIC_API_KEY) return new Response("ANTHROPIC_API_KEY is not set on the server", { status: 500 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new Response("Invalid input", { status: 400 });
  const { agentId, message } = parsed.data; let { conversationId } = parsed.data;

  // RLS guarantees the agent belongs to this user
  const { data: agent } = await sb.from("agents").select("*").eq("id", agentId).single();
  if (!agent) return new Response("Agent not found", { status: 404 });

  return sse(async (emit) => {
    if (!conversationId) {
      const { data } = await sb.from("conversations").insert({ user_id: user.id, agent_id: agentId, title: message.slice(0, 60) }).select("id").single();
      conversationId = data!.id;
    }
    emit({ type: "conversation", id: conversationId });
    const { data: prev } = await sb.from("messages").select("role,content").eq("conversation_id", conversationId).order("created_at").limit(40);
    await sb.from("messages").insert({ conversation_id: conversationId, user_id: user.id, role: "user", content: message });
    const history = [...(prev ?? []).map((m) => ({ role: m.role as "user" | "assistant", content: m.content })), { role: "user" as const, content: message }];
    try {
      const { text, used } = await runAgent(agent as AgentCfg, history, user.id, emit);
      await sb.from("messages").insert({ conversation_id: conversationId, user_id: user.id, role: "assistant", content: text || "(no response)", tools_used: used });
      await sb.from("execution_logs").insert({ user_id: user.id, kind: "agent", ref_id: agentId, name: agent.name, status: "success", detail: used.map((u) => u.name).join(", ") || "no tools" });
    } catch (e: any) {
      await sb.from("execution_logs").insert({ user_id: user.id, kind: "agent", ref_id: agentId, name: agent.name, status: "error", detail: e.message });
      throw e;
    }
  });
}
