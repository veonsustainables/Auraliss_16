/**
 * What Ayam and Zyren are made of. Soft bodies are shaped from a formula and grow fur: the same surface drawn many times,
 * each a little further out, with fine strands in it that bend, lag behind and catch the light of the place.
 * Everything here is made in code. There is no picture or model file behind it.
 */
import { AdditiveBlending, BufferAttribute, Group, IcosahedronGeometry, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, Object3D, Points, BufferGeometry, ShaderMaterial, Sphere, SphereGeometry, Vector3 } from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { makeSurroundings } from '../shared/materials';
import { clamp } from '../shared/motion';

export type V3 = readonly [number, number, number];
export const TURQ = 'vec3(0.0252, 0.7231, 0.5972)';

/* ---------- shapes: the distance from a point to a soft form ---------- */

export type Form = (x: number, y: number, z: number) => number;
export const ball = (cx: number, cy: number, cz: number, rx: number, ry = rx, rz = rx): Form => (x, y, z) => {
  const ax = (x - cx) / rx, ay = (y - cy) / ry, az = (z - cz) / rz, k0 = Math.hypot(ax, ay, az), k1 = Math.hypot(ax / rx, ay / ry, az / rz);
  return k1 < 1e-9 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
};
export const limb = (a: V3, b: V3, ra: number, rb = ra): Form => (x, y, z) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz));
  return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - (ra + (rb - ra) * t);
};
/** Melts forms into one. `k` is how wide the joint is. */
export const melt = (k: number, ...forms: Form[]): Form => (x, y, z) => {
  let d = forms[0]!(x, y, z);
  for (let i = 1; i < forms.length; i++) { const e = forms[i]!(x, y, z), h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * 0.25; }
  return d;
};
/** Presses a soft hollow into a form. */
export const press = (k: number, form: Form, ...holes: Form[]): Form => (x, y, z) => {
  let d = form(x, y, z);
  for (const hole of holes) { const e = -hole(x, y, z), h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.max(d, e) + h * h * k * 0.25; }
  return d;
};

export const blend = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Colour (linear light) and length of the fur at a point, and which way it lies. */
export interface Coat { color: V3; length: number; comb: V3 }
export type Skin = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => Coat;

/** Every point of the form is seen from `from`, so the form must not hide parts of itself from there. */
function grow(form: Form, skin: Skin, from: V3, detail: number) {
  const raw = new IcosahedronGeometry(1, detail);
  raw.deleteAttribute('uv');
  raw.deleteAttribute('normal');
  const g = mergeVertices(raw, 1e-5), dir = g.attributes.position!, n = dir.count, at = new Float32Array(n * 3), out = new Float32Array(n * 3), color = new Float32Array(n * 3), comb = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const dx = dir.getX(i), dy = dir.getY(i), dz = dir.getZ(i);
    let t = 0;
    for (let k = 0; k < 60; k++) { const d = form(from[0] + dx * t, from[1] + dy * t, from[2] + dz * t); if (d > -0.0003) break; t += Math.max(0.0006, -d * 0.9); }
    const x = from[0] + dx * t, y = from[1] + dy * t, z = from[2] + dz * t, e = 0.004;
    let nx = form(x + e, y, z) - form(x - e, y, z), ny = form(x, y + e, z) - form(x, y - e, z), nz = form(x, y, z + e) - form(x, y, z - e);
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    const c = skin(x, y, z, nx, ny, nz), along = c.comb[0] * nx + c.comb[1] * ny + c.comb[2] * nz;
    at.set([x, y, z], i * 3);
    out.set([nx, ny, nz], i * 3);
    color.set(c.color, i * 3);
    // Only the part that lies flat on the skin combs the hair.
    comb.set([c.comb[0] - nx * along, c.comb[1] - ny * along, c.comb[2] - nz * along, c.length], i * 4);
  }
  g.setAttribute('position', new BufferAttribute(at, 3));
  g.setAttribute('normal', new BufferAttribute(out, 3));
  g.setAttribute('aColor', new BufferAttribute(color, 3));
  g.setAttribute('aComb', new BufferAttribute(comb, 4));
  return g;
}

/* ---------- light and presence, shared by everything on a body ---------- */

export const makeLook = () => ({
  ...makeSurroundings(),
  /** 0: motes of light, 1: all there. */
  uGather: { value: 0 },
  /** Light from the front, around the edge, and where the edge light comes from. */
  uKey: { value: 1 }, uRim: { value: 1 }, uFrom: { value: new Vector3(0, 0.5, -0.8) },
  /** Where the body stands on the stage, and how much its fur stands up. */
  uRoot: { value: new Vector3() }, uFluff: { value: 1 },
  /** The pull of movement on the tips, in metres. */
  uPull: { value: new Vector3() },
  /** Size of a strand in metres. Larger when the body is small on the screen, so it never flickers. */
  uStrand: { value: 0.009 },
  uMotePixels: { value: 1 },
});
export type BodyLook = ReturnType<typeof makeLook>;

/** Noise, the soft way of appearing, and the reflection in the floor. */
export const common = /* glsl */ `
  uniform float uGather, uUnit, uFloor, uMirror, uFade, uTime, uKey, uRim; uniform vec3 uRoot, uFrom;
  float hash1(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  vec3 hash3(vec3 p) { return vec3(hash1(p), hash1(p + 31.7), hash1(p + 71.3)); }
  float soft3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash1(i), hash1(i + vec3(1,0,0)), f.x), mix(hash1(i + vec3(0,1,0)), hash1(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash1(i + vec3(0,0,1)), hash1(i + vec3(1,0,1)), f.x), mix(hash1(i + vec3(0,1,1)), hash1(i + vec3(1,1,1)), f.x), f.y), f.z); }
  /** How much of this point is there yet. Light gathers into the body in soft clouds, from the feet up. */
  float present(vec3 world) {
    if (uGather > 0.999) return 1.0;
    vec3 p = (world - uRoot) / uUnit; float cloud = soft3(p * 4.2 + 3.0) * 0.5 + soft3(p * 11.0) * 0.2 + clamp(p.y / 1.7, 0.0, 1.0) * 0.3, g = uGather * 1.85 - 0.45, s = smoothstep(cloud - 0.42, cloud + 0.42, g);
    return s * s;
  }
  /** The same grade for both characters: less colour, more contrast, deeper shadows, and darker toward the feet. */
  vec3 grade(vec3 c, vec3 world) {
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c = mix(vec3(l), c, 0.84);
    c *= mix(0.6, 1.14, smoothstep(0.01, 0.34, l));
    vec2 p = (world.xy - uRoot.xy) / uUnit;
    return c * mix(0.62, 1.0, smoothstep(-0.15, 0.95, p.y)) * mix(1.0, 0.82, smoothstep(0.35, 1.0, abs(p.x)));
  }
  /** The last step for every surface. */
  vec4 finish(vec3 c, float a, vec3 world) {
    float here = present(world);
    c = grade(c, world);
    c = mix(${TURQ} * 0.9 + 0.12, c, mix(1.0, here, 0.7));
    a *= here;
    if (uMirror > 0.5) { float below = uFloor - world.y; if (below < -1.0) discard; a *= exp(-max(below, 0.0) / uFade); }
    return vec4(c * a, a);
  }`;

function furMaterial(look: BodyLook, strand: number) {
  return new ShaderMaterial({
    transparent: true, premultipliedAlpha: true, uniforms: { ...look, uFine: { value: strand } },
    vertexShader: /* glsl */ `
      attribute vec3 aColor; attribute vec4 aComb; attribute float aShell;
      uniform float uUnit, uFluff, uTime; uniform vec3 uPull;
      varying vec3 vBase, vN, vT, vColor, vWorld; varying float vH, vLong;
      void main() {
        float h = aShell, len = aComb.w;
        vec3 c = aComb.xyz;
        // A strand leaves the skin upright and lies down toward its tip.
        float tuft = 0.82 + 0.36 * sin(position.x * 61.0 + position.y * 37.0) * sin(position.y * 53.0 - position.z * 47.0);
        vec3 p = position + (normal * h * (1.0 - 0.46 * h) * uFluff + c * h * (0.45 + 0.85 * h)) * len * tuft;
        vec4 w = modelMatrix * vec4(p, 1.0);
        float sway = h * h * len / 0.05;
        w.xyz += (uPull + 0.0035 * vec3(sin(uTime * 1.3 + w.y * 0.02), 0.0, cos(uTime * 1.1 + w.x * 0.02))) * uUnit * sway;
        vBase = position; vColor = aColor; vH = h; vLong = len; vWorld = w.xyz;
        vN = normalize(mat3(modelMatrix) * normal);
        vT = normalize(mat3(modelMatrix) * (normal + c * (0.6 + 1.4 * h)));
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uStrand, uFine; varying vec3 vBase, vN, vT, vColor, vWorld; varying float vH, vLong;
      ${common}
      void main() {
        float a = 1.0, tall = 1.0, own = 0.5;
        if (vH > 0.001) {
          // Strands stand in a loose grid through space. Each has its own place, length and tone.
          vec3 q = vBase / (uStrand * uFine), cell = floor(q), r = hash3(cell);
          own = r.z;
          tall = 0.5 + 0.5 * hash1(cell + 9.1);
          float d = length(q - cell - 0.5 - (r - 0.5) * 0.62), wide = mix(0.72, 0.1, pow(min(vH / tall, 1.0), 0.75));
          a = smoothstep(wide + 0.17, wide - 0.13, d) * step(vH, tall);
          if (a < 0.03) discard;
        }
        vec3 n = normalize(vN), t = normalize(vT), v = vec3(0.0, 0.0, 1.0), key = normalize(vec3(-0.45, 0.85, 0.75));
        // Deep in the fur it is dark. Tips are light.
        float depth = mix(0.42, 1.0, smoothstep(0.0, 0.75, vH + 0.25 * smoothstep(0.03, 0.0, vLong)));
        float wrap = clamp(dot(n, key) * 0.62 + 0.38, 0.0, 1.0), sky = 0.5 + 0.5 * n.y;
        vec3 base = vColor * (0.88 + 0.22 * own);
        vec3 c = base * (wrap * wrap * 1.28 * uKey + 0.2 * sky + 0.1) * depth;
        // A silky line of light along the hair.
        float tl = dot(t, normalize(key + v)); c += base * pow(sqrt(max(0.0, 1.0 - tl * tl)), 26.0) * 0.28 * uKey * vH * wrap;
        // The aura behind shines through the tips.
        float edge = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 2.2), behind = clamp(dot(n, normalize(uFrom)) * 1.05 + 0.1, 0.0, 1.0);
        c += (${TURQ} * 1.35 + base * 0.3) * edge * behind * uRim * (0.25 + 0.95 * vH);
        gl_FragColor = finish(c, a, vWorld);
      }`,
  });
}

/** Grows fur on a form. Returns a mesh to put on a joint. */
export function fur(look: BodyLook, shells: number, form: Form, skin: Skin, { from = [0, 0, 0] as V3, detail = 11, strand = 1, short = false } = {}) {
  const base = grow(form, skin, from, detail), g = new InstancedBufferGeometry(), n = short ? Math.max(5, Math.round(shells * 0.4)) : shells;
  for (const name of ['position', 'normal', 'aColor', 'aComb']) g.setAttribute(name, base.attributes[name]!);
  g.setIndex(base.index);
  g.setAttribute('aShell', new InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => i / (n - 1)), 1));
  g.instanceCount = n;
  g.boundingSphere = new Sphere();
  const mesh = new Mesh(g, furMaterial(look, strand));
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  return mesh;
}

/** Heavy cloth on the same kind of form: one surface with a fine weave, soft folds and a sheen at the edge. `gloss` makes it leather. */
export function cloth(look: BodyLook, form: Form, skin: (...p: Parameters<Skin>) => V3, { from = [0, 0, 0] as V3, detail = 16, gloss = 0, folds = 1 } = {}) {
  const g = grow(form, (...p) => ({ color: skin(...p), length: 0, comb: [0, 0, 0] }), from, detail);
  g.boundingSphere = new Sphere();
  const mesh = new Mesh(g, new ShaderMaterial({
    transparent: true, premultipliedAlpha: true, uniforms: { ...look, uGloss: { value: gloss }, uFolds: { value: folds } },
    vertexShader: `
      attribute vec3 aColor; varying vec3 vBase, vN, vColor, vWorld;
      void main() { vBase = position; vColor = aColor; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `
      uniform float uGloss, uFolds, uStrand; varying vec3 vBase, vN, vColor, vWorld;
      ${common}
      float relief(vec3 p) { return soft3(p * vec3(17.0, 8.0, 17.0)) * 0.7 + soft3(p * vec3(39.0, 24.0, 39.0)) * 0.3; }
      void main() {
        // Folds turn the surface a little, the weave only changes its tone and disappears when it is too small to see.
        float e = 0.006, r = relief(vBase); vec3 d = vec3(relief(vBase + vec3(e, 0.0, 0.0)), relief(vBase + vec3(0.0, e, 0.0)), relief(vBase + vec3(0.0, 0.0, e))) - r;
        vec3 s = normalize(vN), n = normalize(vN - d * 4.6 * uFolds), m = normalize(mix(s, n, 0.25)), v = vec3(0.0, 0.0, 1.0), key = normalize(vec3(-0.45, 0.85, 0.75));
        float weave = mix(1.0, 0.82 + 0.36 * soft3(vBase * vec3(420.0, 760.0, 420.0)), smoothstep(0.009, 0.0056, uStrand) * (1.0 - uGloss));
        float wrap = clamp(dot(n, key) * 0.7 + 0.3, 0.0, 1.0), sky = 0.5 + 0.5 * n.y;
        vec3 c = vColor * weave * (wrap * wrap * 1.5 * uKey + 0.16 * sky + 0.07) * mix(0.72, 1.12, r);
        c += vec3(0.75, 0.95, 0.95) * pow(max(0.0, dot(n, normalize(key + v))), mix(9.0, 46.0, uGloss)) * mix(0.035, 0.34, uGloss) * uKey;
        float edge = pow(1.0 - clamp(dot(m, v), 0.0, 1.0), 3.4), behind = clamp(dot(m, normalize(uFrom)) * 1.05, 0.0, 1.0);
        c += ${TURQ} * 1.5 * edge * behind * uRim;
        gl_FragColor = finish(c, 1.0, vWorld);
      }`,
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  return mesh;
}
/** Where the front of a form is, for things that lie on it. */
export function frontOf(form: Form, x: number, y: number, start = 0.4) { let z = start; for (let i = 0; i < 400 && form(x, y, z) > 0; i++) z -= Math.max(0.0005, form(x, y, z) * 0.6); return z; }

/* ---------- eyes ---------- */

export interface EyeColors { iris: V3; ring: V3; white: V3; wide: number; pupil: number; /** Size of the wet highlight. Large ones look young. */ shine?: number }
/** An eye with a lid above and below. It turns inside its lids. */
export class Eye {
  readonly root = new Group();
  private globe = new Group();
  private upper: Mesh;
  private lower: Mesh;
  readonly open = { value: 1 };
  constructor(look: BodyLook, shells: number, radius: number, colors: EyeColors, lid: V3) {
    const v = (c: V3) => ({ value: new Vector3(...c) });
    const ball3 = new Mesh(new SphereGeometry(radius, 36, 26), new ShaderMaterial({
      uniforms: { ...look, uIris: v(colors.iris), uRing: v(colors.ring), uWhite: v(colors.white), uWide: { value: colors.wide }, uPupil: { value: colors.pupil }, uShine: { value: colors.shine ?? 1 }, uOpen: this.open },
      transparent: true, premultipliedAlpha: true,
      vertexShader: 'varying vec3 vL, vN, vWorld; void main() { vL = normalize(position); vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `
        varying vec3 vL, vN, vWorld; uniform vec3 uIris, uRing, uWhite; uniform float uWide, uPupil, uOpen, uShine;
        ${common}
        void main() {
          vec3 l = normalize(vL), n = normalize(vN); float r = acos(clamp(l.z, -1.0, 1.0)), turn = atan(l.y, l.x), pupil = uPupil * (0.88 + 0.2 * uOpen);
          float ray = 0.72 + 0.28 * sin(turn * 23.0 + sin(turn * 7.0) * 2.0) * smoothstep(pupil, uWide, r), iris = smoothstep(uWide + 0.03, uWide - 0.03, r);
          // Light falls through the eye: the side away from the lamp glows.
          vec3 c = mix(uRing, uIris, smoothstep(uWide, pupil + 0.08, r) * ray) * (0.55 + 0.75 * clamp(0.5 - l.y * 0.9, 0.0, 1.0));
          c = mix(c, uRing * 0.35, smoothstep(uWide - 0.16, uWide, r));
          c = mix(uWhite * (0.4 + 0.6 * clamp(n.y * 0.4 + n.z, 0.0, 1.0)), c, iris);
          c *= 1.0 - smoothstep(pupil + 0.035, pupil - 0.035, r) * 0.985;
          c *= uKey;
          // The shadow of the lid, then the wet highlights on top.
          c *= mix(0.45, 1.0, smoothstep(0.75, 0.05, n.y));
          float a = max(0.0, dot(n, normalize(vec3(-0.36, 0.46, 0.82)))), b = max(0.0, dot(n, normalize(vec3(0.4, -0.3, 0.86))));
          c += vec3(1.0) * smoothstep(1.0 - 0.028 * uShine, 1.0 - 0.016 * uShine, a) * 0.95 + vec3(0.7, 1.0, 0.95) * smoothstep(1.0 - 0.015 * uShine, 1.0 - 0.007 * uShine, b) * 0.45 * uShine;
          c += ${TURQ} * pow(1.0 - clamp(n.z, 0.0, 1.0), 3.0) * 0.35 * uRim;
          gl_FragColor = finish(c, 1.0, vWorld);
        }`,
    }));
    ball3.frustumCulled = false;
    ball3.renderOrder = 1;
    this.globe.add(ball3);
    const half = (up: number): Form => { const s = ball(0, 0, 0, radius * 1.09); return (x, y, z) => Math.max(s(x, y, z), -y * up); };
    const coat: Skin = () => ({ color: lid, length: radius * 0.1, comb: [0, 0, 0.4] });
    this.upper = fur(look, shells, half(1), coat, { from: [0, radius * 0.4, 0], detail: 9, short: true, strand: 0.7 });
    this.lower = fur(look, shells, half(-1), coat, { from: [0, -radius * 0.4, 0], detail: 9, short: true, strand: 0.7 });
    this.root.add(this.globe, this.upper, this.lower);
  }
  /** `shut` closes the lids, `smile` lifts the lower one. */
  set(x: number, y: number, shut: number, smile = 0, brow = 0) {
    this.globe.rotation.set(-y, x, 0, 'YXZ');
    this.upper.rotation.set(-0.96 + shut * 1.16, 0, brow);
    this.lower.rotation.set(0.92 - shut * 0.56 - smile * 0.4, 0, 0);
  }
}

/* ---------- motes ---------- */

/** Points of light that start around the body and drift into it, and leave it the same way. */
export function makeMotes(look: BodyLook, count: number) {
  const at = new BufferAttribute(new Float32Array(count * 3), 3), seed = Float32Array.from({ length: count * 4 }, Math.random), g = new BufferGeometry();
  g.setAttribute('position', at);
  g.setAttribute('aSeed', new BufferAttribute(seed, 4));
  g.boundingSphere = new Sphere();
  const points = new Points(g, new ShaderMaterial({
    transparent: true, premultipliedAlpha: true, depthWrite: false, depthTest: false, blending: AdditiveBlending, uniforms: look,
    vertexShader: `
      attribute vec4 aSeed; uniform float uGather, uTime, uUnit, uMirror, uMotePixels; varying float vA, vTone;
      void main() {
        float g = clamp(uGather * 1.55 - aSeed.x * 0.5, 0.0, 1.0), away = (1.0 - g) * (1.0 - g), turn = aSeed.y * 6.283 + away * 2.4;
        vec3 p = position;
        p += vec3(cos(turn), sin(turn) * 0.8 + 0.55, sin(turn * 1.7) * 0.5) * away * (0.16 + 0.5 * aSeed.z);
        p.xy += 0.02 * vec2(sin(uTime * 1.1 + aSeed.w * 40.0), cos(uTime * 0.9 + aSeed.z * 40.0)) * (1.0 - g * 0.6);
        vA = smoothstep(0.02, 0.3, g) * (1.0 - smoothstep(0.66, 1.0, g)) * (0.35 + 0.65 * aSeed.w) * (1.0 - uMirror * 0.6);
        vTone = aSeed.z;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = vA > 0.003 ? max(2.0, uUnit * (0.012 + 0.03 * aSeed.z * aSeed.z) * uMotePixels) : 0.0;
      }`,
    fragmentShader: `
      varying float vA, vTone;
      void main() { float d = length(gl_PointCoord - 0.5) * 2.0, a = exp(-d * d * 4.5) * vA; vec3 c = mix(${TURQ}, vec3(0.8, 1.0, 0.96), 0.25 + vTone * 0.5) * 1.15; gl_FragColor = vec4(c * a, a); }`,
  }));
  points.frustumCulled = false;
  points.renderOrder = 6;
  const spot = new Vector3(), back = new Object3D().matrixWorld.clone();
  return {
    points,
    /** Chooses places on the body as it stands now. */
    scatter(root: Object3D) {
      root.updateMatrixWorld(true);
      back.copy(root.matrixWorld).invert();
      const parts: Mesh[] = [];
      root.traverse((o) => { if (o instanceof Mesh && o.geometry.attributes.aColor) parts.push(o); });
      if (!parts.length) return;
      for (let i = 0; i < count; i++) {
        const m = parts[Math.floor(Math.random() * parts.length)]!, p = m.geometry.attributes.position as BufferAttribute;
        spot.fromBufferAttribute(p, Math.floor(Math.random() * p.count)).applyMatrix4(m.matrixWorld).applyMatrix4(back);
        at.setXYZ(i, spot.x, spot.y, spot.z);
      }
      at.needsUpdate = true;
    },
  };
}
