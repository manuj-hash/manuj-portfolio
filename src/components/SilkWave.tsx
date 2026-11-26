import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

const vertexShader = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform vec2 uResolution;
  varying vec2 vUv;

  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }

  float snoise(vec2 v) {
    const vec4 C = vec4(0.2113248654, 0.3660254038, -0.5773502692, 0.0243902439);
    vec2 i = floor(v + dot(v, C.yy));
    vec2 x0 = v - i + dot(i, C.xx);
    vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod289(i);
    vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
    vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
    m = m * m;
    m = m * m;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.7928429140 - 0.8537347209 * (a0 * a0 + h * h);
    vec3 g;
    g.x = a0.x * x0.x + h.x * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
  }

  float fbm(vec2 p) {
    float value = 0.0;
    float amplitude = 0.5;
    mat2 turn = mat2(1.6, -1.2, 1.2, 1.6);
    for (int octave = 0; octave < 4; octave++) {
      value += amplitude * snoise(p);
      p = turn * p;
      amplitude *= 0.5;
    }
    return value;
  }

  void main() {
    vec2 uv = vUv;
    vec2 p = (uv - 0.5) * vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
    float time = uTime * 0.38;

    // Low-frequency domain warping gives the surface broad, continuous folds.
    vec2 drift = vec2(time * 0.12, -time * 0.03);
    float warpX = fbm(p * 0.9 + drift);
    float warpY = fbm(p * 0.9 + vec2(4.7, 1.6) - drift * 0.7);
    float field = fbm(p * 1.08 + vec2(warpX, warpY) * 0.9 + vec2(time * 0.08, -time * 0.03));

    float foldPhase = p.x * 1.55 + sin(p.y * 2.15 + time * 0.18) * 0.38 + field * 0.72;
    float fold = 0.5 + 0.5 * cos(foldPhase * 2.65 + time * 0.16);
    float tone = clamp(0.36 + field * 0.2 + fold * 0.43, 0.0, 1.0);

    vec3 burgundy = vec3(0.349, 0.043, 0.094); // #590B18
    vec3 crimson = vec3(0.643, 0.086, 0.165);  // #A4162A
    vec3 red = vec3(0.776, 0.114, 0.208);      // #C51D35
    vec3 ruby = vec3(0.863, 0.208, 0.270);     // #DC3545
    vec3 rose = vec3(0.941, 0.502, 0.502);     // #F08080

    vec3 color = mix(burgundy, crimson, smoothstep(0.04, 0.76, tone));
    color = mix(color, red, smoothstep(0.37, 0.78, tone) * 0.72);
    color = mix(color, ruby, smoothstep(0.62, 0.92, tone) * 0.48);

    float softSheen = smoothstep(0.74, 0.98, fold) * 0.12;
    color = mix(color * (0.72 + fold * 0.38), rose, softSheen);

    // One broad, continuous S-curve enters from the left and rises across the right.
    float path = 0.48 - 0.30 * cos(3.14159 * uv.x)
      + 0.08 * sin(6.28318 * uv.x - time)
      + 0.025 * sin(12.56636 * uv.x + time * 0.55 + field * 0.4);
    float halfWidth = 0.255 + 0.035 * sin(3.14159 * uv.x - time * 0.22);
    float distanceFromFold = abs(uv.y - path);
    float body = 1.0 - smoothstep(halfWidth - 0.05, halfWidth + 0.12, distanceFromFold);
    float emerge = smoothstep(0.0, 0.22, uv.x);
    float outerFade = 1.0 - smoothstep(0.94, 1.0, uv.x);
    float alpha = body * emerge * outerFade * 0.94;

    gl_FragColor = vec4(color, alpha);
  }
`;

interface SilkWaveProps {
  animate?: boolean;
}

export default function SilkWave({ animate = true }: SilkWaveProps) {
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const viewport = useThree((state) => state.viewport);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uResolution: { value: new THREE.Vector2(1, 1) },
    }),
    [],
  );

  useFrame((state, delta) => {
    if (!materialRef.current) return;
    if (animate) uniforms.uTime.value += delta;
    uniforms.uResolution.value.set(state.size.width, state.size.height);
  });

  return (
    <mesh scale={[viewport.width, viewport.height, 1]}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial
        ref={materialRef}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}
