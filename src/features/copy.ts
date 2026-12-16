const RESET_MS = 2200;

async function writeClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for older browsers / insecure contexts.
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    let ok: boolean;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    area.remove();
    return ok;
  }
}

/** Copy-to-clipboard buttons with a short confirmation state and a live announcement. */
export function initCopyButtons(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach((button) => {
    const label = button.querySelector('.copy-btn__text');
    const status = button.closest('.email-card')?.querySelector('.copy-status');
    let timer: number | undefined;

    button.addEventListener('click', () => {
      void writeClipboard(button.dataset.copy ?? '').then((ok) => {
        window.clearTimeout(timer);
        button.classList.toggle('is-copied', ok);
        if (label) label.textContent = ok ? 'Copied' : 'Copy';
        if (status) {
          status.textContent = ok
            ? 'Email address copied to clipboard.'
            : 'Could not copy. Select the address and copy it manually.';
        }
        timer = window.setTimeout(() => {
          button.classList.remove('is-copied');
          if (label) label.textContent = 'Copy';
          if (status) status.textContent = '';
        }, RESET_MS);
      });
    });
  });
}
