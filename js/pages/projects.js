/* =========================================================
   PROJECTS: data + stacked cards
   The cards are the default layout (phones, tablets, reduced motion,
   no WebGL). On large screens projects-3d.js adds the 3D ribbon
   and hides them, using the data shared through window.__pj.
   ========================================================= */

const projects = [
    {
        title: "Goede Doel",
        year: "2024",
        category: "Web Development",
        type: "PERSONAL PROJECT",
        image: "assets/projects/charity.jpg",
        alt: "Goede Doel website project preview",
        description: "The first website I've ever created, first time using HTML and CSS.",
        technologies: ["HTML", "CSS"],
        url: "https://592503.klas4s24.mid-ica.nl/goede-doel/"
    },
    {
        title: "Yard Site",
        year: "2024",
        category: "Web Development",
        type: "PERSONAL PROJECT",
        image: "assets/projects/yard.jpg",
        alt: "Yard Site website project preview",
        description: "A website project where I learned responsiveness and layout.",
        technologies: ["HTML", "CSS"],
        url: "https://592503.klas4s24.mid-ica.nl/yardsolicitatie/"
    },
    {
        title: "Gamecraft",
        year: "2025",
        category: "Game Development",
        type: "GROUP PROJECT",
        image: "assets/projects/gamecraft.jpg",
        alt: "Gamecraft project preview",
        description: "My first group project, learning how to work with GitHub in a team.",
        technologies: ["HTML", "CSS", "JavaScript"],
        url: "https://592503.klas4s24.mid-ica.nl/gamecraft/"
    },
    {
        title: "War of Futures",
        year: "2025",
        category: "JavaScript Game",
        type: "PERSONAL PROJECT",
        image: "assets/projects/war-of-futures.jpg",
        alt: "War of Futures game preview",
        description: "My first major JavaScript game, inspired by Age of War. A 2D game built entirely with JavaScript in a canvas.",
        technologies: ["JavaScript"],
        url: "https://592503.klas4s24.mid-ica.nl/JS-game/"
    },
    {
        title: "Ergowijzer Website",
        year: "2025",
        category: "Web Development",
        type: "PERSONAL PROJECT",
        image: "assets/projects/ergowijzer.jpg",
        alt: "Ergowijzer website project preview",
        description: "A website project focused on presenting information in a clear and accessible way, also learning PHP for the first time.",
        technologies: ["HTML", "CSS", "JavaScript", "PHP"],
        url: "https://592503.klas4s24.mid-ica.nl/ergowijzer/"
    },
    {
        title: "Bedrijven Portaal Website",
        year: "2025",
        category: "Web Development",
        type: "CUSTOMER PROJECT",
        image: "assets/projects/roc-bedrijvenportaal.jpg",
        alt: "bedrijven portaal website project preview",
        description: "A website made for a customer, a business portal for ROC Midden Nederland.",
        technologies: ["HTML", "CSS", "Javascript", "PHP"],
        url: "hhttps://www.figma.com/design/Ohzn8H5EMS41ExPCA69siE/Stage-Projecten-1?node-id=0-1&t=8v2nO4nooqmn5lAa-1"
    },
    {
        title: "Oriëntatie Website",
        year: "2025",
        category: "Web Development",
        type: "CUSTOMER PROJECT",
        image: "assets/projects/roc-orientatie.jpg",
        alt: "oriëntatie website project preview",
        description: "A website made for a customer, supposed to be used for open days on school.",
        technologies: ["HTML", "CSS", "Javascript", "PHP"],
        url: "https://www.figma.com/design/Ohzn8H5EMS41ExPCA69siE/Stage-Projecten-1?node-id=1572-576&t=8v2nO4nooqmn5lAa-1"
    },
    {
        title: "Hamershof Website",
        year: "2025",
        category: "Web Development",
        type: "CUSTOMER PROJECT",
        image: "assets/projects/hamershof.jpg",
        alt: "Hamershof website project preview",
        description: "A website made for a customer, replacement for the old Hamershof site.",
        technologies: ["HTML", "CSS", "JavaScript", "PHP"],
        url: "https://hf.rocole.nl/"
    },
    {
        title: "Food Delivery Express",
        year: "2026",
        category: "Group Project",
        type: "GROUP PROJECT",
        image: "assets/projects/food-delivery.jpg",
        alt: "Food Delivery Express project preview",
        description: "My second group project for a pizza ordering website. I mainly focused on the frontend and worked with Fetch API and PHP.",
        technologies: ["HTML", "CSS", "JavaScript", "PHP"],
        url: "https://592503.klas4s24.mid-ica.nl/pizzacat/"
    },
    {
        title: "E-Learning",
        year: "2026",
        category: "Solo Project",
        type: "PERSONAL PROJECT",
        image: "assets/projects/e-learning.jpg",
        alt: "E-Learning project preview",
        description: "A solo project where I practised switching between Dutch and English using Fetch and asynchronous JavaScript.",
        technologies: ["HTML", "CSS", "JavaScript", "PHP"],
        url: "https://592503.klas4s24.mid-ica.nl/e-learning/"
    },
    {
        title: "Stemadvies",
        year: "2026",
        category: "Mobile App + CMS Web",
        type: "GROUP PROJECT",
        image: "assets/projects/stemadvies.jpg",
        alt: "Stemadvies website + Mobile App project preview",
        description: "A website made for a customer, replacement for the old Hamershof site.",
        technologies: ["HTML", "CSS", "JavaScript", "PHP",".NET MAUI"],
        url: "https://www.figma.com/design/BdWjTeHxOqMA3G625mM8qM/Stemadvies---DMG?node-id=0-1&t=K3Vsa48NN6efUJ2y-1"
    },
    {
        title: "Invent-Wipe",
        year: "2026",
        category: "Web Development + USB Scripts",
        type: "CUSTOMER PROJECT",
        image: "assets/projects/invent-wipe.jpg",
        alt: "invent-wipe website project preview",
        description: "A website made for a customer, replacement for the old Hamershof site.",
        technologies: ["HTML", "CSS", "Python", "PHP"],
        url: "https://www.figma.com/design/BdWjTeHxOqMA3G625mM8qM/Stemadvies---DMG?node-id=34-2&t=K3Vsa48NN6efUJ2y-1"
    },
    {
        title: "Toughbooks",
        year: "2026",
        category: "Web Development",
        type: "CUSTOMER PROJECT",
        image: "assets/projects/toughbooks.png",
        alt: "toughbooks website project preview",
        description: "A website made for a customer, Basically wordpress but made with PHP API.",
        technologies: ["HTML", "CSS", "Javascript", "PHP"],
        url: "https://www.figma.com/design/3DkBwJqgDTHox9ByDArJAq/Toughbook-framework?node-id=0-1&t=Z03ue0eAnp4vQhxh-1"
    }
];

(() => {
    const root = document.getElementById("projects");
    const list = document.getElementById("pj-list");
    if (!root || !list) return;

    const esc = (s) => String(s == null ? "" : s)
        .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
    const pad = (n) => String(n).padStart(2, "0");

    list.innerHTML = projects.map((p, i) => `
        <li class="pj-card">
            <a class="pj-card-link" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">
                <div class="pj-card-media">
                    <img src="${esc(p.image)}" alt="${esc(p.alt)}" loading="lazy">
                    <span class="pj-card-number">${pad(i + 1)}</span>
                </div>
                <div class="pj-card-body">
                    <span class="pj-card-meta">${esc(p.year)} · ${esc(p.category)}</span>
                    <h2>${esc(p.title)}</h2>
                    <p>${esc(p.description)}</p>
                    <ul class="pj-tags">${p.technologies.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
                    <span class="pj-card-cta">Visit live website <span aria-hidden="true">↗</span></span>
                </div>
            </a>
        </li>
    `).join("");

    // Shared with projects-3d.js
    window.__pj = {root, list, items: projects, imgSrc: (i) => projects[i].image};
    document.dispatchEvent(new Event("projects:ready"));
})();
