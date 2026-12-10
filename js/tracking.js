/* Klecksball – Allgemeines Spiel-Tracking über Cloud Firestore (alle Modi, ohne Bestenliste) */

const MATCHES_COLLECTION='matches';
const PLAYER_STATS_COLLECTION='player_stats';
const TRACK_DIFFS=['leicht','normal','profi'];
const TRACK_MODE_KEYS=['ki_leicht','ki_normal','ki_profi','local','online_1v1','online_2v2'];

let offlineMatchSeq=0;
let matchStartedAt=0;
const trackedMatchIds=new Set();

function markMatchStarted(){
  matchStartedAt=performance.now();
}

function sanitizeTrackMatchId(raw){
  const cleaned=String(raw||'').replace(/[^a-zA-Z0-9_-]/g,'').slice(0,64);
  if(cleaned)return cleaned;
  return`m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,6)}`;
}

function nextOfflineMatchId(prefix='ki'){
  const p=String(prefix||'ki').replace(/[^a-zA-Z0-9_-]/g,'').slice(0,16)||'ki';
  const rand=Math.random().toString(36).slice(2,6);
  return`${p}-${Date.now().toString(36)}-${++offlineMatchSeq}-${rand}`;
}

function emptyModeBucket(){
  return{matches:0,wins:0,totalPoints:0,avgPoints:0};
}

function normalizeModeBucket(b){
  const matches=Math.max(0,Math.round(Number(b&&b.matches)||0));
  const rawWins=Math.max(0,Math.round(Number(b&&b.wins)||0));
  const wins=Math.min(matches,rawWins);
  const rawPts=Math.max(0,Math.round(Number(b&&b.totalPoints)||0));
  const totalPoints=Math.min(matches*200,rawPts);
  const avgPoints=matches>0?Math.round((totalPoints/matches)*100)/100:0;
  return{matches,wins,totalPoints,avgPoints};
}

function clampMatchScores(scoreRed,scoreBlue,winnerSide){
  let r=Math.max(0,Math.min(200,Math.round(Number(scoreRed)||0)));
  let b=Math.max(0,Math.min(200,Math.round(Number(scoreBlue)||0)));
  const win=(winnerSide===0||winnerSide===1)?winnerSide:(r>=b?0:1);
  if(r===b){
    if(win===0){
      if(b>0)b--;
      else r=1;
    }else{
      if(r>0)r--;
      else b=1;
    }
  }
  return{scoreRed:r,scoreBlue:b};
}

function buildTrackedMatchPayload({
  modeType,
  difficulty,
  winnerSide,
  scoreRed,
  scoreBlue,
  matchId,
  side,
  slot,
  humanPlayers,
  durationSec,
  powerUpsEnabled,
  pointsToWin,
  name
}={}){
  const curMode=modeType||(typeof mode==='string'?(mode==='online'?(typeof is2v2==='function'&&is2v2()?'online_2v2':'online_1v1'):(mode==='local'?'local':'ki')):'ki');
  if(!['ki','local','online_1v1','online_2v2'].includes(curMode))return null;

  let cleanDiff='';
  if(curMode==='ki'){
    const rawDiff=difficulty!==undefined?difficulty:(typeof diff==='string'?diff:'normal');
    cleanDiff=TRACK_DIFFS.includes(rawDiff)?rawDiff:'normal';
  }
  const modeKey=curMode==='ki'?`ki_${cleanDiff}`:curMode;

  let cleanSlot='';
  let cleanSide='';
  let cleanHumans=1;

  if(curMode==='ki'){
    cleanSide='red';
    cleanSlot='r1';
    cleanHumans=1;
  }else if(curMode==='local'){
    cleanSide='local';
    cleanSlot='local';
    cleanHumans=2;
  }else{
    const rawSlot=slot!==undefined?slot:(typeof role==='string'?role:'');
    const derivedSide=side!==undefined?side:(rawSlot==='r1'||rawSlot==='r2'?'red':(rawSlot==='b1'||rawSlot==='b2'?'blue':''));
    if(derivedSide!=='red'&&derivedSide!=='blue')return null;
    cleanSide=derivedSide;
    if(curMode==='online_1v1'){
      cleanSlot=(rawSlot==='r1'||rawSlot==='b1')?rawSlot:(cleanSide==='red'?'r1':'b1');
      cleanHumans=2;
    }else{
      cleanSlot=['r1','r2','b1','b2'].includes(rawSlot)?rawSlot:(cleanSide==='red'?'r1':'b1');
      const hpRaw=humanPlayers!==undefined?humanPlayers:(typeof activePlayerCount==='function'?activePlayerCount():1);
      cleanHumans=Math.max(1,Math.min(4,Math.round(Number(hpRaw)||1)));
    }
  }

  const clamped=clampMatchScores(scoreRed,scoreBlue,winnerSide);
  const myGoals=cleanSide==='blue'?clamped.scoreBlue:clamped.scoreRed;
  const oppGoals=cleanSide==='blue'?clamped.scoreRed:clamped.scoreBlue;
  const won=myGoals>oppGoals;

  const fallbackName=curMode==='local'?'Spieler':(cleanSide==='blue'?'Blau':(cleanSide==='red'&&curMode!=='ki'?'Rot':'Spieler'));
  const rawName=name!==undefined?name:(typeof playerName==='string'?playerName:'');
  const cleanName=(typeof sanitizeRemoteName==='function'?sanitizeRemoteName(rawName):'')||fallbackName;

  const rawPu=powerUpsEnabled!==undefined?powerUpsEnabled:(typeof CFG!=='undefined'&&CFG&&CFG.powerUps?CFG.powerUps.enabled:true);
  const rawPtw=pointsToWin!==undefined?pointsToWin:(typeof CFG!=='undefined'&&CFG&&CFG.rules?CFG.rules.pointsToWin:15);
  const cleanPtw=Math.max(1,Math.min(99,Math.round(Number(rawPtw)||15)));

  const rawDur=durationSec!==undefined?Number(durationSec):(matchStartedAt>0?(performance.now()-matchStartedAt)/1000:0);
  const cleanDur=Number.isFinite(rawDur)?Math.max(0,Math.min(86400,Math.round(rawDur*10)/10)):0;

  return{
    name:cleanName,
    mode:curMode,
    difficulty:cleanDiff,
    modeKey,
    matchId:sanitizeTrackMatchId(matchId),
    side:cleanSide,
    slot:cleanSlot,
    won,
    scoreRed:clamped.scoreRed,
    scoreBlue:clamped.scoreBlue,
    myGoals,
    oppGoals,
    humanPlayers:cleanHumans,
    powerUpsEnabled:Boolean(rawPu),
    pointsToWin:cleanPtw,
    durationSec:cleanDur
  };
}

const GameTrackingStore={
  async recordMatch(payload){
    if(!payload)return null;
    const {db,uid}=await ensureFirebase();
    const matchDocId=`${uid}_${payload.matchId}`;
    const matchRef=db.collection(MATCHES_COLLECTION).doc(matchDocId);
    const statsRef=db.collection(PLAYER_STATS_COLLECTION).doc(uid);

    const matchDoc={
      uid,
      name:payload.name,
      mode:payload.mode,
      difficulty:payload.difficulty,
      modeKey:payload.modeKey,
      matchId:payload.matchId,
      side:payload.side,
      slot:payload.slot,
      won:payload.won,
      scoreRed:payload.scoreRed,
      scoreBlue:payload.scoreBlue,
      myGoals:payload.myGoals,
      oppGoals:payload.oppGoals,
      humanPlayers:payload.humanPlayers,
      powerUpsEnabled:payload.powerUpsEnabled,
      pointsToWin:payload.pointsToWin,
      durationSec:payload.durationSec,
      createdAt:firebase.firestore.FieldValue.serverTimestamp()
    };

    const statsTx=db.runTransaction(async tx=>{
      const snap=await tx.get(statsRef);
      const prev=snap.exists?snap.data():null;
      if(prev&&prev.lastMatchId===payload.matchId)return;

      const prevByMode=prev&&prev.byMode&&typeof prev.byMode==='object'?prev.byMode:{};
      const byMode={};
      for(const k of TRACK_MODE_KEYS)byMode[k]=normalizeModeBucket(prevByMode[k]);

      const cur=byMode[payload.modeKey];
      cur.matches+=1;
      cur.wins+=payload.won?1:0;
      cur.totalPoints+=payload.myGoals;
      cur.avgPoints=Math.round((cur.totalPoints/cur.matches)*100)/100;

      let totalMatches=0,totalWins=0,totalPoints=0;
      for(const k of TRACK_MODE_KEYS){
        totalMatches+=byMode[k].matches;
        totalWins+=byMode[k].wins;
        totalPoints+=byMode[k].totalPoints;
      }

      const entry={
        name:payload.name,
        totalMatches,
        totalWins,
        totalPoints,
        byMode,
        lastMatchId:payload.matchId,
        lastMode:payload.modeKey,
        updatedAt:firebase.firestore.FieldValue.serverTimestamp()
      };
      if(snap.exists)tx.update(statsRef,entry);
      else tx.set(statsRef,entry);
    });

    const [matchRes,statsRes]=await Promise.allSettled([matchRef.set(matchDoc),statsTx]);
    if(matchRes.status==='rejected'&&statsRes.status==='rejected'){
      throw statsRes.reason||matchRes.reason;
    }
    return uid;
  },

  async updateName({name}){
    if(typeof isFirebaseConfigured!=='function'||!isFirebaseConfigured())return;
    const cleanName=typeof sanitizeRemoteName==='function'?sanitizeRemoteName(name):'';
    if(!cleanName)return;
    const {db,uid}=await ensureFirestoreRead();
    if(!uid)return;
    const ref=db.collection(PLAYER_STATS_COLLECTION).doc(uid);
    const snap=await ref.get();
    if(!snap.exists)return;
    await ref.update({
      name:cleanName,
      updatedAt:firebase.firestore.FieldValue.serverTimestamp()
    });
  }
};

async function trackFinishedMatch(opts={}){
  if(typeof isFirebaseConfigured!=='function'||!isFirebaseConfigured())return null;
  const payload=buildTrackedMatchPayload(opts);
  if(!payload)return null;
  const dedupKey=`${payload.modeKey}:${payload.matchId}`;
  if(trackedMatchIds.has(dedupKey))return null;
  trackedMatchIds.add(dedupKey);
  try{
    return await GameTrackingStore.recordMatch(payload);
  }catch(err){
    trackedMatchIds.delete(dedupKey);
    if(typeof logLbWarn==='function')logLbWarn('Spiel-Tracking: Match konnte nicht gespeichert werden.',err);
    else if(err&&err.message!=='firebase-unconfigured')console.warn('Spiel-Tracking: Match konnte nicht gespeichert werden.',err);
    return null;
  }
}

function syncTrackedPlayerName(newName){
  if(!newName||typeof isFirebaseConfigured!=='function'||!isFirebaseConfigured())return;
  GameTrackingStore.updateName({name:newName}).catch(err=>{
    if(typeof logLbWarn==='function')logLbWarn('Spiel-Tracking: Spielername konnte nicht aktualisiert werden.',err);
  });
}
