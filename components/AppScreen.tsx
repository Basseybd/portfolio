"use client";

import { useEffect, useRef, useState } from "react";
import type { App } from "@/lib/content";

// One app's screen in its phone frame. With a demo, the video plays over the still while
// it's on screen, and the still is the video's first frame, or its last, so it starts the way it loops.
// With reduced motion, or without scripts, the still stays put.
export default function AppScreen({ app }: { app: App }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [showing, setShowing] = useState(false);
  // What the visitor last asked for. Null means they haven't touched it.
  const [wanted, setWanted] = useState<boolean | null>(null);
  const [still, setStill] = useState(true);
  const [near, setNear] = useState(false);

  useEffect(() => {
    if (!app.demo) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setStill(reduce.matches);
    update();
    setReady(true);
    reduce.addEventListener("change", update);
    return () => reduce.removeEventListener("change", update);
  }, [app.demo]);

  useEffect(() => {
    const video = videoRef.current;
    if (!ready || !video) return;
    const seen = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), { threshold: 0.35 });
    seen.observe(video);
    return () => seen.disconnect();
  }, [ready]);

  const play = wanted ?? !still;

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

  return (
    <div className="relative">
      <div className="chrome-bezel overflow-hidden rounded-[2.2rem] p-[4px] md:rounded-[2.4rem] md:p-[5px]">
        <div className="relative overflow-hidden rounded-[1.95rem] md:rounded-[2.1rem]">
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
      </div>
      {ready && (
        <button
          type="button"
          onClick={() => setWanted(!play)}
          aria-label={play ? `Pause the ${app.name} demo` : `Play the ${app.name} demo`}
          className="absolute -bottom-[4.25rem] right-0 z-10 grid h-11 w-11 place-items-center rounded-full border border-ink/25 text-ink transition-colors hover:border-ink md:-bottom-[4.75rem]"
        >
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            {play ? <path d="M5.25 3v10M10.75 3v10" /> : <path d="M4.75 3v10l8-5z" />}
          </svg>
        </button>
      )}
    </div>
  );
}
