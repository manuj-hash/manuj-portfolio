"use client"; // Next.js: safe to ignore in Vite / CRA

import { useEffect, useMemo, useRef } from "react";
import type { CSSProperties } from "react";
import "./FloatingCat.css";
import { mergeConfig, type DeepPartial, type CatConfig } from "./catConfig";
import { createCatEngine } from "./catEngine";

export interface FloatingCatProps {
  /** Partial overrides merged onto DEFAULT_CAT_CONFIG. */
  config?: DeepPartial<CatConfig>;
  className?: string;
  /** Accessible name for the cat button. */
  label?: string;
}

/**
 * Mount ONCE at the app root (outside routes / sections):
 *   <FloatingCat />
 *
 * The cat is a real-time 3D model drawn with a small dependency-free WebGL
 * renderer (catRig.ts). catEngine.ts drives it (state machine, jumps, cursor
 * tracking, tail/scarf physics). This component only renders a <button> with a
 * <canvas>, and never re-renders from pointer or scroll activity.
 */
export function FloatingCat({
  config,
  className = "",
  label = "Cat mascot. Press to play with it.",
}: FloatingCatProps) {
  const cfg = useMemo(() => mergeConfig(config), [config]);
  const cfgRef = useRef<CatConfig>(cfg);
  cfgRef.current = cfg;

  const rootRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLButtonElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const inner = innerRef.current;
    const canvas = canvasRef.current;
    if (!root || !inner || !canvas) return;
    return createCatEngine({ root, inner, canvas }, () => cfgRef.current);
  }, []);

  const style = { "--cat-z": cfg.zIndex, "--cat-ink": cfg.colors.scarfHighlight } as CSSProperties;

  return (
    <div
      ref={rootRef}
      className={`floating-cat ${className}`.trim()}
      data-state="hidden"
      style={style}
    >
      <button ref={innerRef} type="button" className="cat__inner" aria-label={label}>
        <canvas ref={canvasRef} className="cat__canvas" aria-hidden="true" />
      </button>
    </div>
  );
}

export default FloatingCat;
