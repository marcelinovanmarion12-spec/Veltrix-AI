import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
import { resolveBrains, buildTools, type AgentCfg } from "@/lib/agent";
import { brainStatus } from "@/lib/brains";
import ChatBox from "@/components/ChatBox";
import Icon from "@/components/Icon";

export const dynamic = "force-dynamic";
export default async function Preview({ params, searchParams }: { params: { id: string }; searchParams: { c?: string } }) {
  const sb = supabaseServer();
  const { data: agent } = await sb.from("agents").select("*").eq("id", params.id).single();
  if (!agent) return <div className="glass p-8">Agent not found. <Link href="/dashboard/agents" className="underline">Back to agents</Link></div>;
  const brains = resolveBrains(agent as AgentCfg); const toolNames = buildTools(agent as AgentCfg).map((t) => t.name);
  const env = { TAVILY_API_KEY: process.env.TAVILY_API_KEY };
  const { data: convs } = await sb.from("conversations").select("id,title").eq("agent_id", agent.id).order("created_at", { ascending: false }).limit(15);
  let initial: any[] = [];
  if (searchParams.c) { const { data } = await sb.from("messages").select("role,content,tools_used").eq("conversation_id", searchParams.c).order("created_at");
    initial = (data ?? []).map((m) => ({ role: m.role, content: m.content, tools: (m.tools_used ?? []).map((t: any) => ({ name: t.name, status: "done", result: t.result })) })); }
  return (
    <div className="grid grid-cols-[240px_1fr] gap-4 h-[calc(100vh-3rem)]">
      <aside className="glass p-4 overflow-y-auto space-y-3">
        <Link href={`/dashboard/agents/${agent.id}`} className="text-sm text-violet-300">← Edit agent</Link>
        <div className="flex items-center gap-2"><Icon name={agent.icon} className="text-violet-300" /><h1 className="font-semibold">{agent.name}</h1></div>
        <div><div className="text-xs text-violet-200/70 mb-1">Capabilities ({agent.brain_mode === "all" ? "ALL BRAINS" : "custom"})</div>
          {brains.map((b) => <div key={b.id} className="text-xs flex justify-between py-0.5"><span>{b.name}</span><span className={brainStatus(b, env) === "ready" ? "text-emerald-300" : brainStatus(b, env) === "demo" ? "text-amber-300" : "text-rose-300"}>{brainStatus(b, env).replace("_", " ")}</span></div>)}</div>
        <div className="text-xs text-violet-200/70">Callable tools: {toolNames.join(", ") || "none"}</div>
        <div><div className="text-xs text-violet-200/70 mb-1">Conversations</div>
          <Link href={`/dashboard/agents/${agent.id}/preview`} className="block text-sm text-violet-300 py-0.5">+ New</Link>
          {convs?.map((c) => <Link key={c.id} href={`?c=${c.id}`} className="block text-sm truncate py-0.5 hover:text-violet-300">{c.title}</Link>)}</div>
      </aside>
      <div className="glass p-3 min-h-0"><ChatBox key={searchParams.c ?? "new"} endpoint="/api/chat" extra={{ agentId: agent.id }} initial={initial} initialConversation={searchParams.c ?? null} placeholder={`Chat with ${agent.name}. It uses your saved configuration.`} /></div>
    </div>
  );
}
