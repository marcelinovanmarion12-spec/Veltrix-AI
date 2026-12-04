"use client";
import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
export default function History() {
  const sb = supabaseBrowser(); const [rows, setRows] = useState<any[]>([]); const [q, setQ] = useState(""); const [kind, setKind] = useState("all"); const [status, setStatus] = useState("all");
  useEffect(() => { (async () => {
    const [logs, convs] = await Promise.all([sb.from("execution_logs").select("*").order("created_at", { ascending: false }).limit(200), sb.from("conversations").select("id,title,agent_id,created_at").order("created_at", { ascending: false }).limit(100)]);
    setRows([...(logs.data ?? []).map((l) => ({ id: l.id, kind: l.kind, name: l.name, status: l.status, detail: l.detail, at: l.created_at })),
      ...(convs.data ?? []).map((c) => ({ id: c.id, kind: "conversation", name: c.title, status: "success", detail: c.agent_id ? "Agent chat" : "Assistant", at: c.created_at }))].sort((a, b) => +new Date(b.at) - +new Date(a.at)));
  })(); }, []); // eslint-disable-line
  const shown = rows.filter((r) => (kind === "all" || r.kind === kind) && (status === "all" || r.status === status) && `${r.name} ${r.detail}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="max-w-5xl"><h1 className="font-display text-3xl font-bold mb-4">History</h1>
      <div className="flex gap-2 mb-4"><input className="input" placeholder="Search history" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input w-44" value={kind} onChange={(e) => setKind(e.target.value)}><option value="all">All types</option><option value="conversation">Conversations</option><option value="agent">Agent runs</option><option value="workflow">Workflows</option></select>
        <select className="input w-36" value={status} onChange={(e) => setStatus(e.target.value)}><option value="all">Any status</option><option value="success">Success</option><option value="error">Error</option></select></div>
      {shown.length === 0 ? <div className="glass p-8 text-center text-violet-200/70">Nothing matches. Run an agent or workflow to build your history.</div> :
        <div className="space-y-2">{shown.map((r) => <div key={r.kind + r.id} className="glass p-3"><div className="flex justify-between text-sm"><span><b>{r.name}</b> <span className="text-violet-300/60">{r.kind}</span></span><span className={r.status === "success" ? "text-emerald-300" : "text-rose-300"}>{r.status}</span></div>
          <div className="text-xs text-violet-200/60 whitespace-pre-wrap mt-1">{new Date(r.at).toLocaleString()} {r.detail ? `· ${r.detail}` : ""}</div></div>)}</div>}
    </div>
  );
}
