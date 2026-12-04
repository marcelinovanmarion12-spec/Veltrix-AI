"use client";
import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
const MODELS = ["claude-sonnet-5-5", "claude-opus-5-5", "claude-haiku-5-5"];
export default function Settings() {
  const sb = supabaseBrowser(); const [name, setName] = useState(""); const [email, setEmail] = useState(""); const [plan, setPlan] = useState("free"); const [count, setCount] = useState(0);
  const [model, setModel] = useState(MODELS[0]); const [temp, setTemp] = useState(0.7); const [pw, setPw] = useState(""); const [msg, setMsg] = useState("");
  useEffect(() => { (async () => {
    const { data: { user } } = await sb.auth.getUser(); setEmail(user?.email ?? "");
    const p = await sb.from("profiles").select("full_name,plan").single(); setName(p.data?.full_name ?? ""); setPlan(p.data?.plan ?? "free");
    const s = await sb.from("user_settings").select("*").single(); if (s.data) { setModel(s.data.default_model); setTemp(Number(s.data.default_temperature)); }
    setCount((await sb.from("agents").select("id", { count: "exact", head: true })).count ?? 0);
  })(); }, []); // eslint-disable-line
  async function saveProfile() { const { data: { user } } = await sb.auth.getUser(); await sb.from("profiles").update({ full_name: name }).eq("id", user!.id); await sb.from("user_settings").update({ default_model: model, default_temperature: temp }).eq("user_id", user!.id); setMsg("Settings saved."); }
  async function changePw() { if (pw.length < 8) return setMsg("Password must be at least 8 characters."); const { error } = await sb.auth.updateUser({ password: pw }); setMsg(error ? error.message : "Password updated."); setPw(""); }
  const limit = plan === "pro" ? 50 : plan === "team" ? 500 : 3;
  return (
    <div className="max-w-2xl space-y-4"><h1 className="font-display text-3xl font-bold">Settings</h1>{msg && <p role="status" className="text-emerald-300 text-sm">{msg}</p>}
      <section className="glass p-5 space-y-3"><h2 className="font-semibold">Profile</h2><label className="text-sm block">Full name<input className="input mt-1" value={name} onChange={(e) => setName(e.target.value)} /></label><label className="text-sm block">Email<input className="input mt-1 opacity-60" value={email} disabled /></label></section>
      <section className="glass p-5 space-y-3"><h2 className="font-semibold">AI preferences</h2><label className="text-sm block">Default model<select className="input mt-1" value={model} onChange={(e) => setModel(e.target.value)}>{MODELS.map((m) => <option key={m}>{m}</option>)}</select></label>
        <label className="text-sm block">Default temperature: {temp}<input type="range" min={0} max={1} step={0.1} className="w-full" value={temp} onChange={(e) => setTemp(Number(e.target.value))} /></label>
        <p className="text-xs text-violet-200/60">The Anthropic API key is configured on the server (environment variable) and is never shown in the browser.</p><button className="btn btn-primary" onClick={saveProfile}>Save changes</button></section>
      <section className="glass p-5 space-y-3"><h2 className="font-semibold">Security</h2><input className="input" type="password" placeholder="New password (8+ characters)" value={pw} onChange={(e) => setPw(e.target.value)} /><button className="btn btn-ghost" onClick={changePw}>Change password</button></section>
      <section className="glass p-5"><h2 className="font-semibold">Usage and subscription</h2><p className="text-sm mt-2">Plan: <b className="capitalize">{plan}</b> · Agents: {count} / {limit}</p><p className="text-xs text-violet-200/60 mt-1">Billing is not wired yet. Plan upgrades require adding Stripe (see README roadmap).</p></section>
    </div>
  );
}
