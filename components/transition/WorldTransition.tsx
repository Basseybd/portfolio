"use client";

// Carries a visitor from one world to the other. go() sends one band of big flat
// pixels across the screen, top left to bottom right, in that world's color
// (graphite for Work, the photo's own color for Life, the pale ground for Photos and
// home). The page you're leaving is ahead of the band and the new one is behind it,
// so it's one unbroken move. That takes the browser's view transitions, which hold a
// picture of the old page. Without them the pixels cover the whole screen, the route
// changes underneath, and they turn away again.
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

const SWEEP_MS = 900;
const COVER_MS = 620;
const REVEAL_MS = 580;
const FADE_IN_MS = 160;
const FADE_OUT_MS = 240;
const SAFETY_MS = 6000;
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
  draw: ((k: number, leaving: boolean) => void) | null;
  /** Set during the one-move version: call it when the new page has rendered. */
  landed?: () => void;
  view?: Transition;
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

// The screen turns over in big flat pixels, in a diagonal wave from the top left
// to the bottom right. Each one swings in edge first, catching a little light, and
// swings away again in the same order to show the new page.
function tiles(canvas: HTMLCanvasElement, color: string) {
  const ctx = canvas.getContext("2d");
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!ctx || !w || !h) return null;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const cell = Math.round(Math.max(36, Math.min(72, Math.sqrt(w * h) / 18)) * dpr);
  const cols = Math.ceil(canvas.width / cell);
  const rows = Math.ceil(canvas.height / cell);
  // From edge on to face on.
  const light = Array.from({ length: 9 }, (_, i) => mix(color, "#ffffff", 0.34 * (1 - i / 8)));
  const TURN = 0.34; // how much of the move one pixel takes
  const last = Math.max(1, cols + rows - 2);
  return (k: number, leaving: boolean) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const s = Math.sin(c * 127.1 + r * 311.7) * 43758.5453;
        const n = s - Math.floor(s);
        const at = ((c + r) / last) * 0.9 + n * 0.1;
        const t = clamp((k - at * (1 - TURN)) / TURN);
        const face = leaving ? Math.cos((t * Math.PI) / 2) : Math.sin((t * Math.PI) / 2);
        if (face < 0.02) continue;
        const width = face > 0.985 ? cell + 1 : cell * face;
        // Mid turn it is a little shorter too, so each one reads as its own pixel.
        const height = face > 0.985 ? cell + 1 : cell * (0.72 + 0.28 * face);
        ctx.fillStyle = light[Math.round(face * 8)];
        // One pixel of overlap, so no seam shows between them.
        ctx.fillRect(Math.round(c * cell + (cell - Math.min(cell, width)) / 2), Math.round(r * cell + (cell - Math.min(cell, height)) / 2), Math.round(width), Math.round(height));
      }
    }
  };
}

// The one-move version: each pixel swings in, holds, and swings away as the band
// passes. edge(k) is how far along the diagonal the new page has reached, in CSS
// pixels of x + y; it always runs under pixels that are fully face on.
function band(canvas: HTMLCanvasElement, color: string) {
  const ctx = canvas.getContext("2d");
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!ctx || !w || !h) return null;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const cell = Math.round(Math.max(36, Math.min(72, Math.sqrt(w * h) / 18)) * dpr);
  const cols = Math.ceil(canvas.width / cell);
  const rows = Math.ceil(canvas.height / cell);
  const last = Math.max(1, cols + rows - 2);
  const light = Array.from({ length: 9 }, (_, i) => mix(color, "#ffffff", 0.34 * (1 - i / 8)));
  const SWING = 0.13; // of the move, for one pixel to turn in, and again to turn away
  const HOLD = 0.05 + (2.4 / last) * 0.95; // face on: long enough to hide the edge under every pixel it crosses
  const TURN = SWING * 2 + HOLD;
  const SCATTER = 0.05;
  const at = (c: number, r: number) => {
    const s = Math.sin(c * 127.1 + r * 311.7) * 43758.5453;
    return ((c + r) / last) * (1 - SCATTER) + (s - Math.floor(s)) * SCATTER;
  };
  const edge = (k: number) => {
    const u = ((k - TURN / 2) / (1 - TURN) - SCATTER / 2) / (1 - SCATTER);
    return Math.max(0, ((u * last + 1) * cell) / dpr);
  };
  const draw = (k: number) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const t = k - at(c, r) * (1 - TURN);
        if (t <= 0 || t >= TURN) continue;
        const turn = clamp(Math.min(t, TURN - t) / SWING);
        const face = Math.sin((turn * Math.PI) / 2);
        if (face < 0.02) continue;
        const full = face > 0.985;
        const width = full ? cell + 1 : cell * face;
        const height = full ? cell + 1 : cell * (0.72 + 0.28 * face);
        ctx.fillStyle = light[Math.round(face * 8)];
        ctx.fillRect(Math.round(c * cell + (cell - Math.min(cell, width)) / 2), Math.round(r * cell + (cell - Math.min(cell, height)) / 2), Math.round(width), Math.round(height));
      }
    }
  };
  return { draw, edge };
}

type Transition = { ready: Promise<void>; finished: Promise<void>; skipTransition: () => void };
type ViewDocument = Document & { startViewTransition?: (update: () => Promise<void>) => Transition };

// The page can't be touched while the browser waits for the new one, so a slow
// connection gets the version that covers the screen first.
const canSweep = () => {
  const net = (navigator as Navigator & { connection?: { effectiveType?: string } }).connection?.effectiveType;
  return typeof (document as ViewDocument).startViewTransition === "function" && (!net || net === "4g");
};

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
  const pixelsRef = useRef<HTMLCanvasElement>(null);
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
      r.landed?.();
      r.view?.skipTransition();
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
      anims = [];
      const draw = r.draw;
      if (draw) {
        await new Promise<void>((resolve) => {
          const t0 = performance.now();
          // Frames stop in a hidden tab, so a timer can end it too.
          r.timer = window.setTimeout(resolve, REVEAL_MS + 600);
          const tick = (now: number) => {
            const k = clamp((now - t0) / REVEAL_MS);
            draw(k, true);
            if (k >= 1) resolve();
            else r.raf = requestAnimationFrame(tick);
          };
          r.raf = requestAnimationFrame(tick);
        });
      }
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

  const sweep = useCallback(
    async (href: string, r: Run, move: NonNullable<ReturnType<typeof band>>) => {
      const html = document.documentElement;
      move.draw(0);
      setPhase("hold");
      html.dataset.worldSweep = "";
      const view = (document as ViewDocument).startViewTransition!(
        () =>
          new Promise<void>((resolve) => {
            r.landed = resolve;
            // The browser gives up at four seconds.
            r.timer = window.setTimeout(resolve, 3500);
            router.push(href);
          }),
      );
      r.view = view;
      try {
        await view.ready;
        if (run.current !== r) return;
        window.clearTimeout(r.timer);
        setPhase("reveal");
        window.dispatchEvent(new CustomEvent("worldtransition:reveal", { detail: r.detail }));
        const far = window.innerWidth + window.innerHeight * 1.5;
        const page = html.animate(
          { clipPath: ["polygon(0 0, 0px 0, 0 0px)", `polygon(0 0, ${far}px 0, 0 ${far}px)`] },
          { duration: 1000, fill: "both", pseudoElement: "::view-transition-new(root)" },
        );
        page.pause();
        r.anims.push(page);
        await new Promise<void>((resolve) => {
          const t0 = performance.now();
          r.timer = window.setTimeout(resolve, SWEEP_MS + 600);
          const tick = (now: number) => {
            const k = clamp((now - t0) / SWEEP_MS);
            move.draw(k);
            page.currentTime = Math.min(1, move.edge(k) / far) * 1000;
            if (k >= 1) resolve();
            else r.raf = requestAnimationFrame(tick);
          };
          r.raf = requestAnimationFrame(tick);
        });
      } catch {
        // Skipped by the browser (a hidden tab, a second one started): the new page is simply there.
      }
      r.view = undefined;
      view.skipTransition();
      delete html.dataset.worldSweep;
      if (run.current === r) {
        window.dispatchEvent(new CustomEvent("worldtransition:done", { detail: r.detail }));
        reset();
      }
    },
    [reset, router, setPhase],
  );

  const go = useCallback(
    (href: string, options: GoOptions) => {
      if (run.current) return;
      const root = rootRef.current;
      const front = frontRef.current;
      const canvas = pixelsRef.current;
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
        draw: null,
        detail: { world: options.world, color: options.world === "life" ? options.color || DEFAULT_LIFE_COLOR : undefined },
      };
      run.current = r;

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
      const move = canSweep() ? band(canvas, color) : null;
      if (move && r.to !== r.from) {
        void sweep(href, r, move);
        return;
      }
      setPhase("cover");

      const draw = tiles(canvas, color);
      r.draw = draw;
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
        draw(k, false);
        if (k >= 1) land();
        else r.raf = requestAnimationFrame(tick);
      };
      draw(0, false);
      r.raf = requestAnimationFrame(tick);
      // Frames stop in a hidden tab; the page still has to change.
      r.timer = window.setTimeout(land, COVER_MS + 600);
    },
    [covered, router, setPhase, sweep],
  );

  // The new route has rendered once the pathname moves off where we started.
  useEffect(() => {
    const r = run.current;
    if (!r || pathname === r.from) return;
    r.arrived = true;
    if (r.landed) r.landed();
    else if (r.covered) void reveal();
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
        draw: null,
        detail: { world, color: world === "life" ? DEFAULT_LIFE_COLOR : undefined },
      };
      run.current = r;
      root.dataset.world = world;
      root.style.setProperty("--wt-color", worldColor(world));
      r.draw = pixelsRef.current ? tiles(pixelsRef.current, worldColor(world)) : null;
      r.draw?.(1, false);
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
        <canvas ref={pixelsRef} className={styles.pixels} />
        <div ref={frontRef} className={styles.front}>
          <div className={styles.field} />
        </div>
      </div>
    </WorldTransitionContext.Provider>
  );
}

/**
 * Returns { go, phase }. go(href, { world, color }) runs the transition.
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
 * A link that crosses worlds. Plain clicks and taps run the transition.
 * Modified clicks, other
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
    go(href, { world, color });
  };

  return <Link ref={ref} href={href} target={target} prefetch={prefetch} onClick={handleClick} {...rest} />;
});
