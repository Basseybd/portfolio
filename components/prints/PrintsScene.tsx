"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { CuboidCollider, Physics, RigidBody, type RapierRigidBody } from "@react-three/rapier";
import { Suspense, useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import * as THREE from "three";

// Photo prints dropped on a table. On /work ("Off the clock") four of them
// fall into a loose pile; on /photos (spread) every print rains down across a
// wide table. Mouse: grab one and throw it, double-click to open it. Touch:
// tap one to flick it; vertical swipes still scroll the page.

export type ScenePrint = { src: string; width: number; height: number };

type Props = {
  prints: ScenePrint[];
  /** Draw frames (on screen, tab shown). */
  running: boolean;
  /** Step the physics. */
  stepping: boolean;
  fine: boolean;
  /** A big table with every print scattered across it (/photos), instead of a small pile. */
  spread?: boolean;
  /** Double-click a print (mouse) to open it. */
  onOpen?: (index: number) => void;
  onReady: () => void;
  onFail: () => void;
};

const PAPER = "#EFF0EE";
const PRINT_W = 1.6;
const PRINT_T = 0.02;
const CAM = new THREE.Vector3(0, 20, 6);

// Deterministic starting poses, all inside the frame. The first photo in the
// list drops last, so the strongest frame lands on top of the pile.
const START = [
  { x: -0.2, y: 2.6, z: 0.4, rx: 0.2, ry: 0.25, rz: -0.15 },
  { x: 0.85, y: 2.0, z: 0.1, rx: -0.3, ry: -0.45, rz: 0.3 },
  { x: -0.8, y: 1.4, z: 0.6, rx: 0.25, ry: 0.7, rz: -0.25 },
  { x: 0.3, y: 0.8, z: -0.75, rx: -0.35, ry: -0.5, rz: 0.15 },
];

type Pose = { x: number; y: number; z: number; rx: number; ry: number; rz: number };

// Spread: a seeded scatter over the whole table, stacked in the air so they
// rain down one after another. The first photo falls last and lands on top.
function spreadPose(index: number, n: number, halfW: number, halfD: number): Pose {
  const rnd = (k: number) => {
    const v = Math.sin((index + 1) * 12.9898 + k * 78.233) * 43758.5453;
    return v - Math.floor(v);
  };
  return {
    x: (rnd(1) * 2 - 1) * Math.max(0.2, halfW - 1.1),
    // Far enough apart that no two start inside each other.
    y: 1 + (n - 1 - index) * Math.min(0.3, 7 / Math.max(1, n - 1)),
    z: (rnd(2) * 2 - 1) * Math.max(0.2, halfD - 1.4),
    rx: (rnd(3) - 0.5) * 0.3,
    ry: (rnd(4) - 0.5) * 1.6,
    rz: (rnd(5) - 0.5) * 0.3,
  };
}

function printTexture(img: HTMLImageElement, w: number, h: number) {
  // A white bordered print: paper with the photo inset, like a lab print.
  const W = 640;
  const H = Math.round((W * h) / w);
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  g.fillStyle = PAPER;
  g.fillRect(0, 0, W, H);
  const pad = Math.round(W * 0.05);
  const iw = W - pad * 2;
  const ih = H - pad * 2;
  // object-fit: cover into the inset.
  const s = Math.max(iw / img.naturalWidth, ih / img.naturalHeight);
  const sw = iw / s;
  const sh = ih / s;
  g.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, pad, pad, iw, ih);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function useImages(srcs: string[], onFail: () => void) {
  const [imgs, setImgs] = useState<(HTMLImageElement | null)[] | null>(null);
  useEffect(() => {
    let live = true;
    Promise.allSettled(
      srcs.map(
        (src) =>
          new Promise<HTMLImageElement>((res, rej) => {
            const i = new Image();
            i.decoding = "async";
            i.onload = () => res(i);
            i.onerror = rej;
            i.src = src;
          }),
      ),
    )
      .then((list) => {
        if (!live) return;
        // A photo that fails to load is left off the table; only all failing is a failure.
        if (list.every((r) => r.status === "rejected")) onFail();
        else setImgs(list.map((r) => (r.status === "fulfilled" ? r.value : null)));
      });
    return () => {
      live = false;
    };
  }, [srcs, onFail]);
  return imgs;
}

// The visible table, in world units, for the current canvas size. Phones get
// a smaller table so each print reads bigger.
function useTable(spread = false) {
  const size = useThree((s) => s.size);
  return useMemo(() => {
    const narrow = size.width < 640;
    const halfW = spread ? (narrow ? 3.8 : 6.4) : narrow ? 2.45 : 3.1;
    const zoom = size.width / (halfW * 2);
    const elevation = Math.atan2(CAM.y, CAM.z);
    const halfD = size.height / (2 * zoom) / Math.sin(elevation);
    return { halfW, halfD, zoom };
  }, [size.width, size.height, spread]);
}

function Rig({ spread }: { spread: boolean }) {
  const { zoom } = useTable(spread);
  const camera = useThree((s) => s.camera) as THREE.OrthographicCamera;
  useEffect(() => {
    camera.zoom = zoom;
    camera.position.copy(CAM);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }, [camera, zoom]);
  return null;
}

function Table({ spread }: { spread: boolean }) {
  const { halfW, halfD } = useTable(spread);
  // Tall enough that the spread's highest print starts under the ceiling.
  const wall = spread ? 6 : 4;
  return (
    <>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[halfW * 4, halfD * 4]} />
        <shadowMaterial opacity={0.42} />
      </mesh>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[halfW * 2, 0.5, halfD * 2]} position={[0, -0.5, 0]} friction={0.9} />
        <CuboidCollider args={[0.5, wall, halfD * 2]} position={[-halfW - 0.5, wall, 0]} />
        <CuboidCollider args={[0.5, wall, halfD * 2]} position={[halfW + 0.5, wall, 0]} />
        <CuboidCollider args={[halfW * 2, wall, 0.5]} position={[0, wall, -halfD - 0.5]} />
        <CuboidCollider args={[halfW * 2, wall, 0.5]} position={[0, wall, halfD + 0.5]} />
        <CuboidCollider args={[halfW * 2, 0.5, halfD * 2]} position={[0, wall * 1.5, 0]} />
      </RigidBody>
    </>
  );
}

type Grab = { body: RapierRigidBody; target: THREE.Vector3 } | null;

// Ask for a frame after the canvas sat idle. With on-demand frames the clock
// would report the whole idle time as one step and the physics would jump, so
// the clock is reset first.
function useWake() {
  const clock = useThree((s) => s.clock);
  const invalidate = useThree((s) => s.invalidate);
  return () => {
    clock.getDelta();
    invalidate();
  };
}

function Print({
  print,
  index,
  count,
  spread,
  onOpen,
  fine,
  grab,
  bodies,
}: {
  print: ScenePrint & { at: number; texture: THREE.Texture };
  index: number;
  count: number;
  spread: boolean;
  onOpen?: (index: number) => void;
  fine: boolean;
  grab: MutableRefObject<Grab>;
  bodies: MutableRefObject<(RapierRigidBody | null)[]>;
}) {
  const body = useRef<RapierRigidBody>(null);
  const wake = useWake();
  const h = (PRINT_W * print.height) / print.width;
  const { halfW, halfD } = useTable(spread);
  // Read once: the body keeps its own position after it's created.
  const [p] = useState<Pose>(() => (spread ? spreadPose(index, count, halfW, halfD) : START[index % START.length]));
  const down = useRef<{ x: number; y: number; t: number } | null>(null);

  useEffect(() => {
    bodies.current[index] = body.current;
  });

  const materials = useMemo(() => {
    const paper = new THREE.MeshStandardMaterial({ color: PAPER, roughness: 0.9 });
    const face = new THREE.MeshStandardMaterial({ map: print.texture, roughness: 0.6 });
    // Box faces: +x, -x, +y (top), -y, +z, -z.
    return [paper, paper, face, paper, paper, paper];
  }, [print.texture]);
  useEffect(() => () => materials.forEach((m) => m.dispose()), [materials]);

  const onDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (!body.current) return;
    if (fine) {
      const pos = body.current.translation();
      grab.current = { body: body.current, target: new THREE.Vector3(pos.x, 1.1, pos.z) };
      document.body.style.cursor = "grabbing";
      wake();
    } else {
      down.current = { x: e.clientX, y: e.clientY, t: performance.now() };
    }
  };

  const onUp = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (fine || !down.current || !body.current) return;
    const d = down.current;
    down.current = null;
    const moved = Math.hypot(e.clientX - d.x, e.clientY - d.y);
    if (moved > 10 || performance.now() - d.t > 350) return;
    // A tap flicks the print up with a spin.
    const b = body.current;
    const r = () => Math.random() - 0.5;
    b.wakeUp();
    // Mostly a twirl, so it usually lands face up.
    b.setLinvel({ x: r() * 2, y: 6, z: r() * 2 }, true);
    b.setAngvel({ x: r() * 3, y: r() * 12, z: r() * 3 }, true);
    wake();
  };

  return (
    <RigidBody
      ref={body}
      colliders={false}
      position={[p.x, p.y, p.z]}
      rotation={[p.rx, p.ry, p.rz]}
      linearDamping={0.6}
      angularDamping={0.9}
      ccd
    >
      <CuboidCollider args={[PRINT_W / 2, PRINT_T / 2, h / 2]} density={40} friction={0.7} restitution={0.05} />
      <mesh
        castShadow
        receiveShadow
        material={materials}
        onPointerDown={onDown}
        onPointerUp={onUp}
        onDoubleClick={(e) => {
          if (!fine || !onOpen) return;
          e.stopPropagation();
          onOpen(print.at);
        }}
        onPointerOver={() => fine && !grab.current && (document.body.style.cursor = "grab")}
        onPointerOut={() => fine && !grab.current && (document.body.style.cursor = "")}
      >
        <boxGeometry args={[PRINT_W, PRINT_T, h]} />
      </mesh>
    </RigidBody>
  );
}

// Mouse dragging: the grabbed print chases the pointer on a plane above the
// table, so letting go mid-move throws it.
function Dragger({ grab }: { grab: MutableRefObject<Grab> }) {
  const { camera, gl, invalidate } = useThree();
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.1), []);
  const ray = useMemo(() => new THREE.Raycaster(), []);
  const ndc = useMemo(() => new THREE.Vector2(), []);

  useEffect(() => {
    const el = gl.domElement;
    const move = (e: PointerEvent) => {
      if (!grab.current) return;
      const r = el.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      ray.ray.intersectPlane(plane, grab.current.target);
      invalidate();
    };
    const up = () => {
      grab.current = null;
      document.body.style.cursor = "";
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      document.body.style.cursor = "";
    };
  }, [camera, gl, grab, invalidate, ndc, plane, ray]);

  useFrame(() => {
    const g = grab.current;
    if (!g) return;
    const p = g.body.translation();
    g.body.wakeUp();
    g.body.setLinvel({ x: (g.target.x - p.x) * 14, y: (g.target.y - p.y) * 14, z: (g.target.z - p.z) * 14 }, true);
    const w = g.body.angvel();
    g.body.setAngvel({ x: w.x * 0.8, y: w.y * 0.9, z: w.z * 0.8 }, true);
  });
  return null;
}

// Frames are drawn on demand. While any print is awake or held, ask for the
// next frame; once the pile sleeps, the canvas goes quiet.
function Waker({
  stepping,
  grab,
  bodies,
}: {
  stepping: boolean;
  grab: MutableRefObject<Grab>;
  bodies: MutableRefObject<(RapierRigidBody | null)[]>;
}) {
  const invalidate = useThree((s) => s.invalidate);
  const clock = useThree((s) => s.clock);
  useEffect(() => {
    if (!stepping) return;
    clock.getDelta();
    invalidate();
  }, [stepping, invalidate, clock]);
  useFrame(() => {
    if (!stepping) return;
    if (grab.current || bodies.current.some((b) => b && !b.isSleeping())) invalidate();
  });
  return null;
}

function FirstFrame({ onReady }: { onReady: () => void }) {
  const done = useRef(false);
  useFrame(() => {
    if (done.current) return;
    done.current = true;
    requestAnimationFrame(onReady);
  });
  return null;
}

export default function PrintsScene({ prints, running, stepping, fine, spread = false, onOpen, onReady, onFail }: Props) {
  const srcs = useMemo(() => prints.map((p) => p.src), [prints]);
  const imgs = useImages(srcs, onFail);
  const grab = useRef<Grab>(null);
  // Unmounting the canvas loses its context on purpose; that isn't a failure.
  const leaving = useRef(false);
  useEffect(() => {
    leaving.current = false;
    return () => {
      leaving.current = true;
    };
  }, []);
  const bodies = useRef<(RapierRigidBody | null)[]>([]);
  const textured = useMemo(
    () =>
      imgs
        ? prints.flatMap((p, i) => (imgs[i] ? [{ ...p, at: i, texture: printTexture(imgs[i], p.width, p.height) }] : []))
        : null,
    [imgs, prints],
  );
  useEffect(() => () => textured?.forEach((p) => p.texture.dispose()), [textured]);

  if (!textured) return null;

  return (
    <Canvas
      orthographic
      flat
      shadows={{ type: THREE.PCFShadowMap }}
      dpr={[1, 1.75]}
      frameloop={running ? "demand" : "never"}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      camera={{ position: CAM.toArray(), near: 0.1, far: 100, zoom: 60 }}
      style={{ touchAction: "pan-y" }}
      onCreated={({ gl }) => {
        // iOS drops WebGL contexts when the app goes to the background; show
        // the still prints again instead of an empty table.
        gl.domElement.addEventListener("webglcontextlost", () => !leaving.current && onFail(), { once: true });
      }}
      aria-hidden
    >
      <Rig spread={spread} />
      <ambientLight intensity={1.3} />
      <directionalLight
        position={[-4, 10, -3]}
        intensity={1.65}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-camera-near={1}
        shadow-camera-far={40}
        shadow-bias={-0.0004}
      />
      <Suspense fallback={null}>
        <Physics gravity={[0, -9.81, 0]} paused={!stepping} updateLoop="follow">
          <Table spread={spread} />
          {textured.map((p, i) => (
            <Print
              key={p.src}
              print={p}
              index={i}
              count={textured.length}
              spread={spread}
              onOpen={onOpen}
              fine={fine}
              grab={grab}
              bodies={bodies}
            />
          ))}
          <FirstFrame onReady={onReady} />
          <Waker stepping={stepping} grab={grab} bodies={bodies} />
        </Physics>
      </Suspense>
      {fine && <Dragger grab={grab} />}
    </Canvas>
  );
}
