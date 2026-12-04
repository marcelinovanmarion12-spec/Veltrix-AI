"use client";
import { useEffect, useRef } from "react";
export default function Particles() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!, x = c.getContext("2d")!; let raf = 0;
    const resize = () => { c.width = innerWidth; c.height = innerHeight; }; resize(); addEventListener("resize", resize);
    const ps = Array.from({ length: 70 }, () => ({ x: Math.random() * c.width, y: Math.random() * c.height, r: Math.random() * 1.6 + .4, v: Math.random() * .3 + .05 }));
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const draw = () => {
      x.clearRect(0, 0, c.width, c.height);
      for (const p of ps) { if (!reduce) p.y -= p.v; if (p.y < 0) p.y = c.height; x.beginPath(); x.arc(p.x, p.y, p.r, 0, 7); x.fillStyle = "rgba(168,85,247,.55)"; x.fill(); }
      raf = requestAnimationFrame(draw);
    }; draw();
    return () => { cancelAnimationFrame(raf); removeEventListener("resize", resize); };
  }, []);
  return <canvas ref={ref} className="fixed inset-0 -z-10 pointer-events-none" />;
}
