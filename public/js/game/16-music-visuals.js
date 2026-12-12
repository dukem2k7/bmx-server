'use strict';
// ================= cheesy 2005 MIDI-style music
const MUS={next:0,step:0,gain:null};
const midi=n=>440*Math.pow(2,(n-69)/12);
const PROG0=[[48,60,64,67],[45,57,60,64],[41,57,60,65],[43,55,59,62]];
const LEAD0=[72,0,74,76,0,76,74,72, 69,0,72,0,74,0,76,0, 77,0,76,74,72,0,74,0, 71,0,72,74,0,71,67,0];
const MZ={meadow:{bpm:138,prog:PROG0,lead:LEAD0,lt:'square'},
  aztec:{bpm:124,prog:[[45,57,60,64],[43,55,59,62],[41,53,57,60],[43,55,59,62]],lead:[69,0,72,74,0,76,0,74, 72,0,69,0,67,0,69,0, 72,0,74,76,0,79,76,0, 74,0,72,0,69,0,0,0],lt:'triangle',tom:true},
  christmas:{bpm:132,prog:[[53,65,69,72],[50,62,65,69],[46,58,62,65],[48,60,64,67]],lead:[77,0,76,74,72,0,74,0, 76,0,77,79,0,77,0,0, 81,0,79,77,76,0,74,0, 72,0,74,76,0,77,0,0],lt:'sine',bell:true}}[THEMEKEY];
function mnote(f,t,d,type,vol){const c=AU.ctx,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g).connect(MUS.gain);o.start(t);o.stop(t+d+.02);}
function mnoise(t,d,vol,type,f){const c=AU.ctx,s=c.createBufferSource();s.buffer=AU.noise;const fl=c.createBiquadFilter();fl.type=type;fl.frequency.value=f;const g=c.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(fl).connect(g).connect(MUS.gain);s.start(t,Math.random());s.stop(t+d+.02);}
function musicTick(){const c=AU.ctx;if(!c)return;if(!MUS.gain){MUS.gain=c.createGain();MUS.gain.gain.value=.55;MUS.gain.connect(AU.master);MUS.next=c.currentTime+.1;}
  MUS.gain.gain.setTargetAtTime(AU.on&&!paused?.55*SET.music/10:0,c.currentTime,.05);
  const SPB=60/MZ.bpm/4;if(MUS.next<c.currentTime-.5)MUS.next=c.currentTime+.05;
  while(MUS.next<c.currentTime+.25){const t=MUS.next,s=MUS.step%16,bar=Math.floor(MUS.step/16)%4,ch=MZ.prog[bar];
    if(s%2===0)mnote(midi(ch[0]-12+(s%8===6?12:0)),t,SPB*1.7,'square',.045);
    mnote(midi(ch[1+(s%3)]+12),t,SPB*.8,'triangle',.022);
    const ln=MZ.lead[(MUS.step%32)];if(ln&&Math.floor(MUS.step/32)%2===1){mnote(midi(ln),t,SPB*(MZ.lt==='sine'?3:1.6),MZ.lt,MZ.lt==='square'?.025:.05);if(MZ.bell)mnote(midi(ln+12),t,SPB*2,'sine',.018);}
    if(MZ.bell&&s%2===0)mnoise(t,.07,s%4===0?.06:.035,'highpass',7500);
    if(MZ.tom&&(s===6||s===14))mnote(s===6?120:95,t,.22,'sine',.18);if(MZ.tom&&s===11)mnote(170,t,.12,'sine',.12);
    if(s%8===0)mnote(150,t,.13,'sine',.22);if(s%8===4)mnoise(t,.12,.12,'bandpass',1800);if(s%2===1)mnoise(t,.03,.05,'highpass',7000);
    MUS.next+=SPB;MUS.step++;}}

// ================= rider IK + pose
const _a=new V3(),_b=new V3(),_v1=new V3(),_v2=new V3(),_v3=new V3(),_e=new THREE.Euler(),qT=new THREE.Quaternion(),pole=new V3();
function ik(root,target,l1,l2,pl,mid,end){
  const d=_a.subVectors(target,root);let dist=d.length();dist=clamp(dist,Math.abs(l1-l2)+.01,l1+l2-.002);d.normalize();
  const ca=clamp((l1*l1+dist*dist-l2*l2)/(2*l1*dist),-1,1),sa=Math.sqrt(1-ca*ca);
  const p=_b.copy(pl).addScaledVector(d,-pl.dot(d));if(p.lengthSq()<1e-6)p.set(0,0,1);p.normalize();
  end.copy(root).addScaledVector(d,dist);mid.copy(root).addScaledVector(d,ca*l1).addScaledVector(p,sa*l1);}
function localOf(r,obj,out){obj.getWorldPosition(out);return r.riderRoot.worldToLocal(out);}
function poseRider(r,dt,tw){
  const S=r.S,RS=r.RS,VS=r.VS,J=r.J,P=r.P;
  RS.t+=dt;
  RS.squashV+=(-130*RS.squash-11*RS.squashV)*dt;RS.squash+=RS.squashV*dt;
  RS.hopExt*=Math.exp(-dt*5);
  _v1.copy(VS.acc).multiplyScalar(-.0045).clampLength(0,.13);
  _v2.copy(_v1).sub(RS.hO).multiplyScalar(170).addScaledVector(RS.hV,-8);RS.hV.addScaledVector(_v2,dt);RS.hO.addScaledVector(RS.hV,dt);RS.hO.clampLength(0,.16);
  let lean,headPitch=.12,headYaw=0,headRoll=0,shoeP=.08,mouth=1;
  if(RS.bail){
    const rg=r.rag;lean=.45;mouth=4;
    const pw=(bd,y,out)=>{const v=bd.pointToWorldFrame(new CANNON.Vec3(0,y,0));return out.set(v.x,v.y,v.z);};
    pw(rg.torso,-rg.torso.half,J.hip);pw(rg.torso,rg.torso.half,J.chest);
    for(const s of['L','R']){pw(rg.ua[s],-rg.ua[s].half,J['sh'+s]);pw(rg.ua[s],rg.ua[s].half,J['e'+s]);pw(rg.fa[s],rg.fa[s].half,J['h'+s]);
      pw(rg.th[s],-rg.th[s].half,J['hip'+s]);pw(rg.th[s],rg.th[s].half,J['k'+s]);pw(rg.sn[s],rg.sn[s].half,J['ft'+s]);}
  }else{
    const air=!S.grounded,A=S.air,flipping=air&&A&&Math.abs(wrap(A.flip))>.25;
    const ct=S.charging?1:air?(.42+(flipping?.35:0)):(RS.brk>.5?.3:.06);
    RS.crouch+=(ct-RS.crouch)*Math.min(1,dt*(S.charging?5:9));
    RS.brk+=(((S.grounded&&S.braking&&Math.abs(S.speed)>1)?1:0)-RS.brk)*Math.min(1,dt*8);
    const c=S.crank,pa=RS.pa,sway=-Math.sin(c)*.055*pa,bob=-Math.abs(Math.cos(c))*.035*pa;
    J.hip.set(sway,.97-RS.crouch*.3-RS.squash*.35-VS.comp*1.3+bob+RS.hopExt*.1,-.06-RS.crouch*.05-RS.brk*.15+pa*.05);
    lean=.45+RS.crouch*.4+pa*.18-RS.brk*.3;
    J.hip.y+=.12*tw.superman;J.hip.z-=.3*tw.superman;lean+=.85*tw.superman;
    J.hip.y-=.1*tw.nohander;J.hip.z-=.06*tw.nohander;lean-=.25*tw.nohander;
    J.hip.y+=.06*tw.tailwhip;
    {const st=r.stand,lv=r.leanVis;J.hip.lerp(_v1.set(sway*.4,.87-VS.comp*.6-RS.squash*.2+bob*.3,-.28),1-st);lean=lean*st+.3*(1-st);
     J.hip.z-=.2*lv;J.hip.y-=.06*Math.abs(lv);lean-=.4*lv;}
    J.chest.set(J.hip.x+sway*1.5+(S.grounded?S.steer*.08:0),J.hip.y+Math.cos(lean)*.46,J.hip.z+Math.sin(lean)*.46);
    J.shL.set(.19,-.05,-.03).add(J.chest);J.shR.set(-.19,-.05,-.03).add(J.chest);
    J.hipL.set(.1,0,0).add(J.hip);J.hipR.set(-.1,0,0).add(J.hip);
    localOf(r,r.gripMk.L,J.gL);localOf(r,r.gripMk.R,J.gR);localOf(r,r.footMk.L,J.fL);localOf(r,r.footMk.R,J.fR);
    if(tw.nohander>0){J.gL.lerp(_v1.set(.42,.36,.04).add(J.shL),tw.nohander);J.gR.lerp(_v1.set(-.42,.36,.04).add(J.shR),tw.nohander);}
    if(tw.barspin>0){J.gL.lerp(_v1.set(.14,-.1,.38).add(J.shL),tw.barspin);J.gR.lerp(_v1.set(-.14,-.1,.38).add(J.shR),tw.barspin);}
    if(tw.superman>0){J.fL.lerp(_v1.set(.03,.14,-.82).add(J.hipL),tw.superman);J.fR.lerp(_v1.set(-.03,.1,-.82).add(J.hipR),tw.superman);}
    if(tw.tailwhip>0){J.fL.lerp(_v1.set(.22,-.3,.24).add(J.hipL),tw.tailwhip);J.fR.lerp(_v1.set(-.22,-.3,.24).add(J.hipR),tw.tailwhip);}
    if(r.foot>.01){bodyAxes(r);const ll=Math.hypot(tL.x,tL.z)||1,rp=r.root.position,fx=rp.x+tL.x/ll*.42,fz=rp.z+tL.z/ll*.42;_v2.set(fx,heightAt(fx,fz)+.06,fz);r.riderRoot.worldToLocal(_v2);J.fL.lerp(_v2,r.foot);}
    shoeP=.08-1.4*tw.superman;
    RS.lookT-=dt;if(RS.lookT<0){RS.lookT=1.5+R()*2.5;RS.look=VS.idle>.5?(R()-.5)*1.6:0;}
    headYaw=S.grounded?S.steer*.45+RS.look*VS.idle:0;
    headPitch=.12-(lean-.45)*.55+(air&&S.vel.y<0?.3:0)+tw.superman*.3;headRoll=-sway*2;
    mouth=air?2.2:1;if(S.charging)mouth=.5;}
  const tdir=_v3.subVectors(J.chest,J.hip).normalize();
  J.neck.copy(J.chest).addScaledVector(tdir,.02);
  if(RS.bail){const hp=r.rag.head.position;J.head.set(hp.x,hp.y,hp.z);}
  else{J.head.copy(J.chest).addScaledVector(tdir,.27).add(_v1.set(0,.07+(HEADS-1.3)*.2,.07)).add(RS.hO);
  ik(J.hipL,J.fL,.44,.44,pole.set(.25,.1,1),J.kL,J.ftL);ik(J.hipR,J.fR,.44,.44,pole.set(-.25,.1,1),J.kR,J.ftR);
  ik(J.shL,J.gL,.3,.29,pole.set(1,-.5,-.6),J.eL,J.hL);ik(J.shR,J.gR,.3,.29,pole.set(-1,-.5,-.6),J.eR,J.hR);}
  P.pelvis.position.copy(J.hip);P.pelvis.quaternion.setFromUnitVectors(UP,tdir);
  limb(P.torso,J.hip,J.chest);limb(P.neck,J.neck,J.head);
  P.head.position.copy(J.head);if(RS.bail){const hq=r.rag.head.quaternion;P.head.quaternion.set(hq.x,hq.y,hq.z,hq.w);}else P.head.rotation.set(headPitch,headYaw,headRoll);
  const sq=clamp(RS.squash,-.3,.5);P.head.scale.set((1+sq*.35)*HEADS,(1-sq*.4)*HEADS,(1+sq*.35)*HEADS);
  for(const s of['L','R']){limb(P['th'+s],J['hip'+s],J['k'+s]);limb(P['sh'+s],J['k'+s],J['ft'+s]);P['kn'+s].position.copy(J['k'+s]);
    P['so'+s].position.copy(J['ft'+s]);P['so'+s].rotation.set(shoeP,0,0);
    limb(P['ua'+s],J['sh'+s],J['e'+s]);limb(P['fa'+s],J['e'+s],J['h'+s]);P['el'+s].position.copy(J['e'+s]);P['ha'+s].position.copy(J['h'+s]);}
  RS.blinkT-=dt;if(RS.blinkT<0)RS.blinkT=2+R()*3;const bl=RS.blinkT<.1?.12:1;
  for(let i=0;i<2;i++){P.eyes[i].scale.y=bl;P.pupils[i].position.set(clamp(-RS.hV.x*.03+(i?.004:-.004),-.022,.022),clamp(-RS.hV.y*.03,-.022,.022),.045);}
  P.mouth.scale.set(mouth>1.5?.7:1,mouth,1);}

// ================= per-frame visuals
function updateVisuals(r,dt){
  const S=r.S,VS=r.VS,RS=r.RS;
  syncRoot(r);
  if(!S.bailing){
    const q=r.root.quaternion;
    if(S.grounded&&S.pedaling)S.crank+=Math.max(Math.abs(S.speed)*1.3,4)*dt;
    else{const tg=Math.round((S.crank-Math.PI/2)/Math.PI)*Math.PI+Math.PI/2;S.crank+=(tg-S.crank)*Math.min(1,dt*5);}
    RS.pa+=((S.grounded&&S.pedaling?1:0)-RS.pa)*Math.min(1,dt*6);
    {const lin=clamp((r.input.leanB?1:0)-(r.input.leanF?1:0)+(r.input.leanAx||0),-1,1);r.leanVis+=(lin-r.leanVis)*Math.min(1,dt*8);
     const stT=(S.charging||!S.grounded||r.sprint>.35||Math.abs(r.leanVis)>.25||RS.brk>.5||r.auto)?1:0;r.stand+=(stT-r.stand)*Math.min(1,dt*5);
     const fT=S.grounded&&Math.abs(S.speed)<.6&&!S.pedaling&&!S.charging;r.footT=fT?r.footT+dt:0;r.foot+=((r.footT>.35?1:0)-r.foot)*Math.min(1,dt*5);}
    for(let i=0;i<2;i++){const w=r.wheels[i];w.spd=w.contact?(w.vLong||0)/WR:w.spd*Math.exp(-dt*.6);w.ang+=w.spd*dt;}
    r.rw.rotation.x=r.wheels[0].ang;r.fw.rotation.x=r.wheels[1].ang;
    VS.idle+=(((S.grounded&&Math.abs(S.speed)<.4&&!S.pedaling)?1:0)-VS.idle)*Math.min(1,dt*2);
    // suspension: frame rides on the tyres, rider's legs soak up the rest
    const comp=(r.wheels[0].comp+r.wheels[1].comp)/2;VS.comp+=(comp-VS.comp)*Math.min(1,dt*30);
    r.body.position.y=-COMY+VS.comp*.9;
    const tw={superman:0,tailwhip:0,barspin:0,nohander:0};let whip=0,bspin=0;
    if(S.air&&S.air.cur){const c=S.air.cur,u=c.t/TRICKS[c.id].dur;tw[c.id]=smooth(0,.22,u)*(1-smooth(.78,1,u));
      if(c.id==='tailwhip')whip=2*Math.PI*smooth(.12,.88,u);if(c.id==='barspin')bspin=2*Math.PI*smooth(.12,.85,u);}
    r.front.s.rotation.y=(S.grounded?S.delta*1.6+Math.sin(clock*1.7)*.3*VS.idle*(1-r.foot):0)+bspin;
    r.rear.s.rotation.y=whip;
    r.crank.rotation.x=S.crank;for(const pg of r.pedalG)pg.rotation.x=-S.crank;
    // dust + sounds
    const rw=r.wheels[0],bp=_v3.copy(r.root.position);bp.y-=COMY;
    if(rw.contact&&rw.slip>1.2&&R()<dt*30){dust(bp,1,.25,.3,r.offTrack?OFFC:null);if(r.isPlayer&&R()<.5)sfx.skid();}
    if(S.grounded&&Math.abs(S.speed)>7&&R()<dt*(r.offTrack?14:5))dust(bp,1,.15,.25,r.offTrack?OFFC:null);
    if(r.isPlayer&&S.grounded&&!S.pedaling&&Math.abs(S.speed)>.8){VS.tick+=dt*Math.abs(S.speed)*2.2;if(VS.tick>1){VS.tick=0;sfx.tick();}}
    // head spring input: real acceleration of the body, in bike space
    VS.acc.subVectors(S.vel,VS.prevV).divideScalar(Math.max(dt,1e-3)).clampLength(0,80);VS.prevV.copy(S.vel);
    VS.acc.applyQuaternion(_q.copy(q).invert());
    r.root.updateMatrixWorld(true);
    poseRider(r,dt,tw);
    if(VS.respawnT>0){VS.respawnT-=dt;r.root.visible=VS.respawnT<=0||((VS.respawnT*14)|0)%2===0;}else r.root.visible=true;
  }else{r.body.position.y=-COMY;r.root.visible=true;VS.acc.set(0,0,0);poseRider(r,dt,{superman:0,tailwhip:0,barspin:0,nohander:0});}
  placeShadow(r.shadow,r.root.position,1);
  const rp=S.bailing&&r.rag?r.rag.torso.position:null;
  r.shadow2.visible=!!rp;if(rp)placeShadow(r.shadow2,_v3.set(rp.x,rp.y,rp.z),.8);
  if(r.tag){const p=rp?_v3.set(rp.x,rp.y,rp.z):r.root.position;r.tag.position.set(p.x,p.y+1.25,p.z);r.tag.visible=RACE.state!=='title';}}
function placeShadow(m,p,sz){const h=heightAt(p.x,p.z),g=grad(p.x,p.z);m.position.set(p.x,h+.08,p.z);
  m.quaternion.setFromUnitVectors(UP,_v4.set(-g.x,1,-g.z).normalize());const k=clamp(1-(p.y-h-COMY)*.12,.35,1);m.scale.setScalar(k*sz);m.material.opacity=.5*k;}
function updateProps(){
  for(let i=0;i<BALES.length;i++){const bd=BALES[i];if(bd.sleepState===CANNON.Body.SLEEPING&&!bd.dirty)continue;bd.dirty=false;
    _o3.position.set(bd.position.x,bd.position.y,bd.position.z);_o3.quaternion.set(bd.quaternion.x,bd.quaternion.y,bd.quaternion.z,bd.quaternion.w);_o3.updateMatrix();baleMesh.setMatrixAt(i,_o3.matrix);baleMesh.instanceMatrix.needsUpdate=true;}
  for(const c of CONES){const bd=c.body;c.mesh.position.set(bd.position.x,bd.position.y,bd.position.z);c.mesh.quaternion.set(bd.quaternion.x,bd.quaternion.y,bd.quaternion.z,bd.quaternion.w);}}

// ================= camera
const VIEW={shake:0,flash:0};const VS_CAM={yaw:0,pos:new V3(0,10,60)};let VIEW_CAM_SNAP=false;
function snapCam(){const p=player.root.position,h=heading(player);VS_CAM.yaw=h;VS_CAM.pos.set(p.x-Math.sin(h)*5.4,p.y+1.9,p.z-Math.cos(h)*5.4);}
function updateCamera(dt){
  if(RACE.state==='title'){const a=clock*.07;camera.position.set(Math.sin(a)*85,30,Math.cos(a)*70);camera.lookAt(0,0,0);camera.fov=60;camera.updateProjectionMatrix();sky.position.copy(camera.position);return;}
  if(RACE.state==='intro'){const u=clamp(RACE.introT/3.4,0,1),e=u*u*(3-2*u),p=player.root.position,h=heading(player);
    const ang=h+Math.PI+(1-e)*2.4,rad=30-24.6*e,hgt=16-14.1*e;camera.position.set(p.x+Math.sin(ang)*rad,p.y+hgt,p.z+Math.cos(ang)*rad);
    camera.lookAt(p.x*e,(p.y+.35)*e,p.z*e);camera.fov=62;camera.updateProjectionMatrix();sky.position.copy(camera.position);return;}
  if(VIEW_CAM_SNAP){VIEW_CAM_SNAP=false;snapCam();}
  const S=player.S;let tgt,yawT;
  if(S.bailing&&player.rag){const p=player.rag.torso.position;tgt=_v1.set(p.x,p.y,p.z);yawT=VS_CAM.yaw;}
  else{tgt=_v1.copy(player.root.position);yawT=S.air?S.air.yaw0:heading(player);}
  VS_CAM.yaw+=wrap(yawT-VS_CAM.yaw)*Math.min(1,dt*(S.grounded?3.2:1.2));
  const dist=RACE.state==='countdown'?4.6:5.4;
  const want=_v2.set(tgt.x-Math.sin(VS_CAM.yaw)*dist,tgt.y+1.9,tgt.z-Math.cos(VS_CAM.yaw)*dist);
  want.y=Math.max(want.y,heightAt(want.x,want.z)+1.3);
  VS_CAM.pos.lerp(want,1-Math.exp(-dt*7));camera.position.copy(VS_CAM.pos);
  VIEW.shake*=Math.exp(-dt*7);if(SET.shake&&VIEW.shake>.005)camera.position.add(_v3.set(R()-.5,R()-.5,R()-.5).multiplyScalar(VIEW.shake));
  camera.lookAt(tgt.x,tgt.y+.35,tgt.z);
  const sp=S.bailing?0:(S.grounded?Math.abs(S.speed):S.vel.length());camera.fov+=(Math.min(106,66+[0,6,12][SET.fov]+sp*.9+(VIEW.fovKick||0))-camera.fov)*Math.min(1,dt*3);camera.updateProjectionMatrix();
  sky.position.copy(camera.position);}

// ================= audio levels
function updateAudio(){if(!AU.ctx)return;const t=AU.ctx.currentTime,on=AU.on&&RACE.state!=='title'&&!paused;const S=player.S;
  const rs=on&&!S.bailing&&S.grounded?Math.min(1,Math.abs(S.speed)/12)*(player.offTrack?1.6:1):0;AU.roll.g.gain.setTargetAtTime(rs*.16,t,.05);AU.roll.fl.frequency.setTargetAtTime((player.offTrack?120:180)+Math.abs(S.speed)*55,t,.05);
  const ws=on&&!S.bailing&&!S.grounded?Math.min(1,S.vel.length()/14):0;AU.wind.g.gain.setTargetAtTime(ws*.09,t,.08);
  let bs=0;if(on)for(const c of racers){if(c===player||c.S.bailing||!c.S.grounded)continue;bs=Math.max(bs,Math.min(1,Math.abs(c.S.speed)/12)*near(c));}AU.bot.g.gain.setTargetAtTime(bs*.12,t,.08);}
