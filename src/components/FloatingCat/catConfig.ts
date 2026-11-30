export type CatState = "hidden" | "entering" | "idle-left" | "waiting-right" | "jumping-right" | "idle-right" | "waiting-left" | "jumping-left";
export type CatMode = "desktop" | "tablet" | "mobile";

export interface CatBreakpointConfig {
  size: number; homeX: number; homeY: number; oppositeInset: number;
  travelFraction: number; jumpHeight: number; sideSwitching: boolean;
}

export interface CatConfig {
  zIndex: number;
  breakpoints: { tablet: number; mobile: number };
  desktop: CatBreakpointConfig; tablet: CatBreakpointConfig; mobile: CatBreakpointConfig;
  detection: { rightThreshold: number; leaveThreshold: number; delayMs: number; returnDelayMs: number; returnWhenCursorLeaves: boolean };
  jump: { anticipationMs: number; durationMs: number; rotationDeg: number; cooldownMs: number };
  entrance: { gravity: number; restitution: number; maxBounces: number };
  eyes: { movementRadius: number; smoothness: number; fullReachDistance: number; dilation: number };
  idle: { blinkMinMs: number; blinkMaxMs: number; doubleBlinkChance: number; earTwitchMinMs: number; earTwitchMaxMs: number; lookAroundMinMs: number; lookAroundMaxMs: number; tailDurationSec: number };
  colors: {
    fur: string; ink: string; innerEar: string; whisker: string; eye: string; shadow: string;
    scarf: string; scarfHighlight: string; scarfShadow: string; blush: string; nose: string;
  };
}

export const DEFAULT_CAT_CONFIG: CatConfig = {
  zIndex: 40,
  breakpoints: { tablet: 1024, mobile: 640 },
  desktop: { size: 112, homeX: 32, homeY: 24, oppositeInset: 32, travelFraction: 1, jumpHeight: 170, sideSwitching: true },
  tablet: { size: 88, homeX: 20, homeY: 20, oppositeInset: 20, travelFraction: .75, jumpHeight: 120, sideSwitching: true },
  mobile: { size: 66, homeX: 12, homeY: 16, oppositeInset: 12, travelFraction: 0, jumpHeight: 0, sideSwitching: false },
  detection: { rightThreshold: .7, leaveThreshold: .6, delayMs: 1700, returnDelayMs: 900, returnWhenCursorLeaves: true },
  jump: { anticipationMs: 380, durationMs: 950, rotationDeg: 14, cooldownMs: 1500 },
  entrance: { gravity: 3200, restitution: .28, maxBounces: 2 },
  eyes: { movementRadius: .92, smoothness: 16, fullReachDistance: 80, dilation: 1.2 },
  idle: { blinkMinMs: 2200, blinkMaxMs: 5500, doubleBlinkChance: .18, earTwitchMinMs: 4000, earTwitchMaxMs: 9000, lookAroundMinMs: 2500, lookAroundMaxMs: 6000, tailDurationSec: 3.4 },
  colors: {
    fur: "#fffdfc", ink: "#160b0d", innerEar: "#f4a0ad", whisker: "#160b0d", eye: "#ffffff",
    shadow: "rgba(0,0,0,.46)", scarf: "#991b1b", scarfHighlight: "#dc2626",
    scarfShadow: "#450a0a", blush: "#f9a8b8", nose: "#f3a0ad",
  },
};

export const CAT_GEOMETRY = {
  viewBox: { w: 160, h: 174 },
  eyes: [{ cx: 61, cy: 76 }, { cx: 99, cy: 76 }],
  eye: { rx: 13.2, ry: 16.2 },
  stroke: 3,
  pupil: { rx: 6.2, ry: 8.2 },
} as const;

export type DeepPartial<T> = { [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K] };

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function deepMerge<T>(base: T, override: unknown): T {
  if (!isPlainObject(base) || !isPlainObject(override)) return base;
  const result: Record<string, unknown> = { ...base };
  for (const key of Object.keys(override)) {
    const value = override[key];
    if (value === undefined) continue;
    result[key] = isPlainObject(result[key]) ? deepMerge(result[key], value) : value;
  }
  return result as T;
}

export function mergeConfig(partial?: DeepPartial<CatConfig>): CatConfig {
  return deepMerge(DEFAULT_CAT_CONFIG, partial);
}
