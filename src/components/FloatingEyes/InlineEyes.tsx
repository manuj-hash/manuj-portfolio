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
  const dockedRef = useRef(false);
  const [position, setPosition] = useState({ left: 0, top: 0, ready: false });
  const [docked, setDocked] = useState(false);

  useEffect(() => {
    const getOrigin = () => anchorRef.current?.getBoundingClientRect();
    const getTarget = () => document.getElementById('expertise-eyes-target')?.getBoundingClientRect();
    const setAt = (nextDocked: boolean, instant = false) => {
      const rect = nextDocked ? getTarget() : getOrigin();
      if (!rect) return;
      const width = window.innerWidth <= 480 ? 47 : 53;
      const left = nextDocked ? rect.right - width : rect.left;
      setPosition({ left, top: rect.top, ready: true });
      if (instant) {
        dockedRef.current = nextDocked;
        setDocked(nextDocked);
      } else {
        dockedRef.current = nextDocked;
        setDocked(nextDocked);
      }
    };

    const expertise = document.getElementById('expertise');
    if (!expertise || !anchorRef.current) return;

    const expertiseThreshold = () =>
      expertise.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.22;
    const heroReturnThreshold = () => window.innerHeight * 0.58;

    setAt(false, true);

    const onScroll = () => {
      const y = window.scrollY;
      if (!dockedRef.current && y >= expertiseThreshold()) {
        setAt(true);
      } else if (dockedRef.current && y <= heroReturnThreshold()) {
        setAt(false);
      }
    };
    const onResize = () => setAt(dockedRef.current, true);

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
          className={'inline-eyes-floater' + (docked ? ' is-docked' : ' is-returning')}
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