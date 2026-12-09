/* Point d'entrée du site : lit le contenu, dessine les pages, branche les interactions.
   Ordre des modules : util → i18n → content → … → main (voir README). */
import { lang, storeLanguage, translateStaticTexts } from './i18n.js?v=6a5fa6ac8c';
import { $ } from './util.js?v=6a5fa6ac8c';
import { state, site } from './state.js?v=6a5fa6ac8c';
import { loadContent } from './content.js?v=6a5fa6ac8c';
import { renderNav, initNavigation, startRouting, initSwipeBack, refreshCurrentPage, showTab, showDetail } from './navigation.js?v=6a5fa6ac8c';
import { renderItemLists } from './cards.js?v=6a5fa6ac8c';
import { boardHtml, pastBdsBoardsHtml, initBoard } from './board.js?v=6a5fa6ac8c';
import { renderAgenda } from './agenda.js?v=6a5fa6ac8c';
import { renderNextEvent, renderHomeBlocks, renderContact, initHome } from './home.js?v=6a5fa6ac8c';
import { renderLegal } from './legal.js?v=6a5fa6ac8c';
import { renderPrices, fillSportLists, updateFormRules, initLicenceForm, initFormSteps } from './licence.js?v=6a5fa6ac8c';
import { initGalleries } from './gallery.js?v=6a5fa6ac8c';
import { initPartners } from './partners.js?v=6a5fa6ac8c';
import { initDetail } from './detail.js?v=6a5fa6ac8c';
import { initActions } from './actions.js?v=6a5fa6ac8c';
import { hooks } from './hooks.js?v=6a5fa6ac8c';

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
  document.querySelectorAll('option').forEach((o) => { if (!o.hasAttribute('value')) o.setAttribute('value', o.textContent); });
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
      state: () => ({ tab: state.tab, detail: state.detailId, mode: state.sportsMode, filter: state.agendaFilter, lang }),
    },
  };
}

function reveal() {
  document.documentElement.classList.remove('cload');
}

function showLoadError(error) {
  console.error('Contenu du site introuvable :', error);
  reveal();
  const main = document.querySelector('main');
  if (main) main.innerHTML = '<p class="lead load-error">Le site n’a pas pu charger son contenu. Recharge la page dans un instant.</p>';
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
