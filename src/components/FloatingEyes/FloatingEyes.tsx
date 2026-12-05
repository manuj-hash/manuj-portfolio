import { useEffect, useRef, useState } from 'react';
import './FloatingEyes.css';

function Eye({ side }: { side: 'left' | 'right' }) {
  const eyeRef = useRef<HTMLDivElement>(null);
  const irisRef = useRef<HTMLDivElement>(null);
  const [blink, setBlink] = useState(false);

  useEffect(() => {
    const move = (event: PointerEvent) => {
      const eye = eyeRef.current;
      const iris = irisRef.current;
      if (!eye || !iris) return;
      const rect = eye.getBoundingClientRect();
      const x = Math.max(-1, Math.min(1, (event.clientX - rect.left - rect.width / 2) / (rect.width / 2)));
      const y = Math.max(-1, Math.min(1, (event.clientY - rect.top - rect.height / 2) / (rect.height / 2)));
      const length = Math.hypot(x, y) || 1;
      const scale = Math.min(1, 1 / length);
      iris.style.transform = 'translate3d(' + (x * scale * 13) + 'px,' + (y * scale * 10) + 'px,0)';
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, []);

  useEffect(() => {
    let timer = 0;
    let closeTimer = 0;
    let cancelled = false;
    const schedule = () => {
      timer = window.setTimeout(() => {
        if (cancelled) return;
        setBlink(true);
        closeTimer = window.setTimeout(() => { if (!cancelled) setBlink(false); }, 145);
        schedule();
      }, 2600 + Math.random() * 2600);
    };
    schedule();
    return () => { cancelled = true; window.clearTimeout(timer); window.clearTimeout(closeTimer); };
  }, []);

  return (
    <div ref={eyeRef} className={'floating-eye floating-eye--' + side}>
      <div className="floating-eye__socket">
        <div className="floating-eye__sclera">
          <div ref={irisRef} className="floating-eye__iris">
            <div className="floating-eye__pupil" />
            <span className="floating-eye__glint floating-eye__glint--large" />
            <span className="floating-eye__glint floating-eye__glint--small" />
          </div>
          <div className={'floating-eye__lid' + (blink ? ' is-blinking' : '')} />
        </div>
        <div className="floating-eye__lower-shade" />
      </div>
    </div>
  );
}

const positions: Record<string, string> = {
  home: 'home', expertise: 'expertise', history: 'history', projects: 'projects', contact: 'contact',
};

export default function FloatingEyes() {
  const [activeSection, setActiveSection] = useState('home');
  const groupRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sections = Object.keys(positions).map((id) => document.getElementById(id)).filter((node): node is HTMLElement => Boolean(node));
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) setActiveSection(visible.target.id);
    }, { rootMargin: '-18% 0px -28% 0px', threshold: [0.1, 0.25, 0.4, 0.6] });
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const group = groupRef.current;
    if (!group) return;
    group.classList.remove('eyes-arriving');
    void group.offsetWidth;
    group.classList.add('eyes-arriving');
  }, [activeSection]);

  return (
    <div ref={groupRef} className="floating-eyes" data-section={positions[activeSection] || 'home'} aria-hidden="true">
      <Eye side="left" />
      <Eye side="right" />
    </div>
  );
}
