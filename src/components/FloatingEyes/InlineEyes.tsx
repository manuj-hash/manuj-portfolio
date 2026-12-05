import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './InlineEyes.css';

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
  const anchorRef = useRef<HTMLSpanElement>(null);
  const [position, setPosition] = useState({ left: 0, top: 0, ready: false });
  const [docked, setDocked] = useState(false);

  useEffect(() => {
    const getOrigin = () => anchorRef.current?.getBoundingClientRect();
    const getTarget = () => document.getElementById('expertise-eyes-target')?.getBoundingClientRect();

    const place = (toDock: boolean, instant = false) => {
      const rect = toDock ? getTarget() : getOrigin();
      if (!rect) return;
      const width = window.innerWidth <= 480 ? 47 : 53;
      const left = toDock ? rect.right - width : rect.left;
      const top = toDock ? rect.top : rect.top;
      if (instant) {
        setPosition({ left, top, ready: true });
        requestAnimationFrame(() => setDocked(toDock));
      } else {
        setPosition({ left, top, ready: true });
        setDocked(toDock);
      }
    };

    const expertise = document.getElementById('expertise');
    if (!expertise) return;
    const threshold = () => expertise.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.22;
    let isDocked = false;
    const sync = () => {
      const nextDocked = window.scrollY >= threshold();
      if (nextDocked !== isDocked) {
        isDocked = nextDocked;
        place(nextDocked);
      } else if (!position.ready) {
        place(nextDocked, true);
      }
    };

    place(false, true);
    const onScroll = () => sync();
    const onResize = () => place(isDocked, true);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <>
      <span ref={anchorRef} className="inline-eyes-anchor" aria-hidden="true" />
      {position.ready && createPortal(
        <span
          className={'inline-eyes-floater' + (docked ? ' is-docked' : '')}
          style={{ left: position.left + 'px', top: position.top + 'px' }}
          role="img"
          aria-label="Eyes that follow the cursor"
        >
          <Eye />
          <Eye />
        </span>,
        document.body
      )}
    </>
  );
}