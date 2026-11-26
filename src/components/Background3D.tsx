import { Canvas } from '@react-three/fiber';
import { Suspense } from 'react';
import SilkWave from './SilkWave';
import FloatingObjects3D from './FloatingObjects3D';

interface Background3DProps {
  showObjects?: boolean;
}

export default function Background3D({ showObjects = true }: Background3DProps) {
  return (
    <div className="fixed inset-0 -z-10 pointer-events-none">
      <Canvas
        camera={{ position: [0, 0, 5], fov: 50 }}
        gl={{ antialias: true, alpha: true }}
        dpr={[1, 1.5]}
      >
        <Suspense fallback={null}>
          <ambientLight intensity={0.3} />
          <directionalLight position={[5, 5, 5]} intensity={0.8} color={'#F08080'} />
          <pointLight position={[-5, -3, 2]} intensity={0.5} color={'#A4162A'} />
          <SilkWave />
          {showObjects && <FloatingObjects3D />}
        </Suspense>
      </Canvas>
    </div>
  );
}
