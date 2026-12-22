/* Bandeau des partenaires qui défile (accueil et onglet L'asso).
   Les logos sont répétés juste assez pour remplir la largeur ;
   l'animation est en CSS (variable --ph, 40 s par tour).
   Le bandeau s'arrête quand il sort de l'écran. */
import { site } from './state.js?v=5008735ac7';


function logosHtml(copy) {
  return site.partners
    .map((p) => {
      const inner = p.logo ? `<img src="${p.logo}" alt="${p.name}" decoding="async">` : p.name;
      const open = p.link ? `a href="${p.link}" target="_blank" rel="noopener"` : 'span';
      const close = p.link ? 'a' : 'span';
      return `<${open} class="pti${p.square ? ' sq' : ''}${copy ? ' dup' : ''}"${copy ? ' aria-hidden="true"' :
        ''} title="${p.name}">${inner}</${close}><i class="ptd${copy ? ' dup' : ''}" aria-hidden="true"></i>`;
    })
    .join('');
}

function setupTrack(track) {
  let loopWidth = 0;
  const measure = () => {
    const marker = track.querySelector('.ptmk');
    if (!marker || !marker.nextElementSibling) return;
    const width = marker.nextElementSibling.offsetLeft - track.firstElementChild.offsetLeft;
    if (width > 0 && Math.abs(width - loopWidth) > 0.5) {
      loopWidth = width;
      track.style.setProperty('--ph', -width + 'px'); // longueur d'un tour (la durée, 40 s, est dans style.css)
    }
  };
  const fill = () => {
    const box = track.parentElement.clientWidth;
    track.innerHTML = logosHtml(false);
    const oneSet = track.scrollWidth;
    if (!box || oneSet < 50) { loopWidth = 0; return; } // bandeau caché : on remplira à l'affichage
    const copies = Math.max(1, Math.ceil(box / oneSet) + 1);
    let html = logosHtml(false);
    for (let k = 1; k < copies; k++) html += logosHtml(true);
    const copiesHtml = Array(copies).fill(0).map(() => logosHtml(true)).join('');
    track.innerHTML = html + '<b class="ptmk" aria-hidden="true"></b>' + copiesHtml;
    measure();
  };
  track.innerHTML = logosHtml(false);
  fill();
  let lastWidth = innerWidth;
  let timer;
  addEventListener('resize', () => {
    if (innerWidth === lastWidth) return;
    lastWidth = innerWidth;
    clearTimeout(timer);
    timer = setTimeout(fill, 250);
  });
  track.addEventListener('load', (e) => {
    if (e.target.tagName === 'IMG') {
      clearTimeout(track.measureTimer);
      track.measureTimer = setTimeout(measure, 120);
    }
  }, true);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => entries.forEach((en) => track.classList.toggle('ptoff',
      !en.isIntersecting))).observe(track.parentElement);
  }
  const section = track.closest('section');
  if (section && 'MutationObserver' in window) {
    new MutationObserver(() => {
      if (!section.hidden && !loopWidth) fill();
      else measure();
    }).observe(section, { attributes: true, attributeFilter: ['hidden'] });
  }
}

export function initPartners() {
  ['ptt', 'ptt2'].forEach((id) => {
    const track = document.getElementById(id);
    if (track) setupTrack(track);
  });
}
