import {
  nextTheme,
  parseTheme,
  resolveTheme,
  THEME_STORAGE_KEY,
  type Theme,
} from '../lib/theme.ts';

function readStored(): Theme | null {
  try {
    return parseTheme(localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return null;
  }
}

function apply(theme: Theme, button: HTMLButtonElement | null): void {
  document.documentElement.dataset.theme = theme;
  button?.setAttribute('aria-label', `Switch to ${nextTheme(theme)} theme`);
}

export function initTheme(): void {
  const button = document.querySelector<HTMLButtonElement>('.theme-toggle');
  const media = window.matchMedia('(prefers-color-scheme: light)');
  apply(resolveTheme(readStored(), media.matches), button);

  button?.addEventListener('click', () => {
    const current = parseTheme(document.documentElement.dataset.theme) ?? 'dark';
    const next = nextTheme(current);
    apply(next, button);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      /* storage blocked: the theme still applies for this visit */
    }
  });

  // Follow OS changes until the visitor makes an explicit choice.
  media.addEventListener('change', (event) => {
    if (!readStored()) apply(event.matches ? 'light' : 'dark', button);
  });
}
