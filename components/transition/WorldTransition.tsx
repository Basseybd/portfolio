"use client";

// Carries a visitor from one world to the other. go() floods the screen from
// the point they clicked with flat squares in that world's color (graphite for
// Work, the photo's own color for Life, the pale ground for Photos and
// home), pushes the route while covered, then
// lifts the cover off the new page once it has rendered.
//
// Mount WorldTransitionProvider once, high in the tree, so it survives route
// changes. Pages can listen for the "worldtransition:reveal" window event, or
// read `phase` from useWorldTransition(), to start their own entrance as the
// cover lifts. <html data-world-transition="cover|hold|reveal"> is set too.

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type AnchorHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from "react";
import styles from "./WorldTransition.module.css";

export type World = "work" | "life" | "photos" | "home";
export type GoOptions = {
  /** Viewport x of the click. Defaults to the center of the screen. */
  x?: number;
  /** Viewport y of the click. Defaults to the center of the screen. */
  y?: number;
  world: World;
  /** Life only: the accent of the photo that was showing. */
  color?: string;
};
export type TransitionPhase = "idle" | "cover" | "hold" | "reveal";

type ContextValue = {
  go: (href: string, options: GoOptions) => void;
  phase: TransitionPhase;
};

const WorldTransitionContext = createContext<ContextValue | null>(null);

const COVER_MS = 520;
const REVEAL_MS = 460;
const FADE_IN_MS = 160;
const FADE_OUT_MS = 240;
const SAFETY_MS = 6000;
const LIFT_EASE = "cubic-bezier(0.76, 0, 0.24, 1)";
const DEFAULT_LIFE_COLOR = "#2F6FD0";

type Run = {
  from: string;
  to: string;
  reduce: boolean;
  covered: boolean;
  arrived: boolean;
  revealing: boolean;
  timer: number;
  anims: Animation[];
  raf: number;
  detail: { world: World; color?: string };
};

function hexToRgb(hex: string): [number, number, number] | null {
  const m = hex.trim().replace("#", "");
  const full = m.length === 3 ? m.split("").map((c) => c + c).join("") : m;
  if (!/^[0-9a-f]{6}$/i.test(full)) return null;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mix(hex: string, target: string, amount: number) {
  const a = hexToRgb(hex);
  const b = hexToRgb(target);
  if (!a || !b) return hex;
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * amount));
  return `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

const WORLD_COLOR: Record<Exclude<World, "life">, string> = { work: "#17181a", photos: "#e3e4e2", home: "#e3e4e2" };
// The photo's color, taken a little toward graphite so it reads rich, not loud.
const worldColor = (world: World, color?: string) =>
  world === "life" ? mix(color || DEFAULT_LIFE_COLOR, "#17181a", 0.3) : WORLD_COLOR[world];

const clamp = (v: number) => Math.min(1, Math.max(0, v));

// The screen fills with flat squares from the point you touched. Each one is a
// touch lighter or darker as it lands, then they all settle into one color.
function flood(canvas: HTMLCanvasElement, x: number, y: number, color: string) {
  const ctx = canvas.getContext("2d");
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!ctx || !w || !h) return null;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const cell = Math.round(Math.max(22, Math.min(44, Math.sqrt(w * h) / 28)) * dpr);
  const px = x * dpr;
  const py = y * dpr;
  // The grid is centered on the touch, so the first square opens right under it.
  const ox = ((px - cell / 2) % cell) - cell;
  const oy = ((py - cell / 2) % cell) - cell;
  const far = Math.hypot(Math.max(px, canvas.width - px), Math.max(py, canvas.height - py)) + cell;
  const tones = [mix(color, "#ffffff", 0.14), mix(color, "#ffffff", 0.06), color, mix(color, "#000000", 0.1)];
  const cells: { x: number; y: number; at: number; tone: number }[] = [];
  for (let gy = oy, r = 0; gy < canvas.height; gy += cell, r++) {
    for (let gx = ox, c = 0; gx < canvas.width; gx += cell, c++) {
      const s = Math.sin(c * 127.1 + r * 311.7) * 43758.5453;
      const n = s - Math.floor(s);
      cells.push({
        x: gx,
        y: gy,
        at: (Math.hypot(gx + cell / 2 - px, gy + cell / 2 - py) / far) * 0.6 + n * 0.18,
        tone: Math.floor(n * 97) % tones.length,
      });
    }
  }
  return (k: number) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const q of cells) {
      const s = clamp((k - q.at) / 0.22);
      if (s <= 0) continue;
      const size = Math.round(cell * (1 - (1 - s) * (1 - s)));
      ctx.fillStyle = k > 0.92 ? color : tones[q.tone];
      // One pixel of overlap once full, so no seam shows between squares.
      const grow = s >= 1 ? 1 : 0;
      ctx.fillRect(Math.round(q.x + (cell - size) / 2), Math.round(q.y + (cell - size) / 2), size + grow, size + grow);
    }
  };
}

const nextFrames = (count: number) =>
  new Promise<void>((resolve) => {
    const step = (left: number) => (left <= 0 ? resolve() : requestAnimationFrame(() => step(left - 1)));
    step(count);
  });

export function WorldTransitionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const pathRef = useRef(pathname);
  pathRef.current = pathname;

  const rootRef = useRef<HTMLDivElement>(null);
  const frontRef = useRef<HTMLDivElement>(null);
  const floodRef = useRef<HTMLCanvasElement>(null);
  const run = useRef<Run | null>(null);
  const [phase, setPhaseState] = useState<TransitionPhase>("idle");

  const setPhase = useCallback((next: TransitionPhase) => {
    const root = rootRef.current;
    if (root) {
      if (next === "idle") root.removeAttribute("data-phase");
      else root.dataset.phase = next;
    }
    const html = document.documentElement;
    if (next === "idle") html.removeAttribute("data-world-transition");
    else html.dataset.worldTransition = next;
    setPhaseState(next);
  }, []);

  const reset = useCallback(() => {
    const r = run.current;
    if (r) {
      window.clearTimeout(r.timer);
      cancelAnimationFrame(r.raf);
      r.anims.forEach((a) => a.cancel());
    }
    run.current = null;
    const root = rootRef.current;
    if (root) root.removeAttribute("data-reduce");
    if (frontRef.current) frontRef.current.style.removeProperty("opacity");
    setPhase("idle");
  }, [setPhase]);

  const reveal = useCallback(async () => {
    const r = run.current;
    const front = frontRef.current;
    if (!r || r.revealing || !front) return;
    r.revealing = true;
    window.clearTimeout(r.timer);
    // Give the new page two frames to paint before the cover moves.
    await nextFrames(2);
    if (run.current !== r) return;
    setPhase("reveal");
    window.dispatchEvent(new CustomEvent("worldtransition:reveal", { detail: r.detail }));

    let anims: Animation[];
    if (r.reduce) {
      anims = [front.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE_OUT_MS, easing: "ease-out", fill: "forwards" })];
    } else {
      // It lifts off the page with a loose edge of squares under it (.field::after).
      anims = [
        front.animate([{ transform: "translate3d(0, 0, 0)" }, { transform: "translate3d(0, calc(-100% - 60px), 0)" }], {
          duration: REVEAL_MS,
          easing: LIFT_EASE,
          fill: "forwards",
        }),
      ];
    }
    r.anims.push(...anims);
    await Promise.all(anims.map((a) => a.finished)).catch(() => undefined);
    if (run.current === r) {
      window.dispatchEvent(new CustomEvent("worldtransition:done", { detail: r.detail }));
      reset();
    }
  }, [reset, setPhase]);

  const covered = useCallback(
    (href: string) => {
      const r = run.current;
      if (!r) return;
      r.covered = true;
      setPhase("hold");
      router.push(href);
      // Same route (only the query or hash changed): nothing will re-render the path.
      if (r.to === r.from) r.arrived = true;
      if (r.arrived) void reveal();
      else r.timer = window.setTimeout(() => void reveal(), SAFETY_MS);
    },
    [reveal, router, setPhase],
  );

  const go = useCallback(
    (href: string, options: GoOptions) => {
      if (run.current) return;
      const root = rootRef.current;
      const front = frontRef.current;
      const canvas = floodRef.current;
      const target = new URL(href, window.location.href);
      if (target.origin !== window.location.origin) {
        window.location.assign(target.href);
        return;
      }
      if (!root || !front || !canvas) {
        router.push(href);
        return;
      }
      router.prefetch(href);

      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const r: Run = {
        from: pathRef.current,
        to: target.pathname,
        reduce,
        covered: false,
        arrived: false,
        revealing: false,
        timer: 0,
        anims: [],
        raf: 0,
        detail: { world: options.world, color: options.world === "life" ? options.color || DEFAULT_LIFE_COLOR : undefined },
      };
      run.current = r;

      const box = root.getBoundingClientRect();
      const w = box.width || window.innerWidth;
      const h = box.height || window.innerHeight;
      const x = options.x ?? w / 2;
      const y = options.y ?? h / 2;

      root.dataset.world = options.world;
      const color = worldColor(options.world, options.color);
      root.style.setProperty("--wt-color", color);

      if (reduce) {
        root.dataset.reduce = "";
        setPhase("cover");
        const a = front.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE_IN_MS, easing: "ease-in", fill: "forwards" });
        r.anims.push(a);
        a.finished.then(() => run.current === r && covered(href)).catch(() => undefined);
        return;
      }

      root.removeAttribute("data-reduce");
      setPhase("cover");

      const draw = flood(canvas, x, y, color);
      let done = false;
      const land = () => {
        if (done || run.current !== r) return;
        done = true;
        window.clearTimeout(r.timer);
        covered(href);
      };
      if (!draw) return land();
      const t0 = performance.now();
      const tick = (now: number) => {
        const k = clamp((now - t0) / COVER_MS);
        draw(k);
        if (k >= 1) land();
        else r.raf = requestAnimationFrame(tick);
      };
      draw(0);
      r.raf = requestAnimationFrame(tick);
      // Frames stop in a hidden tab; the page still has to change.
      r.timer = window.setTimeout(land, COVER_MS + 600);
    },
    [covered, router, setPhase],
  );

  // The new route has rendered once the pathname moves off where we started.
  useEffect(() => {
    const r = run.current;
    if (!r || pathname === r.from) return;
    r.arrived = true;
    if (r.covered) void reveal();
  }, [pathname, reveal]);

  // Browser Back and Forward: the page arrives under a cover in its own material,
  // which lifts as soon as it has painted, so history moves never teleport either.
  // iOS animates its own swipe back, so it's left alone there.
  useEffect(() => {
    const onPop = () => {
      const root = rootRef.current;
      const to = window.location.pathname;
      if (!root || run.current || to === pathRef.current) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
      if (ios) return;
      const world: World = to.startsWith("/work") ? "work" : to.startsWith("/life") ? "life" : to.startsWith("/photos") ? "photos" : "home";
      const r: Run = {
        from: pathRef.current,
        to,
        reduce: false,
        covered: true,
        arrived: false,
        revealing: false,
        timer: 0,
        anims: [],
        raf: 0,
        detail: { world, color: world === "life" ? DEFAULT_LIFE_COLOR : undefined },
      };
      run.current = r;
      root.dataset.world = world;
      root.style.setProperty("--wt-color", worldColor(world));
      setPhase("hold");
      r.timer = window.setTimeout(() => void reveal(), SAFETY_MS);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [reveal, setPhase]);

  useEffect(() => () => reset(), [reset]);

  const value = useMemo(() => ({ go, phase }), [go, phase]);

  return (
    <WorldTransitionContext.Provider value={value}>
      {children}
      <div ref={rootRef} className={styles.root} aria-hidden="true">
        <canvas ref={floodRef} className={styles.flood} />
        <div ref={frontRef} className={styles.front}>
          <div className={styles.field} />
        </div>
      </div>
    </WorldTransitionContext.Provider>
  );
}

/**
 * Returns { go, phase }. go(href, { x, y, world, color }) runs the transition.
 * Outside the provider, go falls back to a plain client navigation.
 */
export function useWorldTransition(): ContextValue {
  const ctx = useContext(WorldTransitionContext);
  const router = useRouter();
  const fallback = useMemo<ContextValue>(() => ({ go: (href) => router.push(href), phase: "idle" }), [router]);
  return ctx ?? fallback;
}

export type WorldLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  href: string;
  world: World;
  /** Life only: the color the flood should be. */
  color?: string;
  prefetch?: boolean;
};

/**
 * A link that crosses worlds. Plain clicks and taps run the transition from
 * the pointer (or from the link's center for keyboard). Modified clicks, other
 * targets, and no-JS visits behave like a normal link.
 */
export const WorldLink = forwardRef<HTMLAnchorElement, WorldLinkProps>(function WorldLink(
  { href, world, color, onClick, target, prefetch, ...rest },
  ref,
) {
  const { go } = useWorldTransition();

  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented) return;
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (target && target !== "_self") return;
    e.preventDefault();
    let x = e.clientX;
    let y = e.clientY;
    if (e.detail === 0 || (x === 0 && y === 0)) {
      const b = e.currentTarget.getBoundingClientRect();
      x = b.left + b.width / 2;
      y = b.top + b.height / 2;
    }
    go(href, { x, y, world, color });
  };

  return <Link ref={ref} href={href} target={target} prefetch={prefetch} onClick={handleClick} {...rest} />;
});
