/* Mandats : le bureau du BDS (cartes à retourner) et l'équipe de chaque projet
   (cartes par pôle, une carte par personne ou pôles compacts). */
import { t, bilingual, boardTitle, isEnglish } from './i18n.js?v=036c20f5dc';
import { ICONS } from './util.js?v=036c20f5dc';

/* ---------- bureau du BDS : un pôle = une liste de cartes qui se retournent ---------- */
function bdsBoardHtml(board) {
  const member = (m) =>
    `<div class="card pc fc3" role="button" tabindex="0" aria-pressed="false" data-act="flip"><div class="fin">` +
      `<div class="ff">${m.photo ? `<img loading="lazy" decoding="async" src="${m.photo}" ` +
      `alt="${m.firstName}, ${m.role.fr}">` : `<span class="fph">${t('Photo à venir')}</span>`}<b>${m.firstName}</b>` +
      `<i>${bilingual(m.role)}</i><span class="fhint" aria-hidden="true">↻</span></div><div class="fb">` +
      `<b>${m.fullName || m.firstName}</b><i>${bilingual(m.role)}</i><p>${m.description ? bilingual(m.description) :
      t('Description du poste à venir.')}</p>` +
      `<span class="fbk">${t('Toucher pour revenir')}</span></div></div></div>`;
  const group = (g, i) =>
    `<div class="pole${i === 0 ? ' open' : ''}"><button type="button" class="ph4 ph4b" aria-expanded="${i === 0}" ` +
      `data-act="pole"><span class="pt">${g.name}</span>` +
      `<span class="pn">${g.members.map((m) => m.firstName).join(' · ')}</span>${ICONS.chevronDown}</button>` +
      `<div class="pfold"><div class="pfin">` +
      `<div class="people">${g.members.map(member).join('')}</div></div></div></div>`;
  return `<div class="blk"><h3>${boardTitle(board.title)}</h3>${board.groups.map(group).join('')}</div>`;
}

/* ---------- mandat d'un projet ---------- */
const LONG_BOARD_PHOTOS = 8; // au-delà, le mandat est aussi replié sur ordinateur (« Découvre le mandat »)

// legacy : photos d'origine de la Fanfare (img/fan_…) pour les membres sans photo du mandat actuel
function compactGroupsHtml(board, projectId, legacy = true) {
  const photo = (m, i, j) =>
    m.photo || legacy
      ? `<img loading="lazy" decoding="async" src="${m.photo ||
        `img/fan_${projectId}_${i}_${j}.webp`}" alt="${m.name}, ${m.role}" title="${m.name} · ${m.role}">`
      : `<div class="ftph" title="${m.name} · ${m.role}">${m.name}</div>`;
  const group = (g, i) => {
    const size = i === 0 ? 'c' : g.members.length <= 2 ? 'h' : '';
    const photos = g.members.length
      ? `<div class="ft">${g.members.map((m, j) => photo(m, i, j)).join('')}</div>`
      : `<div class="ft"><div class="ftph">${t('Photo à venir')}</div></div>`;
    return `<div class="card fc${size ? ' f' + size : ''}" style="--n:${Math.max(g.members.length,
      1)}"><h4>${bilingual(g.name)}</h4>${photos}</div>`;
  };
  return `<div class="fan">${board.groups.map(group).join('')}</div>`;
}

/** Rôle traduit : le poste entier s'il est dans le dictionnaire (ou nom anglais du pôle),
    sinon morceau par morceau (« Secrétaire général · Partenariat »). */
function roleText(role) {
  const whole = t(role);
  return whole !== role ? whole : role.split(' · ').map((r) => t(r)).join(' · ');
}

function boardCardsHtml(board) {
  const photoClass = board.fullPhotos ? 'pp full' : 'pp';
  if (board.layout === 'persons') {
    // une carte par personne : la photo entière, à ses proportions
    // (nom et logo inscrits sur la photo restent visibles)
    const person = (p) =>
      `<div class="card">${p.photo ? `<img loading="lazy" decoding="async" class="${photoClass} pers" ` +
        `src="${p.photo}" alt="${p.name}">` : ''}<h3>${p.name}</h3><ul>` +
        `<li>${roleText(p.role)}<i></i></li></ul></div>`;
    // plusieurs pôles : le nom de chaque pôle au-dessus de ses cartes, sur toute la largeur de la grille
    if (board.groups.length > 1) return board.groups.map((g) => `<h4 ` +
      `class="mgh">${bilingual(g.name)}</h4>${g.people.map(person).join('')}`).join('');
    return board.people.map(person).join('');
  }
  if (board.layout === 'compact') return '';
  return board.groups
    .map((g) => `<div class="card">${g.photo ? `<img loading="lazy" decoding="async" class="${photoClass}" ` +
      `src="${g.photo}" alt="${g.name.fr}">` : ''}<h3>${g.name.fr}</h3>` +
      `<ul>${g.members.map((m) => `<li>${m.name}<i>${m.role}</i></li>`).join('')}</ul></div>`)
    .join('');
}

/** Cartes d'un mandat de projet (actuel ou ancien). */
function projectBoardInnerHtml(board, projectId, legacy = true) {
  const compact = board.layout === 'compact';
  return `${compact ? compactGroupsHtml(board, projectId, legacy) : ''}<div class="grid${board.wide ? ' wide' :
    ''}"${compact ? ' hidden' : ''}>${boardCardsHtml(board)}</div>`;
}

/** HTML du mandat (bureau du BDS ou équipe d'un projet). */
export function boardHtml(board, projectId) {
  if (!board) return '';
  if (board.layout === 'bds') return bdsBoardHtml(board);
  const inner = projectBoardInnerHtml(board, projectId);
  // sur téléphone, le mandat est toujours replié ; sur ordinateur, seulement s'il est long (plus de 8 photos)
  const long = (inner.match(/<img /g) || []).length > LONG_BOARD_PHOTOS;
  return `<div class="blk mdk${long ? ' mlong' : ''}"><h3>${boardTitle(board.title)}</h3>` +
    `<button type="button" class="bmore mfold mtg" aria-expanded="false" data-act="fold">` +
    `<span>${t('Découvre le mandat')}</span>${ICONS.chevronDown}</button><div class="mfo">` +
    `<div class="mfi">${inner}</div></div></div>`;
}

/* ---------- anciens mandats : un volet fermé par mandat, titré par son année ---------- */
const membersCount = (n) => n + (isEnglish() ? (n > 1 ? ' members' : ' member') : n > 1 ? ' membres' : ' membre');

function pastFoldHtml(title, count, content) {
  return `<div class="pole"><button type="button" class="ph4 ph4b" aria-expanded="false" data-act="pole">` +
    `<span class="pt">${boardTitle(title)}</span>` +
    `<span class="pn">${membersCount(count)}</span>${ICONS.chevronDown}</button><div class="pfold"><div class="pfin">` +
    `<div class="mpi">${content}</div></div></div></div>`;
}

/** Page d'un projet : ses anciens mandats, sous le mandat actuel (rien s'il n'y en a pas). */
export function pastBoardsHtml(boards, projectId) {
  if (!boards || !boards.length) return '';
  // chaque personne comptée une fois, même si elle est dans deux pôles
  const count = (b) => new Set(b.layout === 'persons' ? b.people.map((p) => p.name) :
    b.groups.flatMap((g) => g.members.map((m) => m.name))).size;
  return `<div class="blk mpast"><h3>${t('Nos anciens')}</h3>${boards.map((b) => pastFoldHtml(b.title, count(b),
    projectBoardInnerHtml(b, projectId, false))).join('')}</div>`;
}

/** Onglet L'asso : anciens mandats du BDS, en cartes simples (photo si elle existe, nom, poste). */
export function pastBdsBoardsHtml(board) {
  if (!board || !board.past || !board.past.length) return '';
  const card = (m) =>
    `<div class="card pc pco">${m.photo ? `<img loading="lazy" decoding="async" src="${m.photo}" ` +
      `alt="${m.name}, ${m.role.fr}">` : ''}<b>${m.name}</b><i>${bilingual(m.role)}</i></div>`;
  return `<div class="blk mpast"><h3>${t('Nos anciens')}</h3>${board.past.map((b) => pastFoldHtml(b.title,
    b.members.length, `<div class="people">${b.members.map(card).join('')}</div>`)).join('')}</div>`;
}

/* ---------- cartes qui se retournent : le texte du dos s'ajuste pour tenir dans la carte ---------- */
function fitBackText(card) {
  const front = card.querySelector('.ff');
  const back = card.querySelector('.fb');
  const text = back && back.querySelector('p');
  if (!front || !text) return;
  front.style.minHeight = '';
  back.style.justifyContent = 'flex-start';
  const fits = (size) => {
    text.style.fontSize = size + 'px';
    return back.scrollHeight <= back.clientHeight;
  };
  let lo = 7;
  let hi = innerWidth <= 760 ? 17 : 19;
  for (let k = 0; k < 12; k++) {
    const mid = (lo + hi) / 2;
    if (fits(mid)) lo = mid;
    else hi = mid;
  }
  fits(Math.floor(lo * 4) / 4);
  back.style.justifyContent = '';
}

function fitCardGroup(card) {
  const group = card.closest('.people');
  const cards = group ? [...group.querySelectorAll('.fc3')] : [card];
  cards.forEach(fitBackText);
  cards.forEach((c) => { c.querySelector('.ff').style.minHeight = ''; });
}

export function flipCard(card) {
  const flipped = card.classList.toggle('on');
  card.setAttribute('aria-pressed', flipped);
  if (flipped) {
    fitCardGroup(card);
    requestAnimationFrame(() => fitCardGroup(card));
    setTimeout(() => fitCardGroup(card), 400);
  } else {
    setTimeout(() => {
      if (!card.classList.contains('on')) {
        const front = card.querySelector('.ff');
        if (front) front.style.minHeight = '';
      }
    }, 600);
  }
}

export function initBoard() {
  let timer;
  addEventListener('resize', () => {
    clearTimeout(timer);
    timer = setTimeout(() => document.querySelectorAll('.fc3.on').forEach(fitCardGroup), 200);
  });
}
