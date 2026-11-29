(() => {
// Painted homepage art is independent of article HTML and social cards.
  // Files for new stories are optional; the supplied card SVG stays when an image is missing.
  const landscapeArt = new Map([
    ['/gold-fell/', 'gold.webp'], ['/mysuru-second-ring/', 'ring.webp'],
    ['/kukkarahalli-lake/', 'lake.webp'], ['/operate-on-a-baby-before-birth/', 'birth.webp']
  ]);

  function cover(card, eager = false) {
    const art = card.querySelector('.card-art');
    const pathname = card.querySelector('a').pathname.replace(/\/index\.html$/, '/');
    const key = pathname.replace(/\/$/, '').split('/').pop().replace(/\.html$/, '');
    if (!art || art.querySelector('img') || !/^[a-z0-9-]+$/.test(key)) return;
    const file = landscapeArt.get(pathname) || 'stories/' + key + '.webp';
    const img = new Image();
    img.alt = '';
    img.decoding = 'async';
    if (eager) img.fetchPriority = 'high';
    img.onload = () => {
      card.classList.add('reference-art');
      art.append(img);
    };
    img.src = '/assets/magazine/' + file;
  }  window.magazineCover = cover;

  const explore = document.querySelector('.explore-menu');
  if (!explore) return;
  document.addEventListener('click', event => {
    if (!explore.contains(event.target) || event.target.closest('.explore-links a')) explore.open = false;
  });
  explore.addEventListener('keydown', event => {
    if (event.key === 'Escape' && explore.open) {
      explore.open = false;
      explore.querySelector('summary').focus();
    }
  });
})();
