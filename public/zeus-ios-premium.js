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
  radiant.innerHTML = '<div class="ios-radiant-img"></div><div class="ios-radiant-layer on"></div><div class="ios-radiant-layer"></div>';
  document.body.prepend(radiant);
  var layers = radiant.querySelectorAll('.ios-radiant-layer');
  var imgLayer = radiant.querySelector('.ios-radiant-img');
  var front = 0, lastArt = '';

  function setRadiant(colors, art) {
    var back = layers[1 - front];
    ['--rad1', '--rad2', '--rad3'].forEach(function (v, i) {
      back.style.setProperty(v, colors[i]);
      document.documentElement.style.setProperty(v, colors[i]);
    });
    back.classList.add('on'); layers[front].classList.remove('on'); front = 1 - front;
    if (art) { imgLayer.style.backgroundImage = 'url("' + art + '")'; imgLayer.classList.add('on'); }
  }
  function boost(r, g, b) { // lift dark poster colours into radiant glow
    var m = Math.max(r, g, b, 1), s = Math.min(2.1, 215 / m);
    return [Math.min(255, r * s + 28), Math.min(255, g * s + 28), Math.min(255, b * s + 28)]
      .map(function (v) { return Math.round(v); }).join(',');
  }
  function sampleArt(art, title) {
    var img = new Image(); img.crossOrigin = 'anonymous';
    img.onload = function () {
      try {
        var c = document.createElement('canvas'); c.width = 48; c.height = 27;
        var x = c.getContext('2d'); x.drawImage(img, 0, 0, 48, 27);
        var d = x.getImageData(0, 0, 48, 27).data, zones = [[0, 0], [0, 0], [0, 0]], counts = [0, 0, 0];
        for (var i = 0; i < d.length; i += 4) {
          var px = (i / 4) % 48, zone = px < 16 ? 0 : px < 32 ? 1 : 2;
          var sat = Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]);
          var w = 1 + sat / 40; // favour colourful pixels
          zones[zone][0] += 0; counts[zone] += w;
          zones[zone] = zones[zone] || [0, 0, 0];
        }
        // second pass accumulating rgb per zone (kept simple + safe)
        var sums = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; counts = [0, 0, 0];
        for (var j = 0; j < d.length; j += 4) {
          var px2 = (j / 4) % 48, z = px2 < 16 ? 0 : px2 < 32 ? 1 : 2;
          var sat2 = Math.max(d[j], d[j + 1], d[j + 2]) - Math.min(d[j], d[j + 1], d[j + 2]);
          var w2 = 1 + sat2 / 36;
          sums[z][0] += d[j] * w2; sums[z][1] += d[j + 1] * w2; sums[z][2] += d[j + 2] * w2; counts[z] += w2;
        }
        var colors = sums.map(function (s, i) { return boost(s[0] / counts[i], s[1] / counts[i], s[2] / counts[i]); });
        setRadiant(colors, art);
      } catch (e) { fallbackPalette(title, art); }
    };
    img.onerror = function () { fallbackPalette(title, art); };
    img.src = art;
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
    if (!m || m[1] === lastArt) return;
    lastArt = m[1];
    var title = slide.querySelector('.hero-title');
    sampleArt(m[1], title && title.textContent);
  }
  var heroEl = document.getElementById('hero');
  if (heroEl) {
    new MutationObserver(syncRadiant).observe(heroEl, { subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
    syncRadiant(); setTimeout(syncRadiant, 1500); setTimeout(syncRadiant, 4000);
  }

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
