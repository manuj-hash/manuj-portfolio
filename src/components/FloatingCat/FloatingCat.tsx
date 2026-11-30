import { useEffect, useId, useMemo, useRef } from "react";
import type { CSSProperties } from "react";
import "./FloatingCat.css";
import { CAT_GEOMETRY as G, type CatConfig, type DeepPartial, mergeConfig } from "./catConfig";
import { createCatEngine } from "./catEngine";
import Cat3D from "./Cat3D";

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
    >
      <div ref={innerRef} className="cat__inner">
        <div className="cat__3d-stage" aria-hidden="true"><Cat3D /></div>
        <svg viewBox="0 0 160 174" className="cat__svg cat__svg--engine" focusable="false" aria-hidden="true">
          <defs>
            {G.eyes.map((e, i) => (
              <clipPath id={"cat-" + uid + "-clip-" + i} key={i}>
                <ellipse cx={e.cx} cy={e.cy} rx={innerRx} ry={innerRy} />
              </clipPath>
            ))}
            <linearGradient id={"cat-" + uid + "-scarf"} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#dc2626" />
              <stop offset="42%" stopColor="#991b1b" />
              <stop offset="100%" stopColor="#450a0a" />
            </linearGradient>
            <linearGradient id={"cat-" + uid + "-fur"} x1="0" y1="0" x2="0.85" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="72%" stopColor="#fff9f8" />
              <stop offset="100%" stopColor="#f1dfe0" />
            </linearGradient>
            <radialGradient id={"cat-" + uid + "-cheek"}>
              <stop offset="0%" stopColor="#fb7185" stopOpacity=".38" />
              <stop offset="100%" stopColor="#fb7185" stopOpacity="0" />
            </radialGradient>
          </defs>

          <ellipse className="cat__shadow" cx="80" cy="164" rx="49" ry="6" />

          <g className="cat__tail">
            <path d="M48 143 C22 146 12 128 17 110 C21 96 35 98 39 109 C42 119 34 126 29 119" className="cat__tail-ink" />
            <path d="M48 143 C22 146 12 128 17 110 C21 96 35 98 39 109 C42 119 34 126 29 119" className="cat__tail-fur" />
            <path d="M19 110 Q22 101 29 103" className="cat__fur-highlight" />
          </g>

          <g className="cat__body">
            <path d="M47 119 C43 101 54 91 69 91 L96 91 C113 94 122 109 119 139 Q116 158 99 160 L59 160 Q43 157 43 140 Z" className="cat__fill cat__body-shape" />
            <path d="M54 142 C51 153 57 160 69 160 L76 160 Q79 151 73 143" className="cat__fill cat__paw" />
            <path d="M85 144 Q79 155 88 160 L104 160 Q115 156 110 143" className="cat__fill cat__paw" />
            <path d="M62 154 v4 M68 153 v5 M96 153 v5 M102 153 v5" className="cat__line cat__line--toe" />
            <path d="M50 126 Q55 116 64 115" className="cat__fur-highlight" />
          </g>

          <g className="cat__head-tilt">
            <g className="cat__head-breathe">
              <g className="cat__ear cat__ear--l">
                <path d="M29 66 L28 18 Q29 10 36 17 L70 43 Q77 50 69 64 Z" className="cat__fill cat__ear-shape" />
                <path d="M38 53 L36 25 Q36 22 40 27 L61 45 Q65 49 59 56 Z" className="cat__inner-ear" />
                <path d="M40 29 Q48 36 53 43" className="cat__ear-highlight" />
              </g>
              <g className="cat__ear cat__ear--r">
                <path d="M131 66 L132 18 Q131 10 124 17 L90 43 Q83 50 91 64 Z" className="cat__fill cat__ear-shape" />
                <path d="M122 53 L124 25 Q124 22 120 27 L99 45 Q95 49 101 56 Z" className="cat__inner-ear" />
                <path d="M120 29 Q112 36 107 43" className="cat__ear-highlight" />
              </g>

              <path d="M26 78 C24 47 46 34 80 34 C114 34 136 48 134 80 C133 111 111 128 80 128 C49 128 27 110 26 78 Z" className="cat__fill cat__head-shape" />
              <path d="M37 53 Q51 37 69 40" className="cat__fur-highlight" />
              <path d="M94 40 Q117 41 127 58" className="cat__fur-highlight" />

              <g className="cat__face">
                <g className="cat__eye cat__eye--left">
                  <ellipse ref={(el) => { eyeRefs.current[0] = el; }} cx={G.eyes[0].cx} cy={G.eyes[0].cy} rx={G.eye.rx} ry={G.eye.ry} className="cat__eyeball" />
                  <g clipPath={"url(#cat-" + uid + "-clip-0)"}>
                    <g ref={(el) => { pupilRefs.current[0] = el; }} transform={"translate(" + G.eyes[0].cx + " " + G.eyes[0].cy + ")"}>
                      <ellipse rx={G.pupil.rx} ry={G.pupil.ry} className="cat__pupil" />
                      <circle cx="-2.2" cy="-4.5" r="3.1" className="cat__glint" />
                      <circle cx="2.5" cy="3.2" r="1.1" className="cat__glint cat__glint--small" />
                    </g>
                  </g>
                </g>
                <g className="cat__eye cat__eye--right">
                  <ellipse ref={(el) => { eyeRefs.current[1] = el; }} cx={G.eyes[1].cx} cy={G.eyes[1].cy} rx={G.eye.rx} ry={G.eye.ry} className="cat__eyeball" />
                  <g clipPath={"url(#cat-" + uid + "-clip-1)"}>
                    <g ref={(el) => { pupilRefs.current[1] = el; }} transform={"translate(" + G.eyes[1].cx + " " + G.eyes[1].cy + ")"}>
                      <ellipse rx={G.pupil.rx} ry={G.pupil.ry} className="cat__pupil" />
                      <circle cx="-2.2" cy="-4.5" r="3.1" className="cat__glint" />
                      <circle cx="2.5" cy="3.2" r="1.1" className="cat__glint cat__glint--small" />
                    </g>
                  </g>
                </g>
                <path d="M76 92 Q80 88 84 92 Q81 98 80 98 Q79 98 76 92 Z" className="cat__nose" />
                <path d="M80 98 Q76 103 71 100 M80 98 Q84 103 89 100" className="cat__line cat__line--mouth" />
                <g className="cat__whiskers">
                  <path d="M49 91 Q37 87 27 85 M48 97 Q35 97 25 101 M51 103 Q40 108 33 114" />
                  <path d="M111 91 Q123 87 133 85 M112 97 Q125 97 135 101 M109 103 Q120 108 127 114" />
                </g>
                <ellipse cx="48" cy="99" rx="12" ry="7" className="cat__blush-glow" />
                <ellipse cx="112" cy="99" rx="12" ry="7" className="cat__blush-glow" />
                <ellipse cx="48" cy="99" rx="5" ry="2.8" className="cat__blush" />
                <ellipse cx="112" cy="99" rx="5" ry="2.8" className="cat__blush" />
                <path d="M62 49 Q67 45 72 48 M89 48 Q94 45 99 49" className="cat__brow" />
              </g>
            </g>
          </g>

          <g className="cat__scarf">
            <path d="M43 112 Q58 119 80 119 Q103 119 117 111 L121 125 Q103 139 80 139 Q56 139 39 126 Z" className="cat__scarf-band" />
            <path d="M45 116 Q63 124 80 124 Q102 124 116 116" className="cat__scarf-fold" />
            <path d="M48 128 Q34 139 31 159 L18 157 L22 145 Q29 126 43 120 Z" className="cat__scarf-tail cat__scarf-tail--long" />
            <path d="M109 126 Q126 135 132 153 L120 159 Q112 144 100 137 Z" className="cat__scarf-tail cat__scarf-tail--short" />
            <path d="M43 130 Q33 143 30 153 M49 132 Q42 145 40 154 M116 135 Q124 145 126 153" className="cat__scarf-crease" />
            <path d="M18 157 l-5 4 M23 158 l-3 5 M28 158 l-1 5 M120 158 l-2 5 M125 156 l1 5 M130 154 l3 4" className="cat__scarf-fringe" />
            <path d="M47 112 Q79 124 113 111 Q117 108 115 119 Q80 137 44 121 Q40 117 47 112 Z" className="cat__scarf-wrap" />
            <path d="M53 116 Q79 126 107 116" className="cat__scarf-wrap-highlight" />
            <path d="M64 127 Q79 132 95 127" className="cat__scarf-wrap-shadow" />
          </g>

          <g className="cat__pet-fx">
            <path className="cat__heart cat__heart--one" d="M80 38 C73 31 65 39 72 46 L80 54 L88 46 C95 39 87 31 80 38 Z" />
            <path className="cat__heart cat__heart--two" d="M42 52 C38 47 32 52 37 58 L42 63 L47 58 C52 52 46 47 42 52 Z" />
            <path className="cat__spark cat__spark--one" d="M132 75 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3 Z" />
            <path className="cat__spark cat__spark--two" d="M25 119 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2 Z" />
          </g>
        </svg>
      </div>
    </div>
  );
}

export default FloatingCat;
