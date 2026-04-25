// 萤火虫光标 + UI 音效
(function() {
  const cursor = document.createElement('div');
  cursor.className = 'firefly';
  document.body.appendChild(cursor);

  let mx = window.innerWidth / 2, my = window.innerHeight / 2;
  let cx = mx, cy = my;

  // 拖尾
  const trails = [];
  for (let i = 0; i < 6; i++) {
    const t = document.createElement('div');
    t.className = 'firefly-trail';
    t.style.opacity = (1 - i / 6) * 0.4;
    document.body.appendChild(t);
    trails.push({ el: t, x: mx, y: my });
  }

  window.addEventListener('mousemove', e => {
    mx = e.clientX; my = e.clientY;
  });

  function tick() {
    cx += (mx - cx) * 0.22;
    cy += (my - cy) * 0.22;
    cursor.style.transform = `translate(${cx}px, ${cy}px) translate(-50%, -50%)`;

    let px = cx, py = cy;
    trails.forEach((t, i) => {
      t.x += (px - t.x) * (0.32 - i * 0.03);
      t.y += (py - t.y) * (0.32 - i * 0.03);
      t.el.style.transform = `translate(${t.x}px, ${t.y}px) translate(-50%, -50%)`;
      px = t.x; py = t.y;
    });
    requestAnimationFrame(tick);
  }
  tick();

  // 磁吸 hover
  const hoverSel = 'a, button, [data-magnetic], .pill, .wall-btn, .wall-card, .slider-tick, .outro-cta';
  document.addEventListener('mouseover', e => {
    if (e.target.closest && e.target.closest(hoverSel)) {
      cursor.classList.add('hover');
      playHover();
    }
  });
  document.addEventListener('mouseout', e => {
    if (e.target.closest && e.target.closest(hoverSel)) {
      cursor.classList.remove('hover');
    }
  });

  // ============ Web Audio 极轻微 UI 音效 ============
  let audioCtx = null;
  function getCtx() {
    if (!audioCtx) {
      try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e) {}
    }
    return audioCtx;
  }
  let lastHover = 0;
  function playHover() {
    const now = performance.now();
    if (now - lastHover < 80) return;
    lastHover = now;
    const ctx = getCtx(); if (!ctx) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = 1200 + Math.random() * 400;
    g.gain.setValueAtTime(0, ctx.currentTime);
    g.gain.linearRampToValueAtTime(0.012, ctx.currentTime + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.08);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.1);
  }
  function playClick() {
    const ctx = getCtx(); if (!ctx) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(800, ctx.currentTime);
    o.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + 0.12);
    g.gain.setValueAtTime(0.04, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.15);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.16);
  }
  document.addEventListener('click', e => {
    if (e.target.closest && e.target.closest(hoverSel)) playClick();
  });

  window.__sfx = { hover: playHover, click: playClick };
})();
