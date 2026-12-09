/* État de la page, partagé par tous les modules. Un seul endroit où il change. */

export const state = {
  /** onglet affiché : accueil, sports, projets, mandat (« L'asso ») ou adhesion (« Licence ») */
  tab: 'accueil',
  /** identifiant de la fiche sport/projet ouverte, ou null */
  detailId: null,
  /** dans l'onglet Sports : « co » (collectifs) ou « indiv » (individuels) */
  sportsMode: 'co',
  /** filtre de l'agenda : « tous » ou l'identifiant d'un projet / sport */
  agendaFilter: 'tous',
};

/** Le contenu du site, une fois lu (voir content.js). */
export const site = {
  items: [],      // sports et projets, dans l'ordre du CMS
  board: null,    // mandat du BDS
  agenda: [],     // événements datés
  partners: [],
  nextEvent: { name: '', iso: '', date: null, photo: '', ticketUrl: '' },
};

export const findItem = (id) => site.items.find((item) => item.id === id);
