// Test lancé par le robot à chaque modification :
// chaque onglet et chaque fiche sport ou projet s'affichent sans erreur,
// en français et en anglais, sur téléphone et sur ordinateur. Il ne dépend pas du contenu : il marche quels que soient
// les sports, projets ou textes saisis dans le CMS.
// node fumee.js <dossier-du-site>
'use strict';
const path = require('path');
const { launch, openSite } = require('./lib');

const site = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const TABS = ['accueil', 'co', 'indiv', 'projets', 'mandat', 'adhesion'];
const SUSPECT = /\bundefined\b|\bNaN\b|\[object |\bnull\b/;

(async () => {
  const browser = await launch();
  const problems = [];
  let pages = 0;
  for (const vp of ['m', 'd']) {
    for (const lang of ['fr', 'en']) {
      const where = `${vp === 'm' ? 'téléphone' : 'ordinateur'}, ${lang}`;
      const { ctx, page, errors } = await openSite(browser, site, { vp, lang });
      const check = async (label) => {
        pages++;
        const r = await page.evaluate(() => {
          const main = document.querySelector('main');
          const detail = document.getElementById('detail');
          const open = detail && !detail.hidden;
          const visible = [...main.querySelectorAll(':scope > section')].filter((s) => !s.hidden);
          return {
            loadError: !!document.querySelector('.load-error'),
            visible: visible.length,
            text: (open ? detail.innerText : visible.map((s) => s.innerText).join('\n')) || '',
            title: open ? ((detail.querySelector('h2') || {}).textContent || '').trim() : 'onglet',
          };
        });
        if (r.loadError) problems.push(`${where} · ${label} : message « contenu illisible » affiché`);
        if (!r.visible) problems.push(`${where} · ${label} : page vide`);
        if (!r.title) problems.push(`${where} · ${label} : fiche sans titre`);
        const suspect = r.text.split('\n').find((line) => SUSPECT.test(line));
        if (suspect) problems.push(`${where} · ${label} : texte suspect « ${suspect.trim().slice(0, 80)} »`);
      };
      for (const tab of TABS) {
        await page.evaluate((x) => __T.go(x), tab);
        await page.waitForTimeout(120);
        await check('onglet ' + tab);
      }
      const ids = await page.evaluate(() => __T.ids());
      if (!ids.length) problems.push(`${where} : aucun sport ni projet trouvé`);
      for (const id of ids) {
        await page.evaluate((x) => __T.show(x), id);
        await page.waitForTimeout(150);
        await check('fiche ' + id);
      }
      for (const e of errors) problems.push(`${where} : erreur JavaScript « ${e} »`);
      await ctx.close();
    }
  }
  // animation d'ouverture : elle se retire seule, rend le logo de l'accueil visible,
  // ne se rejoue pas au rechargement, mais se rejoue en revenant sur le site
  {
    const { ctx, page } = await openSite(browser, site, { vp: 'm', intro: true });
    const gone = await page.waitForSelector('#intro', { state: 'detached', timeout:
      4000 }).then(() => true, () => false);
    if (!gone) problems.push('animation d\'ouverture : le logo reste affiché par-dessus le site');
    const logo = await page.evaluate(() => getComputedStyle(document.getElementById('hlogo')).visibility);
    if (logo !== 'visible') problems.push('animation d\'ouverture : logo de l\'accueil resté caché');
    await page.reload();
    await page.waitForFunction(() => !document.documentElement.classList.contains('cload'));
    if (await page.$('#intro')) problems.push('animation d\'ouverture : rejouée au rechargement de la page');
    const url = page.url();
    await page.goto('about:blank'); // l'utilisateur quitte le site puis reclique sur son lien
    await page.goto(url);
    if (!await page.$('#intro')) problems.push('animation d\'ouverture : pas rejouée en revenant sur le site');
    await ctx.close();
  }
  await browser.close();
  console.log(`pages vérifiées : ${pages}`);
  for (const p of problems) console.log(process.env.GITHUB_ACTIONS === 'true' ?
    `::error title=Affichage::${p}` : 'PROBLÈME : ' + p);
  console.log(problems.length ? 'PAGES CASSÉES' : 'PAGES OK');
  process.exit(problems.length ? 1 : 0);
})();
