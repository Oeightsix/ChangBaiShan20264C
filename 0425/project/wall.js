// 第三章：FLIP 重组卡片墙
(function() {
  if (!window.BUILDING_DATA) return;
  const data = window.BUILDING_DATA;
  const stage = document.getElementById('wall-stage');
  if (!stage) return;

  // 演示用：取前 N 张
  const SAMPLE = 200;
  const items = data.items.slice(0, SAMPLE);
  const STAGE_W = () => stage.clientWidth;
  const STAGE_H = () => stage.clientHeight;
  const CARD = 78;

  // 极简建筑 SVG 线稿（按类型）
  const SVGS = {
    '皇宫': `<svg viewBox="0 0 60 50">
      <path d="M5 42 L55 42 L55 38 L5 38 Z"/>
      <path d="M2 38 L58 38 L52 30 L8 30 Z"/>
      <path d="M8 30 L52 30 L48 24 L12 24 Z"/>
      <path d="M12 24 L48 24 L44 18 L16 18 Z"/>
      <path d="M14 42 L14 30 M22 42 L22 30 M30 42 L30 30 M38 42 L38 30 M46 42 L46 30"/>
      <path d="M28 18 L30 12 L32 18"/>
    </svg>`,
    '官府': `<svg viewBox="0 0 60 50">
      <path d="M6 44 L54 44 L54 40 L6 40 Z"/>
      <path d="M3 40 L57 40 L50 32 L10 32 Z"/>
      <path d="M30 32 L30 40 M16 40 L16 32 M44 40 L44 32"/>
      <path d="M22 44 L22 36 L26 36 L26 44 M34 44 L34 36 L38 36 L38 44"/>
      <path d="M50 32 L52 28 L54 32 M6 32 L8 28 L10 32"/>
    </svg>`,
    '民居': `<svg viewBox="0 0 60 50">
      <path d="M8 44 L52 44 L52 28 L8 28 Z"/>
      <path d="M5 28 L55 28 L48 20 L12 20 Z"/>
      <path d="M22 44 L22 32 L30 32 L30 44"/>
      <path d="M38 36 L46 36 L46 30 L38 30 Z"/>
      <path d="M14 36 L18 36"/>
    </svg>`,
    '桥梁': `<svg viewBox="0 0 60 50">
      <path d="M2 40 L58 40"/>
      <path d="M6 32 Q30 18 54 32"/>
      <path d="M6 40 L6 32 M54 40 L54 32"/>
      <path d="M14 40 L14 36 Q14 32 18 32 Q22 32 22 36 L22 40"/>
      <path d="M30 40 L30 34 Q30 30 34 30 Q38 30 38 34 L38 40"/>
      <path d="M44 40 L44 36 Q44 33 47 33 Q50 33 50 36 L50 40"/>
      <path d="M2 44 L58 44"/>
    </svg>`,
  };

  // 创建卡片
  const cards = [];
  items.forEach((it, i) => {
    const el = document.createElement('div');
    el.className = 'wall-card';
    el.dataset.type = it.type;
    el.dataset.id = it.id;
    el.innerHTML = `
      <span class="dynasty-tag">${it.dynasty}</span>
      ${SVGS[it.type]}
      <div class="name">${it.name.length > 5 ? it.name.slice(0,5) : it.name}</div>
    `;
    el.addEventListener('mouseenter', e => showTooltip(e, it));
    el.addEventListener('mousemove', e => moveTooltip(e));
    el.addEventListener('mouseleave', hideTooltip);
    stage.appendChild(el);
    cards.push({ el, data: it });
  });

  // 工具提示
  const tooltip = document.createElement('div');
  tooltip.className = 'wall-tooltip';
  document.body.appendChild(tooltip);
  function showTooltip(e, it) {
    tooltip.innerHTML = `
      <div class="t-name">${it.name}</div>
      <div class="t-meta">
        <span>${it.dynastyFull}</span><span class="dot">·</span>
        <span>${it.province}</span><span class="dot">·</span>
        <span>${it.type}</span>
      </div>
    `;
    tooltip.classList.add('visible');
  }
  function moveTooltip(e) {
    tooltip.style.left = (e.clientX + 18) + 'px';
    tooltip.style.top = (e.clientY + 18) + 'px';
  }
  function hideTooltip() { tooltip.classList.remove('visible'); }

  // ============ 布局策略 ============
  const layouts = {
    grid() {
      const W = STAGE_W() - 80, H = STAGE_H() - 80;
      const cols = Math.floor(W / CARD);
      const rows = Math.ceil(items.length / cols);
      const offX = 40 + (W - cols * CARD) / 2;
      const offY = 40 + Math.max(0, (H - rows * CARD) / 2);
      return cards.map((c, i) => ({
        x: offX + (i % cols) * CARD,
        y: offY + Math.floor(i / cols) * CARD,
      }));
    },
    dynasty() {
      // 按朝代横向排列成"历史长河"
      const W = STAGE_W() - 100, H = STAGE_H() - 120;
      const dyns = data.dynasties.map(d => d.short);
      const groups = {};
      dyns.forEach(d => groups[d] = []);
      cards.forEach(c => groups[c.data.dynasty].push(c));
      // 每朝代分配宽度，按数量
      const totalCards = cards.length;
      let cursorX = 50;
      const positions = new Map();
      dyns.forEach(dn => {
        const gp = groups[dn];
        if (!gp.length) return;
        const colW = Math.max(2, Math.ceil(Math.sqrt(gp.length * 1.5)));
        const colsHere = colW;
        const rowsHere = Math.ceil(gp.length / colsHere);
        const sectionW = colsHere * CARD;
        gp.forEach((c, i) => {
          const cx = i % colsHere;
          const cy = Math.floor(i / colsHere);
          positions.set(c, {
            x: cursorX + cx * CARD,
            y: 60 + (H - rowsHere * CARD) / 2 + cy * CARD,
          });
        });
        cursorX += sectionW + 12;
      });
      // 居中
      const totalW = cursorX - 50;
      const offset = (STAGE_W() - totalW) / 2 - 50;
      return cards.map(c => {
        const p = positions.get(c) || { x: 0, y: 0 };
        return { x: p.x + offset, y: p.y };
      });
    },
    type() {
      // 四阵列
      const W = STAGE_W(), H = STAGE_H();
      const types = ['皇宫', '官府', '民居', '桥梁'];
      const quadrants = {
        '皇宫': { cx: W * 0.25, cy: H * 0.30 },
        '官府': { cx: W * 0.75, cy: H * 0.30 },
        '民居': { cx: W * 0.25, cy: H * 0.72 },
        '桥梁': { cx: W * 0.75, cy: H * 0.72 },
      };
      const groups = {};
      types.forEach(t => groups[t] = []);
      cards.forEach(c => groups[c.data.type].push(c));
      const positions = new Map();
      types.forEach(t => {
        const gp = groups[t];
        if (!gp.length) return;
        const cols = Math.ceil(Math.sqrt(gp.length * 1.4));
        const rows = Math.ceil(gp.length / cols);
        const ox = quadrants[t].cx - (cols * CARD) / 2;
        const oy = quadrants[t].cy - (rows * CARD) / 2;
        gp.forEach((c, i) => {
          positions.set(c, {
            x: ox + (i % cols) * CARD,
            y: oy + Math.floor(i / cols) * CARD,
          });
        });
      });
      return cards.map(c => positions.get(c) || { x: 0, y: 0 });
    },
    geo() {
      // 按地理位置（小型中国地图）
      const W = STAGE_W(), H = STAGE_H();
      const mapW = Math.min(W * 0.85, H * 1.25);
      const mapH = mapW * 0.8;
      const ox = (W - mapW) / 2;
      const oy = (H - mapH) / 2;
      return cards.map(c => ({
        x: ox + c.data.x * mapW + (Math.random() - 0.5) * 10,
        y: oy + c.data.y * mapH + (Math.random() - 0.5) * 10,
      }));
    }
  };

  let currentMode = 'grid';
  function applyLayout(mode) {
    currentMode = mode;
    const positions = layouts[mode]();
    cards.forEach((c, i) => {
      c.el.style.left = positions[i].x + 'px';
      c.el.style.top = positions[i].y + 'px';
    });
    // 标签控制
    document.querySelectorAll('.dynasty-axis').forEach(d =>
      d.classList.toggle('visible', mode === 'dynasty'));
    document.querySelectorAll('.type-cluster-label').forEach(d =>
      d.classList.toggle('visible', mode === 'type'));
  }

  // 初始布局
  setTimeout(() => applyLayout('grid'), 300);

  // 按钮
  document.querySelectorAll('.wall-btn').forEach(b => {
    b.addEventListener('click', () => {
      document.querySelectorAll('.wall-btn').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      applyLayout(b.dataset.mode);
    });
  });

  window.addEventListener('resize', () => applyLayout(currentMode));
})();
