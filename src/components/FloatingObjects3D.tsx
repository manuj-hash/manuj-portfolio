import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { MeshTransmissionMaterial, Float } from '@react-three/drei';
import * as THREE from 'three';

interface FloatingObject {
  position: [number, number, number];
  scale: number;
  geometry: 'sphere' | 'box' | 'torus' | 'icosahedron' | 'octahedron';
  speed: number;
  rotSpeed: number;
  glass: boolean;
}

// Objects positioned predominantly on the right side
const objects: FloatingObject[] = [
  { position: [3.5, 1.5, -1], scale: 0.6, geometry: 'icosahedron', speed: 1.2, rotSpeed: 0.3, glass: true },
  { position: [4.2, -1.2, -0.5], scale: 0.45, geometry: 'sphere', speed: 1.5, rotSpeed: 0.4, glass: true },
  { position: [2.8, -1.8, 0], scale: 0.35, geometry: 'torus', speed: 1.0, rotSpeed: 0.5, glass: false },
  { position: [3.2, 1.8, -1.5], scale: 0.5, geometry: 'octahedron', speed: 1.3, rotSpeed: 0.35, glass: true },
  { position: [4.8, 0.5, -2], scale: 0.3, geometry: 'box', speed: 1.1, rotSpeed: 0.6, glass: false },
  { position: [5.5, -0.5, -2.5], scale: 0.4, geometry: 'sphere', speed: 0.9, rotSpeed: 0.3, glass: false },
  { position: [5.2, 2.0, -2], scale: 0.38, geometry: 'icosahedron', speed: 1.4, rotSpeed: 0.45, glass: false },
  { position: [2.2, 0.8, -3], scale: 0.25, geometry: 'octahedron', speed: 0.8, rotSpeed: 0.4, glass: true },
];

function Object3D({ obj }: { obj: FloatingObject }) {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    if (!meshRef.current) return;
    meshRef.current.rotation.x += delta * obj.rotSpeed;
    meshRef.current.rotation.y += delta * obj.rotSpeed * 0.8;

    // Cursor-responsive parallax
    const mouseX = state.mouse.x * 0.35;
    const mouseY = state.mouse.y * 0.35;
    const targetX = obj.position[0] + mouseX;
    const targetY = obj.position[1] + mouseY;
    meshRef.current.position.x += (targetX - meshRef.current.position.x) * 0.025;
    meshRef.current.position.y += (targetY - meshRef.current.position.y) * 0.025;
  });

  const geometryNode = useMemo(() => {
    switch (obj.geometry) {
      case 'sphere':
        return <sphereGeometry args={[1, 32, 32]} />;
      case 'box':
        return <boxGeometry args={[1, 1, 1]} />;
      case 'torus':
        return <torusGeometry args={[0.7, 0.3, 16, 48]} />;
      case 'icosahedron':
        return <icosahedronGeometry args={[1, 0]} />;
      case 'octahedron':
        return <octahedronGeometry args={[1, 0]} />;
      default:
        return <sphereGeometry args={[1, 32, 32]} />;
    }
  }, [obj.geometry]);

  if (obj.glass) {
    return (
      <Float speed={obj.speed} rotationIntensity={0.3} floatIntensity={0.6}>
        <mesh ref={meshRef} position={obj.position} scale={obj.scale}>
          {geometryNode}
          <MeshTransmissionMaterial
            transmission={0.9}
            thickness={0.5}
            roughness={0.15}
            ior={1.4}
            chromaticAberration={0.06}
            color={'#A4162A'}
            attenuationColor={'#590B18'}
            attenuationDistance={0.8}
            transparent
            opacity={0.7}
          />
        </mesh>
      </Float>
    );
  }

  return (
    <Float speed={obj.speed} rotationIntensity={0.3} floatIntensity={0.6}>
      <mesh ref={meshRef} position={obj.position} scale={obj.scale}>
        {geometryNode}
        <meshStandardMaterial
          color={'#590B18'}
          metalness={0.85}
          roughness={0.25}
          emissive={'#A4162A'}
          emissiveIntensity={0.12}
        />
      </mesh>
    </Float>
  );
}

export default function FloatingObjects3D() {
  return (
    <group>
      {objects.map((obj, i) => (
        <Object3D key={i} obj={obj} />
      ))}
    </group>
  );
}
