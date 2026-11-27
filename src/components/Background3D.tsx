import { Canvas } from '@react-three/fiber';
import SilkWave from './SilkWave';
import FloatingObjects3D from './FloatingObjects3D';

interface Background3DProps {
  animate?: boolean;
  mobile?: boolean;
}

export default function Background3D({ animate = true, mobile = false }: Background3DProps) {
  return (
    <div
      className="absolute inset-0 z-0"
      aria-hidden="true"
      style={{ pointerEvents: 'auto' }}
    >
      <Canvas
        camera={{ position: [0, 0, 5], fov: 50 }}
        gl={{
          antialias: false,
          alpha: false,
          powerPreference: 'high-performance',
        }}
        dpr={mobile ? 1 : [1, 1.5]}
        frameloop={animate ? 'always' : 'demand'}
        style={{ width: '100%', height: '100%', touchAction: 'pan-y' }}
      >
        <ambientLight intensity={0.55} />
        <pointLight position={[3.5, 2.5, 3]} intensity={22} color="#F08080" />
        <pointLight position={[-2, -1, 2]} intensity={8} color="#A4162A" />
        <SilkWave animate={animate} mobile={mobile} />
        <FloatingObjects3D />
      </Canvas>
    </div>
  );
}
