import { Player } from './modules/player.js';
import { EnemyManager } from './modules/enemies.js';
import { SkillManager } from './modules/skills.js';
import { EffectsManager } from './modules/effects.js';
import { Environment } from './modules/environment.js';

class Game {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.gameOverScreen = document.getElementById('game-over');
        this.restartBtn = document.getElementById('restart-btn');
        this.startScreen = document.getElementById('start-screen');
        this.startBtn = document.getElementById('start-btn');
        this.hud = document.getElementById('hud');
        
        this.isGameOver = false;
        this.gameStarted = false;
        this.score = 0;
        this.keys = {};
        
        // Hide HUD initially
        if (this.hud) this.hud.style.display = 'none';
        
        this.init();
        this.setupEventListeners();
        this.animate();
    }
    
    init() {
        // Create scene
        this.scene = new THREE.Scene();
        this.scene.fog = new THREE.Fog(0x000011, 10, 100);
        
        // Create camera
        this.camera = new THREE.PerspectiveCamera(
            75,
            window.innerWidth / window.innerHeight,
            0.1,
            1000
        );
        this.camera.position.set(0, 15, 20);
        this.camera.lookAt(0, 0, 0);
        
        // Create renderer
        this.renderer = new THREE.WebGLRenderer({
            canvas: this.canvas,
            antialias: true
        });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        
        // Initialize game components
        this.environment = new Environment(this.scene);
        this.player = new Player(this.scene);
        this.enemyManager = new EnemyManager(this.scene);
        this.effectsManager = new EffectsManager(this.scene);
        this.skillManager = new SkillManager(
            this.scene,
            this.player,
            this.enemyManager,
            this.effectsManager
        );
        
        // Pass camera reference to enemy manager for health bars
        this.enemyManager.setCamera(this.camera);
        
        // Clock for delta time
        this.clock = new THREE.Clock();
        this.damageTimer = 0;
        
        this.updateScore();
    }
    
    setupEventListeners() {
        // Keyboard input
        window.addEventListener('keydown', (e) => {
            this.keys[e.key] = true;
            
            // Normal attack (left mouse button simulation via 'f' or auto-attack)
            if (e.key === 'f' || e.key === 'F') {
                this.skillManager.useNormalAttack();
            }
            // Skill keys
            else if (e.key === 'q' || e.key === 'Q') {
                this.skillManager.useSkill(1);
            } else if (e.key === 'w' || e.key === 'W') {
                this.skillManager.useSkill(2);
            } else if (e.key === 'e' || e.key === 'E') {
                this.skillManager.useSkill(3);
            } else if (e.key === 'r' || e.key === 'R') {
                this.skillManager.useSkill(4);
            }
        });
        
        window.addEventListener('keyup', (e) => {
            this.keys[e.key] = false;
        });
        
        // Mouse movement for camera rotation
        let isDragging = false;
        let previousMousePosition = { x: 0, y: 0 };
        
        this.canvas.addEventListener('mousedown', (e) => {
            // Left click for normal attack
            if (e.button === 0) {
                this.skillManager.useNormalAttack();
            }
            isDragging = true;
            previousMousePosition = { x: e.clientX, y: e.clientY };
        });
        
        this.canvas.addEventListener('mousemove', (e) => {
            if (isDragging) {
                const deltaMove = {
                    x: e.clientX - previousMousePosition.x,
                    y: e.clientY - previousMousePosition.y
                };
                
                // Rotate camera around player
                const angleY = deltaMove.x * 0.005;
                const angleX = deltaMove.y * 0.005;
                
                // Get camera position relative to player
                const playerPos = this.player.getPosition();
                const offset = new THREE.Vector3().subVectors(this.camera.position, playerPos);
                
                // Rotate around Y axis
                const distance = Math.sqrt(offset.x * offset.x + offset.z * offset.z);
                let angle = Math.atan2(offset.x, offset.z);
                angle -= angleY;
                
                offset.x = Math.sin(angle) * distance;
                offset.z = Math.cos(angle) * distance;
                
                // Adjust height (with limits)
                offset.y = Math.max(5, Math.min(30, offset.y - angleX * 10));
                
                this.camera.position.copy(playerPos).add(offset);
                this.camera.lookAt(playerPos);
                
                previousMousePosition = { x: e.clientX, y: e.clientY };
            }
        });
        
        this.canvas.addEventListener('mouseup', () => {
            isDragging = false;
        });
        
        this.canvas.addEventListener('mouseleave', () => {
            isDragging = false;
        });
        
        // Window resize
        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });
        
        // Start button
        if (this.startBtn) {
            this.startBtn.addEventListener('click', () => {
                this.startGame();
            });
        }
        
        // Restart button
        this.restartBtn.addEventListener('click', () => {
            this.restart();
        });
        
        // Click on skill cards to use skills
        document.querySelectorAll('.skill-card').forEach((card, index) => {
            card.addEventListener('click', () => {
                this.skillManager.useSkill(index + 1);
            });
        });
        
        // Mobile controls
        this.setupMobileControls();
        
        // Toggle controls info
        const toggleBtn = document.getElementById('toggle-controls');
        const controlsInfo = document.getElementById('controls-info');
        let controlsVisible = true;
        
        if (toggleBtn && controlsInfo) {
            toggleBtn.addEventListener('click', () => {
                controlsVisible = !controlsVisible;
                if (controlsVisible) {
                    controlsInfo.classList.remove('hidden');
                    toggleBtn.textContent = '📖 ';
                } else {
                    controlsInfo.classList.add('hidden');
                    toggleBtn.textContent = '📖 ';
                }
            });
            
            // Auto-hide controls after 5 seconds
            setTimeout(() => {
                controlsInfo.classList.add('hidden');
                controlsVisible = false;
            }, 5000);
        }
    }
    
    setupMobileControls() {
        // Joystick for movement
        const joystick = document.getElementById('joystick');
        const joystickBase = joystick.parentElement;
        
        let joystickActive = false;
        let joystickStartPos = { x: 0, y: 0 };
        
        const handleJoystickStart = (e) => {
            joystickActive = true;
            const touch = e.touches ? e.touches[0] : e;
            const rect = joystickBase.getBoundingClientRect();
            joystickStartPos = {
                x: rect.left + rect.width / 2,
                y: rect.top + rect.height / 2
            };
        };
        
        const handleJoystickMove = (e) => {
            if (!joystickActive) return;
            e.preventDefault();
            
            const touch = e.touches ? e.touches[0] : e;
            const deltaX = touch.clientX - joystickStartPos.x;
            const deltaY = touch.clientY - joystickStartPos.y;
            
            const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
            const maxDistance = 35;
            
            let x = deltaX;
            let y = deltaY;
            
            if (distance > maxDistance) {
                x = (deltaX / distance) * maxDistance;
                y = (deltaY / distance) * maxDistance;
            }
            
            joystick.style.transform = `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`;
            
            // Update movement keys based on joystick position
            this.keys['w'] = y < -10;
            this.keys['s'] = y > 10;
            this.keys['a'] = x < -10;
            this.keys['d'] = x > 10;
        };
        
        const handleJoystickEnd = () => {
            joystickActive = false;
            joystick.style.transform = 'translate(-50%, -50%)';
            this.keys['w'] = false;
            this.keys['s'] = false;
            this.keys['a'] = false;
            this.keys['d'] = false;
        };
        
        joystick.addEventListener('touchstart', handleJoystickStart);
        joystick.addEventListener('mousedown', handleJoystickStart);
        
        document.addEventListener('touchmove', handleJoystickMove);
        document.addEventListener('mousemove', handleJoystickMove);
        
        document.addEventListener('touchend', handleJoystickEnd);
        document.addEventListener('mouseup', handleJoystickEnd);
        
        // Mobile attack button (center)
        const attackBtn = document.getElementById('mobile-attack');
        if (attackBtn) {
            attackBtn.addEventListener('touchstart', (e) => {
                e.preventDefault();
                this.skillManager.useNormalAttack();
            });
            attackBtn.addEventListener('click', () => {
                this.skillManager.useNormalAttack();
            });
        }
        
        // Mobile skill buttons
        document.querySelectorAll('.mobile-skill[data-skill]').forEach(btn => {
            const skillNum = parseInt(btn.getAttribute('data-skill'));
            
            btn.addEventListener('touchstart', (e) => {
                e.preventDefault();
                this.skillManager.useSkill(skillNum);
            });
            
            btn.addEventListener('click', () => {
                this.skillManager.useSkill(skillNum);
            });
        });
    }
    
    update(deltaTime) {
        if (this.isGameOver || !this.gameStarted) return;
        
        // Update all game components
        this.player.update(deltaTime, this.keys);
        this.enemyManager.update(deltaTime, this.player.getPosition(), this.environment.getSafeZoneRadius());
        this.skillManager.update(deltaTime);
        this.effectsManager.update(deltaTime);
        this.environment.update(deltaTime);
        
        // Update camera to follow player
        const playerPos = this.player.getPosition();
        const cameraOffset = new THREE.Vector3().subVectors(this.camera.position, playerPos);
        const targetCameraPos = playerPos.clone().add(cameraOffset);
        this.camera.position.lerp(targetCameraPos, 0.1);
        this.camera.lookAt(playerPos);
        
        // Check enemy collisions with player
        this.damageTimer += deltaTime;
        if (this.damageTimer >= 0.5) { // Damage every 0.5 seconds
            if (this.enemyManager.checkCollisions(this.player.getPosition(), 1.5)) {
                const isDead = this.player.takeDamage(5);
                if (isDead) {
                    this.gameOver();
                }
                this.damageTimer = 0;
            }
        }
    }
    
    animate() {
        requestAnimationFrame(() => this.animate());
        
        const deltaTime = this.clock.getDelta();
        this.update(deltaTime);
        this.renderer.render(this.scene, this.camera);
    }
    
    updateScore() {
        const scoreElement = document.getElementById('score');
        if (scoreElement) {
            scoreElement.textContent = this.score;
        }
    }
    
    addScore(points) {
        this.score += points;
        this.updateScore();
    }
    
    gameOver() {
        this.isGameOver = true;
        this.gameOverScreen.classList.remove('hidden');
        
        const finalScore = document.getElementById('final-score');
        const finalKills = document.getElementById('final-kills');
        
        if (finalScore) finalScore.textContent = this.score;
        if (finalKills) finalKills.textContent = this.enemyManager.enemiesKilled;
    }
    
    startGame() {
        this.gameStarted = true;
        if (this.startScreen) this.startScreen.classList.add('hidden');
        if (this.hud) this.hud.style.display = 'block';
        this.clock.start();
    }
    
    restart() {
        this.isGameOver = false;
        this.gameStarted = true;
        this.score = 0;
        this.damageTimer = 0;
        
        this.gameOverScreen.classList.add('hidden');
        
        // Reset all game components
        this.player.reset();
        this.enemyManager.reset();
        this.skillManager.reset();
        this.effectsManager.cleanup();
        
        this.updateScore();
        this.clock.start();
    }
}

// Start the game when the page loads
window.addEventListener('DOMContentLoaded', () => {
    new Game();
});
