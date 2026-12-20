// Galería con PhotoSwipe 5 (MIT, gratis): pantalla completa, deslizar, zoom con pellizco/rueda y teclado.
import PhotoSwipeLightbox from 'https://cdn.jsdelivr.net/npm/photoswipe@5.4.4/dist/photoswipe-lightbox.esm.min.js';

const LABELS = { todos: 'Todos', fade: 'Fade', texturizado: 'Texturizado', crop: 'Crop', ninos: 'Niños', trenzas: 'Trenzas y largo' };
const PAGE = 12;
// Orden: la foto destacada siempre primero; el resto se mezcla en cada visita.
const FEATURED = 'img/galeria/corte-11.webp';
const ALL = (() => {
  const all = window.GALLERY || [];
  const first = all.filter((p) => p.src === FEATURED);
  const rest = all.filter((p) => p.src !== FEATURED);
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  return first.concat(rest);
})();

const grid = document.getElementById('gallery');
const filters = document.getElementById('filters');
const moreBtn = document.getElementById('moreBtn');
let current = 'todos', shown = PAGE, list = ALL;

// Filtros con contador
filters.innerHTML = Object.entries(LABELS).map(([k, v]) => {
  const n = k === 'todos' ? ALL.length : ALL.filter((p) => p.cat === k).length;
  return n ? `<button type="button" role="tab" class="pill" data-f="${k}" aria-selected="${k === current}">${v}<span>${n}</span></button>` : '';
}).join('');

filters.addEventListener('click', (e) => {
  const b = e.target.closest('[data-f]');
  if (!b || b.dataset.f === current) return;
  current = b.dataset.f;
  shown = PAGE;
  filters.querySelectorAll('[data-f]').forEach((x) => x.setAttribute('aria-selected', x === b));
  swap(render);
});

moreBtn.addEventListener('click', () => { const from = shown; shown += PAGE; render(from); });

// Transición suave entre filtros
function swap(fn) {
  if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(fn);
  else { grid.classList.add('fading'); setTimeout(() => { fn(); grid.classList.remove('fading'); }, 180); }
}

function render(appendFrom) {
  list = current === 'todos' ? ALL : ALL.filter((p) => p.cat === current);
  const slice = list.slice(0, shown);
  const html = (arr, offset) => arr.map((p, j) => {
    const i = offset + j;
    const big = current === 'todos' && (i % 9 === 0); // mosaico: destaca algunas fotos
    return `<a class="tile${big ? ' big' : ''}" href="${p.src}" data-pswp-width="${p.w}" data-pswp-height="${p.h}" data-i="${i}" style="--d:${(j % PAGE) * 40}ms">
      <img src="${big ? p.src : p.thumb}" alt="Corte ${LABELS[p.cat].toLowerCase()} en Luis Barber" loading="lazy" decoding="async" width="${p.w}" height="${p.h}">
      <span class="tag">${LABELS[p.cat]}</span>
      <span class="zoom" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M11 8v6M8 11h6"/></svg></span>
    </a>`;
  }).join('');
  if (typeof appendFrom === 'number') grid.insertAdjacentHTML('beforeend', html(slice.slice(appendFrom), appendFrom));
  else grid.innerHTML = html(slice, 0);
  grid.querySelectorAll('img').forEach((img) => {
    if (img.complete) img.parentElement.classList.add('ready');
    else img.addEventListener('load', () => img.parentElement.classList.add('ready'), { once: true });
  });
  moreBtn.hidden = shown >= list.length;
  moreBtn.textContent = `Ver más cortes (${list.length - Math.min(shown, list.length)})`;
}
render();

// Lightbox: recorre TODAS las fotos del filtro activo, no solo las visibles
const lightbox = new PhotoSwipeLightbox({
  dataSource: [],
  pswpModule: () => import('https://cdn.jsdelivr.net/npm/photoswipe@5.4.4/dist/photoswipe.esm.min.js'),
  bgOpacity: 0.94,
  showHideAnimationType: 'zoom',
  wheelToZoom: true,
  paddingFn: (vp) => (vp.x < 700 ? { top: 0, bottom: 0, left: 0, right: 0 } : { top: 40, bottom: 80, left: 70, right: 70 }),
});

lightbox.on('uiRegister', () => {
  lightbox.pswp.ui.registerElement({
    name: 'caption', order: 9, isButton: false, appendTo: 'root',
    onInit: (el, pswp) => {
      pswp.on('change', () => {
        const p = list[pswp.currIndex];
        el.innerHTML = `<b>${LABELS[p.cat]}</b><a href="#agenda" class="cap-cta">Agendar este corte →</a>`;
        el.querySelector('a').onclick = () => pswp.close();
      });
    },
  });
});
// Miniatura de origen para la animación de zoom
lightbox.addFilter('thumbEl', (el, data, index) => grid.querySelector(`[data-i="${index}"] img`) || el);
lightbox.addFilter('placeholderSrc', (src, slide) => list[slide.index]?.thumb || src);
lightbox.init();

grid.addEventListener('click', (e) => {
  const a = e.target.closest('a.tile');
  if (!a) return;
  e.preventDefault();
  lightbox.options.dataSource = list.map((p) => ({ src: p.src, width: p.w, height: p.h, alt: `Corte ${LABELS[p.cat]}` }));
  lightbox.loadAndOpen(Number(a.dataset.i));
});
