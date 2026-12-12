'use strict';
// ================= front end, Trike Racers style: icon menus, settings, certificates, save file, changelog
const GAME_VERSION='BETA 1.8.1';
const ICON={};for(const k in UIICONS){const im=new Image();im.src=UIICONS[k];ICON[k]=im;}
function icon(k,cx,cy,s,alpha=1,gray=false){const im=ICON[k];if(!im||!im.complete)return;hx.save();hx.globalAlpha=alpha;if(gray)hx.filter='grayscale(1) brightness(.85)';
  hx.imageSmoothingEnabled=true;hx.drawImage(im,Math.round(cx-s/2),Math.round(cy-s/2),Math.round(s),Math.round(s));hx.restore();}
function rr(x,y,w,h,r){hx.beginPath();hx.moveTo(x+r,y);hx.arcTo(x+w,y,x+w,y+h,r);hx.arcTo(x+w,y+h,x,y+h,r);hx.arcTo(x,y+h,x,y,r);hx.arcTo(x,y,x+w,y,r);hx.closePath();}

// ---------------------------------------------------------------- settings (always saved)
const KDEF={up:'KeyW',down:'KeyS',left:'KeyA',right:'KeyD',cross:'KeyK',circle:'KeyL',square:'KeyJ',triangle:'KeyI',l1:'KeyQ',r1:'KeyE',l2:'Digit1',r2:'Digit3',start:'Enter',select:'Backspace'};
const SET_DEF={master:8,music:7,sfx:8,mute:false,res:0,dither:true,draw:1,particles:2,shake:true,flare:true,fps:false,fov:0,weather:true,
  steer:1,invert:false,autoPedal:false,rumble:true,hints:true,lang:'en',server:'',smooth:1,autosave:true,binds:null,
  cpu1:1,cpu2:2,cpu3:3,skill:1,laps:1,items:true,fymode:0,fytime:1};
const SET=Object.assign({},SET_DEF);try{Object.assign(SET,JSON.parse(localStorage.getItem('bmxm_settings')||'{}'));}catch(e){}
SET.binds=Object.assign({},KDEF,SET.binds||{});
function saveSettings(){try{localStorage.setItem('bmxm_settings',JSON.stringify(SET));}catch(e){}}
const PMUL=[.35,.7,1],STEERK=[.6,1,1.5];
function applySound(){AU.on=!SET.mute;if(AU.master)AU.master.gain.value=.5*SET.master/10;if(AU.sfxBus)AU.sfxBus.gain.value=SET.sfx/10;}
function applyVideo(){const s=[1,.75,.5][SET.res];rt.setSize(Math.round(W*s),Math.round(H*s));post.material.uniforms.dith.value=SET.dither?1:0;
  const m=[.7,1,1.3][SET.draw];scene.fog.near=LOOK.fn*m;scene.fog.far=LOOK.ff*m;LIT.uFogN.value=LOOK.fn*m;LIT.uFogF.value=LOOK.ff*m;camera.far=Math.max(300,LOOK.ff*m*1.7);camera.updateProjectionMatrix();
  if(SNOWFX)SNOWFX.visible=SET.weather;}
function applyAll(){applySound();applyVideo();}
function rumble(ms,str){if(!SET.rumble)return;try{const gp=(navigator.getGamepads?navigator.getGamepads():[])[0];const a=gp&&gp.vibrationActuator;if(a&&a.playEffect)a.playEffect('dual-rumble',{duration:ms,strongMagnitude:str,weakMagnitude:str*.6});}catch(e){}}
// key bindings: the game logic always sees the default PCSX2 codes; this turns your keys into those
function remapCode(c){const B=SET.binds;for(const k in B)if(B[k]===c)return KDEF[k];for(const k in KDEF)if(KDEF[k]===c&&B[k]!==c)return 'Unbound';return c;}
function remapEv(e){const code=remapCode(e.code);return code===e.code?e:{code,key:e.key,repeat:e.repeat,preventDefault:()=>e.preventDefault()};}
const keyName=c=>!c?'-':c.startsWith('Key')?c.slice(3):c.startsWith('Digit')?c.slice(5):c.startsWith('Arrow')?c.slice(5).toUpperCase()+' ARROW':c.startsWith('Numpad')?'NUM '+c.slice(6):c.replace(/(Left|Right)$/,' $1').toUpperCase();

// ---------------------------------------------------------------- save data: records, stats, certificates
const SAVE_KEYS=k=>k.startsWith('bmxm_')&&k!=='bmxm_backup';
const STATS_DEF={races:0,wins:0,online:0,onlineWins:0,crashes:0,tricks:0,items:0,turbo:0,km:0,topSpeed:0,bestAir:0,bestCash:0,cash:0,cleanWins:0,perfects:0,shortcuts:0,trackWins:{},kos:0,fyMatches:0,fyWins:0,caps:0};
function loadJ(k,d){try{const v=JSON.parse(localStorage.getItem(k)||'null');return v?Object.assign(JSON.parse(JSON.stringify(d)),v):JSON.parse(JSON.stringify(d));}catch(e){return JSON.parse(JSON.stringify(d));}}
const STATS=loadJ(PK('stats'),STATS_DEF);let CERTS=loadJ(PK('certs'),{});
const lapKey=(k,id)=>PK('bestlap'+(k==='meadow'?'':'_'+k),id);
function bestLapOf(k){try{return +localStorage.getItem(lapKey(k))||Infinity;}catch(e){return Infinity;}}
const PENDING={best:null,lap:null};
function persist(force){if(!SET.autosave&&!force)return false;try{
  localStorage.setItem(PK('stats'),JSON.stringify(STATS));localStorage.setItem(PK('certs'),JSON.stringify(CERTS));
  if(PENDING.best&&PENDING.best.t<bestOf(PENDING.best.k))localStorage.setItem(PK('besttime'+(PENDING.best.k==='meadow'?'':'_'+PENDING.best.k)),String(PENDING.best.t));
  if(PENDING.lap&&PENDING.lap.t<bestLapOf(PENDING.lap.k))localStorage.setItem(lapKey(PENDING.lap.k),String(PENDING.lap.t));
  PENDING.best=PENDING.lap=null;}catch(e){}return true;}
function cardInfo(){let n=0,b=0;try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(SAVE_KEYS(k)){n++;b+=(localStorage.getItem(k)||'').length+k.length;}}}catch(e){}return{n,kb:Math.max(1,Math.round(b/1024))};}
function snapshot(){const o={};try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(SAVE_KEYS(k))o[k]=localStorage.getItem(k);}}catch(e){}return o;}
function backupNow(){try{localStorage.setItem('bmxm_backup',JSON.stringify({t:Date.now(),v:GAME_VERSION,data:snapshot()}));}catch(e){}}
function backupInfo(){try{const b=JSON.parse(localStorage.getItem('bmxm_backup')||'null');return b&&b.data?b:null;}catch(e){return null;}}
{const b=backupInfo();if(!b||Date.now()-b.t>86400000)backupNow();}           // a fresh automatic backup once a day
function restoreData(data){try{for(const k of Object.keys(snapshot()))localStorage.removeItem(k);for(const k in data)if(SAVE_KEYS(k))localStorage.setItem(k,data[k]);}catch(e){}}
const saveCode=()=>'BMXM1:'+btoa(unescape(encodeURIComponent(JSON.stringify(snapshot()))));
function readSaveCode(s){s=String(s||'').trim();if(!s.startsWith('BMXM1:'))return null;try{const o=JSON.parse(decodeURIComponent(escape(atob(s.slice(6)))));return o&&typeof o==='object'?o:null;}catch(e){return null;}}
function reloadSoon(msg){UI.note={t:msg,life:1.6,k:'success'};setTimeout(()=>{try{location.hash='map='+MAPKEY;}catch(e){}location.reload();},1500);}
function downloadSave(){const blob=new Blob([saveCode()],{type:'text/plain'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='bmxMertra-save.bmxsave';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);note('SAVE FILE DOWNLOADED');}
function loadSaveFile(){const inp=document.createElement('input');inp.type='file';inp.accept='.bmxsave,.txt';inp.onchange=()=>{const f=inp.files&&inp.files[0];if(!f)return;f.text().then(t=>importCode(t));};inp.click();}
function importCode(t){const d=readSaveCode(t);if(!d){note('THAT SAVE CODE DID NOT WORK');return;}backupNow();restoreData(d);reloadSoon('SAVE LOADED! RESTARTING...');}
const BADNOTE=/\b(NOT|NO|FAILED|ERROR|COULD NOT|DID NOT|BLOCKED)\b/;
function note(t,k){UI.note={t,life:2.2,k:k||(BADNOTE.test(t)?'warning':'success')};}

// ---------------------------------------------------------------- certificates
const CERT_LIST=[
  ['first','FIRST PEDAL','FINISH YOUR FIRST RACE.',()=>STATS.races>=1],
  ['meadow','MEADOW CHAMP','WIN A RACE ON br_meadow.',()=>(STATS.trackWins.meadow||0)>=1],
  ['aztec','TEMPLE CHAMP','WIN A RACE ON br_aztec.',()=>(STATS.trackWins.aztec||0)>=1],
  ['christmas','SNOW CHAMP','WIN A RACE ON br_christmas.',()=>(STATS.trackWins.christmas||0)>=1],
  ['tour','GRAND TOUR','WIN ON ALL THREE TRACKS.',()=>MAP_KEYS.every(k=>(STATS.trackWins[k]||0)>=1)],
  ['clean','CLEAN SWEEP','WIN A RACE WITHOUT CRASHING ONCE.',()=>STATS.cleanWins>=1],
  ['speed','SPEED DEMON','HIT 60 KM/H.',()=>STATS.topSpeed>=60],
  ['air','HIGH FLYER','STAY IN THE AIR FOR 1.5 SECONDS.',()=>STATS.bestAir>=1.5],
  ['tricks','TRICK MASTER','LAND 100 TRICKS.',()=>STATS.tricks>=100],
  ['cash','STUNT STAR','EARN $1,000 STUNT CASH IN ONE RACE.',()=>STATS.bestCash>=1000],
  ['turbo','TURBO TIMING','NAIL A TURBO START.',()=>STATS.turbo>=1],
  ['brawler','BRAWLER','KNOCK OUT 25 RIDERS IN FIGHTYARDS.',()=>(STATS.kos||0)>=25],
  ['yardboss','YARD BOSS','WIN 5 FIGHTYARD MATCHES.',()=>(STATS.fyWins||0)>=5],
  ['flagger','FLAG RUNNER','CAPTURE 5 FLAGS.',()=>(STATS.caps||0)>=5],
  ['items','ITEM HOARDER','USE 100 POWER-UPS.',()=>STATS.items>=100],
  ['crash','CRASH TEST DUMMY','BAIL 50 TIMES.',()=>STATS.crashes>=50],
  ['marathon','MARATHON','RIDE 25 KM IN TOTAL.',()=>STATS.km>=25],
  ['online','ONLINE RIDER','FINISH AN ONLINE RACE.',()=>STATS.online>=1],
  ['netwin','NET CHAMPION','WIN AN ONLINE RACE.',()=>STATS.onlineWins>=1]];
function checkCerts(){let got=false;for(const [id,name,,test] of CERT_LIST)if(!CERTS[id]&&test()){CERTS[id]=Date.now();got=true;UI.awards=(UI.awards||[]);UI.awards.push({name,t:0});sfx.score(true);}if(got)persist();}
// stat hooks (called from the race code)
function statCrash(){STATS.crashes++;RACE.pCrash=(RACE.pCrash||0)+1;rumble(350,.9);checkCerts();}
function statItem(){STATS.items++;checkCerts();}
function statTurbo(){STATS.turbo++;checkCerts();}
function statPerfect(){STATS.perfects=(STATS.perfects||0)+1;}
function statShortcut(){STATS.shortcuts=(STATS.shortcuts||0)+1;}
function statLand(A){const n=A.tricks.length+Math.floor(Math.abs(A.spin)/(Math.PI*2)+.3)+Math.floor(Math.abs(A.flip)/(Math.PI*2)+.3);STATS.tricks+=n;if(A.t>STATS.bestAir)STATS.bestAir=A.t;checkCerts();}
let statTimer=0;
function statTick(dt){const P=player,S=P.S;if(RACE.state!=='race'||P.auto||S.bailing)return;
  const kmh=(S.grounded?Math.abs(S.speed):S.vel.length())*3.6;if(kmh>STATS.topSpeed){STATS.topSpeed=kmh;if(kmh>=60&&!CERTS.speed)checkCerts();}
  STATS.km+=Math.abs(S.speed)*dt/1000;statTimer+=dt;if(statTimer>20){statTimer=0;checkCerts();}}
function statFinish(r,online){const win=online?(1+racers.filter(o=>o!==r&&o.finished&&o.finishTime<r.finishTime).length)===1:r.place===1;
  STATS.races++;if(win){STATS.wins++;STATS.trackWins[MAPKEY]=(STATS.trackWins[MAPKEY]||0)+1;if(!(RACE.pCrash>0))STATS.cleanWins++;}
  if(online){STATS.online++;if(win)STATS.onlineWins++;}
  const c=r.S.cash||0;STATS.cash+=c;if(c>STATS.bestCash)STATS.bestCash=c;
  if(r.bestLap<Infinity)PENDING.lap={k:MAPKEY,t:r.bestLap};if(r.finishTime<bestOf(MAPKEY))PENDING.best={k:MAPKEY,t:r.finishTime};
  checkCerts();persist();}
