// Generates atlas/index.html, la-mer/index.html, sahara/index.html and 404.html.
// No dependencies. Run from the site folder:  node tools/build-pages.mjs
//
// The pages reuse the home page's own design: fonts, tokens, atoms, navigation, footer and
// motion kit are copied out of index.html, so a design change there carries over on the next run.
// Their text lives in content/universes.mjs.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { universes, mysteryNote, placesTitle, cta, booking, notFound, onmaps } from '../content/universes.mjs';

const site = join(dirname(fileURLToPath(import.meta.url)), '..');
const home = readFileSync(join(site, 'index.html'), 'utf8');

// ---- pieces of the home page -------------------------------------------------------------
const grab = (tag, part) => {
  const match = home.match(new RegExp(`<${tag} data-8b-part="${part}">[\\s\\S]*?</${tag}>`));
  if (!match) throw new Error(`index.html: ${tag}[data-8b-part="${part}"] not found`);
  return match[0];
};
const between = (open, close) => {
  const a = home.indexOf(open), b = home.indexOf(close, a);
  if (a < 0 || b < 0) throw new Error(`index.html: ${open} … ${close} not found`);
  return home.slice(a, b + close.length);
};
const sharedStyles = ['fonts', 'layers', 'tokens', 'base', 'system', 'layout', 'section:navigation', 'section:footer', 'section:auth', 'motion', 'offmaps-base'].map(part => grab('style', part)).join('\n');
const gate = grab('script', 'motion-gate');
const header = between('<header id="navigation"', '</header>');
const footer = between('<footer id="footer"', '</footer>');
const scripts = [grab('script', 'section-script:navigation'), grab('script', 'section-script:auth'), grab('script', 'motion-kit')].join('\n');

// Links and files on the home page are written relative to the site root; `root` re-bases them.
const rebase = (html, root) => html
  .replaceAll('href="#opening"', `href="${root}"`)
  .replace(/href="#/g, `href="${root}#`)
  .replace(/href="(atlas|la-mer|sahara)\/"/g, `href="${root}$1/"`)
  .replace(/src="images\//g, `src="${root}images/`)
  .replace(/url\(fonts\//g, `url(${root}fonts/`);

// ---- French typography ---------------------------------------------------------------------
const NB = ' ';
const typo = text => text
  .replaceAll("'", '’')
  .replace(/ ([:;?!])/g, `${NB}$1`)
  .replaceAll('« ', `«${NB}`).replaceAll(' »', `${NB}»`)
  .replace(/(\d) (\d{3})\b/g, `$1${NB}$2`).replace(/(\d) m\b/g, `$1${NB}m`);
const esc = text => typo(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');

// ---- styles of the new pages (same tokens and atoms as the home page) --------------------------
const pageStyles = `<style data-8b-part="section:universe">
@layer sections {
  /* universe hero: name on stepped blocks beside one photo, on the same sky as the first screen */
  #universe { position: relative; background: linear-gradient(to bottom, var(--color-11), var(--color-1) 62%); padding-top: calc(72px + clamp(28px, 5vw, 72px)); overflow-x: clip; }
  #universe .un__grid { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); column-gap: 20px; align-items: end; width: min(100% - 2 * var(--space-1), 1400px); margin-inline: auto; }
  #universe .un__copy { grid-column: 1 / span 7; display: grid; justify-items: start; padding-bottom: clamp(28px, 5vw, 72px); }
  #universe .un__block--a { width: 86%; padding-top: clamp(26px, 3vw, 44px); display: grid; gap: 18px; }
  #universe .un__block--b { width: 90%; justify-self: end; }
  #universe .un__tagline { color: var(--color-10); }
  #universe .un__title { font-family: var(--font-1); font-weight: 700; font-stretch: 75%; font-size: clamp(76px, 12.5vw, 196px); line-height: .82; letter-spacing: -.01em; }
  #universe .un__photo { grid-column: 9 / span 4; height: min(74svh, 760px); min-height: 380px; }
  #universe .un__pavement { height: 18px; background: linear-gradient(to bottom, var(--color-2) 0 34%, var(--color-5) 34% 67%, var(--color-6) 67% 100%); }

  /* the towns and places of the universe */
  #places { background: var(--color-9); padding: var(--space-2) var(--space-1); overflow-x: clip; }
  #places .pl__inner { max-width: 1360px; margin: 0 auto; display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 8fr); gap: 40px 5vw; align-items: start; }
  #places .pl__head { display: grid; gap: 22px; justify-items: start; }
  #places .pl__stripes { display: grid; gap: 4px; width: 100%; }
  #places .pl__stripes span { display: block; transform-origin: 50% 0; }
  #places .pl__stripes span:nth-child(1) { height: 12px; background: var(--color-5); }
  #places .pl__stripes span:nth-child(2) { height: 7px; background: var(--color-4); }
  #places .pl__stripes span:nth-child(3) { height: 4px; background: var(--color-6); }
  #places .pl__list { border-top: 3px solid var(--color-2); }
  #places .pl__item { display: grid; grid-template-columns: 84px minmax(0, 1fr); gap: 10px 24px; padding: 26px 0 30px; border-bottom: 1px solid var(--color-10); }
  #places .pl__num { grid-row: 1 / span 2; padding-top: 9px; color: var(--color-10); }
  #places .pl__item h3, #places .pl__item p:last-child { grid-column: 2; }
  #places .pl__item p:last-child { max-width: 60ch; }

  /* the mystery note, then the booking call */
  #mystery { background: var(--color-1); padding: var(--space-2) var(--space-1); overflow-x: clip; }
  #mystery .my__inner { max-width: 1360px; margin: 0 auto; display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); column-gap: 20px; }
  #mystery .my__note { grid-column: 1 / span 9; display: grid; grid-template-columns: auto minmax(0, 1fr); gap: clamp(20px, 3vw, 44px); align-items: start; border-top: 6px solid var(--color-8); }
  #mystery .my__seal { position: relative; width: clamp(56px, 6vw, 84px); aspect-ratio: 1; border: 3px dashed var(--color-3); }
  #mystery .my__seal::after { content: ""; position: absolute; inset: 34%; background: var(--color-8); }
  #mystery .my__note p { max-width: 46ch; }
  #mystery .my__cta { grid-column: 6 / span 7; display: flex; flex-wrap: wrap; align-items: center; gap: 14px 30px; background: var(--color-5); }

  /* booking: the hotel-style reservation card of the universe page */
  #booking { background: var(--color-12); padding: var(--space-2) var(--space-1); overflow-x: clip; }
  #booking .bk__inner { max-width: 1360px; margin: 0 auto; display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); column-gap: 20px; row-gap: 36px; align-items: start; }
  #booking .bk__head { grid-column: 1 / span 5; display: grid; gap: 22px; justify-items: start; align-content: start; }
  #booking .bk__stripes { display: grid; gap: 4px; width: 100%; }
  #booking .bk__stripes span { display: block; transform-origin: 50% 0; }
  #booking .bk__stripes span:nth-child(1) { height: 12px; background: var(--color-5); }
  #booking .bk__stripes span:nth-child(2) { height: 7px; background: var(--color-4); }
  #booking .bk__stripes span:nth-child(3) { height: 4px; background: var(--color-6); }
  #booking .bk__card { grid-column: 6 / span 7; background: var(--color-9); border-top: 6px solid var(--color-4); padding: clamp(24px, 3vw, 44px); display: grid; align-content: start; }
  #booking .bk__row { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 18px; padding: 18px 0; border-bottom: 2px dashed var(--color-12); }
  #booking .bk__row--dates { grid-template-columns: minmax(0, 1fr); align-items: start; }
  #booking .bk__label { font-weight: 700; }
  #booking .bk__stepper { display: inline-flex; align-items: center; gap: 16px; }
  #booking .bk__stepper button { width: 46px; height: 46px; display: grid; place-items: center; border: 2px solid var(--color-2); background: transparent; color: var(--color-2); font: inherit; font-size: 24px; line-height: 1; cursor: pointer; transition: background-color .25s, color .25s, opacity .25s; }
  #booking .bk__stepper button:hover:not(:disabled) { background: var(--color-2); color: var(--color-9); }
  #booking .bk__stepper button:disabled { opacity: .3; cursor: not-allowed; }
  #booking .bk__stepper output { min-width: 3ch; text-align: center; font-family: var(--font-1); font-weight: 700; font-size: 26px; }
  #booking .bk__input { width: 100%; margin-top: 10px; padding: 13px 16px; border: 2px solid var(--color-10); background: transparent; color: var(--color-2); font: inherit; }
  #booking .bk__input:focus-visible { outline: 2px solid var(--color-4); outline-offset: 2px; }
  #booking .bk__actions { display: flex; flex-wrap: wrap; align-items: center; gap: 14px 28px; padding-top: 26px; }
  #booking .bk__row--fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px 22px; }
  #booking .bk__field { display: grid; justify-items: start; align-content: start; }
  #booking .bk__confirm { margin-top: 26px; padding: clamp(20px, 2.4vw, 30px); background: var(--color-5); border: 2px solid var(--color-2); display: grid; gap: 14px; justify-items: start; }
  #booking .bk__confirm[hidden] { display: none; }
  #booking .bk__confirm-id { font-family: var(--font-1); font-weight: 700; font-stretch: 75%; font-size: clamp(30px, 4vw, 46px); line-height: 1; letter-spacing: .02em; }
  #booking .bk__home { padding-top: 20px; }

  /* 404 */
  #lost { min-height: 100svh; display: grid; align-content: center; background: linear-gradient(to bottom, var(--color-11), var(--color-1) 62%); padding: calc(72px + var(--space-2)) var(--space-1) var(--space-2); overflow-x: clip; }
  #lost .lo__copy { width: min(100%, 660px); margin: 0 auto; display: grid; justify-items: start; }
  #lost .lo__block--a { width: 100%; padding-top: clamp(26px, 3vw, 44px); }
  #lost .lo__block--b { width: 86%; justify-self: end; }
  #lost .lo__block--c { width: 74%; background: var(--color-5); }

  @media (max-width: 900px) {
    #universe { padding-top: calc(64px + 24px); }
    #universe .un__grid { grid-template-columns: minmax(0, 1fr); }
    #universe .un__copy, #universe .un__photo { grid-column: 1; }
    #universe .un__copy { padding-bottom: 0; }
    #universe .un__block--a { width: 94%; }
    #universe .un__block--b { width: 92%; }
    #universe .un__photo { width: 84%; justify-self: end; height: 52svh; min-height: 300px; }
    #places .pl__inner { grid-template-columns: minmax(0, 1fr); }
    #places .pl__item { grid-template-columns: minmax(0, 1fr); gap: 8px; }
    #places .pl__num { grid-row: auto; padding-top: 0; }
    #places .pl__item h3, #places .pl__item p:last-child { grid-column: 1; }
    #mystery .my__inner { grid-template-columns: minmax(0, 1fr); }
    #mystery .my__note { grid-column: 1; grid-template-columns: minmax(0, 1fr); margin-right: 6%; }
    #booking .bk__inner { grid-template-columns: minmax(0, 1fr); }
    #booking .bk__head { grid-column: 1; }
    #booking .bk__card { grid-column: 1; margin-left: 7%; }
    #booking .bk__row--fields { grid-template-columns: minmax(0, 1fr); }
    #lost .lo__block--b { width: 92%; }
    #lost .lo__block--c { width: 100%; }
  }
}
</style>`;

// ---- booking script (universe pages only) ------------------------------------------------------
const bookingScript = `<script data-8b-part="section-script:booking">
(() => {
  var card = document.querySelector('#booking .bk__card');
  if (!card) return;
  var univers = card.getAttribute('data-univers') || 'OFFmaps';
  var email = card.getAttribute('data-email') || 'hello@offmaps.travel';
  var state = { adultes: 2, enfants: 0 };
  var limits = { adultes: [1, 12], enfants: [0, 8] };
  var out = { adultes: document.getElementById('bk-adultes'), enfants: document.getElementById('bk-enfants') };
  var buttons = card.querySelectorAll('button[data-step]');
  var sync = function () {
    out.adultes.textContent = String(state.adultes);
    out.enfants.textContent = String(state.enfants);
    buttons.forEach(function (btn) {
      var range = limits[btn.getAttribute('data-step')];
      var next = state[btn.getAttribute('data-step')] + Number(btn.getAttribute('data-delta'));
      btn.disabled = next < range[0] || next > range[1];
    });
  };
  buttons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var key = btn.getAttribute('data-step');
      var range = limits[key];
      state[key] = Math.min(range[1], Math.max(range[0], state[key] + Number(btn.getAttribute('data-delta'))));
      sync();
    });
  });
  sync();
  var datesInput = document.getElementById('bk-dates');
  var plural = function (n, word) { return n <= 1 ? n + ' ' + word : n + ' ' + word + 's'; };
  var field = function (id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; };
  var confirmBox = document.getElementById('bk-confirm');
  var confirmId = document.getElementById('bk-confirm-id');
  // Demande ID: the letter M followed by 4 unambiguous characters (no I, L, O, 0, 1) — ex. M7KQD.
  var makeId = function () {
    var chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    var id = 'M';
    for (var i = 0; i < 4; i++) id += chars.charAt(Math.floor(Math.random() * chars.length));
    return id;
  };
  // Emails the request to the agency address through formsubmit.co (works on a static site).
  var sendRequest = function (data) {
    try {
      fetch('https://formsubmit.co/ajax/' + email, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(data)
      }).catch(function (error) { console.warn('Envoi de la demande impossible', error); });
    } catch (error) { console.warn('Envoi de la demande impossible', error); }
  };
  var openReservation = function () {
    if (!card.checkValidity()) { card.reportValidity(); return; }
    var id = makeId();
    var dates = datesInput ? datesInput.value.trim() : '';
    // the request is confirmed on the page itself: no redirect, no mail application
    confirmId.textContent = id;
    confirmBox.hidden = false;
    confirmBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    // the same request is emailed to the agency: demande ID, travellers and contact details
    var mail = field('bk-email');
    sendRequest({
      _subject: 'Demande ' + id + ' — Ticket ' + univers + ' — ' + state.adultes + ' adultes, ' + plural(state.enfants, 'enfant'),
      _template: 'table',
      _captcha: 'false',
      _replyto: mail,
      'Demande ID': id,
      'Univers': univers,
      'Adultes': String(state.adultes),
      'Enfants': String(state.enfants),
      'Nom et prénom': field('bk-nom'),
      'Téléphone': field('bk-tel'),
      'Email': mail,
      'Ville de résidence': field('bk-ville'),
      'Dates souhaitées': dates || 'non précisées'
    });
  };
  card.addEventListener('submit', function (event) { event.preventDefault(); openReservation(); });
})();
</script>`;

// ---- page shell ------------------------------------------------------------------------------
const shell = ({ root, title, description, image, robots, main, extraScripts = '', extraStyles = '' }) => `<!doctype html>
<!--
  OFFmaps — voyage mystère au Maroc. Built on the free website template by 8B: https://8b.com/templates/midblock/
  MIT License (code) https://8b.com/ · Photos: Unsplash License, see CREDITS.md · Fonts: Google Fonts (OFL)
  Generated by tools/build-pages.mjs from index.html and content/universes.mjs: edit those, not this file.
-->
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="generator" content="8B Templates">${robots ? `\n<meta name="robots" content="${robots}">` : ''}
<meta property="og:type" content="website">
<meta property="og:locale" content="fr_FR">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="/og-image.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${root}favicon.png" type="image/png" sizes="64x64">
<link rel="apple-touch-icon" href="${root}apple-touch-icon.png">${image ? `\n<link rel="preload" as="image" href="${root}${image}" type="image/webp" fetchpriority="high">` : ''}
${rebase(sharedStyles, root)}
${pageStyles}
${extraStyles}
${gate}
</head>
<body class="m-text">
${rebase(header, root)}
<main>
${main}
</main>
${rebase(footer, root)}
${scripts}
${extraScripts}
</body>
</html>
`;

// ---- universe pages ------------------------------------------------------------------------------
const universePage = (u, root) => shell({
  root,
  title: u.meta.title,
  description: u.meta.description,
  image: u.photo.src,
  main: `<!-- universe: name and tagline on stepped blocks, the intro, one photo of the theme -->
<section id="universe" data-8b-section="universe" aria-labelledby="un-title">
  <div class="un__grid">
    <div class="un__copy" data-8b-motion="step">
      <div class="m-block un__block un__block--a"><p class="m-text-4 un__tagline">${esc(u.tagline)}</p><h1 class="un__title" id="un-title">${esc(u.name)}</h1></div>
      <div class="m-block-2 un__block un__block--b"><p class="m-text-5">${esc(u.intro)}</p></div>
    </div>
    <div class="m-photo un__photo" data-8b-motion="resolve"><img class="m-photo__img" src="${root}${u.photo.src}" alt="${esc(u.photo.alt)}" width="${u.photo.width}" height="${u.photo.height}" fetchpriority="high" style="object-position: ${u.photo.position}"></div>
  </div>
  <div class="un__pavement" aria-hidden="true"></div>
</section>

<!-- places: the towns and places of this universe -->
<section id="places" data-8b-section="places" aria-labelledby="pl-title">
  <div class="pl__inner">
    <div class="pl__head" data-8b-motion="step">
      <div class="pl__stripes" aria-hidden="true"><span data-8b-motion="band"></span><span data-8b-motion="band"></span><span data-8b-motion="band"></span></div>
      <h2 class="m-text-3" id="pl-title">${esc(placesTitle)}</h2>
    </div>
    <ol class="pl__list" data-8b-items=":scope > li">
${u.places.map((place, index) => `      <li class="pl__item"><p class="m-text-4 pl__num" aria-hidden="true">${String(index + 1).padStart(2, '0')}</p><h3 class="m-text-6">${esc(place.name)}</h3><p>${esc(place.text)}</p></li>`).join('\n')}
    </ol>
  </div>
</section>

<!-- mystery: the note that keeps the destination sealed, then the booking call -->
<section id="mystery" data-8b-section="mystery">
  <div class="my__inner">
    <aside class="m-block-3 my__note" data-tone="dark" aria-label="Le mystère">
      <div class="my__seal" aria-hidden="true"></div>
      <p class="m-text-6">${esc(mysteryNote)}</p>
    </aside>
  </div>
</section>

<!-- booking: the hotel-style reservation card — adults and children counters, optional dates, then the request -->
<section id="booking" data-8b-section="booking" aria-labelledby="bk-title">
  <div class="bk__inner">
    <div class="bk__head" data-8b-motion="step">
      <div class="bk__stripes" aria-hidden="true"><span data-8b-motion="band"></span><span data-8b-motion="band"></span><span data-8b-motion="band"></span></div>
      <h2 class="m-text-3" id="bk-title">${esc(booking.title)}</h2>
      <p class="m-text-5">${esc(booking.lead)}</p>
      <p class="m-text-6">${esc(booking.note)}</p>
    </div>
    <form class="m-block bk__card" data-8b-motion="step" data-univers="${esc(u.name)}" data-email="${esc(booking.email)}">
      <div class="bk__row"><span class="m-text-6 bk__label" id="bk-univers-label">${esc(booking.ticketLabel)}</span><span class="m-text-6">${esc(u.name)}</span></div>
      <div class="bk__row"><span class="m-text-6 bk__label" id="bk-adultes-label">${esc(booking.adultes)}</span><div class="bk__stepper" role="group" aria-labelledby="bk-adultes-label"><button type="button" data-step="adultes" data-delta="-1" aria-label="Retirer un adulte">&minus;</button><output id="bk-adultes" aria-live="polite">2</output><button type="button" data-step="adultes" data-delta="1" aria-label="Ajouter un adulte">+</button></div></div>
      <div class="bk__row"><span class="m-text-6 bk__label" id="bk-enfants-label">${esc(booking.enfants)}</span><div class="bk__stepper" role="group" aria-labelledby="bk-enfants-label"><button type="button" data-step="enfants" data-delta="-1" aria-label="Retirer un enfant">&minus;</button><output id="bk-enfants" aria-live="polite">0</output><button type="button" data-step="enfants" data-delta="1" aria-label="Ajouter un enfant">+</button></div></div>
      <div class="bk__row bk__row--fields">
        <div class="bk__field"><label class="m-text-6 bk__label" for="bk-nom">${esc(booking.nom)}</label><input class="bk__input" id="bk-nom" name="nom" type="text" required autocomplete="name" placeholder="${esc(booking.nomPlaceholder)}"></div>
        <div class="bk__field"><label class="m-text-6 bk__label" for="bk-tel">${esc(booking.tel)}</label><input class="bk__input" id="bk-tel" name="telephone" type="tel" required autocomplete="tel" placeholder="${esc(booking.telPlaceholder)}"></div>
        <div class="bk__field"><label class="m-text-6 bk__label" for="bk-email">${esc(booking.emailLabel)}</label><input class="bk__input" id="bk-email" name="email" type="email" required autocomplete="email" placeholder="${esc(booking.emailPlaceholder)}"></div>
        <div class="bk__field"><label class="m-text-6 bk__label" for="bk-ville">${esc(booking.ville)}</label><input class="bk__input" id="bk-ville" name="ville" type="text" required autocomplete="address-level2" placeholder="${esc(booking.villePlaceholder)}"></div>
      </div>
      <div class="bk__row bk__row--dates"><label class="m-text-6 bk__label" for="bk-dates">${esc(booking.dates)}</label><input class="bk__input" id="bk-dates" name="dates" type="text" autocomplete="off" placeholder="${esc(booking.datesPlaceholder)}"></div>
      <div class="bk__actions"><button class="m-btn" id="bk-submit" type="submit"><span class="m-btn__label">${esc(booking.submit)}</span></button></div>
      <div class="bk__confirm" id="bk-confirm" hidden>
        <p class="m-text-5">${esc(booking.confirm)}</p>
        <p class="bk__confirm-id">${esc(booking.confirmId)}${NB}<span id="bk-confirm-id">—</span></p>
        <p class="m-text-6">${esc(booking.confirmNext)}</p>
      </div>
      <p class="bk__home"><a class="m-link" href="${root}">${esc(cta.home)}</a></p>
    </form>
  </div>
</section>`,
  extraScripts: bookingScript,
});

// ---- ONmaps: the user space page (same design; the auth script fills the session) ----------------
const onmapsStyles = `<style data-8b-part="section:onmaps">
@layer sections {
  #onmaps { min-height: 100svh; background: linear-gradient(to bottom, var(--color-11), var(--color-1) 62%); padding: calc(72px + clamp(28px, 5vw, 72px)) var(--space-1) var(--space-2); overflow-x: clip; }
  #onmaps .om__inner { max-width: 1360px; margin: 0 auto; display: grid; gap: 30px; }
  #onmaps .om__head { display: grid; gap: 18px; justify-items: start; }
  #onmaps .om__tagline { color: var(--color-10); }
  #onmaps .om__stripes { display: grid; gap: 4px; width: 100%; }
  #onmaps .om__stripes span { display: block; transform-origin: 50% 0; }
  #onmaps .om__stripes span:nth-child(1) { height: 12px; background: var(--color-5); }
  #onmaps .om__stripes span:nth-child(2) { height: 7px; background: var(--color-4); }
  #onmaps .om__stripes span:nth-child(3) { height: 4px; background: var(--color-6); }
  #onmaps .om__grid { display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); gap: 30px 5vw; align-items: start; }
  #onmaps .om__profile, #onmaps .om__locked { display: grid; gap: 18px; padding: clamp(24px, 3vw, 44px); background: var(--color-9); border-top: 6px solid var(--color-4); align-content: start; }
  #onmaps .om__profile[hidden], #onmaps .om__locked[hidden] { display: none; }
  #onmaps .om__who { display: flex; align-items: center; gap: 16px; }
  #onmaps .om__avatar { display: grid; place-items: center; width: 64px; height: 64px; flex: none; border-radius: 50%; background: var(--color-2); color: var(--color-9); font-family: var(--font-1); font-weight: 700; font-stretch: 75%; font-size: 30px; }
  #onmaps .om__facts { display: grid; margin: 0; }
  #onmaps .om__facts div { padding: 14px 0; border-top: 2px solid var(--color-12); display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); gap: 4px 14px; }
  #onmaps .om__facts dt { color: var(--color-10); }
  #onmaps .om__actions { display: flex; flex-wrap: wrap; align-items: center; gap: 14px 28px; }
  #onmaps .om__note { display: grid; gap: 12px; padding: clamp(24px, 3vw, 44px); background: var(--color-5); align-content: start; }
  @media (max-width: 900px) {
    #onmaps .om__grid { grid-template-columns: minmax(0, 1fr); }
    #onmaps .om__facts div { grid-template-columns: minmax(0, 1fr); }
  }
}
</style>`;

const onmapsPage = root => shell({
  root,
  title: onmaps.metaTitle,
  description: onmaps.intro,
  main: `<!-- onmaps: the user space — the profile once signed in, the sign-in call otherwise -->
<section id="onmaps" data-8b-section="onmaps" aria-labelledby="om-title">
  <div class="om__inner">
    <div class="om__head" data-8b-motion="step">
      <div class="om__stripes" aria-hidden="true"><span data-8b-motion="band"></span><span data-8b-motion="band"></span><span data-8b-motion="band"></span></div>
      <p class="m-text-4 om__tagline">${esc(onmaps.tagline)}</p>
      <h1 class="m-text-2" id="om-title">${esc(onmaps.title)}</h1>
      <p class="m-text-5">${esc(onmaps.intro)}</p>
    </div>
    <div class="om__grid">
      <div class="om__profile" data-auth-profile hidden>
        <div class="om__who">
          <span class="om__avatar" data-auth-fill="avatar" aria-hidden="true">O</span>
          <div><h2 class="m-text-6" data-auth-fill="name">—</h2><p data-auth-fill="email">—</p></div>
        </div>
        <dl class="om__facts">
          <div><dt>${esc(onmaps.labels.name)}</dt><dd data-auth-fill="name">—</dd></div>
          <div><dt>${esc(onmaps.labels.email)}</dt><dd data-auth-fill="email">—</dd></div>
          <div><dt>${esc(onmaps.labels.since)}</dt><dd data-auth-fill="since">—</dd></div>
        </dl>
        <div class="om__actions">
          <button class="m-btn" type="button" data-auth-signout><span class="m-btn__label">${esc(onmaps.signOut)}</span></button>
          <a class="m-link" href="${root}#buildings">${esc(onmaps.backToUniverses)}</a>
        </div>
      </div>
      <div class="om__locked" data-auth-locked>
        <h2 class="m-text-6">${esc(onmaps.lockedTitle)}</h2>
        <p>${esc(onmaps.lockedText)}</p>
        <p><button class="m-btn" type="button" data-auth-open><span class="m-btn__label">${esc(onmaps.lockedButton)}</span></button></p>
      </div>
      <aside class="om__note" data-8b-motion="step">
        <h2 class="m-text-6">${esc(onmaps.noteTitle)}</h2>
        <p>${esc(onmaps.note)}</p>
      </aside>
    </div>
  </div>
</section>`,
  extraStyles: onmapsStyles,
});
mkdirSync(join(site, 'onmaps'), { recursive: true });
writeFileSync(join(site, 'onmaps', 'index.html'), onmapsPage('../'));
console.log('onmaps/index.html');

for (const u of universes) {
  mkdirSync(join(site, u.slug), { recursive: true });
  writeFileSync(join(site, u.slug, 'index.html'), universePage(u, '../'));
  console.log(`${u.slug}/index.html`);
}

// ---- 404 (served at any depth, so its links start from the domain root) ---------------------------
writeFileSync(join(site, '404.html'), shell({
  root: '/',
  title: notFound.metaTitle,
  description: notFound.text,
  robots: 'noindex',
  main: `<!-- lost: the page that missed the departure -->
<section id="lost" data-8b-section="lost" aria-labelledby="lo-title">
  <div class="lo__copy" data-8b-motion="step">
    <div class="m-block lo__block--a"><h1 class="m-text-2" id="lo-title">${esc(notFound.title)}</h1></div>
    <div class="m-block-2 lo__block--b"><p class="m-text-5">${esc(notFound.text)}</p></div>
    <div class="m-block lo__block--c"><a class="m-btn" href="/"><span class="m-btn__label">${esc(notFound.button)}</span></a></div>
  </div>
</section>`,
}));
console.log('404.html');
