"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";
import Icon from "@/components/Icon";

const NAV = [["Overview", "/dashboard", "LayoutDashboard"], ["My AI Agents", "/dashboard/agents", "Bot"], ["Create AI Agent", "/dashboard/agents/new", "PlusCircle"], ["Workflows", "/dashboard/workflows", "Workflow"], ["Brain Library", "/dashboard/brains", "BrainCircuit"], ["Integrations", "/dashboard/integrations", "Plug"], ["AI Assistant", "/dashboard/assistant", "MessageSquare"], ["History", "/dashboard/history", "History"], ["Settings", "/dashboard/settings", "Settings"], ["Documentation", "/dashboard/docs", "BookOpen"]];
export default function DashLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname(); const router = useRouter();
  return (
    <div className="flex min-h-screen">
      <aside className="w-60 shrink-0 glass rounded-none border-y-0 border-l-0 p-4 flex flex-col">
        <Link href="/" className="font-display text-xl font-bold mb-6">Veltrix <span className="text-violet-400">AI</span></Link>
        <nav className="space-y-1 flex-1">{NAV.map(([l, h, i]) => { const active = h === "/dashboard" ? path === h : path.startsWith(h) && !(h === "/dashboard/agents" && path.startsWith("/dashboard/agents/new"));
          return <Link key={h} href={h} className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm ${active ? "bg-violet-600/30 glow" : "hover:bg-violet-500/10"}`}><Icon name={i} size={16} />{l}</Link>; })}</nav>
        <button className="btn btn-ghost justify-center text-sm" onClick={async () => { await supabaseBrowser().auth.signOut(); router.push("/"); router.refresh(); }}>Log out</button>
      </aside>
      <main className="flex-1 p-6 overflow-x-hidden">{children}</main>
    </div>
  );
}
