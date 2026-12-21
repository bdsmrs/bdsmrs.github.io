// Test des réglages du CMS : sport ajouté sans identifiant, agenda « Autre », saison, couleur courte,
// grand encadré de l'accueil (l'événement choisi, puis le prochain de l'agenda une fois sa date passée),
// anciens mandats (un volet fermé par mandat, dans L'asso et sur la page d'un projet).
// node cms.js <dossier-du-site>
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { launch, openSite } = require('./lib');

const site = path.resolve(process.argv[2]);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bds-cms-'));
fs.cpSync(site, tmp, { recursive: true, filter: (src) => src !== path.join(site, 'img') &&
  !src.startsWith(path.join(site, 'img') + path.sep) && !src.includes(`${path.sep}.git`) &&
  !src.includes(`${path.sep}node_modules`) });
fs.symlinkSync(path.join(site, 'img'), path.join(tmp, 'img'), 'dir');
const file = (n) => path.join(tmp, 'content', n + '.json');
const edit = (n, f) => { const d = JSON.parse(fs.readFileSync(file(n),
  'utf8')); f(d); fs.writeFileSync(file(n), JSON.stringify(d)); };

edit('sports', (s) => s.push({ id: '', nom: 'Natation', categorie: 'Sport individuel', couleurs: { fond: '#123',
  accent: '#fc0' }, entrainements: [{ jour: 'Mardi', debut: '12h', fin: '13h', lieu:
  'Piscine Vallier' }], photos: [] }));
edit('agenda', (a) => {
  a.push({ nom: 'Gala de natation', date: '2099-03-01', projet: 'bds', projet_autre: 'Natation', heure: '', lieu: '',
    date_fin: '', lien_billetterie: '' });
  a.push({ nom: 'Match test', date: '2099-03-02', projet: 'foot', heure: '', lieu: '', date_fin:
    '', lien_billetterie: '' });
});
edit('accueil', (h) => {
  h.licence.saison = '2030-2031';
  h.prochain_evenement = { nom: 'Événement choisi', date: '2099-01-01', heure: '', photo: '', lien_billetterie: '' };
  h.mentions_legales = { denomination: 'Association Test du Sport', rna: 'W133000000', siret: '', adresse:
    '1 rue du Test, 13000 Marseille', telephone: '04 00 00 00 00', responsables: 'Alice et Bob', qualite:
    'coprésidents', conservation: "jusqu'au 31 août 2099" };
});
edit('agenda', (a) => {
  a.push({ nom: 'Match auto vs Test', date: '2099-01-10', projet: 'foot', heure: '', lieu: '', date_fin:
    '', lien_billetterie: '' });
  a.push({ nom: 'Regalathon', date: '2099-01-12', projet: 'swd', heure: '', lieu: '', date_fin: '2099-01-13',
    lien_billetterie: 'https://example.com/regal' });
});

edit('mandat-bds', (m) => {
  m.anciens_mandats = [{ titre: 'Mandat 2025', membres: [{ nom: 'Ancien Président', role:
    'Président · Sports individuels', role_en: 'President', photo: '' }, { nom: 'Ancienne Trésorière', role:
    'Respo Trésorerie', role_en: 'Treasurer', photo: '' }] }];
});
// photo attendue dans l'encadré du Regalathon : celle de l'événement Regalathon de la page SWD,
// telle qu'elle est dans le CMS
let regalPhoto = '';
edit('projets', (list) => {
  const swd = list.find((x) => x.id === 'swd');
  regalPhoto = ((swd.evenements || []).find((e) => /regalathon/i.test((e && e.titre) || '')) || {}).photo || '';
  swd.anciens_mandats = [{ titre: 'Mandat 2024-2025', affichage: 'Une carte par personne', poles: [{ nom: 'Bureau',
    nom_en: 'Board', photo: '', membres: [{ nom: 'Ancien Chef', role: 'Chef de projet', photo: '' }] }] }];
});

/** Grand encadré de l'accueil à une date donnée : nom, photo, lien. */
async function headline(browser, now) {
  const { page, ctx, errors } = await openSite(browser, tmp, { vp: 'd', now });
  const h = await page.evaluate(() => {
    const nev = document.getElementById('nev');
    const img = nev.querySelector('.neph img:not(.nebg)');
    const go = nev.querySelector('a.nego');
    return { nom: nev.querySelector('.net').textContent, photo: img ? img.getAttribute('src') : '',
      lien: go ? go.href : '' };
  });
  await ctx.close();
  return { ...h, errors };
}

(async () => {
  const browser = await launch();
  const { page, errors } = await openSite(browser, tmp, { vp: 'd', hash: 'natation' });
  const r = {};
  r.ficheNatation = await page.evaluate(() => (document.querySelector('#detail h2') || {}).textContent);
  r.couleurNatation = await page.evaluate(() => document.body.style.getPropertyValue('--bg'));
  r.matchNatation = await page.evaluate(() => [...document.querySelectorAll('#detail .mto')].map((b) => b.textContent));
  await page.evaluate(() => __T.show('foot'));
  r.matchFoot = await page.evaluate(() => [...document.querySelectorAll('#detail .mto')].map((b) => b.textContent));
  await page.evaluate(() => __T.go('adhesion'));
  r.listeSports = await page.evaluate(() =>
    [...document.querySelectorAll('select[name=sport] option')].map((o) => o.value).includes('Natation'));
  // anciens mandats : fermés au départ, ouverts d'un clic
  const past = async (sel) => {
    const fold = page.locator(sel + ' .mpast .pole').first();
    const closed = await fold.locator('.pfold').evaluate((n) => n.getBoundingClientRect().height);
    await fold.locator('.ph4b').click(); await page.waitForTimeout(700);
    const open = await fold.locator('.pfold').evaluate((n) => n.getBoundingClientRect().height);
    return { titre: await fold.locator('.pt').textContent(), cartes: await fold.locator('.card').count(), ferme:
      closed === 0, ouvert: open > 50 };
  };
  await page.evaluate(() => __T.go('mandat'));
  r.ancienBds = await past('#g-past');
  await page.evaluate(() => __T.show('swd'));
  r.ancienSwd = await past('#detail');
  // mentions légales : chaque champ du CMS apparaît, aucun crochet ni valeur vide
  r.mentions = await page.evaluate(() => {
    const t = document.getElementById('legal').textContent;
    const expected = ['Association Test du Sport', 'W133000000', '04 00 00 00 00', 'Alice et Bob', 'coprésidents',
      "jusqu'au 31 août 2099", '1 rue du Test'];
    return expected.every((x) => t.includes(x)) && !/\[|undefined|null/.test(t);
  });
  r.encadreAvant = await headline(browser, '2098-12-30T12:00:00+01:00');
  r.encadreApres = await headline(browser, '2099-01-05T12:00:00+01:00');
  console.log(JSON.stringify(r, null, 1), errors.length ? errors : '');
  const ok = r.ficheNatation === 'Natation' && r.couleurNatation === '#112233' &&
    r.matchNatation.includes('Gala de natation') && r.matchFoot.includes('Match test') &&
    r.listeSports && !errors.length
    && r.mentions
    && r.ancienBds.titre === 'Mandat 2025' && r.ancienBds.cartes === 2 && r.ancienBds.ferme && r.ancienBds.ouvert
    && r.ancienSwd.titre === 'Mandat 2024-2025' && r.ancienSwd.cartes === 1 && r.ancienSwd.ferme && r.ancienSwd.ouvert
    && r.encadreAvant.nom === 'Événement choisi' && !r.encadreAvant.errors.length
    && r.encadreApres.nom === 'Regalathon' && regalPhoto !== '' && r.encadreApres.photo === regalPhoto &&
      r.encadreApres.lien === 'https://example.com/regal' && !r.encadreApres.errors.length;
  console.log(ok ? 'CMS OK' : 'PROBLÈME CMS');
  await browser.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  process.exit(ok ? 0 : 1);
})();
