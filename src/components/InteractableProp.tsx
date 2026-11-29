import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { TRANSFERABLE_ITEMS_CATALOG } from '../data/bureaucraticDocs';
import { DeskFileId, Language, TransferableItemId } from '../types';
import { soundEngine } from '../utils/soundEngine';
import {
  createCabinetLabelTexture,
  createCassetteLabelTexture,
  createDialWheelTexture,
  createDossierFolderTexture,
  createLoopingCalendarTexture,
  createLunchboxNoteTexture,
  createManualCoverTexture,
  createMemoSlipTexture,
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

const INSPECT_CAM_ORIGIN = new THREE.Vector3(0, 1.48, 2.12);
const INSPECT_VIEW_DIR = new THREE.Vector3(0, 1.05 - 1.48, -0.15 - 2.12).normalize();
const WORLD_UP_AXIS = new THREE.Vector3(0, 1, 0);
const WORLD_RIGHT_AXIS = new THREE.Vector3(1, 0, 0);

export const InteractableProp: React.FC<InteractablePropProps> = ({
  restPosition,
  restRotation,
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
    targetDistRef.current = defaultDistance;
    document.body.style.cursor = 'grab';

    const qYaw = new THREE.Quaternion();
    const qPitch = new THREE.Quaternion();

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const targetEl = e.target as HTMLElement | null;
      if (
        targetEl?.closest(
          '.hud-top-right, .dev-stage-bar, button, input, .prop-inspect-hint-bar'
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
    window.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      dragStateRef.current.active = false;
      document.body.style.cursor = 'default';
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('wheel', onWheel);
    };
  }, [
    isFocused,
    defaultDistance,
    minDistance,
    maxDistance,
    inspectRotation[0],
    inspectRotation[1],
    inspectRotation[2],
  ]);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const speed = Math.min(1, delta * 9.5);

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
      {/* Subtle rim highlight when hovered on desk */}
      {hovered && !isFocused && (
        <pointLight
          position={[0, 0.14, 0]}
          intensity={0.45}
          distance={0.55}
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

  return (
    <group>
      {/* Lower Tin Box Body */}
      <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.26, 0.075, 0.17]} />
        <meshStandardMaterial
          color={lensBroken ? '#422620' : '#b5afa4'}
          roughness={lensBroken ? 0.85 : 0.42}
          metalness={lensBroken ? 0.35 : 0.65}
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
        <mesh position={[0, 0.012, 0.08]} castShadow receiveShadow>
          <boxGeometry args={[0.268, 0.024, 0.176]} />
          <meshStandardMaterial
            color={lensBroken ? '#4d2b24' : '#c4beb2'}
            roughness={lensBroken ? 0.8 : 0.38}
            metalness={lensBroken ? 0.3 : 0.68}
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
    </group>
  );
};

/* ============================================================================
   2. STAINED CERAMIC COFFEE MUG 3D LOW-POLY MESH (prop_mug)
   ============================================================================ */
export const CoffeeMugMesh: React.FC<{ lensBroken: boolean }> = ({
  lensBroken,
}) => {
  return (
    <group scale={1.3}>
      {/* Square Cork/Paper Coaster */}
      <mesh position={[0, 0.004, 0]} receiveShadow>
        <boxGeometry args={[0.13, 0.008, 0.13]} />
        <meshStandardMaterial
          color={lensBroken ? '#2e1517' : '#a89982'}
          roughness={0.9}
          flatShading
        />
      </mesh>

      {/* Dark Coffee Stain Ring on Coaster */}
      <mesh position={[0.008, 0.009, 0.005]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.042, 0.052, 12]} />
        <meshBasicMaterial
          color={lensBroken ? '#4a0c12' : '#4a3221'}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Ceramic Mug Chunky Low-Poly Cylinder Body */}
      <mesh position={[0, 0.065, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.048, 0.044, 0.115, 10]} />
        <meshStandardMaterial
          color={lensBroken ? '#6e5e57' : '#dfd7c8'}
          roughness={0.45}
          flatShading
        />
      </mesh>

      {/* Coffee / Coagulated Fluid Surface Inside Mug */}
      <mesh position={[0, 0.112, 0]}>
        <cylinderGeometry args={[0.043, 0.043, 0.01, 10]} />
        <meshStandardMaterial
          color={lensBroken ? '#38060b' : '#2b1b10'}
          roughness={lensBroken ? 0.2 : 0.25}
          flatShading
        />
      </mesh>

      {/* Arthur's Bloodied #209 Plastic ID Badge Protruding when Lens Broken */}
      {lensBroken && (
        <group position={[0.005, 0.125, 0]} rotation={[0.25, 0.3, -0.22]}>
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

      {/* Low-Poly Mug Handle (3 Box Segments) */}
      <group position={[0.054, 0.065, 0]}>
        <mesh position={[0, 0.028, 0]}>
          <boxGeometry args={[0.026, 0.012, 0.014]} />
          <meshStandardMaterial
            color={lensBroken ? '#6e5e57' : '#dfd7c8'}
            roughness={0.45}
            flatShading
          />
        </mesh>
        <mesh position={[0.014, 0, 0]}>
          <boxGeometry args={[0.012, 0.066, 0.014]} />
          <meshStandardMaterial
            color={lensBroken ? '#6e5e57' : '#dfd7c8'}
            roughness={0.45}
            flatShading
          />
        </mesh>
        <mesh position={[0, -0.028, 0]}>
          <boxGeometry args={[0.026, 0.012, 0.014]} />
          <meshStandardMaterial
            color={lensBroken ? '#6e5e57' : '#dfd7c8'}
            roughness={0.45}
            flatShading
          />
        </mesh>
      </group>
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
  num: '#01' | '#02' | '#03' | '#04' | '#05';
  status: 'normal' | 'locked' | 'decrypted' | 'complete';
}> = ({ num, status }) => {
  const folderTex = useMemo(
    () => createDossierFolderTexture(num, status),
    [num, status]
  );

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
  lang: Language;
  showWorldPrompt?: boolean;
  interactionEnabled?: boolean;
  onInspect: () => void;
  onHoverLabel?: (label: string | null) => void;
}> = ({
  position,
  lensBroken,
  lang,
  interactionEnabled = true,
  onInspect,
  onHoverLabel,
}) => {
  const [hovered, setHovered] = useState(false);

  const stems: Array<{
    pos: [number, number, number];
    rot: [number, number, number];
    len: number;
    bloomColor: string;
  }> = [
    { pos: [-0.02, 0.14, 0.01], rot: [0.32, 0.2, 0.42], len: 0.13, bloomColor: '#ff2e63' },
    { pos: [0.025, 0.15, -0.01], rot: [-0.28, 0.4, -0.36], len: 0.14, bloomColor: '#ff8fb8' },
    { pos: [0.0, 0.155, 0.025], rot: [0.46, -0.3, 0.12], len: 0.12, bloomColor: '#ffe066' },
    { pos: [-0.015, 0.13, -0.025], rot: [-0.4, 0.1, 0.28], len: 0.11, bloomColor: '#ff4f87' },
    { pos: [0.018, 0.125, 0.022], rot: [0.22, -0.5, -0.45], len: 0.10, bloomColor: '#ffbe55' },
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
      {/* Faceted Terracotta Pot */}
      <mesh position={[0, 0.055, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.072, 0.05, 0.11, 7]} />
        <meshStandardMaterial
          color={hovered ? '#b56846' : lensBroken ? '#b85b3f' : '#9c5638'}
          roughness={0.85}
          flatShading
        />
      </mesh>
      {/* Top Rim Collar */}
      <mesh position={[0, 0.108, 0]} castShadow>
        <cylinderGeometry args={[0.079, 0.076, 0.022, 7]} />
        <meshStandardMaterial
          color={hovered ? '#c27452' : '#a86040'}
          roughness={0.8}
          flatShading
        />
      </mesh>
      {/* Dry Soil Bed */}
      <mesh position={[0, 0.116, 0]}>
        <cylinderGeometry args={[0.068, 0.068, 0.008, 7]} />
        <meshStandardMaterial color="#3b2b1e" roughness={0.95} flatShading />
      </mesh>

      {/* Crooked Stems & Drooping Leaves / Act 3 Cheerful Blossoms */}
      {stems.map((s, idx) => (
        <group key={idx} position={s.pos} rotation={s.rot}>
          <mesh position={[0, s.len * 0.5, 0]}>
            <boxGeometry args={[0.01, s.len, 0.01]} />
            <meshStandardMaterial
              color={lensBroken ? '#3d9932' : '#5e5332'}
              roughness={0.85}
              flatShading
            />
          </mesh>
          {/* Low-Poly Leaf Blade */}
          <mesh
            position={[0.018, s.len * 0.72, 0]}
            rotation={[0.45, 0.2, lensBroken ? -0.35 : -0.95]}
          >
            <boxGeometry args={[0.044, 0.006, 0.022]} />
            <meshStandardMaterial
              color={lensBroken ? '#52c445' : idx % 2 === 0 ? '#7e6f3d' : '#8d7841'}
              roughness={0.8}
              flatShading
            />
          </mesh>
          {/* Act 3 Unnaturally Bright Cheerful Paper/Crimson Blossoms */}
          {lensBroken && (
            <mesh position={[0, s.len + 0.012, 0]}>
              <octahedronGeometry args={[0.024, 0]} />
              <meshStandardMaterial
                color={s.bloomColor}
                emissive={s.bloomColor}
                emissiveIntensity={0.22}
                roughness={0.5}
                flatShading
              />
            </mesh>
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
  position: [number, number, number];
  rotation: [number, number, number];
  lang: Language;
  lensBroken: boolean;
  isDeskIdle: boolean;
  drawerLocks: [boolean, boolean, boolean];
  openDrawers: [boolean, boolean, boolean];
  drawerContents: [TransferableItemId[], TransferableItemId[], TransferableItemId[]];
  dialDigits: Record<1 | 2, number[]>;
  passcodes: Record<1 | 2, number[]>;
  focusedLockDrawer: 1 | 2 | null;
  onToggleDrawer: (index: 0 | 1 | 2) => void;
  onFocusLock: (index: 1 | 2) => void;
  onCommitDialDigit: (drawerIdx: 1 | 2, wheelIdx: number, digit: number) => void;
  onUnlockComplete: (drawerIdx: 1 | 2) => void;
  onPickDrawerItem: (drawerIdx: 0 | 1 | 2, itemId: TransferableItemId) => void;
  onInspectPlant: () => void;
  onHoverLabel?: (label: string | null) => void;
}

const DrawerInteriorItem: React.FC<{
  itemId: TransferableItemId;
  position: [number, number, number];
  rotation?: [number, number, number];
  lang: Language;
  isDrawerOpen: boolean;
  onPick: () => void;
  onHoverLabel?: (label: string | null) => void;
}> = ({
  itemId,
  position,
  rotation = [0, 0, 0],
  lang,
  isDrawerOpen,
  onPick,
  onHoverLabel,
}) => {
  const [hovered, setHovered] = useState(false);
  const meta = TRANSFERABLE_ITEMS_CATALOG[itemId];
  const label = lang === 'zh' ? meta.titleZh : meta.titleEn;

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
      {itemId === 'prop_magnifier' ? (
        <MagnifyingGlassMesh />
      ) : itemId === 'prop_cassette' ? (
        <CassetteTapeMesh />
      ) : itemId === 'prop_photo_scrap' ? (
        <PhotoScrapMesh />
      ) : itemId === 'prop_stamp' ? (
        <OfficialStampMesh />
      ) : itemId === 'memo_requisition' ? (
        <MemoSlipMesh code="R-19" subtitle="SUPPLY REQUISITION" />
      ) : itemId === 'memo_archive_index' ? (
        <MemoSlipMesh code="84-C" subtitle="ARCHIVE PURGE CARD" />
      ) : (
        <DossierFolderMesh
          num={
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
      )}
    </group>
  );
};

export const FilingCabinetMesh: React.FC<FilingCabinetMeshProps> = ({
  position,
  rotation,
  lang,
  lensBroken,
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

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const speed = Math.min(1, delta * 8.5);

    ([0, 1, 2] as const).forEach((idx) => {
      const grp = drawerRefs.current[idx];
      if (!grp) return;

      const isUnlocked = !drawerLocks[idx];
      const desiredZ = isUnlocked && openDrawers[idx] ? 0.44 : 0;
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
  });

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
          color="#3b4d3b"
          roughness={0.68}
          metalness={0.22}
          flatShading
        />
      </mesh>

      {/* Slightly Darker Recessed Front Cavity Shadow Frame */}
      <mesh position={[0, 0.64, 0.275]}>
        <boxGeometry args={[0.45, 1.2, 0.016]} />
        <meshStandardMaterial color="#232d23" roughness={0.85} flatShading />
      </mesh>

      {/* Recessed Steel Plinth Base */}
      <mesh position={[0, 0.025, 0]} receiveShadow>
        <boxGeometry args={[0.48, 0.05, 0.54]} />
        <meshStandardMaterial
          color="#263026"
          roughness={0.75}
          metalness={0.25}
          flatShading
        />
      </mesh>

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
                <meshStandardMaterial color="#2e392e" roughness={0.7} flatShading />
              </mesh>
              {/* Low-Profile Left & Right Rails + Back Wall (100% unobstructed 85° top-down view) */}
              <mesh position={[-0.2, -0.06, 0]}>
                <boxGeometry args={[0.015, 0.1, 0.42]} />
                <meshStandardMaterial color="#344234" roughness={0.65} flatShading />
              </mesh>
              <mesh position={[0.2, -0.06, 0]}>
                <boxGeometry args={[0.015, 0.1, 0.42]} />
                <meshStandardMaterial color="#344234" roughness={0.65} flatShading />
              </mesh>
              <mesh position={[0, -0.06, -0.2]}>
                <boxGeometry args={[0.41, 0.1, 0.015]} />
                <meshStandardMaterial color="#2c372c" roughness={0.7} flatShading />
              </mesh>

              {/* Individual Clickable 3D Items Resting Inside Unlocked Drawer */}
              {!isLocked && (
                <group>
                  {drawerContents[idx].map((itemId, itemIdx) => {
                    const isProp =
                      itemId === 'prop_magnifier' ||
                      itemId === 'prop_cassette' ||
                      itemId === 'prop_photo_scrap' ||
                      itemId === 'prop_stamp';
                    const slotPos: [number, number, number] = isProp
                      ? [
                          itemId === 'prop_magnifier'
                            ? -0.09
                            : itemId === 'prop_photo_scrap'
                            ? -0.06
                            : 0.1,
                          -0.092,
                          itemId === 'prop_cassette'
                            ? 0.13
                            : itemId === 'prop_photo_scrap'
                            ? 0.02
                            : 0.09,
                        ]
                      : [
                          -0.02 + (itemIdx % 2) * 0.04,
                          -0.098 + itemIdx * 0.016,
                          -0.04 + itemIdx * 0.035,
                        ];
                    const slotRot: [number, number, number] = isProp
                      ? [0, itemId === 'prop_magnifier' ? 0.42 : -0.25, 0]
                      : [0, (itemIdx - 0.5) * 0.12, 0];

                    return (
                      <DrawerInteriorItem
                        key={itemId}
                        itemId={itemId}
                        position={slotPos}
                        rotation={slotRot}
                        lang={lang}
                        isDrawerOpen={isOpen}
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
              <mesh castShadow receiveShadow>
                <boxGeometry args={[0.44, 0.34, 0.028]} />
                <meshStandardMaterial
                  color={isHovered && isDeskIdle ? '#546b53' : '#465945'}
                  roughness={0.7}
                  metalness={0.22}
                  flatShading
                />
              </mesh>

              {/* Index Card Brass Label Slot */}
              <mesh position={[0, 0.095, 0.016]}>
                <planeGeometry args={[0.145, 0.058]} />
                <meshStandardMaterial
                  map={labelTextures[idx]}
                  roughness={0.62}
                  flatShading
                />
              </mesh>

              {/* Chunky Dark-Metal Pull Handle (Top Drawer #01-A only; #02-B/#03-C use Hasp & Padlock) */}
              {idx === 0 && (
                <group position={[0, 0.015, 0.024]}>
                  <mesh position={[0, 0, 0.012]}>
                    <boxGeometry args={[0.16, 0.022, 0.016]} />
                    <meshStandardMaterial
                      color="#1b1e1c"
                      metalness={0.6}
                      roughness={0.58}
                      flatShading
                    />
                  </mesh>
                  <mesh position={[-0.07, 0, 0.002]}>
                    <boxGeometry args={[0.02, 0.022, 0.018]} />
                    <meshStandardMaterial
                      color="#1b1e1c"
                      metalness={0.6}
                      roughness={0.58}
                      flatShading
                    />
                  </mesh>
                  <mesh position={[0.07, 0, 0.002]}>
                    <boxGeometry args={[0.02, 0.022, 0.018]} />
                    <meshStandardMaterial
                      color="#1b1e1c"
                      metalness={0.6}
                      roughness={0.58}
                      flatShading
                    />
                  </mesh>
                </group>
              )}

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
        {/* Bottom Archive Box */}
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
        <mesh position={[0.01, 0.205, 0.102]} rotation={[0, -0.14, 0]}>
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

      {/* CABINET-TOP WITHERED POTTED PLANT (Morphs into Cheerful Blooms in Act 3) */}
      <WitheredPlantMesh
        position={[0.11, 1.28, 0.1]}
        lensBroken={lensBroken}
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
  lensBroken: boolean;
  brightness: number;
  lang: Language;
  showWorldPrompt?: boolean;
  interactionEnabled?: boolean;
  onToggle: () => void;
  onHoverLabel?: (label: string | null) => void;
}

export const VintageDeskLampMesh: React.FC<VintageDeskLampMeshProps> = ({
  position,
  rotation,
  isOn,
  lensBroken,
  brightness,
  lang,
  interactionEnabled = true,
  onToggle,
  onHoverLabel,
}) => {
  const [hovered, setHovered] = useState(false);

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
      {/* Heavy Octagonal Cast-Metal Base */}
      <mesh position={[0, 0.02, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.115, 0.128, 0.04, 8]} />
        <meshStandardMaterial
          color={hovered ? '#47524a' : '#2e3530'}
          roughness={0.55}
          metalness={0.4}
          flatShading
        />
      </mesh>
      {/* Rocker Power Switch Button on Base */}
      <mesh position={[0.028, 0.044, 0.066]} castShadow>
        <boxGeometry args={[0.03, 0.016, 0.025]} />
        <meshStandardMaterial
          color={isOn ? '#c49d56' : '#635c50'}
          roughness={0.5}
          flatShading
        />
      </mesh>

      {/* Lower Articulated Arm */}
      <mesh
        position={[-0.02, 0.225, -0.034]}
        rotation={[-0.22, 0, 0.14]}
        castShadow
      >
        <boxGeometry args={[0.025, 0.405, 0.025]} />
        <meshStandardMaterial
          color="#3a403c"
          metalness={0.55}
          roughness={0.45}
          flatShading
        />
      </mesh>

      {/* Brass Elbow Joint Screw */}
      <mesh position={[-0.048, 0.415, -0.08]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.022, 0.022, 0.036, 6]} />
        <meshStandardMaterial
          color="#9e874e"
          metalness={0.7}
          roughness={0.35}
          flatShading
        />
      </mesh>

      {/* Upper Articulated Arm Reaching Forward Toward Manual & Lunchbox */}
      <mesh
        position={[0.048, 0.49, 0.1]}
        rotation={[1.15, 0, -0.14]}
        castShadow
      >
        <boxGeometry args={[0.022, 0.39, 0.022]} />
        <meshStandardMaterial
          color="#3a403c"
          metalness={0.55}
          roughness={0.45}
          flatShading
        />
      </mesh>

      {/* Faceted Metal Lamp Shade & Bulb Mouth */}
      <group position={[0.12, 0.54, 0.28]} rotation={[0.42, 0, -0.18]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.048, 0.123, 0.133, 8]} />
          <meshStandardMaterial
            color={hovered ? '#47524a' : '#2e3530'}
            roughness={0.5}
            metalness={0.35}
            flatShading
          />
        </mesh>
        {/* Warm Emissive Bulb Core */}
        <mesh position={[0, -0.045, 0]}>
          <octahedronGeometry args={[0.034, 0]} />
          <meshStandardMaterial
            color={isOn ? '#fff6db' : '#5e5a52'}
            emissive={isOn ? (lensBroken ? '#ffd485' : '#ffeaad') : '#000000'}
            emissiveIntensity={isOn ? 1.5 : 0}
            flatShading
          />
        </mesh>
        {/* Focused Warm Localized Light Pool over Manual, Lunchbox & Left Desk Corner */}
        {isOn && (
          <pointLight
            position={[0, -0.09, 0.028]}
            intensity={(lensBroken ? 2.65 : 2.4) * brightness}
            distance={2.15}
            decay={2}
            color={lensBroken ? '#ffd996' : '#ffdfa8'}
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
  const calTex = useMemo(() => createLoopingCalendarTexture(), []);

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
      {/* Twin Metal Spiral Spine Rings */}
      {[-0.036, 0, 0.036].map((rx, idx) => (
        <mesh key={idx} position={[rx, 0.122, 0.002]}>
          <boxGeometry args={[0.01, 0.014, 0.016]} />
          <meshStandardMaterial
            color="#a4aaae"
            metalness={0.75}
            roughness={0.3}
            flatShading
          />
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
      {/* Chunky 10-sided Metallic Lens Frame */}
      <mesh position={[0, 0.008, -0.045]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.055, 0.009, 6, 10]} />
        <meshStandardMaterial
          color="#9e874e"
          metalness={0.72}
          roughness={0.34}
          flatShading
        />
      </mesh>

      {/* Tinted Optical Glass Disc */}
      <mesh position={[0, 0.008, -0.045]}>
        <cylinderGeometry args={[0.05, 0.05, 0.006, 10]} />
        <meshStandardMaterial
          color="#d4ece8"
          transparent
          opacity={0.38}
          roughness={0.14}
          metalness={0.1}
          flatShading
        />
      </mesh>

      {/* Brass Ferrule Collar */}
      <mesh position={[0, 0.008, 0.018]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.01, 0.011, 0.022, 6]} />
        <meshStandardMaterial
          color="#b29858"
          metalness={0.75}
          roughness={0.3}
          flatShading
        />
      </mesh>

      {/* Faceted Dark Walnut/Bakelite Handle */}
      <mesh position={[0, 0.008, 0.082]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.011, 0.0085, 0.115, 6]} />
        <meshStandardMaterial color="#2a1f18" roughness={0.62} flatShading />
      </mesh>

      {/* Brass Butt Cap */}
      <mesh position={[0, 0.008, 0.142]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.009, 0.007, 0.008, 6]} />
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

export const CassetteTapeMesh: React.FC = () => {
  const labelTex = useMemo(() => createCassetteLabelTexture(), []);

  return (
    <group>
      {/* Main Charcoal Cassette Shell */}
      <mesh position={[0, 0.007, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.102, 0.013, 0.065]} />
        <meshStandardMaterial color="#252729" roughness={0.65} flatShading />
      </mesh>

      {/* Bottom Tape-Head Trapezoid Lip */}
      <mesh position={[0, 0.006, 0.032]} castShadow>
        <boxGeometry args={[0.072, 0.014, 0.008]} />
        <meshStandardMaterial color="#1b1d1e" roughness={0.7} flatShading />
      </mesh>

      {/* Printed Paper Label on Top Face (offset +0.0015 to avoid z-fighting) */}
      <mesh position={[0, 0.0145, -0.003]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.088, 0.044]} />
        <meshStandardMaterial map={labelTex} roughness={0.82} />
      </mesh>

      {/* Recessed Window & Twin Spool Hubs */}
      <mesh position={[0, 0.014, 0.002]}>
        <boxGeometry args={[0.056, 0.002, 0.018]} />
        <meshStandardMaterial color="#121415" roughness={0.5} flatShading />
      </mesh>
      <mesh position={[-0.018, 0.0155, 0.002]}>
        <cylinderGeometry args={[0.007, 0.007, 0.003, 6]} />
        <meshStandardMaterial color="#dfd7c8" roughness={0.6} flatShading />
      </mesh>
      <mesh position={[0.018, 0.0155, 0.002]}>
        <cylinderGeometry args={[0.007, 0.007, 0.003, 6]} />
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
      <mesh position={[0, 0.014, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.068, 0.018, 0.046]} />
        <meshStandardMaterial color="#3b291d" roughness={0.72} flatShading />
      </mesh>

      {/* Brass Collar */}
      <mesh position={[0, 0.028, 0]} castShadow>
        <cylinderGeometry args={[0.012, 0.014, 0.012, 8]} />
        <meshStandardMaterial
          color="#a88e4e"
          metalness={0.72}
          roughness={0.32}
          flatShading
        />
      </mesh>

      {/* Turned Wooden Handle Shaft & Knob */}
      <mesh position={[0, 0.056, 0]} castShadow>
        <cylinderGeometry args={[0.015, 0.01, 0.046, 8]} />
        <meshStandardMaterial color="#4a3323" roughness={0.68} flatShading />
      </mesh>
      <mesh position={[0, 0.084, 0]} castShadow>
        <octahedronGeometry args={[0.018, 1]} />
        <meshStandardMaterial color="#4a3323" roughness={0.65} flatShading />
      </mesh>
    </group>
  );
};

export const MemoSlipMesh: React.FC<{ code: string; subtitle: string }> = ({
  code,
  subtitle,
}) => {
  const slipTex = useMemo(() => createMemoSlipTexture(code, subtitle), [code, subtitle]);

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

  const initialAngle = -(digit + 0.5) * STEP_ANGLE;
  const targetAngleRef = useRef<number>(initialAngle);
  const lastClickStepRef = useRef<number>(digit);
  const draggingRef = useRef<{ active: boolean; lastX: number }>({
    active: false,
    lastX: 0,
  });

  // Sync if externally reset (e.g. game reset)
  useEffect(() => {
    if (!draggingRef.current.active) {
      targetAngleRef.current = -(digit + 0.5) * STEP_ANGLE;
      lastClickStepRef.current = digit;
    }
  }, [digit]);

  useFrame((_, delta) => {
    if (!wheelMeshRef.current) return;
    wheelMeshRef.current.rotation.y = THREE.MathUtils.lerp(
      wheelMeshRef.current.rotation.y,
      targetAngleRef.current,
      Math.min(1, delta * 22)
    );
  });

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (!isFocused || !isLocked || isUnlocking) return;
    e.stopPropagation();
    draggingRef.current = { active: true, lastX: e.clientX };
    const startX = e.clientX;
    let movedTotal = 0;
    document.body.style.cursor = 'grabbing';

    const onMove = (ev: PointerEvent) => {
      if (!draggingRef.current.active) return;
      const dx = ev.clientX - draggingRef.current.lastX;
      movedTotal += Math.abs(dx);
      draggingRef.current.lastX = ev.clientX;

      targetAngleRef.current += dx * 0.018;
      const stepNow = Math.round(-targetAngleRef.current / STEP_ANGLE - 0.5);
      if (stepNow !== lastClickStepRef.current) {
        lastClickStepRef.current = stepNow;
        soundEngine.playKeyClick();
      }
    };

    const onUp = () => {
      if (!draggingRef.current.active) return;
      draggingRef.current.active = false;
      document.body.style.cursor = hovered ? 'grab' : 'default';

      if (movedTotal < 5) {
        // Simple click advances dial by 1 digit
        const nextDigit = (digit + 1) % 10;
        targetAngleRef.current = -(nextDigit + 0.5) * STEP_ANGLE;
        lastClickStepRef.current = nextDigit;
        soundEngine.playKeyClick();
        onCommitDigit(nextDigit);
      } else {
        // Snap/detent to nearest digit
        const nearestStep = Math.round(-targetAngleRef.current / STEP_ANGLE - 0.5);
        targetAngleRef.current = -(nearestStep + 0.5) * STEP_ANGLE;
        const finalDigit = ((nearestStep % 10) + 10) % 10;
        onCommitDigit(finalDigit);
      }

      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleWheel = (e: ThreeEvent<WheelEvent>) => {
    if (!isFocused || !isLocked || isUnlocking) return;
    e.stopPropagation();
    const delta = e.deltaY > 0 ? 1 : -1;
    const nextDigit = (digit + delta + 10) % 10;
    targetAngleRef.current = -(nextDigit + 0.5) * STEP_ANGLE;
    lastClickStepRef.current = nextDigit;
    soundEngine.playKeyClick();
    onCommitDigit(nextDigit);
  };

  return (
    <group position={[0, yPos, 0.004]}>
      {/* Horizontal 10-sided Numbered Drum */}
      <mesh
        ref={wheelMeshRef}
        rotation={[0, initialAngle, 0]}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          if (!isFocused || !isLocked || isUnlocking) return;
          e.stopPropagation();
          setHovered(true);
          if (!draggingRef.current.active) {
            document.body.style.cursor = 'grab';
          }
        }}
        onPointerOut={(e: ThreeEvent<PointerEvent>) => {
          if (!isFocused || !isLocked || isUnlocking) return;
          e.stopPropagation();
          setHovered(false);
          if (!draggingRef.current.active) {
            document.body.style.cursor = 'default';
          }
        }}
        onPointerDown={handlePointerDown}
        onWheel={handleWheel}
      >
        <cylinderGeometry args={[0.022, 0.022, 0.015, 10, 1, true]} />
        <meshStandardMaterial
          map={wheelTex}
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
    if (!isUnlocking) return;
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

      {/* Compact Hanging 4-Wheel Brass/Steel Padlock (~48% scale, shackle through staple) */}
      <group ref={lockGroupRef} position={[0, -0.04, 0.012]} scale={0.48}>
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
        <mesh position={[0, 0, -0.002]}>
          <boxGeometry args={[0.064, 0.102, 0.032]} />
          <meshStandardMaterial
            map={bodyTex}
            color={hovered && !isFocused ? '#d4d0c4' : '#ffffff'}
            metalness={0.7}
            roughness={0.64}
            flatShading
          />
        </mesh>
        {/* Subtle Beveled Front Faceplate */}
        <mesh position={[0, 0, 0.014]}>
          <boxGeometry args={[0.058, 0.096, 0.004]} />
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
        <mesh position={[0, -0.006, 0]}>
          <cylinderGeometry args={[0.0044, 0.0044, 0.036, 6]} />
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
      <mesh position={[0, 0, -0.002]}>
        <boxGeometry args={[0.064, 0.102, 0.032]} />
        <meshStandardMaterial
          map={bodyTex}
          metalness={0.7}
          roughness={0.64}
          flatShading
        />
      </mesh>
      <mesh position={[0, 0, 0.014]}>
        <boxGeometry args={[0.058, 0.096, 0.004]} />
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
