import { spring } from 'motion';
import { animate } from 'motion/mini';
import { reducedMotion } from './env.ts';

const HISTORY_KEY = 'dialog';

/**
 * Project case-study dialogs. Native <dialog>.showModal() gives us the focus
 * trap, Escape to close, inert background, and focus return to the opener.
 * Each open dialog also adds a history entry, so the browser or phone Back
 * button closes it instead of leaving the page (the screenshot viewer does the
 * same with its own entry).
 */
export function initDialogs(): void {
  // The control that opened each dialog, to focus again once it has closed.
  const returnTo = new WeakMap<HTMLDialogElement, HTMLElement>();

  document.addEventListener('click', (event) => {
    const target = event.target as Element;

    const opener = target.closest<HTMLElement>('[data-dialog-open]');
    if (opener) {
      const dialog = document.getElementById(opener.dataset.dialogOpen ?? '');
      if (dialog instanceof HTMLDialogElement && !dialog.open) {
        returnTo.set(dialog, opener);
        dialog.showModal();
        // An entry for the Back button to pop: Back closes the dialog, not the page.
        history.pushState({ [HISTORY_KEY]: dialog.id }, '');
        const panel = dialog.querySelector('.dialog__panel');
        if (panel) {
          // WAAPI-based mini animate keeps the core bundle small; spring() supplies the easing.
          animate(
            panel,
            reducedMotion()
              ? { opacity: [0, 1] }
              : { opacity: [0, 1], transform: ['translateY(18px) scale(0.97)', 'none'] },
            reducedMotion()
              ? { duration: 0.18 }
              : { type: spring, stiffness: 520, damping: 32, mass: 0.6 },
          );
        }
        dialog.querySelector<HTMLElement>('[data-dialog-close]')?.focus();
      }
      return;
    }

    if (target.closest('[data-dialog-close]')) {
      target.closest('dialog')?.close();
      return;
    }

    // A click on the dialog element itself (not its panel) is a backdrop click.
    if (target instanceof HTMLDialogElement && target.open) target.close();
  });

  // Closing a case-study dialog (Close, Escape or the backdrop) drops the history entry
  // it pushed. If Back already popped it, history.state no longer holds this dialog's id.
  for (const dialog of document.querySelectorAll<HTMLDialogElement>('dialog.dialog')) {
    dialog.addEventListener('close', () => {
      const target = returnTo.get(dialog);
      returnTo.delete(dialog);
      if ((history.state as Record<string, unknown> | null)?.[HISTORY_KEY] === dialog.id) {
        history.back();
      }
      // Popping an entry can reset focus, so the opener is focused a frame later.
      if (target) requestAnimationFrame(() => target.focus({ preventScroll: true }));
    });
  }

  // Back while a case-study dialog is open closes it and stays on the page.
  window.addEventListener('popstate', () => {
    const open = document.querySelector<HTMLDialogElement>('dialog.dialog[open]');
    if (!open) return;
    const state = history.state as Record<string, unknown> | null;
    if (state?.[HISTORY_KEY] === open.id) return; // this dialog's own entry is current
    const target = returnTo.get(open);
    returnTo.delete(open);
    open.close();
    if (target) requestAnimationFrame(() => target.focus({ preventScroll: true }));
  });
}
