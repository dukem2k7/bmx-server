'use strict';
// ================= BMX BRIEFCASE (the shop)
// Race winnings go in your wallet. Spend them on part upgrades (each changes how the bike rides)
// or on envelopes, which hold one bike wrap (skin) each. Five envelope tiers, five wrap rarities.

// ---------------------------------------------------------------- wallet + save
const BC_DEF={cash:750,parts:{},wraps:['stock'],wrap:'stock',opened:0,earned:0};
const BC=loadJ(PK('briefcase'),BC_DEF);
function saveBC(){try{localStorage.setItem(PK('briefcase'),JSON.stringify(BC));}catch(e){}}
const money=n=>'$'+Math.round(n).toLocaleString('en-US');

// race payout: your stunt cash + a bonus for where you finished
function payout(place,n,online){const stunt=Math.max(0,Math.round(player.S.cash||0));
  let bonus=n>1?((online?[600,400,250,150]:[500,300,200,100])[place-1]||0):150;
  if(!online)bonus=Math.round(bonus*[.6,1,1.4][SET.laps|0]*[.75,1,1.3][SET.skill|0]);
  const total=stunt+bonus;BC.cash+=total;BC.earned+=total;saveBC();return total;}

// ---------------------------------------------------------------- parts
// each part has 5 upgrade levels; fx lists the stats it raises (shown as bars in the shop)
const PARTS=[
  {id:'frame', name:'CHROMOLY FRAME',  fx:['SPEED','AIR'],     desc:'LIGHTER FRAME: HIGHER TOP SPEED AND FASTER SPINS + FLIPS.'},
  {id:'wheels',name:'KNOBBY TIRES',    fx:['GRIP'],            desc:'MORE GRIP IN CORNERS, ON ICE AND IN MUD. LESS SLOWDOWN ON THE GRASS.'},
  {id:'drive', name:'RACE DRIVETRAIN', fx:['ACCEL'],           desc:'NEW CRANKS + CHAIN: FASTER ACCELERATION AND A STRONGER SPRINT.'},
  {id:'forks', name:'SUSPENSION FORKS',fx:['LANDING'],         desc:'SOAKS UP BAD LANDINGS: MORE ROOM FOR ERROR, LESS SPEED LOST.'},
  {id:'bars',  name:'PRO HANDLEBARS',  fx:['STEERING','TRICKS'],desc:'SHARPER STEERING AND QUICKER TRICKS IN THE AIR.'},
  {id:'brakes',name:'U-BRAKES',        fx:['BRAKES'],          desc:'STRONGER BRAKES, AND YOU GET BACK ON THE BIKE FASTER AFTER A BAIL.'}];
const PART_COST=[400,800,1400,2200,3200],PART_MAX=5;
const plv=id=>Math.min(PART_MAX,BC.parts[id]|0);
// what the upgrades do (only your bike gets them)
const UPG={top:()=>plv('frame')*.25,air:()=>1+plv('frame')*.04,grip:()=>1+plv('wheels')*.08,offroad:()=>plv('wheels')*.035,
  accel:()=>1+plv('drive')*.08,sprint:()=>1+plv('drive')*.06,land:()=>plv('forks'),steer:()=>1+plv('bars')*.06,trick:()=>1+plv('bars')*.06,
  brake:()=>1+plv('brakes')*.1,recover:()=>plv('brakes')*.18};
const isMe=r=>r===player&&!r.remote;
// bar values 0..10 for the stats panel
const STAT_ROWS=[['SPEED','frame'],['ACCEL','drive'],['GRIP','wheels'],['STEERING','bars'],['AIR','frame'],['LANDING','forks'],['TRICKS','bars'],['BRAKES','brakes']];
function buyPart(i){const P=PARTS[i],l=plv(P.id);if(l>=PART_MAX){note('ALREADY MAXED OUT','warning');return;}
  const c=PART_COST[l];if(BC.cash<c){note('NOT ENOUGH CASH','warning');tone(220,140,.2,'square',.06);return;}
  BC.cash-=c;BC.parts[P.id]=l+1;saveBC();note(P.name+'  LEVEL '+(l+1)+'!','success');tone(660,1320,.15,'square',.07);tone(990,1980,.2,'triangle',.05,.08);}

// ---------------------------------------------------------------- wraps
const RARITY=[{name:'COMMON',col:'#b0c3d9'},{name:'UNCOMMON',col:'#4b8bff'},{name:'RARE',col:'#8847ff'},{name:'EPIC',col:'#e03cf0'},{name:'LEGENDARY',col:'#ffd21f'}];
// pat: how the frame texture is drawn. c: colours. grip/rim/hub/chrome: the other bike parts. spec: shine. anim: redrawn every frame
const WRAPS=[
  {id:'stock',name:'STOCK ORANGE',rar:0,pat:'solid',c:['#ff6a14'],grip:'#19b7ff',rim:'#cfd3d8',hub:'#ffd21f',stock:true},
  {id:'primer',name:'PRIMER GREY',rar:0,pat:'solid',c:['#8a9096'],grip:'#2a2a30',rim:'#5a5f66',hub:'#2a2a30'},
  {id:'sky',name:'SKY BLUE',rar:0,pat:'solid',c:['#4fb6ff'],grip:'#ffffff',rim:'#e8eef5',hub:'#ffffff'},
  {id:'lime',name:'LIME SODA',rar:0,pat:'solid',c:['#9cff3a'],grip:'#1b1b22',rim:'#2a2a30',hub:'#9cff3a'},
  {id:'bubblegum',name:'BUBBLEGUM',rar:0,pat:'solid',c:['#ff8ad8'],grip:'#ffffff',rim:'#ffd6f2',hub:'#ff2f9a'},
  {id:'midnight',name:'MIDNIGHT',rar:0,pat:'solid',c:['#1b2240'],grip:'#8a6bff',rim:'#30365a',hub:'#8a6bff'},
  {id:'cherry',name:'CHERRY POP',rar:0,pat:'solid',c:['#d81b2a'],grip:'#ffffff',rim:'#cfd3d8',hub:'#ffffff'},
  {id:'stripes',name:'RACING STRIPES',rar:1,pat:'stripes',c:['#d81b2a','#ffffff'],grip:'#ffffff',rim:'#ffffff',hub:'#d81b2a'},
  {id:'checker',name:'CHECKERED FLAG',rar:1,pat:'check',c:['#111114','#f4f4f4'],grip:'#111114',rim:'#f4f4f4',hub:'#ff2f2f'},
  {id:'tiger',name:'TIGER',rar:1,pat:'tiger',c:['#ff8a1a','#1a1208'],grip:'#1a1208',rim:'#2a2a30',hub:'#ff8a1a'},
  {id:'camo',name:'WOODLAND CAMO',rar:1,pat:'camo',c:['#4f5d2f','#7a8a46','#2e3520','#a8946a'],grip:'#2e3520',rim:'#3a3a32',hub:'#a8946a'},
  {id:'polka',name:'POLKA POP',rar:1,pat:'dots',c:['#ffe14a','#ff2f62'],grip:'#ff2f62',rim:'#ffffff',hub:'#ff2f62'},
  {id:'zebra',name:'ZEBRA',rar:1,pat:'zebra',c:['#f6f6f6','#121214'],grip:'#121214',rim:'#121214',hub:'#f6f6f6'},
  {id:'flames',name:'HOT RODDER',rar:2,pat:'flames',c:['#141418','#ffb21f','#ff2a0a'],grip:'#ff2a0a',rim:'#2a2a30',hub:'#ffb21f',spec:.6},
  {id:'carbon',name:'CARBON FIBER',rar:2,pat:'carbon',c:['#1c1d21','#3a3d44'],grip:'#d81b2a',rim:'#1c1d21',hub:'#d81b2a',spec:.8},
  {id:'bolt',name:'LIGHTNING',rar:2,pat:'bolt',c:['#1a3fd8','#ffe14a'],grip:'#ffe14a',rim:'#ffe14a',hub:'#1a3fd8'},
  {id:'pixel',name:'8-BIT',rar:2,pat:'pixel',c:['#2ee6ff','#ff2f9a','#ffe14a','#7cff4a','#1b2240'],grip:'#1b2240',rim:'#ffffff',hub:'#ff2f9a'},
  {id:'toxic',name:'TOXIC WASTE',rar:2,pat:'toxic',c:['#121a10','#7cff2a'],grip:'#7cff2a',rim:'#121a10',hub:'#7cff2a'},
  {id:'chrome',name:'LIQUID CHROME',rar:3,pat:'chrome',c:['#f4f7fb','#8a929c'],grip:'#111114',rim:'#f4f7fb',hub:'#f4f7fb',spec:1.4,shin:160},
  {id:'galaxy',name:'GALAXY',rar:3,pat:'galaxy',c:['#120a2e','#6a2ad8','#2ee6ff'],grip:'#2ee6ff',rim:'#120a2e',hub:'#6a2ad8',spec:.6,anim:true},
  {id:'lava',name:'MAGMA',rar:3,pat:'lava',c:['#1a0805','#ff4a0a','#ffd21f'],grip:'#ff4a0a',rim:'#1a0805',hub:'#ffd21f',anim:true},
  {id:'frost',name:'ICE CRYSTAL',rar:3,pat:'ice',c:['#dff4ff','#7cc8ff','#ffffff'],grip:'#7cc8ff',rim:'#ffffff',hub:'#7cc8ff',spec:1.2,shin:140},
  {id:'gold',name:'GOLD RUSH',rar:4,pat:'gold',c:['#ffe27a','#c88a12'],grip:'#111114',rim:'#ffd21f',hub:'#ffd21f',chrome:'#ffd76a',spec:1.6,shin:170},
  {id:'rainbow',name:'RAINBOW ROAD',rar:4,pat:'rainbow',c:[],grip:'#ffffff',rim:'#ffffff',hub:'#ffffff',spec:.8,anim:true},
  {id:'holo',name:'HOLOGRAM',rar:4,pat:'holo',c:[],grip:'#e8f7ff',rim:'#e8f7ff',hub:'#e8f7ff',chrome:'#e8f7ff',spec:1.4,shin:160,anim:true}];
const WRAP=Object.fromEntries(WRAPS.map(w=>[w.id,w]));
const DROPS=WRAPS.filter(w=>!w.stock);
// the frame texture for each wrap (64x64, tiled along the tubes)
function drawWrapPat(g,W,t){const w=64,h=64,c=W.c;g.clearRect(0,0,w,h);const rnd=rng(W.id.length*97+7);
  const fill=col=>{g.fillStyle=col;g.fillRect(0,0,w,h);};
  switch(W.pat){
    case 'solid':fill(c[0]);g.fillStyle='rgba(255,255,255,.18)';g.fillRect(18,0,6,h);break;
    case 'stripes':fill(c[0]);g.fillStyle=c[1];g.fillRect(20,0,8,h);g.fillRect(36,0,8,h);break;
    case 'check':for(let y=0;y<8;y++)for(let x=0;x<8;x++){g.fillStyle=(x+y)%2?c[0]:c[1];g.fillRect(x*8,y*8,8,8);}break;
    case 'tiger':fill(c[0]);g.fillStyle=c[1];for(let i=0;i<6;i++){const y=i*11+rnd()*4;g.beginPath();g.moveTo(0,y);g.quadraticCurveTo(20,y+6+rnd()*4,34+rnd()*14,y+2);g.quadraticCurveTo(20,y+5,0,y+5);g.fill();
      g.beginPath();g.moveTo(64,y+4);g.quadraticCurveTo(44,y+9,30+rnd()*10,y+6);g.quadraticCurveTo(44,y+12,64,y+9);g.fill();}break;
    case 'camo':fill(c[0]);for(let i=0;i<26;i++){g.fillStyle=c[1+(i%3)];g.beginPath();g.ellipse(rnd()*64,rnd()*64,5+rnd()*9,3+rnd()*6,rnd()*3,0,7);g.fill();}break;
    case 'dots':fill(c[0]);g.fillStyle=c[1];for(let y=0;y<4;y++)for(let x=0;x<4;x++){g.beginPath();g.arc(x*16+8+(y%2)*8,y*16+8,4.5,0,7);g.fill();}break;
    case 'zebra':fill(c[0]);g.fillStyle=c[1];for(let i=0;i<7;i++){const y=i*9.5;g.beginPath();g.moveTo(0,y);for(let x=0;x<=64;x+=8)g.lineTo(x,y+Math.sin(x*.2+i)*3);for(let x=64;x>=0;x-=8)g.lineTo(x,y+4+Math.sin(x*.2+i+1)*2);g.fill();}break;
    case 'flames':{fill(c[0]);const gr=g.createLinearGradient(0,64,0,0);gr.addColorStop(0,c[2]);gr.addColorStop(1,c[1]);g.fillStyle=gr;
      for(let i=0;i<4;i++){const x=i*16;g.beginPath();g.moveTo(x,64);g.quadraticCurveTo(x+2,34,x+9,14+rnd()*8);g.quadraticCurveTo(x+7,36,x+14,28);g.quadraticCurveTo(x+13,46,x+16,64);g.fill();}break;}
    case 'carbon':fill(c[0]);for(let y=0;y<16;y++)for(let x=0;x<16;x++){g.fillStyle=(x+y)%2?c[1]:c[0];g.fillRect(x*4,y*4,4,2);g.fillStyle='rgba(255,255,255,.06)';g.fillRect(x*4,y*4,2,4);}break;
    case 'bolt':fill(c[0]);g.strokeStyle=c[1];g.lineWidth=4;g.lineJoin='miter';for(const ox of[8,40]){g.beginPath();g.moveTo(ox+8,0);g.lineTo(ox,22);g.lineTo(ox+12,30);g.lineTo(ox+2,64);g.stroke();}break;
    case 'pixel':for(let y=0;y<8;y++)for(let x=0;x<8;x++){g.fillStyle=c[(rnd()*c.length)|0];g.fillRect(x*8,y*8,8,8);}break;
    case 'toxic':fill(c[0]);g.fillStyle=c[1];for(let i=0;i<6;i++){const x=rnd()*60;g.fillRect(x,0,4+rnd()*4,10+rnd()*30);g.beginPath();g.arc(x+3,18+rnd()*30,4,0,7);g.fill();}
      g.globalAlpha=.4;for(let i=0;i<20;i++)g.fillRect(rnd()*64,rnd()*64,2,2);g.globalAlpha=1;break;
    case 'chrome':{const gr=g.createLinearGradient(0,0,64,0);[c[0],c[1],c[0],'#5a626c',c[0],c[1]].forEach((k,i,a)=>gr.addColorStop(i/(a.length-1),k));g.fillStyle=gr;g.fillRect(0,0,w,h);break;}
    case 'galaxy':{fill(c[0]);for(let i=0;i<5;i++){const x=rnd()*64,y=(rnd()*64+t*4)%64,gr=g.createRadialGradient(x,y,1,x,y,16);gr.addColorStop(0,i%2?c[1]:c[2]);gr.addColorStop(1,'rgba(0,0,0,0)');g.globalAlpha=.6;g.fillStyle=gr;g.fillRect(0,0,w,h);}
      g.globalAlpha=1;for(let i=0;i<30;i++){g.fillStyle=`rgba(255,255,255,${.4+.6*Math.abs(Math.sin(t*3+i))})`;g.fillRect(rnd()*64,rnd()*64,1.5,1.5);}break;}
    case 'lava':{fill(c[0]);g.lineWidth=3;for(let i=0;i<7;i++){const p=.6+.4*Math.sin(t*3+i);g.strokeStyle=`rgba(255,${(90+120*p)|0},10,${.6+.4*p})`;g.beginPath();let x=rnd()*64,y=0;g.moveTo(x,y);while(y<64){x+=(rnd()-.5)*16;y+=8;g.lineTo(x,y);}g.stroke();}break;}
    case 'ice':{fill(c[0]);for(let i=0;i<9;i++){g.fillStyle=i%2?c[1]:c[2];g.globalAlpha=.55;g.beginPath();const x=rnd()*64,y=rnd()*64;g.moveTo(x,y-10);g.lineTo(x+6,y);g.lineTo(x,y+10);g.lineTo(x-6,y);g.fill();}g.globalAlpha=1;break;}
    case 'gold':{const gr=g.createLinearGradient(0,0,64,0);[c[0],c[1],'#fff4c2',c[1],c[0]].forEach((k,i,a)=>gr.addColorStop(i/(a.length-1),k));g.fillStyle=gr;g.fillRect(0,0,w,h);
      g.fillStyle='rgba(255,255,255,.5)';for(let i=0;i<6;i++){const x=(rnd()*64+t*20)%64,y=rnd()*64;g.fillRect(x-2,y,5,1);g.fillRect(x,y-2,1,5);}break;}
    case 'rainbow':for(let y=0;y<64;y+=4){g.fillStyle=`hsl(${(y*5.6+t*120)%360},95%,58%)`;g.fillRect(0,y,64,4);}break;
    case 'holo':{const gr=g.createLinearGradient(0,0,64,64);for(let i=0;i<=6;i++)gr.addColorStop(i/6,`hsl(${(i*60+t*70)%360},80%,${78-(i%2)*10}%)`);g.fillStyle=gr;g.fillRect(0,0,w,h);
      g.fillStyle='rgba(255,255,255,.35)';g.fillRect(((t*30)%96)-16,0,10,64);break;}}}
const WCV={};
function wrapCanvas(id){let o=WCV[id];if(!o){const cv=document.createElement('canvas');cv.width=cv.height=64;drawWrapPat(cv.getContext('2d'),WRAP[id],0);
  const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.NoColorSpace;tx.wrapS=tx.wrapT=THREE.RepeatWrapping;tx.repeat.set(1,2);tx.magFilter=THREE.LinearFilter;tx.minFilter=THREE.LinearFilter;tx.generateMipmaps=false;
  o=WCV[id]={cv,tx,t:-1};}return o;}
// animated wraps redraw themselves (only the ones that are on screen)
function wrapTick(id){const W=WRAP[id];if(!W||!W.anim)return;const o=wrapCanvas(id);if(o.t===clock)return;o.t=clock;drawWrapPat(o.cv.getContext('2d'),W,clock);o.tx.needsUpdate=true;}
const STOCK_LOOK={grip:'#19b7ff',rim:'#cfd3d8',hub:'#ffd21f',chrome:'#d9dee5'};
// put a wrap on a rider's bike (null = take it off)
function applyWrap(r,id){const W=id&&WRAP[id],m=r.mats;if(!m||!m.frame)return;const u=m.frame.uniforms;r.wrapId=W?id:null;
  if(!W){u.hasMap.value=false;u.map.value=null;u.spec.value=.7;u.shin.value=90;if(m.chrome)m.chrome.uniforms.color.value.set(STOCK_LOOK.chrome);return;}
  const o=wrapCanvas(id);u.map.value=o.tx;u.hasMap.value=true;u.rep.value=o.tx.repeat;u.color.value.set('#ffffff');u.spec.value=W.spec??.7;u.shin.value=W.shin??90;
  for(const k of['grip','rim','hub'])if(m[k]&&W[k])m[k].uniforms.color.value.set(W[k]);
  if(m.chrome)m.chrome.uniforms.color.value.set(W.chrome||STOCK_LOOK.chrome);}
function equipWrap(id){if(!BC.wraps.includes(id))return;BC.wrap=id;saveBC();applyWrap(player,id);note(WRAP[id].name+' EQUIPPED','success');
  if(NET.inRace)netSend({t:'e',k:'wrap',w:id});}

// ---------------------------------------------------------------- envelopes
// odds per rarity (COMMON..LEGENDARY), in percent
const ENVS=[
  {id:'basic',name:'BASIC',icon:'env_basic',price:500,odds:[70,24,5,1,0],col:'#dfe8f0'},
  {id:'bronze',name:'BRONZE',icon:'env_bronze',price:1200,odds:[50,34,12,3.5,.5],col:'#ff9a3a'},
  {id:'silver',name:'SILVER',icon:'env_silver',price:2500,odds:[25,40,25,8,2],col:'#c9d3dd'},
  {id:'gold',name:'GOLD',icon:'env_gold',price:5000,odds:[0,30,40,23,7],col:'#ffe14a'},
  {id:'platinum',name:'PLATINUM',icon:'env_platinum',price:10000,odds:[0,0,45,40,15],col:'#7ff0ff'}];
const DUPE_BACK=.35;
function rollRarity(E,rnd=Math.random){let x=rnd()*100;for(let i=0;i<5;i++){x-=E.odds[i];if(x<0)return i;}return E.odds.findLastIndex(o=>o>0);}
function rollWrap(E,rnd=Math.random){const r=rollRarity(E,rnd),pool=DROPS.filter(w=>w.rar===r);return pool[(rnd()*pool.length)|0];}
function openEnvelope(i){const E=ENVS[i];if(BC.cash<E.price){note('NOT ENOUGH CASH','warning');tone(220,140,.2,'square',.06);return;}
  BC.cash-=E.price;const win=rollWrap(E),dupe=BC.wraps.includes(win.id),back=dupe?Math.round(E.price*DUPE_BACK):0;
  if(!dupe)BC.wraps.push(win.id);else BC.cash+=back;BC.opened++;saveBC();
  // the reel: random fillers (weighted like the envelope) with the winner near the end
  const reel=[];for(let k=0;k<46;k++)reel.push(k===40?win:rollWrap(E));
  UI.open={env:i,win,dupe,back,reel,t:0,dur:5.6,jit:(Math.random()-.5)*96,last:-1,done:false,sel:0};audioInit();tone(300,600,.25,'triangle',.06);}

// ---------------------------------------------------------------- screen
const SHOP_TABS=['PARTS','ENVELOPES','WRAPS'];
function shopItems(){const tab=UI.shopTab|0;
  if(UI.open)return UI.open.done?openChoices():[['SKIP',()=>{UI.open.t=UI.open.dur;}]];
  if(tab===0)return PARTS.map((P,i)=>[P.name,()=>buyPart(i)]);
  if(tab===1)return ENVS.map((E,i)=>[E.name,()=>openEnvelope(i)]);
  return WRAPS.map(W=>[W.name,()=>{if(BC.wraps.includes(W.id))equipWrap(W.id);else note('LOCKED: FIND IT IN AN ENVELOPE','warning');}]);}
function openChoices(){const O=UI.open;return[['EQUIP',()=>{equipWrap(O.win.id);UI.open=null;UI.shopTab=2;UI.menu=WRAPS.indexOf(O.win);}],
  ['OPEN ANOTHER',()=>{const i=O.env;UI.open=null;openEnvelope(i);}],['DONE',()=>{UI.open=null;UI.menu=O.env;}]];}
function shopKey(e){const c=e.code,tab=UI.shopTab|0,items=shopItems(),n=items.length;
  const L=c==='ArrowLeft'||c==='KeyA',Rt=c==='ArrowRight'||c==='KeyD',U=c==='ArrowUp'||c==='KeyW',D=c==='ArrowDown'||c==='KeyS';
  const ok=c==='KeyK'||c==='Enter'||c==='Space',back=c==='KeyL'||c==='Escape'||c==='Backspace'||c==='KeyP';
  const mv=i=>{if(i!==UI.menu){UI.menu=i;sfx.tick2();}};
  if(UI.open){const O=UI.open;if(!O.done){if(ok||back)O.t=O.dur;return true;}
    if(L)mv((UI.menu+n-1)%n);else if(Rt)mv((UI.menu+1)%n);else if(ok){sfx.got();items[UI.menu][1]();}else if(back){UI.open=null;UI.menu=O.env;sfx.tick2();}return true;}
  if(back){UI.sub=null;UI.menu=MAIN_TILES.findIndex(t=>t[0]==='shop');sfx.tick2();return true;}
  const goTab=t=>{UI.shopTab=t;UI.menu=t===2?Math.max(0,WRAPS.findIndex(w=>w.id===BC.wrap)):0;sfx.tick2();};
  if(c==='KeyQ'||c==='KeyE'){goTab((tab+(c==='KeyQ'?2:1))%3);return true;}
  if(tab===0){if(U)mv((UI.menu+n-1)%n);else if(D)mv((UI.menu+1)%n);}
  else if(tab===1){if(L)mv((UI.menu+n-1)%n);else if(Rt)mv((UI.menu+1)%n);}
  else{const cols=5;if(L)mv((UI.menu+n-1)%n);else if(Rt)mv((UI.menu+1)%n);else if(U)mv((UI.menu-cols+n*cols)%n);else if(D)mv((UI.menu+cols)%n);}
  if(ok){audioInit();items[UI.menu][1]();}return true;}

// ---------------------------------------------------------------- drawing helpers
function wallet(x,y){rr(x,y,200,44,18);hx.fillStyle='rgba(0,10,40,.55)';hx.fill();hx.lineWidth=2;hx.strokeStyle='rgba(255,255,255,.7)';hx.stroke();
  icon('money',x+26,y+22,40);T(money(BC.cash),x+188,y+9,24,...GR.y,'r');}
// a wrap swatch: rounded rect filled with the wrap pattern
function swatch(x,y,w,h,id,rad=10){wrapTick(id);const pat=hx.createPattern(wrapCanvas(id).cv,'repeat');rr(x,y,w,h,rad);hx.save();hx.clip();hx.translate(x,y);hx.scale(1.2,1.2);hx.fillStyle=pat;hx.fillRect(-4,-4,w/1.2+8,h/1.2+8);hx.restore();}
// side-on bike, painted with a wrap (used in the shop + the envelope reveal)
function bike2D(cx,cy,s,id){const W=WRAP[id]||WRAP.stock;wrapTick(W.id);const pat=hx.createPattern(wrapCanvas(W.id).cv,'repeat');
  const P=(x,y)=>[cx+x*s,cy+y*s],wheel=(x)=>{const[ox,oy]=P(x,.28);hx.beginPath();hx.arc(ox,oy,.27*s,0,7);hx.lineWidth=.07*s;hx.strokeStyle='#232327';hx.stroke();
    hx.beginPath();hx.arc(ox,oy,.215*s,0,7);hx.lineWidth=.02*s;hx.strokeStyle=W.rim;hx.stroke();hx.lineWidth=.008*s;hx.strokeStyle='#b8bcc2';
    for(let i=0;i<12;i++){const a=i/12*Math.PI*2+clock*.0;hx.beginPath();hx.moveTo(ox,oy);hx.lineTo(ox+Math.cos(a)*.21*s,oy+Math.sin(a)*.21*s);hx.stroke();}
    hx.beginPath();hx.arc(ox,oy,.035*s,0,7);hx.fillStyle=W.hub;hx.fill();};
  wheel(-.5);wheel(.5);
  const line=(a,b,w,st)=>{hx.beginPath();hx.moveTo(...P(...a));hx.lineTo(...P(...b));hx.lineWidth=w*s;hx.strokeStyle=st;hx.lineCap='round';hx.stroke();};
  const chrome=W.chrome||'#d9dee5',BB=[-.02,.3],ST=[-.14,-.08],HT=[.3,-.12],HB=[.34,.0],RA=[-.5,.28];
  line([.5,.28],[.31,-.1],.035,chrome);line(HT,[.33,-.3],.03,chrome);line([.26,-.3],[.42,-.3],.035,chrome);line([.42,-.3],[.47,-.3],.05,W.grip);
  hx.save();const fr=(a,b,w)=>line(a,b,w,pat);hx.translate(0,0);fr(BB,ST,.06);fr(BB,HB,.065);fr(ST,HT,.055);fr(BB,RA,.04);fr(ST,RA,.035);fr(HT,HB,.07);hx.restore();
  line(ST,[-.2,-.24],.03,chrome);line([-.32,-.26],[-.08,-.24],.06,'#26262c');hx.beginPath();hx.arc(...P(...BB),.06*s,0,7);hx.fillStyle='#3a3a42';hx.fill();}
// little pictograms for the parts list
function partGlyph(id,cx,cy,s){hx.save();hx.translate(cx,cy);hx.lineCap='round';hx.lineJoin='round';hx.strokeStyle='#fff';hx.fillStyle='#fff';hx.lineWidth=s*.09;
  const L=(a,b,c,d)=>{hx.beginPath();hx.moveTo(a*s,b*s);hx.lineTo(c*s,d*s);hx.stroke();},C=(x,y,r,f)=>{hx.beginPath();hx.arc(x*s,y*s,r*s,0,7);f?hx.fill():hx.stroke();};
  if(id==='frame'){L(-.35,.25,.05,-.25);L(.05,-.25,.35,-.2);L(-.35,.25,.35,-.2);L(-.35,.25,.05,.25);L(.05,.25,.05,-.25);}
  else if(id==='wheels'){C(0,0,.38);C(0,0,.22);for(let i=0;i<8;i++){const a=i/8*Math.PI*2;L(Math.cos(a)*.38,Math.sin(a)*.38,Math.cos(a)*.46,Math.sin(a)*.46);}}
  else if(id==='drive'){C(-.12,0,.26);C(-.12,0,.08,1);C(.32,0,.1);L(-.12,-.26,.32,-.1);L(-.12,.26,.32,.1);}
  else if(id==='forks'){L(-.1,-.4,-.1,.3);L(.1,-.4,.1,.3);L(-.2,-.4,.2,-.4);hx.lineWidth=s*.05;for(let y=-.2;y<.2;y+=.1)L(-.18,y,-.02,y+.05);C(0,.35,.08);}
  else if(id==='bars'){L(-.42,-.1,-.25,-.1);L(-.25,-.1,-.12,.15);L(-.12,.15,.12,.15);L(.12,.15,.25,-.1);L(.25,-.1,.42,-.1);L(0,.15,0,.38);}
  else if(id==='brakes'){C(0,0,.34);hx.lineWidth=s*.12;hx.beginPath();hx.arc(0,0,.34*s,-2.4,-.7);hx.strokeStyle='#ff5a3a';hx.stroke();L(-.3,-.32,.3,-.32);}
  hx.restore();}
function statBar(x,y,w,label,v,add){T(label,x,y,12,...GR.w);const bx=x+84,bw=(w-84)/10;
  for(let i=0;i<10;i++){const on=i<v,nx=!on&&i<v+add;rr(bx+i*bw,y+1,bw-3,13,4);hx.fillStyle=on?'#ffb52e':nx?'#7cff4a':'rgba(255,255,255,.14)';hx.fill();}}
function statVal(part){return 2+plv(part)*1.6;}

// ---------------------------------------------------------------- main draw
function drawShop(){frontBG();header('shop','BMX BRIEFCASE');wallet(560,24);
  const tab=UI.shopTab|0;
  SHOP_TABS.forEach((t,i)=>{const x=148+i*172;rr(x,90,160,30,15);hx.fillStyle=i===tab?'#ffb52e':'rgba(255,255,255,.18)';hx.fill();hx.lineWidth=2;hx.strokeStyle='#fff';hx.stroke();
    if(i===0)icon('settings',x+20,105,26,i===tab?1:.6);else if(i===1)icon('env_gold',x+20,105,26,i===tab?1:.6);else swatch(x+9,96,22,18,BC.wrap,5);
    T(t,x+90,95,15,...(i===tab?GR.w:GR.k),'c');UI.rects.push({x,y:90,w:160,h:30,act:()=>{UI.shopTab=i;UI.menu=i===2?WRAPS.findIndex(w=>w.id===BC.wrap):0;}});});
  if(tab===0)drawParts();else if(tab===1)drawEnvelopes();else drawWraps();
  if(UI.open)drawOpening();
  else legend(tab===0?'{LSud} CHOOSE   {x} UPGRADE   {L1}{R1} TAB   {o} BACK':tab===1?'{LSlr} CHOOSE   {x} BUY + OPEN   {L1}{R1} TAB   {o} BACK':'{LS} CHOOSE   {x} EQUIP   {L1}{R1} TAB   {o} BACK');}
function drawParts(){const sel=UI.menu;
  PARTS.forEach((P,i)=>{const y=132+i*60,s=i===sel,l=plv(P.id),max=l>=PART_MAX,cost=max?0:PART_COST[l];
    bevel(24,y,452,54,s?.85:.6,s?'40,90,200':'16,30,84');if(s){rr(23,y-1,454,56,14);hx.lineWidth=3;hx.strokeStyle='#ffe14a';hx.stroke();}
    rr(32,y+6,42,42,10);hx.fillStyle='rgba(0,0,0,.35)';hx.fill();partGlyph(P.id,53,y+27,34);
    T(P.name,84,y+7,17,...(s?GR.y:GR.w));T(P.fx.join('  ·  '),84,y+30,11,...GR.k);
    for(let k=0;k<PART_MAX;k++){rr(262+k*22,y+30,18,12,3);hx.fillStyle=k<l?'#7cff4a':'rgba(255,255,255,.16)';hx.fill();}
    T('LV '+l,262,y+8,13,...GR.w);
    const afford=max||BC.cash>=cost;T(max?'MAX':money(cost),464,y+15,18,...(max?GR.y:afford?GR.w:GR.r),'r');UI.rects.push({x:24,y,w:452,h:54,i});});
  // the bike + its stats
  bevel(490,132,286,354,.7,'16,30,84');T('YOUR BIKE',633,140,15,...GR.y,'c');bike2D(633,218,120,BC.wrap);
  const P=PARTS[sel],nx=P&&plv(P.id)<PART_MAX;
  STAT_ROWS.forEach(([lab,part],i)=>{const v=Math.round(statVal(part)),add=nx&&part===P.id?Math.round(statVal(part)+1.6)-v:0;statBar(504,296+i*23,258,lab,v,add);});
  if(P){bevel(24,500,752,40,.7,'40,30,10');icon('tip',40,520,46);rich(P.desc,410,512,13,...GR.w,'c');}}
function drawEnvelopes(){const sel=UI.menu,E=ENVS[sel];
  ENVS.forEach((E0,i)=>{const x=30+i*150,y=132,s=i===sel,afford=BC.cash>=E0.price;
    bevel(x,y,140,200,s?.85:.6,s?'40,90,200':'16,30,84');if(s){rr(x-1,y-1,142,202,14);hx.lineWidth=3;hx.strokeStyle='#ffe14a';hx.stroke();}
    const bob=s?Math.sin(clock*4)*4:0;icon(E0.icon,x+70,y+70+bob,s?112:100);
    T(E0.name,x+70,y+132,18,...(s?GR.y:GR.w),'c');T(money(E0.price),x+70,y+160,17,...(afford?GR.w:GR.r),'c');UI.rects.push({x,y,w:140,h:200,i});});
  // odds for the selected envelope
  bevel(30,344,740,146,.7,'16,30,84');T(E.name+' ENVELOPE ODDS',50,352,15,...GR.y);
  const got=DROPS.filter(w=>BC.wraps.includes(w.id)).length;T('WRAPS COLLECTED: '+got+' / '+DROPS.length,750,352,13,...GR.w,'r');
  RARITY.forEach((R0,i)=>{const y=380+i*21,o=E.odds[i];hx.beginPath();hx.arc(58,y+8,6,0,7);hx.fillStyle=R0.col;hx.fill();T(R0.name,72,y,13,...GR.w);
    rr(190,y+2,440,12,5);hx.fillStyle='rgba(255,255,255,.12)';hx.fill();if(o>0){rr(190,y+2,Math.max(6,440*o/100),12,5);hx.fillStyle=R0.col;hx.fill();}
    T(o?o+'%':'-',750,y,13,...(o?GR.w:GR.k),'r');const own=DROPS.filter(w=>w.rar===i),h=own.filter(w=>BC.wraps.includes(w.id)).length;T(h+'/'+own.length,680,y,11,...GR.k,'r');});
  bevel(30,500,740,40,.7,'40,30,10');icon('tip',46,520,46);rich('EACH ENVELOPE HOLDS ONE WRAP. ALREADY GOT IT? YOU GET '+Math.round(DUPE_BACK*100)+'% OF THE PRICE BACK.',410,512,13,...GR.w,'c');}
function drawWraps(){const sel=clamp(UI.menu,0,WRAPS.length-1),W=WRAPS[sel],own=BC.wraps.includes(W.id);
  WRAPS.forEach((W0,i)=>{const col=i%5,row=Math.floor(i/5),x=26+col*90,y=132+row*72,s=i===sel,has=BC.wraps.includes(W0.id),R0=RARITY[W0.rar];
    if(has)swatch(x,y,82,62,W0.id);else{rr(x,y,82,62,10);hx.fillStyle='rgba(0,0,20,.6)';hx.fill();T('?',x+41,y+14,30,...GR.k,'c');}
    rr(x,y+54,82,8,4);hx.fillStyle=R0.col;hx.fill();
    rr(x+.5,y+.5,81,61,10);hx.lineWidth=s?4:2;hx.strokeStyle=s?'#ffe14a':W0.id===BC.wrap?'#7cff4a':'rgba(255,255,255,.5)';hx.stroke();
    if(W0.id===BC.wrap)icon('success',x+72,y+10,22);UI.rects.push({x,y,w:82,h:62,i});});
  bevel(488,132,288,354,.7,'16,30,84');const R0=RARITY[W.rar];
  if(own)bike2D(632,230,150,W.id);else{hx.save();hx.globalAlpha=.25;bike2D(632,230,150,'primer');hx.restore();T('?',632,190,50,...GR.k,'c');}
  T(own?W.name:'???',632,330,20,...GR.y,'c');T(R0.name,632,358,14,R0.col,R0.col,'c');
  T(W.id===BC.wrap?'EQUIPPED':own?'PRESS {x} TO EQUIP':'FIND IT IN AN ENVELOPE',632,390,13,...GR.w,'c');
  if(W.id!==BC.wrap&&own)rich('{x} EQUIP',632,420,15,...GR.y,'c');
  const got=DROPS.filter(w=>BC.wraps.includes(w.id)).length;T('COLLECTED  '+got+' / '+DROPS.length,632,458,13,...GR.k,'c');}
// ---------------------------------------------------------------- envelope opening (the reel)
function drawOpening(){const O=UI.open,E=ENVS[O.env],CW=128;O.t=Math.min(O.dur,O.t+DT_UI());
  hx.fillStyle='rgba(0,0,12,.9)';hx.fillRect(0,0,800,600);
  icon(E.icon,400,116,96+Math.sin(clock*5)*4);T('OPENING '+E.name+' ENVELOPE',400,168,26,...GR.y,'c');
  const p=O.t/O.dur,ease=1-Math.pow(1-p,4),target=40*CW+O.jit,off=target*ease;
  const idx=Math.floor((off+CW/2)/CW);if(idx!==O.last&&!O.done){O.last=idx;tone(1500-p*700,1500-p*700,.03,'square',.045);}
  // reel window
  rr(20,214,760,150,16);hx.fillStyle='rgba(255,255,255,.08)';hx.fill();hx.save();rr(20,214,760,150,16);hx.clip();
  for(let i=0;i<O.reel.length;i++){const x=400-off+i*CW-CW/2+4;if(x<-CW||x>820)continue;const W=O.reel[i],R0=RARITY[W.rar],win=O.done&&i===40;
    rr(x,226,CW-8,126,10);hx.fillStyle=win?'rgba(255,240,180,.25)':'rgba(10,16,40,.9)';hx.fill();swatch(x+10,236,CW-28,62,W.id,8);
    const gr=hx.createLinearGradient(0,330,0,352);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,R0.col);hx.fillStyle=gr;hx.fillRect(x,318,CW-8,34);
    T(W.name,x+(CW-8)/2,306,11,...GR.w,'c');}
  hx.restore();hx.fillStyle='#ffe14a';hx.fillRect(398,206,4,166);hx.beginPath();hx.moveTo(390,206);hx.lineTo(410,206);hx.lineTo(400,218);hx.fill();hx.beginPath();hx.moveTo(390,372);hx.lineTo(410,372);hx.lineTo(400,360);hx.fill();
  if(O.t>=O.dur&&!O.done){O.done=true;UI.menu=0;const r=O.win.rar;if(r>=3){sfx.win();VIEW.flash=.3;}else sfx.got();}
  if(O.done){const W=O.win,R0=RARITY[W.rar];
    const g=hx.createRadialGradient(400,470,10,400,470,260);g.addColorStop(0,R0.col+'66');g.addColorStop(1,'rgba(0,0,0,0)');hx.fillStyle=g;hx.fillRect(100,380,600,180);
    bike2D(250,468,110,W.id);T(W.name,560,394,30,...GR.y,'c');T(R0.name,560,432,16,R0.col,R0.col,'c');
    T(O.dupe?'DUPLICATE  +'+money(O.back):'NEW WRAP!',560,456,16,...(O.dupe?GR.k:GR.y),'c');
    drawMenuRow(openChoices(),560,498);legend('{LSlr} CHOOSE   {x} OK   {o} DONE');}
  else legend('{x} SKIP');}
let _uiT=performance.now();function DT_UI(){const n=performance.now(),d=Math.min(.1,(n-_uiT)/1000);_uiT=n;return d;}
// a row of small pill buttons
function drawMenuRow(items,cx,y){const w=150,gap=10,x0=cx-(items.length*w+(items.length-1)*gap)/2;
  items.forEach((it,i)=>{const x=x0+i*(w+gap),s=i===UI.menu;rr(x,y,w,34,17);const g=hx.createLinearGradient(0,y,0,y+34);
    if(s){g.addColorStop(0,'#fff2a8');g.addColorStop(1,'#ff9a1a');}else{g.addColorStop(0,'#7fb4ff');g.addColorStop(1,'#2a5fd0');}hx.fillStyle=g;hx.fill();hx.lineWidth=2;hx.strokeStyle='#fff';hx.stroke();
    T(it[0],x+w/2,y+8,15,...(s?GR.w:GR.w),'c');UI.rects.push({x,y,w,h:34,i});});}

// the equipped wrap goes on as soon as the game loads; animated wraps tick every frame
applyWrap(player,BC.wrap&&BC.wrap!=='stock'&&WRAP[BC.wrap]?BC.wrap:null);
MAPFX.push(()=>{if(player.wrapId)wrapTick(player.wrapId);for(const r of racers)if(r.remote&&r.wrapId)wrapTick(r.wrapId);});
