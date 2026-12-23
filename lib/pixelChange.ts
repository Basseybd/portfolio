// One photo turning into another through flat squares, drawn on a 2D canvas.
// The old photo gives way square by square, each one its own average color, and
// the next photo comes up in the same grid. Two shapes:
//   edge   a straight wipe whose leading edge is a few rows of loose squares
//   burst  the whole photo comes apart, starting from one point
// Either side can be missing: a photo can arrive from nothing or leave to nothing.

export type Side = { img: ImageBitmap | HTMLImageElement; x: number; y: number; w: number; h: number };
export type Shape =
  | { kind: "edge"; up: boolean }
  // from: where it starts, in CSS pixels on the canvas.
  | { kind: "burst"; from: { x: number; y: number } };

type Layer = { sharp: HTMLCanvasElement; tone: string[]; on: Uint8Array; box: [number, number, number, number] };

const clamp = (v: number) => Math.min(1, Math.max(0, v));

// Steady noise per square, so a change plays the same way forward and back.
const noise = (c: number, r: number) => {
  const s = Math.sin(c * 127.1 + r * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

const surface = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
};

export const loaded = (img: HTMLImageElement | null | undefined): img is HTMLImageElement =>
  !!img && img.complete && img.naturalWidth > 0;

/** Returns draw(p), with p from 0 (old photo) to 1 (new photo), or null if the canvas can't be used. */
export function pixelChange(canvas: HTMLCanvasElement, a: Side | null, b: Side | null, shape: Shape, cssCell = 13) {
  const cw = canvas.clientWidth;
  const ch = canvas.clientHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx || !cw || !ch) return null;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = Math.round(cw * dpr);
  const H = Math.round(ch * dpr);
  canvas.width = W;
  canvas.height = H;
  const cell = Math.max(4, Math.round(cssCell * dpr));
  const cols = Math.ceil(W / cell);
  const rows = Math.ceil(H / cell);

  const layer = (side: Side | null): Layer | null => {
    if (!side) return null;
    const sharp = surface(W, H);
    const s = sharp.getContext("2d");
    // Two steps down, so each square is a true average and not one stray pixel.
    const mid = surface(cols * 4, rows * 4);
    const m = mid.getContext("2d", { willReadFrequently: true });
    const small = surface(cols, rows);
    const t = small.getContext("2d", { willReadFrequently: true });
    if (!s || !m || !t) return null;
    s.imageSmoothingQuality = m.imageSmoothingQuality = t.imageSmoothingQuality = "high";
    s.drawImage(side.img, side.x * dpr, side.y * dpr, side.w * dpr, side.h * dpr);
    const k = (dpr / cell) * 4;
    m.drawImage(side.img, side.x * k, side.y * k, side.w * k, side.h * k);
    t.drawImage(mid, 0, 0, cols, rows);
    const px = t.getImageData(0, 0, cols, rows).data;
    const tone: string[] = [];
    const on = new Uint8Array(cols * rows);
    for (let i = 0; i < cols * rows; i++) {
      on[i] = px[i * 4 + 3] > 8 ? 1 : 0;
      tone.push(`rgb(${px[i * 4]},${px[i * 4 + 1]},${px[i * 4 + 2]})`);
    }
    const box: Layer["box"] = [side.x, side.y, side.x + side.w, side.y + side.h].map((v) => Math.round(v * dpr)) as Layer["box"];
    return { sharp, tone, on, box };
  };
  const old = layer(a);
  const next = layer(b);

  // When each square turns, 0 to 1. Rows run over the photos only, so a wipe
  // never spends time on the empty part of the canvas.
  const top = Math.min(a?.y ?? ch, b?.y ?? ch);
  const bottom = Math.max(a ? a.y + a.h : 0, b ? b.y + b.h : 0);
  const order = new Float32Array(cols * rows);
  const awayX = new Float32Array(cols * rows);
  const awayY = new Float32Array(cols * rows);
  const css = cell / dpr;
  let far = 1;
  if (shape.kind === "burst") {
    for (const s of [a, b]) {
      if (!s) continue;
      for (const x of [s.x, s.x + s.w])
        for (const y of [s.y, s.y + s.h]) far = Math.max(far, Math.hypot(x - shape.from.x, y - shape.from.y));
    }
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      const x = (c + 0.5) * css;
      const y = (r + 0.5) * css;
      const n = noise(c, r);
      if (shape.kind === "edge") {
        const down = clamp((y - top) / Math.max(1, bottom - top));
        order[i] = (shape.up ? 1 - down : down) * 0.88 + n * 0.12;
      } else {
        const dx = x - shape.from.x;
        const dy = y - shape.from.y;
        const d = Math.hypot(dx, dy) || 1;
        order[i] = clamp(d / far) * 0.62 + n * 0.38;
        // Loose squares drift off away from the point, and a little up.
        const push = (14 + n * 34) * dpr;
        awayX[i] = (dx / d) * push;
        awayY[i] = (dy / d) * push - 10 * dpr;
      }
    }
  }
  const soft = shape.kind === "edge" ? 0.16 : 0.42;
  // On an edge the squares stay close together; in a burst they shrink to almost nothing.
  const least = (leaving: boolean) => (shape.kind === "edge" ? 0.45 : leaving ? 0.12 : 0.35);

  return (p: number) => {
    ctx.clearRect(0, 0, W, H);
    const reach = clamp(p) * (1 + soft);
    const at = (i: number) => clamp((reach - order[i]) / soft);
    // The sharp parts first, in runs, then the loose squares over them.
    for (let r = 0; r < rows; r++) {
      const y = r * cell;
      const h = Math.min(cell, H - y);
      let c = 0;
      while (c < cols) {
        const s = at(r * cols + c);
        const from = c;
        const src = s <= 0 ? old : s >= 1 ? next : null;
        const same = (v: number) => (s <= 0 ? v <= 0 : s >= 1 ? v >= 1 : v > 0 && v < 1);
        while (c < cols && same(at(r * cols + c))) c++;
        if (!src) continue;
        const x = from * cell;
        const w = Math.min(c * cell, W) - x;
        ctx.drawImage(src.sharp, x, y, w, h, x, y, w, h);
      }
    }
    for (let i = 0; i < order.length; i++) {
      const s = at(i);
      if (s <= 0 || s >= 1) continue;
      const leaving = s < 0.5;
      const side = leaving ? old : next;
      if (!side || !side.on[i]) continue;
      const k = leaving ? s * 2 : (1 - s) * 2;
      // Nearly full counts as full: a hairline gap would read as an outline.
      const part = 1 - (1 - least(leaving)) * k * k;
      const size = part > 0.8 ? cell : Math.round(cell * part);
      const go = leaving ? k * k : 0;
      const x = Math.round((i % cols) * cell + (cell - size) / 2);
      const y = Math.round(Math.floor(i / cols) * cell + (cell - size) / 2);
      // Squares are cut to the photo's own edge, then drift as they are.
      const [bx, by, bx2, by2] = side.box;
      const l = Math.max(x, bx);
      const t = Math.max(y, by);
      const w = Math.min(x + size, bx2) - l;
      const h = Math.min(y + size, by2) - t;
      if (w <= 0 || h <= 0) continue;
      ctx.fillStyle = side.tone[i];
      ctx.fillRect(Math.round(l + awayX[i] * go), Math.round(t + awayY[i] * go), w, h);
    }
  };
}
