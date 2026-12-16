import './styles/fonts.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/sections.css';
import './styles/dragons.css';
import './styles/to-top.css';
import './styles/elevation.css';

import { initTheme } from './features/theme.ts';
import { initNav } from './features/nav.ts';
import { initTyping } from './features/typing.ts';
import { initDialogs } from './features/dialogs.ts';
import { initContactForm } from './features/contact.ts';
import { initCopyButtons } from './features/copy.ts';
import { initSpotlight } from './features/spotlight.ts';

declare global {
  interface Window {
    __siteReady?: boolean;
  }
}

// The page markup is pre-rendered at build time from src/content/profile.ts.
// This script only adds behavior on top of it. Motion (motion.dev, the engine behind
// Framer Motion) drives the springs, scroll reveals and scroll-linked effects.
window.__siteReady = true;
initTheme();
initNav();
initTyping();
initDialogs();
initContactForm();
initCopyButtons();
initSpotlight();

// Springs, scroll reveals and scroll-linked effects load as their own chunk.
import('./features/motion.ts')
  .then(({ initMotion }) => initMotion())
  .catch(() => {
    // If the chunk cannot load, show everything statically rather than leave it hidden.
    document.documentElement.classList.add('no-motion');
  });
