'use strict';
// ================= scoring + HUD (player only)
let comboHide=0;
function airParts(A,final){
  const parts=[];let pts=0;
  const sd=Math.round(Math.abs(A.spin)/Math.PI)*180;if(sd>=180){parts.push(String(sd));pts+=sd*1.4;}
  const fl=Math.round(Math.abs(A.flip)/(2*Math.PI));
  if(fl>0){parts.push((fl===2?'DOUBLE ':fl===3?'TRIPLE ':fl>3?fl+'X ':'')+(A.flip>0?'BACKFLIP':'FRONTFLIP'));pts+=900*fl*fl;}
  const tr=A.tricks;let i=0;while(i<tr.length){let j=i;while(j<tr.length&&tr[j]===tr[i])j++;const n=j-i;parts.push((n===2?'DOUBLE ':n===3?'TRIPLE ':n>3?n+'X ':'')+TRICKS[tr[i]].name);pts+=TRICKS[tr[i]].pts*n*(n>1?1.5:1);i=j;}
  if(!final&&A.cur)parts.push(TRICKS[A.cur.id].name+'...');
  return{parts,pts};}
function scoreLanding(r,A,sketchy,fakie){
  let{parts,pts}=airParts(A,true);
  if(!parts.length){if(r.isPlayer&&A.t>.75){parts.push('BIG AIR');pts+=A.t*150;}else{if(r.isPlayer)hideCombo();return;}}
  if(fakie)parts.push('REVERT');
  pts+=A.t*120;const mult=parts.length;let total=Math.round(pts*mult/10)*10;if(sketchy)total=Math.round(total*.5/10)*10;
  r.S.score+=total;
  if(!r.isPlayer)return;
  const dist=Math.hypot(r.cb.position.x-A.x0,r.cb.position.z-A.z0),hgt=Math.max(0,A.maxY-A.y0),fl=Math.round(Math.abs(A.flip)/(2*Math.PI)),rot=Math.round(Math.abs(A.spin)/Math.PI)*180;
  const lvl=Math.min(4,fl+Math.floor(rot/360)),names=['STUNT BONUS','SICK STUNT BONUS','DOUBLE SICK STUNT BONUS','TRIPLE SICK STUNT BONUS','QUADRUPLE SICK STUNT BONUS'];
  const cash=Math.round(total/10+dist*4+hgt*25);r.S.cash=(r.S.cash||0)+cash;
  showBonus((sketchy?'SKETCHY ':'')+names[lvl]+': $'+cash,'DISTANCE '+dist.toFixed(1)+'m · HEIGHT '+hgt.toFixed(1)+'m · FLIPS '+fl+' · ROTATION '+rot+'°',parts.join(' + ')+(sketchy?'':'  ·  BOOST!'));
  const word=total<600?'NICE!':total<1600?'RAD!':total<3500?'SICK!':total<7000?'GNARLY!':'LEGENDARY!';
  pop(word,total<1600?'#2ee6ff':total<3500?'#ffe14a':'#ff3d8b');sfx.score(total>=3500);if(total>=3500)VIEW.flash=.25;}
function stuntTrack(r,dt){if(!r.isPlayer)return;const S=r.S,w0=r.wheels[0],w1=r.wheels[1];
  const wh=!S.bailing&&!S.air&&w0.contact&&!w1.contact&&tF.y>.12,so=!S.bailing&&!S.air&&w1.contact&&!w0.contact&&tF.y<-.1,kind=wh?'WHEELIE':so?'STOPPIE':null;
  if(kind&&r.st&&r.st.k===kind){r.st.t+=dt;r.st.d+=Math.hypot(S.vel.x,S.vel.z)*dt;
    if(r.st.t>.5)setLive(r.st.k+'   '+r.st.d.toFixed(1)+'m   '+r.st.t.toFixed(1)+'s');}
  else{if(r.st&&!S.bailing&&r.st.t>(r.st.k==='WHEELIE'?1.2:.6)){const cash=Math.round(r.st.d*3+r.st.t*20);S.cash=(S.cash||0)+cash;showBonus(r.st.k+' BONUS: $'+cash,'DISTANCE '+r.st.d.toFixed(1)+'m · TIME '+r.st.t.toFixed(1)+'s');sfx.score(false);}
    r.st=kind?{k:kind,t:0,d:0}:null;}}
// minimap
const mb={x0:Math.min(...TX),x1:Math.max(...TX),z0:Math.min(...TZ),z1:Math.max(...TZ)};const msc=Math.min(134/(mb.x1-mb.x0),94/(mb.z1-mb.z0));
const mp=(x,z)=>[75+(x-(mb.x0+mb.x1)/2)*msc,55+(z-(mb.z0+mb.z1)/2)*msc];


// ================= particles
const dusts=[];
for(let i=0;i<50;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tDust,color:'#c9a77c',transparent:true,depthWrite:false,opacity:0}));s.visible=false;scene.add(s);dusts.push({s,v:new V3(),l:0,ml:1});}
let dI=0;
function dust(p,n,spread,up,color){n*=PMUL[SET.particles];n=Math.floor(n)+(R()<n%1?1:0);for(let i=0;i<n;i++){const d=dusts[dI++%dusts.length];d.s.visible=true;d.s.position.set(p.x+(R()-.5)*.4,p.y+.1,p.z+(R()-.5)*.4);d.s.material.color.set(color||DUSTC);
  d.v.set((R()-.5)*spread*4,up*2+R()*up*2,(R()-.5)*spread*4);d.l=d.ml=.5+R()*.4;d.s.scale.setScalar(.3);}}
function updateDust(dt){for(const d of dusts){if(d.l<=0)continue;d.l-=dt;d.s.position.addScaledVector(d.v,dt);d.v.multiplyScalar(Math.exp(-dt*3));
  d.s.scale.setScalar(.3+(1-d.l/d.ml)*.9);d.s.material.opacity=Math.max(0,d.l/d.ml)*.7*DUSTA;if(d.l<=0)d.s.visible=false;}}

// ================= weapons + buffs (Trike Racers style)
// weapons come out of the ? boxes. buffs come out of rarer gold crates (each rider gets 1 to 3 a race)
const ITEMS={rocket:'BOTTLE ROCKET',bazooka:'ROCKET LAUNCHER',glove:'BOXING GLOVE',plunger:'PLUNGER GUN',balloon:'WATER BALLOONS',ball:'BOWLING BALL',
  tacks:'TACKS',cushion:'WHOOPEE CUSHION',oil:'OIL SLICK',cloud:'THUNDERCLOUD',magnet:'GIANT MAGNET',shrink:'SHRINK RAY'};
const BUFFS={boost:'ROCKET BOOST',jetpack:'JETPACK',hamster:'HAMSTER BALL',shield:'BUBBLE SHIELD',spring:'SUPER SPRING'};
const ITEM_KIND={rocket:'FIRE FORWARD',bazooka:'FIRE FORWARD',glove:'FIRE FORWARD',plunger:'FIRE FORWARD',balloon:'FIRE FORWARD',ball:'FIRE FORWARD',
  tacks:'DROP BEHIND',cushion:'DROP BEHIND',oil:'DROP BEHIND',cloud:'HITS THE LEADER',magnet:'HITS EVERYONE AHEAD',shrink:'HITS EVERYONE AHEAD'};
const ITEM_IDS=Object.keys(ITEMS),BUFF_IDS=Object.keys(BUFFS);
const CHARGES={bazooka:3,balloon:3,boost:3};
Object.assign(sfx,{
  pfft(v=1){tone(120,48,.7,'sawtooth',.2*v,0,45);noise(.6,.16*v,'lowpass',260);},
  boing(v=1){tone(150,640,.22,'sine',.25*v,0,40);tone(640,230,.22,'triangle',.12*v,.18);},
  zap(v=1){noise(.3,.4*v,'highpass',2400);tone(1500,180,.28,'square',.09*v);},
  thwop(v=1){tone(520,170,.13,'sine',.26*v);noise(.05,.15*v,'bandpass',900);},
  hiss(v=1){noise(.8,.2*v,'highpass',3200);},
  magnet(v=1){tone(70,90,1,'sawtooth',.1*v,0,25);tone(140,150,1,'square',.04*v);},
  shrink(v=1){tone(1700,180,.6,'sine',.16*v,0,90);},
  jet(v=1){noise(1.2,.28*v,'bandpass',700);tone(120,300,1,'sawtooth',.06*v);},
  ham(v=1){tone(300,520,.18,'triangle',.15*v);tone(520,820,.2,'triangle',.1*v,.12);}});
function drawIcon(g,id){g.clearRect(0,0,64,64);g.lineJoin='round';g.lineCap='round';g.lineWidth=3;g.strokeStyle='#111';
  const P=(pts,fill)=>{g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fillStyle=fill;g.fill();g.stroke();};
  const C=(x,y,r,fill)=>{g.beginPath();g.arc(x,y,r,0,7);g.fillStyle=fill;g.fill();g.stroke();};
  const E=(x,y,rx,ry,a,fill)=>{g.beginPath();g.ellipse(x,y,rx,ry,a,0,7);g.fillStyle=fill;g.fill();g.stroke();};
  const shine=(x,y,rx,ry,a)=>{g.fillStyle='rgba(255,255,255,.6)';g.beginPath();g.ellipse(x,y,rx,ry,a,0,7);g.fill();};
  if(id==='boost'){P([[8,14],[30,32],[8,50],[18,32]],'#ffe14a');P([[28,14],[50,32],[28,50],[38,32]],'#ff7a1a');}
  else if(id==='rocket'){g.save();g.translate(32,32);g.rotate(-Math.PI/4);P([[-16,6],[-24,0],[-16,-6]],'#ffb21a');
    P([[-14,-7],[10,-7],[20,0],[10,7],[-14,7]],'#e8302c');P([[10,-7],[20,0],[10,7]],'#ffffff');P([[-14,-7],[-8,-7],[-16,-15]],'#2a64d8');P([[-14,7],[-8,7],[-16,15]],'#2a64d8');g.restore();}
  else if(id==='bazooka'){g.save();g.translate(32,34);g.rotate(-.35);P([[-26,-8],[18,-8],[18,8],[-26,8]],'#5f8f3a');P([[18,-11],[26,-11],[26,11],[18,11]],'#3b5a24');P([[-30,-11],[-24,-11],[-24,11],[-30,11]],'#3b5a24');
    P([[26,-6],[34,0],[26,6]],'#e8302c');P([[-6,8],[0,8],[-2,20],[-8,20]],'#2b2b2b');P([[-2,-8],[6,-8],[6,-14],[-2,-14]],'#2b2b2b');g.fillStyle='#ffe14a';g.fillRect(-18,-3,30,6);g.restore();}
  else if(id==='glove'){g.lineWidth=4;g.strokeStyle='#8a9099';g.beginPath();g.moveTo(6,50);for(let i=0;i<5;i++)g.lineTo(10+i*4,i%2?44:56);g.stroke();g.lineWidth=3;g.strokeStyle='#111';
    P([[24,42],[34,52],[30,58],[20,48]],'#ffffff');C(38,30,17,'#e8302c');C(26,24,8,'#e8302c');shine(33,22,6,3,-.6);}
  else if(id==='plunger'){g.lineWidth=7;g.strokeStyle='#111';g.beginPath();g.moveTo(10,54);g.lineTo(38,26);g.stroke();g.lineWidth=4;g.strokeStyle='#c98a4b';g.beginPath();g.moveTo(10,54);g.lineTo(38,26);g.stroke();g.lineWidth=3;g.strokeStyle='#111';
    g.save();g.translate(42,22);g.rotate(Math.PI/4);g.beginPath();g.arc(0,0,13,Math.PI,0);g.closePath();g.fillStyle='#d62a2a';g.fill();g.stroke();g.restore();}
  else if(id==='balloon'){E(32,28,17,20,0,'#3aa8ff');P([[29,47],[35,47],[32,52]],'#3aa8ff');g.beginPath();g.moveTo(32,52);g.bezierCurveTo(26,56,38,58,32,62);g.stroke();shine(25,20,5,8,.3);
    g.fillStyle='#6fd0ff';for(const [x,y] of[[10,14],[54,12],[52,40]]){g.beginPath();g.arc(x,y,3,0,7);g.fill();}}
  else if(id==='oil'){g.beginPath();g.moveTo(10,40);g.bezierCurveTo(6,24,22,20,30,26);g.bezierCurveTo(38,14,58,22,54,36);g.bezierCurveTo(60,48,40,54,32,50);g.bezierCurveTo(22,56,8,52,10,40);
    g.fillStyle='#1b1b24';g.fill();g.stroke();g.fillStyle='rgba(140,200,255,.7)';g.beginPath();g.ellipse(26,34,8,3,-.3,0,7);g.fill();g.fillStyle='rgba(255,120,220,.5)';g.beginPath();g.ellipse(40,40,6,2,.2,0,7);g.fill();}
  else if(id==='ball'){C(32,32,22,'#2a1f6e');g.fillStyle='#000';for(const [x,y] of[[26,22],[34,20],[30,29]]){g.beginPath();g.arc(x,y,3,0,7);g.fill();}
    g.fillStyle='rgba(255,255,255,.55)';g.beginPath();g.ellipse(22,40,6,3,-.6,0,7);g.fill();}
  else if(id==='tacks'){for(const [x,y] of[[16,40],[34,30],[48,46],[28,52]]){P([[x-7,y+4],[x+7,y+4],[x,y-14]],'#d9dee5');E(x,y+5,8,3,0,'#b7bcc4');}}
  else if(id==='cushion'){E(30,38,22,14,0,'#ff6fb5');P([[48,30],[60,24],[60,34],[50,38]],'#ff6fb5');shine(22,32,8,4,-.3);
    g.strokeStyle='#ffffff';g.lineWidth=3;g.beginPath();g.arc(28,38,8,.4,2.6);g.stroke();g.strokeStyle='#111';g.font='bold 13px sans-serif';g.fillStyle='#fff';g.lineWidth=3;g.strokeText('PFFT',12,15);g.fillText('PFFT',12,15);}
  else if(id==='cloud'){P([[30,34],[40,34],[32,46],[42,46],[22,62],[28,48],[20,48]],'#ffe14a');for(const [x,y,r] of[[18,26,11],[32,20,14],[46,26,11]])C(x,y,r,'#5d5d70');g.fillStyle='#5d5d70';g.fillRect(12,24,40,12);
    g.fillStyle='rgba(255,255,255,.25)';g.beginPath();g.arc(28,15,6,0,7);g.fill();}
  else if(id==='magnet'){g.lineWidth=18;g.strokeStyle='#111';g.beginPath();g.moveTo(16,10);g.lineTo(16,32);g.arc(32,32,16,Math.PI,0,true);g.lineTo(48,10);g.stroke();
    g.lineWidth=12;g.strokeStyle='#e8302c';g.beginPath();g.moveTo(16,18);g.lineTo(16,32);g.arc(32,32,16,Math.PI,0,true);g.lineTo(48,18);g.stroke();
    g.lineWidth=3;g.strokeStyle='#111';P([[10,6],[22,6],[22,18],[10,18]],'#d9dee5');P([[42,6],[54,6],[54,18],[42,18]],'#d9dee5');}
  else if(id==='shrink'){g.strokeStyle='#7cff4a';g.lineWidth=3;for(let i=0;i<3;i++){g.beginPath();g.ellipse(46+i*6,22-i*4,3,7+i*2,.5,0,7);g.stroke();}g.strokeStyle='#111';
    P([[8,30],[30,22],[40,26],[40,36],[30,40],[8,36]],'#8a4dff');P([[14,36],[24,38],[20,54],[10,52]],'#5a2bb8');C(36,31,4,'#7cff4a');}
  else if(id==='spring'){g.lineWidth=5;g.strokeStyle='#111';g.beginPath();g.moveTo(16,52);for(let i=0;i<6;i++)g.lineTo(i%2?18:46,46-i*6);g.lineTo(32,12);g.stroke();
    g.lineWidth=3;g.strokeStyle='#c9d0d8';g.beginPath();g.moveTo(16,52);for(let i=0;i<6;i++)g.lineTo(i%2?18:46,46-i*6);g.lineTo(32,12);g.stroke();P([[10,52],[54,52],[54,58],[10,58]],'#e8302c');}
  else if(id==='shield'){const gr=g.createRadialGradient(26,24,2,32,32,24);gr.addColorStop(0,'#e8fdff');gr.addColorStop(.6,'#6fe7ff');gr.addColorStop(1,'#1a8bd0');C(32,32,22,gr);
    g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=3;g.beginPath();g.arc(32,32,15,3.6,4.6);g.stroke();}
  else if(id==='jetpack'){P([[24,44],[30,58],[36,44]],'#ffb21a');P([[40,44],[46,58],[52,44]],'#ffb21a');P([[28,48],[30,54],[32,48]],'#fff6a0');P([[44,48],[46,54],[48,48]],'#fff6a0');
    for(const x of[18,34]){P([[x,14],[x+12,14],[x+12,44],[x,44]],'#c9d0d8');P([[x,14],[x+6,4],[x+12,14]],'#e8302c');}P([[14,22],[50,22],[50,28],[14,28]],'#2a64d8');}
  else if(id==='hamster'){const gr=g.createRadialGradient(24,22,2,32,32,26);gr.addColorStop(0,'rgba(240,255,255,.95)');gr.addColorStop(1,'rgba(120,210,255,.55)');C(32,32,25,gr);
    C(32,38,11,'#d99a56');C(25,28,4,'#d99a56');C(39,28,4,'#d99a56');C(32,31,8,'#d99a56');g.fillStyle='#111';g.fillRect(28,29,2,3);g.fillRect(34,29,2,3);g.fillStyle='#ff8fb0';g.fillRect(31,33,2,2);
    g.strokeStyle='rgba(255,255,255,.95)';g.lineWidth=3;g.beginPath();g.arc(32,32,20,3.5,4.5);g.stroke();}}
const ICONS={};for(const id of[...ITEM_IDS,...BUFF_IDS]){const c=document.createElement('canvas');c.width=c.height=64;drawIcon(c.getContext('2d'),id);ICONS[id]=c;}
// question-mark boxes
const tQ=tex(64,64,(g,w,h)=>{const gr=g.createLinearGradient(0,0,64,64);gr.addColorStop(0,'#ff8a1a');gr.addColorStop(.5,'#ff3d3d');gr.addColorStop(1,'#c0186a');g.fillStyle=gr;g.fillRect(0,0,64,64);
  g.strokeStyle='#fff';g.lineWidth=4;g.strokeRect(3,3,58,58);g.font='bold 46px "Trebuchet MS",Tahoma,sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=6;g.strokeStyle='#5a0000';g.strokeText('?',32,35);g.fillStyle='#fff';g.fillText('?',32,35);},true);
const BOXES=[],boxGeo=new THREE.BoxGeometry(.85,.85,.85),boxMat=phm({map:tQ,shininess:110,specular:'#ffffff',transparent:true,opacity:.9});
if(ARENA){for(const [x,z] of FY.boxes){const y=heightAt(x,z)+1.05,m=new THREE.Mesh(boxGeo,boxMat);m.position.set(x,y,z);scene.add(m);BOXES.push({m,x,y,z,t:0,ph:R()*6,k:0});}}
else{const used=[];for(const f of[.1,.34,.6,.85]){let k=Math.round(f*Ns);for(let g=0;g<60&&(nearJump(k)||Math.hypot(TX[k],TZ[k])<16||Math.abs(k)<14||Math.abs(k-Ns)<14);g++)k=(k+3)%Ns;
  for(const l of[-2.7,-.9,.9,2.7]){const x=TX[k]+RX[k]*l,z=TZ[k]+RZ[k]*l,y=heightAt(x,z)+1.05;const m=new THREE.Mesh(boxGeo,boxMat);m.position.set(x,y,z);scene.add(m);BOXES.push({m,x,y,z,t:0,ph:R()*6,k});}}}
const SHARDS=[];{const sg=new THREE.BoxGeometry(.18,.18,.18);for(let i=0;i<32;i++){const m=new THREE.Mesh(sg,boxMat);m.visible=false;scene.add(m);SHARDS.push({m,v:new V3(),l:0});}}
let shI=0;
function shatter(p,mat){for(let i=0;i<8;i++){const s=SHARDS[shI++%SHARDS.length];s.m.material=mat||boxMat;s.m.visible=true;s.m.position.copy(p);s.v.set((R()-.5)*7,2+R()*4,(R()-.5)*7);s.l=.7;}}
// what's in the box depends on where you are: the leader mostly gets things to drop behind, the back of the pack gets the big guns
function pickItem(r){const rk=raceRank(),n=rk.length,f=n>1?rk.indexOf(r)/(n-1):1;
  const A={rocket:4,bazooka:3,glove:12,plunger:5,balloon:10,ball:12,tacks:20,cushion:18,oil:16,cloud:0,magnet:0,shrink:0},
        B={rocket:15,bazooka:13,glove:6,plunger:12,balloon:7,ball:8,tacks:3,cushion:3,oil:3,cloud:11,magnet:10,shrink:9},w={};for(const k in A)w[k]=A[k]*(1-f)+B[k]*f;
  let t=0;for(const k in w)t+=w[k];let x=R()*t;for(const k in w){x-=w[k];if(x<=0)return k;}return 'oil';}
function pickBuff(r){const rk=raceRank(),n=rk.length,f=n>1?rk.indexOf(r)/(n-1):1;
  const A={boost:20,jetpack:14,hamster:14,shield:32,spring:20},B={boost:24,jetpack:32,hamster:26,shield:8,spring:10},w={};for(const k in A)w[k]=A[k]*(1-f)+B[k]*f;
  let t=0;for(const k in w)t+=w[k];let x=R()*t;for(const k in w){x-=w[k];if(x<=0)return k;}return 'boost';}
function updateBoxes(dt){
  const on=NET.inRace||SET.items;
  for(const b of BOXES){if(!on){b.m.visible=false;continue;}
    if(b.t>0){b.t-=dt;b.m.visible=b.t<.4;const s=clamp(1-b.t/.4,0,1);b.m.scale.setScalar(s*s*(3-2*s)+.001);}
    else{b.m.visible=true;b.m.scale.setScalar(1);}
    b.m.rotation.y+=dt*1.6;b.m.rotation.x=Math.sin(clock*1.3+b.ph)*.3;b.m.position.y=b.y+Math.sin(clock*2.2+b.ph)*.12;
    if(b.t>0||(RACE.state!=='race'&&RACE.state!=='done'))continue;
    for(const r of racers){if(r.S.bailing||r.remote)continue;const p=r.root.position;
      if((p.x-b.x)**2+(p.z-b.z)**2<1.3&&Math.abs(p.y+.2-b.y)<1.3+(r.jetH||0)){b.t=4;shatter(b.m.position);if(NET.inRace&&r===player)netSend({t:'e',k:'box',i:BOXES.indexOf(b)});
        if(near(r)>.02)sfx.pickup(near(r));
        if(!r.item&&!(r.roll>0)){r.roll=1.1;r.rollPick=pickItem(r);r.rollT=0;}break;}}}
  for(const s of SHARDS){if(s.l<=0)continue;s.l-=dt;s.v.y-=14*dt;s.m.position.addScaledVector(s.v,dt);s.m.rotation.x+=dt*9;s.m.rotation.z+=dt*7;s.m.scale.setScalar(Math.max(.01,s.l/.7));if(s.l<=0)s.m.visible=false;}
  updateBuffs(dt);}
function updateRoulette(r,dt){
  if(r.roll>0){r.roll-=dt;
    if(r.isPlayer){r.rollT-=dt;if(r.rollT<=0){r.rollT=.07;r.rollShow=ITEM_IDS[(ITEM_IDS.indexOf(r.rollShow)+1+((R()*3)|0))%ITEM_IDS.length]||'rocket';sfx.tick2();}}
    if(r.roll<=0){r.item=r.rollPick;r.itemT=0;r.charges=0;if(r.isPlayer){sfx.got();UI.itemBump=.3;}}}
  if(r.broll>0){r.broll-=dt;
    if(r.isPlayer){r.brollT=(r.brollT||0)-dt;if(r.brollT<=0){r.brollT=.07;r.brollShow=BUFF_IDS[(BUFF_IDS.indexOf(r.brollShow)+1)%BUFF_IDS.length]||'boost';sfx.tick2();}}
    if(r.broll<=0){r.buff=r.brollPick;r.buffT=0;r.bcharges=0;if(r.isPlayer){[988,1319,1568].forEach((f,i)=>tone(f,f,.1,'square',.07,i*.06));UI.buffBump=.35;}}}}
// ---- gold buff crates: a few spots per lap. each rider gets their own 1-3 crates a race (you only see yours)
const tStar=tex(64,64,(g)=>{const gr=g.createLinearGradient(0,0,64,64);gr.addColorStop(0,'#fff6a0');gr.addColorStop(.45,'#ffc21a');gr.addColorStop(1,'#d07a00');g.fillStyle=gr;g.fillRect(0,0,64,64);
  g.strokeStyle='#fff';g.lineWidth=4;g.strokeRect(3,3,58,58);g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?9:22;g.lineTo(32+Math.cos(a)*rr,33+Math.sin(a)*rr);}g.closePath();
  g.lineWidth=5;g.strokeStyle='#7a3a00';g.stroke();g.fillStyle='#ffffff';g.fill();},true);
const crateMat=phm({map:tStar,shininess:150,specular:'#ffffff'}),crateGeo=new THREE.BoxGeometry(1.45,1.45,1.45);
const tCrateGlow=tex(64,64,(g)=>{const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,240,140,.9)');gr.addColorStop(.5,'rgba(255,190,40,.35)');gr.addColorStop(1,'rgba(255,160,0,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);},true);
const BSPOTS=[];
if(ARENA)for(const [x,z] of FY.crates){const y=heightAt(x,z)+1.45,m=new THREE.Mesh(crateGeo,crateMat);m.position.set(x,y,z);m.visible=false;scene.add(m);
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:tCrateGlow,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));glow.scale.setScalar(4.6);glow.position.set(x,y,z);glow.visible=false;scene.add(glow);BSPOTS.push({k:0,x,y,z,m,glow,show:false});}
else{const far=k=>BOXES.every(b=>Math.abs(((b.k-k)%Ns+Ns+Ns/2)%Ns-Ns/2)>9);
 for(const [f,l] of[[.22,-1.3],[.48,1.3],[.73,0]]){let k=Math.round(f*Ns);for(let g=0;g<60&&(nearJump(k)||!far(k)||Math.hypot(TX[k],TZ[k])<16);g++)k=(k+3)%Ns;
  const x=TX[k]+RX[k]*l,z=TZ[k]+RZ[k]*l,y=heightAt(x,z)+1.45,m=new THREE.Mesh(crateGeo,crateMat);m.position.set(x,y,z);m.visible=false;scene.add(m);
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:tCrateGlow,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));glow.scale.setScalar(4.6);glow.position.set(x,y,z);glow.visible=false;scene.add(glow);
  BSPOTS.push({k,x,y,z,m,glow,show:false});}}
const slotP=s=>Math.floor(s/BSPOTS.length)*Ns+BSPOTS[s%BSPOTS.length].k;
function planBuffs(r){const tot=LAPS*BSPOTS.length,first=tot>3?1:0,u=R(),K=Math.min(tot-first,u<.3?1:u<.75?2:3),span=(tot-first)/K,s=new Set();
  for(let i=0;i<K;i++)s.add(first+Math.min(tot-1-first,Math.floor(span*i+R()*span)));r.bslots=[...s];}
function updateBuffs(dt){const on=NET.inRace||SET.items;for(const s of BSPOTS)s.show=false;
  if(ARENA)fyCrates(dt);
  else if(on&&(RACE.state==='race'||RACE.state==='done'))for(const r of racers){if(r.remote||r.finished||!r.bslots)continue;
    for(let i=r.bslots.length-1;i>=0;i--){const sl=r.bslots[i],sp=BSPOTS[sl%BSPOTS.length],d=r.prog-slotP(sl);
      if(d>4){r.bslots.splice(i,1);   // rode past it (or your hands were full): it moves to a later crate
        const tot=LAPS*BSPOTS.length;let n=sl+1;while(n<tot&&(r.bslots.includes(n)||slotP(n)<r.prog+8))n++;if(n<tot)r.bslots.push(n);continue;}
      const free=!r.buff&&!(r.broll>0);if(d<-(Ns-6)||!free)continue;
      if(r.isPlayer)sp.show=true;
      if(d>-3&&!r.S.bailing){const p=r.root.position;if((p.x-sp.x)**2+(p.z-sp.z)**2<(r.isPlayer?4.6:9)){r.bslots.splice(i,1);r.broll=.8;r.brollPick=pickBuff(r);r.brollT=0;
        if(r.isPlayer){shatter(sp.m.position,crateMat);sfx.pickup(1);tone(1320,2640,.25,'sine',.1,.1);pop('BUFF CRATE!','#ffe14a',true);VIEW.flash=Math.max(VIEW.flash||0,.08);}}}}}
  for(const s of BSPOTS){s.m.visible=s.glow.visible=s.show;if(!s.show)continue;s.m.rotation.y+=dt*1.2;s.m.rotation.z=Math.sin(clock*1.7)*.18;s.m.position.y=s.y+Math.sin(clock*2)*.15;
    s.glow.position.copy(s.m.position);s.glow.material.opacity=.65+Math.sin(clock*5)*.25;}}
// ---- hits
// jetpacks and hamster balls shrug everything off; a bubble shield pops instead of you going down
function hitBlock(r){if(r.jetT>0||r.hamT>0||r.spawnT>0)return true;if(r.shieldT>0){r.shieldT=0;r.shieldPop=true;return true;}return false;}
// cartoon words that pop up over whoever got hit
const COMICS=[],comicTex={};for(let i=0;i<5;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({transparent:true,depthWrite:false,depthTest:false}));s.visible=false;s.renderOrder=5;scene.add(s);COMICS.push({s,l:0});}
let cmI=0;
function comic(word,p,col='#ffe14a'){if(p.distanceTo(player.root.position)>45)return;const key=word+col;
  if(!comicTex[key])comicTex[key]=tex(256,96,(g)=>{g.font='italic 900 62px "Trebuchet MS",Impact,sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
    g.lineWidth=14;g.strokeStyle='#111';g.strokeText(word,128,50);const gr=g.createLinearGradient(0,20,0,80);gr.addColorStop(0,'#ffffff');gr.addColorStop(.45,col);gr.addColorStop(1,col);g.fillStyle=gr;g.fillText(word,128,50);},true);
  const c=COMICS[cmI++%COMICS.length];c.s.material.map=comicTex[key];c.s.material.needsUpdate=true;c.s.position.copy(p);c.s.position.y+=1.9;c.s.visible=true;c.l=1;c.rot=(R()-.5)*.5;}
// ---- using weapons
const SLICKS=[],ROCKETS=[],BALLS=[],GLOVES=[],BALLOONS=[],TRAPS=[],CLOUDS=[];
const tOil=tex(64,64,(g)=>{g.fillStyle='rgba(0,0,0,0)';g.clearRect(0,0,64,64);g.fillStyle='#121218';g.beginPath();g.moveTo(6,34);g.bezierCurveTo(2,14,26,4,36,12);g.bezierCurveTo(54,6,64,28,56,40);g.bezierCurveTo(62,56,36,62,28,56);g.bezierCurveTo(14,62,8,50,6,34);g.fill();
  g.globalAlpha=.55;g.fillStyle='#7fc8ff';g.beginPath();g.ellipse(24,28,10,4,-.4,0,7);g.fill();g.fillStyle='#ff7ae0';g.beginPath();g.ellipse(40,40,9,3,.3,0,7);g.fill();g.fillStyle='#b6ff7a';g.beginPath();g.ellipse(36,22,6,2,.1,0,7);g.fill();},true);
const oilMat=phm({map:tOil,transparent:true,shininess:140,specular:'#ffffff',depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
function addSlick(x,z,owner){const m=new THREE.Mesh(new THREE.PlaneGeometry(3.2,3.2).rotateX(-Math.PI/2),oilMat);m.position.set(x,heightAt(x,z)+.07,z);m.rotation.y=R()*6;scene.add(m);
  SLICKS.push({x,z,m,life:30,owner,ot:1.5});if(SLICKS.length>8){const s=SLICKS.shift();scene.remove(s.m);}}
function onOil(r){let oil=false;const p=r.cb.position;
  if(!(r.jetT>0))for(const s of SLICKS){if(s.owner===r&&s.ot>0)continue;if((p.x-s.x)**2+(p.z-s.z)**2<2.1){oil=true;break;}}
  if(oil&&(r.shieldT>0||r.hamT>0))oil=false;
  if(oil&&!r.onOil){r.spinV=(r.spinV||0)+(R()<.5?-1:1)*(3.5+R()*2);if(r.isPlayer){pop('SLIPPED!','#7fc8ff');sfx.splat(1);}}
  r.onOil=oil;return oil||r.soakT>0;}
// little 3D models
const M3=(c,o={})=>phm({color:c,shininess:o.sh||90,specular:'#ffffff',...o});
const MT={red:M3('#e8302c'),white:M3('#ffffff'),blue:M3('#2a64d8',{sh:60}),olive:M3('#5f8f3a',{sh:40}),oliveD:M3('#3b5a24',{sh:30}),wood:M3('#c98a4b',{sh:20}),plRed:M3('#d62a2a',{sh:120}),
  steel:M3('#c9d0d8',{sh:140}),dark:M3('#2b2b2b',{sh:40}),pink:M3('#ff6fb5',{sh:120}),cloud:vmat({color:'#55556a'}),purple:M3('#8a4dff'),orange:M3('#ff8a1a'),glove:M3('#e8302c',{sh:130})};
const BALLOON_MATS=['#3aa8ff','#ff4fa0','#7cff4a'].map(c=>phm({color:c,shininess:150,specular:'#ffffff',transparent:true,opacity:.92}));
const rocketGeo=(()=>{const g=new THREE.Group();
  const b=new THREE.Mesh(new THREE.CylinderGeometry(.08,.08,.5,8),MT.red);b.rotation.x=Math.PI/2;g.add(b);const n=new THREE.Mesh(new THREE.ConeGeometry(.08,.18,8),MT.white);n.rotation.x=Math.PI/2;n.position.z=.34;g.add(n);
  for(let i=0;i<3;i++){const f=new THREE.Mesh(new THREE.BoxGeometry(.02,.16,.14),MT.blue);f.position.set(Math.cos(i*2.1)*.09,Math.sin(i*2.1)*.09,-.2);f.rotation.z=i*2.1;g.add(f);}return g;})();
const bazGeo=(()=>{const g=new THREE.Group();
  const b=new THREE.Mesh(new THREE.CylinderGeometry(.14,.14,.8,10),MT.olive);b.rotation.x=Math.PI/2;g.add(b);const n=new THREE.Mesh(new THREE.ConeGeometry(.14,.34,10),MT.red);n.rotation.x=Math.PI/2;n.position.z=.57;g.add(n);
  const st=new THREE.Mesh(new THREE.CylinderGeometry(.145,.145,.1,10),MT.white);st.rotation.x=Math.PI/2;st.position.z=.18;g.add(st);
  for(let i=0;i<4;i++){const f=new THREE.Mesh(new THREE.BoxGeometry(.03,.3,.22),MT.oliveD);f.position.set(Math.cos(i*Math.PI/2)*.15,Math.sin(i*Math.PI/2)*.15,-.34);f.rotation.z=i*Math.PI/2;g.add(f);}return g;})();
const plungGeo=(()=>{const g=new THREE.Group();
  const s=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,.65,6),MT.wood);s.rotation.x=Math.PI/2;g.add(s);
  const c=new THREE.Mesh(new THREE.SphereGeometry(.16,12,6,0,Math.PI*2,0,Math.PI/2),MT.plRed);c.rotation.x=-Math.PI/2;c.position.z=.38;c.scale.set(1,.7,1);g.add(c);return g;})();
const gloveGeo=(()=>{const g=new THREE.Group();const f=new THREE.Mesh(new THREE.SphereGeometry(.26,14,10),MT.glove);f.scale.set(1,.9,1.15);g.add(f);
  const t=new THREE.Mesh(new THREE.SphereGeometry(.11,10,8),MT.glove);t.position.set(.2,.08,-.02);g.add(t);
  const c=new THREE.Mesh(new THREE.CylinderGeometry(.16,.18,.18,12),MT.white);c.rotation.x=Math.PI/2;c.position.z=-.3;g.add(c);return g;})();
const springGeo=new THREE.CylinderGeometry(.05,.05,1,6).rotateX(Math.PI/2).translate(0,0,.5);
const balloonGeo=new THREE.SphereGeometry(.22,12,10).scale(1,1.15,1);
const ballMat=phm({color:'#2a1f6e',shininess:150,specular:'#ffffff'}),ballGeo=new THREE.SphereGeometry(.34,16,12);
function tackModel(){const g=new THREE.Group();const cg=new THREE.ConeGeometry(.06,.16,5),hg=new THREE.CylinderGeometry(.07,.07,.02,8);
  for(let i=0;i<11;i++){const x=(R()-.5)*2.6,z=(R()-.5)*1.1,c=new THREE.Mesh(cg,MT.steel);c.position.set(x,.08,z);c.rotation.set((R()-.5)*.5,0,(R()-.5)*.5);g.add(c);const h=new THREE.Mesh(hg,MT.steel);h.position.set(x,.01,z);g.add(h);}return g;}
function cushionModel(){const g=new THREE.Group();const b=new THREE.Mesh(new THREE.SphereGeometry(.5,14,10),MT.pink);b.scale.set(1,.28,.85);g.add(b);
  const n=new THREE.Mesh(new THREE.CylinderGeometry(.07,.12,.3,8),MT.pink);n.rotation.x=Math.PI/2;n.position.set(0,0,-.5);g.add(n);return g;}
function cloudModel(){const g=new THREE.Group();for(const [x,y,z,r] of[[0,0,0,.85],[.8,-.1,.1,.6],[-.8,-.1,-.1,.65],[.3,.35,-.2,.55],[-.3,.3,.25,.5],[0,-.25,.6,.5]]){const s=new THREE.Mesh(new THREE.SphereGeometry(r,10,8),MT.cloud);s.position.set(x,y,z);g.add(s);}
  for(const s of[-1,1]){const e=new THREE.Mesh(new THREE.SphereGeometry(.12,8,6),MT.white);e.position.set(s*.25,.05,.82);g.add(e);const p=new THREE.Mesh(new THREE.SphereGeometry(.06,6,4),MT.dark);p.position.set(s*.25,.0,.92);g.add(p);
    const b=new THREE.Mesh(new THREE.BoxGeometry(.3,.06,.05),MT.dark);b.position.set(s*.27,.25,.84);b.rotation.z=s*.45;g.add(b);}   // angry eyebrows
  return g;}
// lightning bolt from a cloud
const BOLTS=[];for(let i=0;i<8;i++){const m=new THREE.Mesh(new THREE.BoxGeometry(.12,.12,1).translate(0,0,.5),new THREE.MeshBasicMaterial({color:'#fffbd0'}));m.visible=false;scene.add(m);BOLTS.push(m);}
let boltL=0;
function bolt(a,b){let p=a.clone();for(let i=0;i<BOLTS.length;i++){const q=i===BOLTS.length-1?b.clone():a.clone().lerp(b,(i+1)/BOLTS.length).add(_v1.set((R()-.5)*.8,0,(R()-.5)*.8));
  const m=BOLTS[i];m.visible=true;m.position.copy(p);m.lookAt(q);m.scale.set(1,1,p.distanceTo(q));p=q;}boltL=.16;}
function targetBehind(r){if(ARENA)return fyTarget(r,-1);let best=null,bd=1e9;for(const o of racers){if(o===r||o.S.bailing)continue;const d=r.prog-o.prog;if(d>1&&d<60&&d<bd){bd=d;best=o;}}return best;}
function targetAhead(r){if(ARENA)return fyTarget(r,1);let best=null,bd=1e9;for(const o of racers){if(o===r||o.S.bailing)continue;const d=o.prog-r.prog;if(d>-2&&d<100&&d<bd){bd=d;best=o;}}return best;}
const PROJ={rocket:{sp:28,home:3.2,life:5,geo:rocketGeo},bazooka:{sp:40,home:.9,life:3.5,geo:bazGeo},plunger:{sp:34,home:2.6,life:3,geo:plungGeo}};
function fireRocket(r,aim,kind='rocket'){bodyAxes(r);const K=PROJ[kind],back=aim<0,dir=back?-1:1,m=K.geo.clone();const p=new V3(r.cb.position.x+tF.x*1.3*dir,r.cb.position.y+.35,r.cb.position.z+tF.z*1.3*dir);m.position.copy(p);scene.add(m);
  const v=new V3(tF.x*dir,0,tF.z*dir).normalize().multiplyScalar(back?K.sp*.85:Math.max(K.sp,tV.length()+14));
  ROCKETS.push({kind,m,p,v,tgt:back?targetBehind(r):targetAhead(r),owner:r,life:K.life,arm:.15,home:K.home});
  if(kind==='plunger')sfx.thwop(near(r));else sfx.rocket(near(r));if(kind==='bazooka'){if(r.isPlayer)VIEW.shake=Math.max(VIEW.shake,.25);dust(p,6,.5,.4,'#dddddd');}}
function throwBall(r,aim){bodyAxes(r);const dir=aim<0?-1:1;const bd=new CANNON.Body({mass:45,collisionFilterGroup:G_PROP,collisionFilterMask:G_GROUND|G_BIKE|G_PROP|G_RAG|G_WALL,linearDamping:.02,angularDamping:.05});
  bd.addShape(new CANNON.Sphere(.34));const x=r.cb.position.x+tF.x*1.6*dir,z=r.cb.position.z+tF.z*1.6*dir;bd.position.set(x,heightAt(x,z)+.38,z);
  const sp=dir>0?Math.max(tV.length(),6)+10:9;bd.velocity.set(tF.x*sp*dir,0,tF.z*sp*dir);world.addBody(bd);
  const m=new THREE.Mesh(ballGeo,ballMat);for(const [a,b] of[[.3,.2],[.1,.35],[-.05,.22]]){const h=new THREE.Mesh(new THREE.SphereGeometry(.05,6,4),new THREE.MeshBasicMaterial({color:'#000'}));h.position.set(a,b,Math.sqrt(Math.max(0,.34*.34-a*a-b*b)));m.add(h);}scene.add(m);
  const ball={bd,m,life:10,owner:r,age:0,bounces:0,sp};BALLS.push(ball);
  bd.addEventListener('collide',e=>{
    // bounce off fences and stone walls like a pinball, keeping its speed (up to 4 times)
    if(e.body.collisionFilterGroup===G_WALL&&e.body.mass===0&&ball.bounces<4){const n=e.contact.ni,s=e.contact.bi===bd?-1:1,nx=n.x*s,nz=n.z*s,v=bd.velocity,dot=v.x*nx+v.z*nz;
      if(dot<0){v.x-=2*dot*nx;v.z-=2*dot*nz;const h=Math.hypot(v.x,v.z)||1,k=Math.max(h,ball.sp*.85)/h;v.x*=k;v.z*=k;ball.bounces++;if(near(ball.owner)>-1)tone(180,120,.12,'square',.06*clamp(1-bd.position.distanceTo(player.cb.position)/30,0,1));}return;}
    const v=racers.find(x=>x.cb===e.body);if(!v||v.remote||v.S.bailing||(v===ball.owner&&ball.age<.6))return;
    if(Math.hypot(bd.velocity.x-e.body.velocity.x,bd.velocity.z-e.body.velocity.z)<4)return;
    if(ARENA&&sameTeam(v,ball.owner)&&v!==ball.owner)return;if(!hitBlock(v)){if(ARENA)strikeLater(v,ball.owner,35,'STRIKE!',{x:bd.velocity.x*.4,y:4,z:bd.velocity.z*.4});else{v.pendingBail=true;v.hitBy='STRIKE!';}comic('STRIKE!',v.root.position);}});
  sfx.ball(near(r));}
// BOXING GLOVE: a spring-loaded punch at whoever is in front of you or beside you
function gloveTarget(r){bodyAxes(r);let best=null,bd=1e9;for(const o of racers){if(o===r||o.S.bailing||(ARENA&&sameTeam(o,r)))continue;const dx=o.cb.position.x-r.cb.position.x,dz=o.cb.position.z-r.cb.position.z,f=dx*tF.x+dz*tF.z,l=dx*tL.x+dz*tL.z,d=Math.hypot(dx,dz);
  if(f>-1.5&&f<8.5&&Math.abs(l)<3.4&&d<bd){bd=d;best=o;}}return best;}
function punch(r){const tgt=gloveTarget(r),g=new THREE.Group(),gl=gloveGeo.clone(),sp=new THREE.Mesh(springGeo,MT.steel);g.add(gl,sp);scene.add(g);GLOVES.push({owner:r,tgt,t:0,hit:false,g,gl,sp});sfx.boing(near(r));}
// WATER BALLOONS: lobbed in an arc. a splash makes everyone near it soggy and slippery
function lobBalloon(r,aim){bodyAxes(r);const back=aim<0,dir=back?-1:1,m=new THREE.Mesh(balloonGeo,BALLOON_MATS[(R()*3)|0]);
  const p=new V3(r.cb.position.x+tF.x*1.1*dir,r.cb.position.y+1,r.cb.position.z+tF.z*1.1*dir);m.position.copy(p);scene.add(m);
  const sp=back?9:Math.max(15,Math.hypot(tV.x,tV.z)+8);BALLOONS.push({m,p,v:new V3(tF.x*sp*dir,back?5:6.5,tF.z*sp*dir),owner:r,age:0});sfx.thwop(near(r)*.6);}
function splash(p,owner){ring(p,2.6,'#6fd0ff');dust(p,12,1.8,1.4,'#7fd8ff');sfx.splat(clamp(1-p.distanceTo(player.root.position)/30,.05,1));
  for(const o of racers){if(o.S.bailing||o===owner||o.root.position.distanceTo(p)>2.6||(ARENA&&sameTeam(o,owner)))continue;comic('SPLASH!',o.root.position,'#6fd0ff');if(o.remote||hitBlock(o))continue;if(ARENA)strike(o,owner,8,'SPLASH!',null,true);
    o.soakT=2.4;o.spinV=(o.spinV||0)+(R()<.5?-1:1)*3;if(o.isPlayer)pop('SOAKED!','#6fd0ff');}}
// TACKS + WHOOPEE CUSHION: dropped behind you
function dropTrap(r,kind){bodyAxes(r);const x=r.cb.position.x-tF.x*1.9,z=r.cb.position.z-tF.z*1.9,m=kind==='tacks'?tackModel():cushionModel();
  m.position.set(x,heightAt(x,z)+(kind==='tacks'?.02:.12),z);m.rotation.y=Math.atan2(tF.x,tF.z);scene.add(m);
  TRAPS.push({kind,x,z,m,owner:r,ot:1.5,life:30});if(TRAPS.length>10){const t=TRAPS.shift();scene.remove(t.m);}tone(300,200,.08,'triangle',.08*near(r));}
function springTrap(t,o){const p=o.root.position;
  if(ARENA&&sameTeam(o,t.owner)&&o!==t.owner)return;
  if(t.kind==='tacks'){comic('FLAT!',p,'#d9dee5');if(o.remote||o.hamT>0)return;if(hitBlock(o))return;if(ARENA)strike(o,t.owner,10,'FLAT!',null,true);o.flatT=3.6;o.spinV=(o.spinV||0)+(R()<.5?-1:1)*1.5;if(o.isPlayer)pop('FLAT TIRE!','#d9dee5');sfx.hiss(near(o)+.1);}
  else{comic('PFFFT!',p,'#ff6fb5');sfx.pfft(clamp(near(o)+.2,0,1));if(o.remote||hitBlock(o))return;strike(o,t.owner,22,'WHOOPEE!',{x:0,y:9,z:0});if(o.isPlayer)pop('WHOOPEE!','#ff6fb5');}}
// THUNDERCLOUD: floats to the leader (or 2nd, if you're leading), zaps twice, then a big one. bump into someone to pass it on
function summonCloud(r){const rk=ARENA?fyRank().filter(o=>!sameTeam(o,r)):raceRank(),t=ARENA?rk[0]:rk[0]===r?rk[1]:rk[0];if(!t)return;const g=cloudModel();g.position.copy(r.root.position);g.position.y+=3;scene.add(g);
  CLOUDS.push({g,tgt:t,owner:r,t:0,z:0,cd:0});sfx.zap(near(r)*.4);if(t===player)pop('A THUNDERCLOUD IS COMING!','#c9c9ff',true);}
function zap(c,big){const T=c.tgt;bolt(c.g.position.clone().add(_v2.set(0,-.6,0)),T.root.position.clone());sfx.zap(clamp(1-T.root.position.distanceTo(player.root.position)/40,.1,1));
  if(T.isPlayer)VIEW.flash=Math.max(VIEW.flash||0,.35);comic(big?'KA-ZAP!':'ZAP!',T.root.position,'#fff36a');
  if(T.remote||T.S.bailing||hitBlock(T))return;
  if(big){if(strike(T,c.owner,35,'FRIED!')==='down'){T.charT=3.5;if(T.isPlayer)pop('FRIED!','#fff36a');}else T.charT=2;}
  else{if(ARENA)strike(T,c.owner,12,'ZAPPED!',null,true);T.cb.velocity.x*=.35;T.cb.velocity.z*=.35;T.spinV=(T.spinV||0)+(R()<.5?-1:1)*2.5;T.stallT=.5;if(T.isPlayer)pop('ZAPPED!','#fff36a',true);}}
// GIANT MAGNET: everyone ahead of you gets dragged back for a few seconds
function megaMagnet(r){r.magShow=1.8;sfx.magnet(near(r));
  for(const o of racers){if(o===r||o.S.bailing||(ARENA?(sameTeam(o,r)||o.root.position.distanceTo(r.root.position)>30):o.prog<=r.prog+.5))continue;if(o.remote){o.magT=2.6;continue;}if(hitBlock(o))continue;
    if(ARENA)strike(o,r,10,'CLANK!',null,true);o.magT=2.6;o.cb.velocity.x*=.55;o.cb.velocity.z*=.55;comic('CLANK!',o.root.position,'#ff5a3d');if(o.isPlayer)pop('MAGNETIZED!','#ff5a3d');}}
// SHRINK RAY: everyone ahead goes tiny and slow. ride into a tiny rider to squash them
function shrinkRay(r){ring(r.root.position,3,'#c07aff');sfx.shrink(near(r)+.2);
  for(const o of racers){if(o===r||o.S.bailing||(ARENA?(sameTeam(o,r)||o.root.position.distanceTo(r.root.position)>30):o.prog<=r.prog+.5))continue;if(!o.remote&&hitBlock(o))continue;o.shrinkT=5.5;ring(o.root.position,1.6,'#c07aff');comic('SHRINK!',o.root.position,'#c07aff');if(o.isPlayer)pop('SHRUNK!','#c07aff');}}
// aim with the stick as you fire: push forward / pull back
function aimOf(r){if(r.remote)return r.aim|0;if(r.auto)return r.aimWant|0;const i=r.input;return i.leanB||(i.leanAx||0)>.5?-1:i.leanF||(i.leanAx||0)<-.5?1:0;}
const AIMABLE={rocket:1,bazooka:1,plunger:1,balloon:1,ball:1,oil:1};
function useItem(r){if(r.S.bailing||r.roll>0)return;const id=r.item;
  // no weapon but a bubble up: pop it as a shockwave
  if(!id){if(r.shieldT>0&&r.canBurst){shieldBurst(r);if(NET.inRace&&r===player)netSend({t:'e',k:'burst'});}return;}
  const aim=aimOf(r);let keep=false;
  if(CHARGES[id]&&!r.remote){r.charges=(r.charges||CHARGES[id])-1;keep=r.charges>0;}
  if(!keep){r.item=null;r.charges=0;}
  r.itemT=0;bodyAxes(r);const b=r.cb;if(NET.inRace&&r===player)netSend({t:'e',k:'item',it:id,a:aim});
  if(id==='rocket'||id==='bazooka'||id==='plunger')fireRocket(r,aim,id);
  else if(id==='glove')punch(r);
  else if(id==='balloon')lobBalloon(r,aim);
  else if(id==='ball')throwBall(r,aim);
  else if(id==='oil'){if(aim>0)lobOil(r);else addSlick(b.position.x-tF.x*1.8,b.position.z-tF.z*1.8,r);sfx.splat(near(r));}
  else if(id==='tacks'||id==='cushion')dropTrap(r,id);
  else if(id==='cloud')summonCloud(r);
  else if(id==='magnet')megaMagnet(r);
  else if(id==='shrink')shrinkRay(r);
  if(r.isPlayer){pop(ITEMS[id]+(AIMABLE[id]&&aim?(aim<0?' (BACK)':' (AHEAD)'):'')+(keep?'  x'+r.charges:'')+'!','#ffe14a',true);statItem();}}
// ---- buffs: help yourself
function useBuff(r){if(r.S.bailing||r.broll>0||!r.buff)return;const id=r.buff;let keep=false;
  if(CHARGES[id]&&!r.remote){r.bcharges=(r.bcharges||CHARGES[id])-1;keep=r.bcharges>0;}
  if(!keep){r.buff=null;r.bcharges=0;}r.buffT=0;const b=r.cb;
  if(NET.inRace&&r===player)netSend({t:'e',k:'buff',it:id});
  // ROCKET BOOST: three bursts; ram anyone in your way while it burns
  if(id==='boost'){r.boostT=Math.max(r.boostT,.85);r.boostF=950;r.ramT=Math.max(r.ramT||0,.85);sfx.boost(near(r));if(r.isPlayer)VIEW.fovKick=14;}
  // SUPER SPRING: huge launch + floaty moon gravity for tricks; the landing sends out a shockwave
  else if(id==='spring'){bodyAxes(r);const Jm=MASS*(r.S.contacts>0?10.5:7.5);cF.set(tF.x*MASS*2.6,Jm,tF.z*MASS*2.6);cA.set(0,0,0);b.applyImpulse(cF,cA);r.RS.hopExt=1;r.springT=3;sfx.spring(near(r));}
  // BUBBLE SHIELD: blocks a hit, bounces rockets back at whoever fired them, tap the button again to burst it
  else if(id==='shield'){r.shieldT=8;r.canBurst=true;sfx.shield(near(r));}
  // JETPACK: fly over everything for a few seconds, faster, and nothing can touch you
  else if(id==='jetpack'){r.jetT=4.2;sfx.jet(near(r));if(r.isPlayer)VIEW.fovKick=14;}
  // HAMSTER BALL: roll inside a ball, nothing can hurt you and you bowl riders over
  else if(id==='hamster'){r.hamT=6.5;r.ramT=Math.max(r.ramT||0,6.5);sfx.ham(near(r));}
  if(r.isPlayer){pop(BUFFS[id]+(keep?'  x'+r.bcharges:'')+'!','#7cff4a',true);statItem();}}
// the △ button: tap = weapon, hold = buff (when you only have one of them, a tap uses it)
const TRI={down:false,t:0,done:true};
function triPress(){if(RACE.state!=='race'||paused||player.auto)return;const P=player,hasW=!!P.item||P.roll>0,hasB=!!P.buff&&!(P.broll>0);
  TRI.down=true;TRI.t=0;TRI.done=false;if(hasW&&hasB)return;
  TRI.done=true;if(hasB)useBuff(P);else useItem(P);}
function triRelease(){if(!TRI.down)return;TRI.down=false;if(!TRI.done){TRI.done=true;useItem(player);}}
function triTick(dt){if(!TRI.down||TRI.done)return;TRI.t+=dt;if(TRI.t>.3){TRI.done=true;useBuff(player);}}
// what weapons and buffs do to your top speed
function itemTop(r,top){let k=1;if(r.flatT>0)k*=.55;if(r.plungT>0)k*=.62;if(r.magT>0)k*=.5;if(r.shrinkT>0)k*=.72;top*=k;if(r.jetT>0)top+=10;if(r.hamT>0)top+=3;return top;}
const slowed=r=>r.flatT>0||r.plungT>0||r.magT>0||r.shrinkT>0;
function resetCombat(r){r.buff=null;r.broll=0;r.bcharges=0;r.charges=0;r.flatT=r.plungT=r.magT=r.shrinkT=r.soakT=r.jetT=r.hamT=r.ramT=r.magShow=0;r.springT=0;
  if(r.charSave){for(const k in r.charSave)r.mats[k].color.copy(r.charSave[k]);r.charSave=null;}r.charT=0;r.bslots=null;if(!r.remote)planBuffs(r);}
// oil lobbed forward: a blob that flies ~14 m and splats into a slick
const BLOBS=[],blobGeo=new THREE.SphereGeometry(.3,8,6),blobMat=phm({color:'#121218',shininess:140,specular:'#ffffff'});
function lobOil(r){bodyAxes(r);const m=new THREE.Mesh(blobGeo,blobMat);const p=new V3(r.cb.position.x+tF.x*1.2,r.cb.position.y+.9,r.cb.position.z+tF.z*1.2);m.position.copy(p);scene.add(m);
  const sp=Math.max(10,Math.hypot(tV.x,tV.z)+6);BLOBS.push({m,p,v:new V3(tF.x*sp,6.5,tF.z*sp),owner:r});}
// expanding rings for shockwaves (spring landing, shield burst, splashes)
const RINGS=[];for(let i=0;i<6;i++){const m=new THREE.Mesh(new THREE.TorusGeometry(1,.12,4,28).rotateX(Math.PI/2),new THREE.MeshBasicMaterial({color:'#9ff3ff',transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));m.visible=false;scene.add(m);RINGS.push({m,l:0,R:6});}
let rgI=0;
function ring(p,R0,col){const g=RINGS[rgI++%RINGS.length];g.m.visible=true;g.m.position.set(p.x,heightAt(p.x,p.z)+.25,p.z);g.l=.45;g.R=R0;g.m.material.color.set(col);}
// shove everyone nearby: close riders go down, the rest get knocked sideways
function shockwave(src,R0,word){const p=src.root.position;ring(p,R0,src.shieldT>0||word==='BURST!'?'#9ff3ff':'#ffe14a');dust(_v4.copy(p).setY(p.y-COMY),10,1.6,.6);
  sfx.boom(clamp(1-p.distanceTo(player.root.position)/40,.1,.7)*.6);if(p.distanceTo(player.root.position)<14)VIEW.shake=Math.max(VIEW.shake,.35);
  let n=0;for(const o of racers){if(o===src||o.S.bailing||o.remote)continue;const d=o.root.position.distanceTo(p);if(d>R0)continue;
    if(ARENA&&sameTeam(o,src))continue;if(hitBlock(o))continue;n++;
    if(d<R0*.45){if(ARENA)strike(o,src,25,word,{x:(o.cb.position.x-p.x)*2,y:5,z:(o.cb.position.z-p.z)*2});else{o.pendingBail=true;o.hitBy=word;}}else{if(ARENA)strike(o,src,10,word,null,true);o.spinV=(o.spinV||0)+(R()<.5?-1:1)*4;const b=o.cb,dx=b.position.x-p.x,dz=b.position.z-p.z,l=Math.hypot(dx,dz)||1;b.velocity.x+=dx/l*5;b.velocity.z+=dz/l*5;if(o.isPlayer)pop('WHOA!','#ffe14a');}}
  if(src.isPlayer&&(n||word==='BURST!'))pop(word,'#ffe14a');}
function shieldBurst(r){r.shieldT=0;r.canBurst=false;giveBoost(r,.5,900);shockwave(r,6,'BURST!');sfx.shield(near(r));}
// explosions
const tBoom=tex(64,64,(g)=>{const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,220,1)');gr.addColorStop(.3,'rgba(255,200,60,.95)');gr.addColorStop(.7,'rgba(255,80,20,.6)');gr.addColorStop(1,'rgba(120,20,0,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);},true);
const BOOMS=[];for(let i=0;i<4;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tBoom,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));s.visible=false;scene.add(s);BOOMS.push({s,l:0});}
let bI=0;
function explode(p,rad=2.4,big,owner){const B=BOOMS[bI++%BOOMS.length];B.s.visible=true;B.s.position.copy(p);B.l=.5;B.big=big?1.6:1;dust(p,big?18:10,big?2.4:1.6,1.2,'#555555');sfx.boom(clamp(1-p.distanceTo(player.root.position)/50,.15,1));
  if(p.distanceTo(player.root.position)<14)VIEW.shake=Math.max(VIEW.shake,big?.8:.5);let any=false;
  for(const r of racers){if(r.S.bailing||r.remote)continue;const d=r.root.position.distanceTo(p);if(d>rad)continue;
    if(ARENA&&owner&&r!==owner&&sameTeam(r,owner))continue;if(hitBlock(r))continue;any=true;
    const kx=(r.cb.position.x-p.x)*3,kz=(r.cb.position.z-p.z)*3,res=strike(r,owner,big?55:d<1.3?45:30,'KABOOM!',{x:kx,y:big?9:6,z:kz});
    if(res==='down'){r.charT=3.5;if(r.isPlayer)pop('KABOOM!','#ff5a3d');else pop('DIRECT HIT!','#ffe14a');}else if(res==='hurt')r.charT=1.5;}
  comic(any?'KABOOM!':'BOOM!',p,'#ff7a1a');
  for(const bd of[...BALES,...CONES.map(c=>c.body)]){const dx=bd.position.x-p.x,dz=bd.position.z-p.z,d2=dx*dx+dz*dz;if(d2>16)continue;bd.wakeUp();const k=(1-Math.sqrt(d2)/4)*bd.mass;cF.set(dx*2*k,6*k,dz*2*k);cA.set(0,0,0);bd.applyImpulse(cF,cA);}}
function updateItems(dt){
  for(let i=SLICKS.length-1;i>=0;i--){const s=SLICKS[i];s.life-=dt;s.ot-=dt;if(s.life<=0){scene.remove(s.m);SLICKS.splice(i,1);}}
  for(let i=ROCKETS.length-1;i>=0;i--){const k=ROCKETS[i];k.life-=dt;k.arm-=dt;
    if(k.tgt&&!k.tgt.S.bailing){const to=_v1.copy(k.tgt.root.position).sub(k.p);to.y=0;const sp=k.v.length();to.normalize().multiplyScalar(sp);k.v.lerp(to,Math.min(1,dt*k.home)).setLength(sp);}
    k.p.addScaledVector(k.v,dt);k.p.y+=(heightAt(k.p.x,k.p.z)+.9-k.p.y)*Math.min(1,dt*8);
    k.m.position.copy(k.p);k.m.lookAt(_v2.copy(k.p).add(k.v));if(k.kind!=='plunger'){if(R()<.7)dust(_v2.copy(k.p).addScaledVector(k.v,-.02),1,.15,.15,'#dddddd');flame(k.p,k.v,k.kind==='bazooka'?.9:.5);if(k.kind==='bazooka')flame(k.p,k.v,.8);}
    let hit=k.life<=0,who=null;
    if(!hit&&k.arm<=0)for(const r of racers){if(r===k.owner&&k.life>PROJ[k.kind].life-.4)continue;if(!r.S.bailing&&r.root.position.distanceTo(k.p)<(k.kind==='bazooka'?1.5:1.25)){
      // a bubble shield sends it straight back at whoever fired it
      if(r.shieldT>0&&!r.remote&&k.owner!==r){r.shieldT=0;r.shieldPop=true;k.v.negate();k.tgt=k.owner;k.owner=r;k.life=Math.min(k.life+1.5,4);k.arm=.25;if(r.isPlayer||k.tgt===player)pop('REFLECTED!','#6fe7ff');sfx.shield(near(r));break;}
      hit=true;who=r;break;}}
    if(hit){if(k.kind==='plunger'){if(who){comic('THWOP!',who.root.position,'#ff5a3d');sfx.thwop(clamp(near(who)+.2,0,1));
          if(who.remote)who.plungT=4.5;else if(!(ARENA&&sameTeam(who,k.owner))&&!hitBlock(who)){if(ARENA)strike(who,k.owner,10,'THWOP!',null,true);who.plungT=4.5;who.plungHops=0;if(who.isPlayer)pop('PLUNGED! HOP TO SHAKE IT OFF','#ff5a3d',true);}}}
      else explode(k.p.clone(),k.kind==='bazooka'?3.4:2.4,k.kind==='bazooka',k.owner);scene.remove(k.m);ROCKETS.splice(i,1);}}
  for(let i=BALLS.length-1;i>=0;i--){const b=BALLS[i];b.life-=dt;b.age+=dt;
    // curve gently toward the nearest rider in front of the ball
    {const v=b.bd.velocity,sp=Math.hypot(v.x,v.z);if(sp>3&&b.age>.25){let best=null,bd2=144;for(const o of racers){if(o.S.bailing||(o===b.owner&&b.age<1.5))continue;const dx=o.cb.position.x-b.bd.position.x,dz=o.cb.position.z-b.bd.position.z,d2=dx*dx+dz*dz;if(d2<bd2&&(dx*v.x+dz*v.z)>.5*Math.sqrt(d2)*sp){bd2=d2;best=[dx,dz];}}
      if(best){const l=Math.sqrt(bd2),k=Math.min(1,dt*1.6);v.x+=(best[0]/l*sp-v.x)*k;v.z+=(best[1]/l*sp-v.z)*k;}}}b.m.position.set(b.bd.position.x,b.bd.position.y,b.bd.position.z);b.m.quaternion.set(b.bd.quaternion.x,b.bd.quaternion.y,b.bd.quaternion.z,b.bd.quaternion.w);
    if(b.life<=0||b.bd.position.y<-5){world.removeBody(b.bd);scene.remove(b.m);BALLS.splice(i,1);}}
  for(let i=BLOBS.length-1;i>=0;i--){const o=BLOBS[i];o.v.y-=G*dt;o.p.addScaledVector(o.v,dt);o.m.position.copy(o.p);
    if(o.p.y<=heightAt(o.p.x,o.p.z)+.15&&o.v.y<0){addSlick(o.p.x,o.p.z,o.owner);sfx.splat(clamp(1-o.p.distanceTo(player.root.position)/30,0,1));scene.remove(o.m);BLOBS.splice(i,1);}}
  // boxing gloves: shoot out, BONK, spring back
  for(let i=GLOVES.length-1;i>=0;i--){const G0=GLOVES[i],o=G0.owner;G0.t+=dt;bodyAxes(o);
    const st=_v1.copy(o.root.position).addScaledVector(tF,.9);st.y+=.35;const end=G0.tgt?_v2.copy(G0.tgt.root.position).setY(G0.tgt.root.position.y+.2):_v2.copy(st).addScaledVector(tF,6.5);
    const e=G0.t<.14?G0.t/.14:Math.max(0,1-(G0.t-.14)/.26),tip=_v3.copy(st).lerp(end,e);
    G0.sp.position.copy(st);G0.sp.lookAt(tip);G0.sp.scale.set(1,1,Math.max(.01,st.distanceTo(tip)));G0.gl.position.copy(tip);G0.gl.lookAt(end.x+tF.x,end.y,end.z+tF.z);
    if(G0.t>=.14&&!G0.hit){G0.hit=true;const T=G0.tgt;
      if(T&&!T.S.bailing&&tip.distanceTo(T.root.position)<2.6){comic('BONK!',T.root.position,'#ff5a3d');sfx.bonk(clamp(near(T)+.3,0,1));
        if(!T.remote&&!hitBlock(T)){const sd=R()<.5?-3:3;strike(T,o,25,'KNOCKOUT!',{x:tF.x*7+tL.x*sd,y:4,z:tF.z*7+tL.z*sd});}}}
    if(G0.t>.4){scene.remove(G0.g);GLOVES.splice(i,1);}}
  // water balloons
  for(let i=BALLOONS.length-1;i>=0;i--){const o=BALLOONS[i];o.age+=dt;o.v.y-=G*dt;o.p.addScaledVector(o.v,dt);o.m.position.copy(o.p);o.m.rotation.x+=dt*4;
    let pop0=o.p.y<=heightAt(o.p.x,o.p.z)+.2&&o.v.y<0;if(!pop0&&o.age>.15)for(const r of racers)if(r!==o.owner&&!r.S.bailing&&r.root.position.distanceTo(o.p)<1.1){pop0=true;break;}
    if(pop0||o.age>4){splash(o.p.clone(),o.owner);scene.remove(o.m);BALLOONS.splice(i,1);}}
  // traps
  for(let i=TRAPS.length-1;i>=0;i--){const t=TRAPS[i];t.life-=dt;t.ot-=dt;let gone=t.life<=0;
    if(!gone)for(const r of racers){if(r.S.bailing||(r===t.owner&&t.ot>0)||r.jetT>0)continue;const p=r.cb.position;if((p.x-t.x)**2+(p.z-t.z)**2<(t.kind==='tacks'?2.6:1.9)&&r.S.grounded){springTrap(t,r);gone=true;break;}}
    if(t.kind==='cushion'&&!gone)t.m.scale.y=1+Math.sin(clock*3+i)*.08;
    if(gone){scene.remove(t.m);TRAPS.splice(i,1);}}
  // thunderclouds
  for(let i=CLOUDS.length-1;i>=0;i--){const c=CLOUDS[i],T=c.tgt;c.t+=dt;c.cd-=dt;
    const want=_v1.copy(T.root.position);want.y+=3.4;c.g.position.lerp(want,c.t<1?Math.min(1,dt*3):Math.min(1,dt*10));c.g.rotation.y=Math.atan2(camera.position.x-c.g.position.x,camera.position.z-c.g.position.z);
    if(R()<dt*20)dust(_v2.copy(c.g.position).add(_v3.set((R()-.5)*1.4,-.7,(R()-.5)*1.4)),1,.05,-2.5,'#8fb4ff');
    if(c.t<4.9&&c.cd<=0&&!T.S.bailing)for(const o of racers){if(o===T||o.S.bailing)continue;if(o.root.position.distanceTo(T.root.position)<1.9){
      if(T.isPlayer)pop('PASSED IT ON!','#7cff4a',true);if(o.isPlayer)pop('THE CLOUD IS ON YOU!','#c9c9ff',true);c.tgt=o;c.cd=1;break;}}
    const zt=[2,3.5,5];if(c.z<3&&c.t>=zt[c.z]){c.z++;zap(c,c.z===3);}
    if(c.t>5.6){scene.remove(c.g);CLOUDS.splice(i,1);}}
  if(boltL>0){boltL-=dt;if(boltL<=0)for(const m of BOLTS)m.visible=false;}
  for(const g of RINGS){if(g.l<=0)continue;g.l-=dt;const u=1-g.l/.45;g.m.scale.setScalar(Math.max(.05,g.R*u));g.m.material.opacity=.85*(1-u);if(g.l<=0)g.m.visible=false;}
  for(const B of BOOMS){if(B.l<=0)continue;B.l-=dt;const u=1-B.l/.5;B.s.scale.setScalar((1+u*5)*(B.big||1));B.s.material.opacity=1-u;if(B.l<=0)B.s.visible=false;}
  for(const c of COMICS){if(c.l<=0)continue;c.l-=dt;const u=1-c.l,sc=u<.12?u/.12*1.25:1.25-Math.min(.25,(u-.12)*1.5);c.s.scale.set(3.6*sc,1.35*sc,1);c.s.position.y+=dt*.8;c.s.material.rotation=c.rot;c.s.material.opacity=clamp(c.l/.25,0,1);if(c.l<=0)c.s.visible=false;}
  for(const r of racers){if(r.shieldPop){r.shieldPop=false;if(r.isPlayer)pop('SHIELD POP!','#6fe7ff');sfx.shield(near(r)*.7);}
    if(r.hitBy&&r.S.bailing){if(r.isPlayer||near(r)>.02)pop(r.hitBy,'#ffe14a');r.hitBy=null;}
    for(const k of['shieldT','springT','flatT','magT','shrinkT','soakT','jetT','hamT','magShow'])if(r[k]>0)r[k]-=dt;
    if(r.plungT>0){r.plungT-=dt;if(r.S.air&&!r.plungAir){r.plungAir=true;r.plungT-=1.6;if(r.plungT<=0&&r.isPlayer)pop('SHOOK IT OFF!','#7cff4a',true);}else if(!r.S.air)r.plungAir=false;}
    if(r.S.bailing){r.flatT=r.plungT=r.magT=r.soakT=0;}
    updateRoulette(r,dt);
    // tiny riders get squashed by anyone full-size who rides into them
    if(r.shrinkT>0&&!r.remote&&!r.S.bailing)for(const o of racers){if(o===r||o.S.bailing||o.shrinkT>0||Math.abs(o.S.speed||0)<4)continue;if(o.root.position.distanceTo(r.root.position)<1.3){if(ARENA&&sameTeam(o,r))continue;r.shrinkT=0;comic('SQUASH!',r.root.position,'#c07aff');if(!hitBlock(r))strike(r,o,40,'SQUASHED!',{x:0,y:3,z:0});break;}}
    if(r.ramT>0){r.ramT-=dt;const ham=r.hamT>0,rad=ham?1.95:1.45;if(!r.S.bailing&&!r.remote&&Math.abs(r.S.speed)>(ham?4:7))for(const o of racers){if(o===r||o.S.bailing||o.remote)continue;if(o.root.position.distanceTo(r.root.position)<rad){
      if(ARENA&&sameTeam(o,r))continue;if(!hitBlock(o)){bodyAxes(r);strike(o,r,30,ham?'BOWLED OVER!':'RAMMED!',{x:tF.x*6,y:4,z:tF.z*6});comic(ham?'BOING!':'WHAM!',o.root.position);if(ARENA)r.ramT=Math.min(r.ramT,.25);}if(r.isPlayer)pop(ham?'BOWLED OVER!':'RAMMED!','#ff7a1a');}}}}}
function clearItems(){for(const s of SLICKS)scene.remove(s.m);SLICKS.length=0;for(const o of BLOBS)scene.remove(o.m);BLOBS.length=0;for(const g of RINGS){g.l=0;g.m.visible=false;}for(const k of ROCKETS)scene.remove(k.m);ROCKETS.length=0;
  for(const b of BALLS){world.removeBody(b.bd);scene.remove(b.m);}BALLS.length=0;for(const b of BOXES)b.t=0;
  for(const L of[GLOVES,BALLOONS,TRAPS,CLOUDS]){for(const o of L)scene.remove(o.g||o.m);L.length=0;}for(const m of BOLTS)m.visible=false;for(const c of COMICS){c.l=0;c.s.visible=false;}}
// boost flames, shield bubbles, jetpacks, hamster balls, held weapons, scorch marks
const FLAMES=[];for(let i=0;i<70;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tDust,color:'#ff9a2a',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0}));s.visible=false;scene.add(s);FLAMES.push({s,v:new V3(),l:0});}
let fI=0;
function flame(p,v,sc){const f=FLAMES[fI++%FLAMES.length];f.s.visible=true;f.s.position.copy(p);f.v.copy(v).multiplyScalar(-.15).add(_v3.set((R()-.5),(R()-.2),(R()-.5)));f.l=.25;f.sc=sc||.8;}
// the weapon you're holding rides on your shoulder (or floats over your head) until you use it
function heldModel(id){const g=new THREE.Group();
  if(id==='bazooka'){const t=new THREE.Mesh(new THREE.CylinderGeometry(.1,.1,.95,10),MT.olive);t.rotation.x=Math.PI/2;g.add(t);const n=new THREE.Mesh(new THREE.ConeGeometry(.1,.2,8),MT.red);n.rotation.x=Math.PI/2;n.position.z=.56;g.add(n);
    for(const z of[-.47,.42]){const c=new THREE.Mesh(new THREE.CylinderGeometry(.125,.125,.08,10),MT.oliveD);c.rotation.x=Math.PI/2;c.position.z=z;g.add(c);}
    const sg=new THREE.Mesh(new THREE.BoxGeometry(.04,.1,.12),MT.dark);sg.position.set(0,.13,.1);g.add(sg);g.position.set(-.28,.62,.02);}
  else if(id==='rocket'){const m=rocketGeo.clone();m.scale.setScalar(1.3);g.add(m);g.position.set(-.27,.6,0);}
  else if(id==='glove'){const sp=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,.4,6),MT.steel);sp.position.y=.2;g.add(sp);const m=gloveGeo.clone();m.scale.setScalar(.75);m.position.y=.48;g.add(m);g.position.set(-.26,.5,-.05);}
  else if(id==='plunger'){const b=new THREE.Mesh(new THREE.BoxGeometry(.12,.14,.38),MT.orange);g.add(b);const h=new THREE.Mesh(new THREE.BoxGeometry(.08,.2,.1),MT.dark);h.position.set(0,-.14,-.08);g.add(h);
    const m=plungGeo.clone();m.scale.setScalar(.9);m.position.z=.36;g.add(m);g.position.set(-.3,.58,.05);}
  else if(id==='balloon'){const m=new THREE.Mesh(balloonGeo,BALLOON_MATS[0]);m.scale.setScalar(1.3);m.position.set(0,1.2,-.3);g.add(m);g.userData.bob=m;
    const st=new THREE.Mesh(new THREE.CylinderGeometry(.006,.006,.75,4),MT.white);st.position.set(0,.8,-.27);st.rotation.x=.08;g.add(st);}
  else if(id==='ball'){const m=new THREE.Mesh(ballGeo,ballMat);m.scale.setScalar(.75);g.add(m);g.position.set(.3,.62,-.02);}
  else return null;
  return g;}
function jetModel(){const g=new THREE.Group();for(const s of[-1,1]){const c=new THREE.Mesh(new THREE.CylinderGeometry(.08,.08,.42,10),MT.steel);c.position.set(s*.1,0,0);g.add(c);
  const n=new THREE.Mesh(new THREE.ConeGeometry(.08,.14,10),MT.red);n.position.set(s*.1,.28,0);g.add(n);const z=new THREE.Mesh(new THREE.CylinderGeometry(.05,.07,.08,8),MT.dark);z.position.set(s*.1,-.25,0);g.add(z);}
  const st=new THREE.Mesh(new THREE.BoxGeometry(.3,.08,.06),MT.blue);st.position.set(0,.08,.07);g.add(st);g.position.set(0,.32,-.2);return g;}
function hamModel(){const g=new THREE.Group();g.add(new THREE.Mesh(new THREE.SphereGeometry(1.3,22,16),phm({color:'#c9f2ff',transparent:true,opacity:.22,shininess:160,specular:'#ffffff',depthWrite:false})));
  const rm=new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.55});for(const a of[0,Math.PI/2]){const t=new THREE.Mesh(new THREE.TorusGeometry(1.3,.03,4,40),rm);t.rotation.y=a;g.add(t);}
  const eq=new THREE.Mesh(new THREE.TorusGeometry(1.3,.03,4,40),rm);eq.rotation.x=Math.PI/2;g.add(eq);return g;}
function updateFX(dt){
  for(const f of FLAMES){if(f.l<=0)continue;f.l-=dt;f.s.position.addScaledVector(f.v,dt);const u=f.l/.25;f.s.scale.setScalar(f.sc*(.4+u*.8));f.s.material.opacity=u;f.s.material.color.setHSL(.04+u*.09,1,.55);if(f.l<=0)f.s.visible=false;}
  for(const r of racers){const S=r.S;
    if(r.boostT>0&&!S.bailing){bodyAxes(r);for(let i=0;i<2;i++)flame(_v1.copy(r.root.position).addScaledVector(tF,-.75).addScaledVector(tU,-.2),tV,.9);if(r.isPlayer&&R()<.3)noise(.08,.05,'bandpass',600);}
    if(!r.bubble){r.bubble=new THREE.Mesh(new THREE.SphereGeometry(1.15,20,14),phm({color:'#6fe7ff',transparent:true,opacity:.28,shininess:150,specular:'#ffffff',depthWrite:false}));scene.add(r.bubble);}
    // jetpack hover + shrink: lift / scale the whole model (the physics stays on the dirt)
    r.jetH=approach(r.jetH||0,r.jetT>0&&!S.bailing?2.1:0,(r.jetT>0?3.5:2.5)*dt);r.shrinkS=approach(r.shrinkS||1,r.shrinkT>0&&!S.bailing?.5:1,2.5*dt);
    if(r.jetH>0)r.root.position.y+=r.jetH+(r.jetT>0?Math.sin(clock*7)*.08:0);
    if(r.shrinkS<1){r.root.scale.setScalar(r.shrinkS);r.root.position.y-=COMY*(1-r.shrinkS);}else r.root.scale.setScalar(1);
    r.bubble.visible=r.shieldT>0&&!S.bailing&&(r.shieldT>1.5||((r.shieldT*10)|0)%2===0);
    if(r.bubble.visible){r.bubble.position.copy(r.root.position);r.bubble.position.y+=.25;r.bubble.scale.setScalar((1+Math.sin(clock*9)*.04)*r.shrinkS);}
    // held weapon on the bars
    const hid=r.item&&!(r.roll>0)&&!S.bailing?r.item:null;if(r.heldId!==hid){r.heldId=hid;r.heldM=r.heldM||{};for(const k in r.heldM)if(r.heldM[k])r.heldM[k].visible=false;
      if(hid){if(r.heldM[hid]===undefined){r.heldM[hid]=heldModel(hid);if(r.heldM[hid])r.P.pelvis.add(r.heldM[hid]);}if(r.heldM[hid])r.heldM[hid].visible=true;}}
    if(hid==='balloon'&&r.heldM.balloon)r.heldM.balloon.userData.bob.position.y=1.2+Math.sin(clock*4)*.05;
    // jetpack
    if(r.jetT>0||r.jetH>.05){if(!r.jetM){r.jetM=jetModel();r.P.pelvis.add(r.jetM);}r.jetM.visible=!S.bailing;
      if(r.jetT>0&&!S.bailing)for(const s of[-1,1]){const p=r.jetM.localToWorld(_v1.set(s*.1,-.32,0));flame(p,_v2.set(0,6,0),.7);}if(r.isPlayer&&r.jetT>0&&R()<.4)noise(.08,.06,'bandpass',500);}
    else if(r.jetM)r.jetM.visible=false;
    // hamster ball
    if(r.hamT>0&&!S.bailing){if(!r.hamM){r.hamM=hamModel();scene.add(r.hamM);}r.hamM.visible=r.hamT>1.2||((r.hamT*10)|0)%2===0;r.hamM.position.copy(r.root.position);r.hamM.position.y+=.35;
      bodyAxes(r);r.hamRoll=(r.hamRoll||0)+(S.speed||0)*dt/1.3;r.hamM.rotation.set(r.hamRoll,heading(r),0,'YXZ');}else if(r.hamM)r.hamM.visible=false;
    // plunger stuck on your back wheel
    if(r.plungT>0&&!S.bailing){if(!r.plungM){r.plungM=plungGeo.clone();r.plungM.scale.setScalar(1.5);r.plungM.position.set(0,.42,-.62);r.P.pelvis.add(r.plungM);}r.plungM.visible=true;r.plungM.rotation.set(.55,Math.sin(clock*9)*.12,0);}else if(r.plungM)r.plungM.visible=false;
    // giant magnet over the head of whoever used it
    if(r.magShow>0){if(!r.magM){r.magM=new THREE.Group();const u=new THREE.Mesh(new THREE.TorusGeometry(.55,.17,8,18,Math.PI),MT.red);u.rotation.z=Math.PI;r.magM.add(u);for(const s of[-1,1]){const t=new THREE.Mesh(new THREE.BoxGeometry(.36,.3,.36),MT.steel);t.position.set(s*.55,.12,0);r.magM.add(t);}scene.add(r.magM);}
      r.magM.visible=true;r.magM.position.copy(r.root.position);r.magM.position.y+=2.1+Math.sin(clock*8)*.08;r.magM.rotation.y=heading(r)+Math.PI/2;}else if(r.magM)r.magM.visible=false;
    if(r.magT>0&&!S.bailing&&R()<dt*25)dust(_v1.copy(r.root.position).add(_v2.set((R()-.5)*.8,.6,(R()-.5)*.8)),1,.6,1,'#9fd8ff');
    if(r.flatT>0&&!S.bailing&&R()<dt*12)dust(_v1.copy(r.root.position).setY(r.root.position.y-COMY+.2),1,.3,.4,'#eeeeee');
    if(r.soakT>0&&!S.bailing&&R()<dt*15)dust(_v1.copy(r.root.position).add(_v2.set(0,.8,0)),1,.3,-1.5,'#7fd8ff');
    // scorched: black face, smoking
    if(r.charT>0){r.charT-=dt;if(!r.charSave){r.charSave={};for(const k of['skin','shirt','pants','helmet','sole']){r.charSave[k]=r.mats[k].color.clone();r.mats[k].color.set(k==='skin'?'#3a2e28':'#24201d');}}
      if(R()<dt*12)dust(r.P.head.getWorldPosition(_v4),1,.15,1.4,'#3a3a3a');
      if(r.charT<=0){for(const k in r.charSave)r.mats[k].color.copy(r.charSave[k]);r.charSave=null;}}}}
// AI weapon + buff use: how keen a CPU is depends on its rival style + the skill setting
function aiBuffs(r,dt){if(!r.buff||r.broll>0)return;r.buffT=(r.buffT||0)+dt;let use=false;
  switch(r.buff){case 'boost':use=r.buffT>.6&&Math.abs(CV[(r.idx+14)%Ns])<.025&&!nearJump((r.idx+10)%Ns)&&!r.onSC;break;
    case 'jetpack':use=r.buffT>.8&&!r.onSC;break;
    case 'hamster':use=r.buffT>1.5||racers.some(o=>o!==r&&!o.S.bailing&&o.root.position.distanceTo(r.root.position)<5);break;
    case 'shield':use=r.buffT>2.5||ROCKETS.some(k=>k.tgt===r)||CLOUDS.some(c=>c.tgt===r);break;
    case 'spring':use=nearJump((r.idx+7)%Ns)&&!nearJump(r.idx)&&r.S.contacts>0&&!r.onSC;break;}
  if(r.buffT>12)use=true;if(use)useBuff(r);}
function aiItems(r,dt){aiBuffs(r,dt);
  if(!r.item&&r.shieldT>0&&r.canBurst){if(racers.some(o=>o!==r&&!o.S.bailing&&o.root.position.distanceTo(r.root.position)<4.5)&&R()<dt*2.5)useItem(r);return;}
  if(!r.item||r.roll>0)return;r.itemT=(r.itemT||0)+dt;
  const ag=r.rival?r.rival.aggro:.6,wait=(1.5-ag)*[1.6,1,.8][SKILL()]*(ARENA?.55:1),ah=targetAhead(r),bh=targetBehind(r),da=ah?(ARENA?ah.root.position.distanceTo(r.root.position):ah.prog-r.prog):999,db=bh?(ARENA?bh.root.position.distanceTo(r.root.position):r.prog-bh.prog):999;
  let use=false;r.aimWant=0;
  switch(r.item){
    case 'rocket':if(da>3&&da<70&&r.itemT>.8*wait)use=true;else if(db>2&&db<25&&r.itemT>1.4*wait){use=true;r.aimWant=-1;}break;
    case 'bazooka':if(da>3&&da<40&&r.itemT>.6*wait)use=true;else if(db>2&&db<18&&r.itemT>1.2*wait){use=true;r.aimWant=-1;}break;
    case 'plunger':if(da>3&&da<55&&r.itemT>.7*wait)use=true;else if(db>2&&db<20&&r.itemT>1.3*wait){use=true;r.aimWant=-1;}break;
    case 'glove':use=r.itemT>.3*wait&&!!gloveTarget(r);break;
    case 'balloon':if(da>7&&da<24&&r.itemT>.5*wait)use=true;else if(db>3&&db<12&&r.itemT>wait){use=true;r.aimWant=-1;}break;
    case 'ball':if(da>2&&da<28&&r.itemT>.6*wait)use=true;else if(db>2&&db<14&&r.itemT>1.2*wait){use=true;r.aimWant=-1;}break;
    case 'tacks':case 'cushion':use=db>3&&db<30&&r.itemT>.6*wait;break;
    case 'oil':if(db>3&&db<30&&r.itemT>.6*wait)use=true;else if(da>9&&da<18&&r.itemT>wait&&SKILL()>0){use=true;r.aimWant=1;}break;
    case 'cloud':use=r.itemT>.8*wait&&(ARENA?enemiesOf(r).length>0:raceRank()[0]!==r);break;
    case 'magnet':case 'shrink':use=r.itemT>.8*wait&&(ARENA?enemiesOf(r).some(o=>o.root.position.distanceTo(r.root.position)<25):raceRank()[0]!==r);break;}
  if(r.itemT>10)use=true;if(use)useItem(r);}
