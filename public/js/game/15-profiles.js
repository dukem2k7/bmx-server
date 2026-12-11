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
// big cartoon head, front-on, with the rider's hair / headgear (Trike Racers style)
function head2D(cx,cy,R,pal){const H=pal.head||{style:'helmet'},c1=H.c1||'#3a2414',c2=H.c2||'#ffffff',st=H.style;hx.save();hx.lineJoin='round';
  const C=(x,y,r,f,a0=0,a1=Math.PI*2)=>{hx.beginPath();hx.arc(cx+x*R,cy+y*R,r*R,a0,a1);hx.fillStyle=f;hx.fill();},
    E=(x,y,rx,ry,f,rot=0)=>{hx.beginPath();hx.ellipse(cx+x*R,cy+y*R,rx*R,ry*R,rot,0,7);hx.fillStyle=f;hx.fill();},
    Pg=(pts,f)=>{hx.beginPath();pts.forEach(([x,y],i)=>i?hx.lineTo(cx+x*R,cy+y*R):hx.moveTo(cx+x*R,cy+y*R));hx.closePath();hx.fillStyle=f;hx.fill();},
    O=()=>{hx.lineWidth=Math.max(1.5,R*.06);hx.strokeStyle='rgba(20,10,10,.85)';hx.stroke();};
  // behind the head
  if(st==='afro'){C(0,-.18,1.22,c1);hx.beginPath();hx.arc(cx,cy-.18*R,1.22*R,0,7);O();}
  if(st==='pigtails')for(const s of[-1,1]){C(s*1.08,.05,.42,c1);hx.beginPath();hx.arc(cx+s*1.08*R,cy+.05*R,.42*R,0,7);O();}
  if(st==='ponytail')E(.75,.35,.28,.55,c1,-.5);
  // ears + face
  for(const s of[-1,1]){C(s*.93,.08,.2,pal.skin);}
  hx.beginPath();hx.arc(cx,cy,R,0,7);hx.fillStyle=pal.skin;hx.fill();O();
  hx.beginPath();hx.arc(cx-.3*R,cy+.3*R,.16*R,0,7);hx.arc(cx+.3*R,cy+.3*R,.16*R,0,7);hx.fillStyle='rgba(255,90,90,.18)';hx.fill();
  for(const s of[-1,1]){E(s*.33,.02,.22,.27,'#ffffff');hx.beginPath();hx.ellipse(cx+s*.33*R,cy+.02*R,.22*R,.27*R,0,0,7);hx.lineWidth=Math.max(1,R*.035);hx.strokeStyle='#1a1010';hx.stroke();
    E(s*.33+.05,.06,.11,.14,'#1a1010');C(s*.33+.09,-.02,.04,'#ffffff');}
  hx.beginPath();hx.arc(cx,cy+.38*R,.28*R,.15,Math.PI-.15);hx.lineWidth=Math.max(1.5,R*.07);hx.strokeStyle='#5a1a20';hx.lineCap='round';hx.stroke();
  if(st==='mohawk'){for(const s of[-1,1]){hx.beginPath();hx.moveTo(cx+s*.12*R,cy-.62*R);hx.lineTo(cx+s*.5*R,cy-.48*R);hx.lineWidth=R*.12;hx.strokeStyle='#1a1010';hx.stroke();}}
  // on top of the head
  const dome=(f,cut=.15)=>{hx.beginPath();hx.arc(cx,cy,1.04*R,Math.PI+cut,-cut);hx.closePath();hx.fillStyle=f;hx.fill();O();};
  switch(st){
    case 'helmet':dome(pal.helmet,.05);hx.fillStyle='#ffffff';hx.fillRect(cx-.08*R,cy-1.04*R,.16*R,.95*R);hx.beginPath();hx.arc(cx,cy,1.04*R,Math.PI+.05,-.05);hx.closePath();O();
      hx.fillStyle='#202028';hx.beginPath();hx.moveTo(cx-1.1*R,cy-.28*R);hx.lineTo(cx+1.1*R,cy-.28*R);hx.lineTo(cx+.95*R,cy-.12*R);hx.lineTo(cx-.95*R,cy-.12*R);hx.closePath();hx.fill();break;
    case 'spiky':for(let i=-3;i<=3;i++){Pg([[i*.28-.18,-.6],[i*.33,-1.45+Math.abs(i)*.12],[i*.28+.18,-.6]],c1);}dome(c1,.35);hx.fillStyle=c2;hx.fillRect(cx-.98*R,cy-.42*R,1.96*R,.16*R);break;
    case 'pigtails':dome(c1,.2);Pg([[-.9,-.4],[-.2,-.55],[.3,-.3],[.9,-.45],[.9,-.7],[-.9,-.7]],c1);for(const s of[-1,1])E(s*.78,-.38,.12,.2,c2,s*.6);break;
    case 'cap':dome(c1,.1);hx.fillStyle=c2;hx.beginPath();hx.arc(cx,cy-1.04*R,.1*R,0,7);hx.fill();hx.fillStyle=c1;hx.fillRect(cx-.9*R,cy-.32*R,1.8*R,.12*R);break;
    case 'afro':C(0,-.62,.72,c1);hx.beginPath();hx.arc(cx,cy-.1*R,1.12*R,Math.PI*1.05,Math.PI*1.95);hx.lineWidth=R*.13;hx.strokeStyle=c2;hx.stroke();for(const s of[-1,1]){E(s*1.08,.05,.2,.32,c2);hx.beginPath();hx.ellipse(cx+s*1.08*R,cy+.05*R,.2*R,.32*R,0,0,7);O();}break;
    case 'beanie':dome(c1,.12);hx.fillStyle=c1;hx.fillRect(cx-1.04*R,cy-.42*R,2.08*R,.26*R);hx.strokeStyle='rgba(0,0,0,.25)';hx.lineWidth=R*.04;for(let i=-4;i<=4;i++){hx.beginPath();hx.moveTo(cx+i*.22*R,cy-.42*R);hx.lineTo(cx+i*.22*R,cy-.16*R);hx.stroke();}C(0,-1.15,.26,c2);break;
    case 'mohawk':Pg([[-.18,-.62],[-.3,-1.3],[-.1,-1.1],[0,-1.55],[.1,-1.1],[.3,-1.3],[.18,-.62]],c1);hx.beginPath();hx.moveTo(cx-.18*R,cy-.62*R);hx.lineTo(cx,cy-1.55*R);hx.lineTo(cx+.18*R,cy-.62*R);O();break;
    case 'earmuffs':dome(c1,.25);Pg([[-.95,-.4],[-.5,-.62],[0,-.45],[.5,-.62],[.95,-.4],[.95,-.7],[-.95,-.7]],c1);hx.beginPath();hx.arc(cx,cy-.05*R,1.1*R,Math.PI*1.08,Math.PI*1.92);hx.lineWidth=R*.12;hx.strokeStyle=c2;hx.stroke();
      for(const s of[-1,1]){C(s*1.02,.02,.32,c2);hx.beginPath();hx.arc(cx+s*1.02*R,cy+.02*R,.32*R,0,7);O();}break;
    case 'ponytail':dome(c1,.15);hx.fillStyle=c2;hx.fillRect(cx+.55*R,cy-.62*R,.2*R,.2*R);break;
    case 'bandana':dome(c1,.12);hx.fillStyle='rgba(255,255,255,.55)';for(let i=-2;i<=2;i++){hx.beginPath();hx.arc(cx+i*.38*R,cy-.62*R,.07*R,0,7);hx.fill();}break;}
  hx.restore();}
function avatar(cx,cy,r,pal){hx.save();hx.beginPath();hx.ellipse(cx,cy+r*1.05,r*.95,r*.5,0,Math.PI,0);hx.fillStyle=pal.shirt;hx.fill();hx.restore();head2D(cx,cy-r*.02,r*.62,pal);}
// a rider standing on the bike (side view)
function riderBike2D(cx,cy,s,pal,wrapId){bike2D(cx,cy,s,wrapId);const P=(x,y)=>[cx+x*s,cy+y*s];
  const ln=(pts,w,col)=>{hx.beginPath();hx.moveTo(...P(...pts[0]));for(const p of pts.slice(1))hx.lineTo(...P(...p));hx.lineWidth=w*s;hx.strokeStyle=col;hx.lineCap='round';hx.lineJoin='round';hx.stroke();};
  const shoe=(x,y)=>{hx.beginPath();hx.ellipse(...P(x,y),.075*s,.035*s,0,0,7);hx.fillStyle='#f6f6f6';hx.fill();hx.fillRect(P(x,y)[0]-.075*s,P(x,y)[1]+.015*s,.15*s,.022*s);hx.fillStyle=pal.sole;hx.fillRect(P(x,y)[0]-.075*s,P(x,y)[1]+.02*s,.15*s,.018*s);};
  ln([[-.1,-.44],[-.04,-.06],[-.1,.3]],.085,pal.pants);shoe(-.1,.3);
  ln([[-.1,-.46],[.12,-.8]],.17,pal.shirt);
  ln([[-.1,-.44],[.14,-.1],[.08,.26]],.09,pal.pants);shoe(.08,.26);
  ln([[.12,-.78],[.3,-.58]],.07,pal.shirt);ln([[.3,-.58],[.44,-.32]],.055,pal.skin);hx.beginPath();hx.arc(...P(.44,-.31),.035*s,0,7);hx.fillStyle='#26262e';hx.fill();
  const H=P(.2,-1.17);head2D(H[0],H[1],.31*s,pal);}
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
    riderBike2D(436,238,72,C.pal,D.bc.wrap||'stock');
    T(p.name,530,108,26,...GR.y);T('RIDER: '+C.name,530,142,13,...GR.w);T(C.desc,530,160,11,...GR.k);
    const rows=[['RACES',S0.races],['WINS',S0.wins],['CASH',money(D.bc.cash)],['WRAPS',D.bc.wraps.filter(w=>w!=='stock').length+'/'+DROPS.length],['TRICKS',S0.tricks],['PERFECTS',S0.perfects||0]];
    rows.forEach(([a,b],i)=>{const x=530+(i%2)*124,y=186+Math.floor(i/2)*22;T(a,x,y,11,...GR.k);T(String(b),x+116,y,13,...GR.w,'r');});
    const got=CERT_LIST.filter(c=>D.certs[c[0]]).length;T('CERTIFICATES  '+got+' / '+CERT_LIST.length,360,286,15,...GR.y);
    CERT_LIST.forEach((c,i)=>{const x=380+(i%8)*50,y=326+Math.floor(i/8)*48,has=!!D.certs[c[0]];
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
    riderBike2D(x+86,y+118+(s?Math.sin(clock*5)*2:0),60,C.pal,wrap||'stock');T(C.name,x+88,y+158,18,...(s?GR.y:GR.w),'c');
    if(p&&(p.char|0)===i)icon('success',x+156,y+20,26);UI.rects.push({x,y,w:176,h:186,i});});
  bevel(30,500,740,40,.7,'40,30,10');icon('tip',46,520,46);rich(CHARS[sel].name+': '+CHARS[sel].desc+'  (LOOKS ONLY, NO STAT CHANGES)',410,512,13,...GR.w,'c');
  legend('{LS} CHOOSE   {x} PICK RIDER   {o} BACK');}
// "playing as" chip on the main menu
function profileChip(){const p=PROFILE(),x=588;rr(x,14,196,46,16);hx.fillStyle='rgba(0,10,40,.55)';hx.fill();hx.lineWidth=2;hx.strokeStyle='rgba(255,255,255,.6)';hx.stroke();
  avatar(x+24,38,19,myChar().pal);T('PLAYING AS',x+48,18,10,...GR.k);T(p.name,x+48,31,18,...GR.y);UI.rects.push({x,y:14,w:196,h:46,act:()=>{UI.sub='profiles';UI.menu=PROFILES.list.indexOf(p);UI.pAct=0;}});}
