"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ReactFlow, ReactFlowProvider, Background, Controls, addEdge, useNodesState, useEdgesState, useReactFlow, Handle, Position, type Connection, type Node } from "@xyflow/react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { BRAINS, brainById, brainStatus } from "@/lib/brains";
import Icon from "./Icon";

const MODELS = ["default", "llama-3.3-70b-versatile", "llama-3.1-8b-instant"];
const ICONS = ["Bot", "Rocket", "Brain", "Sparkles", "Shield", "Zap", "Headset", "Code2"];
const STATUS_STYLE = { ready: "text-emerald-300", demo: "text-amber-300", needs_setup: "text-rose-300" } as const;
const STATUS_LABEL = { ready: "Ready", demo: "Demo mode", needs_setup: "Needs setup" } as const;

function BrainNode({ data, selected }: any) {
  const b = brainById(data.brainId)!; const st = brainStatus(b);
  return <div className={`glass px-3 py-2 min-w-[150px] ${selected ? "glow" : ""}`}><Handle type="target" position={Position.Left} /><div className="flex items-center gap-2"><Icon name={b.icon} size={16} className="text-violet-300" /><span className="font-medium">{b.name}</span></div><div className={`text-[10px] ${STATUS_STYLE[st]}`}>{STATUS_LABEL[st]}</div><Handle type="source" position={Position.Right} /></div>;
}
function AgentNode({ data }: any) {
  return <div className="glass glow px-5 py-4 text-center min-w-[160px]"><Handle type="target" position={Position.Left} /><Icon name={data.icon} size={28} className="mx-auto text-violet-300" /><div className="font-semibold mt-1">{data.name || "Untitled agent"}</div><div className="text-[10px] text-violet-200/70">{data.mode === "all" ? "ALL BRAINS" : "Custom brains"}</div></div>;
};
const nodeTypes = { brain: BrainNode, agent: AgentNode };

function Builder({ agentId }: { agentId?: string }) {
  const sb = useMemo(() => supabaseBrowser(), []); const router = useRouter(); const flow = useReactFlow(); const wrap = useRef<HTMLDivElement>(null);
  const [cfg, setCfg] = useState({ name: "", description: "", icon: "Bot", system_prompt: "", model: MODELS[0], temperature: 0.7, max_iterations: 6, memory_enabled: true, brain_mode: "custom" as "custom" | "all" });
  const [settings, setSettings] = useState<Record<string, Record<string, string>>>({});
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([{ id: "agent", type: "agent", position: { x: 420, y: 160 }, data: {}, deletable: false }]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<any>([]);
  const [sel, setSel] = useState<string | null>(null); const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null); const [saving, setSaving] = useState(false); const [q, setQ] = useState("");
  const [id, setId] = useState<string | undefined>(agentId);

  useEffect(() => { if (!agentId) return; (async () => {
    const { data } = await sb.from("agents").select("*").eq("id", agentId).single(); if (!data) return setMsg({ ok: false, t: "Agent not found." });
    setCfg({ name: data.name, description: data.description, icon: data.icon, system_prompt: data.system_prompt, model: data.model, temperature: Number(data.temperature), max_iterations: data.max_iterations, memory_enabled: data.memory_enabled, brain_mode: data.brain_mode });
    setSettings(data.brain_settings ?? {});
    if (data.graph?.nodes) { setNodes(data.graph.nodes); setEdges(data.graph.edges ?? []); }
  })(); }, [agentId]); // eslint-disable-line

  useEffect(() => setNodes((ns) => ns.map((n) => (n.id === "agent" ? { ...n, data: { name: cfg.name, icon: cfg.icon, mode: cfg.brain_mode } } : n))), [cfg.name, cfg.icon, cfg.brain_mode, setNodes]);

  const placed = nodes.filter((n) => n.type === "brain").map((n) => n.data.brainId as string);
  const addBrain = useCallback((brainId: string, pos?: { x: number; y: number }) => {
    if (placed.includes(brainId)) return setMsg({ ok: false, t: "That brain is already on the canvas." });
    const nid = `b-${brainId}`; const p = pos ?? { x: 60, y: 40 + placed.length * 70 };
    setNodes((ns) => [...ns, { id: nid, type: "brain", position: p, data: { brainId } }]); setEdges((es) => [...es, { id: `e-${nid}`, source: nid, target: "agent", animated: true, style: { stroke: "#a855f7" } }]);
  }, [placed, setNodes, setEdges]);
  const onDrop = (e: React.DragEvent) => { e.preventDefault(); const b = e.dataTransfer.getData("brain"); if (b) addBrain(b, flow.screenToFlowPosition({ x: e.clientX, y: e.clientY })); };
  const onConnect = useCallback((c: Connection) => setEdges((es) => addEdge({ ...c, animated: true, style: { stroke: "#a855f7" } }, es)), [setEdges]);

  async function save() {
    setMsg(null);
    if (cfg.name.trim().length < 2) return setMsg({ ok: false, t: "Give your agent a name (2+ characters)." });
    if (cfg.brain_mode === "custom" && placed.length === 0) return setMsg({ ok: false, t: "Drop at least one brain, or choose ALL BRAINS." });
    setSaving(true);
    const { data: { user } } = await sb.auth.getUser();
    const row = { ...cfg, name: cfg.name.trim(), brains: placed, brain_settings: settings, graph: { nodes, edges }, updated_at: new Date().toISOString() };
    const res = id ? await sb.from("agents").update(row).eq("id", id).select("id").single() : await sb.from("agents").insert({ ...row, user_id: user!.id }).select("id").single();
    setSaving(false);
    if (res.error) return setMsg({ ok: false, t: res.error.message });
    setId(res.data.id); setMsg({ ok: true, t: "Saved." }); if (!id) router.replace(`/dashboard/agents/${res.data.id}`);
  }
  const selBrain = sel ? brainById(sel) : null;
  const visible = BRAINS.filter((b) => (b.name + b.category).toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="flex flex-col h-[calc(100vh-3rem)] gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="font-display text-2xl font-bold mr-auto">{id ? "Edit AI Agent" : "Create AI Agent"}</h1>
        {msg && <span role="status" className={msg.ok ? "text-emerald-300 text-sm" : "text-rose-300 text-sm"}>{msg.t}</span>}
        <button className="btn btn-ghost" disabled={!id} title={id ? "" : "Save first"} onClick={() => router.push(`/dashboard/agents/${id}/preview`)}>Preview</button>
        <button className="btn btn-ghost" disabled={!id} onClick={() => router.push(`/dashboard/agents/${id}/preview`)}>Test</button>
        <button className="btn btn-primary" onClick={save} disabled={saving}>{saving ? "Saving…" : "Save"}</button>
      </div>
      <div className="flex-1 grid grid-cols-[250px_1fr_320px] gap-3 min-h-0">
        <aside className="glass p-3 overflow-y-auto space-y-2" aria-label="Brain Library">
          <input className="input" placeholder="Search brains" value={q} onChange={(e) => setQ(e.target.value)} />
          {visible.map((b) => (
            <div key={b.id} draggable onDragStart={(e) => e.dataTransfer.setData("brain", b.id)} onDoubleClick={() => addBrain(b.id)} className="glass p-2 cursor-grab flex gap-2 items-start hover:glow">
              <Icon name={b.icon} size={16} className="text-violet-300 mt-0.5" /><div><div className="text-sm font-medium">{b.name}</div><div className={`text-[10px] ${STATUS_STYLE[brainStatus(b)]}`}>{b.category} · {STATUS_LABEL[brainStatus(b)]}</div></div>
              <button className="ml-auto text-xs text-violet-300" onClick={() => addBrain(b.id)} aria-label={`Add ${b.name}`}>+</button></div>))}
        </aside>
        <div ref={wrap} className="glass overflow-hidden" onDrop={onDrop} onDragOver={(e) => e.preventDefault()}>
          <ReactFlow nodes={nodes} edges={edges} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} onConnect={onConnect} nodeTypes={nodeTypes} fitView colorMode="dark"
            onNodeClick={(_, n) => setSel(n.type === "brain" ? (n.data.brainId as string) : null)} onPaneClick={() => setSel(null)}>
            <Background color="#7c3aed" gap={24} /><Controls />
          </ReactFlow>
        </div>
        <aside className="glass p-4 overflow-y-auto space-y-3" aria-label="Properties">
          {selBrain ? (<>
            <div className="flex items-center gap-2"><Icon name={selBrain.icon} className="text-violet-300" /><h2 className="font-semibold">{selBrain.name}</h2></div>
            <p className="text-sm text-violet-100/70">{selBrain.description}</p>
            <p className={`text-sm ${STATUS_STYLE[brainStatus(selBrain)]}`}>Status: {STATUS_LABEL[brainStatus(selBrain)]}</p>
            <p className="text-xs text-violet-200/70">{selBrain.setup}</p>
            <label className="text-sm block">Extra instructions for this brain<textarea className="input mt-1" rows={3} value={settings[selBrain.id]?.notes ?? ""} onChange={(e) => setSettings({ ...settings, [selBrain.id]: { ...settings[selBrain.id], notes: e.target.value } })} /></label>
            <button className="btn btn-ghost w-full justify-center" onClick={() => { setNodes((ns) => ns.filter((n) => n.id !== `b-${selBrain.id}`)); setEdges((es) => es.filter((e) => e.source !== `b-${selBrain.id}`)); setSel(null); }}>Remove brain</button>
          </>) : (<>
            <label className="text-sm block">Name<input className="input mt-1" value={cfg.name} maxLength={60} onChange={(e) => setCfg({ ...cfg, name: e.target.value })} /></label>
            <label className="text-sm block">Description<input className="input mt-1" value={cfg.description} maxLength={200} onChange={(e) => setCfg({ ...cfg, description: e.target.value })} /></label>
            <div className="text-sm">Icon<div className="flex flex-wrap gap-1 mt-1">{ICONS.map((i) => <button key={i} aria-label={i} onClick={() => setCfg({ ...cfg, icon: i })} className={`p-2 rounded-lg border ${cfg.icon === i ? "border-violet-400 bg-violet-600/30" : "border-violet-500/20"}`}><Icon name={i} size={16} /></button>)}</div></div>
            <label className="text-sm block">System instructions<textarea className="input mt-1" rows={5} maxLength={4000} value={cfg.system_prompt} onChange={(e) => setCfg({ ...cfg, system_prompt: e.target.value })} placeholder="You are a friendly research assistant who…" /></label>
            <label className="text-sm block">Model<select className="input mt-1" value={cfg.model} onChange={(e) => setCfg({ ...cfg, model: e.target.value })}>{MODELS.map((m) => <option key={m}>{m}</option>)}</select></label>
            <label className="text-sm block">Temperature: {cfg.temperature}<input type="range" min={0} max={1} step={0.1} className="w-full" value={cfg.temperature} onChange={(e) => setCfg({ ...cfg, temperature: Number(e.target.value) })} /></label>
            <label className="text-sm block">Max iterations: {cfg.max_iterations}<input type="range" min={1} max={15} className="w-full" value={cfg.max_iterations} onChange={(e) => setCfg({ ...cfg, max_iterations: Number(e.target.value) })} /></label>
            <label className="text-sm flex items-center gap-2"><input type="checkbox" checked={cfg.memory_enabled} onChange={(e) => setCfg({ ...cfg, memory_enabled: e.target.checked })} />Memory enabled</label>
            <div className="text-sm">Brain access
              <div className="grid grid-cols-2 gap-2 mt-1">
                <button className={`btn btn-ghost justify-center ${cfg.brain_mode === "all" ? "glow" : ""}`} onClick={() => setCfg({ ...cfg, brain_mode: "all" })}>ALL BRAINS</button>
                <button className={`btn btn-ghost justify-center ${cfg.brain_mode === "custom" ? "glow" : ""}`} onClick={() => setCfg({ ...cfg, brain_mode: "custom" })}>Custom Brains</button></div>
              <p className="text-xs text-violet-200/60 mt-1">ALL BRAINS gives the agent every brain that is ready. Brains marked "Needs setup" still can't act until connected.</p></div>
          </>)}
        </aside>
      </div>
    </div>
  );
}
export default function AgentBuilder({ agentId }: { agentId?: string }) { return <ReactFlowProvider><Builder agentId={agentId} /></ReactFlowProvider>; }
