'use strict';
// ---------------------------------------------------------------- screens
const MAIN_TILES=[['start','START RACE',()=>{UI.sub='tracks';UI.trackTab=ARENA?1:0;UI.menu=Math.max(0,(ARENA?FY_KEYS:MAP_KEYS).indexOf(MAPKEY));}],['online','ONLINE RACE',()=>{UI.sub='online';UI.menu=0;NET.err='';}],['shop','BMX BRIEFCASE',()=>{UI.sub='shop';UI.shopTab=0;UI.menu=0;UI.open=null;}],['acct','PROFILES',()=>{UI.sub='profiles';UI.menu=Math.max(0,PROFILES.list.indexOf(PROFILE()));UI.pAct=0;}],['howtoplay','HOW TO PLAY',()=>{UI.sub='help';UI.menu=0;}],
  ['certificates','CERTIFICATES',()=>{UI.sub='certs';UI.menu=0;UI.certTab=0;}],['settings','SETTINGS',()=>{UI.sub='settings';UI.menu=0;}],['changelog','CHANGELOG',()=>{UI.sub='changelog';UI.menu=0;UI.scroll=0;}]];
const SET_TILES=[['sound','SOUND','sound'],['video','VIDEO','video'],['controls','CONTROLS','controls'],['language','LANGUAGE','language'],['server','SERVER','server'],['savefile','SAVE FILE','save']];
const slider=(k,label,desc)=>({label,type:'slider',val:()=>SET[k],adj:d=>{SET[k]=clamp(SET[k]+d,0,10);},desc});
const toggle=(k,label,desc)=>({label,type:'toggle',val:()=>SET[k],adj:()=>{SET[k]=!SET[k];},desc});
const choice=(k,label,opts,desc)=>({label,type:'choice',val:()=>opts[SET[k]],adj:d=>{SET[k]=(SET[k]+d+opts.length)%opts.length;},desc});
const action=(label,act,desc,val)=>({label,type:'action',act,desc,val});
const link=(label,sub,desc,ic)=>({label,type:'link',act:()=>{UI.sub=sub;UI.menu=0;},desc,icon:ic});
function pageDef(id){switch(id){
  case 'setup':{const opts=['OFF',...RIVAL_KEYS],cpu=(k,l)=>({...choice(k,l,opts),desc:()=>(SET[k]|0)?RIVALS[RIVAL_KEYS[(SET[k]|0)-1]].desc:'NOBODY IN THIS SLOT.',swatch:()=>(SET[k]|0)?RIVALS[RIVAL_KEYS[(SET[k]|0)-1]].col:null});
    return{title:'RACE SETUP',icon:'start',rows:[cpu('cpu1','CPU RIDER 1'),cpu('cpu2','CPU RIDER 2'),cpu('cpu3','CPU RIDER 3'),
      choice('skill','CPU SKILL',['EASY','NORMAL','HARD'],'EASY: RELAXED, NEVER TAKES SHORTCUTS.  HARD: FAST, SHARP AND LOVES A RISK.'),
      choice('laps','LAPS',['1','3','5'],'HOW MANY LAPS EACH RACE LASTS.'),toggle('items','POWER-UPS','TURN THE ? BOXES AND GOLD BUFF CRATES ON OR OFF.'),
      action('START RACE',()=>pickMap(UI.setupMap||MAPKEY),'LET\'S GO!',()=>MAPINFO[UI.setupMap||MAPKEY].name)]};}
  case 'fysetup':{const opts=['OFF',...RIVAL_KEYS],cpu=(k,l)=>({...choice(k,l,opts),desc:()=>(SET[k]|0)?RIVALS[RIVAL_KEYS[(SET[k]|0)-1]].desc:'NOBODY IN THIS SLOT.',swatch:()=>(SET[k]|0)?RIVALS[RIVAL_KEYS[(SET[k]|0)-1]].col:null});
    return{title:'FIGHTYARD SETUP',icon:'start',rows:[{...choice('fymode','GAME MODE',FY_MODES.map(m=>FY_MODE_NAME[m])),desc:()=>FY_MODE_DESC[FY_MODES[SET.fymode|0]]},
      cpu('cpu1','CPU RIDER 1'),cpu('cpu2','CPU RIDER 2'),cpu('cpu3','CPU RIDER 3'),
      choice('skill','CPU SKILL',['EASY','NORMAL','HARD'],'HOW HARD THE CPU RIDERS FIGHT.'),choice('fytime','MATCH TIME',['2 MIN','3 MIN','5 MIN'],'THE MATCH ENDS WHEN THE CLOCK RUNS OUT (OR SOMEONE HITS THE LIMIT).'),
      action('START MATCH',()=>pickMap(UI.setupMap||MAPKEY),'LET\'S FIGHT!',()=>MAPINFO[UI.setupMap||MAPKEY].name)]};}
  case 'sound':return{title:'SOUND SETTINGS',icon:'sound',rows:[slider('master','MASTER VOLUME','HOW LOUD THE WHOLE GAME IS.'),slider('music','MUSIC VOLUME','THE CHEESY RACING TUNES.'),slider('sfx','EFFECTS VOLUME','BIKES, CRASHES, ITEMS AND MENU SOUNDS.'),
    toggle('mute','MUTE ALL','SILENCE EVERYTHING.'),action('TEST SOUND',()=>{audioInit();applySound();sfx.win();},'PLAYS A SHORT JINGLE AT THE CURRENT VOLUME.')]};
  case 'video':return{title:'VIDEO SETTINGS',icon:'video',rows:[choice('res','RESOLUTION',['100%','75%','50%'],'LOWER RUNS FASTER ON SLOW COMPUTERS, WITH CHUNKIER PIXELS.'),toggle('dither','16-BIT COLOUR','THE AUTHENTIC 2005 DITHERED LOOK. TURN OFF FOR SMOOTH COLOURS.'),
    choice('draw','DRAW DISTANCE',['NEAR','MEDIUM','FAR'],'HOW FAR YOU CAN SEE BEFORE THE FOG.'),choice('particles','PARTICLES',['LOW','MEDIUM','HIGH'],'DUST, SPRAY AND SMOKE.'),toggle('weather','WEATHER EFFECTS','FALLING SNOW ON br_christmas.'),
    toggle('flare','LENS FLARE','SUN GLARE WHEN YOU RIDE TOWARDS THE SUN.'),toggle('shake','SCREEN SHAKE','CAMERA SHAKE ON LANDINGS AND EXPLOSIONS.'),choice('fov','FIELD OF VIEW',['NORMAL','WIDE','EXTRA WIDE'],'HOW MUCH OF THE TRACK THE CAMERA SHOWS.'),toggle('fps','SHOW FPS','FRAMES PER SECOND IN THE CORNER.')]};
  case 'controls':return{title:'CONTROL SETTINGS',icon:'controls',rows:[choice('steer','STEERING SPEED',['SLOW','NORMAL','FAST'],'HOW QUICKLY THE BARS TURN WHEN YOU STEER.'),toggle('invert','INVERT LEAN','PUSH UP FOR A WHEELIE INSTEAD OF PULLING BACK.'),
    toggle('autoPedal','AUTO PEDAL','RIDE WITHOUT HOLDING {x}. TAPPING {x} STILL SPRINTS.'),toggle('rumble','VIBRATION','CONTROLLER RUMBLE WHEN YOU CRASH (USB PADS).'),toggle('hints','BUTTON HINTS','SHOW THE CONTROLS AT THE START OF EACH RACE.'),
    link('KEYBOARD BINDINGS','bind','CHANGE WHICH KEY DOES WHAT.')]};
  case 'language':return{title:'LANGUAGE SETTINGS',icon:'language',rows:LANGS.map(([k,n])=>({label:n,type:'radio',val:()=>SET.lang===k,act:()=>{SET.lang=k;LCACHE.clear();TC.clear();},desc:'MENUS, TIPS AND RACE MESSAGES.'}))};
  case 'server':return{title:'SERVER SETTINGS',icon:'server',rows:[
    action('SERVER ADDRESS',()=>{UI.typing={kind:'server',buf:SET.server,prompt:'SERVER ADDRESS',max:120};clipFill();},'YOUR ONLINE SERVER, E.G. HTTPS://NAME.ONRENDER.COM. EMPTY = BUILT-IN.',()=>SET.server?SET.server.replace(/^\w+:\/\//,'').slice(0,26):'BUILT-IN'),
    action('PLAYER NAME',()=>{UI.typing={kind:'name',buf:NET.name};},'THE NAME OTHER RIDERS SEE ONLINE.',()=>NET.name),
    choice('smooth','CONNECTION SMOOTHING',['LOW','NORMAL','HIGH'],'HIGH HIDES BUMPY CONNECTIONS. LOW SHOWS RIDERS EXACTLY.'),
    action('TEST CONNECTION',serverTest,'CHECKS THAT YOUR SERVER ANSWERS, AND HOW FAST.',()=>UI.testRes||''),
    action('CLEAR ADDRESS',()=>{SET.server='';saveSettings();note('ADDRESS CLEARED');},'GO BACK TO THE BUILT-IN ADDRESS.')]};
  case 'save':return{title:'SAVE FILE SETTINGS',icon:'savefile',rows:[toggle('autosave','AUTOSAVE','SAVE RECORDS AND CERTIFICATES AFTER EVERY RACE.'),
    action('SAVE NOW',()=>{persist(true);UI.saveT=2.4;},'WRITE EVERYTHING TO THE MEMORY CARD RIGHT NOW.'),
    link('SAVE FILE RECOVERY','page:recovery','BACKUPS, SAVE FILES AND SAVE CODES.','recovery'),link('ERASE SAVE DATA','page:erase','START OVER WITH A CLEAN MEMORY CARD.','erase')]};
  case 'recovery':{const b=backupInfo();return{title:'SAVE FILE RECOVERY',icon:'recovery',rows:[
    action('RESTORE BACKUP',()=>{if(!b){note('NO BACKUP YET');return;}confirmBox('RESTORE BACKUP','REPLACE YOUR SAVE WITH THE BACKUP FROM '+new Date(b.t).toLocaleDateString()+'?',()=>{restoreData(b.data);reloadSoon('BACKUP RESTORED! RESTARTING...');});},
      'THE GAME BACKS UP YOUR SAVE ONCE A DAY, AND BEFORE ANY ERASE OR LOAD.',()=>b?new Date(b.t).toLocaleDateString():'NONE'),
    action('DOWNLOAD SAVE FILE',downloadSave,'SAVES A .BMXSAVE FILE TO YOUR COMPUTER.'),action('LOAD SAVE FILE',loadSaveFile,'LOAD A .BMXSAVE FILE YOU DOWNLOADED BEFORE.'),
    action('COPY SAVE CODE',()=>{const c=saveCode();(navigator.clipboard?navigator.clipboard.writeText(c):Promise.reject()).then(()=>note('SAVE CODE COPIED!'),()=>note('COULD NOT COPY. USE DOWNLOAD SAVE FILE'));},'COPY YOUR WHOLE SAVE AS TEXT, TO PASTE ON ANOTHER COMPUTER.'),
    action('PASTE SAVE CODE',()=>{UI.typing={kind:'paste',buf:'',prompt:'PASTE SAVE CODE',max:20000};clipFill();},'PASTE A SAVE CODE FROM ANOTHER COMPUTER.')]};}
  case 'erase':return{title:'ERASE SAVE DATA',icon:'erase',rows:[
    action('ERASE RECORDS + CERTIFICATES',()=>confirmBox('ERASE RECORDS','ERASE ALL RECORDS, STATS AND CERTIFICATES? A BACKUP IS KEPT.',()=>{backupNow();try{for(const k of Object.keys(snapshot()))if(new RegExp('^'+PK('')+'(besttime|bestlap|stats|certs)').test(k))localStorage.removeItem(k);}catch(e){}reloadSoon('ERASED! RESTARTING...');}),'ONLY THIS PROFILE. KEEPS YOUR SETTINGS, NAME AND BRIEFCASE.'),
    action('ERASE EVERYTHING',()=>confirmBox('ERASE EVERYTHING','ERASE ALL SAVE DATA, INCLUDING SETTINGS? A BACKUP IS KEPT.',()=>{backupNow();restoreData({});reloadSoon('ERASED! RESTARTING...');}),'LIKE A BRAND NEW MEMORY CARD. RECOVERY CAN STILL BRING IT BACK.'),
    action('CANCEL',()=>{UI.sub='page:save';UI.menu=0;},'KEEP EVERYTHING.')]};}}
const PARENT=s=>s==='page:setup'||s==='page:fysetup'?'tracks':s==='bind'?'page:controls':s==='page:recovery'||s==='page:erase'?'page:save':s&&s.startsWith('page:')?'settings':null;
function serverTest(){const u=netURL();if(!u){UI.testRes='NO ADDRESS';return;}UI.testRes='TESTING...';const t0=performance.now();let ws;
  try{ws=new WebSocket(u);}catch(e){UI.testRes=e&&e.name==='SecurityError'?'BLOCKED BY THIS SITE':'FAILED';return;}
  const to=setTimeout(()=>{UI.testRes='NO ANSWER (ASLEEP?)';try{ws.close();}catch(e){}},12000);
  ws.onopen=()=>{ws.send(JSON.stringify({t:'ping',c:Date.now()}));};ws.onmessage=e=>{try{const m=JSON.parse(e.data);if(m.t==='pong'){clearTimeout(to);UI.testRes='OK - '+(Date.now()-m.c)+' MS';ws.close();}}catch(_){}};
  ws.onerror=()=>{clearTimeout(to);UI.testRes='FAILED';};}
function confirmBox(title,text,yes){UI.confirm={title,text,yes,sel:1};}
const BIND_ROWS=[['up','{LS} UP','LEAN FORWARD / FLIP'],['down','{LS} DOWN','LEAN BACK / WHEELIE'],['left','{LS} LEFT','STEER / SPIN'],['right','{LS} RIGHT','STEER / SPIN'],['cross','{x}','PEDAL'],['circle','{o}','BUNNY HOP'],['square','{sq}','BRAKE / REVERSE'],
  ['triangle','{tri}','WEAPON (TAP) / BUFF (HOLD)'],['l1','{L1}','SUPERMAN'],['r1','{R1}','TAILWHIP'],['l2','{L2}','BARSPIN'],['r2','{R2}','NO-HANDER'],['start','{ST}','PAUSE'],['select','{SEL}','BACK ON TRACK']];

// the list of things you can pick on the current screen (menus + mouse use this)
function frontItems(){if(RACE.state!=='title')return null;const s=UI.sub;
  if(s==null)return MAIN_TILES.map(t=>[t[1],t[2]]);
  if(s==='settings')return SET_TILES.map(t=>[t[1],()=>{UI.sub='page:'+t[2];UI.menu=0;}]);
  if(s.startsWith('page:'))return pageDef(s.slice(5)).rows.map(r=>[r.label,()=>rowAct(r,1)]);
  if(s==='shop')return shopItems();
  if(s==='profiles'||s==='chars')return profileItems();
  if(s==='certs')return CERT_LIST.map(c=>[c[1],()=>{}]);
  if(s==='changelog')return[['BACK',()=>{UI.sub=null;UI.menu=MAIN_TILES.findIndex(t=>t[0]==='changelog');}]];
  if(s==='bind')return[...BIND_ROWS.map(b=>[b[1],()=>{UI.binding=b[0];}]),['RESET TO PCSX2 LAYOUT',()=>{SET.binds={...KDEF};saveSettings();note('KEYS RESET');}]];
  return null;}
function rowAct(r,d){if(r.type==='slider'||r.type==='choice')r.adj(d);else if(r.type==='toggle')r.adj();else if(r.type==='radio')r.act();else if(r.act){r.act();return;}saveSettings();applyAll();}
// keyboard / pad navigation for the new screens
function frontKey(e){const s=UI.sub;if(RACE.state!=='title')return undefined;
  if(s==='shop')return shopKey(e);
  if(s==='profiles'||s==='chars')return profileKey(e);
  const grid=s==null||s==='settings',page=s&&s.startsWith('page:'),c=e.code;
  if(!(grid||page||s==='certs'||s==='changelog'||s==='bind'))return undefined;
  const items=frontItems(),n=items.length,L=c==='ArrowLeft'||c==='KeyA',Rt=c==='ArrowRight'||c==='KeyD',U=c==='ArrowUp'||c==='KeyW',D=c==='ArrowDown'||c==='KeyS';
  const ok=c==='KeyK'||c==='Enter'||c==='Space',back=c==='KeyL'||c==='Escape'||c==='Backspace'||c==='KeyP';
  const mv=i=>{if(i!==UI.menu){UI.menu=i;sfx.tick2();}};
  if(back){if(s==null)return true;const p=PARENT(s);const from=s;UI.sub=p;UI.menu=p==='tracks'?Math.max(0,(UI.trackTab?FY_KEYS:MAP_KEYS).indexOf(UI.setupMap||MAPKEY)):p==='settings'?Math.max(0,SET_TILES.findIndex(t=>'page:'+t[2]===from)):p==null?Math.max(0,MAIN_TILES.findIndex(t=>t[0]===({settings:'settings',certs:'certificates',changelog:'changelog'}[from]))):0;sfx.tick2();return true;}
  if(grid&&s==null){const P=MAIN_TILES.map((t,i)=>mainPos(i)),cur=P[UI.menu];
    if(L)mv((UI.menu+n-1)%n);else if(Rt)mv((UI.menu+1)%n);
    else if(U||D){const row=cur.y===P[0].y?1:0;let bi=UI.menu,bd=1e9;P.forEach((p,i)=>{if((p.y===P[0].y?0:1)!==row)return;const d=Math.abs(p.x-cur.x);if(d<bd){bd=d;bi=i;}});mv(bi);}
    else if(ok){audioInit();sfx.got();items[UI.menu][1]();}return true;}
  if(grid){const cols=3;if(L)mv((UI.menu+n-1)%n);else if(Rt)mv((UI.menu+1)%n);else if(U)mv((UI.menu-cols+n)%n);else if(D)mv((UI.menu+cols)%n);
    else if(ok){audioInit();sfx.got();items[UI.menu][1]();}return true;}
  if(page){const rows=pageDef(s.slice(5)).rows,r=rows[UI.menu];if(U)mv((UI.menu+n-1)%n);else if(D)mv((UI.menu+1)%n);
    else if((L||Rt)&&r&&(r.type==='slider'||r.type==='choice')){rowAct(r,L?-1:1);sfx.tick2();}
    else if((L||Rt)&&r&&r.type==='toggle'){rowAct(r);sfx.tick2();}
    else if(ok&&r){audioInit();sfx.got();rowAct(r,1);}return true;}
  if(s==='certs'){if(c==='KeyQ'||c==='KeyE'){UI.certTab=1-(UI.certTab||0);sfx.tick2();return true;}
    if(UI.certTab){if(L||Rt){UI.certTab=0;sfx.tick2();}return true;}
    const cols=4;if(L)mv((UI.menu+n-1)%n);else if(Rt)mv((UI.menu+1)%n);else if(U)mv((UI.menu-cols+n)%n);else if(D)mv((UI.menu+cols)%n);return true;}
  if(s==='changelog'){if(U)UI.scroll=Math.max(0,(UI.scroll||0)-1);if(D)UI.scroll=(UI.scroll||0)+1;if(ok){UI.sub=null;UI.menu=5;}return true;}
  if(s==='bind'){const half=7;if(U)mv((UI.menu+n-1)%n);else if(D)mv((UI.menu+1)%n);else if(L||Rt){if(UI.menu<14)mv(UI.menu<half?UI.menu+half:UI.menu-half);}else if(ok){sfx.got();items[UI.menu][1]();}return true;}}
function bindCapture(e){const k=UI.binding;UI.binding=null;if(e.code==='Escape'){sfx.tick2();return;}
  for(const a in SET.binds)if(SET.binds[a]===e.code&&a!==k)SET.binds[a]=SET.binds[k];   // swap with whatever had that key
  SET.binds[k]=e.code;saveSettings();sfx.got();}
function confirmKey(e){const C=UI.confirm,c=e.code;if(c==='ArrowLeft'||c==='KeyA'||c==='ArrowRight'||c==='KeyD'){C.sel=1-C.sel;sfx.tick2();}
  else if(c==='KeyK'||c==='Enter'||c==='Space'){UI.confirm=null;if(C.sel===0)C.yes();sfx.got();}else if(c==='KeyL'||c==='Escape'||c==='Backspace')UI.confirm=null;}
const TYPE_HINT='{ST} OK     {SEL} DELETE  (EMPTY = CANCEL)';
function clipFill(){try{const T0=UI.typing;navigator.clipboard&&navigator.clipboard.readText&&navigator.clipboard.readText().then(t=>{t=(t||'').trim();if(UI.typing===T0&&t&&(T0.kind==='paste'?/^BMXM1:/.test(t):/^(https?|wss?):\/\/\S+$/i.test(t)&&!T0.buf))T0.buf=t.slice(0,T0.max||100);}).catch(()=>{});}catch(e){}}
function typeEv(e0){if(/^(Key|Digit|Numpad\d|Space|Minus|Equal|Period|Comma|Slash|Semicolon|Quote|Bracket|Backslash|Backquote)/.test(e0.code||''))return e0;const c=remapCode(e0.code);return c==='Enter'||c==='Backspace'?{code:c,key:c,repeat:e0.repeat,preventDefault:()=>e0.preventDefault&&e0.preventDefault()}:e0;}
function typeKeyAny(e){e=typeEv(e);const T0=UI.typing;if(e.code==='Backspace'&&!T0.buf){UI.typing=null;sfx.tick2();return;}if(T0.kind==='code'||T0.kind==='name'){netTypeKey(e);return;}
  if(e.code==='Escape'){UI.typing=null;return;}if(e.code==='Backspace'){T0.buf=T0.buf.slice(0,-1);return;}
  if(e.code==='Enter'||e.code==='NumpadEnter'){UI.typing=null;if(T0.done){T0.done(T0.buf.trim());sfx.got();return;}if(T0.kind==='server'){SET.server=T0.buf.trim();saveSettings();UI.testRes='';note(SET.server?'ADDRESS SAVED':'USING BUILT-IN ADDRESS');}else if(T0.kind==='paste')importCode(T0.buf);sfx.got();return;}
  const ch=e.key||'';if(ch.length===1&&T0.buf.length<(T0.max||100)&&(!T0.allow||T0.allow.test(ch))){T0.buf+=T0.kind==='server'?ch.toLowerCase():T0.upper?ch.toUpperCase():ch;}}
document.addEventListener('paste',e=>{const T0=UI.typing;if(!T0||!(T0.kind==='server'||T0.kind==='paste'))return;const t=(e.clipboardData&&e.clipboardData.getData('text'))||'';T0.buf=(T0.buf+t.trim()).slice(0,T0.max||100);e.preventDefault();});

// ---------------------------------------------------------------- drawing
function frontBG(a=.55){hx.fillStyle=`rgba(10,22,70,${a})`;hx.fillRect(0,0,800,600);
  hx.save();hx.globalAlpha=.06;hx.fillStyle='#ffffff';const o=(clock*18)%48;for(let x=-640;x<840;x+=48){hx.beginPath();hx.moveTo(x+o,0);hx.lineTo(x+o+22,0);hx.lineTo(x+o+622,600);hx.lineTo(x+o+600,600);hx.closePath();hx.fill();}hx.restore();
  const v=hx.createRadialGradient(400,300,200,400,300,520);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,20,.45)');hx.fillStyle=v;hx.fillRect(0,0,800,600);}
function header(ic,title){const g=hx.createLinearGradient(0,10,0,82);g.addColorStop(0,'rgba(80,150,255,.95)');g.addColorStop(1,'rgba(20,60,170,.95)');
  rr(20,12,760,68,22);hx.fillStyle='rgba(0,0,0,.35)';hx.save();hx.translate(3,4);hx.fill();hx.restore();rr(20,12,760,68,22);hx.fillStyle=g;hx.fill();
  rr(26,16,748,26,16);hx.fillStyle='rgba(255,255,255,.18)';hx.fill();rr(20.5,12.5,759,67,22);hx.lineWidth=3;hx.strokeStyle='#ffffff';hx.stroke();
  icon(ic,72,46,78+Math.sin(clock*3)*3);T(title,124,22,36,...GR.y);}
function tile(cx,top,sz,ic,label,sel,i,draw){const b=sel?1.1+Math.sin(clock*6)*.025:1,s=sz*b,x=cx-s/2,y=top-(s-sz)/2-(sel?4:0);
  rr(x+4,y+6,s,s,24);hx.fillStyle='rgba(0,0,30,.4)';hx.fill();
  const g=hx.createLinearGradient(0,y,0,y+s);if(sel){g.addColorStop(0,'#fffbd0');g.addColorStop(1,'#ffb52e');}else{g.addColorStop(0,'#ffffff');g.addColorStop(1,'#a9c8ff');}
  rr(x,y,s,s,24);hx.fillStyle=g;hx.fill();rr(x+5,y+4,s-10,s*.42,18);hx.fillStyle='rgba(255,255,255,.45)';hx.fill();
  rr(x+1.5,y+1.5,s-3,s-3,23);hx.lineWidth=3;hx.strokeStyle=sel?'#ff7a00':'#2a5fd0';hx.stroke();
  if(draw)draw(cx,y+s/2,s);else icon(ic,cx,y+s/2,s*.78);
  {const f0=sel?19:17,tw=rich(label,0,0,f0,...GR.w,'l',-1),fs=tw>140?Math.max(11,Math.floor(f0*140/tw)):f0;T(label,cx,top+sz+10+(f0-fs)*.6,fs,...(sel?GR.y:GR.w),'c');}UI.rects.push({x:cx-sz/2,y:top,w:sz,h:sz+32,i});}
function settingsMosaic(cx,cy,s){const q=s*.36;icon('sound',cx-q*.62,cy-q*.6,q);icon('video',cx+q*.62,cy-q*.6,q);icon('controls',cx-q*.62,cy+q*.62,q);icon('language',cx+q*.62,cy+q*.62,q);}
function tipBar(y){const tips=TIPS,i=Math.floor(clock/6)%tips.length,f=clock%6,a=clamp(Math.min(f/.4,(6-f)/.4),0,1);
  bevel(110,y,610,40,.72,'18,40,120');icon('tip',112,y+18,58+Math.sin(clock*4)*3);rich(tips[i],420,y+11,13,...GR.w,'c',a);}
function legend(str){rich(str,14,578,11,...GR.k);T(GAME_VERSION,790,580,11,...GR.k,'r');}
// 4 tiles on top, 3 underneath
function mainPos(i){return i<4?{x:175+i*150,y:214}:{x:175+(i-4)*150,y:364};}
function drawMain(){frontBG(.25);hx.save();hx.translate(400,8);hx.scale(.76,.76);hx.translate(-400,-8);drawLogo(400,8);hx.restore();
  MAIN_TILES.forEach((t,i)=>{const p=mainPos(i);tile(p.x,p.y,96,t[0],t[1],i===UI.menu,i,null);});profileChip();
  tipBar(522);legend('{LS} SELECT   {x} OK');}
function drawSettingsHub(){frontBG();header('settings','SETTINGS');
  SET_TILES.forEach((t,i)=>tile(220+(i%3)*180,120+Math.floor(i/3)*170,110,t[0],t[1],i===UI.menu,i));
  tipBar(500);legend('{LS} SELECT   {x} OK   {o} BACK');}
function drawPage(id){const P=pageDef(id),rows=P.rows;frontBG();header(P.icon,P.title);
  const rh=rows.length>7?42:48,y0=104;bevel(80,y0-8,640,rows.length*rh+16,.7,'14,30,90');
  rows.forEach((r,i)=>{const y=y0+i*rh,sel=i===UI.menu;
    if(sel){const g=hx.createLinearGradient(0,y,0,y+rh-6);g.addColorStop(0,'#5aa0ff');g.addColorStop(1,'#1f56c8');rr(92,y,616,rh-6,(rh-6)/2);hx.fillStyle=g;hx.fill();hx.lineWidth=2;hx.strokeStyle='#fff';hx.stroke();}
    if(r.icon)icon(r.icon,124,y+(rh-6)/2,rh+4);
    const lx=r.icon?152:116;rich(r.label,lx,y+(rh-6)/2-11,17,...(sel?GR.y:GR.w));
    const vx=690,vy=y+(rh-6)/2;
    if(r.type==='slider'){const v=r.val();for(let k=0;k<10;k++){const bx=vx-210+k*19;rr(bx,vy-8,15,16,4);hx.fillStyle=k<v?(k<7?'#7cff4a':k<9?'#ffe14a':'#ff7a1a'):'rgba(255,255,255,.18)';hx.fill();}
      T(String(v),vx,vy-9,15,...GR.w,'r');if(sel){T('<',vx-232,vy-11,18,...GR.y,'c');}}
    else if(r.type==='toggle'){const on=r.val();rr(vx-74,vy-12,74,24,12);hx.fillStyle=on?'#2fbf4a':'#5a6078';hx.fill();hx.beginPath();hx.arc(on?vx-12:vx-62,vy,9,0,7);hx.fillStyle='#fff';hx.fill();T(on?'ON':'OFF',on?vx-44:vx-30,vy-9,13,...GR.w,'c');}
    else if(r.type==='choice'){const t=r.val(),w=T((sel?'<  ':'')+t+(sel?'  >':''),vx,vy-11,17,...(sel?GR.y:GR.c),'r');const sw=r.swatch&&r.swatch();
      if(sw){const tw=rich((sel?'<  ':'')+t+(sel?'  >':''),0,0,17,...GR.w,'l',-1);hx.beginPath();hx.arc(vx-tw-16,vy,8,0,7);hx.fillStyle=sw;hx.fill();hx.lineWidth=2;hx.strokeStyle='#fff';hx.stroke();}}
    else if(r.type==='radio'){hx.beginPath();hx.arc(vx-12,vy,10,0,7);hx.fillStyle='rgba(255,255,255,.2)';hx.fill();hx.lineWidth=2;hx.strokeStyle='#fff';hx.stroke();if(r.val()){hx.beginPath();hx.arc(vx-12,vy,6,0,7);hx.fillStyle='#7cff4a';hx.fill();}}
    else if(r.type==='link')T('>',vx,vy-12,20,...(sel?GR.y:GR.w),'r');
    else if(r.val){const t=r.val();if(t)T(t,vx,vy-9,14,...GR.c,'r');}
    UI.rects.push({x:92,y,w:616,h:rh-6,i});});
  const cur=rows[UI.menu],cd=cur&&(typeof cur.desc==='function'?cur.desc():cur.desc);if(cd){const dy=Math.min(y0+rows.length*rh+18,500);bevel(80,dy,640,40,.7,'40,30,10');icon('tip',96,dy+20,46);rich(cd,410,dy+12,13,...GR.w,'c');}
  if(id==='save'){const ci=cardInfo();T('MEMORY CARD (PS2) IN SLOT 1:  '+ci.n+' FILES  -  '+ci.kb+' KB',400,548,12,...GR.k,'c');}
  if(id==='language')T('SOME NAMES, TRICKS AND THE CHANGELOG STAY IN ENGLISH.',400,548,11,...GR.k,'c');
  legend(cur&&(cur.type==='slider'||cur.type==='choice'||cur.type==='toggle')?'{LSud} SELECT   {LSlr} CHANGE   {o} BACK':'{LSud} SELECT   {x} OK   {o} BACK');}
function drawCerts(){const tab=UI.certTab||0;frontBG();header(tab?'records':'certificates','CERTIFICATES');
  ['AWARDS','RECORDS'].forEach((t,i)=>{const x=250+i*160;rr(x,90,150,30,15);hx.fillStyle=i===tab?'#ffb52e':'rgba(255,255,255,.18)';hx.fill();hx.lineWidth=2;hx.strokeStyle='#fff';hx.stroke();icon(i?'records':'certificates',x+20,105,26,i===tab?1:.6);T(t,x+82,95,15,...(i===tab?GR.w:GR.k),'c');UI.rects.push({x,y:90,w:150,h:30,act:()=>{UI.certTab=i;}});});
  const got=CERT_LIST.filter(c=>CERTS[c[0]]).length;T(got+' / '+CERT_LIST.length,700,96,15,...GR.y,'r');
  if(!tab){CERT_LIST.forEach((c,i)=>{const col=i%4,row=Math.floor(i/4),x=46+col*180,y=130+row*71,sel=i===UI.menu,has=!!CERTS[c[0]];
      bevel(x,y,170,65,has?.75:.5,sel?'40,90,200':has?'60,50,10':'20,20,40');if(sel){rr(x-1,y-1,172,67,14);hx.lineWidth=3;hx.strokeStyle='#ffe14a';hx.stroke();}
      if(has)icon('certificates',x+32,y+32,48);else{icon('certificates',x+32,y+32,48,.22,true);icon('lock',x+32,y+34,36);}T(c[1],x+62,y+10,c[1].length>13?11:13,...(has?GR.y:GR.k));T(has?new Date(CERTS[c[0]]).toLocaleDateString():'LOCKED',x+62,y+36,11,...(has?GR.w:GR.k));
      UI.rects.push({x,y,w:170,h:65,i});});
    const c=CERT_LIST[UI.menu]||CERT_LIST[0];bevel(80,490,640,46,.75,'40,30,10');icon('tip',96,513,46);T(c[1]+':  '+c[2],410,503,15,...GR.w,'c');
    legend('{LS} SELECT   {L1}{R1} SWITCH PAGE   {o} BACK');}
  else{bevel(46,132,708,170,.7,'14,30,90');T('BEST TIME',430,140,12,...GR.k,'c');T('BEST LAP',560,140,12,...GR.k,'c');T('WINS',680,140,12,...GR.k,'c');
    MAP_KEYS.forEach((k,i)=>{const y=160+i*46;hx.fillStyle='#05060c';hx.fillRect(60,y,80,40);drawThumb(k,100,y+20,70,34,2);T(MAPINFO[k].name,152,y+4,16,...GR.w);T(MAPINFO[k].id,152,y+24,11,...GR.k);
      const b=bestOf(k),l=bestLapOf(k);T(b<Infinity?fmt(b):'--:--',430,y+10,17,...GR.y,'c');T(l<Infinity?fmt(l):'--:--',560,y+10,17,...GR.c,'c');T(String(STATS.trackWins[k]||0),680,y+10,17,...GR.g,'c');});
    const st=[['RACES',STATS.races],['WINS',STATS.wins],['ONLINE RACES',STATS.online],['ONLINE WINS',STATS.onlineWins],['TOP SPEED',Math.round(STATS.topSpeed)+' KM/H'],['BIGGEST AIR',STATS.bestAir.toFixed(2)+' S'],
      ['TRICKS LANDED',STATS.tricks],['BEST STUNT CASH','$'+STATS.bestCash.toLocaleString()],['CRASHES',STATS.crashes],['POWER-UPS USED',STATS.items],['DISTANCE RIDDEN',STATS.km.toFixed(1)+' KM'],['PERFECT LANDINGS',STATS.perfects||0]];
    bevel(46,312,708,214,.7,'14,30,90');st.forEach(([a,v],i)=>{const x=i<6?70:420,y=324+(i%6)*33;T(a,x,y,15,...GR.w);T(String(v),x+300,y,15,...GR.y,'r');});
    legend('{L1}{R1} SWITCH PAGE   {o} BACK');}}
function drawChangelog(){frontBG();header('changelog','CHANGELOG');const lines=[];for(const [v,t,notes] of CHANGES){lines.push(['H',v,t]);for(const n of notes)lines.push(['N',n]);lines.push(['G']);}
  const vis=12,max=Math.max(0,lines.length-vis);UI.scroll=Math.min(UI.scroll||0,max);bevel(60,96,680,440,.72,'14,30,90');
  lines.slice(UI.scroll,UI.scroll+vis+2).forEach((l,i)=>{const y=108+i*34;if(y>510)return;if(l[0]==='H'){T(l[1],84,y,20,...GR.y);T(l[2],230,y+2,17,...GR.c);}else if(l[0]==='N'){hx.fillStyle='#7cff4a';hx.fillRect(98,y+9,7,7);T(l[1],116,y+1,13,...GR.w);}});
  if(max){hx.fillStyle='rgba(255,255,255,.18)';hx.fillRect(724,110,6,410);hx.fillStyle='#ffe14a';hx.fillRect(724,110+410*UI.scroll/(lines.length),6,Math.max(20,410*vis/lines.length));}
  legend('{LSud} SCROLL   {o} BACK');}
function drawBind(){frontBG();header('keyboard','KEYBOARD BINDINGS');bevel(50,96,700,410,.72,'14,30,90');const items=frontItems();
  BIND_ROWS.forEach((b,i)=>{const col=i<7?0:1,x=66+col*344,y=110+(i%7)*50,sel=i===UI.menu;if(sel){rr(x-6,y-4,334,44,16);hx.fillStyle='#2a6be0';hx.fill();hx.lineWidth=2;hx.strokeStyle='#fff';hx.stroke();}
    rich(b[1],x,y+3,15,...GR.w);T(b[2],x+96,y+11,11,...GR.k);const key=UI.binding===b[0]?'...':keyName(SET.binds[b[0]]);rr(x+230,y+2,92,30,8);hx.fillStyle='rgba(255,255,255,.9)';hx.fill();
    hx.fillStyle='#1a2a60';hx.font='bold 14px '+UFONT;hx.textAlign='center';hx.fillText(key.slice(0,12),x+276,y+22);hx.textAlign='left';UI.rects.push({x:x-6,y:y-4,w:334,h:44,i});});
  {const i=14,sel=UI.menu===i;rr(250,460,300,34,17);hx.fillStyle=sel?'#ffb52e':'rgba(255,255,255,.2)';hx.fill();hx.lineWidth=2;hx.strokeStyle='#fff';hx.stroke();T('RESET TO PCSX2 LAYOUT',400,466,15,...GR.w,'c');UI.rects.push({x:250,y:460,w:300,h:34,i});}
  T('ARROW KEYS ALSO WORK AS THE D-PAD.   ESC = PAUSE / BACK.   M = MUTE.   CTRL+V = PASTE IN TEXT BOXES.',400,520,10,...GR.k,'c');
  if(UI.binding){const b=BIND_ROWS.find(r=>r[0]===UI.binding);hx.fillStyle='rgba(0,0,16,.6)';hx.fillRect(0,0,800,600);bevel(200,230,400,120,.92,'26,58,170');rich('PRESS A KEY FOR '+b[1],400,256,22,...GR.y,'c');T('ESC = CANCEL',400,306,12,...GR.k,'c');}
  legend('{LS} SELECT   {x} CHANGE KEY   {o} BACK');}
function drawConfirm(){const C=UI.confirm;if(!C)return;hx.fillStyle='rgba(0,0,16,.6)';hx.fillRect(0,0,800,600);bevel(150,200,500,200,.94,'60,20,20');icon('warning',190,240,60);
  T(C.title,230,218,24,...GR.y);T('ARE YOU SURE?',230,250,15,...GR.w);const words=C.text.split(' ');let line='',ly=284;for(const w of words){if((line+w).length>48){T(line,400,ly,12,...GR.w,'c');ly+=18;line='';}line+=w+' ';}T(line,400,ly,12,...GR.w,'c');
  ['YES','NO'].forEach((t,i)=>{const x=250+i*170;rr(x,350,130,36,18);hx.fillStyle=C.sel===i?'#ffb52e':'rgba(255,255,255,.2)';hx.fill();hx.lineWidth=2;hx.strokeStyle='#fff';hx.stroke();T(t,x+65,357,18,...GR.w,'c');
    UI.rects.push({x,y:350,w:130,h:36,act:()=>{UI.confirm=null;if(i===0)C.yes();}});});}
function drawTypingAny(){const T0=UI.typing;if(!T0)return;if(T0.kind==='code'||T0.kind==='name'){drawTyping();return;}hx.fillStyle='rgba(0,0,16,.6)';hx.fillRect(0,0,800,600);
  bevel(120,220,560,150,.94,'26,58,170');T(T0.prompt,400,236,20,...GR.w,'c');bevel(150,276,500,50,.8);const shown=T0.buf.length>38?'...'+T0.buf.slice(-36):T0.buf;
  hx.fillStyle='#fff';hx.font='bold 18px '+UFONT;hx.textAlign='center';hx.fillText(shown+(((clock*2)|0)%2?'_':' '),400,308);hx.textAlign='left';rich(TYPE_HINT,400,340,11,...GR.k,'c');}
function drawFront(){const s=UI.sub;
  if(s==null)drawMain();else if(s==='settings')drawSettingsHub();else if(s.startsWith('page:'))drawPage(s.slice(5));else if(s==='certs')drawCerts();else if(s==='shop')drawShop();else if(s==='profiles')drawProfiles();else if(s==='chars')drawChars();else if(s==='changelog')drawChangelog();else if(s==='bind')drawBind();
  else drawTitle();
  drawConfirm();drawTypingAny();}
// toasts: certificates earned, notices, FPS
let fpsT=performance.now(),fpsV=60;
function drawOverlays(){const now=performance.now(),d=now-fpsT;fpsT=now;fpsV=fpsV*.94+(1000/Math.max(d,1))*.06;
  if(SET.fps){hx.fillStyle='rgba(0,0,0,.5)';hx.fillRect(4,582,64,16);hx.fillStyle=fpsV>50?'#7cff4a':fpsV>28?'#ffe14a':'#ff5a3d';hx.font='bold 12px '+UFONT;hx.fillText('FPS '+Math.round(fpsV),9,595);}
  const A=UI.awards&&UI.awards[0];if(A){A.t+=d/1000;const y=A.t<.35?-80+A.t/.35*170:A.t>3.4?90-(A.t-3.4)/.35*170:90;bevel(230,y,340,64,.92,'60,50,10');icon('certificates',268,y+32,64);T('CERTIFICATE EARNED!',310,y+10,14,...GR.c);T(A.name,310,y+30,22,...GR.y);if(A.t>3.75)UI.awards.shift();}
  if(UI.note){UI.note.life-=d/1000;const a=clamp(UI.note.life/.3,0,1);const bad=UI.note.k==='warning';bevel(200,466,400,48,.92*a,bad?'90,60,10':'26,58,170');if(UI.note.k)icon(UI.note.k,228,490,34,a);T(UI.note.t,412,480,15,...GR.w,'c',1,a);if(UI.note.life<=0)UI.note=null;}}
hud.addEventListener('wheel',e=>{if(UI.sub==='changelog'){UI.scroll=Math.max(0,(UI.scroll||0)+(e.deltaY>0?1:-1));e.preventDefault();}},{passive:false});
function normServer(u){u=String(u||'').trim();if(!u)return '';u=u.replace(/^https:\/\//i,'wss://').replace(/^http:\/\//i,'ws://');if(!/^wss?:\/\//i.test(u))u='wss://'+u;u=u.replace(/\/+$/,'');return /^wss?:\/\/[^/]+$/i.test(u)?u+'/live':u;}
applyAll();
