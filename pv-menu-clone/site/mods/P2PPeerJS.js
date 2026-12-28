// Sistema P2P usando PeerJS - Más estable que WebRTC manual
(function() {
    'use strict';
    
    window.P2PManagerPeerJS = class P2PManagerPeerJS {
        constructor() {
            this.peer = null;
            this.connections = new Map(); // peerId -> DataConnection
            this.roomId = null;
            this.isHost = false;
            this.playerName = 'Jugador_' + Math.floor(Math.random() * 1000);
            this.playerId = null;
            this.players = new Map(); // peerId -> {name, ready, score}
            this.maxPlayers = 4;
            this.onPlayerJoin = null;
            this.onPlayerLeave = null;
            this.onDataReceived = null;
            this.onConnectionStatusChange = null;
            
            // Usar servidor de señalización público de PeerJS
            this.peerConfig = {
                host: '0.peerjs.com',
                port: 443,
                secure: true,
                debug: 2
            };
        }
        
        async init() {
            return new Promise((resolve, reject) => {
                this.peer = new Peer(this.peerConfig);
                
                this.peer.on('open', (id) => {
                    this.playerId = id;
                    console.log('[P2PPeerJS] Conectado con ID:', id);
                    resolve(id);
                });
                
                this.peer.on('error', (err) => {
                    console.error('[P2PPeerJS] Error:', err);
                    reject(err);
                });
                
                // Escuchar conexiones entrantes
                this.peer.on('connection', (conn) => {
                    this.handleIncomingConnection(conn);
                });
            });
        }
        
        handleIncomingConnection(conn) {
            console.log('[P2PPeerJS] Conexión entrante de:', conn.peer);
            
            conn.on('open', () => {
                console.log('[P2PPeerJS] Conexión abierta con:', conn.peer);
                this.connections.set(conn.peer, conn);
                
                // Enviar info del host al nuevo jugador
                conn.send({
                    type: 'player-info',
                    playerId: this.playerId,
                    playerName: this.playerName,
                    isHost: this.isHost,
                    roomId: this.roomId
                });
                
                // Notificar a todos los jugadores sobre el nuevo
                this.broadcast({
                    type: 'player-joined',
                    playerId: conn.peer,
                    players: this.getPlayersList()
                });
                
                this.updateUI();
                
                if (this.onPlayerJoin) {
                    this.onPlayerJoin(conn.peer);
                }
            });
            
            conn.on('data', (data) => {
                this.handleData(conn.peer, data);
            });
            
            conn.on('close', () => {
                console.log('[P2PPeerJS] Conexión cerrada:', conn.peer);
                this.removePlayer(conn.peer);
            });
            
            conn.on('error', (err) => {
                console.error('[P2PPeerJS] Error en conexión:', err);
                this.removePlayer(conn.peer);
            });
        }
        
        handleData(peerId, data) {
            switch(data.type) {
                case 'player-info':
                    this.players.set(peerId, {
                        name: data.playerName,
                        isHost: data.isHost,
                        ready: false,
                        score: 0
                    });
                    this.updateUI();
                    break;
                    
                case 'player-joined':
                    // Actualizar lista de jugadores
                    if (data.players) {
                        data.players.forEach(p => {
                            if (p.id !== this.playerId) {
                                this.players.set(p.id, p);
                            }
                        });
                    }
                    this.updateUI();
                    break;
                    
                case 'player-left':
                    this.removePlayer(data.playerId);
                    break;
                    
                default:
                    if (this.onDataReceived) {
                        this.onDataReceived(peerId, data);
                    }
            }
        }
        
        removePlayer(peerId) {
            this.connections.delete(peerId);
            this.players.delete(peerId);
            
            // Notificar a los demás
            this.broadcast({
                type: 'player-left',
                playerId: peerId,
                players: this.getPlayersList()
            });
            
            this.updateUI();
            
            if (this.onPlayerLeave) {
                this.onPlayerLeave(peerId);
            }
        }
        
        getPlayersList() {
            const list = [{
                id: this.playerId,
                name: this.playerName,
                isHost: this.isHost,
                ready: true
            }];
            
            this.players.forEach((data, id) => {
                list.push({
                    id: id,
                    name: data.name,
                    isHost: data.isHost,
                    ready: data.ready
                });
            });
            
            return list;
        }
        
        // Crear sala (ser host)
        async createRoom(mode = 'competitive') {
            await this.init();
            
            this.isHost = true;
            this.roomId = this.generateRoomCode();
            
            console.log('[P2PPeerJS] Sala creada:', this.roomId);
            
            this.updateUI();
            
            return this.roomId;
        }
        
        // Unirse a sala
        async joinRoom(roomCode) {
            await this.init();
            
            this.isHost = false;
            this.roomId = roomCode;
            
            // Conectar al host (el roomCode es el peerId del host en PeerJS)
            const conn = this.peer.connect(roomCode, {
                reliable: true,
                serialization: 'json'
            });
            
            return new Promise((resolve, reject) => {
                conn.on('open', () => {
                    console.log('[P2PPeerJS] Conectado a sala:', roomCode);
                    this.connections.set(roomCode, conn);
                    
                    // Enviar info del jugador
                    conn.send({
                        type: 'player-info',
                        playerId: this.playerId,
                        playerName: this.playerName,
                        isHost: false
                    });
                    
                    conn.on('data', (data) => {
                        this.handleData(roomCode, data);
                    });
                    
                    conn.on('close', () => {
                        this.removePlayer(roomCode);
                    });
                    
                    this.updateUI();
                    resolve(true);
                });
                
                conn.on('error', (err) => {
                    console.error('[P2PPeerJS] Error al conectar:', err);
                    reject(err);
                });
                
                // Timeout de 10 segundos
                setTimeout(() => {
                    if (!conn.open) {
                        reject(new Error('Timeout al conectar'));
                    }
                }, 10000);
            });
        }
        
        broadcast(data) {
            this.connections.forEach((conn, peerId) => {
                if (conn.open) {
                    conn.send(data);
                }
            });
        }
        
        sendTo(peerId, data) {
            const conn = this.connections.get(peerId);
            if (conn && conn.open) {
                conn.send(data);
            }
        }
        
        disconnect() {
            this.connections.forEach(conn => conn.close());
            this.connections.clear();
            this.players.clear();
            
            if (this.peer) {
                this.peer.destroy();
                this.peer = null;
            }
            
            this.roomId = null;
            this.isHost = false;
            
            this.updateUI();
        }
        
        generateRoomCode() {
            // En PeerJS, usamos nuestro propio peerId como código de sala
            return this.playerId;
        }
        
        updateUI() {
            const playerCount = this.players.size + 1; // +1 por el jugador local
            
            const panel = document.getElementById('p2p-panel');
            if (panel) {
                const status = this.isHost ? '🏠 Eres el host' : '📡 Conectado';
                const playerText = `${playerCount}/${this.maxPlayers} jugadores`;
                
                panel.innerHTML = `
                    <div style="color: #4ade80; font-weight: bold;">${status}</div>
                    <div style="color: #9ca3af; font-size: 12px;">Sala: ${this.roomId || 'N/A'}</div>
                    <div style="color: #9ca3af; font-size: 12px;">${playerText}</div>
                    <div style="margin-top: 8px; font-size: 11px;">
                        ${this.getPlayerListHTML()}
                    </div>
                `;
            }
            
            // Notificar cambio de estado
            if (this.onConnectionStatusChange) {
                this.onConnectionStatusChange({
                    connected: this.connections.size > 0 || this.isHost,
                    playerCount: playerCount,
                    isHost: this.isHost,
                    roomId: this.roomId,
                    players: this.getPlayersList()
                });
            }
        }
        
        getPlayerListHTML() {
            let html = `<div style="color: #4ade80;">● ${this.playerName} (Tú)</div>`;
            
            this.players.forEach((data, id) => {
                html += `<div style="color: #9ca3af;">● ${data.name}</div>`;
            });
            
            return html;
        }
    };
    
    console.log('[P2PPeerJS] Sistema P2P con PeerJS cargado');
})();
