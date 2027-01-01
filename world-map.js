// 太平洋居中，地理坐标与屏幕像素分开处理，缩放时不放大标记。
(() => {
  const byId = id => document.getElementById(id);
  const svg = byId('world2dCanvas');
  const layer = byId('world2dLabels');
  const detailDrawer = byId('detailDrawer');
  const sidebar = byId('mapSidebar');
  const tabs = byId('filterTabs');
  const campusTabs = tabs.innerHTML;
  const campusHint = byId('ctrlHint').textContent;
  const NODES = window.SCAR_WORLD_NODES;
  const docs = {
    'na-federation':'DZFVHT2JBRXVQSVpM', 'ea-union':'DZEdHVHhQWHVRdnRK',
    'na-bloc':'DZFVQRmNVb1pUQWZG', transatlantic:'DZGxzR0VObHFoV3Bz',
    'british-empire':'DZHZubkx6cEFMSEdW', 'world-scar-hq':'DZHpHR1Jiak9aaXpI',
    'org-savior':'DZGtXR0hqc3VuZkd5', 'org-bliss':'DZGN2Y0V4a2NVZVVM',
    'org-kogodos':'DSm5TeGpLWmtVSGVI', 'org-edge':'DZHptUGZQWnRiVFJz',
    'org-erishand':'DZFFvaWZMenBGWEN5', 'event-3days-war':'DZHJ6Y2VEd29XZWJr',
    'scar-blackfog':'DZENYY3VIb1pWRWFP', 'scar-siberia':'DZENYY3VIb1pWRWFP'
  };
  const nations = window.SCAR_WORLD_GEO.factions.map(f => ({...f, cat:'nation', catLabel:'国家档案',
    dir:'全球五大国', lon:f.labelPos[0], lat:f.labelPos[1], doc:docs[f.id]}));
  const types = {
    nation:['国家','','#c9e8ff'], hq:['学院本部','★','#60ffff'], faction:['官方机构','⬡','#89caff'],
    hostile:['敌对组织','▲','#ff697b'], scar:['世界伤痕','ϟ','#e3a0ff'], event:['历史事件','⚑','#ffc764']
  };
  for (const n of NODES) {
    if (n.cat === 'org') n.cat = n.id === 'org-edge' ? 'faction' : 'hostile';
    n.catLabel = types[n.cat][0];
    n.doc = docs[n.factionId || n.id];
  }
  const records = [...nations,...NODES];
  const filters = {all:'全部', nation:'国家', faction:'机构', hostile:'敌对', scar:'伤痕', event:'历史'};
  let filter = 'all', selected = null, labels = true, campusCollapsed = false;
  const matches = n => filter === 'all' || filter === n.cat || (filter === 'faction' && n.cat === 'hq');
  const isWorld = () => window.SCAR_ACTIVE_VIEW === 'world2d';
  const center = 150;
  const project = lon => (lon - center + 540) % 360 - 180;
  const camera = {x:0,y:0,zoom:1};
  let scale, width, height, map, frame;
  const regions = new Map();
  const {partitions,exposure}=window.SCAR_WORLD_GEO;
  const pins = new Map();
  const europe = document.createElement('button');
  europe.className = 'intel intel-cluster';
  let clusterExpanded = false;
  function expandCluster() {
    clusterExpanded = true;
    camera.x = project(4); camera.y = 10-50; camera.zoom = 7;
    close(); draw();
  }
  europe.onclick = expandCluster;
  layer.append(europe);
  const clamp = (v,min,max) => Math.max(min, Math.min(max,v));

  const chinese = new Intl.DisplayNames('zh-CN',{type:'region'});
  function regionName(g) {
    const iso = window.SCAR_ISO[g.id];
    return iso ? chinese.of(iso) : ({'N. Cyprus':'塞浦路斯北部', Somaliland:'索马里兰', Kosovo:'科索沃'})[g.properties.name] || g.properties.name;
  }
  function buildMap() {
    const {arcs,transform,objects} = window.SCAR_LAND;
    const points = arcs.map(arc => {
      let x = 0, y = 0;
      return arc.map(([dx,dy]) => {
        x += dx; y += dy;
        return [(x*transform.scale[0]+transform.translate[0]-center).toFixed(3),
          (10-y*transform.scale[1]-transform.translate[1]).toFixed(3)];
      });
    });
    // TopoJSON 负索引表示共用边界按相反方向读取。整幅复制并裁切，避免跨界陆块连穿地图。
    function ring(refs, polar) {
      let previous;
      const coordinates = refs.flatMap(ref => ref < 0 ? points[~ref].slice().reverse() : points[ref]);
      // 俄罗斯、斐济等地跨过 180°，相邻顶点必须落在同一圈经度内。
      return 'M' + coordinates.map(([raw,y]) => {
        let x = Number(raw);
        if (!polar && previous !== undefined) x += 360 * Math.round((previous-x)/360);
        previous = x;
        return `${x.toFixed(3)} ${y}`;
      }).join('L') + 'Z';
    }
    const cuts=[];
    const trace=points=>'M'+points.map(([lon,lat])=>`${lon-center} ${10-lat}`).join('L');
    const countries = objects.countries.geometries.map((g,i) => {
      const nation = nations.find(n => n.territories.includes(g.id));
      const key = nation?.id || `region-${i}`;
      const polygons = g.type === 'Polygon' ? [g.arcs] : g.arcs;
      const d = polygons.map(poly => poly.map(refs => ring(refs,g.id === '010')).join('')).join('');
      const name = nation?.name || regionName(g);
      const latitudes = polygons.flat(2).flatMap(ref=>points[ref<0?~ref:ref].map(p=>10-p[1]));
      const latitude = v => `${Math.abs(v).toFixed(1)}°${v>=0?'N':'S'}`;
      if (!nation) regions.set(key,{id:key,name,catLabel:'地理区域',dir:'归属未标注',en:g.properties.name.toUpperCase(),tags:['纬度范围 '+latitude(Math.min(...latitudes))+' — '+latitude(Math.max(...latitudes))],
        summary:'现有地图尚未标注该区域的势力归属。名称沿用现实地理底图，不代表故事中的独立国家或政治立场。'});
      const part=partitions.find(p=>p.iso===g.id);
      if(part){
        const owner=nations.find(n=>n.id===part.owner);
        const mask=trace([...part.frontier,...part.close])+'Z';
        const coast=`coast-${g.id}`;
        cuts.push(`<clipPath id="${coast}"><path d="${d}" clip-rule="evenodd"/></clipPath>`);
        regions.set(key,{id:key,name:part.remainder,catLabel:'历史分区',dir:'归属未标注',en:g.properties.name.toUpperCase(),summary:part.note,tags:['旧界示意']});
        // 互补裁切使点击、悬停和选中高亮都只作用于对应的半区。
        return `<g clip-path="url(#${coast})" data-split="${g.id}">
          <path data-region="${key}" data-iso="${g.id}" style="--land:#395876" d="M-360 -90H360V110H-360Z${mask}" fill-rule="evenodd"><title>${part.remainder} · 归属未标注</title></path>
          <path data-region="${owner.id}" data-iso="${g.id}" style="--land:${owner.color}" d="${mask}"><title>${part.name} · ${owner.name}（示意）</title></path>
          <path d="${trace(part.frontier)}" fill="none" stroke="#ffdf9b" stroke-dasharray="4 3" vector-effect="non-scaling-stroke" pointer-events="none"/></g>`;
      }
      return `<path data-region="${key}" data-iso="${g.id||''}" style="--land:${nation?.color||'#395876'}" d="${d}" fill-rule="evenodd"><title>${name}</title></path>`;
    }).join('');
    svg.innerHTML = `<defs><pattern id="grid" patternUnits="userSpaceOnUse" x="0" y="10" width="15" height="15"><path d="M0 15V0H15" fill="none" stroke="#32617b" stroke-opacity=".44" stroke-width=".18"/></pattern>
      ${cuts.join('')}<clipPath id="limits"><rect x="-180" y="-80" width="360" height="180"/></clipPath></defs>
      <g id="atlas"><rect x="-180" y="-80" width="360" height="180" fill="url(#grid)"/>
      <g fill="#688fa9" opacity=".55" font-size="3.7" letter-spacing="1.1" text-anchor="middle" pointer-events="none">
        <text x="39" y="8">太 平 洋</text><text x="-72" y="36">印 度 洋</text><text x="-174" y="25" transform="rotate(-60 -174 25)">大 西 洋</text>
      </g>
      <path d="M-180 10H180" stroke="#5792aa" stroke-opacity=".35" stroke-width=".2"/>
      <g clip-path="url(#limits)"><g>${countries}</g><g transform="translate(360 0)">${countries}</g></g></g>
      <g id="leaders" pointer-events="none"></g>`;
    map = byId('atlas');
    for(const zone of exposure){
      const n=NODES.find(item=>item.id===zone.node);
      const ry=zone.radiusKm/111.2,rx=ry/Math.cos(n.lat*Math.PI/180);
      map.insertAdjacentHTML('beforeend',`<ellipse data-exposure="${n.id}" cx="${project(n.lon)}" cy="${10-n.lat}" rx="${rx}" ry="${ry}" fill="#c084fc" fill-opacity=".32" stroke="#ebc6ff" stroke-dasharray="3 2" vector-effect="non-scaling-stroke" pointer-events="none"/>`);
    }
    for (const n of records) {
      const el = document.createElement('button');
      el.className = `intel intel-${n.cat}`;
      el.dataset.record = n.id;
      el.title = `${n.catLabel} · ${n.name}`;
      el.setAttribute('aria-label',el.title);
      if (n.cat !== 'nation') {
        el.removeAttribute('title');
        el.onpointerenter = el.onfocus = () => {
          const tip = byId('intelTip');
          tip.textContent = n.name;
          tip.hidden = false;
          tip.style.left = `${clamp(el.offsetLeft-tip.offsetWidth/2,4,width-tip.offsetWidth-4)}px`;
          tip.style.top = `${el.offsetTop < 46 ? el.offsetTop+20 : el.offsetTop-46}px`;
        };
        el.onpointerleave = el.onblur = () => { byId('intelTip').hidden = true; };
      }
      el.style.setProperty('--tone', n.cat === 'nation' ? n.color : types[n.cat][2]);
      el.textContent = n.cat === 'nation' ? n.name : types[n.cat][1];
      el.onclick = () => select(n);
      layer.append(el);
      pins.set(n,el);
    }
    byId('worldLegendBar').innerHTML = nations.map(n => `<button class="world-legend-item" data-record="${n.id}" style="--tone:${n.color}">${n.name}</button>`).join('');
  }

  function draw() {
    if (!isWorld()) return;
    byId('intelTip').hidden = true;
    width = svg.clientWidth; height = svg.clientHeight;
    scale = Math.min(width/368,height/170)*camera.zoom;
    const cx = width/2, cy = height/2;
    camera.x = clamp(camera.x,-180,180); camera.y = clamp(camera.y,-80,90);
    map.setAttribute('transform',`translate(${cx-camera.x*scale} ${cy-camera.y*scale}) scale(${scale})`);
    map.querySelectorAll('[data-exposure]').forEach(el=>el.style.display=labels && ['all','scar'].includes(filter)?'':'none');
    const dense = NODES.filter(n=>matches(n) && n.lon>-4 && n.lon<10 && n.lat>46 && n.lat<54);
    if (!selected && camera.zoom<2.6) clusterExpanded = false;
    const cluster = labels && camera.zoom<2.6 && dense.length>1 && !dense.includes(selected);
    europe.hidden = true;
    const places = new Map(pins);
    if (cluster) {
      europe.textContent = `+${dense.length}`;
      europe.title = '放大查看：' + dense.map(n=>n.name).join('、');
      places.set({lon:3,lat:50,cat:'cluster'},europe);
    }
    const occupied = [[width-55,height-155,width,height]];
    let leaders = '';
    for (const [n,el] of places) {
      const x = cx+(project(n.lon)-camera.x)*scale, y = cy+(10-n.lat-camera.y)*scale;
      el.hidden = true;
      if (cluster && dense.includes(n)) continue;
      if (x<0 || x>width || y<0 || y>height || (n.cat!=='nation' && (!labels || (n.cat!=='cluster' && !matches(n))))) continue;
      // 先放国名，再按与锚点的距离为图标寻找空位。连线只指向实际地点。
      const w = n.cat==='nation' ? n.name.length*(width<720?12:15)+10 : 28;
      const h = 28;
      // 西欧在总览时只有数十像素宽，国名外置，给版图留出点选空间。
      const british = n.id === 'british-empire';
      const outside = (british || n.id === 'transatlantic') && camera.zoom < 2.6;
      const shiftX = outside ? (british ? -50 : 50) : n.cat === 'cluster' ? 22 : 0;
      const shiftY = outside ? (british ? -72 : 76) : n.cat === 'cluster' ? -34 : 0;
      search: for (let r=0;r<=156;r+=13) {
        const steps = Math.max(1,Math.ceil(r/4));
        for (let j=0;j<steps;j++) {
          const angle = j*2*Math.PI/steps;
          const u=x+shiftX+Math.cos(angle)*r, v=y+shiftY+Math.sin(angle)*r;
          const a=u-w/2,b=v-h/2,c=u+w/2,d=v+h/2;
          if (a<2||b<2||c>width-2||d>height-2||occupied.some(([l,t,right,bottom])=>a<right+4&&c>l-4&&b<bottom+4&&d>t-4)) continue;
          occupied.push([a,b,c,d]);
          el.hidden=false;
          el.style.left=`${u}px`; el.style.top=`${v}px`;
          el.style.width=`${w}px`; if(n.cat === 'nation') el.style.fontSize=width<720?'12px':'15px';
          if (outside || n.cat === 'cluster' || r>0) leaders+=`<path d="M${x} ${y}L${u} ${v}" stroke="#b6d5eb88"/><circle cx="${x}" cy="${y}" r="2" fill="#b6d5eb"/>`;
          break search;
        }
      }
    }
    byId('leaders').innerHTML=leaders;
  }
  function queueDraw() {
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(draw);
  }
  function zoom(factor,x=width/2,y=height/2) {
    const next=clamp(camera.zoom*factor,1,18);
    const shift=(1-camera.zoom/next)/scale;
    camera.x+=(x-width/2)*shift; camera.y+=(y-height/2)*shift;
    camera.zoom=next;
    draw();
  }
  function reset() {
    clusterExpanded = false;
    Object.assign(camera,{x:0,y:0,zoom:1});
    close(); draw();
  }
  function backOnBackground() {
    if (clusterExpanded && selected) expandCluster();
    else reset();
  }
  const pointers = new Map();
  let tap;
  svg.addEventListener('pointerdown',e=>{
    if (e.button!==0) return;
    pointers.set(e.pointerId,e);
    tap=pointers.size===1 ? e : null;
    svg.setPointerCapture(e.pointerId);
  });
  svg.addEventListener('pointermove',e=>{
    const prev=pointers.get(e.pointerId);
    if (!prev) return;
    if (tap && Math.hypot(e.clientX-tap.clientX,e.clientY-tap.clientY)>5) tap=null;
    pointers.set(e.pointerId,e);
    if (pointers.size===2) {
      const other=[...pointers.values()].find(p=>p!==e);
      const dist=p=>Math.hypot(p.clientX-other.clientX,p.clientY-other.clientY);
      const rect=svg.getBoundingClientRect();
      zoom(dist(e)/Math.max(1,dist(prev)),(e.clientX+other.clientX)/2-rect.left,(e.clientY+other.clientY)/2-rect.top);
    } else if (!tap) {
      camera.x-=(e.clientX-prev.clientX)/scale;
      camera.y-=(e.clientY-prev.clientY)/scale;
      queueDraw();
    }
  });
  svg.addEventListener('pointerup',e=>{
    pointers.delete(e.pointerId);
    if (!tap) return;
    const key=tap.target.closest('[data-region]')?.dataset.region;
    tap=null;
    if (key) select(nations.find(n=>n.id===key)||regions.get(key));
    else backOnBackground();
  });
  byId('world2dWrap').addEventListener('click',e=>{
    if (e.target === e.currentTarget) backOnBackground();
  });
  svg.addEventListener('lostpointercapture',e=>{pointers.delete(e.pointerId);tap=null;});
  svg.addEventListener('wheel',e=>{
    e.preventDefault();
    const rect=svg.getBoundingClientRect();
    zoom(Math.exp(-e.deltaY*.0016),e.clientX-rect.left,e.clientY-rect.top);
  },{passive:false});
  byId('w2dZoomIn').onclick=()=>zoom(1.4);
  byId('w2dZoomOut').onclick=()=>zoom(1/1.4);
  byId('w2dZoomReset').onclick=reset;
  byId('worldResetBtn').onclick=reset;
  byId('worldLabelsBtn').onclick=e=>{
    labels=!labels;
    e.currentTarget.classList.toggle('active',labels);
    e.currentTarget.textContent=`情报标记: ${labels?'开':'关'}`;
    draw();
  };
  const reader = byId('intelReader');
  function loadIntel() {
    if (!selected?.doc) return;
    byId('readerTitle').textContent = selected.name;
    const frame = document.createElement('iframe');
    frame.title = `${selected.name} · 情报档案`;
    frame.referrerPolicy = 'no-referrer-when-downgrade';
    frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-forms');
    frame.src = `https://docs.qq.com/doc/${selected.doc}?nlc=1`;
    byId('readerExternal').href = frame.src;
    byId('readerPane').replaceChildren(frame);
  }
  byId('readerClose').onclick = () => reader.close();
  reader.onclose = () => byId('readerPane').replaceChildren();
  reader.onclick = e => { if (e.target === reader) reader.close(); };

  function openWorldDetailDrawer(node) {
    const fac = node.cat === 'nation' ? node : null;
    document.getElementById('drawerCat').textContent = node.catLabel;
    document.getElementById('drawerDir').textContent = node.dir;
    document.getElementById('drawerTitle').textContent = fac ? fac.name : node.name;
    document.getElementById('drawerEn').textContent = fac ? fac.en : node.en;

    let html = '';
    if (fac && fac.slogan) {
      html += `<div class="drawer-slogan">${fac.slogan}</div>`;
    }
    html += `<div class="drawer-section"><div class="drawer-label">战略概况</div><p class="drawer-text">${node.summary}</p>`;
    if (node.doc) html += `<button type="button" class="intel-open" aria-haspopup="dialog" aria-controls="intelReader">查看详情 <span aria-hidden="true">›</span></button>`;
    html += '</div>';
    const zone=exposure.find(z=>z.node===node.id);
    if(zone)html+=`<div class="drawer-note">${zone.label}。紫色范围按记载面积折算，不代表实时边界。</div>`;

    if (fac && fac.org) {
      html += `<div class="drawer-section"><div class="drawer-label">官方对策机构</div><p class="drawer-text">${fac.org}</p></div>`;
    }
    const detailList = fac ? fac.traits : node.details;
    if (detailList && detailList.length) {
      html += `<div class="drawer-section"><div class="drawer-label">情报摘要</div>${detailList.map(d => `<p class="drawer-text" style="margin-bottom:6px;">${d}</p>`).join('')}</div>`;
    }
    const tags = fac ? fac.tags : node.tags;
    if (tags && tags.length) {
      const chips = tags.map(t => `<span class="drawer-chip${t === '红色通缉' ? ' wanted' : ''}">${t}</span>`);
      html += `<div class="drawer-section"><div class="drawer-label">关键特征</div><div class="drawer-chips">${chips.join('')}</div></div>`;
    }
    if (node.note) {
      html += `<div class="drawer-section"><div class="drawer-note">${node.note}</div></div>`;
    }
    if (node.canDiveToCampus) {
      html += `<button type="button" class="drawer-action-btn" id="drawerDiveBtn">返回学院地图</button>`;
    }

    if (fac || node.factionId) {
      const related = fac ? NODES.find(n => n.factionId === fac.id) : nations.find(n => n.id === node.factionId);
      html += `<button class="drawer-action-btn" data-related="${related.id}">查看${fac ? '官方机构' : '所属国家'} · ${related.name} ›</button>`;
    }
    byId('drawerBody').innerHTML = html;
    window.offerChoice?.(node);
    const open = detailDrawer.querySelector('.intel-open');
    if (open) open.onclick = () => { loadIntel(); reader.showModal(); };
    detailDrawer.scrollTop = 0;
    detailDrawer.classList.remove('hidden');

    document.getElementById('drawerDiveBtn')?.addEventListener('click', () => {
      switchView('campus');
    });
  }

  function sidebarList() {
    byId('landmarkList').innerHTML = records.filter(matches).map(n=>`
      <button class="lm-item" data-record="${n.id}" style="--item-color:${n.cat==='nation'?n.color:types[n.cat][2]}">
        <div><div class="lm-item-name">${types[n.cat][1]} ${n.name}</div>
        <div class="lm-item-sub">${n.catLabel} · ${n.dir}</div></div>
      </button>`).join('');
  }
  function highlight() {
    const territory=selected?.factionId || selected?.id;
    svg.querySelectorAll('[data-region]').forEach(el=>el.classList.toggle('selected',el.dataset.region===territory));
    document.querySelectorAll('[data-record]').forEach(el=>el.classList.toggle('active',el.dataset.record===selected?.id));
  }
  function select(n,focus=false) {
    if (window.enrollPick && n?.cat!=='nation') return;
    selected=n;
    if (innerWidth<1100) collapse(true);
    openWorldDetailDrawer(n);
    highlight();
    if (focus) {
      camera.x=project(n.lon); camera.y=10-n.lat;
      camera.zoom=n.cat==='nation'?1.75:3.5;
    }
    draw();
  }
  function close() {
    selected=null;
    detailDrawer.classList.add('hidden');
    highlight();
  }
  function collapse(flag) {
    sidebar.classList.toggle('collapsed',flag);
    byId('openSidebarBtn').classList.toggle('hidden',!flag);
    if (isWorld()) queueDraw();
  }
  byId('toggleSidebarBtn').addEventListener('click',()=>collapse(true));
  byId('openSidebarBtn').addEventListener('click',()=>{
    if (isWorld() && innerWidth<1100) close();
    if (!isWorld() && compact.matches && !detailDrawer.classList.contains('hidden')) byId('closeDrawerBtn').click();
    collapse(false);
  });
  const compact=matchMedia('(max-width:960px),(max-height:540px)');
  if(compact.matches)collapse(true);
  compact.addEventListener('change',()=>{
    if(compact.matches){campusCollapsed=true;collapse(true)}
  });
  for (const id of ['landmarkList','worldLegendBar','drawerBody']) {
    byId(id).addEventListener('click',e=>{
      if (!isWorld()) return;
      const btn=e.target.closest('[data-record],[data-related]');
      if (btn) select(records.find(n=>n.id===(btn.dataset.record||btn.dataset.related)),true);
    });
  }
  tabs.addEventListener('click',e=>{
    if (!isWorld() || !e.target.dataset.wcat) return;
    filter=e.target.dataset.wcat;
    for (const btn of tabs.children) btn.classList.toggle('active',btn===e.target);
    sidebarList();close();draw();
  });
  byId('closeDrawerBtn').addEventListener('click',()=>{if(isWorld()) close();});
  document.addEventListener('keydown',e=>{if(isWorld() && !reader.open && e.key==='Escape') close();});
  const switches=document.querySelectorAll('#viewSwitcher .view-tab');
  function switchView(mode) {
    const world=mode==='world2d';
    if (world===isWorld()) return;
    if (world) campusCollapsed=sidebar.classList.contains('collapsed');
    window.SCAR_ACTIVE_VIEW=mode;
    document.body.classList.toggle('world-mode',world);
    switches.forEach(btn=>btn.classList.toggle('active',btn.dataset.view===mode));
    for (const id of ['world2dWrap','worldCtrlGroup','worldLegendBar']) byId(id).classList.toggle('hidden',!world);
    for (const id of ['campusCtrlGroup','compassWidget','canvasWrap','labelsLayer']) byId(id).classList.toggle('hidden',world);
    close();
    byId('mapBrandSub').textContent=world?'SCAR GLOBAL // PACIFIC ATLAS':'SCAR ACADEMY // 3D HOLOGRAPHIC CAMPUS MAP';
    byId('mapBrandTitle').textContent=world?'世界地图':'斯卡尔学院地图';
    byId('sidebarEn').textContent=world?'INTELLIGENCE INDEX':'SECTOR NAVIGATOR';
    byId('sidebarTitle').textContent=world?'全球情报目录':'校园区域与地标';
    byId('openSidebarBtn').querySelector('span').textContent=world?'情报目录':'地标目录';
    byId('ctrlHint').textContent=world?'点击版图查看国家　·　拖动平移　·　滚轮或双指缩放':campusHint;
    collapse(world?innerWidth<1100:campusCollapsed);
    if (world) {
      if (!map) buildMap();
      filter=window.enrollPick==='origin'?'nation':'all';
      tabs.innerHTML=Object.entries(filters).map(([key,title])=>`<button class="filter-tab ${key===filter?'active':''}" data-wcat="${key}">${title}</button>`).join('');
      sidebarList();draw();
    } else {
      tabs.innerHTML=campusTabs;
      const cat=window.SCAR_CAMPUS_API?.getActiveCat()||'all';
      for (const btn of tabs.children) btn.classList.toggle('active',btn.dataset.cat===cat);
    }
    window.SCAR_CAMPUS_API?.setPaused(world);
  }
  // Only the world view needs the large terrain file. Keep campus navigation live.
  const status=byId('terrainStatus'), retry=byId('terrainRetry'), back=byId('terrainBack');
  let terrainPending=null, wantsWorld=false, attempts=0;
  const hasTerrain=()=>window.SCAR_LAND?.arcs?.length && window.SCAR_ISO;
  function loadTerrain() {
    if (window.loadMapAsset) return window.loadMapAsset('world-land.js', attempts++ > 0).then(()=>{
      if (!hasTerrain()) throw Error('世界地形数据不完整');
    });
    return new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      function finish() {
        clearTimeout(timer);
        script.onload=script.onerror=null;
        script.remove();
        if (hasTerrain()) resolve(); else reject(Error('世界地形加载失败'));
      }
      const timer=setTimeout(finish,20000);
      script.onload=script.onerror=finish;
      script.src='world-land.js'+(attempts++?'?retry='+Date.now():'');
      document.head.append(script);
    });
  }
  async function requestView(mode) {
    wantsWorld=mode==='world2d';
    if (!wantsWorld || hasTerrain()) {
      if (status) status.hidden=true;
      switchView(mode);
      return;
    }
    status.hidden=false;
    back.hidden=window.enrollPick==='origin';
    if (terrainPending) return;
    const message=byId('terrainMessage'), spinner=status.querySelector('.loading-spinner');
    retry.hidden=true;
    spinner.hidden=false;
    message.textContent='正在加载世界地形…';
    terrainPending=loadTerrain().catch(()=>{
      if (!wantsWorld) return;
      message.textContent='世界地形加载较慢，正在重试…';
      return loadTerrain();
    });
    try {
      await terrainPending;
      if (wantsWorld && hasTerrain()) {
        status.hidden=true;
        switchView('world2d');
      }
    } catch (error) {
      if (!wantsWorld) return;
      console.warn(error);
      message.textContent='世界地形暂时无法加载，请检查网络后重试。';
      spinner.hidden=true;
      retry.hidden=false;
    } finally { terrainPending=null; }
  }
  if (retry) retry.onclick=()=>requestView('world2d');
  if (back) back.onclick=()=>requestView('campus');
  switches.forEach(btn=>btn.onclick=()=>requestView(btn.dataset.view));
  new ResizeObserver(queueDraw).observe(svg);
  if (window.enrollPick==='origin' || new URLSearchParams(location.search).get('view')==='world2d') requestView('world2d');
})();
