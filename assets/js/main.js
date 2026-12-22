/* Point d'entrée du site : lit le contenu, dessine les pages, branche les interactions.
   Ordre des modules : util → i18n → content → … → main (voir README). */
import { lang, storeLanguage, translateStaticTexts } from './i18n.js?v=036c20f5dc';
import { $ } from './util.js?v=036c20f5dc';
import { state, site } from './state.js?v=036c20f5dc';
import { loadContent } from './content.js?v=036c20f5dc';
import { renderNav, initNavigation, startRouting, initSwipeBack, refreshCurrentPage, showTab,
  showDetail } from './navigation.js?v=036c20f5dc';
import { renderItemLists } from './cards.js?v=036c20f5dc';
import { boardHtml, pastBdsBoardsHtml, initBoard } from './board.js?v=036c20f5dc';
import { renderAgenda } from './agenda.js?v=036c20f5dc';
import { renderNextEvent, renderHomeBlocks, renderContact, initHome } from './home.js?v=036c20f5dc';
import { renderLegal } from './legal.js?v=036c20f5dc';
import { renderPrices, fillSportLists, updateFormRules, initLicenceForm,
  initFormSteps } from './licence.js?v=036c20f5dc';
import { initGalleries } from './gallery.js?v=036c20f5dc';
import { initPartners } from './partners.js?v=036c20f5dc';
import { initDetail } from './detail.js?v=036c20f5dc';
import { initActions } from './actions.js?v=036c20f5dc';
import { hooks } from './hooks.js?v=036c20f5dc';

const CONTENT_FILES = ['accueil', 'agenda', 'sports', 'projets', 'mandat-bds'];
const OPTIONAL_FILES = ['agenda']; // un agenda vide ou absent ne bloque pas le site

let homeContent = {}; // accueil.json, pour le bas de page (mentions légales)

/** Tout ce qui dépend de la langue et du contenu. */
function renderAll() {
  renderNextEvent();
  renderNav();
  renderItemLists();
  $('g-mand').innerHTML = boardHtml(site.board);
  $('g-past').innerHTML = pastBdsBoardsHtml(site.board);
  renderAgenda();
  fillSportLists();
  renderLegal(homeContent);
}

function setLanguageAndRender(next) {
  storeLanguage(next);
  renderAll();
  translateStaticTexts();
  updateFormRules();
  refreshCurrentPage();
}

/* Dans l'aperçu (page dans un cadre), les liens e-mail s'ouvrent dans un nouvel onglet. */
function openMailLinksOutsideFrame() {
  document.addEventListener('click', (e) => {
    const link = e.target.closest && e.target.closest('a[href^="mailto:"]');
    if (link && window.top !== window.self) {
      link.target = '_blank';
      link.rel = 'noopener';
    }
  }, true);
}

function start(content) {
  hooks.setLanguage = setLanguageAndRender;
  initNavigation();
  $('lang').onclick = () => setLanguageAndRender(lang === 'en' ? 'fr' : 'en');
  document.querySelectorAll('option:not([value])').forEach((o) => o.setAttribute('value', o.textContent));
  const home = loadContent(content);
  homeContent = home;
  renderHomeBlocks(home);
  renderPrices(home.licence || {}, home.contact);
  renderContact(home.contact || {});
  renderAll();
  $('hlogo').src = document.querySelector('header img').src;
  initLicenceForm();
  startRouting();
  if (lang === 'en') {
    translateStaticTexts();
    renderAll();
    refreshCurrentPage();
  } else {
    $('lang').dataset.l = 'fr';
  }
  addEventListener('load', () => setTimeout(() => window.scrollTo(0, 0), 0));
  initSwipeBack();
  initHome();
  initFormSteps();
  initGalleries();
  initPartners();
  openMailLinksOutsideFrame();
  initActions();
  initBoard();
  initDetail();
}

/* Pour les tests automatiques et le débogage dans la console. */
function exposeTestApi() {
  window.BDS = {
    test: {
      go: (id) => showTab(id),
      show: (id) => showDetail(id),
      setLang: (l) => setLanguageAndRender(l),
      ids: () => site.items.map((item) => item.id),
      state: () => ({ tab: state.tab, detail: state.detailId, mode: state.sportsMode, filter:
        state.agendaFilter, lang }),
    },
  };
}

function reveal() {
  document.documentElement.classList.remove('cload');
  playIntro();
}

/* Barre de l'ouverture : elle part de 0 quand le logo est affiché (ou au bout d'une seconde s'il tarde), se remplit
   d'un seul trait jusqu'au bout en 1,5 s puis reste pleine un instant. */
const introBar = startIntroBar();

function startIntroBar() {
  const fill = document.querySelector('#intro .ibar span');
  const img = document.querySelector('#intro img');
  if (!fill || !img) return Promise.resolve();
  const logoShown = Promise.race([img.decode().catch(() => {}), new Promise((ok) => setTimeout(ok, 1000))]);
  return logoShown.then(() => fill.animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 1500,
    endDelay: 120, easing: 'cubic-bezier(0.45, 0, 0.25, 1)', fill: 'forwards' }).finished).catch(() => {});
}

/* Ouverture du site, à chaque arrivée : quand la barre est pleine et la page prête, le logo glisse
   vers sa place (gros logo de l'accueil, sinon celui de l'en-tête) pendant que le fond s'efface.
   Un appui ou une touche passe directement à la fin. */
function playIntro() {
  const intro = $('intro');
  if (!intro) return;
  // rejouée à chaque arrivée sur le site (lien, favori, retour depuis un autre site), pas au simple rechargement
  const nav = performance.getEntriesByType('navigation')[0];
  const seen = nav && nav.type === 'reload';
  const target = state.tab === 'accueil' && !state.detailId ? $('hlogo') : document.querySelector('header img');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let anims = [];
  const end = () => {
    anims.forEach((a) => a.finish());
    target.style.visibility = '';
    intro.remove();
  };
  if (seen) return end();
  if (!reduce) target.style.visibility = 'hidden';
  intro.addEventListener('pointerdown', end);
  addEventListener('keydown', end, { once: true });
  const logo = intro.querySelector('img');
  const bar = intro.querySelector('.ibar');
  const fade = [{ opacity: 1 }, { opacity: 0 }];
  const easeOut = 'cubic-bezier(0.23, 1, 0.32, 1)';
  const leave = () => {
    if (!intro.isConnected) return;
    const a = logo.getBoundingClientRect();
    const b = target.getBoundingClientRect();
    if (reduce || !b.width) {
      anims = [intro.animate(fade, { duration: 250, easing: easeOut, fill: 'forwards' })];
    } else {
      const dx = b.x + b.width / 2 - a.x - a.width / 2;
      const dy = b.y + b.height / 2 - a.y - a.height / 2;
      const move = `translate(${dx}px, ${dy}px) scale(${b.width / a.width})`;
      anims = [
        logo.animate([{ transform: 'none' }, { transform: move }], { duration: 700, easing:
          'cubic-bezier(0.77, 0, 0.175, 1)', fill: 'forwards' }),
        intro.firstElementChild.animate(fade, { duration: 520, easing: easeOut, fill: 'forwards' }),
        bar.animate(fade, { duration: 200, easing: easeOut, fill: 'forwards' }),
      ];
    }
    anims[0].finished.then(end, end);
  };
  Promise.allSettled([...logo.getAnimations().map((a) => a.finished), introBar]).then(leave);
}

function showLoadError(error) {
  console.error('Contenu du site introuvable :', error);
  reveal();
  const main = document.querySelector('main');
  const message = 'Le site n’a pas pu charger son contenu. Recharge la page dans un instant.';
  if (main) main.innerHTML = `<p class="lead load-error">${message}</p>`;
}

function fetchContent() {
  const content = {};
  return Promise.all(CONTENT_FILES.map((name) =>
    fetch(`content/${name}.json`, { cache: 'no-cache' })
      .then((r) => { if (!r.ok) throw new Error(name + '.json : ' + r.status); return r.json(); })
      .then((json) => { content[name] = json; })
      .catch((err) => { if (OPTIONAL_FILES.includes(name)) content[name] = []; else throw err; }),
  )).then(() => content);
}

(window.BDS_CONTENT ? Promise.resolve(window.BDS_CONTENT) : fetchContent())
  .then((content) => {
    try {
      start(content);
    } catch (err) {
      console.error(err); // une erreur ne doit jamais laisser la page invisible
    }
    exposeTestApi();
    reveal();
  })
  .catch(showLoadError);
