import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { ActStage } from '../types';

const LUT_SIZE = 64;
const paletteRamps = [
  [[0, 1, 1, 1], [.22, 54, 57, 54], [.58, 147, 149, 139], [1, 255, 255, 246]],
  [[0, 4, 6, 7], [.22, 46, 55, 58], [.58, 142, 149, 145], [1, 252, 247, 226]],
  [[0, 12, 18, 23], [.14, 31, 44, 53], [.42, 83, 108, 115], [.73, 173, 188, 187], [1, 255, 248, 218]],
  [[0, 22, 11, 15], [.14, 57, 32, 41], [.42, 138, 87, 90], [.73, 220, 166, 132], [1, 255, 244, 206]],
];

function createPaletteLut(stops: number[][]) {
  const data = new Uint8Array(LUT_SIZE * 4);
  let stop = 0;
  for (let i = 0; i < LUT_SIZE; i++) {
    const tone = i / (LUT_SIZE - 1);
    while (tone > stops[stop + 1][0]) stop++;
    const [from, ...low] = stops[stop];
    const [to, ...high] = stops[stop + 1];
    const mix = (tone - from) / (to - from);
    for (let channel = 0; channel < 3; channel++) {
      data[i * 4 + channel] = Math.round(THREE.MathUtils.lerp(low[channel], high[channel], mix));
    }
    data[i * 4 + 3] = 255;
  }
  // These are authored display-space values, sampled after scene output conversion.
  const texture = new THREE.DataTexture(data, LUT_SIZE, 1);
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

const fragmentShader = /* glsl */ `
  #include <packing>
  uniform sampler2D sceneColor;
  uniform sampler2D sceneDepth;
  uniform vec2 texel;
  uniform vec2 clipPlanes;
  uniform sampler2D fluorescentLut;
  uniform sampler2D archiveLut;
  uniform sampler2D clinicLut;
  uniform sampler2D feverLut;
  uniform vec4 uLutMix;
  uniform bool clinicFloor;
  uniform bool floorOnly;
  uniform float uTime;
  varying vec2 screenUV;
  const vec3 lumaWeights = vec3(0.2126, 0.7152, 0.0722);

  float viewDistance(vec2 uv) {
    return -perspectiveDepthToViewZ(texture2D(sceneDepth, uv).x, clipPlanes.x, clipPlanes.y);
  }

  float depthGap(float a, float b, float center) {
    // Cancel steady depth slopes, such as a flat piece of paper seen from the chair.
    return max(a, b) - center - max(center - min(a, b), 0.0);
  }

  vec4 displayedScene(vec2 uv) {
    vec4 scene = texture2D(sceneColor, uv);
    #ifdef TONE_MAPPING
      scene.rgb = toneMapping(scene.rgb);
    #endif
    return linearToOutputTexel(scene);
  }

  float highlight(vec3 displayed) {
    return smoothstep(0.78, 1.0, dot(displayed, lumaWeights));
  }

  float bayer2(vec2 cell) {
    return 2.0 * cell.x + 3.0 * cell.y - 4.0 * cell.x * cell.y;
  }

  void main() {
    gl_FragColor = displayedScene(screenUV);
    vec3 clinicalMinimum = vec3(9.0, 14.0, 18.0) / 255.0;
    if (floorOnly) {
      gl_FragColor.rgb = max(gl_FragColor.rgb, clinicalMinimum);
      return;
    }

    vec2 offsetX = vec2(texel.x, 0.0);
    vec2 offsetY = vec2(0.0, texel.y);
    float center = viewDistance(screenUV);
    float horizontal = depthGap(viewDistance(screenUV - offsetX), viewDistance(screenUV + offsetX), center);
    float vertical = depthGap(viewDistance(screenUV - offsetY), viewDistance(screenUV + offsetY), center);
    float outline = step(0.012 + center * 0.025, max(horizontal, vertical));

    vec3 source = gl_FragColor.rgb;
    float sourceLuma = dot(source, lumaWeights);
    vec2 lutUV = vec2((clamp(sourceLuma, 0.0, 1.0) * 63.0 + 0.5) / 64.0, 0.5);
    vec3 ramp = vec3(0.0);
    if (uLutMix.x > 0.0) ramp += texture2D(fluorescentLut, lutUV).rgb * uLutMix.x;
    if (uLutMix.y > 0.0) ramp += texture2D(archiveLut, lutUV).rgb * uLutMix.y;
    if (uLutMix.z > 0.0) ramp += texture2D(clinicLut, lutUV).rgb * uLutMix.z;
    if (uLutMix.w > 0.0) ramp += texture2D(feverLut, lutUV).rgb * uLutMix.w;
    float routeMix = uLutMix.z + uLutMix.w;
    vec3 color = ramp + (source - sourceLuma) * mix(0.94, 0.76, uLutMix.z);

    // Reuse the center sample and gather four diagonals from the existing scene target.
    vec2 diagonal = 2.0 * texel;
    vec2 crossDiagonal = vec2(diagonal.x, -diagonal.y);
    float glow = 0.2 * (
      highlight(source)
      + highlight(displayedScene(screenUV + diagonal).rgb)
      + highlight(displayedScene(screenUV - diagonal).rgb)
      + highlight(displayedScene(screenUV + crossDiagonal).rgb)
      + highlight(displayedScene(screenUV - crossDiagonal).rgb)
    );

    vec2 pixel = floor(screenUV / texel);
    float rank = 4.0 * bayer2(mod(pixel, 2.0)) + bayer2(mod(floor(pixel * 0.5), 2.0));
    float threshold = (rank + 0.5) / 16.0 - 0.5;
    float luminance = dot(color, lumaWeights);
    float band = floor(luminance * 18.0 + 0.5 + threshold * 0.65) / 18.0;
    color += (band - luminance) * 0.72 * smoothstep(0.015, 0.14, luminance);

    vec3 ink = vec3(0.051, 0.059, 0.055) * (uLutMix.x + uLutMix.y)
      + vec3(0.069, 0.107, 0.131) * uLutMix.z + vec3(0.176, 0.101, 0.120) * uLutMix.w;
    color = mix(color, min(color, ink), outline);
    vec3 glowTint = vec3(1.0, 0.82, 0.63) * (uLutMix.x + uLutMix.y) * 0.08
      + vec3(1.0, 0.90, 0.67) * uLutMix.z * 0.10
      + vec3(1.0, 0.66, 0.51) * uLutMix.w * 0.14;
    color += glow * glowTint;

    if (routeMix > 0.0) {
      float tick = mod(floor(uTime * 8.0), 256.0);
      vec3 hash = fract(vec3(pixel, tick) * 0.1031);
      hash += dot(hash, hash.yzx + 33.33);
      color += (fract((hash.x + hash.y) * hash.z) - 0.5) * 0.024 * routeMix;
    }
    vec3 minimumColor = mix(vec3(1.0), vec3(18.0, 10.0, 12.0), uLutMix.w) / 255.0;
    if (clinicFloor) minimumColor = clinicalMinimum;
    gl_FragColor.rgb = clamp(color, minimumColor, vec3(1.0));
  }
`;

export function RetroDeskRenderer({ mode, cacheIdleShadows, stage, routeTone, monitor }: {
  mode: 'rest' | 'detail' | 'reading';
  monitor?: boolean;
  cacheIdleShadows?: boolean;
  stage: ActStage;
  routeTone: 'neutral' | 'A' | 'B';
}) {
  const gl = useThree((state) => state.gl);
  const width = useThree((state) => state.size.width);
  const height = useThree((state) => state.size.height);
  const dpr = useThree((state) => state.viewport.dpr);
  const nextShadowRefresh = useRef(0);
  const palette = stage < 2 ? 0 : stage < 3 ? 1 : routeTone === 'A' ? 2 : routeTone === 'B' ? 3 : 1;
  const supported = gl.extensions.has('EXT_color_buffer_float');

  const floorOnly = palette === 2 && (mode === 'reading' || !supported);
  const bypass = !floorOnly && (mode === 'reading' || !supported);
  const pass = useMemo(() => {
    const luts = paletteRamps.map(createPaletteLut);
    const target = new THREE.WebGLRenderTarget(1, 1, {
      type: supported ? THREE.HalfFloatType : THREE.UnsignedByteType,
      depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType),
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      generateMipmaps: false,
    });
    const material = new THREE.ShaderMaterial({
      uniforms: {
        sceneColor: { value: target.texture },
        sceneDepth: { value: target.depthTexture },
        texel: { value: new THREE.Vector2(1, 1) },
        clipPlanes: { value: new THREE.Vector2() },
        fluorescentLut: { value: luts[0] },
        archiveLut: { value: luts[1] },
        clinicLut: { value: luts[2] },
        feverLut: { value: luts[3] },
        uLutMix: { value: new THREE.Vector4(1, 0, 0, 0) },
        clinicFloor: { value: false },
        floorOnly: { value: false },
        uTime: { value: 0 },
      },
      depthTest: false,
      depthWrite: false,
      vertexShader: /* glsl */ `
        varying vec2 screenUV;
        void main() {
          screenUV = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader,
    });
    const geometry = new THREE.PlaneGeometry(2, 2);
    const quad = new THREE.Mesh(geometry, material);
    quad.frustumCulled = false;
    const scene = new THREE.Scene();
    const camera = new THREE.Camera();
    scene.add(quad);
    return { target, material, geometry, scene, camera, luts };
  }, [supported]);
  const paletteTarget = useMemo(() => new THREE.Vector4(0, 0, 0, 0).setComponent(palette, 1), [palette]);

  const lastGradeTime = useRef<number>();
  useLayoutEffect(() => {
    lastGradeTime.current = undefined;
  }, [pass, bypass]);

  useLayoutEffect(() => {
    if (bypass || width < 1 || height < 1) return;
    const maxHeight = mode === 'rest' ? (cacheIdleShadows ? 360 : 450) : 600;
    const scale = floorOnly ? dpr : Math.min(dpr, maxHeight / height, 1440 / width);
    const targetWidth = Math.max(1, Math.round(width * scale));
    const targetHeight = Math.max(1, Math.round(height * scale));
    pass.target.setSize(targetWidth, targetHeight);
    pass.material.uniforms.texel.value.set(1 / targetWidth, 1 / targetHeight);
  }, [bypass, cacheIdleShadows, dpr, floorOnly, height, mode, pass, width]);

  useEffect(() => () => {
    pass.target.dispose();
    pass.luts.forEach((lut) => lut.dispose());
    pass.material.dispose();
    pass.geometry.dispose();
  }, [pass]);

  useEffect(() => {
    gl.shadowMap.autoUpdate = !cacheIdleShadows;
    gl.shadowMap.needsUpdate = true;
    nextShadowRefresh.current = 0;
    return () => { gl.shadowMap.autoUpdate = true; };
  }, [gl, cacheIdleShadows]);

  // The actual terminal is a separate live DOM surface. Once the camera
  // settles, leave GPU headroom for its canvas games and the CRT compositor.
  const behindMonitor = useRef({ since: -1, next: 0 });
  useFrame(({ camera, scene, clock }) => {
    const backdrop = behindMonitor.current;
    if (!monitor) backdrop.since = -1;
    else {
      if (backdrop.since < 0) backdrop.since = clock.elapsedTime;
      if (clock.elapsedTime - backdrop.since > 1.25) {
        if (clock.elapsedTime < backdrop.next) return;
        backdrop.next = clock.elapsedTime + 1 / 18;
      }
    }
    // The overhead shadow light is fixed. Refresh idle shadows less often while the scene animates every frame.
    if (cacheIdleShadows && clock.elapsedTime >= nextShadowRefresh.current) {
      gl.shadowMap.needsUpdate = true;
      nextShadowRefresh.current = clock.elapsedTime + (mode==='reading' && !monitor ? .083 : .20);
    }
    if (bypass || !(camera instanceof THREE.PerspectiveCamera)) {
      gl.render(scene, camera);
      return;
    }

    const autoReset = gl.info.autoReset;
    if (autoReset) gl.info.reset();
    gl.info.autoReset = false;
    const previousTarget = gl.getRenderTarget();
    pass.material.uniforms.clipPlanes.value.set(camera.near, camera.far);
    const mix = pass.material.uniforms.uLutMix.value as THREE.Vector4;
    if (lastGradeTime.current === undefined) {
      mix.copy(paletteTarget);
    } else {
      const elapsed = clock.elapsedTime - lastGradeTime.current;
      mix.lerp(paletteTarget, 1 - Math.exp(-elapsed * 7));
      if (mix.dot(paletteTarget) > 0.999) mix.copy(paletteTarget);
    }
    lastGradeTime.current = clock.elapsedTime;
    pass.material.uniforms.clinicFloor.value = palette === 2;
    pass.material.uniforms.floorOnly.value = floorOnly;
    pass.material.uniforms.uTime.value = clock.elapsedTime;
    try {
      gl.setRenderTarget(pass.target);
      gl.render(scene, camera);
      gl.setRenderTarget(previousTarget);
      gl.render(pass.scene, pass.camera);
    } finally {
      gl.setRenderTarget(previousTarget);
      gl.info.autoReset = autoReset;
    }
  }, 1);

  return null;
}
