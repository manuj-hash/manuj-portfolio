import { useEffect, useRef, useState } from 'react';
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
      iris.style.transform =
        'translate3d(' + (dx / distance * travel) + 'px,' +
        (dy / distance * travel) + 'px,0)';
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
        close = window.setTimeout(() => {
          if (!stopped) setBlink(false);
        }, 135);
        schedule();
      }, 2800 + Math.random() * 2400);
    };

    schedule();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      window.clearTimeout(close);
    };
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
  return (
    <span className="inline-eyes" role="img" aria-label="Eyes that follow the cursor">
      <Eye />
      <Eye />
    </span>
  );
}
