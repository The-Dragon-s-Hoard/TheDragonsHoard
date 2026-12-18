import { writeClipboard } from '../lib/clipboard.ts';
import {
  buildMailto,
  isSpam,
  plainMessage,
  validateContact,
  type ContactErrors,
  type ContactField,
  type ContactFields,
} from '../lib/contact.ts';

const FIELDS: ContactField[] = ['name', 'email', 'message'];
const COPIED_MS = 2400;

function readFields(form: HTMLFormElement): ContactFields {
  const data = new FormData(form);
  const get = (key: string) => {
    const value = data.get(key);
    return typeof value === 'string' ? value : '';
  };
  return {
    name: get('name'),
    email: get('email'),
    projectType: get('projectType'),
    message: get('message'),
    website: get('website'),
  };
}

function showFieldError(form: HTMLFormElement, field: ContactField, message?: string): void {
  const input = form.elements.namedItem(field);
  const output = form.querySelector<HTMLElement>(`#cf-${field}-error`);
  if (!(input instanceof HTMLElement) || !output) return;
  if (message) {
    input.setAttribute('aria-invalid', 'true');
    output.textContent = message;
    output.hidden = false;
  } else {
    input.removeAttribute('aria-invalid');
    output.textContent = '';
    output.hidden = true;
  }
}

function showErrors(form: HTMLFormElement, errors: ContactErrors): void {
  for (const field of FIELDS) showFieldError(form, field, errors[field]);
}

/** Contact form → prefilled mailto: draft. No backend, nothing is sent automatically. */
export function initContactForm(): void {
  const form = document.querySelector<HTMLFormElement>('form[data-contact]');
  const status = form?.querySelector<HTMLElement>('.form-status');
  if (!form || !status) return;
  const to = form.dataset.to ?? '';
  const subjectPrefix = form.dataset.subjectPrefix ?? '';
  let attempted = false;

  // After the first submit, re-check the field being edited so errors clear as they are fixed.
  form.addEventListener('input', (event) => {
    if (!attempted) return;
    const field = FIELDS.find((f) => f === (event.target as HTMLInputElement).name);
    if (field) showFieldError(form, field, validateContact(readFields(form))[field]);
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    attempted = true;
    const fields = readFields(form);
    status.replaceChildren();

    if (isSpam(fields)) {
      // Bots get a convincing success state and no draft.
      status.textContent = 'Thanks — your message is ready.';
      form.reset();
      return;
    }

    const errors = validateContact(fields);
    showErrors(form, errors);
    const firstInvalid = FIELDS.find((f) => errors[f]);
    if (firstInvalid) {
      form.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus();
      return;
    }

    const href = buildMailto(to, fields, subjectPrefix);
    form.dataset.mailto = href;

    const fallback = document.createElement('a');
    fallback.href = href;
    fallback.className = 'form-status__link';
    fallback.textContent = 'open the draft again';

    // Visitors without a mail app can copy the whole draft and paste it into any inbox.
    const draft = plainMessage(fields, subjectPrefix);
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'form-status__copy';
    copy.textContent = 'copy the message';
    const note = document.createElement('span');
    note.className = 'form-status__note';
    let copyTimer: number | undefined;
    copy.addEventListener('click', () => {
      void writeClipboard(draft).then((ok) => {
        window.clearTimeout(copyTimer);
        // The parent status region is a live region, so this confirmation is announced too.
        note.textContent = ok
          ? 'Copied to the clipboard.'
          : 'Could not copy. Select the message text and copy it.';
        copyTimer = window.setTimeout(() => {
          note.textContent = '';
        }, COPIED_MS);
      });
    });

    status.append(
      'Your email app should open with the message filled in. If it did not, ',
      fallback,
      ', ',
      copy,
      `, or write to ${to} directly.`,
      note,
    );
    status.focus();
    window.location.href = href;
  });
}
