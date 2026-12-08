/* =========================================================
   INTEREST OVERLAY
   Click (or Enter / Space) on an interest card on the About page:
   - the overlay zooms out of the card until it covers almost the screen
   - image on the left, title + text in the middle, second image on the right
   - mouse parallax, staggered entrances, prev / next navigation
   Content is read from the cards themselves (title, hidden description,
   image) plus data-scene, data-tagline, data-facts ("a|b|c") and
   data-image-2 attributes. Each interest has its own little intro scene.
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
        const img = card.querySelector(".interest-image img");

        return {
            title: card.querySelector(".interest-content h3").textContent.trim(),
            text: card.querySelector(".interest-description").textContent.replace(/\s+/g, " ").trim(),
            scene: card.dataset.scene || "",
            image: img ? img.getAttribute("src") : "",
            alt: img ? img.getAttribute("alt") : "",
            image2: card.getAttribute("data-image-2") || "",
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
    let sceneTimer = 0;
    let particlesPaused = false;
    const mouse = { x: 0, y: 0, sx: 0, sy: 0 };

    // how far each layer moves with the mouse (px at the screen edge)
    const PARALLAX = [
        ["parLeft", -22, -16],
        ["parRight", 28, 20],
        ["center", 8, 6],
        ["ghostBox", 40, 24]
    ];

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

                <div class="io-scene-back" aria-hidden="true"></div>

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

                <div class="io-scene" aria-hidden="true"></div>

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
            ghostBox: q(".io-ghost"),
            parLeft: q(".io-fig-left .io-par"),
            parRight: q(".io-fig-right .io-par"),
            center: q(".io-center"),
            figLeft: q(".io-fig-left .io-frame"),
            scroll: q(".io-scroll"),
            stage: q(".io-stage"),
            scene: q(".io-scene"),
            sceneBack: q(".io-scene-back"),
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
            if (!rafId && !reducedMotion.matches) rafId = requestAnimationFrame(tick);
        });

        overlay.addEventListener("keydown", onKeydown);
    }

    /* ---------------- Fill the overlay with one interest ---------------- */

    function render(i) {
        const d = items[i];

        overlay.dataset.scene = d.scene;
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

        // right side: your own second photo (data-image-2). Without that file
        // the right side stays empty, so the same picture is never shown twice.
        refs.rightSlot.innerHTML = "";
        refs.stage.classList.remove("has-right");
        if (d.image2) {
            // try the given file first, then the same name with other extensions
            const base = d.image2.replace(/\.[a-z0-9]+$/i, "");
            const tries = [d.image2].concat(["jpg", "jpeg", "png", "webp"].map((x) => base + "." + x))
                .filter((s, k, a) => a.indexOf(s) === k);
            const attempt = (n) => {
                if (n >= tries.length) { console.info("[interests] add a second photo at " + d.image2); return; }
                const probe = new Image();
                probe.onload = () => {
                    if (current !== i) return;
                    refs.rightSlot.innerHTML =
                        `<div class="io-frame"><img class="io-image-2" src="${esc(tries[n])}" alt="${esc(d.title)} (2)"></div>`;
                    refs.stage.classList.add("has-right");
                };
                probe.onerror = () => attempt(n + 1);
                probe.src = tries[n];
            };
            attempt(0);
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
            buildScene(current);
        }, delay);
    }

    /* ---------------- Parallax loop ----------------
       Writes the "translate" property directly on a few elements and
       stops as soon as everything has settled (no idle work). */

    function tick() {
        rafId = 0;
        mouse.sx += (mouse.x - mouse.sx) * 0.1;
        mouse.sy += (mouse.y - mouse.sy) * 0.1;

        PARALLAX.forEach(([key, fx, fy]) => {
            refs[key].style.translate =
                (mouse.sx * fx).toFixed(1) + "px " + (mouse.sy * fy).toFixed(1) + "px";
        });

        const moving = Math.abs(mouse.x - mouse.sx) > 0.002 || Math.abs(mouse.y - mouse.sy) > 0.002;
        if (moving && isOpen) rafId = requestAnimationFrame(tick);
    }

    /* ---------------- Background particles: pause while the overlay is open ---------------- */

    function setParticles(run) {
        try {
            const inst = window.pJSDom && window.pJSDom[0];
            if (!inst) return;
            const fn = inst.pJS.fn;

            if (!run && !particlesPaused) {
                window.cancelRequestAnimFrame(fn.drawAnimFrame);
                particlesPaused = true;
            } else if (run && particlesPaused) {
                particlesPaused = false;
                fn.vendors.draw();
            }
        } catch (err) {
            /* particles are only decoration: ignore any problem */
        }
    }

    /* ---------------- Scenes: one little intro animation per interest ---------------- */

    const rand = (a, b) => a + Math.random() * (b - a);
    const times = (n, fn) => Array.from({ length: n }, (_, k) => fn(k)).join("");

    const BAT = `
        <svg viewBox="0 0 200 110" aria-hidden="true">
            <g fill="#0a0f1c" stroke="#54a0ff" stroke-width="1.6" stroke-linejoin="round">
                <path class="sc-wing" d="M100 56C82 24 44 14 4 34C22 40 30 54 38 72C52 58 64 60 78 80C84 68 92 62 100 64Z"/>
                <g transform="translate(200 0) scale(-1 1)">
                    <path class="sc-wing" d="M100 56C82 24 44 14 4 34C22 40 30 54 38 72C52 58 64 60 78 80C84 68 92 62 100 64Z"/>
                </g>
                <ellipse cx="100" cy="64" rx="9" ry="17"/>
                <circle cx="100" cy="42" r="9"/>
                <path d="M92 38L89 22L98 33Z"/>
                <path d="M108 38L111 22L102 33Z"/>
            </g>
            <circle cx="96.5" cy="41" r="1.6" fill="#8cc4ff"/>
            <circle cx="103.5" cy="41" r="1.6" fill="#8cc4ff"/>
        </svg>`;

    const BOLT = `<svg viewBox="0 0 60 120" aria-hidden="true"><polygon points="38,0 6,66 28,66 16,120 54,50 32,50" fill="#e6f2ff"/></svg>`;

    const BALL = `
        <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r="47" fill="#f6f2e4" stroke="#1d2b4a" stroke-width="3"/>
            <path d="M50 3C28 24 28 76 50 97" fill="none" stroke="#2585ff" stroke-width="7"/>
            <path d="M8 30C34 46 66 46 92 30" fill="none" stroke="#ffd34d" stroke-width="7"/>
            <path d="M10 72C36 58 66 58 90 74" fill="none" stroke="#2585ff" stroke-width="7"/>
            <path d="M50 3C28 24 28 76 50 97M8 30C34 46 66 46 92 30M10 72C36 58 66 58 90 74" fill="none" stroke="#1d2b4a" stroke-width="1.5"/>
        </svg>`;

    // Optional: a transparent image at this path replaces the drawn bats in the
    // Music swarm and the Guitar dive (the Guitar one stays upright at the top).
    const GUITAR_IMAGE = "assets/interests/a7x-logo.gif";
    let guitarImageOk = false;
    {
        const probe = new Image();
        probe.onload = () => { guitarImageOk = true; };
        probe.src = GUITAR_IMAGE;
    }

    // A spiral galaxy / whirlpool: dots placed along 4 logarithmic spiral arms
    // (two layers that turn at different speeds), generated once per open.
    function whirlpool() {
        const arms = 4;
        const layer = (count, rMax, cls, colors) => {
            let dots = "";
            for (let k = 0; k < count; k++) {
                const t = Math.pow(Math.random(), 0.75);          // 0 = centre, 1 = edge
                const r = 6 + t * rMax;
                const ang = (k % arms) * (Math.PI * 2 / arms) + t * 5.2 + rand(-0.13, 0.13) * (0.5 + t);
                const x = 250 + Math.cos(ang) * r + rand(-3, 3) * t;
                const y = 250 + Math.sin(ang) * r + rand(-3, 3) * t;
                const c = colors[Math.floor(Math.random() * colors.length)];
                dots += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(rand(0.6, 2.1) * (1.3 - t * 0.5)).toFixed(1)}" fill="${c}" opacity="${rand(0.35, 0.95).toFixed(2)}"/>`;
            }
            return `<svg class="${cls}" viewBox="0 0 500 500" aria-hidden="true">${dots}</svg>`;
        };
        return `<div class="sc-vortex">` +
            `<div class="sc-vortex-core"></div>` +
            layer(900, 240, "sc-vortex-arms", ["#c9a8ff", "#9b6dff", "#7c4dff", "#54a0ff", "#ff8ad8", "#ffffff"]) +
            layer(420, 150, "sc-vortex-arms sc-vortex-inner", ["#e3d1ff", "#b388ff", "#ff9be0", "#8cc4ff"]) +
            `</div>`;
    }

    const SCENES = {
        music: () => ({
            back: times(8, (k) => `<span class="sc-note" style="--x:${rand(6, 94).toFixed(0)}%;--s:${rand(22, 44).toFixed(0)}px;--dx:${rand(-60, 60).toFixed(0)}px;--dur:${rand(5, 8).toFixed(1)}s;--delay:${(0.8 + k * 0.7).toFixed(1)}s">${k % 2 ? "♫" : "♪"}</span>`),
            // a swarm: a few big ones that fly close, lots of small ones, from both sides
            front: times(20, (k) => {
                const ltr = k % 2 === 0;
                const big = k < 4;
                const s = big ? rand(1.7, 2.6) : rand(0.5, 1.25);
                const xs = ltr
                    ? [-30, rand(8, 30), rand(40, 66), rand(78, 96), 132]
                    : [132, rand(70, 92), rand(36, 60), rand(6, 28), -30];
                const y = () => rand(2, 88).toFixed(0) + "cqh";
                return `<div class="sc-bat${guitarImageOk ? " is-image" : ""}" style="--x0:${xs[0]}cqw;--x1:${xs[1].toFixed(0)}cqw;--x2:${xs[2].toFixed(0)}cqw;--x3:${xs[4]}cqw;--y0:${y()};--y1:${y()};--y2:${y()};--y3:${y()};--s:${s.toFixed(2)};--flap:${rand(0.13, 0.22).toFixed(2)}s;--dur:${rand(2.6, 4.8).toFixed(1)}s;--delay:${(0.15 + k * 0.24 + rand(0, 0.25)).toFixed(2)}s"><div class="sc-bat-flip" style="transform:scaleX(${ltr ? 1 : -1})">${guitarImageOk ? `<img src="${GUITAR_IMAGE}" alt="">` : BAT}</div></div>`;
            })
        }),

        guitar: () => ({
            back: "",
            front:
                `<div class="sc-flash"></div>` +
                (guitarImageOk
                    ? `<div class="sc-dive-bat is-image"><div class="sc-dive-flip"><img src="${GUITAR_IMAGE}" alt=""></div></div>`
                    : `<div class="sc-dive-bat"><div class="sc-dive-flip">${BAT}</div></div>`) +
                `<div class="sc-bolt" style="--x:16%">${BOLT}</div>` +
                `<div class="sc-bolt" style="--x:76%;transform:scaleX(-1)">${BOLT}</div>`,
            after: () => {
                refs.scroll.classList.remove("is-shaking");
                void refs.scroll.offsetWidth;
                refs.scroll.classList.add("is-shaking");
            }
        }),

        gaming: () => ({
            back:
                `<div class="sc-glow"></div>` +
                times(34, () => `<span class="sc-ember" style="--x:${rand(2, 98).toFixed(0)}%;--s:${rand(3, 8).toFixed(1)}px;--dx:${rand(-90, 90).toFixed(0)}px;--dur:${rand(4, 8).toFixed(1)}s;--delay:${rand(0, 5).toFixed(1)}s"></span>`),
            front: `<div class="sc-toast">LEVEL UP!</div>`
        }),

        space: () => ({
            back:
                whirlpool() +
                times(80, () => `<span class="sc-star" style="--x:${rand(0, 100).toFixed(1)}%;--y:${rand(0, 100).toFixed(1)}%;--s:${rand(1, 3).toFixed(1)}px;--o:${rand(0.5, 1).toFixed(2)};--dur:${rand(2, 5).toFixed(1)}s;--delay:${rand(0, 4).toFixed(1)}s"></span>`) +
                times(3, (k) => `<span class="sc-shoot" style="--x:${rand(5, 45).toFixed(0)}%;--y:${rand(4, 40).toFixed(0)}%;--dur:${(6 + k * 2.3).toFixed(1)}s;--delay:${(0.6 + k * 1.9).toFixed(1)}s"></span>`) +
                `<div class="sc-planet"></div>`,
            front: ""
        }),

        sports: () => ({
            back: "",
            front:
                `<div class="sc-ball-x"><div class="sc-ball-y"><div class="sc-ball-spin">${BALL}</div></div></div>` +
                `<div class="sc-spike">SPIKE!</div>`
        }),

        relationship: () => ({
            back: "",
            front: times(12, (k) => {
                const ang = (k / 12) * Math.PI * 2;
                return `<span class="sc-burst" style="--s:${rand(18, 34).toFixed(0)}px;--bx:${(Math.cos(ang) * rand(180, 360)).toFixed(0)}px;--by:${(Math.sin(ang) * rand(120, 240)).toFixed(0)}px;--rot:${rand(-40, 40).toFixed(0)}deg;--delay:${rand(0.1, 0.4).toFixed(2)}s">♥</span>`;
            }),
            // hearts that keep floating around the photo, once it has landed
            later: () => {
                const sr = refs.scene.getBoundingClientRect();
                const fr = refs.figLeft.getBoundingClientRect();
                const cx = fr.left - sr.left + fr.width / 2;
                const cy = fr.top - sr.top + fr.height / 2;
                const rx = fr.width / 2 + 26;
                const ry = fr.height / 2 + 20;

                return `<span class="sc-beat" style="--x:${(fr.right - sr.left - 36).toFixed(0)}px;--y:${(fr.top - sr.top - 40).toFixed(0)}px">♥</span>` +
                    times(16, (k) => {
                        const ang = (k / 16) * Math.PI * 2 + rand(-0.2, 0.2);
                        return `<span class="sc-heart" style="--x:${(cx + Math.cos(ang) * rx).toFixed(0)}px;--y:${(cy + Math.sin(ang) * ry).toFixed(0)}px;--s:${rand(14, 28).toFixed(0)}px;--dx:${rand(-24, 24).toFixed(0)}px;--rot:${rand(-30, 30).toFixed(0)}deg;--dur:${rand(3, 5).toFixed(1)}s;--delay:${rand(0, 3).toFixed(1)}s">♥</span>`;
                    });
            }
        })
    };

    function clearScene() {
        clearTimeout(sceneTimer);
        if (!refs) return;
        refs.scene.innerHTML = "";
        refs.sceneBack.innerHTML = "";
        refs.scroll.classList.remove("is-shaking");
    }

    function buildScene(i) {
        clearScene();
        if (reducedMotion.matches) return;

        const make = SCENES[items[i].scene];
        if (!make) return;

        const scene = make();
        refs.sceneBack.innerHTML = scene.back || "";
        refs.scene.innerHTML = scene.front || "";
        if (scene.after) scene.after();

        if (scene.later) {
            sceneTimer = window.setTimeout(() => {
                if (isOpen && current === i) refs.scene.insertAdjacentHTML("beforeend", scene.later());
            }, 1500);
        }
    }

    /* ---------------- Zoom geometry ---------------- */

    // the panel starts as a small box exactly over the card (a transform, so the
    // browser can animate it on the GPU) and grows to full size
    function zoomFrom(card) {
        const from = card.getBoundingClientRect();
        const to = refs.panel.getBoundingClientRect();

        const sx = from.width / to.width;
        const sy = from.height / to.height;
        const tx = from.left + from.width / 2 - (to.left + to.width / 2);
        const ty = from.top + from.height / 2 - (to.top + to.height / 2);

        return "translate(" + tx + "px, " + ty + "px) scale(" + sx + ", " + sy + ")";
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
        PARALLAX.forEach(([key]) => { refs[key].style.translate = ""; });
        setParticles(false);
        refs.close.focus({ preventScroll: true });

        if (reducedMotion.matches) {
            refs.panel.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
            overlay.classList.add("is-ready");
            busy = false;
            return;
        }

        const fit = zoomFrom(cards[i]);
        refs.zoomImg.src = items[i].image;
        refs.zoom.style.opacity = "1";

        // the card image grows with the panel, then melts away to reveal the content
        refs.panel.animate(
            [{ transform: fit }, { transform: "none" }],
            { duration: OPEN_MS, easing: EASE, fill: "backwards" }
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
        clearScene();
        window.setTimeout(() => {
            render(i);
            refs.scroll.scrollTop = 0;
            overlay.classList.add("is-ready");
            buildScene(i);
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
        rafId = 0;
        clearScene();
        setParticles(true);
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
        clearScene();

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

        const fit = zoomFrom(card);
        refs.zoomImg.src = items[current].image;

        const dur = 650;
        const panelAnim = refs.panel.animate(
            [{ transform: "none" }, { transform: fit }],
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
