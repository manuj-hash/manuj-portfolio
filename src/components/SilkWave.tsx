import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

const LOOP_SECONDS = 16;
const TAU = Math.PI * 2;

const vertexShader = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    // Clip-space quad: this shader always covers the complete canvas.
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  uniform float uTime;
  uniform float uAspect;
  uniform float uQuality;
  uniform float uScale;

  const float TAU = 6.28318530718;
  const float LOOP = ${LOOP_SECONDS.toFixed(1)};

  const vec3 BLACK = vec3(0.0);
  const vec3 BURG  = vec3(0.349, 0.043, 0.094);
  const vec3 DCRIM = vec3(0.643, 0.086, 0.165);
  const vec3 CRIM  = vec3(0.773, 0.114, 0.208);
  const vec3 RUBY  = vec3(0.863, 0.208, 0.271);
  const vec3 ROSE  = vec3(0.941, 0.502, 0.502);

  float height(vec2 p, float ph) {
    vec2 q = p;
    q += 0.38 * vec2(
      sin(p.y * 1.6 + ph + 1.3),
      sin(p.x * 1.3 - ph + 0.4)
    );
    q += 0.16 * vec2(
      sin(q.y * 3.0 - ph * 2.0 + 2.1),
      sin(q.x * 2.6 + ph + 5.0)
    );

    float h = 0.0;
    h += 0.62 * sin(q.x * 1.9 + q.y * 1.1 - ph);
    h += 0.34 * sin(q.x * 3.3 - q.y * 2.3 - ph * 2.0 + 1.7);
    if (uQuality > 0.5) {
      h += 0.16 * sin(q.x * 6.0 + q.y * 3.8 - ph * 3.0 + 4.0);
    }
    return h;
  }

  vec3 ramp(float t) {
    t = clamp(t, 0.0, 1.0);
    vec3 c = mix(BLACK, BURG, smoothstep(0.00, 0.30, t));
    c = mix(c, DCRIM, smoothstep(0.25, 0.55, t));
    c = mix(c, CRIM, smoothstep(0.50, 0.75, t));
    c = mix(c, RUBY, smoothstep(0.72, 0.92, t));
    c = mix(c, ROSE, smoothstep(0.94, 1.00, t) * 0.55);
    return c;
  }

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
  }

  void main() {
    float ph = uTime * TAU / LOOP;
    vec2 uv = vUv;
    vec2 p = (uv - 0.5) * vec2(uAspect, 1.0) * 1.15;

    float e = 0.012;
    float h = height(p, ph);
    float hx = height(p + vec2(e, 0.0), ph) - height(p - vec2(e, 0.0), ph);
    float hy = height(p + vec2(0.0, e), ph) - height(p - vec2(0.0, e), ph);
    vec3 n = normalize(vec3(-hx / (2.0 * e) * 0.32, -hy / (2.0 * e) * 0.32, 1.0));

    vec3 L = normalize(vec3(-0.45, 0.55, 0.70));
    vec3 V = vec3(0.0, 0.0, 1.0);
    float diff = dot(n, L) * 0.5 + 0.5;
    float spec = pow(max(dot(n, normalize(L + V)), 0.0), 14.0);
    float sheen = pow(1.0 - n.z, 1.4);
    float light = diff * 0.62 + spec * 0.38 + sheen * 0.35;
    light = smoothstep(0.30, 1.05, light);
    light *= 0.78 + 0.22 * sin(p.x * 1.4 - p.y * 0.9 - ph + h);

    // A single broad silk mass lives on the right and reaches softly toward centre.
    float edge = 0.46 + (1.0 - uScale) * 0.5
      + 0.13 * sin(uv.y * 5.2 + ph + 0.6)
      + 0.07 * sin(uv.y * 9.5 - ph * 2.0 + 2.0)
      + 0.05 * h;
    float mask = smoothstep(edge - 0.05, edge + 0.42, uv.x);
    mask *= smoothstep(0.0, 0.14, uv.y) * smoothstep(1.0, 0.86, uv.y);
    mask = pow(mask, 1.15);

    light *= mix(0.35, 1.0, mask);
    vec3 col = ramp(light) * mask;
    col *= mix(1.0, 0.75, 1.0 - uScale);

    // Very fine masked dithering prevents visible banding in dark gradients.
    col += (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) / 255.0 * mask;
    gl_FragColor = vec4(max(col, 0.0), 1.0);
  }
`;

interface SilkWaveProps {
  animate?: boolean;
  mobile?: boolean;
}

function SilkPlane({ animate, mobile, reduced }: { animate: boolean; mobile: boolean; reduced: boolean }) {
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const { size } = useThree();

  const uniforms = useMemo(
    () => ({
      uTime: { value: 4.0 },
      uAspect: { value: 1 },
      uQuality: { value: mobile ? 0 : 1 },
      uScale: { value: mobile ? 0.6 : 1 },
    }),
    [mobile],
  );

  useFrame((_, delta) => {
    if (!materialRef.current) return;
    const shaderUniforms = materialRef.current.uniforms;
    if (animate && !reduced) {
      shaderUniforms.uTime.value = (shaderUniforms.uTime.value + delta) % LOOP_SECONDS;
    }
    shaderUniforms.uAspect.value = size.width / Math.max(size.height, 1);
  });

  return (
    <mesh frustumCulled={false} renderOrder={-10}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        ref={materialRef}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        depthTest={false}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  );
}

export default function SilkWave({ animate = true, mobile = false }: SilkWaveProps) {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotionPreference = () => setReduced(motionQuery.matches);
    syncMotionPreference();
    motionQuery.addEventListener('change', syncMotionPreference);
    return () => motionQuery.removeEventListener('change', syncMotionPreference);
  }, []);

  return <SilkPlane animate={animate} mobile={mobile} reduced={reduced} />;
}
