import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// Multi-scale flowing silk shader
// Uses domain-warped noise to create organic, continuous silk-like surfaces
// with proper lighting, depth, and smooth crimson gradient transitions.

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
  uniform vec2 uMouse;
  uniform vec2 uResolution;
  varying vec2 vUv;

  // --- Simplex-style noise (Ashima) ---
  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }

  float snoise(vec2 v) {
    const vec4 C = vec4(0.211324865405187, 0.366025403784439,
                       -0.577350269189626, 0.024390243902439);
    vec2 i = floor(v + dot(v, C.yy));
    vec2 x0 = v - i + dot(i, C.xx);
    vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod289(i);
    vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0))
           + i.x + vec3(0.0, i1.x, 1.0));
    vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy),
                             dot(x12.zw, x12.zw)), 0.0);
    m = m * m; m = m * m;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
    vec3 g;
    g.x = a0.x * x0.x + h.x * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
  }

  // Fractal Brownian Motion — layered noise for organic detail
  float fbm(vec2 p) {
    float value = 0.0;
    float amp = 0.5;
    float freq = 1.0;
    for (int i = 0; i < 5; i++) {
      value += amp * snoise(p * freq);
      freq *= 2.1;
      amp *= 0.5;
    }
    return value;
  }

  // Domain-warped fbm — creates flowing, organic silk-like distortion
  float silkFlow(vec2 p, float t) {
    vec2 q = vec2(
      fbm(p + vec2(0.0, 0.0) + t * 0.03),
      fbm(p + vec2(5.2, 1.3) - t * 0.025)
    );
    vec2 r = vec2(
      fbm(p + 4.0 * q + vec2(1.7, 9.2) + t * 0.04),
      fbm(p + 4.0 * q + vec2(8.3, 2.8) - t * 0.03)
    );
    return fbm(p + 4.0 * r + t * 0.02);
  }

  void main() {
    vec2 uv = vUv;
    // Aspect correction
    vec2 p = uv;
    p.x *= uResolution.x / uResolution.y;

    float t = uTime * 0.6;

    // Generate the silk surface value
    float silk = silkFlow(p * 2.0, t);

    // Create broad flowing bands from the noise
    float bands = sin(silk * 3.14 + t * 0.15);
    float bands2 = sin(silk * 2.0 + t * 0.1 + 1.5);

    // --- Colour palette ---
    vec3 burgundy = vec3(0.351, 0.043, 0.094);   // #590B18
    vec3 crimson  = vec3(0.643, 0.086, 0.165);   // #A4162A
    vec3 crimsonB = vec3(0.776, 0.114, 0.208);   // #C51D35
    vec3 ruby     = vec3(0.863, 0.208, 0.270);   // #DC3545
    vec3 rose     = vec3(0.941, 0.502, 0.502);   // #F08080

    // Build colour from the silk field
    float n = silk * 0.5 + 0.5; // 0..1

    vec3 col = burgundy;
    col = mix(col, crimson, smoothstep(0.2, 0.55, n));
    col = mix(col, crimsonB, smoothstep(0.4, 0.7, n) * 0.8);
    col = mix(col, ruby, smoothstep(0.55, 0.8, n) * 0.6);
    col = mix(col, rose, smoothstep(0.75, 0.95, n) * 0.35);

    // Lighting — simulate soft directional light on the silk surface
    // Use gradient of the noise field as a normal approximation
    float eps = 0.003;
    float hL = silkFlow((p + vec2(-eps, 0.0)) * 2.0, t);
    float hR = silkFlow((p + vec2(eps, 0.0)) * 2.0, t);
    float hD = silkFlow((p + vec2(0.0, -eps)) * 2.0, t);
    float hU = silkFlow((p + vec2(0.0, eps)) * 2.0, t);

    vec3 normal = normalize(vec3(hL - hR, hD - hU, 0.5));
    vec3 lightDir = normalize(vec3(0.6, 0.3, 0.8));
    float diffuse = max(dot(normal, lightDir), 0.0);
    float ambient = 0.35;

    // Specular highlight for subtle sheen
    vec3 viewDir = vec3(0.0, 0.0, 1.0);
    vec3 halfDir = normalize(lightDir + viewDir);
    float spec = pow(max(dot(normal, halfDir), 0.0), 16.0);

    col *= (ambient + diffuse * 0.65);
    col += rose * spec * 0.15;

    // Broad band modulation for flowing surface feel
    col *= 0.75 + 0.35 * smoothstep(-0.5, 0.5, bands);
    col += ruby * 0.08 * smoothstep(0.3, 1.0, bands2);

    // --- Composition: wave on the right, fade to black on the left ---
    // Main mass on right side, curves extending toward centre
    float rightMass = smoothstep(0.2, 0.6, uv.x);

    // Dissolve edges into black
    float edgeFade = smoothstep(0.0, 0.12, uv.x) * smoothstep(1.0, 0.88, uv.x);
    float topBottom = smoothstep(0.0, 0.15, uv.y) * smoothstep(1.0, 0.15, 1.0 - uv.y);

    // Overall alpha — wave emerges from darkness
    float alpha = rightMass * edgeFade * topBottom * 0.88;

    // Boost intensity on the right
    col *= mix(0.15, 1.0, rightMass);

    // Subtle mouse influence — warm glow near cursor
    float mouseDist = distance(uv, uMouse);
    col += rose * smoothstep(0.3, 0.0, mouseDist) * 0.06 * rightMass;

    // Ensure minimum darkness on the far left
    col *= smoothstep(0.0, 0.25, uv.x) * 0.85 + 0.15 * rightMass;

    gl_FragColor = vec4(col, alpha);
  }
`;

export default function SilkWave() {
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const mouseRef = useRef(new THREE.Vector2(0.7, 0.5));

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0.7, 0.5) },
      uResolution: { value: new THREE.Vector2(1, 1) },
    }),
    [],
  );

  useFrame((state, delta) => {
    if (!materialRef.current) return;
    uniforms.uTime.value += delta;

    // Update resolution for aspect correction
    const w = state.size.width;
    const h = state.size.height;
    if (uniforms.uResolution.value.x !== w || uniforms.uResolution.value.y !== h) {
      uniforms.uResolution.value.set(w, h);
    }

    // Smooth mouse follow
    const targetX = state.mouse.x * 0.5 + 0.5;
    const targetY = state.mouse.y * 0.5 + 0.5;
    mouseRef.current.x += (targetX - mouseRef.current.x) * 0.02;
    mouseRef.current.y += (targetY - mouseRef.current.y) * 0.02;
    uniforms.uMouse.value.copy(mouseRef.current);
  });

  return (
    <mesh position={[0, 0, -2]} scale={[20, 12, 1]}>
      <planeGeometry args={[1, 1, 1, 1]} />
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
