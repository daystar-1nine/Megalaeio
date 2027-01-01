"use client";

import React, { Component, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { RotateCcw } from "lucide-react";
import { HeroFallbackArt } from "@/components/home/HeroFallbackArt";

interface AssemblyPart {
  id: string;
  position: [number, number, number];
  size: [number, number, number];
  color: string;
  offset: [number, number, number];
  delay: number;
  studs?: Array<[number, number]>;
  metalness?: number;
  roughness?: number;
}

const ASSEMBLY_PARTS: AssemblyPart[] = [
  // Foundation blue module (left)
  {
    id: "base-blue-1",
    position: [-1.15, 0.34, 0.25],
    size: [1.5, 0.48, 1.5],
    color: "#1D4ED8",
    offset: [-0.9, 2.6, 0.5],
    delay: 0.05,
    studs: [
      [-0.36, -0.36],
      [0.36, -0.36],
      [-0.36, 0.36],
      [0.36, 0.36],
    ],
  },
  // Secondary blue deck
  {
    id: "base-blue-2",
    position: [-1.15, 0.78, 0.25],
    size: [1.0, 0.4, 1.0],
    color: "#2563EB",
    offset: [0, 3.2, 0.3],
    delay: 0.2,
    studs: [
      [-0.24, -0.24],
      [0.24, -0.24],
      [-0.24, 0.24],
      [0.24, 0.24],
    ],
  },
  // Structural charcoal pedestal (center-back)
  {
    id: "pedestal-dark",
    position: [0.05, 0.45, -0.75],
    size: [1.4, 0.7, 0.9],
    color: "#1F2633",
    offset: [0, 2.8, -0.8],
    delay: 0.14,
    roughness: 0.45,
  },
  // Brick-red main vertical engineering tower (right)
  {
    id: "tower-red-1",
    position: [1.05, 0.7, 0.05],
    size: [1.15, 1.2, 1.15],
    color: "#D62828",
    offset: [0.8, 3.0, 0.2],
    delay: 0.1,
    studs: [
      [-0.28, -0.28],
      [0.28, -0.28],
      [-0.28, 0.28],
      [0.28, 0.28],
    ],
  },
  // Red upper collar
  {
    id: "tower-red-2",
    position: [1.05, 1.56, 0.05],
    size: [0.95, 0.52, 0.95],
    color: "#B51F1F",
    offset: [0.4, 3.6, -0.2],
    delay: 0.26,
    studs: [
      [-0.22, 0],
      [0.22, 0],
    ],
  },
  // Cantilever off-white structural truss beam connecting tower & gantry
  {
    id: "truss-white",
    position: [-0.08, 1.88, 0.12],
    size: [2.75, 0.28, 0.58],
    color: "#F4F5F7",
    offset: [-0.3, 4.1, 0],
    delay: 0.34,
    roughness: 0.32,
  },
  // Sunny-yellow robotics gantry carriage mounted on top of the beam
  {
    id: "gantry-yellow",
    position: [-0.65, 2.28, 0.12],
    size: [1.12, 0.52, 0.74],
    color: "#FFC300",
    offset: [0, 4.4, 0.3],
    delay: 0.42,
    studs: [
      [-0.28, 0],
      [0.28, 0],
    ],
    roughness: 0.25,
  },
  // Small yellow capstone block on tower
  {
    id: "cap-yellow",
    position: [1.05, 2.22, 0.05],
    size: [0.62, 0.36, 0.62],
    color: "#FFC300",
    offset: [0.3, 4.6, 0],
    delay: 0.48,
    studs: [[0, 0]],
    roughness: 0.25,
  },
  // Front precision curb strip (red accent tile)
  {
    id: "curb-red",
    position: [0.05, 0.22, 1.1],
    size: [1.1, 0.22, 0.42],
    color: "#D62828",
    offset: [0, 2.1, 1.2],
    delay: 0.3,
  },
];

function easeOutExpo(t: number): number {
  return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

function ModularBlock({
  part,
  progressRef,
  reducedMotion,
}: {
  part: AssemblyPart;
  progressRef: React.MutableRefObject<number>;
  reducedMotion: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const [w, h, d] = part.size;

  useFrame(() => {
    const g = groupRef.current;
    if (!g) return;
    if (reducedMotion || progressRef.current >= 1) {
      g.position.set(part.position[0], part.position[1], part.position[2]);
      g.rotation.set(0, 0, 0);
      return;
    }
    const local = THREE.MathUtils.clamp((progressRef.current - part.delay) / 0.52, 0, 1);
    const e = easeOutExpo(local);
    g.position.set(
      part.position[0] + part.offset[0] * (1 - e),
      part.position[1] + part.offset[1] * (1 - e),
      part.position[2] + part.offset[2] * (1 - e)
    );
    g.rotation.y = (1 - e) * 0.22 * (part.delay % 0.2 < 0.1 ? 1 : -1);
  });

  return (
    <group ref={groupRef} position={part.position}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial
          color={part.color}
          roughness={part.roughness ?? 0.3}
          metalness={part.metalness ?? 0.06}
        />
      </mesh>
      {/* Subtle dark chamfer edge line for crisp engineering read */}
      <mesh castShadow={false} receiveShadow={false}>
        <boxGeometry args={[w + 0.008, h + 0.008, d + 0.008]} />
        <meshBasicMaterial color="#151922" wireframe transparent opacity={0.08} />
      </mesh>
      {part.studs?.map(([sx, sz], idx) => (
        <mesh key={idx} position={[sx, h / 2 + 0.065, sz]} castShadow receiveShadow>
          <cylinderGeometry args={[0.135, 0.14, 0.13, 20]} />
          <meshStandardMaterial
            color={part.color}
            roughness={part.roughness ?? 0.28}
            metalness={part.metalness ?? 0.06}
          />
        </mesh>
      ))}
    </group>
  );
}

function EngineeringAssembly({
  playKey,
  reducedMotion,
  onSettled,
}: {
  playKey: number;
  reducedMotion: boolean;
  onSettled: () => void;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const gearRef = useRef<THREE.Group>(null);
  const probeRef = useRef<THREE.Group>(null);
  const progressRef = useRef(reducedMotion ? 1 : 0);
  const settledFired = useRef(reducedMotion);
  const { pointer } = useThree();

  // Compute grid studs on plinth once
  const plinthStuds = useMemo(() => {
    const coords: Array<[number, number]> = [];
    for (let x = -2; x <= 2; x++) {
      for (let z = -1.5; z <= 1.5; z += 1) {
        coords.push([x * 0.72, z * 0.72]);
      }
    }
    return coords;
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      progressRef.current = 1;
      settledFired.current = true;
      onSettled();
      return;
    }
    if (playKey === -1) {
      // Already played once this session: start settled
      progressRef.current = 1;
      settledFired.current = true;
      onSettled();
      return;
    }
    progressRef.current = 0;
    settledFired.current = false;
  }, [playKey, reducedMotion, onSettled]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (!reducedMotion && progressRef.current < 1) {
      progressRef.current = Math.min(1, progressRef.current + dt / 2.6);
      if (progressRef.current >= 1 && !settledFired.current) {
        settledFired.current = true;
        onSettled();
      }
    }

    // Restrained pointer parallax only once settled & motion allowed
    if (rootRef.current) {
      const targetRotY = reducedMotion ? -0.48 : -0.48 + pointer.x * 0.07;
      const targetRotX = reducedMotion ? 0.16 : 0.16 - pointer.y * 0.04;
      rootRef.current.rotation.y = THREE.MathUtils.lerp(rootRef.current.rotation.y, targetRotY, 0.06);
      rootRef.current.rotation.x = THREE.MathUtils.lerp(rootRef.current.rotation.x, targetRotX, 0.06);
    }

    // Subtle mechanical settle on gear ring (stops cleanly after assembly completes)
    if (gearRef.current && !reducedMotion && progressRef.current < 1) {
      gearRef.current.rotation.z = (1 - easeOutExpo(progressRef.current)) * Math.PI * 0.75;
    }
    if (probeRef.current) {
      const local = reducedMotion ? 1 : easeOutExpo(THREE.MathUtils.clamp((progressRef.current - 0.52) / 0.45, 0, 1));
      probeRef.current.position.y = 1.66 + (1 - local) * 2.2;
    }
  });

  return (
    <group ref={rootRef} position={[0, -0.95, 0]} rotation={[0.16, -0.48, 0]}>
      {/* Base drafting plinth */}
      <mesh position={[0, -0.02, 0]} receiveShadow castShadow>
        <boxGeometry args={[4.4, 0.24, 3.2]} />
        <meshStandardMaterial color="#E5E8EE" roughness={0.62} metalness={0.04} />
      </mesh>
      <mesh position={[0, -0.18, 0]} receiveShadow>
        <boxGeometry args={[4.52, 0.1, 3.32]} />
        <meshStandardMaterial color="#151922" roughness={0.5} metalness={0.18} />
      </mesh>
      {plinthStuds.map(([sx, sz], i) => (
        <mesh key={i} position={[sx, 0.115, sz]} receiveShadow>
          <cylinderGeometry args={[0.105, 0.11, 0.04, 14]} />
          <meshStandardMaterial color="#DCE1EA" roughness={0.55} />
        </mesh>
      ))}

      {/* Interlocking modular blocks */}
      {ASSEMBLY_PARTS.map((part) => (
        <ModularBlock
          key={part.id}
          part={part}
          progressRef={progressRef}
          reducedMotion={reducedMotion}
        />
      ))}

      {/* Machined steel axle + precision gear on front of red tower */}
      <group ref={gearRef} position={[1.05, 0.88, 0.69]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.42, 0.42, 0.14, 24]} />
          <meshStandardMaterial color="#F4F5F7" roughness={0.32} metalness={0.2} />
        </mesh>
        {[0, 1, 2, 3, 4, 5, 6, 7].map((idx) => {
          const angle = (idx / 8) * Math.PI * 2;
          return (
            <mesh
              key={idx}
              position={[Math.cos(angle) * 0.44, Math.sin(angle) * 0.44, 0]}
              rotation={[0, 0, angle]}
            >
              <boxGeometry args={[0.16, 0.12, 0.13]} />
              <meshStandardMaterial color="#151922" roughness={0.4} metalness={0.35} />
            </mesh>
          );
        })}
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.06]}>
          <cylinderGeometry args={[0.16, 0.16, 0.1, 20]} />
          <meshStandardMaterial color="#FFC300" roughness={0.25} metalness={0.55} />
        </mesh>
      </group>

      {/* Suspended robotic sensor probe */}
      <group ref={probeRef} position={[-0.65, 1.66, 0.12]}>
        <mesh position={[0, 0.1, 0]} castShadow>
          <cylinderGeometry args={[0.08, 0.08, 0.56, 16]} />
          <meshStandardMaterial color="#374151" roughness={0.25} metalness={0.8} />
        </mesh>
        <mesh position={[0, -0.22, 0]} castShadow>
          <cylinderGeometry args={[0.24, 0.18, 0.22, 20]} />
          <meshStandardMaterial color="#151922" roughness={0.35} metalness={0.4} />
        </mesh>
        <mesh position={[0, -0.34, 0]}>
          <cylinderGeometry args={[0.12, 0.12, 0.04, 16]} />
          <meshStandardMaterial color="#1D4ED8" roughness={0.2} metalness={0.3} />
        </mesh>
      </group>
    </group>
  );
}

class SceneErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function detectWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      canvas.getContext("webgl2") || canvas.getContext("webgl")
    );
  } catch {
    return false;
  }
}

const emptySubscribe = () => () => {};

function getInitialReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getInitialPlayKey(): number {
  if (typeof window === "undefined") return 0;
  try {
    return sessionStorage.getItem("mgl27_hero_assembled") === "1" ? -1 : 0;
  } catch {
    return 0;
  }
}

export function HeroScene3D() {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [webglOk, setWebglOk] = useState<boolean>(() =>
    typeof document !== "undefined" ? detectWebGL() : true
  );
  const [reducedMotion, setReducedMotion] = useState<boolean>(getInitialReducedMotion);
  const [playKey, setPlayKey] = useState<number>(getInitialPlayKey);
  const [settled, setSettled] = useState<boolean>(() => getInitialPlayKey() === -1);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const listener = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener?.("change", listener);
    return () => mq.removeEventListener?.("change", listener);
  }, []);

  const handleSettled = React.useCallback(() => {
    setSettled(true);
    try {
      sessionStorage.setItem("mgl27_hero_assembled", "1");
    } catch {
      // ignore
    }
  }, []);

  const handleReplay = () => {
    setSettled(false);
    setPlayKey((k) => (k < 0 ? 1 : k + 1));
  };

  if (!mounted || !webglOk) {
    return <HeroFallbackArt />;
  }

  return (
    <div className="relative w-full h-full min-h-[300px] sm:min-h-[380px] lg:min-h-[460px]">
      <SceneErrorBoundary fallback={<HeroFallbackArt />}>
        <Canvas
          shadows="percentage"
          dpr={[1, 1.75]}
          camera={{ position: [3.2, 3.0, 6.2], fov: 34 }}
          gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener("webglcontextlost", (e) => {
              e.preventDefault();
              setWebglOk(false);
            });
          }}
          aria-label="Interactive 3D modular engineering assembly representing MEGALEIO 2027"
          role="img"
        >
          {/* Procedural studio lighting — zero external CDN fetches */}
          <ambientLight intensity={0.48} />
          <directionalLight
            position={[5, 8, 5]}
            intensity={1.55}
            castShadow
            shadow-mapSize={[1024, 1024]}
            shadow-camera-near={1}
            shadow-camera-far={20}
            shadow-camera-left={-4.5}
            shadow-camera-right={4.5}
            shadow-camera-top={4.5}
            shadow-camera-bottom={-4.5}
          />
          <directionalLight position={[-5, 4, -3]} intensity={0.55} color="#DBEAFE" />

          <Environment resolution={128} frames={1}>
            <Lightformer intensity={1.8} position={[0, 6, 4]} scale={[10, 6, 1]} color="#FFFFFF" />
            <Lightformer intensity={0.9} position={[-6, 3, -2]} scale={[6, 4, 1]} color="#E0E7FF" />
            <Lightformer intensity={0.6} position={[6, 2, -4]} scale={[6, 4, 1]} color="#FEF3C7" />
          </Environment>

          <EngineeringAssembly
            playKey={playKey}
            reducedMotion={reducedMotion}
            onSettled={handleSettled}
          />

          <ContactShadows
            position={[0, -1.16, 0]}
            opacity={0.28}
            scale={9}
            blur={2.2}
            far={4}
            color="#151922"
          />
        </Canvas>
      </SceneErrorBoundary>

      {!reducedMotion && settled && (
        <button
          type="button"
          onClick={handleReplay}
          className="absolute bottom-2 right-2 inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold bg-surface/90 text-charcoal border border-charcoal/40 rounded-[3px] hover:bg-surface cursor-pointer transition-colors"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          Replay assembly
        </button>
      )}
    </div>
  );
}
