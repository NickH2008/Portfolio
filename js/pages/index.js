/* ---------------- Page Initialization ---------------- */

document.addEventListener("DOMContentLoaded", () => {
    initializeHome();
});


/* ---------------- Home Page ---------------- */

function initializeHome() {
    initializeHackerText();
}


/* ---------------- Hacker Text Animation ---------------- */

function initializeHackerText() {
    const letters = document.querySelectorAll(".hacker-letter");

    if (!letters.length) return;

    const characters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%&*+=<>/{}[]";

    const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) return;

    function scrambleLetter(letter) {
        if (letter.dataset.scrambling === "true") return;

        const originalCharacter = letter.dataset.original;

        letter.dataset.scrambling = "true";

        const duration = 300 + Math.random() * 400;
        const interval = 180;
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

    // Every letter gets exactly one turn per round, in random order.
    // Only when all letters have had their turn does a new round start.
    let queue = [];

    function nextRound() {
        queue = Array.from(letters);
        for (let i = queue.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [queue[i], queue[j]] = [queue[j], queue[i]];
        }
    }

    function startRandomScramble() {
        const amount = 2;

        for (let i = 0; i < amount; i++) {
            if (!queue.length) nextRound();
            scrambleLetter(queue.pop());
        }

        const nextDelay = 250 + Math.random() * 400;

        setTimeout(startRandomScramble, nextDelay);
    }

    letters.forEach(letter => {
        letter.dataset.original = letter.textContent;
        letter.dataset.scrambling = "false";
    });

    // Lock each letter to the width of its real character, so the scrambling
    // characters can't push the neighbouring letters around
    function lockLetterWidths() {
        letters.forEach(letter => {
            letter.style.width = "";
        });
        letters.forEach(letter => {
            if (letter.dataset.scrambling === "true") return;
            letter.style.width = letter.getBoundingClientRect().width + "px";
        });
    }

    lockLetterWidths();

    let resizeTimeout;
    window.addEventListener("resize", () => {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(lockLetterWidths, 200);
    });

    startRandomScramble();
}
