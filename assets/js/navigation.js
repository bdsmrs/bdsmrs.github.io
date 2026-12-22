/* Navigation : onglets, fiches sports/projets, adresse de la page (#foot, #projets…),
   barre « liquid glass » et sa bulle, interrupteur Collectifs / Individuels,
   fiche en surimpression sur téléphone (retour par glissement depuis le bord gauche). */
import { t, lang } from './i18n.js?v=0b017fb3a6';
import { $, isMobileLayout, ICONS } from './util.js?v=0b017fb3a6';
import { state, findItem } from './state.js?v=0b017fb3a6';
import { applyTheme } from './themes.js?v=0b017fb3a6';
import { detailPageHtml, afterDetailRender } from './detail.js?v=0b017fb3a6';
import { hooks } from './hooks.js?v=0b017fb3a6';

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
  const nav = $('nav');
  const bubble = nav.querySelector('.bub');
  const current = nav.querySelector('[aria-current]');
  if (bubble && current) {
    bubble.style.left = current.offsetLeft + 'px';
    bubble.style.width = current.offsetWidth + 'px';
  }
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
  dockNav(true);
}

/* Sur une fiche en surimpression, la barre est rangée dans la fiche, juste sous son logo : elle y reste « collante »
   comme sur une page normale, et c'est le navigateur qui la fait suivre le défilement (aucun retard, aucun à-coup).
   Elle revient dans l'en-tête de la page pour la fermeture et pendant le glisser-retour, pour que la page du dessous
   garde sa barre ; une marge garde alors sa place dans la fiche. */
function dockNav(inSheet) {
  const nav = $('nav');
  const top = document.querySelector('#detail .dtop');
  if (inSheet && top) {
    top.style.marginBottom = '';
    top.after(nav);
  } else if (nav.closest('#detail')) {
    const style = getComputedStyle(nav);
    top.style.marginBottom = nav.offsetHeight + parseFloat(style.marginTop) + parseFloat(style.marginBottom) + 'px';
    document.querySelector('header').append(nav);
  }
  placeNavOverSheet();
}

/* La barre au-dessus d'une fiche en surimpression, quand elle n'est pas rangée dedans (glisser-retour).
   La barre est « collante » (position: sticky) : sur une page normale, elle part sous le logo puis reste
   collée en haut quand on défile. Sur une fiche en surimpression, c'est la fiche qui défile, pas la page du
   dessous : la barre ne le voit pas. On la décale donc (un seul translateY) pour qu'elle se place comme si la
   page avait défilé autant que la fiche. La page du dessous n'est jamais déplacée. */
let navShift = 0;

function placeNavOverSheet() {
  if (!overlayOpen() && !navShift) return;
  const nav = $('nav');
  let shift = 0;
  if (overlayOpen() && !nav.closest('#detail')) {
    const logoRow = document.querySelector('header .top');
    const style = getComputedStyle(nav);
    // sous le logo, en haut de page
    const startTop = logoRow.offsetTop + logoRow.offsetHeight + parseFloat(style.marginTop);
    const stuckTop = parseFloat(style.top); // collée en haut de l'écran
    const topFor = (scrolled) => Math.max(stuckTop, startTop - scrolled);
    // max(0, …) : le rebond élastique de l'iPhone en haut de page donne un défilement négatif, la barre doit l'ignorer
    shift = topFor(Math.max(0, $('detail').scrollTop)) - topFor(Math.max(0, scrollY));
    shift = Math.round(shift * devicePixelRatio) / devicePixelRatio; // au pixel près de l'écran (texte net)
  }
  if (shift !== navShift) {
    navShift = shift;
    nav.style.transform = shift ? `translateY(${shift}px)` : '';
  }
}

function closeOverlay() {
  document.body.classList.remove('ovl');
  $('detail').removeAttribute('style');
  dockNav(false); // la barre reprend sa place dans la page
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
  dockNav(false); // la barre ne doit pas être effacée avec l'ancienne fiche
  detail.innerHTML = detailPageHtml(item);
  afterDetailRender(detail);
  if (overlay) overlayHeader();
  if (!keep) {
    if (overlay) detail.scrollTop = 0;
    else window.scrollTo(0, 0);
    if (!noPush) setAddress(true, id);
  }
}

/* Ouverture depuis une carte : le logo de la carte s'agrandit et glisse jusqu'à sa place sur la fiche, pendant que
   la fiche apparaît en fondu (View Transitions du navigateur ; sans elles, ou en « réduire les animations », la fiche
   s'ouvre directement). Les styles du mouvement sont dans style.css (::view-transition-group(logo)). */
const LOGO = ':scope > .lg, :scope > .acr';

export function openDetailFrom(card) {
  const from = card.querySelector(LOGO);
  if (!document.startViewTransition || !from || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    showDetail(card.dataset.id);
    return;
  }
  from.style.viewTransitionName = 'logo';
  const done = document.startViewTransition(() => {
    from.style.viewTransitionName = '';
    showDetail(card.dataset.id);
    const to = document.querySelector('#detail .dh > div').querySelector(LOGO);
    if (!to) return;
    to.style.viewTransitionName = 'logo';
    // le gros logo doit être prêt avant la photo d'arrivée (il est déjà en cache : c'est le même fichier)
    if (to.decode) return Promise.race([to.decode().catch(() => {}), new Promise((ok) => setTimeout(ok, 150))]);
  });
  done.finished.finally(() => document.querySelectorAll('#detail .dh .lg, #detail .dh .acr')
    .forEach((el) => { el.style.viewTransitionName = ''; }));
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

/* ---------- glisser depuis le bord gauche pour revenir (téléphone) ---------- */
export function initSwipeBack() {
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
      dockNav(false);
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
      else {
        dockNav(true);
        updateBackButton();
      }
    }, 280);
  }
  addEventListener('touchend', end, { passive: true });
  addEventListener('touchcancel', end, { passive: true });
}

/* ---------- mise en route ---------- */
export function initNavigation() {
  const placeNav = () => { moveNavBubble(); placeNavOverSheet(); };
  addEventListener('resize', placeNav);
  addEventListener('load', placeNav);
  const onScroll = () => { updateBackButton(); placeNavOverSheet(); };
  $('detail').addEventListener('scroll', onScroll, { passive: true });
  // un doigt tiré sur la barre fait défiler la page du dessous
  addEventListener('scroll', onScroll, { passive: true });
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

