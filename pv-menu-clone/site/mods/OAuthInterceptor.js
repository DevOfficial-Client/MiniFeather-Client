// OAuth Interceptor - Parchea las llamadas a Google OAuth2
(function() {
    'use strict';
    
    const NETLIFY_CLIENT_ID = "30734074929-jgmdr7jj1mubh34uovsoocsfk2g3jjan.apps.googleusercontent.com";
    const isNetlifyHost = window.location.hostname.includes('pixelvortex3241.netlify.app');
    
    if (!isNetlifyHost) {
        console.log('[OAuthInterceptor] Host no es Netlify, usando configuración por defecto');
        return;
    }
    
    console.log('[OAuthInterceptor] Host Netlify detectado, preparando interceptación OAuth2...');
    
    // Esperar a que la API de Google cargue
    const checkGoogleAPI = setInterval(() => {
        if (window.google && window.google.accounts && window.google.accounts.oauth2) {
            clearInterval(checkGoogleAPI);
            patchGoogleOAuth();
        }
    }, 100);
    
    // Timeout después de 10 segundos
    setTimeout(() => clearInterval(checkGoogleAPI), 10000);
    
    function patchGoogleOAuth() {
        console.log('[OAuthInterceptor] Parcheando Google OAuth2 API...');
        
        const oauth2 = window.google.accounts.oauth2;
        const originalInitToken = oauth2.initTokenClient;
        const originalInitCode = oauth2.initCodeClient;
        
        // Parchear initTokenClient
        oauth2.initTokenClient = function(config) {
            console.log('[OAuthInterceptor] Interceptando initTokenClient');
            if (config && config.client_id) {
                console.log('[OAuthInterceptor] Client ID original:', config.client_id.substring(0, 20) + '...');
                config.client_id = NETLIFY_CLIENT_ID;
                console.log('[OAuthInterceptor] Client ID reemplazado con Netlify');
            }
            return originalInitToken.call(this, config);
        };
        
        // Parchear initCodeClient
        oauth2.initCodeClient = function(config) {
            console.log('[OAuthInterceptor] Interceptando initCodeClient');
            if (config && config.client_id) {
                config.client_id = NETLIFY_CLIENT_ID;
            }
            return originalInitCode.call(this, config);
        };
        
        // También parchear initialize para One Tap
        if (oauth2.id && oauth2.id.initialize) {
            const originalInit = oauth2.id.initialize;
            oauth2.id.initialize = function(config) {
                console.log('[OAuthInterceptor] Interceptando id.initialize');
                if (config && config.client_id) {
                    config.client_id = NETLIFY_CLIENT_ID;
                }
                return originalInit.call(this, config);
            };
        }
        
        console.log('[OAuthInterceptor] Parches aplicados exitosamente');
    }
    
    // Interceptar cualquier elemento de login de Google que aparezca en el DOM
    const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
            mutation.addedNodes.forEach((node) => {
                if (node.nodeType === 1) { // Element
                    const googleElements = node.querySelectorAll ? 
                        node.querySelectorAll('[data-client_id], iframe[src*="accounts.google"], .g_id_signin') : [];
                    
                    googleElements.forEach(el => {
                        const clientId = el.getAttribute('data-client_id');
                        if (clientId && !clientId.includes('pixelvortex')) {
                            console.log('[OAuthInterceptor] Encontrado elemento con client_id, actualizando...');
                            el.setAttribute('data-client_id', NETLIFY_CLIENT_ID);
                        }
                    });
                }
            });
        });
    });
    
    observer.observe(document.body || document.documentElement, {
        childList: true,
        subtree: true
    });
    
    console.log('[OAuthInterceptor] Observador de DOM activado');
})();
