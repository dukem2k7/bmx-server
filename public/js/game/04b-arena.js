'use strict';
// ================= fightyards (fy_ maps): closed combat arenas you still ride your BMX around
// Everything here only runs on a fy_ map. The race-track build in 04-track is skipped there.
const FY=(()=>{if(!ARENA)return null;
  const S=34,D={S,spawns:[],boxes:[],crates:[],bases:{red:[-25,0],blue:[25,0]},ice:[],solid:[]};
  const xmas=MAPKEY==='fy_christmas';
  // ---- materials
  const tConc=tex(128,128,(g,w,h)=>{g.fillStyle='#a5a8af';g.fillRect(0,0,w,h);speck(g,w,h,3200,['#999ca3','#b0b3ba','#8e9198','#b9bcc3']);
    for(let i=0;i<7;i++){g.fillStyle=`rgba(70,70,78,${.05+R()*.08})`;g.beginPath();g.ellipse(R()*w,R()*h,6+R()*16,4+R()*10,R()*3,0,7);g.fill();}
    g.fillStyle='rgba(60,62,72,.6)';g.fillRect(0,0,w,2);g.fillRect(0,0,2,h);g.fillStyle='rgba(255,255,255,.15)';g.fillRect(0,2,w,1);g.fillRect(2,0,1,h);});
  const tConcL=tex(64,64,(g,w,h)=>{g.fillStyle='#c2c5cc';g.fillRect(0,0,w,h);speck(g,w,h,900,['#b6b9c0','#cdd0d6','#aeb1b8']);g.fillStyle='rgba(0,0,0,.18)';g.fillRect(0,0,w,1);});
  const tConcD=tex(64,64,(g,w,h)=>{g.fillStyle='#7d8088';g.fillRect(0,0,w,h);speck(g,w,h,900,['#71747c','#868991','#6a6d75']);});
  const tLink=tex(32,32,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='#c9ced6';g.lineWidth=2;g.beginPath();g.moveTo(0,0);g.lineTo(w,h);g.moveTo(w,0);g.lineTo(0,h);g.stroke();},false);
  const tGift=tex(64,64,(g,w,h)=>{g.fillStyle='#d8222a';g.fillRect(0,0,w,h);g.fillStyle='#f0c040';g.fillRect(28,0,8,h);g.fillRect(0,28,w,8);g.fillStyle='rgba(255,255,255,.25)';for(let i=0;i<10;i++){g.beginPath();g.arc(R()*w,R()*h,2,0,7);g.fill();}});
  const tSnowF=tex(64,64,(g,w,h)=>{g.fillStyle='#e9eef6';g.fillRect(0,0,w,h);speck(g,w,h,900,['#dfe6f0','#f6f9fd','#d5deea']);for(let i=0;i<16;i++){g.fillStyle='rgba(150,165,190,.35)';g.fillRect(R()*w|0,R()*h|0,3,1);}});
  // ---- the floor
  {const f=new THREE.PlaneGeometry(2*S,2*S).rotateX(-Math.PI/2),uv=f.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*S/2,uv.getY(i)*S/2);
    scene.add(new THREE.Mesh(f,lam('#fff',{map:xmas?tSnowF:tConc,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})));}
  if(xmas){mRamp=lam('#fff',{map:TH.rampTop.uniforms.map.value,side:DS});}else{mRamp=lam('#fff',{map:tConcL,side:DS});mWood=lam('#fff',{map:tConcD,side:DS});mLip=ph('#d9dee5',130,'#ffffff');}
  RAMP_UP=true;
  const copeM=xmas?ph('#bfe6ff',110,'#ffffff'):ph('#d9dee5',130,'#ffffff');
  const cope=(x,z,a,w,h)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,w,6),copeM);m.rotation.set(0,a,Math.PI/2,'YXZ');m.position.set(x,h,z);scene.add(m);};
  // ---- ridable stuff
  const dirOf=a=>[Math.sin(a),Math.cos(a)];
  function kicker(x,z,a,L=2.7,Wd=3.2,h=1.15){const [dx,dz]=dirOf(a);addRamp(x-dx*L/2,z-dz*L/2,a,L,Wd,0,h,2.2);cope(x+dx*L/2,z+dz*L/2,a,Wd,h);}
  function tabletop(x,z,a,h=1.1,Wd=4.5){const [dx,dz]=dirOf(a),Lk=2.6,Lt=2.4,Ld=4.4,T0=Lk+Lt+Ld;let sx=x-dx*T0/2,sz=z-dz*T0/2;
    addRamp(sx,sz,a,Lk,Wd,0,h,2.2);sx+=dx*Lk;sz+=dz*Lk;addRamp(sx,sz,a,Lt,Wd,h,h,1);block(sx+dx*Lt/2,sz+dz*Lt/2,a,Lt,Wd,h);cope(sx,sz,a,Wd,h);sx+=dx*Lt;sz+=dz*Lt;addRamp(sx,sz,a,Ld,Wd,h,0,1);}
  // the flat tops get a solid block under them, so riding into the side stops you instead of sinking in
  const block=(x,z,a,L,Wd,h)=>{const b=new CANNON.Body({mass:0,collisionFilterGroup:G_WALL,collisionFilterMask:G_BIKE|G_PROP|G_RAG});b.addShape(new CANNON.Box(new CANNON.Vec3(Wd/2-.05,h/2-.02,L/2-.05)));b.position.set(x,h/2,z);b.quaternion.setFromEuler(0,a,0);b.soft=true;world.addBody(b);};
  function funbox(x,z,w,h,rl){addRamp(x,z-w/2,0,w,w,h,h,1);block(x,z,0,w,w,h);
    addRamp(x,z-w/2-rl,0,rl,w,0,h,1.5);addRamp(x,z+w/2+rl,Math.PI,rl,w,0,h,1.5);addRamp(x+w/2+rl,z,-Math.PI/2,rl,w,0,h,1.5);addRamp(x-w/2-rl,z,Math.PI/2,rl,w,0,h,1.5);
    for(const [cx,cz,a] of[[x,z-w/2,0],[x,z+w/2,0],[x-w/2,z,Math.PI/2],[x+w/2,z,Math.PI/2]])cope(cx,cz,a,w,h);}
  // banks all the way round, so you can ride up the edge and swing back in
  const BL=4.6,BH=1.25;
  for(const [x,z,a] of[[0,S-BL,0],[0,-(S-BL),Math.PI],[S-BL,0,Math.PI/2],[-(S-BL),0,-Math.PI/2]])addRamp(x,z,a,BL,2*S-2*BL-.2,0,BH,1.7);
  if(xmas){
    // the tree in the middle, an ice rink, a giant present to jump and snow kickers
    TH.bigTree(0,0,.42);D.solid.push({x:0,z:0,r:4.8});
    const tb=new CANNON.Body({mass:0,collisionFilterGroup:G_WALL,collisionFilterMask:G_BIKE|G_PROP|G_RAG});tb.addShape(new CANNON.Cylinder(4.5,4.5,4,14));tb.position.set(0,2,0);tb.soft=true;world.addBody(tb);
    const rink=new THREE.Mesh(new THREE.CircleGeometry(1,32).rotateX(-Math.PI/2),phm({color:'#bfe4ff',shininess:140,specular:'#ffffff'}));rink.scale.set(10,1,6);rink.position.set(0,.03,-20);scene.add(rink);
    const rim=new THREE.Mesh(new THREE.TorusGeometry(1,.06,4,40).rotateX(Math.PI/2),lam('#f6f9ff'));rim.scale.set(10.2,6,6.2);rim.position.set(0,.06,-20);scene.add(rim);
    D.ice.push({x:0,z:-20,rx:10,rz:6});
    const keep=mWood;mWood=lam('#fff',{map:tGift,side:DS});funbox(0,20,6,1.05,3);mWood=keep;
    for(const s of[-1,1]){const rb=new THREE.Mesh(new THREE.BoxGeometry(s>0?6:1,.04,s>0?1:6),lam('#f0c040'));rb.position.set(0,1.07,20);scene.add(rb);}
    for(const [x,z] of[[16,16],[-16,16],[16,-16],[-16,-16]])kicker(x,z,Math.atan2(-x,-z),2.7,3.2,1.15);
    for(const [x,z] of[[-12,-8],[12,8],[-21,12],[21,-12],[8,-30],[-8,30]])knockAt(x,z);
  }else{
    // concrete funbox in the middle, two tabletops and four kickers
    funbox(0,0,8,1.1,3.2);
    tabletop(0,-19,0);tabletop(0,19,Math.PI);
    for(const [x,z] of[[15,15],[-15,15],[15,-15],[-15,-15]])kicker(x,z,Math.atan2(-x,-z),2.7,3.2,1.15);
    for(const [x,z] of[[-12,-6],[12,6],[-22,14],[22,-14],[6,-29],[-6,29],[-29,-24],[29,24]])knockAt(x,z);
    // painted lines on the floor
    const paint=lam('#f4f4f4',{polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
    for(const r0 of[13.5]){const m=new THREE.Mesh(new THREE.RingGeometry(r0-.15,r0+.15,48).rotateX(-Math.PI/2),paint);m.position.y=.02;scene.add(m);}
  }
  // ---- one heightfield for the whole yard (balls, ragdolls and props roll over the ramps)
  {const es=.4,n=Math.round((2*S+2)/es)+1,x0=-S-1,z1=S+1,data=[];
    for(let i=0;i<n;i++){const row=[];for(let j=0;j<n;j++)row.push(heightAt(x0+i*es,z1-j*es));data.push(row);}
    const hb=new CANNON.Body({mass:0,collisionFilterGroup:G_GROUND,collisionFilterMask:G_BIKE|G_PROP|G_RAG});hb.addShape(new CANNON.Heightfield(data,{elementSize:es}));
    hb.position.set(x0,0,z1);hb.quaternion.setFromEuler(-Math.PI/2,0,0);hb.isGround=true;world.addBody(hb);}
  // ---- walls all round (solid but soft: you stop against them instead of crashing)
  for(const [x,z,hx,hz] of[[0,S+.3,S+.6,.3],[0,-S-.3,S+.6,.3],[S+.3,0,.3,S+.6],[-S-.3,0,.3,S+.6]]){
    const wb=new CANNON.Body({mass:0,collisionFilterGroup:G_WALL,collisionFilterMask:G_BIKE|G_PROP|G_RAG});wb.addShape(new CANNON.Box(new CANNON.Vec3(hx,5,hz)));wb.position.set(x,5,z);wb.soft=true;world.addBody(wb);}
  const corners=[[-S,-S],[S,-S],[S,S],[-S,S]];
  if(xmas){const mats=TH.walls,wgb=mats.map(()=>new GB()),posts=[],bulbs=[],cap=new GB(),WH=BH+1.15;let wi=0;
    for(let c=0;c<4;c++){const [ax0,az0]=corners[c],[bx0,bz0]=corners[(c+1)%4];
      for(let t=0;t<8;t++){const ax=ax0+(bx0-ax0)*t/8,az=az0+(bz0-az0)*t/8,bx=ax0+(bx0-ax0)*(t+1)/8,bz=az0+(bz0-az0)*(t+1)/8;
        wgb[wi%mats.length].quad([ax,0,az],[bx,0,bz],[bx,WH,bz],[ax,WH,az],[0,0],[1,0],[1,1],[0,1]);wi++;posts.push(mx4(ax,WH/2,az));
        const dx=bx-ax,dz=bz-az,l=Math.hypot(dx,dz),nx=-dz/l*.2,nz=dx/l*.2;cap.quad([ax-nx,WH+.02,az-nz],[ax+nx,WH+.02,az+nz],[bx+nx,WH+.02,bz+nz],[bx-nx,WH+.02,bz-nz],[0,0],[1,0],[1,1],[0,1]);
        for(const f of[.2,.4,.6,.8])bulbs.push(mx4(ax+dx*f,WH-.08,az+dz*f));}}
    mats.forEach((m,i)=>{if(wgb[i].p.length)scene.add(new THREE.Mesh(wgb[i].geo(),m));});instanced(new THREE.CylinderGeometry(.09,.09,WH,6),TH.post,posts);
    scene.add(new THREE.Mesh(cap.geo(),lam('#f6f9ff',{side:DS})));
    const cols=['#ff3030','#30ff60','#ffd030','#40a0ff','#ff60e0'],bm=instanced(new THREE.SphereGeometry(.09,6,4),vmat({unlit:true}),bulbs,cols);let tk=0;
    MAPFX.push(dt=>{tk+=dt;if(tk<.45)return;tk=0;const ph0=(clock*2.2|0)%3;for(let i=0;i<bulbs.length;i++){const c=new THREE.Color(cols[i%cols.length]);if((i+ph0)%3===0)c.multiplyScalar(.3);bm.setColorAt(i,c);}bm.instanceColor.needsUpdate=true;});
    // street lamps just outside the walls
    for(const [x,z] of corners){const p=new V3(x*1.05,0,z*1.05);scene.add(tube(p,p.clone().setY(5),.1,lam('#1d3a2a'),6));const b=new THREE.Mesh(new THREE.SphereGeometry(.3,8,6),unlitM('#ffe6a8'));b.position.set(p.x,5.2,p.z);scene.add(b);const gl=glow('#ffd890',3.4,.7);gl.position.copy(b.position);scene.add(gl);}
  }else{
    const words=[['bmxMertra','#1a1a22','#ffe14a','#ff3d8b'],['SHRED','#22305a','#2ee6ff','#ffffff'],['FY_SKATEPARK','#3a1a2a','#ff7a1a','#ffe14a'],['NO FEAR','#1a3a22','#7cff4a','#ffffff'],['RAD JUICE','#2a2a2a','#ff3d3d','#ffffff'],['PEDAL POWER','#203050','#ffd21f','#ffffff']];
    const murals=words.map((w,i)=>lam('#fff',{map:mural(w[0],w[1],w[2],w[3],40+i),side:DS})),gbs=murals.map(()=>new GB()),link=new GB(),posts=[];let wi=0;
    for(let c=0;c<4;c++){const [ax0,az0]=corners[c],[bx0,bz0]=corners[(c+1)%4];
      for(let t=0;t<8;t++){const ax=ax0+(bx0-ax0)*t/8,az=az0+(bz0-az0)*t/8,bx=ax0+(bx0-ax0)*(t+1)/8,bz=az0+(bz0-az0)*(t+1)/8;
        gbs[wi%murals.length].quad([ax,0,az],[bx,0,bz],[bx,BH+1.25,bz],[ax,BH+1.25,az],[0,0],[1,0],[1,1],[0,1]);wi++;
        link.quad([ax,BH+1.25,az],[bx,BH+1.25,bz],[bx,BH+3,bz],[ax,BH+3,az],[0,0],[8.5,0],[8.5,1.75*2],[0,1.75*2]);posts.push(mx4(ax,BH+1.5,az));}}
    murals.forEach((m,i)=>scene.add(new THREE.Mesh(gbs[i].geo(),m)));
    scene.add(new THREE.Mesh(link.geo(),lam('#fff',{map:tLink,alphaTest:.4,side:DS})));
    instanced(new THREE.CylinderGeometry(.07,.07,3,6),ph('#8f949c',90,'#ffffff'),posts);
    // floodlight towers in the corners
    for(const [x,z] of corners){const p=new V3(x*1.06,0,z*1.06);scene.add(tube(p,p.clone().setY(10),.18,ph('#8f949c',90,'#ffffff'),6));
      const hd=new THREE.Mesh(new THREE.BoxGeometry(2.2,1.2,.4),lam('#2a2c32'));hd.position.set(p.x,10.4,p.z);hd.lookAt(0,0,0);scene.add(hd);
      const gl=glow('#fff6d8',6,.55);gl.position.set(p.x*.97,10.3,p.z*.97);scene.add(gl);}
    // bleachers outside two sides
    const cm=lam('#fff',{map:tCrowd}),gm=lam('#8c8f96');
    for(const s of[-1,1]){const bl=new THREE.Group();bl.position.set(0,0,s*(S+2.5));bl.rotation.y=s>0?0:Math.PI;
      for(let i=0;i<4;i++){const b=new THREE.Mesh(new THREE.BoxGeometry(40,.7*(i+1)+.3,1.3),gm);b.position.set(0,(.7*(i+1)+.3)/2,i*1.3);bl.add(b);
        const f=new THREE.Mesh(new THREE.PlaneGeometry(40,.75),cm);f.position.set(0,.7*(i+1)-.05,i*1.3-.66);f.rotation.y=Math.PI;bl.add(f);}scene.add(bl);}
  }
  // ---- scenery outside the walls (the theme's own trees, buildings, cabins, mountains, snow)
  BLOCK.push({x:0,z:0,r:S*1.5});TH.decor();
  // ---- where things happen
  for(let i=0;i<8;i++){const a=i/8*Math.PI*2+Math.PI/8,x=Math.cos(a)*24,z=Math.sin(a)*24;D.spawns.push({x,z,yaw:Math.atan2(-x,-z)});}
  D.boxes=[[-10,-10],[10,-10],[-10,10],[10,10],[-22,-13],[22,-13],[-22,13],[22,13],[0,-11.5],[0,11.5],[-14,0],[14,0]];
  D.crates=[[24,24],[-24,-24],[-24,24],[24,-24]];
  return D;})();
function knockAt(x,z){const K=TH.knock,m=K.make();scene.add(m);
  const bd=new CANNON.Body({mass:K.mass,collisionFilterGroup:G_PROP,collisionFilterMask:G_GROUND|G_BIKE|G_PROP|G_RAG|G_WALL,allowSleep:true,sleepSpeedLimit:.2,sleepTimeLimit:.4,angularDamping:.2});
  bd.addShape(K.shape());bd.position.set(x,K.y+heightAt(x,z),z);world.addBody(bd);bd.sleep();m.position.set(x,K.y,z);CONES.push({body:bd,mesh:m});}
// surfaces inside a fightyard (the ice rink)
function fySurf(x,z){if(!FY)return null;for(const i of FY.ice)if(((x-i.x)/i.rx)**2+((z-i.z)/i.rz)**2<1)return 'ice';return null;}
const fyInside=(x,z,m=0)=>FY&&Math.abs(x)<FY.S-m&&Math.abs(z)<FY.S-m;
