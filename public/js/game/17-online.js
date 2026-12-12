'use strict';
// ================= online races (2-4 riders through the relay server)
// The online server address is set near the very top of this file (BMX_ONLINE_SERVER).
// When the game is opened from the relay server's own address it connects there automatically.
const NET_SERVER=(()=>{let u=String(window.BMX_ONLINE_SERVER||'').trim();if(!u)return '';
  u=u.replace(/^https:\/\//i,'wss://').replace(/^http:\/\//i,'ws://');if(!/^wss?:\/\//i.test(u))u='wss://'+u;
  u=u.replace(/\/+$/,'');return /^wss?:\/\/[^/]+$/i.test(u)?u+'/live':u;})();
// when the game is shown inside a frame on another site (e.g. a Neocities page), that page passes its own address
// as #share=..., so room links point there instead of at the server
const NET_SHARE=HASHP.get('share')||'';
const netHashTail=()=>NET_SHARE?'&share='+encodeURIComponent(NET_SHARE):'';
const NET_BLOCKED_MSG='THIS SITE BLOCKS ONLINE PLAY. USE YOUR ONLINE PAGE INSTEAD';
document.addEventListener('securitypolicyviolation',e=>{if(String(e.violatedDirective||e.effectiveDirective).startsWith('connect-src')){NET.blocked=true;NET.err=NET_BLOCKED_MSG;NET.state='off';}});                       // ms: remote riders are drawn this far in the past, so they glide
const NET={ws:null,state:'off',id:0,token:'',code:'',host:false,room:null,offset:0,bestRtt:1e9,rtt:0,pongN:0,pingT:0,sendT:0,err:'',inRace:false,tries:0,leaving:false,name:''};
NET.name=PROFILE().name||'';   // your online name is your profile name
if(!NET.name)NET.name='RIDER'+(10+((Math.random()*89)|0));
const PAL=[{frame:'#ff6a14',grip:'#19b7ff',skin:'#ffc996',shirt:'#25c76a',pants:'#2f3f7d',sole:'#e2302c',helmet:'#ff2f62',col:'#ffe14a'},
  {frame:'#22d3ee',grip:'#ff3d8b',skin:'#e7a777',shirt:'#9b5cff',pants:'#2a2a30',sole:'#ffd21f',helmet:'#ffd21f',col:'#ff3d8b'},
  {frame:'#2a64d8',grip:'#ffe14a',skin:'#8d5a3b',shirt:'#e8302c',pants:'#1d1d24',sole:'#ffffff',helmet:'#2ee6ff',col:'#2ee6ff'},
  {frame:'#7cff4a',grip:'#ff2f62',skin:'#f2c6a0',shirt:'#ffe14a',pants:'#3a2a6a',sole:'#2ee6ff',helmet:'#7cff4a',col:'#7cff4a'}];
const serverNow=()=>Date.now()+NET.offset;
// a wrapped bike keeps its frame + grips; the rider's clothes still take the colours
function paint(r,pal){if(r!==player){applyWrap(r,null);setHead(r,pal.head);}for(const k in r.mats)if(pal[k]&&!(r.wrapId&&(k==='frame'||k==='grip')))r.mats[k].uniforms.color.value.set(pal[k]);}
function setTag(r,text,col){if(!r.tag)return;const cv=document.createElement('canvas');cv.width=128;cv.height=24;const g=cv.getContext('2d');g.font='italic bold 18px "Trebuchet MS",Tahoma,sans-serif';g.textAlign='center';g.lineWidth=5;g.strokeStyle='#000';g.strokeText(text,64,18);g.fillStyle=col;g.fillText(text,64,18);
  const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.NoColorSpace;t.magFilter=THREE.NearestFilter;r.tag.material.map=t;r.tag.material.needsUpdate=true;r.tag.scale.set(1.9,.36,1);}
// one pooled rider per slot, parked until someone takes that slot
const REMOTES=PAL.map((p,i)=>{const r=makeRacer({name:'P'+(i+1),num:String(i+1),...p,tag:'P'+(i+1),tagColor:p.col});r.remote=true;r.active=false;r.slot=i;r.snaps=[];r.mapCol=p.col;r.cb.isRemote=true;parkRemote(r);return r;});
player.mapCol='#ffe14a';
function parkRemote(r){if(r.S.bailing||r.rag){removeRag(r);r.S.bailing=false;}
  if(world.bodies.indexOf(r.cb)>=0)world.removeBody(r.cb);r.root.visible=false;r.shadow.visible=false;r.shadow2.visible=false;if(r.tag)r.tag.visible=false;if(r.bubble)r.bubble.visible=false;r.active=false;
  const i=racers.indexOf(r);if(i>=0)racers.splice(i,1);}
function kinematic(r){const b=r.cb;b.type=CANNON.Body.KINEMATIC;b.mass=0;b.updateMassProperties();b.velocity.setZero();}
function activateRemote(r,info){r.active=true;r.netId=info.id;r.name=info.name;r.snaps=[];r.finished=false;r.finishTime=Infinity;r.auto=false;r.item=null;r.roll=0;r.buff=null;r.broll=0;
  setTag(r,info.name,r.mapCol);if(world.bodies.indexOf(r.cb)<0)world.addBody(r.cb);r.root.visible=true;r.shadow.visible=true;kinematic(r);if(racers.indexOf(r)<0)racers.push(r);}
function hideBot(){for(const r of CPUS)racerOn(r,false);}
function showBot(){applyCpuSetup();}
const remoteById=id=>REMOTES.find(r=>r.active&&r.netId===id);

// ---------------------------------------------------------------- connection
function netURL(){const h=HASHP.get('server');if(h)return h;if(SET.server)return normServer(SET.server);if(NET_SERVER)return NET_SERVER;
  if(location.protocol==='http:'||location.protocol==='https:')return(location.protocol==='https:'?'wss://':'ws://')+location.host+'/live';return '';}
function netConnect(then){
  if(NET.ws&&NET.ws.readyState===1){then&&then();return;}
  const u=netURL();if(!u){NET.err='NO SERVER SET. OPEN THE GAME FROM YOUR SERVER LINK';return;}
  NET.state='connecting';NET.err='';NET.leaving=false;let ws;
  try{ws=new WebSocket(u);}catch(e){NET.state='off';NET.blocked=e&&e.name==='SecurityError';NET.err=NET.blocked?NET_BLOCKED_MSG:'CANNOT REACH THE SERVER';return;}
  NET.ws=ws;
  ws.onopen=()=>{NET.state='open';NET.tries=0;NET.bestRtt=1e9;NET.pongN=0;netPing();then&&then();};
  ws.onmessage=e=>{let m;try{m=JSON.parse(e.data);}catch(_){return;}netMsg(m);};
  ws.onclose=()=>{if(NET.ws!==ws)return;NET.ws=null;const was=NET.state;NET.state='off';
    if(NET.blocked){NET.err=NET_BLOCKED_MSG;return;}
    if(was==='connecting'&&!NET.leaving&&NET.tries<14){NET.tries++;NET.err='WAKING UP THE SERVER... (THIS CAN TAKE A MINUTE)';setTimeout(()=>{if(NET.state==='off'&&!NET.leaving)netConnect(then);},2500);return;}
    if(was==='connecting'&&!NET.leaving){NET.err='CANNOT REACH THE SERVER';return;}
    if(!NET.leaving)netDropped();};
  ws.onerror=()=>{};}
function netSend(m){if(NET.ws&&NET.ws.readyState===1)NET.ws.send(JSON.stringify(m));}
function netPing(){netSend({t:'ping',c:Date.now()});}
function netDropped(){const was=NET.inRace;netEndRace();NET.room=null;NET.code='';
  if(RACE.state!=='title')toTitle();UI.sub='online';UI.menu=0;NET.err=was?'CONNECTION LOST DURING THE RACE':'CONNECTION LOST';}
function netLeave(){NET.leaving=true;netSend({t:'leave'});const ws=NET.ws;NET.ws=null;NET.state='off';try{ws&&ws.close();}catch(e){}
  netEndRace();NET.room=null;NET.code='';NET.token='';UI.netMenu=false;if(RACE.state!=='title')toTitle();UI.sub='online';UI.menu=0;}
function netCreate(){netConnect(()=>netSend({t:'create',name:NET.name,map:MAPKEY}));}
function netJoin(code,token){netConnect(()=>netSend({t:'join',code,token:token||undefined,name:NET.name,map:MAPKEY}));}
function netWhere(){netSend({t:'where',where:NET.inRace?'race':'lobby',map:MAPKEY});}
function netCheckMap(){if(!NET.room||NET.inRace||UI.loading)return;
  if(NET.room.map!==MAPKEY){NET.leaving=true;UI.loading={k:NET.room.map,t:0,net:true,tip:MAPINFO[NET.room.map].tip||TIPS[(R()*TIPS.length)|0]};}}
function netMsg(m){
  switch(m.t){
    case 'pong':{const t=Date.now(),rtt=t-m.c,est=m.s+rtt/2-t;NET.rtt=rtt;
      if(NET.pongN<3||rtt<=NET.bestRtt+20){NET.offset=NET.pongN?NET.offset*.75+est*.25:est;NET.bestRtt=Math.min(NET.bestRtt,rtt);}NET.pongN++;break;}
    case 'joined':NET.id=m.id;NET.token=m.token;NET.room=m.room;NET.code=m.room.code;NET.host=m.room.host===m.id;NET.err='';
      if(!NET.pongN)NET.offset=m.s-Date.now();
      try{history.replaceState(null,'','#map='+MAPKEY+'&room='+NET.code+netHashTail());}catch(e){}
      if(RACE.state!=='title')toTitle();UI.sub='lobby';UI.menu=0;netWhere();netCheckMap();break;
    case 'room':NET.room=m.room;NET.host=m.room.host===NET.id;
      for(const r of REMOTES)if(r.active&&!m.room.players.some(p=>p.id===r.netId))netRemoveRider(r);
      netCheckMap();break;
    case 'left':{const r=remoteById(m.id);if(r)netRemoveRider(r);break;}
    case 'go':netGo(m);break;
    case 's':{const r=remoteById(m.id);if(r){r.snaps.push(m);if(r.snaps.length>40)r.snaps.shift();}break;}
    case 'e':netEvent(m);break;
    case 'err':NET.err=m.why||'ERROR';if(!NET.room&&NET.ws&&NET.state==='open'){}break;}}
function netRemoveRider(r){if(NET.inRace&&r.active)pop(r.name+' LEFT','#ff8a2a');removeRag(r);r.S.bailing=false;parkRemote(r);}

// ---------------------------------------------------------------- starting a race
function netGo(m){
  if(m.map!==MAPKEY){netCheckMap();return;}
  audioInit();NET.inRace=true;UI.sub=null;UI.netMenu=false;paused=false;
  for(const r of REMOTES)parkRemote(r);hideBot();
  const me=m.riders.find(x=>x.id===NET.id);player.netSlot=me?me.slot:0;if(NET.room)NET.room.mode=m.mode||NET.room.mode;paint(player,PAL[me?me.slot:0]);player.mapCol=PAL[me?me.slot:0].col;
  for(const info of m.riders)if(info.id!==NET.id)activateRemote(REMOTES[info.slot],info);
  newRace();if(player.wrapId)applyWrap(player,player.wrapId);dressRider(player,myChar().pal);netSend({t:'e',k:'wrap',w:BC.wrap});netSend({t:'e',k:'char',c:PROFILE().char|0});
  for(const r of racers){const slot=r===player?(me?me.slot:0):r.slot,row=slot>>1,k=Ns-7-row*5,lat=slot%2?1.7:-1.7;
    placeAt(r,k,lat);r.prog=-7-row*5;r.idx=k;if(r.remote){kinematic(r);r.auto=false;}}
  if(ARENA){for(const r of racers)if(r.remote)r.team=r.slot%2?'blue':'red';fyPlaceAll();}
  RACE.state='countdown';RACE.count=.6+clamp((m.at-serverNow())/1000,1,6);RACE.lastCount=4;snapCam();UI.hintT=10;
  netWhere();}
function netEndRace(){if(!NET.inRace&&!REMOTES.some(r=>r.active)){paint(player,PAL[0]);dressRider(player,myChar().pal);player.mapCol='#ffe14a';return;}
  NET.inRace=false;for(const r of REMOTES)parkRemote(r);showBot();paint(player,PAL[0]);dressRider(player,myChar().pal);player.mapCol='#ffe14a';}
function netToLobby(){netEndRace();toTitle();UI.sub='lobby';UI.menu=0;netWhere();netCheckMap();}

// ---------------------------------------------------------------- per-frame: send my rider, draw everyone else
const f2=x=>Math.round(x*100)/100,f3=x=>Math.round(x*1000)/1000;
function netTick(dt){
  if(!NET.ws||NET.state!=='open')return;
  NET.pingT-=dt;if(NET.pingT<=0){NET.pingT=NET.pongN<4?.5:3;netPing();}
  if(!NET.inRace)return;
  NET.sendT-=dt;
  if(NET.sendT<=0){NET.sendT=Math.max(NET.sendT+.033,0);const P=player,b=P.cb,S=P.S,A=S.air,q=b.quaternion;
    const fl=(S.grounded?1:0)|(S.pedaling?2:0)|(S.braking?4:0)|(S.charging?8:0)|(S.bailing?16:0);
    netSend({t:'s',ts:Math.round(serverNow()),p:[f3(b.position.x),f3(b.position.y),f3(b.position.z)],q:[f3(q.x),f3(q.y),f3(q.z),f3(q.w)],v:[f2(b.velocity.x),f2(b.velocity.y),f2(b.velocity.z)],
      sp:f2(S.speed),dl:f2(S.delta||0),fl,lv:f2(P.leanVis||0),tk:A&&A.cur?A.cur.id:0,tt:A&&A.cur?f2(A.cur.t):0,fp:A?f2(A.flip||0):0,
      pg:Math.round(P.prog*10)/10,lp:P.lapsDone,ix:P.idx,ft:P.finished?f2(P.finishTime):0,sh:P.shieldT>0?1:0,bo:P.boostT>0?1:0,hp:ARENA?Math.ceil(P.hp??100):undefined});}
  // other riders: predict where they are *now* from their last update (position + velocity), then ease any error away
  const now=serverNow(),kp=1-Math.exp(-dt*[14,9,5][SET.smooth]),kq=1-Math.exp(-dt*14);
  for(const r of REMOTES){if(!r.active||!r.snaps.length)continue;const sn=r.snaps,L=sn[sn.length-1],S=r.S,bd=r.cb;
    while(sn.length>4)sn.shift();
    r.prog=L.pg;r.lapsDone=L.lp;r.idx=L.ix;if(L.hp!=null)r.hp=L.hp;
    if(L.ft&&!r.finished){r.finished=true;r.finishTime=L.ft;netRemoteFinish(r);}
    const bailing=!!(L.fl&16);
    if(bailing&&!S.bailing){bd.type=CANNON.Body.DYNAMIC;bd.velocity.set(L.v[0],L.v[1],L.v[2]);bail(r);r.np=null;continue;}
    if(!bailing&&S.bailing){placeAt(r,L.ix,0);kinematic(r);r.VS.respawnT=1.2;r.np=null;}
    if(S.bailing)continue;
    const gr=!!(L.fl&1),age=clamp((now-L.ts)/1000,0,.3);
    const tx=L.p[0]+L.v[0]*age,tz=L.p[2]+L.v[2]*age;let ty=L.p[1]+L.v[1]*age-(gr?0:.5*G*age*age);
    if(gr)ty=Math.max(ty,heightAt(tx,tz)+COMY-.08);
    tq.set(L.q[0],L.q[1],L.q[2],L.q[3]);
    if(sn.length>1){const P=sn[sn.length-2],span=(L.ts-P.ts)/1000;     // keep turning at the rate they were turning
      if(span>.005&&span<.3){const yr=wrap(Math.atan2(2*(L.q[3]*L.q[1]+L.q[0]*L.q[2]),1-2*(L.q[1]*L.q[1]+L.q[2]*L.q[2]))-Math.atan2(2*(P.q[3]*P.q[1]+P.q[0]*P.q[2]),1-2*(P.q[1]*P.q[1]+P.q[2]*P.q[2])))/span;
        _q.setFromAxisAngle(UP,clamp(yr,-4,4)*age);tq.premultiply(_q);}}
    if(!r.np||(r.np.x-tx)**2+(r.np.z-tz)**2>25){r.np=new V3(tx,ty,tz);r.nq=tq.clone();}
    else{const np=r.np;np.x+=L.v[0]*dt;np.y+=L.v[1]*dt;np.z+=L.v[2]*dt;np.x+=(tx-np.x)*kp;np.y+=(ty-np.y)*kp;np.z+=(tz-np.z)*kp;r.nq.slerp(tq,kq);}
    bd.position.set(r.np.x,r.np.y,r.np.z);bd.quaternion.set(r.nq.x,r.nq.y,r.nq.z,r.nq.w);bd.velocity.set(L.v[0],L.v[1],L.v[2]);
    S.pos.copy(r.np);S.vel.set(L.v[0],L.v[1],L.v[2]);S.speed=L.sp;S.delta=L.dl;
    S.grounded=gr;S.pedaling=!!(L.fl&2);S.braking=!!(L.fl&4);S.charging=!!(L.fl&8);
    r.input.leanB=L.lv>.3;r.input.leanF=L.lv<-.3;r.input.leanAx=0;
    S.air=S.grounded?null:{cur:L.tk&&TRICKS[L.tk]?{id:L.tk,t:L.tt+age}:null,flip:L.fp,yaw0:heading(r)};
    for(const w of r.wheels){w.contact=S.grounded;w.vLong=L.sp;w.comp=.03;}
    r.shieldT=L.sh?2:0;if(L.bo)r.boostT=Math.max(r.boostT,.15);}}
// after the physics step: put remote riders back exactly where we drew them (the engine nudges moving bodies a little)
function netPost(){if(!NET.inRace)return;for(const r of REMOTES)if(r.active&&r.np&&!r.S.bailing){r.cb.position.set(r.np.x,r.np.y,r.np.z);r.cb.quaternion.set(r.nq.x,r.nq.y,r.nq.z,r.nq.w);}}
function netEvent(m){const r=remoteById(m.id);
  if(m.k==='box'){const b=BOXES[m.i];if(b&&b.t<=0){b.t=4;shatter(b.m.position);if(r&&near(r)>.02)sfx.pickup(near(r));}}
  else if(m.k==='item'&&r&&!r.S.bailing&&ITEMS[m.it]){r.item=m.it;r.roll=0;r.aim=m.a|0;useItem(r);}
  else if(m.k==='buff'&&r&&!r.S.bailing&&BUFFS[m.it]){r.buff=m.it;r.broll=0;useBuff(r);}
  else if(m.k==='char'&&r&&r.remote&&CHARS[m.c])dressRider(r,CHARS[m.c].pal);
  else if(m.k==='wrap'&&r&&r.remote)applyWrap(r,WRAP[m.w]&&m.w!=='stock'?m.w:null);
  else if(m.k==='burst'&&r&&!r.S.bailing){r.shieldT=Math.max(r.shieldT,.1);shieldBurst(r);}
  else if(ARENA&&(m.k==='ko'||m.k==='coin'||m.k==='drop'||m.k==='flag'||m.k==='crate'))fyNet(m,r);}
function netRemoteFinish(r){pop(r.name+' FINISHED!',r.mapCol);if(UI.results&&NET.inRace)UI.results=netResults(player);}
function raceRank(){return[...racers].sort((a,b)=>(a.finished&&b.finished)?a.finishTime-b.finishTime:a.finished?-1:b.finished?1:b.prog-a.prog);}
const ORD=n=>n+(['ST','ND','RD'][n-1]||'TH');
function netResults(r){const place=1+racers.filter(o=>o!==r&&o.finished&&o.finishTime<r.finishTime).length;
  return{win:place===1,title:ORD(place)+' PLACE'+(place===1?'!':''),lines:raceRank().map((o,i)=>[ORD(i+1)+'  '+(o===player?NET.name+' (YOU)':o.name),o.finished?fmt(o.finishTime):'STILL RIDING'])};}
function netOnFinish(r){r.auto=true;RACE.state='done';statFinish(r,true);UI.results=netResults(r);
  {const pl=1+racers.filter(o=>o!==r&&o.finished&&o.finishTime<r.finishTime).length;UI.results.lines.push(['CASH EARNED','+'+money(payout(pl,racers.length,true))]);}UI.results.win?sfx.win():sfx.lose();
  setTimeout(()=>{if(RACE.state==='done'){UI.resShow=true;UI.menu=0;}},1400);pop(UI.results.win?'WINNER!':'FINISH!',UI.results.win?'#ffe14a':'#2ee6ff');}

// ---------------------------------------------------------------- menus + screens
function netMenuItems(){
  if(UI.netMenu)return[['RESUME',()=>{UI.netMenu=false;}],['LEAVE ROOM',netLeave]];
  if(UI.sub==='online')return[['CREATE ROOM',netCreate],['JOIN ROOM',()=>{UI.typing={kind:'code',buf:''};}],['NAME: '+NET.name,()=>{UI.typing={kind:'name',buf:NET.name};}],['BACK',()=>{if(!NET.room)netLeave();UI.sub=null;UI.menu=0;NET.err='';}]];
  if(UI.sub==='lobby'){const R0=NET.room;if(!R0)return[['LEAVE ROOM',netLeave]];
    const fy=MAPINFO[R0.map]&&MAPINFO[R0.map].arena;
    return NET.host?[[fy?'START MATCH':'START RACE',()=>{NET.err='';netSend({t:'start'});}],[(fy?'ARENA: ':'TRACK: ')+MAPINFO[R0.map].name,()=>netCycleMap(1)],...(fy?[['MODE: '+FY_MODE_NAME[R0.mode||'ffa'],()=>netCycleMode(1)]]:[]),['LEAVE ROOM',netLeave]]:[['LEAVE ROOM',netLeave]];}
  if(NET.inRace&&RACE.state==='done'&&UI.resShow)return[['BACK TO LOBBY',netToLobby],['LEAVE ROOM',netLeave]];
  return null;}
const ALL_MAPS=[...MAP_KEYS,...FY_KEYS];
function netCycleMap(d){if(!NET.host||!NET.room)return;const i=ALL_MAPS.indexOf(NET.room.map);netSend({t:'map',map:ALL_MAPS[(i+d+ALL_MAPS.length)%ALL_MAPS.length]});}
function netCycleMode(d){if(!NET.host||!NET.room)return;const i=FY_MODES.indexOf(NET.room.mode||'ffa');netSend({t:'mode',mode:FY_MODES[(i+d+FY_MODES.length)%FY_MODES.length]});}
function netTypeKey(e){const T0=UI.typing,max=T0.kind==='code'?4:10;
  if(e.code==='Escape'){UI.typing=null;return;}
  if(e.code==='Backspace'){T0.buf=T0.buf.slice(0,-1);return;}
  if(e.code==='Enter'||e.code==='NumpadEnter'){UI.typing=null;
    if(T0.kind==='code'){if(T0.buf.length===4)netJoin(T0.buf);else NET.err='ROOM CODES ARE 4 CHARACTERS';}
    else{NET.name=(T0.buf.trim()||NET.name).slice(0,10).toUpperCase();PROFILE().name=NET.name;saveProfiles();}
    sfx.got();return;}
  const ch=(e.key||'').toUpperCase();if(ch.length===1&&/[A-Z0-9 ]/.test(ch)&&T0.buf.length<max&&!(T0.kind==='code'&&ch===' ')){T0.buf+=ch;sfx.tick2();}}
function drawTyping(){const T0=UI.typing;if(!T0)return;hx.fillStyle='rgba(0,0,16,.6)';hx.fillRect(0,0,800,600);
  bevel(200,220,400,150,.9,'26,58,170');T(T0.kind==='code'?'ENTER ROOM CODE':'ENTER YOUR NAME',400,236,20,...GR.w,'c');
  bevel(250,276,300,50,.8);T(T0.buf+(((clock*2)|0)%2?'_':' '),400,284,32,...GR.y,'c');rich(TYPE_HINT,400,340,11,...GR.k,'c');}
function drawOnline(){drawMenu(netMenuItems(),290);
  const msg=NET.state==='connecting'&&!NET.err?'CONNECTING...':NET.err;if(msg&&NET.err&&NET.state!=='connecting'){const mw=rich(msg,0,0,13,...GR.w,'l',-1);icon('warning',Math.round(400-mw/2-16),479,24);}if(msg)T(msg,400,470,13,...(NET.err&&NET.state!=='connecting'?GR.r:GR.c),'c');
  else T('RACE YOUR FRIENDS ON ANY NETWORK. CREATE A ROOM, THEN SHARE THE CODE.',400,470,12,...GR.k,'c');
  T('PLAYING AS  '+NET.name,400,500,12,...GR.w,'c');drawTyping();}
function drawLobby(){const R0=NET.room;T('ONLINE LOBBY',400,22,40,...GR.y,'c');
  if(!R0){T(NET.err||'CONNECTING...',400,280,16,...GR.w,'c');return;}
  bevel(40,86,340,318,.75);T('ROOM CODE',210,98,14,...GR.k,'c');T(R0.code,210,116,64,...GR.y,'c');
  const link=NET_SHARE?NET_SHARE+'#room='+R0.code:(location.protocol==='http:'||location.protocol==='https:')?location.origin+location.pathname+'#room='+R0.code:'';
  if(link){T('OR SHARE THIS LINK:',210,196,11,...GR.k,'c');T(link.replace(/^https?:\/\//,''),210,212,link.length>40?10:12,...GR.c,'c');}
  hx.fillStyle='#05060c';hx.fillRect(60,240,300,120);drawThumb(R0.map,210,300,250,100,4);
  T(MAPINFO[R0.map].name,210,366,16,...GR.w,'c');rich(MAPINFO[R0.map].arena?FY_MODE_NAME[R0.mode||'ffa']+(NET.host?'   {LSlr} CHANGE':''):MAPINFO[R0.map].id+(NET.host?'   {LSlr} CHANGE':''),210,386,11,...GR.k,'c');
  bevel(400,86,360,318,.75);const pl=[...R0.players].sort((a,b)=>a.slot-b.slot);T('RIDERS  '+pl.length+'/4',580,98,14,...GR.k,'c');
  for(let s=0;s<4;s++){const p=pl.find(x=>x.slot===s),y=126+s*68;bevel(414,y,332,58,.5,p&&p.id===NET.id?'26,58,170':'0,0,0');
    hx.fillStyle=PAL[s].col;hx.fillRect(424,y+10,8,38);
    if(!p){T('- OPEN -',580,y+18,14,...GR.k,'c');continue;}
    T(p.name+(p.id===NET.id?'  (YOU)':''),444,y+8,18,...GR.w);if(p.id===R0.host){bevel(668,y+8,66,18,.8,'120,90,10');T('HOST',701,y+8,12,...GR.y,'c');}
    const st=!p.on?['RECONNECTING...',GR.r]:p.where==='race'?['RACING',GR.c]:p.map===R0.map?['READY',GR.g]:['LOADING TRACK...',GR.k];T(st[0],444,y+34,12,...st[1]);}
  const allReady=pl.every(p=>!p.on||(p.where==='lobby'&&p.map===R0.map));
  const status=NET.err||(R0.state==='race'?'A RACE IS STILL GOING. HANG TIGHT...':!allReady?'WAITING FOR EVERYONE TO LOAD THE TRACK...':NET.host?(pl.length<2?'WAITING FOR RIDERS... (YOU CAN ALSO START SOLO)':'EVERYONE IS READY. START WHEN YOU LIKE!'):'WAITING FOR THE HOST TO START...');
  if(NET.err){const mw=rich(status,0,0,13,...GR.w,'l',-1);icon('warning',Math.round(400-mw/2-16),423,24);}T(status,400,NET.host&&MAPINFO[R0.map].arena?400:414,13,...(NET.err?GR.r:GR.w),'c');{const it=netMenuItems();drawMenu(it,it.length>3?424:448);}
  rich(NET.host?'{LSud} SELECT   {x} OK   {LSlr} TRACK':'{x} OK',10,578,11,...GR.k);T('PING '+Math.round(NET.rtt)+' MS',790,578,11,...GR.k,'r');}
function drawNetMenu(){hx.fillStyle='rgba(0,0,16,.5)';hx.fillRect(0,0,800,600);T('ONLINE RACE',400,170,48,...GR.w,'c');T('THE RACE KEEPS GOING WHILE THIS MENU IS OPEN',400,236,13,...GR.k,'c');drawMenu(netMenuItems(),300);}
// arriving from a shared link (#room=CODE) or coming back after a track change (#room=CODE&tok=...)
{const NR=HASHP.get('room'),NT=HASHP.get('tok');if(NR&&!AUTOGO){UI.sub='online';netJoin(NR.toUpperCase(),NT);}}
