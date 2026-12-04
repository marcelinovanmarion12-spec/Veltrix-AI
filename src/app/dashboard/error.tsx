"use client";
import { useEffect } from "react";
import Link from "next/link";

// Shows the real error inside the dashboard instead of Next.js's blank
// "Application error: a client-side exception has occurred" screen.
export default function DashboardError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error("[dashboard]", error); }, [error]);
  return (
    <div className="glass p-8 max-w-xl space-y-3">
      <h1 className="font-display text-2xl font-bold">Something went wrong</h1>
      <p className="text-sm text-rose-300 break-words">{error.message || "Unknown error"}</p>
      {error.digest && <p className="text-xs text-violet-200/60">Error ID: {error.digest}</p>}
      <div className="flex gap-2">
        <button className="btn btn-primary" onClick={() => reset()}>Try again</button>
        <Link href="/login" className="btn btn-ghost">Back to login</Link>
      </div>
    </div>
  );
}
