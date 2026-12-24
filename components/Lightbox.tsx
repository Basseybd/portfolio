"use client";

import { useEffect, useLayoutEffect, useRef, type MutableRefObject } from "react";
import CutIn from "@/components/CutIn";
import type { PrintStand } from "@/components/prints/PrintsScene";
import { photoSrc, photoSrcSet, type Photo } from "@/lib/content";
import { between, onto, quadOf, type Quad } from "@/lib/quad";

type Props = {
  photos: Photo[];
  index: number | null;
  /** The 3D table, while it's up: photos rise off it and drop back onto it. */
  stand?: MutableRefObject<PrintStand | null>;
  /** Going true closes the viewer the same way its own Close does. */
  closing?: boolean;
  onClose: () => void;
  onIndex: (i: number) => void;
};

// Full-screen viewer, moving like iOS Photos: the photo grows out of the
// thumbnail you tapped and flies back into it on close; Next and Previous slide
// the photos past each other; on touch the photo follows your finger, sideways
// to change photos and down to close. Pinch, double tap, a trackpad pinch or the
// plus and minus keys zoom in; a zoomed photo drags around inside its edges.
// Arrow keys, Escape and a click outside the
// photo work too. Transforms, opacity and a little blur only; reduced motion
// gets plain cuts.

const OPEN_MS = 560;
const CLOSE_MS = 460;
const DROP_MS = 300; // the dark lifting as a photo falls back to the table
const SLIDE_MS = 480;
const MORPH = "cubic-bezier(0.32, 0.72, 0, 1)"; // long, soft landing for flights
const OUT = "cubic-bezier(0.23, 1, 0.32, 1)"; // strong ease-out for entrances

const MAX_ZOOM = 4;
const TAP_ZOOM = 2.5;
type View = { s: number; x: number; y: number };
const HOME: View = { s: 1, x: 0, y: 0 };
const css = (v: View) => `translate3d(${v.x}px, ${v.y}px, 0) scale(${v.s})`;
const limit = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

// The thumbnail for a photo, if one is on screen behind the viewer.
function visibleThumb(slug: string, dlg: HTMLElement) {
  for (const img of Array.from(document.querySelectorAll<HTMLImageElement>(`img[src*="/photos/${slug}-"]`))) {
    if (dlg.contains(img) || getComputedStyle(img).visibility === "hidden") continue;
    const r = img.getBoundingClientRect();
    if (r.width < 2 || r.bottom < 0 || r.top > window.innerHeight || r.right < 0 || r.left > window.innerWidth) continue;
    return img;
  }
  return null;
}

// A fixed copy of an image where it sits on screen, to fly around.
function ghostOf(img: HTMLImageElement, r: DOMRect) {
  const g = document.createElement("img");
  g.src = img.currentSrc || img.src;
  g.alt = "";
  g.setAttribute("aria-hidden", "true");
  g.dataset.lbGhost = "";
  Object.assign(g.style, {
    position: "fixed",
    left: `${r.left}px`,
    top: `${r.top}px`,
    width: `${r.width}px`,
    height: `${r.height}px`,
    margin: "0",
    maxWidth: "none",
    objectFit: "cover",
    transformOrigin: "0 0",
    pointerEvents: "none",
    zIndex: "5",
  });
  return g;
}

// The transform that lands box `from` on box `to` (same shape, centered).
function fly(from: DOMRect, to: DOMRect) {
  const s = to.width / from.width;
  const dy = to.top + to.height / 2 - (from.top + (from.height * s) / 2);
  return `translate3d(${to.left - from.left}px, ${dy}px, 0) scale(${s})`;
}

// A copy of a photo as a print, white border and all, carried between a spot on the 3D
// table and the photo's place in the viewer. The border fades as it nears the viewer.
function printOf(src: string, w: number, h: number) {
  const g = document.createElement("div");
  g.dataset.lbGhost = "";
  g.setAttribute("aria-hidden", "true");
  Object.assign(g.style, { position: "fixed", left: "0", top: "0", width: `${w}px`, height: `${h}px`, transformOrigin: "0 0", pointerEvents: "none", zIndex: "5", willChange: "transform" });
  const paper = document.createElement("div");
  Object.assign(paper.style, { position: "absolute", inset: `${-w / 18}px`, background: "#EFF0EE" });
  const img = document.createElement("img");
  img.src = src;
  img.alt = "";
  Object.assign(img.style, { position: "absolute", inset: "0", width: "100%", height: "100%", maxWidth: "none", objectFit: "cover" });
  g.append(paper, img);
  const put = (from: Quad, to: Quad, t: number, border: number) => {
    g.style.transform = onto(between(from, to, t), w, h);
    paper.style.opacity = String(border);
  };
  const carry = (from: Quad, to: Quad, ms: number) => {
    // The browser keeps the time and the easing; each frame only asks how far along it is.
    const clock = g.animate([{ opacity: 1 }, { opacity: 1 }], { duration: ms, easing: MORPH, fill: "forwards" });
    let raf = 0;
    const tick = () => {
      const t = clock.effect?.getComputedTiming().progress ?? 1;
      put(from, to, t, 1 - t);
      if (g.isConnected && clock.playState !== "finished") raf = requestAnimationFrame(tick);
    };
    tick();
    return clock.finished.finally(() => cancelAnimationFrame(raf)).then(() => put(from, to, 1, 0));
  };
  return { g, img, put, carry };
}

export default function Lightbox({ photos, index, stand, closing: told = false, onClose, onIndex }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const veil = useRef<HTMLDivElement>(null);
  const shot = useRef<HTMLImageElement>(null);
  const reduce = useRef(false);
  const closing = useRef(false);
  const dir = useRef(0); // the way the last step went: 1 next, -1 previous
  const hidden = useRef<HTMLImageElement | null>(null); // thumbnail hidden under a flight
  const drag = useRef<{ x: number; y: number; t: number; axis: "x" | "y" | null; dx: number; dy: number; from: View } | null>(null);
  const dragged = useRef(false);
  const stage = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const zoom = useRef<View>(HOME); // where the photo is heading, or resting
  const glide = useRef<Animation | null>(null); // the photo easing to `zoom`
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; x: number; y: number; atX: number; atY: number; from: View } | null>(null);
  const pan = useRef<{ x: number; y: number; from: View; t: number; vx: number; vy: number } | null>(null);
  const tap = useRef<{ x: number; y: number; t: number } | null>(null);
  const pressed = useRef<{ x: number; y: number; t: number } | null>(null);

  const current = index === null ? null : photos[index];
  const slug = current?.slug;
  const slugRef = useRef(slug);
  slugRef.current = slug;
  const indexRef = useRef(index);
  indexRef.current = index;
  const lifted = useRef<number | null>(null); // the print that's off the table
  const open = index !== null;

  const parts = () => Array.from(ref.current?.querySelectorAll<HTMLElement>("[data-lb-ui]") ?? []);
  const showThumb = () => {
    if (hidden.current) hidden.current.style.visibility = "";
    hidden.current = null;
  };
  // Where the photo goes in the viewer. Before it loads it has no size, so work it out.
  const place = (img: HTMLImageElement): DOMRect => {
    const r = img.getBoundingClientRect();
    const box = stage.current;
    if ((r.width > 2 && r.height > 2) || !box) return r;
    const b = box.getBoundingClientRect();
    const pad = getComputedStyle(box);
    const w = b.width - parseFloat(pad.paddingLeft) - parseFloat(pad.paddingRight);
    const [pw, ph] = [Number(img.getAttribute("width")), Number(img.getAttribute("height"))];
    // Never wider than the size it asks for, the same as once it has loaded.
    const s = Math.min(w / pw, b.height / ph, (parseFloat(img.sizes) || Infinity) / pw);
    return new DOMRect(b.left + (b.width - pw * s) / 2, b.top + (b.height - ph * s) / 2, pw * s, ph * s);
  };
  // Settle any flight still in the air: the real photo takes over.
  const land = () => {
    ref.current?.querySelectorAll("[data-lb-ghost]").forEach((g) => g.remove());
    if (shot.current) shot.current.style.opacity = "";
    showThumb();
  };

  // Open: the photo grows out of its thumbnail while the dark comes up behind it.
  useLayoutEffect(() => {
    const dlg = ref.current;
    if (!dlg) return;
    if (!open) {
      if (dlg.open) dlg.close();
      return;
    }
    if (dlg.open) return;
    reduce.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    closing.current = false;
    dir.current = 0;
    dlg.showModal();
    if (reduce.current) return;

    const img = shot.current;
    veil.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 340, easing: OUT, fill: "backwards" });
    parts().forEach((p) =>
      // `translate`, not `transform`, so the side buttons keep their own centering.
      p.animate([{ opacity: 0, translate: "0 8px" }, { opacity: 1, translate: "0 0" }], {
        duration: 380,
        delay: 180,
        easing: OUT,
        fill: "backwards",
      }),
    );
    if (!img) return;
    const at = indexRef.current;
    const table = stand?.current;
    if (table && at !== null) {
      // Off the table: a copy takes the print's place, then rises to fill the screen.
      const home = place(img);
      const print = printOf(photoSrc(photos[at].slug, 640), home.width, home.height);
      img.style.opacity = "0";
      print.g.style.visibility = "hidden";
      dlg.appendChild(print.g);
      void Promise.race([print.img.decode().catch(() => undefined), wait(200)]).then(async () => {
        if (!print.g.isConnected) return; // closed already
        const from = table.lift(at);
        lifted.current = at;
        if (from) {
          print.put(from, quadOf(home), 0, 1);
          print.g.style.visibility = "";
          await print.carry(from, quadOf(home), OPEN_MS + 60);
          await Promise.race([img.decode().catch(() => undefined), wait(700)]);
        }
        if (!print.g.isConnected) return;
        img.style.opacity = "";
        await print.g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: "ease-out", fill: "forwards" }).finished;
        print.g.remove();
      }).catch(() => print.g.remove());
      return;
    }
    const thumb = slugRef.current ? visibleThumb(slugRef.current, dlg) : null;
    if (!thumb) {
      img.animate(
        [
          { opacity: 0, transform: "scale(0.96)", filter: "blur(8px)" },
          { opacity: 1, transform: "none", filter: "blur(0px)" },
        ],
        { duration: 440, easing: OUT, fill: "backwards" },
      );
      return;
    }
    const from = thumb.getBoundingClientRect();
    const g = ghostOf(thumb, from);
    dlg.appendChild(g);
    thumb.style.visibility = "hidden";
    hidden.current = thumb;
    img.style.opacity = "0";
    g.animate([{ transform: "none" }, { transform: fly(from, place(img)) }], {
      duration: OPEN_MS,
      easing: MORPH,
      fill: "forwards",
    })
      .finished.then(async () => {
        // Swap in the sharp photo once it's decoded; the copy fades off it.
        await Promise.race([img.decode().catch(() => undefined), wait(700)]);
        img.style.opacity = "";
        showThumb();
        await g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: "ease-out", fill: "forwards" }).finished;
        g.remove();
      })
      .catch(() => g.remove());
    // Runs once per opening. Which photo and which table are read as they are then.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Next and Previous on the table: the last photo's print goes back and this one's is taken.
  useEffect(() => {
    const table = stand?.current;
    if (!table || index === null || lifted.current === null || lifted.current === index) return;
    table.release(lifted.current);
    table.lift(index);
    lifted.current = index;
  }, [index, stand]);

  useEffect(() => {
    const dlg = ref.current;
    if (!dlg) return;
    const handle = () => onClose();
    dlg.addEventListener("close", handle);
    return () => dlg.removeEventListener("close", handle);
  }, [onClose]);

  // Zoom. `zoom` is a scale and an offset from where the photo rests at 1x.
  const markZoom = () => {
    const dlg = ref.current;
    if (!dlg) return;
    if (zoom.current.s > 1.01) {
      // Next, Previous and the caption step aside while zoomed, so don't leave focus on one of them.
      if (!("zoomed" in dlg.dataset) && dlg.contains(document.activeElement)) closeButton.current?.focus();
      dlg.dataset.zoomed = "";
    } else delete dlg.dataset.zoomed;
  };
  const resetZoom = () => {
    zoom.current = HOME;
    glide.current?.cancel();
    glide.current = null;
    fingers.current.clear();
    pinch.current = pan.current = tap.current = pressed.current = drag.current = null;
    markZoom();
  };
  // Where the photo is on screen right now, glides and swipes included.
  const seen = (): View => {
    if (!shot.current) return HOME;
    const m = new DOMMatrixReadOnly(getComputedStyle(shot.current).transform);
    return { s: m.a, x: m.e, y: m.f };
  };
  // Freeze the photo wherever a glide has got to, so the next move starts from there.
  const holdStill = () => {
    const img = shot.current;
    if (!img || !glide.current) return;
    const at = seen();
    glide.current.cancel();
    glide.current = null;
    zoom.current = at;
    img.style.transform = css(zoom.current);
  };
  const setView = (v: View) => {
    zoom.current = v;
    if (shot.current) shot.current.style.transform = css(v);
    markZoom();
  };
  // The nearest view with the photo still covering the stage, or centered if it's smaller.
  const inside = (v: View): View => {
    const img = shot.current;
    const box = stage.current;
    const s = limit(v.s, 1, MAX_ZOOM);
    if (!img || !box || s <= 1.01) return HOME;
    const mx = Math.max(0, (img.offsetWidth * s - box.clientWidth) / 2);
    const my = Math.max(0, (img.offsetHeight * s - box.clientHeight) / 2);
    return { s, x: limit(v.x, -mx, mx), y: limit(v.y, -my, my) };
  };
  const glideTo = (target: View) => {
    const img = shot.current;
    if (!img) return;
    holdStill();
    const from = img.style.transform || css(HOME);
    zoom.current = target;
    img.style.transform = target.s === 1 ? "" : css(target);
    markZoom();
    if (target.s > 1) img.sizes = "2400px"; // past 1x, take the sharpest file
    if (reduce.current) return;
    const a = img.animate([{ transform: from }, { transform: css(target) }], { duration: 380, easing: OUT });
    glide.current = a;
    a.onfinish = () => {
      if (glide.current === a) glide.current = null;
    };
  };
  // Scale to `s` with whatever is under (x, y) staying under it.
  const around = (from: View, s: number, x: number, y: number, toX = x, toY = y): View => {
    const box = stage.current?.getBoundingClientRect();
    if (!box) return from;
    const cx = box.left + box.width / 2;
    const cy = box.top + box.height / 2;
    const k = s / from.s;
    return { s, x: toX - cx - (x - cx - from.x) * k, y: toY - cy - (y - cy - from.y) * k };
  };
  const zoomBy = (k: number) => {
    const box = stage.current?.getBoundingClientRect();
    if (box) glideTo(inside(around(zoom.current, limit(zoom.current.s * k, 1, MAX_ZOOM), box.left + box.width / 2, box.top + box.height / 2)));
  };
  const canZoom = () => !closing.current && shot.current?.style.opacity !== "0";

  // A trackpad pinch arrives as a wheel with ctrl held. Zoom the photo, not the page.
  useEffect(() => {
    const box = stage.current;
    if (!box) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && zoom.current.s <= 1) return;
      e.preventDefault();
      if (!canZoom()) return;
      holdStill();
      const z = zoom.current;
      if (e.ctrlKey) {
        if (shot.current) shot.current.sizes = "2400px";
        setView(inside(around(z, limit(z.s * Math.exp(-e.deltaY * 0.01), 1, MAX_ZOOM), e.clientX, e.clientY)));
      } else setView(inside({ s: z.s, x: z.x - e.deltaX, y: z.y - e.deltaY }));
    };
    box.addEventListener("wheel", onWheel, { passive: false });
    // Turning the phone changes the edges, so bring a zoomed photo back inside them.
    const turned = new ResizeObserver(() => {
      if (zoom.current.s > 1.01 && !pinch.current) setView(inside(zoom.current));
    });
    turned.observe(box);
    return () => {
      box.removeEventListener("wheel", onWheel);
      turned.disconnect();
    };
    // Everything it reads lives in refs; the stage mounts and unmounts with `open`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Close: the photo flies back into its thumbnail (or sinks away if that's off
  // screen) and the page comes back up around it.
  const close = () => {
    const dlg = ref.current;
    if (!dlg?.open || closing.current) return;
    closing.current = true;
    holdStill();
    const img = shot.current;
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      dlg.querySelectorAll("[data-lb-ghost]").forEach((g) => g.remove());
      dlg.getAnimations({ subtree: true }).forEach((a) => a.cancel());
      [img, veil.current, ...parts()].forEach((el) => el?.removeAttribute("style"));
      resetZoom();
      showThumb();
      if (lifted.current !== null) stand?.current?.release(lifted.current);
      lifted.current = null;
      dlg.close();
    };
    if (reduce.current || !img) return finish();
    land();

    const from = img.getBoundingClientRect(); // includes any drag
    const v = veil.current;
    v?.animate([{ opacity: v.style.opacity || 1 }, { opacity: 0 }], { duration: CLOSE_MS, easing: OUT, fill: "forwards" });
    parts().forEach((p) => p.animate([{ opacity: p.style.opacity || 1 }, { opacity: 0 }], { duration: 160, easing: "ease-out", fill: "forwards" }));
    const table = stand?.current;
    const at = lifted.current;
    if (table && at !== null && table.drop(at, from)) {
      // Let go: the print falls from right here. A copy rides on it above the dark until that's gone.
      const print = printOf(img.currentSrc || img.src, from.width, from.height);
      dlg.appendChild(print.g);
      img.style.opacity = "0";
      v?.animate([{ opacity: v.style.opacity || 1 }, { opacity: 0 }], { duration: DROP_MS, easing: "ease-out", fill: "forwards" });
      const start = performance.now();
      const ride = () => {
        if (finished) return;
        const t = (performance.now() - start) / DROP_MS;
        const spot = table.where(at);
        if (t >= 1 || !spot) return finish();
        print.put(spot, spot, 0, Math.min(1, t * 1.6));
        requestAnimationFrame(ride);
      };
      ride();
      window.setTimeout(finish, DROP_MS + 400);
      return;
    }
    const g = ghostOf(img, from);
    dlg.appendChild(g);
    img.style.opacity = "0";
    const thumb = slugRef.current ? visibleThumb(slugRef.current, dlg) : null;
    let flight: Animation;
    if (thumb) {
      thumb.style.visibility = "hidden";
      hidden.current = thumb;
      flight = g.animate([{ transform: "none" }, { transform: fly(from, thumb.getBoundingClientRect()) }], {
        duration: CLOSE_MS,
        easing: MORPH,
        fill: "forwards",
      });
    } else {
      g.style.transformOrigin = "50% 50%";
      flight = g.animate(
        [
          { opacity: 1, transform: "none" },
          { opacity: 0, transform: "translate3d(0, 24px, 0) scale(0.94)" },
        ],
        { duration: 320, easing: OUT, fill: "forwards" },
      );
    }
    flight.finished.then(finish, finish);
    // A hidden tab never runs the flight; close anyway.
    window.setTimeout(finish, CLOSE_MS + 400);
  };

  useEffect(() => {
    if (told) close();
    // `close` reads everything it needs from refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [told]);

  // Next and Previous: the photo slides off the way you're going and the next
  // one comes in from the other side, softened by a little blur.
  const step = (delta: number) => {
    const dlg = ref.current;
    const img = shot.current;
    if (index === null || photos.length < 2 || closing.current) return;
    holdStill();
    land();
    if (dlg && img && !reduce.current) {
      const r = img.getBoundingClientRect(); // starts where a swipe left it
      const g = ghostOf(img, r);
      g.style.transformOrigin = "50% 50%";
      dlg.appendChild(g);
      const shift = Math.min(240, r.width * 0.35);
      g.animate(
        [
          { opacity: 1, transform: "none", filter: "blur(0px)" },
          { opacity: 0, transform: `translate3d(${-delta * shift}px, 0, 0) scale(0.96)`, filter: "blur(6px)" },
        ],
        { duration: 340, easing: OUT, fill: "forwards" },
      ).finished.then(
        () => g.remove(),
        () => g.remove(),
      );
    }
    resetZoom();
    dir.current = delta;
    onIndex((index + delta + photos.length) % photos.length);
  };

  useLayoutEffect(() => {
    const img = shot.current;
    const d = dir.current;
    if (!img || !d) return;
    dir.current = 0;
    if (reduce.current) return;
    const shift = Math.min(240, img.getBoundingClientRect().width * 0.35);
    const timing: KeyframeAnimationOptions = { duration: SLIDE_MS, delay: 40, easing: OUT, fill: "backwards" };
    img.animate([{ opacity: 0, filter: "blur(6px)" }, { opacity: 1, filter: "blur(0px)" }], timing);
    // The move is a glide, so a finger that lands mid-slide picks the photo up where it is.
    const slide = img.animate([{ transform: `translate3d(${d * shift}px, 0, 0) scale(0.98)` }, { transform: "none" }], timing);
    glide.current = slide;
    slide.onfinish = () => {
      if (glide.current === slide) glide.current = null;
    };
  }, [slug]);

  // Fingers. One at 1x: sideways changes photos, down closes. Two: pinch. One
  // while zoomed (or the mouse): pan. Two quick taps: zoom to that spot and back.
  const startPan = (x: number, y: number) => {
    pan.current = { x, y, from: zoom.current, t: performance.now(), vx: 0, vy: 0 };
  };
  const startPinch = () => {
    const [a, b] = Array.from(fingers.current.values());
    const x = (a.x + b.x) / 2;
    const y = (a.y + b.y) / 2;
    pinch.current = { dist: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), x, y, atX: x, atY: y, from: zoom.current };
  };
  const unswipe = () => {
    glideTo(HOME);
    const v = veil.current;
    if (v?.style.opacity) {
      v.animate([{ opacity: v.style.opacity }, { opacity: 1 }], { duration: 320, easing: OUT });
      v.style.opacity = "";
    }
    parts().forEach((p) => (p.style.opacity = ""));
  };
  const onPointerDown = (e: React.PointerEvent) => {
    if (fingers.current.size === 0) dragged.current = false;
    if ((e.target as Element).closest("button") || e.button !== 0 || !canZoom()) return;
    const touch = e.pointerType !== "mouse";
    pressed.current = fingers.current.size ? null : { x: e.clientX, y: e.clientY, t: performance.now() };
    if (!touch && zoom.current.s <= 1) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    holdStill();
    if (fingers.current.size === 2) {
      // A swipe that turns into a pinch starts the pinch from where the swipe had the photo.
      const d = drag.current;
      if (d) zoom.current = seen();
      if (d?.axis === "y") {
        if (veil.current) veil.current.style.opacity = "";
        parts().forEach((p) => (p.style.opacity = ""));
      }
      drag.current = pan.current = tap.current = null;
      dragged.current = true;
      startPinch();
      if (shot.current) shot.current.sizes = "2400px";
    } else if (fingers.current.size === 1) {
      if (zoom.current.s > 1.01) startPan(e.clientX, e.clientY);
      else {
        // Caught on its way back from a swipe: pick it up where it is.
        // The leftover offset only draws the photo; what the swipe means is up to the finger.
        const from = zoom.current;
        zoom.current = HOME;
        drag.current = { x: e.clientX, y: e.clientY, t: performance.now(), axis: null, dx: 0, dy: 0, from };
      }
    }
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const f = fingers.current.get(e.pointerId);
    const img = shot.current;
    if (!f || !img || closing.current) return;
    if (pan.current) {
      const now = performance.now();
      const ms = Math.max(1, now - pan.current.t);
      pan.current.vx = pan.current.vx * 0.6 + ((e.clientX - f.x) / ms) * 0.4;
      pan.current.vy = pan.current.vy * 0.6 + ((e.clientY - f.y) / ms) * 0.4;
      pan.current.t = now;
    }
    f.x = e.clientX;
    f.y = e.clientY;
    const p = pinch.current;
    if (p && fingers.current.size >= 2) {
      const [a, b] = Array.from(fingers.current.values());
      let s = (p.from.s * Math.hypot(a.x - b.x, a.y - b.y)) / p.dist;
      // Past either end it gives a little, then settles back on release.
      if (s < 1) s = 1 - (1 - s) * 0.4;
      if (s > MAX_ZOOM) s = MAX_ZOOM + (s - MAX_ZOOM) * 0.2;
      p.atX = (a.x + b.x) / 2;
      p.atY = (a.y + b.y) / 2;
      setView(around(p.from, s, p.x, p.y, p.atX, p.atY));
      return;
    }
    if (pan.current) {
      const q = pan.current;
      const want = { s: q.from.s, x: q.from.x + e.clientX - q.x, y: q.from.y + e.clientY - q.y };
      const edge = inside(want);
      if (Math.hypot(e.clientX - q.x, e.clientY - q.y) > 6) dragged.current = true;
      setView({ s: want.s, x: edge.x + (want.x - edge.x) * 0.3, y: edge.y + (want.y - edge.y) * 0.3 });
      return;
    }
    const d = drag.current;
    if (!d) return;
    d.dx = e.clientX - d.x;
    d.dy = e.clientY - d.y;
    if (!d.axis && Math.hypot(d.dx, d.dy) > 8) d.axis = Math.abs(d.dx) > Math.abs(d.dy) ? "x" : "y";
    if (d.axis === "x") img.style.transform = css({ ...d.from, x: d.from.x + d.dx });
    if (d.axis === "y") {
      const down = Math.max(0, d.dy);
      const k = Math.min(1, down / window.innerHeight);
      img.style.transform = css({ s: d.from.s * (1 - k * 0.35), x: d.from.x + d.dx * 0.6, y: d.from.y + down });
      if (veil.current) veil.current.style.opacity = String(Math.max(0, 1 - k * 1.6));
      parts().forEach((p) => (p.style.opacity = String(Math.max(0, 1 - k * 4))));
    }
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const held = fingers.current.delete(e.pointerId);
    if (closing.current) return;
    const cancelled = e.type === "pointercancel";
    const now = performance.now();

    if (pinch.current) {
      if (fingers.current.size >= 2) return startPinch(); // a third finger left: measure from the two that stayed
      const { atX, atY } = pinch.current;
      pinch.current = null;
      const rest = Array.from(fingers.current.values())[0];
      // One finger stays down: carry on as a pan, unless the photo is back at its own size.
      const z = zoom.current;
      if (z.s < 1.1) return glideTo(HOME); // barely a pinch
      if (rest) return startPan(rest.x, rest.y);
      return glideTo(inside(z.s > MAX_ZOOM ? around(z, MAX_ZOOM, atX, atY) : z));
    }

    // Two quick taps in the same place.
    const down = pressed.current;
    pressed.current = null;
    if (!cancelled && down && now - down.t < 300 && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 10 && canZoom()) {
      const first = tap.current;
      if (first && now - first.t < 320 && Math.hypot(e.clientX - first.x, e.clientY - first.y) < 32) {
        tap.current = pan.current = drag.current = null;
        dragged.current = true;
        return glideTo(zoom.current.s > 1.01 ? HOME : inside(around(HOME, TAP_ZOOM, e.clientX, e.clientY)));
      }
      // Only a tap on the photo starts a double tap; one beside it closes the viewer.
      const r = shot.current?.getBoundingClientRect();
      const on = r && e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
      tap.current = on ? { x: e.clientX, y: e.clientY, t: now } : null;
    }
    if (!held) return;

    if (pan.current) {
      const q = pan.current;
      pan.current = null;
      const flick = now - q.t < 60 && !cancelled ? 140 : 0;
      return glideTo(inside({ ...zoom.current, x: zoom.current.x + q.vx * flick, y: zoom.current.y + q.vy * flick }));
    }

    const d = drag.current;
    const img = shot.current;
    drag.current = null;
    if (!d || !img) return;
    if (!d.axis) {
      if (img.style.transform) glideTo(HOME);
      return;
    }
    dragged.current = true;
    if (cancelled) return unswipe();
    const ms = Math.max(1, now - d.t);
    if (d.axis === "x" && photos.length > 1 && (Math.abs(d.dx) > 60 || Math.abs(d.dx / ms) > 0.45)) return step(d.dx < 0 ? 1 : -1);
    if (d.axis === "y" && (d.dy > 110 || d.dy / ms > 0.5)) return close();
    unswipe(); // Not far enough.
  };
  // A swipe that ends on the background shouldn't count as a click outside.
  const clickedOutside = (e: React.MouseEvent) => {
    if (dragged.current) {
      dragged.current = false;
      return;
    }
    // The stage holds the pointer during a touch, so go by where the click was, not its target.
    const r = shot.current?.getBoundingClientRect();
    if (r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) return;
    if (e.target === e.currentTarget) close();
  };

  const prev = index === null || photos.length < 2 ? null : photos[(index - 1 + photos.length) % photos.length];
  const next = index === null || photos.length < 2 ? null : photos[(index + 1) % photos.length];
  // Ask for the size the photo really shows at, so the next ones are already cached at that size.
  const sizes = (p: Photo) => {
    if (typeof window === "undefined") return "100vw";
    const wide = window.innerWidth >= 640;
    const w = Math.min(window.innerWidth - (wide ? 192 : 32), (window.innerHeight - 150) * (p.width / p.height));
    return `${Math.max(320, Math.ceil(w))}px`;
  };

  return (
    <dialog
      ref={ref}
      aria-label="Photo viewer"
      className="on-dark group/lb m-0 h-[100dvh] overflow-hidden max-h-none w-screen max-w-none bg-transparent p-0 text-rice backdrop:bg-transparent"
      style={{ overscrollBehavior: "contain", touchAction: "none" }}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={clickedOutside}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") step(1);
        if (e.key === "ArrowLeft") step(-1);
        if (e.ctrlKey || e.metaKey || !canZoom()) return;
        if (e.key === "+" || e.key === "=") zoomBy(1.6);
        if (e.key === "-") zoomBy(1 / 1.6);
      }}
    >
      <div ref={veil} aria-hidden className="pointer-events-none absolute inset-0 bg-graphite" />
      {current && index !== null && (
        <div className="relative flex h-full flex-col">
          <div data-lb-ui className="page pointer-events-none relative z-10 flex h-16 shrink-0 items-center justify-between">
            <span className="label text-silver transition-opacity duration-200 group-data-[zoomed]/lb:opacity-0">
              <span key={index} className="cut-word">
                <span>{index + 1}</span>
              </span>{" "}
              / {photos.length}
            </span>
            <button
              ref={closeButton}
              type="button"
              onClick={close}
              className="pointer-events-auto -mr-2 min-h-11 px-3 py-2 text-[0.95rem] font-medium text-rice transition-colors duration-200 hover:text-chrome-light group-data-[zoomed]/lb:bg-graphite"
              autoFocus
            >
              Close
            </button>
          </div>

          <div
            ref={stage}
            className="relative flex min-h-0 flex-1 items-center justify-center px-4 group-data-[zoomed]/lb:cursor-grab group-data-[zoomed]/lb:active:cursor-grabbing sm:px-24"
            style={{ touchAction: "none" }}
            onClick={clickedOutside}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={shot}
              key={current.slug}
              src={photoSrc(current.slug, 1200)}
              srcSet={photoSrcSet(current)}
              sizes={sizes(current)}
              width={current.width}
              height={current.height}
              alt={current.alt}
              draggable={false}
              className="block max-h-full w-auto max-w-full select-none object-contain"
            />
            {[prev, next].map((p, i) =>
              p ? (
                // Warm the cache for the photos either side.
                // eslint-disable-next-line @next/next/no-img-element
                <img key={`${p.slug}-${i}`} src={photoSrc(p.slug, 1200)} srcSet={photoSrcSet(p)} sizes={sizes(p)} alt="" aria-hidden className="hidden" />
              ) : null,
            )}
            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  data-lb-ui
                  onClick={() => step(-1)}
                  className="absolute left-3 top-1/2 hidden -translate-y-1/2 px-3 py-3 group-data-[zoomed]/lb:invisible text-[0.95rem] text-silver transition-colors duration-200 hover:text-rice sm:block"
                >
                  Previous
                </button>
                <button
                  type="button"
                  data-lb-ui
                  onClick={() => step(1)}
                  className="absolute right-3 top-1/2 hidden -translate-y-1/2 px-3 py-3 group-data-[zoomed]/lb:invisible text-[0.95rem] text-silver transition-colors duration-200 hover:text-rice sm:block"
                >
                  Next
                </button>
              </>
            )}
          </div>

          <div data-lb-ui className="page flex shrink-0 flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-5 group-data-[zoomed]/lb:invisible">
            <span key={current.slug} className="font-display text-[1.15rem] font-medium">
              <CutIn lines={[current.title]} />
            </span>
            <span className="flex flex-wrap gap-x-5 gap-y-1 text-[0.9rem] text-silver">
              <span>{current.place}</span>
              <span className="label whitespace-nowrap">{current.settings}</span>
            </span>
          </div>
          {/* Phones: Previous and Next where the thumb is; swiping still works. */}
          {photos.length > 1 && (
            <div data-lb-ui className="page flex shrink-0 items-center justify-between pb-[max(0.75rem,env(safe-area-inset-bottom))] group-data-[zoomed]/lb:invisible sm:hidden">
              <button type="button" onClick={() => step(-1)} className="min-h-11 px-1 text-[0.95rem] font-medium text-rice">
                Previous
              </button>
              <button type="button" onClick={() => step(1)} className="min-h-11 px-1 text-[0.95rem] font-medium text-rice">
                Next
              </button>
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}
