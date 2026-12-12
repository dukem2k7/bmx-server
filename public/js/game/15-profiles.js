'use strict';
// ================= PROFILES
// Up to 6 profiles. Each one has a name, a rider (CHARS in 05-racers.js) and its own records, stats,
// certificates and Briefcase. Switching profile reloads the game with that profile's save.
const MAX_PROFILES=6;
// read another profile's save (cached for a second, so the list screen stays cheap)
const PDC={};
function profData(id){const c=PDC[id];if(c&&clock-c.t<1)return c;
  const rd=(k,d)=>{try{return Object.assign(JSON.parse(JSON.stringify(d)),JSON.parse(localStorage.getItem(PK(k,id))||'null')||{});}catch(e){return JSON.parse(JSON.stringify(d));}};
  const best={};for(const k of MAP_KEYS){try{best[k]=+localStorage.getItem(PK('besttime'+(k==='meadow'?'':'_'+k),id))||Infinity;}catch(e){best[k]=Infinity;}}
  return PDC[id]={t:clock,stats:rd('stats',STATS_DEF),certs:rd('certs',{}),bc:rd('briefcase',BC_DEF),best};}
function profileKeys(id){return Object.keys(snapshot()).filter(k=>id===1?/^bmxm_(besttime|bestlap|stats|certs|briefcase)/.test(k):k.startsWith('bmxm_p'+id+'_'));}
const nameEntry=(prompt,buf,done)=>{UI.typing={kind:'pname',buf,prompt,max:10,upper:true,allow:/[A-Za-z0-9 _\-!]/,done};};

// ---------------------------------------------------------------- actions
const PACTS=['PLAY AS','RENAME','CHARACTER','DELETE'];
function profileAct(p,a){
  if(a===0){if(p.id===PROFILES.active){note('ALREADY PLAYING AS '+p.name,'success');return;}persist(true);PROFILES.active=p.id;saveProfiles();reloadSoon('LOADING '+p.name+'...');}
  else if(a===1)nameEntry('PROFILE NAME',p.name,v=>{if(!v)return;p.name=v.slice(0,10);saveProfiles();if(p.id===PROFILES.active)NET.name=p.name;note('NAME SAVED','success');});
  else if(a===2){UI.sub='chars';UI.charFor=p.id;UI.charNew=false;UI.menu=p.char|0;}
  else if(a===3){if(p.id===PROFILES.active){note('SWITCH TO ANOTHER PROFILE FIRST','warning');return;}
    confirmBox('DELETE PROFILE','DELETE '+p.name+' AND ALL ITS PROGRESS? A BACKUP IS KEPT.',()=>{backupNow();try{for(const k of profileKeys(p.id))localStorage.removeItem(k);}catch(e){}
      PROFILES.list=PROFILES.list.filter(x=>x!==p);saveProfiles();UI.menu=Math.max(0,PROFILES.list.findIndex(x=>x.id===PROFILES.active));note('PROFILE DELETED','success');});}}
function newProfile(){if(PROFILES.list.length>=MAX_PROFILES){note('6 PROFILES MAX','warning');return;}
  nameEntry('NEW PROFILE NAME','',v=>{if(!v){note('PROFILE NEEDS A NAME','warning');return;}const p={id:PROFILES.next++,name:v.slice(0,10),char:(PROFILES.list.length)%CHARS.length,created:Date.now()};
    PROFILES.list.push(p);saveProfiles();UI.sub='chars';UI.charFor=p.id;UI.charNew=true;UI.menu=p.char;});}
function pickChar(i){const p=PROFILES.list.find(x=>x.id===UI.charFor);if(!p){UI.sub='profiles';return;}p.char=i;saveProfiles();
  if(p.id===PROFILES.active)dressRider(player,CHARS[i].pal);
  if(UI.charNew){UI.charNew=false;persist(true);PROFILES.active=p.id;saveProfiles();reloadSoon('WELCOME, '+p.name+'!');return;}
  note(CHARS[i].name+' SELECTED','success');UI.sub='profiles';UI.menu=PROFILES.list.indexOf(p);}

// ---------------------------------------------------------------- input
function profileItems(){if(UI.sub==='chars')return CHARS.map((c,i)=>[c.name,()=>pickChar(i)]);
  const it=PROFILES.list.map(p=>[p.name,()=>profileAct(p,UI.pAct|0)]);if(PROFILES.list.length<MAX_PROFILES)it.push(['NEW PROFILE',newProfile]);return it;}
function profileKey(e){const c=e.code,items=profileItems(),n=items.length;
  const L=c==='ArrowLeft'||c==='KeyA',Rt=c==='ArrowRight'||c==='KeyD',U=c==='ArrowUp'||c==='KeyW',D=c==='ArrowDown'||c==='KeyS';
  const ok=c==='KeyK'||c==='Enter'||c==='Space',back=c==='KeyL'||c==='Escape'||c==='Backspace'||c==='KeyP';
  const mv=i=>{if(i!==UI.menu){UI.menu=i;sfx.tick2();}};
  if(UI.sub==='chars'){const cols=4;if(L)mv((UI.menu+n-1)%n);else if(Rt)mv((UI.menu+1)%n);else if(U||D)mv((UI.menu+cols)%n);
    else if(ok){audioInit();sfx.got();pickChar(UI.menu);}
    else if(back){const p=PROFILES.list.find(x=>x.id===UI.charFor);UI.sub='profiles';UI.charNew=false;UI.menu=Math.max(0,PROFILES.list.indexOf(p));sfx.tick2();}return true;}
  if(back){UI.sub=null;UI.menu=MAIN_TILES.findIndex(t=>t[0]==='acct');sfx.tick2();return true;}
  if(U)mv((UI.menu+n-1)%n);else if(D)mv((UI.menu+1)%n);
  else if((L||Rt)&&UI.menu<PROFILES.list.length){UI.pAct=((UI.pAct|0)+(L?3:1))%4;sfx.tick2();}
  else if(ok){audioInit();sfx.got();items[UI.menu][1]();}
  return true;}

// ---------------------------------------------------------------- 3D model previews
// A separate copy of the bike + rider stands on a turntable in its own little scene. It's rendered with the
// game's renderer into a small offscreen image, which the menus draw like any other picture.
const PV={scene:new THREE.Scene(),cam:new THREE.PerspectiveCamera(26,1,.1,60),rt:null,size:0,cv:document.createElement('canvas'),img:null,buf:null,r:null,key:'',yaw:-.6,t:performance.now(),snaps:{}};
function pvInit(){if(PV.r)return;
  const r=PV.r=makeRacer({name:'PREVIEW',num:'7',frame:'#ff6a14',grip:'#19b7ff',skin:'#ffc996',shirt:'#25c76a',pants:'#2f3f7d',sole:'#e2302c',helmet:'#ff2f62'});
  scene.remove(r.root,r.shadow,r.shadow2);world.removeBody(r.cb);PV.scene.add(r.root);
  r.cb.position.set(0,COMY,0);r.S.grounded=true;
  // showroom turntable
  const disc=new THREE.Mesh(new THREE.CylinderGeometry(1.25,1.32,.14,40),vmat({color:'#24479e',spec:.9,shin:70}));disc.position.y=-.07;PV.scene.add(disc);
  const top=new THREE.Mesh(new THREE.CircleGeometry(1.25,40).rotateX(-Math.PI/2),vmat({color:'#3a6ad8',spec:1.1,shin:90}));top.position.y=.001;PV.scene.add(top);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(1.27,.035,6,48).rotateX(Math.PI/2),vmat({color:'#ffe14a',unlit:true}));rim.position.y=.0;PV.scene.add(rim);
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(1.9,1.9).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:tShadow,transparent:true,opacity:.55,depthWrite:false,color:'#000'}));sh.position.y=.006;PV.scene.add(sh);
  PV.stand=[disc,top,rim,sh];}
// put a rider + wrap on the preview model (only rebuilt when it changes)
function pvDress(pal,wrapId){pvInit();const k=JSON.stringify(pal)+'|'+wrapId;if(PV.key===k)return;PV.key=k;dressRider(PV.r,pal);applyWrap(PV.r,WRAP[wrapId]?wrapId:'stock');}
function pvPose(yaw,dt,n=1){const r=PV.r;r.cb.quaternion.setFromEuler(0,yaw,0);for(let i=0;i<n;i++)updateVisuals(r,dt);}
// render the preview scene into a size x size picture (transparent background)
function pvRender(size){
  if(PV.size!==size){if(PV.rt)PV.rt.dispose();PV.rt=new THREE.WebGLRenderTarget(size,size);PV.size=size;PV.buf=new Uint8Array(size*size*4);PV.cv.width=PV.cv.height=size;PV.img=PV.cv.getContext('2d').createImageData(size,size);}
  const oc=renderer.getClearColor(new THREE.Color()),oa=renderer.getClearAlpha(),fN=LIT.uFogN.value,fF=LIT.uFogF.value;
  LIT.uFogN.value=1e4;LIT.uFogF.value=2e4;
  renderer.setRenderTarget(PV.rt);renderer.setClearColor(0x000000,0);renderer.clear();renderer.render(PV.scene,PV.cam);
  renderer.readRenderTargetPixels(PV.rt,0,0,size,size,PV.buf);renderer.setRenderTarget(null);renderer.setClearColor(oc,oa);LIT.uFogN.value=fN;LIT.uFogF.value=fF;
  const d=PV.img.data,w=size*4;for(let y=0;y<size;y++)d.set(PV.buf.subarray((size-1-y)*w,(size-y)*w),y*w);
  PV.cv.getContext('2d').putImageData(PV.img,0,0);return PV.cv;}
// camera framings: whole bike on the stand, or a head-and-shoulders portrait
function pvFrame(mode,aspect){const c=PV.cam;c.aspect=aspect;
  if(mode==='head'){PV.r.root.updateMatrixWorld(true);const h=PV.r.P.head.getWorldPosition(new V3());const f=new V3(Math.sin(PV.r.S.yawV||0),0,Math.cos(PV.r.S.yawV||0));
    c.fov=24;c.position.copy(h).addScaledVector(f,1.9).add(new V3(0,.12,0));c.lookAt(h.x,h.y-.08,h.z);for(const m of PV.stand)m.visible=false;}
  else{c.fov=26;c.position.set(0,1.75,5.4);c.lookAt(0,.82,0);for(const m of PV.stand)m.visible=true;}
  c.updateProjectionMatrix();}
// live turntable, drawn into the HUD at x,y (w x h). dim: draw as a dark silhouette (locked wraps)
function pvTurntable(x,y,w,h,pal,wrapId,dim){pvDress(pal,wrapId);const now=performance.now(),dt=Math.min(.1,(now-PV.t)/1000);PV.t=now;PV.yaw+=dt*.7;
  wrapTick(WRAP[wrapId]?wrapId:'stock');pvPose(PV.yaw,dt);pvFrame('full',w/h);const k=Math.min(w,h)*1.12,s=Math.min(384,Math.round(k*1.4));
  PV.cam.aspect=1;PV.cam.updateProjectionMatrix();const cv=pvRender(s);
  hx.save();if(dim){hx.filter='brightness(0)';hx.globalAlpha=.55;}hx.drawImage(cv,x+(w-k)/2,y+(h-k)/2,k,k);hx.restore();}
// still pictures, cached: rider thumbnails and head portraits
function pvSnap(key,pal,wrapId,mode,size){let c=PV.snaps[key];if(c)return c;pvDress(pal,wrapId);
  const yaw=mode==='head'?.42:-.55;PV.r.S.yawV=yaw;pvPose(yaw,.05,40);pvFrame(mode,1);const cv=pvRender(size);
  c=document.createElement('canvas');c.width=c.height=size;c.getContext('2d').drawImage(cv,0,0);PV.snaps[key]=c;PV.key='';return c;}
// round portrait of a rider (profile list + "playing as" chip)
function avatar(cx,cy,r,pal){const c=pvSnap('head|'+JSON.stringify(pal),pal,'stock','head',128);hx.save();hx.beginPath();hx.arc(cx,cy,r,0,7);
  const g=hx.createLinearGradient(0,cy-r,0,cy+r);g.addColorStop(0,'#bfe0ff');g.addColorStop(1,'#3a6ad8');hx.fillStyle=g;hx.fill();hx.clip();hx.drawImage(c,cx-r*1.15,cy-r*1.1,r*2.3,r*2.3);hx.restore();
  hx.beginPath();hx.arc(cx,cy,r,0,7);hx.lineWidth=2.5;hx.strokeStyle='#fff';hx.stroke();}
function drawProfiles(){frontBG();header('acct','PROFILES');T(PROFILES.list.length+' / '+MAX_PROFILES,760,38,16,...GR.w,'r');
  const items=profileItems(),sel=clamp(UI.menu,0,items.length-1);
  items.forEach((it,i)=>{const y=96+i*62,s=i===sel,p=PROFILES.list[i];
    bevel(24,y,304,56,s?.85:.6,s?'40,90,200':'16,30,84');if(s){rr(23,y-1,306,58,14);hx.lineWidth=3;hx.strokeStyle='#ffe14a';hx.stroke();}
    if(!p){rr(36,y+10,36,36,10);hx.fillStyle='rgba(255,255,255,.2)';hx.fill();T('+',54,y+12,28,...GR.y,'c');T('NEW PROFILE',86,y+17,17,...(s?GR.y:GR.w));}
    else{const D=profData(p.id),got=CERT_LIST.filter(c=>D.certs[c[0]]).length;avatar(54,y+26,24,(CHARS[p.char|0]||CHARS[0]).pal);
      T(p.name,86,y+8,18,...(s?GR.y:GR.w));T('CERTS '+got+'/'+CERT_LIST.length+'   '+money(D.bc.cash),86,y+32,11,...GR.k);
      if(p.id===PROFILES.active){rr(244,y+8,74,20,10);hx.fillStyle='#3fae3a';hx.fill();T('ACTIVE',281,y+11,11,...GR.w,'c');}}
    UI.rects.push({x:24,y,w:304,h:56,i});});
  // details of the selected profile
  const p=PROFILES.list[sel];bevel(342,96,434,390,.7,'16,30,84');
  if(!p){icon('acct',560,220,140);T('CREATE A NEW PROFILE',560,320,22,...GR.y,'c');T('PICK A NAME AND A RIDER.',560,352,14,...GR.w,'c');T('EACH PROFILE HAS ITS OWN CASH, WRAPS,',560,380,12,...GR.k,'c');T('RECORDS AND CERTIFICATES.',560,398,12,...GR.k,'c');}
  else{const D=profData(p.id),C=CHARS[p.char|0]||CHARS[0],S0=D.stats;
    pvTurntable(352,96,170,190,C.pal,D.bc.wrap||'stock');
    T(p.name,530,108,26,...GR.y);T('RIDER: '+C.name,530,142,13,...GR.w);T(C.desc,530,160,11,...GR.k);
    const rows=[['RACES',S0.races],['WINS',S0.wins],['CASH',money(D.bc.cash)],['WRAPS',D.bc.wraps.filter(w=>w!=='stock').length+'/'+DROPS.length],['TRICKS',S0.tricks],['PERFECTS',S0.perfects||0]];
    rows.forEach(([a,b],i)=>{const x=530+(i%2)*124,y=186+Math.floor(i/2)*22;T(a,x,y,11,...GR.k);T(String(b),x+116,y,13,...GR.w,'r');});
    const got=CERT_LIST.filter(c=>D.certs[c[0]]).length;T('CERTIFICATES  '+got+' / '+CERT_LIST.length,360,286,15,...GR.y);
    CERT_LIST.forEach((c,i)=>{const x=378+(i%10)*40,y=326+Math.floor(i/10)*44,has=!!D.certs[c[0]];
      rr(x-18,y-18,36,36,9);hx.fillStyle=has?'rgba(255,225,74,.22)':'rgba(0,0,0,.3)';hx.fill();
      if(has)icon('certificates',x,y,30);else{icon('certificates',x,y,30,.18,true);icon('lock',x,y+2,17,.8);}});
    T('BEST TIMES',360,418,12,...GR.k);MAP_KEYS.forEach((k,i)=>{const t=D.best[k];T(MAPINFO[k].id.replace('br_','').toUpperCase(),360+i*140,436,11,...GR.w);T(isFinite(t)?fmt(t):'--:--',360+i*140,452,15,...(isFinite(t)?GR.y:GR.k));});}
  // action buttons
  if(p){const w=180,x0=400-(4*w+30)/2;PACTS.forEach((a,i)=>{const x=x0+i*(w+10),y=500,s=i===(UI.pAct|0);rr(x,y,w,36,18);const g=hx.createLinearGradient(0,y,0,y+36);
      const dis=(i===3||i===0)&&p.id===PROFILES.active;if(s){g.addColorStop(0,'#fff2a8');g.addColorStop(1,'#ff9a1a');}else{g.addColorStop(0,dis?'#9aa6b8':'#7fb4ff');g.addColorStop(1,dis?'#4a5568':'#2a5fd0');}
      hx.fillStyle=g;hx.fill();hx.lineWidth=2;hx.strokeStyle='#fff';hx.stroke();T(a,x+w/2,y+9,15,...GR.w,'c');UI.rects.push({x,y,w,h:36,act:()=>{UI.pAct=i;profileAct(p,i);}});});}
  else{rr(310,500,180,36,18);hx.fillStyle='#ff9a1a';hx.fill();hx.lineWidth=2;hx.strokeStyle='#fff';hx.stroke();T('CREATE PROFILE',400,509,15,...GR.w,'c');UI.rects.push({x:310,y:500,w:180,h:36,act:newProfile});}
  legend(p?'{LSud} PROFILE   {LSlr} ACTION   {x} OK   {o} BACK':'{LSud} PROFILE   {x} CREATE   {o} BACK');}
function drawChars(){frontBG();const p=PROFILES.list.find(x=>x.id===UI.charFor);header('acct','CHOOSE YOUR RIDER');if(p)T(p.name,760,38,16,...GR.w,'r');
  const sel=clamp(UI.menu,0,CHARS.length-1),wrap=(p&&p.id===PROFILES.active?BC.wrap:p?profData(p.id).bc.wrap:'stock')||'stock';
  CHARS.forEach((C,i)=>{const col=i%4,row=Math.floor(i/4),x=24+col*122,y=96+row*194,s=i===sel;
    bevel(x,y,114,184,s?.85:.6,s?'40,90,200':'16,30,84');if(s){rr(x-1,y-1,116,186,14);hx.lineWidth=3;hx.strokeStyle='#ffe14a';hx.stroke();}
    hx.drawImage(pvSnap('full|'+i+'|'+wrap,C.pal,wrap,'full',192),x-12,y+2,138,138);
    T(C.name,x+57,y+148,17,...(s?GR.y:GR.w),'c');if(p&&(p.char|0)===i)icon('success',x+98,y+16,24);UI.rects.push({x,y,w:114,h:184,i});});
  // the highlighted rider, big and spinning
  const C=CHARS[sel];bevel(518,96,258,378,.7,'16,30,84');pvTurntable(518,98,258,290,C.pal,wrap);
  T(C.name,647,392,28,...GR.y,'c');T(C.desc,647,430,12,...GR.w,'c');
  bevel(24,486,752,40,.7,'40,30,10');icon('tip',40,506,46);rich('YOUR RIDER CHANGES HOW YOU LOOK, NOT HOW YOU RIDE.',410,498,13,...GR.w,'c');
  legend('{LS} CHOOSE   {x} PICK RIDER   {o} BACK');}
// "playing as" chip on the main menu
function profileChip(){const p=PROFILE(),x=588;rr(x,14,196,46,16);hx.fillStyle='rgba(0,10,40,.55)';hx.fill();hx.lineWidth=2;hx.strokeStyle='rgba(255,255,255,.6)';hx.stroke();
  avatar(x+24,38,19,myChar().pal);T('PLAYING AS',x+48,18,10,...GR.k);T(p.name,x+48,31,18,...GR.y);UI.rects.push({x,y:14,w:196,h:46,act:()=>{UI.sub='profiles';UI.menu=PROFILES.list.indexOf(p);UI.pAct=0;}});}
