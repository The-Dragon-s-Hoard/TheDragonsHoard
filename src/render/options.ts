import { html, type SafeHtml } from '../lib/html.ts';
import { isTodo, type Maybe } from '../content/types.ts';

export interface RenderOptions {
  /** Show TODO markers (dev) or drop TODO fields entirely (production). */
  showTodos: boolean;
  /** Copyright year. */
  year: number;
}

export function todoMarker(note: string): SafeHtml {
  return html`<span class="todo" title="Fill this in src/content/profile.ts">TODO: ${note}</span>`;
}

/**
 * Render a `Maybe<T>`: real values go through `fn`; TODOs become a dev marker
 * or nothing at all in production.
 */
export function maybe<T>(
  value: Maybe<T>,
  opts: RenderOptions,
  fn: (v: T) => SafeHtml,
  wrapTodo: (marker: SafeHtml) => SafeHtml = (m) => m,
): SafeHtml | '' {
  if (isTodo(value)) return opts.showTodos ? wrapTodo(todoMarker(value.note)) : '';
  return fn(value);
}

/** True when the value should produce visible output under these options. */
export function present<T>(value: Maybe<T>, opts: RenderOptions): boolean {
  return !isTodo(value) || opts.showTodos;
}
