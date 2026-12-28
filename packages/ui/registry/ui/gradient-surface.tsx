'use client'

import * as React from 'react'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

/** The ramp holds at most this many colors. */
const MAX = 5
/** A soft field gains little from more pixels, and a 3x phone would pay for nine. */
const MAX_DPR = 1.5
/** The canvas fallback works the field out on a grid this many device pixels wide, then smooths it up. */
const SCALE = 8

const gradientShapes = ['linear', 'radial', 'mesh', 'ribbon'] as const
const gradientSurfaces = [
  'clean',
  'grain',
  'halftone',
  'dither',
  'pixel',
  'ribbed',
  'smoke',
  'silk',
  'metal',
  'thread',
] as const

export type GradientSurfaceShape = (typeof gradientShapes)[number]
export type GradientSurfaceFinish = (typeof gradientSurfaces)[number]

const VERTEX = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'

// ramp(), point() and field() match rampColor() and gradientField() below, so the canvas
// fallback paints the same shapes. Shapes and surfaces are numbered in the order of the lists above.
const FRAGMENT = `
#extension GL_OES_standard_derivatives : enable
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 u_res;
uniform float u_px;
uniform float u_time;
uniform vec3 u_colors[${MAX}];
uniform int u_count;
uniform int u_shape;
uniform int u_surface;
uniform float u_texture;
uniform float u_scale;
uniform float u_angle;
uniform float u_seed;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
}
float fbm(vec2 p) {
  float s = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    s += a * noise(p);
    p = p * 2.03 + 17.1;
    a *= 0.5;
  }
  return s / 0.9375;
}
// Ordered dither thresholds, 0 to 1, in an 8 by 8 Bayer pattern.
float bayer2(vec2 a) { a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
float bayer8(vec2 a) { return bayer4(0.5 * a) * 0.25 + bayer2(a); }

vec3 ramp(float t) {
  float x = clamp(t, 0.0, 1.0) * float(u_count - 1);
  vec3 c = u_colors[0];
  for (int i = 1; i < ${MAX}; i++) {
    if (i >= u_count) break;
    c = mix(c, u_colors[i], clamp(x - float(i - 1), 0.0, 1.0));
  }
  return c;
}
vec2 meshUv(vec2 uv) {
  return uv + 0.06 * vec2(sin(uv.y * 4.0 + u_time * 0.3), cos(uv.x * 3.0 - u_time * 0.25));
}
float meshWeight(vec2 uv, int i) {
  float f = float(i);
  float t = u_time;
  vec2 point = 0.5 + 0.38 * vec2(sin(t * (0.21 + 0.07 * f) + f * 2.1 + u_seed), cos(t * (0.17 + 0.05 * f) + f * 1.3 + u_seed));
  vec2 d = (uv - point) * vec2(u_res.x / u_res.y, 1.0);
  return exp(-dot(d, d) * 6.0);
}
// The mesh blends its point colors directly: going through the ramp would ring each point with
// every color between.
vec3 meshColor(vec2 uv) {
  uv = meshUv(uv);
  vec3 c = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < ${MAX}; i++) {
    if (i >= u_count) break;
    float w = meshWeight(uv, i);
    c += u_colors[i] * w;
    total += w;
  }
  return c / max(total, 1e-6);
}
// A position on the ramp, and how much of the shape covers this spot (only the ribbon leaves gaps).
vec2 field(vec2 uv) {
  float a = u_res.x / u_res.y;
  float t = u_time;
  if (u_shape == 0) {
    vec2 dir = vec2(sin(u_angle), -cos(u_angle));
    vec2 p = (uv - 0.5) * vec2(a, 1.0);
    float s = dot(p, dir) + 0.04 * sin(dot(p, vec2(-dir.y, dir.x)) * 3.0 + t * 0.4 + u_seed);
    return vec2(s / (abs(a * dir.x) + abs(dir.y)) + 0.5, 1.0);
  }
  if (u_shape == 1) {
    vec2 d = (uv - 0.5 - 0.06 * vec2(sin(t * 0.3 + u_seed), sin(t * 0.23 + u_seed * 1.3))) * vec2(a, 1.0);
    float r = length(d) / (0.5 * length(vec2(a, 1.0)));
    return vec2(r * (1.0 + 0.05 * sin(atan(d.y, d.x) * 3.0 + t * 0.5 + u_seed)), 1.0);
  }
  if (u_shape == 2) {
    uv = meshUv(uv);
    float s = 0.0;
    float total = 0.0;
    for (int i = 0; i < ${MAX}; i++) {
      if (i >= u_count) break;
      float w = meshWeight(uv, i);
      s += w * float(i);
      total += w;
    }
    return vec2(s / max(total, 1e-6) / float(u_count - 1), 1.0);
  }
  float x = uv.x * a;
  float c = 0.5 + 0.17 * sin(x * 2.2 + t * 0.35 + u_seed) + 0.07 * sin(x * 5.3 - t * 0.5 + u_seed * 2.0);
  float s = (uv.y - c) / (0.17 + 0.05 * sin(x * 1.7 + t * 0.2));
  return vec2(clamp(0.5 + 0.5 * s, 0.0, 1.0), 1.0 - smoothstep(0.6, 1.0, abs(s)));
}
vec3 tone(vec2 f) { return mix(u_colors[0] * 0.3, ramp(f.x), f.y); }
vec3 paint(vec2 uv) { return u_shape == 2 ? meshColor(uv) : tone(field(uv)); }
// Drapes: long diagonal folds, bent by slow noise so none repeats, with a smaller fold riding on them.
float folds(vec2 q, float t) {
  q += vec2(noise(q * 0.6 + t * 0.2), noise(q * 0.6 + 5.3 - t * 0.2)) * 1.5;
  float d = q.x * 0.8 + q.y * 0.6;
  float o = q.y * 0.8 - q.x * 0.6;
  return sin(d * 3.0 + 1.2 * sin(o * 1.1 + t)) * (0.7 + 0.3 * sin(o * 1.7 - t * 0.7)) + 0.35 * sin(d * 6.1 + o * 1.4 + 1.0);
}
// The molten surface: the shape's field, warped, with slow swells on top.
float melt(vec2 uv, vec2 q, vec2 w) {
  vec2 f = field(uv + (w - 0.5) * 0.4);
  q = q * 0.9 + 2.0 * w;
  // Smoothstep rounds the tip of the radial cone, which would pinch the reflection to a point.
  return smoothstep(0.0, 1.0, f.x * f.y) * 1.4 + noise(q) * 1.2 + noise(q * 2.1 + 7.3) * 0.5;
}

void main() {
  vec2 frag = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y);
  vec2 uv = frag / u_res;
  vec2 css = u_res / u_px;
  vec2 p = frag / u_px;
  float k = u_texture;
  float e = sqrt(k);
  float sc = u_scale;
  vec3 c;
  if (u_surface == 0) {
    c = paint(uv);
  } else if (u_surface == 1) {
    c = paint(uv) + (hash(frag + u_seed * 61.0) - 0.5) * k * 0.24;
  } else if (u_surface == 2) {
    float s = 10.0 * sc;
    mat2 r = mat2(0.7071, -0.7071, 0.7071, 0.7071);
    vec2 q = r * p / s;
    vec2 center = (floor(q) + 0.5) * s * r / css;
    vec2 f = field(center);
    float rad = 0.64 * sqrt(0.08 + 0.92 * f.x * f.y);
    float aa = 1.0 / (s * u_px);
    float ink = 1.0 - smoothstep(rad - aa, rad + aa, length(fract(q) - 0.5));
    c = mix(paint(uv) * (1.0 - 0.85 * k), paint(center), ink);
  } else if (u_surface == 3) {
    float d = max(1.0, floor((1.0 + 2.0 * k) * sc * u_px + 0.5));
    vec2 cell = floor(frag / d);
    float b = bayer8(cell);
    vec2 at = (cell + 0.5) * d / u_res;
    vec2 f = field(at);
    float steps = float(u_count - 1) * floor(mix(4.0, 1.0, k) + 0.5);
    // The mesh has no single ramp, so it dithers each channel between a few levels instead.
    float levels = floor(mix(8.0, 2.0, k) + 0.5);
    c = u_shape == 2
      ? floor(meshColor(at) * levels + b) / levels
      : mix(u_colors[0] * 0.3, ramp(floor(f.x * steps + b) / steps), clamp(floor(f.y + b), 0.0, 1.0));
  } else if (u_surface == 4) {
    float s = mix(4.0, 36.0, k) * sc;
    vec2 q = p / s;
    c = paint((floor(q) + 0.5) * s / css);
    vec2 g = abs(fract(q) - 0.5) * 2.0;
    c *= 1.0 - 0.08 * smoothstep(0.8, 1.0, max(g.x, g.y));
  } else if (u_surface == 5) {
    float w = 26.0 * sc;
    float f = fract(p.x / w) * 2.0 - 1.0;
    c = paint(vec2(p.x + f * w * 1.6 * e, p.y) / css);
    c *= (1.0 - 0.28 * e * (0.5 + 0.5 * f)) * (1.0 - 0.25 * e * smoothstep(0.88, 1.0, abs(f)));
    c = mix(c, vec3(1.0), exp(-pow((f + 0.5) * 6.0, 2.0)) * 0.35 * e);
  } else if (u_surface == 6) {
    vec2 q = p / (240.0 * sc) + u_seed * 3.1;
    float t = u_time * 0.06;
    vec2 w1 = vec2(fbm(q + vec2(0.0, t)), fbm(q + vec2(5.2, 1.3) - t));
    vec2 w2 = vec2(fbm(q + 3.0 * w1 + vec2(1.7, 9.2) + t * 1.3), fbm(q + 3.0 * w1 + vec2(8.3, 2.8)));
    float billow = smoothstep(0.2, 0.85, fbm(q + 3.0 * w2));
    vec3 base = paint(uv + (w2 - 0.5) * 0.5 * e);
    c = mix(base, base * (0.35 + 0.95 * billow) + 0.12 * billow * billow, e);
  } else if (u_surface == 7) {
    vec2 q = p / (100.0 * sc) + u_seed;
    float t = u_time * 0.15;
    float h = folds(q, t);
    vec2 g = vec2(folds(q + vec2(0.01, 0.0), t) - h, folds(q + vec2(0.0, 0.01), t) - h) / 0.01;
    vec3 n = normalize(vec3(-g * 0.22, 1.0));
    vec3 l = normalize(vec3(-0.5, -0.7, 0.6));
    float spec = pow(max(dot(reflect(-l, n), vec3(0.0, 0.0, 1.0)), 0.0), 6.0);
    c = paint(uv + n.xy * 0.02 * e) * mix(1.0, 0.5 + 0.6 * max(dot(n, l), 0.0) / l.z, e);
    c = mix(c, vec3(1.0), spec * 0.4 * e);
  } else if (u_surface == 8) {
    // A chrome reflection: the slope of the surface picks a spot in a sky over a dark horizon.
    float s = 220.0 * sc;
    vec2 q = p / s + u_seed;
    float t = u_time * 0.05;
    vec2 w = vec2(fbm(q + t), fbm(q + vec2(4.1, 2.7) - t));
    vec2 o = 2.0 / css;
    float h = melt(uv, q, w);
    vec2 g = vec2(melt(uv + vec2(o.x, 0.0), q + vec2(2.0 / s, 0.0), w) - h, melt(uv + vec2(0.0, o.y), q + vec2(0.0, 2.0 / s), w) - h) * s * 0.5;
    vec3 n = normalize(vec3(-g * 1.5, 1.0));
    vec3 r = reflect(vec3(0.0, 0.0, -1.0), n);
    // Each band: bright sky fading down to a hard horizon, then dark ground, then the next sky.
    float y = h * 0.6 - r.y * 1.1 + r.x * 0.4;
    float x = fract(y);
    float aa = fwidth(y) * 1.5;
    float horizon = smoothstep(0.5 - aa, 0.5 + aa, x) * (1.0 - smoothstep(1.0 - aa, 1.0, x));
    float env = mix(mix(1.0, 0.5, x * 2.0), mix(0.04, 0.35, x * 2.0 - 1.0), horizon);
    vec3 base = paint(uv + (w - 0.5) * 0.2);
    vec3 metal = mix(base * 0.15, mix(base, vec3(1.0), 0.7), env) + 0.45 * exp(-pow(x * 30.0, 2.0));
    c = mix(base, metal, e);
  } else {
    vec2 f = field(uv);
    // About one thread every 9 CSS pixels along the ramp; the ribbon packs its ramp into the band.
    float v = f.x * f.y * length(css) / (9.0 * sc) * (u_shape == 3 ? 0.3 : 1.0);
    float strand = mix(sin(fract(v) * 3.14159), 0.64, clamp(fwidth(v) * 1.5, 0.0, 1.0));
    c = paint(uv) * mix(1.0, 0.35 + 0.95 * strand, e);
  }
  gl_FragColor = vec4(c, 1.0);
}`

interface Frame {
  /** Size in device pixels, and device pixels per CSS pixel. */
  w: number
  h: number
  px: number
  time: number
  /** Flat 0 to 1 RGB triples. */
  rgb: number[]
  shape: GradientSurfaceShape
  surface: GradientSurfaceFinish
  texture: number
  scale: number
  angle: number
  seed: number
}

type Paint = (f: Frame) => void

// Every instance on a page draws through one WebGL context and copies the result onto its own 2D
// canvas: browsers drop the oldest context past about sixteen, and a grid of tiles would hit that.
// The copy also keeps the pixels around, so a PNG export needs no preserveDrawingBuffer.
let shared: ((f: Frame) => HTMLCanvasElement) | null | undefined

function sharedWebgl() {
  if (shared === undefined) shared = webgl()
  return shared
}

function webgl(): ((f: Frame) => HTMLCanvasElement) | null {
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false })
  if (!gl?.getExtension('OES_standard_derivatives')) return null
  const program = gl.createProgram()
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)
    if (!shader) return null
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  // biome-ignore lint/correctness/useHookAtTopLevel: a WebGL call, not a React hook
  gl.useProgram(program)
  // One triangle that covers the whole canvas.
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const p = gl.getAttribLocation(program, 'p')
  gl.enableVertexAttribArray(p)
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0)
  const at = (name: string) => gl.getUniformLocation(program, name)
  const u = {
    res: at('u_res'),
    px: at('u_px'),
    time: at('u_time'),
    colors: at('u_colors'),
    count: at('u_count'),
    shape: at('u_shape'),
    surface: at('u_surface'),
    texture: at('u_texture'),
    scale: at('u_scale'),
    angle: at('u_angle'),
    seed: at('u_seed'),
  }
  // A lost context takes every instance with it; the next frame builds a new one.
  canvas.addEventListener('webglcontextlost', () => {
    shared = undefined
  })
  const padded = new Float32Array(MAX * 3)
  return (f) => {
    // It only grows, and each frame paints the bottom-left corner, so instances of different
    // sizes never reallocate it.
    if (canvas.width < f.w) canvas.width = f.w
    if (canvas.height < f.h) canvas.height = f.h
    padded.fill(0)
    padded.set(f.rgb.slice(0, MAX * 3))
    gl.viewport(0, 0, f.w, f.h)
    gl.uniform2f(u.res, f.w, f.h)
    gl.uniform1f(u.px, f.px)
    gl.uniform1f(u.time, f.time)
    gl.uniform3fv(u.colors, padded)
    gl.uniform1i(u.count, Math.max(2, Math.min(MAX, f.rgb.length / 3)))
    gl.uniform1i(u.shape, gradientShapes.indexOf(f.shape))
    gl.uniform1i(u.surface, gradientSurfaces.indexOf(f.surface))
    gl.uniform1f(u.texture, f.texture)
    gl.uniform1f(u.scale, f.scale)
    gl.uniform1f(u.angle, (f.angle * Math.PI) / 180)
    gl.uniform1f(u.seed, f.seed)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    return canvas
  }
}

/** The color at `t` (0 to 1) along evenly spaced stops, given as flat 0 to 1 RGB triples. */
export function rampColor(rgb: number[], t: number): [number, number, number] {
  const n = Math.max(1, Math.floor(rgb.length / 3))
  const x = Math.min(1, Math.max(0, t)) * (n - 1)
  const c: [number, number, number] = [rgb[0] ?? 0, rgb[1] ?? 0, rgb[2] ?? 0]
  for (let i = 1; i < n; i++) {
    const m = Math.min(1, Math.max(0, x - (i - 1)))
    for (let j = 0; j < 3; j++)
      c[j] = (c[j] as number) + ((rgb[i * 3 + j] ?? 0) - (c[j] as number)) * m
  }
  return c
}

/** How much each drifting point of the mesh holds a spot, adding up to 1. */
function meshWeights(u: number, v: number, a: number, t: number, seed: number, count: number) {
  const wu = u + 0.06 * Math.sin(v * 4 + t * 0.3)
  const wv = v + 0.06 * Math.cos(u * 3 - t * 0.25)
  const w = Array.from({ length: Math.max(2, Math.min(MAX, count)) }, (_, i) => {
    const dx = (wu - (0.5 + 0.38 * Math.sin(t * (0.21 + 0.07 * i) + i * 2.1 + seed))) * a
    const dy = wv - (0.5 + 0.38 * Math.cos(t * (0.17 + 0.05 * i) + i * 1.3 + seed))
    return Math.exp(-(dx * dx + dy * dy) * 6)
  })
  const total = Math.max(
    1e-6,
    w.reduce((s, x) => s + x, 0),
  )
  return w.map((x) => x / total)
}

export interface GradientFieldOptions {
  /** Width over height. Default 1. */
  aspect?: number
  /** Seconds of drift. Default 0. */
  time?: number
  /** Degrees, for the linear shape. Default 135. */
  angle?: number
  seed?: number
  /** How many colors, for the mesh. Default 5. */
  count?: number
}

/**
 * Where a spot (u and v from 0 to 1, top left first) falls on the color ramp, and how much the
 * shape covers it: only the ribbon leaves gaps. The same math as the shader.
 */
export function gradientField(
  shape: GradientSurfaceShape,
  u: number,
  v: number,
  { aspect: a = 1, time: t = 0, angle = 135, seed = 0, count = 5 }: GradientFieldOptions = {},
): [number, number] {
  if (shape === 'linear') {
    const rad = (angle * Math.PI) / 180
    const dx = Math.sin(rad)
    const dy = -Math.cos(rad)
    const px = (u - 0.5) * a
    const py = v - 0.5
    const s = px * dx + py * dy + 0.04 * Math.sin((-px * dy + py * dx) * 3 + t * 0.4 + seed)
    return [s / (Math.abs(a * dx) + Math.abs(dy)) + 0.5, 1]
  }
  if (shape === 'radial') {
    const dx = (u - 0.5 - 0.06 * Math.sin(t * 0.3 + seed)) * a
    const dy = v - 0.5 - 0.06 * Math.sin(t * 0.23 + seed * 1.3)
    const r = Math.hypot(dx, dy) / (0.5 * Math.hypot(a, 1))
    return [r * (1 + 0.05 * Math.sin(Math.atan2(dy, dx) * 3 + t * 0.5 + seed)), 1]
  }
  if (shape === 'mesh') {
    const w = meshWeights(u, v, a, t, seed, count)
    return [w.reduce((s, wi, i) => s + wi * i, 0) / (w.length - 1), 1]
  }
  const x = u * a
  const c =
    0.5 + 0.17 * Math.sin(x * 2.2 + t * 0.35 + seed) + 0.07 * Math.sin(x * 5.3 - t * 0.5 + seed * 2)
  const s = (v - c) / (0.17 + 0.05 * Math.sin(x * 1.7 + t * 0.2))
  const edge = Math.min(1, Math.max(0, (Math.abs(s) - 0.6) / 0.4))
  return [Math.min(1, Math.max(0, 0.5 + 0.5 * s)), 1 - edge * edge * (3 - 2 * edge)]
}

// The fallback paints the ramp on a coarse grid and smooths it up. Pixel and halftone are real
// (the dots sit on a straight grid); grain is real; the other surfaces show as grain.
function canvas2d(ctx: CanvasRenderingContext2D): Paint | null {
  const canvas = ctx.canvas
  const small = document.createElement('canvas')
  const sctx = small.getContext('2d')
  if (!sctx) return null
  const tile = document.createElement('canvas')
  tile.width = tile.height = 96
  const tctx = tile.getContext('2d')
  if (tctx) {
    const img = tctx.createImageData(96, 96)
    for (let i = 0; i < img.data.length; i += 4) {
      img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.random() * 255
      img.data[i + 3] = 255
    }
    tctx.putImageData(img, 0, 0)
  }
  return (f) => {
    const css =
      f.surface === 'pixel'
        ? (4 + 32 * f.texture) * f.scale
        : f.surface === 'halftone'
          ? 10 * f.scale
          : 0
    const cell = css ? Math.max(1, css * f.px) : SCALE
    const w = Math.max(1, Math.ceil(f.w / cell))
    const h = Math.max(1, Math.ceil(f.h / cell))
    if (small.width !== w || small.height !== h) {
      small.width = w
      small.height = h
    }
    const options = {
      aspect: f.w / f.h,
      time: f.time,
      angle: f.angle,
      seed: f.seed,
      count: f.rgb.length / 3,
    }
    const levels = new Float32Array(w * h)
    const img = sctx.createImageData(w, h)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const u = ((x + 0.5) * cell) / f.w
        const v = ((y + 0.5) * cell) / f.h
        const [t, m] = gradientField(f.shape, u, v, options)
        // The mesh blends its point colors directly, like the shader.
        const mesh =
          f.shape === 'mesh' && meshWeights(u, v, options.aspect, f.time, f.seed, options.count)
        const c = mesh
          ? [0, 1, 2].map((j) => mesh.reduce((s, wi, i) => s + wi * (f.rgb[i * 3 + j] ?? 0), 0))
          : rampColor(f.rgb, t)
        const o = y * w + x
        levels[o] = t * m
        for (let j = 0; j < 3; j++)
          img.data[o * 4 + j] = 255 * ((f.rgb[j] ?? 0) * 0.3 * (1 - m) + (c[j] as number) * m)
        img.data[o * 4 + 3] = 255
      }
    sctx.putImageData(img, 0, 0)
    ctx.imageSmoothingEnabled = f.surface !== 'pixel'
    ctx.drawImage(small, 0, 0, w * cell, h * cell)
    if (f.surface === 'halftone') {
      ctx.fillStyle = `rgba(0,0,0,${0.85 * f.texture})`
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      for (let o = 0; o < w * h; o++) {
        const d = img.data
        ctx.fillStyle = `rgb(${d[o * 4]},${d[o * 4 + 1]},${d[o * 4 + 2]})`
        ctx.beginPath()
        ctx.arc(
          ((o % w) + 0.5) * cell,
          (Math.floor(o / w) + 0.5) * cell,
          0.64 * Math.sqrt(0.08 + 0.92 * (levels[o] as number)) * cell,
          0,
          Math.PI * 2,
        )
        ctx.fill()
      }
      return
    }
    const pattern =
      f.surface !== 'clean' && f.surface !== 'pixel' && ctx.createPattern(tile, 'repeat')
    if (pattern) {
      ctx.globalCompositeOperation = 'overlay'
      ctx.globalAlpha = Math.min(1, f.texture * 0.3)
      ctx.fillStyle = pattern
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.globalCompositeOperation = 'source-over'
      ctx.globalAlpha = 1
    }
  }
}

/** Any CSS colors, theme variables included, as flat 0 to 1 RGB triples a shader can take. */
function resolve(el: HTMLElement, colors: string[]): number[] {
  const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  if (!probe) return []
  const out: number[] = []
  for (const color of colors) {
    el.style.color = color
    probe.fillStyle = '#000'
    probe.fillStyle = getComputedStyle(el).color
    probe.fillRect(0, 0, 1, 1)
    const [r = 0, g = 0, b = 0] = probe.getImageData(0, 0, 1, 1).data
    out.push(r / 255, g / 255, b / 255)
  }
  el.style.color = ''
  return out
}

export interface GradientSurfaceHandle {
  /** The current frame as an image, PNG unless another type is asked for. */
  toDataURL: (type?: string) => string
  toBlob: (type?: string) => Promise<Blob | null>
}

export interface GradientSurfaceProps extends Omit<React.ComponentProps<'div'>, 'ref'> {
  ref?: React.Ref<GradientSurfaceHandle>
  /** Two to five CSS colors, theme variables allowed, from the start of the ramp to its end. Default the five theme chart colors. */
  colors?: string[]
  /** How the colors spread. Default 'mesh'. */
  shape?: GradientSurfaceShape
  /** The texture laid into the colors. Default 'grain'. */
  surface?: GradientSurfaceFinish
  /** How strong the surface is, from 0 to 1. Default 0.5. */
  texture?: number
  /** Size of the surface's features: dots, flutes, folds, billows. Default 1. */
  scale?: number
  /** How fast it drifts. 0 holds still. Default 1. */
  speed?: number
  /** Direction of the linear shape in degrees, as in CSS. Default 135. */
  angle?: number
  /** Changes the starting pattern, so two surfaces side by side differ. Default 0. */
  seed?: number
}

/**
 * A gradient with a texture: a perfectly smooth blend looks like plastic. The colors spread in a
 * shape (linear, radial, a drifting mesh or a wavy ribbon) and a surface is laid into them, from
 * film grain and halftone dots to fluted glass, smoke, silk and liquid metal. A WebGL shader paints
 * it; without WebGL a canvas paints the shape at low resolution and only clean, grain, pixel and
 * halftone are drawn for real, the rest show as grain. A CSS gradient of the colors shows first.
 * Children sit on top. It pauses off screen and holds one still frame with reduced motion.
 */
function GradientSurface({
  colors = [
    'var(--chart-1)',
    'var(--chart-2)',
    'var(--chart-3)',
    'var(--chart-4)',
    'var(--chart-5)',
  ],
  shape = 'mesh',
  surface = 'grain',
  texture = 0.5,
  scale = 1,
  speed = 1,
  angle = 135,
  seed = 0,
  className,
  style,
  children,
  ref,
  ...props
}: GradientSurfaceProps) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()
  // A new array each render must not restart the loop; the same colors in it should not.
  const key = colors.slice(0, MAX).join('\n')
  // The loop reads these each frame, so a slider moving them neither restarts nor jumps the drift.
  const params = React.useRef({ shape, surface, texture, scale, speed, angle, seed })
  const wake = React.useRef(() => {})

  React.useImperativeHandle(
    ref,
    (): GradientSurfaceHandle => ({
      toDataURL: (type) => canvasRef.current?.toDataURL(type) ?? '',
      toBlob: (type) =>
        new Promise((done) => {
          const canvas = canvasRef.current
          if (canvas) canvas.toBlob(done, type)
          else done(null)
        }),
    }),
    [],
  )

  React.useEffect(() => {
    params.current = { shape, surface, texture, scale, speed, angle, seed }
    wake.current()
  }, [shape, surface, texture, scale, speed, angle, seed])

  React.useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const fallback = canvas2d(ctx)
    const list = key.split('\n')
    let rgb = resolve(canvas, list)
    let frame = 0
    let visible = true
    let time = 0
    let last = performance.now()
    const step = (now: number) => {
      frame = 0
      const p = params.current
      if (!reduced) time += (Math.min(64, now - last) / 1000) * p.speed
      last = now
      const px = Math.min(MAX_DPR, window.devicePixelRatio || 1)
      const w = Math.round(canvas.clientWidth * px)
      const h = Math.round(canvas.clientHeight * px)
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
      if (w && h && rgb.length) {
        const f: Frame = { ...p, w, h, px, time, rgb }
        const source = sharedWebgl()?.(f)
        if (source) ctx.drawImage(source, 0, source.height - h, w, h, 0, 0, w, h)
        else fallback?.(f)
      }
      if (!reduced && p.speed !== 0 && visible) frame = requestAnimationFrame(step)
    }
    const wakeUp = () => {
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(step)
    }
    wake.current = wakeUp
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(wakeUp)
    resize?.observe(canvas)
    const seen =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(([entry]) => {
            visible = !!entry?.isIntersecting
            if (visible) wakeUp()
          })
    seen?.observe(canvas)
    // Theme variables change with dark mode, which flips a class or attribute on the root.
    const theme = new MutationObserver(() => {
      rgb = resolve(canvas, list)
      wakeUp()
    })
    theme.observe(document.documentElement, { attributes: true })
    wakeUp()
    return () => {
      cancelAnimationFrame(frame)
      wake.current = () => {}
      resize?.disconnect()
      seen?.disconnect()
      theme.disconnect()
    }
  }, [key, reduced])

  return (
    <div
      data-slot="gradient-surface"
      data-shape={shape}
      data-surface={surface}
      className={cn('relative isolate overflow-hidden', className)}
      style={{
        backgroundImage: `linear-gradient(${angle}deg, ${colors.slice(0, MAX).join(', ')})`,
        // The canvas fills the padding box; a border must not show the CSS gradient under it.
        backgroundClip: 'padding-box',
        ...style,
      }}
      {...props}
    >
      <canvas
        ref={canvasRef}
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 size-full"
      />
      {children}
    </div>
  )
}

export { GradientSurface, gradientShapes, gradientSurfaces }
