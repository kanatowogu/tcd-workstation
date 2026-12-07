import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { ActStage } from '../types';

const fragmentShader = /* glsl */ `
  #include <packing>
  uniform sampler2D sceneColor;
  uniform sampler2D sceneDepth;
  uniform vec2 texel;
  uniform vec2 clipPlanes;
  uniform int uGrade;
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

  void main() {
    vec2 offsetX = vec2(texel.x, 0.0);
    vec2 offsetY = vec2(0.0, texel.y);
    float center = viewDistance(screenUV);
    float horizontal = depthGap(viewDistance(screenUV - offsetX), viewDistance(screenUV + offsetX), center);
    float vertical = depthGap(viewDistance(screenUV - offsetY), viewDistance(screenUV + offsetY), center);
    float outline = step(0.012 + center * 0.025, max(horizontal, vertical));

    gl_FragColor = texture2D(sceneColor, screenUV);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>

    bool clinic = uGrade == 1;
    bool dream = uGrade == 2;
    vec3 shadowTint = clinic ? vec3(0.043, 0.067, 0.082)
      : dream ? vec3(0.110, 0.063, 0.075) : vec3(0.0);
    vec3 minimumColor = clinic ? vec3(9.0, 14.0, 18.0) / 255.0
      : dream ? shadowTint * 0.65 : vec3(1.0 / 255.0);
    vec3 color = gl_FragColor.rgb;
    float sourceLuma = dot(color, lumaWeights);
    float toe = 1.0 - smoothstep(0.0, 0.14, sourceLuma);
    color = max(color, shadowTint * (0.55 + 0.45 * toe)) + shadowTint * (0.35 * toe);
    vec3 highlights = clinic ? vec3(1.04, 0.97, 0.82)
      : dream ? vec3(1.05, 0.98, 0.93) : vec3(1.0);
    color *= mix(vec3(1.0), highlights, smoothstep(0.45, 0.9, sourceLuma));
    if (clinic) color = mix(vec3(dot(color, lumaWeights)), color, 0.82);
    if (dream) color += smoothstep(0.7, 1.0, sourceLuma) * vec3(1.0, 0.82, 0.7) * 0.06;

    // Keep the retro bands in the midtones and let the toe retain continuous contrast.
    vec2 pixel = floor(screenUV / texel);
    vec2 cell = mod(pixel, 2.0);
    float luminance = dot(color, lumaWeights);
    float dither = (2.0 * cell.x + 3.0 * cell.y - 4.0 * cell.x * cell.y - 1.5)
      * mix(0.10, 0.14, smoothstep(0.0, 0.23, luminance));
    float band = max(floor(luminance * 18.0 + 0.5 + dither) / 18.0, shadowTint.g * 0.9);
    color += (band - luminance) * 0.78 * smoothstep(0.0, 0.14, luminance);
    vec3 ink = uGrade == 0 ? vec3(0.051, 0.059, 0.055) : shadowTint * 1.6;
    color = mix(color, min(color, ink), outline);
    if (uGrade != 0) {
      float tick = mod(floor(uTime * 8.0), 256.0);
      vec3 hash = fract(vec3(pixel, tick) * 0.1031);
      hash += dot(hash, hash.yzx + 33.33);
      color += (fract((hash.x + hash.y) * hash.z) - 0.5) * 0.024;
    }
    gl_FragColor.rgb = clamp(color, minimumColor, vec3(1.0));
  }
`;

export function RetroDeskRenderer({ mode, cacheIdleShadows, stage, routeTone }: {
  mode: 'rest' | 'detail' | 'reading';
  cacheIdleShadows?: boolean;
  stage: ActStage;
  routeTone: 'neutral' | 'A' | 'B';
}) {
  const gl = useThree((state) => state.gl);
  const width = useThree((state) => state.size.width);
  const height = useThree((state) => state.size.height);
  const dpr = useThree((state) => state.viewport.dpr);
  const nextShadowRefresh = useRef(0);
  const supported = gl.extensions.has('EXT_color_buffer_float');

  const pass = useMemo(() => {
    const target = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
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
        uGrade: { value: 0 },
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
    return { target, material, geometry, scene, camera };
  }, []);

  useLayoutEffect(() => {
    if (!supported || mode === 'reading' || width < 1 || height < 1) return;
    const maxHeight = mode === 'rest' ? (cacheIdleShadows ? 360 : 450) : 600;
    const scale = Math.min(dpr, maxHeight / height, 1440 / width);
    const targetWidth = Math.max(1, Math.round(width * scale));
    const targetHeight = Math.max(1, Math.round(height * scale));
    pass.target.setSize(targetWidth, targetHeight);
    pass.material.uniforms.texel.value.set(1 / targetWidth, 1 / targetHeight);
  }, [cacheIdleShadows, dpr, height, mode, pass, supported, width]);

  useEffect(() => () => {
    pass.target.dispose();
    pass.material.dispose();
    pass.geometry.dispose();
  }, [pass]);

  useEffect(() => {
    gl.shadowMap.autoUpdate = !cacheIdleShadows;
    gl.shadowMap.needsUpdate = true;
    nextShadowRefresh.current = 0;
    return () => { gl.shadowMap.autoUpdate = true; };
  }, [gl, cacheIdleShadows]);

  useFrame(({ camera, scene, clock }) => {
    // The overhead shadow light is fixed. Refresh idle shadows less often while the scene animates every frame.
    if (cacheIdleShadows && clock.elapsedTime >= nextShadowRefresh.current) {
      gl.shadowMap.needsUpdate = true;
      nextShadowRefresh.current = clock.elapsedTime + .20;
    }
    if (mode === 'reading' || !supported || !(camera instanceof THREE.PerspectiveCamera)) {
      gl.render(scene, camera);
      return;
    }

    const autoReset = gl.info.autoReset;
    if (autoReset) gl.info.reset();
    gl.info.autoReset = false;
    const previousTarget = gl.getRenderTarget();
    pass.material.uniforms.clipPlanes.value.set(camera.near, camera.far);
    pass.material.uniforms.uGrade.value = stage < 3 ? 0 : routeTone === 'A' ? 1 : routeTone === 'B' ? 2 : 0;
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
