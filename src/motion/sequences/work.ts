/** Services and Digital Twin. Factory Automation has its own file. */
import { all, along, atEnd, mix, onPhone, part, scrub, settle, show, soft, trace } from './kit';

/** Three layers lift off each other. Then a signal passes down through them, and each one lights up. */
export function layers(el: HTMLElement) {
  const plates = all(el, '.plate'), rows = all(el, 'li'), signal = el.querySelector<HTMLElement>('.signal')!, stack = el.querySelector<HTMLElement>('.stack')!, gap = onPhone() ? 0.5 : 0.62;
  atEnd(() => { plates.forEach((p) => { p.style.transform = ''; delete p.dataset.lit; }); rows.forEach((r) => { delete r.dataset.lit; r.style.opacity = ''; }); signal.style.opacity = ''; stack.style.transform = ''; });
  scrub(el, (p) => {
    const open = settle(part(p, 0.06, 0.62)), size = stack.offsetWidth, run = part(p, 0.5, 0.95);
    stack.style.transform = `rotateX(${mix(48, 57, open)}deg) rotateZ(${mix(-30, -42, soft(p))}deg)`;
    plates.forEach((plate, i) => {
      // The first layer is the lowest one: the machine is felt from below.
      const level = 1 - i;
      plate.style.transform = `translateZ(${(-level * size * mix(0.035, gap, open)).toFixed(1)}px)`;
      const lit = run > i / 3 + 0.04;
      plate.toggleAttribute('data-lit', lit);
      rows[i]!.toggleAttribute('data-lit', lit);
      rows[i]!.style.opacity = String(mix(0.35, 1, Math.max(soft(part(p, 0.1 + i * 0.12, 0.3 + i * 0.12)) * 0.6, lit ? 1 : 0)));
    });
    signal.style.opacity = String(run > 0.01 && run < 0.99 ? 1 : 0);
    signal.style.transform = `translateZ(${(mix(-1.25, 1.25, run) * size * gap).toFixed(1)}px) rotateZ(42deg) rotateX(-57deg)`;
  });
}

export function throughput(el: HTMLElement) {
  const line = el.querySelector<SVGPathElement>('[data-line]')!, base = el.querySelector<SVGPathElement>('[data-base]')!, mark = el.querySelector<SVGPathElement>('[data-mark]')!, head = el.querySelector<HTMLElement>('.head')!, svg = el.querySelector('svg')!, tags = all(el, '.tag');
  scrub(svg, (p) => {
    const k = part(p, 0.12, 1);
    trace(base, settle(part(p, 0, 0.35)));
    trace(line, k);
    trace(mark, settle(part(k, 0.48, 0.62)));
    show(tags[0]!, part(p, 0.1, 0.2));
    show(tags[1]!, part(k, 0.5, 0.6));
    const at = along(line, k);
    head.style.transform = `translate(${(at.x / 1000) * svg.clientWidth}px, ${(at.y / 360) * svg.clientHeight}px)`;
    head.style.opacity = k > 0.005 && k < 0.999 ? '1' : '0';
  }, { from: 'top 80%', to: 'center 42%' });
}

/** The same formula as in src/components/seq/InStep.astro. */
const beat = (x: number) => { const t = (((x % 125) + 125) % 125) / 125; return 110 - 78 * Math.exp(-(((t - 0.3) / 0.055) ** 2)) + 34 * Math.exp(-(((t - 0.42) / 0.05) ** 2)) - 20 * Math.exp(-(((t - 0.68) / 0.09) ** 2)); };
export function inStep(el: HTMLElement) {
  const real = el.querySelector<SVGPathElement>('.real')!, copy = el.querySelector<SVGPathElement>('.copy')!, glow = el.querySelector<HTMLElement>('.lock')!, rest = copy.getAttribute('d')!, step = onPhone() ? 8 : 4, n = 1000 / step;
  atEnd(() => { real.setAttribute('d', rest); copy.setAttribute('d', rest); glow.style.opacity = ''; });
  scrub(el, (p) => {
    // The machine runs on. The copy starts late and too soft, overshoots once, and locks.
    const run = p * 375, k = part(p, 0.12, 0.8), late = (1 - soft(k)) * 88 * Math.cos(k * 7.5), size = mix(0.35, 1, soft(part(p, 0.08, 0.72)));
    let a = '', b = '';
    for (let i = 0; i <= n; i++) { const x = i * step; a += `${i ? 'L' : 'M'}${x} ${beat(x + run).toFixed(1)}`; b += `${i ? 'L' : 'M'}${x} ${(110 + (beat(x + run - late) - 110) * size + (1 - size) * 5 * Math.sin(x * 0.31)).toFixed(1)}`; }
    real.setAttribute('d', a);
    copy.setAttribute('d', b);
    glow.style.opacity = String(soft(part(p, 0.78, 0.92)));
  });
}

export function futures(el: HTMLElement) {
  const ways = all<SVGPathElement>(el, '.way'), names = all(el, 'li'), now = el.querySelector<HTMLElement>('.now')!;
  atEnd(() => { ways.forEach((w) => { w.style.opacity = ''; }); names.forEach((n) => { n.style.opacity = ''; n.style.transform = ''; n.style.color = ''; }); });
  scrub(el, (p) => {
    show(now, soft(part(p, 0, 0.12)));
    const choose = soft(part(p, 0.66, 0.86));
    ways.forEach((w, i) => {
      const mine = names[i]!.hasAttribute('data-chosen'), k = soft(part(p, 0.08 + i * 0.05, 0.42 + i * 0.05)), there = settle(part(p, 0.36 + i * 0.05, 0.5 + i * 0.05));
      trace(w, k);
      if (k > 0.001) w.style.opacity = String(mine ? mix(0.7, 1, choose) : mix(0.9, 0.22, choose));
      names[i]!.style.opacity = String(there * (mine ? 1 : mix(1, 0.3, choose)));
      names[i]!.style.transform = `translateX(${((1 - there) * -18 + (mine ? choose * 10 : 0)).toFixed(1)}px)`;
      names[i]!.style.color = mine && choose < 0.5 ? 'var(--text-soft)' : '';
    });
  });
}
