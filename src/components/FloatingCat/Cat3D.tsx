import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

function Fur({ position, scale, count }: { position: [number, number, number]; scale: [number, number, number]; count: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const matrices = useMemo(() => {
    const items: THREE.Matrix4[] = [];
    let seed = 71;
    const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < count; i++) {
      const y = rand() * 2 - 1;
      const a = rand() * Math.PI * 2;
      const ring = Math.sqrt(1 - y * y);
      const normal = new THREE.Vector3(Math.cos(a) * ring, y, Math.sin(a) * ring);
      dummy.position.set(normal.x * scale[0], normal.y * scale[1], normal.z * scale[2]);
      dummy.quaternion.setFromUnitVectors(up, normal);
      const length = 0.65 + rand() * 0.75;
      const width = 0.7 + rand() * 0.65;
      dummy.scale.set(width, length, width);
      dummy.updateMatrix();
      items.push(dummy.matrix.clone());
    }
    return items;
  }, [count, dummy, scale]);
  useEffect(() => {\n    if (!mesh.current) return;\n    matrices.forEach((matrix, index) => mesh.current!.setMatrixAt(index, matrix));\n    mesh.current.instanceMatrix.needsUpdate = true;\n  }, [matrices]);\n  return <instancedMesh ref={mesh} args={[undefined, undefined, count]} position={position}>
    <coneGeometry args={[0.009, 0.075, 5]} />
    <meshStandardMaterial color="#fffdfb" roughness={0.95} />
  </instancedMesh>;
}

function ScarfTail({ points, color = "#991b1b" }: { points: [number, number, number][]; color?: string }) {
  const geometry = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), 32, 0.105, 12, false), [points]);
  return <mesh geometry={geometry} castShadow><meshStandardMaterial color={color} roughness={0.76} /></mesh>;
}

function Kitten() {
  const group = useRef<THREE.Group>(null);
  const scarf = useRef<THREE.Group>(null);
  const eyes = useRef<THREE.Group[]>([]);
  const irises = useRef<THREE.Group[]>([]);
  const headFur = useMemo(() => [0.79, 0.78, 0.62] as [number, number, number], []);
  const { pointer } = useThree();
  const nextHop = useRef(4.5);
  const elapsed = useRef(0);
  const hopAt = useRef(-10);
  useFrame((state, delta) => {
    elapsed.current += delta;
    const t = elapsed.current;
    if (group.current) {
      const hopping = t - hopAt.current;
      const hop = hopping >= 0 && hopping < 0.72 ? Math.sin((hopping / 0.72) * Math.PI) * 0.48 : 0;
      group.current.position.y = -0.12 + Math.sin(t * 1.6) * 0.018 + hop;
      group.current.rotation.z = Math.sin(t * 0.55) * 0.018;
      const squash = hopping >= 0 && hopping < 0.72 ? (hopping < 0.12 ? 0.88 : hopping > 0.58 ? 0.9 : 1) : 1;
      group.current.scale.set(1 + (1 - squash) * 0.35, squash, 1);
    }
    if (scarf.current) scarf.current.rotation.z = Math.sin(t * 1.8) * 0.055 + (t - hopAt.current < 0.72 ? Math.sin((t - hopAt.current) * 12) * 0.08 : 0);
    eyes.current.forEach((eye) => { if (eye) eye.scale.y = 1; });
    irises.current.forEach((iris) => {
      if (!iris) return;
      iris.position.x += (THREE.MathUtils.clamp(pointer.x, -1, 1) * 0.075 - iris.position.x) * Math.min(1, delta * 12);
      iris.position.y += (THREE.MathUtils.clamp(pointer.y, -1, 1) * 0.065 - iris.position.y) * Math.min(1, delta * 12);
    });
    if (t >= nextHop.current) {
      hopAt.current = t;
      nextHop.current = t + 5.5 + Math.random() * 3;
    }
  });
  return <group ref={group} position={[0, -0.12, 0]} rotation={[0, -0.12, 0]}>
    <mesh position={[0, -0.52, 0]} scale={[0.66, 0.68, 0.52]} castShadow receiveShadow>
      <sphereGeometry args={[1, 64, 48]} /><meshPhysicalMaterial color="#fffdfb" roughness={0.92} sheen={0.35} sheenRoughness={0.9} />
    </mesh>
    <Fur position={[0, -0.52, 0]} scale={[0.66, 0.68, 0.52]} count={1500} />
    <mesh position={[0, 0.48, 0.02]} scale={headFur} castShadow receiveShadow>
      <sphereGeometry args={[1, 72, 56]} /><meshPhysicalMaterial color="#fffefd" roughness={0.88} sheen={0.45} sheenRoughness={0.92} />
    </mesh>
    <Fur position={[0, 0.48, 0.02]} scale={headFur} count={3600} />
    {([-1, 1] as const).map((side) => <group key={side} position={[side * 0.49, 1.12, 0.02]} rotation={[0, 0, -side * 0.22]}>
      <mesh scale={[0.28, 0.48, 0.18]} castShadow><coneGeometry args={[0.58, 1, 40]} /><meshPhysicalMaterial color="#fffdfb" roughness={0.88} sheen={0.4} /></mesh>
      <mesh position={[0, -0.015, 0.13]} scale={[0.18, 0.31, 0.045]}><sphereGeometry args={[1, 32, 24]} /><meshStandardMaterial color="#f3a0ad" roughness={0.75} /></mesh>
    </group>)}
    {([-1, 1] as const).map((side, index) => <group key={side} ref={(node) => { if (node) eyes.current[index] = node; }} position={[side * 0.31, 0.52, 0.55]}>
      <mesh scale={[0.205, 0.255, 0.12]}><sphereGeometry args={[1, 48, 36]} /><meshPhysicalMaterial color="#fff" roughness={0.1} clearcoat={1} /></mesh>
      <group ref={(node) => { if (node) irises.current[index] = node; }} position={[0, -0.012, 0.105]}>
        <mesh scale={[0.125, 0.17, 0.065]}><sphereGeometry args={[1, 40, 32]} /><meshPhysicalMaterial color="#24131a" roughness={0.12} clearcoat={1} /></mesh>
        <mesh position={[-0.045, 0.075, 0.055]} scale={[0.045, 0.055, 0.025]}><sphereGeometry args={[1, 24, 20]} /><meshBasicMaterial color="white" /></mesh>
        <mesh position={[0.04, -0.06, 0.058]} scale={[0.018, 0.022, 0.012]}><sphereGeometry args={[1, 16, 12]} /><meshBasicMaterial color="#fff" /></mesh>
      </group>
    </group>)}
    <mesh position={[0, 0.20, 0.66]} scale={[0.09, 0.065, 0.07]}><sphereGeometry args={[1, 32, 24]} /><meshStandardMaterial color="#f18c9c" roughness={0.36} /></mesh>
    <mesh position={[-0.105, 0.09, 0.62]} scale={[0.15, 0.105, 0.10]}><sphereGeometry args={[1, 32, 24]} /><meshStandardMaterial color="#fff9f7" roughness={0.8} /></mesh>
    <mesh position={[0.105, 0.09, 0.62]} scale={[0.15, 0.105, 0.10]}><sphereGeometry args={[1, 32, 24]} /><meshStandardMaterial color="#fff9f7" roughness={0.8} /></mesh>
    <mesh position={[0, -0.01, 0.71]} rotation={[0, 0, Math.PI]}><torusGeometry args={[0.055, 0.012, 8, 24, Math.PI]} /><meshStandardMaterial color="#5c3438" /></mesh>
    <mesh position={[-0.38, -0.79, 0.28]} scale={[0.28, 0.16, 0.25]} castShadow><sphereGeometry args={[1, 40, 28]} /><meshPhysicalMaterial color="#fffdfb" roughness={0.9} sheen={0.3} /></mesh>
    <mesh position={[0.38, -0.79, 0.28]} scale={[0.28, 0.16, 0.25]} castShadow><sphereGeometry args={[1, 40, 28]} /><meshPhysicalMaterial color="#fffdfb" roughness={0.9} sheen={0.3} /></mesh>
    <group ref={scarf} position={[0, -0.28, 0.02]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} scale={[0.70, 0.70, 1]} castShadow><torusGeometry args={[0.30, 0.16, 32, 72]} /><meshPhysicalMaterial color="#991b1b" roughness={0.72} sheen={0.2} /></mesh>
      <ScarfTail points={[[0.48, -0.23, 0.02], [0.78, -0.18, 0.12], [1.03, -0.02, 0.12], [1.24, 0.04, 0.08]]} color="#a71925" />
      <ScarfTail points={[[0.42, -0.32, 0.12], [0.66, -0.48, 0.17], [0.88, -0.62, 0.18]]} color="#750f1b" />
    </group>
  </group>;
}

export default function Cat3D() {
  return <Canvas className="cat__3d-canvas" camera={{ position: [0, 0.12, 4.3], fov: 37 }} dpr={[1, 1.6]} gl={{ alpha: true, antialias: true }} shadows>
    <ambientLight intensity={1.2} />
    <hemisphereLight args={["#ffffff", "#b6a3ad", 1.2]} />
    <directionalLight position={[-3, 4, 5]} intensity={2.4} castShadow />
    <pointLight position={[3, 1, 3]} intensity={1.5} color="#ffb8c4" />
    <pointLight position={[-3, 0, -2]} intensity={1.5} color="#8abfff" />
    <Kitten />
  </Canvas>;
}