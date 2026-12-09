// The gift ticket as a PDF (pdf-lib, pure JavaScript, so it runs in a Vercel function).
// One landscape ticket in the orange of the logo: the stub on the right carries the reference and a stamp
// of the logo, the main part says who offers the trip to whom, where (the universe or one of its towns) and when.

import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import { LOGO_PNG_BASE64 } from './logo-png.js';

const ORANGE = rgb(0.976, 0.451, 0.086);   // #f97316, the logo
const ORANGE_DEEP = rgb(0.761, 0.255, 0.047); // #c2410c
const INK = rgb(0.102, 0.141, 0.188);      // #1a2430, the site's navy
const MUTED = rgb(0.278, 0.329, 0.388);    // #475463
const PAPER = rgb(1, 0.98, 0.953);         // #fffaf3
const WHITE = rgb(1, 1, 1);

// The standard PDF fonts only know Western European letters (WinAnsi): anything else is written without its
// accent when possible, otherwise replaced, so a name in another script never breaks the ticket.
const safe = (font, text) => {
  let out = '';
  for (const char of String(text ?? '').normalize('NFC')) {
    try { font.encodeText(char); out += char; continue; } catch { /* not in WinAnsi */ }
    const plain = char.normalize('NFD').replace(/[̀-ͯ]/g, '');
    try { font.encodeText(plain); out += plain; } catch { out += '?'; }
  }
  return out;
};

// shrink a line until it fits the given width
const fit = (font, text, size, width, min = 8) => {
  let s = size;
  while (s > min && font.widthOfTextAtSize(text, s) > width) s -= 0.5;
  return s;
};

const frenchDate = iso => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
};

/**
 * @param {{ reference: string, sender: string, recipient: string, destination: string, date: string, issuedAt?: Date }} gift
 * @returns {Promise<Uint8Array>}
 */
export const giftTicketPdf = async gift => {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Billet cadeau OFFmaps ${gift.reference}`);
  pdf.setAuthor('OFFmaps');
  pdf.setSubject('Un voyage mystère offert');
  pdf.setCreator('OFFmaps — carte cadeau');
  pdf.setLanguage('fr-FR');

  const W = 680, H = 300, STUB = 190;      // points (about 240 x 106 mm)
  const page = pdf.addPage([W, H]);
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const logo = await pdf.embedPng(Buffer.from(LOGO_PNG_BASE64, 'base64'));
  const text = (value, x, y, size, font = regular, color = INK) => page.drawText(safe(font, value), { x, y, size, font, color });

  // paper, orange frame and the stub
  page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: PAPER });
  page.drawRectangle({ x: 0, y: 0, width: 14, height: H, color: ORANGE });
  page.drawRectangle({ x: W - STUB, y: 0, width: STUB, height: H, color: ORANGE });
  page.drawRectangle({ x: 6, y: 6, width: W - 12, height: H - 12, borderColor: ORANGE_DEEP, borderWidth: 1, opacity: 0, borderOpacity: 0.35 });
  // perforation between the ticket and its stub, with the two half-moon notches
  for (let y = 14; y < H - 14; y += 12) page.drawLine({ start: { x: W - STUB, y }, end: { x: W - STUB, y: y + 6 }, thickness: 1.4, color: PAPER });
  page.drawCircle({ x: W - STUB, y: 0, size: 13, color: WHITE });
  page.drawCircle({ x: W - STUB, y: H, size: 13, color: WHITE });

  // header: the logo, the kind of ticket and the reference
  const logoH = 58, logoW = logoH * (logo.width / logo.height);
  page.drawImage(logo, { x: 34, y: H - 26 - logoH, width: logoW, height: logoH });
  const left = 34 + logoW + 22, mainRight = W - STUB - 26;
  text('BILLET CADEAU', left, H - 48, 11, bold, ORANGE_DEEP);
  text('Un voyage mystère offert', left, H - 70, 19, bold, INK);
  const ref = `Réf. ${gift.reference}`;
  text(ref, mainRight - bold.widthOfTextAtSize(safe(bold, ref), 10), H - 48, 10, bold, INK);
  page.drawLine({ start: { x: 34, y: H - 98 }, end: { x: mainRight, y: H - 98 }, thickness: 1, color: ORANGE, opacity: 0.6 });

  // the four facts, two columns
  const colW = (mainRight - 34 - 24) / 2;
  const fact = (label, value, x, y) => {
    text(label, x, y, 8.5, bold, MUTED);
    const v = safe(bold, value);
    text(v, x, y - 20, fit(bold, v, 15, colW), bold, INK);
  };
  fact('OFFERT PAR', gift.sender, 34, H - 124);
  fact('POUR', gift.recipient, 34 + colW + 24, H - 124);
  fact('DESTINATION', gift.destination, 34, H - 176);
  fact('DATE PROPOSÉE', frenchDate(gift.date), 34 + colW + 24, H - 176);

  // footer note
  page.drawLine({ start: { x: 34, y: 70 }, end: { x: mainRight, y: 70 }, thickness: 0.6, color: MUTED, opacity: 0.4 });
  text('Ce billet confirme une invitation au voyage. Le crew OFFmaps contacte la personne invitée', 34, 52, 8.5, regular, MUTED);
  text('pour confirmer la date et sceller l’enveloppe. Le lieu exact reste une surprise jusqu’au départ.', 34, 40, 8.5, regular, MUTED);
  const issued = (gift.issuedAt ?? new Date()).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Casablanca' });
  text(`Émis le ${issued} · OFFmaps`, 34, 22, 7.5, regular, MUTED);

  // the stub: navy on orange (5.6:1), the reference, the date and the stamp
  const sx = W - STUB + 22;
  text('ADMIS : 1 VOYAGE', sx, H - 40, 10, bold, INK);
  text(gift.reference, sx, H - 66, fit(bold, gift.reference, 22, STUB - 44), bold, INK);
  const [y, m, d] = gift.date.split('-');
  text('DÉPART PROPOSÉ', sx, H - 98, 8, bold, INK);
  text(`${d}.${m}.${y}`, sx, H - 116, 15, bold, INK);
  // stamp: a round seal with the logo, slightly turned, like an ink stamp on an invoice
  const cx = W - STUB / 2, cy = 82;
  page.drawCircle({ x: cx, y: cy, size: 56, color: WHITE, opacity: 0.92, borderColor: INK, borderWidth: 2 });
  page.drawCircle({ x: cx, y: cy, size: 49, borderColor: INK, borderWidth: 0.8, opacity: 0, borderOpacity: 0.7 });
  const sw = 82, sh = sw * (logo.height / logo.width);
  const angle = -12 * Math.PI / 180;
  // rotate around the centre of the stamp: pdf-lib turns images around their lower-left corner
  const ox = cx - (sw / 2) * Math.cos(angle) + (sh / 2) * Math.sin(angle);
  const oy = cy - (sw / 2) * Math.sin(angle) - (sh / 2) * Math.cos(angle);
  page.drawImage(logo, { x: ox, y: oy + 6, width: sw, height: sh, rotate: degrees(-12) });
  const sealed = 'SCELLÉ';
  text(sealed, cx - bold.widthOfTextAtSize(safe(bold, sealed), 8) / 2, cy - 38, 8, bold, INK);

  return pdf.save();
};
