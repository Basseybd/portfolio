"use client";

import { useEffect, useRef, useState } from "react";
import CutIn from "@/components/CutIn";
import Lightbox from "@/components/Lightbox";
import { WorldLink } from "@/components/transition/WorldTransition";
import { photoSrc, photoSrcSet, type Photo } from "@/lib/content";
import { decoded } from "@/lib/decoded";
import { loaded, pixelChange, type Side } from "@/lib/pixelChange";

// The favorites, one at a time, on wide screens (phones get LifeFeed).
// Scroll picks the photo; the change itself plays on its own clock and always
// finishes, so it never rests halfway between two photos. It reads page scroll
// and never takes it over. A change is one move: the next photo wipes in behind
// an edge of loose squares, up as you go down the page and down as you go back.
// A long flick goes straight to where you land instead of playing every photo.
// The first change is its own: the first print is him holding his camera, and it
// comes apart into squares from the camera out, which settle as a photo he took.

const PER = 0.4; // scroll per photo, in screen heights
const HYS = 0.1; // dead zone either side of the halfway point, so a photo never flickers at a boundary
const EDGE_MS = 720; // one photo to the next
const BURST_MS = 1350; // out of his camera

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
// A gentle start and a soft landing.
const ease = (k: number) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);

type SeeAll = { href: string; label: string };

type Lens = { x: number; y: number }; // where the camera sits in the first photo, 0 to 1

export default function PhotoStack({ photos, seeAll, lens }: { photos: Photo[]; seeAll?: SeeAll; lens: Lens }) {
  const section = useRef<HTMLDivElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const hint = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cards = useRef<(HTMLButtonElement | null)[]>([]);
  const [ready, setReady] = useState(false);
  const [front, setFront] = useState(0);
  const [viewing, setViewing] = useState<number | null>(null);
  const n = photos.length;
  // Where the stage pins: just under the sticky header.
  const pinTop = () => (pin.current ? parseFloat(getComputedStyle(pin.current).top) || 0 : 0);

  // Prints are sized in CSS against the stage (container units), so they're on
  // the page from the first paint: 88% of its height, or its full width if
  // that's smaller. They sit on the page's right margin, so the photo balances
  // the bio on the left one. A wider photo gets shorter instead of shrinking the rest.
  const box = (p: Photo) => {
    const r = p.width / p.height;
    return { width: `min(${(88 * r).toFixed(3)}cqh, 100cqw)`, height: `min(88cqh, ${(100 / r).toFixed(3)}cqw)` };
  };

  useEffect(() => {
    let shown = 0; // the photo that's up
    let to = 0; // the photo scroll has picked
    // A change being played: k runs 0 to 1, or back again after a change of mind.
    let run: { a: number; b: number; k: number; dir: 1 | -1; ms: number; draw: (p: number) => void } | null = null;
    let last = 0;
    let raf = 0;
    let raw = 0; // where the scroll is, in photos
    // Until the visitor touches anything, scroll comes from the browser putting
    // them back where they were (a refresh, the back button): jump straight there.
    let moved = false;
    const touched = () => {
      moved = true;
    };

    // The hint's letters break apart and drift off over the first half stop of scroll.
    const letters = Array.from(hint.current?.querySelectorAll<HTMLElement>("[data-l]") ?? []);
    const arrow = hint.current?.querySelector<SVGElement>("svg");
    const scatter = (k: number) => {
      const e = 1 - Math.pow(1 - k, 3);
      letters.forEach((el, i) => {
        const s = Math.sin(i * 12.9898) * 43758.5453;
        const r1 = s - Math.floor(s);
        const r2 = Math.abs(Math.sin(i * 78.233) * 9.7) % 1;
        const x = (r1 - 0.5) * 90 * e;
        const y = -(18 + r2 * 70) * e;
        el.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${(r1 - 0.5) * 70 * e}deg)`;
        el.style.opacity = String(1 - Math.min(1, e * 1.25));
      });
      if (arrow) arrow.style.opacity = String(1 - Math.min(1, k * 2));
    };

    // Each photo owns its own stretch of scroll; you move on once you're past
    // halfway to the next one (and back the same way), with a small dead zone
    // either side so it never flickers at the boundary.
    const pick = () => {
      const r = section.current?.getBoundingClientRect();
      if (!r) return to;
      raw = clamp((pinTop() - r.top) / (window.innerHeight * PER), 0, n - 1);
      scatter(clamp(raw / 0.55, 0, 1));
      return Math.abs(raw - to) > 0.5 + HYS ? Math.round(raw) : to;
    };

    // The photo that's up and its neighbors are kept unpacked at the size they show, so a
    // change starts without a stutter. The rest are let go.
    const unpacked = new Map<number, { w: number; img?: Side["img"] }>();
    const shut = (img?: Side["img"]) => img && "close" in img && img.close();
    const unpack = (i: number) => {
      const card = cards.current[i];
      const img = card?.querySelector("img");
      if (!card || !loaded(img) || !card.offsetWidth || unpacked.get(i)?.w === card.offsetWidth) return;
      shut(unpacked.get(i)?.img);
      const slot: { w: number; img?: Side["img"] } = { w: card.offsetWidth };
      unpacked.set(i, slot);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      void decoded(img.currentSrc, card.offsetWidth * dpr, card.offsetHeight * dpr)
        .catch(() => img)
        .then((photo) => {
          if (unpacked.get(i) !== slot) return shut(photo);
          slot.img = photo;
          if (i === to || i === shown) kick();
        });
    };
    const keep = (i: number) => {
      for (const j of [i, i + 1, i - 1]) unpack(j);
      unpacked.forEach((slot, j) => {
        if (Math.abs(j - i) <= 1 || j === shown) return;
        shut(slot.img);
        unpacked.delete(j);
      });
    };

    // At rest the photo is a real image; the canvas only covers it during a change.
    const rest = (i: number) => {
      shown = i;
      run = null;
      keep(i);
      cards.current.forEach((card, j) => {
        if (card) card.style.visibility = j === i ? "visible" : "hidden";
      });
      // The last frame stays up until the real image has painted under it.
      const img = cards.current[i]?.querySelector("img");
      const lift = () =>
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            if (!run && canvas.current) canvas.current.style.visibility = "hidden";
          }),
        );
      if (canvas.current?.style.visibility !== "hidden") void (img ? img.decode().catch(() => undefined) : Promise.resolve()).then(lift);
    };
    const side = (i: number): Side | null => {
      const card = cards.current[i];
      const img = unpacked.get(i)?.img;
      return card && img ? { img, x: card.offsetLeft, y: card.offsetTop, w: card.offsetWidth, h: card.offsetHeight } : null;
    };

    const begin = (now: number) => {
      const img = cards.current[to]?.querySelector("img");
      // Still on its way: hold the photo that's up until it lands.
      if (img && !img.complete) {
        img.addEventListener("load", kick, { once: true });
        img.addEventListener("error", kick, { once: true });
        return false;
      }
      unpack(shown);
      unpack(to);
      const a = side(shown);
      const b = side(to);
      // Being unpacked: kick() comes when it's done, a few frames from now.
      if ((!a && unpacked.has(shown)) || (!b && unpacked.has(to))) return false;
      const burst = Math.min(shown, to) === 0;
      const me = burst ? (shown === 0 ? a : b) : null;
      const draw =
        a && b && canvas.current
          ? pixelChange(
              canvas.current,
              a,
              b,
              me
                ? { kind: "burst", from: { x: me.x + me.w * lens.x, y: me.y + me.h * lens.y } }
                : { kind: "edge", up: to > shown },
            )
          : null;
      setFront(to);
      if (!draw || !canvas.current) {
        rest(to);
        return false;
      }
      run = { a: shown, b: to, k: 0, dir: 1, ms: burst ? BURST_MS : EDGE_MS, draw };
      last = now;
      draw(0);
      canvas.current.style.visibility = "visible";
      cards.current.forEach((card) => {
        if (card) card.style.visibility = "hidden";
      });
      return true;
    };

    const tick = (now: number) => {
      raf = 0;
      if (!run) {
        if (to !== shown && begin(now)) raf = requestAnimationFrame(tick);
        return;
      }
      // A change of mind turns the move around; somewhere new finishes it quickly first.
      if (to === run.a && run.dir === 1) {
        run.dir = -1;
        setFront(run.a);
      } else if (to === run.b && run.dir === -1) {
        run.dir = 1;
        setFront(run.b);
      }
      const hurry = to !== run.a && to !== run.b ? 2.5 : 1;
      run.k = clamp(run.k + (run.dir * hurry * Math.min(50, now - last)) / run.ms, 0, 1);
      last = now;
      run.draw(ease(run.k));
      if (run.dir === 1 ? run.k >= 1 : run.k <= 0) rest(run.dir === 1 ? run.b : run.a);
      if (run || to !== shown) raf = requestAnimationFrame(tick);
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const onScroll = () => {
      const next = pick();
      if (bar.current) bar.current.style.transform = `scaleX(${n > 1 ? raw / (n - 1) : 1})`;
      if (!moved) {
        // The browser putting you back: land on that photo, whatever the stack
        // guessed before the scroll arrived.
        to = Math.round(raw);
        rest(to);
        setFront(to);
        return;
      }
      if (next === to) return;
      to = next;
      kick();
    };
    // The canvas is measured per change, so a resize just finishes the one playing.
    const onResize = () => {
      if (run) rest(run.dir === 1 ? run.b : run.a);
      onScroll();
      kick();
    };

    // Arriving mid-section (a reload, the back button) starts on that photo with
    // no animation; then the stack fades in.
    const r0 = section.current?.getBoundingClientRect().top ?? 0;
    raw = clamp((pinTop() - r0) / (window.innerHeight * PER), 0, n - 1);
    to = Math.round(raw);
    rest(to);
    setFront(to);
    pick();
    if (bar.current) bar.current.style.transform = `scaleX(${n > 1 ? raw / (n - 1) : 1})`;
    setReady(true);
    // The files land after this runs, so unpack the ones nearby as they do.
    const landed = (e: Event) => {
      const i = cards.current.findIndex((card) => card?.contains(e.target as Node));
      if (Math.abs(i - to) <= 1) unpack(i);
    };
    const stage = pin.current;
    stage?.addEventListener("load", landed, true);
    const inputs = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
    inputs.forEach((e) => window.addEventListener(e, touched, { passive: true }));
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      stage?.removeEventListener("load", landed, true);
      unpacked.forEach((slot) => shut(slot.img));
      unpacked.clear();
      inputs.forEach((e) => window.removeEventListener(e, touched));
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(raf);
    };
  }, [n, lens.x, lens.y]);

  // Previous and Next scroll the page to that photo's stop, so scroll stays the only driver.
  const go = (i: number) => {
    const el = section.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: top - pinTop() + clamp(i, 0, n - 1) * window.innerHeight * PER, behavior: smooth ? "smooth" : "auto" });
  };

  const current = photos[front];
  const last = front === n - 1;

  return (
    <div ref={section} style={{ height: `calc(100svh - 4rem + ${(n - 1) * PER * 100}svh)` }}>
      {/* Fades in once it knows which photo you're on, so nothing pops. */}
      <div
        ref={pin}
        className="sticky top-16 h-[calc(100svh-4rem)]"
        style={{ opacity: ready ? 1 : 0, transition: "opacity 700ms cubic-bezier(0.23, 1, 0.32, 1)" }}
      >
        <div className="absolute inset-x-0 top-0 bottom-[6.5rem] overflow-hidden [container-type:size]">
          {photos.map((p, i) => {
              const isFront = i === front;
              return (
                <button
                  key={p.slug}
                  ref={(node) => {
                    cards.current[i] = node;
                  }}
                  type="button"
                  tabIndex={isFront ? 0 : -1}
                  aria-hidden={!isFront}
                  aria-label={`View larger: ${p.title}`}
                  onClick={() => setViewing(i)}
                  className="absolute inset-0 my-auto ml-auto block cursor-zoom-in overflow-hidden"
                  style={{
                    ...box(p),
                    zIndex: i + 1,
                    pointerEvents: isFront ? "auto" : "none",
                    visibility: i === 0 ? "visible" : "hidden",
                  }}
                >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photoSrc(p.slug, 1200)}
                        srcSet={photoSrcSet(p)}
                        sizes="(min-width: 1024px) 34vw, 1px"
                        width={p.width}
                        height={p.height}
                        alt={p.alt}
                        loading="lazy"
                        decoding="async"
                        draggable={false}
                        className="h-full w-full select-none object-cover"
                      />
                </button>
              );
            })}
          <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 z-50 h-full w-full" style={{ visibility: "hidden" }} />
          {/* Tells people the photos change with scroll; gone once they start. */}
          <div
            aria-hidden
            ref={hint}
            className="stack-hint pointer-events-none absolute bottom-3 left-0 z-[100] flex flex-col items-start gap-1.5 text-[0.8rem] text-silver"
          >
            <span className="whitespace-pre">
              {"Scroll to see more".split("").map((c, i) => (
                <span key={i} data-l className="inline-block will-change-transform">
                  {c}
                </span>
              ))}
            </span>
            <svg viewBox="0 0 14 22" className="h-[22px] w-[14px]" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
              <path d="M7 1v19M1.5 14.5 7 20l5.5-5.5" />
            </svg>
          </div>
        </div>

        <div className="absolute inset-x-0 bottom-0 flex h-[6.5rem] flex-col justify-end gap-2 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:flex-row sm:items-end sm:justify-between sm:gap-6">
          {/* How far through the set you are; fills as you scroll. */}
          <div aria-hidden className="absolute inset-x-0 top-5 h-px bg-graphite-rule">
            <div ref={bar} className="h-full origin-left bg-silver/80" style={{ transform: "scaleX(0)" }} />
          </div>
          <p aria-live="polite" className="min-w-0">
            <span key={current?.slug} className="block font-display text-[1.2rem] font-medium leading-tight text-rice">
              {current ? <CutIn lines={[current.title]} /> : null}
            </span>
            <span className="mt-1 block text-[0.9rem] text-silver">{current?.place}</span>
          </p>
          <div className="flex shrink-0 items-center gap-4">
            <button
              type="button"
              onClick={() => go(front - 1)}
              disabled={front === 0}
              className="min-h-11 px-1 text-[0.95rem] font-medium text-rice transition-colors duration-200 hover:text-chrome-light disabled:text-silver"
            >
              Previous
            </button>
            <span aria-hidden className="label text-silver">
              {String(front + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
            </span>
            {/* At the last print, Next becomes the way into the full set. */}
            {last && seeAll ? (
              <WorldLink
                href={seeAll.href}
                world="photos"
                className="link flex min-h-11 items-center px-1 text-[0.95rem] font-medium text-rice decoration-rice/50 hover:decoration-rice"
              >
                {seeAll.label}
              </WorldLink>
            ) : (
              <button
                type="button"
                onClick={() => go(front + 1)}
                disabled={last}
                className="min-h-11 px-1 text-[0.95rem] font-medium text-rice transition-colors duration-200 hover:text-chrome-light disabled:text-silver"
              >
                Next
              </button>
            )}
          </div>
        </div>
      </div>

      <Lightbox photos={photos} index={viewing} onClose={() => setViewing(null)} onIndex={setViewing} />
    </div>
  );
}
