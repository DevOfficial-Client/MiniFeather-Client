(() => {
  'use strict';

  // PV Title Screen: la GUI EXACTA de la pantalla de inicio de PixelVortex
  // (title + buscador de juegos, réplica de pv-menu-clone) puesta ARRIBA del
  // home de miniblox.io real. El home nativo queda debajo (tapado y sin
  // eventos) y el buscador lanza partidas de verdad con el mecanismo queue
  // del propio sitio. Sin dependencias nuevas, DOM puro, cero React.
  const W = globalThis;
  const EVENT_NAME = 'minifeather:pvtitle-config';
  const OVERLAY_ID = 'mf-pvtitle-root';
  const COVER_CLASS = 'mf-pvtitle-cover';
  // por encima de TODO el panel de MiniFeather (999999) pero por debajo del
  // backdrop de risk-warning (2147483646): ese aviso tiene que ganarle siempre
  const OVERLAY_Z = 2147483000;
  try { W.__MF_PVTITLE_SCOPE__?.destroy?.(); } catch (_) {}

  /* ===== catálogo EXACTO del bundle (minigameServers + sandboxServers),
     mismos ids/nombres/descripciones/jugadores que pv-menu-clone =====
     join = cómo se lanza de verdad:
     - queue: Game.queue(minigameId, config) → el sitio hace el POST
       /launch/queue_minigame y conecta solo (mismo camino del quicklaunch
       nativo, visto en el bundle: ie.queue != null ? u.queue(...) : ...)
     - route: el modal de selección/creación de mundo (sandbox) vive en
       estado de React y desde MAIN no se puede disparar sin ser intrusivos
       → cae a la ruta nativa /quicklaunch y el usuario elige ahí.
     color = fondo sólido solo cuando no hay getURL y las imágenes se saltan */
  const MINIGAMES = [
    { id: 'rhythmparkour', name: 'Rhythm Parkour', desc: 'Minecraft Rhythm Mechanics! Jump and duck to the beat of your own music.', img: 'parkour-jump-8FDmz7O6.png', players: 12, color: '#1c2b1e', join: { queue: 'rhythmparkour' } },
    { id: 'kitpvp', name: 'KitPvP', desc: 'Fight to the death in a small arena with custom kits!', img: 'oitq-DYeAxXU4.png', players: 34, color: '#2b1c1c', join: { queue: 'kitpvp' } },
    { id: 'skywars', name: 'Skywars', desc: 'Choose a kit, spawn on an island, and defeat other players in order to achieve victory!', img: 'skywars-CM87L76X.png', players: 57, color: '#1c2436', join: { queue: 'skywars' } },
    { id: 'eggwars', name: 'Eggwars Solo', desc: "Protect your egg and destroy others' eggs to win!", img: 'eggwars-solo-YsjF81Ds.png', players: 41, color: '#2d2233', join: { queue: 'eggwars', config: { type: 'solo' } } },
    { id: 'eggwars2', name: 'Eggwars Doubles', desc: "Protect your egg and destroy others' eggs to win!", img: 'eggwars-CEkoMBj_.png', players: 66, color: '#332622', join: { queue: 'eggwars', config: { type: 'doubles' } } },
    { id: 'eggwars3', name: 'Eggwars Trios', desc: "Protect your egg and destroy others' eggs to win!", img: 'eggwars-trios-0Bi_a7FN.png', players: 23, color: '#22303a', join: { queue: 'eggwars', config: { type: 'trios' } } },
    { id: 'eggwars4', name: 'Eggwars Quads', desc: "Protect your egg and destroy others' eggs to win!", img: 'eggwars-quads-Do_h3Yqo.jpg', players: 18, color: '#26332a', join: { queue: 'eggwars', config: { type: 'quads' } } },
    { id: 'murder', name: 'Murder Mystery', desc: 'Survive for as long as possible and defeat the murderer!', img: 'murder-B3BhTEnd.png', players: 29, color: '#301a20', join: { queue: 'murder' } },
    { id: 'blitzbuild', name: 'Blitz Build', desc: 'Try to copy the build as fast as you can!', img: 'blitzbuild-ytj2o13O.png', players: 8, color: '#30281a', join: { queue: 'blitzbuild' } },
    { id: 'spleef', name: 'Spleef', desc: 'Survive as long as you can in an arena by breaking blocks under other players!', img: 'spleef-Btrmx6hm.jpg', players: 15, color: '#1a3028', join: { queue: 'spleef' } },
    { id: 'blockhunt', name: 'Block Hunt', desc: 'Hide as a block or hunt down the hiders!', img: 'blockhunt-BcZrKNNW.png', players: 21, color: '#20281e', join: { queue: 'blockhunt' } },
    { id: 'duels_bridge', name: 'Duels', desc: '1v1 bridge duel: reach the other side and break the bed!', img: 'duels-bridge-CmMyVbXG.jpg', players: 44, color: '#242a38', join: { queue: 'duels_bridge' } },
    { id: 'oitq', name: 'OITQ', desc: 'One In The Quit: last one standing wins.', img: 'oitq-DYeAxXU4.png', players: 9, color: '#2e2330', join: { queue: 'oitq' } },
    { id: 'pvp', name: 'PVP', desc: 'Classic free-for-all combat arena.', img: 'pvp-XyABrGhD.jpg', players: 37, color: '#33202a', join: { queue: 'pvp' } },
    // parkour en el sitio es "select" (elige mapa): el propio ServerItem nativo
    // acaba llamando queue(minigameId, config) con la config del mapa elegido;
    // mandamos el primero (Parkour School) por el mismo camino
    { id: 'parkour', name: 'Parkour', desc: 'Jump and run through parkour courses of increasing difficulty.', img: 'parkour-jump-8FDmz7O6.png', players: 52, color: '#2a2e1c', join: { queue: 'parkour', config: { map: 'school' } } }
  ];
  const SANDBOX = [
    { id: 'survival', name: 'Survival', desc: 'Collect resources, build, and survive against monsters!', img: 'survival-n5gwjpya.png', players: 88, color: '#1e2a1c', join: { route: '/quicklaunch' } },
    { id: 'creative', name: 'Creative', desc: 'Build anything you want with unlimited blocks!', img: 'creative-C_j3Di69.jpg', players: 61, color: '#2a2438', join: { route: '/quicklaunch' } },
    { id: 'skyblock', name: 'SkyBlock v2', desc: 'Survive on a small island with limited resources!', img: 'skyblock2-YJbewB05.png', players: 73, color: '#1c2a34', join: { route: '/quicklaunch' } },
    { id: 'oneblock', name: 'OneBlock', desc: 'Survive on a single block and build your own island!', img: 'oneblock-Dxzgzwo8.png', players: 47, color: '#26221c', join: { route: '/quicklaunch' } }
  ];
  const RANKINGS_TABS = ['KitPvP', 'Skywars', 'Eggwars', 'Duels', 'Parkour', 'Spleef'];

  /* ===== assets: chrome.runtime.getURL con fallback remoto =====
     si no hay getURL (build userscript/APK), cae a la URL pública del sitio
     original con los MISMOS PNGs de nombres hasheados:
     miniblox-Dj36hMhG.png (logo), join-discord-73c5Y2Jf.png (discord),
     default-DKNlYibk.png (fondo) y las cards del catálogo */
  const PV_ASSET_BASE = 'https://pixelvortex3241.netlify.app/assets/';
  function pvAsset(file) {
    try {
      if (typeof chrome !== 'undefined' && chrome.runtime?.getURL) {
        return chrome.runtime.getURL('assets/ui/pv/' + file);
      }
    } catch (_) {}
    return PV_ASSET_BASE + file;
  }
  const FONT_URL = (() => {
    try {
      if (typeof chrome !== 'undefined' && chrome.runtime?.getURL) {
        return chrome.runtime.getURL('assets/ui/pv/Miniblox-Regular.otf');
      }
    } catch (_) {}
    return PV_ASSET_BASE + 'Miniblox-Regular-Lz-C8nWS.otf';
  })();

  /* iconos SVG ORIGINALES de la sidebar de Pv (GenIcon extraídos del bundle:
     react-icons FaCog/FaUsers/BiParty/FaShoppingCart/FaPhone + MdLeaderboard) */
  const ICONS = {
    cog: { viewBox: '0 0 512 512', paths: ['M487.4 315.7l-42.6-24.6c4.3-23.2 4.3-47 0-70.2l42.6-24.6c4.9-2.8 7.1-8.6 5.5-14-11.1-35.6-30-67.8-54.7-94.6-3.8-4.1-10-5.1-14.8-2.3L380.8 110c-17.9-15.4-38.5-27.3-60.8-35.1V25.8c0-5.6-3.9-10.5-9.4-11.7-36.7-8.2-74.3-7.8-109.2 0-5.5 1.2-9.4 6.1-9.4 11.7V75c-22.2 7.9-42.8 19.8-60.8 35.1L88.7 85.5c-4.9-2.8-11-1.9-14.8 2.3-24.7 26.7-43.6 58.9-54.7 94.6-1.7 5.4.6 11.2 5.5 14L67.3 221c-4.3 23.2-4.3 47 0 70.2l-42.6 24.6c-4.9 2.8-7.1 8.6-5.5 14 11.1 35.6 30 67.8 54.7 94.6 3.8 4.1 10 5.1 14.8 2.3l42.6-24.6c17.9 15.4 38.5 27.3 60.8 35.1v49.2c0 5.6 3.9 10.5 9.4 11.7 36.7 8.2 74.3 7.8 109.2 0 5.5-1.2 9.4-6.1 9.4-11.7v-49.2c22.2-7.9 42.8-19.8 60.8-35.1l42.6 24.6c4.9 2.8 11 1.9 14.8-2.3 24.7-26.7 43.6-58.9 54.7-94.6 1.5-5.5-.7-11.3-5.6-14.1zM256 336c-44.1 0-80-35.9-80-80s35.9-80 80-80 80 35.9 80 80-35.9 80-80 80z'] },
    users: { viewBox: '0 0 640 512', paths: ['M96 224c35.3 0 64-28.7 64-64s-28.7-64-64-64-64 28.7-64 64 28.7 64 64 64zm448 0c35.3 0 64-28.7 64-64s-28.7-64-64-64-64 28.7-64 64 28.7 64 64 64zm32 32h-64c-17.6 0-33.5 7.1-45.1 18.6 40.3 22.1 68.9 62 75.1 109.4h66c17.7 0 32-14.3 32-32v-32c0-35.3-28.7-64-64-64zm-256 0c61.9 0 112-50.1 112-112S381.9 32 320 32 208 82.1 208 144s50.1 112 112 112zm76.8 32h-8.3c-20.8 10-43.9 16-68.5 16s-47.6-6-68.5-16h-8.3C179.6 288 128 339.6 128 403.2V432c0 26.5 21.5 48 48 48h288c26.5 0 48-21.5 48-48v-28.8c0-63.6-51.6-115.2-115.2-115.2zm-223.7-13.4C161.5 263.1 145.6 256 128 256H64c-35.3 0-64 28.7-64 64v32c0 17.7 14.3 32 32 32h65.9c6.3-47.4 34.9-87.3 75.2-109.4z'] },
    party: { viewBox: '0 0 24 24', paths: ['M18 8.31c-.36-.41-.73-.82-1.12-1.21l-.29-.27.14-.12a3.15 3.15 0 0 0 .9-3.49A3.91 3.91 0 0 0 14 1v2a2 2 0 0 1 1.76 1c.17.4 0 .84-.47 1.31-.07.08-.15.13-.22.2-3-2.41-6.29-3.77-7.9-2.16a2.16 2.16 0 0 0-.41.59v.1l-.18.53-4.41 13.1A3.28 3.28 0 0 0 5.28 22a3.21 3.21 0 0 0 1-.17L20 17.28a1 1 0 0 0 .43-.31l.21-.18c1.43-1.44.51-4.21-1.41-6.9A6.63 6.63 0 0 1 23 9V7a8.44 8.44 0 0 0-5 1.31zM5.7 19.93a1.29 1.29 0 0 1-1.63-1.63l1.36-4.1a10.7 10.7 0 0 0 4.29 4.39zm7-2.33a8.87 8.87 0 0 1-6.3-6.29l1-3 .06.09c.11.22.25.45.39.68s.16.29.26.44.33.48.51.73.19.28.3.42.43.55.66.82l.29.35c.34.39.7.77 1.08 1.16s.68.64 1 1l.33.28.78.63.37.28c.28.2.55.4.83.58l.31.2c.36.22.72.43 1.07.61h.05zm6.51-2.23h-.06c-.69.38-3.56-.57-6.79-3.81-.34-.34-.66-.67-.95-1l-.29-.35-.53-.64-.29-.4c-.13-.19-.27-.37-.39-.55l-.26-.42-.29-.47c-.08-.14-.14-.27-.21-.4s-.15-.26-.21-.4a3.31 3.31 0 0 1-.14-.36c-.05-.13-.11-.26-.15-.38S8.6 6 8.57 5.88s-.05-.22-.07-.32a2.26 2.26 0 0 1 0-.26 1 1 0 0 1 0-.24l.11-.31c.36-.36 2.23 0 4.73 1.9A4.13 4.13 0 0 1 12 7v2a6.45 6.45 0 0 0 3-.94l.48.46c.42.42.81.85 1.18 1.28a5.32 5.32 0 0 0-.6 3.4l2-.39a3.57 3.57 0 0 1 0-1.12 11.3 11.3 0 0 1 .81 1.45c.56 1.32.52 2.06.34 2.23z'] },
    cart: { viewBox: '0 0 576 512', paths: ['M528.12 301.319l47.273-208C578.806 78.301 567.391 64 551.99 64H159.208l-9.166-44.81C147.758 8.021 137.93 0 126.529 0H24C10.745 0 0 10.745 0 24v16c0 13.255 10.745 24 24 24h69.883l70.248 343.435C147.325 417.1 136 435.222 136 456c0 30.928 25.072 56 56 56s56-25.072 56-56c0-15.674-6.447-29.835-16.824-40h209.647C430.447 426.165 424 440.326 424 456c0 30.928 25.072 56 56 56s56-25.072 56-56c0-22.172-12.888-41.332-31.579-50.405l5.517-24.276c3.413-15.018-8.002-29.319-23.403-29.319H218.117l-6.545-32h293.145c11.206 0 20.92-7.754 23.403-18.681z'] },
    leaderboard: { viewBox: '0 0 24 24', paths: ['M0 0h24v24H0z', 'M7.5 21H2V9h5.5v12zm7.25-18h-5.5v18h5.5V3zM22 11h-5.5v10H22V11z'], fills: ['none', 'currentColor'] },
    phone: { viewBox: '0 0 512 512', paths: ['M493.4 24.6l-104-24c-11.3-2.6-22.9 3.3-27.5 13.9l-48 112c-4.2 9.8-1.4 21.3 6.9 28l60.6 49.6c-36 76.7-98.9 140.5-177.2 177.2l-49.6-60.6c-6.8-8.3-18.2-11.1-28-6.9l-112 48C3.9 366.5-2 378.1.6 389.4l24 104C27.1 504.2 36.7 512 48 512c256.1 0 464-207.5 464-464 0-11.2-7.7-20.9-18.6-23.4z'] }
  };
  function iconSvg(name) {
    const icon = ICONS[name];
    if (!icon) return '';
    const paths = icon.paths.map((d, i) => `<path fill="${icon.fills ? icon.fills[i] : 'currentColor'}" d="${d}"></path>`).join('');
    return `<svg viewBox="${icon.viewBox}" aria-hidden="true">${paths}</svg>`;
  }

  const state = {
    enabled: false, destroyed: false,
    root: null, style: null,
    timer: 0, routeTimer: 0,
    screen: 'title', panelPeek: false, peekTicks: 0,
    joinWatchdog: 0
  };

  /* gate EXP: solo tiers mftester+ (100-9183). El panel ya mueve este
     módulo a Experimental y bloquea el toggle; esto es la segunda cerradura
     contra configs viejas en caché — sin tier, siempre desactivado */
  const MF_EXP_TIER = (() => {
    let ok = null;
    const KNOWN = { mfuser: 50, premium: 51, mftester: 100, dev: 201, mfdev: 201, mfowner: 201, mfdevgf: 9183 };
    document.addEventListener('minifeather:accounts-data', (e) => {
      let data = null;
      try { data = typeof e.detail === 'string' ? JSON.parse(e.detail) : e.detail; } catch (_) {}
      if (!data || typeof data !== 'object') return;
      let level = KNOWN[String(data.rank || '').trim().toLowerCase()];
      if (!Number.isFinite(level)) level = Number(data.rankLevel);
      if (!Number.isFinite(level)) level = 0;
      const next = level >= 100 && level <= 9183;
      if (next !== ok) {
        ok = next;
        if (!ok && state.enabled) setEnabled(false);
      }
    });
    try { document.dispatchEvent(new CustomEvent('minifeather:accounts-request', { detail: '{}' })); } catch (_) {}
    return { locked: () => ok === false };
  })();

  /* ==================== estilo ====================
     mismos valores de layout que la réplica (pv-menu-clone), todos los
     selectores anclados al overlay para no pisar nada del sitio */
  function makeStyle() {
    const style = document.createElement('style');
    style.id = 'mf-pvtitle-style';
    style.textContent = `
      ${FONT_URL ? `@font-face{font-family:MFPvTitle;src:url("${FONT_URL}") format("opentype");font-display:swap}` : ''}
      /* el home nativo se esconde con visibility (no display): el layout sigue
         computado y getBoundingClientRect no miente, así el sitio no tropieza */
      #react.${COVER_CLASS} > *{visibility:hidden!important}
      /* el cielo NO se pinta aquí: detrás del overlay está la escena 3D real
         de miniblox (mismo three.js que Pv), así que el overlay es transparente
         y solo aporta la capa de UI */
      #${OVERLAY_ID}{position:fixed;inset:0;z-index:${OVERLAY_Z};pointer-events:auto;background:transparent;color:#fff;font-family:'MFPvTitle',monospace;font-size:16px;user-select:none;text-shadow:.1em .1em #222}
      #${OVERLAY_ID} *{margin:0;padding:0;box-sizing:border-box}
      #${OVERLAY_ID} .pv-screen{position:absolute;inset:0;z-index:1;display:none}
      #${OVERLAY_ID} .pv-screen.pv-active{display:block}
      #${OVERLAY_ID} .pv-bg{position:absolute;top:0;left:0;width:100vw;height:100vh;object-fit:cover;z-index:0;pointer-events:none}

      /* ===== botón LITERAL del bundle: componente Button local =====
         Button = (props) => jsx(ChakraButton, {
           p: ["2","3","6"], variant: "solid", borderRadius: 0,
           border: "3px solid black", ...AcrylicBackgroundChakraProps,
           _hover: { bg: "#545454", background: "rgba(84, 84, 84, 0.6)" },
           fontSize: ["sm","md","lg"], w: "full", ...
         })
         AcrylicBackgroundChakraProps = { backdropFilter:"blur(4px)",
           bgBlendMode:"exclusion", bg:"rgba(0, 0, 0, .4)" }
         breakpoints: sm 900px / md 1050px / lg 1450px */
      #${OVERLAY_ID} .pv-btn{
        display:inline-flex;align-items:center;justify-content:center;
        padding:.5rem;font-size:.875rem;font-weight:600;line-height:1.2;letter-spacing:.08em;
        color:#fff;font-family:inherit;cursor:pointer;
        background:rgba(0,0,0,.4);background-blend-mode:exclusion;
        -webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);
        border:3px solid black;border-radius:0;
        transition:background .2s ease,border-color .2s ease;
      }
      #${OVERLAY_ID} .pv-btn:hover:not(:disabled){background:rgba(84,84,84,.6)}
      #${OVERLAY_ID} .pv-btn:disabled{opacity:.4;cursor:not-allowed}
      @media (min-width:900px){#${OVERLAY_ID} .pv-btn{padding:.75rem;font-size:1rem}}
      @media (min-width:1450px){#${OVERLAY_ID} .pv-btn{padding:1.5rem;font-size:1.125rem}}

      /* ===== title screen ===== */
      /* Title: <Image2 width="auto" height="4em" src={miniblox} pos="fixed" left="1em" top="1em" zIndex="1" /> */
      #${OVERLAY_ID} .pv-logo{position:absolute;left:1em;top:1em;z-index:1;display:flex;align-items:center;gap:.25em}
      #${OVERLAY_ID} .pv-logo .pv-feather{color:#b6a0ff;font-size:1.8em}
      #${OVERLAY_ID} .pv-logo .pv-logo-img{height:4em;width:auto;display:block}
      #${OVERLAY_ID} .pv-ico{display:inline-flex;flex:0 0 auto;width:1em;height:1em;align-items:center;justify-content:center}
      #${OVERLAY_ID} .pv-ico svg{width:100%;height:100%}
      #${OVERLAY_ID} .pv-discord .pv-discord-img{height:2.5em;display:block}

      /* el HUD de debug y el minimapa van con su CSS inline LITERAL del bundle
         (bloques __miniHud e injectMinimap2D) — sin reglas propias aquí */
      #${OVERLAY_ID} .pv-nav{position:absolute;left:1em;top:50%;transform:translateY(-50%);display:flex;flex-direction:column;gap:.55em;z-index:3}
      /* TitleNav pasa w:"10em" h:"2.5em" al Button (inline props pisan el default) */
      #${OVERLAY_ID} .pv-nav .pv-btn{width:10em;height:2.5em}
      /* QuickLaunchButton: Box fixed bottom:1.5em left:50% + Button w:"10em" h:"5em"
         fontSize:["xl","2xl","3xl"] */
      #${OVERLAY_ID} .pv-play{position:absolute;left:50%;bottom:1.5em;transform:translateX(-50%);width:10em;height:5em;z-index:3;font-size:1.25rem}
      @media (min-width:900px){#${OVERLAY_ID} .pv-play{font-size:1.5rem}}
      @media (min-width:1450px){#${OVERLAY_ID} .pv-play{font-size:1.875rem}}
      #${OVERLAY_ID} .pv-play .pv-arrow{animation:moveIn 2s infinite}
      #${OVERLAY_ID} .pv-play .pv-play-label{margin:0 1em}
      @keyframes moveIn{0%,100%{margin:0 .5em}50%{margin:0 -.3em}}
      /* Sign In = Button$1 sin props de tamaño (lo dimensiona el padding) */
      #${OVERLAY_ID} .pv-signin{position:absolute;top:1em;right:1em;z-index:3}
      #${OVERLAY_ID} .pv-discord{position:absolute;left:.9em;bottom:3em;z-index:3;background:#5865F2;color:#fff;border:0;border-radius:10px;padding:.55em 1em;font-family:Arial,sans-serif;font-weight:bold;display:flex;flex-direction:column;align-items:center;gap:2px;cursor:pointer}
      #${OVERLAY_ID} .pv-discord .pv-join{font-size:.55em;letter-spacing:.12em}
      #${OVERLAY_ID} .pv-discord .pv-big{font-size:1.35em;letter-spacing:.03em}
      #${OVERLAY_ID} .pv-footer{position:absolute;bottom:0;left:0;right:0;z-index:3;font-size:12px;color:#cfc6da;text-shadow:1px 1px 0 #000;padding:.45em .9em;background:rgba(6,4,10,.55)}
      #${OVERLAY_ID} .pv-footer .pv-link{color:inherit;text-decoration:none;cursor:pointer}
      #${OVERLAY_ID} .pv-footer .pv-link:hover{text-decoration:underline}

      /* ===== pantallas internas ===== */
      #${OVERLAY_ID} .pv-page{max-width:60em;margin:0 auto;height:100%;display:flex;flex-direction:column;align-items:center;padding:3.2em 1.5em 1em;overflow-y:auto;background:rgba(5,3,9,.55)}
      #${OVERLAY_ID} .pv-page-head{width:100%;display:flex;gap:.6em;align-items:center;margin-bottom:1.2em;flex-wrap:wrap}
      #${OVERLAY_ID} .pv-page-head h1{font-size:1.55em;margin-right:auto}
      #${OVERLAY_ID} .pv-page-head .pv-btn{height:2.4em;padding:0 1em}
      #${OVERLAY_ID} .pv-section-title{width:100%;display:flex;align-items:center;gap:.5em;font-size:1.15em;margin:1em 0 .6em;color:#fff;text-shadow:1px 1px 0 #000}
      /* tarjetas de juego: réplica de ServerListItem
         (height 4em, borde 3px negro → blanco + scale al hover) */
      #${OVERLAY_ID} .pv-grid{width:100%;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.5em}
      #${OVERLAY_ID} .pv-card{position:relative;height:4em;width:100%;background-size:cover;background-position:center;background-repeat:no-repeat;border:3px solid #000;cursor:pointer;display:flex;align-items:center;font-size:1.05em;transition:scale .6s,border-color .12s}
      #${OVERLAY_ID} .pv-card:hover{border-color:#fff;scale:1.06;z-index:2}
      #${OVERLAY_ID} .pv-card .pv-name{background:rgba(0,0,0,.55);padding:.18em .55em;text-shadow:1px 1px 0 #000;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:80%}
      #${OVERLAY_ID} .pv-card .pv-players{position:absolute;right:.45em;top:50%;transform:translateY(-50%);background:rgba(0,0,0,.55);padding:.1em .45em;font-size:.8em}
      #${OVERLAY_ID} .pv-search-row{width:100%;display:flex;gap:.5em;margin-bottom:.8em}
      #${OVERLAY_ID} .pv-search{flex:1;height:2.5em;background:rgba(10,8,14,.85);border:1px solid rgba(255,255,255,.35);color:#fff;font-family:inherit;font-size:1em;padding:0 .8em;outline:none}
      #${OVERLAY_ID} .pv-search:focus{border-color:#fff}
      #${OVERLAY_ID} .pv-opt-grid{width:100%;display:grid;grid-template-columns:50% 50%;gap:.5em;justify-items:center}
      #${OVERLAY_ID} .pv-opt-grid .pv-btn{width:100%;height:2.6em;justify-content:center;font-size:.98em}
      #${OVERLAY_ID} .pv-connecting-msg{margin-top:40vh;font-size:1.5em;text-shadow:1px 1px 0 #000;text-align:center;padding:0 1em}

      @media (max-width:760px){
        #${OVERLAY_ID} .pv-grid{grid-template-columns:1fr}
        #${OVERLAY_ID} .pv-opt-grid{grid-template-columns:1fr}
        #${OVERLAY_ID} .pv-nav .pv-btn{width:8.6em}
      }
    `;
    return style;
  }

  /* ==================== HUD de debug + minimapa ====================
     COPIA LITERAL de los bloques inyectados del bundle original
     (__miniHud @11951307 e injectMinimap2D @11936980): mismos estilos
     inline, textos, prompts y lógica. Solo cambia el scope: game/player
     salen del juego real de miniblox vía pvGame() y las clases internas
     (Blocks/Materials/BlockPos/GameMode) van con guard typeof porque no
     existen fuera de su bundle */
  const pvMini = {
    hud: null, hudStyle: null, hudRaf: 0, hudTimer: 0,
    delta: 1000 / 60, last: 0, lt: 0, pObserver: null,
    mm: null, mmTimer: 0, mmListTimer: 0
  };

  function pvGame() {
    return W.miniblox || W.game || W.__MINIBLOX_GAME__ || null;
  }

  /* --- __miniHud literal --- */
  function mountDebugHud(container) {
    if (pvMini.hud) return;
    pvMini.hudStyle = document.createElement('style');
    pvMini.hudStyle.textContent =
      `@font-face{font-family:'Miniblox';src:url('${FONT_URL}') format('opentype');font-display:swap}` +
      `@font-face{font-family:'Miniblox-Regular';src:url('${FONT_URL}') format('opentype');font-display:swap}`;
    document.head.appendChild(pvMini.hudStyle);
    const hud = document.createElement('div');
    Object.assign(hud.style, {
      position: 'fixed',
      top: '8px',
      left: '8px',
      zIndex: 999999,
      color: '#fff',
      font: 'bold 11px "Miniblox",monospace',
      textShadow: '1px 1px 0 #000,-1px 1px 0 #000,1px -1px 0 #000,-1px -1px 0 #000',
      background: 'transparent',
      pointerEvents: 'none',
      lineHeight: '1.2',
      whiteSpace: 'pre'
    });
    container.appendChild(hud);
    pvMini.hud = hud;
    pvMini.delta = 1000 / 60;
    pvMini.last = 0;
    pvMini.lt = 0;
    const loop = t => {
      if (!pvMini.hud) return;
      if (!pvMini.last) pvMini.last = t;
      const d = t - pvMini.last; pvMini.last = t;
      pvMini.delta = pvMini.delta * 0.9 + d * 0.1;
      pvMini.hudRaf = requestAnimationFrame(loop);
    };
    const ram = () => performance.memory ? `${Math.round(performance.memory.usedJSHeapSize / 1048576)}/${Math.round(performance.memory.totalJSHeapSize / 1048576)} MB` : '???/??? MB';
    const ping = () => pvGame()?.ping ?? W.ws?.latency ?? W.socket?.ping ?? '?';
    const vram = () => {
      const r = W.renderer?.info || pvGame()?.renderer?.info || W.MasterRenderer?.renderer?.info;
      return r?.memory ? `${r.memory.textures ?? '?'} ${r.memory.geometries ?? '?'}` : '? ?';
    };
    const update = () => {
      if (!pvMini.hud) return;
      const [tex, geo] = vram().split(' ');
      pvMini.hud.textContent = `FPS ${Math.round(1000 / pvMini.delta)}\n RAM ${ram()}\n VRAM tex ${tex} geo ${geo}\n Ping ${ping()}ms\n CPU ${Math.round(Math.min(99, pvMini.lt / 10))}%\n GPU ${Math.round(pvMini.delta / 16.67 * 100)}%`;
      pvMini.lt = 0;
    };
    try {
      pvMini.pObserver = new PerformanceObserver(l => { for (const e of l.getEntries()) pvMini.lt += e.duration; });
      pvMini.pObserver.observe({ entryTypes: ['longtask'] });
    } catch (_) {}
    pvMini.hudRaf = requestAnimationFrame(loop);
    pvMini.hudTimer = setInterval(update, 1000);
    update();
  }

  function unmountDebugHud() {
    if (pvMini.hudRaf) cancelAnimationFrame(pvMini.hudRaf);
    if (pvMini.hudTimer) clearInterval(pvMini.hudTimer);
    try { pvMini.pObserver?.disconnect(); } catch (_) {}
    pvMini.hudRaf = 0; pvMini.hudTimer = 0; pvMini.pObserver = null;
    pvMini.hud?.remove(); pvMini.hud = null;
    pvMini.hudStyle?.remove(); pvMini.hudStyle = null;
  }

  /* --- injectMinimap2D literal --- */
  function mountMinimap(container) {
    if (pvMini.mm || container.querySelector('#minimap-container')) return;
    let minimapScale = 3;
    const updateIntervalMs = 250;
    const size = 200;
    const half = size / 2;
    const MAX_RANGE = 40;
    let waypoints = [];
    const WAYPOINT_COLORS = ['#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff', '#ff8800', '#ff0088'];
    let nextWaypointColor = 0;
    try {
      const saved = localStorage.getItem('minimap_waypoints');
      if (saved) waypoints = JSON.parse(saved);
    } catch {}
    const blockCache = new Map();
    let lastCacheCleanup = Date.now();
    const CACHE_LIFETIME = 2000;

    // ========== CREAR UI (estilos literales) ==========
    const mm = document.createElement('div');
    mm.id = 'minimap-container';
    mm.style.cssText = 'position:fixed;top:10px;right:10px;z-index:9999;font-family:Miniblox-Regular,sans-serif;user-select:none';
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    canvas.style.cssText = 'border:1px solid #888;background:rgba(0,0,0,0.25);image-rendering:pixelated;cursor:crosshair';
    const coords = document.createElement('div');
    coords.style.cssText = 'margin-top:6px;padding:2px 4px;background:rgba(0,0,0,0.3);color:#fff;font-size:12px';
    const waypointList = document.createElement('div');
    waypointList.style.cssText = 'margin-top:6px;max-height:150px;overflow-y:auto;background:rgba(0,0,0,0.3);padding:4px;font-size:11px';
    mm.appendChild(canvas);
    mm.appendChild(coords);
    mm.appendChild(waypointList);
    container.appendChild(mm);
    pvMini.mm = mm;
    const ctx = canvas.getContext('2d');

    function currentPlayer() {
      const g = pvGame();
      if (g?.player?.pos) return g.player;
      // en el título (sin partida) el jugador real está en 0,0,0 como en Pv
      return { id: 0, pos: { x: 0, y: 0, z: 0 }, rotationYaw: 0 };
    }

    // ========== GUARDAR WAYPOINTS ==========
    function saveWaypoints() {
      try { localStorage.setItem('minimap_waypoints', JSON.stringify(waypoints)); } catch {}
    }

    // ========== ACTUALIZAR LISTA DE WAYPOINTS ==========
    function updateWaypointList() {
      if (waypoints.length === 0) {
        waypointList.innerHTML = '<div style="color:#888;padding:4px">Sin waypoints (click derecho en mapa)</div>';
        return;
      }
      const pl = currentPlayer();
      waypointList.innerHTML = '';
      waypoints.forEach((wp, idx) => {
        const dist = pl ? Math.sqrt(Math.pow(wp.x - pl.pos.x, 2) + Math.pow(wp.z - pl.pos.z, 2)) : 0;
        const item = document.createElement('div');
        item.style.cssText = `padding:3px;margin:2px 0;background:rgba(0,0,0,0.4);border-left:3px solid ${wp.color};cursor:pointer;display:flex;justify-content:space-between;align-items:center`;
        item.innerHTML = `
          <span style="color:#fff">${wp.name}</span>
          <span style="color:#aaa;font-size:10px">${dist.toFixed(0)}m</span>
        `;
        item.onclick = () => { wp.highlight = Date.now(); };
        item.ondblclick = (e) => {
          e.stopPropagation();
          if (confirm(`¿Eliminar waypoint "${wp.name}"?`)) {
            waypoints.splice(idx, 1);
            saveWaypoints();
            updateWaypointList();
          }
        };
        waypointList.appendChild(item);
      });
    }

    // ========== CLICK DERECHO EN CANVAS = CREAR WAYPOINT ==========
    canvas.oncontextmenu = (e) => {
      e.preventDefault();
      const pl = currentPlayer();
      if (!pl) return;
      const rect = canvas.getBoundingClientRect();
      const canvasX = e.clientX - rect.left;
      const canvasY = e.clientY - rect.top;
      const dx = (canvasX - half) * minimapScale;
      const dz = (canvasY - half) * minimapScale;
      const worldX = Math.round(pl.pos.x + dx);
      const worldZ = Math.round(pl.pos.z + dz);
      const name = prompt('Nombre del waypoint:', `WP ${waypoints.length + 1}`);
      if (!name) return;
      const wp = {
        name: name,
        x: worldX,
        y: Math.round(pl.pos.y),
        z: worldZ,
        color: WAYPOINT_COLORS[nextWaypointColor % WAYPOINT_COLORS.length]
      };
      nextWaypointColor++;
      waypoints.push(wp);
      saveWaypoints();
      updateWaypointList();
    };

    // ========== FUNCIONES DE COLOR ==========
    function colorForBlock2D(block) {
      let name = (block && block.name) || "";
      if (!name) return "rgba(100,100,100,0.5)";
      name = name.toLowerCase();
      if ((typeof Blocks !== 'undefined' && block === Blocks.water) || name.includes("water")) return "rgba(0,150,255,0.6)";
      if (name.includes("lava")) return "rgba(255,80,0,0.7)";
      if (name.includes("grass")) return "rgba(0,255,0,0.7)";
      if (name.includes("stone")) return "rgba(150,150,150,0.8)";
      if (name.includes("dirt")) return "rgba(120,70,30,0.8)";
      if (name.includes("sand")) return "rgba(255,230,100,0.7)";
      if (name.includes("leaves")) return "rgba(40,160,40,0.8)";
      if (name.includes("log") || name.includes("wood")) return "rgba(100,70,40,0.8)";
      return "rgba(100,100,100,0.5)";
    }

    function drawDot(x, y, color, sizePx) {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x - sizePx / 2), Math.round(y - sizePx / 2), sizePx, sizePx);
    }

    function getBlockCached(x, y, z) {
      const key = `${x},${y},${z}`;
      if (blockCache.has(key)) return blockCache.get(key);
      try {
        const g = pvGame();
        if (!g?.world?.getBlockState) return null;
        const pos = typeof BlockPos !== 'undefined' ? new BlockPos(x, y, z) : { x, y, z };
        const block = g.world.getBlockState(pos).getBlock();
        blockCache.set(key, block);
        return block;
      } catch {
        return null;
      }
    }

    // ========== RENDER ==========
    const render = () => {
      try {
        if (typeof Options$1 !== 'undefined' && Options$1.minimap && !Options$1.minimap.value) {
          mm.style.display = 'none';
          return;
        }
        mm.style.display = 'block';
        const g = pvGame();
        const pl = currentPlayer();

        const now = Date.now();
        if (now - lastCacheCleanup > CACHE_LIFETIME) {
          blockCache.clear();
          lastCacheCleanup = now;
        }

        ctx.clearRect(0, 0, size, size);
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.fillRect(0, 0, size, size);

        const centerX = half;
        const centerY = half;
        const rangeBlocks = Math.min(MAX_RANGE, Math.floor(half * minimapScale));
        const sampleStep = Math.max(2, Math.floor(minimapScale));
        const baseX = Math.floor(pl.pos.x);
        const baseZ = Math.floor(pl.pos.z);
        const baseY = Math.floor(pl.pos.y);

        // Dibujar bloques
        for (let dz = -rangeBlocks; dz <= rangeBlocks; dz += sampleStep) {
          for (let dx = -rangeBlocks; dx <= rangeBlocks; dx += sampleStep) {
            const worldX = baseX + dx;
            const worldZ = baseZ + dz;
            const sx = centerX + dx / minimapScale;
            const sy = centerY + dz / minimapScale;
            const block = getBlockCached(worldX, baseY, worldZ);
            if (block && (typeof Materials === 'undefined' || block.material !== Materials.air)) {
              drawDot(sx, sy, colorForBlock2D(block), 1);
            }
          }
        }

        // Dibujar waypoints
        waypoints.forEach(wp => {
          const dx = wp.x - pl.pos.x;
          const dz = wp.z - pl.pos.z;
          const sx = centerX + dx / minimapScale;
          const sy = centerY + dz / minimapScale;
          ctx.strokeStyle = wp.color + '40';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(centerX, centerY);
          ctx.lineTo(sx, sy);
          ctx.stroke();
          ctx.fillStyle = wp.color;
          ctx.beginPath();
          ctx.moveTo(sx, sy - 6);
          ctx.lineTo(sx - 4, sy + 2);
          ctx.lineTo(sx + 4, sy + 2);
          ctx.closePath();
          ctx.fill();
          if (wp.highlight && now - wp.highlight < 2000) {
            const pulse = Math.sin((now - wp.highlight) / 100) * 0.5 + 0.5;
            ctx.strokeStyle = wp.color;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(sx, sy, 8 + pulse * 4, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.fillStyle = '#fff';
          ctx.font = '10px Miniblox-Regular, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(wp.name, sx, sy + 12);
        });

        // Dibujar jugadores
        try {
          if (g?.world?.playersIterator) {
            for (const p of g.world.playersIterator()) {
              if (!p || p.id === pl.id) continue;
              const dx = p.pos.x - pl.pos.x;
              const dz = p.pos.z - pl.pos.z;
              if (Math.abs(dx) > rangeBlocks || Math.abs(dz) > rangeBlocks) continue;
              const sx = centerX + dx / minimapScale;
              const sy = centerY + dz / minimapScale;
              let color = '#3498db';
              try {
                if (typeof GameMode !== 'undefined') {
                  if (p.mode === GameMode.SPECTATOR) color = '#95a5a6';
                  else if (p.mode === GameMode.CREATIVE) color = '#00ffff';
                }
              } catch {}
              drawDot(sx, sy, color, 3);
            }
          }
        } catch {}

        // Dibujar mobs
        try {
          let entityCount = 0;
          const entities = g?.world?.entities?.values?.() ?? [];
          for (const e of entities) {
            if (entityCount++ > 50) break;
            if (!e?.pos || e?.isPlayer) continue;
            const dx = e.pos.x - pl.pos.x;
            const dz = e.pos.z - pl.pos.z;
            if (Math.abs(dx) > rangeBlocks || Math.abs(dz) > rangeBlocks) continue;
            const sx = centerX + dx / minimapScale;
            const sy = centerY + dz / minimapScale;
            drawDot(sx, sy, '#e67e22', 2);
          }
        } catch {}

        // Jugador centrado
        ctx.fillStyle = '#e74c3c';
        ctx.beginPath();
        ctx.arc(centerX, centerY, 3, 0, Math.PI * 2);
        ctx.fill();

        // Dirección del jugador
        try {
          const yaw = (pl.rotationYaw || 0) * Math.PI / 180;
          ctx.strokeStyle = '#e74c3c';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(centerX, centerY);
          ctx.lineTo(centerX + Math.sin(yaw) * 8, centerY - Math.cos(yaw) * 8);
          ctx.stroke();
        } catch {}

        coords.textContent = `x: ${pl.pos.x.toFixed(1)}  y: ${pl.pos.y.toFixed(1)}  z: ${pl.pos.z.toFixed(1)}`;
      } catch (err) {}
    };

    pvMini.mmTimer = setInterval(render, updateIntervalMs);
    updateWaypointList();
    pvMini.mmListTimer = setInterval(updateWaypointList, 1000);
    render();
  }

  function unmountMinimap() {
    if (pvMini.mmTimer) clearInterval(pvMini.mmTimer);
    if (pvMini.mmListTimer) clearInterval(pvMini.mmListTimer);
    pvMini.mmTimer = 0; pvMini.mmListTimer = 0;
    pvMini.mm?.remove(); pvMini.mm = null;
  }

  /* ==================== detección del home ====================
     misma idea que MF_MenuHub: solo el home de verdad (ruta '/' con el
     layout de 3 paneles del sitio vivo). en partida el layout desaparece
     y el overlay se apaga solo, sin pelear con nadie */
  function findHomeLayout(root) {
    for (const shell of root.children || []) {
      if (shell.children.length !== 3) continue;
      const panels = [...shell.children];
      const center = panels.find(panel => panel.querySelectorAll('a[href^="/game/"]').length >= 2);
      if (!center || center.querySelectorAll('[role="button"],button').length < 3) continue;
      const nav = panels.find(panel => panel !== center && panel.querySelectorAll('button').length >= 5);
      const right = panels.find(panel => panel !== center && panel !== nav && panel.querySelector('button'));
      if (!nav || !right) continue;
      return { nav, center, right };
    }
    return null;
  }

  function isTitleUsable() {
    if (location.pathname !== '/' && location.pathname !== '/index.html') return false;
    const react = document.getElementById('react');
    if (!react) return false;
    return !!findHomeLayout(react);
  }

  /* ==================== join real ====================
     la instancia Game del sitio se lee SOLO LECTURA desde la fiber de react
     (mismo camino que FpsBoost usa para los gráficos). a diferencia del resto
     de los módulos NO exigimos player/world: en el home todavía no existen y
     lo que necesitamos es el par queue()/connect() del GameContext */
  function isGameHandle(candidate) {
    return !!(candidate &&
      typeof candidate.queue === 'function' &&
      typeof candidate.connect === 'function' &&
      typeof candidate.inGame === 'function');
  }

  function findGameHandle() {
    for (const candidate of [W.miniblox, W.__MINIBLOX_GAME__]) {
      if (isGameHandle(candidate)) return candidate;
    }
    try {
      const react = document.querySelector('#react');
      if (!react) return null;
      for (const value of Object.values(react)) {
        const game = value?.updateQueue?.baseState?.element?.props?.game;
        if (isGameHandle(game)) return game;
      }
    } catch (_) {}
    return null;
  }

  function clearJoinWatchdog() {
    if (state.joinWatchdog) { clearTimeout(state.joinWatchdog); state.joinWatchdog = 0; }
  }

  function joinGame(game) {
    const join = game.join || {};
    if (join.queue) {
      const handle = findGameHandle();
      if (handle) {
        try {
          handle.queue(join.queue, join.config);
          // el sitio se lleva la partida él solo: navega a /connecting/... y el
          // watcher de ruta esconde el overlay. perro guardián por si la llamada
          // no llega a navegar (site nuevo, lo que sea): quicklaunch nativo
          clearJoinWatchdog();
          state.joinWatchdog = setTimeout(() => {
            state.joinWatchdog = 0;
            if (state.enabled && !state.destroyed && isTitleUsable() && !state.panelPeek) {
              try { location.assign('/quicklaunch'); } catch (_) {}
            }
          }, 4000);
          return;
        } catch (_) {}
      }
      // sin instancia de Game visible desde MAIN: en vez de piratear nada,
      // ruta nativa de siempre (el quicklaunch del sitio hace el mismo queue)
      try { location.assign('/quicklaunch'); } catch (_) {}
      return;
    }
    // sandbox: modal de servers/crear mundo = estado de React, desde MAIN no
    // se puede disparar sin ser intrusivos → quicklaunch nativo y a correr
    try { location.assign(join.route || '/quicklaunch'); } catch (_) {}
  }

  /* ==================== overlay ==================== */
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function navButton(label, icon, opts = {}) {
    const button = el('button', 'pv-btn');
    button.type = 'button';
    if (opts.disabled) button.disabled = true;
    if (opts.nav) button.dataset.nav = opts.nav;
    else if (opts.action) button.addEventListener('click', opts.action);
    const ico = el('span', 'pv-ico');
    ico.innerHTML = iconSvg(icon);
    // TitleNav: <Button><FaCog/><Text ml="0.5em">label</Text></Button>
    const text = el('span', 'pv-nav-label');
    text.style.marginLeft = '0.5em';
    text.textContent = label;
    button.append(ico, text);
    return button;
  }

  function buildCard(game) {
    const card = el('div', 'pv-card');
    card.dataset.game = game.id;
    card.title = game.desc;
    const url = pvAsset(game.img);
    if (url) card.style.backgroundImage = `url("${url}")`;
    else card.style.backgroundColor = game.color;   // sin getURL: color sólido del catálogo
    card.append(el('span', 'pv-name', game.name), el('span', 'pv-players', String(game.players)));
    card.addEventListener('click', () => onCardClick(game));
    return card;
  }

  function renderGrids(filter = '') {
    if (!state.root) return;
    const f = String(filter || '').trim().toLowerCase();
    const match = g => !f || g.name.toLowerCase().includes(f) || g.desc.toLowerCase().includes(f);
    const minigames = state.root.querySelector('#pv-grid-minigames');
    const sandbox = state.root.querySelector('#pv-grid-sandbox');
    if (minigames) {
      minigames.replaceChildren(...MINIGAMES.filter(match).map(buildCard));
    }
    if (sandbox) {
      sandbox.replaceChildren(...SANDBOX.filter(match).map(buildCard));
    }
  }

  function showScreen(name) {
    state.screen = name;
    if (name !== 'connecting') clearJoinWatchdog();
    for (const screen of state.root?.querySelectorAll('.pv-screen') || []) {
      screen.classList.toggle('pv-active', screen.dataset.screen === name);
    }
  }

  function onCardClick(game) {
    const msg = state.root?.querySelector('#pv-connecting-msg');
    if (msg) msg.textContent = `Connecting to ${game.name}... (Attempt 1)`;
    showScreen('connecting');
    joinGame(game);
  }

  // Settings del sidebar: aparta el overlay y abre el panel de MiniFeather
  // (mismo CustomEvent que ya usa el botón MODS del rail de MF_MenuHub)
  function openMiniFeatherPanel() {
    state.panelPeek = true;
    state.peekTicks = 0;
    syncRoute();
    try { document.dispatchEvent(new CustomEvent('minifeather:open-panel')); } catch (_) {}
  }

  function buildOverlay() {
    const root = el('div');
    root.id = OVERLAY_ID;
    // como MenuHub: el repintado i18n del sitio no debe tocar este overlay
    root.setAttribute('data-mf-i18n-skip', 'true');

    // Title: <Image2 src={title} pos="fixed" top="0" left="0" width="100vw"
    // height="100vh" objectFit="cover" /> — title = "/assets/default-DKNlYibk.png"
    const bg = document.createElement('img');
    bg.className = 'pv-bg';
    bg.alt = '';
    bg.src = pvAsset('default-DKNlYibk.png');
    root.append(bg);

    /* ---- title screen ---- */
    const title = el('div', 'pv-screen pv-active');
    title.dataset.screen = 'title';
    const logo = el('div', 'pv-logo');
    const logoUrl = pvAsset('miniblox-Dj36hMhG.png');
    if (logoUrl) {
      const img = document.createElement('img');
      img.className = 'pv-logo-img';
      img.src = logoUrl;
      img.alt = 'Miniblox';
      logo.append(img);
    } else {
      // userscript sin getURL: fallback a texto
      logo.append(document.createTextNode('MINIBLOX '), el('span', 'pv-feather', '❦'));
    }
    const nav = el('div', 'pv-nav');
    nav.append(
      navButton('Settings', 'cog', { action: openMiniFeatherPanel }),
      navButton('Friends', 'users', { disabled: true }),
      navButton('Party', 'party', { disabled: true }),
      navButton('Shop', 'cart', { disabled: true }),
      navButton('Rankings', 'leaderboard', { nav: 'rankings' }),
      navButton('Contact', 'phone', { disabled: true })
    );
    const play = el('button', 'pv-btn pv-play');
    play.type = 'button';
    play.dataset.nav = 'games';
    // children literales del QuickLaunchButton: ">>" (moveIn) + Play margin 0 1em + "<<" (moveIn)
    play.append(el('span', 'pv-arrow', '>>'), el('span', 'pv-play-label', 'Play'), el('span', 'pv-arrow', '<<'));
    const signin = el('button', 'pv-btn pv-signin');
    signin.type = 'button';
    signin.textContent = 'Sign In';   // decorativo, como en el juego sin login
    const discord = el('div', 'pv-discord');
    const discUrl = pvAsset('join-discord-73c5Y2Jf.png');
    if (discUrl) {
      const img = document.createElement('img');
      img.className = 'pv-discord-img';
      img.src = discUrl;
      img.alt = 'Join our Discord';
      discord.append(img);
    } else {
      discord.append(el('span', 'pv-join', 'JOIN OUR'), el('span', 'pv-big', 'DISCORD'));
    }
    const footer = el('div', 'pv-footer');
    footer.append('Miniblox v3.41.38 | ');
    for (const label of ['Privacy', 'Terms', 'Partner Sites', 'Cookies', 'Game Rules', 'How to Play']) {
      const link = el('span', 'pv-link', label);
      footer.append(link, ' | ');
    }
    footer.removeChild(footer.lastChild);   // sobra el separador final
    title.append(logo, nav, play, signin, discord, footer);

    /* ---- buscador de juegos ---- */
    const games = el('div', 'pv-screen');
    games.dataset.screen = 'games';
    const page = el('div', 'pv-page');
    const head = el('div', 'pv-page-head');
    const back = el('button', 'pv-btn');
    back.type = 'button';
    back.dataset.nav = 'title';
    back.textContent = 'Back';
    const direct = el('button', 'pv-btn');
    direct.type = 'button';
    direct.textContent = 'Direct Connect';
    // el sitio tiene la ruta nativa real (caso 1 del QuickLaunchButton del bundle)
    direct.addEventListener('click', () => {
      try { location.assign('/direct_connect'); } catch (_) {}
    });
    head.append(back, el('h1', null, 'Play'), direct);
    const searchRow = el('div', 'pv-search-row');
    const search = el('input', 'pv-search');
    search.id = 'pv-game-search';
    search.type = 'text';
    search.placeholder = 'Search games...';
    search.addEventListener('input', e => renderGrids(e.target.value));
    searchRow.append(search);
    const gridMinigames = el('div', 'pv-grid');
    gridMinigames.id = 'pv-grid-minigames';
    const gridSandbox = el('div', 'pv-grid');
    gridSandbox.id = 'pv-grid-sandbox';
    page.append(
      head, searchRow,
      el('div', 'pv-section-title', '🎮 Minigames'),
      gridMinigames,
      el('div', 'pv-section-title', '🌍 Sandbox'),
      gridSandbox
    );
    games.append(page);

    /* ---- rankings (placeholder fiel del title real) ---- */
    const rankings = el('div', 'pv-screen');
    rankings.dataset.screen = 'rankings';
    const rankPage = el('div', 'pv-page');
    const rankHead = el('div', 'pv-page-head');
    const rankBack = el('button', 'pv-btn');
    rankBack.type = 'button';
    rankBack.dataset.nav = 'title';
    rankBack.textContent = 'Back';
    rankHead.append(rankBack, el('h1', null, 'Leaderboards'));
    const tabs = el('div', 'pv-opt-grid');
    tabs.id = 'pv-rankings-tabs';
    for (const tab of RANKINGS_TABS) {
      const btn = el('button', 'pv-btn', tab);
      btn.type = 'button';
      tabs.append(btn);
    }
    rankPage.append(rankHead, tabs);
    rankings.append(rankPage);

    /* ---- connecting ---- */
    const connecting = el('div', 'pv-screen');
    connecting.dataset.screen = 'connecting';
    const msg = el('div', 'pv-connecting-msg');
    msg.id = 'pv-connecting-msg';
    msg.textContent = 'Connecting... (Attempt 1)';
    connecting.append(msg);

    root.append(title, games, rankings, connecting);

    // navegación por delegación (data-nav), como la réplica
    root.addEventListener('click', event => {
      const target = event.target.closest?.('[data-nav]');
      if (target) showScreen(target.dataset.nav);
    });

    // HUD de debug + minimapa: bloques literales del bundle (__miniHud /
    // injectMinimap2D), montados como hijos del overlay
    mountDebugHud(root);
    mountMinimap(root);

    renderGrids();
    return root;
  }

  /* ==================== sync de ruta ====================
     overlay visible SOLO en el home real; fuera de ahí se esconde y quita
     el cover. MenuHub puede estar encendido a la vez: no tocamos sus clases
     y el overlay vive por encima (z 2147483000 > su z 6), nadie pelea */
  function syncRoute() {
    if (!state.enabled || state.destroyed) return;
    const react = document.getElementById('react');
    const want = !state.panelPeek && isTitleUsable();
    if (want) {
      if (!state.root?.isConnected) {
        state.root = buildOverlay();
        (document.body || document.documentElement).appendChild(state.root);
        showScreen(state.screen || 'title');
      }
      state.root.style.display = 'block';
      try { react?.classList.add(COVER_CLASS); } catch (_) {}
    } else {
      if (state.root) {
        state.root.style.display = 'none';
      }
      try { react?.classList.remove(COVER_CLASS); } catch (_) {}
    }
    // peek del panel: mientras #mf-gui esté abierto el overlay queda apartado;
    // cuando el usuario lo cierra (display none / opacity 0 / unload), vuelve
    if (state.panelPeek) {
      const gui = document.getElementById('mf-gui');
      const guiOpen = !!gui && gui.style.display === 'block' && gui.style.opacity !== '0';
      if (guiOpen) state.peekTicks = 0;
      else if (++state.peekTicks >= 2) {
        state.panelPeek = false;
        state.peekTicks = 0;
        syncRoute();
      }
    }
  }

  function scheduleSync() {
    if (!state.enabled || state.destroyed || state.timer) return;
    state.timer = setTimeout(() => {
      state.timer = 0;
      syncRoute();
    }, 400);
  }

  function onKeydown(event) {
    if (event.key !== 'Escape' || !state.enabled || state.destroyed) return;
    // nada de secuestrar Esc en partida o con el panel de MiniFeather abierto
    if (!isTitleUsable() || state.panelPeek) return;
    if (state.screen !== 'title') {
      event.stopPropagation();
      showScreen('title');
    }
  }

  function setEnabled(value) {
    const next = !!value;
    if (next && MF_EXP_TIER.locked()) {
      try { console.info('[pvtitle] bloqueado: módulo EXP (requiere rango tester)'); } catch (_) {}
      return;
    }
    if (state.enabled === next || state.destroyed) return;
    state.enabled = next;
    if (next) {
      state.style = makeStyle();
      (document.head || document.documentElement).appendChild(state.style);
      state.timer = 0;
      W.addEventListener('popstate', scheduleSync);
      W.addEventListener('hashchange', scheduleSync);
      document.addEventListener('keydown', onKeydown, true);
      // watcher barato de ruta: el overlay solo tiene sentido en el home y el
      // sitio navega en SPA (queue, direct connect...) sin avisar por eventos
      if (!state.routeTimer) {
        state.routeTimer = setInterval(scheduleSync, 400);
      }
      syncRoute();
    } else {
      clearJoinWatchdog();
      if (state.routeTimer) { clearInterval(state.routeTimer); state.routeTimer = 0; }
      if (state.timer) { clearTimeout(state.timer); state.timer = 0; }
      unmountDebugHud();
      unmountMinimap();
      W.removeEventListener('popstate', scheduleSync);
      W.removeEventListener('hashchange', scheduleSync);
      document.removeEventListener('keydown', onKeydown, true);
      state.root?.remove();
      state.root = null;
      state.screen = 'title';
      state.panelPeek = false;
      state.peekTicks = 0;
      // restaurar la UI nativa SIEMPRE, incluso si el overlay nunca llegó a verse
      try { document.getElementById('react')?.classList.remove(COVER_CLASS); } catch (_) {}
      state.style?.remove();
      state.style = null;
    }
  }

  function onConfig(event) {
    let detail = event?.detail;
    if (typeof detail === 'string') {
      try { detail = JSON.parse(detail); } catch (_) { detail = {}; }
    }
    setEnabled(!!detail?.enabled);
  }

  document.addEventListener(EVENT_NAME, onConfig);

  W.MF_PvTitle = Object.freeze({
    setEnabled,
    get enabled() { return state.enabled; }
  });

  function destroyScope() {
    if (state.destroyed) return;
    // setEnabled ANTES de marcar destroyed: setEnabled se corta si destroyed
    // ya está puesto y dejaría el overlay montado (descubierto con el smoke)
    setEnabled(false);
    state.destroyed = true;
    document.removeEventListener(EVENT_NAME, onConfig);
    if (W.__MF_PVTITLE_SCOPE__?.destroy === destroyScope) delete W.__MF_PVTITLE_SCOPE__;
  }

  W.__MF_PVTITLE_SCOPE__ = { destroy: destroyScope };
})();
