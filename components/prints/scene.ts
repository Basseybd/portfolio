import * as THREE from "three";
import { COLS, PRINT_W, ROWS, STEP, createWorld, drop, flick, pick, step, toss, type Table, type World } from "./paper";
import type { Quad } from "@/lib/quad";

// Draws the paper prints from paper.ts and feeds them the pointer. The physics
// runs at a fixed 60 steps a second and the drawing blends between steps, so
// the throw looks the same on every screen. It goes quiet once nothing moves.

export type ScenePrint = { src: string; width: number; height: number };

type Options = {
  prints: { at: number; ratio: number; image: ImageBitmap | HTMLImageElement }[];
  /** The box the table fills. Listens for the pointer. */
  box: HTMLElement;
  canvas: HTMLCanvasElement;
  /** Room around the box, in px, where a print can still be seen flying in. */
  bleed: () => { top: number; right: number; bottom: number; left: number };
  /** A big table with every print on it, instead of a small pile. */
  spread: boolean;
  fine: boolean;
  onOpen?: (index: number) => void;
  onFail: () => void;
};

const PAPER = "#EFF0EE";
const FOV = 24;
const ELEVATION = THREE.MathUtils.degToRad(64);
const HOLD_AT = 1.15; // how high a print is carried
const VIVID = 0.16; // how much color the photos gain on the table
const BORDER = 0.05; // of a print's width
const SMOOTH = 3; // drawn points between two physics points
const W = (COLS - 1) * SMOOTH + 1;
const D = (ROWS - 1) * SMOOTH + 1;

// Catmull-Rom weights: each drawn point is a blend of 16 physics points.
function blend(count: number) {
  const out: { i: number; w: number }[][] = [];
  for (let k = 0; k < (count - 1) * SMOOTH + 1; k++) {
    const s = Math.min(count - 2, Math.floor(k / SMOOTH));
    const t = k / SMOOTH - s;
    const w = [
      -0.5 * t ** 3 + t ** 2 - 0.5 * t,
      1.5 * t ** 3 - 2.5 * t ** 2 + 1,
      -1.5 * t ** 3 + 2 * t ** 2 + 0.5 * t,
      0.5 * t ** 3 - 0.5 * t ** 2,
    ];
    // Past an edge, carry on in a straight line.
    const m = new Map<number, number>();
    const add = (i: number, v: number) => m.set(i, (m.get(i) ?? 0) + v);
    w.forEach((v, j) => {
      const i = s - 1 + j;
      if (i < 0) {
        add(0, 2 * v);
        add(1, -v);
      } else if (i > count - 1) {
        add(count - 1, 2 * v);
        add(count - 2, -v);
      } else add(i, v);
    });
    out.push(Array.from(m).filter(([, v]) => Math.abs(v) > 1e-6).map(([i, v]) => ({ i, w: v })));
  }
  return out;
}

const WEIGHTS = (() => {
  const cols = blend(COLS);
  const rows = blend(ROWS);
  const start = new Uint16Array(W * D + 1);
  const from: number[] = [];
  const by: number[] = [];
  for (let r = 0; r < D; r++) {
    for (let c = 0; c < W; c++) {
      for (const a of rows[r]) {
        for (const b of cols[c]) {
          from.push(a.i * COLS + b.i);
          by.push(a.w * b.w);
        }
      }
      start[r * W + c + 1] = from.length;
    }
  }
  return { start, from: Uint8Array.from(from), by: Float32Array.from(by) };
})();

// A white bordered print: paper with the photo inset, like a lab print.
function printTexture(img: ImageBitmap | HTMLImageElement, ratio: number) {
  const w = 640;
  const h = Math.round(w * ratio);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  // Kept in memory rather than on the graphics card, so handing it over is one quick copy.
  const g = c.getContext("2d", { willReadFrequently: true })!;
  const [nw, nh] = "naturalWidth" in img ? [img.naturalWidth, img.naturalHeight] : [img.width, img.height];
  g.fillStyle = PAPER;
  g.fillRect(0, 0, w, h);
  const pad = Math.round(w * BORDER);
  const iw = w - pad * 2;
  const ih = h - pad * 2;
  const s = Math.max(iw / nw, ih / nh);
  const sw = iw / s;
  const sh = ih / s;
  g.drawImage(img, (nw - sw) / 2, (nh - sh) / 2, sw, sh, pad, pad, iw, ih);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// A little more color, most where there's little, so skin and neon don't go too far.
const vivid = (shader: { fragmentShader: string }) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <map_fragment>",
    `#include <map_fragment>
    {
      vec3 c = diffuseColor.rgb;
      float top = max(c.r, max(c.g, c.b));
      float gray = dot(c, vec3(0.2126, 0.7152, 0.0722));
      float strong = top > 0.0 ? (top - min(c.r, min(c.g, c.b))) / top : 0.0;
      diffuseColor.rgb = clamp(mix(vec3(gray), c, 1.0 + ${VIVID.toFixed(2)} * (1.0 - 0.6 * strong)), 0.0, 1.0);
    }`,
  );
};

// Hands the page back between steps, so setting up never holds a frame for long.
const breathe = () =>
  new Promise<void>((done) => {
    if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(() => done(), { timeout: 120 });
    else window.setTimeout(done, 16);
  });

/** For the photo viewer: takes a print off the table and drops it back on. `at` is the photo. */
export type PrintStand = {
  /** Take the print away. Returns where its photo was on screen. */
  lift: (at: number) => Quad | null;
  /** Let it fall from where its photo is on screen. It lands flat near the middle of the table. */
  drop: (at: number, from: DOMRect) => boolean;
  /** Where its photo is on screen now. */
  where: (at: number) => Quad | null;
  /** Put it back where it was. */
  release: (at: number) => void;
};
export type PrintScene = PrintStand & { run: (on: boolean) => void; dispose: () => void };

/** Resolves once everything is on the graphics card, so the first throw runs at full speed. */
export async function createScene({ prints, box, canvas, bleed, spread, fine, onOpen, onFail }: Options, live: () => boolean): Promise<PrintScene | null> {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 80);
  // Set so a print lying flat shows its photo at full brightness, no more and no less.
  scene.add(new THREE.AmbientLight(0xffffff, 1.5));
  const sun = new THREE.DirectionalLight(0xffffff, 1.74);
  sun.position.set(-3.5, 14, -3.5);
  sun.castShadow = true;
  // A quarter of the shadow work on phones and tablets, with the same softness.
  sun.shadow.mapSize.setScalar(fine ? 2048 : 1024);
  sun.shadow.bias = -0.0014;
  sun.shadow.normalBias = 0.05;
  sun.shadow.radius = fine ? 5 : 2.5;
  scene.add(sun);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: spread ? 0.34 : 0.5 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  let thin = 0; // depth steps to favor a print over the one below it, from this far away
  const table: Table = { halfW: 1, halfD: 1 };
  const size = { w: 1, h: 1 };
  const corner = new THREE.Vector2();
  const ray = new THREE.Raycaster();
  const level = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  // Where a point of the box meets a height above the table. (-1 to 1, y up.)
  const onLevel = (x: number, y: number, height: number, out: THREE.Vector3) => {
    corner.set(x, y);
    // The camera also draws the bleed around the box, so aim without it.
    camera.clearViewOffset();
    ray.setFromCamera(corner, camera);
    offset();
    level.constant = -height;
    return ray.ray.intersectPlane(level, out);
  };

  let pads = { top: 0, right: 0, bottom: 0, left: 0 };
  const offset = () =>
    camera.setViewOffset(size.w, size.h, -pads.left, -pads.top, size.w + pads.left + pads.right, size.h + pads.top + pads.bottom);

  const fit = () => {
    size.w = Math.max(1, box.clientWidth);
    size.h = Math.max(1, box.clientHeight);
    pads = bleed();
    const narrow = size.w < 640;
    camera.aspect = size.w / size.h;
    // A very wide screen shows more table to the sides, never less of it front to back.
    const seen = spread ? (narrow ? 3.3 : Math.max(6.2, 3.5 * camera.aspect)) : narrow ? 2.8 : 3;
    const dist = seen / (Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * camera.aspect);
    camera.position.set(0, Math.sin(ELEVATION) * dist, Math.cos(ELEVATION) * dist);
    camera.far = dist * 3;
    thin = (0.2 * 2 ** 24) / dist ** 2;
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const p = new THREE.Vector3();
    onLevel(0, -1, 0, p);
    table.halfD = Math.max(1.6, p.z);
    // The near edge is closer to the camera, so less of it shows.
    table.halfW = Math.min(seen, spread ? Math.abs(onLevel(1, -0.8, 0, p)?.x ?? seen) : seen * 0.92);

    const cw = size.w + pads.left + pads.right;
    const ch = size.h + pads.top + pads.bottom;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(cw, ch, false);
    Object.assign(canvas.style, { width: `${cw}px`, height: `${ch}px`, left: `${-pads.left}px`, top: `${-pads.top}px` });

    const reach = Math.max(table.halfW, table.halfD) + 3;
    const cam = sun.shadow.camera;
    cam.left = cam.bottom = -reach;
    cam.right = cam.top = reach;
    cam.near = 1;
    cam.far = 36;
    cam.updateProjectionMatrix();
  };
  fit();

  const world: World = createWorld(prints.map((p) => p.ratio), table, toss(prints.length, table));

  // One mesh for the photo and one for the plain back, sharing the same points.
  const index: number[] = [];
  const uv = new Float32Array(W * D * 2);
  for (let r = 0; r < D; r++) {
    for (let c = 0; c < W; c++) {
      uv.set([c / (W - 1), 1 - r / (D - 1)], (r * W + c) * 2);
      if (r === D - 1 || c === W - 1) continue;
      const a = r * W + c;
      index.push(a, a + W, a + 1, a + 1, a + W, a + W + 1);
    }
  }
  const sheets = prints.map((p, i) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(W * D * 3), 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(W * D * 3), 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    geo.setIndex(index);
    // Matte, with no shine: a shine lays a gray haze over the darks in a photo.
    const face = new THREE.MeshLambertMaterial({
      side: THREE.FrontSide,
      shadowSide: THREE.DoubleSide,
      polygonOffset: true,
    });
    face.onBeforeCompile = vivid;
    const backing = new THREE.MeshLambertMaterial({ color: "#E4E5E2", side: THREE.BackSide, polygonOffset: true });
    const front = new THREE.Mesh(geo, face);
    front.castShadow = front.receiveShadow = true;
    front.userData.sheet = i;
    const back = new THREE.Mesh(geo, backing);
    back.receiveShadow = true;
    front.frustumCulled = back.frustumCulled = false;
    front.visible = back.visible = false;
    scene.add(front, back);
    return { geo, face, backing, front, back, last: new Float64Array(world.sheets[i].p.length), drawn: false, away: false };
  });

  const mix = new Float64Array(COLS * ROWS * 3);
  const drape = (alpha: number) => {
    world.sheets.forEach((s, i) => {
      const m = sheets[i];
      if (!s.live) return;
      // Paper is thin: favor the print on top, so no corner of the one below shows through it.
      m.face.polygonOffsetUnits = m.backing.polygonOffsetUnits = -s.layer * thin;
      if (s.asleep && m.drawn) return;
      m.drawn = s.asleep;
      m.front.visible = m.back.visible = !m.away;
      for (let j = 0; j < mix.length; j++) mix[j] = m.last[j] + (s.p[j] - m.last[j]) * (s.asleep ? 1 : alpha);
      const pos = m.geo.attributes.position.array as Float32Array;
      const nor = m.geo.attributes.normal.array as Float32Array;
      const { start, from, by } = WEIGHTS;
      for (let v = 0; v < W * D; v++) {
        let x = 0, y = 0, z = 0;
        for (let k = start[v]; k < start[v + 1]; k++) {
          const q = from[k] * 3;
          x += mix[q] * by[k];
          y += mix[q + 1] * by[k];
          z += mix[q + 2] * by[k];
        }
        pos[v * 3] = x;
        pos[v * 3 + 1] = y;
        pos[v * 3 + 2] = z;
      }
      for (let r = 0; r < D; r++) {
        for (let c = 0; c < W; c++) {
          const l = (r * W + Math.max(0, c - 1)) * 3, e = (r * W + Math.min(W - 1, c + 1)) * 3;
          const t = (Math.max(0, r - 1) * W + c) * 3, b = (Math.min(D - 1, r + 1) * W + c) * 3;
          const ax = pos[e] - pos[l], ay = pos[e + 1] - pos[l + 1], az = pos[e + 2] - pos[l + 2];
          const bx = pos[b] - pos[t], by2 = pos[b + 1] - pos[t + 1], bz = pos[b + 2] - pos[t + 2];
          const nx = by2 * az - bz * ay, ny = bz * ax - bx * az, nz = bx * ay - by2 * ax;
          const len = Math.hypot(nx, ny, nz) || 1;
          const o = (r * W + c) * 3;
          nor[o] = nx / len;
          nor[o + 1] = ny / len;
          nor[o + 2] = nz / len;
        }
      }
      m.geo.attributes.position.needsUpdate = true;
      m.geo.attributes.normal.needsUpdate = true;
      m.geo.boundingSphere = null;
    });
  };

  // The pointer, as a hand over the table.
  const pointer = { x: 0, y: 0, inside: false, fresh: false };
  const spot = new THREE.Vector3();
  const readPointer = (e: PointerEvent) => {
    const r = box.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    pointer.inside = Math.abs(pointer.x) < 1.05 && Math.abs(pointer.y) < 1.05;
  };
  const sheetAt = () => {
    onLevel(pointer.x, pointer.y, 0, spot);
    const found = ray.intersectObjects(sheets.filter((m) => m.front.visible).flatMap((m) => [m.front, m.back]), false)[0];
    if (!found) return null;
    const i = sheets.findIndex((m) => m.front === found.object || m.back === found.object);
    return { i, x: found.point.x, z: found.point.z };
  };
  const moveHand = (dt: number) => {
    const { hand } = world;
    if (world.pinch) {
      hand.on = false;
      if (onLevel(pointer.x, pointer.y, HOLD_AT, spot)) {
        const k = 1 - Math.exp(-dt * 26);
        world.pinch.x += (spot.x - world.pinch.x) * k;
        world.pinch.z += (spot.z - world.pinch.z) * k;
        world.pinch.y += (HOLD_AT - world.pinch.y) * (1 - Math.exp(-dt * 12));
      }
      return;
    }
    if (!pointer.inside || !onLevel(pointer.x, pointer.y, 0, spot)) {
      hand.on = false;
      pointer.fresh = true;
      return;
    }
    if (pointer.fresh || !hand.on) {
      // Arriving isn't a swipe: start from here, standing still.
      hand.x = spot.x;
      hand.z = spot.z;
      hand.vx = hand.vz = 0;
      hand.on = true;
      pointer.fresh = false;
      return;
    }
    const k = 1 - Math.exp(-dt * 22);
    let vx = (spot.x - hand.x) / dt;
    let vz = (spot.z - hand.z) / dt;
    const speed = Math.hypot(vx, vz);
    // A hard whip of the mouse is still a gentle hand.
    if (speed > 16) {
      vx *= 16 / speed;
      vz *= 16 / speed;
    }
    hand.vx += (vx - hand.vx) * k;
    hand.vz += (vz - hand.vz) * k;
    hand.x = spot.x;
    hand.z = spot.z;
  };

  let running = false;
  let raf = 0;
  let then = 0;
  let owed = 0;
  let busy = true;
  const frame = (now: number) => {
    raf = 0;
    if (!running) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - then) / 1000));
    then = now;
    moveHand(dt);
    owed += dt;
    while (owed >= STEP) {
      owed -= STEP;
      world.sheets.forEach((s, i) => sheets[i].last.set(s.p));
      const waiting = world.sheets.map((s) => s.live);
      busy = step(world);
      // Just let go: nothing to blend from yet.
      world.sheets.forEach((s, i) => s.live && !waiting[i] && sheets[i].last.set(s.p));
    }
    drape(owed / STEP);
    renderer.render(scene, camera);
    const swiping = world.hand.on && Math.hypot(world.hand.vx, world.hand.vz) > 0.3;
    if (busy || world.pinch || swiping) raf = requestAnimationFrame(frame);
  };
  const go = () => {
    if (!running || raf) return;
    then = performance.now();
    raf = requestAnimationFrame(frame);
  };

  const look = (cursor: string) => {
    if (fine) box.style.cursor = cursor;
  };
  const grab = (hit: { i: number; x: number; z: number }) => {
    pick(world, hit.i, hit.x, hit.z, 0.2);
    look("grabbing");
    go();
  };
  const letGo = () => {
    world.pinch = null;
    pointer.fresh = true;
    look("");
  };

  // Touch: a tap flicks a print, a drag or a short press picks it up. On the small pile
  // only a sideways drag does, so an up or down swipe still scrolls the page. Where photos
  // can be opened, a tap or a click does that instead, and a drag still throws.
  let press: { hit: { i: number; x: number; z: number }; x: number; y: number; t: number; timer: number } | null = null;

  let tapped = -1;

  const down = (e: PointerEvent) => {
    tapped = -1;
    if (e.button !== 0) return;
    readPointer(e);
    const hit = sheetAt();
    if (!hit) return;
    if (e.pointerType === "mouse") {
      e.preventDefault();
      if (!onOpen) return grab(hit);
    }
    if (press) window.clearTimeout(press.timer);
    press = {
      hit,
      x: e.clientX,
      y: e.clientY,
      t: e.timeStamp,
      timer: window.setTimeout(() => press && grab(press.hit), 220),
    };
  };
  const move = (e: PointerEvent) => {
    if (!running) return;
    readPointer(e);
    const slack = e.pointerType === "mouse" ? 4 : 8;
    if (press && !world.pinch && Math.hypot(e.clientX - press.x, spread ? e.clientY - press.y : 0) > slack) {
      window.clearTimeout(press.timer);
      grab(press.hit);
    }
    if (e.pointerType === "mouse" && !world.pinch && pointer.inside) look(sheetAt() ? "grab" : "");
    if (pointer.inside || world.pinch) go();
  };
  const up = (e: PointerEvent) => {
    if (press) {
      window.clearTimeout(press.timer);
      const { hit, t } = press;
      // By the events' own clock, so a slow phone doesn't mistake a tap for a hold.
      const quick = e.timeStamp - t < 260 && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 10;
      press = null;
      if (quick && e.type === "pointerup") {
        letGo();
        if (onOpen) tapped = hit.i;
        else flick(world, hit.i, hit.x, hit.z);
        go();
      }
    }
    if (world.pinch) letGo();
    if (e.pointerType !== "mouse") pointer.inside = false;
    go();
  };
  // Opens on the click that follows, or that click would land on the viewer and close it.
  const click = () => {
    if (tapped >= 0) onOpen?.(prints[tapped].at);
    tapped = -1;
  };
  const leave = () => {
    pointer.inside = false;
  };
  // While a print is held, the page stays put under the finger.
  const still = (e: TouchEvent) => {
    if (world.pinch && e.cancelable) e.preventDefault();
  };
  const lost = () => onFail();

  box.addEventListener("pointerdown", down);
  box.addEventListener("click", click);
  box.addEventListener("pointerleave", leave);
  box.addEventListener("touchmove", still, { passive: false });
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
  // iOS drops WebGL when the app goes to the background: go back to the still photos.
  canvas.addEventListener("webglcontextlost", lost);
  const sized = new ResizeObserver(() => {
    if (box.clientWidth === size.w && box.clientHeight === size.h && bleed().left === pads.left) return;
    fit();
    // The table changed under them: let every print find its place again.
    for (const s of world.sheets) {
      s.asleep = false;
      s.still = s.calm = 0;
    }
    go();
  });
  sized.observe(box);
  sized.observe(document.documentElement);

  // The four corners of a print's photo, inside its white border, in window pixels.
  const project = new THREE.Vector3();
  const photoOnScreen = (i: number): Quad => {
    const { p, w, h } = world.sheets[i];
    const { last } = sheets[i];
    const part = world.sheets[i].asleep ? 1 : owed / STEP; // as drawn: part way from the last step to this one
    const r = box.getBoundingClientRect();
    camera.clearViewOffset();
    const cu = BORDER * (COLS - 1);
    const cv = ((BORDER * w) / h) * (ROWS - 1);
    const spots = [[cu, cv], [COLS - 1 - cu, cv], [COLS - 1 - cu, ROWS - 1 - cv], [cu, ROWS - 1 - cv]];
    const quad = spots.map(([u, v]) => {
      const c = Math.min(COLS - 2, Math.floor(u)), d = Math.min(ROWS - 2, Math.floor(v));
      const fu = u - c, fv = v - d;
      const axis = (k: number) => {
        const q = (x: number, y: number) => {
          const j = (y * COLS + x) * 3 + k;
          return last[j] + (p[j] - last[j]) * part;
        };
        return (q(c, d) * (1 - fu) + q(c + 1, d) * fu) * (1 - fv) + (q(c, d + 1) * (1 - fu) + q(c + 1, d + 1) * fu) * fv;
      };
      project.set(axis(0), axis(1), axis(2)).project(camera);
      return { x: r.left + ((project.x + 1) / 2) * r.width, y: r.top + ((1 - project.y) / 2) * r.height };
    });
    offset();
    return quad as Quad;
  };
  const find = (at: number) => prints.findIndex((p) => p.at === at);

  const made: PrintScene = {
    lift(at) {
      const i = find(at);
      if (i < 0 || !world.sheets[i].live) return null;
      const quad = photoOnScreen(i);
      sheets[i].away = true;
      sheets[i].front.visible = sheets[i].back.visible = false;
      renderer.render(scene, camera);
      return quad;
    },
    drop(at, from) {
      const i = find(at);
      if (i < 0 || !sheets[i].away || from.width < 2) return false;
      // Facing the camera, as far from it as makes the print as big as the photo on screen.
      const r = box.getBoundingClientRect();
      const slope = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
      const away = (r.height * PRINT_W * (1 - 2 * BORDER)) / (2 * slope * from.width);
      const x = ((from.left + from.width / 2 - r.left) / r.width) * 2 - 1;
      const y = 1 - ((from.top + from.height / 2 - r.top) / r.height) * 2;
      const right = new THREE.Vector3(), up = new THREE.Vector3(), back = new THREE.Vector3();
      camera.matrixWorld.extractBasis(right, up, back);
      const mid = camera.position
        .clone()
        .addScaledVector(back, -away)
        .addScaledVector(right, x * away * slope * camera.aspect)
        .addScaledVector(up, y * away * slope);
      const stray = (most: number) => (Math.random() * 2 - 1) * most;
      drop(
        world,
        i,
        mid,
        right.multiplyScalar(PRINT_W / 2),
        up.multiplyScalar(-world.sheets[i].h / 2),
        { x: stray(Math.min(1.6, table.halfW * 0.35)), z: stray(table.halfD * 0.2) },
        stray(2.2),
        // One side goes first, so it rocks on the way down.
        { across: (Math.random() < 0.5 ? -1 : 1) * (2.5 + Math.random() * 2), down: stray(2) },
      );
      sheets[i].last.set(world.sheets[i].p);
      sheets[i].away = sheets[i].drawn = false;
      made.run(true);
      return true;
    },
    where(at) {
      const i = find(at);
      return i < 0 ? null : photoOnScreen(i);
    },
    release(at) {
      const m = sheets[find(at)];
      if (!m?.away) return;
      m.away = m.drawn = false;
      m.front.visible = m.back.visible = true;
      // Drawn right away, so there's no empty frame between the viewer's photo and this one.
      drape(1);
      renderer.render(scene, camera);
      go();
    },
    /** Draw and move, or hold still (off screen, tab hidden). */
    run(on: boolean) {
      running = on;
      pointer.fresh = true;
      if (on) go();
      else if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    },
    dispose() {
      running = false;
      cancelAnimationFrame(raf);
      if (press) window.clearTimeout(press.timer);
      sized.disconnect();
      box.removeEventListener("pointerdown", down);
      box.removeEventListener("click", click);
      box.removeEventListener("pointerleave", leave);
      box.removeEventListener("touchmove", still);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      canvas.removeEventListener("webglcontextlost", lost);
      box.style.cursor = "";
      for (const m of sheets) {
        m.geo.dispose();
        m.face.map?.dispose();
        m.face.dispose();
        m.backing.dispose();
      }
      ground.geometry.dispose();
      (ground.material as THREE.Material).dispose();
      sun.shadow.map?.dispose();
      renderer.dispose();
    },
  };

  // Everything the first throw needs, one small step at a time: the photos, the shaders,
  // then one draw with every print in the scene and nothing yet to see of it.
  try {
    for (let i = 0; i < sheets.length; i++) {
      await breathe();
      if (!live()) return made.dispose(), null;
      const map = printTexture(prints[i].image, prints[i].ratio);
      renderer.initTexture(map);
      sheets[i].face.map = map;
      sheets[i].face.needsUpdate = true;
    }
    for (const m of sheets) m.front.visible = m.back.visible = true;
    await breathe();
    if (!live()) return made.dispose(), null;
    await renderer.compileAsync(scene, camera);
    if (!live()) return made.dispose(), null;
    renderer.render(scene, camera);
    for (const m of sheets) m.front.visible = m.back.visible = m.drawn;
  } catch (e) {
    made.dispose();
    throw e;
  }
  return made;
}
