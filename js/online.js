/* Klecksball – Online-Modus über den Spielraum von Claude-Artifacts */

/* Online: Jeder Browser rechnet seinen eigenen Klecks sofort selbst. Den Ball rechnet, auf wessen Seite er gerade ist;
   fliegt er übers Netz, wechselt die Ball-Hoheit. Rot führt Spielstand, Aufschlag und Pause. */
let roomNs,room=null,role=null,code='',guestSeen=false,hostSeen=false,seq=0,lastSend=0,waitBack=false,joinTry=0,sendNow=false;
let ballOwner=0,ballK=0,lastH=-1,rally=0,seenRally=-1,reported=-1,prN=0,prLast=null,hostPrSeen=null,lastQ={},lastFxBy={};
const ballOff={x:0,y:0};
/* Laufzeitmessung: jeder sendet seine Uhrzeit mit und spiegelt die zuletzt empfangene zurück */
let rttEst=0,lastRemTs={},lastRemRecv={};
const leadFrames=()=>Math.min(30,Math.round(rttEst/2/STEP));
const tgt={P:{x:175,y:G-R,vx:0,vy:0},A:{x:625,y:G-R,vx:0,vy:0}};
const mySide=()=>role==='host'?0:role==='guest'?1:-1;
const ownBall=()=>mode!=='online'||ballOwner===mySide();
const link=()=>ART_URL+'#spiel-'+code;
const newCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),x=>'abcdefghijkmnpqrstuvwxyz23456789'[x%32]).join('');
const hashCode=()=>{const m=/^#spiel-([a-z0-9]{6})$/.exec(location.hash||'');return m?m[1]:''};
async function getRoom(){
  if(roomNs!==undefined)return roomNs;
  try{roomNs=(await window.claude?.use?.('room'))||null}catch(e){roomNs=null}
  return roomNs;
}
function netUI(){
  const n=$('netS'),ok=role==='host'?guestSeen:hostSeen;
  const txt=!room?'Verbinde …':role==='host'?(guestSeen?'Blau ist verbunden':'Warte auf Mitspieler'):role==='guest'?(hostSeen?'Verbunden mit Rot':'Warte auf Rot'):role==='watch'?'Du schaust zu':'Verbinde …';
  n.textContent='';const d=document.createElement('i');d.className='dot'+(ok?' ok':'');n.append(d,txt);
  $('netL').value=code?link():'';
  names();
  $('bNew').disabled=$('bPause').disabled=mode==='online'&&role!=='host';
}
function resetNet(){
  ballOwner=0;ballK=0;lastH=-1;rally=0;seenRally=-1;reported=-1;prLast=null;hostPrSeen=null;lastQ={};lastFxBy={};pkLast=null;hostPkSeen=null;
  ballOff.x=ballOff.y=0;fxLog=[];sendNow=false;rttEst=0;lastRemTs={};lastRemRecv={};
}
async function goOnline(c,creator){
  const my=++joinTry;
  code=c;role=null;room=null;guestSeen=hostSeen=false;waitBack=false;resetNet();
  if(location.hash!=='#spiel-'+c){try{location.hash='spiel-'+c}catch(e){}}
  score=[0,0];touches=[0,0];hud();state='wait';netUI();
  showOv('Verbinde …','Einen Moment, der Spielraum wird geöffnet.',null);
  const ns=await getRoom();
  if(my!==joinTry)return;
  if(!ns){showOv('Online geht hier nicht','Öffne das Spiel direkt auf claude.ai und melde dich an. Wer mitspielen will, braucht Zugriff auf dieses Artifact.',null);return}
  let r;
  try{r=await ns.join('klecks-'+c)}catch(e){if(my===joinTry)showOv('Kein Spielraum',`Der Raum ließ sich nicht öffnen (${String(e&&e.code||'Fehler')}). Versuch es gleich noch einmal.`,null);return}
  if(my!==joinTry){r.leave().catch(()=>{});return}
  room=r;
  if(creator)becomeHost();
  else{room.presence({role:'pending'}).catch(()=>{});guestOverlay();setTimeout(()=>{if(my===joinTry)decideRole()},1800)}
  netUI();
}
function others(){return room?room.peers().filter(p=>!p.sameTab&&p.presence&&typeof p.presence==='object'):[]}
function decideRole(){
  if(!room)return;
  const o=others(),h=o.some(p=>p.presence.role==='host'),g=o.some(p=>p.presence.role==='guest');
  if(!h)becomeHost();
  else{
    role=g?'watch':'guest';resetNet();
    room.presence({role,q:++seq,me:null,bl:null,g:null,pr:null,fx:[]}).catch(()=>{});
    state='wait';hostSeen=true;P=mk(175,0);A=mk(625,1);guestOverlay();
  }
  netUI();
}
function becomeHost(){
  role='host';resetNet();resetPU();score=[0,0];server=0;hud();P=mk(175,0);A=mk(625,1);
  ball=newBall(200,230,0,0,true,0);state='wait';
  room.presence(payload()).catch(()=>{});
  guestSeen=others().some(p=>p.presence.role==='guest');
  hostOverlay();netUI();
}
function leaveOnline(){
  joinTry++;
  if(room)room.leave().catch(()=>{});
  room=null;role=null;code='';guestSeen=hostSeen=false;resetNet();
  if(hashCode()){try{location.hash=''}catch(e){}}
}
function hostOverlay(){
  if(!guestSeen)showOv('Warte auf Mitspieler','Schick den Link unter dem Spielfeld an die Person, mit der du spielen willst. Sie braucht Zugriff auf dieses Artifact und muss angemeldet sein.','Link kopieren',copyLink);
  else showOv('Blau ist da','Du spielst Rot auf der linken Seite. Es geht los, sobald du anpfeifst.','Anpfiff',newGame);
}
function guestOverlay(){
  if(role===null){showOv('Verbinde …','Einen Moment, ich suche das Spiel.',null);return}
  const who=role==='watch'?'Es spielen schon zwei, du schaust zu. ':'';
  if(!hostSeen){showOv('Warte auf Rot',who+'Rot ist gerade nicht im Spiel. Sobald Rot die Seite offen hat, geht es weiter.',null);return}
  if(state==='play'||state==='dead'){hideOv();return}
  if(state==='paused'){showOv('Pause',who+'Rot hat das Spiel angehalten.',null);return}
  if(state==='over'){const w=score[0]>score[1]?0:1;showOv(winText(w),`Endstand ${score[0]} : ${score[1]}. Rot kann eine neue Runde starten.`,null);return}
  showOv('Verbunden',who||'Du spielst Blau auf der rechten Seite. Rot pfeift gleich an.',null);
}
function copyLink(){
  const b=$('bCopy'),l=link();
  try{navigator.clipboard.writeText(l).then(()=>{b.textContent='Kopiert';setTimeout(()=>b.textContent='Link kopieren',1600)},()=>$('netL').select())}catch(e){$('netL').select()}
}

/* Punkte: Rot vergibt sie selbst, Blau meldet Fehler auf seiner Seite (Ball im Sand, vier Berührungen) an Rot */
function scoreTo(w,why){
  if(mode!=='online'||role==='host'){point(w,why);return}
  if(role==='guest'&&reported!==rally){reported=rally;prN++;prLast=[prN,w,why,rally];sendNow=true}
}

/* Was gesendet wird: der eigene Klecks, der Ball (mit Besitzer und Wechselzähler), Effekte; Rot zusätzlich den Spielstand */
const r1=v=>Math.round(v*10)/10;
const num=v=>Number.isFinite(+v)?+v:0;
const at=(a,i)=>Array.isArray(a)?num(a[i]):0;
function blobPack(b){return[r1(b.x),r1(b.y),r1(b.vx),r1(b.vy),r1(b.sq),b.dash>0?1:0,b.dashDir]}
function payload(){
  const s=mySide(),p={role,q:++seq,fx:fxLog},tn=performance.now(),other=role==='host'?'guest':'host';
  p.ts=Math.round(tn);
  if(lastRemTs[other]!=null){p.et=lastRemTs[other];p.eh=Math.round(tn-lastRemRecv[other])}
  if(s>=0){
    p.me=blobPack(s?A:P);
    p.bl={o:ballOwner,k:ballK,h:ball.h||0,x:r1(ball.x),y:r1(ball.y),vx:r1(ball.vx),vy:r1(ball.vy),hd:ball.held?1:0,r:r1(ball.rot),p:ball.power,tc:touches[s],lt:ball.lt};
  }
  if(role==='host')p.g={st:state,sc:score,sv:server,ry:rally,m:[msg.w,msg.b,msg.t],pu:pups.map(q=>[q.id,PUK.indexOf(q.k),r1(q.x),r1(q.y),q.a]),ef:eff};
  if(role==='guest'){p.pr=prLast;p.pk=pkLast}
  return p;
}
/* Ball aus einer Nachricht bauen und um die gemessene Laufzeit vorausrechnen (reine Flugbahn, ohne Punkte) */
function ballFrom(m){
  const b=newBall(num(m.x),num(m.y),num(m.vx),num(m.vy),!!m.hd,num(m.r));
  b.power=Math.max(0,Math.min(2,num(m.p)|0));b.h=num(m.h);b.lt=m.lt===0||m.lt===1?m.lt:-1;b.trail=ball.trail;return b;
}
function ffBall(b,n){
  const keep=ball,st=state;ball=b;state='dead';
  for(let i=0;i<n&&!ball.held;i++){stepBall(.5);stepBall(.5);ball.rot+=ball.vx*.025}
  const r=ball;ball=keep;state=st;return r;
}
function adopt(b){
  if(Math.hypot(ball.x-b.x,ball.y-b.y)<200){ballOff.x+=ball.x-b.x;ballOff.y+=ball.y-b.y}else ballOff.x=ballOff.y=0;
  ball=b;lastH=b.h;
}
function onBall(m,from){
  const k=num(m.k),o=num(m.o)?1:0,me=mySide(),ff=leadFrames();
  if(k>ballK){
    const b=ffBall(ballFrom(m),ff);ballK=k;ballOwner=o;adopt(b);
    if(o===me){touches[me]=0;lastSide=-1;cool[me]=0}
    return;
  }
  /* Gleiche Ball-Hoheit: nur übernehmen, wenn der Besitzer den Ball getroffen hat oder die Vorhersage abweicht */
  if(k===ballK&&ballOwner===from&&from!==me){
    const b=ffBall(ballFrom(m),ff);
    if(b.h!==lastH||b.held!==ball.held||Math.hypot(ball.x-b.x,ball.y-b.y)>60)adopt(b);
    else ball.power=b.power;
  }
}
function applyGame(g){
  const sc=[at(g.sc,0),at(g.sc,1)];
  if(sc[0]!==score[0]||sc[1]!==score[1]){const w=sc[0]>score[0]?0:sc[1]>score[1]?1:null;score=sc;hud(w);if(w!=null)sfx(660,.3,'triangle',.2)}
  server=num(g.sv)?1:0;
  msg.w=at(g.m,0)?1:0;msg.b=Array.isArray(g.m)?String(g.m[1]??'').slice(0,60):'';msg.t=at(g.m,2);
  const ry=num(g.ry);
  if(ry!==seenRally){seenRally=ry;rally=ry;if(role==='guest'){A=mk(625,1);touches=[0,0];lastSide=-1;cool=[0,0];dashReq[0]=0}}
  if(Array.isArray(g.pu)){
    const old=new Map(pups.map(q=>[q.id,q]));
    pups=g.pu.filter(Array.isArray).slice(0,4).map(a=>{const id=at(a,0),k=PUK[at(a,1)]||'turbo',o=old.get(id),q=o||{id,k,x:0,y:0,a:0};q.k=k;q.x=at(a,2);q.y=at(a,3);if(Math.abs(q.a-at(a,4))>6)q.a=at(a,4);return q});
    for(const id of puGone)if(!pups.some(q=>q.id===id))puGone.delete(id);
  }
  if(Array.isArray(g.ef))eff=[0,1].map(s=>[0,1,2,3].map(i=>Math.max(0,Math.min(600,at(g.ef[s],i)))));
  const st=STATES.includes(g.st)?g.st:'wait';
  if(st!==state){state=st;guestOverlay()}
}
function onRemote(p,who){
  const from=who==='host'?0:1,b=from?A:P,g=from?tgt.A:tgt.P,tn=performance.now();
  if(Number.isFinite(p.et)&&Number.isFinite(p.eh)&&p.et<=tn){const r=tn-p.et-p.eh;if(r>=0&&r<2000)rttEst=rttEst?rttEst*.8+r*.2:r}
  if(Number.isFinite(p.ts)){lastRemTs[who]=p.ts;lastRemRecv[who]=tn}
  if(who==='host'&&role!=='host'&&p.g&&typeof p.g==='object')applyGame(p.g);
  if(Array.isArray(p.me)){
    g.x=at(p.me,0);g.y=at(p.me,1);g.vx=at(p.me,2);g.vy=at(p.me,3);b.sq=at(p.me,4);b.dash=at(p.me,5);b.dashDir=at(p.me,6)<0?-1:1;
    for(let i=leadFrames();i>0;i--){g.x+=g.vx;g.vy=Math.min(g.vy+CFG.player.gravity,20);g.y=Math.min(G-R,g.y+g.vy)}
  }
  if(p.bl&&typeof p.bl==='object'){onBall(p.bl,from);if(from!==mySide())touches[from]=Math.max(0,Math.min(4,num(p.bl.tc)))}
  if(Array.isArray(p.fx)){
    const ev=p.fx.filter(e=>e&&typeof e==='object'),top=ev.length?num(ev[ev.length-1].i):0;
    if(lastFxBy[who]===undefined||top<lastFxBy[who])lastFxBy[who]=top;
    else for(const e of ev){const i=num(e.i);if(i>lastFxBy[who]){lastFxBy[who]=i;if(FXK.includes(e.k))playFx(e.k,num(e.x),num(e.y))}}
  }
  if(who==='guest'&&role==='host'&&Array.isArray(p.pr)){
    const n=num(p.pr[0]);
    if(n!==hostPrSeen){hostPrSeen=n;if(state==='play'&&num(p.pr[3])===rally&&num(p.pr[1])===0)point(0,String(p.pr[2]??'').slice(0,60))}
  }
  if(who==='guest'&&role==='host'&&Array.isArray(p.pk)){
    const n=num(p.pk[0]);
    if(n!==hostPkSeen){hostPkSeen=n;const s=num(p.pk[2]);if(s===0||s===1)applyPU(num(p.pk[1]),s)}
  }
}
function netTick(ts){
  if(!room||!role)return;
  const o=others();
  if(role==='host'){
    const me=room.peers().find(p=>p.sameTab),rival=o.find(p=>p.presence.role==='host');
    if(rival&&me&&rival.peer<me.peer){decideRole();return}
    const has=o.some(p=>p.presence.role==='guest');
    if(has!==guestSeen){guestSeen=has;onGuest(has);netUI()}
  }else{
    const has=o.some(p=>p.presence.role==='host');
    if(has!==hostSeen){hostSeen=has;guestOverlay();netUI()}
  }
  for(const who of['host','guest']){
    if(who===role)continue;
    const p=o.find(x=>x.presence.role===who);
    if(p&&p.presence.q!==lastQ[who]){lastQ[who]=p.presence.q;onRemote(p.presence,who)}
  }
  if(role!=='watch'&&(sendNow||ts-lastSend>=33)){sendNow=false;lastSend=ts;room.presence(payload()).catch(()=>{})}
}
function onGuest(has){
  if(has){
    if(state==='wait')hostOverlay();
    else if(waitBack)showOv('Blau ist zurück',`Stand ${score[0]} : ${score[1]}.`,'Weiter',resume);
  }else{
    lastQ.guest=undefined;lastFxBy.guest=undefined;
    if(state==='play'||state==='dead'){prev=state;state='paused';waitBack=true;showOv('Blau ist weg','Das Spiel wartet, bis Blau die Seite wieder offen hat.',null)}
    else if(state==='wait')hostOverlay();
    else if(state==='paused'&&waitBack)showOv('Blau ist weg','Das Spiel wartet, bis Blau die Seite wieder offen hat.',null);
  }
}
/* Gegner-Klecks: letzte gemeldete Position mit Geschwindigkeit fortschreiben, weich nachziehen */
function remoteBlobStep(b,g){
  g.x+=g.vx;g.vy=Math.min(g.vy+CFG.player.gravity,20);g.y=Math.min(G-R,g.y+g.vy);
  const lo=b.side?NX+NW+R:R,hi=b.side?W-R:NX-NW-R;g.x=Math.max(lo,Math.min(hi,g.x));
  if(Math.hypot(g.x-b.x,g.y-b.y)>160){b.x=g.x;b.y=g.y}else{b.x+=(g.x-b.x)*.5;b.y+=(g.y-b.y)*.5}
  b.onG=b.y>=G-R-.5;
}
function onlineStep(){
  t++;
  const live=state==='play'||state==='dead',ms=mySide();
  if(ms>=0){
    const me=ms?A:P;
    if(live){if(dashReq[0]){startDash(me,dashReq[0]);dashReq[0]=0}const i=input('all');moveBlob(me,i.l,i.r,i.j)}
    else dashReq[0]=0;
  }
  if(ms!==0)remoteBlobStep(P,tgt.P);
  if(ms!==1)remoteBlobStep(A,tgt.A);
  if(live){
    if(ms>=0&&ballOwner===ms){
      cool[ms]--;
      for(let s=0;s<2;s++){stepBall(.5);hitBlob(ms?A:P)}
      puCheck();
      const side=ball.x<NX?0:1;
      if(side!==ms&&!ball.held){ballOwner=side;ballK++;touches[ms]=0;lastSide=-1;sendNow=true}
    }else{stepBall(.5);stepBall(.5)}
    ball.rot+=ball.vx*.025;
  }
  if(role==='host')puMaster();
  else if(live){for(const q of pups)q.a++;for(const e of eff)for(let i=0;i<4;i++)if(e[i]>0)e[i]--}
  ballOff.x*=.8;ballOff.y*=.8;
  if(msg.t>0)msg.t--;
  fxStep();
  if(role==='host'&&state==='dead'&&--pauseT<=0)afterPoint();
}
