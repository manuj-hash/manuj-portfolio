import { useEffect, useRef, useState } from 'react';
import './InlineEyes.css';

const sectionIds = ['home', 'expertise', 'history', 'projects', 'contact'];

function Eye() {
  const eyeRef = useRef<HTMLSpanElement>(null);
  const irisRef = useRef<HTMLSpanElement>(null);
  const [blink, setBlink] = useState(false);

  useEffect(() => {
    const move = (event: PointerEvent) => {
      const eye = eyeRef.current;
      const iris = irisRef.current;
      if (!eye || !iris) return;
      const rect = eye.getBoundingClientRect();
      const dx = event.clientX - (rect.left + rect.width / 2);
      const dy = event.clientY - (rect.top + rect.height / 2);
      const distance = Math.hypot(dx, dy) || 1;
      const travel = Math.min(5.5, distance);
      iris.style.transform = 'translate3d(' + (dx / distance * travel) + 'px,' + (dy / distance * travel) + 'px,0)';
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, []);

  useEffect(() => {
    let timer = 0;
    let close = 0;
    let stopped = false;
    const schedule = () => {
      timer = window.setTimeout(() => {
        if (stopped) return;
        setBlink(true);
        close = window.setTimeout(() => { if (!stopped) setBlink(false); }, 135);
        schedule();
      }, 2800 + Math.random() * 2400);
    };
    schedule();
    return () => { stopped = true; window.clearTimeout(timer); window.clearTimeout(close); };
  }, []);

  return (
    <span ref={eyeRef} className="inline-eye" aria-hidden="true">
      <span className="inline-eye__white">
        <span ref={irisRef} className="inline-eye__iris">
          <span className="inline-eye__pupil" />
          <span className="inline-eye__shine" />
        </span>
        <span className={'inline-eye__lid' + (blink ? ' is-blinking' : '')} />
      </span>
    </span>
  );
}

export default function InlineEyes() {
  const [activeSection, setActiveSection] = useState('home');
  const [landed, setLanded] = useState(false);
  const eyesRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const sections = sectionIds
      .map((id) => document.getElementById(id))
      .filter((section): section is HTMLElement => Boolean(section));

    const observer = new IntersectionObserver((entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) setActiveSection(visible.target.id);
    }, { rootMargin: '-22% 0px -38% 0px', threshold: [0.05, 0.2, 0.4, 0.6] });

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (activeSection === 'home') {
      setLanded(false);
      return;
    }
    setLanded(false);
    const frame = window.requestAnimationFrame(() => setLanded(true));
    return () => window.cancelAnimationFrame(frame);
  }, [activeSection]);

  const docked = activeSection !== 'home';

  return (
    <span
      ref={eyesRef}
      className={'inline-eyes' + (docked ? ' inline-eyes--docked' : '') + (landed ? ' inline-eyes--landed' : '')}
      data-section={activeSection}
      role="img"
      aria-label="Eyes that follow the cursor"
    >
      <Eye />
      <Eye />
    </span>
  );
}