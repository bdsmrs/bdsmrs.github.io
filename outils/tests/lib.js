// Outils communs aux tests du site BDS.
// Le site est servi depuis un dossier local à l'adresse http://bds.test/ (aucun serveur à lancer).
// Fonctionne avec l'ancienne version (fonctions globales) et la nouvelle (window.BDS.test).
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ORIGIN = 'http://bds.test';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css':
  'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.jpg':
    'image/jpeg', '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain' };

const VIEWPORTS = {
  m: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 },
  t: { viewport: { width: 900, height: 1100 }, deviceScaleFactor: 1 },
  d: { viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 },
  l: { viewport: { width: 1050, height: 900 }, deviceScaleFactor: 1 },
  x: { viewport: { width: 1120, height: 900 }, deviceScaleFactor: 1 },
  w: { viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 },
};

// encoche d'iPhone 13 simulée (zone de sécurité en haut et en bas de l'écran)
const NOTCH = { top: 47, bottom: 34 };

// root = dossier du site hébergé (index.html, content/, img/…) ou fichier unique (aperçu)
// notch = simuler l'encoche d'un iPhone ; now = date du jour simulée (« 2099-01-05T12:00:00+01:00 ») ;
// intro = jouer l'animation d'ouverture
async function openSite(browser, root, { vp = 'm', scheme = 'light', lang = 'fr', hash = '', notch = false,
  now = '', intro = false } = {}) {
  const single = fs.statSync(root).isFile();
  const dir = single ? path.dirname(root) : root;
  const ctx = await browser.newContext({ ...VIEWPORTS[vp], colorScheme: scheme, locale: 'fr-FR',
    timezoneId: 'Europe/Paris' });
  await ctx.route('**/*', (route) => {
    const u = new URL(route.request().url());
    if (u.origin !== ORIGIN) return route.abort();
    let p = decodeURIComponent(u.pathname);
    if (p === '/' || p === '/index.html') p = single ? '/' + path.basename(root) : '/index.html';
    const f = path.join(dir, p);
    if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({ status:
      404, body: 'not found' });
    route.fulfill({ status: 200, path: f, headers: { 'content-type': MIME[path.extname(f).toLowerCase()] ||
      'application/octet-stream', 'cache-control': 'no-store' } });
  });
  await ctx.addInitScript((l) => { try { localStorage.setItem('bdslang', l); } catch (e) {} }, lang);
  if (!intro) await ctx.addInitScript(() => document.addEventListener('DOMContentLoaded',
    () => document.getElementById('intro')?.remove())); // sans animation d'ouverture
  if (now) await ctx.clock.setFixedTime(new Date(now));
  const page = await ctx.newPage();
  if (notch) await (await ctx.newCDPSession(page)).send('Emulation.setSafeAreaInsetsOverride', { insets: NOTCH });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' &&
    !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  await page.goto(ORIGIN + '/' + (hash ? '#' + hash : ''));
  await page.waitForFunction(() => !document.documentElement.classList.contains('cload') &&
    document.readyState === 'complete', null, { timeout: 15000 });
  // bandeau des partenaires : une fois les logos chargés, on force un nouveau calcul
  // (sinon le nombre de copies dépend de la vitesse de chargement)
  await page.evaluate(() => Promise.all([...document.querySelectorAll('.pti img')].map((i) => (i.complete ? 0 :
    new Promise((r) => { i.addEventListener('load', r); i.addEventListener('error', r); setTimeout(r, 3000); })))));
  const size = page.viewportSize();
  await page.setViewportSize({ width: size.width + 1, height: size.height });
  await page.waitForTimeout(400);
  await page.setViewportSize(size);
  await page.waitForTimeout(500);
  await installAdapter(page);
  return { ctx, page, errors };
}

// même interface de test pour l'ancienne et la nouvelle version
async function installAdapter(page) {
  await page.evaluate(() => {
    if (window.BDS && window.BDS.test) { window.__T = window.BDS.test; return; }
    /* ancienne version : fonctions et variables globales */
    window.__T = {
      go: (x) => go(x), show: (x) => show(x), setLang: (l) => setLang(l),
      ids: () => P.map((p) => p.id),
      state: () => ({ tab: curTab, detail: curDetail, mode: SPM, filter: AGF, lang: LANG }),
    };
  });
}

// fige les animations : celles qui finissent sont terminées,
// les infinies (défilement des partenaires) sont arrêtées au début
async function settle(page) {
  await page.evaluate(async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    document.querySelectorAll('img').forEach((i) => { i.loading = 'eager'; });
    for (let k = 0; k < 2; k++) {
      await Promise.all([...document.images].map((i) => (i.complete ? Promise.resolve() :
        new Promise((r) => { i.onload = i.onerror = r; setTimeout(r, 3000); }))));
      await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
      await wait(150);
    }
    await wait(650); // minuteries du site (mesures, mises en page différées…)
    for (let k = 0; k < 10; k++) {
      let running = 0;
      for (const a of document.getAnimations()) {
        const t = a.effect && a.effect.getComputedTiming ? a.effect.getComputedTiming() : null;
        try {
          if (t && t.iterations === Infinity) { if (a.playState !== 'paused' ||
            a.currentTime !== 0) { a.pause(); a.currentTime = 0; } }
          else if (a.playState !== 'finished') { a.finish(); running++; }
        } catch (e) { try { a.cancel(); } catch (e2) {} }
      }
      await frames();
      await wait(40);
      if (!running) break;
    }
  });
}

// termine les transitions en cours (après un défilement par exemple)
async function finishTransitions(page) {
  await page.evaluate(async () => {
    for (let k = 0; k < 5; k++) {
      let running = 0;
      for (const a of document.getAnimations()) {
        const t = a.effect && a.effect.getComputedTiming ? a.effect.getComputedTiming() : null;
        if (t && t.iterations === Infinity) { if (a.playState !== 'paused' ||
          a.currentTime !== 0) { a.pause(); a.currentTime = 0; } continue; }
        if (a.playState !== 'finished') { try { a.finish(); running++; } catch (e) {} }
      }
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      if (!running) break;
    }
  });
}

// styles calculés de chaque élément (et ::before/::after) → [chemin, empreinte]
async function styleHashes(page, detailPaths) {
  return page.evaluate((want) => {
    const fnv = (s) => {
      let h = 2166136261;
      for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
      return (h >>> 0).toString(36);
    };
    const pathOf = (el) => {
      const a = [];
      for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
        let i = 0;
        for (let s = e.previousElementSibling; s; s = s.previousElementSibling) if (s.tagName === e.tagName) i++;
        a.push(e.tagName.toLowerCase() + (i ? ':' + i : ''));
      }
      return a.reverse().join('/');
    };
    const ser = (cs) => [...cs].map((p) => p + ':' + cs.getPropertyValue(p)).sort().join(';');
    const out = [], det = {};
    const els = [document.documentElement, ...document.querySelectorAll('body, body *')];
    for (const el of els) {
      if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE' || el.closest('svg') && el.tagName !== 'svg') continue;
      const p = pathOf(el);
      for (const pseudo of ['', '::before', '::after']) {
        const cs = getComputedStyle(el, pseudo || null);
        if (pseudo && (cs.content === 'none' || cs.content === 'normal')) continue;
        const s = ser(cs);
        const h = fnv(s);
        out.push([p + pseudo, h]);
        if (want) { if (want.includes(p + pseudo)) det[p + pseudo] = s; } else det[h] = s;
      }
    }
    return want ? det : { list: out, dict: det };
  }, detailPaths || null);
}

// DOM sérialisé et normalisé (attributs triés) → pour vérifier que le code produit exactement le même HTML
async function domDump(page) {
  return page.evaluate(() => {
    const ser = (n, d) => {
      if (n.nodeType === 3) { const t = n.nodeValue.replace(/\s+/g, ' ').trim(); return t ?
        '  '.repeat(d) + JSON.stringify(t) + '\n' : ''; }
      if (n.nodeType !== 1) return '';
      if (n.tagName === 'SCRIPT' || n.tagName === 'STYLE') return '';
      const at = [...n.attributes].map((a) => a.name + '=' + JSON.stringify(a.name === 'class' ?
        a.value.trim().split(/\s+/).sort().join(' ') : a.value)).sort().join(' ');
      let s = '  '.repeat(d) + '<' + n.tagName.toLowerCase() + (at ? ' ' + at : '') + '>\n';
      for (const c of n.childNodes) s += ser(c, d + 1);
      return s;
    };
    return ser(document.body, 0);
  });
}

async function report(page) {
  return page.evaluate(() => {
    const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 &&
      getComputedStyle(e).visibility !== 'hidden'; };
    return {
      text: document.body.innerText.replace(/[ \t]+/g, ' '),
      imgs: [...document.images].filter(vis).map((i) => i.getAttribute('src') + '|' + i.alt),
      links: [...document.querySelectorAll('a[href]')].filter(vis).map((a) => a.getAttribute('href')),
      title: document.title, hash: location.hash, lang: document.documentElement.lang, scrollH:
        document.documentElement.scrollHeight,
      layout: [scrollY, Math.round(document.querySelector('main').getBoundingClientRect().top * 100) / 100,
        Math.round(document.getElementById('nav').getBoundingClientRect().left * 100) / 100, innerWidth,
        document.documentElement.clientWidth],
    };
  });
}

// barres de défilement masquées (comme sur iPhone) : sinon la capture pleine page change la largeur utile
async function launch() { return chromium.launch({ args: ['--hide-scrollbars'] }); }

module.exports = { ORIGIN, VIEWPORTS, openSite, installAdapter, settle, finishTransitions, styleHashes,
  domDump, report, launch };
