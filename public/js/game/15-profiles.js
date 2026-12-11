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

// ---------------------------------------------------------------- drawing
// head + shoulders, for the profile list and the main menu
function avatar(cx,cy,r,pal){hx.save();hx.beginPath();hx.ellipse(cx,cy+r*.95,r*.95,r*.55,0,Math.PI,0);hx.fillStyle=pal.shirt;hx.fill();
  hx.beginPath();hx.arc(cx,cy,r*.52,0,7);hx.fillStyle=pal.skin;hx.fill();
  hx.beginPath();hx.arc(cx,cy-r*.08,r*.6,Math.PI*1.02,Math.PI*1.98);hx.closePath();hx.fillStyle=pal.helmet;hx.fill();
  hx.fillStyle='#202028';hx.fillRect(cx+r*.05,cy-r*.12,r*.55,r*.12);hx.restore();}
// a rider standing on the bike (side view)
function riderBike2D(cx,cy,s,pal,wrapId){bike2D(cx,cy,s,wrapId);const P=(x,y)=>[cx+x*s,cy+y*s];
  const ln=(pts,w,col)=>{hx.beginPath();hx.moveTo(...P(...pts[0]));for(const p of pts.slice(1))hx.lineTo(...P(...p));hx.lineWidth=w*s;hx.strokeStyle=col;hx.lineCap='round';hx.lineJoin='round';hx.stroke();};
  const shoe=(x,y)=>{hx.beginPath();hx.ellipse(...P(x,y),.075*s,.035*s,0,0,7);hx.fillStyle='#f6f6f6';hx.fill();hx.fillRect(P(x,y)[0]-.075*s,P(x,y)[1]+.015*s,.15*s,.022*s);hx.fillStyle=pal.sole;hx.fillRect(P(x,y)[0]-.075*s,P(x,y)[1]+.02*s,.15*s,.018*s);};
  ln([[-.1,-.44],[-.04,-.06],[-.1,.3]],.085,pal.pants);shoe(-.1,.3);
  ln([[-.1,-.46],[.12,-.8]],.17,pal.shirt);
  ln([[-.1,-.44],[.14,-.1],[.08,.26]],.09,pal.pants);shoe(.08,.26);
  ln([[.12,-.78],[.3,-.58]],.07,pal.shirt);ln([[.3,-.58],[.44,-.32]],.055,pal.skin);hx.beginPath();hx.arc(...P(.44,-.31),.035*s,0,7);hx.fillStyle='#26262e';hx.fill();
  const H=P(.2,-.96);hx.beginPath();hx.arc(H[0],H[1],.1*s,0,7);hx.fillStyle=pal.skin;hx.fill();
  hx.beginPath();hx.arc(H[0]-.005*s,H[1]-.01*s,.125*s,Math.PI*1.03,Math.PI*2.02);hx.closePath();hx.fillStyle=pal.helmet;hx.fill();
  hx.beginPath();hx.moveTo(H[0]+.06*s,H[1]-.01*s);hx.lineTo(H[0]+.16*s,H[1]-.005*s);hx.lineWidth=.035*s;hx.strokeStyle='#202028';hx.stroke();}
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
    riderBike2D(436,214,92,C.pal,D.bc.wrap||'stock');
    T(p.name,530,108,26,...GR.y);T('RIDER: '+C.name,530,142,13,...GR.w);T(C.desc,530,160,11,...GR.k);
    const rows=[['RACES',S0.races],['WINS',S0.wins],['CASH',money(D.bc.cash)],['WRAPS',D.bc.wraps.filter(w=>w!=='stock').length+'/'+DROPS.length],['TRICKS',S0.tricks],['PERFECTS',S0.perfects||0]];
    rows.forEach(([a,b],i)=>{const x=530+(i%2)*124,y=186+Math.floor(i/2)*22;T(a,x,y,11,...GR.k);T(String(b),x+116,y,13,...GR.w,'r');});
    const got=CERT_LIST.filter(c=>D.certs[c[0]]).length;T('CERTIFICATES  '+got+' / '+CERT_LIST.length,360,268,15,...GR.y);
    CERT_LIST.forEach((c,i)=>{const x=380+(i%8)*50,y=310+Math.floor(i/8)*50,has=!!D.certs[c[0]];
      rr(x-22,y-22,44,44,10);hx.fillStyle=has?'rgba(255,225,74,.22)':'rgba(0,0,0,.3)';hx.fill();
      if(has)icon('certificates',x,y,36);else{icon('certificates',x,y,36,.18,true);icon('lock',x,y+2,20,.8);}});
    T('BEST TIMES',360,418,12,...GR.k);MAP_KEYS.forEach((k,i)=>{const t=D.best[k];T(MAPINFO[k].id.replace('br_','').toUpperCase(),360+i*140,436,11,...GR.w);T(isFinite(t)?fmt(t):'--:--',360+i*140,452,15,...(isFinite(t)?GR.y:GR.k));});}
  // action buttons
  if(p){const w=180,x0=400-(4*w+30)/2;PACTS.forEach((a,i)=>{const x=x0+i*(w+10),y=500,s=i===(UI.pAct|0);rr(x,y,w,36,18);const g=hx.createLinearGradient(0,y,0,y+36);
      const dis=(i===3||i===0)&&p.id===PROFILES.active;if(s){g.addColorStop(0,'#fff2a8');g.addColorStop(1,'#ff9a1a');}else{g.addColorStop(0,dis?'#9aa6b8':'#7fb4ff');g.addColorStop(1,dis?'#4a5568':'#2a5fd0');}
      hx.fillStyle=g;hx.fill();hx.lineWidth=2;hx.strokeStyle='#fff';hx.stroke();T(a,x+w/2,y+9,15,...GR.w,'c');UI.rects.push({x,y,w,h:36,act:()=>{UI.pAct=i;profileAct(p,i);}});});}
  else{rr(310,500,180,36,18);hx.fillStyle='#ff9a1a';hx.fill();hx.lineWidth=2;hx.strokeStyle='#fff';hx.stroke();T('CREATE PROFILE',400,509,15,...GR.w,'c');UI.rects.push({x:310,y:500,w:180,h:36,act:newProfile});}
  legend(p?'{LSud} PROFILE   {LSlr} ACTION   {x} OK   {o} BACK':'{LSud} PROFILE   {x} CREATE   {o} BACK');}
function drawChars(){frontBG();const p=PROFILES.list.find(x=>x.id===UI.charFor);header('acct','CHOOSE YOUR RIDER');if(p)T(p.name,760,38,16,...GR.w,'r');
  const sel=clamp(UI.menu,0,CHARS.length-1),wrap=p&&p.id===PROFILES.active?BC.wrap:p?profData(p.id).bc.wrap:'stock';
  CHARS.forEach((C,i)=>{const col=i%4,row=Math.floor(i/4),x=30+col*188,y=96+row*196,s=i===sel;
    bevel(x,y,176,186,s?.85:.6,s?'40,90,200':'16,30,84');if(s){rr(x-1,y-1,178,188,14);hx.lineWidth=3;hx.strokeStyle='#ffe14a';hx.stroke();}
    riderBike2D(x+86,y+112+(s?Math.sin(clock*5)*2:0),66,C.pal,wrap||'stock');T(C.name,x+88,y+156,18,...(s?GR.y:GR.w),'c');
    if(p&&(p.char|0)===i)icon('success',x+156,y+20,26);UI.rects.push({x,y,w:176,h:186,i});});
  bevel(30,500,740,40,.7,'40,30,10');icon('tip',46,520,46);rich(CHARS[sel].name+': '+CHARS[sel].desc+'  (LOOKS ONLY, NO STAT CHANGES)',410,512,13,...GR.w,'c');
  legend('{LS} CHOOSE   {x} PICK RIDER   {o} BACK');}
// "playing as" chip on the main menu
function profileChip(){const p=PROFILE(),x=588;rr(x,14,196,46,16);hx.fillStyle='rgba(0,10,40,.55)';hx.fill();hx.lineWidth=2;hx.strokeStyle='rgba(255,255,255,.6)';hx.stroke();
  avatar(x+24,38,19,myChar().pal);T('PLAYING AS',x+48,18,10,...GR.k);T(p.name,x+48,31,18,...GR.y);UI.rects.push({x,y:14,w:196,h:46,act:()=>{UI.sub='profiles';UI.menu=PROFILES.list.indexOf(p);UI.pAct=0;}});}
