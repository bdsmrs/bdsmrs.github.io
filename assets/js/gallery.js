/* Galeries photos : colonnes équilibrées (sans recadrer les photos), repli « Voir toutes les photos »,
   et visionneuse plein écran pour les petites photos du mandat (présentation « Pôles compacts »). */
import { t } from './i18n.js?v=07ca117ad5';
import { ICONS, isWideScreen } from './util.js?v=07ca117ad5';
import { imageRatios } from './content.js?v=07ca117ad5';

const DEFAULT_RATIO = 0.67;
const FOLDED_AFTER = 6; // au-delà de 6 photos, la galerie est repliée

/** HTML des photos d'une galerie (la dernière photo s'élargit pour finir proprement la grille). */
export function galleryHtml(photos) {
  const n = photos.length;
  const lastExtra = n >= 6 && n % 3 === 2 ? 'wl' : n >= 7 && n % 3 === 1 ? 'wl3' : '';
  return photos
    .map((p, i) => {
      const cls = [i === n - 1 ? lastExtra : '', p.fit].filter(Boolean).join(' ');
      return `<img loading="lazy" decoding="async"${cls ? ` class="${cls}"` :
        ''} src="${p.src}" alt="${p.caption}" title="${p.caption}">`;
    })
    .join('');
}

/** Répartit les photos en colonnes de hauteurs proches (2 colonnes sur téléphone, 3 sur ordinateur). */
export function layoutGalleries(root) {
  (root || document).querySelectorAll('.gal.msn').forEach((gallery) => {
    const imgs = [...gallery.querySelectorAll('img')]
      .map((img, i) => {
        if (img.dataset.i === undefined) img.dataset.i = i;
        return img;
      })
      .sort((a, b) => a.dataset.i - b.dataset.i);
    if (!imgs.length) return;
    const columns = isWideScreen() ? 3 : 2;
    if (gallery.dataset.k === String(columns) && gallery.querySelector('.gc')) return;
    gallery.dataset.k = columns;
    const ratios = imgs.map((img) => imageRatios[img.getAttribute('src')] || DEFAULT_RATIO);
    const assignment = balanceColumns(ratios, columns);
    const cols = Array.from({ length: columns }, () => {
      const col = document.createElement('div');
      col.className = 'gc';
      return col;
    });
    imgs.forEach((img, i) => {
      img.dataset.r = ratios[i];
      cols[assignment[i]].appendChild(img);
      measureWhenLoaded(img, gallery);
    });
    gallery.innerHTML = '';
    cols.forEach((col) => gallery.appendChild(col));
    foldGallery(gallery);
  });
}

/* Recherche locale (déterministe) de la répartition qui minimise l'écart
   entre la plus haute et la plus basse colonne. */
function balanceColumns(ratios, columns) {
  const n = ratios.length;
  let seed = 7;
  const random = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
  const spread = (assign) => {
    const heights = Array(columns).fill(0);
    assign.forEach((col, i) => (heights[col] += ratios[i] + 0.02));
    return Math.max(...heights) - Math.min(...heights);
  };
  let best = null;
  let bestScore = 1e9;
  for (let attempt = 0; attempt < 60; attempt++) {
    const assign = ratios.map(() => Math.floor(random() * columns));
    let score = spread(assign);
    let improved = true;
    while (improved) {
      improved = false;
      for (let i = 0; i < n; i++) {
        for (let c = 0; c < columns; c++) {
          if (c === assign[i]) continue;
          const old = assign[i];
          assign[i] = c;
          const s = spread(assign);
          if (s < score - 1e-9) { score = s; improved = true; } else assign[i] = old;
        }
        for (let j = i + 1; j < n; j++) {
          if (assign[i] === assign[j]) continue;
          [assign[i], assign[j]] = [assign[j], assign[i]];
          const s = spread(assign);
          if (s < score - 1e-9) { score = s; improved = true; } else [assign[i], assign[j]] = [assign[j], assign[i]];
        }
      }
    }
    if (score < bestScore) { bestScore = score; best = assign.slice(); }
  }
  // la première photo reste en haut de la première colonne
  const first = best[0];
  if (first) best = best.map((c) => (c === first ? 0 : c === 0 ? first : c));
  return best;
}

/* Photo ajoutée par le CMS sans dimensions connues : mesurée au chargement, puis la galerie est recalculée. */
function measureWhenLoaded(img, gallery) {
  const src = img.getAttribute('src');
  if (imageRatios[src] || img.dataset.w) return;
  img.dataset.w = 1;
  const measure = () => {
    if (!img.naturalWidth) return;
    imageRatios[src] = +(img.naturalHeight / img.naturalWidth).toFixed(3);
    clearTimeout(gallery.relayoutTimer);
    gallery.relayoutTimer = setTimeout(() => {
      gallery.dataset.k = '';
      layoutGalleries(gallery.parentNode);
    }, 250);
  };
  if (img.complete) setTimeout(measure, 0);
  else img.addEventListener('load', measure, { once: true });
}

/** Replie une longue galerie et ajoute le bouton « Voir toutes les photos (n) ». */
function foldGallery(gallery) {
  const block = gallery.parentNode;
  let button = block.querySelector('.gmore');
  const count = gallery.querySelectorAll('img').length;
  gallery.classList.remove('gcut');
  gallery.style.maxHeight = '';
  if (button) button.remove();
  if (count <= FOLDED_AFTER || gallery.dataset.open) return;
  const wide = isWideScreen();
  const visiblePerColumn = wide ? 2 : 3;
  const gap = wide ? 12 : 8;
  let height = 0;
  gallery.querySelectorAll('.gc').forEach((col) => {
    const w = col.getBoundingClientRect().width;
    let y = 0;
    [...col.children].slice(0, visiblePerColumn).forEach((img) => { y += w * (+img.dataset.r ||
      DEFAULT_RATIO) + gap; });
    height = Math.max(height, y);
  });
  if (!height) return;
  gallery.style.maxHeight = Math.round(height - gap) + 'px';
  gallery.classList.add('gcut');
  button = document.createElement('button');
  button.type = 'button';
  button.className = 'gmore';
  button.innerHTML = `<span>${t('Voir toutes les photos')} (${count})</span>${ICONS.chevronDown}`;
  button.onclick = () => {
    gallery.dataset.open = '1';
    gallery.style.maxHeight = gallery.scrollHeight + 'px';
    gallery.classList.remove('gcut');
    button.remove();
    setTimeout(() => { gallery.style.maxHeight = ''; }, 500);
  };
  gallery.after(button);
}

export function initGalleries() {
  // passage téléphone ↔ ordinateur : nombre de colonnes différent
  let wasWide = isWideScreen();
  addEventListener('resize', () => {
    const wide = isWideScreen();
    if (wide !== wasWide) {
      wasWide = wide;
      layoutGalleries();
    }
  });
  // visionneuse plein écran
  const viewer = document.createElement('div');
  viewer.id = 'lbx';
  viewer.innerHTML = '<img alt="">';
  document.body.appendChild(viewer);
  const big = viewer.firstChild;
  const close = () => viewer.classList.remove('on');
  viewer.addEventListener('click', close);
  addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  document.addEventListener('click', (e) => {
    const photo = e.target.closest && e.target.closest('.ft img');
    if (!photo) return;
    big.src = photo.currentSrc || photo.src;
    big.alt = photo.alt;
    viewer.classList.add('on');
  });
}
