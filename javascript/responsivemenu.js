const hamburger = document.querySelector(".hamburger");
const navbar = document.querySelector("nav");

hamburger.onclick = () => {
    hamburger.classList.toggle("active");
    if (navbar.style.display === "flex") {
        navbar.style.display = "none";
    } else {
        navbar.style.display = "flex";
    }
};