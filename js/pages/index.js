/* ---------------- Page Initialization ---------------- */

document.addEventListener("DOMContentLoaded", () => {
    initializeHome();
});


/* ---------------- Home Page ---------------- */

function initializeHome() {
    initializeHackerText();
    initializeToothSparkle();
}


/* ---------------- Hacker Text Animation ---------------- */

function initializeHackerText() {
    const letters = document.querySelectorAll(".hacker-letter");

    if (!letters.length) return;

    const characters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%&*+=";

    const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) return;


    /* ---------------- Store Original Characters ---------------- */

    letters.forEach(letter => {
        letter.dataset.original = letter.textContent;
        letter.dataset.scrambling = "false";
    });


    /* ---------------- Lock Letter Widths ---------------- */

    function lockLetterWidths() {
        letters.forEach(letter => {
            letter.textContent = letter.dataset.original;
            letter.style.width = "auto";
        });

        letters.forEach(letter => {
            const width = letter.getBoundingClientRect().width;
            letter.style.width = `${width}px`;
        });
    }


    /* ---------------- Scramble Individual Letter ---------------- */

    function scrambleLetter(letter) {
        if (letter.dataset.scrambling === "true") return;

        letter.dataset.scrambling = "true";

        const originalCharacter = letter.dataset.original;
        const duration = 600;
        const interval = 100;

        let elapsed = 0;

        letter.classList.add("is-scrambling");

        const animation = setInterval(() => {
            letter.textContent = characters[
                Math.floor(Math.random() * characters.length)
                ];

            elapsed += interval;

            if (elapsed >= duration) {
                clearInterval(animation);

                letter.textContent = originalCharacter;
                letter.classList.remove("is-scrambling");
                letter.dataset.scrambling = "false";
            }
        }, interval);
    }


    /* ---------------- Continuous Random Animation ---------------- */

    function startRandomScramble() {
        const availableLetters = Array.from(letters).filter(
            letter => letter.dataset.scrambling !== "true"
        );

        if (availableLetters.length > 0) {
            const shuffledLetters = availableLetters.sort(
                () => Math.random() - 0.5
            );

            const amount = Math.min(shuffledLetters.length, 2);

            for (let i = 0; i < amount; i++) {
                scrambleLetter(shuffledLetters[i]);
            }
        }

        setTimeout(startRandomScramble, 350);
    }


    /* ---------------- Initialize Hacker Animation ---------------- */

    lockLetterWidths();

    let resizeTimeout;

    window.addEventListener("resize", () => {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(lockLetterWidths, 200);
    });

    startRandomScramble();
}


/* ---------------- Tooth Sparkle Animation ---------------- */

function initializeToothSparkle() {
    const sparkle = document.querySelector(".tooth-sparkle");

    if (!sparkle) return;

    const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) return;


    /* ---------------- Schedule Random Sparkle ---------------- */

    function scheduleSparkle() {
        const nextSparkle = 4000 + Math.random() * 2500;

        setTimeout(() => {
            sparkle.classList.remove("is-sparkling");

            void sparkle.offsetWidth;

            sparkle.classList.add("is-sparkling");

            setTimeout(() => {
                sparkle.classList.remove("is-sparkling");
                scheduleSparkle();
            }, 600);

        }, nextSparkle);
    }


    /* ---------------- Start Sparkle Animation ---------------- */

    scheduleSparkle();
}
