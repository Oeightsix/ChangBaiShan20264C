// Three.js Hero 场景：飞檐木结构 + 丁达尔光
(function() {
  const container = document.getElementById('hero-canvas');
  if (!container || !window.THREE) return;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0a1310, 0.04);

  const camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 200);
  camera.position.set(8, 4, 14);
  camera.lookAt(0, 1, 0);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.setClearColor(0x000000, 0);
  container.appendChild(renderer.domElement);

  // 灯光：暖色侧光（金色丁达尔）
  const ambient = new THREE.AmbientLight(0x3a5f4f, 0.4);
  scene.add(ambient);
  const keyLight = new THREE.DirectionalLight(0xf0c878, 1.4);
  keyLight.position.set(-8, 6, 4);
  scene.add(keyLight);
  const rim = new THREE.DirectionalLight(0x7fa893, 0.5);
  rim.position.set(6, 2, -6);
  scene.add(rim);
  const point = new THREE.PointLight(0xe8a85c, 1, 20);
  point.position.set(-4, 3, 3);
  scene.add(point);

  // 木材材质
  const woodDark = new THREE.MeshStandardMaterial({ color: 0x2a1f12, roughness: 0.85, metalness: 0.15 });
  const woodMid = new THREE.MeshStandardMaterial({ color: 0x4a3220, roughness: 0.75, metalness: 0.2 });
  const woodGold = new THREE.MeshStandardMaterial({ color: 0x8b6f47, roughness: 0.6, metalness: 0.35, emissive: 0x2a1808, emissiveIntensity: 0.3 });

  // 整体组
  const eaves = new THREE.Group();
  scene.add(eaves);

  // 主梁
  const mainBeam = new THREE.Mesh(new THREE.BoxGeometry(10, 0.5, 0.5), woodMid);
  mainBeam.position.y = 2;
  eaves.add(mainBeam);

  // 立柱
  for (let i = -4; i <= 4; i += 4) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 4, 12), woodDark);
    col.position.set(i, 0, 0);
    eaves.add(col);
  }

  // 斗拱（简化）：层层叠叠的方块
  function makeDougong(x, y, z) {
    const g = new THREE.Group();
    for (let layer = 0; layer < 4; layer++) {
      const w = 0.8 - layer * 0.1;
      const block = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.18, 0.6 + layer * 0.15),
        layer === 3 ? woodGold : woodMid
      );
      block.position.y = layer * 0.2;
      // 偏转
      if (layer % 2 === 1) block.rotation.y = Math.PI / 2;
      g.add(block);

      // 翘出的斗
      if (layer >= 1) {
        for (let s = -1; s <= 1; s += 2) {
          const dou = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.18), woodGold);
          dou.position.set(s * (w/2 + 0.1), layer * 0.2, 0);
          g.add(dou);
        }
      }
    }
    g.position.set(x, y, z);
    return g;
  }
  eaves.add(makeDougong(-4, 2.3, 0));
  eaves.add(makeDougong(0, 2.3, 0));
  eaves.add(makeDougong(4, 2.3, 0));

  // 椽子（屋顶斜梁）
  for (let i = -10; i <= 10; i++) {
    const rafter = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 3.5), woodMid);
    rafter.position.set(i * 0.5, 3.4, 0.4);
    rafter.rotation.x = -Math.PI * 0.18;
    eaves.add(rafter);
  }

  // 飞檐翘角（左右）
  function makeFlying(x, dir) {
    const g = new THREE.Group();
    // 主翘梁 - 用曲线
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.5 * dir, 0.2, 0),
      new THREE.Vector3(1.2 * dir, 0.8, 0),
      new THREE.Vector3(1.6 * dir, 1.5, 0),
    ]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 30, 0.08, 8, false), woodGold);
    g.add(tube);
    // 装饰瑞兽（圆球占位）
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), woodGold);
    orb.position.set(1.6 * dir, 1.5, 0);
    g.add(orb);
    g.position.set(x, 3.4, 0.4);
    return g;
  }
  eaves.add(makeFlying(-5, -1));
  eaves.add(makeFlying(5, 1));

  // 屋顶瓦面（半透明大三角）
  const roofGeo = new THREE.BoxGeometry(11, 0.1, 4);
  const roof = new THREE.Mesh(roofGeo, new THREE.MeshStandardMaterial({ color: 0x1a2820, roughness: 0.95, metalness: 0.5 }));
  roof.position.set(0, 3.7, 0.4);
  roof.rotation.x = -Math.PI * 0.18;
  eaves.add(roof);

  // 丁达尔光柱（多层透明锥体）
  const lightShaftMat = new THREE.MeshBasicMaterial({
    color: 0xf0c878,
    transparent: true,
    opacity: 0.06,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  for (let i = 0; i < 5; i++) {
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(2 + i * 0.5, 14, 16, 1, true),
      lightShaftMat
    );
    cone.position.set(-6 + i * 0.6, 4, -2);
    cone.rotation.z = Math.PI * 0.2;
    cone.rotation.x = Math.PI * 0.1;
    scene.add(cone);
  }

  // 飘浮粒子（尘埃）
  const dustGeo = new THREE.BufferGeometry();
  const dustCount = 400;
  const positions = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    positions[i*3]   = (Math.random() - 0.5) * 24;
    positions[i*3+1] = Math.random() * 8 - 1;
    positions[i*3+2] = (Math.random() - 0.5) * 16;
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const dustMat = new THREE.PointsMaterial({
    color: 0xf0c878,
    size: 0.04,
    transparent: true,
    opacity: 0.6,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const dust = new THREE.Points(dustGeo, dustMat);
  scene.add(dust);

  // 整组旋转一点点，更有立体感
  eaves.rotation.y = -0.35;
  eaves.position.y = -0.5;

  // 鼠标视差
  let tx = 0, ty = 0;
  window.addEventListener('mousemove', e => {
    tx = (e.clientX / window.innerWidth - 0.5) * 0.4;
    ty = (e.clientY / window.innerHeight - 0.5) * 0.2;
  });

  let t = 0;
  function animate() {
    t += 0.005;
    eaves.rotation.y = -0.35 + Math.sin(t * 0.5) * 0.04 + tx * 0.5;
    eaves.rotation.x = ty * 0.3;
    // 粒子飘浮
    const pos = dustGeo.attributes.position.array;
    for (let i = 0; i < dustCount; i++) {
      pos[i*3+1] += 0.005 + Math.sin(t + i) * 0.001;
      if (pos[i*3+1] > 7) pos[i*3+1] = -1;
    }
    dustGeo.attributes.position.needsUpdate = true;
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }
  animate();

  window.addEventListener('resize', () => {
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
  });
})();
