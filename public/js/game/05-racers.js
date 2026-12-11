'use strict';
// ================= racer factory (bike + rider)
const htB=new V3(0,.5,.43),htT=new V3(0,.7,.365),axisV=htT.clone().sub(htB).normalize(),htM=htB.clone().add(htT).multiplyScalar(.5);
const pq=new THREE.Quaternion().setFromUnitVectors(UP,axisV),invPiv=new THREE.Matrix4().compose(htM,pq,new V3(1,1,1)).invert();
const BB=new V3(0,.31,-.08),RA=new V3(0,.3,-.5),FA=htB.clone().addScaledVector(axisV,-(htB.y-.3)/axisV.y),SEATC=new V3(0,.64,-.3);
function makeRacer(o){
  const r={isPlayer:!!o.player,name:o.name,maxPedal:13.5};
  const M={frame:ph(o.frame,90,'#ffffff'),chrome:ph('#d9dee5',120,'#ffffff'),tire:ph('#232327',8,'#333333'),rim:ph('#cfd3d8',110,'#ffffff'),spoke:ph('#b8bcc2',80),hub:ph('#ffd21f',90,'#ffffff'),grip:ph(o.grip,40),seat:ph('#26262c',30),dark:ph('#3a3a42',40)};
  r.root=new THREE.Group();scene.add(r.root);r.body=new THREE.Group();r.body.position.y=-COMY;r.root.add(r.body);
  const pivot=()=>{const p=new THREE.Group();p.position.copy(htM);p.quaternion.copy(pq);const s=new THREE.Group();p.add(s);const c=new THREE.Group();c.matrixAutoUpdate=false;c.matrix.copy(invPiv);s.add(c);r.body.add(p);return{s,c};};
  const front=r.front=pivot(),rear=r.rear=pivot();
  const wheel=()=>{const w=new THREE.Group();
    const t=new THREE.Mesh(new THREE.TorusGeometry(.262,.048,5,16),M.tire);t.rotation.y=Math.PI/2;w.add(t);
    const rr=new THREE.Mesh(new THREE.TorusGeometry(.215,.016,4,16),M.rim);rr.rotation.y=Math.PI/2;w.add(rr);
    for(let i=0;i<4;i++){const s=new THREE.Mesh(new THREE.BoxGeometry(.012,.42,.014),M.spoke);s.rotation.x=i*Math.PI/4;w.add(s);}
    const h=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.13,6),M.hub);h.rotation.z=Math.PI/2;w.add(h);
    for(const s of[-1,1]){const p=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,.11,6),M.chrome);p.rotation.z=Math.PI/2;p.position.x=s*.12;w.add(p);}return w;};
  r.fw=wheel();r.fw.position.copy(FA);front.c.add(r.fw);
  for(const s of[-1,1])front.c.add(tube(htB.clone().setX(s*.055),FA.clone().setX(s*.06),.018,M.chrome));
  {const cr=new THREE.Mesh(new THREE.BoxGeometry(.15,.04,.06),M.chrome);cr.position.copy(htB);front.c.add(cr);}
  const ST=htT.clone().addScaledVector(axisV,.07);
  {const s=new THREE.Mesh(new THREE.BoxGeometry(.07,.06,.09),M.dark);s.position.copy(ST);front.c.add(s);}
  r.gripMk={};
  for(const s of[-1,1]){front.c.add(tube(new V3(s*.09,ST.y,ST.z),new V3(s*.25,1.0,.31),.017,M.chrome));front.c.add(tube(new V3(s*.25,1.0,.31),new V3(s*.39,1.0,.30),.03,M.grip,6));
    const mk=new THREE.Object3D();mk.position.set(s*.32,1.0,.305);front.c.add(mk);r.gripMk[s>0?'L':'R']=mk;}
  front.c.add(tube(new V3(-.17,.89,.335),new V3(.17,.89,.335),.014,M.chrome),tube(new V3(-.09,ST.y,ST.z),new V3(.09,ST.y,ST.z),.016,M.chrome));
  r.rw=wheel();r.rw.position.copy(RA);rear.c.add(r.rw);
  rear.c.add(tube(htB,htT,.032,M.frame,6),tube(new V3(0,.66,.37),SEATC,.024,M.frame),tube(htB,BB,.028,M.frame),tube(BB,SEATC,.026,M.frame));
  for(const s of[-1,1])rear.c.add(tube(BB.clone().setX(s*.04),RA.clone().setX(s*.06),.016,M.frame),tube(SEATC.clone().setX(s*.02),RA.clone().setX(s*.06),.014,M.frame));
  rear.c.add(tube(SEATC,new V3(0,.74,-.33),.018,M.chrome));
  {const s=new THREE.Mesh(new THREE.BoxGeometry(.13,.05,.25),M.seat);s.position.set(0,.77,-.33);s.rotation.x=-.12;rear.c.add(s);}
  {const cr=new THREE.Mesh(new THREE.TorusGeometry(.085,.012,4,12),M.chrome);cr.rotation.y=Math.PI/2;cr.position.set(-.055,BB.y,BB.z);rear.c.add(cr);
   rear.c.add(tube(new V3(-.055,BB.y+.085,BB.z),new V3(-.055,RA.y+.04,RA.z),.007,M.dark,4),tube(new V3(-.055,BB.y-.085,BB.z),new V3(-.055,RA.y-.04,RA.z),.007,M.dark,4));}
  r.crank=new THREE.Group();r.crank.position.copy(BB);rear.c.add(r.crank);r.footMk={};r.pedalG=[];
  for(const s of[-1,1]){const arm=new THREE.Mesh(new THREE.BoxGeometry(.025,.19,.03),M.chrome);arm.position.set(s*.075,-s*.085,0);r.crank.add(arm);
    const pg=new THREE.Group();pg.position.set(s*.14,-s*.17,0);r.crank.add(pg);r.pedalG.push(pg);
    pg.add(new THREE.Mesh(new THREE.BoxGeometry(.1,.025,.08),M.dark));
    const mk=new THREE.Object3D();mk.position.set(-s*.01,.04,0);pg.add(mk);r.footMk[s>0?'L':'R']=mk;}
  // rider
  const RM={skin:ph(o.skin,25,'#444444'),shirt:ph(o.shirt,20,'#333333'),pants:ph(o.pants,15,'#333333'),shoe:ph('#f6f6f6',70),sole:ph(o.sole,50),helmet:ph(o.helmet,130,'#ffffff'),visor:ph('#202028',130,'#ffffff'),glove:ph('#26262e',30),
    eyeW:new THREE.MeshBasicMaterial({color:'#ffffff'}),eyeB:new THREE.MeshBasicMaterial({color:'#111111'}),mouth:new THREE.MeshBasicMaterial({color:'#4a1020'})};
  const rr=r.riderRoot=new THREE.Group();r.body.add(rr);
  const cyl=(rad,m)=>{const x=new THREE.Mesh(new THREE.CylinderGeometry(rad,rad*.9,1,6),m);rr.add(x);return x;};
  const ball=(rad,m)=>{const x=new THREE.Mesh(new THREE.IcosahedronGeometry(rad,0),m);rr.add(x);return x;};
  const P=r.P={};
  P.pelvis=new THREE.Mesh(new THREE.BoxGeometry(.3,.17,.2),RM.pants);rr.add(P.pelvis);
  P.torso=new THREE.Mesh(new THREE.BoxGeometry(.37,1,.23),RM.shirt);rr.add(P.torso);
  {const n=new THREE.Mesh(new THREE.BoxGeometry(.18,.16,.02),new THREE.MeshBasicMaterial({color:'#ffffff'}));n.position.set(0,.05,-.12);P.torso.add(n);
   const cv=document.createElement('canvas');cv.width=16;cv.height=16;const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,16,16);g.fillStyle='#111';g.font='bold 14px Tahoma,sans-serif';g.textAlign='center';g.fillText(o.num,8,13);
   const nt=new THREE.CanvasTexture(cv);nt.magFilter=THREE.NearestFilter;nt.colorSpace=THREE.NoColorSpace;const n2=new THREE.Mesh(new THREE.PlaneGeometry(.16,.15),new THREE.MeshBasicMaterial({map:nt}));n2.position.set(0,.05,-.132);n2.rotation.y=Math.PI;P.torso.add(n2);}
  P.neck=cyl(.06,RM.skin);
  P.head=new THREE.Group();rr.add(P.head);
  {P.head.add(new THREE.Mesh(new THREE.IcosahedronGeometry(.2,1),RM.skin));
   const hel=new THREE.Mesh(new THREE.SphereGeometry(.225,9,6,0,Math.PI*2,0,Math.PI*.52),RM.helmet);hel.rotation.x=-.25;hel.position.y=.03;P.head.add(hel);
   const st=new THREE.Mesh(new THREE.BoxGeometry(.05,.03,.46),lam('#ffffff'));st.position.set(0,.235,-.02);st.rotation.x=-.25;P.head.add(st);
   const vz=new THREE.Mesh(new THREE.BoxGeometry(.32,.035,.14),RM.visor);vz.position.set(0,.13,.2);vz.rotation.x=.2;P.head.add(vz);P.helm=[hel,st,vz];
   P.eyes=[];P.pupils=[];
   for(const s of[-1,1]){const e=new THREE.Mesh(new THREE.IcosahedronGeometry(.062,1),RM.eyeW);e.position.set(s*.075,.03,.175);P.head.add(e);P.eyes.push(e);
     const p=new THREE.Mesh(new THREE.IcosahedronGeometry(.03,0),RM.eyeB);p.position.set(0,0,.045);e.add(p);P.pupils.push(p);}
   const no=new THREE.Mesh(new THREE.IcosahedronGeometry(.04,0),RM.skin);no.position.set(0,-.04,.2);P.head.add(no);
   P.mouth=new THREE.Mesh(new THREE.BoxGeometry(.09,.022,.02),RM.mouth);P.mouth.position.set(0,-.11,.17);P.head.add(P.mouth);
   for(const s of[-1,1]){const ear=new THREE.Mesh(new THREE.IcosahedronGeometry(.05,0),RM.skin);ear.position.set(s*.2,-.02,0);P.head.add(ear);}}
  for(const s of['L','R']){
    P['ua'+s]=cyl(.05,RM.shirt);P['fa'+s]=cyl(.042,RM.skin);P['el'+s]=ball(.045,RM.skin);P['ha'+s]=ball(.055,RM.glove);
    P['th'+s]=cyl(.07,RM.pants);P['sh'+s]=cyl(.058,RM.pants);P['kn'+s]=ball(.065,RM.pants);
    const shoe=new THREE.Group();const b=new THREE.Mesh(new THREE.BoxGeometry(.13,.09,.27),RM.shoe);b.position.z=.04;shoe.add(b);
    const so=new THREE.Mesh(new THREE.BoxGeometry(.14,.03,.28),RM.sole);so.position.set(0,-.05,.04);shoe.add(so);rr.add(shoe);P['so'+s]=shoe;}
  // shadows
  const smat=new THREE.MeshBasicMaterial({map:tShadow,transparent:true,opacity:.45,depthWrite:false,color:'#000'});
  r.shadow=new THREE.Mesh(new THREE.PlaneGeometry(1.6,1.6).rotateX(-Math.PI/2),smat);r.shadow.renderOrder=1;scene.add(r.shadow);
  r.shadow2=new THREE.Mesh(r.shadow.geometry,smat.clone());r.shadow2.renderOrder=1;r.shadow2.visible=false;scene.add(r.shadow2);
  if(o.tag){const cv=document.createElement('canvas');cv.width=64;cv.height=24;const g=cv.getContext('2d');g.font='italic bold 18px "Trebuchet MS",Tahoma,sans-serif';g.textAlign='center';g.lineWidth=5;g.strokeStyle='#000';g.strokeText(o.tag,32,18);g.fillStyle=o.tagColor;g.fillText(o.tag,32,18);
    const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.NoColorSpace;t.magFilter=THREE.NearestFilter;r.tag=new THREE.Sprite(new THREE.SpriteMaterial({map:t,fog:false,depthTest:false}));r.tag.scale.set(1.3,.49,1);r.tag.renderOrder=5;scene.add(r.tag);}
  r.S={pos:new V3(),vel:new V3(),yaw:0,speed:0,contacts:2,airFrames:0,delta:0,grounded:true,steer:0,air:null,crank:Math.PI/2,wheel:0,wspd:0,charging:false,chargeT:0,bailing:false,bailT:0,pedaling:false,braking:false,score:0};
  r.VS={idle:0,acc:new V3(),prevV:new V3(),respawnT:0,tick:0,comp:.03};
  r.RS={crouch:0,squash:0,squashV:0,hopExt:0,pa:0,brk:0,hO:new V3(),hV:new V3(),t:0,bail:false,blinkT:2+R()*2,look:0,lookT:0};
  r.RAG={vel:new V3(),ang:new V3(),bvel:new V3(),bang:new V3()};
  r.J={};for(const k of['hip','chest','neck','head','shL','shR','hipL','hipR','gL','gR','fL','fR','kL','kR','ftL','ftR','eL','eR','hL','hR'])r.J[k]=new V3();
  r.input={up:false,down:false,left:false,right:false,jump:false,steer:0};r.trickQ=[];r.jumpLock=true;
  r.idx=0;r.prog=0;r.lapsDone=0;r.lapStart=0;r.bestLap=Infinity;r.finished=false;r.finishTime=Infinity;r.offTrack=false;r.lane=0;r.laneT=0;r.laneTarget=0;r.stuckT=0;r.auto=!o.player;r.sprint=o.player?0:1;r.taps=[];r.strokeT=0;r.foot=0;r.footT=0;r.stand=1;r.leanVis=0;r.item=null;r.roll=0;r.boostT=0;r.boostF=950;r.shieldT=0;r.stallT=0;
  const b=r.cb=new CANNON.Body({mass:MASS,fixedRotation:true,collisionFilterGroup:G_BIKE,collisionFilterMask:G_GROUND|G_BIKE|G_PROP|G_WALL,angularDamping:.04,linearDamping:0,allowSleep:false});
  r.shChassis=new CANNON.Box(new CANNON.Vec3(.12,.15,.7));b.addShape(r.shChassis,new CANNON.Vec3(0,.56-COMY,0));
  r.shTorso=new CANNON.Sphere(.28);b.addShape(r.shTorso,TORSO_OFF);r.shHead=new CANNON.Sphere(.24);b.addShape(r.shHead,HEAD_OFF);
  r.shWheelR=new CANNON.Cylinder(.3,.3,.06,10);r.shWheelF=new CANNON.Cylinder(.3,.3,.06,10);
  world.addBody(b);IX=b.inertia.x;IY=b.inertia.y;IZ=b.inertia.z;
  b.addEventListener('collide',e=>{if(r.S.bailing)return;const o=e.body,c=e.contact,sh=c.bi===b?c.si:c.sj,imp=Math.abs(c.getImpactVelocityAlongNormal());r.lastHit={o,imp,torso:sh===r.shTorso||sh===r.shHead};
    if(o.isHazard){if(r.shieldT>0){r.shieldT=0;r.shieldPop=true;}else r.pendingBail=true;return;}
    if(o.isGround){if(sh===r.shTorso||sh===r.shHead)r.pendingBail=true;return;}
    if(o.mass>0&&o.mass<50)return;
    if(imp>(o.mass>0?10:9.5)){if(r.shieldT>0){r.shieldT=0;r.shieldPop=true;}else r.pendingBail=true;}});
  r.wheels=[0,1].map(()=>({comp:.03,contact:true,load:0,slip:0,vLong:0,n:new V3(0,1,0),spd:0,ang:0}));
  r.mats={frame:M.frame,grip:M.grip,rim:M.rim,hub:M.hub,chrome:M.chrome,skin:RM.skin,shirt:RM.shirt,pants:RM.pants,sole:RM.sole,helmet:RM.helmet};
  return r;}
// riders you can play as (looks only; picked per profile)
const CHARS=[
  {name:'MERTRA',desc:'THE ORIGINAL. GREEN TEE, PINK LID.',pal:{skin:'#ffc996',shirt:'#25c76a',pants:'#2f3f7d',sole:'#e2302c',helmet:'#ff2f62',head:{style:'helmet'}}},
  {name:'DASH',desc:'ALL GAS, NO BRAKES.',pal:{skin:'#f1c27d',shirt:'#ff3a3a',pants:'#1a1a22',sole:'#ffffff',helmet:'#ffffff',head:{style:'spiky',c1:'#3a2414',c2:'#ff3a3a'}}},
  {name:'KIKI',desc:'THE QUEEN OF THE SKATEPARK.',pal:{skin:'#ffd7b5',shirt:'#ff8ad8',pants:'#5a2a8a',sole:'#ffe14a',helmet:'#8a6bff',head:{style:'pigtails',c1:'#ffcf5a',c2:'#8a6bff'}}},
  {name:'RAY',desc:'SMOOTH STYLE, BIG AIR.',pal:{skin:'#8d5524',shirt:'#ffb52e',pants:'#3a5a2a',sole:'#2a2a30',helmet:'#1a3fd8',head:{style:'cap',c1:'#1a3fd8',c2:'#ffffff'}}},
  {name:'NOVA',desc:'NIGHT RIDER FROM THE CITY.',pal:{skin:'#c68642',shirt:'#1b2240',pants:'#2ee6ff',sole:'#2ee6ff',helmet:'#e8eef5',head:{style:'afro',c1:'#1a1208',c2:'#2ee6ff'}}},
  {name:'MOSS',desc:'TRAIL KID. LIVES IN THE JUNGLE.',pal:{skin:'#e0ac69',shirt:'#4f7d2c',pants:'#a8946a',sole:'#5a3d24',helmet:'#4f5d2f',head:{style:'beanie',c1:'#c0562a',c2:'#ffe14a'}}},
  {name:'BLAZE',desc:'HOT-HEADED. ALWAYS FIRST TO THE JUMP.',pal:{skin:'#ffdbac',shirt:'#ff6a14',pants:'#2a2a30',sole:'#ff2a0a',helmet:'#141418',head:{style:'mohawk',c1:'#ff3a0a',c2:'#141418'}}},
  {name:'FROSTY',desc:'COOL UNDER PRESSURE.',pal:{skin:'#f6e0d0',shirt:'#bfe2f6',pants:'#e8eef5',sole:'#7cc8ff',helmet:'#7cc8ff',head:{style:'earmuffs',c1:'#eef4fa',c2:'#7cc8ff'}}}];
const myChar=()=>CHARS[PROFILE().char|0]||CHARS[0];
function dressRider(r,pal){for(const k of['skin','shirt','pants','sole','helmet'])if(pal[k]&&r.mats[k])r.mats[k].uniforms.color.value.set(pal[k]);setHead(r,pal.head);}
// signature hair / headgear on the big cartoon head. style: helmet, spiky, pigtails, cap, afro, beanie, mohawk, earmuffs, ponytail, bandana
// c1 = hair / hat colour, c2 = accent (band, ribbons, pom-pom, headphones)
function setHead(r,H){const P=r.P;if(!P||!P.head)return;H=H||{style:'helmet'};if(P.hacc){P.head.remove(P.hacc);P.hacc=null;}
  for(const m of P.helm||[])m.visible=H.style==='helmet';if(H.style==='helmet')return;
  const g=P.hacc=new THREE.Group(),m1=ph(H.c1||'#3a2414',30,'#444444'),m2=ph(H.c2||'#ffffff',60,'#ffffff');
  const add=(geo,m,x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.scale.set(sx,sy,sz);g.add(o);return o;};
  const cap=(rad,m,cut=.5)=>add(new THREE.SphereGeometry(rad,10,6,0,Math.PI*2,0,Math.PI*cut),m,0,.02,-.01,-.18);
  switch(H.style){
    case 'spiky':cap(.212,m1,.46);for(let i=0;i<8;i++){const a=i/8*Math.PI*2,t=.55;add(new THREE.ConeGeometry(.06,.2,5),m1,Math.sin(a)*.12,.2,Math.cos(a)*.12-.03,Math.cos(a)*t,0,-Math.sin(a)*t);}
      add(new THREE.ConeGeometry(.065,.24,5),m1,0,.27,-.02);add(new THREE.TorusGeometry(.205,.026,4,18),m2,0,.06,0,Math.PI/2+.12);break;
    case 'pigtails':cap(.214,m1,.52);for(const s of[-1,1]){add(new THREE.IcosahedronGeometry(.1,1),m1,s*.25,.0,-.05);add(new THREE.BoxGeometry(.05,.07,.07),m2,s*.19,.07,-.04,0,0,s*.4);}
      add(new THREE.BoxGeometry(.3,.06,.08),m1,0,.13,.15,.5);break;
    case 'cap':cap(.218,m1,.45);add(new THREE.BoxGeometry(.22,.025,.16),m1,0,.09,-.24,.18);add(new THREE.IcosahedronGeometry(.025,0),m2,0,.235,-.02);
      add(new THREE.BoxGeometry(.1,.05,.02),m2,0,.06,-.215);break;
    case 'afro':add(new THREE.IcosahedronGeometry(.24,1),m1,0,.12,-.07,0,0,0,1.12,1,.92);
      add(new THREE.TorusGeometry(.27,.025,4,18,Math.PI),m2,0,.05,0,0,0,0);for(const s of[-1,1])add(new THREE.CylinderGeometry(.08,.08,.06,10),m2,s*.27,.03,0,0,0,Math.PI/2);break;
    case 'beanie':cap(.222,m1,.52);add(new THREE.TorusGeometry(.215,.035,5,18),m1,0,.05,0,Math.PI/2+.1);add(new THREE.IcosahedronGeometry(.075,1),m2,0,.27,-.03);break;
    case 'mohawk':cap(.203,ph('#2a1a10',20),.4);for(let i=0;i<6;i++){const z=.16-i*.075,h=.1+Math.sin(i/5*Math.PI)*.08;add(new THREE.BoxGeometry(.045,h,.07),m1,0,.2+h/2-.03-Math.abs(i-2.5)*.012,z,-.25+i*.08);}break;
    case 'earmuffs':cap(.215,m1,.5);add(new THREE.TorusGeometry(.235,.022,4,18,Math.PI),m2,0,.02,0);for(const s of[-1,1])add(new THREE.IcosahedronGeometry(.085,1),m2,s*.23,.0,0);break;
    case 'ponytail':cap(.214,m1,.5);add(new THREE.ConeGeometry(.085,.32,6),m1,0,-.02,-.27,-2.5);add(new THREE.TorusGeometry(.05,.02,4,10),m2,0,.08,-.21,.6);break;
    case 'bandana':cap(.218,m1,.42);add(new THREE.IcosahedronGeometry(.05,0),m1,0,.07,-.22);add(new THREE.BoxGeometry(.04,.14,.03),m1,.04,-.02,-.22,0,0,.4);add(new THREE.BoxGeometry(.04,.13,.03),m1,-.04,-.02,-.22,0,0,-.4);break;}
  P.head.add(g);}
const player=makeRacer({player:true,name:'YOU',num:'7',frame:'#ff6a14',grip:'#19b7ff',skin:'#ffc996',shirt:'#25c76a',pants:'#2f3f7d',sole:'#e2302c',helmet:'#ff2f62'});
dressRider(player,myChar().pal);
// CPU rivals: each one rides differently (top: extra top speed, corner: cornering speed, trick: how often they trick,
// aggro: how keen they are on power-ups, perfect: chance of a perfect landing, sc: how often they gamble on the shortcut)
const RIVALS={
  BOLT:{style:'SPEED',desc:'BOLT: FASTEST ON THE STRAIGHTS, BUT RARELY BOTHERS WITH TRICKS.',col:'#ff3d8b',top:.9,corner:.97,trick:.25,aggro:.5,perfect:.2,sc:1.2,
    pal:{frame:'#22d3ee',grip:'#ff3d8b',skin:'#e7a777',shirt:'#9b5cff',pants:'#2a2a30',sole:'#ffd21f',helmet:'#ffd21f',head:{style:'helmet'}}},
  FLIP:{style:'TRICKS',desc:'FLIP: TRICKS OFF EVERY JUMP AND NAILS PERFECT LANDINGS.',col:'#2ee6ff',top:-.25,corner:1,trick:1,aggro:.35,perfect:.7,sc:.8,
    pal:{frame:'#ff7a1a',grip:'#2ee6ff',skin:'#8d5a3b',shirt:'#2ee6ff',pants:'#1c2a4a',sole:'#ffffff',helmet:'#2a64d8',head:{style:'cap',c1:'#2a64d8',c2:'#ff7a1a'}}},
  MOJO:{style:'POWER-UPS',desc:'MOJO: GRABS EVERY BOX AND FIRES THE MOMENT YOU ARE IN RANGE.',col:'#7cff4a',top:0,corner:1,trick:.45,aggro:1,perfect:.3,sc:.6,
    pal:{frame:'#3a3a42',grip:'#7cff4a',skin:'#f2c6a0',shirt:'#3fae3a',pants:'#3a2a1a',sole:'#7cff4a',helmet:'#111111',head:{style:'bandana',c1:'#7cff4a',c2:'#111111'}}},
  ROXY:{style:'ALL-ROUND',desc:'ROXY: NO WEAK SPOTS. SMOOTH LINES AND SMART POWER-UP USE.',col:'#ffb52e',top:.35,corner:1.04,trick:.6,aggro:.7,perfect:.45,sc:1,
    pal:{frame:'#ffffff',grip:'#ff2f62',skin:'#ffd7b5',shirt:'#ff2f62',pants:'#ffffff',sole:'#ff2f62',helmet:'#ffb52e',head:{style:'ponytail',c1:'#5a2a14',c2:'#ff2f62'}}}};
const RIVAL_KEYS=Object.keys(RIVALS);
// three CPU slots; which rival sits in each one comes from the race setup screen
const CPUS=[0,1,2].map(i=>{const k=RIVAL_KEYS[i];const r=makeRacer({name:k,num:String(i+2),...RIVALS[k].pal,tag:k,tagColor:RIVALS[k].col});r.cpuSlot=i;r.rival=RIVALS[k];r.mapCol=RIVALS[k].col;return r;});
const bot=CPUS[0];
const racers=[player,...CPUS];
function racerOn(r,on){const i=racers.indexOf(r);
  if(on){if(i<0)racers.push(r);if(world.bodies.indexOf(r.cb)<0)world.addBody(r.cb);r.root.visible=true;r.shadow.visible=true;if(r.tag)r.tag.visible=true;}
  else{if(i>=0)racers.splice(i,1);removeRag(r);r.S.bailing=false;if(world.bodies.indexOf(r.cb)>=0)world.removeBody(r.cb);
    r.root.visible=false;r.shadow.visible=false;r.shadow2.visible=false;if(r.tag)r.tag.visible=false;if(r.bubble)r.bubble.visible=false;r.S.speed=0;}}
// put the riders picked on the race setup screen on the grid (offline only)
function applyCpuSetup(){const pick=[SET.cpu1,SET.cpu2,SET.cpu3];
  CPUS.forEach((r,i)=>{const v=pick[i]|0;
    if(v>0&&!NET.inRace){const k=RIVAL_KEYS[v-1],R0=RIVALS[k];r.rival=R0;r.name=k;r.mapCol=R0.col;
      if(r.paintKey!==k){paint(r,R0.pal);setTag(r,k,R0.col);r.paintKey=k;}racerOn(r,true);}
    else racerOn(r,false);});
  racers.sort((a,b)=>(a===player?-1:b===player?1:0)||((a.cpuSlot??9)-(b.cpuSlot??9)));}
const SKILL=()=>NET.inRace?1:SET.skill|0;

// ================= race state
const RACE={state:'title',t:0,count:0,lastCount:0,finishOrder:0,bestTime:Infinity};
RACE.bestTime=bestOf(MAPKEY);
let clock=0,paused=false;
const TRICKS={superman:{name:'SUPERMAN',dur:.95,pts:500},tailwhip:{name:'TAILWHIP',dur:.75,pts:700},barspin:{name:'BARSPIN',dur:.55,pts:350},nohander:{name:'NO HANDER',dur:.8,pts:400}};
