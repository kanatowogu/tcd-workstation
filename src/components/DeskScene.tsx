import { ServiceBay } from './ServiceBay';
import { ElevatorCorridorRig } from './PrologueSequence';
import { GraphicCueBar, type ActionCue } from './GraphicCueBar';
import type {Kind} from '../utils/spatialGrid';
import { ContainerGrid, type Storage } from './ContainerGrid';
import { horrorEventEngine } from '../utils/horrorEventEngine';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  ActiveChuteOp,
  ActStage,
  CassetteId,
  Ch01DocId,
  CorrectionTagCard,
  CorrectionTagCategory,
  DeskFileId,
  DeskPropItemId,
  DossierRuntimeState,
  FocusTarget,
  Language,
  RedactionStroke,
  TapeDeckTransportState,
  DrawerItemId,
} from '../types';
import {
  createBasementTileTexture,
  createConcreteWallTexture,
  createDeskMatTexture,
  createMoldedFinishTexture,
  createMonitorScreenCanvasTexture,
  createNameplateTexture,
  createPartitionGlassTexture,
  createWalnutDeskTexture,
  createSplitTabletopGeometry,
  organFinish,
} from '../utils/canvasTextures';
import { createCrtHousingGeometry, DESK_TOP_Y } from '../utils/deskGeometry';
import type { DeskPaperSampler } from '../utils/deskGeometry';
import { DeskWorkbench3D } from './DeskWorkbench3D';
import { soundEngine } from '../utils/soundEngine';
import { EmployeeManualDrawer } from './EmployeeManualDrawer';
import { RetroDeskRenderer } from './RetroDeskRenderer';
import {
  CatCoffeeCanMesh,
  SeaBreezeTinMesh,
  CoffeeCoasterMesh,
  CoffeeMugMesh,
  DeskCalendarMesh,
  FilingCabinetMesh,
  InteractableProp,
  LunchboxMesh,
  OfficialStampMesh,
  VintageDeskLampMesh,
} from './InteractableProp';
import { TapeDeckCloseup3D } from './TapeDeckCloseup3D';
import { OrganicMutations3D } from './OrganicMutations3D';
import { useOrganSurface } from './useOrganSurface';

export interface DeskSceneProps {
  prologueActive?: boolean;
  reducedMotion?: boolean;
  onPrologueComplete?: () => void;
  lang: Language;
  actStage: ActStage;
  focusTarget: FocusTarget;
  isDeskIdle: boolean;
  lensBroken: boolean;
  endingChoice: 'A' | 'B' | null;
  lockedRoute?: 'A' | 'B' | null;
  mintStock: number;
  coffeeStock: number;
  coffeeSips: number;
  onDrinkCoffee: () => void;
  mintUseCount?: number;
  onUseMintTin?: (quick:boolean, index:number, slots:readonly boolean[]) => void;
  endingARedactedCount: number;
  brightness: number;
  drawerLocks: [boolean, boolean, boolean];
  openDrawers: [boolean, boolean, boolean];
  drawerContents: [DrawerItemId[], DrawerItemId[], DrawerItemId[]];
  dialDigits: Record<1 | 2, number[]>;
  passcodes: Record<1 | 2, number[]>;
  isTapePlaying: boolean;
  tapeInsertTrigger: number;
  isDeskLampOn: boolean;
  seating?: boolean;
  photoPeelAt?: number | null;
  activeDeskFiles: DeskFileId[];
  deskPropItems: DeskPropItemId[];
  magnifierOnDesk: boolean;
  deskBiscuitsCount: number;
  chuteProcessing: boolean;
  markerMode: boolean;
  redactedTargets: string[];
  screenOverlayRef: React.RefObject<HTMLDivElement>;
  onSelectFocus: (target: FocusTarget) => void;
  onToggleDrawer: (index: 0 | 1 | 2) => void;
  onFocusLock: (index: 1 | 2) => void;
  onCommitDialDigit: (drawerIdx: 1 | 2, wheelIdx: number, digit: number) => void;
  onUnlockComplete: (drawerIdx: 1 | 2) => void;
  onPickDrawerItem: (drawerIdx: 0 | 1 | 2, itemId: DrawerItemId) => void;
  onToggleTape: () => void;
  onCassetteInsertComplete: () => void;
  onInspectPlant: () => void;
  onToggleDeskLamp: () => void;
  onInspectCalendar: () => void;
  onToggleMarkerMode: () => void;
  onMarkTargetRedacted: (targetId: string) => void;
  onHoverPropChange: (label: string | null) => void;
  // Track B Chapter 01 True 3D Overhead Desk & Interactive Tape Deck Props
  redactionHistory?: Record<Ch01DocId, RedactionStroke[]>;
  onReturnTagCard?: (id:string)=>void;
  tagCards?: CorrectionTagCard[];
  dossiers?: Record<Ch01DocId, DossierRuntimeState>;
  activeChuteOp?: ActiveChuteOp;
  discoveredCassettes?: CassetteId[];
  loadedCassetteId?: CassetteId | null;
  tapeDeckLidOpen?: boolean;
  tapeTransport?: TapeDeckTransportState;
  onAddRedactionStroke?: (docId: Ch01DocId, stroke: RedactionStroke) => void;
  onUndoRedaction?: () => void;
  onDispenseTagCard?: () => void;
  onToggleTagCategory?: (cardId: string, cat: CorrectionTagCategory) => void;
  onMoveTagCard?: (
    cardId: string,
    x: number,
    y: number,
    attachedDocId: Ch01DocId | null
  ) => void;
  onDetachTagCard?: (cardId: string) => void;
  onUnpackDelivery?: () => void;
  onSaddleChange?: (occupied: boolean) => void;
  onSubmitDossier?: (docId: Ch01DocId) => boolean;
  onInspectDossier?: (docId: Ch01DocId) => void;
  sealedDossierHeld?: boolean;
  onMagnifierEvade?: () => void;
  onInspectStickyNote?: () => void;
  onEatDeskBiscuit?: (quick?: boolean) => void;
  inspecting?: import('../types').ConsumableItemId | null;
  manualOpen?: boolean;
  onOpenManual?: () => void;
  onToggleTapeLid?: () => void;
  onSelectCassette?: (id: CassetteId) => void;
  onSetTapeTransport?: (state: TapeDeckTransportState) => void;
}

function CabinetHorrorMotion({ children, focusTarget }: { children: React.ReactNode; focusTarget: FocusTarget }) {
  const cabinet = useRef<THREE.Group>(null);
  const insects = useRef<THREE.Group>(null);
  const events = useRef({ knock: -Infinity, scatter: -Infinity });
  useEffect(() => horrorEventEngine.subscribe(event => {
    if (event === 'knock' || event === 'scatter') events.current[event] = performance.now();
  }), []);
  useFrame(() => {
    const now = performance.now();
    const knock = (now - events.current.knock) / 180;
    if (cabinet.current) cabinet.current.position.x = knock < 1 ? .003 * (1 - knock) * Math.sin(knock * 25) : 0;
    if (!insects.current) return;
    const drawer = focusTarget === 'drawer_0' ? 0 : focusTarget === 'drawer_1' ? 1 : null;
    const scatter = (now - events.current.scatter - 110) / 950;
    const visible = drawer !== null && scatter >= 0 && scatter < 1;
    insects.current.visible = visible;
    if (!visible) return;
    insects.current.children.forEach((bug, index) => {
      const path = (index - 3) * .034;
      bug.position.set(-1.12 + path + scatter * path * 1.5,
        1.025 - drawer * .4 + .043 * Math.sin(Math.PI * scatter), .21 + scatter * (.28 + index * .023));
      bug.rotation.y = path * 9 + .15 * Math.sin(scatter * 50 + index);
      bug.scale.setScalar(Math.min(1, (1 - scatter) * 5));
    });
  });
  return <>
    <group ref={cabinet}>{children}</group>
    <group ref={insects} visible={false}>
      {Array.from({ length: 7 }, (_, index) => <group key={index}>
        <mesh raycast={() => null} scale={[.008, .005, .014]}><sphereGeometry args={[1, 6, 4]} /><meshStandardMaterial color="#211514" roughness={.31} /></mesh>
        <mesh raycast={() => null} position={[0, 0, .011]} scale={[.004, .003, .006]}><sphereGeometry args={[1, 5, 3]} /><meshStandardMaterial color="#504139" /></mesh>
      </group>)}
    </group>
  </>;
}

// World-space constants for the enlarged CRT screen plane.
const MONITOR_GROUP_POS: [number, number, number] = [0, 0.76, -0.24];
const SCREEN_LOCAL_Y = 0.50;
const SCREEN_LOCAL_Z = 0.165;
const SCREEN_WORLD_Y = MONITOR_GROUP_POS[1] + SCREEN_LOCAL_Y; // 1.26
const SCREEN_WORLD_Z = MONITOR_GROUP_POS[2] + SCREEN_LOCAL_Z; // -0.075
const SCREEN_W = 0.96;
const SCREEN_H = 0.566;

const CRT_VIRTUAL_W = 1024;
const CRT_VIRTUAL_H = 604;

/* ============================================================================
   CAMERA CONTROLLER: CRT HOMOGRAPHY + SNAP OVERHEAD DESK + TAPE DECK CLOSE-UP
   ============================================================================ */
const CameraController: React.FC<{
  focusTarget: FocusTarget;
  seating: boolean;
  screenOverlayRef: React.RefObject<HTMLDivElement>;
}> = ({ focusTarget, seating, screenOverlayRef }) => {
  const targetPos = useMemo(() => new THREE.Vector3(0, 1.48, 2.12), []);
  const currentLookAt = useMemo(() => new THREE.Vector3(-0.12, 0.90, -0.15), []);
  const desiredLookAt = useMemo(() => new THREE.Vector3(-0.12, 0.90, -0.15), []);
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
  const prevFocusRef = useRef<FocusTarget>(focusTarget);
  // The lens follows the point under the mouse, including at the edges.
  // Normalized offsets keep the same framing on resize. Never move a sheet.
  const reading = useRef({ scale:1, x:0, z:0, goal:1, dx:0, dz:0 });
  useEffect(()=>{
    const r=reading.current;
    Object.assign(r,{scale:1,x:0,z:0,goal:1,dx:0,dz:0});
    if (focusTarget!=='desk_docs') return;
    const canvas=gl.domElement;
    const zoom=(e:WheelEvent)=>{
      if(e.buttons || e.ctrlKey || e.metaKey || e.deltaY===0) return;
      e.preventDefault();
      const bounds=canvas.getBoundingClientRect();
      const vx=(e.clientX-bounds.left)/bounds.width-.5;
      const vz=(e.clientY-bounds.top)/bounds.height-.5;
      const next=THREE.MathUtils.clamp(r.goal*Math.exp(-THREE.MathUtils.clamp(
        e.deltaY*(e.deltaMode===0?.002:.06),-.49,.49)),1,2.65);
      const margin=(1-1/next)*.5;
      const step=1/r.goal-1/next;
      r.dx=THREE.MathUtils.clamp(r.dx+vx*step,-margin,margin);
      r.dz=THREE.MathUtils.clamp(r.dz+vz*step,-margin,margin);
      r.goal=next;
    };
    canvas.addEventListener('wheel',zoom,{passive:false});
    return ()=>canvas.removeEventListener('wheel',zoom);
  },[gl,focusTarget]);
  const settleRef = useRef(seating ? 1 : 0);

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
    const speed = Math.min(1, delta * 6.2);
    const isPropInspecting =
      focusTarget === 'prop_lunchbox' ||
      focusTarget === 'prop_mug' ||
      focusTarget === 'prop_mint_tin' ||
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
    const isTapeDeck = focusTarget === 'tape_deck';

    const swayX =
      isPropInspecting ||
      isLockFocused ||
      isDrawerInspecting ||
      isOverheadDocs ||
      isTapeDeck
        ? 0
        : focusTarget==='monitor' ? 0 : state.pointer.x * .025;
    const swayY =
      isPropInspecting ||
      isLockFocused ||
      isDrawerInspecting ||
      isOverheadDocs ||
      isTapeDeck
        ? 0
        : focusTarget==='monitor' ? 0 : state.pointer.y * .017;

    // A tall viewport must still include the top drawer and right-hand carrier.
    const lens = state.camera as THREE.PerspectiveCamera;
    const frame = state.size.width / Math.max(1, state.size.height);
    // Pull back with a longer lens for the desk. A tall capsule must stay in
    // shot without shrinking all three sheets to make room for its parallax.
    const deskSpan = Math.max(.745, 1.678 / frame);
    const r=reading.current;
    const blend=1-Math.exp(-delta*23);
    r.x+=(r.dx-r.x)*blend;
    r.z+=(r.dz-r.z)*blend;
    r.scale=Math.abs(r.goal-r.scale)<.0001?r.goal:r.scale+(r.goal-r.scale)*blend;
    const fov = isOverheadDocs ? THREE.MathUtils.radToDeg(2*Math.atan(deskSpan / (3.32*r.scale)))
      : isDrawerInspecting ? THREE.MathUtils.clamp(2*Math.atan(.25 / (.579 * frame))*180/Math.PI,43,76)
      : focusTarget==='none' ? THREE.MathUtils.clamp(2*Math.atan(.606 / frame)*180/Math.PI,42,81) : 42;
    if (lens.fov !== fov) { lens.fov=fov; lens.updateProjectionMatrix(); }
    const fovRad =
      ((state.camera as THREE.PerspectiveCamera).fov * Math.PI) / 180;
    const halfTan = Math.tan(fovRad / 2);
    const aspect = state.size.width / Math.max(1, state.size.height);

    if (focusTarget === 'monitor') {
      const distV = SCREEN_H / 0.88 / (2 * halfTan);
      const distH = SCREEN_W / 0.90 / (2 * halfTan * aspect);
      const dist = Math.max(distV, distH);

      targetPos.set(
        swayX * 0.02,
        SCREEN_WORLD_Y - 0.02 + swayY * 0.015,
        SCREEN_WORLD_Z + dist
      );
      desiredLookAt.set(
        swayX * 0.012,
        SCREEN_WORLD_Y - 0.02 + swayY * 0.012,
        SCREEN_WORLD_Z
      );
    } else if (focusTarget === 'lock_drawer_1') {
      // Orthogonal to cabinet's 0.08 rad Y-rotation at 0.185m distance
      targetPos.set(-1.106, 0.585, 0.432);
      desiredLookAt.set(-1.124, 0.585, 0.248);
    } else if (focusTarget === 'lock_drawer_2') {
      targetPos.set(-1.106, 0.185, 0.432);
      desiredLookAt.set(-1.124, 0.185, 0.248);
    } else if (isDrawerInspecting) {
      // Look past the lip at the entire tray. The front row holds the clues.
      const level = focusTarget === 'drawer_0' ? 1.04 : focusTarget === 'drawer_1' ? .64 : .24;
      targetPos.set(-1.073, level+.452, .574);
      desiredLookAt.set(-1.111, level-.115, .462);
    } else if (focusTarget === 'desk_docs') {
      const x=.002+r.x*deskSpan*frame;
      const z=.33+r.z*deskSpan;
      targetPos.set(x, DESK_TOP_Y + 1.66, z+.0001);
      desiredLookAt.set(x, DESK_TOP_Y, z);
    } else if (focusTarget === 'tape_deck') {
      // Tactile angled close-up framing BOTH the multi-cassette tape deck AND the side cassette rack
      targetPos.set(0.62, 1.255, 0.14);
      desiredLookAt.set(0.73, 0.875, -0.30);
    } else if (focusTarget === 'partition') {
      targetPos.set(swayX * 0.25, 1.66 + swayY * 0.2, 0.55);
      desiredLookAt.set(swayX * 0.2, 1.64 + swayY * 0.15, -0.82);
    } else {
      targetPos.set(swayX, 1.50 + swayY, 2.34);
      desiredLookAt.set(-0.12 + swayX * 1.15, 0.90 + swayY * 0.9, -0.15);
    }

    // Snap immediately when entering/leaving overhead desk_docs behind App's 0.15s blink-cut
    const snapNow =
      prevFocusRef.current !== focusTarget &&
      (focusTarget === 'desk_docs' || prevFocusRef.current === 'desk_docs');
    prevFocusRef.current = focusTarget;

    if (focusTarget === 'none' && (seating || settleRef.current > 0)) {
      settleRef.current = seating ? 1 : Math.max(0, settleRef.current - delta / 0.2);
      state.camera.position.copy(targetPos);
      state.camera.position.y += 0.026 * settleRef.current ** 2;
      currentLookAt.copy(desiredLookAt);
    } else if (snapNow || isOverheadDocs) {
      state.camera.position.copy(targetPos);
      currentLookAt.copy(desiredLookAt);
    } else {
      state.camera.position.lerp(targetPos, speed);
      currentLookAt.lerp(desiredLookAt, speed);
    }
    state.camera.lookAt(currentLookAt);

    // Project all 4 world corners of the 3D CRT plane -> exact CSS matrix3d homography
    const overlayEl = screenOverlayRef.current;
    if (overlayEl) {
      const hideOverlay =
        isPropInspecting ||
        isLockFocused ||
        isDrawerInspecting ||
        isOverheadDocs ||
        isTapeDeck ||
        focusTarget === 'partition';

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
    gl.toneMappingExposure = 1.0 * brightness;
  }, [gl, brightness]);

  return null;
};

/* ============================================================================
   LIGHTING RIG
   ============================================================================ */
const OfficeAndDiscoLighting: React.FC<{
  lensBroken: boolean;
  endingChoice: 'A' | 'B' | null;
  lockedRoute?: 'A' | 'B' | null;
  mintUseCount?: number;
  onUseMintTin?: () => void;
  endingARedactedCount: number;
  actStage: ActStage;
  isOverheadDocs: boolean;
}> = ({
  lensBroken,
  endingChoice,
  lockedRoute = null,
  mintUseCount = 0,
  onUseMintTin,
  endingARedactedCount,
  actStage,
  isOverheadDocs,
}) => {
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
  const overheadIntensity = isOverheadDocs ? 1.8 : 2.2;
  const isS3A = actStage >= 3 && endingChoice === 'A';
  const warmFluorescent = actStage >= 3 && endingChoice === 'B';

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
          overheadSpotRef.current.intensity = glitch ? 0.35 : overheadIntensity;
          return;
        }
      }
      overheadSpotRef.current.intensity = THREE.MathUtils.lerp(
        overheadSpotRef.current.intensity,
        overheadIntensity,
        1 - Math.exp(-delta * 4)
      );
    }
  });

  return (
    <>
      {isOverheadDocs && <pointLight position={[.04, DESK_TOP_Y+.85,.30]} color="#ffd6a0" intensity={.38} distance={1.9} />}
      <ambientLight
        intensity={isOverheadDocs ? 0.50 : isS3A ? 0.28 : 0.36}
        color={warmFluorescent ? '#ffd9a8' : isS3A ? '#6c929e' : '#cfd8cc'}
      />
      <hemisphereLight
        color={isS3A ? '#1e3e48' : '#c6d2c4'}
        groundColor={isS3A ? '#261414' : '#2a221b'}
        intensity={isS3A ? 0.34 : isOverheadDocs ? 0.22 : 0.26}
      />
      {isS3A && (
        <>
          {/* Deep cool cyan-slate back-wall rim for atmospheric depth & silhouette separation */}
          <pointLight position={[0.05, 2.05, -1.52]} color="#3a6e7d" intensity={1.3} distance={5.4} decay={1.5} />
          {/* Warm amber left-flank edge light raking across filing cabinet & left wall organisms */}
          <pointLight position={[-1.85, 1.55, 0.15]} color="#df923c" intensity={1.15} distance={4.8} decay={1.5} />
          {/* Crimson-amber right-flank rim light carving right-wall tendrils & desk silhouette */}
          <pointLight position={[1.75, 1.42, -0.25]} color="#a62f3e" intensity={1.05} distance={4.6} decay={1.5} />
          {/* Low crimson under-desk accent */}
          <pointLight position={[0.3, 0.22, 0.45]} color="#7d2030" intensity={0.62} distance={2.6} decay={1.6} />
        </>
      )}
      <pointLight
        position={[0.21, 1.77, 1.18]}
        color={isS3A ? '#9ebec4' : '#d4e0d0'}
        intensity={isOverheadDocs ? 0.35 : isS3A ? 0.42 : 0.55}
        distance={4.0}
        decay={1.5}
      />

      {/* Overhead Office Fluorescent (Act 1-2) vs Clinical Cyan-Amber (S3-A) vs Warm Cozy Glow (S3-B) */}
      <spotLight
        ref={overheadSpotRef}
        position={[0.1, 2.68, 0.32]}
        angle={0.98}
        penumbra={0.55}
        intensity={overheadIntensity}
        decay={1.4}
        distance={7.5}
        color={warmFluorescent ? '#ffd89c' : isS3A ? '#b2ced0' : '#d8e4d4'}
        castShadow
        shadow-bias={-0.00015}
        shadow-normalBias={0.004}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />

      {/* Warm Desk Lamp Glow from Adjacent Desk #209 Behind Frosted Partition */}
      <pointLight
        position={[-0.25, 1.65, -1.15]}
        intensity={isOverheadDocs ? 0.65 : isS3A ? 1.1 : 0.95}
        distance={3.5}
        decay={1.6}
        color={isS3A ? '#e09a52' : '#f0c982'}
      />

      {/* Dedicated Subtle Front Fill Light on Filing Cabinet so Brass/Iron Padlocks Catch Clear Rim Light */}
      {!isOverheadDocs && (
        <pointLight
          position={[-0.95, 0.72, 0.88]}
          color={warmFluorescent ? '#ffdcb0' : isS3A ? '#c89b6a' : '#dce6d8'}
          intensity={isS3A ? 0.46 : 0.52}
          distance={2.6}
          decay={1.5}
        />
      )}

      {/* S3-B Warm Euphoric Golden-Rose Atmosphere (fills both left & right side rooms) */}
      {actStage >= 3 && endingChoice === 'B' && (
        <group position={[0, 2.05, 0.25]}>
          <pointLight
            position={[1.35, -0.25, 0.25]}
            color="#ffbf9e"
            intensity={isOverheadDocs ? 0.45 : 1.35}
            distance={5.8}
          />
          <pointLight
            position={[-1.45, -0.20, 0.30]}
            color="#ffd89c"
            intensity={isOverheadDocs ? 0.45 : 1.25}
            distance={5.8}
          />
        </group>
      )}
    </>
  );
};

/* ============================================================================
   VINTAGE CRT MONITOR (#302)
   ============================================================================ */
const VintageCRTMonitorMesh: React.FC<{
  actStage: ActStage;
  lensBroken: boolean;
  endingChoice: 'A' | 'B' | null;
  lockedRoute?: 'A' | 'B' | null;
  endingARedactedCount: number;
  lang: Language;
  isFocused: boolean;
  isOverheadDocs: boolean;
  interactionEnabled: boolean;
  onFocusMonitor: () => void;
  onExitFocus: () => void;
  onHoverLabel?: (label: string | null) => void;
}> = ({
  actStage,
  lensBroken,
  endingChoice,
  lockedRoute = null,
  endingARedactedCount,
  lang,
  isFocused,
  isOverheadDocs,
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
  const housingTex = useMemo(() => createMoldedFinishTexture(), []);
  const finish = organFinish(actStage, lockedRoute ?? endingChoice);
  const changedHousing = finish === 'rot' || finish === 'bloom';
  const housingMaps = useOrganSurface('crt', finish);
  const housingGeometry = useMemo(
    () => createCrtHousingGeometry(SCREEN_W, SCREEN_H, SCREEN_LOCAL_Y, finish), [finish]
  );
  useEffect(() => () => screenTex.dispose(), [screenTex]);
  useEffect(() => () => {
    nameplateTex.dispose();
    housingTex.dispose();
  }, [housingTex, nameplateTex]);
  useEffect(() => () => housingGeometry.dispose(), [housingGeometry]);

  return (
    <group
      visible={!isOverheadDocs} position={MONITOR_GROUP_POS}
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
      <mesh position={[0, 0.019, -0.045]} castShadow receiveShadow>
        <cylinderGeometry args={[0.218, 0.238, 0.038, 8]} />
        <meshStandardMaterial color={changedHousing ? "#a48a77" : "#45463e"} map={housingTex} roughness={changedHousing ? 0.78 : 0.64} {...housingMaps} bumpScale={0.013} flatShading />
      </mesh>
      <mesh position={[0, 0.086, -0.05]} castShadow>
        <cylinderGeometry args={[0.112, 0.151, 0.106, 10]} />
        <meshStandardMaterial color={changedHousing ? "#ad8883" : "#383a33"} map={housingTex} roughness={changedHousing ? 0.86 : 0.66} {...housingMaps} bumpScale={0.013} flatShading />
      </mesh>
      <mesh geometry={housingGeometry} castShadow receiveShadow>
        <meshStandardMaterial
          color={changedHousing ? (hovered && !isFocused ? '#ffffff' : '#e4d2c3') : (hovered && !isFocused ? '#969181' : '#817e71')}
          map={housingTex}
          vertexColors
          roughness={changedHousing ? 1 : 0.66}
          {...housingMaps}
          bumpScale={0.012}
          flatShading
        />
      </mesh>
      <mesh position={[0, SCREEN_LOCAL_Y, SCREEN_LOCAL_Z]}>
        <planeGeometry args={[SCREEN_W, SCREEN_H]} />
        {isOverheadDocs ? (
          <meshStandardMaterial color="#161e1a" roughness={0.52} metalness={0.12} />
        ) : (
          <meshBasicMaterial map={screenTex} />
        )}
      </mesh>
      <mesh position={[-0.36, 0.157, 0.17]}>
        <planeGeometry args={[0.145, 0.032]} />
        <meshStandardMaterial
          map={nameplateTex}
          metalness={0.25}
          roughness={0.5}
        />
      </mesh>
      <mesh position={[0.34, 0.158, 0.17]}>
        <boxGeometry args={[0.195, 0.033, 0.005]} />
        <meshStandardMaterial color="#53564a" roughness={0.78} flatShading />
      </mesh>
      <mesh position={[0.39, 0.158, 0.174]}>
        <boxGeometry args={[0.013, 0.008, 0.004]} />
        <meshBasicMaterial color={lensBroken ? '#f797be' : '#89ad6e'} />
      </mesh>
      <mesh position={[0.418, 0.158, 0.176]}>
        <boxGeometry args={[0.022, 0.016, 0.01]} />
        <meshStandardMaterial color="#33352e" roughness={0.6} flatShading />
      </mesh>
      {[0.27, 0.303, 0.336].map((x) => (
        <mesh key={x} position={[x, 0.158, 0.176]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.008, 0.01, 0.01, 8]} />
          <meshStandardMaterial color="#33352e" roughness={0.6} flatShading />
        </mesh>
      ))}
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
        <meshStandardMaterial map={glassTex} emissiveMap={glassTex} emissive="#dedcc1" emissiveIntensity={lensBroken ? .03 : .48} roughness={0.47} metalness={0.1} />
      </mesh>
    </group>
  );
};

export const DeskScene: React.FC<DeskSceneProps> = React.memo(({
  prologueActive = false, reducedMotion = false, onPrologueComplete,
  lang,
  actStage,
  focusTarget,
  isDeskIdle,
  lensBroken,
  endingChoice,
  lockedRoute = null,
  mintUseCount = 0,
  mintStock,
  coffeeStock,
  coffeeSips,
  onDrinkCoffee,
  onUseMintTin,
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
  seating = false,
  photoPeelAt,
  activeDeskFiles,
  deskPropItems,
  magnifierOnDesk,
  deskBiscuitsCount,
  chuteProcessing,
  markerMode,
  redactedTargets,
  screenOverlayRef,
  onSelectFocus,
  onToggleDrawer,
  onFocusLock,
  onCommitDialDigit,
  onUnlockComplete,
  onPickDrawerItem,
  onToggleTape,
  onCassetteInsertComplete,
  onInspectPlant,
  onToggleDeskLamp,
  onInspectCalendar,
  onToggleMarkerMode,
  onMarkTargetRedacted,
  onHoverPropChange: reportLabel,
  // New Track B Props
  redactionHistory,
  tagCards,
  dossiers,
  activeChuteOp,
  discoveredCassettes,
  loadedCassetteId,
  tapeDeckLidOpen,
  tapeTransport,
  onAddRedactionStroke,
  onUndoRedaction,
  onDispenseTagCard,
  onToggleTagCategory,
  onReturnTagCard, onMoveTagCard,
  onDetachTagCard,
  onUnpackDelivery,
  onSaddleChange,
  onSubmitDossier,
  onInspectDossier,
  sealedDossierHeld,
  onMagnifierEvade,
  onInspectStickyNote,
  onEatDeskBiscuit,
  manualOpen,
  inspecting,
  onOpenManual,
  onToggleTapeLid,
  onSelectCassette,
  onSetTapeTransport,
}) => {
  const previousFocus = useRef(focusTarget);
  const [mugTurn, setMugTurn] = useState(0);
  useEffect(() => {
    const previous = previousFocus.current;
    previousFocus.current = focusTarget;
    if (actStage >= 2 && focusTarget === 'none' && (previous === 'monitor' || previous === 'desk_docs')) {
      setMugTurn(turn => (turn + 1) % 3);
    }
  }, [actStage, focusTarget]);
  const walnutTex = useMemo(() => createWalnutDeskTexture(), []);
  const deskMatTex = useMemo(() => createDeskMatTexture(), []);
  const concreteTex = useMemo(() => createConcreteWallTexture(), []);
  const tileTex = useMemo(() => createBasementTileTexture(), []);

  // Fallback internal hardcover manual state if parent doesn't supply onOpenManual
  const [internalManualOpen, setInternalManualOpen] = useState(false);

  const showWorldPrompts = focusTarget === 'none';
  const effectiveRoute: 'neutral' | 'A' | 'B' = lockedRoute ?? endingChoice ?? 'neutral';
  const finish = organFinish(actStage, effectiveRoute);
  const tabletopMaps = useOrganSurface('walnut', finish === 'seep' ? 'clean' : finish);
  const deskPedestalMaps = useOrganSurface('desk-panel', finish === 'seep' ? 'clean' : finish);
  const upperDeskDrawerMaps = useOrganSurface('desk-panel', finish === 'seep' ? 'clean' : finish, 1);
  const lowerDeskDrawerMaps = useOrganSurface('desk-panel', finish === 'seep' ? 'clean' : finish, 2);
  const blotterMaps = useOrganSurface('blotter', finish);
  const tabletopGeometry = useMemo(() => {
    const slab = finish === 'rot' || finish === 'bloom'
      ? createSplitTabletopGeometry(finish) : new THREE.BoxGeometry(1.96, .07, 1.2, 120, 1, 72);
    // Cut both skins under the flange, retaining UVs and campaign fissures.
    const index = slab.index!, pos = slab.attributes.position, keep: number[] = [];
    for (let i=0; i<index.count; i+=3) {
      const tri = [index.getX(i), index.getX(i+1), index.getX(i+2)];
      if (tri.every(v => Math.hypot(pos.getX(v)-.64,pos.getZ(v)-.24) > .052)) keep.push(...tri);
    }
    slab.setIndex(keep);
    slab.clearGroups();
    return slab;
  }, [finish]);
  useEffect(() => () => tabletopGeometry.dispose(), [tabletopGeometry]);
  const paperSurface = useRef<DeskPaperSampler | null>(null);
  const isPropInspecting =
    focusTarget === 'prop_lunchbox' ||
    focusTarget === 'prop_mug' ||
    focusTarget === 'prop_mint_tin' ||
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
  const isTapeDeckFocused = focusTarget === 'tape_deck';

  // Keep R3F frameloop permanently 'always' so setFrameloop never resets clock.elapsedTime to 0
  // (resetting elapsedTime broke RetroDeskRenderer's S3-A LUT lerp on monitor exit and blanked the 3D scene).

  const effectiveChuteOp: ActiveChuteOp =
    activeChuteOp !== undefined
      ? activeChuteOp
      : chuteProcessing
      ? { kind: 'submission', docId: 'd101' }
      : null;

  const effectiveCassettes: CassetteId[] =
    discoveredCassettes && discoveredCassettes.length > 0
      ? discoveredCassettes
      : ['tape_handover', 'tape_ambient'];

  const effectiveLoadedCassette: CassetteId | null =
    loadedCassetteId !== undefined ? loadedCassetteId : 'tape_handover';

  const effectiveTapeTransport: TapeDeckTransportState =
    tapeTransport ?? (isTapePlaying ? 'playing' : 'stopped');

  const [cue, setCue] = useState<ActionCue | null>(null);
  function onHoverPropChange(label: string | null, action: ActionCue = 'inspect') {
    reportLabel(label);
    setCue(label ? action : null);
  }
  const [stack,setStack]=useState<Kind[]>([])
  const container=stack[stack.length-1]??null
  const [grid,publish]=useState<Storage|null>(null)
  const open = (kind: Kind | null) => {
    if (kind && stack.includes(kind)) { setStack(old => [...old.filter(k=>k!==kind),kind]); return; }
    if (kind === 'mints') soundEngine.playTinSlide();
    else if (kind === 'capsule') soundEngine.playKeyClick();
    else if (kind === 'biscuits') soundEngine.playWrapperOpen();
    else if (kind) soundEngine.playPaperRustle();
    setStack(old => kind ? [...old.filter(k => k !== kind), kind] : []);
  };
  useEffect(() => { if (container) setCue(null); }, [container]);
  const close=(kind:Kind)=>setStack(old=>old.filter(k=>k!==kind))
  useEffect(()=>{
    function esc(e:KeyboardEvent){
      if(container&&e.key==='Escape'){e.stopImmediatePropagation();e.preventDefault();close(container)}
    }
    window.addEventListener('keydown',esc,true)
    return ()=>window.removeEventListener('keydown',esc,true)
  },[container])
  const [mintSlots, takeMint] = useTray(mintStock);
  const [biscuitSlots, takeBiscuit] = useTray(deskBiscuitsCount);
  const blocked = internalManualOpen || !!manualOpen || !!inspecting;
  useEffect(() => { setCue(null); open(null); }, [blocked, focusTarget, actStage]);
  const handleOpenManual = () => {
    if (onOpenManual) {
      onOpenManual();
    } else {
      setInternalManualOpen(true);
    }
  };

  return (
    <div
      className="three-canvas-container"
      style={{ pointerEvents: prologueActive ? 'none' : 'auto' }}
      onContextMenu={(e) => {
        e.preventDefault();

        if (container) { close(container); return; }
        if (internalManualOpen) {
          setInternalManualOpen(false);
          return;
        }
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
        style={{ pointerEvents: prologueActive ? 'none' : 'auto' }}
        frameloop="always"
        shadows={{ type: THREE.PCFShadowMap }}
        dpr={[1, 1.5]}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        camera={{ fov: 42, position: [0, 1.48, 2.12], near: 0.05, far: 20 }}
      >
        <RetroDeskRenderer
          monitor={focusTarget === 'monitor'}
          cacheIdleShadows={(actStage >= 3 && isDeskIdle) || focusTarget === 'monitor' || isOverheadDocs}
          mode={isOverheadDocs || focusTarget === 'monitor' ? 'reading' : isDeskIdle ? 'rest' : 'detail'}
          stage={actStage}
          routeTone={effectiveRoute}
        />
        <color
          attach="background"
          args={[
            actStage >= 3 && effectiveRoute === 'B'
              ? '#1e1115'
              : actStage >= 3 && effectiveRoute === 'A'
              ? '#091217'
              : '#151816',
          ]}
        />
        <fogExp2
          attach="fog"
          args={[
            actStage >= 3 && effectiveRoute === 'B'
              ? '#2c1722'
              : actStage >= 3 && effectiveRoute === 'A'
              ? '#0a141a'
              : '#151816',
            actStage >= 3 && effectiveRoute === 'A' ? 0.062
              : actStage >= 3 && effectiveRoute === 'B' ? 0.055
              : actStage >= 3 ? 0.095 : 0.085,
          ]}
        />

        <ExposureController brightness={brightness} />
        {prologueActive && !reducedMotion ? (
          <ElevatorCorridorRig onPrologueComplete={onPrologueComplete} />
        ) : (
          <CameraController
            focusTarget={focusTarget}
            seating={seating}
            screenOverlayRef={screenOverlayRef}
          />
        )}
        <OfficeAndDiscoLighting
          lensBroken={lensBroken}
          endingChoice={effectiveRoute === 'neutral' ? null : effectiveRoute}
          endingARedactedCount={endingARedactedCount}
          actStage={actStage}
          isOverheadDocs={isOverheadDocs}
        />

        {/* Subtle Inspection Key Light when Holding 3D Prop */}
        {isPropInspecting && (
          <pointLight
            position={[0.15, 1.58, 1.98]}
            intensity={0.75}
            distance={2.2}
            decay={1.6}
            color="#fff1d6"
          />
        )}

        {/* Warm Key Light Over Tape Deck & Cassette Rack Close-Up */}
        {isTapeDeckFocused && (
          <pointLight
            position={[0.68, 1.32, 0.04]}
            intensity={0.85}
            distance={1.8}
            decay={1.6}
            color="#ffe8c6"
          />
        )}

        {/* Soft Raking Metallic Light when Dialing Padlock */}
        {isLockFocused && (
          <pointLight
            position={[
              -1.02,
              focusTarget === 'lock_drawer_1' ? 0.73 : 0.33,
              0.52,
            ]}
            intensity={0.55}
            distance={1.1}
            decay={1.6}
            color="#ffebc8"
          />
        )}

        {/* Top-Down Interior Fill Light when Inspecting Open Drawer */}
        {isDrawerInspecting && (
          <pointLight
            position={[
              -1.02,
              (focusTarget === 'drawer_0' ? 0.94 : focusTarget === 'drawer_1' ? 0.54 : 0.14) + 0.52,
              0.62,
            ]}
            intensity={0.42}
            distance={1.5}
            decay={1.6}
            color="#f5ead4"
          />
        )}

        {/* GROUNDED BASEMENT ROOM ENCLOSURE */}
        <group>
          <mesh
            position={[0, 0, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            receiveShadow
          >
            <planeGeometry args={[8, 7]} />
            <meshStandardMaterial
              map={tileTex}
              color={
                actStage >= 3 && effectiveRoute === 'A'
                  ? '#5c7076'
                  : lensBroken
                  ? '#4a3438'
                  : '#ffffff'
              }
              roughness={0.88}
            />
          </mesh>
          <mesh position={[0, 1.65, -1.78]} receiveShadow>
            <planeGeometry args={[8, 3.6]} />
            <meshStandardMaterial
              map={concreteTex}
              color={
                actStage >= 3 && effectiveRoute === 'A'
                  ? '#687f86'
                  : lensBroken
                  ? '#5e3c40'
                  : '#b8bfb4'
              }
              roughness={0.92}
            />
          </mesh>
          <mesh
            position={[-2.25, 1.65, 0.2]}
            rotation={[0, Math.PI / 2, 0]}
            receiveShadow
          >
            <planeGeometry args={[6, 3.6]} />
            <meshStandardMaterial
              map={concreteTex}
              color={
                actStage >= 3 && effectiveRoute === 'A'
                  ? '#60767d'
                  : lensBroken
                  ? '#58373b'
                  : '#aeb5aa'
              }
              roughness={0.92}
            />
          </mesh>
          <mesh
            position={[2.35, 1.65, 0.2]}
            rotation={[0, -Math.PI / 2, 0]}
            receiveShadow
          >
            <planeGeometry args={[6, 3.6]} />
            <meshStandardMaterial
              map={concreteTex}
              color={
                actStage >= 3 && effectiveRoute === 'A'
                  ? '#60767d'
                  : lensBroken
                  ? '#58373b'
                  : '#aeb5aa'
              }
              roughness={0.92}
            />
          </mesh>
          <group position={[0.05, 2.75, 0.2]} visible={!isOverheadDocs}>
            <mesh>
              <boxGeometry args={[1.15, 0.05, 0.22]} />
              <meshStandardMaterial color="#3a3f3a" roughness={0.6} flatShading />
            </mesh>
            <mesh position={[0, -0.028, 0]}>
              <boxGeometry args={[1.05, 0.012, 0.14]} />
              <meshBasicMaterial
                color={
                  actStage >= 3 && effectiveRoute === 'A'
                    ? '#c6e2e4'
                    : lensBroken
                    ? '#ffd48a'
                    : '#eef5e8'
                }
              />
            </mesh>
          </group>
        </group>

        {/* STATIC 3D WALNUT DESK & TEXTURED ARCHIVAL LEATHER DESK MAT */}
        <group>
          {/* Main Walnut Desk Tabletop: x in [-0.84, +1.12], z in [-0.55, +0.65] */}
          <mesh position={[0.14, 0.725, 0.05]} receiveShadow castShadow geometry={tabletopGeometry}>
            <meshStandardMaterial
              map={walnutTex}
              roughness={tabletopMaps ? 1 : 0.62}
              {...tabletopMaps}
              bumpScale={0.016}
              metalness={0.08}
              flatShading
            />
          </mesh>
          <mesh position={[0.14, 0.733, 0.65]} receiveShadow>
            <boxGeometry args={[1.96, 0.034, 0.008]} />
            <meshStandardMaterial map={walnutTex} color={tabletopMaps ? "#e1bca8" : "#bfa388"} roughness={tabletopMaps ? 1 : 0.67} {...tabletopMaps} bumpScale={0.009} />
          </mesh>

          {/* UNIFIED WORN DARK-GREEN ARCHIVAL LEATHER BLOTTER */}
          <group
            onPointerOver={(e: ThreeEvent<PointerEvent>) => {
              if (!isDeskIdle) return;
              e.stopPropagation();
              onHoverPropChange(lang === 'zh' ? '档案工作台' : 'Archive Workbench');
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
            {/* Subtle dark leather stitched backing bevel (top = 0.762) */}
            <mesh position={[0.04, 0.761, 0.30]} receiveShadow>
              <boxGeometry args={[1.216, 0.002, 0.576]} />
              <meshStandardMaterial color="#121813" roughness={0.92} flatShading />
            </mesh>
            {/* Single worn dark-green archival leather blotter (top = 0.7658 <= 0.766, below DESK_TOP_Y = 0.768) */}
            <mesh position={[0, 0.763, .314]} receiveShadow>
              <boxGeometry args={[1.22, 0.0056, .658]} />
              <meshStandardMaterial
                map={deskMatTex}
                roughness={blotterMaps ? 1 : 0.82}
                {...blotterMaps}
                bumpScale={0.004}
              />
            </mesh>
          </group>

          {/* Left & Right Desk Drawer Pedestals */}
          <mesh position={[-0.64, 0.345, 0.05]} receiveShadow castShadow>
            <boxGeometry args={[0.42, 0.69, 1.08]} />
            <meshStandardMaterial map={walnutTex} roughness={0.82} {...deskPedestalMaps} bumpScale={0.005} flatShading />
          </mesh>
          <mesh position={[0.86, 0.345, 0.05]} receiveShadow castShadow>
            <boxGeometry args={[0.46, 0.69, 1.08]} />
            <meshStandardMaterial map={walnutTex} roughness={0.82} {...deskPedestalMaps} bumpScale={0.005} flatShading />
          </mesh>
          {[-0.64, 0.86].map((x) => (
            <group key={x} position={[x, 0, 0.597]}>
              {[0.20, 0.48].map((y) => (
                <group key={y} position={[0, y, 0]}>
                  <mesh receiveShadow>
                    <boxGeometry args={[0.38, 0.255, 0.023]} />
                    <meshStandardMaterial map={walnutTex} color={deskPedestalMaps ? '#e0b8a9' : '#bda688'}
                      roughness={0.74} {...(y > 0.3 ? upperDeskDrawerMaps : lowerDeskDrawerMaps)} bumpScale={0.005} />
                  </mesh>
                  <mesh position={[0, 0.064, 0.028]}>
                    <boxGeometry args={[0.114, 0.017, 0.036]} />
                    <meshStandardMaterial color="#414039" metalness={0.45} roughness={0.53} />
                  </mesh>
                </group>
              ))}
            </group>
          ))}
        </group>

        {/* INSTITUTIONAL GREEN 3-TIER METAL FILING CABINET (POPULATED DRAWER #1) */}
        <CabinetHorrorMotion focusTarget={focusTarget}>
          <FilingCabinetMesh
            inspecting={focusTarget === 'drawer_0' ? 0 : focusTarget === 'drawer_1' ? 1 : focusTarget === 'drawer_2' ? 2 : null}
            suggestDrawer={actStage === 1 && dossiers?.d101.status === 'approved' && drawerContents[0].some(id=>id==='file02'||id==='file03')}
            position={[-1.15, 0, -0.06]}
            rotation={[0, 0.08, 0]}
            lang={lang}
            lensBroken={lensBroken}
            actStage={actStage}
            route={effectiveRoute}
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
        </CabinetHorrorMotion>

        {/* IMMOVABLE INTERACTABLES: FROSTED PARTITION & CRT MONITOR */}
        <ServiceBay warm={effectiveRoute==='B'} />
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
          lockedRoute={lockedRoute}
          lensBroken={lensBroken}
          endingChoice={endingChoice}
          endingARedactedCount={endingARedactedCount}
          lang={lang}
          isFocused={focusTarget === 'monitor'}
          isOverheadDocs={isOverheadDocs}
          interactionEnabled={isDeskIdle}
          onFocusMonitor={() => {
            soundEngine.playLampSwitch();
            onSelectFocus('monitor');
          }}
          onExitFocus={() => onSelectFocus('none')}
          onHoverLabel={onHoverPropChange}
        />

        {/* FOCUSED VINTAGE DESK LAMP (Back-Left Desk Corner, Living Cursor-Tracking in S3-B) */}
        <VintageDeskLampMesh
          position={[-0.78, 0.76, -0.34]}
          rotation={[0, 0.10, 0]}
          isOn={isDeskLampOn}
          isOverheadDocs={isOverheadDocs}
          actStage={actStage}
          route={effectiveRoute}
          lang={lang}
          showWorldPrompt={showWorldPrompts}
          interactionEnabled={isDeskIdle}
          onToggle={() => {
            soundEngine.playLampSwitch();
            onToggleDeskLamp();
          }}
          onHoverLabel={onHoverPropChange}
        />

        {/* v4.0 REAL 3D PS1 SMOOTH-SHADED ORGANIC HORROR & S3-B DISGUSTINGLY BEAUTIFUL MUTATIONS */}
        <OrganicMutations3D
          actStage={actStage}
          route={effectiveRoute}
          deskLampOn={isDeskLampOn}
          paper={paperSurface}
          pointerEnabled={isDeskIdle}
        />

        {/* 2583 DESK CALENDAR (NOV 2583 · DAY 13 CIRCLED IN RED INK — CLEAR OF ENLARGED CRT BEZEL) */}
        {!isOverheadDocs && <DeskCalendarMesh
          position={[.982, .76, -.105]}
          rotation={[0, -0.26, 0]}
          lang={lang}
          showWorldPrompt={showWorldPrompts}
          interactionEnabled={isDeskIdle}
          onInspect={onInspectCalendar}
          onHoverLabel={onHoverPropChange}
        />}

        {/* INTERACTIVE MULTI-CASSETTE TAPE DECK + SIDE RACK (Back-Right Desk Corner) */}
        <group position={[.82,.76,-.34]} rotation-y={-.28}>
          <mesh position={[-.067,.069,0]} castShadow receiveShadow>
            <boxGeometry args={[.448,.012,.221]}/>
            <meshStandardMaterial map={walnutTex} roughness={.72}/>
          </mesh>
          {[-.265,-.015,.135].map(x=><mesh key={x} position={[x,.0315,0]} castShadow>
            <boxGeometry args={[.014,.063,.20]}/>
            <meshStandardMaterial color="#434641" metalness={.23} roughness={.5}/>
          </mesh>)}
          <mesh position={[-.066,.034,-.09]}>
            <boxGeometry args={[.41,.054,.009]}/>
            <meshStandardMaterial color="#302a21"/>
          </mesh>
        </group>
        <TapeDeckCloseup3D
          position={[0.82, 0.835, -0.34]}
          rotation={[0, -0.28, 0]}
          lang={lang}
          lensBroken={lensBroken}
          isDeskIdle={isDeskIdle}
          isFocused={isTapeDeckFocused}
          discoveredCassettes={effectiveCassettes}
          loadedCassetteId={effectiveLoadedCassette}
          tapeDeckLidOpen={Boolean(tapeDeckLidOpen)}
          tapeTransport={effectiveTapeTransport}
          insertAnimTrigger={tapeInsertTrigger}
          onFocusTapeDeck={() => onSelectFocus('tape_deck')}
          onToggleTapeLid={() => onToggleTapeLid?.()}
          onSelectCassette={(id) => onSelectCassette?.(id)}
          onSetTapeTransport={(st) => {
            if (onSetTapeTransport) {
              onSetTapeTransport(st);
            } else {
              onToggleTape();
            }
          }}
          onCassetteInsertComplete={onCassetteInsertComplete}
          onHoverLabel={onHoverPropChange}
        />

        {/* DESK PROPS (360° ORBIT + BOUNDED SCROLL ZOOM — PERIMETER FRAMING) */}
        {!isOverheadDocs && <InteractableProp
          restPosition={[-0.73, 0.766, -0.02]}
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
          onSelect={() => {
            soundEngine.playMetalLatch();
            onSelectFocus(
              focusTarget === 'prop_lunchbox' ? 'none' : 'prop_lunchbox'
            );
          }}
        >
          <LunchboxMesh lensBroken={lensBroken} lang={lang} />
        </InteractableProp>}

        {/* ZONE 4 (OUTER PERIMETER): LIFE SUPPLIES — MUG, COFFEE CAN & MINT TIN (CLEAR OF WORKFLOW) */}
        {/* Independent Cork Coaster stays grounded on desk while Ceramic Mug lifts cleanly */}
        <CoffeeCoasterMesh
          lensBroken={lensBroken}
          actStage={actStage}
          route={effectiveRoute}
          position={[0.98, 0.762, 0.47]}
          rotation={[0, -0.45, 0]}
        />
        {inspecting !== 'item_coffee' && <InteractableProp
          restPosition={[0.98, 0.772, 0.47]}
          restRotation={[0, -0.45 + mugTurn * 0.062, 0]}
          showWorldPrompt={showWorldPrompts}
          inspectPosition={[0, 1.31, 1.46]}
          inspectRotation={[0.32, -0.35, 0]}
          inspectScale={1.32}
          isFocused={focusTarget === 'prop_mug'}
          interactionEnabled={isDeskIdle || (isOverheadDocs && coffeeSips > 0)}
          onHoverChange={(h) =>
            onHoverPropChange(
              h
                ? coffeeSips > 0
                  ? lang === 'zh'
                    ? '喝一口热咖啡'
                    : 'Sip Hot Coffee'
                  : lang === 'zh'
                  ? '空陶瓷马克杯'
                  : 'Empty Ceramic Mug'
                : null
            )
          }
          onSelect={() => {
            if (coffeeSips > 0) {
              onDrinkCoffee();
            } else {
              soundEngine.playMetalLatch();
              onSelectFocus(focusTarget === 'prop_mug' ? 'none' : 'prop_mug');
            }
          }}
        >
          <CoffeeMugMesh
            lensBroken={lensBroken}
            actStage={actStage}
            route={effectiveRoute}
            fillLevel={coffeeSips / 3}
          />
        </InteractableProp>}

        {coffeeStock > 0 && (
          <group
            position={[0.98, DESK_TOP_Y, 0.04]}
            onPointerOver={(event) => {
              if (!isDeskIdle && !isOverheadDocs) return;
              event.stopPropagation();
              if (coffeeSips > 0) return;
              onHoverPropChange(lang === 'zh' ? '猫牌热咖啡罐（开罐续杯）' : 'Cat Coffee Can (Pour & Sip)');
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={() => {
              onHoverPropChange(null);
              document.body.style.cursor = 'default';
            }}
            onClick={(event) => {
              if (!isDeskIdle && !isOverheadDocs) return;
              event.stopPropagation();
              if (coffeeSips === 0) onDrinkCoffee();
            }}
          >
            <CatCoffeeCanMesh />
          </group>
        )}

        {inspecting!=='item_mints' && (actStage >= 2 || mintStock > 0) && (
          <InteractableProp
            restPosition={[.642, DESK_TOP_Y, .58]}
            restRotation={[0, Math.PI / 2, 0]}
            hoverOffset={[0, .003, 0]}
            isFocused={false}
            interactionEnabled={isDeskIdle || isOverheadDocs}
            onHoverChange={(h) =>
              onHoverPropChange(
                h
                  ? mintStock > 0
                    ? lang === 'zh'
                      ? `海风薄荷糖（余 ${mintStock} 颗）`
                      : `Sea Breeze Mints (${mintStock} left)`
                    : lang === 'zh'
                    ? '空薄荷铁盒'
                    : 'Empty Mint Tin'
                  : null, 'grid'
              )
            }
            onSelect={() => open('mints')}
          >
            <group scale={.79}>
              <SeaBreezeTinMesh
                actStage={actStage}
                route={effectiveRoute}
                mintUseCount={mintUseCount}
                remaining={mintStock}
                slots={mintSlots}
                empty={mintStock === 0}
              />
            </group>
          </InteractableProp>
        )}

        {deskPropItems.includes('prop_stamp') && (
          <InteractableProp
            restPosition={[.85, .766, .56]}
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

        {/* AUTHORITATIVE TRUE 3D CHAPTER 01 ARCHIVAL DESK WORKBENCH */}
        <DeskWorkbench3D
          container={container} open={open} close={close} publish={publish} blocked={blocked}
          key={actStage}
          lockedRoute={lockedRoute}
          paperSurface={paperSurface}
          lang={lang}
          actStage={actStage}
          photoPeelAt={photoPeelAt}
          activeDeskFiles={activeDeskFiles}
          hasMagnifierOnDesk={magnifierOnDesk}
          deskBiscuitsCount={deskBiscuitsCount}
          isDeskIdle={isDeskIdle}
          isOverheadDocs={isOverheadDocs}
          isMagnifierFocused={focusTarget === 'prop_magnifier'}
          markerMode={markerMode}
          redactedTargets={redactedTargets}
          redactionHistory={redactionHistory}
          tagCards={tagCards}
          dossiers={dossiers}
          activeChuteOp={effectiveChuteOp}
          onEnterDocsFocus={() => onSelectFocus('desk_docs')}
          onFocusMagnifier={() => onSelectFocus('desk_docs')}
          onToggleMarkerMode={onToggleMarkerMode}
          onMarkTargetRedacted={onMarkTargetRedacted}
          onHoverLabel={onHoverPropChange}
          onCue={setCue}
          onAddRedactionStroke={onAddRedactionStroke}
          onUndoRedaction={onUndoRedaction}
          onDispenseTagCard={onDispenseTagCard}
          onToggleTagCategory={onToggleTagCategory}
          onReturnTagCard={onReturnTagCard} onMoveTagCard={onMoveTagCard}
          onDetachTagCard={onDetachTagCard}
          onSubmitDossier={onSubmitDossier}
          onUnpackDelivery={onUnpackDelivery}
          onSaddleChange={onSaddleChange}
          onInspectDossier={onInspectDossier}
          sealedDossierHeld={sealedDossierHeld}
          onMagnifierEvade={onMagnifierEvade}
          onInspectStickyNote={onInspectStickyNote}
          holdingPack={inspecting==='item_biscuits'}
          onEatDeskBiscuit={() => open('biscuits')}
          onOpenManual={handleOpenManual}
        />
      </Canvas>
      <GraphicCueBar hover={cue} focus={focusTarget}
        marker={markerMode} grid={!!container} hidden={prologueActive || blocked}
        inked={Object.values(redactionHistory ?? {}).some(strokes => strokes.length > 0)}
        sent={activeChuteOp?.kind === 'submission'} />
      {!blocked && <div className="cg-host">
        {(['rack','capsule','mints','biscuits'] as const).map(kind=>stack.includes(kind)&&
          <div key={kind} style={{position:'absolute',zIndex:stack.indexOf(kind)}}>
            <ContainerGrid kind={kind} lang={lang} storage={grid} raise={()=>open(kind)} close={()=>close(kind)}
              slots={kind==='mints'?mintSlots:biscuitSlots} stage={Math.min(3,mintUseCount) as 0|1|2|3}
              consume={(i,quick)=>{
                if(kind==='mints'&&mintSlots[i]){takeMint(i);onUseMintTin?.(!!quick,i,mintSlots)}
                if(kind==='biscuits'&&biscuitSlots[i]){takeBiscuit(i);onEatDeskBiscuit?.(quick)}
              }}/>
          </div>)}
      </div>}

      {/* Fallback Slide-Out Hardcover Employee Manual (when parent doesn't supply onOpenManual) */}
      {!onOpenManual && (
        <EmployeeManualDrawer
          lang={lang}
          isOpen={internalManualOpen}
          onSetOpen={setInternalManualOpen}
          hideSpineTab
        />
      )}
    </div>
  );
});

function useTray(stock: number) {
  const [slots, setSlots] = useState(() => Array.from({length:6}, (_,i) => i < stock));
  const previous = useRef(stock);
  const selected = useRef(-1);
  useEffect(() => {
    // A pick-up is provisional. An Escape leaves the very same well full.
    const refill = stock > previous.current;
    const picked = selected.current;
    selected.current = -1;
    previous.current = stock;
    setSlots(old => {
      const occupied = old.filter(Boolean).length;
      if (!stock || !occupied) return Array.from({length:6}, (_,i) => i < stock);
      if (!refill && occupied <= stock) return old;
      if (occupied === stock+1 && old[picked]) return old.map((v,j)=>j===picked ? false : v);
      let remaining = stock, extra = stock - occupied;
      return old.map(full => full ? remaining-- > 0 : extra-- > 0);
    });
  }, [stock]);
  return [slots, (i:number) => { selected.current = i; }] as const;
}
