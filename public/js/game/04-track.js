'use strict';
// ================= heightfield obstacles
const OB=[];let RAMP_UP=false;   // fightyard ramps face up so they catch the light
function heightAt(x,z){let h=0;for(let i=0;i<OB.length;i++){const v=OB[i](x,z);if(v>h)h=v;}return h;}
function grad(x,z){const e=0.04,h0=heightAt(x,z);
  const ax=(f,b)=>Math.abs(f-b)>1.5?(Math.abs(f)<Math.abs(b)?f:b):(f+b)/2;
  return{x:clamp(ax((heightAt(x+e,z)-h0)/e,(h0-heightAt(x-e,z))/e),-3.5,3.5),z:clamp(ax((heightAt(x,z+e)-h0)/e,(h0-heightAt(x,z-e))/e),-3.5,3.5)};}
function obBox(sx,sz,a,L,Wd,h0,h1,pw){const s=Math.sin(a),c=Math.cos(a);
  OB.push((x,z)=>{const dx=x-sx,dz=z-sz,al=dx*s+dz*c,lt=dx*c-dz*s;if(al<0||al>L||Math.abs(lt)>Wd/2)return 0;return h0+(h1-h0)*Math.pow(al/L,pw);});}
function addRamp(sx,sz,a,L,Wd,h0,h1,pw){
  obBox(sx,sz,a,L,Wd,h0,h1,pw);
  const g=new THREE.Group();g.position.set(sx,0,sz);g.rotation.y=a;
  const top=new GB(),side=new GB(),n=10,w=Wd/2,hs=[];for(let i=0;i<=n;i++)hs.push(h0+(h1-h0)*Math.pow(i/n,pw));
  for(let i=0;i<n;i++){const z0=L*i/n,z1=L*(i+1)/n,a0=hs[i],a1=hs[i+1];
    if(RAMP_UP)top.quad([-w,a1,z1],[w,a1,z1],[w,a0,z0],[-w,a0,z0],[0,z1/4],[1,z1/4],[1,z0/4],[0,z0/4]);else top.quad([-w,a0,z0],[w,a0,z0],[w,a1,z1],[-w,a1,z1],[0,z0/4],[1,z0/4],[1,z1/4],[0,z1/4]);
    side.quad([w,0,z0],[w,0,z1],[w,a1,z1],[w,a0,z0],[z0/2,0],[z1/2,0],[z1/2,a1/2],[z0/2,a0/2]);
    side.quad([-w,0,z1],[-w,0,z0],[-w,a0,z0],[-w,a1,z1],[z1/2,0],[z0/2,0],[z0/2,a0/2],[z1/2,a1/2]);}
  if(h0>.01)side.quad([-w,0,0],[w,0,0],[w,h0,0],[-w,h0,0],[0,0],[Wd/2,0],[Wd/2,h0/2],[0,h0/2]);
  if(h1>.01)side.quad([w,0,L],[-w,0,L],[-w,h1,L],[w,h1,L],[0,0],[Wd/2,0],[Wd/2,h1/2],[0,h1/2]);
  g.add(new THREE.Mesh(top.geo(),mRamp),new THREE.Mesh(side.geo(),mWood));scene.add(g);}
const jumpZones=[];
function addTabletop(k,Hh=1.05,Lk=2.6){const a=Math.atan2(DX[k],DZ[k]),dx=DX[k],dz=DZ[k],Lt=2,Ld=4.8+(Hh-1.05)*3,Wd=TW+1;
  let sx=TX[k]-dx*(Lk+Lt/2),sz=TZ[k]-dz*(Lk+Lt/2);
  addRamp(sx,sz,a,Lk,Wd,0,Hh,2.2);sx+=dx*Lk;sz+=dz*Lk;
  addRamp(sx,sz,a,Lt,Wd,Hh,Hh,1);sx+=dx*Lt;sz+=dz*Lt;
  addRamp(sx,sz,a,Ld,Wd,Hh,0,1);
  const e=new THREE.Mesh(new THREE.BoxGeometry(Wd+.04,.05,.1),mLip);e.position.set(TX[k]-dx*Lt/2,Hh-.01,TZ[k]-dz*Lt/2);e.rotation.y=a;scene.add(e);
  jumpZones.push(k);}
for(const j of MD.jumps)addTabletop(j.u!=null?idxOfU(j.u):Math.round(j.f*Ns)%Ns,j.h||1.05,j.lk||2.6);
const nearJump=k=>jumpZones.some(j=>{const d=Math.abs(((k-j)%Ns+Ns+Ns/2)%Ns-Ns/2);return d<10;});
// jumps become heightfield colliders sampled from the same height function
for(const k of jumpZones){const es=.2,n=Math.round(18/es)+1,x0=TX[k]-9,z1=TZ[k]+9,data=[];
  for(let i=0;i<n;i++){const row=[];for(let j=0;j<n;j++)row.push(heightAt(x0+i*es,z1-j*es));data.push(row);}
  const hb=new CANNON.Body({mass:0,collisionFilterGroup:G_GROUND,collisionFilterMask:G_BIKE|G_PROP|G_RAG});hb.addShape(new CANNON.Heightfield(data,{elementSize:es}));
  hb.position.set(x0,0,z1);hb.quaternion.setFromEuler(-Math.PI/2,0,0);hb.isGround=true;world.addBody(hb);}

// ================= track meshes (shared layout, dressed by the map theme)
{ const ground=new THREE.PlaneGeometry(700,700);ground.rotateX(-Math.PI/2);const uv=ground.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*175,uv.getY(i)*175);
  {const gm=new THREE.Mesh(ground,TH.ground);if(ARENA)gm.position.y=-.08;scene.add(gm);}   // arenas lay their own floor on top
  if(!ARENA){
  const half=Math.floor(Ns/2);scene.add(new THREE.Mesh(bandGeo(0,half,-TW/2,TW/2,.03,4),TH.track),new THREE.Mesh(bandGeo(half,Ns,-TW/2,TW/2,.05,4),TH.track));
  scene.add(new THREE.Mesh(bandGeo(0,Ns,-(TW/2+.5),-(TW/2+3.4),.012,3),TH.verge),new THREE.Mesh(bandGeo(0,Ns,TW/2+.5,TW/2+3.4,.012,3),TH.verge));
  // curbs (not where the track crosses itself, at jumps, or at a level crossing)
  const curbM=lam('#fff',{map:TH.curb,side:DS}),cskip=k=>CROSS[k]||nearJump(k)||nearHz(k,6);
  scene.add(new THREE.Mesh(bandGeo(0,Ns,-TW/2,-(TW/2+.55),.06,2,cskip),curbM),new THREE.Mesh(bandGeo(0,Ns,TW/2,TW/2+.55,.06,2,cskip),curbM));
  // mud + ice patches
  const tMud=tex(64,64,(g,w,h)=>{g.clearRect(0,0,w,h);const r=rng(4);for(let i=0;i<70;i++){const x=6+r()*52,y=r()*h,rr=5+r()*9;g.fillStyle=['#4a2e18','#553620','#3e2614'][i%3];g.beginPath();g.arc(x,y,rr,0,7);g.fill();g.beginPath();g.arc(x,y+h,rr,0,7);g.arc(x,y-h,rr,0,7);g.fill();}
    g.fillStyle='rgba(255,240,220,.35)';for(let i=0;i<16;i++)g.fillRect(10+r()*44|0,r()*h|0,4,1);},false);
  const tIce=tex(64,64,(g,w,h)=>{g.clearRect(0,0,w,h);const r=rng(6);for(let i=0;i<60;i++){const x=6+r()*52,y=r()*h,rr=6+r()*9;g.fillStyle='rgba(200,235,255,.92)';g.beginPath();g.arc(x,y,rr,0,7);g.fill();g.beginPath();g.arc(x,y+h,rr,0,7);g.arc(x,y-h,rr,0,7);g.fill();}
    g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=1;for(let i=0;i<9;i++){g.beginPath();let x=10+r()*44,y=r()*h;g.moveTo(x,y);for(let j=0;j<4;j++){x+=(r()-.5)*16;y+=(r()-.5)*16;g.lineTo(x,y);}g.stroke();}},false);
  for(const z of ZONES){const ice=z.t==='ice',gb=new GB(),n=z.k1-z.k0;
    for(let k=z.k0;k<z.k1;k++){const a=k%Ns,b=(k+1)%Ns,v0=(k-z.k0)/n,v1=(k+1-z.k0)/n;
      gb.quad([TX[a]+RX[a]*z.l0,.08,TZ[a]+RZ[a]*z.l0],[TX[a]+RX[a]*z.l1,.08,TZ[a]+RZ[a]*z.l1],[TX[b]+RX[b]*z.l1,.08,TZ[b]+RZ[b]*z.l1],[TX[b]+RX[b]*z.l0,.08,TZ[b]+RZ[b]*z.l0],[0,v0],[1,v0],[1,v1],[0,v1]);}
    const m=ice?vmat({map:tIce,alphaTest:.4,spec:.9,shin:90,side:DS,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}):vmat({map:tMud,alphaTest:.4,spec:.35,shin:40,side:DS,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
    scene.add(new THREE.Mesh(gb.geo(),m));}
  // start/finish line + arch + bleachers
  const a0=yawAt(0);
  const line=new THREE.Mesh(new THREE.PlaneGeometry(TW,1.2).rotateX(-Math.PI/2),lam('#fff',{map:tCheck}));line.position.set(TX[0],.07,TZ[0]);line.rotation.y=a0;scene.add(line);
  TH.arch();
  const sideOf=s=>minTrackDist(TX[0]+RX[0]*s*10,TZ[0]+RZ[0]*s*10);const bs=sideOf(1)>sideOf(-1)?1:-1;
  const bl=new THREE.Group();bl.position.set(TX[0],0,TZ[0]);bl.rotation.y=a0;const cm=lam('#fff',{map:tCrowd}),gm=lam(MAPKEY==='christmas'?'#9a6a44':'#8c8f96');
  for(let i=0;i<3;i++){const b=new THREE.Mesh(new THREE.BoxGeometry(1.3,.7*(i+1)+.3,16),gm);
    const x=-bs*(TW/2+3+i*1.3);b.position.set(x,(.7*(i+1)+.3)/2,0);bl.add(b);
    if(MAPKEY==='christmas'){const sn=new THREE.Mesh(new THREE.BoxGeometry(1.35,.12,16.1),lam('#f6f9ff'));sn.position.set(x,.7*(i+1)+.36,0);bl.add(sn);}
    const f=new THREE.Mesh(new THREE.PlaneGeometry(16,.75),cm);f.rotation.y=bs>0?Math.PI/2:-Math.PI/2;f.position.set(x+bs*.66,.7*(i+1)-.05,0);bl.add(f);}
  scene.add(bl);BLOCK.push({x:TX[0]+RX[0]*-bs*-7,z:TZ[0]+RZ[0]*-bs*-7,r:10});
  // pushable barriers on the outside of tight turns
  const bales=[];
  for(let k=0;k<Ns;k+=3){if(Math.abs(CV[k])<.03||nearHz(k,9)||CROSS[k])continue;if(scNear(TX[k],TZ[k],TW/2+3))continue;const s=CV[k]>0?1:-1;const off=TW/2+1.1;
    bales.push([TX[k]+RX[k]*s*off,TZ[k]+RZ[k]*s*off,Math.atan2(DX[k],DZ[k])]);}
  const B=TH.barrier,bm=baleMesh=new THREE.InstancedMesh(B.geo,B.mat,Math.max(1,bales.length));bm.count=bales.length;const o=new THREE.Object3D();
  bales.forEach((b,i)=>{o.position.set(b[0],B.half[1],b[1]);o.rotation.set(0,b[2],0);o.updateMatrix();bm.setMatrixAt(i,o.matrix);if(B.colors)bm.setColorAt(i,new THREE.Color(B.colors[(R()*B.colors.length)|0]));
    const bd=new CANNON.Body({mass:B.mass,collisionFilterGroup:G_PROP,collisionFilterMask:G_GROUND|G_BIKE|G_PROP|G_RAG|G_WALL,allowSleep:true,sleepSpeedLimit:.15,sleepTimeLimit:.4,linearDamping:.05,angularDamping:.1});
    bd.addShape(new CANNON.Box(new CANNON.Vec3(...B.half)));bd.position.set(b[0],B.half[1]+.001,b[1]);bd.quaternion.setFromEuler(0,b[2],0);world.addBody(bd);bd.sleep();BALES.push(bd);});
  bm.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(bm);
  // knock-over props (cones / clay pots / snowmen)
  const K=TH.knock,conePts=TH.knockPts();
  for(const k of jumpZones)for(const s of[-1,1])for(const t of[-6,0,6]){const kk=(k+t+Ns)%Ns;conePts.push([TX[kk]+RX[kk]*s*(TW/2+1.6),TZ[kk]+RZ[kk]*s*(TW/2+1.6)]);}
  for(const [x,z] of conePts){const m=K.make();scene.add(m);
    const bd=new CANNON.Body({mass:K.mass,collisionFilterGroup:G_PROP,collisionFilterMask:G_GROUND|G_BIKE|G_PROP|G_RAG|G_WALL,allowSleep:true,sleepSpeedLimit:.2,sleepTimeLimit:.4,angularDamping:.2});
    bd.addShape(K.shape());bd.position.set(x,K.y,z);world.addBody(bd);bd.sleep();m.position.set(x,K.y,z);CONES.push({body:bd,mesh:m});}
  // theme scenery (moving hazard first so its keep-out zones are known)
  buildHazard();
  TH.decor();
  // fences: solid walls you bounce off (or fly over with a rocket boost)
  {const mats=TH.walls,wgb=mats.map(()=>new GB()),postG=new THREE.CylinderGeometry(.06,.06,1.2,6),posts=[];let wi=0;
   const clear=(x,z,k)=>{for(let j=0;j<Ns;j+=2){if(kd(j,k)<35)continue;if((TX[j]-x)**2+(TZ[j]-z)**2<(TW/2+2.2)**2)return false;}return true;};
   const SEG=4,off=TW/2+3;
   for(const s of[-1,1])for(let k=14;k<Ns-14-SEG;k+=SEG){const k2=k+SEG;if(nearHz(k,6)||nearHz(k2,6))continue;
     const ax=TX[k]+RX[k]*s*off,az=TZ[k]+RZ[k]*s*off,bx=TX[k2]+RX[k2]*s*off,bz=TZ[k2]+RZ[k2]*s*off;
     if(!clear(ax,az,k)||!clear(bx,bz,k2))continue;if(scNear(ax,az,2.5)||scNear(bx,bz,2.5)||scNear((ax+bx)/2,(az+bz)/2,2.5))continue;
     if(DARTS.some(d=>kd(d.k,k)<3||kd(d.k,k2)<3))continue;
     const uv=s>0?[[1,0],[0,0],[0,1],[1,1]]:[[0,0],[1,0],[1,1],[0,1]];
     wgb[wi%mats.length].quad([ax,.05,az],[bx,.05,bz],[bx,1.05,bz],[ax,1.05,az],...uv);wi++;
     const len=Math.hypot(bx-ax,bz-az),wb=new CANNON.Body({mass:0,collisionFilterGroup:G_WALL,collisionFilterMask:G_BIKE|G_PROP|G_RAG});wb.addShape(new CANNON.Box(new CANNON.Vec3(len/2,.55,.08)));
     wb.position.set((ax+bx)/2,.55,(az+bz)/2);wb.quaternion.setFromEuler(0,Math.atan2(-(bz-az),bx-ax),0);world.addBody(wb);
     posts.push(mx4(ax,.6,az));if(TH.wallExtra)TH.wallExtra(ax,az,bx,bz);}
   mats.forEach((m,i)=>{if(wgb[i].p.length)scene.add(new THREE.Mesh(wgb[i].geo(),m));});instanced(postG,TH.post,posts);if(TH.wallsDone)TH.wallsDone();}
}}
// ---------------------------------------------------------------- moving hazards
function buildHazard(){if(!MD.hz)return;const k=HZK,rx=RX[k],rz=RZ[k],c=new V3(TX[k],0,TZ[k]),ax=new V3(rx,0,rz);
  if(MD.hz.type==='boulder'){
    const R0=1.25,span=15,spd=6.5,stoneM=lam('#c2b59a',{map:TH.stone.uniforms.map.value});
    const m=new THREE.Mesh(new THREE.IcosahedronGeometry(R0,1),stoneM);scene.add(m);
    const b=new CANNON.Body({mass:0,type:CANNON.Body.KINEMATIC,allowSleep:false,collisionFilterGroup:G_WALL,collisionFilterMask:G_BIKE|G_PROP|G_RAG});b.addShape(new CANNON.Sphere(R0));b.isHazard=true;b.position.set(c.x-rx*span,R0,c.z-rz*span);world.addBody(b);
    // rock shelters the boulder rests in at each end, with warning torches
    const rockM=lam('#8f8670',{map:TH.stone.uniforms.map.value});
    for(const s of[-1,1]){const e=c.clone().addScaledVector(ax,s*(span+1.6));for(const [dx,dy,dz,r] of[[0,2.6,0,2.2],[1.6,1.2,1.8,1.6],[-1.6,1.2,1.8,1.6],[1.8,1.2,-1.8,1.7],[-1.8,1.2,-1.8,1.7]]){
        const q=new V3(dz,0,dx).applyAxisAngle(UP,yawAt(k));const rk=new THREE.Mesh(new THREE.DodecahedronGeometry(r,0),rockM);rk.position.set(e.x+q.x+ax.x*s*dx*.0,dy,e.z+q.z);rk.rotation.set(R()*3,R()*3,R()*3);scene.add(rk);}
      BLOCK.push({x:e.x,z:e.z,r:4});
      for(const t of[-1,1]){const p=atK(k+t*3.5,s*(TW/2+1.4));scene.add(tube(p,p.clone().setY(2),.07,lam('#4a321c'),5));TH.fire(p.clone().setY(2.35),.9);}}
    const h={k,type:'boulder',s:-span,dir:1,wait:2,b,m,rumble:0,
      zone:6.2,sAt(t){let w=this.wait;if(w>0){if(t<=w)return this.s;t-=w;}return clamp(this.s+this.dir*spd*t,-span,span);},
      tick(dt){const H=hzPhase(hzClock(),span,spd,2.2);this.s=H.s;this.dir=H.dir;this.wait=H.wait;
        const x=c.x+rx*H.s,z=c.z+rz*H.s;this.b.position.set(x,R0,z);this.b.velocity.set(rx*spd*H.dir*H.mv,0,rz*spd*H.dir*H.mv);
        if(H.mv){this.m.rotateOnWorldAxis(_v4.set(rz*H.dir,0,-rx*H.dir).normalize(),spd*dt/R0);
          this.rumble-=dt;const nr=near({root:{position:this.m.position},isPlayer:false});if(this.rumble<0&&nr>.02){this.rumble=.22;noise(.3,.25*nr,'lowpass',140);}}
        this.m.position.set(x,R0,z);}};
    HAZ.push(h);}
  else if(MD.hz.type==='train'){
    const span=46,spd=9;
    // track bed: rails + sleepers right across the course
    const ties=[];for(let s=-span-6;s<=span+6;s+=.9){const p=c.clone().addScaledVector(ax,s);ties.push(mx4(p.x,.06,p.z,Math.atan2(rx,rz),1));}
    instanced(new THREE.BoxGeometry(2.2,.1,.35),lam('#5a3a22'),ties);
    for(const o of[-.62,.62]){const a=c.clone().addScaledVector(ax,-span-6).add(new V3(DX[k]*o,.14,DZ[k]*o)),b2=c.clone().addScaledVector(ax,span+6).add(new V3(DX[k]*o,.14,DZ[k]*o));scene.add(tube(a,b2,.06,ph('#c9d0d8',110,'#ffffff'),5));}
    for(let s=-span-6;s<=span+6;s+=4){const p=c.clone().addScaledVector(ax,s);BLOCK.push({x:p.x,z:p.z,r:4});}
    // crossing signals: posts, crossbucks and blinking red lights
    const lamps=[];
    for(const sd of[-1,1]){const p=atK(k-sd*3.2,sd*(TW/2+1.3));scene.add(tube(p,p.clone().setY(3.2),.08,lam('#e8e8ee'),6));
      const xb=new THREE.Group();xb.position.copy(p).y=2.9;xb.rotation.y=yawAt(k)+(sd>0?0:Math.PI);
      for(const r of[-.7,.7]){const bar=new THREE.Mesh(new THREE.BoxGeometry(1.5,.22,.05),lam('#fff',{map:stripes('#ffffff','#d8222a',3)}));bar.rotation.z=r;xb.add(bar);}scene.add(xb);
      for(const t of[-.35,.35]){const lm=new THREE.Mesh(new THREE.SphereGeometry(.15,8,6),unlitM('#3a0808'));const q=new V3(t,2.15,0).applyAxisAngle(UP,yawAt(k)+(sd>0?0:Math.PI));lm.position.copy(p).add(q);scene.add(lm);
        const gl=glow('#ff2a1a',1.6,0);gl.position.copy(lm.position);scene.add(gl);lamps.push({lm,gl});}}
    // the toy train: locomotive + two wagons full of presents
    const g=new THREE.Group(),red=ph('#d8262e',90,'#ffffff'),blk=ph('#1c1c22',60,'#888888'),grn=ph('#1f7a3a',70,'#ffffff'),gold=ph('#f0c040',110,'#ffffff');
    const add=(m,x,y,z)=>{m.position.set(x,y,z);g.add(m);return m;};
    add(new THREE.Mesh(new THREE.BoxGeometry(3.9,.35,1.5),blk),2.8,.55,0);
    const boiler=add(new THREE.Mesh(new THREE.CylinderGeometry(.62,.62,2.5,10),red),3.3,1.3,0);boiler.rotation.z=Math.PI/2;
    const ring=add(new THREE.Mesh(new THREE.CylinderGeometry(.66,.66,.12,10),gold),4.5,1.3,0);ring.rotation.z=Math.PI/2;
    add(new THREE.Mesh(new THREE.CylinderGeometry(.2,.32,.9,8),blk),4.0,2.2,0);
    add(new THREE.Mesh(new THREE.BoxGeometry(1.4,1.6,1.5),grn),1.5,1.5,0);add(new THREE.Mesh(new THREE.BoxGeometry(1.7,.18,1.8),red),1.5,2.38,0);
    for(const z of[-.76,.76])add(new THREE.Mesh(new THREE.PlaneGeometry(.8,.6),unlitM('#ffd890')),1.5,1.75,z).rotation.y=z>0?0:Math.PI;
    const lamp=add(new THREE.Mesh(new THREE.SphereGeometry(.16,8,6),unlitM('#fff4c0')),4.75,1.65,0);const lg=glow('#fff0b0',1.8,.8);lamp.add(lg);
    const wheelG=new THREE.CylinderGeometry(.34,.34,.14,10);
    for(const x of[1.6,2.8,4.0])for(const z of[-.78,.78]){const w=add(new THREE.Mesh(wheelG,red),x,.38,z);w.rotation.x=Math.PI/2;}
    for(const [cx,col] of[[-.6,'#2a64d8'],[-3.6,'#f0c040']]){add(new THREE.Mesh(new THREE.BoxGeometry(2.6,.8,1.4),ph(col,80,'#ffffff')),cx,.95,0);add(new THREE.Mesh(new THREE.BoxGeometry(2.7,.12,1.5),blk),cx,.5,0);
      for(const x of[cx-.8,cx+.8])for(const z of[-.72,.72]){const w=add(new THREE.Mesh(wheelG,blk),x,.36,z);w.rotation.x=Math.PI/2;}
      for(let i=0;i<3;i++){const pr=add(new THREE.Mesh(new THREE.BoxGeometry(.6,.55,.6),lam(['#d8222a','#2fa84a','#ffffff'][i])),cx-.8+i*.8,1.55,(R()-.5)*.4);pr.rotation.y=R();}}
    const baseYaw=Math.atan2(-rz,rx);g.position.copy(c).addScaledVector(ax,-span);g.rotation.y=baseYaw;scene.add(g);
    const b=new CANNON.Body({mass:0,type:CANNON.Body.KINEMATIC,allowSleep:false,collisionFilterGroup:G_WALL,collisionFilterMask:G_BIKE|G_PROP|G_RAG});
    b.addShape(new CANNON.Box(new CANNON.Vec3(4.9,1.1,.85)),new CANNON.Vec3(0,1.1,0));b.isHazard=true;b.position.set(g.position.x,0,g.position.z);b.quaternion.setFromEuler(0,g.rotation.y,0);world.addBody(b);
    const h={k,type:'train',s:-span,dir:1,wait:3,b,g,bell:0,puff:0,
      zone:10.6,sAt(t){let w=this.wait,d=this.dir,sv=this.s;if(w>0){if(t<=w)return sv;t-=w;if(this.flip){}}return clamp(sv+d*spd*t,-span,span);},
      tick(dt){const H=hzPhase(hzClock(),span,spd,4.5);this.s=H.s;this.dir=H.dir;this.wait=H.wait;
        const x=c.x+rx*H.s,z=c.z+rz*H.s,yaw=baseYaw+(H.dir<0?Math.PI:0);
        this.b.position.set(x,0,z);this.b.velocity.set(rx*spd*H.dir*H.mv,0,rz*spd*H.dir*H.mv);this.b.quaternion.setFromEuler(0,yaw,0);this.g.position.set(x,0,z);this.g.rotation.y=yaw;
        if(H.mv){this.puff-=dt;if(this.puff<0){this.puff=.16;const cp=_v4.set(4.0,2.7,0).applyAxisAngle(UP,yaw).add(this.g.position);dust(cp,1,.15,1.1,'#f4f4f8');}}
        const on=H.mv&&Math.abs(H.s)<30,blink=((clock*2.6)|0)%2;
        lamps.forEach((L,i)=>{const lit=on&&((i>>1)+i+blink)%2===0;L.lm.material.uniforms.color.value.set(lit?'#ff2a1a':'#3a0808');L.gl.material.opacity=lit?.9:0;});
        if(on){this.bell-=dt;const nr=near({root:{position:c},isPlayer:false});if(this.bell<0&&nr>.02){this.bell=.55;tone(1180,1150,.35,'triangle',.12*nr);tone(1580,1560,.25,'sine',.06*nr);}}}};
    HAZ.push(h);}}
// hazards run on a fixed timetable, so every screen agrees on where they are (online they share the server's clock)
function hzPhase(T,span,spd,W){const D=2*span/spd,P=2*(W+D),ph=((T%P)+P)%P;
  if(ph<W)return{s:-span,dir:1,wait:W-ph,mv:0};if(ph<W+D)return{s:-span+spd*(ph-W),dir:1,wait:0,mv:1};
  if(ph<2*W+D)return{s:span,dir:-1,wait:2*W+D-ph,mv:0};return{s:span-spd*(ph-2*W-D),dir:-1,wait:0,mv:1};}
const hzClock=()=>NET.inRace?serverNow()/1000:clock;
function hzDanger(h,eta){if(h.danger)return h.danger(eta);for(let t=Math.max(0,eta-.8);t<=eta+.9;t+=.3)if(Math.abs(h.sAt(t))<h.zone)return true;return false;}
function mapTick(dt){for(const h of HAZ)h.tick(dt);for(const f of MAPFX)f(dt);featuresTick(dt);
  for(const r of racers){if(r.S.bailing||!r.S.grounded||Math.abs(r.S.speed)<3)continue;const sf=surfAt(r);if(!sf)continue;
    if(R()<dt*(sf==='mud'?26:10)){const p=_v4.copy(r.root.position);p.y-=COMY;dust(p,1,.35,sf==='mud'?.7:.3,sf==='mud'?'#5a3a22':'#e8f6ff');}
    if(r.isPlayer&&sf==='mud'&&R()<dt*5)noise(.12,.12,'lowpass',500);}}
buildFeatures();
