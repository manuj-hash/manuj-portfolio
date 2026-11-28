import { useEffect, useId, useMemo, useRef } from "react";
import type { CSSProperties } from "react";
import "./FloatingCat.css";
import { CAT_GEOMETRY as G, type CatConfig, type DeepPartial, mergeConfig } from "./catConfig";
import { createCatEngine } from "./catEngine";

export interface FloatingCatProps {
  config?: DeepPartial<CatConfig>;
  className?: string;
}

export function FloatingCat({ config, className = "" }: FloatingCatProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const cfg = useMemo(() => mergeConfig(config), [config]);
  const cfgRef = useRef<CatConfig>(cfg);
  cfgRef.current = cfg;

  const rootRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const eyeRefs = useRef<(SVGEllipseElement | null)[]>([null, null]);
  const pupilRefs = useRef<(SVGGElement | null)[]>([null, null]);

  useEffect(() => {
    const root = rootRef.current;
    const inner = innerRef.current;
    const [e0, e1] = eyeRefs.current;
    const [p0, p1] = pupilRefs.current;
    if (!root || !inner || !e0 || !e1 || !p0 || !p1) return;
    return createCatEngine({ root, inner, eyes: [e0, e1], pupils: [p0, p1] }, () => cfgRef.current);
  }, []);

  const c = cfg.colors;
  const style = {
    "--cat-fur": c.fur,
    "--cat-ink": c.ink,
    "--cat-inner-ear": c.innerEar,
    "--cat-whisker": c.whisker,
    "--cat-eye": c.eye,
    "--cat-shadow": c.shadow,
    "--cat-z": cfg.zIndex,
    "--cat-tail-duration": cfg.idle.tailDurationSec + "s",
  } as CSSProperties;

  const innerRx = G.eye.rx - G.stroke / 2;
  const innerRy = G.eye.ry - G.stroke / 2;

  return (
    <div ref={rootRef} className={("floating-cat " + className).trim()} data-state="hidden" style={style} aria-hidden="true">
      <div ref={innerRef} className="cat__inner">
        <svg viewBox={"0 0 " + G.viewBox.w + " " + G.viewBox.h} className="cat__svg" focusable="false">
          <defs>
            {G.eyes.map((e, i) => (
              <clipPath id={"cat-" + uid + "-clip-" + i} key={i}>
                <ellipse cx={e.cx} cy={e.cy} rx={innerRx} ry={innerRy} />
              </clipPath>
            ))}
          </defs>
          <ellipse className="cat__shadow" cx="60" cy="123" rx="36" ry="5" />
          <g className="cat__tail">
            <path d="M84 113 C106 114 114 94 105 78" className="cat__tail-ink" />
            <path d="M84 113 C106 114 114 94 105 78" className="cat__tail-fur" />
          </g>
          <g className="cat__body">
            <path d="M32 115 C30 90 42 72 60 72 C78 72 90 90 88 115 Q60 121 32 115 Z" className="cat__fill" />
            <ellipse cx="48" cy="114" rx="8.5" ry="5.5" className="cat__fill" />
            <ellipse cx="72" cy="114" rx="8.5" ry="5.5" className="cat__fill" />
            <path d="M48 109.5 v4 M72 109.5 v4" className="cat__line cat__line--thin" />
          </g>
          <g className="cat__head-tilt">
            <g className="cat__head-breathe">
              <g className="cat__ear cat__ear--l">
                <path d="M27 44 L31 14 L55 25 Z" className="cat__fill" />
                <path d="M33.5 36 L35 21.5 L47 27.5 Z" className="cat__inner-ear" />
              </g>
              <g className="cat__ear cat__ear--r">
                <path d="M93 44 L89 14 L65 25 Z" className="cat__fill" />
                <path d="M86.5 36 L85 21.5 L73 27.5 Z" className="cat__inner-ear" />
              </g>
              <ellipse cx="60" cy="52" rx="34" ry="29" className="cat__fill" />
              <path d="M60 24.5 v6 M52 26 l1.6 5.5 M68 26 l-1.6 5.5" className="cat__line" />
              {G.eyes.map((e, i) => (
                <g className="cat__eye" key={i}>
                  <ellipse ref={(el) => { eyeRefs.current[i] = el; }} cx={e.cx} cy={e.cy} rx={G.eye.rx} ry={G.eye.ry} className="cat__eyeball" />
                  <g clipPath={"url(#cat-" + uid + "-clip-" + i + ")"}>
                    <g ref={(el) => { pupilRefs.current[i] = el; }} transform={"translate(" + e.cx + " " + e.cy + ")"}>
                      <ellipse rx={G.pupil.rx} ry={G.pupil.ry} className="cat__pupil" />
                      <circle cx="-1.6" cy="-2.2" r="1.6" className="cat__glint" />
                    </g>
                  </g>
                </g>
              ))}
              <path d="M57.4 63 h5.2 l-2.6 3.3 Z" className="cat__nose" />
              <g className="cat__mouth cat__mouth--smile">
                <path d="M60 66.4 v2.2 M60 68.6 q-4 4 -8 1.2 M60 68.6 q4 4 8 1.2" className="cat__line cat__line--thin" />
              </g>
              <ellipse cx="60" cy="72.5" rx="2.6" ry="3.2" className="cat__mouth cat__mouth--o" />
              <g className="cat__whiskers">
                <path d="M31 62 L13 57 M31 67.5 L12 69.5" />
                <path d="M89 62 L107 57 M89 67.5 L108 69.5" />
              </g>
              <circle cx="48" cy="68" r="0.9" className="cat__dot" />
              <circle cx="72" cy="68" r="0.9" className="cat__dot" />
            </g>
          </g>
        </svg>
      </div>
    </div>
  );
}

export default FloatingCat;
