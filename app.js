const $ = (id) => document.getElementById(id);
const W = 960;
const H = 540;
const BRAWL_SECONDS = 120;
const START_STOCKS = 2;
const ROOM_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const GY = 440;
const SPAWN_X = [170, 790, 360, 600];
const SLOT_COLORS = ['#3b86d6', '#e8576b', '#2f9e57', '#8b5cf6'];

const POKEMON = {
  volta:     { name: '볼티',       en: 'VOLTI',     type: 'ELECTRIC', speed: 4.4, damage: 9,  proj: 9.6, cd: 330, hp: 100, color: '#f5d64d', special: 'SPARK BOLT',  exName: 'THUNDER OVERDRIVE' },
  ember:     { name: '엠버',       en: 'EMBER',     type: 'FIRE',     speed: 3.7, damage: 12, proj: 7.8, cd: 400, hp: 105, color: '#ff895e', special: 'FLARE SHOT',  exName: 'INFERNO BLAZE' },
  marin:     { name: '마린',       en: 'MARIN',     type: 'WATER',    speed: 3.5, damage: 10, proj: 7.4, cd: 390, hp: 120, color: '#65c5fa', special: 'WAVE SHOT',   exName: 'TIDAL SURGE' },
  leafy:     { name: '리피',       en: 'LEAFY',     type: 'GRASS',    speed: 3.8, damage: 11, proj: 7.8, cd: 390, hp: 115, color: '#83d28b', special: 'LEAF CUTTER', exName: 'RAZOR STORM' },
  fluff:     { name: '플러프',     en: 'FLUFF',     type: 'NORMAL',   speed: 4.7, damage: 8,  proj: 10,  cd: 300, hp: 95,  color: '#d8aa72', special: 'DASH BEAM',   exName: 'HYPER STAR' },
  shade:     { name: '쉐이드',     en: 'SHADE',     type: 'GHOST',    speed: 3.9, damage: 13, proj: 7.0, cd: 430, hp: 95,  color: '#ae8af8', special: 'SHADOW ORB',  exName: 'VOID PHANTOM' },
  metagross: { name: '메타그로스', en: 'METAGROSS', type: 'STEEL',    speed: 3.3, damage: 14, proj: 8.2, cd: 440, hp: 130, color: '#6cb4d8', special: 'METEOR MASH', exName: 'GIGA METEOR' }
};

const STAGES = {
  meadow:  { id: 'meadow',  label: '초원',     en: 'GREEN MEADOW', desc: '양쪽 나무 발판 (지형 활용)',
    platforms: [{ x: 150, y: 332, w: 160 }, { x: 650, y: 332, w: 160 }] },
  volcano: { id: 'volcano', label: '화산',     en: 'MAGMA FORGE',  desc: '현무암 발판 + 중앙 용암 간헐천',
    platforms: [{ x: 120, y: 338, w: 150 }, { x: 690, y: 338, w: 150 }], geyser: { x: 480, w: 64 } },
  sky:     { id: 'sky',     label: '하늘신전', en: 'SKY TEMPLE',   desc: '움직이는 부유 발판 + 바람 점프대',
    movingPlatform: { y: 318, w: 170 }, pads: [{ x: 145, w: 64 }, { x: 815, w: 64 }] },
  cyber:   { id: 'cyber',   label: '사이버',   en: 'NEON CIRCUIT', desc: '부서지는 엄폐물 큐브 + 중앙 EX 충전 패드',
    exPad: { x: 480, w: 110 }, crates: [{ x: 300, w: 46, h: 64 }, { x: 660, w: 46, h: 64 }] }
};
const STAGE_KEYS = Object.keys(STAGES);

// ===== 레트로 효과음 (Web Audio API) =====
const SFX = {
  ctx: null, enabled: true,
  ensure() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx?.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  },
  tone(freq, endFreq, dur, type = 'square', vol = 0.08, delay = 0) {
    const ac = this.ensure();
    if (!ac) return;
    const t = ac.currentTime + delay;
    const osc = ac.createOscillator(), g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g); g.connect(ac.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  },
  play(kind) {
    if (!this.enabled) return;
    if (kind === 'hit') { this.tone(240, 75, 0.09, 'sawtooth', 0.11); this.tone(140, 50, 0.08, 'square', 0.07, 0.02); }
    else if (kind === 'heavy') { this.tone(320, 55, 0.16, 'sawtooth', 0.14); this.tone(180, 45, 0.18, 'square', 0.1, 0.03); }
    else if (kind === 'guard') { this.tone(520, 780, 0.07, 'triangle', 0.09); }
    else if (kind === 'break') { this.tone(420, 90, 0.25, 'sawtooth', 0.14); this.tone(260, 60, 0.25, 'square', 0.1, 0.05); }
    else if (kind === 'special') { this.tone(380, 760, 0.12, 'square', 0.08); this.tone(600, 980, 0.12, 'triangle', 0.07, 0.06); }
    else if (kind === 'ex') { this.tone(440, 880, 0.12, 'sawtooth', 0.11); this.tone(660, 1320, 0.18, 'square', 0.09, 0.08); }
    else if (kind === 'dash') { this.tone(280, 520, 0.06, 'sine', 0.06); }
    else if (kind === 'jump') { this.tone(260, 490, 0.09, 'square', 0.05); }
    else if (kind === 'pad') { this.tone(320, 880, 0.14, 'triangle', 0.08); }
    else if (kind === 'count') { this.tone(540, 540, 0.08, 'square', 0.06); }
    else if (kind === 'start') { this.tone(660, 990, 0.16, 'square', 0.09); }
    else if (kind === 'ko') { this.tone(360, 80, 0.35, 'sawtooth', 0.13); this.tone(240, 50, 0.4, 'square', 0.1, 0.1); }
  }
};

// ===== 배경음악 (BGM: bgm/lobby.mp3, bgm/battle.mp3) =====
const BGM = {
  tracks: {
    lobby:  Object.assign(new Audio('bgm/lobby.mp3'),  { loop: true, preload: 'auto', volume: 0.45 }),
    battle: Object.assign(new Audio('bgm/battle.mp3'), { loop: true, preload: 'auto', volume: 0.5 })
  },
  currentName: null,
  unlocked: false,
  init() {
    for (const [name, tr] of Object.entries(this.tracks)) {
      tr.addEventListener('canplay', () => {
        if (SFX.enabled && this.currentName === name && tr.paused) tr.play().catch(() => {});
      });
      tr.addEventListener('error', () => console.warn(`BGM load failed: bgm/${name}.mp3`));
    }
  },
  play(name) {
    if (!SFX.enabled) return;
    const tr = this.tracks[name];
    if (!tr) return;
    if (this.currentName === name && !tr.paused) return;
    if (this.currentName !== name) this.stop();
    this.currentName = name;
    const p = tr.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        this.unlocked = true;
        window.removeEventListener('click', unlockBgm);
        window.removeEventListener('touchend', unlockBgm);
        window.removeEventListener('keydown', unlockBgm);
      }).catch((err) => console.warn('BGM play blocked/deferred:', err?.name || err));
    }
  },
  stop() {
    if (this.currentName && this.tracks[this.currentName]) {
      const tr = this.tracks[this.currentName];
      tr.pause();
      try { tr.currentTime = 0; } catch {}
    }
    this.currentName = null;
  }
};
BGM.init();
const unlockBgm = () => {
  if (!SFX.enabled || BGM.unlocked) return;
  BGM.play(state.phase === 'lobby' ? 'lobby' : 'battle');
};
window.addEventListener('click', unlockBgm);
window.addEventListener('touchend', unlockBgm);
window.addEventListener('keydown', unlockBgm);

function drawCreature(c, x, y, o) {
  const p = POKEMON[o.key] || POKEMON.volta, h = o.crouch ? 62 : 100;
  const bob = o.crouch ? 0 : Math.sin((o.t || 0) / 200) * 2;
  c.save(); c.translate(x, y);
  c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(0, 2, 34, 8, 0, 0, 7); c.fill();
  c.scale(o.face || 1, 1); c.translate(0, bob);
  c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.35)'; c.fillStyle = p.color;
  const t = p.type, top = -h;
  c.beginPath();
  if (t === 'ELECTRIC') { c.moveTo(-18, top + 8); c.lineTo(-30, top - 28); c.lineTo(-4, top + 4); c.moveTo(6, top + 4); c.lineTo(26, top - 28); c.lineTo(22, top + 10); c.moveTo(-28, -h * .3); c.lineTo(-50, -h * .5); c.lineTo(-38, -h * .5); c.lineTo(-56, -h * .78); c.lineTo(-30, -h * .45); }
  else if (t === 'FIRE') { c.fillStyle = '#ffb347'; c.moveTo(-10, top + 6); c.quadraticCurveTo(-6, top - 30, 8, top - 34); c.quadraticCurveTo(6, top - 10, 14, top + 6); c.moveTo(-26, -h * .25); c.quadraticCurveTo(-52, -h * .3, -46, -h * .62); c.quadraticCurveTo(-34, -h * .4, -24, -h * .4); }
  else if (t === 'WATER') { c.moveTo(-6, top + 4); c.quadraticCurveTo(-4, top - 34, 20, top - 22); c.quadraticCurveTo(8, top - 12, 12, top + 8); c.moveTo(-26, -h * .2); c.lineTo(-52, -h * .1); c.lineTo(-44, -h * .45); }
  else if (t === 'GRASS') { c.fillStyle = '#4fae6a'; c.ellipse(-2, top - 8, 9, 24, .5, 0, 7); c.moveTo(-26, -h * .2); c.quadraticCurveTo(-54, -h * .2, -48, -h * .55); }
  else if (t === 'NORMAL') { c.arc(-18, top + 4, 11, 0, 7); c.moveTo(30, top + 4); c.arc(18, top + 4, 11, 0, 7); c.moveTo(-26, -h * .3); c.arc(-42, -h * .36, 16, 0, 7); }
  else if (t === 'STEEL') { c.fillStyle = '#8d99a6'; c.rect(-38, -h * .55, 16, 36); c.rect(22, -h * .55, 16, 36); }
  else { c.fillStyle = '#7a5ad6'; c.moveTo(-20, top + 8); c.lineTo(-14, top - 22); c.lineTo(-2, top + 4); c.moveTo(4, top + 4); c.lineTo(16, top - 22); c.lineTo(22, top + 10); }
  c.fill(); c.stroke();
  c.fillStyle = t === 'STEEL' ? '#8d99a6' : p.color; c.beginPath(); c.ellipse(0, -h / 2, 32, h / 2, 0, 0, 7); c.fill(); c.stroke();
  c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.ellipse(-8, -h * .72, 12, h * .14, 0, 0, 7); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(14, -h * .68, 7, 0, 7); c.fill();
  c.fillStyle = '#1b1f3a'; c.beginPath(); c.arc(16, -h * .68, 3.5, 0, 7); c.fill();
  c.fillStyle = 'rgba(255,110,150,.55)'; c.beginPath(); c.arc(22, -h * .5, 5, 0, 7); c.fill();
  const fy = o.crouch ? -22 : -62;
  c.fillStyle = t === 'STEEL' ? '#d4a843' : p.color; c.beginPath();
  if (o.act === 'mid' || o.act === 'low' || o.act === 'special' || o.act === 'air') c.arc(48, o.act === 'low' ? -18 : fy, 13, 0, 7); else c.arc(28, -h * .38, 9, 0, 7);
  c.fill(); c.stroke();
  if (o.guard) { c.strokeStyle = 'rgba(125,234,255,.9)'; c.lineWidth = 5; c.beginPath(); c.arc(30, -h / 2, h * .62, -1.1, 1.1); c.stroke(); }
  c.restore();
}

const PORTRAITS = {};
const SPRITE = {
  w: 192, h: 192, draw: 168, foot: 6, pixel: false,
  anims: {
    idle: { row: 0, n: 4, fps: 6 },  walk: { row: 1, n: 6, fps: 10 },
    jump: { row: 2, n: 2 },          crouch: { row: 3, n: 1 },
    guard: { row: 4, n: 1 },         mid: { row: 5, n: 3 },
    low: { row: 6, n: 3 },           special: { row: 7, n: 3 },
    hit: { row: 8, n: 2 },           air: { row: 6, n: 3 }
  }
};
const ACT_MS = { mid: 280, low: 290, air: 280, special: 360, hit: 240, guardBreak: 850 };
const SHEETS = {};

function loadSheets() {
  for (const key of Object.keys(POKEMON)) {
    const img = new Image();
    img.onload = () => {
      SHEETS[key] = img;
      delete PORTRAITS[key];
      document.querySelectorAll(`[data-pokemon="${key}"] img`).forEach((el) => { el.src = artUrl(key); });
      if (key === state.selectedPokemon && $('heroImg')) $('heroImg').src = artUrl(key);
      renderBrawlHud(true);
    };
    img.src = `sprites/${key}.png`;
  }
}

function drawFighter(c, x, y, o) {
  const img = SHEETS[o.key];
  if (!img) return drawCreature(c, x, y, o);
  let name = 'idle';
  if (o.act === 'guardBreak') name = 'hit';
  else if (o.act && SPRITE.anims[o.act]) name = o.act;
  else if (o.air) name = 'jump';
  else if (o.crouch) name = 'crouch';
  else if (o.guard) name = 'guard';
  else if (o.moving) name = 'walk';
  const a = SPRITE.anims[name];
  let f;
  if (name === 'jump') f = (o.vy || 0) < 0 ? 0 : Math.min(1, a.n - 1);
  else if (ACT_MS[o.act] || ACT_MS[name]) f = Math.min(a.n - 1, Math.floor((o.prog || 0) * a.n));
  else f = Math.floor((o.t || 0) / 1000 * (a.fps || 6)) % a.n;
  const k = SPRITE.draw / SPRITE.h, dw = SPRITE.w * k;
  c.save(); c.translate(x, y);
  if (o.alpha != null) c.globalAlpha = o.alpha;
  c.fillStyle = o.ringColor || 'rgba(0,0,0,.28)';
  c.beginPath(); c.ellipse(0, 2, 34, 8, 0, 0, 7); c.fill();
  c.scale(o.face || 1, 1);
  c.imageSmoothingEnabled = !SPRITE.pixel;
  c.drawImage(img, f * SPRITE.w, a.row * SPRITE.h, SPRITE.w, SPRITE.h, -dw / 2, -SPRITE.draw + SPRITE.foot * k, dw, SPRITE.draw);
  if (o.guard) {
    c.strokeStyle = o.guardHp < 30 ? 'rgba(255,110,130,.9)' : 'rgba(115,215,255,.85)';
    c.lineWidth = 5; c.beginPath(); c.arc(24, -68, 56, -1.05, 1.05); c.stroke();
  }
  if (o.act === 'guardBreak') {
    c.strokeStyle = '#ff5e7e'; c.lineWidth = 4;
    c.beginPath(); c.arc(0, -76, 50 + Math.sin((o.t || 0) / 40) * 6, 0, 7); c.stroke();
  }
  c.restore();
}

function artUrl(key) {
  if (PORTRAITS[key]) return PORTRAITS[key];
  const cv = document.createElement('canvas'); cv.width = 150; cv.height = 150;
  if (SHEETS[key]) {
    const g = cv.getContext('2d'); g.imageSmoothingEnabled = !SPRITE.pixel;
    g.drawImage(SHEETS[key], 0, 0, SPRITE.w, SPRITE.h, 0, 0, 150, 150);
  } else {
    drawCreature(cv.getContext('2d'), 75, 138, { key, face: 1, t: 0 });
  }
  return (PORTRAITS[key] = cv.toDataURL());
}

const canvas = $('gameCanvas');
const ctx = canvas.getContext('2d');
const state = {
  selectedPokemon: 'volta', selectedStage: 'random', activeStage: 'meadow', cpuCount: 4,
  crates: [], lastGeyserHit: 0, lastPadAt: 0,
  nickname: 'PLAYER', roomCode: '', role: null, slot: 1,
  supabase: null, channel: null, userId: makeId(), presenceRecords: [],
  self: null, others: [], // 최대 3명의 상대(온라인 또는 CPU)
  connected: false, phase: 'lobby', startAt: 0, roundEndAt: 0, lastCountShown: 0,
  sentStart: false, resultShown: false, lastStateAt: 0, lastFrameAt: 0,
  bullets: [], remoteBullets: [], particles: [], afterimages: [], floatTexts: [],
  keys: {}, tapTimes: { left: 0, right: 0 }, move: { x: 0, y: 0 },
  lastAttack: 0, lastSpecial: 0, lastDash: 0, lastToast: 0,
  hitstopUntil: 0, shake: 0, raf: 0, roomClosing: false, hudSig: ''
};

function makeId() {
  return (globalThis.crypto?.randomUUID?.() || `p-${Math.random().toString(36).slice(2)}-${Date.now()}`);
}
function setMessage(message, kind = '') {
  const el = $('lobbyMessage');
  el.textContent = message;
  el.className = `message ${kind}`.trim();
}
function setConnection(label, online = false) {
  $('connectionLabel').textContent = label;
  const dot = document.querySelector('.status-dot');
  dot.style.background = online ? '#70e4a8' : '#f0bd5d';
  dot.style.boxShadow = online ? '0 0 12px rgba(112,228,168,.7)' : '0 0 12px rgba(240,189,93,.7)';
}
function showToast(message) {
  const toast = $('gameToast');
  toast.textContent = message;
  toast.classList.add('show');
  state.lastToast = performance.now();
}
function addFloatText(x, y, text, color = '#fff', size = 18) {
  state.floatTexts.push({ x, y, text, color, size, life: 740, maxLife: 740, vy: -0.95 });
}
function currentPokemon() { return POKEMON[state.selectedPokemon] || POKEMON.volta; }
function allFighters() { return [state.self, ...state.others].filter(Boolean).sort((a, b) => (a.slot || 1) - (b.slot || 1)); }
function aliveFighters() { return allFighters().filter((f) => (f.stocks ?? START_STOCKS) > 0); }

function pickStageId() {
  if (state.selectedStage !== 'random' && STAGES[state.selectedStage]) return state.selectedStage;
  return STAGE_KEYS[Math.floor(Math.random() * STAGE_KEYS.length)];
}
function initStageEntities(stageId) {
  state.activeStage = STAGES[stageId] ? stageId : 'meadow';
  const st = STAGES[state.activeStage];
  state.crates = (st.crates || []).map((c) => ({ x: c.x, w: c.w, h: c.h, hp: 24, maxHp: 24, respawnAt: 0 }));
  state.lastGeyserHit = 0; state.lastPadAt = 0;
  if ($('activeStageName')) $('activeStageName').textContent = st.en;
}

function renderFighterStats(key) {
  const p = POKEMON[key] || POKEMON.volta;
  const hpPct = Math.round((p.hp / 130) * 100);
  const spdPct = Math.round((p.speed / 4.8) * 100);
  const pwrPct = Math.round((p.damage / 14) * 100);
  $('fighterStats').innerHTML = `
    <div class="stat-head"><b>${p.name} (${p.en})</b><span>특수기: ${p.special} / EX: ${p.exName}</span></div>
    <div class="stat-row"><span>HP</span><div class="stat-bar"><i style="width:${hpPct}%"></i></div></div>
    <div class="stat-row"><span>SPD</span><div class="stat-bar"><i style="width:${spdPct}%"></i></div></div>
    <div class="stat-row"><span>PWR</span><div class="stat-bar"><i style="width:${pwrPct}%"></i></div></div>
    <div class="stat-row"><span>TYPE</span><b class="${p.type.toLowerCase()}">${p.type}</b></div>
  `;
}

// 사운드 토글
$('soundToggle').addEventListener('click', () => {
  SFX.enabled = !SFX.enabled;
  $('soundToggle').textContent = SFX.enabled ? 'SFX ON' : 'SFX OFF';
  $('soundToggle').setAttribute('aria-pressed', String(SFX.enabled));
  if (SFX.enabled) {
    SFX.play('count');
    BGM.play(state.phase === 'lobby' ? 'lobby' : 'battle');
  } else {
    BGM.stop();
  }
});

// 캐릭터 / 스테이지 / 인원 선택
$('pokemonGrid').addEventListener('click', (event) => {
  const card = event.target.closest('[data-pokemon]');
  if (!card || state.phase !== 'lobby') return;
  state.selectedPokemon = card.dataset.pokemon;
  document.querySelectorAll('.pokemon-card').forEach((el) => {
    const selected = el === card;
    el.classList.toggle('selected', selected);
    el.setAttribute('aria-pressed', String(selected));
  });
  $('selectedPokemonTag').textContent = `${currentPokemon().en} SELECTED`;
  $('heroImg').src = artUrl(state.selectedPokemon);
  renderFighterStats(state.selectedPokemon);
  SFX.play('count');
});

$('stageGrid').addEventListener('click', (event) => {
  const btn = event.target.closest('[data-stage]');
  if (!btn || state.phase !== 'lobby') return;
  state.selectedStage = btn.dataset.stage;
  document.querySelectorAll('.stage-btn').forEach((el) => el.classList.toggle('selected', el === btn));
  const st = STAGES[state.selectedStage];
  $('stageHint').textContent = st ? `${st.en} · ${st.desc}` : '매 판 랜덤 아레나 · 구조물 기믹 포함';
  SFX.play('count');
});

$('cpuCountGrid')?.addEventListener('click', (event) => {
  const btn = event.target.closest('[data-count]');
  if (!btn || state.phase !== 'lobby') return;
  state.cpuCount = Number(btn.dataset.count) || 4;
  document.querySelectorAll('.cpu-count-btn').forEach((el) => el.classList.toggle('selected', el === btn));
  SFX.play('count');
});

$('createRoom').addEventListener('click', () => {
  const code = randomRoomCode();
  $('roomCode').value = code;
  connectToRoom(code);
});
$('joinRoom').addEventListener('click', () => {
  const code = $('roomCode').value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length < 4 || code.length > 8) {
    setMessage('방 코드는 4~8자리 영문 또는 숫자로 입력해줘.', 'error');
    return;
  }
  connectToRoom(code);
});
$('copyRoom').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(state.roomCode); showToast('ROOM CODE COPIED'); }
  catch { $('activeRoom').textContent = state.roomCode; showToast(`ROOM: ${state.roomCode}`); }
});
$('leaveRoom').addEventListener('click', () => leaveRoom(false));
$('hostStartBtn')?.addEventListener('click', () => {
  if (state.role !== 'P1' || state.sentStart || state.others.length < 1) return;
  launchOnlineMatch();
});
$('rematchButton').addEventListener('click', () => {
  const stageId = pickStageId();
  if (state.cpu) { resetBrawlMatch(Date.now() + 2800, stageId); return; }
  if (!state.channel || state.others.length < 1) return;
  const startAt = Date.now() + 3000;
  resetBrawlMatch(startAt, stageId);
  broadcast('rematch', { startAt, stageId });
});

function randomRoomCode() {
  let code = '';
  for (let i = 0; i < 6; i++) code += ROOM_CHARS[Math.floor(Math.random() * ROOM_CHARS.length)];
  return code;
}

async function connectToRoom(code) {
  if (state.phase !== 'lobby') return;
  const config = window.GAME_CONFIG || {};
  const url = (config.SUPABASE_URL || '').trim();
  const key = (config.SUPABASE_KEY || '').trim();
  if (!url || !key) {
    setMessage('아직 실시간 서버가 연결되지 않았어. 압축 파일의 README에서 Supabase 설정을 먼저 진행해줘.', 'error');
    return;
  }
  state.nickname = ($('nickname').value.trim() || 'PLAYER').slice(0, 12);
  state.roomCode = code;
  $('createRoom').disabled = true;
  $('joinRoom').disabled = true;
  setMessage('대전 방에 연결하는 중...', '');
  try {
    const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
    state.supabase = createClient(url, key, {
      realtime: { params: { eventsPerSecond: 30 } },
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
    });
    state.channel = state.supabase.channel(`poke-duel-${code}`, {
      config: { broadcast: { self: false }, presence: { key: state.userId } }
    });
    bindChannelEvents();
    state.channel.subscribe(async (status, err) => {
      if (status === 'SUBSCRIBED') {
        state.connected = true;
        setConnection('ROOM CONNECTED', true);
        state.self = createFighter(state.userId, state.nickname, state.selectedPokemon, 1, false);
        const trackResult = await state.channel.track({
          userId: state.userId,
          nickname: state.nickname,
          pokemonId: state.selectedPokemon,
          joinedAt: Date.now()
        });
        if (trackResult?.error) throw trackResult.error;
        await refreshPresence();
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
        setConnection('CONNECTION LOST', false);
        if (err) console.error(err);
        setMessage('서버 연결이 끊겼어. Supabase 설정과 네트워크를 확인해줘.', 'error');
      }
    });
  } catch (error) {
    console.error(error);
    setMessage(`연결에 실패했어: ${error.message || '알 수 없는 오류'}`, 'error');
    $('createRoom').disabled = false;
    $('joinRoom').disabled = false;
  }
}

function bindChannelEvents() {
  const ch = state.channel;
  ch.on('presence', { event: 'sync' }, refreshPresence);
  ch.on('presence', { event: 'join' }, refreshPresence);
  ch.on('presence', { event: 'leave' }, refreshPresence);
  ch.on('broadcast', { event: 'state' }, ({ payload }) => receivePlayerState(payload));
  ch.on('broadcast', { event: 'attack' }, ({ payload }) => receiveAttack(payload));
  ch.on('broadcast', { event: 'hit' }, ({ payload }) => receiveHit(payload));
  ch.on('broadcast', { event: 'start' }, ({ payload }) => {
    if (payload?.startAt) {
      state.sentStart = true;
      initStageEntities(payload.stageId || 'meadow');
      resetBrawlMatch(payload.startAt, payload.stageId || 'meadow');
    }
  });
  ch.on('broadcast', { event: 'rematch' }, ({ payload }) => {
    if (payload?.startAt) resetBrawlMatch(payload.startAt, payload.stageId);
  });
}

function createFighter(id, nickname, pokemonId, slot, isCpu) {
  const p = POKEMON[pokemonId] || POKEMON.volta;
  const sx = SPAWN_X[(slot - 1) % 4];
  const face = sx < W / 2 ? 1 : -1;
  return {
    id, nickname, pokemonId, slot, isCpu: !!isCpu,
    x: sx, y: GY, tx: sx, ty: GY, hp: p.hp, maxHp: p.hp, stocks: START_STOCKS,
    ex: 0, guardHp: 100, dirX: face, face, vy: 0, onGround: true,
    crouch: false, guard: false, act: '', actUntil: 0, pend: null,
    dashUntil: 0, dashDir: 0, invulnerableUntil: 0, respawnInvUntil: 0,
    combo: 0, comboUntil: 0, nextThink: 0, want: { move: 0 },
    lastAtk: 0, lastSpecial: 0, lastDash: 0, cpuMoving: false
  };
}

function launchOnlineMatch() {
  if (state.sentStart) return;
  state.sentStart = true;
  const stageId = pickStageId();
  const startAt = Date.now() + 3200;
  resetBrawlMatch(startAt, stageId);
  broadcast('start', { startAt, stageId });
}

function refreshPresence() {
  if (!state.channel || state.roomClosing) return;
  const presenceState = state.channel.presenceState();
  const records = Object.values(presenceState).flat().filter((r) => r && r.userId);
  const unique = [...new Map(records.map((r) => [r.userId, r])).values()]
    .sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0));
  state.presenceRecords = unique;

  const ownIndex = unique.findIndex((r) => r.userId === state.userId);
  if (unique.length > 4 && ownIndex > 3) {
    setMessage('이 방은 이미 4명이 꽉 찼어. 다른 방을 이용해줘.', 'error');
    leaveRoom(true);
    return;
  }
  if (ownIndex < 0 || !state.self) return;

  state.slot = ownIndex + 1;
  state.role = `P${state.slot}`;
  state.self.slot = state.slot;
  if (state.phase === 'lobby' || state.phase === 'waiting') {
    state.self.x = SPAWN_X[ownIndex];
    state.self.tx = state.self.x;
    state.self.face = state.self.x < W / 2 ? 1 : -1;
    state.self.dirX = state.self.face;
  }

  const nextOthers = [];
  unique.forEach((rec, idx) => {
    if (rec.userId === state.userId) return;
    const slot = idx + 1;
    const prev = state.others.find((o) => o.id === rec.userId);
    if (prev) {
      prev.slot = slot;
      prev.nickname = rec.nickname || prev.nickname;
      prev.pokemonId = rec.pokemonId || prev.pokemonId;
      nextOthers.push(prev);
    } else {
      nextOthers.push(createFighter(rec.userId, rec.nickname || `P${slot}`, rec.pokemonId || 'volta', slot, false));
    }
  });
  state.others = nextOthers;

  enterGameScreen();
  renderBrawlHud(true);

  if (state.phase === 'lobby' || state.phase === 'waiting') {
    state.phase = 'waiting';
    $('arenaOverlay').classList.remove('hidden');
    const roster = $('roomRoster');
    if (roster) {
      roster.innerHTML = allFighters().map((f) =>
        `<span class="roster-chip">P${f.slot} · ${f.nickname} (${(POKEMON[f.pokemonId] || POKEMON.volta).name})</span>`
      ).join('');
    }
    const count = allFighters().length;
    const eyebrow = document.querySelector('.overlay-card .eyebrow');
    if (eyebrow) eyebrow.textContent = `PLAYERS ${count} / 4`;
    $('overlayTitle').style.fontFamily = '';
    $('overlayTitle').style.color = '';
    $('overlayTitle').style.fontSize = '';

    if (count < 2) {
      $('overlayTitle').textContent = '참가자를 기다리는 중';
      $('overlayText').textContent = `방 코드 ${state.roomCode}를 친구들에게 공유해줘! (최대 4명)`;
      $('hostStartBtn')?.classList.add('hidden');
      $('connectionHint').textContent = '다른 트레이너 입장을 기다리는 중이야.';
    } else if (count >= 4 && state.role === 'P1' && !state.sentStart) {
      $('hostStartBtn')?.classList.add('hidden');
      launchOnlineMatch();
    } else {
      $('overlayTitle').textContent = `${count}명 입장 완료!`;
      $('overlayText').textContent = state.role === 'P1'
        ? '지금 시작하거나 4명이 다 모일 때까지 기다릴 수 있어.'
        : '방장(P1)이 시작하거나 4명이 모이면 대난투가 시작돼!';
      $('hostStartBtn')?.classList.toggle('hidden', state.role !== 'P1');
      $('connectionHint').textContent = `${count}명 연결됨 · ${state.role === 'P1' ? '시작 버튼을 누르거나 인원을 더 기다려봐!' : '방장의 시작을 기다리는 중!'}`;
    }
  }
  $('activeRoom').textContent = state.roomCode;
  broadcastState(true);
}

function enterGameScreen() {
  $('lobbyPanel').classList.add('hidden');
  $('gamePanel').classList.remove('hidden');
  $('activeRoom').textContent = state.roomCode;
  if (!state.raf) state.raf = requestAnimationFrame(gameLoop);
}

function beginCountdown(startAt) {
  if (!state.self || state.others.length < 1) return;
  state.startAt = startAt;
  state.roundEndAt = startAt + BRAWL_SECONDS * 1000;
  state.phase = 'countdown';
  state.lastCountShown = 0;
  $('resultPanel').classList.add('hidden');
  $('arenaOverlay').classList.remove('hidden');
  $('hostStartBtn')?.classList.add('hidden');
  if ($('roomRoster')) $('roomRoster').innerHTML = '';
  const st = STAGES[state.activeStage];
  $('connectionHint').textContent = `STAGE: ${st.en} (${st.desc})`;
  BGM.play('battle');
}

function resetBrawlMatch(startAt, stageId) {
  state.resultShown = false;
  if (stageId) initStageEntities(stageId);
  else initStageEntities(pickStageId());

  for (const f of allFighters()) {
    const p = POKEMON[f.pokemonId] || POKEMON.volta;
    const sx = SPAWN_X[(f.slot - 1) % 4];
    const face = sx < W / 2 ? 1 : -1;
    Object.assign(f, {
      hp: p.hp, maxHp: p.hp, stocks: START_STOCKS, ex: 0, guardHp: 100,
      x: sx, y: GY, tx: sx, ty: GY, dirX: face, face, vy: 0, onGround: true,
      crouch: false, guard: false, act: '', actUntil: 0, pend: null,
      dashUntil: 0, respawnInvUntil: 0, invulnerableUntil: 0, combo: 0, comboUntil: 0,
      want: { move: 0 }, nextThink: 0
    });
  }
  state.bullets = []; state.remoteBullets = []; state.afterimages = []; state.floatTexts = [];
  state.lastAttack = 0; state.lastSpecial = 0; state.lastDash = 0;
  renderBrawlHud(true);
  beginCountdown(startAt);
  broadcastState(true);
}

async function broadcast(event, payload) {
  if (state.cpu) {
    if (event === 'hit') {
      const target = state.others.find((o) => o.id === payload.targetId);
      if (target) cpuTakeHit(target, payload);
    }
    return;
  }
  if (!state.channel) return;
  try { await state.channel.send({ type: 'broadcast', event, payload: { ...payload, senderId: state.userId } }); }
  catch (error) { console.warn('Realtime send failed', error); }
}

function broadcastState(force = false) {
  const now = performance.now();
  if (!state.self || !state.channel || (!force && now - state.lastStateAt < 55)) return;
  state.lastStateAt = now;
  const s = state.self;
  broadcast('state', {
    userId: state.userId, nickname: s.nickname, pokemonId: s.pokemonId, slot: s.slot,
    x: s.x, y: s.y, hp: s.hp, maxHp: s.maxHp, stocks: s.stocks, ex: s.ex, guardHp: s.guardHp,
    dirX: s.face, crouch: s.crouch, guard: s.guard, act: s.act, moving: !!s.moving,
    respawnInv: Date.now() < (s.respawnInvUntil || 0)
  });
}

function receivePlayerState(p) {
  if (!p || p.userId === state.userId) return;
  let r = state.others.find((o) => o.id === p.userId);
  if (!r) {
    r = createFighter(p.userId, p.nickname || 'TRAINER', p.pokemonId || 'volta', p.slot || (state.others.length + 2), false);
    state.others.push(r);
    renderBrawlHud(true);
  }
  r.nickname = p.nickname || r.nickname;
  r.pokemonId = p.pokemonId || r.pokemonId;
  if (Number.isFinite(p.slot)) r.slot = p.slot;
  r.tx = Number.isFinite(p.x) ? p.x : r.tx;
  r.ty = Number.isFinite(p.y) ? p.y : r.ty;
  r.hp = Number.isFinite(p.hp) ? p.hp : r.hp;
  r.maxHp = Number.isFinite(p.maxHp) ? p.maxHp : r.maxHp;
  if (Number.isFinite(p.stocks)) r.stocks = p.stocks;
  if (Number.isFinite(p.ex)) r.ex = p.ex;
  if (Number.isFinite(p.guardHp)) r.guardHp = p.guardHp;
  r.dirX = p.dirX || r.dirX;
  r.crouch = !!p.crouch; r.guard = !!p.guard; r.act = p.act || ''; r.moving = !!p.moving;
  r.respawnInvUntil = p.respawnInv ? Date.now() + 200 : 0;
  updateScoreboard();
}

function receiveAttack(p) {
  if (!p || p.senderId === state.userId) return;
  state.remoteBullets.push({
    ownerId: p.senderId, x: p.x, y: p.y, vx: p.vx, vy: p.vy, radius: p.radius,
    color: p.color, life: p.life || 1100, special: !!p.special,
    ex: !!p.ex, type: p.type || 'ELECTRIC'
  });
}

function applyDamageToSelf(p) {
  const s = state.self, now = Date.now();
  if (!s || s.stocks <= 0 || now < s.invulnerableUntil || now < s.respawnInvUntil || state.resultShown) return;
  if (now < s.dashUntil) return;

  let dmg = Math.max(1, Number(p.damage) || 1);
  const canGuard = s.guard && (p.fromX - s.x) * s.face >= 0 && !(p.kind === 'air' && s.crouch);

  if (canGuard) {
    const guardCost = p.ex ? 45 : (p.kind === 'low' ? 28 : 20);
    s.guardHp = Math.max(0, s.guardHp - guardCost);
    if (s.guardHp <= 0) {
      s.guard = false; s.act = 'guardBreak'; s.actUntil = now + ACT_MS.guardBreak; s.pend = null;
      dmg = Math.max(1, Math.round(dmg * 0.7));
      s.x = clamp(s.x - s.face * 34, 40, W - 40);
      addBurst(s.x, s.y - 68, '#ff5e7e', 18);
      addFloatText(s.x, s.y - 120, 'GUARD BREAK!', '#ff4d6d', 22);
      showToast('GUARD BREAK!');
      state.hitstopUntil = performance.now() + 95; state.shake = 10; SFX.play('break');
    } else {
      dmg = Math.max(1, Math.round(dmg * 0.15));
      s.x = clamp(s.x - s.face * 12, 40, W - 40);
      s.ex = Math.min(100, s.ex + 6);
      addBurst(s.x + s.face * 32, s.y - 60, '#7deaff', 9);
      addFloatText(s.x, s.y - 105, `GUARD -${dmg}`, '#6ec3ff', 15);
      state.hitstopUntil = performance.now() + 35; SFX.play('guard');
    }
  } else {
    s.act = 'hit'; s.actUntil = now + ACT_MS.hit; s.pend = null;
    const pushDir = Math.sign(s.x - p.fromX) || -s.face;
    s.x = clamp(s.x + pushDir * (p.ex ? 44 : 26), 40, W - 40);
    s.ex = Math.min(100, s.ex + 12);
    addBurst(s.x, s.y - 62, p.ex ? '#ffd84d' : '#ff739f', p.ex ? 20 : 14);
    addFloatText(s.x, s.y - 110, `-${dmg}`, '#ff5e7e', p.ex ? 24 : 18);
    showToast(`${p.moveName || 'HIT'} -${dmg} HP`);
    state.hitstopUntil = performance.now() + (p.ex ? 80 : 48); state.shake = p.ex ? 11 : 6;
    SFX.play(p.ex ? 'heavy' : 'hit');
  }

  s.hp = Math.max(0, s.hp - dmg);
  s.invulnerableUntil = now + 150;
  handleStockLoss(s);
  updateScoreboard();
  broadcastState(true);
}

function receiveHit(p) {
  if (!p || p.senderId === state.userId || p.targetId !== state.userId) return;
  applyDamageToSelf(p);
}

function handleStockLoss(f) {
  if (f.hp > 0 || f.stocks <= 0) return;
  f.stocks -= 1;
  SFX.play('ko');
  addBurst(f.x, f.y - 60, '#ffd84d', 24);
  if (f.stocks > 0) {
    f.hp = f.maxHp;
    f.guardHp = 100;
    f.x = SPAWN_X[(f.slot - 1) % 4];
    f.y = 110;
    f.vy = 0;
    f.onGround = false;
    f.act = ''; f.actUntil = 0;
    f.respawnInvUntil = Date.now() + 2000;
    addFloatText(f.x, 90, `P${f.slot} RESPAWN!`, '#ffd84d', 18);
  } else {
    addFloatText(f.x, f.y - 110, `P${f.slot} OUT!`, '#ff4d6d', 22);
    showToast(`${f.nickname} OUT!`);
  }
}

function renderBrawlHud(force = false) {
  const fighters = allFighters();
  const sig = fighters.map((f) => `${f.id}:${f.slot}:${f.pokemonId}:${f.nickname}`).join('|');
  if (force || sig !== state.hudSig) {
    state.hudSig = sig;
    $('brawlHud').innerHTML = fighters.map((f) => {
      const p = POKEMON[f.pokemonId] || POKEMON.volta;
      const isMe = f.id === state.userId;
      return `
        <div class="brawl-card p-${f.slot}" data-hud="${f.id}">
          <div class="brawl-avatar"><img src="${artUrl(f.pokemonId)}" alt="${p.name}"></div>
          <div class="brawl-info">
            <div class="brawl-top">
              <span class="brawl-name">${f.nickname}${isMe ? ' (나)' : ''}</span>
              <span class="brawl-tag">P${f.slot}</span>
            </div>
            <div class="brawl-sub">
              <span>${p.en}</span>
              <span class="stock-pips">${Array.from({ length: START_STOCKS }, () => '<i class="alive"></i>').join('')}</span>
            </div>
            <div class="health-track"><span class="health-trail"></span><span class="health-fill"></span></div>
            <div class="sub-bars">
              <div class="ex-wrap"><span class="bar-tag">EX</span><div class="ex-track"><span class="ex-fill"></span></div></div>
              <div class="guard-wrap"><span class="bar-tag">GRD</span><div class="guard-track"><span class="guard-fill"></span></div></div>
            </div>
          </div>
        </div>`;
    }).join('');
  }
}

function updateScoreboard() {
  renderBrawlHud(false);
  for (const f of allFighters()) {
    const card = document.querySelector(`[data-hud="${f.id}"]`);
    if (!card) continue;
    card.classList.toggle('is-ko', (f.stocks ?? 0) <= 0);
    const pct = `${Math.max(0, (f.hp / (f.maxHp || 100)) * 100)}%`;
    card.querySelector('.health-fill').style.width = pct;
    card.querySelector('.health-trail').style.width = pct;
    const exEl = card.querySelector('.ex-fill');
    exEl.style.width = `${Math.min(100, f.ex || 0)}%`;
    exEl.classList.toggle('ready', (f.ex || 0) >= 100);
    const grdEl = card.querySelector('.guard-fill');
    grdEl.style.width = `${Math.max(0, f.guardHp ?? 100)}%`;
    grdEl.classList.toggle('low', (f.guardHp ?? 100) < 35);
    card.querySelectorAll('.stock-pips i').forEach((pip, idx) => pip.classList.toggle('alive', idx < (f.stocks ?? 0)));
  }
  if (state.self) $('specialButton')?.classList.toggle('ex-ready', (state.self.ex || 0) >= 100);

  if (state.phase === 'countdown') $('timer').textContent = String(Math.max(0, Math.ceil((state.startAt - Date.now()) / 1000)));
  else if (state.phase === 'playing' || state.phase === 'finished') $('timer').textContent = String(Math.max(0, Math.ceil((state.roundEndAt - Date.now()) / 1000)));
  else $('timer').textContent = String(BRAWL_SECONDS);
}

// Keyboard & Touch Input
window.addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  if (['w', 'a', 's', 'd', 'l', 'shift', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) e.preventDefault();
  if (!e.repeat) {
    const now = performance.now();
    if (key === 'a' || key === 'arrowleft') {
      if (now - state.tapTimes.left < 240) triggerDash(-1);
      state.tapTimes.left = now;
    } else if (key === 'd' || key === 'arrowright') {
      if (now - state.tapTimes.right < 240) triggerDash(1);
      state.tapTimes.right = now;
    } else if (key === 'shift') {
      const i = getInput();
      triggerDash(i.left ? -1 : i.right ? 1 : (state.self?.face || 1));
    }
    if (key === 'j') attack(false);
    if (key === 'k') attack(true);
  }
  state.keys[key] = true;
});
window.addEventListener('keyup', (e) => { state.keys[e.key.toLowerCase()] = false; });
window.addEventListener('blur', () => { state.keys = {}; state.guardBtn = false; state.move = { x: 0, y: 0 }; resetStick(); });
$('attackButton').addEventListener('pointerdown', (e) => { e.preventDefault(); attack(false); });
$('specialButton').addEventListener('pointerdown', (e) => { e.preventDefault(); attack(true); });
$('mobileDashBtn')?.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  const i = getInput();
  triggerDash(i.left ? -1 : i.right ? 1 : (state.self?.face || 1));
});
const gb = $('dashButton');
gb.addEventListener('pointerdown', (e) => { e.preventDefault(); state.guardBtn = true; });
['pointerup', 'pointerleave', 'pointercancel'].forEach((n) => gb.addEventListener(n, () => { state.guardBtn = false; }));

let stickPointer = null;
$('stickArea').addEventListener('pointerdown', (e) => {
  e.preventDefault(); stickPointer = e.pointerId;
  $('stickArea').setPointerCapture(e.pointerId); updateStick(e);
});
$('stickArea').addEventListener('pointermove', (e) => { if (e.pointerId === stickPointer) updateStick(e); });
$('stickArea').addEventListener('pointerup', (e) => { if (e.pointerId === stickPointer) { stickPointer = null; state.move = { x: 0, y: 0 }; resetStick(); } });
$('stickArea').addEventListener('pointercancel', () => { stickPointer = null; state.move = { x: 0, y: 0 }; resetStick(); });
function updateStick(e) {
  const rect = $('stickArea').querySelector('.stick-base').getBoundingClientRect();
  const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
  let dx = e.clientX - cx, dy = e.clientY - cy;
  const max = rect.width * .34, length = Math.hypot(dx, dy);
  if (length > max) { dx = dx / length * max; dy = dy / length * max; }
  state.move = { x: dx / max, y: dy / max };
  $('stickKnob').style.transform = `translate(${dx}px, ${dy}px)`;
}
function resetStick() { $('stickKnob').style.transform = 'translate(0,0)'; }

function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
function getInput() {
  const k = state.keys, m = state.move;
  return {
    left: k.a || k.arrowleft || m.x < -.35 ? 1 : 0,
    right: k.d || k.arrowright || m.x > .35 ? 1 : 0,
    up: k.w || k.arrowup || k[' '] || m.y < -.6,
    down: k.s || k.arrowdown || m.y > .6,
    guard: !!(k.l || state.guardBtn)
  };
}

function triggerDash(dir) {
  if (state.phase !== 'playing' || !state.self || state.self.stocks <= 0) return;
  const s = state.self, now = Date.now();
  if (now < s.actUntil || s.guard || now - state.lastDash < 680) return;
  state.lastDash = now;
  s.dashUntil = now + 180; s.dashDir = dir; s.face = dir;
  SFX.play('dash');
  addBurst(s.x, s.y - 30, '#ffffff', 6);
}

function attack(special) {
  if (state.phase !== 'playing' || !state.self || state.self.stocks <= 0) return;
  const s = state.self, p = currentPokemon(), now = Date.now();
  if (s.guard || s.act === 'hit' || s.act === 'guardBreak') return;

  const canCancel = special && (s.act === 'mid' || s.act === 'low' || s.act === 'air');
  if (now < s.actUntil && !canCancel) return;

  if (special) {
    const isEx = (s.ex || 0) >= 100;
    if (!isEx && now - state.lastSpecial < 3000) return;
    state.lastSpecial = now;
    if (isEx) s.ex = 0;
    s.act = 'special'; s.actUntil = now + ACT_MS.special; s.pend = null;
    const spd = p.proj * (isEx ? 1.25 : 1), dmg = Math.round(p.damage * (isEx ? 2.7 : 1.7)), rad = isEx ? 26 : 16;
    const b = {
      ownerId: s.id, x: s.x + s.face * 48, y: s.y - (s.crouch ? 32 : 70),
      vx: s.face * spd, vy: 0, radius: rad, damage: dmg,
      color: p.color, life: 1500, special: true, ex: isEx,
      type: p.type, moveName: isEx ? p.exName : p.special
    };
    state.bullets.push(b);
    broadcast('attack', { x: b.x, y: b.y, vx: b.vx, vy: 0, radius: rad, color: b.color, life: b.life, special: true, ex: isEx, type: p.type });
    addBurst(b.x, b.y, isEx ? '#ffd84d' : b.color, isEx ? 16 : 10);
    showToast(isEx ? `EX! ${p.exName}` : (canCancel ? `CANCEL! ${p.special}` : p.special));
    SFX.play(isEx ? 'ex' : 'special');
    if (isEx) state.shake = 7;
  } else {
    if (now - state.lastAttack < p.cd) return;
    state.lastAttack = now;
    let kind = 'mid';
    if (!s.onGround) kind = 'air';
    else if (s.crouch) kind = 'low';
    s.act = kind; s.actUntil = now + (ACT_MS[kind] || 280);
    s.pend = { at: now + 95, kind };
  }
}

function meleeHit(kind) {
  const s = state.self, p = currentPokemon();
  if (!s || s.stocks <= 0 || state.phase !== 'playing') return;

  for (const cr of state.crates) {
    if (cr.hp > 0 && Math.abs(cr.x - (s.x + s.face * 45)) < 55 && Math.abs(GY - s.y) < 80) {
      cr.hp -= p.damage; addBurst(cr.x, GY - 32, '#7deaff', 10); SFX.play('guard');
      if (cr.hp <= 0) { cr.respawnAt = Date.now() + 11000; addFloatText(cr.x, GY - 76, 'CRATE BREAK!', '#7deaff', 15); }
    }
  }

  let hitAny = false;
  for (const target of state.others) {
    if ((target.stocks ?? 0) <= 0 || Date.now() < (target.respawnInvUntil || 0)) continue;
    const dx = (target.x - s.x) * s.face;
    if (dx < -14 || dx > 118 || Math.abs(target.y - s.y) > 85) continue;
    if (kind === 'low' && target.y < GY - 8) continue;
    if (kind === 'mid' && target.crouch) continue;

    hitAny = true;
    const mult = kind === 'low' ? 0.9 : (kind === 'air' ? 1.15 : 1);
    const dmg = Math.round(p.damage * mult);
    const label = kind === 'low' ? 'LOW KICK' : (kind === 'air' ? 'AIR KICK' : 'PUNCH');
    broadcast('hit', { targetId: target.id, damage: dmg, moveName: label, fromX: s.x, kind });
    addBurst(target.x, target.y - (kind === 'low' ? 22 : 64), '#ffffff', 9);
  }

  if (hitAny) {
    s.ex = Math.min(100, (s.ex || 0) + 18);
    s.combo = Date.now() < (s.comboUntil || 0) ? s.combo + 1 : 1;
    s.comboUntil = Date.now() + 1300;
    if (s.combo >= 2) addFloatText(s.x, s.y - 145, `${s.combo} HITS!`, '#ffd84d', 19);
  }
}

// ===== 스테이지 기믹 & 발판 물리 =====
function getStagePlatforms(now) {
  const st = STAGES[state.activeStage];
  const list = [...(st.platforms || [])];
  if (st.movingPlatform) {
    const cx = 480 + Math.sin(now / 1400) * 185;
    list.push({ x: cx - st.movingPlatform.w / 2, y: st.movingPlatform.y, w: st.movingPlatform.w, moving: true });
  }
  return list;
}
function getGeyserPhase(now) {
  if (state.activeStage !== 'volcano') return 'idle';
  const cycle = ((now - (state.startAt || 0)) % 8000 + 8000) % 8000;
  if (cycle > 6500) return 'erupt';
  if (cycle > 4700) return 'warn';
  return 'idle';
}
function applyStagePhysics(fighter, prevY, dropDown, dt, now, isSelf) {
  const st = STAGES[state.activeStage], plats = getStagePlatforms(now);
  let landed = false;
  if (!dropDown && fighter.vy >= 0) {
    for (const pl of plats) {
      if (fighter.x >= pl.x - 14 && fighter.x <= pl.x + pl.w + 14 && prevY <= pl.y + 8 && fighter.y >= pl.y) {
        fighter.y = pl.y; fighter.vy = 0; fighter.onGround = true; landed = true;
        if (pl.moving) fighter.x = clamp(fighter.x + Math.cos(now / 1400) * (185 / 1400) * dt, 40, W - 40);
        break;
      }
    }
  }
  if (!landed && fighter.y >= GY) { fighter.y = GY; fighter.vy = 0; fighter.onGround = true; landed = true; }
  if (!landed && fighter.onGround) {
    const onPlat = plats.some((pl) => fighter.x >= pl.x - 14 && fighter.x <= pl.x + pl.w + 14 && Math.abs(fighter.y - pl.y) < 4);
    if (!onPlat && fighter.y < GY) fighter.onGround = false;
  }
  if (st.pads && fighter.y >= GY - 10 && fighter.vy >= 0) {
    for (const pad of st.pads) {
      if (Math.abs(fighter.x - pad.x) < pad.w / 2) {
        fighter.vy = -17.5; fighter.onGround = false;
        if (isSelf && now - state.lastPadAt > 400) { state.lastPadAt = now; SFX.play('pad'); addBurst(pad.x, GY - 10, '#7deaff', 10); }
      }
    }
  }
  if (st.exPad && fighter.y >= GY - 8 && Math.abs(fighter.x - st.exPad.x) < st.exPad.w / 2) {
    fighter.ex = Math.min(100, (fighter.ex || 0) + (dt / 1000) * 9);
  }
  if (isSelf && st.geyser && getGeyserPhase(now) === 'erupt' && Math.abs(fighter.x - st.geyser.x) < st.geyser.w / 2 && fighter.y > GY - 150) {
    if (Date.now() - state.lastGeyserHit > 1100) {
      state.lastGeyserHit = Date.now();
      fighter.vy = -16.5; fighter.onGround = false;
      fighter.hp = Math.max(1, fighter.hp - 4);
      addBurst(fighter.x, GY - 20, '#ff6b35', 14);
      addFloatText(fighter.x, fighter.y - 105, 'MAGMA -4', '#ff7b47', 16);
      SFX.play('hit'); state.shake = 6;
    }
  }
}

function stepSelf(dt, now) {
  const s = state.self;
  if (!s || s.stocks <= 0) return;
  const p = currentPokemon(), k = dt / 16.67, tNow = Date.now(), i = getInput();
  if (tNow >= s.actUntil) s.act = '';
  const busy = tNow < s.actUntil, dashing = tNow < s.dashUntil;

  s.guard = !!i.guard && s.onGround && !busy && !dashing && s.guardHp > 0;
  if (!s.guard && s.act !== 'guardBreak') s.guardHp = Math.min(100, s.guardHp + 0.14 * k);
  s.crouch = s.onGround && !!i.down && !busy && !dashing;

  if (s.crouch && s.y < GY - 5) { s.onGround = false; s.crouch = false; s.y += 10; }

  const moveDir = i.right - i.left;
  if (dashing) {
    s.x = clamp(s.x + s.dashDir * p.speed * 2.35 * k, 40, W - 40);
    if (Math.random() < 0.65) state.afterimages.push({ x: s.x, y: s.y, key: s.pokemonId, face: s.face, life: 160, maxLife: 160 });
  } else if (!busy && !s.guard && !s.crouch) {
    s.x = clamp(s.x + moveDir * p.speed * k, 40, W - 40);
    if (moveDir !== 0) s.face = moveDir;
    if (s.onGround && i.up) { s.vy = -14.2; s.onGround = false; SFX.play('jump'); }
  } else if (busy && !s.onGround) {
    s.x = clamp(s.x + moveDir * p.speed * 0.7 * k, 40, W - 40);
  } else if (moveDir !== 0 && !busy) {
    s.face = moveDir; // 가드/앉기 중에도 시선 전환 가능
  }

  s.moving = !busy && !dashing && !s.guard && !s.crouch && moveDir !== 0;
  const prevY = s.y;
  if (!s.onGround) { s.vy += .75 * k; s.y += s.vy * k; }
  applyStagePhysics(s, prevY, !!i.down, dt, now, true);
  if (s.pend && tNow >= s.pend.at) { meleeHit(s.pend.kind); s.pend = null; }

  // 온라인 상대 보간
  for (const r of state.others) {
    if (r.isCpu) continue;
    r.x += (r.tx - r.x) * .35; r.y += (r.ty - r.y) * .35; r.face = r.dirX > 0 ? 1 : -1;
  }
}

function gameLoop(now) {
  state.raf = requestAnimationFrame(gameLoop);
  const dt = Math.min(32, now - (state.lastFrameAt || now));
  state.lastFrameAt = now;
  if (now >= state.hitstopUntil) updateGame(dt, now);
  else updateParticles(dt * 0.35);
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 0.045);
  drawArena(now);
}

function updateGame(dt, now) {
  for (const cr of state.crates) {
    if (cr.hp <= 0 && cr.respawnAt && Date.now() >= cr.respawnAt) {
      cr.hp = cr.maxHp; cr.respawnAt = 0; addBurst(cr.x, GY - 32, '#7deaff', 10);
    }
  }

  if (state.phase === 'countdown') {
    const left = state.startAt - Date.now();
    if (left <= 0) {
      state.phase = 'playing';
      $('arenaOverlay').classList.add('hidden');
      showToast('BRAWL START!');
      SFX.play('start');
    } else {
      const count = Math.ceil(left / 1000);
      if (count !== state.lastCountShown && count > 0) { state.lastCountShown = count; SFX.play('count'); }
      const st = STAGES[state.activeStage];
      const eyebrow = document.querySelector('.overlay-card .eyebrow');
      if (eyebrow) eyebrow.textContent = `${allFighters().length}P BRAWL · ${st.en}`;
      $('overlayTitle').textContent = count > 0 ? String(count) : 'BRAWL!';
      $('overlayText').textContent = st.desc;
      $('overlayTitle').style.fontFamily = 'var(--display)';
      $('overlayTitle').style.color = '#e8576b';
      $('overlayTitle').style.fontSize = 'clamp(34px, 7vw, 54px)';
    }
  }

  if (state.phase === 'playing' && state.self && state.others.length > 0) {
    if (state.cpu) {
      for (const c of state.others) updateCpu(c, dt, now);
    }
    stepSelf(dt, now);
    updateBullets(dt);
    updateRemoteBullets(dt);
    updateParticles(dt);
    broadcastState();

    const alive = aliveFighters();
    if (alive.length <= 1 || Date.now() >= state.roundEndAt) {
      finishBrawl();
    }
  } else {
    updateRemoteBullets(dt);
    updateParticles(dt);
  }
  updateScoreboard();
  if (now - state.lastToast > 1600) $('gameToast').classList.remove('show');
}

function finishBrawl() {
  if (state.resultShown) return;
  state.resultShown = true;
  state.phase = 'finished';
  SFX.play('ko');

  const ranked = [...allFighters()].sort((a, b) => {
    if ((b.stocks ?? 0) !== (a.stocks ?? 0)) return (b.stocks ?? 0) - (a.stocks ?? 0);
    return (b.hp / (b.maxHp || 100)) - (a.hp / (a.maxHp || 100));
  });
  const winner = ranked[0];
  const isMe = winner?.id === state.userId;
  const myRank = ranked.findIndex((f) => f.id === state.userId) + 1;
  $('resultTitle').textContent = isMe ? '1ST · VICTORY!' : `RANK #${myRank}`;
  $('resultTitle').style.color = isMe ? '#2f9e57' : '#e8576b';
  $('resultText').textContent = `우승: P${winner.slot} ${winner.nickname} (${(POKEMON[winner.pokemonId] || POKEMON.volta).name}) · 남은 스톡 ${winner.stocks}개`;
  $('resultPanel').classList.remove('hidden');
  $('arenaOverlay').classList.add('hidden');
}

function updateBullets(dt) {
  const k = dt / 16.67, s = state.self;
  state.bullets = state.bullets.filter((b) => {
    b.x += b.vx * k; b.life -= dt;
    if (b.x < -30 || b.x > W + 30 || b.life <= 0) return false;
    for (const cr of state.crates) {
      if (cr.hp > 0 && Math.abs(b.x - cr.x) < cr.w / 2 + b.radius && b.y > GY - cr.h - b.radius) {
        cr.hp -= b.damage; addBurst(b.x, b.y, '#7deaff', 10); SFX.play('guard');
        if (cr.hp <= 0) { cr.respawnAt = Date.now() + 11000; addFloatText(cr.x, GY - 76, 'CRATE BREAK!', '#7deaff', 15); }
        return false;
      }
    }
    for (const target of state.others) {
      if ((target.stocks ?? 0) <= 0 || Date.now() < (target.respawnInvUntil || 0)) continue;
      if (Math.abs(b.x - target.x) < b.radius + 28 && b.y > target.y - (target.crouch ? 64 : 112) - b.radius && b.y < target.y + b.radius) {
        if (s && !b.ex) s.ex = Math.min(100, (s.ex || 0) + 15);
        broadcast('hit', { targetId: target.id, damage: b.damage, moveName: b.moveName, fromX: b.x - Math.sign(b.vx) * 12, ex: b.ex, kind: 'special' });
        addBurst(b.x, b.y, b.ex ? '#ffd84d' : b.color, b.ex ? 16 : 10);
        return false;
      }
    }
    return true;
  });
}

function updateRemoteBullets(dt) {
  const k = dt / 16.67;
  state.remoteBullets = state.remoteBullets.filter((b) => {
    b.x += b.vx * k; b.life -= dt;
    if (b.life <= 0 || b.x < -40 || b.x > W + 40) return false;
    for (const cr of state.crates) {
      if (cr.hp > 0 && Math.abs(b.x - cr.x) < cr.w / 2 + b.radius && b.y > GY - cr.h - b.radius) {
        cr.hp -= (b.damage || 10); addBurst(b.x, b.y, '#7deaff', 10);
        if (cr.hp <= 0) cr.respawnAt = Date.now() + 11000;
        return false;
      }
    }
    if (state.cpu) {
      for (const f of aliveFighters()) {
        if (f.id === b.ownerId || Date.now() < (f.respawnInvUntil || 0)) continue;
        if (Math.abs(b.x - f.x) < b.radius + 26 && b.y > f.y - (f.crouch ? 64 : 112) - b.radius && b.y < f.y + b.radius) {
          const hitPayload = { senderId: b.ownerId, targetId: f.id, damage: b.damage, moveName: b.moveName, fromX: b.x - Math.sign(b.vx) * 12, ex: b.ex, kind: 'special' };
          if (f.id === state.userId) applyDamageToSelf(hitPayload);
          else cpuTakeHit(f, hitPayload);
          addBurst(b.x, b.y, b.ex ? '#ffd84d' : b.color, b.ex ? 16 : 10);
          return false;
        }
      }
    }
    return true;
  });
}

function addBurst(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2, speed = .8 + Math.random() * 3.6;
    state.particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 240 + Math.random() * 340, maxLife: 580, color, size: 2 + Math.random() * 4 });
  }
}
function updateParticles(dt) {
  const k = dt / 16.67;
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const p of state.particles) { p.x += p.vx * k; p.y += p.vy * k; p.life -= dt; p.vx *= .96; p.vy *= .96; }
  state.afterimages = state.afterimages.filter((a) => { a.life -= dt; return a.life > 0; });
  state.floatTexts = state.floatTexts.filter((f) => { f.y += f.vy * k; f.life -= dt; return f.life > 0; });
}

const PIXEL_SCALE = 3;
const lowCv = document.createElement('canvas');
lowCv.width = W / PIXEL_SCALE; lowCv.height = H / PIXEL_SCALE;
const lowCtx = lowCv.getContext('2d');

function drawStage(c, now) {
  const id = state.activeStage, st = STAGES[id] || STAGES.meadow;
  if (id === 'volcano') {
    const sky = c.createLinearGradient(0, 0, 0, GY);
    sky.addColorStop(0, '#3a1426'); sky.addColorStop(1, '#c94b34');
    c.fillStyle = sky; c.fillRect(0, 0, W, H);
    c.fillStyle = '#ff9d52'; c.fillRect(760, 60, 84, 84);
    c.fillStyle = '#5b222a';
    c.beginPath(); c.moveTo(80, GY); c.lineTo(250, 210); c.lineTo(420, GY); c.fill();
    c.beginPath(); c.moveTo(520, GY); c.lineTo(720, 175); c.lineTo(920, GY); c.fill();
    c.fillStyle = '#ff6b35'; c.fillRect(235, 210, 30, 20); c.fillRect(705, 175, 30, 24);
    c.fillStyle = '#33252a'; c.fillRect(0, GY, W, H - GY);
    c.fillStyle = '#ff6b35'; c.fillRect(0, GY, W, 8);
    const gp = getGeyserPhase(now), gx = st.geyser.x, gw = st.geyser.w;
    c.fillStyle = gp === 'warn' && Math.floor(now / 120) % 2 === 0 ? '#ffe066' : '#ff4d2e';
    c.fillRect(gx - gw / 2, GY - 6, gw, 12);
    if (gp === 'erupt') {
      c.fillStyle = 'rgba(255,110,40,.85)'; c.fillRect(gx - gw / 2 + 6, GY - 170, gw - 12, 170);
      c.fillStyle = '#ffe066'; c.fillRect(gx - 10, GY - 160, 20, 160);
    }
  } else if (id === 'sky') {
    const sky = c.createLinearGradient(0, 0, 0, GY);
    sky.addColorStop(0, '#7294ff'); sky.addColorStop(1, '#ffe4c4');
    c.fillStyle = sky; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(255,255,255,.75)';
    for (let i = 0; i < 5; i++) c.fillRect(((now / 55 + i * 210) % (W + 240)) - 120, 70 + (i % 3) * 52, 140, 24);
    c.fillStyle = '#d9cbb3'; c.fillRect(0, GY, W, H - GY);
    c.fillStyle = '#b8a384'; c.fillRect(0, GY, W, 14);
    for (const pad of st.pads) {
      c.fillStyle = '#4ecdc4'; c.fillRect(pad.x - pad.w / 2, GY - 8, pad.w, 10);
      c.fillStyle = '#ffffff'; c.fillRect(pad.x - 10, GY - 22 - ((now / 120) % 10), 20, 6);
    }
  } else if (id === 'cyber') {
    const sky = c.createLinearGradient(0, 0, 0, GY);
    sky.addColorStop(0, '#0f1029'); sky.addColorStop(1, '#261c4e');
    c.fillStyle = sky; c.fillRect(0, 0, W, H);
    c.fillStyle = '#18183d';
    for (let i = 0; i < 8; i++) c.fillRect(i * 125 + 10, 170 + (i % 3) * 45, 95, GY - 170);
    c.fillStyle = '#2d245e'; c.fillRect(0, GY, W, H - GY);
    c.fillStyle = '#48e5ff'; c.fillRect(0, GY, W, 6);
    c.fillStyle = 'rgba(255,216,77,.28)'; c.fillRect(st.exPad.x - st.exPad.w / 2, GY - 8, st.exPad.w, 8);
    c.fillStyle = '#ffd84d'; c.fillRect(st.exPad.x - st.exPad.w / 2, GY - 4, st.exPad.w, 4);
    for (const cr of state.crates) {
      if (cr.hp <= 0) continue;
      c.fillStyle = '#276a8c'; c.fillRect(cr.x - cr.w / 2, GY - cr.h, cr.w, cr.h);
      c.strokeStyle = '#7deaff'; c.lineWidth = 3; c.strokeRect(cr.x - cr.w / 2, GY - cr.h, cr.w, cr.h);
    }
  } else {
    const sky = c.createLinearGradient(0, 0, 0, GY);
    sky.addColorStop(0, '#6ec3ff'); sky.addColorStop(1, '#e3f6ff');
    c.fillStyle = sky; c.fillRect(0, 0, W, H);
    c.fillStyle = '#fff3a8'; c.fillRect(800, 50, 72, 72); c.fillStyle = '#ffe36b'; c.fillRect(812, 62, 48, 48);
    c.fillStyle = '#ffffff';
    for (let i = 0; i < 4; i++) {
      const x = ((now / 70 + i * 250) % (W + 260)) - 130, y = 50 + (i % 2) * 56 + i * 12;
      c.fillRect(x, y, 132, 24); c.fillRect(x + 24, y - 20, 72, 24); c.fillRect(x + 56, y + 24, 60, 12);
    }
    c.fillStyle = '#9bdc7a';
    for (let x = 0; x < W; x += 24) c.fillRect(x, GY - 150 - Math.round(Math.sin(x / 120) * 5) * 8, 24, 200);
    c.fillStyle = '#6cc56a';
    for (let x = 0; x < W; x += 24) c.fillRect(x, GY - 80 - Math.round(Math.sin(x / 70 + 2) * 3) * 8, 24, 120);
    for (const tx of [70, 260, 690, 880]) {
      c.fillStyle = '#8a5a2b'; c.fillRect(tx, GY - 72, 16, 72);
      c.fillStyle = '#2f8f4a'; c.fillRect(tx - 32, GY - 128, 80, 48); c.fillRect(tx - 16, GY - 160, 48, 40);
      c.fillStyle = '#49b062'; c.fillRect(tx - 24, GY - 120, 24, 16);
    }
    c.fillStyle = '#7bd34f'; c.fillRect(0, GY, W, 24);
    c.fillStyle = '#5fb83e'; for (let x = 0; x < W; x += 24) c.fillRect(x + (x / 24 % 2) * 8, GY + 12, 8, 8);
    c.fillStyle = '#b97b44'; c.fillRect(0, GY + 24, W, H - GY - 24);
    c.fillStyle = '#a06635';
    for (let y = GY + 36; y < H; y += 24) for (let x = (y / 24 % 2) * 24; x < W; x += 48) c.fillRect(x, y, 24, 12);
    for (const fx of [150, 420, 560, 790]) { c.fillStyle = '#ff7a8a'; c.fillRect(fx, GY - 8, 8, 8); c.fillStyle = '#fff3a8'; c.fillRect(fx + 2, GY - 6, 4, 4); }
  }
  for (const pl of getStagePlatforms(now)) {
    c.fillStyle = id === 'volcano' ? '#4f3a3e' : (id === 'sky' ? '#f3e3c3' : '#9c6635');
    c.fillRect(pl.x, pl.y, pl.w, 16);
    c.fillStyle = id === 'volcano' ? '#ff7b47' : (id === 'sky' ? '#ffffff' : '#65c45e');
    c.fillRect(pl.x, pl.y, pl.w, 6);
  }
}

function drawBullet(c, b, now) {
  c.save(); c.translate(b.x, b.y);
  const r = b.radius;
  c.fillStyle = b.ex ? '#ffd84d' : '#ffffff';
  c.beginPath(); c.arc(0, 0, r + (b.ex ? 7 : 4), 0, 7); c.fill();
  c.fillStyle = b.color;
  if (b.type === 'STEEL') {
    c.rotate((now / 80) * Math.sign(b.vx || 1));
    c.fillRect(-r, -r, r * 2, r * 2);
    c.fillStyle = '#fff'; c.fillRect(-r * .4, -r * .4, r * .8, r * .8);
  } else if (b.type === 'GRASS') {
    c.rotate((now / 60) * Math.sign(b.vx || 1));
    c.beginPath(); c.ellipse(0, 0, r * 1.3, r * 0.55, 0, 0, 7); c.fill();
  } else if (b.type === 'ELECTRIC') {
    c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(-r, 0); c.lineTo(-4, -r * .7); c.lineTo(4, r * .7); c.lineTo(r, 0); c.stroke();
  } else {
    c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
  }
  c.restore();
}

function drawArena(now) {
  const P = PIXEL_SCALE, c = P > 1 ? lowCtx : ctx;
  const sx = state.shake > 0 ? (Math.random() - .5) * state.shake : 0;
  const sy = state.shake > 0 ? (Math.random() - .5) * state.shake : 0;
  c.setTransform(1 / P, 0, 0, 1 / P, sx / P, sy / P);
  c.imageSmoothingEnabled = false;
  drawStage(c, now);

  for (const a of state.afterimages) {
    drawFighter(c, a.x, a.y, { key: a.key, face: a.face, t: now, alpha: (a.life / a.maxLife) * 0.38 });
  }

  const t = Date.now(), plats = getStagePlatforms(now);
  for (const f of aliveFighters()) {
    const isSelf = f.id === state.userId;
    const invBlink = t < (f.respawnInvUntil || 0) && Math.floor(now / 80) % 2 === 0;
    const on = isSelf || f.isCpu ? t < (f.actUntil || 0) : !!f.act;
    if (!isSelf && !f.isCpu && f.act !== f._act) { f._act = f.act; f.actAt = now; }
    const prog = isSelf || f.isCpu
      ? (on ? Math.min(.999, 1 - (f.actUntil - t) / (ACT_MS[f.act] || 300)) : 0)
      : Math.min(.999, (now - (f.actAt || 0)) / (ACT_MS[f.act] || 300));
    const air = isSelf || f.isCpu ? !f.onGround : (f.y < GY - 6 && !plats.some((pl) => Math.abs(f.y - pl.y) < 4));
    const vy = isSelf || f.isCpu ? f.vy : f.y - (f._py ?? f.y);
    const moving = isSelf ? f.moving : (f.isCpu ? f.cpuMoving : Math.abs(f.tx - f.x) > 1.5 || !!f.moving);
    f._py = f.y;

    drawFighter(c, f.x, f.y, {
      key: f.pokemonId, face: f.face, crouch: f.crouch, guard: f.guard, guardHp: f.guardHp ?? 100,
      act: on ? f.act : '', t: now, air, vy, moving, prog,
      alpha: invBlink ? 0.35 : 1,
      ringColor: SLOT_COLORS[(f.slot - 1) % 4] + '55'
    });
  }

  for (const b of [...state.bullets, ...state.remoteBullets]) drawBullet(c, b, now);
  for (const p of state.particles) { c.globalAlpha = Math.max(0, p.life / p.maxLife); c.fillStyle = p.color; c.fillRect(p.x, p.y, p.size + 2, p.size + 2); }
  c.globalAlpha = 1;
  if (P > 1) { ctx.imageSmoothingEnabled = false; ctx.drawImage(lowCv, 0, 0, W, H); }

  // 캐릭터 머리 위 P1~P4 네임태그 & 미니 HP 바 (고해상도)
  for (const f of aliveFighters()) {
    const col = SLOT_COLORS[(f.slot - 1) % 4];
    const isMe = f.id === state.userId;
    const tagY = f.y - (f.crouch ? 94 : 138);
    ctx.save();
    ctx.font = '800 12px Galmuri11, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3; ctx.strokeStyle = '#1d140c';
    const label = isMe ? `▼ P${f.slot} YOU` : `P${f.slot}`;
    ctx.strokeText(label, f.x, tagY);
    ctx.fillStyle = isMe ? '#ffd84d' : col;
    ctx.fillText(label, f.x, tagY);
    // 미니 HP 바
    ctx.fillStyle = '#1d140c'; ctx.fillRect(f.x - 22, tagY + 4, 44, 5);
    ctx.fillStyle = col; ctx.fillRect(f.x - 21, tagY + 5, Math.max(0, 42 * (f.hp / (f.maxHp || 100))), 3);
    ctx.restore();
  }

  if (state.activeStage === 'volcano' && getGeyserPhase(now) === 'warn') {
    ctx.save(); ctx.font = '900 16px Galmuri11, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe066'; ctx.strokeStyle = '#3b1414'; ctx.lineWidth = 4;
    ctx.strokeText('▲ MAGMA WARNING ▲', 480, GY - 28); ctx.fillText('▲ MAGMA WARNING ▲', 480, GY - 28);
    ctx.restore();
  }
  if (state.self && state.self.combo >= 2 && t < state.self.comboUntil) {
    ctx.save(); ctx.font = '900 26px Orbitron, Galmuri11, sans-serif'; ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd84d'; ctx.strokeStyle = '#1d140c'; ctx.lineWidth = 5;
    const msg = `${state.self.combo} HITS!`; ctx.strokeText(msg, 28, 52); ctx.fillText(msg, 28, 52);
    ctx.restore();
  }
  for (const f of state.floatTexts) {
    ctx.save(); ctx.globalAlpha = Math.min(1, f.life / 240);
    ctx.font = `900 ${f.size}px Galmuri11, Orbitron, sans-serif`; ctx.textAlign = 'center';
    ctx.lineWidth = 4; ctx.strokeStyle = '#1d140c'; ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }
}

function finishMatch() { /* kept for compatibility; finishBrawl handles match end */ }

async function leaveRoom(silent = false) {
  if (state.roomClosing) return;
  state.roomClosing = true;
  state.phase = 'lobby';
  if (state.raf) cancelAnimationFrame(state.raf);
  state.raf = 0;
  try {
    if (state.channel) { await state.channel.untrack(); await state.supabase.removeChannel(state.channel); }
  } catch (error) { console.warn('Leave room error', error); }
  state.channel = null; state.others = []; state.self = null; state.connected = false; state.cpu = false;
  state.bullets = []; state.remoteBullets = []; state.particles = []; state.afterimages = []; state.floatTexts = [];
  state.role = null; state.sentStart = false; state.resultShown = false; state.roomClosing = false;
  state.roomCode = ''; state.hudSig = '';
  $('gamePanel').classList.add('hidden');
  $('lobbyPanel').classList.remove('hidden');
  $('arenaOverlay').classList.remove('hidden');
  $('resultPanel').classList.add('hidden');
  $('hostStartBtn')?.classList.add('hidden');
  $('overlayTitle').textContent = '참가자를 기다리는 중';
  $('overlayText').textContent = '친구가 같은 방 코드로 입장하면 대난투를 시작할 수 있어.';
  $('createRoom').disabled = false; $('joinRoom').disabled = false;
  setConnection('OFFLINE LOBBY', false);
  BGM.play('lobby');
  if (!silent) setMessage('대전에서 나왔어. 새 방을 만들거나 다른 방에 입장해줘.', 'good');
}

if (!(window.GAME_CONFIG?.SUPABASE_URL && window.GAME_CONFIG?.SUPABASE_KEY)) {
  setConnection('SETUP REQUIRED', false);
}

// ===== CPU 2~4인 대난투 모드 =====
const CPU_LEVELS = {
  easy:   { label: 'EASY',   react: 480, atk: .38, guard: .25, dodge: .22, spd: .78, dmg: .82, proj: .85, sp: .18 },
  normal: { label: 'NORMAL', react: 290, atk: .6,  guard: .45, dodge: .48, spd: .92, dmg: .95, proj: .95, sp: .34 },
  hard:   { label: 'HARD',   react: 160, atk: .85, guard: .68, dodge: .76, spd: 1.04, dmg: 1.1, proj: 1.1, sp: .5 }
};

function startCpuMatch(level) {
  if (state.phase !== 'lobby') return;
  const L = CPU_LEVELS[level] || CPU_LEVELS.normal;
  state.cpu = true; state.level = level; state.roomCode = 'BRAWL'; state.role = 'P1'; state.slot = 1; state.sentStart = true;
  state.resultShown = false;
  state.nickname = ($('nickname').value.trim() || 'PLAYER').slice(0, 12);
  initStageEntities(pickStageId());
  state.self = createFighter(state.userId, state.nickname, state.selectedPokemon, 1, false);

  const pool = Object.keys(POKEMON).filter((k) => k !== state.selectedPokemon);
  state.others = [];
  const total = clamp(state.cpuCount || 4, 2, 4);
  for (let slot = 2; slot <= total; slot++) {
    const key = pool[(slot - 2 + Math.floor(Math.random() * pool.length)) % pool.length];
    state.others.push(createFighter(`cpu-${slot}`, `CPU ${slot - 1}`, key, slot, true));
  }

  state.bullets = []; state.remoteBullets = []; state.particles = []; state.afterimages = []; state.floatTexts = [];
  setConnection(`CPU ${total}P (${L.label})`, true);
  enterGameScreen();
  renderBrawlHud(true);
  updateScoreboard();
  beginCountdown(Date.now() + 2800);
}
document.querySelectorAll('.cpu-btn').forEach((b) => b.addEventListener('click', () => startCpuMatch(b.dataset.level)));

function cpuTakeHit(c, p) {
  const now = Date.now();
  if (!c || c.stocks <= 0 || now < c.invulnerableUntil || now < c.respawnInvUntil || now < c.dashUntil || state.resultShown) return;
  let dmg = Math.max(1, Number(p.damage) || 1);
  const canGuard = c.guard && (p.fromX - c.x) * c.face >= 0 && !(p.kind === 'air' && c.crouch);

  if (canGuard) {
    c.guardHp = Math.max(0, c.guardHp - (p.ex ? 45 : 22));
    if (c.guardHp <= 0) {
      c.guard = false; c.act = 'guardBreak'; c.actUntil = now + ACT_MS.guardBreak; c.pend = null;
      dmg = Math.max(1, Math.round(dmg * 0.7));
      c.x = clamp(c.x - c.face * 34, 40, W - 40);
      addBurst(c.x, c.y - 68, '#ff5e7e', 18);
      addFloatText(c.x, c.y - 120, 'GUARD BREAK!', '#ff4d6d', 22);
      state.hitstopUntil = performance.now() + 95; state.shake = 10; SFX.play('break');
    } else {
      dmg = Math.max(1, Math.round(dmg * .15));
      c.x = clamp(c.x - c.face * 10, 40, W - 40);
      c.ex = Math.min(100, (c.ex || 0) + 6);
      addBurst(c.x + c.face * 36, c.y - 60, '#7deaff', 8);
      addFloatText(c.x, c.y - 105, `GUARD -${dmg}`, '#6ec3ff', 15);
      state.hitstopUntil = performance.now() + 35; SFX.play('guard');
    }
  } else {
    c.act = 'hit'; c.actUntil = now + ACT_MS.hit; c.pend = null;
    const pushDir = Math.sign(c.x - p.fromX) || -c.face;
    c.x = clamp(c.x + pushDir * (p.ex ? 42 : 26), 40, W - 40);
    c.ex = Math.min(100, (c.ex || 0) + 12);
    addBurst(c.x, c.y - 60, p.ex ? '#ffd84d' : '#ff739f', p.ex ? 20 : 14);
    addFloatText(c.x, c.y - 110, `-${dmg}`, '#ff5e7e', p.ex ? 24 : 18);
    state.hitstopUntil = performance.now() + (p.ex ? 80 : 48); state.shake = p.ex ? 11 : 6;
    SFX.play(p.ex ? 'heavy' : 'hit');
  }
  c.hp = Math.max(0, c.hp - dmg);
  c.invulnerableUntil = now + 150;
  handleStockLoss(c);
  updateScoreboard();
}

function cpuMelee(c, kind) {
  const p = POKEMON[c.pokemonId], L = CPU_LEVELS[state.level];
  for (const target of aliveFighters()) {
    if (target.id === c.id || Date.now() < (target.respawnInvUntil || 0)) continue;
    const dx = (target.x - c.x) * c.face;
    if (dx < -14 || dx > 116 || Math.abs(target.y - c.y) > 85) continue;
    if (kind === 'low' && target.y < GY - 8) continue;
    if (kind === 'mid' && target.crouch) continue;
    c.ex = Math.min(100, (c.ex || 0) + 18);
    const mult = kind === 'low' ? 0.9 : (kind === 'air' ? 1.15 : 1);
    const dmg = Math.max(1, Math.round(p.damage * L.dmg * mult));
    const hitPayload = { senderId: c.id, targetId: target.id, damage: dmg, moveName: kind === 'low' ? 'LOW KICK' : (kind === 'air' ? 'AIR KICK' : 'PUNCH'), fromX: c.x, kind };
    if (target.id === state.userId) applyDamageToSelf(hitPayload);
    else cpuTakeHit(target, hitPayload);
  }
}

function cpuThink(c, L, p, now) {
  c.nextThink = now + L.react * (.7 + Math.random() * .6);
  const w = { move: 0, crouch: false, guard: false, jump: false, dash: 0, attack: null };
  const foes = aliveFighters().filter((f) => f.id !== c.id);
  if (!foes.length) { c.want = w; return; }
  foes.sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y));
  const target = foes[0];
  c.face = target.x >= c.x ? 1 : -1; c.dirX = c.face;

  const dist = Math.abs(target.x - c.x), r = Math.random();
  const inc = [...state.bullets, ...state.remoteBullets].find((b) => b.ownerId !== c.id && Math.sign(b.vx) === Math.sign(c.x - b.x) && Math.abs(c.x - b.x) < 280);
  if (inc && r < L.dodge) {
    if (r < L.guard * .45 && c.guardHp > 30) w.guard = true;
    else if (inc.y < GY - 50) w.crouch = true;
    else if (Math.random() < 0.45 && now - c.lastDash > 900) w.dash = c.face;
    else w.jump = true;
  } else if (dist < 150 && (target.act === 'mid' || target.act === 'low' || target.act === 'air' || target.pend) && r < L.guard && c.guardHp > 25) {
    w.guard = true;
  } else if (dist > 130) {
    w.move = 1;
    if (dist > 250 && (c.ex >= 100 || (now - c.lastSpecial > 3200 / Math.max(.6, L.proj) && Math.random() < L.sp))) w.attack = 'special';
    else if (dist > 220 && now - c.lastDash > 1100 && Math.random() < 0.25 * L.atk) w.dash = c.face;
    else if (Math.random() < .12 * L.atk) w.jump = true;
  } else if (dist < 105 && Math.random() < L.atk) {
    w.attack = !c.onGround ? 'air' : (target.crouch ? 'low' : 'mid');
  } else if (dist < 75) {
    w.move = Math.random() < .5 ? -1 : 0;
  } else w.move = 1;
  c.want = w;
}

function updateCpu(c, dt, animNow) {
  if (!c || c.stocks <= 0) return;
  const L = CPU_LEVELS[state.level] || CPU_LEVELS.normal, p = POKEMON[c.pokemonId];
  const now = Date.now(), k = dt / 16.67;
  if (now >= c.actUntil) c.act = '';
  const busy = now < c.actUntil, dashing = now < c.dashUntil;
  if (now >= c.nextThink) cpuThink(c, L, p, now);
  const w = c.want;

  c.guard = !!w.guard && c.onGround && !busy && !dashing && c.guardHp > 0;
  if (!c.guard && c.act !== 'guardBreak') c.guardHp = Math.min(100, (c.guardHp ?? 100) + 0.14 * k);
  c.crouch = c.onGround && !!w.crouch && !busy && !dashing;
  c.cpuMoving = false;

  if (w.dash && !busy && !dashing && now - c.lastDash > 800) {
    c.lastDash = now; c.dashUntil = now + 180; c.dashDir = w.dash; w.dash = 0; SFX.play('dash');
  }
  if (now < c.dashUntil) {
    c.x = clamp(c.x + c.dashDir * p.speed * 2.2 * k, 40, W - 40);
    if (Math.random() < 0.65) state.afterimages.push({ x: c.x, y: c.y, key: c.pokemonId, face: c.face, life: 160, maxLife: 160 });
  } else if (!busy && !c.guard && !c.crouch) {
    if (w.move) { c.x = clamp(c.x + w.move * c.face * p.speed * L.spd * k, 40, W - 40); c.cpuMoving = true; }
    if (w.jump && c.onGround) { c.vy = -14.2; c.onGround = false; w.jump = false; }
    if (w.attack) {
      if (w.attack === 'special') {
        const isEx = (c.ex || 0) >= 100;
        if (isEx || now - c.lastSpecial > 3000) {
          c.lastSpecial = now; if (isEx) c.ex = 0;
          c.act = 'special'; c.actUntil = now + ACT_MS.special;
          const rad = isEx ? 26 : 16;
          state.remoteBullets.push({
            ownerId: c.id, x: c.x + c.face * 46, y: c.y - 70, vx: c.face * p.proj * L.proj * (isEx ? 1.25 : 1), vy: 0, radius: rad,
            damage: Math.max(1, Math.round(p.damage * (isEx ? 2.6 : 1.7) * L.dmg)),
            color: p.color, life: 1500, special: true, ex: isEx, type: p.type, moveName: isEx ? p.exName : p.special
          });
          SFX.play(isEx ? 'ex' : 'special');
        }
      } else if (now - c.lastAtk > p.cd * 1.35) {
        c.lastAtk = now; c.act = w.attack; c.actUntil = now + (ACT_MS[w.attack] || 280);
        c.pend = { at: now + 95, kind: w.attack };
      }
      w.attack = null;
    }
  }
  const prevY = c.y;
  if (!c.onGround) { c.vy += .75 * k; c.y += c.vy * k; }
  applyStagePhysics(c, prevY, false, dt, animNow, false);
  if (c.pend && now >= c.pend.at) { cpuMelee(c, c.pend.kind); c.pend = null; }
  c.tx = c.x; c.ty = c.y;
}

// 로비 초기화
$('pokemonGrid').innerHTML = Object.entries(POKEMON).map(([key, p], i) =>
  `<button class="pokemon-card${i === 0 ? ' selected' : ''}" type="button" data-pokemon="${key}" aria-pressed="${i === 0}"><img src="${artUrl(key)}" alt="${p.name}"><span class="pokemon-name">${p.name}</span><span class="pokemon-type ${p.type.toLowerCase()}">${p.type}</span></button>`).join('');
$('stageGrid').innerHTML = `<button class="stage-btn selected" type="button" data-stage="random">랜덤</button>` +
  Object.values(STAGES).map((st) => `<button class="stage-btn" type="button" data-stage="${st.id}">${st.label}</button>`).join('');
$('selectedPokemonTag').textContent = `${currentPokemon().en} SELECTED`;
$('heroImg').src = artUrl('volta');
renderFighterStats('volta');

loadSheets();
