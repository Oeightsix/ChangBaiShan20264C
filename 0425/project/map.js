// 第二章：d3-contour 等高线热力地图 + 时光滑块
(function() {
  if (!window.d3 || !window.BUILDING_DATA) return;
  const data = window.BUILDING_DATA;

  const wrap = document.getElementById('map-canvas-wrap');
  if (!wrap) return;

  // 中国轮廓近似多边形（简化）—— 用作底图
  const chinaOutline = [
    [0.16,0.42],[0.20,0.32],[0.28,0.22],[0.36,0.18],[0.46,0.18],[0.55,0.21],
    [0.62,0.18],[0.72,0.20],[0.80,0.26],[0.78,0.32],[0.75,0.36],[0.78,0.44],
    [0.74,0.52],[0.70,0.62],[0.65,0.72],[0.58,0.80],[0.50,0.82],[0.42,0.78],
    [0.36,0.76],[0.30,0.66],[0.24,0.58],[0.18,0.50],[0.16,0.42]
  ];

  let activeFilter = 'all';
  let activeDynastyIdx = 9; // 默认清

  // 创建 SVG
  const svg = d3.select(wrap).append('svg')
    .attr('viewBox', '0 0 1000 800')
    .attr('preserveAspectRatio', 'xMidYMid meet');

  // 渐变定义
  const defs = svg.append('defs');
  const grad = defs.append('linearGradient').attr('id', 'contour-grad').attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 1);
  grad.append('stop').attr('offset', '0%').attr('stop-color', '#d4a857');
  grad.append('stop').attr('offset', '50%').attr('stop-color', '#7fa893');
  grad.append('stop').attr('offset', '100%').attr('stop-color', '#3a5f4f');

  // 大地纹理
  const bg = svg.append('g').attr('class', 'bg');
  // 中国轮廓
  bg.append('path')
    .attr('d', 'M' + chinaOutline.map(p => (p[0]*1000) + ',' + (p[1]*800)).join(' L') + 'Z')
    .attr('fill', 'rgba(58,95,79,0.04)')
    .attr('stroke', 'rgba(244,237,224,0.18)')
    .attr('stroke-width', 0.6)
    .attr('stroke-dasharray', '2,3');

  // 点阵填充
  const dotsG = bg.append('g');
  for (let x = 0; x < 1000; x += 14) {
    for (let y = 0; y < 800; y += 14) {
      // 是否在轮廓内
      const px = x/1000, py = y/800;
      if (pointInPoly([px, py], chinaOutline)) {
        dotsG.append('circle')
          .attr('cx', x).attr('cy', y).attr('r', 0.6)
          .attr('fill', 'rgba(127,168,147,0.18)');
      }
    }
  }

  function pointInPoly(p, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], yi = poly[i][1];
      const xj = poly[j][0], yj = poly[j][1];
      const intersect = ((yi > p[1]) !== (yj > p[1])) &&
        (p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  const contoursG = svg.append('g').attr('class', 'contours');
  const pointsG = svg.append('g').attr('class', 'points');
  const labelsG = svg.append('g').attr('class', 'labels');

  // 主要省份标签
  const labelProvinces = ['北京','山西','陕西','江苏','浙江','安徽','福建','四川','广东','河南','山东'];
  data.provinces.forEach(p => {
    if (labelProvinces.includes(p.name)) {
      labelsG.append('text')
        .attr('x', p.x * 1000)
        .attr('y', p.y * 800 - 14)
        .attr('text-anchor', 'middle')
        .attr('fill', 'rgba(244,237,224,0.55)')
        .attr('font-family', 'Source Han Serif SC, serif')
        .attr('font-size', 11)
        .attr('letter-spacing', 2)
        .text(p.name);
    }
  });

  // 等高线计算函数
  function computeDensityGrid(items, gridW, gridH) {
    const grid = new Array(gridW * gridH).fill(0);
    items.forEach(item => {
      const cx = item.x * gridW;
      const cy = item.y * gridH;
      const radius = 5;
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          const x = Math.round(cx + dx), y = Math.round(cy + dy);
          if (x < 0 || x >= gridW || y < 0 || y >= gridH) continue;
          const d = Math.sqrt(dx*dx + dy*dy);
          if (d > radius) continue;
          grid[y * gridW + x] += Math.exp(-d * d / 8) * (item.scale || 1);
        }
      }
    });
    return grid;
  }

  function render() {
    contoursG.selectAll('*').remove();
    pointsG.selectAll('*').remove();

    // 筛选数据
    const dyn = data.dynasties[activeDynastyIdx];
    let filtered = data.items.filter(it => {
      if (activeFilter !== 'all' && it.type !== activeFilter) return false;
      // 朝代时间窗：累积到选中朝代
      if (it.year > dyn.end + 50) return false;
      return true;
    });

    const gridW = 100, gridH = 80;
    const values = computeDensityGrid(filtered, gridW, gridH);

    const contours = d3.contours()
      .size([gridW, gridH])
      .thresholds([0.3, 0.6, 1.0, 1.6, 2.4, 3.5, 5.0, 7.5])(values);

    const colorScale = d3.scaleLinear()
      .domain([0.3, 7.5])
      .range(['rgba(58,95,79,0.12)', 'rgba(212,168,87,0.5)']);
    const strokeScale = d3.scaleLinear()
      .domain([0.3, 7.5])
      .range(['rgba(127,168,147,0.25)', 'rgba(240,200,120,0.85)']);

    contours.forEach(c => {
      contoursG.append('path')
        .attr('d', d3.geoPath()(scaleContour(c, 1000/gridW, 800/gridH)))
        .attr('fill', colorScale(c.value))
        .attr('stroke', strokeScale(c.value))
        .attr('stroke-width', 0.6 + c.value * 0.08)
        .attr('opacity', 0)
        .transition().duration(800)
        .attr('opacity', 1);
    });

    // 散点（建筑位置）
    pointsG.selectAll('circle')
      .data(filtered)
      .enter().append('circle')
      .attr('cx', d => d.x * 1000)
      .attr('cy', d => d.y * 800)
      .attr('r', 0)
      .attr('fill', d => ({
        '皇宫': '#f0c878',
        '官府': '#b89968',
        '民居': '#7fa893',
        '桥梁': '#6b8f7d'
      })[d.type])
      .attr('opacity', 0.7)
      .transition().duration(600).delay((d, i) => i * 2)
      .attr('r', 1.6);

    // 更新侧边数据
    updateSide(filtered);
  }

  function scaleContour(c, sx, sy) {
    return {
      ...c,
      coordinates: c.coordinates.map(poly =>
        poly.map(ring => ring.map(p => [p[0]*sx, p[1]*sy]))
      )
    };
  }

  function updateSide(filtered) {
    // top province
    const counts = {};
    filtered.forEach(d => counts[d.province] = (counts[d.province] || 0) + 1);
    const top = Object.entries(counts).sort((a,b) => b[1]-a[1]).slice(0, 6);
    const topEl = document.getElementById('top-provinces');
    if (topEl) {
      topEl.innerHTML = top.map((p, i) =>
        `<div class="top-province">
          <span class="rank">${String(i+1).padStart(2,'0')}</span>
          <span class="name">${p[0]}</span>
          <span class="val">${p[1]}</span>
        </div>`).join('');
    }
    const cur = document.getElementById('current-count');
    if (cur) cur.textContent = filtered.length;
  }

  // 过滤标签
  document.querySelectorAll('.pill').forEach(p => {
    p.addEventListener('click', () => {
      document.querySelectorAll('.pill').forEach(x => x.classList.remove('active'));
      p.classList.add('active');
      activeFilter = p.dataset.type;
      render();
    });
  });

  // 时光滑块
  const ticksWrap = document.getElementById('slider-ticks');
  const handle = document.getElementById('slider-handle');
  const eraName = document.getElementById('current-era-name');
  const eraRange = document.getElementById('current-era-range');

  if (ticksWrap) {
    ticksWrap.innerHTML = data.dynasties.map((d, i) =>
      `<div class="slider-tick ${i === activeDynastyIdx ? 'active' : ''}" data-i="${i}">
        <div class="mark"></div>
        <div class="name">${d.short}</div>
      </div>`).join('');

    function updateHandle() {
      const total = data.dynasties.length;
      const pct = (activeDynastyIdx + 0.5) / total * 100;
      if (handle) handle.style.left = pct + '%';
      const dyn = data.dynasties[activeDynastyIdx];
      if (eraName) eraName.textContent = dyn.name;
      if (eraRange) {
        const fmt = y => y < 0 ? `BCE ${-y}` : `CE ${y}`;
        eraRange.textContent = `${fmt(dyn.start)} — ${fmt(dyn.end)}`;
      }
      ticksWrap.querySelectorAll('.slider-tick').forEach(t => {
        t.classList.toggle('active', +t.dataset.i === activeDynastyIdx);
      });
    }

    ticksWrap.querySelectorAll('.slider-tick').forEach(t => {
      t.addEventListener('click', () => {
        activeDynastyIdx = +t.dataset.i;
        updateHandle();
        render();
      });
    });

    updateHandle();
  }

  // 鼠标坐标显示
  const coordsEl = document.getElementById('map-coords');
  svg.on('mousemove', function(ev) {
    if (!coordsEl) return;
    const pt = d3.pointer(ev);
    const lon = (pt[0]/1000 * 60 + 73).toFixed(2);
    const lat = (50 - pt[1]/800 * 35).toFixed(2);
    coordsEl.textContent = `LON ${lon}°E · LAT ${lat}°N`;
  });

  render();
})();
