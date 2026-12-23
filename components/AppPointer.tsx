"use client";

// A cartoon hand in pixels that points down at the app phones and says how to open
// one. It taps the air twice, rests, and goes again. It holds still offscreen, while
// a phone is being hovered, and with reduced motion.

import { useEffect, useRef } from "react";

const rows = [
  "    oooooooooo  ",
  "    oooooooooo  ",
  "    XXXXXXXXXX  ",
  "    X........X  ",
  "   X.........X  ",
  "   X..........X ",
  "  X...........X ",
  "  X............X",
  " X.............X",
  "X...X..........X",
  "X..XX..X..X..X.X",
  " XX X..X..X..X.X",
  "    X..X..X..XX ",
  "    X..X..XXX   ",
  "    X..XXX      ",
  "    X..X        ",
  "    X..X        ",
  "    X..X        ",
  "    X..X        ",
  "     XX         ",
];
const color: Record<string, string> = { X: "#141516", ".": "#F7F7F5", o: "#D3262F" };

export default function AppPointer() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const seen = new IntersectionObserver(([entry]) => el.toggleAttribute("data-on", entry.isIntersecting));
    seen.observe(el);
    return () => seen.disconnect();
  }, []);

  return (
    <div ref={ref} className="app-pointer">
      <svg viewBox="0 0 16 20" width="64" height="80" aria-hidden shapeRendering="crispEdges" className="shrink-0">
        {rows.flatMap((row, y) =>
          row.split("").map((ch, x) => ch !== " " && <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={color[ch]} />),
        )}
      </svg>
      <p className="font-display text-[1.2rem] leading-tight">
        <span className="app-pointer-mouse">Hover to open one, or press play</span>
        <span className="app-pointer-touch">Tap a phone to open or close it</span>
      </p>
    </div>
  );
}
