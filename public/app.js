'use strict';
/* LUMORA clean — TMDB data, Vidora/Vidy playback, local accounts.
   Logic reused from production; UI rebuilt from zero. */
const API_KEY = '713e5af0bbfe1f11c6dca936987279ad';
const API = 'https://api.themoviedb.org/3';
const IMG = 'https://image.tmdb.org/t/p/';
const app = document.getElementById('app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const titleOf = m => m.title || m.name || 'Untitled';
const yearOf = m => (m.release_date || m.first_air_date || '').slice(0, 4);
const typeOf = m => m.media_type || (m.first_air_date ? 'tv' : 'movie');
const GENRES = {28:'Action',12:'Adventure',16:'Animation',35:'Comedy',80:'Crime',99:'Documentary',18:'Drama',10751:'Family',14:'Fantasy',36:'History',27:'Horror',9648:'Mystery',10749:'Romance',878:'Sci-Fi',53:'Thriller',37:'Western',10759:'Action & Adventure',10765:'Sci-Fi & Fantasy',10768:'War & Politics',10762:'Kids',10763:'News',10764:'Reality',10766:'Soap',10767:'Talk'};
const STUDIOS = [
  {kind:'network',id:213,name:'Netflix',logo:'/wwemzKWzjKYJFfCeiB57q3r4Bcm.png'},
  {kind:'network',id:2739,name:'Disney+',logo:'/1edZOYAfoyZyZ3rklNSiUpXX30Q.png'},
  {kind:'company',id:174,name:'Warner Bros.',logo:'/zhD3hhtKB5qyv7ZeL4uLpNxgMVU.png'},
  {kind:'company',id:33,name:'Universal',logo:'/8lvHyhjr8oUKOOy2dKXoALWKdp0.png'},
  {kind:'company',id:4,name:'Paramount',logo:'/jay6WcMgagAklUt7i9Euwj1pzTF.png'},
  {kind:'company',id:34,name:'Sony Pictures',logo:'/xAb1o9HrSvKBo9mnXC8fJKDNu00.png'},
  {kind:'network',id:3186,name:'HBO Max',logo:'/nmU0UMDJB3dRRQSTUqawzF2Od1a.png'},
  {kind:'network',id:1024,name:'Prime Video',logo:'/w7HfLNm9CWwRmAMU58udl2L7We7.png'},
  {kind:'network',id:2552,name:'Apple TV+',logo:'/bngHRFi794mnMq34gfVcm9nDxN1.png'}
];

/* ---------- TMDB with session cache ---------- */
const cache = new Map();
async function tmdb(path, params = {}) {
  const url = new URL(API + path);
  url.searchParams.set('api_key', API_KEY);
  for (const [k, v] of Object.entries(params)) if (v != null) url.searchParams.set(k, v);
  const key = url.toString();
  if (cache.has(key)) return cache.get(key);
  try {
    const hit = JSON.parse(sessionStorage.getItem('lumora_cache') || '{}')[key];
    if (hit && Date.now() - hit.at < 3e5) { cache.set(key, hit.data); return hit.data; }
  } catch (e) {}
  const p = fetch(key).then(r => { if (!r.ok) throw new Error('TMDB ' + r.status); return r.json(); });
  cache.set(key, p);
  const data = await p;
  cache.set(key, data);
  try {
    const store = JSON.parse(sessionStorage.getItem('lumora_cache') || '{}');
    store[key] = { at: Date.now(), data };
    const keys = Object.keys(store);
    if (keys.length > 40) keys.slice(0, 20).forEach(k => delete store[k]);
    sessionStorage.setItem('lumora_cache', JSON.stringify(store));
  } catch (e) {}
  return data;
}

/* ---------- Local state: watchlist / continue / account / profile ---------- */
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
const inWatchlist = id => store.get('streamverse_watchlist', []).some(m => m.id === id);
function toggleWatchlist(m) {
  let list = store.get('streamverse_watchlist', []);
  if (list.some(x => x.id === m.id)) list = list.filter(x => x.id !== m.id);
  else list.unshift({ id: m.id, title: titleOf(m), poster_path: m.poster_path, backdrop_path: m.backdrop_path, vote_average: m.vote_average, media_type: typeOf(m), release_date: m.release_date, first_air_date: m.first_air_date });
  store.set('streamverse_watchlist', list);
  return inWatchlist(m.id);
}
function markContinue(m) {
  let list = store.get('zeus_continue_watching_v1', []);
  list = list.filter(x => x.id !== m.id);
  list.unshift({ id: m.id, title: titleOf(m), poster_path: m.poster_path, backdrop_path: m.backdrop_path, vote_average: m.vote_average, media_type: typeOf(m), at: Date.now() });
  store.set('zeus_continue_watching_v1', list.slice(0, 20));
}

/* ---------- Cards ---------- */
const playSvg = '<svg viewBox="0 0 24 24"><path d="M6 4l14 8-14 8z"/></svg>';
function landscapeCard(m) {
  const art = m.backdrop_path || m.poster_path;
  return `<a class="card" href="#/title/${typeOf(m)}/${m.id}" aria-label="${esc(titleOf(m))}">
    <div class="card-art">${art ? `<img loading="lazy" decoding="async" width="500" height="472" src="${IMG}w500${art}" srcset="${IMG}w300${art} 300w, ${IMG}w500${art} 500w" sizes="(max-width:900px) 62vw, 272px" alt="">` : ''}</div>
    <div class="card-shade"><div class="card-title">${esc(titleOf(m))}</div>
    <div class="card-sub"><span class="card-play">${playSvg}</span><span>${yearOf(m)}</span><span><span class="star">★</span> ${(m.vote_average || 0).toFixed(1)}</span></div></div></a>`;
}
function posterCard(m) {
  return `<a class="poster-card" href="#/title/${typeOf(m)}/${m.id}">
    <div class="art">${m.poster_path ? `<img loading="lazy" decoding="async" width="342" height="513" src="${IMG}w342${m.poster_path}" alt="">` : ''}</div>
    <div class="info"><div class="t">${esc(titleOf(m))}</div>
    <div class="s">${yearOf(m)} · <span class="star">★</span> ${(m.vote_average || 0).toFixed(1)}</div></div></a>`;
}
function shelf(title, sub, items, seeAll) {
  if (!items.length) return '';
  return `<section class="section"><div class="section-head"><div><h2>${esc(title)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}</div>
    ${seeAll ? `<a class="see-all" href="${seeAll}">See All →</a>` : ''}</div>
    <div class="shelf-wrap"><button class="shelf-arrow prev" aria-label="Scroll left">‹</button>
    <div class="shelf">${items.map(landscapeCard).join('')}</div>
    <button class="shelf-arrow next" aria-label="Scroll right">›</button></div></section>`;
}
function wireShelves(root = document) {
  root.querySelectorAll('.shelf-wrap').forEach(wrap => {
    const el = wrap.querySelector('.shelf');
    const step = () => el.clientWidth * 0.85;
    wrap.querySelector('.prev').onclick = () => el.scrollBy({ left: -step(), behavior: 'smooth' });
    wrap.querySelector('.next').onclick = () => el.scrollBy({ left: step(), behavior: 'smooth' });
    let down = false, startX = 0, startL = 0, moved = false;
    el.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; moved = false; startX = e.clientX; startL = el.scrollLeft; });
    el.addEventListener('pointermove', e => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 6) { moved = true; el.classList.add('dragging'); }
      if (moved) el.scrollLeft = startL - dx;
    });
    const up = () => { down = false; el.classList.remove('dragging'); setTimeout(() => moved = false, 50); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', up);
    el.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
  });
}
const loading = `<section class="hero"><div class="hero-shade"></div><div class="hero-body"><span class="pill">🔥 Trending Now</span><h1>Lumora</h1></div></section><div class="studio" style="min-height:118px"></div><section class="section" style="min-height:340px"></section>`;
const fail = e => `<div class="empty"><h2>Something went wrong</h2><p>${esc(e.message)}</p><p style="margin-top:16px"><button class="btn btn-primary" onclick="location.reload()">Retry</button></p></div>`;

/* ---------- Home ---------- */
let heroTimer = null;
async function viewHome() {
  app.innerHTML = loading;
  const [trending, popular, series, top] = await Promise.all([
    tmdb('/trending/all/week'), tmdb('/movie/popular'), tmdb('/tv/popular'), tmdb('/movie/top_rated')
  ]);
  const heroes = trending.results.filter(m => m.backdrop_path).slice(0, 5);
  const cont = store.get('zeus_continue_watching_v1', []);
  const watch = store.get('streamverse_watchlist', []);
  app.innerHTML = `
    <section class="hero" id="hero"></section>
    <div class="studio">
      <div><h2><span class="star">★</span> Studio Network</h2><p>World-class studios, premium content.</p></div>
      <div class="studio-logos">${STUDIOS.map(s => `<button data-studio="${s.kind}:${s.id}:${esc(s.name)}" aria-label="${esc(s.name)}"><img loading="lazy" src="${IMG}w300${s.logo}" alt="${esc(s.name)}"></button>`).join('')}</div>
    </div>
    ${shelf('Popular Movies', 'Most watched this week', popular.results, '#/movies')}
    ${cont.length ? shelf('Continue Watching', 'Pick up where you left off', cont) : ''}
    ${shelf('Trending Now', 'What everyone is watching', trending.results)}
    ${shelf('Popular Series', 'Binge-worthy shows', series.results, '#/series')}
    ${watch.length ? shelf('My List', 'Saved by you', watch) : ''}
    ${shelf('Top Rated', 'The all-time greats', top.results, '#/movies')}`;
  document.querySelectorAll('[data-studio]').forEach(b => b.onclick = () => {
    const [kind, id, name] = b.dataset.studio.split(':');
    location.hash = `#/studio/${kind}/${id}/${encodeURIComponent(name)}`;
  });
  wireShelves();
  let i = 0;
  const heroEl = document.getElementById('hero');
  const paint = () => {
    const m = heroes[i];
    const words = titleOf(m).split(' ');
    const cut = Math.max(1, Math.ceil(words.length / 2));
    const t = esc(words.slice(0, cut).join(' ')) + (words.length > cut ? ` <span class="accent">${esc(words.slice(cut).join(' '))}</span>` : '');
    const genres = (m.genre_ids || []).slice(0, 3).map(g => GENRES[g]).filter(Boolean).join(' • ');
    heroEl.innerHTML = `
      <div class="hero-art hero-fade"><img fetchpriority="high" src="${IMG}w1280${m.backdrop_path}" srcset="${IMG}w780${m.backdrop_path} 780w, ${IMG}w1280${m.backdrop_path} 1280w" sizes="100vw" alt=""></div>
      <div class="hero-shade"></div>
      <div class="hero-body">
        <span class="pill">🔥 Trending Now</span>
        <h1>${t}</h1>
        <p class="hero-tag">${esc(m.overview || '')}</p>
        <div class="meta"><span><span class="star">★</span> ${(m.vote_average || 0).toFixed(1)}/10</span><span>${yearOf(m)}</span>${genres ? `<span>${esc(genres)}</span>` : ''}</div>
        <div class="hero-actions">
          <a class="btn btn-primary" href="#/watch/${typeOf(m)}/${m.id}">${playSvg} Watch Now</a>
          <a class="btn btn-glass" href="#/title/${typeOf(m)}/${m.id}">ⓘ More Info</a>
          <button class="btn btn-glass btn-round" id="hero-plus" aria-label="Add to My List">${inWatchlist(m.id) ? '✓' : '+'}</button>
        </div>
      </div>
      <div class="hero-nav"><button id="hero-prev" aria-label="Previous">‹</button><button id="hero-next" aria-label="Next">›</button></div>
      <div class="hero-dots">${heroes.map((_, d) => `<i class="${d === i ? 'on' : ''}"></i>`).join('')}</div>`;
    heroEl.querySelector('#hero-plus').onclick = e => { e.currentTarget.textContent = toggleWatchlist(m) ? '✓' : '+'; };
    heroEl.querySelector('#hero-prev').onclick = () => go(i - 1);
    heroEl.querySelector('#hero-next').onclick = () => go(i + 1);
  };
  const go = n => { i = (n + heroes.length) % heroes.length; paint(); restart(); };
  const restart = () => { clearInterval(heroTimer); heroTimer = setInterval(() => { if (!document.hidden && location.hash === '#/' || location.hash === '') go(i + 1); }, 6500); };
  paint(); restart();
}

/* ---------- Browse grids (movies / series / categories / studio / search) ---------- */
async function gridPage({ heading, lede, fetcher, chips }) {
  app.innerHTML = `<div class="page"><h1>${esc(heading)}</h1><p class="lede">${esc(lede)}</p>
    ${chips || ''}<div class="grid" id="grid">${'<div class="skeleton" style="aspect-ratio:2/3"></div>'.repeat(12)}</div>
    <button class="btn btn-glass load-more" id="more" hidden>Load More</button></div>`;
  let page = 1, total = 1;
  const grid = document.getElementById('grid'), more = document.getElementById('more');
  const load = async () => {
    const data = await fetcher(page);
    total = data.total_pages || 1;
    const items = data.results.filter(m => m.poster_path);
    grid.innerHTML = (page === 1 ? '' : grid.innerHTML) + items.map(posterCard).join('');
    if (!items.length && page === 1) grid.innerHTML = '<p class="notice">Nothing found.</p>';
    more.hidden = page >= total;
  };
  more.onclick = () => { page++; load().catch(e => grid.innerHTML = fail(e)); };
  await load();
  return { reload: () => { page = 1; grid.innerHTML = ''; return load(); } };
}
const viewMovies = () => gridPage({ heading: 'Movies', lede: 'Popular films, updated daily from TMDB.', fetcher: p => tmdb('/movie/popular', { page: p }) });
const viewSeries = () => gridPage({ heading: 'Series', lede: 'Popular shows everyone is talking about.', fetcher: p => tmdb('/tv/popular', { page: p }) });
async function viewCategories() {
  const list = Object.entries(GENRES).slice(0, 16);
  let genre = 28;
  const chips = `<div class="chips">${list.map(([id, name]) => `<button class="chip-btn${+id === genre ? ' active' : ''}" data-genre="${id}">${name}</button>`).join('')}</div>`;
  const ctl = await gridPage({ heading: 'Categories', lede: 'Browse movies by genre.', chips, fetcher: p => tmdb('/discover/movie', { page: p, with_genres: genre, sort_by: 'popularity.desc' }) });
  document.querySelectorAll('[data-genre]').forEach(b => b.onclick = () => {
    genre = +b.dataset.genre;
    document.querySelectorAll('[data-genre]').forEach(x => x.classList.toggle('active', x === b));
    ctl.reload();
  });
}
const viewStudio = (kind, id, name) => gridPage({
  heading: decodeURIComponent(name), lede: 'Titles from this studio / network.',
  fetcher: p => tmdb('/discover/movie', { page: p, [kind === 'network' ? 'with_networks' : 'with_companies']: id, sort_by: 'popularity.desc' })
});
async function viewSearch(q = '') {
  app.innerHTML = `<div class="page"><h1>Search</h1><p class="lede">Movies and series, instantly.</p>
    <input class="input" id="search-input" type="search" placeholder="Search titles..." value="${esc(q)}" style="width:min(560px,100%);margin-bottom:28px" aria-label="Search titles">
    <div class="grid" id="grid"></div></div>`;
  const input = document.getElementById('search-input'), grid = document.getElementById('grid');
  let timer;
  const run = async () => {
    const query = input.value.trim();
    if (!query) { grid.innerHTML = '<p class="notice">Start typing to search.</p>'; return; }
    const data = await tmdb('/search/multi', { query });
    const items = data.results.filter(m => m.poster_path && m.media_type !== 'person');
    grid.innerHTML = items.length ? items.map(posterCard).join('') : '<p class="notice">No results.</p>';
  };
  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 350); });
  input.focus();
  if (q) run();
}

/* ---------- Detail ---------- */
async function viewDetail(type, id) {
  app.innerHTML = loading;
  const m = await tmdb(`/${type}/${id}`, { append_to_response: 'credits,videos,similar' });
  const runtime = m.runtime ? `${m.runtime} min` : (m.episode_run_time?.[0] ? `${m.episode_run_time[0]} min / ep` : '');
  const genres = (m.genres || []).map(g => g.name).join(' • ');
  app.innerHTML = `
    <section class="detail-hero">
      <div class="hero-art">${m.backdrop_path ? `<img fetchpriority="high" src="${IMG}w1280${m.backdrop_path}" alt="">` : ''}</div>
      <div class="hero-shade"></div>
      <div class="detail-body">
        <span class="pill">${type === 'tv' ? 'Series' : 'Movie'}</span>
        <h1>${esc(titleOf(m))}</h1>
        <div class="meta"><span><span class="star">★</span> ${(m.vote_average || 0).toFixed(1)}/10</span><span>${yearOf(m)}</span>${runtime ? `<span>${runtime}</span>` : ''}${genres ? `<span>${esc(genres)}</span>` : ''}</div>
        <p class="overview">${esc(m.overview || '')}</p>
        <div class="hero-actions" style="margin-top:26px">
          <a class="btn btn-primary" href="#/watch/${type}/${id}">${playSvg} Watch Now</a>
          <button class="btn btn-glass" id="detail-plus">${inWatchlist(m.id) ? '✓ In My List' : '+ My List'}</button>
        </div>
      </div>
    </section>
    ${m.credits?.cast?.length ? `<section class="section"><div class="section-head"><div><h2>Cast</h2></div></div>
      <div class="cast">${m.credits.cast.slice(0, 16).map(c => `<figure>${c.profile_path ? `<img loading="lazy" src="${IMG}w185${c.profile_path}" alt="">` : '<img alt="">'}<figcaption>${esc(c.name)}<br><small>${esc(c.character || '')}</small></figcaption></figure>`).join('')}</div></section>` : ''}
    ${shelf('More Like This', '', (m.similar?.results || []).map(x => ({ ...x, media_type: type })))}`;
  document.getElementById('detail-plus').onclick = e => { e.currentTarget.textContent = toggleWatchlist({ ...m, media_type: type }) ? '✓ In My List' : '+ My List'; };
  wireShelves();
}

/* ---------- Watch (playback preserved: Vidora + Vidy) ---------- */
async function viewWatch(type, id) {
  app.innerHTML = loading;
  const m = await tmdb(`/${type}/${id}`);
  markContinue({ ...m, media_type: type });
  const seasons = type === 'tv' ? (m.seasons || []).filter(s => s.season_number > 0) : [];
  let season = 1, episode = 1, server = store.get('zeus_watch_server', { id: 'vidora' }).id || 'vidora';
  const embedUrl = () => server === 'vidy'
    ? (type === 'tv' ? `https://vidy.st/embed/tv/${id}/${season}/${episode}` : `https://vidy.st/embed/movie/${id}`)
    : (type === 'tv' ? `https://vidora.ac/tv/${id}/${season}/${episode}` : `https://vidora.ac/movie/${id}`);
  app.innerHTML = `<div class="player-wrap">
    <h1 style="font-size:clamp(26px,3.4vw,42px);letter-spacing:-.8px;margin-bottom:18px">${esc(titleOf(m))}</h1>
    <div class="player"><iframe id="player-frame" title="Player" allowfullscreen allow="autoplay; encrypted-media; fullscreen; picture-in-picture" referrerpolicy="origin"></iframe></div>
    <div class="server-row" role="group" aria-label="Server">
      ${['vidora', 'vidy'].map(s => `<button class="chip-btn${s === server ? ' active' : ''}" data-server="${s}">${s === 'vidora' ? 'Vidora' : 'Vidy'}</button>`).join('')}
      <a class="chip-btn" href="#/title/${type}/${id}">ⓘ Details</a>
    </div>
    ${seasons.length ? `<label style="font-weight:700;display:block;margin-top:10px">Season
      <select class="input" id="season-select" style="margin-left:12px">${seasons.map(s => `<option value="${s.season_number}">Season ${s.season_number}</option>`).join('')}</select></label>
      <div class="ep-grid" id="ep-grid"></div>` : ''}
    <p class="notice" style="margin-top:22px">Lumora does not host videos — playback is provided by third-party servers. If one server fails, switch to the other.</p>
  </div>`;
  const frame = document.getElementById('player-frame');
  const play = () => { frame.src = embedUrl(); };
  document.querySelectorAll('[data-server]').forEach(b => b.onclick = () => {
    server = b.dataset.server; store.set('zeus_watch_server', { id: server });
    document.querySelectorAll('[data-server]').forEach(x => x.classList.toggle('active', x === b));
    play();
  });
  const paintEpisodes = () => {
    const s = seasons.find(x => x.season_number === season);
    const count = s?.episode_count || 1;
    document.getElementById('ep-grid').innerHTML =
      Array.from({ length: count }, (_, i) => `<button class="ep-btn${i + 1 === episode ? ' active' : ''}" data-ep="${i + 1}">${i + 1}</button>`).join('');
    document.querySelectorAll('[data-ep]').forEach(b => b.onclick = () => { episode = +b.dataset.ep; paintEpisodes(); play(); });
  };
  if (seasons.length) {
    document.getElementById('season-select').onchange = e => { season = +e.target.value; episode = 1; paintEpisodes(); play(); };
    paintEpisodes();
  }
  play();
}

/* ---------- Settings / profiles / account ---------- */
function currentProfile() { return store.get('lumora_profile', { name: 'Mohamed', avatar: 'avatars/avatar-1.svg' }); }
function viewSettings() {
  const bright = document.documentElement.dataset.theme === 'bright';
  const user = store.get('zeus_current_user', null);
  const profile = currentProfile();
  app.innerHTML = `<div class="page"><h1>Settings</h1><p class="lede">Profiles, appearance and your account.</p>
    <div class="panel" style="margin-bottom:26px"><h2>Who's Watching?</h2>
      <div class="profiles">${[1,2,3,4,5,6,7,8].map(n => `
        <button class="profile${profile.avatar === `avatars/avatar-${n}.svg` ? ' active' : ''}" data-avatar="${n}">
          <img src="avatars/avatar-${n}.svg" alt="Profile ${n}"><span>Profile ${n}</span></button>`).join('')}
      </div></div>
    <div class="panel" style="margin-bottom:26px"><h2>Appearance</h2>
      <div class="row"><div><strong>Light theme</strong><p>Off-white &amp; violet, easy in daylight.</p></div>
        <button class="switch" id="theme-switch" role="switch" aria-checked="${bright}" aria-label="Light theme"></button></div>
      <div class="row"><div><strong>Reduce motion</strong><p>Follows your system setting automatically.</p></div><span class="notice">System</span></div>
    </div>
    <div class="panel"><h2>Account</h2>
      ${user ? `<div class="row"><div><strong>${esc(user.email)}</strong><p>Signed in on this device.</p></div>
        <button class="btn btn-glass" id="sign-out" style="color:var(--text);border-color:var(--line)">Sign Out</button></div>`
      : `<form class="form" id="auth-form" style="margin-top:14px">
          <label>Email<input class="input" name="email" type="email" required autocomplete="email"></label>
          <label>Password<input class="input" name="password" type="password" required minlength="4" autocomplete="current-password"></label>
          <p class="error" id="auth-error" hidden></p>
          <div style="display:flex;gap:12px"><button class="btn btn-primary" type="submit">Sign In</button>
          <button class="btn btn-glass" type="button" id="sign-up" style="color:var(--text);border-color:var(--line)">Create Account</button></div>
          <p class="notice">Local account on this device — same storage as before.</p></form>`}
      <div class="row"><div><strong>My List</strong><p>${store.get('streamverse_watchlist', []).length} saved titles</p></div><a class="see-all" href="#/">View on Home</a></div>
    </div></div>`;
  document.querySelectorAll('[data-avatar]').forEach(b => b.onclick = () => {
    const p = { name: 'Profile ' + b.dataset.avatar, avatar: `avatars/avatar-${b.dataset.avatar}.svg` };
    store.set('lumora_profile', p);
    document.getElementById('nav-avatar').src = p.avatar;
    viewSettings();
  });
  document.getElementById('theme-switch').onclick = e => {
    const on = e.currentTarget.getAttribute('aria-checked') !== 'true';
    setTheme(on ? 'bright' : 'dark'); viewSettings();
  };
  const hash = async (email, pw) => { const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(email + ':' + pw));
      return Array.from(new Uint8Array(d)).map(b => b.toString(16).padStart(2, '0')).join(''); };
  const form = document.getElementById('auth-form');
  if (form) {
    const attempt = async create => {
      const email = form.email.value.trim().toLowerCase(), pw = form.password.value;
      const users = store.get('zeus_users', []);
      const found = users.find(u => u.email === email);
      const err = document.getElementById('auth-error');
      if (create && found) { err.textContent = 'Account already exists — sign in.'; err.hidden = false; return; }
      if (!create && (!found || found.passwordHash !== await hash(email, pw))) { err.textContent = 'Wrong email or password.'; err.hidden = false; return; }
      if (create) { users.push({ id: Date.now(), email, passwordHash: await hash(email, pw), createdAt: Date.now() }); store.set('zeus_users', users); }
      store.set('zeus_current_user', { id: found?.id || Date.now(), email, loginAt: Date.now() });
      viewSettings();
    };
    form.onsubmit = e => { e.preventDefault(); attempt(false); };
    document.getElementById('sign-up').onclick = () => attempt(true);
  }
  const out = document.getElementById('sign-out');
  if (out) out.onclick = () => { localStorage.removeItem('zeus_current_user'); viewSettings(); };
}

/* ---------- Theme / nav / router ---------- */
function setTheme(t) {
  document.documentElement.dataset.theme = t;
  try { localStorage.setItem('lumora_theme', t); } catch (e) {}
}
document.getElementById('theme-btn').onclick = () =>
  setTheme(document.documentElement.dataset.theme === 'bright' ? 'dark' : 'bright');
document.getElementById('profile-btn').onclick = () => location.hash = '#/settings';
document.getElementById('nav-avatar').src = currentProfile().avatar;
let searchTimer;
document.getElementById('nav-search').addEventListener('input', e => {
  clearTimeout(searchTimer);
  const q = e.target.value.trim();
  searchTimer = setTimeout(() => { if (q) location.hash = '#/search/' + encodeURIComponent(q); }, 450);
});
function setActive(route) {
  document.querySelectorAll('[data-route]').forEach(a => a.classList.toggle('active', a.dataset.route === route));
}
async function router() {
  clearInterval(heroTimer);
  const parts = location.hash.replace(/^#\//, '').split('/').filter(Boolean);
  const [head, a, b, c] = parts;
  window.scrollTo(0, 0);
  try {
    if (!head) { setActive('home'); await viewHome(); }
    else if (head === 'movies') { setActive('movies'); await viewMovies(); }
    else if (head === 'series') { setActive('series'); await viewSeries(); }
    else if (head === 'categories') { setActive('categories'); await viewCategories(); }
    else if (head === 'search') { setActive('search'); await viewSearch(a ? decodeURIComponent(a) : ''); }
    else if (head === 'title') { setActive(''); await viewDetail(a, b); }
    else if (head === 'watch') { setActive(''); await viewWatch(a, b); }
    else if (head === 'studio') { setActive(''); await viewStudio(a, b, c); }
    else if (head === 'settings') { setActive('settings'); viewSettings(); }
    else { setActive(''); app.innerHTML = `<div class="empty" style="padding-top:180px"><h2>Page not found</h2><p><a href="#/" style="color:var(--violet2);font-weight:700">Back to Home</a></p></div>`; }
  } catch (e) { app.innerHTML = fail(e); }
}
window.addEventListener('hashchange', router);
router();
