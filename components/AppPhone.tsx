"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { App } from "@/lib/content";

// One phone with every app on its home screen, next to a list of the same apps. Hover or
// tap one, in either place, and its icon opens into the app and plays the recording.
// Picking another opens it over the first while that one shrinks back into its icon.
// Clicking an open app closes it. If nobody touches it, the middle app opens
// by itself, once.
// With reduced motion nothing opens or plays until it's picked.

/** Where each icon sits on the home screen, as its center in percent of the width. */
const columns = [21, 50, 79];

const quiet = "link inline-flex min-h-11 items-center text-[0.95rem] text-stone decoration-stone/50 hover:decoration-ink";

export default function AppPhone({ apps }: { apps: App[] }) {
  const phoneRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [still, setStill] = useState(true);
  const [near, setNear] = useState(false);
  const [settled, setSettled] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  // The app that was open before, so it stays above the other icons while it shrinks.
  const [last, setLast] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const [paused, setPaused] = useState(false);
  /** Goes up by one each time the recording should start over. */
  const [takes, setTakes] = useState(0);
  // Closing leaves the cursor over an icon. It has to leave the phone before hovering counts again.
  const justClosed = useRef(false);
  const hoverTimer = useRef(0);
  const openedAt = useRef(0);
  const moved = useRef(false);
  /** The app a hover is about to open. */
  const pending = useRef<string | null>(null);
  /** The app just closed from its row, which stays closed until the cursor leaves the row. */
  const skip = useRef<string | null>(null);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setStill(reduce.matches);
    update();
    setReady(true);
    reduce.addEventListener("change", update);
    return () => {
      reduce.removeEventListener("change", update);
      window.clearTimeout(hoverTimer.current);
    };
  }, []);

  useEffect(() => {
    const phone = phoneRef.current;
    if (!phone) return;
    const seen = new IntersectionObserver(
      ([entry]) => {
        setNear(entry.isIntersecting);
        setSettled(entry.intersectionRatio >= 0.7);
      },
      { threshold: [0, 0.25, 0.7] },
    );
    seen.observe(phone);
    return () => seen.disconnect();
  }, []);

  const show = useCallback((slug: string | null) => {
    window.clearTimeout(hoverTimer.current);
    pending.current = null;
    setPaused(false);
    setOpen((now) => {
      // Hovering an app that's already open changes nothing, so it isn't a new opening.
      if (now !== slug) {
        setLast(now);
        openedAt.current = performance.now();
      }
      return slug;
    });
  }, []);

  useEffect(() => {
    if (!ready || still || touched || !settled) return;
    const timer = window.setTimeout(() => {
      // Someone going through the list by keyboard picks for themselves.
      if (phoneRef.current?.closest("section")?.contains(document.activeElement)) return;
      setTouched(true);
      show(apps[Math.floor(apps.length / 2)].slug);
    }, 2600);
    return () => window.clearTimeout(timer);
  }, [ready, still, touched, settled, apps, show]);

  // Hovering counts only when the mouse itself moves. A page scrolling under a still
  // cursor would otherwise open whatever slides past it.
  useEffect(() => {
    let x = -1;
    let y = -1;
    const track = (e: PointerEvent) => {
      moved.current = e.clientX !== x || e.clientY !== y;
      x = e.clientX;
      y = e.clientY;
    };
    window.addEventListener("pointermove", track, { capture: true, passive: true });
    return () => window.removeEventListener("pointermove", track, { capture: true });
  }, []);

  // A short pause, so a cursor passing through on its way somewhere opens nothing.
  const hover = (slug: string) => ({
    onPointerMove: (e: React.PointerEvent) => {
      if (e.pointerType !== "mouse" || !moved.current || still || justClosed.current) return;
      if (open === slug || pending.current === slug || skip.current === slug) return;
      window.clearTimeout(hoverTimer.current);
      pending.current = slug;
      hoverTimer.current = window.setTimeout(() => {
        setTouched(true);
        show(slug);
      }, 110);
    },
    onPointerLeave: () => {
      window.clearTimeout(hoverTimer.current);
      pending.current = null;
      skip.current = null;
    },
  });

  // Hovering opens an app just before a click on the same spot lands. That click meant
  // open, so it doesn't close what it just opened.
  const justOpened = () => performance.now() - openedAt.current < 600;

  const pick = (slug: string) => {
    setTouched(true);
    if (open === slug) {
      if (justOpened()) return;
      skip.current = slug;
      show(null);
      return;
    }
    show(slug);
    // On a small screen the list sits under the phone, so bring the phone back.
    const box = phoneRef.current?.getBoundingClientRect();
    if (box && (box.top < 0 || box.bottom > window.innerHeight)) {
      const tall = box.height > window.innerHeight - 140;
      phoneRef.current?.scrollIntoView({ block: tall ? "start" : "center", behavior: still ? "instant" : "smooth" });
    }
  };

  const closeFromScreen = () => {
    if (justOpened()) return;
    justClosed.current = true;
    setTouched(true);
    show(null);
  };

  const current = apps.find((a) => a.slug === open);

  return (
    <div className="mt-10 grid items-center gap-x-12 gap-y-12 md:mt-14 md:grid-cols-12">
      <div className="md:order-2 md:col-span-6 lg:col-span-5 lg:col-start-8">
        <div
          ref={phoneRef}
          className="app-phone"
          data-open={open ?? ""}
          data-near={near}
          onPointerLeave={() => {
            justClosed.current = false;
          }}
        >
          <div className="app-screen">
            <div aria-hidden className="app-home">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/photos/2026-east-river-1200.webp"
                srcSet="/photos/2026-east-river-1200.webp 800w, /photos/2026-east-river-1620.webp 1080w"
                sizes="(min-width: 768px) 460px, 390px"
                width={800}
                height={1200}
                alt=""
                loading="lazy"
                decoding="async"
              />
              <Hint />
              {apps.map((a, i) => (
                <span key={a.slug} className="app-name" style={{ left: `${columns[i]}%` }}>
                  {a.name}
                </span>
              ))}
            </div>

            {apps.map((a, i) => (
              <Window
                key={a.slug}
                app={a}
                x={columns[i] - 50}
                open={open === a.slug}
                layer={open === a.slug ? 3 : last === a.slug ? 2 : 1}
                near={near}
                ready={ready}
                paused={paused}
                takes={takes}
                onRefused={() => setPaused(true)}
              />
            ))}

            {/* The list has the real buttons. These are the same thing for a mouse or a thumb. */}
            {ready &&
              !open &&
              apps.map((a, i) => (
                <span
                  key={a.slug}
                  aria-hidden
                  data-icon={a.slug}
                  className="app-tap"
                  style={{ left: `${columns[i]}%` }}
                  onClick={() => pick(a.slug)}
                  {...hover(a.slug)}
                />
              ))}
            {current && <span aria-hidden className="app-tap-close" onClick={closeFromScreen} />}
          </div>
        </div>
        {/* Its place is kept while the phone is on the home screen, so nothing jumps. */}
        <div className="mt-2 flex min-h-11 flex-wrap justify-center gap-x-6">
          {current && (
            <>
              {current.demo && (
                <>
                  <button type="button" onClick={() => setPaused((p) => !p)} aria-label={`${paused ? "Play" : "Pause"} the ${current.name} recording`} className={quiet}>
                    {paused ? "Play" : "Pause"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPaused(false);
                      setTakes((n) => n + 1);
                    }}
                    aria-label={`Replay the ${current.name} recording`}
                    className={quiet}
                  >
                    Replay
                  </button>
                </>
              )}
              <button type="button" onClick={() => show(null)} className={quiet}>
                Close {current.name}
              </button>
            </>
          )}
        </div>
      </div>

      <ul aria-label="iPhone apps" className="grid gap-9 md:order-1 md:col-span-6 md:gap-11">
        {apps.map((a) => (
          <li key={a.slug} className="app-item group" data-open={open === a.slug} {...hover(a.slug)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/app-icon/${a.slug}`} width={192} height={192} alt="" loading="lazy" decoding="async" className="app-item-icon" />
            <div className="min-w-0">
              <h3 className="font-display text-[1.75rem] font-medium leading-tight">
                <button
                  type="button"
                  aria-pressed={open === a.slug}
                  aria-label={`Open ${a.name} in the phone`}
                  onClick={() => pick(a.slug)}
                  className="app-item-button"
                >
                  {a.name}
                </button>
              </h3>
              <p className="mt-1 font-display text-[1.15rem] leading-snug">{a.line}</p>
              <p className="mt-2 max-w-[30rem] text-[1rem] leading-relaxed text-stone">{a.body}</p>
              <div className="flex min-h-11 flex-wrap items-center gap-x-6">
                {a.beta ? (
                  <a href={a.beta} target="_blank" rel="noopener noreferrer" className={`${quiet} relative z-[1]`} aria-label={`Join the beta of ${a.name} on TestFlight`}>
                    Join the beta
                  </a>
                ) : (
                  <a
                    href="#testflight"
                    onClick={() => window.dispatchEvent(new CustomEvent("testflight:pick", { detail: a.slug }))}
                    className={`${quiet} relative z-[1]`}
                    aria-label={`Join the beta of ${a.name}`}
                  >
                    Join the beta
                  </a>
                )}
                <Link href={`/work/${a.slug}`} className={`${quiet} relative z-[1]`} aria-label={`How it’s built: ${a.name}`}>
                  How it&rsquo;s built
                </Link>
                <span aria-hidden className="app-progress" data-progress={a.slug}>
                  <span />
                </span>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

type WindowProps = { app: App; x: number; open: boolean; layer: number; near: boolean; ready: boolean; paused: boolean; takes: number; onRefused: () => void };

// One app. Closed, it's cut down to a square and is its own icon on the home screen.
function Window({ app, x, open, layer, near, ready, paused, takes, onRefused }: WindowProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const iconRef = useRef<HTMLImageElement>(null);
  const [edge, setEdge] = useState<string>();
  const [showing, setShowing] = useState(false);
  const [gaveUp, setGaveUp] = useState(false);
  // Until the recording plays, the window stays the icon's color, so the still never flashes before the app's own opening.
  const loading = open && near && ready && !!app.demo && !showing && !gaveUp;

  useEffect(() => {
    if (!loading) return;
    const wait = window.setTimeout(() => setGaveUp(true), 1500);
    return () => window.clearTimeout(wait);
  }, [loading]);

  // The color at the icon's corner, so a new icon brings its own.
  useEffect(() => {
    const icon = iconRef.current;
    if (!icon) return;
    let gone = false;
    icon
      .decode()
      .then(() => {
        const ctx = document.createElement("canvas").getContext("2d");
        if (gone || !ctx) return;
        ctx.drawImage(icon, 0, 0);
        const [r, g, b] = Array.from(ctx.getImageData(1, 1, 1, 1).data);
        setEdge(`rgb(${r} ${g} ${b})`);
      })
      .catch(() => undefined);
    return () => {
      gone = true;
    };
  }, []);

  // A refused play (Low Power Mode on an iPhone) leaves the still up, and Play under the phone.
  const refused = useRef(onRefused);
  refused.current = onRefused;
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (open && near && !paused)
      video.play().catch((e: DOMException) => {
        if (e.name === "AbortError") return;
        setGaveUp(true);
        if (e.name === "NotAllowedError") refused.current();
      });
    else video.pause();
  }, [open, near, ready, paused]);

  const taken = useRef(takes);
  useEffect(() => {
    if (taken.current === takes) return;
    taken.current = takes;
    if (open && videoRef.current) videoRef.current.currentTime = 0;
  }, [takes, open]);

  // Rewound once it's closed, so the next opening starts over without flashing the old frame.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || open) return;
    const rewind = window.setTimeout(() => {
      video.currentTime = 0;
    }, 600);
    return () => window.clearTimeout(rewind);
  }, [open]);

  // The row of squares in the list fills in as the recording plays, one square at a time.
  useEffect(() => {
    const video = videoRef.current;
    const bar = document.querySelector<HTMLElement>(`[data-progress="${app.slug}"] > span`);
    if (!video || !bar || !open || !near) return;
    let frame = 0;
    const tick = () => {
      const done = video.duration ? video.currentTime / video.duration : 0;
      bar.style.clipPath = `inset(0 ${100 - Math.ceil(done * 12) * (100 / 12)}% 0 0)`;
      frame = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, [open, near, ready, app.slug]);

  return (
    <div className="app-window" data-app={app.slug} data-open={open} data-loading={loading} style={{ zIndex: layer, "--x": `${x}%` } as React.CSSProperties}>
      <div className="app-live">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={app.still ? `/app-still/${app.slug}` : `/apps/${app.slug}-780.webp`}
          srcSet={app.still ? undefined : `/apps/${app.slug}-390.webp 390w, /apps/${app.slug}-780.webp 780w`}
          sizes="(min-width: 768px) 340px, 290px"
          width={780}
          height={1688}
          alt={app.alt}
          loading="lazy"
          decoding="async"
          className="block h-full w-full object-cover"
        />
        {ready && app.demo && (
          <video
            ref={videoRef}
            muted
            loop
            playsInline
            preload="none"
            aria-hidden
            tabIndex={-1}
            onPlaying={() => setShowing(true)}
            className={`absolute inset-0 h-full w-full object-cover ${showing ? "" : "opacity-0"}`}
          >
            <source src={app.demo} type="video/mp4" />
            {app.demoCopy && <source src={app.demoCopy} type="video/mp4" />}
          </video>
        )}
      </div>
      {/* The icon, with its own edge color filling the rest of the window. */}
      <span aria-hidden className="app-cover" style={{ backgroundColor: edge }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img ref={iconRef} src={`/app-icon/${app.slug}`} width={192} height={192} alt="" decoding="async" />
      </span>
    </div>
  );
}

// An arrow in pixels, pointing down at the icons.
const rows = [
  "   ###   ",
  "   ###   ",
  "   ###   ",
  "   ###   ",
  "   ###   ",
  "   ###   ",
  "#########",
  " ####### ",
  "  #####  ",
  "   ###   ",
  "    #    ",
];

function Hint() {
  return (
    <span className="app-hint">
      <span className="app-hint-mouse">Hover or click to open</span>
      <span className="app-hint-touch">Tap one to open</span>
      <svg viewBox="0 0 9 11" fill="currentColor" shapeRendering="crispEdges">
        {rows.map((row, y) => (
          <rect key={y} x={row.indexOf("#")} y={y} width={row.trim().length} height="1" />
        ))}
      </svg>
    </span>
  );
}
