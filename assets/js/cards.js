/* Listes de l'onglet Sports (collectifs, individuels) et de l'onglet Projets : une carte par sport ou projet. */
import { bilingual } from './i18n.js?v=98fc6e3fe4';
import { $ } from './util.js?v=98fc6e3fe4';
import { site } from './state.js?v=98fc6e3fe4';
import { logoHtml, trainingDaysHtml } from './detail.js?v=98fc6e3fe4';

const LIST_OF_CATEGORY = { indiv: 'g-indiv', co: 'g-co', projets: 'g-proj' };

function teamLogosHtml(item) {
  const logos = (item.teams || []).filter((team) => team.logo).map((team) => `<img loading="lazy" decoding="async" ` +
    `class="lg sm" src="${team.logo}" alt="Logo ${team.name}">`).join('');
  return logos ? `<div class="lr">${logos}</div>` : '';
}

const cardHtml = (item) =>
  `<button class="ec" data-act="show" ` +
    `data-id="${item.id}">${logoHtml(item)}${teamLogosHtml(item)}<h3>${item.name.fr}</h3>` +
    `<p class="sp">${bilingual(item.subtitle)}</p>${trainingDaysHtml(item)}</button>`;

export function renderItemLists() {
  for (const category in LIST_OF_CATEGORY) {
    $(LIST_OF_CATEGORY[category]).innerHTML = site.items
      .filter((item) => item.category === category)
      .map(cardHtml)
      .join('');
  }
}
