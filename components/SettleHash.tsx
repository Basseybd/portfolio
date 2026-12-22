"use client";

import { useEffect } from "react";

// A link straight to a section far down the page picks its stop before the fonts are in,
// and the page gets shorter once they are. Land on the section again, unless the visitor
// has started scrolling.
export default function SettleHash({ id }: { id: string }) {
  useEffect(() => {
    if (window.location.hash !== `#${id}`) return;
    let moved = false;
    const stop = () => (moved = true);
    const events = ["touchstart", "wheel", "keydown", "pointerdown"] as const;
    events.forEach((e) => window.addEventListener(e, stop, { passive: true, once: true }));
    document.fonts?.ready.then(() => {
      if (!moved) document.getElementById(id)?.scrollIntoView();
      events.forEach((e) => window.removeEventListener(e, stop));
    });
    return () => {
      moved = true;
      events.forEach((e) => window.removeEventListener(e, stop));
    };
  }, [id]);
  return null;
}
