"use client";
import { useRef, useState, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import { Copy, Send, Wrench, Check, AlertTriangle, Loader2 } from "lucide-react";

type Tool = { name: string; status: "running" | "done"; result?: string };
type Msg = { role: "user" | "assistant"; content: string; tools?: Tool[] };

function Code({ children }: { children: React.ReactNode }) {
  const [ok, setOk] = useState(false);
  return <div className="relative group"><pre className="bg-black/50 border border-violet-500/20 rounded-lg p-3 overflow-x-auto text-sm">{children}</pre>
    <button aria-label="Copy code" className="absolute top-2 right-2 p-1 rounded bg-violet-600/40 hover:bg-violet-600" onClick={() => { navigator.clipboard.writeText(String((children as any)?.props?.children ?? "")); setOk(true); setTimeout(() => setOk(false), 1200); }}>{ok ? <Check size={14} /> : <Copy size={14} />}</button></div>;
}

export default function ChatBox({ endpoint, extra, initial = [], initialConversation = null, placeholder }: { endpoint: string; extra?: Record<string, unknown>; initial?: Msg[]; initialConversation?: string | null; placeholder?: string }) {
  const [msgs, setMsgs] = useState<Msg[]>(initial); const [input, setInput] = useState(""); const [busy, setBusy] = useState(false);
  const [conv, setConv] = useState<string | null>(initialConversation); const bottom = useRef<HTMLDivElement>(null);
  useEffect(() => bottom.current?.scrollIntoView({ behavior: "smooth" }), [msgs]);

  async function send() {
    const text = input.trim(); if (!text || busy) return; setInput(""); setBusy(true);
    setMsgs((m) => [...m, { role: "user", content: text }, { role: "assistant", content: "", tools: [] }]);
    const patch = (fn: (m: Msg) => Msg) => setMsgs((all) => all.map((m, i) => (i === all.length - 1 ? fn(m) : m)));
    try {
      const res = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...extra, conversationId: conv, message: text }) });
      if (!res.ok || !res.body) throw new Error((await res.text()) || `Request failed (${res.status})`);
      const reader = res.body.getReader(); const dec = new TextDecoder(); let buf = "";
      for (;;) {
        const { done, value } = await reader.read(); if (done) break;
        buf += dec.decode(value, { stream: true }); const parts = buf.split("\n\n"); buf = parts.pop()!;
        for (const p of parts) {
          const e = JSON.parse(p.replace(/^data: /, ""));
          if (e.type === "conversation") setConv(e.id);
          else if (e.type === "text") patch((m) => ({ ...m, content: m.content + e.text }));
          else if (e.type === "tool_start") patch((m) => ({ ...m, tools: [...(m.tools ?? []), { name: e.name, status: "running" as const }] }));
          else if (e.type === "tool_result") patch((m) => ({ ...m, tools: (m.tools ?? []).map((t) => (t.name === e.name && t.status === "running" ? { ...t, status: "done" as const, result: e.result } : t)) }));
          else if (e.type === "error") patch((m) => ({ ...m, content: m.content + `\n\n**Error:** ${e.message}` }));
        }
      }
    } catch (err: any) { patch((m) => ({ ...m, content: `**Error:** ${err.message}` })); }
    setBusy(false);
  }
  return (
    <div className="flex flex-col h-full">
      <div className="flex justify-end p-2"><button className="btn btn-ghost text-sm" onClick={() => { setMsgs([]); setConv(null); }}>New conversation</button></div>
      <div className="flex-1 overflow-y-auto space-y-4 px-2" aria-live="polite">
        {msgs.length === 0 && <p className="text-center text-violet-200/60 mt-16">{placeholder ?? "Send a message to start."}</p>}
        {msgs.map((m, i) => (
          <div key={i} className={m.role === "user" ? "flex justify-end" : ""}>
            <div className={`max-w-[85%] rounded-2xl px-4 py-3 ${m.role === "user" ? "bg-violet-600/40" : "glass"}`}>
              {m.tools?.map((t, j) => (
                <div key={j} className="flex items-center gap-2 text-xs mb-2 text-sky-300"><Wrench size={12} /> {t.name} {t.status === "running" ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
                  {t.result?.startsWith("[DEMO") && <span className="text-amber-300 flex items-center gap-1"><AlertTriangle size={12} /> demo mode</span>}</div>))}
              <div className="prose prose-invert max-w-none text-sm [&_p]:my-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_code]:text-violet-200">
                <ReactMarkdown components={{ pre: ({ children }) => <Code>{children}</Code> }}>{m.content || (busy && i === msgs.length - 1 ? "…" : "")}</ReactMarkdown></div>
            </div>
          </div>))}
        <div ref={bottom} />
      </div>
      <div className="p-2 flex gap-2">
        <textarea className="input resize-none" rows={2} value={input} placeholder="Type a message…" onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} />
        <button className="btn btn-primary" onClick={send} disabled={busy} aria-label="Send"><Send size={16} /></button>
      </div>
    </div>
  );
}
