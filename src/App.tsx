import { useEffect, useState, Suspense, lazy } from 'react';
const Background3D = lazy(() => import('@/components/Background3D'));
import Navigation from '@/components/Navigation';
import Hero from '@/components/Hero';
import Expertise from '@/components/Expertise';
import History from '@/components/History';
import Projects from '@/components/Projects';
import Contact from '@/components/Contact';

export default function App() {
  const [isMobile, setIsMobile] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotionPreference = () => setReduceMotion(motionPreference.matches);

    checkMobile();
    syncMotionPreference();
    window.addEventListener('resize', checkMobile);
    motionPreference.addEventListener('change', syncMotionPreference);

    return () => {
      window.removeEventListener('resize', checkMobile);
      motionPreference.removeEventListener('change', syncMotionPreference);
    };
  }, []);

  return (
    <div className="relative isolate min-h-screen overflow-x-hidden bg-black text-white">
      <Suspense fallback={null}>
        <Background3D animate={!reduceMotion} mobile={isMobile} />
      </Suspense>

      <Navigation />

      <main className="relative z-10">
        <Hero />
        <Expertise />
        <History />
        <Projects />
        <Contact />
      </main>
    </div>
  );
}
