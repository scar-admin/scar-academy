// 取景窗口和头像目录仅用于档案维护，不持有数据库连接。
window.createAvatarEditor = function ({academies, silhouette, saveCrop}) {
  const $ = id => document.getElementById(id);
  const dialog = $('cropDialog');
  const stage = $('cropStage');
  const slider = $('cropScale');
  const pointers = new Map();
  const clamp = (n,min,max) => Math.max(min,Math.min(max,n));
  const frame = 0.76;
  let image, crop, automatic, custom, commit, saving = false;
  let version = 0, previewVersion = 0;
  let source = '', draft = null, dirty = false;
  let members = [];

  function paint() {
    ScarAvatar.paint($('cropResult'),image,crop);
    ScarAvatar.paint(stage,image,{...crop,size:crop.size/frame});
    const ctx = stage.getContext('2d');
    const side = stage.width*frame, gap = (stage.width-side)/2;
    ctx.beginPath();
    ctx.rect(0,0,stage.width,stage.height);
    ctx.rect(gap,gap,side,side);
    ctx.fillStyle = '#010615ac';
    ctx.fill('evenodd');
    ctx.strokeStyle = '#62edff';
    ctx.lineWidth = 3;
    ctx.strokeRect(gap,gap,side,side);
    slider.value = 1000*Math.log(4/crop.size)/Math.log(200);
    $('cropHint').textContent = custom ? '手动取景' : '自动识别';
  }
  function adjust(size,dx=0,dy=0) {
    if (!image || saving) return;
    const factor = crop.size/(stage.getBoundingClientRect().width*frame);
    crop = {
      x:clamp(crop.x-dx*factor,0,1),
      y:clamp(crop.y-dy*factor*image.naturalWidth/image.naturalHeight,0,1),
      size:clamp(size,0.02,4)
    };
    custom = true;
    paint();
  }
  async function open(url, saved, title, onSave, batch=false) {
    const token = ++version;
    commit = onSave;
    image = null;
    $('cropTitle').textContent = `头像校准 · ${title}`;
    $('cropApply').textContent = batch ? '保存校准' : '确认裁剪';
    $('cropHint').textContent = '正在读取立绘…';
    for (const el of [stage,$('cropResult')]) el.getContext('2d').clearRect(0,0,el.width,el.height);
    $('cropApply').disabled = $('cropReset').disabled = slider.disabled = true;
    dialog.showModal();
    try {
      const img = await ScarAvatar.load(url);
      const auto = await ScarAvatar.detect(img);
      if (token !== version || !dialog.open) return;
      image = img;
      automatic = auto;
      crop = saved || auto;
      custom = !!saved;
      paint();
      $('cropApply').disabled = $('cropReset').disabled = slider.disabled = false;
    } catch (err) {
      if (token===version) $('cropHint').textContent = err.message;
    }
  }
  dialog.oncancel = e => { if (saving) e.preventDefault(); };
  dialog.onclose = () => {
    if (dialog.open) return;
    ++version;
    image = commit = null;
    pointers.clear();
  };
  $('cropCancel').onclick = () => dialog.close();
  $('cropReset').onclick = () => { crop=automatic; custom=false; paint(); };
  $('cropApply').onclick = async () => {
    if (saving || !image) return;
    saving = true;
    const controls = dialog.querySelectorAll('input,button');
    controls.forEach(el => el.disabled=true);
    $('cropHint').textContent = '正在应用…';
    try {
      await commit(custom ? crop : null);
      dialog.close();
    } catch (err) {
      $('cropHint').textContent = '保存失败：'+err.message;
    } finally {
      saving=false;
      controls.forEach(el => el.disabled=false);
    }
  };
  slider.oninput = () => adjust(4/Math.pow(200,slider.value/1000));
  stage.onwheel = e => {
    e.preventDefault();
    if (image) adjust(crop.size*Math.exp(e.deltaY*0.001));
  };
  stage.onkeydown = e => {
    const step = {ArrowLeft:[-3,0],ArrowRight:[3,0],ArrowUp:[0,-3],ArrowDown:[0,3]}[e.key];
    if (step && image) { e.preventDefault(); adjust(crop.size,...step); }
  };
  stage.onpointerdown = e => {
    if (!image || saving || e.button!==0 || pointers.size>=2) return;
    stage.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,e);
  };
  stage.onpointermove = e => {
    const old = pointers.get(e.pointerId);
    if (!old || !image) return;
    if (old.clientX === e.clientX && old.clientY === e.clientY) return;
    const other = [...pointers.values()].find(p=>p!==old);
    pointers.set(e.pointerId,e);
    const dist = p => Math.max(1,Math.hypot(p.clientX-other.clientX,p.clientY-other.clientY));
    const divisor = other ? 2 : 1;
    adjust(other ? crop.size*dist(old)/dist(e) : crop.size,
      (e.clientX-old.clientX)/divisor,(e.clientY-old.clientY)/divisor);
  };
  stage.onpointercancel = stage.onpointerup = stage.onlostpointercapture = e => pointers.delete(e.pointerId);

  async function preview(url,gender) {
    const token = ++previewVersion;
    source = url;
    const fallback = silhouette(gender);
    $('avatarPreview').src = fallback;
    $('adjustAvatar').disabled = !url;
    $('avatarStatus').textContent = url ? '生成中…' : '无立绘';
    if (!url) return;
    const result = await ScarAvatar.thumbnail(url,draft);
    if (token !== previewVersion) return;
    $('avatarPreview').src = result || fallback;
    $('avatarStatus').textContent = !result ? '预览失败' : draft ? '已校准' : '自动识别';
  }
  $('adjustAvatar').onclick = () => open(source,draft,$('charCodename').value || '新学员', value => {
    draft = value;
    dirty = true;
    preview(source,$('charGender').value);
  });

  for (const [name,meta] of Object.entries(academies)) $('avatarAcademy').add(new Option(meta.fullName,name));
  const grid = $('avatarGrid');
  // 只加载可视区域内的立绘，避免一次解码整个学院的大图。
  const pending = new WeakMap();
  const observer = new IntersectionObserver(entries => {
    for (const {target,isIntersecting} of entries) {
      if (!isIntersecting || !target.isConnected) continue;
      observer.unobserve(target);
      const ch = pending.get(target);
      ScarAvatar.thumbnail(ch.image,ch.avatarCrop).then(src => {
        if (!target.isConnected) return;
        if (src) target.src=src;
        else target.parentElement.querySelector('small').textContent='加载失败';
      });
    }
  },{root:grid,rootMargin:'100px'});
  function render() {
    const query = $('avatarSearch').value.trim().toLowerCase();
    const academy = $('avatarAcademy').value;
    const filter = $('avatarFilter').value;
    const scroll = grid.scrollTop;
    observer.disconnect();
    grid.replaceChildren();
    for (const ch of members) {
      const status = !ch.image ? 'empty' : ch.avatarCrop ? 'manual' : 'auto';
      if (filter && filter!==status) continue;
      if (academy && ![ch.majorAcademy,ch.minorAcademy].includes(academy)) continue;
      if (!`${ch.codename} ${ch.realName}`.toLowerCase().includes(query)) continue;
      const button = document.createElement('button');
      button.type='button';
      button.disabled=!ch.image;
      button.dataset.status=status;
      button.innerHTML='<img alt=""><span></span><small></small>';
      button.querySelector('span').textContent=ch.codename;
      button.querySelector('small').textContent={empty:'无立绘',manual:'已校准',auto:'自动识别'}[status];
      const img = button.querySelector('img');
      img.src=silhouette(ch.gender);
      grid.append(button);
      if (!ch.image) continue;
      pending.set(img,ch);
      observer.observe(img);
      button.onclick = () => open(ch.image,ch.avatarCrop,ch.codename,async value => {
        await saveCrop(ch,value);
        ch.avatarCrop=value;
        render();
      },true);
    }
    grid.scrollTop=scroll;
    $('avatarCount').textContent=`共 ${grid.childElementCount} 人 · ${members.filter(ch=>ch.avatarCrop).length} 人已校准（全院）`;
  }
  for (const id of ['avatarSearch','avatarAcademy','avatarFilter']) $(id).oninput=render;
  return {
    preview,
    reset(value=null) { draft=value; dirty=false; },
    get dirty() { return dirty; },
    get crop() { return draft; },
    list(chars) { members=chars; render(); }
  };
};