/** Zyren, the overview: a white moth spirit, calm and exact, with a soft collar and wings that fold like a cloak. Sizes are metres. */
import { CanvasTexture, DoubleSide, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, PlaneGeometry, ShaderMaterial, SRGBColorSpace, Vector3 } from 'three';
import type { View } from '../actor';
import { clamp, follow, mix, Spring, wander } from '../shared/motion';
import type { Direction } from '../score';
import { ball, blend, common, Eye, fur, limb, makeLook, melt, press, TURQ, type BodyLook, type V3 } from './fur';
import { between, Blink, Living, ramp, Whim } from './living';

const WHITE: V3 = [1.16, 1.15, 1.08], PEARL: V3 = [0.82, 0.95, 0.91], MIST: V3 = [0.2, 0.42, 0.4], INK: V3 = [0.02, 0.05, 0.052];
const CHEST = 0.98;

/* ---------- wings, painted in code ---------- */

type Point = [number, number];
/** Outlines in metres from the joint: to the side, then up. */
const FORE: Point[] = [[0, 0.04], [0.16, 0.2], [0.42, 0.43], [0.7, 0.58], [0.92, 0.62], [1.0, 0.55], [0.95, 0.38], [0.86, 0.22], [0.74, 0.07], [0.56, -0.05], [0.34, -0.12], [0.12, -0.1], [0, -0.05]];
const HIND: Point[] = [[0, 0.03], [0.2, 0.08], [0.42, 0.04], [0.56, -0.08], [0.6, -0.24], [0.52, -0.4], [0.42, -0.52], [0.37, -0.68], [0.39, -0.86], [0.46, -1.02], [0.45, -1.12], [0.36, -1.11], [0.29, -0.96], [0.25, -0.76], [0.22, -0.56], [0.14, -0.38], [0.05, -0.2], [0, -0.08]];

function paint(outline: Point[], box: [number, number, number, number], spot: [number, number, number]) {
  const S = 1024, [x0, y0, w, h] = box, c = Object.assign(document.createElement('canvas'), { width: S, height: S }), g = c.getContext('2d')!, X = (x: number) => ((x - x0) / w) * S, Y = (y: number) => (1 - (y - y0) / h) * S;
  const path = () => {
    g.beginPath();
    const n = outline.length, at = (i: number) => outline[(i + n) % n]!;
    g.moveTo(X(at(0)[0]), Y(at(0)[1]));
    for (let i = 0; i < n; i++) { const [a, b, d, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; g.bezierCurveTo(X(b[0] + (d[0] - a[0]) / 6), Y(b[1] + (d[1] - a[1]) / 6), X(d[0] - (e[0] - b[0]) / 6), Y(d[1] - (e[1] - b[1]) / 6), X(d[0]), Y(d[1])); }
    g.closePath();
  };
  path();
  g.save();
  g.clip();
  // From warm white at the body to pale sea green at the edge.
  const far = Math.max(...outline.map(([x, y]) => Math.hypot(x, y))), wash = g.createRadialGradient(X(0), Y(0), 0, X(0), Y(0), (far / w) * S);
  for (const [k, color] of [[0, '#fbf6ee'], [0.3, '#f3f5ee'], [0.62, '#d3ebe3'], [0.85, '#9fd8cd'], [1, '#6fc2b6']] as const) wash.addColorStop(k, color);
  g.fillStyle = wash;
  g.fillRect(0, 0, S, S);
  // Scales: thousands of tiny strokes that lie along the wing.
  for (let i = 0; i < 9000; i++) {
    const x = x0 + Math.random() * w, y = y0 + Math.random() * h, a = Math.atan2(-y, x), l = 5 + Math.random() * 13;
    g.strokeStyle = Math.random() < 0.55 ? `rgba(255,255,255,${0.05 + Math.random() * 0.16})` : `rgba(30,110,104,${0.03 + Math.random() * 0.08})`;
    g.lineWidth = 1 + Math.random() * 2;
    g.beginPath(); g.moveTo(X(x), Y(y)); g.lineTo(X(x) + Math.cos(a) * l, Y(y) + Math.sin(a) * l); g.stroke();
  }
  // Bands that follow the outer edge.
  const band = (size: number, color: string, width: number, soft: number) => { g.save(); g.translate(X(0), Y(0)); g.scale(size, size); g.translate(-X(0), -Y(0)); path(); g.filter = `blur(${soft}px)`; g.strokeStyle = color; g.lineWidth = width; g.stroke(); g.restore(); };
  band(0.985, 'rgba(12,64,62,0.85)', 26, 5);
  band(0.93, 'rgba(255,255,255,0.8)', 9, 2);
  band(0.86, 'rgba(22,128,118,0.42)', 20, 7);
  band(0.6, 'rgba(22,128,118,0.2)', 30, 12);
  // Veins
  g.lineCap = 'round';
  for (let i = 1; i < outline.length - 1; i++) {
    const [ex, ey] = outline[i]!, mx = ex * 0.5 + ey * 0.06, my = ey * 0.5 - ex * 0.05;
    for (const [width, color] of [[7, 'rgba(255,255,255,0.35)'], [2.4, 'rgba(40,120,112,0.5)']] as const) { g.strokeStyle = color; g.lineWidth = width; g.beginPath(); g.moveTo(X(0), Y(0)); g.quadraticCurveTo(X(mx), Y(my), X(ex * 0.95), Y(ey * 0.95)); g.stroke(); }
  }
  // The eye on the wing
  const [sx, sy, sr] = spot, R = (sr / w) * S;
  for (const [k, color, soft] of [[1.5, 'rgba(255,255,255,0.75)', 10], [1.22, '#0c3d3b', 2], [1, '#e9fbf7', 1.5], [0.82, '#2cddcb', 3], [0.5, '#06302f', 2]] as const) { g.save(); g.filter = `blur(${soft}px)`; g.fillStyle = color; g.beginPath(); g.ellipse(X(sx), Y(sy), R * k, R * k * 0.86 * (w / h), -0.4, 0, 7); g.fill(); g.restore(); }
  g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(X(sx) - R * 0.16, Y(sy) - R * 0.18, R * 0.13, R * 0.1, 0, 0, 7); g.fill();
  g.restore();
  const t = new CanvasTexture(c);
  Object.assign(t, { colorSpace: SRGBColorSpace, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, anisotropy: 4, premultiplyAlpha: false });
  return t;
}

const wingUniforms = () => ({ uBend: { value: 0 }, uCurl: { value: 0 }, uFlow: { value: 0 } });
function wing(look: BodyLook, map: CanvasTexture, [x0, y0, w, h]: [number, number, number, number], own: ReturnType<typeof wingUniforms>) {
  const g = new PlaneGeometry(w, h, 30, 30).translate(x0 + w / 2, y0 + h / 2, 0), mesh = new Mesh(g, new ShaderMaterial({
    transparent: true, premultipliedAlpha: true, side: DoubleSide, uniforms: { ...look, ...own, uMap: { value: map } },
    vertexShader: `
      uniform float uBend, uCurl, uFlow, uTime; varying vec2 vUv; varying vec3 vWorld; varying float vSpan;
      void main() {
        vUv = uv; vec3 p = position; float far = length(p.xy); vSpan = far;
        // The tips come later than the joint, and the long tails drift.
        p.z += uBend * far * far * 0.55 + uCurl * p.x * p.x * 0.35;
        float tail = smoothstep(-0.35, -1.1, p.y);
        p.x += tail * 0.06 * sin(uTime * 1.1 + p.y * 4.0 + uFlow);
        p.z += tail * 0.09 * sin(uTime * 0.9 + p.y * 3.4 + uFlow * 1.7) + 0.012 * sin(uTime * 1.7 + p.x * 7.0 + p.y * 5.0 + uFlow) * far;
        vec4 q = modelMatrix * vec4(p, 1.0); vWorld = q.xyz; gl_Position = projectionMatrix * viewMatrix * q;
      }`,
    fragmentShader: `
      uniform sampler2D uMap; varying vec2 vUv; varying vec3 vWorld; varying float vSpan;
      ${common}
      void main() {
        vec4 t = texture2D(uMap, vUv); if (t.a < 0.02) discard;
        vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld))); if (n.z < 0.0) n = -n;
        vec3 key = normalize(vec3(-0.45, 0.85, 0.75)), from = normalize(uFrom);
        float lit = 0.3 + 0.7 * abs(dot(n, key));
        vec3 c = t.rgb * (lit * 0.86 * uKey + 0.06);
        // Light from behind shines through the thin wing, strongest near the aura.
        c += t.rgb * ${TURQ} * uRim * (0.24 + 0.4 * clamp(-from.z * n.z + 0.1, 0.0, 1.0)) * smoothstep(0.0, 0.9, vSpan);
        // Pearl: a faint change of colour with the angle.
        float f = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.0); c += mix(${TURQ}, vec3(0.75, 0.7, 1.0), 0.5 + 0.5 * sin(vSpan * 9.0 + n.x * 5.0)) * f * 0.22 * uRim;
        gl_FragColor = finish(c, smoothstep(0.02, 0.5, t.a), vWorld);
      }`,
  }));
  mesh.frustumCulled = false;
  return mesh;
}

/** A feathered antenna: a thin stem with fine barbs on both sides. */
function antenna(look: BodyLook, side: number) {
  const g = new PlaneGeometry(1, 1, 8, 30), sway = { uSway: { value: 0 } }, mesh = new Mesh(g, new ShaderMaterial({
    transparent: true, premultipliedAlpha: true, side: DoubleSide, uniforms: { ...look, ...sway, uSide: { value: side } },
    vertexShader: `
      uniform float uSway, uSide, uTime; varying vec2 vP; varying vec3 vWorld;
      void main() {
        float k = uv.y, a = 0.25 + k * k * 1.25 + uSway * k; vP = vec2(position.x * 2.0, k);
        // It rises, then leans out and over.
        vec3 stem = vec3(uSide * (0.04 + 0.21 * k + 0.12 * k * k), 0.3 * k - 0.1 * k * k * k, 0.05 * k + 0.1 * k * k + uSway * 0.12 * k * k), across = vec3(cos(a), uSide * -sin(a), 0.25);
        float wide = 0.052 * sin(3.14159 * pow(k, 0.72)) + 0.004;
        vec4 q = modelMatrix * vec4(stem + across * position.x * 2.0 * wide - vec3(0.0, abs(position.x) * 0.03, 0.0), 1.0); vWorld = q.xyz; gl_Position = projectionMatrix * viewMatrix * q;
      }`,
    fragmentShader: `
      varying vec2 vP; varying vec3 vWorld; ${common}
      void main() {
        float x = abs(vP.x), barb = abs(fract(vP.y * 26.0 - x * 1.5) - 0.5) * 2.0, stem = smoothstep(0.14, 0.05, x), a = max(stem, smoothstep(0.36, 0.62, barb) * smoothstep(1.0, 0.55, x));
        if (a < 0.03) discard;
        vec3 c = mix(vec3(0.5, 0.66, 0.63), vec3(0.95), stem * 0.5 + 0.3) * (0.5 + 0.4 * uKey) + ${TURQ} * uRim * 0.3 * x;
        gl_FragColor = finish(c * 0.9, a, vWorld);
      }`,
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  return { mesh, sway: sway.uSway };
}

/* ---------- Zyren ---------- */

export class ZyrenActor extends Living {
  private chest = new Group();
  private head = new Group();
  private eyeballs: Eye[] = [];
  private belly: Group[] = [];
  private feelers: ReturnType<typeof antenna>[] = [];
  private hands: { side: number; upper: Group; fore: Group }[] = [];
  private feet: Group[] = [];
  private wings: { side: number; fore: Group; hind: Group; a: ReturnType<typeof wingUniforms>; b: ReturnType<typeof wingUniforms>; open: Spring; lag: Spring; beat: number }[] = [];

  private x = new Spring(0, 1.7, 0.85);
  private y = new Spring(0, 2, 0.8);
  private yaw = new Spring(0, 2.1, 0.8);
  private turn = new Spring(0, 14, 0.8);
  private nod = new Spring(0, 13, 0.82);
  private tilt = new Spring(0, 10, 0.68);
  private roll = new Spring(0, 2.6, 0.6);
  private bow = new Spring(0, 3, 0.75);
  private bob = new Spring(0, 5, 0.35);
  private tail = [new Spring(0, 4, 0.4), new Spring(0, 3.6, 0.4)];
  private sway = [new Spring(0, 8, 0.25), new Spring(0, 7.5, 0.25)];
  private offer = new Spring(0, 3.5, 0.7);

  private pupils = { x: 0, y: 0 };
  /** Where the head points. It holds still, then turns at once. */
  private aim = { x: 0, y: 0, tilt: 0, next: 0 };
  private blink = new Blink();
  private whims = { ruffle: new Whim(8, 18, between(5, 9)), cock: new Whim(6, 13), settle: new Whim(5, 12), twitch: [new Whim(2.5, 8), new Whim(3, 9)] };
  private ruffle = -9;
  private flare = -9;
  private nodded = -9;
  private breath = 0;
  private landed = true;
  private wasFlying = false;
  private last = { x: 0, y: 0 };
  private speed = { x: 0, y: 0 };

  protected override travels = true;
  protected override spreads = true;
  protected override get focus() { return 1.31; }
  /** Metres across: folded, at rest, and wide open. */
  protected override fit(ask: Direction) { const o = ask.open ?? 0.5; return o < 0.5 ? mix(0.98, 2, o * 2) : mix(2, 2.2, o * 2 - 1); }

  constructor(small: boolean) {
    const look = makeLook();
    super('zyren', look, 1.75, 0.95, small ? 260 : 520);
    const shells = small ? 14 : 26, b = this.body3;
    b.add(this.chest);

    /* Wings first: they are behind everything else. */
    const foreBox: [number, number, number, number] = [-0.06, -0.2, 1.14, 0.9], hindBox: [number, number, number, number] = [-0.06, -1.2, 0.76, 1.36], foreMap = paint(FORE, foreBox, [0.67, 0.33, 0.068]), hindMap = paint(HIND, hindBox, [0.36, -0.2, 0.06]);
    for (const side of [-1, 1]) {
      const a = wingUniforms(), c = wingUniforms(), fore = new Group(), hind = new Group(), front = wing(look, foreMap, foreBox, a), back = wing(look, hindMap, hindBox, c);
      front.scale.x = back.scale.x = side;
      back.renderOrder = 0;
      front.renderOrder = 1;
      fore.add(front);
      hind.add(back);
      fore.position.set(side * 0.055, 0.1, -0.085);
      hind.position.set(side * 0.05, 0.0, -0.1);
      a.uFlow.value = side * 1.3;
      c.uFlow.value = side * 2.1 + 1;
      this.chest.add(hind, fore);
      this.wings.push({ side, fore, hind, a, b: c, open: new Spring(0.5, 4, 0.5), lag: new Spring(0, 6, 0.4), beat: side * 0.2 });
    }

    /* Chest with a deep soft collar */
    this.chest.add(fur(look, shells, melt(0.09, ball(0, 0, 0, 0.112, 0.135, 0.1), ball(0, 0.105, 0.012, 0.142, 0.088, 0.122), ball(0, -0.12, -0.005, 0.082, 0.08, 0.076)), (x, y, _z, _nx, _ny, nz) => {
      const collar = ramp(0.0, 0.1, y);
      return { color: blend(blend(WHITE, PEARL, ramp(0.3, -0.8, nz) * 0.6), [1.25, 1.2, 1.08], collar * 0.8), length: mix(0.046, 0.094, collar), comb: [x * 3, -0.7, 0.35] };
    }, { from: [0, 0.02, 0], detail: 15 }));

    /* Belly: soft rings that hang and follow. */
    let parent: Group = this.chest;
    for (let i = 0; i < 6; i++) {
      const g = new Group(), r = [0.082, 0.085, 0.078, 0.064, 0.046, 0.028][i]!;
      g.position.set(0, i ? -0.067 : -0.155, i ? 0 : -0.01);
      g.add(fur(look, shells, ball(0, -0.034, 0, r, 0.052, r * 0.95), (_x, y) => ({ color: y < -0.055 ? blend(PEARL, MIST, 0.75) : blend(WHITE, PEARL, i * 0.12), length: 0.036 - i * 0.002, comb: [0, -1, 0] }), { from: [0, -0.034, 0], detail: 7 }));
      parent.add(g);
      this.belly.push(g);
      parent = g;
    }

    /* Head */
    this.head.position.set(0, 0.185, 0.03);
    this.head.scale.setScalar(1.36);
    this.chest.add(this.head);
    const E: V3 = [0.072, 0.1, 0.061], R = 0.05;
    this.head.add(fur(look, shells, press(0.025, melt(0.05, ball(0, 0.105, 0, 0.118, 0.1, 0.098), ball(0, 0.062, 0.05, 0.062, 0.048, 0.05)), ball(E[0], E[1], E[2] + 0.035, 0.05, 0.052, 0.05), ball(-E[0], E[1], E[2] + 0.035, 0.05, 0.052, 0.05)), (x, y, z, nx) => {
      const s = Math.abs(x), eye = Math.hypot(s - E[0], y - E[1], (z - E[2] - 0.015) * 0.8), brow = Math.hypot(s - 0.05, (y - 0.165) * 1.2, (z - 0.06) * 0.7);
      let color = blend(WHITE, PEARL, ramp(0.02, -0.09, z) * 0.5);
      color = blend(color, MIST, Math.max(ramp(0.045, 0.015, brow) * 0.45, ramp(0.057, 0.049, eye) * 0.5));
      return { color, length: mix(0.034, 0.008, Math.max(ramp(0.1, 0.066, eye), ramp(0.075, 0.04, Math.hypot(x, y - 0.06, z - 0.1)))) + ramp(0.17, 0.205, y) * 0.022, comb: [nx * 0.7 + x * 2.5, (y - 0.09) * 3 - 0.1, -0.8] };
    }, { from: [0, 0.095, 0.015], detail: 16 }));
    for (const side of [-1, 1]) {
      const eye = new Eye(look, shells, R, { iris: [0.02, 0.5, 0.45], ring: INK, white: INK, wide: 1.02, pupil: 0.74 }, blend(WHITE, PEARL, 0.5));
      eye.root.position.set(side * E[0], E[1], E[2] - 0.004);
      eye.root.rotation.y = side * 0.4;
      this.eyeballs.push(eye);
      this.head.add(eye.root);
      const f = antenna(look, side);
      f.mesh.position.set(side * 0.012, 0.178, 0.03);
      this.feelers.push(f);
      this.head.add(f.mesh);
    }

    /* Two slim arms, held in front of the collar, and small hanging feet */
    const sleeve = (length: number, ra: number, rb: number, color: V3, tip: V3) => fur(look, shells, limb([0, 0, 0], [0, -length, 0], ra, rb), (_x, y) => ({ color: blend(color, tip, ramp(-length * 0.55, -length * 1.05, y)), length: 0.017, comb: [0, -1, 0] }), { from: [0, -length / 2, 0], detail: 7 });
    for (const side of [-1, 1]) {
      const upper = new Group(), fore = new Group();
      upper.position.set(side * 0.088, 0.03, 0.045);
      fore.position.y = -0.12;
      upper.add(sleeve(0.12, 0.024, 0.018, WHITE, WHITE), fore);
      fore.add(sleeve(0.13, 0.018, 0.013, WHITE, MIST));
      this.chest.add(upper);
      this.hands.push({ side, upper, fore });
      const foot = new Group();
      foot.position.set(side * 0.04, -0.13, 0.035);
      foot.add(sleeve(0.12, 0.022, 0.012, WHITE, MIST));
      this.chest.add(foot);
      this.feet.push(foot);
    }
    b.traverse((o) => { o.frustumCulled = false; });
  }

  protected arrive(how: string, view: View) {
    const quick = view.quick && how !== 'wait', flies = how === 'descend' && !quick, side = this.spot.x >= 0 ? 1 : -1;
    // She comes down out of the light with her wings wide, and only then folds them.
    this.x.set(flies ? side * 0.45 : 0);
    this.y.set(flies ? 0.5 : 0);
    this.roll.set(flies ? side * 0.25 : 0);
    this.yaw.set(flies ? -side * 0.5 : this.facing(this.ask));
    this.wings.forEach((w) => w.open.set(flies ? 1 : (this.ask.open ?? 0.5)));
    this.landed = !flies;
    this.last = { x: this.x.value + this.spot.x / this.scale, y: this.y.value };
    this.speed = { x: 0, y: 0 };
    this.aim.next = 0;
  }
  /** Folded, she turns less: seen from the side her wings would vanish. */
  private facing(ask: Direction) { return clamp((ask.yaw ?? 0) * mix(0.35, 0.75, clamp((ask.open ?? 0.5) * 2)), -50, 50) * (Math.PI / 180); }
  act(cue: string) {
    const t = this.time;
    if (cue === 'flare') { this.flare = t; this.ruffle = t + 1.4; }
    if (cue === 'nod') this.nodded = t;
    if (cue === 'blink') this.blink.now(t);
    if (cue === 'ruffle') this.ruffle = t;
  }
  eyes(out: Vector3) { const s = this.scale; return out.set(this.spot.x + this.x.value * s, this.floor + (this.y.value + CHEST + 0.3) * s, 0); }

  perform(ask: Direction, view: View) {
    const { dt } = view, w = this.whims, p = this.phase;
    this.begin(view, ask);
    const t = this.time, alive = !this.arriving;

    /* Flight */
    if (this.here > 0.25) { this.x.to(ask.x ?? 0, dt); this.y.to(ask.y ?? 0, dt); }
    const px = this.x.value + this.spot.x / this.scale, vx = clamp((px - this.last.x) / Math.max(dt, 0.004), -3, 3), vy = clamp((this.y.value - this.last.y) / Math.max(dt, 0.004), -2, 2);
    this.last.x = px;
    this.last.y = this.y.value;
    // The page scrolls her up and down. Only her own flight counts.
    this.speed.x += ((this.flying || !this.landed ? vx : 0) - this.speed.x) * follow(6, dt);
    this.speed.y += (vy - this.speed.y) * follow(6, dt);
    const high = this.y.value - (ask.y ?? 0), flying = !this.landed || this.flying;
    if (!this.landed && this.here > 0.5 && Math.abs(high) < 0.04) { this.landed = true; this.bob.speed -= 0.5; this.ruffle = t + 0.9; }
    if (this.flying) this.wasFlying = true;
    else if (this.wasFlying) { this.wasFlying = false; this.bob.speed -= 0.4; this.ruffle = t + 0.8; }
    if (alive && !flying) {
      if (w.ruffle.due(t)) this.ruffle = t;
      if (w.settle.due(t)) this.bob.speed += between(-0.22, 0.22);
    }
    w.twitch.forEach((whim, i) => { if (whim.due(t)) this.sway[i]!.speed += between(1.5, 3.5) * (Math.random() < 0.5 ? -1 : 1); });

    /* She does not follow with her head. She looks, holds, and looks again. */
    const see = this.attend(ask, view), a = this.aim, n = t - this.nodded, dipped = n < 0.9 ? Math.sin(ramp(0, 0.9, n) * Math.PI) : 0;
    this.pupils.x += (see.x - this.pupils.x) * follow(26, dt);
    this.pupils.y += (see.y - this.pupils.y) * follow(26, dt);
    if (t > a.next && (Math.hypot(see.x - a.x, see.y - a.y) > 0.16 || t > a.next + 2.4)) {
      a.x = see.x + between(-0.05, 0.05);
      a.y = see.y + between(-0.05, 0.05);
      a.tilt = w.cock.due(t) ? between(0.16, 0.32) * (Math.random() < 0.5 ? -1 : 1) : between(-0.06, 0.06);
      a.next = t + between(0.35, 1.5);
      if (Math.random() < 0.18) this.blink.now(t);
    }
    const yaw = this.yaw.to(this.facing(ask) + a.x * 0.12, dt), bow = this.bow.to(((ask.pitch ?? 0) * Math.PI) / 90 + dipped * 0.16, dt), roll = this.roll.to(clamp(this.speed.x * -0.3, -0.4, 0.4) - (ask.tilt ?? 0) * 0.015, dt);
    const turn = this.turn.to(clamp(a.x * 0.85 - yaw * 0.8, -0.95, 0.95), dt), nod = this.nod.to(clamp(-a.y * 0.42 + dipped * 0.5 - bow * 0.6, -0.5, 0.6), dt), tilt = this.tilt.to(a.tilt - roll * 0.7, dt);

    /* Wings: they open with a spring and close slowly. While she hovers they keep a soft, uneven beat. */
    const fl = t - this.flare, show = fl < 1.4 ? ramp(0, 0.25, fl) * ramp(1.4, 0.9, fl) : 0, want = flying ? Math.min(0.95, 0.55 + (ask.open ?? 0.5) * 0.8) : clamp(Math.max(ask.open ?? 0.5, show));
    const r = t - this.ruffle, shake = r > 0 && r < 1.1 ? Math.sin(ramp(0, 1.1, r) * Math.PI) : 0, rate = flying ? 8.5 : 1.9 + wander(t * 0.23 + p, 2) * 0.5 + show * 3;
    let lift = 0;
    this.wings.forEach((wg, i) => {
      const away = want - wg.open.value, o = wg.open;
      o.stiff += ((away > 0.02 ? 5.2 - i * 0.4 : 2.5 - i * 0.15) - o.stiff) * follow(8, dt);
      o.damp = away > 0.02 ? 0.45 : 0.95;
      const open = o.to(want, dt), k = clamp(open, 0, 1.12), fold = 1 - ramp(0, 0.62, k), wide = ramp(0.42, 1, k);
      wg.beat += dt * rate * (1 + wander(t * 0.31, i * 4) * 0.12);
      const beat = Math.sin(wg.beat) + 0.25 * Math.sin(wg.beat * 2 + 0.6), size = (flying ? 0.46 : 0.07 + wide * 0.07) * (1 - fold * 0.6) + shake * 0.06, flap = beat * size + shake * Math.sin(t * 44 + i) * 0.035, late = wg.lag.to(-Math.cos(wg.beat) * size * 1.2 - o.speed * 0.1, dt), s = wg.side;
      lift += Math.cos(wg.beat) * size * 0.5;
      // Open they stand wide. Folded they hang down behind her like a cloak.
      wg.fore.rotation.set(0.05 - fold * 0.1, s * (0.2 + fold * 0.56 - wide * 0.06 + flap), s * (mix(-1.42, mix(-0.5, 0.06, wide), 1 - fold) + flap * 0.18), 'YXZ');
      wg.hind.rotation.set(0.04 - fold * 0.06, s * (0.26 + fold * 0.4 - wide * 0.08 + flap * 0.8), s * (mix(-0.28, mix(-0.12, 0.2, wide), 1 - fold)), 'YXZ');
      wg.a.uBend.value = -late * 0.9 - 0.08;
      wg.a.uCurl.value = -0.25 - fold * 0.5;
      wg.b.uBend.value = -late * 0.6 - 0.05;
      wg.b.uCurl.value = -0.2 - fold * 0.6;
    });

    /* Body */
    this.breath += dt * (1.25 + wander(t * 0.19 + p, 4) * 0.4);
    const b01 = Math.sin(this.breath) * 0.5 + 0.5, breath = b01 * b01 * (3 - 2 * b01), bob = this.bob.to(lift * 0.03 + wander(t * 0.6 + p, 1) * 0.022, dt), drift = wander(t * 0.43 + p, 6) * 0.018;
    this.chest.position.set(drift, CHEST + bob, 0);
    this.chest.rotation.set(0.06 + bow + breath * 0.012, 0, roll + wander(t * 0.37 + p, 3) * 0.02);
    this.chest.scale.set(1 + breath * 0.012, 1, 1 + breath * 0.018);
    this.head.rotation.set(nod - 0.04, turn, tilt, 'YXZ');
    const swing = this.tail[0]!.to(-this.speed.x * 0.3 - roll * 0.5 + wander(t * 0.5 + p, 8) * 0.05, dt), kick = this.tail[1]!.to(this.bob.speed * -0.25 + wander(t * 0.44 + p, 9) * 0.05, dt);
    this.belly.forEach((g, i) => g.rotation.set(-0.07 + i * 0.045 + kick * (0.4 + i * 0.16), 0, swing * (0.25 + i * 0.12)));
    this.feet.forEach((g, i) => g.rotation.set(-0.35 - kick * 0.6 + wander(t * 0.6 + p, i * 3) * 0.06, 0, (i ? 1 : -1) * 0.12 + swing * 0.4));

    /* Hands rest on each other. When she opens up, so do they. */
    const offer = this.offer.to(clamp((want - 0.55) * 2.2) * (flying ? 0.5 : 1), dt);
    this.hands.forEach(({ side, upper, fore }, i) => {
      upper.rotation.set(mix(-0.35, -0.75, offer) + wander(t * 0.5 + p, i * 2) * 0.04, 0, side * mix(0.28, 0.85, offer));
      fore.rotation.set(mix(-1.5, -0.9, offer), 0, side * mix(-0.95, 0.25, offer) + breath * 0.02);
    });

    const shut = this.blink.at(t);
    this.eyeballs.forEach((eye, i) => {
      const side = i ? 1 : -1;
      eye.set(clamp(this.pupils.x * 0.5 - (turn + yaw) * 0.35, -0.36, 0.36) - side * 0.3, clamp(this.pupils.y * 0.36 + nod * 0.3, -0.26, 0.28), Math.max(shut, dipped * 0.35), 0.05, side * -0.12);
    });
    this.feelers.forEach((f, i) => { f.sway.value = this.sway[i]!.to(-this.nod.speed * 0.1 - this.speed.y * 0.25 + shake * 0.3 + wander(t * 0.7 + p, i * 3) * 0.16, dt); });
    this.look.uFluff.value = 1 + shake * (0.42 + 0.16 * Math.sin(t * 40)) + show * 0.2;
    this.look.uPull.value.set(-this.speed.x * 0.03, -this.speed.y * 0.025 - this.bob.speed * 0.02, 0);

    const k = this.scale, body = this.body3;
    body.scale.setScalar(k);
    body.position.set(this.spot.x + this.x.value * k, this.floor + this.y.value * k, -0.1 * k);
    body.rotation.set(0, yaw, 0);
    this.shadow.position.set(body.position.x, this.floor, 0);
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.scale.set(k * 0.5, k * 0.3, 1);
    this.shadow.material.uniforms.uPower!.value = 0.42 * this.here * clamp(1 - high * 1.6) * this.grounding(view);
    this.end();
  }
}
