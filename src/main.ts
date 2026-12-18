import './styles/fonts.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/sections.css';
import './styles/emblems.css';
import './styles/dragons.css';
import './styles/coin.css';
import './styles/loader.css';
import './styles/to-top.css';
import './styles/elevation.css';
import './styles/case-study.css';
import './styles/resume.css';
import './styles/not-found.css';
import './styles/circuit.css';
import './styles/forced-colors.css';

import { initLoader } from './features/loader.ts';
import { initTheme } from './features/theme.ts';
import { initNav } from './features/nav.ts';
import { initTyping } from './features/typing.ts';
import { initDialogs } from './features/dialogs.ts';
import { initViewer } from './features/viewer.ts';
import { initContactForm } from './features/contact.ts';
import { initCopyButtons } from './features/copy.ts';
import { initSpotlight } from './features/spotlight.ts';
import { initVitals } from './features/vitals.ts';

declare global {
  interface Window {
    __siteReady?: boolean;
  }
}

// The page markup is pre-rendered at build time from src/content/profile.ts.
// This script only adds behavior on top of it. Motion (motion.dev, the engine behind
// Framer Motion) drives the springs, scroll reveals and scroll-linked effects.
window.__siteReady = true;
// Dev server only: every stylesheet is in now, so lift the hide-until-styled rule
// (plugins/site.ts) on the next frame, once the styled page has been laid out.
if (import.meta.env.DEV) {
  requestAnimationFrame(() => document.querySelector('style[data-dev-unstyled]')?.remove());
}
initLoader();
initTheme();
initNav();
initTyping();
initDialogs();
initViewer();
initContactForm();
initCopyButtons();
initSpotlight();
initVitals();

// Springs, scroll reveals and scroll-linked effects load as their own chunk.
import('./features/motion.ts')
  .then(({ initMotion }) => initMotion())
  .catch(() => {
    // If the chunk cannot load, show everything statically rather than leave it hidden.
    document.documentElement.classList.add('no-motion');
  });
