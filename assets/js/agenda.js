/* Agenda : événements à venir (les dates passées disparaissent seules), aperçu sur l'accueil,
   liste filtrable dans « L'asso », « Prochains matchs » sur les pages sports
   et « Billetterie ouverte » sur les projets. */
import { t, isEnglish, locale } from './i18n.js?v=4605ac6987';
import { $, pad2, dateAtNoon, daysUntil, ICONS, escapeHtml, unescapeHtml, toIdentifier } from './util.js?v=4605ac6987';
import { state, site, findItem } from './state.js?v=4605ac6987';
import { agendaColor } from './themes.js?v=4605ac6987';
import { showTab } from './navigation.js?v=4605ac6987';

/** Événements pas encore terminés, du plus proche au plus lointain. */
/** « 20h15 » → 1215 minutes ; sans heure → -1 (l'événement de la journée passe en premier). */
const minutes = (time) => {
  const m = /(\d{1,2})\s*h\s*(\d{0,2})/i.exec(time || '');
  return m ? m[1] * 60 + Number(m[2] || 0) : -1;
};

export function upcomingEvents() {
  return site.agenda
    .filter((e) => {
      const days = daysUntil(e.end || e.start);
      return days !== null && days >= 0;
    })
    .sort((a, b) => a.start.localeCompare(b.start) || minutes(a.time) - minutes(b.time));
}

function ownerLabel(owner) {
  if (owner === 'all') return t('Tout le BDS');
  if (owner === 'bds') return 'BDS';
  const item = findItem(owner);
  return item ? item.acronym || item.name.fr : owner;
}

const format = (iso, options) => new Intl.DateTimeFormat(locale(), options).format(dateAtNoon(iso));
const monthShort = (iso) => format(iso, { month: 'short' }).replace('.', '');

/** « samedi 15 novembre · 20h » ou « ven. 6 → dim. 8 nov. » pour plusieurs jours. */
function whenText(e) {
  if (e.end) {
    const sameMonth = dateAtNoon(e.start).getMonth() === dateAtNoon(e.end).getMonth();
    return format(e.start, { weekday: 'short', day: 'numeric', month: sameMonth ? undefined :
      'short' }) + ' → ' + format(e.end, { weekday: 'short', day: 'numeric', month: 'short' });
  }
  return format(e.start, { weekday: 'long', day: 'numeric', month: 'long' }) + (e.time ? ' · ' + e.time : '');
}

/** « Aujourd'hui », « Demain », « Dans 5 jours »… (rien au-delà de 3 semaines). */
function soonText(e) {
  const start = daysUntil(e.start);
  const end = daysUntil(e.end || e.start);
  if (start <= 0 && end >= 0) return t(e.end && start < 0 ? 'En cours' : "Aujourd'hui");
  if (start === 1) return t('Demain');
  if (start <= 21) return (isEnglish() ? 'In ' : 'Dans ') + start + (isEnglish() ? ' days' : ' jours');
  return '';
}

function eventItemHtml(e, compact) {
  const date = dateAtNoon(e.start);
  const linked = findItem(e.owner);
  const soon = soonText(e);
  const day = pad2(date.getDate()) + (e.end ? '<small>→' + pad2(dateAtNoon(e.end).getDate()) + '</small>' : '');
  // à cheval sur deux mois (27 déc. → 2 janv.) : les deux mois sous la date
  const twoMonths = e.end && dateAtNoon(e.end).getMonth() !== date.getMonth();
  const month = monthShort(e.start) + (twoMonths ? '–' + monthShort(e.end) : '');
  const weekday = format(e.start, { weekday: 'short' }).replace('.', '');
  const ticket = e.ticketUrl ? `<a class="agtk" href="${e.ticketUrl}" target="_blank" rel="noopener" ` +
    `data-act="none">${t('Billetterie')} <span aria-hidden="true">↗</span></a>` : '';
  return `<div class="agi${compact ? ' mini' : ''}${linked ? ' lnk' :
    ''}" style="--c:${agendaColor(e.owner)}"${linked ?
    ` role="link" tabindex="0" data-act="show" data-id="${e.owner}"` : ''}><div class="agd${twoMonths ? ' am2' :
    ''}"><span>${weekday}</span><b>${day}</b><span>${month}</span></div><div class="agt"><h5>${e.name}</h5><p>` +
    `<span class="agc">${ownerLabel(e.owner)}</span>${compact ? '' :
    `<span class="agw">${whenText(e)}</span>`}</p>${soon || ticket ? `<div class="agx">${soon ?
    `<em class="ags">${soon}</em>` : ''}${ticket}</div>` : ''}</div>${linked ? ICONS.chevronRight : ''}</div>`;
}

/** Dessine l'aperçu de l'accueil (4 prochains) et l'agenda complet de « L'asso ». */
export function renderAgenda() {
  const upcoming = upcomingEvents();
  const preview = $('aghl');
  if (preview) {
    preview.innerHTML = upcoming.slice(0, 4).map((e) => eventItemHtml(e, true)).join('');
    $('agh').hidden = !upcoming.length;
  }
  const box = $('agenda');
  if (!box) return;
  const owners = [...new Set(upcoming.map((e) => e.owner).filter((o) => o !== 'all'))];
  const list = upcoming.filter((e) => state.agendaFilter === 'tous' ||
    e.owner === state.agendaFilter || e.owner === 'all');
  let html = `<div class="agf">${['tous',
    ...owners].map((o) => `<button type="button" class="${state.agendaFilter === o ? 'on' :
    ''}" style="--c:${agendaColor(o)}" data-act="agf" data-id="${o}">${o === 'tous' ? t('Tout') :
    ownerLabel(o)}</button>`).join('')}</div>`;
  if (!list.length) html += `<p class="agempty">${t('Aucun événement prévu pour le moment.')}</p>`;
  let month = '';
  for (const e of list) {
    const m = format(e.start, { month: 'long', year: 'numeric' });
    if (m !== month) {
      if (month) html += '</div>';
      html += `<h4 class="agm">${m}</h4><div class="agl">`;
      month = m;
    }
    html += eventItemHtml(e, false);
  }
  if (month) html += '</div>';
  box.innerHTML = html;
}

export function setAgendaFilter(owner) {
  state.agendaFilter = owner;
  renderAgenda();
}

/** Ouvre ou ferme l'agenda replié (téléphone). */
export function setAgendaOpen(open) {
  const fold = $('agfo');
  if (!fold) return;
  fold.classList.toggle('open', open);
  $('agtg').setAttribute('aria-expanded', open);
}

/** Va à l'agenda depuis n'importe où. */
export function goToAgenda() {
  showTab('mandat');
  setAgendaOpen(true);
  setTimeout(() => {
    const title = $('agenda-t');
    if (title) window.scrollTo({ top: title.getBoundingClientRect().top + scrollY - (innerWidth <= 760 ? 80 :
      110), behavior: 'smooth' });
  }, 300);
}

const dateBadge = (e) => `<span class="tixd">` +
  `<b>${pad2(dateAtNoon(e.start).getDate())}</b>${monthShort(e.start)}</span>`;

/* ---------- matchs sur la page d'un sport ----------
   Un match va dans la carte de l'équipe dont le nom figure dans le nom du match (« Baskolettes vs Centrale »).
   Les autres matchs du sport restent dans le bloc « Prochains matchs ». */
const MAX_TEAM_MATCHES = 3;

/** Clé de comparaison d'un nom : sans accents, espaces ni article (« Le XV du Poulpe » → « xvdupoulpe »). */
const nameKey = (name) => toIdentifier(unescapeHtml(name).replace(/^(le|la|les)\s+|^l'/i, ''));

/** Matchs à venir d'un sport : { teams: [{ key, list }] dans l'ordre des équipes, others: [...] }. */
export function sportMatches(itemId, teams) {
  const keyed = (teams || []).map((team) => ({ key: nameKey(team.name), list: [] }));
  const others = [];
  for (const e of upcomingEvents().filter((x) => x.owner === itemId)) {
    const name = toIdentifier(unescapeHtml(e.name));
    const mine = keyed.filter((team) => team.key && name.includes(team.key));
    mine.forEach((team) => team.list.push(e));
    if (!mine.length) others.push(e);
  }
  return { teams: keyed, others };
}

/** « vs Centrale Marseille » quand le nom du match est « Équipe vs Adversaire » (ou l'inverse),
    sinon le nom tel quel. */
function opponentText(e, key) {
  const sides = unescapeHtml(e.name).split(/\s+(?:vs\.?|contre|[-–—])\s+/i);
  if (!key || sides.length !== 2) return e.name;
  const ours = sides.map((side) => toIdentifier(side).includes(key));
  if (ours[0] === ours[1]) return e.name;
  return 'vs ' + escapeHtml(sides[ours[0] ? 1 : 0]);
}

/** « Lun 23 nov · 21h », ou « Aujourd'hui · 20h » / « Demain · 20h ». */
function matchWhen(e) {
  const days = daysUntil(e.start);
  const day = days === 0 ? t("Aujourd'hui") : days === 1 ? t('Demain') : format(e.start, { weekday: 'short', day:
    'numeric', month: 'short' }).replace(/\./g, '');
  return day + (e.time ? ' · ' + e.time : '');
}

function matchRowHtml(e, key) {
  const soon = daysUntil(e.start) <= 1;
  const ticket = e.ticketUrl ? `<a class="mtk" href="${e.ticketUrl}" target="_blank" ` +
    `rel="noopener">${t('Billetterie')} <span aria-hidden="true">↗</span></a>` : '';
  return `<div class="mt${soon ? ' now' : ''}"><span class="mtd">${matchWhen(e)}</span>` +
    `<b class="mto">${opponentText(e, key)}</b>${e.place ?
    `<span class="mtp">${e.place}</span>` : ''}${ticket}</div>`;
}

/** Dans la carte d'une équipe : ses 3 prochains matchs (et un lien vers l'agenda s'il y en a plus). */
export function teamMatchesHtml(team, itemId) {
  if (!team || !team.list.length) return '';
  const more = team.list.length > MAX_TEAM_MATCHES ? `<button type="button" class="mtall" data-act="goAg" ` +
    `data-id="${itemId}">${t("Voir tout l'agenda")} <span aria-hidden="true">→</span></button>` : '';
  return `<div class="mts"><span class="mth">${t('Prochains matchs')}</span><div class="mtl">${team.list.slice(0,
    MAX_TEAM_MATCHES).map((e) => matchRowHtml(e, team.key)).join('')}</div>${more}</div>`;
}

/** Page d'un sport : « Prochains matchs » qui ne sont rattachés à aucune équipe (rien s'il n'y en a pas). */
export function otherMatchesHtml(list) {
  if (!list.length) return '';
  return `<div class="blk"><h3>${t('Prochains matchs')}</h3><div class="card mtc">` +
    `<div class="mtl">${list.map((e) => matchRowHtml(e, '')).join('')}</div></div></div>`;
}

/** Page d'un projet : « Billetterie ouverte » pour ses événements qui ont un lien. */
export function openTicketsHtml(itemId) {
  const list = upcomingEvents().filter((e) => e.owner === itemId && e.ticketUrl);
  if (!list.length) return '';
  return `<div class="blk tix"><h3>${t('Billetterie ouverte')}</h3><div class="tixl">${list
    .map((e) => {
      const soon = soonText(e);
      return `<a class="tixi" href="${e.ticketUrl}" target="_blank" rel="noopener">${dateBadge(e)}<span class="tixt">` +
        `<b>${e.name}</b><i>${whenText(e)}${soon ? ' · ' + soon : ''}</i></span>` +
        `<span class="tixb">${t('Prends ta place')} <span aria-hidden="true">→</span></span></a>`;
    })
    .join('')}</div></div>`;
}
