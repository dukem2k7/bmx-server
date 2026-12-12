'use strict';
// ================= loop
function fit(){const k=Math.min(1,(innerWidth-12)/800,(innerHeight-12)/600);document.getElementById('frame').style.transform=`scale(${k})`;}
addEventListener('resize',fit);fit();
newRace();RACE.state='title';
try{localStorage.setItem('bmxm_map',MAPKEY);}catch(e){}
if(AUTOGO)UI.loading={k:MAPKEY,t:0,boot:true,tip:MAPINFO[MAPKEY].tip||TIPS[(R()*TIPS.length)|0]};
for(const ev of['keydown','pointerdown'])addEventListener(ev,()=>{if(AU.ctx&&AU.ctx.state==='suspended')AU.ctx.resume();});
let last=performance.now(),acc=0;
function frame(now){
  requestAnimationFrame(frame);
  let dt=Math.min(.1,(now-last)/1000);last=now;
  pollPad();
  const pi=player.input;pi.up=keys.up||pad.up;pi.down=keys.down||pad.down;pi.left=keys.left||pad.left;pi.right=keys.right||pad.right;pi.jump=keys.jump||pad.jump;pi.leanF=keys.leanF||pad.leanF;pi.leanB=keys.leanB||pad.leanB;pi.leanAx=pad.leanAx||0;
  pi.steer=pad.ax?-pad.ax:(pi.left?1:0)-(pi.right?1:0);
  if(SET.invert){const t=pi.leanF;pi.leanF=pi.leanB;pi.leanB=t;pi.leanAx=-pi.leanAx;}if(SET.autoPedal&&!pi.down&&RACE.state==='race')pi.up=true;
  if(!paused){clock+=dt;for(const r of racers)updatePedal(r,dt);
    if(RACE.state==='intro'){RACE.introT+=dt;if(RACE.introT>3.4){RACE.state='countdown';snapCam();}}
    if(RACE.state==='countdown'){RACE.count-=dt;const n=Math.ceil(RACE.count-.6);
      if(n!==RACE.lastCount&&n>=1&&n<=3){RACE.lastCount=n;pop(String(n),'#ffe14a');sfx.beep(false);}
      if(RACE.count<=.6){RACE.state='race';RACE.t=0;racers.forEach(r=>{r.lapStart=0;});sfx.beep(true);
        if(RACE.falseStart){player.stallT=.9;pop('TOO EARLY!','#ff5a3d');}
        else if(RACE.wTime){player.boostT=1;player.boostF=720;VIEW.fovKick=10;pop('TURBO START!','#7cff4a');sfx.boost(1);statTurbo();}
        else pop('GO!','#7cff4a');
        for(const c of CPUS)if(racers.includes(c)&&R()<[.2,.45,.7][SKILL()]){c.boostT=1;c.boostF=720;}}}
    const racing=RACE.state==='race'||RACE.state==='done';
    if(racing){RACE.t+=dt;triTick(dt);fyTick(dt);for(const r of racers)if(r.auto)aiThink(r,dt);}
    else for(const r of racers){const i=r.input;i.up=i.left=i.right=i.jump=false;i.down=true;i.steer=0;}
    netTick(dt);
    acc+=dt;let n=0;while(acc>=STEP&&n<8){for(const r of racers)preStep(r,STEP);world.step(STEP);for(const r of racers)postStep(r,STEP);acc-=STEP;n++;}if(n>=8)acc=0;netPost();
    updateItems(dt);updateBoxes(dt);mapTick(dt);
    for(const r of racers)updateVisuals(r,dt);updateProps();updateFX(dt);fyFX(dt);
    if(player.boostT>0)VIEW.fovKick=Math.max(VIEW.fovKick||0,11);VIEW.fovKick=(VIEW.fovKick||0)*Math.exp(-dt*1.5);
    updateCamera(dt);updateFlare();updateHUD(dt);updateDust(dt);statTick(dt);
    VIEW.flash*=Math.exp(-dt*6);post.material.uniforms.flash.value=VIEW.flash;}
  updateAudio();if(AU.ctx&&RACE.state!=='title')musicTick();
  renderer.setRenderTarget(rt);renderer.render(scene,camera);renderer.autoClear=false;renderer.render(flareScene,flareCam);renderer.autoClear=true;
  renderer.setRenderTarget(null);renderer.render(postScene,postCam);drawUI(paused?0:dt);drawOverlays();}
requestAnimationFrame(frame);
window.__game={MATCH,FY,fyRank,strike,matchStart,netCycleMap,netCycleMode,useItem,useBuff,ITEMS,BUFFS,BSPOTS,CLOUDS,TRAPS,ROCKETS,triPress,triRelease,raceRank,dressRider,PROFILES,PROFILE,CHARS,netOnFinish,UPG,BC,applyWrap,payout,netSend,netLeave,placeAt,scYaw,heightAt,snapCam,VIEW,CPUS,SC,PADS,DARTS,GIFTS,scLocate,scAt,applyCpuSetup,giveBoost,shieldBurst,SET,STATS,CERTS:()=>CERTS,UI2:UI,frontItems,onFinish,NET,REMOTES,racers,serverNow,netCreate,netJoin,MAPKEY,HAZ,ZONES,surfAt,pickMap,UI,player,bot,RACE,Ns,start,newRace,TX,TZ,world,heading,useItem,BOXES,SLICKS,ROCKETS,BALLS};
