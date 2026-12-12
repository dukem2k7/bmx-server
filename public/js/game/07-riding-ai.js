'use strict';
// ================= riding (arcade controller: direct and predictable; cannon only does collisions, props + ragdolls)
const ACC=12,LW=.5+FA.z,WR=.3;
const tq=new THREE.Quaternion(),tF=new V3(),tU=new V3(),tL=new V3(),tV=new V3(),tOm=new V3(),tH=new V3(),tW=new V3();
const _v4=new V3(),_q=new THREE.Quaternion(),cF=new CANNON.Vec3(),cA=new CANNON.Vec3(),cT=new CANNON.Vec3();
const qY=new THREE.Quaternion(),qP=new THREE.Quaternion(),qR=new THREE.Quaternion(),AXX=new V3(1,0,0),AXZ=new V3(0,0,1);
function bodyAxes(r){const b=r.cb,q=b.quaternion;tq.set(q.x,q.y,q.z,q.w);tF.set(0,0,1).applyQuaternion(tq);tU.set(0,1,0).applyQuaternion(tq);tL.set(1,0,0).applyQuaternion(tq);
  tV.set(b.velocity.x,b.velocity.y,b.velocity.z);tOm.set(b.angularVelocity.x,b.angularVelocity.y,b.angularVelocity.z);}
function heading(r){const q=r.cb.quaternion;tq.set(q.x,q.y,q.z,q.w);const f=_v4.set(0,0,1).applyQuaternion(tq);return Math.atan2(f.x,f.z);}
function torque(b,v,m){cT.set(v.x*m,v.y*m,v.z*m);b.applyTorque(cT);}
function orient(r,yaw,pitchUp,roll){qY.setFromAxisAngle(UP,yaw);qP.setFromAxisAngle(AXX,-pitchUp);qR.setFromAxisAngle(AXZ,roll);qY.multiply(qP).multiply(qR);r.cb.quaternion.set(qY.x,qY.y,qY.z,qY.w);}
// ground under both wheels -> slope, ride height, and whether we're cresting a kicker lip
function probe(r){const S=r.S,b=r.cb,fx=Math.sin(S.yaw),fz=Math.cos(S.yaw),x=b.position.x,z=b.position.z;
  const rx=x-fx*.5,rz=z-fz*.5,qx=x+fx*FA.z,qz=z+fz*FA.z,hR=heightAt(rx,rz),hF=heightAt(qx,qz);
  S.gTh=Math.atan2(hF-hR,LW);
  const a=S.wh,piv=a>0?.5:FA.z,off=piv*Math.sin(Math.abs(a))+(COMY-.03)*(Math.cos(a)-1);
  S.gY=hR+(hF-hR)*.5/LW+COMY-.03+off;
  S.sR=(heightAt(rx+fx*.15,rz+fz*.15)-heightAt(rx-fx*.15,rz-fz*.15))/.3;
  S.sF=(heightAt(qx+fx*.15,qz+fz*.15)-heightAt(qx-fx*.15,qz-fz*.15))/.3;}
function racingNow(){return RACE.state==='race'||RACE.state==='done';}
function preStep(r,dt){if(r.remote)return;
  const b=r.cb,S=r.S,inp=r.input,upg=isMe(r)&&!r.auto,gk=upg?UPG.grip():1;   // upg: your Briefcase upgrades applyS.vel.set(b.velocity.x,b.velocity.y,b.velocity.z);
  if(S.bailing){r.wheels[0].contact=r.wheels[1].contact=false;return;}
  b.angularVelocity.set(0,0,0);
  // steering eases in over ~0.2s on keys, snaps back quicker; sticks are direct
  {const tg=inp.steer,back=Math.abs(tg)<Math.abs(S.steer)||(tg!==0&&Math.sign(tg)!==Math.sign(S.steer));
   S.steer=approach(S.steer,tg,(r.auto?7:pad.ax?12:(back?10:5)*(r.isPlayer?STEERK[SET.steer]:1)*(upg?UPG.steer():1))*dt);}
  S.braking=inp.down;S.pedaling=(inp.up||r.strokeT>0)&&!S.charging&&!S.braking;if(r.stallT>0){r.stallT-=dt;S.pedaling=false;}
  const lin=clamp((inp.leanB?1:0)-(inp.leanF?1:0)+(inp.leanAx||0),-1,1);
  const oil=onOil(r),sf=surfAt(r);
  if(r.spinV){S.yaw+=r.spinV*dt;r.spinV*=Math.exp(-1.8*dt);if(Math.abs(r.spinV)<.05)r.spinV=0;}
  if(r.boostT>0)r.boostT-=dt;
  if(!S.gnd){S.contacts=0;S.charging=false;r.wheels[0].contact=r.wheels[1].contact=false;if(S.air)airControl(r,dt);if(!inp.jump)r.jumpLock=false;return;}
  const th=S.gTh,c=Math.cos(th),sn=Math.sin(th);
  let fx=Math.sin(S.yaw),fz=Math.cos(S.yaw);
  // read back what the collision solver left us with (walls, bales, the other rider)
  let vF=(b.velocity.x*fx+b.velocity.z*fz)*c+b.velocity.y*sn,vL=b.velocity.x*fz-b.velocity.z*fx;
  // pedals: hold W to cruise, mash W to sprint
  let top=r.auto?r.maxPedal:13+(upg?UPG.top():0)+3.5*r.sprint*(upg?UPG.sprint():1);if(r.offTrack)top*=.78+(upg?UPG.offroad():0);if(sf==='mud')top*=Math.min(.85,.6*(1+(gk-1)*.8));if(S.wh>.15)top*=.93;if(r.boostT>0)top+=7;top=itemTop(r,top);
  if(S.pedaling)vF+=(vF<0?16:ACC*(upg?UPG.accel():1)*(r.strokeT>0?1.2:1))*Math.max(0,1-vF/top)*dt;
  if(r.boostT>0)vF+=(r.boostF||950)/MASS*dt;
  if(r.jetT>0)vF+=820/MASS*dt;
  // brake, then reverse if you keep holding it
  if(S.braking){if(vF>.3){vF=Math.max(0,vF-(lin<0?21:17)*(sf==='ice'?.4:1)*(upg?UPG.brake():1)*dt);r.revT=0;}
    else if(racingNow()&&!r.auto){r.revT=(r.revT||0)+dt;if(r.revT>.3&&vF>-3.5)vF-=6*dt;}}else r.revT=0;
  {const dr=(r.offTrack?1.4:.3)+(sf==='mud'?2.6:0)+.0042*vF*vF;vF-=Math.sign(vF)*Math.min(Math.abs(vF),dr*dt);}
  if(vF>top+.5&&slowed(r))vF-=(vF-top)*Math.min(1,dt*2.2);   // flat tire, plunger, magnet, shrink ray
  vF-=G*sn*.55*dt;
  // turning: a fixed, speed-dependent carve rate (tight when slow, wider when flying)
  const sp=Math.abs(vF);let w=Math.min(.8+sp/1.5,2.3)/(1+sp*.045);if(S.wh>.15)w*=.6;if(oil)w*=.3;else if(sf==='ice')w*=Math.min(1,.6*gk);if(upg)w*=1+(UPG.steer()-1)*.5;
  const yr=S.steer*w*(vF<-.1?-1:1);S.yaw+=yr*dt;r.yawRate=yr+(r.spinV||0);
  vL*=Math.exp(-(oil?.6:(sf==='ice'?1.5:r.offTrack?8:14)*gk)*dt);
  fx=Math.sin(S.yaw);fz=Math.cos(S.yaw);
  b.velocity.x=fx*vF*c+fz*vL;b.velocity.z=fz*vF*c-fx*vL;b.velocity.y=vF*sn;
  S.speed=S.vF=vF;S.delta=S.steer*.5/(1+sp*.12);
  // lean back = wheelie, lean forward + brake = stoppie
  {let wt=0;if(lin>0&&vF>1.5&&!S.charging)wt=.42*lin;else if(lin<0&&S.braking&&vF>2)wt=-.3;
   S.wh=approach(S.wh,wt,(wt===0?3.5:Math.abs(wt)>Math.abs(S.wh)?2.2:3)*dt);}
  {const lt=clamp(-Math.atan(vF*yr/G),-.6,.6)-.2*r.foot;S.lean+=(lt-S.lean)*Math.min(1,dt*8);}
  S.yo*=Math.exp(-dt*11);S.bump*=Math.exp(-dt*8);
  orient(r,S.yaw+S.yo+(r.flatT>0?Math.sin(clock*24)*.05:0),th+S.wh,S.lean);
  S.contacts=2;
  {const w0=r.wheels[0],w1=r.wheels[1];w0.contact=S.wh>-.12;w1.contact=S.wh<.12;
   for(const ww of r.wheels){ww.vLong=vF;ww.comp=.03+S.bump;ww.slip=0;}
   w0.slip=Math.max(Math.abs(vL)-.6,S.braking&&vF>4?vF*.4:0);}
  // bunny hop: hold space to load up, release to pop
  if(inp.jump&&!r.jumpLock){if(!S.charging){S.charging=true;S.chargeT=0;}S.chargeT+=dt;}
  else if(S.charging){S.charging=false;const ch=clamp(S.chargeT/.4,.25,1);
    b.velocity.y=Math.max(b.velocity.y,0)+3.6+2.6*ch;S.gnd=false;startAir(r);
    r.RS.hopExt=1;if(r.isPlayer)sfx.hop();dust(_v4.copy(r.root.position).setY(r.root.position.y-COMY),4,.6,.5);}
  // kicker lip: rear wheel still on the steep face, front already over the flat -> launch
  if(S.gnd&&vF>4&&S.sR>.4&&S.sF<.2){let vy=vF*Math.sin(Math.atan(S.sR))*.72;
    if(S.charging){vy+=1.6*clamp(S.chargeT/.4,.25,1);S.charging=false;}
    b.velocity.y=Math.max(b.velocity.y,vy);S.gnd=false;startAir(r);r.RS.hopExt=.7;}
  if(!inp.jump)r.jumpLock=false;}
function airControl(r,dt){
  const S=r.S,A=S.air,inp=r.input,b=r.cb;if(r.springT>0)b.velocity.y+=G*.45*dt;   // super spring: floaty moon gravity
  for(const k of['leanF','leanB','left','right'])if(!inp[k])A.held[k]=false;if(Math.abs(inp.leanAx||0)<.2)A.held.ax=false;
  const L=inp.left&&!A.held.left,Rr=inp.right&&!A.held.right,LF=inp.leanF&&!A.held.leanF,LB=inp.leanB&&!A.held.leanB;
  // spin (A/D): let go and the rider squares up to the nearest 180
  if(L!==Rr)A.spinV=approach(A.spinV,(L?1:-1)*SPIN_RATE*(isMe(r)?UPG.air():1),50*dt);
  else{const tg=Math.round(A.spin/Math.PI)*Math.PI;A.spinV=clamp((tg-A.spin)*8,-SPIN_RATE,SPIN_RATE);}
  // flips (arrow keys, or a fresh W/S): let go and the nose settles onto the landing
  const fd=clamp((LB?1:0)-(LF?1:0)+(A.held.ax?0:(inp.leanAx||0)),-1,1);
  const vh=Math.hypot(b.velocity.x,b.velocity.z),want=Math.atan2(b.velocity.y,Math.max(vh,.01))*.45*clamp(vh/5,0,1);
  if(fd!==0)A.flipV=approach(A.flipV,fd*FLIP_RATE*(isMe(r)?UPG.air():1),50*dt);
  else{const tg=want+2*Math.PI*Math.round((A.pa-want)/(2*Math.PI));A.flipV=clamp((tg-A.pa)*8,-FLIP_RATE,FLIP_RATE);}
  A.spin+=A.spinV*dt;A.pa+=A.flipV*dt;A.flip+=A.flipV*dt;
  S.lean*=Math.exp(-dt*6);S.wh*=Math.exp(-dt*4);
  orient(r,S.yaw+A.spin,A.pa,S.lean);}
function startAir(r){const S=r.S,b=r.cb,inp=r.input;S.gnd=false;S.grounded=false;
  S.air={x0:b.position.x,z0:b.position.z,y0:b.position.y,maxY:b.position.y,t:0,spin:S.yo,flip:0,pa:S.gTh+S.wh,spinV:0,flipV:0,tricks:[],cur:null,botDone:false,vy:b.velocity.y,yaw0:S.yaw,
    held:{leanF:inp.leanF,leanB:inp.leanB,left:inp.left,right:inp.right,ax:Math.abs(inp.leanAx||0)>.2}};S.yo=0;}
function airTick(r,dt){
  const S=r.S,A=S.air,b=r.cb;A.t+=dt;A.vy=b.velocity.y;if(b.position.y>A.maxY)A.maxY=b.position.y;
  if(r.auto&&r!==player&&!A.botDone&&A.t>.03&&!r.onSC){A.botDone=true;const T=2*Math.max(b.velocity.y,0)/G+.15,opts=Object.keys(TRICKS).filter(k=>TRICKS[k].dur<T-.12);
    if(opts.length&&R()<Math.min(.95,.2+.65*(r.rival?r.rival.trick:.6)*[.55,1,1.2][SKILL()]))r.trickQ.push({id:opts[(R()*opts.length)|0],t:clock});else if(T>.55&&R()<.08)r.trickQ.push({id:'superman',t:clock});}
  if(!A.cur&&r.trickQ.length)A.cur={id:r.trickQ.shift().id,t:0};
  if(A.cur){A.cur.t+=dt*(isMe(r)?UPG.trick():1);if(A.cur.t>=TRICKS[A.cur.id].dur){A.tricks.push(A.cur.id);if(r.isPlayer)sfx.trick(A.tricks.length);A.cur=null;}}}
function land(r){
  const S=r.S,A=S.air,b=r.cb,th=S.gTh;
  const k=Math.round(A.spin/Math.PI),spinE=A.spin-Math.PI*k,fakie=Math.abs(k)%2===1,flipE=wrap(A.pa-th);
  const trickBad=A.cur&&A.cur.t<TRICKS[A.cur.id].dur*.85;
  const fl=isMe(r)?UPG.land():0;   // suspension forks widen the landing window
  if(A.t>.2&&(trickBad||Math.abs(spinE)>.8+fl*.04||Math.abs(flipE)>1.05+fl*.05)){S.air=null;bail(r);return;}
  S.air=null;S.gnd=true;S.grounded=true;
  const sketchy=!!A.cur||Math.abs(spinE)>.35+fl*.03||Math.abs(flipE)>.45+fl*.04;
  const fx=Math.sin(S.yaw),fz=Math.cos(S.yaw),vL=b.velocity.x*fz-b.velocity.z*fx;
  let vF=(b.velocity.x*fx+b.velocity.z*fz)*Math.cos(th)+b.velocity.y*Math.sin(th);if(sketchy)vF*=.85+fl*.02;
  b.position.y=S.gY;b.velocity.x=fx*vF*Math.cos(th)+fz*vL*.5;b.velocity.z=fz*vF*Math.cos(th)-fx*vL*.5;b.velocity.y=vF*Math.sin(th);
  S.speed=S.vF=vF;S.yo=A.spin-2*Math.PI*Math.round(A.spin/(2*Math.PI));
  if(A.t<.22)return;
  const vn=Math.max(0,-A.vy);S.bump=Math.min(.12,vn*.015);
  r.RS.squashV+=clamp(vn*.5,.6,5);
  if(r.isPlayer){VIEW.shake=Math.min(.35,vn*.03);sfx.land(clamp(vn/9,.25,1));}
  dust(_v4.copy(r.root.position).setY(r.root.position.y-COMY),Math.round(3+vn*.8),.9,.4);
  if(r.springT>0&&A.t>.4){r.springT=0;shockwave(r,5.5,'SHOCKWAVE!');}
  if(SC&&SC.kind==='ice'&&vn>8.5&&!r.remote&&scInPit(b.position.x,b.position.z)){scFail(r,'THROUGH THE ICE!');return;}
  scoreLanding(r,A,sketchy,fakie);if(r.isPlayer&&!r.auto)statLand(A);
  landBoost(r,A,sketchy);}
// clean landings give a burst (bigger for more tricks); tap × right as you touch down for a PERFECT landing
function giveBoost(r,t,f){r.boostF=r.boostT>0?Math.max(r.boostF||0,f):f;r.boostT=Math.max(r.boostT,t);const nv=near(r);if(nv>.02)sfx.boost(nv*.55);if(r.isPlayer)VIEW.fovKick=Math.max(VIEW.fovKick||0,12);}
function landBoost(r,A,sketchy){if(sketchy||A.t<.35||r.remote)return;
  const n=airParts(A,true).parts.length,t=n>0?Math.min(1.4,.35+.25*n):A.t>.7?.3:0;
  let perfect=false;if(r.isPlayer&&!r.auto)perfect=clock-(r.crossT??-9)<.13&&r.crossT-(r.crossPrev??-9)>.3;else if(r.auto)perfect=R()<(r.rival?r.rival.perfect:.3)*[.4,1,1.35][SKILL()];
  if(perfect){doPerfect(r,t);return;}
  if(t>0)giveBoost(r,t,760+n*40);if(r.isPlayer&&!r.auto)r.perfWin={t:clock,bt:t};}
function doPerfect(r,t){r.perfWin=null;giveBoost(r,t+.6,1080);
  if(r.isPlayer){r.S.cash=(r.S.cash||0)+100;pop('PERFECT!','#7cff4a');tone(784,1568,.18,'square',.08);tone(1175,2350,.2,'triangle',.06,.08);VIEW.flash=Math.max(VIEW.flash||0,.12);if(!r.auto)statPerfect();}
  else if(near(r)>.35)pop(r.name+': PERFECT!','#7cff4a');}
// the tap can also land a hair after touchdown, as long as it isn't part of a pedal mash
function perfectLate(r){const w=r.perfWin;if(!w||clock-w.t>.09)return;r.perfWin=null;if(r.S.air||r.S.bailing)return;if(clock-(r.crossPrev??-9)>.3)doPerfect(r,w.bt);}
function bail(r){
  const S=r.S,b=r.cb;if(S.bailing)return;
  if(ARENA&&!r.remote)fyOnBail(r);
  S.bailing=true;S.bailT=0;S.charging=false;S.air=null;S.gnd=false;r.boostT=0;r.st=null;S.grounded=false;r.trickQ.length=0;r.pendingBail=false;
  r.root.updateMatrixWorld(true);
  const Jw={};for(const k in r.J)Jw[k]=r.riderRoot.localToWorld(r.J[k].clone());
  scene.add(r.riderRoot);r.riderRoot.position.set(0,0,0);r.riderRoot.quaternion.identity();r.riderRoot.updateMatrixWorld(true);
  makeRag(r,Jw);
  b.removeShape(r.shTorso);b.removeShape(r.shHead);
  b.addShape(r.shWheelR,new CANNON.Vec3(0,.3-COMY,-.5),Q_WHEEL);b.addShape(r.shWheelF,new CANNON.Vec3(0,.3-COMY,FA.z),Q_WHEEL);
  b.fixedRotation=false;b.mass=14;b.updateMassProperties();b.angularVelocity.set((R()-.5)*5,(R()-.5)*3,(R()-.5)*7);
  r.RS.bail=true;r.RS.t=0;
  sfx.bail(near(r));
  if(r.isPlayer){if(!r.auto)statCrash();pop(['BAIL!','OOF!','YARD SALE!','BONK!'][(R()*4)|0],'#ff5a3d');VIEW.shake=.45;hideCombo(true);}
  else if(near(r)>.05)pop(r.name+' BAILED!','#7cff4a');}
const RAGM=new CANNON.Material('rag'),GRNDM=new CANNON.Material('ground');
world.addContactMaterial(new CANNON.ContactMaterial(RAGM,GRNDM,{friction:.9,restitution:0,contactEquationStiffness:4e6,contactEquationRelaxation:4,frictionEquationStiffness:4e6,frictionEquationRelaxation:4}));
let ragGroundTagged=false;
function ragInertia(bd,k){bd.inertia.scale(k,bd.inertia);bd.invInertia.set(1/bd.inertia.x,1/bd.inertia.y,1/bd.inertia.z);bd.updateInertiaWorld(true);}
function makeRag(r,Jw){
  if(!ragGroundTagged){ragGroundTagged=true;for(const bd of world.bodies)if(bd.type===CANNON.Body.STATIC&&!bd.material)bd.material=GRNDM;}
  const b=r.cb,v=new V3(b.velocity.x,b.velocity.y,b.velocity.z),w=new V3(b.angularVelocity.x,b.angularVelocity.y,b.angularVelocity.z),com=new V3(b.position.x,b.position.y,b.position.z);
  const rag=r.rag={bodies:[],cons:[]};
  const init=(bd,p)=>{const pv=w.clone().cross(p.clone().sub(com)).add(v);bd.velocity.set(pv.x,pv.y,pv.z);bd.angularVelocity.set(w.x,w.y,w.z);world.addBody(bd);rag.bodies.push(bd);return bd;};
  const seg=(a,c,hx,hz,mass)=>{const d=c.clone().sub(a),L=Math.max(d.length(),.05);
    const bd=new CANNON.Body({mass,material:RAGM,collisionFilterGroup:G_RAG,collisionFilterMask:G_GROUND|G_PROP|G_WALL,angularDamping:.45,linearDamping:.06,allowSleep:true,sleepSpeedLimit:.35,sleepTimeLimit:.25});
    bd.addShape(new CANNON.Box(new CANNON.Vec3(hx,L/2,hz)));bd.half=L/2;ragInertia(bd,mass>10?2:4);
    const mid=a.clone().add(c).multiplyScalar(.5);bd.position.set(mid.x,mid.y,mid.z);
    const q=new THREE.Quaternion().setFromUnitVectors(UP,d.normalize());bd.quaternion.set(q.x,q.y,q.z,q.w);return init(bd,mid);};
  rag.torso=seg(Jw.hip,Jw.chest,.17,.11,16);
  const hd=new CANNON.Body({mass:4.5,material:RAGM,collisionFilterGroup:G_RAG,collisionFilterMask:G_GROUND|G_PROP|G_WALL,angularDamping:.5,linearDamping:.06,allowSleep:true,sleepSpeedLimit:.35,sleepTimeLimit:.25});hd.addShape(new CANNON.Sphere(.21));ragInertia(hd,2);
  hd.position.set(Jw.head.x,Jw.head.y,Jw.head.z);hd.quaternion.copy(rag.torso.quaternion);rag.head=init(hd,Jw.head);
  rag.ua={},rag.fa={},rag.th={},rag.sn={};
  for(const s of['L','R']){rag.ua[s]=seg(Jw['sh'+s],Jw['e'+s],.055,.055,3.2);rag.fa[s]=seg(Jw['e'+s],Jw['h'+s],.05,.05,2.6);
    rag.th[s]=seg(Jw['hip'+s],Jw['k'+s],.075,.075,6.5);rag.sn[s]=seg(Jw['k'+s],Jw['ft'+s],.065,.065,4.5);}
  const joint=(A,B,p,angle,twist)=>{const pw=new CANNON.Vec3(p.x,p.y,p.z),ax=B.quaternion.vmult(new CANNON.Vec3(0,1,0));
    const c=new CANNON.ConeTwistConstraint(A,B,{pivotA:A.pointToLocalFrame(pw),pivotB:B.pointToLocalFrame(pw),axisA:A.quaternion.inverse().vmult(ax),axisB:B.quaternion.inverse().vmult(ax),angle,twistAngle:twist,collideConnected:false});
    c.twistEquation.enabled=false;for(const eq of c.equations)eq.setSpookParams(6e6,4,STEP);world.addConstraint(c);rag.cons.push(c);};
  joint(rag.torso,hd,Jw.chest.clone().lerp(Jw.head,.35),.5,.4);
  for(const s of['L','R']){joint(rag.torso,rag.ua[s],Jw['sh'+s],1.3,.5);joint(rag.ua[s],rag.fa[s],Jw['e'+s],1.0,.2);joint(rag.torso,rag.th[s],Jw['hip'+s],.95,.3);joint(rag.th[s],rag.sn[s],Jw['k'+s],1.0,.15);}}
function removeRag(r){if(!r.rag)return;for(const c of r.rag.cons)world.removeConstraint(c);for(const bd of r.rag.bodies)world.removeBody(bd);r.rag=null;}
function flailRag(r){const rg=r.rag;if(!rg)return;
  const wMax=rg.settle?8:r.S.bailT<.9?16:12;for(const bd of rg.bodies){const w=bd.angularVelocity,l=w.length();if(l>wMax)w.scale(wMax/l,w);}
  if(!rg.settle&&r.S.bailT>.9&&rg.torso.velocity.length()<3){rg.settle=true;for(const bd of rg.bodies){bd.angularDamping=.8;bd.linearDamping=.25;}}}
function placeAt(r,k,lat){placeXZ(r,TX[k]+RX[k]*lat,TZ[k]+RZ[k]*lat,Math.atan2(DX[k],DZ[k]));r.idx=k;}
// put a rider (back) on their bike, standing still at x,z facing yaw
function placeXZ(r,x,z,yaw){
  const S=r.S,b=r.cb;removeRag(r);
  if(b.shapes.indexOf(r.shTorso)<0){b.removeShape(r.shWheelR);b.removeShape(r.shWheelF);b.addShape(r.shTorso,TORSO_OFF);b.addShape(r.shHead,HEAD_OFF);}
  b.quaternion.set(0,0,0,1);b.fixedRotation=true;b.mass=MASS;b.updateMassProperties();
  b.position.set(x,heightAt(x,z)+COMY-.03,z);b.quaternion.setFromEuler(0,yaw,0);
  b.velocity.setZero();b.angularVelocity.setZero();b.force.setZero();b.torque.setZero();b.wakeUp();
  S.pos.set(x,b.position.y,z);S.speed=0;S.vF=0;S.vel.set(0,0,0);S.grounded=true;S.gnd=true;S.air=null;S.bailing=false;S.steer=0;S.charging=false;S.contacts=2;S.delta=0;
  S.yaw=yaw;S.yo=0;S.wh=0;S.lean=0;S.bump=0;S.gTh=0;S.gY=b.position.y;S.sR=S.sF=0;r.spinV=0;r.yawRate=0;r.revT=0;r.pStuck=0;
  for(const w of r.wheels){w.comp=.03;w.contact=true;w.slip=0;w.vLong=0;}
  r.body.add(r.riderRoot);r.riderRoot.position.set(0,0,0);r.riderRoot.quaternion.identity();r.RS.bail=false;r.RS.hO.set(0,0,0);r.RS.hV.set(0,0,0);
  syncRoot(r);r.VS.prevV.set(0,0,0);
  b.collisionFilterMask=G_GROUND|G_BIKE|G_PROP|G_WALL;r.sunk=false;r.onSC=false;r.iceT=0;r.perfWin=null;
  r.idx=nearIdx(x,z,0,0,Ns-1).i;r.trickQ.length=0;r.stuckT=0;r.pendingBail=false;}
function respawnOnTrack(r){if(ARENA){fyRespawn(r);return;}
  // failed the risky bit (or wandered off the path): back to the shortcut entrance. Crashed after clearing it: carry on from there
  if(SC&&(r.sunk||r.wideT>0||(r.onSC&&r.scS<SC.sc+SC.ra+1))){const k0=(SC.k0-5+Ns)%Ns;r.prog+=((k0-r.idx)%Ns+Ns+Ns/2)%Ns-Ns/2;r.idx=k0;r.onSC=false;r.wideT=0;}
  let k=r.idx;
  for(let i=0;i<40&&nearJump(k);i++)k=(k-1+Ns)%Ns;
  const d=((k-r.idx)%Ns+Ns+Ns/2)%Ns-Ns/2;r.prog+=d;
  placeAt(r,k,r.isPlayer?0:clamp(r.lane,-2,2));r.VS.respawnT=.9;
  if(r.isPlayer)VIEW_CAM_SNAP=true;}
function syncRoot(r){const p=r.cb.position,q=r.cb.quaternion;r.root.position.set(p.x,p.y,p.z);r.root.quaternion.set(q.x,q.y,q.z,q.w);}
function postStep(r,dt){if(r.remote){if(r.S.bailing){r.S.bailT+=dt;flailRag(r);}return;}
  const S=r.S,b=r.cb;S.pos.set(b.position.x,b.position.y,b.position.z);
  if(S.bailing){S.bailT+=dt;flailRag(r);if(r.sunk)sinkRag(r);if(S.bailT>2.6-(isMe(r)?UPG.recover():0))respawnOnTrack(r);return;}
  if(r.pendingBail){bail(r);return;}
  probe(r);
  if(S.gnd){
    if(b.velocity.y>S.vF*Math.sin(S.gTh)+2.5)startAir(r);           // sprung / knocked upward
    else{const d=S.gY-b.position.y;
      if(d>-.45&&d<.5){b.position.y=S.gY;b.velocity.y=S.vF*Math.sin(S.gTh);}   // stick to the dirt
      else if(d<=-.45)startAir(r);
      else if(ARENA){b.position.x-=b.velocity.x*STEP*3;b.position.z-=b.velocity.z*STEP*3;b.velocity.x*=-.35;b.velocity.z*=-.35;S.vF=S.speed=-S.vF*.35;}}}   // rode into the side of a ramp: bounce off it                                    // rolled off an edge
  else if(S.air){const A=S.air;if(A.t>.05&&scWall(r))return;
    if((A.t>.08&&b.position.y<=S.gY+.12&&b.velocity.y<=1.5)||(A.t>.3&&Math.abs(b.velocity.y)<.4&&b.position.y<S.gY+.7)){b.position.y=Math.max(b.position.y,S.gY);land(r);if(S.bailing)return;}}
  S.grounded=S.gnd;
  scHazard(r,dt);if(S.bailing)return;
  if(S.air)airTick(r,dt);
  bodyAxes(r);stuntTrack(r,dt);
  // wedged somewhere with W held? put the rider back on the racing line
  if(r.isPlayer&&!r.auto&&RACE.state==='race'&&S.gnd&&r.input.up&&Math.abs(S.speed)<.8){r.pStuck+=dt;if(r.pStuck>1.8){respawnOnTrack(r);pop('RESET!','#2ee6ff');return;}}else r.pStuck=0;
  if(b.position.y<-5){respawnOnTrack(r);return;}
  if(Math.abs(b.position.x)>WORLD||Math.abs(b.position.z)>WORLD){b.velocity.x*=-.3;b.velocity.z*=-.3;b.position.x=clamp(b.position.x,-WORLD,WORLD);b.position.z=clamp(b.position.z,-WORLD,WORLD);}
  if(!S.air)while(r.trickQ.length&&clock-r.trickQ[0].t>.25)r.trickQ.shift();
  updateProgress(r,dt);}
function updateProgress(r,dt){
  if(r.S.bailing)return;if(r.wideT>0)r.wideT-=dt;
  const wide=r.wideT>0;let n=nearIdx(r.S.pos.x,r.S.pos.z,r.idx,wide?45:12,wide?70:30);
  let lat=(r.S.pos.x-TX[n.i])*RX[n.i]+(r.S.pos.z-TZ[n.i])*RZ[n.i];
  const was=r.onSC;if(scTrack(r,lat)){n={i:scIdx(r)};lat=99;}else if(was&&r.scS<SC.L-3)r.wideT=3;
  const d=((n.i-r.idx)%Ns+Ns+Ns/2)%Ns-Ns/2;r.prog+=d;r.idx=n.i;r.lat=lat;
  r.offTrack=!r.onSC&&Math.abs(lat)>TW/2+.3&&!nearJump(n.i);
  if(RACE.state!=='race')return;
  while(!ARENA&&!r.finished&&r.prog>=(r.lapsDone+1)*Ns){
    r.lapsDone++;const lt=RACE.t-r.lapStart;r.lapStart=RACE.t;if(lt<r.bestLap)r.bestLap=lt;
    if(r.lapsDone>=LAPS){r.finished=true;r.finishTime=RACE.t;r.place=++RACE.finishOrder;onFinish(r);}
    else if(r.isPlayer){sfx.lap();pop(r.lapsDone===LAPS-1?'FINAL LAP!':'LAP '+(r.lapsDone+1),'#2ee6ff');}}
  if(r.auto&&!r.S.air&&!r.hzWait&&Math.abs(r.S.speed)<1){r.stuckT+=dt;if(r.stuckT>2.5)respawnOnTrack(r);}else r.stuckT=0;}
function onFinish(r){if(NET.inRace){if(r.isPlayer)netOnFinish(r);return;}
  if(r.isPlayer){r.auto=true;RACE.state='done';statFinish(r,false);
    const win=r.place===1;win?sfx.win():sfx.lose();
    if(r.finishTime<RACE.bestTime){RACE.bestTime=r.finishTime;if(SET.autosave)UI.saveT=3.2;}
    UI.results={offline:true,win,title:ORD(r.place)+' PLACE'+(win?'!':''),lines:[]};UI.results.earned=payout(r.place,racers.length,false);
    setTimeout(()=>{if(RACE.state==='done'){UI.resShow=true;UI.menu=0;}},1400);
    pop(win?'WINNER!':'FINISH!',win?'#ffe14a':'#2ee6ff');}
  else if(!player.finished&&r.place===1)pop(r.name+' WINS IT!','#ff3d8b');}
function sinkRag(r){for(const bd of[...(r.rag?r.rag.bodies:[]),r.cb])if(bd.position.y<-1.4){bd.position.y=-1.4;bd.velocity.set(0,0,0);}}

// ================= AI
// CPUs gamble on the shortcut sometimes (never on easy); once committed they follow the path flat out
function aiShortcut(r,dt){if(!SC||r.finished||r===player||NET.inRace)return false;const S=r.S,inp=r.input,dk=((SC.k0-r.idx)%Ns+Ns)%Ns;
  if(dk>8&&dk<34&&r.scLap!==r.lapsDone){r.scLap=r.lapsDone;r.scGo=R()<[0,.4,.75][SKILL()]*(r.rival?r.rival.sc:1);}
  if(!r.onSC&&dk>34&&dk<Ns-26)r.scGo=false;
  if(!r.scGo||!(r.onSC||dk<=8||dk>=Ns-26))return false;
  const L=r.onSC?{s:r.scS}:scLocate(S.pos.x,S.pos.z);let la=4+Math.abs(S.speed)*.35,tp=scAt(Math.min(SC.L,Math.max(0,L.s)+la));
  // line up dead straight on the causeway
  if(SC.cw&&Math.abs(L.s-SC.sc)<15){const C=SC.cw,o=(S.pos.x-C.ax)*C.ux+(S.pos.z-C.az)*C.uz+3+Math.abs(S.speed)*.2;tp=new V3(C.ax+C.ux*o,0,C.az+C.uz*o);}
  const des=Math.atan2(tp.x-S.pos.x,tp.z-S.pos.z);inp.steer=clamp(wrap(des-heading(r))*1.8-(r.yawRate||0)*.3,-1,1);inp.up=true;inp.down=false;
  if(L.s>SC.L-14&&S.speed>13.5){inp.up=false;inp.down=S.speed>15.5;}   // ease off before merging back in
  if(SC.kind==='chasm'&&r.onSC&&!r.noHop){const g=SC.sc-2.2-r.scS;if(g<5.5&&g>.9)inp.jump=true;}
  return true;}
function aiThink(r,dt){if(ARENA)return aiArena(r,dt);
  const S=r.S,inp=r.input;inp.leanF=inp.leanB=false;inp.leanAx=0;inp.left=inp.right=inp.down=inp.jump=false;inp.up=false;inp.steer=0;
  if(S.bailing)return;
  r.laneT-=dt;if(r.laneT<0){r.laneT=2+R()*3;r.laneTarget=(R()-.5)*3.2;}
  // give the player room when overlapping
  // give other riders room when overlapping
  for(const o of racers){if(o===r||o.S.bailing)continue;const dd=Math.hypot(o.S.pos.x-S.pos.x,o.S.pos.z-S.pos.z);if(dd<5&&o.prog>r.prog-1&&o.prog<r.prog+6){r.laneTarget=clamp((o.lat||0)>0?-2.4:2.4,-2.5,2.5);break;}}
  // line up for boost pads (normal + hard)
  if(SKILL()>0)for(const P of PADS){const dk=((P.k0-r.idx)%Ns+Ns)%Ns;if(dk<26)r.laneTarget=(P.l0+P.l1)/2;}
  for(const z of ZONES)if(z.t==='mud'&&z.l1-z.l0<6&&r.idx>z.k0-28&&r.idx<z.k1)r.laneTarget=z.l0>0?-2.3:2.3;
  r.lane+=(r.laneTarget-r.lane)*Math.min(1,dt*.9);
  const la=Math.round(6+Math.abs(S.speed)*.45),k=(r.idx+la)%Ns,lane=nearJump(k)?r.lane*.3:r.lane;
  const des=Math.atan2(TX[k]+RX[k]*lane-S.pos.x,TZ[k]+RZ[k]*lane-S.pos.z);
  inp.steer=clamp(wrap(des-heading(r))*1.6-(r.yawRate||0)*.3,-1,1);
  const sk=SKILL();
  if(r!==player&&!r.finished)r.maxPedal=[12.5,13.6,14.4][sk]+(r.rival?r.rival.top:0)+(r.cpuSlot||0)*.12+(sk===2?UPG.top()*.6:0)+clamp((player.prog-r.prog)*.05,-[1.4,2.2,2.6][sk],[1.2,2.4,3.2][sk]);
  else r.maxPedal=r.finished?9.5:12;
  if(r.testMax)r.maxPedal=r.testMax;
  inp.up=S.speed<r.maxPedal;inp.down=S.speed>r.maxPedal+2.5;
  {let cm=0;for(let o=3;o<30;o+=2){const c=Math.abs(CV[(r.idx+o)%Ns]);if(c>cm)cm=c;}const vt=(-1+Math.sqrt(1+.352/Math.max(cm,.002)))/.09*[.92,1,1.05][sk]*(r.rival?r.rival.corner:1);if(S.speed>vt){inp.up=false;if(S.speed>vt+1.5){inp.down=true;r.boostT=Math.min(r.boostT,.05);}}}
  if(aiShortcut(r,dt))return aiItems(r,dt);
  r.hzWait=false;for(const h of HAZ){const d=((h.k-r.idx)%Ns+Ns)%Ns;if(d>3&&d<30&&hzDanger(h,d/Math.max(S.speed,6.5))){inp.up=false;inp.down=S.speed>1.5&&d<22;r.hzWait=true;}}
  aiItems(r,dt);}
