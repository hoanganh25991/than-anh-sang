export class EffectsManager {
    constructor(scene) {
        this.scene = scene;
        this.activeEffects = [];
    }
    
    createExplosion(position, color, scale = 1) {
        // Create particle explosion
        const particleCount = 20;
        const particles = [];
        
        for (let i = 0; i < particleCount; i++) {
            const geometry = new THREE.SphereGeometry(0.1 * scale, 8, 8);
            const material = new THREE.MeshBasicMaterial({
                color: color,
                transparent: true,
                opacity: 1
            });
            const particle = new THREE.Mesh(geometry, material);
            
            particle.position.copy(position);
            
            // Random velocity
            const velocity = new THREE.Vector3(
                (Math.random() - 0.5) * 10,
                (Math.random() - 0.5) * 10,
                (Math.random() - 0.5) * 10
            );
            
            particle.userData.velocity = velocity;
            particle.userData.life = 1.0;
            
            this.scene.add(particle);
            particles.push(particle);
        }
        
        // Animate particles
        const animateExplosion = () => {
            let allDead = true;
            
            particles.forEach(particle => {
                if (particle.userData.life > 0) {
                    allDead = false;
                    
                    particle.position.add(particle.userData.velocity.clone().multiplyScalar(0.016));
                    particle.userData.velocity.multiplyScalar(0.95); // Friction
                    particle.userData.life -= 0.02;
                    particle.material.opacity = particle.userData.life;
                    particle.scale.multiplyScalar(0.98);
                }
            });
            
            if (!allDead) {
                requestAnimationFrame(animateExplosion);
            } else {
                particles.forEach(particle => this.scene.remove(particle));
            }
        };
        
        animateExplosion();
    }
    
    createLightning(startPos, endPos) {
        // Create lightning bolt effect
        const segments = 8;
        const points = [];
        
        for (let i = 0; i <= segments; i++) {
            const t = i / segments;
            const point = new THREE.Vector3().lerpVectors(startPos, endPos, t);
            
            // Add random jitter
            if (i > 0 && i < segments) {
                point.x += (Math.random() - 0.5) * 2;
                point.y += (Math.random() - 0.5) * 2;
                point.z += (Math.random() - 0.5) * 2;
            }
            
            points.push(point);
        }
        
        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const material = new THREE.LineBasicMaterial({
            color: 0x00FFFF,
            linewidth: 3
        });
        
        const lightning = new THREE.Line(geometry, material);
        this.scene.add(lightning);
        
        // Add glow effect
        const glowGeometry = new THREE.BufferGeometry().setFromPoints(points);
        const glowMaterial = new THREE.LineBasicMaterial({
            color: 0xFFFFFF,
            transparent: true,
            opacity: 0.5,
            linewidth: 5
        });
        const glow = new THREE.Line(glowGeometry, glowMaterial);
        this.scene.add(glow);
        
        // Remove after brief duration
        setTimeout(() => {
            this.scene.remove(lightning);
            this.scene.remove(glow);
        }, 150);
    }
    
    createShockwave(position, maxRadius, color) {
        const geometry = new THREE.RingGeometry(0.1, 0.5, 32);
        const material = new THREE.MeshBasicMaterial({
            color: color,
            transparent: true,
            opacity: 0.8,
            side: THREE.DoubleSide
        });
        
        const shockwave = new THREE.Mesh(geometry, material);
        shockwave.position.copy(position);
        shockwave.rotation.x = -Math.PI / 2;
        this.scene.add(shockwave);
        
        let scale = 1;
        const maxScale = maxRadius * 2;
        
        const expandShockwave = () => {
            scale += 0.8;
            
            if (scale > maxScale) {
                this.scene.remove(shockwave);
                return;
            }
            
            shockwave.scale.set(scale, scale, 1);
            shockwave.material.opacity = 0.8 * (1 - scale / maxScale);
            
            requestAnimationFrame(expandShockwave);
        };
        
        expandShockwave();
    }
    
    createScreenFlash(color) {
        const flashDiv = document.createElement('div');
        flashDiv.style.position = 'fixed';
        flashDiv.style.top = '0';
        flashDiv.style.left = '0';
        flashDiv.style.width = '100vw';
        flashDiv.style.height = '100vh';
        flashDiv.style.backgroundColor = `#${color.toString(16).padStart(6, '0')}`;
        flashDiv.style.opacity = '0.6';
        flashDiv.style.pointerEvents = 'none';
        flashDiv.style.zIndex = '50';
        flashDiv.style.transition = 'opacity 0.3s';
        
        document.body.appendChild(flashDiv);
        
        setTimeout(() => {
            flashDiv.style.opacity = '0';
            setTimeout(() => {
                document.body.removeChild(flashDiv);
            }, 300);
        }, 50);
    }
    
    createHitEffect(position, color) {
        const geometry = new THREE.SphereGeometry(0.3, 16, 16);
        const material = new THREE.MeshBasicMaterial({
            color: color,
            transparent: true,
            opacity: 1
        });
        
        const hit = new THREE.Mesh(geometry, material);
        hit.position.copy(position);
        this.scene.add(hit);
        
        let scale = 1;
        
        const animate = () => {
            scale += 0.2;
            
            if (scale > 3) {
                this.scene.remove(hit);
                return;
            }
            
            hit.scale.set(scale, scale, scale);
            hit.material.opacity = 1 - (scale - 1) / 2;
            
            requestAnimationFrame(animate);
        };
        
        animate();
    }
    
    createTrail(startPos, endPos, color, duration = 0.5) {
        const points = [startPos.clone(), endPos.clone()];
        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const material = new THREE.LineBasicMaterial({
            color: color,
            transparent: true,
            opacity: 0.8,
            linewidth: 2
        });
        
        const trail = new THREE.Line(geometry, material);
        this.scene.add(trail);
        
        setTimeout(() => {
            this.scene.remove(trail);
        }, duration * 1000);
    }
    
    update(deltaTime) {
        // Update any persistent effects here
        this.activeEffects = this.activeEffects.filter(effect => {
            effect.life -= deltaTime;
            if (effect.life <= 0) {
                if (effect.mesh) {
                    this.scene.remove(effect.mesh);
                }
                return false;
            }
            return true;
        });
    }
    
    cleanup() {
        this.activeEffects.forEach(effect => {
            if (effect.mesh) {
                this.scene.remove(effect.mesh);
            }
        });
        this.activeEffects = [];
    }
}
