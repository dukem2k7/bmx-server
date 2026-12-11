'use strict';
// ================= shortcuts + track gimmicks
// Every track has one risky shortcut (a side path that saves time but punishes mistakes)
// and one signature feature: boost pads (meadow), dart traps (aztec), gift kickers (christmas).
// The layout data is read before the scenery is placed (so trees stay off the paths);
// the meshes + colliders are built by buildFeatures() at the end of 04-track.js.

// ---------------------------------------------------------------- shortcut layout
// the path peels off the racing line at sample k0 (running alongside it for a few metres so you can
// carry your speed), passes through the pts (x,z), then merges back in at k1 the same way.
// c: the middle of the risky part (pond / chasm / thin ice)
const SCDEF={
  meadow:{k0:16,k1:114,hw:2.3,kind:'pond',name:'POND JUMP',c:[44,-1],pts:[[44,-14],[44,-7],[44,0],[44,7],[44,14]]},
  aztec:{k0:184,k1:280,hw:1.9,kind:'chasm',name:'TEMPLE CAUSEWAY',c:[31,61.4],pts:[[46.5,51],[38.5,57],[31,61.4],[23.5,65.6],[16.5,69.8]]},
  christmas:{k0:176,k1:270,hw:2.6,kind:'ice',name:'FROZEN POND',c:[38,53.6],pts:[[56.5,45],[47.5,50],[38,53.6],[28.5,56.6],[19.5,59.4]]}};
// how big the danger zone is: along the path (ra) and across it (rl)
const SCPIT={pond:{ra:5.6,rl:7.5},chasm:{ra:7.4,rl:6.2},ice:{ra:9,rl:7.5}};
const SC=(()=>{const d=SCDEF[MAPKEY];if(!d)return null;
  const tp=(k,l)=>{const p=atK(k,l);return[p.x,p.z];},ends=[tp(d.k0,0),tp(d.k0+6,1.2),tp(d.k0+11,3.6)],ende=[tp(d.k1-11,3.6),tp(d.k1-6,1.2),tp(d.k1,0)];
  d.pts=[...ends,...d.pts,...ende];
  const Q=[d.pts[0],...d.pts,d.pts[d.pts.length-1]],dense=[];
  for(let i=1;i<Q.length-2;i++)for(let s=0;s<20;s++){const f=s/20,p0=Q[i-1],p1=Q[i],p2=Q[i+1],p3=Q[i+2],f2=f*f,f3=f2*f;
    dense.push([0,1].map(k=>.5*(2*p1[k]+(-p0[k]+p2[k])*f+(2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*f2+(-p0[k]+3*p1[k]-3*p2[k]+p3[k])*f3)));}
  dense.push(d.pts[d.pts.length-1]);
  const cum=[0];for(let i=1;i<dense.length;i++)cum.push(cum[i-1]+Math.hypot(dense[i][0]-dense[i-1][0],dense[i][1]-dense[i-1][1]));
  const L=cum[cum.length-1],n=Math.round(L),P=[];let j=0;
  for(let i=0;i<=n;i++){const s=i*L/n;while(j<dense.length-2&&cum[j+1]<s)j++;const f=(s-cum[j])/((cum[j+1]-cum[j])||1);
    P.push([dense[j][0]+(dense[j+1][0]-dense[j][0])*f,dense[j][1]+(dense[j+1][1]-dense[j][1])*f]);}
  const D=P.map((p,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[(b[0]-a[0])/l,(b[1]-a[1])/l];});
  let sc=0,bd=1e9;P.forEach((p,i)=>{const dd=(p[0]-d.c[0])**2+(p[1]-d.c[1])**2;if(dd<bd){bd=dd;sc=i*L/n;}});
  const span=((d.k1-d.k0)%Ns+Ns)%Ns;
  return{...d,...SCPIT[d.kind],P,D,L,step:L/n,sc,span};})();
// where am I relative to the shortcut? s = metres along it, lat = metres to the right of it
function scLocate(x,z,hint){const P=SC.P;let bi=0,bd=1e9;const i0=hint!=null?Math.max(0,hint-6):0,i1=hint!=null?Math.min(P.length-1,hint+8):P.length-1;
  for(let i=i0;i<=i1;i++){const d=(P[i][0]-x)**2+(P[i][1]-z)**2;if(d<bd){bd=d;bi=i;}}
  const D=SC.D[bi],dx=x-P[bi][0],dz=z-P[bi][1];
  return{i:bi,s:clamp(bi*SC.step+dx*D[0]+dz*D[1],0,SC.L),lat:-dx*D[1]+dz*D[0]};}
function scAt(s,lat=0){const f=clamp(s/SC.step,0,SC.P.length-1),i=Math.min(SC.P.length-2,Math.floor(f)),t=f-i,a=SC.P[i],b=SC.P[i+1],D=SC.D[Math.round(f)];
  return new V3(a[0]+(b[0]-a[0])*t-D[1]*lat,0,a[1]+(b[1]-a[1])*t+D[0]*lat);}
const scYaw=s=>{const D=SC.D[clamp(Math.round(s/SC.step),0,SC.D.length-1)];return Math.atan2(D[0],D[1]);};
const scNear=(x,z,pad)=>!!SC&&SC.P.some(p=>(p[0]-x)**2+(p[1]-z)**2<(SC.hw+pad)**2);
function scInPit(x,z){if(!SC)return false;const c=scAt(SC.sc);if((x-c.x)**2+(z-c.z)**2>(Math.max(SC.ra,SC.rl)+1)**2)return false;
  const L=scLocate(x,z);return((L.s-SC.sc)/SC.ra)**2+(L.lat/SC.rl)**2<1;}
// keep scenery off the path and out of the danger zone
if(SC){for(let i=0;i<SC.P.length;i+=3)BLOCK.push({x:SC.P[i][0],z:SC.P[i][1],r:SC.hw+2.5});const c=scAt(SC.sc);BLOCK.push({x:c.x,z:c.z,r:Math.max(SC.ra,SC.rl)+2.5});}

// ---------------------------------------------------------------- signature features (layout)
const PADS=MAPKEY==='meadow'?[{k0:172,k1:178,l0:-3.7,l1:-.3},{k0:342,k1:348,l0:.3,l1:3.7}]:[];
const DARTS=MAPKEY==='aztec'?[{k:58,dir:1,off:0},{k:82,dir:-1,off:1.7}]:[];
const GIFTS=MAPKEY==='christmas'?[{k:62,lat:2.4},{k:372,lat:-2.4}]:[];
for(const d of DARTS)for(const s of[-1,1]){const p=atK(d.k,s*(TW/2+1.8));BLOCK.push({x:p.x,z:p.z,r:3});}
const DART_P=3.4,DART_SPAN=TW/2+1.6,DART_V=16;
// where the dart volley is across the track at time T (999 = not flying)
function dartS(d,T){const ph=((T+d.off)%DART_P+DART_P)%DART_P,fly=2*DART_SPAN/DART_V;if(ph>fly)return 999;return d.dir*(-DART_SPAN+DART_V*ph);}
function dartWarn(d,T){const ph=((T+d.off)%DART_P+DART_P)%DART_P;return ph>DART_P-1.1;}

// ---------------------------------------------------------------- shared helpers
// a ramp/wedge mesh with its own materials (heights come from obBox, so it rides like any other ramp)
function rampMesh(sx,sz,a,L,Wd,h0,h1,pw,topM,sideM){
  const g=new THREE.Group();g.position.set(sx,0,sz);g.rotation.y=a;
  const top=new GB(),side=new GB(),n=Math.max(2,Math.round(L*3)),w=Wd/2,hs=[];for(let i=0;i<=n;i++){const t=i/n;hs.push(h0+(h1-h0)*(pw==='s'?t*t*(3-2*t):Math.pow(t,pw)));}
  for(let i=0;i<n;i++){const z0=L*i/n,z1=L*(i+1)/n,a0=hs[i],a1=hs[i+1];
    top.quad([-w,a0,z0],[w,a0,z0],[w,a1,z1],[-w,a1,z1],[0,z0/2],[1,z0/2],[1,z1/2],[0,z1/2]);
    side.quad([w,0,z0],[w,0,z1],[w,a1,z1],[w,a0,z0],[z0/2,0],[z1/2,0],[z1/2,a1/2],[z0/2,a0/2]);
    side.quad([-w,0,z1],[-w,0,z0],[-w,a0,z0],[-w,a1,z1],[z1/2,0],[z0/2,0],[z0/2,a0/2],[z1/2,a1/2]);}
  if(h0>.01)side.quad([-w,0,0],[w,0,0],[w,h0,0],[-w,h0,0],[0,0],[Wd/2,0],[Wd/2,h0/2],[0,h0/2]);
  if(h1>.01)side.quad([w,0,L],[-w,0,L],[-w,h1,L],[w,h1,L],[0,0],[Wd/2,0],[Wd/2,h1/2],[0,h1/2]);
  g.add(new THREE.Mesh(top.geo(),topM),new THREE.Mesh(side.geo(),sideM));scene.add(g);return g;}
// ramp laid along the shortcut path, starting s0 metres in
// pw 's' = eased both ends (rolls up smoothly, never launches you)
function obSmooth(sx,sz,a,L,Wd,h0,h1){const s=Math.sin(a),c=Math.cos(a);OB.push((x,z)=>{const dx=x-sx,dz=z-sz,al=dx*s+dz*c,lt=dx*c-dz*s;if(al<0||al>L||Math.abs(lt)>Wd/2)return 0;const t=al/L;return h0+(h1-h0)*t*t*(3-2*t);});}
function pathRamp(s0,L,h0,h1,pw,Wd,topM,sideM){const p=scAt(s0),a=scYaw(s0+L/2);if(pw==='s')obSmooth(p.x,p.z,a,L,Wd,h0,h1);else obBox(p.x,p.z,a,L,Wd,h0,h1,pw);rampMesh(p.x,p.z,a,L,Wd,h0,h1,pw,topM,sideM);}
// static collider sampled from heightAt, so ragdolls + props bump into the new ramps too
function heightCollider(cx,cz,size,es=.25){const n=Math.round(size/es)+1,x0=cx-size/2,z1=cz+size/2,data=[];
  for(let i=0;i<n;i++){const row=[];for(let j=0;j<n;j++)row.push(heightAt(x0+i*es,z1-j*es));data.push(row);}
  const hb=new CANNON.Body({mass:0,collisionFilterGroup:G_GROUND,collisionFilterMask:G_BIKE|G_PROP|G_RAG});hb.addShape(new CANNON.Heightfield(data,{elementSize:es}));
  hb.position.set(x0,0,z1);hb.quaternion.setFromEuler(-Math.PI/2,0,0);hb.isGround=true;world.addBody(hb);}
function signpost(p,yaw,text,bg,fg){const g=new THREE.Group();g.position.copy(p);g.rotation.y=yaw;
  g.add(tube(new V3(-.9,0,0),new V3(-.9,1.9,0),.06,lam('#5a3d24'),5),tube(new V3(.9,0,0),new V3(.9,1.9,0),.06,lam('#5a3d24'),5));
  const t=boardTex(bg,(c,w,h)=>{boardText(c,text,fg,'#000',30);});const b=new THREE.Mesh(new THREE.PlaneGeometry(2.3,.6),lam('#fff',{map:t,side:DS}));b.position.y=1.65;g.add(b);scene.add(g);return g;}
function ellipseMesh(c,yaw,rl,ra,y,mat,seg=32){const m=new THREE.Mesh(new THREE.CircleGeometry(1,seg).rotateX(-Math.PI/2),mat);m.scale.set(rl,1,ra);m.position.set(c.x,y,c.z);m.rotation.y=yaw;scene.add(m);return m;}

// ---------------------------------------------------------------- build everything (called once the track exists)
const CRACKS=[];
function buildFeatures(){
  if(SC){
    // the path itself (drawn only where it leaves the main track)
    {const gb=new GB(),w=SC.hw;for(let i=0;i<SC.P.length-1;i++){const a=SC.P[i],b=SC.P[i+1];if(minTrackDist(a[0],a[1])<TW/2-.2&&minTrackDist(b[0],b[1])<TW/2-.2)continue;
       const Da=SC.D[i],Db=SC.D[i+1];gb.quad([a[0]+Da[1]*w,.036,a[1]-Da[0]*w],[a[0]-Da[1]*w,.036,a[1]+Da[0]*w],[b[0]-Db[1]*w,.036,b[1]+Db[0]*w],[b[0]+Db[1]*w,.036,b[1]-Db[0]*w],[0,i/4],[1,i/4],[1,(i+1)/4],[0,(i+1)/4]);}
     scene.add(new THREE.Mesh(gb.geo(),TH.track));}
    const c=scAt(SC.sc),cy=scYaw(SC.sc);
    {const p=scAt(5,-(SC.hw+1.4));signpost(p,scYaw(5)+Math.PI,'SHORTCUT!',SC.kind==='ice'?'#2a64d8':SC.kind==='chasm'?'#7a4a22':'#1f8a3a','#fff27a');}
    if(SC.kind==='pond'){
      ellipseMesh(c,cy,SC.rl+1.1,SC.ra+1.1,.02,lam('#6b5a3a'));
      const water=ellipseMesh(c,cy,SC.rl,SC.ra,.05,vmat({color:'#3f8fd2',spec:.9,shin:140,transparent:true,opacity:.86,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
      MAPFX.push(()=>{water.material.uniforms.color.value.setHSL(.57,.6,.52+Math.sin(clock*1.7)*.03);});
      // reeds, lily pads and a couple of rubber ducks
      for(let i=0;i<26;i++){const a=R()*Math.PI*2,q=new V3(Math.cos(a)*(SC.rl+.6),0,Math.sin(a)*(SC.ra+.6)).applyAxisAngle(UP,cy).add(c);if(scNear(q.x,q.z,.3))continue;
        const h=.8+R()*.7;scene.add(tube(q,q.clone().add(new V3((R()-.5)*.2,h,(R()-.5)*.2)),.025,lam('#4f7d2c'),4));}
      for(let i=0;i<7;i++){const a=R()*Math.PI*2,r=.4+R()*.45,q=new V3(Math.cos(a)*SC.rl*r,.07,Math.sin(a)*SC.ra*r).applyAxisAngle(UP,cy).add(c);
        const lp=new THREE.Mesh(new THREE.CircleGeometry(.45,7).rotateX(-Math.PI/2),lam('#4e9a36'));lp.position.copy(q);scene.add(lp);}
      for(let i=0;i<2;i++){const duck=new THREE.Group();const yb=lam('#ffd21f');const b=new THREE.Mesh(new THREE.SphereGeometry(.22,8,6),yb);b.scale.set(1,.7,1.3);duck.add(b);
        const h=new THREE.Mesh(new THREE.SphereGeometry(.13,8,6),yb);h.position.set(0,.2,.2);duck.add(h);const bk=new THREE.Mesh(new THREE.ConeGeometry(.05,.14,5),lam('#ff7a1a'));bk.rotation.x=Math.PI/2;bk.position.set(0,.19,.36);duck.add(bk);scene.add(duck);
        const ph0=i*3;MAPFX.push(()=>{const a=clock*.3+ph0,q=new V3(Math.cos(a)*SC.rl*.6,.08+Math.sin(clock*2+ph0)*.03,Math.sin(a)*SC.ra*.6).applyAxisAngle(UP,cy).add(c);duck.position.copy(q);duck.rotation.y=-a+cy;});}
      // kicker before the water, landing ramp after it
      pathRamp(SC.sc-7,3,0,1.3,2.2,3.4,mRamp,mWood);pathRamp(SC.sc+4,5.5,1.3,0,1,5,mRamp,mWood);
      {const p=scAt(SC.sc-4),e=new THREE.Mesh(new THREE.BoxGeometry(3.44,.05,.1),mLip);e.position.set(p.x,1.29,p.z);e.rotation.y=scYaw(SC.sc-4);scene.add(e);}
      heightCollider(c.x,c.z,24);}
    else if(SC.kind==='chasm'){
      const tPit=tex(64,64,(g,w,h)=>{const gr=g.createRadialGradient(32,32,4,32,32,32);gr.addColorStop(0,'#000000');gr.addColorStop(.62,'#0b0704');gr.addColorStop(.85,'#2a1a0c');gr.addColorStop(1,'#5a3a1e');g.fillStyle=gr;g.fillRect(0,0,w,h);},true);
      ellipseMesh(c,cy,SC.rl,SC.ra,.03,vmat({map:tPit,unlit:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
      const rockM=lam('#8f8670',{map:TH.stone.uniforms.map.value});
      for(let i=0;i<22;i++){const a=i/22*Math.PI*2+R()*.1,q=new V3(Math.cos(a)*(SC.rl+.3),0,Math.sin(a)*(SC.ra+.3)).applyAxisAngle(UP,cy).add(c);if(scNear(q.x,q.z,.2))continue;
        const rk=new THREE.Mesh(new THREE.DodecahedronGeometry(.5+R()*.6,0),rockM);rk.position.copy(q).setY(.15);rk.rotation.set(R()*3,R()*3,R()*3);scene.add(rk);}
      // stone causeway with a gap in the middle: hop it!
      const top=TH.rampTop||mRamp,side=TH.rampSide||mWood;
      // laid out on one straight line so the pieces meet without seams
      const A=scAt(SC.sc-11),B=scAt(SC.sc+11),ya=Math.atan2(B.x-A.x,B.z-A.z),ux=Math.sin(ya),uz=Math.cos(ya);
      const piece=(o,L,h0,h1,pw,Wd=2.6)=>{const x=A.x+ux*o,z=A.z+uz*o;if(pw==='s')obSmooth(x,z,ya,L,Wd,h0,h1);else obBox(x,z,ya,L,Wd,h0,h1,pw);rampMesh(x,z,ya,L,Wd,h0,h1,pw,top,side);};
      // wide ramps up and down, a narrow walkway either side of the gap
      piece(0,4.2,0,1,'s',4.6);piece(4,4.8,1,1,1);piece(13.2,4.8,1,1,1);piece(17.8,4.2,1,0,'s',4.6);
      SC.cw={ax:A.x,az:A.z,ux,uz};
      for(const o of[8.8,13.2]){const e=new THREE.Mesh(new THREE.BoxGeometry(2.64,.06,.12),TH.lip||mLip);e.position.set(A.x+ux*o,.99,A.z+uz*o);e.rotation.y=ya;scene.add(e);}
      for(const s of[-1,1]){const p=scAt(SC.sc+s*3.6,1.7);if(TH.fire){scene.add(tube(p,p.clone().setY(1.9),.07,lam('#4a321c'),5));TH.fire(p.clone().setY(2.2),.8);}}
      heightCollider(c.x,c.z,26);}
    else if(SC.kind==='ice'){
      ellipseMesh(c,cy,SC.rl+1.2,SC.ra+1.2,.03,lam('#f4f8ff'));
      const tThin=tex(64,64,(g,w,h)=>{g.fillStyle='#bfe2f6';g.fillRect(0,0,w,h);const r=rng(12);for(let i=0;i<40;i++){g.fillStyle=`rgba(255,255,255,${.2+r()*.4})`;g.beginPath();g.arc(r()*w,r()*h,2+r()*6,0,7);g.fill();}
        g.strokeStyle='rgba(60,110,160,.35)';g.lineWidth=1;for(let i=0;i<6;i++){g.beginPath();let x=r()*w,y=r()*h;g.moveTo(x,y);for(let j=0;j<5;j++){x+=(r()-.5)*20;y+=(r()-.5)*20;g.lineTo(x,y);}g.stroke();}});
      tThin.repeat.set(3,3);
      ellipseMesh(c,cy,SC.rl,SC.ra,.06,vmat({map:tThin,spec:1,shin:160,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));
      {const p=scAt(SC.sc-SC.ra-2.5,SC.hw+1.4);signpost(p,scYaw(SC.sc)+Math.PI,'THIN ICE!','#d8222a','#ffffff');}
      const tCrack=tex(64,64,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='rgba(30,60,90,.9)';g.lineWidth=2;const r=rng(3);for(let i=0;i<7;i++){g.beginPath();g.moveTo(32,32);let x=32,y=32;const a=i/7*Math.PI*2;for(let j=0;j<4;j++){x+=Math.cos(a+(r()-.5))*7;y+=Math.sin(a+(r()-.5))*7;g.lineTo(x,y);}g.stroke();}},true);
      const cm=vmat({map:tCrack,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
      for(let i=0;i<10;i++){const m=new THREE.Mesh(new THREE.PlaneGeometry(1.8,1.8).rotateX(-Math.PI/2),cm.clone());m.visible=false;scene.add(m);CRACKS.push({m,l:0});}}}
  // boost pads: chevrons that light up in sequence
  if(PADS.length){const tChev=tex(32,32,(g,w,h)=>{g.fillStyle='#24307a';g.fillRect(0,0,w,h);g.fillStyle='#ffffff';g.beginPath();g.moveTo(4,26);g.lineTo(16,10);g.lineTo(28,26);g.lineTo(22,26);g.lineTo(16,18);g.lineTo(10,26);g.closePath();g.fill();},true);
    for(const P of PADS){const gb=new GB();for(let k=P.k0;k<P.k1;k++){const a=k%Ns,b=(k+1)%Ns;
        gb.quad([TX[a]+RX[a]*P.l0,.075,TZ[a]+RZ[a]*P.l0],[TX[a]+RX[a]*P.l1,.075,TZ[a]+RZ[a]*P.l1],[TX[b]+RX[b]*P.l1,.075,TZ[b]+RZ[b]*P.l1],[TX[b]+RX[b]*P.l0,.075,TZ[b]+RZ[b]*P.l0],[0,(k-P.k0)],[2,(k-P.k0)],[2,(k-P.k0+1)],[0,(k-P.k0+1)]);}
      const mat=vmat({map:tChev,unlit:true,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});mat.uniforms.rep.value=new THREE.Vector2(1,1);
      scene.add(new THREE.Mesh(gb.geo(),mat));const g=glow('#ffe14a',3,.5);const mid=atK((P.k0+P.k1)>>1,(P.l0+P.l1)/2,.4);g.position.copy(mid);scene.add(g);
      MAPFX.push(()=>{const f=.5+.5*Math.sin(clock*9);mat.uniforms.color.value.setRGB(1,.75+.25*f,.15+.3*f);g.material.opacity=.25+.35*f;});}}
  // dart traps: carved stone heads either side of the track
  for(const d of DARTS){const heads=[];
    for(const s of[-1,1]){const p=atK(d.k,s*(TW/2+1.8)),g=new THREE.Group();g.position.copy(p);g.rotation.y=yawAt(d.k)+(s>0?-Math.PI/2:Math.PI/2);
      const st=TH.stone||lam('#a69d84');const ped=new THREE.Mesh(new THREE.BoxGeometry(1.2,.7,1.2),st);ped.position.y=.35;g.add(ped);
      const hd=new THREE.Mesh(new THREE.BoxGeometry(1.3,1.3,1.1),st);hd.position.y=1.35;g.add(hd);
      const mo=new THREE.Mesh(new THREE.BoxGeometry(.5,.18,.05),lam('#140c06'));mo.position.set(0,1.05,.56);g.add(mo);
      const eyes=[];for(const e of[-.3,.3]){const ey=new THREE.Mesh(new THREE.BoxGeometry(.24,.14,.05),unlitM('#2a0a04'));ey.position.set(e,1.5,.56);g.add(ey);const gl=glow('#ff3a1a',.9,0);gl.position.set(e,1.5,.62);g.add(gl);eyes.push({ey,gl});}
      const crown=new THREE.Mesh(new THREE.BoxGeometry(1.5,.2,1.3),lam('#22a58c'));crown.position.y=2.08;g.add(crown);scene.add(g);heads.push(eyes);
      const wb=new CANNON.Body({mass:0,collisionFilterGroup:G_WALL,collisionFilterMask:G_BIKE|G_PROP|G_RAG});wb.addShape(new CANNON.Box(new CANNON.Vec3(.65,1,.6)));wb.position.set(p.x,1,p.z);world.addBody(wb);}
    const dm=new THREE.Group(),shaftM=lam('#6b4a2e'),tipM=ph('#d9dee5',120,'#ffffff'),featM=lam('#d8222a');
    for(const o of[-1.2,0,1.2]){const dg=new THREE.Group();const sh=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.8,5),shaftM);sh.rotation.z=Math.PI/2;dg.add(sh);
      const tp=new THREE.Mesh(new THREE.ConeGeometry(.05,.16,5),tipM);tp.rotation.z=-Math.PI/2;tp.position.x=.48;dg.add(tp);
      const ft=new THREE.Mesh(new THREE.ConeGeometry(.08,.2,4),featM);ft.rotation.z=-Math.PI/2;ft.position.x=-.4;dg.add(ft);dg.position.z=o;dm.add(dg);}
    dm.visible=false;scene.add(dm);
    const k=d.k,rx=RX[k],rz=RZ[k],yaw=Math.atan2(rx,rz);
    const h={k,type:'darts',zone:TW/2+1,sAt(t){return Math.abs(dartS(d,hzClock()+t));},hit:new Set(),
      danger(eta){for(let t=Math.max(0,eta-.25);t<=eta+.35;t+=.1)if(this.sAt(t)<this.zone)return true;return false;},
      tick(dt){const T=hzClock(),s=dartS(d,T),warn=dartWarn(d,T);
        for(const eyes of heads)for(const e of eyes){e.gl.material.opacity=warn?(((clock*10)|0)%2?.95:.3):0;e.ey.material.uniforms.color.value.set(warn?'#ff3a1a':'#2a0a04');}
        if(s===999){if(dm.visible){dm.visible=false;this.hit.clear();}return;}
        if(!dm.visible){dm.visible=true;const nr=near({root:{position:atK(k,0)},isPlayer:false});if(nr>.02){noise(.25,.25*nr,'highpass',2200);tone(900,300,.2,'triangle',.08*nr);}}
        dm.position.set(TX[k]+rx*s,1.05,TZ[k]+rz*s);dm.rotation.y=yaw+(d.dir>0?-Math.PI/2:Math.PI/2);
        for(const r of racers){if(r.S.bailing||r.remote||this.hit.has(r))continue;const p=r.root.position;
          const al=(p.x-TX[k])*DX[k]+(p.z-TZ[k])*DZ[k],lt=(p.x-TX[k])*rx+(p.z-TZ[k])*rz;
          if(Math.abs(lt-s)<.6&&Math.abs(al)<1.9&&Math.abs(p.y+.25-1.05)<.75){this.hit.add(r);
            if(r.shieldT>0){r.shieldT=0;r.shieldPop=true;}else{r.pendingBail=true;r.hitBy='DARTED!';}}}}};
    HAZ.push(h);}
  // gift-box kickers
  if(GIFTS.length){const tGift=tex(64,64,(g,w,h)=>{g.fillStyle='#d8222a';g.fillRect(0,0,w,h);g.fillStyle='#ffd21f';g.fillRect(26,0,12,h);g.fillStyle='rgba(255,255,255,.25)';for(let i=0;i<10;i++)g.fillRect(R()*w|0,R()*h|0,3,3);},true);
    const tTop=tex(64,64,(g,w,h)=>{g.fillStyle='#1f8a3a';g.fillRect(0,0,w,h);g.fillStyle='#ffd21f';g.fillRect(26,0,12,h);g.fillStyle='rgba(255,255,255,.35)';for(let y=0;y<h;y+=16)g.fillRect(0,y,w,2);},true);
    const topM=lam('#fff',{map:tTop,side:DS}),sideM=lam('#fff',{map:tGift,side:DS});
    for(const G0 of GIFTS){const k=G0.k,a=yawAt(k),L=2.4,Wd=2.6,sx=TX[k]+RX[k]*G0.lat-DX[k]*L/2,sz=TZ[k]+RZ[k]*G0.lat-DZ[k]*L/2;
      obBox(sx,sz,a,L,Wd,0,.85,2);rampMesh(sx,sz,a,L,Wd,0,.85,2,topM,sideM);
      const bow=new THREE.Group();for(const s of[-1,1]){const lp=new THREE.Mesh(new THREE.TorusGeometry(.18,.06,5,10),lam('#ffd21f'));lp.position.x=s*.18;lp.rotation.y=Math.PI/2+s*.5;bow.add(lp);}
      bow.position.set(sx+DX[k]*(L+.15),.95,sz+DZ[k]*(L+.15));bow.rotation.y=a;scene.add(bow);heightCollider(TX[k]+RX[k]*G0.lat,TZ[k]+RZ[k]*G0.lat,5,.2);}}}

// ---------------------------------------------------------------- per-rider shortcut logic
// is this rider on the shortcut? (sets r.onSC / r.scS; progress maps onto the main track while they are)
function scTrack(r,lat){if(!SC)return false;const p=r.S.pos,L=scLocate(p.x,p.z,r.onSC?r.scI:null);
  if(r.onSC){if(L.s>=SC.L-1.5||Math.abs(L.lat)>SC.hw+(r.S.air?6:4.5)){r.onSC=false;r.scI=null;return false;}r.scI=L.i;r.scS=L.s;return true;}
  if(Math.abs(L.lat)<SC.hw+1&&L.s>2.5&&L.s<16&&Math.abs(lat)>TW/2-.4&&kd(r.idx,SC.k0)<16){r.onSC=true;r.scI=L.i;r.scS=L.s;
    if(r.isPlayer&&!r.auto){pop(SC.name+'!','#7cff4a');statShortcut();}return true;}
  return false;}
function scIdx(r){return(SC.k0+Math.round(r.scS/SC.L*SC.span))%Ns;}
// fell in / smacked the causeway / went through the ice
function scFail(r,word){if(r.S.bailing)return;const p=r.root.position.clone();bail(r);r.sunk=true;r.S.bailT=1.2;r.iceT=0;r.scGo=false;
  if(r.rag)for(const bd of r.rag.bodies)bd.collisionFilterMask&=~G_GROUND;r.cb.collisionFilterMask&=~G_GROUND;
  const nv=near(r);
  if(SC.kind!=='chasm'){for(let i=0;i<3;i++)dust(_v4.set(p.x,.15,p.z),7,1.3,2,SC.kind==='ice'?'#f2fbff':'#cfe8ff');noise(.55,.4*nv,'lowpass',1300);tone(320,70,.45,'sine',.18*nv);}
  else{tone(700,120,1.1,'sine',.14*nv,0,30);noise(.3,.2*nv,'lowpass',300,.8);}
  if(r.isPlayer)pop(word,'#2ee6ff');else if(nv>.05)pop(r.name+' '+word,'#7cff4a');}
function scHazard(r,dt){if(!SC||r.S.bailing||r.remote)return;const S=r.S,p=r.cb.position;
  if(!scInPit(p.x,p.z)){r.iceT=Math.max(0,(r.iceT||0)-dt);return;}
  const onGround=S.gnd&&heightAt(p.x,p.z)<.05;
  if(SC.kind==='ice'){if(!onGround)return;const sp=Math.abs(S.speed);
    if(sp<7.5){r.iceT=(r.iceT||0)+dt*(1.7-sp/7.5);if(R()<dt*8)crack(p,r);if(r.isPlayer&&R()<dt*6)noise(.05,.18,'highpass',3200);}else r.iceT=Math.max(0,(r.iceT||0)-dt*.4);
    if(r.iceT>.6)scFail(r,'THROUGH THE ICE!');return;}
  if(onGround)scFail(r,SC.kind==='pond'?'SPLASH!':'INTO THE ABYSS!');}
function crack(p,r){const c=CRACKS.find(x=>x.l<=0)||CRACKS[0];if(!c)return;c.l=6;c.m.visible=true;c.m.position.set(p.x+(R()-.5)*.6,.07,p.z+(R()-.5)*.6);c.m.rotation.y=R()*6;c.m.scale.setScalar(.6+R()*.8);}
// in the air over the causeway gap and too low to make the far side = face-plant into the stone
function scWall(r){if(!SC||SC.kind!=='chasm'||!r.onSC||r.remote)return false;const S=r.S,b=r.cb;
  if(Math.abs(r.scS-SC.sc)>8)return false;const fx=Math.sin(S.yaw),fz=Math.cos(S.yaw),hf=heightAt(b.position.x+fx*.7,b.position.z+fz*.7),bottom=b.position.y-COMY;
  if(hf>.5&&hf-bottom>.35&&b.velocity.y<1){scFail(r,'SMACK!');return true;}return false;}
// pads: a short shove whenever you roll over one
function padTick(r,dt){if(!PADS.length)return;r.padCd=Math.max(0,(r.padCd||0)-dt);if(r.padCd>0||!r.S.grounded||r.S.bailing||r.onSC)return;
  for(const P of PADS)if(r.idx>=P.k0&&r.idx<=P.k1&&r.lat>=P.l0&&r.lat<=P.l1){r.padCd=.8;giveBoost(r,.9,1000);if(r.isPlayer)pop('BOOST PAD!','#ffe14a');return;}}
function featuresTick(dt){for(const c of CRACKS){if(c.l<=0)continue;c.l-=dt;if(c.l<=0)c.m.visible=false;else c.m.material.uniforms.opacity.value=Math.min(1,c.l);}
  for(const r of racers){if(!r.remote)padTick(r,dt);}}
