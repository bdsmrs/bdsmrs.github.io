/* Prise de licence : formulaire (en 3 étapes sur téléphone), règles des champs,
   puis récapitulatif à envoyer soi-même par e-mail (rien n'est enregistré sur le site). */
import { t, addTranslationHtml } from './i18n.js?v=3fc5f1433b';
import { $, escapeHtml, unescapeHtml, safeUrl, isMobileLayout } from './util.js?v=3fc5f1433b';
import { site } from './state.js?v=3fc5f1433b';

const DEFAULT_SEASON = '2026-2027'; // si le CMS ne précise pas la saison (Accueil > Licence > Saison)
const DEFAULT_EMAIL = 'bdsmarseille@kedgebs.com';
const OTHER = '__autre'; // option « Autre… » des listes de sports
const BOXING = 'Boxe';   // la boxe demande un certificat médical
const STUDENT = 'Étudiant';

let form = null;
let email = DEFAULT_EMAIL;
let season = DEFAULT_SEASON;

/** Tarifs et lien Lydia, depuis le CMS. */
export function renderPrices(licence, contact) {
  const semester = escapeHtml(licence.prix_semestre);
  const year = escapeHtml(licence.prix_annee);
  const prices = $('lprix');
  if (prices) prices.innerHTML = `<div><b>${semester} €</b>le semestre</div><div><b>${year} €</b>l'année</div>`;
  const choices = document.querySelectorAll('input[name=formule]');
  if (choices[0]) {
    choices[0].value = `Semestre (${unescapeHtml(semester)} €)`;
    choices[0].nextElementSibling.innerHTML = `Semestre · ${semester} €`;
    addTranslationHtml(`Semestre · ${semester} €`, `Semester · €${semester}`);
  }
  if (choices[1]) {
    choices[1].value = `Année (${unescapeHtml(year)} €)`;
    choices[1].nextElementSibling.innerHTML = `Année · ${year} €`;
    addTranslationHtml(`Année · ${year} €`, `Year · €${year}`);
  }
  if ($('lydia')) $('lydia').href = safeUrl(licence.lien_lydia) || '#';
  if (contact && contact.email) email = String(contact.email).trim();
  if (licence.saison) season = String(licence.saison).trim();
}

/** Valeur d'une liste de sports (« Autre… » → ce que la personne a écrit). */
function sportValue(name) {
  const v = form[name].value;
  return v === OTHER ? form[name + '_autre'].value.trim() || t('Autre') : v;
}

/** Remplit les deux listes de sports avec les sports du CMS (+ « Autre… »). */
export function fillSportLists() {
  if (!form) return;
  for (const name of ['sport', 'sport2']) {
    const select = form[name];
    if (!select) continue;
    const current = select.value;
    const sports = site.items.filter((x) => x.category === 'indiv' || x.category === 'co').map((x) => x.name.fr);
    select.innerHTML = `<option value="">${t('Sélectionner…')}</option>` + sports.map((s) => `<option ` +
      `value="${s}">${t(s)}</option>`).join('') + `<option value="${OTHER}">${t('Autre…')}</option>`;
    if ([...select.options].some((o) => o.value === current)) select.value = current;
  }
}

/** Affiche / rend obligatoires les champs selon les réponses (statut, boxe, « Autre… »). */
export function updateFormRules() {
  if (!form) return;
  ['sport', 'sport2'].forEach((name, i) => {
    const other = form[name].value === OTHER;
    $(i ? 'wS2o' : 'wS1o').hidden = !other;
    form[name + '_autre'].required = other;
  });
  const student = form.statut.value === STUDENT;
  const boxing = form.sport.value === BOXING || form.sport2.value === BOXING;
  const sameSport = form.sport2.value && form.sport2.value !== OTHER && form.sport2.value === form.sport.value;
  form.sport2.setCustomValidity(sameSport ? unescapeHtml(t('Choisis un sport différent du sport principal')) : '');
  form.scol.required = student;
  $('wScol').hidden = !student;
  form.medical.required = boxing;
  $('wMed').hidden = !boxing;
  form.medok.required = boxing;
  $('wMedOk').hidden = !boxing;
}

function submit(e) {
  e.preventDefault();
  if (!form.reportValidity()) return;
  const v = (name) => form[name].value.trim();
  const files = [];
  if (form.statut.value === STUDENT &&
    form.scol.files[0]) files.push('Certificat de scolarité : ' + form.scol.files[0].name);
  if ((form.sport.value === BOXING || form.sport2.value === BOXING) &&
    form.medical.files[0]) files.push('Certificat médical : ' + form.medical.files[0].name);
  const body = [
    `Demande de licence BDS ${season}`,
    '',
    'Formule : ' + form.formule.value,
    'Sport principal : ' + sportValue('sport'),
    'Sport secondaire : ' + (form.sport2.value ? sportValue('sport2') : 'aucun'),
    '',
    'Civilité : ' + form.civilite.value,
    'Nom : ' + v('nom'),
    'Prénom : ' + v('prenom'),
    'Date de naissance : ' + v('naissance'),
    'Nationalité : ' + v('nationalite'),
    'E-mail : ' + v('email'),
    'Téléphone : ' + v('tel'),
    'Handicap : ' + (form.handicap.value || 'Non renseigné'),
    'Code postal : ' + v('cp'),
    'Commune : ' + v('commune'),
    'Pays : ' + v('pays'),
    'Statut : ' + form.statut.value,
    '',
    'Pièces jointes : ' + (files.length ? files.map((x) => x.split(' : ')[0]).join(', ') : 'aucune'),
  ].join('\n');
  $('recap').textContent = body;
  $('mailto').href = `mailto:${email}?subject=` + encodeURIComponent(`Licence BDS ${season} ` +
    `- ${v('prenom')} ${v('nom')}`) + '&body=' + encodeURIComponent(body);
  $('files').innerHTML = '';
  (files.length ? files : ['Aucune pièce jointe nécessaire']).forEach((line) => {
    const li = document.createElement('li');
    li.textContent = line.split(' : ').map((x, i) => (i === 0 ? unescapeHtml(t(x)) : x)).join(' : ');
    $('files').appendChild(li);
  });
  form.hidden = true;
  $('done').hidden = false;
  window.scrollTo(0, 0);
}

/* ---- étapes (téléphone) : 1 Toi, 2 Ton sport, 3 Validation ---- */
let step = 1;

function stepIsValid(n) {
  for (const field of form.querySelectorAll(`[data-st="${n}"] input,[data-st="${n}"] select`)) {
    if (field.closest('[hidden]')) continue;
    if (!field.checkValidity()) {
      field.reportValidity();
      return false;
    }
  }
  return true;
}

function renderSummary() {
  const v = (name) => (form[name] && form[name].value) || '—';
  const rows = [
    [t('Formule'), form.formule.value],
    [t('Nom'), v('prenom') + ' ' + v('nom')],
    ['E-mail', v('email')],
    [t('Sport principal'), form.sport.value ? t(sportValue('sport')) : '—'],
    [t('Sport secondaire'), form.sport2.value ? t(sportValue('sport2')) : t('Aucun')],
  ];
  $('mini').innerHTML = '<dl>' + rows.map((r) => `<dt>${r[0]}</dt><dd></dd>`).join('') + '</dl>';
  const values = $('mini').querySelectorAll('dd');
  rows.forEach((r, i) => { values[i].textContent = unescapeHtml(r[1]); });
}

function goToStep(n, scroll = true) {
  step = n;
  form.dataset.step = n;
  form.querySelectorAll('.sti').forEach((el) => {
    const k = +el.dataset.s;
    el.classList.toggle('on', k === n);
    el.classList.toggle('done', k < n);
  });
  $('stPrev').style.visibility = n > 1 ? 'visible' : 'hidden';
  $('stNext').hidden = n === 3;
  if (n === 3) renderSummary();
  if (scroll && isMobileLayout()) {
    const y = $('adhesion').getBoundingClientRect().top + scrollY - 90;
    scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
  }
}

export function initLicenceForm() {
  form = $('f');
  fillSportLists();
  updateFormRules();
  form.addEventListener('change', updateFormRules);
  form.addEventListener('submit', submit);
  $('edit').onclick = () => {
    form.hidden = false;
    $('done').hidden = true;
    window.scrollTo(0, 0);
  };
  $('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText($('recap').textContent);
      $('copy').textContent = unescapeHtml(t('Copié'));
    } catch (e) {
      $('copy').textContent = unescapeHtml(t('Copie impossible : sélectionne le texte ci-dessous'));
    }
  };
}

export function initFormSteps() {
  $('stNext').onclick = () => { if (stepIsValid(step)) goToStep(step + 1); };
  $('stPrev').onclick = () => goToStep(Math.max(1, step - 1));
  $('edit').addEventListener('click', () => goToStep(1));
  goToStep(1);
}
