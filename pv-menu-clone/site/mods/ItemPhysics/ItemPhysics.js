(function() {
    'use strict';

    // Configuración
    const PHYSICS = {
        GRAVITY: 38.0,
        AIR_RESISTANCE: 0.98,
        GROUND_FRICTION: 0.6,
        BOUNCE: 0.5,
        ROTATION_SPEED: 10,
        ITEM_SCALE: 0.5,
        BLOCK_SIZE: 16
    };

    const state = {
        items: new Set(),
        rafId: null,
        isRunning: false,
        lastTime: 0
    };

    class ItemPhysics {
        constructor(mesh, entityId) {
            this.mesh = mesh;
            this.entityId = entityId;
            this.velocity = new THREE.Vector3(
                (Math.random() - 0.5) * 5,
                (Math.random() * 5) + 5,
                (Math.random() - 0.5) * 5
            );
            this.angularVelocity = new THREE.Vector3(
                (Math.random() - 0.5) * 10,
                (Math.random() - 0.5) * 10,
                (Math.random() - 0.5) * 10
            );
            
            this.onGround = false;
            this.atRest = false;
        }

        update(dt) {
            if (this.atRest) return;
            if (!window.world) return; 

            // 1. Gravedad
            this.velocity.y -= PHYSICS.GRAVITY * dt;

            // 2. Fricción aire
            this.velocity.multiplyScalar(PHYSICS.AIR_RESISTANCE);

            // 3. Predicción de posición
            const nextPos = this.mesh.position.clone().add(this.velocity.clone().multiplyScalar(dt));
            
            // 4. Colisiones con el mundo (Vóxeles)
            this.checkCollision(nextPos, dt);

            // 5. Aplicar movimiento
            this.mesh.position.copy(nextPos);

            // 6. Rotación
            if (!this.onGround) {
                this.mesh.rotation.x += this.angularVelocity.x * dt;
                this.mesh.rotation.y += this.angularVelocity.y * dt;
                this.mesh.rotation.z += this.angularVelocity.z * dt;
            } else {
                // Acostar el item en el suelo
                const targetRotX = Math.PI / 2;
                this.mesh.rotation.x += (targetRotX - this.mesh.rotation.x) * 5 * dt;
                this.mesh.rotation.z *= 0.9; 
                
                // Fricción de suelo
                this.velocity.x *= PHYSICS.GROUND_FRICTION;
                this.velocity.z *= PHYSICS.GROUND_FRICTION;
            }

            // 7. Dormir si se mueve muy poco
            if (this.onGround && this.velocity.lengthSq() < 0.1) {
                this.atRest = true;
                this.velocity.set(0, 0, 0);
            }
        }

        checkCollision(nextPos, dt) {
            const blockSize = PHYSICS.BLOCK_SIZE;
            
            const voxelX = Math.floor(nextPos.x / blockSize);
            const voxelY = Math.floor(nextPos.y / blockSize);
            const voxelZ = Math.floor(nextPos.z / blockSize);

            const voxelBelowY = Math.floor((nextPos.y - 2) / blockSize); 

            const blockBelow = window.world.getVoxel(nextPos.x, nextPos.y - 2, nextPos.z);
            
            if (blockBelow > 0 && blockBelow !== 255) {
                const groundY = (voxelBelowY + 1) * blockSize;
                
                if (nextPos.y <= groundY) {
                    nextPos.y = groundY;
                    this.velocity.y = 0; // Sin rebote, seco al suelo
                    this.onGround = true;
                } else {
                    this.onGround = false;
                }
            } else {
                this.onGround = false;
            }
        }
    }

    function physicsLoop(currentTime) {
        if (state.items.size === 0) {
            state.isRunning = false;
            return;
        }

        const dt = Math.min((currentTime - state.lastTime) * 0.001, 0.05) || 0.016;
        state.lastTime = currentTime;

        for (const item of state.items) {
            if (!item.mesh || !item.mesh.parent) {
                state.items.delete(item);
                continue;
            }
            item.update(dt);
        }

        state.rafId = requestAnimationFrame(physicsLoop);
    }

    function startPhysics() {
        if (!state.isRunning) {
            state.isRunning = true;
            state.lastTime = performance.now();
            requestAnimationFrame(physicsLoop);
        }
    }

    // --- API Pública ---
    window.ItemPhysics = {
        add: (mesh, id) => {
            if (!mesh) return;
            for(let item of state.items) if(item.mesh === mesh) return;
            
            const item = new ItemPhysics(mesh, id);
            state.items.add(item);
            startPhysics();
        },
        remove: (id) => {
            for (const item of state.items) {
                if (item.entityId === id) {
                    state.items.delete(item);
                    return;
                }
            }
        },
        clear: () => state.items.clear()
    };

    // --- Inyección ---
    const waitForEntityManager = setInterval(() => {
        if (window.scene && window.scene.add) {
            clearInterval(waitForEntityManager);
            console.log("[ItemPhysics] Hooking into THREE.Scene.add");
            
            const originalAdd = window.scene.add.bind(window.scene);
            window.scene.add = function(...objects) {
                originalAdd(...objects);
                
                objects.forEach(obj => {
                    const hasItemChild = (object) => {
                        if (object.name === "item") return true;
                        if (object.children) {
                            for (const child of object.children) {
                                if (hasItemChild(child)) return true;
                            }
                        }
                        return false;
                    };

                    if (hasItemChild(obj)) {
                        setTimeout(() => {
                            window.ItemPhysics.add(obj, obj.uuid);
                        }, 0);
                    }
                });
            };
            
            // Escanear items existentes al inicio
            window.scene.traverse(obj => {
                if (obj.name === "item") {
                    window.ItemPhysics.add(obj, obj.uuid);
                }
            });
        }
    }, 1000);

    console.log("[ItemPhysics] Mod Loaded - Voxel Support");

})();