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
    "--cat-scarf": c.scarf,
    "--cat-scarf-highlight": c.scarfHighlight,
    "--cat-scarf-shadow": c.scarfShadow,
    "--cat-blush": c.blush,
    "--cat-nose": c.nose,
    "--cat-z": cfg.zIndex,
    "--cat-tail-duration": cfg.idle.tailDurationSec + "s",
  } as CSSProperties;

  const innerRx = G.eye.rx - G.stroke / 2;
  const innerRy = G.eye.ry - G.stroke / 2;

  return (
    <div
      ref={rootRef}
      className={("floating-cat " + className).trim()}
      data-state="hidden"
      style={style}
      role="button"
      tabIndex={0}
      aria-label="Play with the little white cat"
      title="Click to make the cat happy"
    >
      <div ref={innerRef} className="cat__inner">
        <svg viewBox={"0 0 " + G.viewBox.w + " " + G.viewBox.h} className="cat__svg" focusable="false" aria-hidden="true">
          <defs>
            {G.eyes.map((e, i) => (
              <clipPath id={"cat-" + uid + "-clip-" + i} key={i}>
                <ellipse cx={e.cx} cy={e.cy} rx={innerRx} ry={innerRy} />
              </clipPath>
            ))}
            <linearGradient id={"cat-" + uid + "-scarf"} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={c.scarfHighlight} />
              <stop offset="48%" stopColor={c.scarf} />
              <stop offset="100%" stopColor={c.scarfShadow} />
            </linearGradient>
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
            <path d="M44 112.5 v3 M48 112.5 v3 M68 112.5 v3 M72 112.5 v3 M76 112.5 v3" className="cat__line cat__line--toe" />
          </g>

          <g className="cat__head-tilt">
            <g className="cat__head-breathe">
              <g className="cat__ear cat__ear--l">
                <path d="M27 45 L30 12 Q31 8 35 13 L55 29 Q58 34 52 42 Z" className="cat__fill" />
                <path d="M33 35 L34.5 19 L47.5 30 Z" className="cat__inner-ear" />
                <path d="M35 31 L36 22 L44 29" className="cat__ear-glint" />
              </g>
              <g className="cat__ear cat__ear--r">
                <path d="M93 45 L90 12 Q89 8 85 13 L65 29 Q62 34 68 42 Z" className="cat__fill" />
                <path d="M87 35 L85.5 19 L72.5 30 Z" className="cat__inner-ear" />
                <path d="M85 31 L84 22 L76 29" className="cat__ear-glint" />
              </g>

              <ellipse cx="60" cy="53" rx="35" ry="30" className="cat__fill cat__head-shape" />

              <g className="cat__face">
                {G.eyes.map((e, i) => (
                  <g className="cat__eye" key={i}>
                    <ellipse ref={(el) => { eyeRefs.current[i] = el; }} cx={e.cx} cy={e.cy} rx={G.eye.rx} ry={G.eye.ry} className="cat__eyeball" />
                    <g clipPath={"url(#cat-" + uid + "-clip-" + i + ")"}>
                      <g ref={(el) => { pupilRefs.current[i] = el; }} transform={"translate(" + e.cx + " " + e.cy + ")"}>
                        <ellipse rx={G.pupil.rx} ry={G.pupil.ry} className="cat__pupil" />
                        <circle cx="-1.7" cy="-2.4" r="1.8" className="cat__glint" />
                        <circle cx="2.1" cy="2.1" r="0.7" className="cat__glint cat__glint--small" />
                      </g>
                    </g>
                  </g>
                ))}
                <path d="M57 65.5 L63 65.5 L60 69.2 Z" className="cat__nose" />
                <g className="cat__mouth cat__mouth--smile">
                  <path d="M60 69.1 q-4 5 -8 1.2 M60 69.1 q4 5 8 1.2" className="cat__line cat__line--mouth" />
                </g>
                <path d="M60 69 q-1.8 2.5 0 4 q1.8 -1.5 0 -4" className="cat__mouth cat__mouth--o" />
                <g className="cat__whiskers">
                  <path d="M29 62 L11 57 M29 68 L10 70 M31 73 L15 80" />
                  <path d="M91 62 L109 57 M91 68 L110 70 M89 73 L105 80" />
                </g>
                <ellipse cx="39" cy="72" rx="5.2" ry="2.7" className="cat__blush" />
                <ellipse cx="81" cy="72" rx="5.2" ry="2.7" className="cat__blush" />
              </g>
            </g>
          </g>

          <g className="cat__scarf">
            <path d="M34 81 Q60 89 86 81 L84 93 Q60 101 36 93 Z" className="cat__scarf-band" />
            <path d="M38 84 Q60 91 82 84" className="cat__scarf-fold" />
            <path d="M74 89 L85 91 L91 114 L80 109 L74 115 L70 94 Z" className="cat__scarf-tail cat__scarf-tail--long" />
            <path d="M84 88 L94 86 L103 105 L92 112 L86 104 Z" className="cat__scarf-tail cat__scarf-tail--short" />
            <path d="M79 94 L83 108 M91 92 L97 105" className="cat__scarf-crease" />
            <path d="M77 111 l3 2 M83 111 l2 2 M94 109 l2 2" className="cat__scarf-fringe" />
            <path d="M84 83 Q91 80 94 87 Q91 94 84 92 Q79 89 84 83 Z" className="cat__scarf-knot" />
            <path d="M85 85 Q89 83 91 87" className="cat__scarf-knot-highlight" />
          </g>

          <g className="cat__pet-fx">
            <path className="cat__heart cat__heart--one" d="M60 37 C55 32 49 37 54 42 L60 48 L66 42 C71 37 65 32 60 37 Z" />
            <path className="cat__heart cat__heart--two" d="M35 48 C32 45 28 48 31 52 L35 56 L39 52 C42 48 38 45 35 48 Z" />
            <path className="cat__spark cat__spark--one" d="M91 39 l2.2 5.5 5.5 2.2 -5.5 2.2 -2.2 5.5 -2.2 -5.5 -5.5 -2.2 5.5 -2.2 Z" />
            <path className="cat__spark cat__spark--two" d="M25 82 l1.6 4 4 1.6 -4 1.6 -1.6 4 -1.6 -4 -4 -1.6 4 -1.6 Z" />
          </g>
        </svg>
      </div>
    </div>
  );
}

export default FloatingCat;
