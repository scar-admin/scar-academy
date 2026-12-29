'use strict';
let aiDraft=null,aiController=null;
function clearAI(){
  aiController?.abort();aiDraft=null;$('aiPreview').hidden=true;$('aiText').replaceChildren();
}
const aiSnapshot=()=>JSON.stringify([run.id,run.version,$('hosts').value,readModel()]);
const aiLabels={title:'行动名称',origin:'任务起因',stage:'当前阶段',where:'位置',now:'当前局势',next:'行动建议'};
// 只清理生成稿，不改动主持原文和管理员手写内容。
function parseAI(raw){
  let data;
  try{data=JSON.parse(raw.trim().replace(/^\x60{3}(?:json)?\s*|\s*\x60{3}$/gi,''))}
  catch{throw Error('模型返回的简报格式不完整')}
  function text(v,max,label){
    if(typeof v!=='string')throw Error(label+'不是文字');
    const clean=v.replace(/(?:\d{4}[-.\/年])?(?:0?[1-9]|1[0-2])月(?:0?[1-9]|[12]\d|3[01])日|(?<![\dA-Za-z-])(?:\d{4}[-.\/])?(?:0?[1-9]|1[0-2])[-.\/](?:0?[1-9]|[12]\d|3[01])(?![\dA-Za-z-])|\d{1,2}[:：]\d{2}(?:[:：]\d{2})?/g,'')
      .replace(/【\s*】|\[\s*\]|（\s*）|\(\s*\)/g,'').replace(/^[\s·，、:：—-]+|[\s·—-]+$/gm,'').trim();
    if(/\d{6,}/.test(clean))throw Error(label+'含疑似账号');
    if(clean.length>max)throw Error(label+'过长');
    return clean;
  }
  const out={};
  for(const [k,label] of Object.entries(aiLabels))out[k]=text(data?.[k]??'', ['title','stage','where'].includes(k)?120:1200,label);
  if(!out.now)throw Error('缺少当前局势');
  if(!Array.isArray(data.steps)||data.steps.length>16)throw Error('行动节点列表异常');
  out.steps=data.steps.map((step,i)=>{
    const [state,name,body]=Array.isArray(step)?step:[step?.state,step?.name,step?.body];
    const label='节点 '+(i+1),status=String(state).trim();
    if(!['已完成','进行中','待开启'].includes(status))throw Error(label+'状态不正确');
    const title=text(name,80,label+'标题'),detail=text(body,500,label+'经过');
    if(!title||!detail)throw Error(label+'缺少标题或经过');
    return [status,title,detail,''];
  });
  return out;
}
const aiKey=s=>s.normalize('NFKC').toLowerCase().replace(/[\s，。！？、；：,.!?;:「」“”]/gu,'');
function sameNode(a,b){
  const body=aiKey(a[2]);
  return body===aiKey(b[2])&&(aiKey(a[1])===aiKey(b[1])||body.length>=18);
}
function mergeNodes(list,incoming){
  const rank={'待开启':0,'进行中':1,'已完成':2};
  let duplicates=0;
  for(const step of incoming){
    const old=list.find(a=>sameNode(a,step));
    if(!old){list.push([...step]);continue}
    if(rank[step[0]]>rank[old[0]])old[0]=step[0];
    else duplicates++;
  }
  return duplicates;
}
function showChanges(doc,before,full,notes,duplicates){
  const root=$('aiText'),remaining=before.steps.slice();
  const changes=doc.steps.map(s=>{
    let i=remaining.findIndex(a=>sameNode(a,s));
    if(i<0)i=remaining.findIndex(a=>aiKey(a[1])===aiKey(s[1]));
    const old=i<0?null:remaining.splice(i,1)[0];
    return {s,old,tag:!old?'新增':JSON.stringify(s)===JSON.stringify(old)?'保留':'更新'};
  });
  const count=tag=>changes.filter(c=>c.tag===tag).length;
  const last=notes.at(-1);
  root.append(node('strong','主持记录 '+notes.length+' 条 · 截至 '+displayTime(last.time)),node('p','经过：新增 '+count('新增')+' · 更新 '+count('更新')+' · 保留 '+count('保留')+' · 已过滤重复 '+duplicates+' 条'));
  const source=node('details');source.append(node('summary','核对最新主持原文 · '+last.card),node('p',last.body));root.append(source);
  function block(tag,title,body,old){
    const section=node('section','','aiChange'),head=node('strong',title);
    head.prepend(node('span',tag,'aiTag'+tag));section.append(head,node('p',body||'—'));
    if(old){const d=node('details');d.append(node('summary','查看修改前'),node('p',old));section.append(d)}
    root.append(section);
  }
  for(const [k,label] of Object.entries({now:'当前局势',next:'行动建议',stage:'当前阶段',where:'位置',settled:'上轮结算时间',title:'行动名称',origin:'任务起因'})){
    const same=doc[k]===before[k];block(same?'保留':before[k]?'更新':'新增',label,doc[k],same?'':before[k]);
  }
  root.append(node('strong',full?'重整后的行动经过':'本轮经过变动 · 未变节点已省略'));
  for(const {s,old,tag} of changes){
    if(!full&&tag==='保留')continue;
    block(tag,s[0]+' · '+s[1],[s[2],s[3]?'摘要：'+s[3]:''].filter(Boolean).join('\n'),tag==='更新'?old.join(' · '):'');
  }
  if(remaining.length){const d=node('details');d.append(node('summary','采纳后将移除 '+remaining.length+' 条旧经过 · 展开核对'));for(const s of remaining)d.append(node('p',s.join(' · ')));root.append(d)}
  return changes.map(c=>c.tag);
}
$('aiStop').onclick=()=>aiController?.abort();
$('aiDrop').onclick=()=>{clearAI();$('notice').textContent='已舍弃，进度未变。'};
// 分析是临时提案，未明确采纳时禁止写入或清掉它。
const guardedActions=new Set(['store','preview','publish','draw','restore','hide','clearDraft','switchRun','analyze','cloudNew','cloudAll','cutoff','includeMoves','file','files','folder','one']);
$('desk').addEventListener('click',e=>{
  if(!aiDraft||!guardedActions.has(e.target.closest('button,input,select')?.id))return;
  e.preventDefault();e.stopImmediatePropagation();openPane('analysisPane');
  alert('还有 AI 分析没有确认。请先选择「采纳并保存私有草稿」或「舍弃」，再继续操作。');
  $('aiApply').scrollIntoView({block:'center'});
},true);
$('aiApply').onclick=()=>task(async()=>{
  checkPeriod();const {tags,doc,snapshot,fresh,host,sent,full}=aiDraft;
  if(snapshot!==aiSnapshot())throw Error('简报或记录设置已变更，请重新生成。');
  const selected=$('useFormation')?.checked&&aiDraft.plan;
  const scope=selected?'将使用预览的 '+selected.teams.length+' 组替换原分队与交战信息。':'保留原分队与交战信息。';
  if(!confirm((full?'替换本期简报文字及经过？':'保存本轮增补和状态更新？')+'\n'+scope+'仅保存私有草稿。'))return '未保存';
  const saved=selected?{...doc,teams:selected.teams,combat:selected.teams.some(t=>t.combat),steps:[...doc.steps,...selected.history]}:doc;
  const previous=[processed,lastSent,lastHost,autoValues];
  processed=new Set([...processed,...fresh.map(m=>m.seq)]);lastSent=sent;lastHost=host;autoValues={...(aiDraft.movesOnly?autoValues:{settled:doc.settled}),round:aiDraft.round||autoValues.round};
  try{await persist('save',JSON.stringify(saved))}catch(e){[processed,lastSent,lastHost,autoValues]=previous;throw e}
  fill(saved);
  for(const [i,tag] of tags.entries())if(tag!=='保留')$('steps').children[i].prepend(node('strong',tag,'aiTag'+tag));
  openPane(selected?'teamsPane':'briefPane');return selected?'已保存分队及私有简报，请逐队核对后再发布。':'已保存私有草稿与进度，原分队不变。';
});
