import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Language } from '../types';
import { soundEngine } from '../utils/soundEngine';
import { GlassEngulfment3D } from './GlassEngulfment3D';
import './startupDiorama.css';

export interface StartupDiorama3DProps {
  lang: Language;
  reducedMotion: boolean;
  interactivePreview?: boolean;
  onToggleLang: () => void;
  onToggleReducedMotion: () => void;
  onComplete: () => void;
}

type DioramaPhase = 'warning' | 'awakening' | 'exited';

/**
 * Builds a smoothly tapered, organically ribbed closed-tip tube along a 3D spline.
 * Prevents abrupt cut-off ends and UV seams.
 */
function createTaperedTendrilGeometry(
  curve: THREE.CatmullRomCurve3,
  tubularSegments: number,
  radialSegments: number,
  baseRadius: number,
  tipRadius: number,
  ribFrequency: number
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const ringCount = tubularSegments + 1;
  const cols = radialSegments + 1;

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const pt = new THREE.Vector3();
  const n = new THREE.Vector3();
  const v = new THREE.Vector3();

  for (let i = 0; i < ringCount; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, pt);
    const N = frames.normals[i];
    const B = frames.binormals[i];

    // Smooth power taper with rounded dome closure at the very tip (t -> 1)
    const taper = Math.pow(1 - t, 1.32);
    const tipClose = t > 0.94 ? Math.cos(((t - 0.94) / 0.06) * (Math.PI * 0.5)) : 1;
    const rib = 1 + Math.sin(t * Math.PI * ribFrequency) * 0.075 * (1 - t * 0.6);
    const radius = Math.max(0.002, (tipRadius + (baseRadius - tipRadius) * taper) * rib * tipClose);

    for (let j = 0; j < cols; j++) {
      const u = j / radialSegments;
      const theta = u * Math.PI * 2;
      const cos = Math.cos(theta);
      const sin = Math.sin(theta);

      n.set(
        cos * N.x + sin * B.x,
        cos * N.y + sin * B.y,
        cos * N.z + sin * B.z
      ).normalize();

      v.copy(pt).addScaledVector(n, radius);
      positions.push(v.x, v.y, v.z);
      normals.push(n.x, n.y, n.z);
      uvs.push(u, t * 4);
    }
  }

  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = (i + 1) * cols + (j + 1);
      const d = i * cols + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createEyeballTexture(warmVariant: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const scleraGrad = ctx.createRadialGradient(128, 128, 16, 128, 128, 128);
    scleraGrad.addColorStop(0, '#dcd2c4');
    scleraGrad.addColorStop(0.62, '#bba89a');
    scleraGrad.addColorStop(1, '#5d3230');
    ctx.fillStyle = scleraGrad;
    ctx.fillRect(0, 0, 256, 256);

    for (let layer = 0; layer < 2; layer++) {
      ctx.strokeStyle = layer === 0 ? 'rgba(122, 32, 32, 0.52)' : 'rgba(156, 48, 44, 0.32)';
      ctx.lineWidth = layer === 0 ? 1.6 : 0.9;
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2 + layer * 0.22;
        ctx.beginPath();
        ctx.moveTo(128 + Math.cos(a) * 124, 128 + Math.sin(a) * 124);
        ctx.quadraticCurveTo(
          128 + Math.cos(a + 0.14) * 84,
          128 + Math.sin(a + 0.14) * 84,
          128 + Math.cos(a - 0.06) * 54,
          128 + Math.sin(a - 0.06) * 54
        );
        ctx.stroke();
      }
    }

    const irisGrad = ctx.createRadialGradient(128, 128, 14, 128, 128, 46);
    irisGrad.addColorStop(0, '#100a09');
    irisGrad.addColorStop(0.45, warmVariant ? '#694832' : '#3d4c42');
    irisGrad.addColorStop(0.85, warmVariant ? '#2e1b12' : '#1b241f');
    irisGrad.addColorStop(1, '#0d0909');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.arc(128, 128, 46, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#050405';
    ctx.beginPath();
    ctx.arc(128, 128, 20, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(244, 234, 224, 0.62)';
    ctx.beginPath();
    ctx.arc(115, 113, 6.5, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createOrganicTendrilTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#332226';
    ctx.fillRect(0, 0, 256, 256);

    // Subtle longitudinal fibrous striations
    for (let i = 0; i < 64; i++) {
      const x = (i * 13) % 256;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(18, 11, 14, 0.28)' : 'rgba(116, 76, 78, 0.14)';
      ctx.fillRect(x, 0, 2 + (i % 3), 256);
    }

    // Soft organic mottling / subsurface pores
    for (let i = 0; i < 90; i++) {
      const x = (i * 53) % 256;
      const y = (i * 79) % 256;
      const r = 4 + (i % 9);
      const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, i % 3 === 0 ? 'rgba(128, 66, 68, 0.20)' : 'rgba(14, 9, 12, 0.30)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2);
  tex.needsUpdate = true;
  return tex;
}

function createArchivalRibTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#3d3734';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 80; i++) {
      const y = (i * 19) % 256;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(18, 14, 14, 0.34)' : 'rgba(128, 118, 108, 0.14)';
      ctx.fillRect(0, y, 256, 2 + (i % 3));
    }
    for (let i = 0; i < 45; i++) {
      const x = (i * 47) % 256;
      const y = (i * 71) % 256;
      ctx.fillStyle = 'rgba(14, 10, 11, 0.38)';
      ctx.beginPath();
      ctx.arc(x, y, 2 + (i % 4), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 3);
  tex.needsUpdate = true;
  return tex;
}

interface ChamberSceneProps {
  frozen: boolean;
  awakening: boolean;
  interactive: boolean;
  reducedMotion: boolean;
  pointerRef: React.RefObject<{ x: number; y: number }>;
}

const ChamberScene: React.FC<ChamberSceneProps> = ({
  frozen,
  awakening,
  interactive,
  reducedMotion,
  pointerRef,
}) => {
  const tendrilRefs = useRef<Array<THREE.Group | null>>([]);
  const eyeRefs = useRef<Array<THREE.Mesh | null>>([]);
  const chamberRef = useRef<THREE.Group>(null);
  const timeRef = useRef(0);

  const { boneTex, tendrilTex, eyeTexA, eyeTexB, ribGeos, tendrilSpecs, eyeSpecs } = useMemo(() => {
    const bTex = createArchivalRibTexture();
    const tTex = createOrganicTendrilTexture();
    const eA = createEyeballTexture(false);
    const eB = createEyeballTexture(true);

    // Sculpted structural ribs framing left & right perimeter, deeply anchored off-screen
    const ribs: Array<{ geo: THREE.BufferGeometry }> = [];
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const y = -1.45 + i * 0.96;
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 4.2, y - 0.25, -2.0),
          new THREE.Vector3(side * 2.85, y + 0.04, -0.75),
          new THREE.Vector3(side * 2.38, y + 0.12, 0.15),
          new THREE.Vector3(side * 3.15, y - 0.12, 1.05),
        ]);
        ribs.push({
          geo: createTaperedTendrilGeometry(curve, 24, 12, 0.145, 0.095, 6),
        });
      }
    }

    // 6 sculpted, smoothly tapered tendrils emerging from outer perimeter alcoves (zero clipping with center title)
    const tDefs: Array<{
      points: [number, number, number][];
      baseR: number;
      tipR: number;
      phase: number;
      hue: string;
      anchor: [number, number, number];
    }> = [
      // Left lower sweep
      {
        anchor: [-3.35, -1.65, -0.45],
        points: [
          [0, 0, 0],
          [0.58, 0.26, 0.35],
          [1.08, 0.42, 0.52],
          [1.38, 0.28, 0.42],
        ],
        baseR: 0.125,
        tipR: 0.018,
        phase: 0.3,
        hue: '#462122',
      },
      // Left mid curl
      {
        anchor: [-3.45, 0.08, -0.35],
        points: [
          [0, 0, 0],
          [0.52, -0.08, 0.32],
          [0.98, 0.16, 0.48],
          [1.24, 0.32, 0.34],
        ],
        baseR: 0.11,
        tipR: 0.016,
        phase: 1.8,
        hue: '#3b2426',
      },
      // Left upper drape
      {
        anchor: [-3.05, 1.72, -0.4],
        points: [
          [0, 0, 0],
          [0.48, -0.32, 0.28],
          [0.92, -0.52, 0.46],
          [1.22, -0.38, 0.38],
        ],
        baseR: 0.115,
        tipR: 0.016,
        phase: 3.1,
        hue: '#4b2324',
      },
      // Right lower sweep
      {
        anchor: [3.35, -1.6, -0.45],
        points: [
          [0, 0, 0],
          [-0.58, 0.24, 0.34],
          [-1.06, 0.44, 0.52],
          [-1.36, 0.26, 0.4],
        ],
        baseR: 0.125,
        tipR: 0.018,
        phase: 4.2,
        hue: '#452021',
      },
      // Right mid curl
      {
        anchor: [3.45, 0.14, -0.35],
        points: [
          [0, 0, 0],
          [-0.54, 0.1, 0.3],
          [-0.98, -0.14, 0.48],
          [-1.24, -0.28, 0.34],
        ],
        baseR: 0.11,
        tipR: 0.016,
        phase: 5.4,
        hue: '#3a2325',
      },
      // Right upper drape
      {
        anchor: [3.05, 1.72, -0.4],
        points: [
          [0, 0, 0],
          [-0.48, -0.3, 0.28],
          [-0.92, -0.5, 0.46],
          [-1.2, -0.36, 0.38],
        ],
        baseR: 0.115,
        tipR: 0.016,
        phase: 0.9,
        hue: '#4a2324',
      },
    ];

    const tSpecs = tDefs.map((def, idx) => {
      const curve = new THREE.CatmullRomCurve3(
        def.points.map(([x, y, z]) => new THREE.Vector3(x, y, z))
      );
      return {
        id: idx,
        anchor: def.anchor,
        phase: def.phase,
        hue: def.hue,
        geo: createTaperedTendrilGeometry(curve, 32, 14, def.baseR, def.tipR, 10),
      };
    });

    // 4 recessed eyes tucked deep in outer flank shadow alcoves
    const eSpecs = [
      { pos: [-2.42, 0.88, -0.12] as [number, number, number], scale: 0.19, warm: false },
      { pos: [-2.56, -0.78, -0.18] as [number, number, number], scale: 0.16, warm: true },
      { pos: [2.42, 0.86, -0.12] as [number, number, number], scale: 0.19, warm: true },
      { pos: [2.56, -0.76, -0.18] as [number, number, number], scale: 0.16, warm: false },
    ];

    return {
      boneTex: bTex,
      tendrilTex: tTex,
      eyeTexA: eA,
      eyeTexB: eB,
      ribGeos: ribs,
      tendrilSpecs: tSpecs,
      eyeSpecs: eSpecs,
    };
  }, []);

  useEffect(() => {
    return () => {
      boneTex.dispose();
      tendrilTex.dispose();
      eyeTexA.dispose();
      eyeTexB.dispose();
      ribGeos.forEach((r) => r.geo.dispose());
      tendrilSpecs.forEach((t) => t.geo.dispose());
    };
  }, [boneTex, tendrilTex, eyeTexA, eyeTexB, ribGeos, tendrilSpecs]);

  useFrame((_, delta) => {
    // SAFETY-FIRST: Completely static poised tableau before user acknowledges (unless interactivePreview)
    if (frozen && !interactive) return;
    if (reducedMotion) return;

    const dt = Math.min(delta, 0.05);
    timeRef.current += dt;
    const t = timeRef.current;
    const px = pointerRef.current?.x ?? 0;
    const py = pointerRef.current?.y ?? 0;
    const intensity = awakening ? 1.85 : interactive ? 1.0 : 0;

    for (let i = 0; i < tendrilSpecs.length; i++) {
      const grp = tendrilRefs.current[i];
      if (!grp) continue;
      const spec = tendrilSpecs[i];
      const sway = Math.sin(t * (1.35 + (i % 3) * 0.25) + spec.phase) * 0.11 * intensity;
      const twist = Math.cos(t * 1.05 + spec.phase) * 0.07 * intensity;
      grp.rotation.set(
        twist + (interactive ? py * 0.08 : 0),
        sway * 0.65 + (interactive ? px * 0.08 : 0),
        sway
      );
    }

    for (let i = 0; i < eyeSpecs.length; i++) {
      const mesh = eyeRefs.current[i];
      if (!mesh) continue;
      const spec = eyeSpecs[i];
      if (awakening) {
        mesh.rotation.y = Math.sin(t * 5.2 + i * 1.6) * 0.32;
        mesh.rotation.x = Math.cos(t * 4.4 + i * 2.0) * 0.24;
      } else if (interactive) {
        const targetY = THREE.MathUtils.clamp((px * 2.4 - spec.pos[0]) * 0.2, -0.45, 0.45);
        const targetX = THREE.MathUtils.clamp(-(py * 1.5 - spec.pos[1]) * 0.2, -0.35, 0.35);
        mesh.rotation.y = THREE.MathUtils.lerp(mesh.rotation.y, targetY, dt * 6);
        mesh.rotation.x = THREE.MathUtils.lerp(mesh.rotation.x, targetX, dt * 6);
      }
    }

    if (chamberRef.current) {
      chamberRef.current.rotation.y = THREE.MathUtils.lerp(
        chamberRef.current.rotation.y,
        interactive ? px * 0.035 : 0,
        dt * 3
      );
      chamberRef.current.rotation.x = THREE.MathUtils.lerp(
        chamberRef.current.rotation.x,
        interactive ? -py * 0.025 : 0,
        dt * 3
      );
    }
  });

  return (
    <>
      <color attach="background" args={['#07090b']} />
      <fog attach="fog" args={['#07090b', 3.2, 8.6]} />
      <ambientLight intensity={0.42} color="#2f3b40" />
      <directionalLight position={[-2.8, 3.2, 3.4]} intensity={1.35} color="#7fa3ac" />
      <directionalLight position={[2.6, -2.0, 2.8]} intensity={1.15} color="#a45642" />
      <pointLight position={[0, 0.2, 2.2]} intensity={0.65} distance={6.0} color="#c5a48e" />

      <group ref={chamberRef}>
        <mesh position={[0, 0, -2.6]}>
          <planeGeometry args={[12, 7]} />
          <meshStandardMaterial color="#0d1114" roughness={0.92} metalness={0.05} />
        </mesh>

        {/* Deep structural rib pilasters */}
        {ribGeos.map((rib, idx) => (
          <mesh key={idx} geometry={rib.geo}>
            <meshStandardMaterial
              map={boneTex}
              color="#59504b"
              roughness={0.68}
              metalness={0.14}
            />
          </mesh>
        ))}

        {/* Sculpted tapered tendrils */}
        {tendrilSpecs.map((spec, idx) => (
          <group
            key={spec.id}
            ref={(el) => {
              tendrilRefs.current[idx] = el;
            }}
            position={spec.anchor}
          >
            <mesh geometry={spec.geo}>
              <meshPhysicalMaterial
                map={tendrilTex}
                color={spec.hue}
                roughness={0.74}
                metalness={0.02}
                clearcoat={0.14}
                clearcoatRoughness={0.62}
                sheen={0.48}
                sheenRoughness={0.68}
                sheenColor="#7d4f52"
              />
            </mesh>
          </group>
        ))}

        {/* Recessed eyes in deep shadow alcoves */}
        {eyeSpecs.map((spec, idx) => (
          <group key={idx} position={spec.pos}>
            <mesh scale={[spec.scale * 1.48, spec.scale * 1.05, spec.scale * 0.65]}>
              <torusGeometry args={[0.82, 0.36, 10, 20]} />
              <meshStandardMaterial color="#231418" roughness={0.78} metalness={0.02} />
            </mesh>
            <mesh
              ref={(el) => {
                eyeRefs.current[idx] = el;
              }}
              scale={spec.scale}
              rotation={[0, spec.pos[0] < 0 ? 0.22 : -0.22, 0]}
            >
              <sphereGeometry args={[1, 18, 18]} />
              <meshPhysicalMaterial
                map={spec.warm ? eyeTexB : eyeTexA}
                roughness={0.14}
                clearcoat={0.95}
                clearcoatRoughness={0.08}
              />
            </mesh>
          </group>
        ))}
      </group>
    </>
  );
};

export const StartupDiorama3D: React.FC<StartupDiorama3DProps> = ({
  lang,
  reducedMotion,
  interactivePreview = false,
  onToggleLang,
  onToggleReducedMotion,
  onComplete,
}) => {
  const [phase, setPhase] = useState<DioramaPhase>('warning');
  const [interactiveEnabled, setInteractiveEnabled] = useState<boolean>(interactivePreview);
  const pointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    setInteractiveEnabled(interactivePreview);
  }, [interactivePreview]);

  const handleAcknowledge = () => {
    if (phase !== 'warning') return;
    soundEngine.playGlassEngulfment(reducedMotion);
    setPhase('awakening');
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const nx = (e.clientX / window.innerWidth) * 2 - 1;
    const ny = -((e.clientY / window.innerHeight) * 2 - 1);
    pointerRef.current.x = nx;
    pointerRef.current.y = ny;
  };

  const isZh = lang === 'zh';

  if (phase === 'exited') {
    return (
      <div className="startup-diorama-root startup-exit-root" data-testid="startup-exit-screen">
        <div className="startup-scanlines" aria-hidden="true" />
        <main className="startup-exit-stage">
          <p className="startup-kicker">
            {isZh ? '综合档案更正署 · 302 号工位 · 会话中止' : 'CORRECTION DEPT. · WORKSTATION #302 · SESSION HALTED'}
          </p>
          <h1 className="startup-exit-title">
            {isZh ? '已离开工位' : 'SESSION TERMINATED'}
          </h1>
          <p className="startup-exit-copy">
            {isZh
              ? '所有画面与声效已停止。您可关闭页面，或随时返回警示界面。'
              : 'All visual and audio output has ceased. You may close this window or return.'}
          </p>
          <button
            type="button"
            className="startup-entry-btn startup-entry-secondary"
            data-testid="startup-return-btn"
            onClick={() => setPhase('warning')}
          >
            {isZh ? '返回' : 'RETURN'}
          </button>
        </main>
      </div>
    );
  }

  return (
    <div
      className={`startup-diorama-root ${phase === 'awakening' ? 'is-awakening' : ''}`}
      data-testid="startup-diorama"
      data-phase={phase}
      data-interactive={interactiveEnabled ? 'true' : 'false'}
      onPointerMove={handlePointerMove}
    >
      <div className="startup-canvas-layer" aria-hidden="true">
        <Canvas
          gl={{ antialias: true, powerPreference: 'high-performance' }}
          dpr={[1, 1.5]}
          camera={{ position: [0, 0, 4.35], fov: 42, near: 0.1, far: 20 }}
        >
          <ChamberScene
            frozen={phase === 'warning'}
            awakening={phase === 'awakening'}
            interactive={interactiveEnabled}
            reducedMotion={reducedMotion}
            pointerRef={pointerRef}
          />
        </Canvas>
      </div>

      <div className="startup-vignette" aria-hidden="true" />
      <div className="startup-scanlines" aria-hidden="true" />

      {interactiveEnabled && phase === 'warning' ? (
        <div className="startup-preview-bar" data-testid="startup-preview-bar">
          <button
            type="button"
            className="startup-entry-btn startup-entry-primary"
            data-testid="startup-enter-btn"
            onClick={handleAcknowledge}
          >
            {isZh ? '进入工位' : 'ENTER'}
          </button>
          <button
            type="button"
            className="startup-entry-btn startup-entry-secondary"
            onClick={() => setInteractiveEnabled(false)}
          >
            {isZh ? '返回标题' : 'TITLE'}
          </button>
        </div>
      ) : (
        <main
          className={`startup-title-stage ${phase === 'awakening' ? 'is-fading' : ''}`}
          role="dialog"
          aria-modal="true"
          aria-labelledby="startup-warning-title"
        >
          <p className="startup-kicker">
            {isZh
              ? '综合档案更正署 · 地下 B 区 · 2583.11.13'
              : 'GENERAL ARCHIVE & CORRECTION OFFICE · SECTOR B · 2583.11.13'}
          </p>

          <h1 id="startup-warning-title" className={`startup-monument-title ${isZh ? 'is-zh' : ''}`}>
            {isZh ? '更 正 部' : 'THE CORRECTION DEPARTMENT'}
          </h1>

          <p className="startup-subtitle">
            {isZh ? '302 号工位 · 夜班归档终端' : 'WORKSTATION #302 · NIGHT SHIFT TERMINAL'}
          </p>

          <div className="startup-hairline" aria-hidden="true" />

          <p className="startup-advisory-note">
            <span className="startup-advisory-label">
              {isZh ? '内容警示' : 'CONTENT ADVISORY'}
            </span>
            {isZh
              ? '本作品包含 CRT 频闪畸变、肉体异化、昆虫意象、近场环境音与持续心理压迫。进入前背景保持完全静止。'
              : 'Contains CRT flicker, body horror, insect motifs, close-mic ambient audio, and sustained psychological dread. Background remains static until entry.'}
          </p>

          <nav className="startup-primary-nav" aria-label={isZh ? '主入口' : 'Primary navigation'}>
            <button
              type="button"
              className="startup-entry-btn startup-entry-primary"
              data-testid="startup-enter-btn"
              onClick={handleAcknowledge}
            >
              {isZh ? '进入工位' : 'ENTER WORKSTATION'}
            </button>
            <button
              type="button"
              className="startup-entry-btn startup-entry-secondary"
              data-testid="startup-exit-btn"
              onClick={() => setPhase('exited')}
            >
              {isZh ? '离开' : 'EXIT'}
            </button>
          </nav>
        </main>
      )}

      {/* Subtle, borderless archival footer switches — never competing with Enter / Exit */}
      {phase === 'warning' && (
        <footer className="startup-archival-footer">
          <button
            type="button"
            className="startup-text-switch"
            data-testid="startup-lang-toggle"
            onClick={onToggleLang}
          >
            {isZh ? '语言：中文 / EN' : 'LANG: EN / 中文'}
          </button>
          <span className="startup-footer-sep" aria-hidden="true">/</span>
          <button
            type="button"
            className={`startup-text-switch ${reducedMotion ? 'is-active' : ''}`}
            data-testid="startup-reduced-motion-toggle"
            aria-pressed={reducedMotion}
            onClick={onToggleReducedMotion}
          >
            {isZh
              ? `动态效果：${reducedMotion ? '减弱' : '标准'}`
              : `MOTION: ${reducedMotion ? 'REDUCED' : 'FULL'}`}
          </button>
        </footer>
      )}

      <GlassEngulfment3D
        active={phase === 'awakening'}
        reducedMotion={reducedMotion}
        variant="mixed"
        onComplete={onComplete}
      />
    </div>
  );
};
