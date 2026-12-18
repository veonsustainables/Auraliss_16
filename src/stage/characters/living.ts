/** What Ayam and Zyren have in common: they notice things, they arrive in motes of light, and nothing they do repeats exactly. */
import { Group, Vector3 } from 'three';
import { Actor, type View } from '../actor';
import { clamp, follow, wander } from '../shared/motion';
import { mood, watching, type ActorName, type Direction } from '../score';
import { makeMotes, type BodyLook } from './fur';

export const between = (a: number, b: number) => a + Math.random() * (b - a);
/** 0 at a, 1 at b, soft at both ends. Also works when a is larger than b. */
export const ramp = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Something that happens now and then, never in a rhythm. */
export class Whim {
  private next: number;
  constructor(private least: number, private most: number, first = between(least, most)) { this.next = first; }
  due(t: number) { if (t < this.next) return false; this.next = t + between(this.least, this.most); return true; }
  wait(t: number, seconds: number) { this.next = Math.max(this.next, t + seconds); }
}

/** Blinks: quick to close, slower to open, sometimes two in a row. */
export class Blink {
  private whim: Whim;
  private start = -9;
  private again = 0;
  private slow = 1;
  /** `calm`: 1 is usual. Higher blinks less often and more slowly. */
  constructor(private calm = 1) { this.whim = new Whim(2 * calm, 6 * calm); }
  now(t: number, slow = this.calm) { this.start = t; this.slow = slow; this.again = Math.random() < 0.22 ? t + 0.3 * slow : 0; }
  at(t: number) {
    if (this.whim.due(t)) this.now(t, (Math.random() < 0.14 ? 2.6 : between(0.9, 1.15)) * this.calm);
    if (this.again && t > this.again) { this.start = this.again; this.again = 0; }
    const k = (t - this.start) / this.slow;
    return k < 0.075 ? ramp(0, 0.075, k) : k < 0.11 ? 1 : 1 - ramp(0.11, 0.29, k);
  }
}

export abstract class Living extends Actor {
  /** Everything that turns and walks, in metres. */
  readonly body3 = new Group();
  private motes: ReturnType<typeof makeMotes>;
  private scattered = false;
  protected time = 0;
  /** So that no two visits move alike. */
  protected readonly phase = between(0, 100);
  /** 0: light motes. 1: all there. */
  protected here = 0;
  private lastDark = 1;
  private gone = false;
  /** Where the eyes go, from -1 to 1: to the right and up. */
  protected readonly eye = { x: 0, y: 0 };
  private glance = { until: 0, x: 0, y: 0, whim: new Whim(5, 11, between(2.5, 5)) };
  private mouse = { x: 0, y: 0, at: -99 };

  constructor(name: ActorName, readonly look: BodyLook, height: number, width: number, motes: number) {
    super(name, [look], height, width);
    this.motes = makeMotes(look, motes);
    this.root.add(this.body3);
    this.body3.add(this.motes.points);
  }

  /** True while the light has not yet become a body. */
  protected get arriving() { return this.here < 0.62; }
  enter(how: string, view: View) {
    this.here = view.quick && how !== 'wait' ? 1 : 0;
    this.gone = false;
    this.scattered = false;
    this.arrive(how === 'wait' ? 'here' : how, view);
  }
  protected abstract arrive(how: string, view: View): void;

  /** Time, light and presence. Every performance begins with it. */
  protected begin(view: View, ask: Direction) {
    const { dt, air, W, H } = view, u = this.look;
    this.time += dt;
    u.uTime.value = this.time;
    u.uMotePixels.value = view.ratio;
    // On the way to another page the body lets go of its light first.
    if (mood.dark > this.lastDark + 0.004 && mood.dark > 0.05) this.gone = true;
    this.lastDark = mood.dark;
    if (this.gone) this.here = Math.max(0, this.here - dt / 0.5);
    else if ((ask.away ?? 0) > 0.5) this.here = Math.max(0, this.here - dt / 0.9);
    else if (mood.dark < 0.6) this.here = Math.min(1, this.here + dt / 1.7);
    u.uGather.value = this.here;
    this.motes.points.visible = this.here < 0.999;
    u.uKey.value += (clamp(0.5 + air.key * 0.5, 0.7, 1.15) - u.uKey.value) * follow(3, dt);
    u.uRim.value += (air.rim * (ask.light ?? 1) - u.uRim.value) * follow(3, dt);
    // The edge light comes from one side, the same for both of them, and leans a little toward the aura of the section.
    const dy = air.auraY * H - (this.floor + this.height * this.scale * 0.6), lean = clamp((air.auraX * W * 0.5 - this.spot.x) / (W * 0.5), -1, 1);
    u.uFrom.value.set(0.86 + lean * 0.12, 0.26 + clamp(dy / H) * 0.2, -0.42).normalize();
    // A strand is never thinner than about two drawn pixels.
    u.uStrand.value = 0.0056 * Math.max(1, 1.9 / (0.0056 * this.scale * view.ratio));
  }
  /** After the pose is set: the motes take their places on it, once. */
  protected end() {
    const b = this.body3;
    this.look.uRoot.value.set(b.position.x, this.floor, b.position.z);
    if (!this.scattered) { this.scattered = true; this.motes.scatter(b); }
  }

  /** Near the height of the eye the floor is seen from its edge, and a shadow on it would be a line. */
  protected grounding(view: View) { return ramp(0.02, 0.2, -this.floor / view.H); }

  private toward(x: number, y: number, view: View) {
    const e = this.eyes(from3);
    return { x: clamp((x - view.W / 2 - e.x) / (view.W * 0.42), -1, 1), y: clamp((view.H / 2 - y - e.y) / (view.H * 0.5), -1, 1) };
  }
  private toElement(el: Element | null, view: View) {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return r.height && r.bottom > 0 && r.top < view.H ? this.toward(r.left + r.width / 2, r.top + r.height / 2, view) : null;
  }

  /**
   * What they look at. The scene decides in general. The cursor draws their eyes when it moves, and now and then
   * they glance at the heading you are reading, or at each other, and then look back.
   */
  protected attend(ask: Direction, view: View) {
    const t = this.time, e = this.eye, m = this.mouse, g = this.glance, look = ask.look ?? 'cursor', field = watching();
    if (Math.hypot(view.pointer.x - m.x, view.pointer.y - m.y) > 14) Object.assign(m, { x: view.pointer.x, y: view.pointer.y, at: t });
    const other = view.actors.get(this.name === 'zyren' ? 'ayam' : 'zyren');
    const toOther = () => { if (!other?.visible) return null; const p = other.eyes(from3), x = p.x, y = p.y; return this.toward(x + view.W / 2, view.H / 2 - y, view); };
    let goal = { x: wander(t * 0.23 + this.phase, 3) * 0.22, y: wander(t * 0.19 + this.phase, 8) * 0.14 };
    if (look === 'other') goal = toOther() ?? goal;
    else if (look !== 'cursor' && look !== 'ahead') goal = this.toElement(document.querySelector(look), view) ?? goal;
    else if (look === 'cursor' && view.pointer.on > 0.3 && t - m.at < 3.5) goal = this.toward(view.pointer.x, view.pointer.y, view);
    if (field) { goal = this.toElement(field, view) ?? goal; g.until = 0; }
    else if (t < g.until) goal = g;
    else if (g.whim.due(t)) {
      let best: Element | null = null, near = view.H * 0.42;
      for (const el of document.querySelectorAll('main :is(h1, h2, h3)')) { const r = el.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - view.H * 0.48); if (r.height && d < near) { near = d; best = el; } }
      const to = (Math.random() < 0.35 && toOther()) || this.toElement(best, view);
      if (to) Object.assign(g, to, { until: t + between(1, 2.3) });
    }
    e.x = goal.x;
    e.y = goal.y;
    return e;
  }
  protected override get turned() { return this.body3; }
}
const from3 = new Vector3();
