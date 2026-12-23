"use client";

import { useEffect, useRef, useState } from "react";
import type { App } from "@/lib/content";

// One app in its phone. At rest the phone shows a home screen with the app's icon;
// hover it and the icon opens into the app, the way it does when you tap one, and the
// recording plays from the start. Move away and it closes back into the icon. A click
// or the button holds it open. Touch screens have no hover, so there the app opens
// by itself once its phone is in view. Under the video is a still of its first frame.
// With reduced motion, or without scripts, the app is simply open on that still.
export default function AppScreen({ app }: { app: App }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const iconRef = useRef<HTMLImageElement>(null);
  const [edge, setEdge] = useState<string>();
  const [ready, setReady] = useState(false);
  const [showing, setShowing] = useState(false);
  // What the visitor last asked for. Null means they haven't touched it.
  const [wanted, setWanted] = useState<boolean | null>(null);
  const [still, setStill] = useState(true);
  const [near, setNear] = useState(false);
  const [hover, setHover] = useState(false);
  const [canHover, setCanHover] = useState(false);

  useEffect(() => {
    if (!app.demo) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mouse = window.matchMedia("(hover: hover) and (pointer: fine)");
    const update = () => {
      setStill(reduce.matches);
      setCanHover(mouse.matches);
    };
    update();
    setReady(true);
    reduce.addEventListener("change", update);
    mouse.addEventListener("change", update);
    return () => {
      reduce.removeEventListener("change", update);
      mouse.removeEventListener("change", update);
    };
  }, [app.demo]);

  useEffect(() => {
    const video = videoRef.current;
    if (!ready || !video) return;
    const seen = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), { threshold: 0.35 });
    seen.observe(video);
    return () => seen.disconnect();
  }, [ready]);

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

  const play = wanted ?? (!still && (canHover ? hover : near));
  // Before scripts run, and with reduced motion, there is no home screen to open from.
  const open = !app.demo || !ready || still || play;

  // Every opening starts the recording over, like opening the app. It rewinds once
  // the app has closed, so the next opening never flashes the old frame.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || play || still) return;
    const rewind = window.setTimeout(() => {
      video.currentTime = 0;
    }, 500);
    return () => window.clearTimeout(rewind);
  }, [play, still]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    // A refused play (Low Power Mode on an iPhone) leaves the still up, and the button still works.
    if (play && near) {
      video.play().catch((error: DOMException) => {
        // Scrolling past quickly also cancels a play, and that one should start again next time.
        if (error.name === "NotAllowedError") setWanted(false);
      });
    }
    else video.pause();
  }, [play, near, ready]);

  const toggle = () => setWanted(!play);

  return (
    <div className="relative">
      <div
        className={`app-phone overflow-hidden rounded-[2.2rem] bg-ink p-[4px] md:rounded-[2.4rem] md:p-[5px] ${ready ? "cursor-pointer" : ""}`}
        data-open={open}
        onPointerEnter={(e) => e.pointerType === "mouse" && setHover(true)}
        onPointerLeave={(e) => {
          if (e.pointerType !== "mouse") return;
          setHover(false);
          // Closed by hand while the cursor was on it: the next hover opens it again.
          if (wanted === false) setWanted(null);
        }}
        onClick={ready ? toggle : undefined}
      >
        <div className="relative overflow-hidden rounded-[1.95rem] bg-graphite md:rounded-[2.1rem]">
          <span aria-hidden className="app-home">
            <span className="app-name">{app.name}</span>
          </span>
          <div className="app-window">
            <div className="app-live">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/apps/${app.slug}-780.webp`}
                srcSet={`/apps/${app.slug}-390.webp 390w, /apps/${app.slug}-780.webp 780w`}
                sizes="(min-width: 1024px) 340px, (min-width: 768px) 30vw, 68vw"
                width={780}
                height={1688}
                alt={app.alt}
                loading="lazy"
                decoding="async"
                className="block h-auto w-full"
              />
              {ready && (
                <video
                  ref={videoRef}
                  src={app.demo}
                  muted
                  loop
                  playsInline
                  preload="none"
                  aria-hidden
                  tabIndex={-1}
                  onPlaying={() => setShowing(true)}
                  className={`absolute inset-0 h-full w-full object-cover ${showing ? "" : "opacity-0"}`}
                />
              )}
            </div>
            {/* The icon, with its own edge color filling the rest of the window. */}
            <span aria-hidden className="app-cover" style={{ backgroundColor: edge }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img ref={iconRef} src={`/app-icon/${app.slug}`} width={192} height={192} alt="" decoding="async" />
            </span>
          </div>
        </div>
      </div>
      {ready && (
        <button
          type="button"
          onClick={toggle}
          aria-label={play ? `Close the ${app.name} demo` : `Play the ${app.name} demo`}
          className="absolute -bottom-[4.25rem] right-0 z-10 grid h-11 w-11 place-items-center rounded-full border border-ink/25 text-ink transition-colors hover:border-ink md:-bottom-[4.75rem]"
        >
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            {play ? <path d="M4 4l8 8M12 4l-8 8" /> : <path d="M4.75 3v10l8-5z" />}
          </svg>
        </button>
      )}
    </div>
  );
}
