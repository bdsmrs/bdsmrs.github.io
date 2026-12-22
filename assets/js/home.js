/* Accueil : prochain événement (avec compte à rebours), chiffres clés, présentation repliable,
   photos, cartes « Trois univers », contact. Aussi le texte de l'appli KRT (onglet L'asso). */
import { t, lang, addTranslation, addTranslationHtml, isEnglish, longDateRange } from './i18n.js?v=5008735ac7';
import { $, escapeHtml, unescapeHtml, safeUrl, daysUntil, toIdentifier } from './util.js?v=5008735ac7';
import { site, findItem } from './state.js?v=5008735ac7';
import { upcomingEvents } from './agenda.js?v=5008735ac7';
import { IMAGE_SIZES } from './image-sizes.js?v=5008735ac7';

const REFRESH_EVERY = 10 * 60 * 1000; // le compte à rebours se met à jour toutes les 10 minutes

function countdownHtml(iso, endIso) {
  const days = daysUntil(iso);
  // événement sur plusieurs jours déjà commencé : « En cours » jusqu'à son dernier jour
  if (days !== null && days < 0 && endIso &&
    daysUntil(endIso) >= 0) return `<span class="necd now">${t('En cours')}</span>`;
  if (days === null || days < 0) return '';
  if (days === 0) return `<span class="necd now">${t("C'est aujourd'hui")}</span>`;
  return `<span class="necd" title="${isEnglish() ? days + ' days to go' : 'encore ' + days + ' jours'}">` +
    `<b>J-${days}</b></span>`;
}

/** Photo d'un événement de l'agenda : celle de l'événement du même nom sur la page du projet,
    sinon une photo du projet. */
function agendaEventPhoto(e) {
  const item = findItem(e.owner);
  if (!item || item.category !== 'projets') return '';
  const key = toIdentifier(unescapeHtml(e.name));
  const sameName = item.events.find((x) => {
    const other = toIdentifier(unescapeHtml(x.title));
    return x.photo && key.length > 3 && other.length > 3 && (other.includes(key) || key.includes(other));
  });
  if (sameName) return sameName.photo;
  return (item.heroPhoto && item.heroPhoto.src) || (item.photos[0] && item.photos[0].src) || '';
}

/** Grand encadré de l'accueil : l'événement choisi dans le CMS tant que sa date n'est pas passée ;
    ensuite, tout seul, le prochain événement de l'agenda (les matchs des sports ne comptent pas). */
function headlineEvent() {
  const chosen = site.nextEvent;
  const days = chosen.iso ? daysUntil(chosen.iso) : null;
  if (chosen.name && (days === null || days >= 0)) return chosen;
  const next = upcomingEvents().find((e) => {
    const item = findItem(e.owner);
    return !item || item.category === 'projets';
  });
  if (!next) return { name: '', iso: null, date: null, photo: '', ticketUrl: '' };
  const time = next.time ? ' · ' + next.time : '';
  const date = { fr: longDateRange(next.start, next.end, 'fr') + time, en: longDateRange(next.start,
    next.end, 'en') + time };
  return { name: next.name, iso: next.start, end: next.end, date, photo: agendaEventPhoto(next),
    ticketUrl: next.ticketUrl };
}

export function renderNextEvent() {
  const e = headlineEvent();
  const date = e.date ? `<p class="ned">${e.date[lang] || e.date.fr}</p>` : '';
  const photo = e.photo ? `<div class="neph"><img class="nebg" src="${e.photo}" alt="" aria-hidden="true">` +
    `<img decoding="async" src="${e.photo}" alt="${e.name}" data-tall></div>` : '';
  const ticket = e.ticketUrl
    ? `<a class="btn nego" href="${e.ticketUrl}" target="_blank" rel="noopener">${t('Prends ta place')}</a>`
    : `<span class="btn nego off" aria-disabled="true">${t('Prends ta place')} ` +
      `· ${t('billetterie bientôt ouverte')}</span>`;
  $('nev').innerHTML = `<span class="nek">${t('Prochain événement')}</span><h2 class="net">${e.name ||
    t('À annoncer très vite')}</h2><div class="nerow">${date}${countdownHtml(e.iso, e.end)}</div>${photo}${ticket}`;
}

/* Cartes « Trois univers » : le texte écrit dans index.html est gardé tant que la liste des sports et
   projets est la même ; sinon les compteurs et les listes sont recalculés. */
function updateUniverseCards() {
  const box = $('hcards');
  const signature = site.items.map((x) => x.category + ':' + x.id).join();
  if (!box || box.dataset.sig === signature) return;
  const cards = [...box.querySelectorAll('.card')];
  const of = (category) => site.items.filter((x) => x.category === category);
  const indiv = of('indiv'), co = of('co'), projects = of('projets');
  const teams = co.reduce((sum, x) => sum + ((x.teams || []).length || 1), 0);
  const plural = (n, fr, en) => [n + (n > 1 ? ' ' + fr + 's' : ' ' + fr), n + (n > 1 ? ' ' + en + 's' : ' ' + en)];
  const names = (items, english) => {
    const list = items.map((x, i) => {
      const name = english ? x.name.en || x.name.fr : x.name.fr;
      return i && x.category !== 'projets' ? name.toLowerCase() : name;
    });
    if (list.length < 2) return (list[0] || '') + '.';
    return list.slice(0, -1).join(', ') + (english ? ' and ' : ' et ') + list[list.length - 1] + '.';
  };
  const rows = [
    [indiv, ...plural(indiv.length, 'équipe', 'team')],
    [co, `${co.length} sports, ${teams} équipes`, `${co.length} sports, ${teams} teams`],
    [projects, projects.length + ' projets', projects.length + ' projects'],
  ];
  rows.forEach(([items, fr, en], i) => {
    const card = cards[i];
    if (!card) return;
    const count = card.querySelector('.sp');
    if (count) { count.innerHTML = fr; addTranslationHtml(fr, en); }
    const list = card.querySelector('.sp+p');
    if (list) { const frList = names(items,
      false); list.innerHTML = frList; addTranslationHtml(frList, names(items, true)); }
  });
}

const homePhotoRatio = (src) => {
  const size = IMAGE_SIZES[src];
  return size ? (size[0] / size[1]).toFixed(3).replace(/0+$/, '').replace(/^0\./, '.') : '1.333';
};

/** Blocs de l'accueil et de L'asso remplis une seule fois depuis le CMS (traduits ensuite avec le reste de la page). */
export function renderHomeBlocks(home) {
  updateUniverseCards();
  const stats = document.querySelector('#accueil .stats.one');
  if (stats) {
    stats.innerHTML = (home.chiffres || [])
      .filter((c) => c && c.valeur)
      .map((c) => {
        addTranslation(c.texte, c.texte_en);
        addTranslation(c.valeur, c.valeur_en);
        return `<div><b>${escapeHtml(c.valeur)}</b>${escapeHtml(c.texte)}</div>`;
      })
      .join('');
  }
  const intro = document.querySelector('#bdstxt .hist');
  if (intro) {
    intro.innerHTML = '\n' + (home.presentation || [])
      .filter((p) => p && p.texte)
      .map((p) => {
        addTranslation(p.texte, p.texte_en);
        return `<p>${escapeHtml(p.texte)}</p>`;
      })
      .join('\n') + '\n';
  }
  const gallery = document.querySelector('.hgal');
  if (gallery) {
    const photos = (home.photos || []).filter((p) => p && p.image);
    let html = '';
    for (let i = 0; i < photos.length; i += 2) {
      html += '<div class="hrow">' + photos.slice(i, i + 2).map((p) => {
        const src = safeUrl(p.image);
        return `<img loading="lazy" decoding="async" src="${src}" alt="${escapeHtml(p.legende)}" ` +
          `style="--r:${homePhotoRatio(src)}">`;
      }).join('') + '</div>';
    }
    gallery.innerHTML = html;
  }
  const krt = home.krt || {};
  const krtText = document.querySelector('.krtp');
  if (krtText) {
    krtText.innerHTML = escapeHtml(krt.texte);
    addTranslation(krt.texte, krt.texte_en);
  }
  if ($('krtios')) $('krtios').href = safeUrl(krt.lien_app_store) || '#';
  if ($('krtand')) $('krtand').href = safeUrl(krt.lien_google_play) || '#';
}

/** Cartes de contact (e-mail, Facebook, Instagram, LinkedIn). */
export function renderContact(contact) {
  const box = document.querySelector('.grid.contact');
  if (!box) return;
  const bare = (v) => String(v || '').replace(/^https?:\/\/(www\.|fr\.)?/, '').replace(/\/$/, '');
  const cards = [];
  if (contact.email) cards.push(`<a class="card link" href="mailto:${safeUrl(contact.email)}"><h3>E-mail</h3>` +
    `<p class="sp">${escapeHtml(contact.email)}</p><span class="more">Écrire au BDS</span></a>`);
  if (contact.facebook) cards.push(`<a class="card link" href="${safeUrl(contact.facebook)}" target="_blank" ` +
    `rel="noopener"><h3>Facebook</h3><p class="sp">${escapeHtml(bare(contact.facebook).replace(/^facebook\.com\//,
    ''))}</p><span class="more">Ouvrir la page</span></a>`);
  if (contact.instagram) cards.push(`<a class="card link" href="${safeUrl(contact.instagram)}" target="_blank" ` +
    `rel="noopener"><h3>Instagram</h3>` +
    `<p class="sp">@${escapeHtml(bare(contact.instagram).replace(/^instagram\.com\//,
    ''))}</p><span class="more">Ouvrir le profil</span></a>`);
  if (contact.linkedin) cards.push(`<a class="card link" href="${safeUrl(contact.linkedin)}" target="_blank" ` +
    `rel="noopener"><h3>LinkedIn</h3><p class="sp">Bureau des Sports Kedge BS</p>` +
    `<span class="more">Ouvrir la page</span></a>`);
  box.innerHTML = '\n' + cards.join('\n') + '\n';
}

export function initHome() {
  setInterval(() => { if ($('nev')) renderNextEvent(); }, REFRESH_EVERY);
  // « En savoir plus sur le BDS »
  $('bmore').onclick = function () {
    const open = this.getAttribute('aria-expanded') !== 'true';
    this.setAttribute('aria-expanded', open);
    $('bdstxt').classList.toggle('open', open);
  };
}
