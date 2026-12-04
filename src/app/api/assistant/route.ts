import { z } from "zod";
import { supabaseServer } from "@/lib/supabase/server";
import { anthropic, DEFAULT_MODEL, sse } from "@/lib/agent";
import { rateLimit } from "@/lib/ratelimit";
import { BRAINS } from "@/lib/brains";

export const maxDuration = 60;
const Body = z.object({ conversationId: z.string().uuid().nullable(), message: z.string().min(1).max(8000) });
const SYSTEM = `You are the Veltrix AI Assistant. Help users build AI agents: configure brains, write system instructions, choose integrations, design workflows, troubleshoot errors.
Veltrix concepts: Agents have a name, instructions, model, temperature, max iterations and "brains" (capabilities). "ALL BRAINS" gives an agent every brain; "Custom Brains" lets users pick. Brains marked needs_setup do nothing until the user connects the service.
Available brains: ${BRAINS.map((b) => `${b.name} [${b.kind}]`).join(", ")}.
Be concise, use Markdown, and be honest about what is and isn't configured.`;

export async function POST(req: Request) {
  const sb = supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  if (!rateLimit(`asst:${user.id}`, 20)) return new Response("Too many requests", { status: 429 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new Response("Invalid input", { status: 400 });
  const { message } = parsed.data; let { conversationId } = parsed.data;
  return sse(async (emit) => {
    if (!conversationId) {
      const { data } = await sb.from("conversations").insert({ user_id: user.id, agent_id: null, title: message.slice(0, 60) }).select("id").single();
      conversationId = data!.id;
    }
    emit({ type: "conversation", id: conversationId });
    const { data: prev } = await sb.from("messages").select("role,content").eq("conversation_id", conversationId).order("created_at").limit(40);
    await sb.from("messages").insert({ conversation_id: conversationId, user_id: user.id, role: "user", content: message });
    const msgs = [...(prev ?? []).map((m) => ({ role: m.role as "user" | "assistant", content: m.content })), { role: "user" as const, content: message }];
    let text = "";
    const stream = anthropic().messages.stream({ model: DEFAULT_MODEL(), max_tokens: 1500, system: SYSTEM, messages: msgs });
    stream.on("text", (t) => { text += t; emit({ type: "text", text: t }); });
    await stream.finalMessage();
    await sb.from("messages").insert({ conversation_id: conversationId, user_id: user.id, role: "assistant", content: text });
  });
}
