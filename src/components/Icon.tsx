import * as L from "lucide-react";
export default function Icon({ name, size = 20, className = "" }: { name: string; size?: number; className?: string }) {
  const C = (L as any)[name] ?? L.Sparkles;
  return <C size={size} className={className} />;
}
