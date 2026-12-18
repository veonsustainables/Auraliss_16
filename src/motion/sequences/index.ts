/** Starts every scroll sequence on the page. Loaded only on pages that have one. */
import { finish } from './kit';
import * as home from './home';
import * as work from './work';
import * as cast from './cast';
import * as notes from './notes';
import * as factory from './factory';

const makers: Record<string, (el: HTMLElement) => void> = { ...home, ...work, ...cast, ...notes, ...factory };

export default function sequences() {
  document.querySelectorAll<HTMLElement>('[data-seq]').forEach((el) => makers[el.dataset.seq!]?.(el));
  return finish;
}
