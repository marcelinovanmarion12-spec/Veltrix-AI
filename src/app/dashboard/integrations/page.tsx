"use client";
import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import Icon from "@/components/Icon";

// mode "webhook" = real: you paste an https URL, it is encrypted server-side.
// mode "oauth"   = needs an OAuth app that YOU register (see README). Shown honestly as not available until then.
const LIST = [
  ["gmail", "Gmail", "Mail", "oauth"], ["google_drive", "Google Drive", "HardDrive", "oauth"], ["google_calendar", "Google Calendar", "CalendarDays", "oauth"],
  ["slack", "Slack", "Hash", "webhook"], ["discord", "Discord", "MessageCircle", "webhook"], ["telegram", "Telegram", "Send", "webhook"],
  ["notion", "Notion", "NotebookText", "oauth"], ["github", "GitHub", "Github", "oauth"], ["outlook", "Microsoft Outlook", "Mail", "oauth"], ["teams", "Microsoft Teams", "Users", "oauth"],
  ["zapier", "Zapier", "Zap", "webhook"], ["make", "Make", "Workflow", "webhook"], ["custom_api", "Custom API", "Plug", "webhook"], ["webhooks", "Webhooks", "Webhook", "webhook"],
] as const;
export default function Integrations() {
  const sb = supabaseBrowser(); const [connected, setConnected] = useState<string[]>([]); const [open, setOpen] = useState<string | null>(null); const [url, setUrl] = useState(""); const [err, setErr] = useState("");
  const load = async () => setConnected(((await sb.from("integrations").select("provider").eq("status", "connected")).data ?? []).map((r) => r.provider));
  useEffect(() => { load(); }, []); // eslint-disable-line
  async function connect(p: string) {
    setErr(""); const r = await fetch("/api/integrations", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ provider: p, url }) });
    if (!r.ok) return setErr((await r.json()).error ?? "Failed"); setOpen(null); setUrl(""); load();
  }
  async function disconnect(p: string) { await fetch(`/api/integrations?provider=${p}`, { method: "DELETE" }); load(); }
  return (
    <div className="max-w-5xl"><h1 className="font-display text-3xl font-bold mb-1">Integrations</h1>
      <p className="text-violet-100/70 mb-6">Webhook-based services connect now. OAuth services need an OAuth app configured by the site owner (see README), so they are marked unavailable until then.</p>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{LIST.map(([id, name, icon, mode]) => { const on = connected.includes(id); return (
        <div key={id} className="glass p-4"><div className="flex items-center gap-2"><Icon name={icon} className="text-violet-300" /><span className="font-semibold">{name}</span></div>
          <p className={`text-xs mt-2 ${on ? "text-emerald-300" : mode === "oauth" ? "text-rose-300" : "text-violet-200/60"}`}>{on ? "Connected" : mode === "oauth" ? "OAuth not configured" : "Not connected"}</p>
          {mode === "webhook" && (on ? <button className="btn btn-ghost mt-3 text-sm" onClick={() => disconnect(id)}>Disconnect</button> :
            open === id ? <div className="mt-3 space-y-2"><input className="input" placeholder={id === "telegram" ? "https://api.telegram.org/bot…/sendMessage" : "https://hooks.example.com/…"} value={url} onChange={(e) => setUrl(e.target.value)} />{err && <p className="text-rose-300 text-xs">{err}</p>}<div className="flex gap-2"><button className="btn btn-primary text-sm" onClick={() => connect(id)}>Save</button><button className="btn btn-ghost text-sm" onClick={() => setOpen(null)}>Cancel</button></div></div> :
            <button className="btn btn-primary mt-3 text-sm" onClick={() => { setOpen(id); setErr(""); }}>Connect</button>)}
          {mode === "oauth" && <button className="btn btn-ghost mt-3 text-sm" disabled>Connect (setup required)</button>}</div>); })}</div>
    </div>
  );
}
