(() => {
  'use strict';

  const W = globalThis;
  const EVENT_NAME = 'minifeather:fpsturbo-config';
  try { W.__MF_FPSTURBO_SCOPE__?.destroy?.(); } catch (_) {}

  // Prototipo de fps booster real (diciembre 2026, bundle miniblox.io):
  // el juego ya apaga passes/LOD/partículas por opciones y su resolución
  // dinámica existe, pero es lenta (ventanas de 8s para bajar, 30s para
  // subir, exige 15s de partida con foco). Este módulo añade lo que falta:
  //
  //  - res:  resolución adaptativa rápida. La celda `resolution` del store
  //          gráfico (slider 10-200) se aplica en caliente vía uP()/pub-sub,
  //          así que escribirla con histéresis corta sostiene un fps objetivo
  //          sin pisa-ajetes permanentes (se restaura al apagar).
  //  - lod:  los jugadores lejanos usan rig skinned + armadura completa;
  //          el LOD de caja nativo solo activa con entities='Fast' a >30
  //          bloques. Envolvemos el método del mesh que CALCULA fastLOD
  //          (se encuentra por el literal 'fastLOD' en Function.toString,
  //          no por nombre minificado) para forzarlo antes.
  //  - tile: renderTileEntities itera TODOS los tile entities cada frame y
  //          los cofres dobles devuelven renderDistanceSq()=Infinity, o sea
  //          visibles y animadas a cualquier distancia. Les ponemos el mismo
  //          tope que al resto (32 bloques).
  //
  // El profiler A/B mide fps antes y después de activar y lo reporta por
  // consola + HUD opcional. Sin renderer alcanzable (MasterRenderer es una
  // clase estática de módulo, no cuelga del objeto game): todas las palancas
  // operan vía el store de opciones y objetos de game.gameScene.

  const TICK_MS = 500;
  const RES_MIN = 50;
  const STEP_DOWN = 10;
  const STEP_UP = 5;
  const DOWN_MARGIN = 5;   // fps < target - 5 => bajar
  const UP_MARGIN = 15;    // fps > target + 15 durante 3 muestras => subir
  const UP_STREAK = 3;
  const DOWN_COOLDOWN = 1500;
  const UP_COOLDOWN = 1000;
  const LOD_FAR_SQ = 20 * 20;   // >20 bloques: caja
  const LOD_NEAR_SQ = 16 * 16;  // <16 bloques: devolver el control al juego
  const TILE_CAP_SQ = 32 * 32;
  const BASELINE_SAMPLES = 3;   // ~1.5s midiendo antes de activar palancas
  const SWEEP_EVERY = 5;        // barridos de lod/tile cada 5 ticks (2.5s)

  const STORE_KEYS = [
    'resolution', 'renderDistance', 'particles', 'shadows',
    'lighting', 'bloom', 'godRays', 'clouds'
  ];

  const state = {
    enabled: false,
    target: 60,
    hud: true,
    interval: TICK_MS,
    phase: 'off', // off | baseline | active
    game: null,
    store: null,
    storeRetryAt: -1000,
    resOriginal: null,
    resMax: null,
    fpsEma: 0,
    goodStreak: 0,
    cooldownUntil: 0,
    tickCount: 0,
    timer: 0,
    baseline: null,
    levers: { res: false, lod: false, tile: 0 },
    lodPatch: null,        // { proto, key, original }
    lodTriedAt: -3000,
    tilePatched: new Map(), // model -> true (con prune contra el mapa del juego)
    hudEl: null,
    destroyed: false
  };

  let rafCount = 0;
  let counting = false;

  function clampTarget(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return 60;
    return Math.max(30, Math.min(240, Math.round(n)));
  }

  function findGame(force = false) {
    if (!force && state.game?.player && state.game?.world) return state.game;
    for (const candidate of [W.miniblox, W.__MINIBLOX_GAME__, state.game]) {
      if (candidate?.player && candidate?.world) {
        W.__MINIBLOX_GAME__ = candidate;
        state.game = candidate;
        return candidate;
      }
    }
    try {
      const react = document.querySelector('#react');
      if (!react) return null;
      for (const value of Object.values(react)) {
        const game = value?.updateQueue?.baseState?.element?.props?.game;
        if (game?.player && game?.world) {
          W.__MINIBLOX_GAME__ = game;
          state.game = game;
          return game;
        }
      }
    } catch (_) {}
    return null;
  }

  // mismo criterio que FpsBoost: objeto con muchas celdas de opciones (.value)
  function findStore() {
    const game = state.game;
    const roots = [game, game?.gameScene, game?.info];
    const seen = new WeakSet();
    const queue = [];
    for (const root of roots) {
      if (root) queue.push({ o: root, d: 0 });
    }
    let visited = 0;
    while (queue.length && visited++ < 4000) {
      const { o, d } = queue.shift();
      if (!o || (typeof o !== 'object' && typeof o !== 'function') || seen.has(o)) continue;
      seen.add(o);
      try {
        let score = 0;
        for (const k of STORE_KEYS) {
          const v = o[k];
          if (v && typeof v === 'object' && 'value' in v) score++;
        }
        if (score >= 6 && o.resolution && typeof o.resolution.value === 'number') return o;
      } catch (_) {}
      if (d >= 5) continue;
      let keys = [];
      try { keys = Object.keys(o).slice(0, 80); } catch (_) {}
      for (const k of keys) {
        if (/^(parent|children|geometry|material|matrix|matrixWorld|texture|map|domElement|position|quaternion)$/i.test(k)) continue;
        let v;
        try { v = o[k]; } catch (_) { continue; }
        if (v && (typeof v === 'object' || typeof v === 'function')) queue.push({ o: v, d: d + 1 });
      }
    }
    return null;
  }

  function ensureStore() {
    const now = performance.now();
    if (state.store) return state.store;
    if (now - state.storeRetryAt < 800) return null;
    state.storeRetryAt = now;
    state.game = findGame();
    state.store = findStore();
    return state.store;
  }

  // ---- palanca: lod de jugadores lejanos ----

  function findLodMethod() {
    const game = state.game;
    if (!game?.world?.playersIterator) return null;
    try {
      for (const player of game.world.playersIterator()) {
        let proto = Object.getPrototypeOf(player?.mesh);
        for (let depth = 0; proto && depth < 4; depth++) {
          let best = null;
          for (const key of Object.getOwnPropertyNames(proto)) {
            if (key === 'constructor') continue;
            let fn;
            try { fn = proto[key]; } catch (_) { continue; }
            if (typeof fn !== 'function') continue;
            let src = '';
            try { src = Function.prototype.toString.call(fn); } catch (_) { continue; }
            if (!src.includes('fastLOD')) continue;
            // preferimos el método que ASIGNA fastLOD (el calculador), no
            // cualquiera que solo lo lea; regex y no literal porque puede
            // haber espacios alrededor del '='
            if (/\bfastLOD\s*=[^=]/.test(src)) return { proto, key };
            if (!best) best = { proto, key };
          }
          if (best) return best;
          proto = Object.getPrototypeOf(proto);
        }
      }
    } catch (_) {}
    return null;
  }

  function makeLodWrapper(original) {
    return function () {
      const result = original.call(this);
      try {
        const game = state.game;
        const entity = this.entity;
        if (!game?.player?.pos || !entity?.pos || entity.id === game.player?.id) return result;
        const dx = entity.pos.x - game.player.pos.x;
        const dy = entity.pos.y - game.player.pos.y;
        const dz = entity.pos.z - game.player.pos.z;
        const dSq = dx * dx + dy * dy + dz * dz;
        if (dSq > LOD_FAR_SQ) {
          this.__mfTurboLod = true;
          this.fastLOD = true;
          return true;
        }
        if (this.__mfTurboLod && dSq < LOD_NEAR_SQ) {
          this.__mfTurboLod = false;
          this.fastLOD = false;
        }
      } catch (_) {}
      return result;
    };
  }

  function ensureLodPatch() {
    if (state.lodPatch || performance.now() - state.lodTriedAt < 2500) return;
    state.lodTriedAt = performance.now();
    state.game = findGame();
    const found = findLodMethod();
    if (!found) return;
    try {
      const original = found.proto[found.key];
      const wrapper = makeLodWrapper(original);
      Object.defineProperty(found.proto, found.key, {
        value: wrapper, writable: true, configurable: true
      });
      state.lodPatch = { proto: found.proto, key: found.key, original };
      state.levers.lod = true;
    } catch (_) {}
  }

  function unpatchLod() {
    const patch = state.lodPatch;
    if (!patch) return;
    state.lodPatch = null;
    try {
      Object.defineProperty(patch.proto, patch.key, {
        value: patch.original, writable: true, configurable: true
      });
    } catch (_) {}
    state.levers.lod = false;
  }

  // ---- palanca: tope de tile entities ----

  function sweepTileEntities() {
    const models = state.game?.gameScene?.tileEntityRenderer?.tileEntityModels;
    if (!models || typeof models.forEach !== 'function') return;

    // prune: modelos que ya no están en el mapa del juego pierden su parche
    const seen = new Set();
    models.forEach(model => { if (model) seen.add(model); });
    for (const model of [...state.tilePatched.keys()]) {
      if (!seen.has(model)) {
        try { delete model.renderDistanceSq; } catch (_) {}
        state.tilePatched.delete(model);
      }
    }

    models.forEach(model => {
      if (!model || state.tilePatched.has(model)) return;
      if (typeof model.renderDistanceSq !== 'function') return;
      let current;
      try { current = model.renderDistanceSq(); } catch (_) { return; }
      if (current !== Infinity) return;
      // solo parcheamos si el método viene del prototype: el revert es un
      // delete de la own property y el método original vuelve a brillar
      const proto = Object.getPrototypeOf(model);
      if (!proto || proto.renderDistanceSq !== model.renderDistanceSq) return;
      try {
        Object.defineProperty(model, 'renderDistanceSq', {
          value: () => TILE_CAP_SQ, writable: true, configurable: true
        });
        state.tilePatched.set(model, true);
        state.levers.tile = state.tilePatched.size;
      } catch (_) {}
    });
  }

  function restoreTileEntities() {
    for (const model of [...state.tilePatched.keys()]) {
      try { delete model.renderDistanceSq; } catch (_) {}
    }
    state.tilePatched.clear();
    state.levers.tile = 0;
  }

  // ---- profiler + hud ----

  function countingLoop() {
    if (!counting) return;
    rafCount++;
    W.requestAnimationFrame(countingLoop);
  }

  function startCounting() {
    if (counting) return;
    counting = true;
    rafCount = 0;
    W.requestAnimationFrame(countingLoop);
  }

  function stopCounting() {
    counting = false;
    rafCount = 0;
  }

  function ensureHud() {
    if (state.hudEl || !state.hud || !W.document?.body) return;
    const el = document.createElement('div');
    el.id = 'mf-fpsturbo-hud';
    el.style.cssText = 'position:fixed;left:10px;bottom:10px;z-index:2147483000;pointer-events:none;' +
      'font:700 11px/1.4 ui-monospace,Consolas,monospace;color:#9fe870;background:rgba(6,8,12,.62);' +
      'border:1px solid rgba(159,232,112,.25);border-radius:6px;padding:5px 9px;white-space:pre;';
    document.body.appendChild(el);
    state.hudEl = el;
  }

  function removeHud() {
    state.hudEl?.remove?.();
    state.hudEl = null;
  }

  function updateHud() {
    if (!state.enabled || !state.hud) return;
    ensureHud();
    if (!state.hudEl) return;
    const fps = Math.round(state.fpsEma || 0);
    const base = state.baseline != null ? Math.round(state.baseline) : null;
    const parts = [`⚡ ${base != null ? base + '→' : ''}${fps} fps`];
    if (state.resScale != null) parts.push(`res ${Math.round(state.resScale)}%`);
    if (state.levers.lod) parts.push('LOD');
    if (state.levers.tile) parts.push(`TE×${state.levers.tile}`);
    state.hudEl.textContent = parts.join(' · ');
  }

  // ---- controlador adaptativo ----

  function controllerTick() {
    const now = performance.now();
    const store = state.store;
    const cell = store?.resolution;
    if (!cell || typeof cell.value !== 'number') return;

    const fps = state.fpsEma;
    if (fps <= 0) return;
    const current = cell.value;

    if (fps < state.target - DOWN_MARGIN) {
      state.goodStreak = 0;
      if (now < state.cooldownUntil || current <= RES_MIN) return;
      const next = Math.max(RES_MIN, Math.round(current) - STEP_DOWN);
      try { cell.value = next; } catch (_) { return; }
      state.resScale = next;
      state.cooldownUntil = now + DOWN_COOLDOWN;
      return;
    }

    if (fps > state.target + UP_MARGIN) {
      state.goodStreak++;
      const max = state.resMax != null ? state.resMax : current;
      if (state.goodStreak >= UP_STREAK && now >= state.cooldownUntil && current < max) {
        const next = Math.min(max, Math.round(current) + STEP_UP);
        try { cell.value = next; } catch (_) {}
        state.resScale = next;
        state.goodStreak = 0;
        state.cooldownUntil = now + UP_COOLDOWN;
      }
      return;
    }

    state.goodStreak = 0;
  }

  function tick() {
    if (!state.enabled || state.destroyed) return;
    state.tickCount++;

    const game = state.game = findGame();
    const inGame = !!game && (typeof game.inGame === 'function' ? game.inGame() : !!game.player);

    if (document.visibilityState !== 'visible' || !inGame) {
      state.goodStreak = 0;
      updateHud();
      return;
    }

    const fps = rafCount * (1000 / state.interval);
    rafCount = 0;
    state.fpsEma = state.fpsEma ? state.fpsEma * 0.6 + fps * 0.4 : fps;

    if (state.phase === 'baseline') {
      if (state.tickCount >= BASELINE_SAMPLES) {
        state.baseline = state.fpsEma;
        const store = ensureStore();
        if (store?.resolution && typeof store.resolution.value === 'number') {
          state.resOriginal = store.resolution.value;
          state.resMax = state.resOriginal;
          state.resScale = store.resolution.value;
          state.levers.res = true;
        }
        ensureLodPatch();
        sweepTileEntities();
        state.phase = 'active';
        try { console.info(`[fps-turbo] baseline ${Math.round(state.baseline)} fps; palancas activas`); } catch (_) {}
      }
      updateHud();
      return;
    }

    ensureStore();
    ensureLodPatch();
    if (state.tickCount % SWEEP_EVERY === 0) sweepTileEntities();
    controllerTick();
    updateHud();
  }

  function startTimer() {
    if (state.timer || state.destroyed) return;
    state.timer = setInterval(tick, state.interval);
  }

  function stopTimer() {
    if (!state.timer) return;
    clearInterval(state.timer);
    state.timer = 0;
  }

  function restoreAll() {
    const cell = state.store?.resolution;
    if (cell && state.resOriginal != null) {
      try { cell.value = state.resOriginal; } catch (_) {}
    }
    unpatchLod();
    restoreTileEntities();
    state.resOriginal = null;
    state.resMax = null;
    state.resScale = null;
    state.baseline = null;
    state.fpsEma = 0;
    state.levers = { res: false, lod: false, tile: 0 };
  }

  function setEnabled(value) {
    const next = !!value;
    if (state.enabled === next) return;
    state.enabled = next;

    if (next) {
      state.phase = 'baseline';
      state.tickCount = 0;
      state.goodStreak = 0;
      state.cooldownUntil = 0;
      state.game = findGame(true);
      state.store = null;
      startCounting();
      startTimer();
    } else {
      stopTimer();
      stopCounting();
      restoreAll();
      removeHud();
      state.phase = 'off';
    }
  }

  function onConfig(event) {
    let detail = event?.detail;
    if (typeof detail === 'string') {
      try { detail = JSON.parse(detail); } catch (_) { detail = {}; }
    }
    if (detail && 'target' in detail) state.target = clampTarget(detail.target);
    if (detail && 'hud' in detail) state.hud = detail.hud !== false;
    if (detail && 'interval' in detail) {
      const n = Number(detail.interval);
      if (Number.isFinite(n) && n >= 100 && n <= 2000 && n !== state.interval) {
        state.interval = n;
        if (state.timer) { stopTimer(); startTimer(); }
      }
    }
    setEnabled(!!detail?.enabled);
  }

  document.addEventListener(EVENT_NAME, onConfig);

  W.MF_FpsTurbo = Object.freeze({
    setEnabled,
    report() {
      const fps = Math.round(state.fpsEma || 0);
      const base = state.baseline != null ? Math.round(state.baseline) : null;
      const delta = base != null && base > 0 && fps > 0 ? Math.round((fps - base) / base * 100) : null;
      return {
        enabled: state.enabled,
        phase: state.phase,
        baseline: base,
        fps,
        deltaPct: delta,
        resolutionScale: state.resScale != null ? Math.round(state.resScale) : null,
        resolutionMax: state.resMax != null ? Math.round(state.resMax) : null,
        target: state.target,
        levers: { ...state.levers },
        storeFound: !!state.store
      };
    },
    get enabled() { return state.enabled; },
    get phase() { return state.phase; },
    get fps() { return state.fpsEma; },
    get baseline() { return state.baseline; },
    get resolutionScale() { return state.resScale; },
    get levers() { return { ...state.levers }; }
  });

  W.__MF_FPSTURBO_SCOPE__ = {
    destroy() {
      state.destroyed = true;
      document.removeEventListener(EVENT_NAME, onConfig);
      stopTimer();
      stopCounting();
      if (state.enabled) {
        state.enabled = false;
        restoreAll();
        removeHud();
        state.phase = 'off';
      }
    }
  };
})();
