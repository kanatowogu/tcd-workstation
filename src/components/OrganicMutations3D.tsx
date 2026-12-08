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
    const u = uv.getX(i), v = uv.getY(i);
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
    wet.fillStyle = kind === 'bone' ? '#dedede' : '#999999';
    wet.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 44; i++) {
      const x = (i * 41 + i * i * 3) % 128;
      const y = (i * 67 + i * i * 9) % 128;
      ctx.fillStyle = kind === 'bone' ? edge : vessel;
      ctx.globalAlpha = 0.44;
      ctx.beginPath();
      ctx.ellipse(x, y, 1 + i % 3, 2 + i % 6, i * 0.74, 0, TAU);
      ctx.fill();
      wet.fillStyle = '#555555';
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
      texture.magFilter = texture.minFilter = THREE.NearestFilter;
      texture.generateMipmaps = false;
    }
    const finish = {
      map, roughnessMap, roughness: Math.min(1, roughness * 1.5), flatShading: false,
      side: THREE.DoubleSide, emissive: body,
      emissiveIntensity: kind === 'fascia' ? 0.075 : 0.10,
    };
    if (kind === 'bone' || kind === 'root' || kind === 'corolla') return new THREE.MeshStandardMaterial(finish);
    return new THREE.MeshPhysicalMaterial({
      ...finish, clearcoat: kind === 'fascia' ? 0.64 : 0.24,
      clearcoatRoughness: 0.25, transparent: kind === 'petal', opacity: kind === 'petal' ? 0.83 : 1, depthWrite: kind !== 'petal', forceSinglePass: kind === 'petal',
      sheen: kind === 'velvet' ? 0.85 : 0, sheenColor: new THREE.Color(edge),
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

function strandGeometry({ points, radius, ribs = 0 }: Strand) {
  const curve = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
  const segments = Math.max(16, points.length * 7, ribs * 4);
  const radialSegments = 7;
  const geometry = new THREE.TubeGeometry(curve, segments, radius, radialSegments, false);
  const position = geometry.attributes.position;
  const normals = geometry.attributes.normal;
  const center = new THREE.Vector3();
  for (let ring = 0; ring <= segments; ring++) {
    const u = ring / segments;
    curve.getPointAt(u, center);
    const taper = 0.2 + 0.8 * Math.pow(1 - u, 0.46) + 0.16 * Math.sin(u * 19);
    const rib = ribs ? (0.8 + 0.3 * Math.pow(0.5 + 0.5 * Math.cos(u * Math.PI * 2 * ribs), 2)) : 1;
    for (let spoke = 0; spoke <= radialSegments; spoke++) {
      const i = ring * (radialSegments + 1) + spoke;
      const width = radius * taper * rib * (1 + 0.16 * Math.sin(spoke * 0.9 + u * 13));
      position.setXYZ(i, center.x + normals.getX(i) * width,
        center.y + normals.getY(i) * width, center.z + normals.getZ(i) * width);
    }
  }
  geometry.computeVertexNormals();
  return geometry;
}

function Tendons({ strands, materials, phase = 0 }: {
  strands: Strand[]; materials: TissueMaterials; phase?: number;
}) {
  const meshes = useMemo(() => {
    const batches = new Map<Tissue, THREE.BufferGeometry[]>();
    strands.forEach((strand, index) => {
      const geometry = strandGeometry(strand);
      const uv = geometry.attributes.uv;
      const wave = new Float32Array(uv.count * 2);
      for (let i = 0; i < uv.count; i++) {
        const u = uv.getX(i);
        wave[i * 2] = Math.sin(Math.PI * u) * strand.radius * 0.15;
        wave[i * 2 + 1] = -u * 9 + index + phase;
      }
      geometry.setAttribute('wave', new THREE.BufferAttribute(wave, 2));
      const batch = batches.get(strand.material);
      if (batch) batch.push(geometry);
      else batches.set(strand.material, [geometry]);
    });
    return Array.from(batches, ([kind, batch]) => {
      const geometry = mergeGeometries(batch)!;
      batch.forEach(part => part.dispose());
      const wave = geometry.attributes.wave.array as Float32Array;
      geometry.deleteAttribute('wave');
      const position = geometry.getAttribute('position') as THREE.BufferAttribute;
      position.setUsage(THREE.DynamicDrawUsage);
      geometry.computeBoundingSphere();
      if (geometry.boundingSphere) geometry.boundingSphere.radius += 0.01;
      return {
        geometry, wave, rest: (position.array as Float32Array).slice(),
        material: materials[kind],
      };
    });
  }, [strands, materials, phase]);
  useEffect(() => () => meshes.forEach(({ geometry }) => geometry.dispose()), [meshes]);
  const nextPulse = useRef(0);
  useFrame(({ clock }) => {
    if (clock.elapsedTime < nextPulse.current) return;
    nextPulse.current = clock.elapsedTime + 1 / 28;
    const t = clock.elapsedTime * 1.75;
    for (const { geometry, rest, wave } of meshes) {
      const position = geometry.attributes.position;
      const normals = geometry.attributes.normal.array as Float32Array;
      const values = position.array as Float32Array;
      for (let i = 0; i < position.count; i++) {
        const pulse = Math.sin(t + wave[i * 2 + 1]) * wave[i * 2];
        const offset = i * 3;
        values[offset] = rest[offset] + normals[offset] * pulse;
        values[offset + 1] = rest[offset + 1] + normals[offset + 1] * pulse;
        values[offset + 2] = rest[offset + 2] + normals[offset + 2] * pulse;
      }
      position.needsUpdate = true;
    }
  });
  return <>{meshes.map(({ geometry, material }, i) =>
    <mesh key={i} geometry={geometry} material={material} castShadow={false} raycast={noRaycast} />)}</>;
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
      const across = -0.835 + u * (0.28 - 0.08 * v);
      const topStart = 0.44 + 0.10 * u + 0.03 * Math.sin(u * 22);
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
  useFrame(({ clock }) => {
    group.current?.children.forEach((mesh, i) => {
      mesh.scale.y = (0.027 - i * 0.0029) * (1 + 0.09 * Math.sin(clock.elapsedTime * 1.9 - i));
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
  const strands = useMemo(() => drawerStrands.map(strand => {
    const geometry = strandGeometry(strand);
    return { geometry, rest: (geometry.attributes.position.array as Float32Array).slice() };
  }), []);
  useEffect(() => () => {
    material.dispose();
    strands.forEach(({ geometry }) => geometry.dispose());
  }, [material, strands]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    material.emissiveIntensity = 0.18 + Math.sin(t * 1.4) * 0.07;
    strands.forEach(({ geometry, rest }, strand) => {
      const drawer = drawers.current?.[Math.floor(strand / 3)];
      if (!drawer) return;
      const position = geometry.attributes.position;
      for (let i = 0; i < position.count; i++) {
        const u = geometry.attributes.uv.getX(i);
        const slack = Math.sin(u * Math.PI);
        position.setXYZ(i, rest[i * 3] + drawer.position.x * u,
          rest[i * 3 + 1] - slack * Math.max(0, drawer.position.z) * 0.095
            + slack * Math.sin(t * 2 - u * 8 + strand) * 0.002,
          rest[i * 3 + 2] + drawer.position.z * u);
      }
      position.needsUpdate = true;
    });
  });
  return <>{strands.map(({ geometry }, i) =>
    <mesh key={i} geometry={geometry} material={material} frustumCulled={false} raycast={noRaycast} castShadow={false} />)}</>;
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
  { points: [[-0.83, 0.699, 0.586], [-0.831, 0.74, 0.655], [-0.804, 0.765, 0.633],
    [-0.718, 0.766, 0.578], [-0.623, 0.765, 0.589], [-0.56, 0.763, 0.626],
    [-0.382, 0.763, 0.626]], radius: 0.025, material: 'root', ribs: 22 },
  { points: [[-0.718, 0.766, 0.578], [-0.73, 0.778, 0.497], [-0.71, 0.80, 0.437],
    [-0.747, 0.839, 0.447]], radius: 0.016, material: 'velvet', ribs: 10 },
  { points: [[-0.56, 0.763, 0.626], [-0.535, 0.754, 0.651], [-0.482, 0.717, 0.653],
    [-0.413, 0.711, 0.651]], radius: 0.013, material: 'velvet', ribs: 8 },
  { points: [[-0.382, 0.763, 0.626], [-0.04, 0.755, 0.646], [0.35, 0.761, 0.64],
    [0.64, 0.756, 0.655], [0.81, 0.783, 0.662], [0.90, 0.821, 0.622],
    [1.043, 0.835, 0.557]], radius: .014, material: 'root', ribs: 33 },
];

type BloomSpecies = 'calyx' | 'orchid' | 'mug';

function FloraOrgan({ position, scale, rotation = [0, 0, 0], species, materials }: {
  position: Position; scale: number; rotation?: Position; species: BloomSpecies; materials: TissueMaterials;
}) {
  const core = useRef<THREE.Group>(null);
  const petals = useRef<THREE.Group>(null);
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
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    core.current?.scale.set(1 + 0.07 * Math.sin(t * 2), 1 + 0.14 * Math.sin(t * 2.4), 1);
    petals.current?.children.forEach((petal, i) => {
      petal.rotation.x = 0.08 * Math.sin(t * 1.6 - i * 0.71) + (species === 'mug' && i % 2 === 1 ? -0.26 : 0);
    });
  });
  return <group position={position} scale={scale} rotation={rotation}>
    <mesh material={materials.root} scale={[0.29, 0.22, 0.29]} raycast={noRaycast}>
      <sphereGeometry args={[1, 11, 6]} />
    </mesh>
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

type CrawlerState = 'crawl' | 'pause' | 'antennae-twitch' | 'turn' | 'flee';
interface Crawler {
  x: number; z: number; direction: number; target: number; state: CrawlerState; cooldown: number;
  phase: number; feelers: number; pace: number; size: number; side: number; bodyY: number;
}
const crawlerSeeds = [
  [-0.48, 0.17], [0.46, 0.53], [0.54, 0.12], [-0.41, 0.56], [0.16, 0.58], [-0.24, 0.06],
  [0.23, 0.51], [0.46, 0.32], [0.237, 0.84], [-0.237, 0.61],
];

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

const roachPerches: Position[] = [crtPerch(-.31, -.108), cabinet(.18, 1.28, .246), [-.798, .759, .653]];

function Crawlers({ paper, active }: { paper: PaperSamplerRef; active: boolean }) {
  const map = useCanvasTexture(64, paintChitin);
  const shells = useRef<THREE.InstancedMesh>(null);
  const legs = useRef<THREE.InstancedMesh>(null);
  const color = useMemo(() => new THREE.Color(), []);
  const pointerRay = useMemo(() => new THREE.Raycaster(), []);
  const pointerPresent = useRef(false);
  const canvas = useThree(state => state.gl.domElement);
  useEffect(() => {
    const enter = () => { pointerPresent.current = true; };
    const leave = () => { pointerPresent.current = false; };
    canvas.addEventListener('pointermove', enter);
    canvas.addEventListener('pointerleave', leave);
    return () => {
      canvas.removeEventListener('pointermove', enter);
      canvas.removeEventListener('pointerleave', leave);
    };
  }, [canvas]);
  const scratch = useMemo(() => ({
    root: new THREE.Object3D(), part: new THREE.Object3D(), start: new THREE.Vector3(),
    end: new THREE.Vector3(), joint: new THREE.Vector3(), direction: new THREE.Vector3(),
    closest: new THREE.Vector3(), origin: new THREE.Vector3(), matrix: new THREE.Matrix4(),
  }), []);
  const insects = useMemo(() => [...crawlerSeeds, ...roachPerches.map(([x, , z]): [number, number] => [x, z])]
    .map(([x, z], i): Crawler => ({
    x, z, direction: i * 1.41, target: 0, state: 'crawl', cooldown: 1.3 + i * 0.37,
    phase: i * 2, feelers: 0, pace: 0, size: 0.80 + i % 5 * 0.117, side: i >= 8 ? Math.sign(x) : 0, bodyY: DESK_TOP_Y + 0.004,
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

  useFrame(({ pointer, camera, clock }, delta) => {
    const shellMesh = shells.current;
    const legMesh = legs.current;
    if (!shellMesh || !legMesh) return;
    const { root, part, start, end, joint, direction, closest, origin, matrix } = scratch;
    const t = clock.elapsedTime;
    const dt = Math.min(delta, 0.045);
    const watchPointer = active && pointerPresent.current;
    if (watchPointer) pointerRay.setFromCamera(pointer, camera);
    insects.forEach((bug, i) => {
      const perch = roachPerches[i - crawlerSeeds.length];
      const wall = !perch && bug.side !== 0;
      if (perch) root.position.set(...perch);
      else if (wall) {
        root.position.set(0.237 * bug.side, bug.z, 0.285).applyAxisAngle(THREE.Object3D.DEFAULT_UP, 0.08);
        root.position.add(origin.set(-1.15, 0, -0.06));
      } else {
        const surface = deskInsectY(paper, bug.x, bug.z);
        bug.bodyY = Math.max(surface, THREE.MathUtils.damp(bug.bodyY, surface, 34, dt));
        root.position.set(bug.x, bug.bodyY, bug.z);
      }
      const near = watchPointer && pointerRay.ray.distanceSqToPoint(root.position) < 0.10 ** 2;
      bug.cooldown -= dt;
      if (perch) {
        bug.direction = i * 1.3 + .18 * Math.sin(t * 1.6 + i);
        bug.state = Math.sin(t * 1.27 + i) > .3 ? 'antennae-twitch' : 'pause';
      } else if (near && bug.state !== 'flee') {
        pointerRay.ray.closestPointToPoint(root.position, closest);
        bug.state = 'flee';
        bug.cooldown = 0.65;
        bug.target = wall ? (root.position.y > closest.y ? 0 : Math.PI)
          : Math.atan2(root.position.x - closest.x, root.position.z - closest.z);
      } else if (bug.cooldown < 0) {
        switch (bug.state) {
          case 'crawl': bug.state = 'pause'; bug.cooldown = 0.23 + i % 3 * 0.15; break;
          case 'pause': bug.state = 'antennae-twitch'; bug.cooldown = 0.62; break;
          case 'antennae-twitch':
          case 'flee':
            bug.state = 'turn';
            bug.target = wall ? Math.PI - bug.direction : bug.direction + Math.sin(t * 1.6 + i * 4) * 1.84;
            bug.cooldown = 0.46;
            break;
          case 'turn': bug.state = 'crawl'; bug.cooldown = 1.7 + 1.2 * Math.sin(i + t) ** 2; break;
        }
      }
      if (bug.state === 'turn' || bug.state === 'flee') {
        const error = Math.atan2(Math.sin(bug.target - bug.direction), Math.cos(bug.target - bug.direction));
        bug.direction += THREE.MathUtils.clamp(error, -dt * 14, dt * 14);
      }
      const moving = bug.state === 'crawl' || bug.state === 'flee';
      const speed = moving ? (bug.state === 'flee' ? 0.21 : 0.045 + i % 4 * 0.009) : 0;
      const nextX = wall ? bug.x : bug.x + Math.sin(bug.direction) * speed * dt;
      const nextZ = bug.z + Math.cos(bug.direction) * speed * dt;
      if (moving && (wall ? nextZ > 0.12 && nextZ < 1.21 : deskClear(nextX, nextZ, 0.023))) {
        bug.x = nextX;
        bug.z = nextZ;
      } else if (moving) {
        bug.target = bug.direction + (wall ? Math.PI : Math.PI * (0.53 + 0.25 * Math.sin(t + i)));
        bug.state = 'turn';
        bug.cooldown = 0.37;
      }
      bug.pace = THREE.MathUtils.damp(bug.pace, moving ? (speed > 0.1 ? 1 : 0.7) : 0.03, 15, dt);
      bug.phase += dt * (speed > 0.1 ? 38 : 23) * bug.pace;
      bug.feelers = THREE.MathUtils.damp(bug.feelers, bug.state === 'antennae-twitch' ? 1 : 0.3, 12, dt);

      root.rotation.set(0, 0, 0);
      if (wall) {
        root.rotateY(0.08);
        root.rotateX(Math.PI / 2);
        root.rotateY(Math.PI - bug.direction);
      } else root.rotateY(bug.direction);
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
          const twitch = Math.sin(t * 28 + limb * 4 + i) * 0.0033 * bug.feelers;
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

const maggotAnchors: Position[] = [
  [-0.31, 0, 0.44], [-0.47, 0, 0.37], [0.05, 0, 0.37], [0.31, 0, 0.51], [0.42, 0, 0.34],
  [0.15, 0, 0.57], [0.55, 0, 0.44], cabinet(-0.16, 0.032, 0.283), cabinet(0.09, 0.039, 0.283),
];

function Maggots({ rim = false, paper }: { rim?: boolean; paper?: PaperSamplerRef }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const scratch = useMemo(() => new THREE.Object3D(), []);
  const count = rim ? 2 : maggotAnchors.length;
  const segments = 8;
  useFrame(({ clock }) => {
    const target = mesh.current;
    if (!target) return;
    const t = clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      const [x, y, z] = maggotAnchors[i];
      const wall = !rim && i >= 7;
      const walk = t * (0.57 + i * 0.026) + i * 2.4;
      for (let s = 0; s < segments; s++) {
        const u = s / (segments - 1);
        const wave = Math.sin(t * 6.5 - u * 5 + i * 1.7);
        const along = (u - 0.5) * 0.027 + wave * 0.0016;
        const lift = (0.004 + 0.004 * wave) * Math.sin(Math.PI * u);
        const radius = (0.62 + 0.38 * Math.sin(Math.PI * u)) * (1 - 0.065 * wave);
        const sx = x + Math.sin(walk) * 0.032 + along;
        const sz = z + Math.sin(walk * 0.74) * 0.008 + 0.002 * wave;
        if (rim) {
          const a = i * 2.8 + walk * 0.3 + along / 0.044;
          scratch.position.set(Math.cos(a) * 0.044, 0.092 + lift * 0.58, Math.sin(a) * 0.044);
          scratch.rotation.y = -a + Math.PI / 2;
        } else if (wall) {
          scratch.position.set(sx, y + 0.005 * Math.sin(walk), z - (sx - x) * 0.08 + 0.003 + lift);
          scratch.rotation.y = 0.08;
        } else {
          scratch.position.set(sx, (paper ? deskInsectY(paper, sx, sz) : DESK_TOP_Y + 0.004) + 0.0016 + lift, sz);
          scratch.rotation.y = -0.14 * Math.sin(walk);
        }
        scratch.scale.set(0.0031 * radius, 0.0028 * radius, 0.0031 * radius).multiplyScalar(rim ? 0.73 : 1);
        scratch.updateMatrix();
        target.setMatrixAt(i * segments + s, scratch.matrix);
      }
    }
    target.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={mesh} args={[undefined, undefined, count * segments]} frustumCulled={false}
    instanceMatrix-usage={THREE.DynamicDrawUsage} castShadow={false} raycast={noRaycast}>
    <sphereGeometry args={[1, 8, 5]} />
    <meshPhysicalMaterial color="#ead5ad" roughness={0.32} clearcoat={0.42} sheen={0.25}
      sheenColor="#fbdcaa" transparent opacity={0.94} flatShading={false} />
  </instancedMesh>;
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

function FlyingInsects({ butterflies = false, includeFlight = true }: { butterflies?: boolean; includeFlight?: boolean }) {
  const paint = useMemo(() => (ctx: CanvasRenderingContext2D) => paintWing(ctx, butterflies), [butterflies]);
  const map = useCanvasTexture(64, paint);
  const bodies = useRef<THREE.InstancedMesh>(null);
  const wings = useRef<THREE.InstancedMesh>(null);
  const pose = useMemo(() => ({
    root: new THREE.Object3D(), part: new THREE.Object3D(), tangent: new THREE.Vector3(), matrix: new THREE.Matrix4(),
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
  useFrame(({ clock }) => {
    if (!bodies.current || !wings.current) return;
    const bodyMesh = bodies.current;
    const wingMesh = wings.current;
    const { root, part, tangent, matrix } = pose;
    const t = clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      const perch = perches[i - airborne];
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
        const phase = t * (butterflies ? 21 + i : 118 + i * 3) + i * 1.67;
        const lift = butterflies ? Math.sin(phase) * (0.84 + 0.24 * Math.cos(t * 2.9 + i)) : 0.56 * Math.sin(phase);
        const groom = Math.max(0, Math.sin(t * 1.27 + i * 2)) ** 9;
        const fold = (landed || perch) && !butterflies ? (j ? -.8 : .8) : 0;
        const stroke = perch
          ? butterflies ? .48 + .66 * groom * Math.sin(phase) : .11 + .35 * groom * Math.abs(Math.sin(t * 26 + j))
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
  const branches = colonies.flatMap(({ anchor, tip: [x, y, z], radius }, i) => {
    const [ax, ay, az] = anchor;
    const side = i % 2 ? -1 : 1;
    const drop = az > .60 && ay < .76 ? 1 : i < rearColonies.length ? -1 : Math.sign(y - ay);
    const bend = (i < rearColonies.length ? .59 : .28) * radius * side;
    const middle: Position = [(ax + x) / 2 + bend, (ay + y) / 2, (az + z) / 2 + radius * .43];
    return [
      { points: [anchor, middle, [x, y, z]], radius: radius * .29, ribs: 7, material: rind },
      ...[1, 2, 3].map((branch): Strand => {
        const angle = i * 2.41 + branch * 2.1;
        const reach = radius * (1.1 + branch * .22 + .35 * Math.sin(angle));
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

function TissueBatch({ instances, geometry, material }: {
  instances: TissueInstance[]; geometry: THREE.BufferGeometry; material: THREE.Material;
}) {
  const mesh = useInstancePlacement(instances);
  return <instancedMesh ref={mesh} args={[geometry, material, instances.length]} raycast={noRaycast} />;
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
    colonies.forEach(({ anchor, tip: [x, y, z], radius }, i) => {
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
    <TissueBatch instances={organs} geometry={lobe} material={organMaterial} />
    <TissueBatch instances={buds} geometry={lobe} material={budMaterial} />
    <TissueBatch instances={polyps} geometry={polyp} material={bloom ? materials.root : materials.bone} />
  </>;
}

const starFlowers = colonies.flatMap(({ tip, flower }) => flower ? [{ ...flower, tip }] : []);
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
  const petalMaterials = useMemo(() => [materials.corolla, materials.petal].map(material => {
    const shaded = material.clone();
    shaded.vertexColors = true;
    return shaded;
  }), [materials]);
  useEffect(() => () => petalMaterials.forEach(material => material.dispose()), [petalMaterials]);
  const { petal, center, pose, matrix, mounts, hearts } = useMemo(() => {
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
      mount.updateMatrix();
      return mount;
    });
    const hearts: TissueInstance[] = starFlowers.map(({ tip, size, rotation }, i) => {
      const position = new THREE.Vector3(0, .39, 0).applyMatrix4(mounts[i].matrix);
      return { position: position.toArray(), rotation, scale: [size * .25, size * .36, size * .24] };
    });
    return { petal, center: new THREE.SphereGeometry(1, 10, 7),
      pose: new THREE.Object3D(), matrix: new THREE.Matrix4(), mounts, hearts };
  }, []);
  useEffect(() => () => { petal.dispose(); center.dispose(); }, [petal, center]);
  useFrame(({ clock }) => {
    for (const [layer, mesh] of [outer.current, membranes.current].entries()) {
      if (!mesh) continue;
      mounts.forEach((mount, i) => {
        for (let p = 0; p < starPetalCount; p++) {
          const beat = clock.elapsedTime * 1.85 - p * .94 + i * 1.67;
          pose.position.set(0, layer * .14, 0);
          pose.rotation.set(-layer * .32 + .11 * Math.sin(beat), p * TAU / starPetalCount + layer * .49, .10 * Math.cos(beat), 'YXZ');
          const taper = 1 - layer * .34;
          pose.scale.set(taper, taper, taper * (.85 + .21 * Math.sin(p * 2.6 + i)));
          pose.updateMatrix();
          mesh.setMatrixAt(i * starPetalCount + p, matrix.multiplyMatrices(mount.matrix, pose.matrix));
        }
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  });
  const count = starFlowers.length * starPetalCount;
  return <>
    <TissueBatch instances={hearts} geometry={center} material={materials.velvet} />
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
  ray: THREE.Ray;
  pointerActive: boolean;
  lastApparition: number;
  lastEyeSpawn: number;
};

function peripheryMaterial<T extends THREE.MeshStandardMaterial>(
  material: T, runtime: PeripheryRuntime, travellingVeins = false,
): T {
  material.onBeforeCompile = shader => {
    shader.uniforms.peripheryDim = runtime.dim;
    shader.uniforms.peripheryTime = runtime.time;
    shader.fragmentShader = `
      uniform float peripheryDim;
      uniform float peripheryTime;
    ` + shader.fragmentShader.replace('#include <opaque_fragment>', `
      outgoingLight *= peripheryDim;
      #include <opaque_fragment>
    `);
    if (travellingVeins) {
      shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `
        #include <emissivemap_fragment>
        totalEmissiveRadiance *= 0.68 + 0.32 * sin(6.2831853 * (peripheryTime * 0.3 - vEmissiveMapUv.x));
      `);
    }
  };
  material.customProgramCacheKey = () => travellingVeins ? 'periphery-veins' : 'periphery';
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

function lowPolyTube(points: Position[], start: number, end: number, sides = 6, segments = 12, ribs = 0) {
  const path = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
  const tube = new THREE.TubeGeometry(path, segments, 1, sides, false);
  const position = tube.attributes.position;
  const normal = tube.attributes.normal;
  const center = new THREE.Vector3();
  for (let ring = 0; ring <= segments; ring++) {
    const u = ring / segments;
    path.getPointAt(u, center);
    for (let spoke = 0; spoke <= sides; spoke++) {
      const i = ring * (sides + 1) + spoke;
      const angle = TAU * (spoke % sides) / sides;
      const ridge = ribs ? 1 - .20 * (.5 - .5 * Math.cos(TAU * u * ribs)) : 1;
      const radius = THREE.MathUtils.lerp(start, end, u) * ridge * (1 + .09 * Math.cos(angle * 2 + u * 20));
      position.setXYZ(i, center.x + normal.getX(i) * radius, center.y + normal.getY(i) * radius,
        center.z + normal.getZ(i) * radius);
    }
  }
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

function mergeOrganicParts(parts: THREE.BufferGeometry[]) {
  const geometry = mergeGeometries(parts)!;
  parts.forEach(part => part.dispose());
  return geometry;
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

  const colonyLobe = new THREE.SphereGeometry(1, 12, 8);
  const lobePosition = colonyLobe.attributes.position;
  for (let i = 0; i < lobePosition.count; i++) {
    const x = lobePosition.getX(i), y = lobePosition.getY(i), z = lobePosition.getZ(i);
    const swell = 1 + .16 * Math.sin(x * 7 + y * 6) * Math.cos(z * 6);
    lobePosition.setXYZ(i, x * swell, y, z * swell);
  }
  colonyLobe.computeVertexNormals();
  const wet = standard({ color: '#78323f', roughness: .34, emissive: '#471621', emissiveIntensity: .20, vertexColors: true });
  // Leave open pockets around the two knee-well eyes, including their alternate sockets.
  const lobes: [Position, Position][] = [
    [[-.292, .193, .022], [.066, .063, .064]],
    [[-.191, .224, -.021], [.065, .072, .044]],
    [[-.127, .166, .055], [.056, .044, .059]],
    [[.238, .192, .035], [.072, .058, .062]],
    [[.145, .17, .018], [.054, .047, .066]],
    [[.07, .211, -.018], [.053, .061, .048]],
  ];
  const flank = colonyLobe.clone().scale(.148, .137, .145);
  bakeOrganicAO(flank, [0, 0, 0], point => Math.min(Math.abs(point.x + .03), Math.abs(point.y + .56 - DESK_TOP_Y)),
    (_u, v) => v, false);
  bakeOrganicAO(colonyLobe, [0, 0, 0], point => (point.y + 1) * .055, (_u, v) => v, false);
  const microNodules = new THREE.SphereGeometry(1, 6, 4);
  bakeOrganicAO(microNodules, [0, 0, 0], point => (point.y + 1) * .047, (_u, v) => v, false);
  return [
    { geometry: arch, material: standard({ color: '#b9aa8b', roughness: .84, vertexColors: true }),
      count: 1, pose: poseArch },
    { geometry: seams, material: standard({ color: '#612231', roughness: .45, vertexColors: true }),
      count: 1, pose: poseArch },
    { geometry: trunk, material: standard({ color: '#85414c', map, roughness: .36,
      emissive: '#531023', emissiveIntensity: .23, vertexColors: true }), count: 1, pose: poseTrunk, animated: true },
    { geometry: trunkVein, material: standard({ color: '#8f303d', emissive: '#8d2130', emissiveMap: map,
      emissiveIntensity: .48, roughness: .36, vertexColors: true }, true), count: 1, pose: poseTrunk, animated: true },
    { geometry: colonyLobe, material: wet, count: lobes.length, animated: true,
      pose: (object, i, time) => {
        const [position, scale] = lobes[i];
        const pulse = 1 + .045 * Math.sin(time * 1.4 - i * 1.1);
        object.position.set(...position);
        object.rotation.set(0, i * .77, .20 * Math.sin(i * 1.9));
        object.scale.set(scale[0] * pulse, scale[1] / pulse, scale[2] * pulse);
      } },
    { geometry: flank, material: wet, count: 1,
      pose: object => { object.position.set(1.12, .56, -.35); } },
    { geometry: microNodules, material: wet, count: 7,
      pose: (object, i) => {
        const size = .012 + .012 * (.5 + .5 * Math.sin(i * 2.4));
        object.position.set(.65 + i * .049, DESK_TOP_Y + size * .24, -.553 + .008 * Math.cos(i * 1.9));
        object.rotation.y = i * 2.4;
        object.scale.set(size, size * .91, size * 1.24);
      } },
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
  const flight: PeripheryBatch['pose'] = (object, i, time) => {
    const orbit = time * TAU / 25 + i * TAU / 2;
    object.position.set(.69 * Math.sin(orbit) + i * .14, 1.48 + .12 * Math.cos(orbit),
      -1.35 + .075 * Math.cos(orbit + i));
    object.rotation.set(.31 + .12 * Math.sin(orbit), .89 * Math.cos(orbit), -.18 * Math.cos(orbit), 'YXZ');
    object.scale.setScalar(.19 + i * .042);
  };
  return [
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
      emissiveIntensity: .22, roughness: .7 }), count: 2, animated: true,
      pose: (object, i, time) => {
        flight(object, i, time);
        object.scale.multiplyScalar(.28);
        object.scale.x *= .63;
        object.scale.z *= 1.6;
      } },
    { geometry: wing, material: standard({ color: '#f5d3c0', map: wingMap, emissive: '#d3856d',
      emissiveMap: wingMap, emissiveIntensity: .42, roughness: .62,
      side: THREE.DoubleSide, forceSinglePass: true, transparent: true, opacity: .77, depthWrite: false }),
      count: 4, behindGlass: true, animated: true, pose: (object, i, time) => {
        const insect = Math.floor(i / 2);
        flight(moth, insect, time);
        object.position.copy(moth.position);
        object.quaternion.copy(moth.quaternion);
        object.scale.copy(moth.scale);
        const flap = .16 + .72 * Math.sin(time * TAU * .7 + insect * 2.4);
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

type EyeSocket = { position: Position; alternate: Position; radius: number };

const eyeSockets: EyeSocket[] = [
  { position: [-.69, 1.67, -1.11], alternate: [-.69, 1.76, -1.22], radius: .088 },
  { position: [.05, 1.81, -1.38], alternate: [.26, 1.75, -1.37], radius: .080 },
  { position: [.86, 1.58, -1.18], alternate: [.57, 1.60, -1.19], radius: .094 },
  { position: [-1.04, 1.79, -1.56], alternate: [-1.22, 1.77, -1.48], radius: .111 },
  { position: [1.06, 1.78, -1.55], alternate: [.92, 1.75, -1.55], radius: .105 },
  { position: [-1.17, 1.38, -1.07], alternate: [-1.15, 1.66, -1.08], radius: .112 },
  { position: [1.17, 1.58, -1.09], alternate: [1.16, 1.44, -1.08], radius: .111 },
  { position: [-.36, .34, .10], alternate: [-.24, .28, .14], radius: .064 },
  { position: [.34, .30, .12], alternate: [.22, .36, .08], radius: .068 },
];
const earlyEyeSockets: EyeSocket[] = [
  { position: [-.85, 1.68, -1.46], alternate: [-.73, 1.81, -1.44], radius: .055 },
  { position: [.94, 1.55, -1.50], alternate: [.84, 1.72, -1.47], radius: .050 },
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
    entered: false, blinkAt: nextBlink(), stared: 0, vanishAt: -Infinity, returnAt: -Infinity, alternate: false,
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
    if (motion.returnAt !== -Infinity && t >= motion.returnAt &&
      now - runtime.lastApparition >= 6000) {
      motion.alternate = !motion.alternate;
      motion.returnAt = motion.vanishAt = -Infinity;
      motion.blinkAt = t + nextBlink();
      motion.gaze.identity();
      runtime.lastEyeSpawn = now;
    }
    const vanishingFor = Number.isFinite(motion.vanishAt) ? t - motion.vanishAt : 0;
    const retraction = motion.entered ? THREE.MathUtils.smoothstep(vanishingFor, 0, .5) : 1;
    center.set(...(motion.alternate ? socket.alternate : socket.position));
    heading.copy(center).sub(runtime.ray.origin).normalize();
    const alignment = heading.dot(runtime.ray.direction);
    projected.copy(center).project(camera);
    const onScreen = projected.z < 1 && projected.z > -1 && Math.abs(projected.x) < 1 &&
      projected.y < 1 && projected.y > -1;
    const watching = runtime.pointerActive && onScreen && retraction === 0;
    const staredAt = watching && alignment >= stareCone;
    motion.stared = staredAt ? motion.stared + Math.min(delta, .05) : 0;
    if (motion.stared >= .6) {
      motion.stared = 0;
      motion.vanishAt = t;
      motion.returnAt = t + .5 + 20 + Math.random() * 20;
    }

    aim.copy(eyeForward);
    if (watching) {
      const distance = (center.z - runtime.ray.origin.z) / runtime.ray.direction.z;
      if (distance > 0 && Number.isFinite(distance)) {
        runtime.ray.at(distance, aim).sub(center);
        const lateral = Math.hypot(aim.x, aim.y);
        const angle = Math.min(maxEyeTurn, Math.atan2(lateral, .46));
        aim.set(aim.x, aim.y, 0).multiplyScalar(Math.sin(angle) / Math.max(lateral, 1e-6));
        aim.z = Math.cos(angle);
      }
    }
    const lag = 1 - Math.exp(-delta / .18);
    motion.gaze.slerp(rotation.setFromUnitVectors(eyeForward, aim), lag);
    const approach = watching ? THREE.MathUtils.smoothstep(alignment, stareCone, 1) : 0;
    motion.dilation = THREE.MathUtils.lerp(motion.dilation, .55 + .20 * approach, lag);

    const openingTime = bloom ? .28 : .22;
    const blinkTime = t - motion.blinkAt;
    if (blinkTime > .14 + openingTime) motion.blinkAt = t + nextBlink();
    const blink = blinkTime < .14 ? THREE.MathUtils.smoothstep(blinkTime, 0, .14)
      : 1 - THREE.MathUtils.smoothstep(blinkTime, .14, .14 + openingTime);
    const closed = Math.max(blink, THREE.MathUtils.smoothstep(vanishingFor, 0, .14));
    const radius = socket.radius;
    const flesh = radius * (1 - retraction);
    const eye = flesh * (1 - .14 * approach);
    const slit = Math.max(0, 1 - closed);
    center.z -= radius * (.25 * approach + retraction);

    pose.position.copy(center);
    pose.rotation.set(0, 0, 0);
    pose.scale.setScalar(flesh);
    pose.updateMatrix();
    meshes.socket?.setMatrixAt(index, pose.matrix);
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
  const runtime = useMemo<PeripheryRuntime>(() => ({
    dim: { value: 1 }, time: { value: 0 }, ray: new THREE.Ray(), pointerActive: false,
    lastApparition: -Infinity, lastEyeSpawn: -Infinity,
  }), []);
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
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
  useFrame(({ clock, camera, pointer }) => {
    if (paused) return;
    runtime.time.value = clock.elapsedTime;
    runtime.dim.value = monitorFocused.current ? .65 : 1;
    runtime.pointerActive = pointerEnabled;
    camera.updateMatrixWorld();
    raycaster.setFromCamera(pointer, camera);
    runtime.ray.copy(raycaster.ray);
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
      <Crawlers paper={paper} active={pointerEnabled} />
      <Maggots paper={paper} />
      <FlyingInsects />
    </>}
  </>;
}
