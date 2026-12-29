(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const form=$('application'), f=form.elements;
  // 等输入完成再修正，避免输入两位数时第一位就被改成 16。
  function clampAge(){
    const age=f.age.valueAsNumber;
    if(Number.isFinite(age)) f.age.value=String(Math.max(16,Math.min(50,age)));
  }
  f.age.addEventListener('change',clampAge);
  f.age.addEventListener('blur',clampAge);
  f.age.addEventListener('keydown',e=>{if(e.key==='Enter')clampAge();});
  $('download').addEventListener('click',clampAge);
  // 表内说明按腾讯文档原文保留，仅供填写时查看，不写入送审文档。
  const rules={
    小队:['通常来说每个学员都要加入一个小队，小队上限6人，你可以自己新建一个小队，或加入已有的小队，当然因为一些情况而暂时没有加入小队的情况也是存在的，填“暂无”即可。'],
    愈痕者认证:['愈痕者认证级别从低到高依次为RS、BE、RE、NE、SE、SS，不开放后两个等级，NE级严审，要求毫无问题地一次过审。'],
    背景:[
      '能清楚地描述出你此前的人生经历即可，需要写清楚你如何成为眷顾者和如何加入斯卡尔学院。',
      '我们要看到的是你的人生轨迹，不要给太多关于他人的动作描写语言描写等，也不要塞一篇意义不明的戏录。',
      '需要注意，只有经历过世界伤痕笼罩才有概率成为眷顾者，只有加入学院的眷顾者才能成为愈痕者，这方面不要搞错。',
      '需要注意，RS 级与 BE 级人设的背景可以截止到入学的那一刻就结束，但是 RE 级及以上需要追加补充入学后的一部分背景经历。',
      '无论如何绝对不能主动伤害普通人，伤害过普通人的话你人现在在哪我不知道，反正不在学校。',
      '初觉醒的眷顾者通常是没有太过强大的力量的，不要整一些用失控的力量凭一人之力打倒整个愈痕者小队之类的事。',
      '不开放各国政府机构高官的亲属与子嗣，敬请谅解。'
    ]
  };
  const {url,key:apikey}=window.SCAR_DB;
  const endpoint=`${url}/rest/v1/scar_recruitment?id=eq.1`;
  const kinds=['小队招募','搭档邀约','学院快讯'];
  const schools=window.SCAR_MAP_DATA.filter(t=>t.cat==='academy').map(t=>({...t,college:t.name.split('学区')[0]+'学院'}));
  const colleges=schools.map(t=>t.college), countries=window.SCAR_WORLD_GEO.factions;
  const images=[];
  const fallback=['炽耀狮卫','猩红盛宴','梦之町','无双!!!','随旅之方','天袭者','天启（五饼二鱼）','十恶质（九天雷霆旋风霹雳波罗蜜多）','静默乐章','梢野之星','碎星铁幕','五岳西'];
  const captains={'炽耀狮卫':'闪金狮卫','梦之町':'旋风','天袭者':'狂风煞','天启（五饼二鱼）':'灿阳','十恶质（九天雷霆旋风霹雳波罗蜜多）':'阿奈什卡','静默乐章':'黄金瞳','梢野之星':'叶子','碎星铁幕':'洪炉之主','五岳西':'小鱼王'};
  let teams=fallback.map(name=>({name,captain:captains[name]}));
  let board=window.SCAR_RECRUITMENT,revision=null,selected='',filter='全部',dirty=false;
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
  const norm=s=>s.normalize('NFKC').replace(/\s/g,'').toLowerCase();
  const options=(values,current)=>values.map(v=>`<option ${current===v?'selected':''}>${esc(v)}</option>`).join('');
  f.major.innerHTML='<option value="">请选择</option>'+options(colleges);
  f.minor.innerHTML='<option value="">无辅修</option>'+options(colleges);
  f.origin.innerHTML='<option value="">请选择出身</option>'+options(countries.map(t=>t.name))+'<option value="other">其他（自行填写）</option>';
  function syncOrigin(){
    f.customOrigin.hidden=f.customOrigin.disabled=f.origin.value!=='other';
  }
  f.origin.onchange=syncOrigin;
  window.addEventListener('pageshow',syncOrigin);
  const subjectFor=key=>key==='major'?f.subject:f.minorSubject;
  function validateSubjects(){
    const duplicate=f.minor.value && f.subject.value && f.subject.value===f.minorSubject.value;
    f.minorSubject.setCustomValidity(duplicate?'请勿填写相同专业。':'');
  }
  function subjects(key,choice='') {
    const school=schools.find(t=>t.college===f[key].value);
    const field=subjectFor(key);
    field.innerHTML='<option value="">'+(school?'请选择专业':'—')+'</option>'+options(school?.majors||[],choice);
    field.disabled=!school;field.required=!!school;validateSubjects();
  }
  for(const key of ['major','minor']){subjects(key);f[key].onchange=()=>subjects(key);}
  f.subject.onchange=f.minorSubject.onchange=validateSubjects;
  $('openBoard').onclick=()=>$('board').showModal();
  $('closeBoard').onclick=()=>$('board').close();
  const picker=$('atlasPicker'), frame=$('mapFrame');
  function applyPick(key,id,value){
    if(key==='origin'){
      const nation=countries.find(t=>t.id===id);
      if(!nation)return;
      f.origin.value=nation.name;syncOrigin();
    }else{
      const school=schools.find(t=>t.id===id);
      if(!school || (value && !school.majors.includes(value)))return;
      f[key].value=school.college;subjects(key,value);
    }
    dirty=true;picker.close();
    (key==='origin'?f.origin:subjectFor(key)).focus();
  }
  document.querySelectorAll('[data-map]').forEach(btn=>btn.onclick=()=>{
    const key=btn.dataset.map, world=key==='origin';
    picker.dataset.pick=key;
    $('pickerTitle').textContent=world?'五大国 · 选择出身':`六大学院 · 选择${key==='major'?'主修':'辅修'}`;
    $('mapChoices').replaceChildren();
    for(const item of world?countries:schools){
      const b=document.createElement('button');b.textContent=item.college||item.name;
      b.onclick=()=>applyPick(key,item.id,'');$('mapChoices').append(b);
    }
    picker.showModal();frame.src=`map.html?pick=${key}&view=${world?'world2d':'campus'}`;
  });
  $('closeMap').onclick=()=>picker.close();
  picker.onclose=()=>frame.removeAttribute('src');
  window.addEventListener('message',e=>{
    const msg=e.data;
    const sameOrigin=e.origin===location.origin || (location.protocol==='file:' && e.origin==='null');
    if(picker.open && e.source===frame.contentWindow && sameOrigin && msg?.type==='scar-choice' && msg.pick===picker.dataset.pick)applyPick(msg.pick,msg.id,msg.value);
  });
  const weapons=[['special','专属愈痕武器',2],['standard','常规制式武器',3]];
  for(const [key,title,max] of weapons){
    const group=document.createElement('div');
    group.innerHTML=`<h3>${title} · 最多 ${max} 把</h3>
      ${key==='special'?'<p>不一定要随身携带，请避免专业化数据。<br>愈痕武器只能辅助自身能力，不自带新能力。异化类世界伤痕产生的异常物品及衍生物不可作为常驻装备。</p>':''}
      <div></div><button type="button">＋ 添加${title}</button>`;
    const list=group.querySelector('div'),add=group.lastElementChild;list.id=key;
    add.onclick=()=>{
      const row=document.createElement('div');row.className='weapon';
      row.innerHTML=`<label>武器名称<input name="${key}Name" placeholder="选填，可附别名。"></label><label>描述<textarea name="${key}Description" placeholder="外观、原理、效果和使用方式。"></textarea></label><button type="button">移除这把武器</button>`;
      row.querySelector('button').onclick=()=>{row.remove();add.hidden=false;dirty=true;};
      list.append(row);add.hidden=list.children.length>=max;
    };
    $('weapons').append(group);add.click();
  }
  form.querySelectorAll('[data-rule]').forEach(btn=>{
    const key=btn.dataset.rule;
    btn.setAttribute('aria-label',key==='背景'?'查看个人履历注意事项':`查看${key}说明`);
    btn.setAttribute('aria-haspopup','dialog');
    btn.onclick=()=>{
      $('ruleTitle').textContent=key==='背景'?'个人履历 · 注意事项':key;
      $('ruleBody').replaceChildren(...rules[key].map(text=>{
        const p=document.createElement('p');p.textContent=text;return p;
      }));
      $('rules').showModal();$('rules').scrollTop=0;
    };
  });
  function resize(el){
    el.style.height='auto';el.style.height=`${el.scrollHeight+2}px`;
    if(el===f.history)$('wordCount').textContent=`${el.value.replace(/\s/g,'').length} 字`;
  }
  const resizeAll=()=>form.querySelectorAll('textarea:not(:disabled)').forEach(resize);
  requestAnimationFrame(resizeAll);
  window.addEventListener('resize',resizeAll);
  const read=async path=>{
    const res=await fetch(path,{headers:{apikey},cache:'no-store',signal:AbortSignal.timeout(10000)});
    if(!res.ok) throw Error('读取失败');
    return res.json();
  };
  async function load() {
    $('manage').disabled=true;
    const [cloud,squads,members]=await Promise.allSettled([
      read(endpoint+'&select=payload,revision'),read(`${url}/rest/v1/squads?select=id,name&order=sort_order.asc`),
      read(`${url}/rest/v1/characters?select=squad_id,codename,is_captain`)
    ]);
    const row=cloud.value?.[0];
    if(row?.payload?.teams && Array.isArray(row.payload.posts)) { board=row.payload;revision=row.revision; }
    if(squads.value?.length) teams=squads.value.filter(t=>!['sq-faculty','sq-unassigned'].includes(t.id)&&!['教职工','暂无小队'].includes(t.name)).map(t=>{
      const people=members.value?.filter(p=>p.squad_id===t.id);
      return {name:t.name,captain:people?.find(p=>p.is_captain)?.codename,count:people?.length};
    });
    archiveTeams=teams;incomplete=!squads.value||!members.value;refreshDirectory();
    $('boardState').textContent=revision?'':'暂时无法调取最新公告，以下为往期留档。请向招生办确认招募情况。';
    render();$('manage').disabled=false;
  }
  let directory=[],archiveTeams=[],incomplete=false;
  const isFull=team=>team.count>=6;
  const activityLevels=['极低','较低','中等','较高','极高'];
  function activityInfo(meta){
    const value=(meta.activity||'').trim();
    const level=activityLevels.indexOf(value);
    // 旧版允许填写任意文字，保留原文作为简介，不擅自评定等级。
    const note=level<0 && value!=='未更新'?value:'';
    const description=[...new Set([meta.description,note].filter(Boolean))].join('\n');
    return {level,activity:activityLevels[level]||'未更新',description};
  }
  function refreshDirectory(){
    directory=archiveTeams.map(t=>({...t}));
    for(const [name,m] of Object.entries(board.teams)){
      if(!m.manual)continue;
      const match=directory.find(t=>norm(t.name)===norm(name));
      if(match)match.name=name;
      else directory.push({name,manual:true});
    }
    teams=directory.filter(t=>!isFull(t) && !board.teams[t.name]?.hidden);
    $('squadStatus').textContent=(incomplete?'小队名录尚不完整，详情请咨询招生办。':'')+`共 ${teams.length} 支小队 · 近期活动情况由招生办汇总`;
  }
  function teamInfo(t) {
    const post=board.posts.find(p=>p.kind===kinds[0] && p.team===t.name);
    const meta=Object.hasOwn(board.teams,t.name)?board.teams[t.name]:{};
    const status=meta.status || (post?'招募中':'未挂特招');
    return {post,status,...activityInfo(meta),contact:meta.contact||post?.contact,captain:meta.captain||t.captain||'待确认'};
  }
  const contactText=s=>s?`学工号尾号 ${s}`:'请向招生办咨询';
  function choose(name) {
    if(selected!==name) { $('contacted').checked=false;dirty=true; }
    selected=name; $('contacted').setCustomValidity('');
    const t=teams.find(t=>t.name===name);
    if(t){const info=teamInfo(t);$('selection').textContent=`意向：${name}　/　队长：${info.captain}　/　${contactText(info.contact)}`;}
    else $('selection').textContent='请选择意向小队';
    renderTeams();
  }
  function renderTeams() {
    const query=norm($('search').value);
    const list=teams.map(t=>({...t,...teamInfo(t)})).filter(t=>(!$('only').checked||t.status==='招募中') && norm([t.name,t.captain,t.description,t.post?.text,t.contact].join(' ')).includes(query))
      .sort((a,b)=>b.level-a.level || Number(b.status==='招募中')-Number(a.status==='招募中'));
    $('squads').innerHTML=list.map((t,i)=>`<article class="${selected===t.name?'selected':''}"><span class="tag ${t.status==='招募中'?'hot':''}">${esc(t.status)}</span><h3>${esc(t.name)}</h3>
      <p>队长 · ${esc(t.captain)}${t.count==null?'':`　已入档 ${t.count} 人`}<br>近期活跃 · <strong class="activity" data-level="${t.activity}">${t.activity}</strong><br>联系 · ${esc(contactText(t.contact))}</p>
      ${t.description?`<p>${esc(t.description)}</p>`:''}<button type="button" data-team="${i}" ${t.status==='暂停招募'?'disabled':''}>${selected===t.name?'✓ 已选意向':'选为意向小队'}</button></article>`).join('')||'<p>没有匹配的小队，请调整筛选条件。</p>';
    $('squads').querySelectorAll('button').forEach(b=>b.onclick=()=>choose(list[b.dataset.team].name));
  }
  function renderPosts() {
    const posts=board.posts.filter(p=>p.kind!==kinds[0] || !directory.some(t=>isFull(t) && norm(t.name)===norm(p.team)));
    $('filters').innerHTML=['全部',...kinds].map(k=>`<button type="button" aria-pressed="${k===filter}">${k} · ${posts.filter(p=>k==='全部'||p.kind===k).length}</button>`).join('');
    [...$('filters').children].forEach((b,i)=>b.onclick=()=>{filter=['全部',...kinds][i];renderPosts();});
    $('posts').innerHTML=posts.map((p,i)=>{
      if(filter!=='全部'&&p.kind!==filter) return '';
      const team=p.kind===kinds[0] && teams.find(t=>t.name===p.team);
      const active=team && teamInfo(team).status!=='暂停招募';
      return `<article><small>NOTICE ${String(i+1).padStart(2,'0')}　/　${esc(p.kind)}</small><h3>${esc(p.team||p.kind)}</h3><p>${esc(p.text)}</p>${p.contact?`<p class="hot">学工号尾号 · ${esc(p.contact)}</p>`:''}${active?`<button type="button" data-post="${i}">查看小队与联系信息 ↗</button>`:team?'<p>已暂停招募</p>':''}</article>`;
    }).join('')||'<p>本栏暂无公告。</p>';
    $('posts').querySelectorAll('button').forEach(b=>b.onclick=()=>{
      $('board').close();f.mode.value='join';switchMode();$('search').value=posts[b.dataset.post].team;$('only').checked=false;renderTeams();$('team').scrollIntoView();
    });
  }
  function render() {
    if(selected && !teams.some(t=>t.name===selected && teamInfo(t).status!=='暂停招募'))choose('');
    else choose(selected);
    renderPosts();
  }
  function switchMode(){
    requestAnimationFrame(resizeAll);
    for(const mode of ['join','new','solo']) $(mode).hidden=$(mode).disabled=f.mode.value!==mode;
  }
  form.querySelectorAll('[name=mode]').forEach(input=>input.onchange=switchMode);
  $('search').oninput=renderTeams;$('only').onchange=renderTeams;
  $('contacted').oninvalid=e=>{
    if(!e.target.checked)e.target.setCustomValidity('请确认已与所选小队队长进行沟通。');
  };
  $('contacted').onchange=()=>{if(!selected){$('contacted').checked=false;$('selection').textContent='请先选择小队，再确认已联系队长。';}};
  f.rank.onchange=()=>$('rankTip').hidden=f.rank.value!=='NE';
  form.oninput=e=>{
    if(e.target.name)dirty=true;
    if(e.target.tagName==='TEXTAREA')resize(e.target);
    e.target.setCustomValidity('');
    if(e.target===f.subject || e.target===f.minorSubject)validateSubjects();
  };
  window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
  $('image').onchange=async e=>{
    const files=Array.from(e.target.files);if(!files.length)return;
    $('download').disabled=$('image').disabled=true;
    const errors=[];
    try {
      for(const file of files){
        try {
          $('photoInfo').textContent=`正在处理：${file.name}`;
          const pic=await createImageBitmap(file);
          const canvas=document.createElement('canvas'),ratio=Math.min(1,2000/Math.max(pic.width,pic.height));
          canvas.width=Math.max(1,Math.round(pic.width*ratio));canvas.height=Math.max(1,Math.round(pic.height*ratio));
          const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(pic,0,0,canvas.width,canvas.height);pic.close();
          const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.9));
          const image={bytes:new Uint8Array(await blob.arrayBuffer()),width:canvas.width,height:canvas.height};
          images.push(image);dirty=true;
          const card=document.createElement('div');card.innerHTML='<img alt="人设参考图"><br><button type="button">移除</button>';
          const img=card.querySelector('img');img.src=URL.createObjectURL(blob);
          card.querySelector('button').onclick=()=>{
            URL.revokeObjectURL(img.src);images.splice(images.indexOf(image),1);card.remove();dirty=true;
          };
          $('preview').append(card);
        }catch{errors.push(file.name);}
      }
      $('photoInfo').textContent=errors.length?`以下图片无法读取，请转换为 PNG 或 JPG：${errors.join('、')}`:'可继续添加，按当前顺序插入文档。';
    }finally{$('image').value='';$('download').disabled=$('image').disabled=false;}
  };
  form.onsubmit=e=>{
    e.preventDefault();
    const values=Object.fromEntries([...new FormData(form)].map(([key,value])=>[key,value.trim()]));
    const fail=(el,msg)=>{el.setCustomValidity(msg);el.reportValidity();};
    const age=Number(values.age);
    if(!Number.isInteger(age)||age<16||age>50)return fail(f.age,'年龄须为 16 至 50 周岁。');
    for(const el of form.querySelectorAll('input[required]:not(:disabled),textarea[required]:not(:disabled)')) {
      if(el.name && values[el.name].replace(/\s/g,'').length<Math.max(1,el.minLength))return fail(el,'请填写完整，空白不计入字数。');
    }
    validateSubjects();
    if(!f.minorSubject.reportValidity())return;
    if(values.mode==='join' && !selected)return fail($('contacted'),'请先选定小队。');
    if(values.mode==='new'&&directory.some(t=>norm(t.name)===norm(values.newName)))return fail(f.newName,'已有同名小队，请另取队名。');
    const squad=values.mode==='join'?selected:values.mode==='new'?values.newName:'暂无';
    const gear=[];
    for(const [key,title] of weapons){
      for(const row of $(key).children){
        const [name,description]=Array.from(row.querySelectorAll('input,textarea'),el=>el.value.trim());
        if(name||description)gear.push([title,name && (name.startsWith('【')?name:`【${name}】`),description].filter(Boolean).join('\n'));
      }
    }
    const identity=[`主修 ${values.major} · ${values.subject}`,values.minor?`辅修 ${values.minor} · ${values.minorSubject}`:'',values.grade].filter(Boolean).join('　');
    const fields=[
      ['代号',values.code],['出身',values.customOrigin||values.origin],['姓名',values.fullname],['性别',values.gender],['年龄',age+'岁'],['身份',identity],['小队',squad],
      ['性格',values.personality],['外貌',values.looks+(values.scar?'\n疤痕位置：'+values.scar:'')],['衣着',values.clothes],['喜恶',values.likes],
      ['愈痕者认证',values.rank],['普通能力',values.skills],['特殊能力',values.power+'\n'+values.effect],['武器',gear.join('\n\n')],
      ['背景',[values.history,values.reason].filter(Boolean).join('\n')],['备注',values.extra]
    ];
    const a=document.createElement('a');a.href=URL.createObjectURL(window.enrollmentDocument(fields,images,values.placement));
    a.download=`斯卡尔学院人设表-${values.code}-${values.fullname}`.replace(/[\\/:*?"<>|]/g,'_').slice(0,100)+'.docx';
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);dirty=false;$('result').textContent='入学档案已生成。请核对下载的文档，再交至招生办审核。';
  };
  // 公告按条整理，发布前必须由站主确认分类与队伍。
  function parsePosts(raw) {
    const clean=raw.replace(/\r/g,'').replace(/^\s*(?:校园论坛.*招[聘募]墙.*|有意向招募队员.*|[（(]画外音.*)$/gm,'').trim();
    const split=/^\s*\d+[、.．]\s*/m;
    return clean.split(split.test(clean)?split:/\n\s*\n/).map(s=>s.trim()).filter(Boolean).map(text=>{
      const team=editedNames().find(name=>norm(text).includes(norm(name)))||'';
      const kind=/学院快讯|研究院能/.test(text)?kinds[2]:team && !/搭档|伙伴|竹马/.test(text)?kinds[0]:kinds[1];
      const contact=text.match(/(?:尾号|学工?号|QQ)\s*[:：]?\s*(\d{4})(?!\d)/i)?.[1]||'';
      if(contact) text=text.replace(/有意者请?联系(?:学工?号|学工|QQ)?(?:尾号)?\s*[:：]?\s*\d{4}[。！!]?\s*$/i,'').trim();
      return {text,team,kind,contact};
    });
  }
  function addPost(post={kind:kinds[0]}) {
    const row=document.createElement('div');row.className='edit-row';
    row.innerHTML=`<div class="grid"><label>类别<select>${options(kinds,post.kind)}</select></label><label>关联小队<select><option value="">不关联</option>${options([...new Set([...editedNames(),...(post.team?[post.team]:[])])],post.team)}</select></label></div>
      <label>公告正文<textarea required maxlength="4000">${esc(post.text)}</textarea></label><div class="post-contact"><label>联系人学工号尾号<input maxlength="4" pattern="[0-9]{4}" value="${esc(post.contact)}"></label><button type="button">移除本条</button></div>`;
    row.querySelector('button').onclick=()=>row.remove();$('editPosts').append(row);
  }
  const teamRows=()=>[...$('editSquads').children];
  const editedNames=()=>teamRows().map(r=>r.querySelector('.team-name').value.trim()).filter(Boolean);
  function editTab(team){
    $('postPanel').hidden=team;$('teamPanel').hidden=!team;
    $('adminBody').scrollTop=0;
    $('postTab').setAttribute('aria-pressed',!team);$('teamTab').setAttribute('aria-pressed',team);
  }
  $('postTab').onclick=()=>editTab(false);$('teamTab').onclick=()=>editTab(true);
  $('editor').addEventListener('invalid',e=>editTab($('teamPanel').contains(e.target)),true);
  function refreshLinks(oldName,newName){
    for(const post of $('editPosts').children){
      const select=post.querySelectorAll('select')[1];
      const value=select.value===oldName?newName:select.value;
      select.innerHTML='<option value="">不关联</option>'+options([...new Set([...editedNames(),...(value?[value]:[])])],value);
    }
  }
  function teamRow(t,m={}){
    const info=activityInfo(m);
    const row=document.createElement('div');row.className='edit-row';row.dataset.original=t.name;
    row.innerHTML=`<label>${t.manual?'补录小队':'档案小队'}<input class="team-name" required ${t.manual?'':'readonly'} value="${esc(t.name)}"></label>
      <div class="grid"><label>招募状态<select><option value="">跟随特招墙</option>${options(['招募中','暂停招募','可咨询'],m.status)}</select></label>
      <label>近期活跃度<select><option value="">未更新</option>${options(activityLevels,info.activity)}</select></label>
      <label>队长<input placeholder="${esc(t.captain||'可填写未入档的队长')}" value="${esc(m.captain)}"></label>
      <label>联系尾号<input maxlength="4" pattern="[0-9]{4}" placeholder="默认取招募帖" value="${esc(m.contact)}"></label></div>
      <label>队伍简介<textarea placeholder="队伍风格、年级、加入要求等">${esc(info.description)}</textarea></label>
      <label><input type="checkbox" ${m.hidden?'checked':''}>不在入学小队名录展示</label>
      ${t.manual?'<button type="button">移除补录小队</button>':''}`;
    const input=row.querySelector('.team-name');let previous=t.name;
    if(t.manual){
      input.onchange=()=>{
        const name=input.value.trim();
        if(!name||editedNames().filter(n=>norm(n)===norm(name)).length>1){input.value=previous;return alert('请填写不重复的小队名。');}
        refreshLinks(previous,name);previous=name;
      };
      row.querySelector('button').onclick=()=>{
        if(!confirm('移除该补录小队并取消对应特招关联？正式档案不受影响。'))return;
        row.remove();refreshLinks(previous,'');
      };
    }
    $('editSquads').append(row);return row;
  }
  $('addTeam').onclick=()=>{
    const name=$('teamName').value.trim();
    if(!name||editedNames().some(n=>norm(n)===norm(name)))return alert('请填写不重复的小队名。');
    const row=teamRow({name,manual:true});$('teamName').value='';refreshLinks();row.scrollIntoView();
  };
  function showEditor(){
    $('login').hidden=true;$('editor').hidden=false;$('message').textContent='';$('raw').value='';$('teamName').value='';editTab(false);
    $('editSquads').replaceChildren();directory.forEach(t=>teamRow(t,board.teams[t.name]));
    $('editPosts').replaceChildren();board.posts.forEach(addPost);
  }
  let token='';
  function logout(){
    const old=token;token='';
    if(old)fetch(`${url}/auth/v1/logout?scope=local`,{method:'POST',headers:{apikey,Authorization:`Bearer ${old}`}}).catch(()=>{});
  }
  $('manage').onclick=()=>{
    $('message').textContent=revision?'':'特招信息暂时无法同步，请稍后刷新。';
    $('login').hidden=!revision;$('editor').hidden=true;$('admin').showModal();
  };
  $('admin').onclose=()=>{logout();$('login').reset();$('editor').hidden=true;};
  $('cancelEditor').onclick=$('cancelLogin').onclick=$('closeAdmin').onclick=()=>$('admin').close();
  $('login').onsubmit=async e=>{
    e.preventDefault();const btn=$('login').querySelector('button[type=submit]');btn.disabled=true;
    const body=JSON.stringify(Object.fromEntries(new FormData($('login'))));$('login').elements.password.value='';
    $('message').textContent='正在验证…';
    try {
      const headers={apikey,'Content-Type':'application/json'};
      const auth=await fetch(`${url}/auth/v1/token?grant_type=password`,{method:'POST',headers,body,signal:AbortSignal.timeout(15000)});
      if(!auth.ok)throw Error('登录失败，请核对管理员邮箱和密码。');
      const session=await auth.json();if(!$('admin').open)return;
      token=session.access_token;
      const access=await fetch(`${url}/rest/v1/rpc/scar_can_manage_honors`,{method:'POST',headers:{...headers,Authorization:`Bearer ${token}`},body:'{}',signal:AbortSignal.timeout(10000)});
      if(!access.ok || await access.json()!==true)throw Error('当前账号没有特招管理权限。');
      if($('admin').open && token===session.access_token)showEditor();
    } catch(err){logout();$('message').textContent=err.message;}
    finally{btn.disabled=false;}
  };
  $('addPost').onclick=()=>{
    addPost();
    $('editPosts').lastElementChild.querySelector('select').focus();
  };
  $('parse').onclick=()=>{
    const posts=parsePosts($('raw').value);
    if(!posts.length){$('message').textContent='请先粘贴公告。';return;}
    if($('editPosts').children.length&&!confirm('用整理结果替换当前编辑区全部公告？保存后才会公开。'))return;
    $('editPosts').replaceChildren();posts.forEach(addPost);$('raw').value='';$('message').textContent=`已整理 ${posts.length} 条，请核对后再保存。`;
  };
  $('editor').onsubmit=async e=>{
    e.preventDefault(); if(!token)return;
    const message=$('message');
    if($('raw').value.trim()){message.textContent='有未整理的公告，请先整理或清空粘贴区。';return;}
    if($('teamName').value.trim()){editTab(true);message.textContent='请先点击补录小队，或清空待补录的队名。';return;}
    const posts=[];
    for(const row of $('editPosts').children){
      const [kind,team,text,contact]=row.querySelectorAll('select,textarea,input');
      if(!text.value.trim() || kind.value===kinds[0] && !team.value){editTab(false);message.textContent='请填写公告内容，并为小队招募选择关联队伍。';row.scrollIntoView();return;}
      posts.push({kind:kind.value,team:team.value,text:text.value.trim(),contact:contact.value});
    }
    const meta=Object.create(null);
    for(const [name,info] of Object.entries(board.teams))if(!info.manual)meta[name]=info;
    for(const row of teamRows()){
      const [name,status,activity,captain,contact,description,hidden]=row.querySelectorAll('select,input,textarea');
      meta[name.value.trim()]={manual:!name.readOnly,status:status.value,activity:activity.value.trim(),captain:captain.value.trim(),contact:contact.value,description:description.value.trim(),hidden:hidden.checked};
    }
    const payload={posts,teams:meta};
    if(/\d{5,}/.test(JSON.stringify(payload))){message.textContent='请检查长串数字，学工号仅保留四位尾号。';return;}
    if(!posts.length&&!confirm('确定清空公开特招墙？'))return;
    message.textContent='正在保存…';$('editor').inert=true;
    try{
      const res=await fetch(`${endpoint}&revision=eq.${revision}&select=revision`,{method:'PATCH',headers:{apikey,Authorization:`Bearer ${token}`,'Content-Type':'application/json',Prefer:'return=representation'},body:JSON.stringify({payload,revision:revision+1}),signal:AbortSignal.timeout(15000)});
      if(!res.ok)throw Error('保存失败，请核对权限或重新登录。');
      const [saved]=await res.json();if(saved?.revision!==revision+1)throw Error('云端版本已变更或权限失效，未覆盖。请先导出人设，再刷新页面核对。');
      revision=saved.revision;board=payload;filter='全部';refreshDirectory();render();$('admin').close();$('boardState').textContent='特招信息已更新。';
      $('openBoard').textContent='特招墙 ✓';
    }catch(err){message.textContent=err.message;}
    finally{$('editor').inert=false;}
  };
  load();
})();
