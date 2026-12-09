// Generates atlas/index.html, la-mer/index.html, sahara/index.html and 404.html.
// No dependencies. Run from the site folder:  node tools/build-pages.mjs
//
// The pages reuse the home page's own design: fonts, tokens, atoms, navigation, footer and
// motion kit are copied out of index.html, so a design change there carries over on the next run.
// Their text lives in content/universes.mjs.

import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { universes, mysteryNote, placesTitle, placesCredits, cta, booking, notFound, onmaps, gift } from '../content/universes.mjs';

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
// the home page's header carries the hero colour state (data-over-hero, data-ink): other pages start without it
const header = between('<header id="navigation"', '</header>').replace(/ data-over-hero data-ink="[a-z]+"/, '');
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
  /* each town: its photo on the left, then the number, the name and the text */
  #places .pl__item { display: grid; grid-template-columns: clamp(168px, 19vw, 248px) 52px minmax(0, 1fr); grid-template-rows: auto 1fr; gap: 10px 24px; padding: 26px 0 30px; border-bottom: 1px solid var(--color-10); }
  #places .pl__item--plain { grid-template-columns: 0 52px minmax(0, 1fr); column-gap: 12px; }
  #places .pl__photo { grid-column: 1; grid-row: 1 / span 2; align-self: start; aspect-ratio: 4 / 3; border-radius: 14px; overflow: hidden; background: var(--color-12); }
  #places .pl__photo img { display: block; width: 100%; height: 100%; object-fit: cover; transition: scale .6s cubic-bezier(.2, .7, .2, 1); }
  #places .pl__num { grid-column: 2; grid-row: 1 / span 2; padding-top: 9px; color: var(--color-10); }
  #places .pl__item h3, #places .pl__text { grid-column: 3; }
  #places .pl__text { max-width: 60ch; }
  #places .pl__credits { grid-column: 2; margin: 0; font-size: 14px; }
  @media (hover: hover) and (prefers-reduced-motion: no-preference) { #places .pl__item:hover .pl__photo img { scale: 1.05; } }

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
  /* the request code: copied with one click, then pasted next to the trip thread in ONMAP */
  #booking .bk__code { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 20px; }
  #booking .bk__copy { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 8px 16px; border: 2px solid var(--color-2); background: var(--color-9); color: var(--color-2); font: inherit; font-weight: 700; cursor: pointer; transition: background-color .25s, color .25s; }
  #booking .bk__copy:hover, #booking .bk__copy.is-done { background: var(--color-2); color: var(--color-9); }
  #booking .bk__copy:focus-visible { outline: 2px solid var(--color-2); outline-offset: 3px; }
  #booking .bk__copy svg { width: 18px; height: 18px; flex: none; }
  #booking .bk__hint a { white-space: nowrap; }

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
    /* phones: a smaller photo stays on the left of the number and the name; the text runs full width below */
    #places .pl__item { grid-template-columns: 112px minmax(0, 1fr); grid-template-rows: auto auto auto; gap: 4px 16px; padding: 22px 0 26px; }
    #places .pl__item--plain { grid-template-columns: 0 minmax(0, 1fr); column-gap: 0; }
    #places .pl__photo { grid-row: 1 / span 2; border-radius: 12px; }
    #places .pl__num { grid-column: 2; grid-row: 1; align-self: end; padding-top: 0; }
    #places .pl__item h3 { grid-column: 2; grid-row: 2; align-self: start; overflow-wrap: anywhere; }
    #places .pl__text { grid-column: 1 / -1; grid-row: 3; padding-top: 12px; }
    #places .pl__credits { grid-column: 1; }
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
  var CODE = /^M[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{4}$/;
  // With online accounts switched on, the code is issued and stored by /api/booking, so ONMAP can find it
  // later from any device; otherwise (or if the API is slow) the page makes the code itself.
  var issueCode = function (payload) {
    if (!window.fetch) return Promise.resolve(null);
    var json = function (response) { return response.ok ? response.json() : null; };
    var ask = fetch('/api/auth/config', { headers: { 'Accept': 'application/json' } }).then(json).then(function (config) {
      if (!config || !config.accounts) return null;
      return fetch('/api/booking', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(payload) })
        .then(json).then(function (data) { return data && CODE.test(data.code) ? data.code : null; });
    }).catch(function () { return null; });
    var late = new Promise(function (resolve) { setTimeout(function () { resolve(null); }, 6000); });
    return Promise.race([ask, late]);
  };
  // every request made on this device is remembered, so ONMAP recognises its code in device-local mode
  var remember = function (record) {
    try {
      var list = JSON.parse(localStorage.getItem('offmaps.bookings') || '[]');
      if (!Array.isArray(list)) list = [];
      list = list.filter(function (item) { return item && item.code !== record.code; });
      list.unshift(record);
      localStorage.setItem('offmaps.bookings', JSON.stringify(list.slice(0, 20)));
    } catch (error) { /* private mode: the code still works by hand */ }
  };
  var copyButton = document.getElementById('bk-copy');
  var copyLabel = copyButton.querySelector('span');
  var copyText = copyLabel.textContent, copyTimer = null;
  var copyByHand = function (text) {
    var area = document.createElement('textarea');
    area.value = text; area.setAttribute('readonly', ''); area.style.position = 'fixed'; area.style.opacity = '0';
    document.body.appendChild(area); area.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (error) { ok = false; }
    area.remove();
    return ok;
  };
  var copied = function (ok) {
    copyLabel.textContent = copyButton.getAttribute(ok ? 'data-copied' : 'data-failed');
    copyButton.classList.toggle('is-done', ok);
    if (!ok) { var range = document.createRange(); range.selectNodeContents(confirmId); var pick = getSelection(); pick.removeAllRanges(); pick.addRange(range); }
    clearTimeout(copyTimer);
    copyTimer = setTimeout(function () { copyLabel.textContent = copyText; copyButton.classList.remove('is-done'); }, 2600);
  };
  copyButton.addEventListener('click', function () {
    var code = confirmId.textContent.trim();
    if (!CODE.test(code)) return;
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(code).then(function () { copied(true); }, function () { copied(copyByHand(code)); });
    else copied(copyByHand(code));
  });
  var submit = document.getElementById('bk-submit');
  var openReservation = function () {
    if (!card.checkValidity()) { card.reportValidity(); return; }
    var dates = datesInput ? datesInput.value.trim() : '';
    var mail = field('bk-email');
    var payload = { univers: univers, adultes: state.adultes, enfants: state.enfants, nom: field('bk-nom'), telephone: field('bk-tel'), email: mail, ville: field('bk-ville'), dates: dates };
    submit.disabled = true;
    issueCode(payload).then(function (issued) {
      submit.disabled = false;
      confirmed(issued || makeId(), dates, mail);
    });
  };
  var confirmed = function (id, dates, mail) {
    // the request is confirmed on the page itself: no redirect, no mail application
    confirmId.textContent = id;
    confirmBox.hidden = false;
    confirmBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    remember({ code: id, univers: univers, adultes: state.adultes, enfants: state.enfants, dates: dates, at: new Date().toISOString() });
    // the same request is emailed to the agency: demande ID, travellers and contact details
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

// ---- town photos (images/offmaps/villes/<slug>.webp; credits and alt texts in credits.json) -----
const villes = join(site, 'images', 'offmaps', 'villes');
const photoCredits = existsSync(join(villes, 'credits.json')) ? JSON.parse(readFileSync(join(villes, 'credits.json'), 'utf8')) : [];
const slugOf = name => name.normalize('NFD').replace(/[^ -~]/g, '').toLowerCase().replace(/'/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const placePhoto = (place, root) => {
  const slug = place.photo ?? slugOf(place.name);
  if (!existsSync(join(villes, `${slug}.webp`))) return '';
  const alt = photoCredits.find(entry => entry.slug === slug)?.alt ?? place.name;
  const small = existsSync(join(villes, `${slug}-480.webp`)) ? ` srcset="${root}images/offmaps/villes/${slug}-480.webp 480w, ${root}images/offmaps/villes/${slug}.webp 960w" sizes="(max-width: 900px) 112px, 248px"` : '';
  return `<div class="pl__photo"><img src="${root}images/offmaps/villes/${slug}.webp"${small} alt="${esc(alt)}" width="960" height="720" loading="lazy" decoding="async"></div>`;
};

// ---- page shell ------------------------------------------------------------------------------
// ---- universe themes: each universe page wears its own palette ---------------------------------
// Only html[data-univers] pages get this block, so the home page, ONMAP and 404 keep the OFFmaps tokens.
// Each theme re-maps the shared tokens (header, buttons, blocks, footer follow) and adds --theme-* values
// for the page gradient. Every text pair was checked at 4.5:1 or more against every gradient stop.
const themeColors = { 'la-mer': '#dcebf5', sahara: '#f6e7cd', atlas: '#e0e6e2' };
const themeStyles = `<style data-8b-part="section:univers-theme">
@layer tokens {
  /* La Mer: ocean blues, sea-foam, a coral seal */
  html[data-univers="la-mer"] {
    --color-1: #dcebf5; --color-2: #0d2536; --color-3: #f1f7fb; --color-4: #17608c; --color-5: #8fcbe3; --color-6: #1f7f86;
    --color-7: #1e4f8f; --color-8: #d9573f; --color-10: #355468; --color-11: #a6d0ea; --color-12: #cfe5f1;
    --theme-heading: #0b4a72;
    --theme-page: linear-gradient(180deg, #a6d0ea 0%, #dcebf5 34%, #b5dfe6 70%, #9fcde2 100%);
    --theme-glow: radial-gradient(120% 60% at 85% 0%, rgb(255 255 255 / .55), transparent 60%);
  }
  /* Sahara: warm sand, gold, a burnt-orange sun */
  html[data-univers="sahara"] {
    --color-1: #f6e7cd; --color-2: #2c1a0c; --color-3: #fcf4e6; --color-4: #a8481a; --color-5: #ebb54e; --color-6: #8c5e26;
    --color-7: #7a3b12; --color-8: #c63d1d; --color-10: #664427; --color-11: #f2c98c; --color-12: #eed6ae;
    --theme-heading: #86340d;
    --theme-page: linear-gradient(160deg, #f7d49a 0%, #f6e7cd 38%, #f0c48a 72%, #ecba86 100%);
    --theme-glow: radial-gradient(90% 55% at 100% 0%, rgb(255 214 140 / .6), transparent 65%);
  }
  /* Atlas: deep forest green, slate, cool stone */
  html[data-univers="atlas"] {
    --color-1: #e0e6e2; --color-2: #15221d; --color-3: #f2f4f1; --color-4: #2c5a46; --color-5: #a8bfb0; --color-6: #4a5a66;
    --color-7: #2c3e50; --color-8: #8f4f32; --color-10: #43524c; --color-11: #b6c3c7; --color-12: #d2dbd5;
    --theme-heading: #1f4636;
    --theme-page: linear-gradient(200deg, #b6c3c7 0%, #e0e6e2 36%, #c7d3cb 72%, #b5c5ba 100%);
    --theme-glow: radial-gradient(110% 60% at 0% 0%, rgb(255 255 255 / .5), transparent 60%);
  }
}
@layer sections {
  /* the gradient sits on a fixed layer behind the whole page and fades in when the page opens */
  html[data-univers] { background: var(--color-1); }
  html[data-univers] body { background: transparent; }
  html[data-univers] body::before { content: ""; position: fixed; inset: 0; z-index: -1; pointer-events: none; background: var(--theme-glow), var(--theme-page); }
  html[data-univers] #universe, html[data-univers] #mystery { background: transparent; }
  html[data-univers] #places { background: color-mix(in srgb, var(--color-9) 58%, transparent); }
  html[data-univers] #booking { background: color-mix(in srgb, var(--color-12) 55%, transparent); }
  /* accents: titles, borders and highlights take the theme */
  html[data-univers] #universe .un__title, html[data-univers] #places h2, html[data-univers] #booking h2 { color: var(--theme-heading); }
  html[data-univers] #places .pl__item h3 { color: var(--theme-heading); }
  html[data-univers] #places .pl__num { color: var(--color-4); }
  html[data-univers] #places .pl__list { border-top-color: var(--color-4); }
  html[data-univers] #places .pl__photo { box-shadow: 0 0 0 3px var(--color-9), 0 0 0 5px var(--color-5); }
  html[data-univers] #booking .bk__input { border-color: var(--color-5); }
  html[data-univers] #booking .bk__input:focus { border-color: var(--color-4); }
  html[data-univers] #booking .bk__stepper button { border-color: var(--color-4); color: var(--color-4); }
  html[data-univers] #booking .bk__stepper button:hover:not(:disabled) { background: var(--color-4); color: var(--color-9); }
  html[data-univers] #booking .m-btn { background: var(--color-4); border-color: var(--color-4); }
  html[data-univers] #navigation { border-bottom-color: var(--color-4); }
  @media (prefers-reduced-motion: no-preference) {
    html[data-univers] body::before { animation: theme-in 1.1s cubic-bezier(.2, .7, .2, 1) both; }
    html[data-univers] #universe .un__title { animation: theme-ink 1.1s ease both; }
  }
  @keyframes theme-in { from { opacity: 0; transform: scale(1.04); } to { opacity: 1; transform: none; } }
  @keyframes theme-ink { from { color: var(--color-2); } }
}
</style>`;

// universe photos come in two sizes: <name>-768.webp for phones, <name>.webp for large screens
const photoSizes = '(max-width: 900px) 84vw, 34vw';
const photoSrcset = (photo, root) => {
  const small = photo.src.replace(/\.webp$/, '-768.webp');
  return `${existsSync(join(site, small)) ? `${root}${small} 768w, ` : ''}${root}${photo.src} ${photo.width}w`;
};

const shell = ({ root, title, description, image, robots, main, extraScripts = '', extraStyles = '', space = '', univers = '', themeColor = '#d9e4f0' }) => `<!doctype html>
<!--
  OFFmaps — voyage mystère au Maroc. Built on the free website template by 8B: https://8b.com/templates/midblock/
  MIT License (code) https://8b.com/ · Photos: Unsplash License, see CREDITS.md · Fonts: Google Fonts (OFL)
  Generated by tools/build-pages.mjs from index.html and content/universes.mjs: edit those, not this file.
-->
<html lang="fr"${space ? ` data-space="${space}"` : ''}${univers ? ` data-univers="${univers}"` : ''}>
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
<link rel="icon" href="${root}favicon-32x32.png" type="image/png" sizes="32x32">
<link rel="icon" href="${root}favicon-16x16.png" type="image/png" sizes="16x16">
<link rel="icon" href="${root}favicon.ico" sizes="16x16 32x32 48x48">
<link rel="apple-touch-icon" href="${root}apple-touch-icon.png" sizes="180x180">
<link rel="manifest" href="${root}site.webmanifest">
<meta name="theme-color" content="${themeColor}">${image ? `\n<link rel="preload" as="image" type="image/webp" imagesrcset="${photoSrcset(image, root)}" imagesizes="${photoSizes}" fetchpriority="high">` : ''}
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
  univers: u.slug,
  themeColor: themeColors[u.slug],
  extraStyles: themeStyles,
  title: u.meta.title,
  description: u.meta.description,
  image: u.photo,
  main: `<!-- universe: name and tagline on stepped blocks, the intro, one photo of the theme -->
<section id="universe" data-8b-section="universe" aria-labelledby="un-title">
  <div class="un__grid">
    <div class="un__copy" data-8b-motion="step">
      <div class="m-block un__block un__block--a"><p class="m-text-4 un__tagline">${esc(u.tagline)}</p><h1 class="un__title" id="un-title">${esc(u.name)}</h1></div>
      <div class="m-block-2 un__block un__block--b"><p class="m-text-5">${esc(u.intro)}</p></div>
    </div>
    <div class="m-photo un__photo" data-8b-motion="resolve"><img class="m-photo__img" src="${root}${u.photo.src}" srcset="${photoSrcset(u.photo, root)}" sizes="${photoSizes}" alt="${esc(u.photo.alt)}" width="${u.photo.width}" height="${u.photo.height}" fetchpriority="high" style="object-position: ${u.photo.position}"></div>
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
${u.places.map((place, index) => `      <li class="pl__item${placePhoto(place, root) ? '' : ' pl__item--plain'}">${placePhoto(place, root)}<p class="m-text-4 pl__num" aria-hidden="true">${String(index + 1).padStart(2, '0')}</p><h3 class="m-text-6">${esc(place.name)}</h3><p class="pl__text">${esc(place.text)}</p></li>`).join('\n')}
    </ol>${photoCredits.length ? `<p class="pl__credits"><a class="m-link" href="${root}CREDITS.md">${esc(placesCredits)}</a></p>` : ''}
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
        <div class="bk__code">
          <p class="bk__confirm-id">${esc(booking.confirmId)}${NB}<span id="bk-confirm-id">—</span></p>
          <button class="bk__copy" id="bk-copy" type="button" data-copied="${esc(booking.copied)}" data-failed="${esc(booking.copyFailed)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="1"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg><span aria-live="polite">${esc(booking.copy)}</span></button>
        </div>
        <p class="m-text-6">${esc(booking.confirmNext)}</p>
        <p class="m-text-6 bk__hint">${esc(booking.codeHint)} <a class="m-link" href="${root}onmaps/">${esc(booking.codeLink)}</a></p>
      </div>
      <p class="bk__home"><a class="m-link" href="${root}">${esc(cta.home)}</a></p>
    </form>
  </div>
</section>`,
  extraScripts: bookingScript,
});

// ---- ONMAP: the user space page (same design; the auth script fills the session) ----------------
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
  /* the profile: round picture (the chosen emoji) on the left, the full name beside it */
  #onmaps .om__who { display: flex; align-items: center; gap: clamp(16px, 2.4vw, 26px); }
  #onmaps .om__face { display: grid; justify-items: center; gap: 8px; flex: none; }
  #onmaps .om__avatar { display: grid; place-items: center; width: clamp(76px, 8vw, 96px); aspect-ratio: 1; border-radius: 50%; background: var(--color-3); border: 2px solid var(--color-2); color: var(--color-2); font-family: var(--font-1); font-weight: 700; font-stretch: 75%; font-size: clamp(34px, 3.4vw, 42px); line-height: 1; }
  #onmaps .om__avatar.is-emoji { font-family: var(--font-2); font-size: clamp(40px, 4.4vw, 54px); }
  #onmaps .om__face-edit { min-height: 32px; padding: 4px 10px; border: 2px solid var(--color-2); background: transparent; color: var(--color-2); font: inherit; font-size: 13px; font-weight: 600; cursor: pointer; white-space: nowrap; transition: background-color .25s, color .25s; }
  #onmaps .om__face-edit:hover, #onmaps .om__face-edit[aria-expanded="true"] { background: var(--color-2); color: var(--color-9); }
  #onmaps .om__face-edit:focus-visible, #onmaps .om__emojis button:focus-visible { outline: 2px solid var(--color-4); outline-offset: 2px; }
  #onmaps .om__id { display: grid; gap: 6px; min-width: 0; }
  #onmaps .om__name { font-size: clamp(28px, 2.4vw + 12px, 42px); overflow-wrap: anywhere; }
  #onmaps .om__mail { color: var(--color-10); overflow-wrap: anywhere; }
  #onmaps .om__picker { display: grid; gap: 10px; padding: 16px; border: 1px solid var(--color-2); border-radius: 10px; background: var(--color-3); }
  #onmaps .om__picker[hidden] { display: none; }
  #onmaps .om__picker-title { font-weight: 700; }
  #onmaps .om__picker-hint { font-size: 14px; color: var(--color-10); }
  #onmaps .om__emojis { display: grid; grid-template-columns: repeat(auto-fill, minmax(46px, 1fr)); gap: 8px; }
  #onmaps .om__emojis button { display: grid; place-items: center; min-height: 46px; padding: 0; border: 2px solid var(--color-12); background: var(--color-9); font-size: 24px; line-height: 1; cursor: pointer; transition: border-color .25s, background-color .25s; }
  #onmaps .om__emojis button:hover { border-color: var(--color-2); }
  #onmaps .om__emojis button[aria-pressed="true"] { border-color: var(--color-4); background: var(--color-3); }
  #onmaps .om__picker-status:empty { display: none; }
  #onmaps .om__picker-status { font-size: 14px; font-weight: 600; color: var(--color-4); }
  #onmaps .om__facts { display: grid; margin: 0; }
  #onmaps .om__facts div { padding: 14px 0; border-top: 2px solid var(--color-12); display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); gap: 4px 14px; }
  #onmaps .om__facts dt { color: var(--color-10); }
  #onmaps .om__facts dd { margin: 0; overflow-wrap: anywhere; min-width: 0; }
  #onmaps .om__actions { display: flex; flex-wrap: wrap; align-items: center; gap: 14px 28px; }
  #onmaps .om__note { display: grid; gap: 12px; padding: clamp(24px, 3vw, 44px); background: var(--color-5); align-content: start; }

  /* trip tracker: one thread from the starting point to the destination, the traveller's marker on it */
  #onmaps .tr { display: grid; gap: 26px; padding: clamp(24px, 3vw, 44px); background: var(--color-2); color: var(--color-9); border-top: 6px solid var(--color-4); }
  #onmaps .tr[hidden] { display: none; }
  #onmaps .tr__head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 6px 24px; }
  #onmaps .tr__kind { color: var(--color-5); }
  #onmaps .tr__now { max-width: 34ch; text-wrap: balance; margin: 0; }
  /* the request code, pasted next to the thread, ties the tracker to the traveller's ticket */
  #onmaps .tr__top { display: grid; grid-template-columns: minmax(0, 1fr) minmax(260px, 360px); gap: 20px 5vw; align-items: start; }
  #onmaps .tr__code { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; padding: 16px; border: 2px dashed rgba(255, 255, 255, .36); }
  #onmaps .tr__code-label { font-size: 13px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: var(--color-5); }
  #onmaps .tr__code-row { display: flex; flex-wrap: wrap; gap: 8px; }
  #onmaps .tr__code-input { flex: 1 1 8ch; min-width: 0; min-height: 46px; padding: 8px 12px; border: 2px solid var(--color-9); background: transparent; color: var(--color-9); font: inherit; font-family: var(--font-1); font-size: 22px; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; }
  #onmaps .tr__code-input::placeholder { color: rgba(255, 255, 255, .5); letter-spacing: .04em; text-transform: none; }
  #onmaps .tr__code-input:focus-visible { outline: 2px solid var(--color-5); outline-offset: 2px; }
  #onmaps .tr__code-go { flex: 1 1 auto; min-height: 46px; padding: 8px 14px; border: 2px solid var(--color-9); background: var(--color-9); color: var(--color-2); font: inherit; font-weight: 700; cursor: pointer; transition: background-color .25s, border-color .25s; }
  #onmaps .tr__code-go:hover { background: var(--color-5); border-color: var(--color-5); }
  #onmaps .tr__code-go:disabled { opacity: .6; cursor: progress; }
  #onmaps .tr__code-go:focus-visible { outline: 2px solid var(--color-5); outline-offset: 2px; }
  #onmaps .tr__code-status { margin: 0; min-height: 1.3em; font-size: 14px; color: rgba(255, 255, 255, .82); }
  #onmaps .tr__code-status[data-tone="error"] { color: #ffc2b3; }
  #onmaps .tr__line { position: relative; --n: 2; --progress: 0; padding-top: 36px; }
  #onmaps .tr__rail, #onmaps .tr__fill { position: absolute; top: 46px; left: calc(50% / var(--n)); height: 4px; }
  #onmaps .tr__rail { right: calc(50% / var(--n)); background: rgba(255, 255, 255, .24); }
  #onmaps .tr__fill { width: calc((100% - 100% / var(--n)) * var(--progress)); background: var(--color-5); }
  #onmaps .tr__here { position: absolute; z-index: 2; top: 48px; left: calc(50% / var(--n) + (100% - 100% / var(--n)) * var(--progress)); translate: -50% -50%; width: 20px; height: 20px; border-radius: 50%; background: var(--color-9); border: 5px solid var(--color-4); }
  #onmaps .tr__here::after { content: ""; position: absolute; inset: -11px; border-radius: 50%; border: 2px solid var(--color-5); opacity: 0; }
  #onmaps .tr__here-label { position: absolute; bottom: 22px; left: 50%; translate: -50% 0; padding: 4px 9px; background: var(--color-4); color: var(--color-9); font-size: 12px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; white-space: nowrap; }
  #onmaps .tr__stops { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); }
  #onmaps .tr__stop { display: grid; justify-items: center; align-content: start; gap: 4px; padding: 0 4px; text-align: center; font-size: 14px; line-height: 1.3; color: rgba(255, 255, 255, .72); }
  #onmaps .tr__stop::before { content: ""; position: relative; z-index: 1; box-sizing: border-box; width: 16px; height: 16px; margin: 4px 0 8px; border-radius: 50%; background: var(--color-2); border: 3px solid rgba(255, 255, 255, .5); }
  #onmaps .tr__stop.is-done::before { background: var(--color-5); border-color: var(--color-5); }
  #onmaps .tr__stop:first-child::before, #onmaps .tr__stop:last-child::before { border-radius: 0; }
  #onmaps .tr__stop b { font-size: 16px; font-weight: 700; color: var(--color-9); overflow-wrap: anywhere; }
  #onmaps .tr__stop.is-secret b { font-family: var(--font-1); font-size: 22px; line-height: 1; color: var(--color-5); }
  #onmaps .tr__facts { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0 24px; margin: 0; }
  #onmaps .tr__facts div { padding-top: 14px; border-top: 2px solid rgba(255, 255, 255, .24); display: grid; gap: 4px; align-content: start; }
  #onmaps .tr__facts dt { font-size: 13px; letter-spacing: .08em; text-transform: uppercase; color: var(--color-5); }
  #onmaps .tr__facts dd { margin: 0; font-size: 18px; font-weight: 600; }
  #onmaps .tr__foot { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 24px; font-size: 14px; color: rgba(255, 255, 255, .78); }
  #onmaps .tr__foot p { margin: 0; max-width: 62ch; }
  #onmaps .tr__geo { min-height: 44px; padding: 8px 16px; border: 2px solid var(--color-9); background: transparent; color: var(--color-9); font: inherit; font-weight: 600; cursor: pointer; transition: background-color .25s, color .25s; }
  #onmaps .tr__geo:hover { background: var(--color-9); color: var(--color-2); }
  #onmaps .tr__geo:focus-visible { outline-color: var(--color-5); }
  #onmaps .tr__geo[hidden] { display: none; }
  @media (prefers-reduced-motion: no-preference) {
    #onmaps .tr__fill { transition: width 1.2s cubic-bezier(.3, .7, .2, 1), height 1.2s cubic-bezier(.3, .7, .2, 1); }
    #onmaps .tr__here { transition: left 1.2s cubic-bezier(.3, .7, .2, 1), top 1.2s cubic-bezier(.3, .7, .2, 1); }
    #onmaps .tr.is-moving .tr__here::after { animation: tr-pulse 2.4s ease-out infinite; }
  }
  @keyframes tr-pulse { from { opacity: .9; scale: .5; } to { opacity: 0; scale: 1.25; } }
  @media (max-width: 900px) {
    #onmaps .om__grid { grid-template-columns: minmax(0, 1fr); }
    #onmaps .tr__top { grid-template-columns: minmax(0, 1fr); }
    #onmaps .om__facts div { grid-template-columns: minmax(0, 1fr); }
  }
  @media (max-width: 760px) {
    /* phones: the thread runs top to bottom, one stop per row */
    #onmaps .tr__line { --row: 54px; padding-top: 0; }
    #onmaps .tr__rail, #onmaps .tr__fill { top: calc(var(--row) / 2); left: 6px; right: auto; width: 4px; height: calc(var(--row) * (var(--n) - 1)); }
    #onmaps .tr__fill { height: calc(var(--row) * (var(--n) - 1) * var(--progress)); }
    #onmaps .tr__here { left: 8px; top: calc(var(--row) / 2 + var(--row) * (var(--n) - 1) * var(--progress)); }
    #onmaps .tr__here-label { display: none; }
    #onmaps .tr__stops { grid-template-columns: minmax(0, 1fr); }
    #onmaps .tr__stop { grid-template-columns: 16px minmax(0, 1fr) auto; justify-items: start; align-items: center; align-content: center; gap: 14px; height: var(--row); padding: 0; text-align: left; }
    #onmaps .tr__stop::before { margin: 0; }
    #onmaps .tr__facts { grid-template-columns: minmax(0, 1fr); gap: 12px; }
  }

}
</style>`;

// ---- trip tracker script (ONMAP only) ----------------------------------------------------------
// Fed by /api/trip for a signed-in member with a journey; otherwise it plays the example from content/universes.mjs.
const tripScript = `<script data-8b-part="section-script:trip">
(() => {
  var box = document.querySelector('[data-trip]');
  if (!box) return;
  var TEXT = ${JSON.stringify({ ...Object.fromEntries(Object.entries(onmaps.trip).filter(([, value]) => typeof value === 'string').map(([key, value]) => [key, typo(value)])) })};
  var DEMO = ${JSON.stringify({ stops: onmaps.trip.demoStops, elapsed: onmaps.trip.demoElapsedMin })};
  var MIN = 60000, NB = String.fromCharCode(160); // non-breaking space: « 3 h » never splits over two lines
  var part = function (name) { return box.querySelector('[data-trip-' + name + ']'); };
  var line = part('line'), list = part('stops');
  var trip = null, isDemo = false, position = null, watchId = null, timer = null;
  var online = false, ticket = null; // ticket: { code, univers } once a request code is linked
  var CODE = /^M[A-HJKMNP-Z2-9]{4}$/;
  var readJSON = function (key, fallback) { try { var raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch (error) { return fallback; } };
  var writeJSON = function (key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (error) { /* private mode: linked for this visit only */ } };
  var cleanTicket = function (value) { return value && CODE.test(String(value.code || '')) ? { code: String(value.code), univers: String(value.univers || '').slice(0, 40) } : null; };

  var clock = function (time) { return new Date(time).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); };
  var day = function (time) {
    var date = new Date(time), today = new Date();
    return date.toDateString() === today.toDateString() ? '' : date.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }) + ' · ';
  };
  var span = function (ms) {
    var total = Math.max(0, Math.round(ms / MIN)), d = Math.floor(total / 1440), h = Math.floor(total % 1440 / 60), m = total % 60;
    if (d) return d + NB + 'j' + (h ? ' ' + h + NB + 'h' : '');
    if (h) return h + NB + 'h' + (m ? NB + String(m).padStart(2, '0') : '');
    return Math.max(1, m) + NB + 'min';
  };
  var from = function (name) { return (/^[aeiouyhàâéèêîôû]/i.test(name) ? 'd’' : 'de ') + name; };
  // the mystery stays whole: only the first two stops are named, the others show « ? » and their arrival time
  var SHOWN = 2;
  var shown = function (k) { return k < SHOWN; };
  var nameOf = function (k) { return shown(k) ? trip.stops[k].name : '?'; };
  var stepName = function (k) { return k === trip.stops.length - 1 ? 'votre destination' : 'l’étape ' + (k + 1); };
  var at = function (k) { return shown(k) ? 'à ' + trip.stops[k].name : 'à ' + stepName(k); };

  var demoTrip = function () {
    var start = Date.now() - DEMO.elapsed * MIN;
    var stops = DEMO.stops.map(function (stop) { return { name: stop.name, at: start + stop.min * MIN, lat: stop.lat, lng: stop.lng }; });
    return { label: '', stops: stops };
  };
  var normalise = function (data) {
    var stops = (data.stops || []).map(function (stop) { return { name: String(stop.name), at: Date.parse(stop.at), lat: stop.lat, lng: stop.lng }; })
      .filter(function (stop) { return stop.name && !isNaN(stop.at); }).sort(function (a, b) { return a.at - b.at; });
    return stops.length > 1 ? { label: String(data.label || ''), stops: stops } : null;
  };

  // where the traveller is on the thread: segment index and fraction of it
  var byClock = function (now) {
    var stops = trip.stops, last = stops.length - 1;
    if (now < stops[0].at) return { i: 0, f: 0, state: 'before' };
    if (now >= stops[last].at) return { i: last - 1, f: 1, state: 'arrived' };
    for (var i = 0; i < last; i++) {
      if (now < stops[i + 1].at) return { i: i, f: (now - stops[i].at) / Math.max(1, stops[i + 1].at - stops[i].at), state: 'moving' };
    }
    return { i: last - 1, f: 1, state: 'arrived' };
  };
  var byPosition = function (lat, lng) {
    var stops = trip.stops, best = null, k = Math.cos(lat * Math.PI / 180);
    for (var i = 0; i < stops.length - 1; i++) {
      var a = stops[i], b = stops[i + 1];
      if (typeof a.lat !== 'number' || typeof b.lat !== 'number') continue;
      var ax = (a.lng - lng) * k * 111.32, ay = (a.lat - lat) * 110.57, bx = (b.lng - lng) * k * 111.32, by = (b.lat - lat) * 110.57;
      var dx = bx - ax, dy = by - ay, f = Math.min(1, Math.max(0, -(ax * dx + ay * dy) / Math.max(1e-9, dx * dx + dy * dy)));
      var km = Math.hypot(ax + f * dx, ay + f * dy);
      if (!best || km < best.km) best = { i: i, f: f, km: km };
    }
    return best;
  };

  var render = function () {
    if (!trip) return;
    var stops = trip.stops, last = stops.length - 1, now = Date.now();
    var where = byClock(now), source = 'clock';
    if (position) {
      var spot = byPosition(position.lat, position.lng);
      if (spot && spot.km <= 80) { where = { i: spot.i, f: spot.f, state: spot.i === last - 1 && spot.f > .985 ? 'arrived' : 'moving' }; source = 'gps'; }
      else if (spot) source = 'far';
    }
    var progress = (where.i + where.f) / last;
    var reach = stops[where.i].at + where.f * (stops[where.i + 1].at - stops[where.i].at); // scheduled time of this point
    var left = source === 'gps' ? stops[last].at - reach : stops[last].at - now;
    var sentence;
    if (where.state === 'before') sentence = 'Départ ' + from(stops[0].name) + ' dans ' + span(stops[0].at - now) + '.';
    else if (where.state === 'arrived') sentence = (shown(last) ? 'Vous voilà à ' + stops[last].name : 'Vous voilà à destination') + '. Bon séjour.';
    else {
      var a = where.i, b = where.i + 1, place;
      if (where.f < .08) place = at(a);
      else if (where.f > .92) place = at(b);
      else if (shown(b)) place = 'entre ' + stops[a].name + ' et ' + stops[b].name;
      else place = 'en route vers ' + stepName(b);
      // when the place already speaks of the destination, the time left is enough
      sentence = place === 'à votre destination' ? 'Vous arrivez à destination — encore ' + span(left) + '.'
        : 'Vous êtes ' + place + ' — encore ' + span(left) + (/votre destination$/.test(place) ? '.' : ' avant votre destination.');
    }
    part('now').textContent = sentence;
    line.style.setProperty('--progress', progress.toFixed(4));
    line.setAttribute('aria-label', sentence + ' Trajet : ' + stops.map(function (stop, k) { return shown(k) ? stop.name : 'étape secrète, arrivée prévue à ' + clock(stop.at); }).join(', ') + '.');
    box.classList.toggle('is-moving', where.state === 'moving');
    Array.prototype.forEach.call(list.children, function (item, index) { item.classList.toggle('is-done', index / last <= progress + 1e-6); });
    part('left').textContent = where.state === 'arrived' ? 'Arrivé' : where.state === 'before' ? span(stops[last].at - stops[0].at) + ' de route' : span(left);
    var status = part('geo-status');
    status.textContent = source === 'gps' ? 'Suivi calé sur votre position.' : source === 'far' ? 'Votre position est loin de ce trajet : le suivi reste calé sur l’horaire.' : status.getAttribute('data-message') || '';
  };

  var show = function (data, demo) {
    trip = data; isDemo = demo;
    var stops = trip.stops, last = stops.length - 1;
    var ticketName = ticket ? TEXT.kindTicket + (ticket.univers ? ' ' + ticket.univers : '') + ' · ' + ticket.code : '';
    part('kind').textContent = demo ? (ticketName || TEXT.kindDemo) : ((trip.label || TEXT.kindReal) + (ticket && (trip.label || '').indexOf(ticket.code) < 0 ? ' · ' + ticket.code : ''));
    line.style.setProperty('--n', stops.length);
    list.textContent = '';
    stops.forEach(function (stop, k) {
      var item = document.createElement('li'), name = document.createElement('b'), time = document.createElement('span');
      item.className = shown(k) ? 'tr__stop' : 'tr__stop is-secret';
      name.textContent = nameOf(k);
      time.textContent = clock(stop.at);
      item.append(name, time);
      list.append(item);
    });
    part('start').textContent = stops[0].name + ' · ' + day(stops[0].at) + clock(stops[0].at);
    part('end').textContent = nameOf(last) + ' · ' + day(stops[last].at) + clock(stops[last].at);
    var note = part('note');
    note.hidden = !demo;
    note.textContent = ticket ? TEXT.codeWaiting : TEXT.demoNote;
    part('geo').hidden = !('geolocation' in navigator) || !stops.every(function (stop) { return typeof stop.lat === 'number' && typeof stop.lng === 'number'; });
    box.hidden = false;
    render();
    clearInterval(timer);
    timer = setInterval(render, 15000);
  };

  part('geo').addEventListener('click', function () {
    var button = part('geo'), status = part('geo-status');
    if (watchId !== null) {
      navigator.geolocation.clearWatch(watchId); watchId = null; position = null;
      button.textContent = TEXT.geoButton; status.setAttribute('data-message', ''); render();
      return;
    }
    status.setAttribute('data-message', 'Recherche de votre position…'); render();
    watchId = navigator.geolocation.watchPosition(function (fix) {
      position = { lat: fix.coords.latitude, lng: fix.coords.longitude };
      button.textContent = TEXT.geoStop; status.setAttribute('data-message', ''); render();
    }, function (error) {
      navigator.geolocation.clearWatch(watchId); watchId = null; position = null;
      button.textContent = TEXT.geoButton;
      status.setAttribute('data-message', error && error.code === 1 ? 'Position non partagée : le suivi reste calé sur l’horaire.' : 'Position introuvable pour le moment : le suivi reste calé sur l’horaire.');
      render();
    }, { enableHighAccuracy: false, maximumAge: 60000, timeout: 20000 });
  });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) render(); });

  // ---- the request code: pasted here, it ties the thread to the traveller's ticket ----
  var codeForm = part('code'), codeInput = codeForm.querySelector('input'), codeGo = codeForm.querySelector('button'), codeStatus = part('code-status');
  var say = function (text, tone) { codeStatus.textContent = text || ''; if (tone) codeStatus.setAttribute('data-tone', tone); else codeStatus.removeAttribute('data-tone'); };
  var setTicket = function (value) { ticket = cleanTicket(value); if (ticket) codeInput.value = ticket.code; };
  codeInput.addEventListener('input', function () { say(''); });
  codeForm.addEventListener('submit', function (event) {
    event.preventDefault();
    var code = codeInput.value.trim().toUpperCase().replace(/[ .-]/g, '');
    codeInput.value = code;
    if (!CODE.test(code)) { say(TEXT.codeBad, 'error'); codeInput.focus(); return; }
    if (!online) {
      // device-local mode: requests made on this device are known; another code is linked as typed
      var known = (readJSON('offmaps.bookings', []) || []).filter(function (item) { return item && item.code === code; })[0];
      setTicket({ code: code, univers: known ? known.univers : '' });
      writeJSON('offmaps.ticket', ticket);
      show(demoTrip(), true);
      say(TEXT.codeLinked);
      return;
    }
    codeGo.disabled = true;
    say('…');
    fetch('/api/ticket', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify({ code: code }) })
      .then(function (response) { return response.json().catch(function () { return {}; }).then(function (data) { return { status: response.status, data: data }; }); })
      .then(function (answer) {
        codeGo.disabled = false;
        if (answer.status === 404) { say(TEXT.codeUnknown, 'error'); return; }
        if (answer.status !== 200) { say(answer.status === 429 && answer.data.message ? answer.data.message : TEXT.codeError, 'error'); return; }
        setTicket(answer.data.ticket || { code: code });
        var real = answer.data.trip ? normalise(answer.data.trip) : null;
        show(real || demoTrip(), !real);
        say(TEXT.codeLinked);
      })
      .catch(function () { codeGo.disabled = false; say(TEXT.codeError, 'error'); });
  });

  var started = false;
  var start = function (detail) {
    if (started || !detail || !detail.session) return;
    started = true;
    online = !!detail.online;
    if (!online) { setTicket(readJSON('offmaps.ticket', null)); show(demoTrip(), true); return; }
    fetch('/api/trip', { credentials: 'same-origin', headers: { 'Accept': 'application/json' } })
      .then(function (response) { return response.ok ? response.json() : { trip: null }; })
      .then(function (data) { setTicket(data.ticket); var real = data.trip ? normalise(data.trip) : null; if (real) { show(real, false); } else { show(demoTrip(), true); } })
      .catch(function () { show(demoTrip(), true); });
  };
  document.addEventListener('offmaps:session', function (event) { start(event.detail); });
  start(window.offmapsSession);
})();
</script>`;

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
    <!-- trip tracker: shown once signed in (section-script:trip fills it and keeps it moving) -->
    <section class="tr" data-trip hidden aria-labelledby="tr-title">
      <div class="tr__head"><h2 class="m-text-6" id="tr-title">${esc(onmaps.trip.title)}</h2><p class="m-text-4 tr__kind" data-trip-kind></p></div>
      <div class="tr__top">
        <p class="m-text-3 tr__now" data-trip-now aria-live="polite"></p>
        <form class="tr__code" data-trip-code novalidate>
          <label class="tr__code-label" for="tr-code">${esc(onmaps.trip.codeLabel)}</label>
          <div class="tr__code-row">
            <input class="tr__code-input" id="tr-code" name="code" type="text" maxlength="9" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="${esc(onmaps.trip.codePlaceholder)}">
            <button class="tr__code-go" type="submit">${esc(onmaps.trip.codeButton)}</button>
          </div>
          <p class="tr__code-status" data-trip-code-status role="status"></p>
        </form>
      </div>
      <div class="tr__line" data-trip-line role="img" aria-label="">
        <div class="tr__rail"></div><div class="tr__fill"></div>
        <div class="tr__here"><span class="tr__here-label">${esc(onmaps.trip.here)}</span></div>
        <ol class="tr__stops" data-trip-stops aria-hidden="true"></ol>
      </div>
      <dl class="tr__facts">
        <div><dt>${esc(onmaps.trip.labels.start)}</dt><dd data-trip-start>—</dd></div>
        <div><dt>${esc(onmaps.trip.labels.end)}</dt><dd data-trip-end>—</dd></div>
        <div><dt>${esc(onmaps.trip.labels.left)}</dt><dd data-trip-left>—</dd></div>
      </dl>
      <div class="tr__foot">
        <button class="tr__geo" type="button" data-trip-geo hidden>${esc(onmaps.trip.geoButton)}</button>
        <p data-trip-geo-status role="status"></p>
        <p data-trip-note hidden>${esc(onmaps.trip.demoNote)}</p>
      </div>
    </section>
    <div class="om__grid">
      <div class="om__profile" data-auth-profile hidden>
        <div class="om__who">
          <div class="om__face">
            <span class="om__avatar" data-auth-fill="avatar" aria-hidden="true">O</span>
            <button class="om__face-edit" type="button" data-avatar-toggle aria-expanded="false" aria-controls="om-emojis">${esc(onmaps.avatar.change)}</button>
          </div>
          <div class="om__id"><h2 class="m-text-6 om__name" data-auth-fill="name">—</h2><p class="om__mail" data-auth-fill="email">—</p></div>
        </div>
        <div class="om__picker" id="om-emojis" data-avatar-picker data-saved="${esc(onmaps.avatar.saved)}" data-error="${esc(onmaps.avatar.error)}" role="group" aria-labelledby="om-emojis-title" hidden>
          <p class="om__picker-title" id="om-emojis-title">${esc(onmaps.avatar.title)}</p>
          <p class="om__picker-hint">${esc(onmaps.avatar.hint)}</p>
          <div class="om__emojis">${onmaps.avatar.emojis.map(emoji => `<button type="button" data-avatar="${emoji}" aria-pressed="false" aria-label="${emoji}">${emoji}</button>`).join('')}</div>
        </div>
        <p class="om__picker-status" data-avatar-status role="status"></p>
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
  extraScripts: tripScript,
});
mkdirSync(join(site, 'onmaps'), { recursive: true });
writeFileSync(join(site, 'onmaps', 'index.html'), onmapsPage('../'));
console.log('onmaps/index.html');

for (const u of universes) {
  mkdirSync(join(site, u.slug), { recursive: true });
  writeFileSync(join(site, u.slug, 'index.html'), universePage(u, '../'));
  console.log(`${u.slug}/index.html`);
}

// ---- Gift card: /carte-cadeau/ — someone offers a mystery trip; /api/gift e-mails the PDF ticket ----------
const giftAccents = { atlas: '#2c5a46', 'la-mer': '#17608c', sahara: '#a8481a' };
const giftStyles = `<style data-8b-part="section:gift">
@layer sections {
  #gift { min-height: 100svh; background: linear-gradient(to bottom, var(--color-11), var(--color-1) 46%); padding: calc(72px + clamp(28px, 5vw, 72px)) var(--space-1) var(--space-2); overflow-x: clip; }
  #gift .gf__inner { max-width: 1360px; margin: 0 auto; display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: 36px 5vw; align-items: start; }
  #gift .gf__intro { display: grid; gap: 18px; justify-items: start; position: sticky; top: 104px; }
  #gift .gf__block--a { width: 100%; display: grid; gap: 14px; }
  #gift .gf__tagline { color: var(--color-4); }
  #gift .gf__block--b { width: 92%; justify-self: end; }
  #gift .gf__steps { display: grid; gap: 0; width: 100%; counter-reset: step; }
  #gift .gf__steps li { counter-increment: step; display: grid; grid-template-columns: 44px minmax(0, 1fr); align-items: center; gap: 12px; padding: 14px 0; border-top: 2px solid var(--color-2); font-weight: 600; }
  #gift .gf__steps li::before { content: counter(step, decimal-leading-zero); font-family: var(--font-1); font-stretch: 75%; font-size: 26px; font-weight: 700; color: var(--color-4); }
  #gift .gf__stripes { display: grid; gap: 4px; width: 100%; }
  #gift .gf__stripes span { display: block; }
  #gift .gf__stripes span:nth-child(1) { height: 12px; background: var(--color-5); }
  #gift .gf__stripes span:nth-child(2) { height: 7px; background: var(--color-4); }
  #gift .gf__stripes span:nth-child(3) { height: 4px; background: var(--color-6); }

  /* the form: a white card in three parts — who offers, who is invited, the trip */
  #gift .gf__card { background: var(--color-9); border-top: 6px solid var(--color-4); padding: clamp(22px, 3vw, 44px); display: grid; gap: 26px; }
  #gift .gf__card[hidden], #gift .gf__done[hidden] { display: none; }
  #gift .gf__group { border: 0; margin: 0; padding: 0 0 24px; border-bottom: 2px dashed var(--color-12); display: grid; gap: 16px; min-width: 0; }
  #gift .gf__group legend { padding: 0; margin-bottom: 14px; color: var(--color-4); }
  #gift .gf__row { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px 22px; }
  #gift .gf__field { display: grid; gap: 8px; align-content: start; min-width: 0; }
  #gift .gf__label { font-weight: 700; }
  #gift .gf__hint { font-size: 14px; color: var(--color-10); }
  #gift .gf__input { width: 100%; min-height: 50px; padding: 12px 16px; border: 2px solid var(--color-10); background: transparent; color: var(--color-2); font: inherit; }
  #gift .gf__input:focus-visible { outline: 2px solid var(--color-4); outline-offset: 2px; }
  #gift .gf__input[aria-invalid="true"], #gift .gf__dest-open[aria-invalid="true"] { border-color: var(--color-8); }
  #gift .gf__error { color: var(--color-8); font-size: 14px; font-weight: 600; }
  #gift .gf__error:empty { display: none; }
  #gift .gf__summary { padding: 12px 16px; background: var(--color-8); color: var(--color-9); font-weight: 600; }
  #gift .gf__summary[hidden] { display: none; }

  /* destination: one button opens the three cards; each card can be taken whole or by one of its towns */
  #gift .gf__dest-open { justify-content: space-between; gap: 14px; width: 100%; text-align: left; }
  #gift .gf__dest-open .m-btn__label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  #gift .gf__dest-open svg { width: 18px; height: 18px; flex: none; transition: rotate .3s; }
  #gift .gf__dest-open[aria-expanded="true"] svg { rotate: 180deg; }
  #gift .gf__cards { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
  #gift .gf__cards[hidden] { display: none; }
  #gift .gf__univers { border: 2px solid var(--color-12); border-top: 6px solid var(--accent); margin: 0; padding: 0 0 14px; display: grid; gap: 10px; align-content: start; min-width: 0; background: var(--color-9); }
  #gift .gf__univers legend { display: contents; }
  #gift .gf__thumb { display: block; width: 100%; height: auto; aspect-ratio: 16 / 9; object-fit: cover; }
  #gift .gf__univers-name { display: grid; gap: 2px; padding: 0 14px; }
  #gift .gf__univers-name strong { font-family: var(--font-1); font-stretch: 75%; font-size: 26px; line-height: 1; color: var(--accent); }
  #gift .gf__univers-name span { font-size: 12px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--color-10); }
  #gift .gf__chips { display: flex; flex-wrap: wrap; gap: 8px; padding: 0 14px; }
  #gift .gf__chip { position: relative; display: inline-flex; }
  #gift .gf__chip input { position: absolute; inset: 0; opacity: 0; margin: 0; cursor: pointer; }
  #gift .gf__chip span { display: inline-flex; align-items: center; min-height: 38px; padding: 6px 12px; border: 2px solid var(--color-12); background: var(--color-9); color: var(--color-2); font-size: 14px; font-weight: 600; transition: border-color .2s, background-color .2s, color .2s; }
  #gift .gf__chip--all span { border-color: var(--accent); color: var(--accent); }
  #gift .gf__chip input:hover + span { border-color: var(--accent); }
  #gift .gf__chip input:checked + span { background: var(--accent); border-color: var(--accent); color: var(--color-9); }
  #gift .gf__chip input:focus-visible + span { outline: 2px solid var(--color-2); outline-offset: 2px; }

  #gift .gf__actions { display: flex; flex-wrap: wrap; align-items: center; gap: 14px 24px; }
  #gift .gf__actions .m-btn[aria-busy="true"] { opacity: .6; cursor: progress; }
  #gift .gf__privacy { font-size: 14px; color: var(--color-10); max-width: 52ch; }
  /* the honeypot: out of sight and out of the tab order, only robots fill it */
  #gift .gf__hp { position: absolute; left: -10000px; width: 1px; height: 1px; overflow: hidden; }

  /* confirmation */
  #gift .gf__done { display: grid; gap: 16px; justify-items: start; padding: clamp(22px, 3vw, 44px); background: var(--color-5); border-top: 6px solid var(--color-2); }
  #gift .gf__done-ref { font-family: var(--font-1); font-weight: 700; font-stretch: 75%; font-size: clamp(30px, 4vw, 46px); line-height: 1; letter-spacing: .02em; }

  @media (max-width: 1100px) { #gift .gf__cards { grid-template-columns: minmax(0, 1fr); } #gift .gf__thumb { aspect-ratio: 3 / 1; } }
  @media (max-width: 900px) {
    #gift { padding-top: calc(64px + 24px); }
    #gift .gf__inner { grid-template-columns: minmax(0, 1fr); }
    #gift .gf__intro { position: static; }
    #gift .gf__row { grid-template-columns: minmax(0, 1fr); }
  }
}
</style>`;

const giftScript = String.raw`<script data-8b-part="section-script:gift">
// Gift card form: destination picker, checks in French, then POST /api/gift (the e-mail with the PDF ticket).
(() => {
  var form = document.querySelector('#gift .gf__card');
  if (!form) return;
  var T = JSON.parse(form.getAttribute('data-text'));
  var startedAt = Date.now();
  var open = form.querySelector('.gf__dest-open');
  var cards = document.getElementById('gf-cards');
  var destLabel = open.querySelector('[data-dest-label]');
  var summary = form.querySelector('.gf__summary');
  var submit = form.querySelector('button[type="submit"]');
  var done = document.querySelector('#gift .gf__done');

  // dates: from tomorrow to two years ahead (the server checks the same)
  var day = function (offset) { var d = new Date(); d.setDate(d.getDate() + offset); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  var dateInput = form.elements.date;
  dateInput.min = day(1); dateInput.max = day(730);

  var toggle = function (show) { cards.hidden = !show; open.setAttribute('aria-expanded', show ? 'true' : 'false'); };
  open.addEventListener('click', function () { toggle(cards.hidden); if (!cards.hidden) { var first = cards.querySelector('input:checked') || cards.querySelector('input'); if (first) first.focus(); } });
  cards.addEventListener('change', function (event) {
    var input = event.target;
    if (!input.matches('input[name="destination"]')) return;
    destLabel.textContent = input.getAttribute('data-label');
    setError('destination', '');
    toggle(false); open.focus();
  });
  cards.addEventListener('keydown', function (event) { if (event.key === 'Escape') { toggle(false); open.focus(); } });

  var errorOf = function (name) { return form.querySelector('[data-error-for="' + name + '"]'); };
  var fieldOf = function (name) { return name === 'destination' ? open : form.elements[name]; };
  var setError = function (name, message) {
    var box = errorOf(name), field = fieldOf(name);
    if (box) box.textContent = message || '';
    if (field) { if (message) field.setAttribute('aria-invalid', 'true'); else field.removeAttribute('aria-invalid'); }
  };
  var isEmail = function (value) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value); };
  var isPhone = function (value) { var digits = (value.match(/[0-9]/g) || []).length; return /^\+?[0-9 ().-]{8,22}$/.test(value) && digits >= 8 && digits <= 15; };
  var values = function () {
    var data = new FormData(form), out = {};
    ['senderFirst', 'senderLast', 'senderEmail', 'recipientFirst', 'recipientLast', 'recipientEmail', 'recipientPhone', 'destination', 'date', 'website'].forEach(function (key) { out[key] = String(data.get(key) || '').trim(); });
    return out;
  };
  var check = function (v) {
    var e = {};
    ['senderFirst', 'senderLast', 'recipientFirst', 'recipientLast'].forEach(function (key) { if (!v[key]) e[key] = T.required; });
    if (!v.senderEmail) e.senderEmail = T.required; else if (!isEmail(v.senderEmail)) e.senderEmail = T.badEmail;
    if (!v.recipientEmail) e.recipientEmail = T.required; else if (!isEmail(v.recipientEmail)) e.recipientEmail = T.badEmail;
    else if (v.recipientEmail.toLowerCase() === v.senderEmail.toLowerCase()) e.recipientEmail = T.sameEmail;
    if (!v.recipientPhone) e.recipientPhone = T.required; else if (!isPhone(v.recipientPhone)) e.recipientPhone = T.badPhone;
    if (!v.destination) e.destination = T.noDestination;
    if (!v.date) e.date = T.required; else if (v.date < dateInput.min || v.date > dateInput.max) e.date = T.badDate;
    return e;
  };
  var show = function (errors, message) {
    var names = ['senderFirst', 'senderLast', 'senderEmail', 'recipientFirst', 'recipientLast', 'recipientEmail', 'recipientPhone', 'destination', 'date'];
    names.forEach(function (name) { setError(name, errors[name] || ''); });
    var first = names.find(function (name) { return errors[name]; });
    summary.textContent = message || T.errorsTitle;
    summary.hidden = !first && !message;
    if (first) fieldOf(first).focus(); else if (message) summary.focus();
  };
  // a field is checked again as soon as it is corrected
  form.addEventListener('input', function (event) {
    var name = event.target.name;
    if (!name || !errorOf(name) || !event.target.hasAttribute('aria-invalid')) return;
    var e = check(values());
    setError(name, e[name] || '');
  });

  var busy = function (on) { submit.disabled = on; submit.setAttribute('aria-busy', on ? 'true' : 'false'); submit.querySelector('.m-btn__label').textContent = on ? T.sending : T.submit; };
  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var v = values();
    var errors = check(v);
    if (Object.keys(errors).length) { show(errors); return; }
    show({});
    v.startedAt = startedAt;
    busy(true);
    fetch('/api/gift', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(v) })
      .then(function (response) { return response.json().catch(function () { return {}; }).then(function (data) { return { ok: response.ok, data: data }; }); })
      .then(function (answer) {
        busy(false);
        if (answer.ok && answer.data.reference) {
          done.querySelector('[data-done-ref]').textContent = answer.data.reference;
          done.querySelector('[data-done-to]').textContent = v.recipientFirst + ' ' + v.recipientLast + ' (' + v.recipientEmail + ')';
          done.querySelector('[data-done-copy]').hidden = answer.data.copySent === false;
          form.hidden = true; done.hidden = false;
          done.querySelector('h2').focus();
          return;
        }
        show(answer.data.fields || {}, answer.data.fields ? T.errorsTitle : (answer.data.message || T.network));
      }, function () { busy(false); show({}, T.network); });
  });
  done.querySelector('[data-again]').addEventListener('click', function () {
    form.reset(); destLabel.textContent = T.destinationButton; startedAt = Date.now();
    done.hidden = true; form.hidden = false; form.elements.senderFirst.focus();
  });
})();
</script>`;

const giftField = (name, label, { type = 'text', autocomplete = 'off', placeholder = '', hint = '' } = {}) => `<div class="gf__field">
          <label class="gf__label" for="gf-${name}">${esc(label)}</label>${hint ? `\n          <p class="gf__hint" id="gf-${name}-hint">${esc(hint)}</p>` : ''}
          <input class="gf__input" id="gf-${name}" name="${name}" type="${type}" required autocomplete="${autocomplete}"${placeholder ? ` placeholder="${esc(placeholder)}"` : ''} aria-describedby="${hint ? `gf-${name}-hint ` : ''}gf-${name}-error">
          <p class="gf__error" id="gf-${name}-error" data-error-for="${name}" aria-live="polite"></p>
        </div>`;

const giftPage = root => shell({
  root,
  title: gift.metaTitle,
  description: gift.metaDescription,
  main: `<!-- gift: the gift card — offer a mystery trip; /api/gift sends the PDF ticket by e-mail -->
<section id="gift" data-8b-section="gift" aria-labelledby="gf-title">
  <div class="gf__inner">
    <div class="gf__intro" data-8b-motion="step">
      <div class="m-block gf__block--a"><p class="m-text-4 gf__tagline">${esc(gift.tagline)}</p><h1 class="m-text-2" id="gf-title">${esc(gift.title)}</h1></div>
      <div class="m-block-2 gf__block--b"><p class="m-text-5">${esc(gift.lead)}</p></div>
      <div class="gf__stripes" aria-hidden="true"><span></span><span></span><span></span></div>
      <ol class="gf__steps">${gift.steps.map(step => `<li>${esc(step)}</li>`).join('')}</ol>
    </div>
    <div>
      <form class="m-block gf__card" novalidate data-text="${esc(JSON.stringify({ required: gift.required, badEmail: gift.badEmail, badPhone: gift.badPhone, badDate: gift.badDate, sameEmail: gift.sameEmail, noDestination: gift.noDestination, network: gift.network, errorsTitle: gift.errorsTitle, sending: gift.sending, submit: gift.submit, destinationButton: gift.destinationButton })).replaceAll('&quot;', '&quot;')}">
        <p class="gf__summary" role="alert" tabindex="-1" hidden></p>
        <fieldset class="gf__group">
          <legend class="m-text-4">${esc(gift.sender)}</legend>
          <div class="gf__row">
        ${giftField('senderFirst', gift.firstName, { autocomplete: 'given-name' })}
        ${giftField('senderLast', gift.lastName, { autocomplete: 'family-name' })}
          </div>
        ${giftField('senderEmail', gift.senderEmail, { type: 'email', autocomplete: 'email', hint: gift.senderEmailHint })}
        </fieldset>
        <fieldset class="gf__group">
          <legend class="m-text-4">${esc(gift.recipient)}</legend>
          <div class="gf__row">
        ${giftField('recipientFirst', gift.firstName)}
        ${giftField('recipientLast', gift.lastName)}
          </div>
          <div class="gf__row">
        ${giftField('recipientEmail', gift.recipientEmail, { type: 'email' })}
        ${giftField('recipientPhone', gift.recipientPhone, { type: 'tel', placeholder: gift.phonePlaceholder })}
          </div>
        </fieldset>
        <fieldset class="gf__group">
          <legend class="m-text-4">${esc(gift.trip)}</legend>
          <div class="gf__field">
            <p class="gf__label" id="gf-destination-label">${esc(gift.destination)}</p>
            <p class="gf__hint" id="gf-destination-hint">${esc(gift.destinationHint)}</p>
            <button class="m-btn-2 gf__dest-open" type="button" aria-expanded="false" aria-controls="gf-cards" aria-describedby="gf-destination-label gf-destination-hint gf-destination-error"><span class="m-btn__label" data-dest-label>${esc(gift.destinationButton)}</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>
            <p class="gf__error" id="gf-destination-error" data-error-for="destination" aria-live="polite"></p>
            <div class="gf__cards" id="gf-cards" hidden>
${universes.map(u => `              <fieldset class="gf__univers" style="--accent: ${giftAccents[u.slug] || 'var(--color-4)'}">
                <legend><img class="gf__thumb" src="${root}${u.photo.src.replace(/\.webp$/, '-768.webp')}" alt="" width="768" height="432" loading="lazy"><span class="gf__univers-name"><strong>${esc(u.name)}</strong><span>${esc(u.tagline)}</span></span></legend>
                <div class="gf__chips">
                  <label class="gf__chip gf__chip--all"><input type="radio" name="destination" value="${esc(u.name)}" data-label="${esc(`${gift.wholeCard} ${u.name}`)}"><span>${esc(gift.wholeCard)}</span></label>
${u.places.map(place => `                  <label class="gf__chip"><input type="radio" name="destination" value="${esc(`${u.name} · ${place.name}`)}" data-label="${esc(`${place.name} · ${u.name}`)}"><span>${esc(place.name)}</span></label>`).join('\n')}
                </div>
              </fieldset>`).join('\n')}
            </div>
          </div>
        ${giftField('date', gift.date, { type: 'date', hint: gift.dateHint })}
        </fieldset>
        <div class="gf__hp" aria-hidden="true"><label for="gf-website">Site web</label><input id="gf-website" name="website" type="text" tabindex="-1" autocomplete="off"></div>
        <div class="gf__actions">
          <button class="m-btn" type="submit"><span class="m-btn__label">${esc(gift.submit)}</span></button>
          <p class="gf__privacy">${esc(gift.privacy)}</p>
        </div>
      </form>
      <div class="gf__done" role="status" hidden>
        <h2 class="m-text-3" tabindex="-1">${esc(gift.doneTitle)}</h2>
        <p class="m-text-5">${esc(gift.doneText)} <strong data-done-to></strong>.</p>
        <p data-done-copy>${esc(gift.doneCopy)}</p>
        <p class="m-text-4">${esc(gift.doneRef)}</p>
        <p class="gf__done-ref" data-done-ref>—</p>
        <button class="m-btn" type="button" data-again><span class="m-btn__label">${esc(gift.again)}</span></button>
      </div>
    </div>
  </div>
</section>`,
  extraStyles: giftStyles,
  extraScripts: giftScript,
});
mkdirSync(join(site, 'carte-cadeau'), { recursive: true });
writeFileSync(join(site, 'carte-cadeau', 'index.html'), giftPage('../'));
console.log('carte-cadeau/index.html');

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
