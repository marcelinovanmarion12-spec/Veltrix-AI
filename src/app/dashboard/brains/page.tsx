import { BRAINS, brainStatus } from "@/lib/brains";
import Icon from "@/components/Icon";
const COLOR = { ready: "text-emerald-300", demo: "text-amber-300", needs_setup: "text-rose-300" } as const;
const LABEL = { ready: "Ready", demo: "Demo mode", needs_setup: "Needs setup" } as const;
export default function BrainLibrary() {
  const env = { TAVILY_API_KEY: process.env.TAVILY_API_KEY };
  const cats = [...new Set(BRAINS.map((b) => b.category))];
  return (
    <div className="max-w-6xl"><h1 className="font-display text-3xl font-bold">Brain Library</h1>
      <p className="text-violet-100/70 mt-1 mb-6">{BRAINS.length} capabilities. Drag them onto an agent in the builder.</p>
      {cats.map((c) => <section key={c} className="mb-8"><h2 className="font-semibold mb-3 text-violet-300">{c}</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">{BRAINS.filter((b) => b.category === c).map((b) => { const s = brainStatus(b, env); return (
          <div key={b.id} className="glass p-4"><div className="flex items-center gap-2"><Icon name={b.icon} className="text-violet-300" /><span className="font-medium">{b.name}</span><span className={`ml-auto text-xs ${COLOR[s]}`}>{LABEL[s]}</span></div>
            <p className="text-sm text-violet-100/70 mt-2">{b.description}</p><p className="text-xs text-violet-200/50 mt-2">{b.setup}</p></div>); })}</div></section>)}
    </div>
  );
}
