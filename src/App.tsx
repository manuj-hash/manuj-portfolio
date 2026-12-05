import { useEffect, useState } from 'react';
import Navigation from '@/components/Navigation';
import Hero from '@/components/Hero';
import Expertise from '@/components/Expertise';
import History from '@/components/History';
import Projects from '@/components/Projects';
import Contact from '@/components/Contact';
import FloatingEyes from '@/components/FloatingEyes/FloatingEyes';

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
      <Navigation />
      <main className="relative z-10">
        <Hero animateBackground={!reduceMotion} mobile={isMobile} />
        <Expertise />
        <History />
        <Projects />
        <Contact />
      </main>
      <FloatingEyes />
    </div>
  );
}
