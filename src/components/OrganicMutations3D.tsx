import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import type { ReactNode } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { ActStage } from '../types';
import { crtShellRidge, DESK_TOP_Y } from '../utils/deskGeometry';
import type { DeskPaperSampler } from '../utils/deskGeometry';
import { horrorEventEngine } from '../utils/horrorEventEngine';

type Route = 'neutral' | 'A' | 'B';
type Position = [number, number, number];
interface StageProps {
  actStage: ActStage;
  route: Route;
}

const TAU = Math.PI * 2;
const noRaycast = () => null;
const { clamp, damp, smoothstep } = THREE.MathUtils;

function createEcosystemPointer() {
  return {
    active: false, ray: new THREE.Ray(), viewProjection: new THREE.Matrix4(),
    projected: new THREE.Vector3(), bloom: false,
  };
}

type EcosystemPointer = ReturnType<typeof createEcosystemPointer>;
const ecosystemPointers = new WeakMap<HTMLCanvasElement, EcosystemPointer>();

function useEcosystemPointer() {
  const canvas = useThree(state => state.gl.domElement);
  let pointer = ecosystemPointers.get(canvas);
  if (!pointer) {
    pointer = createEcosystemPointer();
    ecosystemPointers.set(canvas, pointer);
  }
  return pointer;
}

function onScreen(projected: THREE.Vector3, limit = 1) {
  return projected.z > -1 && projected.z < 1
    && Math.abs(projected.x) < limit && Math.abs(projected.y) < limit;
}

function pointerProximity(pointer: EcosystemPointer, point: THREE.Vector3, radius: number) {
  if (!pointer.active) return 0;
  const distanceSq = pointer.ray.distanceSqToPoint(point);
  if (distanceSq >= radius * radius || !onScreen(pointer.projected.copy(point).applyMatrix4(pointer.viewProjection))) return 0;
  return 1 - smoothstep(Math.sqrt(distanceSq), radius * .15, radius);
}

function startledThrob(motion: { near: boolean; age: number }, near: boolean, delta: number) {
  motion.age = near && !motion.near ? 0 : motion.age + delta;
  motion.near = near;
  return .061 * Math.sin(Math.PI * Math.min(1, motion.age / .94)) ** 2;
}

function wetShudder(age: number, t: number) {
  return Math.sin(t * 5.2) * .019 * smoothstep(age, 0, .28) * (1 - smoothstep(age, .31, 1.13));
}

function bakeOrganicAO(geometry: THREE.BufferGeometry, center: Position,
  contactDistance: (vertex: THREE.Vector3, u: number, v: number) => number,
  tint: (u: number, v: number) => number,
  bloom: boolean,
) {
  const { position, normal, uv, color } = geometry.attributes;
  const colors = new Float32Array(position.count * 3);
  const point = new THREE.Vector3(), outward = new THREE.Vector3(), direction = new THREE.Vector3();
  const centroid = new THREE.Vector3(...center);
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i);
    outward.fromBufferAttribute(normal, i);
    direction.copy(point).sub(centroid).normalize();
    const u = uv.getX(i) / (geometry.userData.arcRepeat ?? 1), v = uv.getY(i);
    const contact = 1 - THREE.MathUtils.smoothstep(contactDistance(point, u, v), 0, .08);
    const crevice = 1 - THREE.MathUtils.smoothstep(outward.dot(direction), -.42, .22);
    const shade = 1 - .24 * contact - .13 * crevice;
    const warmth = tint(u, v);
    colors[i * 3] = (color?.getX(i) ?? 1) * shade;
    colors[i * 3 + 1] = (color?.getY(i) ?? 1) * shade * (1 - warmth * (bloom ? .035 : .085));
    colors[i * 3 + 2] = (color?.getZ(i) ?? 1) * shade * (1 - warmth * (bloom ? .12 : .028));
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

// Shared petal meshes use the root-to-tip UV so both sides meet at the same shade.
function bakePetalAO(geometry: THREE.BufferGeometry) {
  return bakeOrganicAO(geometry, [0, .12, .32], (_point, _u, v) => v * .23, (_u, v) => v, true);
}

const crtPerch = (x: number, z: number): Position =>
  [x, 1.591 + .6 * crtShellRidge(x, 1, z + .24, false), z];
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
  const finish: TinFinish = actStage >= 3 && route !== 'neutral'
    ? (route === 'A' ? 'rusted' : 'pearl')
    : mintUseCount > 0 ? 'scuffed' : 'clean';
  const heavyScuff = finish === 'scuffed' && mintUseCount >= 2;
  const paint = useMemo(() => (ctx: CanvasRenderingContext2D) => paintTinLabel(ctx, finish, heavyScuff),
    [finish, heavyScuff]);
  const label = useCanvasTexture(128, paint);
  const evolved = finish === 'rusted' || finish === 'pearl';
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
      {evolved && <TinSeam bloom={pearl} />}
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


type Tissue = 'fascia' | 'bone' | 'root' | 'petal' | 'velvet' | 'corolla';
type Strand = { points: Position[]; radius: number; material: Tissue; ribs?: number };
type TissueMaterials = Record<Tissue, THREE.MeshStandardMaterial>;

function createTissueMaterials(): TissueMaterials {
  const palettes: Record<Tissue, [string, string, string, number]> = {
    fascia: ['#6d3028', '#2b1716', '#ca7462', 0.23],
    bone: ['#b69365', '#513024', '#ebc897', 0.81],
    root: ['#d8ad98', '#8b374e', '#f7d9b9', 0.47],
    petal: ['#e6a799', '#9f4259', '#ffddac', 0.41],
    velvet: ['#9f4256', '#471c32', '#ec9d92', 0.58],
    corolla: ['#eaae98', '#85384c', '#ffe4b8', 0.48],
  };
  const make = (kind: Tissue) => {
    const [body, vessel, edge, roughness] = palettes[kind];
    const canvas = document.createElement('canvas');
    const rough = document.createElement('canvas');
    canvas.width = canvas.height = rough.width = rough.height = 128;
    const ctx = canvas.getContext('2d')!;
    const wet = rough.getContext('2d')!;
    const color = ctx.createLinearGradient(0, 0, 0, 128);
    color.addColorStop(0, edge);
    color.addColorStop(0.34, body);
    color.addColorStop(0.8, body);
    color.addColorStop(1, vessel);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 128, 128);
    wet.fillStyle = kind === 'bone' ? '#ededed' : '#dedede';
    wet.fillRect(0, 0, 128, 128);
    // A wet capillary bed follows the fibre direction; drier pale edges
    // catch the desk lamp. Identical endpoints keep the lengthwise tile continuous.
    for (let vein = 0; vein < 8; vein++) {
      const y = 8 + 16 * vein;
      for (const layer of [ctx, wet]) {
        layer.beginPath();
        for (let x = 0; x <= 128; x += 2) {
          const t = TAU * x / 128;
          layer.lineTo(x, y + 3 * Math.sin(t + vein) + 1.4 * Math.cos(3 * t + vein));
        }
        layer.lineWidth = vein % 3 ? 1 : 2;
        layer.strokeStyle = layer === wet ? '#979797' : vein % 3 ? vessel + '66' : edge + '88';
        layer.stroke();
      }
    }
    for (let i = 0; i < 26; i++) {
      const x = (i * 41 + i * i * 3) % 128;
      const y = (i * 67 + i * i * 9) % 128;
      ctx.fillStyle = kind === 'bone' ? edge : vessel;
      ctx.globalAlpha = 0.44;
      ctx.beginPath();
      ctx.ellipse(x, y, 1 + i % 3, 2 + i % 6, i * 0.74, 0, TAU);
      ctx.fill();
      wet.fillStyle = '#a0a0a0';
      wet.fillRect(x, y, 3, 2 + i % 6);
    }
    ctx.globalAlpha = 1;
    paintGrain(ctx, 128);
    paintVeins(ctx, vessel + 'a0', 55, 127);
    paintVeins(ctx, edge + '50', 57, 128);
    const map = new THREE.CanvasTexture(canvas);
    const roughnessMap = new THREE.CanvasTexture(rough);
    map.colorSpace = THREE.SRGBColorSpace;
    for (const texture of [map, roughnessMap]) {
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.RepeatWrapping;
      texture.magFilter = THREE.NearestFilter;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.generateMipmaps = true;
    }
    const finish = {
      map, roughnessMap, roughness: Math.min(1, roughness * 1.5), flatShading: false,
      side: THREE.DoubleSide, emissive: body,
      emissiveIntensity: kind === 'fascia' ? 0.075 : 0.10,
    };
    if (kind === 'bone' || kind === 'root' || kind === 'corolla') return new THREE.MeshStandardMaterial(finish);
    return new THREE.MeshPhysicalMaterial({
      ...finish,
      roughness: kind === 'fascia' ? 0.58 : finish.roughness,
      clearcoat: kind === 'fascia' ? 0.13 : 0.075,
      clearcoatRoughness: 0.54, transparent: kind === 'petal', opacity: kind === 'petal' ? 0.83 : 1, depthWrite: kind !== 'petal', forceSinglePass: kind === 'petal',
      sheen: kind === 'velvet' ? 0.82 : kind === 'fascia' ? 0.38 : 0, sheenColor: new THREE.Color(edge),
    });
  };
  return {
    fascia: make('fascia'), bone: make('bone'), root: make('root'),
    petal: make('petal'), velvet: make('velvet'), corolla: make('corolla'),
  };
}

function useTissueMaterials() {
  const materials = useMemo(createTissueMaterials, []);
  useEffect(() => () => {
    for (const material of Object.values(materials)) {
      material.map?.dispose();
      material.roughnessMap?.dispose();
      material.dispose();
    }
  }, [materials]);
  return materials;
}

// A fluted dorsal muscle and a pair of softer lateral lobes turn around the
// centreline. Pleats narrow at the tip instead of reading as stacked collars.
function muscleRadius(u: number, angle: number, ribs: number, phase: number) {
  const turn = angle + phase + 1.65 * u + .36 * Math.sin(6 * u + phase);
  const channel = Math.pow(.5 + .5 * Math.cos(turn), 10);
  const lobes = .105 * Math.cos(2 * turn) - .072 * Math.cos(3 * turn);
  const pleat = ribs ? Math.pow(.5 + .5 * Math.cos(TAU * ribs * u +
    .86 * Math.sin(turn) + .65 * Math.sin(9 * u)), 2) : 0;
  return 1 + lobes - .14 * channel - .13 * pleat * (1 - .6 * u)
    + .048 * Math.sin(14 * u + phase);
}

function strandGeometry({ points, radius, ribs = 0 }: Strand, anchoredTip = false) {
  const segments = Math.max(18, points.length * 7, ribs * 4);
  return lowPolyTube(points, radius, radius * (anchoredTip ? .8 : .12), 8, segments, ribs, !anchoredTip);
}

function Tendons({ strands, materials, phase = 0 }: {
  strands: Strand[]; materials: TissueMaterials; phase?: number;
}) {
  const pointer = useEcosystemPointer();
  const group = useRef<THREE.Group>(null);
  const scratch = useMemo(() => ({
    point: new THREE.Vector3(), closest: new THREE.Vector3(), target: new THREE.Vector3(), inverse: new THREE.Matrix4(),
  }), []);
  const meshes = useMemo(() => {
    const batches = new Map<Tissue, { geometry: THREE.BufferGeometry; samples: THREE.Vector3[]; reach: number }[]>();
    strands.forEach((strand, index) => {
      const geometry = strandGeometry(strand);
      const posCount = geometry.attributes.position.count;
      const radialSegments = 8;
      const ringSize = radialSegments + 1;
      const segments = Math.max(1, Math.round(posCount / ringSize) - 1);
      const wave = new Float32Array(posCount * 3);
      for (let i = 0; i < posCount; i++) {
        const u = clamp(Math.floor(i / ringSize) / segments, 0, 1);
        // Anchored at root (u=0) with subtle breathing along length
        wave[i * 3] = Math.sin(Math.PI * u) * strand.radius * 0.053;
        wave[i * 3 + 1] = -u * 6.5 + index + phase;
        wave[i * 3 + 2] = smoothstep(u, .06, .94) * (1 - .75 * smoothstep(u, .72, 1));
      }
      geometry.setAttribute('wave', new THREE.BufferAttribute(wave, 3));
      const samples = strand.points.slice(1).map(point => new THREE.Vector3(...point));
      const reach = Math.min(.035, strand.radius * 1.25, samples[0].distanceTo(samples[samples.length - 1]) * .14);
      const strandPart = { geometry, samples, reach };
      const batch = batches.get(strand.material);
      if (batch) batch.push(strandPart);
      else batches.set(strand.material, [strandPart]);
    });
    return Array.from(batches, ([kind, batch]) => {
      const geometry = mergeGeometries(batch.map(part => part.geometry))!;
      let start = 0;
      const runs = batch.map(({ geometry: part, samples, reach }) => {
        const end = start + part.attributes.position.count;
        const run = { start, end, samples, reach, bend: new THREE.Vector3(), impulse: new THREE.Vector3() };
        start = end;
        part.dispose();
        return run;
      });
      const wave = geometry.attributes.wave.array as Float32Array;
      geometry.deleteAttribute('wave');
      const position = geometry.getAttribute('position') as THREE.BufferAttribute;
      position.setUsage(THREE.DynamicDrawUsage);
      geometry.computeBoundingSphere();
      if (geometry.boundingSphere) geometry.boundingSphere.radius += .10;
      return {
        geometry, wave, runs, rest: (position.array as Float32Array).slice(),
        material: materials[kind],
      };
    });
  }, [strands, materials, phase]);
  useEffect(() => () => meshes.forEach(({ geometry }) => geometry.dispose()), [meshes]);
  const lastPulse = useRef(-1);
  useFrame(({ clock }) => {
    const root = group.current;
    const now = clock.elapsedTime;
    const dt = now - lastPulse.current;
    if (!root) return;
    if (dt < 0) {
      lastPulse.current = now;
      return;
    }
    if (dt < 1 / 28) return;
    lastPulse.current = now;
    const { point, closest, target, inverse } = scratch;
    const t = now * 1.15;
    const bloom = pointer.bloom;
    const step = Math.min(dt, .075);
    root.updateWorldMatrix(true, false);
    if (pointer.active) inverse.copy(root.matrixWorld).invert();
    const curlTime = t * (bloom ? 1.1 : 1.8);
    for (const { geometry, rest, wave, runs } of meshes) {
      const position = geometry.attributes.position;
      const normals = geometry.attributes.normal.array as Float32Array;
      const values = position.array as Float32Array;
      for (const run of runs) {
        let strength = 0;
        target.set(0, 0, 0);
        if (pointer.active) {
          for (const sample of run.samples) {
            point.copy(sample).applyMatrix4(root.matrixWorld);
            const proximity = pointerProximity(pointer, point, .21);
            if (proximity <= strength) continue;
            strength = proximity;
            pointer.ray.closestPointToPoint(point, closest).applyMatrix4(inverse);
            target.subVectors(closest, sample).multiplyScalar(1 / Math.max(.10, target.length()));
          }
        }
        // Muscle tension builds before the strand bends. A quick pass barely registers.
        target.multiplyScalar(run.reach * strength * (bloom ? .30 : -.24));
        run.impulse.lerp(target, 1 - Math.exp(-step * 5));
        run.bend.lerp(run.impulse, 1 - Math.exp(-step * (strength > 0 ? 3.6 : 2.2)));
        const curl = .90 + .10 * Math.sin(curlTime + run.start);
        for (let i = run.start; i < run.end; i++) {
          const pulse = Math.sin(t + wave[i * 3 + 1]) * wave[i * 3];
          const flex = wave[i * 3 + 2] * curl;
          const offset = i * 3;
          values[offset] = rest[offset] + normals[offset] * pulse + run.bend.x * flex;
          values[offset + 1] = rest[offset + 1] + normals[offset + 1] * pulse + run.bend.y * flex;
          values[offset + 2] = rest[offset + 2] + normals[offset + 2] * pulse + run.bend.z * flex;
        }
      }
      position.needsUpdate = true;
    }
  });
  return <group ref={group}>{meshes.map(({ geometry, material }, i) =>
    <mesh key={i} geometry={geometry} material={material} castShadow={false} raycast={noRaycast} />)}</group>;
}

const tinVein: Position[] = [[-0.044, 0.013, 0.029], [-0.030, 0.016, 0.031],
  [-0.018, 0.015, 0.032], [-0.007, 0.013, 0.031], [0.006, 0.011, 0.0315], [0.024, 0.012, 0.031]];
const rotTin: Strand[] = [{ points: tinVein, radius: 0.0028, material: 'fascia', ribs: 12 }];
const bloomTin: Strand[] = [
  { points: tinVein, radius: 0.0033, material: 'root', ribs: 12 },
  { points: [[-0.030, 0.016, 0.031], [-0.041, 0.017, 0.031], [-0.047, 0.019, 0.021],
    [-0.048, 0.019, 0.007]], radius: 0.0028, material: 'velvet', ribs: 6 },
];

function TinSeam({ bloom }: { bloom: boolean }) {
  const materials = useTissueMaterials();
  return <Tendons strands={bloom ? bloomTin : rotTin} materials={materials} />;
}

function cabinet(x: number, y: number, z: number): Position {
  return [-1.15 + x * Math.cos(0.08) + z * Math.sin(0.08), y, -0.06 - x * Math.sin(0.08) + z * Math.cos(0.08)];
}

const rotCables: Strand[] = [
  { points: [cabinet(0.247, 0.92, 0.23), [-0.887, 0.865, 0.277], [-0.865, 0.749, 0.34], [-0.839, 0.741, 0.435]], radius: 0.019, material: 'fascia', ribs: 14 },
  { points: [cabinet(0.25, 0.86, 0.26), [-0.889, 0.824, 0.317], [-0.872, 0.741, 0.402], [-0.837, 0.717, 0.483]], radius: 0.011, material: 'bone', ribs: 13 },
  { points: [[-0.53, 0.755, -0.51], [-0.39, 0.773, -0.46], [-0.29, 0.775, -0.27], [-0.15, 0.81, -0.18], [-0.09, 0.88, -0.22], [-0.18, 0.897, -0.29]], radius: 0.022, material: 'fascia', ribs: 23 },
  { points: [[-0.43, 0.758, -0.53], [-0.31, 0.764, -0.45], [-0.23, 0.777, -0.29], [-0.15, 0.805, -0.19], [-0.07, 0.866, -0.174]], radius: 0.012, material: 'bone', ribs: 19 },
];

const chin: Strand[] = [
  { points: [[-0.53, 1.18, -0.19], [-0.539, 1.053, -0.123], [-0.519, 0.96, -0.082], [-0.477, 0.901, -0.069], [-0.282, 0.888, -0.067], [-0.10, 0.894, -0.065], [0.089, 0.891, -0.08]], radius: 0.022, material: 'fascia', ribs: 25 },
  { points: [[-0.53, 1.38, -0.29], [-0.54, 1.29, -0.25], [-0.531, 1.13, -0.20], [-0.524, 1.02, -0.127], [-0.503, 0.937, -0.086], [-0.434, 0.902, -0.073]], radius: 0.019, material: 'bone', ribs: 17 },
  { points: [[0.523, 1.49, -0.21], [0.537, 1.36, -0.148], [0.532, 1.17, -0.129], [0.524, 0.95, -0.128], [0.467, 0.902, -0.081], [0.33, 0.893, -0.092]], radius: 0.016, material: 'bone', ribs: 21 },
];

const partitionGrowth: Strand[] = [
  { points: [[0.44, 1.22, -0.788], [0.48, 1.45, -0.779], [0.43, 1.64, -0.772], [0.47, 1.75, -0.797], [0.61, 1.79, -0.79]], radius: 0.027, ribs: 16, material: 'fascia' },
  ...Array.from({ length: 8 }, (_, i): Strand => {
    const y = 1.41 + i * 0.034 + Math.sin(i * 3.4) * 0.008;
    const direction = i % 3 === 0 ? -1 : 1;
    const span = direction * (0.043 + Math.sin(i * 0.27) * (0.09 + i % 3 * 0.029));
    return {
      points: [[0.445, y, -0.795], [0.445 + span * 0.58, y + 0.018, -0.774],
        [0.445 + span, y + 0.033 + i % 4 * 0.009, -0.789 + Math.sin(i * 2.2) * 0.012],
        [0.445 + span * 0.63, y + 0.072 + Math.sin(i * 4) * 0.02, -0.809],
        [0.45, y + 0.069, -0.805]],
      radius: 0.011 + i % 4 * 0.003, material: 'bone', ribs: 6 + i % 3,
    };
  }),
];

function FasciaMembrane({ materials }: { materials: TissueMaterials }) {
  const geometry = useMemo(() => {
    const mesh = new THREE.PlaneGeometry(1, 1, 32, 20);
    const vertices = mesh.attributes.position;
    const uv = mesh.attributes.uv;
    for (let i = 0; i < vertices.count; i++) {
      const u = uv.getX(i);
      const v = uv.getY(i);
      const fold = Math.sin(Math.PI * u) ** 2;
      const roll = 0.5 + 0.5 * Math.cos(u * 6 * Math.PI + 0.5);
      const across = -0.835 + u * (0.24 - 0.06 * v);
      const topStart = 0.48 + 0.08 * u + 0.024 * Math.sin(u * 22);
      if (v < 0.61) {
        const amount = v / 0.61;
        vertices.setXYZ(i, across,
          0.758 + 0.013 * fold * Math.sin(amount * Math.PI) * (0.52 + 0.5 * Math.sin(u * 48 + v * 7)),
          THREE.MathUtils.lerp(topStart, 0.6555, amount));
      } else {
        const amount = (v - 0.61) / 0.39;
        vertices.setXYZ(i, across, 0.758 - amount * (0.038 + fold * (0.030 + 0.019 * roll)),
          0.6555 + (0.009 + 0.015 * roll) * Math.sin(amount * Math.PI * .86) - 0.007 * amount);
      }
    }
    mesh.computeVertexNormals();
    return mesh;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const rest = useMemo(() => (geometry.attributes.position.array as Float32Array).slice(), [geometry]);
  useFrame(({ clock }) => {
    const position = geometry.attributes.position;
    const uv = geometry.attributes.uv;
    for (let i = 0; i < position.count; i++) {
      const u = uv.getX(i);
      const v = uv.getY(i);
      const pulse = 0.0025 * Math.sin(u * 14 - clock.elapsedTime * 1.8) * Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
      position.setY(i, rest[i * 3 + 1] + pulse);
      position.setZ(i, rest[i * 3 + 2] + pulse * v);
    }
    position.needsUpdate = true;
  });
  return <>
    <mesh geometry={geometry} material={materials.fascia} raycast={noRaycast} receiveShadow />
    <mesh geometry={geometry} position={[0, -.0004, .0025]} raycast={noRaycast}>
      <meshPhysicalMaterial color="#d38379" roughness={.13} clearcoat={.9}
        transparent opacity={.28} depthWrite={false} forceSinglePass side={THREE.DoubleSide} />
    </mesh>
  </>;
}

const noduleVeins: Strand[] = [
  { points: [[1.118, 0.705, -0.016], [1.123, 0.745, -0.03], [1.099, 0.77, -0.088], [1.073, 0.77, -0.225], [1.04, 0.758, -0.46]], radius: 0.020, ribs: 10, material: 'fascia' },
  { points: [[1.104, 0.758, -0.33], [1.093, 0.774, -0.229], [1.09, 0.78, -0.134], [1.081, 0.759, -0.05]], radius: 0.027, ribs: 8, material: 'bone' },
];

function WeepingNodules({ materials }: { materials: TissueMaterials }) {
  const group = useRef<THREE.Group>(null);
  const pointer = useEcosystemPointer();
  const center = useMemo(() => new THREE.Vector3(), []);
  const reactions = useMemo(() => Array.from({ length: 3 }, () => ({ near: false, age: Infinity })), []);
  const geometry = useMemo(() => {
    const mesh = new THREE.SphereGeometry(1, 12, 8);
    const positions = mesh.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i), y = positions.getY(i), z = positions.getZ(i);
      const r = 1 + 0.17 * Math.sin(x * 11 + z * 4) + 0.18 * Math.cos(y * 6 + z * 11);
      positions.setXYZ(i, x * r, y * r, z * r);
    }
    mesh.computeVertexNormals();
    return mesh;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame(({ clock }, delta) => {
    const root = group.current;
    if (!root) return;
    root.updateWorldMatrix(true, false);
    root.children.forEach((mesh, i) => {
      center.copy(mesh.position).applyMatrix4(root.matrixWorld);
      const motion = reactions[i];
      const near = pointerProximity(pointer, center, motion.near ? .21 : .18) > 0;
      const beat = startledThrob(motion, near, delta);
      const t = clock.elapsedTime;
      mesh.scale.set((.031 - i * .003) * (1 + beat * .62),
        (.027 - i * .0029) * (1 + .09 * Math.sin(t * 1.9 - i) + beat),
        (.031 + i % 2 * .008) * (1 + beat * .77));
      mesh.rotation.x = i * .21 + wetShudder(motion.age, t + i);
    });
  });
  return <>
    <Tendons strands={noduleVeins} materials={materials} />
    <group ref={group} position={[1.097, 0.756, -0.147]}>
      {[[-0.004, 0.013, -0.081], [0.001, 0.006, -0.013], [0.020, -0.012, 0.052]].map(([x, y, z], i) =>
        <mesh key={i} geometry={geometry} position={[x, y, z]} scale={[0.031 - i * 0.003, 0.027, 0.031 + i % 2 * 0.008]}
          rotation={[i * 0.21, i * 0.63, i * 0.24]} material={i === 0 || i === 3 ? materials.bone : materials.fascia}
          castShadow={false} raycast={noRaycast} />)}
    </group>
  </>;
}

const drawerHeights = [1.04, 0.64, 0.24];
const drawerStrands: Strand[] = Array.from({ length: 9 }, (_, i) => {
  const side = i % 3 === 1 ? -1 : 1;
  const y = drawerHeights[Math.floor(i / 3)] + (i % 3 === 2 ? -0.126 : 0.143);
  return {
    points: [[side * 0.241, y + 0.012, 0.28], [side * 0.245, y + 0.006, 0.299],
      [side * 0.239, y - 0.012, 0.314], [side * 0.229, y - 0.018, 0.308],
      [side * 0.219, y - 0.005, 0.295]],
    radius: i % 3 === 2 ? 0.0025 : 0.004, material: 'fascia',
  };
});

/** Cabinet-local. The slide includes the lock rattle and is sampled after its frame update. */
export function DrawerSeamSinew({ drawers }: { drawers: React.RefObject<(THREE.Group | null)[]> }) {
  const material = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#6d3828', emissive: '#8c2415', roughness: 0.23, metalness: 0.13,
  }), []);
  const pointer = useEcosystemPointer();
  const group = useRef<THREE.Group>(null);
  const point = useMemo(() => new THREE.Vector3(), []);
  const closest = useMemo(() => new THREE.Vector3(), []);
  const inverse = useMemo(() => new THREE.Matrix4(), []);
  const strands = useMemo(() => drawerStrands.map(strand => {
    const geometry = strandGeometry(strand, true);
    return {
      geometry, rest: (geometry.attributes.position.array as Float32Array).slice(),
      center: new THREE.Vector3(...strand.points[2]), bend: new THREE.Vector3(),
    };
  }), []);
  useEffect(() => () => {
    material.dispose();
    strands.forEach(({ geometry }) => geometry.dispose());
  }, [material, strands]);
  useFrame(({ clock }, delta) => {
    const root = group.current;
    if (!root) return;
    const t = clock.elapsedTime;
    material.emissiveIntensity = 0.18 + Math.sin(t * 1.4) * 0.07;
    if (pointer.active) {
      root.updateWorldMatrix(true, false);
      inverse.copy(root.matrixWorld).invert();
    }
    strands.forEach(({ geometry, rest, center, bend }, strand) => {
      const drawer = drawers.current?.[Math.floor(strand / 3)];
      if (!drawer) return;
      closest.set(0, 0, 0);
      if (pointer.active) {
        point.copy(center).addScaledVector(drawer.position, .5).applyMatrix4(root.matrixWorld);
        const near = pointerProximity(pointer, point, .125);
        if (near > 0) {
          pointer.ray.closestPointToPoint(point, closest);
          closest.sub(point).transformDirection(inverse).multiplyScalar(near * .004);
        }
      }
      bend.lerp(closest, 1 - Math.exp(-Math.min(delta, .05) * (closest.lengthSq() > 0 ? 4 : 2)));
      const position = geometry.attributes.position;
      for (let i = 0; i < position.count; i++) {
        // A stretched tether spans the full slide, independent of UV repeats.
        const u = Math.floor(i / (geometry.parameters.radialSegments + 1)) / geometry.parameters.tubularSegments;
        const slack = Math.sin(u * Math.PI);
        position.setXYZ(i, rest[i * 3] + drawer.position.x * u + slack * bend.x,
          rest[i * 3 + 1] - slack * Math.max(0, drawer.position.z) * 0.095
            + slack * (Math.sin(t * 2 - u * 8 + strand) * .002 + bend.y),
          rest[i * 3 + 2] + drawer.position.z * u + slack * Math.max(0, bend.z));
      }
      position.needsUpdate = true;
    });
  });
  return <group ref={group}>{strands.map(({ geometry }, i) =>
    <mesh key={i} geometry={geometry} material={material} frustumCulled={false} raycast={noRaycast} castShadow={false} />)}</group>;
}

const cabinetRoots: Strand[] = [-1, 1].flatMap(side => {
  const nodes: Position[] = Array.from({ length: 15 }, (_, i) => [
    side * (0.245 + 0.007 * Math.sin(i * 2.1)), 0.018 + i * 0.089,
    0.28 + Math.cos(i * 1.8) * 0.009,
  ]);
  return [
    { points: nodes, radius: side < 0 ? 0.016 : 0.018, ribs: 32, material: 'root' },
    ...nodes.filter((_, i) => i % 3 === 1 && i < 12).map(([x, y, z], i): Strand => ({
      points: [[x, y, z], [x + side * 0.009, y + 0.055, 0.231],
        [side * 0.25, y + 0.105, 0.18 - i * 0.021], [side * 0.251, y + 0.125, 0.13 - i * 0.028]],
      radius: 0.009, material: i % 2 ? 'velvet' : 'root',
    })),
  ] satisfies Strand[];
});

const pearls = [-1, 1].flatMap(side => [0.45, 0.846, 1.237].flatMap((y, row) =>
  Array.from({ length: 5 - row }, (_, i) => ({
    position: [side * (0.247 + i % 2 * 0.014), y + i * 0.011, 0.295 - Math.floor(i / 2) * 0.014] as Position,
    size: (0.019 - i * 0.0022) * (1 - row * 0.085),
  }))));

const pearlBatches = [
  pearls.filter((_, i) => i % 5 !== 0),
  pearls.filter((_, i) => i % 5 === 0),
];

export function CabinetRootGrowth() {
  const materials = useTissueMaterials();
  const buds = useRef<(THREE.InstancedMesh | null)[]>([]);
  const pose = useMemo(() => new THREE.Object3D(), []);
  const pearl = useMemo(() => new THREE.SphereGeometry(1, 8, 6), []);
  useEffect(() => () => pearl.dispose(), [pearl]);
  useFrame(({ clock }) => {
    for (let batch = 0; batch < pearlBatches.length; batch++) {
      const mesh = buds.current[batch];
      if (!mesh) continue;
      pearlBatches[batch].forEach(({ position, size }, i) => {
        pose.position.set(...position);
        pose.scale.set(size, size * 1.34 * (1 + 0.05 * Math.sin(clock.elapsedTime * 1.7 - i * 0.5)), size);
        pose.updateMatrix();
        mesh.setMatrixAt(i, pose.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  });
  return <>
    <Tendons strands={cabinetRoots} materials={materials} />
    {pearlBatches.map((batch, i) => <instancedMesh key={i} ref={mesh => { buds.current[i] = mesh; }}
      args={[undefined, undefined, batch.length]} geometry={pearl} material={i ? materials.petal : materials.bone}
      frustumCulled={false} instanceMatrix-usage={THREE.DynamicDrawUsage} raycast={noRaycast} castShadow={false} />)}
  </>;
}

const lamproots: Strand[] = [
  { points: [[-0.09, 0.028, -0.051], [-0.06, 0.046, -0.020], [-0.001, 0.059, -0.024],
    [-0.038, 0.17, -0.055], [-0.029, 0.257, -0.086], [-0.069, 0.397, -0.133],
    [-0.009, 0.459, 0.024], [0.073, 0.527, 0.185]], radius: 0.014, material: 'root', ribs: 28 },
  { points: [[-0.038, 0.17, -0.055], [-0.028, 0.241, -0.092], [-0.059, 0.392, -0.114],
    [-0.082, 0.425, -0.096], [-0.123, 0.445, -0.042]], radius: 0.008, material: 'velvet', ribs: 12 },
  { points: [[-0.065, 0.391, -0.127], [-0.053, 0.427, -0.049], [0.005, 0.49, 0.069],
    [0.048, 0.543, 0.125], [0.013, 0.575, 0.158], [-0.057, 0.584, 0.179]], radius: 0.009, material: 'root', ribs: 10 },
];

const crtRoots: Strand[] = [
  { points: [[0.231, 0.762, -0.33], [0.191, 0.776, -0.221], [0.078, 0.813, -0.156],
    [-0.1, 0.855, -0.191], [-0.178, 0.887, -0.225], [-0.289, 0.895, -0.131],
    [-0.472, 0.903, -0.077], [-0.526, 0.965, -0.082], [-0.541, 1.221, -0.105],
    [-0.533, 1.478, -0.088], [-0.484, 1.581, -0.119], [-0.243, 1.595, -0.14]], radius: 0.026, material: 'root', ribs: 32 },
  { points: [[0.115, 0.76, -0.47], [-0.089, 0.775, -0.453], [-0.186, 0.773, -0.312],
    [-0.125, 0.833, -0.168], [-0.038, 0.881, -0.199], [0.172, 0.885, -0.16], [0.373, 0.894, -0.089],
    [0.518, 0.941, -0.088], [0.538, 1.143, -0.13], [0.533, 1.399, -0.125],
    [0.526, 1.504, -0.138]], radius: 0.022, material: 'root', ribs: 30 },
  { points: [[0.538, 1.143, -0.13], [0.539, 1.203, -0.211], [0.54, 1.241, -0.314],
    [0.509, 1.293, -0.418]], radius: 0.013, material: 'velvet', ribs: 12 },
  { points: [[-0.541, 1.221, -0.105], [-0.538, 1.26, -0.165], [-0.53, 1.311, -0.285],
    [-0.514, 1.348, -0.349]], radius: 0.012, material: 'velvet', ribs: 9 },
  { points: [[0.373, 0.894, -0.089], [0.25, 0.889, -0.062], [0.068, 0.895, -0.074],
    [-0.071, 0.89, -0.093]], radius: 0.014, material: 'root', ribs: 16 },
  { points: [[0.526, 1.504, -0.138], [0.541, 1.569, -0.126],
    [0.59, 1.614, -0.133], [0.612, 1.685, -0.147]], radius: .014, material: 'root', ribs: 12 },
];

const deskRoots: Strand[] = [
  { points: [[-0.83, 0.699, 0.592], [-0.831, 0.74, 0.655], [-0.804, 0.764, 0.635],
    [-0.728, 0.764, 0.618], [-0.642, 0.763, 0.625], [-0.56, 0.761, 0.636],
    [-0.382, 0.761, 0.640]], radius: 0.022, material: 'root', ribs: 22 },
  { points: [[-0.728, 0.764, 0.618], [-0.745, 0.778, 0.515], [-0.735, 0.80, 0.452],
    [-0.755, 0.839, 0.458]], radius: 0.015, material: 'velvet', ribs: 10 },
  { points: [[-0.56, 0.761, 0.636], [-0.535, 0.754, 0.653], [-0.482, 0.717, 0.655],
    [-0.413, 0.711, 0.653]], radius: 0.012, material: 'velvet', ribs: 8 },
  { points: [[-0.382, 0.761, 0.640], [-0.04, 0.755, 0.650], [0.35, 0.759, 0.648],
    [0.64, 0.756, 0.655], [0.81, 0.783, 0.660], [0.90, 0.818, 0.620],
    [1.043, 0.832, 0.557]], radius: .013, material: 'root', ribs: 30 },
];

type BloomSpecies = 'calyx' | 'orchid' | 'mug';

function leanBloom(pointer: EcosystemPointer, center: THREE.Vector3, orientation: THREE.Quaternion,
  lean: THREE.Vector3, offset: THREE.Vector3, inverse: THREE.Quaternion, delta: number, radius: number) {
  const near = pointerProximity(pointer, center, radius);
  offset.set(0, 0, 0);
  if (near > 0) {
    pointer.ray.closestPointToPoint(center, offset).sub(center);
    offset.applyQuaternion(inverse.copy(orientation).invert()).multiplyScalar(1 / Math.max(.055, offset.length()));
  }
  lean.x = damp(lean.x, offset.z * near * .119, 2.3, Math.min(delta, .05));
  lean.y = damp(lean.y, near, 2.2, Math.min(delta, .05));
  lean.z = damp(lean.z, -offset.x * near * .119, 2.3, Math.min(delta, .05));
}

function FloraOrgan({ position, scale, rotation = [0, 0, 0], species, materials }: {
  position: Position; scale: number; rotation?: Position; species: BloomSpecies; materials: TissueMaterials;
}) {
  const core = useRef<THREE.Group>(null);
  const petals = useRef<THREE.Group>(null);
  const base = useRef<THREE.Group>(null);
  const crown = useRef<THREE.Group>(null);
  const pointer = useEcosystemPointer();
  const reaction = useMemo(() => ({
    center: new THREE.Vector3(), orientation: new THREE.Quaternion(), lean: new THREE.Vector3(),
    offset: new THREE.Vector3(), inverse: new THREE.Quaternion(),
  }), []);
  const stamens = useRef<THREE.InstancedMesh>(null);
  const count = species === 'calyx' ? 7 : species === 'orchid' ? 5 : 11;
  const geometry = useMemo(() => Array.from({ length: count }, (_, petal) => {
    const mesh = new THREE.PlaneGeometry(1, 1, 8, 12);
    const positions = mesh.attributes.position;
    const uv = mesh.attributes.uv;
    const orchidLip = species === 'orchid' && petal === 0;
    for (let i = 0; i < positions.count; i++) {
      const u = uv.getX(i) * 2 - 1;
      const v = uv.getY(i);
      const radius = Math.sin(Math.PI * Math.pow(v, orchidLip ? 1.1 : 0.8));
      const longitudinal = Math.pow(v, species === 'calyx' ? 1.45 : 0.83);
      positions.setXYZ(i,
        u * (0.013 + radius * (orchidLip ? 0.40 : species === 'calyx' ? 0.24 : 0.30))
          * (1 + 0.17 * Math.sin(v * 23 + petal * 1.7)),
        v * (species === 'calyx' ? 0.8 : 0.43) - u * u * radius * 0.28
          + radius * 0.088 * Math.cos(u * 19 + petal * 0.5) + Math.pow(v, 5) * 0.18 * Math.sin(petal * 2),
        (0.12 + longitudinal * (orchidLip ? 1.04 : 0.84)) * (1 - 0.22 * u * u));
    }
    mesh.computeVertexNormals();
    return mesh;
  }), [species, count]);
  useEffect(() => () => geometry.forEach(mesh => mesh.dispose()), [geometry]);
  const stamenCount = species === 'orchid' ? 3 : 6;
  useEffect(() => {
    const mesh = stamens.current;
    if (!mesh) return;
    const pose = new THREE.Object3D();
    for (let i = 0; i < stamenCount; i++) {
      const angle = i * 2.4;
      pose.position.set(0.145 * Math.sin(angle), 0.49 + i % 3 * 0.05, 0.145 * Math.cos(angle));
      pose.rotation.set(0.25 * Math.cos(angle), 0, 0.27 * Math.sin(angle));
      pose.scale.set(0.055, 0.16 + i % 3 * 0.038, 0.057);
      pose.updateMatrix();
      mesh.setMatrixAt(i, pose.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [stamenCount]);
  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    const { center, orientation, lean, offset, inverse } = reaction;
    if (base.current && crown.current) {
      base.current.getWorldPosition(center);
      base.current.getWorldQuaternion(orientation);
      leanBloom(pointer, center, orientation, lean, offset, inverse, delta, Math.max(.14, scale * 2.5));
      crown.current.rotation.set(lean.x, 0, lean.z);
    }
    core.current?.scale.set(1 + 0.07 * Math.sin(t * 2), 1 + 0.14 * Math.sin(t * 2.4), 1);
    petals.current?.children.forEach((petal, i) => {
      petal.rotation.x = .055 * Math.sin(t * 1.17 - i * .71) - .115 * lean.y
        + (species === 'mug' && i % 2 === 1 ? -.26 : 0);
    });
  });
  return <group ref={base} position={position} scale={scale} rotation={rotation}>
    <mesh material={materials.root} scale={[0.29, 0.22, 0.29]} raycast={noRaycast}>
      <sphereGeometry args={[1, 11, 6]} />
    </mesh>
    <group ref={crown}>
      <group ref={petals}>
        {geometry.map((mesh, i) => <mesh key={i} geometry={mesh}
          material={species === 'mug' || (species === 'orchid' && i === 0) ? materials.velvet : materials.petal}
          rotation={[0, i * TAU / count, 0]} scale={[1, 0.8 + i % 3 * 0.12, 0.82 + 0.19 * Math.sin(i * 2)]}
          raycast={noRaycast} castShadow={false} />)}
      </group>
      <group ref={core}>
        <mesh position={[0, 0.22, 0]} scale={[0.18, 0.32, 0.16]} material={materials.fascia} raycast={noRaycast}>
          <sphereGeometry args={[1, 9, 6]} />
        </mesh>
        <instancedMesh ref={stamens} args={[undefined, undefined, stamenCount]}
          frustumCulled={false} raycast={noRaycast} castShadow={false}>
          <sphereGeometry args={[1, 7, 5]} />
          <meshStandardMaterial color={species === 'orchid' ? '#efbf73' : '#fa9f87'}
            emissive={species === 'orchid' ? '#cc681f' : '#a72340'} emissiveIntensity={0.22} roughness={0.24} />
        </instancedMesh>
      </group>
    </group>
  </group>;
}

export function LampRootGrowth() {
  const materials = useTissueMaterials();
  return <>
    <Tendons strands={lamproots} materials={materials} />
    <FloraOrgan position={[-0.057, 0.584, 0.179]} rotation={[0.49, 0.3, 0.67]} scale={0.113}
      species="orchid" materials={materials} />
  </>;
}

const mugRoots: Strand[] = [
  { points: [[0.039, 0.074, 0.002], [0.044, 0.086, 0.003], [0.049, 0.093, 0.013],
    [0.045, 0.086, 0.029], [0.037, 0.049, 0.028], [0.032, 0.02, 0.025]], radius: 0.006, material: 'root', ribs: 9 },
  { points: [[-0.034, 0.074, 0.017], [-0.039, 0.094, 0.023], [-0.047, 0.094, 0.012],
    [-0.048, 0.078, 0.009], [-0.044, 0.057, 0.007]], radius: 0.007, material: 'velvet', ribs: 7 },
];

const mugRotLip: Strand[] = [
  { points: [[-0.025, 0.087, 0.037], [-0.007, 0.092, 0.045], [0.019, 0.093, 0.042],
    [0.038, 0.093, 0.028], [0.047, 0.089, 0.004], [0.045, 0.074, -0.012],
    [0.042, 0.042, -0.015]], radius: 0.006, material: 'fascia', ribs: 10 },
  { points: [[-0.039, 0.073, -0.01], [-0.043, 0.089, -0.016], [-0.025, 0.092, -0.039],
    [-0.01, 0.085, -0.045]], radius: 0.005, material: 'bone', ribs: 6 },
];

function MugOrgan({ bloom }: { bloom: boolean }) {
  const materials = useTissueMaterials();
  return <>
    <Tendons strands={bloom ? mugRoots : mugRotLip} materials={materials} />
    {bloom && <FloraOrgan position={[0, 0.08, 0]} species="mug" scale={0.073}
      rotation={[0.16, 0, -0.1]} materials={materials} />}
    {!bloom && <Maggots rim />}
  </>;
}

export function BloomingMugOverlay({ actStage, route }: StageProps) {
  if (actStage < 3 || route === 'neutral') return null;
  return <MugOrgan bloom={route === 'B'} />;
}

type PaperSamplerRef = React.RefObject<DeskPaperSampler>;

const obstacles: [number, number, number, number][] = [
  [-0.55, -0.636, 0.55, -0.063], // CRT housing
  [-0.92, -0.48, -0.62, -0.205], // lamp
  [-0.84, -0.13, -0.60, 0.083], // lunchbox
  [0.53, -0.53, 1.118, -0.015], // tape deck and calendar
  [0.65, 0.14, 0.93, 0.41], // pneumatic intake
  [0.674, -0.01, 0.889, 0.14], // tag holder
  [0.865, 0.388, 1.062, 0.573], // mug and coaster
  [0.664, 0.427, 0.817, 0.534], // Mint Tin
  [-0.8, 0.16, -0.51, 0.40], // manual
];

function deskClear(x: number, z: number, radius: number) {
  return x > -0.84 + radius && x < 1.12 - radius && z > -0.55 + radius && z < 0.65 - radius
    && !obstacles.some(([x0, z0, x1, z1]) =>
      x > x0 - radius && x < x1 + radius && z > z0 - radius && z < z1 + radius);
}

function deskInsectY(paper: PaperSamplerRef, x: number, z: number) {
  return DESK_TOP_Y + 0.004 + (paper.current?.(x, z) ?? 0);
}

type CrawlerState = 'crawl' | 'pause' | 'antennae-twitch' | 'turn' | 'startle' | 'flee';
type CrawlSurface = 'desk' | 'cabinet-top' | 'cabinet-side';
interface Crawler {
  x: number; z: number; direction: number; target: number; state: CrawlerState; cooldown: number;
  phase: number; feelers: number; pace: number; size: number; side: number; bodyY: number;
  surface: CrawlSurface; alerted: boolean; speed: number;
}

const crawlerSeeds: [number, number, CrawlSurface?, number?][] = [
  [-.45, .17], [.46, .53], [.54, .12], [-.41, .56], [.16, .58], [-.24, .06],
  [.23, .51], [.46, .32], [.17, .84, 'cabinet-side', 1], [.17, .61, 'cabinet-side', -1],
  [-.34, .045], [.17, .234, 'cabinet-top'], [-.77, .59],
];
const cabinetYaw = .08;
const cabinetCos = Math.cos(cabinetYaw), cabinetSin = Math.sin(cabinetYaw);
const escapeAngles = [0, .55, -.55, 1.1, -1.1, Math.PI / 2, -Math.PI / 2, 2.3, -2.3, Math.PI];

function crawlerClear(bug: Crawler, x: number, z: number) {
  const margin = .034 * bug.size;
  if (bug.surface === 'desk') return deskClear(x, z, margin + .012);
  if (bug.surface === 'cabinet-side') return Math.abs(x) < .28 - margin && z > .1 && z < 1.23;
  // The archive boxes and planter occupy the center. Leave a clear corridor around the front lip.
  return Math.abs(x) < .25 - margin && Math.abs(z) < .28 - margin
    && (z > .216 || (x < -.034 - margin && z > .068 + margin));
}

function placeCrawler(bug: Crawler, paper: PaperSamplerRef, position: THREE.Vector3, delta: number) {
  if (bug.surface === 'desk') {
    const surface = deskInsectY(paper, bug.x, bug.z);
    bug.bodyY = Math.max(surface, damp(bug.bodyY, surface, 34, delta));
    position.set(bug.x, bug.bodyY, bug.z);
  } else {
    const side = bug.surface === 'cabinet-side';
    const x = side ? .254 * bug.side : bug.x;
    const z = side ? bug.x : bug.z;
    position.set(-1.15 + x * cabinetCos + z * cabinetSin, side ? bug.z : 1.284,
      -.06 - x * cabinetSin + z * cabinetCos);
  }
}

function fleeHeading(bug: Crawler, ray: THREE.Ray, point: THREE.Vector3,
  normal: THREE.Vector3, plane: THREE.Plane, offset: THREE.Vector3) {
  if (bug.surface === 'cabinet-side') normal.set(cabinetCos * bug.side, 0, -cabinetSin * bug.side);
  else normal.set(0, 1, 0);
  plane.setFromNormalAndCoplanarPoint(normal, point);
  if (!ray.intersectPlane(plane, offset)) ray.closestPointToPoint(point, offset);
  offset.subVectors(point, offset);
  const alongZ = offset.x * cabinetSin + offset.z * cabinetCos;
  const x = bug.surface === 'desk' ? offset.x : bug.surface === 'cabinet-side'
    ? alongZ : offset.x * cabinetCos - offset.z * cabinetSin;
  const z = bug.surface === 'desk' ? offset.z : bug.surface === 'cabinet-side' ? offset.y : alongZ;
  return Math.hypot(x, z) > .001 ? Math.atan2(x, z) : bug.direction + Math.PI;
}

function paintChitin(ctx: CanvasRenderingContext2D) {
  const amber = ctx.createLinearGradient(0, 0, 64, 0);
  amber.addColorStop(0, '#d78d4da8');
  amber.addColorStop(0.18, '#885037');
  amber.addColorStop(0.51, '#5f382b');
  amber.addColorStop(0.88, '#a76137');
  amber.addColorStop(1, '#f2b066b0');
  ctx.fillStyle = amber;
  ctx.fillRect(0, 0, 64, 64);
  paintGrain(ctx, 64, true);
  for (let i = 0; i < 88; i++) {
    ctx.fillStyle = i % 5 === 0 ? '#e5a27189' : '#28171569';
    ctx.fillRect(i * 43 % 64, (i * 19 + i * i) % 64, 1 + i % 4, 1 + i % 3);
  }
}

function Crawlers({ paper }: { paper: PaperSamplerRef }) {
  const map = useCanvasTexture(64, paintChitin);
  const shells = useRef<THREE.InstancedMesh>(null);
  const legs = useRef<THREE.InstancedMesh>(null);
  const color = useMemo(() => new THREE.Color(), []);
  const pointer = useEcosystemPointer();
  const scratch = useMemo(() => ({
    root: new THREE.Object3D(), part: new THREE.Object3D(), start: new THREE.Vector3(),
    end: new THREE.Vector3(), joint: new THREE.Vector3(), direction: new THREE.Vector3(),
    closest: new THREE.Vector3(), normal: new THREE.Vector3(), plane: new THREE.Plane(), matrix: new THREE.Matrix4(),
  }), []);
  const insects = useMemo(() => crawlerSeeds.map(([x, z, surface = 'desk', side = 0], i): Crawler => ({
    x, z, surface, side, direction: i * 1.41, target: 0, state: 'crawl', cooldown: 1.3 + i * .37,
    phase: i * 2, feelers: 0, pace: 0, size: .80 + i % 5 * .117, bodyY: DESK_TOP_Y + .004,
    alerted: false, speed: 0,
  })), []);
  useEffect(() => {
    const mesh = shells.current;
    if (!mesh) return;
    insects.forEach((_, i) => {
      for (let body = 0; body < 8; body++) {
        color.set(['#e9b88b', '#ba8257', '#da9f67', '#a97c60', '#e3c09b'][i % 5]);
        if (body < 2) color.multiplyScalar(0.64);
        mesh.setColorAt(i * 8 + body, color);
      }
    });
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [color, insects]);

  useFrame(({ clock }, delta) => {
    const shellMesh = shells.current;
    const legMesh = legs.current;
    if (!shellMesh || !legMesh) return;
    const { root, part, start, end, joint, direction, closest, normal, plane, matrix } = scratch;
    const t = clock.elapsedTime;
    const dt = Math.min(delta, .045);
    insects.forEach((bug, i) => {
      placeCrawler(bug, paper, root.position, 0);
      const near = pointerProximity(pointer, root.position, bug.alerted ? .122 : .10) > 0;
      bug.cooldown -= dt;
      if (near && !bug.alerted && bug.state !== 'flee' && bug.state !== 'startle') {
        bug.state = 'startle';
        bug.cooldown = .15 + i % 3 * .04;
        bug.target = fleeHeading(bug, pointer.ray, root.position, normal, plane, closest);
        bug.speed = 0;
      } else if (bug.cooldown < 0) {
        switch (bug.state) {
          case 'startle':
            bug.state = 'flee';
            bug.cooldown = .46 + i % 4 * .04;
            break;
          case 'flee':
          case 'turn':
            bug.state = 'crawl';
            bug.cooldown = 1.7 + 1.2 * Math.sin(i + t) ** 2;
            break;
          case 'crawl': bug.state = 'pause'; bug.cooldown = .23 + i % 3 * .15; break;
          case 'pause': bug.state = 'antennae-twitch'; bug.cooldown = .62; break;
          case 'antennae-twitch':
            bug.state = 'turn';
            bug.target = bug.direction + Math.sin(t * 1.6 + i * 4) * 1.84;
            bug.cooldown = .46;
            break;
        }
      }
      bug.alerted = near;

      const darting = bug.state === 'flee';
      const moving = darting || bug.state === 'crawl';
      const speed = moving ? (darting ? .35 : .045 + i % 4 * .009) : 0;
      bug.speed = damp(bug.speed, speed, darting ? 20 : 12, dt);
      let heading = bug.direction;
      if (darting) {
        // Try directions nearest the escape bearing first so obstacles deflect the scurry.
        const step = Math.max(.007, bug.speed * dt);
        for (const angle of escapeAngles) {
          heading = bug.target + angle;
          if (crawlerClear(bug, bug.x + step * Math.sin(heading), bug.z + step * Math.cos(heading))) break;
        }
        bug.direction = heading;
      } else if (bug.state === 'turn') {
        const error = Math.atan2(Math.sin(bug.target - heading), Math.cos(bug.target - heading));
        bug.direction += clamp(error, -dt * 14, dt * 14);
      }
      const nextX = bug.x + Math.sin(heading) * bug.speed * dt;
      const nextZ = bug.z + Math.cos(heading) * bug.speed * dt;
      if (moving && crawlerClear(bug, nextX, nextZ)) {
        bug.x = nextX;
        bug.z = nextZ;
      } else if (bug.state === 'crawl') {
        bug.target = heading + Math.PI * (.65 + .25 * Math.sin(t + i));
        bug.state = 'turn';
        bug.cooldown = .37;
      }
      placeCrawler(bug, paper, root.position, dt);
      bug.pace = damp(bug.pace, moving ? (darting ? 1 : .7) : .03, 15, dt);
      bug.phase += dt * (darting ? 43 : 23) * bug.pace;
      const startled = bug.state === 'startle';
      bug.feelers = damp(bug.feelers, startled ? 1.85 : bug.state === 'antennae-twitch' ? 1 : .3, 22, dt);

      root.rotation.set(0, 0, 0);
      if (bug.surface === 'cabinet-side') {
        root.rotateY(cabinetYaw);
        root.rotateZ(-bug.side * Math.PI / 2);
        root.rotateY(bug.side * (bug.direction - Math.PI / 2));
      } else root.rotateY(bug.direction + (bug.surface === 'cabinet-top' ? cabinetYaw : 0));
      root.scale.setScalar(bug.size);
      root.updateMatrix();

      const setPart = (mesh: THREE.InstancedMesh, index: number) => {
        part.updateMatrix();
        mesh.setMatrixAt(index, matrix.multiplyMatrices(root.matrix, part.matrix));
      };
      for (let body = 0; body < 8; body++) {
        const elytron = body >= 6;
        const segment = body - 2;
        const z = body === 0 ? 0.011 : body === 1 ? 0.004 : elytron ? -0.007 : -0.002 - segment * 0.0034;
        const x = elytron ? (body === 6 ? -0.0034 : 0.0034) : 0;
        part.position.set(x, elytron ? 0.008 : 0.006, z);
        part.rotation.set(0, elytron ? x * 10 : 0, elytron ? x * 53 : 0);
        part.scale.set(body === 0 ? 0.004 : elytron ? 0.0042 : 0.0076 - Math.max(0, segment) * 0.00067,
          elytron ? 0.0036 : 0.0031, body < 2 ? 0.0051 : elytron ? 0.0123 : 0.0042);
        setPart(shellMesh, i * 8 + body);
      }
      const limbSegment = (a: THREE.Vector3, b: THREE.Vector3, index: number, radius: number) => {
        direction.subVectors(b, a);
        const length = direction.length();
        part.position.addVectors(a, b).multiplyScalar(0.5);
        part.quaternion.setFromUnitVectors(THREE.Object3D.DEFAULT_UP, direction.multiplyScalar(1 / length));
        part.scale.set(radius, length * 0.56, radius);
        setPart(legMesh, i * 16 + index);
      };
      for (let limb = 0; limb < 8; limb++) {
        const side = limb % 2 ? 1 : -1;
        const row = Math.floor(limb / 2);
        const antenna = row === 3;
        const phase = bug.phase + (row + limb % 2) * Math.PI;
        const step = Math.sin(phase) * 0.0046 * bug.pace;
        const lift = Math.max(0, Math.cos(phase)) * 0.0034 * bug.pace;
        const z = 0.009 - row * 0.008;
        if (antenna) {
          const twitch = Math.sin(t * (startled ? 51 : 28) + limb * 4 + i) * 0.0033 * bug.feelers;
          start.set(side * 0.0026, 0.0084, 0.014);
          joint.set(side * 0.006 + twitch, 0.013, 0.023);
          end.set(side * 0.0095 + twitch * 2, 0.010 + twitch, 0.031);
        } else {
          start.set(side * 0.0053, 0.0065, z);
          joint.set(side * 0.011, 0.007 + lift, z + step * 0.61);
          end.set(side * 0.016, 0.0006 + lift, z + (1 - row) * 0.004 + step);
        }
        limbSegment(start, joint, limb * 2, antenna ? 0.00048 : 0.00095);
        limbSegment(joint, end, limb * 2 + 1, antenna ? 0.00029 : 0.00059);
      }
    });
    shellMesh.instanceMatrix.needsUpdate = true;
    legMesh.instanceMatrix.needsUpdate = true;
  });
  return <>
    <instancedMesh ref={shells} args={[undefined, undefined, insects.length * 8]} frustumCulled={false}
      instanceMatrix-usage={THREE.DynamicDrawUsage} castShadow={false} raycast={noRaycast}>
      <sphereGeometry args={[1, 9, 6]} />
      <meshPhysicalMaterial map={map} roughness={0.36} clearcoat={0.4} clearcoatRoughness={0.29}
        transparent opacity={0.94} alphaTest={0.25} flatShading={false} />
    </instancedMesh>
    <instancedMesh ref={legs} args={[undefined, undefined, insects.length * 16]} frustumCulled={false}
      instanceMatrix-usage={THREE.DynamicDrawUsage} castShadow={false} raycast={noRaycast}>
      <sphereGeometry args={[1, 5, 4]} />
      <meshStandardMaterial color="#73432c" roughness={0.40} flatShading={false} />
    </instancedMesh>
  </>;
}

interface MaggotSpec {
  anchor: Position;
  heading: number;
  scale: number;
  burrowPitch: number;
  wall: boolean;
  pauseDur: number;
  strideDur: number;
  phaseOffset: number;
}

// 3 natural writhing clusters: desk-left fascia seam (5), paper-edge margin (4), cabinet plinth crevice (3)
const MAGGOT_CLUSTERS: MaggotSpec[] = [
  // Cluster 1: Desk-left fascia seam (tightly clumped, overlapping angles, 1 burrowing into seam)
  { anchor: [-0.39, 0, 0.43], heading: 0.35, scale: 1.12, burrowPitch: 0, wall: false, pauseDur: 0.45, strideDur: 1.55, phaseOffset: 0.0 },
  { anchor: [-0.36, 0, 0.45], heading: 1.82, scale: 0.96, burrowPitch: 0, wall: false, pauseDur: 0.78, strideDur: 1.75, phaseOffset: 1.1 },
  { anchor: [-0.42, 0, 0.41], heading: -0.65, scale: 1.05, burrowPitch: 0.22, wall: false, pauseDur: 0.62, strideDur: 1.65, phaseOffset: 2.3 },
  { anchor: [-0.35, 0, 0.40], heading: 2.65, scale: 0.92, burrowPitch: 0, wall: false, pauseDur: 0.95, strideDur: 1.9, phaseOffset: 3.4 },
  { anchor: [-0.45, 0, 0.38], heading: 0.92, scale: 1.16, burrowPitch: 0.18, wall: false, pauseDur: 0.38, strideDur: 1.48, phaseOffset: 4.7 },

  // Cluster 2: Paper-edge margin (1-2 burrowing partially under the paper edge)
  { anchor: [0.16, 0, 0.49], heading: -1.15, scale: 1.08, burrowPitch: 0.24, wall: false, pauseDur: 0.55, strideDur: 1.62, phaseOffset: 0.6 },
  { anchor: [0.21, 0, 0.51], heading: 0.48, scale: 1.14, burrowPitch: 0, wall: false, pauseDur: 0.86, strideDur: 1.82, phaseOffset: 1.9 },
  { anchor: [0.19, 0, 0.46], heading: 2.34, scale: 0.94, burrowPitch: 0.16, wall: false, pauseDur: 0.42, strideDur: 1.52, phaseOffset: 3.1 },
  { anchor: [0.26, 0, 0.48], heading: -2.25, scale: 1.02, burrowPitch: 0, wall: false, pauseDur: 1.05, strideDur: 1.95, phaseOffset: 4.2 },

  // Cluster 3: Cabinet plinth crevice
  { anchor: cabinet(-0.15, 0.032, 0.283), heading: 0.15, scale: 1.08, burrowPitch: 0, wall: true, pauseDur: 0.66, strideDur: 1.7, phaseOffset: 0.9 },
  { anchor: cabinet(-0.11, 0.037, 0.283), heading: -0.45, scale: 0.95, burrowPitch: 0.14, wall: true, pauseDur: 0.92, strideDur: 1.88, phaseOffset: 2.7 },
  { anchor: cabinet(0.08, 0.038, 0.283), heading: 0.32, scale: 1.12, burrowPitch: 0, wall: true, pauseDur: 0.52, strideDur: 1.6, phaseOffset: 4.1 },
];

const MAGGOT_RINGS = 12;
const MAGGOT_SIDES = 8;
const MAGGOT_LEN = 0.032; // slightly larger than real life so clearly legible at 1280x720
const MAGGOT_RADIUS = 0.0050; // ~3.2:1 stubby plump ratio (32mm length : 10mm diameter)

function createMaggotTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  // V = 0 is blunt posterior, V = 1 is pointed anterior head (top in canvas y=0)
  const grad = ctx.createLinearGradient(0, 0, 0, 64);
  grad.addColorStop(0.0, '#f0e2be'); // pale anterior
  grad.addColorStop(0.35, '#efe0b8'); // creamy ivory
  grad.addColorStop(0.75, '#e2ca96'); // pale yellow translucent mid-posterior
  grad.addColorStop(1.0, '#d2b47c'); // slightly warmer blunt posterior
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  // Subtle translucent dorsal gut hint + soft annular creases
  for (let r = 1; r < 11; r++) {
    const y = Math.round((r / 11) * 64);
    ctx.fillStyle = 'rgba(155, 126, 78, 0.22)';
    ctx.fillRect(0, y, 64, 1);
    ctx.fillStyle = 'rgba(255, 248, 224, 0.16)';
    ctx.fillRect(0, y + 1, 64, 1);
  }
  // Tiny dark anterior mouth-hook tip at V -> 1 (y = 0..4)
  ctx.fillStyle = '#2d2218';
  ctx.fillRect(0, 0, 64, 4);
  ctx.fillStyle = '#5c4632';
  ctx.fillRect(0, 4, 64, 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

interface MaggotTemplate {
  baseGeometry: THREE.LatheGeometry;
  baseU: Float32Array;
  baseAngle: Float32Array;
  baseRadius: Float32Array;
}

function buildMaggotTemplate(): MaggotTemplate {
  // Continuous low-poly smooth-shaded LatheGeometry profile:
  // u = 0: blunt truncated posterior; u = 1: pointed/tapered anterior head
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= MAGGOT_RINGS; i++) {
    const u = i / MAGGOT_RINGS;
    let profile: number;
    if (i === 0) {
      profile = 0.08; // blunt truncated posterior cap center
    } else if (i === 1) {
      profile = 0.84; // broad truncated posterior shoulder
    } else if (i === MAGGOT_RINGS) {
      profile = 0.04; // pointed anterior mouth-hook tip
    } else {
      // Plump rear/mid tapering cleanly to pointed anterior
      const taper = Math.pow(1 - Math.pow(u, 1.85), 0.52);
      const fullness = 0.82 + 0.24 * Math.sin(u * Math.PI);
      // Soft shallow annular creases baked into radius profile (NOT separate balls!)
      const crease = 1 - 0.055 * (1 - Math.cos(u * 10 * Math.PI * 2));
      profile = taper * fullness * crease;
    }
    const r = Math.max(0.0002, MAGGOT_RADIUS * profile);
    const y = (u - 0.5) * MAGGOT_LEN;
    pts.push(new THREE.Vector2(r, y));
  }

  const geo = new THREE.LatheGeometry(pts, MAGGOT_SIDES);
  // Rotate so length axis lies along +Z (posterior at -L/2, anterior head at +L/2)
  geo.rotateX(Math.PI / 2);
  geo.computeVertexNormals();

  const pos = geo.attributes.position;
  const count = pos.count;
  const baseU = new Float32Array(count);
  const baseAngle = new Float32Array(count);
  const baseRadius = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    baseU[i] = clamp(vz / MAGGOT_LEN + 0.5, 0, 1);
    baseAngle[i] = Math.atan2(vy, vx);
    baseRadius[i] = Math.hypot(vx, vy);
  }
  return { baseGeometry: geo, baseU, baseAngle, baseRadius };
}

function Maggots({ rim = false, paper }: { rim?: boolean; paper?: PaperSamplerRef }) {
  const pointer = useEcosystemPointer();
  const groupRef = useRef<THREE.Group>(null);
  const meshRefs = useRef<Array<THREE.Mesh | null>>([]);
  const center = useMemo(() => new THREE.Vector3(), []);

  const specs = useMemo<MaggotSpec[]>(() => {
    if (rim) {
      return [
        { anchor: [0, 0.092, 0], heading: 0.4, scale: 0.72, burrowPitch: 0, wall: false, pauseDur: 0.55, strideDur: 1.6, phaseOffset: 0.2 },
        { anchor: [0, 0.092, 0], heading: 3.1, scale: 0.68, burrowPitch: 0, wall: false, pauseDur: 0.85, strideDur: 1.85, phaseOffset: 2.4 },
      ];
    }
    return MAGGOT_CLUSTERS;
  }, [rim]);

  const { template, geometries, material } = useMemo(() => {
    const tpl = buildMaggotTemplate();
    const geos = specs.map(() => tpl.baseGeometry.clone());
    const tex = createMaggotTexture();
    const mat = new THREE.MeshPhysicalMaterial({
      map: tex,
      color: '#f5e8c8',
      roughness: 0.24,
      metalness: 0.02,
      clearcoat: 0.52,
      clearcoatRoughness: 0.2,
      sheen: 0.35,
      sheenColor: new THREE.Color('#fff1cc'),
      transparent: true,
      opacity: 0.94,
      flatShading: false,
    });
    return { template: tpl, geometries: geos, material: mat };
  }, [specs]);

  useEffect(() => () => {
    template.baseGeometry.dispose();
    geometries.forEach((g) => g.dispose());
    material.map?.dispose();
    material.dispose();
  }, [template, geometries, material]);

  const motions = useMemo(() => specs.map((s) => ({
    clock: s.phaseOffset,
    travel: 0,
    curl: 0,
    roll: 0,
    twitchTimer: 0.8 + (s.phaseOffset % 1.7),
    twitchPulse: 0,
  })), [specs]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const parent = groupRef.current;
    if (rim && parent) parent.updateWorldMatrix(true, false);

    const { baseU, baseAngle, baseRadius } = template;

    for (let i = 0; i < specs.length; i++) {
      const mesh = meshRefs.current[i];
      if (!mesh) continue;
      const spec = specs[i];
      const motion = motions[i];

      const cycleLen = spec.strideDur + spec.pauseDur;
      motion.clock += dt * (1 - 0.82 * motion.curl);
      const inCycle = motion.clock % cycleLen;
      const strideT = inCycle < spec.strideDur ? inCycle / spec.strideDur : 1;
      const isPaused = inCycle >= spec.strideDur;

      // Occasional irregular micro-twitch / slight roll during pauses
      motion.twitchTimer -= dt;
      if (motion.twitchTimer <= 0) {
        motion.twitchPulse = 1;
        motion.twitchTimer = 1.1 + ((i * 0.73 + motion.clock * 0.31) % 2.4);
      }
      motion.twitchPulse = damp(motion.twitchPulse, 0, 14, dt);

      // Beat 3 (0.65 -> 0.88): posterior drags forward, advancing bounded travel along heading
      if (!isPaused && strideT > 0.62 && strideT < 0.92 && motion.curl < 0.25) {
        motion.travel += dt * 0.011;
      }
      const crawlOffset = Math.sin(motion.travel * 14 + spec.phaseOffset) * 0.016;
      const heading = spec.heading + Math.sin(motion.travel * 5 + i) * 0.14;
      const [ax, ay, az] = spec.anchor;
      const wx = ax + Math.sin(heading) * crawlOffset;
      const wz = az + Math.cos(heading) * crawlOffset;

      if (rim && parent) {
        const a = spec.heading + motion.travel * 0.45;
        center.set(Math.cos(a) * 0.044, 0.092, Math.sin(a) * 0.044).applyMatrix4(parent.matrixWorld);
      } else if (spec.wall) {
        center.set(wx, ay + Math.cos(heading) * crawlOffset * 0.4, az);
      } else {
        const baseY = paper ? deskInsectY(paper, wx, wz) : DESK_TOP_Y + 0.004;
        center.set(wx, baseY, wz);
      }

      const near = pointerProximity(pointer, center, 0.082);
      motion.curl = damp(motion.curl, near > 0 ? 0.6 + 0.4 * near : 0, near > 0 ? 22 : 2.0, dt);

      // Position & orient whole continuous larva
      if (rim) {
        const a = spec.heading + motion.travel * 0.45;
        mesh.position.set(Math.cos(a) * 0.044, 0.092 + 0.0022, Math.sin(a) * 0.044);
        mesh.rotation.set(0, -a, motion.roll);
      } else if (spec.wall) {
        mesh.position.set(wx, ay + Math.sin(motion.travel * 6 + i) * 0.004, az + 0.0036);
        mesh.rotation.set(-0.08 + spec.burrowPitch, 0.08, heading * 0.35 + motion.roll);
      } else {
        const groundY = (paper ? deskInsectY(paper, wx, wz) : DESK_TOP_Y + 0.004) + MAGGOT_RADIUS * spec.scale * 0.68;
        mesh.position.set(wx, groundY - spec.burrowPitch * 0.005, wz);
        motion.roll = damp(
          motion.roll,
          motion.twitchPulse * (i % 2 === 0 ? 0.38 : -0.38) + motion.curl * 0.25,
          12,
          dt
        );
        mesh.rotation.set(spec.burrowPitch, heading, motion.roll);
      }
      mesh.scale.setScalar(spec.scale);

      // 4-Beat Longitudinal Peristaltic Vertex Deformation (ZERO sinusoidal snake wiggle!)
      const geo = geometries[i];
      const pos = geo.attributes.position;
      const vCount = pos.count;

      // Beat 1 (0..0.28): anterior stretches forward & probes slightly
      const probeEnv = !isPaused && strideT < 0.34 ? Math.sin((strideT / 0.34) * Math.PI) : 0;
      // Beat 2 (0.24..0.72): compression wave travels front (u=0.92) -> back (u=0.12)
      const waveActive = !isPaused && strideT >= 0.2 && strideT <= 0.78;
      const waveT = waveActive ? (strideT - 0.2) / 0.58 : 0;
      const waveCenter = 0.92 - waveT * 0.80;
      const waveStrength = waveActive ? Math.sin(waveT * Math.PI) : 0;
      // Beat 3 (0.62..0.92): posterior contracts forward along travel axis
      const rearDrag = !isPaused && strideT >= 0.6 && strideT <= 0.94
        ? Math.sin(((strideT - 0.6) / 0.34) * Math.PI)
        : 0;

      const curlAmt = motion.curl;
      const twitch = motion.twitchPulse * 0.0022;

      for (let v = 0; v < vCount; v++) {
        const u = baseU[v];
        const ang = baseAngle[v];
        const r0 = baseRadius[v];

        // Longitudinal peristaltic compression/extension along Z
        const distToWave = u - waveCenter;
        const waveBell = Math.exp(-(distToWave * distToWave) / 0.032) * waveStrength;

        let z = (u - 0.5) * MAGGOT_LEN;
        // Anterior extension during Beat 1
        z += probeEnv * Math.pow(u, 2.2) * MAGGOT_LEN * 0.24;
        // Posterior pull-up during Beat 3
        z += rearDrag * Math.pow(1 - u, 2.0) * MAGGOT_LEN * 0.20;
        // Local axial bunching around compression wave
        z -= distToWave * waveBell * MAGGOT_LEN * 0.14;

        // Radius thickens under the peristaltic compression wave, thins slightly when stretching
        const radScale = 1 + waveBell * 0.26 - probeEnv * Math.pow(u, 2) * 0.12;
        const r = r0 * radScale;

        let x = Math.cos(ang) * r;
        let y = Math.sin(ang) * r;

        // Subtle mid-body vertical arch as compression wave passes
        y += waveBell * 0.0024 * Math.sin(u * Math.PI);
        // Subtle anterior probe lift/sniff during Beat 1
        y += probeEnv * Math.pow(u, 2.6) * 0.0018;
        x += (probeEnv * Math.sin(motion.clock * 5 + i) * 0.0015 + twitch) * Math.pow(u, 2.4);

        // Cursor-flinch protective C-curl (tight horizontal arc)
        if (curlAmt > 0.005) {
          const arcAngle = (u - 0.5) * curlAmt * 3.1;
          const arcR = MAGGOT_LEN / Math.max(0.5, curlAmt * 3.2);
          const curledZ = Math.sin(arcAngle) * arcR;
          const curledX = (1 - Math.cos(arcAngle)) * arcR * (i % 2 === 0 ? 1 : -1);
          z = THREE.MathUtils.lerp(z, curledZ, curlAmt * 0.85);
          x += curledX * curlAmt * 0.72;
          y += (1 - Math.cos(arcAngle)) * 0.0022 * curlAmt;
        }

        pos.setXYZ(v, x, y, z);
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    }
  });

  return (
    <group ref={groupRef}>
      {specs.map((_, i) => (
        <mesh
          key={i}
          ref={(el) => {
            meshRefs.current[i] = el;
          }}
          geometry={geometries[i]}
          material={material}
          frustumCulled={false}
          castShadow={false}
          raycast={noRaycast}
        />
      ))}
    </group>
  );
}

const butterflyRoutes: Position[][] = [
  [[-.70, 1.19, .29], [-.77, 1.27, .37], [-.69, 1.38, .28], [-.63, 1.25, .25]],
  [[-.46, .99, .47], [-.56, 1.06, .43], [-.59, 1.12, .40], [-.54, .99, .52]],
  [[-.31, .91, .56], [-.19, .92, .51], [-.13, .97, .58], [-.24, .99, .63]],
  [[.35, .91, .55], [.49, .97, .57], [.61, .94, .57], [.53, .89, .61]],
  [[.67, 1.11, .13], [.73, 1.20, .16], [.78, 1.34, .14], [.65, 1.26, .22]],
];

const flyRoutes: Position[][] = [
  [[-0.575, 1.184, 0.045], [-0.61, 1.116, -0.151], [-0.71, 1.086, -0.259],
    [-0.81, 1.124, -0.177], [-0.76, 1.173, 0.018]],
  [[-0.73, 1.32, 0.034], [-0.63, 1.398, -0.024], [-0.56, 1.57, -0.065],
    [-0.35, 1.676, -0.102], [-0.29, 1.596, -0.135], [-0.28, 1.624, -0.151],
    [-0.24, 1.683, -0.14], [-0.49, 1.648, 0.02], [-0.65, 1.51, 0.04]],
  [[0.62, 1.19, 0.11], [0.64, 1.41, -0.041], [0.58, 1.597, -0.123],
    [0.36, 1.683, -0.16], [0.31, 1.596, -0.191], [0.30, 1.624, -0.214],
    [0.27, 1.676, -0.27], [0.56, 1.706, -0.21], [0.72, 1.45, 0.01]],
];

const flyPerches: Position[] = [cabinet(-.18, 1.285, .25), [-.761, .769, .636]];
const mothPerches: Position[] = [
  crtPerch(.394, -.117), cabinet(.176, 1.283, .264),
];

function paintWing(ctx: CanvasRenderingContext2D, butterfly: boolean) {
  const gradient = ctx.createLinearGradient(1, 55, 64, 18);
  gradient.addColorStop(0, butterfly ? '#713c43' : '#65535caa');
  gradient.addColorStop(0.37, butterfly ? '#f6c49a' : '#b3cd9c88');
  gradient.addColorStop(0.73, butterfly ? '#df8899da' : '#a6dadd6d');
  gradient.addColorStop(1, butterfly ? '#4f263ba8' : '#eadac66b');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 9; i++) {
    const y = 4 + i * 7.1;
    ctx.strokeStyle = butterfly ? '#6c29499c' : '#536f768a';
    ctx.lineWidth = i === 4 ? 1.5 : 0.75;
    ctx.beginPath();
    ctx.moveTo(0, 32);
    ctx.quadraticCurveTo(34, y + (i - 4) * 3, 64, y);
    ctx.stroke();
  }
  if (butterfly) {
    ctx.fillStyle = '#702c507a';
    ctx.beginPath();
    ctx.ellipse(43, 18, 8, 10, -0.58, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffd8a5a0';
    ctx.beginPath();
    ctx.ellipse(43, 18, 4, 5, -0.58, 0, TAU);
    ctx.fill();
  }
}

function makeButterflyMotion(index: number) {
  return {
    away: new THREE.Vector3(), offset: new THREE.Vector3(), age: Infinity, alarm: false,
    flutter: 0, wingPhase: index * 1.67,
  };
}

function scatterButterfly(pointer: EcosystemPointer, point: THREE.Vector3, motion: ReturnType<typeof makeButterflyMotion>,
  scratch: THREE.Vector3, index: number, delta: number, large = false, perched = false) {
  const { away, offset } = motion;
  const near = pointerProximity(pointer, point, large ? .26 : .13) > 0;
  if (near && !motion.alarm && motion.age > .85) {
    motion.alarm = true;
    motion.age = 0;
    pointer.ray.closestPointToPoint(point, away);
    away.subVectors(point, away);
    const side = Math.abs(away.x) > .006 ? Math.sign(away.x) : index % 2 ? 1 : -1;
    away.set(side * (perched ? .06 : large ? .19 : .12),
      perched ? .13 : (Math.sign(away.y) || 1) * (large ? .11 : .087), 0);
  }
  if (!near) motion.alarm = false;
  motion.age += delta;
  const burst = 1 - smoothstep(motion.age, .17, .49);
  const lift = perched ? (1 - smoothstep(motion.age, .55, 1.1)) * .42 : 0;
  const strength = Math.max(burst, near ? .53 : lift);
  offset.x = damp(offset.x, away.x * strength, strength > .5 ? (perched ? 5 : 12) : 2.1, delta);
  offset.y = damp(offset.y, away.y * strength, strength > .5 ? 12 : 2.1, delta);
  motion.flutter = damp(motion.flutter, Math.max(burst, offset.length() * 2), burst > .2 ? 24 : 3.4, delta);
  motion.wingPhase += delta * (21 + index + motion.flutter * 59);
  if (offset.lengthSq() < 1e-8) return;
  // Ease the excursion out near the edge, leaving the original orbit intact.
  scratch.copy(point).add(offset).applyMatrix4(pointer.viewProjection);
  if (scratch.z > -1 && scratch.z < 1) {
    const safeWeight = 1 - smoothstep(Math.max(Math.abs(scratch.x), Math.abs(scratch.y)), .87, .96);
    point.addScaledVector(offset, safeWeight);
  }
}

function FlyingInsects({ butterflies = false, includeFlight = true }: { butterflies?: boolean; includeFlight?: boolean }) {
  const paint = useMemo(() => (ctx: CanvasRenderingContext2D) => paintWing(ctx, butterflies), [butterflies]);
  const map = useCanvasTexture(64, paint);
  const bodies = useRef<THREE.InstancedMesh>(null);
  const wings = useRef<THREE.InstancedMesh>(null);
  const pointer = useEcosystemPointer();
  const pose = useMemo(() => ({
    root: new THREE.Object3D(), part: new THREE.Object3D(), tangent: new THREE.Vector3(), matrix: new THREE.Matrix4(),
    safePoint: new THREE.Vector3(),
  }), []);
  const routes = useMemo(() => (butterflies ? butterflyRoutes : flyRoutes).map(points =>
    new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)), true)), [butterflies]);
  const wing = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.bezierCurveTo(0.31, 0.09, 0.65, 0.59, 0.87, 0.52);
    shape.quadraticCurveTo(1.11, 0.32, 0.83, -0.048);
    if (butterflies) {
      shape.quadraticCurveTo(0.67, -0.051, 0.77, -0.24);
      shape.quadraticCurveTo(0.58, -0.53, 0.29, -0.32);
    }
    shape.quadraticCurveTo(0.18, -0.22, 0, 0);
    const geometry = new THREE.ShapeGeometry(shape, 5);
    const uv = geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, (uv.getY(i) + 0.4) / 0.96);
    geometry.rotateX(Math.PI / 2);
    return geometry;
  }, [butterflies]);
  useEffect(() => () => wing.dispose(), [wing]);
  const perches = butterflies ? bloomPerches : flyPerches;
  const airborne = includeFlight ? (butterflies ? 2 : 5) : 0;
  const count = airborne + perches.length;
  const motion = useMemo(() => Array.from({ length: 2 + bloomPerches.length }, (_, i) => makeButterflyMotion(i)), []);
  useFrame(({ clock }, delta) => {
    if (!bodies.current || !wings.current) return;
    const bodyMesh = bodies.current;
    const wingMesh = wings.current;
    const { root, part, tangent, matrix, safePoint } = pose;
    const t = clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      const perch = perches[i - airborne];
      const flight = motion[perch ? 2 + i - airborne : i];
      const routeIndex = i % routes.length;
      const circuit = routes[routeIndex];
      const speed = butterflies ? 0.094 + i * 0.009 : routeIndex === 0 ? 0.48 : 0.26;
      let progress = (t * speed + i * 0.371) % 1;
      let landed = false;
      if (!butterflies && routeIndex > 0) {
        // The consecutive points on the top bezel form a dwell interval.
        const dwellStart = 4 / 9;
        const dwellEnd = dwellStart + 0.19;
        landed = progress >= dwellStart && progress <= dwellEnd;
        progress = landed ? dwellStart : progress > dwellEnd
          ? dwellStart + (progress - dwellEnd) * (1 - dwellStart) / (1 - dwellEnd) : progress;
      }
      circuit.getPoint(progress, root.position);
      circuit.getTangent(progress, tangent);
      const aboveCasing = !butterflies && Math.abs(root.position.x) < 0.558
        && root.position.z < -0.052 && root.position.z > -0.62;
      if (aboveCasing && !landed && routeIndex !== 0) {
        const sideClearance = 1 - THREE.MathUtils.smoothstep(Math.abs(root.position.x), 0.51, 0.558);
        const frontClearance = 1 - THREE.MathUtils.smoothstep(root.position.z, -0.087, -0.052);
        const top = 1.591 + 0.6 * crtShellRidge(root.position.x, 1, root.position.z + 0.24, false);
        const minHeight = top + 0.0112;
        root.position.y += Math.max(0, minHeight - root.position.y) * sideClearance * frontClearance;
      }
      const bodySize = butterflies ? 0.0062 + i % 3 * 0.00075 : 0.0039 + i % 3 * 0.00035;
      if (landed) {
        root.position.y = 1.591 + 0.6 * crtShellRidge(root.position.x, 1, root.position.z + 0.24, false)
          + bodySize * 0.54;
      }
      const bank = butterflies ? 0.25 * Math.sin(t * 2.4 + i) : 0.14 * Math.sin(t * 21 + i);
      root.rotation.set(landed ? 0 : -tangent.y * 0.35, Math.atan2(tangent.x, tangent.z), landed ? 0 : bank);
      if (!landed && routeIndex === 0 && !butterflies) root.position.y += 0.009 * Math.sin(t * 20 + i);
      if (perch) {
        root.position.set(perch[0], perch[1] + bodySize * .54, perch[2]);
        root.rotation.set(0, i * 1.7 + .21 * Math.sin(t * 1.5 + i), 0);
      }
      if (butterflies) {
        scatterButterfly(pointer, root.position, flight, safePoint, i, Math.min(delta, .05), false, Boolean(perch));
        root.rotation.z += flight.flutter * .49 * Math.sin(t * 22 + i * 2);
      }
      root.updateMatrix();
      for (let j = 0; j < 3; j++) {
        part.rotation.set(0, 0, 0);
        part.position.set(0, 0, (1 - j) * bodySize * 0.7);
        part.scale.set(bodySize * (j === 1 ? 0.53 : 0.45), bodySize * 0.46, bodySize * (j === 2 ? 0.8 : 0.57));
        part.updateMatrix();
        bodyMesh.setMatrixAt(i * 3 + j, matrix.multiplyMatrices(root.matrix, part.matrix));
      }
      for (let j = 0; j < 2; j++) {
        const span = butterflies ? .049 + i % 3 * .007 : .014;
        const phase = butterflies ? flight.wingPhase : t * (118 + i * 3) + i * 1.67;
        const lift = butterflies ? Math.sin(phase) * (0.84 + 0.24 * Math.cos(t * 2.9 + i)) : 0.56 * Math.sin(phase);
        const groom = Math.max(0, Math.sin(t * 1.27 + i * 2)) ** 9;
        const fold = (landed || perch) && !butterflies ? (j ? -.8 : .8) : 0;
        const stroke = perch
          ? butterflies ? THREE.MathUtils.lerp(.48 + .66 * groom * Math.sin(phase), lift, clamp(flight.flutter * 1.5, 0, 1))
            : .11 + .35 * groom * Math.abs(Math.sin(t * 26 + j))
          : landed ? .10 : aboveCasing && root.position.y < 1.62 ? Math.max(0, lift) : lift;
        // Mirroring around Y preserves the vertical component of both wing strokes.
        part.rotation.set(0, (j ? Math.PI : 0) + fold, stroke * (j ? 0.94 : 1), 'YXZ');
        part.position.set(0, bodySize * 0.08, 0);
        part.scale.set(span, span, span * (butterflies ? 1 : 0.74));
        part.updateMatrix();
        wingMesh.setMatrixAt(i * 2 + j, matrix.multiplyMatrices(root.matrix, part.matrix));
      }
    }
    bodyMesh.instanceMatrix.needsUpdate = true;
    wingMesh.instanceMatrix.needsUpdate = true;
  });
  return <>
    <instancedMesh ref={bodies} args={[undefined, undefined, count * 3]} frustumCulled={false} raycast={noRaycast} castShadow={false}>
      <sphereGeometry args={[1, 7, 4]} />
      <meshPhysicalMaterial color={butterflies ? '#81515a' : '#3f4942'} metalness={0.35} roughness={0.29} iridescence={0.3} />
    </instancedMesh>
    <instancedMesh ref={wings} args={[undefined, undefined, count * 2]} geometry={wing} frustumCulled={false} raycast={noRaycast} castShadow={false}>
      <meshPhysicalMaterial map={map} side={THREE.DoubleSide} roughness={0.37} iridescence={0.77}
        emissive={butterflies ? "#ce8d68" : "#000000"} emissiveMap={map} emissiveIntensity={butterflies ? .44 : 0}
        iridescenceIOR={1.48} transparent forceSinglePass depthWrite={false} flatShading={false} />
    </instancedMesh>
  </>;
}

const SPORE_COUNT = 46;
function LampSpores() {
  const particles = useMemo(() => new Float32Array(SPORE_COUNT * 3), []);
  const points = useRef<THREE.Points>(null);
  useFrame(({ clock }) => {
    const positions = points.current?.geometry.attributes.position;
    if (!positions) return;
    for (let i = 0; i < SPORE_COUNT; i++) {
      const t = clock.elapsedTime;
      const rise = (i * 0.618 + t * (0.07 + i % 7 * 0.006)) % 1;
      const angle = i * 2.399 + t * 0.73;
      const radial = (0.10 + 0.15 * rise) * (0.33 + i % 6 / 9);
      // The beam opens below the lamp mouth and toward the blotter.
      positions.setXYZ(i, -0.65 + (1 - rise) * 0.31 + radial * Math.cos(angle),
        0.794 + rise * 0.387, 0.06 - rise * 0.16 + radial * Math.sin(angle) * 0.63);
    }
    positions.needsUpdate = true;
  });
  return <points ref={points} frustumCulled={false} raycast={noRaycast}>
    <bufferGeometry>
      <bufferAttribute attach="attributes-position" args={[particles, 3]} />
    </bufferGeometry>
    <pointsMaterial color="#fad681" size={0.0055} opacity={0.71} transparent depthWrite={false}
      blending={THREE.AdditiveBlending} />
  </points>;
}

function paintDampRing(ctx: CanvasRenderingContext2D) {
  const gradient = ctx.createRadialGradient(32, 32, 3, 32, 32, 31);
  gradient.addColorStop(0, '#1f141000');
  gradient.addColorStop(0.54, '#22161399');
  gradient.addColorStop(0.72, '#150b0bcb');
  gradient.addColorStop(1, '#14090a00');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
}

function SeepageRings() {
  const map = useCanvasTexture(64, paintDampRing);
  return <>
    {([[-1.27, 0.001, 0.252], [-1.08, 0.0013, 0.235]] as Position[]).map((position, i) =>
      <mesh key={i} position={position} rotation={[-Math.PI / 2, 0, i * 0.77]} raycast={noRaycast} receiveShadow>
        <planeGeometry args={[0.24 - i * 0.057, 0.15]} />
        <meshStandardMaterial map={map} opacity={0.53} transparent depthWrite={false} roughness={0.48} />
      </mesh>)}
  </>;
}

type Colony = {
  anchor: Position;
  tip: Position;
  radius: number;
  flower?: { rotation: Position; size: number };
};

// Rear colonies climb the camera-facing partition rails. Foreground colonies sit on
// the outer cabinet stiles, above the CRT bezel or below the front edge of the desk.
const rearColonies: Colony[] = [
  { anchor: [-.99, 1.38, -.778], tip: [-.99, 1.66, -.68], radius: .104,
    flower: { rotation: [1.15, .2, -.23], size: .156 } },
  { anchor: [-.28, 1.78, -.775], tip: [-.39, 1.71, -.72], radius: .078,
    flower: { rotation: [1.12, -.34, .21], size: .111 } },
  { anchor: [1.15, 1.76, -.776], tip: [1.08, 1.65, -.69], radius: .098,
    flower: { rotation: [1.30, -.36, -.42], size: .143 } },
  { anchor: [1.15, 1.44, -.777], tip: [1.11, 1.48, -.65], radius: .079 },
  { anchor: [1.15, 1.26, -.777], tip: [1.17, 1.19, -.69], radius: .061 },
];
const foregroundColonies: Colony[] = [
  { anchor: cabinet(.25, 1.26, .16), tip: cabinet(.24, 1.34, .23), radius: .061 },
  { anchor: cabinet(.25, .87, .14), tip: cabinet(.29, .90, .21), radius: .047 },
  { anchor: [-.48, 1.575, -.20], tip: [-.432, 1.67, -.168], radius: .051,
    flower: { rotation: [1.01, .38, -.24], size: .136 } },
  { anchor: [.483, 1.59, -.32], tip: [.51, 1.651, -.28], radius: .047 },
  { anchor: [-.845, 1.12, -.444], tip: [-.868, 1.17, -.434], radius: .034 },
  { anchor: [-.822, .739, .62], tip: [-.773, .699, .675], radius: .057 },
  { anchor: [1.015, .754, .579], tip: [.995, .724, .564], radius: .037,
    flower: { rotation: [1.17, -.38, -.59], size: .086 } },
  { anchor: [1.118, .742, -.34], tip: [1.16, .745, -.36], radius: .057 },
];
const colonies = [...rearColonies, ...foregroundColonies];
const bloomFlankColonies: Colony[] = [
  { anchor: [-1.79, 1.46, -1.56], tip: [-1.66, 1.55, -1.40], radius: .098,
    flower: { rotation: [1.40, -.32, -.25], size: .216 } },
  { anchor: [-1.74, 1.04, -1.51], tip: [-1.79, 1.15, -1.37], radius: .071,
    flower: { rotation: [1.10, -.30, .38], size: .143 } },
  { anchor: [1.49, 1.36, -1.50], tip: [1.35, 1.49, -1.37], radius: .096,
    flower: { rotation: [1.33, .24, .39], size: .232 } },
  { anchor: [1.53, .73, -1.49], tip: [1.42, .89, -1.35], radius: .073,
    flower: { rotation: [1.21, .35, -.33], size: .159 } },
  // Left & right side-room wall blooms (multi-scale room engulfment)
  { anchor: [-2.22, 1.72, -.72], tip: [-1.96, 1.80, -.58], radius: .108,
    flower: { rotation: [1.18, -.92, -.28], size: .245 } },
  { anchor: [-2.22, 1.16, -.18], tip: [-2.02, 1.22, -.12], radius: .086,
    flower: { rotation: [1.05, -1.08, .22], size: .192 } },
  { anchor: [2.32, 1.68, -.68], tip: [2.04, 1.76, -.54], radius: .112,
    flower: { rotation: [1.22, .94, .28], size: .252 } },
  { anchor: [2.32, 1.08, -.16], tip: [2.08, 1.16, -.08], radius: .088,
    flower: { rotation: [1.08, 1.06, -.24], size: .196 } },
];
const bloomColonies = [...colonies, ...bloomFlankColonies];

function colonyStrands(bloom: boolean): Strand[] {
  const rind = bloom ? 'root' : 'fascia';
  const fiber = bloom ? 'velvet' : 'bone';
  const rails: Position[][] = [
    [[-.99, 1.27, -.79], [-1.01, 1.41, -.775], [-.972, 1.62, -.765], [-1, 1.75, -.769],
      [-.81, 1.79, -.777], [-.57, 1.776, -.773], [-.285, 1.785, -.78]],
    [[.41, 1.79, -.772], [.62, 1.775, -.766], [.90, 1.79, -.773], [1.145, 1.77, -.779],
      [1.159, 1.69, -.769], [1.123, 1.57, -.778], [1.164, 1.37, -.771], [1.133, 1.245, -.774]],
    [[1.145, 1.77, -.779], [1.034, 1.75, -.764], [.99, 1.69, -.713], [1.018, 1.59, -.679],
      [.989, 1.54, -.664], [.959, 1.579, -.66]],
    [cabinet(.12, 1.284, .20), cabinet(.19, 1.285, .235), cabinet(.22, 1.284, .257),
      cabinet(.25, 1.268, .235)],
  ];
  const branches = (bloom ? bloomColonies : colonies).flatMap(({ anchor, tip: [x, y, z], radius }, i) => {
    const [ax, ay, az] = anchor;
    const side = i % 2 ? -1 : 1;
    const drop = az > .60 && ay < .76 ? 1 : i < rearColonies.length ? -1 : Math.sign(y - ay);
    const bend = (i < rearColonies.length ? .59 : .28) * radius * side;
    const middle: Position = [(ax + x) / 2 + bend, (ay + y) / 2, (az + z) / 2 + radius * .43];
    return [
      { points: [anchor, middle, [x, y, z]], radius: radius * .29, ribs: 7, material: rind },
      ...(i % 3 ? [1, 2] : [1, 2, 3]).map((branch): Strand => {
        const angle = i * 2.41 + branch * 2.1;
        const reach = radius * (.94 + branch * .19 + .24 * Math.sin(angle));
        const across = Math.cos(angle) * reach;
        const drift = drop * reach * (.65 + Math.sin(angle) * .32);
        const curl = Math.sin(angle * 2) * radius * .31;
        return {
          points: [
            branch === 1 ? anchor : middle,
            [x + across * .48 - curl, y + drift * .36, z + radius * .34],
            [x + across, y + drift * .73, z + radius * .25],
            [x + across + curl, y + drift * (bloom ? .83 : 1.31), z + radius * .05],
            [x + across * .59 + curl, y + drift * (bloom ? .61 : 1.36), z - radius * .21],
          ],
          radius: radius * (.116 - branch * .018), ribs: bloom ? 5 : 8, material: branch === 1 ? rind : fiber,
        };
      }),
    ] satisfies Strand[];
  });
  return [...rails.map((points, i): Strand => ({
    points, material: i === 2 ? fiber : rind, radius: (bloom ? .023 : .028) - i * .0024, ribs: 17 + i * 3,
  })), ...branches];
}

type TissueInstance = { position: Position; scale: Position; rotation: Position; tint?: THREE.Color };

function useInstancePlacement(instances: TissueInstance[]) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const target = mesh.current;
    if (!target) return;
    const pose = new THREE.Object3D();
    instances.forEach(({ position, scale, rotation, tint }, i) => {
      pose.position.set(...position);
      pose.scale.set(...scale);
      pose.rotation.set(...rotation);
      pose.updateMatrix();
      target.setMatrixAt(i, pose.matrix);
      if (tint) target.setColorAt(i, tint);
    });
    target.instanceMatrix.needsUpdate = true;
    if (target.instanceColor) target.instanceColor.needsUpdate = true;
    target.computeBoundingSphere();
  }, [instances]);
  return mesh;
}

function TissueBatch({ instances, geometry, material, reactive = false }: {
  instances: TissueInstance[]; geometry: THREE.BufferGeometry; material: THREE.Material; reactive?: boolean;
}) {
  const mesh = useInstancePlacement(instances);
  const pointer = useEcosystemPointer();
  const pose = useMemo(() => new THREE.Object3D(), []);
  const motions = useMemo(() => reactive ? instances.map(() => ({ near: false, age: Infinity })) : [], [instances, reactive]);
  useFrame(({ clock }, delta) => {
    const target = mesh.current;
    if (!reactive || !target) return;
    let changed = false;
    for (let i = 0; i < instances.length; i++) {
      const { position, scale, rotation } = instances[i];
      const motion = motions[i];
      pose.position.set(...position);
      const near = pointerProximity(pointer, pose.position, Math.max(motion.near ? .2 : .17, scale[0] + .095)) > 0;
      if (motion.age > 1.14 && (!near || motion.near)) {
        motion.near = near;
        continue;
      }
      const beat = startledThrob(motion, near, delta);
      const shudder = wetShudder(motion.age, clock.elapsedTime + i * 1.6);
      pose.rotation.set(rotation[0] + shudder, rotation[1], rotation[2] + shudder * .6);
      pose.scale.set(scale[0] * (1 + .7 * beat), scale[1] * (1 + beat), scale[2] * (1 + .83 * beat));
      pose.updateMatrix();
      target.setMatrixAt(i, pose.matrix);
      changed = true;
    }
    if (changed) target.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={mesh} args={[geometry, material, instances.length]} raycast={noRaycast}
    frustumCulled={!reactive} instanceMatrix-usage={reactive ? THREE.DynamicDrawUsage : THREE.StaticDrawUsage} />;
}

function paintPores(ctx: CanvasRenderingContext2D) {
  const base = ctx.createLinearGradient(0, 0, 64, 128);
  base.addColorStop(0, '#c48b62');
  base.addColorStop(.38, '#7a5040');
  base.addColorStop(1, '#361d24');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 128, 128);
  paintGrain(ctx, 128);
  for (let i = 0; i < 38; i++) {
    const x = 8 + i * 43 % 112;
    const y = 14 + i * 71 % 100;
    const rx = 1 + i % 4;
    const ry = rx * (1.2 + i % 3 * .29);
    const angle = Math.sin(i * 1.7) * .55;
    ctx.fillStyle = '#d29a76';
    ctx.beginPath();
    ctx.ellipse(x, y + 1.4, rx + 1.5, ry + 1.5, angle, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#221d1b';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, angle, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#130e13';
    ctx.fillRect(x - rx * .55, y - ry * .45, rx, ry * .66);
  }
}

function ColonyTissue({ bloom, materials }: { bloom: boolean; materials: TissueMaterials }) {
  const map = useCanvasTexture(128, paintPores);
  const { lobe, polyp, organMaterial, budMaterial } = useMemo(() => {
    const lobe = new THREE.SphereGeometry(1, 13, 10);
    const vertices = lobe.attributes.position;
    for (let i = 0; i < vertices.count; i++) {
      const x = vertices.getX(i), y = vertices.getY(i), z = vertices.getZ(i);
      const deformation = 1 + .14 * Math.sin(x * 9 + y * 3) * Math.cos(z * 8 + y * 4) + y * .16;
      vertices.setXYZ(i, x * deformation, y, z * deformation);
    }
    lobe.computeVertexNormals();
    bakeOrganicAO(lobe, [0, 0, 0], point => (point.y + 1) * .07, (_u, v) => v, bloom);
    const organMaterial = bloom ? materials.velvet.clone() : new THREE.MeshStandardMaterial({
      map, roughness: .48, emissive: '#b37e69', emissiveMap: map, emissiveIntensity: .44,
    });
    const budMaterial = (bloom ? materials.corolla : materials.fascia).clone();
    organMaterial.vertexColors = budMaterial.vertexColors = true;
    return { lobe, polyp: new THREE.IcosahedronGeometry(1, 0), organMaterial, budMaterial };
  }, [bloom, map, materials]);
  useEffect(() => () => {
    lobe.dispose();
    polyp.dispose();
    organMaterial.dispose();
    budMaterial.dispose();
  }, [lobe, polyp, organMaterial, budMaterial]);
  const { organs, buds, polyps } = useMemo(() => {
    const organs: TissueInstance[] = [], buds: TissueInstance[] = [], polyps: TissueInstance[] = [];
    (bloom ? bloomColonies : colonies).forEach(({ anchor, tip: [x, y, z], radius }, i) => {
      const small = i >= rearColonies.length;
      const tint = new THREE.Color(bloom ? '#ffb9ad' : '#e2c2a3').multiplyScalar(.94 + .06 * Math.sin(i * 2.4));
      organs.push({
        position: [x, y, z], rotation: [.33 * Math.sin(i), i * .97, .52 * Math.cos(i)],
        scale: [radius * (small ? .64 : .78), radius * (small ? .75 : 1.08), radius * .52], tint,
      });
      for (let j = 0; j < 5; j++) {
        const bearing = i * 1.53 + j * 2.4;
        const radial = radius * (.48 + j * .115);
        const size = radius * (.46 - j * .039);
        buds.push({
          position: [x + Math.cos(bearing) * radial, y + Math.sin(bearing) * radial, z + radius * (.26 - j * .07)],
          rotation: [.44 * Math.sin(bearing), j * 1.7, -Math.cos(bearing) * .9],
          scale: [size * .81, size * (bloom ? 1.38 : 1.16), size],
          tint: new THREE.Color(bloom ? (j % 3 ? '#fbd7c1' : '#df8a9e') : (j % 3 ? '#c99d92' : '#f6c2a0')),
        });
      }
      for (let j = 0; j < 13; j++) {
        const bearing = i * 2.4 + j * 2.4;
        const travel = (j % 6) / 6;
        const spread = .37 + j % 4 * .23;
        const size = radius * (.055 + j % 4 * .018);
        polyps.push({
          position: [THREE.MathUtils.lerp(x, anchor[0], travel) + Math.cos(bearing) * radius * spread,
            THREE.MathUtils.lerp(y, anchor[1], travel) + Math.sin(bearing) * radius * spread,
            THREE.MathUtils.lerp(z, anchor[2], travel) + radius * (.34 + j % 4 * .063)],
          rotation: [j * .52, i, bearing], scale: [size, size * 1.47, size * .85],
          tint: new THREE.Color(bloom ? (j % 4 ? '#ffe2bd' : '#e9839c') : (j % 4 ? '#cda88a' : '#8f5850')),
        });
      }
    });
    return { organs, buds, polyps };
  }, [bloom]);
  return <>
    <TissueBatch instances={organs} geometry={lobe} material={organMaterial} reactive={!bloom} />
    <TissueBatch instances={buds} geometry={lobe} material={budMaterial} reactive={!bloom} />
    <TissueBatch instances={polyps} geometry={polyp} material={bloom ? materials.root : materials.bone} />
  </>;
}

const starFlowers = bloomColonies.flatMap(({ tip, flower }) => flower ? [{ ...flower, tip }] : []);
const starPetalCount = 6;
const bloomPerches = [...mothPerches, ...[0, 2, 3].map(i => {
  const { tip, size, rotation } = starFlowers[i];
  const offset = new THREE.Vector3(0, size * .57, size * .34);
  offset.applyEuler(new THREE.Euler(...rotation));
  return offset.add(new THREE.Vector3(...tip)).toArray();
})];

function StarFlowers({ materials }: { materials: TissueMaterials }) {
  const outer = useRef<THREE.InstancedMesh>(null);
  const membranes = useRef<THREE.InstancedMesh>(null);
  const hearts = useRef<THREE.InstancedMesh>(null);
  const pointer = useEcosystemPointer();
  const petalMaterials = useMemo(() => [materials.corolla, materials.petal].map(material => {
    const shaded = material.clone();
    shaded.vertexColors = true;
    return shaded;
  }), [materials]);
  useEffect(() => () => petalMaterials.forEach(material => material.dispose()), [petalMaterials]);
  const { petal, center, pose, matrix, mounts, offset, inverse } = useMemo(() => {
    const petal = new THREE.PlaneGeometry(1, 1, 6, 10);
    const vertices = petal.attributes.position;
    const uv = petal.attributes.uv;
    for (let i = 0; i < vertices.count; i++) {
      const u = uv.getX(i) * 2 - 1, v = uv.getY(i);
      const width = Math.sin(Math.PI * v ** .72) * (.34 + .06 * Math.sin(v * 18));
      vertices.setXYZ(i, u * width + .16 * v ** 2,
        Math.sin(Math.PI * v * 1.4) * .29 - u * u * width * .52 + .075 * Math.cos(u * 12) * v,
        .09 + v * .98 - u * u * width * .32);
    }
    petal.computeVertexNormals();
    bakePetalAO(petal);
    const mounts = starFlowers.map(({ tip, size, rotation }) => {
      const mount = new THREE.Object3D();
      mount.position.set(...tip);
      mount.rotation.set(...rotation);
      mount.scale.setScalar(size);
      return { mount, rest: mount.quaternion.clone(), lean: new THREE.Vector3() };
    });
    return { petal, center: new THREE.SphereGeometry(1, 10, 7),
      pose: new THREE.Object3D(), matrix: new THREE.Matrix4(), mounts,
      offset: new THREE.Vector3(), inverse: new THREE.Quaternion() };
  }, []);
  useEffect(() => () => { petal.dispose(); center.dispose(); }, [petal, center]);
  useFrame(({ clock }, delta) => {
    const outside = outer.current, inside = membranes.current, centers = hearts.current;
    if (!outside || !inside || !centers) return;
    mounts.forEach(({ mount, rest, lean }, i) => {
      leanBloom(pointer, mount.position, rest, lean, offset, inverse, delta, Math.max(.22, mount.scale.x * 1.7));
      pose.rotation.set(lean.x, 0, lean.z);
      mount.quaternion.multiplyQuaternions(rest, pose.quaternion);
      mount.updateMatrix();

      pose.rotation.set(0, 0, 0);
      pose.position.set(0, .39, 0);
      pose.scale.set(.25, .36, .24);
      pose.updateMatrix();
      centers.setMatrixAt(i, matrix.multiplyMatrices(mount.matrix, pose.matrix));

      for (let layer = 0; layer < 2; layer++) {
        const mesh = layer ? inside : outside;
        for (let p = 0; p < starPetalCount; p++) {
          const beat = clock.elapsedTime * 1.85 - p * .94 + i * 1.67;
          pose.position.set(0, layer * .14, 0);
          pose.rotation.set(-layer * .32 + .11 * Math.sin(beat) - .38 * lean.y,
            p * TAU / starPetalCount + layer * .49, .10 * Math.cos(beat), 'YXZ');
          const taper = 1 - layer * .34;
          pose.scale.set(taper * (.89 + .18 * Math.cos(i * 2.4 + p)), taper,
            taper * (.85 + .21 * Math.sin(p * 2.6 + i)));
          pose.updateMatrix();
          mesh.setMatrixAt(i * starPetalCount + p, matrix.multiplyMatrices(mount.matrix, pose.matrix));
        }
      }
    });
    outside.instanceMatrix.needsUpdate = inside.instanceMatrix.needsUpdate = centers.instanceMatrix.needsUpdate = true;
  });
  const count = starFlowers.length * starPetalCount;
  return <>
    <instancedMesh ref={hearts} args={[center, materials.velvet, mounts.length]} frustumCulled={false}
      instanceMatrix-usage={THREE.DynamicDrawUsage} raycast={noRaycast} />
    <instancedMesh ref={outer} args={[petal, petalMaterials[0], count]} frustumCulled={false}
      instanceMatrix-usage={THREE.DynamicDrawUsage} raycast={noRaycast} />
    <instancedMesh ref={membranes} args={[petal, petalMaterials[1], count]} frustumCulled={false}
      instanceMatrix-usage={THREE.DynamicDrawUsage} raycast={noRaycast} />
  </>;
}

const rotColonyStrands = colonyStrands(false);
const bloomColonyStrands = colonyStrands(true);

function EnvironmentalGrowth({ bloom, deskLampOn }: { bloom: boolean; deskLampOn: boolean }) {
  const materials = useTissueMaterials();
  if (bloom) return <>
    <Tendons strands={bloomColonyStrands} materials={materials} phase={4.1} />
    <ColonyTissue bloom materials={materials} />
    <StarFlowers materials={materials} />
    <Tendons strands={crtRoots} materials={materials} />
    <Tendons strands={deskRoots} materials={materials} phase={1.7} />
    <FloraOrgan position={[-0.747, 0.839, 0.483]} rotation={[0.41, -0.31, 0.50]} scale={0.106}
      species="calyx" materials={materials} />
    <FloraOrgan position={[.59, 1.614, -.133]} rotation={[.80, .20, -.65]} scale={.141} species="orchid" materials={materials} />
    {deskLampOn && <LampSpores />}
    <FlyingInsects butterflies includeFlight={deskLampOn} />
  </>;
  return <>
    <Tendons strands={rotColonyStrands} materials={materials} phase={4.1} />
    <ColonyTissue bloom={false} materials={materials} />
    <FasciaMembrane materials={materials} />
    <Tendons strands={rotCables} materials={materials} phase={2} />
    <Tendons strands={partitionGrowth} materials={materials} phase={3.2} />
    <Tendons strands={chin} materials={materials} />
    <WeepingNodules materials={materials} />
  </>;
}

type PeripheryRuntime = {
  dim: { value: number };
  time: { value: number };
  pointer: EcosystemPointer;
  flexRay: THREE.Ray;
  flexStrength: { value: number };
  delta: number;
  lastApparition: number;
  lastEyeSpawn: number;
};

function peripheryMaterial<T extends THREE.MeshStandardMaterial>(
  material: T, runtime: PeripheryRuntime, travellingVeins = false, sculpted = false,
): T {
  material.onBeforeCompile = shader => {
    shader.uniforms.peripheryDim = runtime.dim;
    shader.uniforms.peripheryTime = runtime.time;
    shader.fragmentShader = `
      uniform float peripheryDim;
      uniform float peripheryTime;
    ` + shader.fragmentShader.replace('#include <opaque_fragment>', `
      // Warm light leaking through thin, grazing edges. Keep this additive term
      // proportional to the existing illumination so it cannot glow in darkness.
      ${sculpted ? `
        float tissueRim = pow(1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0), 3.0);
        outgoingLight += min(outgoingLight.r, 0.46) * tissueRim * vec3(0.26, 0.075, 0.045);
      ` : ''}
      outgoingLight *= peripheryDim;
      #include <opaque_fragment>
    `);
    if (travellingVeins) {
      shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `
        #include <emissivemap_fragment>
        totalEmissiveRadiance *= 0.68 + 0.32 * sin(6.2831853 * (peripheryTime * 0.3 - vEmissiveMapUv.x));
      `);
    }
    if (sculpted) {
      shader.uniforms.flexOrigin = { value: runtime.flexRay.origin };
      shader.uniforms.flexDirection = { value: runtime.flexRay.direction };
      shader.uniforms.flexStrength = runtime.flexStrength;
      shader.vertexShader = `
        uniform float peripheryTime;
        uniform vec3 flexOrigin;
        uniform vec3 flexDirection;
        uniform float flexStrength;
        varying vec4 organicClip;
        attribute float flex;
      ` + shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        float breath = sin(peripheryTime * 0.95 + position.x * 1.5);
        float wave = sin(peripheryTime * 2.1 - position.y * 7.5 + position.x * 1.9);
        transformed.x += flex * (0.006 * breath + 0.003 * wave);
        transformed.y += flex * 0.003 * wave;
        transformed.z += flex * (0.009 * breath + 0.003 * wave);
        transformed += normal * (0.0016 * flex * wave);
        vec3 fromRay = position - flexOrigin;
        vec3 bend = fromRay - flexDirection * max(0.0, dot(fromRay, flexDirection));
        float reach = length(bend);
        float attention = 1.0 - smoothstep(0.08, 0.46, reach);
        float curl = 0.9 + 0.10 * sin(peripheryTime * 1.5 - position.y * 5.0);
        transformed += bend * (flex * flexStrength * attention * curl / max(0.10, reach));
      `).replace('#include <project_vertex>', `
        #include <project_vertex>
        organicClip = gl_Position;
      `);
      // Let the rear architecture dissolve into the room if a narrow viewport crops the seated view.
      shader.fragmentShader = 'varying vec4 organicClip;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', `
        vec2 edge = abs(organicClip.xy / organicClip.w);
        float coverage = 1.0 - smoothstep(0.89, 0.985, max(edge.x, edge.y));
        ${material.transparent ? 'diffuseColor.a *= coverage;' : `
          if (coverage < 1.0 && coverage <= fract(dot(floor(gl_FragCoord.xy), vec2(0.75487766, 0.56984029)))) discard;
        `}
        #include <opaque_fragment>
      `);
    }
  };
  material.customProgramCacheKey = () => `periphery-${travellingVeins}-${sculpted}`;
  return material;
}

function paintMembrane(ctx: CanvasRenderingContext2D, bloom: boolean) {
  const wash = ctx.createLinearGradient(0, 0, 0, 128);
  wash.addColorStop(0, bloom ? '#fff7e9' : '#d59793');
  wash.addColorStop(0.55, bloom ? '#f6c9bc' : '#9e5e65');
  wash.addColorStop(1, bloom ? '#c77b86' : '#532c3e');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, 128, 128);
  paintVeins(ctx, bloom ? '#9a405d79' : '#ffd3ba88', 63, 126);
  paintGrain(ctx, 128);
}

const paintFasciaCurtain = (ctx: CanvasRenderingContext2D) => paintMembrane(ctx, false);
const paintCanopy = (ctx: CanvasRenderingContext2D) => paintMembrane(ctx, true);
const paintGiantWing = (ctx: CanvasRenderingContext2D) => paintWing(ctx, true);

type PeripheryBatch = {
  geometry: THREE.BufferGeometry;
  material: THREE.MeshStandardMaterial;
  count: number;
  pose: (object: THREE.Object3D, i: number, time: number) => void;
  behindGlass?: boolean;
  animated?: boolean;
};

function PeripheryInstances({ batch }: { batch: PeripheryBatch }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const object = useMemo(() => new THREE.Object3D(), []);
  const place = (time: number) => {
    const instances = mesh.current;
    if (!instances) return;
    for (let i = 0; i < batch.count; i++) {
      batch.pose(object, i, time);
      object.updateMatrix();
      instances.setMatrixAt(i, object.matrix);
    }
    instances.instanceMatrix.needsUpdate = true;
  };
  useLayoutEffect(() => {
    place(0);
    mesh.current?.computeBoundingSphere();
  }, [batch]);
  useFrame(({ clock, frameloop }) => {
    if (batch.animated && frameloop !== 'demand') place(clock.elapsedTime);
  });
  return <instancedMesh ref={mesh} args={[batch.geometry, batch.material, batch.count]}
    instanceMatrix-usage={batch.animated ? THREE.DynamicDrawUsage : THREE.StaticDrawUsage}
    frustumCulled={!batch.animated}
    renderOrder={batch.behindGlass ? -1 : 0} raycast={noRaycast} castShadow={false} />;
}

function lowPolyTube(points: Position[], start: number, end: number, sides = 8, segments = 14, ribs = 0, closeTip = true) {
  const path = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
  const curveLen = Math.max(0.1, path.getLength());
  const tube = new THREE.TubeGeometry(path, segments, 1, sides, false);
  const position = tube.attributes.position;
  const normal = tube.attributes.normal;
  const uv = tube.attributes.uv;
  const center = new THREE.Vector3();
  const uvScale = clamp(curveLen * 1.4, 0.8, 3.0);
  const phase = points[0][0] * 5 + points[0][1] * 7;
  const before = new THREE.Vector3(), after = new THREE.Vector3();
  const spacing = curveLen / segments;
  for (let ring = 0; ring <= segments; ring++) {
    const u = ring / segments;
    path.getPointAt(u, center);
    // Reduce girth inside sharp bends to prevent the inner wall folding through itself.
    path.getTangentAt(Math.max(0, u - 1 / segments), before);
    path.getTangentAt(Math.min(1, u + 1 / segments), after);
    const bendLimit = 1.37 * spacing / Math.max(.001, before.distanceTo(after));
    const rootFlare = 1 + .26 * Math.pow(1 - u, 5);
    const girth = THREE.MathUtils.lerp(start, end, .65 * u + .35 * u * u);
    const tipClose = closeTip ? (1 - smoothstep(u, 0.86, 1.0)) : 1;
    for (let spoke = 0; spoke <= sides; spoke++) {
      const i = ring * (sides + 1) + spoke;
      const angle = TAU * (spoke % sides) / sides;
      const radius = Math.max(.00008, Math.min(bendLimit, girth * rootFlare * tipClose * muscleRadius(u, angle, ribs, phase)));
      position.setXYZ(i, center.x + normal.getX(i) * radius, center.y + normal.getY(i) * radius,
        center.z + normal.getZ(i) * radius);
      uv.setXY(i, u * uvScale, spoke / sides);
    }
  }
  tube.userData.arcRepeat = uvScale;
  tube.computeVertexNormals();
  // TubeGeometry duplicates the UV seam. Weld its normals for continuous baked shading.
  for (let ring = 0; ring <= segments; ring++) {
    const first = ring * (sides + 1), last = first + sides;
    center.set(normal.getX(first) + normal.getX(last), normal.getY(first) + normal.getY(last),
      normal.getZ(first) + normal.getZ(last)).normalize();
    normal.setXYZ(first, center.x, center.y, center.z);
    normal.setXYZ(last, center.x, center.y, center.z);
  }
  return tube;
}

// Follow adjacent spokes instead of offsetting a second spline in world space.
// This keeps vessels half embedded as the trunk narrows and twists.
function traceVessel(tube: THREE.TubeGeometry, turns: number, phase: number): Position[] {
  const { tubularSegments, radialSegments } = tube.parameters;
  const left = new THREE.Vector3(), right = new THREE.Vector3();
  return Array.from({ length: tubularSegments + 1 }, (_, row) => {
    const u = row / tubularSegments;
    const spoke = ((phase + turns * u + .035 * Math.sin(TAU * u)) % 1) * radialSegments;
    const i = row * (radialSegments + 1) + Math.floor(spoke);
    left.fromBufferAttribute(tube.attributes.position, i);
    right.fromBufferAttribute(tube.attributes.position, i + 1);
    return left.lerp(right, spoke % 1).toArray();
  });
}

function mergeOrganicParts(parts: THREE.BufferGeometry[]) {
  const geometry = mergeGeometries(parts)!;
  parts.forEach(part => part.dispose());
  return geometry;
}

// Both species grow from the back wall. The left bed rises behind the cabinet;
// the right leans over the partition from behind the desk's outer leg.
const flankSpines: Position[][] = [
  [[-1.94, .13, -1.70], [-1.80, .57, -1.48], [-1.96, 1.04, -1.54],
    [-1.81, 1.47, -1.62], [-1.52, 1.73, -1.57], [-.98, 1.80, -1.66], [-.65, 1.74, -1.70]],
  [[1.73, .13, -1.67], [1.87, .55, -1.53], [1.71, .98, -1.49],
    [1.93, 1.39, -1.56], [1.58, 1.69, -1.60], [1.04, 1.79, -1.65], [.61, 1.79, -1.72]],
];
const cabinetFlankRoot: Position[] = [[-2.21, .29, -1.24], [-2.13, .52, -1.15], [-2.07, .82, -1.20],
  [-2.18, 1.09, -1.32], [-2.02, 1.35, -1.45], flankSpines[0][3]];
const rearContact = (point: THREE.Vector3) => Math.min(point.z + 1.78, point.y - .11);
const cabinetFlankContact = (point: THREE.Vector3) => Math.min(rearContact(point), point.x + 2.25);
const fixedPose: PeripheryBatch['pose'] = () => {};

function sculptedPart(geometry: THREE.BufferGeometry, center: Position,
  contact: (point: THREE.Vector3, u: number, v: number) => number,
  flex: (u: number, v: number) => number, bloom: boolean,
) {
  const uv = geometry.attributes.uv;
  const weights = Float32Array.from({ length: uv.count }, (_, i) => flex(uv.getX(i) / (geometry.userData.arcRepeat ?? 1), uv.getY(i)));
  geometry.setAttribute('flex', new THREE.BufferAttribute(weights, 1));
  return bakeOrganicAO(geometry, center, contact, flex, bloom);
}

type FoldSurface = (u: number, v: number) => Position;

function sculptedSheet(surface: FoldSurface, columns: number, rows: number) {
  const sheet = new THREE.PlaneGeometry(1, 1, columns, rows);
  const { position, uv } = sheet.attributes;
  for (let i = 0; i < position.count; i++) position.setXYZ(i, ...surface(uv.getX(i), uv.getY(i)));
  sheet.computeVertexNormals();
  return sheet;
}

function makeRotFascia(runtime: PeripheryRuntime, map: THREE.Texture): PeripheryBatch[] {
  const membrane: THREE.BufferGeometry[] = [], fibers: THREE.BufferGeometry[] = [], bone: THREE.BufferGeometry[] = [];
  const slick: THREE.BufferGeometry[] = [];
  const tension = (u: number) => Math.sin(Math.PI * u);
  const underDeskContact = (point: THREE.Vector3) => Math.min(.70 - point.y, point.x + .42, .63 - point.x);
  const addFolds = (surface: FoldSurface, center: Position, contact: typeof rearContact, heavy: boolean) => {
    membrane.push(sculptedPart(sculptedSheet(surface, heavy ? 22 : 18, 22), center, contact,
      (_u, v) => .85 * tension(v * .86), false));
    for (let i = 0; i < (heavy ? 7 : 5); i++) {
      const across = (i + .8) / (heavy ? 7.5 : 5.7);
      const length = .73 + .25 * (.5 + .5 * Math.sin(i * 5.6 + center[0]));
      const path = Array.from({ length: 10 }, (_, j): Position => {
        const v = j / 9 * length;
        const [x, y, z] = surface(across + .027 * v * Math.sin(v * 13 + i), v);
        return [x, y, z + .007];
      });
      fibers.push(sculptedPart(lowPolyTube(path, heavy ? .025 : .014, .001, 6, 31, 10 + i % 3),
        center, contact, u => .85 * tension(u * length * .86), false));
    }
  };

  // Fold troughs sit behind both socket pairs. The apron feeds separate cords down each jamb.
  for (const side of [-1, 1]) {
    const center: Position = [side < 0 ? -.42 : .62, .56, -.08];
    addFolds((u, v) => {
      const spread = .24 * (1 - .29 * v);
      const pleat = Math.cos(u * TAU * 3.6 + v * 4.8) * .028 * tension(u);
      return [center[0] - side * (u * spread + .035 * Math.sin(v * 5 + side)),
        .703 - v * (.49 - .14 * u + .042 * Math.sin(u * 15 + side)),
        -.07 + .14 * (1 - u) + pleat + .043 * tension(v)];
    }, center, underDeskContact, false);
  }
  const cords: Position[][] = [
    [[-.40, .70, .21], [-.38, .52, .18], [-.47, .44, .23], [-.43, .28, .27], [-.36, .21, .24], [-.26, .17, .17]],
    [[-.28, .70, -.01], [-.29, .55, .071], [-.20, .48, .02], [-.13, .37, -.065], [-.18, .27, -.04], [-.11, .18, .07]],
    [[.55, .70, .24], [.49, .57, .27], [.48, .46, .26], [.55, .31, .28], [.47, .20, .26], [.35, .18, .22]],
    [[.21, .70, -.05], [.28, .54, .01], [.16, .45, .04], [.11, .30, -.06], [.15, .22, -.01], [.07, .17, .09]],
  ];
  cords.forEach((path, i) => {
    const center = path[1];
    fibers.push(sculptedPart(lowPolyTube(path, i % 2 ? .038 : .050, .003, 8, 38, 13),
      center, underDeskContact, tension, false));
    const vein = path.map(([x, y, z], j): Position => [x + .009 * Math.sin(j * 2.4), y, z + .031 * (1 - j / path.length)]);
    slick.push(sculptedPart(lowPolyTube(vein, .010, .001, 5, 28, 6), center, underDeskContact, tension, false));
    const [x, y, z] = path[3];
    const drift = i < 2 ? .094 : -.114;
    const fray: Position[] = [path[2], [x + drift * .4, y + .018, z + .023],
      [x + drift, y - .073, z + .012], [x + drift * .74, y - .12, z - .016]];
    fibers.push(sculptedPart(lowPolyTube(fray, .017, .0015, 6, 21, 6), center, underDeskContact, tension, false));
  });

  fibers.push(sculptedPart(lowPolyTube(cabinetFlankRoot, .066, .024, 8, 44, 13), cabinetFlankRoot[2],
    cabinetFlankContact, tension, false));
  const cabinetVein = cabinetFlankRoot.map(([x, y, z], i): Position => [x + .028 * Math.sin(i * 2), y, z + .047]);
  slick.push(sculptedPart(lowPolyTube(cabinetVein, .019, .005, 6, 36, 8), cabinetFlankRoot[2],
    cabinetFlankContact, tension, false));
  flankSpines.forEach((spine, side) => {
    const sign = side ? 1 : -1;
    bone.push(bakeOrganicAO(lowPolyTube(spine, .10, .016, 8, 56, 22), spine[3], rearContact, u => u, false));
    for (let i = 1; i < 6; i++) {
      const [x, y, z] = spine[i];
      const span = (side ? .48 : .39) + .14 * Math.sin(i * 1.63 + side);
      const path: Position[] = [spine[i], [x - sign * span * .39, y + .075, z + .07],
        [x - sign * span * .86, y - .035, z + .12], [x - sign * span, y - .20 - i * .021, z + .045]];
      bone.push(bakeOrganicAO(lowPolyTube(path, .055 - i * .004, .004, 7, 22, 7), path[1], rearContact, u => u, false));
    }
    const trunk = spine.map(([x, y, z], i): Position => [x - sign * .125, y - .044 * (i / 6), z + .085]);
    fibers.push(sculptedPart(lowPolyTube(trunk, .088, .018, 8, 54, 13), trunk[3], rearContact, tension, false));
    const vein = trunk.map(([x, y, z], i): Position => [x + .04 * Math.sin(i * 1.7), y, z + .066 - i * .006]);
    slick.push(sculptedPart(lowPolyTube(vein, .032, .009, 7, 46, 8), trunk[3], rearContact, tension, false));
    for (let panel = 0; panel < 2; panel++) {
      const [x, y, z] = trunk[4 + panel];
      addFolds((u, v) => {
        const spread = (panel ? .46 : .57) * (1 - .49 * v);
        const pleat = .057 * Math.cos(u * TAU * (panel ? 3.3 : 4.1) + v * 4 + side) * tension(u);
        return [x - sign * (u * spread - .13 * v + .08 * v * Math.sin(v * 7 + side)),
          y + .062 * tension(u) - v * ((panel ? .53 : .98) - .28 * u + .097 * Math.sin(u * 17 + side)),
          z - .012 + pleat + .13 * tension(v) + .046 * tension(u)];
      }, [x, y - .35, z], rearContact, true);
    }
  });

  // S3-A Left & Right Side-Room Architectural Organisms (wall-clinging tendrils, ribs & ceiling-corner arches)
  const sideWallContact = (point: THREE.Vector3) =>
    Math.min(point.x + 2.25, 2.35 - point.x, point.z + 1.78, point.y - 0.08);
  const sideWallTendrils: Array<{ path: Position[]; r0: number; r1: number; ribs: number; calcified?: boolean }> = [
    // Left concrete wall (x = -2.25): sweeping decaying tendrils + ceiling-corner arch
    { path: [[-2.24, 0.18, -0.62], [-2.16, 0.72, -0.52], [-2.06, 1.32, -0.46], [-1.96, 1.88, -0.58], [-1.62, 2.32, -0.82], [-1.18, 2.48, -1.12]], r0: 0.092, r1: 0.012, ribs: 18 },
    { path: [[-2.24, 0.65, 0.18], [-2.14, 1.08, 0.08], [-2.04, 1.56, -0.06], [-1.86, 1.96, -0.26], [-1.58, 2.18, -0.48]], r0: 0.068, r1: 0.009, ribs: 14 },
    { path: [[-2.24, 1.48, -0.98], [-2.04, 1.62, -0.78], [-1.86, 1.58, -0.56], [-1.78, 1.36, -0.44]], r0: 0.056, r1: 0.008, ribs: 11, calcified: true },
    { path: [[-2.24, 1.12, -0.22], [-2.08, 1.24, -0.14], [-1.92, 1.18, -0.04], [-1.86, 0.96, 0.04]], r0: 0.048, r1: 0.007, ribs: 9, calcified: true },
    // Right concrete wall (x = 2.35): sweeping decaying tendrils + ceiling-corner arch
    { path: [[2.34, 0.16, -0.72], [2.24, 0.68, -0.60], [2.12, 1.28, -0.52], [1.98, 1.86, -0.64], [1.62, 2.30, -0.88], [1.14, 2.48, -1.18]], r0: 0.095, r1: 0.012, ribs: 18 },
    { path: [[2.34, 0.58, 0.16], [2.22, 1.04, 0.04], [2.10, 1.52, -0.10], [1.90, 1.92, -0.32], [1.58, 2.16, -0.52]], r0: 0.072, r1: 0.009, ribs: 14 },
    { path: [[2.34, 1.46, -1.04], [2.12, 1.58, -0.82], [1.92, 1.54, -0.60], [1.84, 1.30, -0.46]], r0: 0.058, r1: 0.008, ribs: 11, calcified: true },
    { path: [[2.34, 1.02, -0.24], [2.16, 1.14, -0.14], [1.98, 1.08, -0.02], [1.92, 0.84, 0.06]], r0: 0.048, r1: 0.007, ribs: 9, calcified: true },
  ];
  for (const { path, r0, r1, ribs, calcified } of sideWallTendrils) {
    const mid = path[Math.floor(path.length / 2)];
    if (calcified) {
      bone.push(bakeOrganicAO(lowPolyTube(path, r0, r1, 7, 26, ribs), mid, sideWallContact, u => u, false));
    } else {
      const trunk = lowPolyTube(path, r0, r1, 10, 52, ribs);
      fibers.push(sculptedPart(trunk, mid, sideWallContact, tension, false));
      const vessel = traceVessel(trunk, .81, .4);
      slick.push(sculptedPart(lowPolyTube(vessel, r0 * .19, r1 * .22, 6, 52), mid, sideWallContact, tension, false));
    }
  }

  const standard = (parameters: THREE.MeshStandardMaterialParameters, pulse = false) =>
    peripheryMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, ...parameters }), runtime, pulse, true);
  // Bones share the framing shader but have zero flexibility.
  for (const part of bone) part.setAttribute('flex', new THREE.BufferAttribute(new Float32Array(part.attributes.position.count), 1));
  return [
    { geometry: mergeOrganicParts(bone), material: standard({ color: '#aa9473', emissive: '#72674d',
      emissiveIntensity: .25, roughness: .92 }), count: 1, pose: fixedPose },
    { geometry: mergeOrganicParts(membrane), material: standard({ color: '#835451', map, roughness: .49,
      emissive: '#7a3a3b', emissiveMap: map, emissiveIntensity: .49, side: THREE.DoubleSide }), count: 1, pose: fixedPose },
    { geometry: mergeOrganicParts(fibers), material: standard({ color: '#99756b', map, roughness: .74,
      emissive: '#a46c58', emissiveMap: map, emissiveIntensity: .48 }), count: 1, pose: fixedPose },
    { geometry: mergeOrganicParts(slick), material: standard({ color: '#722435', emissive: '#9e3640',
      emissiveMap: map, emissiveIntensity: .54, roughness: .24 }, true), count: 1, pose: fixedPose },
  ];
}

function makeRotPeriphery(runtime: PeripheryRuntime, map: THREE.Texture): PeripheryBatch[] {
  const standard = (parameters: THREE.MeshStandardMaterialParameters, pulse = false) =>
    peripheryMaterial(new THREE.MeshStandardMaterial(parameters), runtime, pulse);
  const archScale = 1.38;
  const archBase: Position = [-.57, 1.26, -1.65];
  const spine: Position[] = [[-.49, -.27, -.010], [-.47, .11, -.012], [-.34, .35, 0],
    [-.10, .45, .012], [.15, .43, .030], [.43, .32, .028], [.58, .17, .015]];
  const ribs: Position[][] = [
    [[-.47, .11, -.016], [-.36, .095, .075], [-.24, -.05, .115], [-.26, -.24, .11]],
    [[-.34, .35, 0], [-.22, .26, .080], [-.10, .13, .127], [-.05, -.15, .11]],
    [[-.10, .45, .012], [.00, .35, .068], [.11, .21, .115], [.13, .02, .11]],
    [[.15, .43, .030], [.23, .34, .076], [.31, .23, .122], [.29, .10, .10]],
    [[.43, .32, .028], [.43, .23, .076], [.47, .17, .11], [.45, .07, .092]],
  ];
  const wallContact = (point: THREE.Vector3) => archBase[2] + point.z * archScale + 1.78;
  const calcified = [lowPolyTube(spine, .072, .024, 8, 46, 18), ...ribs.map((path, i) =>
    lowPolyTube(path, .043 - i * .004, .008, 7, 16, 4))];
  const arch = mergeOrganicParts(calcified.map(piece =>
    bakeOrganicAO(piece, [0, .12, .06], wallContact, u => u, false)));
  const seams = mergeOrganicParts(ribs.map((path, i) => {
    const interior = path.map(([x, y, z]): Position => [x + .016, y - .015, z + .014]);
    return bakeOrganicAO(lowPolyTube(interior, .018 - i * .001, .004, 5, 14),
      [0, .12, .06], wallContact, u => u, false);
  }));
  const poseArch: PeripheryBatch['pose'] = object => {
    object.position.set(...archBase);
    object.scale.setScalar(archScale);
  };

  const trunkBase: Position = [1.28, .69, -1.18];
  const trunkPoints: Position[] = [[-.37, .07, .56], [-.24, .10, .37], [-.07, .19, .16],
    [-.035, .42, .015], [-.08, .72, -.065], [-.11, .99, -.12], [-.18, 1.16, -.23]];
  const deskContact = (point: THREE.Vector3) => Math.abs(point.y + trunkBase[1] - DESK_TOP_Y);
  const trunk = bakeOrganicAO(lowPolyTube(trunkPoints, .12, .045, 8, 29, 9),
    [-.13, .48, .12], deskContact, u => 1 - u, false);
  const trunkVein = bakeOrganicAO(lowPolyTube([
    [-.40, .078, .55], [-.24, .125, .45], [-.11, .23, .20], [-.08, .46, .10],
    [-.06, .74, .012], [-.14, .99, -.07], [-.18, 1.16, -.20],
  ], .025, .012, 6, 19), [-.13, .48, .12], deskContact, u => 1 - u, false);
  const poseTrunk: PeripheryBatch['pose'] = (object, _i, time) => {
    const pulse = 1 + .027 * Math.sin(time * TAU * .85);
    object.position.set(...trunkBase);
    object.scale.set(pulse, 1, pulse);
  };

  const wet = standard({ color: '#78323f', roughness: .34, emissive: '#471621', emissiveIntensity: .20, vertexColors: true });
  const microNodules = new THREE.SphereGeometry(1, 6, 4);
  bakeOrganicAO(microNodules, [0, 0, 0], point => (point.y + 1) * .047, (_u, v) => v, false);
  const wallSacGeo = new THREE.SphereGeometry(1, 10, 7);
  {
    const wp = wallSacGeo.attributes.position;
    for (let i = 0; i < wp.count; i++) {
      const x = wp.getX(i), y = wp.getY(i), z = wp.getZ(i);
      const d = 1 + 0.14 * Math.sin(x * 7 + y * 5) + 0.11 * Math.cos(z * 6 - y * 4);
      wp.setXYZ(i, x * d, y * d * 1.18, z * d);
    }
    wallSacGeo.computeVertexNormals();
    bakeOrganicAO(wallSacGeo, [0, 0, 0], point => (point.y + 1) * .06, (_u, v) => v, false);
  }
  const sideWallSacs: Array<{ pos: Position; scale: Position; rot: Position }> = [
    // Left wall clinging sacs
    { pos: [-2.19, 1.72, -0.64], scale: [0.095, 0.145, 0.115], rot: [0.18, 0.35, -0.22] },
    { pos: [-2.21, 1.54, -0.46], scale: [0.068, 0.095, 0.078], rot: [-0.14, 0.2, 0.16] },
    { pos: [-2.20, 1.18, -0.14], scale: [0.082, 0.12, 0.095], rot: [0.22, -0.18, -0.15] },
    { pos: [-2.18, 1.98, -1.06], scale: [0.11, 0.16, 0.125], rot: [0.1, 0.45, -0.28] },
    // Right wall clinging sacs
    { pos: [2.29, 1.66, -0.68], scale: [0.098, 0.148, 0.118], rot: [0.16, -0.32, 0.24] },
    { pos: [2.31, 1.48, -0.48], scale: [0.072, 0.098, 0.082], rot: [-0.12, -0.24, -0.18] },
    { pos: [2.29, 1.10, -0.16], scale: [0.085, 0.125, 0.098], rot: [0.20, 0.16, 0.18] },
    { pos: [2.28, 1.96, -1.10], scale: [0.115, 0.165, 0.13], rot: [0.14, -0.42, 0.26] },
  ];
  return [
    ...makeRotFascia(runtime, map),
    { geometry: arch, material: standard({ color: '#b9aa8b', roughness: .84, vertexColors: true }),
      count: 1, pose: poseArch },
    { geometry: seams, material: standard({ color: '#612231', roughness: .45, vertexColors: true }),
      count: 1, pose: poseArch },
    { geometry: trunk, material: standard({ color: '#85414c', map, roughness: .36,
      emissive: '#531023', emissiveIntensity: .23, vertexColors: true }), count: 1, pose: poseTrunk, animated: true },
    { geometry: trunkVein, material: standard({ color: '#8f303d', emissive: '#8d2130', emissiveMap: map,
      emissiveIntensity: .48, roughness: .36, vertexColors: true }, true), count: 1, pose: poseTrunk, animated: true },
    { geometry: wallSacGeo, material: standard({ color: '#6c2934', map, roughness: .38,
      emissive: '#45121d', emissiveIntensity: .28, vertexColors: true }), count: sideWallSacs.length, animated: true,
      pose: (object, i, time) => {
        const sac = sideWallSacs[i];
        const breath = 1 + 0.032 * Math.sin(time * 1.4 + i * 1.3);
        object.position.set(...sac.pos);
        object.rotation.set(...sac.rot);
        object.scale.set(sac.scale[0] * breath, sac.scale[1] / Math.sqrt(breath), sac.scale[2] * breath);
      } },
    { geometry: microNodules, material: wet, count: 7,
      pose: (object, i) => {
        const size = .012 + .012 * (.5 + .5 * Math.sin(i * 2.4));
        object.position.set(.65 + i * .049, DESK_TOP_Y + size * .24, -.553 + .008 * Math.cos(i * 1.9));
        object.rotation.y = i * 2.4;
        object.scale.set(size, size * .91, size * 1.24);
      } },
  ];
}

function makeBloomFlanks(runtime: PeripheryRuntime, map: THREE.Texture): PeripheryBatch[] {
  const roots: THREE.BufferGeometry[] = [], petals: THREE.BufferGeometry[] = [], veins: THREE.BufferGeometry[] = [];
  const standard = (parameters: THREE.MeshStandardMaterialParameters, pulse = false) =>
    peripheryMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, ...parameters }), runtime, pulse, true);
  const rootFlex = (u: number) => .52 * Math.sin(Math.PI * u);
  roots.push(sculptedPart(lowPolyTube(cabinetFlankRoot, .081, .026, 9, 44, 10), cabinetFlankRoot[2],
    cabinetFlankContact, rootFlex, true));
  const tributary = cabinetFlankRoot.map(([x, y, z], i): Position => [x + .040 * Math.cos(i * 1.3), y, z + .058]);
  veins.push(sculptedPart(lowPolyTube(tributary, .021, .006, 6, 34), cabinetFlankRoot[2],
    cabinetFlankContact, rootFlex, true));
  flankSpines.forEach((spine, side) => {
    const sign = side ? 1 : -1;
    const root = spine.map(([x, y, z], i): Position => [x - sign * .095, y - (i < 4 ? 0 : .035), z + .026]);
    roots.push(sculptedPart(lowPolyTube(root, .132, .022, 9, 52, 9), root[2], rearContact, rootFlex, true));
    bloomFlankColonies.slice(side * 2, side * 2 + 2).forEach(({ anchor }, i) => {
      const origin = root[3 - i];
      const graft: Position = [(origin[0] + anchor[0]) / 2, anchor[1] - .062, anchor[2] - .075];
      roots.push(sculptedPart(lowPolyTube([origin, graft, anchor], .037, .011, 7, 18, 5), origin,
        rearContact, rootFlex, true));
    });
    for (let i = 0; i < 3; i++) {
      const fiber = root.map(([x, y, z], j): Position => {
        const roll = i * 1.9 + j * .91;
        const radius = .09 - j * .012;
        return [x + Math.cos(roll) * radius, y, z + .03 + Math.sin(roll) * radius * .78];
      });
      veins.push(sculptedPart(lowPolyTube(fiber, .020 - i * .003, .005, 6, 45), root[2], rearContact, rootFlex, true));
    }
    for (let i = 0; i < 4; i++) {
      const [x, y, z] = root[1 + i];
      const upper = i >= 2;
      const reach = (upper ? .47 : .31) + .12 * Math.sin(i * 2.1 + side);
      const rise = Math.min(1.79 - y, .45 + .14 * Math.cos(i + side));
      const bend: FoldSurface = (u, v) => {
        const across = u * 2 - 1;
        const bell = Math.sin(Math.PI * v ** .83);
        const flare = bell * (.22 + .04 * (i % 2));
        return [x - sign * (reach * v ** 1.45 + across * flare + .06 * bell),
          y + rise * Math.sin(v * Math.PI * .67) - .055 * across * bell,
          z + .104 * bell + .07 * v - across * across * .084 * bell + .017 * Math.cos(u * 21 + v * 3) * bell];
      };
      const petalFlex = (v: number) => .64 * Math.sin(v * Math.PI * .68);
      const sheet = sculptedSheet(bend, 12, 19);
      const uv = sheet.attributes.uv;
      const colors = new Float32Array(uv.count * 3);
      const shade = new THREE.Color();
      const base = new THREE.Color(i % 2 ? '#c86a88' : '#e59e91');
      const light = new THREE.Color(i % 2 ? '#ffe8bc' : '#ffc4ac');
      for (let vertex = 0; vertex < uv.count; vertex++) {
        const edge = Math.abs(uv.getX(vertex) * 2 - 1);
        shade.copy(base).lerp(light, .24 + uv.getY(vertex) * .41 + .29 * edge).toArray(colors, vertex * 3);
      }
      sheet.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      petals.push(sculptedPart(sheet, [x, y, z], (point, _u, v) => Math.min(rearContact(point), v * .25),
        (_u, v) => petalFlex(v), true));
      const midrib = Array.from({ length: 12 }, (_, n): Position => {
        const [px, py, pz] = bend(.50 + .06 * Math.sin(n * .62 + i), n / 11);
        return [px, py, pz + .010];
      });
      veins.push(sculptedPart(lowPolyTube(midrib, .011, .001, 5, 18), [x, y, z], rearContact, petalFlex, true));
    }
  });
  // S3-B Left & Right Side-Room Floral Canopies, Curling Vine Stalks & Luminescent Veined Petals
  const sideRoomContact = (point: THREE.Vector3) =>
    Math.min(point.x + 2.25, 2.35 - point.x, point.z + 1.78, point.y);
  for (const side of [-1, 1]) {
    const wallX = side < 0 ? -2.24 : 2.34;
    const inward = -side;
    const mainStalk: Position[] = [
      [wallX, 0.14, -0.58],
      [wallX + inward * 0.10, 0.68, -0.46],
      [wallX + inward * 0.18, 1.26, -0.56],
      [wallX + inward * 0.24, 1.82, -0.70],
      [wallX + inward * 0.56, 2.24, -0.92],
      [wallX + inward * 0.96, 2.42, -1.16],
    ];
    const frontStalk: Position[] = [
      [wallX, 0.36, 0.24],
      [wallX + inward * 0.12, 0.88, 0.12],
      [wallX + inward * 0.22, 1.44, -0.08],
      [wallX + inward * 0.34, 1.92, -0.32],
      [wallX + inward * 0.64, 2.18, -0.56],
    ];
    for (const [idx, stalk] of [mainStalk, frontStalk].entries()) {
      const mid = stalk[2];
      const trunk = lowPolyTube(stalk, idx === 0 ? .108 : .078, .014, 10, 46, 9);
      roots.push(sculptedPart(trunk, mid, sideRoomContact, rootFlex, true));
      const vessel = traceVessel(trunk, 1.2, .15);
      veins.push(sculptedPart(lowPolyTube(vessel, .016, .003, 6, 46), mid, sideRoomContact, rootFlex, true));
    }

    // Lush warm fleshy floral canopy petals draping inward from each upper wall/ceiling corner
    for (let k = 0; k < 4; k++) {
      const origin = k < 2 ? mainStalk[2 + k] : frontStalk[1 + (k - 2)];
      const [ox, oy, oz] = origin;
      const spanInward = 0.44 + (k % 2) * 0.16;
      const droop = 0.28 + (k % 3) * 0.09;
      const canopyFold: FoldSurface = (u, v) => {
        const across = u * 2 - 1;
        const bell = Math.sin(Math.PI * Math.pow(v, 0.82));
        const width = bell * (0.20 + (k % 2) * 0.05);
        return [
          ox + inward * (spanInward * Math.pow(v, 1.25) + 0.05 * bell),
          oy + 0.24 * Math.sin(v * Math.PI * 0.72) - droop * v * v - 0.04 * across * across * bell,
          oz + across * width + 0.12 * v * (k % 2 ? 1 : -0.6) + 0.018 * Math.cos(u * 18 + v * 4) * bell,
        ];
      };
      const sheet = sculptedSheet(canopyFold, 10, 16);
      const uv = sheet.attributes.uv;
      const colors = new Float32Array(uv.count * 3);
      const shade = new THREE.Color();
      const base = new THREE.Color(k % 2 ? '#d47490' : '#eba292');
      const light = new THREE.Color(k % 2 ? '#ffebc2' : '#ffcab0');
      for (let vertex = 0; vertex < uv.count; vertex++) {
        const edge = Math.abs(uv.getX(vertex) * 2 - 1);
        shade.copy(base).lerp(light, 0.22 + uv.getY(vertex) * 0.44 + 0.28 * edge).toArray(colors, vertex * 3);
      }
      sheet.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      const petalFlex = (v: number) => 0.56 * Math.sin(v * Math.PI * 0.7);
      petals.push(sculptedPart(
        sheet, [ox, oy, oz],
        (point, _u, v) => Math.min(sideRoomContact(point), v * 0.24),
        (_u, v) => petalFlex(v), true,
      ));
      const midrib = Array.from({ length: 10 }, (_, n): Position => {
        const [px, py, pz] = canopyFold(0.5 + 0.05 * Math.sin(n * 0.7 + k), n / 9);
        return [px + inward * 0.008, py, pz];
      });
      veins.push(sculptedPart(lowPolyTube(midrib, 0.012, 0.0015, 5, 16), [ox, oy, oz], sideRoomContact, petalFlex, true));
    }
  }

  return [
    { geometry: mergeOrganicParts(roots), material: standard({ color: '#b46c68', map,
      emissive: '#b5674b', emissiveIntensity: .31, roughness: .61 }), count: 1, pose: fixedPose },
    { geometry: mergeOrganicParts(veins), material: standard({ color: '#ffbc97', emissive: '#ffd9a1',
      emissiveMap: map, emissiveIntensity: .68, roughness: .33 }, true), count: 1, pose: fixedPose },
    { geometry: mergeOrganicParts(petals), material: standard({ color: '#ffd0ba', map, emissive: '#ffe1b6',
      emissiveMap: map, emissiveIntensity: .57, side: THREE.DoubleSide, forceSinglePass: true,
      transparent: true, opacity: .76, depthWrite: false, roughness: .49 }, true), count: 1, pose: fixedPose, behindGlass: true },
  ];
}

function makeBloomPeriphery(runtime: PeripheryRuntime, map: THREE.Texture, wingMap: THREE.Texture): PeripheryBatch[] {
  const standard = (parameters: THREE.MeshStandardMaterialParameters, travellingVeins = false) =>
    peripheryMaterial(new THREE.MeshStandardMaterial(parameters), runtime, travellingVeins);
  const canopyBase: Position = [-.55, 2.22, -1.42];
  const canopyScale = 1.32;
  const petals = [
    { sweep: .91, rise: .41, width: .19, depth: -.147, fall: .09, color: '#cf7f95' },
    { sweep: .79, rise: .48, width: .23, depth: -.04, fall: .24, color: '#ffc9aa' },
    { sweep: .66, rise: .35, width: .18, depth: .08, fall: .35, color: '#fff4db' },
  ].map(({ sweep, rise, width, depth, fall, color }, layer) => {
    const petal = new THREE.PlaneGeometry(1, 1, 8, 18);
    const { position, uv } = petal.attributes;
    const colors = new Float32Array(position.count * 3);
    const base = new THREE.Color(color), tip = new THREE.Color('#fff5df'), blend = new THREE.Color();
    for (let i = 0; i < position.count; i++) {
      const u = uv.getX(i) * 2 - 1, v = uv.getY(i);
      const spread = width * Math.sin(Math.PI * v ** .78);
      position.setXYZ(i, -.44 + sweep * v + .11 * u * spread,
        -.71 + rise * Math.sin(Math.PI * v * .82) - fall * v ** 3 - .28 * layer * u * spread,
        depth + u * spread + .085 * Math.sin(v * Math.PI) - .046 * Math.sin(u * 10) * v * (1 - v));
      blend.copy(base).lerp(tip, v * .32).toArray(colors, i * 3);
    }
    petal.computeVertexNormals();
    petal.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return bakeOrganicAO(petal, [-.38, -.64, depth], (point, _u, v) =>
      Math.min(canopyBase[2] + canopyScale * point.z + 1.78, v * .23), (_u, v) => v, true);
  });

  const rootBase: Position = [1.32, 0, -1.12];
  const rootPoints: Position[] = [[-.08, -.025, -.055], [-.15, .36, -.17], [-.044, .74, -.20],
    [-.135, 1.10, -.22], [-.035, 1.46, -.33], [-.17, 1.72, -.47], [-.29, 1.90, -.54]];
  const rootContact = (point: THREE.Vector3) => Math.min(point.y, rootBase[2] + point.z + 1.78);
  const sides = 9, rings = 36;
  const root = bakeOrganicAO(lowPolyTube(rootPoints, .172, .045, sides, rings, 6),
    [-.10, .73, -.23], rootContact, u => u, true);
  const left = new THREE.Vector3(), right = new THREE.Vector3();
  const rootVeins = mergeOrganicParts([0, 2.4, 4.8].map((phase, index) => {
    const veinPoints: Position[] = Array.from({ length: rings + 1 }, (_, ring) => {
      // Trace the sculpted surface so the veins follow the same twists and pinched ridges.
      const turns = phase / TAU + ring / rings * (1.36 + index * .08);
      const spoke = (turns % 1) * sides;
      const first = ring * (sides + 1) + Math.floor(spoke);
      left.fromBufferAttribute(root.attributes.position, first);
      right.fromBufferAttribute(root.attributes.position, first + 1);
      return left.lerp(right, spoke % 1).toArray();
    });
    return bakeOrganicAO(lowPolyTube(veinPoints, .015 - index * .002, .007, 5, 46),
      [-.10, .73, -.23], rootContact, u => u, true);
  }));
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.bezierCurveTo(.30, .48, 1.12, .77, .97, .17);
  wingShape.quadraticCurveTo(.91, -.11, .67, -.16);
  wingShape.quadraticCurveTo(.91, -.49, .54, -.44);
  wingShape.quadraticCurveTo(.25, -.37, 0, 0);
  const wing = new THREE.ShapeGeometry(wingShape, 5);
  const wingUV = wing.attributes.uv;
  for (let i = 0; i < wingUV.count; i++) wingUV.setY(i, (wingUV.getY(i) + .50) / .99);
  wing.rotateX(Math.PI / 2);
  const body = new THREE.SphereGeometry(1, 8, 6);
  const moth = new THREE.Object3D();
  const mothLanes: { x: number; y: number; size: number; rate: number; phase: number }[] = [
    { x: -1.48, y: 1.47, size: .139, rate: .36, phase: .1 },
    { x: 1.26, y: 1.37, size: .172, rate: .28, phase: 1.8 },
    { x: -.80, y: 1.61, size: .125, rate: .42, phase: 3.4 },
    { x: .89, y: 1.64, size: .112, rate: .32, phase: 5.1 },
  ];
  const flights = mothLanes.map((_, i) => ({
    motion: makeButterflyMotion(i), position: new THREE.Vector3(), time: -Infinity,
  }));
  const safePoint = new THREE.Vector3();
  const flight: PeripheryBatch['pose'] = (object, i, time) => {
    const { x, y, size, rate, phase } = mothLanes[i];
    const lane = flights[i];
    const orbit = time * rate + phase;
    const hover = Math.sin(time * 2.4 + phase) * .018;
    if (lane.time !== time) {
      lane.time = time;
      lane.position.set(x + .172 * Math.sin(orbit), y + .068 * Math.sin(orbit * 2) + hover,
        -1.29 - .16 * Math.cos(orbit));
      scatterButterfly(runtime.pointer, lane.position, lane.motion, safePoint, i, runtime.delta, true);
    }
    object.position.copy(lane.position);
    object.rotation.set(.47 + .23 * Math.cos(orbit), .72 * Math.sin(orbit + .4),
      -.31 * Math.cos(orbit) + .45 * lane.motion.flutter * Math.sin(time * 19 + i), 'YXZ');
    object.scale.setScalar(size);
  };
  return [
    ...makeBloomFlanks(runtime, map),
    { geometry: mergeOrganicParts(petals), material: standard({ map, vertexColors: true,
      emissive: '#ffc39e', emissiveMap: map, emissiveIntensity: .39, transparent: true, opacity: .74,
      depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, roughness: .43 }),
      count: 1, behindGlass: true,
      pose: object => {
        object.position.set(...canopyBase);
        object.scale.setScalar(canopyScale);
      } },
    { geometry: root, material: standard({ color: '#a96862', map, roughness: .53,
      emissive: '#733c3c', emissiveIntensity: .13, vertexColors: true }), count: 1,
      pose: object => { object.position.set(...rootBase); } },
    { geometry: rootVeins, material: standard({ color: '#fff1cb', emissive: '#ffddad', emissiveMap: map,
      emissiveIntensity: .58, roughness: .31, vertexColors: true }, true), count: 1,
      pose: object => { object.position.set(...rootBase); } },
    { geometry: body, material: standard({ color: '#87505a', emissive: '#aa6952',
      emissiveIntensity: .22, roughness: .7 }), count: mothLanes.length, animated: true,
      pose: (object, i, time) => {
        flight(object, i, time);
        object.scale.multiplyScalar(.28);
        object.scale.x *= .63;
        object.scale.z *= 1.6;
      } },
    { geometry: wing, material: standard({ color: '#f5d3c0', map: wingMap, emissive: '#d3856d',
      emissiveMap: wingMap, emissiveIntensity: .42, roughness: .62,
      side: THREE.DoubleSide, forceSinglePass: true, transparent: true, opacity: .77, depthWrite: false }),
      count: mothLanes.length * 2, behindGlass: true, animated: true, pose: (object, i, time) => {
        const insect = Math.floor(i / 2);
        flight(moth, insect, time);
        object.position.copy(moth.position);
        object.quaternion.copy(moth.quaternion);
        object.scale.copy(moth.scale);
        const sweep = time * (3.6 + insect * .37) + insect * 2.4;
        const idleFlap = .19 + Math.sin(sweep) * .71 + Math.sin(sweep * 2) * .13;
        const motion = flights[insect].motion;
        const flap = THREE.MathUtils.lerp(idleFlap, Math.sin(motion.wingPhase) * 1.04, clamp(motion.flutter * 1.5, 0, 1));
        if (i % 2) object.rotateY(Math.PI);
        object.rotateZ(flap);
      } },
  ];
}

function LargePeriphery({ bloom, runtime }: { bloom: boolean; runtime: PeripheryRuntime }) {
  const map = useCanvasTexture(128, bloom ? paintCanopy : paintFasciaCurtain);
  const wingMap = useCanvasTexture(64, paintGiantWing);
  const batches = useMemo(() => bloom ? makeBloomPeriphery(runtime, map, wingMap) : makeRotPeriphery(runtime, map),
    [bloom, runtime, map, wingMap]);
  useEffect(() => () => {
    for (const geometry of new Set(batches.map(batch => batch.geometry))) geometry.dispose();
    for (const material of new Set(batches.map(batch => batch.material))) material.dispose();
  }, [batches]);
  return <>{batches.map((batch, i) => <PeripheryInstances key={i} batch={batch} />)}</>;
}

type EyeSocket = { position: Position; radius: number };

const eyeSockets: EyeSocket[] = [
  { position: [-.69, 1.67, -1.11], radius: .088 },
  { position: [.05, 1.81, -1.38], radius: .080 },
  { position: [.86, 1.58, -1.18], radius: .094 },
  { position: [-1.04, 1.79, -1.56], radius: .111 },
  { position: [1.06, 1.78, -1.55], radius: .105 },
  { position: [-1.17, 1.38, -1.07], radius: .112 },
  { position: [1.17, 1.58, -1.09], radius: .111 },
  { position: [-.36, .34, .10], radius: .064 },
  { position: [.34, .30, .12], radius: .068 },
];
const earlyEyeSockets: EyeSocket[] = [
  { position: [-.85, 1.68, -1.46], radius: .055 },
  { position: [.94, 1.55, -1.50], radius: .050 },
];

function paintSclera(ctx: CanvasRenderingContext2D, bloom: boolean) {
  ctx.save();
  ctx.scale(.5, .5);
  ctx.fillStyle = bloom ? '#f3e9dc' : '#d9c9b4';
  ctx.fillRect(0, 0, 128, 128);
  paintVeins(ctx, bloom ? '#b76a6588' : '#980e32b9', 52, 125);
  ctx.translate(128, 128);
  ctx.rotate(Math.PI);
  paintVeins(ctx, bloom ? '#ce9067a8' : '#a82442a6', 62, 122);
  ctx.restore();
  paintGrain(ctx, 64);
}

const paintClinicalSclera = (ctx: CanvasRenderingContext2D) => paintSclera(ctx, false);
const paintPearlSclera = (ctx: CanvasRenderingContext2D) => paintSclera(ctx, true);
function paintIris(ctx: CanvasRenderingContext2D, bloom: boolean) {
  const gradient = ctx.createRadialGradient(32, 32, 1, 32, 32, 32);
  gradient.addColorStop(0, bloom ? '#9f4e40' : '#30151d');
  gradient.addColorStop(.59, bloom ? '#ffd77d' : '#6b4a2a');
  gradient.addColorStop(.82, bloom ? '#ffb347' : '#955d43');
  gradient.addColorStop(1, bloom ? '#963d53' : '#5a1529');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 42; i++) {
    const angle = i * TAU / 42;
    ctx.strokeStyle = i % 3 ? '#ffe9b446' : '#62273c86';
    ctx.lineWidth = .8;
    ctx.beginPath();
    ctx.moveTo(32 + Math.cos(angle) * 14, 32 + Math.sin(angle) * 14);
    ctx.lineTo(32 + Math.cos(angle + .025) * 29, 32 + Math.sin(angle + .025) * 29);
    ctx.stroke();
  }
  if (bloom) {
    for (const [radius, points, color] of [[17, 8, '#ffe9bd'], [23, 12, '#ad4f4e'], [28, 12, '#ffe7ad']] as const) {
      ctx.beginPath();
      for (let i = 0; i <= 72; i++) {
        const theta = i * TAU / 72;
        const r = radius + 1.4 * Math.sin(theta * points);
        ctx.lineTo(32 + Math.cos(theta) * r, 32 + Math.sin(theta) * r);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.7;
      ctx.stroke();
    }
  }
}
const paintClinicalIris = (ctx: CanvasRenderingContext2D) => paintIris(ctx, false);
const paintAmberIris = (ctx: CanvasRenderingContext2D) => paintIris(ctx, true);

function makeEyeParts(runtime: PeripheryRuntime, bloom: boolean, early: boolean, scleraMap: THREE.Texture, irisMap: THREE.Texture) {
  const lidColor = bloom ? '#a25164' : early ? '#413035' : '#691f33';
  const standard = (parameters: THREE.MeshStandardMaterialParameters) =>
    peripheryMaterial(new THREE.MeshStandardMaterial({ flatShading: false, ...parameters }), runtime);
  const moist = (parameters: THREE.MeshPhysicalMaterialParameters) =>
    peripheryMaterial(new THREE.MeshPhysicalMaterial({
      flatShading: false, roughness: .11, clearcoat: .85, clearcoatRoughness: .10, ...parameters,
    }), runtime);
  const ring = new THREE.TorusGeometry(1.02, .235, 8, bloom ? 24 : 12);
  const rim = ring.attributes.position;
  const rimUV = ring.attributes.uv;
  const colors = new Float32Array(rim.count * 3);
  const outside = new THREE.Color(bloom ? '#e6a396' : early ? '#594447' : '#a08c75');
  const inside = new THREE.Color(lidColor);
  for (let i = 0; i < rim.count; i++) {
    const theta = rimUV.getX(i) * TAU;
    const calyx = bloom ? Math.cos(theta * 6) * .14 : .042 * Math.sin(theta * 5);
    const x = rim.getX(i), y = rim.getY(i), z = rim.getZ(i);
    rim.setXYZ(i, x * (1 + calyx), y * (.81 + calyx), z + calyx * .56);
    (rimUV.getY(i) >= .25 && rimUV.getY(i) <= .625 ? inside : outside).toArray(colors, i * 3);
  }
  ring.computeVertexNormals();
  ring.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const lid = new THREE.SphereGeometry(1.05, 10, 4, 0, TAU, 0, Math.PI / 2);
  const lowerLid = lid.clone().rotateZ(Math.PI);
  return {
    socket: { geometry: ring, material: standard({ vertexColors: true, roughness: .29,
      emissive: lidColor, emissiveIntensity: early ? 0 : .19 }) },
    sclera: { geometry: new THREE.SphereGeometry(1, 10, 8), material: moist({
      map: scleraMap, color: early ? '#6b5651' : '#ffffff',
    }) },
    iris: { geometry: new THREE.CircleGeometry(1, 20), material: moist({
      map: irisMap, color: early ? '#514247' : '#ffffff',
      emissive: bloom ? '#ffb347' : '#000000', emissiveMap: bloom ? irisMap : null, emissiveIntensity: bloom ? .6 : 0,
    }) },
    pupil: { geometry: new THREE.CircleGeometry(1, 12), material: moist({ color: bloom ? '#361924' : '#10090c' }) },
    upper: { geometry: lid, material: standard({ color: lidColor, roughness: .24 }) },
    lower: { geometry: lowerLid, material: standard({ color: lidColor, roughness: .24 }) },
  };
}

type EyePart = keyof ReturnType<typeof makeEyeParts>;
type EyeMeshes = Record<EyePart, THREE.InstancedMesh | null>;

const eyeForward = new THREE.Vector3(0, 0, 1);
const maxEyeTurn = THREE.MathUtils.degToRad(18);
const stareCone = Math.cos(THREE.MathUtils.degToRad(12));
const nextBlink = () => 3 + Math.random() * 6;

function WatchingEye({ socket, index, count, bloom, runtime, meshes, scratch }: {
  socket: EyeSocket; index: number; count: number; bloom: boolean; runtime: PeripheryRuntime; meshes: EyeMeshes;
  scratch: { pose: THREE.Object3D; aim: THREE.Vector3; center: THREE.Vector3; projected: THREE.Vector3;
    heading: THREE.Vector3; rotation: THREE.Quaternion; offset: THREE.Vector3 };
}) {
  const motion = useMemo(() => ({
    entered: false, blinkAt: nextBlink(), stared: 0, flinched: false, clearSince: -Infinity,
    cooldown: 2.2 + Math.random() * 2.3, squeeze: 0, recoil: 0, peekAt: -Infinity,
    gaze: new THREE.Quaternion(), dilation: .55,
  }), []);
  useFrame(({ clock, camera, frameloop }, delta) => {
    if (frameloop === 'demand') return;
    const t = clock.elapsedTime;
    const { pose, aim, center, projected, heading, rotation, offset } = scratch;
    const now = performance.now();
    if (!motion.entered && now - runtime.lastApparition >= 6000) {
      motion.entered = true;
      motion.blinkAt = t + nextBlink();
      runtime.lastEyeSpawn = now;
    }
    const { ray, active } = runtime.pointer;
    center.set(...socket.position);
    heading.copy(center).sub(ray.origin).normalize();
    const alignment = heading.dot(ray.direction);
    projected.copy(center).project(camera);
    const watching = motion.entered && active && onScreen(projected);
    const stareRadius = socket.radius * (motion.flinched ? 1.6 : 1.16);
    const staredAt = watching && alignment >= stareCone && ray.distanceSqToPoint(center) < stareRadius ** 2;
    const dt = Math.min(delta, .05);
    if (motion.flinched) {
      if (staredAt) motion.clearSince = -Infinity;
      else if (!Number.isFinite(motion.clearSince)) motion.clearSince = t;
      if (Number.isFinite(motion.clearSince) && t - motion.clearSince >= motion.cooldown) {
        motion.flinched = false;
        motion.peekAt = t;
        motion.blinkAt = t + nextBlink();
        runtime.lastEyeSpawn = now;
      }
    } else {
      motion.stared = staredAt ? motion.stared + dt : 0;
      if (motion.stared >= .16) {
        motion.flinched = true;
        motion.stared = 0;
        motion.clearSince = -Infinity;
        motion.cooldown = 2.2 + Math.random() * 2.3;
      }
    }
    motion.squeeze = damp(motion.squeeze, motion.flinched ? 1 : 0, motion.flinched ? 43 : 6, dt);
    motion.recoil = damp(motion.recoil, motion.flinched ? 1 : 0, motion.flinched ? 21 : 4, dt);

    aim.copy(eyeForward);
    if (watching && !motion.flinched) {
      const distance = (center.z - ray.origin.z) / ray.direction.z;
      if (distance > 0 && Number.isFinite(distance)) {
        ray.at(distance, aim).sub(center);
        const lateral = Math.hypot(aim.x, aim.y);
        const angle = Math.min(maxEyeTurn, Math.atan2(lateral, .46));
        aim.set(aim.x, aim.y, 0).multiplyScalar(Math.sin(angle) / Math.max(lateral, 1e-6));
        aim.z = Math.cos(angle);
      }
    }
    const lag = 1 - Math.exp(-delta / .18);
    motion.gaze.slerp(rotation.setFromUnitVectors(eyeForward, aim), lag);
    const approach = watching ? THREE.MathUtils.smoothstep(alignment, stareCone, 1) : 0;
    const peek = 1 - smoothstep(t - motion.peekAt, .25, 1.5);
    const pupilTarget = motion.flinched ? .38 : .55 + .18 * approach + .17 * peek;
    motion.dilation = THREE.MathUtils.lerp(motion.dilation, pupilTarget, lag);

    const openingTime = bloom ? .28 : .22;
    const blinkTime = t - motion.blinkAt;
    if (blinkTime > .14 + openingTime) motion.blinkAt = t + nextBlink();
    const blink = blinkTime < .14 ? THREE.MathUtils.smoothstep(blinkTime, 0, .14)
      : 1 - THREE.MathUtils.smoothstep(blinkTime, .14, .14 + openingTime);
    const closed = Math.max(blink, motion.squeeze);
    const radius = socket.radius;
    const flesh = motion.entered ? radius : 0;
    const eye = flesh * (1 - .09 * approach);
    const slit = Math.max(0, 1 - closed);

    pose.position.copy(center);
    pose.rotation.set(0, 0, 0);
    pose.scale.setScalar(flesh);
    pose.updateMatrix();
    meshes.socket?.setMatrixAt(index, pose.matrix);
    center.z -= radius * (.12 * approach + .32 * motion.recoil);
    pose.position.copy(center);
    pose.scale.set(eye, eye * .78 * (1 - .68 * closed), eye * .68);
    pose.updateMatrix();
    meshes.sclera?.setMatrixAt(index, pose.matrix);

    pose.scale.set(flesh, flesh * .81, flesh * .78);
    pose.rotation.x = -.99 + 2.18 * closed;
    pose.updateMatrix();
    meshes.upper?.setMatrixAt(index, pose.matrix);
    pose.rotation.x = .99 - 2.18 * closed;
    pose.updateMatrix();
    meshes.lower?.setMatrixAt(index, pose.matrix);

    pose.quaternion.copy(motion.gaze);
    const iris = eye * (bloom ? .59 : .54);
    const double = bloom && index % 4 === 2;
    offset.set(0, 0, eye * .67).applyQuaternion(motion.gaze);
    pose.position.copy(center).add(offset);
    pose.scale.set(iris, iris * slit, iris);
    pose.updateMatrix();
    meshes.iris?.setMatrixAt(index, pose.matrix);

    const pupil = iris * motion.dilation * (double ? .61 : 1);
    for (let i = 0; i < 2; i++) {
      offset.set(double ? iris * (i ? .38 : -.38) : 0, double ? iris * (i ? -.09 : .09) : 0, eye * .683)
        .applyQuaternion(motion.gaze);
      pose.position.copy(center).add(offset);
      const size = i === 0 || double ? pupil : 0;
      pose.scale.set(size, size * slit * (bloom ? .88 : 1), size);
      pose.updateMatrix();
      meshes.pupil?.setMatrixAt(index * 2 + i, pose.matrix);
    }
    if (index === count - 1) {
      for (const key in meshes) {
        const mesh = meshes[key as EyePart];
        if (mesh) mesh.instanceMatrix.needsUpdate = true;
      }
    }
  });
  return null;
}

function WatchingEyes({ bloom, early, runtime }: { bloom: boolean; early: boolean; runtime: PeripheryRuntime }) {
  const scleraMap = useCanvasTexture(64, bloom ? paintPearlSclera : paintClinicalSclera);
  const irisMap = useCanvasTexture(64, bloom ? paintAmberIris : paintClinicalIris);
  const parts = useMemo(() => makeEyeParts(runtime, bloom, early, scleraMap, irisMap),
    [runtime, bloom, early, scleraMap, irisMap]);
  const sockets = early ? earlyEyeSockets : eyeSockets;
  const meshes = useMemo<EyeMeshes>(() => ({
    socket: null, sclera: null, iris: null, pupil: null, upper: null, lower: null,
  }), []);
  const scratch = useMemo(() => ({
    pose: new THREE.Object3D(), aim: new THREE.Vector3(), center: new THREE.Vector3(), projected: new THREE.Vector3(),
    heading: new THREE.Vector3(), rotation: new THREE.Quaternion(), offset: new THREE.Vector3(),
  }), []);
  useEffect(() => () => {
    for (const part of Object.values(parts)) {
      part.geometry.dispose();
      part.material.dispose();
    }
  }, [parts]);
  return <>
    {(Object.keys(parts) as EyePart[]).map(key => (
      <instancedMesh key={key} ref={mesh => { meshes[key] = mesh; }}
        args={[parts[key].geometry, parts[key].material, sockets.length * (key === 'pupil' ? 2 : 1)]}
        instanceMatrix-usage={THREE.DynamicDrawUsage} frustumCulled={false}
        castShadow={false} raycast={noRaycast} />
    ))}
    {sockets.map((socket, index) => (
      <WatchingEye key={index} socket={socket} index={index} count={sockets.length} bloom={bloom} meshes={meshes}
        runtime={runtime} scratch={scratch} />
    ))}
  </>;
}

function usePeripheryGlass(early: boolean) {
  const scene = useThree(state => state.scene);
  useEffect(() => {
    // The ribbed pane is an opaque plane in DeskScene. Preserve its texture, frame, and input handlers.
    const partition = scene.children.find(object => object.position.x === .08 &&
      object.position.y === 1.56 && object.position.z === -.82);
    const pane = partition?.children.find(object => object instanceof THREE.Mesh &&
      object.geometry instanceof THREE.PlaneGeometry &&
      object.geometry.parameters.width === 2.12);
    if (!(pane instanceof THREE.Mesh) || !(pane.material instanceof THREE.MeshStandardMaterial)) return;
    const material = pane.material;
    const { opacity, transparent, depthWrite } = material;
    material.transparent = true;
    material.depthWrite = false;
    material.opacity = early ? .83 : .61;
    material.needsUpdate = true;
    return () => {
      material.opacity = opacity;
      material.transparent = transparent;
      material.depthWrite = depthWrite;
      material.needsUpdate = true;
    };
  }, [scene, early]);
}

function SpatialPeriphery({ bloom, early, pointerEnabled }: {
  bloom: boolean; early: boolean; pointerEnabled: boolean;
}) {
  const paused = useThree(state => state.frameloop === 'demand');
  const pointer = useEcosystemPointer();
  const runtime = useMemo<PeripheryRuntime>(() => ({
    dim: { value: 1 }, time: { value: 0 }, pointer,
    flexRay: new THREE.Ray(), flexStrength: { value: 0 }, delta: 0,
    lastApparition: -Infinity, lastEyeSpawn: -Infinity,
  }), [pointer]);
  const canvas = useThree(state => state.gl.domElement);
  const input = useMemo(() => ({ ndc: new THREE.Vector2(), present: false }), []);
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  useEffect(() => {
    const move = (event: PointerEvent) => {
      const { left, top, width, height } = canvas.getBoundingClientRect();
      if (!width || !height) {
        input.present = false;
        return;
      }
      input.ndc.set((event.clientX - left) / width * 2 - 1, 1 - (event.clientY - top) / height * 2);
      input.present = Math.abs(input.ndc.x) <= 1 && Math.abs(input.ndc.y) <= 1;
    };
    const leave = () => { input.present = false; };
    const exitWindow = (event: PointerEvent) => { if (!event.relatedTarget) leave(); };
    window.addEventListener('pointermove', move, { capture: true, passive: true });
    window.addEventListener('pointerout', exitWindow);
    window.addEventListener('pointercancel', leave);
    window.addEventListener('blur', leave);
    return () => {
      pointer.active = false;
      window.removeEventListener('pointermove', move, true);
      window.removeEventListener('pointerout', exitWindow);
      window.removeEventListener('pointercancel', leave);
      window.removeEventListener('blur', leave);
    };
  }, [canvas, input, pointer]);
  const monitorFocused = useRef(false);
  usePeripheryGlass(early);
  useEffect(() => {
    // The CRT exposes its focus state on the OS root, including transitions from other close-ups.
    const screen = document.querySelector('.crt-overlay-portal .tcd-os-crt-screen');
    const update = () => { monitorFocused.current = screen?.classList.contains('crt-reading-focus') ?? false; };
    update();
    if (!screen) return;
    const observer = new MutationObserver(update);
    observer.observe(screen, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, [pointerEnabled]);
  useEffect(() => {
    // The engine supplies apparition timestamps through its subscription. Gate the other direction
    // at the same trigger so a just-returned eye cannot immediately be followed by a DOM sighting.
    const unsubscribe = horrorEventEngine.subscribe(event => {
      if (event === 'eye') runtime.lastApparition = performance.now();
    });
    const trigger = horrorEventEngine.trigger;
    const reserveEyeWindow: typeof trigger = (event, stage, options) =>
      event === 'eye' && performance.now() - runtime.lastEyeSpawn < 6000 ? false : trigger(event, stage, options);
    horrorEventEngine.trigger = reserveEyeWindow;
    return () => {
      unsubscribe();
      if (horrorEventEngine.trigger === reserveEyeWindow) horrorEventEngine.trigger = trigger;
    };
  }, [runtime]);
  useFrame(({ clock, camera, frameloop }, delta) => {
    pointer.bloom = bloom;
    pointer.active = frameloop !== 'demand' && pointerEnabled && input.present;
    if (frameloop === 'demand') return;
    runtime.time.value = clock.elapsedTime;
    runtime.delta = Math.min(delta, .05);
    runtime.dim.value = monitorFocused.current ? .65 : 1;
    camera.updateMatrixWorld();
    pointer.viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    if (pointer.active) {
      raycaster.setFromCamera(input.ndc, camera);
      pointer.ray.copy(raycaster.ray);
      const ease = runtime.flexStrength.value === 0 ? 1 : 1 - Math.exp(-runtime.delta * 3.4);
      runtime.flexRay.origin.copy(pointer.ray.origin);
      runtime.flexRay.direction.lerp(pointer.ray.direction, ease).normalize();
    }
    runtime.flexStrength.value = damp(runtime.flexStrength.value,
      pointer.active && !early ? (bloom ? -.017 : .018) : 0, pointer.active ? 3.6 : 2.4, runtime.delta);
  }, -.5);
  return <group visible={!paused}>
    {!early && <LargePeriphery bloom={bloom} runtime={runtime} />}
    <WatchingEyes key={early ? 'early' : bloom ? 'bloom' : 'rot'} bloom={bloom} early={early} runtime={runtime} />
  </group>;
}

export function OrganicMutations3D({ actStage, route, deskLampOn, paper, pointerEnabled }: StageProps & {
  deskLampOn: boolean; paper: PaperSamplerRef; pointerEnabled: boolean;
}) {
  if (actStage === 1) return null;
  if (actStage === 2) return <>
    <SeepageRings />
    <SpatialPeriphery early bloom={false} pointerEnabled={pointerEnabled} />
  </>;
  if (route === 'neutral') return null;
  return <>
    <EnvironmentalGrowth bloom={route === 'B'} deskLampOn={deskLampOn} />
    <SpatialPeriphery early={false} bloom={route === 'B'} pointerEnabled={pointerEnabled} />
    {route === 'A' && <>
      <Crawlers paper={paper} />
      <Maggots paper={paper} />
      <FlyingInsects />
    </>}
  </>;
}
