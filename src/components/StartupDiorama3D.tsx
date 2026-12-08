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

function createEyeballTexture(hueShift: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Moist off-white sclera
    const scleraGrad = ctx.createRadialGradient(128, 128, 18, 128, 128, 128);
    scleraGrad.addColorStop(0, '#ebe3d5');
    scleraGrad.addColorStop(0.65, '#d6c6b8');
    scleraGrad.addColorStop(1, '#8c534c');
    ctx.fillStyle = scleraGrad;
    ctx.fillRect(0, 0, 256, 256);

    // 2-layer scleral capillaries
    for (let layer = 0; layer < 2; layer++) {
      ctx.strokeStyle = layer === 0 ? 'rgba(138, 36, 36, 0.55)' : 'rgba(176, 52, 48, 0.38)';
      ctx.lineWidth = layer === 0 ? 1.8 : 1.0;
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2 + layer * 0.25;
        ctx.beginPath();
        ctx.moveTo(128 + Math.cos(a) * 124, 128 + Math.sin(a) * 124);
        ctx.quadraticCurveTo(
          128 + Math.cos(a + 0.16) * 86,
          128 + Math.sin(a + 0.16) * 86,
          128 + Math.cos(a - 0.08) * 56,
          128 + Math.sin(a - 0.08) * 56
        );
        ctx.stroke();
      }
    }

    // Iris
    const irisGrad = ctx.createRadialGradient(128, 128, 14, 128, 128, 48);
    irisGrad.addColorStop(0, '#140c0a');
    irisGrad.addColorStop(0.45, hueShift > 0.5 ? '#755336' : '#4f5d47');
    irisGrad.addColorStop(0.85, hueShift > 0.5 ? '#3b2416' : '#242e23');
    irisGrad.addColorStop(1, '#120d0c');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.arc(128, 128, 48, 0, Math.PI * 2);
    ctx.fill();

    // Pupil
    ctx.fillStyle = '#070607';
    ctx.beginPath();
    ctx.arc(128, 128, 21, 0, Math.PI * 2);
    ctx.fill();

    // Wet specular catchlight
    ctx.fillStyle = 'rgba(255, 245, 236, 0.72)';
    ctx.beginPath();
    ctx.arc(114, 112, 7.5, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createBoneRibTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#5c524b';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 90; i++) {
      const y = (i * 17) % 256;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(30, 22, 20, 0.35)' : 'rgba(155, 140, 128, 0.22)';
      ctx.fillRect(0, y, 256, 2 + (i % 4));
    }
    for (let i = 0; i < 65; i++) {
      const x = (i * 41) % 256;
      const y = (i * 67) % 256;
      ctx.fillStyle = 'rgba(20, 14, 14, 0.42)';
      ctx.beginPath();
      ctx.arc(x, y, 2 + (i % 5), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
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
  const tentacleRefs = useRef<Array<THREE.Group | null>>([]);
  const eyeRefs = useRef<Array<THREE.Mesh | null>>([]);
  const beetleRefs = useRef<Array<THREE.Group | null>>([]);
  const chamberRef = useRef<THREE.Group>(null);
  const timeRef = useRef(0);

  const { boneTex, eyeTexA, eyeTexB, ribGeos, tentacleSpecs, eyeSpecs, beetleSpecs } = useMemo(() => {
    const bTex = createBoneRibTexture();
    const eA = createEyeballTexture(0.2);
    const eB = createEyeballTexture(0.8);

    // Calcified Scorn-like biomechanical rib arches framing left & right perimeter
    const ribs: Array<{ geo: THREE.TubeGeometry; pos: [number, number, number]; rot: [number, number, number] }> = [];
    for (let side of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const y = -1.65 + i * 0.82;
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 3.1, y - 0.15, -1.6),
          new THREE.Vector3(side * 2.15, y + 0.08, -0.4),
          new THREE.Vector3(side * 1.85, y + 0.14, 0.35),
          new THREE.Vector3(side * 2.45, y - 0.05, 0.95),
        ]);
        ribs.push({
          geo: new THREE.TubeGeometry(curve, 16, 0.11 + (i % 2) * 0.03, 8, false),
          pos: [0, 0, 0],
          rot: [0, 0, 0],
        });
      }
    }

    // 10 poised wet tentacles around the chamber perimeter
    const tSpecs = [
      { pos: [-2.35, -1.25, 0.1] as [number, number, number], rot: [0.2, 0.3, -0.55] as [number, number, number], phase: 0.2 },
      { pos: [-2.45, 0.15, 0.0] as [number, number, number], rot: [0.1, 0.25, -0.15] as [number, number, number], phase: 1.4 },
      { pos: [-2.15, 1.35, 0.15] as [number, number, number], rot: [-0.2, 0.3, 0.45] as [number, number, number], phase: 2.5 },
      { pos: [2.35, -1.25, 0.1] as [number, number, number], rot: [0.2, -0.3, 0.55] as [number, number, number], phase: 3.1 },
      { pos: [2.45, 0.18, 0.0] as [number, number, number], rot: [0.1, -0.25, 0.18] as [number, number, number], phase: 4.2 },
      { pos: [2.15, 1.35, 0.15] as [number, number, number], rot: [-0.2, -0.3, -0.48] as [number, number, number], phase: 5.0 },
      { pos: [-1.1, 1.75, -0.1] as [number, number, number], rot: [0.35, 0.1, 1.25] as [number, number, number], phase: 0.9 },
      { pos: [1.1, 1.75, -0.1] as [number, number, number], rot: [0.35, -0.1, -1.25] as [number, number, number], phase: 2.1 },
      { pos: [-1.15, -1.75, -0.05] as [number, number, number], rot: [-0.35, 0.1, -1.2] as [number, number, number], phase: 3.7 },
      { pos: [1.15, -1.75, -0.05] as [number, number, number], rot: [-0.35, -0.1, 1.2] as [number, number, number], phase: 4.8 },
    ].map((item, idx) => {
      const sign = item.pos[0] < 0 ? 1 : -1;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(sign * 0.35, 0.12, 0.25),
        new THREE.Vector3(sign * 0.72, -0.06, 0.42),
        new THREE.Vector3(sign * 0.98, 0.08, 0.32),
      ]);
      const geo = new THREE.TubeGeometry(curve, 16, 0.075, 8, false);
      return { ...item, id: idx, geo };
    });

    // 8 moist eyeballs recessed in fleshy perimeter sockets
    const eSpecs = [
      { pos: [-2.05, 0.85, 0.25] as [number, number, number], scale: 0.21, alt: false },
      { pos: [-2.22, -0.58, 0.18] as [number, number, number], scale: 0.18, alt: true },
      { pos: [2.05, 0.82, 0.25] as [number, number, number], scale: 0.22, alt: true },
      { pos: [2.22, -0.55, 0.2] as [number, number, number], scale: 0.17, alt: false },
      { pos: [-1.58, 1.48, 0.05] as [number, number, number], scale: 0.16, alt: true },
      { pos: [1.58, 1.48, 0.05] as [number, number, number], scale: 0.16, alt: false },
      { pos: [-1.62, -1.45, 0.1] as [number, number, number], scale: 0.18, alt: false },
      { pos: [1.62, -1.45, 0.1] as [number, number, number], scale: 0.19, alt: true },
    ];

    // 10 iridescent dark chitin beetles perched on ribs/cavities
    const bSpecs = [
      { pos: [-1.92, 0.25, 0.42] as [number, number, number], rotZ: 0.4 },
      { pos: [-2.12, -1.05, 0.36] as [number, number, number], rotZ: -0.6 },
      { pos: [-1.72, 1.15, 0.32] as [number, number, number], rotZ: 1.1 },
      { pos: [1.92, 0.3, 0.42] as [number, number, number], rotZ: -0.5 },
      { pos: [2.12, -1.02, 0.36] as [number, number, number], rotZ: 0.8 },
      { pos: [1.72, 1.18, 0.32] as [number, number, number], rotZ: -1.2 },
      { pos: [-0.72, 1.62, 0.25] as [number, number, number], rotZ: 2.3 },
      { pos: [0.76, 1.62, 0.25] as [number, number, number], rotZ: -2.1 },
      { pos: [-0.82, -1.58, 0.28] as [number, number, number], rotZ: 0.2 },
      { pos: [0.82, -1.58, 0.28] as [number, number, number], rotZ: -0.3 },
    ];

    return {
      boneTex: bTex,
      eyeTexA: eA,
      eyeTexB: eB,
      ribGeos: ribs,
      tentacleSpecs: tSpecs,
      eyeSpecs: eSpecs,
      beetleSpecs: bSpecs,
    };
  }, []);

  useEffect(() => {
    return () => {
      boneTex.dispose();
      eyeTexA.dispose();
      eyeTexB.dispose();
      ribGeos.forEach((r) => r.geo.dispose());
      tentacleSpecs.forEach((t) => t.geo.dispose());
    };
  }, [boneTex, eyeTexA, eyeTexB, ribGeos, tentacleSpecs]);

  useFrame((_, delta) => {
    // SAFETY-FIRST: Completely static poised tableau before user acknowledges (unless interactivePreview)
    if (frozen && !interactive) return;
    if (reducedMotion) return;

    const dt = Math.min(delta, 0.05);
    timeRef.current += dt;
    const t = timeRef.current;
    const px = pointerRef.current?.x ?? 0;
    const py = pointerRef.current?.y ?? 0;
    const intensity = awakening ? 2.4 : interactive ? 1.55 : 0;

    // Expressive wet tentacles writhing & cursor-reactive dance
    for (let i = 0; i < tentacleSpecs.length; i++) {
      const grp = tentacleRefs.current[i];
      if (!grp) continue;
      const spec = tentacleSpecs[i];
      const worldX = spec.pos[0];
      const worldY = spec.pos[1];
      const dx = px * 2.6 - worldX;
      const dy = py * 1.6 - worldY;
      const dist = Math.hypot(dx, dy);
      const react = interactive ? Math.max(0, 1 - dist / 2.6) : 0;

      const sway = Math.sin(t * (2.6 + (i % 3) * 0.5) + spec.phase) * 0.24 * intensity;
      const reach = react * 0.42 * Math.sin(t * 6.5 + spec.phase);
      grp.rotation.set(
        spec.rot[0] + sway * 0.6 + react * (dy * 0.14),
        spec.rot[1] + sway * 0.45 + react * (dx * 0.14),
        spec.rot[2] + sway + reach
      );
      const pulse = 1 + Math.sin(t * 4.2 + spec.phase) * 0.06 * intensity;
      grp.scale.set(pulse, 1 / Math.sqrt(pulse), pulse);
    }

    // Moist eyeballs tracking cursor intensely or darting wildly on awakening
    for (let i = 0; i < eyeSpecs.length; i++) {
      const mesh = eyeRefs.current[i];
      if (!mesh) continue;
      const spec = eyeSpecs[i];
      if (awakening) {
        mesh.rotation.y = Math.sin(t * 9.5 + i * 1.7) * 0.45;
        mesh.rotation.x = Math.cos(t * 8.1 + i * 2.1) * 0.35;
      } else if (interactive) {
        const targetY = THREE.MathUtils.clamp((px * 2.4 - spec.pos[0]) * 0.24, -0.55, 0.55);
        const targetX = THREE.MathUtils.clamp(-(py * 1.5 - spec.pos[1]) * 0.24, -0.45, 0.45);
        mesh.rotation.y = THREE.MathUtils.lerp(mesh.rotation.y, targetY, dt * 8);
        mesh.rotation.x = THREE.MathUtils.lerp(mesh.rotation.x, targetX, dt * 8);
      }
    }

    // Chitin beetles skittering away from pointer ray or scrambling during awakening
    for (let i = 0; i < beetleSpecs.length; i++) {
      const grp = beetleRefs.current[i];
      if (!grp) continue;
      const spec = beetleSpecs[i];
      const dx = spec.pos[0] - px * 2.5;
      const dy = spec.pos[1] - py * 1.5;
      const dist = Math.hypot(dx, dy);
      const flee = interactive && dist < 1.35 ? (1.35 - dist) * 0.35 : 0;
      const nx = dist > 0.001 ? dx / dist : 0;
      const ny = dist > 0.001 ? dy / dist : 0;
      const jitterX = awakening ? Math.sin(t * 24 + i * 3.1) * 0.14 : Math.sin(t * 14 + i) * flee * 0.25;
      const jitterY = awakening ? Math.cos(t * 21 + i * 2.3) * 0.12 : Math.cos(t * 12 + i) * flee * 0.25;

      grp.position.set(
        spec.pos[0] + nx * flee + jitterX,
        spec.pos[1] + ny * flee + jitterY,
        spec.pos[2]
      );
      grp.rotation.z = spec.rotZ + (awakening ? Math.sin(t * 18 + i) * 0.55 : flee * 1.4);
    }

    if (chamberRef.current) {
      chamberRef.current.rotation.y = THREE.MathUtils.lerp(
        chamberRef.current.rotation.y,
        interactive ? px * 0.05 : 0,
        dt * 3
      );
      chamberRef.current.rotation.x = THREE.MathUtils.lerp(
        chamberRef.current.rotation.x,
        interactive ? -py * 0.035 : 0,
        dt * 3
      );
    }
  });

  return (
    <>
      <color attach="background" args={['#090b0e']} />
      <fog attach="fog" args={['#090b0e', 3.5, 9.2]} />
      <ambientLight intensity={0.68} color="#4e3d3a" />
      <directionalLight position={[2.2, 2.8, 3.8]} intensity={1.75} color="#e8cbb8" />
      <directionalLight position={[-2.6, -1.4, 2.6]} intensity={1.05} color="#8c4e48" />
      <pointLight position={[0, 0, 2.4]} intensity={1.1} distance={6.5} color="#c7a189" />

      <group ref={chamberRef}>
        {/* Recessed organic back cavity wall (never crushed pitch black) */}
        <mesh position={[0, 0, -2.1]}>
          <planeGeometry args={[10, 6]} />
          <meshStandardMaterial color="#181214" roughness={0.82} metalness={0.08} />
        </mesh>

        {/* Calcified biomechanical ribs framing both sides */}
        {ribGeos.map((rib, idx) => (
          <mesh key={idx} geometry={rib.geo} position={rib.pos} rotation={rib.rot}>
            <meshStandardMaterial
              map={boneTex}
              color="#7a6c63"
              roughness={0.56}
              metalness={0.12}
            />
          </mesh>
        ))}

        {/* Wet perimeter tentacles */}
        {tentacleSpecs.map((spec, idx) => (
          <group
            key={spec.id}
            ref={(el) => {
              tentacleRefs.current[idx] = el;
            }}
            position={spec.pos}
            rotation={spec.rot}
          >
            <mesh geometry={spec.geo}>
              <meshPhysicalMaterial
                color={idx % 2 === 0 ? '#5b2826' : '#4a3130'}
                roughness={0.22}
                metalness={0.05}
                clearcoat={0.92}
                clearcoatRoughness={0.12}
              />
            </mesh>
          </group>
        ))}

        {/* Moist eyeballs nested in fleshy sockets */}
        {eyeSpecs.map((spec, idx) => (
          <group key={idx} position={spec.pos}>
            <mesh scale={[spec.scale * 1.38, spec.scale * 1.12, spec.scale * 0.72]}>
              <torusGeometry args={[0.85, 0.34, 8, 16]} />
              <meshStandardMaterial color="#3c1b1d" roughness={0.42} />
            </mesh>
            <mesh
              ref={(el) => {
                eyeRefs.current[idx] = el;
              }}
              scale={spec.scale}
              rotation={[0, spec.pos[0] < 0 ? 0.18 : -0.18, 0]}
            >
              <sphereGeometry args={[1, 16, 16]} />
              <meshPhysicalMaterial
                map={spec.alt ? eyeTexB : eyeTexA}
                roughness={0.12}
                clearcoat={1}
                clearcoatRoughness={0.05}
              />
            </mesh>
          </group>
        ))}

        {/* Iridescent dark chitin beetles */}
        {beetleSpecs.map((spec, idx) => (
          <group
            key={idx}
            ref={(el) => {
              beetleRefs.current[idx] = el;
            }}
            position={spec.pos}
            rotation={[0.25, 0, spec.rotZ]}
          >
            <mesh scale={[0.075, 0.11, 0.055]}>
              <sphereGeometry args={[1, 10, 8]} />
              <meshPhysicalMaterial
                color="#1c2224"
                roughness={0.22}
                metalness={0.58}
                clearcoat={0.85}
              />
            </mesh>
            <mesh position={[0, 0.095, 0.01]} scale={[0.045, 0.042, 0.038]}>
              <sphereGeometry args={[1, 8, 6]} />
              <meshStandardMaterial color="#16181a" roughness={0.35} metalness={0.4} />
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
        <div className="startup-exit-card">
          <p className="startup-kicker">
            {isZh ? '302 号工位 · 会话已中止' : 'WORKSTATION #302 · SESSION CLOSED'}
          </p>
          <h1>{isZh ? '您已安全离开' : 'You Have Safely Exited'}</h1>
          <p className="startup-exit-copy">
            {isZh
              ? '本页面已停止所有动态与声画呈现。如需稍后返回，可随时点击下方按钮重新查看内容警示。'
              : 'All visual and audio sequences have been halted. You may close this tab or return to the content advisory at any time.'}
          </p>
          <div className="startup-exit-actions">
            <button
              type="button"
              className="startup-btn startup-btn-secondary"
              data-testid="startup-return-btn"
              onClick={() => setPhase('warning')}
            >
              {isZh ? '返回' : 'Return'}
            </button>
          </div>
        </div>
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
          camera={{ position: [0, 0, 4.15], fov: 44, near: 0.1, far: 20 }}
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

      {/* Subtle vignette framing the centered archival warning plate */}
      <div className="startup-vignette" aria-hidden="true" />

      {interactiveEnabled && phase === 'warning' ? (
        <div className="startup-preview-bar" data-testid="startup-preview-bar">
          <span>
            {isZh
              ? '腔室交互预览：移动光标观察生物反应'
              : 'Interactive Chamber Preview — Move cursor to provoke specimens'}
          </span>
          <div className="startup-preview-actions">
            <button
              type="button"
              className="startup-btn startup-btn-primary"
              data-testid="startup-enter-btn"
              onClick={handleAcknowledge}
            >
              {isZh ? '触发吞噬并进入' : 'Trigger Engulfment & Enter'}
            </button>
            <button
              type="button"
              className="startup-btn startup-btn-secondary"
              onClick={() => setInteractiveEnabled(false)}
            >
              {isZh ? '显示警示板' : 'Show Advisory'}
            </button>
          </div>
        </div>
      ) : (
        <main
          className={`startup-warning-plate ${phase === 'awakening' ? 'is-fading' : ''}`}
          role="dialog"
          aria-modal="true"
          aria-labelledby="startup-warning-title"
        >
          <header className="startup-plate-header">
            <span className="startup-kicker">
              {isZh ? '更正部 · 地下 B 区 · 302 号工位' : 'THE CORRECTION DEPARTMENT · SECTOR B'}
            </span>
            <div className="startup-plate-utils">
              <button
                type="button"
                className="startup-chip-btn"
                data-testid="startup-lang-toggle"
                onClick={onToggleLang}
              >
                {isZh ? '中文 / EN' : 'EN / 中文'}
              </button>
              <button
                type="button"
                className={`startup-chip-btn ${reducedMotion ? 'is-active' : ''}`}
                data-testid="startup-reduced-motion-toggle"
                aria-pressed={reducedMotion}
                onClick={onToggleReducedMotion}
              >
                {isZh
                  ? `低动态效果：${reducedMotion ? '开' : '关'}`
                  : `Reduced Motion: ${reducedMotion ? 'ON' : 'OFF'}`}
              </button>
            </div>
          </header>

          <h1 id="startup-warning-title" className="startup-title">
            {isZh ? '内容警示 · 302 号工位' : 'CONTENT ADVISORY · WORKSTATION #302'}
          </h1>

          <p className="startup-lead">
            {isZh
              ? '在进入本作品前，请确认您已知晓以下可能引起生理或心理不适的内容。点击进入前，背景腔室将保持完全静止。'
              : 'Before entering this work, please review the following advisories. The chamber behind this notice remains completely static until you proceed.'}
          </p>

          <ul className="startup-advisory-list">
            <li>
              <strong>{isZh ? '光敏性与视觉畸变：' : 'Photosensitive Epilepsy & CRT Distortion:'}</strong>{' '}
              {isZh
                ? '包含 CRT 扫描线、屏幕畸变、暗部闪烁与低频视觉干扰。如需减弱动态与过渡效果，请开启上方“低动态效果”。'
                : 'Contains CRT scanlines, screen warping, low-light visual shifts, and distortion. Enable Reduced Motion above to disable intense motion and engulfment transitions.'}
            </li>
            <li>
              <strong>{isZh ? '血腥与肉体恐怖：' : 'Gore & Body Horror:'}</strong>{' '}
              {isZh
                ? '包含生物组织异化、黏液触须、眼球凝视与令人不适的畸变意象。'
                : 'Depicts organic mutation, visceral flesh, wet tentacles, watching eyes, and grotesque biomechanical imagery.'}
            </li>
            <li>
              <strong>{isZh ? '昆虫与感官压迫：' : 'Insects & Visceral Audio:'}</strong>{' '}
              {isZh
                ? '包含甲虫、蠕虫等节肢/幼虫意象，以及近场湿润声效与低频环境压迫音。'
                : 'Features beetles, crawling insects, larval motifs, and close-mic visceral/ambient sound design.'}
            </li>
            <li>
              <strong>{isZh ? '心理恐怖：' : 'Psychological Horror:'}</strong>{' '}
              {isZh
                ? '涉及高压体制审查、认知失调与令人不安的压抑氛围。'
                : 'Explores unsettling psychological dread, institutional claustrophobia, and perceptual alienation.'}
            </li>
          </ul>

          <footer className="startup-actions">
            <button
              type="button"
              className="startup-btn startup-btn-secondary"
              data-testid="startup-exit-btn"
              onClick={() => setPhase('exited')}
            >
              {isZh ? '离开' : 'Exit'}
            </button>
            {!reducedMotion && (
              <button
                type="button"
                className="startup-btn startup-btn-ghost"
                data-testid="startup-inspect-btn"
                onClick={() => setInteractiveEnabled(true)}
              >
                {isZh ? '观察腔室' : 'Inspect Chamber'}
              </button>
            )}
            <button
              type="button"
              className="startup-btn startup-btn-primary"
              data-testid="startup-enter-btn"
              onClick={handleAcknowledge}
            >
              {isZh ? '已知晓，进入工位' : 'Acknowledge & Enter'}
            </button>
          </footer>
        </main>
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
