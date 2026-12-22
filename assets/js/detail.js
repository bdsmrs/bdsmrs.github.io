/* Fiche d'un sport ou d'un projet : tous les blocs, dans l'ordre d'affichage. */
import { t, lang, bilingual, dayName, formatTime } from './i18n.js?v=4a3b8f27b4';
import { ICONS, unescapeHtml } from './util.js?v=4a3b8f27b4';
import { boardHtml, pastBoardsHtml } from './board.js?v=4a3b8f27b4';
import { galleryHtml, layoutGalleries } from './gallery.js?v=4a3b8f27b4';
import { sportMatches, teamMatchesHtml, otherMatchesHtml, openTicketsHtml } from './agenda.js?v=4a3b8f27b4';

const CATEGORY_LABEL = { indiv: 'Sport indiv', co: 'Sport co', projets: 'Projets' };

/** Logo (ou sigle s'il n'y a pas de logo). */
export function logoHtml(item, big) {
  if (item.logo) {
    const cls = ['lg', big ? 'big' : '', item.logoRound ? 'rd' : ''].filter(Boolean).join(' ');
    return `<img loading="lazy" decoding="async" class="${cls}" src="${item.logo}" alt="Logo ${item.name.fr}">`;
  }
  return item.acronym ? `<span class="acr">${item.acronym}</span>` : '';
}

export const instagramLinkHtml = (item) =>
  item.instagram ? `<a class="ig" href="https://www.instagram.com/${item.instagram}" target="_blank" ` +
    `rel="noopener">Instagram @${item.instagram}</a>` : '';

/** Lien Google Maps vers le lieu (« Salle X · Adresse » → l'adresse). */
function mapsUrl(place) {
  const query = unescapeHtml(place).split('·').pop().trim();
  const inMarseille = /marseille|130\d\d/i.test(query) ? query : query + ', Marseille';
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(inMarseille);
}

const slotTime = (s) => (s.start ? formatTime(s.start) + ' – ' + formatTime(s.end) : '');

function trainingHtml(item) {
  if (!item.training.length) return '';
  const slots = item.training
    .map((s) => `<div class="slot"><span class="sd">${ICONS.calendar}${dayName(s.day)}</span>${s.start ?
      `<span class="stime">${slotTime(s)}</span>` : ''}${s.place ?
      `<a class="sl slm" href="${mapsUrl(s.place)}" target="_blank" rel="noopener" ` +
      `title="${t('Itinéraire')}">${ICONS.pin}${s.place}</a>` : ''}</div>`)
    .join('');
  const incomplete = item.training.some((s) => !s.start || !s.place);
  return `<div class="blk"><h3>${t(item.trainingTitle || 'Entraînements')}</h3>` +
    `<div class="slots">${slots}</div>${incomplete ?
    `<p class="wkn">${t('Horaires et lieux : renseigne-toi auprès du BDS ou du capitaine de ton équipe.')}</p>` :
    ''}</div>`;
}

/** Jours d'entraînement en abrégé, sous les cartes de la liste des sports. */
export function trainingDaysHtml(item) {
  return item.training.length ? `<p class="trd">${ICONS.calendar}<span>${item.training.map((s) => dayName(s.day,
    true)).join(' · ')}</span></p>` : '';
}

function wordHtml(item) {
  const word = item.word;
  const fr = word.title.fr.replace(/^Le mot/, 'Un mot');
  const title = lang === 'en' ? word.title.en || t(fr) : fr;
  const text = word.paragraphs.length ? word.paragraphs.map((p) => `<p>${bilingual(p)}</p>`).join('') :
    `<p>${t('Le mot arrive très bientôt.')}</p>`;
  return `<div class="blk mblk"><button type="button" class="bmore mfold" aria-expanded="false" data-act="fold">` +
    `<span>${title}</span>${ICONS.chevronDown}</button><div class="bfold"><div class="bfin">` +
    `<blockquote class="mot">${text}<footer>— ${bilingual(word.author)}</footer></blockquote></div>` +
    `</div>${instagramLinkHtml(item)}</div>`;
}

/** Projet : mot du chef de projet, sinon présentation, sinon simple lien Instagram. */
function introHtml(item) {
  if (item.word) return wordHtml(item);
  if (item.category !== 'projets') return '';
  if (item.description && item.description.fr) return `<div class="blk"><h3>${t('Présentation')}</h3>` +
    `<p>${bilingual(item.description)}</p>${instagramLinkHtml(item)}</div>`;
  return item.instagram ? `<div class="blk mblk">${instagramLinkHtml(item)}</div>` : '';
}

/** Cartes des équipes : logo, nom, Instagram, puis leurs prochains matchs. */
function teamsHtml(item, matches) {
  if (!item.teams) return '';
  const card = (team, i) =>
    `<div class="card">${team.logo ? `<img loading="lazy" decoding="async" class="lg big2" src="${team.logo}" ` +
      `alt="Logo ${team.name}">` : ''}<h3>${team.name}</h3><p class="sp">${t(team.gender)}</p>${team.instagram ?
      `<a class="tig" href="https://www.instagram.com/${team.instagram}/" target="_blank" ` +
      `rel="noopener">${ICONS.instagram}<span class="tl">@${team.instagram}</span>` +
      `<span class="ts">Instagram</span></a>` : ''}${matches ?
      teamMatchesHtml(matches.teams[i], item.id) : ''}</div>`;
  return `<div class="blk"><h3>${t(item.category === 'co' ? 'Les équipes' : 'Les groupes')}</h3>` +
    `<div class="grid">${item.teams.map(card).join('')}</div></div>`;
}

const joinHtml = () =>
  `<div class="blk"><h3>${t("Rejoindre l'équipe")}</h3>` +
    `<p>${t('Pour participer aux entraînements et aux compétitions, il faut la licence BDS.')}</p>` +
    `<button class="btn" data-act="goLic">${t('Prendre ma licence')}</button></div>`;

function eventsHtml(item) {
  if (!item.events.length) return '';
  const card = (e) =>
    `<div class="card">${e.photo ?
      `<img loading="lazy" decoding="async" class="pp" src="${e.photo}" alt="${e.title}">` :
      ''}<span class="acr">${bilingual(e.type)}</span><h3>${e.title}</h3>` +
      `<p class="sp">${bilingual(e.description)}</p></div>`;
  return `<div class="blk"><h3>${t('Événements')}</h3>` +
    `<div class="grid wide">${item.events.map(card).join('')}</div></div>`;
}

function awardsHtml(item) {
  const a = item.awards;
  if (!a) return '';
  const stars = a.years.map((year, i) => `<div class="st" style="--i:${i};--s:1">` +
    `<span class="stg">${ICONS.star}</span><b>${year}</b></div>`).join('');
  return `<div class="blk"><h3>${bilingual(a.title)}</h3><div class="trophy"><div class="tr-head">` +
    `<div class="tr-num">${a.count}</div><div class="tr-txt"><p class="tr-big">${a.text[lang] || a.text.fr}</p>` +
    `<span class="tr-tag">${bilingual(a.tag)}</span></div></div><div class="tr-stars${a.years.length < 4 ? ' few' :
    ''}">${stars}</div>${a.quote.fr ? `<p class="tr-q">${bilingual(a.quote)}</p>` : ''}</div></div>`;
}

function photosHtml(item) {
  if (!item.photos.length) return '';
  const hero = item.heroPhoto ? `<img class="ghero" decoding="async" src="${item.heroPhoto.src}" ` +
    `alt="${item.heroPhoto.caption}" title="${item.heroPhoto.caption}">` : '';
  const masonry = item.photos.some((p) => p.fit === 'wm');
  return `<div class="blk"><h3>${t('Photos')}</h3>${hero}<div class="gal${masonry ? ' msn' :
    ''}">${galleryHtml(item.photos)}</div></div>`;
}

/** HTML complet de la fiche. */
export function detailPageHtml(item) {
  const project = item.category === 'projets';
  const matches = project ? null : sportMatches(item.id, item.teams);
  return `<button class="back" data-act="go" \
data-id="${item.category}">${t('Retour :')} ${t(CATEGORY_LABEL[item.category])}</button>
<div class="dh"><div>${logoHtml(item, true)}<h2>${item.name.fr}</h2></div></div>
<p class="lead">${bilingual(item.subtitle)}</p>${item.category === 'indiv' && item.instagram ?
  `<div class="sig">${instagramLinkHtml(item)}</div>` : ''}${project ? '' : trainingHtml(item)}
${introHtml(item)}
${project ? openTicketsHtml(item.id) : otherMatchesHtml(matches.others)}
${project ? trainingHtml(item) : ''}
${teamsHtml(item, matches)}
${boardHtml(item.board, item.id)}${pastBoardsHtml(item.pastBoards, item.id)}
${project ? '' : joinHtml()}
${eventsHtml(item)}${awardsHtml(item)}
${photosHtml(item)}`;
}

/** À faire une fois la fiche insérée dans la page. */
export function afterDetailRender(detail) {
  layoutGalleries(detail);
  equalizeProjectButtons();
}

/* Sur les projets, « Un mot du chef de projet » et le bouton Instagram ont la même largeur. */
export function equalizeProjectButtons() {
  document.querySelectorAll('#detail .mblk').forEach((block) => {
    const buttons = [...block.querySelectorAll(':scope>.mfold,:scope>.ig')];
    if (buttons.length < 2) return;
    buttons.forEach((b) => b.style.removeProperty('width'));
    requestAnimationFrame(() => {
      const w = Math.max(...buttons.map((b) => b.getBoundingClientRect().width));
      buttons.forEach((b) => b.style.setProperty('width', Math.ceil(w) + 'px', 'important'));
    });
  });
}

export function initDetail() {
  addEventListener('resize', () => equalizeProjectButtons());
  if (document.fonts) document.fonts.ready.then(() => equalizeProjectButtons());
}
