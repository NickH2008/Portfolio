
// ---------------- Page Initialization ----------------

document.addEventListener("DOMContentLoaded", () => {

    initializeSkillsTicker();

});


// ---------------- Skills Row Animations ----------------

function initializeSkillsTicker() {

    const rows = document.querySelectorAll(".skills-row");

    if (rows.length === 0) {
        return;
    }

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    if (reducedMotion) {
        return;
    }

    // Calculates the animation positions and starts the ticker
    function startAnimations() {

        rows.forEach((row) => {

            const windowElement = row.querySelector(".skills-track-window");
            const track = row.querySelector(".skills-track");

            if (!windowElement || !track) {
                return;
            }

            // Duplicates skill items to create a continuous animation
            if (!track.dataset.duplicated) {

                const originalItems = Array.from(track.children);

                originalItems.forEach((item) => {
                    const clone = item.cloneNode(true);
                    clone.setAttribute("aria-hidden", "true");
                    track.appendChild(clone);
                });

                track.dataset.duplicated = "true";
            }

            // Measures the track and its visible container
            const trackWidth = track.scrollWidth;
            const windowWidth = windowElement.clientWidth;

            if (trackWidth === 0 || windowWidth === 0) {
                return;
            }

            // Calculates animation distance and duration
            const gap = parseFloat(
                window.getComputedStyle(track).columnGap
            ) || 0;

            const distance = (trackWidth - gap) / 2;
            const duration = Math.max(distance / 60, 8);
            const direction = row.dataset.direction;

            // Sets the starting and ending positions based on direction
            const startPosition = direction === "right"
                ? -distance
                : 0;

            const endPosition = direction === "right"
                ? 0
                : -distance;

            // Passes calculated values to the CSS animation
            track.style.setProperty(
                "--ticker-start",
                `${startPosition}px`
            );

            track.style.setProperty(
                "--ticker-end",
                `${endPosition}px`
            );

            track.style.setProperty(
                "--ticker-duration",
                `${duration}s`
            );

            // Restarts the animation after recalculating its values
            track.style.animation = "none";
            track.offsetHeight;
            track.style.animation = "";

        });

    }

    // Starts the animations when the page loads
    startAnimations();

    // Recalculates the animations when the browser is resized
    let resizeTimeout;

    window.addEventListener("resize", () => {

        clearTimeout(resizeTimeout);

        resizeTimeout = setTimeout(() => {
            startAnimations();
        }, 200);

    });

}
