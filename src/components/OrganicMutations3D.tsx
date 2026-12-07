import { useEffect, useMemo, useRef } from 'react';
import type { ReactNode } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { ActStage } from '../types';
import { crtShellRidge, DESK_TOP_Y } from '../utils/deskGeometry';
import type { DeskPaperSampler } from '../utils/deskGeometry';

type Route = 'neutral' | 'A' | 'B';
type Position = [number, number, number];
interface StageProps {
  actStage: ActStage;
  route: Route;
}

const TAU = Math.PI * 2;
const noRaycast = () => {};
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


type Tissue = 'fascia' | 'bone' | 'root' | 'petal' | 'velvet';
type Strand = { points: Position[]; radius: number; material: Tissue; ribs?: number };
type TissueMaterials = Record<Tissue, THREE.MeshStandardMaterial>;

function createTissueMaterials(): TissueMaterials {
  const palettes: Record<Tissue, [string, string, string, number]> = {
    fascia: ['#6d3028', '#2b1716', '#ca7462', 0.23],
    bone: ['#b69365', '#513024', '#ebc897', 0.81],
    root: ['#d8ad98', '#8b374e', '#f7d9b9', 0.47],
    petal: ['#e6a799', '#9f4259', '#ffddac', 0.41],
    velvet: ['#9f4256', '#471c32', '#ec9d92', 0.58],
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
    if (kind === 'bone' || kind === 'root') return new THREE.MeshStandardMaterial(finish);
    return new THREE.MeshPhysicalMaterial({
      ...finish, clearcoat: kind === 'fascia' ? 0.64 : 0.24,
      clearcoatRoughness: 0.25, transparent: kind === 'petal', opacity: kind === 'petal' ? 0.9 : 1,
      sheen: kind === 'velvet' ? 0.85 : 0, sheenColor: new THREE.Color(edge),
    });
  };
  return { fascia: make('fascia'), bone: make('bone'), root: make('root'), petal: make('petal'), velvet: make('velvet') };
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
  useFrame(({ clock }) => {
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
  { points: [[0.44, 1.22, -0.788], [0.48, 1.45, -0.779], [0.43, 1.64, -0.772], [0.47, 1.86, -0.797], [0.61, 1.9, -0.79]], radius: 0.027, ribs: 16, material: 'fascia' },
  ...Array.from({ length: 12 }, (_, i): Strand => {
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
      const fold = Math.pow(Math.sin(Math.PI * u), 0.8);
      const across = -0.835 + u * (0.41 - 0.10 * v);
      const topStart = 0.44 + 0.10 * u + 0.03 * Math.sin(u * 22);
      if (v < 0.61) {
        const amount = v / 0.61;
        vertices.setXYZ(i, across,
          0.758 + 0.013 * fold * Math.sin(amount * Math.PI) * (0.52 + 0.5 * Math.sin(u * 48 + v * 7)),
          THREE.MathUtils.lerp(topStart, 0.6555, amount));
      } else {
        const amount = (v - 0.61) / 0.39;
        vertices.setXYZ(i, across, 0.758 - amount * (0.071 + fold * (0.045 + 0.025 * Math.sin(u * 29))),
          THREE.MathUtils.lerp(0.6555, 0.617, amount) + 0.015 * fold * Math.sin(amount * Math.PI));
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
  return <mesh geometry={geometry} material={materials.fascia} raycast={noRaycast} receiveShadow castShadow={false} />;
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
      {[[-0.004, 0.013, -0.081], [-0.012, 0.008, -0.044], [0.001, 0.006, -0.013], [0.014, 0.005, 0.014], [0.020, -0.012, 0.052]].map(([x, y, z], i) =>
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
];

const deskRoots: Strand[] = [
  { points: [[-0.83, 0.699, 0.586], [-0.831, 0.74, 0.655], [-0.804, 0.765, 0.633],
    [-0.718, 0.766, 0.578], [-0.623, 0.765, 0.589], [-0.56, 0.763, 0.626],
    [-0.382, 0.763, 0.626]], radius: 0.025, material: 'root', ribs: 22 },
  { points: [[-0.718, 0.766, 0.578], [-0.73, 0.778, 0.497], [-0.71, 0.80, 0.437],
    [-0.747, 0.839, 0.447]], radius: 0.016, material: 'velvet', ribs: 10 },
  { points: [[-0.56, 0.763, 0.626], [-0.535, 0.754, 0.651], [-0.482, 0.717, 0.653],
    [-0.413, 0.711, 0.651]], radius: 0.013, material: 'velvet', ribs: 8 },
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
  const insects = useMemo(() => crawlerSeeds.map(([x, z], i): Crawler => ({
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
      const wall = bug.side !== 0;
      if (wall) {
        root.position.set(0.237 * bug.side, bug.z, 0.285).applyAxisAngle(THREE.Object3D.DEFAULT_UP, 0.08);
        root.position.add(origin.set(-1.15, 0, -0.06));
      } else {
        const surface = deskInsectY(paper, bug.x, bug.z);
        bug.bodyY = Math.max(surface, THREE.MathUtils.damp(bug.bodyY, surface, 34, dt));
        root.position.set(bug.x, bug.bodyY, bug.z);
      }
      const near = watchPointer && pointerRay.ray.distanceSqToPoint(root.position) < 0.10 ** 2;
      bug.cooldown -= dt;
      if (near && bug.state !== 'flee') {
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
  [[-0.62, 1.18, 0.21], [-0.51, 1.36, 0.24], [-0.34, 1.43, 0.36], [-0.18, 1.39, 0.43], [-0.27, 1.23, 0.37], [-0.51, 1.13, 0.29]],
  [[0.32, 1.72, -0.30], [0.55, 1.78, -0.27], [0.68, 1.74, -0.08], [0.53, 1.71, 0.15], [0.32, 1.75, 0.05], [0.17, 1.77, -0.17]],
  [[0.64, 1.09, 0.18], [0.51, 1.22, 0.23], [0.28, 1.31, 0.32], [0.22, 1.24, 0.48], [0.47, 1.08, 0.44], [0.68, 1.0, 0.32]],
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

function FlyingInsects({ butterflies = false }: { butterflies?: boolean }) {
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
  const count = butterflies ? 6 : 5;
  useFrame(({ clock }) => {
    if (!bodies.current || !wings.current) return;
    const bodyMesh = bodies.current;
    const wingMesh = wings.current;
    const { root, part, tangent, matrix } = pose;
    const t = clock.elapsedTime;
    for (let i = 0; i < count; i++) {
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
      root.updateMatrix();
      for (let j = 0; j < 3; j++) {
        part.rotation.set(0, 0, 0);
        part.position.set(0, 0, (1 - j) * bodySize * 0.7);
        part.scale.set(bodySize * (j === 1 ? 0.53 : 0.45), bodySize * 0.46, bodySize * (j === 2 ? 0.8 : 0.57));
        part.updateMatrix();
        bodyMesh.setMatrixAt(i * 3 + j, matrix.multiplyMatrices(root.matrix, part.matrix));
      }
      for (let j = 0; j < 2; j++) {
        const span = butterflies ? 0.032 + i % 3 * 0.006 : 0.014;
        const phase = t * (butterflies ? 39 + i : 118 + i * 3) + i * 1.67;
        const lift = butterflies ? Math.sin(phase) * (0.84 + 0.24 * Math.cos(t * 2.9 + i)) : 0.56 * Math.sin(phase);
        const fold = landed ? (j ? -0.8 : 0.8) : 0;
        const stroke = landed ? 0.10 : aboveCasing && root.position.y < 1.62 ? Math.max(0, lift) : lift;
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
        iridescenceIOR={1.48} transparent depthWrite={false} flatShading={false} />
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

function EnvironmentalGrowth({ bloom, deskLampOn }: { bloom: boolean; deskLampOn: boolean }) {
  const materials = useTissueMaterials();
  if (bloom) return <>
    <Tendons strands={crtRoots} materials={materials} />
    <Tendons strands={deskRoots} materials={materials} phase={1.7} />
    <FloraOrgan position={[-0.747, 0.839, 0.447]} rotation={[0.41, -0.31, 0.50]} scale={0.128}
      species="calyx" materials={materials} />
    {deskLampOn && <LampSpores />}
    <FlyingInsects butterflies />
  </>;
  return <>
    <FasciaMembrane materials={materials} />
    <Tendons strands={rotCables} materials={materials} phase={2} />
    <Tendons strands={partitionGrowth} materials={materials} phase={3.2} />
    <Tendons strands={chin} materials={materials} />
    <WeepingNodules materials={materials} />
  </>;
}

export function OrganicMutations3D({ actStage, route, deskLampOn, paper, pointerEnabled }: StageProps & {
  deskLampOn: boolean; paper: PaperSamplerRef; pointerEnabled: boolean;
}) {
  if (actStage === 1) return null;
  if (actStage === 2) return <SeepageRings />;
  if (route === 'neutral') return null;
  return <>
    <EnvironmentalGrowth bloom={route === 'B'} deskLampOn={deskLampOn} />
    {route === 'A' && <>
      <Crawlers paper={paper} active={pointerEnabled} />
      <Maggots paper={paper} />
      <FlyingInsects />
    </>}
  </>;
}
