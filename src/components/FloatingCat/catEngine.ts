import { CAT_GEOMETRY as G, type CatConfig, type CatMode, type CatState } from "./catConfig";
import { makeChain, stepChain } from "./secondaryMotion";
import { createCatRig, createNullRig } from "./catRig";

/**
 * All per-frame work lives here, outside React. Pointer events only write to a
 * plain object; one requestAnimationFrame loop reads it and writes transforms
 * straight to the DOM, so mouse movement never triggers a React render.
 */

export interface CatElements {
  /** Fixed-position wrapper. Receives translate + rotate. data-state / data-side live here. */
  root: HTMLElement;
  /** The <button>. Receives squash/stretch scale. */
  inner: HTMLElement;
  /** The WebGL canvas the 3D cat is drawn into. */
  canvas: HTMLCanvasElement;
}

/** Deterministic state machine. Anything not listed here is rejected. */
const ALLOWED: Record<CatState, CatState[]> = {
  hidden: ["entering"],
  entering: ["idle-left"],
  "idle-left": ["waiting-right"],
  "waiting-right": ["idle-left", "jumping-right"],
  "jumping-right": ["idle-right"],
  "idle-right": ["waiting-left"],
  "waiting-left": ["idle-right", "jumping-left"],
  "jumping-left": ["idle-left"],
};

interface Layout {
  mode: CatMode;
  size: number;
  scale: number;
  jumpHeight: number;
  sideSwitching: boolean;
  vw: number;
  vh: number;
  /** Horizontal travel (px) from home to the opposite side. */
  rightX: number;
}

interface Jump {
  dir: 1 | -1;
  phase: "anticipate" | "air";
  t0: number;
  t1: number;
  x0: number;
  x1: number;
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function createCatEngine(els: CatElements, getConfig: () => CatConfig): () => void {
  const { root, inner, canvas } = els;
  // The 3D renderer. If WebGL is unavailable we keep running with a no-op rig.
  const renderer = createCatRig(
    canvas,
    () => (window.matchMedia("(hover: none) and (pointer: coarse)").matches ? 1.5 : 2),
    () => window.matchMedia("(hover: none) and (pointer: coarse)").matches,
    getConfig().colors,
  );
  if (!renderer) {
    console.error("[FloatingCat] Renderer initialization failed; the cat will remain invisible");
  }
  const rig = renderer ?? createNullRig();

  const reducedMql = window.matchMedia("(prefers-reduced-motion: reduce)");
  const coarseMql = window.matchMedia("(hover: none) and (pointer: coarse)");
  let reduced = reducedMql.matches;

  // ---- mutable state (never React state) ----------------------------------
  let state: CatState = "hidden";
  let side: "left" | "right" = "left";
  const cursor = { x: 0, y: 0, active: false };
  const pos = { x: 0, y: 0, rot: 0, yaw: 0 }; // px, px (negative = up), deg, deg
  const spring = { sy: 1, v: 0 }; // squash & stretch (scaleY)
  let layout = computeLayout();
  let jump: Jump | null = null;
  let fall: { vy: number; bounces: number } | null = null;
  let cooldownUntil = 0;
  let waitStart = 0;
  let dilate = 1;

  // idle behaviour
  const pupilPos = [
    { x: 0, y: 0 },
    { x: 0, y: 0 },
  ];
  const centers = [
    { x: 0, y: 0 },
    { x: 0, y: 0 },
  ];
  let look: { x: number; y: number; until: number } | null = null;
  let nextLookAt = 0;
  let nextBlinkAt = 0;
  let blinkUntil = 0;
  let doubleBlinkPending = false;
  let nextTwitchAt = 0;
  let twitchUntil = 0;
  let twitchSide = 0;
  const surpriseUntil = 0;
  let hopStart = 0;
  let lastClickAt = 0;
  let happyUntil = 0;
  let waveUntil = 0;
  let entranceTimer = 0;
  let tiltUntil = 0;
  let tiltDir = 1;
  let headYaw = 0;
  let headPitch = 0;
  let headRoll = 0;
  let prevX = 0;
  let prevY = 0;
  let velX = 0;
  let velY = 0;
  const TAIL_REST = [-32, 18, 28, 34];
  const tailChain = makeChain(4, TAIL_REST);
  const scarfAChain = makeChain(3, [-5, 0, 0]);
  const scarfBChain = makeChain(3, [9, 0, 0]);

  // loop
  let rafId = 0;
  let last = 0;
  let started = false;
  const armedAt = performance.now() + 400; // ignore scroll restoration at load

  // ---- helpers -------------------------------------------------------------
  function mode(): CatMode {
    const cfg = getConfig();
    const w = window.innerWidth;
    if (w <= cfg.breakpoints.mobile || coarseMql.matches) return "mobile";
    if (w <= cfg.breakpoints.tablet) return "tablet";
    return "desktop";
  }

  function computeLayout(): Layout {
    const cfg = getConfig();
    const m = mode();
    const c = cfg[m];
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const target = vw - c.size - c.oppositeInset;
    const l: Layout = {
      mode: m,
      size: c.size,
      scale: c.size / 96,
      jumpHeight: c.jumpHeight,
      sideSwitching: c.sideSwitching,
      vw,
      vh,
      rightX: Math.max(0, (target - c.homeX) * c.travelFraction),
    };
    rig.resize(c.size, (c.size * G.rig.h) / G.rig.w);
    root.style.setProperty("--cat-size", `${c.size}px`);
    root.style.setProperty("--cat-left", `${c.homeX}px`);
    root.style.setProperty("--cat-bottom", `${c.homeY}px`);
    return l;
  }

  function go(next: CatState): boolean {
    if (!ALLOWED[state].includes(next)) return false;
    state = next;
    root.dataset.state = next;
    return true;
  }

  /** Hard reset used only when a jump becomes impossible (resize to mobile, reduced motion toggled). */
  function forceHome() {
    jump = null;
    side = "left";
    state = "idle-left";
    root.dataset.state = state;
    pos.x = 0;
    pos.y = 0;
    pos.rot = 0;
    pos.yaw = 0;
  }

  const flags = new Map<string, boolean>();
  function setFlag(name: string, on: boolean) {
    if (flags.get(name) === on) return;
    flags.set(name, on);
    rig.setFlag(name, on);
  }

  // ---- entrance ------------------------------------------------------------
  function startEntrance(now: number) {
    if (!go("entering")) return;
    layout = computeLayout();
    scheduleIdle(now);
    if (reduced) {
      go("idle-left"); // CSS fades it in; no fall
    } else {
      pos.y = -(layout.vh + layout.size + 60);
      fall = { vy: 0, bounces: 0 };
    }
    applyTransforms();
    startLoop();
  }

  function scheduleIdle(now: number) {
    const i = getConfig().idle;
    nextBlinkAt = now + rand(i.blinkMinMs, i.blinkMaxMs) * 0.6;
    nextTwitchAt = now + rand(i.earTwitchMinMs, i.earTwitchMaxMs);
    nextLookAt = now + rand(i.lookAroundMinMs, i.lookAroundMaxMs);
  }

  // ---- decisions (side switching) -----------------------------------------
  function startJump(dir: 1 | -1, now: number) {
    if (!go(dir === 1 ? "jumping-right" : "jumping-left")) return;
    jump = { dir, phase: "anticipate", t0: now, t1: 0, x0: pos.x, x1: 0 };
  }

  function decide(now: number, cfg: CatConfig) {
    const d = cfg.detection;
    const canSwitch = !reduced && layout.sideSwitching;
    const x = cursor.active ? cursor.x : null;
    const inRightStart = x !== null && x > layout.vw * d.rightThreshold;
    const inRightKeep = x !== null && x > layout.vw * d.leaveThreshold;
    const away = x !== null ? x < layout.vw * d.leaveThreshold : d.returnWhenCursorLeaves;

    switch (state) {
      case "idle-left":
        if (canSwitch && now >= cooldownUntil && inRightStart) {
          go("waiting-right");
          waitStart = now;
        }
        break;
      case "waiting-right":
        if (!canSwitch || !inRightKeep) go("idle-left"); // cancelled
        else if (now - waitStart >= d.delayMs) startJump(1, now);
        break;
      case "idle-right":
        if (!canSwitch) forceHome();
        else if (away && now >= cooldownUntil) {
          go("waiting-left");
          waitStart = now;
        }
        break;
      case "waiting-left":
        if (!canSwitch) forceHome();
        else if (!away) go("idle-right"); // cursor came back, stay
        else if (now - waitStart >= d.returnDelayMs) startJump(-1, now);
        break;
      default:
        break;
    }
  }

  // ---- motion --------------------------------------------------------------
  function stepSpring(dt: number, target: number) {
    const k = 220;
    const damping = 14;
    spring.v += (-k * (spring.sy - target) - damping * spring.v) * dt;
    spring.sy += spring.v * dt;
  }

  function stepMotion(now: number, dt: number, cfg: CatConfig) {
    let springTarget = 1;

    if (fall) {
      fall.vy += cfg.entrance.gravity * dt;
      pos.y += fall.vy * dt;
      springTarget = 1.08; // stretch while falling
      if (pos.y >= 0) {
        const impact = fall.vy;
        pos.y = 0;
        spring.sy = 1 - clamp(impact / 3500, 0.1, 0.3); // squash on landing
        spring.v = 0;
        const rebound = impact * cfg.entrance.restitution;
        if (fall.bounces >= cfg.entrance.maxBounces || rebound < 140) {
          fall = null;
          go("idle-left");
          cooldownUntil = now + 700;
          happyUntil = now + 1400;
        } else {
          fall.vy = -rebound;
          fall.bounces += 1;
        }
      }
    } else if (jump) {
      const j = jump;
      if (j.phase === "anticipate") {
        const t = clamp((now - j.t0) / cfg.jump.anticipationMs, 0, 1);
        springTarget = 0.76; // crouch
        pos.rot = Math.sin(now * 0.06) * 2.2 * t; // pre-launch wiggle
        pos.yaw = j.dir * 10 * t; // start turning toward the landing spot
        if (t >= 1) {
          j.phase = "air";
          j.t1 = now;
          j.x1 = j.dir === 1 ? layout.rightX : 0;
          spring.sy = 1.14; // launch stretch
          spring.v = 0;
        }
      } else {
        const t = clamp((now - j.t1) / cfg.jump.durationMs, 0, 1);
        pos.x = j.x0 + (j.x1 - j.x0) * t; // constant horizontal velocity
        pos.y = -layout.jumpHeight * 4 * t * (1 - t); // parabola
        pos.rot = j.dir * cfg.jump.rotationDeg * Math.sin(2 * Math.PI * t);
        pos.yaw = j.dir * (10 * (1 - t) + cfg.jump.yawDeg * Math.sin(Math.PI * t));
        springTarget = 1.06;
        if (t >= 1) {
          pos.x = j.x1;
          pos.y = 0;
          pos.rot = 0;
          pos.yaw = 0;
          spring.sy = 0.68; // landing squash, spring gives the bounce
          spring.v = 0;
          side = j.dir === 1 ? "right" : "left";
          jump = null;
          go(side === "right" ? "idle-right" : "idle-left");
          cooldownUntil = now + cfg.jump.cooldownMs;
          happyUntil = now + 1400;
        }
      }
    } else {
      // resting: follow the target so resizes stay correct
      pos.x = side === "right" ? layout.rightX : 0;
      pos.rot = 0;
      pos.yaw = 0;
      let hopY = 0;
      if (hopStart) {
        const t = (now - hopStart) / 380;
        if (t >= 1) {
          hopStart = 0;
          spring.sy = 0.88;
          spring.v = 0;
        } else {
          hopY = 16 * layout.scale * 4 * t * (1 - t);
        }
      }
      pos.y = -hopY;
    }

    stepSpring(dt, springTarget);
  }

  // ---- idle life -----------------------------------------------------------
  function stepIdle(now: number, cfg: CatConfig) {
    const i = cfg.idle;

    if (!reduced) {
      if (now >= nextBlinkAt) {
        blinkUntil = now + 120;
        if (doubleBlinkPending) {
          doubleBlinkPending = false;
          nextBlinkAt = now + rand(i.blinkMinMs, i.blinkMaxMs);
        } else if (Math.random() < i.doubleBlinkChance) {
          doubleBlinkPending = true;
          nextBlinkAt = now + 260;
        } else {
          nextBlinkAt = now + rand(i.blinkMinMs, i.blinkMaxMs);
        }
      }
      if (!jump && !fall && now >= nextTwitchAt) {
        twitchUntil = now + 380;
        twitchSide = Math.random() < 0.5 ? 0 : 1;
        nextTwitchAt = now + rand(i.earTwitchMinMs, i.earTwitchMaxMs);
      }
    }

    if (!cursor.active && !fall) {
      if (!look && now >= nextLookAt) {
        look = { x: rand(-1, 1), y: rand(-0.7, 0.7), until: now + rand(700, 1500) };
      } else if (look && now >= look.until) {
        look = null;
        nextLookAt = now + rand(i.lookAroundMinMs, i.lookAroundMaxMs);
      }
    } else {
      look = null;
    }
  }

  // ---- DOM writes ----------------------------------------------------------
  function applyTransforms() {
    root.style.transform = `translate3d(${pos.x.toFixed(2)}px, ${pos.y.toFixed(2)}px, 0) rotate(${pos.rot.toFixed(2)}deg)`;
    const sx = 1 + (1 - spring.sy) * 0.85; // roughly volume-preserving
    inner.style.transform = `scale(${sx.toFixed(3)}, ${spring.sy.toFixed(3)})`;
    rig.setYaw(pos.yaw);
  }

  function syncFlags(now: number) {
    const anticipating = jump?.phase === "anticipate";
    const airborne = jump?.phase === "air";
    const surprised = !!fall || now < surpriseUntil;
    setFlag("is-crouch", anticipating);
    setFlag("is-airborne", airborne);
    setFlag("is-surprised", surprised);
    setFlag("is-excited", !!jump || surprised);
    setFlag("is-waving", now < waveUntil);
    setFlag("jump-right", airborne && jump?.dir === 1);
    setFlag("jump-left", airborne && jump?.dir === -1);
    setFlag("is-happy", now < happyUntil && !surprised && !anticipating && !airborne);
    if (root.dataset.side !== side) root.dataset.side = side;
    const mood = surprised ? "surprised" : now < happyUntil ? "happy" : "";
    if (root.dataset.mood !== mood) root.dataset.mood = mood; // also handy as a styling / test hook
    root.toggleAttribute("data-waving", now < waveUntil);
    setFlag("look-right", state === "waiting-right");
    setFlag("look-left", state === "waiting-left");
    setFlag("is-blinking", now < blinkUntil && !surprised && now >= happyUntil);
    setFlag("twitch-l", now < twitchUntil && twitchSide === 0);
    setFlag("twitch-r", now < twitchUntil && twitchSide === 1);
  }

  function readEyeCenters() {
    rig.eyeCenters(centers);
  }

  function updatePupils(dt: number, now: number, cfg: CatConfig) {
    const e = cfg.eyes;
    const anticipating = jump?.phase === "anticipate";
    const surprised = !!fall || now < surpriseUntil;
    const dilateTarget = anticipating || surprised ? e.dilation : 1;
    dilate += (dilateTarget - dilate) * (1 - Math.exp(-12 * dt));

    const follow = 1 - Math.exp(-e.smoothness * dt);
    const a = (-pos.rot * Math.PI) / 180; // undo the cat's own tilt so aim stays true
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const aim = cursor.active ? cursor : null;

    rig.setDilate(dilate);

    for (let n = 0; n < 2; n++) {
      let ux = 0;
      let uy = 0;
      if (aim) {
        const dx = aim.x - centers[n].x;
        const dy = aim.y - centers[n].y;
        const rdx = dx * ca - dy * sa;
        const rdy = dx * sa + dy * ca;
        const reach = Math.min(1, Math.hypot(rdx, rdy) / e.fullReachDistance);
        const angle = Math.atan2(rdy, rdx); // the googly-eyes maths
        ux = Math.cos(angle) * reach;
        uy = Math.sin(angle) * reach;
      } else if (fall) {
        uy = 0.8; // watch the ground coming
      } else if (look) {
        ux = look.x;
        uy = look.y;
      }
      const p = pupilPos[n];
      p.x += (ux * e.movementRadius - p.x) * follow;
      p.y += (uy * e.movementRadius - p.y) * follow;
      rig.setEye(n, p.x, p.y);
    }
  }

  /** Subtle 3D head turn toward the cursor (never more than a few degrees). */
  function updateHead(dt: number, now: number, cfg: CatConfig) {
    const h = cfg.head;
    let ty = 0;
    let tp = 0;
    if (!reduced) {
      if (cursor.active) {
        const cx = (centers[0].x + centers[1].x) / 2;
        const cy = (centers[0].y + centers[1].y) / 2;
        ty = clamp((cursor.x - cx) / (layout.vw * 0.45), -1, 1) * h.maxYaw;
        tp = -clamp((cursor.y - cy) / (layout.vh * 0.45), -1, 1) * h.maxPitch;
      } else if (look) {
        ty = look.x * h.maxYaw * 0.5;
        tp = -look.y * h.maxPitch * 0.5;
      }
      ty += Math.sin(now / 1900) * 1.6; // tiny idle head drift
      tp += Math.sin(now / 2300 + 1) * 1;
    }
    let tr = 0;
    if (!reduced) {
      if (state === "waiting-right") tr = 6;
      else if (state === "waiting-left") tr = -6;
      if (now < tiltUntil) tr = tiltDir * 11; // playful tilt after a click
    }
    const f = 1 - Math.exp(-h.smoothness * dt);
    headYaw += (ty - headYaw) * f;
    headPitch += (tp - headPitch) * f;
    headRoll += (tr - headRoll) * f;
    rig.setHead(headYaw, headPitch, headRoll);
  }

  /** Tail + scarf follow-through, driven by the body's own velocity. */
  function stepSecondary(now: number, dt: number, cfg: CatConfig) {
    const sc = cfg.secondary;
    const vx = (pos.x - prevX) / dt;
    const vy = (pos.y - prevY) / dt;
    prevX = pos.x;
    prevY = pos.y;
    const sm = 1 - Math.exp(-14 * dt);
    velX += (vx - velX) * sm;
    velY += (vy - velY) * sm;

    const t = now / 1000;
    const calm = reduced;
    const excited = !!jump || !!fall || now < surpriseUntil;
    const period = cfg.idle.tailDurationSec * (excited ? 0.35 : 1);
    const sw = calm ? 0 : Math.sin((t * 2 * Math.PI) / period);

    const tailTargets = TAIL_REST.map((r, i) => {
      const drag = calm ? 0 : clamp(-velX * 0.006 * (1 + i * 0.5), -40, 40);
      return r + sw * sc.tailSwayDeg * (0.5 + 0.35 * i) + drag;
    });
    stepChain(tailChain, tailTargets, [70, 55, 42, 32], [9, 7.5, 6.5, 5.5], dt);

    const speed = Math.min(1, Math.hypot(velX, velY) / 700);
    // moving right → fabric trails left → positive (clockwise) rotation
    const wind = calm ? 0 : clamp(velX / sc.windSpeed, -1, 1) * sc.scarfWindDeg;
    const mk = (phase: number, rest: number[], gain: number) =>
      rest.map((r, i) => {
        const sway = calm ? 0 : Math.sin(t * 1.7 + phase + i * 0.5) * sc.scarfSwayDeg * (0.6 + 0.5 * i);
        const flutter = calm ? 0 : Math.sin(t * 38 + i * 1.7 + phase) * speed * 7 * (0.4 + 0.3 * i);
        return r + sway + wind * gain * [0.55, 0.35, 0.25][i] + flutter;
      });
    stepChain(scarfAChain, mk(0, [-5, 0, 0], 1), [90, 60, 40], [10, 7, 5.5], dt);
    stepChain(scarfBChain, mk(1.3, [9, 0, 0], 0.9), [85, 56, 38], [10, 7, 5.5], dt);

    rig.setTail(tailChain.a);
    rig.setScarf(scarfAChain.a, scarfBChain.a);
  }

  // ---- loop ----------------------------------------------------------------
  function frame(now: number) {
    rafId = requestAnimationFrame(frame);
    const dt = clamp((now - last) / 1000, 0.001, 0.05);
    last = now;
    const cfg = getConfig();

    readEyeCenters(); // reads first...
    stepMotion(now, dt, cfg);
    stepIdle(now, cfg);
    decide(now, cfg);
    applyTransforms(); // ...then writes
    syncFlags(now);
    updatePupils(dt, now, cfg);
    updateHead(dt, now, cfg);
    stepSecondary(now, dt, cfg);
    rig.render(now, dt);
  }

  function startLoop() {
    if (rafId || !started) return;
    last = performance.now();
    rafId = requestAnimationFrame(frame);
  }
  function stopLoop() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
  }

  // ---- events --------------------------------------------------------------
  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    cursor.x = e.clientX;
    cursor.y = e.clientY;
    cursor.active = true;
  };

  const onMouseOut = (e: MouseEvent) => {
    if (!e.relatedTarget) cursor.active = false; // left the window
  };

  /**
   * Click / tap / Enter / Space on the cat (it is a real <button>, so the browser
   * maps Enter and Space to "click" for us). Playful reaction only: a hop, a
   * blink, a head tilt and a happy face. No tooltip, no chat.
   */
  const onCatClick = () => {
    if (!started) return;
    const now = performance.now();
    if (now - lastClickAt < 700) return;
    lastClickAt = now;
    tiltDir = tiltDir === 1 ? -1 : 1;
    tiltUntil = now + 900;
    happyUntil = now + 1500;
    waveUntil = now + 1500;
    blinkUntil = now + 140;
    if (!reduced && !jump && !fall && !hopStart) hopStart = now;
  };

  const KEYS = new Set(["PageDown", "PageUp", "ArrowDown", "ArrowUp", "End", "Home", " ", "Spacebar"]);
  const onUserScroll = (e?: Event) => {
    if (started) return;
    if (e instanceof KeyboardEvent && !KEYS.has(e.key)) return;
    const now = performance.now();
    if (now < armedAt) return;
    started = true;
    detachEntryListeners();
    startEntrance(now);
  };

  const onResize = () => {
    layout = computeLayout();
    if (!layout.sideSwitching && side === "right" && !jump) forceHome();
  };

  const onReducedChange = () => {
    reduced = reducedMql.matches;
    if (reduced && (jump || side === "right")) {
      fall = null;
      forceHome();
    }
  };

  const onVisibility = () => {
    if (document.hidden) stopLoop();
    else startLoop();
  };

  const entryTargets: Array<[EventTarget, string, AddEventListenerOptions]> = [
    [window, "scroll", { passive: true, capture: true }],
    [window, "wheel", { passive: true }],
    [window, "touchmove", { passive: true }],
    [window, "keydown", { passive: true }],
  ];
  function detachEntryListeners() {
    entryTargets.forEach(([t, type, opt]) => t.removeEventListener(type, onUserScroll as EventListener, opt));
  }

  // ---- init ----------------------------------------------------------------
  root.dataset.state = "hidden";
  root.dataset.side = "left";
  pos.y = -(layout.vh + layout.size + 60);
  applyTransforms();
  rig.setTail(tailChain.a);
  rig.setScarf(scarfAChain.a, scarfBChain.a);
  const trigger = getConfig().entrance;
  if (trigger.trigger === "scroll") {
    entryTargets.forEach(([t, type, opt]) => t.addEventListener(type, onUserScroll as EventListener, opt));
  } else {
    entranceTimer = window.setTimeout(() => {
      if (started) return;
      started = true;
      startEntrance(performance.now());
    }, trigger.delayMs);
  }
  inner.addEventListener("click", onCatClick);
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("resize", onResize, { passive: true });
  document.addEventListener("mouseout", onMouseOut);
  document.addEventListener("visibilitychange", onVisibility);
  reducedMql.addEventListener("change", onReducedChange);

  return function destroy() {
    stopLoop();
    window.clearTimeout(entranceTimer);
    rig.destroy();
    started = false;
    detachEntryListeners();
    inner.removeEventListener("click", onCatClick);
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("resize", onResize);
    document.removeEventListener("mouseout", onMouseOut);
    document.removeEventListener("visibilitychange", onVisibility);
    reducedMql.removeEventListener("change", onReducedChange);
  };
}
