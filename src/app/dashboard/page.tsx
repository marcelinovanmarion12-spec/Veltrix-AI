"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase/client";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export default function Overview() {
  const sb = supabaseBrowser();
  const [s, setS] = useState({ agents: 0, active: 0, runs: 0 }); const [recent, setRecent] = useState<any[]>([]); const [logs, setLogs] = useState<any[]>([]); const [chart, setChart] = useState<any[]>([]);
  useEffect(() => { (async () => {
    const [a, act, r, ra, l] = await Promise.all([
      sb.from("agents").select("id", { count: "exact", head: true }), sb.from("agents").select("id", { count: "exact", head: true }).eq("active", true),
      sb.from("execution_logs").select("id", { count: "exact", head: true }), sb.from("agents").select("id,name,icon,created_at").order("created_at", { ascending: false }).limit(4),
      sb.from("execution_logs").select("name,kind,status,created_at").order("created_at", { ascending: false }).limit(200)]);
    setS({ agents: a.count ?? 0, active: act.count ?? 0, runs: r.count ?? 0 }); setRecent(ra.data ?? []); setLogs((l.data ?? []).slice(0, 6));
    const days: Record<string, number> = {}; for (let i = 6; i >= 0; i--) days[new Date(Date.now() - i * 864e5).toLocaleDateString("en", { weekday: "short" })] = 0;
    (l.data ?? []).forEach((x) => { const k = new Date(x.created_at).toLocaleDateString("en", { weekday: "short" }); if (k in days) days[k]++; });
    setChart(Object.entries(days).map(([day, runs]) => ({ day, runs })));
  })(); }, []); // eslint-disable-line
  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex justify-between items-center"><h1 className="font-display text-3xl font-bold">Overview</h1><Link href="/dashboard/agents/new" className="btn btn-primary">Quick create</Link></div>
      <div className="grid sm:grid-cols-3 gap-4">{[["Total AI agents", s.agents], ["Active agents", s.active], ["Total executions", s.runs]].map(([t, v]) => <div key={t as string} className="glass p-5"><div className="text-sm text-violet-200/70">{t}</div><div className="text-4xl font-display font-bold mt-1">{v}</div></div>)}</div>
      <div className="glass p-5 h-64"><div className="text-sm mb-2">Executions, last 7 days</div>
        <ResponsiveContainer width="100%" height="90%"><AreaChart data={chart}><XAxis dataKey="day" stroke="#a78bfa" /><YAxis allowDecimals={false} stroke="#a78bfa" /><Tooltip contentStyle={{ background: "#120c24", border: "1px solid #7c3aed" }} /><Area dataKey="runs" stroke="#a855f7" fill="#7c3aed55" /></AreaChart></ResponsiveContainer></div>
      <div className="grid md:grid-cols-2 gap-4">
        <div className="glass p-5"><h2 className="font-semibold mb-3">Recent agents</h2>{recent.length ? recent.map((a) => <Link key={a.id} href={`/dashboard/agents/${a.id}`} className="block py-1 hover:text-violet-300">{a.name}</Link>) : <p className="text-sm text-violet-200/60">No agents yet. Create your first one.</p>}</div>
        <div className="glass p-5"><h2 className="font-semibold mb-3">Recent activity</h2>{logs.length ? logs.map((l, i) => <div key={i} className="text-sm py-1 flex justify-between"><span>{l.name} <span className="text-violet-300/60">({l.kind})</span></span><span className={l.status === "success" ? "text-emerald-300" : "text-rose-300"}>{l.status}</span></div>) : <p className="text-sm text-violet-200/60">Nothing yet. Preview an agent to see activity.</p>}</div>
      </div>
    </div>
  );
}
