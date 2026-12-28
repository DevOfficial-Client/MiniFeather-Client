// FPS Boost - Desactivar mods pesados automáticamente si FPS es bajo
(function() {
    'use strict';
    
    const FPS_BOOST = {
        minFPS: 15,
        checkInterval: 3000,
        heavyMods: ['SkinLayers', 'ItemPhysics', 'Eyeless Fresh Moves', 'AdvancedEMF'],
        
        init() {
            console.log('[FPSBoost] Iniciando monitor de rendimiento...');
            this.monitorFPS();
        },
        
        monitorFPS() {
            let frames = 0;
            let lastTime = performance.now();
            
            const check = () => {
                frames++;
                const now = performance.now();
                const elapsed = now - lastTime;
                
                if (elapsed >= 1000) {
                    const fps = Math.round((frames * 1000) / elapsed);
                    console.log(`[FPSBoost] FPS actual: ${fps}`);
                    
                    if (fps < this.minFPS) {
                        this.optimizePerformance();
                    }
                    
                    frames = 0;
                    lastTime = now;
                }
                
                requestAnimationFrame(check);
            };
            
            requestAnimationFrame(check);
        },
        
        optimizePerformance() {
            console.warn('[FPSBoost] FPS bajo detectado! Aplicando optimizaciones...');
            
            // 1. Reducir calidad de sombras si existe Three.js
            if (typeof THREE !== 'undefined') {
                THREE.WebGLRenderer.prototype.shadowMap.enabled = false;
                console.log('[FPSBoost] Sombras desactivadas');
            }
            
            // 2. Desactivar mods pesados interceptando su carga
            const originalFetch = window.fetch;
            window.fetch = function(...args) {
                const url = args[0]?.toString() || '';
                if (url.includes('SkinLayers') || url.includes('ItemPhysics') || url.includes('Eyeless')) {
                    console.log('[FPSBoost] Bloqueando carga de mod pesado:', url);
                    return Promise.resolve(new Response('', { status: 200 }));
                }
                return originalFetch.apply(this, args);
            };
            
            // 3. Limitar render distance del juego
            const g = window.game || globalThis.game;
            if (g && g.world && g.world.renderDistance) {
                g.world.renderDistance = Math.min(g.world.renderDistance, 4);
                console.log('[FPSBoost] Render distance reducido a 4');
            }
            
            // 4. Desactivar partículas
            if (g && g.settings) {
                g.settings.particles = false;
                console.log('[FPSBoost] Partículas desactivadas');
            }
            
            console.log('[FPSBoost] Optimizaciones aplicadas!');
        }
    };
    
    // Iniciar cuando el DOM esté listo
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => FPS_BOOST.init());
    } else {
        FPS_BOOST.init();
    }
})();
