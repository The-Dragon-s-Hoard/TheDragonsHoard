import { spring } from 'motion';
import { animate } from 'motion/mini';
import { reducedMotion } from './env.ts';

/**
 * Project case-study dialogs. Native <dialog>.showModal() gives us the focus
 * trap, Escape to close, inert background, and focus return to the opener.
 */
export function initDialogs(): void {
  document.addEventListener('click', (event) => {
    const target = event.target as Element;

    const opener = target.closest<HTMLElement>('[data-dialog-open]');
    if (opener) {
      const dialog = document.getElementById(opener.dataset.dialogOpen ?? '');
      if (dialog instanceof HTMLDialogElement && !dialog.open) {
        dialog.showModal();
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
}
