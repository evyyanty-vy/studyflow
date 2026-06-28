/* ═══════════════════════════════════════════
   StudyFlow — app.js
   Modules: App (timer), Cal (calendar), Music
   ═══════════════════════════════════════════ */

/* ── Utils ── */
function $(id) { return document.getElementById(id); }

function toast(msg, duration = 2600) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), duration);
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function pad(n) { return String(n).padStart(2, '0'); }

/* ── Clock ── */
(function startClock() {
  function tick() {
    const d = new Date();
    $('clock').textContent = pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  }
  tick();
  setInterval(tick, 1000);
})();

/* ── Date chip ── */
(function setDate() {
  const d = new Date();
  const days = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
  const months = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Ags','Sep','Okt','Nov','Des'];
  $('dateChip').textContent = days[d.getDay()] + ', ' + d.getDate() + ' ' + months[d.getMonth()] + ' ' + d.getFullYear();
})();

/* ══════════════════════════════════
   App — Pomodoro Timer
   ══════════════════════════════════ */
const App = (() => {
  let focusMins  = 25;
  let breakMins  = 5;
  let remaining  = 25 * 60;
  let totalSecs  = 25 * 60;
  let isRunning  = false;
  let isBreak    = false;
  let interval   = null;
  let sessCount  = 0;

  const CIRC = 2 * Math.PI * 88; // circumference (r=88)

  /* ── Load saved session count ── */
  function init() {
    const data = JSON.parse(localStorage.getItem('sf_today') || '{}');
    if (data.date === todayKey()) {
      sessCount = data.sess || 0;
    } else {
      sessCount = 0;
    }
    updateSessLabel();
    updateStreak();
    render();
  }

  function saveSess() {
    localStorage.setItem('sf_today', JSON.stringify({ date: todayKey(), sess: sessCount }));
  }

  /* ── Render ── */
  function render() {
    $('timerDisplay').textContent = pad(Math.floor(remaining / 60)) + ':' + pad(remaining % 60);

    const offset = CIRC * (1 - remaining / totalSecs);
    const ring = $('ringFg');
    ring.style.strokeDashoffset = offset;
    ring.classList.toggle('break-mode', isBreak);

    const dot = $('phaseDot');
    dot.classList.toggle('break', isBreak);

    $('phaseLabel').textContent = isBreak ? 'istirahat' : 'fokus';

    // play / pause icon
    $('playIcon').innerHTML = isRunning
      ? '<path d="M6 19h4V5H6zm8-14v14h4V5z"/>'
      : '<path d="M8 5v14l11-7z"/>';
  }

  /* ── Timer control ── */
  function toggle() {
    if (isRunning) {
      pause();
    } else {
      start();
    }
  }

  function start() {
    isRunning = true;
    interval = setInterval(() => {
      if (remaining <= 0) {
        clearInterval(interval);
        isRunning = false;
        onPhaseEnd();
        return;
      }
      remaining--;
      render();
    }, 1000);
    render();
  }

  function pause() {
    clearInterval(interval);
    isRunning = false;
    render();
  }

  function reset() {
    clearInterval(interval);
    isRunning = false;
    isBreak   = false;
    remaining = focusMins * 60;
    totalSecs = focusMins * 60;
    render();
  }

  function skip() {
    clearInterval(interval);
    isRunning = false;
    flipPhase();
    render();
  }

  function flipPhase() {
    if (!isBreak) {
      isBreak   = true;
      remaining = breakMins * 60;
      totalSecs = breakMins * 60;
    } else {
      isBreak   = false;
      remaining = focusMins * 60;
      totalSecs = focusMins * 60;
    }
  }

  function onPhaseEnd() {
    beep();
    if (!isBreak) {
      // Completed a focus session
      sessCount++;
      saveSess();
      Cal.logToday();
      updateSessLabel();
      updateStreak();
      toast('Sesi selesai! 🎉 Istirahat dulu ya~');
    } else {
      toast('Istirahat selesai, semangat fokus lagi! 💪');
    }
    flipPhase();
    render();
  }

  function updateSessLabel() {
    $('sessNum').textContent = sessCount;
  }

  /* ── Presets ── */
  function setPreset(btn) {
    document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
    btn.classList.add('active');
    focusMins = parseInt(btn.dataset.focus);
    breakMins = parseInt(btn.dataset.break);
    isBreak   = false;
    clearInterval(interval);
    isRunning = false;
    remaining = focusMins * 60;
    totalSecs = focusMins * 60;
    render();
    toast('Timer: ' + focusMins + ' menit fokus, ' + breakMins + ' menit istirahat');
  }

  function applyCustom() {
    const f = parseInt($('cfInput').value) || 25;
    const b = parseInt($('cbInput').value) || 5;
    focusMins = Math.min(Math.max(f, 1), 180);
    breakMins = Math.min(Math.max(b, 1), 60);
    document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
    isBreak   = false;
    clearInterval(interval);
    isRunning = false;
    remaining = focusMins * 60;
    totalSecs = focusMins * 60;
    render();
    toast('Timer diatur: ' + focusMins + ' mnt fokus / ' + breakMins + ' mnt istirahat ✏️');
  }

  /* ── Streak ── */
  function updateStreak() {
    const log = JSON.parse(localStorage.getItem('sf_log') || '{}');
    let streak = 0;
    let d = new Date();
    for (let i = 0; i < 400; i++) {
      const key = d.toISOString().slice(0, 10);
      if (log[key]) {
        streak++;
      } else if (i > 0) {
        break;
      }
      d.setDate(d.getDate() - 1);
    }
    $('streakNum').textContent = streak;
  }

  /* ── Beep ── */
  function beep() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const notes = [880, 1100, 1320];
      notes.forEach((freq, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.35, ctx.currentTime + i * 0.22);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.22 + 0.35);
        o.connect(g);
        g.connect(ctx.destination);
        o.frequency.value = freq;
        o.type = 'sine';
        o.start(ctx.currentTime + i * 0.22);
        o.stop(ctx.currentTime + i * 0.22 + 0.4);
      });
    } catch (e) { /* silently fail if audio unavailable */ }
  }

  init();

  return { toggle, reset, skip, setPreset, applyCustom };
})();


/* ══════════════════════════════════
   Cal — Calendar
   ══════════════════════════════════ */
const Cal = (() => {
  const MONTHS = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
  const DAY_NAMES = ['Sen','Sel','Rab','Kam','Jum','Sab','Min'];
  let year, month;

  function init() {
    const now = new Date();
    year  = now.getFullYear();
    month = now.getMonth();
    render();
  }

  function render() {
    $('calTitle').textContent = MONTHS[month] + ' ' + year;
    const log = JSON.parse(localStorage.getItem('sf_log') || '{}');
    const grid = $('calGrid');
    grid.innerHTML = '';

    // Day name headers
    DAY_NAMES.forEach(d => {
      const el = document.createElement('div');
      el.className = 'cal-dn';
      el.textContent = d;
      grid.appendChild(el);
    });

    const firstDay = new Date(year, month, 1);
    const lastDate = new Date(year, month + 1, 0).getDate();
    // Monday-based: (0=Sun→6, 1=Mon→0, ...)
    const startOffset = (firstDay.getDay() + 6) % 7;
    const todayStr = new Date().toISOString().slice(0, 10);

    // Filler before
    for (let i = 0; i < startOffset; i++) {
      const el = document.createElement('div');
      el.className = 'cal-d other';
      const d = new Date(year, month, -(startOffset - 1 - i));
      el.textContent = d.getDate();
      grid.appendChild(el);
    }

    // Actual days
    for (let d = 1; d <= lastDate; d++) {
      const el = document.createElement('div');
      const key = year + '-' + pad(month + 1) + '-' + pad(d);
      const isToday = key === todayStr;
      const studied = !!log[key];
      el.className = 'cal-d' + (isToday ? ' today' : '') + (studied ? ' studied' : '');
      el.title = studied ? log[key] + ' sesi belajar' : '';
      el.textContent = d;
      grid.appendChild(el);
    }
  }

  function logToday() {
    const key = todayKey();
    const log = JSON.parse(localStorage.getItem('sf_log') || '{}');
    log[key] = (log[key] || 0) + 1;
    localStorage.setItem('sf_log', JSON.stringify(log));
    render();
  }

  function prev() { month--; if (month < 0) { month = 11; year--; } render(); }
  function next() { month++; if (month > 11) { month = 0; year++; } render(); }

  init();
  return { logToday, prev, next };
})();


/* ══════════════════════════════════
   Music — Local File Player
   ══════════════════════════════════ */
const Music = (() => {
  const audio    = $('audioEl');
  let playlist   = [];
  let current    = -1;
  let isPlaying  = false;

  // ── IndexedDB setup ──
  let db;
  const DB_NAME    = 'studyflow_db';
  const DB_VERSION = 1;
  const STORE      = 'tracks';

  function initDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = e => {
        const database = e.target.result;
        if (!database.objectStoreNames.contains(STORE)) {
          database.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
        }
      };
      req.onsuccess = e => { db = e.target.result; resolve(); };
      req.onerror   = () => reject(req.error);
    });
  }

  function saveTrackToDB(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = e => {
        const tx    = db.transaction(STORE, 'readwrite');
        const store = tx.objectStore(STORE);
        const req   = store.add({ name: file.name.replace(/\.[^.]+$/, ''), data: e.target.result });
        req.onsuccess = () => resolve(req.result); // returns generated id
        req.onerror   = () => reject(req.error);
      };
      reader.readAsDataURL(file);
    });
  }

  function deleteTrackFromDB(id) {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).delete(id);
  }

  function loadAllFromDB() {
    return new Promise((resolve, reject) => {
      const tx    = db.transaction(STORE, 'readonly');
      const store = tx.objectStore(STORE);
      const req   = store.getAll();
      req.onsuccess = () => resolve(req.result);
      req.onerror   = () => reject(req.error);
    });
  }

  // ── Init: load saved tracks ──
  async function init() {
    await initDB();
    const saved = await loadAllFromDB();
    saved.forEach(track => {
      playlist.push({ id: track.id, name: track.name, url: track.data });
    });
    renderPlaylist();
    if (playlist.length > 0) {
      $('nowPlaying').style.display = 'flex';
      selectSilent(0); // load first track tanpa autoplay
    }
  }

  // ── Load files from input ──
  async function load(files) {
    for (const file of Array.from(files)) {
      const id  = await saveTrackToDB(file);
      const url = await new Promise(resolve => {
        const reader = new FileReader();
        reader.onload = e => resolve(e.target.result);
        reader.readAsDataURL(file);
      });
      const name = file.name.replace(/\.[^.]+$/, '');
      playlist.push({ id, name, url });
    }
    renderPlaylist();
    $('nowPlaying').style.display = 'flex';
    if (current === -1) selectSilent(0);
    toast('Lagu disimpan! Besok langsung ada 🎵');
  }

  // ── Select tanpa autoplay ──
  function selectSilent(idx) {
    current       = idx;
    audio.src     = playlist[idx].url;
    $('npTitle').textContent = playlist[idx].name;
    renderPlaylist();
  }

  // ── Select & play ──
  function select(idx) {
    selectSilent(idx);
    audio.play();
    isPlaying = true;
    $('npVinyl').classList.add('spinning');
    $('npPlayBtn').innerHTML = '⏸';
    renderPlaylist();
  }

  function togglePlay() {
    if (current === -1) return;
    if (isPlaying) {
      audio.pause();
      isPlaying = false;
      $('npVinyl').classList.remove('spinning');
      $('npPlayBtn').innerHTML = '▶';
    } else {
      audio.play();
      isPlaying = true;
      $('npVinyl').classList.add('spinning');
      $('npPlayBtn').innerHTML = '⏸';
    }
  }

  function next() {
    if (!playlist.length) return;
    select((current + 1) % playlist.length);
  }

  function prev() {
    if (!playlist.length) return;
    select((current - 1 + playlist.length) % playlist.length);
  }

  function setVol(v) { audio.volume = parseFloat(v); }

  function remove(idx) {
    deleteTrackFromDB(playlist[idx].id);
    playlist.splice(idx, 1);
    if (current === idx) {
      audio.pause(); isPlaying = false;
      $('npVinyl').classList.remove('spinning');
      current = playlist.length ? 0 : -1;
      if (current === 0) selectSilent(0);
    } else if (current > idx) {
      current--;
    }
    $('nowPlaying').style.display = playlist.length ? 'flex' : 'none';
    renderPlaylist();
  }

  function renderPlaylist() {
    const ul = $('playlist');
    ul.innerHTML = '';
    playlist.forEach((track, i) => {
      const li   = document.createElement('li');
      li.className = 'pl-item' + (i === current ? ' active' : '');

      const icon = document.createElement('span');
      icon.className = 'pl-icon';
      icon.textContent = i === current ? '♪' : '♩';

      const name = document.createElement('span');
      name.className = 'pl-name';
      name.textContent = track.name;

      const del  = document.createElement('button');
      del.className   = 'pl-del';
      del.textContent = '✕';
      del.title       = 'Hapus dari playlist';
      del.onclick = e => { e.stopPropagation(); remove(i); };

      li.append(icon, name, del);
      li.onclick = () => select(i);
      ul.appendChild(li);
    });
  }

  audio.addEventListener('ended', () => next());

  init(); // jalankan saat halaman dibuka

  return { load, togglePlay, next, prev, setVol };
})();