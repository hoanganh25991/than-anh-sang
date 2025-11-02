export class Environment {
    constructor(scene) {
        this.scene = scene;
        this.safeZoneRadius = 10; // Bán kính vùng an toàn
        this.tiles = [];
        this.tileSize = 100;
        this.viewDistance = 200;
        this.createInfiniteGround();
        this.createSafeZone();
        this.createLighting();
        this.createSkybox();
    }
    
    getSafeZoneRadius() {
        return this.safeZoneRadius;
    }
    
    createInfiniteGround() {
        // Tạo bản đồ vô tận với nhiều tiles
        const numTiles = 10; // Số lượng tiles ban đầu
        
        for (let x = -numTiles; x <= numTiles; x++) {
            for (let z = -numTiles; z <= numTiles; z++) {
                this.createTile(x, z);
            }
        }
        
        // Thêm grid vô tận
        const gridHelper = new THREE.GridHelper(1000, 100, 0x00FFFF, 0x0088FF);
        gridHelper.position.y = 0.05;
        gridHelper.material.opacity = 0.2;
        gridHelper.material.transparent = true;
        this.scene.add(gridHelper);
    }
    
    createTile(x, z) {
        const tileGeometry = new THREE.PlaneGeometry(this.tileSize, this.tileSize, 10, 10);
        const tileMaterial = new THREE.MeshPhongMaterial({
            color: 0x1a1a2e,
            emissive: 0x0f0f1e,
            emissiveIntensity: 0.3,
            shininess: 100,
            side: THREE.DoubleSide
        });
        
        const tile = new THREE.Mesh(tileGeometry, tileMaterial);
        tile.rotation.x = -Math.PI / 2;
        tile.position.set(x * this.tileSize, 0, z * this.tileSize);
        tile.receiveShadow = true;
        
        this.scene.add(tile);
        this.tiles.push({ mesh: tile, x, z });
    }
    
    createSafeZone() {
        // Tạo vùng an toàn hình tròn màu vàng ở giữa
        const safeZoneGroup = new THREE.Group();
        
        // Nền vùng an toàn
        const circleGeometry = new THREE.CircleGeometry(this.safeZoneRadius, 64);
        const circleMaterial = new THREE.MeshPhongMaterial({
            color: 0xFFD700,
            emissive: 0xFFD700,
            emissiveIntensity: 0.5,
            transparent: true,
            opacity: 0.3,
            side: THREE.DoubleSide
        });
        const circle = new THREE.Mesh(circleGeometry, circleMaterial);
        circle.rotation.x = -Math.PI / 2;
        circle.position.y = 0.15;
        safeZoneGroup.add(circle);
        
        // Viền sáng của vùng an toàn
        const ringGeometry = new THREE.RingGeometry(
            this.safeZoneRadius - 0.3,
            this.safeZoneRadius + 0.3,
            64
        );
        const ringMaterial = new THREE.MeshBasicMaterial({
            color: 0xFFD700,
            transparent: true,
            opacity: 0.8,
            side: THREE.DoubleSide
        });
        const ring = new THREE.Mesh(ringGeometry, ringMaterial);
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.2;
        safeZoneGroup.add(ring);
        
        // Thêm hiệu ứng hào quang xung quanh
        const auraGeometry = new THREE.RingGeometry(
            this.safeZoneRadius,
            this.safeZoneRadius + 2,
            64
        );
        const auraMaterial = new THREE.MeshBasicMaterial({
            color: 0xFFD700,
            transparent: true,
            opacity: 0.2,
            side: THREE.DoubleSide
        });
        const aura = new THREE.Mesh(auraGeometry, auraMaterial);
        aura.rotation.x = -Math.PI / 2;
        aura.position.y = 0.1;
        safeZoneGroup.add(aura);
        
        // Thêm các hạt sáng quay quanh vùng an toàn
        const particlesGeometry = new THREE.BufferGeometry();
        const particleCount = 100;
        const positions = [];
        
        for (let i = 0; i < particleCount; i++) {
            const angle = (Math.PI * 2 * i) / particleCount;
            const radius = this.safeZoneRadius;
            positions.push(
                Math.cos(angle) * radius,
                0.5,
                Math.sin(angle) * radius
            );
        }
        
        particlesGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        const particlesMaterial = new THREE.PointsMaterial({
            color: 0xFFD700,
            size: 0.3,
            transparent: true,
            opacity: 0.8
        });
        
        const particles = new THREE.Points(particlesGeometry, particlesMaterial);
        safeZoneGroup.add(particles);
        
        this.scene.add(safeZoneGroup);
        this.safeZone = circle;
        this.safeZoneRing = ring;
        this.safeZoneAura = aura;
        this.safeZoneParticles = particles;
    }
    
    createLighting() {
        // Ambient light for overall illumination
        const ambientLight = new THREE.AmbientLight(0x404040, 0.5);
        this.scene.add(ambientLight);
        
        // Directional light for shadows (sun-like)
        const directionalLight = new THREE.DirectionalLight(0xFFFFFF, 0.8);
        directionalLight.position.set(10, 20, 10);
        directionalLight.castShadow = true;
        directionalLight.shadow.mapSize.width = 2048;
        directionalLight.shadow.mapSize.height = 2048;
        directionalLight.shadow.camera.near = 0.5;
        directionalLight.shadow.camera.far = 500;
        this.scene.add(directionalLight);
        
        // Add some colored point lights for atmosphere
        const pointLight1 = new THREE.PointLight(0xFFD700, 1, 50);
        pointLight1.position.set(15, 5, 15);
        this.scene.add(pointLight1);
        
        const pointLight2 = new THREE.PointLight(0x00BFFF, 1, 50);
        pointLight2.position.set(-15, 5, -15);
        this.scene.add(pointLight2);
        
        const pointLight3 = new THREE.PointLight(0xFF00FF, 1, 50);
        pointLight3.position.set(-15, 5, 15);
        this.scene.add(pointLight3);
        
        const pointLight4 = new THREE.PointLight(0x00FF00, 1, 50);
        pointLight4.position.set(15, 5, -15);
        this.scene.add(pointLight4);
        
        this.lights = [pointLight1, pointLight2, pointLight3, pointLight4];
    }
    
    createSkybox() {
        // Create a dark, mystical sky with stars
        const skyGeometry = new THREE.SphereGeometry(500, 32, 32);
        const skyMaterial = new THREE.MeshBasicMaterial({
            color: 0x000011,
            side: THREE.BackSide
        });
        const sky = new THREE.Mesh(skyGeometry, skyMaterial);
        this.scene.add(sky);
        
        // Add stars
        const starsGeometry = new THREE.BufferGeometry();
        const starsMaterial = new THREE.PointsMaterial({
            color: 0xFFFFFF,
            size: 0.7,
            transparent: true,
            opacity: 0.8
        });
        
        const starsVertices = [];
        for (let i = 0; i < 1000; i++) {
            const x = (Math.random() - 0.5) * 1000;
            const y = Math.random() * 500;
            const z = (Math.random() - 0.5) * 1000;
            starsVertices.push(x, y, z);
        }
        
        starsGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starsVertices, 3));
        const stars = new THREE.Points(starsGeometry, starsMaterial);
        this.scene.add(stars);
        
        this.stars = stars;
    }
    
    update(deltaTime) {
        // Animate the safe zone ring
        if (this.safeZoneRing) {
            this.safeZoneRing.rotation.z += deltaTime * 0.5;
        }
        
        // Animate safe zone aura pulsing
        if (this.safeZoneAura) {
            const time = Date.now() * 0.001;
            const scale = 1 + Math.sin(time * 2) * 0.1;
            this.safeZoneAura.scale.set(scale, scale, 1);
        }
        
        // Rotate safe zone particles
        if (this.safeZoneParticles) {
            this.safeZoneParticles.rotation.y += deltaTime * 0.3;
        }
        
        // Pulse the colored lights
        const time = Date.now() * 0.001;
        this.lights.forEach((light, index) => {
            const offset = index * Math.PI / 2;
            light.intensity = 1 + Math.sin(time + offset) * 0.3;
        });
        
        // Slowly rotate stars
        if (this.stars) {
            this.stars.rotation.y += deltaTime * 0.02;
        }
    }
}
