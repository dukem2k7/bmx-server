'use strict';
// ================= map themes + world helpers (br_meadow / br_aztec / br_christmas)
const HZK=MD.hz?Math.round(MD.hz.f*Ns)%Ns:-9999;
const kd=(a,b)=>Math.abs((((a-b)%Ns)+Ns+Ns/2)%Ns-Ns/2);
const nearHz=(k,d)=>!!MD.hz&&kd(k,HZK)<d;
const HAZ=[],ZONES=[],MAPFX=[],BLOCK=[];let SNOWFX=null;
const blocked=(x,z,pad=0)=>BLOCK.some(b=>(x-b.x)**2+(z-b.z)**2<(b.r+pad)**2);
const CROSS=[];for(let k=0;k<Ns;k++){let c=false;for(let j=0;j<Ns;j+=2){if(kd(j,k)<30)continue;if((TX[j]-TX[k])**2+(TZ[j]-TZ[k])**2<(TW*1.4)**2){c=true;break;}}CROSS.push(c);}
for(const z of MD.zones)ZONES.push({k0:Math.round(z.f0*Ns),k1:Math.round(z.f1*Ns),l0:z.l0,l1:z.l1,t:z.t});
function surfAt(r){if(ARENA)return fySurf(r.S.pos.x,r.S.pos.z);if(r.onSC)return SC.kind==='ice'&&scInPit(r.S.pos.x,r.S.pos.z)?'ice':null;if(r.lat===undefined)return null;for(const z of ZONES)if(r.idx>=z.k0&&r.idx<=z.k1&&r.lat>=z.l0&&r.lat<=z.l1)return z.t;return null;}
let DUSTC="#c9a77c",OFFC="#7fae55",DUSTA=1;
const tGlow=tex(32,32,g=>{const gr=g.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.3,'rgba(255,255,255,.6)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,32,32);},true);
function glow(c,s,o=.85){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tGlow,color:c,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false}));sp.scale.setScalar(s);return sp;}
const unlitM=c=>vmat({color:c,unlit:true});
const atK=(k,lat,y=0)=>{k=((k%Ns)+Ns)%Ns;return new V3(TX[k]+RX[k]*lat,y,TZ[k]+RZ[k]*lat);};
const yawAt=k=>{k=((k%Ns)+Ns)%Ns;return Math.atan2(DX[k],DZ[k]);};
function bandGeo(k0,k1,l0,l1,y,vs,skip){const gb=new GB();for(let k=k0;k<k1;k++){const a=((k%Ns)+Ns)%Ns,b=(a+1)%Ns;if(skip&&skip(a))continue;
  gb.quad([TX[a]+RX[a]*l0,y,TZ[a]+RZ[a]*l0],[TX[a]+RX[a]*l1,y,TZ[a]+RZ[a]*l1],[TX[b]+RX[b]*l1,y,TZ[b]+RZ[b]*l1],[TX[b]+RX[b]*l0,y,TZ[b]+RZ[b]*l0],[0,k/vs],[1,k/vs],[1,(k+1)/vs],[0,(k+1)/vs]);}return gb.geo();}
function placeM(m,p,yaw=0,s=1){m.position.copy(p);m.rotation.y=yaw;if(s!==1)m.scale.setScalar(s);scene.add(m);return m;}
function boxUV(w,h,d,t=4){const g=new THREE.BoxGeometry(w,h,d);const u=g.attributes.uv;
  for(let f=0;f<6;f++){const fw=f<2?d:w,fh=f===2||f===3?d:h;for(let v=0;v<4;v++){const i=f*4+v;u.setXY(i,u.getX(i)*fw/t,u.getY(i)*fh/t);}}return g;}
function stripes(a,b,n=4){return tex(16,64,(g,w,h)=>{g.fillStyle=a;g.fillRect(0,0,w,h);g.fillStyle=b;for(let i=-2;i<n*2;i++){g.beginPath();const y=i*h/n;g.moveTo(0,y);g.lineTo(w,y-8);g.lineTo(w,y+h/(n*2)-8);g.lineTo(0,y+h/(n*2));g.closePath();g.fill();}});}
function boardTex(bg,draw){return tex(256,64,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);draw(g,w,h);},true);}
function boardText(g,text,fill,stroke,size=34){g.font='italic bold '+size+'px "Trebuchet MS",Tahoma,sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=7;g.strokeStyle=stroke;g.strokeText(text,128,34,230);g.fillStyle=fill;g.fillText(text,128,34,230);}
function flake(g,x,y,s,c){g.strokeStyle=c;g.lineWidth=1.5;g.beginPath();for(let i=0;i<3;i++){const a=i*Math.PI/3;g.moveTo(x-Math.cos(a)*s,y-Math.sin(a)*s);g.lineTo(x+Math.cos(a)*s,y+Math.sin(a)*s);}g.stroke();}
// crossed-quad billboards (the classic budget-game tree)
const crossGeo=(w,h)=>{const g=new THREE.BufferGeometry(),p=[],u=[],ix=[];for(let k=0;k<2;k++){const a=k*Math.PI/2,c=Math.cos(a)*w/2,s=Math.sin(a)*w/2,q=k*4;p.push(-c,0,-s,c,0,s,c,h,s,-c,h,-s);u.push(0,0,1,0,1,1,0,1);ix.push(q,q+1,q+2,q,q+2,q+3);}
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();return g;};
function scatter(n,minD,maxR,test){const pts=[];let guard=0;while(pts.length<n&&guard++<n*60){const x=(R()*2-1)*maxR,z=(R()*2-1)*maxR;const d=minTrackDist(x,z);if(d<minD||Math.hypot(x-TX[0],z-TZ[0])<22||blocked(x,z))continue;if(test&&!test(x,z,d))continue;pts.push([x,z]);}return pts;}
function billboards(map,tint,pts,w,h,smin,smax,trunk){const n=pts.length;if(!n)return;
  const crown=new THREE.InstancedMesh(crossGeo(w,h),new THREE.MeshBasicMaterial({map,alphaTest:.45,side:DS,color:tint}),n),tr=trunk?new THREE.InstancedMesh(new THREE.CylinderGeometry(.18,.26,1.6,6),lam(new THREE.Color(trunk).lerp(new THREE.Color('#ffffff'),.55),{map:img('bark')}),n):null;
  const o=new THREE.Object3D();pts.forEach(([x,z],i)=>{const s=smin+R()*(smax-smin);o.rotation.set(0,R()*6,0);o.scale.set(s,s,s);
    if(tr){o.position.set(x,.8*s,z);o.updateMatrix();tr.setMatrixAt(i,o.matrix);}o.position.set(x,(trunk?1.1:0)*s,z);o.updateMatrix();crown.setMatrixAt(i,o.matrix);});
  scene.add(crown);if(tr)scene.add(tr);}
// 3D pine trees built from branch cards round a bark trunk (one shared mesh, instanced)
let PINEG=null;
function pineGeo(){if(PINEG)return PINEG;const gb=new GB(),L=10;
  for(let i=0;i<L;i++){const y=.9+i*.66,len=2.7*(1-i/L)+.5,n=i<L-1?9:6,droop=len*.32,w=len*.95;
    for(let j=0;j<n;j++){const a=j/n*Math.PI*2+i*.9,dx=Math.sin(a),dz=Math.cos(a),px=dz,pz=-dx,bx=dx*.1,bz=dz*.1,tx=dx*len,tz=dz*len;
      gb.quad([bx-px*w*.2,y+.05,bz-pz*w*.2],[tx-px*w/2,y-droop,tz-pz*w/2],[tx+px*w/2,y-droop+.06,tz+pz*w/2],[bx+px*w*.2,y+.05,bz+pz*w*.2],[0,.3],[1,0],[1,1],[0,.7]);}}
  for(let j=0;j<4;j++){const a=j/4*Math.PI,dx=Math.sin(a)*.7,dz=Math.cos(a)*.7;gb.quad([-dx,6.6,-dz],[dx,6.6,dz],[dx*.15,8.1,dz*.15],[-dx*.15,8.1,-dz*.15],[0,1],[0,0],[1,.4],[1,.6]);}
  return PINEG=gb.geo();}
function pines(pts,smin,smax){const n=pts.length;if(!n)return;const bt=img('pinebranch');bt.wrapS=bt.wrapT=THREE.ClampToEdgeWrapping;bt.minFilter=THREE.LinearFilter;bt.generateMipmaps=false;   // no mipmaps: the needles stay full from far away
  const br=new THREE.InstancedMesh(pineGeo(),vmat({map:bt,alphaTest:.3,side:DS,color:'#e4f2e4'}),n),tk=new THREE.InstancedMesh(new THREE.CylinderGeometry(.12,.32,7.4,6).translate(0,3.7,0),lam('#e8ddd4',{map:img('bark')}),n),o=new THREE.Object3D();
  pts.forEach(([x,z],i)=>{const s=smin+R()*(smax-smin);o.position.set(x,0,z);o.rotation.set(0,R()*6,0);o.scale.set(s,s,s);o.updateMatrix();br.setMatrixAt(i,o.matrix);tk.setMatrixAt(i,o.matrix);});
  scene.add(br,tk);}
// glitter on the snow
function snowGlitter(){const t=img('sparkle'),g=new THREE.PlaneGeometry(700,700).rotateX(-Math.PI/2),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*90,uv.getY(i)*90);
  const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.8,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}));m.position.y=ARENA?.01:.004;m.renderOrder=1;scene.add(m);
  MAPFX.push(()=>{m.material.opacity=.6+Math.sin(clock*1.7)*.2;});}
function instancedTo(parent,geo,mat,list,colors){const m=new THREE.InstancedMesh(geo,mat,list.length);list.forEach((mx,i)=>{m.setMatrixAt(i,mx);if(colors)m.setColorAt(i,new THREE.Color(colors[i%colors.length]));});parent.add(m);return m;}
function instanced(geo,mat,list,colors){return instancedTo(scene,geo,mat,list,colors);}
const mx4=(x,y,z,ry=0,s=1,rx=0,rz=0)=>{_o3.position.set(x,y,z);_o3.rotation.set(rx,ry,rz);_o3.scale.setScalar(s);_o3.updateMatrix();return _o3.matrix.clone();};

// ---------------------------------------------------------------- themes
function themeMeadow(){
  const T={ground:lam('#b2e276',{map:img('grass')}),track:mDirt,verge:lam('#d0e49a',{map:img('rough'),side:DS,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),curb:tCurb,
    walls:[['green','bmxMertra','#fff27a'],['red','RAD JUICE','#ffffff'],['green','PEDAL POWER','#ffffff'],['red','TRIKE CO.','#ffe14a']].map(a=>lam('#fff',{map:bannerTex(...a),side:DS})),
    post:ph('#eeeef4',80,'#ffffff')};
  T.arch=()=>{const a0=yawAt(0),arch=new THREE.Group();arch.position.set(TX[0],0,TZ[0]);arch.rotation.y=a0;
    const pm=lam('#e0302c');for(const s of[-1,1])arch.add(tube(new V3(s*(TW/2+.7),0,0),new V3(s*(TW/2+.7),4.6,0),.16,pm,6));
    const mt=lam('#fff',{map:bannerTex('red','bmxMertra','#fff27a')});const bn=new THREE.Mesh(new THREE.BoxGeometry(TW+2,1.4,.25),[pm,pm,pm,pm,mt,mt]);bn.position.y=4.2;arch.add(bn);scene.add(arch);};
  T.barrier={geo:new THREE.BoxGeometry(.8,.7,1.5),mat:lam('#fff',{map:tStraw}),half:[.4,.35,.75],mass:18};
  T.knock={make:()=>{const m=new THREE.Mesh(new THREE.ConeGeometry(.2,.55,7),lam('#ff6a1a'));const band=new THREE.Mesh(new THREE.CylinderGeometry(.115,.135,.08,7),lam('#ffffff'));band.position.y=.02;m.add(band);return m;},
    shape:()=>new CANNON.Cylinder(.03,.2,.55,8),y:.276,mass:1.2};
  T.knockPts=()=>{const p=[];for(let a=0;a<Math.PI*2;a+=Math.PI/10){const x=Math.cos(a)*8.5,z=Math.sin(a)*8.5;if(minTrackDist(x,z)>TW/2+1.2)p.push([x,z]);}return p;};
  T.decor=()=>{const tTree=img('tree');tTree.wrapS=tTree.wrapT=THREE.ClampToEdgeWrapping;
    billboards(tTree,'#d6dacb',scatter(150,11,120),6,6,.8,1.4,'#6b4a2e');
    for(let k=0;k<16;k++){const a=k/16*Math.PI*2+R()*.2,r=165+R()*40,w=14+R()*16,h=10+R()*24,d=14+R()*10;
      const m=new THREE.Mesh(boxUV(w,h,d,6),lam(new THREE.Color().setHSL(.55+R()*.5,.15+R()*.2,.62+R()*.15),{map:tWin}));m.position.set(Math.cos(a)*r,h/2,Math.sin(a)*r);m.rotation.y=-a;scene.add(m);}
    for(let k=0;k<10;k++){const a=k/10*Math.PI*2+R(),r=215+R()*30,m=new THREE.Mesh(new THREE.ConeGeometry(50+R()*40,25+R()*30,7),lam(new THREE.Color().setHSL(.3+R()*.05,.35,.38)));m.position.set(Math.cos(a)*r,0,Math.sin(a)*r);scene.add(m);}};
  return T;}

function themeAztec(){
  DUSTC='#c78a62';OFFC='#5d8a3c';
  const tClay=tex(64,64,(g,w,h)=>{g.fillStyle='#b8704a';g.fillRect(0,0,w,h);speck(g,w,h,1100,['#a8603c','#c98058','#9a5434','#d4936a','#8a4a2c']);
    for(const x of[18,23,41,46])for(let y=0;y<h;y++){g.fillStyle=`rgba(80,35,15,${.16+R()*.12})`;g.fillRect(x+((R()*2)|0),y,2,1);}
    for(let i=0;i<12;i++){g.fillStyle='rgba(255,230,200,.16)';g.fillRect(R()*w|0,R()*h|0,2,2);}});
  const tStoneW=tex(64,64,(g,w,h)=>{g.fillStyle='#a69d84';g.fillRect(0,0,w,h);speck(g,w,h,900,['#998f77','#b5ac93','#8a826c','#c0b79e']);
    g.fillStyle='rgba(48,42,32,.55)';for(let y=0;y<h;y+=16){g.fillRect(0,y,w,2);const o=(y/16)%2?16:0;for(let x=o;x<w;x+=32)g.fillRect(x,y,2,16);}
    for(let i=0;i<50;i++){g.fillStyle=`rgba(${60+R()*30|0},${105+R()*45|0},${40+R()*20|0},${.25+R()*.35})`;g.fillRect(R()*w|0,R()*h|0,2+R()*5|0,1+R()*2|0);}});
  const tSlab=tex(64,64,(g,w,h)=>{g.fillStyle='#b3a88c';g.fillRect(0,0,w,h);speck(g,w,h,800,['#a49a7e','#c2b89c','#978e74']);g.fillStyle='rgba(50,44,34,.5)';for(let y=0;y<h;y+=21)g.fillRect(0,y,w,2);g.fillRect(31,0,2,h);
    for(let i=0;i<30;i++){g.fillStyle=`rgba(70,${110+R()*40|0},50,.35)`;g.fillRect(R()*w|0,R()*h|0,3,2);}});
  const glyphWall=(base,paint,seed)=>{const r=rng(seed);return tex(256,64,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);
    for(let i=0;i<1600;i++){const v=r()<.5?0:255;g.fillStyle=`rgba(${v},${v},${v},.07)`;g.fillRect(r()*w|0,r()*h|0,2,2);}
    g.fillStyle='rgba(30,26,18,.55)';g.fillRect(0,6,w,3);g.fillRect(0,55,w,3);
    const fret=(dx,dy,c,lw)=>{g.strokeStyle=c;g.lineWidth=lw;g.beginPath();for(let x=0;x<w;x+=32){g.moveTo(x+3+dx,47+dy);g.lineTo(x+3+dx,16+dy);g.lineTo(x+27+dx,16+dy);g.lineTo(x+27+dx,40+dy);g.lineTo(x+12+dx,40+dy);g.lineTo(x+12+dx,27+dy);g.lineTo(x+20+dx,27+dy);}g.stroke();};
    fret(1,1,'rgba(255,245,220,.35)',4);fret(0,0,'rgba(28,24,16,.8)',4);fret(0,0,paint,1.5);
    for(let i=0;i<22;i++){const x=r()*w;g.fillStyle=`rgba(${50+r()*30|0},${110+r()*50|0},${40+r()*20|0},.8)`;g.fillRect(x,0,3+r()*6,6+r()*14);}},true);};
  const T={ground:lam('#8cc45f',{map:img('grass')}),track:lam('#fff',{map:tClay,side:DS}),
    verge:lam('#a6c068',{map:img('rough'),side:DS,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),
    curb:tex(4,16,g=>{for(let i=0;i<4;i++){g.fillStyle=i%2?'#efe0b8':'#22a58c';g.fillRect(0,i*4,4,4);}}),
    walls:[lam('#fff',{map:glyphWall('#9c9378','rgba(40,190,170,.9)',3),side:DS}),lam('#fff',{map:glyphWall('#a39276','rgba(220,70,40,.85)',5),side:DS}),
      lam('#fff',{map:bannerTex('green','bmxMertra','#ffe14a'),side:DS}),lam('#fff',{map:glyphWall('#958e78','rgba(240,190,40,.9)',9),side:DS})],
    post:lam('#5a3d24')};
  T.rampTop=lam('#fff',{map:tSlab,side:DS});T.rampSide=lam('#fff',{map:tStoneW,side:DS});T.lip=ph('#e8b830',100,'#ffffff');
  T.stone=lam('#fff',{map:tStoneW});
  const fire=(p,s=1)=>{const a=glow('#ff9a2a',1.3*s,.95),b=glow('#ffe080',.7*s,.95);a.position.copy(p);b.position.copy(p).y+=.1*s;scene.add(a,b);const ph0=R()*9;
    MAPFX.push(()=>{const f=.8+Math.sin(clock*17+ph0)*.12+Math.sin(clock*7.3+ph0)*.1;a.scale.setScalar(1.3*s*f);b.scale.setScalar(.7*s*(1.9-f));a.position.y=p.y+Math.sin(clock*11+ph0)*.04;});};
  T.fire=fire;
  T.arch=()=>{const a0=yawAt(0),g=new THREE.Group();g.position.set(TX[0],0,TZ[0]);g.rotation.y=a0;
    for(const s of[-1,1]){const p=new THREE.Mesh(boxUV(1.3,5,1.3,2),T.stone);p.position.set(s*(TW/2+1),2.5,0);g.add(p);
      const cap=new THREE.Mesh(boxUV(1.7,.4,1.7,2),T.stone);cap.position.set(s*(TW/2+1),5.2,0);g.add(cap);}
    const lin=new THREE.Mesh(boxUV(TW+4,1.3,1.4,2),T.stone);lin.position.y=6;g.add(lin);
    const mt=lam('#fff',{map:bannerTex('green','bmxMertra','#ffe14a')});const bn=new THREE.Mesh(new THREE.BoxGeometry(TW,1,.1),[mt,mt,mt,mt,mt,mt]);bn.position.set(0,6,.72);g.add(bn);
    const bn2=bn.clone();bn2.position.z=-.72;g.add(bn2);scene.add(g);
    for(const s of[-1,1]){const p=new V3(s*(TW/2+1),7.1,0).applyAxisAngle(UP,a0).add(new V3(TX[0],0,TZ[0]));
      const bowl=new THREE.Mesh(new THREE.CylinderGeometry(.45,.25,.4,7),T.stone);bowl.position.copy(p).y-=.35;scene.add(bowl);fire(p,1.4);}};
  T.barrier={geo:boxUV(.9,.8,1.4,1.4),mat:lam('#fff',{map:tex(64,64,(g,w,h)=>{g.fillStyle='#a49b82';g.fillRect(0,0,w,h);speck(g,w,h,700,['#958c74','#b4ab92']);
      g.strokeStyle='rgba(35,30,22,.75)';g.lineWidth=3;g.strokeRect(8,8,48,48);g.beginPath();g.arc(32,30,10,0,7);g.moveTo(22,46);g.lineTo(42,46);g.stroke();g.fillStyle='rgba(35,30,22,.75)';g.fillRect(27,26,3,3);g.fillRect(35,26,3,3);
      g.fillStyle='rgba(60,120,50,.5)';for(let i=0;i<14;i++)g.fillRect(R()*w|0,0,3,4+R()*10|0);})}),half:[.45,.4,.7],mass:40};
  const tPot=tex(64,32,(g,w,h)=>{g.fillStyle='#c4683a';g.fillRect(0,0,w,h);speck(g,w,h,250,['#b45a30','#d07848']);g.fillStyle='#2a1a10';g.fillRect(0,12,w,2);g.fillRect(0,20,w,2);
    g.strokeStyle='#2a1a10';g.lineWidth=2;g.beginPath();for(let x=0;x<w;x+=8){g.moveTo(x,19);g.lineTo(x+4,15);g.lineTo(x+8,19);}g.stroke();g.fillStyle='#e8d6a8';for(let x=2;x<w;x+=8)g.fillRect(x,6,3,3);});
  const potGeo=new THREE.LatheGeometry([[0,0],[.13,0],[.2,.1],[.23,.28],[.18,.46],[.1,.55],[.12,.62]].map(([x,y])=>new THREE.Vector2(x,y-.31)),9),potM=lam('#fff',{map:tPot});
  T.knock={make:()=>new THREE.Mesh(potGeo,potM),shape:()=>new CANNON.Cylinder(.14,.2,.62,8),y:.311,mass:1.6};
  T.knockPts=()=>{const p=[];for(const z of ZONES)for(const t of[0,.5,1]){const k=Math.round(z.k0+(z.k1-z.k0)*t);for(const s of[-1,1])p.push([TX[k]+RX[k]*s*(TW/2+1.3),TZ[k]+RZ[k]*s*(TW/2+1.3)]);}return p;};
  T.decor=()=>{
    // the temple: a stepped pyramid with a staircase and a shrine on top
    const PX=2,PZ=0;BLOCK.push({x:PX,z:PZ,r:30});
    const py=new THREE.Group();py.position.set(PX,0,PZ);
    for(let i=0;i<5;i++){const s=34-6*i,m=new THREE.Mesh(boxUV(s,4,s,4),T.stone);m.position.y=2+4*i;py.add(m);
      const trim=new THREE.Mesh(new THREE.BoxGeometry(s+.3,.35,s+.3),lam('#c9a24a'));trim.position.y=4*i+3.9;py.add(trim);}
    const stTex=tex(32,32,(g,w,h)=>{g.fillStyle='#b0a68a';g.fillRect(0,0,w,h);speck(g,w,h,200,['#a0967a','#c0b69a']);for(let y=0;y<h;y+=8){g.fillStyle='rgba(40,34,24,.6)';g.fillRect(0,y,w,2);g.fillStyle='rgba(255,250,230,.25)';g.fillRect(0,y+2,w,1);}});
    stTex.repeat.set(1,9);const sl=Math.hypot(15,20),stairs=new THREE.Mesh(new THREE.BoxGeometry(7,.6,sl),lam('#fff',{map:stTex}));stairs.position.set(0,10,-17+7.5-.2);stairs.rotation.x=Math.atan2(20,15);py.add(stairs);
    for(const s of[-1,1]){const rail=new THREE.Mesh(boxUV(.8,1.2,sl,2),T.stone);rail.position.set(s*3.9,10.4,-9.7);rail.rotation.x=Math.atan2(20,15);py.add(rail);}
    const shrine=new THREE.Mesh(boxUV(8,5,8,3),T.stone);shrine.position.y=22.5;py.add(shrine);
    const roof=new THREE.Mesh(new THREE.BoxGeometry(9,1,9),lam('#2fa58c'));roof.position.y=25.5;py.add(roof);const roof2=new THREE.Mesh(new THREE.BoxGeometry(6.5,1,6.5),lam('#e0b840'));roof2.position.y=26.5;py.add(roof2);
    const door=new THREE.Mesh(new THREE.PlaneGeometry(2.4,3.2),lam('#140c06'));door.position.set(0,21.6,-4.02);door.rotation.y=Math.PI;py.add(door);
    scene.add(py);for(const s of[-1,1])fire(new V3(PX+s*2.4,23.4,PZ-4.6),1.2);
    // stone heads watching the track
    const headM=T.stone,dark=lam('#1a140c');
    const head=(p,yaw)=>{const g=new THREE.Group();const b=new THREE.Mesh(boxUV(1.9,2.2,1.8,2),headM);b.position.y=1.1;g.add(b);const cap=new THREE.Mesh(boxUV(2.15,.7,2.05,2),headM);cap.position.y=2.25;g.add(cap);
      const nose=new THREE.Mesh(new THREE.BoxGeometry(.45,.65,.4),headM);nose.position.set(0,1.15,.98);g.add(nose);const lip=new THREE.Mesh(new THREE.BoxGeometry(1,.26,.25),headM);lip.position.set(0,.55,.95);g.add(lip);
      for(const s of[-1,1]){const e=new THREE.Mesh(new THREE.BoxGeometry(.38,.16,.05),dark);e.position.set(s*.45,1.55,.92);g.add(e);const ear=new THREE.Mesh(new THREE.BoxGeometry(.3,.9,.6),headM);ear.position.set(s*1.05,1.2,0);g.add(ear);}
      placeM(g,p,yaw,1.6);};
    for(const [f,s] of[[.17,1],[.39,-1],[.6,1],[.93,-1]]){const k=Math.round(f*Ns);const p=atK(k,s*(TW/2+6.5));if(blocked(p.x,p.z))continue;head(p,yawAt(k)+(s>0?-Math.PI/2:Math.PI/2));BLOCK.push({x:p.x,z:p.z,r:3});}
    // torches along the course
    for(let k=6;k<Ns;k+=26){if(nearHz(k,8))continue;const s=(k/26|0)%2?1:-1,p=atK(k,s*(TW/2+4.1));if(blocked(p.x,p.z))continue;
      scene.add(tube(p,p.clone().setY(2.3),.07,lam('#4a321c'),5));const bowl=new THREE.Mesh(new THREE.CylinderGeometry(.3,.15,.3,7),T.stone);bowl.position.copy(p).y=2.4;scene.add(bowl);fire(p.clone().setY(2.75),1);}
    // ruins: broken columns and fallen drums
    const colG=new THREE.CylinderGeometry(.7,.75,1,9),colL=[];
    for(const [x,z] of scatter(26,12,110)){const h=1.5+R()*5;colL.push(mx4(x,h/2,z,R()*6,1));colL[colL.length-1].scale(new V3(1,h,1));
      if(R()<.5){const a=R()*6;colL.push(mx4(x+Math.cos(a)*2.4,.7,z+Math.sin(a)*2.4,a,1,0,Math.PI/2));colL[colL.length-1].scale(new V3(1,2+R()*2,1));}}
    instanced(colG,T.stone,colL);
    // palms
    const tFrond=tex(32,128,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='#3d6e22';g.lineWidth=2;g.beginPath();g.moveTo(16,0);g.lineTo(16,h);g.stroke();
      for(let y=4;y<h-4;y+=4){const l=13*Math.sin(Math.PI*y/h)+2;for(const s of[-1,1]){g.strokeStyle=['#4f8f2a','#5ea534','#3f7d22'][(y/4|0)%3];g.lineWidth=3;g.beginPath();g.moveTo(16,y);g.lineTo(16+s*l,y+6);g.stroke();}}},true);
    const fr=new GB();for(let i=0;i<8;i++){const a=i/8*Math.PI*2+.2,c=Math.cos(a),s=Math.sin(a),pts=[[0,0],[1.4,.35],[2.6,.1],[3.5,-.7]],wv=.55;
      for(let j=0;j<3;j++){const [r0,y0]=pts[j],[r1,y1]=pts[j+1];const P=(r,y,o)=>[c*r-s*o,y,s*r+c*o];
        fr.quad(P(r0,y0,-wv),P(r0,y0,wv),P(r1,y1,wv),P(r1,y1,-wv),[0,j/3],[1,j/3],[1,(j+1)/3],[0,(j+1)/3]);}}
    const frGeo=fr.geo();frGeo.translate(.6,6.4,0);
    const trunkGeo=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V3(0,0,0),new V3(.15,2.2,0),new V3(.45,4.4,0),new V3(.6,6.4,0)]),6,.2,6,false);
    const tBark=tex(16,32,(g,w,h)=>{g.fillStyle='#8a6a44';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=4){g.fillStyle='#5e4428';g.fillRect(0,y,w,1);g.fillStyle='#a8865a';g.fillRect(0,y+1,w,1);}});tBark.repeat.set(1,6);
    const palmL=scatter(60,9,120).map(([x,z])=>mx4(x,0,z,R()*6,.8+R()*.6));
    instanced(trunkGeo,lam('#fff',{map:tBark}),palmL);instanced(frGeo,vmat({map:tFrond,alphaTest:.5,side:DS,color:'#ffffff'}),palmL);
    // jungle trees + ferns
    const tTree=img('tree');tTree.wrapS=tTree.wrapT=THREE.ClampToEdgeWrapping;
    billboards(tTree,'#a9d88a',scatter(140,12,125),6,6,1.1,2.1,'#5a3a22');
    const tFern=tex(64,64,(g,w,h)=>{g.clearRect(0,0,w,h);for(let i=0;i<9;i++){const a=-Math.PI*.95+i*Math.PI*.95/8;g.strokeStyle=['#3f7d22','#4f8f2a','#5ea534'][i%3];g.lineWidth=4;g.beginPath();g.moveTo(32,64);
      g.quadraticCurveTo(32+Math.cos(a)*20,64+Math.sin(a)*44,32+Math.cos(a)*30,64+Math.sin(a)*40+14);g.stroke();}},true);
    billboards(tFern,'#ffffff',scatter(160,TW/2+4.2,110,(x,z,d)=>d<30),2.2,1.6,.7,1.3,null);
    // misty jungle mountains and karst towers
    for(let k=0;k<12;k++){const a=k/12*Math.PI*2+R()*.3,r=200+R()*40,m=new THREE.Mesh(new THREE.ConeGeometry(45+R()*35,40+R()*40,8),lam(new THREE.Color().setHSL(.3+R()*.04,.4,.3+R()*.06)));m.position.set(Math.cos(a)*r,0,Math.sin(a)*r);scene.add(m);}
    for(let k=0;k<9;k++){const a=R()*Math.PI*2,r=150+R()*30,h=30+R()*35,m=new THREE.Mesh(new THREE.CylinderGeometry(6+R()*4,10+R()*5,h,7),lam(new THREE.Color().setHSL(.28,.3,.36)));m.position.set(Math.cos(a)*r,h/2,Math.sin(a)*r);scene.add(m);}
    for(const [x,z,s] of[[-150,120,1],[170,-90,.8]]){for(let i=0;i<4;i++){const m=new THREE.Mesh(new THREE.BoxGeometry((26-6*i)*s,4*s,(26-6*i)*s),lam('#8d8a70'));m.position.set(x,(2+4*i)*s,z);scene.add(m);}}};
  return T;}

function themeChristmas(){
  DUSTC='#e6eefa';OFFC='#ffffff';DUSTA=.38;
  const tSnow=img('snow');
  const tPacked=tex(64,64,(g,w,h)=>{g.fillStyle='#c7cfdb';g.fillRect(0,0,w,h);speck(g,w,h,1100,['#b6bfcd','#d4dbe5','#adb7c6','#dfe5ee']);
    for(const x of[17,23,40,46])for(let y=0;y<h;y++){g.fillStyle=`rgba(80,90,115,${.16+R()*.14})`;g.fillRect(x+((R()*2)|0),y,3,1);}
    for(let i=0;i<30;i++){g.fillStyle='rgba(140,120,100,.22)';g.fillRect(R()*w|0,R()*h|0,2,1);}for(let i=0;i<14;i++){g.fillStyle='rgba(255,255,255,.7)';g.fillRect(R()*w|0,R()*h|0,2,2);}});
  const candy=stripes('#ffffff','#d8222a',4);candy.repeat.set(1,3);
  const T={ground:lam('#ffffff',{map:tSnow}),track:lam('#fff',{map:tPacked,side:DS}),
    verge:lam('#e8eef8',{map:tSnow,side:DS,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),curb:tCurb,
    walls:[lam('#fff',{map:bannerTex('red','bmxMertra','#ffe14a'),side:DS}),
      lam('#fff',{map:boardTex('#ffffff',(g,w,h)=>{g.fillStyle='#d8222a';for(let x=-64;x<w+64;x+=28){g.beginPath();g.moveTo(x,0);g.lineTo(x+14,0);g.lineTo(x-18,h);g.lineTo(x-32,h);g.closePath();g.fill();}boardText(g,'JINGLE JUICE','#ffffff','#126b34');}),side:DS}),
      lam('#fff',{map:bannerTex('green','SNOW CO.','#ffffff'),side:DS}),
      lam('#fff',{map:boardTex('#9fd0f4',(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#c6e6ff');gr.addColorStop(1,'#6fa8e0');g.fillStyle=gr;g.fillRect(0,0,w,h);for(let i=0;i<16;i++)flake(g,R()*w,R()*h,3+R()*5,'rgba(255,255,255,.85)');boardText(g,'NORTH POLE BMX','#ffffff','#1d3f8a',30);}),side:DS})],
    post:lam('#fff',{map:candy})};
  T.rampTop=lam('#fff',{map:tSnow,side:DS});
  T.rampSide=lam('#fff',{map:tex(64,64,(g,w,h)=>{g.fillStyle='#8a5a34';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=8){g.fillStyle='#6a4226';g.fillRect(0,y,w,2);g.fillStyle='#a87448';g.fillRect(0,y+2,w,1);}g.fillStyle='#f4f8fd';g.fillRect(0,0,w,7);for(let x=0;x<w;x+=6)g.fillRect(x,7,4,2+R()*5|0);}),side:DS});
  T.lip=ph('#bfe6ff',110,'#ffffff');
  const bulbCols=['#ff3030','#30ff60','#ffd030','#40a0ff','#ff60e0'];
  const lights=[];
  T.wallExtra=(ax,az,bx,bz)=>{const cap=T.capGB||(T.capGB=new GB()),dx=bx-ax,dz=bz-az,l=Math.hypot(dx,dz),nx=-dz/l*.16,nz=dx/l*.16;
    cap.quad([ax-nx,1.06,az-nz],[ax+nx,1.06,az+nz],[bx+nx,1.06,bz+nz],[bx-nx,1.06,bz-nz],[0,0],[1,0],[1,1],[0,1]);
    cap.quad([ax-nx,1.06,az-nz],[bx-nx,1.06,bz-nz],[bx-nx*1.2,1.16,bz-nz*1.2],[ax-nx*1.2,1.16,az-nz*1.2],[0,0],[1,0],[1,1],[0,1]);
    cap.quad([ax+nx,1.06,az+nz],[ax+nx*1.2,1.16,az+nz*1.2],[bx+nx*1.2,1.16,bz+nz*1.2],[bx+nx,1.06,bz+nz],[0,0],[1,0],[1,1],[0,1]);
    for(const t of[.25,.75])lights.push(mx4(ax+dx*t,1.0,az+dz*t,0,1));};
  T.wallsDone=()=>{if(T.capGB)scene.add(new THREE.Mesh(T.capGB.geo(),lam('#f6f9ff',{side:DS})));
    if(!lights.length)return;const lm=instanced(new THREE.SphereGeometry(.075,6,4),vmat({unlit:true}),lights,bulbCols);let tk=0;
    MAPFX.push(dt=>{tk+=dt;if(tk<.45)return;tk=0;const ph0=(clock*2.2|0)%3;for(let i=0;i<lights.length;i++){const c=new THREE.Color(bulbCols[i%bulbCols.length]);if((i+ph0)%3===0)c.multiplyScalar(.3);lm.setColorAt(i,c);}lm.instanceColor.needsUpdate=true;});};
  T.arch=()=>{const a0=yawAt(0),g=new THREE.Group();g.position.set(TX[0],0,TZ[0]);g.rotation.y=a0;const cm=lam('#fff',{map:candy});
    for(const s of[-1,1]){const path=new THREE.CatmullRomCurve3([new V3(s*(TW/2+.8),0,0),new V3(s*(TW/2+.8),4.6,0),new V3(s*(TW/2+.5),5.4,0),new V3(s*(TW/2-.4),5.3,0),new V3(s*(TW/2-.7),4.7,0)]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(path,20,.2,7,false),cm));}
    const mt=lam('#fff',{map:bannerTex('red','bmxMertra','#ffe14a')}),gm=lam('#1f7a3a');const bn=new THREE.Mesh(new THREE.BoxGeometry(TW+.6,1.3,.25),[gm,gm,gm,gm,mt,mt]);bn.position.y=4.3;g.add(bn);
    const garland=new THREE.Mesh(new THREE.TorusGeometry(.9,.18,5,12),lam('#1f7a3a'));garland.position.set(0,5.25,0);g.add(garland);const bow=new THREE.Mesh(new THREE.SphereGeometry(.22,6,4),lam('#d8222a'));bow.position.set(0,5.2,.1);g.add(bow);
    scene.add(g);};
  T.barrier={geo:new THREE.BoxGeometry(1,.9,1.1),mat:lam('#fff',{map:tex(64,64,(g,w,h)=>{g.fillStyle='#ffffff';g.fillRect(0,0,w,h);g.fillStyle='rgba(0,0,0,.12)';for(let y=4;y<h;y+=12)for(let x=(y/12%2)*6+4;x<w;x+=12)g.fillRect(x,y,4,4);
      g.fillStyle='rgba(0,0,0,.45)';g.fillRect(26,0,12,h);g.fillStyle='#fff8e8';g.fillRect(28,0,8,h);g.fillStyle='rgba(0,0,0,.45)';g.fillRect(0,26,w,12);g.fillStyle='#fff8e8';g.fillRect(0,28,w,8);})}),
    half:[.5,.45,.55],mass:12,colors:['#ff6a6a','#6ad88a','#6aa8ff','#ffd24a','#d68aff']};
  const snowM=lam('#f8fbff'),coal=lam('#151518'),carrot=lam('#ff7a1a'),scarf=lam('#d8222a'),hatM=lam('#202024');
  T.knock={make:()=>{const g=new THREE.Group();const b=new THREE.Mesh(new THREE.SphereGeometry(.36,8,6),snowM);b.position.y=-.24;g.add(b);const m=new THREE.Mesh(new THREE.SphereGeometry(.26,8,6),snowM);m.position.y=.17;g.add(m);
      const hd=new THREE.Mesh(new THREE.SphereGeometry(.19,8,6),snowM);hd.position.y=.49;g.add(hd);const n=new THREE.Mesh(new THREE.ConeGeometry(.05,.22,5),carrot);n.rotation.x=Math.PI/2;n.position.set(0,.49,.26);g.add(n);
      for(const s of[-1,1]){const e=new THREE.Mesh(new THREE.BoxGeometry(.05,.05,.04),coal);e.position.set(s*.07,.55,.17);g.add(e);}
      for(let i=0;i<2;i++){const c=new THREE.Mesh(new THREE.BoxGeometry(.05,.05,.04),coal);c.position.set(0,.25-i*.11,.25);g.add(c);}
      const sc=new THREE.Mesh(new THREE.TorusGeometry(.17,.05,4,10),scarf);sc.rotation.x=Math.PI/2;sc.position.y=.34;g.add(sc);
      const brim=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,.03,8),hatM);brim.position.y=.64;g.add(brim);const top=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,.22,8),hatM);top.position.y=.75;g.add(top);
      g.rotation.y=R()*6;const w=new THREE.Group();w.add(g);return w;},shape:()=>new CANNON.Cylinder(.24,.34,1.2,8),y:.6,mass:3};
  T.knockPts=()=>{const p=[];for(let k=0;k<Ns;k+=9){if(Math.abs(CV[k])<.035||nearHz(k,10))continue;const s=CV[k]>0?-1:1;if(R()<.5)p.push([TX[k]+RX[k]*s*(TW/2+1.2),TZ[k]+RZ[k]*s*(TW/2+1.2)]);}return p;};
  // the big christmas tree (scaled down for the fightyard)
  T.bigTree=(CX,CZ,sc=1)=>{const G0=new THREE.Group();const scene0=scene;{const scene=G0;
    const tm=lam('#1d6a34'),tm2=lam('#e8f0fa');
    const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.9,1.2,4,7),lam('#ffffff',{map:img('bark')}));trunk.position.set(CX,2,CZ);scene.add(trunk);
    const tiers=[[9,10,7],[7.4,9,13],[5.6,8,18.5],[3.6,7,23.5]];
    for(const [r,h,y] of tiers){const c=new THREE.Mesh(new THREE.ConeGeometry(r,h,10),tm);c.position.set(CX,y,CZ);scene.add(c);const s=new THREE.Mesh(new THREE.ConeGeometry(r*.55,h*.42,10),tm2);s.position.set(CX,y+h*.3,CZ);scene.add(s);}
    const orn=[],oc=[];for(let i=0;i<90;i++){const t=R(),y=3+t*24,rr=(1-t)*8.6+.8,a=R()*Math.PI*2;orn.push(mx4(CX+Math.cos(a)*rr,y,CZ+Math.sin(a)*rr,0,1));}
    const om=instancedTo(scene,new THREE.SphereGeometry(.42,7,5),vmat({unlit:true}),orn,bulbCols);
    const spiral=[];for(let i=0;i<120;i++){const t=i/120,y=2.5+t*24,rr=(1-t)*9+.6,a=t*Math.PI*12;spiral.push(mx4(CX+Math.cos(a)*rr,y,CZ+Math.sin(a)*rr,0,1));}
    const sm=instancedTo(scene,new THREE.SphereGeometry(.16,5,4),vmat({unlit:true,color:'#fff6c0'}),spiral);
    let tw=0;MAPFX.push(dt=>{tw+=dt;if(tw<.3)return;tw=0;const ph0=(clock*3|0)%4;for(let i=0;i<spiral.length;i++)sm.setColorAt(i,new THREE.Color((i+ph0)%4?'#fff6c0':'#806a30'));sm.instanceColor.needsUpdate=true;});
    const st=new THREE.Shape();for(let i=0;i<10;i++){const r=i%2?.9:2.1,a=i/10*Math.PI*2+Math.PI/2;i?st.lineTo(Math.cos(a)*r,Math.sin(a)*r):st.moveTo(Math.cos(a)*r,Math.sin(a)*r);}
    const star=new THREE.Mesh(new THREE.ExtrudeGeometry(st,{depth:.5,bevelEnabled:false}),vmat({unlit:true,color:'#ffe14a',side:DS}));star.position.set(CX,28.6,CZ);scene.add(star);
    const sg=glow('#ffe890',9,.9);sg.position.set(CX,28.8,CZ);scene.add(sg);MAPFX.push(()=>{star.rotation.y=clock*.8;sg.scale.setScalar(8+Math.sin(clock*3)*1.2);});
    const gifts=[];for(let i=0;i<10;i++){const a=i/10*Math.PI*2+R()*.3,rr=10+R()*1.5;gifts.push(mx4(CX+Math.cos(a)*rr,.45,CZ+Math.sin(a)*rr,R()*3,.9+R()*.5));}instancedTo(scene,T.barrier.geo,T.barrier.mat,gifts,T.barrier.colors);
    }G0.position.set(CX*(1-sc),0,CZ*(1-sc));G0.scale.setScalar(sc);scene0.add(G0);return G0;};
  T.decor=()=>{
    if(!ARENA){
    const CX=0,CZ=-4;BLOCK.push({x:CX,z:CZ,r:20});
    const pond=new THREE.Mesh(new THREE.CircleGeometry(15,24).rotateX(-Math.PI/2),phm({color:'#bfe4ff',shininess:120,specular:'#ffffff'}));pond.position.set(CX,.02,CZ);scene.add(pond);
    const pg=new THREE.Mesh(new THREE.TorusGeometry(15,.6,4,24).rotateX(Math.PI/2),lam('#f6f9ff'));pg.position.set(CX,.1,CZ);scene.add(pg);
    T.bigTree(CX,CZ,1);
    // lamp posts with warm bulbs
    for(let k=12;k<Ns;k+=30){if(nearHz(k,8))continue;const s=(k/30|0)%2?1:-1,p=atK(k,s*(TW/2+4.2));if(blocked(p.x,p.z))continue;
      scene.add(tube(p,p.clone().setY(3.4),.08,lam('#1d3a2a'),6));const arm=p.clone().setY(3.4).add(new V3(-RX[k]*s*.7,0,-RZ[k]*s*.7));scene.add(tube(p.clone().setY(3.4),arm,.05,lam('#1d3a2a'),5));
      const b=new THREE.Mesh(new THREE.SphereGeometry(.22,8,6),unlitM('#ffe6a8'));b.position.copy(arm).y-=.15;scene.add(b);const gl=glow('#ffd890',2.4,.7);gl.position.copy(b.position);scene.add(gl);}
    // giant candy canes
    const cm=lam('#fff',{map:candy});const caneGeo=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V3(0,0,0),new V3(0,3,0),new V3(.1,3.7,0),new V3(.6,4,0),new V3(1.1,3.7,0),new V3(1.2,3.2,0)]),16,.17,6,false);
    for(let k=20;k<Ns;k+=47){if(nearHz(k,8))continue;for(const s of[-1,1]){const p=atK(k+(s>0?0:20),s*(TW/2+5.5));if(blocked(p.x,p.z))continue;placeM(new THREE.Mesh(caneGeo,cm),p,R()*6,1);}}
    }
    // snowy pines
    const tPine=tex(64,128,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#5a3a22';g.fillRect(28,108,8,20);
      for(let i=0;i<5;i++){const y0=10+i*20,hw=10+i*5.5;g.fillStyle=['#1e5a30','#22663a','#1a5030'][i%3];g.beginPath();g.moveTo(32,y0-8);g.lineTo(32+hw,y0+24);g.lineTo(32-hw,y0+24);g.closePath();g.fill();
        g.fillStyle='#f4f8ff';g.beginPath();g.moveTo(32,y0-8);g.lineTo(32+hw*.55,y0+9);g.lineTo(32+hw*.2,y0+6);g.lineTo(32,y0+10);g.lineTo(32-hw*.3,y0+6);g.lineTo(32-hw*.55,y0+9);g.closePath();g.fill();
        g.fillRect(32-hw,y0+22,hw*2,3);}},true);
    pines(scatter(170,11,125),.8,1.6);
    snowGlitter();
    // log cabins with lit windows and snowy roofs
    const logT=tex(64,32,(g,w,h)=>{g.fillStyle='#7a4e2c';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=6){g.fillStyle='#5a3820';g.fillRect(0,y,w,2);g.fillStyle='#9a6a40';g.fillRect(0,y+2,w,1);}});
    const winM=unlitM('#ffcf70'),roofM=lam('#f4f8ff'),logM=lam('#fff',{map:logT});
    const cabin=(x,z,yaw,s)=>{const g=new THREE.Group();const b=new THREE.Mesh(boxUV(6,3.4,5,2.5),logM);b.position.y=1.7;g.add(b);
      const rs=new THREE.Shape();rs.moveTo(-3.6,0);rs.lineTo(0,2.6);rs.lineTo(3.6,0);rs.closePath();const roof=new THREE.Mesh(new THREE.ExtrudeGeometry(rs,{depth:5.8,bevelEnabled:false}),roofM);roof.position.set(0,3.4,-2.9);g.add(roof);
      for(const wx of[-1.6,1.6]){const wdw=new THREE.Mesh(new THREE.PlaneGeometry(1,1),winM);wdw.position.set(wx,1.8,2.52);g.add(wdw);}
      const door=new THREE.Mesh(new THREE.PlaneGeometry(1,1.9),lam('#3a2414'));door.position.set(0,.95,2.52);g.add(door);
      const ch=new THREE.Mesh(boxUV(.8,2.2,.8,1),lam('#8a8a96'));ch.position.set(1.8,5,-1);g.add(ch);placeM(g,new V3(x,0,z),yaw,s);};
    for(const [x,z] of scatter(16,22,118))cabin(x,z,Math.atan2(-x,-z),.9+R()*.4);
    for(let k=0;k<12;k++){const a=k/12*Math.PI*2+R()*.2,r=150+R()*25;cabin(Math.cos(a)*r,Math.sin(a)*r,-a-Math.PI/2,1.3);}
    // snowy mountains
    for(let k=0;k<12;k++){const a=k/12*Math.PI*2+R()*.3,r=205+R()*40,h=45+R()*45,rad=45+R()*35;
      const m=new THREE.Mesh(new THREE.ConeGeometry(rad,h,8),lam('#6f86a8'));m.position.set(Math.cos(a)*r,h/2-1,Math.sin(a)*r);scene.add(m);
      const c=new THREE.Mesh(new THREE.ConeGeometry(rad*.45,h*.45,8),lam('#f4f8ff'));c.position.set(Math.cos(a)*r,h-h*.225-1,Math.sin(a)*r);scene.add(c);}
    for(let k=0;k<14;k++){const a=R()*Math.PI*2,r=140+R()*30,m=new THREE.Mesh(new THREE.ConeGeometry(22+R()*15,16+R()*10,7),lam('#2e5a44'));m.position.set(Math.cos(a)*r,6,Math.sin(a)*r);scene.add(m);}
    // falling snow
    const NSN=900,sp=new Float32Array(NSN*3),sv=[];for(let i=0;i<NSN;i++){sp[i*3]=(R()-.5)*70;sp[i*3+1]=R()*30;sp[i*3+2]=(R()-.5)*70;sv.push(1.2+R()*1.6);}
    const sgeo=new THREE.BufferGeometry();sgeo.setAttribute('position',new THREE.BufferAttribute(sp,3));
    const snow=new THREE.Points(sgeo,new THREE.PointsMaterial({map:tGlow,color:'#ffffff',size:.32,transparent:true,depthWrite:false,opacity:.95}));snow.frustumCulled=false;scene.add(snow);SNOWFX=snow;
    MAPFX.push(dt=>{if(!snow.visible)return;const c=camera.position;for(let i=0;i<NSN;i++){let x=sp[i*3],y=sp[i*3+1],z=sp[i*3+2];y-=sv[i]*dt;x+=Math.sin(clock*.7+i)*.4*dt;
      if(y<c.y-6)y+=30;if(y>c.y+24)y-=30;if(x<c.x-35)x+=70;if(x>c.x+35)x-=70;if(z<c.z-35)z+=70;if(z>c.z+35)z-=70;sp[i*3]=x;sp[i*3+1]=y;sp[i*3+2]=z;}sgeo.attributes.position.needsUpdate=true;});};
  return T;}

const TH=THEMEKEY==='aztec'?themeAztec():THEMEKEY==='christmas'?themeChristmas():themeMeadow();
if(TH.rampTop){mRamp=TH.rampTop;mWood=TH.rampSide;mLip=TH.lip;}
