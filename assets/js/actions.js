/* Actions déclenchées depuis le HTML : <button data-act="nom" data-id="…">.
   Un seul écouteur pour toute la page ; aucune action n'est écrite dans le HTML. */
import { $ } from './util.js?v=4a3b8f27b4';
import { showTab, openDetailFrom } from './navigation.js?v=4a3b8f27b4';
import { goToAgenda, setAgendaOpen, setAgendaFilter } from './agenda.js?v=4a3b8f27b4';
import { flipCard } from './board.js?v=4a3b8f27b4';

const toggleFold = (button) => {
  const open = button.getAttribute('aria-expanded') !== 'true';
  button.setAttribute('aria-expanded', open);
  button.nextElementSibling.classList.toggle('open', open);
};

const ACTIONS = {
  go: (el) => showTab(el.dataset.id),           // onglet
  show: (el) => openDetailFrom(el),             // fiche sport / projet (le logo s'agrandit jusqu'à la fiche)
  goLic: () => showTab('adhesion'),             // prendre sa licence
  goAg: (el) => { setAgendaFilter(el.dataset.id || 'tous'); goToAgenda(); },
    // agenda (filtré sur un sport si data-id, sinon tout)
  flip: (el) => flipCard(el),                   // carte du bureau
  jump: (el) => { const target = $(el.dataset.id); if (target) target.scrollIntoView({ behavior: 'smooth' }); },
  pole: (el) => { const open = el.parentNode.classList.toggle('open'); el.setAttribute('aria-expanded', open); },
  fold: toggleFold,                             // bloc repliable (mot du chef de projet, mandat)
  agToggle: (el) => setAgendaOpen(el.getAttribute('aria-expanded') !== 'true'),
  agf: (el) => setAgendaFilter(el.dataset.id),  // filtre de l'agenda
  none: () => {},                               // lien normal à l'intérieur d'un élément cliquable
};

export function initActions() {
  document.addEventListener('click', (e) => {
    const el = e.target.closest && e.target.closest('[data-act]');
    if (!el) return;
    const action = ACTIONS[el.dataset.act];
    if (!action) return;
    if (el.tagName === 'A' && el.dataset.act !== 'none') e.preventDefault();
    action(el, e);
  });
  // clavier : Entrée (et Espace pour les boutons) sur les éléments cliquables qui ne sont pas des <button>
  document.addEventListener('keydown', (e) => {
    const el = e.target.closest && e.target.closest('[data-act][role]');
    if (!el || el !== e.target) return;
    const role = el.getAttribute('role');
    const action = ACTIONS[el.dataset.act];
    if (!action) return;
    if (e.key === 'Enter' || (role === 'button' && e.key === ' ')) {
      if (role === 'button') e.preventDefault();
      action(el, e);
    }
  });
  // affiche en portrait : classe « tall » une fois l'image chargée
  document.addEventListener('load', (e) => {
    const img = e.target;
    if (img.tagName === 'IMG' && img.hasAttribute('data-tall')) img.classList.toggle('tall',
      img.naturalHeight > img.naturalWidth * 1.1);
  }, true);
}
