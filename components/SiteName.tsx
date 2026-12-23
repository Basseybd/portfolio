"use client";

// The B and his name, the way home on every page. Hovering the link bursts the
// B into its squares, the cursor pushes them around, and they spring back with
// a new photo color on the loose one. It also bursts once per page load, so
// phones see it. At rest it's plain SVG and nothing runs.

import { useEffect, useRef, useState } from "react";
import { WorldLink } from "@/components/transition/WorldTransition";
import { site } from "@/lib/content";
import { letter, letterPath, loose, MARK_H, MARK_W, spark, sparkColors } from "@/lib/mark";

// CSS pixels per square, and how many squares of room the burst gets on each side.
const UNIT = 2;
const PAD = 12;

let greeted = false;

// `short` leaves just the B on phones, for a header with no room for his name.
export default function SiteName({ short = false }: { short?: boolean }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const colorRef = useRef(0);
  const [color, setColor] = useState(0);

  useEffect(() => {
    const svg = svgRef.current;
    const canvas = canvasRef.current;
    const link = svg?.closest("a");
    const ctx = canvas?.getContext("2d");
    if (!svg || !canvas || !link || !ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

    const squares = [...letter, loose, spark].map(([hx, hy]) => ({
      hx,
      hy,
      x: hx,
      y: hy,
      vx: 0,
      vy: 0,
      k: 60 + Math.random() * 60,
    }));
    const cursor = { x: 0, y: 0, on: false };
    let raf = 0;
    let last = 0;
    let unit = UNIT;
    let ink = "";

    const rest = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      for (const s of squares) {
        s.x = s.hx;
        s.y = s.hy;
        s.vx = s.vy = 0;
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      svg.style.visibility = "";
    };

    const step = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      const damp = Math.exp(-9 * dt);
      let moving = cursor.on;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      squares.forEach((s, i) => {
        let ax = (s.hx - s.x) * s.k;
        let ay = (s.hy - s.y) * s.k;
        if (cursor.on) {
          const dx = s.x + 0.5 - cursor.x;
          const dy = s.y + 0.5 - cursor.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d < 4) {
            const f = (1 - d / 4) ** 2 * 700;
            ax += (dx / d) * f;
            ay += (dy / d) * f;
          }
        }
        s.vx = (s.vx + ax * dt) * damp;
        s.vy = (s.vy + ay * dt) * damp;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (Math.abs(s.x - s.hx) + Math.abs(s.y - s.hy) > 0.12 || Math.abs(s.vx) + Math.abs(s.vy) > 0.6) moving = true;
        ctx.fillStyle = i === squares.length - 1 ? sparkColors[colorRef.current] : ink;
        ctx.fillRect(Math.round((s.x + PAD) * unit), Math.round((s.y + PAD) * unit), unit, unit);
      });
      if (moving) raf = requestAnimationFrame(step);
      else rest();
    };

    const wake = () => {
      if (raf || reduce.matches) return;
      unit = Math.max(1, Math.round(UNIT * Math.min(window.devicePixelRatio || 1, 3)));
      canvas.width = (MARK_W + PAD * 2) * unit;
      canvas.height = (MARK_H + PAD * 2) * unit;
      ink = getComputedStyle(svg).color;
      svg.style.visibility = "hidden";
      last = performance.now();
      raf = requestAnimationFrame(step);
    };

    const burst = () => {
      if (reduce.matches) return;
      colorRef.current = (colorRef.current + 1) % sparkColors.length;
      setColor(colorRef.current);
      for (const s of squares) {
        // Out from the middle, leaning up and to the right like the loose ones.
        const dx = s.hx - MARK_W / 2;
        const dy = s.hy - MARK_H / 2;
        const f = 5 + Math.random() * 9;
        s.vx += dx * f + 14;
        s.vy += dy * f * 0.7 - 14;
      }
      wake();
    };

    const onEnter = (e: PointerEvent) => e.pointerType === "mouse" && burst();
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = svg.getBoundingClientRect();
      cursor.x = (e.clientX - r.left) / UNIT;
      cursor.y = (e.clientY - r.top) / UNIT;
      // Over his name the squares are out of reach, so let the loop settle.
      cursor.on = cursor.x < MARK_W + 4;
      if (cursor.on) wake();
    };
    const onLeave = () => {
      cursor.on = false;
    };

    link.addEventListener("pointerenter", onEnter);
    link.addEventListener("pointermove", onMove);
    link.addEventListener("pointerleave", onLeave);
    const hello = greeted
      ? 0
      : window.setTimeout(() => {
          greeted = true;
          burst();
        }, 900);

    return () => {
      window.clearTimeout(hello);
      link.removeEventListener("pointerenter", onEnter);
      link.removeEventListener("pointermove", onMove);
      link.removeEventListener("pointerleave", onLeave);
      rest();
    };
  }, []);

  return (
    <WorldLink
      href="/"
      world="home"
      className="inline-flex min-h-11 min-w-11 items-center gap-2.5 whitespace-nowrap font-display text-[1.3rem] font-medium tracking-[-0.01em]"
    >
      <span aria-hidden className="relative block shrink-0" style={{ width: MARK_W * UNIT, height: MARK_H * UNIT }}>
        <svg
          ref={svgRef}
          data-mark
          viewBox={`0 0 ${MARK_W} ${MARK_H}`}
          width={MARK_W * UNIT}
          height={MARK_H * UNIT}
          shapeRendering="crispEdges"
          className="block"
        >
          <path fill="currentColor" d={`${letterPath}M${loose[0]} ${loose[1]}h1v1h-1z`} />
          <rect x={spark[0]} y={spark[1]} width="1" height="1" fill={sparkColors[color]} />
        </svg>
        <canvas
          ref={canvasRef}
          width={1}
          height={1}
          className="pointer-events-none absolute max-w-none"
          style={{
            left: -PAD * UNIT,
            top: -PAD * UNIT,
            width: (MARK_W + PAD * 2) * UNIT,
            height: (MARK_H + PAD * 2) * UNIT,
          }}
        />
      </span>
      <span className={short ? "max-sm:sr-only" : undefined}>{site.name}</span>
    </WorldLink>
  );
}
