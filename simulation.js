// --- CONFIGURACIÓN E INTERFAZ ---
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

// Asegurar que el canvas ocupe toda la pantalla
function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

// --- ESTADO DEL COSMOS ---
let particulas = [];
let estrellas = [];
let mouse = { x: 0, y: 0, activo: false }; // Variable para el ratón

// Parámetros dinámicos (conectables a tu panel UI)
const config = {
    gravedad: 0.15,
    tiempo: 1,
    zoom: 1,
    friccion: 0.999, // Para evitar que el sistema se vuelva loco
    rastroLargo: 15,
    masaMaxima: 25   // Límite donde nace un Agujero Negro
};

// --- INTERACCIÓN CON RATÓN ---
window.addEventListener("mousedown", (e) => { mouse.activo = true; mouse.x = e.clientX; mouse.y = e.clientY; });
window.addEventListener("mousemove", (e) => { if (mouse.activo) { mouse.x = e.clientX; mouse.y = e.clientY; } });
window.addEventListener("mouseup", () => { mouse.activo = false; });
window.addEventListener("touchstart", (e) => { mouse.activo = true; mouse.x = e.touches[0].clientX; mouse.y = e.touches[0].clientY; });
window.addEventListener("touchmove", (e) => { if (mouse.activo) { mouse.x = e.touches[0].clientX; mouse.y = e.touches[0].clientY; } });
window.addEventListener("touchend", () => { mouse.activo = false; });


// --- INICIALIZACIÓN ---
function initFondo() {
    estrellas = Array.from({ length: 300 }, () => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: Math.random() * 1.5,
        brillo: Math.random()
    }));
}

function crearParticulas(n = 80) {
    particulas = [];
    for (let i = 0; i < n; i++) {
        particulas.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            vx: (Math.random() - 0.5) * 2,
            vy: (Math.random() - 0.5) * 2,
            masa: Math.random() * 2 + 1,
            esAgujeroNegro: false,
            trail: []
        });
    }
}

// --- LÓGICA FÍSICA ---
function actualizarFisica() {
    const g = config.gravedad;
    const t = config.tiempo;

    for (let i = 0; i < particulas.length; i++) {
        let p1 = particulas[i];

        // Atracción hacia el cursor si está activo
        if (mouse.activo) {
            let dxM = mouse.x - p1.x;
            let dyM = mouse.y - p1.y;
            let distSqM = dxM * dxM + dyM * dyM;
            let distM = Math.sqrt(distSqM) || 1;
            
            // Fuerza magnética/gravitatoria del usuario
            let forceMouse = 100 / (distSqM + 500); 
            p1.vx += (forceMouse * dxM) / distM;
            p1.vy += (forceMouse * dyM) / distM;
        }

        // Atracción entre partículas (N-Body)
        for (let j = i + 1; j < particulas.length; j++) {
            let p2 = particulas[j];
            let dx = p2.x - p1.x;
            let dy = p2.y - p1.y;
            let distSq = dx * dx + dy * dy;
            let dist = Math.sqrt(distSq) || 1;

            // Radio de colisión dinámico (los agujeros negros absorben de más lejos)
            let radioP1 = p1.esAgujeroNegro ? 8 : p1.masa;
            let radioP2 = p2.esAgujeroNegro ? 8 : p2.masa;

            // Colisión (Fusión de masa)
            if (dist < (radioP1 + radioP2) * 0.8) {
                const masaTotal = p1.masa + p2.masa;
                // Conservación del momento lineal
                p1.vx = (p1.vx * p1.masa + p2.vx * p2.masa) / masaTotal;
                p1.vy = (p1.vy * p1.masa + p2.vy * p2.masa) / masaTotal;
                p1.masa = masaTotal;
                
                // Si pasa de la masa máxima, se vuelve agujero negro
                if(p1.masa > config.masaMaxima) p1.esAgujeroNegro = true;
                
                p1.trail = []; // Limpiamos rastro para que no dibuje líneas feas tras la fusión
                
                particulas.splice(j, 1);
                j--;
                continue;
            }

            // Fuerza gravitatoria (Suavizada para evitar fuerzas infinitas)
            let fuerza = (g * p1.masa * p2.masa) / (distSq + 100);
            let fx = (fuerza * dx) / dist;
            let fy = (fuerza * dy) / dist;

            p1.vx += fx / p1.masa;
            p1.vy += fy / p1.masa;
            p2.vx -= fx / p2.masa;
            p2.vy -= fy / p2.masa;
        }

        // Aplicar movimiento y fricción espacial
        p1.vx *= config.friccion;
        p1.vy *= config.friccion;
        p1.x += p1.vx * t;
        p1.y += p1.vy * t;

        // Rebote sutil en bordes para no perder las partículas (con limpieza de trail)
        let rebotado = false;
        if (p1.x < 0 || p1.x > canvas.width) { p1.vx *= -0.5; p1.x = Math.max(0, Math.min(canvas.width, p1.x)); rebotado = true; }
        if (p1.y < 0 || p1.y > canvas.height) { p1.vy *= -0.5; p1.y = Math.max(0, Math.min(canvas.height, p1.y)); rebotado = true; }
        
        if(rebotado) p1.trail = [];

        // Gestión de rastro
        p1.trail.push({ x: p1.x, y: p1.y });
        if (p1.trail.length > config.rastroLargo) p1.trail.shift();
    }
}

// --- RENDERIZADO 2D ---
function dibujar() {
    // Fondo con rastro (Motion Blur)
    ctx.fillStyle = "rgba(0, 0, 8, 0.25)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Estrellas titilantes
    estrellas.forEach(e => {
        ctx.fillStyle = `rgba(255, 255, 255, ${0.3 + Math.abs(Math.sin(Date.now() * 0.001 + e.brillo * 10))})`;
        ctx.fillRect(e.x, e.y, e.size, e.size);
    });

    particulas.forEach(p => {
        // Dibujar rastro suavizado (Solo si no es agujero negro para dar efecto más misterioso)
        if (p.trail.length > 2 && !p.esAgujeroNegro) {
            ctx.beginPath();
            ctx.strokeStyle = "rgba(100, 150, 255, 0.2)";
            ctx.lineWidth = Math.min(p.masa * 0.4, 4);
            ctx.moveTo(p.trail[0].x, p.trail[0].y);
            for (let i = 1; i < p.trail.length; i++) {
                ctx.lineTo(p.trail[i].x, p.trail[i].y);
            }
            ctx.stroke();
        }

        if (p.esAgujeroNegro) {
            // Renderizado de Agujero Negro (Disco de acreción morado/azul)
            let grad = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 20);
            grad.addColorStop(0, "black");
            grad.addColorStop(0.3, "rgba(100, 0, 255, 0.8)"); // Morado oscuro
            grad.addColorStop(0.6, "rgba(0, 200, 255, 0.3)"); // Cyan
            grad.addColorStop(1, "transparent");

            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(p.x, p.y, 20, 0, Math.PI * 2);
            ctx.fill();
        } else {
            // Color según masa (Evolución estelar)
            let color;
            if (p.masa < 4) color = "#94a3b8";      // Asteroide
            else if (p.masa < 8) color = "#38bdf8";  // Planeta gaseoso
            else if (p.masa < 15) color = "#fbbf24"; // Estrella enana
            else color = "#f87171";                  // Gigante roja

            // Dibujar cuerpo con resplandor (Glow)
            let radio = p.masa * 2.5;
            let grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, radio);
            grad.addColorStop(0, "white");
            grad.addColorStop(0.2, color);
            grad.addColorStop(1, "transparent");

            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(p.x, p.y, radio, 0, Math.PI * 2);
            ctx.fill();
        }
    });
    
    // Dibujar indicador del ratón (cursor gravitatorio)
    if (mouse.activo) {
        ctx.beginPath();
        ctx.strokeStyle = "rgba(0, 255, 255, 0.5)";
        ctx.arc(mouse.x, mouse.y, 15, 0, Math.PI * 2);
        ctx.stroke();
    }
}

function loop() {
    actualizarFisica();
    dibujar();
    requestAnimationFrame(loop);
}

// --- EXPORTAR FUNCIONES PARA EL PANEL ---
window.bigBang2D = function() {
    particulas.forEach(p => {
        p.vx += (Math.random() - 0.5) * 15;
        p.vy += (Math.random() - 0.5) * 15;
        p.trail = []; // Limpiamos rastro para el salto visual
    });
};

window.reiniciarSimulacion = function() {
    crearParticulas(document.getElementById('density')?.value || 80);
};

// Inicio
initFondo();
crearParticulas();
loop();