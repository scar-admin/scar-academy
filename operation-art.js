// 本地绘制：场景与种子随定稿保存，窗口缩放时复用相同构图。
function paintField(canvas,model){
  const {width:w,height:h}=canvas.getBoundingClientRect();if(!w)return;
  canvas.width=w*2;canvas.height=h*2;const c=canvas.getContext('2d');c.scale(2,2);
  let seed=Number(model.seed)||177;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const scene=chooseScene(model);
  if(scene==='castle')return drawCastle(c,w,h,rand);
  const x=w*.68,y=h*(w<700?.27:.38),r=Math.min(h*.24,w*.13);
  const disk=(a,b,s,col)=>{c.fillStyle=col;c.beginPath();c.arc(a,b,s,0,Math.PI*2);c.fill()};
  const line=(pts,col,size=1,fill=false)=>{c.beginPath();pts.forEach(([a,b])=>c.lineTo(a,b));if(fill){c.fillStyle=col;c.fill()}else{c.strokeStyle=col;c.lineWidth=size;c.stroke()}};
  const sky=c.createRadialGradient(x,y,0,x,y,h*1.2);['#ffdab4','#cc7085','#443960','#172440','#071327'].forEach((v,i)=>sky.addColorStop(i/4,v));c.fillStyle=sky;c.fillRect(0,0,w,h);
  if(scene!=='forest'){
    c.fillStyle='#061b2d';c.fillRect(0,0,w,h);for(let i=0;i<w;i+=28)line([[i,0],[i,h]],'#14384a');for(let i=0;i<h;i+=28)line([[0,i],[w,i]],'#14384a');
    const ax=w<700?w*.5:x,ay=w<700?h*.28:h*.5,ry=w<700?54:h*.36,rx=Math.min(w*.22,210);
    for(let i=1;i<5;i++){c.beginPath();c.arc(ax,ay,ry*i/3,0,Math.PI*2);c.strokeStyle='#1a5264';c.stroke()}
    const lines=teamList(model).filter(t=>t.combat).flatMap(t=>t.pairs.map(([a,b])=>[t.name?t.name+' / '+a:a,b]));
    if(scene==='map')lines.slice(0,10).forEach(([a,b],i,list)=>{const py=ay+ry*(2*i/Math.max(1,list.length-1)-1);line([[ax-rx,py],[ax+rx,py]],'#467583');disk(ax-rx,py,4,'#5ff');disk(ax+rx,py,4,'#ff8981');c.font='bold 11px sans-serif';c.fillStyle='#cbffff';c.textAlign='right';c.fillText(a,ax-rx-9,py+4,w*.19);c.textAlign='left';c.fillStyle='#ffb3a1';c.fillText(b,ax+rx+9,py+4,w*.19)});return;
  }
  for(let i=0;i<550;i++)disk(rand()*w,rand()*h,rand()*1.05,'#ffedd59c');
  c.shadowBlur=36;c.shadowColor='#ffbd86';disk(x,y,r,'#fff0c9');c.shadowBlur=0;
  for(let i=0;i<34;i++){const b=rand()*h*.65,a=x+(rand()-.5)*w;line([[a,b],[a+rand()*w*.35,b+rand()*5],[a-w*.1,b+2]],'#5639583a',1,true)}
  for(let j=0;j<3;j++){
    const base=h*(.55+j*.13);const col=['#574260','#302e50','#111b32'][j];
    for(let a=0;a<w;a+=4){const b=base+Math.sin(a*.017+j)*19+rand()*15;const s=rand()*50;line([[a-14,b+10],[a,b-s],[a+10,b+4],[a+10,h],[a-14,h]],col,1,true)}
  }
  // 远处的塔群与独木桥
  for(const [dx,dy] of [[-.5,.14],[.52,.16],[-.26,-.05],[.28,.02],[0,-.34]]){
    const a=x+dx*r,b=y+dy*r; c.fillStyle='#39273f';c.fillRect(a-7,b,14,h*.65);line([[a-12,b],[a,b-33],[a+11,b]],'#39273f',1,true);c.fillStyle='#ffac70';c.fillRect(a-1,b+6,2,7);
  }
  line([[x-r*2,h*.75],[x,h*.68],[x+r*2,h*.73]],'#090f20',8);
  function thorn(a,b,angle,len,size,n){
    for(let i=0;i<n;i++){
      const u=a+Math.cos(angle)*len,v=b+Math.sin(angle)*len;
      line([[a,b],[u,v]],'#070d1c',size);const side=rand()>.5?1:-1;
      line([[a,b],[a+Math.cos(angle+side)*len*.64,b+Math.sin(angle+side)*len*.64],[u,v]],'#070d1c',1,true);
      if(size>5&&i%3===1)thorn(u,v,angle-side*.82,len*.69,size*.4,5);
      a=u;b=v;angle+=(rand()-.5)*.69;size*=.91;
    }
  }
  for(let i=0;i<14;i++)thorn(i%2?w:w*.33,h*rand()*1.45,i%2?Math.PI+.4:-.55,h*.091,8+rand()*10,8);
  for(let i=0;i<120;i++){const a=w*rand(),b=h*rand();c.save();c.translate(a,b);c.rotate(rand()*3);line([[-3,0],[0,-1],[4,0],[0,1]],'#ff936ac9',1,true);c.restore()}
}

function chooseScene(m){
  if(m.scene!=='auto')return m.scene;
  const words=[m.where,m.stage,m.now,...(m.steps||[]).filter(s=>s[0]==='进行中').flat().slice(1)].join(' ');
  if(/城堡|梦境|小丑|三扇门|三道门/.test(words))return 'castle';
  if(/荆棘|森林|密林|月夜/.test(words))return 'forest';
  return teamList(m).some(t=>t.combat&&t.pairs.length)?'map':'signal';
}
function drawCastle(c,w,h,rand){
  // 固定舞台坐标，手机上将门廊上移，避免遮挡标题。
  const scale=Math.min(h/360,w/610),mobile=w<700;
  const cx=mobile?w*.5:w*.685,cy=mobile?h*.29:h*.49;
  const sky=c.createRadialGradient(cx,cy,0,cx,cy,h*1.28);['#ffcf99','#ce7796','#613c76','#241d49','#0b142c'].forEach((color,i)=>sky.addColorStop(i/4,color));c.fillStyle=sky;c.fillRect(0,0,w,h);
  c.save();c.translate(cx,cy);c.scale(scale,scale);
  function poly(points,color){c.fillStyle=color;c.beginPath();points.forEach(([x,y])=>c.lineTo(x,y));c.closePath();c.fill()}
  function rect(x,y,a,b,color){c.fillStyle=color;c.fillRect(x,y,a,b)}
  function oval(x,y,a,b,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);c.fill()}
  for(let i=0;i<470;i++){const a=rand()*1080-540,b=rand()*300-200;rect(a,b,rand()*2,1.5,'#ffe2bf99')}
  c.shadowColor='#ffad73';c.shadowBlur=45;oval(0,-43,99,99,'#ffe1ae');c.shadowBlur=0;
  for(let i=0;i<22;i++){const x=rand()*800-400,y=rand()*145-120;poly([[x,y],[x+75,y-3],[x+140,y+2],[x-48,y+2]],'#d075931f')}
  function tower(x,y,r,color){
    rect(x-r,y,2*r,205,color);rect(x-r-4,y,2*r+8,5,'#342045');
    poly([[x-r-7,y],[x-5,y-r*2],[x,y-r*3.5],[x+5,y-r*2],[x+r+7,y]],color);
    poly([[x,y-r*3.5],[x+5,y-r*2],[x+r+7,y],[x+4,y]],'#914865');
    rect(x,y-r*3.5-12,1,16,'#341f46');poly([[x,y-r*3.5-12],[x+20,y-r*3.5-7],[x,y-r*3.5-4]],'#af375b');
    for(let i=-1;i<=1;i++)for(let j=0;j<3;j++)rect(x+i*r*.54-1.5,y+10+j*20,3,9,rand()>.26?'#ffbb81':'#693860');
  }
  for(let i=-12;i<=12;i++){const x=i*36;const y=-42+Math.abs(i)*5+rand()*26;rect(x-21,y,42,148,'#53335b');if(i%2===0)tower(x,y-6,11,'#44294f')}
  for(const sign of [-1,1]){tower(sign*212,-20,24,'#301e45');tower(sign*117,-55,20,'#46254b');tower(sign*58,-48,12,'#532c55')}
  tower(0,-75,20,'#47244c');rect(-77,-45,154,135,'#442044');poly([[-87,-42],[0,-90],[87,-42]],'#3a1d42');
  // 彩绘小丑钟徽与双尖帽
  oval(0,-50,35,35,'#efac66');oval(0,-50,32,32,'#301832');
  for(const s of [-1,1]){poly([[0,-67],[s*18,-90],[s*42,-85],[s*52,-60],[s*32,-73],[s*20,-53]],s<0?'#da4963':'#eab058');oval(s*52,-60,4,4,'#ffe595')}
  oval(0,-48,24,21,'#ffe1ae');for(const s of [-1,1])poly([[s*11,-59],[s*7,-52],[s*11,-45],[s*15,-52]],'#42213e');oval(0,-46,4,4,'#c43e47');c.beginPath();c.moveTo(-15,-44);c.quadraticCurveTo(0,-35,15,-44);c.quadraticCurveTo(0,-23,-15,-44);c.fillStyle='#76223b';c.fill();
  for(const s of [-1,1])for(let i=0;i<21;i++){const x=s*(7+19*i),y=-150+58*Math.sin(i*.145);poly([[x,y],[x+s*18,y+8*Math.cos(i*.145)],[x+s*8,y+22]],['#f9b858','#e85e78','#633b83'][i%3]);oval(x,y,2,2,'#fff6ac')}
  rect(-900,69,1800,410,'#161630');for(let i=-18;i<=18;i++)poly([[0,63],[i*60,235],[i*60+2,235]],'#82517477');
  for(let i=0;i<16;i++){const y=75+i*i;rect(-600,y,1200,1,'#d582b52b')}
  const door=(x,y,k,tint)=>{
    c.save();c.translate(x,y);c.scale(k,k);oval(0,96,42,6,tint+'66');c.shadowColor=tint;c.shadowBlur=27;rect(-33,-3,66,88,tint);oval(0,-3,33,33,tint);c.shadowBlur=0;
    for(const [r,col] of [[30,'#3c1c38'],[27,tint],[25,'#512942']]){rect(-r,-3,r*2,85,col);oval(0,-3,r,r,col)}
    c.save();c.beginPath();c.arc(0,-3,24,Math.PI,2*Math.PI);c.lineTo(24,80);c.lineTo(-24,80);c.clip();
    for(let i=-24;i<24;i+=8)rect(i,-30,7,115,i%16?'#5c2e40':'#703549');
    for(const a of [10,57]){rect(-24,a,48,4,'#311b36');for(let i=-21;i<24;i+=14)oval(i,a+2,1,1,tint)}
    c.restore();poly([[0,-15],[8,-5],[0,5],[-8,-5]],tint);oval(17,34,3.7,3.7,'#ffdf94');c.restore();
  };
  door(-137,-8,.92,'#6fe4ec');door(137,-8,.92,'#ff8abe');door(0,10,1.09,'#ffd278');
  for(const s of [-1,1]){c.beginPath();c.moveTo(0,135);c.quadraticCurveTo(s*34,24,s*73,124);c.strokeStyle='#a6e8fd';c.lineWidth=1.5;c.stroke()}
  oval(0,134,125,14,'#825478');oval(0,131,119,10,'#68b1cf');rect(-6,100,12,32,'#392849');oval(0,103,36,6,'#e5be96');oval(0,100,33,4,'#73d2f0');
  for(let i=0;i<145;i++){const x=rand()*850-425,y=rand()*340-145;oval(x,y,rand()*2,1.2,'#ffdf9dd9')}
  c.restore();
}
