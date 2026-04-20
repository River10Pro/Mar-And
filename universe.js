// --- CONFIGURACIÓN DE ESCENA ---
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 5000);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

// 🛠️ MEJORA 2: Activar Sombras en el motor
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap; // Sombras más suaves
document.body.appendChild(renderer.domElement);

// --- CONTROLES ---
const controls = new THREE.OrbitControls(camera, renderer.domElement);
camera.position.set(0, 50, 100);
controls.enableDamping = true; 

// 🛠️ MEJORA 1: Hacer el diseño responsivo (Resize)
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// --- ILUMINACIÓN DINÁMICA ---
const sunLight = new THREE.PointLight(0xffffff, 10, 1000);
sunLight.castShadow = true; // El Sol proyecta sombras
// Optimizamos la resolución de la sombra
sunLight.shadow.mapSize.width = 1024;
sunLight.shadow.mapSize.height = 1024;
scene.add(sunLight);

// Luz ambiental para ver el lado oscuro sutilmente
scene.add(new THREE.AmbientLight(0x050505));

// --- CREACIÓN DEL SOL ---
const sunGeo = new THREE.SphereGeometry(8, 64, 64);
const sunMat = new THREE.MeshBasicMaterial({ color: 0xffcc00 });
const sun = new THREE.Mesh(sunGeo, sunMat);

// 🛠️ MEJORA 3: Resplandor Solar (Halo)
const glowGeo = new THREE.SphereGeometry(9.5, 32, 32);
const glowMat = new THREE.MeshBasicMaterial({
    color: 0xffaa00,
    transparent: true,
    opacity: 0.4,
    blending: THREE.AdditiveBlending, // Mezcla aditiva para efecto de luz pura
    side: THREE.BackSide
});
const sunGlow = new THREE.Mesh(glowGeo, glowMat);
sun.add(sunGlow); // Lo añadimos como hijo del sol para que se muevan juntos
scene.add(sun);

// --- FUNCIÓN DE PLANETAS MEJORADA ---
function crearPlaneta(size, distance, speed, hexColor) {
    const geo = new THREE.SphereGeometry(size, 32, 32);
    const mat = new THREE.MeshStandardMaterial({ 
        color: hexColor,
        roughness: 0.7,
        metalness: 0.2,
        emissive: hexColor,
        emissiveIntensity: 0.05 
    });
    
    const planet = new THREE.Mesh(geo, mat);
    planet.userData = { distance, angle: Math.random() * Math.PI * 2, speed };
    
    // 🛠️ MEJORA 2: Los planetas proyectan y reciben sombras
    planet.castShadow = true;
    planet.receiveShadow = true;

    // "Anillo de atmósfera"
    const atmoGeo = new THREE.SphereGeometry(size * 1.05, 32, 32);
    const atmoMat = new THREE.MeshBasicMaterial({ 
        color: hexColor, 
        transparent: true, 
        opacity: 0.15, 
        blending: THREE.AdditiveBlending, // La atmósfera también se ve mejor con mezcla aditiva
        side: THREE.BackSide 
    });
    const atmo = new THREE.Mesh(atmoGeo, atmoMat);
    planet.add(atmo);

    scene.add(planet);
    return planet;
}

// Creamos los planetas
const earth = crearPlaneta(2.5, 30, 0.01, 0x2255ff);
const mars = crearPlaneta(1.8, 45, 0.008, 0xff4422);
const jupiter = crearPlaneta(6, 75, 0.004, 0xffaa88);

// --- CINTURÓN DE ASTEROIDES ---
let meteoritos = [];
const meteorGeo = new THREE.IcosahedronGeometry(0.5, 0); 
const meteorMat = new THREE.MeshStandardMaterial({ color: 0x666666, roughness: 0.8 }); // Material fuera del loop para optimizar memoria

for (let i = 0; i < 150; i++) {
    const meteor = new THREE.Mesh(meteorGeo, meteorMat);
    
    const dist = 55 + Math.random() * 15; 
    const angle = Math.random() * Math.PI * 2;
    
    meteor.position.set(Math.cos(angle)*dist, (Math.random()-0.5)*5, Math.sin(angle)*dist);
    meteor.userData = { orbitDist: dist, angle: angle, rotSpeed: Math.random() * 0.02 };
    
    meteor.castShadow = true;
    meteor.receiveShadow = true;
    
    scene.add(meteor);
    meteoritos.push(meteor);
}

// --- FONDO DE ESTRELLAS ---
const starsGeometry = new THREE.BufferGeometry();
const starVertices = [];
for (let i = 0; i < 2000; i++) {
    starVertices.push((Math.random()-0.5)*3000, (Math.random()-0.5)*3000, (Math.random()-0.5)*3000);
}
starsGeometry.setAttribute("position", new THREE.Float32BufferAttribute(starVertices, 3));
scene.add(new THREE.Points(starsGeometry, new THREE.PointsMaterial({ color: 0xffffff, size: 1.5 })));

// --- ANIMACIÓN ---
function animate() {
    requestAnimationFrame(animate);

    const tScale = 1; // Aquí podrías conectar tu input de "Time"

    sun.rotation.y += 0.002;

    // Órbitas Planetas
    [earth, mars, jupiter].forEach(p => {
        p.userData.angle += p.userData.speed * tScale;
        p.position.set(
            Math.cos(p.userData.angle) * p.userData.distance,
            0,
            Math.sin(p.userData.angle) * p.userData.distance
        );
        p.rotation.y += 0.01;
    });

    // Movimiento Orbital de Asteroides
    meteoritos.forEach(m => {
        m.userData.angle += 0.002 * tScale;
        m.position.x = Math.cos(m.userData.angle) * m.userData.orbitDist;
        m.position.z = Math.sin(m.userData.angle) * m.userData.orbitDist;
        m.rotation.x += m.userData.rotSpeed;
        m.rotation.y += m.userData.rotSpeed;
    });

    controls.update();
    renderer.render(scene, camera);
}
animate();

// --- FUNCIONES GLOBALES ---
window.resetCosmos = function() {
    [earth, mars, jupiter].forEach(p => p.userData.angle = 0);
};

window.bigBang = function() {
    meteoritos.forEach(m => {
        m.position.multiplyScalar(3); 
    });
};