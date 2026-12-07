import * as THREE from 'three';

type Point3 = [number, number, number];

/** Octagonal ABS casing around the rectangular live CRT projection. */
export function createCrtHousingGeometry(screenWidth: number, screenHeight: number, screenY: number) {
  const sections = [
    { z: -0.375, width: 0.57, bottom: 0.215, top: 0.626, cut: 0.038 },
    { z: -0.329, width: 0.65, bottom: 0.177, top: 0.652, cut: 0.042 },
    { z: -0.102, width: 0.843, bottom: 0.138, top: 0.694, cut: 0.035 },
    { z: -0.078, width: 0.88, bottom: 0.12, top: 0.710, cut: 0.028 },
    { z: 0.136, width: 0.88, bottom: 0.12, top: 0.710, cut: 0.028 },
    { z: 0.162, width: 0.857, bottom: 0.131, top: 0.695, cut: 0.022 },
    { z: 0.162, width: screenWidth + 0.027, bottom: screenY - screenHeight / 2 - 0.015, top: screenY + screenHeight / 2 + 0.015, cut: 0.01 },
    { z: 0.155, width: screenWidth + 0.004, bottom: screenY - screenHeight / 2 - 0.002, top: screenY + screenHeight / 2 + 0.002, cut: 0.001 },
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
