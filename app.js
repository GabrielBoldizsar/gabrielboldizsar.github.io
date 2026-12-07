/* Site engine. You shouldn't need to edit this file — all content lives in content.js. */
(function () {
  const $ = (s) => document.querySelector(s);
  const app = $('#app');

  const TYPES = {
    writing:     { label: 'Writing',     single: 'Essay',       intro: 'Essays, articles and commentary. Independent, sourced, and written to hold up.' },
    research:    { label: 'Research',    single: 'Research',    intro: 'Research projects, investigations and works in progress.' },
    papers:      { label: 'Papers',      single: 'Class paper', intro: 'Selected coursework, shown with the class and term it was written for.' },
    media:       { label: 'Media',       single: 'Appearance',  intro: 'Press, talks, and the accounts I’ve run or been featured on.' },
    experiences: { label: 'Experiences & work', single: 'Experience', intro: 'Roles, conferences, programs and networks I’ve been part of.' },
    art:         { label: 'Art',         single: 'Artwork',     intro: 'Collage work for peace, and photographs through my own lens.' },
    photos:      { label: 'Photo albums', single: 'Photo',      intro: 'Albums from the work, event by event.' },
  };
  const TR = typeof TRACKS === 'object' ? TRACKS : {};
  const OR = typeof ORGS === 'object' ? ORGS : {};
  const AL = typeof ALBUMS === 'object' ? ALBUMS : {};

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const entries = ENTRIES.filter((e) => TYPES[e.type]).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const byId = (id) => entries.find((e) => e.id === id);
  const works = entries.filter((e) => e.type !== 'photos' && e.type !== 'art');
  const photos = entries.filter((e) => e.type === 'photos');
  const WRITING = ['writing', 'research', 'papers'];
  const isWriting = (e) => WRITING.includes(e.type);
  const kindOf = (e) => e.label || TYPES[e.type].single;
  const writingList = () => works.filter(isWriting).sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || (b.date || '').localeCompare(a.date || ''));

  function fmtDate(d) {
    if (!d) return '';
    if (d === 'present') return 'present';
    const [y, m, day] = d.split('-');
    const dt = new Date(+y, (+m || 1) - 1, +day || 1);
    const opts = day ? { year: 'numeric', month: 'short', day: 'numeric' } : m ? { year: 'numeric', month: 'short' } : { year: 'numeric' };
    return dt.toLocaleDateString('en-US', opts);
  }
  const when = (e) => (e.until ? `${fmtDate(e.date)} – ${fmtDate(e.until)}` : fmtDate(e.date));

  function inline(s) {
    return esc(s)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/\[\^(\d+)\]/g, '<sup class="fn" data-ref="$1">[$1]</sup>')
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  }

  function md(src) {
    return String(src || '').replace(/^(#{2,3} .*)$/gm, '\n$1\n').replace(/^(!\[.*\]\(.*\))$/gm, '\n$1\n').trim().split(/\n\s*\n/).map((b) => {
      b = b.trim();
      const img = b.match(/^!\[(.*)\]\((\S+)\)$/);
      if (img) return `<figure class="inline-fig"><img src="${esc(img[2])}" alt="${esc(img[1])}" loading="lazy"><figcaption>${esc(img[1])}</figcaption></figure>`;
      if (b.startsWith('### ')) return `<h3>${inline(b.slice(4))}</h3>`;
      if (b.startsWith('## ')) return `<h2>${inline(b.slice(3))}</h2>`;
      if (b.startsWith('> ')) return `<blockquote>${inline(b.replace(/^> ?/gm, '').replace(/\n/g, ' '))}</blockquote>`;
      const lines = b.split('\n');
      if (lines.every((l) => /^\s*- /.test(l))) return `<ul>${lines.map((l) => `<li>${inline(l.replace(/^\s*- /, ''))}</li>`).join('')}</ul>`;
      if (lines.every((l) => /^\s*\d+\. /.test(l))) return `<ol>${lines.map((l) => `<li>${inline(l.replace(/^\s*\d+\. /, ''))}</li>`).join('')}</ol>`;
      return `<p>${inline(lines.join(' '))}</p>`;
    }).join('');
  }

  // Social accounts open their link; everything else gets its own page.
  const isExt = (e) => !e.body && !!e.link && e.type === 'media';
  const href = (e) => (isExt(e) ? e.link : '#/read/' + e.id);
  const extAttrs = (e) => (isExt(e) ? ' target="_blank" rel="noopener"' : '');
  const tracksOf = (e) => [].concat(e.track || []);
  const inTrack = (k) => works.filter((e) => tracksOf(e).includes(k));
  const inOrg = (k) => entries.filter((e) => e.org === k);
  const albumOf = (id) => photos.filter((p) => p.event === id);
  const linksHtml = (links) => (links && links.length ? `<p class="org-links">${links.map((l) => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`).join('')}</p>` : '');

  function card(e) {
    const t = TYPES[e.type];
    return `<a class="card${e.image ? ' has-img' : ''}" href="${esc(href(e))}"${extAttrs(e)}>
      ${e.image ? `<img class="card-img" src="${esc(e.image)}" alt="" loading="lazy">` : ''}
      <p class="kicker">${esc(kindOf(e))}${e.where ? ' · ' + esc(e.where) : ''}</p>
      <h3>${esc(e.title)}${isExt(e) ? ' <span class="ext">↗</span>' : ''}</h3>
      ${e.summary ? `<p>${esc(e.summary)}</p>` : ''}
      <div class="meta"><span>${when(e)}</span></div>
    </a>`;
  }

  function photo(e) {
    const inner = `<img src="${esc(e.image)}" alt="${esc(e.title)}" loading="lazy"><figcaption><strong>${esc(e.title)}</strong>${e.where ? `<span>${esc(e.where)}</span>` : ''}${e.date ? `<span class="d">${fmtDate(e.date)}</span>` : ''}</figcaption>`;
    return e.type === 'art' ? `<a class="photo" href="#/read/${esc(e.id)}">${inner}</a>` : `<figure class="photo">${inner}</figure>`;
  }
  const gallery = (list) => `<div class="gallery">${list.map(photo).join('')}</div>`;
  const pinFirst = (list) => [...list].sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0));

  function albums(list) {
    const keys = [...Object.keys(AL), ...new Set(list.map((p) => p.event).filter((k) => k && !AL[k]))];
    let html = keys.map((k) => {
      const ps = pinFirst(list.filter((p) => p.event === k));
      if (!ps.length) return '';
      const label = AL[k] || (byId(k) || {}).title || k;
      return `<details class="album" open><summary><span>${esc(label)}</span><span class="count">${ps.length} photo${ps.length > 1 ? 's' : ''}</span></summary>
        ${byId(k) ? `<p class="album-link"><a href="#/read/${esc(k)}">About this →</a></p>` : ''}${gallery(ps)}</details>`;
    }).join('');
    const loose = list.filter((p) => !p.event);
    if (loose.length) html += `<details class="album" open><summary><span>More</span><span class="count">${loose.length}</span></summary>${gallery(loose)}</details>`;
    return html;
  }

  function miniRow(e) {
    return `<li><a href="${esc(href(e))}"${extAttrs(e)}><span class="mr-t">${esc(e.title)}</span><span class="mr-m">${esc(kindOf(e))} · ${when(e)}</span></a></li>`;
  }

  function subscribeBox() {
    return SITE.substackUrl ? `<div class="subscribe"><p>Get new writing by email.</p><a class="btn" href="${esc(SITE.substackUrl)}" target="_blank" rel="noopener">Subscribe on Substack</a></div>` : '';
  }

  /* ---------- home ---------- */
  function trackTiles() {
    const keys = Object.keys(TR);
    if (!keys.length) return '';
    const tile = (k) => {
      const t = TR[k];
      const picks = (t.top || []).map(byId).filter(Boolean).slice(0, 2);
      return `<div class="track track-${k}">
        <a class="track-title" href="#/track/${k}">${esc(t.label)}</a>
        <p class="desc">${esc(t.intro)}</p>
        ${picks.length ? `<ul class="picks">${picks.map(miniRow).join('')}</ul>` : ''}
        <a class="go" href="#/track/${k}">See all of it →</a>
      </div>`;
    };
    const two = keys.filter((k) => k !== 'org'), rest = keys.filter((k) => k === 'org');
    return `<section><div class="sechead"><h2>Peacebuilding</h2></div>
      <div class="tracks">${two.map(tile).join('')}</div>
      ${rest.length ? `<p class="support-label">Underneath both: organizational development</p><div class="tracks tracks-support">${rest.map(tile).join('')}</div>` : ''}
    </section>`;
  }

  function orgPanel(k) {
    const o = OR[k], items = inOrg(k);
    const groups = [
      ['Experiences & work', items.filter((e) => e.type === 'experiences')],
      ['Writing', items.filter(isWriting)],
      ['Media', items.filter((e) => e.type === 'media')],
    ].filter(([, l]) => l.length);
    const pics = o.strip || [];
    const short = o.short || o.name.split(',')[0].split(' & ')[0];
    return `<details class="org">
      <summary><span class="org-name">${esc(o.name)}</span><span class="org-role">${esc(o.role)} · ${esc(o.period)}</span></summary>
      <div class="org-body">
        <p>${esc(o.summary)}</p>
        ${linksHtml(o.links)}
        ${pics.length ? `<div class="strip">${pics.map((src) => `<img src="${esc(src)}" alt="" loading="lazy">`).join('')}</div>` : ''}
        ${courses(o)}
        ${groups.map(([label, list]) => `<details class="sub"><summary>${label} <span class="count">${list.length}</span></summary><ul class="picks">${list.map(miniRow).join('')}</ul></details>`).join('')}
        <a class="go" href="#/org/${k}">Open the full ${esc(short)} page →</a>
      </div>
    </details>`;
  }

  function courses(o) {
    if (!o.courses || !o.courses.length) return '';
    return `<details class="sub"><summary>Courses <span class="count">${o.courses.length}</span></summary><ul class="picks courses">${o.courses.map((c) => `<li><span class="mr-t">${esc(c.name)}</span><span class="mr-m">${esc([c.term, c.who].filter(Boolean).join(' · '))}</span></li>`).join('')}</ul></details>`;
  }

  function home() {
    const latest = works.filter((e) => ['writing', 'papers', 'research'].includes(e.type) && (e.body || e.link)).slice(0, 3);
    return `<section class="hero${SITE.portrait ? ' has-portrait' : ''}">
        ${SITE.heroArt ? `<div class="hero-art" style="background-image:url('${esc(SITE.heroArt)}')" aria-hidden="true"></div>` : ''}
        <div class="hero-text">
          <p class="eyebrow">${esc(SITE.role)}</p>
          <h1>${esc(SITE.tagline)}</h1>
          <p class="lede">${esc(SITE.intro)}</p>
          <div class="cta">
            ${SITE.substackUrl ? `<a class="btn" href="${esc(SITE.substackUrl)}" target="_blank" rel="noopener">Subscribe on Substack</a>` : '<a class="btn" href="#/work">See the work</a>'}
            <a class="btn ghost" href="#/writing">Read the writing</a>
          </div>
          ${SITE.links.length ? `<p class="hero-links">${SITE.links.map((l) => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`).join('')}</p>` : ''}
        </div>
        ${SITE.portrait ? `<img class="hero-portrait" src="${esc(SITE.portrait)}" alt="Portrait of ${esc(SITE.name)}">` : ''}
      </section>
      ${SITE.banner ? `<div class="banner"><img src="${esc(SITE.banner)}" alt="${esc(SITE.bannerAlt || '')}"></div>` : ''}
      ${trackTiles()}
      ${Object.keys(OR).length ? `<section><div class="sechead"><h2>Where I work</h2></div><div class="orgs">${Object.keys(OR).map(orgPanel).join('')}</div></section>` : ''}
      <section><div class="sechead"><h2>Latest work</h2><a href="#/archive">Everything →</a></div><div class="grid">${latest.map(card).join('')}</div></section>
      <section><div class="sechead"><h2>Explore</h2></div><div class="sections">${[
        ['#/writing', 'Writing', 'Essays, policy papers, research and class work, in one place.'],
        ['#/experiences', 'Experiences & work', TYPES.experiences.intro],
        ['#/work', 'Work', 'Fletcher, NuclearSpring and Soka, each with its own page.'],
        ['#/media', 'Media', TYPES.media.intro],
        ['#/art', 'Art & photography', TYPES.art.intro],
        ['#/photos', 'Photo albums', TYPES.photos.intro],
      ].map(([h, l, d]) => `<a class="secard" href="${h}"><strong>${l}</strong><span class="desc">${esc(d)}</span></a>`).join('')}
      </div></section>
      ${SITE.footArt ? `<div class="banner foot-banner"><img src="${esc(SITE.footArt)}" alt="Kinkaku-ji, Kyoto. Photo by Gabriel Boldizsar." loading="lazy"></div>` : ''}`;
  }

  /* ---------- lists ---------- */
  function list(type) {
    const t = TYPES[type], items = entries.filter((e) => e.type === type);
    let body;
    if (!items.length) body = '<p class="empty">Nothing here yet.</p>';
    else if (type === 'photos') body = albums(items);
    else if (type === 'art') {
      const pieces = items.filter((e) => e.kind !== 'lens'), lens = items.filter((e) => e.kind === 'lens');
      body = `${pieces.length ? `<section><div class="sechead"><h2>Collage</h2></div>${gallery(pieces)}</section>` : ''}
        ${lens.length ? `<section><div class="sechead"><h2>Photography</h2></div>${gallery(lens)}</section>` : ''}`;
    } else body = `<div class="grid">${items.map(card).join('')}</div>`;
    return `<header class="pagehead"><h1>${t.label}</h1><p>${esc(t.intro)}</p></header><div class="page-body">${body}</div>`;
  }

  function writingPage() {
    document.title = 'Writing — ' + SITE.name;
    setTimeout(() => {
      document.querySelectorAll('.wchips .chip').forEach((b) => b.addEventListener('click', () => {
        document.querySelectorAll('.wchips .chip').forEach((x) => x.classList.toggle('on', x === b));
        document.querySelectorAll('#wgrid .card').forEach((c) => { c.style.display = b.dataset.k === 'all' || c.dataset.t === b.dataset.k ? '' : 'none'; });
      }));
    });
    const list = writingList();
    return `<header class="pagehead"><h1>Writing</h1><p>Essays, policy papers, research and class work, newest first, with my senior capstone at the top. Each piece is labeled with what it is.</p></header>
      <div class="filters"><div class="chips wchips">${[['all', 'All'], ['writing', 'Essays & analysis'], ['research', 'Research'], ['papers', 'Class papers']].map(([k, l], i) => `<button class="chip${i ? '' : ' on'}" data-k="${k}">${l}</button>`).join('')}</div></div>
      <div class="page-body"><div class="grid" id="wgrid">${list.map((e) => card(e).replace('<a class="card', `<a data-t="${e.type}" class="card`)).join('')}</div></div>`;
  }

  function workPage() {
    document.title = 'Work — ' + SITE.name;
    return `<header class="pagehead"><h1>Work</h1><p>Where I work and study. Each has its own page with the roles, writing, media and photo albums from it.</p></header>
      <div class="page-body"><div class="grid">${Object.keys(OR).map((k) => { const o = OR[k]; return `<a class="card${o.image ? ' has-img' : ''}" href="#/org/${k}">${o.image ? `<img class="card-img${o.logo ? ' logo' : ''}" src="${esc(o.image)}" alt="${o.logo ? esc(o.name) + ' logo' : ''}" loading="lazy">` : ''}<p class="kicker">${esc(o.period)}</p><h3>${esc(o.name)}</h3><p>${esc(o.role)}</p></a>`; }).join('')}</div></div>`;
  }

  function grouped(items) {
    const blocks = [
      ['Writing', items.filter(isWriting).sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0))],
      ['Experiences & work', items.filter((e) => e.type === 'experiences')],
      ['Media', items.filter((e) => e.type === 'media')],
      ['Art', items.filter((e) => e.type === 'art')],
    ].filter(([, l]) => l.length);
    return blocks.map(([label, list]) => `<section><div class="sechead"><h2>${label}</h2></div><div class="grid">${list.map(card).join('')}</div></section>`).join('');
  }

  function groupedOld(items) {
    return Object.keys(TYPES).filter((ty) => ty !== 'photos' && items.some((e) => e.type === ty)).map((ty) =>
      `<section><div class="sechead"><h2>${TYPES[ty].label}</h2></div><div class="grid">${items.filter((e) => e.type === ty).map(card).join('')}</div></section>`).join('');
  }

  function trackPage(k) {
    const t = TR[k];
    if (!t) return notFound();
    document.title = t.label + ' — ' + SITE.name;
    const others = Object.keys(TR).filter((x) => x !== k).map((x) => `<a href="#/track/${x}">${esc(TR[x].label)}</a>`).join(' · ');
    const items = inTrack(k);
    const pk = Object.keys(t.picks || {});
    const orgKeys = Object.keys(OR).filter((o) => items.some((e) => e.org === o)).sort((x, y) => (pk.includes(x) ? pk.indexOf(x) : 99) - (pk.includes(y) ? pk.indexOf(y) : 99));
    const section = (title, sub, link, linkLabel, list) => `<details class="tsec" open>
        <summary><span class="tsec-name">${esc(title)}</span>${sub ? `<span class="org-role">${esc(sub)}</span>` : ''}</summary>
        <div class="grid${list.length === 4 ? ' four' : ''}">${list.map(card).join('')}</div>
        ${link ? `<p class="see-all"><a class="go" href="${link}">${esc(linkLabel)} →</a></p>` : ''}
      </details>`;
    const orgSecs = orgKeys.map((o) => {
      const all = items.filter((e) => e.org === o);
      const ids = (t.picks && t.picks[o]) || [];
      const picked = ids.map(byId).filter(Boolean);
      const list = picked.length ? picked : all;
      const short = OR[o].short || OR[o].name;
      return section(OR[o].name, `${OR[o].role} · ${OR[o].period}`, `#/org/${o}`, `See all of my ${short} work, links and photo albums`, list);
    }).join('');
    const loose = items.filter((e) => !e.org || !OR[e.org]);
    return `<header class="pagehead"><p class="eyebrow">Peacebuilding</p><h1>${esc(t.label)}</h1><p>${esc(t.intro)}</p></header>
      <div class="page-body">${orgSecs}${loose.length ? section('Independent work & other', '', '', '', loose) : ''}<p class="also">Also: ${others}</p></div>`;
  }

  function orgPage(k) {
    const o = OR[k];
    if (!o) return notFound();
    document.title = o.name + ' — ' + SITE.name;
    const items = inOrg(k), pics = items.filter((e) => e.type === 'photos');
    return `<header class="pagehead"><p class="eyebrow">${esc(o.role)} · ${esc(o.period)}</p><h1>${esc(o.name)}</h1><p>${esc(o.summary)}</p>${linksHtml(o.links)}</header>
      <div class="page-body">
        ${o.image ? `<figure class="org-hero${o.logo ? ' logo' : ''}"><img src="${esc(o.image)}" alt="${o.logo ? esc(o.name) + ' logo' : ''}"></figure>` : ''}
        ${o.courses ? `<section class="courses-sec">${courses(o).replace('<details class="sub">', '<details class="sub" open>')}</section>` : ''}
        ${grouped(items)}
        ${o.extras && o.extras.length ? `<section><div class="cards-pair">${o.extras.map((x) => `<img src="${esc(x.image)}" alt="${esc(x.caption)}" loading="lazy">`).join('')}</div></section>` : ''}
        ${pics.length ? `<section><div class="sechead"><h2>Photo albums</h2></div>${albums(pics)}</section>` : ''}
      </div>`;
  }

  function row(e) {
    return `<li><span class="rdate">${fmtDate(e.date)}</span><span class="rtype">${esc(kindOf(e))}</span><span class="rtitle"><a href="${esc(href(e))}"${extAttrs(e)}>${esc(e.title)}${isExt(e) ? ' ↗' : ''}</a>${e.where ? `<em> — ${esc(e.where)}</em>` : ''}</span></li>`;
  }

  function archive() {
    setTimeout(bindArchive);
    return `<header class="pagehead"><h1>Archive</h1><p>Everything in one place. Search, or filter by kind.</p></header>
      <div class="filters">
        <input id="q" type="search" placeholder="Search titles, places, topics…" aria-label="Search the archive">
        <div class="chips">${[['all', 'All'], ['w', 'Writing'], ['experiences', 'Experiences & work'], ['media', 'Media'], ['art', 'Art']].map(([k, l]) => `<button class="chip${k === 'all' ? ' on' : ''}" data-k="${k}">${l}</button>`).join('')}</div>
      </div>
      <div id="results" class="page-body"></div>`;
  }

  function bindArchive() {
    let kind = 'all';
    const q = $('#q'), res = $('#results');
    if (!q) return;
    const draw = () => {
      const term = q.value.trim().toLowerCase();
      const items = entries.filter((e) => e.type !== 'photos' && e.kind !== 'lens' && (kind === 'all' || e.type === kind || (kind === 'w' && isWriting(e))) &&
        (!term || [e.title, e.summary, e.where, (e.tags || []).join(' ')].join(' ').toLowerCase().includes(term)));
      if (!items.length) { res.innerHTML = '<p class="empty">No matches.</p>'; return; }
      const years = {};
      items.forEach((e) => { const y = e.date ? e.date.slice(0, 4) : 'Undated'; (years[y] = years[y] || []).push(e); });
      const order = Object.keys(years).sort((a, b) => (a === 'Undated') - (b === 'Undated') || b.localeCompare(a));
      res.innerHTML = order.map((y) => `<div class="year"><h2>${y}</h2><ul class="rows">${years[y].map(row).join('')}</ul></div>`).join('');
    };
    q.addEventListener('input', draw);
    document.querySelectorAll('.chip').forEach((b) => b.addEventListener('click', () => {
      kind = b.dataset.k;
      document.querySelectorAll('.chip').forEach((x) => x.classList.toggle('on', x === b));
      draw();
    }));
    draw();
  }

  /* ---------- single pages ---------- */
  function readTime(body) {
    if (!body) return '';
    const words = String(body).split(/\s+/).length;
    return words > 250 ? ` · ${Math.max(1, Math.round(words / 220))} min read` : '';
  }

  function read(id) {
    const e = byId(id);
    if (!e) return notFound();
    const t = TYPES[e.type];
    document.title = e.title + ' — ' + SITE.name;
    const org = e.org && OR[e.org] ? `<a href="#/org/${e.org}">${esc(OR[e.org].short || OR[e.org].name)}</a>` : '';
    const isW = isWriting(e) && e.body;
    const album = albumOf(e.id);
    return `<article class="article">
      <a class="back" href="#/${isWriting(e) ? 'writing' : e.type}">← ${isWriting(e) ? 'Writing' : t.label}</a>
      <p class="kicker">${esc(kindOf(e))}${e.where ? ' · ' + esc(e.where) : ''}</p>
      <h1>${esc(e.title)}</h1>
      ${e.summary && e.body ? `<p class="dek">${esc(e.summary)}</p>` : ''}
      ${e.note ? `<p class="papernote">${inline(e.note)}</p>` : ''}
      <p class="byline">${isW ? `By ${esc(SITE.name)} · ` : ''}${when(e)}${e.updated ? ' · Updated ' + fmtDate(e.updated) : ''}${readTime(e.body)}${org ? ' · ' + org : ''}</p>
      ${e.image && !(e.body || '').includes(e.image) ? `<img class="read-img" src="${esc(e.image)}" alt="">` : ''}
      <div class="prose">${e.body ? md(e.body) : `<p>${esc(e.summary || '')}</p>`}</div>
      ${e.sources && e.sources.length ? `<div class="sources"><h2>Sources</h2><ol>${e.sources.map((s, i) => `<li id="ref-${i + 1}">${inline(s)}</li>`).join('')}</ol></div>` : ''}
      ${e.link ? `<p class="also"><a href="${esc(e.link)}" target="_blank" rel="noopener">${esc(e.linkLabel || 'Also published here')} ↗</a></p>` : ''}
      ${isW ? `<aside class="note">${esc(SITE.independenceNote)}</aside>${subscribeBox()}` : ''}
    </article>
    ${album.length ? `<section class="read-album"><div class="sechead"><h2>Photos</h2></div>${gallery(album)}</section>` : ''}`;
  }

  function about() {
    document.title = 'About — ' + SITE.name;
    return `${SITE.aboutArt ? `<div class="about-art" style="background-image:url('${esc(SITE.aboutArt)}')" aria-hidden="true"></div>` : ''}<article class="article about">
      <h1>About</h1>
      ${SITE.aboutPortrait ? `<img class="about-portrait" src="${esc(SITE.aboutPortrait)}" alt="Portrait of ${esc(SITE.name)}">` : ''}
      <div class="prose">${md(SITE.about)}</div>
      ${SITE.links.length ? `<h2 class="h2">Elsewhere</h2><ul class="links">${SITE.links.map((l) => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a></li>`).join('')}</ul>` : ''}
      ${SITE.email ? `<p class="links">Contact: <a href="mailto:${esc(SITE.email)}">${esc(SITE.email)}</a></p>` : ''}
      ${subscribeBox()}
    </article>`;
  }

  const notFound = () => `<header class="pagehead"><h1>Not found</h1><p><a href="#/">Back home</a></p></header>`;

  function route() {
    const [a, b] = location.hash.replace(/^#\/?/, '').split('/');
    document.title = SITE.name;
    let html;
    if (!a) html = home();
    else if (WRITING.includes(a)) html = writingPage();
    else if (a === 'work') html = workPage();
    else if (TYPES[a]) { html = list(a); document.title = TYPES[a].label + ' — ' + SITE.name; }
    else if (a === 'archive') { html = archive(); document.title = 'Archive — ' + SITE.name; }
    else if (a === 'track') html = trackPage(b);
    else if (a === 'org') html = orgPage(b);
    else if (a === 'read') html = read(decodeURIComponent(b || ''));
    else if (a === 'about') html = about();
    else html = notFound();
    app.innerHTML = html;
    window.scrollTo(0, 0);
    let current = '#/' + (a || '');
    if (WRITING.includes(a)) current = '#/writing';
    if (a === 'org') current = '#/work';
    if (a === 'read') { const e = byId(b) || {}; current = isWriting(e) ? '#/writing' : '#/' + e.type; }
    document.querySelectorAll('.nav a').forEach((n) => n.classList.toggle('active', n.getAttribute('href') === current));
  }

  app.addEventListener('click', (ev) => {
    const f = ev.target.closest('.fn');
    if (!f) return;
    const t = document.getElementById('ref-' + f.dataset.ref);
    if (!t) return;
    t.scrollIntoView({ behavior: 'smooth', block: 'center' });
    t.classList.add('flash');
    setTimeout(() => t.classList.remove('flash'), 1400);
  });

  $('#brand').textContent = SITE.name;
  $('#foot').innerHTML = `<span>© ${new Date().getFullYear()} ${esc(SITE.name)} · Independent &amp; self-published</span>
    <span>${SITE.substackUrl ? `<a href="${esc(SITE.substackUrl)}" target="_blank" rel="noopener">Substack</a> · ` : ''}<a href="#/archive">Archive</a> · <a href="#/about">About</a></span>`;
  window.addEventListener('hashchange', route);
  route();
})();
