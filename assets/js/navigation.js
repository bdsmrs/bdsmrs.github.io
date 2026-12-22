/* Navigation : onglets, fiches sports/projets, adresse de la page (#foot, #projets…),
   barre « liquid glass » et sa bulle, interrupteur Collectifs / Individuels,
   fiche en surimpression sur téléphone (retour par glissement depuis le bord gauche). */
import { t, lang } from './i18n.js?v=912d596d3b';
import { $, isMobileLayout, ICONS } from './util.js?v=912d596d3b';
import { state, findItem } from './state.js?v=912d596d3b';
import { applyTheme } from './themes.js?v=912d596d3b';
import { detailPageHtml, afterDetailRender } from './detail.js?v=912d596d3b';
import { hooks } from './hooks.js?v=912d596d3b';

export const TABS = [
  { id: 'accueil', label: 'Accueil', short: 'Accueil' },
  { id: 'sports', label: 'Sports', short: 'Sports' },
  { id: 'projets', label: 'Projets', short: 'Projets' },
  { id: 'mandat', label: "L'asso", short: "L'asso" },
  { id: 'adhesion', label: 'Licence', short: 'Licence' },
];
const SPORT_MODES = ['co', 'indiv'];
const isTab = (id) => TABS.some((tab) => tab.id === id);

const overlayOpen = () => document.body.classList.contains('ovl');

/* ---------- barre de navigation ---------- */
export function renderNav() {
  $('nav').innerHTML =
    '<i class="bub"></i>' +
    TABS.map((tab) =>
      tab.id === 'accueil'
        ? `<button data-t="accueil" data-act="go" data-id="accueil" aria-label="${t('Accueil')}" ` +
          `title="${t('Accueil')}">${ICONS.home}</button>`
        : `<button data-t="${tab.id}" data-act="go" data-id="${tab.id}"><span class="lt">${t(tab.label)}</span>` +
          `<span class="sh">${t(tab.short)}</span></button>`,
    ).join('');
}

/** Met en avant l'onglet courant et déplace la bulle dessous. */
export function markTab(id) {
  document.querySelectorAll('nav button').forEach((b) => {
    if (b.dataset.t === id) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
  moveNavBubble();
}

function moveNavBubble() {
  document.querySelectorAll('nav').forEach((nav) => { // la barre de la page et sa copie sur une fiche
    const bubble = nav.querySelector('.bub');
    const current = nav.querySelector('[aria-current]');
    if (bubble && current) {
      bubble.style.left = current.offsetLeft + 'px';
      bubble.style.width = current.offsetWidth + 'px';
    }
  });
}

/* ---------- interrupteur Sports collectifs / individuels ---------- */
export function setSportsMode(mode, animate) {
  state.sportsMode = mode;
  $('co').hidden = mode !== 'co';
  $('indiv').hidden = mode !== 'indiv';
  $('sw').querySelectorAll('button').forEach((b) => b.setAttribute('aria-selected', b.dataset.m === mode));
  moveSwitchBubble(animate);
}

function moveSwitchBubble(animate) {
  const sw = $('sw');
  const bubble = sw.querySelector('.swb');
  const current = sw.querySelector(`[data-m="${state.sportsMode}"]`);
  if (!current || !current.offsetWidth) return;
  if (!animate) bubble.style.transition = 'none';
  bubble.style.left = current.offsetLeft + 'px';
  bubble.style.width = current.offsetWidth + 'px';
  if (!animate) {
    void bubble.offsetWidth; // applique la position avant de remettre l'animation
    bubble.style.transition = '';
  }
}

/* ---------- adresse de la page ---------- */
function setAddress(push, hash) {
  try {
    if (push) {
      if (location.hash !== '#' + hash) history.pushState(null, '', '#' + hash);
    } else history.replaceState(null, '', '#' + hash);
  } catch (e) { /* aperçu sans historique */ }
}

function openFromAddress(noPush) {
  const hash = location.hash.slice(1);
  if (findItem(hash)) showDetail(hash, false, noPush);
  else showTab(isTab(hash) || SPORT_MODES.includes(hash) ? hash : 'accueil', noPush);
}

/* ---------- fiche en surimpression (téléphone) ---------- */
function overlayHeader() {
  const detail = $('detail');
  const top = document.querySelector('.top');
  if (!top) return;
  const header = document.createElement('div');
  header.className = 'top dtop';
  header.innerHTML = `<img src="${top.querySelector('img').src}" alt="Logo BDS Kedge Marseille" data-act="go" ` +
    `data-id="accueil"><b class="brand">BDS Kedge Marseille</b><button class="lang dlang" type="button" ` +
    `data-l="${lang}" aria-label="Langue / Language"><span>FR</span><span>EN</span></button>`;
  header.querySelector('.dlang').onclick = () => hooks.setLanguage(lang === 'en' ? 'fr' : 'en');
  detail.prepend(header);
  // la fiche a sa propre copie de la barre, comme elle a son logo : la barre de la page ne bouge jamais, et celle-ci
  // défile et se colle en haut avec la fiche (position: sticky), sans aucun calcul en JavaScript
  const nav = $('nav').cloneNode(true);
  nav.removeAttribute('id');
  nav.querySelector('.bub').removeAttribute('style'); // sans ça, la bulle glisserait depuis son ancienne place
  header.after(nav);
  moveNavBubble();
}

function closeOverlay() {
  landLogo();
  document.body.classList.remove('ovl');
  $('detail').removeAttribute('style');
}

/* ---------- onglets et fiches ---------- */
/** Affiche un onglet (« co » et « indiv » ouvrent l'onglet Sports sur le bon côté). */
export function showTab(id, noPush) {
  if (SPORT_MODES.includes(id)) {
    setSportsMode(id);
    id = 'sports';
  }
  const keepScroll = overlayOpen() && !$(id).hidden;
  closeOverlay();
  state.tab = id;
  state.detailId = null;
  delete document.body.dataset.p;
  setTimeout(updateBackButton, 0);
  TABS.forEach((tab) => { $(tab.id).hidden = tab.id !== id; });
  $('detail').hidden = true;
  applyTheme(document.body, null);
  markTab(id);
  if (!keepScroll) window.scrollTo(0, 0);
  if (id === 'sports') requestAnimationFrame(() => moveSwitchBubble(false));
  if (!noPush) setAddress(true, id === 'sports' ? state.sportsMode : id);
}

/** Ouvre la fiche d'un sport ou d'un projet. keep = garder la position (changement de langue). */
export function showDetail(id, keep, noPush) {
  const item = findItem(id);
  if (!item) return;
  state.tab = item.category;
  state.detailId = id;
  document.body.dataset.p = id;
  setTimeout(updateBackButton, 0);
  const overlay = isMobileLayout();
  const parentTab = item.category === 'projets' ? 'projets' : 'sports';
  if (overlay && item.category !== 'projets' && state.sportsMode !== item.category) setSportsMode(item.category);
  TABS.forEach((tab) => { $(tab.id).hidden = overlay ? tab.id !== parentTab : true; });
  const detail = $('detail');
  detail.hidden = false;
  if (overlay) {
    applyTheme(document.body, null);
    applyTheme(detail, item.theme);
    document.body.classList.add('ovl'); // la page du dessous reste exactement où on l'a laissée
  } else {
    closeOverlay();
    applyTheme(document.body, item.theme);
  }
  markTab(parentTab);
  detail.innerHTML = detailPageHtml(item);
  afterDetailRender(detail);
  if (overlay) overlayHeader();
  if (!keep) {
    if (overlay) {
      detail.scrollTop = 0;
      // la page du dessous n'a pas bougé : au retour, le navigateur ne doit pas la remettre à une ancienne position
      history.scrollRestoration = 'manual';
    } else window.scrollTo(0, 0);
    if (!noPush) setAddress(true, id);
  }
}

/* Ouverture depuis une carte : la fiche apparaît en fondu, et une copie de son logo part de la carte pour grandir et
   glisser jusqu'à sa place. Rien d'autre ne bouge. (Pas de View Transitions : Safari iPhone décale toute la page.) */
let landLogo = () => {}; // termine le vol tout de suite : appui, retour arrière, autre onglet…

export function openDetailFrom(card) {
  const from = card.querySelector(':scope > .lg');
  const start = from && from.getBoundingClientRect();
  showDetail(card.dataset.id);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // sur téléphone la fiche change la couleur de tout l'écran : plus lent et plus doux, et le texte n'arrive qu'une fois
  // la page du dessous recouverte (jamais deux textes l'un sur l'autre)
  const phone = overlayOpen();
  const duration = phone ? 700 : 400;
  if (phone) {
    document.querySelectorAll('#detail > :not(.dtop, nav)').forEach((el) => el.animate(
      [{ opacity: 0 }, { opacity: 0, offset: 0.55 }, { opacity: 1 }], { duration }));
  }
  const to = document.querySelector('#detail .dh .lg');
  if (!start || !to) return;
  to.loading = 'eager';
  to.decoding = 'sync'; // même fichier que sur la carte, déjà chargé : visible dès la première image
  const end = to.getBoundingClientRect();
  const fly = to.cloneNode();
  fly.classList.add('fly');
  fly.style.left = end.x + 'px';
  fly.style.top = end.y + 'px';
  document.body.append(fly);
  from.style.visibility = to.style.visibility = 'hidden';
  fly.animate([
    { transform: `translate(${start.x - end.x}px, ${start.y - end.y}px) scale(${start.width / end.width})` },
    { transform: 'none' },
  ], { duration, easing: phone ? 'cubic-bezier(0.45, 0, 0.2, 1)' : 'cubic-bezier(0.77, 0, 0.175, 1)', fill: 'forwards' });
  landLogo = () => {
    from.style.visibility = to.style.visibility = '';
    fly.remove();
  };
  setTimeout(landLogo, duration);
}

/** Redessine la page courante (après un changement de langue). */
export function refreshCurrentPage() {
  if (!$('detail').hidden && state.detailId) showDetail(state.detailId, true);
  markTab(state.tab);
}

/* ---------- bouton retour flottant ---------- */
function updateBackButton() {
  const detail = $('detail');
  const y = overlayOpen() ? detail.scrollTop : scrollY;
  $('fback').classList.toggle('on', !detail.hidden && !!state.detailId && y > 260);
}

/* ---------- glisser depuis le bord gauche pour revenir (téléphone) ----------
   Safari, Chrome… et le site ajouté à l'écran d'accueil ont déjà ce geste : avec le nôtre en plus, les deux pages
   glissaient l'une sur l'autre. On ne garde le nôtre que dans les navigateurs intégrés (Instagram…). */
export function initSwipeBack() {
  if (navigator.standalone || /Safari\//.test(navigator.userAgent)) return;
  const detail = $('detail');
  const dim = $('fdim');
  let startX = 0, startY = 0, startTime = 0, dx = 0, phase = 0, below = null, frame = 0;
  const width = () => innerWidth;
  function paint() {
    frame = 0;
    const progress = Math.min(1, dx / width());
    detail.style.transform = `translate3d(${Math.round(dx)}px,0,0)`;
    if (below) below.style.transform = `translate3d(${Math.round(-0.28 * width() * (1 - progress))}px,0,0)`;
    dim.style.opacity = String(0.28 * (1 - progress));
  }
  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;
    detail.classList.remove('swdrag', 'swanim');
    detail.style.transform = '';
    if (below) {
      below.classList.remove('swdrag', 'swanim');
      below.style.transform = '';
    }
    dim.style.opacity = '';
    dim.classList.remove('on', 'swanim');
  }
  addEventListener('touchstart', (e) => {
    phase = 0;
    if (detail.hidden || !state.detailId || !overlayOpen() || e.touches.length !== 1) return;
    const touch = e.touches[0];
    if (touch.clientX > 24) return;
    startX = touch.clientX;
    startY = touch.clientY;
    startTime = performance.now();
    dx = 0;
    phase = 1;
  }, { passive: true });
  addEventListener('touchmove', (e) => {
    if (!phase) return;
    const touch = e.touches[0];
    const mx = touch.clientX - startX;
    const my = Math.abs(touch.clientY - startY);
    if (phase === 1) {
      if (my > 10 && my > mx) { phase = 0; return; }
      if (mx < 8) return;
      phase = 2;
      startX = touch.clientX;
      below = $(state.tab === 'projets' ? 'projets' : 'sports');
      detail.classList.add('swdrag');
      below.classList.add('swdrag');
      dim.classList.add('on');
      $('fback').classList.remove('on');
    }
    if (e.cancelable) e.preventDefault();
    dx = Math.max(0, touch.clientX - startX);
    if (!frame) frame = requestAnimationFrame(paint);
  }, { passive: false });
  function end() {
    if (phase !== 2) { phase = 0; return; }
    phase = 0;
    cancelAnimationFrame(frame);
    frame = 0;
    const speed = dx / Math.max(1, performance.now() - startTime);
    const leave = dx > width() * 0.3 || speed > 0.5;
    detail.classList.replace('swdrag', 'swanim');
    if (below) below.classList.replace('swdrag', 'swanim');
    dim.classList.add('swanim');
    dx = leave ? width() : 0;
    requestAnimationFrame(paint);
    setTimeout(() => {
      reset();
      if (leave && state.detailId && !detail.hidden) showTab(state.tab);
      else updateBackButton();
    }, 280);
  }
  addEventListener('touchend', end, { passive: true });
  addEventListener('touchcancel', end, { passive: true });
}

/* ---------- mise en route ---------- */
export function initNavigation() {
  addEventListener('pointerdown', () => landLogo(), { passive: true });
  addEventListener('resize', moveNavBubble);
  addEventListener('load', moveNavBubble);
  $('detail').addEventListener('scroll', updateBackButton, { passive: true });
  addEventListener('scroll', updateBackButton, { passive: true });
  $('fback').onclick = () => {
    showTab(state.tab);
    updateBackButton();
  };
}

/** Ouvre la page demandée par l'adresse (#…) et suit les retours arrière du navigateur. */
export function startRouting() {
  openFromAddress(true);
  try { history.replaceState(null, '', location.hash || '#accueil'); } catch (e) { /* aperçu */ }
  addEventListener('popstate', () => openFromAddress(true));
  $('sw').addEventListener('click', (e) => {
    const button = e.target.closest('button[data-m]');
    if (button && button.dataset.m !== state.sportsMode) {
      setSportsMode(button.dataset.m, true);
      setAddress(false, state.sportsMode);
    }
  });
  addEventListener('resize', () => moveSwitchBubble(false));
}

