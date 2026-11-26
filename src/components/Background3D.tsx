import { Canvas } from '@react-three/fiber';
import SilkWave from './SilkWave';

interface Background3DProps {
  animate?: boolean;
  mobile?: boolean;
}

export default function Background3D({ animate = true, mobile = false }: Background3DProps) {
  return (
    <div className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
      <Canvas
        camera={{ position: [0, 0, 5], fov: 50 }}
        gl={{ antialias: !mobile, alpha: true, powerPreference: 'low-power' }}
        dpr={mobile ? 1 : [1, 1.5]}
        frameloop={animate ? 'always' : 'demand'}
      >
        <SilkWave animate={animate} />
      </Canvas>
    </div>
  );
}
