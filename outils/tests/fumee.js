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
  // et se rejoue au rechargement comme en revenant sur le site
  {
    const { ctx, page } = await openSite(browser, site, { vp: 'm', intro: true });
    const gone = () => page.waitForSelector('#intro', { state: 'detached', timeout: 6000 }).then(() => true, () => false);
    if (!await gone()) problems.push('animation d\'ouverture : le logo reste affiché par-dessus le site');
    const logo = await page.evaluate(() => getComputedStyle(document.getElementById('hlogo')).visibility);
    if (logo !== 'visible') problems.push('animation d\'ouverture : logo de l\'accueil resté caché');
    await page.reload();
    if (!await page.$('#intro')) problems.push('animation d\'ouverture : pas rejouée au rechargement de la page');
    await gone();
    const url = page.url();
    await page.goto('about:blank'); // l'utilisateur quitte le site puis reclique sur son lien
    await page.goto(url);
    if (!await page.$('#intro')) problems.push('animation d\'ouverture : pas rejouée en revenant sur le site');
    // Safari n'annonce pas toujours la fin d'une animation : l'ouverture ne doit pas en dépendre
    await page.addInitScript(() => Object.defineProperty(Animation.prototype, 'finished',
      { get: () => new Promise(() => {}) }));
    await page.reload();
    if (!await gone()) problems.push('animation d\'ouverture : barre bloquée si le navigateur n\'annonce pas sa fin');
    await ctx.close();
  }
  // ouverture d'une fiche depuis sa carte : même en-tête que la page, bulle sous l'onglet, logo arrivé à sa place
  {
    const { ctx, page } = await openSite(browser, site, { vp: 'm', hash: 'projets' });
    const bars = () => page.evaluate(() => ['header', '#detail'].map((root) => ['.top img', 'nav', 'nav [aria-current]',
      'nav .bub'].map((s) => { const r = document.querySelector(`${root} ${s}`)?.getBoundingClientRect();
      return r && [r.x, r.y, r.width].map(Math.round); })));
    const open = async (y) => {
      await page.evaluate((top) => { scrollTo(0, top); document.querySelector('#g-proj [data-act="show"]').click(); }, y);
      await page.waitForTimeout(1100);
    };
    await open(300);
    await page.goBack();
    await page.waitForTimeout(300);
    if (await page.evaluate(() => scrollY) !== 300) problems.push('fiche : au retour, la page n\'est plus à la même hauteur');
    await open(0);
    const [onPage, onSheet] = await bars();
    if (JSON.stringify(onPage) !== JSON.stringify(onSheet)) problems.push('fiche : logo ou barre du haut décalés');
    if (!onSheet[3] || Math.abs(onSheet[2][0] - onSheet[3][0]) > 1) problems.push('fiche : bulle à côté de son onglet');
    if (await page.$('.fly')) problems.push('fiche : logo volant resté à l\'écran');
    // le navigateur a son propre geste de retour : la fiche ne doit pas glisser en plus
    const touch = await ctx.newCDPSession(page);
    for (const [type, x] of [['touchStart', 5], ['touchMove', 40], ['touchMove', 120]]) {
      await touch.send('Input.dispatchTouchEvent', { type, touchPoints: [{ x, y: 400 }] });
    }
    await page.waitForTimeout(100);
    if (await page.evaluate(() => document.getElementById('detail').getBoundingClientRect().x)) {
      problems.push('fiche : glisse en même temps que le geste de retour du navigateur');
    }
    await ctx.close();
  }
  await browser.close();
  console.log(`pages vérifiées : ${pages}`);
  for (const p of problems) console.log(process.env.GITHUB_ACTIONS === 'true' ?
    `::error title=Affichage::${p}` : 'PROBLÈME : ' + p);
  console.log(problems.length ? 'PAGES CASSÉES' : 'PAGES OK');
  process.exit(problems.length ? 1 : 0);
})();
