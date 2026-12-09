/* ---------------- Page Initialization ---------------- */

document.addEventListener("DOMContentLoaded", () => {
    initializeNavigation();
    initializeRevealAnimations();
    initializeCurrentYear();
    initializeTitleHackerText();
});


/* ---------------- Header Navigation ---------------- */

function initializeNavigation() {
    const menuToggle = document.querySelector(".menu-toggle");
    const navigation = document.querySelector(".main-navigation");

    if (!menuToggle || !navigation) {
        return;
    }

    menuToggle.addEventListener("click", () => {
        const isOpen = navigation.classList.toggle("is-open");

        menuToggle.setAttribute("aria-expanded", String(isOpen));
    });

    navigation.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => {
            navigation.classList.remove("is-open");
            menuToggle.setAttribute("aria-expanded", "false");
        });
    });
}


/* ---------------- Scroll Reveal Animations ---------------- */

function initializeRevealAnimations() {
    const revealElements = document.querySelectorAll(".reveal");

    if (!("IntersectionObserver" in window)) {
        revealElements.forEach((element) => {
            element.classList.add("is-visible");
        });

        return;
    }

    const revealObserver = new IntersectionObserver(
        (entries, observer) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("is-visible");
                    observer.unobserve(entry.target);
                }
            });
        },
        {
            threshold: 0.12
        }
    );

    revealElements.forEach((element) => {
        revealObserver.observe(element);
    });
}


/* ---------------- Footer Current Year ---------------- */

function initializeCurrentYear() {
    const yearElements = document.querySelectorAll(".current-year");
    const currentYear = new Date().getFullYear();

    yearElements.forEach((element) => {
        element.textContent = currentYear;
    });
}


/* ---------------- Browser Tab Hacker Text ---------------- */

function initializeTitleHackerText() {
    const originalTitle = document.title;

    const characters = "@#$%&*+=<>/{}[]ᔑʖᓵ↸ᒷ⎓⊣⍑╎⋮ꖌꖎᒲ";

    const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) {
        return;
    }

    const letters = originalTitle.split("");

    // Find all positions that can be scrambled.
    const availableIndexes = letters
        .map((character, index) => character !== " " ? index : -1)
        .filter(index => index !== -1);

    // Make sure there are at least two available characters.
    if (availableIndexes.length < 2) {
        return;
    }

    function scrambleTitle() {
        const scrambled = [...letters];

        // Pick two different random character positions.
        const first = Math.floor(
            Math.random() * availableIndexes.length
        );

        let second;

        do {
            second = Math.floor(
                Math.random() * availableIndexes.length
            );
        } while (second === first);

        const indexes = [
            availableIndexes[first],
            availableIndexes[second]
        ];

        // Replace the selected characters with hacker characters.
        indexes.forEach((index) => {
            scrambled[index] = characters[
                Math.floor(Math.random() * characters.length)
                ];
        });

        document.title = scrambled.join("");

        // Restore the original page title.
        setTimeout(() => {
            document.title = originalTitle;
        }, 350);
    }

    // Repeat the animation every 700 milliseconds.
    setInterval(scrambleTitle, 700);
}
