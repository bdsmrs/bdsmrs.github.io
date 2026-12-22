/* Langues : français (texte d'origine) et anglais.
   - Les textes de l'interface sont traduits avec le dictionnaire translations-en.js.
   - Les textes du CMS ont leur traduction dans le champ « … en anglais » (voir content.js),
     lue avec bilingual() ; ils sont aussi ajoutés au dictionnaire pour les textes repris ailleurs. */
import { EN_UI } from './translations-en.js?v=98fc6e3fe4';
import { $, escapeHtml, unescapeHtml } from './util.js?v=98fc6e3fe4';

const STORAGE_KEY = 'bdslang';

export let lang = detectLanguage();

function detectLanguage() {
  let saved = null;
  try { saved = localStorage.getItem(STORAGE_KEY); } catch (e) { /* stockage bloqué */ }
  if (saved) return saved === 'en' ? 'en' : 'fr';
  const browser = ((navigator.languages && navigator.languages[0]) || navigator.language || 'fr').toLowerCase();
  return browser.startsWith('fr') ? 'fr' : 'en';
}

export function storeLanguage(next) {
  lang = next === 'en' ? 'en' : 'fr';
  try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* stockage bloqué */ }
}

export const isEnglish = () => lang === 'en';
export const locale = () => (lang === 'en' ? 'en-GB' : 'fr-FR');

/* ---- dictionnaire : clé = texte français échappé et normalisé ---- */
const normalizeKey = (s) => s.replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
const keyOf = (text) => normalizeKey(escapeHtml(unescapeHtml(text)));
const dictionary = {};
for (const fr in EN_UI) dictionary[normalizeKey(escapeHtml(fr))] = escapeHtml(EN_UI[fr]);

/** Ajoute une traduction venant du CMS (textes bruts). */
export function addTranslation(fr, en) {
  if (fr && en) dictionary[keyOf(fr)] = escapeHtml(en);
}
/** Ajoute une traduction déjà au format HTML (textes composés par le code). */
export function addTranslationHtml(frHtml, enHtml) {
  if (frHtml && enHtml) dictionary[keyOf(frHtml)] = enHtml;
}

/** Traduit un texte de l'interface (HTML échappé) ; renvoie le français si la traduction manque. */
export function t(text) {
  if (lang !== 'en') return text;
  const found = dictionary[keyOf(text)];
  return found !== undefined ? found : text;
}

/** Champ bilingue du CMS { fr, en } → texte de la langue affichée. */
export function bilingual(field) {
  if (!field) return '';
  if (lang !== 'en') return field.fr;
  return field.en || t(field.fr);
}

/** « Mandat 2026 » → « Board 2026 » en anglais. */
export const boardTitle = (title) => (lang === 'en' ? title.replace(/^Mandat/, 'Board') : title);

/** « 19h30 » → « 19:30 » en anglais. */
export const formatTime = (time) =>
  lang === 'en' ? time.replace(/^(\d+)h(\d*)$/, (m, h, min) => h + ':' + (min || '00')) : time;

const DAY_NAMES = {
  fr: ['', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche', 'Week-end'],
  en: ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Weekend'],
};
/** Jour 1 (lundi) … 7 (dimanche), 8 = week-end. short = abréviation (« Lun. »). */
export function dayName(day, short) {
  const name = (DAY_NAMES[lang] || DAY_NAMES.fr)[day];
  if (!short) return name;
  if (day === 8) return lang === 'en' ? 'Wknd' : 'W-E';
  return name.slice(0, 3) + '.';
}

/** Date longue : « Samedi 15 novembre 2026 ». */
export function longDate(iso, language) {
  try {
    return new Intl.DateTimeFormat(language === 'en' ? 'en-GB' : 'fr-FR', { weekday: 'long', day: 'numeric', month:
      'long', year: 'numeric' })
      .format(new Date(String(iso).slice(0, 10) + 'T12:00:00'))
      .replace(/^./, (c) => c.toUpperCase());
  } catch (e) {
    return iso;
  }
}

/** Sur plusieurs jours : « Samedi 5 – dimanche 6 décembre 2026 » (sinon la date de début). */
export function longDateRange(start, end, language) {
  if (!end) return longDate(start, language);
  try {
    const noon = (iso) => new Date(String(iso).slice(0, 10) + 'T12:00:00');
    return new Intl.DateTimeFormat(language === 'en' ? 'en-GB' : 'fr-FR', { weekday: 'long', day: 'numeric', month:
      'long', year: 'numeric' })
      .formatRange(noon(start), noon(end))
      .replace(/^./, (c) => c.toUpperCase());
  } catch (e) {
    return longDate(start, language);
  }
}

/* ---- textes écrits dans index.html : traduits sur place ---- */
// zones remplies par le code : déjà traduites quand elles sont dessinées
const DYNAMIC_ZONES = ['mini', 'nev', 'nav', 'g-indiv', 'g-co', 'g-proj', 'g-mand', 'g-past', 'legal', 'detail',
  'recap', 'files', 'agenda', 'aghl'];

export function translateStaticTexts() {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!node.nodeValue.trim()) return NodeFilter.FILTER_SKIP;
      for (let el = node.parentElement; el; el = el.parentElement) {
        if (DYNAMIC_ZONES.includes(el.id) || el.hasAttribute('data-en') || el.tagName === 'SCRIPT' ||
          el.tagName === 'STYLE') return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const node of nodes) {
    if (node.frenchText === undefined) node.frenchText = node.nodeValue;
    const [, before, text, after] = node.frenchText.match(/^(\s*)([\s\S]*?)(\s*)$/);
    node.nodeValue = before + unescapeHtml(t(text)) + after;
  }
  // éléments avec leur version anglaise écrite à côté : data-en="…"
  document.querySelectorAll('[data-en]').forEach((el) => {
    if (el.frenchHtml === undefined) el.frenchHtml = el.innerHTML;
    el.innerHTML = lang === 'en' ? el.dataset.en : el.frenchHtml;
  });
  document.documentElement.lang = lang;
  $('lang').dataset.l = lang;
}
