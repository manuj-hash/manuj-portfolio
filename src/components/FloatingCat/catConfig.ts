/**
 * FloatingCat configuration.
 * Every tunable value lives here. Override any of it with the `config` prop:
 *
 *   <FloatingCat config={{ detection: { delayMs: 2000 }, desktop: { size: 110 } }} />
 */

export type CatState =
  | "hidden"
  | "entering"
  | "idle-left"
  | "waiting-right"
  | "jumping-right"
  | "idle-right"
  | "waiting-left"
  | "jumping-left";

export type CatMode = "desktop" | "tablet" | "mobile";

export interface CatBreakpointConfig {
  /** Cat width in px (height follows the artwork's aspect ratio). */
  size: number;
  /** Home position: distance from the left edge (px). */
  homeX: number;
  /** Home position: distance from the bottom edge (px). */
  homeY: number;
  /** Opposite-side position: gap between the cat and the right edge (px). */
  oppositeInset: number;
  /** 1 = jump the full width. 0.7 = land 70% of the way across (tablet). */
  travelFraction: number;
  /** Peak height of the jump arc (px). */
  jumpHeight: number;
  /** Cursor side-detection + jumping. Off on touch devices. */
  sideSwitching: boolean;
}

export interface CatConfig {
  /** Keep below your modals/nav (usually 100+), above page content. */
  zIndex: number;
  /** Viewport widths (px) at or below which tablet / mobile layouts apply. */
  breakpoints: { tablet: number; mobile: number };
  desktop: CatBreakpointConfig;
  tablet: CatBreakpointConfig;
  mobile: CatBreakpointConfig;

  detection: {
    /** Cursor must be right of this fraction of viewport width to start waiting. */
    rightThreshold: number;
    /** Cursor must drop below this fraction to count as "moved away" (hysteresis). */
    leaveThreshold: number;
    /** How long the cursor must stay on the right before the cat jumps (ms). */
    delayMs: number;
    /** How long the cursor must stay away before the cat jumps home (ms). */
    returnDelayMs: number;
    /** If the cursor leaves the browser window while the cat is on the right, go home. */
    returnWhenCursorLeaves: boolean;
  };

  jump: {
    /** Crouch / wiggle before launch (ms). */
    anticipationMs: number;
    /** Time in the air (ms). */
    durationMs: number;
    /** Max tilt during the arc (deg). */
    rotationDeg: number;
    /** 3D turn (deg) toward the direction of travel during the arc. */
    yawDeg: number;
    /** Minimum rest after a completed jump before another can begin (ms). */
    cooldownMs: number;
  };

  entrance: {
    /** "load" = drop in shortly after the page loads. "scroll" = wait for the first scroll. */
    trigger: "load" | "scroll";
    /** Delay before the drop when trigger is "load" (ms). */
    delayMs: number;
    /** px / s². Higher = snappier fall. */
    gravity: number;
    /** 0..1. How much speed is kept on each bounce. */
    restitution: number;
    maxBounces: number;
  };

  eyes: {
    /** 0..1 fraction of the maximum safe pupil travel. */
    movementRadius: number;
    /** Higher = pupils catch up faster. ~10 floaty, ~25 snappy. */
    smoothness: number;
    /** Cursor distance (px) at which the pupil reaches full offset. Prevents jitter near the eye. */
    fullReachDistance: number;
    /** Pupil scale when surprised / about to jump. */
    dilation: number;
  };

  head: {
    /** Max subtle 3D head turn toward the cursor (deg). */
    maxYaw: number;
    maxPitch: number;
    /** Higher = head follows faster. */
    smoothness: number;
  };

  secondary: {
    /** Idle tail sway amplitude (deg). */
    tailSwayDeg: number;
    /** Max scarf streaming angle at full jump speed (deg). */
    scarfWindDeg: number;
    /** Horizontal speed (px/s) that counts as "full wind". */
    windSpeed: number;
    /** Idle scarf sway (deg). */
    scarfSwayDeg: number;
  };

  idle: {
    blinkMinMs: number;
    blinkMaxMs: number;
    doubleBlinkChance: number;
    earTwitchMinMs: number;
    earTwitchMaxMs: number;
    /** Gap between idle glances when there is no cursor (ms). */
    lookAroundMinMs: number;
    lookAroundMaxMs: number;
    /** Seconds for one full tail sway. Lower = faster. */
    tailDurationSec: number;
  };

  colors: {
    fur: string;
    furShade: string;
    ink: string;
    pink: string;
    scarf: string;
    scarfHighlight: string;
    scarfShadow: string;
  };
}

export const DEFAULT_CAT_CONFIG: CatConfig = {
  zIndex: 40,
  breakpoints: { tablet: 1024, mobile: 640 },

  desktop: {
    size: 150,
    homeX: 24,
    homeY: 28,
    oppositeInset: 32,
    travelFraction: 1,
    jumpHeight: 170,
    sideSwitching: true,
  },
  tablet: {
    size: 112,
    homeX: 16,
    homeY: 20,
    oppositeInset: 20,
    travelFraction: 0.75,
    jumpHeight: 120,
    sideSwitching: true,
  },
  mobile: {
    size: 84,
    homeX: 8,
    homeY: 20, // raise this if you have a bottom tab bar
    oppositeInset: 12,
    travelFraction: 0,
    jumpHeight: 0,
    sideSwitching: false,
  },

  detection: {
    rightThreshold: 0.7,
    leaveThreshold: 0.6,
    delayMs: 1700,
    returnDelayMs: 900,
    returnWhenCursorLeaves: true,
  },

  jump: {
    anticipationMs: 380,
    durationMs: 950,
    rotationDeg: 12,
    yawDeg: 24,
    cooldownMs: 1500,
  },

  entrance: {
    trigger: "load",
    delayMs: 1200,
    gravity: 3200,
    restitution: 0.28,
    maxBounces: 2,
  },

  eyes: {
    movementRadius: 0.92,
    smoothness: 16,
    fullReachDistance: 70,
    dilation: 1.1,
  },

  head: { maxYaw: 11, maxPitch: 7, smoothness: 6 },

  secondary: { tailSwayDeg: 6, scarfWindDeg: 68, windSpeed: 800, scarfSwayDeg: 3.5 },

  idle: {
    blinkMinMs: 2200,
    blinkMaxMs: 5500,
    doubleBlinkChance: 0.18,
    earTwitchMinMs: 4000,
    earTwitchMaxMs: 9000,
    lookAroundMinMs: 2500,
    lookAroundMaxMs: 6000,
    tailDurationSec: 3.4,
  },

  colors: {
    fur: "#fcf6f5",
    furShade: "#dccbcc",
    ink: "#140708",
    pink: "#f4a3b0",
    scarf: "#991B1B",
    scarfHighlight: "#DC2626",
    scarfShadow: "#450A0A",
  },
};

/** SVG geometry shared by the markup and the eye-tracking math (viewBox units). */
export const CAT_GEOMETRY = {
  /** Aspect of the canvas the 3D cat is rendered into (width : height). */
  rig: { w: 220, h: 240 },
} as const;

export type DeepPartial<T> = { [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K] };

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function deepMerge<T>(base: T, override: unknown): T {
  if (!isPlainObject(override) || !isPlainObject(base)) return base;
  const out: Record<string, unknown> = { ...base };
  for (const key of Object.keys(override)) {
    const o = override[key];
    const b = (base as Record<string, unknown>)[key];
    if (o === undefined) continue;
    out[key] = isPlainObject(b) ? deepMerge(b, o) : o;
  }
  return out as T;
}

export function mergeConfig(partial?: DeepPartial<CatConfig>): CatConfig {
  return deepMerge(DEFAULT_CAT_CONFIG, partial);
}
