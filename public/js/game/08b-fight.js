'use strict';
// ================= fightyard matches: health, knockouts, respawns and the four modes
const FY_MODES=['ffa','tdm','cash','ctf'];
const FY_MODE_NAME={ffa:'FREE FOR ALL',tdm:'TEAM DEATHMATCH',cash:'CASH GRAB',ctf:'CAPTURE THE FLAG'};
const FY_MODE_DESC={ffa:'EVERY RIDER FOR THEMSELVES. FIRST TO 10 KNOCKOUTS WINS.',tdm:'RED TEAM VS BLUE TEAM. FIRST TEAM TO 15 KNOCKOUTS WINS.',
  cash:'GRAB THE COINS. HITS KNOCK CASH OUT OF RIDERS. RICHEST RIDER WINS.',ctf:'STEAL THE OTHER TEAM\'S FLAG AND BRING IT HOME. FIRST TO 3 CAPTURES.'};
const FY_LIMIT={ffa:10,tdm:15,cash:0,ctf:3};
const FY_TIMES=[120,180,300];
const TEAMC={red:'#ff3d3d',blue:'#3a8bff'},TEAMN={red:'RED',blue:'BLUE'};
const MATCH={mode:'ffa',t:0,len:180,over:false,score:{red:0,blue:0},feed:[],coins:[],coinN:0,dropN:0,flags:null,crates:new Set(),endT:0};
const teamMode=()=>MATCH.mode==='tdm'||MATCH.mode==='ctf';
const sameTeam=(a,b)=>a===b||(teamMode()&&a.team&&a.team===b.team);
const fyName=r=>r===player?(NET.inRace?NET.name:PROFILE().name||'YOU'):r.name;
const fyCol=r=>teamMode()?TEAMC[r.team]||'#ffffff':r.mapCol||(r===player?'#ffe14a':'#ff3d8b');
const fyScore=r=>MATCH.mode==='cash'?(r.purse||0):MATCH.mode==='ctf'?(r.caps||0)*100+(r.score||0):(r.score||0);
const fyId=r=>r===player?NET.id:r.netId;
const fyById=id=>id===NET.id?player:remoteById(id);
function enemiesOf(r){return racers.filter(o=>o!==r&&!o.S.bailing&&!sameTeam(o,r)&&!(o.spawnT>0));}
function fyRank(){return[...racers].sort((a,b)=>fyScore(b)-fyScore(a)||(a.deaths||0)-(b.deaths||0));}

// ---------------------------------------------------------------- getting hit
// a weapon connects. races: you go down. fightyards: it costs health, and you only go down at zero
function strike(o,by,dmg,word,kick,soft){if(!o||o.remote||o.S.bailing)return false;
  if(ARENA){if(o.spawnT>0||MATCH.over||(by&&by!==o&&sameTeam(by,o)))return false;
    dmg=Math.round(dmg*1.5);o.hp=Math.max(0,(o.hp??100)-dmg);if(by&&by!==o){o.lastBy=by;o.lastByT=MATCH.t;}dmgPop(o,dmg,by);
    if(o.isPlayer){UI.hurtT=.45;VIEW.shake=Math.max(VIEW.shake,.25);}
    if(MATCH.mode==='cash'&&o.purse>0&&o.hp>0)dropCash(o,Math.min(o.purse,Math.round(dmg*1.5/5)*5));
    if(o.hp>0){if(kick){o.cb.velocity.x+=kick.x||0;o.cb.velocity.z+=kick.z||0;o.cb.velocity.y+=Math.min(kick.y||0,8);}o.spinV=(o.spinV||0)+(R()<.5?-1:1)*1.6;
      if(o.isPlayer&&dmg>=20)tone(200,90,.18,'square',.1);return 'hurt';}
    o.koBy=by&&by!==o?by:null;o.koWord=word;}
  else if(soft)return 'hurt';
  knockDown(o,kick,word);return 'down';}
// hits that happen inside the physics step (bowling balls) wait until it's finished
function strikeLater(o,by,dmg,word,kick){(o.hitQ||(o.hitQ=[])).push([by,dmg,word,kick]);}
function knockDown(o,kick,word){if(o.S.bailing)return;o.hitBy=word;bail(o);
  if(kick){o.cb.velocity.x+=kick.x||0;o.cb.velocity.y+=kick.y||0;o.cb.velocity.z+=kick.z||0;if(o.rag)for(const bd of o.rag.bodies){bd.velocity.x+=kick.x||0;bd.velocity.y+=(kick.y||0)+R()*2;bd.velocity.z+=kick.z||0;}}}
// every bail in a fightyard: a hit that took your last health is a knockout; any other crash costs 20 health
function fyOnBail(r){if(MATCH.over||RACE.state!=='race')return;
  if(r.hp>0&&!r.koWord){r.hp=Math.max(0,r.hp-20);dmgPop(r,20,null);if(r.hp>0)return;
    r.koBy=r.lastBy&&MATCH.t-(r.lastByT||-99)<6?r.lastBy:null;r.koWord='WIPED OUT';}
  fyKO(r,r.koBy,r.koWord||'WIPED OUT');r.koWord=null;r.koBy=null;}
const VERB={'KABOOM!':'BLEW UP','KNOCKOUT!':'PUNCHED OUT','STRIKE!':'BOWLED OVER','WHOOPEE!':'LAUNCHED','FRIED!':'FRIED','SQUASHED!':'SQUASHED','RAMMED!':'RAMMED','BOWLED OVER!':'FLATTENED','SHOCKWAVE!':'BLASTED','BURST!':'BLASTED','SPLASH!':'SOAKED','ZAPPED!':'ZAPPED','THWOP!':'PLUNGED','CLANK!':'MAGNETIZED'};
function fyKO(v,by,word,remote){v.koed=true;v.deaths=(v.deaths||0)+1;
  if(by&&by!==v){by.score=(by.score||0)+1;if(MATCH.mode==='tdm'&&by.team)MATCH.score[by.team]++;if(by===player&&!player.auto){STATS.kos=(STATS.kos||0)+1;checkCerts();}}
  MATCH.feed.push({a:by&&by!==v?fyName(by):'',ac:by?fyCol(by):'#fff',v:by&&by!==v?(VERB[word]||'KO\'D'):'WIPED OUT',b:fyName(v),bc:fyCol(v),t:4.5});if(MATCH.feed.length>5)MATCH.feed.shift();
  if(by===player&&v!==player){pop('KNOCKOUT!','#ff5a3d');tone(523,1046,.2,'square',.09);tone(784,1568,.2,'square',.07,.08);}
  if(v===player){UI.koBy=by&&by!==v?fyName(by):null;}
  if(MATCH.mode==='cash'&&v.purse>0&&!v.remote)dropCash(v,Math.ceil(v.purse/2/5)*5);
  if(MATCH.mode==='ctf'&&!v.remote)for(const k in MATCH.flags||{}){const F=MATCH.flags[k];if(F.by===v)flagDrop(F,v.root.position.x,v.root.position.z,true);}
  if(!remote&&!v.remote&&NET.inRace&&v===player)netSend({t:'e',k:'ko',by:by&&by!==v?fyId(by):0,w:word});
  fyCheckEnd();}

// ---------------------------------------------------------------- spawning
function fySpawnFor(r){const sp=FY.spawns;let pool=sp;
  if(teamMode()&&r.team)pool=sp.filter(s=>r.team==='red'?s.x<0:s.x>0);
  let best=pool[0],bs=-1;for(const s of pool){let d=1e9;for(const o of racers)if(o!==r&&!sameTeam(o,r)&&o.root.visible!==false)d=Math.min(d,Math.hypot(o.root.position.x-s.x,o.root.position.z-s.z));d+=R()*6;if(d>bs){bs=d;best=s;}}
  return best;}
function fyPlace(r,s){placeXZ(r,s.x,s.z,s.yaw);r.spawnT=2;}
// after a crash: back up where you fell (unless you were knocked out: then a fresh spawn and full health)
function fyRespawn(r){const S=r.S;
  if(r.koed||!(r.hp>0)){r.koed=false;r.hp=100;fyPlace(r,fySpawnFor(r));r.VS.respawnT=.9;if(r.isPlayer){VIEW_CAM_SNAP=true;UI.koBy=null;}return;}
  const p=r.rag?r.rag.torso.position:r.cb.position;let x=clamp(p.x,-FY.S+4,FY.S-4),z=clamp(p.z,-FY.S+4,FY.S-4);
  for(const s of FY.solid){const d=Math.hypot(x-s.x,z-s.z);if(d<s.r+1.5){x=s.x+(x-s.x)/(d||1)*(s.r+1.5);z=s.z+(z-s.z)/(d||1)*(s.r+1.5);}}
  placeXZ(r,x,z,Math.atan2(-x,-z));r.spawnT=1.2;r.VS.respawnT=.9;if(r.isPlayer)VIEW_CAM_SNAP=true;}

// ---------------------------------------------------------------- the match
function matchStart(mode){MATCH.mode=mode||(NET.inRace?(NET.room&&NET.room.mode)||'ffa':FY_MODES[SET.fymode|0]||'ffa');
  MATCH.len=NET.inRace?180:FY_TIMES[SET.fytime|0]||180;MATCH.t=0;MATCH.over=false;MATCH.endT=0;MATCH.score={red:0,blue:0};MATCH.feed.length=0;MATCH.coinN=0;MATCH.dropN=0;MATCH.crates.clear();
  for(const c of MATCH.coins)scene.remove(c.m);MATCH.coins.length=0;
  let n=0;for(const r of racers){r.hp=100;r.score=0;r.purse=0;r.caps=0;r.deaths=0;r.koed=false;r.spawnT=0;r.lastBy=null;r.koWord=null;r.hitQ=null;
    r.team=NET.inRace?((r===player?(player.netSlot|0):r.slot)%2?'blue':'red'):r===player?'red':(n++%2?'red':'blue');}
  buildFlags();fyPlaceAll();UI.koBy=null;}
function fyPlaceAll(){const used=new Set();for(const r of racers){if(r.remote)continue;let s=fySpawnFor(r);
    if(used.has(s)){const pool=FY.spawns.filter(q=>!used.has(q)&&(!teamMode()||(r.team==='red'?q.x<0:q.x>0)));if(pool.length)s=pool[0];}used.add(s);placeXZ(r,s.x,s.z,s.yaw);r.spawnT=0;}}
function fyTick(dt){if(!ARENA)return;
  if(RACE.state==='race'&&!MATCH.over){MATCH.t+=dt;if(MATCH.t>=MATCH.len)fyEnd();}
  for(const r of racers){if(r.spawnT>0)r.spawnT-=dt;if(r.hitQ&&r.hitQ.length){const q=r.hitQ;r.hitQ=null;for(const h of q)strike(r,...h);}}
  for(const f of MATCH.feed)f.t-=dt;while(MATCH.feed.length&&MATCH.feed[0].t<=0)MATCH.feed.shift();
  if(MATCH.mode==='cash')coinTick(dt);if(MATCH.mode==='ctf')flagTick(dt);}
function fyCheckEnd(){if(MATCH.over)return;const L=FY_LIMIT[MATCH.mode];if(!L)return;
  if(teamMode()){if(MATCH.score.red>=L||MATCH.score.blue>=L)fyEnd();}
  else if(racers.some(r=>(r.score||0)>=L))fyEnd();}
function fyEnd(){if(MATCH.over)return;MATCH.over=true;RACE.state='done';player.auto=true;
  const rk=fyRank(),tm=teamMode();let win,title;
  if(tm){const a=MATCH.score.red,b=MATCH.score.blue,wt=a===b?null:a>b?'red':'blue';win=wt===player.team;title=wt?TEAMN[wt]+' TEAM WINS!':'IT\'S A DRAW!';}
  else{const pl=rk.indexOf(player)+1;win=pl===1;title=ORD(pl)+' PLACE'+(win?'!':'');}
  const lines=rk.slice(0,4).map((o,i)=>[ORD(i+1)+'  '+(o===player?'YOU':o.name),MATCH.mode==='cash'?money(o.purse||0):MATCH.mode==='ctf'?(o.caps||0)+' FLAGS':(o.score||0)+' KOS']);
  if(tm)lines.unshift(['RED TEAM  '+MATCH.score.red,'BLUE TEAM  '+MATCH.score.blue]);
  const place=tm?(win?1:racers.length):rk.indexOf(player)+1,earned=payout(place,racers.length,NET.inRace);lines.push(['CASH EARNED','+'+money(earned)]);
  STATS.fyMatches=(STATS.fyMatches||0)+1;if(win)STATS.fyWins=(STATS.fyWins||0)+1;checkCerts();if(SET.autosave)UI.saveT=3.2;
  UI.results={fy:true,win,title,lines};win?sfx.win():sfx.lose();pop(win?'YOU WIN!':'MATCH OVER!',win?'#ffe14a':'#2ee6ff');
  setTimeout(()=>{if(RACE.state==='done'){UI.resShow=true;UI.menu=0;}},1600);}

// ---------------------------------------------------------------- cash grab: coins
const coinGeo=new THREE.CylinderGeometry(.34,.34,.08,14).rotateX(Math.PI/2),coinMat=phm({color:'#ffd21f',shininess:160,specular:'#ffffff'});
function addCoin(id,x,z,v){if(MATCH.coins.some(c=>c.id===id))return;const m=new THREE.Mesh(coinGeo,coinMat);const s=v>=50?1.5:1;m.scale.setScalar(s);m.position.set(x,heightAt(x,z)+.8,z);scene.add(m);MATCH.coins.push({id,x,z,v,m,age:0});}
function coinTick(dt){
  // the yard spits out a new coin every couple of seconds (same spots on every screen)
  while(MATCH.coinN*2.2<MATCH.t){const n=MATCH.coinN++;if(MATCH.coins.length>=28)continue;const rr=rng(n*977+13);let x=0,z=0;
    for(let g=0;g<12;g++){x=(rr()*2-1)*27;z=(rr()*2-1)*27;if(!FY.solid.some(s=>Math.hypot(x-s.x,z-s.z)<s.r+1.5))break;}addCoin('w'+n,x,z,25);}
  for(let i=MATCH.coins.length-1;i>=0;i--){const c=MATCH.coins[i];c.age+=dt;c.m.rotation.y+=dt*3;c.m.position.y=heightAt(c.x,c.z)+.8+Math.sin(clock*3+i)*.12;
    for(const r of racers){if(r.remote||r.S.bailing)continue;const p=r.root.position;if((p.x-c.x)**2+(p.z-c.z)**2<2.2&&Math.abs(p.y-COMY-heightAt(c.x,c.z))<1.6){
      r.purse=(r.purse||0)+c.v;if(r.isPlayer){tone(1320,1760,.08,'square',.07);tone(1760,2640,.1,'square',.05,.06);}if(NET.inRace&&r===player)netSend({t:'e',k:'coin',i:c.id});
      scene.remove(c.m);MATCH.coins.splice(i,1);break;}}}}
function dropCash(r,amt){if(amt<=0)return;r.purse=Math.max(0,(r.purse||0)-amt);const l=[],p=r.root.position;let left=amt;
  while(left>0){const v=left>=50?50:left;left-=v;const a=R()*Math.PI*2,d=2+R()*3;const x=clamp(p.x+Math.cos(a)*d,-28,28),z=clamp(p.z+Math.sin(a)*d,-28,28);
    const id='d'+(NET.inRace?NET.id:0)+'_'+(MATCH.dropN++)+'_'+(r.netId||r.name);addCoin(id,x,z,v);l.push([id,+x.toFixed(2),+z.toFixed(2),v]);}
  comic('-'+money(amt),p,'#ffd21f');if(NET.inRace&&r===player)netSend({t:'e',k:'drop',l,a:amt});}

// ---------------------------------------------------------------- capture the flag
function flagModel(col){const g=new THREE.Group();g.add(tube(new V3(0,0,0),new V3(0,2.4,0),.05,ph('#d9dee5',120,'#ffffff'),6));
  const cl=new THREE.Mesh(new THREE.PlaneGeometry(1.1,.7),lam(col,{side:DS}));cl.position.set(.57,2.05,0);g.add(cl);g.userData.cloth=cl;
  const tp=new THREE.Mesh(new THREE.SphereGeometry(.09,8,6),ph('#ffe14a',120,'#ffffff'));tp.position.y=2.45;g.add(tp);return g;}
function buildFlags(){if(MATCH.flags)for(const k in MATCH.flags){scene.remove(MATCH.flags[k].m);scene.remove(MATCH.flags[k].pad);}MATCH.flags=null;if(MATCH.mode!=='ctf')return;
  MATCH.flags={};for(const k of['red','blue']){const [x,z]=FY.bases[k],pad=new THREE.Group();
    const disc=new THREE.Mesh(new THREE.CircleGeometry(2.4,28).rotateX(-Math.PI/2),lam(TEAMC[k],{polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));disc.position.y=.03;pad.add(disc);
    const rg=new THREE.Mesh(new THREE.TorusGeometry(2.4,.12,4,32).rotateX(Math.PI/2),unlitM('#ffffff'));rg.position.y=.06;pad.add(rg);pad.position.set(x,heightAt(x,z),z);scene.add(pad);
    const m=flagModel(TEAMC[k]);scene.add(m);MATCH.flags[k]={k,home:[x,z],x,z,state:'home',by:null,t:0,m,pad};}}
function flagSend(F,a,x,z){if(NET.inRace)netSend({t:'e',k:'flag',f:F.k,a,x:x!=null?+x.toFixed(2):undefined,z:z!=null?+z.toFixed(2):undefined});}
function flagHome(F){F.state='home';F.by=null;F.x=F.home[0];F.z=F.home[1];}
function flagDrop(F,x,z,send){F.state='dropped';F.by=null;F.x=clamp(x,-30,30);F.z=clamp(z,-30,30);F.t=0;if(send)flagSend(F,'drop',F.x,F.z);}
function flagEvent(F,a,r,x,z){if(!F)return;
  if(a==='take'){F.state='carried';F.by=r;if(r===player)pop('YOU HAVE THE FLAG! TAKE IT HOME','#ffe14a',true);else if(r.team===player.team)pop(fyName(r)+' HAS THE FLAG!',TEAMC[r.team],true);else pop('YOUR FLAG WAS TAKEN!','#ff5a3d',true);sfx.got();}
  else if(a==='drop')flagDrop(F,x,z,false);
  else if(a==='ret'){flagHome(F);pop(TEAMN[F.k]+' FLAG RETURNED','#ffffff',true);}
  else if(a==='cap'){flagHome(F);if(r){r.caps=(r.caps||0)+1;MATCH.score[r.team]++;if(r===player&&!player.auto){STATS.caps=(STATS.caps||0)+1;checkCerts();}}
    pop((r?TEAMN[r.team]:'')+' TEAM SCORES!',r?TEAMC[r.team]:'#fff');sfx.win();fyCheckEnd();}}
function flagTick(dt){const F0=MATCH.flags;if(!F0)return;
  for(const k in F0){const F=F0[k];
    if(F.state==='carried'&&F.by&&(F.by.S.bailing||!racers.includes(F.by))){if(!F.by.remote)flagDrop(F,F.by.root.position.x,F.by.root.position.z,true);else if(!racers.includes(F.by))flagDrop(F,F.by.root.position.x,F.by.root.position.z,false);}
    if(F.state==='dropped'){F.t+=dt;if(F.t>15){flagHome(F);if(!NET.inRace||NET.host)flagSend(F,'ret');}}
    // riders on this screen act on the flag
    for(const r of racers){if(r.remote||r.S.bailing||r.spawnT>0)continue;const p=r.root.position;
      if(F.state!=='carried'&&(p.x-F.x)**2+(p.z-F.z)**2<2.6){
        if(r.team!==k){F.state='carried';F.by=r;flagSend(F,'take');flagEvent(F,'take',r);}
        else if(F.state==='dropped'){flagHome(F);flagSend(F,'ret');pop(TEAMN[k]+' FLAG RETURNED','#ffffff',true);}}
      // home with the enemy flag while yours is safe at base: score
      const own=F0[r.team],enemy=F0[r.team==='red'?'blue':'red'];
      if(own&&own.state==='home'&&enemy.state==='carried'&&enemy.by===r&&(p.x-own.home[0])**2+(p.z-own.home[1])**2<6){flagSend(enemy,'cap');flagEvent(enemy,'cap',r);}}
    // draw it
    if(F.state==='carried'&&F.by){const b=F.by;bodyAxes(b);F.m.position.copy(b.root.position).addScaledVector(tF,-.5);F.m.position.y+=(b.jetH||0)*0+.2;F.x=b.root.position.x;F.z=b.root.position.z;}
    else F.m.position.set(F.x,heightAt(F.x,F.z),F.z);
    F.m.rotation.y=clock*.8;F.m.userData.cloth.rotation.y=Math.sin(clock*4+(k==='red'?0:1))*.35;}}

// ---------------------------------------------------------------- gold crates in a fightyard: one at a time, on a timer, first come first served
function fyCrates(dt){const P=18,n=Math.floor(MATCH.t/P),ph0=MATCH.t-n*P,spot=FY.crates.length?(n*3+1)%FY.crates.length:0,live=(SET.items||NET.inRace)&&RACE.state==='race'&&ph0>1.5&&ph0<15&&!MATCH.crates.has(n);
  BSPOTS.forEach((s,i)=>{s.show=live&&i===spot;});if(!live)return;const sp=BSPOTS[spot];
  for(const r of racers){if(r.remote||r.S.bailing||r.buff||r.broll>0)continue;const p=r.root.position;if((p.x-sp.x)**2+(p.z-sp.z)**2<(r.isPlayer?4.6:5.5)){
    MATCH.crates.add(n);r.broll=.8;r.brollPick=pickBuff(r);r.brollT=0;if(NET.inRace&&r===player)netSend({t:'e',k:'crate',n});
    if(r.isPlayer){shatter(sp.m.position,crateMat);sfx.pickup(1);pop('BUFF CRATE!','#ffe14a',true);}break;}}}

// ---------------------------------------------------------------- online events
function fyNet(m,r){
  if(m.k==='ko'&&r){const by=m.by?fyById(m.by):null;fyKO(r,by,m.w||'',true);}
  else if(m.k==='coin'){const i=MATCH.coins.findIndex(c=>c.id===m.i);if(i>=0){const c=MATCH.coins[i];if(r)r.purse=(r.purse||0)+c.v;scene.remove(c.m);MATCH.coins.splice(i,1);}}
  else if(m.k==='drop'&&Array.isArray(m.l)){if(r)r.purse=Math.max(0,(r.purse||0)-(m.a|0));for(const c of m.l)addCoin(c[0],c[1],c[2],c[3]);}
  else if(m.k==='flag'&&MATCH.flags){const F=MATCH.flags[m.f];if(F)flagEvent(F,m.a,r,m.x,m.z);}
  else if(m.k==='crate')MATCH.crates.add(m.n|0);}

// ---------------------------------------------------------------- visuals: health bars, damage numbers, spawn flicker
const DMGS=[],dmgTex={};for(let i=0;i<6;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({transparent:true,depthTest:false,depthWrite:false}));s.visible=false;s.renderOrder=7;scene.add(s);DMGS.push({s,l:0});}
let dmI=0;
function dmgPop(o,dmg,by){if(!(by===player||o===player||near(o)>.2))return;const key=String(dmg);
  if(!dmgTex[key])dmgTex[key]=tex(128,64,(g)=>{g.font='italic 900 44px "Trebuchet MS",Impact,sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=9;g.strokeStyle='#111';g.strokeText('-'+key,64,34);g.fillStyle='#ff4a3a';g.fillText('-'+key,64,34);},true);
  const d=DMGS[dmI++%DMGS.length];d.s.material.map=dmgTex[key];d.s.material.needsUpdate=true;d.s.position.copy(o.root.position);d.s.position.x+=(R()-.5)*.6;d.s.position.y+=1.4;d.s.visible=true;d.l=.9;}
function fyFX(dt){if(!ARENA)return;
  for(const d of DMGS){if(d.l<=0)continue;d.l-=dt;d.s.position.y+=dt*1.3;const u=1-d.l/.9;d.s.scale.set(1.5*(u<.1?u*10:1),.75*(u<.1?u*10:1),1);d.s.material.opacity=clamp(d.l/.3,0,1);if(d.l<=0)d.s.visible=false;}
  const tm=teamMode()&&(RACE.state==='race'||RACE.state==='done');
  for(const r of racers){
    // team rings under everyone in team modes
    if(tm&&!r.S.bailing){if(!r.ring){r.ring=new THREE.Mesh(new THREE.TorusGeometry(.75,.07,4,24).rotateX(Math.PI/2),new THREE.MeshBasicMaterial({color:'#fff',transparent:true,opacity:.85,depthWrite:false}));scene.add(r.ring);}
      r.ring.visible=r.root.visible;r.ring.material.color.set(TEAMC[r.team]||'#fff');const p=r.root.position;r.ring.position.set(p.x,heightAt(p.x,p.z)+.08,p.z);}else if(r.ring)r.ring.visible=false;
    // spawn protection: flicker
    if(r.spawnT>0&&!r.S.bailing)r.root.visible=((clock*14)|0)%2===0||r.remote;else if(!r.remote||r.active)r.root.visible=r.remote?r.active:true;}}

// ---------------------------------------------------------------- CPU brains for fightyards
function fyTarget(r,dir){bodyAxes(r);let best=null,bd=1e9;for(const o of enemiesOf(r)){const dx=o.root.position.x-r.root.position.x,dz=o.root.position.z-r.root.position.z,d=Math.hypot(dx,dz);
  if(d>(dir>0?55:35)||d<.5)continue;const f=(dx*tF.x+dz*tF.z)/d*dir;if(f>.55&&d<bd){bd=d;best=o;}}return best;}
function fyGoal(r){const p=r.root.position,en=enemiesOf(r),near0=en.slice().sort((a,b)=>a.root.position.distanceToSquared(p)-b.root.position.distanceToSquared(p));
  const chase=o=>{bodyAxes(o);return{x:o.root.position.x-tF.x*5,z:o.root.position.z-tF.z*5,o};};
  if(MATCH.mode==='ctf'&&MATCH.flags){const own=MATCH.flags[r.team],enemy=MATCH.flags[r.team==='red'?'blue':'red'];
    if(enemy.by===r)return{x:own.home[0],z:own.home[1]};
    if(own.state==='carried'&&own.by)return{x:own.by.root.position.x,z:own.by.root.position.z,o:own.by};
    if(own.state==='dropped'&&(r.role%2===0||Math.hypot(own.x-p.x,own.z-p.z)<20))return{x:own.x,z:own.z};
    if(enemy.state!=='carried'&&(r.role%3!==2))return{x:enemy.x,z:enemy.z};}
  if(MATCH.mode==='cash'){let best=null,bs=-1;for(const c of MATCH.coins){const d=Math.hypot(c.x-p.x,c.z-p.z);const s=c.v/(d+6);if(s>bs){bs=s;best=c;}}
    const rich=near0.find(o=>(o.purse||0)>=100&&o.root.position.distanceTo(p)<18);if(rich&&(r.item||R()<.3))return chase(rich);if(best)return{x:best.x,z:best.z};}
  if(!r.item&&!(r.roll>0)){let bb=null,bd=22*22;for(const b of BOXES){if(b.t>0)continue;const d=(b.x-p.x)**2+(b.z-p.z)**2;if(d<bd){bd=d;bb=b;}}if(bb)return{x:bb.x,z:bb.z};}
  {const sp=BSPOTS.find(s=>s.show);if(sp&&!r.buff&&Math.hypot(sp.x-p.x,sp.z-p.z)<25)return{x:sp.x,z:sp.z};}
  let tgt=near0[0];if(near0.includes(player)&&R()<.35)tgt=player;if(tgt)return chase(tgt);
  return{x:(R()*2-1)*20,z:(R()*2-1)*20};}
function aiArena(r,dt){const S=r.S,inp=r.input;inp.leanF=inp.leanB=false;inp.leanAx=0;inp.left=inp.right=inp.down=inp.jump=false;inp.up=false;inp.steer=0;
  if(S.bailing||MATCH.over||RACE.state!=='race')return;if(r.role==null)r.role=(R()*6)|0;
  r.goalT=(r.goalT||0)-dt;if(r.goalT<=0||!r.goal){r.goalT=.35+R()*.2;r.goal=fyGoal(r);}
  const p=S.pos;let tx=r.goal.x,tz=r.goal.z;
  // steer round solid things (the christmas tree)
  for(const s of FY.solid){const dx=tx-p.x,dz=tz-p.z,L=Math.hypot(dx,dz)||1,ux=dx/L,uz=dz/L,ox=s.x-p.x,oz=s.z-p.z,al=ox*ux+oz*uz;
    if(al>-1&&al<L+s.r){const lx=ox-ux*al,lz=oz-uz*al,ld=Math.hypot(lx,lz);if(ld<s.r+2.2){const sd=r.role%2?1:-1,nx=ld>.4?-lx/ld:-uz*sd,nz=ld>.4?-lz/ld:ux*sd;tx=s.x+nx*(s.r+4)+ux*2;tz=s.z+nz*(s.r+4)+uz*2;}}}
  const h=heading(r);let err=wrap(Math.atan2(tx-p.x,tz-p.z)-h);
  // keep off the walls
  const ax=p.x+Math.sin(h)*7,az=p.z+Math.cos(h)*7;if(!fyInside(ax,az,4)){const ce=wrap(Math.atan2(-p.x,-p.z)-h);err=err*.3+ce*.9;}
  inp.steer=clamp(err*1.9-(r.yawRate||0)*.3,-1,1);
  const top=[11.5,12.8,13.8][SKILL()]+(r.rival?r.rival.top*.5:0),a=Math.abs(err),dist=Math.hypot(tx-p.x,tz-p.z),want=a>1.4?7:a>.7?10:dist<4&&!r.goal.o?9:top;
  r.maxPedal=want;inp.up=S.speed<want;inp.down=S.speed>want+3;
  aiItems(r,dt);}
// health bars over everyone else's head (drawn on the HUD so they stay crisp)
const _hb=new V3();
function drawFyBars(){for(const r of racers){if(r===player||r.S.bailing||!r.root.visible)continue;_hb.copy(r.root.position);_hb.y+=1.75;const d=_hb.distanceTo(camera.position);if(d>48)continue;
  _hb.project(camera);if(_hb.z>1||_hb.z<-1||Math.abs(_hb.x)>1.1||Math.abs(_hb.y)>1.1)continue;const x=Math.round((_hb.x+1)*400),y=Math.round((1-_hb.y)*300),w=Math.round(clamp(420/d,20,64)),hp=clamp((r.hp??100)/100,0,1);
  hx.fillStyle='rgba(0,0,0,.75)';hx.fillRect(x-w/2-2,y-4,w+4,8);hx.fillStyle='#3a0a0a';hx.fillRect(x-w/2,y-2,w,4);hx.fillStyle=hp>.6?'#5ee83a':hp>.3?'#ffd21f':'#ff3d3d';hx.fillRect(x-w/2,y-2,Math.round(w*hp),4);
  if(teamMode()){hx.fillStyle=TEAMC[r.team]||'#fff';hx.fillRect(x-w/2-8,y-4,5,8);}
  if(MATCH.mode==='cash'&&r.purse>0)T(money(r.purse),x,y-18,11,...GR.g,'c');}}
