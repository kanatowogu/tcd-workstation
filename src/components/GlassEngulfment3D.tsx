import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export type GlassEngulfmentVariant = 'rot' | 'bloom' | 'mixed';

export interface GlassEngulfment3DProps {
  active: boolean;
  reducedMotion?: boolean;
  variant?: GlassEngulfmentVariant;
  onComplete?: () => void;
}

interface VariantPalette {
  flesh: string;
  fleshAlt: string;
  sucker: string;
  membrane: string;
  vein: string;
  specular: string;
  emissive: string;
  ambient: string;
  rim: string;
}

const PALETTES: Record<GlassEngulfmentVariant, VariantPalette> = {
  rot: {
    flesh: '#35191d',
    fleshAlt: '#271a1c',
    sucker: '#240f13',
    membrane: '#1e0c0f',
    vein: '#5e2126',
    specular: '#8f6b64',
    emissive: '#180608',
    ambient: '#2a181c',
    rim: '#8d564e',
  },
  bloom: {
    flesh: '#655153',
    fleshAlt: '#483b4a',
    sucker: '#3c2b35',
    membrane: '#291e2d',
    vein: '#866374',
    specular: '#bfa9a0',
    emissive: '#19101c',
    ambient: '#322835',
    rim: '#b0919c',
  },
  mixed: {
    flesh: '#362124',
    fleshAlt: '#4a3d3f',
    sucker: '#28161a',
    membrane: '#1b1115',
    vein: '#5d2b30',
    specular: '#9c7f78',
    emissive: '#150a0d',
    ambient: '#281c20',
    rim: '#946d68',
  },
};

function createSlimeTexture(variant: GlassEngulfmentVariant): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const pal = PALETTES[variant];
    ctx.fillStyle = pal.flesh;
    ctx.fillRect(0, 0, 256, 256);

    // Organic mottled pores & wet streaks (wrapped at tile borders for seamless UVs)
    for (let i = 0; i < 120; i++) {
      const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
      const y = (Math.sin(i * 78.233) * 43758.5453) % 1;
      const px = Math.abs(x) * 256;
      const py = Math.abs(y) * 256;
      const r = 6 + (i % 16);
      for (const ox of [-256, 0, 256]) {
        for (const oy of [-256, 0, 256]) {
          const cx = px + ox;
          const cy = py + oy;
          if (cx + r < 0 || cx - r > 256 || cy + r < 0 || cy - r > 256) continue;
          const grad = ctx.createRadialGradient(cx, cy, 1, cx, cy, r);
          grad.addColorStop(0, i % 3 === 0 ? 'rgba(18, 8, 9, 0.48)' : 'rgba(210, 168, 150, 0.16)');
          grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Fine branching capillary lines
    ctx.strokeStyle = pal.vein;
    ctx.lineWidth = 1.4;
    ctx.globalAlpha = 0.48;
    for (let v = 0; v < 20; v++) {
      ctx.beginPath();
      let vx = (v * 37) % 256;
      let vy = (v * 73) % 256;
      ctx.moveTo(vx, vy);
      for (let s = 0; s < 6; s++) {
        vx += Math.sin(v + s * 1.3) * 22;
        vy += Math.cos(v * 0.7 + s * 1.1) * 20;
        ctx.lineTo(vx, vy);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.25, 1.0);
  tex.needsUpdate = true;
  return tex;
}

function createVeinWebTexture(variant: GlassEngulfmentVariant): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const pal = PALETTES[variant];
    ctx.clearRect(0, 0, 512, 512);
    const radial = ctx.createRadialGradient(256, 256, 70, 256, 256, 270);
    radial.addColorStop(0, 'rgba(6, 4, 5, 0)');
    radial.addColorStop(0.55, 'rgba(28, 12, 14, 0.42)');
    radial.addColorStop(0.82, 'rgba(18, 7, 9, 0.86)');
    radial.addColorStop(1, 'rgba(5, 3, 4, 0.98)');
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, 512, 512);

    // Creeping radial vein-webs pressing inward from all edges
    for (let i = 0; i < 42; i++) {
      const angle = (i / 42) * Math.PI * 2;
      const startX = 256 + Math.cos(angle) * 270;
      const startY = 256 + Math.sin(angle) * 270;
      ctx.strokeStyle = i % 2 === 0 ? pal.vein : pal.fleshAlt;
      ctx.lineWidth = 2.6 - (i % 3) * 0.5;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      let cx = startX;
      let cy = startY;
      for (let step = 1; step <= 8; step++) {
        const inward = 270 - step * 28;
        const wobble = Math.sin(i * 1.9 + step * 1.1) * 0.14;
        cx = 256 + Math.cos(angle + wobble) * inward;
        cy = 256 + Math.sin(angle + wobble) * inward;
        ctx.lineTo(cx, cy);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

interface TentacleSpec {
  id: number;
  startPos: THREE.Vector3;
  targetPos: THREE.Vector3;
  angle: number;
  delay: number;
  speed: number;
  thickness: number;
  wobblePhase: number;
  useAltColor: boolean;
  geometry: THREE.BufferGeometry;
  suckers: Array<{ pos: THREE.Vector3; scale: number }>;
}

function buildTaperedTentacleGeometry(length: number, baseRadius: number, seed: number): {
  geometry: THREE.BufferGeometry;
  suckers: Array<{ pos: THREE.Vector3; scale: number }>;
} {
  const pts: THREE.Vector3[] = [];
  const segs = 14;
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const x = u * length;
    const curl = Math.pow(u, 2.2) * 0.11 * Math.sin(seed * 1.7);
    const y = Math.sin(u * Math.PI * 1.45 + seed) * 0.12 * (0.35 + u * 0.85) + curl;
    // Curve gently forward to press flat against the glass plane (z = 0 in local space)
    const z = -Math.pow(1 - u, 1.9) * 0.13;
    pts.push(new THREE.Vector3(x, y, z));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const tubularSegments = 28;
  const radialSegments = 12;
  const geo = new THREE.TubeGeometry(curve, tubularSegments, baseRadius, radialSegments, false);

  // Taper vertices smoothly from muscular root to closed pointed tip, with subtle muscle ribs
  const posAttr = geo.attributes.position;
  const uvAttr = geo.attributes.uv;
  const center = new THREE.Vector3();
  const v = new THREE.Vector3();
  const ringSize = radialSegments + 1;
  for (let i = 0; i <= tubularSegments; i++) {
    const u = i / tubularSegments;
    curve.getPointAt(u, center);
    const rootFlare = 1 + 0.22 * Math.pow(1 - u, 3.5);
    const bodyTaper = Math.pow(1 - u * 0.82, 0.92);
    const tipClose = 1 - THREE.MathUtils.smoothstep(u, 0.82, 1.0);
    const rib = 0.92 + 0.12 * Math.pow(0.5 + 0.5 * Math.cos(u * Math.PI * 2 * 9), 2);
    const taper = i === tubularSegments ? 0.001 : Math.max(0.001, rootFlare * bodyTaper * tipClose * rib);
    for (let j = 0; j < ringSize; j++) {
      const idx = i * ringSize + j;
      v.fromBufferAttribute(posAttr, idx);
      v.sub(center);
      v.multiplyScalar(taper);
      // Flatten the glass-facing (+Z) belly so it looks squished against the screen pane
      if (v.z > 0) {
        v.z *= 0.30;
      } else {
        v.z *= 0.68;
      }
      v.add(center);
      posAttr.setXYZ(idx, v.x, v.y, v.z);
      uvAttr.setXY(idx, u, j / radialSegments);
    }
  }
  posAttr.needsUpdate = true;
  uvAttr.needsUpdate = true;
  geo.computeVertexNormals();
  // Weld UV seam normals for smooth wet specular highlights
  const normAttr = geo.attributes.normal;
  for (let i = 0; i <= tubularSegments; i++) {
    const first = i * ringSize;
    const last = first + radialSegments;
    v.set(
      normAttr.getX(first) + normAttr.getX(last),
      normAttr.getY(first) + normAttr.getY(last),
      normAttr.getZ(first) + normAttr.getZ(last)
    ).normalize();
    normAttr.setXYZ(first, v.x, v.y, v.z);
    normAttr.setXYZ(last, v.x, v.y, v.z);
  }
  normAttr.needsUpdate = true;

  // Subtle recessed organic dermal dimples tucked cleanly along the mid-belly (zero protruding red rings)
  const suckers: Array<{ pos: THREE.Vector3; scale: number }> = [];
  for (let k = 2; k <= 6; k++) {
    const u = 0.16 + (k - 2) * 0.11;
    const pt = curve.getPointAt(u);
    const bodyTaper = Math.pow(1 - u * 0.82, 0.92);
    const side = k % 2 === 0 ? 1 : -1;
    suckers.push({
      pos: new THREE.Vector3(
        pt.x,
        pt.y + side * baseRadius * bodyTaper * 0.24,
        pt.z + baseRadius * bodyTaper * 0.27
      ),
      scale: Math.max(0.009, baseRadius * bodyTaper * 0.30),
    });
  }

  return { geometry: geo, suckers };
}

interface EngulfmentSceneProps {
  variant: GlassEngulfmentVariant;
  blackoutRef: React.RefObject<HTMLDivElement | null>;
  condensationRef: React.RefObject<HTMLDivElement | null>;
  onDone: () => void;
}

const EngulfmentScene: React.FC<EngulfmentSceneProps> = ({
  variant,
  blackoutRef,
  condensationRef,
  onDone,
}) => {
  const palette = PALETTES[variant];
  const progressRef = useRef(0);
  const doneRef = useRef(false);
  const tentacleGroupRefs = useRef<Array<THREE.Group | null>>([]);
  const membraneRef = useRef<THREE.Mesh>(null);
  const haloRef = useRef<THREE.Mesh>(null);

  const { slimeTex, veinTex, tentacles, suckerRimGeo, suckerCoreGeo, suckerHaloGeo } = useMemo(() => {
    const sTex = createSlimeTexture(variant);
    const vTex = createVeinWebTexture(variant);
    // Subtle recessed organic dermal pad (low-profile squashed dome + soft contact ring)
    const rimGeo = new THREE.SphereGeometry(0.72, 10, 7);
    const coreGeo = new THREE.CircleGeometry(0.46, 12);
    const haloGeo = new THREE.RingGeometry(0.68, 1.08, 14);

    const list: TentacleSpec[] = [];
    const count = 12;
    // Glass plane at z = 1.15; camera at z = 2.2, fov 42 -> visible half-height ~0.40, half-width ~0.72
    // Keep ALL roots permanently anchored OFF-SCREEN (|x| >= 1.15 or |y| >= 0.78) so zero cut roots ever appear!
    for (let i = 0; i < count; i++) {
      const edge = i % 4;
      const slot = Math.floor(i / 4); // 0, 1, 2 per edge -> cleanly spaced, non-overlapping sectors
      const spread = (slot - 1) * 0.68; // -0.68, 0, +0.68
      const zLayer = 1.07 + slot * 0.022;
      let sx = 0;
      let sy = 0;
      let tx = 0;
      let ty = 0;
      if (edge === 0) {
        // Left off-screen anchor reaching inward
        sx = -1.62;
        sy = spread * 0.46;
        tx = -1.16;
        ty = spread * 0.36;
      } else if (edge === 1) {
        // Right off-screen anchor reaching inward
        sx = 1.62;
        sy = spread * 0.46;
        tx = 1.16;
        ty = spread * 0.36;
      } else if (edge === 2) {
        // Top off-screen anchor reaching downward
        sx = spread * 0.78;
        sy = 1.12;
        tx = spread * 0.68;
        ty = 0.78;
      } else {
        // Bottom off-screen anchor reaching upward
        sx = spread * 0.78;
        sy = -1.12;
        tx = spread * 0.68;
        ty = -0.78;
      }

      const startPos = new THREE.Vector3(sx, sy, zLayer);
      const targetPos = new THREE.Vector3(tx, ty, zLayer + 0.03);
      // Aim gently inward toward its own sector so tentacles never cross or clip each other
      const aimX = edge < 2 ? 0 : spread * 0.42;
      const aimY = edge < 2 ? spread * 0.24 : 0;
      const angle = Math.atan2(aimY - sy, aimX - sx);
      const length = edge < 2 ? 1.38 + (slot % 2) * 0.12 : 1.02 + (slot % 2) * 0.10;
      const thickness = 0.062 + (slot % 2) * 0.012;
      const built = buildTaperedTentacleGeometry(length, thickness, i * 1.63);

      list.push({
        id: i,
        startPos,
        targetPos,
        angle,
        delay: (i % 5) * 0.065,
        speed: 0.92 + (i % 3) * 0.12,
        thickness,
        wobblePhase: i * 1.9,
        useAltColor: i % 2 === 1,
        geometry: built.geometry,
        suckers: built.suckers,
      });
    }
    return {
      slimeTex: sTex,
      veinTex: vTex,
      tentacles: list,
      suckerRimGeo: rimGeo,
      suckerCoreGeo: coreGeo,
      suckerHaloGeo: haloGeo,
    };
  }, [variant]);

  useEffect(() => {
    return () => {
      slimeTex.dispose();
      veinTex.dispose();
      suckerRimGeo.dispose();
      suckerCoreGeo.dispose();
      suckerHaloGeo.dispose();
      tentacles.forEach((t) => t.geometry.dispose());
    };
  }, [slimeTex, veinTex, suckerRimGeo, suckerCoreGeo, suckerHaloGeo, tentacles]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    progressRef.current += dt;
    const elapsed = progressRef.current;
    const sealDuration = 2.35;
    const holdDuration = 0.5;
    const t = Math.min(1, elapsed / sealDuration);

    // Smooth ease-in-out surge
    const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

    for (let i = 0; i < tentacles.length; i++) {
      const grp = tentacleGroupRefs.current[i];
      if (!grp) continue;
      const spec = tentacles[i];
      const localT = Math.max(0, Math.min(1, (t - spec.delay) * spec.speed * 1.25));
      const localEase = 1 - Math.pow(1 - localT, 2.4);

      const x = THREE.MathUtils.lerp(spec.startPos.x, spec.targetPos.x, localEase);
      const y = THREE.MathUtils.lerp(spec.startPos.y, spec.targetPos.y, localEase);
      // Keep each tentacle in its own non-overlapping Z plane right behind the glass
      const z = Math.min(1.15, THREE.MathUtils.lerp(spec.startPos.z, spec.targetPos.z, localEase));
      grp.position.set(x, y, z);

      const wriggle = Math.sin(elapsed * 2.8 + spec.wobblePhase) * 0.036 * (1 - localEase * 0.5);
      grp.rotation.set(0, 0, spec.angle + wriggle);

      // Smooth organic extension from anchored off-screen root
      const squishZ = THREE.MathUtils.lerp(0.85, 0.42, localEase);
      const spreadY = THREE.MathUtils.lerp(0.92, 1.12, localEase);
      grp.scale.set(0.62 + localEase * 0.56, spreadY, squishZ);
    }

    if (membraneRef.current) {
      const mat = membraneRef.current.material as THREE.MeshPhysicalMaterial;
      mat.opacity = Math.min(0.96, ease * 1.12);
      const mScale = THREE.MathUtils.lerp(1.48, 0.86, ease);
      membraneRef.current.scale.set(mScale * 1.75, mScale, 1);
      membraneRef.current.rotation.z = Math.sin(elapsed * 0.7) * 0.04;
    }

    if (haloRef.current) {
      const mat = haloRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.min(0.88, Math.pow(ease, 1.35) * 0.92);
    }

    if (condensationRef.current) {
      condensationRef.current.style.opacity = `${Math.min(1, ease * 1.15).toFixed(3)}`;
    }

    if (blackoutRef.current) {
      // Seamless seal into total darkness in the final 0.45s
      const blackAlpha = t < 0.78 ? 0 : Math.min(1, (t - 0.78) / 0.22);
      blackoutRef.current.style.opacity = `${blackAlpha.toFixed(3)}`;
    }

    // Subtle specular light drift across the wet glass
    state.scene.rotation.z = Math.sin(elapsed * 1.1) * 0.006;

    if (elapsed >= sealDuration + holdDuration && !doneRef.current) {
      doneRef.current = true;
      onDone();
    }
  });

  return (
    <>
      <ambientLight intensity={0.62} color={palette.ambient} />
      <directionalLight position={[0.9, 1.1, 2.8]} intensity={1.45} color={palette.specular} />
      <directionalLight position={[-1.2, -0.8, 2.5]} intensity={1.05} color={palette.rim} />
      <pointLight position={[0, 0.2, 2.0]} intensity={0.85} distance={4.5} color="#d8b8a8" />

      {/* Dark wet contact-shadow halo right behind the glass */}
      <mesh ref={haloRef} position={[0, 0, 1.11]}>
        <planeGeometry args={[2.4, 1.4]} />
        <meshBasicMaterial color="#050304" transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Creeping translucent vein-web membrane pressed to glass */}
      <mesh ref={membraneRef} position={[0, 0, 1.14]}>
        <planeGeometry args={[1.4, 1.4]} />
        <meshPhysicalMaterial
          map={veinTex}
          color={palette.membrane}
          roughness={0.14}
          metalness={0.08}
          clearcoat={1}
          clearcoatRoughness={0.08}
          transparent
          opacity={0}
          depthWrite={false}
        />
      </mesh>

      {/* 20 procedural wet tentacles + flattened suction pads */}
      {tentacles.map((spec, idx) => (
        <group
          key={spec.id}
          ref={(el) => {
            tentacleGroupRefs.current[idx] = el;
          }}
          position={[spec.startPos.x, spec.startPos.y, 1.09]}
          rotation={[0, 0, spec.angle]}
        >
          <mesh geometry={spec.geometry}>
            <meshPhysicalMaterial
              map={slimeTex}
              color={spec.useAltColor ? palette.fleshAlt : palette.flesh}
              emissive={palette.emissive}
              emissiveIntensity={0.32}
              roughness={0.62}
              metalness={0.02}
              clearcoat={0.16}
              clearcoatRoughness={0.58}
              sheen={0.48}
              sheenRoughness={0.75}
              sheenColor={palette.rim}
            />
          </mesh>
          {spec.suckers.map((sucker, sIdx) => (
            <group
              key={sIdx}
              position={[sucker.pos.x, sucker.pos.y, sucker.pos.z]}
              scale={[sucker.scale, sucker.scale, sucker.scale * 0.28]}
            >
              {/* Soft dark contact shadow halo */}
              <mesh geometry={suckerHaloGeo} position={[0, 0, -0.02]}>
                <meshBasicMaterial color="#100608" transparent opacity={0.36} depthWrite={false} />
              </mesh>
              {/* Muted matte organic dermal pad */}
              <mesh geometry={suckerRimGeo} position={[0, 0, 0.04]}>
                <meshStandardMaterial
                  color={palette.sucker}
                  emissive={palette.emissive}
                  emissiveIntensity={0.18}
                  roughness={0.72}
                  metalness={0.02}
                />
              </mesh>
              {/* Subtle recessed inner dimple */}
              <mesh geometry={suckerCoreGeo} position={[0, 0, 0.16]}>
                <meshStandardMaterial
                  color={palette.membrane}
                  roughness={0.54}
                  metalness={0.02}
                />
              </mesh>
            </group>
          ))}
        </group>
      ))}
    </>
  );
};

export const GlassEngulfment3D: React.FC<GlassEngulfment3DProps> = ({
  active,
  reducedMotion = false,
  variant = 'mixed',
  onComplete,
}) => {
  const blackoutRef = useRef<HTMLDivElement | null>(null);
  const condensationRef = useRef<HTMLDivElement | null>(null);
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (!active) {
      completedRef.current = false;
      return;
    }
    completedRef.current = false;

    if (reducedMotion) {
      const timer = window.setTimeout(() => {
        if (!completedRef.current) {
          completedRef.current = true;
          onCompleteRef.current?.();
        }
      }, 1250);
      return () => window.clearTimeout(timer);
    }

    // Safety fallback timer in case WebGL context is throttled
    const safety = window.setTimeout(() => {
      if (!completedRef.current) {
        completedRef.current = true;
        onCompleteRef.current?.();
      }
    }, 3400);
    return () => window.clearTimeout(safety);
  }, [active, reducedMotion]);

  if (!active) return null;

  if (reducedMotion) {
    return (
      <div
        data-testid="glass-engulfment-overlay"
        data-reduced-motion="true"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 9800,
          pointerEvents: 'auto',
          background: '#050608',
          animation: 'tcd-glass-fade-rm 1.0s ease-in-out forwards',
        }}
      >
        <style>{`
          @keyframes tcd-glass-fade-rm {
            0% { opacity: 0; }
            100% { opacity: 1; }
          }
        `}</style>
      </div>
    );
  }

  return (
    <div
      data-testid="glass-engulfment-overlay"
      data-variant={variant}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9800,
        pointerEvents: 'auto',
        overflow: 'hidden',
      }}
    >
      {/* Subtle wet glass condensation & specular vignette */}
      <div
        ref={condensationRef}
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 0,
          pointerEvents: 'none',
          background:
            'radial-gradient(ellipse at center, rgba(16,8,9,0.06) 24%, rgba(28,11,13,0.48) 68%, rgba(4,3,4,0.92) 100%)',
          boxShadow: 'inset 0 0 90px rgba(0, 0, 0, 0.85)',
        }}
      />

      <Canvas
        gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 2.2], fov: 42, near: 0.05, far: 12 }}
        style={{ width: '100%', height: '100%', display: 'block' }}
      >
        <EngulfmentScene
          variant={variant}
          blackoutRef={blackoutRef}
          condensationRef={condensationRef}
          onDone={() => {
            if (!completedRef.current) {
              completedRef.current = true;
              onCompleteRef.current?.();
            }
          }}
        />
      </Canvas>

      {/* Final black seal layer */}
      <div
        ref={blackoutRef}
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background: '#040406',
          opacity: 0,
          pointerEvents: 'none',
        }}
      />
    </div>
  );
};
