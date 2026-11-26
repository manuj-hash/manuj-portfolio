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
    checkMobile();
    window.addEventListener('resize', checkMobile);

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduceMotion(mq.matches);

    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const showObjects = !isMobile && !reduceMotion;

  return (
    <div className="relative min-h-screen bg-black text-white overflow-x-hidden">
      <Suspense fallback={null}>
        <Background3D showObjects={showObjects} />
      </Suspense>

      {/* Static gradient fallback for reduced motion */}
      {reduceMotion && (
        <div className="fixed inset-0 -z-10 bg-gradient-to-br from-black via-burgundy/20 to-black" />
      )}

      <Navigation />

      <main>
        <Hero />
        <Expertise />
        <History />
        <Projects />
        <Contact />
      </main>
    </div>
  );
}
