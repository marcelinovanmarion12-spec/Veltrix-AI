"use client";
import { useEffect, useMemo, useState } from "react";
import { ReactFlow, ReactFlowProvider, Background, Controls, Handle, Position, addEdge, useNodesState, useEdgesState, type Node } from "@xyflow/react";
import { supabaseBrowser } from "@/lib/supabase/client";

const KINDS: Record<string, string> = { trigger: "Trigger", agent: "AI Agent", condition: "Condition", notify: "Notification" };
function WfNode({ data }: any) {
  return <div className="glass px-3 py-2 min-w-[160px]"><Handle type="target" position={Position.Left} /><div className="text-xs text-violet-300">{KINDS[data.kind]}</div><div className="font-medium">{data.label}</div>
    {data.kind === "condition" && <><Handle id="yes" type="source" position={Position.Right} style={{ top: "30%" }} /><Handle id="no" type="source" position={Position.Right} style={{ top: "70%" }} /></>}
    {data.kind !== "condition" && <Handle type="source" position={Position.Right} />}</div>;
}
function Editor() {
  const sb = useMemo(() => supabaseBrowser(), []); const nt = useMemo(() => ({ wf: WfNode }), []);
  const [nodes, setNodes, onNodes] = useNodesState<Node>([]); const [edges, setEdges, onEdges] = useEdgesState<any>([]);
  const [list, setList] = useState<any[]>([]); const [agents, setAgents] = useState<any[]>([]); const [wid, setWid] = useState<string | null>(null); const [name, setName] = useState("My workflow");
  const [sel, setSel] = useState<Node | null>(null); const [input, setInput] = useState(""); const [log, setLog] = useState<string[]>([]); const [running, setRunning] = useState(false); const [msg, setMsg] = useState("");
  const refresh = async () => { setList((await sb.from("workflows").select("id,name").order("updated_at", { ascending: false })).data ?? []); };
  useEffect(() => { refresh(); sb.from("agents").select("id,name").then((r) => setAgents(r.data ?? [])); }, []); // eslint-disable-line
  const add = (kind: string) => setNodes((ns) => [...ns, { id: `${kind}-${Date.now()}`, type: "wf", position: { x: 40 + ns.length * 60, y: 60 + (ns.length % 3) * 80 }, data: { kind, label: KINDS[kind] } }]);
  const patch = (d: any) => { if (!sel) return; setNodes((ns) => ns.map((n) => (n.id === sel.id ? { ...n, data: { ...n.data, ...d } } : n))); setSel({ ...sel, data: { ...sel.data, ...d } }); };
  async function save() {
    const { data: { user } } = await sb.auth.getUser(); const row = { name, nodes, edges, updated_at: new Date().toISOString() };
    const r = wid ? await sb.from("workflows").update(row).eq("id", wid).select("id").single() : await sb.from("workflows").insert({ ...row, user_id: user!.id }).select("id").single();
    if (r.error) return setMsg(r.error.message); setWid(r.data.id); setMsg("Saved."); refresh(); return r.data.id as string;
  }
  async function load(id: string) { const { data } = await sb.from("workflows").select("*").eq("id", id).single(); if (!data) return; setWid(id); setName(data.name); setNodes(data.nodes); setEdges(data.edges); setSel(null); setLog([]); }
  async function run() {
    const id = (await save()) ?? wid; if (!id) return; setRunning(true); setLog(["Running…"]);
    const r = await fetch("/api/workflows/run", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ workflowId: id, input }) }); const d = await r.json();
    setLog(d.log ?? [d.error ?? "Failed"]); setRunning(false);
  }
  return (
    <div className="flex flex-col h-[calc(100vh-3rem)] gap-3"><div className="flex flex-wrap items-center gap-2"><h1 className="font-display text-2xl font-bold mr-2">Workflows</h1>
      <select className="input w-52" value={wid ?? ""} onChange={(e) => (e.target.value ? load(e.target.value) : (setWid(null), setNodes([]), setEdges([])))}><option value="">New workflow</option>{list.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select>
      <input className="input w-48" value={name} onChange={(e) => setName(e.target.value)} />{Object.entries(KINDS).map(([k, l]) => <button key={k} className="btn btn-ghost text-sm" onClick={() => add(k)}>+ {l}</button>)}
      <span className="text-sm text-emerald-300">{msg}</span><button className="btn btn-ghost ml-auto" onClick={save}>Save workflow</button><button className="btn btn-primary" onClick={run} disabled={running}>Run workflow</button></div>
      <div className="flex-1 grid grid-cols-[1fr_300px] gap-3 min-h-0"><div className="glass overflow-hidden"><ReactFlow nodes={nodes} edges={edges} onNodesChange={onNodes} onEdgesChange={onEdges} onConnect={(c) => setEdges((es) => addEdge({ ...c, animated: true }, es))} nodeTypes={nt} onNodeClick={(_, n) => setSel(n)} onPaneClick={() => setSel(null)} colorMode="dark" fitView><Background color="#7c3aed" gap={24} /><Controls /></ReactFlow></div>
        <aside className="glass p-4 overflow-y-auto space-y-3 text-sm">
          {sel ? <><h2 className="font-semibold">{KINDS[sel.data.kind as string]}</h2>
            <label className="block">Label<input className="input mt-1" value={String(sel.data.label ?? "")} onChange={(e) => patch({ label: e.target.value })} /></label>
            {sel.data.kind === "agent" && <><label className="block">Agent<select className="input mt-1" value={String(sel.data.agentId ?? "")} onChange={(e) => patch({ agentId: e.target.value })}><option value="">Select…</option>{agents.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label><label className="block">Prompt prefix<textarea className="input mt-1" rows={3} value={String(sel.data.prompt ?? "")} onChange={(e) => patch({ prompt: e.target.value })} /></label></>}
            {sel.data.kind === "condition" && <label className="block">If output contains<input className="input mt-1" value={String(sel.data.contains ?? "")} onChange={(e) => patch({ contains: e.target.value })} /></label>}
            {sel.data.kind === "notify" && <label className="block">Send via<select className="input mt-1" value={String(sel.data.provider ?? "slack")} onChange={(e) => patch({ provider: e.target.value })}><option value="slack">Slack</option><option value="discord">Discord</option></select></label>}
            <button className="btn btn-ghost w-full justify-center" onClick={() => { setNodes((ns) => ns.filter((n) => n.id !== sel.id)); setEdges((es) => es.filter((e) => e.source !== sel.id && e.target !== sel.id)); setSel(null); }}>Delete node</button></> :
            <><label className="block">Trigger input<textarea className="input mt-1" rows={3} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Text passed to the first node" /></label>
              <div><div className="font-semibold mb-1">Execution log</div><pre className="text-xs whitespace-pre-wrap text-violet-100/80">{log.join("\n") || "Run the workflow to see logs. Past runs are in History."}</pre></div></>}
        </aside></div></div>
  );
}
export default function Workflows() { return <ReactFlowProvider><Editor /></ReactFlowProvider>; }
