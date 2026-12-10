/* Klecksball – Hintergrund-Telemetrie & Runden-Logdatei für den Online-Modus */

const NETLOG_KEY='klecks-netlog',NETLOG_MAX=10,NETLOG_MAX_EV=30;
let netLogCur=null,netLogLastSaved=null,netLogLastFastDc={opened:false,ordered:null,maxRetransmits:null},netLogBtnT=0;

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
function netLogHasAny(){
  return !!(netLogLastSaved||netLogLoadAll().length);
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
function netLogUpdateUI(){
  const b=typeof $==='function'?$('bLog'):null;
  if(!b)return;
  b.hidden=!(mode==='online'&&(!!netLogCur||netLogHasAny()));
}
function netLogStart(){
  if(mode!=='online')return;
  if(netLogCur)netLogFinish('restart',false);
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
  netLogUpdateUI();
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
function netLogFilename(entry){
  const d=new Date(),p2=n=>String(n).padStart(2,'0');
  const stamp=`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}_${p2(d.getHours())}-${p2(d.getMinutes())}-${p2(d.getSeconds())}`;
  return`klecksball-log-${entry.fmt||'online'}-${stamp}.json`;
}
function downloadNetLogEntry(entry){
  if(!entry)return false;
  try{
    const blob=new Blob([JSON.stringify(entry,null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');
    a.href=url;a.download=netLogFilename(entry);a.hidden=true;
    document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1500);
    return true;
  }catch(e){return false}
}
function netLogFinish(reason='over',autoDownload=false){
  if(!netLogCur){
    if(reason==='leave')netLogLastFastDc={opened:false,ordered:null,maxRetransmits:null};
    return null;
  }
  const src=netLogCur;
  netLogCur=null;
  if(reason==='leave')netLogLastFastDc={opened:false,ordered:null,maxRetransmits:null};
  if(reason!=='over'&&src.frames<60&&(typeof rally!=='number'||rally<=0)){
    netLogUpdateUI();
    return null;
  }
  const entry=netLogBuildSummary(src,reason);
  netLogSaveEntry(entry);
  netLogUpdateUI();
  if(autoDownload)downloadNetLogEntry(entry);
  return entry;
}
function downloadNetLog(){
  const entry=netLogCur?netLogBuildSummary(netLogCur,'snapshot'):(netLogLastSaved||netLogLoadAll().slice(-1)[0]||null);
  if(!entry)return false;
  const ok=downloadNetLogEntry(entry);
  const b=typeof $==='function'?$('bLog'):null;
  if(ok&&b){
    b.textContent='Gespeichert';
    clearTimeout(netLogBtnT);
    netLogBtnT=setTimeout(()=>{b.textContent='Log speichern'},1600);
  }
  return ok;
}
window.klecksNetLog={
  latest:()=>netLogLastSaved||netLogLoadAll().slice(-1)[0]||null,
  all:netLogLoadAll,
  download:downloadNetLog,
  clear:()=>{try{localStorage.removeItem(NETLOG_KEY)}catch(e){}netLogLastSaved=null;netLogUpdateUI()}
};
