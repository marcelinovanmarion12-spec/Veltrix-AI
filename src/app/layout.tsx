import "./globals.css";
import "@xyflow/react/dist/style.css";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Veltrix AI – Build your own AI agents", description: "Create intelligent AI agents powered by specialized tools, connected services and autonomous workflows." };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
