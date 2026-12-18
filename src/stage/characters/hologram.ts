/** Live readouts above Ayam's wrist: a running signal, bars and a gauge, in the beam of his device. Made up, like every reading on this site. */
import { AdditiveBlending, Group, Mesh, NormalBlending, PlaneGeometry, ShaderMaterial, type Blending } from 'three';
import type { Surroundings } from '../shared/materials';
import { follow } from '../shared/motion';

const WIDE = 0.34, HIGH = 0.215;

export class Hologram {
  readonly root = new Group();
  private light = { uOn: { value: 0 }, uTime: { value: 0 }, uMirror: { value: 0 }, uShow: { value: 1 }, uFine: { value: 0.01 } };
  private panel: Mesh;
  private beam: Mesh;
  private bright = 1;

  constructor() {
    const make = (blending: Blending, fragmentShader: string) => new ShaderMaterial({ transparent: true, premultipliedAlpha: true, depthWrite: false, depthTest: false, blending, uniforms: this.light, vertexShader: 'varying vec2 vP; void main() { vP = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader });
    this.panel = new Mesh(new PlaneGeometry(WIDE, HIGH), make(NormalBlending, `
      varying vec2 vP; uniform float uOn, uTime, uMirror, uShow, uFine;
      const vec2 SIZE = vec2(${(WIDE / HIGH).toFixed(3)}, 1.0);
      float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
      float stroke(float d, float w) { return smoothstep(w + uFine, w, abs(d)); }
      float box(vec2 p, vec2 c, vec2 h) { vec2 q = abs(p - c) - h; return max(q.x, q.y); }
      /** A steady beat with a small knock in it. */
      float signal(float x) { float f = fract(x), k = exp(-pow((f - 0.4) / 0.035, 2.0)) - 0.45 * exp(-pow((f - 0.5) / 0.04, 2.0)); return k * 0.13 + 0.02 * sin(x * 17.0) + 0.012 * sin(x * 41.0); }
      void main() {
        vec2 p = vP * SIZE; float t = uTime, a = 0.0, white = 0.0;
        // Frame: only the corners.
        float edge = box(p, SIZE * 0.5, SIZE * 0.5 - 0.03), corner = step(0.5, smoothstep(0.17, 0.2, abs(vP.x - 0.5)) * 0.0 + step(0.4, abs(vP.x - 0.5)) * step(0.34, abs(vP.y - 0.5)));
        a += stroke(edge, 0.006) * corner;
        a += step(edge, 0.0) * 0.14;
        // The signal runs from right to left, and is brightest where it is new.
        float x = (p.x - 0.1) / (SIZE.x - 0.2), y = 0.72 + signal(x * 2.4 + t * 0.42), slope = (signal(x * 2.4 + t * 0.42 + 0.012) - signal(x * 2.4 + t * 0.42 - 0.012)) / 0.024 * 2.4 / (SIZE.x - 0.2);
        float inside = step(0.0, x) * step(x, 1.0), line = smoothstep(0.011 + uFine, 0.011, abs(p.y - y) / sqrt(1.0 + slope * slope)) * inside * (0.35 + 0.65 * x);
        a += line; white += line * smoothstep(0.75, 1.0, x);
        a += stroke(p.y - 0.5, 0.0025) * inside * 0.35;
        // Bars.
        float n = floor((p.x - 0.1) / 0.1), f = fract((p.x - 0.1) / 0.1), h = 0.07 + 0.25 * (0.5 + 0.5 * sin(t * (0.35 + hash(n) * 0.4) + hash(n + 9.0) * 6.28));
        a += step(0.0, n) * step(n, 7.0) * step(0.14, f) * step(f, 0.76) * step(0.11, p.y) * smoothstep(0.11 + h + uFine, 0.11 + h, p.y) * (0.45 + 0.4 * step(0.11 + h - 0.03, p.y));
        // Gauge.
        vec2 g = p - vec2(SIZE.x - 0.34, 0.28); float r = length(g), turn = atan(-g.x, -g.y) / 6.2832 + 0.5, full = 0.62 + 0.14 * sin(t * 0.37) + 0.06 * sin(t * 0.9);
        float ring = smoothstep(0.026 + uFine, 0.026, abs(r - 0.15)) * step(0.1, turn) * step(turn, 0.9);
        a += ring * mix(0.2, 0.95, step((turn - 0.1) / 0.8, full));
        float dot1 = smoothstep(0.03 + uFine, 0.03, r); a += dot1; white += dot1;
        // It opens from the middle, and a slow line of light passes over it.
        a *= step(abs(vP.y - 0.5), uOn * 0.5) * (0.92 + 0.16 * exp(-pow((vP.y - fract(t * 0.16) * 1.3 + 0.15) / 0.05, 2.0))) * smoothstep(0.0, 0.5, uOn);
        a = min(1.0, a * uShow) * (1.0 - uMirror * 0.75);
        gl_FragColor = vec4(mix(vec3(0.0252, 0.7231, 0.5972), vec3(0.75, 1.0, 0.96), min(1.0, white)) * 1.04 * a, a);
      }`));
    this.beam = new Mesh(new PlaneGeometry(1, 1), make(AdditiveBlending, `
      varying vec2 vP; uniform float uOn, uTime, uMirror, uShow;
      void main() {
        float wide = mix(0.06, 0.5, vP.y), x = abs(vP.x - 0.5) / wide, a = smoothstep(1.0, 0.2, x) * mix(1.0, 0.25, vP.y);
        a *= uOn * 0.3 * uShow * (1.0 - uMirror * 0.75);
        gl_FragColor = vec4(vec3(0.0252, 0.7231, 0.5972) * a, a);
      }`));
    for (const o of [this.beam, this.panel]) { o.frustumCulled = false; o.renderOrder = 4; this.root.add(o); }
    this.beam.scale.set(WIDE * 0.96, 0.1, 1);
    this.beam.position.y = 0.05;
    this.panel.position.y = 0.1 + HIGH / 2;
    this.panel.rotation.x = -0.12;
  }

  /** `on` is how far the display has opened, `attention` how closely he reads it, `unit` how many pixels a metre is. */
  update(time: number, dt: number, on: number, attention: number, around: Surroundings, unit: number) {
    this.light.uOn.value = on;
    this.light.uTime.value = time;
    this.light.uFine.value = 1.3 / Math.max(8, unit * HIGH);
    for (const o of [this.beam, this.panel]) (o.material as ShaderMaterial).uniforms.uMirror = around.uMirror;
    this.bright += (0.8 + attention * 0.35 - this.bright) * follow(2, dt);
    this.light.uShow.value = this.bright;
    this.root.visible = on > 0.001;
  }
}
