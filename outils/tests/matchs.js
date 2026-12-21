// Test des matchs sur les pages sports : rangement dans la carte de l'équipe citée dans le nom du match,
// adversaire affiché « vs … », bloc « Prochains matchs » pour les matchs sans équipe, lien vers l'agenda filtré.
// node matchs.js <dossier-du-site>
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { launch, openSite } = require('./lib');

const site = path.resolve(process.argv[2]);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bds-matchs-'));
fs.cpSync(site, tmp, { recursive: true, filter: (src) => src !== path.join(site, 'img') &&
  !src.startsWith(path.join(site, 'img') + path.sep) && !src.includes(`${path.sep}.git`) &&
  !src.includes(`${path.sep}node_modules`) });
fs.symlinkSync(path.join(site, 'img'), path.join(tmp, 'img'), 'dir');
const file = path.join(tmp, 'content', 'agenda.json');
// les vrais matchs des sports sont retirés : le test ne compte que ses propres matchs (2099), quoi qu'ajoute le CMS
const sportIds = new Set(JSON.parse(fs.readFileSync(path.join(tmp, 'content', 'sports.json'),
  'utf8')).map((x) => x.id));
const agenda = JSON.parse(fs.readFileSync(file, 'utf8')).filter((e) => !sportIds.has(e.projet));
const m = (nom, date, projet, extra = {}) => ({ nom, date, date_fin: '', heure: '20h', lieu: 'Gymnase test', projet,
  lien_billetterie: '', ...extra });
agenda.push(
  m('XV du Poulpe vs Luminy', '2099-01-10', 'rugby'), // équipe « Le XV du Poulpe » écrite sans « Le »
  m('Centrale - Le VII des Méduses', '2099-01-11', 'rugby', { lien_billetterie: 'https://example.com/billet' }),
  m('Tournoi de rentrée', '2099-01-12', 'rugby'), // aucune équipe : bloc « Prochains matchs »
  m("Hand'Yves contre Aix", '2099-01-13', 'hand'),
  m('KFC vs KFF', '2099-01-14', 'foot'), // les deux équipes : dans les deux cartes, chacune avec son adversaire
  m("Kalamar'seillaises vs Aix", '2099-01-15', 'volley'), // équipe « Les Kalamar'seillaises » écrite sans « Les »
  m('Gala de boxe', '2099-01-16', 'fighters'), // sport sans équipes : bloc « Prochains matchs »
  ...[1, 2, 3, 4].map((k) => m('Basketards vs Équipe ' + k, `2099-01-2${k}`, 'basket')), // 4 matchs : 3 affichés + lien
  // même jour : rangés par heure (21h après 9h), quel que soit l'ordre de saisie
  m('Soirée test', '2099-02-01', 'bds', { heure: '21h' }),
  m('Matinée test', '2099-02-01', 'bds', { heure: '9h' }),
);
fs.writeFileSync(file, JSON.stringify(agenda));

(async () => {
  const browser = await launch();
  const r = {};
  const { page, errors } = await openSite(browser, tmp, { vp: 'm', lang: 'fr' });
  const read = () => page.evaluate(() => ({
    cartes: [...document.querySelectorAll('#detail .grid .card')].map((c) => [c.querySelector('h3').textContent,
      [...c.querySelectorAll('.mto')].map((x) => x.textContent), !!c.querySelector('.mtall'),
      [...c.querySelectorAll('.mtk')].length]),
    autres: [...document.querySelectorAll('#detail .mtc .mto')].map((x) => x.textContent),
    ancien: document.querySelectorAll('#detail .tixi').length,
  }));
  for (const id of ['rugby', 'hand', 'foot', 'volley', 'fighters',
    'basket']) { await page.evaluate((x) => __T.show(x), id); await page.waitForTimeout(300); r[id] = await read(); }
  await page.click('#detail .mtall');
  await page.waitForTimeout(800);
  r.agendaFiltre = await page.evaluate(() => [__T.state().tab,
    (document.querySelector('#agenda .agf button.on') || {}).textContent]);
  await page.evaluate(() => document.querySelector('#accueil .aglnk').click());
  await page.waitForTimeout(800);
  r.agendaTout = await page.evaluate(() => (document.querySelector('#agenda .agf button.on') || {}).textContent);
  r.memeJour = await page.evaluate(() => [...document.querySelectorAll('#agenda h5')].map((h) => h.textContent)
    .filter((n) => /test$/.test(n)));
  await page.evaluate(() => __T.setLang('en'));
  await page.evaluate(() => __T.show('basket'));
  await page.waitForTimeout(300);
  r.anglais = await page.evaluate(() => [document.querySelector('#detail .mth').textContent,
    document.querySelector('#detail .mtd').textContent, document.querySelector('#detail .mtall').textContent]);
  const card = (id, i) => r[id].cartes[i];
  const ok = card('rugby', 0)[1].join() === 'vs Luminy' && card('rugby', 1)[1].join() === 'vs Centrale' &&
    card('rugby', 1)[3] === 1
    && r.rugby.autres.join() === 'Tournoi de rentrée' && r.hand.cartes[0][1].join() === 'vs Aix'
    && card('foot', 0)[1].join() === 'vs KFF' && card('foot', 1)[1].join() === 'vs KFC'
    && card('basket', 0)[1].length === 3 && card('basket', 0)[2] && !card('basket', 1)[2]
    && r.volley.cartes[1][1].join() === 'vs Aix' && !r.volley.cartes[0][1].length &&
      r.fighters.autres.join() === 'Gala de boxe' && !r.rugby.ancien && r.agendaFiltre[0] === 'mandat' &&
      r.agendaFiltre[1] === 'Basketball' && r.agendaTout === 'Tout'
    && r.memeJour.join() === 'Matinée test,Soirée test'
    && r.anglais[0] === 'Upcoming matches' && /^Wed 21 Jan · 20h$/.test(r.anglais[1]) &&
      /calendar/.test(r.anglais[2]) && !errors.length;
  if (!ok) console.log(JSON.stringify(r, null, 1), errors.length ? errors : ''); // détail seulement en cas de problème
  console.log(ok ? 'MATCHS OK' : 'PROBLÈME MATCHS');
  await browser.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  process.exit(ok ? 0 : 1);
})();
