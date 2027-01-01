'use strict';
// The edge function accepts no chat, instructions, URLs, credentials or model names in the payload.
const roundBody=m=>m.body.replace(/@[【［\[]([^】］\]\s]{1,32})[】］\]][^\s@]*/g,' $1 ').replace(/https?:\/\/\S+|@\S+|[\w.+-]+@[\w.-]+|\d{6,}/gi,' ').trim();
function roundActor(m){
  const n=m.card.normalize('NFKC').match(/^(?:【([^】]+)】|\[([^\]]+)\])/)?.slice(1).find(Boolean)?.trim();
  return n&&n.length<=32&&!/[|｜@\r\n]|\d{6,}/.test(n)?n:'';
}
function refreshCutoff(){
  const pick=$('cutoff');if(!pick)return;
  const list=candidates().filter(roundBody).reverse(),old=pick.dataset.manual?pick.value:(list.length&&autoValues.round?.latest===list[0].seq?autoValues.round.cutoff:'');
  pick.replaceChildren(...list.map(m=>new Option(displayTime(m.time)+' · '+m.body.trim().slice(0,40),m.seq)));
  if(list.some(m=>m.seq===old))pick.value=old;else delete pick.dataset.manual;
  const {players,skipped}=roundInfo();
  const {delta,rebuild}=roundPlan(players,pick.value,autoValues.round);
  $('roundHint').textContent=pick.value?'判定后 '+players.length+' 条角色发言，'+(delta?'续写需分析 '+delta.length+' 条，未涉及的行动保持原文。'+(rebuild.size?'撤回后重新核对：'+[...rebuild].join('、')+'。':''):'整轮逐人核对，保留戏内交流。'+(autoValues.round?.cutoff===pick.value?'旧记录缺少归属，首次需重核本轮。':''))+(skipped?'另有 '+skipped+' 条未识别代号，可手动补填。':''):'请先核对主持署名。';
}
// null 表示无可复用基线（首次、换判定或撤除旧记录），空数组表示没有新增。
function moveDelta(players,cutoff,saved){
  if(saved?.cutoff!==cutoff||!Array.isArray(saved.ids)||!saved.ids.length)return null;
  const current=new Set(players.map(m=>m.seq)),done=new Set(saved.ids);
  if(saved.ids.some(id=>!current.has(id)))return null;
  return players.filter(m=>!done.has(m.seq));
}
// 仅采纳后持久化消息编号和代号，不存原文。旧版没有对应表时先完整核对一次。
function roundPlan(players,cutoff,saved){
  const reset={delta:null,rebuild:new Set()};
  if(!Array.isArray(saved?.owners)||saved.cutoff!==cutoff||!Array.isArray(saved.ids))return reset;
  const owners=new Map(saved.owners),current=new Set(players.map(m=>m.seq));
  if(owners.size!==saved.ids.length||saved.ids.some(id=>!owners.get(id))||players.some(m=>owners.has(m.seq)&&owners.get(m.seq)!==roundActor(m)))return reset;
  const rebuild=new Set(saved.ids.filter(id=>!current.has(id)).map(id=>owners.get(id)));
  return {rebuild,delta:rebuild.size?players.filter(m=>!owners.has(m.seq)||rebuild.has(roundActor(m))):moveDelta(players,cutoff,saved)};
}
function auditedMoves(previous,players,plan,result){
  const {delta,rebuild}=plan,expected=new Set((delta??players).map(roundActor));
  const clear=new Set(rebuild);
  if(!Array.isArray(result.skipped))throw Error('请先部署逐人核对版云函数。');
  for(const [name,reason] of [...result.moves,...result.skipped]){
    if(!expected.delete(name))throw Error('角色重复或不在分析范围，原稿未变。');
  }
  if(expected.size)throw Error('未核对：'+[...expected].join('、')+'。原稿未变。');
  for(const [name,reason] of result.skipped)if(reason==='已明确撤销')clear.add(name);
  const kept=delta?previous.filter(([name])=>!clear.has(name)):[];
  const moves=mergeMoves(kept,result.moves,delta??players);
  const last=new Map(players.map((m,i)=>[roundActor(m),i]));
  return moves.sort(([a],[b])=>(last.get(a)??-1)-(last.get(b)??-1));
}
function mergeMoves(previous,patch,messages){
  // 按每个角色最后一条发言排序，不依赖模型返回顺序。没有行动更新的角色留在原序列。
  const last=new Map(),updates=new Map(patch);
  messages.forEach((m,i)=>last.set(roundActor(m),i));
  if(updates.size!==patch.length||patch.some(([name])=>!last.has(name)))throw Error('行动包含重复或无关角色，未覆盖原稿。');
  const kept=previous.filter(([name])=>!updates.has(name));
  const changed=patch.slice().sort(([a],[b])=>last.get(a)-last.get(b));
  return [...kept,...changed];
}
function roundInfo(){
  const hosts=new Set(candidates()),cutoff=[...hosts].find(m=>m.seq===$('cutoff')?.value);
  const later=cutoff?rows.filter(m=>!hosts.has(m)&&Date.parse(m.time)>Date.parse(cutoff.time)&&roundBody(m)):[];
  const players=later.filter(roundActor);
  return {cutoff,players,skipped:later.length-players.length};
}
function showMoves(doc,before,audit){
  const section=node('section','','aiChange');section.append(node('strong','本轮已采取行动'));
  for(const [name,body] of doc.moves){const item=node('div','','moveRow');item.append(unit(name),node('p',body));section.append(item)}
  if(!doc.moves.length)section.append(node('p',before.moves.length?'本次将清空上轮行动。':'暂无明确行动。'));
  if(before.moves.length){const prev=node('details');prev.append(node('summary','查看原行动'),node('p',before.moves.map(a=>a.join(' · ')).join('\n')));section.append(prev)}
  if(audit){
    const {players,rebuild,result}=audit,groups=new Map(),updated=new Set(result.moves.map(([n])=>n)),skip=new Map(result.skipped);
    for(const m of players){const n=roundActor(m);if(!groups.has(n))groups.set(n,[]);groups.get(n).push(m)}
    const detail=node('details'),active=new Set(doc.moves.map(([n])=>n));
    const count=[...groups.keys()].filter(n=>active.has(n)).length;
    detail.append(node('summary',`查看本轮分析明细 · ${players.length} 条发言 / ${groups.size} 名角色 / ${count} 名有行动`));
    for(const n of new Set([...groups.keys(),...rebuild])){
      const list=groups.get(n)||[],item=node('details');
      const status=!list.length?'全部撤回，移除行动':skip.has(n)?skip.get(n)+(active.has(n)?'，保留原行动':''):rebuild.has(n)?'已重新分析':updated.has(n)?(list.length>1?'已合并':'已提取'):active.has(n)?'保留原文':'无已存行动';
      item.append(node('summary',`${n} · ${list.length} 条 · ${status}`));
      for(const m of list)item.append(node('p',displayTime(m.time)+' · '+m.body));
      detail.append(item);
    }
    section.append(detail);
  }
  $('aiText').prepend(section);
}
if($('cutoff'))$('cutoff').onchange=()=>{$('cutoff').dataset.manual='1';clearAI();refreshCutoff()};
if($('includeMoves'))$('includeMoves').onchange=clearAI;
async function generateCloud(full){
  checkPeriod();
  if(aiDraft)throw Error('已有分析未确认，请先采纳或舍弃。');
  if(pending.length)throw Error('请先处理待补录批次。');
  if(dirty)throw Error('先保存草稿和主持署名，让云端以最新编辑为准。');
  await pull();
  refreshCutoff();
  const notes=candidates().filter(m=>(full||!processed.has(m.seq))&&roundBody(m));
  const {cutoff,players}=roundInfo();players.sort((a,b)=>Date.parse(a.time)-Date.parse(b.time));const include=$('includeMoves').checked;
  if(!cutoff)return '请核对主持署名和本期记录。';
  const round={latest:candidates().filter(roundBody).at(-1)?.seq,cutoff:cutoff.seq,ids:players.map(m=>m.seq).sort(),owners:players.map(m=>[m.seq,roundActor(m)])};
  const planMoves=roundPlan(players,cutoff.seq,full?null:autoValues.round);
  const {delta,rebuild}=planMoves,toSend=delta??players;
  const removing=include&&rebuild.size>0;
  let audit;
  const movesOnly=!notes.length,sendMoves=include&&toSend.length>0;
  const snapshot=aiSnapshot(),doc=readModel(),before=structuredClone(doc),fresh=leftToRead();
  const changedRound=autoValues.round?.cutoff?autoValues.round.cutoff!==round.cutoff:!!lastHost&&Date.parse(cutoff.time)>Date.parse(lastHost);
  if(movesOnly&&!sendMoves){
    if(removing){
      const result={moves:[],skipped:[]};
      doc.moves=auditedMoves(before.moves,players,planMoves,result);
      clearAI();showMoves(doc,before,{players,rebuild,result});$('aiPreview').hidden=false;
      aiDraft={tags:[],doc,snapshot,fresh:[],host:lastHost,sent:lastSent,full:false,round,movesOnly:true};
      return '已预览撤回变更，未调用模型。';
    }
    if((changedRound||include&&!players.length)&&doc.moves.length){
      clearAI();doc.moves=[];showMoves(doc,before);$('aiPreview').hidden=false;
      aiDraft={tags:[],doc,snapshot,fresh:[],host:lastHost,sent:lastSent,full:false,round:{...round,ids:[]},movesOnly:true};return '已预览移除旧行动，未调用模型。';
    }
    return players.length&&!include?'暂无新增主持正文。勾选整理玩家行动可单独更新本轮。':'暂无新增内容，未调用付费服务。';
  }
  if(!full&&lastHost&&notes.some(m=>Date.parse(m.time)<Date.parse(lastHost)))throw Error('有早期补录，请用云端重整本期。');
  const latestNote=notes.at(-1)||cutoff,size=notes.reduce((sum,m)=>sum+m.body.length,0);
  const scope=[sendMoves&&!full?'行动理解背景（所选判定、此前主持记录摘选及已存剧情摘要）':'',!movesOnly?notes.length+' 条主持正文（约 '+size+' 字）':'',!full&&!movesOnly?'已存简报及分队战况':'',sendMoves?(delta?'新增及撤回后需重核的 ':'判定后全部 ')+toSend.length+' 条玩家发言正文及角色代号（含可能的闲聊）'+(delta?'及相关角色已存行动摘要':''):''].filter(Boolean).join('、');
  if(!confirm('请确认群内已授权向 DeepSeek API 发送：'+scope+'。正文可能含私人信息。按用量计费，舍弃也可能计费。\n判定时间 '+displayTime(cutoff.time)+'。'+(movesOnly?'只更新本轮行动。':full?'重整本期文字与经过。':'更新简报。')+'不会自动发布。'))return '已取消，未调用模型。';
  clearAI();aiController=new AbortController();
  $('aiStop').hidden=false;$('aiStop').disabled=false;$('close').disabled=false;
  $('notice').textContent='DeepSeek 正在整理本期主持记录，请勿重复请求…';
  let result;
  try{
    const {url,key}=window.SCAR_DB;
    const res=await fetch(url+'/functions/v1/scar-action-cloud',{method:'POST',redirect:'error',headers:{apikey:key,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({run:run.id,version:run.version,mode:full?'full':'new',count:notes.length,...(sendMoves?{audit:true,cutoff:cutoff.seq,players:players.length,...(!full?{context:true}:{}),...(delta?{delta:delta.length}:{})}:{})}),signal:AbortSignal.any([aiController.signal,AbortSignal.timeout(130000)])});
    result=await res.json().catch(()=>null);
    if(!res.ok)throw Error(result?.error||'请检查云函数是否部署、登录是否过期。');
  }catch(e){
    if(aiController.signal.aborted)return '已停止等待，未保存。已发出的请求可能计费。';
    if(e instanceof TypeError||e.name==='TimeoutError')throw Error('云函数未连接或超时。请检查部署及用量，勿连续重试。');
    throw e;
  }finally{$('aiStop').hidden=true;aiController=null}
  if(snapshot!==aiSnapshot())throw Error('编辑内容已变化，未覆盖。');
  const ids=new Set(result?.ids);
  if(ids.size!==notes.length||notes.some(m=>!ids.has(m.seq)))throw Error('本期记录已变化，请重新核对。');
  if(sendMoves){
    if(!Array.isArray(result.moves)||JSON.stringify(result.playerIds?.slice().sort())!==JSON.stringify(toSend.map(m=>m.seq).sort()))throw Error('本轮发言变化或云函数版本不符，请刷新核对。');
    doc.moves=auditedMoves(before.moves,players,planMoves,result);
    audit={players,rebuild,result};
  }else if(removing){
    const empty={moves:[],skipped:[]};
    doc.moves=auditedMoves(before.moves,players,planMoves,empty);
    audit={players,rebuild,result:empty};
  }else if(changedRound||(full&&!players.length))doc.moves=[];
  if(movesOnly){
    showMoves(doc,before,audit);$('aiPreview').hidden=false;
    if(result.usage)$('aiText').prepend(node('p',`本次 API 用量 · 输入 ${result.usage.input??'—'} / 输出 ${result.usage.output??'—'} tokens`));
    aiDraft={tags:[],doc,snapshot,fresh:toSend,host:lastHost,sent:rows.at(-1).time,full:false,round,movesOnly:true};
    return '仅预览本轮行动，原简报、伤势和战况不变。';
  }
  const output=parseAI(JSON.stringify(result.draft));
  if(full&&(!output.steps.length||!output.title||!output.origin))throw Error('重整结果缺少经过、标题或起因，未覆盖原稿。');
  for(const k of Object.keys(aiLabels)){
    if(!full&&['title','origin'].includes(k)&&doc[k]&&!['新行动','待确认'].includes(doc[k]))continue;
    doc[k]=output[k]||'待确认';
  }
  if(full)doc.steps=[];
  let duplicates=0;
  for(const step of output.steps){
    const matches=doc.steps.filter(s=>aiKey(s[1])===aiKey(step[1]));
    if(!full&&matches.length===1&&!sameNode(matches[0],step)){
      const old=matches[0];
      if(old[0]==='已完成'&&step[0]!=='已完成')throw Error('模型试图重开已完成的节点，请核对后重整。');
      old[0]=step[0];old[2]=[old[2],step[2]].filter(Boolean).join('\n');old[3]='';
    }else duplicates+=mergeNodes(doc.steps,[step]);
  }
  doc.settled=displayTime(cutoff.time).slice(5,10).replace('-','.');
  const tags=showChanges(doc,before,full,notes,duplicates);
  const proof=node('details');proof.append(node('summary','核对当前局势依据 · 主持原文'));
  for(const idx of result.sources||[]){const note=notes.find(m=>m.seq===result.ids[idx-1]);if(note)proof.append(node('p',displayTime(note.time)+'\n'+note.body))}
  if(proof.children.length>1)$('aiText').prepend(proof);
  if(result.usage)$('aiText').prepend(node('p',`本次 API 用量 · 输入 ${result.usage.input??'—'} / 输出 ${result.usage.output??'—'} tokens`));
  const plan=previewFormation(result,doc,notes);
  if(audit||before.moves.length)showMoves(doc,before,audit);
  aiDraft={round:audit||!players.length?round:!changedRound&&autoValues.round?autoValues.round:{...round,ids:[],owners:[]},plan,tags,doc,snapshot,fresh,host:latestNote.time,sent:rows.at(-1).time,full};
  $('aiPreview').hidden=false;
  return '云端预览已生成，请在结果末尾采纳或舍弃。';
}
$('cloudNew').onclick=()=>task(()=>generateCloud(false));
$('cloudAll').onclick=()=>task(()=>generateCloud(true));

// A missing member is not a confirmed departure. Carry injuries by character, not by team.
function planFormation(doc,proposal){
  const next=structuredClone(proposal.teams),warnings=[],history=[];
  const fatalities=new Set();
  const owners=new Map(),unknown=new Set(activeNames(proposal.unknown.join('、')));
  const recovered=new Set(proposal.recovered.map(s=>s.trim())),dead=new Set(proposal.defeated.map(s=>s.trim()).filter(s=>!sceneryTarget(s)));
  const oldHurt=new Map(),oldTargets=new Set();
  for(const t of doc.teams){
    for(const [n,state] of t.hurt)if(abnormal(state))oldHurt.set(n,state);
    for(const [,enemy] of t.pairs)if(!sceneryTarget(enemy))oldTargets.add(enemy);
  }
  for(const t of next){
    t.name=t.name.trim();t.orders=t.orders.trim();
    for(const n of activeNames(t.members)){
      if(owners.has(n))unknown.add(n);else owners.set(n,t);
    }
    for(const [,enemy,state] of t.pairs)if(!sceneryTarget(enemy)&&defeatedState(state)){dead.add(enemy.trim());if(/死亡|阵亡/.test(state))fatalities.add(enemy.trim())}
  }
  for(const t of doc.teams){
    for(const n of [...splitNames(t.members),...t.hurt.map(r=>r[0]),...t.pairs.flatMap(r=>splitNames(r[0]))]){
      if(!owners.has(n)&&activeNames(n).length&&(next.length>1||oldHurt.has(n)))unknown.add(n);
    }
  }
  for(const t of next){
    const local=n=>owners.get(n)===t&&!unknown.has(n);
    const roster=[...owners.keys()].filter(local);t.members=roster.join('、');
    const states=new Map();
    for(const [who,state] of t.hurt){
      const name=who.trim();
      if(!local(name)){if(!owners.has(name)||unknown.has(name)){unknown.add(name);oldHurt.set(name,state.trim())}warnings.push(name+' 的异常归属待核对：'+state);continue}
      if(abnormal(state.trim()))states.set(name,state.trim());
    }
    for(const n of roster){
      if(recovered.has(n)){states.delete(n);continue}
      if(oldHurt.has(n)&&!states.has(n))states.set(n,oldHurt.get(n));
    }
    t.hurt=[...states];
    const pairs=new Map(),hadPairs=t.pairs.length>0;
    for(const [actors,target,state,detail] of t.pairs){
      const enemy=target.trim();if(sceneryTarget(enemy)||dead.has(enemy))continue;
      const names=activeNames(actors).filter(n=>local(n)||next.length===1);
      if(names.length!==activeNames(actors).length)warnings.push(t.name+' 对 '+enemy+' 的交手人待确认');
      const row=pairs.get(enemy)||['',enemy,'',''];
      row[0]=[...new Set([...splitNames(row[0]),...names])].join('、');
      row[2]=state.trim()||row[2];row[3]=detail.trim()||row[3];pairs.set(enemy,row);
    }
    t.pairs=[...pairs.values()];for(const row of t.pairs)row[0]||='暂时无人应对';
    t.combat=t.pairs.length>0||(t.combat&&!hadPairs);
  }
  if(unknown.size){
    warnings.push('下列成员归属不明，已单列，请在发布前核对。');
    let label='归属待确认';while(next.some(t=>t.name===label))label+=' ·';
    next.push({...team(),name:label,members:[...unknown].join('、'),hurt:[...oldHurt].filter(([n])=>unknown.has(n)&&!recovered.has(n))});
  }
  for(const n of recovered)if(oldHurt.has(n))warnings.push(n+'：拟解除 '+oldHurt.get(n)+'，请核实恢复依据。');
  for(const enemy of oldTargets)if(!dead.has(enemy)&&!next.some(t=>t.pairs.some(a=>a[1]===enemy)))warnings.push(enemy+' 不再列为当前对手，未判定死亡。');
  const ended=[...dead].filter(n=>!doc.steps.some(s=>s[0]==='已完成'&&s[2].includes(n)&&/死亡|阵亡|击败|消灭/.test(s[2])));
  if(ended.length)history.push(['已完成','交战结算',ended.map(n=>n+(fatalities.has(n)?'已死亡':'已被击败')).join('；')+'。','']);
  return {teams:next,history,warnings};
}
function previewFormation(result,doc,notes){
  const root=$('aiText'),data=result.formation;
  if(!data?.teams?.length){
    root.prepend(node('p',result.formationWarning?'分队格式异常，本次只更新文字，保留原分队。':'未识别到明确分队变动，保留原分队。'));return null;
  }
  const plan=planFormation(doc,data),box=node('section','','aiChange');
  const label=node('label'),use=node('input');use.type='checkbox';use.id='useFormation';use.checked=true;
  label.append(use,document.createTextNode(' 同时采纳分队方案 · '+plan.teams.length+' 组'));box.append(label);
  if(result.unverified)box.append(node('p','已排除 '+result.unverified+' 条缺乏主持敌对依据或属于环境障碍的交手记录。'));
  const describe=t=>[t.name||'未命名',t.combat?'战斗中':'非战斗',t.members||'成员待确认',t.orders,...t.hurt.map(r=>'异常：'+r.join(' · ')),...t.pairs.map(([a,b,c,d])=>a+' → '+b+' '+c+' '+d)].filter(Boolean).join('\n');
  for(const t of plan.teams)box.append(node('p',describe(t)));
  for(const line of [...plan.warnings,...plan.history.map(h=>'追加经过：'+h[2])])box.append(node('strong',line+'\n'));
  const prev=node('details');prev.append(node('summary','对比原分队'),node('p',doc.teams.map(describe).join('\n\n')));box.append(prev);
  const proof=node('details');proof.append(node('summary','核对分队依据 · 主持原文'));
  for(const i of data.sources){const m=notes.find(n=>n.seq===result.ids[i-1]);if(m)proof.append(node('p',displayTime(m.time)+'\n'+m.body))}
  for(const item of result.enemyProof||[])proof.append(node('p',item.target+' · 主持依据：'+item.quote));
  box.append(proof);root.prepend(box);return plan;
}
