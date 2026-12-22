"use client";

import { useEffect } from "react";

// A link straight to a section far down the page picks its stop before the fonts are in
// and before the timeline on /work pins, and both change the page's height. For the first
// couple of seconds, land on the section again whenever the height changes, unless the
// visitor has started scrolling.
export default function SettleHash({ id }: { id: string }) {
  useEffect(() => {
    if (window.location.hash !== `#${id}`) return;
    const events = ["touchstart", "wheel", "keydown", "pointerdown"] as const;
    const land = () => document.getElementById(id)?.scrollIntoView();
    const sized = new ResizeObserver(land);
    const stop = () => {
      sized.disconnect();
      window.clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, stop));
    };
    const timer = window.setTimeout(stop, 2500);
    events.forEach((e) => window.addEventListener(e, stop, { passive: true, once: true }));
    sized.observe(document.body);
    return stop;
  }, [id]);
  return null;
}
