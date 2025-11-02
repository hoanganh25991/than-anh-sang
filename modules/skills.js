export class SkillManager {
    constructor(scene, player, enemyManager, effectsManager) {
        this.scene = scene;
        this.player = player;
        this.enemyManager = enemyManager;
        this.effectsManager = effectsManager;
        
        // Normal attack (hidden cooldown)
        this.normalAttack = {
            cooldown: 1,
            currentCooldown: 0,
            damage: 15,
            range: 12
        };
        
        this.skills = {
            1: { // Q - Light Orb
                name: 'Cầu Ánh Sáng',
                cooldown: 3,
                currentCooldown: 0,
                energyCost: 20,
                damage: 25,
                range: 15
            },
            2: { // W - Divine Lightning
                name: 'Sét Thiêng',
                cooldown: 5,
                currentCooldown: 0,
                energyCost: 5,
                damage: 40,
                range: 10
            },
            3: { // E - Light Burst
                name: 'Nổ',
                cooldown: 8,
                currentCooldown: 0,
                energyCost: 40,
                damage: 60,
                range: 8
            },
            4: { // R - Divine Wrath
                name: 'Cơn Giận Thần',
                cooldown: 15,
                currentCooldown: 0,
                energyCost: 60,
                damage: 100,
                range: 20
            }
        };
    }
    
    update(deltaTime) {
        // Update normal attack cooldown
        if (this.normalAttack.currentCooldown > 0) {
            this.normalAttack.currentCooldown = Math.max(0, this.normalAttack.currentCooldown - deltaTime);
        }
        
        // Update all cooldowns
        Object.values(this.skills).forEach(skill => {
            if (skill.currentCooldown > 0) {
                skill.currentCooldown = Math.max(0, skill.currentCooldown - deltaTime);
                this.updateCooldownDisplay(Object.keys(this.skills).find(key => this.skills[key] === skill), skill);
            }
        });
        
        // Update energy state for all skills
        this.updateEnergyState();
    }
    
    useNormalAttack() {
        // Check cooldown
        if (this.normalAttack.currentCooldown > 0) {
            return false;
        }
        
        const playerPos = this.player.getPosition();
        
        // Find nearest enemy in range
        const enemies = this.enemyManager.enemies.filter(e => !e.isDead);
        if (enemies.length === 0) return false;
        
        let nearestEnemy = null;
        let minDistance = Infinity;
        
        enemies.forEach(enemy => {
            const dist = playerPos.distanceTo(enemy.getPosition());
            if (dist < minDistance && dist <= this.normalAttack.range) {
                minDistance = dist;
                nearestEnemy = enemy;
            }
        });
        
        if (!nearestEnemy) return false;
        
        // Create quick light projectile
        const projectile = this.createProjectile(
            playerPos,
            nearestEnemy.getPosition(),
            0xFFFFAA,
            0.2
        );
        
        const startPos = playerPos.clone();
        const targetPos = nearestEnemy.getPosition();
        let progress = 0;
        const speed = 20;
        
        const moveProjectile = () => {
            progress += 0.016 * speed;
            
            if (progress >= 1 || !projectile.mesh) {
                if (projectile.mesh) {
                    this.scene.remove(projectile.mesh);
                }
                
                if (!nearestEnemy.isDead) {
                    if (nearestEnemy.takeDamage(this.normalAttack.damage)) {
                        this.enemyManager.removeEnemy(nearestEnemy);
                    }
                    this.effectsManager.createExplosion(targetPos, 0xFFFFAA, 0.5);
                }
                return;
            }
            
            const currentPos = new THREE.Vector3().lerpVectors(startPos, targetPos, progress);
            projectile.mesh.position.copy(currentPos);
            projectile.mesh.rotation.y += 0.3;
            
            requestAnimationFrame(moveProjectile);
        };
        
        moveProjectile();
        
        // Start cooldown
        this.normalAttack.currentCooldown = this.normalAttack.cooldown;
        return true;
    }
    
    useSkill(skillNumber) {
        const skill = this.skills[skillNumber];
        
        if (!skill) return false;
        
        // Check if skill is on cooldown
        if (skill.currentCooldown > 0) {
            return false;
        }
        
        // Check if player has enough energy
        if (!this.player.useEnergy(skill.energyCost)) {
            return false;
        }
        
        // Activate skill
        this.activateSkill(skillNumber, skill);
        
        // Start cooldown
        skill.currentCooldown = skill.cooldown;
        this.updateCooldownDisplay(skillNumber, skill);
        
        return true;
    }
    
    activateSkill(skillNumber, skill) {
        const playerPos = this.player.getPosition();
        
        switch(skillNumber) {
            case 1: // Light Orb
                this.castLightOrb(playerPos, skill);
                break;
            case 2: // Divine Lightning
                this.castDivineLightning(playerPos, skill);
                break;
            case 3: // Light Burst
                this.castLightBurst(playerPos, skill);
                break;
            case 4: // Divine Wrath
                this.castDivineWrath(playerPos, skill);
                break;
        }
    }
    
    castLightOrb(playerPos, skill) {
        // Find nearest enemy
        const enemies = this.enemyManager.enemies.filter(e => !e.isDead);
        if (enemies.length === 0) return;
        
        let nearestEnemy = enemies[0];
        let minDistance = playerPos.distanceTo(nearestEnemy.getPosition());
        
        enemies.forEach(enemy => {
            const dist = playerPos.distanceTo(enemy.getPosition());
            if (dist < minDistance) {
                minDistance = dist;
                nearestEnemy = enemy;
            }
        });
        
        // Create projectile
        const projectile = this.createProjectile(
            playerPos,
            nearestEnemy.getPosition(),
            0xFFD700,
            0.3
        );
        
        // Animate projectile
        const startPos = playerPos.clone();
        const targetPos = nearestEnemy.getPosition();
        let progress = 0;
        const speed = 15;
        
        const moveProjectile = () => {
            progress += 0.016 * speed;
            
            if (progress >= 1 || !projectile.mesh) {
                if (projectile.mesh) {
                    this.scene.remove(projectile.mesh);
                }
                
                // Deal damage on impact
                if (!nearestEnemy.isDead) {
                    if (nearestEnemy.takeDamage(skill.damage)) {
                        this.enemyManager.removeEnemy(nearestEnemy);
                    }
                    this.effectsManager.createExplosion(targetPos, 0xFFD700, 1);
                }
                return;
            }
            
            const currentPos = new THREE.Vector3().lerpVectors(startPos, targetPos, progress);
            projectile.mesh.position.copy(currentPos);
            projectile.mesh.rotation.y += 0.2;
            
            requestAnimationFrame(moveProjectile);
        };
        
        moveProjectile();
    }
    
    castDivineLightning(playerPos, skill) {
        // Hit all enemies in range with sun rays
        const enemiesInRange = this.enemyManager.getEnemiesInRange(playerPos, skill.range);
        
        enemiesInRange.forEach((enemy, index) => {
            setTimeout(() => {
                // Create sun ray beam effect
                this.createSunRay(playerPos, enemy.getPosition());
                
                // Deal damage
                if (enemy.takeDamage(skill.damage)) {
                    this.enemyManager.removeEnemy(enemy);
                }
                
                // Create golden explosion at impact
                this.effectsManager.createExplosion(enemy.getPosition(), 0xFFD700, 1);
            }, index * 50); // Stagger the rays
        });
    }
    
    createSunRay(startPos, targetPos) {
        // Create a thick yellow beam using cylinder mesh
        const direction = new THREE.Vector3().subVectors(targetPos, startPos);
        const length = direction.length();
        
        // Create yellow cylinder beam
        const geometry = new THREE.CylinderGeometry(0.2, 0.2, length, 8);
        const material = new THREE.MeshBasicMaterial({
            color: 0xFFFF00, // Bright yellow
            transparent: true,
            opacity: 1.0
        });
        
        const beam = new THREE.Mesh(geometry, material);
        
        // Position and rotate beam to connect start and end points
        const midPoint = new THREE.Vector3().addVectors(startPos, targetPos).multiplyScalar(0.5);
        beam.position.copy(midPoint);
        beam.lookAt(targetPos);
        beam.rotateX(Math.PI / 2);
        
        this.scene.add(beam);
        
        // Animate beam fade out
        let opacity = 1.0;
        const fadeBeam = () => {
            opacity -= 0.08;
            
            if (opacity <= 0 || !beam) {
                if (beam) {
                    this.scene.remove(beam);
                }
                return;
            }
            
            beam.material.opacity = opacity;
            
            requestAnimationFrame(fadeBeam);
        };
        
        fadeBeam();
    }
    
    castLightBurst(playerPos, skill) {
        // Create expanding burst
        const enemiesInRange = this.enemyManager.getEnemiesInRange(playerPos, skill.range);
        
        // Visual effect - expanding sphere
        const geometry = new THREE.SphereGeometry(0.5, 32, 32);
        const material = new THREE.MeshBasicMaterial({
            color: 0xFFFFFF,
            transparent: true,
            opacity: 0.8
        });
        const burst = new THREE.Mesh(geometry, material);
        burst.position.copy(playerPos);
        this.scene.add(burst);
        
        let scale = 1;
        const maxScale = skill.range * 2;
        
        const expandBurst = () => {
            scale += 0.5;
            
            if (scale > maxScale || !burst) {
                if (burst) {
                    this.scene.remove(burst);
                }
                return;
            }
            
            burst.scale.set(scale, scale, scale);
            burst.material.opacity = 0.8 * (1 - scale / maxScale);
            
            requestAnimationFrame(expandBurst);
        };
        
        expandBurst();
        
        // Deal damage
        enemiesInRange.forEach(enemy => {
            if (enemy.takeDamage(skill.damage)) {
                this.enemyManager.removeEnemy(enemy);
            }
        });
    }
    
    castDivineWrath(playerPos, skill) {
        // Ultimate ability - massive area damage
        const enemiesInRange = this.enemyManager.getEnemiesInRange(playerPos, skill.range);
        
        // Create multiple lightning strikes
        enemiesInRange.forEach((enemy, index) => {
            setTimeout(() => {
                this.effectsManager.createLightning(
                    new THREE.Vector3(playerPos.x, playerPos.y + 10, playerPos.z),
                    enemy.getPosition()
                );
                
                if (enemy.takeDamage(skill.damage)) {
                    this.enemyManager.removeEnemy(enemy);
                }
                
                this.effectsManager.createExplosion(enemy.getPosition(), 0xFFD700, 2);
            }, index * 100);
        });
        
        // Create massive shockwave
        this.effectsManager.createShockwave(playerPos, skill.range, 0xFFD700);
        
        // Screen flash effect
        this.effectsManager.createScreenFlash(0xFFFFFF);
    }
    
    createProjectile(startPos, targetPos, color, size) {
        const geometry = new THREE.SphereGeometry(size, 16, 16);
        const material = new THREE.MeshBasicMaterial({
            color: color,
            transparent: true,
            opacity: 0.9
        });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.copy(startPos);
        this.scene.add(mesh);
        
        // Add glow effect
        const glowGeometry = new THREE.SphereGeometry(size * 1.5, 16, 16);
        const glowMaterial = new THREE.MeshBasicMaterial({
            color: color,
            transparent: true,
            opacity: 0.3
        });
        const glow = new THREE.Mesh(glowGeometry, glowMaterial);
        mesh.add(glow);
        
        return { mesh, material, glow };
    }
    
    updateCooldownDisplay(skillNumber, skill) {
        const cooldownElement = document.getElementById(`cooldown-${skillNumber}`);
        const skillCard = document.querySelector(`.skill-card[data-skill="${skillNumber}"]`);
        
        if (cooldownElement && skillCard) {
            if (skill.currentCooldown > 0) {
                cooldownElement.textContent = Math.ceil(skill.currentCooldown);
                skillCard.classList.add('on-cooldown');
            } else {
                cooldownElement.textContent = '';
                skillCard.classList.remove('on-cooldown');
            }
        }
        
        // Update mobile button cooldowns
        const mobileCooldown = document.getElementById(`mobile-cooldown-${skillNumber}`);
        const mobileBtn = document.querySelector(`.mobile-skill[data-skill="${skillNumber}"]`);
        
        if (mobileCooldown && mobileBtn) {
            if (skill.currentCooldown > 0) {
                mobileCooldown.textContent = Math.ceil(skill.currentCooldown);
                mobileBtn.classList.add('on-cooldown');
            } else {
                mobileCooldown.textContent = '';
                mobileBtn.classList.remove('on-cooldown');
            }
        }
    }
    
    updateEnergyState() {
        // Check each skill and update UI based on available energy
        Object.keys(this.skills).forEach(skillNumber => {
            const skill = this.skills[skillNumber];
            const skillCard = document.querySelector(`.skill-card[data-skill="${skillNumber}"]`);
            
            if (!skillCard) return;
            
            // Check if player has enough energy for this skill
            const hasEnoughEnergy = this.player.energy >= skill.energyCost;
            
            // Only apply insufficient-energy class if skill is not on cooldown
            if (!hasEnoughEnergy && skill.currentCooldown === 0) {
                skillCard.classList.add('insufficient-energy');
            } else {
                skillCard.classList.remove('insufficient-energy');
            }
        });
    }
    
    reset() {
        Object.values(this.skills).forEach(skill => {
            skill.currentCooldown = 0;
        });
        
        // Clear all cooldown displays
        for (let i = 1; i <= 4; i++) {
            this.updateCooldownDisplay(i, this.skills[i]);
        }
    }
}
