import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  ActStage,
  DeskFileId,
  DeskPropItemId,
  FocusTarget,
  Language,
  PocketItemId,
  TransferableItemId,
} from '../types';
import {
  createBasementTileTexture,
  createConcreteWallTexture,
  createMonitorScreenCanvasTexture,
  createNameplateTexture,
  createPartitionGlassTexture,
  createWalnutDeskTexture,
} from '../utils/canvasTextures';
import { DeskWorkbench3D, PenBadgeScreenState } from './DeskWorkbench3D';
import {
  CoffeeMugMesh,
  DeskCalendarMesh,
  FilingCabinetMesh,
  InteractableProp,
  LunchboxMesh,
  MagnifyingGlassMesh,
  OfficialStampMesh,
  TapeRecorderMesh,
  VintageDeskLampMesh,
} from './InteractableProp';

interface DeskSceneProps {
  lang: Language;
  actStage: ActStage;
  focusTarget: FocusTarget;
  isDeskIdle: boolean;
  lensBroken: boolean;
  endingChoice: 'A' | 'B' | null;
  endingARedactedCount: number;
  brightness: number;
  drawerLocks: [boolean, boolean, boolean];
  openDrawers: [boolean, boolean, boolean];
  drawerContents: [TransferableItemId[], TransferableItemId[], TransferableItemId[]];
  dialDigits: Record<1 | 2, number[]>;
  passcodes: Record<1 | 2, number[]>;
  isTapePlaying: boolean;
  tapeInsertTrigger: number;
  isDeskLampOn: boolean;
  activeDeskFiles: DeskFileId[];
  deskPropItems: DeskPropItemId[];
  magnifierOnDesk: boolean;
  deskBiscuitsCount: number;
  chuteProcessing: boolean;
  markerMode: boolean;
  redactedTargets: string[];
  screenOverlayRef: React.RefObject<HTMLDivElement>;
  worldDropHandlerRef: React.MutableRefObject<
    ((itemId: PocketItemId, clientX: number, clientY: number) => void) | null
  >;
  onSelectFocus: (target: FocusTarget) => void;
  onToggleDrawer: (index: 0 | 1 | 2) => void;
  onFocusLock: (index: 1 | 2) => void;
  onCommitDialDigit: (drawerIdx: 1 | 2, wheelIdx: number, digit: number) => void;
  onUnlockComplete: (drawerIdx: 1 | 2) => void;
  onPickDrawerItem: (drawerIdx: 0 | 1 | 2, itemId: TransferableItemId) => void;
  onToggleTape: () => void;
  onCassetteInsertComplete: () => void;
  onDropCassetteOnDeck: () => void;
  onDropMagnifierOnDesk: () => void;
  onDropConsumableToConsume: (itemId: PocketItemId) => void;
  onInspectPlant: () => void;
  onToggleDeskLamp: () => void;
  onInspectCalendar: () => void;
  onToggleMarkerMode: () => void;
  onMarkTargetRedacted: (targetId: string) => void;
  onPenBadgeChange: (state: PenBadgeScreenState) => void;
  onHoverPropChange: (label: string | null) => void;
}

// World-space constants for the CRT screen plane (centered on monitor front face)
const MONITOR_GROUP_POS: [number, number, number] = [0, 0.76, -0.18];
const SCREEN_LOCAL_Y = 0.435;
const SCREEN_LOCAL_Z = 0.158;
const SCREEN_WORLD_Y = MONITOR_GROUP_POS[1] + SCREEN_LOCAL_Y; // 1.195
const SCREEN_WORLD_Z = MONITOR_GROUP_POS[2] + SCREEN_LOCAL_Z; // -0.022
const SCREEN_W = 0.78;
const SCREEN_H = 0.46;

const CRT_VIRTUAL_W = 1024;
const CRT_VIRTUAL_H = 604;

/* ============================================================================
   CAMERA CONTROLLER: 80–85% CRT VIEWPORT TAKEOVER + EXACT 3D HOMOGRAPHY
   ============================================================================ */
const CameraController: React.FC<{
  focusTarget: FocusTarget;
  screenOverlayRef: React.RefObject<HTMLDivElement>;
}> = ({ focusTarget, screenOverlayRef }) => {
  const targetPos = useMemo(() => new THREE.Vector3(0, 1.48, 2.12), []);
  const currentLookAt = useMemo(() => new THREE.Vector3(0, 1.06, -0.15), []);
  const desiredLookAt = useMemo(() => new THREE.Vector3(0, 1.06, -0.15), []);
  const tlVec = useMemo(() => new THREE.Vector3(), []);
  const trVec = useMemo(() => new THREE.Vector3(), []);
  const blVec = useMemo(() => new THREE.Vector3(), []);
  const brVec = useMemo(() => new THREE.Vector3(), []);

  const gl = useThree((state) => state.gl);
  const canvasRectRef = useRef<{ left: number; top: number; width: number; height: number }>({
    left: 0,
    top: 0,
    width: window.innerWidth,
    height: window.innerHeight,
  });
  const lastCornersRef = useRef<number[]>([0, 0, 0, 0, 0, 0, 0, 0]);
  const lastInteractiveRef = useRef<boolean | null>(null);
  const lastVisibleRef = useRef<boolean | null>(null);

  useEffect(() => {
    const updateRect = () => {
      const r = gl.domElement.getBoundingClientRect();
      canvasRectRef.current = { left: r.left, top: r.top, width: r.width, height: r.height };
      lastCornersRef.current = [0, 0, 0, 0, 0, 0, 0, 0];
    };
    updateRect();
    window.addEventListener('resize', updateRect);
    return () => window.removeEventListener('resize', updateRect);
  }, [gl]);

  useFrame((state, delta) => {
    const speed = Math.min(1, delta * 5.8);
    const isPropInspecting =
      focusTarget === 'prop_lunchbox' ||
      focusTarget === 'prop_mug' ||
      focusTarget === 'polaroid' ||
      focusTarget === 'prop_magnifier' ||
      focusTarget === 'prop_cassette' ||
      focusTarget === 'prop_stamp';
    const isLockFocused =
      focusTarget === 'lock_drawer_1' || focusTarget === 'lock_drawer_2';
    const isDrawerInspecting =
      focusTarget === 'drawer_0' ||
      focusTarget === 'drawer_1' ||
      focusTarget === 'drawer_2';
    const isOverheadDocs = focusTarget === 'desk_docs';

    const swayX =
      isPropInspecting || isLockFocused || isDrawerInspecting || isOverheadDocs
        ? 0
        : state.pointer.x * 0.075;
    const swayY =
      isPropInspecting || isLockFocused || isDrawerInspecting || isOverheadDocs
        ? 0
        : state.pointer.y * 0.048;

    if (focusTarget === 'monitor') {
      const fovRad =
        ((state.camera as THREE.PerspectiveCamera).fov * Math.PI) / 180;
      const halfTan = Math.tan(fovRad / 2);
      const aspect = state.size.width / Math.max(1, state.size.height);

      // Compute distance so CRT screen fills ~80–84% of viewport while keeping
      // slim plastic bezel, power LED, nameplate, and desk edge visible
      const distV = SCREEN_H / 0.805 / (2 * halfTan);
      const distH = SCREEN_W / 0.84 / (2 * halfTan * aspect);
      const dist = Math.max(distV, distH);

      targetPos.set(
        swayX * 0.02,
        SCREEN_WORLD_Y - 0.024 + swayY * 0.015,
        SCREEN_WORLD_Z + dist
      );
      desiredLookAt.set(
        swayX * 0.012,
        SCREEN_WORLD_Y - 0.024 + swayY * 0.012,
        SCREEN_WORLD_Z
      );
    } else if (focusTarget === 'lock_drawer_1') {
      targetPos.set(-1.110, 0.602, 0.44);
      desiredLookAt.set(-1.124, 0.594, 0.265);
    } else if (focusTarget === 'lock_drawer_2') {
      targetPos.set(-1.110, 0.202, 0.44);
      desiredLookAt.set(-1.124, 0.194, 0.265);
    } else if (focusTarget === 'drawer_0') {
      targetPos.set(-1.103, 1.42, 0.518);
      desiredLookAt.set(-1.108, 0.94, 0.458);
    } else if (focusTarget === 'drawer_1') {
      targetPos.set(-1.103, 1.02, 0.518);
      desiredLookAt.set(-1.108, 0.54, 0.458);
    } else if (focusTarget === 'drawer_2') {
      targetPos.set(-1.103, 0.62, 0.518);
      desiredLookAt.set(-1.108, 0.14, 0.458);
    } else if (focusTarget === 'desk_docs') {
      targetPos.set(0.04, 1.46, 0.24);
      desiredLookAt.set(0.04, 0.766, 0.16);
    } else if (focusTarget === 'partition') {
      targetPos.set(swayX * 0.25, 1.66 + swayY * 0.2, 0.55);
      desiredLookAt.set(swayX * 0.2, 1.64 + swayY * 0.15, -0.82);
    } else {
      targetPos.set(swayX, 1.48 + swayY, 2.12);
      desiredLookAt.set(swayX * 1.15, 1.05 + swayY * 0.9, -0.15);
    }

    state.camera.position.lerp(targetPos, speed);
    currentLookAt.lerp(desiredLookAt, speed);
    state.camera.lookAt(currentLookAt);

    // Project all 4 world corners of the 3D CRT plane -> exact CSS matrix3d homography
    const overlayEl = screenOverlayRef.current;
    if (overlayEl) {
      const hideOverlay =
        isPropInspecting || isLockFocused || isDrawerInspecting || isOverheadDocs;

      if (hideOverlay) {
        if (lastVisibleRef.current !== false) {
          lastVisibleRef.current = false;
          lastInteractiveRef.current = false;
          overlayEl.style.opacity = '0';
          overlayEl.style.pointerEvents = 'none';
          overlayEl.style.visibility = 'hidden';
        }
        return;
      }

      state.camera.updateMatrixWorld();
      tlVec
        .set(-SCREEN_W / 2, SCREEN_WORLD_Y + SCREEN_H / 2, SCREEN_WORLD_Z)
        .project(state.camera);
      trVec
        .set(SCREEN_W / 2, SCREEN_WORLD_Y + SCREEN_H / 2, SCREEN_WORLD_Z)
        .project(state.camera);
      blVec
        .set(-SCREEN_W / 2, SCREEN_WORLD_Y - SCREEN_H / 2, SCREEN_WORLD_Z)
        .project(state.camera);
      brVec
        .set(SCREEN_W / 2, SCREEN_WORLD_Y - SCREEN_H / 2, SCREEN_WORLD_Z)
        .project(state.camera);

      const inFront =
        tlVec.z < 1 && trVec.z < 1 && blVec.z < 1 && brVec.z < 1;
      const rect = canvasRectRef.current;

      const x0 = rect.left + (tlVec.x * 0.5 + 0.5) * rect.width;
      const y0 = rect.top + (-tlVec.y * 0.5 + 0.5) * rect.height;
      const x1 = rect.left + (trVec.x * 0.5 + 0.5) * rect.width;
      const y1 = rect.top + (-trVec.y * 0.5 + 0.5) * rect.height;
      const x2 = rect.left + (blVec.x * 0.5 + 0.5) * rect.width;
      const y2 = rect.top + (-blVec.y * 0.5 + 0.5) * rect.height;
      const x3 = rect.left + (brVec.x * 0.5 + 0.5) * rect.width;
      const y3 = rect.top + (-brVec.y * 0.5 + 0.5) * rect.height;

      const dx1 = x1 - x3;
      const dy1 = y1 - y3;
      const dx2 = x2 - x3;
      const dy2 = y2 - y3;
      const sx = x0 - x1 - x2 + x3;
      const sy = y0 - y1 - y2 + y3;
      const det = dx1 * dy2 - dx2 * dy1;

      const quadW = Math.hypot(x1 - x0, y1 - y0);
      const quadH = Math.hypot(x2 - x0, y2 - y0);

      if (inFront && Math.abs(det) > 1e-3 && quadW > 8 && quadH > 8) {
        const prev = lastCornersRef.current;
        const moved =
          Math.abs(x0 - prev[0]) > 0.05 ||
          Math.abs(y0 - prev[1]) > 0.05 ||
          Math.abs(x1 - prev[2]) > 0.05 ||
          Math.abs(y1 - prev[3]) > 0.05 ||
          Math.abs(x2 - prev[4]) > 0.05 ||
          Math.abs(y2 - prev[5]) > 0.05 ||
          Math.abs(x3 - prev[6]) > 0.05 ||
          Math.abs(y3 - prev[7]) > 0.05;

        if (moved || lastVisibleRef.current !== true) {
          lastCornersRef.current = [x0, y0, x1, y1, x2, y2, x3, y3];
          const g = (sx * dy2 - sy * dx2) / det;
          const h = (dx1 * sy - dy1 * sx) / det;

          const a = x1 - x0 + g * x1;
          const d = y1 - y0 + g * y1;
          const b = x2 - x0 + h * x2;
          const e = y2 - y0 + h * y2;
          const c = x0;
          const f = y0;

          const m11 = a / CRT_VIRTUAL_W;
          const m12 = d / CRT_VIRTUAL_W;
          const m14 = g / CRT_VIRTUAL_W;
          const m21 = b / CRT_VIRTUAL_H;
          const m22 = e / CRT_VIRTUAL_H;
          const m24 = h / CRT_VIRTUAL_H;

          overlayEl.style.transform = `matrix3d(${m11.toFixed(7)}, ${m12.toFixed(7)}, 0, ${m14.toFixed(9)}, ${m21.toFixed(7)}, ${m22.toFixed(7)}, 0, ${m24.toFixed(9)}, 0, 0, 1, 0, ${c.toFixed(3)}, ${f.toFixed(3)}, 0, 1)`;
        }

        if (lastVisibleRef.current !== true) {
          lastVisibleRef.current = true;
          overlayEl.style.visibility = 'visible';
          overlayEl.style.opacity = '1';
        }

        const distToGoal = state.camera.position.distanceTo(targetPos);
        const interactive = focusTarget === 'monitor' && distToGoal < 0.28;
        if (lastInteractiveRef.current !== interactive) {
          lastInteractiveRef.current = interactive;
          overlayEl.style.pointerEvents = interactive ? 'auto' : 'none';
        }
      } else if (lastVisibleRef.current !== false) {
        lastVisibleRef.current = false;
        lastInteractiveRef.current = false;
        overlayEl.style.opacity = '0';
        overlayEl.style.pointerEvents = 'none';
        overlayEl.style.visibility = 'hidden';
      }
    }
  });

  return null;
};

/* ============================================================================
   RENDERER EXPOSURE CONTROLLER
   ============================================================================ */
const ExposureController: React.FC<{ brightness: number }> = ({ brightness }) => {
  const gl = useThree((state) => state.gl);

  useEffect(() => {
    gl.toneMappingExposure = 1.05 * brightness;
  }, [gl, brightness]);

  return null;
};

/* ============================================================================
   LIGHTING RIG:
   - ACT 1–2: Grounded 1980s–90s Municipal Basement Fluorescent Realism (Exit 8)
   - ACT 3: Unnaturally Warm "Cozy Home / Birthday Party" Pastel Inversion
   ============================================================================ */
const OfficeAndDiscoLighting: React.FC<{
  lensBroken: boolean;
  endingChoice: 'A' | 'B' | null;
  endingARedactedCount: number;
  brightness: number;
}> = ({ lensBroken, endingChoice, endingARedactedCount, brightness }) => {
  const partyGroupRef = useRef<THREE.Group>(null);
  const overheadSpotRef = useRef<THREE.SpotLight>(null);
  const brokenTimestampRef = useRef<number | null>(null);

  useEffect(() => {
    if (lensBroken) {
      brokenTimestampRef.current = performance.now();
    } else {
      brokenTimestampRef.current = null;
    }
  }, [lensBroken]);

  // Branch A redactions progressively extinguish Party Beams (Rose -> Cyan -> Gold)
  // Branch B freezes beams across the office
  const roseOn =
    lensBroken && (endingChoice !== 'A' || endingARedactedCount < 1);
  const cyanOn =
    lensBroken && (endingChoice !== 'A' || endingARedactedCount < 2);
  const peachGoldOn =
    lensBroken &&
    endingChoice !== 'B' &&
    (endingChoice !== 'A' || endingARedactedCount < 3);

  const activeBeams =
    (roseOn ? 1 : 0) + (cyanOn ? 1 : 0) + (peachGoldOn ? 1 : 0);
  const cozyFactor = lensBroken ? activeBeams / 3 : 0;
  const restoredFluorescent =
    endingChoice === 'A' && endingARedactedCount === 3
      ? 1
      : 1 - cozyFactor * 0.25;

  useFrame((_, delta) => {
    if (partyGroupRef.current && cozyFactor > 0 && endingChoice !== 'B') {
      const rotSpeed = 0.62 * cozyFactor;
      partyGroupRef.current.rotation.y += delta * rotSpeed;
    }

    if (overheadSpotRef.current) {
      if (lensBroken && brokenTimestampRef.current !== null) {
        const elapsedMs = performance.now() - brokenTimestampRef.current;
        if (elapsedMs < 650) {
          const glitch =
            (elapsedMs > 80 && elapsedMs < 180) ||
            (elapsedMs > 320 && elapsedMs < 440);
          overheadSpotRef.current.intensity = (glitch ? 0.35 : 4.2) * brightness;
          return;
        }
      }
      const targetIntensity = lensBroken
        ? 4.1 * brightness
        : 3.2 * restoredFluorescent * brightness;
      overheadSpotRef.current.intensity = THREE.MathUtils.lerp(
        overheadSpotRef.current.intensity,
        targetIntensity,
        delta * 4
      );
    }
  });

  return (
    <>
      <ambientLight
        intensity={(cozyFactor > 0 ? 0.82 : 0.48) * brightness}
        color={cozyFactor > 0 ? '#ffd699' : '#d8dfd5'}
      />

      {/* Overhead Office Fluorescent (Act 1–2) vs Warm Golden-Amber Cozy Glow (Act 3) */}
      <spotLight
        ref={overheadSpotRef}
        position={[0.05, 2.68, 0.32]}
        angle={0.88}
        penumbra={0.55}
        intensity={3.2 * brightness}
        distance={7.5}
        color={cozyFactor > 0 ? '#ffc266' : '#eef2e6'}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />

      {/* Warm Desk Lamp Glow from Adjacent Desk #209 Behind Frosted Partition */}
      {!lensBroken && (
        <pointLight
          position={[-0.25, 1.65, -1.15]}
          intensity={1.35 * brightness}
          distance={3.0}
          color="#f5d18c"
        />
      )}

      {/* Act 3 "Cozy Home / Birthday Party" Pastel Rotating Beams */}
      {activeBeams > 0 && (
        <group ref={partyGroupRef} position={[0, 2.15, 0.25]}>
          {/* Beam 1: Warm Rose-Pink (#ff7eb6) */}
          {roseOn && (
            <pointLight
              position={[1.15, -0.4, 0.65]}
              color="#ff7eb6"
              intensity={3.4 * brightness}
              distance={5.6}
            />
          )}
          {/* Beam 2: Soft Baby-Cyan (#72e8ff) */}
          {cyanOn && (
            <pointLight
              position={[-1.1, -0.35, 0.62]}
              color="#72e8ff"
              intensity={3.1 * brightness}
              distance={5.6}
            />
          )}
          {/* Beam 3: Sunny Peach-Gold (#ffbe55) */}
          {peachGoldOn && (
            <pointLight
              position={[0.1, -0.4, -0.75]}
              color="#ffbe55"
              intensity={3.5 * brightness}
              distance={5.6}
            />
          )}

          {/* Overhead Rotating Party Bulb */}
          <mesh position={[0, 0.36, -0.15]}>
            <octahedronGeometry args={[0.1, 1]} />
            <meshStandardMaterial
              color="#fff4e0"
              emissive={roseOn ? '#ff7eb6' : cyanOn ? '#72e8ff' : '#ffbe55'}
              emissiveIntensity={0.7 * cozyFactor}
              metalness={0.35}
              roughness={0.25}
              flatShading
            />
          </mesh>
        </group>
      )}
    </>
  );
};

/* ============================================================================
   VINTAGE CRT MONITOR (#302) — SLIM SCULPTED BEZEL, LED & SINGLE-CLICK ZOOM
   ============================================================================ */
const VintageCRTMonitorMesh: React.FC<{
  actStage: ActStage;
  lensBroken: boolean;
  endingChoice: 'A' | 'B' | null;
  endingARedactedCount: number;
  lang: Language;
  isFocused: boolean;
  interactionEnabled: boolean;
  onFocusMonitor: () => void;
  onExitFocus: () => void;
  onHoverLabel?: (label: string | null) => void;
}> = ({
  actStage,
  lensBroken,
  endingChoice,
  endingARedactedCount,
  lang,
  isFocused,
  interactionEnabled,
  onFocusMonitor,
  onExitFocus,
  onHoverLabel,
}) => {
  const [hovered, setHovered] = useState(false);

  const screenTex = useMemo(
    () =>
      createMonitorScreenCanvasTexture(
        actStage,
        lensBroken,
        lang,
        endingChoice,
        endingARedactedCount
      ),
    [actStage, lensBroken, lang, endingChoice, endingARedactedCount]
  );

  const nameplateTex = useMemo(() => createNameplateTexture(), []);

  return (
    <group
      position={MONITOR_GROUP_POS}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        if (!interactionEnabled) return;
        setHovered(true);
        if (!isFocused) {
          onHoverLabel?.(lang === 'zh' ? '显示器' : 'CRT Monitor');
        }
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        setHovered(false);
        if (interactionEnabled) onHoverLabel?.(null);
        document.body.style.cursor = 'default';
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        if (!interactionEnabled) return;
        if (isFocused) {
          onExitFocus();
        } else {
          onFocusMonitor();
        }
      }}
    >
      {/* Monitor Pedestal Base & Neck */}
      <mesh position={[0, 0.03, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.48, 0.06, 0.36]} />
        <meshStandardMaterial color="#2b2723" roughness={0.62} flatShading />
      </mesh>
      <mesh position={[0, 0.09, -0.02]} castShadow>
        <cylinderGeometry args={[0.11, 0.14, 0.09, 12]} />
        <meshStandardMaterial color="#24201c" roughness={0.68} flatShading />
      </mesh>

      {/* Rear CRT Cathode Tube Housing */}
      <mesh position={[0, 0.42, -0.17]} castShadow receiveShadow>
        <boxGeometry args={[0.68, 0.48, 0.28]} />
        <meshStandardMaterial color="#292521" roughness={0.66} flatShading />
      </mesh>

      {/* Main Sculpted Plastic Bezel Casing */}
      <mesh position={[0, 0.415, 0.02]} castShadow receiveShadow>
        <boxGeometry args={[0.88, 0.59, 0.26]} />
        <meshStandardMaterial
          color={hovered && !isFocused ? '#4a433c' : '#36312b'}
          roughness={0.36}
          metalness={0.18}
          flatShading
        />
      </mesh>

      {/* Slim Raised Bezel Lip Framing the CRT Glass */}
      <mesh position={[0, 0.435, 0.146]}>
        <boxGeometry args={[0.825, 0.5, 0.018]} />
        <meshStandardMaterial
          color="#181512"
          roughness={0.3}
          metalness={0.22}
          flatShading
        />
      </mesh>

      {/* Glowing Live Monitor Screen Plane */}
      <mesh position={[0, SCREEN_LOCAL_Y, SCREEN_LOCAL_Z]}>
        <planeGeometry args={[SCREEN_W, SCREEN_H]} />
        <meshBasicMaterial map={screenTex} />
      </mesh>

      {/* Physical Metallic Nameplate: TCD-302 */}
      <mesh position={[-0.31, 0.155, 0.152]}>
        <planeGeometry args={[0.14, 0.032]} />
        <meshStandardMaterial
          map={nameplateTex}
          metalness={0.65}
          roughness={0.28}
        />
      </mesh>

      {/* Power Indicator LED */}
      <mesh position={[0.35, 0.155, 0.154]}>
        <boxGeometry args={[0.024, 0.014, 0.008]} />
        <meshBasicMaterial color={lensBroken ? '#ff66a8' : '#8fd68a'} />
      </mesh>
      <pointLight
        position={[0.35, 0.155, 0.18]}
        intensity={lensBroken ? 0.32 : 0.16}
        distance={0.28}
        color={lensBroken ? '#ff66a8' : '#8fd68a'}
      />

      {/* Contrast / Brightness Knobs beside LED */}
      <mesh position={[0.27, 0.155, 0.153]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.011, 0.011, 0.012, 8]} />
        <meshStandardMaterial
          color="#1f1c19"
          roughness={0.4}
          metalness={0.3}
          flatShading
        />
      </mesh>
      <mesh position={[0.23, 0.155, 0.153]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.011, 0.011, 0.012, 8]} />
        <meshStandardMaterial
          color="#1f1c19"
          roughness={0.4}
          metalness={0.3}
          flatShading
        />
      </mesh>
    </group>
  );
};

/* ============================================================================
   FROSTED GLASS PARTITION (ADJACENT DESK #209)
   ============================================================================ */
const FrostedPartitionMesh: React.FC<{
  lensBroken: boolean;
  lang: Language;
  interactionEnabled: boolean;
  onSelect: () => void;
  onHoverLabel?: (label: string | null) => void;
}> = ({ lensBroken, lang, interactionEnabled, onSelect, onHoverLabel }) => {
  const [hovered, setHovered] = useState(false);
  const glassTex = useMemo(
    () => createPartitionGlassTexture(lensBroken),
    [lensBroken]
  );

  return (
    <group
      position={[0.08, 1.56, -0.82]}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        if (!interactionEnabled) return;
        setHovered(true);
        onHoverLabel?.(lang === 'zh' ? '磨砂玻璃' : 'Frosted Partition');
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        setHovered(false);
        if (interactionEnabled) onHoverLabel?.(null);
        document.body.style.cursor = 'default';
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        if (!interactionEnabled) return;
        onSelect();
      }}
    >
      <mesh position={[0, 0.34, 0]} castShadow>
        <boxGeometry args={[2.2, 0.05, 0.06]} />
        <meshStandardMaterial
          color={hovered ? '#473e35' : '#2e2822'}
          roughness={0.7}
          flatShading
        />
      </mesh>
      <mesh position={[0, -0.34, 0]} castShadow>
        <boxGeometry args={[2.2, 0.05, 0.06]} />
        <meshStandardMaterial
          color={hovered ? '#473e35' : '#2e2822'}
          roughness={0.7}
          flatShading
        />
      </mesh>
      {[-1.07, -0.36, 0.36, 1.07].map((xPos, idx) => (
        <mesh key={idx} position={[xPos, 0, 0]} castShadow>
          <boxGeometry args={[0.05, 0.72, 0.06]} />
          <meshStandardMaterial
            color={hovered ? '#473e35' : '#2e2822'}
            roughness={0.7}
            flatShading
          />
        </mesh>
      ))}
      <mesh position={[0, 0, 0]}>
        <planeGeometry args={[2.12, 0.64]} />
        <meshStandardMaterial map={glassTex} roughness={0.35} metalness={0.1} />
      </mesh>
    </group>
  );
};

/* ============================================================================
   WORLD DROP RAYCAST BRIDGE (PocketBar Drag -> 3D Tape Deck / Desk / Consume)
   ============================================================================ */
const WorldDropBridge: React.FC<{
  worldDropHandlerRef: React.MutableRefObject<
    ((itemId: PocketItemId, clientX: number, clientY: number) => void) | null
  >;
  onDropCassetteOnDeck: () => void;
  onDropMagnifierOnDesk: () => void;
  onDropConsumableToConsume: (itemId: PocketItemId) => void;
}> = ({
  worldDropHandlerRef,
  onDropCassetteOnDeck,
  onDropMagnifierOnDesk,
  onDropConsumableToConsume,
}) => {
  const { camera, scene, gl } = useThree();
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const ndc = useMemo(() => new THREE.Vector2(), []);

  useEffect(() => {
    worldDropHandlerRef.current = (itemId, clientX, clientY) => {
      if (
        itemId === 'item_biscuits' ||
        itemId === 'item_mints' ||
        itemId === 'item_coffee'
      ) {
        if (clientY > 110) {
          onDropConsumableToConsume(itemId);
        }
        return;
      }

      if (itemId === 'prop_magnifier') {
        if (clientY > 110) {
          onDropMagnifierOnDesk();
        }
        return;
      }

      if (itemId !== 'prop_cassette') return;
      const rect = gl.domElement.getBoundingClientRect();
      ndc.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(scene.children, true);
      for (const hit of hits) {
        let obj: THREE.Object3D | null = hit.object;
        while (obj) {
          if (obj.userData?.dropTarget === 'tape_deck') {
            onDropCassetteOnDeck();
            return;
          }
          obj = obj.parent;
        }
      }
    };
    return () => {
      worldDropHandlerRef.current = null;
    };
  }, [
    camera,
    scene,
    gl,
    ndc,
    raycaster,
    worldDropHandlerRef,
    onDropCassetteOnDeck,
    onDropMagnifierOnDesk,
    onDropConsumableToConsume,
  ]);

  return null;
};

/* ============================================================================
   3D PNEUMATIC CHUTE RECEIVER TUBE (Right Edge of Desk)
   ============================================================================ */
const PneumaticChute3D: React.FC<{
  processing: boolean;
  lang: Language;
  interactionEnabled: boolean;
  onSelect: () => void;
  onHoverLabel?: (label: string | null) => void;
}> = ({ processing, lang, interactionEnabled, onSelect, onHoverLabel }) => {
  const [hovered, setHovered] = useState(false);
  const bodyRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!bodyRef.current) return;
    if (processing) {
      const t = state.clock.elapsedTime;
      bodyRef.current.position.x = 0.92 + Math.sin(t * 58) * 0.0025;
      bodyRef.current.position.z = 0.14 + Math.cos(t * 48) * 0.0025;
    } else {
      bodyRef.current.position.x = 0.92;
      bodyRef.current.position.z = 0.14;
    }
  });

  return (
    <group
      ref={bodyRef}
      position={[0.92, 0.76, 0.14]}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        if (!interactionEnabled) return;
        setHovered(true);
        onHoverLabel?.(lang === 'zh' ? '气动投递管' : 'Pneumatic Chute');
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        setHovered(false);
        if (interactionEnabled) onHoverLabel?.(null);
        document.body.style.cursor = 'default';
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        if (!interactionEnabled) return;
        onSelect();
      }}
    >
      {/* Heavy Steel Receiver Base */}
      <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.18, 0.12, 0.22]} />
        <meshStandardMaterial
          color={hovered ? '#4d534f' : '#353a37'}
          roughness={0.55}
          metalness={0.45}
          flatShading
        />
      </mesh>
      {/* Angled Intake Lip */}
      <mesh position={[-0.07, 0.11, 0]} rotation={[0, 0, 0.35]} castShadow>
        <boxGeometry args={[0.08, 0.04, 0.16]} />
        <meshStandardMaterial color="#1d201e" roughness={0.7} metalness={0.4} flatShading />
      </mesh>
      {/* Brass Collar Ring */}
      <mesh position={[0.01, 0.135, -0.02]}>
        <cylinderGeometry args={[0.056, 0.056, 0.024, 10]} />
        <meshStandardMaterial color="#9c8248" metalness={0.75} roughness={0.35} flatShading />
      </mesh>
      {/* Vertical Pneumatic Tube Extending Upward */}
      <mesh position={[0.01, 0.56, -0.02]} castShadow>
        <cylinderGeometry args={[0.046, 0.046, 0.84, 10]} />
        <meshStandardMaterial color="#595e5b" metalness={0.62} roughness={0.42} flatShading />
      </mesh>
      {/* Status LED */}
      <mesh position={[-0.091, 0.075, 0.06]}>
        <boxGeometry args={[0.008, 0.014, 0.014]} />
        <meshBasicMaterial color={processing ? '#f0b840' : '#6ee07c'} />
      </mesh>
    </group>
  );
};

/* ============================================================================
   MAIN 3D DESK SCENE COMPONENT
   ============================================================================ */
export const DeskScene: React.FC<DeskSceneProps> = React.memo(({
  lang,
  actStage,
  focusTarget,
  isDeskIdle,
  lensBroken,
  endingChoice,
  endingARedactedCount,
  brightness,
  drawerLocks,
  openDrawers,
  drawerContents,
  dialDigits,
  passcodes,
  isTapePlaying,
  tapeInsertTrigger,
  isDeskLampOn,
  activeDeskFiles,
  deskPropItems,
  magnifierOnDesk,
  deskBiscuitsCount,
  chuteProcessing,
  markerMode,
  redactedTargets,
  screenOverlayRef,
  worldDropHandlerRef,
  onSelectFocus,
  onToggleDrawer,
  onFocusLock,
  onCommitDialDigit,
  onUnlockComplete,
  onPickDrawerItem,
  onToggleTape,
  onCassetteInsertComplete,
  onDropCassetteOnDeck,
  onDropMagnifierOnDesk,
  onDropConsumableToConsume,
  onInspectPlant,
  onToggleDeskLamp,
  onInspectCalendar,
  onToggleMarkerMode,
  onMarkTargetRedacted,
  onPenBadgeChange,
  onHoverPropChange,
}) => {
  const walnutTex = useMemo(() => createWalnutDeskTexture(), []);
  const concreteTex = useMemo(() => createConcreteWallTexture(), []);
  const tileTex = useMemo(() => createBasementTileTexture(), []);

  const showWorldPrompts = focusTarget === 'none';
  const isPropInspecting =
    focusTarget === 'prop_lunchbox' ||
    focusTarget === 'prop_mug' ||
    focusTarget === 'polaroid' ||
    focusTarget === 'prop_magnifier' ||
    focusTarget === 'prop_cassette' ||
    focusTarget === 'prop_stamp';
  const isLockFocused =
    focusTarget === 'lock_drawer_1' || focusTarget === 'lock_drawer_2';
  const isDrawerInspecting =
    focusTarget === 'drawer_0' ||
    focusTarget === 'drawer_1' ||
    focusTarget === 'drawer_2';

  const [pause3DLoop, setPause3DLoop] = useState(false);

  useEffect(() => {
    if (focusTarget === 'monitor' || focusTarget === 'desk_docs') {
      const timer = window.setTimeout(() => setPause3DLoop(true), 950);
      return () => window.clearTimeout(timer);
    }
    setPause3DLoop(false);
  }, [focusTarget]);

  return (
    <div
      className="three-canvas-container"
      style={{ pointerEvents: focusTarget === 'desk_docs' ? 'none' : 'auto' }}
      onContextMenu={(e) => {
        e.preventDefault();
        if (focusTarget === 'desk_docs' && markerMode) {
          onToggleMarkerMode();
          return;
        }
        if (focusTarget !== 'none') {
          onSelectFocus('none');
        }
      }}
    >
      <Canvas
        frameloop={pause3DLoop ? 'demand' : 'always'}
        shadows
        dpr={[1, 1.5]}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        camera={{ fov: 42, position: [0, 1.48, 2.12], near: 0.05, far: 20 }}
      >
        <color
          attach="background"
          args={[lensBroken ? '#241619' : '#151816']}
        />
        <fogExp2
          attach="fog"
          args={[lensBroken ? '#241619' : '#151816', lensBroken ? 0.095 : 0.085]}
        />

        <ExposureController brightness={brightness} />
        <WorldDropBridge
          worldDropHandlerRef={worldDropHandlerRef}
          onDropCassetteOnDeck={onDropCassetteOnDeck}
          onDropMagnifierOnDesk={onDropMagnifierOnDesk}
          onDropConsumableToConsume={onDropConsumableToConsume}
        />
        <CameraController
          focusTarget={focusTarget}
          screenOverlayRef={screenOverlayRef}
        />
        <OfficeAndDiscoLighting
          lensBroken={lensBroken}
          endingChoice={endingChoice}
          endingARedactedCount={endingARedactedCount}
          brightness={brightness}
        />

        {/* Subtle Inspection Key Light when Holding 3D Prop */}
        {isPropInspecting && (
          <pointLight
            position={[0.15, 1.58, 1.98]}
            intensity={1.15 * brightness}
            distance={2.2}
            color="#fff3dc"
          />
        )}

        {/* Soft Raking Metallic Light when Dialing Padlock (zero blown-out glare) */}
        {isLockFocused && (
          <pointLight
            position={[
              -1.18,
              focusTarget === 'lock_drawer_1' ? 0.74 : 0.34,
              0.44,
            ]}
            intensity={0.42 * brightness}
            distance={0.9}
            color="#ffe8c4"
          />
        )}

        {/* Top-Down Interior Fill Light when Inspecting Open Drawer */}
        {isDrawerInspecting && (
          <pointLight
            position={[
              -1.08,
              focusTarget === 'drawer_0'
                ? 1.32
                : focusTarget === 'drawer_1'
                ? 0.92
                : 0.52,
              0.46,
            ]}
            intensity={1.25 * brightness}
            distance={1.4}
            color="#fff4de"
          />
        )}

        {/* GROUNDED BASEMENT ROOM ENCLOSURE (Exit 8 Institutional Realism) */}
        <group>
          {/* Tiled Concrete Basement Floor */}
          <mesh
            position={[0, 0, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            receiveShadow
          >
            <planeGeometry args={[8, 7]} />
            <meshStandardMaterial
              map={tileTex}
              color={lensBroken ? '#423034' : '#ffffff'}
              roughness={0.88}
            />
          </mesh>

          {/* Back Institutional Plaster/Cinderblock Wall */}
          <mesh position={[0, 1.65, -1.78]} receiveShadow>
            <planeGeometry args={[8, 3.6]} />
            <meshStandardMaterial
              map={concreteTex}
              color={lensBroken ? '#523438' : '#b8bfb4'}
              roughness={0.92}
            />
          </mesh>

          {/* Left Basement Side Wall */}
          <mesh
            position={[-2.25, 1.65, 0.2]}
            rotation={[0, Math.PI / 2, 0]}
            receiveShadow
          >
            <planeGeometry args={[6, 3.6]} />
            <meshStandardMaterial
              map={concreteTex}
              color={lensBroken ? '#4d3034' : '#aeb5aa'}
              roughness={0.92}
            />
          </mesh>

          {/* Overhead Fluorescent Fixture Housing */}
          <group position={[0.05, 2.75, 0.2]}>
            <mesh>
              <boxGeometry args={[1.15, 0.05, 0.22]} />
              <meshStandardMaterial color="#3a3f3a" roughness={0.6} flatShading />
            </mesh>
            <mesh position={[0, -0.028, 0]}>
              <boxGeometry args={[1.05, 0.012, 0.14]} />
              <meshBasicMaterial
                color={lensBroken ? '#ffd48a' : '#eef5e8'}
              />
            </mesh>
          </group>
        </group>

        {/* STATIC 3D WALNUT DESK (Shifted slightly right to give Cabinet clear space) */}
        <group>
          {/* Main Walnut Desk Tabletop: x in [-0.84, +1.12] */}
          <mesh position={[0.14, 0.725, 0.05]} receiveShadow castShadow>
            <boxGeometry args={[1.96, 0.07, 1.2]} />
            <meshStandardMaterial
              map={walnutTex}
              roughness={0.62}
              metalness={0.08}
              flatShading
            />
          </mesh>

          {/* Dark Matte Desk Pad (clickable to enter Overhead Desk view) */}
          <mesh
            position={[0.06, 0.763, 0.14]}
            receiveShadow
            onPointerOver={(e: ThreeEvent<PointerEvent>) => {
              if (!isDeskIdle) return;
              e.stopPropagation();
              onHoverPropChange(lang === 'zh' ? '桌面工作区' : 'Work Desk');
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={(e: ThreeEvent<PointerEvent>) => {
              e.stopPropagation();
              if (isDeskIdle) onHoverPropChange(null);
              document.body.style.cursor = 'default';
            }}
            onClick={(e: ThreeEvent<MouseEvent>) => {
              if (!isDeskIdle) return;
              e.stopPropagation();
              onSelectFocus('desk_docs');
            }}
          >
            <boxGeometry args={[1.42, 0.006, 0.82]} />
            <meshStandardMaterial color="#161412" roughness={0.85} flatShading />
          </mesh>

          {/* Stable 3D Arthur Yellow Sticky Note on Left Side of Desk Mat */}
          <mesh
            position={[-0.44, 0.769, 0.18]}
            rotation={[-Math.PI / 2, 0, -0.08]}
            receiveShadow
            onPointerOver={(e: ThreeEvent<PointerEvent>) => {
              if (!isDeskIdle) return;
              e.stopPropagation();
              onHoverPropChange(lang === 'zh' ? 'Arthur 的便签' : "Arthur's Sticky Note");
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={(e: ThreeEvent<PointerEvent>) => {
              e.stopPropagation();
              if (isDeskIdle) onHoverPropChange(null);
              document.body.style.cursor = 'default';
            }}
            onClick={(e: ThreeEvent<MouseEvent>) => {
              if (!isDeskIdle) return;
              e.stopPropagation();
              onSelectFocus('desk_docs');
            }}
          >
            <planeGeometry args={[0.085, 0.085]} />
            <meshStandardMaterial color="#eadb89" roughness={0.88} />
          </mesh>

          {/* Left & Right Desk Drawer Pedestals */}
          <mesh position={[-0.64, 0.345, 0.05]} receiveShadow castShadow>
            <boxGeometry args={[0.42, 0.69, 1.08]} />
            <meshStandardMaterial map={walnutTex} roughness={0.82} flatShading />
          </mesh>
          <mesh position={[0.86, 0.345, 0.05]} receiveShadow castShadow>
            <boxGeometry args={[0.46, 0.69, 1.08]} />
            <meshStandardMaterial map={walnutTex} roughness={0.82} flatShading />
          </mesh>
        </group>

        {/* INSTITUTIONAL GREEN 3-TIER METAL FILING CABINET + CABINET-TOP CLUTTER & PLANT */}
        <FilingCabinetMesh
          position={[-1.15, 0, -0.06]}
          rotation={[0, 0.08, 0]}
          lang={lang}
          lensBroken={lensBroken}
          isDeskIdle={isDeskIdle}
          drawerLocks={drawerLocks}
          openDrawers={openDrawers}
          drawerContents={drawerContents}
          dialDigits={dialDigits}
          passcodes={passcodes}
          focusedLockDrawer={
            focusTarget === 'lock_drawer_1'
              ? 1
              : focusTarget === 'lock_drawer_2'
              ? 2
              : null
          }
          onToggleDrawer={onToggleDrawer}
          onFocusLock={onFocusLock}
          onCommitDialDigit={onCommitDialDigit}
          onUnlockComplete={onUnlockComplete}
          onPickDrawerItem={onPickDrawerItem}
          onInspectPlant={onInspectPlant}
          onHoverLabel={onHoverPropChange}
        />

        {/* IMMOVABLE INTERACTABLES: FROSTED PARTITION & CRT MONITOR */}
        <FrostedPartitionMesh
          lensBroken={lensBroken}
          lang={lang}
          interactionEnabled={isDeskIdle}
          onSelect={() =>
            onSelectFocus(focusTarget === 'partition' ? 'none' : 'partition')
          }
          onHoverLabel={onHoverPropChange}
        />

        <VintageCRTMonitorMesh
          actStage={actStage}
          lensBroken={lensBroken}
          endingChoice={endingChoice}
          endingARedactedCount={endingARedactedCount}
          lang={lang}
          isFocused={focusTarget === 'monitor'}
          interactionEnabled={isDeskIdle}
          onFocusMonitor={() => onSelectFocus('monitor')}
          onExitFocus={() => onSelectFocus('none')}
          onHoverLabel={onHoverPropChange}
        />

        {/* FOCUSED VINTAGE DESK LAMP (Back-Left Desk Corner) */}
        <VintageDeskLampMesh
          position={[-0.73, 0.76, -0.35]}
          rotation={[0, 0.08, 0]}
          isOn={isDeskLampOn}
          lensBroken={lensBroken}
          brightness={brightness}
          lang={lang}
          showWorldPrompt={showWorldPrompts}
          interactionEnabled={isDeskIdle}
          onToggle={onToggleDeskLamp}
          onHoverLabel={onHoverPropChange}
        />

        {/* LOOPING-TIME DESK CALENDAR (11/13) */}
        <DeskCalendarMesh
          position={[0.56, 0.76, -0.26]}
          rotation={[0, -0.24, 0]}
          lang={lang}
          showWorldPrompt={showWorldPrompts}
          interactionEnabled={isDeskIdle}
          onInspect={onInspectCalendar}
          onHoverLabel={onHoverPropChange}
        />

        {/* 3D PNEUMATIC CHUTE RECEIVER ON RIGHT EDGE OF DESK */}
        <PneumaticChute3D
          processing={chuteProcessing}
          lang={lang}
          interactionEnabled={isDeskIdle}
          onSelect={() => onSelectFocus('desk_docs')}
          onHoverLabel={onHoverPropChange}
        />

        {/* LITTLE REED BISCUITS PACK (6/10) ON FRONT-LEFT DESK MAT */}
        {deskBiscuitsCount > 0 && (
          <group
            position={[-0.44, 0.774, 0.36]}
            rotation={[0, 0.18, 0]}
            onPointerOver={(e: ThreeEvent<PointerEvent>) => {
              if (!isDeskIdle) return;
              e.stopPropagation();
              onHoverPropChange(lang === 'zh' ? '小芦苇饼干' : 'Little Reed Biscuits');
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={(e: ThreeEvent<PointerEvent>) => {
              e.stopPropagation();
              if (isDeskIdle) onHoverPropChange(null);
              document.body.style.cursor = 'default';
            }}
            onClick={(e: ThreeEvent<MouseEvent>) => {
              if (!isDeskIdle) return;
              e.stopPropagation();
              onSelectFocus('desk_docs');
            }}
          >
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.11, 0.022, 0.076]} />
              <meshStandardMaterial color="#d8c398" roughness={0.78} flatShading />
            </mesh>
            <mesh position={[0, 0.012, -0.02]}>
              <boxGeometry args={[0.106, 0.002, 0.026]} />
              <meshStandardMaterial color="#2b425c" roughness={0.65} flatShading />
            </mesh>
          </group>
        )}

        {/* PHYSICAL FAMILY PHOTOGRAPH ON DESK MAT */}
        <group
          position={[-0.14, 0.771, 0.33]}
          rotation={[0, -0.14, 0]}
          onPointerOver={(e: ThreeEvent<PointerEvent>) => {
            if (!isDeskIdle) return;
            e.stopPropagation();
            onHoverPropChange(lang === 'zh' ? '家庭合影' : 'Family Photograph');
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={(e: ThreeEvent<PointerEvent>) => {
            e.stopPropagation();
            if (isDeskIdle) onHoverPropChange(null);
            document.body.style.cursor = 'default';
          }}
          onClick={(e: ThreeEvent<MouseEvent>) => {
            if (!isDeskIdle) return;
            e.stopPropagation();
            onSelectFocus('desk_docs');
          }}
        >
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.115, 0.004, 0.135]} />
            <meshStandardMaterial color="#dfd6c3" roughness={0.75} flatShading />
          </mesh>
          <mesh position={[0, 0.003, -0.01]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.095, 0.092]} />
            <meshStandardMaterial color="#3b332b" roughness={0.6} />
          </mesh>
          {/* Glossy black physical paint over left face */}
          <mesh position={[-0.024, 0.0038, -0.024]}>
            <cylinderGeometry args={[0.014, 0.016, 0.001, 8]} />
            <meshStandardMaterial color="#090808" roughness={0.18} metalness={0.15} />
          </mesh>
        </group>

        {/* PLACED 3D MAGNIFYING GLASS ON DESK MAT */}
        {magnifierOnDesk && (
          <group
            position={[-0.26, 0.768, 0.24]}
            rotation={[0, 0.55, 0]}
            onPointerOver={(e: ThreeEvent<PointerEvent>) => {
              if (!isDeskIdle) return;
              e.stopPropagation();
              onHoverPropChange(lang === 'zh' ? '放大镜' : 'Magnifying Glass');
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={(e: ThreeEvent<PointerEvent>) => {
              e.stopPropagation();
              if (isDeskIdle) onHoverPropChange(null);
              document.body.style.cursor = 'default';
            }}
            onClick={(e: ThreeEvent<MouseEvent>) => {
              if (!isDeskIdle) return;
              e.stopPropagation();
              onSelectFocus('desk_docs');
            }}
          >
            <MagnifyingGlassMesh />
          </group>
        )}

        {/* DESKTOP LOW-POLY CASSETTE TAPE RECORDER (Back-Right Desk Corner) */}
        <TapeRecorderMesh
          position={[0.82, 0.76, -0.32]}
          rotation={[0, -0.28, 0]}
          isTapePlaying={isTapePlaying}
          lensBroken={lensBroken}
          lang={lang}
          showWorldPrompt={showWorldPrompts}
          interactionEnabled={isDeskIdle}
          insertAnimTrigger={tapeInsertTrigger}
          onCassetteInsertComplete={onCassetteInsertComplete}
          onToggleTape={onToggleTape}
          onHoverLabel={onHoverPropChange}
        />

        {/* DESK PROPS (360° ORBIT + BOUNDED SCROLL ZOOM) */}
        <InteractableProp
          restPosition={[-0.64, 0.766, 0.1]}
          restRotation={[0, 0.28, 0]}
          showWorldPrompt={showWorldPrompts}
          inspectPosition={[0, 1.31, 1.42]}
          inspectRotation={[0.38, -0.15, 0]}
          inspectScale={1.45}
          isFocused={focusTarget === 'prop_lunchbox'}
          interactionEnabled={isDeskIdle}
          onHoverChange={(h) =>
            onHoverPropChange(
              h ? (lang === 'zh' ? '铝制便当盒' : 'Tin Lunchbox') : null
            )
          }
          onSelect={() =>
            onSelectFocus(
              focusTarget === 'prop_lunchbox' ? 'none' : 'prop_lunchbox'
            )
          }
        >
          <LunchboxMesh lensBroken={lensBroken} lang={lang} />
        </InteractableProp>

        <InteractableProp
          restPosition={[0.46, 0.766, 0.43]}
          restRotation={[0, -0.45, 0]}
          showWorldPrompt={showWorldPrompts}
          inspectPosition={[0, 1.31, 1.46]}
          inspectRotation={[0.32, -0.35, 0]}
          inspectScale={1.32}
          isFocused={focusTarget === 'prop_mug'}
          interactionEnabled={isDeskIdle}
          onHoverChange={(h) =>
            onHoverPropChange(
              h ? (lang === 'zh' ? '陶瓷马克杯' : 'Ceramic Mug') : null
            )
          }
          onSelect={() =>
            onSelectFocus(focusTarget === 'prop_mug' ? 'none' : 'prop_mug')
          }
        >
          <CoffeeMugMesh lensBroken={lensBroken} />
        </InteractableProp>

        {deskPropItems.includes('prop_stamp') && (
          <InteractableProp
            restPosition={[-0.02, 0.766, 0.44]}
            restRotation={[0, 0.25, 0]}
            showWorldPrompt={showWorldPrompts}
            inspectRotation={[0.35, -0.2, 0]}
            inspectScale={1.7}
            isFocused={focusTarget === 'prop_stamp'}
            interactionEnabled={isDeskIdle}
            onHoverChange={(h) =>
              onHoverPropChange(
                h ? (lang === 'zh' ? '归档印章' : 'Rubber Stamp') : null
              )
            }
            onSelect={() =>
              onSelectFocus(
                focusTarget === 'prop_stamp' ? 'none' : 'prop_stamp'
              )
            }
          >
            <OfficialStampMesh />
          </InteractableProp>
        )}

        {/* TRUE 3D DESK WORKBENCH: 3D PAPERS, PEN & STICKY NOTES */}
        <DeskWorkbench3D
          lang={lang}
          activeDeskFiles={activeDeskFiles}
          hasMagnifierOnDesk={false}
          isDeskIdle={isDeskIdle}
          isOverheadDocs={false}
          isMagnifierFocused={false}
          markerMode={markerMode}
          redactedTargets={redactedTargets}
          onEnterDocsFocus={() => onSelectFocus('desk_docs')}
          onFocusMagnifier={() => onSelectFocus('desk_docs')}
          onToggleMarkerMode={onToggleMarkerMode}
          onMarkTargetRedacted={onMarkTargetRedacted}
          onPenBadgeChange={onPenBadgeChange}
          onHoverLabel={onHoverPropChange}
        />
      </Canvas>
    </div>
  );
});
