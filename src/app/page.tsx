import Link from "next/link";
import Particles from "@/components/Particles";
import Icon from "@/components/Icon";
import { BRAINS } from "@/lib/brains";

const faq = [
  ["Do I need to code?", "No. You drag brains onto a canvas, write instructions, and chat with your agent."],
  ["Which AI model powers agents?", "An open-source model (Llama by default), called securely from the server. You can pick the model per agent."],
  ["Are all 30 brains real?", "Skill brains and several tools work immediately. Brains that need a service (Gmail, Drive, sandboxes) are labelled 'Needs setup' until you connect them."],
  ["Is my data private?", "Yes. Every table uses Row Level Security, and integration secrets are encrypted on the server."],
];
const plans = [
  ["Free", "$0", ["3 agents", "All skill brains", "Community support"]],
  ["Pro", "$29/mo", ["50 agents", "All brains & integrations", "Priority models"]],
  ["Team", "$99/mo", ["500 agents", "Shared workspaces", "Audit logs"]],
];
export default function Home() {
  return (
    <div><Particles />
      <header className="sticky top-0 z-20 backdrop-blur border-b border-violet-500/20">
        <nav className="max-w-6xl mx-auto flex items-center justify-between p-4">
          <Link href="/" className="font-display text-xl font-bold">Veltrix <span className="text-violet-400">AI</span></Link>
          <div className="hidden md:flex gap-6 text-sm text-violet-200">
            <a href="#top">Home</a><a href="#features">Features</a><a href="#agents">AI Agents</a><a href="#pricing">Pricing</a><Link href="/dashboard/docs">Documentation</Link>
          </div>
          <div className="flex gap-2"><Link href="/login" className="btn btn-ghost">Login</Link><Link href="/login" className="btn btn-primary">Get Started</Link></div>
        </nav>
      </header>

      <section id="top" className="max-w-6xl mx-auto px-4 pt-20 pb-24 grid lg:grid-cols-2 gap-12 items-center">
        <div>
          <h1 className="font-display text-5xl md:text-6xl font-bold leading-tight">Build Your Own AI. <span className="bg-gradient-to-r from-violet-400 to-sky-400 bg-clip-text text-transparent">Unlock Infinite Possibilities.</span></h1>
          <p className="mt-6 text-lg text-violet-100/80 max-w-xl">Create intelligent AI agents powered by specialized tools, connected services and autonomous workflows.</p>
          <div className="mt-8 flex flex-wrap gap-3"><Link href="/login" className="btn btn-primary">Start Building for Free</Link><a href="#features" className="btn btn-ghost">Explore Features</a></div>
        </div>
        <div className="stage" aria-hidden>
          <div className="tilt glass glow p-5 relative h-80">
            <div className="absolute left-5 top-5 bottom-5 w-28 space-y-2">{["Web Research", "Calculator", "Coding", "Memory"].map((n) => <div key={n} className="glass px-2 py-2 text-xs">{n}</div>)}</div>
            <svg className="absolute inset-0 w-full h-full"><g stroke="#a855f7" strokeWidth="2" fill="none" opacity=".8"><path d="M140 50 C 220 50, 220 160, 290 160" /><path d="M140 100 C 220 100, 220 160, 290 160" /><path d="M140 150 C 220 150, 220 160, 290 160" /><path d="M140 200 C 220 200, 220 160, 290 160" /></g></svg>
            <div className="absolute right-6 top-1/2 -translate-y-1/2 glass glow px-5 py-6 text-center"><Icon name="Bot" size={32} className="mx-auto text-violet-300" /><div className="mt-2 font-semibold">Your Agent</div></div>
          </div>
        </div>
      </section>

      <section id="features" className="max-w-6xl mx-auto px-4 py-16">
        <h2 className="font-display text-3xl font-bold">How Veltrix AI works</h2>
        <div className="grid md:grid-cols-3 gap-4 mt-8">
          {[["Pick brains", "Drag capabilities from the Brain Library onto your agent.", "Brain"], ["Write instructions", "Set personality, model, memory and limits.", "PenLine"], ["Chat & automate", "Preview your agent, then wire it into workflows.", "Workflow"]].map(([t, d, i]) => (
            <div key={t} className="glass p-6"><Icon name={i} className="text-violet-300" /><h3 className="mt-3 font-semibold">{t}</h3><p className="text-sm text-violet-100/70 mt-1">{d}</p></div>))}
        </div>
      </section>

      <section id="agents" className="max-w-6xl mx-auto px-4 py-16">
        <h2 className="font-display text-3xl font-bold">{BRAINS.length} specialized AI capabilities</h2>
        <p className="text-violet-100/70 mt-2">Each brain is labelled honestly: ready, demo, or needs setup.</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-8">
          {BRAINS.map((b) => <div key={b.id} className="glass p-4 flex gap-3 hover:glow transition"><Icon name={b.icon} className="text-violet-300 shrink-0" /><div><div className="font-medium">{b.name}</div><div className="text-xs text-violet-100/70">{b.description}</div></div></div>)}
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 py-16">
        <h2 className="font-display text-3xl font-bold">Connect your favorite applications</h2>
        <p className="mt-2 text-violet-100/70">Gmail, Google Drive, Calendar, Slack, Discord, Telegram, Notion, GitHub, Outlook, Teams, Zapier, Make, custom APIs and webhooks.</p>
        <h2 className="font-display text-3xl font-bold mt-12">Why choose Veltrix AI</h2>
        <p className="mt-2 text-violet-100/70 max-w-2xl">Server-side AI calls, encrypted tokens, per-user data isolation, and no fake integrations: if something isn't connected, we tell you.</p>
      </section>

      <section id="pricing" className="max-w-6xl mx-auto px-4 py-16">
        <h2 className="font-display text-3xl font-bold">Pricing plans</h2>
        <div className="grid md:grid-cols-3 gap-4 mt-8">
          {plans.map(([n, p, f]) => <div key={n as string} className="glass p-6"><h3 className="font-semibold">{n as string}</h3><div className="text-3xl font-display font-bold mt-2">{p as string}</div><ul className="mt-4 space-y-1 text-sm text-violet-100/80">{(f as string[]).map((x) => <li key={x}>✓ {x}</li>)}</ul><Link href="/login" className="btn btn-primary mt-6 w-full justify-center">Choose {n as string}</Link></div>)}
        </div>
      </section>

      <section className="max-w-3xl mx-auto px-4 py-16">
        <h2 className="font-display text-3xl font-bold mb-6">FAQ</h2>
        {faq.map(([q, a]) => <details key={q} className="glass p-4 mb-3"><summary className="cursor-pointer font-medium">{q}</summary><p className="mt-2 text-sm text-violet-100/75">{a}</p></details>)}
      </section>
      <footer className="border-t border-violet-500/20 p-8 text-center text-sm text-violet-200/60">© {new Date().getFullYear()} Veltrix AI</footer>
    </div>
  );
}
