"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase/client";
import Particles from "@/components/Particles";

export default function Login() {
  const [mode, setMode] = useState<"login" | "register" | "reset">("login");
  const [email, setEmail] = useState(""); const [password, setPassword] = useState(""); const [name, setName] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null); const [busy, setBusy] = useState(false);
  const router = useRouter(); const sb = supabaseBrowser();
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  // Show errors passed back from /auth/callback (e.g. a failed Google login).
  useEffect(() => { const e = new URLSearchParams(window.location.search).get("error"); if (e) setMsg({ ok: false, t: e }); }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setMsg(null);
    if (!/^\S+@\S+\.\S+$/.test(email)) return setMsg({ ok: false, t: "Enter a valid email address." });
    if (mode !== "reset" && password.length < 8) return setMsg({ ok: false, t: "Password must be at least 8 characters." });
    setBusy(true);
    if (mode === "login") {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) setMsg({ ok: false, t: error.message }); else { router.push("/dashboard"); router.refresh(); }
    } else if (mode === "register") {
      const { data, error } = await sb.auth.signUp({ email, password, options: { data: { full_name: name }, emailRedirectTo: `${origin}/auth/callback` } });
      if (error) setMsg({ ok: false, t: error.message });
      else if (data.session) { router.push("/dashboard"); router.refresh(); }
      else setMsg({ ok: true, t: "Check your email to confirm your account, then log in." });
    } else {
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: `${origin}/auth/callback?next=/dashboard/settings` });
      setMsg(error ? { ok: false, t: error.message } : { ok: true, t: "Password reset link sent. Check your email." });
    }
    setBusy(false);
  }
  async function google() {
    setMsg(null); setBusy(true);
    const { data, error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${window.location.origin}/auth/callback`, skipBrowserRedirect: true } });
    if (error || !data?.url) { setBusy(false); return setMsg({ ok: false, t: error?.message ?? "Could not start Google login." }); }
    // Supabase answers 400 JSON (instead of redirecting to Google) when the provider is off; catch that here.
    try {
      const r = await fetch(data.url, { redirect: "manual" });
      if (r.status >= 400) {
        const j = await r.json().catch(() => ({} as any));
        setBusy(false);
        return setMsg({ ok: false, t: /not enabled|unsupported provider/i.test(j.msg ?? "") ? "Google login is not enabled yet. The site owner must enable Google in Supabase → Authentication → Providers." : (j.msg ?? `Google login failed (${r.status}).`) });
      }
    } catch { /* network check failed – just try the redirect */ }
    window.location.assign(data.url);
  }
  return (
    <main className="min-h-screen grid place-items-center p-4"><Particles />
      <form onSubmit={submit} className="glass glow w-full max-w-md p-8 space-y-4">
        <Link href="/" className="font-display text-2xl font-bold">Veltrix <span className="text-violet-400">AI</span></Link>
        <h1 className="text-xl font-semibold">{mode === "login" ? "Log in to your account" : mode === "register" ? "Create your account" : "Reset your password"}</h1>
        {mode === "register" && <input className="input" placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} />}
        <input className="input" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        {mode !== "reset" && <input className="input" type="password" placeholder="Password (8+ characters)" value={password} onChange={(e) => setPassword(e.target.value)} required />}
        {msg && <p role="alert" className={msg.ok ? "text-emerald-300 text-sm" : "text-rose-300 text-sm"}>{msg.t}</p>}
        <button className="btn btn-primary w-full justify-center" disabled={busy}>{mode === "login" ? "Log in" : mode === "register" ? "Create account" : "Send reset link"}</button>
        {mode !== "reset" && <button type="button" className="btn btn-ghost w-full justify-center" onClick={google} disabled={busy}>Continue with Google</button>}
        <div className="flex justify-between text-sm text-violet-300">
          <button type="button" onClick={() => setMode(mode === "login" ? "register" : "login")}>{mode === "login" ? "New here? Register" : "Have an account? Log in"}</button>
          {mode === "login" && <button type="button" onClick={() => setMode("reset")}>Forgot password?</button>}
        </div>
      </form>
    </main>
  );
}
