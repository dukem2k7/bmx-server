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

// ================= power-ups (Trike Racers style)
const ITEMS={boost:'ROCKET BOOST',rocket:'BOTTLE ROCKET',oil:'OIL SLICK',ball:'BOWLING BALL',spring:'SUPER SPRING',shield:'BUBBLE SHIELD'};
const ITEM_IDS=Object.keys(ITEMS);
function drawIcon(g,id){g.clearRect(0,0,64,64);g.lineJoin='round';g.lineCap='round';g.lineWidth=3;g.strokeStyle='#111';
  const P=(pts,fill)=>{g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fillStyle=fill;g.fill();g.stroke();};
  const C=(x,y,r,fill)=>{g.beginPath();g.arc(x,y,r,0,7);g.fillStyle=fill;g.fill();g.stroke();};
  if(id==='boost'){P([[8,14],[30,32],[8,50],[18,32]],'#ffe14a');P([[28,14],[50,32],[28,50],[38,32]],'#ff7a1a');}
  else if(id==='rocket'){g.save();g.translate(32,32);g.rotate(-Math.PI/4);P([[-16,6],[-24,0],[-16,-6]],'#ffb21a');
    P([[-14,-7],[10,-7],[20,0],[10,7],[-14,7]],'#e8302c');P([[10,-7],[20,0],[10,7]],'#ffffff');P([[-14,-7],[-8,-7],[-16,-15]],'#2a64d8');P([[-14,7],[-8,7],[-16,15]],'#2a64d8');g.restore();}
  else if(id==='oil'){g.beginPath();g.moveTo(10,40);g.bezierCurveTo(6,24,22,20,30,26);g.bezierCurveTo(38,14,58,22,54,36);g.bezierCurveTo(60,48,40,54,32,50);g.bezierCurveTo(22,56,8,52,10,40);
    g.fillStyle='#1b1b24';g.fill();g.stroke();g.fillStyle='rgba(140,200,255,.7)';g.beginPath();g.ellipse(26,34,8,3,-.3,0,7);g.fill();g.fillStyle='rgba(255,120,220,.5)';g.beginPath();g.ellipse(40,40,6,2,.2,0,7);g.fill();}
  else if(id==='ball'){C(32,32,22,'#2a1f6e');g.fillStyle='#000';for(const [x,y] of[[26,22],[34,20],[30,29]]){g.beginPath();g.arc(x,y,3,0,7);g.fill();}
    g.fillStyle='rgba(255,255,255,.55)';g.beginPath();g.ellipse(22,40,6,3,-.6,0,7);g.fill();}
  else if(id==='spring'){g.lineWidth=5;g.strokeStyle='#111';g.beginPath();g.moveTo(16,52);for(let i=0;i<6;i++)g.lineTo(i%2?18:46,46-i*6);g.lineTo(32,12);g.stroke();
    g.lineWidth=3;g.strokeStyle='#c9d0d8';g.beginPath();g.moveTo(16,52);for(let i=0;i<6;i++)g.lineTo(i%2?18:46,46-i*6);g.lineTo(32,12);g.stroke();P([[10,52],[54,52],[54,58],[10,58]],'#e8302c');}
  else if(id==='shield'){const gr=g.createRadialGradient(26,24,2,32,32,24);gr.addColorStop(0,'#e8fdff');gr.addColorStop(.6,'#6fe7ff');gr.addColorStop(1,'#1a8bd0');C(32,32,22,gr);
    g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=3;g.beginPath();g.arc(32,32,15,3.6,4.6);g.stroke();}}
const ICONS={};for(const id of ITEM_IDS){const c=document.createElement('canvas');c.width=c.height=64;drawIcon(c.getContext('2d'),id);ICONS[id]=c;}
// question-mark boxes
const tQ=tex(64,64,(g,w,h)=>{const gr=g.createLinearGradient(0,0,64,64);gr.addColorStop(0,'#ffe14a');gr.addColorStop(.5,'#ff8a1a');gr.addColorStop(1,'#ff3d8b');g.fillStyle=gr;g.fillRect(0,0,64,64);
  g.strokeStyle='#fff';g.lineWidth=4;g.strokeRect(3,3,58,58);g.font='bold 46px "Trebuchet MS",Tahoma,sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=6;g.strokeStyle='#5a1a00';g.strokeText('?',32,35);g.fillStyle='#fff';g.fillText('?',32,35);},true);
const BOXES=[],boxGeo=new THREE.BoxGeometry(.85,.85,.85),boxMat=phm({map:tQ,shininess:110,specular:'#ffffff',transparent:true,opacity:.9});
{const used=[];for(const f of[.1,.34,.6,.85]){let k=Math.round(f*Ns);for(let g=0;g<60&&(nearJump(k)||Math.hypot(TX[k],TZ[k])<16||Math.abs(k)<14||Math.abs(k-Ns)<14);g++)k=(k+3)%Ns;
  for(const l of[-2.7,-.9,.9,2.7]){const x=TX[k]+RX[k]*l,z=TZ[k]+RZ[k]*l,y=heightAt(x,z)+1.05;const m=new THREE.Mesh(boxGeo,boxMat);m.position.set(x,y,z);scene.add(m);BOXES.push({m,x,y,z,t:0,ph:R()*6});}}}
const SHARDS=[];{const sg=new THREE.BoxGeometry(.18,.18,.18);for(let i=0;i<32;i++){const m=new THREE.Mesh(sg,boxMat);m.visible=false;scene.add(m);SHARDS.push({m,v:new V3(),l:0});}}
let shI=0;
function shatter(p){for(let i=0;i<8;i++){const s=SHARDS[shI++%SHARDS.length];s.m.visible=true;s.m.position.copy(p);s.v.set((R()-.5)*7,2+R()*4,(R()-.5)*7);s.l=.7;}}
function pickItem(r){const rk=raceRank(),n=rk.length,f=n>1?rk.indexOf(r)/(n-1):1;
  const A={boost:10,rocket:4,oil:26,ball:16,spring:18,shield:26},B={boost:30,rocket:30,oil:4,ball:16,spring:12,shield:8},w={};for(const k in A)w[k]=A[k]*(1-f)+B[k]*f;
  let t=0;for(const k in w)t+=w[k];let x=R()*t;for(const k in w){x-=w[k];if(x<=0)return k;}return 'boost';}
function updateBoxes(dt){
  const on=NET.inRace||SET.items;
  for(const b of BOXES){if(!on){b.m.visible=false;continue;}
    if(b.t>0){b.t-=dt;b.m.visible=b.t<.4;const s=clamp(1-b.t/.4,0,1);b.m.scale.setScalar(s*s*(3-2*s)+.001);}
    else{b.m.visible=true;b.m.scale.setScalar(1);}
    b.m.rotation.y+=dt*1.6;b.m.rotation.x=Math.sin(clock*1.3+b.ph)*.3;b.m.position.y=b.y+Math.sin(clock*2.2+b.ph)*.12;
    if(b.t>0||(RACE.state!=='race'&&RACE.state!=='done'))continue;
    for(const r of racers){if(r.S.bailing||r.remote)continue;const p=r.root.position;
      if((p.x-b.x)**2+(p.z-b.z)**2<1.3&&Math.abs(p.y+.2-b.y)<1.3){b.t=4;shatter(b.m.position);if(NET.inRace&&r===player)netSend({t:'e',k:'box',i:BOXES.indexOf(b)});
        if(near(r)>.02)sfx.pickup(near(r));
        if(!r.item&&!(r.roll>0)){r.roll=1.1;r.rollPick=pickItem(r);r.rollT=0;}break;}}}
  for(const s of SHARDS){if(s.l<=0)continue;s.l-=dt;s.v.y-=14*dt;s.m.position.addScaledVector(s.v,dt);s.m.rotation.x+=dt*9;s.m.rotation.z+=dt*7;s.m.scale.setScalar(Math.max(.01,s.l/.7));if(s.l<=0)s.m.visible=false;}}
function updateRoulette(r,dt){if(!(r.roll>0))return;r.roll-=dt;
  if(r.isPlayer){r.rollT-=dt;if(r.rollT<=0){r.rollT=.07;r.rollShow=ITEM_IDS[(ITEM_IDS.indexOf(r.rollShow)+1+((R()*2)|0))%ITEM_IDS.length]||'boost';sfx.tick2();}}
  if(r.roll<=0){r.item=r.rollPick;r.itemT=0;r.charges=0;if(r.isPlayer){sfx.got();UI.itemBump=.3;}}}
// using items
const SLICKS=[],ROCKETS=[],BALLS=[];
const tOil=tex(64,64,(g)=>{g.fillStyle='rgba(0,0,0,0)';g.clearRect(0,0,64,64);g.fillStyle='#121218';g.beginPath();g.moveTo(6,34);g.bezierCurveTo(2,14,26,4,36,12);g.bezierCurveTo(54,6,64,28,56,40);g.bezierCurveTo(62,56,36,62,28,56);g.bezierCurveTo(14,62,8,50,6,34);g.fill();
  g.globalAlpha=.55;g.fillStyle='#7fc8ff';g.beginPath();g.ellipse(24,28,10,4,-.4,0,7);g.fill();g.fillStyle='#ff7ae0';g.beginPath();g.ellipse(40,40,9,3,.3,0,7);g.fill();g.fillStyle='#b6ff7a';g.beginPath();g.ellipse(36,22,6,2,.1,0,7);g.fill();},true);
const oilMat=phm({map:tOil,transparent:true,shininess:140,specular:'#ffffff',depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
function addSlick(x,z,owner){const m=new THREE.Mesh(new THREE.PlaneGeometry(3.2,3.2).rotateX(-Math.PI/2),oilMat);m.position.set(x,heightAt(x,z)+.07,z);m.rotation.y=R()*6;scene.add(m);
  SLICKS.push({x,z,m,life:30,owner,ot:1.5});if(SLICKS.length>8){const s=SLICKS.shift();scene.remove(s.m);}}
function onOil(r){let oil=false;const p=r.cb.position;
  for(const s of SLICKS){if(s.owner===r&&s.ot>0)continue;if((p.x-s.x)**2+(p.z-s.z)**2<2.1){oil=true;break;}}
  if(oil&&r.shieldT>0)oil=false;
  if(oil&&!r.onOil){r.spinV=(r.spinV||0)+(R()<.5?-1:1)*(3.5+R()*2);if(r.isPlayer){pop('SLIPPED!','#7fc8ff');sfx.splat(1);}}
  r.onOil=oil;return oil;}
const rocketGeo=(()=>{const g=new THREE.Group();const m1=phm({color:'#e8302c',shininess:90,specular:'#fff'}),m2=phm({color:'#ffffff',shininess:90}),m3=phm({color:'#2a64d8',shininess:60});
  const b=new THREE.Mesh(new THREE.CylinderGeometry(.08,.08,.5,8),m1);b.rotation.x=Math.PI/2;g.add(b);const n=new THREE.Mesh(new THREE.ConeGeometry(.08,.18,8),m2);n.rotation.x=Math.PI/2;n.position.z=.34;g.add(n);
  for(let i=0;i<3;i++){const f=new THREE.Mesh(new THREE.BoxGeometry(.02,.16,.14),m3);f.position.set(Math.cos(i*2.1)*.09,Math.sin(i*2.1)*.09,-.2);f.rotation.z=i*2.1;g.add(f);}return g;})();
function targetBehind(r){let best=null,bd=1e9;for(const o of racers){if(o===r||o.S.bailing)continue;const d=r.prog-o.prog;if(d>1&&d<60&&d<bd){bd=d;best=o;}}return best;}
function targetAhead(r){let best=null,bd=1e9;for(const o of racers){if(o===r||o.S.bailing)continue;const d=o.prog-r.prog;if(d>-2&&d<100&&d<bd){bd=d;best=o;}}return best;}
function fireRocket(r,aim){bodyAxes(r);const back=aim<0,dir=back?-1:1,m=rocketGeo.clone();const p=new V3(r.cb.position.x+tF.x*1.3*dir,r.cb.position.y+.35,r.cb.position.z+tF.z*1.3*dir);m.position.copy(p);scene.add(m);
  const v=new V3(tF.x*dir,0,tF.z*dir).normalize().multiplyScalar(back?24:Math.max(28,tV.length()+14));ROCKETS.push({m,p,v,tgt:back?targetBehind(r):targetAhead(r),owner:r,life:5,arm:.15});sfx.rocket(near(r));}
const ballMat=phm({color:'#2a1f6e',shininess:150,specular:'#ffffff'}),ballGeo=new THREE.SphereGeometry(.34,16,12);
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
    if(v.shieldT>0){v.shieldT=0;v.shieldPop=true;}else{v.pendingBail=true;v.hitBy='STRIKE!';}});
  sfx.ball(near(r));}
// aim with the stick as you fire: push forward / pull back (rockets, balls, oil)
function aimOf(r){if(r.remote)return r.aim|0;if(r.auto)return r.aimWant|0;const i=r.input;return i.leanB||(i.leanAx||0)>.5?-1:i.leanF||(i.leanAx||0)<-.5?1:0;}
const AIMABLE={rocket:1,ball:1,oil:1};
function useItem(r){if(r.S.bailing||r.roll>0)return;const id=r.item;
  // no item but a bubble up: pop it as a shockwave
  if(!id){if(r.shieldT>0&&r.canBurst){shieldBurst(r);if(NET.inRace&&r===player)netSend({t:'e',k:'burst'});}return;}
  const aim=aimOf(r);let keep=false;
  if(id==='boost'&&!r.remote){r.charges=(r.charges||3)-1;keep=r.charges>0;}
  if(!keep){r.item=null;r.charges=0;}
  r.itemT=0;bodyAxes(r);const b=r.cb;if(NET.inRace&&r===player)netSend({t:'e',k:'item',it:id,a:aim});
  // ROCKET BOOST: three bursts; ram anyone in your way while it burns
  if(id==='boost'){r.boostT=Math.max(r.boostT,.85);r.boostF=950;r.ramT=.85;sfx.boost(near(r));if(r.isPlayer)VIEW.fovKick=14;}
  // SUPER SPRING: huge launch + floaty moon gravity for tricks; the landing sends out a shockwave
  else if(id==='spring'){const Jm=MASS*(r.S.contacts>0?10.5:7.5);cF.set(tF.x*MASS*2.6,Jm,tF.z*MASS*2.6);cA.set(0,0,0);b.applyImpulse(cF,cA);r.RS.hopExt=1;r.springT=3;sfx.spring(near(r));}
  // BUBBLE SHIELD: blocks a hit, bounces rockets back at whoever fired them, △ again to burst it
  else if(id==='shield'){r.shieldT=8;r.canBurst=true;sfx.shield(near(r));}
  // OIL SLICK: drop it behind, or push forward to lob it onto the track ahead
  else if(id==='oil'){if(aim>0)lobOil(r);else addSlick(b.position.x-tF.x*1.8,b.position.z-tF.z*1.8,r);sfx.splat(near(r));}
  // BOTTLE ROCKET: homes in on the rider ahead, or pull back to fire it at whoever is behind you
  else if(id==='rocket')fireRocket(r,aim);
  // BOWLING BALL: rolls ahead (or back), curves toward riders and bounces off walls
  else if(id==='ball')throwBall(r,aim);
  if(r.isPlayer){pop(ITEMS[id]+(AIMABLE[id]&&aim?(aim<0?' (BACK)':' (AHEAD)'):'')+(keep?'  x'+r.charges:'')+'!','#ffe14a',true);statItem();}}
// oil lobbed forward: a blob that flies ~14 m and splats into a slick
const BLOBS=[],blobGeo=new THREE.SphereGeometry(.3,8,6),blobMat=phm({color:'#121218',shininess:140,specular:'#ffffff'});
function lobOil(r){bodyAxes(r);const m=new THREE.Mesh(blobGeo,blobMat);const p=new V3(r.cb.position.x+tF.x*1.2,r.cb.position.y+.9,r.cb.position.z+tF.z*1.2);m.position.copy(p);scene.add(m);
  const sp=Math.max(10,Math.hypot(tV.x,tV.z)+6);BLOBS.push({m,p,v:new V3(tF.x*sp,6.5,tF.z*sp),owner:r});}
// expanding rings for shockwaves (spring landing, shield burst)
const RINGS=[];for(let i=0;i<3;i++){const m=new THREE.Mesh(new THREE.TorusGeometry(1,.12,4,28).rotateX(Math.PI/2),new THREE.MeshBasicMaterial({color:'#9ff3ff',transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));m.visible=false;scene.add(m);RINGS.push({m,l:0,R:6});}
let rgI=0;
function ring(p,R0,col){const g=RINGS[rgI++%RINGS.length];g.m.visible=true;g.m.position.set(p.x,heightAt(p.x,p.z)+.25,p.z);g.l=.45;g.R=R0;g.m.material.color.set(col);}
// shove everyone nearby: close riders go down, the rest get knocked sideways
function shockwave(src,R0,word){const p=src.root.position;ring(p,R0,src.shieldT>0||word==='BURST!'?'#9ff3ff':'#ffe14a');dust(_v4.copy(p).setY(p.y-COMY),10,1.6,.6);
  sfx.boom(clamp(1-p.distanceTo(player.root.position)/40,.1,.7)*.6);if(p.distanceTo(player.root.position)<14)VIEW.shake=Math.max(VIEW.shake,.35);
  let n=0;for(const o of racers){if(o===src||o.S.bailing||o.remote)continue;const d=o.root.position.distanceTo(p);if(d>R0)continue;
    if(o.shieldT>0){o.shieldT=0;o.shieldPop=true;continue;}n++;
    if(d<R0*.45){o.pendingBail=true;o.hitBy=word;}else{o.spinV=(o.spinV||0)+(R()<.5?-1:1)*4;const b=o.cb,dx=b.position.x-p.x,dz=b.position.z-p.z,l=Math.hypot(dx,dz)||1;b.velocity.x+=dx/l*5;b.velocity.z+=dz/l*5;if(o.isPlayer)pop('WHOA!','#ffe14a');}}
  if(src.isPlayer&&(n||word==='BURST!'))pop(word,'#ffe14a');}
function shieldBurst(r){r.shieldT=0;r.canBurst=false;giveBoost(r,.5,900);shockwave(r,6,'BURST!');sfx.shield(near(r));}
// explosions + projectiles
const tBoom=tex(64,64,(g)=>{const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,220,1)');gr.addColorStop(.3,'rgba(255,200,60,.95)');gr.addColorStop(.7,'rgba(255,80,20,.6)');gr.addColorStop(1,'rgba(120,20,0,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);},true);
const BOOMS=[];for(let i=0;i<4;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tBoom,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));s.visible=false;scene.add(s);BOOMS.push({s,l:0});}
let bI=0;
function explode(p){const B=BOOMS[bI++%BOOMS.length];B.s.visible=true;B.s.position.copy(p);B.l=.5;dust(p,10,1.6,1.2,'#555555');sfx.boom(clamp(1-p.distanceTo(player.root.position)/50,.15,1));
  if(p.distanceTo(player.root.position)<14)VIEW.shake=Math.max(VIEW.shake,.5);
  for(const r of racers){if(r.S.bailing||r.remote)continue;const d=r.root.position.distanceTo(p);if(d>2.4)continue;
    if(r.shieldT>0){r.shieldT=0;r.shieldPop=true;continue;}
    bail(r);r.cb.velocity.y+=6;if(r.rag)for(const bd of r.rag.bodies){bd.velocity.y+=6+R()*3;bd.velocity.x+=(bd.position.x-p.x)*3;bd.velocity.z+=(bd.position.z-p.z)*3;}
    if(r.isPlayer)pop('KABOOM!','#ff5a3d');else pop('DIRECT HIT!','#ffe14a');}
  for(const bd of[...BALES,...CONES.map(c=>c.body)]){const dx=bd.position.x-p.x,dz=bd.position.z-p.z,d2=dx*dx+dz*dz;if(d2>16)continue;bd.wakeUp();const k=(1-Math.sqrt(d2)/4)*bd.mass;cF.set(dx*2*k,6*k,dz*2*k);cA.set(0,0,0);bd.applyImpulse(cF,cA);}}
function updateItems(dt){
  for(let i=SLICKS.length-1;i>=0;i--){const s=SLICKS[i];s.life-=dt;s.ot-=dt;if(s.life<=0){scene.remove(s.m);SLICKS.splice(i,1);}}
  for(let i=ROCKETS.length-1;i>=0;i--){const k=ROCKETS[i];k.life-=dt;k.arm-=dt;
    if(k.tgt&&!k.tgt.S.bailing){const to=_v1.copy(k.tgt.root.position).sub(k.p);to.y=0;const sp=k.v.length();to.normalize().multiplyScalar(sp);k.v.lerp(to,Math.min(1,dt*3.2)).setLength(sp);}
    k.p.addScaledVector(k.v,dt);k.p.y+=(heightAt(k.p.x,k.p.z)+.9-k.p.y)*Math.min(1,dt*8);
    k.m.position.copy(k.p);k.m.lookAt(_v2.copy(k.p).add(k.v));if(R()<.7)dust(_v2.copy(k.p).addScaledVector(k.v,-.02),1,.15,.15,'#dddddd');flame(k.p,k.v,.5);
    let hit=k.life<=0;
    if(!hit&&k.arm<=0)for(const r of racers){if(r===k.owner&&k.life>4.6)continue;if(!r.S.bailing&&r.root.position.distanceTo(k.p)<1.25){
      // a bubble shield sends it straight back at whoever fired it
      if(r.shieldT>0&&!r.remote&&k.owner!==r){r.shieldT=0;r.shieldPop=true;k.v.negate();k.tgt=k.owner;k.owner=r;k.life=Math.min(k.life+1.5,4);k.arm=.25;if(r.isPlayer||k.tgt===player)pop('REFLECTED!','#6fe7ff');sfx.shield(near(r));break;}
      hit=true;break;}}
    if(hit){explode(k.p.clone());scene.remove(k.m);ROCKETS.splice(i,1);}}
  for(let i=BALLS.length-1;i>=0;i--){const b=BALLS[i];b.life-=dt;b.age+=dt;
    // curve gently toward the nearest rider in front of the ball
    {const v=b.bd.velocity,sp=Math.hypot(v.x,v.z);if(sp>3&&b.age>.25){let best=null,bd2=144;for(const o of racers){if(o.S.bailing||(o===b.owner&&b.age<1.5))continue;const dx=o.cb.position.x-b.bd.position.x,dz=o.cb.position.z-b.bd.position.z,d2=dx*dx+dz*dz;if(d2<bd2&&(dx*v.x+dz*v.z)>.5*Math.sqrt(d2)*sp){bd2=d2;best=[dx,dz];}}
      if(best){const l=Math.sqrt(bd2),k=Math.min(1,dt*1.6);v.x+=(best[0]/l*sp-v.x)*k;v.z+=(best[1]/l*sp-v.z)*k;}}}b.m.position.set(b.bd.position.x,b.bd.position.y,b.bd.position.z);b.m.quaternion.set(b.bd.quaternion.x,b.bd.quaternion.y,b.bd.quaternion.z,b.bd.quaternion.w);
    if(b.life<=0||b.bd.position.y<-5){world.removeBody(b.bd);scene.remove(b.m);BALLS.splice(i,1);}}
  for(let i=BLOBS.length-1;i>=0;i--){const o=BLOBS[i];o.v.y-=G*dt;o.p.addScaledVector(o.v,dt);o.m.position.copy(o.p);
    if(o.p.y<=heightAt(o.p.x,o.p.z)+.15&&o.v.y<0){addSlick(o.p.x,o.p.z,o.owner);sfx.splat(clamp(1-o.p.distanceTo(player.root.position)/30,0,1));scene.remove(o.m);BLOBS.splice(i,1);}}
  for(const g of RINGS){if(g.l<=0)continue;g.l-=dt;const u=1-g.l/.45;g.m.scale.setScalar(Math.max(.05,g.R*u));g.m.material.opacity=.85*(1-u);if(g.l<=0)g.m.visible=false;}
  for(const B of BOOMS){if(B.l<=0)continue;B.l-=dt;const u=1-B.l/.5;B.s.scale.setScalar(1+u*5);B.s.material.opacity=1-u;if(B.l<=0)B.s.visible=false;}
  for(const r of racers){if(r.shieldPop){r.shieldPop=false;if(r.isPlayer)pop('SHIELD POP!','#6fe7ff');sfx.shield(near(r)*.7);}
    if(r.hitBy&&r.S.bailing){if(r.isPlayer||near(r)>.02)pop(r.hitBy,'#ffe14a');r.hitBy=null;}
    if(r.shieldT>0)r.shieldT-=dt;if(r.springT>0)r.springT-=dt;updateRoulette(r,dt);
    if(r.ramT>0){r.ramT-=dt;if(!r.S.bailing&&!r.remote&&Math.abs(r.S.speed)>7)for(const o of racers){if(o===r||o.S.bailing||o.remote)continue;if(o.root.position.distanceTo(r.root.position)<1.45){
      if(o.shieldT>0){o.shieldT=0;o.shieldPop=true;}else{o.pendingBail=true;o.hitBy='RAMMED!';}if(r.isPlayer)pop('RAMMED!','#ff7a1a');}}}}}
function clearItems(){for(const s of SLICKS)scene.remove(s.m);SLICKS.length=0;for(const o of BLOBS)scene.remove(o.m);BLOBS.length=0;for(const g of RINGS){g.l=0;g.m.visible=false;}for(const k of ROCKETS)scene.remove(k.m);ROCKETS.length=0;
  for(const b of BALLS){world.removeBody(b.bd);scene.remove(b.m);}BALLS.length=0;for(const b of BOXES)b.t=0;}
// boost flames + shield bubbles
const FLAMES=[];for(let i=0;i<50;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tDust,color:'#ff9a2a',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0}));s.visible=false;scene.add(s);FLAMES.push({s,v:new V3(),l:0});}
let fI=0;
function flame(p,v,sc){const f=FLAMES[fI++%FLAMES.length];f.s.visible=true;f.s.position.copy(p);f.v.copy(v).multiplyScalar(-.15).add(_v3.set((R()-.5),(R()-.2),(R()-.5)));f.l=.25;f.sc=sc||.8;}
function updateFX(dt){
  for(const f of FLAMES){if(f.l<=0)continue;f.l-=dt;f.s.position.addScaledVector(f.v,dt);const u=f.l/.25;f.s.scale.setScalar(f.sc*(.4+u*.8));f.s.material.opacity=u;f.s.material.color.setHSL(.04+u*.09,1,.55);if(f.l<=0)f.s.visible=false;}
  for(const r of racers){
    if(r.boostT>0&&!r.S.bailing){bodyAxes(r);for(let i=0;i<2;i++)flame(_v1.copy(r.root.position).addScaledVector(tF,-.75).addScaledVector(tU,-.2),tV,.9);if(r.isPlayer&&R()<.3)noise(.08,.05,'bandpass',600);}
    if(!r.bubble){r.bubble=new THREE.Mesh(new THREE.SphereGeometry(1.15,20,14),phm({color:'#6fe7ff',transparent:true,opacity:.28,shininess:150,specular:'#ffffff',depthWrite:false}));scene.add(r.bubble);}
    r.bubble.visible=r.shieldT>0&&!r.S.bailing&&(r.shieldT>1.5||((r.shieldT*10)|0)%2===0);
    if(r.bubble.visible){r.bubble.position.copy(r.root.position);r.bubble.position.y+=.25;r.bubble.scale.setScalar(1+Math.sin(clock*9)*.04);}}}
// AI item use: how keen a CPU is depends on its rival style + the skill setting
function aiItems(r,dt){
  if(!r.item&&r.shieldT>0&&r.canBurst){if(racers.some(o=>o!==r&&!o.S.bailing&&o.root.position.distanceTo(r.root.position)<4.5)&&R()<dt*2.5)useItem(r);return;}
  if(!r.item||r.roll>0)return;r.itemT=(r.itemT||0)+dt;
  const ag=r.rival?r.rival.aggro:.6,wait=(1.5-ag)*[1.6,1,.8][SKILL()],ah=targetAhead(r),bh=targetBehind(r),da=ah?ah.prog-r.prog:999,db=bh?r.prog-bh.prog:999;
  let use=false;r.aimWant=0;
  switch(r.item){case 'boost':use=r.itemT>.5*wait&&Math.abs(CV[(r.idx+14)%Ns])<.025&&!nearJump((r.idx+10)%Ns)&&!r.onSC;break;
    case 'rocket':if(da>3&&da<70&&r.itemT>.8*wait)use=true;else if(db>2&&db<25&&r.itemT>1.4*wait){use=true;r.aimWant=-1;}break;
    case 'ball':if(da>2&&da<28&&r.itemT>.6*wait)use=true;else if(db>2&&db<14&&r.itemT>1.2*wait){use=true;r.aimWant=-1;}break;
    case 'oil':if(db>3&&db<30&&r.itemT>.6*wait)use=true;else if(da>9&&da<18&&r.itemT>wait&&SKILL()>0){use=true;r.aimWant=1;}break;
    case 'spring':use=nearJump((r.idx+7)%Ns)&&!nearJump(r.idx)&&r.S.contacts>0&&!r.onSC;break;
    case 'shield':use=r.itemT>.5*wait;break;}
  if(r.itemT>10)use=true;if(use)useItem(r);}
