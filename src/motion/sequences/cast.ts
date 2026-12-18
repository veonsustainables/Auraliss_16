/** Products, Ayam, Zyren and Agents. */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { cue, direct } from '../../stage/score';
import { ease, time } from '../tokens';
import { alive, all, atEnd, mix, onPhone, part, scrub, settle, show, soft, trace } from './kit';

/** Every line is said once, runs across, and the other one reacts. */
export function talk(el: HTMLElement) {
  all(el, 'li').forEach((li) => {
    const right = li.dataset.who === 'zyren', words = li.querySelector('p')!, line = li.querySelector<SVGPathElement>('path')!, spark = li.querySelector<HTMLElement>('i')!, state = { k: 0 }, svg = li.querySelector('svg')!;
    const draw = () => { trace(line, state.k); spark.style.transform = `translateX(${(right ? 1 - state.k : state.k) * svg.clientWidth - 5}px)`; spark.style.opacity = state.k > 0.01 && state.k < 0.99 ? '1' : '0'; };
    draw();
    atEnd(() => { state.k = 1; draw(); });
    gsap.set(words, { opacity: 0, x: right ? 26 : -26 });
    const tl = gsap.timeline({ paused: true, onStart: () => cue(right ? 'zyren' : 'ayam', right ? 'nod' : 'blink') })
      .to(words, { opacity: 1, x: 0, duration: time.reveal, ease: ease.settle })
      .to(state, { k: 1, duration: 0.9, ease: ease.move, onUpdate: draw, onComplete: () => cue(right ? 'ayam' : 'zyren', right ? 'nod' : 'blink') }, 0.3);
    ScrollTrigger.create({ trigger: li, start: 'top 70%', once: true, onEnter: () => tl.play() });
  });
}

export function orbits(el: HTMLElement) {
  const systems = all(el, '.system').map((s, n) => ({ s, way: n ? 1 : -1, words: all(s, 'li'), rings: all(s, '.ring'), core: s.querySelector<HTMLElement>('.core')! })), sky = el.querySelector<HTMLElement>('.sky')!;
  atEnd(() => systems.forEach((q) => { q.s.style.transform = ''; [...q.words, ...q.rings, q.core].forEach((e) => { e.style.transform = ''; e.style.opacity = ''; }); }));
  let p = 0, unit = 80, turn = 0;
  const measure = () => { unit = Math.min(innerWidth * (onPhone() ? 0.115 : 0.084), innerHeight * (onPhone() ? 0.07 : 0.105)); };
  const draw = () => {
    const near = soft(part(p, 0.18, 0.82));
    for (const q of systems) {
      q.s.style.transform = `translateX(${(q.way * mix(sky.clientWidth / unit / 3.4, 1.15, near) * unit).toFixed(1)}px)`;
      q.core.style.opacity = String(soft(part(p, 0, 0.12)));
      q.rings.forEach((r, i) => { const k = settle(part(p, 0.02 + i * 0.05, 0.3 + i * 0.05)); r.style.opacity = String(k); r.style.transform = `scale(${mix(0.4, 1, k).toFixed(3)})`; });
      q.words.forEach((w, i) => {
        const r = unit * (1.45 + i * 0.88), a = turn * q.way * (1.15 - i * 0.26) + i * 2.3 + (q.way > 0 ? 0.6 : 3.4) + p * 3.2 * q.way, x = Math.cos(a) * r, y = Math.sin(a) * r * 0.55, t = q.way * 0.279;
        w.style.transform = `translate(${(x * Math.cos(t) - y * Math.sin(t)).toFixed(1)}px, ${(x * Math.sin(t) + y * Math.cos(t)).toFixed(1)}px) scale(${(0.94 + 0.1 * Math.sin(a)).toFixed(3)})`;
        w.style.opacity = String(settle(part(p, 0.1 + i * 0.05, 0.36 + i * 0.05)) * (0.72 + 0.28 * Math.sin(a)));
      });
    }
  };
  measure();
  ScrollTrigger.addEventListener('refreshInit', measure);
  atEnd(() => ScrollTrigger.removeEventListener('refreshInit', measure));
  scrub(el, (v) => { p = v; draw(); });
  alive(el, (_t, dt) => { turn += dt * 0.22; draw(); });
}

export function measure(el: HTMLElement) {
  const groups = all<SVGGElement>(el, '[data-dimension]'), labels = all(el, '.label'), svg = el.querySelector('svg')!;
  // The same machine stands open in the section above. Here it is closed and seen from the side.
  ScrollTrigger.create({ trigger: el, start: 'top 96%', onEnter: () => direct('motor', { apart: 0, yaw: -4, focus: 0 }), onLeaveBack: () => direct('motor', { apart: 1, yaw: -20 }) });
  atEnd(() => groups.forEach((g) => all<SVGElement>(g, '.tip').forEach((t) => { t.style.opacity = ''; })));
  scrub(svg, (p) => groups.forEach((g, i) => {
    const a = 0.08 + i * 0.26, lead = settle(part(p, a, a + 0.2)), line = settle(part(p, a + 0.1, a + 0.36)), end = part(p, a + 0.2, a + 0.28);
    all<SVGPathElement>(g, '.lead-line').forEach((l) => trace(l, lead));
    all<SVGPathElement>(g, '.half').forEach((l) => trace(l, line));
    all<SVGElement>(g, '.tip').forEach((t) => { t.style.opacity = String(end); });
    show(labels[i]!, soft(part(p, a + 0.16, a + 0.3)), 0);
  }), { from: 'top 70%', to: 'center 46%' });
}

export function tree(el: HTMLElement) {
  // Further up he sits. Here he stands beside the list.
  ScrollTrigger.create({ trigger: el, start: 'top bottom', onEnter: () => direct('ayam', { sit: 0, crouch: 0, zoom: 1, yaw: 34, pose: 'check', look: '#parts-tree' }), onLeaveBack: () => direct('ayam', { sit: 1, yaw: -22, look: 'cursor' }) });
  const nodes = all(el, '[data-node]'), lines = all(el, '[data-line]'), box = el.querySelector<HTMLElement>('.tree')!, second = el.querySelectorAll<HTMLElement>('.tree > ul > li');
  // The second branch reaches back to the first one, however tall the list between them is.
  const reach = () => { if (second[0] && second[1]) box.style.setProperty('--up', `${second[1].offsetTop - second[0].offsetTop - 28}px`); };
  reach();
  ScrollTrigger.addEventListener('refresh', reach);
  atEnd(() => { ScrollTrigger.removeEventListener('refresh', reach); [...nodes, ...lines].forEach((n) => { n.style.clipPath = ''; n.style.opacity = ''; n.style.transform = ''; }); });
  let told = false;
  scrub(box, (p) => {
    nodes.forEach((n, i) => { const k = settle(part(p, 0.04 + i * 0.08, 0.2 + i * 0.08)); n.style.opacity = String(Math.min(1, k * 1.4)); n.style.transform = k >= 1 ? '' : `translateX(${((1 - k) * -16).toFixed(1)}px)`; });
    // First down, then across.
    lines.forEach((l, i) => { const k = soft(part(p, 0.07 + i * 0.085, 0.17 + i * 0.085)), down = Math.min(1, k * 2), across = Math.max(0, k * 2 - 1); l.style.clipPath = k >= 1 ? '' : `inset(-2px ${(100 - Math.max(8, across * 100)).toFixed(0)}% ${(100 - down * 100).toFixed(0)}% -2px)`; });
    if (p > 0.97 && !told) { told = true; cue('ayam', 'nod'); direct('ayam', { pose: 'cross' }); }
    if (p < 0.5) told = false;
  }, { from: 'top 72%', to: 'bottom 72%' });
}

/** The wheel follows the scroll only a little. At each third it jumps to the next role and springs into place. */
export function dial(el: HTMLElement) {
  const wheel = el.querySelector<SVGGElement>('.wheel')!, bolt = el.querySelector<SVGPathElement>('.bolt')!, rows = all(el, 'li'), names = all(el, '.centre span'), parts = all<SVGElement>(el, '.segment'), turn = { a: 60 };
  let now = -1;
  const draw = () => { wheel.style.transform = `rotate(${turn.a.toFixed(2)}deg)`; };
  atEnd(() => { gsap.killTweensOf([turn, bolt]); turn.a = -240; draw(); bolt.style.transform = ''; [rows, names, parts].forEach((l) => l.forEach((n, i) => n.toggleAttribute(l === parts ? 'data-on' : 'data-active', i === 2))); });
  draw();
  ScrollTrigger.create({
    trigger: el, start: 'top 12%', end: 'bottom bottom',
    onUpdate: (s) => {
      const i = Math.min(2, Math.floor(s.progress * 3.05));
      if (i === now) return;
      now = i;
      gsap.timeline({ overwrite: true })
        .to(bolt, { y: -16, duration: time.react, ease: 'power2.out' }, 0)
        .to(turn, { a: -120 * i, duration: onPhone() ? 0.8 : 1.15, ease: 'back.out(1.5)', onUpdate: draw, overwrite: true }, 0.06)
        .to(bolt, { y: 0, duration: 0.28, ease: 'back.out(3)' }, 0.72)
        .add(() => parts.forEach((n, k) => n.toggleAttribute('data-on', k === now)), 0.72);
      parts.forEach((n) => n.removeAttribute('data-on'));
      rows.forEach((n, k) => n.toggleAttribute('data-active', k === i));
      names.forEach((n, k) => n.toggleAttribute('data-active', k === i));
    },
  });
  [rows, names].forEach((l) => l.forEach((n) => n.removeAttribute('data-active')));
  parts.forEach((n) => n.removeAttribute('data-on'));
}

export function gates(el: HTMLElement) {
  const way = el.querySelector<HTMLElement>('.way')!, items = all(el, 'li'), parcel = el.querySelector<HTMLElement>('.parcel')!, small = onPhone(), axis = small ? 'scaleX' : 'scaleY';
  atEnd(() => { way.style.removeProperty('--run'); parcel.style.opacity = ''; items.forEach((g) => { g.dataset.open = ''; all(g, 'b').forEach((b) => { b.style.transform = ''; }); }); });
  scrub(el, (p) => {
    // It stops before each gate, waits until it opens, and goes on. Your gate takes longest.
    const k = part(p, 0.06, 0.94) * 4, i = Math.min(3, Math.floor(k)), f = k >= 4 ? 1 : k - i, hold = i === 3 ? 0.72 : 0.45, at = [0.125, 0.375, 0.625, 0.875][i]!, before = i ? at - 0.25 + 0.06 : 0, run = f < 0.3 ? mix(before, at - 0.06, soft(f / 0.3)) : f < hold + 0.12 ? at - 0.06 : mix(at - 0.06, i === 3 ? 1 : at + 0.06, soft(part(f, hold + 0.12, 1)));
    way.style.setProperty('--run', run.toFixed(4));
    parcel.style.opacity = String(Math.min(1, p * 25));
    parcel.style.transform = small ? `translateY(${run * way.clientHeight}px)` : `translateX(${run * way.clientWidth}px)`;
    items.forEach((g, n) => {
      const open = n < i ? 1 : n > i ? 0 : settle(part(f, hold - 0.1, hold + 0.22));
      g.toggleAttribute('data-open', open > 0.5);
      all(g, 'b').forEach((b) => { b.style.transform = `${axis}(${mix(1, 0.12, open).toFixed(3)})`; });
    });
  });
}

/** Four words fly from the sentence to their places in the tool. Places are measured again whenever the page is. */
export function sentence(el: HTMLElement) {
  const words = all(el, '[data-word]'), slots = new Map(all(el, '[data-slot]').map((s) => [Number(s.dataset.slot), s])), frame = el.querySelector<HTMLElement>('.frame-line')!, rest = all(el, '.tool u, .digits s, .press'), tool = el.querySelector<HTMLElement>('.tool')!;
  let jump: { dx: number; dy: number; size: number }[] = [], p = 0;
  const clear = () => { words.forEach((w) => { w.style.transform = ''; w.style.opacity = ''; }); slots.forEach((s) => { s.style.opacity = ''; }); rest.forEach((r) => { r.style.opacity = ''; }); frame.style.clipPath = ''; tool.style.background = ''; };
  const measure = () => {
    words.forEach((w) => { w.style.transform = ''; });
    jump = words.map((w, i) => { const s = slots.get(i); if (!s) return { dx: 0, dy: -30, size: 1 }; const a = w.getBoundingClientRect(), b = s.getBoundingClientRect(), size = parseFloat(getComputedStyle(s).fontSize) / parseFloat(getComputedStyle(w).fontSize); return { dx: b.left - a.left, dy: b.top + b.height / 2 - (a.top + a.height / 2), size }; });
  };
  const draw = () => {
    frame.style.clipPath = `inset(0 ${(100 - 100 * soft(part(p, 0.18, 0.5))).toFixed(1)}% 0 0)`;
    tool.style.background = `rgb(0 0 0 / ${(0.62 * part(p, 0.2, 0.5)).toFixed(2)})`;
    words.forEach((w, i) => {
      const slot = slots.get(i), j = jump[i]!, k = soft(part(p, 0.26 + i * 0.05, 0.62 + i * 0.05));
      w.style.transformOrigin = '0 50%';
      // A soft arc, so the words never cross in one line.
      w.style.transform = slot ? `translate(${(j.dx * k).toFixed(1)}px, ${(j.dy * k - Math.sin(k * Math.PI) * 46).toFixed(1)}px) scale(${mix(1, j.size, k).toFixed(3)})` : `translateY(${(-30 * k).toFixed(1)}px)`;
      w.style.opacity = String(slot ? (k >= 1 ? 0 : 1) : 1 - k);
      if (slot) slot.style.opacity = k >= 1 ? '1' : '0';
    });
    rest.forEach((r, i) => { r.style.opacity = String(soft(part(p, 0.6 + i * 0.03, 0.74 + i * 0.03))); });
  };
  measure();
  ScrollTrigger.addEventListener('refresh', measure);
  atEnd(() => ScrollTrigger.removeEventListener('refresh', measure));
  scrub(el, (v) => { p = v; draw(); });
  // At the end of the scroll the sentence has become the tool. Without motion both are shown.
  atEnd(clear);
}

export function signal(el: HTMLElement) {
  const field = el.querySelector<HTMLElement>('.field')!, bars = all(field, 'i').map((b, i, l) => ({ b, h: Number(b.dataset.h), one: b.hasAttribute('data-one'), x: i / l.length, rest: b.style.getPropertyValue('--h') })), here = field.querySelector<HTMLElement>('.here')!;
  let p = 0;
  atEnd(() => bars.forEach((q) => { q.b.style.setProperty('--h', q.rest); q.b.style.background = ''; q.b.style.boxShadow = ''; }));
  const draw = (t: number) => {
    const found = soft(part(p, 0.62, 0.85));
    for (const q of bars) {
      const quiet = soft(part(p, 0.12 + Math.abs(q.x - 0.68) * -0.3 + 0.2, 0.42 + Math.abs(q.x - 0.68) * -0.3 + 0.2)), loud = q.h * (0.72 + 0.28 * Math.sin(t * (2.1 + q.h * 5) + q.x * 60));
      q.b.style.setProperty('--h', (q.one ? mix(0.55 + 0.1 * Math.sin(t * 3), 1, found) : mix(loud, 0.05 + q.h * 0.05, quiet)).toFixed(3));
      if (q.one) { q.b.style.background = found > 0.5 ? '' : 'var(--line-strong)'; q.b.style.boxShadow = found > 0.5 ? '' : 'none'; }
    }
    show(here, found, 8);
  };
  scrub(field, (v) => { p = v; draw(performance.now() / 1000); }, { from: 'top 80%', to: 'center 38%' });
  alive(field, (t) => draw(t));
}
