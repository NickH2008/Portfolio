/* ==========================================================
   projects-3d.js: project photos as a spiral ribbon around a horizontal pillar
   (three.js + GSAP ScrollTrigger, large screens only)

   Needs projects.js (shares the project data through window.__pj).
   Self-hosted files: js/vendor/three.module.js, three.core.js,
   gsap.min.js, ScrollTrigger.min.js. NOTE: ES modules need a web server
   (not file://), e.g. "php -S localhost:8000" in the site folder.

   If three.js / WebGL is missing, the screen is narrower than
   CONFIG.minWidth, or the visitor prefers reduced motion, this file does
   nothing and the stacked cards from projects.js stay visible.
   ========================================================== */

(() => {
  'use strict';

  const CONFIG = {
    three: ['../vendor/three.module.js'],   // relative to THIS file
    minWidth: 992,           // px: below this the stacked cards are used

    scrollPerProject: 0.8,   // viewport heights of scrolling per project
    follow: 0.08,            // 0-1: how fast the ribbon catches up (lower = floatier)

    sheetWidth: 0.34,        // photo width as a fraction of the viewport width
    aspect: 9 / 16,          // photo height / width
    radius: 0.24,            // pillar radius, in viewport widths (smaller = tighter curl)
    turns: 1.25,            // how many times the ribbon goes around the pillar in total
    spacing: 1.3,            // distance between photos along the pillar, in photo widths
    tilt: 0,                 // degrees each photo leans (0 = straight)
    backFade: 0.35,          // how much photos on the far side fade into the background
    lift: 0.0,               // vertical offset of the ribbon, in viewport heights

    flutter: 1,              // strength of the paper twist while scrolling
    segX: 72, segY: 16,      // mesh detail

    openScale: 0.3,          // extra size of a hovered photo
    openY: 0.03,             // where a hovered photo rests, in viewport heights (+ = up)
    openLift: 160,           // px: how far it comes toward the viewer
    dimOthers: 0.5,          // how much the other photos fade while one is open

    touchDelay: 110,
    touchHold: 1400,
    fov: 30
  };

  /* ---------- shaders ---------- */

  const VERT = `
    uniform float uTime;
    uniform float uVel;
    uniform float uFlat;
    uniform float uPhase;
    uniform float uW;
    uniform float uR;
    uniform float uFlutter;
    uniform float uTilt;
    varying vec2 vUv;
    varying vec3 vPos;

    void main() {
      vUv = uv;
      float k = 1.0 - uFlat;
      float v = uv.y;
      float t = uTime * 0.55 + uPhase;
      float sp = clamp(abs(uVel), 0.0, 1.0);
      vec3 p = position;

      // optional lean (0 = the photos hang straight, like a vertical pillar)
      float tc = cos(uTilt * k);
      float ts = sin(uTilt * k);
      p.xy = vec2(p.x * tc - p.y * ts, p.x * ts + p.y * tc);

      // paper twist while scrolling
      float ang = (v - 0.5) * 2.0 * (0.9 * uVel + 0.12 * sin(t * 0.8)) * uFlutter * k;
      float x = p.x * cos(ang);
      float z = p.x * sin(ang);

      z += sin(v * 5.0 + t) * uW * (0.012 + 0.05 * sp) * uFlutter * k;
      z += (v - 0.5) * (v - 0.5) * uW * 0.3 * uVel * uFlutter * k;
      x += sin(t * 1.3 + v * 2.0) * 5.0 * k;

      // the photo's width wraps around a VERTICAL pillar
      float a = x / uR;
      float r = uR + z;
      vec3 q = vec3(r * sin(a), p.y, r * cos(a) - uR);
      q = mix(q, vec3(x, p.y, z), uFlat);
      vPos = q;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.0);
    }
  `;

  // dark theme: the "paper" colours are the site's surface colours
  const FRAG = `
    uniform sampler2D uTex;
    uniform float uFlat;
    uniform float uDim;
    varying vec2 vUv;
    varying vec3 vPos;

    void main() {
      vec3 n = normalize(cross(dFdx(vPos), dFdy(vPos)));
      float shade = 0.85 + 0.15 * abs(dot(n, normalize(vec3(0.3, 0.5, 0.8))));
      vec3 col = texture2D(uTex, vUv).rgb;
      if (gl_FrontFacing) col *= mix(shade, 1.0, uFlat);
      else col = vec3(0.075, 0.11, 0.17);                    // back of the sheet
      col = mix(col, vec3(0.031, 0.043, 0.071), uDim);       // fade toward --color-background
      gl_FragColor = vec4(col, 1.0);
    }
  `;

  /* ---------- helpers ---------- */

  const rm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = window.matchMedia('(min-width: ' + CONFIG.minWidth + 'px)');
  let THREE = null;
  let inst = null;

  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const ease = (x) => x * x * (3 - 2 * x);
  const pad2 = (n) => String(n).padStart(2, '0');
  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  /* ---------- boot ---------- */

  async function boot() {
    const pj = await new Promise((resolve) => {
      if (window.__pj) resolve(window.__pj);
      else document.addEventListener('projects:ready', () => resolve(window.__pj), { once: true });
    });

    let lastErr = null;
    for (const path of CONFIG.three) {
      try {
        THREE = await import(path);
        break;
      } catch (err) {
        lastErr = err;
      }
    }
    if (!THREE) {
      console.warn('[projects-3d] could not load three.js. Using the normal projects layout.', lastErr);
      return;
    }

    const sync = () => {
      const run = desktop.matches && !rm.matches;
      if (run && !inst) start(pj);
      else if (!run && inst) stop();
    };
    rm.addEventListener('change', sync);
    desktop.addEventListener('change', sync);
    sync();
  }

  /* ---------- start ---------- */

  function start(pj) {
    const { root, list, items, imgSrc } = pj;
    const n = items.length;
    if (!n || !list) return;

    // ----- DOM -----
    const track = document.createElement('div');
    track.className = 'pj3d-track';
    track.innerHTML =
      '<div class="pj3d-stage">' +
        '<canvas class="pj3d-canvas" aria-hidden="true"></canvas>' +
        '<header class="pj3d-head"><p class="section-eyebrow">THE SHOWCASE</p>' +
          '<h2>Selected <span>projects</span></h2></header>' +
        '<p class="pj3d-counter"><span class="pj-count-now">01</span><span class="pj-count-total">/' + pad2(n) + '</span></p>' +
        '<div class="pj3d-info"></div>' +
        '<nav class="pj-progress pj3d-nav" aria-label="Choose a project"></nav>' +
        '<p class="pj-hint">SCROLL · HOVER TO INSPECT</p>' +
      '</div>';
    list.parentNode.insertBefore(track, list);

    const stage = track.querySelector('.pj3d-stage');
    const canvas = track.querySelector('.pj3d-canvas');
    const ui = {
      count: track.querySelector('.pj-count-now'),
      nav: track.querySelector('.pj3d-nav'),
      info: track.querySelector('.pj3d-info')
    };

    // ----- renderer, scene, camera -----
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch (err) {
      console.warn('[projects-3d] WebGL is not available. Using the normal projects layout.', err);
      track.remove();
      return;
    }
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(CONFIG.fov, 1, 10, 6000);
    const cylinder = new THREE.Group();
    scene.add(cylinder);

    const loader = new THREE.TextureLoader();
    const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    const blank = new THREE.DataTexture(new Uint8Array([23, 35, 55, 255]), 1, 1);
    blank.needsUpdate = true;

    const sheets = items.map((p, i) => {
      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uTex: { value: blank },
          uTime: { value: 0 },
          uVel: { value: 0 },
          uFlat: { value: 0 },
          uDim: { value: 0 },
          uPhase: { value: i * 1.7 },
          uW: { value: 1 },
          uR: { value: 1 },
          uFlutter: { value: CONFIG.flutter },
          uTilt: { value: 0 }
        },
        vertexShader: VERT,
        fragmentShader: FRAG,
        side: THREE.DoubleSide
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 1, 1), mat);
      mesh.frustumCulled = false;
      cylinder.add(mesh);

      const sheet = { mesh, mat, tex: null, flat: 0, fade: 0, aN: 0 };
      loader.load(imgSrc(i), (tex) => {
        tex.anisotropy = maxAniso;
        sheet.tex = tex;
        mat.uniforms.uTex.value = tex;
      });
      return sheet;
    });
    const meshes = sheets.map((s) => s.mesh);

    // invisible flat stand-ins at each photo's home spot, used for mouse hit testing
    const proxyMat = new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide });
    const proxies = sheets.map(() => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), proxyMat);
      m.frustumCulled = false;
      cylinder.add(m);
      return m;
    });

    // ----- shooting stars: one flies across with every project change, plus a few on their own -----
    let starTimer = 0;
    function shoot() {
      if (!visible || document.hidden) return;
      const el = document.createElement('span');
      el.className = 'pj-star';
      el.setAttribute('aria-hidden', 'true');
      stage.appendChild(el);
      const w = stage.clientWidth, h = stage.clientHeight;
      const ang = 24 + Math.random() * 10;                       // degrees below horizontal
      const dist = w + 500;
      const x0 = -260 - Math.random() * 200;
      const y0 = h * (0.02 + Math.random() * 0.4);
      const rad = ang * Math.PI / 180;
      const anim = el.animate([
        { opacity: 0, transform: 'translate(' + x0 + 'px,' + y0 + 'px) rotate(' + ang + 'deg)' },
        { opacity: 1, offset: 0.12 },
        { opacity: 1, offset: 0.8 },
        { opacity: 0, transform: 'translate(' + (x0 + dist * Math.cos(rad)) + 'px,' + (y0 + dist * Math.sin(rad)) + 'px) rotate(' + ang + 'deg)' }
      ], { duration: 1500 + Math.random() * 700, easing: 'cubic-bezier(0.4, 0, 0.7, 1)' });
      anim.onfinish = () => el.remove();
    }
    function ambientStar() {
      starTimer = setTimeout(() => { shoot(); ambientStar(); }, 3500 + Math.random() * 3500);
    }
    ambientStar();

    // ----- navigation cells -----
    const cells = items.map((p, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pj-cell';
      b.textContent = pad2(i + 1);
      b.setAttribute('aria-label', 'Project ' + (i + 1) + ': ' + p.title);
      b.setAttribute('aria-current', 'false');
      ui.nav.appendChild(b);
      return b;
    });

    // ----- state -----
    const ac = new AbortController();
    const on = (target, type, fn, opts) =>
      target.addEventListener(type, fn, Object.assign({ signal: ac.signal }, opts));

    let vw = 1, vh = 1, sheetW = 1, sheetH = 1, R = 1, stepAngle = 0.5;
    let dy = 0;
    const openLocal = new THREE.Vector3();
    let tiltRad = 0;
    let target = 0;
    let posS = 0, vel = 0, anyOpen = 0;
    let raf = 0, visible = true, lastScroll = -1e6;
    let shown = -1, swapTimer = 0;
    let st = null;
    let trackTop = 0;

    const mouse = { x: 0, y: 0, inside: false };
    let ptrIdx = -1, focusIdx = -1;
    let touchIdx = -1, touchPending = false, touchPress = 0, touchHold = 0, touchOpenAt = 0, touchOpenY = 0;
    const openIdx = () => (ptrIdx >= 0 ? ptrIdx : focusIdx);

    const stepPx = () => window.innerHeight * CONFIG.scrollPerProject;

    // ----- layout -----
    let geoKey = '';
    function layout() {
      vw = stage.clientWidth || window.innerWidth;
      vh = stage.clientHeight || window.innerHeight;

      sheetW = Math.round(vw * CONFIG.sheetWidth);
      sheetH = Math.round(sheetW * CONFIG.aspect);
      R = vw * CONFIG.radius;
      stepAngle = (Math.PI * 2 * CONFIG.turns) / n;
      dy = sheetH * CONFIG.spacing;
      tiltRad = THREE.MathUtils.degToRad(CONFIG.tilt);

      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(vw, vh, false);

      // one world unit = one CSS pixel at the front of the cylinder
      camera.aspect = vw / vh;
      camera.position.set(0, 0, (vh / 2) / Math.tan(THREE.MathUtils.degToRad(CONFIG.fov / 2)));
      camera.near = 10;
      camera.far = camera.position.z + R * 2 + 2000;
      camera.updateProjectionMatrix();
      cylinder.position.set(0, vh * CONFIG.lift, -R);

      const key = [sheetW, sheetH, Math.round(R)].join('|');
      if (key !== geoKey) {
        geoKey = key;
        sheets.forEach((s) => {
          s.mesh.geometry.dispose();
          s.mesh.geometry = new THREE.PlaneGeometry(sheetW, sheetH, CONFIG.segX, CONFIG.segY);
          s.mat.uniforms.uW.value = sheetW;
          s.mat.uniforms.uR.value = R;
        });
        proxies.forEach((m) => {
          m.geometry.dispose();
          m.geometry = new THREE.PlaneGeometry(sheetW, sheetH);
        });
      }

      proxies.forEach((m, i) => {
        const th = i * stepAngle;
        m.position.set(R * Math.sin(th), -i * dy, R * Math.cos(th));
        m.rotation.set(0, th, tiltRad);
      });

      if (!st) {   // native fallback: tall track + sticky stage
        track.style.height = (window.innerHeight + (n - 1) * stepPx()) + 'px';
        trackTop = track.getBoundingClientRect().top + window.scrollY;
        target = clamp((window.scrollY - trackTop) / stepPx(), 0, n - 1);
      }
    }

    function jump(i) {
      const startY = st ? st.start : trackTop;
      window.scrollTo({ top: startY + i * stepPx(), behavior: 'smooth' });
    }

    // ----- scroll: GSAP ScrollTrigger (pin + progress), or native sticky -----
    function setupScroll() {
      const gs = window.gsap;
      const ST = window.ScrollTrigger;
      if (gs && ST) {
        gs.registerPlugin(ST);
        track.classList.add('is-gsap');
        track.style.height = '';
        st = ST.create({
          trigger: track,
          start: 'top top',
          end: () => '+=' + ((n - 1) * stepPx()),
          pin: stage,
          pinSpacing: true,
          scrub: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => { target = self.progress * (n - 1); kick(); }
        });
        target = st.progress * (n - 1);
        on(window, 'load', () => ST.refresh());
      } else {
        console.info('[projects-3d] GSAP ScrollTrigger not found: using CSS sticky instead.');
        on(window, 'scroll', () => {
          target = clamp((window.scrollY - trackTop) / stepPx(), 0, n - 1);
          kick();
        }, { passive: true });
      }
    }

    // ----- info panel, counter and cells follow the photo in focus -----
    function fillInfo(i) {
      const p = items[i];
      ui.info.innerHTML =
        '<span class="pj-card-meta">' + esc(p.year) + ' · ' + esc(p.type) + '</span>' +
        '<h3>' + esc(p.title) + '</h3>' +
        '<p>' + esc(p.description) + '</p>' +
        '<ul class="pj-tags">' + p.technologies.map((t) => '<li>' + esc(t) + '</li>').join('') + '</ul>' +
        '<a class="pj3d-link" href="' + esc(p.url) + '" target="_blank" rel="noopener noreferrer">' +
          'Visit live website <span aria-hidden="true">↗</span></a>';
    }

    function show(i, instant) {
      shown = i;
      if (!instant) shoot();
      ui.count.textContent = pad2(i + 1);
      cells.forEach((c, k) => c.setAttribute('aria-current', k === i ? 'true' : 'false'));

      clearTimeout(swapTimer);
      if (instant) { fillInfo(i); return; }
      ui.info.classList.add('is-out');
      swapTimer = setTimeout(() => {
        fillInfo(shown);
        ui.info.classList.remove('is-out');
      }, 180);
    }

    // ----- pointer: ray cast against the photos -----
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    function hit(clientX, clientY) {
      const r = canvas.getBoundingClientRect();
      ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const o = openIdx();
      if (o >= 0 && ray.intersectObject(meshes[o], false).length) return o;   // still on the opened photo
      const found = ray.intersectObjects(proxies, false);
      for (const f of found) return proxies.indexOf(f.object);
      return -1;
    }

    function openByTouch(i) {
      ptrIdx = i;
      touchOpenAt = performance.now();
      touchOpenY = window.scrollY;
    }

    // the info panel and nav sit above the canvas: don't treat them as "hovering a photo"
    const overUi = (e) => e.target.closest && e.target.closest('.pj3d-info, .pj3d-nav');

    on(stage, 'pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.inside = !overUi(e);
      if (!mouse.inside) ptrIdx = -1;
      kick();
    });
    on(stage, 'pointerleave', (e) => {
      if (e.pointerType === 'touch') return;
      mouse.inside = false;
      ptrIdx = -1;
      stage.style.cursor = '';
    });

    on(stage, 'pointerdown', (e) => {
      if (e.pointerType !== 'touch' || overUi(e)) return;
      clearTimeout(touchPress);
      clearTimeout(touchHold);
      const i = hit(e.clientX, e.clientY);
      if (i < 0) return;
      touchIdx = i;
      touchPending = true;
      touchPress = setTimeout(() => { touchPending = false; openByTouch(i); }, CONFIG.touchDelay);
    });
    on(stage, 'pointerup', (e) => {
      if (e.pointerType !== 'touch') return;
      clearTimeout(touchPress);
      if (touchPending) { touchPending = false; openByTouch(touchIdx); }
      if (ptrIdx >= 0) {
        clearTimeout(touchHold);
        touchHold = setTimeout(() => { ptrIdx = -1; }, CONFIG.touchHold);
      }
    });
    on(stage, 'pointercancel', (e) => {
      if (e.pointerType !== 'touch') return;
      touchPending = false;
      clearTimeout(touchPress);
      clearTimeout(touchHold);
      ptrIdx = -1;
    });

    // clicking an opened photo visits the project (a first touch only opens it)
    on(stage, 'click', (e) => {
      if (e.target.closest('a, button')) return;
      if (performance.now() - touchOpenAt < 450) return;
      const i = hit(e.clientX, e.clientY);
      if (i >= 0 && openIdx() === i) window.open(items[i].url, '_blank', 'noopener');
    });

    // scrolling closes a photo that was opened by touch
    on(window, 'scroll', () => {
      lastScroll = performance.now();
      if (ptrIdx >= 0 && touchOpenAt && !mouse.inside && !touchPending &&
          Math.abs(window.scrollY - touchOpenY) > 12) {
        clearTimeout(touchHold);
        ptrIdx = -1;
      }
      kick();
    }, { passive: true });

    // keyboard: the cells scroll to their photo and open it
    cells.forEach((b, i) => {
      on(b, 'click', () => jump(i));
      on(b, 'focus', () => {
        if (b.matches(':focus-visible')) { focusIdx = i; jump(i); }
      });
      on(b, 'blur', () => { if (focusIdx === i) focusIdx = -1; });
    });

    // ----- render loop (paused when off-screen or when the tab is hidden) -----
    function frame(now) {
      raf = 0;
      if (!visible || document.hidden) return;

      const t = now / 1000;
      posS += (target - posS) * CONFIG.follow;
      vel += (clamp((target - posS) * 1.5, -1, 1) - vel) * 0.12;

      // screw motion: the pillar turns and slides, so the ribbon keeps flowing past
      cylinder.rotation.y = -posS * stepAngle;
      cylinder.position.y = vh * CONFIG.lift + posS * dy;

      // while the page is scrolling, an opened photo closes so the ribbon keeps turning
      if (mouse.inside) {
        ptrIdx = now - lastScroll < 200 ? -1 : hit(mouse.x, mouse.y);
        stage.style.cursor = ptrIdx >= 0 ? 'pointer' : '';
      }
      const o = openIdx();
      anyOpen += ((o >= 0 ? 1 : 0) - anyOpen) * 0.1;

      // the middle of the screen, in the pillar's own space: opened photos glide there
      cylinder.updateMatrixWorld();
      openLocal.set(0, vh * CONFIG.openY, CONFIG.openLift);
      cylinder.worldToLocal(openLocal);

      sheets.forEach((s, i) => {
        const th = i * stepAngle;
        const ang = th - posS * stepAngle;
        const aw = ((((ang + Math.PI) % TAU) + TAU) % TAU) - Math.PI;   // 0 = facing the camera
        s.aN = Math.abs(aw);

        s.flat += ((i === o ? 1 : 0) - s.flat) * 0.12;
        const f = ease(clamp(s.flat, 0, 1));

        s.fade = CONFIG.backFade * ease(clamp((s.aN - 1.0) / (Math.PI - 1.0), 0, 1));

        s.mesh.position.set(R * Math.sin(th), -i * dy, R * Math.cos(th)).lerp(openLocal, f);
        s.mesh.rotation.y = th - f * aw;
        s.mesh.scale.setScalar(1 + CONFIG.openScale * f);

        const u = s.mat.uniforms;
        u.uTime.value = t;
        u.uVel.value = vel;
        u.uFlat.value = f;
        u.uTilt.value = tiltRad;
        u.uDim.value = Math.max(s.fade, i === o ? 0 : CONFIG.dimOthers * anyOpen);
      });

      const cur = o >= 0 ? o : clamp(Math.round(posS), 0, n - 1);
      if (cur !== shown) show(cur, shown === -1);

      for (let k = 0; k < cells.length; k++) {
        const s = Math.max(0, 1 - Math.abs(posS - k) / 1.6);
        cells[k].style.setProperty('--k', (s * s * (3 - 2 * s)).toFixed(3));
      }

      renderer.render(scene, camera);
      kick();
    }

    function kick() {
      if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame);
    }

    const io = new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      kick();
    });
    io.observe(track);

    on(document, 'visibilitychange', kick);
    on(window, 'resize', layout);
    const ro = 'ResizeObserver' in window ? new ResizeObserver(layout) : null;
    if (ro) ro.observe(document.body);

    // ----- go -----
    root.classList.add('is-3d');
    layout();
    setupScroll();
    layout();
    posS = target;
    show(Math.round(posS), true);
    kick();

    // ----- teardown (narrow screen, reduced motion turned on) -----
    inst = {
      destroy() {
        ac.abort();
        io.disconnect();
        if (ro) ro.disconnect();
        cancelAnimationFrame(raf);
        clearTimeout(swapTimer);
        clearTimeout(starTimer);
        clearTimeout(touchPress);
        clearTimeout(touchHold);
        if (st) st.kill(true);
        sheets.forEach((s) => {
          s.mesh.geometry.dispose();
          s.mat.dispose();
          if (s.tex) s.tex.dispose();
        });
        proxies.forEach((m) => m.geometry.dispose());
        proxyMat.dispose();
        blank.dispose();
        renderer.dispose();
        track.remove();
        root.classList.remove('is-3d');
      }
    };
  }

  function stop() {
    if (!inst) return;
    inst.destroy();
    inst = null;
  }

  boot();
})();
