// Wait for DOM to load
document.addEventListener('DOMContentLoaded', () => {
    initThreeJS();
    initCustomCursor();
    initTypewriter();
    initVanillaTilt();
    initMobileNav();
});

/* --- THREE.JS SOLAR SYSTEM BACKGROUND --- */
function initThreeJS() {
    const canvas = document.querySelector('#bg-canvas');
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x000000, 0.002); // Distance fog

    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    const renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
    
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);

    // 1. Starfield (Particles)
    const starGeometry = new THREE.BufferGeometry();
    const starCount = 5000;
    const posArray = new Float32Array(starCount * 3);

    for(let i = 0; i < starCount * 3; i++) {
        // Spread stars in a large area
        posArray[i] = (Math.random() - 0.5) * 50; 
    }

    starGeometry.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
    const starMaterial = new THREE.PointsMaterial({
        size: 0.02,
        color: 0xffffff,
        transparent: true
    });
    const starMesh = new THREE.Points(starGeometry, starMaterial);
    scene.add(starMesh);

    // 2. The Sun (Central Star)
    const sunGeometry = new THREE.SphereGeometry(2, 64, 64);
    const sunMaterial = new THREE.MeshBasicMaterial({ color: 0xffdd00 }); // Glowing yellow
    const sun = new THREE.Mesh(sunGeometry, sunMaterial);
    
    // Sun Glow (simulated with sprite)
    const spriteMaterial = new THREE.SpriteMaterial({ 
        map: new THREE.TextureLoader().load('https://threejs.org/examples/textures/sprites/glow.png'), 
        color: 0xffaa00, 
        transparent: true, 
        blending: THREE.AdditiveBlending 
    });
    const sunGlow = new THREE.Sprite(spriteMaterial);
    sunGlow.scale.set(15, 15, 1.0);
    sun.add(sunGlow);
    
    scene.add(sun);

    // 3. Planets
    const planets = [];
    
    function createPlanet(size, color, distance, speed, hasRing = false) {
        const geometry = new THREE.SphereGeometry(size, 32, 32);
        const material = new THREE.MeshStandardMaterial({ 
            color: color, 
            roughness: 0.7,
            metalness: 0.2
        });
        const planet = new THREE.Mesh(geometry, material);
        
        // Pivot point for orbit
        const pivot = new THREE.Object3D();
        pivot.add(planet);
        planet.position.x = distance;
        
        // Add Ring if needed
        if (hasRing) {
            const ringGeo = new THREE.RingGeometry(size * 1.4, size * 2.2, 32);
            const ringMat = new THREE.MeshBasicMaterial({ 
                color: color, 
                side: THREE.DoubleSide,
                transparent: true,
                opacity: 0.6
            });
            const ring = new THREE.Mesh(ringGeo, ringMat);
            ring.rotation.x = -Math.PI / 2;
            planet.add(ring);
        }

        scene.add(pivot);
        return { mesh: planet, pivot: pivot, speed: speed };
    }

    // Add Lights
    const ambientLight = new THREE.AmbientLight(0x404040); 
    scene.add(ambientLight);
    
    const pointLight = new THREE.PointLight(0xffffff, 2, 100); // Brighter Sun light
    scene.add(pointLight);

    // Create Detailed Solar System
    // Params: size, color, distance, speed, hasRing
    
    // Mercury (Gray/Brown)
    planets.push(createPlanet(0.2, 0xA5A5A5, 4, 0.02)); 
    
    // Venus (Yellowish/Orange)
    planets.push(createPlanet(0.35, 0xE3BB76, 6, 0.015)); 
    
    // Earth (Blue) - Added a small moon
    const earthSystem = createPlanet(0.35, 0x22A6F3, 8, 0.012);
    const moonGeo = new THREE.SphereGeometry(0.08, 16, 16);
    const moonMat = new THREE.MeshStandardMaterial({ color: 0x888888 });
    const moon = new THREE.Mesh(moonGeo, moonMat);
    moon.position.x = 0.6;
    earthSystem.mesh.add(moon);
    planets.push(earthSystem);
    
    // Mars (Red)
    planets.push(createPlanet(0.25, 0xDD4C22, 10, 0.01)); 
    
    // Jupiter (Orange/Banded)
    planets.push(createPlanet(0.8, 0xC88B3A, 13, 0.005)); 
    
    // Saturn (Pale Gold + Rings)
    planets.push(createPlanet(0.7, 0xE4D594, 16, 0.004, true)); 
    
    // Uranus (Cyan)
    planets.push(createPlanet(0.5, 0x93B8BE, 19, 0.003)); 
    
    // Neptune (Deep Blue)
    planets.push(createPlanet(0.5, 0x4B70DD, 22, 0.002));

    camera.position.z = 15;
    camera.position.y = 2;
    camera.lookAt(0,0,0);

    // 4. Scroll Interaction
    let scrollY = 0;
    window.addEventListener('scroll', () => {
        scrollY = window.scrollY;
    });

    // Mouse Interaction for subtle tilt
    let mouseX = 0;
    let mouseY = 0;
    document.addEventListener('mousemove', (event) => {
        mouseX = event.clientX / window.innerWidth - 0.5;
        mouseY = event.clientY / window.innerHeight - 0.5;
    });

    // Animation Loop
    function animate() {
        requestAnimationFrame(animate);

        // Rotate Stars
        starMesh.rotation.y += 0.0005;
        starMesh.rotation.x += 0.0002;

        // Rotate Planets
        planets.forEach(p => {
            p.pivot.rotation.y += p.speed;
            p.mesh.rotation.y += 0.01;
        });

        // Rotate Sun
        sun.rotation.y += 0.002;

        // Camera Movement based on Scroll
        // Move camera closer to sun/planets as we scroll
        camera.position.z = 15 - (scrollY * 0.005);
        camera.position.y = 2 - (scrollY * 0.002);
        
        // Subtle Mouse Parallax
        camera.position.x += (mouseX * 0.5 - camera.position.x) * 0.05;
        
        renderer.render(scene, camera);
    }
    
    animate();

    // Handle Window Resize
    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });
}

/* --- CUSTOM CURSOR --- */
function initCustomCursor() {
    const cursor = document.getElementById('cursor');
    const cursorBlur = document.getElementById('cursor-blur');

    document.addEventListener('mousemove', (e) => {
        cursor.style.left = e.clientX + 'px';
        cursor.style.top = e.clientY + 'px';
        
        cursorBlur.style.left = e.clientX + 'px';
        cursorBlur.style.top = e.clientY + 'px';
    });

    // Add hover effects for clickable elements
    const links = document.querySelectorAll('a, button, .card-3d');
    links.forEach(link => {
        link.addEventListener('mouseenter', () => {
            cursor.style.transform = 'translate(-50%, -50%) scale(1.5)';
            cursorBlur.style.transform = 'translate(-50%, -50%) scale(2)';
            cursorBlur.style.background = 'rgba(0, 255, 242, 0.1)';
        });
        link.addEventListener('mouseleave', () => {
            cursor.style.transform = 'translate(-50%, -50%) scale(1)';
            cursorBlur.style.transform = 'translate(-50%, -50%) scale(1)';
            cursorBlur.style.background = 'transparent';
        });
    });
}

/* --- OTHER UTILITIES --- */
function initTypewriter() {
    const textElement = document.getElementById('typewriter');
    if(!textElement) return;
    
    const texts = ["Artificial Intelligence.", "Neural Networks.", "Deep Learning.", "Robotics."];
    let count = 0;
    let index = 0;
    let currentText = '';
    let letter = '';

    (function type() {
        if (count === texts.length) count = 0;
        currentText = texts[count];
        letter = currentText.slice(0, ++index);
        textElement.textContent = letter;
        
        if (letter.length === currentText.length) {
            count++;
            index = 0;
            setTimeout(type, 2000);
        } else {
            setTimeout(type, 100);
        }
    })();
}

function initVanillaTilt() {
    // VanillaTilt is loaded via CDN, so we just check if it exists
    if(typeof VanillaTilt !== 'undefined') {
        VanillaTilt.init(document.querySelectorAll(".card-3d"), {
            max: 25,
            speed: 400,
            glare: true,
            "max-glare": 0.5,
        });
    }
}

function initMobileNav() {
    const hamburger = document.querySelector('.hamburger');
    const navLinks = document.querySelector('.nav-links');
    if(hamburger) {
        hamburger.addEventListener('click', () => {
            hamburger.classList.toggle('active');
            navLinks.classList.toggle('active');
        });
    }
}
