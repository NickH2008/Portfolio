document.addEventListener("DOMContentLoaded", () => {
    const skillImages = document.querySelectorAll(".skills-container img");
    const infoBox = document.getElementById("skill-box");
    const hoverLine = document.getElementById("hover-line");
    let selectedImage = null;

    skillImages.forEach(image => {
        image.addEventListener("mouseover", () => {
            const rect = image.getBoundingClientRect();
            hoverLine.style.width = `${rect.width}px`;
            hoverLine.style.left = `${rect.left}px`;
            hoverLine.style.top = `${rect.bottom + window.scrollY}px`;
            hoverLine.classList.remove("hidden");
        });

        image.addEventListener("mouseout", () => {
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
            selectedImage = image;
            const content = image.getAttribute("data-content");
            infoBox.textContent = content;

            infoBox.classList.remove("hidden");
            infoBox.classList.add("fall-animation");

            infoBox.addEventListener("animationend", () => {
                infoBox.classList.remove("fall-animation");
            }, { once: true });
        });
    });
});
