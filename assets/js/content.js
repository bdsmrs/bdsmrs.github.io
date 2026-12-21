/* Lecture du contenu (fichiers content/*.json, modifiés avec Pages CMS) → modèle du site.
   Tous les textes sont échappés ici, une fois pour toutes : le reste du code les insère tels quels.
   Chaque texte traduisible devient un champ bilingue { fr, en }. */
import { escapeHtml, unescapeHtml, safeUrl, toIdentifier, instagramHandle } from './util.js?v=4605ac6987';
import { addTranslation, longDate } from './i18n.js?v=4605ac6987';
import { themeFromColors } from './themes.js?v=4605ac6987';
import { site } from './state.js?v=4605ac6987';
import { IMAGE_SIZES } from './image-sizes.js?v=4605ac6987';

/** Proportion hauteur / largeur de chaque image connue (sert à équilibrer les galeries). */
export const imageRatios = {};

const DAY_NUMBERS = { lundi: 1, mardi: 2, mercredi: 3, jeudi: 4, vendredi: 5, samedi: 6, dimanche: 7,
  'week-end': 8, weekend: 8 };
// « Cadrage dans la galerie » du CMS → classe CSS de la photo
const PHOTO_FIT = { '': 'wm', 'photo entière': 'wm', 'recadrée': '', 'recadrée (portrait)': 'tall' };
const CROPPED_RATIO = 0.67;

/** Texte bilingue échappé { fr, en } ; la paire est aussi ajoutée au dictionnaire.
    fallback = texte français par défaut si le champ est vide (il est alors traduit par le dictionnaire). */
function bi(fr, en, fallback = '') {
  addTranslation(fr, en);
  return { fr: escapeHtml(fr || fallback), en: fr && en ? escapeHtml(en) : '' };
}
const url = (v) => (v ? safeUrl(v) : '');
const isoDay = (v) => (v ? String(v).slice(0, 10) : '');

function trainingSlots(list) {
  return (list || [])
    .filter((e) => e && DAY_NUMBERS[String(e.jour || '').toLowerCase()])
    .map((e) => ({ day: DAY_NUMBERS[String(e.jour).toLowerCase()], start: escapeHtml(e.debut), end:
      escapeHtml(e.fin), place: escapeHtml(e.lieu) }));
}

function photoList(list) {
  const photos = (list || [])
    .filter((p) => p && p.image)
    .map((p) => ({ src: safeUrl(p.image), caption: escapeHtml(p.legende), fit: PHOTO_FIT[String(p.cadrage ||
      '').toLowerCase()] ?? 'wm' }));
  for (const p of photos) if (p.fit === '') imageRatios[p.src] = CROPPED_RATIO;
  return photos;
}

function heroPhoto(raw) {
  return raw.photo_une ? { src: safeUrl(raw.photo_une), caption: escapeHtml(raw.photo_une_legende || raw.nom) } : null;
}

/** Identifiant : celui du CMS, sinon créé à partir du nom. */
const itemId = (raw) => toIdentifier(raw && (raw.id || raw.nom));

function readSport(raw) {
  const id = itemId(raw);
  if (!id) return null;
  const teams = (raw.equipes || []).filter((e) => e && e.nom);
  return {
    id,
    category: /indiv/i.test(raw.categorie || '') ? 'indiv' : 'co',
    name: bi(raw.nom, raw.nom_en, id),
    subtitle: { fr: escapeHtml(raw.nom_equipe) || teams.map((e) => escapeHtml(e.nom)).join(' · '), en: '' },
    description: null,
    acronym: '',
    logo: url(raw.logo),
    logoRound: !!raw.logo_rond,
    instagram: raw.instagram ? instagramHandle(raw.instagram) : '',
    theme: themeFromColors(id, raw.couleurs),
    teams: teams.length
      ? teams.map((e) => ({ name: escapeHtml(e.nom), gender: escapeHtml(e.genre), logo: url(e.logo), instagram:
        e.instagram ? instagramHandle(e.instagram) : '' }))
      : null,
    training: trainingSlots(raw.entrainements),
    trainingTitle: '',
    word: null,
    board: null,
    events: [],
    awards: null,
    heroPhoto: heroPhoto(raw),
    photos: photoList(raw.photos),
  };
}

function readWord(raw) {
  const paragraphs = (raw.paragraphes || []).filter((p) => p && p.texte);
  if (!paragraphs.length && !raw.titre) return null;
  return {
    title: bi(raw.titre, raw.titre_en, 'Un mot du chef de projet'),
    author: bi(raw.auteur, raw.auteur_en),
    paragraphs: paragraphs.map((p) => bi(p.texte, p.texte_en)),
  };
}

/* Mandat d'un projet, trois présentations au choix dans le CMS :
   « Cartes par pôle » (poles), « Une carte par personne » (persons), « Pôles compacts » (compact). */
function readProjectBoard(raw) {
  const groups = (raw.poles || []).filter((g) => g && (g.nom || (g.membres || []).length));
  if (!groups.length) return null;
  const layout = String(raw.affichage || '');
  const member = (m) => ({ name: escapeHtml(m.nom), role: escapeHtml(m.role), photo: url(m.photo) });
  const base = { title: escapeHtml(raw.titre || 'Mandat'), wide: false, fullPhotos: false };
  if (/personne/i.test(layout)) {
    // une carte par personne, rangées sous le nom de leur pôle (pas de titre s'il n'y a qu'un pôle)
    groups.forEach((g) => addTranslation(g.nom, g.nom_en));
    const personGroups = groups
      .map((g) => ({ name: bi(g.nom, g.nom_en), people: (g.membres || []).filter((m) => m && m.nom).map(member) }))
      .filter((g) => g.people.length);
    return { ...base, layout: 'persons', fullPhotos: true, groups: personGroups, people:
      personGroups.flatMap((g) => g.people) };
  }
  const groupList = groups.map((g) => ({
    name: bi(g.nom, g.nom_en),
    photo: url(g.photo),
    members: (g.membres || []).filter((m) => m && m.nom).map(member),
  }));
  if (/compact/i.test(layout)) return { ...base, layout: 'compact', groups: groupList };
  return { ...base, layout: 'poles', wide: !!raw.cartes_larges, fullPhotos: !!raw.photos_entieres, groups: groupList };
}

function readAwards(raw) {
  if (!(+raw.nombre > 0)) return null;
  return {
    count: +raw.nombre,
    title: bi(raw.titre, raw.titre_en, 'Palmarès'),
    text: { fr: escapeHtml(raw.texte), en: escapeHtml(raw.texte_en || raw.texte) },
    tag: bi(raw.etiquette, raw.etiquette_en),
    years: (raw.annees || []).filter(Boolean).map(escapeHtml),
    quote: bi(raw.citation, raw.citation_en),
  };
}

function readProject(raw) {
  const id = itemId(raw);
  if (!id) return null;
  return {
    id,
    category: 'projets',
    name: { fr: escapeHtml(raw.nom || id), en: '' },
    subtitle: bi(raw.sous_titre, raw.sous_titre_en),
    description: bi(raw.presentation, raw.presentation_en),
    acronym: escapeHtml(raw.sigle),
    logo: url(raw.logo),
    logoRound: !!raw.logo_rond,
    instagram: raw.instagram ? instagramHandle(raw.instagram) : '',
    theme: themeFromColors(id, raw.couleurs),
    teams: null,
    training: trainingSlots(raw.entrainements),
    trainingTitle: raw.horaires_titre && raw.horaires_titre !== 'Entraînements' ? escapeHtml(raw.horaires_titre) : '',
    word: readWord(raw.mot || {}),
    board: readProjectBoard(raw.mandat || {}),
    pastBoards: (raw.anciens_mandats || []).filter(Boolean).map(readProjectBoard).filter(Boolean),
      // le plus récent en premier
    events: (raw.evenements || []).filter((e) => e && e.titre).map((e) => ({
      title: escapeHtml(e.titre), type: bi(e.type, e.type_en), description: bi(e.description,
        e.description_en), photo: url(e.photo),
    })),
    awards: readAwards(raw.palmares || {}),
    heroPhoto: heroPhoto(raw),
    photos: photoList(raw.photos),
  };
}

/** Anciens mandats du BDS : pour chacun, son titre (« Mandat 2025 ») et les cartes nom + poste. */
function readPastBdsBoards(list) {
  return (list || [])
    .filter((b) => b && (b.membres || []).some((m) => m && m.nom))
    .map((b) => ({
      title: escapeHtml(b.titre || 'Mandat'),
      members: b.membres.filter((m) => m && m.nom).map((m) => ({ name: escapeHtml(m.nom), role: bi(m.role,
        m.role_en), photo: url(m.photo) })),
    }));
}

function readBdsBoard(raw) {
  if (!raw.poles) return null;
  return {
    title: escapeHtml(raw.titre || 'Mandat'),
    past: readPastBdsBoards(raw.anciens_mandats),
    layout: 'bds',
    groups: raw.poles.filter((g) => g && g.nom).map((g) => ({
      name: escapeHtml(g.nom),
      members: (g.membres || []).filter((m) => m && m.prenom).map((m) => ({
        firstName: escapeHtml(m.prenom),
        role: bi(m.role, m.role_en),
        photo: url(m.photo),
        fullName: escapeHtml(m.nom_complet),
        description: m.description ? bi(m.description, m.description_en) : null,
      })),
    })),
  };
}

function readAgenda(list) {
  return (list || []).filter((e) => e && e.nom && e.date).map((e) => ({
    start: isoDay(e.date),
    end: isoDay(e.date_fin),
    name: escapeHtml(e.nom),
    owner: toIdentifier(e.projet_autre) || toIdentifier(e.projet) || 'bds', // « Autre » l'emporte sur la liste
    time: escapeHtml(e.heure),
    place: escapeHtml(e.lieu),
    ticketUrl: url(e.lien_billetterie),
  }));
}

function readNextEvent(raw) {
  const time = raw.heure ? ' · ' + escapeHtml(raw.heure) : '';
  return {
    name: escapeHtml(raw.nom),
    iso: isoDay(raw.date),
    date: raw.date ? { fr: longDate(raw.date, 'fr') + time, en: longDate(raw.date, 'en') + time } : null,
    photo: url(raw.photo),
    ticketUrl: url(raw.lien_billetterie),
  };
}

function readPartners(list) {
  return (list || []).filter((p) => p && (p.logo || p.nom)).map((p) => ({
    name: escapeHtml(p.nom), logo: url(p.logo), link: url(p.lien), square: /carr/i.test(p.format || ''),
  }));
}

/** Remplit `site` à partir des fichiers du CMS. Renvoie aussi les blocs de l'accueil, dessinés par home.js. */
export function loadContent(raw) {
  for (const src in IMAGE_SIZES) {
    const [w, h] = IMAGE_SIZES[src];
    imageRatios[src] = +(h / w).toFixed(3);
  }
  const home = raw.accueil || {};
  site.items = [
    ...(raw.sports || []).map(readSport),
    ...(raw.projets || []).map(readProject),
  ].filter(Boolean);
  site.board = readBdsBoard(raw['mandat-bds'] || {});
  site.agenda = readAgenda(raw.agenda);
  // « Autre » rempli avec le nom plutôt que l'identifiant : on retrouve le sport ou le projet par son nom
  for (const e of site.agenda) {
    if (e.owner === 'bds' || e.owner === 'all' || site.items.some((x) => x.id === e.owner)) continue;
    const byName = site.items.find((x) => toIdentifier(unescapeHtml(x.name.fr)) === e.owner);
    if (byName) e.owner = byName.id;
  }
  site.nextEvent = readNextEvent(home.prochain_evenement || {});
  site.partners = readPartners(home.partenaires);
  return home;
}
