import * as THREE from 'three';
import type { OrganFinish } from './canvasTextures';

export const DESK_TOP_Y = 0.768;
export type DeskPaperSampler = (x: number, z: number) => number;

export function crtShellRidge(x: number, height: number, localZ: number, bloom: boolean) {
  const depthMask = THREE.MathUtils.smoothstep(localZ, -0.39, -0.26)
    * (1 - THREE.MathUtils.smoothstep(localZ, 0.10, 0.142));
  return depthMask * (0.005 + (bloom ? 0.015 : 0.020)
    * Math.pow(0.5 + 0.5 * Math.sin(height * 78 + x * 11 + localZ * 57), 3));
}

type Point3 = [number, number, number];

/** Octagonal ABS casing around the rectangular live CRT projection. */
export function createCrtHousingGeometry(screenWidth: number, screenHeight: number, screenY: number, finish: OrganFinish = 'clean') {
  const outerW = screenWidth + 0.105;
  const frontW = outerW - 0.024;
  const bottom = Math.max(0.115, screenY - screenHeight / 2 - 0.085);
  const top = screenY + screenHeight / 2 + 0.048;
  const heightSpan = top - bottom;
  const sections = [
    { z: -0.39, width: outerW * 0.65, bottom: bottom + heightSpan * 0.16, top: top - heightSpan * 0.14, cut: 0.04 },
    { z: -0.34, width: outerW * 0.74, bottom: bottom + heightSpan * 0.10, top: top - heightSpan * 0.10, cut: 0.044 },
    { z: -0.105, width: outerW * 0.96, bottom: bottom + heightSpan * 0.03, top: top - heightSpan * 0.025, cut: 0.036 },
    { z: -0.08, width: outerW, bottom, top, cut: 0.028 },
    { z: 0.142, width: outerW, bottom, top, cut: 0.028 },
    { z: 0.168, width: frontW, bottom: bottom + 0.011, top: top - 0.015, cut: 0.022 },
    { z: 0.168, width: screenWidth + 0.027, bottom: screenY - screenHeight / 2 - 0.015, top: screenY + screenHeight / 2 + 0.015, cut: 0.01 },
    { z: 0.161, width: screenWidth + 0.004, bottom: screenY - screenHeight / 2 - 0.002, top: screenY + screenHeight / 2 + 0.002, cut: 0.001 },
  ];
  const rings = sections.map(({ z, width, bottom, top, cut }): Point3[] => {
    const side = width / 2;
    return [
      [-side + cut, bottom, z], [side - cut, bottom, z],
      [side, bottom + cut, z], [side, top - cut, z],
      [side - cut, top, z], [-side + cut, top, z],
      [-side, top - cut, z], [-side, bottom + cut, z],
    ];
  });
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const next = (side: number) => (side + 1) % 8;

  for (let section = 1; section < rings.length; section++) {
    const rear = rings[section - 1];
    const front = rings[section];
    const shade = section === rings.length - 1 ? 0.13 : section < 3 ? 0.78 : 1;
    for (let side = 0; side < 8; side++) {
      const end = next(side);
      const mutate = (finish === 'rot' || finish === 'bloom') && section <= 5;
      const steps = mutate ? 18 : 1;
      const layers = mutate ? 5 : 1;
      const dimensions = Math.hypot(rear[end][0] - rear[side][0], rear[end][1] - rear[side][1]);
      const strip = Math.max(0.065, sections[section].z - sections[section - 1].z);
      const emit = (u: number, v: number) => {
        const x = THREE.MathUtils.lerp(THREE.MathUtils.lerp(rear[side][0], rear[end][0], u),
          THREE.MathUtils.lerp(front[side][0], front[end][0], u), v);
        const y = THREE.MathUtils.lerp(THREE.MathUtils.lerp(rear[side][1], rear[end][1], u),
          THREE.MathUtils.lerp(front[side][1], front[end][1], u), v);
        const z = THREE.MathUtils.lerp(rear[side][2], front[side][2], v);
        const height = (y - bottom) / heightSpan;
        const depth = (z + 0.39) / 0.558;
        let displacedX = x;
        let displacedY = y;
        if (mutate) {
          // Bell-shaped ridges dissipate behind the face. The inner rings retain the screen's exact aperture.
          const ridge = crtShellRidge(x, height, z, finish === 'bloom');
          const lateral = Math.sign(x) * THREE.MathUtils.smoothstep(Math.abs(x), 0.36, 0.52);
          const vertical = Math.sign(height - 0.5) * THREE.MathUtils.smoothstep(Math.abs(height - 0.5), 0.34, 0.5);
          displacedX += lateral * ridge;
          displacedY += vertical * ridge * 0.6;
        }
        positions.push(displacedX, displacedY, z);
        if (finish === 'clean') uvs.push(u * dimensions, v * strip);
        else if (section >= 6) uvs.push(x / outerW + 0.5, height);
        else if (side === 0 || side === 4) uvs.push(x / outerW + 0.5, depth);
        else uvs.push(depth, height);
        colors.push(shade, shade, shade);
      };
      for (let row = 0; row < layers; row++) {
        for (let col = 0; col < steps; col++) {
          const u = col / steps, nextU = (col + 1) / steps;
          const v = row / layers, nextV = (row + 1) / layers;
          emit(u, v); emit(nextU, v); emit(nextU, nextV);
          emit(u, v); emit(nextU, nextV); emit(u, nextV);
        }
      }
    }
  }
  const rear = rings[0];
  for (let i = 1; i < rear.length - 1; i++) {
    for (const point of [rear[0], rear[i + 1], rear[i]]) {
      positions.push(...point);
      uvs.push(point[0] + 0.5, point[1]);
      colors.push(0.62, 0.62, 0.62);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}
