'use strict';
// ================= utils
const V3=THREE.Vector3;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const wrap=a=>{a=(a+Math.PI)%(2*Math.PI);if(a<0)a+=2*Math.PI;return a-Math.PI;};
const approach=(v,t,m)=>{const d=t-v;return Math.abs(d)<=m?t:v+Math.sign(d)*m;};
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const R=rng(7);
const fmt=t=>{if(!isFinite(t))return '--';const m=Math.floor(t/60),s=t-m*60;return m+':'+(s<10?'0':'')+s.toFixed(2);};

// ================= constants
const W=800,H=600,G=14,COMY=0.8,HEADS=1.3;
const PEDAL_ACC=11,MAX_SPEED=18,SPIN_RATE=8,FLIP_RATE=8.5;
const TW=8,WORLD=125;let LAPS=3;
const UP=new V3(0,1,0);

// ================= maps (one track is built per boot; picking another track reloads behind a PS2-style loading screen)
const MAP_KEYS=['meadow','aztec','christmas'];
// fightyards: closed combat arenas you still ride your BMX around (fy_ like the old CS maps)
const FY_KEYS=['fy_skatepark','fy_christmas'];
const MAPINFO={
  meadow:{id:'br_meadow',name:'MEADOW FIGURE 8',blurb:'THE CLASSIC. HAY BALES, CONES AND TWO BIG TABLETOPS.',thumb:'#d8b07a',bg:'#3c5a2a'},
  aztec:{id:'br_aztec',name:'AZTEC RUINS',blurb:'A JUNGLE TEMPLE RUN. DODGE THE BOULDER, SKIP THE MUD.',tip:'MUD PITS SLOW YOU RIGHT DOWN. STAY ON THE DRY SIDE!',thumb:'#e09a62',bg:'#23452c'},
  christmas:{id:'br_christmas',name:'CHRISTMAS VILLAGE',blurb:'SNOW, BLACK ICE AND A TOY TRAIN THAT WAITS FOR NOBODY.',tip:'ICE KILLS YOUR GRIP. LINE UP YOUR TURN BEFORE YOU HIT IT',thumb:'#eef4ff',bg:'#2a3466'},
  fy_skatepark:{id:'fy_skatepark',name:'SKATEPARK',blurb:'CONCRETE BANKS, A FUNBOX AND KICKERS. NOWHERE TO HIDE.',tip:'RIDE UP THE BANKS TO TURN AROUND FAST',thumb:'#c9ccd4',bg:'#3a3f52',arena:true,base:'meadow'},
  fy_christmas:{id:'fy_christmas',name:'CHRISTMAS SQUARE',blurb:'A SNOWY TOWN SQUARE WITH A GIANT TREE AND A SLIPPERY ICE RINK.',tip:'THE ICE RINK IS FAST BUT YOU CAN\'T TURN ON IT',thumb:'#eef4ff',bg:'#2a3466',arena:true,base:'christmas'}};
const HASHP=new URLSearchParams(location.hash.slice(1));
let MAPKEY=HASHP.get('map');
if(!MAPINFO[MAPKEY]){try{MAPKEY=localStorage.getItem('bmxm_map');}catch(e){}}
if(!MAPINFO[MAPKEY])MAPKEY='meadow';
const ARENA=!!MAPINFO[MAPKEY].arena,THEMEKEY=MAPINFO[MAPKEY].base||MAPKEY;
const AUTOGO=HASHP.get('go')==='1';
if(AUTOGO){try{history.replaceState(null,'','#map='+MAPKEY+(HASHP.get('share')?'&share='+encodeURIComponent(HASHP.get('share')):''));}catch(e){}}
function crCurve(P){const n=P.length;return u=>{const t=(((u%1)+1)%1)*n,i=Math.floor(t),f=t-i,p0=P[(i-1+n)%n],p1=P[i%n],p2=P[(i+1)%n],p3=P[(i+2)%n],f2=f*f,f3=f2*f;
  return[0,1].map(k=>.5*(2*p1[k]+(-p0[k]+p2[k])*f+(2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*f2+(-p0[k]+3*p1[k]-3*p2[k]+p3[k])*f3));};}
const CURVES={
  meadow:u=>{const t=3*Math.PI/2+.5+u*Math.PI*2,s=Math.sin(t),c=Math.cos(t),d=1+s*s;return[62*c/d,62*s*c/d*1.3];},
  aztec:crCurve([[-30,-58],[10,-60],[45,-55],[70,-38],[76,-10],[64,14],[54,34],[60,58],[42,77],[14,80],[-8,68],[-20,48],[-44,44],[-68,34],[-80,8],[-74,-22],[-58,-46]]),
  christmas:crCurve([[-40,-52],[0,-56],[38,-52],[64,-34],[72,-6],[62,20],[66,46],[48,68],[18,68],[-2,52],[-28,58],[-58,52],[-74,26],[-74,-6],[-62,-36]]),
  // arenas keep a hidden loop round the middle (the game's track maths still wants one)
  fy_skatepark:u=>[22*Math.cos(u*Math.PI*2),22*Math.sin(u*Math.PI*2)],fy_christmas:u=>[22*Math.cos(u*Math.PI*2),22*Math.sin(u*Math.PI*2)]};
// jumps, surface patches and moving hazards, placed by arc-length fraction (f) or curve parameter (u)
const MAPDEF={
  meadow:{jumps:[{u:.3536},{u:.8536}],zones:[],hz:null},
  aztec:{jumps:[{f:.062,h:1.2,lk:2.8},{f:.711}],
    zones:[{f0:.29,f1:.322,l0:.3,l1:4.1,t:'mud'},{f0:.815,f1:.845,l0:-4.1,l1:-.3,t:'mud'},{f0:.425,f1:.44,l0:-4.1,l1:4.1,t:'mud'}],
    hz:{type:'boulder',f:.526}},
  christmas:{jumps:[{f:.065},{f:.27,h:1.15}],
    zones:[{f0:.64,f1:.69,l0:-4.1,l1:4.1,t:'ice'},{f0:.357,f1:.385,l0:.2,l1:4.1,t:'ice'},{f0:.94,f1:.955,l0:-4.1,l1:-.2,t:'ice'}],
    hz:{type:'train',f:.877}},
  fy_skatepark:{jumps:[],zones:[],hz:null},fy_christmas:{jumps:[],zones:[],hz:null}};
const MD=MAPDEF[MAPKEY];
const LOOK={
  meadow:{fog:'#9d94b0',fn:70,ff:270,sun:[-60,40,-80],sunC:[.74,.68,.56],sky:[.58,.56,.66],gnd:[.36,.37,.29],flare:1,sunCol:'#fff3c8'},
  aztec:{fog:'#a9c2a0',fn:55,ff:245,sun:[55,62,-45],sunC:[.66,.6,.44],sky:[.5,.57,.5],gnd:[.3,.34,.22],flare:1,sunCol:'#fff6d0'},
  christmas:{fog:'#aea7cc',fn:50,ff:235,sun:[-70,18,-62],sunC:[.66,.48,.46],sky:[.66,.7,.86],gnd:[.44,.42,.55],flare:.55,sunCol:'#ffc9b0'}}[THEMEKEY];
// ---- profiles: every profile keeps its own records, stats, certificates and Briefcase.
// Profile 1 uses the original save keys (so older saves carry straight over); the others use bmxm_p<id>_...
const PROFILES=(()=>{try{const p=JSON.parse(localStorage.getItem('bmxm_profiles')||'null');if(p&&p.list&&p.list.length){if(!p.list.some(x=>x.id===p.active))p.active=p.list[0].id;return p;}}catch(e){}
  let nm='';try{nm=localStorage.getItem('bmxm_name')||'';}catch(e){}
  return{active:1,next:2,list:[{id:1,name:(nm||'RIDER').toUpperCase().slice(0,10),char:0,created:Date.now()}]};})();
const PK=(k,id=PROFILES.active)=>id===1?'bmxm_'+k:'bmxm_p'+id+'_'+k;
const PROFILE=()=>PROFILES.list.find(p=>p.id===PROFILES.active)||PROFILES.list[0];
function saveProfiles(){try{localStorage.setItem('bmxm_profiles',JSON.stringify(PROFILES));}catch(e){}}
const BEST_KEY=PK('besttime'+(MAPKEY==='meadow'?'':'_'+MAPKEY));
function bestOf(k){try{return +localStorage.getItem(PK('besttime'+(k==='meadow'?'':'_'+k)))||Infinity;}catch(e){return Infinity;}}
function skyTex(key){return tex(512,256,(g,w,h)=>{
  const stops=key==='aztec'?[[0,'#3d88cc'],[.3,'#78b8e2'],[.44,'#cfe4dc'],[.5,'#eef0cc'],[.52,'#a9c2a0'],[1,'#a9c2a0']]
    :[[0,'#121a44'],[.18,'#262c6a'],[.33,'#5c4a94'],[.43,'#c07ca6'],[.49,'#f4b49a'],[.52,'#aea7cc'],[1,'#aea7cc']];
  const gr=g.createLinearGradient(0,0,0,h);for(const [o,c] of stops)gr.addColorStop(o,c);g.fillStyle=gr;g.fillRect(0,0,w,h);
  const r=rng(key==='aztec'?11:23);
  if(key==='christmas'){for(let i=0;i<260;i++){const y=r()*h*.36,a=.25+r()*.75*(1-y/(h*.36));g.fillStyle=`rgba(255,255,255,${a})`;g.fillRect(r()*w|0,y|0,r()<.1?2:1,r()<.1?2:1);}
    for(let i=0;i<14;i++){const x=r()*w,y=h*(.36+r()*.1),rw=40+r()*90;const cg=g.createRadialGradient(x,y,0,x,y,rw);cg.addColorStop(0,'rgba(255,190,200,.28)');cg.addColorStop(1,'rgba(255,190,200,0)');g.save();g.scale(1,.25);g.translate(0,y*3);g.fillStyle=cg;g.beginPath();g.arc(x,y,rw,0,7);g.fill();g.restore();}}
  else{for(let i=0;i<46;i++){const x=r()*w,y=h*(.22+r()*.24),rw=10+r()*26;const cg=g.createRadialGradient(x,y-rw*.2,0,x,y,rw);cg.addColorStop(0,'rgba(255,255,255,.95)');cg.addColorStop(.6,'rgba(250,252,255,.6)');cg.addColorStop(1,'rgba(240,245,255,0)');
    g.fillStyle=cg;g.beginPath();g.ellipse(x,y,rw*1.6,rw*.7,0,0,7);g.fill();}}});}

// ================= renderer: 2005 budget PC pipeline
// per-vertex (Gouraud) lighting, no gamma correction, bilinear textures with hard mip steps, 16-bit (RGB565) colour with ordered dither
THREE.ColorManagement.enabled=false;
const canvas=document.getElementById('c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
renderer.setPixelRatio(1);renderer.setSize(W,H,false);renderer.outputColorSpace=THREE.LinearSRGBColorSpace;
const rt=new THREE.WebGLRenderTarget(W,H,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});
const post=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:{tD:{value:rt.texture},flash:{value:0},dith:{value:1}},depthTest:false,depthWrite:false,
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`uniform sampler2D tD;uniform float flash;uniform float dith;varying vec2 vUv;
  float b2(vec2 a){a=floor(a);return fract(dot(a,vec2(.5,a.y*.75)));}float b4(vec2 a){return b2(.5*a)*.25+b2(a);}
  void main(){vec3 c=texture2D(tD,vUv).rgb+flash;vec3 q=vec3(31.,63.,31.);if(dith>.5)c=floor(c*q+b4(gl_FragCoord.xy)*.94)/q;gl_FragColor=vec4(clamp(c,0.,1.),1.);}`}));
const postScene=new THREE.Scene(),postCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);postScene.add(post);
const loader=new THREE.TextureLoader();
const IMGC={};
function img(key){if(IMGC[key])return IMGC[key];const t=IMGC[key]=loader.load(ASSETS[key]);t.colorSpace=THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapNearestFilter;t.anisotropy=1;return t;}
const scene=new THREE.Scene();
const FOGC=new THREE.Color(LOOK.fog);
scene.fog=new THREE.Fog(FOGC,LOOK.fn,LOOK.ff);
const camera=new THREE.PerspectiveCamera(68,W/H,0.25,440);   // near plane not too close: keeps the ground layers from flickering
const sunDir=new V3(...LOOK.sun).normalize();
const tSky=THEMEKEY==='meadow'?img('sky'):skyTex(THEMEKEY);tSky.wrapS=THREE.MirroredRepeatWrapping;tSky.wrapT=THREE.ClampToEdgeWrapping;tSky.repeat.set(4,1);tSky.minFilter=THREE.LinearFilter;tSky.generateMipmaps=false;
const sky=new THREE.Mesh(new THREE.SphereGeometry(380,24,16),new THREE.MeshBasicMaterial({map:tSky,side:THREE.BackSide,depthWrite:false,fog:false}));
sky.renderOrder=-1;scene.add(sky);
// one shared light rig, evaluated per vertex like a fixed-function T&L card
const LIT={uSun:{value:sunDir.clone()},uSunC:{value:new THREE.Color(...LOOK.sunC)},uSky:{value:new THREE.Color(...LOOK.sky)},uGnd:{value:new THREE.Color(...LOOK.gnd)},
  uFogC:{value:FOGC},uFogN:{value:LOOK.fn},uFogF:{value:LOOK.ff}};
const VLIT_VS=`uniform vec3 uSun,uSunC,uSky,uGnd;uniform float uFogN,uFogF,spec,shin,unlit;uniform vec2 rep;
varying vec2 vUv;varying vec3 vCol;varying vec3 vSpec;varying float vFog;
void main(){vec4 p=vec4(position,1.);vec3 n=normal;
#ifdef USE_INSTANCING
p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
#endif
vec4 wp=modelMatrix*p;vec3 N=normalize(mat3(modelMatrix)*n);
float d=max(dot(N,uSun),0.);vCol=mix(uGnd,uSky,N.y*.5+.5)+uSunC*d;
if(unlit>.5)vCol=vec3(1.);
#ifdef USE_INSTANCING_COLOR
vCol*=instanceColor;
#endif
vec3 V=normalize(cameraPosition-wp.xyz),Hh=normalize(uSun+V);vSpec=vec3(spec*pow(max(dot(N,Hh),0.),shin))*step(0.,dot(N,uSun));
vec4 mv=viewMatrix*wp;gl_Position=projectionMatrix*mv;vFog=clamp((-mv.z-uFogN)/(uFogF-uFogN),0.,1.);vUv=uv*rep;}`;
const VLIT_FS=`uniform sampler2D map;uniform bool hasMap;uniform vec3 color,uFogC;uniform float opacity,alphaTest;
varying vec2 vUv;varying vec3 vCol;varying vec3 vSpec;varying float vFog;
void main(){vec4 t=hasMap?texture2D(map,vUv):vec4(1.);vec4 c=vec4(color,opacity)*t;if(c.a<alphaTest)discard;
c.rgb=c.rgb*vCol+vSpec;c.rgb=mix(c.rgb,uFogC,vFog);gl_FragColor=c;}`;
function vmat(o={}){const map=o.map||null;
  const u={...LIT,map:{value:map},hasMap:{value:!!map},color:{value:new THREE.Color(o.color??'#ffffff')},opacity:{value:o.opacity??1},alphaTest:{value:o.alphaTest||0},
    spec:{value:o.spec||0},shin:{value:o.shin||20},unlit:{value:o.unlit?1:0},rep:{value:map&&map.repeat?map.repeat:new THREE.Vector2(1,1)}};
  const m=new THREE.ShaderMaterial({uniforms:u,vertexShader:VLIT_VS,fragmentShader:VLIT_FS,side:o.side||THREE.FrontSide,transparent:!!o.transparent,depthWrite:o.depthWrite!==false,
    polygonOffset:!!o.polygonOffset,polygonOffsetFactor:o.polygonOffsetFactor||0,polygonOffsetUnits:o.polygonOffsetUnits||0});
  m.color=u.color.value;return m;}
const specOf=c=>{const k=new THREE.Color(c);return(k.r+k.g+k.b)/3;};
const phm=o=>vmat({color:o.color,map:o.map,shin:o.shininess||30,spec:o.specular?specOf(o.specular)*.8:.25,transparent:o.transparent,opacity:o.opacity,depthWrite:o.depthWrite,
  polygonOffset:o.polygonOffset,polygonOffsetFactor:o.polygonOffsetFactor,polygonOffsetUnits:o.polygonOffsetUnits,side:o.side});

// ================= textures
function tex(w,h,draw,clampWrap){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.NoColorSpace;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapNearestFilter;t.anisotropy=1;
  t.wrapS=t.wrapT=clampWrap?THREE.ClampToEdgeWrapping:THREE.RepeatWrapping;return t;}
function speck(g,w,h,n,cols){for(let i=0;i<n;i++){g.fillStyle=cols[(R()*cols.length)|0];g.fillRect((R()*w)|0,(R()*h)|0,1+(R()<.2?1:0),1);}}
const tDirt=tex(64,64,(g,w,h)=>{g.fillStyle='#a87a4c';g.fillRect(0,0,w,h);speck(g,w,h,1100,['#9a6c40','#b88a59','#8d6139','#c49866','#7f5631']);
  for(const x of[18,23,41,46]){for(let y=0;y<h;y++){g.fillStyle=`rgba(70,45,25,${.18+R()*.12})`;g.fillRect(x+((R()*2)|0),y,2,1);}}
  for(let i=0;i<10;i++){g.fillStyle='rgba(255,240,210,.18)';g.fillRect((R()*w)|0,(R()*h)|0,2,2);}});
const tRamp=tex(64,64,(g,w,h)=>{g.fillStyle='#b4825a';g.fillRect(0,0,w,h);speck(g,w,h,900,['#a4744d','#c39368','#966842']);
  for(let i=0;i<6;i++){g.fillStyle='rgba(60,40,20,.12)';g.fillRect(0,(R()*h)|0,w,1);}});
const tWood=tex(64,64,(g,w,h)=>{g.fillStyle='#c4925a';g.fillRect(0,0,w,h);
  for(let y=0;y<h;y+=2){g.fillStyle=`rgba(${100+R()*40|0},60,25,${.08+R()*.18})`;g.fillRect(0,y,w,1);}
  const cs=['#ff3d8b','#2ee6ff','#ffe14a','#7cff4a','#ffffff','#9b5cff'];
  for(let i=0;i<7;i++){const c=cs[(R()*cs.length)|0];g.fillStyle=c;g.globalAlpha=.85;const x=R()*w,y=R()*h,r=3+R()*8;g.beginPath();g.arc(x,y,r,0,7);g.fill();g.fillRect(x-1,y,2,r+4+R()*10);}
  g.globalAlpha=1;});
const tGrass=tex(32,32,(g,w,h)=>{g.fillStyle='#5f9e3e';g.fillRect(0,0,w,h);speck(g,w,h,300,['#4f8c33','#6fb04a','#7cbf52','#47802e']);});
const tWin=tex(32,32,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);for(let y=3;y<h;y+=8)for(let x=3;x<w;x+=8){g.fillStyle=R()<.25?'#ffe9a8':'#6f8496';g.fillRect(x,y,5,5);}});
const tCurb=tex(4,16,(g)=>{for(let i=0;i<4;i++){g.fillStyle=i%2?'#f4f4f4':'#e0302c';g.fillRect(0,i*4,4,4);}});
const tCheck=tex(16,4,(g)=>{for(let y=0;y<4;y++)for(let x=0;x<16;x++){g.fillStyle=(x+y)%2?'#111':'#fafafa';g.fillRect(x,y,1,1);}},true);
const tStraw=tex(32,16,(g,w,h)=>{g.fillStyle='#e2c25a';g.fillRect(0,0,w,h);speck(g,w,h,240,['#cfa944','#f0d77a','#b8923a']);g.fillStyle='#8a6a2a';g.fillRect(0,5,w,1);g.fillRect(0,11,w,1);});
const tCrowd=tex(64,16,(g,w,h)=>{g.fillStyle='#4a5160';g.fillRect(0,0,w,h);const cs=['#ff3d8b','#2ee6ff','#ffe14a','#7cff4a','#ff7a1a','#ffffff','#9b5cff','#e0302c'];
  for(let y=2;y<h;y+=5)for(let x=1;x<w;x+=3){g.fillStyle=cs[(R()*cs.length)|0];g.fillRect(x,y+1,2,3);g.fillStyle='#ffc996';g.fillRect(x,y-1,2,2);}});
function mural(text,bg,c1,c2,seed){const r=rng(seed);return tex(256,64,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);
  const cs=['#ff3d8b','#2ee6ff','#ffe14a','#7cff4a','#9b5cff','#ff7a1a'];
  for(let i=0;i<26;i++){g.fillStyle=cs[(r()*cs.length)|0];g.globalAlpha=.5;g.beginPath();g.arc(r()*w,r()*h,4+r()*16,0,7);g.fill();}
  g.globalAlpha=1;g.font='italic bold 44px "Trebuchet MS",Tahoma,sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
  g.lineWidth=11;g.strokeStyle='#111';g.strokeText(text,w/2,h/2+3,236);
  const gr=g.createLinearGradient(0,12,0,52);gr.addColorStop(0,c1);gr.addColorStop(1,c2);g.fillStyle=gr;g.fillText(text,w/2,h/2+3,236);
  g.lineWidth=2;g.strokeStyle='rgba(255,255,255,.9)';g.strokeText(text,w/2-1,h/2+1,236);},true);}
const tDust=tex(16,16,(g)=>{g.fillStyle='#fff';g.beginPath();g.arc(8,8,6,0,7);g.fill();g.fillStyle='rgba(255,255,255,.5)';g.beginPath();g.arc(8,8,8,0,7);g.fill();},true);
const tShadow=tex(32,32,(g)=>{const gr=g.createRadialGradient(16,16,2,16,16,16);gr.addColorStop(0,'rgba(0,0,0,1)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,32,32);},true);

// ================= materials + builders
const lam=(c,o={})=>vmat({color:c,...o});
const ph=(c,sh=60,sp='#777777',o={})=>vmat({color:c,shin:sh,spec:specOf(sp)*.75,...o});
function bannerTex(key,text,col){const c=document.createElement('canvas');c.width=256;c.height=64;const g=c.getContext('2d');const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.NoColorSpace;t.anisotropy=1;
  const im=new Image();im.onload=()=>{g.drawImage(im,0,0,256,256,0,0,256,64);g.fillStyle='rgba(255,255,255,.18)';g.fillRect(0,4,256,3);g.fillRect(0,57,256,3);
    g.font='italic bold 34px "Trebuchet MS",Tahoma,sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=6;g.strokeStyle='rgba(0,0,0,.55)';g.strokeText(text,128,33,232);g.fillStyle=col;g.fillText(text,128,33,232);t.needsUpdate=true;};im.src=ASSETS[key];return t;}
const DS=THREE.DoubleSide;
const mDirt=lam('#fff',{map:tDirt,side:DS});
let mRamp=lam('#fff',{map:tRamp,side:DS});
let mWood=lam('#fff',{map:tWood,side:DS});
const mMetal=ph('#c9d0d8',110,'#ffffff');let mLip=mMetal;
class GB{constructor(){this.p=[];this.u=[];}
  tri(a,b,c,ua,ub,uc){this.p.push(...a,...b,...c);this.u.push(...ua,...ub,...uc);}
  quad(a,b,c,d,ua,ub,uc,ud){this.tri(a,b,c,ua,ub,uc);this.tri(a,c,d,ua,uc,ud);}
  geo(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2));g.computeVertexNormals();return g;}}
const _ld=new V3();
function limb(m,a,b){_ld.subVectors(b,a);const L=_ld.length()||1e-4;m.position.copy(a).addScaledVector(_ld,.5);m.scale.set(1,L,1);m.quaternion.setFromUnitVectors(UP,_ld.multiplyScalar(1/L));}
function tube(a,b,r,mat,s=5){const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,1,s),mat);limb(m,a,b);return m;}

// ================= track centreline (sampled from the map's curve, resampled to 1 m steps)
const TX=[],TZ=[],DX=[],DZ=[],RX=[],RZ=[],CV=[];
{const C=CURVES[MAPKEY],dn=[],ND=8000;let L=0;const cum=[0];
 for(let i=0;i<=ND;i++){dn.push(C(i/ND));if(i)cum.push(L+=Math.hypot(dn[i][0]-dn[i-1][0],dn[i][1]-dn[i-1][1]));}
 const N=Math.round(L);let j=0;
 for(let k=0;k<N;k++){const s=k*L/N;while(cum[j+1]<s)j++;const f=(s-cum[j])/(cum[j+1]-cum[j]);TX.push(dn[j][0]+(dn[j+1][0]-dn[j][0])*f);TZ.push(dn[j][1]+(dn[j+1][1]-dn[j][1])*f);}}
const Ns=TX.length;
for(let k=0;k<Ns;k++){const a=(k-1+Ns)%Ns,b=(k+1)%Ns;let dx=TX[b]-TX[a],dz=TZ[b]-TZ[a];const l=Math.hypot(dx,dz);dx/=l;dz/=l;DX.push(dx);DZ.push(dz);RX.push(-dz);RZ.push(dx);}
for(let k=0;k<Ns;k++){const b=(k+2)%Ns,a=(k-2+Ns)%Ns;CV.push(wrap(Math.atan2(DX[b],DZ[b])-Math.atan2(DX[a],DZ[a]))/4);}
const nearIdx=(x,z,g,back,fwd)=>{let bi=g,bd=1e9;for(let o=-back;o<=fwd;o++){const k=((g+o)%Ns+Ns)%Ns,d=(TX[k]-x)**2+(TZ[k]-z)**2;if(d<bd){bd=d;bi=k;}}return{i:bi,d:bd};};
const idxOfU=u=>{const p=CURVES[MAPKEY](u);return nearIdx(p[0],p[1],0,0,Ns-1).i;};
const minTrackDist=(x,z)=>{let bd=1e9;for(let k=0;k<Ns;k+=2){const d=(TX[k]-x)**2+(TZ[k]-z)**2;if(d<bd)bd=d;}return Math.sqrt(bd);};

// ================= physics world (cannon-es)
const STEP=1/120;
const world=new CANNON.World({gravity:new CANNON.Vec3(0,-G,0)});
world.broadphase=new CANNON.SAPBroadphase(world);world.allowSleep=true;world.solver.iterations=12;
world.defaultContactMaterial.friction=.45;world.defaultContactMaterial.restitution=.15;
const G_GROUND=1,G_BIKE=2,G_PROP=4,G_RAG=8,G_WALL=16;
{const gb=new CANNON.Body({mass:0,collisionFilterGroup:G_GROUND,collisionFilterMask:G_BIKE|G_PROP|G_RAG});gb.addShape(new CANNON.Plane());gb.quaternion.setFromEuler(-Math.PI/2,0,0);gb.isGround=true;world.addBody(gb);}
const BALES=[],CONES=[],_o3=new THREE.Object3D();let baleMesh;
const MASS=75,TORSO_OFF=new CANNON.Vec3(0,1.25-COMY,-.05),HEAD_OFF=new CANNON.Vec3(0,1.68-COMY,.12),Q_WHEEL=new CANNON.Quaternion();Q_WHEEL.setFromEuler(0,0,Math.PI/2);
let IX=19,IY=6.4,IZ=16.6;
