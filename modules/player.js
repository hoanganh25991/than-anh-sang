export class Player {
    constructor(scene) {
        this.scene = scene;
        this.maxHealth = 100;
        this.health = 100;
        this.maxEnergy = 100;
        this.energy = 100;
        this.energyRegenRate = 5; // per second
        this.healthRegenRate = 2; // per second
        
        this.position = new THREE.Vector3(0, 1, 0);
        this.speed = 10;
        this.rotationSpeed = 0.05;
        
        this.createMesh();
        this.updateHUD();
    }
    
    createMesh() {
        // Create a glowing light god character
        const group = new THREE.Group();
        
        // Main body - bright glowing sphere
        const bodyGeometry = new THREE.SphereGeometry(0.5, 32, 32);
        const bodyMaterial = new THREE.MeshPhongMaterial({
            color: 0xFFFFFF,
            emissive: 0xFFD700,
            emissiveIntensity: 2,
            shininess: 100
        });
        const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        group.add(body);
        
        // Glowing aura around the player
        const auraGeometry = new THREE.SphereGeometry(0.8, 32, 32);
        const auraMaterial = new THREE.MeshBasicMaterial({
            color: 0xFFD700,
            transparent: true,
            opacity: 0.3,
            side: THREE.DoubleSide
        });
        const aura = new THREE.Mesh(auraGeometry, auraMaterial);
        group.add(aura);
        
        // Add point light emanating from player
        const light = new THREE.PointLight(0xFFD700, 2, 20);
        light.position.set(0, 0, 0);
        group.add(light);
        
        // Add multiple orbiting light particles
        for (let i = 0; i < 8; i++) {
            const angle = (Math.PI * 2 * i) / 8;
            const radius = 1.2;
            const particleGeometry = new THREE.SphereGeometry(0.1, 16, 16);
            const particleMaterial = new THREE.MeshBasicMaterial({
                color: 0xFFFFFF,
                transparent: true,
                opacity: 0.8
            });
            const particle = new THREE.Mesh(particleGeometry, particleMaterial);
            particle.position.set(
                Math.cos(angle) * radius,
                0,
                Math.sin(angle) * radius
            );
            particle.userData.angle = angle;
            particle.userData.radius = radius;
            group.add(particle);
        }
        
        this.mesh = group;
        this.mesh.position.copy(this.position);
        this.scene.add(this.mesh);
        
        // Store references for animation
        this.aura = aura;
        this.particles = group.children.filter(child => child.userData.angle !== undefined);
    }
    
    update(deltaTime, keys) {
        // Movement
        const moveVector = new THREE.Vector3();
        
        if (keys['ArrowUp'] || keys['w'] || keys['W']) moveVector.z -= 1;
        if (keys['ArrowDown'] || keys['s'] || keys['S']) moveVector.z += 1;
        if (keys['ArrowLeft'] || keys['a'] || keys['A']) moveVector.x -= 1;
        if (keys['ArrowRight'] || keys['d'] || keys['D']) moveVector.x += 1;
        
        if (moveVector.length() > 0) {
            moveVector.normalize();
            this.position.x += moveVector.x * this.speed * deltaTime;
            this.position.z += moveVector.z * this.speed * deltaTime;
            
            // Keep player within bounds
            this.position.x = Math.max(-25, Math.min(25, this.position.x));
            this.position.z = Math.max(-25, Math.min(25, this.position.z));
        }
        
        this.mesh.position.copy(this.position);
        
        // Animate aura (pulsing effect)
        const pulseSpeed = 2;
        const pulseAmount = 0.1;
        const scale = 1 + Math.sin(Date.now() * 0.001 * pulseSpeed) * pulseAmount;
        this.aura.scale.set(scale, scale, scale);
        
        // Animate orbiting particles
        const orbitSpeed = 2;
        this.particles.forEach(particle => {
            particle.userData.angle += orbitSpeed * deltaTime;
            particle.position.x = Math.cos(particle.userData.angle) * particle.userData.radius;
            particle.position.z = Math.sin(particle.userData.angle) * particle.userData.radius;
        });
        
        // Regenerate energy
        if (this.energy < this.maxEnergy) {
            this.energy = Math.min(this.maxEnergy, this.energy + this.energyRegenRate * deltaTime);
            this.updateHUD();
        }
        
        // Regenerate health
        if (this.health < this.maxHealth) {
            this.health = Math.min(this.maxHealth, this.health + this.healthRegenRate * deltaTime);
            this.updateHUD();
        }
    }
    
    takeDamage(amount) {
        this.health = Math.max(0, this.health - amount);
        this.updateHUD();
        
        // Flash effect when taking damage
        this.mesh.children[0].material.emissive.setHex(0xFF0000);
        setTimeout(() => {
            if (this.mesh && this.mesh.children[0]) {
                this.mesh.children[0].material.emissive.setHex(0xFFD700);
            }
        }, 100);
        
        return this.health <= 0;
    }
    
    useEnergy(amount) {
        if (this.energy >= amount) {
            this.energy -= amount;
            this.updateHUD();
            return true;
        }
        return false;
    }
    
    updateHUD() {
        const healthPercent = (this.health / this.maxHealth) * 100;
        const energyPercent = (this.energy / this.maxEnergy) * 100;
        
        const healthBar = document.getElementById('health');
        const healthText = document.getElementById('health-text');
        const energyBar = document.getElementById('energy');
        const energyText = document.getElementById('energy-text');
        
        if (healthBar) healthBar.style.width = healthPercent + '%';
        if (healthText) healthText.textContent = `${Math.ceil(this.health)}/${this.maxHealth}`;
        if (energyBar) energyBar.style.width = energyPercent + '%';
        if (energyText) energyText.textContent = `${Math.ceil(this.energy)}/${this.maxEnergy}`;
    }
    
    getPosition() {
        return this.position.clone();
    }
    
    reset() {
        this.health = this.maxHealth;
        this.energy = this.maxEnergy;
        this.position.set(0, 1, 0);
        this.mesh.position.copy(this.position);
        this.updateHUD();
    }
}
