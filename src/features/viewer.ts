/**
 * Screenshot viewer for case studies. A screenshot button opens its project's viewer
 * (a nested <dialog>), which shows the full-size image with its caption.
 *
 * Ways out, so nobody is stranded: the Close button, Escape (native to <dialog>), a click
 * on the backdrop (features/dialogs.ts), and the browser or phone Back button, which
 * closes the viewer instead of leaving the page. Arrow keys and the buttons step through
 * the screenshots. Closing returns to the case study, with focus on the screenshot.
 */

interface Shot {
  src: string;
  srcset: string;
  alt: string;
  width: string;
  height: string;
  caption: string;
}

/** Read the screenshots from the gallery the viewer belongs to. */
function shotsFor(viewer: HTMLDialogElement): { shots: Shot[]; buttons: HTMLElement[] } {
  const list = document.querySelector(`[data-shots="${viewer.id}"]`);
  const buttons = [...(list?.querySelectorAll<HTMLElement>('[data-viewer-open]') ?? [])];
  const shots = buttons.map((button) => {
    const img = button.querySelector('img');
    return {
      src: img?.getAttribute('src') ?? '',
      srcset: img?.getAttribute('srcset') ?? '',
      alt: img?.getAttribute('alt') ?? '',
      width: img?.getAttribute('width') ?? '',
      height: img?.getAttribute('height') ?? '',
      caption: button.closest('figure')?.querySelector('figcaption')?.textContent?.trim() ?? '',
    };
  });
  return { shots, buttons };
}

function show(viewer: HTMLDialogElement, index: number): void {
  const { shots } = shotsFor(viewer);
  if (shots.length === 0) return;
  const i = (index + shots.length) % shots.length;
  const shot = shots[i]!;
  viewer.dataset.index = String(i);
  viewer.classList.toggle('viewer--tall', Number(shot.height) > Number(shot.width));
  const img = viewer.querySelector<HTMLImageElement>('[data-viewer-img]');
  if (img) {
    img.srcset = shot.srcset;
    img.src = shot.src;
    img.alt = shot.alt;
    img.width = Number(shot.width);
    img.height = Number(shot.height);
  }
  const caption = viewer.querySelector('[data-viewer-caption]');
  if (caption) caption.textContent = shot.caption;
  const count = viewer.querySelector('[data-viewer-index]');
  if (count) count.textContent = String(i + 1);
}

const HISTORY_KEY = 'viewer';

export function initViewer(): void {
  document.addEventListener('click', (event) => {
    const target = event.target as Element;

    const opener = target.closest<HTMLElement>('[data-viewer-open]');
    if (opener) {
      const viewer = document.getElementById(opener.dataset.viewerOpen ?? '');
      if (!(viewer instanceof HTMLDialogElement) || viewer.open) return;
      show(viewer, Number(opener.dataset.index ?? 0));
      viewer.showModal();
      // An entry for the Back button to pop: Back closes the viewer, not the page.
      history.pushState({ [HISTORY_KEY]: viewer.id }, '');
      viewer.querySelector<HTMLElement>('[data-viewer-close]')?.focus();
      return;
    }

    const viewer = target.closest<HTMLDialogElement>('dialog.viewer');
    if (!viewer) return;
    if (target.closest('[data-viewer-close]')) {
      viewer.close();
      return;
    }
    const step = target.closest<HTMLElement>('[data-viewer-step]');
    if (step) show(viewer, Number(viewer.dataset.index ?? 0) + Number(step.dataset.viewerStep));
  });

  document.addEventListener('keydown', (event) => {
    const viewer = document.querySelector<HTMLDialogElement>('dialog.viewer[open]');
    if (!viewer || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
    event.preventDefault();
    show(viewer, Number(viewer.dataset.index ?? 0) + (event.key === 'ArrowRight' ? 1 : -1));
  });

  // The screenshot to focus once the viewer has closed. Popping the history entry makes
  // the browser reset focus, so when that happens focus is restored after the popstate.
  let returnTo: HTMLElement | undefined;

  for (const viewer of document.querySelectorAll<HTMLDialogElement>('dialog.viewer')) {
    viewer.addEventListener('close', () => {
      returnTo = shotsFor(viewer).buttons[Number(viewer.dataset.index ?? 0)];
      // Closed by Close, Escape or the backdrop: drop the entry the viewer pushed.
      if ((history.state as Record<string, unknown> | null)?.[HISTORY_KEY] === viewer.id) {
        history.back();
      } else {
        returnTo?.focus();
        returnTo = undefined;
      }
    });
  }

  // Back while the viewer is open closes it and stays on the case study. The browser moves
  // focus as it finishes the history step (after this event), so refocus a frame later.
  window.addEventListener('popstate', () => {
    document.querySelector<HTMLDialogElement>('dialog.viewer[open]')?.close();
    const target = returnTo;
    returnTo = undefined;
    if (target) requestAnimationFrame(() => target.focus({ preventScroll: true }));
  });
}
