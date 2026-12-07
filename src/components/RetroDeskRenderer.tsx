import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

const fragmentShader = /* glsl */ `
  #include <packing>
  uniform sampler2D sceneColor;
  uniform sampler2D sceneDepth;
  uniform vec2 texel;
  uniform vec2 clipPlanes;
  varying vec2 screenUV;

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

    // A small ordered offset keeps the shadow bands stable in the scene's pixel grid.
    vec2 cell = mod(floor(screenUV / texel), 2.0);
    float luminance = dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722));
    float dither = (2.0 * cell.x + 3.0 * cell.y - 4.0 * cell.x * cell.y - 1.5)
      * 0.14 * smoothstep(0.05, 0.23, luminance);
    float band = floor(luminance * 18.0 + 0.5 + dither) / 18.0;
    gl_FragColor.rgb = clamp(gl_FragColor.rgb + (band - luminance) * 0.78, 0.0, 1.0);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, min(gl_FragColor.rgb, vec3(0.051, 0.059, 0.055)), outline);
  }
`;

export function RetroDeskRenderer({ mode, cacheIdleShadows }: {
  mode: 'rest' | 'detail' | 'reading';
  cacheIdleShadows?: boolean;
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
