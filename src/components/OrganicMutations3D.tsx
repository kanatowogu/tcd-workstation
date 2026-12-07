import { useEffect, useMemo, useRef } from 'react';
import type { ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { ActStage } from '../types';

type Route = 'neutral' | 'A' | 'B';
type Position = [number, number, number];
interface StageProps {
  actStage: ActStage;
  route: Route;
}

const TAU = Math.PI * 2;
const DESK = 0.76;
const MUG: Position = [0.96, 0.772, 0.48];
const IVORY = '#f5e6d3';
const PEACH = '#f2a29b';
const CRIMSON = '#8c1d35';
const noRaycast = () => {};

// Cabinet-local anchors follow the 0.08 rad yaw of the cabinet in DeskScene.
function cabinet(x: number, y: number, z: number): Position {
  return [
    -1.15 + x * Math.cos(0.08) + z * Math.sin(0.08),
    y,
    -0.06 - x * Math.sin(0.08) + z * Math.cos(0.08),
  ];
}

function useCanvasTexture(size: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const context = canvas.getContext('2d');
    if (context) paint(context);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.minFilter = map.magFilter = THREE.NearestFilter;
    map.generateMipmaps = false;
    return map;
  }, [size, paint]);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

function paintGrain(ctx: CanvasRenderingContext2D, size: number, stripes = false) {
  for (let i = 0; i < size * 7; i++) {
    const x = (i * 37 + i * i * 7) % size;
    const y = (i * 53 + Math.floor(i / size) * 13) % size;
    ctx.fillStyle = i % 3 ? 'rgba(49,15,22,.10)' : 'rgba(255,250,227,.16)';
    ctx.fillRect(x, y, stripes ? 4 + i % 15 : 1 + i % 3, 1);
  }
}

function paintVeins(ctx: CanvasRenderingContext2D, ink: string, rootX: number, rootY: number) {
  ctx.strokeStyle = ink;
  for (let i = 0; i < 9; i++) {
    const x = 7 + i * 14;
    const y = 9 + (i * 27) % 34;
    ctx.lineWidth = i % 3 === 0 ? 1.8 : 1;
    ctx.beginPath();
    ctx.moveTo(rootX, rootY);
    ctx.bezierCurveTo(rootX + (x - rootX) * 0.3, rootY - 33, x + 9, y + 29, x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + (rootX - x) * 0.3, y + (rootY - y) * 0.42);
    ctx.quadraticCurveTo(x + 11, y + 37, x + (i % 2 ? 17 : -15), y + 19);
    ctx.stroke();
  }
}

function paintFlesh(ctx: CanvasRenderingContext2D) {
  const tone = ctx.createRadialGradient(52, 48, 3, 67, 62, 88);
  tone.addColorStop(0, '#b84056');
  tone.addColorStop(0.48, '#741933');
  tone.addColorStop(1, '#310e2b');
  ctx.fillStyle = tone;
  ctx.fillRect(0, 0, 128, 128);
  paintGrain(ctx, 128);
  paintVeins(ctx, '#4a102d', 51, 125);
  paintVeins(ctx, '#ce67707a', 54, 127);
}

function paintPetal(ctx: CanvasRenderingContext2D) {
  const tone = ctx.createLinearGradient(0, 0, 0, 128);
  tone.addColorStop(0, PEACH);
  tone.addColorStop(0.45, IVORY);
  tone.addColorStop(0.79, '#db858b');
  tone.addColorStop(1, CRIMSON);
  ctx.fillStyle = tone;
  ctx.fillRect(0, 0, 128, 128);
  paintGrain(ctx, 128);
  paintVeins(ctx, '#8c1d355c', 61, 128);
}

function paintButterfly(ctx: CanvasRenderingContext2D) {
  const tone = ctx.createLinearGradient(0, 119, 123, 12);
  tone.addColorStop(0, '#9b3959');
  tone.addColorStop(0.27, '#f5cece');
  tone.addColorStop(0.5, '#fff0c5');
  tone.addColorStop(0.72, '#eabeb9');
  tone.addColorStop(1, '#af6c8b');
  ctx.fillStyle = tone;
  ctx.fillRect(0, 0, 128, 128);
  paintGrain(ctx, 128);
  paintVeins(ctx, '#8c1d35a3', 4, 71);
  ctx.fillStyle = '#7b294b';
  ctx.beginPath();
  ctx.ellipse(93, 40, 11, 15, -0.48, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#eccaaf';
  ctx.beginPath();
  ctx.ellipse(94, 38, 5, 8, -0.48, 0, TAU);
  ctx.fill();
}

function paintFlyWing(ctx: CanvasRenderingContext2D) {
  const sheen = ctx.createRadialGradient(31, 31, 2, 31, 31, 31);
  sheen.addColorStop(0, '#dee8d286');
  sheen.addColorStop(0.68, '#b1c7bb55');
  sheen.addColorStop(1, '#b1c7bb00');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, 64, 64);
}

function paintChitin(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#ba9185';
  ctx.fillRect(0, 0, 64, 64);
  paintGrain(ctx, 64);
  ctx.fillStyle = '#50353c';
  ctx.fillRect(31, 0, 2, 64);
  ctx.fillStyle = '#dab098';
  ctx.fillRect(33, 0, 1, 64);
}

function paintStain(ctx: CanvasRenderingContext2D) {
  const edge = ctx.createRadialGradient(31, 31, 4, 31, 31, 31);
  edge.addColorStop(0, '#221c17e8');
  edge.addColorStop(0.68, '#2e211eaa');
  edge.addColorStop(1, '#21191400');
  ctx.fillStyle = edge;
  ctx.beginPath();
  for (let i = 0; i < 28; i++) {
    const a = i * TAU / 28;
    const r = 26 + 3 * Math.sin(a * 5) + 2 * Math.cos(a * 7);
    ctx.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
}

interface InstancesProps {
  count: number;
  pose: (object: THREE.Object3D, index: number, time: number) => void;
  children: ReactNode;
}

function Instances({ count, pose, children }: InstancesProps) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const scratch = useMemo(() => new THREE.Object3D(), []);
  const args = useMemo<[undefined, undefined, number]>(() => [undefined, undefined, count], [count]);
  useFrame(({ clock }) => {
    const mesh = ref.current;
    if (!mesh) return;
    const time = clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      scratch.rotation.set(0, 0, 0);
      pose(scratch, i, time);
      scratch.updateMatrix();
      mesh.setMatrixAt(i, scratch.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh
      ref={ref} args={args} instanceMatrix-usage={THREE.DynamicDrawUsage}
      frustumCulled={false} castShadow={false} raycast={noRaycast}
    >
      {children}
    </instancedMesh>
  );
}

interface Patrol {
  center: Position;
  width: number;
  depth: number;
}

const INTRUSION_PATROLS: Patrol[] = [
  { center: cabinet(-0.11, 1.281, 0.224), width: 0.11, depth: 0.036 },
  { center: [-0.55, DESK, -0.506], width: 0.23, depth: 0.017 },
  { center: [0.63, DESK, -0.516], width: 0.28, depth: 0.017 },
];
const ROT_PATROLS: Patrol[] = [
  ...INTRUSION_PATROLS,
  { center: cabinet(0.16, 1.281, 0.03), width: 0.052, depth: 0.21 },
  { center: cabinet(-0.18, 1.281, -0.043), width: 0.043, depth: 0.19 },
  { center: [1.076, DESK, 0.14], width: 0.026, depth: 0.40 },
  { center: [0.35, DESK, 0.628], width: 0.49, depth: 0.011 },
  { center: [-0.79, DESK, 0.37], width: 0.027, depth: 0.22 },
];

function Crawlers({ intrusion = false }: { intrusion?: boolean }) {
  const patrols = intrusion ? INTRUSION_PATROLS : ROT_PATROLS;
  const shellMap = useCanvasTexture(64, paintChitin);
  const size = intrusion ? 0.63 : 1;

  function place(object: THREE.Object3D, index: number, time: number, x: number, y: number, z: number) {
    const { center, width, depth } = patrols[index];
    const phase = time * (0.54 + index * 0.047) + index * 2.38 + 0.13 * Math.sin(time * 3 + index);
    // One Stage 2 circuit follows the left desk edge into the blotter.
    if (intrusion && index === 1) {
      const distance = (1 + Math.sin(phase)) * 0.5;
      const walkX = -0.75 + distance * (0.25 + 0.036 * Math.cos(phase));
      const walkZ = -0.516 + 0.62 * distance * distance;
      const heading = (Math.cos(phase) > 0 ? 0.28 : Math.PI + 0.28);
      const visible = 1 - THREE.MathUtils.smoothstep(walkX, -0.533, -0.511) *
        THREE.MathUtils.smoothstep(walkZ, -0.025, 0.02);
      object.rotation.y = heading;
      object.position.set(walkX + size * (x * Math.cos(heading) + z * Math.sin(heading)),
        center[1] + y * size, walkZ + size * (z * Math.cos(heading) - x * Math.sin(heading)));
      return size * visible;
    }
    const heading = Math.atan2(-width * Math.sin(phase), depth * Math.cos(phase));
    object.rotation.y = heading;
    object.position.set(
      center[0] + width * Math.cos(phase) + size * (x * Math.cos(heading) + z * Math.sin(heading)),
      center[1] + y * size,
      center[2] + depth * Math.sin(phase) + size * (z * Math.cos(heading) - x * Math.sin(heading)),
    );
    return size;
  }

  return (
    <>
      <Instances count={patrols.length * 2} pose={(object, instance, t) => {
        const head = instance % 2 === 1;
        const scale = place(object, Math.floor(instance / 2), t, 0, head ? 0.004 : 0.006, head ? 0.009 : -0.002);
        object.scale.set(head ? 0.0042 : 0.008, head ? 0.0036 : 0.0055, head ? 0.005 : 0.013)
          .multiplyScalar(scale);
      }}>
        <sphereGeometry args={[1, 7, 4]} />
        <meshStandardMaterial map={shellMap} color={intrusion ? '#302c29' : '#503436'} roughness={0.29}
          metalness={0.21} flatShading={intrusion} />
      </Instances>
      <Instances count={patrols.length * 8} pose={(object, instance, t) => {
        const index = Math.floor(instance / 8);
        const limb = instance % 8;
        const side = limb % 2 ? -1 : 1;
        const row = Math.floor(limb / 2);
        const antenna = row === 3;
        const scale = place(object, index, t, side * (antenna ? 0.004 : 0.008), antenna ? 0.006 : 0.002,
          antenna ? 0.017 : 0.006 - row * 0.006);
        object.rotateY(side * (antenna ? 0.49 : 1.12) + 0.33 * Math.sin(t * 25 + index + limb * 2));
        object.scale.set(antenna ? 0.00046 : 0.0008, 0.00067, antenna ? 0.008 : 0.006).multiplyScalar(scale);
      }}>
        <sphereGeometry args={[1, 5, 3]} />
        <meshStandardMaterial color="#241518" roughness={0.36} flatShading={intrusion} />
      </Instances>
    </>
  );
}

const MAGGOT_ANCHORS: Position[] = [
  cabinet(-0.18, 0.423, 0.304), cabinet(0.14, 0.453, 0.313),
  cabinet(-0.19, 0.853, 0.308), cabinet(0.16, 0.818, 0.305),
  // Prominent pale-ivory maggots crawling on the dark desk blotter (strongest seated contrast)
  [-0.24, DESK + 0.008, 0.45], [-0.02, DESK + 0.008, 0.36],
  [0.26, DESK + 0.008, 0.49], [0.44, DESK + 0.008, 0.33],
  [-0.755, 0.864, 0.081], [-0.616, 0.854, 0.041],
  [0.917, 0.768, 0.549], [0.998, 0.768, 0.548],
];
const RIM_ANCHORS: Position[] = [[0, 0.094, 0], [0, 0.094, 0]];
const SEGMENT_COUNT = 6;

function Maggots({ rim = false }: { rim?: boolean }) {
  const anchors = rim ? RIM_ANCHORS : MAGGOT_ANCHORS;
  return (
    <Instances count={anchors.length * SEGMENT_COUNT} pose={(object, instance, time) => {
      const index = Math.floor(instance / SEGMENT_COUNT);
      const segment = instance % SEGMENT_COUNT;
      const [x, y, z] = anchors[index];
      const size = rim ? 0.62 : 1.28 + index % 4 * 0.16;
      const wave = time * (6.3 + index * 0.18) - segment * 0.68 + index * 1.7;
      const crawl = time * (0.6 + index * 0.023) + index * 2.2;
      const spacing = 0.0039 * size * (1 + 0.2 * Math.sin(wave));
      const offset = (segment - 2.5) * spacing;
      const lift = Math.sin(segment * Math.PI / 5) * (0.5 + 0.5 * Math.sin(wave)) * 0.0043 * size;
      const width = (0.72 + 0.28 * Math.sin((segment + 1) * Math.PI / 7)) * size;
      if (rim) {
        const angle = 0.85 + index * 2.8 + Math.sin(crawl) * 0.36 + offset / 0.041;
        object.position.set(Math.cos(angle) * 0.041, y + lift, Math.sin(angle) * 0.041);
        object.rotation.y = -angle;
      } else {
        const wall = index < 4;
        object.position.set(x + Math.sin(crawl) * (wall ? 0.05 : 0.024) + offset,
          y + (wall ? 0 : lift), z + (wall ? lift : 0.007 * Math.sin(crawl + segment * 0.22)));
      }
      object.scale.set(0.0034 * width, 0.0024 * width, 0.0027 * width);
    }}>
      <sphereGeometry args={[1, 6, 4]} />
      <meshStandardMaterial color="#e6d9b7" roughness={0.37} flatShading={false} />
    </Instances>
  );
}

function FlyingInsects({ butterflies = false, deskLampOn }: { butterflies?: boolean; deskLampOn: boolean }) {
  const count = butterflies ? 9 : 7;
  const wingMap = useCanvasTexture(butterflies ? 128 : 64, butterflies ? paintButterfly : paintFlyWing);
  const wingGeometry = useMemo(() => {
    if (!butterflies) {
      const plane = new THREE.PlaneGeometry(1, 1);
      plane.rotateX(-Math.PI / 2);
      return plane.translate(0.5, 0, 0);
    }
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(0.18, 0.36);
    shape.lineTo(0.79, 0.59);
    shape.lineTo(1, 0.28);
    shape.lineTo(0.91, -0.04);
    shape.lineTo(0.69, -0.09);
    shape.lineTo(0.78, -0.32);
    shape.lineTo(0.50, -0.49);
    shape.lineTo(0.25, -0.33);
    shape.closePath();
    const geometry = new THREE.ShapeGeometry(shape);
    const uv = geometry.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setY(i, (uv.getY(i) + 0.49) / 1.08);
    geometry.rotateX(Math.PI / 2);
    return geometry;
  }, [butterflies]);
  useEffect(() => () => wingGeometry.dispose(), [wingGeometry]);

  function orbit(object: THREE.Object3D, i: number, t: number) {
    const overhead = i < 4;
    const phase = t * (butterflies ? 0.46 + i * 0.05 : 3.05 + i * 0.23) + i * 2.4;
    const jitter = butterflies ? 0.026 : 0.042;
    const x = butterflies ? (deskLampOn ? -0.45 : -0.16) + i * 0.1 : overhead ? 0.1 : MUG[0];
    const y = butterflies ? 1.18 + i * 0.087 : overhead ? 2.51 - i * 0.063 : 0.99;
    const z = butterflies ? -0.27 + i * 0.074 : overhead ? 0.28 : MUG[2];
    object.position.set(
      x + Math.sin(phase) * (butterflies ? 0.23 : overhead ? 0.22 : 0.116) + jitter * Math.sin(phase * 3.19),
      y + Math.sin(phase + i * 0.7) * (butterflies ? 0.09 : 0.048) + jitter * 0.3 * Math.sin(t * 9 + i),
      z + Math.sin(2 * phase) * (butterflies ? 0.14 : 0.087) + jitter * Math.cos(phase * 2.73),
    );
    object.rotation.set(0.13 * Math.sin(phase), Math.atan2(Math.cos(phase), 0.8 * Math.cos(2 * phase)), 0);
  }

  return (
    <>
      <Instances count={count} pose={(object, index, t) => {
        orbit(object, index, t);
        const scale = butterflies ? 0.005 : 0.003;
        object.scale.set(scale * 0.42, scale * 0.48, scale);
      }}>
        <sphereGeometry args={[1, 6, 4]} />
        <meshStandardMaterial color={butterflies ? '#6c373e' : '#211b1a'} roughness={0.36} flatShading={false} />
      </Instances>
      <Instances count={count * 2} pose={(object, instance, t) => {
        const index = Math.floor(instance / 2);
        const left = instance % 2 === 1;
        orbit(object, index, t);
        const flap = Math.sin(t * (butterflies ? 11 + index * 0.65 : 88 + index * 2) + index * 1.6);
        const angle = butterflies ? 0.33 + 0.89 * flap : 0.27 + 0.42 * flap;
        object.rotateZ(left ? Math.PI - angle : angle);
        const span = butterflies ? 0.028 + index % 3 * 0.007 : 0.017;
        object.scale.set(span, span, span * (butterflies ? 1 : 0.53));
      }}>
        <primitive object={wingGeometry} attach="geometry" />
        {butterflies ? (
          <meshPhysicalMaterial map={wingMap} side={THREE.DoubleSide} roughness={0.36}
            iridescence={0.68} iridescenceIOR={1.36} flatShading={false}
            emissive="#d98c61" emissiveIntensity={deskLampOn ? 0.13 : 0.06} />
        ) : (
          <meshStandardMaterial map={wingMap} side={THREE.DoubleSide} roughness={0.41}
            transparent depthWrite={false} flatShading={false} />
        )}
      </Instances>
    </>
  );
}

function WetStains({ plinth }: { plinth: boolean }) {
  const map = useCanvasTexture(64, paintStain);
  const stains: { position: Position; size: [number, number]; angle: number }[] = plinth ? [
    { position: cabinet(-0.17, 0.001, 0.302), size: [0.16, 0.084], angle: -0.14 },
    { position: cabinet(0.06, 0.0012, 0.314), size: [0.087, 0.068], angle: 0.39 },
  ] : [
    { position: [1.005, DESK + 0.0014, 0.533], size: [0.113, 0.057], angle: -0.52 },
  ];
  return (
    <>
      {stains.map(({ position, size, angle }, index) => (
        <group key={index} position={position} rotation={[0, angle, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast} receiveShadow>
            <planeGeometry args={size} />
            <meshStandardMaterial map={map} color={plinth ? '#a99686' : '#8c2535'} roughness={0.32}
              opacity={plinth ? 0.43 : 0.79} transparent depthWrite={false} />
          </mesh>
        </group>
      ))}
    </>
  );
}

const TISSUE_CLUSTERS: { position: Position; scale: Position; yaw: number }[] = [
  // Partition pressed-glass organic masses (visible behind & through frosted glass)
  { position: [-0.47, 1.44, -0.82], scale: [0.34, 0.30, 0.15], yaw: 0 },
  { position: [0.64, 1.32, -0.83], scale: [0.38, 0.24, 0.15], yaw: 0 },
  // Cabinet left/front seam & plinth bulge (>=2x larger, unmistakable in seated frame)
  { position: cabinet(0.10, 0.14, 0.30), scale: [0.34, 0.24, 0.22], yaw: 0.08 },
  // Left & right desk corner creeping flesh clusters
  { position: [-0.76, DESK + 0.045, 0.42], scale: [0.22, 0.14, 0.18], yaw: 0.32 },
  { position: [0.98, DESK + 0.045, 0.52], scale: [0.24, 0.16, 0.20], yaw: -0.37 },
];
const LOBES: { position: Position; scale: Position; tilt: number }[] = [
  { position: [-0.29, 0.08, 0.08], scale: [0.52, 0.57, 0.48], tilt: -0.26 },
  { position: [0.22, 0, 0.11], scale: [0.61, 0.42, 0.48], tilt: 0.49 },
  { position: [0.03, 0.24, -0.06], scale: [0.43, 0.67, 0.50], tilt: -0.46 },
  { position: [-0.13, -0.20, 0.25], scale: [0.60, 0.33, 0.34], tilt: 0.08 },
  { position: [0.43, -0.13, -0.08], scale: [0.37, 0.42, 0.40], tilt: 0.67 },
];

function TissueClusters() {
  const map = useCanvasTexture(128, paintFlesh);
  const groups = useRef<(THREE.Group | null)[]>([]);
  useFrame(({ clock }) => {
    for (let i = 0; i < TISSUE_CLUSTERS.length; i++) {
      const group = groups.current[i];
      if (!group) continue;
      const [x, y, z] = TISSUE_CLUSTERS[i].scale;
      const pulse = Math.sin(clock.elapsedTime * TAU * (0.60 + i * 0.16) + i * 2.31);
      group.scale.set(x * (1 + pulse * 0.035), y * (1 + pulse * 0.075), z * (1 + pulse * 0.11));
    }
  });
  return (
    <>
      {TISSUE_CLUSTERS.map(({ position, scale, yaw }, index) => (
        <group key={index} ref={node => { groups.current[index] = node; }}
          position={position} scale={scale} rotation={[0, yaw, 0]}>
          {LOBES.map((lobe, i) => (
            <mesh key={i} position={lobe.position} scale={lobe.scale} rotation={[i * 0.29, i * 1.7, lobe.tilt]}>
              <sphereGeometry args={[1, 8, 5]} />
              <meshStandardMaterial map={map} roughness={0.32} flatShading={false} />
            </mesh>
          ))}
        </group>
      ))}
    </>
  );
}

function usePetalGeometry() {
  const geometry = useMemo(() => {
    const petal = new THREE.SphereGeometry(1, 6, 4);
    petal.rotateX(Math.PI / 2);
    const positions = petal.getAttribute('position');
    const uv = petal.getAttribute('uv');
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i);
      const y = positions.getY(i);
      const along = (positions.getZ(i) + 1) * 0.5;
      positions.setXYZ(i, x * (0.21 + 0.11 * along), y * 0.09 + along * (0.65 - 0.72 * along), along);
      uv.setXY(i, x * 0.48 + 0.5, along);
    }
    petal.computeVertexNormals();
    return petal;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return geometry;
}

interface FlowerProps {
  position: Position;
  size: number;
  index: number;
  lean: number;
  map: THREE.Texture;
  petalGeometry: THREE.BufferGeometry;
  mug?: boolean;
}

function Flower({ position, size, index, lean, map, petalGeometry, mug = false }: FlowerProps) {
  const stem = useRef<THREE.Group>(null);
  const petals = useRef<(THREE.Mesh | null)[]>([]);
  const pistils = useRef<THREE.Group>(null);
  const stamen = useRef<THREE.MeshStandardMaterial>(null);
  const openedAt = useRef<number | null>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    openedAt.current ??= t;
    const phase = t * 2.7 + index * 1.91;
    const pulse = Math.sin(phase);
    if (stem.current) {
      stem.current.rotation.x = 0.09 * Math.sin(phase * 0.73);
      stem.current.rotation.z = lean + 0.14 * pulse;
    }
    if (pistils.current) {
      pistils.current.rotation.z = 0.28 * Math.sin(phase + 0.9);
      pistils.current.rotation.x = 0.17 * Math.cos(phase * 0.87);
      pistils.current.scale.y = 1 + 0.09 * pulse;
    }
    if (stamen.current) stamen.current.emissiveIntensity = mug ? 0.42 + 0.16 * pulse : 0.08 + 0.04 * pulse;
    for (let i = 0; i < petals.current.length; i++) {
      const petal = petals.current[i];
      if (!petal) continue;
      const open = mug ? THREE.MathUtils.smoothstep(t - openedAt.current, i * 0.16, 3 + i * 0.16) : 1;
      petal.rotation.x = -1.06 + 0.92 * open + 0.17 * Math.sin(phase + i * 0.93);
      petal.scale.set(0.83 + i % 2 * 0.12, 1 + 0.07 * pulse, 0.97 + i % 2 * 0.13);
    }
  });

  return (
    <group position={position} scale={size}>
      <group ref={stem} rotation={[0, index * 0.69, lean]}>
        {!mug && (
          <mesh position={[0, 0.26, 0]}>
            <cylinderGeometry args={[0.12, 0.18, 0.58, 6]} />
            <meshStandardMaterial color="#79364a" map={map} roughness={0.39} flatShading={false} />
          </mesh>
        )}
        <group position={[0, mug ? 0.21 : 0.58, 0]}>
          <mesh scale={mug ? [0.55, 0.29, 0.55] : [0.31, 0.19, 0.31]}>
            <sphereGeometry args={[1, 8, 4]} />
            <meshStandardMaterial color={mug ? '#bf6374' : CRIMSON} roughness={0.31} flatShading={false} />
          </mesh>
          {Array.from({ length: 6 }, (_, i) => (
            <group key={i} rotation={[0, i * TAU / 6, 0]}>
              <mesh ref={node => { petals.current[i] = node; }} geometry={petalGeometry} position={[0, 0.06, 0.11]}
                rotation={[-1.06, 0, 0]} raycast={noRaycast}>
                <meshStandardMaterial map={map} color={i % 2 ? IVORY : PEACH} roughness={0.33} flatShading={false} />
              </mesh>
            </group>
          ))}
          <group ref={pistils} position={[0, 0.14, 0]}>
            <mesh position={[0, 0.08, 0]}>
              <cylinderGeometry args={[0.056, 0.084, 0.25, 5]} />
              <meshStandardMaterial color={CRIMSON} roughness={0.31} flatShading={false} />
            </mesh>
            {[0, 1, 2].map(i => (
              <mesh key={i} position={[Math.cos(i * TAU / 3) * 0.061, 0.23, Math.sin(i * TAU / 3) * 0.061]}
                scale={[0.058, 0.085 + i * 0.013, 0.057]}>
                <sphereGeometry args={[1, 5, 3]} />
                <meshStandardMaterial ref={i === 0 ? stamen : undefined}
                  color={mug ? '#ffc16e' : '#e99b89'} emissive={mug ? '#ffab3e' : '#602034'}
                  emissiveIntensity={mug ? 0.42 : 0.08} roughness={0.29} flatShading={false} />
              </mesh>
            ))}
          </group>
        </group>
      </group>
    </group>
  );
}

const FLOWERS: { position: Position; size: number; lean: number }[] = [
  // Hero clusters framing CRT bezel top & living desk lamp arm + desk/cabinet seams (~1.6x scale)
  { position: [-0.44, 1.54, -0.15], size: 0.145, lean: 0.32 },
  { position: [0.46, 1.53, -0.15], size: 0.14, lean: -0.34 },
  { position: [-0.72, 1.18, -0.26], size: 0.135, lean: 0.42 },
  { position: [-0.76, DESK, 0.55], size: 0.145, lean: 0.28 },
  { position: [1.02, DESK, 0.56], size: 0.16, lean: -0.25 },
  { position: cabinet(-0.20, 0.84, 0.305), size: 0.145, lean: -0.42 },
  { position: cabinet(-0.20, 1.28, 0.22), size: 0.165, lean: 0.35 },
  { position: [-0.29, 1.26, -0.76], size: 0.14, lean: 0.52 },
];
const VINES: { position: Position; scale: Position; lean: number }[] = [
  { position: cabinet(-0.244, 0.51, 0.291), scale: [0.081, 0.39, 0.062], lean: -0.07 },
  { position: [-0.784, DESK + 0.015, 0.574], scale: [0.15, 0.055, 0.10], lean: 0.68 },
  { position: [1.047, DESK + 0.014, 0.566], scale: [0.13, 0.071, 0.15], lean: -0.39 },
];

function BloomGrowth() {
  const map = useCanvasTexture(128, paintPetal);
  const petalGeometry = usePetalGeometry();
  const vines = useRef<(THREE.Group | null)[]>([]);
  useFrame(({ clock }) => {
    for (let i = 0; i < VINES.length; i++) {
      const group = vines.current[i];
      if (!group) continue;
      const [x, y, z] = VINES[i].scale;
      const pulse = Math.sin(clock.elapsedTime * TAU * (0.35 + i * 0.08) + i * 1.73);
      group.scale.set(x * (1 + 0.045 * pulse), y * (1 + 0.004 * pulse), z * (1 + 0.06 * pulse));
    }
  });
  return (
    <>
      {FLOWERS.map(({ position, size, lean }, index) => (
        <Flower key={`flower-${index}`} index={index} position={position} size={size} lean={lean}
          map={map} petalGeometry={petalGeometry} />
      ))}
      {VINES.map(({ position, scale, lean }, index) => (
        <group key={`vine-${index}`} position={position} scale={scale} rotation={[0, 0, lean]}
          ref={node => { vines.current[index] = node; }}>
          <mesh rotation={[0, 0, -0.18]} scale={[0.22, 0.95, 0.22]}>
            <sphereGeometry args={[1, 7, 4]} />
            <meshStandardMaterial map={map} color="#805149" roughness={0.41} flatShading={false} />
          </mesh>
          {[0, 1, 2, 3, 4, 5].map(i => (
            <group key={i} position={[0.26 * Math.sin(i * 2.42), i * 0.26 - 0.64, 0.15]}>
              <mesh rotation={[i * 0.81, 0, Math.sin(i * 2) * 0.83]}
                scale={[0.29 + i % 2 * 0.16, 0.31, 0.32]}>
                <sphereGeometry args={[1, 6, 4]} />
                <meshStandardMaterial map={map} color={i % 2 ? '#8c7456' : '#b85870'} roughness={0.39} flatShading={false} />
              </mesh>
              {i % 2 === 0 && (
                <mesh geometry={petalGeometry} position={[0, 0.14, 0.25]}
                  rotation={[0.36, i * 0.6, -0.2]} scale={[0.71, 0.31, 0.52]}>
                  <meshStandardMaterial map={map} color={IVORY} roughness={0.34} flatShading={false} />
                </mesh>
              )}
            </group>
          ))}
        </group>
      ))}
    </>
  );
}

export function OrganicMutations3D({ actStage, route, deskLampOn }: StageProps & { deskLampOn: boolean }) {
  if (actStage === 1) return null;
  if (actStage === 2) return <><Crawlers intrusion /><WetStains plinth /></>;
  if (route === 'A') {
    return (
      <>
        <Maggots />
        <Crawlers />
        <FlyingInsects deskLampOn={deskLampOn} />
        <TissueClusters />
        <WetStains plinth={false} />
      </>
    );
  }
  if (route === 'B') return <><BloomGrowth /><FlyingInsects butterflies deskLampOn={deskLampOn} /></>;
  return null;
}

type TinFinish = 'clean' | 'scuffed' | 'rusted' | 'pearl';

function paintTinLabel(ctx: CanvasRenderingContext2D, finish: TinFinish, heavyScuff: boolean) {
  const palette = {
    clean: ['#66b8a9', '#fff6dd', '#2e847b'],
    scuffed: ['#6d9c8c', '#e5e1c7', '#417369'],
    rusted: ['#60493e', '#aa9e85', '#563628'],
    pearl: ['#f1b5bb', '#fff4e2', '#a8dbcc'],
  }[finish];
  const tone = ctx.createLinearGradient(0, 0, 128, 128);
  tone.addColorStop(0, palette[0]);
  tone.addColorStop(0.48, palette[1]);
  tone.addColorStop(1, palette[2]);
  ctx.fillStyle = tone;
  ctx.fillRect(0, 0, 128, 128);
  paintGrain(ctx, 128, true);
  ctx.strokeStyle = finish === 'pearl' ? '#c7778a' : '#e9ecc9';
  ctx.lineWidth = 2;
  ctx.strokeRect(5, 7, 118, 114);
  ctx.lineWidth = 1;
  ctx.strokeRect(9, 12, 110, 104);

  if (finish === 'pearl') {
    paintVeins(ctx, '#aa4b7166', 59, 126);
  } else if (finish === 'rusted') {
    for (let i = 0; i < 32; i++) {
      const x = i * 43 % 128;
      const y = i * 31 % 128;
      const rust = ctx.createRadialGradient(x, y, 1, x, y, 5 + i % 14);
      rust.addColorStop(0, i % 2 ? '#893b25d8' : '#3e2622bb');
      rust.addColorStop(1, '#70332200');
      ctx.fillStyle = rust;
      ctx.fillRect(x - 20, y - 20, 40, 40);
    }
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = finish === 'pearl' ? '#4f1b38' : '#0b2928';
  ctx.font = '900 italic 21px sans-serif';
  if (finish === 'clean') {
    ctx.fillText('SEA BREEZE', 64, 60, 107);
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('MINTS', 64, 82);
    ctx.font = 'bold 8px monospace';
    ctx.fillText('EXTRA COOL', 64, 105);
  } else if (finish === 'scuffed') {
    ctx.fillText('SEA BR-ZE', 64, 60, 105);
    ctx.font = 'bold 17px monospace';
    ctx.fillText('80-11', 64, 83);
    ctx.font = '8px monospace';
    ctx.fillText('INGREDIENTS', 64, 104);
    ctx.fillStyle = heavyScuff ? '#33504680' : '#33504652';
    ctx.fillRect(37, 99, 58, 5);
    ctx.fillStyle = '#e8dfbd91';
    for (let i = 0; i < (heavyScuff ? 31 : 16); i++) {
      ctx.fillRect(i * 31 % 113 + 3, i * 67 % 113 + 5, 2 + i % 14, 1);
    }
  } else if (finish === 'rusted') {
    ctx.fillStyle = '#251b1a';
    ctx.fillRect(15, 34, 98, 9);
    ctx.fillRect(27, 86, 76, 7);
    ctx.font = 'bold 22px monospace';
    ctx.fillText('MG/██', 64, 73);
    ctx.fillRect(70, 56, 26, 18);
  } else {
    ctx.fillText('SWEET', 64, 46);
    ctx.fillText('BREEZE', 64, 69);
    ctx.font = 'bold 13px monospace';
    ctx.fillText('STAY', 64, 94);
  }
}

const PELLETS: Position[] = [
  [-0.029, 0.012, 0.004], [-0.016, 0.011, 0.019], [-0.002, 0.012, 0.013],
  [0.013, 0.011, 0.021], [0.028, 0.013, 0.013], [0.021, 0.010, -0.004],
  [-0.013, 0.010, -0.005], [0.006, 0.011, -0.009],
];

/** Tin in prop-local space, resting on y = 0. */
export function MintTinMesh({ actStage, route, mintUseCount }: StageProps & { mintUseCount: number }) {
  const opened = actStage >= 3 && mintUseCount >= 3 && route !== 'neutral';
  const finish: TinFinish = opened ? (route === 'A' ? 'rusted' : 'pearl') : mintUseCount > 0 ? 'scuffed' : 'clean';
  const heavyScuff = finish === 'scuffed' && mintUseCount >= 2;
  const paint = useMemo(() => (ctx: CanvasRenderingContext2D) => paintTinLabel(ctx, finish, heavyScuff),
    [finish, heavyScuff]);
  const label = useCanvasTexture(128, paint);
  const pearl = finish === 'pearl';
  const rusted = finish === 'rusted';
  const metal = rusted ? '#675044' : pearl ? '#c8c4b6' : '#a6a9a1';
  const roughness = rusted ? 0.72 : 0.39;
  const walls: { position: Position; size: Position }[] = [
    { position: [0, 0.009, -0.0306], size: [0.095, 0.012, 0.0028] },
    { position: [0, 0.009, 0.0306], size: [0.095, 0.012, 0.0028] },
    { position: [-0.0461, 0.009, 0], size: [0.0028, 0.012, 0.0584] },
    { position: [0.0461, 0.009, 0], size: [0.0028, 0.012, 0.0584] },
  ];
  return (
    <group>
      <mesh position={[0, 0.002, 0]}>
        <boxGeometry args={[0.095, 0.004, 0.064]} />
        <meshStandardMaterial color={metal} metalness={0.48} roughness={roughness} flatShading />
      </mesh>
      {walls.map(({ position, size }, i) => (
        <mesh key={i} position={position}>
          <boxGeometry args={size} />
          <meshStandardMaterial color={metal} metalness={0.52} roughness={roughness} flatShading />
        </mesh>
      ))}
      {[-0.029, 0.029].map(x => (
        <mesh key={x} position={[x, 0.013, -0.0304]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.0028, 0.0028, 0.019, 8]} />
          <meshStandardMaterial color={metal} metalness={0.56} roughness={roughness} flatShading />
        </mesh>
      ))}
      <mesh position={[0, 0.0105, 0.0312]}>
        <boxGeometry args={[0.015, 0.004, 0.0016]} />
        <meshStandardMaterial color={metal} metalness={0.65} roughness={roughness} flatShading />
      </mesh>
      <group position={[0, 0.015, -0.032]} rotation={[opened ? (pearl ? -0.40 : -0.33) : 0, 0, 0]}>
        <mesh position={[0, 0.0034, 0.032]}>
          <boxGeometry args={[0.095, 0.0068, 0.064]} />
          <meshStandardMaterial color={metal} metalness={0.48} roughness={roughness} flatShading />
        </mesh>
        <mesh position={[0, 0.00695, 0.032]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.092, 0.061]} />
          <meshPhysicalMaterial map={label} roughness={pearl ? 0.30 : roughness} metalness={0.13}
            iridescence={pearl ? 0.56 : 0} iridescenceIOR={1.32} flatShading />
        </mesh>
      </group>
      {opened && PELLETS.map((position, i) => (
        <mesh key={i} position={position} scale={pearl ? [0.0045, 0.0049, 0.0044] : [0.0043, 0.0061, 0.0037]}
          rotation={[i * 0.72, i * 1.26, i * 0.47]}>
          <sphereGeometry args={[1, 7, 4]} />
          {pearl ? (
            <meshPhysicalMaterial color="#f9dfd5" emissive="#ecae91" emissiveIntensity={0.34}
              roughness={0.28} transparent opacity={0.79} iridescence={0.48} flatShading={false} />
          ) : (
            <meshStandardMaterial color={i % 2 ? '#97938a' : '#b9b5a8'} roughness={0.87} flatShading />
          )}
        </mesh>
      ))}
    </group>
  );
}

function paintMugCrack(ctx: CanvasRenderingContext2D) {
  ctx.strokeStyle = '#26171c';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(40, 0);
  ctx.lineTo(37, 14);
  ctx.lineTo(43, 24);
  ctx.lineTo(34, 39);
  ctx.lineTo(38, 49);
  ctx.lineTo(30, 60);
  ctx.moveTo(34, 39);
  ctx.lineTo(22, 43);
  ctx.lineTo(19, 50);
  ctx.stroke();
}

function MugRot() {
  const crack = useCanvasTexture(64, paintMugCrack);
  return (
    <>
      <mesh position={[0, 0.073, 0]} scale={[0.0395, 0.0032, 0.0395]} raycast={noRaycast}>
        <sphereGeometry args={[1, 12, 4]} />
        <meshStandardMaterial color="#271417" roughness={0.39} flatShading={false} />
      </mesh>
      <mesh position={[0, 0.067, 0]} raycast={noRaycast}>
        <cylinderGeometry args={[0.04745, 0.04625, 0.056, 2, 1, true, 0, Math.PI / 3]} />
        <meshStandardMaterial map={crack} roughness={0.42} depthWrite={false} transparent />
      </mesh>
      <Maggots rim />
    </>
  );
}

function MugBloom() {
  const map = useCanvasTexture(128, paintPetal);
  const petalGeometry = usePetalGeometry();
  return (
    <Flower position={[0, 0.073, 0]} size={0.056} index={0} lean={0.12}
      map={map} petalGeometry={petalGeometry} mug />
  );
}

/** Mount within the mug's ceramic group, where the rim sits at y = 0.095. */
export function BloomingMugOverlay({ actStage, route }: StageProps) {
  if (actStage < 3 || route === 'neutral') return null;
  return route === 'A' ? <MugRot /> : <MugBloom />;
}
