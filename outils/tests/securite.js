// Test de sécurité : du contenu piégé dans le CMS (balises, scripts, liens javascript:) ne doit jamais s'exécuter
// ni casser la page. node securite.js <dossier-du-site>
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { launch, openSite } = require('./lib');

const site = path.resolve(process.argv[2]);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bds-securite-'));
fs.cpSync(site, tmp, { recursive: true, filter: (src) => src !== path.join(site, 'img') && !src.startsWith(path.join(site, 'img') + path.sep) && !src.includes(`${path.sep}.git`) && !src.includes(`${path.sep}node_modules`) });
fs.symlinkSync(path.join(site, 'img'), path.join(tmp, 'img'), 'dir');
const load = (n) => JSON.parse(fs.readFileSync(path.join(tmp, 'content', n + '.json'), 'utf8'));
const save = (n, d) => fs.writeFileSync(path.join(tmp, 'content', n + '.json'), JSON.stringify(d));
const TRAP = '<img src=x onerror="window.PWN=1"><script>window.PWN=2</script>" & \'';

const s = load('sports');
s[0].nom = 'Boxe ' + TRAP; s[0].entrainements[0].lieu = 'Salle ' + TRAP; s[0].instagram = '"><script>window.PWN=3</script>';
save('sports', s);
const p = load('projets');
p[0].evenements[0].type = TRAP; p[0].mot.paragraphes[0].texte = 'Texte ' + TRAP; p[0].sous_titre = TRAP;
save('projets', p);
const a = load('agenda');
a.push({ nom: TRAP, date: '2099-12-20', projet: 'xp', lien_billetterie: 'javascript:window.PWN=4', heure: TRAP, lieu: TRAP, date_fin: '' });
save('agenda', a);
const h = load('accueil');
h.chiffres[0].texte = TRAP; h.partenaires[0].nom = TRAP; h.partenaires[0].lien = 'javascript:window.PWN=5'; h.krt.lien_app_store = 'javascript:window.PWN=6';
h.contact.facebook = 'javascript:window.PWN=7';
save('accueil', h);
const m = load('mandat-bds');
m.poles[0].membres[0].description = TRAP;
save('mandat-bds', m);

(async () => {
  const browser = await launch();
  const { page, errors } = await openSite(browser, tmp, { vp: 'd' });
  const result = {};
  await page.evaluate(() => { __T.show('fighters'); });
  await page.waitForTimeout(300);
  result.detail = await page.evaluate(() => document.querySelector('#detail h2').textContent);
  await page.evaluate(() => { __T.show('xp'); });
  await page.waitForTimeout(300);
  await page.evaluate(() => __T.go('mandat'));
  await page.waitForTimeout(300);
  for (const sel of ['#agenda .agtk', '.pti', '#krtios', '.grid.contact a']) {
    const hrefs = await page.evaluate((x) => [...document.querySelectorAll(x)].map((e) => e.getAttribute('href') || ''), sel);
    if (hrefs.some((u) => /^javascript:/i.test(u))) result['lien dangereux ' + sel] = hrefs.filter((u) => /^javascript:/i.test(u));
  }
  result.pwn = await page.evaluate(() => window.PWN || null);
  result.injected = await page.evaluate(() => document.querySelectorAll('main img[src="x"], main script, #detail script').length);
  console.log(JSON.stringify(result, null, 1));
  console.log('erreurs JavaScript :', errors.length ? errors : 'aucune');
  const ok = !result.pwn && !result.injected && !Object.keys(result).some((k) => k.startsWith('lien dangereux')) && !errors.length;
  console.log(ok ? 'SÉCURITÉ OK' : 'PROBLÈME DE SÉCURITÉ');
  await browser.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  process.exit(ok ? 0 : 1);
})();
