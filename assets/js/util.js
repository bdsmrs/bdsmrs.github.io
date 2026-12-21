/* Petits outils partagés : accès au DOM, échappement des textes, liens sûrs, icônes. */

export const $ = (id) => document.getElementById(id);

export const MOBILE_MAX_WIDTH = 760;
export const isMobileLayout = () => matchMedia(`(max-width:${MOBILE_MAX_WIDTH}px)`).matches;
export const isWideScreen = () => innerWidth > MOBILE_MAX_WIDTH;

/** Texte → HTML sûr : < > " & ne peuvent plus casser la page. */
export const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** HTML échappé → texte (pour textContent, valeurs de formulaire, URL). */
export const unescapeHtml = (value) =>
  String(value ?? '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');

/* Le navigateur ignore les tabulations, retours à la ligne et caractères invisibles d'un lien, et décode
   les codes HTML d'une adresse écrite dans la page (&#106; → j, &colon; → :). safeUrl fait pareil avant
   de vérifier le début du lien : « java⇥script: » ou « &#106;avascript: » ne passent pas. */
const INVISIBLE = /[\u0000-\u001F\u007F]/g;
const fromCode = (n) => (n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '\uFFFD');
const decodeHtmlCodes = (s) =>
  s
    .replace(/&#x([0-9a-f]+);?/gi, (_, n) => fromCode(parseInt(n, 16)))
    .replace(/&#(\d+);?/g, (_, n) => fromCode(parseInt(n, 10)))
    .replace(/&colon;/gi, ':')
    .replace(/&(tab|newline);/gi, '');
const forbiddenScheme = (s) => /^[a-z][a-z0-9+.-]*:/i.test(s) && !/^(https?|mailto|tel):/i.test(s);

/** Lien sûr : seuls http(s), mailto, tel, les ancres et les chemins relatifs passent. */
export const safeUrl = (value) => {
  const url = String(value ?? '').replace(INVISIBLE, '').trim();
  const decoded = decodeHtmlCodes(url).replace(INVISIBLE, '').trim();
  if (forbiddenScheme(url) || forbiddenScheme(decoded)) return '#';
  return url.replace(/"/g, '%22').replace(/</g, '%3C').replace(/>/g, '%3E').replace(/ /g, '%20');
};

/** Identifiant technique : minuscules, chiffres et tirets (les accents sont retirés). */
export const toIdentifier = (value) =>
  String(value ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9-]/g, '');

/** Compte Instagram à partir de « @compte », « compte » ou d'une adresse instagram.com. */
export const instagramHandle = (value) =>
  escapeHtml(
    String(value || '')
      .trim()
      .replace(/^@/, '')
      .replace(/^https?:\/\/(www\.)?instagram\.com\//, '')
      .replace(/[/?].*$/, ''),
  );

/** Couleur « #rrggbb » (« #rgb » accepté) ou chaîne vide si la valeur n'est pas une couleur valable. */
export const hexColor = (value) => {
  const v = String(value || '').trim().replace('#', '');
  if (/^[0-9a-f]{3}$/i.test(v)) return '#' + v.replace(/./g, (c) => c + c);
  return /^[0-9a-f]{6}$/i.test(v) ? '#' + v : '';
};

export const pad2 = (n) => String(n).padStart(2, '0');

/** Date « AAAA-MM-JJ » → objet Date à midi (évite les décalages de fuseau). */
export const dateAtNoon = (iso) => new Date(iso + 'T12:00:00');

/** Nombre de jours entre aujourd'hui (heure de Paris) et une date « AAAA-MM-JJ ». */
export function daysUntil(iso) {
  if (!iso) return null;
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date());
  const toUtc = (s) => Date.UTC(...s.split('-').map((v, i) => (i === 1 ? v - 1 : +v)));
  return Math.round((toUtc(iso) - toUtc(today)) / 864e5);
}

const chevron = (d, width) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" ` +
    `stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

export const ICONS = {
  chevronDown: chevron('M6 9l6 6 6-6', 2.4),
  chevronRight:
    '<svg class="aga" viewBox="0 0 24 24" aria-hidden="true">' +
    '<path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" ' +
    'stroke-linejoin="round"/>' +
    '</svg>',
  home:
    '<svg class="hico" viewBox="0 0 24 24" aria-hidden="true">' +
    '<path d="M3.5 11.2 12 4l8.5 7.2M6 9.8V20h4.2v-5.2h3.6V20H18V9.8" fill="none" ' +
    'stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
    '</svg>',
  instagram:
    '<svg viewBox="0 0 24 24" aria-hidden="true">' +
    '<rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/>' +
    '<circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/>' +
    '<circle cx="17.3" cy="6.7" r="1.2" fill="currentColor"/></svg>',
  star:
    '<svg viewBox="0 0 24 24" aria-hidden="true">' +
    '<path d="M12 3.2l2.5 5.3 5.8.8-4.2 4.1 1 5.8L12 16.4 6.9 19.2l1-5.8L3.7 9.3l5.8-.8z" ' +
    'fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>' +
    '</svg>',
  pin:
    '<svg viewBox="0 0 24 24" aria-hidden="true">' +
    '<path d="M12 21s-6.5-5.6-6.5-11A6.5 6.5 0 0 1 18.5 10c0 5.4-6.5 11-6.5 11z" fill="none" ' +
    'stroke="currentColor" stroke-width="2"/>' +
    '<circle cx="12" cy="10" r="2.4" fill="currentColor"/></svg>',
  calendar:
    '<svg viewBox="0 0 24 24" aria-hidden="true">' +
    '<rect x="3.5" y="5" width="17" height="15" rx="3" fill="none" stroke="currentColor" stroke-width="2"/>' +
    '<path d="M3.5 10h17M8 3v4M16 3v4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
    '</svg>',
};

/** Exécute fn au plus une fois par intervalle de temps (redimensionnement de la fenêtre…). */
export function debounce(fn, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}
