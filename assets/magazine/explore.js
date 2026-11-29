(async () => {
  const magazine = window.magazine;
  if (!magazine) return;
  const {topics, classify, decorate, lazyCovers} = magazine;
  const topic = new URLSearchParams(location.search).get('topic');
  const keys = Object.keys(topics);
  const links = [...document.querySelectorAll('#topic-directory a')];
  if (!keys.includes(topic)) {
    links.forEach((link, i) => {
      const description = document.createElement('span');
      description.textContent = topics[keys[i]][1];
      link.append(description);
    });
    return;
  }

  const [title, description] = topics[topic];
  document.title = title + ' — Explore stories | srini.presents';
  document.querySelector('.explore-page').classList.add('has-topic');
  document.querySelector('#topic-title').textContent = title;
  document.querySelector('#topic-description').textContent = description;
  const crumb = document.querySelector('#topic-crumb');
  crumb.hidden = false;
  crumb.setAttribute('aria-current', 'page');
  crumb.textContent = '› ' + title;
  for (const link of links) {
    if (new URL(link.href).searchParams.get('topic') === topic) link.setAttribute('aria-current', 'page');
  }

  const library = document.querySelector('#topic-library');
  const status = document.querySelector('#topic-status');
  const result = document.querySelector('#topic-results');
  const search = document.querySelector('#topic-search');
  const covers = lazyCovers();
  library.hidden = false;
  search.disabled = true;

  async function readStories(url) {
    const page = await fetch(url);
    if (!page.ok) throw Error('Could not load stories');
    const parsed = new DOMParser().parseFromString(await page.text(), 'text/html');
    const source = parsed.querySelector('.page > ul');
    if (!source) throw Error('Could not read the story list');
    return [...source.children].filter(card => card.matches('.story-card') && card.querySelector('.card-copy h3'));
  }

  const sources = await Promise.allSettled([readStories('/'), readStories('/archive/')]);
  const published = sources.flatMap(source => source.status === 'fulfilled' ? source.value : []);
  const seen = new Set();
  const records = [];
  for (const item of published) {
    const a = item.querySelector('a[href]');
    if (!a) continue;
    const url = new URL(a.getAttribute('href'), location.origin);
    if (url.origin !== location.origin) continue;
    const key = url.pathname.replace(/\/index\.html$/, '/').replace(/\/$/, '');
    if (seen.has(key)) continue;
    seen.add(key);
    const matches = classify(item);
    if (topic !== 'all' && !matches.includes(topic)) continue;
    const card = document.importNode(item, true);
    card.querySelector('a').href = url.pathname;
    const date = Date.parse(card.querySelector('.story-date')?.textContent || '');
    const text = card.querySelector('.card-copy').textContent.toLocaleLowerCase();
    decorate(card, matches);
    records.push({card, date: Number.isFinite(date) ? date : 0, text});
  }
  records.sort((a,b) => b.date - a.date);
  result.append(...records.map(record => record.card));

  function update() {
    const words = search.value.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
    let visible = 0;
    for (const {card,text} of records) {
      card.hidden = !words.every(word => text.includes(word));
      if (card.hidden) covers.unwatch(card);
      else { visible++; covers.watch(card); }
    }
    const failed = sources.filter(source => source.status === 'rejected').length;
    if (failed === sources.length) {
      const link = document.createElement('a');
      link.href = '/archive/';
      link.textContent = 'browse the archive';
      status.replaceChildren('Stories could not be loaded. Try refreshing or ', link, '.');
    } else {
      const count = words.length ? `Showing ${visible} of ${records.length} stories.` : visible ? `${visible} ${visible === 1 ? 'story' : 'stories'} · newest first` : 'No stories in this topic yet.';
      status.textContent = count + (failed ? ' Some older stories may be unavailable.' : '');
    }
  }
  search.disabled = records.length === 0;
  search.addEventListener('input', update);
  update();
})();
