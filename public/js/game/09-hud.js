'use strict';
// ================= HUD + menus, drawn by the game itself (hard-edged bitmap text, bevelled boxes)
const hud=document.getElementById('hud'),hx=hud.getContext('2d');hx.imageSmoothingEnabled=false;
const UFONT='"Trebuchet MS","Trebuchet",sans-serif';
const TC=new Map();
function txt(str,size,c1,c2){str=Ltr(String(str));const key=str+'|'+size+'|'+c1+'|'+c2;let cv=TC.get(key);if(cv)return cv;if(TC.size>500)TC.clear();
  const f='italic bold '+size+'px '+UFONT,ol=size>=30?2:1,sh=size>=16?2:1;
  const a=document.createElement('canvas'),g=a.getContext('2d');g.font=f;
  const w=Math.ceil(g.measureText(str).width+size*.3)+ol*2+sh+2,h=Math.ceil(size*1.32)+ol*2+sh+2;a.width=w;a.height=h;g.font=f;g.textBaseline='top';
  const gr=g.createLinearGradient(0,ol+size*.2,0,ol+size*1.05);gr.addColorStop(0,c1);gr.addColorStop(1,c2||c1);g.fillStyle=gr;g.fillText(str,ol+1,ol+1);
  
  const s=document.createElement('canvas');s.width=w;s.height=h;const sg=s.getContext('2d');sg.drawImage(a,0,0);sg.globalCompositeOperation='source-in';sg.fillStyle='#000';sg.fillRect(0,0,w,h);
  const o=document.createElement('canvas');o.width=w;o.height=h;const og=o.getContext('2d');og.globalAlpha=.6;og.drawImage(s,sh,sh);og.globalAlpha=1;
  for(let dx=-ol;dx<=ol;dx++)for(let dy=-ol;dy<=ol;dy++)if(dx||dy)og.drawImage(s,dx,dy);og.drawImage(a,0,0);
  TC.set(key,o);return o;}
function T(str,x,y,size,c1,c2,al,sc=1,alpha=1){if(alpha<=0)return 0;const cv=txt(str,size,c1,c2),w=Math.round(cv.width*sc),h=Math.round(cv.height*sc);
  const ox=al==='c'?x-w/2:al==='r'?x-w:x;hx.globalAlpha=alpha;hx.drawImage(cv,Math.round(ox),Math.round(y-(h-cv.height)/2),w,h);hx.globalAlpha=1;return w;}
function bevel(x,y,w,h,a=.55,fill='0,0,0'){if(fill==='0,0,0')fill='16,30,84';const r=Math.max(2,Math.min(16,h/2-1,w/2-1)),c=fill.split(',').map(Number);
  if(a>.05){rr(x+2,y+3,w,h,r);hx.fillStyle=`rgba(0,0,20,${Math.min(.5,a*.6)})`;hx.fill();}
  const g=hx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,`rgba(${Math.min(255,c[0]+55)},${Math.min(255,c[1]+55)},${Math.min(255,c[2]+70)},${a})`);g.addColorStop(1,`rgba(${c[0]},${c[1]},${c[2]},${Math.min(1,a+.08)})`);
  rr(x,y,w,h,r);hx.fillStyle=g;hx.fill();
  if(h>14){rr(x+3,y+2,w-6,Math.min(h*.42,24),Math.max(2,r-3));hx.fillStyle=`rgba(255,255,255,${.12*Math.min(1,a+.3)})`;hx.fill();}
  rr(x+1,y+1,w-2,h-2,r);hx.lineWidth=2;hx.strokeStyle=`rgba(255,255,255,${Math.min(.85,a+.25)})`;hx.stroke();}
const GR={y:['#fff6a0','#ff9a00'],w:['#ffffff','#a8b0c4'],c:['#d8ffff','#2a9cff'],g:['#d8ffb8','#28a828'],r:['#ffc0b0','#ff2a10'],p:['#ffd0f0','#ff3d8b'],k:['#d0d0d8','#7c7c88']};
const gradFor=c=>({'#ffe14a':GR.y,'#2ee6ff':GR.c,'#7cff4a':GR.g,'#ff5a3d':GR.r,'#ff3d8b':GR.p,'#6fe7ff':GR.c,'#7fc8ff':GR.c,'#ffffff':GR.w})[c]||GR.y;
const UI={msg:null,combo:null,live:null,results:null,resShow:false,menu:0,sub:null,hintT:0,itemBump:0,rects:[]};
function pop(t,c,small){UI.msg={t,c:c||'#ffe14a',s:small?34:58,age:0,life:small?1.1:1.4};}
function showBonus(a,b,c){UI.combo={lines:[a,b,c||''],t:2.6};UI.live=null;}
function hideCombo(now){if(now){UI.combo=null;UI.live=null;}}
function setLive(s){if(!UI.combo)UI.live={s,t:.3};}
let wwT=0;
function updateHUD(dt){const P=player,S=P.S;
  const k=P.idx,wrong=!ARENA&&RACE.state==='race'&&!P.onSC&&!(P.wideT>0)&&S.grounded&&!S.bailing&&Math.abs(S.speed)>1.5&&(()=>{const h=heading(P);return Math.sin(h)*DX[k]+Math.cos(h)*DZ[k];})()*Math.sign(S.speed)<-.3;
  wwT=wrong?wwT+dt:0;
  if(S.air&&!S.bailing){const{parts}=airParts(S.air,false);if(parts.length)setLive(parts.join(' + '));}}
// menus
function toTitle(){newRace();RACE.state='title';UI.menu=0;UI.sub=null;UI.resShow=false;UI.msg=null;UI.combo=null;}
function menuItems(){const nm=netMenuItems();if(nm)return nm;
  {const fi=frontItems();if(fi)return fi;}
  if(RACE.state==='title'&&UI.sub==='tracks')return UI.trackTab?FY_KEYS.map(k=>[MAPINFO[k].name,()=>{UI.setupMap=k;UI.sub='page:fysetup';UI.menu=6;}]):MAP_KEYS.map(k=>[MAPINFO[k].name,()=>{UI.setupMap=k;UI.sub='page:setup';UI.menu=6;}]);
  if(RACE.state==='title')return UI.sub==='help'?[['BACK',()=>{UI.sub=null;}]]:[['START RACE',()=>{UI.sub='tracks';UI.menu=MAP_KEYS.indexOf(MAPKEY);}],['ONLINE RACE',()=>{UI.sub='online';UI.menu=0;NET.err='';}],['HOW TO PLAY',()=>{UI.sub='help';}],['SOUND: '+(AU.on?'ON':'OFF'),()=>{AU.on=!AU.on;}]];
  if(paused)return[['RESUME',togglePause],[ARENA?'RESTART MATCH':'RESTART RACE',()=>{togglePause();newRace();}],[ARENA?'CHANGE ARENA':'CHANGE TRACK',()=>{togglePause();toTitle();UI.sub='tracks';UI.trackTab=ARENA?1:0;UI.menu=Math.max(0,(ARENA?FY_KEYS:MAP_KEYS).indexOf(MAPKEY));}],['QUIT TO MENU',()=>{togglePause();toTitle();}]];
  if(RACE.state==='done'&&UI.resShow)return ARENA?[['PLAY AGAIN',newRace],['NEXT FIGHTYARD',()=>pickMap(FY_KEYS[(FY_KEYS.indexOf(MAPKEY)+1)%FY_KEYS.length])],['QUIT TO MENU',toTitle]]:[['RACE AGAIN',newRace],['NEXT TRACK',()=>pickMap(MAP_KEYS[(MAP_KEYS.indexOf(MAPKEY)+1)%MAP_KEYS.length])],['QUIT TO MENU',toTitle]];
  return null;}
function menuKey(e){if(UI.loading)return true;if(UI.typing){typeKeyAny(e);return true;}if(UI.confirm){confirmKey(e);return true;}{const fk=frontKey(e);if(fk!==undefined)return fk;}const items=menuItems();if(!items)return false;const c=e.code;
  if(UI.sub==='lobby'&&NET.host&&(c==='ArrowLeft'||c==='KeyA')){netCycleMap(-1);return true;}
  if(UI.sub==='lobby'&&NET.host&&(c==='ArrowRight'||c==='KeyD')){netCycleMap(1);return true;}
  if(UI.sub==='tracks'&&(c==='KeyQ'||c==='KeyE'||c==='ArrowUp'||c==='ArrowDown'||c==='KeyW'||c==='KeyS')){UI.trackTab=UI.trackTab?0:1;UI.menu=0;sfx.tick2();return true;}
  if(UI.sub==='tracks'&&(c==='ArrowLeft'||c==='KeyA')){UI.menu=(UI.menu+items.length-1)%items.length;sfx.tick2();return true;}
  if(UI.sub==='tracks'&&(c==='ArrowRight'||c==='KeyD')){UI.menu=(UI.menu+1)%items.length;sfx.tick2();return true;}
  if(c==='ArrowUp'||c==='KeyW'){UI.menu=(UI.menu+items.length-1)%items.length;sfx.tick2();return true;}
  if(c==='ArrowDown'||c==='KeyS'){UI.menu=(UI.menu+1)%items.length;sfx.tick2();return true;}
  if(c==='KeyK'||c==='Enter'||c==='Space'){audioInit();sfx.got();const it=items[Math.min(UI.menu,items.length-1)];UI.menu=0;it[1]();return true;}
  if(c==='KeyL'||c==='Escape'||c==='Backspace'||c==='KeyP'){if(paused){togglePause();return true;}if(UI.netMenu){UI.netMenu=false;return true;}
    if(UI.sub==='lobby')return true;if(UI.sub==='online'){if(!NET.room)netLeave();UI.sub=null;UI.menu=0;NET.err='';return true;}if(UI.sub){UI.sub=null;UI.menu=0;sfx.tick2();}return true;}
  return RACE.state==='title'||paused||!!UI.netMenu;}
function hudXY(e){const b=hud.getBoundingClientRect();return[(e.clientX-b.left)*800/b.width,(e.clientY-b.top)*600/b.height];}
const hitR=(x,y)=>UI.rects.find(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h);
hud.addEventListener('mousemove',e=>{const r=hitR(...hudXY(e));hud.style.cursor=r?'pointer':'default';if(r&&r.i!=null&&UI.menu!==r.i){UI.menu=r.i;sfx.tick2();}});
hud.addEventListener('click',e=>{const r=hitR(...hudXY(e));if(r&&r.act){audioInit();sfx.got();r.act();return;}if(UI.binding||UI.typing||UI.confirm)return;const items=menuItems();if(!r||!items||r.i==null)return;audioInit();sfx.got();
  const prev=UI.sub,front=frontItems();if(!front)UI.menu=0;items[r.i][1]();if(UI.sub!==prev&&UI.menu>=((menuItems()||[]).length))UI.menu=0;});
function drawMenu(items,y0){items.forEach(([label],i)=>{const y=y0+i*42,sel=i===UI.menu,w=300*(sel?1+Math.sin(clock*6)*.015:1),x=400-w/2;
  rr(x+3,y-2,w,36,18);hx.fillStyle='rgba(0,0,20,.35)';hx.fill();
  const g=hx.createLinearGradient(0,y-5,0,y+31);if(sel){g.addColorStop(0,'#fff3a0');g.addColorStop(1,'#ff9a10');}else{g.addColorStop(0,'rgba(110,170,255,.92)');g.addColorStop(1,'rgba(24,64,180,.92)');}
  rr(x,y-5,w,36,18);hx.fillStyle=g;hx.fill();rr(x+6,y-2,w-12,13,8);hx.fillStyle='rgba(255,255,255,.3)';hx.fill();rr(x+1,y-4,w-2,34,17);hx.lineWidth=2;hx.strokeStyle='#ffffff';hx.stroke();
  T(label,400,y-1,22,...GR.w,'c');UI.rects.push({x:250,y:y-5,w:300,h:36,i});});}

// PS2 button prompts, drawn like the in-game icons of the era
const FACE={x:'#8fb8ff',o:'#ff6f6f',sq:'#ff9ad6',tri:'#5ee8a8'},PILL={L1:'L1',R1:'R1',L2:'L2',R2:'R2',SEL:'SELECT',ST:'START'};
const GC=new Map();
function glyphCanvas(id,s){const key=id+'|'+s;let cv=GC.get(key);if(cv)return cv;
  const pw=PILL[id]?Math.round(s*(.5+PILL[id].length*.4)):s;cv=document.createElement('canvas');cv.width=pw+4;cv.height=s+4;const g=cv.getContext('2d');g.translate(2,2);
  const r=s/2;
  if(FACE[id]||id.startsWith('LS')){
    g.fillStyle='rgba(0,0,0,.6)';g.beginPath();g.arc(r+1,r+1.5,r,0,7);g.fill();
    const bg=g.createLinearGradient(0,0,0,s);bg.addColorStop(0,'#5c5f6e');bg.addColorStop(.5,'#26272f');bg.addColorStop(1,'#101116');
    g.fillStyle=bg;g.beginPath();g.arc(r,r,r-.5,0,7);g.fill();g.lineWidth=1;g.strokeStyle='#05050a';g.stroke();
    g.strokeStyle='rgba(255,255,255,.28)';g.beginPath();g.arc(r,r,r-2,Math.PI*1.1,Math.PI*1.9);g.stroke();}
  if(FACE[id]){const c=FACE[id],lw=Math.max(1.6,s*.12);g.lineCap='round';g.lineJoin='round';
    const path=()=>{g.beginPath();
      if(id==='x'){const d=r*.42;g.moveTo(r-d,r-d);g.lineTo(r+d,r+d);g.moveTo(r+d,r-d);g.lineTo(r-d,r+d);}
      else if(id==='o')g.arc(r,r,r*.44,0,7);
      else if(id==='sq'){const d=r*.4;g.rect(r-d,r-d,d*2,d*2);}
      else{const d=r*.5;g.moveTo(r,r-d);g.lineTo(r+d*.95,r+d*.62);g.lineTo(r-d*.95,r+d*.62);g.closePath();}};
    path();g.lineWidth=lw+2;g.strokeStyle='rgba(0,0,0,.55)';g.stroke();path();g.lineWidth=lw;g.strokeStyle=c;g.stroke();}
  else if(id.startsWith('LS')){
    g.fillStyle='#0b0b10';g.beginPath();g.arc(r,r,r*.62,0,7);g.fill();
    const kg=g.createRadialGradient(r-r*.2,r-r*.25,1,r,r,r*.5);kg.addColorStop(0,'#8a8d9c');kg.addColorStop(1,'#2c2d36');g.fillStyle=kg;g.beginPath();g.arc(r,r,r*.48,0,7);g.fill();
    g.fillStyle='#ffe14a';const tri=(x,y,a)=>{g.save();g.translate(x,y);g.rotate(a);g.beginPath();g.moveTo(s*.11,0);g.lineTo(-s*.07,-s*.09);g.lineTo(-s*.07,s*.09);g.closePath();g.fill();g.restore();};
    if(id!=='LSud'){tri(s*.1,r,Math.PI);tri(s*.9,r,0);}
    if(id!=='LSlr'){tri(r,s*.1,-Math.PI/2);tri(r,s*.9,Math.PI/2);}
    g.fillStyle='#e8ecf6';g.font='bold '+Math.round(s*.36)+'px '+UFONT;g.textAlign='center';g.textBaseline='middle';g.fillText('L',r,r+.5);}
  else{const w=pw,h=s*.78,y=(s-h)/2,rr=h/2;
    const pill=()=>{g.beginPath();g.moveTo(rr,y);g.lineTo(w-rr,y);g.arc(w-rr,y+rr,rr,-Math.PI/2,Math.PI/2);g.lineTo(rr,y+h);g.arc(rr,y+rr,rr,Math.PI/2,Math.PI*1.5);g.closePath();};
    g.save();g.translate(1,1.5);pill();g.fillStyle='rgba(0,0,0,.6)';g.fill();g.restore();
    const bg=g.createLinearGradient(0,y,0,y+h);bg.addColorStop(0,'#6a6d7c');bg.addColorStop(.5,'#2a2b34');bg.addColorStop(1,'#14151b');
    pill();g.fillStyle=bg;g.fill();g.lineWidth=1;g.strokeStyle='#05050a';g.stroke();
    g.fillStyle='#ffffff';g.font='bold '+Math.round(h*(PILL[id].length>2?.5:.62))+'px '+UFONT;g.textAlign='center';g.textBaseline='middle';g.fillText(PILL[id],w/2,s/2+.5);}
  GC.set(key,cv);return cv;}
// text with inline {x} {o} {sq} {tri} {L1} {R1} {L2} {R2} {SEL} {ST} {LS} {LSlr} {LSud} prompts
function rich(str,x,y,size,c1,c2,al,alpha=1){if(alpha===0)return 0;str=Ltr(String(str));
  const gs=Math.round(size*1.45),parts=String(str).split(/(\{\w+\})/).filter(p=>p!=='').map(p=>{const m=p.match(/^\{(\w+)\}$/);
    if(m){const cv=glyphCanvas(m[1],gs);return{g:cv,w:cv.width};}const cv=txt(p,size,c1,c2);return{t:cv,w:cv.width-Math.round(size*.25)};});
  const W=parts.reduce((a,p)=>a+p.w,0);if(alpha<0)return W;let px=al==='c'?x-W/2:al==='r'?x-W:x;px=Math.round(px);
  hx.globalAlpha=alpha;
  for(const p of parts){if(p.g)hx.drawImage(p.g,px,Math.round(y+size*.66-p.g.height/2));else hx.drawImage(p.t,px,Math.round(y));px+=p.w;}
  hx.globalAlpha=1;return W;}
const TIPS=['TAP {x} RIGHT AS THE "1" SHOWS FOR A TURBO START',
  'HOLD {o} AS YOU HIT A KICKER LIP TO BOOST OFF IT',
  'PULL BACK ON {LSud} TO WHEELIE. HOLD IT FOR STUNT CASH',
  'PRESS {L1} {R1} {L2} {R2} IN THE AIR FOR TRICKS. FINISH THEM BEFORE YOU LAND!',
  'STUCK? PRESS {SEL} TO GET BACK ON THE TRACK',
  'TAP {x} AS FAST AS YOU CAN TO SPRINT PAST THE CPU',
  'PRESS {tri} TO FIRE YOUR WEAPON. HOLD {tri} TO USE YOUR BUFF',
  'GOLD CRATES HOLD BUFFS. YOU GET ONE TO THREE EVERY RACE, SO DON\'T MISS THEM',
  'GOT THE THUNDERCLOUD OVER YOU? BUMP INTO ANOTHER RIDER TO PASS IT ON',
  'PLUNGER ON YOUR BIKE? HOP WITH {o} TO SHAKE IT OFF',
  'SHRUNK RIDERS GET SQUASHED IF YOU RIDE INTO THEM',
  'LAND CLEAN FOR A BOOST. TAP {x} THE MOMENT YOU TOUCH DOWN FOR A PERFECT LANDING!',
  'HOLD {LSud} BACK AS YOU FIRE TO SEND A ROCKET, PLUNGER OR BALLOON AT WHOEVER IS BEHIND YOU',
  'EVERY TRACK HAS A RISKY SHORTCUT. LOOK FOR THE SIGN!',
  'EVERY RACE PAYS OUT. SPEND YOUR CASH IN THE BMX BRIEFCASE',
  'GOLD AND PLATINUM ENVELOPES HAVE THE BEST SHOT AT A LEGENDARY WRAP',
  'ROCKET BOOST HAS THREE BURSTS. RAM RIDERS WHILE IT BURNS!',
  'BUBBLE SHIELD BOUNCES ROCKETS BACK. PRESS {tri} AGAIN TO BURST IT',
  'JETPACKS AND HAMSTER BALLS CAN\'T BE HIT BY ANYTHING',
  'FIGHTYARDS: PRESS {R1} ON THE TRACK SCREEN TO PICK AN ARENA AND A GAME MODE',
  'IN A FIGHTYARD, CRASHING COSTS HEALTH. RIDE CLEAN AND LET THE OTHERS CRASH',
  'CAPTURE THE FLAG: YOUR OWN FLAG HAS TO BE HOME BEFORE YOU CAN SCORE'];
const HELP=[['{LSlr}','STEER'],['{LSud}','LEAN  (PULL BACK = WHEELIE, PUSH + {sq} = STOPPIE)'],['{x}','PEDAL  (HOLD = CRUISE, TAP FAST = SPRINT)'],['{sq}','BRAKE / REVERSE'],
  ['{o}','BUNNY HOP  (HOLD TO CHARGE)'],['{tri}','FIRE WEAPON  (HOLD {LSud} TO AIM AHEAD / BEHIND)'],['HOLD {tri}','USE BUFF  (FROM GOLD CRATES)'],['IN THE AIR',''],['{LSlr} {LSud}','SPIN / FLIP'],['{L1}{R1}{L2}{R2}','SUPERMAN / TAILWHIP / BARSPIN / NO-HANDER'],['{x} ON LANDING','PERFECT LANDING = BIG BOOST'],['{SEL}','BACK ON TRACK'],['{ST}','PAUSE']];
// soaked by a water balloon: drips all over the screen
const SOAKB=[];for(let i=0;i<14;i++)SOAKB.push({x:40+Math.random()*720,y:40+Math.random()*460,r:24+Math.random()*46,d:20+Math.random()*80});
function drawSoak(t){const a=clamp(t/1.2,0,1)*.55;hx.save();hx.globalAlpha=a;
  for(const b of SOAKB){const y=b.y+(2.4-t)*b.d*.5;const g=hx.createRadialGradient(b.x-b.r*.3,y-b.r*.3,2,b.x,y,b.r);g.addColorStop(0,'rgba(230,250,255,.9)');g.addColorStop(.6,'rgba(110,200,255,.55)');g.addColorStop(1,'rgba(40,120,220,.2)');
    hx.fillStyle=g;hx.beginPath();hx.arc(b.x,y,b.r,0,7);hx.fill();hx.fillRect(b.x-b.r*.18,y,b.r*.36,b.d*.6);hx.beginPath();hx.arc(b.x,y+b.d*.6,b.r*.22,0,7);hx.fill();}
  hx.restore();}
// title logo: chrome lettering, swoosh, sticker badge, spinning wheel, shine sweep (built once, animated bits drawn per frame)
const LF='"Trebuchet MS","Trebuchet",sans-serif';
let LOGO=null,LOGOM=null,LOGOS=null;
function buildLogo(){const W2=660,H2=240;
  const mk=()=>{const c=document.createElement('canvas');c.width=W2;c.height=H2;return c;};
  LOGO=mk();LOGOM=mk();LOGOS=mk();const g=LOGO.getContext('2d'),gm=LOGOM.getContext('2d');
  // swoosh ribbon + speed lines
  g.save();g.translate(340,132);g.rotate(-.07);
  const rg=g.createLinearGradient(-320,0,320,0);rg.addColorStop(0,'rgba(255,70,0,0)');rg.addColorStop(.16,'#ff4a00');rg.addColorStop(.55,'#ff9a00');rg.addColorStop(.72,'rgba(255,200,0,.85)');rg.addColorStop(.97,'rgba(255,230,0,0)');
  g.fillStyle=rg;g.beginPath();g.moveTo(-320,22);g.quadraticCurveTo(-10,-38,320,-16);g.lineTo(308,22);g.quadraticCurveTo(0,6,-300,52);g.closePath();g.fill();
  
  g.fillStyle='rgba(255,255,255,.8)';for(let i=0;i<5;i++)g.fillRect(-330+i*16,-10+i*10,130-i*18,3);
  g.restore();
  // chrome "Mertra"
  const drawWord=(ctx,mode)=>{ctx.save();ctx.translate(372,158);ctx.transform(1,0,-.16,1,0,0);ctx.font='italic bold 126px '+LF;ctx.textAlign='center';ctx.lineJoin='round';
    if(mode==='mask'){ctx.fillStyle='#fff';ctx.fillText('Mertra',0,0);ctx.restore();return;}
    ctx.lineWidth=20;ctx.strokeStyle='#0a0826';ctx.strokeText('Mertra',0,0);
    ctx.lineWidth=10;ctx.strokeStyle='#f2f6ff';ctx.strokeText('Mertra',0,0);
    ctx.lineWidth=4;ctx.strokeStyle='#26357e';ctx.strokeText('Mertra',0,0);
    const cg=ctx.createLinearGradient(0,-96,0,10);cg.addColorStop(0,'#ffffff');cg.addColorStop(.36,'#cfe2ff');cg.addColorStop(.49,'#6f86c8');cg.addColorStop(.52,'#1c2862');cg.addColorStop(.7,'#7fa6f0');cg.addColorStop(.9,'#dcebff');cg.addColorStop(1,'#ffffff');
    ctx.fillStyle=cg;ctx.fillText('Mertra',0,0);
    const gl=ctx.createLinearGradient(0,-96,0,-44);gl.addColorStop(0,'rgba(255,255,255,.6)');gl.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=gl;ctx.fillText('Mertra',0,0);
    ctx.restore();};
  drawWord(g,'full');drawWord(gm,'mask');
  // red "bmx" sticker
  g.save();g.translate(150,64);g.rotate(-.17);
  const rr=(x,y,w,h,r)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();};
  rr(-74,-32,148,62,12);const bg=g.createLinearGradient(0,-32,0,30);bg.addColorStop(0,'#ff6a5a');bg.addColorStop(.5,'#e8180e');bg.addColorStop(1,'#9a0606');
  g.fillStyle=bg;g.fill();g.lineWidth=6;g.strokeStyle='#0a0826';g.stroke();rr(-68,-26,136,50,8);g.lineWidth=2;g.strokeStyle='rgba(255,255,255,.85)';g.stroke();
  g.font='italic bold 50px '+LF;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=7;g.strokeStyle='#0a0826';g.strokeText('bmx',0,0);g.fillStyle='#ffffff';g.fillText('bmx',0,0);
  g.fillStyle='rgba(255,255,255,.35)';g.fillRect(-66,-24,132,10);
  g.restore();
  // tagline bar
  g.save();g.translate(372,206);g.transform(1,0,-.3,1,0,0);g.fillStyle='#0a0826';g.fillRect(-150,-15,300,30);g.fillStyle='#ffb000';g.fillRect(-150,-15,300,3);g.fillRect(-150,12,300,3);g.restore();
  g.font='italic bold 19px '+LF;g.textAlign='center';g.textBaseline='middle';g.fillStyle='#ffe14a';g.fillText('GRAND PRIX TOUR',372,207);}
function drawWheel(cx,cy,r,a){hx.save();hx.translate(cx,cy);
  hx.strokeStyle='rgba(255,180,0,.35)';hx.lineWidth=5;for(let i=0;i<3;i++){hx.beginPath();hx.arc(0,0,r+9+i*7,Math.PI*.55+i*.1,Math.PI*1.05);hx.stroke();}
  hx.lineWidth=10;hx.strokeStyle='#0a0826';hx.beginPath();hx.arc(0,0,r,0,7);hx.stroke();
  hx.lineWidth=4;hx.strokeStyle='#c9d2e6';hx.beginPath();hx.arc(0,0,r-8,0,7);hx.stroke();
  hx.rotate(a);hx.lineWidth=2;hx.strokeStyle='#e8eefc';for(let i=0;i<12;i++){const t=i*Math.PI/6;hx.beginPath();hx.moveTo(Math.cos(t)*6,Math.sin(t)*6);hx.lineTo(Math.cos(t+.35)*(r-9),Math.sin(t+.35)*(r-9));hx.stroke();}
  hx.fillStyle='#ffd21f';hx.beginPath();hx.arc(0,0,8,0,7);hx.fill();hx.lineWidth=2;hx.strokeStyle='#0a0826';hx.stroke();hx.restore();}
function drawSparkle(x,y,s){if(s<=0)return;hx.save();hx.translate(x,y);hx.fillStyle='rgba(255,255,255,.95)';
  for(const [w,h] of[[s*.18,s],[s,s*.18]]){hx.beginPath();hx.moveTo(0,-h);hx.lineTo(w,0);hx.lineTo(0,h);hx.lineTo(-w,0);hx.closePath();hx.fill();}
  const gr=hx.createRadialGradient(0,0,0,0,0,s*.7);gr.addColorStop(0,'rgba(255,255,255,.8)');gr.addColorStop(1,'rgba(255,255,255,0)');hx.fillStyle=gr;hx.beginPath();hx.arc(0,0,s*.7,0,7);hx.fill();hx.restore();}
function drawLogo(cx,y){if(!LOGO)buildLogo();const x=cx-330,yy=y+Math.round(Math.sin(clock*1.6)*3);
  drawWheel(x+96,yy+150,50,clock*7);
  hx.drawImage(LOGO,x,yy);
  const ph=(clock%3.6)/.85;
  if(ph<1){const sg=LOGOS.getContext('2d');sg.globalCompositeOperation='source-over';sg.clearRect(0,0,660,240);sg.drawImage(LOGOM,0,0);sg.globalCompositeOperation='source-in';
    const bx=-160+ph*900,gr=sg.createLinearGradient(bx,0,bx+90,50);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.5,'rgba(255,255,255,.9)');gr.addColorStop(1,'rgba(255,255,255,0)');
    sg.fillStyle=gr;sg.fillRect(0,0,660,240);hx.drawImage(LOGOS,x,yy);}
  const tw=(clock*1.3)%2.4;drawSparkle(x+585,yy+62,tw<.6?Math.sin(tw/.6*Math.PI)*26:0);
  const tw2=((clock+1.2)*1.3)%2.4;drawSparkle(x+232,yy+86,tw2<.5?Math.sin(tw2/.5*Math.PI)*18:0);}
function drawTitle(){if(UI.sub==='lobby'){hx.fillStyle='rgba(0,0,24,.6)';hx.fillRect(0,0,800,600);drawLobby();drawTyping();return;}
  hx.fillStyle='rgba(0,0,24,.35)';hx.fillRect(0,0,800,600);
  drawLogo(400,22);
  if(UI.sub==='online'){drawOnline();}
  else if(UI.sub==='tracks'){drawTracks();}
  else if(UI.sub==='help'){bevel(100,256,600,290,.8);HELP.forEach(([k,d],i)=>{const y=264+i*18.5;if(!d){T(k,400,y,14,...GR.c,'c');return;}rich(k,262,y,13,...GR.y,'r');rich(d,276,y,13,...GR.w);});
    hx.fillStyle='rgba(214,218,236,.35)';hx.fillRect(120,499,560,1);
    T('PLAYING ON A KEYBOARD?',400,506,11,...GR.k,'c');
    T('SEE SETTINGS > CONTROLS > KEYBOARD BINDINGS FOR THE KEY ON EACH BUTTON',400,523,11,...GR.w,'c');
    drawMenu(menuItems(),558);}
  else{drawMenu(menuItems(),300);if(((clock*2)|0)%2)T('PRESS START',400,462,18,...GR.w,'c');
    const rec=RACE.bestTime<Infinity?'RECORD '+fmt(RACE.bestTime):'NO SAVE DATA';T('MEMORY CARD (PS2) IN SLOT 1  -  '+rec,400,512,11,...GR.k,'c');}
  T(GAME_VERSION,790,580,11,...GR.k,'r');rich(UI.sub==='tracks'?'{LSlr} CHOOSE   {L1}{R1} RACES / FIGHTYARDS   {x} OK   {o} BACK':'{LSud} SELECT   {x} OK   {o} BACK',10,578,11,...GR.k);}
function drawIntro(){const u=clamp(RACE.introT/.35,0,1),x=Math.round((1-u)*-800);
  bevel(x,148,800,98,.62);T((ARENA?'FIGHTYARD  -  ':'ROUND 1  -  ')+MAPINFO[MAPKEY].id,400+x,156,14,...GR.w,'c');T(MAPINFO[MAPKEY].name,400+x,172,44,...GR.y,'c');T(ARENA?FY_MODE_NAME[MATCH.mode]+'  -  '+fmtClock(MATCH.len)+(FY_LIMIT[MATCH.mode]?'  -  FIRST TO '+FY_LIMIT[MATCH.mode]:''):LAPS+' LAPS  -  POWER-UPS '+(SET.items?'ON':'OFF'),400+x,224,13,...GR.w,'c');
  {const tp='TIP:  '+TIPS[((UI.tipN||2)-2+TIPS.length*99)%TIPS.length],tw=rich(tp,0,0,14,...GR.w,'l',-1);bevel(Math.round(400-tw/2-16),258,Math.round(tw+32),32,.55);rich(tp,400,264,14,...GR.w,'c');icon('tip',Math.round(400-tw/2-30),272,50);}rich('{x} SKIP',790,578,11,...GR.k,'r');}
const MAPX=15,MAPY=479;
function drawSpeedo(kmh,spr){const cx=716,cy=514,Rr=64,a0=Math.PI*.75,a1=Math.PI*2.25,mk=70;
  hx.fillStyle='rgba(0,0,0,.55)';hx.beginPath();hx.arc(cx,cy,Rr,0,7);hx.fill();hx.strokeStyle='#d6dae8';hx.lineWidth=2;hx.beginPath();hx.arc(cx,cy,Rr,0,7);hx.stroke();
  for(let k=0;k<=mk;k+=5){const a=a0+(a1-a0)*k/mk,big=k%10===0,r0=big?Rr-12:Rr-7;hx.strokeStyle=k>=50?'#ff4a28':'#ffffff';hx.lineWidth=big?2:1;
    hx.beginPath();hx.moveTo(cx+Math.cos(a)*r0,cy+Math.sin(a)*r0);hx.lineTo(cx+Math.cos(a)*(Rr-3),cy+Math.sin(a)*(Rr-3));hx.stroke();
    if(k%20===0)T(String(k),cx+Math.cos(a)*(Rr-23),cy+Math.sin(a)*(Rr-23)-7,11,...GR.w,'c');}
  const a=a0+(a1-a0)*clamp(kmh/mk,0,1.04);hx.strokeStyle='#ff2a10';hx.lineWidth=3;hx.beginPath();hx.moveTo(cx-Math.cos(a)*9,cy-Math.sin(a)*9);hx.lineTo(cx+Math.cos(a)*(Rr-9),cy+Math.sin(a)*(Rr-9));hx.stroke();
  hx.fillStyle='#b8bcc8';hx.beginPath();hx.arc(cx,cy,5,0,7);hx.fill();
  T(String(Math.round(kmh)),cx,cy+14,22,...GR.y,'c');T('KM/H',cx,cy+38,10,...GR.k,'c');
  hx.fillStyle='rgba(0,0,0,.65)';hx.fillRect(652,586,130,8);hx.fillStyle='#2ab0ff';hx.fillRect(653,587,Math.round(128*spr),6);T('PEDAL',648,582,11,...GR.w,'r');}
function drawRaceHUD(dt){const P=player,S=P.S;
  if(ARENA)drawFyTop(dt);else{
  const pos=raceRank().indexOf(P)+1;
  bevel(10,10,200,84);T(pos+(['st','nd','rd'][pos-1]||'th'),18,10,48,...GR.y);T('LAP '+Math.min(LAPS,P.lapsDone+1)+'/'+LAPS,112,18,20,...GR.w);T('$'+(S.cash||0).toLocaleString(),112,48,18,...GR.g);
  bevel(590,10,200,80);T('TIME',782,14,12,...GR.k,'r');T(fmt(P.finished?P.finishTime:RACE.t),782,28,28,...GR.w,'r');T('BEST '+fmt(P.bestLap),782,66,14,...GR.c,'r');}
  if(P.soakT>0)drawSoak(P.soakT);
  // weapon slot (? boxes)
  UI.itemBump=Math.max(0,UI.itemBump-dt);const bs=Math.round(64+UI.itemBump*20),bx=348-bs/2,by=8;bevel(bx,by,bs,bs,.6,'60,20,20');
  const burst=!P.item&&!(P.roll>0)&&P.shieldT>0&&P.canBurst,id=P.roll>0?(P.rollShow||'rocket'):P.item||(burst?'shield':null);if(id)hx.drawImage(ICONS[id],bx+4,by+4,bs-8,bs-8);else T('?',348,by+12,36,...GR.k,'c');
  if(P.item&&P.charges>0)T('x'+P.charges,bx+bs-4,by+bs-26,18,...GR.y,'r');
  T(burst?'BURST IT!':id?(P.roll>0?'...':ITEMS[id]||BUFFS[id]):'WEAPON',348,by+bs+4,10,...GR.w,'c');
  if(P.item&&!(P.roll>0)&&SET.hints)T(ITEM_KIND[P.item],348,by+bs+18,9,...GR.k,'c');
  // buff slot (gold crates)
  UI.buffBump=Math.max(0,(UI.buffBump||0)-dt);const fs=Math.round(52+UI.buffBump*20),fx=480-fs/2,fy=14+(52-fs)/2;bevel(fx,fy,fs,fs,.75,'120,80,0');
  rr(fx,fy,fs,fs,10);hx.lineWidth=2;hx.strokeStyle='#ffd21f';hx.stroke();
  const bid=P.broll>0?(P.brollShow||'boost'):P.buff;if(bid)hx.drawImage(ICONS[bid],fx+4,fy+4,fs-8,fs-8);else icon('gold',480,40,34,.35);
  if(P.buff&&P.bcharges>0)T('x'+P.bcharges,fx+fs-3,fy+fs-22,16,...GR.y,'r');
  T(bid?(P.broll>0?'...':BUFFS[bid]):'BUFF',480,72,10,...(bid?GR.g:GR.k),'c');
  const hasW=(P.item||P.roll>0)&&!burst,hasB=P.buff&&!(P.broll>0);
  if(((clock*3)|0)%3){if(hasW||burst)hx.drawImage(glyphCanvas('tri',22),bx+bs-10,by+bs-14);if(hasB)hx.drawImage(glyphCanvas('tri',20),fx+fs-9,fy+fs-12);}
  if(hasB&&hasW&&SET.hints)rich('HOLD {tri}',480,86,10,...GR.k,'c');else if(P.item&&AIMABLE[P.item]&&!(P.roll>0)&&SET.hints)rich('{LSud} AIM',348,by+bs+30,10,...GR.k,'c');
  bevel(10,476,160,114,.5);hx.lineJoin='round';
  if(ARENA)drawFyMap();else{
  for(const [w,c] of[[7,'#101014'],[4,'#d8b07a']]){hx.strokeStyle=c;hx.lineWidth=w;hx.beginPath();for(let k=0;k<=Ns;k+=3){const p=mp(TX[k%Ns],TZ[k%Ns]);k?hx.lineTo(MAPX+p[0],MAPY+p[1]):hx.moveTo(MAPX+p[0],MAPY+p[1]);}hx.closePath();hx.stroke();}
  {const s=mp(TX[0],TZ[0]);hx.fillStyle='#fff';hx.fillRect(MAPX+s[0]-3,MAPY+s[1]-3,6,6);}
  for(const c of BSPOTS)if(c.show&&((clock*4)|0)%2){const p=mp(c.x,c.z);hx.fillStyle='#000';hx.fillRect(MAPX+p[0]-5,MAPY+p[1]-5,10,10);hx.fillStyle='#ffd21f';hx.fillRect(MAPX+p[0]-4,MAPY+p[1]-4,8,8);}
  for(const [r,c] of[...racers.filter(x=>x!==player).map(x=>[x,x.mapCol||'#ff3d8b']),[player,player.mapCol||'#ffe14a']]){const p=mp(r.root.position.x,r.root.position.z);hx.fillStyle='#000';hx.fillRect(MAPX+p[0]-4,MAPY+p[1]-4,8,8);hx.fillStyle=c;hx.fillRect(MAPX+p[0]-3,MAPY+p[1]-3,6,6);}}
  const sp=S.bailing?0:(S.grounded?Math.abs(S.speed):S.vel.length());drawSpeedo(sp*3.6,P.sprint);
  if(UI.resShow){UI.combo=null;UI.live=null;UI.msg=null;}
  if(UI.combo){UI.combo.t-=dt;const a=clamp(UI.combo.t/.4,0,1),L=UI.combo.lines;T(L[0],400,100,24,...GR.y,'c',1,a);T(L[1],400,132,13,...GR.w,'c',1,a);if(L[2])T(L[2],400,150,14,...GR.c,'c',1,a);if(UI.combo.t<=0)UI.combo=null;}
  else if(UI.live){UI.live.t-=dt;T(UI.live.s,400,104,20,...GR.w,'c');if(UI.live.t<=0)UI.live=null;}
  if(UI.msg&&!paused){const m=UI.msg;m.age+=dt;const sc=m.age<.12?2.2-1.2*(m.age/.12):1,a=clamp((m.life-m.age)/.3,0,1),g=gradFor(m.c);T(m.t,400,m.s>40?222:176,m.s,g[0],g[1],'c',sc,a);if(m.age>m.life)UI.msg=null;}
  if(wwT>.8&&((clock*4)|0)%2)T('WRONG WAY!',400,172,40,...GR.r,'c');
  if(UI.hintT>0&&!paused&&SET.hints){UI.hintT-=dt;const a=clamp(UI.hintT,0,1);rich('{x} PEDAL (TAP FAST = SPRINT)    {sq} BRAKE    {o} HOP    {tri} ITEM',400,444,12,...GR.w,'c',a);rich('IN THE AIR:  {LSlr} SPIN    {LSud} FLIP    {L1}{R1}{L2}{R2} TRICKS',400,465,12,...GR.w,'c',a);}}
// track select + PS2 loading screen
const THUMBS={};for(const k of MAP_KEYS){const pts=[];for(let i=0;i<=160;i++)pts.push(CURVES[k](i/160));
  const xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs);THUMBS[k]={pts,cx:(x0+x1)/2,cz:(z0+z1)/2,w:x1-x0,h:z1-z0};}
function drawThumb(k,cx,cy,w,h,lw=4){if(MAPINFO[k].arena)return drawArenaThumb(k,cx,cy,w,h);const T0=THUMBS[k],sc=Math.min(w/T0.w,h/T0.h);hx.lineJoin='round';
  for(const [l,c] of[[lw+4,'#0a0a12'],[lw,MAPINFO[k].thumb]]){hx.strokeStyle=c;hx.lineWidth=l;hx.beginPath();T0.pts.forEach((p,i)=>{const x=cx+(p[0]-T0.cx)*sc,y=cy+(p[1]-T0.cz)*sc;i?hx.lineTo(x,y):hx.moveTo(x,y);});hx.closePath();hx.stroke();}
  const p=T0.pts[0];hx.fillStyle='#fff';hx.fillRect(Math.round(cx+(p[0]-T0.cx)*sc)-3,Math.round(cy+(p[1]-T0.cz)*sc)-3,6,6);}
function pickMap(k){UI.sub=null;UI.menu=0;if(k===MAPKEY){if(RACE.state==='title')start();else newRace();return;}
  try{localStorage.setItem('bmxm_map',k);}catch(e){}UI.loading={k,t:0,go:true,tip:MAPINFO[k].tip||TIPS[(R()*TIPS.length)|0]};}
function drawTracks(){const keys=UI.trackTab?FY_KEYS:MAP_KEYS,n=keys.length;UI.menu=Math.min(UI.menu,n-1);
  // tabs: races / fightyards
  ['RACES','FIGHTYARDS'].forEach((t,i)=>{const sel=(UI.trackTab|0)===i,x=i?404:236,y=240;bevel(x,y,160,32,sel?.85:.55,sel?(i?'160,30,30':'26,58,170'):'0,0,0');if(sel){rr(x,y,160,32,8);hx.lineWidth=2;hx.strokeStyle='#ffe14a';hx.stroke();}
    T(t,x+80,y+7,16,...(sel?GR.y:GR.k),'c');UI.rects.push({x,y,w:160,h:32,act:()=>{UI.trackTab=i;UI.menu=0;}});});
  keys.forEach((k,i)=>{const sel=i===UI.menu,x=400+(i-(n-1)/2)*232-106,y=284,w=212,h=226,M=MAPINFO[k];
    if(sel){hx.fillStyle='#ffe14a';hx.fillRect(x-3,y-3,w+6,h+6);}
    bevel(x,y,w,h,sel?.85:.7,sel?'26,58,170':'0,0,0');
    const gr=hx.createLinearGradient(0,y+8,0,y+128);gr.addColorStop(0,M.bg);gr.addColorStop(1,'#05060c');hx.fillStyle=gr;hx.fillRect(x+8,y+8,w-16,120);
    drawThumb(k,x+w/2,y+68,w-46,92,sel?5:4);
    if(k===MAPKEY){bevel(x+w-62,y+12,50,16,.8,'20,120,60');T('LOADED',x+w-37,y+12,10,...GR.g,'c');}
    T(M.name,x+w/2,y+136,M.name.length>14?14:16,...(sel?GR.y:GR.w),'c');T(M.id,x+w/2,y+160,12,...GR.c,'c');
    if(M.arena)T('4 MODES  -  HEALTH BARS',x+w/2,y+184,12,...GR.k,'c');else{const b=bestOf(k);T('RECORD  '+(b<Infinity?fmt(b):'--:--'),x+w/2,y+184,12,...GR.k,'c');}
    UI.rects.push({x,y,w,h,i});});
  T(MAPINFO[keys[UI.menu]].blurb,400,524,13,...GR.w,'c');}
// ---------------------------------------------------------------- fightyard HUD
const fmtClock=t=>{t=Math.max(0,Math.ceil(t));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0');};
function drawArenaThumb(k,cx,cy,w,h){const s=Math.min(w,h)/72,X=v=>cx+v*s,Y=v=>cy+v*s;hx.save();
  hx.fillStyle=k==='fy_christmas'?'#dfe7f3':'#9da1aa';hx.fillRect(X(-34),Y(-34),68*s,68*s);hx.lineWidth=3;hx.strokeStyle='#0a0a12';hx.strokeRect(X(-34),Y(-34),68*s,68*s);
  hx.fillStyle='rgba(0,0,0,.18)';hx.fillRect(X(-34),Y(-34),68*s,4.6*s);hx.fillRect(X(-34),Y(29.4),68*s,4.6*s);hx.fillRect(X(-34),Y(-34),4.6*s,68*s);hx.fillRect(X(29.4),Y(-34),4.6*s,68*s);
  if(k==='fy_christmas'){hx.fillStyle='#1d6a34';hx.beginPath();hx.arc(X(0),Y(0),5*s,0,7);hx.fill();hx.fillStyle='#bfe4ff';hx.beginPath();hx.ellipse(X(0),Y(-20),10*s,6*s,0,0,7);hx.fill();hx.fillStyle='#d8222a';hx.fillRect(X(-6),Y(14),12*s,12*s);}
  else{hx.fillStyle='#c2c5cc';hx.fillRect(X(-7),Y(-7),14*s,14*s);hx.fillStyle='#7d8088';hx.fillRect(X(-4),Y(-4),8*s,8*s);hx.fillRect(X(-2.2),Y(-23.6),4.4*s,9.2*s);hx.fillRect(X(-2.2),Y(14.4),4.4*s,9.2*s);}
  hx.fillStyle='#ff3d3d';hx.beginPath();hx.arc(X(-25),Y(0),2.4*s,0,7);hx.fill();hx.fillStyle='#3a8bff';hx.beginPath();hx.arc(X(25),Y(0),2.4*s,0,7);hx.fill();hx.restore();}
const amp=(x,z)=>[MAPX+80+x*1.45,MAPY+57+z*1.45];
function drawFyMap(){const [x0,y0]=amp(-34,-34);hx.fillStyle='rgba(200,205,215,.35)';hx.fillRect(x0,y0,68*1.45,68*1.45);hx.strokeStyle='#101014';hx.lineWidth=3;hx.strokeRect(x0,y0,68*1.45,68*1.45);
  if(MATCH.flags)for(const k in MATCH.flags){const F=MATCH.flags[k],[bx,by]=amp(...F.home);hx.strokeStyle=TEAMC[k];hx.lineWidth=2;hx.beginPath();hx.arc(bx,by,4,0,7);hx.stroke();
    const [fx,fy]=amp(F.x,F.z);hx.fillStyle='#000';hx.fillRect(fx-1,fy-9,7,9);hx.fillStyle=TEAMC[k];hx.fillRect(fx,fy-8,5,5);hx.fillStyle='#fff';hx.fillRect(fx-1,fy-9,1,10);}
  for(const c of BSPOTS)if(c.show&&((clock*4)|0)%2){const [px,py]=amp(c.x,c.z);hx.fillStyle='#000';hx.fillRect(px-5,py-5,10,10);hx.fillStyle='#ffd21f';hx.fillRect(px-4,py-4,8,8);}
  for(const r of[...racers.filter(x=>x!==player),player]){if(!r.root.visible&&!(r.spawnT>0))continue;const [px,py]=amp(r.root.position.x,r.root.position.z),c=teamMode()?TEAMC[r.team]:r===player?'#ffe14a':r.mapCol||'#ff3d8b';
    hx.fillStyle='#000';hx.fillRect(px-4,py-4,8,8);hx.fillStyle=c;hx.fillRect(px-3,py-3,6,6);if(r===player){hx.strokeStyle='#fff';hx.lineWidth=1;hx.strokeRect(px-5,py-5,10,10);}}}
function drawFyTop(dt){const P=player,m=MATCH.mode,rk=fyRank(),pos=rk.indexOf(P)+1;drawFyBars();
  bevel(10,10,200,84);
  if(teamMode()){T(TEAMN[P.team]+' TEAM',18,12,22,...(P.team==='red'?GR.r:GR.c));T(m==='ctf'?'FLAGS  '+(P.caps||0):'KOS  '+(P.score||0),18,42,16,...GR.w);T('DEATHS  '+(P.deaths||0),18,64,13,...GR.k);}
  else{T(pos+(['st','nd','rd'][pos-1]||'th'),18,10,48,...GR.y);T(m==='cash'?money(P.purse||0):'KOS  '+(P.score||0)+(FY_LIMIT[m]?'/'+FY_LIMIT[m]:''),112,20,m==='cash'?20:18,...(m==='cash'?GR.g:GR.w));T('DEATHS '+(P.deaths||0),112,50,13,...GR.k);}
  // health bar
  const hp=clamp((P.hp??100)/100,0,1),hc=hp>.6?'#5ee83a':hp>.3?'#ffd21f':'#ff3d3d';bevel(10,98,200,26,.7,'20,20,30');
  hx.fillStyle='#200';hx.fillRect(18,105,152,12);hx.fillStyle=hc;hx.fillRect(18,105,Math.round(152*hp),12);hx.fillStyle='rgba(255,255,255,.35)';hx.fillRect(18,105,Math.round(152*hp),4);
  T(String(Math.ceil(P.hp??100)),202,102,15,...(hp>.3?GR.w:GR.r),'r');T('HP',176,104,11,...GR.k);
  // match clock
  bevel(590,10,200,80);T(FY_MODE_NAME[m],782,14,11,...GR.k,'r');const left=MATCH.len-MATCH.t;T(fmtClock(left),782,28,32,...(left<30&&((clock*2)|0)%2?GR.r:GR.w),'r');
  T(m==='cash'?'RICHEST WINS':FY_LIMIT[m]?'FIRST TO '+FY_LIMIT[m]:'',782,68,12,...GR.c,'r');
  // team score
  if(teamMode()){const y=96;bevel(300,y,96,34,.75,'120,20,20');bevel(404,y,96,34,.75,'20,50,140');T(String(MATCH.score.red),348,y+2,28,...GR.w,'c');T(String(MATCH.score.blue),452,y+2,28,...GR.w,'c');
    if(m==='ctf'&&MATCH.flags)for(const k of['red','blue']){const F=MATCH.flags[k],x=k==='red'?312:488;T(F.state==='home'?'':F.state==='carried'?'TAKEN':'DROPPED',x,y+36,10,...(F.state==='carried'?GR.r:GR.y),k==='red'?'l':'r');}}
  // kill feed
  MATCH.feed.forEach((f,i)=>{const y=96+i*20,a=clamp(f.t,0,1);let x=788;const parts=[[f.b,f.bc],[' '+f.v+' ','#ffffff'],[f.a,f.ac]];
    for(const [t,c] of parts){if(!t)continue;x-=T(t,x,y,12,c,c,'r',1,a);}});
  if(UI.hurtT>0){UI.hurtT-=dt;const g=hx.createRadialGradient(400,300,200,400,300,520);g.addColorStop(0,'rgba(255,0,0,0)');g.addColorStop(1,`rgba(255,0,0,${UI.hurtT*.9})`);hx.fillStyle=g;hx.fillRect(0,0,800,600);}
  if(P.S.bailing&&P.koed&&!MATCH.over){T('KNOCKED OUT'+(UI.koBy?' BY '+UI.koBy:''),400,250,30,...GR.r,'c');T('RESPAWNING...',400,290,16,...GR.w,'c');}
  else if(P.spawnT>0&&RACE.state==='race')T('SPAWN PROTECTION',400,140,13,...GR.c,'c');}

function drawLoading(dt){const L=UI.loading;L.t+=dt;const M=MAPINFO[L.k];
  hx.fillStyle='#000';hx.fillRect(0,0,800,600);
  const gr=hx.createRadialGradient(400,250,10,400,250,420);gr.addColorStop(0,M.bg);gr.addColorStop(1,'#000');hx.globalAlpha=.75;hx.fillStyle=gr;hx.fillRect(0,0,800,600);hx.globalAlpha=1;
  T(M.id,400,70,14,...GR.c,'c');T(M.name,400,88,44,...GR.y,'c');
  bevel(200,150,400,250,.55);drawThumb(L.k,400,275,340,200,6);
  const dur=L.boot?1.3:.7,p=clamp(L.t/dur,0,1);
  bevel(250,440,300,14,.8);hx.fillStyle='#2ab0ff';hx.fillRect(252,442,Math.round(296*p),10);hx.fillStyle='rgba(255,255,255,.35)';hx.fillRect(252,442,Math.round(296*p),3);
  T('LOADING'+'.'.repeat(((L.t*3)|0)%4),252,418,14,...GR.w);T(Math.round(p*100)+'%',548,418,14,...GR.w,'r');
  if(L.tip){const tw=rich('TIP:  '+L.tip,0,0,13,...GR.w,'l',-1);rich('TIP:  '+L.tip,400,486,13,...GR.w,'c');icon('tip',Math.round(400-tw/2-28),494,44);}
  hx.save();hx.translate(760,560);hx.rotate(L.t*6);for(let i=0;i<8;i++){hx.fillStyle=`rgba(255,255,255,${.15+i*.1})`;hx.fillRect(-2,-14,4,8);hx.rotate(Math.PI/4);}hx.restore();
  if(L.net&&L.t>dur&&!L.sent){L.sent=true;try{location.hash='map='+L.k+'&room='+NET.code+'&tok='+NET.token+netHashTail();}catch(e){}location.reload();}
  if(L.go&&L.t>dur&&!L.sent){L.sent=true;try{location.hash='map='+L.k+'&go=1'+(HASHP.get('share')?'&share='+encodeURIComponent(HASHP.get('share')):'');}catch(e){}location.reload();}
  if(L.boot&&L.t>dur){UI.loading=null;start();}}
function drawPause(){hx.fillStyle='rgba(0,0,16,.55)';hx.fillRect(0,0,800,600);const pw=rich('PAUSED',0,0,64,...GR.w,'l',-1);icon('pause',Math.round(400-pw/2-52),210,80);T('PAUSED',400+44,170,64,...GR.w,'c');drawMenu(menuItems(),280);rich('{x} SELECT    {ST} RESUME',400,470,13,...GR.k,'c');}
const STARS={1:'gold',2:'silver',3:'bronze'};
function drawResults(){hx.fillStyle='rgba(0,0,16,.5)';hx.fillRect(0,0,800,600);const Rs=UI.results;if(!Rs)return;T(Rs.title,400,84,64,...(Rs.win?GR.y:GR.c),'c');{const pl=+(/^(\d)/.exec(Rs.title)||[])[1],st=STARS[pl];if(st){const tw=rich(Rs.title,0,0,64,...GR.w,'l',-1),b=1+Math.sin(clock*4)*.06;icon(st,Math.round(400-tw/2-50),118,Math.round(76*b));icon(st,Math.round(400+tw/2+50),118,Math.round(76*b));}}
  if(Rs.offline&&!Rs.fy){Rs.lines=[...raceRank().map((o,i)=>[ORD(i+1)+'  '+(o===player?'YOU':o.name),o.finished?fmt(o.finishTime):'STILL RIDING']),['BEST LAP',fmt(player.bestLap)],['CASH EARNED','+'+money(Rs.earned||0)]];if(Rs.lines.length<6)Rs.lines.push(['RECORD',fmt(RACE.bestTime)]);}
  const sp=Rs.lines.length>5?28:34;
  bevel(220,178,360,Rs.lines.length*sp+20,.65);Rs.lines.forEach((l,i)=>{const sm=/^([123])(ST|ND|RD)\b/.exec(l[0]);if(sm)icon(STARS[+sm[1]],206,201+i*sp,30);T(l[0],240,190+i*sp,18,...(/YOU$/.test(l[0])?GR.y:GR.w));T(l[1],560,190+i*sp,18,...GR.y,'r');});drawMenu(menuItems(),Rs.lines.length*sp+232);if(!(UI.saveT>0))rich('{LSud} CHOOSE    {x} OK',400,560,12,...GR.k,'c');}
function drawUI(dt){hx.clearRect(0,0,800,600);UI.rects=[];const st=RACE.state;
  if(UI.loading){drawLoading(dt);return;}
  if(st==='title'){drawFront();return;}
  if(st==='intro')drawIntro();else drawRaceHUD(dt);
  if(NET.inRace)T('PING '+Math.round(NET.rtt)+' MS',786,94,11,...(NET.rtt>160?GR.r:GR.k),'r');
  if(paused)drawPause();else if(UI.netMenu)drawNetMenu();else if(st==='done'&&UI.resShow)drawResults();
  if(UI.saveT>0){UI.saveT-=dt;bevel(150,528,500,62,.9,'10,14,40');
    if(UI.saveT>=.8){hx.save();hx.translate(184,559);hx.rotate(clock*5);icon('save',0,0,50);hx.restore();}else icon('success',184,559,44);
    T('SAVING DATA. DO NOT REMOVE THE MEMORY CARD (PS2)',218,536,12,...GR.w);T('IN MEMORY CARD SLOT 1 OR RESET/SWITCH OFF THE CONSOLE.',218,553,12,...GR.w);
    if(UI.saveT<.8)T('SAVE COMPLETE.',218,570,12,...GR.g);}}
// lens flare: textured sprites in screen space (very 2005)
const flareScene=new THREE.Scene(),flareCam=new THREE.OrthographicCamera(-400,400,300,-300,-1,1);
const tRing=tex(64,64,(g)=>{g.clearRect(0,0,64,64);g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=4;g.beginPath();g.arc(32,32,26,0,7);g.stroke();},true);
const tHex=tex(64,64,(g)=>{g.clearRect(0,0,64,64);g.fillStyle='rgba(255,255,255,.75)';g.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3;g.lineTo(32+Math.cos(a)*28,32+Math.sin(a)*28);}g.fill();},true);
const FLR=[[0,200,tBoom,'#fff0c0',.85],[.22,34,tHex,'#ffb060',.35],[.42,70,tRing,'#80c0ff',.32],[.6,24,tHex,'#ffffff',.45],[.82,110,tHex,'#b080ff',.18],[1.08,44,tRing,'#ffd080',.4],[1.32,84,tBoom,'#ff9060',.22]]
  .map(([t,s,m,c,o])=>{const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:m,color:c,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthTest:false,depthWrite:false,fog:false}));sp.scale.set(s,s,1);sp.userData={t,o};flareScene.add(sp);return sp;});
const sunSprite=new THREE.Sprite(new THREE.SpriteMaterial({map:tBoom,color:LOOK.sunCol,transparent:true,depthWrite:false,fog:false,blending:THREE.AdditiveBlending}));sunSprite.scale.setScalar(60);scene.add(sunSprite);
function updateFlare(){sunSprite.position.copy(camera.position).addScaledVector(sunDir,340);
  const v=_v1.copy(sunSprite.position).project(camera),on=v.z<1&&Math.abs(v.x)<1.25&&Math.abs(v.y)<1.25,a=on?clamp(1-Math.hypot(v.x,v.y)/1.4,0,1):0;
  for(const f of FLR){const t=f.userData.t;f.position.set(v.x*400*(1-2*t),v.y*300*(1-2*t),0);f.material.opacity=f.userData.o*a*(SET.flare?LOOK.flare:0);f.visible=a>0;}}
function drawItemHUD(){}
