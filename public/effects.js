// Background and interface effects.
// Night (dark theme): a constellation network, twinkling stars and the occasional shooting star.
// Day (light theme): soft sunlight orbs linked like a network and the occasional drifting dandelion seed.
// Both: light pulses on the architecture diagram, a cursor spotlight on cards, and headings that
// "decode" each time they scroll into view. Everything stays still when the visitor prefers reduced motion.
(() => {
  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const cssVar = (name) => getComputedStyle(root).getPropertyValue(name).trim();
  const isDay = () => root.dataset.theme === "light";

  function rgba(hex, alpha) {
    const h = hex.replace("#", "");
    if (h.length !== 6) return `rgba(167,139,250,${alpha})`;
    return `rgba(${parseInt(h.slice(0, 2), 16)},${parseInt(h.slice(2, 4), 16)},${parseInt(h.slice(4, 6), 16)},${alpha})`;
  }

  // ---------- Background canvas ----------
  const canvas = document.createElement("canvas");
  canvas.id = "fx-net";
  canvas.setAttribute("aria-hidden", "true");
  document.body.prepend(canvas);
  const ctx = canvas.getContext("2d");

  let W = 0, H = 0;
  let nodes = [], stars = [], meteors = [], seeds = [];
  let nextMeteor = performance.now() + 1500;
  let nextSeed = performance.now() + 800;
  const pointer = { x: -9999, y: -9999 };

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round(Math.min(90, (W * H) / 16000) * (coarse ? 0.5 : 1));
    nodes = Array.from({ length: count }, () => ({
      x: Math.random() * W, y: Math.random() * H,
      vx: (Math.random() - 0.5) * 0.25, vy: (Math.random() - 0.5) * 0.25,
      r: Math.random() * 1.4 + 0.8, color: (Math.random() * 4) | 0,
    }));
    stars = Array.from({ length: Math.round((W * H) / 9000) }, () => ({
      x: Math.random() * W, y: Math.random() * H,
      r: Math.random() * 0.9 + 0.2, t: Math.random() * 6.28, speed: 0.01 + Math.random() * 0.03,
    }));
  }

  function moveNodes(speed) {
    if (reduce) return;
    for (const p of nodes) {
      p.x += p.vx * speed;
      p.y += p.vy * speed;
      const dx = pointer.x - p.x, dy = pointer.y - p.y, d = Math.hypot(dx, dy);
      if (d < 200 && d > 1) { p.x += (dx / d) * 0.17; p.y += (dy / d) * 0.17; }
      if (p.x < -30) p.x = W + 30;
      if (p.x > W + 30) p.x = -30;
      if (p.y < -30) p.y = H + 30;
      if (p.y > H + 30) p.y = -30;
    }
  }

  // Lines between nearby points, and from points toward the cursor
  function drawLinks(reach, lineColor, pointerColor) {
    for (let i = 0; i < nodes.length; i++) {
      const p = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const q = nodes[j], d = Math.hypot(p.x - q.x, p.y - q.y);
        if (d < reach) {
          ctx.strokeStyle = lineColor(p, 1 - d / reach);
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
        }
      }
      const dm = Math.hypot(p.x - pointer.x, p.y - pointer.y);
      if (dm < 180) {
        ctx.strokeStyle = pointerColor(1 - dm / 180);
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(pointer.x, pointer.y); ctx.stroke();
      }
    }
  }

  function drawNight() {
    const colors = [cssVar("--c1"), cssVar("--c2"), cssVar("--c3"), cssVar("--c4")];
    const accent = cssVar("--accent");

    for (const s of stars) {
      if (!reduce) s.t += s.speed;
      ctx.fillStyle = `rgba(235,232,255,${0.25 + 0.45 * (0.5 + 0.5 * Math.sin(s.t))})`;
      ctx.fillRect(s.x, s.y, s.r * 1.6, s.r * 1.6);
    }

    if (!reduce) drawShootingStars(colors[1]);

    moveNodes(1);
    drawLinks(130, (p, k) => rgba(colors[p.color], k * 0.22), (k) => rgba(accent, k * 0.5));
    for (const p of nodes) {
      ctx.fillStyle = rgba(colors[p.color], 0.75);
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawShootingStars(tailColor) {
    const now = performance.now();
    if (now > nextMeteor) {
      const angle = (200 + Math.random() * 25) * Math.PI / 180;
      meteors.push({
        x: W * (0.3 + Math.random() * 0.7), y: Math.random() * H * 0.45,
        vx: Math.cos(angle) * 11, vy: Math.abs(Math.sin(angle)) * 11 + 3,
        life: 0, max: 55 + Math.random() * 25,
      });
      nextMeteor = now + 2500 + Math.random() * 5000;
    }
    meteors = meteors.filter((m) => m.life < m.max);
    for (const m of meteors) {
      m.life++;
      m.x += m.vx;
      m.y += m.vy;
      const fade = Math.sin((m.life / m.max) * Math.PI);
      const tx = m.x - m.vx * 9, ty = m.y - m.vy * 9;
      const g = ctx.createLinearGradient(m.x, m.y, tx, ty);
      g.addColorStop(0, `rgba(255,255,255,${0.95 * fade})`);
      g.addColorStop(0.3, rgba(tailColor, 0.6 * fade));
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.strokeStyle = g;
      ctx.lineWidth = 2;
      ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.fillStyle = `rgba(255,255,255,${fade})`;
      ctx.beginPath(); ctx.arc(m.x, m.y, 1.6, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawDay() {
    const link = (a) => `rgba(95,85,170,${a})`;
    moveNodes(0.8);
    drawLinks(160, (p, k) => link(k * 0.16), (k) => link(k * 0.45));
    // sunlight orbs
    for (const p of nodes) {
      const r = 4 + p.r * 5;
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      g.addColorStop(0, "rgba(255,255,255,.95)");
      g.addColorStop(0.55, "rgba(255,255,255,.45)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
    }
    if (!reduce) drawDandelions();
  }

  // A dandelion seed drifts across on the breeze now and then (the daytime twin of the shooting stars)
  function drawDandelions() {
    const now = performance.now();
    if (now > nextSeed && seeds.length < 3) {
      seeds.push({
        x: -40, y: H * (0.08 + Math.random() * 0.8),
        vx: 0.55 + Math.random() * 0.5, vy: -0.08 - Math.random() * 0.12,
        size: 26 + Math.random() * 14, phase: Math.random() * 6.28,
        tilt: -0.35 + Math.random() * 0.2, filaments: 16 + ((Math.random() * 6) | 0),
      });
      nextSeed = now + 3500 + Math.random() * 5000;
    }
    seeds = seeds.filter((d) => d.x < W + 60 && d.y > -60);
    for (const d of seeds) {
      d.phase += 0.025;
      d.x += d.vx;
      d.y += d.vy + Math.sin(d.phase) * 0.35;
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(d.tilt + Math.sin(d.phase * 0.8) * 0.25);
      ctx.globalAlpha = 0.9;
      ctx.shadowColor = "rgba(80,60,160,.55)";
      ctx.shadowBlur = 3;
      // stem and seed
      ctx.strokeStyle = "rgba(150,130,190,.85)";
      ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, d.size); ctx.stroke();
      ctx.fillStyle = "rgba(210,190,160,.95)";
      ctx.beginPath(); ctx.ellipse(0, d.size + 3, 1.3, 3.2, 0, 0, Math.PI * 2); ctx.fill();
      // fluffy top: fine filaments fanning out from the stem
      ctx.lineWidth = 0.9;
      for (let i = 0; i < d.filaments; i++) {
        const a = -Math.PI / 2 + (i / (d.filaments - 1) - 0.5) * Math.PI * 1.25;
        const len = d.size * (0.55 + 0.12 * Math.sin(i * 1.7));
        const ex = Math.cos(a) * len, ey = Math.sin(a) * len;
        ctx.strokeStyle = "rgba(255,255,255,.85)";
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(ex * 0.5, ey * 0.6 - 1, ex, ey); ctx.stroke();
        ctx.fillStyle = "rgba(255,255,255,.95)";
        ctx.beginPath(); ctx.arc(ex, ey, 1.3, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
  }

  function frame() {
    if (!document.hidden) {
      ctx.clearRect(0, 0, W, H);
      if (isDay()) drawDay(); else drawNight();
    }
    if (!reduce) requestAnimationFrame(frame);
  }

  window.addEventListener("resize", () => { resize(); if (reduce) frame(); });
  window.addEventListener("pointermove", (e) => { pointer.x = e.clientX; pointer.y = e.clientY; }, { passive: true });
  document.addEventListener("pointerleave", () => { pointer.x = pointer.y = -9999; });
  // with reduced motion the canvas is drawn once, so redraw it when the theme changes
  if (reduce) new MutationObserver(frame).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  resize();
  frame();

  // ---------- Light pulses on the architecture diagram ----------
  const svg = document.querySelector(".agent-diagram svg");
  const linkGroup = svg && svg.querySelector(".dg-links");
  if (svg && linkGroup && !reduce) {
    const NS = "http://www.w3.org/2000/svg";
    const layer = document.createElementNS(NS, "g");
    layer.setAttribute("aria-hidden", "true");
    svg.querySelectorAll(".dg-link").forEach((line, i) => {
      const [x1, y1, x2, y2] = ["x1", "y1", "x2", "y2"].map((a) => line.getAttribute(a));
      [[`M${x1},${y1} L${x2},${y2}`, "var(--accent)", "3"], [`M${x2},${y2} L${x1},${y1}`, "var(--accent-2)", "2.2"]]
        .forEach(([path, fill, r], j) => {
          const dot = document.createElementNS(NS, "circle");
          dot.setAttribute("r", r);
          dot.setAttribute("class", "fx-packet");
          dot.setAttribute("fill", fill);
          const motion = document.createElementNS(NS, "animateMotion");
          motion.setAttribute("dur", `${2.2 + (i % 3) * 0.5}s`);
          motion.setAttribute("begin", `${i * 0.37 + j * 1.1}s`);
          motion.setAttribute("repeatCount", "indefinite");
          motion.setAttribute("path", path);
          motion.setAttribute("keyPoints", "0;1");
          motion.setAttribute("keyTimes", "0;1");
          motion.setAttribute("calcMode", "spline");
          motion.setAttribute("keySplines", "0.4 0 0.2 1");
          dot.appendChild(motion);
          layer.appendChild(dot);
        });
    });
    linkGroup.after(layer);
  }

  // ---------- Cursor spotlight on cards ----------
  const SPOT = ".card, .contact-card";
  document.addEventListener("pointermove", (e) => {
    const card = e.target.closest && e.target.closest(SPOT);
    if (!card) return;
    const box = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${e.clientX - box.left}px`);
    card.style.setProperty("--my", `${e.clientY - box.top}px`);
  }, { passive: true });
  document.addEventListener("pointerout", (e) => {
    const card = e.target.closest && e.target.closest(SPOT);
    if (card && !card.contains(e.relatedTarget)) {
      card.style.removeProperty("--mx");
      card.style.removeProperty("--my");
    }
  });

  // ---------- Headings decode each time they scroll into view ----------
  if (!reduce && "IntersectionObserver" in window) {
    const GLYPHS = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789/{}[]=+*#";
    const escape = (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c] || c);
    const decode = (el) => {
      if (el.dataset.fxRunning) return;
      el.dataset.fxRunning = "1";
      const text = el.dataset.fxText || (el.dataset.fxText = el.textContent);
      el.setAttribute("aria-label", text);
      const steps = 22;
      let step = 0;
      const tick = () => {
        step++;
        const shown = Math.floor((step / steps) * text.length);
        let html = "";
        for (let i = 0; i < text.length; i++) {
          const ch = text[i];
          html += i < shown || ch === " "
            ? escape(ch)
            : `<span class="fx-glyph" aria-hidden="true">${escape(GLYPHS[(Math.random() * GLYPHS.length) | 0])}</span>`;
        }
        el.innerHTML = html;
        if (step < steps) {
          setTimeout(tick, 28);
        } else {
          el.textContent = text;
          el.removeAttribute("aria-label");
          delete el.dataset.fxRunning;
        }
      };
      tick();
    };
    // play when mostly visible; re-arm once the heading has fully left the screen
    const watcher = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.intersectionRatio >= 0.6 && e.target.dataset.fxArmed !== "0") {
        e.target.dataset.fxArmed = "0";
        decode(e.target);
      } else if (!e.isIntersecting) {
        e.target.dataset.fxArmed = "1";
      }
    }), { threshold: [0, 0.6] });
    document.querySelectorAll(".hero h1, .section-title").forEach((h) => watcher.observe(h));
  }
})();
