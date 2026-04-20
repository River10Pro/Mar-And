// Variables globales
let zoom = 1;
let offsetX = 0;
let offsetY = 0;

const gravitySlider = document.getElementById("gravity");
const timeSlider = document.getElementById("time");
const densitySlider = document.getElementById("density");
const chaosSlider = document.getElementById("chaos");

// 🎛️ GRAVEDAD (oninput: continuo)
if(gravitySlider) {
    gravitySlider.oninput = (e) => config.gravedad = parseFloat(e.target.value);
}

// ⏱️ TIEMPO (oninput: continuo)
if(timeSlider) {
    timeSlider.oninput = (e) => config.tiempo = parseFloat(e.target.value);
}

// 🌌 DENSIDAD (onchange: al soltar)
if(densitySlider) {
    densitySlider.onchange = (e) => crearParticulas(parseInt(e.target.value));
}

// 💥 CAOS (onchange: impulso único y reseteo)
if(chaosSlider) {
    chaosSlider.onchange = (e) => {
        let c = parseFloat(e.target.value);
        particulas.forEach(p => {
            p.vx += (Math.random() - 0.5) * c;
            p.vy += (Math.random() - 0.5) * c;
            p.trail = []; // Limpiamos rastro por el salto
        });
        e.target.value = 0; // 🛠️ MEJORA: Resorte. Vuelve a 0 para poder usarlo de nuevo fácilmente.
    };
}

// 🔍 ZOOM (rueda mouse)
window.addEventListener("wheel", (e) => {
    zoom += e.deltaY * -0.001;
    zoom = Math.max(0.2, Math.min(3, zoom)); // Límite de zoom entre 0.2x y 3x
});

// 🖱️ MOVER CÁMARA
let dragging = false;

window.onmousedown = (e) => { 
    // 🛠️ MEJORA: Evitar mover la cámara si haces clic en el panel o en un slider
    if (e.target.closest('.panel')) return; 
    
    dragging = true; 
};

window.onmouseup = () => dragging = false;

window.onmousemove = (e) => {
    if (dragging) {
        offsetX += e.movementX / zoom;
        offsetY += e.movementY / zoom;
    }
};

// 🕳️ DOBLE CLIC: CREAR AGUJERO NEGRO
window.addEventListener("dblclick", (e) => {
    // 🛠️ MEJORA: No crear agujeros negros si hacemos doble clic en la interfaz
    if (e.target.closest('.panel')) return; 

    // 🛠️ MEJORA: Cálculo matemático ajustado para cuando el canvas escala desde el centro
    let x = (e.clientX - canvas.width / 2) / zoom - offsetX + canvas.width / 2;
    let y = (e.clientY - canvas.height / 2) / zoom - offsetY + canvas.height / 2;

    crearAgujeroNegro(x, y);
});

// FUNCIÓN: Crear el agujero negro
function crearAgujeroNegro(x, y) {
    particulas.push({
        x: x,
        y: y,
        vx: 0,
        vy: 0,
        masa: config.masaMaxima + 5, // Suficiente masa para ser agujero negro directo
        esAgujeroNegro: true,
        trail: []
    });
}

// 🔄 RESET
function reset() {
    offsetX = 0;
    offsetY = 0;
    zoom = 1;
    let densidadActual = densitySlider ? densitySlider.value : 80;
    crearParticulas(densidadActual);
}