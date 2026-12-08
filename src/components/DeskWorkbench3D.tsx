import type { ConsumableItemId } from '../types';
import { CatCoffeeCanMesh, ReedBiscuitPackMesh, SeaBreezeTinMesh } from './InteractableProp';
import { withBase } from '../utils/withBase';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  DOSSIER_H,
  DOSSIER_W,
} from '../data/chapter01Dossiers';
import { VINTAGE_PHOTOS } from '../data/photoMaskConfig';
import {
  ActiveChuteOp,
  ActStage,
  Ch01DocId,
  Ch01RefId,
  CorrectionTagCard,
  CorrectionTagCategory,
  DeskFileId,
  DossierRuntimeState,
  Language,
  RedactionStroke,
} from '../types';
import {
  compositeFamilyPhotoCanvas,
  createArthurNoteTexture,
  createBlurredPhotoOffscreen,
  createFolderTabTexture,
  drawChiselStrokePath,
  createManualCoverTexture,
  FAMILY_PHOTO_H,
  FAMILY_PHOTO_W,
  renderCh01DossierCanvas,
  renderCh01ReferenceCanvas,
  renderFeedbackSlipCanvas,
  renderTagCardCanvas,
  TAG_CARD_CHECKBOX_REGIONS,
} from '../utils/canvasTextures';
import { soundEngine } from '../utils/soundEngine';
import { campaignDossierAt, getDeskDossier, getDeskReference, inkSpread } from '../utils/campaignDesk';

import { DESK_TOP_Y } from '../utils/deskGeometry';
import type { DeskPaperSampler } from '../utils/deskGeometry';

export interface DeskWorkbench3DProps {
  paperSurface?: React.MutableRefObject<DeskPaperSampler | null>;
  lang: Language;
  actStage: ActStage;
  photoPeelAt?: number | null;
  activeDeskFiles: DeskFileId[];
  hasMagnifierOnDesk: boolean;
  deskBiscuitsCount: number;
  isDeskIdle: boolean;
  isOverheadDocs: boolean;
  isMagnifierFocused: boolean;
  markerMode: boolean;
  redactedTargets: string[];
  redactionHistory?: Record<Ch01DocId, RedactionStroke[]>;
  tagCards?: CorrectionTagCard[];
  dossiers?: Record<Ch01DocId, DossierRuntimeState>;
  activeChuteOp?: ActiveChuteOp;
  onEnterDocsFocus: () => void;
  onFocusMagnifier: () => void;
  onToggleMarkerMode: () => void;
  onMarkTargetRedacted: (targetId: string) => void;
  onHoverLabel: (label: string | null) => void;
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
  onSubmitDossier?: (docId: Ch01DocId) => void;
  onInspectDossier?: (docId: Ch01DocId) => void;
  sealedDossierHeld?: boolean;
  onMagnifierEvade?: () => void;
  onInspectStickyNote?: () => void;
  onEatDeskBiscuit?: () => void;
  onOpenManual?: () => void;
}

type SurfaceItemKey =
  | Ch01DocId
  | Ch01RefId
  | 'arthur_note'
  | 'family_photo';

interface SurfaceItemLayout {
  x: number;
  z: number;
  w: number;
  h: number;
  order: number;
  targetY?: number;
  returnX?: number;
}

const DESK_RAY_PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), -DESK_TOP_Y);

const DOSSIER_3D_W = 0.304;
const DOSSIER_3D_H = 0.404;
const REF_3D_W = 0.304;
const REF_3D_H = 0.404;
const NOTE_3D_SIZE = 0.106;
const PHOTO_3D_W = 0.172;
const PHOTO_3D_H = 0.138;
const TAG_3D_W = 0.142;
const TAG_3D_H = 0.094;
const SLIP_3D_W = 0.132;
const SLIP_3D_H = 0.056;
const RECEIPT_POS: [number, number, number] = [0.63, DESK_TOP_Y + 0.027, 0.36];

// Fixed desk-right station coordinates (matching seated & overhead framing)
const PNEUMATIC_POS: [number, number, number] = [0.80, DESK_TOP_Y, 0.28];
const TAG_HOLDER_POS: [number, number, number] = [0.78, DESK_TOP_Y, 0.06];
const MARKER_PARK_POS: [number, number, number] = [0.63, DESK_TOP_Y, 0.47];
const MANUAL_BOOK_POS: [number, number, number] = [-0.65, DESK_TOP_Y, 0.29];

const DEFAULT_REDACTIONS: Record<Ch01DocId, RedactionStroke[]> = {
  d101: [],
  d102: [],
  d103: [],
};

const DEFAULT_DOSSIERS: Record<Ch01DocId, DossierRuntimeState> = {
  d101: { status: 'pending', attempts: 0, feedbackSlip: null },
  d102: { status: 'pending', attempts: 0, feedbackSlip: null },
  d103: { status: 'pending', attempts: 0, feedbackSlip: null },
};

const INITIAL_LAYOUT: Record<SurfaceItemKey, SurfaceItemLayout> = {
  arthur_note: { x: -0.40, z: 0.099, w: NOTE_3D_SIZE, h: NOTE_3D_SIZE, order: 2 },
  family_photo: { x: -0.39, z: 0.25, w: PHOTO_3D_W, h: PHOTO_3D_H, order: 3 },
  ref101: { x: -0.14, z: 0.28, w: REF_3D_W, h: REF_3D_H, order: 5 },
  ref102: { x: -0.14, z: 0.28, w: REF_3D_W, h: REF_3D_H, order: 4 },
  d103: { x: 0.28, z: 0.28, w: DOSSIER_3D_W, h: DOSSIER_3D_H, order: 6 },
  d102: { x: 0.28, z: 0.28, w: DOSSIER_3D_W, h: DOSSIER_3D_H, order: 7 },
  d101: { x: 0.28, z: 0.28, w: DOSSIER_3D_W, h: DOSSIER_3D_H, order: 8 },
};

const ALL_DOSSIERS: Ch01DocId[] = ['d101', 'd102', 'd103'];
const ALL_REFS: Ch01RefId[] = ['ref101', 'ref102'];
const FOLDER_TABS = {
  ref101: { label: 'REF 1', x: -0.225 },
  ref102: { label: 'REF 2', x: -0.155 },
  d101: { label: '101', x: 0.185 },
  d102: { label: '102', x: 0.255 },
  d103: { label: '103', x: 0.325 },
};
const PAPER_FACE = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 };
const CHUTE_RADIUS = 0.24;
const HAND_HEIGHT = DESK_TOP_Y + 0.044;
const SLIP_Y_OFFSET = 0.0032;
const CLIP_Y_OFFSET = 0.0052;
const MAGNIFIER_REST_Y = DESK_TOP_Y + 0.052;
const MAGNIFIER_DRAG_Y = DESK_TOP_Y + 0.058;
const HELD_MARKER_Y = DESK_TOP_Y + 0.048;
const MARKER_ROTATION = new THREE.Quaternion().setFromUnitVectors(
  new THREE.Vector3(0, 1, 0),
  new THREE.Vector3(0.38, 0.46, -0.28).normalize()
);

const isDossierKey = (key: SurfaceItemKey): key is Ch01DocId =>
  key === 'd101' || key === 'd102' || key === 'd103';

function tagCategoryAt(uv: THREE.Vector2 | undefined): CorrectionTagCategory | null {
  if (!uv) return null;
  const v = 1 - uv.y;
  return TAG_CARD_CHECKBOX_REGIONS.find(
    (box) => uv.x >= box.uMin && uv.x <= box.uMax && v >= box.vTopMin && v <= box.vTopMax
  )?.cat ?? null;
}

/* ============================================================================
   RECESSED METALLIC / BRASS PNEUMATIC TUBE STATION (Right Desk Edge)
   Replaces the old stove-chimney pipe in BOTH seated & overhead views.
   ============================================================================ */
const PneumaticStation3D: React.FC<{
  lang: Language;
  isDeskIdle: boolean;
  isOverheadDocs: boolean;
  hatchOpen: boolean;
  processing: boolean;
  delivery?: ConsumableItemId;
  onEnterDocs: () => void;
  onHoverLabel: (label: string | null) => void;
}> = ({
  lang,
  isDeskIdle,
  isOverheadDocs,
  hatchOpen,
  processing,
  delivery,
  onEnterDocs,
  onHoverLabel,
}) => {
  const [hovered, setHovered] = useState(false);
  const lidPivotRef = useRef<THREE.Group>(null);
  const stationRef = useRef<THREE.Group>(null);
  const capsule = useRef<THREE.Group>(null);
  const capsuleLid = useRef<THREE.Group>(null);
  const parcel = useRef<THREE.Group>(null);
  const deliveryStarted = useRef(0);
  const landed = useRef(false);
  useEffect(() => {
    if (!delivery) return;
    deliveryStarted.current = performance.now();
    landed.current = false;
  }, [delivery]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (delivery && capsule.current && capsuleLid.current) {
      const elapsed = (performance.now() - deliveryStarted.current) / 1000;
      const rise = THREE.MathUtils.smoothstep(elapsed, 0.22, 0.59);
      const tip = THREE.MathUtils.smoothstep(elapsed, 0.59, 0.84);
      const open = THREE.MathUtils.smoothstep(elapsed, 0.84, 1.14);
      const retract = THREE.MathUtils.smoothstep(elapsed, 1.62, 2);
      capsule.current.position.set(-0.046 * tip, -0.13 + rise * 0.18 - retract * 0.18, -0.006);
      capsule.current.rotation.z = tip * 0.73 * (1 - retract);
      capsuleLid.current.rotation.x = open * (1 - retract) * -1.8;
      if (parcel.current) {
        const tray = delivery === 'item_biscuits' ? [-0.48, 0.51]
          : delivery === 'item_coffee' ? [0.67, 0.55] : [0.77, 0.45];
        const unload = THREE.MathUtils.smoothstep(elapsed, 1.04, 1.96);
        parcel.current.visible = elapsed >= 1.04;
        parcel.current.position.set(
          THREE.MathUtils.lerp(-0.045, tray[0] - PNEUMATIC_POS[0], unload),
          (1 - unload) * 0.125 + Math.sin(Math.PI * unload) * 0.05,
          THREE.MathUtils.lerp(-0.006, tray[1] - PNEUMATIC_POS[2], unload)
        );
        parcel.current.scale.setScalar(THREE.MathUtils.lerp(0.54, 1, unload));
      }
      if (elapsed >= 0.59 && !landed.current) {
        landed.current = true;
        soundEngine.playDeliveryThud();
      }
    }
    if (lidPivotRef.current) {
      const targetRot = hatchOpen || processing ? -1.45 : 0;
      lidPivotRef.current.rotation.x = THREE.MathUtils.lerp(
        lidPivotRef.current.rotation.x,
        targetRot,
        Math.min(1, dt * 12)
      );
    }
    if (stationRef.current) {
      if (processing) {
        const t = state.clock.elapsedTime;
        stationRef.current.position.x = PNEUMATIC_POS[0] + Math.sin(t * 58) * 0.0018;
        stationRef.current.position.z = PNEUMATIC_POS[2] + Math.cos(t * 48) * 0.0018;
      } else {
        stationRef.current.position.x = PNEUMATIC_POS[0];
        stationRef.current.position.z = PNEUMATIC_POS[2];
      }
    }
  });

  return (
    <group
      ref={stationRef}
      position={PNEUMATIC_POS}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        if (!isDeskIdle && !isOverheadDocs) return;
        e.stopPropagation();
        setHovered(true);
        onHoverLabel(lang === 'zh' ? '气动投递舱' : 'Pneumatic Station');
        if (isDeskIdle) document.body.style.cursor = 'pointer';
      }}
      onPointerOut={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        setHovered(false);
        onHoverLabel(null);
        if (isDeskIdle) document.body.style.cursor = 'default';
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        if (!isDeskIdle) return;
        e.stopPropagation();
        onEnterDocs();
      }}
    >
      {/* Heavy Grounded Steel Mounting Plate Bolted Flush to Desk Surface */}
      <mesh position={[0, 0.008, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.175, 0.016, 0.205]} />
        <meshStandardMaterial
          color={hovered && isDeskIdle ? '#474e4a' : '#313734'}
          metalness={0.55}
          roughness={0.48}
          flatShading
        />
      </mesh>

      {/* Four Corner Brass Bolts */}
      {[
        [-0.072, -0.086],
        [0.072, -0.086],
        [-0.072, 0.086],
        [0.072, 0.086],
      ].map(([bx, bz], i) => (
        <mesh key={i} position={[bx, 0.018, bz]}>
          <cylinderGeometry args={[0.006, 0.006, 0.006, 6]} />
          <meshStandardMaterial color="#a68a4b" metalness={0.78} roughness={0.32} flatShading />
        </mesh>
      ))}

      {/* Angled Institutional Housing Collar */}
      <mesh position={[0, 0.026, -0.006]} castShadow receiveShadow>
        <cylinderGeometry args={[0.068, 0.078, 0.026, 12]} />
        <meshStandardMaterial color="#3c4340" metalness={0.52} roughness={0.46} flatShading />
      </mesh>

      {/* Polished Tarnished Brass Rim Collar */}
      <mesh position={[0, 0.04, -0.006]}>
        <cylinderGeometry args={[0.064, 0.068, 0.01, 12]} />
        <meshStandardMaterial
          color={hatchOpen ? '#ffcd72' : '#9c8248'}
          emissive="#ffb23f" emissiveIntensity={hatchOpen ? 1.3 : 0}
          metalness={0.78}
          roughness={0.32}
          flatShading
        />
      </mesh>

      {hatchOpen && (
        <mesh position={[0, 0.052, -0.006]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.067, 0.084, 16]} />
          <meshBasicMaterial color="#ffce79" toneMapped={false} transparent opacity={0.68} />
        </mesh>
      )}
      {delivery && (
        <group ref={capsule} position={[0, -0.13, -0.006]}>
          <mesh>
            <cylinderGeometry args={[0.043, 0.04, 0.118, 12]} />
            <meshStandardMaterial color="#8e9189" metalness={0.71} roughness={0.3} flatShading />
          </mesh>
          {[-0.051, 0.046].map((y) => (
            <mesh key={y} position={[0, y, 0]}>
              <cylinderGeometry args={[0.045, 0.045, 0.012, 12]} />
              <meshStandardMaterial color="#b18b50" metalness={0.74} roughness={0.31} flatShading />
            </mesh>
          ))}
          <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.038, 12]} />
            <meshBasicMaterial color="#211e17" />
          </mesh>
          <group ref={capsuleLid} position={[0, 0.066, -0.042]}>
            <mesh position={[0, 0, 0.042]}>
              <cylinderGeometry args={[0.043, 0.043, 0.009, 12]} />
              <meshStandardMaterial color="#c09d58" metalness={0.72} roughness={0.29} flatShading />
            </mesh>
          </group>
        </group>
      )}
      {delivery && (
        <group ref={parcel} visible={false}>
          {delivery === 'item_biscuits' ? <ReedBiscuitPackMesh />
            : delivery === 'item_coffee' ? <CatCoffeeCanMesh />
            : <SeaBreezeTinMesh actStage={1} route="neutral" mintUseCount={0} />}
        </group>
      )}
      {/* Recessed Dark Carrier Canister Bore Hole */}
      <mesh position={[0, 0.039, -0.006]}>
        <cylinderGeometry args={[0.052, 0.052, 0.014, 12]} />
        <meshStandardMaterial color="#0b0d0c" roughness={0.92} />
      </mesh>

      {/* Industrial Flange Descending Through Desk Surface */}
      <mesh position={[0, -0.16, -0.006]}>
        <cylinderGeometry args={[0.056, 0.056, 0.32, 10]} />
        <meshStandardMaterial color="#404643" metalness={0.62} roughness={0.44} flatShading />
      </mesh>

      {/* Hinged Circular Brass/Steel Hatch Lid (Pivots Open at Back Edge) */}
      <group ref={lidPivotRef} position={[0, 0.046, -0.068]}>
        {/* Hinge Knuckle */}
        <mesh position={[0, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.007, 0.007, 0.036, 6]} />
          <meshStandardMaterial color="#87703c" metalness={0.75} roughness={0.35} flatShading />
        </mesh>
        {/* Circular Hatch Cover */}
        <mesh position={[0, 0.003, 0.062]} castShadow>
          <cylinderGeometry args={[0.058, 0.06, 0.008, 12]} />
          <meshStandardMaterial
            color={hatchOpen ? '#59635d' : '#444c48'}
            metalness={0.58}
            roughness={0.4}
            flatShading
          />
        </mesh>
        {/* Brass Latch Handle Tab on Front of Hatch */}
        <mesh position={[0, 0.008, 0.114]}>
          <boxGeometry args={[0.026, 0.006, 0.014]} />
          <meshStandardMaterial color="#b29450" metalness={0.76} roughness={0.32} flatShading />
        </mesh>
      </group>

      {/* Status LED Bezel + Glowing Ready (Green) / In-Transit (Amber) Indicator */}
      <group position={[-0.054, 0.02, 0.074]}>
        <mesh>
          <cylinderGeometry args={[0.01, 0.012, 0.01, 8]} />
          <meshStandardMaterial color="#1f2321" metalness={0.6} roughness={0.4} flatShading />
        </mesh>
        <mesh position={[0, 0.006, 0]}>
          <cylinderGeometry args={[0.007, 0.007, 0.005, 8]} />
          <meshBasicMaterial
            color={processing ? '#f5b841' : hatchOpen ? '#8ef5a0' : '#4fd66b'}
          />
        </mesh>
      </group>

    </group>
  );
};

/* ============================================================================
   3D CORRECTION TAG CARD COMPONENT (Interactive UV-Hit Checkboxes + Brass Clip)
   ============================================================================ */
const TagCard3DMesh: React.FC<{
  card: CorrectionTagCard;
  lang: Language;
  position: [number, number, number];
  heightScale: number;
  isOverheadDocs: boolean;
  isDeskIdle: boolean;
  attachedCode: string | null;
  groupRef: React.Ref<THREE.Group>;
  onPointerDown: (e: ThreeEvent<PointerEvent>, setClipReady: (ready: boolean) => void) => void;
  onHoverLabel: (label: string | null) => void;
}> = ({
  card,
  lang,
  position,
  heightScale,
  isOverheadDocs,
  isDeskIdle,
  attachedCode,
  groupRef,
  onPointerDown,
  onHoverLabel,
}) => {
  const { canvas, texture } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 340;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearFilter;
    t.anisotropy = 8;
    return { canvas: c, texture: t };
  }, []);

  const hoveredCategoryRef = useRef<CorrectionTagCategory | null>(null);
  const clipReadyRef = useRef(false);
  const paint = useCallback(() => {
    renderTagCardCanvas(canvas, card.categories, lang, attachedCode,
      hoveredCategoryRef.current, clipReadyRef.current);
    texture.needsUpdate = true;
  }, [canvas, texture, card.categories, lang, attachedCode]);

  const setClipReady = (ready: boolean) => {
    if (clipReadyRef.current === ready) return;
    clipReadyRef.current = ready;
    paint();
  };

  const setHoveredCategory = (category: CorrectionTagCategory | null) => {
    if (hoveredCategoryRef.current === category) return;
    hoveredCategoryRef.current = category;
    paint();
  };

  useEffect(() => {
    if (!isOverheadDocs) hoveredCategoryRef.current = null;
    paint();
  }, [isOverheadDocs, paint]);

  useEffect(() => {
    return () => texture.dispose();
  }, [texture]);

  return (
    <group ref={groupRef} position={position} scale={[1, heightScale, 1]}>
      {/* Cardstock Slab */}
      <mesh position={[0, 0.0004, 0]} castShadow receiveShadow>
        <boxGeometry args={[TAG_3D_W, 0.001, TAG_3D_H]} />
        <meshStandardMaterial color="#dfd4b8" roughness={0.85} flatShading />
      </mesh>
      {/* Crisp High-Res Interactive Top Face */}
      <mesh
        position={[0, 0.0012, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          if (!isOverheadDocs && !isDeskIdle) return;
          e.stopPropagation();
          onHoverLabel(lang === 'zh' ? '更正分类卡' : 'Correction Tag Card');
          const category = isOverheadDocs ? tagCategoryAt(e.uv) : null;
          setHoveredCategory(category);
          document.body.style.cursor = isOverheadDocs ? category ? 'pointer' : 'grab' : 'default';
        }}
        onPointerMove={(event) => {
          if (!isOverheadDocs || event.nativeEvent.buttons) return;
          event.stopPropagation();
          const category = tagCategoryAt(event.uv);
          setHoveredCategory(category);
          document.body.style.cursor = category ? 'pointer' : 'grab';
        }}
        onPointerOut={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          onHoverLabel(null);
          setHoveredCategory(null);
          if (!e.nativeEvent.buttons) document.body.style.cursor = 'default';
        }}
        onPointerDown={(event) => onPointerDown(event, setClipReady)}
      >
        <planeGeometry args={[TAG_3D_W, TAG_3D_H]} />
        <meshBasicMaterial {...PAPER_FACE} map={texture} toneMapped={false} />
      </mesh>

      {/* Tiny 3D Brass Paperclip When Attached to a Dossier */}
      {card.attachedDocId && (
        <group position={[-TAG_3D_W * 0.36, 0.0015, -TAG_3D_H * 0.42]} rotation={[0, 0.14, 0]} scale={[1, 0.125, 1]}>
          <mesh position={[0, 0, -0.004]}>
            <boxGeometry args={[0.022, 0.0022, 0.0022]} />
            <meshStandardMaterial color="#c9ab5d" metalness={0.82} roughness={0.28} flatShading />
          </mesh>
          <mesh position={[0, 0, 0.004]}>
            <boxGeometry args={[0.018, 0.0022, 0.0022]} />
            <meshStandardMaterial color="#c9ab5d" metalness={0.82} roughness={0.28} flatShading />
          </mesh>
          <mesh position={[0.01, 0, 0]}>
            <boxGeometry args={[0.0022, 0.0022, 0.01]} />
            <meshStandardMaterial color="#c9ab5d" metalness={0.82} roughness={0.28} flatShading />
          </mesh>
        </group>
      )}
    </group>
  );
};

/* ============================================================================
   3D RETURNED FEEDBACK SLIP COMPONENT (Clipped to Returned Dossier)
   ============================================================================ */
const FeedbackSlip3DMesh: React.FC<{
  slip: NonNullable<DossierRuntimeState['feedbackSlip']>;
  lang: Language;
  position: [number, number, number];
}> = ({ slip, lang, position }) => {
  const { canvas, texture } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 220;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearFilter;
    t.anisotropy = 8;
    return { canvas: c, texture: t };
  }, []);

  useEffect(() => {
    renderFeedbackSlipCanvas(canvas, slip, lang);
    texture.needsUpdate = true;
  }, [canvas, texture, slip, lang]);

  useEffect(() => {
    return () => texture.dispose();
  }, [texture]);

  return (
    <group position={position} rotation={[0, 0.03, 0]}>
      <mesh>
        <boxGeometry args={[SLIP_3D_W, 0.0014, SLIP_3D_H]} />
        <meshStandardMaterial color="#ebd8d0" roughness={0.88} flatShading />
      </mesh>
      <mesh position={[0, 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[SLIP_3D_W, SLIP_3D_H]} />
        <meshBasicMaterial {...PAPER_FACE} map={texture} toneMapped={false} />
      </mesh>
      {/* Small Steel Binder Clip */}
      <mesh position={[0, 0.0023, -SLIP_3D_H * 0.44]}>
        <boxGeometry args={[0.018, 0.0026, 0.006]} />
        <meshStandardMaterial color="#4a4f52" metalness={0.75} roughness={0.35} flatShading />
      </mesh>
    </group>
  );
};

/* ============================================================================
   MAIN TRUE 3D CHAPTER 01 ARCHIVAL DESK WORKBENCH
   ============================================================================ */
export const DeskWorkbench3D: React.FC<DeskWorkbench3DProps> = ({
  paperSurface,
  lang,
  actStage,
  photoPeelAt,
  hasMagnifierOnDesk,
  activeDeskFiles,
  deskBiscuitsCount,
  isDeskIdle,
  isOverheadDocs,
  isMagnifierFocused,
  markerMode,
  redactionHistory = DEFAULT_REDACTIONS,
  tagCards = [],
  dossiers = DEFAULT_DOSSIERS,
  activeChuteOp = null,
  onEnterDocsFocus,
  onFocusMagnifier,
  onToggleMarkerMode,
  onHoverLabel,
  onAddRedactionStroke,
  onUndoRedaction,
  onDispenseTagCard,
  onToggleTagCategory,
  onMoveTagCard,
  onSubmitDossier,
  onInspectDossier,
  sealedDossierHeld,
  onMagnifierEvade,
  onInspectStickyNote,
  onEatDeskBiscuit,
  onOpenManual,
}) => {
  const { camera, gl } = useThree();
  const [biscuitHovered, setBiscuitHovered] = useState(false);
  const [referenceSelection, setReferenceSelection] = useState<{ stage: ActStage; id: Ch01RefId }>();
  const [dossierSelection, setDossierSelection] = useState<{
    stage: ActStage;
    id: Ch01DocId;
    reviewingApproved: boolean;
  }>();
  const visibleRefs = actStage < 3 ? ALL_REFS : [];
  const visibleDossiers = ALL_DOSSIERS.filter((slot, index) =>
    activeDeskFiles.includes((['file01', 'file02', 'file03'] as const)[index]) &&
    (actStage === 1 || campaignDossierAt(actStage, slot, lang)) &&
    (actStage < 3 || slot !== 'd102' || (dossiers.d101.status === 'approved' && !sealedDossierHeld))
  );
  const selectedDossier = dossierSelection?.stage === actStage &&
    visibleDossiers.includes(dossierSelection.id) &&
    (dossiers[dossierSelection.id].status !== 'approved' || dossierSelection.reviewingApproved)
    ? dossierSelection.id
    : visibleDossiers.find((id) => dossiers[id].status !== 'approved') ?? visibleDossiers[0];
  const selectedRef = referenceSelection?.stage === actStage
    ? referenceSelection.id
    : selectedDossier && selectedDossier !== 'd101' ? 'ref102' : 'ref101';
  const lastSubmissionRef = useRef<{ stage: ActStage; id: Ch01DocId }>();
  useEffect(() => {
    if (activeChuteOp?.kind === 'submission') {
      lastSubmissionRef.current = { stage: actStage, id: activeChuteOp.docId };
    }
  }, [actStage, activeChuteOp]);
  const previousSubmission = lastSubmissionRef.current?.stage === actStage &&
    lastSubmissionRef.current.id !== selectedDossier
    ? dossiers[lastSubmissionRef.current.id].feedbackSlip
    : null;

  // Persistent 3D surface positions (orthogonal rotY = 0, survives zoom in/out)
  const layoutRef = useRef<Record<SurfaceItemKey, SurfaceItemLayout>>({
    arthur_note: { ...INITIAL_LAYOUT.arthur_note },
    family_photo: { ...INITIAL_LAYOUT.family_photo },
    ref101: { ...INITIAL_LAYOUT.ref101 },
    ref102: { ...INITIAL_LAYOUT.ref102 },
    d103: { ...INITIAL_LAYOUT.d103 },
    d102: { ...INITIAL_LAYOUT.d102 },
    d101: { ...INITIAL_LAYOUT.d101 },
  });
  const topOrderRef = useRef<number>(12);
  const [layoutTick, setLayoutTick] = useState(0);
  const surfaceKeys = useMemo(() => {
    const keys: SurfaceItemKey[] = ['arthur_note', 'family_photo', ...visibleRefs,
      ...visibleDossiers.filter((key) => dossiers[key].status !== 'processing')];
    return keys.sort((a, b) => layoutRef.current[a].order - layoutRef.current[b].order);
  }, [actStage, activeDeskFiles, sealedDossierHeld, dossiers, lang, layoutTick]);
  const sheetYMapRef = useRef<Partial<Record<SurfaceItemKey, number>>>({});
  const activeSheetRef = useRef<SurfaceItemKey | null>(null);
  const activeTagRef = useRef<string | null>(null);

  // Loose tag card 3D positions (keyed by card.id)
  const tagPosRef = useRef<Record<string, { x: number; z: number }>>({});
  const tagGroupRefs = useRef<Record<string, THREE.Group | null>>({});

  // Biscuit pack 3D position on desk mat

  // Group refs for smooth 60fps dragging without React re-renders
  const itemGroupRefs = useRef<Record<string, THREE.Group | null>>({});

  useEffect(() => {
    if (!paperSurface) return;
    paperSurface.current = (x, z) => {
      let step = 0;
      for (const key of surfaceKeys) {
        const group = itemGroupRefs.current[key];
        const item = layoutRef.current[key];
        if (!group || !group.visible || group.position.y >= HAND_HEIGHT - 0.004) continue;
        const edge = Math.max(Math.abs(x - group.position.x) - item.w / 2,
          Math.abs(z - group.position.z) - item.h / 2);
        if (edge > 0.013) continue;
        const top = Math.max(0.008, group.position.y - DESK_TOP_Y + 0.0014);
        step = Math.max(step, top * (1 - THREE.MathUtils.smoothstep(edge, 0, 0.013)));
      }
      return step;
    };
    return () => { paperSurface.current = null; };
  }, [paperSurface, surfaceKeys]);

  // Pneumatic hatch hover-open state when dragging a dossier over the right station
  const [chuteDragHover, setChuteDragHover] = useState(false);
  const chuteDragHoverRef = useRef(false);
  const dragSessionRef = useRef<(() => void) | null>(null);
  const markerHoverRef = useRef(false);
  const markerParkMaterialRef = useRef<THREE.MeshStandardMaterial>(null);

  const beginPointerSession = (
    pointerId: number,
    move: (event: PointerEvent) => void,
    finish: (canceled: boolean) => void
  ) => {
    const onMove = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      if (event.pointerType === 'mouse' && !(event.buttons & 1)) cancel();
      else move(event);
    };
    const cancel = () => end(true);
    const onCancel = (event: PointerEvent) => {
      if (event.pointerId === pointerId) cancel();
    };
    const onUp = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      move(event);
      end(false);
    };
    const end = (canceled: boolean) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('blur', cancel);
      dragSessionRef.current = null;
      finish(canceled);
    };
    dragSessionRef.current = cancel;
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    window.addEventListener('blur', cancel);
  };

  useEffect(() => {
    if (!isOverheadDocs) dragSessionRef.current?.();
    return () => dragSessionRef.current?.();
  }, [isOverheadDocs]);

  // Alt key & Ctrl+Z undo listener
  const altHeldRef = useRef<boolean>(false);
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Alt') altHeldRef.current = true;
      if (
        isOverheadDocs &&
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === 'z'
      ) {
        e.preventDefault();
        e.stopPropagation();
        onUndoRedaction?.();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Alt') altHeldRef.current = false;
    };
    const onBlur = () => {
      altHeldRef.current = false;
    };
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [isOverheadDocs, onUndoRedaction]);

  // =================== HIGH-RES CANVAS TEXTURES ===================
  // 1. Deliverable Dossiers (1024x1360)
  const dossierTextures = useMemo(() => {
    const map = {} as Record<
      Ch01DocId,
      { canvas: HTMLCanvasElement; baseCanvas: HTMLCanvasElement; texture: THREE.CanvasTexture; baseKey: string }
    >;
    ALL_DOSSIERS.forEach((docId) => {
      const c = document.createElement('canvas');
      c.width = 1024;
      c.height = 1360;
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.magFilter = THREE.LinearFilter;
      t.minFilter = THREE.LinearFilter;
      t.anisotropy = 8;
      map[docId] = { canvas: c, baseCanvas: document.createElement('canvas'), texture: t, baseKey: '' };
    });
    return map;
  }, []);

  // 2. Reference Bulletins (1024x1360)
  const refTextures = useMemo(() => {
    const map = {} as Record<
      Ch01RefId,
      { canvas: HTMLCanvasElement; texture: THREE.CanvasTexture }
    >;
    ALL_REFS.forEach((refId) => {
      const c = document.createElement('canvas');
      c.width = 1024;
      c.height = 1360;
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.magFilter = THREE.LinearFilter;
      t.minFilter = THREE.LinearFilter;
      t.anisotropy = 8;
      map[refId] = { canvas: c, texture: t };
    });
    return map;
  }, []);

  const tabTextures = useMemo(() => ({
    ref101: createFolderTabTexture(FOLDER_TABS.ref101.label),
    ref102: createFolderTabTexture(FOLDER_TABS.ref102.label),
    d101: createFolderTabTexture(FOLDER_TABS.d101.label),
    d102: createFolderTabTexture(FOLDER_TABS.d102.label),
    d103: createFolderTabTexture(FOLDER_TABS.d103.label),
  }), []);

  // 3. Arthur Note, Biscuit Pack, Manual Cover
  const arthurNoteTex = useMemo(() => createArthurNoteTexture(lang), [lang]);
  const manualCoverTex = useMemo(() => createManualCoverTexture(lang), [lang]);

  // 4. Physical Family Photo (1024x820 real image + glossy eye/mouth strokes + dynamic evading blur)
  const photoAsset = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = FAMILY_PHOTO_W;
    c.height = FAMILY_PHOTO_H;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearFilter;
    t.anisotropy = 8;
    return { canvas: c, texture: t };
  }, []);

  const photoImgRef = useRef<HTMLImageElement | null>(null);
  const photoBlurRef = useRef<HTMLCanvasElement | null>(null);
  const photoPointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0.5,
    y: 0.5,
    active: false,
  });
  const photoRapidUntilRef = useRef<number>(0);
  const photoLastDrawRef = useRef<number>(0);

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      photoImgRef.current = img;
      photoBlurRef.current = createBlurredPhotoOffscreen(img);
      compositeFamilyPhotoCanvas(
        photoAsset.canvas,
        img,
        photoBlurRef.current,
        { x: 0.5, y: 0.5, active: false },
        0,
        0
      );
      photoAsset.texture.needsUpdate = true;
    };
    img.src = withBase(VINTAGE_PHOTOS.family_2582.src);
    return () => { img.onload = null; };
  }, [photoAsset]);

  useEffect(() => {
    const img = photoImgRef.current;
    const blur = photoBlurRef.current;
    if (actStage !== 1 || !img || !blur) return;
    photoPointerRef.current.active = false;
    photoRapidUntilRef.current = 0;
    compositeFamilyPhotoCanvas(photoAsset.canvas, img, blur, photoPointerRef.current, 0, 0);
    photoAsset.texture.needsUpdate = true;
  }, [actStage, photoAsset]);

  // Dispose manually created textures on unmount
  useEffect(() => {
    return () => {
      ALL_DOSSIERS.forEach((id) => dossierTextures[id].texture.dispose());
      ALL_REFS.forEach((id) => refTextures[id].texture.dispose());
      photoAsset.texture.dispose();
      Object.values(tabTextures).forEach((texture) => texture.dispose());
    };
  }, [dossierTextures, refTextures, photoAsset, tabTextures]);

  // Re-render reference bulletins when language changes
  useEffect(() => {
    ALL_REFS.forEach((refId) => {
      renderCh01ReferenceCanvas(refTextures[refId].canvas, getDeskReference(actStage, refId, lang), lang);
      refTextures[refId].texture.needsUpdate = true;
    });
  }, [actStage, lang, refTextures]);

  const paintDossierInk = useCallback((docId: Ch01DocId, points?: RedactionStroke['points']) => {
    const { canvas, baseCanvas, texture } = dossierTextures[docId];
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(baseCanvas, 0, 0);
    ctx.save();
    ctx.scale(canvas.width / DOSSIER_W, canvas.height / DOSSIER_H);
    drawChiselStrokePath(ctx, redactionHistory[docId] ?? [], points);
    ctx.restore();
    texture.needsUpdate = true;
  }, [dossierTextures, redactionHistory]);

  useEffect(() => {
    ALL_DOSSIERS.forEach((docId) => {
      const { status } = dossiers[docId];
      const asset = dossierTextures[docId];
      const baseKey = `${actStage}:${lang}:${status}`;
      if (asset.baseKey !== baseKey) {
        renderCh01DossierCanvas(asset.baseCanvas, getDeskDossier(actStage, docId, lang), lang, [], status);
        asset.baseKey = baseKey;
      }
      paintDossierInk(docId);
    });
  }, [actStage, lang, dossiers, dossierTextures, paintDossierInk]);

  // =================== UNIFIED 3D OPTICAL MAGNIFYING GLASS ===================
  const magGroupRef = useRef<THREE.Group>(null);
  const magPosRef = useRef<{ x: number; z: number; rotY: number }>({
    x: -0.22,
    z: 0.44,
    rotY: 0.42,
  });
  const magLensCanvas = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    return c;
  }, []);
  const magLensTexture = useMemo(() => {
    const t = new THREE.CanvasTexture(magLensCanvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    return t;
  }, [magLensCanvas]);

  const updateMagnifierLens = useCallback((inspectPhoto = false) => {
    if (!hasMagnifierOnDesk || isMagnifierFocused) return;
    const ctx = magLensCanvas.getContext('2d');
    if (!ctx) return;

    const ry = magPosRef.current.rotY;
    const lx = magPosRef.current.x - Math.sin(ry) * 0.045;
    const lz = magPosRef.current.z - Math.cos(ry) * 0.045;

    // Sample topmost underlying 3D item (dossier, bulletin, Arthur note, OR family photo!)
    let topKey: SurfaceItemKey | null = null;
    let topOrder = -1;

    surfaceKeys.forEach((key) => {
      const item = layoutRef.current[key];
      const localX = lx - item.x;
      const localZ = lz - item.z;
      if (Math.abs(localX) <= item.w * 0.5 && Math.abs(localZ) <= item.h * 0.5) {
        if (item.order > topOrder) {
          topOrder = item.order;
          topKey = key;
        }
      }
    });

    ctx.clearRect(0, 0, 256, 256);

    if (topKey) {
      const key = topKey as SurfaceItemKey;
      const item = layoutRef.current[key];
      let sourceCanvas: HTMLCanvasElement | null = null;
      if (key === 'd101' || key === 'd102' || key === 'd103') {
        sourceCanvas = dossierTextures[key].canvas;
      } else if (key === 'ref101' || key === 'ref102') {
        sourceCanvas = refTextures[key].canvas;
      } else if (key === 'family_photo') {
        sourceCanvas = photoAsset.canvas;
      } else if (key === 'arthur_note') {
        sourceCanvas = arthurNoteTex.image as HTMLCanvasElement;
      }

      if (sourceCanvas) {
        const u = (lx - item.x) / item.w + 0.5;
        const v = (lz - item.z) / item.h + 0.5;
        const cx = u * sourceCanvas.width;
        const cy = v * sourceCanvas.height;

        // 2.0x optical magnification: lens radius = 0.049m (diameter 0.098m), sample half = 0.049m
        const sampleW = (0.049 / item.w) * sourceCanvas.width;
        const sampleH = (0.049 / item.h) * sourceCanvas.height;

        ctx.save();
        ctx.beginPath();
        ctx.arc(128, 128, 126, 0, Math.PI * 2);
        ctx.clip();
        ctx.fillStyle = '#eae2d0';
        ctx.fillRect(0, 0, 256, 256);
        ctx.drawImage(
          sourceCanvas,
          cx - sampleW * 0.5,
          cy - sampleH * 0.5,
          sampleW,
          sampleH,
          0,
          0,
          256,
          256
        );
        ctx.restore();

        // Feed magnifier inspection coords into family photo's evading blur!
        if (key === 'family_photo') {
          photoPointerRef.current = { x: u, y: v, active: true };
          if (inspectPhoto && actStage >= 2 && isOverheadDocs) onMagnifierEvade?.();
        }
      }
    } else {
      ctx.fillStyle = 'rgba(202, 232, 224, 0.22)';
      ctx.fillRect(0, 0, 256, 256);
    }

    // Subtle optical lens curvature highlight
    const grad = ctx.createRadialGradient(84, 78, 8, 128, 128, 128);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.25)');
    grad.addColorStop(0.7, 'rgba(255, 255, 255, 0.03)');
    grad.addColorStop(1, 'rgba(18, 28, 24, 0.16)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    magLensTexture.needsUpdate = true;
  }, [
    hasMagnifierOnDesk,
    magLensCanvas,
    magLensTexture,
    dossierTextures,
    refTextures,
    photoAsset,
    arthurNoteTex,
    actStage,
    surfaceKeys,
    isMagnifierFocused,
    isOverheadDocs,
    onMagnifierEvade,
  ]);

  useEffect(() => {
    updateMagnifierLens();
  }, [layoutTick, hasMagnifierOnDesk, redactionHistory, dossiers, lang, updateMagnifierLens]);

  // =================== RAYCAST HELPER ===================
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const ndcVec = useMemo(() => new THREE.Vector2(), []);
  const hitVec = useMemo(() => new THREE.Vector3(), []);
  const sheetRayPlane = useMemo(() => DESK_RAY_PLANE.clone(), []);

  const raycastToDesk = useCallback(
    (clientX: number, clientY: number, y = DESK_TOP_Y): THREE.Vector3 | null => {
      const rect = gl.domElement.getBoundingClientRect();
      ndcVec.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );
      raycaster.setFromCamera(ndcVec, camera);
      sheetRayPlane.constant = -y;
      return raycaster.ray.intersectPlane(sheetRayPlane, hitVec);
    },
    [camera, gl, ndcVec, raycaster, hitVec, sheetRayPlane]
  );

  const strokeRef = useRef<{
    docId: Ch01DocId;
    points: RedactionStroke['points'];
    dirty: boolean;
  } | null>(null);
  const heldMarkerRef = useRef<THREE.Group>(null);
  const nibPreviewRef = useRef<THREE.Mesh>(null);
  const magDraggingRef = useRef(false);

  const bringSheetForward = (key: SurfaceItemKey) => {
    layoutRef.current[key].order = ++topOrderRef.current;
    setLayoutTick((tick) => tick + 1);
  };

  useEffect(() => {
    if (selectedDossier && layoutRef.current[selectedDossier].order !== topOrderRef.current) {
      bringSheetForward(selectedDossier);
    }
  }, [selectedDossier]);

  useEffect(() => {
    if (visibleRefs.includes(selectedRef)) bringSheetForward(selectedRef);
  }, [selectedRef, actStage]);

  useEffect(() => {
    if (!markerMode && !altHeldRef.current && strokeRef.current) dragSessionRef.current?.();
  }, [markerMode]);

  const looseTagIndices = new Map(tagCards.filter((card) => !card.attachedDocId)
    .map((card, index) => [card.id, index]));
  // Fit overflow cards between the four full-height slots and the dragged sheets.
  const overflowTagStep = 0.0017 / Math.max(1, looseTagIndices.size - 4);

  const getTagCard3DPos = (card: CorrectionTagCard, looseIndex: number): [number, number, number] => {
    if (card.attachedDocId) {
      const host = layoutRef.current[card.attachedDocId];
      return [
        host.x + host.w * 0.34,
        (sheetYMapRef.current[card.attachedDocId] ?? DESK_TOP_Y) + CLIP_Y_OFFSET,
        host.z - host.h * 0.38,
      ];
    }
    const park = tagPosRef.current[card.id] ??= {
      x: 0.56 - (looseIndex % 2) * 0.016,
      z: 0.172 + (looseIndex % 4) * 0.024,
    };
    const y = looseIndex < 4
      ? DESK_TOP_Y + 0.004 + looseIndex * 0.0022
      : DESK_TOP_Y + 0.013 + (looseIndex - 4 + 0.5) * overflowTagStep;
    return [park.x, y, park.z];
  };

  const chuteIntakeRef = useRef<{
    key: Ch01DocId;
    startAt: number;
    fromX: number;
    fromZ: number;
    returnX: number;
  } | null>(null);

  useFrame((state, dt) => {
    const now = performance.now();
    const blend = 1 - Math.exp(-dt * 16);
    const liftBlend = 1 - Math.exp(-dt * 18);
    let movedSheet = false;

    const intake = chuteIntakeRef.current;
    if (intake) {
      const p = Math.min(1, (now - intake.startAt) / 220);
      const ease = 1 - Math.pow(1 - p, 3);
      const group = itemGroupRefs.current[intake.key];
      const item = layoutRef.current[intake.key];
      if (group && item) {
        const curX = THREE.MathUtils.lerp(intake.fromX, PNEUMATIC_POS[0], ease);
        const curZ = THREE.MathUtils.lerp(intake.fromZ, PNEUMATIC_POS[2], ease);
        const sc = THREE.MathUtils.lerp(1, 0.35, ease);
        group.position.set(curX, DESK_TOP_Y + 0.018 * (1 - ease), curZ);
        group.scale.setScalar(sc);
        movedSheet = true;
      }
      if (p >= 1) {
        chuteIntakeRef.current = null;
        if (group && item) {
          item.x = intake.returnX;
          item.z = PNEUMATIC_POS[2];
          group.position.set(item.x, item.targetY ?? DESK_TOP_Y, item.z);
          group.scale.setScalar(1);
        }
        onSubmitDossier?.(intake.key);
      }
    }

    for (const key of surfaceKeys) {
      if (chuteIntakeRef.current?.key === key) continue;
      const item = layoutRef.current[key];
      const group = itemGroupRefs.current[key];
      if (!group) continue;
      if (item.returnX !== undefined) {
        item.x = THREE.MathUtils.lerp(item.x, item.returnX, blend);
        if (Math.abs(item.x - item.returnX) < 0.0005) {
          item.x = item.returnX;
          item.returnX = undefined;
        }
        group.position.x = item.x;
        movedSheet = true;
      }
      const isHeld = activeSheetRef.current === key;
      const targetY = isHeld ? HAND_HEIGHT : item.targetY!;
      const nextY = THREE.MathUtils.lerp(group.position.y, targetY, liftBlend);
      if (Math.abs(nextY - group.position.y) > 0.0001) {
        group.position.y = Math.abs(nextY - targetY) < 0.0002 ? targetY : nextY;
        movedSheet = true;
      }
      // Subtle paper tilt settling smoothly back to 0 on release
      if (!isHeld && Math.abs(group.rotation.z) > 0.0005) {
        group.rotation.z = THREE.MathUtils.lerp(group.rotation.z, 0, liftBlend);
        if (Math.abs(group.rotation.z) < 0.0005) group.rotation.z = 0;
      }
      sheetYMapRef.current[key] = group.position.y;
    }
    for (const card of tagCards) {
      if (!card.attachedDocId || card.id === activeTagRef.current ||
          !surfaceKeys.includes(card.attachedDocId)) continue;
      tagGroupRefs.current[card.id]?.position.set(...getTagCard3DPos(card, 0));
    }

    const parkMaterial = markerParkMaterialRef.current;
    if (parkMaterial) parkMaterial.emissiveIntensity = markerMode || markerHoverRef.current ? 0.24 : 0;

    const stroke = strokeRef.current;
    if (stroke?.dirty) {
      paintDossierInk(stroke.docId, stroke.points);
      stroke.dirty = false;
      movedSheet = true;
    }

    if (heldMarkerRef.current && nibPreviewRef.current) {
      heldMarkerRef.current.visible = false;
      nibPreviewRef.current.visible = false;
      if (isOverheadDocs && (stroke || markerMode || altHeldRef.current)) {
        raycaster.setFromCamera(state.pointer, camera);
        sheetRayPlane.constant = DESK_RAY_PLANE.constant;
        if (raycaster.ray.intersectPlane(sheetRayPlane, hitVec)) {
          heldMarkerRef.current.position.set(hitVec.x, HELD_MARKER_Y, hitVec.z);
          heldMarkerRef.current.visible = true;
        }
        for (let index = surfaceKeys.length - 1; index >= 0; index--) {
          const key = surfaceKeys[index];
          const item = layoutRef.current[key];
          const y = sheetYMapRef.current[key];
          if (y === undefined) continue;
          sheetRayPlane.constant = -(y + 0.0012);
          if (!raycaster.ray.intersectPlane(sheetRayPlane, hitVec)) continue;
          if (Math.abs(hitVec.x - item.x) > item.w / 2 || Math.abs(hitVec.z - item.z) > item.h / 2) continue;
          if (isDossierKey(key) && dossiers[key].status === 'pending') {
            const drawing = stroke?.docId === key;
            heldMarkerRef.current.position.set(hitVec.x, y + (drawing ? 0.001 : 0.005), hitVec.z);
            if (!stroke) {
              nibPreviewRef.current.position.set(hitVec.x, y + 0.00145, hitVec.z);
              nibPreviewRef.current.visible = true;
            }
          }
          break;
        }
      }
    }

    if (movedSheet) updateMagnifierLens();

    // Update dynamic gaze/cursor-evading family photo blur (~24fps when active or sweeping)
    if (
      actStage >= 2 &&
      photoImgRef.current &&
      photoBlurRef.current &&
      now - photoLastDrawRef.current >= 42
    ) {
      photoLastDrawRef.current = now;
      const rapid =
        now < photoRapidUntilRef.current
          ? Math.max(0, (photoRapidUntilRef.current - now) / 160)
          : 0;
      compositeFamilyPhotoCanvas(
        photoAsset.canvas,
        photoImgRef.current,
        photoBlurRef.current,
        photoPointerRef.current,
        rapid,
        state.clock.elapsedTime,
        inkSpread(actStage, now),
        photoPeelAt == null ? 0 : Math.min(1, (now - photoPeelAt) / 1800),
        true
      );
      photoAsset.texture.needsUpdate = true;
      if (hasMagnifierOnDesk) {
        updateMagnifierLens();
      }
    }

  });

  const startMarkerStroke = (key: Ch01DocId, event: ThreeEvent<PointerEvent>) => {
    const item = layoutRef.current[key];
    const stroke = { docId: key, points: [] as RedactionStroke['points'], dirty: false };
    let lastSoundAt = performance.now();
    const sample = (clientX: number, clientY: number) => {
      const y = sheetYMapRef.current[key] ?? DESK_TOP_Y;
      const hit = raycastToDesk(clientX, clientY, y + 0.0012);
      if (!hit) return;
      const x = THREE.MathUtils.clamp((hit.x - item.x) / item.w + 0.5, 0, 1) * DOSSIER_W;
      const pointY = THREE.MathUtils.clamp((hit.z - item.z) / item.h + 0.5, 0, 1) * DOSSIER_H;
      const last = stroke.points[stroke.points.length - 1];
      if (last && Math.hypot(x - last.x, pointY - last.y) < 1.3) return;
      stroke.points.push({ x, y: pointY });
      stroke.dirty = true;
    };
    sample(event.clientX, event.clientY);
    if (!stroke.points.length) return;
    strokeRef.current = stroke;
    document.body.style.cursor = 'crosshair';
    soundEngine.playMarkerStroke();

    beginPointerSession(event.pointerId, (move) => {
      const coalesced = move.getCoalescedEvents?.();
      if (coalesced?.length) coalesced.forEach((point) => sample(point.clientX, point.clientY));
      else sample(move.clientX, move.clientY);
      const now = performance.now();
      if (stroke.dirty && now - lastSoundAt > 125) {
        lastSoundAt = now;
        soundEngine.playMarkerStroke();
      }
    }, (canceled) => {
      strokeRef.current = null;
      document.body.style.cursor = 'default';
      if (canceled) {
        paintDossierInk(key);
      } else {
        paintDossierInk(key, stroke.points);
        onAddRedactionStroke?.(key, {
          id: `st_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          points: stroke.points,
          width: stroke.points.length === 1 ? 14 : 20,
        });
      }
    });
  };

  const handleSurfacePointerDown = (key: SurfaceItemKey, event: ThreeEvent<PointerEvent>) => {
    if (event.button !== 0 || dragSessionRef.current) return;
    event.stopPropagation();

    if (isDeskIdle) {
      if (key === 'arthur_note') onInspectStickyNote?.();
      soundEngine.playPaperRustle();
      onEnterDocsFocus();
      return;
    }
    if (!isOverheadDocs) return;

    if (isDossierKey(key) && (markerMode || altHeldRef.current || event.altKey)) {
      if (dossiers[key].status === 'pending') startMarkerStroke(key, event);
      return;
    }

    if (key === 'ref101' || key === 'ref102') {
      bringSheetForward(key);
      setReferenceSelection({ stage: actStage, id: key });
      soundEngine.playPaperRustle();
      return;
    }

    const item = layoutRef.current[key];
    const startHit = raycastToDesk(event.clientX, event.clientY, HAND_HEIGHT);
    if (!startHit) return;
    const startX = startHit.x;
    const startZ = startHit.z;
    const origX = item.x;
    const origZ = item.z;
    const isDossier = isDossierKey(key);
    const dState = isDossier ? dossiers[key] : null;
    const canSubmit = isDossier && dState?.status === 'pending' && !activeChuteOp;
    item.returnX = undefined;
    activeSheetRef.current = key;
    bringSheetForward(key);
    if (key === 'arthur_note') onInspectStickyNote?.();
    if (isDossier) {
      setDossierSelection({ stage: actStage, id: key, reviewingApproved: dState?.status === 'approved' });
      onInspectDossier?.(key);
    }
    soundEngine.playPaperRustle();
    document.body.style.cursor = 'grabbing';

    const minX = (isDossier ? 0.065 : -0.57) + item.w * 0.5;
    const maxX = (isDossier ? 1.02 : 0.065) - item.w * 0.5;
    const minZ = 0.07 + item.h * 0.175;
    const maxZ = 0.55 - item.h * 0.175;
    const overChute = () => Math.hypot(item.x - PNEUMATIC_POS[0], item.z - PNEUMATIC_POS[2]) < CHUTE_RADIUS;
    const setHatchHover = (hover: boolean) => {
      if (chuteDragHoverRef.current === hover) return;
      chuteDragHoverRef.current = hover;
      setChuteDragHover(hover);
    };

    let lastX = item.x;
    beginPointerSession(event.pointerId, (move) => {
      const hit = raycastToDesk(move.clientX, move.clientY, HAND_HEIGHT);
      if (!hit) return;
      const nextZ = THREE.MathUtils.clamp(origZ + hit.z - startZ, minZ, maxZ);
      const nextX = THREE.MathUtils.clamp(origX + hit.x - startX, minX, maxX);
      const vx = nextX - lastX;
      lastX = nextX;
      item.x = nextX;
      item.z = nextZ;
      const group = itemGroupRefs.current[key];
      if (group) {
        group.position.x = item.x;
        group.position.z = item.z;
        group.rotation.z = THREE.MathUtils.clamp(-vx * 1.4, -0.05, 0.05);
      }
      if (key === 'family_photo' && actStage >= 2) {
        photoPointerRef.current = { x: 0.55, y: 0.45, active: true };
        photoRapidUntilRef.current = performance.now() + 140;
      }
      if (canSubmit) setHatchHover(overChute());
      updateMagnifierLens();
    }, (canceled) => {
      document.body.style.cursor = 'default';
      activeSheetRef.current = null;
      setHatchHover(false);
      if (!canceled && canSubmit && overChute()) {
        chuteIntakeRef.current = {
          key,
          startAt: performance.now(),
          fromX: item.x,
          fromZ: item.z,
          returnX: origX,
        };
      } else if (canceled) {
        item.returnX = origX;
        item.z = origZ;
        const group = itemGroupRefs.current[key];
        if (group) group.position.z = origZ;
      }
      if (key === 'family_photo') photoPointerRef.current.active = false;
    });
  };

  const handleTagCardPointerDown = (
    card: CorrectionTagCard,
    looseIndex: number,
    event: ThreeEvent<PointerEvent>,
    setClipReady: (ready: boolean) => void
  ) => {
    if (event.button !== 0 || !isOverheadDocs || dragSessionRef.current) return;
    event.stopPropagation();
    const startHit = raycastToDesk(event.clientX, event.clientY);
    if (!startHit) return;
    const startX = startHit.x;
    const startZ = startHit.z;
    const [origX, , origZ] = getTagCard3DPos(card, looseIndex);
    const category = tagCategoryAt(event.uv);
    let dragged = false;
    let curX = origX;
    let curZ = origZ;
    let matchedDoc: Ch01DocId | null = null;
    const pending = surfaceKeys.filter(isDossierKey)
      .filter((key) => dossiers[key].status === 'pending').reverse();

    beginPointerSession(event.pointerId, (move) => {
      dragged ||= Math.hypot(move.clientX - event.clientX, move.clientY - event.clientY) >= 10;
      if (!dragged) return;
      const hit = raycastToDesk(move.clientX, move.clientY);
      if (!hit) return;
      activeTagRef.current = card.id;
      document.body.style.cursor = 'grabbing';
      curX = THREE.MathUtils.clamp(origX + hit.x - startX, -0.54 + TAG_3D_W / 2, 0.64);
      curZ = THREE.MathUtils.clamp(origZ + hit.z - startZ, 0.05, 0.53);
      matchedDoc = pending.find((id) => {
        const d = layoutRef.current[id];
        const dx = Math.abs(curX - d.x);
        const dz = Math.abs(curZ - d.z);
        return (dx <= d.w * 0.65 && dz <= d.h * 0.62) ||
          (dx < (d.w + TAG_3D_W) / 2 && dz < (d.h + TAG_3D_H) / 2);
      }) ?? null;
      tagGroupRefs.current[card.id]?.position.set(curX, HAND_HEIGHT, curZ);
      setClipReady(matchedDoc !== null);
    }, (canceled) => {
      setClipReady(false);
      activeTagRef.current = null;
      document.body.style.cursor = 'default';
      if (canceled) {
        tagGroupRefs.current[card.id]?.position.set(...getTagCard3DPos(card, looseIndex));
        return;
      }
      if (!dragged) {
        if (category) {
          soundEngine.playKeyClick();
          onToggleTagCategory?.(card.id, category);
        }
        return;
      }
      if (matchedDoc) {
        soundEngine.playPaperclipSnap();
        bringSheetForward(matchedDoc);
        setDossierSelection({ stage: actStage, id: matchedDoc, reviewingApproved: false });
      }
      const [receiptX, , receiptZ] = RECEIPT_POS;
      const receiptClearanceZ = (TAG_3D_H + SLIP_3D_H) / 2 + 0.003;
      const overlapsReceipt = Math.abs(curX - receiptX) < (TAG_3D_W + SLIP_3D_W) / 2 &&
        Math.abs(curZ - receiptZ) < receiptClearanceZ;
      if (overlapsReceipt && !matchedDoc) curZ = receiptZ + (curZ < receiptZ ? -1 : 1) * receiptClearanceZ;
      tagPosRef.current[card.id] = { x: curX, z: curZ };
      tagGroupRefs.current[card.id]?.position.set(...getTagCard3DPos({ ...card, attachedDocId: matchedDoc }, looseIndex));
      onMoveTagCard?.(card.id, curX, curZ, matchedDoc);
    });
  };

  const handleMagnifierPointerDown = (event: ThreeEvent<PointerEvent>) => {
    if (event.button !== 0 || dragSessionRef.current) return;
    event.stopPropagation();
    if (isDeskIdle) {
      onFocusMagnifier();
      return;
    }
    if (!isOverheadDocs) return;

    const startHit = raycastToDesk(event.clientX, event.clientY);
    if (!startHit) return;
    const startX = startHit.x;
    const startZ = startHit.z;
    const origX = magPosRef.current.x;
    const origZ = magPosRef.current.z;
    document.body.style.cursor = 'grabbing';
    magDraggingRef.current = true;
    updateMagnifierLens(true);

    beginPointerSession(event.pointerId, (move) => {
      const hit = raycastToDesk(move.clientX, move.clientY);
      if (!hit) return;
      const x = THREE.MathUtils.clamp(origX + hit.x - startX, -0.50, 0.64);
      const z = THREE.MathUtils.clamp(origZ + hit.z - startZ, 0.04, 0.54);
      magPosRef.current.x = x;
      magPosRef.current.z = z;
      magGroupRef.current?.position.set(x, MAGNIFIER_DRAG_Y, z);
      updateMagnifierLens(true);
    }, () => {
      document.body.style.cursor = 'default';
      magDraggingRef.current = false;
      magGroupRef.current?.position.set(magPosRef.current.x, MAGNIFIER_REST_Y, magPosRef.current.z);
      photoPointerRef.current.active = false;
    });
  };

  return (
    <group>
      {isOverheadDocs && [...visibleRefs, ...visibleDossiers].map((key) => {
        const isReference = key === 'ref101' || key === 'ref102';
        const selected = key === selectedRef || key === selectedDossier;
        const tab = FOLDER_TABS[key];
        const spec = isReference ? getDeskReference(actStage, key, lang) : getDeskDossier(actStage, key, lang);
        const label = 'mastheadZh' in spec
          ? lang === 'zh' ? spec.headlineZh : spec.headlineEn
          : lang === 'zh' ? spec.titleZh : spec.titleEn;
        return (
          <group
            key={`tab-${key}`}
            position={[tab.x, DESK_TOP_Y + 0.0012, selected ? 0.062 : 0.056]}
            onPointerOver={(event) => {
              event.stopPropagation();
              onHoverLabel(label);
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={() => {
              onHoverLabel(null);
              document.body.style.cursor = 'default';
            }}
            onClick={(event) => {
              event.stopPropagation();
              if (!surfaceKeys.includes(key) || dragSessionRef.current) return;
              soundEngine.playPaperRustle();
              bringSheetForward(key);
              if (isReference) setReferenceSelection({ stage: actStage, id: key });
              else {
                setDossierSelection({ stage: actStage, id: key, reviewingApproved: dossiers[key].status === 'approved' });
                onInspectDossier?.(key);
              }
            }}
          >
            <mesh position={[0, -0.00105, 0]}>
              <boxGeometry args={[0.055, 0.001, 0.03]} />
              <meshStandardMaterial color={selected ? '#a58554' : '#72583d'} />
            </mesh>
            <mesh position={[0, -0.0005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.054, 0.029]} />
              <meshBasicMaterial {...PAPER_FACE} map={tabTextures[key]}
                color={selected ? '#fff1cb' : '#c7b28e'} toneMapped={false} />
            </mesh>
          </group>
        );
      })}
      {/* 1. ALL ORTHOGONAL 3D ARCHIVAL PAPERS, BULLETINS, ARTHUR NOTE & REAL FAMILY PHOTO */}
      {surfaceKeys.map((key, stackIdx) => {
        const item = layoutRef.current[key];
        item.targetY = DESK_TOP_Y + 0.002 + stackIdx * 0.0030;
        const yPos = activeSheetRef.current === key ? HAND_HEIGHT : item.targetY;
        sheetYMapRef.current[key] = yPos;

        if (key === 'arthur_note') {
          return (
            <group
              key={key}
              ref={(el) => {
                itemGroupRefs.current[key] = el;
              }}
              position={[item.x, yPos, item.z]}
              rotation={[0, 0, 0]}
            >
              <mesh
                receiveShadow
                onPointerOver={(e) => {
                  if (!isDeskIdle && !isOverheadDocs) return;
                  e.stopPropagation();
                  onHoverLabel(lang === 'zh' ? '亚瑟的便签' : "Arthur's Sticky Note");
                  document.body.style.cursor = isOverheadDocs ? 'grab' : 'pointer';
                }}
                onPointerOut={(e) => {
                  e.stopPropagation();
                  onHoverLabel(null);
                  document.body.style.cursor = 'default';
                }}
                onPointerDown={(e) => handleSurfacePointerDown(key, e)}
              >
                <boxGeometry args={[item.w, 0.0012, item.h]} />
                <meshStandardMaterial color="#e8d886" roughness={0.88} flatShading />
              </mesh>
              <mesh
                position={[0, 0.0008, 0]}
                rotation={[-Math.PI / 2, 0, 0]}
                onPointerDown={(e) => handleSurfacePointerDown(key, e)}
              >
                <planeGeometry args={[item.w, item.h]} />
                <meshStandardMaterial {...PAPER_FACE} map={arthurNoteTex} roughness={0.86} />
              </mesh>
            </group>
          );
        }

        if (key === 'family_photo') {
          return (
            <group
              key={key}
              ref={(el) => {
                itemGroupRefs.current[key] = el;
              }}
              position={[item.x, yPos, item.z]}
              rotation={[0, 0, 0]}
            >
              <mesh castShadow receiveShadow>
                <boxGeometry args={[item.w, 0.0024, item.h]} />
                <meshStandardMaterial color="#dfd8c8" roughness={0.72} flatShading />
              </mesh>
              <mesh
                position={[0, 0.0015, 0]}
                rotation={[-Math.PI / 2, 0, 0]}
                onPointerOver={(e) => {
                  if (!isDeskIdle && !isOverheadDocs) return;
                  e.stopPropagation();
                  onHoverLabel(lang === 'zh' ? '家庭合影' : 'Family Photograph');
                  document.body.style.cursor = isOverheadDocs ? 'grab' : 'pointer';
                }}
                onPointerMove={(e) => {
                  if (actStage < 2 || !isOverheadDocs || !e.uv) return;
                  const nx = e.uv.x;
                  const ny = 1 - e.uv.y;
                  const speed = Math.hypot(
                    nx - photoPointerRef.current.x,
                    ny - photoPointerRef.current.y
                  );
                  if (speed > 0.11) {
                    photoRapidUntilRef.current = performance.now() + 160;
                  }
                  photoPointerRef.current = { x: nx, y: ny, active: true };
                }}
                onPointerOut={(e) => {
                  e.stopPropagation();
                  photoPointerRef.current.active = false;
                  onHoverLabel(null);
                  document.body.style.cursor = 'default';
                }}
                onPointerDown={(e) => handleSurfacePointerDown(key, e)}
              >
                <planeGeometry args={[item.w, item.h]} />
                <meshStandardMaterial {...PAPER_FACE} map={photoAsset.texture} roughness={0.55} />
              </mesh>
            </group>
          );
        }

        if (key === 'ref101' || key === 'ref102') {
          const refSpec = getDeskReference(actStage, key, lang);
          return (
            <group
              key={key}
              ref={(el) => {
                itemGroupRefs.current[key] = el;
              }}
              position={[item.x, yPos, item.z]}
              rotation={[0, 0, 0]}
            >
              <mesh receiveShadow>
                <boxGeometry args={[item.w, 0.0014, item.h]} />
                <meshStandardMaterial color="#d2c9b4" roughness={0.9} flatShading />
              </mesh>
              <mesh
                position={[0, 0.001, 0]}
                rotation={[-Math.PI / 2, 0, 0]}
                onPointerOver={(e) => {
                  if (!isDeskIdle && !isOverheadDocs) return;
                  e.stopPropagation();
                  onHoverLabel(lang === 'zh' ? refSpec.mastheadZh : refSpec.mastheadEn);
                  document.body.style.cursor = isOverheadDocs ? 'grab' : 'pointer';
                }}
                onPointerOut={(e) => {
                  e.stopPropagation();
                  onHoverLabel(null);
                  document.body.style.cursor = 'default';
                }}
                onPointerDown={(e) => handleSurfacePointerDown(key, e)}
              >
                <planeGeometry args={[item.w, item.h]} />
                <meshBasicMaterial {...PAPER_FACE} map={refTextures[key].texture} toneMapped={false} />
              </mesh>
            </group>
          );
        }

        // Deliverable Official Filing Ledger Dossiers (d101, d102, d103)
        const docSpec = getDeskDossier(actStage, key, lang);
        const dState = dossiers[key] ?? DEFAULT_DOSSIERS[key];

        return (
          <group
            key={key}
            ref={(el) => {
              itemGroupRefs.current[key] = el;
            }}
            position={[item.x, yPos, item.z]}
            rotation={[0, 0, 0]}
          >
            {/* Paper Slab */}
            <mesh castShadow receiveShadow>
              <boxGeometry args={[item.w, 0.0018, item.h]} />
              <meshStandardMaterial color="#e6dfd0" roughness={0.86} flatShading />
            </mesh>
            {/* High-Res 1024x1360 Ledger + Baked Redaction Strokes + Approved Stamp */}
            <mesh
              position={[0, 0.0012, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              onPointerOver={(e) => {
                if (!isDeskIdle && !isOverheadDocs) return;
                e.stopPropagation();
                onHoverLabel(
                  lang === 'zh'
                    ? `${docSpec.code} · ${docSpec.titleZh}`
                    : `${docSpec.code} · ${docSpec.titleEn}`
                );
                document.body.style.cursor =
                  isOverheadDocs &&
                  (markerMode || altHeldRef.current) &&
                  dState.status === 'pending'
                    ? 'crosshair'
                    : isOverheadDocs
                    ? 'grab'
                    : 'pointer';
              }}
              onPointerOut={(e) => {
                e.stopPropagation();
                onHoverLabel(null);
                document.body.style.cursor = 'default';
              }}
              onPointerDown={(e) => handleSurfacePointerDown(key, e)}
            >
              <planeGeometry args={[item.w, item.h]} />
              <meshBasicMaterial {...PAPER_FACE} map={dossierTextures[key].texture} toneMapped={false} />
            </mesh>

            {/* Physical Returned Feedback Slip Clipped to Dossier Top-Left */}
            {dState.feedbackSlip && (!previousSubmission || lastSubmissionRef.current?.id !== key) && (
              <FeedbackSlip3DMesh
                slip={dState.feedbackSlip}
                lang={lang}
                position={[-item.w * 0.14, SLIP_Y_OFFSET, -item.h * 0.46]}
              />
            )}
          </group>
        );
      })}

      {/* 2. PHYSICAL 3D CORRECTION TAG CARDS (LOOSE & CLIPPED TO DOSSIERS) */}
      {tagCards.map((card) => {
        if (card.attachedDocId && !surfaceKeys.includes(card.attachedDocId)) return null;
        const looseIndex = looseTagIndices.get(card.id) ?? 0;
        const liveGroup = tagGroupRefs.current[card.id];
        const pos: [number, number, number] = activeTagRef.current === card.id && liveGroup
          ? [liveGroup.position.x, HAND_HEIGHT, liveGroup.position.z]
          : getTagCard3DPos(card, looseIndex);
        const attachedCode = card.attachedDocId
          ? getDeskDossier(actStage, card.attachedDocId, lang).code
          : null;
        return (
          <TagCard3DMesh
            key={card.id}
            heightScale={looseIndex < 4 ? 1 : overflowTagStep / 0.0032}
            card={card}
            lang={lang}
            position={pos}
            groupRef={(group) => { tagGroupRefs.current[card.id] = group; }}
            isOverheadDocs={isOverheadDocs}
            isDeskIdle={isDeskIdle}
            attachedCode={attachedCode}
            onPointerDown={(event, setClipReady) => handleTagCardPointerDown(card, looseIndex, event, setClipReady)}
            onHoverLabel={onHoverLabel}
          />
        );
      })}

      {previousSubmission && (
        <group position={RECEIPT_POS} scale={[1, 0.2, 1]}>
          <FeedbackSlip3DMesh slip={previousSubmission} lang={lang} position={[0, 0, 0]} />
        </group>
      )}

      {/* 3. RECESSED METALLIC / BRASS PNEUMATIC TUBE STATION (RIGHT DESK EDGE) */}
      <PneumaticStation3D
        lang={lang}
        isDeskIdle={isDeskIdle}
        isOverheadDocs={isOverheadDocs}
        hatchOpen={chuteDragHover || chuteIntakeRef.current !== null}
        processing={activeChuteOp !== null}
        delivery={activeChuteOp?.kind === 'delivery' ? activeChuteOp.itemId : undefined}
        onEnterDocs={onEnterDocsFocus}
        onHoverLabel={onHoverLabel}
      />

      {/* 4. SLOPED TAG CARD HOLDER (UPPER-RIGHT OF DESK — CLICK TO DISPENSE) */}
      <group
        position={TAG_HOLDER_POS}
        rotation={[0, -0.06, 0]}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          if (!isDeskIdle && !isOverheadDocs) return;
          e.stopPropagation();
          onHoverLabel(lang === 'zh' ? '抽取更正分类卡' : 'Dispense Correction Tag');
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          onHoverLabel(null);
          document.body.style.cursor = 'default';
        }}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          if (!isDeskIdle && !isOverheadDocs) return;
          e.stopPropagation();
          if (isDeskIdle) {
            onEnterDocsFocus();
            return;
          }
          soundEngine.playPaperRustle();
          onDispenseTagCard?.();
        }}
      >
        {/* Walnut / Steel Sloped Card Tray Base */}
        <mesh position={[0, 0.009, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.154, 0.016, 0.114]} />
          <meshStandardMaterial color="#292d28" roughness={0.72} flatShading />
        </mesh>
        <mesh position={[0, 0.019, 0.003]} rotation={[-0.08, 0, 0]}>
          <boxGeometry args={[0.144, 0.012, 0.098]} />
          <meshStandardMaterial color="#4c5146" metalness={0.25} roughness={0.68} flatShading />
        </mesh>
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * 0.069, 0.033, 0.003]} rotation={[-0.08, 0, 0]}>
            <boxGeometry args={[0.008, 0.016, 0.091]} />
            <meshStandardMaterial color="#677064" metalness={0.45} roughness={0.55} flatShading />
          </mesh>
        ))}
        <mesh position={[0, 0.028, -0.046]}>
          <boxGeometry args={[0.136, 0.014, 0.007]} />
          <meshStandardMaterial color="#8d8061" metalness={0.55} roughness={0.44} flatShading />
        </mesh>
        {/* Stacked Blank Cream Tag Cards Peeking Out */}
        {[0, 1, 2, 3].map((ci) => (
          <mesh
            key={ci}
            position={[0, 0.027 + ci * 0.003, 0.004 - ci * 0.002]}
            rotation={[-0.08, 0, 0]}
          >
            <boxGeometry args={[0.116, 0.0022, 0.076]} />
            <meshStandardMaterial
              color={ci === 3 ? '#f0e7d0' : '#dfd4b8'}
              roughness={0.85}
              flatShading
            />
          </mesh>
        ))}
        {/* Header Stripe Painted on Top Card */}
        <mesh position={[0, 0.039, -0.022]} rotation={[-Math.PI / 2 - 0.08, 0, 0]}>
          <planeGeometry args={[0.108, 0.014]} />
          <meshStandardMaterial {...PAPER_FACE} color="#36322b" roughness={0.8} />
        </mesh>
      </group>

      {/* 5. SLIM CHISEL-TIP BLACK MARKER (PARKED CLEANLY ON LOWER-RIGHT MAT EDGE) */}
      <group
        position={[
          MARKER_PARK_POS[0],
          MARKER_PARK_POS[1] + 0.007,
          MARKER_PARK_POS[2],
        ]}
        rotation={[0, -0.14, Math.PI / 2]}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          if (!isDeskIdle && !isOverheadDocs) return;
          e.stopPropagation();
          markerHoverRef.current = true;
          document.body.style.cursor = 'pointer';
          onHoverLabel(
            markerMode
              ? lang === 'zh'
                ? '放回斜头记号笔'
                : 'Return Marker'
              : lang === 'zh'
              ? '斜头记号笔'
              : 'Chisel-Tip Marker'
          );
        }}
        onPointerOut={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          markerHoverRef.current = false;
          onHoverLabel(null);
          document.body.style.cursor = 'default';
        }}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          if (!isDeskIdle && !isOverheadDocs) return;
          e.stopPropagation();
          soundEngine.playKeyClick();
          if (isDeskIdle) {
            onEnterDocsFocus();
          }
          onToggleMarkerMode();
        }}
      >
        <mesh>
          <boxGeometry args={[0.026, 0.16, 0.045]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
        {/* Subtle Desk Pen-Rest Groove (remains clickable to return marker when equipped) */}
        <mesh position={[-0.005, 0, 0]}>
          <boxGeometry args={[0.003, 0.145, 0.022]} />
          <meshStandardMaterial
            ref={markerParkMaterialRef}
            emissive="#8c6c3c"
            color={markerMode ? '#3b352a' : '#232824'}
            roughness={0.82}
            flatShading
          />
        </mesh>

        {/* Parked Marker Pen Body — hidden while held in hand so zero duplicate pens appear */}
        <group visible={!markerMode}>
          {/* Slim Black Barrel */}
          <mesh castShadow>
            <cylinderGeometry args={[0.0072, 0.0072, 0.125, 8]} />
            <meshStandardMaterial color="#18181a" roughness={0.48} flatShading />
          </mesh>
          {/* Cream Archival Label Band */}
          <mesh position={[0, -0.01, 0]}>
            <cylinderGeometry args={[0.0075, 0.0075, 0.048, 8]} />
            <meshStandardMaterial color="#dbd2bf" roughness={0.68} flatShading />
          </mesh>
          {/* Crimson Cap Collar */}
          <mesh position={[0, 0.054, 0]}>
            <cylinderGeometry args={[0.0076, 0.0076, 0.014, 8]} />
            <meshStandardMaterial color="#872328" roughness={0.5} flatShading />
          </mesh>
          {/* Flat Rectangular Chisel Nib */}
          <mesh position={[0, 0.07, 0]}>
            <boxGeometry args={[0.005, 0.015, 0.0095]} />
            <meshStandardMaterial color="#0b0b0c" roughness={0.85} flatShading />
          </mesh>
        </group>
      </group>

      {/* Floating Held Chisel-Tip Marker Tip Indicator Following Pointer When Equipped */}
      <group ref={heldMarkerRef} visible={false} quaternion={MARKER_ROTATION}>
        <mesh position={[0, 0.068, 0]}>
          <cylinderGeometry args={[0.0065, 0.0065, 0.115, 8]} />
          <meshStandardMaterial color="#1b1b1d" roughness={0.45} flatShading />
        </mesh>
        <mesh position={[0, 0.016, 0]}>
          <cylinderGeometry args={[0.0068, 0.0068, 0.014, 8]} />
          <meshStandardMaterial color="#8f2429" roughness={0.5} flatShading />
        </mesh>
        <mesh position={[0, 0.007, 0]}>
          <boxGeometry args={[0.005, 0.014, 0.0095]} />
          <meshStandardMaterial color="#0b0b0c" roughness={0.9} flatShading />
        </mesh>
      </group>

      <mesh ref={nibPreviewRef} visible={false} rotation={[-Math.PI / 2, 0, Math.PI / 12]}>
        <planeGeometry args={[0.0032, 0.012]} />
        <meshBasicMaterial {...PAPER_FACE} color="#17140f" transparent opacity={0.55} depthWrite={false} />
      </mesh>

      {/* 6. CLOTH-BOUND HARDCOVER EMPLOYEE MANUAL (LEFT EDGE OF DESK — CLICK TO OPEN) */}
      <group
        position={MANUAL_BOOK_POS}
        rotation={[0, 0, 0]}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          if (!isDeskIdle && !isOverheadDocs) return;
          e.stopPropagation();
          onHoverLabel(lang === 'zh' ? '员工操作手册' : 'Employee Manual');
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          onHoverLabel(null);
          document.body.style.cursor = 'default';
        }}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          if (!isDeskIdle && !isOverheadDocs) return;
          e.stopPropagation();
          soundEngine.playManualFlip();
          onOpenManual?.();
        }}
      >
        {/* Cream Page Block */}
        <mesh position={[0.003, 0.011, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.148, 0.018, 0.214]} />
          <meshStandardMaterial color="#dfd6c3" roughness={0.86} flatShading />
        </mesh>
        {/* Cloth-Bound Hardcover Board */}
        <mesh position={[0, 0.022, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.156, 0.004, 0.222]} />
          <meshStandardMaterial color="#232a25" roughness={0.78} flatShading />
        </mesh>
        {/* High-Res Embossed Cover Art (TCD-HB-2583) */}
        <mesh position={[0, 0.0246, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.154, 0.22]} />
          <meshStandardMaterial {...PAPER_FACE} map={manualCoverTex} roughness={0.75} />
        </mesh>
      </group>

      {deskBiscuitsCount > 0 && (
        <group
          position={[-0.48, DESK_TOP_Y + 0.004, 0.51]}
          rotation={[0, 0.04, 0]}
          onPointerOver={(event) => {
            if (!isDeskIdle && !isOverheadDocs) return;
            event.stopPropagation();
            setBiscuitHovered(true);
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            setBiscuitHovered(false);
            document.body.style.cursor = 'default';
          }}
          onClick={(event) => {
            if (!isDeskIdle && !isOverheadDocs) return;
            event.stopPropagation();
            onEatDeskBiscuit?.();
          }}
        >
          <ReedBiscuitPackMesh highlighted={biscuitHovered} />
        </group>
      )}

      {/* 8. UNIFIED 3D OPTICAL MAGNIFYING GLASS (LIVE 2.0X SAMPLING PAPERS & FAMILY PHOTO) */}
      {hasMagnifierOnDesk && !isMagnifierFocused && (
        <group
          ref={magGroupRef}
          position={[magPosRef.current.x, magDraggingRef.current ? MAGNIFIER_DRAG_Y : MAGNIFIER_REST_Y, magPosRef.current.z]}
          rotation={[0, magPosRef.current.rotY, 0]}
          onPointerOver={(e: ThreeEvent<PointerEvent>) => {
            if (!isDeskIdle && !isOverheadDocs) return;
            e.stopPropagation();
            onHoverLabel(lang === 'zh' ? '光学放大镜' : 'Optical Magnifier');
            if (isOverheadDocs) updateMagnifierLens(true);
            document.body.style.cursor = isOverheadDocs ? 'grab' : 'pointer';
          }}
          onPointerOut={(e: ThreeEvent<PointerEvent>) => {
            e.stopPropagation();
            onHoverLabel(null);
            document.body.style.cursor = 'default';
          }}
          onPointerDown={handleMagnifierPointerDown}
        >
          <group position={[0, 0.013, 0]}>
            {/* Unified Tarnished Brass Lens Rim */}
            <mesh position={[0, 0, -0.045]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <torusGeometry args={[0.055, 0.0085, 6, 12]} />
              <meshStandardMaterial
                color="#9e874e"
                metalness={0.74}
                roughness={0.38}
                flatShading
              />
            </mesh>
            {/* Live 2.0x Magnified Optical Glass Disc */}
            <mesh position={[0, 0.001, -0.045]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.049, 24]} />
              <meshBasicMaterial map={magLensTexture} />
            </mesh>
            {/* Brass Ferrule + Faceted Dark Walnut Handle + Brass Butt Cap */}
            <mesh position={[0, 0, 0.018]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.01, 0.011, 0.022, 6]} />
              <meshStandardMaterial
                color="#b29858"
                metalness={0.76}
                roughness={0.35}
                flatShading
              />
            </mesh>
            <mesh position={[0, 0, 0.082]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.011, 0.0085, 0.115, 6]} />
              <meshStandardMaterial color="#2a1f18" roughness={0.62} flatShading />
            </mesh>
            <mesh position={[0, 0, 0.142]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.009, 0.007, 0.008, 6]} />
              <meshStandardMaterial
                color="#b29858"
                metalness={0.76}
                roughness={0.35}
                flatShading
              />
            </mesh>
          </group>
        </group>
      )}
    </group>
  );
};
