/* My Year in AI · The Build Log — interactions + starfield */
(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  /* ------------------------------------------------------------------
     Starfield canvas
     ------------------------------------------------------------------ */
  const canvas = $("#starfield");
  const ctx = canvas && canvas.getContext ? canvas.getContext("2d") : null;
  let stars = [];
  let shootingStars = [];
  let width = 0;
  let height = 0;
  let dpr = 1;
  let pointerX = 0;
  let pointerY = 0;
  let targetPointerX = 0;
  let targetPointerY = 0;
  let lastTime = 0;
  let nextShootingAt = 2.5;
  let rafId = 0;

  const palette = [
    "255, 255, 255",
    "162, 230, 255",
    "201, 184, 255",
    "255, 185, 235",
    "255, 232, 180",
  ];

  function makeStars() {
    const count = Math.min(240, Math.max(90, Math.round((width * height) / 8500)));
    stars = Array.from({ length: count }, () => {
      const z = Math.random() * 0.8 + 0.2;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        z,
        r: z * 1.25 + 0.25,
        base: 0.35 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        speed: 0.4 + Math.random() * 1.2,
        hue: palette[Math.floor(Math.random() * palette.length)],
      };
    });
  }

  function resizeCanvas() {
    if (!canvas || !ctx) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    makeStars();
    if (reduceMotion) drawStatic();
  }

  function drawStatic() {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    for (const s of stars) {
      ctx.beginPath();
      ctx.fillStyle = `rgba(${s.hue}, ${s.base})`;
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function spawnShootingStar() {
    const fromLeft = Math.random() > 0.35;
    const startX = fromLeft ? Math.random() * width * 0.45 : width * (0.55 + Math.random() * 0.45);
    const startY = Math.random() * height * 0.35;
    const dir = fromLeft ? 1 : -1;
    const speed = 520 + Math.random() * 300;
    const angle = (fromLeft ? 1 : -1) * (0.32 + Math.random() * 0.22);
    shootingStars.push({
      x: startX,
      y: startY,
      vx: Math.cos(angle) * speed * dir,
      vy: Math.sin(Math.abs(angle)) * speed,
      life: 0,
      maxLife: 0.8 + Math.random() * 0.45,
      len: 100 + Math.random() * 90,
    });
  }

  function drawFrame(now) {
    if (!ctx) return;
    if (!lastTime) lastTime = now;
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    const t = now / 1000;
    lastTime = now;

    pointerX += (targetPointerX - pointerX) * 0.035;
    pointerY += (targetPointerY - pointerY) * 0.035;

    ctx.clearRect(0, 0, width, height);

    for (const s of stars) {
      const twinkle = 0.62 + 0.38 * Math.sin(t * s.speed + s.phase);
      const alpha = Math.max(0.08, s.base * twinkle);
      const driftX = Math.sin(t * 0.07 * s.z + s.phase) * 1.6;
      const driftY = Math.cos(t * 0.05 * s.z + s.phase) * 1.2;
      const x = s.x + driftX + pointerX * 12 * s.z;
      const y = s.y + driftY + pointerY * 8 * s.z;

      ctx.beginPath();
      ctx.fillStyle = `rgba(${s.hue}, ${alpha})`;
      ctx.arc(x, y, s.r, 0, Math.PI * 2);
      ctx.fill();

      if (s.r > 1.15) {
        ctx.beginPath();
        ctx.fillStyle = `rgba(${s.hue}, ${alpha * 0.12})`;
        ctx.arc(x, y, s.r * 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (t > nextShootingAt && shootingStars.length < 2) {
      spawnShootingStar();
      nextShootingAt = t + 3.4 + Math.random() * 4.5;
    }

    shootingStars = shootingStars.filter((star) => {
      star.life += dt;
      if (star.life >= star.maxLife) return false;
      star.x += star.vx * dt;
      star.y += star.vy * dt;
      const progress = star.life / star.maxLife;
      const alpha = Math.sin(Math.PI * progress) * 0.85;
      const tailX = star.x - (star.vx / Math.hypot(star.vx, star.vy)) * star.len;
      const tailY = star.y - (star.vy / Math.hypot(star.vx, star.vy)) * star.len;
      const grad = ctx.createLinearGradient(star.x, star.y, tailX, tailY);
      grad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
      grad.addColorStop(0.35, `rgba(140, 220, 255, ${alpha * 0.55})`);
      grad.addColorStop(1, "rgba(140, 220, 255, 0)");
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(star.x, star.y);
      ctx.lineTo(tailX, tailY);
      ctx.stroke();
      return true;
    });

    rafId = window.requestAnimationFrame(drawFrame);
  }

  function startStarfield() {
    if (!canvas || !ctx) return;
    resizeCanvas();
    if (!reduceMotion) {
      rafId = window.requestAnimationFrame(drawFrame);
    }

    let resizeTimer = 0;
    window.addEventListener("resize", () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resizeCanvas, 120);
    });

    if (!reduceMotion && window.matchMedia("(pointer: fine)").matches) {
      window.addEventListener("pointermove", (event) => {
        targetPointerX = (event.clientX / Math.max(width, 1)) * 2 - 1;
        targetPointerY = (event.clientY / Math.max(height, 1)) * 2 - 1;
      }, { passive: true });
    }

    document.addEventListener("visibilitychange", () => {
      if (reduceMotion) return;
      if (document.hidden) {
        window.cancelAnimationFrame(rafId);
      } else {
        lastTime = 0;
        rafId = window.requestAnimationFrame(drawFrame);
      }
    });
  }

  startStarfield();

  /* ------------------------------------------------------------------
     Header, mobile nav, scroll UI
     ------------------------------------------------------------------ */
  const header = $("#site-header");
  const navToggle = $("#nav-toggle");
  const siteNav = $("#site-nav");
  const backToTop = $("#back-to-top");
  const navLinks = $$(".site-nav a[href^='#']");

  function closeNav() {
    if (!siteNav || !navToggle) return;
    siteNav.classList.remove("open");
    navToggle.setAttribute("aria-expanded", "false");
    navToggle.setAttribute("aria-label", "Open menu");
  }

  if (navToggle && siteNav) {
    navToggle.addEventListener("click", () => {
      const isOpen = siteNav.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", String(isOpen));
      navToggle.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
    });

    document.addEventListener("click", (event) => {
      if (!siteNav.classList.contains("open")) return;
      if (!siteNav.contains(event.target) && !navToggle.contains(event.target)) closeNav();
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeNav();
    });
  }

  navLinks.forEach((link) => link.addEventListener("click", closeNav));

  const sections = navLinks
    .map((link) => document.getElementById(link.getAttribute("href").slice(1)))
    .filter(Boolean);

  function updateScrollUI() {
    const y = window.scrollY || window.pageYOffset;
    if (header) header.classList.toggle("scrolled", y > 18);
    if (backToTop) backToTop.classList.toggle("visible", y > 620);

    let currentId = "";
    for (const section of sections) {
      if (section.getBoundingClientRect().top <= 160) currentId = section.id;
    }
    navLinks.forEach((link) => {
      link.classList.toggle("active", link.getAttribute("href") === `#${currentId}`);
    });
  }

  let scrollTicking = false;
  window.addEventListener("scroll", () => {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(() => {
      updateScrollUI();
      scrollTicking = false;
    });
  }, { passive: true });
  updateScrollUI();

  /* ------------------------------------------------------------------
     Reveal on scroll
     ------------------------------------------------------------------ */
  const revealEls = $$(".reveal");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  } else {
    revealEls.forEach((el, index) => {
      el.style.transitionDelay = `${(index % 4) * 45}ms`;
    });
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.1, rootMargin: "0px 0px -6% 0px" });
    revealEls.forEach((el) => revealObserver.observe(el));
  }

  /* ------------------------------------------------------------------
     Animated counters
     ------------------------------------------------------------------ */
  const counters = $$("[data-count]");
  const formatter = new Intl.NumberFormat("en-US");

  function renderCount(el, value) {
    const prefix = el.dataset.prefix || "";
    const suffix = el.dataset.suffix || "";
    const rounded = Math.round(value);
    const v = suffix ? String(rounded) : formatter.format(rounded);
    el.textContent = `${prefix}${v}${suffix}`;
  }

  function animateCounter(el) {
    const target = Number(el.dataset.count);
    if (!Number.isFinite(target)) return;
    if (reduceMotion) {
      renderCount(el, target);
      return;
    }
    const duration = 1400;
    const start = performance.now();
    renderCount(el, 0);
    function tick(now) {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      renderCount(el, Math.round(target * eased));
      if (progress < 1) window.requestAnimationFrame(tick);
    }
    window.requestAnimationFrame(tick);
  }

  if (counters.length) {
    if (reduceMotion || !("IntersectionObserver" in window)) {
      counters.forEach((el) => renderCount(el, Number(el.dataset.count)));
    } else {
      const counterObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          animateCounter(entry.target);
          observer.unobserve(entry.target);
        });
      }, { threshold: 0.45 });
      counters.forEach((el) => {
        renderCount(el, 0);
        counterObserver.observe(el);
      });
    }
  }

  /* ------------------------------------------------------------------
     Share / copy link + toast
     ------------------------------------------------------------------ */
  const toast = $("#toast");
  let toastTimer = 0;

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("show"), 2400);
  }

  async function copyLink() {
    const url = window.location.href.split("#")[0];
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(url);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = url;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        textarea.remove();
      }
      showToast("Link copied — share the mission log");
    } catch (err) {
      showToast("Copy failed — use your browser's address bar");
    }
  }

  ["#share-top", "#share-footer"].forEach((id) => {
    const button = $(id);
    if (button) button.addEventListener("click", copyLink);
  });
})();
