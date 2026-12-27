"use client";

import { useLayoutEffect, useRef, useState } from "react";
import WorkPixels from "@/components/WorkPixels";
import { selectedWork } from "@/lib/content";

const OUT = "cubic-bezier(0.23, 1, 0.32, 1)";

// Selected work as a short index. One project is open at a time, and the pixel
// panel draws a picture of it. The panel stays put while the list moves: beside
// it on wide screens, under the menu bar on phones.
export default function SelectedWork() {
  const [open, setOpen] = useState<number | null>(0);
  const [hover, setHover] = useState<number | null>(null);
  const lastOpen = useRef(0);
  const list = useRef<HTMLUListElement>(null);
  const before = useRef<{ tops: number[]; at: number } | null>(null);
  if (open !== null) lastOpen.current = open;
  const shown = selectedWork[hover ?? lastOpen.current] ?? selectedWork[0];

  const rows = () => Array.from(list.current?.children ?? []) as HTMLElement[];

  const toggle = (i: number) => {
    // Where every row is right now, mid-slide included, so a quick second tap carries on from there.
    before.current = { tops: rows().map((r) => r.getBoundingClientRect().top), at: i };
    setHover(null);
    setOpen((o) => (o === i ? null : i));
  };

  useLayoutEffect(() => {
    const was = before.current;
    before.current = null;
    if (!was) return;
    const els = rows();
    els.forEach((el) => el.getAnimations().forEach((a) => a.cancel()));
    // Closing a row above would pull the tapped one out from under the thumb. Hold it still.
    const shift = els[was.at].getBoundingClientRect().top - was.tops[was.at];
    if (Math.abs(shift) > 1) window.scrollBy({ top: shift, behavior: "instant" });
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (open !== null) {
      // If the text it opened runs off the screen, move just enough to show it, and never
      // so far that the title goes under the menu bar or the panel.
      const r = els[open].getBoundingClientRect();
      const title = els[open].querySelector("button");
      const clear = title ? parseFloat(getComputedStyle(title).scrollMarginTop) : 0;
      const by = Math.min(r.bottom + 16 - window.innerHeight, r.top - clear);
      if (by > 1) window.scrollBy({ top: by, behavior: still ? "instant" : "smooth" });
    }
    if (still) return;
    els.forEach((el, i) => {
      const d = was.tops[i] - el.getBoundingClientRect().top;
      if (Math.abs(d) > 1) {
        el.animate([{ transform: `translate3d(0, ${d}px, 0)` }, { transform: "none" }], { duration: 520, easing: OUT });
      }
    });
    if (open !== null) {
      els[open]
        .querySelector("[data-work-panel]")
        ?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 360, delay: 120, easing: "ease-out", fill: "backwards" });
    }
  }, [open]);

  return (
    <section id="work" aria-labelledby="work-title">
      <noscript>
        <style>{`[data-work-panel][hidden]{display:block}`}</style>
      </noscript>
      <div className="page pb-20 pt-16 sm:pb-28 sm:pt-24 lg:grid lg:grid-cols-12 lg:gap-x-12">
        <div className="contents lg:sticky lg:top-24 lg:col-span-5 lg:block lg:self-start">
          <h2
            id="work-title"
            className="font-display text-[min(2.6rem,13.5vw)] font-medium leading-[1.05] tracking-[-0.015em] sm:text-[3.25rem]"
          >
            Selected work
          </h2>
          <p className="mt-4 max-w-[32rem] text-[1.0625rem] leading-relaxed text-stone">
            Recent work at Capital One, shared without internal details. Each
            entry says exactly what my part was.
          </p>
          <div className="sticky top-16 z-10 -mx-1 mt-6 bg-ground px-1 pb-3 pt-3 [@media(max-height:500px)]:static lg:static lg:mx-0 lg:mt-10 lg:p-0">
            <div>
              <WorkPixels
                picture={shown.picture}
                className="h-[clamp(9rem,24svh,13rem)] w-full lg:h-[min(30rem,calc(100svh-23rem))] lg:min-h-[14rem]"
              />
            </div>
          </div>
        </div>

        <ul
          ref={list}
          onPointerLeave={() => setHover(null)}
          className="mt-1 [overflow-anchor:none] lg:col-span-6 lg:col-start-7 lg:mt-1"
        >
          {selectedWork.map((w, i) => {
            const on = open === i;
            return (
              <li key={w.title} className="border-b border-ink/20 first:lg:border-t">
                <h3>
                  <button
                    type="button"
                    aria-expanded={on}
                    aria-controls={`work-${i}`}
                    onClick={() => toggle(i)}
                    onPointerEnter={(e) => e.pointerType === "mouse" && setHover(i)}
                    className="work-row group flex w-full items-start justify-between gap-6 py-6 text-left lg:py-7"
                  >
                    <span className="min-w-0 break-words">
                      <span className="block text-balance font-display text-[1.65rem] font-medium leading-[1.15] tracking-[-0.01em] sm:text-[2.1rem]">
                        {w.title}
                      </span>{" "}
                      <span className="mt-1.5 block text-[1.0625rem] leading-snug text-stone transition-colors duration-200 group-hover:text-ink">
                        {w.outcome}
                      </span>
                    </span>
                    <svg
                      aria-hidden
                      viewBox="0 0 20 20"
                      className="mt-2 h-5 w-5 shrink-0 sm:mt-3"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.4"
                    >
                      <path d="M2 10h16" />
                      <path
                        d="M10 2v16"
                        className={`origin-center transition-transform duration-300 ease-out ${on ? "scale-y-0" : ""}`}
                      />
                    </svg>
                  </button>
                </h3>
                <div id={`work-${i}`} data-work-panel hidden={!on} className="pb-8 pr-6 sm:pr-11">
                  <p className="max-w-[38rem] text-[1.0625rem] leading-relaxed">{w.detail}</p>
                  <dl className="mt-5 flex flex-wrap items-baseline gap-x-5 gap-y-1">
                    <dt className="sr-only">My part</dt>
                    <dd className="text-[0.95rem] font-medium">{w.verb}</dd>
                    <dt className="sr-only">Stack</dt>
                    <dd className="label text-stone">{w.stack.join(", ")}</dd>
                  </dl>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
