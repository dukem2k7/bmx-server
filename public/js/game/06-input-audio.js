'use strict';
// ================= input
const keys={up:false,down:false,left:false,right:false,jump:false,leanF:false,leanB:false},pad={up:false,down:false,left:false,right:false,jump:false,ax:0,leanF:false,leanB:false,leanAx:0};
// PS2 DualShock 2, PCSX2-style keyboard binds:
//   left stick = W A S D   d-pad = arrow keys   × = K   ○ = L   □ = J   △ = I
//   L1 = Q   R1 = E   L2 = 1   R2 = 3   START = Enter   SELECT = Backspace
const KM={KeyK:'up',KeyJ:'down',KeyL:'jump',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',KeyW:'leanF',ArrowUp:'leanF',KeyS:'leanB',ArrowDown:'leanB'};
const TK={KeyQ:'superman',KeyE:'tailwhip',Digit1:'barspin',Digit3:'nohander'};
function crossPress(){
  if(RACE.state==='countdown'){if(RACE.count>1.6)RACE.falseStart=true;else if(RACE.count<1.25&&!RACE.wTime)RACE.wTime=clock;}
  if(RACE.state==='race'||RACE.state==='done'){player.crossPrev=player.crossT??-9;player.crossT=clock;perfectLate(player);}
  if(RACE.state!=='title')tapPedal(player);}
let jumpDown=0;
addEventListener('keydown',e0=>{if(UI.binding){bindCapture(e0);e0.preventDefault();return;}const e=UI.typing?e0:remapEv(e0);
  if(KM[e.code]||TK[e.code]||e.code==='Backspace'||e.code==='KeyI'||e.code==='Space')e.preventDefault();
  if(menuKey(e))return;
  if(RACE.state==='intro'&&(e.code==='KeyK'||e.code==='Enter'||e.code==='Escape')){RACE.introT=99;return;}
  if(KM[e.code]==='up'&&!e.repeat)crossPress();
  if(e.code==='KeyI'&&!e.repeat)triPress();
  if(e.code==='KeyL'&&!e.repeat)jumpDown=performance.now();
  if(KM[e.code])keys[KM[e.code]]=true;
  if(TK[e.code]&&!e.repeat&&!paused&&!player.auto)player.trickQ.push({id:TK[e.code],t:clock});
  if((e.code==='Enter'||e.code==='Escape'||e.code==='KeyP')&&!e.repeat)togglePause();
  if(e.code==='Backspace'&&!e.repeat&&!paused&&RACE.state==='race'&&!player.S.bailing&&!player.auto)respawnOnTrack(player);
  if(e.code==='KeyM'){AU.on=!AU.on;SET.mute=!AU.on;saveSettings();}});
// a quick tap of ○ still registers as a (small) hop
addEventListener('keyup',e0=>{const e=remapEv(e0);if(e.code==='KeyI')triRelease();if(e.code==='KeyL'){const h=performance.now()-jumpDown;if(h<110){setTimeout(()=>{keys.jump=false;},110-h);return;}}if(KM[e.code])keys[KM[e.code]]=false;});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;});
// a real pad (standard mapping): 0 ×  1 ○  2 □  3 △  4 L1  5 R1  6 L2  7 R2  8 SELECT  9 START  12-15 d-pad
let padPrev=[],padYPrev=0,padXPrev=0;
function pollPad(){pad.up=pad.down=pad.left=pad.right=pad.jump=pad.leanF=pad.leanB=false;pad.ax=0;pad.leanAx=0;const gps=navigator.getGamepads?navigator.getGamepads():[];const gp=gps&&gps[0];if(!gp)return;
  const b=i=>!!(gp.buttons[i]&&gp.buttons[i].pressed),ed=i=>b(i)&&!padPrev[i],ax=gp.axes[0]||0,ay=gp.axes[1]||0;
  pad.ax=Math.abs(ax)>.15?ax:0;pad.left=ax<-.4||b(14);pad.right=ax>.4||b(15);pad.up=b(0);pad.down=b(2);pad.jump=b(1);
  pad.leanAx=Math.abs(ay)>.2?ay:0;pad.leanF=b(12);pad.leanB=b(13);
  if(UI.typing){if(ed(9))menuKey({code:'Enter',key:'Enter'});else if(ed(8)||ed(1))menuKey({code:'Backspace',key:'Backspace'});padPrev=gp.buttons.map(x=>x.pressed);return;}
  if(menuItems()){const yd=ay<-.6?-1:ay>.6?1:0,xd=ax<-.6?-1:ax>.6?1:0;
    if(ed(14)||(xd<0&&padXPrev>=0))menuKey({code:'ArrowLeft'});if(ed(15)||(xd>0&&padXPrev<=0))menuKey({code:'ArrowRight'});if(ed(4))menuKey({code:'KeyQ'});if(ed(5))menuKey({code:'KeyE'});padXPrev=xd;
    if(ed(12)||(yd<0&&padYPrev>=0))menuKey({code:'ArrowUp'});
    if(ed(13)||(yd>0&&padYPrev<=0))menuKey({code:'ArrowDown'});
    if(ed(0)||ed(9))menuKey({code:'KeyK'});else if(ed(1))menuKey({code:'KeyL'});
    padYPrev=yd;padPrev=gp.buttons.map(x=>x.pressed);return;}
  padYPrev=0;
  if(RACE.state==='intro'&&(ed(0)||ed(9)))RACE.introT=99;
  else{if(ed(0))crossPress();if(ed(9))togglePause();}
  const map={4:'superman',5:'tailwhip',6:'barspin',7:'nohander'};
  for(const i in map)if(ed(+i)&&RACE.state!=='title'&&!player.auto)player.trickQ.push({id:map[i],t:clock});
  if(ed(3))triPress();else if(!b(3)&&padPrev[3])triRelease();
  if(ed(8)&&RACE.state==='race'&&!paused&&!player.S.bailing&&!player.auto)respawnOnTrack(player);
  padPrev=gp.buttons.map(x=>x.pressed);}
function tapPedal(r){r.taps.push(clock);r.strokeT=.3;}
function updatePedal(r,dt){if(r.auto){r.sprint=1;return;}while(r.taps.length&&clock-r.taps[0]>1.2)r.taps.shift();
  const tps=r.taps.length/1.2;r.sprint+=(clamp((tps-1.2)/4,0,1)-r.sprint)*Math.min(1,dt*3);if(r.strokeT>0)r.strokeT-=dt;}
function start(){if(RACE.state!=='title')return;audioInit();UI.sub=null;UI.hintT=18;newRace();}
function newRace(){
  if(!NET.inRace)applyCpuSetup();LAPS=NET.inRace?3:([1,3,5][SET.laps]||3);
  UI.resShow=false;UI.results=null;RACE.pCrash=0;UI.tipN=(UI.tipN||0)+1;
  // grid: CPUs line up in front, you start at the back (two riders share the front row)
  const n=racers.length,slots=n<=2?[[Ns-7,-1.7],[Ns-7,1.7]]:[[Ns-6,-1.7],[Ns-6,1.7],[Ns-11,-1.7],[Ns-11,1.7]];
  racers.forEach((r,i)=>{const sl=n<=2?slots[i]:slots[r===player?n-1:i-1],k=sl[0],lat=sl[1];placeAt(r,k,lat);r.prog=k-Ns;r.idx=k;r.onSC=false;r.scGo=false;r.scLap=-1;r.wideT=0;r.charges=0;r.padCd=0;r.lapsDone=0;r.lapStart=0;r.bestLap=Infinity;r.finished=false;r.finishTime=Infinity;r.auto=r!==player&&!r.remote;r.S.score=0;r.S.cash=0;r.st=null;r.maxPedal=13.5;r.stuckT=0;r.jumpLock=true;r.trickQ.length=0;});
  RACE.state='intro';RACE.introT=0;RACE.count=3.6;RACE.lastCount=4;RACE.t=0;RACE.finishOrder=0;RACE.falseStart=false;RACE.wTime=0;clearItems();racers.forEach(r=>{r.item=null;r.roll=0;r.boostT=0;r.shieldT=0;r.stallT=0;r.itemT=0;resetCombat(r);});TRI.down=false;TRI.done=true;
  if(ARENA)matchStart();
  snapCam();hideCombo(true);}
function togglePause(){if(RACE.state!=='race'&&RACE.state!=='countdown')return;if(NET.inRace){UI.netMenu=!UI.netMenu;UI.menu=0;return;}paused=!paused;UI.menu=0;for(const k in keys)keys[k]=false;}

// ================= audio
const AU={on:true,ctx:null};
function audioInit(){if(AU.ctx){AU.ctx.resume&&AU.ctx.resume();return;}
  try{const ctx=new(window.AudioContext||window.webkitAudioContext)();AU.ctx=ctx;AU.master=ctx.createGain();AU.master.gain.value=.5;AU.master.connect(ctx.destination);AU.sfxBus=ctx.createGain();AU.sfxBus.connect(AU.master);
    const buf=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;AU.noise=buf;
    const loop=(type,f,q)=>{const s=ctx.createBufferSource();s.buffer=buf;s.loop=true;const fl=ctx.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=ctx.createGain();g.gain.value=0;s.connect(fl).connect(g).connect(AU.sfxBus);s.start();return{fl,g};};
    AU.roll=loop('lowpass',300,.8);AU.wind=loop('bandpass',900,.6);AU.bot=loop('lowpass',250,.8);applySound();
  }catch(e){AU.ctx=null;}}
function tone(f0,f1,dur,type='square',vol=.2,delay=0,vib=0){const c=AU.ctx;if(!c||!AU.on)return;const t=c.currentTime+delay;const o=c.createOscillator();o.type=type;
  o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);const g=c.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
  if(vib){const l=c.createOscillator(),lg=c.createGain();l.frequency.value=9;lg.gain.value=vib;l.connect(lg).connect(o.frequency);l.start(t);l.stop(t+dur);}
  o.connect(g).connect(AU.sfxBus||AU.master);o.start(t);o.stop(t+dur+.05);}
function noise(dur,vol,type='lowpass',f=800,delay=0){const c=AU.ctx;if(!c||!AU.on)return;const t=c.currentTime+delay;const s=c.createBufferSource();s.buffer=AU.noise;
  const fl=c.createBiquadFilter();fl.type=type;fl.frequency.value=f;const g=c.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
  s.connect(fl).connect(g).connect(AU.sfxBus||AU.master);s.start(t,Math.random());s.stop(t+dur+.05);}
const sfx={
  hop(){tone(180,520,.16,'triangle',.2);noise(.05,.15,'highpass',2500);},
  land(i){tone(120,45,.2,'sine',.45*i);noise(.14,.3*i,'lowpass',700);},
  bonk(v=1){tone(320,90,.18,'square',.12*v);noise(.06,.2*v,'lowpass',500);},
  bail(v=1){tone(1500,170,.75,'sine',.22*v,0,50);tone(260,80,.2,'square',.14*v,.55);noise(.35,.35*v,'lowpass',900,.5);},
  thud(){tone(90,40,.15,'sine',.3);noise(.1,.15,'lowpass',400);},
  trick(n){const f=[523,659,784,1047,1319][Math.min(n,5)-1]||1319;tone(f,f*1.02,.09,'square',.07);tone(f*2,f*2,.06,'triangle',.05,.05);},
  score(big){(big?[523,659,784,1047,1319]:[523,659,784,1047]).forEach((f,i)=>tone(f,f,.12,'square',.07,i*.07));},
  tick(){noise(.012,.08,'highpass',5500);},
  skid(){noise(.09,.06,'bandpass',1700);},
  beep(hi){tone(hi?880:440,hi?880:440,hi?.5:.22,'square',.12);},
  lap(){[659,784,988].forEach((f,i)=>tone(f,f,.1,'square',.08,i*.08));},
  win(){[523,659,784,1047,784,1047,1319].forEach((f,i)=>tone(f,f,.14,'square',.09,i*.11));},
  lose(){[392,349,330,262].forEach((f,i)=>tone(f,f*.98,.22,'triangle',.12,i*.2));},
  pickup(v=1){tone(880,1760,.12,'triangle',.12*v);tone(1320,2640,.1,'sine',.08*v,.06);},
  tick2(){tone(1200,1200,.03,'square',.04);},
  got(){[784,988,1319].forEach((f,i)=>tone(f,f,.08,'square',.07,i*.05));},
  boost(v=1){noise(1.2,.3*v,'lowpass',500);tone(200,900,1.0,'sawtooth',.07*v);},
  spring(v=1){tone(200,900,.35,'sine',.3*v,0,60);},
  shield(v=1){tone(600,1200,.3,'sine',.12*v);tone(900,1800,.3,'sine',.08*v,.08);},
  splat(v=1){noise(.25,.3*v,'lowpass',400);tone(300,80,.2,'sine',.15*v);},
  rocket(v=1){noise(.6,.25*v,'bandpass',1500);tone(300,1200,.4,'sawtooth',.06*v);},
  ball(v=1){tone(90,70,.6,'triangle',.25*v);noise(.4,.1*v,'lowpass',200);},
  boom(v=1){noise(.9,.6*v,'lowpass',500);tone(120,30,.6,'sine',.5*v);}};
const near=r=>r.isPlayer?1:clamp(1-r.root.position.distanceTo(player.root.position)/30,0,1)*.6;
