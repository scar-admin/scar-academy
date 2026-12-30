'use strict';
const $=id=>document.getElementById(id), fields=['stage','where','settled','origin','now','next'];
const blank=()=>({format:'scar-field-1',scene:'auto',title:'',moves:[],steps:[],teams:[],seed:177,combat:false,pairs:[],hurt:[],...Object.fromEntries(fields.map(k=>[k,'']))});
let current=blank(),previewing=false,profiles,revision='',online=false;
function node(tag,text,cls){const n=document.createElement(tag);n.textContent=text||'';if(cls)n.className=cls;return n}
async function api(path,data,token){
  if(location.protocol==='file:'&&window.SCAR_LOCAL_PROOF){
    if(path.includes('scar_briefing'))return window.SCAR_LOCAL_PROOF;
    throw Error('离线预览');
  }
  const {url,key}=window.SCAR_DB;
  const res=await fetch(url+path,{method:data?'POST':'GET',headers:{apikey:key,...(token?{Authorization:'Bearer '+token}:{}),...(data?{'Content-Type':'application/json'}:{})},body:data?JSON.stringify(data):undefined,cache:'no-store',signal:AbortSignal.timeout(25000)});
  if(!res.ok&&path.endsWith('scar_flow')){const err=await res.json().catch(()=>({}));throw Error(res.status===404?'请先在 Supabase 执行 action-flow.sql。':err.message||'请检查登录与数据库配置。')}
  if(!res.ok)throw Error(`请求未完成（${res.status}），请检查站主权限、登录有效期与云端配置。`);
  return res.json();
}
function model(raw){
  if(!raw)return blank();let data;try{data=JSON.parse(raw)}catch{}
  if(data?.format!=='scar-field-1')return {...blank(),now:raw};
  const out=blank();for(const k of fields)out[k]=String(data[k]||'');
  for(const [key,n] of [['pairs',4],['hurt',2],['moves',2]]){
    // 旧版简报不含 moves；未提供的列表沿用 blank() 的空数组。
    if(data[key]==null)continue;
    if(!Array.isArray(data[key])||data[key].some(a=>!Array.isArray(a)||a.length!==n||a.some(v=>typeof v!=='string')))throw Error('请核对战况字段。');
    out[key]=data[key];
  }
  out.combat=data.combat===true;out.title=String(data.title||'');
  out.where=out.where.replace(/\s*[｜|]\s*(\d{1,2}\.\d{1,2})\s*主持结算$/,(_,v)=>{out.settled||=v;return ''});
  out.steps=Array.isArray(data.steps)?data.steps.map(a=>[String(a[0]),String(a[1]),String(a[2]||''),String(a[3]||'')]):data.course?[['已完成','此前行动',String(data.course)]]:[];
  out.teams=(data.teams||[]).map(t=>({...team(),...t}));
  out.scene=['auto','castle','map','forest','signal'].includes(data.scene)?data.scene:'signal';out.seed=Number(data.seed)||177;return out;
}
const silhouette='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill="#658197" d="M4 64Q4 49 23 43L24 38Q18 32 18 20C18 1 46 1 46 20Q46 32 40 38L41 43Q60 49 60 64"/></svg>');
function unit(name){
  const box=node('span','','unit'),img=node('img');img.src=silhouette;img.alt='';box.append(img,node('span',name));
  profiles??=api('/rest/v1/characters?select=codename,real_name,image_url,avatar_crop').catch(()=>null);
  profiles.then(async list=>{
    const norm=v=>String(v||'').normalize('NFKC').toLowerCase().replace(/[\s·•.]/g,'');
    const hits=list?.filter(r=>[r.codename,r.real_name].some(v=>v&&norm(v)===norm(name)));
    if(hits?.length!==1||!hits[0].image_url)return;
    const {image_url:url,avatar_crop:crop}=hits[0];if(!/^https:\/\//i.test(url))return;
    const thumb=await ScarAvatar.thumbnail(url,ScarAvatar.stored(crop,url));if(thumb)img.src=thumb;
  }).catch(()=>{});return box;
}
const abnormal=v=>v&&!/^(健康|正常|无伤|无|完好|已恢复|痊愈)$/.test(v.trim());
const badge=v=>node('span',v,'injury'+(/重伤|濒死/.test(v)?' severe':''));
function show(m,title,status){
  current=m;$('title').textContent=m.title||title||'行动报告';$('stamp').textContent=status||'';
  $('phase').textContent=m.stage||'SCAR　//　MISSION LOG';$('location').textContent=[m.where,m.settled?'上轮结算时间 '+m.settled:''].filter(Boolean).join('　｜　');
  $('artLabel').textContent=({map:'交手示意　/　非地理坐标',forest:'DREAMSCAPE　/　梦境投影',castle:'DREAMSCAPE　/　小丑城堡'})[chooseScene(m)]||'';
  paintField($('art'),m);$('content').hidden=!m.combat&&!m.steps.length&&!m.teams.length&&!fields.some(k=>m[k]);
  const story=$('story');story.replaceChildren();
  const block=(label,value,cls)=>{if(value){const p=node('p','',cls);p.append(node('b',label),value);story.append(p)}};
  block('任务起因',m.origin);
  if(m.steps.length){
    const log=node('ol','','log');story.append(node('b','行动经过'),log);
    for(const [state,title,body,summary] of m.steps){const li=node('li','',state==='已完成'?'done':state==='进行中'?'active':'');li.append(node('em',state),node('strong',title));if(summary){const d=node('details');d.append(node('summary',summary),node('div',body));li.append(d)}else li.append(node('div',body));log.append(li)}
  }
  if(m.now||m.next)story.append(node('hr'));block('当前局势',m.now);block('行动建议',m.next,'order');
  const moves=$('moves')||node('section','','intel');if(!moves.id){moves.id='moves';$('content').append(moves)}moves.replaceChildren();moves.hidden=!m.moves?.length;
  if(m.moves?.length){
    const heading=node('h2','本轮已采取行动 ');heading.append(node('small','03 / ACTION'));moves.append(heading);
    for(const [name,text] of m.moves){const item=node('div','','moveRow');item.append(unit(name),node('p',text));moves.append(item)}
    $('content').hidden=false;
  }
  const area=$('battle');area.replaceChildren();const groups=contactGroups(m);
  const split=groups.length>1,visible=split||groups.some(t=>t.pairs.length||t.hurt.length);
  area.hidden=!visible;if(!visible)return;
  if(split||groups[0].pairs.length){const heading=node('h2',split?'分队态势 ':'行动态势 ');heading.append(node('small','02 / CONTACT'));area.append(heading)}
  for(const t of groups){
    if(!split&&!t.hurt.length&&!t.pairs.length)continue;
    const section=node('section','','team');area.append(section);
    if(split&&!t.unassigned){
      const bar=node('div','','heading');section.append(bar);
      bar.append(node('h3',t.name),node('b',t.pairs.length+' 名敌方目标'));
      const members=node('div','','side');for(const name of activeNames(t.members))members.append(unit(name));
      if(members.childElementCount)section.append(members);
      if(t.orders)section.append(node('p',t.orders));
    }
    if(t.hurt.length){
      const wounds=node('div','','side');wounds.append(node('small','我方异常'));
      for(const [name,state] of t.hurt){const p=unit(name);p.append(badge(state));wounds.append(p)}section.append(wounds);
    }
    for(const [names,target,state,threat] of t.pairs){
      const row=node('div','','duel'),a=node('div','','side'),b=node('div',target,'enemy');
      for(const name of activeNames(names))a.append(unit(name));
      if(!a.childElementCount)a.append(node('small','暂时无人应对'));
      if(abnormal(state))b.append(badge(state));
      row.append(a,node('span','VS','vs'),b,node('div',threat,'threat'));section.append(row);
    }
  }
}
async function refreshPublic(force=false){
  if(online||previewing)return;online=true;
  try{
    const d=await api('/rest/v1/rpc/scar_briefing',{});if(previewing)return;
    const rev=JSON.stringify([d?.published,d?.state]);if(!force&&revision===rev)return;
    show(model(d?.report),d?.title,d?'':'暂无已核准简报');revision=rev;
  }catch{if(!previewing){revision='';$('stamp').textContent='通讯中断 · 暂未取得最新简报'}}finally{online=false}
}

new ResizeObserver(()=>paintField($('art'),current)).observe($('art'));
setInterval(()=>{if(!document.hidden)refreshPublic()},60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshPublic()});
// 编辑窗口与公共轮询分离。令牌、对话和候选内容只在内存中保留。
let baseline=null;
let token='',run=null,rows=[],pending=[],seed=177,working=false,latest='',tick=0,dirty=false;
const rpc=(cmd,args={})=>api('/rest/v1/rpc/scar_flow',{cmd,args:{...args,run:run?.id,version:run?.version}},token);
const stamp=t=>new Date(t+28800000).toISOString().slice(0,19).replace('T',' ');
function entry(time,source,body){
  const t=Math.floor(time/1000)*1000,card=typeof source==='string'&&source.trim()&&!/^\d+$/.test(source)?source.trim():'未署名';
  return {time:new Date(t).toISOString(),card,body,key:JSON.stringify([t,card,body.trim()])};
}
function candidates(){const names=$('hosts').value.split(/[、,，]/).map(s=>s.trim());return rows.filter(r=>names.includes(r.card))}
function overview(){
  const notes=candidates(),roles=new Set(rows.map(r=>r.card.normalize('NFKC').match(/^(?:\[[^\]]+\]|【[^】]+】)[^/]+/)?.[0]).filter(Boolean));
  $('stats').textContent=`${run?.state==='recording'?'接收已开启':'已暂停'} · ${roles.size} 个角色署名 · ${notes.length} 条主持候选　${pending.length?'待确认 '+pending.length+' 条':''}`;
  $('listen').textContent=run?.state==='recording'?'暂停接收':'恢复接收';
  $('sources').replaceChildren();
  relationHints(notes);
  for(const m of notes.slice(-6).reverse()){
    const d=node('details'),text=m.body.split('\n').map(l=>l.trim()).filter(l=>l&&!l.startsWith('@')).join(' ');
    d.append(node('summary',stamp(Date.parse(m.time))+'　'+text.slice(0,55)),node('div',m.body));$('sources').append(d);
  }
  if(typeof refreshCutoff==='function')refreshCutoff();
  renderInbox();localSuggestions(notes);renderFlow();
  $('records').replaceChildren();
  for(const m of (pending.length?pending:rows).slice().reverse()){
    const d=node('details');d.append(node('summary',stamp(Date.parse(m.time))+'　'+m.card),node('div',m.body));if(!pending.length)d.append(exclusionButton(m));$('records').append(d);
  }
  $('commit').hidden=$('discard').hidden=!pending.length;
}
function parseRows(id,n){return $(id).value.split('\n').filter(l=>l.trim()).map((l,i)=>{
  const a=l.split(/[|｜]/).map(s=>s.trim());if(id==='pairs'&&!a[0])a[0]='暂时无人应对';if(a.length!==n||!a[0]||!a[1])throw Error(`${id==='hurt'?'我方状态':id==='moveRows'?'本轮行动':'交手关系'}第 ${i+1} 行应有 ${n} 栏，用 ｜ 分隔。`);return a;
})}
function readModel(){
  const m=blank();for(const k of fields)m[k]=$(k).value.trim();m.scene=$('scene').value;m.seed=seed;m.title=$('titleEdit').value.trim();
  try{m.moves=parseRows('moveRows',2)}catch(e){openPane('briefPane');$('moveRows').focus();throw e}
  m.steps=[...$('steps').children].map(el=>[...el.querySelectorAll('select,input,textarea')].map(x=>x.value.trim()));
  if(m.steps.some(a=>!a[1])){openPane('briefPane');[...$('steps').querySelectorAll('header input')].find(i=>!i.value.trim())?.focus();throw Error('请填写行动节点标题。')}
  try{saveTeam()}catch(e){openPane('teamsPane');throw e}m.teams=structuredClone(teams);if(teams.length>1&&(new Set(teams.map(t=>t.name)).size!==teams.length||teams.some(t=>!t.name))){openPane('teamsPane');throw Error('请为每个独立场景填写不同名称。')}m.combat=m.teams.some(t=>t.combat);
  return m;
}
function fill(m){
  $('moveRows').value=(m.moves||[]).map(a=>a.join('｜')).join('\n');
  for(const k of fields)$(k).value=m[k];$('scene').value=m.scene;seed=m.seed;$('titleEdit').value=m.title||run?.title||'';
  $('steps').replaceChildren();m.steps.forEach(addStep);teams=structuredClone(teamList(m));selectTeam(0);dirty=false;
}
function reset(){
  choosingFile=false;resetFlow();clearInterval(tick);
  $('panel').querySelectorAll('details[open]').forEach(d=>d.open=false);chosenNote='';baseline=null;for(const id of ['author','bodyText','sent'])$(id).value='';for(const id of ['inbox','authors','changes'])$(id).replaceChildren();token=latest='';run=null;pending=[];rows=[];fill(blank());$('records').replaceChildren();$('sources').replaceChildren();$('intelHints').replaceChildren();$('choices').replaceChildren();$('stats').textContent=$('notice').textContent='';$('auth').reset();$('panel').hidden=true;$('auth').hidden=false;
  if(previewing){previewing=false;show(blank(),'行动报告','正在刷新…');refreshPublic(true)}
}
async function task(fn,silent=false){
  if(working)return;working=true;const dlg=$('desk');dlg.querySelectorAll('button').forEach(b=>b.disabled=true);
  try{if(!silent)$('notice').textContent='正在处理…';const msg=await fn();if(msg)$('notice').textContent=msg}
  catch(e){$('notice').textContent=e instanceof SyntaxError?'JSON 解析失败，请检查文件格式。':e.message}
  finally{working=false;dlg.querySelectorAll('button').forEach(b=>b.disabled=false)}
}
async function pull(first=false,auto=false){
  const info=await rpc('info');if(run&&info.id!==run.id)throw Error('当前行动已切换，请退出维护重新连接。');
  if(!first&&run.version!==info.version)throw Error('另一台设备更新了进度，请先保留手写修改并重新登录。');
  const prev=run?.report,previousState=run?.state;run=info;
  let after='',cursor=latest;const keys=new Set([...rows,...excluded].map(r=>r.key)),add=[];
  do{
    const page=await rpc('read',{after,since:latest});
    for(const r of page){const m=entry(Date.parse(r.sent_at),r.card,r.body);m.seq=r.seq;m.live=r.seq.startsWith('L:');m.received=r.received;if(!keys.has(m.key)){keys.add(m.key);if(r.removed)excluded.push(m);else add.push(m)}if(!cursor||Date.parse(r.received)>Date.parse(cursor))cursor=r.received}
    after=page.length===100?page.at(-1).seq:'';
  }while(after);
  latest=cursor;rows=rows.concat(add).sort((a,b)=>a.time.localeCompare(b.time));pending=pending.filter(m=>!keys.has(m.key));
  if(first){baseline=info.report;initFlow(info);fill(model(info.draft||info.report));$('sent').value=stamp(Date.now()).replace(' ','T')}if(!auto||add.length||previousState!==run.state)overview();
  if(!first&&prev!==info.report)return '云端定稿已更新，未覆盖本页编辑。请载入当前定稿核对。';
  if(!add.length&&auto)return '';
  return `新增 ${add.length} 条 · ${leftToRead().length} 条待分析。${leftToRead().length?'前往「分析」生成草稿。':'记录已同步。'}`;
}
$('auth').onsubmit=e=>{e.preventDefault();task(async()=>{
  const btn=$('loginSubmitBtn');btn.textContent='验证中...';$('notice').textContent='';
  const password=$('password').value;$('password').value='';
  try{
    token=(await api('/auth/v1/token?grant_type=password',{email:$('email').value.trim(),password})).access_token;
    await pull(true);$('auth').hidden=true;$('panel').hidden=false;openPane('sourcesPane');
    const msg=leftToRead().length?'有 '+leftToRead().length+' 条待分析，前往「分析」生成草稿。':'记录已同步。可直接查看简报，或补录历史。';
    tick=setInterval(()=>{if(!document.hidden&&$('desk').open)task(()=>pull(false,true),true)},60000);return msg;
  }catch(e){reset();throw e}
  finally{btn.textContent='验证并进入'}
},true)};
$('maintain').onclick=()=>{
  if(location.protocol==='file:'&&window.SCAR_LOCAL_PROOF){location.href='operation.html#desk';return}
  $('desk').showModal();
  if(!run)$('email').focus();
};
if(location.hash==='#desk'&&!window.SCAR_LOCAL_PROOF)$('desk').showModal();
// 文件输入框的 cancel 会冒泡到 dialog，不是退出维护的请求。
$('desk').oncancel=e=>{
  if(e.target!==$('desk'))return;
  e.preventDefault();
  if(!choosingFile)$('close').click();
};
$('authCancel').onclick=$('authClose').onclick=$('close').onclick=()=>{
  if(working&&!aiController)return;
  if((aiDraft||dirty||pending.length||$('bodyText').value.trim())&&!confirm('退出将放弃未保存的分析、编辑和待补录记录。已保存的草稿不会丢失，确定退出？'))return;
  $('desk').close();reset();$('maintain').focus({preventScroll:true});
  if(location.hash==='#desk')history.replaceState(null,'',location.pathname+location.search);
};
$('panel').oninput=e=>{if(!['includeMoves','cutoff','useFormation','startAt','files','file','sent','author','bodyText'].includes(e.target.id))dirty=true;if(e.target.id==='combat')toggleCombat()};$('hosts').onchange=()=>{chosenNote='';overview()};
$('sync').onclick=()=>task(()=>pull());$('listen').onclick=()=>task(async()=>{
  const pause=run.state==='recording';if(!confirm(pause?'暂停后的记录需要补录，确认？':'已取得主线群授权并确认开始接收新消息？'))return '已取消';
  await rpc(pause?'pause':'resume');return pull();
});
function loadFile(f,allowBrief){return task(async()=>{
  if(f.size>100*1024*1024)throw Error('文件过大，请按期分开导入。');
  const data=JSON.parse((await f.text()).replace(/^\uFEFF/,''));
  if(allowBrief&&data?.format==='scar-field-1'){
    const incoming=model(JSON.stringify(data));
    if(!confirm('载入简报将替换编辑区。保留已有的历史节点，继续？'))return '已取消';
    const history=[...$('steps').children].map(el=>[...el.querySelectorAll('select,input,textarea')].map(x=>x.value.trim()));
    if(history.length){const names=new Set(history.map(a=>a[1]));incoming.steps=history.concat(incoming.steps.filter(a=>!names.has(a[1])))}
    fill(incoming);dirty=true;openPane('briefPane');return '已载入简报，原有同名节点优先保留，请核对。';
  }
  if(!Array.isArray(data)||!run.start)throw Error('请核对导出格式和本期起始时间。');
  const status=await compareExport(data,f.name);
  if(!pending.length&&leftToRead().length&&!missing.length)openPane('analysisPane');
  return status;
})}
for(const [btn,input] of [['folder','files'],['one','file']]){
  $(btn).onclick=()=>{if(pending.length){$('notice').textContent='请先确认或取消当前批次。';return}choosingFile=true;$(input).click()};
  $(input).oncancel=e=>{e.stopPropagation();choosingFile=false;$('notice').textContent='已取消选择，没有导入文件。'};
  $(input).onchange=()=>{choosingFile=false;if(!$(input).files.length)return;const files=[...$(input).files].filter(f=>/\.json$/i.test(f.name)&&(input==='file'||/^(?:[^/]+\/)?group\/[^/]+$/i.test(f.webkitRelativePath)));$(input).value='';$('choices').replaceChildren();
    if(files.length===1)return loadFile(files[0],input==='file');$('notice').textContent=files.length?'请仅选择已授权主线群':'未找到 group 目录的 JSON。';
    for(const f of files){const b=node('button',f.name);b.onclick=()=>loadFile(f,false);$('choices').append(b)}
  };
}
$('discard').onclick=()=>{clearBatch();pending=[];overview();$('notice').textContent='已取消本批。'};
$('commit').onclick=()=>task(async()=>{
  checkPeriod();if(!pending.length)return;
  if(!confirm(`确认这些记录均来自获授权主线群（含往期）？上传 ${pending.length} 条名片、正文和时间至私有库，不会公开。`))return '已取消';
  let n=0;for(let i=0;i<pending.length;i+=100){$('notice').textContent=`正在补录 ${i} / ${pending.length}，请勿关闭页面…`;n+=await rpc('history',{rows:pending.slice(i,i+100).map(({time,card,body})=>({time,card,body}))})}
  pending=[];batchInfo='';$('bodyText').value='';$('sent').value=stamp(Date.now()).replace(' ','T');latest='';await pull();openPane('analysisPane');return `私有库新增 ${n} 条。请选择整理方式。`;
});
function extract(text){
  const changes=[];
  for(const hit of text.matchAll(/[【［\[]状态变更\s*[·：:]\s*([^】］\]]+)[】］\]]/gu))for(const line of hit[1].split('\n')){
    const m=line.trim().match(/^([^：:·]+)[：:·](.+)$/);if(!m)continue;
    const names=m[1].replace(/\s*ninjya/gi,'忍者').trim(),suffix=names.endsWith('忍者')?'忍者':'';
    for(let name of names.split(/[、，,]/)){name=name.trim();if(suffix&&!name.endsWith(suffix))name+=suffix;changes.push([name,m[2].trim()])}
  }return changes;
}
$('suggest').onclick=()=>task(async()=>{
  const notes=candidates().filter(m=>(!chosenNote||chosenNote===m.key)&&extract(m.body).length);if(!notes.length)return '没有找到明确的主持状态块。';
  const last=notes.at(-1),changes=extract(last.body);saveTeam();const m=teams[active];
  if(!confirm(`最近含状态块的记录：${stamp(Date.parse(last.time))}\n${changes.map(a=>a.join('：')).join('\n')}\n仅更新已列出的匹配对象，未列出者请人工确认阵营。继续？`))return '已取消';
  let count=0;for(const [name,state] of changes){const pair=m.pairs.find(a=>a[1]===name),ally=m.hurt.find(a=>a[0]===name);if(!pair&&!ally)continue;
    const target=pair||ally,i=pair?2:1;const parts=target[i].split(' · ').filter(Boolean);
    target[i]=/强化|增益/.test(state)?[...new Set([...parts,state])].join(' · '):state;count++;
  }
  selectTeam(active);dirty=true;return `已匹配 ${count}/${changes.length} 条变化。未匹配的姓名和阵营请人工核对。`;
});
$('restore').onclick=()=>{if(!dirty||confirm('放弃本次编辑，重新加载已发布内容？')){baseline=run.report;fill(model(run.report))}};
function preview(){const m=readModel();previewing=true;show(m,run.title,'');$('desk').close();window.scrollTo(0,0)}
$('preview').onclick=()=>task(()=>{preview();return '预览未发布。'});
$('draw').onclick=()=>task(()=>{seed=Math.floor(Math.random()*1e8)+1;dirty=true;preview();return '已重绘场景，未发布。'});
$('publish').onclick=()=>task(async()=>{
  checkPeriod();const m=readModel();if(!m.now.trim()){openPane('briefPane');$('now').focus();throw Error('请填写当前局势，或切换到「分析」生成草稿。')}
  const previous=model(run.report);if(previous.steps.length>m.steps.length&&!confirm('行动节点比上次定稿少。确认移除历史节点？'))return '未发布';
  const report=JSON.stringify(m);if(report.length>20000)throw Error('简报超过 20000 字符。');
  if(!confirm('确认已核对伤势、阵营和隐私？将简报、交战信息和本轮行动公开给所有访客。'))return '未发布';
  const info=await rpc('info');if(info.report!==baseline){run.report=info.report;throw Error('定稿已在其他窗口变更，请先载入当前定稿并重新核对。')}
  await persist('publish',report);baseline=run.report=report;dirty=false;previewing=false;await refreshPublic(true);return '已发布。';
});
$('hide').onclick=()=>task(async()=>{if(!confirm('确认撤下当前公开简报？'))return '已取消';run.version=await rpc('hide');baseline=run.report=null;previewing=false;await refreshPublic(true);return '已撤下。'});

// 只在主持候选段内，把 @ 的对象和同段敌方称呼配对。提示不自动发布。
function relationHints(notes){
  const root=$('intelHints');root.replaceChildren();
  const recent=notes.slice(-6),links=new Map();
  if(teams.length>1){root.append(node('p','分队模式：请核对所属场景后手动录入交手关系。'));return}
  for(const m of recent){
    let actors=[];
    for(const line of m.body.normalize('NFKC').split('\n')){
      if(line.trim().startsWith('@')){
        actors=[...line.matchAll(/@(?:【([^】]+)】|\[([^\]]+)\])/g)].map(a=>a[1]||a[2]);continue;
      }
      if(!actors.length||line.includes('状态变更'))continue;
      const target=line.match(/(医生|披萨|火锅|鬼火|音乐)\s*[·・]?\s*(?:ninjya|忍者)/i)?.[1];
      if(target){links.set(target+'忍者',actors);actors=[]}
    }
  }
  if(!links.size)return;
  root.append(node('p','交手候选 · 根据主持点名与同段称呼推测，支援者和多目标请人工核对。'));
  for(const [target,actors] of links){
    const b=node('button',actors.join('、')+' → '+target+'　＋');
    b.onclick=()=>{if($('pairs').value.split('\n').some(line=>line.split(/[｜|]/)[1]?.trim()===target)){$('notice').textContent='该敌方已列入战况，请直接编辑对应行。';return}
      $('pairs').value=[$('pairs').value.trim(),`${actors.join('、')}｜${target}｜｜`].filter(Boolean).join('\n');$('combat').checked=true;dirty=true;b.remove()};root.append(b);
  }
}

function team(){return {name:'',members:'',orders:'',combat:false,hurt:[],pairs:[]}}
function teamList(m){return m.teams.length?m.teams:[{...team(),combat:m.combat,hurt:m.hurt,pairs:m.pairs}]}
// 兼容旧报告：障碍物不是交战单位。不要按关键词子串误删「荆棘守卫」等角色。
function sceneryTarget(target){
  const name=target.normalize('NFKC').replace(/[\s「」“”【】]/g,'');
  return /^(?:残余的?|剩余的?|前方的?|拦路的?|大片的?|茂密的?|巨大的?|黑色的?)?(?:荆棘(?:丛|林|墙|藤蔓|屏障|障碍)?|藤蔓丛|灌木丛|路障|障碍物|石墙|铁门|木门|封锁线|碎石堆|瓦砾堆|陷阱|环境障碍)(?:\(.*\))?$/.test(name);
}
function defeatedState(state){
  return /^(?:(?:已|被|全部|全员|均|已被|全部被|已全部|已全数|全数|全部已|遭到|已遭|确认|全部已被|均已被)\s*)*(?:死亡|阵亡|击败|消灭|击杀|歼灭|全灭|战死|身亡|退场|撤离|脱离战斗|战斗结束)/.test(state.trim())||/^(?:已)?(?:无|没有)存活/.test(state.trim());
}
function activeNames(raw){return [...new Set(splitNames(raw).filter(n=>!/^(?:待确认|待核对|未知|不明|暂无|无|无人|暂时无人应对|无人应对|暂未应对|暂无应对|无人接战|无人交战|待分配|不详|暂无对手|暂无人员|未接战|未确认|待定|全员|小队|我方|全体成员|—|-)$/.test(n)))]}
function contactGroups(m){
  const all=teamList(m),groups=all.filter(t=>!/^归属待确认/.test(t.name)&&(t.name||t.members||t.combat||t.orders||t.hurt.length));
  const combat=groups.some(t=>t.combat&&(!t.pairs.length||t.pairs.some(a=>!sceneryTarget(a[1])&&!defeatedState(a[2]))));
  const wounds=t=>t.hurt.filter(([n,s])=>activeNames(n).length&&abnormal(s));
  if(!combat)return [{...team(),hurt:all.flatMap(wounds)}];
  const out=groups.map(t=>{
    const targets=new Map();
    if(t.combat)for(const [actors,target,state,detail] of t.pairs){
      const key=target.trim();if(!key||sceneryTarget(key)||!activeNames(key).length)continue;
      if(defeatedState(state)){targets.delete(key);continue}
      const prev=targets.get(key)||['',key,'',''];
      targets.set(key,[activeNames(prev[0]+'、'+actors).join('、')||'暂时无人应对',key,state||prev[2],[...new Set([prev[3],detail].filter(Boolean))].join('；')]);
    }
    return {...t,hurt:wounds(t),pairs:[...targets.values()]};
  });
  const unassigned=all.filter(t=>!groups.includes(t)).flatMap(wounds);
  if(unassigned.length){
    if(out.length===1)out[0].hurt.push(...unassigned);
    else out.push({...team(),unassigned:true,hurt:unassigned});
  }
  return out;
}
function splitNames(raw){return raw.split(/[、，,]/).map(s=>s.trim()).filter(Boolean)}
let teams=[team()],active=0;
function saveTeam(){
  teams[active]={name:$('teamName').value.trim(),members:$('members').value.trim(),orders:$('orders').value.trim(),combat:$('combat').checked,hurt:parseRows('hurt',2).filter(a=>abnormal(a[1])),pairs:parseRows('pairs',4)};
}
function selectTeam(i){
  active=i;const t=teams[i];$('teamName').value=t.name;$('members').value=t.members;$('orders').value=t.orders;$('combat').checked=t.combat;toggleCombat();
  for(const k of ['pairs','hurt'])$(k).value=t[k].map(a=>a.join('｜')).join('\n');
  $('tabs').replaceChildren();teams.forEach((g,j)=>{const b=node('button',g.name||`分队 ${j+1}`,i===j?'selected':'');b.onclick=()=>{try{saveTeam();selectTeam(j)}catch(e){$('notice').textContent=e.message}};$('tabs').append(b)});
  $('removeTeam').hidden=teams.length===1;relationHints(candidates());
}
$('addTeam').onclick=()=>task(()=>{saveTeam();teams.push(team());selectTeam(teams.length-1);dirty=true;return '已新建独立分队。'});
$('removeTeam').onclick=()=>{if(teams.length>1&&confirm('仅移除本队及其交战信息？')){teams.splice(active,1);selectTeam(0);dirty=true}};
$('teamName').oninput=()=>{$('tabs').children[active].textContent=$('teamName').value||`分队 ${active+1}`};
function addStep([state,title,body,summary='']){
  const el=node('div','','stepEdit'),head=node('header'),sel=node('select'),label=node('input'),desc=node('textarea');
  for(const s of ['已完成','进行中','待开启'])sel.add(new Option(s,s,false,s===state));label.placeholder='节点名称';label.value=title;desc.placeholder='经过、情报与结果';desc.value=body;
  head.append(sel,label);for(const [text,action] of [['↑',()=>el.previousElementSibling?.before(el)],['↓',()=>el.nextElementSibling?.after(el)],['移除',()=>{if(confirm('从草稿中移除此节点？'))el.remove()}]]){const b=node('button',text);b.onclick=()=>{action();dirty=true};head.append(b)}
  const brief=node('input');brief.placeholder='可选：阶段摘要。填写后仅显示摘要，玩家可展开完整经过';brief.value=summary;
  const fold=node('button','生成折叠摘要');fold.onclick=()=>{brief.value=shorten(desc.value,90);dirty=true};el.append(head,desc,brief,fold);$('steps').append(el);
}
$('append').onclick=()=>{addStep(['进行中','','']);$('steps').lastChild.querySelector('input').focus();dirty=true};
function renderInbox(){
  $('inbox').replaceChildren();
  for(const [live,label] of [[true,'机器人最近接收'],[false,'历史补录 · 最近发言']]){
    const m=rows.filter(r=>!!r.live===live).sort((a,b)=>live?Date.parse(a.received)-Date.parse(b.received):a.time.localeCompare(b.time)).at(-1);
    $('inbox').append(node('b',label),node('div',m?`${stamp(Date.parse(m.time))}　${m.card}${live?'　/　接收 '+stamp(Date.parse(m.received)):''}\n${m.body}`:'暂无记录'));
  }
  $('authors').replaceChildren(...[...new Set([...splitNames($('hosts').value),...rows.map(m=>m.card)])].map(v=>new Option(v,v)));
}
$('pasteOne').onclick=()=>task(()=>{checkPeriod();
  if(pending.length)throw Error('请先处理已有补录。');
  const card=$('author').value.trim(),body=$('bodyText').value.trim(),t=Date.parse($('sent').value+'+08:00');
  if(!card||/^\d+$/.test(card)||!body||!Number.isFinite(t)||t<Date.parse(run.start)||t>Date.now())throw Error('请填写发言人、正文和本期内的原始消息时间。');
  const m=entry(t,card,body);if(rows.some(r=>r.key===m.key))return '同一时间、署名和正文已存在。';
  clearBatch();pending=[m];overview();$('single').open=false;$('commit').focus();return '已加入预览，确认补录后才会写入。';
});
let chosenNote='';
function localSuggestions(notes){
  const root=$('changes');root.replaceChildren();const m=notes.find(a=>a.key===chosenNote)||notes.at(-1);if(!m){root.textContent='暂无主持记录。';return}
  const picker=node('select');picker.setAttribute('aria-label','选择结算记录');picker.add(new Option('跟随最新主持记录',''));
  for(const [i,a] of notes.entries())picker.add(new Option(stamp(Date.parse(a.time))+'　'+a.card+'　'+a.body.trim().slice(0,26),String(i),false,a.key===chosenNote));
  picker.onchange=()=>{chosenNote=notes[picker.value]?.key||'';localSuggestions(notes)};root.append(picker);
  const date=stamp(Date.parse(m.time)).slice(5,10).replace('-','.');
  const lines=storyText(m.body).split('\n').map(s=>s.trim()).filter(l=>l&&!l.startsWith('@')&&!l.includes('状态变更')&&!/\d{6,}/.test(l));
  const candidate=lines.filter(l=>/你们|队伍|众人|敌方|遭遇战|战斗结束|场景|进入|抵达|撤离|扇门/.test(l)).slice(-3).join('\n')||lines.slice(0,2).join('\n');
  root.append(node('p',`${date} · ${m.card}　主持原文摘选，核对后使用\n${candidate}`));
  const btn=(text,fn)=>{const b=node('button',text);b.onclick=()=>{fn();dirty=true};root.append(b)};
  btn('采用结算日期',()=>$('settled').value=date);
  if(candidate){btn('追加到当前局势',()=>{$('now').value=[$('now').value,candidate].filter(Boolean).join('\n')});btn('新增经过节点',()=>addStep(['进行中','行动记录',candidate]))}
  for(const line of lines){const hit=line.match(/^【(行动节点|任务完成|当前局势|行动建议|场景|行动阶段)[：:](.+)】$/);if(!hit)continue;
    const [,kind,value]=hit;btn('采用：'+kind+' · '+value.slice(0,24),()=>{
      if(kind==='行动节点'||kind==='任务完成'){
        const old=[...$('steps').children].find(el=>el.querySelector('input').value===value);
        if(!old)addStep([kind==='任务完成'?'已完成':'进行中',value,'']);else if(kind==='任务完成')old.querySelector('select').value='已完成';
      }else{const dest=({'当前局势':'now','行动建议':'next','场景':'where','行动阶段':'stage'})[kind];if(!$(dest).value||confirm('替换此栏草稿？'))$(dest).value=value}
    });
  }
}
refreshPublic();
