// CoolmathInterceptor - Intercepta y redirige conexiones a Coolmath
console.log('[CoolmathInterceptor] Cargando mod...');

// Configuración del mod
const config = {
    enabled: false, // Deshabilitado para conectar a servidores originales
    interceptAllCoolmath: false,
    redirectToLocal: false,
    localServerPort: 3000,
    rhythmParkourServerPort: 8081,
    debug: false
};

// Lista de dominios de Coolmath a interceptar
const COOLMATH_DOMAINS = [
    'coolmathblox.ca',
    'servers.coolmathblox.ca',
    'session.coolmathblox.ca',
    'unleash.coolmathblox.ca',
    'large-',
    'medium-',
    'small-'
];

// Método para verificar si una URL es de Coolmath
function isCoolmathUrl(url) {
    if (!url) return false;
    
    const urlStr = String(url).toLowerCase();
    
    // Verificar si contiene algún dominio de Coolmath
    for (const domain of COOLMATH_DOMAINS) {
        if (urlStr.includes(domain.toLowerCase())) {
            return true;
        }
    }
    
    return false;
}

// Interceptar fetch API
const originalFetch = window.fetch;
window.fetch = async function(url, options) {
    const urlStr = String(url);
    
    // Interceptar peticiones a /launch/queue_minigame para Rhythm Parkour
    if (urlStr.includes('/launch/queue_minigame') && options && options.body) {
        try {
            const body = typeof options.body === 'string' ? options.body : JSON.stringify(options.body);
            if (body.includes('rhythmparkour')) {
                console.log('[CoolmathInterceptor] Interceptando cola para Rhythm Parkour');
                
                // Redirigir a servidor local
                return Promise.resolve(new Response(JSON.stringify({
                    serverId: 'local-rhythm-parkour',
                    isClientOutOfDate: false,
                    redirectUrl: `http://localhost:${config.rhythmParkourServerPort}`
                }), {
                    status: 200,
                    headers: { 'Content-Type': 'application/json' }
                }));
            }
        } catch (e) {
            console.warn('[CoolmathInterceptor] Error al interceptar fetch:', e);
        }
    }
    
    // Interceptar peticiones a dominios de Coolmath
    if (config.interceptAllCoolmath && isCoolmathUrl(urlStr)) {
        console.log('[CoolmathInterceptor] Interceptando petición a Coolmath:', urlStr);
        
        // Para peticiones de sesión, redirigir a localhost
        if (urlStr.includes('session.coolmathblox.ca')) {
            const localUrl = `http://localhost:${config.localServerPort}/session`;
            console.log('[CoolmathInterceptor] Redirigiendo sesión a:', localUrl);
            
            // Modificar la URL para la petición
            url = localUrl;
        }
        
        // Para peticiones a servidores de juego
        if (urlStr.includes('.servers.coolmathblox.ca')) {
            const serverMatch = urlStr.match(/https:\/\/([^\.]+)\.servers\.coolmathblox\.ca/);
            if (serverMatch) {
                const serverId = serverMatch[1];
                const localUrl = `http://localhost:${config.localServerPort}/servers/${serverId}`;
                console.log('[CoolmathInterceptor] Redirigiendo servidor a:', localUrl);
                
                url = localUrl;
            }
        }
    }
    
    return originalFetch.call(this, url, options);
};

// Interceptar XMLHttpRequest
const originalXMLHttpRequestOpen = XMLHttpRequest.prototype.open;
XMLHttpRequest.prototype.open = function(method, url, async, user, password) {
    if (config.interceptAllCoolmath && isCoolmathUrl(url)) {
        console.log('[CoolmathInterceptor] Interceptando XMLHttpRequest a Coolmath:', url);
        
        // Redirigir URLs de Coolmath
        if (url.includes('session.coolmathblox.ca')) {
            url = `http://localhost:${config.localServerPort}/session`;
        } else if (url.includes('.servers.coolmathblox.ca')) {
            const serverMatch = url.match(/https:\/\/([^\.]+)\.servers\.coolmathblox\.ca/);
            if (serverMatch) {
                const serverId = serverMatch[1];
                url = `http://localhost:${config.localServerPort}/servers/${serverId}`;
            }
        }
    }
    
    return originalXMLHttpRequestOpen.call(this, method, url, async, user, password);
};

// Interceptar WebSocket
const originalWebSocket = window.WebSocket;
window.WebSocket = function(url, protocols) {
    if (config.interceptAllCoolmath && isCoolmathUrl(url)) {
        console.log('[CoolmathInterceptor] Interceptando WebSocket a Coolmath:', url);
        
        // Redirigir WebSockets de Coolmath
        if (url.includes('.servers.coolmathblox.ca')) {
            const serverMatch = url.match(/wss:\/\/([^\.]+)\.servers\.coolmathblox\.ca/);
            if (serverMatch) {
                const serverId = serverMatch[1];
                const localUrl = `ws://localhost:${config.localServerPort}/ws/${serverId}`;
                console.log('[CoolmathInterceptor] Redirigiendo WebSocket a:', localUrl);
                
                url = localUrl;
            }
        }
    }
    
    return new originalWebSocket(url, protocols);
};

// Copiar todas las propiedades del WebSocket original
for (const key in originalWebSocket) {
    if (originalWebSocket.hasOwnProperty(key)) {
        window.WebSocket[key] = originalWebSocket[key];
    }
}
window.WebSocket.prototype = originalWebSocket.prototype;

// Interceptar el método connect del juego
function interceptGameConnect() {
    // Buscar el objeto Game o similar
    let gameObj = window.g || window.Game;
    
    if (!gameObj) {
        // Buscar en el objeto window
        for (const key in window) {
            const obj = window[key];
            if (obj && typeof obj.connect === 'function' && typeof obj.queue === 'function') {
                gameObj = obj;
                break;
            }
        }
    }
    
    if (gameObj && gameObj.connect) {
        const originalConnect = gameObj.connect;
        gameObj.connect = function(serverId, skipAd = false, fromQueue = false) {
            console.log('[CoolmathInterceptor] Interceptando conexión a servidor:', serverId);
            
            // Si es un servidor de Coolmath, redirigir a local
            if (serverId && (serverId.includes('large-') || serverId.includes('medium-') || serverId.includes('small-'))) {
                console.log('[CoolmathInterceptor] Redirigiendo servidor de Coolmath a local');
                
                // Forzar modo offline
                localStorage.setItem('PV_OFFLINE', '1');
                localStorage.setItem('PV_RHYTHM_MODE', '1');
                
                // Para Rhythm Parkour específicamente
                if (serverId.includes('rhythm') || fromQueue) {
                    console.log('[CoolmathInterceptor] Redirigiendo Rhythm Parkour a servidor local');
                    serverId = 'local-rhythm-parkour';
                    
                    // Redirigir al servidor de Rhythm Parkour
                    window.location.href = `http://localhost:${config.rhythmParkourServerPort}`;
                    return;
                }
                
                // Para otros minijuegos, usar servidor local
                serverId = 'local';
            }
            
            return originalConnect.call(this, serverId, skipAd, fromQueue);
        };
        
        console.log('[CoolmathInterceptor] Método connect interceptado');
    }
}

// Interceptar BASE_DOMAIN
function interceptBaseDomain() {
    // Sobrescribir BASE_DOMAIN si existe
    if (window.BASE_DOMAIN === 'coolmathblox.ca') {
        Object.defineProperty(window, 'BASE_DOMAIN', {
            value: 'localhost',
            writable: false,
            configurable: false
        });
        console.log('[CoolmathInterceptor] BASE_DOMAIN redirigido a localhost');
    }
    
    // También interceptar SESSION_SERVER_ENDPOINT
    if (window.SESSION_SERVER_ENDPOINT && window.SESSION_SERVER_ENDPOINT.includes('coolmathblox.ca')) {
        Object.defineProperty(window, 'SESSION_SERVER_ENDPOINT', {
            value: `http://localhost:${config.localServerPort}/session`,
            writable: false,
            configurable: false
        });
        console.log('[CoolmathInterceptor] SESSION_SERVER_ENDPOINT redirigido a localhost');
    }
}

// Función para iniciar la intercepción
function startInterception() {
    if (!config.enabled) {
        console.log('[CoolmathInterceptor] Mod deshabilitado');
        return;
    }
    
    console.log('[CoolmathInterceptor] Iniciando intercepción...');
    
    // Interceptar dominio base
    interceptBaseDomain();
    
    // Interceptar método connect del juego
    setTimeout(interceptGameConnect, 1000);
    
    // También interceptar después de que el juego cargue completamente
    window.addEventListener('load', () => {
        setTimeout(interceptGameConnect, 2000);
    });
    
    console.log('[CoolmathInterceptor] Intercepción activada');
    
    // Mostrar notificación
    if (config.debug) {
        setTimeout(() => {
            if (window.GuiToast && window.GuiToast.showInfo) {
                window.GuiToast.showInfo('CoolmathInterceptor activado - Redirigiendo conexiones a servidores locales');
            }
        }, 3000);
    }
}

// API pública del mod
window.CoolmathInterceptor = {
    version: '1.0.0',
    config: config,
    
    enable: function() {
        config.enabled = true;
        console.log('[CoolmathInterceptor] Mod habilitado');
    },
    
    disable: function() {
        config.enabled = false;
        console.log('[CoolmathInterceptor] Mod deshabilitado');
    },
    
    setConfig: function(newConfig) {
        Object.assign(config, newConfig);
        console.log('[CoolmathInterceptor] Configuración actualizada:', config);
    },
    
    getStatus: function() {
        return {
            enabled: config.enabled,
            interceptedRequests: 0,
            lastInterception: new Date().toISOString()
        };
    }
};

// Iniciar la intercepción
startInterception();

console.log('[CoolmathInterceptor] Mod cargado completamente');