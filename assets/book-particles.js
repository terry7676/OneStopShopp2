(() => {
  'use strict';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches || !('IntersectionObserver' in window) || !window.CanvasRenderingContext2D) return;
  const hosts = Array.from(document.querySelectorAll('#publications .book-card > a:first-child, #featured-book .outer-space-art'))
    .filter(host => host.querySelector('img'));
  const states = new Map();
  const clamp = (n, min = 0, max = 1) => Math.min(max, Math.max(min, n));
  const mix = (a, b, t) => a + (b - a) * t;
  // Reflect rather than clamp scattered particles, avoiding a hard rectangular edge.
  const reflect = (v, max) => v < 2 ? 4 - v : v > max - 2 ? 2 * (max - 2) - v : v;

  function finish(host, sweep = true) {
    const state = states.get(host);
    if (!state) return;
    state.phase = 'shown';
    cancelAnimationFrame(state.frame || 0);
    clearTimeout(state.timeout);
    if (state.loaded) state.img.removeEventListener('load', state.loaded);
    if (state.failed) state.img.removeEventListener('error', state.failed);
    state.canvas?.remove();
    state.canvas = null;
    state.frame = 0;
    state.loaded = state.failed = null;
    host.classList.remove('particle-pending', 'particle-forming');
    state.img.style.removeProperty('opacity');
    if (sweep && !motion.matches && host.classList.contains('book-cover-shine')) {
      host.classList.remove('book-cover-swept');
      // Keep the original cover shine, but start it once the cover is solid.
      void host.offsetWidth;
      host.classList.add('book-cover-swept');
    }
  }

  // Re-arm only after the entire cover has left the viewport, not while
  // the visitor nudges the page within the same row.
  function arm(host) {
    const state = states.get(host);
    if (!state || motion.matches || document.hidden) return;
    if (state.phase !== 'armed') finish(host, false);
    state.phase = 'armed';
    host.classList.remove('book-cover-swept');
    host.classList.add('particle-pending');
  }

  function begin(host) {
    const state = states.get(host);
    if (!state || state.phase !== 'armed' || !state.inView) return;
    state.phase = 'forming';
    const img = state.img;
    if (!img.complete || !img.naturalWidth) {
      if (img.complete) { finish(host, false); return; }
      state.loaded = () => {
        if (state.phase === 'forming' && state.inView) {
          state.phase = 'armed';
          begin(host);
        }
      };
      state.failed = () => finish(host, false);
      img.addEventListener('load', state.loaded, { once: true });
      img.addEventListener('error', state.failed, { once: true });
      state.timeout = setTimeout(() => finish(host, false), 2500);
      return;
    }
    clearTimeout(state.timeout);
    if (motion.matches || document.hidden) { finish(host, false); return; }

    try {
      host.classList.remove('particle-pending');
      host.classList.add('particle-forming');
      const imgRect = img.getBoundingClientRect();
      const hostRect = host.getBoundingClientRect();
      const width = img.offsetWidth;
      const height = img.offsetHeight;
      if (width < 20 || height < 20) { finish(host, false); return; }
      const pad = Math.min(20, Math.round(width * .1));
      const w = width + 2 * pad, h = height + 2 * pad;
      const dpr = Math.min(2, devicePixelRatio || 1);
      const canvas = document.createElement('canvas');
      state.canvas = canvas;
      canvas.className = 'book-particle-canvas';
      canvas.setAttribute('aria-hidden', 'true');
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      Object.assign(canvas.style, {
        left: (imgRect.left - hostRect.left - pad) + 'px',
        top: (imgRect.top - hostRect.top - pad) + 'px',
        width: w + 'px', height: h + 'px'
      });
      const ctx = canvas.getContext('2d');
      const sampling = document.createElement('canvas');
      const columns = Math.max(18, Math.min(38, Math.round(width / 5.3)));
      const rows = Math.max(22, Math.min(51, Math.round(height / 5.3)));
      sampling.width = columns;
      sampling.height = rows;
      const sample = sampling.getContext('2d', { willReadFrequently: true });
      if (!ctx || !sample) { finish(host, false); return; }
      sample.drawImage(img, 0, 0, columns, rows);
      const pixels = sample.getImageData(0, 0, columns, rows).data;
      const cellW = width / columns, cellH = height / rows;
      const particles = [];
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < columns; x++) {
          const pixel = (y * columns + x) * 4;
          if (pixels[pixel + 3] < 40) continue;
          const tx = pad + (x + .5) * cellW, ty = pad + (y + .5) * cellH;
          const angle = Math.atan2(ty - h / 2, tx - w / 2) + (Math.random() - .5) * 1.8;
          const spread = 26 + Math.random() * 74;
          const sx = reflect(tx + Math.cos(angle) * spread, w);
          const sy = reflect(ty + Math.sin(angle) * spread, h);
          const rgb = [pixels[pixel], pixels[pixel + 1], pixels[pixel + 2]];
          const color = 'rgb(' + rgb.join(',') + ')';
          const glint = 'rgb(' + rgb.map((c, i) => Math.round(mix(c, [161,220,255][i], .73))).join(',') + ')';
          particles.push({tx, ty, sx, sy, color, glint,
            spark: Math.random() < .12, bend: (Math.random() - .5) * 54, delay: (y / rows * .13 + Math.random() * .14) });
        }
      }
      canvas.dataset.particleCount = String(particles.length);
      host.append(canvas);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const duration = 1400;
      const offset = (state.index % 4) * 55;
      let startedAt, lastPaint = -Infinity;
      function render(now) {
        if (state.phase !== 'forming' || state.canvas !== canvas) return;
        if (startedAt === undefined) startedAt = now;
        const elapsed = now - startedAt - offset;
        const progress = clamp(elapsed / duration);
        // Fine particles are cheap individually, but cap redraws to 30fps
        // when several books are entering together.
        if (progress < 1 && now - lastPaint < 32) {
          state.frame = requestAnimationFrame(render);
          return;
        }
        lastPaint = now;
        ctx.clearRect(0, 0, w, h);
        const solid = clamp((progress - .72) / .28);
        img.style.opacity = String(solid * solid);
        for (const part of particles) {
          const p = clamp((progress - part.delay) / (1 - part.delay));
          const eased = 1 - Math.pow(1 - p, 3);
          const cx = mix(part.sx, part.tx, eased) + Math.sin(p * Math.PI) * part.bend;
          const cy = mix(part.sy, part.ty, eased) - Math.sin(p * Math.PI) * part.bend * .55;
          const shape = clamp((p - .48) / .52);
          const sizeX = mix(part.spark ? 2.2 : 1.35, cellW + .2, shape);
          const sizeY = mix(part.spark ? 2.2 : 1.35, cellH + .2, shape);
          ctx.globalAlpha = (1 - solid) * mix(.82, 1, p);
          ctx.fillStyle = p < .48 ? (part.spark ? '#e2f4ff' : part.glint) : part.color;
          if (p < .43) {
            ctx.beginPath();
            ctx.arc(cx, cy, sizeX * .5, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillRect(cx - sizeX / 2, cy - sizeY / 2, sizeX, sizeY);
          }
          // A sparse glimmer keeps the early particles luminous without strobing.
          if (p < .35 && part.spark) {
            ctx.globalAlpha *= .16;
            ctx.fillRect(cx - 2, cy - 2, 4, 4);
          }
        }
        ctx.globalAlpha = 1;
        if (progress >= 1) finish(host);
        else state.frame = requestAnimationFrame(render);
      }
      state.frame = requestAnimationFrame(render);
      state.timeout = setTimeout(() => finish(host), duration + offset + 600);
    } catch (_) {
      // Canvas security/decoding failures must not affect the book catalog.
      finish(host, false);
    }
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const state = states.get(entry.target);
      if (!state) continue;
      state.inView = entry.isIntersecting;
      if (motion.matches || document.hidden) continue;
      if (!entry.isIntersecting) {
        arm(entry.target);
      } else if (entry.intersectionRatio >= .10) {
        begin(entry.target);
      }
    }
  }, { threshold: [0, .10] });

  hosts.forEach((host, index) => {
    const img = host.querySelector('img');
    states.set(host, { img, index, phase: 'armed', inView: false });
    host.classList.add('particle-pending');
    observer.observe(host);
    host.addEventListener('focusin', () => finish(host, false));
  });
  const cancelAll = () => [...states.keys()].forEach(host => finish(host, false));
  const rearmOffscreen = () => {
    for (const [host, state] of states) {
      const r=host.getBoundingClientRect();
      if (r.bottom <= 0 || r.top >= innerHeight) arm(host);
    }
  };
  motion.addEventListener?.('change', () => { if (motion.matches) cancelAll(); else rearmOffscreen(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelAll();
    else if (!motion.matches) rearmOffscreen();
  });
  window.addEventListener('resize', () => {
    for (const [host, state] of states) if (state.phase === 'forming') finish(host, false);
  }, { passive: true });
})();
