export class Enemy {
    constructor(scene, position, type = 'normal') {
        this.scene = scene;
        this.position = position.clone();
        this.type = type;
        this.isDead = false;
        
        // Enemy stats based on type
        if (type === 'normal') {
            this.maxHealth = 30;
            this.health = 30;
            this.speed = 3;
            this.damage = 5;
            this.color = 0xFF0000;
            this.size = 0.4;
            this.score = 10;
        } else if (type === 'fast') {
            this.maxHealth = 20;
            this.health = 20;
            this.speed = 6;
            this.damage = 3;
            this.color = 0xFF6600;
            this.size = 0.3;
            this.score = 15;
        } else if (type === 'tank') {
            this.maxHealth = 60;
            this.health = 60;
            this.speed = 1.5;
            this.damage = 10;
            this.color = 0x8B0000;
            this.size = 0.6;
            this.score = 25;
        } else if (type === 'boss') {
            this.maxHealth = 150;
            this.health = 150;
            this.speed = 2;
            this.damage = 15;
            this.color = 0x4B0082;
            this.size = 1.0;
            this.score = 100;
        }
        
        this.createMesh();
    }
    
    createMesh() {
        const group = new THREE.Group();
        
        // Main body
        const bodyGeometry = new THREE.SphereGeometry(this.size, 16, 16);
        const bodyMaterial = new THREE.MeshPhongMaterial({
            color: this.color,
            emissive: this.color,
            emissiveIntensity: 0.5,
            shininess: 30
        });
        const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        group.add(body);
        
        // Dark aura for enemies
        const auraGeometry = new THREE.SphereGeometry(this.size * 1.3, 16, 16);
        const auraMaterial = new THREE.MeshBasicMaterial({
            color: this.color,
            transparent: true,
            opacity: 0.2,
            side: THREE.DoubleSide
        });
        const aura = new THREE.Mesh(auraGeometry, auraMaterial);
        group.add(aura);
        
        // Add some spikes for visual variety
        if (this.type !== 'fast') {
            for (let i = 0; i < 6; i++) {
                const angle = (Math.PI * 2 * i) / 6;
                const spikeGeometry = new THREE.ConeGeometry(this.size * 0.2, this.size * 0.6, 4);
                const spikeMaterial = new THREE.MeshPhongMaterial({
                    color: this.color,
                    emissive: this.color,
                    emissiveIntensity: 0.3
                });
                const spike = new THREE.Mesh(spikeGeometry, spikeMaterial);
                spike.position.set(
                    Math.cos(angle) * this.size * 0.8,
                    0,
                    Math.sin(angle) * this.size * 0.8
                );
                spike.rotation.z = Math.PI / 2;
                spike.lookAt(new THREE.Vector3(
                    Math.cos(angle) * 10,
                    0,
                    Math.sin(angle) * 10
                ));
                group.add(spike);
            }
        }
        
        this.mesh = group;
        this.mesh.position.copy(this.position);
        this.scene.add(this.mesh);
        
        this.aura = aura;
        this.body = body;
        
        // Create health bar
        this.createHealthBar();
    }
    
    createHealthBar() {
        const barWidth = this.size * 2;
        const barHeight = 0.1;
        const barY = this.size * 1.8;
        
        // Background bar (dark)
        const bgGeometry = new THREE.PlaneGeometry(barWidth, barHeight);
        const bgMaterial = new THREE.MeshBasicMaterial({
            color: 0x000000,
            transparent: true,
            opacity: 0.5,
            side: THREE.DoubleSide
        });
        this.healthBarBg = new THREE.Mesh(bgGeometry, bgMaterial);
        this.healthBarBg.position.set(0, barY, 0);
        this.mesh.add(this.healthBarBg);
        
        // Health bar (colored based on health)
        const healthGeometry = new THREE.PlaneGeometry(barWidth, barHeight);
        const healthMaterial = new THREE.MeshBasicMaterial({
            color: 0x00FF00,
            transparent: true,
            opacity: 0.9,
            side: THREE.DoubleSide
        });
        this.healthBar = new THREE.Mesh(healthGeometry, healthMaterial);
        this.healthBar.position.set(0, barY, 0.01);
        this.mesh.add(this.healthBar);
        
        this.barWidth = barWidth;
        this.updateHealthBar();
    }
    
    updateHealthBar() {
        if (!this.healthBar) return;
        
        const healthPercent = this.health / this.maxHealth;
        
        // Update health bar width
        this.healthBar.scale.x = healthPercent;
        
        // Update health bar position (align to left)
        const offset = (this.barWidth * (1 - healthPercent)) / 2;
        this.healthBar.position.x = -offset;
        
        // Update color based on health percentage
        let color;
        if (healthPercent > 0.6) {
            color = 0x00FF00; // Green - healthy
        } else if (healthPercent > 0.3) {
            color = 0xFFFF00; // Yellow - wounded
        } else {
            color = 0xFF0000; // Red - critical
        }
        
        this.healthBar.material.color.setHex(color);
    }
    
    update(deltaTime, playerPosition, camera, safeZoneRadius) {
        if (this.isDead) return;
        
        // Move towards player
        const direction = new THREE.Vector3()
            .subVectors(playerPosition, this.position)
            .normalize();
        
        this.position.x += direction.x * this.speed * deltaTime;
        this.position.z += direction.z * this.speed * deltaTime;
        
        // Kiểm tra nếu quân địch đi vào vùng an toàn
        if (safeZoneRadius) {
            const distanceToCenter = Math.sqrt(
                this.position.x * this.position.x + 
                this.position.z * this.position.z
            );
            
            // Nếu ở trong vùng an toàn, đẩy ra ngoài
            if (distanceToCenter < safeZoneRadius) {
                const pushDirection = new THREE.Vector3(
                    this.position.x,
                    0,
                    this.position.z
                ).normalize();
                
                // Đẩy quân địch ra khỏi vùng an toàn
                this.position.x = pushDirection.x * safeZoneRadius;
                this.position.z = pushDirection.z * safeZoneRadius;
            }
        }
        
        this.mesh.position.copy(this.position);
        
        // Rotate mesh for visual effect
        this.mesh.rotation.y += deltaTime * 2;
        
        // Pulsing aura animation
        const pulseSpeed = 3;
        const pulseAmount = 0.15;
        const scale = 1 + Math.sin(Date.now() * 0.001 * pulseSpeed) * pulseAmount;
        this.aura.scale.set(scale, scale, scale);
        
        // Make health bar face camera
        if (this.healthBar && camera) {
            this.healthBarBg.lookAt(camera.position);
            this.healthBar.lookAt(camera.position);
        }
    }
    
    takeDamage(amount) {
        this.health -= amount;
        
        // Update health bar
        this.updateHealthBar();
        
        // Flash white when hit
        this.body.material.emissive.setHex(0xFFFFFF);
        setTimeout(() => {
            if (this.body && this.body.material) {
                this.body.material.emissive.setHex(this.color);
            }
        }, 100);
        
        if (this.health <= 0) {
            this.die();
            return true;
        }
        return false;
    }
    
    die() {
        this.isDead = true;
        
        // Death animation - shrink and fade
        let scale = 1;
        const deathAnimation = setInterval(() => {
            scale -= 0.1;
            if (this.mesh) {
                this.mesh.scale.set(scale, scale, scale);
                this.mesh.children.forEach(child => {
                    if (child.material && child.material.opacity !== undefined) {
                        child.material.opacity = scale;
                    }
                });
            }
            
            if (scale <= 0) {
                clearInterval(deathAnimation);
                if (this.mesh) {
                    this.scene.remove(this.mesh);
                    this.mesh = null;
                }
            }
        }, 50);
    }
    
    getPosition() {
        return this.position.clone();
    }
    
    distanceToPlayer(playerPosition) {
        return this.position.distanceTo(playerPosition);
    }
    
    cleanup() {
        if (this.mesh) {
            this.scene.remove(this.mesh);
            this.mesh = null;
        }
    }
}

export class EnemyManager {
    constructor(scene) {
        this.scene = scene;
        this.enemies = [];
        this.wave = 1;
        this.enemiesKilled = 0;
        this.spawnTimer = 0;
        this.spawnInterval = 2; // Spawn every 2 seconds
        this.waveEnemiesRemaining = 10;
        this.maxEnemiesOnScreen = 15;
        this.level = 1;
        this.camera = null;
    }
    
    setCamera(camera) {
        this.camera = camera;
    }
    
    update(deltaTime, playerPosition, safeZoneRadius) {
        // Update spawn timer
        this.spawnTimer += deltaTime;
        
        // Spawn new enemies
        if (this.spawnTimer >= this.spawnInterval && 
            this.enemies.length < this.maxEnemiesOnScreen &&
            this.waveEnemiesRemaining > 0) {
            this.spawnEnemy(playerPosition);
            this.spawnTimer = 0;
        }
        
        // Update all enemies
        this.enemies.forEach(enemy => {
            enemy.update(deltaTime, playerPosition, this.camera, safeZoneRadius);
        });
        
        // Check if wave is complete
        if (this.waveEnemiesRemaining === 0 && this.enemies.length === 0) {
            this.nextWave();
        }
    }
    
    spawnEnemy(playerPosition) {
        // Spawn enemies at random positions around the arena, far from player
        const angle = Math.random() * Math.PI * 2;
        const distance = 20 + Math.random() * 10;
        const position = new THREE.Vector3(
            Math.cos(angle) * distance,
            0.5,
            Math.sin(angle) * distance
        );
        
        // Determine enemy type based on wave
        let type = 'normal';
        const rand = Math.random();
        
        if (this.wave >= 3 && rand < 0.2) {
            type = 'tank';
        } else if (this.wave >= 2 && rand < 0.4) {
            type = 'fast';
        }
        
        // Boss every 5 waves
        if (this.waveEnemiesRemaining === 1 && this.wave % 5 === 0) {
            type = 'boss';
        }
        
        const enemy = new Enemy(this.scene, position, type);
        this.enemies.push(enemy);
        this.waveEnemiesRemaining--;
    }
    
    removeEnemy(enemy) {
        const index = this.enemies.indexOf(enemy);
        if (index > -1) {
            this.enemies.splice(index, 1);
            this.enemiesKilled++;
            this.updateHUD();
            return enemy.score;
        }
        return 0;
    }
    
    checkCollisions(playerPosition, damageRadius = 1) {
        let playerHit = false;
        
        this.enemies.forEach(enemy => {
            if (!enemy.isDead && enemy.distanceToPlayer(playerPosition) < damageRadius) {
                playerHit = true;
            }
        });
        
        return playerHit;
    }
    
    getEnemiesInRange(position, range) {
        return this.enemies.filter(enemy => 
            !enemy.isDead && enemy.position.distanceTo(position) <= range
        );
    }
    
    nextWave() {
        this.wave++;
        // Tăng level mỗi 3 sóng
        const oldLevel = this.level;
        this.level = Math.floor((this.wave - 1) / 3) + 1;
        
        // Kiểm tra nếu tăng level
        if (this.level > oldLevel) {
            console.log(`TĂNG CẤP! Từ Level ${oldLevel} lên Level ${this.level} (Sóng ${this.wave})`);
            this.showLevelUpNotification();
        }
        
        this.waveEnemiesRemaining = 10 + (this.wave * 3);
        this.spawnInterval = Math.max(0.5, 2 - (this.wave * 0.1));
        this.maxEnemiesOnScreen = Math.min(25, 15 + this.wave);
        this.updateHUD();
    }
    
    showLevelUpNotification() {
        const notification = document.getElementById('level-up-notification');
        if (notification) {
            notification.classList.remove('hidden');
            
            // Ẩn thông báo sau 2 giây
            setTimeout(() => {
                notification.classList.add('hidden');
            }, 2000);
        }
    }
    
    updateHUD() {
        const waveElement = document.getElementById('wave');
        const killsElement = document.getElementById('enemies-killed');
        const levelElement = document.getElementById('level');
        
        if (waveElement) waveElement.textContent = this.wave;
        if (killsElement) killsElement.textContent = this.enemiesKilled;
        if (levelElement) levelElement.textContent = this.level;
    }
    
    reset() {
        this.enemies.forEach(enemy => enemy.cleanup());
        this.enemies = [];
        this.wave = 1;
        this.level = 1;
        this.enemiesKilled = 0;
        this.spawnTimer = 0;
        this.spawnInterval = 2;
        this.waveEnemiesRemaining = 10;
        this.maxEnemiesOnScreen = 15;
        this.updateHUD();
    }
    
    cleanup() {
        this.enemies.forEach(enemy => enemy.cleanup());
        this.enemies = [];
    }
}
