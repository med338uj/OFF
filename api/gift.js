// POST /api/gift — the gift card: someone offers a mystery trip to someone else.
// Checks the form, issues a unique ticket reference, makes the PDF ticket and e-mails it to the person invited,
// with a copy to the agency (Bcc) and a confirmation, with the same PDF, to the sender.
// Against spam and abuse: same-origin only (route), a hidden honeypot field, a minimum time on the form,
// and a limit per sender address and per recipient (in memory, plus in the database when one is connected).

import { createHash, randomInt } from 'node:crypto';
import { universes } from '../content/universes.mjs';
import { ApiError, readJson, route, send } from './_lib/http.js';
import { isConfigured, query } from './_lib/db.js';
import { cleanName, isEmail, normaliseEmail } from './_lib/accounts.js';
import { agencyAddress, mailConfigured, sendMail } from './_lib/mail.js';
import { giftTicketPdf } from './_lib/ticket.js';
import { LOGO_MAIL_PNG_BASE64 } from './_lib/logo-png.js';

const PER_IP_HOUR = 5;          // gift cards one visitor can send per hour
const PER_RECIPIENT_DAY = 3;    // gift cards one address can receive per day
const MIN_FILL_MS = 3000;       // a person needs at least this long to fill the form

// ---- destinations: a whole universe, or one of its towns, exactly as listed on the universe pages ----------
const plain = value => String(value || '').replaceAll('’', "'").replace(/\s+/g, ' ').trim();
const destinations = new Map();
for (const u of universes) {
  destinations.set(plain(u.name), `Univers ${u.name} (la carte entière)`);
  for (const place of u.places) destinations.set(plain(`${u.name} · ${place.name}`), `${place.name} — univers ${u.name}`);
}

// ---- checks ------------------------------------------------------------------------------------------------
const phoneOk = value => /^\+?[0-9 ().-]{8,22}$/.test(value) && (value.match(/[0-9]/g) || []).length >= 8 && (value.match(/[0-9]/g) || []).length <= 15;
const isoDay = date => date.toISOString().slice(0, 10);
const dateOk = value => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const day = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(day.getTime()) || isoDay(day) !== value) return false;
  const today = new Date(`${isoDay(new Date())}T00:00:00Z`).getTime();
  return day.getTime() > today && day.getTime() <= today + 2 * 366 * 86_400_000;
};

const validate = body => {
  const v = {
    senderFirst: cleanName(body.senderFirst), senderLast: cleanName(body.senderLast), senderEmail: normaliseEmail(body.senderEmail),
    recipientFirst: cleanName(body.recipientFirst), recipientLast: cleanName(body.recipientLast),
    recipientEmail: normaliseEmail(body.recipientEmail), recipientPhone: String(body.recipientPhone || '').trim().slice(0, 30),
    destination: plain(body.destination), date: String(body.date || '').trim(),
  };
  const fields = {};
  if (!v.senderFirst) fields.senderFirst = 'Indiquez votre prénom.';
  if (!v.senderLast) fields.senderLast = 'Indiquez votre nom.';
  if (!isEmail(v.senderEmail)) fields.senderEmail = 'Votre adresse e-mail ne semble pas valide.';
  if (!v.recipientFirst) fields.recipientFirst = 'Indiquez le prénom de la personne invitée.';
  if (!v.recipientLast) fields.recipientLast = 'Indiquez le nom de la personne invitée.';
  if (!isEmail(v.recipientEmail)) fields.recipientEmail = 'L’adresse e-mail de la personne invitée ne semble pas valide.';
  if (!phoneOk(v.recipientPhone)) fields.recipientPhone = 'Le numéro de téléphone doit contenir de 8 à 15 chiffres (ex. +212 6 12 34 56 78).';
  if (!destinations.has(v.destination)) fields.destination = 'Choisissez une carte ou une ville.';
  if (!dateOk(v.date)) fields.date = 'Choisissez une date à venir, dans les deux prochaines années.';
  if (!fields.recipientEmail && !fields.senderEmail && v.recipientEmail === v.senderEmail) fields.recipientEmail = 'Le cadeau doit partir vers une autre adresse que la vôtre.';
  return { v, fields };
};

// ---- limits ------------------------------------------------------------------------------------------------
const seen = new Map(); // key -> timestamps (one serverless instance; the database, when connected, covers all of them)
const recent = (key, windowMs) => (seen.get(key) || []).filter(at => at > Date.now() - windowMs);
const note = key => { const list = recent(key, 86_400_000); list.push(Date.now()); seen.set(key, list); };
const clientIp = req => String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket?.remoteAddress || 'unknown';
const hash = value => createHash('sha256').update(`offmaps-gift:${value}`).digest('hex').slice(0, 32);

const assertWithinLimits = async (ipHash, recipientEmail) => {
  const tooMany = new ApiError(429, 'throttled', 'Trop de cartes cadeaux envoyées en peu de temps : réessayez dans une heure.');
  if (recent(`ip:${ipHash}`, 3_600_000).length >= PER_IP_HOUR) throw tooMany;
  if (recent(`to:${recipientEmail}`, 86_400_000).length >= PER_RECIPIENT_DAY) throw new ApiError(429, 'throttled', 'Cette personne a déjà reçu plusieurs cartes cadeaux aujourd’hui : réessayez demain.');
  if (!isConfigured()) return;
  const { rows } = await query(
    `SELECT
       count(*) FILTER (WHERE ip_hash = $1 AND created_at > now() - interval '1 hour')::int AS by_ip,
       count(*) FILTER (WHERE recipient_email = $2 AND created_at > now() - interval '1 day')::int AS by_recipient
     FROM gifts`, [ipHash, recipientEmail]);
  if (rows[0].by_ip >= PER_IP_HOUR) throw tooMany;
  if (rows[0].by_recipient >= PER_RECIPIENT_DAY) throw new ApiError(429, 'throttled', 'Cette personne a déjà reçu plusieurs cartes cadeaux aujourd’hui : réessayez demain.');
};

// ---- reference: OFF- + 6 characters, no I, L, O, 0 or 1 ------------------------------------------------------
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const makeReference = () => `OFF-${Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('')}`;
const issueReference = async record => {
  if (!isConfigured()) return makeReference();
  for (let attempt = 0; attempt < 8; attempt++) {
    const reference = makeReference();
    const { rows } = await query(
      `INSERT INTO gifts (reference, sender, sender_email, recipient, recipient_email, recipient_phone, destination, travel_date, ip_hash)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) ON CONFLICT (reference) DO NOTHING RETURNING reference`,
      [reference, record.sender, record.senderEmail, record.recipient, record.recipientEmail, record.recipientPhone, record.destination, record.date, record.ipHash]);
    if (rows.length) return reference;
  }
  throw new ApiError(500, 'server', 'Le service ne répond pas pour le moment : réessayez dans un instant.');
};

// ---- e-mails -------------------------------------------------------------------------------------------------
const html = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const NB = ' ';
const frenchDate = iso => new Date(`${iso}T00:00:00Z`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

const layout = (title, body, why) => `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${html(title)}</title></head>
<body style="margin:0;padding:0;background:#f3eeed;font-family:Helvetica,Arial,sans-serif;color:#1a2430;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3eeed;padding:24px 12px;"><tr><td align="center">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-top:8px solid #f97316;">
    <tr><td style="padding:28px 32px 8px;"><img src="cid:offmaps-logo" width="150" height="78" alt="OFFmaps" style="display:block;border:0;"></td></tr>
    ${body}
    <tr><td style="padding:22px 32px 28px;border-top:1px solid #e6dad8;font-size:12px;line-height:1.5;color:#475463;">
      OFFmaps — voyage mystère au Maroc. Vous choisissez l’ambiance, nous choisissons le lieu.<br>
      ${why}
    </td></tr>
  </table>
</td></tr></table>
</body></html>`;

const factsTable = g => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 4px;border:2px dashed #f97316;background:#fffaf3;">
  ${[['Offert par', g.sender], ['Pour', g.recipient], ['Destination', g.destinationLabel], ['Date proposée', frenchDate(g.date)], ['Référence', g.reference]].map(([k, v]) => `<tr>
    <td style="padding:10px 16px;font-size:12px;font-weight:bold;letter-spacing:.06em;text-transform:uppercase;color:#9a3412;width:38%;">${html(k)}</td>
    <td style="padding:10px 16px;font-size:16px;font-weight:bold;color:#1a2430;">${html(v)}</td></tr>`).join('')}
</table>`;

const recipientMail = g => layout(`Votre billet cadeau OFFmaps`, `
    <tr><td style="padding:12px 32px 0;">
      <p style="margin:0 0 6px;font-size:12px;font-weight:bold;letter-spacing:.08em;text-transform:uppercase;color:#c2410c;">Carte cadeau</p>
      <h1 style="margin:0 0 16px;font-size:28px;line-height:1.15;color:#1a2430;">${html(g.recipientFirst)}, vous avez reçu un voyage${NB}!</h1>
      <p style="margin:0 0 14px;font-size:16px;line-height:1.55;">${html(g.sender)} vous offre un voyage mystère OFFmaps. Le principe${NB}: vous connaissez l’ambiance, nous gardons le lieu exact scellé dans l’enveloppe jusqu’au départ.</p>
      ${factsTable(g)}
      <p style="margin:16px 0 0;font-size:16px;line-height:1.55;">Votre billet est joint à cet e-mail (PDF). Gardez-le précieusement${NB}: notre crew vous contacte au ${html(g.recipientPhone)} ou par e-mail pour confirmer la date et préparer votre départ.</p>
      <p style="margin:14px 0 22px;font-size:16px;line-height:1.55;">Bon voyage,<br><strong>Le crew OFFmaps</strong></p>
    </td></tr>`, `Vous recevez cet e-mail parce que ${html(g.sender)} a saisi votre adresse pour vous offrir ce voyage sur le site OFFmaps. Une question${NB}? Répondez simplement à ce message.`);

const senderMail = g => layout('Votre carte cadeau est partie', `
    <tr><td style="padding:12px 32px 0;">
      <p style="margin:0 0 6px;font-size:12px;font-weight:bold;letter-spacing:.08em;text-transform:uppercase;color:#c2410c;">Carte cadeau envoyée</p>
      <h1 style="margin:0 0 16px;font-size:26px;line-height:1.15;color:#1a2430;">Merci ${html(g.senderFirst)}, votre cadeau est parti${NB}!</h1>
      <p style="margin:0 0 14px;font-size:16px;line-height:1.55;">${html(g.recipient)} vient de recevoir votre carte cadeau à l’adresse ${html(g.recipientEmail)}, avec le billet ci-joint.</p>
      ${factsTable(g)}
      <p style="margin:16px 0 22px;font-size:16px;line-height:1.55;">Notre crew prend contact avec la personne invitée pour confirmer la date. Pour toute question, répondez simplement à cet e-mail en citant la référence ${html(g.reference)}.</p>
    </td></tr>`, `Vous recevez cet e-mail parce que vous avez envoyé une carte cadeau depuis le site OFFmaps.`);

const textVersion = (g, lead, why) => `${lead}

Offert par : ${g.sender}
Pour : ${g.recipient}
Destination : ${g.destinationLabel}
Date proposée : ${frenchDate(g.date)}
Référence : ${g.reference}

Le billet est joint en PDF. Le crew OFFmaps prend contact pour confirmer la date.
Le crew OFFmaps

${why}
OFFmaps — voyage mystère au Maroc`;

// ---- handler -------------------------------------------------------------------------------------------------
export default route('POST', async (req, res) => {
  const body = await readJson(req);
  // honeypot: a field people never see. A bot that fills it gets a polite answer and nothing is sent.
  if (String(body.website || '').trim()) { send(res, 201, { reference: makeReference() }); return; }
  const started = Number(body.startedAt);
  if (!Number.isFinite(started) || Date.now() - started < MIN_FILL_MS) throw new ApiError(400, 'too_fast', 'Merci de prendre un instant pour vérifier le formulaire, puis renvoyez-le.');

  const { v, fields } = validate(body);
  if (Object.keys(fields).length) { send(res, 400, { error: 'invalid', message: 'Vérifiez les champs signalés.', fields }); return; }
  if (!mailConfigured()) throw new ApiError(503, 'not_configured', 'L’envoi des cartes cadeaux n’est pas encore activé : réessayez bientôt, ou écrivez-nous.');

  const ipHash = hash(clientIp(req));
  await assertWithinLimits(ipHash, v.recipientEmail);

  const gift = {
    ...v,
    sender: `${v.senderFirst} ${v.senderLast}`, recipient: `${v.recipientFirst} ${v.recipientLast}`,
    destinationLabel: destinations.get(v.destination), ipHash,
  };
  gift.reference = await issueReference({ ...gift, destination: gift.destinationLabel });
  const pdf = Buffer.from(await giftTicketPdf({ reference: gift.reference, sender: gift.sender, recipient: gift.recipient, destination: gift.destinationLabel, date: gift.date }));
  const logo = { filename: 'offmaps.png', content: Buffer.from(LOGO_MAIL_PNG_BASE64, 'base64'), cid: 'offmaps-logo', contentDisposition: 'inline' };
  const ticket = () => ({ filename: `billet-cadeau-${gift.reference}.pdf`, content: pdf, contentType: 'application/pdf' });

  try {
    await sendMail({
      to: { name: gift.recipient, address: gift.recipientEmail },
      replyTo: agencyAddress() || undefined,
      subject: `Votre billet cadeau OFFmaps de la part de ${gift.sender} (${gift.reference})`,
      html: recipientMail(gift),
      text: textVersion(gift, `Bonjour ${gift.recipientFirst},

${gift.sender} vous offre un voyage mystère OFFmaps. Vous connaissez l’ambiance, nous gardons le lieu exact scellé jusqu’au départ. Votre billet est joint en PDF.`,
        `Vous recevez cet e-mail parce que ${gift.sender} a saisi votre adresse pour vous offrir ce voyage sur le site OFFmaps. Une question ? Répondez simplement à ce message.`),
      attachments: [logo, ticket()],
    });
  } catch (error) {
    console.error('[gift] mail', error?.message ?? error);
    throw new ApiError(502, 'mail_failed', 'L’e-mail n’a pas pu partir pour le moment : réessayez dans un instant.');
  }
  note(`ip:${ipHash}`); note(`to:${gift.recipientEmail}`);
  // the sender's copy is a courtesy: if it fails, the gift has still been delivered
  let copySent = true;
  try {
    await sendMail({
      to: { name: gift.sender, address: gift.senderEmail },
      replyTo: agencyAddress() || undefined,
      subject: `Votre carte cadeau pour ${gift.recipientFirst} est partie (${gift.reference})`,
      html: senderMail(gift),
      text: textVersion(gift, `Bonjour ${gift.senderFirst},

Merci, votre carte cadeau pour ${gift.recipient} est partie avec le billet ci-joint.`,
        'Vous recevez cet e-mail parce que vous avez envoyé une carte cadeau depuis le site OFFmaps.'),
      attachments: [logo, ticket()],
    });
  } catch (error) { copySent = false; console.error('[gift] sender copy', error?.message ?? error); }
  // the agency gets its own short notice (no Bcc on the guest's e-mail: one recipient per message reads better to spam filters)
  try {
    await sendMail({
      to: agencyAddress(),
      replyTo: { name: gift.sender, address: gift.senderEmail },
      subject: `Nouvelle carte cadeau ${gift.reference} : ${gift.sender} pour ${gift.recipient}`,
      text: [`Référence : ${gift.reference}`, `Offert par : ${gift.sender} <${gift.senderEmail}>`, `Pour : ${gift.recipient} <${gift.recipientEmail}>, ${gift.recipientPhone}`, `Destination : ${gift.destinationLabel}`, `Date proposée : ${frenchDate(gift.date)}`, '', 'Le billet PDF est joint.'].join('\n'),
      attachments: [ticket()],
    });
  } catch (error) { console.error('[gift] agency notice', error?.message ?? error); }
  send(res, 201, { reference: gift.reference, copySent });
});
