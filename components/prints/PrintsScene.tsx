"use client";

import {
  Canvas,
  useFrame,
  useThree,
  type ThreeEvent,
} from "@react-three/fiber";
import {
  CuboidCollider,
  Physics,
  RigidBody,
  type RapierRigidBody,
} from "@react-three/rapier";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

// Four prints dropped on the graphite table in "Off the clock". They fall into
// a loose pile when the band scrolls in. Mouse: grab one and throw it. Touch:
// tap one to flick it; vertical swipes still scroll the page.

export type ScenePrint = { src: string; width: number; height: number };

type Props = {
  prints: ScenePrint[];
  /** Draw frames (on screen, tab shown). */
  running: boolean;
  /** Step the physics. */
  stepping: boolean;
  fine: boolean;
  onReady: () => void;
};

const PAPER = "#EFF0EE";
const PRINT_W = 1.6;
const PRINT_T = 0.02;
const CAM = new THREE.Vector3(0, 20, 6);

// Deterministic starting poses so every visit gets the same fall.
const START = [
  { x: -0.9, y: 2.6, z: -0.3, rx: 0.5, ry: 0.35, rz: -0.25 },
  { x: 0.8, y: 3.6, z: 0.2, rx: -0.3, ry: -0.5, rz: 0.4 },
  { x: -0.2, y: 4.6, z: 0.6, rx: 0.2, ry: 0.9, rz: -0.35 },
  { x: 0.4, y: 5.6, z: -0.5, rx: -0.45, ry: -0.2, rz: 0.15 },
];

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
  g.drawImage(
    img,
    (img.naturalWidth - sw) / 2,
    (img.naturalHeight - sh) / 2,
    sw,
    sh,
    pad,
    pad,
    iw,
    ih,
  );
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function useImages(srcs: string[]) {
  const [imgs, setImgs] = useState<HTMLImageElement[] | null>(null);
  useEffect(() => {
    let live = true;
    Promise.all(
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
      .then((list) => live && setImgs(list))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [srcs]);
  return imgs;
}

// The visible table, in world units, for the current canvas size.
function useTable() {
  const size = useThree((s) => s.size);
  return useMemo(() => {
    const halfW = 3.1;
    const zoom = size.width / (halfW * 2);
    const elevation = Math.atan2(CAM.y, CAM.z);
    const halfD = size.height / (2 * zoom) / Math.sin(elevation);
    return { halfW, halfD, zoom };
  }, [size.width, size.height]);
}

function Rig() {
  const { zoom } = useTable();
  const camera = useThree((s) => s.camera) as THREE.OrthographicCamera;
  useEffect(() => {
    camera.zoom = zoom;
    camera.position.copy(CAM);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }, [camera, zoom]);
  return null;
}

function Table() {
  const { halfW, halfD } = useTable();
  const wall = 4;
  return (
    <>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[halfW * 4, halfD * 4]} />
        <shadowMaterial opacity={0.42} />
      </mesh>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider
          args={[halfW * 2, 0.5, halfD * 2]}
          position={[0, -0.5, 0]}
          friction={0.9}
        />
        <CuboidCollider
          args={[0.5, wall, halfD * 2]}
          position={[-halfW - 0.5, wall, 0]}
        />
        <CuboidCollider
          args={[0.5, wall, halfD * 2]}
          position={[halfW + 0.5, wall, 0]}
        />
        <CuboidCollider
          args={[halfW * 2, wall, 0.5]}
          position={[0, wall, -halfD - 0.5]}
        />
        <CuboidCollider
          args={[halfW * 2, wall, 0.5]}
          position={[0, wall, halfD + 0.5]}
        />
        <CuboidCollider
          args={[halfW * 2, 0.5, halfD * 2]}
          position={[0, wall * 1.5, 0]}
        />
      </RigidBody>
    </>
  );
}

type Grab = { body: RapierRigidBody; target: THREE.Vector3 } | null;

function Print({
  print,
  index,
  fine,
  grab,
}: {
  print: ScenePrint & { texture: THREE.Texture };
  index: number;
  fine: boolean;
  grab: React.MutableRefObject<Grab>;
}) {
  const body = useRef<RapierRigidBody>(null);
  const h = (PRINT_W * print.height) / print.width;
  const p = START[index % START.length];
  const down = useRef<{ x: number; y: number; t: number } | null>(null);

  const materials = useMemo(() => {
    const paper = new THREE.MeshStandardMaterial({
      color: PAPER,
      roughness: 0.9,
    });
    const face = new THREE.MeshStandardMaterial({
      map: print.texture,
      roughness: 0.55,
    });
    // Box faces: +x, -x, +y (top), -y, +z, -z.
    return [paper, paper, face, paper, paper, paper];
  }, [print.texture]);

  const onDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (!body.current) return;
    if (fine) {
      (e.target as Element | null)?.setPointerCapture?.(e.pointerId);
      const pos = body.current.translation();
      grab.current = {
        body: body.current,
        target: new THREE.Vector3(pos.x, 1.1, pos.z),
      };
      document.body.style.cursor = "grabbing";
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
    b.setLinvel({ x: r() * 2, y: 6, z: r() * 2 }, true);
    b.setAngvel({ x: r() * 10, y: r() * 6, z: r() * 10 }, true);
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
      <CuboidCollider
        args={[PRINT_W / 2, PRINT_T / 2, h / 2]}
        density={40}
        friction={0.7}
        restitution={0.05}
      />
      <mesh
        castShadow
        receiveShadow
        material={materials}
        onPointerDown={onDown}
        onPointerUp={onUp}
        onPointerOver={() =>
          fine && !grab.current && (document.body.style.cursor = "grab")
        }
        onPointerOut={() =>
          fine && !grab.current && (document.body.style.cursor = "")
        }
      >
        <boxGeometry args={[PRINT_W, PRINT_T, h]} />
      </mesh>
    </RigidBody>
  );
}

// Mouse dragging: the grabbed print chases the pointer on a plane above the
// table, so letting go mid-move throws it.
function Dragger({ grab }: { grab: React.MutableRefObject<Grab> }) {
  const { camera, gl, size } = useThree();
  const plane = useMemo(
    () => new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.1),
    [],
  );
  const ray = useMemo(() => new THREE.Raycaster(), []);
  const ndc = useMemo(() => new THREE.Vector2(), []);

  useEffect(() => {
    const el = gl.domElement;
    const move = (e: PointerEvent) => {
      if (!grab.current) return;
      const r = el.getBoundingClientRect();
      ndc.set(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        -((e.clientY - r.top) / r.height) * 2 + 1,
      );
      ray.setFromCamera(ndc, camera);
      ray.ray.intersectPlane(plane, grab.current.target);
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
  }, [camera, gl, grab, ndc, plane, ray, size]);

  useFrame(() => {
    const g = grab.current;
    if (!g) return;
    const p = g.body.translation();
    g.body.wakeUp();
    g.body.setLinvel(
      {
        x: (g.target.x - p.x) * 14,
        y: (g.target.y - p.y) * 14,
        z: (g.target.z - p.z) * 14,
      },
      true,
    );
    const w = g.body.angvel();
    g.body.setAngvel({ x: w.x * 0.8, y: w.y * 0.9, z: w.z * 0.8 }, true);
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

export default function PrintsScene({
  prints,
  running,
  stepping,
  fine,
  onReady,
}: Props) {
  const srcs = useMemo(() => prints.map((p) => p.src), [prints]);
  const imgs = useImages(srcs);
  const grab = useRef<Grab>(null);
  const textured = useMemo(
    () =>
      imgs
        ? prints.map((p, i) => ({
            ...p,
            texture: printTexture(imgs[i], p.width, p.height),
          }))
        : null,
    [imgs, prints],
  );
  useEffect(
    () => () => textured?.forEach((p) => p.texture.dispose()),
    [textured],
  );

  if (!textured) return null;

  return (
    <Canvas
      orthographic
      shadows
      dpr={[1, 1.75]}
      frameloop={running ? "always" : "never"}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      camera={{ position: CAM.toArray(), near: 0.1, far: 100, zoom: 60 }}
      style={{ touchAction: "pan-y" }}
      aria-hidden
    >
      <Rig />
      <ambientLight intensity={1.6} />
      <directionalLight
        position={[-4, 10, -3]}
        intensity={2.2}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-camera-near={1}
        shadow-camera-far={40}
        shadow-bias={-0.0004}
        shadow-radius={6}
      />
      <Suspense fallback={null}>
        <Physics gravity={[0, -9.81, 0]} paused={!stepping}>
          <Table />
          {textured.map((p, i) => (
            <Print key={p.src} print={p} index={i} fine={fine} grab={grab} />
          ))}
          <FirstFrame onReady={onReady} />
        </Physics>
      </Suspense>
      {fine && <Dragger grab={grab} />}
    </Canvas>
  );
}
