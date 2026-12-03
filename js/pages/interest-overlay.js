/* =========================================================
   INTEREST OVERLAY
   Click (or Enter / Space) on an interest card on the About page:
   - the overlay zooms out of the card until it covers almost the screen
   - image on the left, title + text in the middle, second image on the right
   - mouse parallax, staggered entrances, prev / next navigation
   Content is read from the cards themselves (title, text, image) plus
   data-tagline, data-facts ("a|b|c") and data-image-2 attributes.
   ========================================================= */

(() => {
    "use strict";

    const cards = Array.from(document.querySelectorAll(".interest-card"));
    if (!cards.length) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
    const OPEN_MS = 800;

    const pad = (n) => String(n).padStart(2, "0");
    const esc = (s) => String(s == null ? "" : s)
        .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;").replace(/'/g, "&#39;");

    /* ---------------- Data from the cards ---------------- */

    const items = cards.map((card) => {
        const texts = card.querySelectorAll(".interest-content p");
        const img = card.querySelector(".interest-image img");

        return {
            title: card.querySelector(".interest-content h3").textContent.trim(),
            text: texts[texts.length - 1].textContent.replace(/\s+/g, " ").trim(),
            icon: card.querySelector(".interest-icon").textContent.trim(),
            image: img ? img.getAttribute("src") : "",
            alt: img ? img.getAttribute("alt") : "",
            image2: card.dataset.image2 || "",
            tagline: card.dataset.tagline || "",
            facts: (card.dataset.facts || "").split("|").filter(Boolean)
        };
    });

    /* ---------------- State ---------------- */

    let overlay = null;
    let refs = null;
    let current = -1;
    let isOpen = false;
    let busy = false;
    let lastFocus = null;
    let rafId = 0;
    const mouse = { x: 0, y: 0, sx: 0, sy: 0 };

    /* ---------------- Build the overlay (once) ---------------- */

    function build() {
        if (overlay) return;

        overlay = document.createElement("div");
        overlay.className = "io";
        overlay.hidden = true;
        overlay.setAttribute("role", "dialog");
        overlay.setAttribute("aria-modal", "true");
        overlay.setAttribute("aria-labelledby", "io-title");

        overlay.innerHTML = `
            <div class="io-backdrop"></div>
            <div class="io-panel">
                <div class="io-bg" aria-hidden="true">
                    <span class="io-blob io-blob-1"></span>
                    <span class="io-blob io-blob-2"></span>
                    <span class="io-grid"></span>
                    <div class="io-ghost"><span></span></div>
                </div>

                <div class="io-scroll">
                    <div class="io-stage">
                        <figure class="io-fig io-fig-left io-anim io-anim-left" style="--d:350">
                            <div class="io-par"><div class="io-float">
                                <div class="io-frame">
                                    <img class="io-image-1" alt="">
                                    <span class="io-badge"></span>
                                </div>
                            </div></div>
                        </figure>

                        <div class="io-center">
                            <p class="io-eyebrow io-anim" style="--d:250"></p>
                            <h2 class="io-title" id="io-title"></h2>
                            <div class="io-bar io-anim io-anim-bar" style="--d:700"></div>
                            <p class="io-tagline io-anim" style="--d:800"></p>
                            <p class="io-text io-anim" style="--d:900"></p>
                            <ul class="io-facts"></ul>
                        </div>

                        <figure class="io-fig io-fig-right io-anim io-anim-right" style="--d:550">
                            <div class="io-par"><div class="io-float io-right-slot"></div></div>
                        </figure>
                    </div>
                </div>

                <button class="io-close" type="button" aria-label="Close">✕</button>

                <nav class="io-nav io-anim io-anim-fade" style="--d:1200" aria-label="Interests">
                    <button class="io-arrow io-prev" type="button" aria-label="Previous interest">
                        <span aria-hidden="true">←</span><span class="io-arrow-label"></span>
                    </button>
                    <div class="io-dots"></div>
                    <button class="io-arrow io-next" type="button" aria-label="Next interest">
                        <span class="io-arrow-label"></span><span aria-hidden="true">→</span>
                    </button>
                </nav>

                <div class="io-zoom" aria-hidden="true"><img alt=""></div>
            </div>
        `;

        document.body.appendChild(overlay);

        const q = (s) => overlay.querySelector(s);
        refs = {
            panel: q(".io-panel"),
            backdrop: q(".io-backdrop"),
            zoom: q(".io-zoom"),
            zoomImg: q(".io-zoom img"),
            ghost: q(".io-ghost span"),
            img1: q(".io-image-1"),
            badge: q(".io-badge"),
            rightSlot: q(".io-right-slot"),
            eyebrow: q(".io-eyebrow"),
            title: q(".io-title"),
            tagline: q(".io-tagline"),
            text: q(".io-text"),
            facts: q(".io-facts"),
            dots: q(".io-dots"),
            prev: q(".io-prev"),
            next: q(".io-next"),
            close: q(".io-close")
        };

        refs.dots.innerHTML = items.map((it, i) =>
            `<button class="io-dot" type="button" aria-label="${esc(it.title)}" data-i="${i}"></button>`
        ).join("");

        refs.close.addEventListener("click", close);
        refs.backdrop.addEventListener("click", close);
        refs.prev.addEventListener("click", () => go(-1));
        refs.next.addEventListener("click", () => go(1));
        refs.dots.addEventListener("click", (e) => {
            const dot = e.target.closest(".io-dot");
            if (dot) goTo(Number(dot.dataset.i));
        });

        // clicking empty space around the content closes it too
        refs.panel.querySelector(".io-scroll").addEventListener("click", (e) => {
            if (e.target.closest(".io-fig, .io-center")) return;
            close();
        });

        overlay.addEventListener("pointermove", (e) => {
            const r = refs.panel.getBoundingClientRect();
            mouse.x = ((e.clientX - r.left) / r.width) * 2 - 1;
            mouse.y = ((e.clientY - r.top) / r.height) * 2 - 1;
        });

        overlay.addEventListener("keydown", onKeydown);
    }

    /* ---------------- Fill the overlay with one interest ---------------- */

    function render(i) {
        const d = items[i];

        refs.eyebrow.textContent = "INTEREST " + pad(i + 1) + " / " + pad(items.length);
        refs.ghost.textContent = d.title;

        // title: one masked span per letter, so the letters can slide up one by one
        refs.title.setAttribute("aria-label", d.title);
        refs.title.innerHTML = Array.from(d.title).map((ch, k) => ch === " "
            ? '<span class="io-sp" aria-hidden="true"></span>'
            : `<span class="io-mask" aria-hidden="true"><span class="io-ch io-anim io-anim-char" style="--d:${420 + k * 45}">${esc(ch)}</span></span>`
        ).join("");

        refs.tagline.textContent = d.tagline;
        refs.tagline.hidden = !d.tagline;
        refs.text.textContent = d.text;

        refs.facts.innerHTML = d.facts.map((f, k) =>
            `<li class="io-anim io-anim-pop" style="--d:${1050 + k * 110}">${esc(f)}</li>`
        ).join("");

        refs.img1.src = d.image;
        refs.img1.alt = d.alt;
        refs.badge.textContent = d.title;

        // right side: a second photo if the file exists, otherwise a glowing icon
        refs.rightSlot.innerHTML = `<div class="io-orb" aria-hidden="true">${esc(d.icon)}</div>`;
        if (d.image2) {
            const probe = new Image();
            probe.onload = () => {
                if (current !== i) return;
                refs.rightSlot.innerHTML =
                    `<div class="io-frame"><img class="io-image-2" src="${esc(d.image2)}" alt="${esc(d.title)} (2)"></div>`;
            };
            probe.src = d.image2;
        }

        const labelOf = (k) => items[(k + items.length) % items.length].title;
        refs.prev.querySelector(".io-arrow-label").textContent = labelOf(i - 1);
        refs.next.querySelector(".io-arrow-label").textContent = labelOf(i + 1);

        refs.dots.querySelectorAll(".io-dot").forEach((dot, k) =>
            dot.setAttribute("aria-current", String(k === i)));
    }

    function playEntrance(delay) {
        window.setTimeout(() => {
            if (!isOpen) return;
            void overlay.offsetWidth;                 // restart the CSS animations
            overlay.classList.add("is-ready");
        }, delay);
    }

    /* ---------------- Parallax loop ---------------- */

    function tick() {
        mouse.sx += (mouse.x - mouse.sx) * 0.08;
        mouse.sy += (mouse.y - mouse.sy) * 0.08;
        overlay.style.setProperty("--mx", mouse.sx.toFixed(3));
        overlay.style.setProperty("--my", mouse.sy.toFixed(3));
        rafId = requestAnimationFrame(tick);
    }

    /* ---------------- Zoom geometry ---------------- */

    function zoomFrom(card) {
        const from = card.getBoundingClientRect();
        const to = refs.panel.getBoundingClientRect();

        const inset = [
            from.top - to.top,
            to.right - from.right,
            to.bottom - from.bottom,
            from.left - to.left
        ].map((v) => Math.round(v) + "px").join(" ");

        const sx = from.width / to.width;
        const sy = from.height / to.height;
        const tx = from.left + from.width / 2 - (to.left + to.width / 2);
        const ty = from.top + from.height / 2 - (to.top + to.height / 2);

        return {
            clip: "inset(" + inset + " round 7px)",
            fit: "translate(" + tx + "px, " + ty + "px) scale(" + sx + ", " + sy + ")"
        };
    }

    /* ---------------- Open ---------------- */

    function open(i) {
        if (isOpen || busy) return;
        busy = true;
        isOpen = true;
        current = i;
        lastFocus = document.activeElement;

        build();
        render(i);

        overlay.hidden = false;
        overlay.classList.remove("is-closing", "is-ready");
        document.documentElement.classList.add("io-lock");
        void overlay.offsetWidth;
        overlay.classList.add("is-open");

        mouse.x = mouse.y = mouse.sx = mouse.sy = 0;
        rafId = requestAnimationFrame(tick);
        refs.close.focus({ preventScroll: true });

        if (reducedMotion.matches) {
            refs.panel.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
            overlay.classList.add("is-ready");
            busy = false;
            return;
        }

        const z = zoomFrom(cards[i]);
        refs.zoomImg.src = items[i].image;
        refs.zoom.style.opacity = "1";

        refs.panel.animate(
            [{ clipPath: z.clip }, { clipPath: "inset(0px 0px 0px 0px round 22px)" }],
            { duration: OPEN_MS, easing: EASE, fill: "backwards" }
        );

        // the card image grows with the panel, then melts away to reveal the content
        refs.zoomImg.animate(
            [{ transform: z.fit }, { transform: "none" }],
            { duration: OPEN_MS, easing: EASE, fill: "both" }
        );
        refs.zoom.animate(
            [{ opacity: 1 }, { opacity: 1, offset: 0.45 }, { opacity: 0 }],
            { duration: OPEN_MS + 250, easing: "ease-out", fill: "forwards" }
        );

        playEntrance(OPEN_MS * 0.45);
        window.setTimeout(() => { busy = false; }, OPEN_MS);
    }

    /* ---------------- Switch between interests ---------------- */

    function goTo(i) {
        i = (i + items.length) % items.length;
        if (!isOpen || busy || i === current) return;
        busy = true;
        current = i;

        overlay.classList.remove("is-ready");
        window.setTimeout(() => {
            render(i);
            overlay.querySelector(".io-scroll").scrollTop = 0;
            overlay.classList.add("is-ready");
            busy = false;
        }, 260);
    }

    const go = (step) => goTo(current + step);

    /* ---------------- Close ---------------- */

    function finishClose() {
        overlay.getAnimations({ subtree: true }).forEach((a) => a.cancel());
        refs.zoom.style.opacity = "0";
        overlay.hidden = true;
        overlay.classList.remove("is-open", "is-closing", "is-ready");
        document.documentElement.classList.remove("io-lock");
        cancelAnimationFrame(rafId);
        isOpen = false;
        busy = false;

        if (lastFocus && typeof lastFocus.focus === "function") {
            lastFocus.focus({ preventScroll: true });
        }
    }

    function close() {
        if (!isOpen || busy) return;
        busy = true;

        overlay.classList.remove("is-ready");
        overlay.classList.add("is-closing");
        overlay.classList.remove("is-open");

        if (reducedMotion.matches) {
            finishClose();
            return;
        }

        // the card we shrink back into may not be the one we opened from
        const card = cards[current];
        const r = card.getBoundingClientRect();
        if (r.bottom < 0 || r.top > window.innerHeight) {
            card.scrollIntoView({ block: "center", behavior: "instant" });
        }

        const z = zoomFrom(card);
        refs.zoomImg.src = items[current].image;

        const dur = 650;
        const panelAnim = refs.panel.animate(
            [{ clipPath: "inset(0px 0px 0px 0px round 22px)" }, { clipPath: z.clip }],
            { duration: dur, easing: EASE, fill: "forwards" }
        );
        refs.zoomImg.animate(
            [{ transform: "none" }, { transform: z.fit }],
            { duration: dur, easing: EASE, fill: "forwards" }
        );
        refs.zoom.animate(
            [{ opacity: 0 }, { opacity: 1 }],
            { duration: 320, easing: "ease-in", fill: "forwards" }
        );

        panelAnim.finished.then(finishClose, finishClose);
    }

    /* ---------------- Keyboard ---------------- */

    function onKeydown(e) {
        if (e.key === "Escape") {
            e.preventDefault();
            close();
        } else if (e.key === "ArrowRight") {
            go(1);
        } else if (e.key === "ArrowLeft") {
            go(-1);
        } else if (e.key === "Tab") {
            // keep focus inside the dialog
            const focusable = Array.from(overlay.querySelectorAll("button:not([hidden])"));
            const first = focusable[0];
            const last = focusable[focusable.length - 1];

            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        }
    }

    /* ---------------- Card triggers ---------------- */

    cards.forEach((card, i) => {
        card.addEventListener("click", () => open(i));

        card.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                open(i);
            } else if (e.key === "Escape") {
                card.blur();
            }
        });
    });
})();
