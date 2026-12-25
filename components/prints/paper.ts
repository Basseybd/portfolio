// Paper physics for the photo prints, in plain code with no engine. Each print
// is a small sheet of points held together by springs that resist stretch,
// shear and bend, so it flexes: it catches the air on the way down, lands on a
// corner, slaps flat, slides and settles with a little curl. Sheets rest on
// whatever lies under them, and the pointer brushes past them like a hand.
//
// No DOM and no randomness here: the same table and the same steps always give
// the same toss. Units: a print is 1.6 wide, y is up, the table is y = 0 and
// the viewer sits at +z.

export const COLS = 5;
export const ROWS = 7;
const N = COLS * ROWS;

export const PRINT_W = 1.6;
export const STEP = 1 / 60;
const SUB = 8;
const H = STEP / SUB;

const GRAVITY = 26;
const AIR = 0.42; // drag on the broad face; sets how fast a flat print floats down
const AIR_LEAD = 0.55; // the leading edge catches more air, which makes it flutter
const SKIN = 0.12; // drag along the face, tiny
const BEND = 0.32; // stiffness of the paper
const BEND_DAMP = 0.05;
const CURL = 0.006; // the natural curl of a print, edges up
const THICK = 0.014; // gap between stacked prints
const RIDE = 0.35; // a point this far under a print is beneath it, not on it
const GRIP = 0.3; // friction with the table and between prints
const DRAG_UNDER = 0.22; // how much a sliding print pulls the one below
const BOUNCE = 0.16;
const RIGHTING = 13; // nudges an airborne print face up
const LOOSE = 0.6; // holds a falling print together, loose enough to flutter and tip
const SKIP = 2.6; // the most a landing print hops
const STEER = 9; // how firmly it heads for its spot
const MAX_SPEED = 26;
const REST_SPEED = 0.16;
const REST_TIME = 0.3;

const REACH = 1.15; // how wide the pointer's brush is
const PUSH = 5; // how hard it shoves along the table
const LIFT = 34; // how much it ruffles edges up

export type Table = { halfW: number; halfD: number };
// A spot on the table. With a slope, it comes down to it in a straight line.
type Aim = { x: number; z: number; slope?: { x: number; z: number } };
export type Launch = {
  at: number; // seconds after the start
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  pitch: number;
  roll: number;
  spin: number;
  aim?: Aim;
};

type Links = { a: Int16Array; b: Int16Array; rest: Float64Array; k: Float64Array };

export type Sheet = {
  w: number;
  h: number;
  p: Float64Array; // positions, xyz
  q: Float64Array; // positions one substep ago
  v: Float64Array;
  n: Float64Array; // normals, pointing out of the photo
  links: Links;
  curl: number;
  layer: number; // higher lies on top
  launch: Launch;
  live: boolean; // on the table, or on its way
  still: number; // seconds without moving
  calm: number; // seconds of only creeping
  thrown: boolean; // still in the opening toss, which always lands photo side up
  aim: Aim | null; // where it's headed, until it touches down
  aimed: boolean; // came in on one, so it lands softly
  air: number; // how much air it catches, 1 for loose paper
  asleep: boolean;
  grounded: number; // how many points touch something
  // Where it is, for finding what lies under a point.
  cx: number;
  cz: number;
  ux: number;
  uz: number;
  wx: number;
  wz: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
};

export type Hand = { x: number; z: number; vx: number; vz: number; on: boolean };
type Pinch = { sheet: number; x: number; y: number; z: number; weight: Float64Array; ox: Float64Array; oz: Float64Array };

export type World = {
  sheets: Sheet[];
  table: Table;
  time: number;
  quiet: number; // seconds since anyone, or a new print, touched the table
  hand: Hand;
  pinch: Pinch | null;
};

const at = (c: number, r: number) => r * COLS + c;

const BENDS: [number, number, number][] = [];
for (let r = 0; r < ROWS; r++) for (let c = 1; c < COLS - 1; c++) BENDS.push([at(c - 1, r), at(c, r), at(c + 1, r)]);
for (let c = 0; c < COLS; c++) for (let r = 1; r < ROWS - 1; r++) BENDS.push([at(c, r - 1), at(c, r), at(c, r + 1)]);

function linksFor(w: number, h: number): Links {
  const a: number[] = [];
  const b: number[] = [];
  const rest: number[] = [];
  const k: number[] = [];
  const add = (c0: number, r0: number, c1: number, r1: number, stiff: number) => {
    if (c1 < 0 || c1 >= COLS || r1 >= ROWS) return;
    a.push(at(c0, r0));
    b.push(at(c1, r1));
    rest.push(Math.hypot(((c1 - c0) * w) / (COLS - 1), ((r1 - r0) * h) / (ROWS - 1)));
    k.push(stiff);
  };
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      add(c, r, c + 1, r, 1);
      add(c, r, c, r + 1, 1);
      add(c, r, c + 1, r + 1, 0.8);
      add(c, r, c - 1, r + 1, 0.8);
    }
  }
  return { a: Int16Array.from(a), b: Int16Array.from(b), rest: Float64Array.from(rest), k: Float64Array.from(k) };
}

export function createWorld(ratios: number[], table: Table, launches: Launch[]): World {
  const order = launches.map((_, i) => i).sort((i, j) => launches[i].at - launches[j].at);
  const sheets = ratios.map((ratio, i): Sheet => {
    const h = PRINT_W * ratio;
    return {
      w: PRINT_W,
      h,
      p: new Float64Array(N * 3),
      q: new Float64Array(N * 3),
      v: new Float64Array(N * 3),
      n: new Float64Array(N * 3),
      links: linksFor(PRINT_W, h),
      curl: CURL * (0.6 + ((i * 7) % 5) * 0.2),
      layer: order.indexOf(i),
      launch: launches[i],
      live: false,
      still: 0,
      calm: 0,
      thrown: true,
      aim: launches[i].aim ?? null,
      aimed: !!launches[i].aim,
      air: 1,
      asleep: false,
      grounded: 0,
      cx: 0,
      cz: 0,
      ux: 1,
      uz: 0,
      wx: 0,
      wz: 1,
      minX: 0,
      maxX: 0,
      minZ: 0,
      maxZ: 0,
    };
  });
  return {
    sheets,
    table,
    time: 0,
    quiet: 0,
    hand: { x: 0, z: 0, vx: 0, vz: 0, on: false },
    pinch: null,
  };
}

function release(s: Sheet) {
  const l = s.launch;
  const cy = Math.cos(l.yaw), sy = Math.sin(l.yaw);
  const cp = Math.cos(l.pitch), sp = Math.sin(l.pitch);
  const cr = Math.cos(l.roll), sr = Math.sin(l.roll);
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const i = at(c, r) * 3;
      const x0 = (c / (COLS - 1) - 0.5) * s.w;
      const z0 = (r / (ROWS - 1) - 0.5) * s.h;
      // Roll about its length, pitch about its width, then turn on the table.
      const x1 = x0 * cr;
      const y1 = x0 * sr;
      const y2 = y1 * cp - z0 * sp;
      const z2 = y1 * sp + z0 * cp;
      const x = x1 * cy + z2 * sy;
      const z = -x1 * sy + z2 * cy;
      s.p[i] = l.x + x;
      s.p[i + 1] = l.y + y2;
      s.p[i + 2] = l.z + z;
      // Spin turns it like a thrown card.
      s.v[i] = l.vx + l.spin * z;
      s.v[i + 1] = l.vy;
      s.v[i + 2] = l.vz - l.spin * x;
    }
  }
  s.q.set(s.p);
  s.live = true;
  measure(s);
}

// Normals, bounds and heading, once per substep for anything moving.
function measure(s: Sheet) {
  const { p, n } = s;
  let cx = 0, cz = 0;
  s.minX = s.minZ = Infinity;
  s.maxX = s.maxZ = -Infinity;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const i = at(c, r) * 3;
      const l = at(Math.max(0, c - 1), r) * 3;
      const e = at(Math.min(COLS - 1, c + 1), r) * 3;
      const t = at(c, Math.max(0, r - 1)) * 3;
      const b = at(c, Math.min(ROWS - 1, r + 1)) * 3;
      const ax = p[e] - p[l], ay = p[e + 1] - p[l + 1], az = p[e + 2] - p[l + 2];
      const bx = p[b] - p[t], by = p[b + 1] - p[t + 1], bz = p[b + 2] - p[t + 2];
      const nx = by * az - bz * ay, ny = bz * ax - bx * az, nz = bx * ay - by * ax;
      const len = Math.hypot(nx, ny, nz) || 1;
      n[i] = nx / len;
      n[i + 1] = ny / len;
      n[i + 2] = nz / len;
      cx += p[i];
      cz += p[i + 2];
      if (p[i] < s.minX) s.minX = p[i];
      if (p[i] > s.maxX) s.maxX = p[i];
      if (p[i + 2] < s.minZ) s.minZ = p[i + 2];
      if (p[i + 2] > s.maxZ) s.maxZ = p[i + 2];
    }
  }
  s.cx = cx / N;
  s.cz = cz / N;
  // Side vectors seen from above: left to right, top to bottom.
  const tl = 0, tr = at(COLS - 1, 0) * 3, bl = at(0, ROWS - 1) * 3, br = at(COLS - 1, ROWS - 1) * 3;
  s.ux = (p[tr] - p[tl] + p[br] - p[bl]) / 2;
  s.uz = (p[tr + 2] - p[tl + 2] + p[br + 2] - p[bl + 2]) / 2;
  s.wx = (p[bl] - p[tl] + p[br] - p[tr]) / 2;
  s.wz = (p[bl + 2] - p[tl + 2] + p[br + 2] - p[tr + 2]) / 2;
}

const hit = { i: 0, fx: 0, fz: 0, y: 0 };

// The height of sheet `s` straight above or below (x, z), or false if it isn't there.
function heightAt(s: Sheet, x: number, z: number) {
  if (x < s.minX || x > s.maxX || z < s.minZ || z > s.maxZ) return false;
  const det = s.ux * s.wz - s.uz * s.wx;
  if (Math.abs(det) < 0.4) return false; // on its edge
  const dx = x - s.cx, dz = z - s.cz;
  const a = (dx * s.wz - dz * s.wx) / det + 0.5;
  const b = (s.ux * dz - s.uz * dx) / det + 0.5;
  if (a < 0 || a > 1 || b < 0 || b > 1) return false;
  const c = Math.min(COLS - 2, Math.floor(a * (COLS - 1)));
  const r = Math.min(ROWS - 2, Math.floor(b * (ROWS - 1)));
  const fx = a * (COLS - 1) - c;
  const fz = b * (ROWS - 1) - r;
  const i = at(c, r);
  const y = (k: number) => s.p[k * 3 + 1];
  hit.i = i;
  hit.fx = fx;
  hit.fz = fz;
  hit.y = (y(i) * (1 - fx) + y(i + 1) * fx) * (1 - fz) + (y(i + COLS) * (1 - fx) + y(i + COLS + 1) * fx) * fz;
  return true;
}

const overlaps = (a: Sheet, b: Sheet, pad = 0) =>
  a.minX < b.maxX + pad && a.maxX > b.minX - pad && a.minZ < b.maxZ + pad && a.maxZ > b.minZ - pad;

export function wake(s: Sheet) {
  s.asleep = false;
  s.still = 0;
  s.calm = 0;
}

function toTop(w: World, s: Sheet) {
  s.layer = w.sheets.length;
  [...w.sheets].sort((a, b) => a.layer - b.layer).forEach((o, i) => (o.layer = i));
}

function forces(w: World, s: Sheet, held: boolean) {
  const { p, v, n } = s;
  let mx = 0, my = 0, mz = 0, ax = 0, ay = 0, az = 0;
  for (let i = 0; i < N * 3; i += 3) {
    mx += v[i];
    my += v[i + 1];
    mz += v[i + 2];
    ax += n[i];
    ay += n[i + 1];
    az += n[i + 2];
  }
  mx /= N;
  my /= N;
  mz /= N;
  ax /= N;
  ay /= N;
  az /= N;
  const speed = Math.hypot(mx, my, mz);
  let cy = 0;
  for (let i = 1; i < N * 3; i += 3) cy += p[i];
  cy /= N;

  // Turn toward face up while it's clear of the table: axis is normal x up.
  let tx = 0, tz = 0;
  if (!held && (s.thrown || s.grounded < N * 0.35) && ay < 0.85) {
    tx = -az;
    tz = ax;
    const len = Math.hypot(tx, tz);
    if (ay < 0 && len < 0.3) {
      tx = s.wx / s.h;
      tz = s.wz / s.h;
    }
  }

  // The opening throw, and a photo dropped from the viewer: loose in the air, but on its way somewhere.
  const steady = s.thrown && !held && !s.grounded ? LOOSE * H : 0;
  let gx = 0, gz = 0;
  if (s.grounded) s.aim = null;
  else if (s.aim?.slope && !held) {
    const { x, z, slope } = s.aim;
    gx = (my * slope.x + (x + slope.x * cy - s.cx) * 8 - mx) * STEER * 5 * H;
    gz = (my * slope.z + (z + slope.z * cy - s.cz) * 8 - mz) * STEER * 5 * H;
  } else if (s.aim && !held) {
    const left = Math.max(0.1, (my + Math.sqrt(my * my + 2 * GRAVITY * Math.max(0, cy))) / GRAVITY);
    gx = ((s.aim.x - s.cx) / left - mx) * STEER * H;
    gz = ((s.aim.z - s.cz) / left - mz) * STEER * H;
  }

  const right = s.thrown ? RIGHTING * 1.3 : RIGHTING;

  const { hand, table } = w;
  const handSpeed = hand.on ? Math.hypot(hand.vx, hand.vz) : 0;
  const brush = !held && handSpeed > 0.6;
  // The table has soft edges: a print that slides too far is eased back.
  const overX = Math.max(0, Math.abs(s.cx) - table.halfW + s.w * 0.42) * Math.sign(s.cx);
  const overZ = Math.max(0, Math.abs(s.cz) - table.halfD + s.w * 0.5) * Math.sign(s.cz);
  const edge = !held && s.launch.at + 0.7 < w.time;

  for (let i = 0; i < N * 3; i += 3) {
    if (steady) {
      v[i] += (mx - v[i]) * steady * 0.4;
      v[i + 1] += (my - v[i + 1]) * steady;
      v[i + 2] += (mz - v[i + 2]) * steady * 0.4;
    }
    v[i] += gx;
    v[i + 2] += gz;
    v[i + 1] -= GRAVITY * H;

    const rx = p[i] - s.cx, ry = p[i + 1] - cy, rz = p[i + 2] - s.cz;
    const nx = n[i], ny = n[i + 1], nz = n[i + 2];
    const vn = v[i] * nx + v[i + 1] * ny + v[i + 2] * nz;
    // More air on the side that's going first.
    const lead = speed > 0.5 ? (rx * mx + ry * my + rz * mz) / (speed * s.h * 0.5) : 0;
    const c = AIR * s.air * Math.max(0.2, 1 + AIR_LEAD * lead) * Math.abs(vn) * H;
    const dn = -vn * (c / (1 + c));
    const skin = SKIN * H;
    v[i] += dn * nx - (v[i] - vn * nx) * skin;
    v[i + 1] += dn * ny - (v[i + 1] - vn * ny) * skin;
    v[i + 2] += dn * nz - (v[i + 2] - vn * nz) * skin;

    if (tx || tz) {
      v[i] += -tz * ry * right * H;
      v[i + 1] += (tz * rx - tx * rz) * right * H;
      v[i + 2] += tx * ry * right * H;
    }

    if (brush) {
      const dx = p[i] - hand.x, dz = p[i + 2] - hand.z;
      const d2 = (dx * dx + dz * dz) / (REACH * REACH);
      if (d2 < 5 && p[i + 1] < 1.4) {
        const g = Math.exp(-d2 * 2);
        const push = Math.min(1, PUSH * g * H);
        v[i] += (hand.vx - v[i]) * push;
        v[i + 2] += (hand.vz - v[i + 2]) * push;
        // Air gets under the edges first, so the rim lifts before the middle.
        const rim = Math.abs(rx * s.ux + rz * s.uz) / (s.w * s.w * 0.5) + Math.abs(rx * s.wx + rz * s.wz) / (s.h * s.h * 0.5);
        v[i + 1] += LIFT * g * Math.min(1.6, rim) * Math.min(1, handSpeed / 9) * H;
      }
    }

    if (edge && (overX || overZ)) {
      v[i] -= (overX * 60 + (overX ? v[i] * 7 : 0)) * H;
      v[i + 2] -= (overZ * 60 + (overZ ? v[i + 2] * 7 : 0)) * H;
    }

    const sp = Math.hypot(v[i], v[i + 1], v[i + 2]);
    if (sp > MAX_SPEED) {
      const k = MAX_SPEED / sp;
      v[i] *= k;
      v[i + 1] *= k;
      v[i + 2] *= k;
    }
  }

  for (const [a, b, c] of BENDS) {
    const i = a * 3, j = b * 3, k = c * 3;
    for (let d = 0; d < 3; d++) {
      const e = ((v[i + d] + v[k + d]) / 2 - v[j + d]) * BEND_DAMP;
      v[i + d] -= e / 3;
      v[k + d] -= e / 3;
      v[j + d] += (e * 2) / 3;
    }
  }
}

function hold(s: Sheet, pinch: Pinch) {
  const { p } = s;
  for (let k = 0; k < N; k++) {
    const g = pinch.weight[k];
    if (g < 0.02) continue;
    const i = k * 3;
    p[i] += (pinch.x + pinch.ox[k] - p[i]) * g;
    p[i + 1] += (pinch.y - p[i + 1]) * g;
    p[i + 2] += (pinch.z + pinch.oz[k] - p[i + 2]) * g;
  }
}

function shape(s: Sheet) {
  const { p, n } = s;
  const { a, b, rest, k } = s.links;
  for (let e = 0; e < a.length; e++) {
    const i = a[e] * 3, j = b[e] * 3;
    const dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], dz = p[j + 2] - p[i + 2];
    const len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
    const m = ((len - rest[e]) / len) * 0.5 * k[e];
    p[i] += dx * m;
    p[i + 1] += dy * m;
    p[i + 2] += dz * m;
    p[j] -= dx * m;
    p[j + 1] -= dy * m;
    p[j + 2] -= dz * m;
  }
  for (const [x, y, z] of BENDS) {
    const i = x * 3, j = y * 3, l = z * 3;
    for (let d = 0; d < 3; d++) {
      const e = ((p[i + d] + p[l + d]) / 2 - s.curl * n[j + d] - p[j + d]) * BEND;
      p[i + d] -= e / 3;
      p[l + d] -= e / 3;
      p[j + d] += (e * 2) / 3;
    }
  }
}

function touch(under: Sheet[], s: Sheet) {
  const { p, q } = s;
  s.grounded = 0;
  for (let i = 0; i < N * 3; i += 3) {
    let floor = 0;
    let on: Sheet | null = null;
    let hi = 0, hx = 0, hz = 0;
    for (const u of under) {
      // Thrown together, they fly as a loose stack and only meet on the table.
      if (s.thrown && u.thrown && !u.grounded) continue;
      if (!heightAt(u, p[i], p[i + 2])) continue;
      const y = hit.y + THICK;
      if (y > floor && p[i + 1] > hit.y - RIDE) {
        floor = y;
        on = u;
        hi = hit.i;
        hx = hit.fx;
        hz = hit.fz;
      }
    }
    const depth = floor - p[i + 1];
    if (depth <= 0) continue;
    s.grounded++;
    // Ease out of a deep overlap, so a print pulled to the top never pops.
    p[i + 1] += Math.min(depth, 0.012);
    let sx = 0, sz = 0;
    if (on && !on.asleep) {
      const o = hi * 3;
      sx = on.p[o] - on.q[o];
      sz = on.p[o + 2] - on.q[o + 2];
    }
    const dx = p[i] - q[i] - sx, dz = p[i + 2] - q[i + 2] - sz;
    const slide = Math.hypot(dx, dz);
    if (slide < 1e-9) continue;
    const k = Math.min(1, (GRIP * Math.min(depth, 0.02)) / slide);
    p[i] -= dx * k;
    p[i + 2] -= dz * k;
    if (on && slide / H > 0.5) {
      if (on.asleep && slide / H > 1.5) wake(on);
      if (!on.asleep) {
        const share = (g: number, m: number) => {
          on.p[m * 3] += dx * k * g * DRAG_UNDER;
          on.p[m * 3 + 2] += dz * k * g * DRAG_UNDER;
        };
        share((1 - hx) * (1 - hz), hi);
        share(hx * (1 - hz), hi + 1);
        share((1 - hx) * hz, hi + COLS);
        share(hx * hz, hi + COLS + 1);
      }
    }
  }
}

/** Above 0 when the photo side is up. */
const facing = (s: Sheet) => {
  let up = 0;
  for (let i = 1; i < N * 3; i += 3) up += s.n[i];
  return up / N;
};

/** One 60th of a second. Returns whether anything is still moving. */
export function step(w: World) {
  w.time += STEP;
  w.quiet += STEP;
  if (w.pinch) w.quiet = 0;
  let busy = false;
  for (const s of w.sheets) {
    if (!s.live) {
      w.quiet = 0;
      if (s.launch.at <= w.time) release(s);
      else busy = true;
    }
  }
  const { hand, pinch } = w;
  if (hand.on && Math.hypot(hand.vx, hand.vz) > 1.5) {
    w.quiet = 0;
    for (const s of w.sheets) {
      if (s.live && s.asleep && hand.x > s.minX - 0.7 && hand.x < s.maxX + 0.7 && hand.z > s.minZ - 0.7 && hand.z < s.maxZ + 0.7) wake(s);
    }
  }
  const live = w.sheets.filter((s) => s.live).sort((a, b) => a.layer - b.layer);
  const under = live.map((s, i) => live.slice(0, i).filter((u) => overlaps(s, u, 0.4)));
  const held = pinch ? w.sheets[pinch.sheet] : null;

  for (let k = 0; k < SUB; k++) {
    // Bottom to top, so each print settles on what's already in place.
    for (let i = 0; i < live.length; i++) {
      const s = live[i];
      if (s.asleep) continue;
      forces(w, s, s === held);
      s.q.set(s.p);
      for (let j = 0; j < N * 3; j++) s.p[j] += s.v[j] * H;
      if (s === held && pinch) hold(s, pinch);
      shape(s);
      touch(under[i], s);
    }
    for (const s of live) {
      if (s.asleep) continue;
      for (let j = 0; j < N * 3; j++) {
        const before = s.v[j];
        s.v[j] = (s.p[j] - s.q[j]) / H;
        // A quick slap on the table springs back a touch.
        if (j % 3 === 1 && before < -2.5 && s.v[j] > before * 0.5) s.v[j] = Math.max(s.v[j], -before * BOUNCE);
        // Landing in a crowd can knock it about, but not kick it back up.
        if (s.aimed && s.grounded && j % 3 === 1 && s.v[j] > SKIP) s.v[j] = SKIP;
      }
      measure(s);
    }
  }

  for (const s of live) {
    if (s.asleep) continue;
    // Lying down and barely moving: let it come to rest instead of creeping.
    if (s !== held && s.grounded >= 3) {
      let energy = 0;
      for (let j = 0; j < N * 3; j++) energy += s.v[j] ** 2;
      // A crowded pile can fidget for a long time, so the longer it's left alone, the firmer this gets.
      if (energy / N < (w.quiet > 2.5 ? 5 : 0.5)) {
        s.calm += STEP;
        for (let j = 0; j < N * 3; j++) s.v[j] *= 0.72;
      } else s.calm = 0;
    }
    // A print from the opening toss that came down on its face hops up and turns over.
    if (s.thrown && s !== held && s.calm > 0.1 && facing(s) < 0) {
      toTop(w, s);
      s.aimed = false;
      s.calm = 0;
      w.quiet = 0;
      for (let j = 0; j < N * 3; j += 3) {
        const across = ((s.p[j] - s.cx) * s.ux + (s.p[j + 2] - s.cz) * s.uz) / s.w;
        s.v[j + 1] = 10 + across * 7;
      }
    }
    let fastest = 0;
    for (let j = 0; j < N * 3; j += 3) fastest = Math.max(fastest, s.v[j] ** 2 + s.v[j + 1] ** 2 + s.v[j + 2] ** 2);
    const moving = s === held || !s.grounded || fastest > REST_SPEED ** 2;
    if (moving) {
      s.still = 0;
      // Whatever lies on a moving print moves with it.
      if (fastest > 0.6 ** 2 && w.quiet < 4) for (const o of live) if (o.asleep && o.layer > s.layer && overlaps(o, s)) wake(o);
    } else s.still += STEP;
    if (s.still > REST_TIME || s.calm > 1.2) {
      s.asleep = true;
      s.thrown = s.aimed = false;
      s.air = 1;
      s.v.fill(0);
    } else busy = true;
  }
  return busy;
}

/** Pick a print up at a point on its face. It comes to the top of the pile. */
export function pick(w: World, index: number, x: number, z: number, lift: number) {
  const s = w.sheets[index];
  for (const o of w.sheets) if (o.live && overlaps(o, s, 0.1)) wake(o);
  toTop(w, s);
  s.thrown = s.aimed = false;
  s.aim = null;
  s.air = 1;
  w.quiet = 0;
  const weight = new Float64Array(N);
  const ox = new Float64Array(N);
  const oz = new Float64Array(N);
  let best = Infinity;
  for (let k = 0; k < N; k++) best = Math.min(best, Math.hypot(s.p[k * 3] - x, s.p[k * 3 + 2] - z));
  for (let k = 0; k < N; k++) {
    ox[k] = s.p[k * 3] - x;
    oz[k] = s.p[k * 3 + 2] - z;
    // A thumb and two fingers: firm where you hold it, nothing further out.
    const d = Math.max(0, Math.hypot(ox[k], oz[k]) - best) / 0.42;
    weight[k] = 0.16 * Math.exp(-d * d);
  }
  w.pinch = { sheet: index, x, y: lift, z, weight, ox, oz };
}

type V3 = { x: number; y: number; z: number };

/**
 * Let a print go in the air, flat, photo side up and on top of the rest. `across` and `down`
 * run from its middle to its right and bottom edges. Its middle heads straight for `aim`, so to
 * someone looking from where it started it just gets smaller. `tip` sends one side down first,
 * which sets it rocking on the way.
 */
export function drop(w: World, index: number, mid: V3, across: V3, down: V3, aim: Aim, spin: number, tip = { across: 0, down: 0 }) {
  const s = w.sheets[index];
  toTop(w, s);
  wake(s);
  w.quiet = 0;
  s.thrown = true;
  s.air = 0.55;
  const slope = { x: (mid.x - aim.x) / mid.y, z: (mid.z - aim.z) / mid.y };
  s.aim = { ...aim, slope };
  s.aimed = true;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const i = at(c, r) * 3;
      const a = (c / (COLS - 1)) * 2 - 1, d = (r / (ROWS - 1)) * 2 - 1;
      s.p[i] = mid.x + across.x * a + down.x * d;
      s.p[i + 1] = mid.y + across.y * a + down.y * d;
      s.p[i + 2] = mid.z + across.z * a + down.z * d;
      s.v[i] = -mid.y * 0.3 * slope.x + spin * (s.p[i + 2] - mid.z);
      s.v[i + 1] = -mid.y * 0.3 + tip.across * a + tip.down * d;
      s.v[i + 2] = -mid.y * 0.3 * slope.z - spin * (s.p[i] - mid.x);
    }
  }
  s.q.set(s.p);
  s.grounded = 0;
  measure(s);
}

/** Pop a print up off the table from where it was tapped. */
export function flick(w: World, index: number, x: number, z: number) {
  const s = w.sheets[index];
  for (const o of w.sheets) if (o.live && overlaps(o, s, 0.1)) wake(o);
  toTop(w, s);
  s.thrown = s.aimed = false;
  s.aim = null;
  s.air = 1;
  w.quiet = 0;
  const dx = x - s.cx, dz = z - s.cz;
  for (let i = 0; i < N * 3; i += 3) {
    const rx = s.p[i] - s.cx, rz = s.p[i + 2] - s.cz;
    // The side you tap goes up last, and the print hops away from the finger.
    s.v[i] = -dx * 2.2 + rz * 1.8;
    s.v[i + 1] = 11.5 - (rx * dx + rz * dz) * 1.6;
    s.v[i + 2] = -dz * 2.2 - rx * 1.8;
  }
}

const seeded = (i: number, k: number) => {
  const v = Math.sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

/**
 * How each print arrives. A full table is one easy throw: the whole stack leaves the hand
 * together from the near side, fans out low and settles. A small pile is let go from just
 * above. Print 0 comes last and lands on top.
 */
export function toss(n: number, table: Table): Launch[] {
  const wide = Math.max(1, table.halfW - PRINT_W * 0.62);
  const deep = Math.max(0.6, table.halfD - PRINT_W * 0.85);
  const cols = Math.max(1, Math.round(Math.sqrt((n * wide) / deep)));
  const rows = Math.ceil(n / cols);
  // Far spots first, so nothing sails over what's already down.
  const spots = Array.from({ length: n }, (_, i) => {
    const r = Math.floor(i / cols);
    const inRow = r === rows - 1 ? n - r * cols : cols;
    const c = i % cols;
    return {
      x: (((c + 0.5) / inRow) * 2 - 1) * wide + (seeded(i, 1) - 0.5) * (wide / cols) * 1.1,
      z: (((r + 0.5) / rows) * 2 - 1) * deep + (seeded(i, 2) - 0.5) * (deep / rows) * 1.1,
      o: r * 1.6 + seeded(i, 3) * 3,
    };
  }).sort((a, b) => a.o - b.o);

  return Array.from({ length: n }, (_, i) => {
    const turn = n - 1 - i; // when it's thrown
    const spot = spots[turn];
    const r = (k: number) => seeded(i, k) - 0.5;
    if (n <= 4) {
      return {
        at: 0.1 + turn * 0.28,
        x: spot.x * 0.8 + 0.25,
        y: 4.2 + seeded(i, 7) * 1.2,
        z: spot.z + 0.5,
        vx: r(8) * 0.6,
        vy: -0.5,
        vz: -0.6,
        yaw: r(5) * 1.1,
        pitch: 0.28 + r(9) * 0.5,
        roll: r(10) * 0.9,
        spin: r(11) * 2.4,
      };
    }
    const x = spot.x * 0.3;
    const z = table.halfD + 2.2;
    const far = z - spot.z;
    const lob = seeded(i, 6); // some skim in low, some go up high
    const t = 0.6 + far * 0.035 + lob * 0.34;
    return {
      at: 0.05 + turn * 0.016 + seeded(i, 7) * 0.22,
      x,
      y: 1.4 + turn * 0.03,
      z,
      vx: (spot.x - x) / t,
      vy: 3.6 + far * 0.42 + lob * 6,
      vz: -far / t,
      yaw: r(5) * 2.4,
      pitch: 0.12 + r(9) * 2,
      roll: r(10) * 2.1,
      spin: r(11) * 13,
      aim: { x: spot.x + r(13) * 0.9, z: spot.z + 0.5 + r(14) * 0.7 }, // short of its spot, because it slides
    };
  });
}
