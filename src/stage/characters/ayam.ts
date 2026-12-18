/**
 * Ayam, the lead engineer: a silver wolf, tall, broad and calm, with a dark mane combed back and a long dark work coat.
 * He moves like someone heavy who is never in a hurry. Nothing springs, hops or tilts. Sizes are metres.
 */
import { AdditiveBlending, CatmullRomCurve3, Color, CylinderGeometry, Group, Matrix4, Mesh, PlaneGeometry, ShaderMaterial, SphereGeometry, TorusGeometry, TubeGeometry, Vector3, type BufferGeometry, type Material, type Texture } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { View } from '../actor';
import { openTo } from '../machines/parts';
import { surface } from '../shared/materials';
import { clamp, follow, mix, Spring, wander } from '../shared/motion';
import type { Direction } from '../score';
import { ball, blend, cloth, Eye, frontOf, fur, limb, makeLook, melt, press, TURQ, type Form, type V3 } from './fur';
import { Hologram } from './hologram';
import { between, Blink, Living, ramp, Whim } from './living';

const SLATE: V3 = [0.215, 0.235, 0.244], SILVER: V3 = [0.7, 0.725, 0.715], COAL: V3 = [0.02, 0.024, 0.027];
const COAT: V3 = [0.044, 0.06, 0.068], YOKE: V3 = [0.07, 0.092, 0.101], VEST: V3 = [0.011, 0.015, 0.017], TROUSER: V3 = [0.022, 0.028, 0.032], LEATHER: V3 = [0.016, 0.017, 0.018];
const UPPER = 0.285, FORE = 0.255, THIGH = 0.43, SHIN = 0.42, ANKLE = 0.085, STAND = 0.925, WIDE = 0.128, TAIL = 11;
const HIP: V3 = [0.092, -0.02, 0], SHOULDER: V3 = [0.232, 0.452, -0.008], NECK: V3 = [0, 0.555, 0.006];

/** Where a hand rests: its place, where the elbow points, how far the wrist is rolled, and how closed the fingers and the index finger are. */
interface Reach { at: V3; elbow: V3; roll: number; curl: number; index: number }
const both = (right: Reach, left: Reach = { ...right, at: [-right.at[0], right.at[1], right.at[2]], elbow: [-right.elbow[0], right.elbow[1], right.elbow[2]], roll: -right.roll }) => [right, left] as const;
const HIPS: Reach = { at: [0.225, 0.075, 0.075], elbow: [1, 0.05, -0.45], roll: -0.4, curl: 1.15, index: 1.15 };
const POSES = {
  stand: both({ at: [-0.325, -0.03, 0.06], elbow: [-0.5, -0.1, -1], roll: 0.1, curl: 0.62, index: 0.5 }),
  cross: both({ at: [0.135, 0.335, 0.2], elbow: [-1, -0.55, 0.3], roll: 1.5, curl: 0.45, index: 0.45 }, { at: [-0.125, 0.272, 0.25], elbow: [1, -0.55, 0.3], roll: -1.5, curl: 0.5, index: 0.5 }),
  check: both({ at: [-0.07, 0.31, 0.5], elbow: [-0.7, -1, -0.1], roll: 1.3, curl: 0.4, index: 0.05 }, HIPS),
  point: both({ at: [-0.4, 0.42, 0.5], elbow: [-0.6, -1, -0.2], roll: 1.1, curl: 1.45, index: 0 }, HIPS),
  read: both({ at: [-0.13, 0.275, 0.35], elbow: [-0.9, -0.7, -0.1], roll: 1.2, curl: 1.1, index: 0.12 }, { at: [0.015, 0.165, 0.3], elbow: [0.95, -0.6, -0.1], roll: -1.4, curl: 0.95, index: 0.95 }),
  kneel: both({ at: [-0.12, 0.2, 0.46], elbow: [-0.8, -0.8, -0.1], roll: 1.2, curl: 0.4, index: 0.1 }, { at: [0.15, 0.075, 0.36], elbow: [1, -0.1, -0.2], roll: -1.2, curl: 0.5, index: 0.5 }),
  sit: both({ at: [-0.035, 0.065, 0.4], elbow: [-1, -0.25, -0.2], roll: 1.1, curl: 0.9, index: 0.9 }),
  walk: both({ at: [-0.315, -0.02, 0.07], elbow: [-0.35, -0.1, -1], roll: 0.1, curl: 0.9, index: 0.9 }),
};

interface Leg { side: number; planted: Vector3; from: Vector3; to: Vector3; step: number; time: number; thigh: Group; shin: Group; foot: Group; flap: Group; swing: Spring }
interface Arm { side: number; upper: Group; fore: Group; hand: Group; fingers: { root: Group; tip: Group; index: boolean }[]; thumb: Group; at: [Spring, Spring, Spring]; pole: Vector3; roll: Spring; curl: Spring; index: Spring }
const heavy = (value: number, stiff = 2.6) => new Spring(value, stiff, 1);

export class AyamActor extends Living {
  private hips = new Group();
  private chest = new Group();
  private head = new Group();
  private ears: Group[] = [];
  private eyeballs: Eye[] = [];
  private tail: Group[] = [];
  private legs: Leg[] = [];
  private arms: Arm[] = [];
  private device = new Group();
  private seat = new Group();
  private hologram = new Hologram();
  private pool = lightPool();
  /** Parts without fur or cloth. They come in once the light has become a body. */
  private solid: Mesh[] = [];

  private at = { x: 0, z: 0, yaw: 0 };
  private goal = { x: 0, z: 0, yaw: 0, pace: 0.5 };
  private velocity = new Vector3();
  private turning = 0;
  private stride = 0;

  /* Every joint is damped so that it settles without swinging back. */
  private turn = heavy(0, 3.4);
  private nod = heavy(0, 3.2);
  private twist = heavy(0, 1.9);
  private lean = heavy(0, 1.5);
  private pitch = heavy(0, 2.2);
  private tall = heavy(STAND, 3);
  private low = heavy(0, 2);
  private sit = heavy(0, 2);
  private open = heavy(0, 2.4);
  private links = Array.from({ length: TAIL }, (_, i) => ({ x: new Spring(0, 3.4 - i * 0.12, 1), y: new Spring(0, 2.9 - i * 0.12, 0.95) }));

  private pupils = { x: 0, y: 0 };
  private blink = new Blink(1.6);
  private whims = { ear: new Whim(11, 24), shift: new Whim(9, 17), tail: new Whim(7, 13), data: new Whim(5, 9, 1) };
  private flick = { at: -9, side: 0 };
  private weight = 0.5;
  private sweep = { from: -9, power: 0 };
  private nodded = -9;
  private reading = { until: 0, x: 0.1 };
  private breath = 0;

  protected override get focus() { return 1.6; }
  protected override fit(ask: Direction) { return mix(0.86, 1.2, clamp(ask.crouch ?? 0)); }

  constructor(env: Texture, small: boolean) {
    const look = makeLook();
    super('ayam', look, 1.86, 0.86, small ? 240 : 460);
    const shells = small ? 12 : 22, fine = small ? 0.7 : 1, b = this.body3, round = (n: number) => Math.round(n * fine);
    const steel = surface(look, env, { color: new Color(0.5, 0.52, 0.52), roughness: 0.26, metalness: 1 }), dark = surface(look, env, { color: new Color(0.035, 0.04, 0.042), roughness: 0.42, metalness: 0.75, clearcoat: 0.5, clearcoatRoughness: 0.2 }), glow = surface(look, env, { color: new Color(0, 0, 0), roughness: 1 }, { glow: `glow = ${TURQ} * 1.9;` });
    const put = (parent: Group, geometry: BufferGeometry, material: Material, x = 0, y = 0, z = 0) => { const m = new Mesh(openTo(geometry), material); m.position.set(x, y, z); parent.add(m); this.solid.push(m); return m; };
    /** A thin line of light along the seams. */
    const seam = (parent: Group, points: V3[], r = 0.0034) => put(parent, new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p))), points.length * 5, r, 6), glow);
    b.add(this.hips, this.seat);
    this.hips.add(this.chest);

    /* The coat: wide shoulders, a closed waist, and a vest where it stands open. */
    const open = (y: number) => mix(0.014, 0.082, ramp(0.1, 0.52, y));
    const torso = melt(0.1, ball(0, 0.05, 0, 0.15, 0.13, 0.112), ball(0, 0.29, 0.006, 0.196, 0.185, 0.134), ball(0.162, 0.442, -0.008, 0.118, 0.07, 0.09), ball(-0.162, 0.442, -0.008, 0.118, 0.07, 0.09), ball(0, 0.505, -0.02, 0.128, 0.056, 0.084));
    this.chest.add(cloth(look, torso, (x, y, _z, _nx, _ny, nz) => {
      const s = Math.abs(x), under = ramp(0.36, 0.2, y) * ramp(0.12, 0.2, s) * 0.45;
      if (nz > 0.1 && s < open(y)) return blend(VEST, [0.024, 0.03, 0.033], ramp(0.02, 0, Math.abs(((y * 18) % 1) - 0.5) * 0.1) * 0.6);
      return blend(blend(COAT, YOKE, ramp(0.365, 0.372, y)), [0.012, 0.016, 0.018], under);
    }, { from: [0, 0.28, 0], detail: round(34) }));
    for (const side of [-1, 1]) seam(this.chest, Array.from({ length: 15 }, (_, i): V3 => { const y = 0.02 + i * 0.035, x = side * (open(y) + 0.003); return [x, y, frontOf(torso, x, y) + 0.002]; }));
    // His badge is a short bar of light.
    seam(this.chest, [0, 1, 2, 3].map((i): V3 => { const x = 0.105 + i * 0.013, y = 0.345; return [x, y, frontOf(torso, x, y) + 0.003]; }), 0.0048);
    const collar = melt(0.03, ball(0, 0.545, -0.014, 0.112, 0.052, 0.1), ball(0, 0.578, -0.045, 0.1, 0.04, 0.072));
    this.chest.add(cloth(look, press(0.02, collar, ball(0, 0.56, 0.1, 0.045, 0.09, 0.05)), () => YOKE, { from: [0, 0.545, -0.03], detail: round(14) }));

    /* Head: a long muzzle, a dark mask, narrow calm eyes under a heavy brow. The mouth is closed and level. */
    this.head.scale.setScalar(1.13);
    this.head.position.set(...NECK);
    this.chest.add(this.head);
    const E: V3 = [0.046, 0.15, 0.092], R = 0.023;
    const brow = (side: number) => limb([side * 0.016, 0.163, 0.108], [side * 0.078, 0.192, 0.056], 0.019, 0.016);
    const skull = press(0.011, melt(0.04,
      ball(0, 0.17, -0.012, 0.097, 0.098, 0.106), brow(1), brow(-1), ball(0.058, 0.105, 0.03, 0.044, 0.044, 0.058), ball(-0.058, 0.105, 0.03, 0.044, 0.044, 0.058),
      limb([0, 0.118, 0.085], [0, 0.093, 0.212], 0.041, 0.0205), limb([0, 0.158, 0.1], [0, 0.109, 0.214], 0.022, 0.0165), limb([0, 0.058, 0.06], [0, 0.062, 0.178], 0.034, 0.0175), limb([0, -0.06, -0.015], [0, 0.06, -0.01], 0.068, 0.064)),
      ball(E[0], E[1] - 0.002, E[2] + 0.022, 0.026, 0.0135, 0.026), ball(-E[0], E[1] - 0.002, E[2] + 0.022, 0.026, 0.0135, 0.026));
    this.head.add(fur(look, shells, skull, (x, y, z, nx) => {
      const s = Math.abs(x), eye = Math.hypot(s - E[0], (y - E[1]) * 1.35, (z - E[2] - 0.01) * 0.8), snout = ramp(0.085, 0.13, z), top = ramp(0.004, 0.024, y - mix(0.14, 0.093, ramp(0.1, 0.205, z)) - s * 0.35), neck = ramp(0.02, -0.03, y);
      // Dark on top, silver below: cheeks, jaw and the sides of the muzzle, and a lighter shade over each eye.
      const pale = Math.max((1 - top) * snout, ramp(0.135, 0.105, y) * ramp(0.02, 0.05, s) * ramp(-0.06, 0.03, z), ramp(0.02, 0.004, Math.hypot(s - 0.034, (y - 0.181) * 1.6)) * ramp(0.04, 0.08, z) * 0.28);
      let color = blend(blend(SLATE, COAL, mix(0.35, 0.75, ramp(0.04, 0.0, s)) * ramp(0.1, 0.15, y) + neck * 0.4), SILVER, pale * 0.92);
      color = blend(color, COAL, Math.max(ramp(0.044, 0.029, eye) * 0.97, ramp(0.011, 0.004, Math.abs(y - 0.143 + (s - 0.06) * 0.9)) * ramp(0.052, 0.066, s) * ramp(0.1, 0.08, s) * ramp(0.02, 0.05, z) * 0.85));
      const length = mix(0.015, 0.0046, Math.max(ramp(0.066, 0.04, eye), snout)), cheek = ramp(0.06, 0.088, s) * ramp(0.15, 0.1, y);
      return { color, length: length + cheek * 0.022 + neck * 0.018 + ramp(0.05, 0.02, y) * ramp(0.02, 0.07, z) * ramp(0.15, 0.1, z) * 0.012, comb: [nx * 0.4 + x * 2.4, (y - 0.12) * 1.2 - 0.45, -1] };
    }, { from: [0, 0.122, 0.03], detail: round(34), strand: 0.66 }));
    /* The mane runs from between the ears down to the collar, combed back, with grey in it. */
    const mane: Form = melt(0.06, ball(0, 0.182, -0.034, 0.1, 0.112, 0.1), ball(0, 0.07, -0.056, 0.122, 0.14, 0.082));
    this.head.add(fur(look, small ? 14 : 34, mane, (x, y, z) => {
      const s = Math.abs(x), streak = ramp(0.3, 1, Math.sin(x * 120 + y * 30) * 0.5 + 0.5), temple = ramp(0.07, 0.11, s) * ramp(-0.02, 0.06, y) * ramp(0.2, 0.14, y) * ramp(-0.1, 0, z);
      return { color: blend(blend(COAL, SLATE, streak * 0.55), SILVER, temple * (0.2 + streak * 0.6)), length: mix(0.034, 0.066, ramp(0.05, -0.07, z)) * mix(0.75, 1, ramp(-0.08, 0.02, y)), comb: [x * 3.6, mix(-1.1, 0.35, ramp(0.1, 0.28, y)), -1.25] };
    }, { from: [0, 0.12, -0.045], detail: round(20), strand: 0.85 }));
    for (const side of [-1, 1]) {
      const eye = new Eye(look, shells, R, { iris: [0.04, 0.6, 0.52], ring: [0.003, 0.05, 0.05], white: [0.09, 0.09, 0.086], wide: 0.82, pupil: 0.3, shine: 0.4 }, [0.03, 0.035, 0.038]);
      eye.root.position.set(side * E[0], E[1], E[2] - 0.004);
      eye.root.rotation.y = side * 0.2;
      this.eyeballs.push(eye);
      this.head.add(eye.root);
    }
    const skin = surface(look, env, { color: new Color(0.014, 0.015, 0.016), roughness: 0.34, clearcoat: 0.5, clearcoatRoughness: 0.25 }, { grain: 0 }), nose = put(this.head, new SphereGeometry(0.0168, 24, 18), skin, 0, 0.1095, 0.2325);
    nose.scale.set(1.16, 0.84, 0.82);
    const sideOf = (y: number, z: number) => { let x = 0.12; for (let i = 0; i < 300 && skull(x, y, z) > 0; i++) x -= Math.max(0.0004, skull(x, y, z) * 0.6); return x; };
    for (const side of [-1, 1]) {
      // The line of the mouth runs straight back along the muzzle. No smile, no frown.
      put(this.head, new TubeGeometry(new CatmullRomCurve3([[0.0795, 0.214], [0.0755, 0.2], [0.0745, 0.18], [0.0755, 0.155], [0.0745, 0.13], [0.0725, 0.108]].map(([y, z], i) => new Vector3(side * (i ? sideOf(y!, z!) + 0.0036 : 0.002), y, z! + (i ? 0 : 0.0115)))), 26, 0.0019, 6), skin);
      const ear = new Group();
      const blade: Form = (x, y, z) => limb([0, 0, 0], [0, 0.108, 0], 0.041, 0.004)(x, y, z * 1.9) / 1.9;
      ear.add(fur(look, shells, press(0.006, blade, ball(0, 0.046, 0.0225, 0.023, 0.05, 0.016)), (x, y, _z, _nx, _ny, nz) => { const inner = ramp(0.3, 0.8, nz) * ramp(0.03, 0.016, Math.abs(x) + y * 0.14); return { color: blend(blend(SLATE, COAL, 0.45 + ramp(0.03, 0.07, y) * 0.5), SILVER, inner * 0.4), length: 0.0085 + inner * 0.005, comb: [0, 1, -0.2] }; }, { from: [0, 0.034, -0.005], detail: round(12) }));
      ear.position.set(side * 0.06, 0.232, -0.012);
      this.ears.push(ear);
      this.head.add(ear);
    }

    /* Arms */
    const glove = (form: Form, from: V3, detail: number) => cloth(look, form, () => LEATHER, { from, detail, gloss: 0.8, folds: 0.4 });
    for (const side of [-1, 1]) {
      const upper = new Group(), fore = new Group(), hand = new Group(), thumb = new Group(), fingers: Arm['fingers'] = [];
      upper.add(cloth(look, melt(0.05, limb([0, 0, 0], [0, -UPPER, 0], 0.064, 0.053), ball(side * -0.012, -0.018, 0, 0.066, 0.056, 0.069)), (_x, y) => blend(YOKE, COAT, ramp(-0.072, -0.078, y)), { from: [0, -UPPER * 0.42, 0], detail: round(16), folds: 1.3 }));
      fore.add(cloth(look, melt(0.02, limb([0, 0, 0], [0, -FORE + 0.02, 0], 0.056, 0.046), ball(0, -FORE + 0.03, 0, 0.05, 0.026, 0.05)), () => COAT, { from: [0, -FORE / 2, 0], detail: round(16), folds: 1.3 }));
      seam(upper, [0.1, 0.14, 0.18, 0.22, 0.26].map((y): V3 => [side * mix(0.0655, 0.056, (y - 0.06) / 0.22), -y, 0.004]), 0.0028);
      hand.add(glove(melt(0.016, ball(0, -0.042, 0.002, 0.0225, 0.05, 0.041), ball(0, -0.004, 0, 0.03, 0.028, 0.032)), [0, -0.034, 0], 9));
      const near = limb([0, 0, 0], [0, -0.036, 0], 0.0128, 0.0118), far = limb([0, 0, 0], [0, -0.03, 0], 0.0118, 0.0098);
      for (let i = 0; i < 4; i++) {
        const root = new Group(), tip = new Group();
        root.add(glove(near, [0, -0.018, 0], 3), tip);
        tip.add(glove(far, [0, -0.015, 0], 3));
        tip.position.y = -0.037;
        root.position.set(0, -0.083 + Math.abs(i - 1.2) * 0.0035, 0.031 - i * 0.0205);
        hand.add(root);
        fingers.push({ root, tip, index: i === 0 });
      }
      thumb.add(glove(melt(0.01, limb([0, 0, 0], [0, -0.034, 0], 0.0155, 0.0135), limb([0, -0.034, 0], [-side * 0.008, -0.062, -0.002], 0.0135, 0.0105)), [0, -0.028, 0], 5));
      thumb.position.set(-side * 0.006, -0.024, 0.032);
      hand.add(thumb);
      hand.position.y = -FORE;
      fore.add(hand);
      this.chest.add(upper, fore);
      const rest = POSES.stand[side < 0 ? 0 : 1]!;
      this.arms.push({ side, upper, fore, hand, fingers, thumb, at: [heavy(rest.at[0]), heavy(rest.at[1]), heavy(rest.at[2])], pole: new Vector3(...rest.elbow), roll: heavy(rest.roll), curl: heavy(rest.curl, 4), index: heavy(rest.index, 4) });
      if (side > 0) {
        // The device is a cuff on his left forearm.
        this.device.position.y = -FORE + 0.062;
        fore.add(this.device);
        put(this.device, new CylinderGeometry(0.0555, 0.0525, 0.07, 32), dark);
        for (const y of [-0.03, 0.03]) put(this.device, new TorusGeometry(0.0545, 0.0032, 8, 40).rotateX(Math.PI / 2), glow, 0, y);
      } else seam(fore, Array.from({ length: 9 }, (_, i): V3 => { const a = (i / 8) * Math.PI * 1.9; return [Math.sin(a) * 0.0515, -FORE + 0.034, Math.cos(a) * 0.0515]; }), 0.0026);

      /* Legs, and the skirt of the coat, one half on each side */
      const thigh = new Group(), shin = new Group(), foot = new Group(), flap = new Group();
      thigh.add(cloth(look, limb([0, 0.02, 0], [0, -THIGH, 0], 0.094, 0.066), () => TROUSER, { from: [0, -THIGH / 2, 0], detail: round(14), folds: 1.4 }));
      shin.add(cloth(look, limb([0, 0, 0], [0, -SHIN * 0.6, 0], 0.066, 0.06), () => TROUSER, { from: [0, -SHIN * 0.3, 0], detail: round(12), folds: 1.6 }));
      const shaft = melt(0.03, limb([0, -SHIN * 0.56, -0.004], [0, -SHIN, 0], 0.066, 0.052), ball(0, -SHIN * 0.5, -0.004, 0.071, 0.02, 0.073));
      shin.add(cloth(look, shaft, () => LEATHER, { from: [0, -SHIN * 0.74, 0], detail: round(14), gloss: 0.75, folds: 0.7 }));
      const boot = melt(0.05, ball(0, -0.012, -0.012, 0.047, 0.066, 0.06), ball(0, -0.056, 0.062, 0.045, 0.034, 0.104));
      foot.add(cloth(look, (x, y, z) => Math.max(boot(x, y, z), -(y + ANKLE - 0.004)), (_x, y) => (y < -ANKLE + 0.02 ? [0.05, 0.055, 0.057] : LEATHER), { from: [0, -0.045, 0.03], detail: round(18), gloss: 0.8, folds: 0.5 }));
      // The front edge is cut straight, from the waist outward to the hem, so the coat stands open over the legs.
      const cone = limb([0, 0.01, -0.004], [side * 0.004, -0.5, -0.016], 0.112, 0.14), edge = (y: number) => mix(-0.047, 0.03, clamp(-y / 0.5)), skirt = press(0.012, (x, y, z) => Math.max(cone(x, y, z), -(y + 0.5)), (x, y, z) => Math.max(side * x - edge(y), -(z + 0.02)));
      flap.add(cloth(look, skirt, (x, y, z, _nx, ny) => (ny < -0.8 || (z > -0.025 && side * x < edge(y) + 0.003) ? VEST : blend(COAT, [0.026, 0.035, 0.04], ramp(-0.1, -0.5, y) * 0.5)), { from: [side * 0.045, -0.26, -0.03], detail: round(32), folds: 1.3 }));
      seam(flap, Array.from({ length: 12 }, (_, i): V3 => { const y = 0.02 - i * 0.0465, x = side * (edge(y) + 0.009); return [x, y, frontOf(skirt, x, y) + 0.002]; }));
      flap.position.set(side * 0.052, 0.01, 0);
      this.hips.add(flap);
      b.add(thigh, shin, foot);
      this.legs.push({ side, planted: new Vector3(), from: new Vector3(), to: new Vector3(), step: -1, time: 0.5, thigh, shin, foot, flap, swing: heavy(0, 4) });
    }

    /* Tail: long, strong and dark at the tip. */
    let parent: Group = this.hips;
    for (let i = 0; i < TAIL; i++) {
      const g = new Group(), k = i / (TAIL - 1), r = mix(0.034, 0.024, k);
      g.add(fur(look, shells, limb([0, 0, 0.006], [0, 0, -0.086], r, mix(0.034, 0.024, Math.min(1, k + 0.1)) - (i === TAIL - 1 ? 0.01 : 0)), () => ({ color: blend(SLATE, COAL, 0.35 + ramp(0.55, 0.85, k) * 0.6), length: 0.016 + 0.014 * ramp(0.6, 1, k), comb: [0, 0, -1] }), { from: [0, 0, -0.042], detail: 6, strand: 0.9 }));
      g.position.set(0, i ? 0 : 0.0, i ? -0.079 : -0.1);
      parent.add(g);
      this.tail.push(g);
      parent = g;
    }

    /* The equipment case he sits on */
    put(this.seat, new RoundedBoxGeometry(0.54, 0.4, 0.36, 3, 0.024), dark, 0, 0.2, 0);
    put(this.seat, new RoundedBoxGeometry(0.555, 0.03, 0.375, 2, 0.01), steel, 0, 0.3, 0);
    for (const x of [-0.16, 0.16]) put(this.seat, new RoundedBoxGeometry(0.05, 0.05, 0.02, 2, 0.006), steel, x, 0.29, 0.186);
    put(this.seat, new RoundedBoxGeometry(0.12, 0.008, 0.006, 1, 0.002), glow, 0, 0.16, 0.181);

    b.add(this.hologram.root);
    this.root.add(this.pool);
    b.traverse((o) => { o.frustumCulled = false; });
  }

  protected arrive(how: string, view: View) {
    const ask = this.ask, side = view.quick && how !== 'wait' ? 0 : how === 'walk-left' ? -1 : how === 'walk-right' ? 1 : 0;
    // He forms out of the light a few steps away and walks to his place.
    this.place((ask.x ?? 0) + side * 0.95, (ask.z ?? 0) - (side ? 0.15 : 0), side ? -side * 1.2 : this.facing(ask));
    this.low.set(ask.crouch ?? 0);
    this.sit.set(ask.sit ?? 0);
    this.tall.set(mix(mix(STAND, 0.5, this.low.value), 0.505, this.sit.value));
    this.open.set(0);
    this.weight = Math.random() < 0.5 ? -0.7 : 0.7;
    const pose = POSES[side ? 'walk' : this.stance(ask, 0)];
    this.arms.forEach((arm, i) => { const r = pose[i]!; r.at.forEach((v, k) => arm.at[k]!.set(v)); arm.pole.set(...r.elbow); arm.roll.set(r.roll); arm.curl.set(r.curl); arm.index.set(r.index); });
    for (const leg of this.legs) { this.home(leg, leg.planted); leg.step = -1; }
  }
  private stance(ask: Direction, moving: number): keyof typeof POSES { return moving > 0.35 ? 'walk' : (ask.crouch ?? 0) > 0.5 ? 'kneel' : (ask.sit ?? 0) > 0.5 ? 'sit' : (ask.pose ?? 'stand'); }
  private facing(ask: Direction) { return clamp((ask.yaw ?? 0) * 0.7, -62, 62) * (Math.PI / 180); }
  private place(x: number, z: number, yaw: number) {
    Object.assign(this.at, { x, z, yaw });
    Object.assign(this.goal, { x, z, yaw });
    this.velocity.set(0, 0, 0);
    this.turning = 0;
  }
  /** Where a foot would like to stand, on the floor. One foot is always a little in front. On one knee they are far apart. */
  private home(leg: Leg, out: Vector3) {
    const c = Math.cos(this.at.yaw), s = Math.sin(this.at.yaw), sit = this.sit.value, low = this.low.value, x = leg.side * (WIDE + sit * 0.035 - low * 0.02), z = mix(mix(leg.side * 0.035, leg.side > 0 ? 0.38 : -0.5, low), 0.4, sit);
    return out.set(this.at.x + x * c + z * s, 0, this.at.z - x * s + z * c);
  }

  act(cue: string) {
    const t = this.time;
    if (cue === 'blink') this.blink.now(t);
    // Whatever he is asked for, he answers with one firm nod.
    else if (t - this.nodded > 1.6) this.nodded = t;
  }
  eyes(out: Vector3) { const s = this.scale; return out.set(this.spot.x + (this.at.x + Math.sin(this.at.yaw) * 0.1) * s, this.floor + (this.tall.value + 0.7) * s, 0); }

  /** One step after the other, slow and long. The foot that is furthest behind goes next, and only when the other one stands. */
  private walk(dt: number) {
    const { at, goal } = this, dx = goal.x - at.x, dz = goal.z - at.z, far = Math.hypot(dx, dz), heading = far > 0.16 ? Math.atan2(dx, dz) : goal.yaw;
    const off = Math.atan2(Math.sin(heading - at.yaw), Math.cos(heading - at.yaw));
    this.turning += (clamp(off * 1.7, -1.25, 1.25) - this.turning) * follow(3.2, dt);
    at.yaw += this.turning * dt;
    const pace = far > 0.015 ? Math.min(goal.pace, far * 1.5) * Math.max(0, Math.cos(off)) ** 2 : 0, want = v1.set(Math.sin(at.yaw) * pace, 0, Math.cos(at.yaw) * pace);
    if (far < 0.16) want.set(dx * 1.3, 0, dz * 1.3);
    this.velocity.lerp(want, follow(3, dt));
    at.x += this.velocity.x * dt;
    at.z += this.velocity.z * dt;
    const speed = this.velocity.length(), [a, b] = this.legs as [Leg, Leg];
    for (const leg of this.legs) if (leg.step >= 0) { leg.step += dt / leg.time; if (leg.step >= 1) { leg.planted.copy(leg.to); leg.step = -1; } }
    if (a.step < 0 && b.step < 0) {
      const sa = this.home(a, v2).distanceTo(a.planted), sb = this.home(b, v2).distanceTo(b.planted), leg = sa > sb ? a : b;
      if (Math.max(sa, sb) > (speed > 0.1 ? 0.15 : 0.05)) {
        leg.step = 0;
        leg.time = clamp(0.72 - speed * 0.35, 0.46, 0.72);
        leg.from.copy(leg.planted);
        this.home(leg, leg.to).addScaledVector(this.velocity, leg.time + 0.24);
      }
    }
    return speed;
  }

  perform(ask: Direction, view: View) {
    const { dt } = view, w = this.whims, p = this.phase;
    this.begin(view, ask);
    const t = this.time, alive = !this.arriving;
    if (this.here > 0.3) Object.assign(this.goal, { x: ask.x ?? 0, z: ask.z ?? 0, yaw: this.facing(ask), pace: (ask.pace ?? 0.85) * 0.66 });
    const speed = this.here > 0.3 ? this.walk(dt) : 0, moving = clamp(speed * 2.2 - 0.1), calm = 1 - moving, pose = this.stance(ask, moving);
    if (alive) {
      if (w.ear.due(t)) this.flick = { at: t, side: Math.random() < 0.5 ? 0 : 1 };
      if (w.shift.due(t)) this.weight = -Math.sign(this.weight) * between(0.6, 1);
      if (w.tail.due(t)) this.sweep = { from: t, power: between(0.7, 1.1) * (Math.random() < 0.5 ? -1 : 1) };
      if (pose === 'read' && w.data.due(t)) this.reading = { until: t + between(2.8, 5), x: between(-0.1, 0.3) };
    }
    const low = this.low.to(moving > 0.3 ? 0 : (ask.crouch ?? 0), dt), sit = this.sit.to(moving > 0.3 ? 0 : (ask.sit ?? 0), dt);

    /* The eyes go first, then the head, then the shoulders. They rest on one thing for a long time: the visitor, then the data. */
    const data = pose === 'read' && t < this.reading.until, see = this.attend(ask, view), face = this.at.yaw;
    const gx = data ? this.reading.x : see.x - face * 0.75, gy = data ? -0.62 : see.y * 0.8;
    this.pupils.x += (clamp(gx, -1, 1) - this.pupils.x) * follow(9, dt);
    this.pupils.y += (gy - this.pupils.y) * follow(9, dt);
    const n = t - this.nodded, firm = n < 0.42 ? ramp(0, 0.42, n) : 1 - ramp(0.55, 1.25, n);
    const turn = this.turn.to(clamp(gx * 0.66 + this.turning * 0.2, -0.8, 0.8), dt), nod = this.nod.to(clamp(-gy * 0.4 - low * 0.1, -0.2, 0.42), dt) + firm * 0.17;
    const twist = this.twist.to(turn * 0.3 * calm, dt);

    /* Hips: his weight rests on one leg and changes sides slowly. */
    let swing = 0, rise = 0;
    for (const leg of this.legs) if (leg.step >= 0) { const k = Math.sin(Math.PI * leg.step); swing += k * -leg.side; rise += k; }
    this.stride += (swing - this.stride) * follow(6, dt);
    this.breath += dt * (1.15 + wander(t * 0.17 + p, 4) * 0.2 + moving * 0.5);
    const b01 = Math.sin(this.breath) * 0.5 + 0.5, breath = b01 * b01 * (3 - 2 * b01), easy = calm * (1 - low) * (1 - sit);
    const lean = this.lean.to(this.weight * 0.8 * easy + this.stride * moving * 0.8, dt);
    const high = this.tall.to(mix(mix(STAND, 0.5, low), 0.505, sit) + rise * moving * 0.016 - Math.abs(lean) * 0.008, dt), pitch = this.pitch.to(low * 0.2 + sit * 0.24 + moving * 0.06 + (pose === 'read' ? 0.02 : 0), dt);
    this.hips.position.set(lean * 0.032, high, -sit * 0.03);
    this.hips.rotation.set(0, twist * 0.35 - this.stride * moving * 0.1, lean * 0.035);
    this.chest.rotation.set(pitch + breath * 0.008 - 0.02, twist * 0.65 + this.stride * moving * 0.12, lean * -0.05);
    this.chest.scale.set(1 + breath * 0.007, 1 + breath * 0.003, 1 + breath * 0.014);
    this.head.rotation.set(nod - pitch * 0.85 - 0.035, turn - twist, lean * 0.016, 'YXZ');
    this.head.position.set(NECK[0], NECK[1], NECK[2] + pitch * 0.05);

    /* Narrow, steady eyes under a heavy lid. */
    const shut = this.blink.at(t);
    this.eyeballs.forEach((eye, i) => {
      const side = i ? 1 : -1;
      eye.set(clamp(this.pupils.x * 0.5 - turn * 0.5, -0.4, 0.4) - side * 0.12, clamp(this.pupils.y * 0.35 + nod * 0.35, -0.24, 0.2) - 0.04, Math.max(shut, data ? 0.64 : 0.58), 0.5, side * 0.32);
    });
    /* One ear at a time, rarely. */
    this.ears.forEach((ear, i) => {
      const side = i ? 1 : -1, since = t - this.flick.at, kick = this.flick.side === i && since < 0.5 ? Math.sin(ramp(0, 0.5, since) * Math.PI) : 0;
      ear.rotation.set(-0.16 - kick * 0.1, side * (0.32 + kick * 0.4), -side * (0.24 + kick * 0.12));
    });

    /* Tail: one slow sweep now and then, and the tip arrives last. */
    const s = t - this.sweep.from, push = s < 2.6 ? Math.sin((s / 2.6) * Math.PI) * this.sweep.power : 0, down = mix(mix(-1.08, -0.42, low), -0.3, sit);
    let sx = 0, sy = push * 0.15 + wander(t * 0.2 + p, 4) * 0.04 - this.turning * 0.1 - this.stride * 0.03;
    this.links.forEach((link, i) => {
      const k = i / (TAIL - 1);
      sx = link.x.to(sx, dt);
      sy = link.y.to(sy, dt);
      this.tail[i]!.rotation.set((i === 0 ? down : mix(0.015, 0.24, ramp(0.2, 0.85, k)) * (1 - low * 0.5 - sit * 0.75)) + sx, sy * (0.6 + k * 0.8), 0);
    });

    /* Arms: two joints worked out from where the hands want to be. */
    const to = POSES[pose], tap = pose === 'read' || pose === 'kneel' || pose === 'check' ? wander(t * 0.8 + p, 2) : 0;
    this.arms.forEach((arm, i) => {
      const r = to[i]!, march = this.stride * arm.side * moving;
      v1.set(arm.at[0].to(r.at[0], dt), arm.at[1].to(r.at[1] + (i ? 0 : tap * 0.014), dt), arm.at[2].to(r.at[2] + march * 0.2 + (i ? 0 : tap * 0.012), dt)).y += breath * 0.004;
      arm.pole.lerp(v2.set(...r.elbow), follow(2.6, dt));
      this.bones(v2.set(arm.side * SHOULDER[0], SHOULDER[1] + breath * 0.003, SHOULDER[2]), v1, UPPER, FORE, v3.copy(arm.pole).normalize(), arm.upper, arm.fore);
      arm.hand.rotation.set(0, arm.roll.to(r.roll, dt), 0);
      const curl = arm.curl.to(r.curl, dt), index = arm.index.to(r.index, dt);
      arm.fingers.forEach((f, k) => { const c = f.index ? index : curl + k * 0.05; f.root.rotation.z = -arm.side * c * 0.85; f.tip.rotation.z = -arm.side * c * 1.05; });
      arm.thumb.rotation.set(-0.5 + curl * 0.28, 0, -arm.side * (0.15 + curl * 0.3));
    });
    const there = ramp(0.6, 0.95, this.here), seated = ramp(0.25, 0.85, sit);
    for (const m of this.solid) m.visible = there > 0.01;
    this.device.scale.setScalar(Math.max(0.001, there));
    this.seat.visible = seated * there > 0.01;
    this.seat.scale.set(1, Math.max(0.001, seated * there), 1);

    /* Where he stands on the page. He is seen from a little below, so he leans away from the eye. */
    const k = this.scale, body = this.body3;
    body.scale.setScalar(k);
    body.position.set(this.spot.x + this.at.x * k, this.floor + (ask.y ?? 0) * k, this.at.z * k);
    body.rotation.set(-0.075, face, 0);
    this.seat.position.set(0, 0, -0.05);
    this.hips.updateMatrix();
    for (const leg of this.legs) this.stand(leg, sit, low, dt);
    body.updateMatrixWorld(true);
    this.look.uPull.value.set(-this.velocity.x * 0.02, 0, 0);

    const on = this.open.to(pose === 'read' && alive ? 1 : 0, dt);
    this.hologram.root.position.copy(body.worldToLocal(v1.setFromMatrixPosition(this.device.matrixWorld))).add(v2.set(0, 0.05, 0.02));
    this.hologram.root.rotation.y = -face * 0.85;
    this.hologram.update(t, dt, clamp(on) * ramp(0.75, 1, this.here), data ? 1 : 0, this.look, k);

    const ground = this.here * this.grounding(view), depth = low * 0.2;
    this.shadow.position.set(body.position.x, this.floor, body.position.z);
    this.shadow.rotation.set(-Math.PI / 2, 0, 0);
    this.shadow.scale.set(k * (0.5 + depth), k * (0.34 + depth), 1);
    this.shadow.material.uniforms.uPower!.value = 0.92 * ground;
    this.pool.position.set(body.position.x, this.floor - 0.5, body.position.z);
    this.pool.scale.set(k * 0.8, 1, k * 0.95);
    this.pool.material.uniforms.uPower!.value = 0.3 * ground * ground * clamp(this.look.uRim.value, 0.25, 1.2);
    this.end();
  }
  override reflect(on: boolean) { super.reflect(on); this.pool.visible = !on; }

  /** Places two bones between a joint and a goal. `pole` is where the middle joint points. */
  private bones(from: Vector3, to: Vector3, a: number, b: number, pole: Vector3, first: Group, second: Group) {
    const way = v4.subVectors(to, from), long = clamp(way.length(), 0.02, a + b - 0.002);
    way.normalize();
    const bend = (a * a + long * long - b * b) / (2 * a * long), out = Math.sqrt(Math.max(0, 1 - bend * bend)) * a;
    v5.copy(pole).addScaledVector(way, -pole.dot(way)).normalize();
    const joint = v6.copy(from).addScaledVector(way, bend * a).addScaledVector(v5, out), end = v7.copy(from).addScaledVector(way, long);
    this.aim(first, from, joint);
    this.aim(second, joint, end);
    to.copy(end);
  }
  /** Turns a limb so that it hangs from one point to another, its front toward the front of the body. */
  private aim(g: Group, from: Vector3, to: Vector3) {
    y3.subVectors(from, to).normalize();
    z3.set(0, 0, 1).addScaledVector(y3, -y3.z);
    if (z3.lengthSq() < 0.02) z3.set(0, 1, 0).addScaledVector(y3, -y3.y);
    z3.normalize();
    g.position.copy(from);
    g.quaternion.setFromRotationMatrix(m4.makeBasis(x3.crossVectors(y3, z3), y3, z3));
  }
  private stand(leg: Leg, sit: number, low: number, dt: number) {
    const c = Math.cos(this.at.yaw), s = Math.sin(this.at.yaw), k = leg.step, spot = v1.copy(leg.planted), back = leg.side < 0 ? low : 0;
    if (k >= 0) { spot.lerpVectors(leg.from, leg.to, ramp(0, 1, k)); spot.y = Math.sin(Math.PI * k ** 0.9) * (0.035 + this.velocity.length() * 0.06); }
    const x = spot.x - this.at.x, z = spot.z - this.at.z;
    const ankle = v8.set(x * c - z * s, spot.y + ANKLE + back * 0.035, x * s + z * c), hip = v9.set(leg.side * HIP[0], HIP[1], HIP[2]).applyMatrix4(this.hips.matrix);
    this.bones(hip, ankle, THIGH, SHIN, v3.set(leg.side * (0.12 + sit * 0.25), mix(0.1, -1.1, back) + sit * 0.6, mix(1, 0.7, back)).normalize(), leg.thigh, leg.shin);
    leg.foot.position.copy(ankle);
    leg.foot.rotation.set(back * 1.05 + (k >= 0 ? Math.sin(Math.PI * k) * 0.32 : 0), leg.side * mix(0.2, 0.06, low), 0);
    // The coat follows the leg under it, a little late.
    const lift = Math.atan2(v6.z - hip.z, hip.y - v6.y);
    const fold = leg.swing.to(clamp(lift * 0.82, -0.5, 1.45), dt);
    leg.flap.rotation.set(-fold, 0, leg.side * (0.02 + Math.max(0, lift) * 0.05));
    leg.flap.scale.set(1, 1 - 0.32 * clamp(fold / 1.2), 1);
  }
}

/** Light on the floor around his feet, so he stands and never floats. */
function lightPool() {
  const mesh = new Mesh(new PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new ShaderMaterial({
    transparent: true, depthWrite: false, premultipliedAlpha: true, blending: AdditiveBlending, uniforms: { uPower: { value: 0 } },
    vertexShader: 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vP; uniform float uPower; void main() { float d = length(vP), a = uPower * exp(-d * d * 3.2) * smoothstep(1.0, 0.5, d); gl_FragColor = vec4(${TURQ} * a, 0.0); }`,
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = -2;
  return mesh;
}
const m4 = new Matrix4();
const v1 = new Vector3(), v2 = new Vector3(), v3 = new Vector3(), v4 = new Vector3(), v5 = new Vector3(), v6 = new Vector3(), v7 = new Vector3(), v8 = new Vector3(), v9 = new Vector3(), x3 = new Vector3(), y3 = new Vector3(), z3 = new Vector3();
