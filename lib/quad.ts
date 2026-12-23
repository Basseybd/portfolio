// Four points on screen, clockwise from a picture's own top left corner, and the CSS
// that lays a flat picture onto them. Used to carry a photo off the 3D table and back.

export type Point = { x: number; y: number };
export type Quad = [Point, Point, Point, Point];

export const quadOf = (r: DOMRect): Quad => [
  { x: r.left, y: r.top },
  { x: r.right, y: r.top },
  { x: r.right, y: r.bottom },
  { x: r.left, y: r.bottom },
];

/** The matrix3d that puts a w by h box, sitting at 0 0 with its origin there, onto the quad. */
export function onto([a, b, c, d]: Quad, w: number, h: number) {
  const sx = a.x - b.x + c.x - d.x;
  const sy = a.y - b.y + c.y - d.y;
  const x1 = b.x - c.x, x2 = d.x - c.x, y1 = b.y - c.y, y2 = d.y - c.y;
  const det = x1 * y2 - x2 * y1 || 1e-6;
  const g = (sx * y2 - x2 * sy) / det;
  const i = (x1 * sy - sx * y1) / det;
  const m = [
    (b.x - a.x + g * b.x) / w, (b.y - a.y + g * b.y) / w, 0, g / w,
    (d.x - a.x + i * d.x) / h, (d.y - a.y + i * d.y) / h, 0, i / h,
    0, 0, 1, 0,
    a.x, a.y, 0, 1,
  ];
  return `matrix3d(${m.map((n) => +n.toFixed(8)).join(",")})`;
}

const middle = (q: Quad): Point => ({ x: q.reduce((s, p) => s + p.x, 0) / 4, y: q.reduce((s, p) => s + p.y, 0) / 4 });
const tilt = (q: Quad) => Math.atan2(q[1].y + q[2].y - q[0].y - q[3].y, q[1].x + q[2].x - q[0].x - q[3].x);
const turned = (p: Point, o: Point, by: number): Point => {
  const x = p.x - o.x, y = p.y - o.y;
  return { x: x * Math.cos(by) - y * Math.sin(by), y: x * Math.sin(by) + y * Math.cos(by) };
};

/** Partway from one quad to the other, turning the short way around instead of shearing. */
export function between(from: Quad, to: Quad, t: number): Quad {
  const o0 = middle(from), o1 = middle(to);
  const a0 = tilt(from), a1 = tilt(to);
  const turn = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0));
  const o = { x: o0.x + (o1.x - o0.x) * t, y: o0.y + (o1.y - o0.y) * t };
  return from.map((p, i) => {
    const p0 = turned(p, o0, -a0);
    const p1 = turned(to[i], o1, -a1);
    const at = turned({ x: p0.x + (p1.x - p0.x) * t, y: p0.y + (p1.y - p0.y) * t }, { x: 0, y: 0 }, a0 + turn * t);
    return { x: o.x + at.x, y: o.y + at.y };
  }) as Quad;
}
