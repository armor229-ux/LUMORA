/* LUMORA iOS premium preview v2 — dynamic radiant background, local
   Netflix-style profiles, iOS settings extras. Preview only:
   no playback, player, ads or data changes. All localStorage. */
(function () {
  'use strict';
  var PROFILES_KEY = 'zeus_ios_profiles_v1';
  var ACTIVE_KEY = 'zeus_ios_active_profile';
  var WATCHLIST_KEY = 'streamverse_watchlist';
  var PRESETS = [1,2,3,4,5,6,7,8].map(function (n) { return 'avatars/avatar-' + n + '.svg'; });
  function lsGet(k, fb) { try { var v = localStorage.getItem(k); return v == null ? fb : JSON.parse(v); } catch (e) { return fb; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function uid() { return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  /* ---------- Dynamic radiant frosty background ---------- */
  var radiant = document.createElement('div');
  radiant.className = 'ios-radiant'; radiant.setAttribute('aria-hidden', 'true');
  radiant.innerHTML = '<div class="ios-radiant-img"></div><div class="ios-radiant-img"></div><div class="ios-radiant-layer on"></div><div class="ios-radiant-layer"></div>';
  document.body.prepend(radiant);
  var layers = radiant.querySelectorAll('.ios-radiant-layer');
  var imgLayers = radiant.querySelectorAll('.ios-radiant-img');
  var front = 0, imgFront = 0, lastArt = '';
  /* v15: colours glide, never jump. Root --rad vars (html bg,
     title flow, glows) are interpolated in JS because CSS
     cannot transition gradient/custom-property colours; the
     art image crossfades between two layers. */
  /* v16 perf root fix: the old glide wrote --rad1/2/3 on <html>
     every animation frame for 1.8s. Every title/panel/switch using
     var(--rad*) was style-invalidated + repainted each frame —
     during hero rotation AND while scrolling below. Now the two
     gradient layers crossfade by OPACITY only (compositor work,
     zero repaint): target colours go on the back layer, it fades
     in over the front. <html> vars (titles/switches) update ONCE,
     mid-fade, so the whole-page recalc happens a single time. */
  var radTimer = 0;
  function setRadiant(colors, art) {
    var back = layers[1 - front];
    ['--rad1', '--rad2', '--rad3'].forEach(function (v, i) {
      back.style.setProperty(v, colors[i]);
    });
    back.classList.add('on');
    layers[front].classList.remove('on');
    front = 1 - front;
    clearTimeout(radTimer);
    radTimer = setTimeout(function () {
      ['--rad1', '--rad2', '--rad3'].forEach(function (v, i) {
        document.documentElement.style.setProperty(v, colors[i]);
      });
    }, 900);
    if (art) {
      var backImg = imgLayers[1 - imgFront];
      backImg.style.backgroundImage = 'url("' + art + '")';
      backImg.classList.add('on'); imgLayers[imgFront].classList.remove('on');
      imgFront = 1 - imgFront;
    }
  }
  function boost(r, g, b) { // v16 cinematic tone-map: keep the movie
    // hue, kill saturation/brightness so no page turns blue-magenta
    // or orange; one identity everywhere.
    var avg = (r + g + b) / 3;
    var c = [r, g, b].map(function (v) { return avg + (v - avg) * .42; });
    var m = Math.max(c[0], c[1], c[2], 1), s = Math.min(1.15, 138 / m);
    return c.map(function (v) {
      return Math.round(Math.max(26, Math.min(150, v * s + 14)));
    }).join(',');
  }
  function sampleArt(art, title) {
    /* sample a small size, never decode the 1.7MB original;
       radiant art layer uses w780 (blurred anyway) */
    var small = art.replace(/\/t\/p\/(original|w1280|w780|w500)\//, '/t/p/w300/');
    var glow = art.replace(/\/t\/p\/(original|w1280|w780|w500)\//, '/t/p/w300/');
    var img = new Image(); img.crossOrigin = 'anonymous';
    img.onload = function () {
      try {
        var c = document.createElement('canvas'); c.width = 48; c.height = 27;
        var x = c.getContext('2d'); x.drawImage(img, 0, 0, 48, 27);
        var d = x.getImageData(0, 0, 48, 27).data;
        var sums = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], counts = [0, 0, 0];
        for (var j = 0; j < d.length; j += 4) {
          var px2 = (j / 4) % 48, z = px2 < 16 ? 0 : px2 < 32 ? 1 : 2;
          var sat2 = Math.max(d[j], d[j + 1], d[j + 2]) - Math.min(d[j], d[j + 1], d[j + 2]);
          var w2 = 1 + sat2 / 36;
          sums[z][0] += d[j] * w2; sums[z][1] += d[j + 1] * w2; sums[z][2] += d[j + 2] * w2; counts[z] += w2;
        }
        var colors = sums.map(function (s, i) { return boost(s[0] / counts[i], s[1] / counts[i], s[2] / counts[i]); });
        setRadiant(colors, glow);
      } catch (e) { fallbackPalette(title, glow); }
    };
    img.onerror = function () { fallbackPalette(title, glow); };
    img.src = small;
  }
  function fallbackPalette(title, art) {
    var h = 0, t = String(title || 'zeus');
    for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 360;
    function hsl(hue) {
      var c = document.createElement('canvas'); c.width = c.height = 1;
      var x = c.getContext('2d'); x.fillStyle = 'hsl(' + hue + ',85%,62%)'; x.fillRect(0, 0, 1, 1);
      var d = x.getImageData(0, 0, 1, 1).data; return d[0] + ',' + d[1] + ',' + d[2];
    }
    setRadiant([hsl(h), hsl((h + 55) % 360), hsl((h + 150) % 360)], art);
  }
  function syncRadiant() {
    var slide = document.querySelector('.hero-slide.active') || document.querySelector('.hero-slide');
    var bd = slide && slide.querySelector('.hero-backdrop');
    var bg = bd && bd.style.backgroundImage;
    var m = bg && bg.match(/url\(["']?([^"')]+)["']?\)/);
    if (!m) { /* detail page: sample the selected movie backdrop */
      var cine = document.getElementById('cine-backdrop');
      var cm = cine && cine.style.backgroundImage.match(/url\(["']?([^"')]+)["']?\)/);
      var src = cm && cm[1];
      if (!src) { var art = document.getElementById('detail-backdrop') ||
          document.querySelector('.detail-backdrop-wrap img,.detail-backdrop,#watch-info-poster-img');
        src = art && (art.currentSrc || art.src); }
      if (src && /^https:\/\/image\.tmdb\.org\//.test(src)) m = [src, src];
    }
    if (!m) { /* non-hero page: subtle identity palette, never default neon */
      if (!heroEl && lastArt !== 'subtle') { lastArt = 'subtle';
        setRadiant(['64,70,110', '92,64,98', '54,88,110'], null); }
      return;
    }
    if (m[1] === lastArt) return;
    lastArt = m[1];
    var title = (slide && slide.querySelector('.hero-title')) ||
      document.querySelector('.detail-title,h1');
    sampleArt(m[1], title && title.textContent);
  }
  var heroEl = document.getElementById('hero');
  if (heroEl) {
    new MutationObserver(syncRadiant).observe(heroEl, { subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
  }
  syncRadiant(); setTimeout(syncRadiant, 1500); setTimeout(syncRadiant, 4000); setTimeout(syncRadiant, 8000);
  ['detail-backdrop', 'cine-backdrop', 'watch-info-poster-img'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) new MutationObserver(syncRadiant).observe(el,
      { attributes: true, attributeFilter: ['src', 'style'] });
  });

  /* ---------- Local profiles (Netflix-style, this browser only) ---------- */
  function getProfiles() { var p = lsGet(PROFILES_KEY, []); return Array.isArray(p) ? p : []; }
  function saveProfiles(p) { lsSet(PROFILES_KEY, p); }
  function activeId() { try { return localStorage.getItem(ACTIVE_KEY); } catch (e) { return null; } }
  function activeProfile() { var id = activeId(); return getProfiles().filter(function (p) { return p.id === id; })[0] || null; }
  function avatarHtml(p, cls) {
    var src = p.photo || PRESETS[((p.preset || 0) % PRESETS.length + PRESETS.length) % PRESETS.length];
    return '<span class="ios-avatar ' + (cls || '') + '"><img src="' + src + '" alt="" draggable="false"></span>';
  }
  function switchProfile(id) {
    var old = activeId();
    if (old && old !== id) { // park current My List under the old profile
      try { localStorage.setItem('zeus_ios_watchlist_' + old, localStorage.getItem(WATCHLIST_KEY) || '[]'); } catch (e) {}
    }
    try {
      localStorage.setItem(ACTIVE_KEY, id);
      var mine = localStorage.getItem('zeus_ios_watchlist_' + id);
      if (mine != null) localStorage.setItem(WATCHLIST_KEY, mine);
      sessionStorage.setItem('zeus_ios_profile_chosen', '1');
    } catch (e) {}
    renderChip(); closePicker();
    window.dispatchEvent(new CustomEvent('zeus-profile-change', { detail: { id: id } }));
  }

  var overlay = null;
  function closePicker() { if (overlay) { overlay.classList.remove('open'); setTimeout(function () { overlay && overlay.remove(); overlay = null; }, 450); } }
  function openPicker(manage) {
    closePicker();
    var profiles = getProfiles(), active = activeId();
    overlay = document.createElement('div');
    overlay.className = 'ios-profiles-overlay'; overlay.setAttribute('role', 'dialog'); overlay.setAttribute('aria-label', "Who's watching?");
    overlay.innerHTML =
      '<div class="ios-profiles-panel"><h2>Who&rsquo;s watching?</h2>' +
      '<p class="ios-profiles-sub">Choose your profile</p>' +
      '<div class="ios-profiles-grid">' +
      profiles.map(function (p) {
        return '<button type="button" class="ios-profile-tile' + (p.id === active ? ' active' : '') + '" data-pick="' + p.id + '">' +
          avatarHtml(p) + '<span class="ios-profile-name">' + esc(p.name) + '</span></button>';
      }).join('') +
      (profiles.length < 5 ? '<button type="button" class="ios-profile-tile ios-profile-add" data-add="1"><span class="ios-avatar">+</span><span class="ios-profile-name">Add profile</span></button>' : '') +
      '</div><div class="ios-editor-slot"></div>' +
      '<div class="ios-profiles-actions">' +
      (profiles.length ? '<button type="button" class="ios-glass-btn" data-manage="1">' + (manage ? 'Done' : 'Manage profiles') + '</button>' : '') +
      '<button type="button" class="ios-glass-btn" data-close="1">Close</button></div></div>';
    document.body.appendChild(overlay);
    requestAnimationFrame(function () { overlay.classList.add('open'); });
    overlay.addEventListener('click', function (e) { if (e.target === overlay) closePicker(); });
    overlay.querySelector('[data-close]').addEventListener('click', closePicker);
    var manageBtn = overlay.querySelector('[data-manage]');
    if (manageBtn) manageBtn.addEventListener('click', function () { openPicker(!manage); });
    overlay.querySelectorAll('[data-pick]').forEach(function (tile) {
      tile.addEventListener('click', function () {
        var id = tile.getAttribute('data-pick');
        if (manage) showEditor(getProfiles().filter(function (p) { return p.id === id; })[0]);
        else switchProfile(id);
      });
    });
    var add = overlay.querySelector('[data-add]');
    if (add) add.addEventListener('click', function () { showEditor(null); });
    if (!profiles.length) showEditor(null);
  }
  function showEditor(profile) {
    var slot = overlay.querySelector('.ios-editor-slot');
    var draft = profile ? { id: profile.id, name: profile.name, preset: profile.preset || 0, photo: profile.photo || '' }
                        : { id: null, name: '', preset: getProfiles().length % PRESETS.length, photo: '' };
    slot.innerHTML =
      '<div class="ios-profile-editor"><div style="display:flex;gap:16px;align-items:center">' +
      '<span class="ios-editor-avatar">' + avatarHtml({ name: draft.name || '?', preset: draft.preset, photo: draft.photo }) + '</span>' +
      '<div><div style="font-weight:740;color:#fff;font-size:18px">' + (draft.id ? 'Edit profile' : 'New profile') + '</div>' +
      '<div style="color:#aeaeb8;font-size:13px">Choose a picture for this profile.</div></div></div>' +
      '<label for="ios-pname">Name</label><input type="text" id="ios-pname" maxlength="24" placeholder="e.g. Mohamed" value="' + esc(draft.name) + '">' +
      '<label>Colour</label><div class="ios-preset-row">' +
      PRESETS.map(function (g, i) { return '<button type="button" class="ios-preset' + (i === draft.preset && !draft.photo ? ' sel' : '') + '" data-preset="' + i + '" aria-label="Picture ' + (i + 1) + '"><img src="' + g + '" alt=""></button>'; }).join('') +
      '</div><label>Or your photo</label><input type="file" id="ios-pphoto" accept="image/*" style="color:#c7c7cc;font:inherit;font-size:14px">' +
      '<div class="ios-editor-row"><button type="button" class="ios-glass-btn primary" data-save="1">Save profile</button>' +
      (draft.id ? '<button type="button" class="ios-glass-btn danger" data-delete="1">Delete</button>' : '') +
      '<button type="button" class="ios-glass-btn" data-cancel="1">Cancel</button></div></div>';
    var bigAvatar = slot.querySelector('.ios-editor-avatar .ios-avatar');
    bigAvatar.style.width = '72px'; bigAvatar.style.height = '72px'; bigAvatar.style.fontSize = '30px'; bigAvatar.style.borderRadius = '22px';
    function refreshAvatar() {
      var name = slot.querySelector('#ios-pname').value || '?';
      slot.querySelector('.ios-editor-avatar').innerHTML = avatarHtml({ name: name, preset: draft.preset, photo: draft.photo });
      var a = slot.querySelector('.ios-editor-avatar .ios-avatar');
      a.style.width = '72px'; a.style.height = '72px'; a.style.fontSize = '30px'; a.style.borderRadius = '22px';
    }
    slot.querySelector('#ios-pname').addEventListener('input', refreshAvatar);
    slot.querySelectorAll('[data-preset]').forEach(function (b) {
      b.addEventListener('click', function () {
        draft.preset = Number(b.getAttribute('data-preset')); draft.photo = '';
        slot.querySelectorAll('.ios-preset').forEach(function (x) { x.classList.remove('sel'); });
        b.classList.add('sel'); refreshAvatar();
      });
    });
    slot.querySelector('#ios-pphoto').addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0]; if (!file) return;
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var c = document.createElement('canvas'); c.width = c.height = 256;
        var side = Math.min(img.width, img.height);
        c.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 256, 256);
        draft.photo = c.toDataURL('image/jpeg', 0.85); URL.revokeObjectURL(url); refreshAvatar();
      };
      img.src = url;
    });
    slot.querySelector('[data-cancel]').addEventListener('click', function () { slot.innerHTML = ''; });
    var del = slot.querySelector('[data-delete]');
    if (del) del.addEventListener('click', function () {
      saveProfiles(getProfiles().filter(function (p) { return p.id !== draft.id; }));
      try { localStorage.removeItem('zeus_ios_watchlist_' + draft.id); if (activeId() === draft.id) localStorage.removeItem(ACTIVE_KEY); } catch (e) {}
      renderChip(); openPicker(true);
    });
    slot.querySelector('[data-save]').addEventListener('click', function () {
      var name = slot.querySelector('#ios-pname').value.trim();
      if (!name) { slot.querySelector('#ios-pname').focus(); return; }
      var profiles = getProfiles();
      if (draft.id) {
        profiles = profiles.map(function (p) { return p.id === draft.id ? { id: p.id, name: name, preset: draft.preset, photo: draft.photo } : p; });
        saveProfiles(profiles); renderChip(); openPicker(true);
      } else {
        var created = { id: uid(), name: name, preset: draft.preset, photo: draft.photo };
        profiles.push(created); saveProfiles(profiles); switchProfile(created.id);
      }
    });
  }

  /* Header chip: active profile, tap = Who's watching? */
  function renderChip() {
    var actions = document.querySelector('.zeus-header-actions');
    if (!actions) return;
    var chip = actions.querySelector('.ios-profile-chip');
    if (!chip) {
      chip = document.createElement('button');
      chip.type = 'button'; chip.className = 'zeus-action-btn zeus-glass ios-profile-chip';
      chip.setAttribute('aria-label', 'Switch profile');
      chip.addEventListener('click', function () { openPicker(false); });
      actions.prepend(chip);
    }
    var p = activeProfile();
    chip.innerHTML = (p ? avatarHtml(p) : avatarHtml({ preset: 0, photo: '' })) +
      '<span>' + esc(p ? p.name : 'Profiles') + '</span>';
  }
  renderChip();
  window.ZeusProfiles = { open: openPicker, active: activeProfile, list: getProfiles };

  /* Netflix moment: picker once per session on home, if profiles exist */
  var chosen = false;
  try { chosen = sessionStorage.getItem('zeus_ios_profile_chosen') === '1'; } catch (e) {}
  if (heroEl && getProfiles().length > 1 && !chosen) setTimeout(function () { openPicker(false); }, 900);
  if (/[?&]profiles=1/.test(location.search)) setTimeout(function () { openPicker(false); }, 350);

  /* ---------- Settings: profiles + local account + language + about ---------- */
  var grid = document.querySelector('.settings-grid');
  if (grid) {
    var user = null;
    try { user = JSON.parse(localStorage.getItem('zeus_current_user') || 'null'); } catch (e) {}
    var p = activeProfile();
    var lang = 'en';
    try { lang = localStorage.getItem('zeus_ios_language') || 'en'; } catch (e) {}
    var card = document.createElement('section');
    card.className = 'zeus-glass settings-card';
    card.innerHTML =
      '<header class="settings-card-head"><span class="settings-card-icon tone-violet" aria-hidden="true">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9.5" cy="8.5" r="3.2"/><path d="M3.5 19.5c.9-3 3-4.5 6-4.5 1.9 0 3.5.6 4.6 1.8"/><path d="M15.6 5.7a3.2 3.2 0 0 1 0 5.7"/><path d="M17.1 15.3c1.7.5 2.9 1.8 3.5 4"/></svg></span>' +
      '<div><h2 class="settings-card-title">Profiles &amp; Account</h2>' +
      '</div></header>' +
      '<div class="settings-card-body">' +
      '<div class="settings-row"><div class="settings-row-label"><span class="settings-row-name">Active profile</span>' +
      '<span class="settings-row-hint ios-set-profile-line" id="ios-set-profile">' + (p ? avatarHtml(p) + '<span>' + esc(p.name) + '</span>' : 'No profile yet') + '</span></div>' +
      '<button type="button" class="ios-glass-btn" id="ios-set-manage">Who&rsquo;s watching?</button></div>' +
      '<div class="settings-row"><div class="settings-row-label"><span class="settings-row-name">Account</span>' +
      (user && user.email ? '<span class="settings-row-hint" id="ios-set-account">' + esc(user.email) + '</span>' : '') + '</div>' +
      (user && user.email ? '<a class="ios-glass-btn" href="account.html" style="text-decoration:none">Account</a>'
                          : '<button type="button" class="ios-glass-btn primary" id="ios-set-generate">Generate account</button>') + '</div>' +
      '<div class="settings-row"><div class="settings-row-label"><span class="settings-row-name">Language</span>' +
      '</div>' +
      '<select class="zeus-select" id="ios-set-lang" aria-label="Language">' +
      [['en', 'English'], ['fr', 'Français'], ['ar', 'العربية'], ['es', 'Español']].map(function (o) {
        return '<option value="' + o[0] + '"' + (o[0] === lang ? ' selected' : '') + '>' + o[1] + '</option>';
      }).join('') + '</select></div>' +
      '<div class="settings-row"><div class="settings-row-label"><span class="settings-row-name">About LUMORA</span>' +
      '</div>' +
      '<span style="color:#aeaeb8;font-weight:640">Preview</span></div>' +
      '</div>';
    grid.prepend(card);
    card.querySelector('#ios-set-manage').addEventListener('click', function () { openPicker(false); });
    card.querySelector('#ios-set-lang').addEventListener('change', function (e) {
      try { localStorage.setItem('zeus_ios_language', e.target.value); } catch (err) {}
    });
    var gen = card.querySelector('#ios-set-generate');
    if (gen) gen.addEventListener('click', function () {
      if (typeof window.authGenerateLocalAccount === 'function') {
        gen.disabled = true; gen.textContent = 'Generating…';
        window.authGenerateLocalAccount().then(function () { location.reload(); })
          .catch(function () { gen.disabled = false; gen.textContent = 'Generate account'; });
      } else location.href = 'login.html';
    });
    window.addEventListener('zeus-profile-change', function () {
      var np = activeProfile(), el = document.getElementById('ios-set-profile');
      if (el && np) el.innerHTML = avatarHtml(np) + '<span>' + esc(np.name) + '</span>';
    });
  }
})();

/* v6: Top 10 Today (big ranks) + Mood Picks + clean section heads */
(function () {
  var row = document.getElementById('top10-row');
  if (!row) return;
  var title = document.getElementById('top10-title');
  if (title) title.innerHTML = '<span class="title-bar"></span>Top 10 Today';
  document.querySelectorAll('.section-subtitle').forEach(function (e) { e.remove(); });
  row.classList.add('ios-top10-row');
  function rankCards() {
    var cards = row.querySelectorAll('.movie-card');
    cards.forEach(function (card, i) {
      if (card.querySelector('.ios-rank')) return;
      var r = document.createElement('span');
      r.className = 'ios-rank'; r.textContent = String(i + 1);
      r.setAttribute('aria-hidden', 'true');
      card.prepend(r);
      var badge = card.querySelector('.top10-badge'); if (badge) badge.remove();
    });
    return cards.length;
  }
  var tries = 0;
  var iv = setInterval(function () { if (rankCards() >= 10 || ++tries > 40) clearInterval(iv); }, 500);
  rankCards();
  /* thin-line chevrons everywhere */
  document.querySelectorAll('.scroll-btn svg,.see-all svg').forEach(function (svg) {
    var prev = svg.closest('.prev');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.innerHTML = '<path d="' + (prev ? 'M14.5 5.5 8 12l6.5 6.5' : 'M9.5 5.5 16 12l-6.5 6.5') + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>';
  });
  /* Mood Picks */
  var moods = [
    ['Feel-Good', ['Comedy', 'Family', 'Animation']],
    ['Adrenaline', ['Action', 'Thriller', 'Adventure']],
    ['Cozy Night', ['Romance', 'Drama']],
    ['Mind-Bending', ['Science Fiction', 'Sci-Fi & Fantasy', 'Mystery']]
  ];
  var sec = document.createElement('section');
  sec.className = 'content-section ios-mood-section';
  sec.innerHTML = '<div class="container"><div class="section-header"><h2 class="section-title"><span class="title-bar"></span>Mood Picks</h2></div>' +
    '<div class="ios-mood-chips" role="tablist">' + moods.map(function (m, i) {
      return '<button type="button" class="ios-mood-chip' + (i === 0 ? ' active' : '') + '" data-mood="' + i + '">' + m[0] + '</button>';
    }).join('') + '</div><div class="movies-row ios-mood-row" id="ios-mood-row"></div></div>';
  var topSec = row.closest('section');
  topSec.after(sec);
  var moodRow = sec.querySelector('#ios-mood-row');
  function fillMood(idx) {
    var genres = moods[idx][1], seen = {}, picked = [];
    document.querySelectorAll('.movies-row:not(.ios-mood-row):not(.ios-top10-row) .movie-card:not(.wide)').forEach(function (card) {
      var g = (card.querySelector('.card-genre') || {}).textContent || '';
      var a = card.querySelector('a.card-link'); var href = a ? a.getAttribute('href') : '';
      if (genres.indexOf(g.trim()) > -1 && href && !seen[href] && picked.length < 12) { seen[href] = 1; picked.push(card); }
    });
    if (picked.length < 4) {
      document.querySelectorAll('#popular-row .movie-card,#trending-row .movie-card').forEach(function (card) {
        var a = card.querySelector('a.card-link'); var href = a ? a.getAttribute('href') : '';
        if (href && !seen[href] && picked.length < 12) { seen[href] = 1; picked.push(card); }
      });
    }
    moodRow.innerHTML = '';
    picked.forEach(function (card) { moodRow.appendChild(card.cloneNode(true)); });
    return picked.length;
  }
  sec.querySelectorAll('.ios-mood-chip').forEach(function (chip) {
    chip.addEventListener('click', function () {
      sec.querySelectorAll('.ios-mood-chip').forEach(function (c) { c.classList.remove('active'); });
      chip.classList.add('active');
      moodRow.classList.remove('ios-mood-in'); void moodRow.offsetWidth; moodRow.classList.add('ios-mood-in');
      fillMood(Number(chip.dataset.mood));
    });
  });
  var mt = 0;
  var miv = setInterval(function () { if (fillMood(0) >= 4 || ++mt > 40) clearInterval(miv); }, 600);
})();

/* v11/v12: per-section titles — repeated titles renamed;
   v12 Mohamed: NO icons on titles (cheap) — clean title text only */
(function () {
  var P = { /* thin-line SF-style icon paths, 24 viewBox */
    play: '<polygon points="9 7 17 12 9 17" fill="currentColor" stroke="none"/>',
    bookmark: '<path d="M7 4h10v16l-5-3.6L7 20z"/>',
    flame: '<path d="M12 3.5c.8 3-1.2 4.6-2.6 6C8 11 7 12.4 7 14.6a5 5 0 0 0 10 0c0-1.7-.7-3-1.6-4.2-.3 1-.9 1.7-1.8 2.2.4-3-.6-6.4-1.6-9.1z"/>',
    smile: '<circle cx="12" cy="12" r="8.2"/><path d="M8.6 14.2a4.4 4.4 0 0 0 6.8 0"/><path d="M9 9.8h.01M15 9.8h.01" stroke-width="2.6"/>',
    spark: '<path d="M12 4l1.7 4.9L18.6 10.6l-4.9 1.7L12 17.2l-1.7-4.9-4.9-1.7 4.9-1.7z"/><path d="M18.6 15.8l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
    film: '<rect x="4" y="5" width="16" height="14" rx="3"/><path d="M8 5v14M16 5v14M4 9.5h4M4 14.5h4M16 9.5h4M16 14.5h4"/>',
    tv: '<rect x="3.5" y="6.5" width="17" height="12" rx="3"/><path d="M9 3.8l3 2.7 3-2.7"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
    clock: '<circle cx="12" cy="12" r="8.2"/><path d="M12 7.5V12l3 2"/>',
    layers: '<path d="M12 4l8.5 4.5L12 13 3.5 8.5z"/><path d="M4.5 13.2L12 17.2l7.5-4"/>',
    studio: '<rect x="5" y="4" width="14" height="16" rx="2.5"/><path d="M9 8.5h2M13 8.5h2M9 12.5h2M13 12.5h2M10.2 20v-3.4h3.6V20"/>',
    moon: '<path d="M19.5 15.5A8 8 0 1 1 8.5 4.5a6.6 6.6 0 0 0 11 11z"/>',
    gem: '<path d="M7 4.5h10l3 4.5-8 10.5L4 9z"/><path d="M4 9h16M9.5 9L12 19.5 14.5 9M7 4.5L9.5 9M17 4.5L14.5 9"/>',
    compass: '<circle cx="12" cy="12" r="8.5"/><polygon points="15.5 8.5 13.6 13.6 8.5 15.5 10.4 10.4"/>',
    cast: '<circle cx="12" cy="12" r="2.1"/><path d="M8.5 15.5a5 5 0 0 1 0-7M15.5 8.5a5 5 0 0 1 0 7M6 18a8.6 8.6 0 0 1 0-12M18 6a8.6 8.6 0 0 1 0 12"/>',
    trophy: '<path d="M7.5 4.5h9v5a4.5 4.5 0 0 1-9 0z"/><path d="M7.5 6H5a2.8 2.8 0 0 0 2.9 4M16.5 6H19a2.8 2.8 0 0 1-2.9 4M12 14v3M8.5 20h7M10 17h4l.6 3H9.4z"/>',
    search: '<circle cx="10.8" cy="10.8" r="6.3"/><path d="M15.5 15.5L20 20"/>',
    infinity: '<path d="M7.2 15.8a3.4 3.4 0 1 1 3.4-3.4c2.6 0 3.4 6.8 6 6.8a3.4 3.4 0 1 0-3.4-6.8c-2.6 0-3.4 6.8-6 6.8z" transform="translate(-1.2 0)"/>',
    heart: '<path d="M12 19.6S4.7 15.2 4.7 9.9A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.3 2.9c0 5.3-7.3 9.7-7.3 9.7z"/>',
    users: '<circle cx="9.5" cy="8.5" r="3.2"/><path d="M3.5 19.5c.9-3 3-4.5 6-4.5 1.9 0 3.5.6 4.6 1.8"/><path d="M15.6 5.7a3.2 3.2 0 0 1 0 5.7"/><path d="M17.1 15.3c1.7.5 2.9 1.8 3.5 4"/>',
    list: '<path d="M9 6.5h11M9 12h11M9 17.5h11"/><path d="M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01" stroke-width="2.6"/>',
    wand: '<path d="M5 19L15.5 8.5"/><path d="M16.5 3.5l.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9z"/><path d="M20 12.5l.5 1.4 1.4.5-1.4.5-.5 1.4-.5-1.4-1.4-.5 1.4-.5z"/>',
    check: '<circle cx="12" cy="12" r="8.4"/><path d="M8.4 12.4l2.5 2.5 4.7-5.2"/>',
    star: '<path d="M12 4.2l2.3 4.8 5.3.7-3.9 3.7.95 5.2L12 16.1l-4.65 2.5L8.3 13.4 4.4 9.7l5.3-.7z"/>'
  };
  /* key: normalized title -> [rename|null, icon, accentA, accentB] */
  var MAP = {
    'continue watching': [null, 'play', '#7d5cff', '#0a84ff'],
    'my watchlist': ['My List', 'bookmark', '#ff375f', '#ff6482'],
    'top 10 today': [null, 'flame', '#ff9f0a', '#ff453a'],
    'trending now': ['Top 10 Today', 'flame', '#ff9f0a', '#ff453a'],
    'mood picks': [null, 'smile', '#bf5af2', '#ff375f'],
    'lumora spotlight': ['Spotlight', 'spark', '#5e5ce6', '#64d2ff'],
    'popular movies': [null, 'film', '#0a84ff', '#64d2ff'],
    'popular series': ['Binge-Worthy Series', 'tv', '#7d5cff', '#bf5af2'],
    'browse by genre': ['Find Your Genre', 'grid', '#00c7be', '#64d2ff'],
    'recently added': ['New Arrivals', 'clock', '#30d158', '#00c7be'],
    'lumora featured collection': ['Featured Collections', 'layers', '#ff9f0a', '#ff375f'],
    'studios & networks': [null, 'studio', '#8e8e93', '#64d2ff'],
    "tonight's picks": [null, 'moon', '#5e5ce6', '#bf5af2'],
    'worth a watch': ['Hidden Gems', 'gem', '#00c7be', '#30d158'],
    'keep exploring': ['Adventure Picks', 'compass', '#ff7a59', '#ff9f0a'],
    'current & upcoming tv shows': ['On Air & Coming Soon', 'cast', '#64d2ff', '#0a84ff'],
    'top rated': ['All-Time Greats', 'trophy', '#ffd60a', '#ff9f0a'],
    'explore the catalogue': ['Search the Catalogue', 'search', '#0a84ff', '#7d5cff'],
    'more to watch': ['More Stories', 'infinity', '#ff6482', '#bf5af2'],
    'trending anime now': ['Trending Anime', 'flame', '#ff375f', '#bf5af2'],
    'popular anime movies': ['Anime Films', 'film', '#bf5af2', '#7d5cff'],
    'top rated anime': ['Anime All-Time Greats', 'trophy', '#ffd60a', '#ff6482'],
    'new & recent anime': ['Fresh Anime', 'clock', '#30d158', '#64d2ff'],
    'top rated anime movies': ['Acclaimed Anime Films', 'star', '#ff9f0a', '#ff375f'],
    'cast': [null, 'users', '#64d2ff', '#5e5ce6'],
    'top cast': [null, 'users', '#64d2ff', '#5e5ce6'],
    'seasons': [null, 'layers', '#7d5cff', '#64d2ff'],
    'episodes': [null, 'list', '#00c7be', '#0a84ff'],
    'more like this': [null, 'wand', '#bf5af2', '#ff6482'],
    'similar tv shows': ['More Like This', 'wand', '#bf5af2', '#ff6482'],
    'more movies': ['More Films', 'film', '#0a84ff', '#00c7be'],
    'favorite movies': [null, 'heart', '#ff375f', '#ff6482'],
    'favorite series': [null, 'heart', '#bf5af2', '#ff375f'],
    'watched movies': [null, 'check', '#30d158', '#00c7be'],
    'likes': [null, 'heart', '#ff6482', '#ff9f0a'],
    'collections': [null, 'layers', '#ff9f0a', '#ff375f'],
    'genres': ['Find Your Genre', 'grid', '#00c7be', '#64d2ff'],
    'browse': [null, 'compass', '#0a84ff', '#64d2ff']
  };
  function norm(s) { return String(s || '').replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase(); }
  function decorate(el) {
    if (!el || el.classList.contains('lum-sec-title')) return;
    var raw = el.textContent.replace(/\s+/g, ' ').trim();
    var t = MAP[norm(raw)];
    if (!t) return;
    var sec = el.closest('section, .content-section') || el;
    sec.style.setProperty('--sec-a', t[2]); sec.style.setProperty('--sec-b', t[3]);
    el.style.setProperty('--sec-a', t[2]); el.style.setProperty('--sec-b', t[3]);
    var bar = el.querySelector('.title-bar'); if (bar) bar.remove();
    var label = document.createElement('span');
    label.className = 'lum-sec-text';
    if (t[0] && !el.querySelector('span[id]')) {
      label.textContent = t[0];
      el.textContent = '';
    } else {
      while (el.firstChild) label.appendChild(el.firstChild);
    }
    el.appendChild(label);
    /* v13: stagger the logo-colour flow phase per title (never in sync) */
    var h = 0, s = t[0] || raw;
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 1600;
    label.style.setProperty('--lum-delay', '-' + (h / 100) + 's');
    el.classList.add('lum-sec-title');
    el.dataset.lumTitle = t[0] || raw;
  }
  function run() {
    document.querySelectorAll('.section-title, #browse-title, #genre-title, #collections-page-title, #watchlist-title')
      .forEach(decorate);
  }
  run();
  /* sections/cards render async on some pages — one late pass, no observer loop */
  setTimeout(run, 1200); setTimeout(run, 3500);
})();

/* v12.1 cinematic section entrance — reveal once on scroll into view,
   below-fold only, no loop / no vibration. */
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  function arm() {
    var els = document.querySelectorAll('main .content-section, main section, footer');
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('lum-in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '160px 0px 160px 0px', threshold: 0 });
    els.forEach(function (el) {
      if (el.classList.contains('lum-pre')) return;
      if (el.getBoundingClientRect().top > innerHeight * 0.92) {
        el.classList.add('lum-pre'); io.observe(el);
      }
    });
  }
  arm(); setTimeout(arm, 1500); setTimeout(arm, 4000);
  /* safety: anchor jumps / fast scroll can skip IO with
     content-visibility — reveal anything near viewport on scroll.
     v16 perf: cache the pending list (was querySelectorAll +
     getBoundingClientRect on EVERY scroll frame = layout thrash);
     drop revealed items and remove the listener when done. */
  var ticking = false, pending = null;
  function onScrollReveal() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      if (!pending) pending = Array.prototype.slice.call(
        document.querySelectorAll('.lum-pre:not(.lum-in)'));
      pending = pending.filter(function (el) {
        if (el.getBoundingClientRect().top < innerHeight * 1.12) {
          el.classList.add('lum-in'); return false;
        }
        return true;
      });
      if (!pending.length && performance.now() > 6000)
        removeEventListener('scroll', onScrollReveal);
      else if (!pending.length) pending = null; /* late-armed sections */
    });
  }
  addEventListener('scroll', onScrollReveal, { passive: true });
})();

/* v13.2: pages outside navbar (anime/genre/detail) must not show a
   wrong active nav pill */
(function () {
  var p = location.pathname;
  if (/anime|genre|movie\.html|tv\.html|watch\.html/.test(p)) {
    document.querySelectorAll('.zeus-nav-item.active').forEach(function (a) { a.classList.remove('active'); });
  }
})();

/* v13.3: run title flow only on-screen; pause during scroll */
(function () {
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { e.target.classList.toggle('lum-flow-on', e.isIntersecting); });
  }, { rootMargin: '80px 0px' });
  function arm() { document.querySelectorAll('.lum-sec-text:not(.lum-flow-armed)').forEach(function (el) {
    el.classList.add('lum-flow-armed'); io.observe(el); }); }
  arm(); setTimeout(arm, 1500); setTimeout(arm, 4000);
  var t, scrolling = false;
  addEventListener('scroll', function () {
    if (!scrolling) { scrolling = true;
      document.documentElement.classList.add('lum-scrolling'); }
    clearTimeout(t); t = setTimeout(function () { scrolling = false;
      document.documentElement.classList.remove('lum-scrolling'); }, 160);
  }, { passive: true, capture: true });
})();

/* ============================================================
   v16 — Mohamed complete directive (preview only):
   nav truth, genre filters with real data, search relevance,
   settings initial scroll, lazy below-fold images, empty
   detail facts hidden. Append-only; playback/profiles/
   account/ads untouched.
   ============================================================ */
/* Hover wash surface must exist before api.js init (DOMContentLoaded) */
(function () {
  if (!document.querySelector('.zeus-bg-blur')) {
    var d = document.createElement('div');
    d.className = 'zeus-bg-blur'; d.setAttribute('aria-hidden', 'true');
    document.body.prepend(d);
  }
  if (!document.getElementById('ambient-bg')) {
    var a = document.createElement('div');
    a.className = 'ambient-bg'; a.id = 'ambient-bg'; a.setAttribute('aria-hidden', 'true');
    document.body.prepend(a);
  }
})();

/* Nav active = actual destination (Series highlighted Movies:
   browse.js targeted .nav-link[data-nav], nav is .zeus-nav-item) */
(function () {
  function apply() {
    var path = location.pathname.replace(/\/+$/, '');
    var type = new URLSearchParams(location.search).get('type');
    var want = null;
    if (path === '' || /\/(index\.html)?$/.test(path) && !/\.html$/.test(path)) want = 'Home';
    else if (/\/index\.html$/.test(path)) want = 'Home';
    else if (/\/browse\.html$/.test(path)) want = type === 'tv' ? 'Series' : 'Movies';
    else if (/\/collections\.html$/.test(path)) want = 'Categories';
    else if (/\/watchlist\.html$/.test(path)) want = 'My List';
    else if (/\/search\.html$/.test(path)) want = 'Search';
    document.querySelectorAll('.zeus-nav-item').forEach(function (a) {
      var label = (a.textContent || '').replace(/\s+/g, ' ').trim();
      a.classList.toggle('active', !!want && label === want);
      if (want && label === want) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  }
  apply();
  document.addEventListener('DOMContentLoaded', apply);
  setTimeout(apply, 600);
})();

/* Genre filter on Movies/Series: real TMDB genre data, real results.
   Root cause of "empty": browse page had no filter UI at all and
   browse.js only honoured ?genre= for movies. */
(function () {
  var grid = document.getElementById('browse-grid');
  var header = document.querySelector('.browse-header');
  if (!grid || !header || !/\/browse\.html$/.test(location.pathname)) return;
  var type = new URLSearchParams(location.search).get('type') === 'tv' ? 'tv' : 'movie';
  var TV_FALLBACK = [
    { id: 10759, name: 'Action & Adventure' }, { id: 16, name: 'Animation' },
    { id: 35, name: 'Comedy' }, { id: 80, name: 'Crime' }, { id: 99, name: 'Documentary' },
    { id: 18, name: 'Drama' }, { id: 10751, name: 'Family' }, { id: 10762, name: 'Kids' },
    { id: 9648, name: 'Mystery' }, { id: 10765, name: 'Sci-Fi & Fantasy' },
    { id: 37, name: 'Western' }];
  var row = document.createElement('div');
  row.className = 'lum-genre-row'; row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'Filter by genre');
  header.after(row);
  var state = { genre: null, page: 1, total: 1, busy: false };
  var loadWrap = document.getElementById('load-more-wrap');
  var loadBtn = document.getElementById('load-more');
  function chip(label, id) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'lum-genre-chip' + (id === null ? ' active' : '');
    b.textContent = label; b.dataset.genre = id === null ? '' : String(id);
    b.addEventListener('click', function () { select(id, label, b); });
    row.appendChild(b); return b;
  }
  function render(items, append) {
    if (!append) grid.innerHTML = '';
    var frag = document.createDocumentFragment();
    items.filter(function (i) { return i && i.poster_path; }).forEach(function (item) {
      if (!item.media_type) item.media_type = type;
      frag.appendChild(createMovieCard(item));
    });
    grid.appendChild(frag);
    if (loadWrap) loadWrap.hidden = state.page >= state.total;
  }
  function fetchGenre(page) {
    state.busy = true;
    return discoverByGenre(state.genre, page, type).then(function (data) {
      state.total = data.total_pages || 1; state.page = page;
      render(data.results || [], page > 1);
    }).catch(function () {
      if (page === 1) grid.innerHTML = '<p class="results-count">No titles found for this genre right now.</p>';
    }).then(function () { state.busy = false; });
  }
  function select(id, label, btn) {
    row.querySelectorAll('.lum-genre-chip').forEach(function (c) {
      c.classList.toggle('active', c === btn);
    });
    var title = document.getElementById('browse-title-text');
    if (id === null) { /* All = the page's own popular list */
      location.href = 'browse.html?type=' + type; return;
    }
    state.genre = id; state.page = 1;
    if (title) title.textContent = label + (type === 'tv' ? ' Series' : ' Movies');
    grid.innerHTML = '';
    fetchGenre(1);
  }
  if (loadBtn) loadBtn.addEventListener('click', function (e) {
    if (state.genre === null) return; /* browse.js owns All paging */
    e.preventDefault(); e.stopImmediatePropagation();
    if (!state.busy && state.page < state.total) fetchGenre(state.page + 1);
  }, true);
  chip('All genres', null);
  var load = type === 'tv'
    ? (typeof fetchFromTMDB === 'function'
        ? fetchFromTMDB('/genre/tv/list').then(function (d) { return d.genres; })
        : Promise.reject())
    : (typeof getGenres === 'function'
        ? getGenres().then(function (d) { return d.genres; })
        : Promise.reject());
  load.catch(function () {
    return type === 'tv' ? TV_FALLBACK
      : (typeof GENRE_LIST !== 'undefined' ? GENRE_LIST : []);
  }).then(function (genres) {
    (genres || []).forEach(function (g) { if (g && g.id && g.name) chip(g.name, g.id); });
    var pre = new URLSearchParams(location.search).get('genre');
    if (pre && /^\d+$/.test(pre)) {
      var btn = row.querySelector('[data-genre="' + pre + '"]');
      if (btn) select(Number(pre), btn.textContent, btn);
    }
  });
})();

/* Search: query always visible in the box; suggestions relevant
   (title must match the typed words), capped, compact. */
(function () {
  var input = document.getElementById('search-input');
  var box = document.getElementById('search-suggestions');
  if (!input) return;
  var q = new URLSearchParams(location.search).get('query');
  if (q && !input.value) input.value = q;
  if (!box) return;
  var norm = function (s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  };
  var busy = false;
  new MutationObserver(function () {
    if (busy || box.hidden) return;
    var words = norm(input.value).split(/\s+/).filter(Boolean);
    if (!words.length) return;
    busy = true;
    var kept = 0;
    box.querySelectorAll('.search-suggestion').forEach(function (el) {
      var t = norm((el.querySelector('.sugg-title') || el).textContent);
      var hits = words.filter(function (w) { return t.indexOf(w) > -1; }).length;
      var ok = t.indexOf(words[0]) > -1 && hits >= Math.ceil(words.length / 2) && kept < 5;
      el.style.display = ok ? '' : 'none';
      if (ok) kept++;
    });
    if (!kept) box.hidden = true;
    busy = false;
  }).observe(box, { childList: true, attributes: true, attributeFilter: ['hidden'] });
})();

/* Settings: always opens at the top (page + modal card),
   one scrollbar (CSS), no mid-scroll restore. */
(function () {
  if (/\/settings\.html$/.test(location.pathname) && !location.hash) {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    scrollTo(0, 0);
    addEventListener('load', function () { scrollTo(0, 0); });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="settings"]');
    if (!a) return;
    setTimeout(function () {
      var card = document.querySelector('.zeus-modal-backdrop.zeus-modal-open .zeus-modal');
      if (card) card.scrollTop = 0;
    }, 60);
  }, true);
})();

/* Lazy below-fold images (hero/detail/player art stays eager);
   async cards included via batched observer. */
(function () {
  function mark(img) {
    if (img.hasAttribute('loading')) return;
    if (img.closest('.hero,.movie-hero,.player-shell,.detail-backdrop-wrap')) return;
    img.loading = 'lazy'; img.decoding = 'async';
  }
  document.querySelectorAll('img').forEach(mark);
  /* v16 perf: only inspect ADDED nodes (was a full-document
     img:not([loading]) query on every DOM mutation batch). */
  new MutationObserver(function (muts) {
    muts.forEach(function (m) {
      m.addedNodes.forEach(function (n) {
        if (n.nodeType !== 1) return;
        if (n.tagName === 'IMG') mark(n);
        else if (n.querySelectorAll) n.querySelectorAll('img').forEach(mark);
      });
    });
  }).observe(document.body, { childList: true, subtree: true });
})();

/* Detail: hide empty fact rows (no blank/— placeholders) */
(function () {
  function clean() {
    document.querySelectorAll('.movie-fact').forEach(function (row) {
      var v = row.querySelector('.movie-meta-value') || row.lastElementChild;
      var t = v ? v.textContent.replace(/\s+/g, ' ').trim() : '';
      if (!t || t === '—' || t === '-' || /^n\/a$/i.test(t)) row.hidden = true;
    });
  }
  clean(); setTimeout(clean, 1500); setTimeout(clean, 4000);
})();

/* ============================================================
   v18 — Chrome live fixes (preview only, playback untouched)
   ============================================================ */
/* 1+2 arrows truth + drag-to-scroll shelves.
   Arrows were measured while content-visibility sections were
   skipped (scrollWidth==clientWidth) and never re-measured. */
(function () {
  var SHELF = '.movies-row,.genre-row,.collections-row,.studio-rail,.cast-row,.seasons-row,.shelf-track,.content-row,.ios-top10-row,.ios-mood-row';
  function update(btn, row) {
    var max = row.scrollWidth - row.clientWidth;
    if (btn.classList.contains('prev')) btn.disabled = row.scrollLeft <= 4;
    else btn.disabled = max <= 4 || row.scrollLeft >= max - 4;
  }
  document.querySelectorAll('.scroll-btn').forEach(function (btn) {
    var sel = btn.dataset.target || btn.dataset.detailScroll;
    var row = sel && document.querySelector(sel);
    if (!row) return;
    var tick = false;
    function refresh() {
      if (tick) return; tick = true;
      requestAnimationFrame(function () { tick = false; update(btn, row); });
    }
    refresh();
    row.addEventListener('scroll', refresh, { passive: true });
    row.addEventListener('zeus-row-content', refresh);
    if (window.ResizeObserver) new ResizeObserver(refresh).observe(row);
    if (window.IntersectionObserver) new IntersectionObserver(function (es) {
      if (es.some(function (e) { return e.isIntersecting; })) {
        refresh(); setTimeout(refresh, 120); setTimeout(refresh, 600);
      }
    }, { rootMargin: '240px 0px' }).observe(row);
    new MutationObserver(refresh).observe(row, { childList: true });
    addEventListener('resize', refresh, { passive: true });
    [800, 2000, 4500].forEach(function (t) { setTimeout(refresh, t); });
  });
  /* v18.6 premium iOS horizontal browsing.
     Root causes of cheap/mechanical feel: drag was rigid 1:1
     with zero momentum and died on pointerleave (no capture);
     arrows used native scroll-behavior:smooth (fixed-speed,
     abrupt stop, unaligned landing); Top10/Mood rows were not
     in the drag system at all; no edge fade, hard clip.
     System: pointer-capture drag with velocity tracking +
     exponential-decay momentum (iOS scroll physics), damped
     rubber-band at edges, arrows glide easeOutQuint landing
     aligned to a card edge, shift+wheel accumulates into the
     same glide, trackpad/touch keep native momentum. Any new
     input cancels a running glide. No libraries. */
  var REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function maxL(row) { return Math.max(0, row.scrollWidth - row.clientWidth); }
  function cancelGlide(row) {
    if (row._lumRaf) { cancelAnimationFrame(row._lumRaf); row._lumRaf = 0; }
    row._lumTarget = null;
  }
  function glideTo(row, target, dur) {
    target = Math.max(0, Math.min(maxL(row), target));
    cancelGlide(row);
    if (REDUCED || Math.abs(target - row.scrollLeft) < 2) { row.scrollLeft = target; return; }
    var from = row.scrollLeft, dist = target - from, t0 = performance.now();
    dur = dur || 680;
    (function step(now) {
      var t = Math.min(1, (now - t0) / dur);
      row.scrollLeft = from + dist * (1 - Math.pow(1 - t, 5));
      row._lumRaf = t < 1 ? requestAnimationFrame(step) : 0;
    })(t0);
  }
  function momentum(row, vel) { /* vel: px/ms of scrollLeft */
    cancelGlide(row);
    if (REDUCED || Math.abs(vel) < 0.06) return;
    var last = performance.now();
    (function step(now) {
      var dt = Math.min(50, now - last); last = now;
      vel *= Math.exp(-dt / 460); /* iOS-like deceleration */
      var next = row.scrollLeft + vel * dt, max = maxL(row);
      if (next <= 0 || next >= max) { row.scrollLeft = Math.max(0, Math.min(max, next)); row._lumRaf = 0; return; }
      row.scrollLeft = next;
      row._lumRaf = Math.abs(vel) > 0.02 ? requestAnimationFrame(step) : 0;
    })(last);
  }
  function initShelf(row) {
    if (row.dataset.lumShelf) return; row.dataset.lumShelf = '1';
    /* edge fades follow scroll position (44px, rAF-throttled) */
    var fadeTick = false;
    function fades() {
      fadeTick = false;
      var max = maxL(row);
      row.style.setProperty('--lum-fade-l', Math.min(44, row.scrollLeft) + 'px');
      row.style.setProperty('--lum-fade-r', Math.min(44, Math.max(0, max - row.scrollLeft)) + 'px');
    }
    row.addEventListener('scroll', function () {
      if (!fadeTick) { fadeTick = true; requestAnimationFrame(fades); }
    }, { passive: true });
    fades(); setTimeout(fades, 900); setTimeout(fades, 2600);
    if (window.ResizeObserver) new ResizeObserver(fades).observe(row);
    new MutationObserver(fades).observe(row, { childList: true });

    /* drag with capture + velocity + rubber-band */
    var down = false, startX = 0, startL = 0, dragged = false, samples = [];
    row.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch' || e.button !== 0) return;
      if (e.target.closest('button,select,input,a.watchlist-btn')) return;
      cancelGlide(row);
      down = true; dragged = false; startX = e.clientX; startL = row.scrollLeft;
      samples = [{ x: e.clientX, t: performance.now() }];
    });
    row.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - startX, now = performance.now();
      if (!dragged && Math.abs(dx) > 5) {
        dragged = true; row.classList.add('lum-dragging');
        try { row.setPointerCapture(e.pointerId); } catch (err) {}
      }
      if (!dragged) return;
      samples.push({ x: e.clientX, t: now });
      while (samples.length > 2 && now - samples[0].t > 110) samples.shift();
      var want = startL - dx, max = maxL(row);
      if (want < 0 || want > max) { /* damped rubber-band:
         CONTENT only (CSS var on children) — transforming the
         shelf frame itself shook the whole section sideways */
        var over = want < 0 ? -want : max - want;
        row.scrollLeft = want < 0 ? 0 : max;
        row.classList.add('lum-rubber');
        row.style.setProperty('--lum-rubber',
          Math.max(-30, Math.min(30, over * 0.32)) + 'px');
      } else {
        row.scrollLeft = want;
        if (row.classList.contains('lum-rubber')) {
          row.classList.remove('lum-rubber');
          row.style.removeProperty('--lum-rubber');
        }
      }
      e.preventDefault();
    });
    function end(e) {
      if (!down) return; down = false;
      row.classList.remove('lum-dragging');
      if (row.classList.contains('lum-rubber')) { /* spring back */
        if (REDUCED) {
          row.classList.remove('lum-rubber');
          row.style.removeProperty('--lum-rubber');
        } else {
          row.classList.add('lum-rubber-spring');
          row.style.setProperty('--lum-rubber', '0px');
          setTimeout(function () {
            row.classList.remove('lum-rubber', 'lum-rubber-spring');
            row.style.removeProperty('--lum-rubber');
          }, 540);
        }
      }
      if (!dragged) return;
      var suppress = function (ev) { ev.preventDefault(); ev.stopPropagation(); };
      row.addEventListener('click', suppress, { capture: true, once: true });
      setTimeout(function () { row.removeEventListener('click', suppress, { capture: true }); }, 350);
      /* release velocity from the last ~110ms of travel */
      if (samples.length > 1) {
        var a = samples[0], b = samples[samples.length - 1], dt = b.t - a.t;
        if (dt > 16 && performance.now() - b.t < 90) momentum(row, -(b.x - a.x) / dt);
      }
    }
    row.addEventListener('pointerup', end);
    row.addEventListener('pointercancel', end);
    row.addEventListener('dragstart', function (e) { e.preventDefault(); });
    row.addEventListener('touchstart', function () { cancelGlide(row); }, { passive: true });

    /* shift+wheel -> horizontal glide; plain wheel/trackpad
       deltaX stays native (predictable, OS momentum intact) */
    row.addEventListener('wheel', function (e) {
      if (!e.shiftKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) { cancelGlide(row); return; }
      e.preventDefault();
      var d = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? row.clientWidth : 1);
      var base = row._lumTarget != null ? row._lumTarget : row.scrollLeft;
      row._lumTarget = Math.max(0, Math.min(maxL(row), base + d));
      if (!row._lumRaf) (function step() {
        var diff = row._lumTarget - row.scrollLeft;
        if (Math.abs(diff) < 0.6) { row.scrollLeft = row._lumTarget; row._lumTarget = null; row._lumRaf = 0; return; }
        row.scrollLeft += diff * 0.16;
        row._lumRaf = requestAnimationFrame(step);
      })();
    }, { passive: false });
  }
  document.querySelectorAll(SHELF).forEach(initShelf);
  new MutationObserver(function (muts) {
    muts.forEach(function (m) { m.addedNodes.forEach(function (n) {
      if (n.nodeType !== 1) return;
      if (n.matches && n.matches(SHELF)) initShelf(n);
      else if (n.querySelectorAll) n.querySelectorAll(SHELF).forEach(initShelf);
    }); });
  }).observe(document.body, { childList: true, subtree: true });

  /* arrows: one card-aligned easeOutQuint glide, replacing
     native smooth-scroll in index.js/anime.js (capture phase) */
  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('.scroll-btn');
    if (!btn || btn.disabled) return;
    var sel = btn.dataset.target || btn.dataset.detailScroll;
    var row = sel && document.querySelector(sel);
    if (!row) return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    initShelf(row);
    var dir = btn.classList.contains('next') ? 1 : -1;
    var desired = row.scrollLeft + dir * row.clientWidth * 0.82, best = desired, bd = 1e9;
    Array.prototype.forEach.call(row.children, function (c) {
      var off = c.offsetLeft - 4, d = Math.abs(off - desired);
      if (d < bd) { bd = d; best = off; }
    });
    glideTo(row, best, 700);
  }, true);
})();

/* 5 ambient fades deep in page (hero rotation pause: index.js) */
(function () {
  var tick = false;
  function check() {
    tick = false;
    document.documentElement.classList.toggle('lum-deep', scrollY > Math.max(560, innerHeight * 0.72));
  }
  addEventListener('scroll', function () {
    if (!tick) { tick = true; requestAnimationFrame(check); }
  }, { passive: true });
  check();
})();

/* 6 studio logos: sample each authentic logo; dark artwork
   gets inverted on the dark glass tile, light/colour stays. */
(function () {
  /* deterministic: black artwork must invert even if the
     sampling probe fails (proxy/CORS flake left Pixar black) */
  var KNOWN_DARK = { 'Apple TV':1, 'HBO Max':1, 'Walt Disney Pictures':1,
    'Pixar':1, 'Studio Ghibli':1, 'Paramount Pictures':1 };
  function sample(img) {
    if (!img || img.dataset.lumChecked || !img.src) return;
    img.dataset.lumChecked = '1'; img.loading = 'eager';
    var card = img.closest('.studio-card');
    var name = card && card.querySelector('.studio-card-name');
    if (name && KNOWN_DARK[name.textContent.trim()]) {
      img.classList.add('lum-logo-invert'); img.dataset.lumLuminance = 'known-dark'; return;
    }
    var probe = new Image(); probe.crossOrigin = 'anonymous';
    probe.onload = function () {
      try {
        var c = document.createElement('canvas'); c.width = 48; c.height = 24;
        var x = c.getContext('2d'); x.drawImage(probe, 0, 0, 48, 24);
        var d = x.getImageData(0, 0, 48, 24).data, lum = 0, w = 0;
        for (var i = 0; i < d.length; i += 4) {
          var a = d[i + 3] / 255; if (a < 0.25) continue;
          lum += a * (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255; w += a;
        }
        var avg = w ? lum / w : 1;
        img.dataset.lumLuminance = avg.toFixed(3);
        if (avg < 0.34) img.classList.add('lum-logo-invert');
      } catch (e) { /* tainted: dark tile + shadow still readable */ }
    };
    probe.src = img.src;
  }
  if (!document.getElementById('studio-featured')) return;
  function scan() { document.querySelectorAll('.studio-logo').forEach(sample); }
  scan(); setTimeout(scan, 1200); setTimeout(scan, 3500);
  new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
})();

/* 10 settings always opens at top (modal retains scrollTop
   between opens; focus() without preventScroll re-scrolled) */
(function () {
  function reset() {
    document.querySelectorAll('.zeus-modal-backdrop.zeus-modal-open .zeus-modal')
      .forEach(function (m) { m.scrollTop = 0; });
  }
  new MutationObserver(function (muts) {
    if (muts.some(function (m) { return m.target.classList &&
        m.target.classList.contains('zeus-modal-open'); })) {
      reset(); requestAnimationFrame(reset); setTimeout(reset, 80);
    }
  }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });
  if (/\/settings\.html$/.test(location.pathname) && !location.hash) {
    var userMoved = false;
    ['wheel', 'touchstart', 'keydown'].forEach(function (t) {
      addEventListener(t, function () { userMoved = true; }, { passive: true, once: true });
    });
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    [0, 300].forEach(function (t) {
      setTimeout(function () { if (!userMoved) scrollTo(0, 0); }, t);
    });
    addEventListener('load', function () { if (!userMoved) scrollTo(0, 0); });
  }
})();

/* 8 back-to-top hides at footer (never overlaps it/dock) */
(function () {
  var btn = document.getElementById('back-to-top');
  var footer = document.querySelector('footer');
  if (!btn || !footer || !window.IntersectionObserver) return;
  new IntersectionObserver(function (es) {
    btn.classList.toggle('lum-near-footer', es[0].isIntersecting);
  }, { rootMargin: '0px 0px -40px 0px' }).observe(footer);
})();

/* Nav truth: label -> destination, active -> URL. Root cause
   of Series showing Movies: header-autohide pageshow restored
   the static .active (Movies on browse.html) over the URL. */
(function () {
  var MAP = { 'Home': '/', 'Movies': 'browse.html?type=movie',
    'Series': 'browse.html?type=tv', 'Categories': 'collections.html',
    'My List': 'watchlist.html', 'Search': 'search.html' };
  function apply() {
    var path = location.pathname, type = new URLSearchParams(location.search).get('type');
    var want = null;
    if (/\/(index\.html)?$/.test(path)) want = 'Home';
    else if (/\/browse\.html$/.test(path)) want = type === 'tv' ? 'Series' : 'Movies';
    else if (/\/collections\.html$/.test(path)) want = 'Categories';
    else if (/\/watchlist\.html$/.test(path)) want = 'My List';
    else if (/\/search\.html$/.test(path)) want = 'Search';
    document.querySelectorAll('.zeus-nav-item').forEach(function (a) {
      var label = (a.textContent || '').replace(/\s+/g, ' ').trim();
      if (MAP[label]) a.setAttribute('href', MAP[label]);
      var on = !!want && label === want;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }
  apply();
  document.addEventListener('DOMContentLoaded', apply);
  addEventListener('pageshow', function () { apply(); setTimeout(apply, 60); });
  setTimeout(apply, 600);
})();

/* 9 search ghosting: stale suggestions hide the moment the
   query changes or focus leaves the search box. */
(function () {
  var input = document.getElementById('search-input');
  var box = document.getElementById('search-suggestions');
  if (!input || !box) return;
  input.addEventListener('input', function () { box.hidden = true; });
  document.addEventListener('focusin', function (e) {
    if (!e.target.closest || !e.target.closest('.search-box')) box.hidden = true;
  });
})();

/* ============================================================
   v21 — IDENTICAL clone of Mohamed's approved screenshot.
   Nav restructure, section reorder (Studio -> Popular under
   hero), studio heading, popular landscape card overlays.
   Playback/search/settings/profiles logic untouched.
   ============================================================ */
(function () {
  'use strict';
  var ICONS = {
    home: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3l9 8h-3v9a1 1 0 0 1-1 1h-4v-6h-2v6H7a1 1 0 0 1-1-1v-9H3z"/></svg>',
    movies: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.6"/><circle cx="12" cy="6.2" r="1.5"/><circle cx="17" cy="15" r="1.5"/><circle cx="7" cy="15" r="1.5"/></svg>',
    series: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M8.5 3.5L12 7l3.5-3.5"/></svg>',
    categories: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="1.8"/><rect x="13" y="4" width="7" height="7" rx="1.8"/><rect x="4" y="13" width="7" height="7" rx="1.8"/><rect x="13" y="13" width="7" height="7" rx="1.8"/></svg>'
  };
  function navClone() {
    var bar = document.querySelector('.zeus-topbar');
    if (!bar || bar.classList.contains('lum21-nav')) return;
    bar.classList.add('lum21-nav');
    var pill = bar.querySelector('.zeus-navpill');
    var actions = bar.querySelector('.zeus-header-actions');
    if (pill) {
      pill.querySelectorAll('.zeus-nav-item').forEach(function (a) {
        var key = a.getAttribute('data-nav-icon');
        if (ICONS[key] && !a.querySelector('.lum21-nav-ico')) {
          var s = document.createElement('span');
          s.className = 'lum21-nav-ico'; s.innerHTML = ICONS[key];
          a.prepend(s);
        }
        if (key === 'mylist') a.classList.add('lum21-nav-mylist');
        if (key === 'search') a.classList.add('lum21-nav-searchitem');
      });
      /* divider + search pill (real form -> search.html?query=) */
      var wrap = document.createElement('div');
      wrap.className = 'lum21-nav-mid';
      pill.parentNode.insertBefore(wrap, pill);
      wrap.appendChild(pill);
      var div = document.createElement('span');
      div.className = 'lum21-nav-divider'; div.setAttribute('aria-hidden', 'true');
      var form = document.createElement('form');
      form.className = 'lum21-search-pill';
      form.setAttribute('action', 'search.html'); form.setAttribute('method', 'get');
      form.setAttribute('role', 'search');
      form.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.8-3.8"/></svg>' +
        '<input type="search" name="query" placeholder="Search..." aria-label="Search titles" autocomplete="off">';
      wrap.append(div, form);
    }
    if (actions && !actions.querySelector('.lum21-theme-pill')) {
      var theme = document.createElement('button');
      theme.type = 'button'; theme.className = 'lum21-theme-pill';
      theme.setAttribute('aria-label', 'Toggle light and dark theme');
      theme.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5 5l1.7 1.7M17.3 17.3L19 19M19 5l-1.7 1.7M6.7 17.3L5 19"/></svg>' +
        '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 1 0 11 11z"/></svg>';
      theme.addEventListener('click', function () {
        var root = document.documentElement;
        var next = root.getAttribute('data-theme') === 'bright' ? 'dark' : 'bright';
        root.setAttribute('data-theme', next);
        try {
          var saved = JSON.parse(localStorage.getItem('zeus_settings') || '{}');
          saved.theme = next;
          localStorage.setItem('zeus_settings', JSON.stringify(saved));
        } catch (e) {}
        window.dispatchEvent(new CustomEvent('zeus-theme-change', { detail: { theme: next } }));
      });
      actions.prepend(theme);
      var chev = document.createElement('span');
      chev.className = 'lum21-profile-chev'; chev.setAttribute('aria-hidden', 'true');
      chev.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg>';
      actions.appendChild(chev);
    }
  }
  navClone();

  /* Settings + My List stay reachable from the profile picker
     (reference nav has no gear / My List on desktop). */
  new MutationObserver(function () {
    var acts = document.querySelector('.ios-profiles-actions');
    if (!acts || acts.querySelector('.lum21-picker-links')) return;
    var span = document.createElement('span');
    span.className = 'lum21-picker-links';
    span.innerHTML = '<a class="ios-glass-btn" href="watchlist.html">My List</a> ' +
      '<a class="ios-glass-btn" href="settings.html">Settings</a>';
    acts.appendChild(span);
  }).observe(document.body, { childList: true, subtree: true });

  /* Disclaimer: keep, but only after scrolling past the hero
     (reference first screen is clean). */
  var banner = document.getElementById('disclaimer-banner');
  if (banner) {
    var onScroll = function () {
      banner.classList.toggle('lum21-show', window.scrollY > innerHeight * 0.85);
    };
    addEventListener('scroll', onScroll, { passive: true }); onScroll();
  }

  if (!document.querySelector('.home-hero')) return;

  /* ---- Homepage order: hero -> Studio Network -> Popular ---- */
  function reorder() {
    var main = document.getElementById('main-content');
    var studios = document.getElementById('section-studios');
    var popular = document.querySelector('[aria-labelledby="popular-title"]');
    if (!main || !studios || !popular) return;
    if (main.firstElementChild !== studios) main.prepend(studios);
    if (studios.nextElementSibling !== popular) studios.after(popular);
    studios.classList.add('lum21-studio');
    popular.classList.add('lum21-popular');
  }
  reorder();
  /* studios.js re-places its section on DOMContentLoaded + when
     Continue Watching toggles — keep reference order winning. */
  document.addEventListener('DOMContentLoaded', reorder);
  [300, 900, 2000, 4000].forEach(function (t) { setTimeout(reorder, t); });
  var resume = document.getElementById('section-continue');
  if (resume && window.MutationObserver) {
    new MutationObserver(function () { setTimeout(reorder, 0); })
      .observe(resume, { attributes: true, attributeFilter: ['hidden'] });
  }

  /* Studio heading -> reference star + Studio Network + sub */
  function studioHead() {
    var sec = document.getElementById('section-studios');
    if (!sec || sec.querySelector('.lum21-studio-head')) return;
    var head = sec.querySelector('.section-header');
    if (!head) return;
    var h = document.createElement('div');
    h.className = 'lum21-studio-head';
    h.innerHTML = '<span class="lum21-studio-star" aria-hidden="true">' +
      '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"/></svg></span>' +
      '<span class="lum21-studio-text"><strong>Studio Network</strong>' +
      '<small>World-class studios, premium content.</small></span>';
    head.prepend(h);
  }
  studioHead(); setTimeout(studioHead, 800);

  /* Popular subtitle -> reference copy */
  var popSub = document.querySelector('[aria-labelledby="popular-title"] .section-subtitle');
  if (popSub) popSub.textContent = 'Most watched this week';

  /* Popular cards: play circle + star rating overlay (reference),
     caption hidden by CSS. Cards render async — observe row. */
  function decoratePopular() {
    document.querySelectorAll('#popular-row .movie-card:not(.lum21-card)').forEach(function (card) {
      card.classList.add('lum21-card');
      var wrap = card.querySelector('.poster-wrap');
      if (!wrap) return;
      var ratingEl = card.querySelector('.rating-pill');
      var rating = ratingEl ? ratingEl.textContent.replace(/\s+/g, ' ').trim() : '';
      var ov = document.createElement('span');
      ov.className = 'lum21-card-ov';
      ov.innerHTML = '<span class="lum21-card-play" aria-hidden="true">' +
        '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></span>' +
        (rating ? '<span class="lum21-card-rating"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>' + rating + '</span>' : '');
      wrap.appendChild(ov);
    });
  }
  var row = document.getElementById('popular-row');
  if (row) {
    decoratePopular();
    new MutationObserver(decoratePopular).observe(row, { childList: true });
  }
})();

/* lum23-wordmark */ document.querySelectorAll('.z-word').forEach(e=>{if(e.textContent.trim()==='LUMORA')e.textContent='Lumora'});

/* lum23-subtitle */ document.querySelectorAll('.lum21-popular .section-subtitle').forEach(e=>e.textContent='Most watched this week');

/* v25 nav prefetch on intent */
document.addEventListener('pointerover',function(e){var a=e.target.closest&&e.target.closest('a[href$=".html"],a[href*=".html?"]');if(!a||a.dataset.lumPrefetch)return;a.dataset.lumPrefetch='1';var l=document.createElement('link');l.rel='prefetch';l.href=a.href;document.head.appendChild(l);},{passive:true});

/* v26 roving tabindex for shelves: one tab stop per shelf, arrows move */
(function(){var SHELF='.movies-row,.genre-row,.collections-row,.studio-rail,.cast-row,.seasons-row,.shelf-track,.content-row,.ios-top10-row,.ios-mood-row';
function apply(){document.querySelectorAll(SHELF).forEach(function(sh){var links=sh.querySelectorAll('.card-link');links.forEach(function(a,i){a.tabIndex=i===0?0:-1;});sh.querySelectorAll('.watchlist-btn,button').forEach(function(b){if(b.closest('.movie-card'))b.tabIndex=-1;});});}
apply();new MutationObserver(function(){clearTimeout(window.__lumRove);window.__lumRove=setTimeout(apply,300);}).observe(document.body,{childList:true,subtree:true});
document.addEventListener('keydown',function(e){if(!/ArrowRight|ArrowLeft|Home|End/.test(e.key))return;var a=e.target.closest&&e.target.closest('.card-link');if(!a)return;var sh=a.closest(SHELF);if(!sh)return;var links=[].slice.call(sh.querySelectorAll('.card-link'));var i=links.indexOf(a);var n=e.key==='Home'?0:e.key==='End'?links.length-1:i+(e.key==='ArrowRight'?1:-1);if(n<0||n>=links.length)return;e.preventDefault();links.forEach(function(x){x.tabIndex=-1;});links[n].tabIndex=0;links[n].focus();links[n].scrollIntoView({block:'nearest',inline:'nearest'});});})();
