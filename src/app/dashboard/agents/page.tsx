"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase/client";
import Icon from "@/components/Icon";

export default function Agents() {
  const sb = supabaseBrowser(); const [agents, setAgents] = useState<any[] | null>(null);
  const load = async () => setAgents((await sb.from("agents").select("*").order("created_at", { ascending: false })).data ?? []);
  useEffect(() => { load(); }, []); // eslint-disable-line
  async function del(id: string) { if (!confirm("Delete this agent and its conversations?")) return; await sb.from("agents").delete().eq("id", id); load(); }
  return (
    <div className="max-w-5xl"><div className="flex justify-between items-center mb-6"><h1 className="font-display text-3xl font-bold">My AI Agents</h1><Link href="/dashboard/agents/new" className="btn btn-primary">Create AI Agent</Link></div>
      {agents === null ? <p>Loading…</p> : agents.length === 0 ? <div className="glass p-10 text-center">You haven't built an agent yet. <Link href="/dashboard/agents/new" className="text-violet-300 underline">Create your first agent</Link>.</div> :
        <div className="grid md:grid-cols-2 gap-4">{agents.map((a) => (
          <div key={a.id} className="glass p-5"><div className="flex items-center gap-3"><Icon name={a.icon} className="text-violet-300" /><h2 className="font-semibold">{a.name}</h2></div>
            <p className="text-sm text-violet-100/70 mt-2">{a.description || "No description"}</p>
            <p className="text-xs text-violet-300/70 mt-2">{a.brain_mode === "all" ? "ALL BRAINS" : `${a.brains?.length ?? 0} brains`} · {a.model}</p>
            <div className="flex gap-2 mt-4"><Link className="btn btn-ghost text-sm" href={`/dashboard/agents/${a.id}`}>Edit</Link><Link className="btn btn-primary text-sm" href={`/dashboard/agents/${a.id}/preview`}>Preview</Link><button className="btn btn-ghost text-sm" onClick={() => del(a.id)}>Delete</button></div></div>))}</div>}
    </div>
  );
}
