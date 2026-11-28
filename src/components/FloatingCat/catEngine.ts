import { CAT_GEOMETRY as G, type CatConfig, type CatMode, type CatState } from "./catConfig";

export interface CatElements {
  root: HTMLElement;
  inner: HTMLElement;
  eyes: [SVGEllipseElement, SVGEllipseElement];
  pupils: [SVGGElement, SVGGElement];
}

const ALLOWED: Record<CatState, CatState[]> = {
  hidden: ["entering"], entering: ["idle-left"],
  "idle-left": ["waiting-right"], "waiting-right": ["idle-left", "jumping-right"],
  "jumping-right": ["idle-right"], "idle-right": ["waiting-left"],
  "waiting-left": ["idle-right", "jumping-left"], "jumping-left": ["idle-left"],
};
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const randomBetween = (min: number, max: number) => min + Math.random() * (max - min);

export function createCatEngine(els: CatElements, getConfig: () => CatConfig): () => void {
  const { root, inner, eyes, pupils } = els;
  const reducedMql = window.matchMedia("(prefers-reduced-motion: reduce)");
  const coarseMql = window.matchMedia("(hover: none) and (pointer: coarse)");
  let reduced = reducedMql.matches;
  let state: CatState = "hidden";
  let side: "left" | "right" = "left";
  let started = false;
  let rafId = 0;
  let lastFrame = 0;
  let config = getConfig();
  let layout = getLayout();
  const cursor = { x: 0, y: 0, active: false };
  const pupil = [{ x: 0, y: 0 }, { x: 0, y: 0 }];
  const eyeCenter = [{ x: 0, y: 0 }, { x: 0, y: 0 }];
  const pos = { x: 0, y: 0, yOffset: 0, rotation: 0, scaleY: 1, velocityY: 0 };
  let fall: { velocity: number; bounces: number } | null = null;
  let jump: { direction: 1 | -1; phase: "anticipate" | "air"; startedAt: number; airAt: number; fromX: number; toX: number } | null = null;
  let waitStarted = 0;
  let cooldownUntil = 0;
  let nextBlinkAt = 0;
  let blinkUntil = 0;
  let nextTwitchAt = 0;
  let twitchUntil = 0;
  let twitchSide: "left" | "right" = "left";
  let tapLook: { x: number; y: number; until: number } | null = null;
  let surpriseUntil = 0;
  let petUntil = 0;
  let lastPetAt = 0;
  let hopStarted = 0;
  let lastTapAt = 0;
  const armedAt = performance.now() + 400;

  function getMode(): CatMode {
    const c = getConfig();
    if (window.innerWidth <= c.breakpoints.mobile || coarseMql.matches) return "mobile";
    return window.innerWidth <= c.breakpoints.tablet ? "tablet" : "desktop";
  }

  function getLayout() {
    const c = getConfig();
    const mode = getMode();
    const item = c[mode];
    const width = window.innerWidth;
    const height = window.innerHeight;
    const right = Math.max(0, (width - item.size - item.oppositeInset - item.homeX) * item.travelFraction);
    root.style.setProperty("--cat-size", item.size + "px");
    root.style.setProperty("--cat-left", item.homeX + "px");
    root.style.setProperty("--cat-bottom", item.homeY + "px");
    return { mode, size: item.size, scale: item.size / 96, height, width, jumpHeight: item.jumpHeight, sideSwitching: item.sideSwitching, rightX: right };
  }

  function transition(next: CatState) {
    if (!ALLOWED[state].includes(next)) return false;
    state = next;
    root.dataset.state = next;
    return true;
  }

  function home() {
    fall = null;
    jump = null;
    side = "left";
    state = "idle-left";
    root.dataset.state = state;
    pos.x = 0;
    pos.yOffset = 0;
    pos.rotation = 0;
    pos.scaleY = 1;
  }

  function setClass(name: string, enabled: boolean) {
    inner.classList.toggle(name, enabled);
  }

  function applyTransforms() {
    root.style.transform = "translate3d(" + pos.x.toFixed(2) + "px," + pos.yOffset.toFixed(2) + "px,0) rotate(" + pos.rotation.toFixed(2) + "deg)";
    const sx = 1 + (1 - pos.scaleY) * 0.85;
    inner.style.transform = "scale(" + sx.toFixed(3) + "," + pos.scaleY.toFixed(3) + ")";
  }

  function readEyes() {
    for (let i = 0; i < 2; i++) {
      const rect = eyes[i].getBoundingClientRect();
      eyeCenter[i].x = rect.left + rect.width / 2;
      eyeCenter[i].y = rect.top + rect.height / 2;
    }
  }

  function startLoop() {
    if (!started || rafId || document.hidden) return;
    lastFrame = performance.now();
    rafId = requestAnimationFrame(frame);
  }

  function stopLoop() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
  }

  function reveal(now: number) {
    if (started) return;
    started = true;
    transition("entering");
    layout = getLayout();
    nextBlinkAt = now + randomBetween(config.idle.blinkMinMs, config.idle.blinkMaxMs);
    nextTwitchAt = now + randomBetween(config.idle.earTwitchMinMs, config.idle.earTwitchMaxMs);
    if (reduced) {
      transition("idle-left");
    } else {
      pos.yOffset = -(layout.height + layout.size + 60);
      fall = { velocity: 0, bounces: 0 };
    }
    applyTransforms();
    detachEntryListeners();
    startLoop();
  }

  function startJump(direction: 1 | -1, now: number) {
    const next = direction === 1 ? "jumping-right" : "jumping-left";
    if (!transition(next)) return;
    jump = { direction, phase: "anticipate", startedAt: now, airAt: 0, fromX: pos.x, toX: direction === 1 ? layout.rightX : 0 };
  }

  function decide(now: number) {
    const d = config.detection;
    const canSwitch = !reduced && layout.sideSwitching;
    const x = cursor.active ? cursor.x : null;
    const onRight = x !== null && x > layout.width * d.rightThreshold;
    const stayingRight = x !== null && x > layout.width * d.leaveThreshold;
    const away = x !== null ? x < layout.width * d.leaveThreshold : d.returnWhenCursorLeaves;

    switch (state) {
      case "idle-left":
        if (canSwitch && now >= cooldownUntil && onRight) {
          transition("waiting-right");
          waitStarted = now;
        }
        break;
      case "waiting-right":
        if (!canSwitch || !stayingRight) transition("idle-left");
        else if (now - waitStarted >= d.delayMs) startJump(1, now);
        break;
      case "idle-right":
        if (!canSwitch) home();
        else if (away && now >= cooldownUntil) {
          transition("waiting-left");
          waitStarted = now;
        }
        break;
      case "waiting-left":
        if (!canSwitch) home();
        else if (!away) transition("idle-right");
        else if (now - waitStarted >= d.returnDelayMs) startJump(-1, now);
        break;
      default:
        break;
    }
  }

  function frame(now: number) {
    rafId = requestAnimationFrame(frame);
    const dt = clamp((now - lastFrame) / 1000, 0.001, 0.05);
    lastFrame = now;
    const nextConfig = getConfig();
    if (nextConfig !== config) {
      config = nextConfig;
      const old = layout;
      layout = getLayout();
      if (old.mode !== layout.mode || old.size !== layout.size || old.rightX !== layout.rightX || old.jumpHeight !== layout.jumpHeight || old.sideSwitching !== layout.sideSwitching) home();
    }

    if (fall) {
      fall.velocity += config.entrance.gravity * dt;
      pos.yOffset += fall.velocity * dt;
      pos.scaleY = 1.08;
      if (pos.yOffset >= 0) {
        const impact = fall.velocity;
        pos.yOffset = 0;
        pos.scaleY = 1 - clamp(impact / 3500, 0.1, 0.3);
        const rebound = impact * config.entrance.restitution;
        if (fall.bounces >= config.entrance.maxBounces || rebound < 140) {
          fall = null;
          transition("idle-left");
          cooldownUntil = now + 700;
        } else {
          fall.velocity = -rebound;
          fall.bounces++;
        }
      }
    } else if (jump) {
      if (jump.phase === "anticipate") {
        const t = clamp((now - jump.startedAt) / config.jump.anticipationMs, 0, 1);
        pos.scaleY = 0.76;
        pos.rotation = Math.sin(now * 0.06) * 2.2 * t;
        if (t >= 1) {
          jump.phase = "air";
          jump.airAt = now;
          jump.toX = jump.direction === 1 ? layout.rightX : 0;
          pos.scaleY = 1.14;
        }
      } else {
        const t = clamp((now - jump.airAt) / config.jump.durationMs, 0, 1);
        pos.x = jump.fromX + (jump.toX - jump.fromX) * t;
        pos.yOffset = -layout.jumpHeight * 4 * t * (1 - t);
        pos.rotation = jump.direction * config.jump.rotationDeg * Math.sin(2 * Math.PI * t);
        pos.scaleY = 1.06;
        if (t >= 1) {
          pos.x = jump.toX;
          pos.yOffset = 0;
          pos.rotation = 0;
          pos.scaleY = 0.68;
          side = jump.direction === 1 ? "right" : "left";
          jump = null;
          transition(side === "right" ? "idle-right" : "idle-left");
          cooldownUntil = now + config.jump.cooldownMs;
        }
      }
    } else {
      pos.x = side === "right" ? layout.rightX : 0;
      pos.rotation = 0;
      if (hopStarted) {
        const t = (now - hopStarted) / 380;
        if (t >= 1) {
          hopStarted = 0;
          pos.scaleY = 0.88;
        } else {
          pos.yOffset = -16 * layout.scale * 4 * t * (1 - t);
        }
      } else {
        pos.yOffset = 0;
        pos.scaleY += (1 - pos.scaleY) * (1 - Math.exp(-14 * dt));
      }
    }

    if (!reduced && now >= nextBlinkAt) {
      blinkUntil = now + 120;
      nextBlinkAt = now + randomBetween(config.idle.blinkMinMs, config.idle.blinkMaxMs);
    }
    if (!reduced && !jump && !fall && now >= nextTwitchAt) {
      twitchUntil = now + 380;
      twitchSide = Math.random() < 0.5 ? "left" : "right";
      nextTwitchAt = now + randomBetween(config.idle.earTwitchMinMs, config.idle.earTwitchMaxMs);
    }

    if (cursor.active || (tapLook && now < tapLook.until) || jump || fall) readEyes();
    const aim = cursor.active ? cursor : tapLook && now < tapLook.until ? tapLook : null;
    const dilationTarget = jump?.phase === "anticipate" || fall || now < surpriseUntil ? config.eyes.dilation : 1;
    const dilation = dilationTarget;
    const follow = 1 - Math.exp(-config.eyes.smoothness * dt);
    const angle = (-pos.rotation * Math.PI) / 180;
    const ca = Math.cos(angle);
    const sa = Math.sin(angle);
    const k = layout.size / G.viewBox.w;
    for (let i = 0; i < 2; i++) {
      const rx = Math.max(0, (G.eye.rx - G.stroke / 2 - G.pupil.rx * dilation) * config.eyes.movementRadius);
      const ry = Math.max(0, (G.eye.ry - G.stroke / 2 - G.pupil.ry * dilation) * config.eyes.movementRadius);
      let ux = 0;
      let uy = fall ? 0.8 : 0;
      if (aim) {
        const dx = aim.x - eyeCenter[i].x;
        const dy = aim.y - eyeCenter[i].y;
        const rdx = dx * ca - dy * sa;
        const rdy = dx * sa + dy * ca;
        const reach = Math.min(1, Math.hypot(rdx, rdy) / (config.eyes.fullReachDistance * Math.max(k, 0.5)));
        const theta = Math.atan2(rdy, rdx);
        ux = Math.cos(theta) * reach;
        uy = Math.sin(theta) * reach;
      }
      pupil[i].x += (ux * rx - pupil[i].x) * follow;
      pupil[i].y += (uy * ry - pupil[i].y) * follow;
      pupils[i].setAttribute("transform", "translate(" + (G.eyes[i].cx + pupil[i].x).toFixed(3) + " " + (G.eyes[i].cy + pupil[i].y).toFixed(3) + ") scale(" + dilation.toFixed(3) + ")");
    }

    inner.classList.toggle("is-crouch", jump?.phase === "anticipate");
    inner.classList.toggle("is-airborne", jump?.phase === "air");
    inner.classList.toggle("is-surprised", !!fall || now < surpriseUntil);\n    inner.classList.toggle("is-petted", now < petUntil);
    inner.classList.toggle("is-excited", !!jump || !!fall || now < surpriseUntil);
    inner.classList.toggle("is-blinking", now < blinkUntil && !reduced);
    inner.classList.toggle("twitch-l", now < twitchUntil && twitchSide === "left");
    inner.classList.toggle("twitch-r", now < twitchUntil && twitchSide === "right");
    inner.classList.toggle("look-right", state === "waiting-right");
    inner.classList.toggle("look-left", state === "waiting-left");
    applyTransforms();
    decide(now);
  }

  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    cursor.x = event.clientX;
    cursor.y = event.clientY;
    cursor.active = true;
  };
  const onMouseOut = (event: MouseEvent) => {
    if (!event.relatedTarget) cursor.active = false;
  };
  const onPet = () => {
    const now = performance.now();
    if (!started || now - lastPetAt < 500) return;
    lastPetAt = now;
    petUntil = now + 950;
    surpriseUntil = 0;
    tapLook = cursor.active ? { x: cursor.x, y: cursor.y, until: now + 900 } : { x: layout.width * (side === "left" ? 0.35 : 0.65), y: layout.height * 0.45, until: now + 900 };
    if (!reduced && !jump && !fall && !hopStarted) hopStarted = now;
  };
  const onPetKey = (event: KeyboardEvent) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    onPet();
  };
  const onTouch = (event: PointerEvent) => {
    if (event.pointerType !== "touch") return;
    const now = performance.now();
    if (!started && getMode() === "mobile" && now >= armedAt) reveal(now);
    if (!started || now - lastTapAt < 800) return;
    lastTapAt = now;
    tapLook = { x: event.clientX, y: event.clientY, until: now + 1200 };
    surpriseUntil = now + 700;
    if (!reduced && !jump && !fall && !hopStarted) hopStarted = now;
  };
  const keys = new Set(["PageDown", "PageUp", "ArrowDown", "ArrowUp", "End", "Home", " ", "Spacebar"]);
  const onEntry = (event?: Event) => {
    if (started || (event instanceof KeyboardEvent && !keys.has(event.key)) || performance.now() < armedAt) return;
    reveal(performance.now());
  };
  const entryTargets: Array<[EventTarget, string, AddEventListenerOptions]> = [
    [window, "scroll", { passive: true, capture: true }],
    [window, "wheel", { passive: true }],
    [window, "touchmove", { passive: true }],
    [window, "keydown", { passive: true }],
  ];
  function detachEntryListeners() {
    entryTargets.forEach(([target, type, options]) => target.removeEventListener(type, onEntry as EventListener, options));
  }
  const onResize = () => {
    const previous = layout;
    layout = getLayout();
    if (started && (previous.mode !== layout.mode || previous.size !== layout.size || previous.rightX !== layout.rightX || previous.jumpHeight !== layout.jumpHeight || previous.sideSwitching !== layout.sideSwitching)) home();
  };
  const onReducedMotion = () => {
    reduced = reducedMql.matches;
    if (reduced) {
      const wasMoving = !!fall || !!jump || side === "right";
      fall = null;
      jump = null;
      if (wasMoving && started) home();
      pos.yOffset = 0;
      pos.rotation = 0;
      pos.scaleY = 1;
      applyTransforms();
    }
  };
  const onVisibility = () => document.hidden ? stopLoop() : startLoop();

  root.dataset.state = "hidden";
  pos.yOffset = -(layout.height + layout.size + 60);
  applyTransforms();
  entryTargets.forEach(([target, type, options]) => target.addEventListener(type, onEntry as EventListener, options));
  root.addEventListener("click", onPet);\n  root.addEventListener("keydown", onPetKey);\n  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("pointerdown", onTouch, { passive: true });
  window.addEventListener("resize", onResize, { passive: true });
  document.addEventListener("mouseout", onMouseOut);
  document.addEventListener("visibilitychange", onVisibility);
  reducedMql.addEventListener("change", onReducedMotion);

  return () => {
    stopLoop();
    started = false;
    detachEntryListeners();
    root.removeEventListener("click", onPet);\n    root.removeEventListener("keydown", onPetKey);\n    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerdown", onTouch);
    window.removeEventListener("resize", onResize);
    document.removeEventListener("mouseout", onMouseOut);
    document.removeEventListener("visibilitychange", onVisibility);
    reducedMql.removeEventListener("change", onReducedMotion);
  };
}
