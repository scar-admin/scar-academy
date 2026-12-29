'use strict';
// 时间用于显示；分析去重以数据库记录标识为准，迟到消息也能进入下一轮。
let processed=new Set(),excluded=[],missing=[],batchInfo='',lastHost='',lastSent='',autoValues={};
const localTime=t=>stamp(Date.parse(t)).replace(' ','T');
const displayTime=t=>t?stamp(Date.parse(t)):'暂无';
const leftToRead=()=>rows.filter(r=>!processed.has(r.seq));
function clearBatch(){missing=[];batchInfo=''}
function resetFlow(){
  if($('cutoff')){$('cutoff').replaceChildren();$('includeMoves').checked=false;$('roundHint').textContent='';delete $('cutoff').dataset.manual}
  clearAI();
  clearBatch();processed.clear();excluded=[];lastHost=lastSent='';autoValues={};
  $('hosts').value=$('hosts').defaultValue;
  for(const id of ['diffRows','importSummary','period','marker'])$(id).replaceChildren();
  $('startAt').value='';
}
function initFlow(info){
  $('startAt').value=localTime(info.start);processed=new Set(info.processed||[]);
  lastHost=info.last_host||'';lastSent=info.last_sent||'';
  $('hosts').value=info.hosts||$('hosts').defaultValue;autoValues=info.auto_values||{};
}
function checkPeriod(){if(Date.parse($('startAt').value+'+08:00')!==Date.parse(run.start))throw Error('开始时间变了。请先确认切换新一期，或还原开始时间。')}
function renderFlow(){
  $('period').textContent=`本期：${displayTime(run.start)} → 最新 ${displayTime(rows.at(-1)?.time)}\n已收录 ${rows.length} 条 · 首条 ${displayTime(rows[0]?.time)}`;
  const unread=leftToRead(),late=unread.filter(m=>lastSent&&Date.parse(m.time)<=Date.parse(lastSent));
  $('marker').textContent=`已分析至 ${displayTime(lastSent)}　/　上次主持记录 ${displayTime(lastHost)}\n待分析 ${unread.length} 条，其中较早补录 ${late.length} 条。${dirty?'　有未保存编辑':''}`;
  $('importSummary').textContent=batchInfo;
  $('diffLabel').textContent=`核对撤回 · 缺失候选 ${missing.length} 条 / 已排除 ${excluded.length} 条`;
  const root=$('diffRows');root.replaceChildren(node('p','导出文件缺失不一定代表撤回。仅列文件首尾之间缺失的本期消息。也可在记录预览逐条排除。'));
  for(const m of [...missing,...excluded]){const el=node('div',`${displayTime(m.time)}　${m.card}\n${m.body}\n`);el.append(exclusionButton(m));root.append(el)}
}
function exclusionButton(m){
  const undo=excluded.includes(m),b=node('button',undo?'恢复记录':'排除撤回消息');
  b.onclick=()=>task(async()=>{
    if(!confirm(undo?'恢复此消息并加入下次分析？':'从本期记录及后续分析排除这条消息？重复导入不会恢复它。请另行核对已生成的内容。'))return '已取消';
    run.version=await rpc(undo?'include':'exclude',{ids:[m.seq]});
    processed.delete(m.seq);missing=missing.filter(v=>v!==m);
    if(undo){excluded=excluded.filter(v=>v!==m);rows.push(m);rows.sort((a,b)=>a.time.localeCompare(b.time))}
    else{rows=rows.filter(v=>v!==m);excluded.push(m)}
    lastSent=rows.filter(a=>processed.has(a.seq)).at(-1)?.time||'';lastHost=candidates().filter(a=>processed.has(a.seq)).at(-1)?.time||'';
    chosenNote='';overview();return undo?'已恢复，等待分析。':'已排除。若消息影响已发布内容，请核对草稿再发布。';
  });return b;
}
async function compareExport(data,name){
  checkPeriod();const since=Date.parse(run.start),keys=new Set([...rows,...excluded].map(m=>m.key));
  const fileKeys=new Set(),list=[];let dup=0,bad=0,min=Infinity,max=-Infinity,eligible=0;
  for(const m of data){
    if(!Array.isArray(m?.contents)||!('sender' in m))throw Error('请选择单群导出文件。');
    const t=Date.parse(String(m.time).replace(' ','T')+'+08:00');
    if(!Number.isFinite(t)||stamp(t)!==m.time||t<Date.UTC(1971,0,1)||t>Date.now()){bad++;continue}
    const body=m.contents.filter(a=>a?.[0]==='[文本]'&&typeof a[1]==='string').map(a=>a[1]).join('');if(!body.trim())continue;
    const row=entry(t,m.sender,body);min=Math.min(min,t);max=Math.max(max,t);
    if(t>=since)eligible++;
    if(keys.has(row.key)||fileKeys.has(row.key))dup++;else list.push(row);
    fileKeys.add(row.key);
  }
  const prior=list.filter(r=>Date.parse(r.time)<since);
  if(prior.length){
    const fingerprints=new Set();let after='';
    do{const page=await rpc('older',{after});for(const r of page)fingerprints.add(r.fingerprint);after=page.length===1000?page.at(-1).seq:''}while(after);
    if(fingerprints.size){
      const enc=new TextEncoder();const repeated=new Set();
      for(let i=0;i<prior.length;i+=300)await Promise.all(prior.slice(i,i+300).map(async r=>{
        const bytes=await crypto.subtle.digest('SHA-256',enc.encode(Date.parse(r.time)/1000+':'+r.card+':'+r.body));
        if(fingerprints.has(Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('')))repeated.add(r);
      }));
      dup+=repeated.size;const kept=list.filter(r=>!repeated.has(r));list.length=0;for(const r of kept)list.push(r);
    }
  }
  pending=list.sort((a,b)=>a.time.localeCompare(b.time));
  missing=rows.filter(r=>Date.parse(r.time)>min&&Date.parse(r.time)<max&&!fileKeys.has(r.key));
  batchInfo=`${name} · 全文件 ${data.length} 条，异常时间 ${bad} 条\n${max>=min?stamp(min)+' → '+stamp(max):'没有有效正文'}\n本期正文 ${eligible} 条，已识别重复或排除 ${dup} 条。待核对 ${list.length} 条（含往期 ${list.filter(m=>Date.parse(m.time)<since).length} 条）。\n${list.length?'确认后存入私有库，往期仅归档，库内再次去重。':'无新增，已有记录可直接分析。'}${missing.length?' 请检查撤回候选。':''}`;
  overview();$('choices').replaceChildren();$('diff').open=missing.length>0;
  if(pending.length)$('commit').focus();
  return `${name} · 本期正文 ${eligible} 条。${list.length?'请核对并确认补录。':'无需重复补录。'}`;
}
$('undoStart').onclick=()=>{$('startAt').value=localTime(run.start)};
$('switchRun').onclick=()=>task(async()=>{
  const t=Date.parse($('startAt').value+'+08:00');if(!Number.isFinite(t)||t<Date.UTC(1971,0,1)||t>Date.now())throw Error('请选择有效的开始时间，不能晚于现在。');
  if(t===Date.parse(run.start))return '开始时间未变，继续本期。';
  if(pending.length)throw Error('请先处理待补录批次。');
  if(!confirm(`切换到 ${stamp(t)} 开始的新一期？旧简报将从玩家页撤下，未保存的编辑将清空。私有历史保留，机器人启停状态不变。`))return '未切换';
  await rpc('switch',{start:new Date(t).toISOString()});
  resetFlow();rows=[];run=null;latest='';chosenNote='';baseline=null;previewing=false;revision='';
  fill(blank());$('choices').replaceChildren();for(const id of ['bodyText','author'])$(id).value='';
  show(blank(),'行动报告','暂无已核准简报');await pull(true);openPane('analysisPane');return '已切换新一期，请选择整理方式。';
});
// 只去掉记录行首的显示时间，不处理剧情编号和正文中的数值。
function storyText(text){
  return text.replace(/^\s*[【\[]?(?:(?:\d{4}[-.\/年])?(?:0?[1-9]|1[0-2])[-.\/月](?:0?[1-9]|[12]\d|3[01])日?(?=\s|[】\]·]|$)\s*)?(?:\d{1,2}:\d{2}(?::\d{2})?)?[】\]]?\s*(?:·\s*)?/gm,match=>/\d/.test(match)?'':match).trim();
}
function shorten(text,max=145){
  const s=text.replace(/\s+/g,' ').trim();if(s.length<=max)return s;
  const clip=s.slice(0,max),end=Math.max(...['。','！','？'].map(mark=>clip.lastIndexOf(mark)));
  return end>20?clip.slice(0,end+1):clip+'…';
}
function excerpt(m){
  const parts=storyText(m.body).split(/\r?\n/).map(s=>s.replace(/@\S+/g,'').trim()).filter(l=>l&&!/^[【［\[—-]|\d{6,}|https?:/.test(l));
  const narrative=parts.filter(l=>/你们|众人|学员|队伍|孩子|突然|出现|进入|抵达|发现|消失|转移|离开|结束|击败/.test(l));
  return shorten((narrative.length?narrative:parts).slice(0,3).join(' '));
}
async function persist(cmd,report){
  checkPeriod();if(report.length>20000)throw Error('简报超过 20000 字符，请精简正文后保存。');
  run.version=await rpc(cmd,{report,processed:[...processed],last_sent:lastSent||null,last_host:lastHost||null,hosts:$('hosts').value,auto_values:autoValues});
  clearAI();run.draft=report;dirty=false;renderFlow();
}
async function analyzeNew(){

  checkPeriod();const fresh=leftToRead();
  if(!fresh.length)return '没有新增消息，原简报和经过保持不变。';
  const doc=readModel(),all=candidates(),notes=all.filter(a=>!processed.has(a.seq));
  if(!all.length)return '没有匹配到主持署名。请先核对主持名单，再分析。';
  const generated={...autoValues},newer=notes.filter(m=>!lastHost||Date.parse(m.time)>=Date.parse(lastHost));
  const set=(k,value)=>{if(value&&(!doc[k]||doc[k]===generated[k])){doc[k]=value;generated[k]=value}};
  const stage=(state,name,text='')=>{
    const prev=doc.steps.find(s=>s[1]===name);
    if(!prev)doc.steps.push([state,name,text,'']);else if(state==='已完成')prev[0]=state;
  };
  const firstPass=!lastHost&&!doc.steps.length;
  if(!lastHost&&notes.length){
    const first=notes[0],opening=notes.slice(0,10).map(m=>storyText(m.body)).join('\n');
    if(doc.title==='新行动')doc.title='';
    set('title',run.title!=='新行动'?run.title:opening.match(/《([^》\n]{2,24})》/)?.[1]||'外勤行动');
    const incident=opening.match(/(?:委托|任务|调查)[^。！？\n]{10,100}/)?.[0];
    set('origin',incident||excerpt(first));
    if(firstPass&&!notes.some(n=>/【行动节点[：:]/.test(n.body)))stage('已完成','行动开始',excerpt(first));
  }
  let encounter=doc.steps.findLast(s=>s[0]==='进行中'&&s[1].startsWith('遭遇战 · '));
  const knownTeams=doc.teams.length===1?doc.teams[0]:null;
  for(const m of newer){
    const day=displayTime(m.time).slice(5,10).replace('-','.');set('settled',day);
    const body=storyText(m.body).normalize('NFKC');
    const markers=[...body.matchAll(/(?:【|\[)(行动名称|任务起因|行动节点|任务完成|当前局势|行动建议|场景|行动阶段|遭遇战|战斗结束|交手)[:·]([^】\]\n]+)[】\]]/g)];
    if(!markers.length){
      const line=body.split('\n').find(l=>/你们.{0,18}(抵达|进入|推开|回到了)|【紧急通知|【通报/.test(l)&&!l.includes('@'));
      if(line&&(!firstPass||doc.steps.length<12))stage('已完成',shorten(line,22),excerpt(m));
    }
    if(!markers.some(a=>a[1]==='当前局势'))set('now',excerpt(m));
    for(const [,kind,value] of markers){
      const v=value.trim();if(!v)continue;
      if(kind==='行动节点'||kind==='任务完成')stage(kind==='任务完成'?'已完成':'进行中',v);
      else if(kind==='遭遇战'||kind==='战斗结束'){
        const start=kind==='遭遇战';stage(start?'进行中':'已完成','遭遇战 · '+v,excerpt(m));set('stage',start?'遭遇战 · '+v:'战斗结束');encounter=doc.steps.find(a=>a[1]==='遭遇战 · '+v);if(knownTeams)knownTeams.combat=start;
      }else if(kind==='交手'&&doc.teams.length===1){
        const pair=v.split('|').map(a=>a.trim());const g=doc.teams[0];if(pair.length===4&&pair[0]&&pair[1]&&!g.pairs.some(a=>a[1]===pair[1])){g.pairs.push(pair);g.combat=true}
      }else set(({'行动名称':'title','任务起因':'origin','当前局势':'now','行动建议':'next','场景':'where','行动阶段':'stage'})[kind],v);
    }
    const states=extract(m.body);
    if(knownTeams&&encounter&&encounter[0]==='进行中'){
      for(const [target] of states){
        if(!target.endsWith('忍者')||knownTeams.pairs.some(a=>a[1]===target))continue;
        knownTeams.pairs.push(['待核对',target,'','']);
      }
    }
    for(const [target,status] of states){
      const hits=doc.teams.flatMap(g=>[...g.pairs.filter(a=>a[1]===target).map(a=>[a,2]),...g.hurt.filter(a=>a[0]===target).map(a=>[a,1])]);
      if(hits.length!==1)continue;const [a,i]=hits[0];a[i]=/强化|增益/.test(status)?[...new Set([...a[i].split(' · ').filter(Boolean),status])].join(' · '):status;
    }
    if(knownTeams?.combat&&knownTeams.pairs.length&&states.length&&knownTeams.pairs.every(a=>/^(死亡|阵亡|已击败)$/.test(a[2]))){
      const text=knownTeams.pairs.map(([who,enemy,state,detail])=>enemy+'：'+state+(who==='待核对'?'':'　/　'+who)+(detail?'　·　此前：'+detail:'')).join('\n');
      if(!encounter){encounter=['进行中','遭遇战 · 现场交锋','',''];doc.steps.push(encounter)}
      encounter[0]='已完成';encounter[2]+='\n'+text;encounter[3]=knownTeams.pairs.length+' 名已列敌方目标均已被击败。';
      knownTeams.combat=false;knownTeams.pairs=[];set('stage','遭遇战结束');
      set('now',encounter[3]+shorten(body.split('\n').filter(l=>/你们发现|崩落|恍惚/.test(l)&&!l.startsWith('@')).slice(0,2).join(' '),145));
      set('next','核对队伍状态与现场变化，确认下一步通行条件。');
    }
  }
  const late=notes.filter(m=>!newer.includes(m));
  if(late.length){$('sources').replaceChildren(...late.map(m=>node('div',displayTime(m.time)+'　'+m.body)));if(!confirm(`有 ${late.length} 条较早的主持补录。为避免覆盖新结算，已列在主持区，不自动改写经过。确认已核对并标记处理？`))return '较早补录尚未确认，进度未前移。'}
  if(!firstPass&&lastHost&&newer.length&&doc.now!==generated.now){
    const extra=excerpt(newer.at(-1));if(extra&&!doc.now.includes(extra))doc.now+='\n'+extra;
  }
  if(!doc.stage)set('stage','调查进行中');
  if(!doc.next)set('next',doc.combat?'确认当前对手和队友状态，等待主持结算。':'核对本轮情报与尚未完成的任务。');
  if(newer.length&&doc.moves.length&&confirm('有新的主持记录，清除上轮待判定行动？'))doc.moves=[];
  const previous=[processed,lastSent,lastHost,autoValues];
  processed=new Set([...processed,...fresh.map(m=>m.seq)]);lastSent=rows.at(-1)?.time||'';lastHost=all.at(-1)?.time||'';autoValues=generated;
  try{await persist('save',JSON.stringify(doc))}catch(e){[processed,lastSent,lastHost,autoValues]=previous;throw e}
  fill(doc);renderFlow();openPane('briefPane');return `已处理 ${fresh.length} 条，主持记录 ${notes.length} 条。草稿与进度已保存，未公开。请核对当前局势、状态与头图。`;
}
$('analyze').onclick=()=>task(analyzeNew);
$('store').onclick=()=>task(async()=>{await persist('save',JSON.stringify(readModel()));return '已保存私有草稿，不改变玩家页。'});
$('jump').onclick=()=>openPane('briefPane');

let choosingFile=false;
function openPane(id){
  for(const pane of $('panel').querySelectorAll('.deskPane'))pane.hidden=pane.id!==id;
  for(const tab of $('deskNav').children){
    if(tab.dataset.pane===id)tab.setAttribute('aria-current','page');else tab.removeAttribute('aria-current');
  }
  $('deskScroll').scrollTop=0;
  if(id==='analysisPane')renderFlow();

}
for(const tab of $('deskNav').children){
  tab.onclick=()=>{openPane(tab.dataset.pane);$('notice').textContent=''};
}
function toggleCombat(){$('combatOptions').hidden=!$('combat').checked}
$('manual').onclick=()=>{
  $('single').open=!$('single').open;
  if($('single').open)$('author').focus();
};
$('single').ontoggle=()=>{$('manual').textContent=$('single').open?'收起单条补录':'粘贴单条'};
$('clearDraft').onclick=()=>task(async()=>{
  checkPeriod();
  if(pending.length)return '请先在「记录」中确认或取消待补录批次。';
  if(!confirm('清空本期私有草稿并重置分析进度？\n将清除已保存和未保存的草稿、行动经过、分队及状态。\n原始戏录、机器人设置和玩家看到的定稿不变。'))return '已取消清空。';
  const next=blank(),report=JSON.stringify(next);
  const version=await rpc('save',{report,processed:[],last_sent:null,last_host:null,hosts:$('hosts').value,auto_values:{}});
  Object.assign(run,{version,draft:report});processed.clear();lastHost=lastSent=chosenNote='';autoValues={};
  clearAI();fill(next);overview();openPane('analysisPane');
  if(previewing){previewing=false;show(blank(),'行动报告','正在恢复公开版…');await refreshPublic(true)}
  return '草稿已清空。可重新分析本期记录，或到「简报」载入已发布版本。';
});
