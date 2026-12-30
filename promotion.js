(() => {
  'use strict';
  const ranks = ['RS','BE','RE','NE','SE','SS'];
  const tiers = ['绿','蓝','紫','金','粉'];
  const order = [3,2,1,0,4];
  const source = window.SCAR_HONORS;
  let data = source, revision = null, token = '', opening = 0;
  const {url,key:apikey}=window.SCAR_DB;
  let roster = [], loaded = false, query = '', filter = 'all';
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const sorted = list => [...list].sort((a,b) => order.indexOf(a.tier)-order.indexOf(b.tier));
  const endpoint=`${url}/rest/v1/scar_honors?id=eq.1`;
  async function read() {
    const request=++opening;
    revision=null;
    try {
      const res=await fetch(endpoint+'&select=revision,payload',{headers:{apikey},cache:'no-store',signal:AbortSignal.timeout(10000)});
      if(!res.ok) throw Error();
      const [row]=await res.json();
      if(!Number.isInteger(row?.revision) || !Array.isArray(row.payload?.titles)) throw Error();
      if(request!==opening || !dialog.open) return false;
      data=row.payload; revision=row.revision;
    } catch {
      if(request!==opening || !dialog.open) return false;
      // 只读备用快照，绝不用于覆盖云端。
    }
    return true;
  }
  function endSession() {
    const previous=token;
    token='';
    if(previous) fetch(`${url}/auth/v1/logout?scope=local`,{method:'POST',headers:{apikey,Authorization:`Bearer ${previous}`}}).catch(()=>{});
  }
  function login() {
    if(revision===null) return alert('暂时无法连接云端称号库，请稍后重新打开。');
    panel('管理员身份验证',`<form id="certLogin">
      <p>仅已授权的管理员可登录并维护称号。</p>
      <label>管理员邮箱<input type="email" name="email" placeholder="请输入你的管理员邮箱" autocomplete="username" required></label>
      <label>登录密码<input type="password" name="password" placeholder="请输入管理员密码" autocomplete="current-password" required></label>
      <p role="alert" id="certError"></p><div><button type="button" id="certCancel">取消</button><button type="submit" class="primary">验证并进入</button></div></form>`);
    dialog.querySelector('header small').textContent='SECURITY CLEARANCE // ADMIN';
    $('certCancel').onclick=home;
    const form=$('certLogin');
    form.elements.email.focus();
    form.onsubmit=async e=>{
      e.preventDefault();
      const btn=form.querySelector('button[type=submit]');
      if(btn.disabled) return;
      btn.disabled=true; btn.textContent='验证中...'; $('certError').textContent='';
      const body=JSON.stringify(Object.fromEntries(new FormData(form)));
      form.elements.password.value='';
      try {
        const auth=await fetch(`${url}/auth/v1/token?grant_type=password`,{method:'POST',headers:{apikey,'Content-Type':'application/json'},body,signal:AbortSignal.timeout(15000)});
        if(!auth.ok) throw Error(auth.status===400?'邮箱或密码不正确。':'登录失败，请稍后重试。');
        const {access_token}=await auth.json();
        if(!access_token) throw Error('登录失败，请稍后重试。');
        if(!form.isConnected || !dialog.open) return;
        token=access_token;
        const access=await fetch(`${url}/rest/v1/rpc/scar_can_manage_honors`,{method:'POST',headers:{apikey,Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:'{}',signal:AbortSignal.timeout(10000)});
        if(!access.ok || (await access.json())!==true) throw Error('该账号无称号管理权限，请核对管理员 UID。');
        if(form.isConnected && dialog.open && token===access_token) manage();
      } catch(err) {
        if(form.isConnected && dialog.open) {
          endSession(); $('certError').textContent=err.message;
        }
      } finally {
        btn.disabled=false;btn.textContent='验证并进入';
      }
    };
  }
  async function save(next) {
    if(!token || revision===null) return false;
    const btn=$('certSave');
    if(btn.disabled) return false;
    const expected=revision;
    dialog.querySelector('.cert-shell').inert=true;
    btn.textContent='正在保存…';
    try {
      const res=await fetch(`${endpoint}&revision=eq.${expected}&select=revision`,{
        method:'PATCH',headers:{apikey,Authorization:`Bearer ${token}`,'Content-Type':'application/json',Prefer:'return=representation'},
        body:JSON.stringify({payload:next,revision:expected+1}),signal:AbortSignal.timeout(15000)
      });
      if(!res.ok) throw Error([401,403].includes(res.status)?'登录已失效或没有权限，请重新验证。':'云端保存失败，请检查数据库配置。');
      const [row]=await res.json();
      if(row?.revision!==expected+1) throw Error('数据已在其他设备更新或权限已变更，未覆盖云端。请重新打开后核对。');
      if(!btn.isConnected || !dialog.open) return false;
      data=next; revision=row.revision;
      return true;
    } catch(err) {
      alert(err.name==='TimeoutError'||err instanceof TypeError?'无法确认保存结果，请重新打开核对云端数据。':err.message);
      return false;
    } finally {
      btn.textContent='保存到云端';
      if(btn.isConnected) dialog.querySelector('.cert-shell').inert=false;
    }
  }
  // 每档以上的累计数量均须达标；同一枚高级称号可以在后续晋升时重新分配。
  function assess(initial,current,awards) {
    const start = ranks.indexOf(initial), end = ranks.indexOf(current);
    if (end < 0) return {status:'当前等级待核对'};
    if (end >= 3) return {status:end === 3 ? '' : '暂无晋升规则'};
    if (start < 0 || start > end) return {status:'初始等级待核对',pending:true};
    if (!awards) return {status:'称号待录入',pending:true};
    const needs = [];
    for (let tier=end; tier>=start; tier--) {
      const total = 3*(end-tier+1);
      const have = awards.filter(t=>t.tier>=tier && t.tier<4).length;
      needs.push({tier,total,have,missing:Math.max(0,total-have)});
    }
    // 高阶缺口同时补足低阶缺口，不能把各档缺口相加。
    let count = 0;
    const gaps = [];
    for (const n of needs) {
      if (n.missing > count) {
        gaps.push(`${n.missing-count} 枚${tiers[n.tier]}及以上`);
        count = n.missing;
      }
    }
    const target = ranks[end+1];
    return {target,needs,ready:!count,status:count ? `升 ${target} 还差 ${gaps.join('、')}` : `可升 ${target} · 待晋升`};
  }
  const dialog = document.createElement('dialog');
  dialog.className = 'cert';
  dialog.setAttribute('aria-labelledby','certHeading');
  document.body.append(dialog);
  dialog.addEventListener('close',()=>{opening++;endSession();});
  dialog.addEventListener('click',e=>{if(e.target===dialog) dialog.close();});
  function panel(title,html,back) {
    dialog.classList.toggle('wide',!!$('certEntry'));
    dialog.innerHTML = `<div class="cert-shell"><header><div><small>SCAR　//　CERTIFICATION</small><h2 id="certHeading">${esc(title)}</h2></div>
      <button id="certClose" aria-label="关闭">×</button></header><div class="cert-body">${html}</div>
      <div class="cert-foot">${back?'<button id="certBack">‹ 返回</button>':''}<span id="certNote">${revision===null?'云端未连接 · 只读快照':'学院认证档案'}</span></div></div>`;
    $('certClose').onclick=()=>dialog.close();
    if(back) $('certBack').onclick=back;
    if(!dialog.open) dialog.showModal();
    $('certClose').focus();
  }
  function badge(t) {
    return `<span class="honor tier${t.tier}" title="${t.tier===4?'纪念':tiers[t.tier]+'色'}">${esc(t.name)}</span>`;
  }
  async function openStory(id) {
    panel('主线称号','正在读取…');
    if(!await read()) return;
    const list=sorted(data.titles.filter(t=>t.story===id));
    const chips=list.map(badge).join('');
    panel(`${id}　${data.stories[id] || '主线'} · 称号`,list.length
      ? `<div class="story-honors">${chips}</div>` : '<p>本期称号尚未录入。</p>');
  }
  function rankBox(rank) {
    return ranks.includes(rank) ? `<span class="cert-rank rank-${rank}">${rank}</span>` : '—';
  }
  function record(ch) {
    if (Object.hasOwn(data.members,ch.id)) return data.members[ch.id];
    const code = ch.codename.trim();
    if (Object.hasOwn(data.registry,code)) return data.registry[code];
    // 档案仅保留代号前六字；只在唯一命中时接受截短代号。
    if (code.length===6) {
      const keys = Object.keys(data.registry).filter(k=>k.slice(0,6)===code);
      if (keys.length===1) return data.registry[keys[0]];
    }
    return {};
  }
  // 个人降档不改变主线目录；绿色和纪念称号固定品质。
  function actualTitle(t,m) {
    const tier=m.awardedTiers?.[t.id];
    return t.tier!==4 && Number.isInteger(tier) && tier>=0 && tier<t.tier ? {...t,tier} : t;
  }
  function member(ch) {
    const m=record(ch);
    const awards=m.awards && sorted(data.titles.filter(t=>m.awards.includes(t.id)).map(t=>actualTitle(t,m)));
    const initial=ch.initial_rank || ch.rank;
    const result=assess(initial,ch.rank,awards);
    return {...ch,...result,real_name:ch.real_name||m.name,initial,awards};
  }
  const portraitLoader = new IntersectionObserver(entries=>{
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const el=entry.target;
      portraitLoader.unobserve(el);
      const ch=roster.find(row=>row.id===el.dataset.portrait);
      if (!ch?.image_url) continue;
      const crop=ScarAvatar.stored(ch.avatar_crop,ch.image_url);
      ScarAvatar.thumbnail(ch.image_url,crop).then(url=>{
        if(!el.isConnected) return;
        const img=new Image(); img.alt='';
        img.onload=()=>el.replaceChildren(img);
        img.src=url || ch.image_url;
      });
    }
  });
  function renderList() {
    const rows=roster.map(member).sort((a,b)=>(b.awards?.length??0)-(a.awards?.length??0));
    const ready=rows.filter(m=>m.ready).length;
    $('certAll').textContent=`全部 ${rows.length}`;
    $('certReady').textContent=`待晋升 ${ready}`;
    $('certReady').setAttribute('aria-pressed',filter==='ready');
    $('certAll').setAttribute('aria-pressed',filter==='all');
    const visible=rows.filter(m=>(filter==='all'||m.ready) && `${m.codename} ${m.real_name||''}`.toLowerCase().includes(query.trim().toLowerCase()));
    $('certList').innerHTML=visible.map(m=>{
      const info=`
      <span class="cert-face" data-portrait="${esc(m.id)}">${esc(m.codename.slice(0,1))}</span>
      <span class="identity"><strong>${esc(m.codename)}</strong><small>${esc(m.real_name)}</small></span>
      <span class="ranks" aria-label="初始等级 ${esc(m.initial)}，当前等级 ${esc(m.rank)}">${rankBox(m.initial)} ▸ ${rankBox(m.rank)}</span>
      ${m.status ? `<span class="cert-status">${m.status}</span>` : ''}
      ${m.awards?.length?`<span class="cert-strip">${m.awards.map(badge).join('')}</span>`:''}`;
      if(!m.needs?.length) return `<div class="member"><div class="member-info">${info}</div></div>`;
      return `<details class="member ${m.ready?'ready':''}"><summary>${info}</summary>
      <div class="cert-detail">${m.needs.map(n=>`<div class="cert-meter tier${n.tier}">${tiers[n.tier]}及以上 <meter value="${Math.min(n.have,n.total)}" max="${n.total}"></meter> ${n.have} / ${n.total}</div>`).join('')}</div></details>`;
    }).join('') || `<p>${query?'未找到匹配的成员。': '暂无已确认达标的成员。未录全的数据不参与判定。'}</p>`;
    portraitLoader.disconnect();
    $('certList').querySelectorAll('[data-portrait]').forEach(el=>portraitLoader.observe(el));
  }
  function home(saved=false) {
    endSession();
    panel('愈痕者认证晋升',`<div class="cert-tools"><button id="certAll">全部</button><button id="certReady">待晋升</button><input id="certSearch" aria-label="搜索代号或姓名" placeholder="搜索代号 / 姓名" value="${esc(query)}"><button id="certManage">称号管理</button></div>
      <div class="cert-sequence">等级序列 ${ranks.slice(0,4).map(rankBox).join('<i>▸</i>')}</div>
      <div id="certList" aria-live="polite"></div>`);
    $('certManage').onclick=login;
    $('certManage').disabled=!loaded || revision===null;
    if(saved===true) $('certNote').textContent='个人称号已保存到云端';
    $('certSearch').oninput=e=>{query=e.target.value;renderList();};
    $('certAll').onclick=()=>{filter='all';renderList();};
    $('certReady').onclick=()=>{filter='ready';query='';$('certSearch').value='';renderList();};
    if(loaded) renderList();
    else {
      $('certList').innerHTML='<p>正在读取学员档案…</p>';
      loadRoster();
    }
  }
  async function loadRoster() {
    try {

      let fields='id,codename,real_name,rank,grade,squad_id,image_url,avatar_crop,initial_rank';
      let list;
      for(;;) {
        const res=await fetch(`${url}/rest/v1/characters?select=${fields}&order=codename.asc`,{headers:{apikey},signal:AbortSignal.timeout(15000)});
        const body=await res.json();
        if(res.ok) { list=body; break; }
        const missing=['initial_rank','avatar_crop'].find(f=>fields.includes(f) && body.message?.includes(f));
        if(!missing) throw Error(res.status);
        fields=fields.replace(','+missing,'');
      }
      if(!Array.isArray(list) || !list.length) throw Error('empty');
      roster=list.filter(ch=>ch.squad_id!=='sq-faculty' && !['院长','教师','教职工'].includes(ch.grade?.trim())); loaded=true;
      if($('certList')) {
        $('certManage').disabled=revision===null;
        renderList();
      }
    } catch {
      if(!$('certList')) return;
      $('certList').innerHTML='<p>学员档案读取失败，请检查网络。 <button id="certRetry">重试</button></p>';
      $('certRetry').onclick=home;
    }
  }
  function editMember(ch) {
    const m=record(ch);
    const choices=Object.entries({...data.stories,'':'主线待确认'}).map(([id,name])=>{
      const titles=sorted(data.titles.filter(t=>t.story===id));
      if(!titles.length) return '';
      return `<fieldset><legend>${esc(id)}　${esc(name)}</legend>${titles.map(t=>{
        const checked=m.awards?.includes(t.id);
        const actual=actualTitle(t,m);
        const options=order.filter(i=>i<=t.tier && i!==4).map(i=>
          `<option value="${i}" ${actual.tier===i?'selected':''}>${i===t.tier?'标准':'实授'} · ${tiers[i]}</option>`).join('');
        return `<div class="award-choice"><label><input type="checkbox" value="${esc(t.id)}" data-group="${esc(t.group)}" ${checked?'checked':''}>${badge(checked?actual:t)} ${t.group?'组 '+esc(t.group):''}</label>
          ${t.tier>0 && t.tier<4?`<select aria-label="${esc(t.name)}实授品质" ${checked?'':'hidden'}>${options}</select>`:''}</div>`;
      }).join('')}</fieldset>`;
    }).join('');
    panel(`${ch.codename} · 当前 ${ch.rank}`,`<p>同一主线同组单选。勾选后可下调实授品质，仅影响该学员的展示和晋升。选择「标准」恢复原品质。粉色仅作纪念。</p>
      <div id="awards">${choices||'<p>请先在「称号管理」中录入各主线称号。</p>'}</div>
      <label><input type="checkbox" id="confirmed" ${m.awards?'checked':''}>已核对全部称号（含确认零枚）</label>
      <button class="primary" id="certSave">保存到云端</button>`,home);
    function refreshChoice(box) {
      const row=box.closest('.award-choice');
      const select=row.querySelector('select');
      if(!select) return;
      select.hidden=!box.checked;
      const t=data.titles.find(t=>t.id===box.value);
      row.querySelector('.honor').outerHTML=badge(box.checked?{...t,tier:Number(select.value)}:t);
    }
    $('awards').onchange=e=>{
      const box=e.target.closest('.award-choice').querySelector('input');
      if(box.checked && box.dataset.group) for(const other of box.closest('fieldset').querySelectorAll('input:checked')) {
        if(other!==box && other.dataset.group===box.dataset.group) {
          other.checked=false;
          refreshChoice(other);
        }
      }
      refreshChoice(box);
    };
    $('certSave').onclick=async()=>{
      const selected=Array.from($('awards').querySelectorAll('input:checked'),b=>b.value);
      if(selected.length && !$('confirmed').checked) return alert('请核对全部称号后勾选确认。');
      const awardedTiers={};
      for(const box of $('awards').querySelectorAll('input:checked')) {
        const select=box.closest('.award-choice').querySelector('select');
        if(select && select.selectedIndex>0) awardedTiers[box.value]=Number(select.value);
      }
      const entry={awards:$('confirmed').checked?selected:null,awardedTiers};
      if(await save({...data,members:{...data.members,[ch.id]:entry}})) home(true);
    };
  }
  function manage(id='01') {
    if(!token) return login();
    panel('主线称号管理',`<p id="certAdminInfo">保存后直接更新公开数据。返回名单或关闭窗口即退出管理。</p>
      <hr><label>选择主线 <select id="storySelect">${Object.entries(data.stories).map(([k,v])=>`<option value="${esc(k)}" ${k===id?'selected':''}>${esc(k+' · '+v)}</option>`).join('')}</select></label>
      <p>同组只能授予一枚，默认组 A。可叠加的独立称号请留空组名。已授予的称号不能删除或更换组。</p>
      <div id="titleRows"></div><div class="cert-tools"><button id="certAdd">＋ 新增称号</button><button class="primary" id="certSave">保存到云端</button></div>`,home);

    if(loaded) {
      $('certAdminInfo').insertAdjacentHTML('afterend',`<label>个人称号 <select id="certMember"><option value="">选择学员</option>${roster.map(ch=>`<option value="${esc(ch.id)}">${esc(ch.codename)} · ${esc(ch.real_name)}</option>`).join('')}</select></label>`);
      $('certMember').onchange=e=>{
        const ch=roster.find(row=>row.id===e.target.value);
        if(ch && (!dirty || confirm('放弃未保存的主线修改，进入个人称号维护？'))) editMember(ch);
        else e.target.value='';
      };
    }
    let dirty=false;
    $('storySelect').onchange=e=>{
      if(!dirty || confirm('切换将放弃未保存的修改，继续吗？')) manage(e.target.value);
      else e.target.value=id;
    };
    function row(t) {
      const used=[...Object.values(data.members),...Object.values(data.registry)].some(m=>m.awards?.includes(t.id));
      const el=document.createElement('div'); el.className='title-row'; el.dataset.id=t.id;
      el.innerHTML=`<select aria-label="级别">${order.map(i=>`<option value="${i}" ${t.tier===i?'selected':''}>${tiers[i]}${i===4?' · 纪念':''}</option>`).join('')}</select><input aria-label="称号名" placeholder="称号名" maxlength="80" value="${esc(t.name)}"><input aria-label="互斥组" placeholder="独立" maxlength="12" value="${esc(t.group)}" ${used?'disabled':''}><button aria-label="删除称号" ${used?'disabled':''}>×</button>`;
      el.querySelector('button').onclick=()=>{el.remove();dirty=true;};
      $('titleRows').append(el);
    }
    sorted(data.titles.filter(t=>t.story===id)).forEach(row);
    $('titleRows').oninput=()=>{dirty=true;};
    $('certAdd').onclick=()=>{row({id:crypto.randomUUID(),tier:0,name:'',group:'A'});dirty=true;};
    $('certSave').onclick=async()=>{
      const items=Array.from($('titleRows').children,el=>{
        const [tier,name,group]=el.children;
        return {id:el.dataset.id,story:id,tier:Number(tier.value),name:name.value.trim(),group:group.value.trim()};
      });
      if(items.some(t=>!t.name)||new Set(items.map(t=>t.name)).size!==items.length) return alert('同一主线只需一个标准称号。请在个人维护中调整实授品质。');
      if(await save({...data,titles:[...data.titles.filter(t=>t.story!==id),...items]})) {
        manage(id);
        $('certNote').textContent='主线称号已保存到云端';
      }
    };
  }
  window.ScarPromotion={openStory,assess};
  if($('certEntry')) $('certEntry').onclick=async()=>{
    loaded=false;filter='all';query='';
    panel('愈痕者认证晋升','正在读取…');
    if(await read()) home();
  };
})();
