/* ---------------- Background Particles ---------------- */

// Uses particles.js (loaded from the CDN before this file)
function initializeParticles() {
    const container = document.querySelector("#particlesjs");

    if (!container || typeof particlesJS !== "function") {
        return;
    }

    // Skip the background animation for visitors who prefer reduced motion
    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    if (reducedMotion) {
        return;
    }

    particlesJS("particlesjs", {

        /* ---------------- Particle Appearance ---------------- */

        "particles": {
            "number": {
                "value": 80,
                "density": {
                    "enable": true,
                    "value_area": 800
                }
            },
            "color": {
                "value": "#ffffff"
            },
            "shape": {
                "type": "circle",
                "stroke": {
                    "width": 0,
                    "color": "#ffffff"
                }
            },
            "opacity": {
                "value": 0.22,
                "random": false
            },
            "size": {
                "value": 3,
                "random": true
            },

            /* ---------------- Lines Between Particles ---------------- */

            "line_linked": {
                "enable": true,
                "distance": 150,
                "color": "#ffffff",
                "opacity": 0.12,
                "width": 1
            },

            /* ---------------- Particle Movement ---------------- */

            "move": {
                "enable": true,
                "speed": 2,
                "direction": "none",
                "random": false,
                "straight": false,
                "out_mode": "out"
            }
        },

        /* ---------------- Mouse Interaction ---------------- */

        "interactivity": {
            "detect_on": "window",
            "events": {
                "onhover": {
                    "enable": true,
                    "mode": "repulse"
                },
                "onclick": {
                    "enable": true,
                    "mode": "grab"
                },
                "resize": true
            },
            "modes": {
                "grab": {
                    "distance": 1000,
                    "line_linked": {
                        "opacity": 0.4
                    }
                },
                "repulse": {
                    "distance": 150,
                    "duration": 200
                }
            }
        },
        "retina_detect": true
    });
}


/* ---------------- Start Particles ---------------- */

document.addEventListener("DOMContentLoaded", initializeParticles);