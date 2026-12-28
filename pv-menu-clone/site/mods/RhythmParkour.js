(function() {
    console.log("[RhythmParkour] Mod Loaded. Waiting for local game start...");

    let fileInput = null;
    let playing = false;
    let audioCtx = null;
    let audioSource = null;
    let beats = [];
    let curTime = 0;
    let startTime = 0;
    let score = 0;
    let combo = 0;
    let selectedFile = null;
    let menuVisible = false;
    let menuCreated = false;
    
    const BLOCK_AIR = 0;
    const BLOCK_STONE = 1;
    const BLOCK_GLOWSTONE = 89;
    const BLOCK_SLAB = 44;
    
    const PRELOAD_DIR = 1;
    const LANE_W = 3;
    const LOOK_AHEAD = 60;
    const FALL_SPEED = 32;
    let spawnedEntities = [];

    // Crear menú estilo TitanAndTiny (pantalla completa)
    function createMenu() {
        if (document.getElementById('rp-menu-panel')) return;
        
        const panel = document.createElement('div');
        panel.id = 'rp-menu-panel';
        panel.style.cssText = `
            position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
            background: rgba(0, 0, 0, 0.9); 
            display: none; z-index: 2147483647; 
            flex-direction: column; align-items: center; justify-content: center;
            font-family: 'Faithful', sans-serif; color: white;
        `;
        
        const btnStyle = `
            padding: 12px 24px; cursor: pointer; margin: 8px;
            background: #222; color: white; border: 2px solid #4ade80; 
            font-family: 'Faithful', sans-serif; font-size: 18px;
            text-shadow: 1px 1px 0 #000; box-shadow: 0 4px 0 #000;
            border-radius: 5px; transition: all 0.1s;
        `;
        
        panel.innerHTML = `
            <h2 style="font-size: 42px; margin-bottom: 20px; text-shadow: 3px 3px 0 #000; color: #4ade80;">🎵 RHYTHM PARKOUR 🎵</h2>
            
            <div style="background: rgba(255,255,255,0.05); padding: 25px; border-radius: 10px; border: 2px solid #4ade80; text-align: center; max-width: 500px;">
                <div style="margin-bottom: 15px;">
                    <label style="display: block; margin-bottom: 8px; color: #aaa; font-size: 16px;">Selecciona tu música MP3</label>
                    <input type="file" id="rp-file-input" accept="audio/*" style="
                        padding: 8px; background: #222; border: 2px solid #555; color: white; 
                        font-family: inherit; border-radius: 5px; cursor: pointer; width: 100%; box-sizing: border-box;
                    ">
                </div>
                
                <div id="rp-selected-file" style="color: #4ade80; margin-bottom: 15px; font-size: 14px; min-height: 18px;"></div>
                
                <button id="rp-start-btn" style="${btnStyle} background: #4ade80; color: black; font-weight: bold; width: 100%;">
                    ▶ START GAME
                </button>
            </div>
            
            <div style="margin-top: 20px; font-size: 13px; color: #888; text-align: center; line-height: 1.5;">
                <p><b>Cómo jugar:</b> Salta bloques AZULES | Agáchate bajo AMARILLOS</p>
                <p style="font-size: 11px; margin-top: 10px;">Presiona <b>M</b> para abrir/cerrar este menú</p>
            </div>
            
            <button id="rp-close-btn" style="${btnStyle} margin-top: 20px; font-size: 14px; padding: 8px 16px;">
                ✕ Cerrar
            </button>
        `;
        
        document.body.appendChild(panel);
        menuCreated = true;
        
        // Event listeners
        fileInput = document.getElementById('rp-file-input');
        const selectedFileDisplay = document.getElementById('rp-selected-file');
        
        fileInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                selectedFile = e.target.files[0];
                selectedFileDisplay.textContent = `🎵 ${selectedFile.name}`;
            }
        });
        
        const startBtn = document.getElementById('rp-start-btn');
        startBtn.addEventListener('click', async () => {
            if (!selectedFile) {
                selectedFileDisplay.textContent = '❌ Primero selecciona un archivo MP3';
                selectedFileDisplay.style.color = '#ef4444';
                setTimeout(() => {
                    selectedFileDisplay.style.color = '#4ade80';
                }, 2000);
                return;
            }
            
            // Cerrar menú y empezar juego
            toggleMenu();
            
            try {
                await analyzeAudioAndStart(selectedFile);
            } catch(err) {
                console.error(err);
            }
        });
        
        const closeBtn = document.getElementById('rp-close-btn');
        closeBtn.addEventListener('click', () => {
            toggleMenu();
        });
    }
    
    function toggleMenu() {
        const panel = document.getElementById('rp-menu-panel');
        if (!panel) {
            createMenu();
            setTimeout(() => toggleMenu(), 100);
            return;
        }
        menuVisible = !menuVisible;
        panel.style.display = menuVisible ? 'flex' : 'none';
    }

    async function analyzeAudioAndStart(file) {
        audioCtx = new AudioContext();
        const ab = await file.arrayBuffer();
        const buffer = await audioCtx.decodeAudioData(ab);
        const raw = buffer.getChannelData(0);
        const sr = buffer.sampleRate;
        const duration = buffer.duration;

        const winSize = Math.floor(sr * 0.04);
        const hop = Math.floor(winSize / 2);
        const energies = [];
        
        for (let i = 0; i < raw.length - winSize; i += hop) {
            let e = 0;
            for (let j = 0; j < winSize; j++) e += raw[i + j] * raw[i + j];
            energies.push(e / winSize);
        }

        const maxE = Math.max(...energies, 0.0001);
        for (let i = 0; i < energies.length; i++) energies[i] /= maxE;

        beats = [];
        const hist = 43;
        const minInt = 0.22;
        let lastT = -1;

        for (let i = hist; i < energies.length - 1; i++) {
            const t = (i * hop) / sr;
            if (t < 0.5 || t > duration - 0.5) continue;
            if (t - lastT < minInt) continue;

            let avg = 0;
            for (let j = i - hist; j < i; j++) avg += energies[j];
            avg /= hist;

            const thresh = avg * 1.5 + 0.06;
            if (energies[i] > thresh && energies[i] > energies[i - 1] && energies[i] >= energies[i + 1]) {
                const strength = Math.min(energies[i], 1);
                const h_rnd = Math.abs(Math.sin(t * 12345.6789) * 10000);
                const r = h_rnd - Math.floor(h_rnd);

                let type;
                if (r < 0.45) type = 'jump';
                else if (r < 0.72) type = 'duck';
                else type = 'platform';

                const lh = Math.abs(Math.sin(t * 7.31) * 1000);
                const lane = type === 'duck' ? 0 : Math.floor((lh - Math.floor(lh)) * 3) - 1;

                beats.push({ time: t, strength, type, lane, scored: false, passed: false });
                lastT = t;
            }
        }

        teleportPlayerToTrack();

        audioSource = audioCtx.createBufferSource();
        audioSource.buffer = buffer;
        audioSource.connect(audioCtx.destination);
        
        for(let i = 3; i > 0; i--) {
            if (window.h && h.chat) h.chat.addChat({text: `§eStarting in ${i}...`});
            await new Promise(r => setTimeout(r, 1000));
        }
        
        audioSource.start(0);
        startTime = audioCtx.currentTime;
        playing = true;
        
        requestAnimationFrame(gameLoop);
    }

    function teleportPlayerToTrack() {
        if (!window.h || !h.pos) return;
        h.pos.set(0, 150, 0);
        const yBase = 149;
        for (let dx = -4; dx <= 4; dx++) {
            for (let dz = -5; dz <= LOOK_AHEAD; dz++) {
                h.world.setBlock(dx, yBase, dz, BLOCK_STONE);
                h.world.setBlock(dx, yBase + 1, dz, dx === -4 || dx === 4 ? BLOCK_GLOWSTONE : 0);
            }
        }
    }

    function getPlayerAction() {
        if (!window.h) return 'idle';
        if (h.onGround && h.input && h.input.keys && h.input.keys['Space']) return 'jump';
        if (!h.onGround && h.pos.y > 150.8) return 'jump_air';
        try { if (h.isSneaking) return 'duck'; } catch(e){}
        if (h.input && h.input.keys && h.input.keys['ShiftLeft']) return 'duck';
        return 'idle';
    }

    function gameLoop() {
        if (!playing || !window.h) return;
        curTime = audioCtx.currentTime - startTime;
        
        for (let i = 0; i < beats.length; i++) {
            const b = beats[i];
            const td = b.time - curTime;
            
            if (td < 0.25 && td > -0.25 && !b.scored) {
                const px = h.pos.x;
                const distLane = Math.abs(px - b.lane * LANE_W);
                const inLane = distLane < 1.5;
                const action = getPlayerAction();
                let hit = false;
                
                if (b.type === 'jump') {
                    if (action === 'jump_air' || !inLane) hit = true;
                } else if (b.type === 'duck') {
                    if (action === 'duck') hit = true; 
                } else if (b.type === 'platform') {
                    if ((action === 'idle' || action === 'jump_air') && inLane) hit = true;
                }
                
                if (hit) {
                    b.scored = true;
                    combo++;
                    score += (Math.abs(td) < 0.1 ? 100 : 50) * (1 + (combo*0.05));
                    if (window.h && h.chat) h.chat.addChat({text: `§a+ PERFECT! (${b.type})`});
                }
            }
            
            if (td < -0.3 && !b.scored && !b.passed) {
                b.passed = true;
                combo = 0;
                if (window.h && h.chat) h.chat.addChat({text: `§cCRASH! Missed ${b.type}`});
            }
        }
        requestAnimationFrame(gameLoop);
    }
    
    // Tecla M para abrir/cerrar menú
    document.addEventListener('keydown', (e) => {
        if (e.key === 'm' || e.key === 'M') {
            toggleMenu();
        }
    });
    
    // Inyectar botón en el menú de opciones (estilo TitanAndTiny)
    function injectSettingsButton() {
        const settingsPanel = document.querySelector('[class*="Settings"], [id*="settings"], .settings-panel, #settings-menu');
        if (!settingsPanel) return;
        
        // Buscar contenedor de botones
        let targetContainer = settingsPanel.querySelector('button')?.parentElement || settingsPanel;
        
        // Evitar duplicados
        if (document.getElementById('rp-settings-btn')) return;
        
        const btn = document.createElement('button');
        btn.id = 'rp-settings-btn';
        btn.textContent = '🎵 Rhythm Parkour';
        btn.style.cssText = `
            padding: 10px 20px; margin: 5px; cursor: pointer;
            background: #222; color: #4ade80; border: 2px solid #4ade80;
            font-family: 'Faithful', sans-serif; font-size: 16px;
            text-shadow: 1px 1px 0 #000; box-shadow: 0 3px 0 #000;
            border-radius: 5px; transition: all 0.1s;
        `;
        
        btn.onmousedown = () => { 
            btn.style.transform = 'translateY(3px)'; 
            btn.style.boxShadow = '0 0 0 #000'; 
        };
        btn.onmouseup = () => { 
            btn.style.transform = 'translateY(0)'; 
            btn.style.boxShadow = '0 3px 0 #000'; 
        };
        btn.onmouseout = () => { 
            btn.style.transform = 'translateY(0)'; 
            btn.style.boxShadow = '0 3px 0 #000'; 
        };
        
        btn.onclick = () => {
            toggleMenu();
        };
        
        targetContainer.appendChild(btn);
        console.log('[RhythmParkour] Botón inyectado en menú de opciones');
    }
    
    // Crear menú cuando el juego esté listo
    const initInterval = setInterval(() => {
        if (localStorage.getItem("PV_RHYTHM_MODE") === "1" && window.h && h.world) {
            createMenu();
            // Intentar inyectar botón periódicamente
            setInterval(injectSettingsButton, 1000);
            clearInterval(initInterval);
        }
    }, 1000);
})();
