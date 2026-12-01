/**
 * catRig.ts — a tiny dependency-free WebGL renderer for the cat.
 *
 * It owns the 3D model (meshes, materials, lighting) and exposes a small
 * "rig" API. catEngine.ts decides *what* the cat does (state machine, physics,
 * cursor maths); the rig decides *how it looks*. Nothing here touches React.
 *
 * Look: soft half-lambert lighting, warm shadows, fuzzy fresnel rim light,
 * procedural fur grain, glossy eyes with fixed catch-lights, knit scarf.
 */

export interface CatRig {
  /** Set the CSS size of the canvas (px) and match the backing store to it. */
  resize(cssW: number, cssH: number): void;
  /** Whole-body turn about the vertical axis (deg). */
  setYaw(deg: number): void;
  /** Screen-space (client px) centre of each eye, for cursor maths. */
  eyeCenters(out: { x: number; y: number }[]): void;
  /** Gaze for one eye, each axis -1..1 (x right, y down). */
  setEye(i: number, x: number, y: number): void;
  setDilate(d: number): void;
  /** Head turn (deg). yaw>0 looks right, pitch>0 looks up, roll>0 tilts right. */
  setHead(yaw: number, pitch: number, roll: number): void;
  /** Tail segment angles (deg, CSS convention: + leans right). */
  setTail(a: number[]): void;
  /** Scarf-end segment angles (deg, CSS convention: + swings the bottom left). */
  setScarf(a: number[], b: number[]): void;
  setFlag(name: string, on: boolean): void;
  render(now: number, dt: number): void;
  destroy(): void;
}

export function createNullRig(): CatRig {
  const noop = () => {};
  return {
    resize: noop,
    setYaw: noop,
    eyeCenters: (out) => out.forEach((o) => ((o.x = 0), (o.y = 0))),
    setEye: noop,
    setDilate: noop,
    setHead: noop,
    setTail: noop,
    setScarf: noop,
    setFlag: noop,
    render: noop,
    destroy: noop,
  };
}

// ---------------------------------------------------------------- math ----
type V3 = [number, number, number];
type M4 = Float32Array;

const DEBUG = import.meta.env.DEV;

function webglErrorName(gl: WebGLRenderingContext, error: number): string {
  const names: Record<number, string> = {
    [gl.INVALID_ENUM]: "INVALID_ENUM",
    [gl.INVALID_VALUE]: "INVALID_VALUE",
    [gl.INVALID_OPERATION]: "INVALID_OPERATION",
    [gl.INVALID_FRAMEBUFFER_OPERATION]: "INVALID_FRAMEBUFFER_OPERATION",
    [gl.OUT_OF_MEMORY]: "OUT_OF_MEMORY",
    [gl.CONTEXT_LOST_WEBGL]: "CONTEXT_LOST_WEBGL",
  };
  return names[error] ?? `0x${error.toString(16)}`;
}

function readWebGLErrors(gl: WebGLRenderingContext): string[] {
  const errors: string[] = [];
  let error = gl.getError();
  while (error !== gl.NO_ERROR) {
    errors.push(webglErrorName(gl, error));
    error = gl.getError();
  }
  return errors;
}

const RAD = Math.PI / 180;
const ident = (): M4 => {
  const m = new Float32Array(16);
  m[0] = m[5] = m[10] = m[15] = 1;
  return m;
};
const mul = (a: M4, b: M4): M4 => {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++)
      o[c * 4 + r] =
        a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
};
const T = (x: number, y: number, z: number): M4 => {
  const m = ident();
  m[12] = x;
  m[13] = y;
  m[14] = z;
  return m;
};
const S = (x: number, y = x, z = x): M4 => {
  const m = ident();
  m[0] = x;
  m[5] = y;
  m[10] = z;
  return m;
};
const RX = (deg: number): M4 => {
  const c = Math.cos(deg * RAD);
  const s = Math.sin(deg * RAD);
  const m = ident();
  m[5] = c;
  m[6] = s;
  m[9] = -s;
  m[10] = c;
  return m;
};
const RY = (deg: number): M4 => {
  const c = Math.cos(deg * RAD);
  const s = Math.sin(deg * RAD);
  const m = ident();
  m[0] = c;
  m[2] = -s;
  m[8] = s;
  m[10] = c;
  return m;
};
const RZ = (deg: number): M4 => {
  const c = Math.cos(deg * RAD);
  const s = Math.sin(deg * RAD);
  const m = ident();
  m[0] = c;
  m[1] = s;
  m[4] = -s;
  m[5] = c;
  return m;
};
const chain = (...ms: M4[]): M4 => ms.reduce((a, b) => mul(a, b));

function perspective(fovY: number, aspect: number, near: number, far: number): M4 {
  const f = 1 / Math.tan(fovY / 2);
  const m = new Float32Array(16);
  m[0] = f / aspect;
  m[5] = f;
  m[10] = (far + near) / (near - far);
  m[11] = -1;
  m[14] = (2 * far * near) / (near - far);
  return m;
}

function lookAt(eye: V3, target: V3, up: V3): M4 {
  let zx = eye[0] - target[0];
  let zy = eye[1] - target[1];
  let zz = eye[2] - target[2];
  let l = Math.hypot(zx, zy, zz);
  zx /= l;
  zy /= l;
  zz /= l;
  let xx = up[1] * zz - up[2] * zy;
  let xy = up[2] * zx - up[0] * zz;
  let xz = up[0] * zy - up[1] * zx;
  l = Math.hypot(xx, xy, xz);
  xx /= l;
  xy /= l;
  xz /= l;
  const yx = zy * xz - zz * xy;
  const yy = zz * xx - zx * xz;
  const yz = zx * xy - zy * xx;
  const m = ident();
  m[0] = xx;
  m[4] = xy;
  m[8] = xz;
  m[1] = yx;
  m[5] = yy;
  m[9] = yz;
  m[2] = zx;
  m[6] = zy;
  m[10] = zz;
  m[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
  m[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
  m[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
  return m;
}

/** inverse-transpose of the upper 3x3, column-major, for normals. */
function normalMatrix(m: M4): Float32Array {
  const a = [
    [m[0], m[4], m[8]],
    [m[1], m[5], m[9]],
    [m[2], m[6], m[10]],
  ];
  const c = (i: number, j: number) => {
    const r = [0, 1, 2].filter((k) => k !== i);
    const q = [0, 1, 2].filter((k) => k !== j);
    const minor = a[r[0]][q[0]] * a[r[1]][q[1]] - a[r[0]][q[1]] * a[r[1]][q[0]];
    return ((i + j) % 2 ? -1 : 1) * minor;
  };
  const det = a[0][0] * c(0, 0) + a[0][1] * c(0, 1) + a[0][2] * c(0, 2) || 1;
  const o = new Float32Array(9);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[j * 3 + i] = c(i, j) / det;
  return o;
}

const approach = (cur: number, target: number, rate: number, dt: number) =>
  cur + (target - cur) * (1 - Math.exp(-rate * dt));

// ------------------------------------------------------------- meshes -----
interface Mesh {
  vbo: WebGLBuffer;
  ibo: WebGLBuffer;
  count: number;
}

type Fn = (u: number, v: number) => V3;

function buildMesh(gl: WebGLRenderingContext, nu: number, nv: number, fn: Fn): Mesh {
  const pos: V3[] = [];
  let cx = 0;
  let cy = 0;
  let cz = 0;
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const p = fn(i / nu, j / nv);
      pos.push(p);
      cx += p[0];
      cy += p[1];
      cz += p[2];
    }
  cx /= pos.length;
  cy /= pos.length;
  cz /= pos.length;
  const e = 1e-3;
  const normals: V3[] = [];
  let orient = 0;
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const u = i / nu;
      const v = j / nv;
      const a = fn(u + e, v);
      const b = fn(u - e, v);
      const c = fn(u, Math.min(1, v + e));
      const d = fn(u, Math.max(0, v - e));
      const pu: V3 = [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
      const pv: V3 = [c[0] - d[0], c[1] - d[1], c[2] - d[2]];
      let n: V3 = [pu[1] * pv[2] - pu[2] * pv[1], pu[2] * pv[0] - pu[0] * pv[2], pu[0] * pv[1] - pu[1] * pv[0]];
      let l = Math.hypot(n[0], n[1], n[2]);
      const p = pos[j * (nu + 1) + i];
      if (l < 1e-9) {
        n = [p[0] - cx, p[1] - cy, p[2] - cz];
        l = Math.hypot(n[0], n[1], n[2]) || 1;
      }
      n = [n[0] / l, n[1] / l, n[2] / l];
      orient += n[0] * (p[0] - cx) + n[1] * (p[1] - cy) + n[2] * (p[2] - cz);
      normals.push(n);
    }
  const flip = orient < 0 ? -1 : 1;
  const data = new Float32Array(pos.length * 8);
  pos.forEach((p, k) => {
    const i = k % (nu + 1);
    const j = Math.floor(k / (nu + 1));
    const n = normals[k];
    data.set([p[0], p[1], p[2], n[0] * flip, n[1] * flip, n[2] * flip, i / nu, j / nv], k * 8);
  });
  const idx: number[] = [];
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i;
      const b = a + 1;
      const c = a + (nu + 1);
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  if (pos.length === 0 || idx.length === 0) {
    throw new Error(`[FloatingCat] Empty mesh generated: vertices=${pos.length}, indices=${idx.length}`);
  }
  const vbo = gl.createBuffer();
  const ibo = gl.createBuffer();
  if (!vbo || !ibo) {
    throw new Error(`[FloatingCat] WebGL buffer creation failed: ${readWebGLErrors(gl).join(", ") || "unknown error"}`);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  if (DEBUG) {
    const vertexBytes = gl.getBufferParameter(gl.ARRAY_BUFFER, gl.BUFFER_SIZE);
    const indexBytes = gl.getBufferParameter(gl.ELEMENT_ARRAY_BUFFER, gl.BUFFER_SIZE);
    console.info("[FloatingCat] mesh generated", {
      vertices: pos.length,
      indices: idx.length,
      vertexBytes,
      indexBytes,
    });
  }

  return { vbo, ibo, count: idx.length };
}

const sphereFn: Fn = (u, v) => {
  const th = u * Math.PI * 2;
  const ph = v * Math.PI;
  return [Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th)];
};
const sgn = (x: number, e: number) => Math.sign(x) * Math.pow(Math.abs(x), e);
const supFn =
  (e: number): Fn =>
  (u, v) => {
    const th = u * Math.PI * 2;
    const ph = (v - 0.5) * Math.PI;
    return [sgn(Math.cos(ph), e) * sgn(Math.cos(th), e), sgn(Math.sin(ph), e), sgn(Math.cos(ph), e) * sgn(Math.sin(th), e)];
  };
/** ring in the XZ plane (axis = Y), for scarf wraps */
const torusFn =
  (R: number, r: number): Fn =>
  (u, v) => {
    const a = u * Math.PI * 2;
    const b = v * Math.PI * 2;
    return [(R + r * Math.cos(b)) * Math.cos(a), r * Math.sin(b), (R + r * Math.cos(b)) * Math.sin(a)];
  };
/** thin arc in the XY plane facing +Z, for brows / mouth / happy eyes */
const arcFn =
  (a0: number, a1: number, r: number): Fn =>
  (u, v) => {
    const a = (a0 + (a1 - a0) * u) * RAD;
    const b = v * Math.PI * 2;
    return [(1 + r * Math.cos(b)) * Math.cos(a), (1 + r * Math.cos(b)) * Math.sin(a), r * Math.sin(b)];
  };
/** rounded ear: wide, thin, domed tip. Base at y=0, tip at y=1. */
const earFn: Fn = (u, v) => {
  const th = u * Math.PI * 2;
  const s = Math.pow(Math.max(0, 1 - Math.pow(v, 1.75)), 0.55);
  return [0.5 * s * Math.cos(th), v, 0.24 * s * Math.sin(th)];
};

// ------------------------------------------------------------- shaders ----
const VS = `
attribute vec3 aPos; attribute vec3 aNor; attribute vec2 aUv;
uniform mat4 uModel; uniform mat4 uVP; uniform mat3 uNM;
varying vec3 vW; varying vec3 vN; varying vec3 vL; varying vec2 vUv;
void main(){
  vec4 w = uModel * vec4(aPos, 1.0);
  vW = w.xyz; vN = normalize(uNM * aNor); vL = aPos; vUv = aUv;
  gl_Position = uVP * w;
}`;

const FS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 vW; varying vec3 vN; varying vec3 vL; varying vec2 vUv;
uniform int uMode;      // 0 fur/soft  1 knit scarf  2 iris  3 flat  4 lid  5 shadow
uniform vec3 uColor; uniform vec3 uCam;
uniform float uRim; uniform float uFur; uniform float uSpec; uniform float uAlpha;
uniform float uCap; uniform float uPupil; uniform float uCut;
uniform vec4 uOcc;      // xyz = head centre, w = radius (0 = off)
uniform float uGround;  // 1 = darken near the floor
uniform vec3 uColorHi; uniform vec3 uColorLo; uniform vec2 uKnit;

float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vnoise(vec3 x){
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}

void main(){
  if (uMode == 5) {                       // soft contact shadow
    float r = length(vL.xz);
    float a = pow(clamp(1.0 - r, 0.0, 1.0), 1.25) * 0.55;
    gl_FragColor = vec4(vec3(0.0), a);
    return;
  }
  vec3 N = normalize(vN);
  vec3 V = normalize(uCam - vW);
  vec3 dir = normalize(vL);

  if (uMode == 3) { gl_FragColor = vec4(uColor, 1.0); return; }

  float edge = 1.0;
  if (uMode == 2) {                       // iris: a cap on the front of the eyeball
    float ang = acos(clamp(dir.z, -1.0, 1.0));
    if (ang > uCap) discard;
  }
  if (uMode == 4) {                       // eyelid shell: covers the eye above uCut
    if (dir.y < uCut) discard;
    edge = smoothstep(uCut, uCut + 0.07, dir.y);
  }

  // ---- lighting: soft wrapped key + fill + warm hemisphere + fuzzy rim
  vec3 key  = normalize(vec3(-0.45, 0.85, 0.75));
  vec3 fill = normalize(vec3(0.8, 0.15, 0.55));
  vec3 back = normalize(vec3(0.25, 0.35, -0.9));
  float d1 = dot(N, key) * 0.5 + 0.5; d1 *= d1;
  float d2 = max(dot(N, fill), 0.0);
  vec3 hemi = mix(vec3(0.40, 0.31, 0.35), vec3(0.74, 0.70, 0.74), N.y * 0.5 + 0.5);
  float fres = pow(1.0 - max(dot(N, V), 0.0), 2.2);
  float lum = 0.50 * (hemi.r + hemi.g + hemi.b) / 3.0 + 0.78 * d1 + 0.26 * d2;

  float ao = 1.0;
  if (uGround > 0.5) ao *= mix(0.55, 1.0, smoothstep(0.0, 0.42, vW.y));
  if (uOcc.w > 0.0) ao *= mix(0.60, 1.0, smoothstep(uOcc.w * 0.75, uOcc.w * 1.45, distance(vW, uOcc.xyz)));

  vec3 base = uColor;
  vec3 col;

  if (uMode == 1) {                       // knit scarf: crimson ramp + woven ribs
    float rib = 0.5 + 0.5 * sin(vUv.x * uKnit.x * 6.2831 + sin(vUv.y * uKnit.y * 6.2831) * 1.6);
    float l = clamp(lum * ao, 0.0, 1.2);
    col = mix(uColorLo, uColor, smoothstep(0.12, 0.60, l));
    col = mix(col, uColorHi, smoothstep(0.62, 1.05, l) * 0.9);
    col *= 0.80 + 0.20 * rib;
    col += uRim * fres * vec3(0.55, 0.12, 0.12) * (0.4 + 0.6 * (dot(N, back) * 0.5 + 0.5));
  } else if (uMode == 2) {                // iris + pupil
    float ang = acos(clamp(dir.z, -1.0, 1.0));
    float t = clamp((ang - uPupil) / max(uCap - uPupil, 0.001), 0.0, 1.0);
    vec3 iris = mix(vec3(0.50, 0.31, 0.21), vec3(0.17, 0.09, 0.07), t);
    iris += vec3(0.20, 0.11, 0.06) * smoothstep(-0.2, 0.9, -dir.y) * (1.0 - t * 0.6);
    iris = mix(iris, vec3(0.06, 0.03, 0.03), smoothstep(0.80, 1.0, t));
    col = (ang < uPupil) ? vec3(0.02, 0.01, 0.012) : iris;
    col *= 0.78 + 0.22 * lum;
    vec3 H = normalize(key + V);
    col += vec3(1.0) * pow(max(dot(N, H), 0.0), 70.0) * 0.55;
  } else {                                // fur / soft materials
    float fur = 0.5 * vnoise(vL * 26.0) + 0.5 * vnoise(vL * 64.0);
    base *= 1.0 + (fur - 0.5) * uFur;
    float l = clamp(lum * ao, 0.0, 1.25);
    vec3 shade = base * vec3(0.78, 0.66, 0.72);                 // warm, pinkish shadows
    col = mix(shade, base, smoothstep(0.18, 0.78, l)) * (0.55 + 0.55 * l);
    col += uRim * fres * vec3(1.0, 0.86, 0.88) * (0.35 + 0.65 * (dot(N, back) * 0.5 + 0.5));
    vec3 H = normalize(key + V);
    col += vec3(1.0) * pow(max(dot(N, H), 0.0), 40.0) * uSpec;
    if (uMode == 4) col = mix(vec3(0.16, 0.08, 0.08), col, edge);
  }
  gl_FragColor = vec4(clamp(col, 0.0, 1.0) * uAlpha, uAlpha);
}`;

// ------------------------------------------------------------- the rig ----
interface Mat {
  mode: number;
  color: V3;
  rim?: number;
  fur?: number;
  spec?: number;
  occ?: boolean;
  ground?: boolean;
  cap?: number;
  pupil?: number;
  cut?: number;
  knit?: [number, number];
}

const hex = (h: string, fallback: V3): V3 => {
  const m = /^#?([0-9a-f]{6})$/i.exec(h.trim());
  if (!m) return fallback;
  const n = parseInt(m[1], 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

export interface RigColors {
  fur: string;
  pink: string;
  scarf: string;
  scarfHighlight: string;
  scarfShadow: string;
}

export function createCatRig(
  canvas: HTMLCanvasElement,
  getDprCap: () => number,
  lite: () => boolean,
  colors: RigColors,
): CatRig | null {
  // palette comes from the config (see catConfig.colors)
  const FUR = hex(colors.fur, [0.985, 0.955, 0.945]);
  const PINK = hex(colors.pink, [0.96, 0.62, 0.69]);
  const SCARF = hex(colors.scarf, [0.6, 0.106, 0.106]);
  const SCARF_HI = hex(colors.scarfHighlight, [0.863, 0.149, 0.149]);
  const SCARF_LO = hex(colors.scarfShadow, [0.27, 0.039, 0.039]);
  const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: true,
    premultipliedAlpha: true,
    powerPreference: "low-power",
  });
  if (!gl) {
    console.error("[FloatingCat] WebGL context creation failed", {
      canvasWidth: canvas.width,
      canvasHeight: canvas.height,
      cssWidth: canvas.clientWidth,
      cssHeight: canvas.clientHeight,
    });
    return null;
  }
  if (gl.isContextLost()) {
    console.error("[FloatingCat] WebGL context is already lost during initialization");
    return null;
  }
  canvas.style.backgroundColor = "transparent";
  gl.clearColor(0, 0, 0, 0);
  if (DEBUG) {
    console.info("[FloatingCat] WebGL context created", {
      version: gl.getParameter(gl.VERSION),
      renderer: gl.getParameter(gl.RENDERER),
      drawingBuffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
      attributes: gl.getContextAttributes(),
    });
  }

  let contextLost = false;
  const onContextLost = (event: Event) => {
    event.preventDefault();
    contextLost = true;
    console.error("[FloatingCat] WebGL context lost during rendering");
  };
  const onContextRestored = () => {
    contextLost = false;
    console.warn("[FloatingCat] WebGL context restored; remount the cat to rebuild resources");
  };
  canvas.addEventListener("webglcontextlost", onContextLost, false);
  canvas.addEventListener("webglcontextrestored", onContextRestored, false);

  const compile = (type: number, src: string) => {
    const s = gl.createShader(type);
    if (!s) {
      console.error("[FloatingCat] WebGL shader creation failed", {
        type,
        errors: readWebGLErrors(gl),
      });
      return null;
    }
    gl.shaderSource(s, src);
    gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.error("[FloatingCat] WebGL shader compilation failed", {
        type,
        log: gl.getShaderInfoLog(s),
        errors: readWebGLErrors(gl),
      });
      gl.deleteShader(s);
      return null;
    }
    if (DEBUG) console.info("[FloatingCat] WebGL shader compiled", { type });
    return s;
  };
  const vs = compile(gl.VERTEX_SHADER, VS);
  const fs = compile(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  if (!prog) {
    console.error("[FloatingCat] WebGL program creation failed", {
      errors: readWebGLErrors(gl),
    });
    return null;
  }
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.bindAttribLocation(prog, 0, "aPos");
  gl.bindAttribLocation(prog, 1, "aNor");
  gl.bindAttribLocation(prog, 2, "aUv");
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.error("[FloatingCat] WebGL program linking failed", {
      log: gl.getProgramInfoLog(prog),
      errors: readWebGLErrors(gl),
    });
    gl.deleteProgram(prog);
    return null;
  }
  gl.useProgram(prog);
  if (DEBUG) console.info("[FloatingCat] WebGL program linked");

  const U = (n: string) => gl.getUniformLocation(prog, n);
  const u = {
    model: U("uModel"),
    vp: U("uVP"),
    nm: U("uNM"),
    mode: U("uMode"),
    color: U("uColor"),
    cam: U("uCam"),
    rim: U("uRim"),
    fur: U("uFur"),
    spec: U("uSpec"),
    alpha: U("uAlpha"),
    cap: U("uCap"),
    pupil: U("uPupil"),
    cut: U("uCut"),
    occ: U("uOcc"),
    ground: U("uGround"),
    hi: U("uColorHi"),
    lo: U("uColorLo"),
    knit: U("uKnit"),
  };

  // meshes
  const mSphere = buildMesh(gl, 40, 28, sphereFn);
  const mEar = buildMesh(gl, 28, 18, earFn);
  const mSup = buildMesh(gl, 24, 16, supFn(0.42));
  const mRoll = [torusFn(0.64, 0.2), torusFn(0.68, 0.2), torusFn(0.68, 0.19)].map((f) => buildMesh(gl, 72, 22, f));
  const mArcHappy = buildMesh(gl, 20, 8, arcFn(28, 152, 0.1));
  const mArcSmile = buildMesh(gl, 16, 8, arcFn(188, 352, 0.14));
  const mArcBrow = buildMesh(gl, 16, 8, arcFn(48, 132, 0.1));
  const meshes = [mSphere, mEar, mSup, ...mRoll, mArcHappy, mArcSmile, mArcBrow];

  // camera (fixed): slightly above, looking down at the cat
  const CAM: V3 = [0, 1.9, 6.9];
  const view = lookAt(CAM, [0, 1.5, 0], [0, 1, 0]);
  let vp = ident();
  gl.uniform3f(u.cam, CAM[0], CAM[1], CAM[2]);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);

  // ---- animated state
  const st = {
    yaw: 0,
    head: { yaw: 0, pitch: 0, roll: 0 },
    eye: [
      { x: 0, y: 0 },
      { x: 0, y: 0 },
    ],
    dilate: 1,
    tail: [-32, 18, 28, 34],
    a: [-5, 0, 0],
    b: [9, 0, 0],
    blink: 0,
    happy: 0,
    surprised: 0,
    crouch: 0,
    leap: 0,
    wave: 0,
    earBack: 0,
    twitchT: [-9, -9],
  };
  const flags = new Map<string, boolean>();
  let matHead: M4 = ident();
  let rectCache = { left: 0, top: 0, width: 1, height: 1 };
  let cssW = 100;
  let drawCalls = 0;
  let firstFrameLogged = false;

  function setMat(m: Mat) {
    gl!.uniform1i(u.mode, m.mode);
    gl!.uniform3f(u.color, m.color[0], m.color[1], m.color[2]);
    gl!.uniform1f(u.rim, m.rim ?? 0);
    gl!.uniform1f(u.fur, lite() ? 0 : m.fur ?? 0);
    gl!.uniform1f(u.spec, m.spec ?? 0);
    gl!.uniform1f(u.alpha, 1);
    gl!.uniform1f(u.cap, m.cap ?? 0);
    gl!.uniform1f(u.pupil, m.pupil ?? 0);
    gl!.uniform1f(u.cut, m.cut ?? -2);
    gl!.uniform1f(u.ground, m.ground ? 1 : 0);
    const hc = matHead;
    if (m.occ) gl!.uniform4f(u.occ, hc[12], hc[13] + 0.55, hc[14] + 0.1, 1.0);
    else gl!.uniform4f(u.occ, 0, 0, 0, 0);
    gl!.uniform3f(u.hi, SCARF_HI[0], SCARF_HI[1], SCARF_HI[2]);
    gl!.uniform3f(u.lo, SCARF_LO[0], SCARF_LO[1], SCARF_LO[2]);
    const k = m.knit ?? [48, 9];
    gl!.uniform2f(u.knit, k[0], k[1]);
  }

  function draw(mesh: Mesh, M: M4, m: Mat) {
    setMat(m);
    gl!.uniformMatrix4fv(u.model, false, M);
    gl!.uniformMatrix3fv(u.nm, false, normalMatrix(M));
    gl!.bindBuffer(gl!.ARRAY_BUFFER, mesh.vbo);
    gl!.bindBuffer(gl!.ELEMENT_ARRAY_BUFFER, mesh.ibo);
    gl!.enableVertexAttribArray(0);
    gl!.enableVertexAttribArray(1);
    gl!.enableVertexAttribArray(2);
    gl!.vertexAttribPointer(0, 3, gl!.FLOAT, false, 32, 0);
    gl!.vertexAttribPointer(1, 3, gl!.FLOAT, false, 32, 12);
    gl!.vertexAttribPointer(2, 2, gl!.FLOAT, false, 32, 24);
    gl!.drawElements(gl!.TRIANGLES, mesh.count, gl!.UNSIGNED_SHORT, 0);
    drawCalls += 1;
  }

  // materials
  const furM: Mat = { mode: 0, color: FUR, rim: 0.5, fur: 0.16, spec: 0.03, ground: true };
  const furBody: Mat = { ...furM, occ: true };
  const furHead: Mat = { mode: 0, color: FUR, rim: 0.55, fur: 0.16, spec: 0.04 };
  const pinkM: Mat = { mode: 0, color: PINK, rim: 0.25, fur: 0.05, spec: 0.1 };
  const scarfM: Mat = { mode: 1, color: SCARF, rim: 0.35, knit: [54, 10] };
  const scarfEnd: Mat = { mode: 1, color: SCARF, rim: 0.3, knit: [14, 5], occ: false };
  const sclera: Mat = { mode: 0, color: [0.95, 0.95, 0.97], rim: 0, fur: 0, spec: 0.5 };
  const inkM: Mat = { mode: 0, color: [0.17, 0.09, 0.1], rim: 0, fur: 0, spec: 0.2 };
  const whisk: Mat = { mode: 3, color: [0.62, 0.55, 0.58] };
  const white: Mat = { mode: 3, color: [1, 1, 1] };
  const red: Mat = { mode: 3, color: SCARF_HI };
  const muzzleZ = (x: number, y: number) =>
    0.82 + 0.2 * Math.sqrt(Math.max(0, 1 - (x / 0.3) ** 2 - ((y - 0.32) / 0.2) ** 2));

  function render(now: number, dt: number) {
    if (contextLost) return;
    if (canvas.width < 2 || canvas.height < 2 || gl.drawingBufferWidth < 2 || gl.drawingBufferHeight < 2) {
      if (!firstFrameLogged) {
        console.error("[FloatingCat] WebGL drawing buffer has invalid size", {
          canvas: [canvas.width, canvas.height],
          drawingBuffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
          css: [canvas.clientWidth, canvas.clientHeight],
        });
      }
      return;
    }
    const f = (n: string) => !!flags.get(n);
    st.blink = approach(st.blink, f("is-blinking") ? 1 : 0, 30, dt);
    st.happy = approach(st.happy, f("is-happy") ? 1 : 0, 14, dt);
    st.surprised = approach(st.surprised, f("is-surprised") ? 1 : 0, 12, dt);
    st.crouch = approach(st.crouch, f("is-crouch") ? 1 : 0, 10, dt);
    st.leap = approach(st.leap, f("jump-right") ? 1 : f("jump-left") ? -1 : 0, 11, dt);
    st.wave = approach(st.wave, f("is-waving") ? 1 : 0, 10, dt);
    st.earBack = approach(st.earBack, f("is-crouch") || f("is-airborne") ? 1 : 0, 12, dt);
    (["twitch-l", "twitch-r"] as const).forEach((n, i) => {
      if (f(n) && now - st.twitchT[i] > 600) st.twitchT[i] = now;
    });
    const tw = (i: number) => {
      const t = (now - st.twitchT[i]) / 380;
      return t >= 0 && t < 1 ? Math.sin(t * Math.PI) * 16 : 0;
    };

    // --- viewport + camera
    const dpr = canvas.width / Math.max(1, cssW);
    gl!.viewport(0, 0, canvas.width, canvas.height);
    gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);
    vp = mul(perspective(33 * RAD, canvas.width / canvas.height, 0.5, 30), view);
    gl!.uniformMatrix4fv(u.vp, false, vp);
    void dpr;

    const sec = now / 1000;
    const breathe = 1 + 0.018 * Math.sin(sec * 1.5);
    const root = chain(RY(st.yaw), S(1, breathe, 1));

    // --- ground shadow (no depth write)
    gl!.depthMask(false);
    draw(mSphere, chain(RY(st.yaw), T(0, 0.004, 0), S(1.3, 0.001, 1.0)), { mode: 5, color: [0, 0, 0] });
    gl!.depthMask(true);

    // --- head matrix (needed first for occlusion + eye maths)
    const crouchNod = st.crouch * 9;
    const bob = Math.sin(sec * 1.5 + 0.6) * 0.012;
    const H = chain(
      root,
      T(0, 1.3 + bob, 0.08),
      RY(st.head.yaw),
      RX(-st.head.pitch + crouchNod),
      RZ(-st.head.roll),
    );
    matHead = H;

    // ================= body =================
    draw(mSphere, chain(root, T(0, 0.8, -0.02), S(0.74, 0.8, 0.68)), furBody);
    for (const sx of [-1, 1]) {
      const shift = -st.leap * 0.16;
      draw(mSphere, chain(root, T(sx * (0.52 + shift * 0.4 * (sx * st.leap > 0 ? 1 : 0.4)), 0.4 + Math.abs(st.leap) * 0.08, -0.08), S(0.36, 0.36, 0.44)), furBody);
    }

    // front limbs (leap pose + wave)
    for (const sx of [-1, 1]) {
      let th = st.leap * 62;
      let waveAmt = 0;
      if (sx === 1) {
        waveAmt = st.wave;
        const wig = Math.sin(sec * 14) * 14 * st.wave;
        th = th * (1 - st.wave) + (132 + wig) * st.wave;
      }
      const L = chain(root, T(sx * 0.27, 0.72, 0.5), RZ(th));
      draw(mSphere, chain(L, T(0, -0.32, 0), S(0.18, 0.4, 0.19)), furBody);
      draw(mSphere, chain(L, T(0, -0.68, 0.09), S(0.23, 0.13, 0.27)), furBody);
      if (waveAmt > 0.02) {
        draw(mSphere, chain(L, T(0, -0.67, 0.34), S(0.1 * waveAmt, 0.085 * waveAmt, 0.03 * waveAmt)), pinkM);
        for (const bx of [-0.085, 0, 0.085]) {
          const by = bx === 0 ? -0.55 : -0.575;
          draw(mSphere, chain(L, T(bx, by, 0.3), S(0.034 * waveAmt)), pinkM);
        }
      }
    }

    // tail: nested segments, angles from the spring chain (CSS + = lean right → Rz -a)
    {
      let M = chain(root, T(-0.5, 0.4, -0.5));
      const rad = [0.19, 0.18, 0.17, 0.16];
      const hl = [0.2, 0.19, 0.18, 0.18];
      for (let i = 0; i < 4; i++) {
        M = mul(M, RZ(-st.tail[i]));
        draw(mSphere, chain(M, T(0, hl[i], 0), S(rad[i], hl[i] + 0.04, rad[i])), furBody);
        M = mul(M, T(0, hl[i] * 1.7, 0));
      }
    }

    // ================= scarf =================
    const rollY = [1.22, 1.02, 0.84];
    rollY.forEach((y, i) => {
      draw(mRoll[i], chain(root, T(0, y, 0.1), RX(7 - i * 2), S(1.12, 1, 0.96)), { ...scarfM, occ: i > 0 });
    });
    const ends: { x: number; z: number; ang: number[]; w: number; tilt: number }[] = [
      { x: -0.2, z: 0.9, ang: st.a, w: 0.19, tilt: 11 },
      { x: 0.24, z: 0.86, ang: st.b, w: 0.18, tilt: 14 },
    ];
    for (const e of ends) {
      let M = chain(root, T(e.x, 0.8, e.z), RX(e.tilt));
      const hh = 0.125;
      for (let j = 0; j < 3; j++) {
        M = mul(M, RZ(-e.ang[j]));
        draw(mSup, chain(M, T(0, -hh, 0), S(e.w, hh, 0.045)), scarfEnd);
        if (j === 2) {
          for (let k = -3; k <= 3; k++)
            draw(mSup, chain(M, T(k * 0.046, -2 * hh - 0.05, 0), S(0.014, 0.075, 0.014)), scarfEnd);
        }
        M = chain(M, T(0, -2 * hh + 0.035, 0), RX(7));
      }
    }

    // ================= head =================
    draw(mSphere, chain(H, T(0, 0.62, 0.02), S(0.98, 0.84, 0.88)), furHead);
    for (const sx of [-1, 1]) {
      draw(mSphere, chain(H, T(sx * 0.66, 0.42, 0.38), S(0.36, 0.3, 0.34)), furHead);
      draw(mSphere, chain(H, T(sx * 0.62, 0.38, 0.7), S(0.13, 0.085, 0.045)), { ...pinkM, color: [0.99, 0.82, 0.85], rim: 0, fur: 0.05, spec: 0 });
    }
    draw(mSphere, chain(H, T(0, 0.32, 0.82), S(0.3, 0.2, 0.2)), furHead);

    // ears: outer + pink inner (stacked, so they have thickness)
    for (const sx of [-1, 1]) {
      const twitch = tw(sx === -1 ? 0 : 1);
      const ang = sx * (11 + st.earBack * 20 + twitch);
      const E = chain(H, T(sx * 0.6, 0.93, -0.02), RZ(ang), RX(-4));
      draw(mEar, chain(E, S(1.0, 0.84, 0.8)), furHead);
      draw(mEar, chain(E, T(0, 0.03, 0.08), S(0.68, 0.62, 0.5)), pinkM);
    }

    // eyes
    const gaze = (i: number) => st.eye[i];
    for (let i = 0; i < 2; i++) {
      const sx = i === 0 ? -1 : 1;
      const c: V3 = [sx * 0.43, 0.6, 0.7];
      const Eye = chain(H, T(c[0], c[1], c[2]));
      const g = gaze(i);
      const Eg = chain(Eye, RY(g.x * 22), RX(g.y * 18));
      draw(mSphere, chain(Eye, S(0.28, 0.31, 0.28)), sclera);
      const capAng = 0.94 + (st.dilate - 1) * 0.5;
      draw(mSphere, chain(Eg, S(0.284, 0.314, 0.284)), {
        mode: 2,
        color: [0, 0, 0],
        cap: capAng,
        pupil: 0.42 * st.dilate,
        spec: 0,
      });
      // fixed catch-lights
      const hl = (dx: number, dy: number, dz: number, r: number) => {
        const l = Math.hypot(dx, dy, dz);
        const p: V3 = [c[0] + (dx / l) * 0.29, c[1] + (dy / l) * 0.32, c[2] + (dz / l) * 0.29];
        draw(mSphere, chain(H, T(p[0], p[1], p[2]), S(r, r, r * 0.6)), white);
      };
      hl(-0.36, 0.42, 0.83, 0.058);
      hl(0.38, -0.4, 0.83, 0.026);
      // eyelid (blink / happy)
      const closed = Math.max(st.blink, st.happy);
      const cut = 1.1 - 2.2 * closed;
      if (cut < 1.0)
        draw(mSphere, chain(Eye, S(0.298, 0.328, 0.298)), { mode: 4, color: FUR, rim: 0.3, fur: 0.1, cut });
      // happy ^ eyes
      if (st.happy > 0.05)
        draw(mArcHappy, chain(H, T(c[0], c[1] - 0.07, c[2] + 0.255), S(0.2 * st.happy)), inkM);
      // upper lash line
      if (st.happy < 0.5)
        draw(mArcHappy, chain(H, T(c[0], c[1] - 0.05, c[2] + 0.2), S(0.3, 0.33, 0.3)), { ...inkM, color: [0.2, 0.1, 0.1] });
      // soft brow
      draw(mArcBrow, chain(H, T(c[0], 0.96, 0.74), RZ(sx * -7), S(0.17)), { ...pinkM, color: [0.78, 0.6, 0.57], rim: 0, spec: 0 });
    }

    // nose, mouth, whiskers
    draw(mSphere, chain(H, T(0, 0.425, 0.985), S(0.085, 0.062, 0.06)), pinkM);
    const mz = muzzleZ(0, 0.27) + 0.014;
    const smile = 1 - Math.max(st.happy, st.surprised);
    if (smile > 0.05) {
      draw(mArcSmile, chain(H, T(-0.072, 0.27, mz), S(0.072)), inkM);
      draw(mArcSmile, chain(H, T(0.072, 0.27, mz), S(0.072)), inkM);
      draw(mSup, chain(H, T(0, 0.325, muzzleZ(0, 0.325) + 0.012), S(0.008, 0.05, 0.008)), inkM);
    }
    if (st.happy > 0.05) {
      draw(mSphere, chain(H, T(0, 0.255, muzzleZ(0, 0.255) - 0.01), S(0.105 * st.happy, 0.072 * st.happy, 0.04)), { mode: 0, color: [0.62, 0.2, 0.28], rim: 0, spec: 0.2 });
      draw(mSphere, chain(H, T(0, 0.228, muzzleZ(0, 0.255) + 0.004), S(0.055 * st.happy, 0.032 * st.happy, 0.03)), { mode: 0, color: [1, 0.55, 0.63], rim: 0, spec: 0.2 });
    }
    if (st.surprised > 0.05)
      draw(mSphere, chain(H, T(0, 0.262, muzzleZ(0, 0.262) + 0.0), S(0.04 * st.surprised, 0.052 * st.surprised, 0.03)), { mode: 0, color: [0.3, 0.1, 0.13], rim: 0, spec: 0.2 });

    for (const sx of [-1, 1])
      [-1, 0, 1].forEach((k) => {
        const len = 0.46;
        const a = k * 10;
        const start: V3 = [sx * 0.33, 0.33 + k * 0.045, 0.9];
        const th = sx === 1 ? a : 180 - a;
        const mid: V3 = [start[0] + sx * (len / 2) * Math.cos(a * RAD), start[1] + (len / 2) * Math.sin(a * RAD), start[2] + 0.04];
        draw(mSphere, chain(H, T(mid[0], mid[1], mid[2]), RZ(th), S(len / 2, 0.008, 0.008)), whisk);
      });

    // surprise "!" marks
    if (st.surprised > 0.05) {
      const s = st.surprised;
      [
        { x: 0.95, y: 1.55, a: -16, k: 1 },
        { x: 1.15, y: 1.38, a: -34, k: 0.72 },
      ].forEach((m) => {
        const Mk = chain(H, T(m.x, m.y, 0.3), RZ(m.a), S(m.k * s));
        draw(mSup, chain(Mk, T(0, 0.04, 0), S(0.026, 0.1, 0.026)), red);
        draw(mSphere, chain(Mk, T(0, -0.115, 0), S(0.034)), red);
      });
    }

    if (!firstFrameLogged) {
      firstFrameLogged = true;
      const errors = readWebGLErrors(gl);
      console.info("[FloatingCat] first WebGL frame rendered", {
        canvas: [canvas.width, canvas.height],
        drawingBuffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
        viewport: gl.getParameter(gl.VIEWPORT),
        drawCalls,
        errors,
      });
    }
  }

  // ---- public API
  const resize = (w: number, h: number) => {
    cssW = w;
    const dpr = Math.min(window.devicePixelRatio || 1, getDprCap());
    canvas.width = Math.max(2, Math.round(w * dpr));
    canvas.height = Math.max(2, Math.round(h * dpr));
    if (DEBUG) {
      console.info("[FloatingCat] canvas resized", {
        css: [w, h],
        drawingBuffer: [canvas.width, canvas.height],
        dpr,
      });
    }
  };

  return {
    resize,
    setYaw: (d) => (st.yaw = d),
    eyeCenters(out) {
      const r = canvas.getBoundingClientRect();
      rectCache = { left: r.left, top: r.top, width: r.width || 1, height: r.height || 1 };
      for (let i = 0; i < 2; i++) {
        const sx = i === 0 ? -1 : 1;
        const p = [sx * 0.43, 0.6, 0.7, 1];
        const m = matHead;
        const wx = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12];
        const wy = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13];
        const wz = m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14];
        const cx = vp[0] * wx + vp[4] * wy + vp[8] * wz + vp[12];
        const cy = vp[1] * wx + vp[5] * wy + vp[9] * wz + vp[13];
        const cw = vp[3] * wx + vp[7] * wy + vp[11] * wz + vp[15] || 1;
        out[i].x = rectCache.left + (cx / cw * 0.5 + 0.5) * rectCache.width;
        out[i].y = rectCache.top + (1 - (cy / cw * 0.5 + 0.5)) * rectCache.height;
      }
    },
    setEye(i, x, y) {
      st.eye[i].x = x;
      st.eye[i].y = y;
    },
    setDilate: (d) => (st.dilate = d),
    setHead(yaw, pitch, roll) {
      st.head.yaw = yaw;
      st.head.pitch = pitch;
      st.head.roll = roll;
    },
    setTail: (a) => (st.tail = a.slice()),
    setScarf(a, b) {
      st.a = a.slice();
      st.b = b.slice();
    },
    setFlag: (n, on) => void flags.set(n, on),
    render,
    destroy() {
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
      meshes.forEach((mesh) => {
        gl.deleteBuffer(mesh.vbo);
        gl.deleteBuffer(mesh.ibo);
      });
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    },
  };
}
