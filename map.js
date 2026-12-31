(() => {
  const DATA = window.SCAR_MAP_DATA || [];
  const canvasWrap = document.getElementById('canvasWrap');
  const labelsLayer = document.getElementById('labelsLayer');
  const loadingMask = document.getElementById('loadingMask');
  const landmarkListEl = document.getElementById('landmarkList');
  const detailDrawer = document.getElementById('detailDrawer');
  const compassRing = document.getElementById('compassRing');

  // 核心状态
  window.SCAR_ACTIVE_VIEW ||= 'campus';
  let activeId = null;
  let isFocused = false;
  let activeCat = window.enrollPick ? 'academy' : 'all';
  let showLabels = true;
  let showShuttle = true;
  let xrayMode = false;
  let autoRotate = false;
  let campusPaused = window.SCAR_ACTIVE_VIEW !== 'campus';

  // 云端成员缓存与透明立绘 1:1 智能识头裁剪头像
  const SUPABASE_URL = 'https://frfkfjlugcblmjxrjxmq.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_QLif4fZ1ibzCibRLgj_IEg_i7hIY754';
  const FACULTY_SQUAD_ID = 'sq-faculty';
  const RANK_WEIGHT = { RS: 1, BE: 2, RE: 3, NE: 4, SE: 5, SS: 6 };
  let cachedRosterPromise = null;
  let rosterLoadedAt = 0;

  function makeMiniSilhouette(gender) {
    const isFemale = gender === '女';
    const path = isFemale
      ? 'M50 18 C36 18,28 28,28 44 C27 58,24 72,20 88 L80 88 C76 72,73 58,72 44 C72 28,64 18,50 18 Z'
      : 'M50 16 C38 16,32 25,32 37 C32 46,36 53,41 56 L41 64 C27 68,18 76,14 96 L86 96 C82 76,73 68,59 64 L59 56 C64 53,68 46,68 37 C68 25,62 16,50 16 Z';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#0f192d"/><path d="${path}" fill="#04070d" stroke="rgba(103,232,249,0.35)" stroke-width="1.6"/></svg>`;
    return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
  }

  function fetchCloudCharacters() {
    if (cachedRosterPromise && Date.now()-rosterLoadedAt < 30000) return cachedRosterPromise;
    rosterLoadedAt = Date.now();
    const query = async withCrop => {
      const fields = 'id,squad_id,codename,rank,gender,major_academy,minor_academy,grade,image_url,sort_order';
      const url = `${SUPABASE_URL}/rest/v1/characters?select=${fields}${withCrop ? ',avatar_crop' : ''}&order=sort_order.asc,created_at.asc`;
      const res = await fetch(url, {headers: {apikey:SUPABASE_KEY, Authorization:`Bearer ${SUPABASE_KEY}`}});
      if (withCrop && res.status === 400) return query(false);
      if (!res.ok) throw new Error('无法读取学院成员');
      return res.json();
    };
    cachedRosterPromise = query(true).catch(() => { cachedRosterPromise = null; return []; });
    return cachedRosterPromise;
  }

  // Three.js 核心对象
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050810);
  scene.fog = new THREE.FogExp2(0x050810, 0.0042);

  const camera = new THREE.PerspectiveCamera(
    45,
    window.innerWidth / window.innerHeight,
    0.5,
    600
  );
  const DEFAULT_CAM_POS = new THREE.Vector3(0, 88, 118);
  const compact=matchMedia('(max-width:960px),(max-height:540px)');
  function fitCampus(){
    // 竖屏扩大水平取景范围，不裁掉左右两翼。
    camera.fov=compact.matches?Math.min(94,Math.max(45,2*Math.atan(.46/camera.aspect)*180/Math.PI)):45;
    if(compact.matches && !campusPaused && !detailDrawer.classList.contains('hidden')){
      const w=innerWidth,h=innerHeight,box=detailDrawer.getBoundingClientRect();
      // 让镜头中心落在详情面板以外的可见区域，点击射线与标签共用投影。
      const top=document.querySelector('.map-hud').getBoundingClientRect().bottom;
      camera.setViewOffset(w,h,w<=680?0:(w-box.left)/2,w<=680?(h-box.top-top)/2:0,w,h);
    }else if(camera.view?.enabled)camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
  fitCampus();
  new ResizeObserver(fitCampus).observe(detailDrawer);
  const DEFAULT_TARGET = new THREE.Vector3(0, 0, 2);
  camera.position.copy(DEFAULT_CAM_POS);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  canvasWrap.appendChild(renderer.domElement);

  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.maxPolarAngle = Math.PI / 2 - 0.06;
  controls.minDistance = 22;
  controls.maxDistance = 210;
  controls.target.copy(DEFAULT_TARGET);
  controls.update();

  // 相机平滑飞行插值状态
  let flyAnim = null;
  function flyTo(targetPos, camPos, duration = 900) {
    flyAnim = {
      startTime: performance.now(),
      duration,
      fromPos: camera.position.clone(),
      toPos: camPos.clone(),
      fromTarget: controls.target.clone(),
      toTarget: targetPos.clone()
    };
  }
  controls.addEventListener('start', () => {
    flyAnim = null;
  });

  // 灯光系统
  const hemiLight = new THREE.HemisphereLight(0x8be9ff, 0x0b1224, 0.9);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xe0f2fe, 1.15);
  dirLight.position.set(60, 110, 50);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(2048, 2048);
  dirLight.shadow.camera.left = -95;
  dirLight.shadow.camera.right = 95;
  dirLight.shadow.camera.top = 95;
  dirLight.shadow.camera.bottom = -95;
  scene.add(dirLight);

  const rimLight = new THREE.DirectionalLight(0xa855f7, 0.45);
  rimLight.position.set(-70, 50, -60);
  scene.add(rimLight);

  // ==========================================================
  // 1. 地形基底（原东京都市圈 + 东京湾 + 全息网格）
  // ==========================================================
  const groundMat = new THREE.MeshStandardMaterial({
    color: 0x0b1325,
    roughness: 0.88,
    metalness: 0.15,
    transparent: true,
    opacity: 1
  });
  const groundMesh = new THREE.Mesh(new THREE.PlaneGeometry(175, 165), groundMat);
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.receiveShadow = true;
  scene.add(groundMesh);

  // 东京湾水域（南部与东南部海岸线）
  const bayMat = new THREE.MeshStandardMaterial({
    color: 0x062038,
    emissive: 0x041a30,
    emissiveIntensity: 0.6,
    roughness: 0.25,
    metalness: 0.6,
    transparent: true,
    opacity: 0.92
  });
  const bayMesh = new THREE.Mesh(new THREE.PlaneGeometry(240, 72), bayMat);
  bayMesh.rotation.x = -Math.PI / 2;
  bayMesh.position.set(8, 0.05, 86);
  scene.add(bayMesh);

  // 全息网格线
  const gridHelper = new THREE.GridHelper(180, 36, 0x00e5ff, 0x162642);
  gridHelper.position.y = 0.08;
  gridHelper.material.transparent = true;
  gridHelper.material.opacity = 0.32;
  scene.add(gridHelper);

  // 大学城边界光环（近似一都三县核心圈）
  const borderRing = new THREE.Mesh(
    new THREE.RingGeometry(64, 64.7, 64),
    new THREE.MeshBasicMaterial({ color: 0x00e5ff, side: THREE.DoubleSide, transparent: true, opacity: 0.28 })
  );
  borderRing.rotation.x = -Math.PI / 2;
  borderRing.position.y = 0.12;
  scene.add(borderRing);

  // 城市次级建筑群（营造大都市圈体量感）
  const bgCityGroup = new THREE.Group();
  const bgMat = new THREE.MeshStandardMaterial({
    color: 0x132038,
    roughness: 0.75,
    metalness: 0.25,
    transparent: true,
    opacity: 0.85
  });
  const bgBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  // 使用伪随机保证每次打开布局稳定
  let seed = 205009;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  }
  for (let i = 0; i < 150; i++) {
    const angle = rand() * Math.PI * 2;
    const radius = 12 + rand() * 48;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius * 0.88;
    // 避开核心地标中心
    let tooClose = false;
    for (const lm of DATA) {
      const dx = x - lm.pos[0];
      const dz = z - lm.pos[2];
      if (dx * dx + dz * dz < 145) { tooClose = true; break; }
    }
    if (tooClose || z > 36) continue;
    const w = 1.6 + rand() * 2.6;
    const d = 1.6 + rand() * 2.6;
    const h = 1.5 + rand() * 5.2;
    const m = new THREE.Mesh(bgBoxGeo, bgMat);
    m.scale.set(w, h, d);
    m.position.set(x, h / 2, z);
    m.castShadow = true;
    m.receiveShadow = true;
    bgCityGroup.add(m);
  }
  scene.add(bgCityGroup);

  // 地面主干道（三车道+紧急通道视觉线）
  const roadGroup = new THREE.Group();
  const roadMat = new THREE.MeshBasicMaterial({ color: 0x1e3a5f, transparent: true, opacity: 0.55 });
  const roadConfigs = [
    { pos: [0, 0.09, -4], size: [110, 2.2] },
    { pos: [0, 0.09, 20], size: [96, 1.8] },
    { pos: [0, 0.09, 0], size: [2.2, 92] },
    { pos: [-44, 0.09, 4], size: [1.8, 56] },
    { pos: [38, 0.09, 4], size: [1.8, 58] }
  ];
  roadConfigs.forEach(rc => {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(rc.size[0], rc.size[1]), roadMat);
    r.rotation.x = -Math.PI / 2;
    r.position.set(rc.pos[0], rc.pos[1], rc.pos[2]);
    roadGroup.add(r);
  });
  scene.add(roadGroup);

  // ==========================================================
  // 2. 建筑与特色地标建模工厂
  // ==========================================================
  const clickableMeshes = [];
  const landmarkGroups = {};
  const animHooks = [];
  let containmentUndergroundGroup = null;

  function makeMat(hex, emissiveIntensity = 0.22, opacity = 1) {
    return new THREE.MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity,
      roughness: 0.42,
      metalness: 0.35,
      transparent: opacity < 1,
      opacity
    });
  }

  function addWireEdges(mesh, colorHex, opacity = 0.55) {
    const edges = new THREE.EdgesGeometry(mesh.geometry);
    const line = new THREE.LineSegments(
      edges,
      new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity })
    );
    mesh.add(line);
  }

  function addBasePad(group, radius, colorHex) {
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius + 0.6, 0.35, 6),
      new THREE.MeshStandardMaterial({
        color: 0x0f1b33,
        emissive: colorHex,
        emissiveIntensity: 0.18,
        roughness: 0.6
      })
    );
    pad.position.y = 0.18;
    pad.receiveShadow = true;
    group.add(pad);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(radius + 0.5, radius + 0.9, 6),
      new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.2;
    group.add(ring);
  }

  function buildLandmark(lm) {
    const g = new THREE.Group();
    g.position.set(lm.pos[0], lm.pos[1], lm.pos[2]);
    const color = new THREE.Color(lm.color);
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x16243d, roughness: 0.5, metalness: 0.4 });
    const accentMat = makeMat(lm.color, 0.32);

    switch (lm.model) {
      case 'plaza': {
        addBasePad(g, 11.5, lm.color);
        // 牺牲者纪念碑
        const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 1.4, 10.5, 4), makeMat(0xe2e8f0, 0.25));
        obelisk.position.set(0, 5.4, 0);
        addWireEdges(obelisk, 0x00e5ff, 0.65);
        g.add(obelisk);
        // 巨型全息委托墙
        const holoWall = new THREE.Mesh(
          new THREE.BoxGeometry(11, 5.8, 0.35),
          new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.38 })
        );
        holoWall.position.set(-5.8, 3.8, -5.5);
        holoWall.rotation.y = Math.PI / 5;
        addWireEdges(holoWall, 0xa5f3fc, 0.95);
        g.add(holoWall);
        animHooks.push((t) => {
          holoWall.material.opacity = 0.3 + Math.sin(t * 2.4) * 0.1;
        });
        break;
      }
      case 'garden': {
        addBasePad(g, 7.5, lm.color);
        // 垂直透明光束电梯
        const beam = new THREE.Mesh(
          new THREE.CylinderGeometry(1.1, 1.5, 17, 16, 1, true),
          new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.24, side: THREE.DoubleSide })
        );
        beam.position.y = 8.6;
        g.add(beam);
        // 悬浮岛主体
        const island = new THREE.Group();
        island.position.y = 17.5;
        const rock = new THREE.Mesh(new THREE.ConeGeometry(7.2, 6.2, 7), new THREE.MeshStandardMaterial({ color: 0x1f2d46, roughness: 0.85 }));
        rock.rotation.x = Math.PI;
        rock.position.y = -3.1;
        island.add(rock);
        const grass = new THREE.Mesh(new THREE.CylinderGeometry(7.3, 6.8, 1.2, 7), makeMat(0x10b981, 0.28));
        island.add(grass);
        // 岛上奇珍树木与水潭
        const pond = new THREE.Mesh(new THREE.CircleGeometry(2.4, 16), makeMat(0x38bdf8, 0.5));
        pond.rotation.x = -Math.PI / 2;
        pond.position.set(1.2, 0.65, 0.6);
        island.add(pond);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const tree = new THREE.Mesh(new THREE.ConeGeometry(1.1, 3.4, 5), makeMat(0x34d399, 0.35));
          tree.position.set(Math.cos(a) * 4.1, 2.3, Math.sin(a) * 4.1);
          island.add(tree);
        }
        g.add(island);
        animHooks.push((t) => {
          island.position.y = 17.5 + Math.sin(t * 1.4) * 0.9;
          island.rotation.y = t * 0.12;
        });
        break;
      }
      case 'training': {
        addBasePad(g, 13.5, lm.color);
        // 内部微缩地块：雪地、深水、靶场、全息区
        const patches = [
          { pos: [-4.5, 0.45, -3], c: 0xe2e8f0 },
          { pos: [4.5, 0.45, -3], c: 0x0284c7 },
          { pos: [-4.5, 0.45, 3.5], c: 0x78716c },
          { pos: [4.5, 0.45, 3.5], c: 0xa855f7 }
        ];
        patches.forEach(p => {
          const m = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.35, 5.2), makeMat(p.c, 0.25));
          m.position.set(p.pos[0], p.pos[1], p.pos[2]);
          g.add(m);
        });
        // 六边形结界穹顶
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(13.2, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.14, wireframe: false, side: THREE.DoubleSide })
        );
        dome.position.y = 0.2;
        const domeWire = new THREE.Mesh(
          new THREE.SphereGeometry(13.25, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.48 })
        );
        domeWire.position.y = 0.2;
        g.add(dome, domeWire);
        animHooks.push((t) => {
          domeWire.material.opacity = 0.36 + Math.sin(t * 2) * 0.14;
        });
        break;
      }
      case 'dome': {
        addBasePad(g, 9.5, lm.color);
        const base = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.6, 3.2, 24), darkMat);
        base.position.y = 1.8;
        g.add(base);
        const roof = new THREE.Mesh(
          new THREE.SphereGeometry(8.1, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.36),
          makeMat(0xf1f5f9, 0.2)
        );
        roof.position.y = 2.8;
        roof.scale.y = 0.65;
        addWireEdges(roof, 0x00e5ff, 0.28);
        g.add(roof);
        break;
      }
      case 'research': {
        addBasePad(g, 11, lm.color);
        // 三栋机能风超高塔楼
        const towers = [
          { x: -4.2, z: -1.5, h: 19, w: 3.4 },
          { x: 0.2, z: 2.2, h: 22, w: 3.8 },
          { x: 4.5, z: -2.0, h: 16.5, w: 3.2 }
        ];
        towers.forEach(tw => {
          const b = new THREE.Mesh(new THREE.BoxGeometry(tw.w, tw.h, tw.w), darkMat);
          b.position.set(tw.x, tw.h / 2 + 0.3, tw.z);
          addWireEdges(b, lm.color, 0.72);
          g.add(b);
          const cap = new THREE.Mesh(new THREE.BoxGeometry(tw.w * 0.6, 1.2, tw.w * 0.6), accentMat);
          cap.position.set(tw.x, tw.h + 0.9, tw.z);
          g.add(cap);
        });
        break;
      }
      case 'containment': {
        addBasePad(g, 7.2, lm.color);
        // 地上三层小楼
        const topBuilding = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.6, 5.6), darkMat);
        topBuilding.position.y = 2.1;
        addWireEdges(topBuilding, lm.color, 0.85);
        g.add(topBuilding);
        // 地下 20 余层收容井（透视模式下显现）
        const ug = new THREE.Group();
        const shaft = new THREE.Mesh(
          new THREE.CylinderGeometry(4.4, 4.4, 28, 8),
          new THREE.MeshStandardMaterial({ color: 0x3b0764, emissive: 0xd946ef, emissiveIntensity: 0.45, transparent: true, opacity: 0.72 })
        );
        shaft.position.y = -14.2;
        addWireEdges(shaft, 0xf0abfc, 0.9);
        ug.add(shaft);
        // 地下多层收容环
        for (let lv = 1; lv <= 6; lv++) {
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(5.1, 0.22, 6, 8),
            new THREE.MeshBasicMaterial({ color: 0xe879f9 })
          );
          ring.rotation.x = Math.PI / 2;
          ring.position.y = -lv * 4.2;
          ug.add(ring);
        }
        ug.visible = false;
        g.add(ug);
        containmentUndergroundGroup = ug;
        break;
      }
      case 'library': {
        addBasePad(g, 7.6, lm.color);
        // 20 层玻璃塔楼
        const lib = new THREE.Mesh(
          new THREE.CylinderGeometry(4.6, 5.2, 18.5, 8),
          makeMat(0x6366f1, 0.28, 0.88)
        );
        lib.position.y = 9.5;
        addWireEdges(lib, 0xc7d2fe, 0.75);
        g.add(lib);
        break;
      }
      case 'hospital': {
        addBasePad(g, 8.8, lm.color);
        const main = new THREE.Mesh(new THREE.BoxGeometry(10, 7.2, 6.2), darkMat);
        main.position.y = 3.9;
        addWireEdges(main, lm.color, 0.65);
        g.add(main);
        // 发光医疗十字标志
        const crossV = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.6, 0.6), makeMat(0x10b981, 0.85));
        crossV.position.set(0, 9.6, 0);
        const crossH = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.1, 0.6), makeMat(0x10b981, 0.85));
        crossH.position.set(0, 9.6, 0);
        g.add(crossV, crossH);
        break;
      }
      case 'recon': {
        addBasePad(g, 8, lm.color);
        const b = new THREE.Mesh(new THREE.BoxGeometry(7.8, 7.6, 6.8), darkMat);
        b.position.y = 4.1;
        addWireEdges(b, lm.color, 0.7);
        g.add(b);
        // 卫星通讯接收塔与旋转雷达
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.5, 6.5, 8), accentMat);
        mast.position.y = 11;
        g.add(mast);
        const dish = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.16, 8, 24), makeMat(0x00e5ff, 0.8));
        dish.position.y = 13.5;
        dish.rotation.x = Math.PI / 3;
        g.add(dish);
        animHooks.push((t) => {
          dish.rotation.z = t * 1.1;
        });
        break;
      }
      case 'airport': {
        // 巨型跑道平台
        const apron = new THREE.Mesh(new THREE.BoxGeometry(38, 0.5, 16), darkMat);
        apron.position.y = 0.25;
        addWireEdges(apron, 0x38bdf8, 0.45);
        g.add(apron);
        // 两条发光跑道
        [-3.6, 3.6].forEach(zOff => {
          const rw = new THREE.Mesh(new THREE.PlaneGeometry(34, 2.2), makeMat(0x0ea5e9, 0.45));
          rw.rotation.x = -Math.PI / 2;
          rw.position.set(0, 0.55, zOff);
          g.add(rw);
        });
        // 塔台与机库
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.7, 9.5, 8), accentMat);
        tower.position.set(-12, 4.9, -5.5);
        g.add(tower);
        const hangar = new THREE.Mesh(new THREE.BoxGeometry(9, 4, 5), darkMat);
        hangar.position.set(8, 2.2, -5.2);
        addWireEdges(hangar, 0x38bdf8, 0.6);
        g.add(hangar);
        // 巡航起降飞机光点
        const jet = new THREE.Mesh(new THREE.ConeGeometry(0.7, 2.4, 4), makeMat(0xfbbf24, 0.9));
        jet.rotation.z = -Math.PI / 2;
        g.add(jet);
        animHooks.push((t) => {
          const p = (t * 0.28) % 1;
          jet.position.set(-16 + p * 34, 1.2 + Math.pow(Math.max(0, p - 0.35), 1.8) * 18, 3.6);
        });
        break;
      }
      case 'dorm': {
        addBasePad(g, 9, lm.color);
        // 两栋 19 层单间双子塔 + 周边小队独栋
        [-3.2, 3.2].forEach(xOff => {
          const t19 = new THREE.Mesh(new THREE.BoxGeometry(3.4, 16, 3.4), darkMat);
          t19.position.set(xOff, 8.2, -1);
          addWireEdges(t19, lm.color, 0.7);
          g.add(t19);
        });
        [-4.5, 0, 4.5].forEach(xOff => {
          const low = new THREE.Mesh(new THREE.BoxGeometry(2.6, 4.2, 2.8), makeMat(0x3b82f6, 0.25));
          low.position.set(xOff, 2.3, 4.2);
          g.add(low);
        });
        break;
      }
      case 'farm': {
        // 城外农牧带地块与生态温室棚
        const field = new THREE.Mesh(new THREE.BoxGeometry(22, 0.45, 16), makeMat(0x365314, 0.22));
        field.position.y = 0.22;
        addWireEdges(field, 0x84cc16, 0.55);
        g.add(field);
        for (let i = -1; i <= 1; i++) {
          const dome = new THREE.Mesh(
            new THREE.CylinderGeometry(2.1, 2.1, 8, 8, 1, false, 0, Math.PI),
            makeMat(0x84cc16, 0.32, 0.75)
          );
          dome.rotation.z = Math.PI / 2;
          dome.rotation.y = Math.PI / 2;
          dome.position.set(i * 6, 0.5, 0);
          g.add(dome);
        }
        break;
      }
      default: {
        // 通用学院/功能建筑集群（攻坚、辅助、工程、物流、商业街）
        addBasePad(g, 8.6, lm.color);
        const b1 = new THREE.Mesh(new THREE.BoxGeometry(6.4, 8.5, 5.4), darkMat);
        b1.position.set(-1.8, 4.5, -1.2);
        addWireEdges(b1, lm.color, 0.75);
        const b2 = new THREE.Mesh(new THREE.BoxGeometry(4.8, 5.8, 4.8), accentMat);
        b2.position.set(3.2, 3.2, 2.2);
        addWireEdges(b2, 0xffffff, 0.35);
        g.add(b1, b2);
        break;
      }
    }

    // 为该地标所有子 Mesh 绑定 ID 供射线点击识别
    g.traverse((obj) => {
      if (obj.isMesh) {
        obj.userData.landmarkId = lm.id;
        obj.castShadow = true;
        clickableMeshes.push(obj);
      }
    });

    scene.add(g);
    landmarkGroups[lm.id] = g;
  }

  DATA.forEach(buildLandmark);

  // ==========================================================
  // 3. 离地 5m 电能飞梭高架光轨与动态飞梭
  // ==========================================================
  const shuttleGroup = new THREE.Group();
  const loopPts = [
    new THREE.Vector3(-44, 5.2, -8),
    new THREE.Vector3(-36, 5.2, -32),
    new THREE.Vector3(-4, 5.2, -38),
    new THREE.Vector3(36, 5.2, -24),
    new THREE.Vector3(46, 5.2, 8),
    new THREE.Vector3(32, 5.2, 30),
    new THREE.Vector3(0, 5.2, 38),
    new THREE.Vector3(-36, 5.2, 26)
  ];
  const shuttleCurve = new THREE.CatmullRomCurve3(loopPts, true);
  const railGeo = new THREE.TubeGeometry(shuttleCurve, 120, 0.22, 6, true);
  const railMesh = new THREE.Mesh(
    railGeo,
    new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.45 })
  );
  shuttleGroup.add(railMesh);

  // 6 辆高速巡航的电能飞梭
  const shuttles = [];
  const shuttleGeo = new THREE.BoxGeometry(2.4, 0.75, 1.0);
  const shuttleMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
  for (let i = 0; i < 6; i++) {
    const s = new THREE.Mesh(shuttleGeo, shuttleMat);
    shuttleGroup.add(s);
    shuttles.push({ mesh: s, offset: i / 6 });
  }
  scene.add(shuttleGroup);

  // ==========================================================
  // 4. 2D 悬浮地标标签 & 左侧列表 & 右侧战术详情抽屉
  // ==========================================================
  const pinEls = {};
  DATA.forEach(lm => {
    const pin = document.createElement('div');
    pin.className = 'map-pin';
    pin.style.setProperty('--pin-color', lm.color);
    pin.innerHTML = `<div class="map-pin-badge"><span class="map-pin-dot"></span><span>${lm.name}</span></div><div class="map-pin-stem"></div>`;
    pin.addEventListener('click', (e) => {
      e.stopPropagation();
      selectLandmark(lm.id);
    });
    labelsLayer.appendChild(pin);
    pinEls[lm.id] = pin;
  });

  function renderSidebarList() {
    if (campusPaused) return;
    const list = activeCat === 'all' ? DATA : DATA.filter(d => d.cat === activeCat);
    landmarkListEl.innerHTML = list.map(lm => `
      <button type="button" class="lm-item ${lm.id === activeId ? 'active' : ''}" data-id="${lm.id}" style="--item-color:${lm.color}">
        <div>
          <div class="lm-item-name">${lm.name}</div>
          <div class="lm-item-sub">${lm.catLabel} · ${lm.dir}</div>
        </div>
      </button>
    `).join('');

    landmarkListEl.querySelectorAll('.lm-item').forEach(btn => {
      btn.addEventListener('click', () => selectLandmark(btn.dataset.id));
    });

    // 高亮匹配分类的悬浮标签
    DATA.forEach(lm => {
      const match = activeCat === 'all' || lm.cat === activeCat;
      pinEls[lm.id].classList.toggle('dimmed', !match);
    });
  }

  function openDetailDrawer(lm) {
    document.getElementById('drawerCat').textContent = lm.catLabel;
    document.getElementById('drawerDir').textContent = lm.dir;
    document.getElementById('drawerTitle').textContent = lm.name;
    document.getElementById('drawerEn').textContent = lm.en;

    let html = `<div class="drawer-section"><div class="drawer-label">区域概况</div><p class="drawer-text">${lm.summary}</p></div>`;

    if (lm.majors && lm.majors.length) {
      html += `<div class="drawer-section"><div class="drawer-label">下设专业</div><div class="drawer-chips">${lm.majors.map(m => `<span class="drawer-chip">${m}</span>`).join('')}</div></div>`;
    }
    if (lm.details && lm.details.length) {
      html += `<div class="drawer-section"><div class="drawer-label">设施与设定详情</div>${lm.details.map(d => `<p class="drawer-text" style="margin-bottom:6px;">${d}</p>`).join('')}</div>`;
    }
    if (lm.tags && lm.tags.length) {
      html += `<div class="drawer-section"><div class="drawer-label">关键特征</div><div class="drawer-chips">${lm.tags.map(t => `<span class="drawer-chip">${t}</span>`).join('')}</div></div>`;
    }
    if (lm.note) {
      html += `<div class="drawer-section"><div class="drawer-note">${lm.note}</div></div>`;
    }
    if (lm.id === 'training-ground') {
      html += '<a class="drawer-action-btn training-entry" href="https://119.28.20.171/" rel="noreferrer">前往模拟训练</a>';
    }
    if (lm.hasXray) {
      html += `<button type="button" class="drawer-action-btn" id="drawerXrayBtn">${xrayMode ? '关闭地下 20 层透视模式' : '开启地下 20 层收容井透视'}</button>`;
    }
    if (lm.academyKey) {
      html += `
        <details class="drawer-section" id="drawerAcademyRosterSection" open>
          <summary class="drawer-roster-header">
            <span class="drawer-label" style="margin-bottom:0;">学院成员档案</span>
            <span class="drawer-roster-count" id="drawerRosterCount">加载中...</span>
            <span class="roster-toggle" aria-hidden="true"></span>
          </summary>
          <div id="drawerRosterGrid"></div>
        </details>
      `;
    }

    document.getElementById('drawerBody').innerHTML = html;
    window.offerChoice?.(lm);
    detailDrawer.classList.remove('hidden');

    const drawerXrayBtn = document.getElementById('drawerXrayBtn');
    if (drawerXrayBtn) {
      drawerXrayBtn.addEventListener('click', () => {
        setXrayMode(!xrayMode);
        drawerXrayBtn.textContent = xrayMode ? '关闭地下 20 层透视模式' : '开启地下 20 层收容井透视';
      });
    }

    if (lm.academyKey) {
      renderAcademyMembersInDrawer(lm.academyKey);
    }
  }

  async function renderAcademyMembersInDrawer(academyKey) {
    const grid = document.getElementById('drawerRosterGrid');
    const countEl = document.getElementById('drawerRosterCount');
    if (!grid || !countEl) return;
    const allChars = await fetchCloudCharacters();
    // 防止异步返回时用户已经切换了地标
    if (document.getElementById('drawerRosterGrid') !== grid) return;

    const groups = { 教职工: [], 主修: [], 辅修: [] };
    const years = ['一年级', '二年级', '三年级', '四年级'];
    let total = 0;
    for (const ch of allChars) {
      const major = ch.major_academy === academyKey;
      if (!major && ch.minor_academy !== academyKey) continue;
      const staff = ch.squad_id === FACULTY_SQUAD_ID || ['院长', '教师'].includes(ch.grade);
      groups[staff ? '教职工' : major ? '主修' : '辅修'].push(ch);
      total++;
    }
    countEl.textContent = `共 ${total} 人`;
    const role = ch => ch.grade === '院长' ? 0 : ch.grade === '教师' ? 1 : 2;
    for (const [label, members] of Object.entries(groups)) {
      members.sort((a, b) => role(a) - role(b)
        || (RANK_WEIGHT[b.rank] || 0) - (RANK_WEIGHT[a.rank] || 0)
        || years.indexOf(b.grade) - years.indexOf(a.grade)
        || (a.sort_order || 0) - (b.sort_order || 0));
      const heading = document.createElement('h3');
      heading.className = 'roster-group-title';
      heading.textContent = `${label} · ${members.length} 人`;
      const cards = document.createElement('div');
      cards.className = 'drawer-roster-grid';
      grid.append(heading, cards);
      if (!members.length) cards.innerHTML = '<div class="drawer-roster-empty">暂无成员</div>';
      for (const ch of members) {
        const card = document.createElement('a');
        card.className = 'roster-mini-card';
        card.href = `archive.html?char=${encodeURIComponent(ch.id)}`;
        card.title = `查看 ${ch.codename} 的完整档案`;
        card.innerHTML = `
          <div class="roster-avatar-wrap">
            <img class="roster-avatar-img" alt="" loading="lazy" />
            <span class="roster-avatar-rank"></span>
            <span class="roster-avatar-role"></span>
          </div>
          <span class="roster-mini-name"></span>`;
        card.querySelector('.roster-mini-name').textContent = ch.codename;
        card.querySelector('.roster-avatar-rank').textContent = ch.rank || '';
        card.querySelector('.roster-avatar-role').textContent = ch.grade || label;
        const img = card.querySelector('img');
        const fallback = makeMiniSilhouette(ch.gender);
        img.src = fallback;
        cards.append(card);
        if (!ch.image_url) continue;
        const crop = ScarAvatar.stored(ch.avatar_crop, ch.image_url);
        ScarAvatar.thumbnail(ch.image_url, crop).then(cropped => {
          if (!img.isConnected) return;
          img.onerror = () => { img.onerror = null; img.src = fallback; };
          img.src = cropped || ch.image_url;
        });
      }
    }
  }

  function selectLandmark(id) {
    const lm = DATA.find(d => d.id === id);
    if (!lm || (window.enrollPick && lm.cat !== 'academy')) return;
    activeId = id;
    isFocused = true;
    Object.keys(pinEls).forEach(k => pinEls[k].classList.toggle('active', k === id));
    renderSidebarList();
    if(compact.matches) document.getElementById('toggleSidebarBtn').click();
    detailDrawer.scrollTop=0;
    openDetailDrawer(lm);

    const target = new THREE.Vector3(lm.pos[0], lm.pos[1] + 2, lm.pos[2]);
    const camPos = new THREE.Vector3(
      lm.pos[0] + lm.camOffset[0],
      lm.pos[1] + lm.camOffset[1],
      lm.pos[2] + lm.camOffset[2]
    );
    flyTo(target, camPos, 850);
  }

  // ==========================================================
  // 5. 射线点击交互 & 控制栏按钮
  // ==========================================================
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downPos = null;

  function clearSelectionAndReset() {
    detailDrawer.classList.add('hidden');
    activeId = null;
    isFocused = false;
    Object.keys(pinEls).forEach(k => pinEls[k].classList.remove('active'));
    renderSidebarList();
    flyTo(DEFAULT_TARGET, DEFAULT_CAM_POS, 850);
  }

  renderer.domElement.addEventListener('pointerdown', (e) => {
    downPos = e.isPrimary ? { x: e.clientX, y: e.clientY, id:e.pointerId } : null;
  });
  renderer.domElement.addEventListener('pointercancel',()=>{downPos=null});
  renderer.domElement.addEventListener('pointerup', (e) => {
    if(!downPos || downPos.id!==e.pointerId)return;
    const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
    downPos=null;
    if (dist > 6) return; // 拖动旋转时不触发点击
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(clickableMeshes, false);
    if (hits.length > 0 && hits[0].object.userData.landmarkId) {
      selectLandmark(hits[0].object.userData.landmarkId);
    } else if (activeId !== null || isFocused) {
      clearSelectionAndReset();
    }
  });

  // 分类筛选（仅在学院视图下生效，世界视图由 world-map.js 接管）
  document.getElementById('filterTabs').addEventListener('click', (e) => {
    if (window.SCAR_ACTIVE_VIEW !== 'campus') return;
    const btn = e.target.closest('.filter-tab');
    if (!btn) return;
    activeCat = btn.dataset.cat;
    document.querySelectorAll('.filter-tab').forEach(b => b.classList.toggle('active', b === btn));
    renderSidebarList();
  });

  // 侧边栏与抽屉收起
  function isMobileClient() {
    const ua = navigator.userAgent || '';
    if (/Android.*Mobile|iPhone|iPod|Windows Phone|Mobile/i.test(ua) && !/iPad/i.test(ua)) {
      return true;
    }
    return window.matchMedia('(pointer: coarse)').matches &&
      window.matchMedia('(max-width: 960px), (max-height: 540px)').matches;
  }

  document.getElementById('closeDrawerBtn').addEventListener('click', () => {
    if (window.SCAR_ACTIVE_VIEW !== 'campus') return;
    if (isMobileClient()) {
      clearSelectionAndReset();
      return;
    }
    detailDrawer.classList.add('hidden');
    activeId = null;
    Object.keys(pinEls).forEach(k => pinEls[k].classList.remove('active'));
    renderSidebarList();
  });

  // 地下透视开关（仅切换地表透明与地下收容井显隐，不拉动当前镜头）
  const xrayBtn = document.getElementById('xrayBtn');
  function setXrayMode(enabled) {
    xrayMode = enabled;
    groundMat.opacity = enabled ? 0.24 : 1;
    groundMat.depthWrite = !enabled;
    bayMat.opacity = enabled ? 0.28 : 0.92;
    bayMat.depthWrite = !enabled;
    bgMat.opacity = enabled ? 0.22 : 0.85;
    if (containmentUndergroundGroup) containmentUndergroundGroup.visible = enabled;
    xrayBtn.textContent = enabled ? '地下透视: 开' : '地下透视: 关';
    xrayBtn.classList.toggle('xray-on', enabled);
    const drawerXrayBtn = document.getElementById('drawerXrayBtn');
    if (drawerXrayBtn) {
      drawerXrayBtn.textContent = enabled ? '关闭地下 20 层透视模式' : '开启地下 20 层收容井透视';
    }
  }
  xrayBtn.addEventListener('click', () => setXrayMode(!xrayMode));

  // 其他底部控制
  document.getElementById('resetCamBtn').addEventListener('click', () => {
    isFocused = false;
    flyTo(DEFAULT_TARGET, DEFAULT_CAM_POS, 900);
  });
  const autoRotateBtn = document.getElementById('autoRotateBtn');
  autoRotateBtn.addEventListener('click', () => {
    autoRotate = !autoRotate;
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 0.8;
    autoRotateBtn.textContent = autoRotate ? '自动旋转: 开' : '自动旋转: 关';
    autoRotateBtn.classList.toggle('active', autoRotate);
  });
  const labelsToggleBtn = document.getElementById('labelsToggleBtn');
  labelsToggleBtn.addEventListener('click', () => {
    showLabels = !showLabels;
    labelsLayer.style.display = showLabels ? 'block' : 'none';
    labelsToggleBtn.textContent = showLabels ? '地标标签: 开' : '地标标签: 关';
    labelsToggleBtn.classList.toggle('active', showLabels);
  });
  const shuttleToggleBtn = document.getElementById('shuttleToggleBtn');
  shuttleToggleBtn.addEventListener('click', () => {
    showShuttle = !showShuttle;
    shuttleGroup.visible = showShuttle;
    shuttleToggleBtn.textContent = showShuttle ? '电能飞梭: 开' : '电能飞梭: 关';
    shuttleToggleBtn.classList.toggle('active', showShuttle);
  });
  document.getElementById('compassWidget').addEventListener('click', () => {
    flyTo(controls.target.clone(), new THREE.Vector3(controls.target.x, 76, controls.target.z + 96), 750);
  });

  // 窗口自适应
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    fitCampus();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // ==========================================================
  // 6. 渲染主循环
  // ==========================================================
  const projVec = new THREE.Vector3();
  const clock = new THREE.Clock();

  function updatePins() {
    if (!showLabels) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const placed=[];
    const items=compact.matches && activeId ? [...DATA.filter(l=>l.id===activeId),...DATA.filter(l=>l.id!==activeId)] : DATA;
    for (const lm of items) {
      const pin = pinEls[lm.id];
      projVec.set(lm.pos[0], lm.labelY, lm.pos[2]);
      projVec.project(camera);
      if (projVec.z > 1 || (compact.matches && activeCat!=='all' && lm.cat!==activeCat && lm.id!==activeId)) {
        pin.style.display = 'none';
        continue;
      }
      const x = (projVec.x * 0.5 + 0.5) * w;
      const y = (-projVec.y * 0.5 + 0.5) * h;
      if(compact.matches){
        const half=lm.name.length*5.5+16;
        const crowded=placed.some(r=>Math.abs(x-r.x)<half+r.half && Math.abs(y-r.y)<40);
        pin.classList.toggle('dot-only',crowded);
        if(!crowded && x>0 && x<w && y>0 && y<h)placed.push({x,y,half});
      }else pin.classList.remove('dot-only');
      pin.style.display = 'flex';
      pin.style.left = `${x}px`;
      pin.style.top = `${y}px`;
    }
  }

  function animate() {
    requestAnimationFrame(animate);
    if (campusPaused) return;
    const t = clock.getElapsedTime();

    // 相机平滑飞行
    if (flyAnim) {
      const p = Math.min(1, (performance.now() - flyAnim.startTime) / flyAnim.duration);
      const ease = 1 - Math.pow(1 - p, 3);
      camera.position.lerpVectors(flyAnim.fromPos, flyAnim.toPos, ease);
      controls.target.lerpVectors(flyAnim.fromTarget, flyAnim.toTarget, ease);
      if (p >= 1) flyAnim = null;
    }

    // 电能飞梭沿高架轨道巡航
    if (showShuttle) {
      shuttles.forEach(s => {
        const u = (s.offset + t * 0.032) % 1;
        const pos = shuttleCurve.getPointAt(u);
        const next = shuttleCurve.getPointAt((u + 0.01) % 1);
        s.mesh.position.copy(pos);
        s.mesh.lookAt(next);
      });
    }

    // 地标动画（悬浮空中花园、训练场结界、雷达、起降飞机等）
    for (const fn of animHooks) fn(t);

    controls.update();
    renderer.render(scene, camera);
    updatePins();

    // 同步指北针角度
    const azim = Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z);
    compassRing.style.transform = `rotate(${(azim * 180) / Math.PI}deg)`;
  }

  // 暴露给 world-map.js 的协调接口
  window.SCAR_CAMPUS_API = {
    setPaused(flag) {
      campusPaused = Boolean(flag);
      canvasWrap.classList.toggle('hidden', campusPaused);
      labelsLayer.classList.toggle('hidden', campusPaused);
      if (!campusPaused) {
        camera.aspect = window.innerWidth / window.innerHeight;
        fitCampus();
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderSidebarList();
      }
    },
    resetCamera() {
      isFocused = false;
      flyTo(DEFAULT_TARGET, DEFAULT_CAM_POS, 900);
    },
    renderSidebarList,
    isMobileClient,
    getActiveCat: () => activeCat
  };

  renderSidebarList();
  animate();

  // 淡出加载遮罩
  setTimeout(() => {
    loadingMask.classList.add('fade-out');
    setTimeout(() => loadingMask.remove(), 450);
  }, 350);
})();
