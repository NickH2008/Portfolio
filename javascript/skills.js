document.addEventListener("DOMContentLoaded", () => {
    const skillImages = document.querySelectorAll(".skills-container img");
    const infoBox = document.getElementById("skill-box");
    const hoverLine = document.getElementById("hover-line");
    let selectedImage = null;
    let autoSwapInterval = null;
    let lastInteractionTime = Date.now();

    const startAutoSwap = () => {
        // Immediately swap to the first skill image
        const firstImage = skillImages[0];
        swapSkill(firstImage);

        // Start the cooldown timer
        autoSwapInterval = setInterval(() => {
            if (Date.now() - lastInteractionTime >= 4000) {
                const nextImage = selectedImage 
                    ? skillImages[(Array.from(skillImages).indexOf(selectedImage) + 1) % skillImages.length] 
                    : skillImages[0];
                swapSkill(nextImage);
            }
        }, 4000);
    };

    const resetAutoSwapTimer = () => {
        lastInteractionTime = Date.now();
    };

    const swapSkill = (image) => {
        selectedImage = image;
        const content = image.getAttribute("data-content");
        infoBox.textContent = content;

        infoBox.classList.remove("hidden");
        infoBox.classList.add("fall-animation");

        const rect = image.getBoundingClientRect();
        hoverLine.style.width = `${rect.width}px`;
        hoverLine.style.left = `${rect.left}px`;
        hoverLine.style.top = `${rect.bottom + window.scrollY}px`;
        hoverLine.classList.remove("hidden");

        infoBox.addEventListener("animationend", () => {
            infoBox.classList.remove("fall-animation");
        }, { once: true });
    };

    skillImages.forEach(image => {
        image.addEventListener("mouseover", () => {
            resetAutoSwapTimer();
            const rect = image.getBoundingClientRect();
            hoverLine.style.width = `${rect.width}px`;
            hoverLine.style.left = `${rect.left}px`;
            hoverLine.style.top = `${rect.bottom + window.scrollY}px`;
            hoverLine.classList.remove("hidden");
        });

        image.addEventListener("mouseout", () => {
            resetAutoSwapTimer();
            if (!selectedImage) {
                hoverLine.classList.add("hidden");
            } else {
                const rect = selectedImage.getBoundingClientRect();
                hoverLine.style.width = `${rect.width}px`;
                hoverLine.style.left = `${rect.left}px`;
                hoverLine.style.top = `${rect.bottom + window.scrollY}px`;
            }
        });

        image.addEventListener("click", () => {
            resetAutoSwapTimer();
            swapSkill(image);
        });
    });

    startAutoSwap();
});
