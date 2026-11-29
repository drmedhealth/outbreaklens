"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  type Mesh,
  type Points,
} from "three";

const COLS = 96;
const ROWS = 44;
const SPACING = 0.16;

/** Brand colours as discrete per-particle fills (no blends): electric blue, sunshine, hot pink. */
const PALETTE = ["#3b5bff", "#7491ff", "#ffc93c", "#ff4f8b"].map((hex) => new Color(hex));

/** A flowing field of particles: "water" moving through a sewershed. */
function WaterField() {
  const ref = useRef<Points>(null);
  const geometry = useMemo(() => {
    const geo = new BufferGeometry();
    const positions = new Float32Array(COLS * ROWS * 3);
    const colors = new Float32Array(COLS * ROWS * 3);
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const i = (r * COLS + c) * 3;
        positions[i] = (c - COLS / 2) * SPACING;
        positions[i + 1] = 0;
        positions[i + 2] = (r - ROWS / 2) * SPACING;
        // Mostly blue water with sparse sunshine and pink "signal" particles.
        const pick =
          (c * 7 + r * 13) % 23 === 0 ? 3 : (c * 5 + r * 3) % 17 === 0 ? 2 : r % 3 === 0 ? 1 : 0;
        const color = PALETTE[pick] ?? PALETTE[0];
        colors[i] = color?.r ?? 0;
        colors[i + 1] = color?.g ?? 0;
        colors[i + 2] = color?.b ?? 0;
      }
    }
    geo.setAttribute("position", new BufferAttribute(positions, 3));
    geo.setAttribute("color", new BufferAttribute(colors, 3));
    return geo;
  }, []);

  useFrame(({ clock }) => {
    const points = ref.current;
    if (!points) return;
    const t = clock.getElapsedTime();
    const attr = points.geometry.getAttribute("position");
    const arr = attr.array as Float32Array;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const i = (r * COLS + c) * 3;
        const x = arr[i] ?? 0;
        const z = arr[i + 2] ?? 0;
        arr[i + 1] =
          Math.sin(x * 0.75 + t * 0.9) * 0.28 +
          Math.cos(z * 1.1 + t * 0.7) * 0.18 +
          Math.sin((x + z) * 0.4 + t * 0.5) * 0.12;
      }
    }
    attr.needsUpdate = true;
    points.rotation.y = Math.sin(t * 0.08) * 0.12;
  });

  return (
    <points ref={ref} geometry={geometry} rotation={[0, 0, 0]}>
      <pointsMaterial
        size={0.055}
        vertexColors
        transparent
        opacity={0.95}
        sizeAttenuation
        depthWrite={false}
        blending={AdditiveBlending}
      />
    </points>
  );
}

const PULSES: readonly { x: number; z: number; color: string; delay: number }[] = [
  { x: -3.4, z: -1.2, color: "#ffc93c", delay: 0 },
  { x: -1.2, z: 0.9, color: "#ff4f8b", delay: 0.8 },
  { x: 1.1, z: -0.6, color: "#7491ff", delay: 1.6 },
  { x: 3.2, z: 0.7, color: "#ffc93c", delay: 2.2 },
  { x: 0.2, z: -2.1, color: "#ff4f8b", delay: 2.9 },
];

/** Glowing beacons that pulse above the water like reporting sites. */
function Beacon({ x, z, color, delay }: { x: number; z: number; color: string; delay: number }) {
  const ring = useRef<Mesh>(null);
  const core = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    const t = (clock.getElapsedTime() + delay) % 3;
    const y = Math.sin(x * 0.75 + clock.getElapsedTime() * 0.9) * 0.28 + 0.55;
    if (core.current) core.current.position.y = y;
    if (ring.current) {
      const s = 0.4 + t * 0.8;
      ring.current.scale.set(s, s, s);
      ring.current.position.y = y;
      const mat = ring.current.material;
      if (!Array.isArray(mat)) mat.opacity = Math.max(0, 0.75 - t / 3);
    }
  });
  return (
    <group position={[x, 0, z]}>
      <mesh ref={core}>
        <sphereGeometry args={[0.12, 24, 24]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.28, 0.34, 48]} />
        <meshBasicMaterial color={color} transparent opacity={0.6} depthWrite={false} />
      </mesh>
    </group>
  );
}

export default function HeroScene() {
  const wrap = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);

  // Stop rendering when the hero is off-screen: no wasted frames or battery.
  useEffect(() => {
    const el = wrap.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setVisible(Boolean(entry?.isIntersecting)));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={wrap} className="absolute inset-0" aria-hidden>
      <Canvas
        dpr={[1, 1.75]}
        frameloop={visible ? "always" : "never"}
        camera={{ position: [0, 2.6, 6.2], fov: 46 }}
        gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      >
        <group rotation={[0.08, -0.3, 0]} position={[0.6, -0.6, 0]}>
          <WaterField />
          {PULSES.map((p) => (
            <Beacon key={`${p.x}-${p.z}`} {...p} />
          ))}
        </group>
      </Canvas>
    </div>
  );
}
