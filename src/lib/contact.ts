import { isEmail } from '../content/load.ts';

export interface ContactFields {
  name: string;
  email: string;
  projectType: string;
  message: string;
  /** Honeypot. Humans never see or fill this. */
  website: string;
}

export type ContactField = 'name' | 'email' | 'message';
export type ContactErrors = Partial<Record<ContactField, string>>;

export const MESSAGE_MIN = 20;
export const MESSAGE_MAX = 4000;
export const NAME_MAX = 120;

export function validateContact(fields: ContactFields): ContactErrors {
  const errors: ContactErrors = {};
  const name = fields.name.trim();
  const email = fields.email.trim();
  const message = fields.message.trim();

  if (!name) errors.name = 'Enter your name.';
  else if (name.length > NAME_MAX) errors.name = `Keep your name under ${NAME_MAX} characters.`;

  if (!email) errors.email = 'Enter your email address so I can reply.';
  else if (!isEmail(email)) errors.email = 'Enter an email address in the format name@example.com.';

  if (!message) errors.message = 'Tell me a little about the project.';
  else if (message.length < MESSAGE_MIN) {
    errors.message = `Add a bit more detail — at least ${MESSAGE_MIN} characters.`;
  } else if (message.length > MESSAGE_MAX) {
    errors.message = `Keep the message under ${MESSAGE_MAX} characters; we can go deeper by email.`;
  }
  return errors;
}

export function isSpam(fields: Pick<ContactFields, 'website'>): boolean {
  return fields.website.trim().length > 0;
}

function draftParts(
  fields: Omit<ContactFields, 'website'>,
  subjectPrefix: string,
): { subject: string; body: string } {
  const name = fields.name.trim();
  const type = fields.projectType.trim();
  const subject = [subjectPrefix, type, name].filter(Boolean).join(' — ');
  const body = [
    fields.message.trim(),
    '',
    '—',
    `Name: ${name}`,
    `Email: ${fields.email.trim()}`,
    type ? `Project type: ${type}` : '',
  ]
    .filter((line, i, all) => line !== '' || i < all.length - 1)
    .join('\r\n');
  return { subject, body };
}

/** Build a `mailto:` URL with an encoded subject and body. */
export function buildMailto(
  to: string,
  fields: Omit<ContactFields, 'website'>,
  subjectPrefix: string,
): string {
  const { subject, body } = draftParts(fields, subjectPrefix);
  return `mailto:${encodeURIComponent(to).replace('%40', '@')}?subject=${encodeURIComponent(
    subject,
  )}&body=${encodeURIComponent(body)}`;
}

/** Plain-text draft, for visitors whose browser has no mail app set up. */
export function plainMessage(
  fields: Omit<ContactFields, 'website'>,
  subjectPrefix: string,
): string {
  const { subject, body } = draftParts(fields, subjectPrefix);
  return `Subject: ${subject}\r\n\r\n${body}`;
}
