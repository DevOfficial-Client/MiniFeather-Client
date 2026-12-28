// OAuth Client ID Replacer - Reemplaza el Client ID ANTES de cualquier llamada a Google
(function() {
    'use strict';
    
    const NETLIFY_CLIENT_ID = "30734074929-jgmdr7jj1mubh34uovsoocsfk2g3jjan.apps.googleusercontent.com";
    const ORIGINAL_CLIENT_ID = "950007778621-022sjqi6jps0ap8us2fsd047ko4ghssd.apps.googleusercontent.com";
    const isNetlifyHost = window.location.hostname.includes('pixelvortex3241.netlify.app');
    
    if (!isNetlifyHost) return;
    
    console.log('[OAuthReplacer] Iniciando reemplazo de Client ID...');
    
    // Reemplazar en todas las URL antes de que se usen
    const originalReplace = String.prototype.replace;
    String.prototype.replace = function(search, replacement) {
        let str = this;
        if (typeof str === 'string' && str.includes(ORIGINAL_CLIENT_ID)) {
            str = str.split(ORIGINAL_CLIENT_ID).join(NETLIFY_CLIENT_ID);
            console.log('[OAuthReplacer] Client ID reemplazado en string');
        }
        return originalReplace.call(str, search, replacement);
    };
    
    // Interceptar fetch para modificar requests a Google
    const originalFetch = window.fetch;
    window.fetch = function(url, options) {
        if (typeof url === 'string') {
            url = url.split(ORIGINAL_CLIENT_ID).join(NETLIFY_CLIENT_ID);
        } else if (url && url.url) {
            url.url = url.url.split(ORIGINAL_CLIENT_ID).join(NETLIFY_CLIENT_ID);
        }
        
        if (options && options.body && typeof options.body === 'string') {
            options.body = options.body.split(ORIGINAL_CLIENT_ID).join(NETLIFY_CLIENT_ID);
        }
        
        return originalFetch.call(this, url, options);
    };
    
    // Interceptar XMLHttpRequest
    const originalXHR = window.XMLHttpRequest;
    const originalOpen = originalXHR.prototype.open;
    const originalSend = originalXHR.prototype.send;
    
    originalXHR.prototype.open = function(method, url, ...args) {
        if (typeof url === 'string') {
            url = url.split(ORIGINAL_CLIENT_ID).join(NETLIFY_CLIENT_ID);
        }
        return originalOpen.call(this, method, url, ...args);
    };
    
    originalXHR.prototype.send = function(body) {
        if (body && typeof body === 'string') {
            body = body.split(ORIGINAL_CLIENT_ID).join(NETLIFY_CLIENT_ID);
        }
        return originalSend.call(this, body);
    };
    
    // Interceptar window.location y redirecciones
    const originalLocationAssign = window.location.assign;
    const originalLocationReplace = window.location.replace;
    
    window.location.assign = function(url) {
        if (typeof url === 'string') {
            url = url.split(ORIGINAL_CLIENT_ID).join(NETLIFY_CLIENT_ID);
        }
        return originalLocationAssign.call(window.location, url);
    };
    
    window.location.replace = function(url) {
        if (typeof url === 'string') {
            url = url.split(ORIGINAL_CLIENT_ID).join(NETLIFY_CLIENT_ID);
        }
        return originalLocationReplace.call(window.location, url);
    };
    
    // Interceptar la API de Google cuando cargue
    Object.defineProperty(window, 'google', {
        set: function(val) {
            this._google = val;
            if (val && val.accounts && val.accounts.oauth2) {
                patchGoogleOAuth(val);
            }
        },
        get: function() {
            return this._google;
        },
        configurable: true
    });
    
    function patchGoogleOAuth(google) {
        console.log('[OAuthReplacer] Parcheando Google OAuth2...');
        
        const oauth2 = google.accounts.oauth2;
        
        // Parchear todos los métodos
        const methods = ['initTokenClient', 'initCodeClient'];
        methods.forEach(method => {
            if (oauth2[method]) {
                const original = oauth2[method];
                oauth2[method] = function(config) {
                    if (config && config.client_id === ORIGINAL_CLIENT_ID) {
                        console.log('[OAuthReplacer] Reemplazando Client ID en', method);
                        config.client_id = NETLIFY_CLIENT_ID;
                    }
                    return original.call(this, config);
                };
            }
        });
        
        // Parchear One Tap
        if (oauth2.id && oauth2.id.initialize) {
            const originalInit = oauth2.id.initialize;
            oauth2.id.initialize = function(config) {
                if (config && config.client_id === ORIGINAL_CLIENT_ID) {
                    console.log('[OAuthReplacer] Reemplazando Client ID en One Tap');
                    config.client_id = NETLIFY_CLIENT_ID;
                }
                return originalInit.call(this, config);
            };
        }
    }
    
    // Reemplazar en localStorage
    const originalSetItem = localStorage.setItem;
    localStorage.setItem = function(key, value) {
        if (typeof value === 'string') {
            value = value.split(ORIGINAL_CLIENT_ID).join(NETLIFY_CLIENT_ID);
        }
        return originalSetItem.call(this, key, value);
    };
    
    console.log('[OAuthReplacer] Interceptores instalados');
})();
