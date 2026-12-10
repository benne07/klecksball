/* Klecksball – Hintergrund-Telemetrie (localStorage) & optionales Senden nach Firestore */

const NETLOG_KEY='klecks-netlog',NETLOG_MAX=10,NETLOG_MAX_EV=30,NETLOG_COLLECTION='net_logs',NETLOG_SEND_COOLDOWN_MS=15000;
let netLogCur=null,netLogLastSaved=null,netLogLastFastDc={opened:false,ordered:null,maxRetransmits:null},netLogSending=false,netLogLastSentAt=0;

function netLogLoadAll(){
  try{
    const raw=localStorage.getItem(NETLOG_KEY);
    if(!raw)return[];
    const arr=JSON.parse(raw);
    return Array.isArray(arr)?arr:[];
  }catch(e){return[]}
}
function netLogSaveEntry(entry){
  const list=netLogLoadAll();
  list.push(entry);
  while(list.length>NETLOG_MAX)list.shift();
  try{localStorage.setItem(NETLOG_KEY,JSON.stringify(list))}catch(e){}
  netLogLastSaved=entry;
}
function netLogCountPlayers(){
  if(typeof activePlayerCount==='function')return activePlayerCount();
  if(typeof is2v2==='function'&&is2v2())return Array.isArray(occ)?(occ[0]+occ[1]+occ[2]+occ[3]):1;
  return typeof guestSeen!=='undefined'&&guestSeen?2:1;
}
function netLogPushEv(ev){
  if(!netLogCur||netLogCur.events.length>=NETLOG_MAX_EV)return;
  ev.t=Math.round(performance.now()-netLogCur.startedPerf);
  netLogCur.events.push(ev);
}
function netLogStart(){
  if(mode!=='online')return;
  if(netLogCur)netLogFinish('restart');
  netLogCur={
    startedAt:Date.now(),
    startedPerf:performance.now(),
    fmt:typeof onlineFmt==='string'?onlineFmt:'1v1',
    role:typeof role==='string'&&role?role:'unknown',
    isHost:typeof isHost==='function'?isHost():role==='host',
    room:typeof code==='string'?code:'',
    playersMax:netLogCountPlayers(),
    frames:0,hitches50:0,hitches100:0,maxFrameMs:0,
    txFast:0,txRel:0,txDropBuf:0,rxFast:0,rxRel:0,rxOoo:0,maxBufBytes:0,
    fastDc:{opened:netLogLastFastDc.opened,ordered:netLogLastFastDc.ordered,maxRetransmits:netLogLastFastDc.maxRetransmits},
    rtt:{n:0,sum:0,min:99999,max:0,over100:0,over200:0},
    rttPeer:{},
    clockResets:0,
    ball:{adopts:0,by:{k:0,hit:0,held:0,pos:0,vel:0},softBlends:0,jumps30:0,jumps60:0,maxJumpPx:0,maxPosErrPx:0},
    hits2v2:{sent:0,accepted:0,rejected:{slot:0,state:0,cool:0,stale:0,bounds:0,dist:0},groundGrace:0,groundSaved:0,groundScored:0},
    events:[]
  };
  renderNetLogSettingsUI();
}
function netLogSyncPlayers(){
  if(!netLogCur)return;
  const cnt=netLogCountPlayers();
  if(cnt>netLogCur.playersMax)netLogCur.playersMax=cnt;
}
function netLogFastDc(fdc){
  if(!fdc)return;
  netLogLastFastDc={
    opened:true,
    ordered:typeof fdc.ordered==='boolean'?fdc.ordered:null,
    maxRetransmits:fdc.maxRetransmits!=null?fdc.maxRetransmits:null
  };
  if(netLogCur){
    netLogCur.fastDc={...netLogLastFastDc};
    netLogPushEv({k:'fastDc',ordered:netLogLastFastDc.ordered,maxRetransmits:netLogLastFastDc.maxRetransmits});
  }
}
function netLogFrame(rawDt){
  if(!netLogCur||!(rawDt>=0))return;
  netLogCur.frames++;
  if(rawDt>netLogCur.maxFrameMs)netLogCur.maxFrameMs=rawDt;
  if(rawDt>50)netLogCur.hitches50++;
  if(rawDt>100){
    netLogCur.hitches100++;
    netLogPushEv({k:'hitch',ms:Math.round(rawDt)});
  }
}
function netLogTx(isFast,bufBytes,dropped){
  if(!netLogCur)return;
  if(bufBytes>netLogCur.maxBufBytes)netLogCur.maxBufBytes=bufBytes;
  if(dropped){netLogCur.txDropBuf++;return}
  if(isFast)netLogCur.txFast++;else netLogCur.txRel++;
}
function netLogRx(isFast){
  if(!netLogCur)return;
  if(isFast)netLogCur.rxFast++;else netLogCur.rxRel++;
}
function netLogOoo(){
  if(netLogCur)netLogCur.rxOoo++;
}
function netLogRtt(who,rawMs){
  if(!netLogCur||!(rawMs>=0&&rawMs<2000))return;
  const r=netLogCur.rtt;
  r.n++;r.sum+=rawMs;
  if(rawMs<r.min)r.min=rawMs;
  if(rawMs>r.max)r.max=rawMs;
  if(rawMs>100)r.over100++;
  if(rawMs>200)r.over200++;
  if(who){
    let p=netLogCur.rttPeer[who];
    if(!p)p=netLogCur.rttPeer[who]={n:0,sum:0,min:99999,max:0};
    p.n++;p.sum+=rawMs;
    if(rawMs<p.min)p.min=rawMs;
    if(rawMs>p.max)p.max=rawMs;
  }
}
function netLogClockReset(deltaMs){
  if(!netLogCur)return;
  netLogCur.clockResets++;
  netLogPushEv({k:'clockReset',deltaMs:Math.round(deltaMs)});
}
function netLogAdopt(reason,jumpPx,posErr,velErr){
  if(!netLogCur)return;
  const b=netLogCur.ball;
  b.adopts++;
  if(reason&&b.by[reason]!==undefined)b.by[reason]++;
  if(jumpPx>b.maxJumpPx)b.maxJumpPx=jumpPx;
  if(posErr>b.maxPosErrPx)b.maxPosErrPx=posErr;
  if(jumpPx>=30)b.jumps30++;
  if(jumpPx>=60)b.jumps60++;
  if(jumpPx>=35){
    netLogPushEv({
      k:'adopt',
      why:reason||'?',
      jumpPx:Math.round(jumpPx),
      posErr:Math.round(posErr||0),
      velErr:Math.round((velErr||0)*10)/10
    });
  }
}
function netLogSoftBlend(posErr){
  if(!netLogCur)return;
  netLogCur.ball.softBlends++;
  if(posErr>netLogCur.ball.maxPosErrPx)netLogCur.ball.maxPosErrPx=posErr;
}
function netLogHitClient(){
  if(netLogCur)netLogCur.hits2v2.sent++;
}
function netLogHitHost(accepted,reason,who,dist){
  if(!netLogCur)return;
  const h=netLogCur.hits2v2;
  if(accepted){h.accepted++;return}
  if(reason&&h.rejected[reason]!==undefined)h.rejected[reason]++;
  netLogPushEv({k:'hitReject',who:who||'?',why:reason||'?',dist:Math.round(dist||0)});
}
function netLogGroundGrace(kind){
  if(!netLogCur)return;
  const h=netLogCur.hits2v2;
  if(kind==='triggered')h.groundGrace++;
  else if(kind==='saved')h.groundSaved++;
  else if(kind==='scored')h.groundScored++;
}
function netLogBuildSummary(src,reason){
  const durMs=Math.max(0,performance.now()-src.startedPerf);
  const byPeer={};
  for(const k in src.rttPeer){
    const p=src.rttPeer[k];
    byPeer[k]={
      n:p.n,
      avg:p.n>0?Math.round((p.sum/p.n)*10)/10:0,
      min:p.n>0?Math.round(p.min*10)/10:0,
      max:Math.round(p.max*10)/10
    };
  }
  return{
    version:1,
    startedAt:new Date(src.startedAt).toISOString(),
    endedAt:new Date().toISOString(),
    durationSec:Math.round(durMs/100)/10,
    reason:reason||'over',
    fmt:src.fmt,
    role:src.role,
    isHost:!!src.isHost,
    room:src.room,
    playersMax:src.playersMax,
    score:[Array.isArray(score)?score[0]|0:0,Array.isArray(score)?score[1]|0:0],
    rallies:typeof rally==='number'?rally:0,
    viewport:`${window.innerWidth}x${window.innerHeight}`,
    ua:navigator.userAgent,
    perf:{
      frames:src.frames,
      avgFps:durMs>0?Math.round((src.frames/(durMs/1000))*10)/10:0,
      hitches50:src.hitches50,
      hitches100:src.hitches100,
      maxFrameMs:Math.round(src.maxFrameMs*10)/10
    },
    net:{
      fastDc:{...src.fastDc},
      txFast:src.txFast,
      txRel:src.txRel,
      txDropBuf:src.txDropBuf,
      rxFast:src.rxFast,
      rxRel:src.rxRel,
      rxOoo:src.rxOoo,
      maxBufBytes:src.maxBufBytes
    },
    rtt:{
      n:src.rtt.n,
      avg:src.rtt.n>0?Math.round((src.rtt.sum/src.rtt.n)*10)/10:0,
      min:src.rtt.n>0?Math.round(src.rtt.min*10)/10:0,
      max:Math.round(src.rtt.max*10)/10,
      over100:src.rtt.over100,
      over200:src.rtt.over200,
      byPeer
    },
    clockResets:src.clockResets,
    ball:{
      adopts:src.ball.adopts,
      by:{...src.ball.by},
      softBlends:src.ball.softBlends,
      jumps30:src.ball.jumps30,
      jumps60:src.ball.jumps60,
      maxJumpPx:Math.round(src.ball.maxJumpPx*10)/10,
      maxPosErrPx:Math.round(src.ball.maxPosErrPx*10)/10
    },
    hits2v2:{
      sent:src.hits2v2.sent,
      accepted:src.hits2v2.accepted,
      rejected:{...src.hits2v2.rejected},
      groundGrace:src.hits2v2.groundGrace,
      groundSaved:src.hits2v2.groundSaved,
      groundScored:src.hits2v2.groundScored
    },
    events:src.events.slice()
  };
}
function netLogFinish(reason='over'){
  if(!netLogCur){
    if(reason==='leave')netLogLastFastDc={opened:false,ordered:null,maxRetransmits:null};
    return null;
  }
  const src=netLogCur;
  netLogCur=null;
  if(reason==='leave')netLogLastFastDc={opened:false,ordered:null,maxRetransmits:null};
  if(reason!=='over'&&src.frames<60&&(typeof rally!=='number'||rally<=0)){
    renderNetLogSettingsUI();
    return null;
  }
  const entry=netLogBuildSummary(src,reason);
  netLogSaveEntry(entry);
  renderNetLogSettingsUI();
  return entry;
}
function netLogCurrentOrLatest(){
  if(netLogCur&&(netLogCur.frames>0||netLogCur.txFast+netLogCur.txRel+netLogCur.rxFast+netLogCur.rxRel>0)){
    return netLogBuildSummary(netLogCur,'live');
  }
  return netLogLastSaved||netLogLoadAll().slice(-1)[0]||null;
}
function netLogCompactJson(entry){
  let s=JSON.stringify(entry);
  if(s.length<=15500)return s;
  const copy={...entry,events:Array.isArray(entry.events)?entry.events.slice():[]};
  while(copy.events.length>0){
    copy.events.pop();
    s=JSON.stringify(copy);
    if(s.length<=15500)return s;
  }
  delete copy.ua;
  s=JSON.stringify(copy);
  return s.length<=15500?s:s.slice(0,15500);
}
function renderNetLogSettingsUI(){
  const hint=typeof $==='function'?$('netLogHint'):null;
  const btn=typeof $==='function'?$('bSendNetLog'):null;
  const saved=netLogLoadAll();
  const cur=netLogCurrentOrLatest();
  if(hint){
    if(netLogCur){
      hint.textContent=saved.length?`Aktive ${netLogCur.fmt}-Runde · ${saved.length} gespeichert`:`Aktive ${netLogCur.fmt}-Runde`;
    }else if(saved.length){
      const last=saved[saved.length-1];
      const sc=Array.isArray(last.score)?`${last.score[0]}:${last.score[1]}`:'0:0';
      hint.textContent=`${saved.length} ${saved.length===1?'Runde':'Runden'} gespeichert · Letzte: ${last.fmt||'online'} (${sc})`;
    }else{
      hint.textContent='Noch keine Online-Runde aufgezeichnet';
    }
  }
  if(btn){
    btn.disabled=netLogSending||!cur;
    btn.textContent=netLogSending?'Sende …':'Log senden';
  }
}
const netLogUpdateUI=renderNetLogSettingsUI;
async function sendNetLogToFirestore(rawNote=''){
  if(netLogSending)return{ok:false,message:'Wird bereits gesendet …'};
  const waitSec=Math.ceil((NETLOG_SEND_COOLDOWN_MS-(Date.now()-netLogLastSentAt))/1000);
  if(netLogLastSentAt&&waitSec>0){
    return{ok:false,message:`Bitte warte noch ${waitSec} s, bevor du das nächste Log sendest.`};
  }
  const entry=netLogCurrentOrLatest();
  if(!entry)return{ok:false,message:'Noch keine Online-Runde zum Senden vorhanden.'};
  if(typeof isFirebaseConfigured!=='function'||!isFirebaseConfigured()||typeof ensureFirebase!=='function'){
    return{ok:false,message:'Firebase ist aktuell nicht konfiguriert.'};
  }
  netLogSending=true;
  renderNetLogSettingsUI();
  try{
    const {db,uid}=await ensureFirebase();
    if(!uid)return{ok:false,message:'Anmeldung bei Firebase fehlgeschlagen.'};
    const validRoles=['r1','r2','b1','b2','watch','host','guest','unknown'];
    const doc={
      uid,
      fmt:entry.fmt==='1v1'||entry.fmt==='2v2'?entry.fmt:'2v2',
      role:validRoles.includes(entry.role)?entry.role:'unknown',
      isHost:Boolean(entry.isHost),
      playersMax:Math.max(0,Math.min(10,Math.round(Number(entry.playersMax)||0))),
      durationSec:Math.max(0,Math.min(86400,Number(entry.durationSec)||0)),
      avgFps:Math.max(0,Math.min(300,Number(entry.perf&&entry.perf.avgFps)||0)),
      rttAvg:Math.max(0,Math.min(5000,Number(entry.rtt&&entry.rtt.avg)||0)),
      rttMax:Math.max(0,Math.min(5000,Number(entry.rtt&&entry.rtt.max)||0)),
      adopts:Math.max(0,Math.min(1000000,Math.round(Number(entry.ball&&entry.ball.adopts)||0))),
      maxJumpPx:Math.max(0,Math.min(5000,Number(entry.ball&&entry.ball.maxJumpPx)||0)),
      fastDcOpen:Boolean(entry.net&&entry.net.fastDc&&entry.net.fastDc.opened),
      note:String(rawNote||'').trim().slice(0,200),
      logJson:netLogCompactJson(entry),
      createdAt:firebase.firestore.FieldValue.serverTimestamp()
    };
    await db.collection(NETLOG_COLLECTION).add(doc);
    netLogLastSentAt=Date.now();
    const noteEl=typeof $==='function'?$('netLogNote'):null;
    if(noteEl)noteEl.value='';
    return{ok:true,message:'Netzwerk-Log wurde gesendet. Danke!'};
  }catch(err){
    const code=err&&err.code?String(err.code):'';
    if(code==='permission-denied'){
      return{ok:false,message:'Senden abgelehnt – Firestore-Regeln für net_logs sind noch nicht aktiv.'};
    }
    return{ok:false,message:'Netzwerk-Log konnte nicht gesendet werden. Prüf bitte deine Internetverbindung.'};
  }finally{
    netLogSending=false;
    renderNetLogSettingsUI();
  }
}
window.klecksNetLog={
  latest:netLogCurrentOrLatest,
  all:netLogLoadAll,
  send:sendNetLogToFirestore,
  clear:()=>{try{localStorage.removeItem(NETLOG_KEY)}catch(e){}netLogLastSaved=null;renderNetLogSettingsUI()}
};
