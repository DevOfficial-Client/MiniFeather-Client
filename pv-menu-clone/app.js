'use strict';
// Clon local de la UI de inicio + búsqueda de juegos de pixelvortex3241
// (datos reales extraídos del bundle: minigameServers, sandboxServers,
// ServerListItem, TitleNav, QuickLaunchButton).

/* ===== catálogo real del bundle ===== */
const MINIGAMES = [
  { id: 'rhythmparkour', name: 'Rhythm Parkour', desc: 'Minecraft Rhythm Mechanics! Jump and duck to the beat of your own music.', img: 'assets/parkour-jump-8FDmz7O6.png', players: 12 },
  { id: 'kitpvp', name: 'KitPvP', desc: 'Fight to the death in a small arena with custom kits!', img: 'assets/oitq-DYeAxXU4.png', players: 34 },
  { id: 'skywars', name: 'Skywars', desc: 'Choose a kit, spawn on an island, and defeat other players in order to achieve victory!', img: 'assets/skywars-CM87L76X.png', players: 57 },
  { id: 'eggwars', name: 'Eggwars Solo', desc: "Protect your egg and destroy others' eggs to win!", img: 'assets/eggwars-solo-YsjF81Ds.png', players: 41 },
  { id: 'eggwars2', name: 'Eggwars Doubles', desc: "Protect your egg and destroy others' eggs to win!", img: 'assets/eggwars-CEkoMBj_.png', players: 66 },
  { id: 'eggwars3', name: 'Eggwars Trios', desc: "Protect your egg and destroy others' eggs to win!", img: 'assets/eggwars-trios-0Bi_a7FN.png', players: 23 },
  { id: 'eggwars4', name: 'Eggwars Quads', desc: "Protect your egg and destroy others' eggs to win!", img: 'assets/eggwars-quads-Do_h3Yqo.jpg', players: 18 },
  { id: 'murder', name: 'Murder Mystery', desc: 'Survive for as long as possible and defeat the murderer!', img: 'assets/murder-B3BhTEnd.png', players: 29 },
  { id: 'blitzbuild', name: 'Blitz Build', desc: 'Try to copy the build as fast as you can!', img: 'assets/blitzbuild-ytj2o13O.png', players: 8 },
  { id: 'spleef', name: 'Spleef', desc: 'Survive as long as you can in an arena by breaking blocks under other players!', img: 'assets/spleef-Btrmx6hm.jpg', players: 15 },
  { id: 'blockhunt', name: 'Block Hunt', desc: 'Hide as a block or hunt down the hiders!', img: 'assets/blockhunt-BcZrKNNW.png', players: 21 },
  { id: 'duels_bridge', name: 'Duels', desc: '1v1 bridge duel: reach the other side and break the bed!', img: 'assets/duels-bridge-CmMyVbXG.jpg', players: 44 },
  { id: 'oitq', name: 'OITQ', desc: 'One In The Quit: last one standing wins.', img: 'assets/oitq-DYeAxXU4.png', players: 9 },
  { id: 'pvp', name: 'PVP', desc: 'Classic free-for-all combat arena.', img: 'assets/pvp-XyABrGhD.jpg', players: 37 },
  { id: 'parkour', name: 'Parkour', desc: 'Jump and run through parkour courses of increasing difficulty.', img: 'assets/parkour-jump-8FDmz7O6.png', players: 52 },
];
const SANDBOX = [
  { id: 'survival', name: 'Survival', desc: 'Collect resources, build, and survive against monsters!', img: 'assets/survival-n5gwjpya.png', players: 88 },
  { id: 'creative', name: 'Creative', desc: 'Build anything you want with unlimited blocks!', img: 'assets/creative-C_j3Di69.jpg', players: 61 },
  { id: 'skyblock', name: 'SkyBlock v2', desc: 'Survive on a small island with limited resources!', img: 'assets/skyblock2-YJbewB05.png', players: 73 },
  { id: 'oneblock', name: 'OneBlock', desc: 'Survive on a single block and build your own island!', img: 'assets/oneblock-Dxzgzwo8.png', players: 47 },
];
/* opciones reales de su OptionsVideo */
const OPTIONS = [
  { name: 'Render Distance', value: 3, type: 'slider', unit: ' chunks' },
  { name: 'Particles', value: 20, type: 'slider', unit: '%' },
  { name: 'Resolution', value: 100, type: 'slider', unit: '%' },
  { name: 'FPS Unlocker (Test)', value: false, type: 'toggle' },
  { name: 'Sodium Renderer (Exp)', value: false, type: 'toggle' },
  { name: 'Fast Render', value: true, type: 'toggle' },
  { name: 'Dynamic FOV', value: true, type: 'toggle' },
  { name: 'Fast Entities', value: false, type: 'toggle' },
  { name: 'Auto Fullscreen', value: false, type: 'toggle' },
  { name: 'Stars', value: true, type: 'toggle' },
  { name: 'Clouds', value: true, type: 'toggle' },
  { name: 'Bobbing', value: true, type: 'toggle' },
  { name: 'Fog', value: true, type: 'toggle' },
  { name: 'Snow Particles', value: true, type: 'toggle' },
  { name: 'Rain Particles', value: true, type: 'toggle' },
  { name: 'Crosshair Size', value: 10, type: 'slider', unit: 'px' },
  { name: 'Material Texture', value: 'Lambert', type: 'select', options: ['Basic', 'Lambert', 'Phong', 'Standard', 'Toon'] },
  { name: 'Texture Pack', value: 'Default', type: 'select', options: ['Default', 'Faithful', 'PV Pack'] },
  { name: 'CEM Animations', value: true, type: 'toggle' },
];
/* nombres de mapas parkour reales (planetNames del bundle) */
const RANKINGS_TABS = ['KitPvP', 'Skywars', 'Eggwars', 'Duels', 'Parkour', 'Spleef'];

/* ===== navegación entre pantallas ===== */
const screens = document.querySelectorAll('.screen');
function showScreen(name) {
  screens.forEach(s => s.classList.remove('active'));
  const el = document.getElementById('screen-' + name);
  if (el) el.classList.add('active');
}
document.addEventListener('click', e => {
  const nav = e.target.closest('[data-nav]');
  if (nav) showScreen(nav.dataset.nav);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') showScreen('title');
});

/* ===== grillas de juegos ===== */
function cardHtml(g) {
  return `<div class="game-card" style="background-image:url('${g.img}')" title="${g.desc}" data-game="${g.id}">
    <span class="name">${g.name}</span>
    <span class="players">👥 ${g.players}</span>
  </div>`;
}
function renderGrids(filter = '') {
  const f = filter.trim().toLowerCase();
  const match = g => !f || g.name.toLowerCase().includes(f) || g.desc.toLowerCase().includes(f);
  document.getElementById('grid-minigames').innerHTML = MINIGAMES.filter(match).map(cardHtml).join('');
  document.getElementById('grid-sandbox').innerHTML = SANDBOX.filter(match).map(cardHtml).join('');
}
document.getElementById('game-search').addEventListener('input', e => renderGrids(e.target.value));
document.addEventListener('click', e => {
  const card = e.target.closest('[data-game]');
  if (!card) return;
  const g = [...MINIGAMES, ...SANDBOX].find(x => x.id === card.dataset.game);
  document.getElementById('connecting-msg').textContent =
    `Connecting to ${g ? g.name : 'server'}... (Attempt 1)`;
  showScreen('connecting');
  setTimeout(() => {
    document.getElementById('connecting-msg').textContent =
      'Este es un clon de UI: el servidor real no está conectado :) (Esc para volver)';
    setTimeout(() => showScreen('title'), 1800);
  }, 1400);
});

/* ===== opciones (ToggleButton "Name: ON/OFF") ===== */
function renderOptions() {
  const grid = document.getElementById('options-grid');
  grid.innerHTML = OPTIONS.map((o, i) => {
    const val = o.type === 'toggle' ? (o.value ? 'ON' : 'OFF')
      : o.type === 'select' ? String(o.value)
      : o.value + (o.unit || '');
    return `<button class="btn" data-opt="${i}">${o.name}: ${val}</button>`;
  }).join('');
}
document.getElementById('options-grid').addEventListener('click', e => {
  const btn = e.target.closest('[data-opt]');
  if (!btn) return;
  const o = OPTIONS[Number(btn.dataset.opt)];
  if (o.type === 'toggle') o.value = !o.value;
  else if (o.type === 'select') o.value = o.options[(o.options.indexOf(o.value) + 1) % o.options.length];
  else o.value += 1;
  renderOptions();
});
document.getElementById('opt-reset').addEventListener('click', () => {
  OPTIONS.forEach(o => { if (o.type === 'toggle') o.value = true; });
  renderOptions();
});

/* ===== rankings tabs ===== */
document.getElementById('rankings-tabs').innerHTML =
  RANKINGS_TABS.map(t => `<button class="btn">${t}</button>`).join('');

/* ===== connect ===== */
document.getElementById('connect-go').addEventListener('click', () => {
  const url = document.getElementById('connect-url').value.trim() || 'localhost';
  document.getElementById('connecting-msg').textContent = `Connecting to ${url}... (Attempt 1)`;
  showScreen('connecting');
  setTimeout(() => showScreen('title'), 1600);
});

/* ===== cielo estrellado (réplica del fondo 3D del title) ===== */
const sky = document.getElementById('sky');
const ctx = sky.getContext('2d');
let stars = [];
function resize() {
  sky.width = window.innerWidth;
  sky.height = window.innerHeight;
  stars = Array.from({ length: 220 }, () => ({
    x: Math.random() * sky.width,
    y: Math.random() * sky.height * 0.9,
    r: Math.random() * 1.6 + 0.4,
    tw: Math.random() * Math.PI * 2,
    sp: 0.4 + Math.random() * 1.6
  }));
}
window.addEventListener('resize', resize);
resize();

function drawMoon(x, y, r, glow, crescent) {
  ctx.save();
  const grad = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 2.6);
  grad.addColorStop(0, glow);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(x - r * 2.6, y - r * 2.6, r * 5.2, r * 5.2);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#d7a4b8';
  ctx.fill();
  // "píxeles" del planeta
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * Math.PI * 2;
    const d = Math.random() * r;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(60,32,52,.5)' : 'rgba(255,220,230,.25)';
    ctx.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.16, r * 0.16);
  }
  if (crescent) {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x + r * 0.55, y - r * 0.25, r * 0.95, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSky(t) {
  const w = sky.width, h = sky.height;
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#0b0714');
  bg.addColorStop(0.55, '#140d1e');
  bg.addColorStop(1, '#1c1226');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // banda horizontal de brillo (grid horizon del title)
  const bandY = h * 0.62;
  const band = ctx.createLinearGradient(0, bandY - 30, 0, bandY + 60);
  band.addColorStop(0, 'rgba(255,150,190,0)');
  band.addColorStop(0.5, 'rgba(255,150,190,0.10)');
  band.addColorStop(1, 'rgba(255,150,190,0)');
  ctx.fillStyle = band;
  ctx.fillRect(0, bandY - 30, w, 90);

  // estrellas titilando
  for (const s of stars) {
    const a = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.001 * s.sp + s.tw));
    ctx.fillStyle = `rgba(255,235,245,${a})`;
    ctx.fillRect(s.x, s.y, s.r, s.r);
    if (s.r > 1.5) {
      ctx.fillStyle = `rgba(255,235,245,${a * 0.35})`;
      ctx.fillRect(s.x - 3, s.y + s.r / 2 - 0.5, 7, 1);
      ctx.fillRect(s.x + s.r / 2 - 0.5, s.y - 3, 1, 7);
    }
  }

  // planeta grande con constelación (arriba derecha)
  drawMoon(w * 0.72, h * 0.26, Math.min(w, h) * 0.17, 'rgba(255,150,170,0.16)', false);
  ctx.strokeStyle = 'rgba(255,190,210,0.5)';
  ctx.lineWidth = 1;
  const cx = w * 0.68, cy = h * 0.22;
  const nodes = [[0, 0], [0.09, -0.05], [0.16, 0.02], [0.24, -0.03], [0.3, 0.05], [0.22, 0.11], [0.12, 0.09]];
  ctx.beginPath();
  nodes.forEach(([dx, dy], i) => {
    const px = cx + dx * w * 0.24, py = cy + dy * w * 0.24;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    ctx.fillStyle = '#ffe9f2';
    ctx.fillRect(px - 1.5, py - 1.5, 3.5, 3.5);
  });
  ctx.stroke();

  // luna creciente pequeña (izquierda)
  drawMoon(w * 0.17, h * 0.38, 26, 'rgba(255,180,200,0.12)', true);

  // pilares de luz
  ctx.fillStyle = 'rgba(255,140,180,0.06)';
  for (const px of [0.18, 0.36, 0.5, 0.63, 0.82]) {
    ctx.fillRect(w * px - 1.5, bandY - 8, 3, h * 0.14);
  }

  // montañas (siluetas)
  ctx.fillStyle = '#241631';
  ctx.beginPath();
  ctx.moveTo(0, h);
  const peaks = [[0.05, 0.86], [0.14, 0.94], [0.23, 0.88], [0.33, 0.955], [0.42, 0.9], [0.52, 0.96], [0.6, 0.89], [0.7, 0.965], [0.8, 0.91], [0.9, 0.96], [1.0, 0.9]];
  peaks.forEach(([px, py]) => ctx.lineTo(w * px, h * py));
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1a1024';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(w * 0.28, h * 0.965);
  ctx.lineTo(w * 0.55, h * 0.985);
  ctx.lineTo(w * 0.78, h * 0.955);
  ctx.lineTo(w, h * 0.98);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
}

/* ===== stats de debug (réplica del overlay F3) ===== */
const statsEl = document.getElementById('debug-stats');
setInterval(() => {
  const fps = 58 + Math.floor(Math.random() * 4);
  const dom = 60 + Math.floor(Math.random() * 3);
  const ping = 6 + Math.floor(Math.random() * 4);
  statsEl.textContent =
    `FPS ${fps}\nDOM ${dom}/66 MB\nDraw tex 2\nPing ${ping}ms\nCPU 0%\nGPU 100%`;
}, 500);

/* loop del cielo */
function frame(t) {
  drawSky(t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

renderGrids();
renderOptions();
