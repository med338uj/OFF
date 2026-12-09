// Sending e-mail through the agency's Gmail account (nodemailer, SMTP).
// The credentials live in the host's environment variables only, never in the code:
//   GMAIL_USER          the Gmail address that sends (also the default agency copy)
//   GMAIL_APP_PASSWORD  a Google "app password" for that account (16 letters), not the account password
//   GIFT_AGENCY_EMAIL   optional: where the agency copy goes (defaults to GMAIL_USER)
// Locally (tools/serve.mjs, tools/test-api.mjs) messages are not sent: they are written to an outbox folder
// (globalThis.__OFFMAPS_DEV_OUTBOX__) as .eml files, with the PDF next to them, so the whole flow can be checked.

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import nodemailer from 'nodemailer';

const env = name => (process.env[name] || '').trim();
const outbox = () => globalThis.__OFFMAPS_DEV_OUTBOX__ || '';

export const mailConfigured = () => Boolean(outbox() || (env('GMAIL_USER') && env('GMAIL_APP_PASSWORD')));
export const agencyAddress = () => env('GIFT_AGENCY_EMAIL') || env('GMAIL_USER') || (outbox() ? 'agence@example.test' : '');

let transport = null;
const transporter = () => {
  if (outbox()) return nodemailer.createTransport({ streamTransport: true, buffer: true, newline: 'unix' });
  if (!transport) {
    transport = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: env('GMAIL_USER'), pass: env('GMAIL_APP_PASSWORD').replace(/\s+/g, '') },
    });
  }
  return transport;
};

/** Sends one message ({ to, bcc?, subject, html, text, attachments? }) from the agency address. */
export const sendMail = async message => {
  const from = { name: 'OFFmaps', address: env('GMAIL_USER') || 'offmaps@example.test' };
  // a Reply-To equal to the sender adds nothing and is one more thing for filters to weigh
  const replyTo = message.replyTo?.address ?? message.replyTo;
  if (replyTo && String(replyTo).toLowerCase() === from.address.toLowerCase()) delete message.replyTo;
  const info = await transporter().sendMail({ from, ...message });
  const folder = outbox();
  if (folder) {
    mkdirSync(folder, { recursive: true });
    const stamp = `${Date.now()}-${String(message.to?.address ?? message.to).replace(/[^a-z0-9]+/gi, '_')}`;
    writeFileSync(join(folder, `${stamp}.eml`), info.message);
    for (const file of message.attachments ?? []) {
      if (file.filename?.endsWith('.pdf')) writeFileSync(join(folder, `${stamp}-${file.filename}`), file.content);
    }
    (globalThis.__OFFMAPS_DEV_SENT__ ||= []).push({ ...message, from });
  }
  return info;
};
