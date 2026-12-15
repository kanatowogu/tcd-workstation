import { getDeskDossier } from '../utils/campaignDesk';
import { PlanterBase, FoldedLeaf, FileBoxTrim, MakerSeal, MintPress, TinLatch, TinLidLining, CabinetFrame, ArchivePull, DrawerBeading, LampCap, LampMechanics, LunchClips } from './WorkshopJoinery';
import { horrorEventEngine } from '../utils/horrorEventEngine';
import type { ActStage } from '../types';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TRANSFERABLE_ITEMS_CATALOG } from '../data/bureaucraticDocs';
import { getCampaignScript } from '../data/campaignScript';
import { DeskFileId, DrawerItemId, Language, isDrawerEvidence } from '../types';
import { soundEngine } from '../utils/soundEngine';
import { BloomingMugOverlay, CabinetRootGrowth, DrawerSeamSinew, LampRootGrowth } from './OrganicMutations3D';
import { useOrganSurface } from './useOrganSurface';
import {
  createCabinetLabelTexture,
  createCassetteLabelTexture,
  createDialWheelTexture,
  createDossierFolderTexture,
  createLoopingCalendarTexture,
  createLunchboxNoteTexture,
  createManualCoverTexture,
  createMemoSlipTexture,
  createMoldedFinishTexture,
  organFinish,
  createPadlockBodyTexture,
  createPolaroidCanvasTexture,
  createStampFaceTexture,
  createSteelHaspTexture,
  createStickyNoteTexture,
  createTapeDeckFaceTexture,
} from '../utils/canvasTextures';

interface InteractablePropProps {
  restPosition: [number, number, number];
  restRotation: [number, number, number];
  inspectPosition?: [number, number, number];
  horrorInspectStage?: ActStage;
  inspectRotation?: [number, number, number];
  inspectScale?: number;
  minDistance?: number;
  maxDistance?: number;
  defaultDistance?: number;
  hoverOffset?: [number, number, number];
  hoverLabel?: string;
  showWorldPrompt?: boolean;
  isFocused: boolean;
  interactionEnabled?: boolean;
  onSelect: () => void;
  onHoverChange?: (hovered: boolean) => void;
  children: React.ReactNode;
}

const INSPECT_CAM_ORIGIN = new THREE.Vector3(0, 1.50, 2.34);
const INSPECT_VIEW_DIR = new THREE.Vector3(-0.12, 0.90 - 1.50, -0.15 - 2.34).normalize();
const WORLD_UP_AXIS = new THREE.Vector3(0, 1, 0);
const WORLD_RIGHT_AXIS = new THREE.Vector3(1, 0, 0);

export const InteractableProp: React.FC<InteractablePropProps> = ({
  restPosition,
  restRotation,
  horrorInspectStage,
  inspectRotation = [0.25, 0, 0],
  inspectScale = 1.35,
  minDistance = 0.46,
  maxDistance = 1.12,
  defaultDistance = 0.74,
  hoverOffset = [0, 0.025, 0],
  hoverLabel,
  showWorldPrompt = true,
  isFocused,
  interactionEnabled = true,
  onSelect,
  onHoverChange,
  children,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  const targetPos = useMemo(() => new THREE.Vector3(), []);
  const targetScale = useMemo(() => new THREE.Vector3(), []);
  const restQuat = useMemo(
    () => new THREE.Quaternion().setFromEuler(new THREE.Euler(...restRotation)),
    [restRotation[0], restRotation[1], restRotation[2]]
  );

  const targetQuatRef = useRef<THREE.Quaternion>(new THREE.Quaternion());
  const underside = useRef<THREE.Group>(null);
  const targetDistRef = useRef<number>(defaultDistance);
  const dragStateRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });

  useEffect(() => {
    if (!isFocused) {
      dragStateRef.current.active = false;
      return;
    }

    targetQuatRef.current.setFromEuler(new THREE.Euler(...inspectRotation));
    const initialQuat = targetQuatRef.current.clone();
    let seenUnderside = false;
    targetDistRef.current = defaultDistance;
    document.body.style.cursor = 'grab';

    const qYaw = new THREE.Quaternion();
    const qPitch = new THREE.Quaternion();

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const targetEl = e.target as HTMLElement | null;
      if (
        targetEl?.closest(
          '.cg-window, .hud-top-right, .hud-corner-gear-wrap, .dev-menu-root, button, input, .prop-inspect-hint-bar'
        )
      ) {
        return;
      }
      dragStateRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
      document.body.style.cursor = 'grabbing';
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragStateRef.current.active) return;
      const dx = e.clientX - dragStateRef.current.lastX;
      const dy = e.clientY - dragStateRef.current.lastY;
      dragStateRef.current.lastX = e.clientX;
      dragStateRef.current.lastY = e.clientY;

      qYaw.setFromAxisAngle(WORLD_UP_AXIS, dx * 0.0085);
      qPitch.setFromAxisAngle(WORLD_RIGHT_AXIS, dy * 0.0085);
      targetQuatRef.current.premultiply(qYaw).premultiply(qPitch).normalize();
      if (!seenUnderside && horrorInspectStage && horrorInspectStage >= 2 &&
          initialQuat.angleTo(targetQuatRef.current) > THREE.MathUtils.degToRad(160)) {
        seenUnderside = true;
        if (underside.current) underside.current.visible = true;
        horrorEventEngine.trigger('inspect', horrorInspectStage);
      }
    };

    const onPointerUp = () => {
      if (!dragStateRef.current.active) return;
      dragStateRef.current.active = false;
      document.body.style.cursor = 'grab';
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      targetDistRef.current = THREE.MathUtils.clamp(
        targetDistRef.current + e.deltaY * 0.00065,
        minDistance,
        maxDistance
      );
    };

    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    window.addEventListener('blur', onPointerUp);
    window.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      dragStateRef.current.active = false;
      document.body.style.cursor = 'default';
      if (underside.current) underside.current.visible = false;
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('blur', onPointerUp);
      window.removeEventListener('wheel', onWheel);
    };
  }, [
    isFocused,
    horrorInspectStage,
    defaultDistance,
    minDistance,
    maxDistance,
    inspectRotation[0],
    inspectRotation[1],
    inspectRotation[2],
  ]);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const speed = 1 - Math.exp(-Math.min(.1,delta) * 12);

    if (isFocused) {
      targetPos
        .copy(INSPECT_CAM_ORIGIN)
        .addScaledVector(INSPECT_VIEW_DIR, targetDistRef.current);
      targetScale.setScalar(inspectScale);

      groupRef.current.position.lerp(targetPos, speed);
      groupRef.current.scale.lerp(targetScale, speed);
      groupRef.current.quaternion.slerp(targetQuatRef.current, speed);
    } else {
      const ox = hovered ? hoverOffset[0] : 0;
      const oy = hovered ? hoverOffset[1] : 0;
      const oz = hovered ? hoverOffset[2] : 0;
      targetPos.set(
        restPosition[0] + ox,
        restPosition[1] + oy,
        restPosition[2] + oz
      );
      targetScale.setScalar(hovered ? 1.03 : 1);

      groupRef.current.position.lerp(targetPos, speed);
      groupRef.current.scale.lerp(targetScale, speed);
      groupRef.current.quaternion.slerp(restQuat, speed);
    }
  });

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (isFocused || !interactionEnabled) return;
    setHovered(true);
    onHoverChange?.(true);
    document.body.style.cursor = 'pointer';
  };

  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHovered(false);
    onHoverChange?.(false);
    if (!isFocused) {
      document.body.style.cursor = 'default';
    }
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (isFocused || !interactionEnabled) return;
    onSelect();
  };

  return (
    <group
      ref={groupRef}
      position={restPosition}
      rotation={restRotation}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onClick={handleClick}
    >
      {children}
      {horrorInspectStage !== undefined && <group ref={underside} visible={false} position={[.008, -.009, -.003]}>
        <mesh scale={[.019, .0035, .009]}><sphereGeometry args={[1, 9, 5]} /><meshStandardMaterial color="#7e4742" roughness={.22} /></mesh>
        <mesh position={[0, -.003, 0]} scale={[.007, .002, .006]}><sphereGeometry args={[1, 9, 5]} /><meshStandardMaterial color="#bbac92" roughness={.27} /></mesh>
        <mesh position={[0, -.005, 0]} scale={[.003, .001, .002]}><sphereGeometry args={[1, 7, 4]} /><meshStandardMaterial color="#2c1619" /></mesh>
      </group>}
      {/* Subtle rim highlight when hovered on desk */}
      {hovered && !isFocused && interactionEnabled && (
        <pointLight
          position={[-0.108, 0.214, 0.09]}
          intensity={0.042}
          distance={0.42}
          decay={1.6}
          color="#fff2d6"
        />
      )}
    </group>
  );
};

/* ============================================================================
   1. ALUMINUM LUNCHBOX 3D LOW-POLY MESH (prop_lunchbox)
   ============================================================================ */
export const LunchboxMesh: React.FC<{ lensBroken: boolean; lang: Language }> = ({
  lensBroken,
  lang,
}) => {
  const noteTex = useMemo(
    () => createLunchboxNoteTexture(lensBroken, lang),
    [lensBroken, lang]
  );
  const bodyGeometry = useMemo(() => new RoundedBoxGeometry(0.26, 0.075, 0.17, 1, 0.009), []);
  const lidGeometry = useMemo(() => new RoundedBoxGeometry(0.268, 0.024, 0.176, 1, 0.008), []);
  useEffect(() => () => noteTex.dispose(), [noteTex]);
  useEffect(() => () => {
    bodyGeometry.dispose();
    lidGeometry.dispose();
  }, [bodyGeometry, lidGeometry]);

  return (
    <group>
      <LunchClips />
      <mesh position={[0, 0.04, 0]} geometry={bodyGeometry} castShadow receiveShadow>
        <meshStandardMaterial
          color={lensBroken ? '#422620' : '#b5afa4'}
          roughness={lensBroken ? 0.85 : 0.42}
          metalness={lensBroken ? 0.35 : 0.49}
          flatShading
        />
      </mesh>

      {/* Dark Interior Cavity */}
      <mesh position={[0, 0.079, 0]}>
        <boxGeometry args={[0.24, 0.006, 0.15]} />
        <meshStandardMaterial
          color={lensBroken ? '#1f080a' : '#2e261f'}
          roughness={0.9}
          flatShading
        />
      </mesh>

      {/* Mutated Contents when Lens Broken */}
      {lensBroken && (
        <group position={[0, 0.088, 0]}>
          <mesh position={[-0.04, 0.008, 0.01]} rotation={[0.1, 0.4, -0.15]}>
            <boxGeometry args={[0.09, 0.012, 0.06]} />
            <meshStandardMaterial color="#b8ae9c" roughness={0.9} flatShading />
          </mesh>
          <mesh position={[0.05, 0.01, -0.02]} rotation={[-0.15, -0.3, 0.2]}>
            <boxGeometry args={[0.08, 0.015, 0.06]} />
            <meshStandardMaterial color="#9e9280" roughness={0.9} flatShading />
          </mesh>
          <mesh position={[0, 0.02, 0.02]} rotation={[0, 0.5, 0.2]}>
            <boxGeometry args={[0.045, 0.005, 0.008]} />
            <meshStandardMaterial
              color="#d92638"
              roughness={0.4}
              metalness={0.5}
              flatShading
            />
          </mesh>
          <mesh position={[-0.03, 0.022, -0.02]} rotation={[0.2, -0.4, -0.1]}>
            <boxGeometry args={[0.045, 0.005, 0.008]} />
            <meshStandardMaterial
              color="#d92638"
              roughness={0.4}
              metalness={0.5}
              flatShading
            />
          </mesh>
        </group>
      )}

      {/* Slightly Ajar Upper Lid */}
      <group
        position={[0, 0.078, -0.08]}
        rotation={[lensBroken ? -0.52 : -0.16, 0, 0]}
      >
        <mesh position={[0, 0.012, 0.08]} geometry={lidGeometry} castShadow receiveShadow>
          <meshStandardMaterial
            color={lensBroken ? '#4d2b24' : '#c4beb2'}
            roughness={lensBroken ? 0.8 : 0.38}
            metalness={lensBroken ? 0.3 : 0.54}
            flatShading
          />
        </mesh>

        {/* Warm Sticky Note / Mutated Patch on Top of Lid */}
        <mesh
          position={[0.01, 0.025, 0.08]}
          rotation={[-Math.PI / 2, 0, -0.06]}
        >
          <planeGeometry args={[0.16, 0.085]} />
          <meshStandardMaterial map={noteTex} roughness={0.85} />
        </mesh>
      </group>

      {/* Front Metal Latch Clasp */}
      <mesh position={[0, 0.055, 0.088]}>
        <boxGeometry args={[0.042, 0.03, 0.01]} />
        <meshStandardMaterial
          color="#787166"
          roughness={0.4}
          metalness={0.7}
          flatShading
        />
      </mesh>
      <mesh position={[0, 0.061, 0.096]}>
        <boxGeometry args={[0.031, 0.019, 0.006]} />
        <meshStandardMaterial color="#9e9786" roughness={0.45} metalness={0.45} flatShading />
      </mesh>
    </group>
  );
};

/* ============================================================================
   2. STAINED CERAMIC COFFEE MUG & INDEPENDENT COASTER (prop_mug)
   ============================================================================ */
export const CoffeeCoasterMesh: React.FC<{
  lensBroken: boolean;
  actStage?: 1 | 2 | 3 | 4;
  route?: 'neutral' | 'A' | 'B';
  position: [number, number, number];
  rotation?: [number, number, number];
}> = ({ lensBroken, actStage = 1, route = 'neutral', position, rotation = [0, 0, 0] }) => {
  const isS3A = actStage >= 3 && route === 'A';
  const isS3B = actStage >= 3 && route === 'B';
  return (
    <group position={position} rotation={rotation} scale={1.15}>
      {/* Square Cork/Paper Coaster (stays grounded on desk when mug is picked up) */}
      <mesh position={[0, 0.004, 0]} receiveShadow>
        <boxGeometry args={[0.13, 0.008, 0.13]} />
        <meshStandardMaterial
          color={isS3B ? '#6e5a63' : isS3A || lensBroken ? '#2e1517' : '#a89982'}
          roughness={0.9}
          flatShading
        />
      </mesh>
      {/* Dark Coffee Stain Ring on Coaster */}
      <mesh position={[0.008, 0.009, 0.005]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.042, 0.052, 12]} />
        <meshBasicMaterial
          color={isS3B ? '#c47b8c' : isS3A || lensBroken ? '#4a0c12' : '#4a3221'}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
};

const MUG_PROFILE = [
  [0,4], [28,4], [31,1], [34,1], [36,5], [41,9], [44,15], [45,21], [45,26],
  [46,28], [46,65], [45,69], [45,80], [46,86], [48,89], [48,94], [47,96],
  [45,97], [43,97], [41,95], [40,89], [37,21], [34,16], [28,14], [0,14],
].map(([r,h]) => new THREE.Vector2(r*.001,h*.001));

const MUG_GRIP = new THREE.CatmullRomCurve3([
  [41,79], [58,81], [75,78], [81,70], [79,52], [68,34], [57,26], [41,23],
].map(([x,y]) => new THREE.Vector3(x*.001,y*.001,0)));
const PASTILLE = [[0,-3.3],[7,-3.3],[9,-2.7],[10,-1.7],[10,1.7],[9.4,2.7],[8.6,3.3],[8,3.6],[7,3.7],[6.8,3.3],[0,3.3]]
  .map(([r,h])=>new THREE.Vector2(r*.001,h*.001));

function useSupplyLabel(kind: 'mint' | 'coffee' | 'biscuit') {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 64;
    const ctx = canvas.getContext('2d')!;
    const [base, band, ink, accent, title, line] = {
      mint: ['#215753', '#163d3a', '#dde8cb', '#7fb8a8', 'SEA BREEZE', 'POCKET MINTS'],
      coffee: ['#592c20', '#3d1d15', '#f2d39c', '#c78b4b', 'CAT BRAND', 'DARK ROAST'],
      biscuit: ['#a67e49', '#7d5b32', '#2e1f15', '#dfc08a', 'LITTLE REED', 'WAFER BISCUITS'],
    }[kind];

    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 128, 64);

    // Recessed archival header/footer trim bands
    ctx.fillStyle = band;
    ctx.fillRect(0, 0, 128, 10);
    ctx.fillRect(0, 53, 128, 11);

    ctx.fillStyle = accent;
    ctx.fillRect(0, 10, 128, 2);
    ctx.fillRect(0, 51, 128, 2);

    if (kind === 'coffee') {
      ctx.textAlign = 'center';
      for(const x of [32,96]) {
        ctx.fillStyle=ink;
        ctx.beginPath();
        ctx.moveTo(x-7,13); ctx.lineTo(x-3,16); ctx.lineTo(x+3,16);
        ctx.lineTo(x+7,13); ctx.lineTo(x+6,21); ctx.lineTo(x,24);
        ctx.lineTo(x-6,21); ctx.fill();
        ctx.fillStyle=base;
        ctx.fillRect(x-4,18,3,1); ctx.fillRect(x+1,18,3,1);
        ctx.font='bold 9px serif';
        ctx.fillStyle=ink;
        ctx.fillText(title,x,35);
        ctx.font='bold 7px monospace';
        ctx.fillStyle=accent;
        ctx.fillText(line,x,45);
      }
    } else {
      const sea = kind==='mint';
      const paper = sea ? '#e2e4bb' : '#f5daa1';
      const print = sea ? '#194448' : '#68271c';
      ctx.fillStyle=print;
      ctx.fillRect(0,0,128,64);
      ctx.fillStyle=paper;
      ctx.fillRect(4,4,120,56);
      ctx.strokeStyle=print;
      ctx.strokeRect(6.5,6.5,115,51);
      ctx.fillStyle=print;
      ctx.fillRect(9,9,38,46);
      ctx.beginPath();
      ctx.fillStyle=sea?'#efb15b':'#da7e3b';
      ctx.arc(28,26,13,0,Math.PI*2);
      ctx.fill();
      ctx.strokeStyle=paper;
      ctx.lineWidth=1.5;
      if(sea) {
        for(let i=0;i<5;i++){
          const y=31+i*5;
          ctx.beginPath();
          ctx.moveTo(10,y);
          ctx.bezierCurveTo(22,y-12,31,y+10,46,y-2);
          ctx.stroke();
        }
      } else {
        for(let i=-1;i<=1;i++){
          const x=28+10*i;
          ctx.beginPath();
          ctx.moveTo(27+i*3,55); ctx.quadraticCurveTo(28+i*3,38,x,24+5*i*i);ctx.stroke();
          ctx.fillStyle=paper;ctx.fillRect(x-2,18+5*i*i,4,12);
        }
      }
      ctx.fillStyle=print;
      ctx.textAlign='center';
      ctx.font='900 16px Georgia, serif';
      const words=title.split(' ');
      ctx.fillText(words[0],84,24,66);ctx.fillText(words[1],84,39,66);
      ctx.fillRect(52,43,64,1);
      ctx.font='bold 7px monospace';
      ctx.fillText(line,84,52,66);
    }

    // Subtle vintage paper/tin scuffing & dither grain
    ctx.fillStyle = '#ffffff14';
    for (let i = 0; i < 160; i++) ctx.fillRect((i * 53) % 128, (i * 19 + Math.floor(i / 3)) % 64, 2, 1);
    ctx.fillStyle = '#00000018';
    for (let i = 0; i < 95; i++) ctx.fillRect((i * 37 + 11) % 128, (i * 29 + 5) % 64, 1, 1);

    // Keep the readable front panel, but unfold two lacquered gussets and a
    // crimped reverse instead of projecting the title through both sides.
    let printed = canvas;
    if (kind === 'biscuit') {
      printed = document.createElement('canvas');
      printed.width = 128;
      printed.height = 192;
      const ink = printed.getContext('2d')!;
      ink.fillStyle = '#732c22';
      ink.fillRect(0,0,128,192);
      ink.drawImage(canvas,0,32);
      ink.fillStyle = '#e9c38b';
      for (const y of [5, 25, 102, 122]) ink.fillRect(0,y,128,2);
      for (let x=4;x<128;x+=10) {
        ink.fillRect(x,15,4,4);
        ink.fillRect(x,111,4,4);
      }
      ink.fillStyle = '#b37c48';
      ink.fillRect(0,128,128,64);
      ink.fillStyle = '#87532f';
      ink.fillRect(0,153,128,9);
      ink.fillStyle = '#dfb686';
      ink.fillRect(0,154,128,2);
      ink.fillStyle = '#593324';
      ink.font = 'bold 9px monospace';
      ink.fillText('L · 02  /  06',43,177);
      for (let x=1;x<128;x+=3) {
        ink.fillStyle = x%5===0 ? '#190b0529' : '#f5e8ae0a';
        ink.fillRect(x,0,1,192);
      }
    }
    const result = new THREE.CanvasTexture(printed);
    result.colorSpace = THREE.SRGBColorSpace;
    result.magFilter = result.minFilter = THREE.NearestFilter;
    return result;
  }, [kind]);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

// One draw per wafer, including the waffle press, exposed filling and fractured edge.
// Bake the three possible silhouettes once; stacks reuse the same geometry.
function pressWafer(bites: number) {
  const edge = -.048 + bites * .032;
  const parts: THREE.BufferGeometry[] = [];
  function bake(g: THREE.BufferGeometry, tint: string) {
    const count = g.attributes.position.count;
    const c = new THREE.Color(tint);
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) c.toArray(colors, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    parts.push(g);
  }
  for (let i = 0; i < 5; i++) {
    const cream = i % 2 !== 0;
    const w = cream ? .0296 : .031;
    const shape = new THREE.Shape();
    shape.moveTo(-w, edge + .002);
    if (bites) {
      // A broken bite has shallow scallops with shorter, irregular flaked edges.
      for (let k = 1; k < 18; k++) {
        const t = k / 18;
        shape.lineTo((2 * t - 1) * w, edge + .002 + .004 * Math.sin(t * Math.PI)
          + .002 * Math.sin(k * 2.4 + i * .35) + .0013 * Math.cos(k * 1.2));
      }
    } else {
      shape.lineTo(-w + .002, edge);
      shape.lineTo(w - .002, edge);
    }
    shape.lineTo(w, edge + .002);
    shape.lineTo(w, .046);
    shape.lineTo(w - .002, .048);
    shape.lineTo(-w + .002, .048);
    shape.lineTo(-w, .046);
    shape.closePath();
    const sheet = new THREE.ExtrudeGeometry(shape, {
      depth: .0018, bevelSegments: 1, bevelThickness: .00025, bevelSize: .00024,
    });
    sheet.rotateX(Math.PI / 2).translate(0, .001 + i * .0023, 0);
    bake(sheet, cream ? '#633622' : i === 4 ? '#b97934' : '#db9a4f');
  }
  const first = bites ? edge + .008 : edge + .001;
  for (let x = -4; x <= 4; x++) {
    const rib = new THREE.BoxGeometry(.0015, .0011, .047 - first).toNonIndexed();
    bake(rib.translate(x * .0072, .0108, (first + .047) / 2), '#e8b866');
  }
  for (let z = .045; z >= first; z -= .0075) {
    const rib = new THREE.BoxGeometry(.060, .00095, .0016).toNonIndexed();
    bake(rib.translate(0, .0108, z), '#e1a352');
  }
  const result = mergeGeometries(parts);
  parts.forEach(p => p.dispose());
  return result;
}

const pressedWafers = [0, 1, 2].map(pressWafer);
export function ReedWaferMesh({ bites = 0 }: { bites?: number }) {
  if (bites >= 3) return null;
  return <mesh geometry={pressedWafers[bites]} castShadow receiveShadow>
    <meshStandardMaterial vertexColors roughness={.89} flatShading />
  </mesh>;
}

const WAFER_CRUMBS: Array<[number, number, number]> = [
  [-0.02, 0.0105, 0.034], [0.015, 0.0105, 0.022], [-0.006, 0.0105, 0.047],
  [0.022, 0.0105, 0.041], [-0.024, 0.0105, 0.014], [0.005, 0.0105, 0.006],
  [-0.012, 0.0105, -0.004], [0.017, 0.0105, -0.01],
];

export function ReedBiscuitPackMesh({
  highlighted = false,
  remaining = 6,
  peelOpen = false,
}: {
  highlighted?: boolean;
  remaining?: number;
  peelOpen?: boolean;
}) {
  const map = useSupplyLabel('biscuit');
  const visibleWafers = Math.max(0, Math.min(remaining, 6));
  const empty = visibleWafers === 0 && !peelOpen;
  const stackTiers = Math.ceil(visibleWafers / 2);
  const sleeveH = empty ? 0.013 : 0.024 + stackTiers * 0.0082;
  // Fold the printed sheet around the stack, pinching both faces into a fin seal.
  const wrapper = useMemo(()=>{
    const mesh = new THREE.BufferGeometry();
    const xyz:number[]=[], uv:number[]=[], indices:number[]=[];
    // Break the UV seam at the lower right corner so the underside samples
    // only the folded reverse face. Coordinates are normalized across the wrap.
    const section = [
      [-1,0,64],[-1,.82,96],[-.89,.98,98],[0,1,128],[.89,.98,158],[1,.82,160],[1,0,192],
      [1,0,0],[0,0,32],[-1,0,64],
    ];
    for(let j=0;j<=32;j++){
      const u=j/32;
      const fold=Math.min(1,j/6);
      section.forEach(([x,y,v],k)=>{
        const corner=k===7?6:k===9?0:k;
        const torn=j===32 ? .0015*Math.sin(corner*17) : 0;
        xyz.push(x*(.044-.004*fold),.003+sleeveH*(.42*(1-fold)+y*fold)+.0006*Math.sin(j*2+corner),
          -.086+u*(peelOpen?.086:.105)+torn);
        uv.push(u, v/192);
        const n=j*section.length+k;
        const p=n-section.length;
        if(j && k && k!==7) indices.push(p-1,n-1,n,p-1,n,p);
      });
    }
    mesh.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    mesh.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    mesh.setIndex(indices);
    mesh.computeVertexNormals();
    return mesh;
  },[sleeveH,peelOpen]);
  useEffect(()=>()=>wrapper.dispose(),[wrapper]);
  return <group rotation={[0, Math.PI / 2, 0]} position={[0,highlighted?.004:0,0]}>
    <mesh geometry={wrapper} castShadow receiveShadow>
      <meshStandardMaterial map={map} color="#ffdfac" side={THREE.DoubleSide} roughness={.67}/>
    </mesh>
    {Array.from({length:24},(_,i)=><mesh key={i} position={[(i-11.5)*.00365,.003+sleeveH*.42,-.089]} rotation={[0,0,i%2?.28:-.28]}>
      <boxGeometry args={[.0038,.0015,.009]}/>
      <meshStandardMaterial color="#d2ad71" metalness={.32}/>
    </mesh>)}
    <mesh position={[0,.008,.024]} rotation={[0,.02,0]}>
      <boxGeometry args={[.074,.001,.105]}/>
      <meshStandardMaterial color="#f5e7c5" roughness={.38}/>
    </mesh>

    {/* Actual remaining wafers stacked inside the pack (100% diegetic depletion) */}
    {visibleWafers > 0 && Array.from({ length: visibleWafers }, (_, idx) => {
      const col = idx % 2;
      const tier = Math.floor(idx / 2);
      const zOff = .024 - col*.008;
      const yOff = 0.0096 + tier * 0.0102;
      return (
        <group
          key={idx}
          position={[(col - 0.5) * 0.033, yOff, zOff]}
          rotation={[0, (idx % 2 === 0 ? 0.018 : -0.015), 0]}
          scale={[0.50, 0.86, 0.94]}
        >
          <ReedWaferMesh />
        </group>
      );
    })}

    {/* Crumb residue inside the foil tray (more visible as pack empties) */}
    {WAFER_CRUMBS.slice(0, empty ? WAFER_CRUMBS.length : Math.max(2, 7 - visibleWafers)).map(([cx, cy, cz], ci) => (
      <mesh key={ci} position={[cx, empty ? 0.0084 : cy, cz]} rotation={[0.2, ci * 0.9, 0.15]}>
        <boxGeometry args={[0.0052, 0.0022, 0.0042]} />
        <meshStandardMaterial color={ci % 2 ? '#b8853e' : '#d6ac62'} roughness={0.88} flatShading />
      </mesh>
    ))}

    {/* Rolled foil stays inside the sleeve width along both edges. */}
    {[-1,1].map(side => (
      <mesh key={side} position={[side*.037,.010,peelOpen?.037:.046]} rotation={[0,0,side*.94]}>
        <boxGeometry args={[.009,.0012,peelOpen?.074:.056]}/>
        <meshStandardMaterial color="#dfc799" metalness={.36} roughness={.49}/>
      </mesh>
    ))}
  </group>;
}

const TIN_MINTS: Array<[number, number]> = [
  [-1, -1], [0, -1], [1, -1],
  [-1, 1], [0, 1], [1, 1],
];
const TIN_DUST: Array<[number, number]> = [
  [-0.029, -0.015], [0.001, -0.014], [0.03, -0.015],
  [-0.029, 0.015], [0.001, 0.016], [0.03, 0.015],
];

export function SeaBreezeTinMesh({
  actStage,
  route,
  mintUseCount,
  remaining = 6,
  open = false,
  slots,
  selected,
  lifting = false,
  taken = false,
  empty = false,
  highlighted = false,
}: {
  actStage: ActStage;
  route: 'neutral' | 'A' | 'B';
  mintUseCount: number;
  remaining?: number;
  open?: boolean;
  slots?: readonly boolean[];
  selected?: number;
  lifting?: boolean;
  taken?: boolean;
  empty?: boolean;
  highlighted?: boolean;
}) {
  const label = useSupplyLabel('mint');
  const lid = useRef<THREE.Group>(null);
  const liftedMintRef = useRef<THREE.Group>(null);
  const liftProgressRef = useRef(0);
  const variant = actStage >= 3 && route !== 'neutral' ? route : actStage >= 2 && mintUseCount > 0 ? 'veined' : 'clean';
  const color = { A: '#9c5263', B: '#f4c7b4', veined: '#92cfba', clean: '#dce7c8' }[variant];
  const clampedCount = empty ? 0 : Math.max(0, Math.min(TIN_MINTS.length, remaining));
  // The chosen well and the holes left behind must survive rotation.
  const occupied = (i:number) => !empty && (slots?.[i] ?? i<clampedCount);
  const activeTakeIndex = selected ?? clampedCount - 1;

  useFrame((_, dt) => {
    const targetLidRot = open ? -1.86 : empty ? -0.58 : 0;
    if (lid.current) lid.current.rotation.x = THREE.MathUtils.damp(lid.current.rotation.x, targetLidRot, 14, dt);
    if (!lifting && !taken) {
      liftProgressRef.current = 0;
    }
    if (liftedMintRef.current && activeTakeIndex >= 0) {
      const targetLift = taken ? 1 : lifting ? 0.52 : 0;
      liftProgressRef.current = THREE.MathUtils.damp(liftProgressRef.current, targetLift, 10.5, dt);
      const p = liftProgressRef.current;
      const [sx, sz] = TIN_MINTS[activeTakeIndex];
      liftedMintRef.current.position.x = sx * 0.03 * (1 - p * 0.35);
      liftedMintRef.current.position.y = 0.0235 + p * 0.068;
      liftedMintRef.current.position.z = sz * 0.016 + p * 0.034;
      liftedMintRef.current.rotation.x = p * 0.85;
      liftedMintRef.current.rotation.z = p * 0.25;
      liftedMintRef.current.scale.setScalar(taken ? Math.max(0.01, 1 - Math.max(0, (p - 0.62) / 0.38)) : 1);
      liftedMintRef.current.visible = !(taken && p > 0.95);
    }
  });

  return <group>
    <TinLatch />
    <mesh position={[0, 0.01, 0]} castShadow receiveShadow>
      <primitive object={tinBaseGeometry} attach="geometry" />
      <meshStandardMaterial color="#6e8981" metalness={0.56} roughness={0.42} flatShading />
    </mesh>
    {/* Rolled inner metallic lip around base opening */}
    <mesh position={[0, 0.0195, 0]}>
      <boxGeometry args={[0.114, 0.0025, 0.072]} />
      <meshStandardMaterial color="#8fa59d" metalness={0.64} roughness={0.38} flatShading />
    </mesh>
    {/* Front thumb-clasp bead */}
    <mesh position={[0, 0.016, 0.038]}>
      <boxGeometry args={[0.024, 0.005, 0.004]} />
      <meshStandardMaterial color="#9bb0a8" metalness={0.68} roughness={0.35} flatShading />
    </mesh>

    {/* Inner dark-teal molded tray */}
    <mesh position={[0, 0.0206, 0]} receiveShadow>
      <boxGeometry args={[0.107, 0.0024, 0.063]} />
      <meshStandardMaterial color="#1d332d" metalness={0.22} roughness={0.64} flatShading />
    </mesh>
    {/* 6 Recessed molded wells with subtle rim collars so empty wells read unmistakably */}
    {TIN_MINTS.map(([x, z], slotIdx) => (
      <group key={`well-${slotIdx}`} position={[x * 0.03, 0.0221, z * 0.016]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.0112, 10]} />
          <meshStandardMaterial color="#0f1d19" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.0003, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.0108, 0.0128, 10]} />
          <meshStandardMaterial color="#2c4941" roughness={0.68} />
        </mesh>
      </group>
    ))}

    {/* Faint mint powder dust left inside emptied wells */}
    {TIN_DUST.map(([dx, dz], di) => !occupied(di) && (
      <group key={`dust-${di}`} position={[dx, 0.0224, dz]}>
        <mesh position={[0.002, 0, -0.001]} rotation={[0, 0.6, 0]}>
          <boxGeometry args={[0.0036, 0.0008, 0.003]} />
          <meshStandardMaterial color="#c4d6c8" roughness={0.92} />
        </mesh>
        <mesh position={[-0.003, 0, 0.0025]} rotation={[0, -0.4, 0]}>
          <boxGeometry args={[0.0022, 0.0007, 0.002]} />
          <meshStandardMaterial color="#b3c7b8" roughness={0.92} />
        </mesh>
      </group>
    ))}

    {/* Exact remaining mint pastilles */}
    {TIN_MINTS.map(([x, z], idx) => {
      if (!occupied(idx)) return null;
      const isActiveTake = idx === activeTakeIndex && (lifting || taken);
      return (
        <group
          key={x + ':' + z}
          ref={isActiveTake ? liftedMintRef : undefined}
          position={[x * 0.03, 0.0235, z * 0.016]}
        >
          <mesh castShadow scale={variant === 'clean' ? 1 : [1,1.24,.94]}>
            <latheGeometry args={[PASTILLE, 16]} />
            <meshStandardMaterial color={color} roughness={variant==='clean'?.74:.31} />
          </mesh>
          {variant === 'clean' && <MintPress />}
          {variant === 'B' && <mesh position={[0,.0043,0]} scale={[1,.42,.8]}>
            <sphereGeometry args={[.006,10,6]} />
            <meshStandardMaterial color="#b7584a" roughness={.23} />
          </mesh>}
          {(variant === 'A' || variant === 'veined') && <mesh position={[0, 0.0046, 0]} rotation={[0, 0.38, 0.16]}>
            <boxGeometry args={[0.014, 0.001, 0.0016]} />
            <meshStandardMaterial color={variant === 'A' ? '#4e222d' : '#55826f'} />
          </mesh>}
        </group>
      );
    })}

    {/* Back tin hinge barrel */}
    <mesh position={[0, 0.026, -0.0375]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.0034, 0.0034, 0.098, 8]} />
      <meshStandardMaterial color="#9eb4a8" metalness={0.72} roughness={0.36} flatShading />
    </mesh>
    {/* Hinged tin lid */}
    <group ref={lid} position={[0, 0.029, -0.0375]}>
      <mesh position={[0, 0, 0.0375]} castShadow receiveShadow>
        <primitive object={tinLidGeometry} attach="geometry" />
        <meshStandardMaterial
          color="#869d94"
          emissive="#8fd6c0"
          emissiveIntensity={highlighted ? 0.28 : 0}
          metalness={0.64}
          roughness={0.38}
          flatShading
        />
      </mesh>
      <TinLidLining />
      <mesh position={[0, -0.0048, 0.0375]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.108, 0.066]} />
        <meshStandardMaterial color="#8d9992" metalness={0.55} roughness={0.48} />
      </mesh>
      {/* Outer printed Sea Breeze label */}
      <mesh position={[0, 0.0053, 0.0375]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.104, 0.062]} />
        <meshStandardMaterial map={label} roughness={0.54} />
      </mesh>
    </group>
  </group>;
}
const tinBaseGeometry = new RoundedBoxGeometry(0.117, 0.018, 0.075, 1, 0.008);
const tinLidGeometry = new RoundedBoxGeometry(0.122, 0.01, 0.079, 1, 0.004);

// Millimetre profiles. The folded seams, pressed lid and recessed heel are all
// part of the same steel blank. Leave the straight wall to the printed sleeve.
const canEnds = mergeGeometries([
  [[0, 3.5], [21, 3.5], [25, 2], [26, 0], [29, 0], [30, 2], [29.5, 4], [32, 8], [32, 10]],
  [[32, 89], [32, 91], [29, 95], [29, 97], [30, 97], [30, 100],
    [29, 101], [27, 101], [26, 100], [26, 96], [24, 95], [22, 97], [0, 97]],
].map(profile => new THREE.LatheGeometry(
  profile.map(([r, h]) => new THREE.Vector2(r * .001, h * .001)), 20
)));

export function CatCoffeeCanMesh() {
  const label = useSupplyLabel('coffee');
  return <group>
    {/* Put the badge towards the seated reader, with the print seam at the side. */}
    <mesh position={[0, .0495, 0]} rotation-y={-Math.PI / 2 - .4} castShadow receiveShadow>
      <cylinderGeometry args={[.032, .032, .079, 20, 1, true]} />
      <meshStandardMaterial map={label} roughness={0.58} metalness={0.18} flatShading />
    </mesh>
    <mesh rotation-y={-Math.PI / 2 - .4} castShadow receiveShadow>
      <primitive attach="geometry" object={canEnds} />
      <meshStandardMaterial color="#c6bdab" metalness={.63} roughness={.38} flatShading />
    </mesh>
    {/* Unopened reserve: the score has not broken through the deck. */}
    <mesh position={[0, .0973, .011]} rotation-x={-Math.PI / 2} scale={[.82, 1, 1]}>
      <ringGeometry args={[.0085, .0096, 12]} />
      <meshStandardMaterial color="#50483e" roughness={.72} />
    </mesh>
    {/* Crimped tongue bridges the ring to its rivet and the score. */}
    <mesh position={[0, .0986, .001]}>
      <boxGeometry args={[.010, .0018, .009]} />
      <meshStandardMaterial color="#b4a890" metalness={.63} roughness={.39} />
    </mesh>
    <mesh position={[0, .0988, -.001]}>
      <cylinderGeometry args={[.0026, .0028, .0036, 8]} />
      <meshStandardMaterial color="#cfc8b6" metalness={0.78} roughness={0.3} flatShading />
    </mesh>
    {/* Angled pull-tab ring */}
    <mesh position={[0, .0998, -.010]} rotation={[-Math.PI / 2 - .1, 0, 0]} scale={[.72, 1, 1]}>
      <torusGeometry args={[0.0075, 0.0019, 5, 8]} />
      <meshStandardMaterial color="#d2cbb8" metalness={0.72} roughness={0.32} flatShading />
    </mesh>
  </group>;
}

// Lathe V follows the profile's section number. The foot, unglazed heel and
// return under the rim absorb more residue than the fired outside wall.
function glazeGrain() {
  const c=document.createElement('canvas');
  c.width=128; c.height=96;
  const a=c.getContext('2d')!;
  a.fillStyle='#fffcf6';a.fillRect(0,0,128,96);
  a.fillStyle='#e7d8c6';a.fillRect(0,0,128,14);
  a.fillStyle='#eadcc9';a.fillRect(0,78,128,18);
  a.fillStyle='#b59576';a.fillRect(0,84,128,5);
  let seed=302;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<640;i++){
    const x=rand()*128|0,y=rand()*96|0;
    a.fillStyle=i%8 ? '#56341c0e' : '#65453131';
    a.fillRect(x,y,1,1);
  }
  for(const x of [6,12,29,53,58,87,97,102]){
    a.fillStyle='#775e4866';
    a.fillRect(x,26,2,1);
    a.fillRect(x+1,25,1,1);
  }
  const map=new THREE.CanvasTexture(c);
  map.colorSpace=THREE.SRGBColorSpace;
  map.magFilter=THREE.NearestFilter;
  map.minFilter=THREE.NearestMipmapLinearFilter;
  return map;
}

function CoffeeSurface({fill,tint,foam}:{fill:number;tint:string;foam:string}){
  const plane=useRef<THREE.Group>(null);
  const up=useMemo(()=>new THREE.Vector3(),[]);
  const q=useMemo(()=>new THREE.Quaternion(),[]);
  const height=.02+.056*fill;
  const initialHeight=useRef(height);
  // Keep the liquid inside the mug even at inspection angles that could not
  // support a full cup. The bounded slope reads as a small lag while turning.
  useFrame((_,dt)=>{
    const g=plane.current;
    if(!g || !g.parent)return;
    g.parent.getWorldQuaternion(q);
    up.set(0,1,0).applyQuaternion(q.invert());
    const strength=.18/Math.max(.5,Math.hypot(up.x,up.z));
    g.rotation.x=THREE.MathUtils.damp(g.rotation.x,up.z*strength,10,dt);
    g.rotation.z=THREE.MathUtils.damp(g.rotation.z,-up.x*strength,10,dt);
    g.position.y=THREE.MathUtils.damp(g.position.y,height,10,dt);
  });
  const edge=.0365+.002*fill;
  const froth=useMemo(()=>{
    const parts:THREE.BufferGeometry[]=[new THREE.RingGeometry(edge-.0026,edge,24,1,Math.PI*.2,Math.PI*.81)];
    for (const [i,angle] of [.33,.42,.49,.58,.67,.95,1.03,1.08,1.7,1.89,2.38,2.5].entries()){
      const r=edge-.002-(i%3)*.0011;
      parts.push(new THREE.CircleGeometry(i%4===0?.00135:.00076,7).translate(r*Math.cos(angle),r*Math.sin(angle),.00015));
    }
    const merged=mergeGeometries(parts);
    for(const g of parts) g.dispose();
    return merged;
  },[edge]);
  useEffect(()=>()=>froth.dispose(),[froth]);
  return <group ref={plane} position-y={initialHeight.current}>
    {/* Extend the liquid just under the inner wall to prevent a bright gap. */}
    <mesh rotation-x={-Math.PI/2}>
      <circleGeometry args={[.0414,32]}/>
      <meshStandardMaterial color={tint} roughness={.3}/>
    </mesh>
    <mesh position-y={.00035} rotation-x={-Math.PI/2} geometry={froth}>
      <meshStandardMaterial color={foam} roughness={.47}/>
    </mesh>
  </group>
}

export const CoffeeMugMesh: React.FC<{
  lensBroken: boolean;
  actStage?: 1 | 2 | 3 | 4;
  route?: 'neutral' | 'A' | 'B';
  fillLevel?: number;
}> = ({ lensBroken, actStage = 1, route = 'neutral', fillLevel = 1 }) => {
  const isS3A = actStage >= 3 && route === 'A';
  const isS3B = actStage >= 3 && route === 'B';
  const finish = organFinish(actStage, route);
  const ceramic = useOrganSurface('ceramic', isS3A || isS3B ? finish : 'clean');
  const glaze = isS3B ? '#e3cbc4' : isS3A || lensBroken ? '#6e5e59' : '#cec6b1';
  const clampedFill = Math.max(0, Math.min(1, fillLevel));
  const grain=useMemo(glazeGrain,[]);
  useEffect(()=>()=>grain.dispose(),[grain]);
  return (
    <group scale={1.15}>
      <mesh castShadow receiveShadow>
        <latheGeometry args={[MUG_PROFILE, 24]} />
        <meshStandardMaterial map={grain} color={ceramic ? "#dfc0b9" : glaze} roughness={ceramic ? 0.78 : 0.46}
          {...ceramic} bumpScale={0.004} flatShading={!ceramic} />
      </mesh>
      <MakerSeal />
      <mesh position={[0,.002,0]} rotation={[Math.PI/2,0,0]}>
        <torusGeometry args={[.033,.002,6,24]} />
        <meshStandardMaterial color="#9d7958" roughness={.9} />
      </mesh>
      {[[.091,.0483,.005],[.082,.0459,.0015],[.018,.045,.0025],[.023,.0454,.0012]].map(([y,r,h])=>(
        <mesh key={y} position={[0,y,0]}>
          <cylinderGeometry args={[r,r,h,24,1,true]} />
          <meshStandardMaterial color={isS3B ? '#b54e6b' : isS3A || lensBroken ? '#493235' : '#27524e'} roughness={.33} />
        </mesh>
      ))}

      {/* Dried coffee tide-mark ring inside upper mug wall when partially drunk */}
      {clampedFill < 0.92 && (
        <mesh position={[0, 0.068, 0]}>
          <cylinderGeometry args={[0.0389, 0.0387, 0.003, 24, 1, true]} />
          <meshStandardMaterial
            color={isS3B ? '#9c4c5a' : isS3A || lensBroken ? '#3b1518' : '#573c29'}
            roughness={0.82}
            transparent
            opacity={0.38}
            side={THREE.BackSide}
          />
        </mesh>
      )}
      {clampedFill < 0.55 && (
        <mesh position={[0, 0.046, 0]}>
          <cylinderGeometry args={[0.0379, 0.0378, 0.0025, 24, 1, true]} />
          <meshStandardMaterial
            color={isS3B ? '#944352' : isS3A || lensBroken ? '#381216' : '#523624'}
            roughness={0.84}
            transparent
            opacity={0.42}
            side={THREE.BackSide}
          />
        </mesh>
      )}

      {clampedFill > 0.02 ? (
        <CoffeeSurface fill={clampedFill}
          tint={isS3B ? '#852b3f' : isS3A || lensBroken ? '#300509' : '#322014'}
          foam={isS3A ? '#572022' : isS3B ? '#cf767e' : '#835737'} />
      ) : (
        /* Empty mug stained coffee-grounds bottom */
        <group position={[0, 0.0155, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.029, 12]} />
            <meshStandardMaterial color="#3c2618" roughness={0.86} transparent opacity={0.42} />
          </mesh>
          <mesh position={[0, 0.0004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.018, 0.0305, 12]} />
            <meshStandardMaterial color="#4a301f" roughness={0.88} transparent opacity={0.68} />
          </mesh>
        </group>
      )}

      {/* S3-A Rim Maggots / Hairline Crack OR S3-B Blooming Fleshy Calyx & Petals */}
      <BloomingMugOverlay actStage={actStage} route={route} />

      {/* Arthur's Bloodied #209 Plastic ID Badge Protruding when Lens Broken (S3-A only) */}
      {lensBroken && !isS3B && (
        <group position={[0.005, 0.099, 0]} rotation={[0.25, 0.3, -0.22]}>
          <mesh>
            <boxGeometry args={[0.058, 0.042, 0.004]} />
            <meshStandardMaterial color="#d8cec0" roughness={0.4} flatShading />
          </mesh>
          <mesh position={[0, 0.012, 0.003]}>
            <boxGeometry args={[0.054, 0.012, 0.002]} />
            <meshStandardMaterial color="#8a1822" roughness={0.5} flatShading />
          </mesh>
        </group>
      )}

      <mesh castShadow>
        <tubeGeometry args={[MUG_GRIP,21,.0072,8,false]} />
        <meshStandardMaterial color={glaze} roughness={.36} />
      </mesh>
      {[.079,.024].map(y=><mesh key={y} position={[.045,y,0]} scale={[1.3,1,1]}>
        <sphereGeometry args={[.010,12,8]} />
        <meshStandardMaterial color={glaze} roughness={.44} />
      </mesh>)}
    </group>
  );
};

/* ============================================================================
   3. POLAROID PHOTO 3D MESH (Mounted to Cabinet Side Wall w/ Tape & Magnet)
   ============================================================================ */
export const PolaroidPhotoMesh: React.FC<{ lensBroken: boolean }> = ({
  lensBroken,
}) => {
  const photoTex = useMemo(
    () => createPolaroidCanvasTexture(lensBroken),
    [lensBroken]
  );

  return (
    <group>
      {/* Polaroid Card Backing */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.16, 0.19, 0.005]} />
        <meshStandardMaterial map={photoTex} roughness={0.72} flatShading />
      </mesh>

      {!lensBroken ? (
        <>
          {/* Yellowing Masking Tape Strip Across Top Center */}
          <mesh position={[-0.012, 0.092, 0.004]} rotation={[0, 0, -0.09]}>
            <boxGeometry args={[0.072, 0.02, 0.003]} />
            <meshStandardMaterial
              color="#dfd0a8"
              transparent
              opacity={0.86}
              roughness={0.75}
              flatShading
            />
          </mesh>
          {/* Small Chunky Round Magnet Holding Corner to Steel Cabinet */}
          <group position={[0.052, 0.072, 0.007]} rotation={[Math.PI / 2, 0, 0]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.012, 0.012, 0.007, 8]} />
              <meshStandardMaterial
                color="#9e3a32"
                roughness={0.45}
                metalness={0.25}
                flatShading
              />
            </mesh>
            <mesh position={[0, -0.003, 0]}>
              <cylinderGeometry args={[0.013, 0.013, 0.003, 8]} />
              <meshStandardMaterial color="#1f2021" roughness={0.6} flatShading />
            </mesh>
          </group>
        </>
      ) : (
        /* Heavy Crimson Staple when Lens Broken */
        <mesh position={[0, 0.092, 0.004]} rotation={[0, 0, 0.08]}>
          <boxGeometry args={[0.055, 0.01, 0.004]} />
          <meshStandardMaterial color="#d92638" roughness={0.4} flatShading />
        </mesh>
      )}
    </group>
  );
};

/* ============================================================================
   4. OPERATING MANUAL BOOKLET & ARCHIVAL DOSSIERS
   ============================================================================ */
export const ManualBookletMesh: React.FC = () => {
  const coverTex = useMemo(() => createManualCoverTexture(), []);

  return (
    <group>
      <mesh position={[0.004, 0.012, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.23, 0.022, 0.31]} />
        <meshStandardMaterial color="#dfd7c8" roughness={0.85} flatShading />
      </mesh>
      <mesh position={[0, 0.025, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.24, 0.005, 0.32]} />
        <meshStandardMaterial map={coverTex} roughness={0.75} flatShading />
      </mesh>
      {/* Low-Poly Fountain/Ballpoint Pen Resting on Top of Manual */}
      <group position={[0.02, 0.033, 0.01]} rotation={[0, 0.44, Math.PI / 2]}>
        {/* Dark Navy Faceted Barrel */}
        <mesh castShadow>
          <cylinderGeometry args={[0.006, 0.006, 0.14, 6]} />
          <meshStandardMaterial
            color="#1e293b"
            roughness={0.45}
            metalness={0.25}
            flatShading
          />
        </mesh>
        {/* Brass Pocket Clip & Center Band */}
        <mesh position={[0, 0.005, 0]}>
          <cylinderGeometry args={[0.0068, 0.0068, 0.008, 6]} />
          <meshStandardMaterial
            color="#b8984c"
            roughness={0.35}
            metalness={0.7}
            flatShading
          />
        </mesh>
        <mesh position={[0.006, 0.036, 0]}>
          <boxGeometry args={[0.003, 0.038, 0.004]} />
          <meshStandardMaterial
            color="#b8984c"
            roughness={0.35}
            metalness={0.7}
            flatShading
          />
        </mesh>
        {/* Metallic Nib Cone */}
        <mesh position={[0, -0.082, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.006, 0.024, 6]} />
          <meshStandardMaterial
            color="#c8cdd2"
            roughness={0.3}
            metalness={0.8}
            flatShading
          />
        </mesh>
      </group>
    </group>
  );
};

export const DossierFolderMesh: React.FC<{
  code?: string;
  num: '#01' | '#02' | '#03' | '#04' | '#05';
  status: 'normal' | 'locked' | 'decrypted' | 'complete';
}> = ({ num, status, code }) => {
  const folderTex = useMemo(
    () => createDossierFolderTexture(num, status, code),
    [num, status, code]
  );
  useEffect(() => () => folderTex.dispose(), [folderTex]);

  return (
    <group>
      <mesh position={[0.005, 0.006, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.23, 0.01, 0.3]} />
        <meshStandardMaterial color="#e8e2d5" roughness={0.85} flatShading />
      </mesh>
      <mesh position={[0, 0.013, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.245, 0.004, 0.32]} />
        <meshStandardMaterial map={folderTex} roughness={0.8} flatShading />
      </mesh>
    </group>
  );
};

/* ============================================================================
   5. CABINET-TOP WITHERED PLANT (Morphs into Unsettling Cheerful Blooms in Act 3)
   ============================================================================ */
export const WitheredPlantMesh: React.FC<{
  position: [number, number, number];
  lensBroken: boolean;
  actStage?: 1 | 2 | 3 | 4;
  route?: 'neutral' | 'A' | 'B';
  lang: Language;
  showWorldPrompt?: boolean;
  interactionEnabled?: boolean;
  onInspect: () => void;
  onHoverLabel?: (label: string | null) => void;
}> = ({
  position,
  lensBroken,
  actStage = 1,
  route = 'neutral',
  lang,
  interactionEnabled = true,
  onInspect,
  onHoverLabel,
}) => {
  const [hovered, setHovered] = useState(false);
  const isS3A = actStage >= 3 && route === 'A';
  const isS3B = actStage >= 3 && route === 'B';

  const stems: Array<{
    pos: [number, number, number];
    rot: [number, number, number];
    len: number;
    bloomColor: string;
  }> = [
    { pos: [-0.02, 0.14, 0.01], rot: [0.32, 0.2, 0.42], len: 0.13, bloomColor: '#f2a29b' },
    { pos: [0.025, 0.15, -0.01], rot: [-0.28, 0.4, -0.36], len: 0.14, bloomColor: '#f5e6d3' },
    { pos: [0.0, 0.155, 0.025], rot: [0.46, -0.3, 0.12], len: 0.12, bloomColor: '#e88b92' },
    { pos: [-0.015, 0.13, -0.025], rot: [-0.4, 0.1, 0.28], len: 0.11, bloomColor: '#f2a29b' },
    { pos: [0.018, 0.125, 0.022], rot: [0.22, -0.5, -0.45], len: 0.10, bloomColor: '#f5e6d3' },
  ];

  return (
    <group
      position={position}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        if (!interactionEnabled) return;
        setHovered(true);
        onHoverLabel?.(lang === 'zh' ? '盆栽' : 'Potted Plant');
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        setHovered(false);
        onHoverLabel?.(null);
        document.body.style.cursor = 'default';
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        if (!interactionEnabled) return;
        onInspect();
      }}
    >
      <PlanterBase />
      <mesh position={[0, 0.055, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.072, 0.05, 0.11, 14]} />
        <meshStandardMaterial
          color={hovered ? '#b56846' : lensBroken ? '#b85b3f' : '#9c5638'}
          roughness={0.85}
          flatShading
        />
      </mesh>
      {/* Top Rim Collar */}
      <mesh position={[0, 0.108, 0]} castShadow>
        <cylinderGeometry args={[0.079, 0.076, 0.022, 14]} />
        <meshStandardMaterial
          color={hovered ? '#c27452' : '#a86040'}
          roughness={0.8}
          flatShading
        />
      </mesh>
      {/* Soil Bed (Wet Moldy in S3-A, Rich Warm in S3-B) */}
      <mesh position={[0, 0.116, 0]}>
        <cylinderGeometry args={[0.068, 0.068, 0.008, 14]} />
        <meshStandardMaterial
          color={isS3A ? '#191311' : isS3B ? '#4a262c' : '#3b2b1e'}
          roughness={isS3A ? 0.42 : 0.95}
          flatShading
        />
      </mesh>

      {/* Crooked Stems & Drooping Leaves (S3-A Blackened Skeletal / S3-B Smooth-Shaded Fleshy Orchids) */}
      {stems.map((s, idx) => (
        <group key={idx} position={s.pos} rotation={s.rot}>
          <mesh position={[0, s.len * 0.5 - .026, 0]}>
            <cylinderGeometry args={[.0026,.005,s.len + .052,6]} />
            <meshStandardMaterial
              color={isS3A ? '#1f1916' : isS3B ? '#6e3242' : '#5e5332'}
              roughness={isS3A ? 0.72 : 0.85}
              flatShading={!isS3B}
            />
          </mesh>
          {!isS3A && [0,1,2].map(n => (
            <group key={n} position={[0, s.len * (.26+n*.30), 0]}
              rotation={[.23*n, (idx*2.39+n*2.8), isS3B ? .43 : -.31+n*.13]}
              scale={1-n*.15}>
              <FoldedLeaf bloom={isS3B} index={idx+n} />
            </group>
          ))}
          {/* S3-B Smooth-Shaded Fleshy Orchid Blooms (NEVER shown in S3-A!) */}
          {isS3B && (
            <group position={[0, s.len + 0.012, 0]}>
              <mesh scale={[0.028, 0.018, 0.028]}>
                <sphereGeometry args={[1, 8, 6]} />
                <meshStandardMaterial
                  color={s.bloomColor}
                  emissive="#8c1d35"
                  emissiveIntensity={0.14}
                  roughness={0.32}
                />
              </mesh>
              <mesh position={[0, 0.01, 0]} scale={[0.012, 0.012, 0.012]}>
                <sphereGeometry args={[1, 6, 5]} />
                <meshStandardMaterial color="#8c1d35" roughness={0.28} />
              </mesh>
            </group>
          )}
        </group>
      ))}
    </group>
  );
};

/* ============================================================================
   6. INSTITUTIONAL GREEN 3-TIER METAL FILING CABINET (with Side Photo & Clutter)
   ============================================================================ */
interface FilingCabinetMeshProps {
  suggestDrawer?: boolean;
  inspecting: 0 | 1 | 2 | null;
  position: [number, number, number];
  rotation: [number, number, number];
  lang: Language;
  lensBroken: boolean;
  actStage?: 1 | 2 | 3 | 4;
  route?: 'neutral' | 'A' | 'B';
  isDeskIdle: boolean;
  drawerLocks: [boolean, boolean, boolean];
  openDrawers: [boolean, boolean, boolean];
  drawerContents: [DrawerItemId[], DrawerItemId[], DrawerItemId[]];
  dialDigits: Record<1 | 2, number[]>;
  passcodes: Record<1 | 2, number[]>;
  focusedLockDrawer: 1 | 2 | null;
  onToggleDrawer: (index: 0 | 1 | 2) => void;
  onFocusLock: (index: 1 | 2) => void;
  onCommitDialDigit: (drawerIdx: 1 | 2, wheelIdx: number, digit: number) => void;
  onUnlockComplete: (drawerIdx: 1 | 2) => void;
  onPickDrawerItem: (drawerIdx: 0 | 1 | 2, itemId: DrawerItemId) => void;
  onInspectPlant: () => void;
  onHoverLabel?: (label: string | null) => void;
}

const DrawerInteriorItem: React.FC<{
  itemId: DrawerItemId;
  position: [number, number, number];
  rotation?: [number, number, number];
  lang: Language;
  isDrawerOpen: boolean;
  folderCode?: string;
  onPick: () => void;
  onHoverLabel?: (label: string | null) => void;
}> = ({
  itemId,
  position,
  rotation = [0, 0, 0],
  lang,
  isDrawerOpen, folderCode,
  onPick,
  onHoverLabel,
}) => {
  const [hovered, setHovered] = useState(false);
  const evidence = isDrawerEvidence(itemId)
    ? getCampaignScript(lang).drawer2Evidences.find((entry) => entry.id === itemId)
    : undefined;
  const meta = isDrawerEvidence(itemId) ? undefined : TRANSFERABLE_ITEMS_CATALOG[itemId];
  const label = folderCode ?? evidence?.title ?? (lang === 'zh' ? meta?.titleZh : meta?.titleEn) ?? '';

  return (
    <group
      position={[
        position[0],
        position[1] + (hovered && isDrawerOpen ? 0.015 : 0),
        position[2],
      ]}
      rotation={rotation}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        if (!isDrawerOpen) return;
        e.stopPropagation();
        setHovered(true);
        onHoverLabel?.(label);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={(e: ThreeEvent<PointerEvent>) => {
        if (!isDrawerOpen) return;
        e.stopPropagation();
        setHovered(false);
        onHoverLabel?.(null);
        document.body.style.cursor = 'default';
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        if (!isDrawerOpen) return;
        e.stopPropagation();
        setHovered(false);
        onHoverLabel?.(null);
        document.body.style.cursor = 'default';
        onPick();
      }}
    >
      {evidence ? (
        <group scale={0.72}>
          <MemoSlipMesh code={evidence.code} subtitle={evidence.title} />
        </group>
      ) : itemId === 'prop_magnifier' ? (
        <group scale={.94}><MagnifyingGlassMesh /></group>
      ) : itemId === 'prop_cassette' ? (
        <CassetteTapeMesh lang={lang} />
      ) : itemId === 'prop_photo_scrap' ? (
        <PhotoScrapMesh />
      ) : itemId === 'prop_stamp' ? (
        <OfficialStampMesh />
      ) : itemId === 'memo_requisition' ? (
        <MemoSlipMesh code="R-19" subtitle="SUPPLY REQUISITION" />
      ) : itemId === 'memo_archive_index' ? (
        <MemoSlipMesh code="83-C" subtitle="ARCHIVE INDEX CARD" />
      ) : (
        <group scale={0.53}>
          <DossierFolderMesh code={folderCode} num={
            itemId === 'file01'
              ? '#01'
              : itemId === 'file02'
              ? '#02'
              : itemId === 'file03'
              ? '#03'
              : itemId === 'file04'
              ? '#04'
              : '#05'
          }
            status="normal"
          />
        </group>
      )}
    </group>
  );
};

export const FilingCabinetMesh: React.FC<FilingCabinetMeshProps> = ({
  suggestDrawer, inspecting,
  position,
  rotation,
  lang,
  lensBroken,
  actStage = 1,
  route = 'neutral',
  isDeskIdle,
  drawerLocks,
  openDrawers,
  drawerContents,
  dialDigits,
  passcodes,
  focusedLockDrawer,
  onToggleDrawer,
  onFocusLock,
  onCommitDialDigit,
  onUnlockComplete,
  onPickDrawerItem,
  onInspectPlant,
  onHoverLabel,
}) => {
  const drawerRefs = useRef<Array<THREE.Group | null>>([null, null, null]);
  const slideProgressRef = useRef<[number, number, number]>([0, 0, 0]);
  const rattleTimersRef = useRef<[number, number, number]>([0, 0, 0]);

  const [hoveredDrawer, setHoveredDrawer] = useState<number | null>(null);

  const labelTex0 = useMemo(
    () => createCabinetLabelTexture('I', drawerLocks[0]),
    [drawerLocks[0]]
  );
  const labelTex1 = useMemo(
    () => createCabinetLabelTexture('II', drawerLocks[1]),
    [drawerLocks[1]]
  );
  const labelTex2 = useMemo(
    () => createCabinetLabelTexture('III', drawerLocks[2]),
    [drawerLocks[2]]
  );
  const labelTextures = [labelTex0, labelTex1, labelTex2];
  const enamel = useMemo(() => createMoldedFinishTexture(), []);
  const finish = organFinish(actStage, route);
  const changedSteel = finish === 'rot' || finish === 'bloom';
  const shellMaps = useOrganSurface('steel', finish);
  const frontUpper = useOrganSurface('steel', changedSteel ? finish : 'clean', 1);
  const frontMiddle = useOrganSurface('steel', changedSteel ? finish : 'clean', 2);
  const frontLower = useOrganSurface('steel', changedSteel ? finish : 'clean', 3);
  const frontMaps = [frontUpper, frontMiddle, frontLower];
  const drawerFrontGeometry = useMemo(() => new RoundedBoxGeometry(0.44, 0.34, 0.028, 1, 0.008), []);
  useEffect(() => () => labelTex0.dispose(), [labelTex0]);
  useEffect(() => () => labelTex1.dispose(), [labelTex1]);
  useEffect(() => () => labelTex2.dispose(), [labelTex2]);
  useEffect(() => () => {
    enamel.dispose();
    drawerFrontGeometry.dispose();
  }, [drawerFrontGeometry, enamel]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const speed = Math.min(1, delta * 8.5);

    ([0, 1, 2] as const).forEach((idx) => {
      const grp = drawerRefs.current[idx];
      if (!grp) return;

      const isUnlocked = !drawerLocks[idx];
      const finalFolder = actStage === 3 && idx === 2 && drawerContents[2].includes('file02');
      const desiredZ = isUnlocked && openDrawers[idx] ? 0.44
        : isUnlocked && finalFolder ? 0.102
        : isUnlocked && idx === 0 && suggestDrawer ? 0.065 : 0;
      slideProgressRef.current[idx] = THREE.MathUtils.lerp(
        slideProgressRef.current[idx],
        desiredZ,
        speed
      );

      let rattleZ = 0;
      let rattleX = 0;
      if (rattleTimersRef.current[idx] > 0) {
        rattleTimersRef.current[idx] = Math.max(
          0,
          rattleTimersRef.current[idx] - delta
        );
        const decay = rattleTimersRef.current[idx] / 0.18;
        rattleZ = Math.sin(t * 72) * 0.006 * decay;
        rattleX = Math.cos(t * 60) * 0.002 * decay;
      }

      grp.position.z = slideProgressRef.current[idx] + rattleZ;
      grp.position.x = rattleX;
    });
  }, -1);

  const handleDrawerClick = (idx: 0 | 1 | 2, e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (!isDeskIdle) return;
    if (drawerLocks[idx]) {
      rattleTimersRef.current[idx] = 0.18;
      if (idx === 1 || idx === 2) {
        onFocusLock(idx);
      }
      return;
    }
    onToggleDrawer(idx);
  };

  const drawerYPositions = [1.04, 0.64, 0.24];
  const drawerNamesZh = ['上层抽屉', '中层抽屉', '底层抽屉'];
  const drawerNamesEn = ['Top Drawer', 'Middle Drawer', 'Bottom Drawer'];

  return (
    <group position={position} rotation={rotation}>
      {/* Main Institutional Olive-Green Steel Cabinet Shell (0.50 x 1.28 x 0.56) */}
      <mesh position={[0, 0.64, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.5, 1.28, 0.56]} />
        <meshStandardMaterial
          color={changedSteel ? "#e0d3bd" : "#4c5a48"}
          map={enamel}
          roughness={changedSteel ? 1 : 0.68}
          {...shellMaps}
          bumpScale={0.013}
          metalness={0.22}
          flatShading
        />
      </mesh>
      <mesh position={[0, 1.273, 0.002]} receiveShadow>
        <boxGeometry args={[0.502, 0.013, 0.562]} />
        <meshStandardMaterial color={changedSteel ? "#e5c9ae" : "#60725b"} map={enamel} metalness={0.2} roughness={changedSteel ? 0.88 : 0.6} {...shellMaps} bumpScale={0.013} />
      </mesh>

      <CabinetFrame />
      <mesh position={[0, 0.64, 0.275]}>
        <boxGeometry args={[0.45, 1.2, 0.016]} />
        <meshStandardMaterial color={finish === 'rot' ? '#6a3e34' : finish === 'bloom' ? '#a47779' : '#232d23'}
          {...(changedSteel ? shellMaps : undefined)} bumpScale={0.006}
          roughness={finish === 'rot' ? 0.75 : 0.85} flatShading />
      </mesh>

      {/* Recessed Steel Plinth Base */}
      <mesh position={[0, 0.025, 0]} receiveShadow>
        <boxGeometry args={[0.48, 0.05, 0.54]} />
        <meshStandardMaterial
          color={changedSteel ? "#947666" : "#263026"}
          roughness={0.75}
          {...shellMaps}
          bumpScale={0.01}
          metalness={0.25}
          flatShading
        />
      </mesh>

      {finish === 'rot' && <DrawerSeamSinew drawers={drawerRefs} />}
      {finish === 'bloom' && <CabinetRootGrowth />}

      {/* Three Filing Drawers */}
      {drawerYPositions.map((dy, i) => {
        const idx = i as 0 | 1 | 2;
        const isLocked = drawerLocks[idx];
        const isOpen = !isLocked && openDrawers[idx];
        const isHovered = hoveredDrawer === idx;

        return (
          <group
            key={idx}
            ref={(el) => {
              drawerRefs.current[idx] = el;
            }}
            position={[0, dy, 0]}
          >
            {/* Steel Drawer Interior Box Tray (visible when slid open) */}
            <group position={[0, -0.02, 0.06]}>
              {/* Bottom */}
              <mesh position={[0, -0.11, 0]} receiveShadow>
                <boxGeometry args={[0.41, 0.015, 0.42]} />
                <meshStandardMaterial color={changedSteel ? '#8a7a6d' : '#2e392e'} roughness={0.7}
                    {...(changedSteel ? shellMaps : undefined)} bumpScale={0.004} flatShading />
              </mesh>
              {/* Low-Profile Left & Right Rails + Back Wall (100% unobstructed 85° top-down view) */}
              <mesh position={[-0.2, -0.06, 0]}>
                <boxGeometry args={[0.015, 0.1, 0.42]} />
                <meshStandardMaterial color={changedSteel ? '#8a7a6d' : '#344234'} roughness={0.65}
                    {...(changedSteel ? shellMaps : undefined)} bumpScale={0.004} flatShading />
              </mesh>
              <mesh position={[0.2, -0.06, 0]}>
                <boxGeometry args={[0.015, 0.1, 0.42]} />
                <meshStandardMaterial color={changedSteel ? '#8a7a6d' : '#344234'} roughness={0.65}
                    {...(changedSteel ? shellMaps : undefined)} bumpScale={0.004} flatShading />
              </mesh>
              <mesh position={[0, -0.06, -0.2]}>
                <boxGeometry args={[0.41, 0.1, 0.015]} />
                <meshStandardMaterial color="#2c372c" roughness={0.7} flatShading />
              </mesh>

              {/* Populated Institutional Dressing for Top Drawer (#0): Hanging File Folders + Spare Blank Tag Cards */}
              {idx === 0 && (
                <group>
                  {/* Twin Steel Hanging Rails Along Inner Sides */}
                  <mesh position={[-0.188, -0.025, -0.09]}>
                    <boxGeometry args={[0.006, 0.008, 0.2]} />
                    <meshStandardMaterial color="#7b827e" metalness={0.7} roughness={0.35} flatShading />
                  </mesh>
                  <mesh position={[0.188, -0.025, -0.09]}>
                    <boxGeometry args={[0.006, 0.008, 0.2]} />
                    <meshStandardMaterial color="#7b827e" metalness={0.7} roughness={0.35} flatShading />
                  </mesh>

                  {/* Keep the hanging files behind the removable folders */}
                  {[
                    { z: -0.17, color: '#53614d', tabX: -0.11 },
                    { z: -0.145, color: '#c4b491', tabX: -0.04 },
                    { z: -0.12, color: '#4d5b49', tabX: 0.05 },
                    { z: -0.095, color: '#cfc09f', tabX: -0.08 },
                    { z: -0.07, color: '#596753', tabX: 0.1 },
                  ].slice(0, 2).map((f, fi) => (
                    <group key={fi} position={[0, -0.06, f.z]}>
                      {/* Metal Hanging Bar */}
                      <mesh position={[0, 0.036, 0]}>
                        <boxGeometry args={[0.386, 0.004, 0.004]} />
                        <meshStandardMaterial color="#8c928e" metalness={0.72} roughness={0.35} flatShading />
                      </mesh>
                      {/* Hanging Folder Body */}
                      <mesh position={[0, -0.006, 0]}>
                        <boxGeometry args={[0.355, 0.082, 0.008]} />
                        <meshStandardMaterial color={f.color} roughness={0.86} flatShading />
                      </mesh>
                      {/* Peeking Paper Edge Inside Folder */}
                      <mesh position={[0.005, 0.028, 0.003]}>
                        <boxGeometry args={[0.32, 0.018, 0.004]} />
                        <meshStandardMaterial color="#e6decb" roughness={0.9} flatShading />
                      </mesh>
                      {/* Plastic / Manila Index Tab */}
                      <mesh position={[f.tabX, 0.044, 0]}>
                        <boxGeometry args={[0.068, 0.014, 0.006]} />
                        <meshStandardMaterial color="#ded5bf" roughness={0.75} flatShading />
                      </mesh>
                    </group>
                  ))}

                  {/* Neat Stack of Spare Blank Tag Cards (Front-Right Inner Corner) */}
                  <group position={[0.132, -0.099, 0.104]} rotation={[0, -0.05, 0]}>
                    {[0, 1, 2, 3, 4].map((ci) => (
                      <mesh key={ci} position={[ci * 0.0008, ci * 0.0024, ci * 0.0005]}>
                        <boxGeometry args={[0.082, 0.002, 0.054]} />
                        <meshStandardMaterial
                          color={ci === 4 ? '#ebe1c8' : '#dcd1b4'}
                          roughness={0.86}
                          flatShading
                        />
                      </mesh>
                    ))}
                    {/* Dark Paper Belly Band Around Spare Tag Cards */}
                    <mesh position={[0.002, 0.006, 0]}>
                      <boxGeometry args={[0.022, 0.012, 0.056]} />
                      <meshStandardMaterial color="#4a443b" roughness={0.8} flatShading />
                    </mesh>
                  </group>
                </group>
              )}

              {/* Individual Clickable 3D Items Resting Inside Unlocked Drawer */}
              {!isLocked && (
                <group>
                  {drawerContents[idx].map((itemId, itemIdx) => {
                    const isProp =
                      itemId === 'prop_magnifier' ||
                      itemId === 'prop_cassette' ||
                      itemId === 'prop_photo_scrap' ||
                      itemId === 'prop_stamp';
                    const dossierIndex = ['file01', 'file02', 'file03'].indexOf(itemId);
                    const slotPos: [number, number, number] = dossierIndex >= 0
                      ? [(dossierIndex - (idx === 0 ? 1.5 : 0.5)) * 0.157, -0.098, idx === 0 ? -0.048 : -0.091]
                      : isDrawerEvidence(itemId)
                      ? [(itemIdx - 1) * 0.128, -0.101, 0.091]
                      : isProp
                      ? [
                          itemId === 'prop_magnifier'
                            ? -0.088
                            : itemId === 'prop_photo_scrap'
                            ? -0.06
                            : 0.027,
                          itemId === 'prop_magnifier' ? -0.099 : -0.102,
                          itemId === 'prop_magnifier' ? 0.123 : itemId === 'prop_cassette'
                            ? 0.084
                            : itemId === 'prop_photo_scrap'
                            ? 0.04
                            : 0.078,
                        ]
                      : [
                          -0.02 + (itemIdx % 2) * 0.04,
                          -0.098 + itemIdx * 0.016,
                          -0.04 + itemIdx * 0.035,
                        ];
                    const slotRot: [number, number, number] = isDrawerEvidence(itemId)
                      ? [0, (itemIdx - 1) * 0.016, 0]
                      : isProp
                      ? [0, itemId === 'prop_magnifier' ? 1.13 : -.08, 0]
                      : [0, (dossierIndex - 1) * 0.046, 0];

                    return (
                      <DrawerInteriorItem
                        key={itemId}
                        itemId={itemId}
                        position={slotPos}
                        rotation={slotRot}
                        lang={lang}
                        isDrawerOpen={isOpen && inspecting === idx}
                        folderCode={dossierIndex < 0 ? undefined : getDeskDossier(
                          actStage, (['d101','d102','d103'] as const)[dossierIndex], lang,
                          route === 'neutral' ? null : route
                        ).code}
                        onPick={() => onPickDrawerItem(idx, itemId)}
                        onHoverLabel={onHoverLabel}
                      />
                    );
                  })}
                </group>
              )}
            </group>

            {/* Drawer Front Steel Panel (Interactive Click Target) */}
            <group
              position={[0, 0, 0.282]}
              onPointerOver={(e: ThreeEvent<PointerEvent>) => {
                e.stopPropagation();
                if (!isDeskIdle) return;
                setHoveredDrawer(idx);
                onHoverLabel?.(
                  lang === 'zh' ? drawerNamesZh[idx] : drawerNamesEn[idx]
                );
                document.body.style.cursor = 'pointer';
              }}
              onPointerOut={(e: ThreeEvent<PointerEvent>) => {
                e.stopPropagation();
                setHoveredDrawer((cur) => (cur === idx ? null : cur));
                if (isDeskIdle) onHoverLabel?.(null);
                document.body.style.cursor = 'default';
              }}
              onClick={(e) => handleDrawerClick(idx, e)}
            >
              <mesh geometry={drawerFrontGeometry} castShadow receiveShadow>
                <meshStandardMaterial
                  color={changedSteel ? (isHovered && isDeskIdle ? '#fff0de' : '#dfcdb8')
                    : (isHovered && isDeskIdle ? '#657a5f' : '#586950')}
                  map={enamel}
                  roughness={changedSteel ? 1 : 0.7}
                  {...frontMaps[idx]}
                  bumpScale={0.011}
                  metalness={0.16}
                  flatShading
                />
              </mesh>

              {/* Index Card Brass Label Slot */}
              <mesh position={[0, 0.095, 0.016]}>
                <boxGeometry args={[0.151, 0.064, 0.006]} />
                <meshStandardMaterial color="#68614d" metalness={0.46} roughness={0.48} />
              </mesh>
              <mesh position={[0, 0.095, 0.02]}>
                <planeGeometry args={[0.145, 0.058]} />
                <meshStandardMaterial
                  map={labelTextures[idx]}
                  emissive={(idx === 0 && suggestDrawer) || (actStage === 3 && idx === 2 && drawerContents[2].includes('file02')) ? '#aa7029' : '#000000'}
                  emissiveIntensity={0.45}
                  roughness={0.62}
                  flatShading
                />
              </mesh>

              <DrawerBeading />
              {idx === 0 && <ArchivePull />}

              {/* Institutional Steel Hasp-and-Staple + Hanging 4-Wheel Combination Padlock */}
              {idx > 0 && (
                <HangingPadlockLockMesh
                  drawerIndex={idx as 1 | 2}
                  digits={dialDigits[idx as 1 | 2]}
                  passcode={passcodes[idx as 1 | 2]}
                  isLocked={isLocked}
                  isFocused={focusedLockDrawer === idx}
                  isDeskIdle={isDeskIdle}
                  lang={lang}
                  onCommitDigit={(wheelIdx, digit) =>
                    onCommitDialDigit(idx as 1 | 2, wheelIdx, digit)
                  }
                  horrorStage={actStage}
                  onUnlockComplete={() => onUnlockComplete(idx as 1 | 2)}
                  onFocusLock={() => onFocusLock(idx as 1 | 2)}
                  onHoverLabel={onHoverLabel}
                />
              )}
            </group>
          </group>
        );
      })}

      {/* CABINET-TOP CLUTTER (y = 1.28): Stacked Cardboard Archive Boxes + Crooked Binder */}
      <group position={[-0.1, 1.28, -0.07]}>
        <group rotation={[0,.06,0]}><FileBoxTrim /></group>
        <group position={[.01,.150,.01]} rotation={[0,-.14,0]} scale={[.836,.786,.82]}><FileBoxTrim /></group>
        <mesh position={[0, 0.07, 0]} rotation={[0, 0.06, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.24, 0.14, 0.22]} />
          <meshStandardMaterial color="#8f8068" roughness={0.88} flatShading />
        </mesh>
        <mesh position={[0, 0.142, 0]} rotation={[0, 0.06, 0]} castShadow>
          <boxGeometry args={[0.252, 0.018, 0.232]} />
          <meshStandardMaterial color="#7d6f59" roughness={0.88} flatShading />
        </mesh>
        {/* Front Label Strip */}
        <mesh position={[0.01, 0.07, 0.112]} rotation={[0, 0.06, 0]}>
          <planeGeometry args={[0.11, 0.045]} />
          <meshStandardMaterial color="#dfd6c0" roughness={0.9} flatShading />
        </mesh>

        {/* Top Stacked Archive Box (Askew) */}
        <mesh
          position={[0.01, 0.205, 0.01]}
          rotation={[0, -0.14, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[0.2, 0.11, 0.18]} />
          <meshStandardMaterial color="#7d6f59" roughness={0.88} flatShading />
        </mesh>
        <mesh position={[0.01, 0.262, 0.01]} rotation={[0, -0.14, 0]} castShadow>
          <boxGeometry args={[0.21, 0.016, 0.19]} />
          <meshStandardMaterial color="#6e614d" roughness={0.88} flatShading />
        </mesh>
        <mesh position={[-0.0028, 0.205, 0.101]} rotation={[0, -0.14, 0]}>
          <planeGeometry args={[0.09, 0.036]} />
          <meshStandardMaterial color="#dfd6c0" roughness={0.9} flatShading />
        </mesh>

        {/* Crooked Institutional Binder Leaning Beside Boxes */}
        <group position={[0.145, 0.085, -0.04]} rotation={[0, 0.12, 0.22]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.042, 0.18, 0.22]} />
            <meshStandardMaterial color="#2c3844" roughness={0.78} flatShading />
          </mesh>
          <mesh position={[0, 0.02, 0.112]}>
            <planeGeometry args={[0.028, 0.08]} />
            <meshStandardMaterial color="#d8d0be" roughness={0.85} flatShading />
          </mesh>
        </group>
      </group>

      {/* CABINET-TOP WITHERED POTTED PLANT (S3-A Blackened Skeletal + Beetle / S3-B Smooth Fleshy Orchids) */}
      <WitheredPlantMesh
        position={[0.11, 1.28, 0.1]}
        lensBroken={lensBroken}
        actStage={actStage}
        route={route}
        lang={lang}
        interactionEnabled={isDeskIdle}
        onInspect={onInspectPlant}
        onHoverLabel={onHoverLabel}
      />

      {/* Dropped 3D Opened Padlock Variants on Floor Beside Cabinet Base */}
      {!drawerLocks[1] && (
        <OpenedPadlockMesh position={[0.16, 0.012, 0.36]} rotY={0.48} variant="brass" />
      )}
      {!drawerLocks[2] && (
        <OpenedPadlockMesh position={[-0.14, 0.012, 0.40]} rotY={-0.62} variant="iron" />
      )}
    </group>
  );
};

/* ============================================================================
   7. DESKTOP LOW-POLY CASSETTE TAPE RECORDER (Back-Right Desk Corner)
   ============================================================================ */
interface TapeRecorderMeshProps {
  position: [number, number, number];
  rotation: [number, number, number];
  isTapePlaying: boolean;
  lensBroken: boolean;
  lang: Language;
  showWorldPrompt?: boolean;
  interactionEnabled?: boolean;
  insertAnimTrigger?: number;
  onCassetteInsertComplete?: () => void;
  onToggleTape: () => void;
  onHoverLabel?: (label: string | null) => void;
}

export const TapeRecorderMesh: React.FC<TapeRecorderMeshProps> = ({
  position,
  rotation,
  isTapePlaying,
  lensBroken,
  lang,
  interactionEnabled = true,
  insertAnimTrigger = 0,
  onCassetteInsertComplete,
  onToggleTape,
  onHoverLabel,
}) => {
  const [hovered, setHovered] = useState(false);
  const leftReelRef = useRef<THREE.Mesh>(null);
  const rightReelRef = useRef<THREE.Mesh>(null);
  const playBtnRef = useRef<THREE.Mesh>(null);
  const lidGroupRef = useRef<THREE.Group>(null);
  const cassetteGroupRef = useRef<THREE.Group>(null);

  const insertStateRef = useRef<{
    active: boolean;
    elapsed: number;
    lidClosedSound: boolean;
    completed: boolean;
  }>({ active: false, elapsed: 0, lidClosedSound: false, completed: false });

  useEffect(() => {
    if (insertAnimTrigger > 0) {
      insertStateRef.current = {
        active: true,
        elapsed: 0,
        lidClosedSound: false,
        completed: false,
      };
      soundEngine.playTapeMechanism(false);
    }
  }, [insertAnimTrigger]);

  const faceTex = useMemo(
    () => createTapeDeckFaceTexture(isTapePlaying),
    [isTapePlaying]
  );

  useFrame((_, delta) => {
    if (insertStateRef.current.active) {
      insertStateRef.current.elapsed += delta;
      const t = insertStateRef.current.elapsed;

      // Stage 1 (0..0.35s): Eject / pivot lid open
      // Stage 2 (0.35..0.75s): Lower cassette into well
      // Stage 3 (0.75..1.05s): Close lid
      // Stage 4 (1.05s+): Engage play
      let lidRotX = 0;
      let cassY = 0.002;
      if (t < 0.35) {
        const p = t / 0.35;
        lidRotX = -0.88 * p;
        cassY = 0.075;
      } else if (t < 0.75) {
        const p = (t - 0.35) / 0.4;
        lidRotX = -0.88;
        cassY = 0.075 * (1 - p) + 0.002 * p;
      } else if (t < 1.05) {
        const p = (t - 0.75) / 0.3;
        lidRotX = -0.88 * (1 - p);
        cassY = 0.002;
        if (!insertStateRef.current.lidClosedSound) {
          insertStateRef.current.lidClosedSound = true;
          soundEngine.playKeyClick();
        }
      } else {
        lidRotX = 0;
        cassY = 0.002;
        if (!insertStateRef.current.completed) {
          insertStateRef.current.completed = true;
          insertStateRef.current.active = false;
          onCassetteInsertComplete?.();
        }
      }

      if (lidGroupRef.current) {
        lidGroupRef.current.rotation.x = lidRotX;
      }
      if (cassetteGroupRef.current) {
        cassetteGroupRef.current.position.y = cassY;
      }
    }

    if (isTapePlaying) {
      if (leftReelRef.current) leftReelRef.current.rotation.y -= delta * 3.8;
      if (rightReelRef.current) rightReelRef.current.rotation.y -= delta * 3.8;
    }
    if (playBtnRef.current) {
      const targetY = isTapePlaying ? 0.056 : 0.068;
      playBtnRef.current.position.y = THREE.MathUtils.lerp(
        playBtnRef.current.position.y,
        targetY,
        Math.min(1, delta * 14)
      );
    }
  });

  return (
    <group
      position={position}
      rotation={rotation}
      userData={{ dropTarget: 'tape_deck' }}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        if (!interactionEnabled) return;
        setHovered(true);
        onHoverLabel?.(lang === 'zh' ? '录音机' : 'Tape Deck');
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        setHovered(false);
        onHoverLabel?.(null);
        document.body.style.cursor = 'default';
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        if (!interactionEnabled) return;
        onToggleTape();
      }}
    >
      {/* Main Faceted Dark-Slate Housing */}
      <mesh position={[0, 0.036, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.28, 0.072, 0.19]} />
        <meshStandardMaterial
          color={hovered ? '#3d4247' : '#2b2e31'}
          roughness={0.62}
          metalness={0.25}
          flatShading
        />
      </mesh>

      {/* Top Fascia Plate (Speaker Grille + Status Markings) */}
      <mesh position={[0, 0.073, -0.01]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.26, 0.145]} />
        <meshStandardMaterial
          map={faceTex}
          roughness={0.5}
          metalness={0.35}
          flatShading
        />
      </mesh>

      {/* Cassette Well & Hinged Acrylic Lid */}
      <group position={[0.058, 0.074, -0.008]}>
        <mesh position={[0, -0.002, 0]}>
          <boxGeometry args={[0.115, 0.006, 0.074]} />
          <meshStandardMaterial color="#16181a" roughness={0.8} flatShading />
        </mesh>
        {/* Cream/Charcoal Cassette Shell */}
        <group ref={cassetteGroupRef} position={[0, 0.002, 0]}>
          <mesh>
            <boxGeometry args={[0.098, 0.006, 0.06]} />
            <meshStandardMaterial color="#cfc8b6" roughness={0.7} flatShading />
          </mesh>
          {/* Left & Right Spinning 6-Sided Tape Reels */}
          <mesh ref={leftReelRef} position={[-0.024, 0.005, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 0.004, 6]} />
            <meshStandardMaterial color="#24221e" roughness={0.5} flatShading />
          </mesh>
          <mesh ref={rightReelRef} position={[0.024, 0.005, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 0.004, 6]} />
            <meshStandardMaterial color="#24221e" roughness={0.5} flatShading />
          </mesh>
        </group>
        {/* Hinged Tinted Acrylic Lid Window (pivots at back edge z=-0.034) */}
        <group ref={lidGroupRef} position={[0, 0.011, -0.034]}>
          <mesh position={[0, 0, 0.034]}>
            <boxGeometry args={[0.106, 0.003, 0.068]} />
            <meshStandardMaterial
              color="#10181c"
              transparent
              opacity={0.42}
              roughness={0.2}
              flatShading
            />
          </mesh>
        </group>
      </group>

      {/* Chunky Physical Push-Buttons Along Front Lip */}
      {/* PLAY (depresses when active) */}
      <mesh ref={playBtnRef} position={[-0.085, 0.068, 0.072]} castShadow>
        <boxGeometry args={[0.036, 0.018, 0.03]} />
        <meshStandardMaterial
          color={isTapePlaying ? '#6c9c6e' : '#a8ada8'}
          roughness={0.55}
          flatShading
        />
      </mesh>
      {/* STOP */}
      <mesh position={[-0.042, 0.068, 0.072]} castShadow>
        <boxGeometry args={[0.034, 0.018, 0.03]} />
        <meshStandardMaterial color="#969b96" roughness={0.55} flatShading />
      </mesh>
      {/* EJECT */}
      <mesh position={[0.001, 0.068, 0.072]} castShadow>
        <boxGeometry args={[0.034, 0.018, 0.03]} />
        <meshStandardMaterial color="#8c918c" roughness={0.55} flatShading />
      </mesh>
      {/* REC (Red Cap) */}
      <mesh position={[0.044, 0.068, 0.072]} castShadow>
        <boxGeometry args={[0.032, 0.018, 0.03]} />
        <meshStandardMaterial color="#9c3232" roughness={0.55} flatShading />
      </mesh>

      {/* Playback Indicator LED */}
      <mesh position={[0.11, 0.076, 0.068]}>
        <boxGeometry args={[0.014, 0.006, 0.01]} />
        <meshBasicMaterial
          color={
            isTapePlaying
              ? lensBroken
                ? '#ff66a8'
                : '#66e07a'
              : '#3b2424'
          }
        />
      </mesh>
    </group>
  );
};

/* ============================================================================
   8. FOCUSED VINTAGE ARTICULATED DESK LAMP (Back-Left Desk Corner)
   ============================================================================ */
interface VintageDeskLampMeshProps {
  position: [number, number, number];
  rotation: [number, number, number];
  isOn: boolean;
  isOverheadDocs: boolean;
  actStage?: 1 | 2 | 3 | 4;
  route?: 'neutral' | 'A' | 'B';
  lang: Language;
  showWorldPrompt?: boolean;
  interactionEnabled?: boolean;
  onToggle: () => void;
  onHoverLabel?: (label: string | null) => void;
}

const LampArmLink: React.FC<{
  from: [number, number, number];
  to: [number, number, number];
  width: number;
  color: string;
}> = ({ from, to, width, color }) => {
  const start = new THREE.Vector3(...from);
  const end = new THREE.Vector3(...to);
  const axis = end.clone().sub(start);
  const rotation = new THREE.Quaternion().setFromUnitVectors(WORLD_UP_AXIS, axis.clone().normalize());
  return (
    <mesh position={start.lerp(end, 0.5)} quaternion={rotation} castShadow>
      <boxGeometry args={[width, axis.length(), width * 0.75]} />
      <meshStandardMaterial color={color} metalness={0.45} roughness={0.51} flatShading />
    </mesh>
  );
};

export const VintageDeskLampMesh: React.FC<VintageDeskLampMeshProps> = ({
  position,
  rotation,
  isOn,
  isOverheadDocs,
  actStage = 1,
  route = 'neutral',
  lang,
  interactionEnabled = true,
  onToggle,
  onHoverLabel,
}) => {
  const [hovered, setHovered] = useState(false);
  const enamel = useMemo(() => createMoldedFinishTexture(), []);
  const lampTarget = useMemo(() => new THREE.Object3D(), []);
  const headGroupRef = useRef<THREE.Group>(null);
  const lampDip = useRef(-Infinity);
  useEffect(() => horrorEventEngine.subscribe(event => { if (event === 'tape') lampDip.current = performance.now(); }), []);
  const spotRef = useRef<THREE.SpotLight>(null);
  useEffect(() => () => enamel.dispose(), [enamel]);
  const isS3A = actStage >= 3 && route === 'A';
  const isS3B = actStage >= 3 && route === 'B';
  const enamelColor = hovered
    ? isS3B ? '#997a74' : '#667260'
    : isS3B ? '#7c5f5d' : isS3A ? '#3e4238' : '#525c4d';

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (headGroupRef.current) {
      if (isS3B) {
        // S3-B Living Lamp: gently breathes and tracks the player's cursor like an affectionate pet
        const breath = Math.sin(t * 1.45) * 0.055;
        const targetRotX = -0.38 - state.pointer.y * 0.22 + breath;
        const targetRotY = state.pointer.x * 0.34;
        const targetRotZ = 0.27 - state.pointer.x * 0.12;
        const lerpK = 1 - Math.exp(-delta * 4.5);
        headGroupRef.current.rotation.x = THREE.MathUtils.lerp(headGroupRef.current.rotation.x, targetRotX, lerpK);
        headGroupRef.current.rotation.y = THREE.MathUtils.lerp(headGroupRef.current.rotation.y, targetRotY, lerpK);
        headGroupRef.current.rotation.z = THREE.MathUtils.lerp(headGroupRef.current.rotation.z, targetRotZ, lerpK);
        const sc = 1 + Math.sin(t * 1.9) * 0.024;
        headGroupRef.current.scale.set(sc, sc, sc);
      } else {
        headGroupRef.current.rotation.set(-0.38, 0, 0.27);
        headGroupRef.current.scale.set(1, 1, 1);
      }
    }
    if (spotRef.current && isOn) {
      const dip = (performance.now() - lampDip.current) / 440;
      const baseInt = (isOverheadDocs ? 0.85 : 1.15) * (dip < 1 ? 1 - .37 * Math.sin(dip * Math.PI) : 1);
      if (isS3B) {
        spotRef.current.intensity = baseInt * (1.05 + Math.sin(t * 2.1) * 0.12);
      } else if (isS3A) {
        const sputter = Math.sin(t * 19.3) * Math.sin(t * 7.1) > 0.84 ? 0.55 : 0.88;
        spotRef.current.intensity = baseInt * sputter;
      } else {
        spotRef.current.intensity = baseInt;
      }
    }
  });

  return (
    <group
      position={position}
      rotation={rotation}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        if (!interactionEnabled) return;
        setHovered(true);
        onHoverLabel?.(lang === 'zh' ? '台灯' : 'Desk Lamp');
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        setHovered(false);
        onHoverLabel?.(null);
        document.body.style.cursor = 'default';
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        if (!interactionEnabled) return;
        onToggle();
      }}
    >
      <mesh position={[0, 0.005, 0]} receiveShadow>
        <cylinderGeometry args={[0.12, 0.12, 0.01, 10]} />
        <meshStandardMaterial color="#262923" roughness={0.9} flatShading />
      </mesh>
      <mesh position={[0, 0.024, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.111, 0.123, 0.032, 10]} />
        <meshStandardMaterial
          color={enamelColor}
          map={enamel}
          roughness={0.58}
          metalness={0.29}
          flatShading
        />
      </mesh>
      <mesh position={[0.035, 0.042, 0.072]}>
        <boxGeometry args={[0.039, 0.006, 0.027]} />
        <meshStandardMaterial color="#282b24" roughness={0.68} />
      </mesh>
      <mesh position={[0.035, 0.047, 0.072]} rotation={[isOn ? -0.22 : 0.22, 0, 0]}>
        <boxGeometry args={[0.028, 0.008, 0.02]} />
        <meshStandardMaterial
          color={isOn ? '#c49d56' : '#635c50'}
          roughness={0.5}
          flatShading
        />
      </mesh>

      <LampArmLink from={[-0.012, 0.057, -0.023]} to={[-0.071, 0.396, -0.126]} width={0.018} color={enamelColor} />
      <LampArmLink from={[0.012, 0.057, -0.023]} to={[-0.041, 0.396, -0.126]} width={0.018} color={enamelColor} />
      <LampArmLink from={[-0.071, 0.396, -0.126]} to={[0.068, 0.533, 0.186]} width={0.018} color={enamelColor} />
      <LampArmLink from={[-0.041, 0.396, -0.126]} to={[0.095, 0.533, 0.186]} width={0.018} color={enamelColor} />
      <LampArmLink from={[-0.043, 0.218, -0.075]} to={[-0.025, 0.438, -0.036]} width={0.008} color="#6e6958" />
      {([[0, 0.058, -0.023], [-0.056, 0.396, -0.126], [0.082, 0.533, 0.186]] as const).map(([x, y, z]) => (
        <mesh key={y} position={[x, y, z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.017, 0.017, 0.046, 8]} />
          <meshStandardMaterial color="#918365" metalness={0.56} roughness={0.46} flatShading />
        </mesh>
      ))}

      <LampMechanics />
      {isS3B && <LampRootGrowth />}

      {/* Faceted Metal Lamp Shade & Bulb Mouth */}
      <group ref={headGroupRef} position={[0.105, 0.495, 0.22]} rotation={[-0.38, 0, 0.27]}>
        <LampCap />
        <mesh castShadow>
          <cylinderGeometry args={[0.037, 0.101, 0.113, 10, 1, true]} />
          <meshStandardMaterial
            color={enamelColor}
            map={enamel}
            roughness={0.42}
            metalness={0.32}
            flatShading
          />
        </mesh>
        <mesh>
          <cylinderGeometry args={[0.036, 0.098, 0.111, 10, 1, true]} />
          <meshStandardMaterial color="#a5a18e" roughness={0.54} metalness={0.3} side={THREE.BackSide} flatShading />
        </mesh>
        <mesh position={[0, -0.056, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.099, 0.0035, 5, 10]} />
          <meshStandardMaterial color="#7b826c" roughness={0.47} metalness={0.36} flatShading />
        </mesh>
        <mesh position={[0, 0.044, 0]}>
          <cylinderGeometry args={[0.026, 0.03, 0.039, 10]} />
          <meshStandardMaterial color="#333831" roughness={0.61} flatShading />
        </mesh>
        <mesh position={[0, -0.026, 0]}>
          <sphereGeometry args={[0.028, 10, 6]} />
          <meshStandardMaterial
            color={isOn ? '#fff6db' : '#5e5a52'}
            emissive={isOn ? '#ffeaad' : '#000000'}
            emissiveIntensity={isOn ? 1.5 : 0}
            flatShading
          />
        </mesh>
        <primitive object={lampTarget} position={[0.02, -0.6, 0.035]} />
        {isOn && (
          <spotLight
            ref={spotRef}
            target={lampTarget}
            position={[0, -0.067, 0]}
            intensity={isOverheadDocs ? 0.85 : 1.15}
            distance={1.8}
            decay={1.8}
            angle={0.91}
            penumbra={0.62}
            color={isS3B ? '#ffbf9e' : isS3A ? '#d9a566' : '#ffe0a8'}
          />
        )}
      </group>
    </group>
  );
};

/* ============================================================================
   9. LOOPING-TIME DESK CALENDAR (Densely Crossed-Out Repeating 11/13 Dates)
   ============================================================================ */
interface DeskCalendarMeshProps {
  position: [number, number, number];
  rotation: [number, number, number];
  lang: Language;
  showWorldPrompt?: boolean;
  interactionEnabled?: boolean;
  onInspect: () => void;
  onHoverLabel?: (label: string | null) => void;
}

export const DeskCalendarMesh: React.FC<DeskCalendarMeshProps> = ({
  position,
  rotation,
  lang,
  interactionEnabled = true,
  onInspect,
  onHoverLabel,
}) => {
  const [hovered, setHovered] = useState(false);
  const calTex = useMemo(() => createLoopingCalendarTexture(lang), [lang]);
  useEffect(() => () => calTex.dispose(), [calTex]);

  return (
    <group
      position={position}
      rotation={rotation}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        if (!interactionEnabled) return;
        setHovered(true);
        onHoverLabel?.(lang === 'zh' ? '台历' : 'Desk Calendar');
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        setHovered(false);
        onHoverLabel?.(null);
        document.body.style.cursor = 'default';
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        if (!interactionEnabled) return;
        onInspect();
      }}
    >
      {/* A-Frame Dark Cardboard Base */}
      <mesh position={[0, 0.005, 0]} receiveShadow>
        <boxGeometry args={[0.135, 0.01, 0.11]} />
        <meshStandardMaterial color="#2a2824" roughness={0.85} flatShading />
      </mesh>
      <mesh position={[0, 0.009, 0.053]}>
        <boxGeometry args={[0.135, 0.005, 0.005]} />
        <meshStandardMaterial color="#756952" roughness={0.86} flatShading />
      </mesh>
      {/* Back Support Strut */}
      <mesh position={[0, 0.06, -0.025]} rotation={[0.38, 0, 0]} castShadow>
        <boxGeometry args={[0.13, 0.125, 0.008]} />
        <meshStandardMaterial color="#36322c" roughness={0.85} flatShading />
      </mesh>
      {/* Front Angled Calendar Pad */}
      <mesh position={[0, 0.062, 0.022]} rotation={[-0.32, 0, 0]} castShadow>
        <boxGeometry args={[0.13, 0.125, 0.01]} />
        <meshStandardMaterial
          color={hovered ? '#ebe2cf' : '#dcd3be'}
          roughness={0.88}
          flatShading
        />
      </mesh>
      {/* Front Printed Repeating-11/13 Page Face */}
      <mesh position={[0, 0.063, 0.028]} rotation={[-0.32, 0, 0]}>
        <planeGeometry args={[0.122, 0.118]} />
        <meshStandardMaterial map={calTex} roughness={0.9} />
      </mesh>
      {[-0.049, -0.0245, 0, 0.0245, 0.049].map((x) => (
        <mesh key={x} position={[x, 0.122, 0.002]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.008, 0.0016, 4, 8]} />
          <meshStandardMaterial color="#a8a699" metalness={0.54} roughness={0.43} flatShading />
        </mesh>
      ))}
    </group>
  );
};

/* ============================================================================
   10. LIVED-IN DESK CLUTTER (Interactive Notes & Clips moved to DeskWorkbench3D)
   ============================================================================ */
export const DeskClutterGroup: React.FC = () => {
  const note2 = useMemo(() => createStickyNoteTexture(2), []);

  return (
    <group>
      {/* Yellowing Sticky Note Pinned on Green Cabinet Side Wall below Family_Photo */}
      <mesh
        position={[-0.892, 0.86, 0.05]}
        rotation={[0, Math.PI / 2 + 0.08, -0.05]}
      >
        <planeGeometry args={[0.072, 0.072]} />
        <meshStandardMaterial map={note2} roughness={0.9} />
      </mesh>
    </group>
  );
};

export const PhotoScrapMesh: React.FC = () => (
  <group>
    <mesh position={[0, 0.002, 0]} rotation={[0, 0.2, 0]}>
      <boxGeometry args={[0.062, 0.003, 0.074]} />
      <meshStandardMaterial color="#d8cdb6" roughness={0.85} flatShading />
    </mesh>
    <mesh position={[0, 0.004, -0.004]} rotation={[-Math.PI / 2, 0, 0.2]}>
      <planeGeometry args={[0.05, 0.052]} />
      <meshStandardMaterial color="#3b3128" roughness={0.8} />
    </mesh>
  </group>
);

/* ============================================================================
   11. PHASE 2 PHYSICAL DESK PROPS: MAGNIFYING GLASS, CASSETTE, STAMP, MEMO SLIP
   ============================================================================ */
export const MagnifyingGlassMesh: React.FC = () => {
  return (
    <group>
      <mesh position={[0, 0.008, -0.045]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.055, 0.0065, 8, 36]} />
        <meshStandardMaterial
          color="#c59956"
          metalness={0.61}
          roughness={0.47}
          flatShading
        />
      </mesh>
      <mesh position={[0, 0.012, -0.045]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.051, 0.0026, 6, 36]} />
        <meshStandardMaterial color="#b9a16a" metalness={0.52} roughness={0.41} flatShading />
      </mesh>

      <mesh position={[0,.015,-.045]} rotation={[Math.PI/2,0,.49]}>
        <torusGeometry args={[.044,.0011,4,12,1.16]}/>
        <meshBasicMaterial color="#f0f9ee" transparent opacity={.6} depthWrite={false}/>
      </mesh>
      {/* Tinted Optical Glass Disc */}
      <mesh position={[0, 0.008, -0.045]}>
        <cylinderGeometry args={[0.05, 0.05, 0.006, 36]} />
        <meshStandardMaterial
          color="#d4ece8"
          transparent
          opacity={0.19}
          depthWrite={false}
          roughness={0.25}
          flatShading
        />
      </mesh>

      {/* Brass Ferrule Collar */}
      <mesh position={[0, 0.008, 0.018]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.01, 0.011, 0.022, 14]} />
        <meshStandardMaterial
          color="#b29858"
          metalness={0.75}
          roughness={0.3}
          flatShading
        />
      </mesh>

      {/* Faceted Dark Walnut/Bakelite Handle */}
      <mesh position={[0, 0.008, 0.082]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.011, 0.0085, 0.115, 12]} />
        <meshStandardMaterial color="#512a19" roughness={0.62} flatShading />
      </mesh>
      {[0.041, 0.049, 0.057].map((z) => (
        <mesh key={z} position={[0, 0.008, z]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.0105, 0.0105, 0.0028, 12]} />
          <meshStandardMaterial color="#371810" roughness={0.61} flatShading />
        </mesh>
      ))}

      {/* Brass Butt Cap */}
      <mesh position={[0, 0.008, 0.142]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.009, 0.007, 0.008, 12]} />
        <meshStandardMaterial
          color="#b29858"
          metalness={0.75}
          roughness={0.3}
          flatShading
        />
      </mesh>
    </group>
  );
};

// Shared inspection geometry. Profiles are measured in millimetres.
const turnedProfile = (points: number[][], facets: number) =>
  new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r / 1000, y / 1000)), facets);

const stampGrip = turnedProfile([
  [10, 33], [12, 35], [12, 38], [10, 40], [8, 49], [8, 55],
  [10, 63], [16, 71], [19, 78], [19, 87], [17, 94], [12, 99], [7, 101], [0, 101],
], 12);
const stampFerrule = turnedProfile([
  [15, 22], [15, 25], [13, 26], [12, 31], [13, 32], [13, 34], [10, 34],
], 12);
const stampFoot = new RoundedBoxGeometry(.068, .018, .046, 1, .003);
const cassetteShell = new RoundedBoxGeometry(.102, .013, .065, 1, .0025);
const spool = turnedProfile([[6, 15], [6, 16], [5.4, 16.6], [3.5, 16.6], [3.5, 15]], 12);
const twinSpools = mergeGeometries([-.018, .018].map(x => spool.clone().translate(x, 0, .002)));
const tapeLip = new RoundedBoxGeometry(.072, .014, .012, 1, .001);
const lipVertices = tapeLip.attributes.position;
for (let i = 0; i < lipVertices.count; i++) {
  lipVertices.setX(i, lipVertices.getX(i) * (1 + 12 * lipVertices.getZ(i)));
}
tapeLip.computeVertexNormals();
const lockHousing = new RoundedBoxGeometry(.064, .102, .032, 1, .004);
const lockPlate = new RoundedBoxGeometry(.058, .096, .004, 1, .0015);

export const CassetteTapeMesh: React.FC<{ lang?: Language }> = ({
  lang = 'zh',
}) => {
  const labelTex = useMemo(
    () =>
      createCassetteLabelTexture({
        lang,
        code: lang === 'zh' ? '私人录音' : 'PERSONAL',
        title: lang === 'zh' ? '个人备忘磁带' : 'Personal Memo Tape',
        accent: '#b35c44',
        subtitle: lang === 'zh' ? 'A 面 · 2583' : 'SIDE A · 2583',
      }),
    [lang]
  );

  useEffect(() => () => labelTex.dispose(), [labelTex]);
  return (
    <group>
      {/* Main Charcoal Cassette Shell */}
      <mesh position={[0, 0.007, 0]} castShadow receiveShadow geometry={cassetteShell}>
        <meshStandardMaterial color="#252729" roughness={0.65} flatShading />
      </mesh>

      {/* Bottom Tape-Head Trapezoid Lip */}
      <mesh position={[0, 0.0075, 0.030]} castShadow geometry={tapeLip}>
        <meshStandardMaterial color="#1b1d1e" roughness={0.7} flatShading />
      </mesh>

      {/* Printed Paper Label on Top Face (offset +0.0015 to avoid z-fighting) */}
      <mesh position={[0, 0.0145, -0.003]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.088, 0.044]} />
        <meshStandardMaterial map={labelTex} roughness={0.82} />
      </mesh>

      {/* Recessed Window & Twin Spool Hubs (aligned cleanly between upper title & lower footer strips) */}
      <mesh position={[0, 0.0147, 0.002]}>
        <boxGeometry args={[0.056, 0.0016, 0.014]} />
        <meshStandardMaterial color="#121415" roughness={0.5} flatShading />
      </mesh>
      <mesh geometry={twinSpools}>
        <meshStandardMaterial color="#dfd7c8" roughness={0.6} flatShading />
      </mesh>
    </group>
  );
};

export const OfficialStampMesh: React.FC = () => {
  const stampFaceTex = useMemo(() => createStampFaceTexture(), []);

  return (
    <group>
      {/* Red-Rubber Bottom Pad (visible when flipped 360°) */}
      <mesh position={[0, 0.003, 0]} castShadow>
        <boxGeometry args={[0.064, 0.005, 0.042]} />
        <meshStandardMaterial color="#7c2529" roughness={0.85} flatShading />
      </mesh>
      <mesh position={[0, 0.0002, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.06, 0.038]} />
        <meshStandardMaterial map={stampFaceTex} roughness={0.85} />
      </mesh>

      {/* Dark Wood Base Block */}
      <mesh position={[0, 0.014, 0]} castShadow receiveShadow geometry={stampFoot}>
        <meshStandardMaterial color="#3b291d" roughness={0.72} flatShading />
      </mesh>

      {/* Brass Collar */}
      <mesh geometry={stampFerrule} castShadow>
        <meshStandardMaterial color="#a88e4e" metalness={0.72} roughness={0.32} flatShading />
      </mesh>
      <mesh geometry={stampGrip} castShadow>
        <meshStandardMaterial color="#4a3323" roughness={0.58} flatShading />
      </mesh>
    </group>
  );
};

export const MemoSlipMesh: React.FC<{ code: string; subtitle: string }> = ({
  code,
  subtitle,
}) => {
  const slipTex = useMemo(() => createMemoSlipTexture(code, subtitle), [code, subtitle]);
  useEffect(() => () => slipTex.dispose(), [slipTex]);

  return (
    <group>
      <mesh position={[0, 0.003, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.17, 0.004, 0.22]} />
        <meshStandardMaterial map={slipTex} roughness={0.85} flatShading />
      </mesh>
    </group>
  );
};

/* ============================================================================
   12. INSTITUTIONAL HANGING 4-WHEEL COMBINATION PADLOCK + STEEL HASP
   ============================================================================ */
const STEP_ANGLE = (Math.PI * 2) / 10;

interface PadlockDialWheelProps {
  digit: number;
  yPos: number;
  wheelTex: THREE.CanvasTexture;
  isFocused: boolean;
  isLocked: boolean;
  isUnlocking: boolean;
  onCommitDigit: (digit: number) => void;
}

const PadlockDialWheel: React.FC<PadlockDialWheelProps> = ({
  digit,
  yPos,
  wheelTex,
  isFocused,
  isLocked,
  isUnlocking,
  onCommitDigit,
}) => {
  const wheelMeshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  const initialRotation = useRef<[number, number, number]>([0, -(digit + 0.5) * STEP_ANGLE, 0]);
  const targetAngleRef = useRef(initialRotation.current[1]);
  const dragCleanupRef = useRef<(() => void) | null>(null);
  const enabled = isFocused && isLocked && !isUnlocking;
  const stepForAngle = (angle: number) => Math.round(-angle / STEP_ANGLE - 0.5);
  const digitForStep = (step: number) => ((step % 10) + 10) % 10;

  useEffect(() => {
    if (dragCleanupRef.current) return;
    const step = stepForAngle(targetAngleRef.current);
    const nearest = digit + 10 * Math.round((step - digit) / 10);
    targetAngleRef.current = -(nearest + 0.5) * STEP_ANGLE;
  }, [digit]);

  useEffect(() => {
    if (!enabled) setHovered(false);
    return () => dragCleanupRef.current?.();
  }, [enabled]);

  useFrame((_, delta) => {
    if (!wheelMeshRef.current) return;
    wheelMeshRef.current.rotation.y = THREE.MathUtils.lerp(
      wheelMeshRef.current.rotation.y,
      targetAngleRef.current,
      1 - Math.exp(-delta * 22)
    );
  });

  const commitStep = (step: number) => {
    targetAngleRef.current = -(step + 0.5) * STEP_ANGLE;
    onCommitDigit(digitForStep(step));
  };

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (!enabled || e.button !== 0 || dragCleanupRef.current) return;
    e.stopPropagation();
    const startX = e.clientX;
    const startAngle = targetAngleRef.current;
    const startStep = stepForAngle(startAngle);
    let lastStep = startStep;
    let dragged = false;
    document.body.style.cursor = 'grabbing';

    const onMove = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return;
      const distance = ev.clientX - startX;
      dragged ||= Math.abs(distance) >= 5;
      if (!dragged) return;
      targetAngleRef.current = startAngle + distance * 0.022;
      const step = stepForAngle(targetAngleRef.current);
      if (step !== lastStep) soundEngine.playKeyClick();
      lastStep = step;
    };

    const cancel = () => {
      cleanup();
      targetAngleRef.current = startAngle;
    };
    const onCancel = (ev: PointerEvent) => {
      if (ev.pointerId === e.pointerId) cancel();
    };
    const onUp = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return;
      onMove(ev);
      cleanup();
      if (!dragged) soundEngine.playKeyClick();
      commitStep(dragged ? lastStep : startStep + 1);
    };
    const cleanup = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('blur', cancel);
      dragCleanupRef.current = null;
      document.body.style.cursor = 'default';
    };
    dragCleanupRef.current = cancel;
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    window.addEventListener('blur', cancel);
  };

  const handleWheel = (e: ThreeEvent<WheelEvent>) => {
    if (!enabled || dragCleanupRef.current || e.deltaY === 0) return;
    e.stopPropagation();
    soundEngine.playKeyClick();
    commitStep(stepForAngle(targetAngleRef.current) + Math.sign(e.deltaY));
  };

  return (
    <group position={[0, yPos, 0.004]}>
      {/* Gapless Invisible Hit Cylinder (zero dead zones between adjacent wheels) */}
      {isFocused && isLocked && !isUnlocking && (
        <mesh
          onPointerOver={(e: ThreeEvent<PointerEvent>) => {
            e.stopPropagation();
            setHovered(true);
            if (!dragCleanupRef.current) document.body.style.cursor = 'grab';
          }}
          onPointerOut={(e: ThreeEvent<PointerEvent>) => {
            e.stopPropagation();
            setHovered(false);
            if (!dragCleanupRef.current) document.body.style.cursor = 'default';
          }}
          onClick={(e) => { if (isFocused) e.stopPropagation(); }}
          onPointerDown={handlePointerDown}
          onWheel={handleWheel}
        >
          <cylinderGeometry args={[0.0255, 0.0255, 0.0178, 10]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}
      {/* Horizontal 10-sided Numbered Drum */}
      <mesh
        ref={wheelMeshRef}
        rotation={initialRotation.current}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          if (!isFocused || !isLocked || isUnlocking) return;
          e.stopPropagation();
          setHovered(true);
          if (!dragCleanupRef.current) {
            document.body.style.cursor = 'grab';
          }
        }}
        onPointerOut={(e: ThreeEvent<PointerEvent>) => {
          if (!isFocused || !isLocked || isUnlocking) return;
          e.stopPropagation();
          setHovered(false);
          if (!dragCleanupRef.current) {
            document.body.style.cursor = 'default';
          }
        }}
        onClick={(e) => { if (isFocused) e.stopPropagation(); }}
        onPointerDown={handlePointerDown}
        onWheel={handleWheel}
      >
        <cylinderGeometry args={[0.022, 0.022, 0.015, 10, 1, true]} />
        <meshStandardMaterial
          map={wheelTex}
          emissive="#33260e"
          emissiveIntensity={hovered && isFocused ? 0.35 : 0}
          roughness={0.62}
          metalness={0.68}
          flatShading
        />
      </mesh>

      {/* Top & Bottom Ridged Metallic Collars */}
      <mesh position={[0, 0.008, 0]}>
        <cylinderGeometry args={[0.0225, 0.0225, 0.0022, 10]} />
        <meshStandardMaterial
          color={hovered && isFocused ? '#b89f60' : '#635638'}
          metalness={0.7}
          roughness={0.6}
          flatShading
        />
      </mesh>
      <mesh position={[0, -0.008, 0]}>
        <cylinderGeometry args={[0.0225, 0.0225, 0.0022, 10]} />
        <meshStandardMaterial
          color={hovered && isFocused ? '#b89f60' : '#635638'}
          metalness={0.7}
          roughness={0.6}
          flatShading
        />
      </mesh>
    </group>
  );
};

interface HangingPadlockLockMeshProps {
  drawerIndex: 1 | 2;
  digits: number[];
  passcode: number[];
  isLocked: boolean;
  isFocused: boolean;
  isDeskIdle: boolean;
  lang: Language;
  onCommitDigit: (wheelIndex: number, digit: number) => void;
  horrorStage: ActStage;
  onUnlockComplete: () => void;
  onFocusLock: () => void;
  onHoverLabel?: (label: string | null) => void;
}

export const HangingPadlockLockMesh: React.FC<HangingPadlockLockMeshProps> = ({
  drawerIndex,
  digits,
  passcode,
  isLocked,
  isFocused,
  isDeskIdle,
  lang,
  onCommitDigit,
  horrorStage,
  onUnlockComplete,
  onFocusLock,
  onHoverLabel,
}) => {
  const [hovered, setHovered] = useState(false);
  const [isUnlocking, setIsUnlocking] = useState(false);
  const unlockProgressRef = useRef(0);
  const lockGroupRef = useRef<THREE.Group>(null);
  const shackleGroupRef = useRef<THREE.Group>(null);

  const variant: 'brass' | 'iron' = drawerIndex === 1 ? 'brass' : 'iron';
  const bodyTex = useMemo(() => createPadlockBodyTexture(variant), [variant]);
  const haspTex = useMemo(() => createSteelHaspTexture(), []);
  const wheelTex = useMemo(() => createDialWheelTexture(variant), [variant]);

  useFrame((_, delta) => {
    if (!isUnlocking || !isLocked) return;
    unlockProgressRef.current += delta;
    const t = unlockProgressRef.current;

    if (shackleGroupRef.current) {
      // Shackle pops upward & swings open during first 0.25s
      const shackleP = Math.min(1, t / 0.22);
      shackleGroupRef.current.position.y = 0.056 + shackleP * 0.026;
      shackleGroupRef.current.rotation.y = shackleP * 0.85;
    }
    if (lockGroupRef.current && t > 0.22) {
      // Padlock detaches & drops downward cleanly
      const dropP = Math.min(1, (t - 0.22) / 0.34);
      lockGroupRef.current.position.y = -0.04 - dropP * dropP * 0.35;
      lockGroupRef.current.rotation.z = dropP * 0.35;
    }
    if (t >= 0.58) {
      setIsUnlocking(false);
      unlockProgressRef.current = 0;
      onUnlockComplete();
    }
  });

  const failedAttempts = useRef(0);
  const touchedWheels = useRef(new Set<number>());
  const wrongCombination = () => {
    touchedWheels.current.clear();
    if (++failedAttempts.current < 2) return;
    failedAttempts.current = 0;
    horrorEventEngine.trigger('knock', horrorStage);
  };

  // Detect instant combination match when a wheel snaps to its detent
  const handleWheelCommit = (wheelIdx: number, finalDigit: number) => {
    const nextDigits = [...digits];
    nextDigits[wheelIdx] = finalDigit;
    onCommitDigit(wheelIdx, finalDigit);

    if (
      isLocked &&
      !isUnlocking &&
      nextDigits.length === passcode.length &&
      passcode.every((v, idx) => v === nextDigits[idx])
    ) {
      soundEngine.playLockUnlock();
      unlockProgressRef.current = 0;
      setIsUnlocking(true);
      failedAttempts.current = 0;
    } else if (isFocused && isLocked && !isUnlocking) {
      touchedWheels.current.add(wheelIdx);
      if (touchedWheels.current.size === passcode.length) wrongCombination();
    }
  };

  if (!isLocked) {
    /* Unlocked open steel hasp-and-staple remaining on drawer front */
    return (
      <group position={[0, -0.015, 0.015]}>
        <mesh position={[0, 0.02, 0]}>
          <boxGeometry args={[0.036, 0.026, 0.005]} />
          <meshStandardMaterial
            map={haspTex}
            metalness={0.68}
            roughness={0.68}
            flatShading
          />
        </mesh>
        <mesh position={[0, -0.006, 0.004]}>
          <boxGeometry args={[0.032, 0.03, 0.004]} />
          <meshStandardMaterial
            map={haspTex}
            metalness={0.68}
            roughness={0.68}
            flatShading
          />
        </mesh>
        <mesh position={[0, -0.008, 0.01]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.007, 0.0022, 6, 8]} />
          <meshStandardMaterial
            color="#585e58"
            metalness={0.72}
            roughness={0.6}
            flatShading
          />
        </mesh>
      </group>
    );
  }

  const dialYPositions = [0.027, 0.009, -0.009, -0.027];

  return (
    <group
      position={[0, -0.015, 0.015]}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        if (isFocused || !isDeskIdle) return;
        e.stopPropagation();
        setHovered(true);
        onHoverLabel?.(
          variant === 'brass'
            ? lang === 'zh'
              ? '黄铜密码锁'
              : 'Brass Padlock'
            : lang === 'zh'
            ? '黑铁密码锁'
            : 'Iron Padlock'
        );
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={(e: ThreeEvent<PointerEvent>) => {
        if (isFocused) return;
        e.stopPropagation();
        setHovered(false);
        if (isDeskIdle) onHoverLabel?.(null);
        document.body.style.cursor = 'default';
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        if (isFocused && isLocked && !isUnlocking) {
          e.stopPropagation();
          wrongCombination();
          return;
        }
        if (isFocused || !isLocked || !isDeskIdle) return;
        e.stopPropagation();
        onFocusLock();
      }}
    >
      {/* Realistic 1980s Steel Hasp-and-Staple Assembly (折页搭扣与锁鼻环) */}
      <mesh position={[0, 0.02, 0]}>
        <boxGeometry args={[0.036, 0.026, 0.005]} />
        <meshStandardMaterial
          map={haspTex}
          color={hovered && !isFocused ? '#c8cfc8' : '#ffffff'}
          metalness={0.68}
          roughness={0.68}
          flatShading
        />
      </mesh>
      {/* Folding Slotted Latch Plate */}
      <mesh position={[0, -0.006, 0.004]}>
        <boxGeometry args={[0.032, 0.03, 0.004]} />
        <meshStandardMaterial
          map={haspTex}
          metalness={0.68}
          roughness={0.68}
          flatShading
        />
      </mesh>
      {/* Dark Latch Slot Cutout */}
      <mesh position={[0, -0.008, 0.0065]}>
        <boxGeometry args={[0.01, 0.016, 0.001]} />
        <meshStandardMaterial color="#101210" roughness={0.85} flatShading />
      </mesh>
      {/* 4 Corner Rivets */}
      {[
        [-0.012, 0.026],
        [0.012, 0.026],
        [-0.012, 0.014],
        [0.012, 0.014],
      ].map(([rx, ry], ri) => (
        <mesh key={ri} position={[rx, ry, 0.0035]}>
          <boxGeometry args={[0.0035, 0.0035, 0.002]} />
          <meshStandardMaterial
            color="#6f756e"
            metalness={0.7}
            roughness={0.6}
            flatShading
          />
        </mesh>
      ))}
      {/* Protruding Steel U-Staple Ring (锁鼻环) */}
      <mesh position={[0, -0.008, 0.01]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.007, 0.0022, 6, 8]} />
        <meshStandardMaterial
          color="#636963"
          metalness={0.72}
          roughness={0.58}
          flatShading
        />
      </mesh>

      {/* Generous invisible click proxy when seated so padlock is effortless to target */}
      {!isFocused && isDeskIdle && (
        <mesh position={[0, -0.032, 0.038]}>
          <boxGeometry args={[0.145, 0.185, 0.085]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}
      <group ref={lockGroupRef} position={[0, -0.046, 0.014]} scale={0.72}>
        {/* Curved U-Shaped Steel Shackle */}
        <group ref={shackleGroupRef} position={[0, 0.056, 0]}>
          <mesh position={[0, 0.014, 0]}>
            <torusGeometry args={[0.018, 0.0044, 6, 8, Math.PI]} />
            <meshStandardMaterial
              color="#7a8082"
              metalness={0.74}
              roughness={0.58}
              flatShading
            />
          </mesh>
          <mesh position={[-0.018, 0.002, 0]}>
            <cylinderGeometry args={[0.0044, 0.0044, 0.024, 6]} />
            <meshStandardMaterial
              color="#7a8082"
              metalness={0.74}
              roughness={0.58}
              flatShading
            />
          </mesh>
          <mesh position={[0.018, 0.002, 0]}>
            <cylinderGeometry args={[0.0044, 0.0044, 0.024, 6]} />
            <meshStandardMaterial
              color="#7a8082"
              metalness={0.74}
              roughness={0.58}
              flatShading
            />
          </mesh>
        </group>

        {/* Unified Solid Beveled Rectangular Padlock Body with 4 Recessed Dial Windows */}
        <mesh position={[0, 0, -0.002]} geometry={lockHousing}>
          <meshStandardMaterial
            map={bodyTex}
            color={hovered && !isFocused ? '#d4d0c4' : '#ffffff'}
            metalness={0.7}
            roughness={0.64}
            flatShading
          />
        </mesh>
        {/* Subtle Beveled Front Faceplate */}
        <mesh position={[0, 0, 0.014]} geometry={lockPlate}>
          <meshStandardMaterial
            map={bodyTex}
            color={hovered && !isFocused ? '#d4d0c4' : '#ffffff'}
            metalness={0.72}
            roughness={0.62}
            flatShading
          />
        </mesh>

        {/* 4 Narrow Recessed Dark Window Slots for Dials */}
        {dialYPositions.map((dy, si) => (
          <mesh key={si} position={[0, dy, 0.016]}>
            <boxGeometry args={[0.044, 0.0155, 0.002]} />
            <meshStandardMaterial color="#0f1110" roughness={0.88} flatShading />
          </mesh>
        ))}

        {/* 4 Vertically Stacked Cylindrical Number Dials (0–9) Peeking Through Slots */}
        <group position={[0, 0, 0.004]}>
          {/* Crisp Center Alignment Pointer Notches Framing the Active Digit Column */}
          <mesh position={[-0.024, 0, 0.0175]}>
            <boxGeometry args={[0.004, 0.074, 0.003]} />
            <meshStandardMaterial color={variant === 'brass' ? '#e5c872' : '#adb4b8'} metalness={0.75} roughness={0.35} flatShading />
          </mesh>
          <mesh position={[0.024, 0, 0.0175]}>
            <boxGeometry args={[0.004, 0.074, 0.003]} />
            <meshStandardMaterial color={variant === 'brass' ? '#e5c872' : '#adb4b8'} metalness={0.75} roughness={0.35} flatShading />
          </mesh>
          {dialYPositions.map((dy, wi) => (
            <PadlockDialWheel
              key={wi}
              digit={digits[wi] ?? 0}
              yPos={dy}
              wheelTex={wheelTex}
              isFocused={isFocused}
              isLocked={isLocked}
              isUnlocking={isUnlocking}
              onCommitDigit={(d) => handleWheelCommit(wi, d)}
            />
          ))}
        </group>
      </group>
    </group>
  );
};

/* ============================================================================
   13. 3D OPENED PADLOCK GROUND VARIANT MESH (Lies Beside Cabinet Base)
   ============================================================================ */
export const OpenedPadlockMesh: React.FC<{
  position: [number, number, number];
  rotY?: number;
  variant?: 'brass' | 'iron';
}> = ({ position, rotY = 0.45, variant = 'brass' }) => {
  const bodyTex = useMemo(() => createPadlockBodyTexture(variant), [variant]);
  const wheelTex = useMemo(() => createDialWheelTexture(variant), [variant]);
  const dialYPositions = [0.027, 0.009, -0.009, -0.027];

  return (
    <group
      position={position}
      rotation={[Math.PI / 2, rotY, 0.08]}
      scale={0.48}
    >
      {/* Popped (+Y) & Pivoted (~60° Open) Steel Shackle */}
      <group position={[-0.018, 0.08, 0]} rotation={[0, 1.05, 0]}>
        <mesh position={[0.018, 0.014, 0]}>
          <torusGeometry args={[0.018, 0.0044, 6, 8, Math.PI]} />
          <meshStandardMaterial
            color="#7a8082"
            metalness={0.74}
            roughness={0.58}
            flatShading
          />
        </mesh>
        <mesh position={[0, -0.009, 0]}>
          <cylinderGeometry args={[0.0044, 0.0044, 0.046, 6]} />
          <meshStandardMaterial
            color="#7a8082"
            metalness={0.74}
            roughness={0.58}
            flatShading
          />
        </mesh>
        <mesh position={[0.036, 0.002, 0]}>
          <cylinderGeometry args={[0.0044, 0.0044, 0.024, 6]} />
          <meshStandardMaterial
            color="#7a8082"
            metalness={0.74}
            roughness={0.58}
            flatShading
          />
        </mesh>
      </group>

      {/* Unified Solid Beveled Padlock Body */}
      <mesh position={[0, 0, -0.002]} geometry={lockHousing}>
        <meshStandardMaterial
          map={bodyTex}
          metalness={0.7}
          roughness={0.64}
          flatShading
        />
      </mesh>
      <mesh position={[0, 0, 0.014]} geometry={lockPlate}>
        <meshStandardMaterial
          map={bodyTex}
          metalness={0.72}
          roughness={0.62}
          flatShading
        />
      </mesh>
      {dialYPositions.map((dy, wi) => (
        <mesh key={wi} position={[0, dy, 0.008]} rotation={[0, -0.35, 0]}>
          <cylinderGeometry args={[0.022, 0.022, 0.015, 10, 1, true]} />
          <meshStandardMaterial
            map={wheelTex}
            roughness={0.62}
            metalness={0.68}
            flatShading
          />
        </mesh>
      ))}
    </group>
  );
};
