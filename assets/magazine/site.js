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
  }

  const topics = Object.freeze({
    local: ['Mysuru & Karnataka', 'Roads, lakes, crafts and the stories behind familiar places.'],
    india: ['India', 'The systems, decisions and everyday changes shaping life across the country.'],
    money: ['Money', 'Prices, investments and where the money goes in everyday life.'],
    health: ['Health', 'The body, modern medicine and how healthcare works.'],
    science: ['Science & AI', 'From the night sky to the technology changing how we live.'],
    culture: ['Culture', 'Festivals, art, food and the traditions we pass on.'],
    curiosity: ['Curiosity', 'Unexpected answers to questions from everyday life.'],
    all: ['All stories', 'Browse the entire Srini Presents story collection, newest first.']
  });
  const themes = {
    local: /mysur|mysore|karnataka|bengaluru|kukkarahalli|chamundi|coorg|bandipur|white-roads|street-flood|trin-trin|palace-to-pixels|milk-rupee|zoo-kitchen/i,
    india: /india|parliament|census|voter|delhi|helmet/i,
    money: /gold|silver|upi|payment|mutual-fund|rupee|crore|plastic-notes|polymer|pension|inflation|hospital-bill|lpg-cavern-storage-cost|four-fs|smaller-houses|singles-day/i,
    health: /surgery|surgic|knee|mosquito|diabet|sugar-inside|blood pressure|myopia|glasses|diabet|hospital|laddoo|doctor|before-birth|fetal|wellbeing/i,
    science: /planetarium|indoor-sky|leonids|robot|\bai\b|nuclear|nvidia|petrol|e20|energy|space|satellite|gas deep|science|technology|green-crackers/i,
    culture: /sabarimala|deepavali|diya|dhanteras|ganjifa|drishti|tanjore|agara?bathi|silk|shankara|dasara|ragi|inscription|pak-trial|darkest-night/i
  };
  function classify(card) {
    const path = card.querySelector('a')?.getAttribute('href') || '';
    const title = card.querySelector('h3')?.textContent || '';
    const key = path + ' ' + title;
    const matches = Object.keys(themes).filter(topic => themes[topic].test(key));
    if (matches.length === 0) matches.push('curiosity');
    return matches;
  }

  function decorate(card, matches = classify(card)) {
    const primary = ['money','health','culture','science','local','india','curiosity'].find(topic => matches.includes(topic));
    const art = card.querySelector('.card-art');
    if (art && primary) art.classList.add('magazine-scene', 'scene-' + primary);
    const date = card.querySelector('.story-date');
    if (date && date.parentElement === card) {
      const meta = document.createElement('div');
      meta.className = 'story-meta';
      const label = document.createElement('span');
      label.className = 'story-topic';
      label.textContent = topics[primary][0];
      meta.append(label, date);
      card.querySelector('.card-copy').prepend(meta);
    }
  }

  function lazyCovers() {
    const loaded = new WeakSet();
    const load = card => {
      if (loaded.has(card)) return;
      loaded.add(card);
      cover(card);
    };
    const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
      for (const {target, isIntersecting} of entries) if (isIntersecting) {
        observer.unobserve(target);
        load(target);
      }
    }, {rootMargin: '280px'}) : null;
    return {watch: card => observer ? observer.observe(card) : load(card), unwatch: card => observer?.unobserve(card)};
  }
  window.magazineCover = cover;
  window.magazine = {topics, classify, decorate, lazyCovers};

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
