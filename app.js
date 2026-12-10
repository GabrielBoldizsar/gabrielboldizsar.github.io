/* Site engine. You shouldn't need to edit this file — all content lives in content.js. */
(function () {
  const $ = (s) => document.querySelector(s);
  const app = $('#app');

  const TYPES = {
    writing:     { label: 'Writing',      single: 'Essay' },
    research:    { label: 'Writing',      single: 'Research' },
    papers:      { label: 'Writing',      single: 'Class paper' },
    media:       { label: 'Media',        single: 'Media' },
    experiences: { label: 'Experiences',  single: 'Experience' },
    art:         { label: 'Art',          single: 'Artwork' },
    photos:      { label: 'Photo Archive', single: 'Photo' },
  };
  const TR = typeof TRACKS === 'object' ? TRACKS : {};
  const OR = typeof ORGS === 'object' ? ORGS : {};
  const AL = typeof ALBUMS === 'object' ? ALBUMS : {};

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const entries = ENTRIES.filter((e) => TYPES[e.type]).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const byId = (id) => entries.find((e) => e.id === id);
  const photos = entries.filter((e) => e.type === 'photos');
  const WRITING = ['writing', 'research', 'papers'];
  const isWriting = (e) => WRITING.includes(e.type);
  const isWork = (e) => e.type === 'experiences' && e.role;
  const isInvolvement = (e) => (e.type === 'experiences' && !e.role) || e.type === 'media';
  const works = entries.filter((e) => e.type !== 'photos' && e.type !== 'art');
  const pinFirst = (list) => [...list].sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0));
  const kindOf = (e) => e.label || (isWork(e) ? 'Role' : TYPES[e.type].single);
  const orgShort = (e) => (e.org && OR[e.org] ? OR[e.org].short || OR[e.org].name : '');
  const year = (e) => (e.date || '').slice(0, 4);

  function fmtDate(d) {
    if (!d) return '';
    if (d === 'present') return 'present';
    const [y, m, day] = d.split('-');
    const dt = new Date(+y, (+m || 1) - 1, +day || 1);
    const opts = day ? { year: 'numeric', month: 'short', day: 'numeric' } : m ? { year: 'numeric', month: 'short' } : { year: 'numeric' };
    return dt.toLocaleDateString('en-US', opts);
  }
  const when = (e) => (e.until ? `${fmtDate(e.date)} – ${fmtDate(e.until)}` : fmtDate(e.date));
  const yearSpan = (e) => (e.until ? `${year(e)}–${e.until === 'present' ? 'now' : e.until.slice(0, 4)}` : year(e));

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

  // Social accounts and press open their link; everything else gets its own page.
  const isExt = (e) => !e.body && !!e.link && e.type === 'media';
  const href = (e) => (isExt(e) ? e.link : '#/read/' + e.id);
  const extAttrs = (e) => (isExt(e) ? ' target="_blank" rel="noopener"' : '');
  const tracksOf = (e) => [].concat(e.track || []);
  const inTrack = (k) => works.filter((e) => tracksOf(e).includes(k));
  const inOrg = (k) => entries.filter((e) => e.org === k);
  const albumOf = (id) => photos.filter((p) => p.event === id);
  const linksHtml = (links) => (links && links.length ? `<p class="org-links">${links.map((l) => (/^mailto:/.test(l.url) ? `<a href="${esc(l.url)}">${esc(l.label)}</a>` : `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`)).join('')}</p>` : '');
  const meta = (e) => [kindOf(e), isWriting(e) ? '' : orgShort(e), yearSpan(e)].filter(Boolean).join(' · ');

  /* Title-forward card: picture (if any), a short label line, the title. Summaries live on the item's own page. */
  function card(e) {
    return `<a class="card${e.image ? ' has-img' : ''}" href="${esc(href(e))}"${extAttrs(e)} data-t="${e.type}">
      ${e.image ? `<img class="card-img" src="${esc(e.image)}" alt="" loading="lazy">` : ''}
      <p class="kicker">${esc(meta(e))}</p>
      <h3>${esc(e.title)}${isExt(e) ? ' <span class="ext">↗</span>' : ''}</h3>
    </a>`;
  }
  const grid = (list) => `<div class="grid">${list.map(card).join('')}</div>`;

  function photo(e) {
    const inner = `<img src="${esc(e.image)}" alt="${esc(e.title)}" loading="lazy"><figcaption><strong>${esc(e.title)}</strong>${e.where ? `<span>${esc(e.where)}</span>` : ''}</figcaption>`;
    return e.type === 'art' ? `<a class="photo" href="#/read/${esc(e.id)}">${inner}</a>` : `<figure class="photo">${inner}</figure>`;
  }
  const gallery = (list) => `<div class="gallery">${list.map(photo).join('')}</div>`;

  function albums(list) {
    const keys = [...Object.keys(AL), ...new Set(list.map((p) => p.event).filter((k) => k && !AL[k]))];
    let html = keys.map((k) => {
      const ps = pinFirst(list.filter((p) => p.event === k));
      if (!ps.length) return '';
      const label = AL[k] || (byId(k) || {}).title || k;
      return `<details class="album"><summary><span>${esc(label)}</span><span class="count">${ps.length}</span></summary>
        ${byId(k) ? `<p class="album-link"><a href="#/read/${esc(k)}">About this →</a></p>` : ''}${gallery(ps)}</details>`;
    }).join('');
    const loose = list.filter((p) => !p.event);
    if (loose.length) html += `<details class="album"><summary><span>More</span><span class="count">${loose.length}</span></summary>${gallery(loose)}</details>`;
    return html;
  }

  function titleRow(e) {
    return `<li><a href="${esc(href(e))}"${extAttrs(e)}><span class="mr-t">${esc(e.title)}</span><span class="mr-m">${esc(meta(e))}</span></a></li>`;
  }
  const titleList = (list) => `<ul class="picks">${list.map(titleRow).join('')}</ul>`;

  function subscribeBox() {
    return SITE.substackUrl ? `<div class="subscribe"><p>Get new writing by email.</p><a class="btn" href="${esc(SITE.substackUrl)}" target="_blank" rel="noopener">Subscribe on Substack</a></div>` : '';
  }

  /* Three-part breakdown used by track and organization pages. */
  function breakdown(items) {
    const parts = [
      ['Work', items.filter(isWork).sort((a, b) => (a.rank || 99) - (b.rank || 99))],
      ['Writing', pinFirst(items.filter(isWriting).filter((e) => !e.archived))],
      ['Involvement', items.filter(isInvolvement)],
      ['Art', items.filter((e) => e.type === 'art')],
    ].filter(([, l]) => l.length);
    return parts.map(([label, list]) => `<section class="part"><div class="sechead"><h2>${label}</h2><span class="count">${list.length}</span></div>${grid(list)}</section>`).join('');
  }

  /* ---------- home ---------- */
  function trackTiles() {
    const keys = Object.keys(TR).filter((k) => k !== 'org');
    if (!keys.length) return '';
    const tile = (k) => {
      const t = TR[k];
      const picks = (t.top || []).map(byId).filter(Boolean).slice(0, 2);
      return `<div class="track track-${k}">
        <a class="track-title" href="#/track/${k}">${esc(t.label)}</a>
        ${picks.length ? titleList(picks) : ''}
        <a class="go" href="#/track/${k}">Explore ${esc(t.nav || t.label)} →</a>
      </div>`;
    };
    return `<section><div class="sechead"><h2>Peacebuilding</h2></div><div class="tracks">${keys.map(tile).join('')}</div></section>`;
  }

  function courses(o) {
    if (!o.courses || !o.courses.length) return '';
    return `<details class="sub"><summary>Courses <span class="count">${o.courses.length}</span></summary><ul class="picks courses">${o.courses.map((c) => `<li><span class="mr-t">${esc(c.name)}</span><span class="mr-m">${esc([c.term, c.who].filter(Boolean).join(' · '))}</span></li>`).join('')}</ul></details>`;
  }

  function orgPanel(k) {
    const o = OR[k], items = inOrg(k).filter((e) => !e.archived);
    const groups = [['Work', items.filter(isWork)], ['Writing', pinFirst(items.filter(isWriting))], ['Involvement', items.filter(isInvolvement)]].filter(([, l]) => l.length);
    const pics = o.strip || [];
    return `<details class="org">
      <summary><span class="org-name">${esc(o.name)}</span><span class="org-role">${esc(o.role)} · ${esc(o.period)}</span></summary>
      <div class="org-body">
        ${pics.length ? `<div class="strip">${pics.map((src) => `<img src="${esc(src)}" alt="" loading="lazy">`).join('')}</div>` : ''}
        ${courses(o)}
        ${groups.map(([label, list]) => `<details class="sub"><summary>${label} <span class="count">${list.length}</span></summary>${titleList(list)}</details>`).join('')}
        <a class="go" href="#/org/${k}">Open ${esc(o.short || o.name)} →</a>
      </div>
    </details>`;
  }

  function home() {
    const latest = works.filter((e) => isWriting(e) && !e.archived && (e.body || e.link)).slice(0, 5);
    return `<section class="hero${SITE.portrait ? ' has-portrait' : ''}">
        ${SITE.heroArt ? `<div class="hero-art" style="background-image:url('${esc(SITE.heroArt)}')" aria-hidden="true"></div>` : ''}
        <div class="hero-text">
          <p class="eyebrow">${esc(SITE.role)}</p>
          <h1>${esc(SITE.tagline)}</h1>
          <p class="lede">${esc(SITE.intro)}</p>
          <div class="cta">
            <a class="btn" href="#/work">See the Work</a>
            <a class="btn ghost" href="#/writing">Read the Writing</a>
          </div>
          ${SITE.links.length ? `<p class="hero-links">${SITE.links.map((l) => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`).join('')}${(SITE.contacts || []).length ? `<a href="mailto:${esc(SITE.contacts[0].email)}">Email</a>` : ''}</p>` : ''}
        </div>
        ${SITE.portrait ? `<img class="hero-portrait" src="${esc(SITE.portrait)}" alt="Portrait of ${esc(SITE.name)}">` : ''}
      </section>
      ${SITE.banner ? `<div class="banner"><img src="${esc(SITE.banner)}" alt="${esc(SITE.bannerAlt || '')}"></div>` : ''}
      ${trackTiles()}
      ${Object.keys(OR).length ? `<section><div class="sechead"><h2>Where I Work</h2></div><div class="orgs">${Object.keys(OR).map(orgPanel).join('')}</div></section>` : ''}
      <section><div class="sechead"><h2>Latest Writing</h2><a href="#/writing">All writing →</a></div>${titleList(latest)}</section>
      <section><div class="sechead"><h2>Explore</h2></div><div class="sections">${[
        ['#/work', 'Work'], ['#/track/conflict', 'Conflict Research'], ['#/track/nuclear', 'Nuclear Policy'],
        ['#/art', 'Art'], ['#/photos', 'Photo Archive'], ['#/archive', 'Full Archive'],
      ].map(([h, l]) => `<a class="secard" href="${h}"><strong>${l}</strong><span class="go">→</span></a>`).join('')}
      </div></section>
      ${SITE.footArt ? `<div class="banner foot-banner"><img src="${esc(SITE.footArt)}" alt="Kinkaku-ji, Kyoto. Photo by Gabriel Boldizsar." loading="lazy"></div>` : ''}`;
  }

  /* ---------- pages ---------- */
  const head = (title, sub, eyebrow) => `<header class="pagehead">${eyebrow ? `<p class="eyebrow">${esc(eyebrow)}</p>` : ''}<h1>${esc(title)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</header>`;

  function workPage() {
    document.title = 'Work — ' + SITE.name;
    const hub = (h, img, logo, kicker, title) => `<a class="card${img ? ' has-img' : ''}" href="${h}">${img ? `<img class="card-img${logo ? ' logo' : ''}" src="${esc(img)}" alt="" loading="lazy">` : ''}<p class="kicker">${esc(kicker)}</p><h3>${esc(title)}</h3></a>`;
    const orgs = Object.keys(OR).map((k) => hub(`#/org/${k}`, OR[k].image, OR[k].logo, OR[k].period, OR[k].name)).join('');
    const firstArt = entries.find((e) => e.type === 'art' && e.kind !== 'lens');
    return head('Work', 'Where I work and study, and everything that comes out of it.') + `<div class="page-body">
      <section class="part"><div class="sechead"><h2>Organizations</h2></div><div class="grid">${orgs}</div></section>
      <section class="part"><div class="sechead"><h2>More</h2></div><div class="grid">
        ${hub('#/writing', '', false, 'All of it, by type', 'Writing')}
        ${hub('#/art', firstArt ? firstArt.image : '', false, 'Collage & photography', 'Art')}
        ${hub('#/certificates', '', false, 'Training & honors', 'Certificates')}
        ${hub('#/languages', '', false, `${(SITE.languages || []).length} languages`, 'Languages')}
        ${hub('#/skills', '', false, 'Research, programs, tools', 'Skills')}
      </div></section></div>`;
  }

  function listPage(title, sub, rows) {
    return head(title, sub) + `<div class="page-body"><ul class="cv">${rows.map((r) => `<li><span class="cv-t">${esc(r[0])}</span><span class="cv-m">${esc(r[1])}</span></li>`).join('')}</ul></div>`;
  }
  const certificatesPage = () => { document.title = 'Certificates — ' + SITE.name; return listPage('Certificates', '', [...(SITE.certificates || []).map((c) => [c.name, `${c.by} · ${c.date}`])]) + ((SITE.honors || []).length ? `<div class="page-body"><div class="sechead"><h2>Honors</h2></div><ul class="cv">${SITE.honors.map((c) => `<li><span class="cv-t">${esc(c.name)}</span><span class="cv-m">${esc(c.by + ' · ' + c.date)}</span></li>`).join('')}</ul></div>` : ''); };
  const skillsPage = () => { document.title = 'Skills — ' + SITE.name; return listPage('Skills', '', (SITE.skills || []).map((s) => [s.area, s.items])); };
  const contactsHtml = () => ((SITE.contacts || []).length ? `<h2 class="h2">Contact</h2><ul class="links">${SITE.contacts.map((x) => `<li>${esc(x.label)}: <a href="mailto:${esc(x.email)}">${esc(x.email)}</a></li>`).join('')}</ul>` : '');
  const languagesPage = () => { document.title = 'Languages — ' + SITE.name; return listPage('Languages', '', (SITE.languages || []).map((l) => [l.name, l.level])); };

  function writingPage() {
    document.title = 'Writing — ' + SITE.name;
    setTimeout(() => {
      document.querySelectorAll('.wchips .chip').forEach((b) => b.addEventListener('click', () => {
        document.querySelectorAll('.wchips .chip').forEach((x) => x.classList.toggle('on', x === b));
        document.querySelectorAll('#wgrid .card').forEach((c) => { c.style.display = b.dataset.k === 'all' || c.dataset.t === b.dataset.k ? '' : 'none'; });
      }));
    });
    const all = works.filter(isWriting);
    const main = pinFirst(all.filter((e) => !e.archived)), older = all.filter((e) => e.archived);
    return head('Writing', 'Newest first. My senior capstone is pinned at the top.') + `
      <div class="filters"><div class="chips wchips">${[['all', 'All'], ['writing', 'Essays'], ['research', 'Research'], ['papers', 'Papers & memos']].map(([k, l], i) => `<button class="chip${i ? '' : ' on'}" data-k="${k}">${l}</button>`).join('')}</div></div>
      <div class="page-body"><div class="grid" id="wgrid">${main.map(card).join('')}</div>
      ${older.length ? `<details class="album older"><summary><span>Earlier Coursework</span><span class="count">${older.length}</span></summary>${titleList(older)}</details>` : ''}</div>`;
  }

  function artPage() {
    document.title = 'Art — ' + SITE.name;
    const items = entries.filter((e) => e.type === 'art');
    const pieces = items.filter((e) => e.kind !== 'lens'), lens = items.filter((e) => e.kind === 'lens');
    return head('Art', '') + `<div class="page-body">
      ${pieces.length ? `<section class="part"><div class="sechead"><h2>Collage</h2></div>${gallery(pieces)}</section>` : ''}
      ${lens.length ? `<section class="part"><div class="sechead"><h2>Photography</h2></div>${gallery(lens)}</section>` : ''}</div>`;
  }

  function trackPage(k) {
    const t = TR[k];
    if (!t) return notFound();
    document.title = t.label + ' — ' + SITE.name;
    return head(t.label, t.intro, 'Peacebuilding') + `<div class="page-body">${breakdown(inTrack(k))}</div>`;
  }

  function orgPage(k) {
    const o = OR[k];
    if (!o) return notFound();
    document.title = o.name + ' — ' + SITE.name;
    const items = inOrg(k), pics = items.filter((e) => e.type === 'photos');
    const older = items.filter((e) => e.archived);
    return `<header class="pagehead"><p class="eyebrow">${esc(o.role)} · ${esc(o.period)}</p><h1>${esc(o.name)}</h1><p>${esc(o.summary)}</p>${linksHtml(o.links)}</header>
      <div class="page-body">
        ${o.image ? `<figure class="org-hero${o.logo ? ' logo' : ''}"><img src="${esc(o.image)}" alt="${o.logo ? esc(o.name) + ' logo' : ''}"></figure>` : ''}
        ${o.courses ? `<section class="courses-sec">${courses(o).replace('<details class="sub">', '<details class="sub" open>')}</section>` : ''}
        ${o.subs ? Object.keys(o.subs).map((sk) => { const sb = o.subs[sk]; const its = items.filter((e) => (e.sub || 'soka') === sk); return `<section class="subsec">${sb.image ? `<figure class="org-hero sub-hero"><img src="${esc(sb.image)}" alt=""></figure>` : ''}<p class="eyebrow">${esc(sb.period)}</p><h2 class="subsec-t">${esc(sb.name)}</h2><p class="subsec-n">${esc(sb.note)}</p>${breakdown(its)}</section>`; }).join('') : breakdown(items)}
        ${older.length ? `<details class="album older"><summary><span>Earlier Coursework</span><span class="count">${older.length}</span></summary>${titleList(older)}</details>` : ''}
        ${o.extras && o.extras.length ? `<section class="part"><div class="cards-pair">${o.extras.map((x) => `<img src="${esc(x.image)}" alt="${esc(x.caption)}" loading="lazy">`).join('')}</div></section>` : ''}
        ${pics.length ? `<section class="part"><div class="sechead"><h2>Photo Archive</h2></div>${albums(pics)}</section>` : ''}
      </div>`;
  }

  function photosPage() {
    document.title = 'Photo Archive — ' + SITE.name;
    return head('Photo Archive', 'Event by event. Open an album to see it.') + `<div class="page-body">${albums(photos.filter((e) => e.kind !== 'lens'))}</div>`;
  }

  /* ---------- full archive ---------- */
  const section = (e) => isWriting(e) ? 'Writing' : isWork(e) ? 'Work' : isInvolvement(e) ? 'Involvement' : TYPES[e.type].label;
  const fits = (e) => [tracksOf(e).filter((k) => k !== 'org' && TR[k]).map((k) => TR[k].nav).join(' & '), orgShort(e), e.archived ? 'Earlier coursework' : ''].filter(Boolean).join(' · ');

  function row(e) {
    return `<li><span class="rdate">${fmtDate(e.date)}</span><span class="rtype">${esc(kindOf(e))}</span><span class="rtitle"><a href="${esc(href(e))}"${extAttrs(e)}>${esc(e.title)}${isExt(e) ? ' ↗' : ''}</a><em>${esc(section(e) + (fits(e) ? ' · ' + fits(e) : ''))}</em></span></li>`;
  }

  function archive() {
    setTimeout(bindArchive);
    document.title = 'Full Archive — ' + SITE.name;
    return head('Full Archive', 'Everything on the site by year. Each line says where it sits: its section (Work, Writing or Involvement), its track (Conflict Research or Nuclear Policy) and the organization it came from.') + `
      <div class="filters">
        <input id="q" type="search" placeholder="Search titles and places…" aria-label="Search the archive">
        <div class="chips">${[['all', 'All'], ['Work', 'Work'], ['Writing', 'Writing'], ['Involvement', 'Involvement'], ['Art', 'Art'], ['older', 'Earlier coursework']].map(([k, l]) => `<button class="chip${k === 'all' ? ' on' : ''}" data-k="${k}">${l}</button>`).join('')}</div>
        <p class="arch-photos"><a href="#/photos">Looking for photos? Open the Photo Archive →</a></p>
      </div>
      <div id="results" class="page-body"></div>`;
  }

  function bindArchive() {
    let kind = 'all';
    const q = $('#q'), res = $('#results');
    if (!q) return;
    const draw = () => {
      const term = q.value.trim().toLowerCase();
      const items = entries.filter((e) => e.type !== 'photos' && e.kind !== 'lens' &&
        (kind === 'all' || (kind === 'older' ? e.archived : section(e) === kind)) &&
        (!term || [e.title, e.summary, e.where, (e.tags || []).join(' ')].join(' ').toLowerCase().includes(term)));
      if (!items.length) { res.innerHTML = '<p class="empty">No matches.</p>'; return; }
      const years = {};
      items.forEach((e) => { const y = e.date ? e.date.slice(0, 4) : 'Undated'; (years[y] = years[y] || []).push(e); });
      const order = Object.keys(years).sort((a, b) => (a === 'Undated') - (b === 'Undated') || b.localeCompare(a));
      res.innerHTML = order.map((y) => `<div class="year"><h2>${y}</h2><ul class="rows">${years[y].map(row).join('')}</ul></div>`).join('');
    };
    q.addEventListener('input', draw);
    document.querySelectorAll('.filters .chip').forEach((b) => b.addEventListener('click', () => {
      kind = b.dataset.k;
      document.querySelectorAll('.filters .chip').forEach((x) => x.classList.toggle('on', x === b));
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
    document.title = e.title + ' — ' + SITE.name;
    const org = e.org && OR[e.org] ? `<a href="#/org/${e.org}">${esc(OR[e.org].short || OR[e.org].name)}</a>` : '';
    const isW = isWriting(e) && e.body;
    const album = albumOf(e.id);
    const back = isWriting(e) ? ['writing', 'Writing'] : e.type === 'art' ? ['art', 'Art'] : tracksOf(e)[0] && TR[tracksOf(e)[0]] ? ['track/' + tracksOf(e)[0], TR[tracksOf(e)[0]].nav] : ['archive', 'Archive'];
    return `<article class="article">
      <a class="back" href="#/${back[0]}">← ${esc(back[1])}</a>
      <p class="kicker">${esc(kindOf(e))}${e.where ? ' · ' + esc(e.where) : ''}</p>
      <h1>${esc(e.title)}</h1>
      <p class="byline">${isW ? `By ${esc(SITE.name)} · ` : ''}${when(e)}${readTime(e.body)}${org ? ' · ' + org : ''}</p>
      ${e.summary && e.body ? `<p class="dek">${esc(e.summary)}</p>` : ''}
      ${e.note ? `<p class="papernote">${inline(e.note)}</p>` : ''}
      ${e.image && !(e.body || '').includes(e.image) ? `<img class="read-img" src="${esc(e.image)}" alt="">` : ''}
      <div class="prose">${e.body ? md(e.body) : `<p>${esc(e.summary || '')}</p>`}</div>
      ${e.sources && e.sources.length ? `<div class="sources"><h2>Sources</h2><ol>${e.sources.map((s, i) => `<li id="ref-${i + 1}">${inline(s)}</li>`).join('')}</ol></div>` : ''}
      ${e.link ? `<p class="also"><a href="${esc(e.link)}" target="_blank" rel="noopener">${esc(e.linkLabel || 'Also published here')} ↗</a></p>` : ''}
      ${isW ? `<aside class="note">${esc(SITE.independenceNote)}</aside>${subscribeBox()}` : ''}
    </article>
    ${album.length ? `<section class="read-album"><div class="sechead"><h2>Photos</h2></div>${gallery(pinFirst(album))}</section>` : ''}`;
  }

  function about() {
    document.title = 'About — ' + SITE.name;
    return `${SITE.aboutArt ? `<div class="about-art" style="background-image:url('${esc(SITE.aboutArt)}')" aria-hidden="true"></div>` : ''}<article class="article about">
      <h1>About</h1>
      ${SITE.aboutPortrait ? `<img class="about-portrait" src="${esc(SITE.aboutPortrait)}" alt="Portrait of ${esc(SITE.name)}">` : ''}
      <div class="prose">${md(SITE.about)}</div>
      ${SITE.links.length ? `<h2 class="h2">Elsewhere</h2><ul class="links">${SITE.links.map((l) => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a></li>`).join('')}</ul>` : ''}
      ${contactsHtml()}
      ${subscribeBox()}
    </article>`;
  }

  const notFound = () => head('Not found', '') + '<p class="page-body"><a href="#/">Back home</a></p>';

  /* Make the small · and – separators in labels and dates bolder and easier to see (not inside article text). */
  function markSeparators(root) {
    const skip = (n) => n.parentElement && n.parentElement.closest('.prose, .sources, .dek, .lede, .papernote, input, textarea, script, style');
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (/[·–]/.test(n.nodeValue) && !skip(n) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((n) => {
      const frag = document.createDocumentFragment();
      n.nodeValue.split(/([·–])/).forEach((part) => {
        if (part === '·' || part === '–') { const sp = document.createElement('span'); sp.className = part === '·' ? 'sep dot' : 'sep dash'; sp.textContent = part; frag.appendChild(sp); }
        else if (part) frag.appendChild(document.createTextNode(part));
      });
      n.parentNode.replaceChild(frag, n);
    });
  }

  function route() {
    const [a, b] = location.hash.replace(/^#\/?/, '').split('/');
    document.title = SITE.name;
    let html;
    if (!a) html = home();
    else if (WRITING.includes(a)) html = writingPage();
    else if (a === 'work') html = workPage();
    else if (a === 'certificates') html = certificatesPage();
    else if (a === 'languages') html = languagesPage();
    else if (a === 'skills') html = skillsPage();
    else if (a === 'art') html = artPage();
    else if (a === 'photos') html = photosPage();
    else if (a === 'experiences' || a === 'media') html = archive();
    else if (a === 'archive') html = archive();
    else if (a === 'track') html = trackPage(b);
    else if (a === 'org') html = orgPage(b);
    else if (a === 'read') html = read(decodeURIComponent(b || ''));
    else if (a === 'about') html = about();
    else html = notFound();
    app.innerHTML = html;
    markSeparators(app);
    window.scrollTo(0, 0);
    let current = '#/' + (a || '') + (a === 'track' ? '/' + b : '');
    if (WRITING.includes(a) || ['org', 'certificates', 'languages', 'skills', 'art'].includes(a)) current = '#/work';
    if (a === 'photos') current = '#/archive';
    if (a === 'read') { const e = byId(b) || {}; const tr = tracksOf(e).find((k) => k !== 'org'); current = isWriting(e) || e.type === 'art' ? '#/work' : tr ? '#/track/' + tr : '#/archive'; }
    document.querySelectorAll('.nav > a, .nav-drop > a').forEach((n) => n.classList.toggle('active', n.getAttribute('href') === current));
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
  $('#foot').innerHTML = `<span>© ${new Date().getFullYear()} ${esc(SITE.name)}</span>
    <span>${SITE.links.map((l) => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a>`).join(' · ')} · ${(SITE.contacts || []).length ? `<a href="mailto:${esc(SITE.contacts[0].email)}">Email</a> · ` : ''}<a href="#/archive">Archive</a> · <a href="#/about">About</a></span>`;
  window.addEventListener('hashchange', route);
  route();
})();
