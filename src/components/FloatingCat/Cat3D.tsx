import { useEffect, useMemo, useRef } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";

function Fur({ position, scale, count }: { position: [number, number, number]; scale: [number, number, number]; count: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const matrices = useMemo(() => {
    const items: THREE.Matrix4[] = [];
    let seed = 71;
    const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (let i = 0; i < count; i++) {
      const y = rand() * 2 - 1;
      const a = rand() * Math.PI * 2;
      const ring = Math.sqrt(1 - y * y);
      const normal = new THREE.Vector3(Math.cos(a) * ring, y, Math.sin(a) * ring);
      const point = new THREE.Vector3(normal.x * scale[0], normal.y * scale[1], normal.z * scale[2]).add(new THREE.Vector3(...position));
      dummy.position.copy(point);
      dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);
      const length = 0.035 + rand() * 0.045;
      dummy.scale.set(0.55 + rand() * 0.6, length, 0.55 + rand() * 0.6);
      dummy.updateMatrix();
      items.push(dummy.matrix.clone());
    }
    return items;
  }, [count, dummy, position, scale]);
  useEffect(() => { if (mesh.current) matrices.forEach((m, i) => mesh.current!.setMatrixAt(i, m)); if (mesh.current) mesh.current.instanceMatrix.needsUpdate = true; }, [matrices]);
  return <instancedMesh ref={mesh} args={[undefined, undefined, count]} position={position}>
    <coneGeometry args={[0.012, 0.09, 4]} />
    <meshStandardMaterial color="#fffdfb" roughness={0.92} />
  </instancedMesh>;
}

function ScarfTail({ points, color = "#991b1b" }: { points: [number, number, number][]; color?: string }) {
  const geometry = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), 32, 0.105, 10, false), [points]);
  return <mesh geometry={geometry} castShadow><meshStandardMaterial color={color} roughness={0.82} /></mesh>;
}

function Kitten() {
  const group = useRef<THREE.Group>(null);
  const scarf = useRef<THREE.Group>(null);
  const headFur = useMemo(() => [0.79, 0.78, 0.62] as [number, number, number], []);
  useEffect(() => {
    let frame = 0;
    const tick = () => {
      frame += 0.012;
      if (group.current) { group.current.position.y = Math.sin(frame) * 0.025; group.current.rotation.z = Math.sin(frame * 0.55) * 0.018; }
      if (scarf.current) scarf.current.rotation.z = Math.sin(frame * 1.8) * 0.045;
      requestAnimationFrame(tick);
    };
    const id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, []);
  return <group ref={group} position={[0, -0.12, 0]} rotation={[0, -0.12, 0]}>
    <mesh position={[0, -0.52, 0]} scale={[0.66, 0.68, 0.52]} castShadow receiveShadow>
      <sphereGeometry args={[1, 48, 40]} /><meshStandardMaterial color="#fffdfb" roughness={0.88} />
    </mesh>
    <Fur position={[0, -0.52, 0]} scale={[0.66, 0.68, 0.52]} count={850} />
    <mesh position={[0, 0.48, 0.02]} scale={headFur} castShadow receiveShadow>
      <sphereGeometry args={[1, 64, 48]} /><meshStandardMaterial color="#fffefd" roughness={0.82} />
    </mesh>
    <Fur position={[0, 0.48, 0.02]} scale={headFur} count={1900} />
    {([-1, 1] as const).map((side) => <group key={side} position={[side * 0.49, 1.12, 0.02]} rotation={[0, 0, -side * 0.22]}>
      <mesh rotation={[0, 0, 0]} scale={[0.28, 0.48, 0.18]} castShadow>
        <coneGeometry args={[0.58, 1, 32]} /><meshStandardMaterial color="#fffdfb" roughness={0.86} />
      </mesh>
      <mesh position={[0, -0.015, 0.13]} scale={[0.18, 0.31, 0.045]}>
        <sphereGeometry args={[1, 32, 24]} /><meshStandardMaterial color="#f3a0ad" roughness={0.75} />
      </mesh>
    </group>)}
    {([-1, 1] as const).map((side) => <group key={side} position={[side * 0.31, 0.52, 0.55]}>
      <mesh scale={[0.205, 0.255, 0.12]}><sphereGeometry args={[1, 40, 32]} /><meshPhysicalMaterial color="#fff" roughness={0.12} clearcoat={1} /></mesh>
      <mesh position={[0, -0.012, 0.105]} scale={[0.125, 0.17, 0.065]}><sphereGeometry args={[1, 32, 24]} /><meshPhysicalMaterial color="#24131a" roughness={0.12} clearcoat={1} /></mesh>
      <mesh position={[-0.045, 0.075, 0.16]} scale={[0.045, 0.055, 0.025]}><sphereGeometry args={[1, 20, 16]} /><meshBasicMaterial color="white" /></mesh>
    </group>)}
    <mesh position={[0, 0.20, 0.66]} scale={[0.09, 0.065, 0.07]}><sphereGeometry args={[1, 24, 20]} /><meshStandardMaterial color="#f18c9c" roughness={0.36} /></mesh>
    <mesh position={[-0.105, 0.09, 0.62]} scale={[0.15, 0.105, 0.10]}><sphereGeometry args={[1, 24, 20]} /><meshStandardMaterial color="#fff9f7" roughness={0.8} /></mesh>
    <mesh position={[0.105, 0.09, 0.62]} scale={[0.15, 0.105, 0.10]}><sphereGeometry args={[1, 24, 20]} /><meshStandardMaterial color="#fff9f7" roughness={0.8} /></mesh>
    <mesh position={[0, -0.01, 0.71]} rotation={[0, 0, Math.PI]}><torusGeometry args={[0.055, 0.012, 8, 20, Math.PI]} /><meshStandardMaterial color="#5c3438" /></mesh>
    <mesh position={[-0.38, -0.79, 0.28]} scale={[0.28, 0.16, 0.25]}><sphereGeometry args={[1, 32, 24]} /><meshStandardMaterial color="#fffdfb" roughness={0.85} /></mesh>
    <mesh position={[0.38, -0.79, 0.28]} scale={[0.28, 0.16, 0.25]}><sphereGeometry args={[1, 32, 24]} /><meshStandardMaterial color="#fffdfb" roughness={0.85} /></mesh>
    <group ref={scarf} position={[0, -0.28, 0.02]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} scale={[0.70, 0.70, 1]}><torusGeometry args={[0.30, 0.16, 24, 64]} /><meshStandardMaterial color="#991b1b" roughness={0.76} /></mesh>
      <ScarfTail points={[[0.48, -0.23, 0.02], [0.78, -0.18, 0.12], [1.03, -0.02, 0.12], [1.24, 0.04, 0.08]]} color="#a71925" />
      <ScarfTail points={[[0.42, -0.32, 0.12], [0.66, -0.48, 0.17], [0.88, -0.62, 0.18]]} color="#750f1b" />
    </group>
  </group>;
}

export default function Cat3D() {
  return <Canvas className="cat__3d-canvas" camera={{ position: [0, 0.12, 4.3], fov: 37 }} dpr={[1, 1.6]} gl={{ alpha: true, antialias: true }} shadows>
    <ambientLight intensity={1.5} />
    <directionalLight position={[-3, 4, 5]} intensity={2.6} castShadow />
    <pointLight position={[3, 1, 3]} intensity={1.5} color="#ffb8c4" />
    <pointLight position={[-3, 0, -2]} intensity={2.2} color="#8abfff" />
    <Kitten />
  </Canvas>;
}
