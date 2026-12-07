import * as THREE from 'three';

type Point3 = [number, number, number];

/** Octagonal ABS casing around the rectangular live CRT projection. */
export function createCrtHousingGeometry(screenWidth: number, screenHeight: number, screenY: number) {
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
      positions.push(...rear[side], ...rear[end], ...front[end], ...rear[side], ...front[end], ...front[side]);
      const faceWidth = Math.hypot(rear[end][0] - rear[side][0], rear[end][1] - rear[side][1]);
      const strip = Math.max(0.065, sections[section].z - sections[section - 1].z);
      uvs.push(0, 0, faceWidth, 0, faceWidth, strip, 0, 0, faceWidth, strip, 0, strip);
      for (let vertex = 0; vertex < 6; vertex++) colors.push(shade, shade, shade);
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
