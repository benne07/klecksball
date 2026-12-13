/* Klecksball – Online-1v1-Bestenliste über Cloud Firestore (Standard Edition) */

const FIREBASE_VER='10.14.1';
const LB_REFRESH_COOLDOWN_MS=20000;
const FIREBASE_SCRIPTS=[
  `https://www.gstatic.com/firebasejs/${FIREBASE_VER}/firebase-app-compat.js`,
  `https://www.gstatic.com/firebasejs/${FIREBASE_VER}/firebase-auth-compat.js`,
  `https://www.gstatic.com/firebasejs/${FIREBASE_VER}/firebase-firestore-compat.js`
];

let firebaseSdkPromise=null,firebaseAppReady=false,firebaseAuthPromise=null,firebaseAuthHydrated=false;
let lbUid='',lbIndexWarned=false,lbLastFetchAt=0,lbCooldownTimer=null;
const recordedMatchIds=new Set();
const lbCache={rows:[],selfRow:null,status:'',hasLoaded:false,overVisible:false};

function lbCollectionName(){
  return(CFG&&CFG.firebase&&CFG.firebase.collection)||'leaderboard_1v1';
}

function isFirebaseConfigured(){
  const f=CFG&&CFG.firebase;
  return Boolean(f&&f.apiKey&&f.projectId&&f.appId);
}

function loadScriptSequential(url){
  return new Promise((resolve,reject)=>{
    const s=document.createElement('script');
    s.src=url;
    s.async=true;
    s.onload=()=>resolve();
    s.onerror=()=>reject(new Error(`Skript konnte nicht geladen werden: ${url}`));
    document.head.appendChild(s);
  });
}

function loadFirebaseSDK(){
  if(typeof firebase!=='undefined'&&firebase.apps&&typeof firebase.firestore==='function'&&typeof firebase.auth==='function'){
    return Promise.resolve();
  }
  if(firebaseSdkPromise)return firebaseSdkPromise;
  firebaseSdkPromise=(async()=>{
    await loadScriptSequential(FIREBASE_SCRIPTS[0]);
    await Promise.all([
      loadScriptSequential(FIREBASE_SCRIPTS[1]),
      loadScriptSequential(FIREBASE_SCRIPTS[2])
    ]);
    if(typeof firebase==='undefined'||typeof firebase.firestore!=='function'||typeof firebase.auth!=='function'){
      throw new Error('Firebase SDK unvollständig geladen.');
    }
  })().catch(err=>{
    firebaseSdkPromise=null;
    throw err;
  });
  return firebaseSdkPromise;
}

function getFirebaseOptions(){
  const f=CFG.firebase;
  const opt={apiKey:f.apiKey,projectId:f.projectId,appId:f.appId};
  if(f.authDomain)opt.authDomain=f.authDomain;
  if(f.storageBucket)opt.storageBucket=f.storageBucket;
  if(f.messagingSenderId)opt.messagingSenderId=f.messagingSenderId;
  return opt;
}

async function ensureAppAndDb(){
  if(!isFirebaseConfigured())throw new Error('firebase-unconfigured');
  await loadFirebaseSDK();
  if(!firebaseAppReady){
    if(!firebase.apps.length)firebase.initializeApp(getFirebaseOptions());
    firebaseAppReady=true;
  }
  const auth=firebase.auth();
  if(typeof bindAccountAuthListener==='function')bindAccountAuthListener(auth);
  if(auth.currentUser)lbUid=auth.currentUser.uid;
  return{db:firebase.firestore(),auth,uid:lbUid};
}

async function waitForAuthHydration(auth){
  if(auth.currentUser){
    firebaseAuthHydrated=true;
    lbUid=auth.currentUser.uid;
    return auth.currentUser;
  }
  if(firebaseAuthHydrated)return null;
  return new Promise(resolve=>{
    let done=false;
    let unsub=()=>{};
    const finish=user=>{
      if(done)return;
      done=true;
      firebaseAuthHydrated=true;
      if(user)lbUid=user.uid;
      try{unsub()}catch(e){}
      resolve(user||null);
    };
    unsub=auth.onAuthStateChanged(finish,()=>finish(null));
  });
}

async function ensureFirestoreRead(){
  const res=await ensureAppAndDb();
  await waitForAuthHydration(res.auth);
  return{db:res.db,auth:res.auth,uid:lbUid};
}

async function ensureFirebase(){
  const res=await ensureAppAndDb();
  if(res.auth.currentUser){
    lbUid=res.auth.currentUser.uid;
    return{db:res.db,auth:res.auth,uid:lbUid};
  }
  const hydrated=await waitForAuthHydration(res.auth);
  const activeUser=res.auth.currentUser||hydrated;
  if(activeUser){
    lbUid=activeUser.uid;
    return{db:res.db,auth:res.auth,uid:lbUid};
  }
  if(!firebaseAuthPromise){
    firebaseAuthPromise=res.auth.signInAnonymously().then(cred=>{
      lbUid=cred&&cred.user?cred.user.uid:'';
      return lbUid;
    }).finally(()=>{
      firebaseAuthPromise=null;
    });
  }
  const uid=await firebaseAuthPromise;
  if(!uid)throw new Error('Anonyme Anmeldung fehlgeschlagen.');
  lbUid=uid;
  return{db:res.db,auth:res.auth,uid};
}

function normalizeLeaderboardDoc(id,d){
  const matches=Math.max(0,Number(d&&d.matches)||0);
  const wins=Math.max(0,Number(d&&d.wins)||0);
  const totalPoints=Math.max(0,Number(d&&d.totalPoints)||0);
  const rawAvg=Number(d&&d.avgPoints);
  const avgPoints=Number.isFinite(rawAvg)?rawAvg:(matches>0?totalPoints/matches:0);
  const cleanName=sanitizeRemoteName(d&&d.name)||'Spieler';
  return{id:String(id||''),name:cleanName,wins,matches,totalPoints,avgPoints};
}

/* Sortierung: Meiste Siege zuerst, bei Gleichstand höhere Durchschnittspunkte, danach Gesamtpunkte */
function sortLeaderboardRows(rows){
  return rows.slice().sort((a,b)=>{
    if(b.wins!==a.wins)return b.wins-a.wins;
    if(b.avgPoints!==a.avgPoints)return b.avgPoints-a.avgPoints;
    if(b.totalPoints!==a.totalPoints)return b.totalPoints-a.totalPoints;
    return a.name.localeCompare(b.name,'de');
  });
}

/* Austauschbare Datenschicht: kann später direkt auf ein eigenes Backend umgestellt werden */
const LeaderboardStore={
  async fetchTop(limitCount=50){
    const {db}=await ensureFirestoreRead();
    const col=db.collection(lbCollectionName());
    const lim=Math.max(1,Math.min(100,Math.round(limitCount)));
    let snap;
    try{
      snap=await col.orderBy('wins','desc').orderBy('avgPoints','desc').limit(lim).get();
    }catch(err){
      if(err&&err.code==='failed-precondition'){
        if(!lbIndexWarned){
          lbIndexWarned=true;
          console.info('Bestenliste: Zusammengesetzter Firestore-Index fehlt noch, sortiere vorübergehend lokal nach.');
        }
        snap=await col.orderBy('wins','desc').limit(lim).get();
      }else throw err;
    }
    const rows=[];
    snap.forEach(doc=>rows.push(normalizeLeaderboardDoc(doc.id,doc.data())));
    return sortLeaderboardRows(rows);
  },

  async fetchSelf(uid){
    if(!uid)return null;
    const {db}=await ensureFirestoreRead();
    const doc=await db.collection(lbCollectionName()).doc(uid).get();
    if(!doc.exists)return null;
    return normalizeLeaderboardDoc(doc.id,doc.data());
  },

  async recordMatch({name,won,goals,matchId}){
    const {db,uid}=await ensureFirebase();
    const cleanName=sanitizeRemoteName(name)||'Spieler';
    const cleanGoals=Math.max(0,Math.min(200,Math.round(Number(goals)||0)));
    const cleanMatchId=String(matchId||'').slice(0,64)||`m-${Date.now()}`;
    const ref=db.collection(lbCollectionName()).doc(uid);

    await db.runTransaction(async tx=>{
      const snap=await tx.get(ref);
      const prev=snap.exists?snap.data():null;
      if(prev&&prev.lastMatchId===cleanMatchId)return;
      const matches=(prev?Number(prev.matches)||0:0)+1;
      const wins=(prev?Number(prev.wins)||0:0)+(won?1:0);
      const totalPoints=(prev?Number(prev.totalPoints)||0:0)+cleanGoals;
      const avgPoints=Math.round((totalPoints/matches)*100)/100;
      const entry={
        name:cleanName,
        wins,
        matches,
        totalPoints,
        avgPoints,
        lastMatchId:cleanMatchId,
        updatedAt:firebase.firestore.FieldValue.serverTimestamp()
      };
      if(snap.exists)tx.update(ref,entry);
      else tx.set(ref,entry);
    });
    return uid;
  },

  async updateName({name}){
    if(!isFirebaseConfigured())return;
    const cleanName=sanitizeRemoteName(name);
    if(!cleanName)return;
    const {db,uid}=await ensureFirebase();
    const ref=db.collection(lbCollectionName()).doc(uid);
    const snap=await ref.get();
    if(!snap.exists)return;
    await ref.update({
      name:cleanName,
      updatedAt:firebase.firestore.FieldValue.serverTimestamp()
    });
  }
};

function formatAvg(v){
  const n=Number(v);
  return(Number.isFinite(n)?n:0).toFixed(1).replace('.',',');
}

function getActiveLbUid(){
  if(lbUid)return lbUid;
  try{
    if(typeof firebase!=='undefined'&&firebase.apps&&firebase.apps.length&&typeof firebase.auth==='function'&&firebase.auth().currentUser){
      lbUid=firebase.auth().currentUser.uid;
    }
  }catch(e){}
  return lbUid;
}

function syncLeaderboardAuthState(newUid){
  lbUid=newUid||'';
  firebaseAuthPromise=null;
  lbCache.selfRow=null;
  if(lbCache.overVisible)renderOverlayLeaderboard();
  if(isBoardModalOpen()&&lbCache.hasLoaded)renderBoardModalFromCache();
}

function createLbCell(tag,cls,text){
  const el=document.createElement(tag);
  if(cls)el.className=cls;
  if(text!==undefined)el.textContent=String(text);
  return el;
}

function renderLbRows(tbody,rows,highlightUid,{limitRows=0,extraSelf=null}={}){
  if(!tbody)return;
  tbody.textContent='';
  const shown=limitRows>0?rows.slice(0,limitRows):rows;
  let selfInShown=false;

  const appendEntry=(entry,rankText,rankClass,isSeparator=false)=>{
    const isMe=Boolean(highlightUid&&entry.id&&entry.id===highlightUid);
    if(isMe)selfInShown=true;
    const tr=document.createElement('tr');
    if(isMe)tr.classList.add('is-me');
    if(isSeparator)tr.classList.add('lb-sep');

    const tdRank=createLbCell('td','col-rank'+(rankClass?' '+rankClass:''),rankText);
    const tdName=createLbCell('td','col-name');
    const nameSpan=createLbCell('span','lb-pname',entry.name);
    tdName.appendChild(nameSpan);
    if(isMe)tdName.appendChild(createLbCell('span','lb-badge','du'));

    const tdWins=createLbCell('td','col-num',entry.wins);
    const tdAvg=createLbCell('td','col-num',formatAvg(entry.avgPoints));
    tr.append(tdRank,tdName,tdWins,tdAvg);
    tbody.appendChild(tr);
  };

  shown.forEach((entry,i)=>{
    const rank=i+1;
    const rc=rank<=3?`rk-${rank}`:'';
    appendEntry(entry,rank,rc,false);
  });

  if(extraSelf&&!selfInShown){
    const fullIdx=rows.findIndex(r=>r.id===extraSelf.id);
    const rankText=fullIdx>=0?String(fullIdx+1):'–';
    appendEntry(extraSelf,rankText,'',true);
  }
}

function describeLbError(err,action='load'){
  const code=err&&err.code?String(err.code):'';
  const msg=err&&err.message?String(err.message):'';
  if(msg==='firebase-unconfigured')return'Firebase ist in config.json noch nicht eingerichtet (siehe README).';
  if(code==='auth/admin-restricted-operation'||code==='auth/operation-not-allowed'||code==='auth/configuration-not-found'){
    return'Anonyme Anmeldung ist in Firebase Authentication noch nicht aktiviert.';
  }
  if(code==='auth/unauthorized-domain')return'Diese Domain ist in Firebase Authentication nicht freigegeben.';
  if(code==='auth/operation-not-supported-in-this-environment'){
    return'Anmeldung in dieser Umgebung nicht unterstützt (bitte über Webserver/HTTPS öffnen).';
  }
  if(code==='auth/network-request-failed'||code==='unavailable'||msg.includes('Skript konnte nicht geladen werden')){
    return'Bestenliste gerade nicht erreichbar (offline?).';
  }
  if(code==='permission-denied')return'Zugriff von Firestore-Regeln abgelehnt.';
  if(code==='failed-precondition')return'Firestore-Index wird noch aufgebaut – bitte kurz warten.';
  if(code==='resource-exhausted')return'Tageslimit der Bestenliste erreicht – bitte später erneut versuchen.';
  const base=action==='save'?'Ergebnis konnte nicht gespeichert werden':'Bestenliste konnte nicht geladen werden';
  return code?`${base} (${code}).`:`${base}.`;
}

function logLbWarn(prefix,err){
  if(err&&err.message==='firebase-unconfigured')return;
  const code=err&&err.code?`[${err.code}] `:'';
  const msg=err&&err.message?err.message:String(err||'');
  console.warn(`${prefix} ${code}${msg}`.trim());
}

function renderOverlayLeaderboard(){
  const box=$('ovLb'),card=$('ovCard'),msgEl=$('ovLbMsg'),wrap=$('ovLbWrap'),tbody=$('ovLbBody');
  if(!box||!card)return;
  if(!lbCache.overVisible){
    box.hidden=true;
    card.classList.remove('card-lb');
    return;
  }
  box.hidden=false;
  card.classList.add('card-lb');

  if(lbCache.status){
    msgEl.textContent=lbCache.status;
    msgEl.hidden=false;
  }else{
    msgEl.textContent='';
    msgEl.hidden=true;
  }

  if(!lbCache.hasLoaded||!lbCache.rows.length){
    wrap.hidden=true;
    if(tbody)tbody.textContent='';
    return;
  }

  const uid=getActiveLbUid();
  let extraSelf=lbCache.selfRow;
  if(!extraSelf&&uid)extraSelf=lbCache.rows.find(r=>r.id===uid)||null;
  renderLbRows(tbody,lbCache.rows,uid,{limitRows:5,extraSelf});
  wrap.hidden=false;
}

function showMatchLeaderboardInOverlay(){
  lbCache.overVisible=true;
  renderOverlayLeaderboard();
}

function hideMatchLeaderboardInOverlay(){
  lbCache.overVisible=false;
  const box=$('ovLb'),card=$('ovCard');
  if(box)box.hidden=true;
  if(card)card.classList.remove('card-lb');
}

async function fetchLeaderboardSnapshot(){
  const rows=sortLeaderboardRows(await LeaderboardStore.fetchTop(50));
  const uid=getActiveLbUid();
  let selfRow=uid?rows.find(r=>r.id===uid)||null:null;
  if(!selfRow&&uid&&typeof LeaderboardStore.fetchSelf==='function'){
    try{selfRow=await LeaderboardStore.fetchSelf(uid)}catch(e){}
  }
  lbCache.rows=rows;
  lbCache.selfRow=selfRow;
  lbCache.hasLoaded=true;
  lbLastFetchAt=Date.now();
  return{rows,selfRow,uid};
}

function lbCooldownRemaining(){
  if(!lbCache.hasLoaded||!lbLastFetchAt)return 0;
  return Math.max(0,LB_REFRESH_COOLDOWN_MS-(Date.now()-lbLastFetchAt));
}

function syncRefreshButtonCooldown(){
  const refreshBtn=$('lbRefresh');
  if(!refreshBtn)return;
  if(lbCooldownTimer){clearTimeout(lbCooldownTimer);lbCooldownTimer=null}
  const rem=lbCooldownRemaining();
  if(rem>0){
    const secs=Math.ceil(rem/1000);
    refreshBtn.disabled=true;
    refreshBtn.textContent=`Aktualisieren (${secs} s)`;
    lbCooldownTimer=setTimeout(syncRefreshButtonCooldown,250);
  }else{
    refreshBtn.disabled=false;
    refreshBtn.textContent='Aktualisieren';
  }
}

async function onOnline1v1MatchOver(winnerSide,scoreRed,scoreBlue,mid){
  if(mode!=='online'||is2v2())return;
  lbCache.overVisible=true;
  lbCache.status='Lade Bestenliste …';
  renderOverlayLeaderboard();

  const ms=mySide();
  const effMid=mid||`m-${code||'lokal'}-${scoreRed}-${scoreBlue}-${rally||0}`;
  let saveError='';

  if((ms===0||ms===1)&&!recordedMatchIds.has(effMid)){
    recordedMatchIds.add(effMid);
    const goals=ms===0?scoreRed:scoreBlue;
    const won=winnerSide===ms;
    const nm=playerName||(ms===0?'Rot':'Blau');
    try{
      const savedUid=await LeaderboardStore.recordMatch({name:nm,won,goals,matchId:effMid});
      if(savedUid)lbUid=savedUid;
    }catch(err){
      recordedMatchIds.delete(effMid);
      logLbWarn('Bestenliste: Ergebnis konnte nicht gespeichert werden.',err);
      saveError=describeLbError(err,'save');
    }
  }

  if((ms===0||ms===1)&&typeof trackFinishedMatch==='function'){
    trackFinishedMatch({modeType:'online_1v1',winnerSide,scoreRed,scoreBlue,matchId:effMid});
  }
  if((ms===0||ms===1)&&typeof awardMatchXp==='function'){
    awardMatchXp({modeType:'online_1v1',winnerSide,matchId:effMid});
  }

  try{
    const {rows,selfRow,uid}=await fetchLeaderboardSnapshot();
    if(saveError)lbCache.status=saveError;
    else if(!rows.length)lbCache.status='Noch keine Online-1v1-Einträge vorhanden.';
    else if(uid&&selfRow){
      const pos=rows.findIndex(r=>r.id===uid);
      lbCache.status=pos>=0?`Dein Rang: #${pos+1} · ${selfRow.wins} ${selfRow.wins===1?'Sieg':'Siege'} · Ø ${formatAvg(selfRow.avgPoints)} Tore`:'';
    }else lbCache.status='';
  }catch(err){
    logLbWarn('Bestenliste: Laden fehlgeschlagen.',err);
    lbCache.hasLoaded=false;
    lbCache.status=saveError||describeLbError(err,'load');
  }
  renderOverlayLeaderboard();
  syncRefreshButtonCooldown();
}

function isBoardModalOpen(){
  const m=$('boardModal');
  return Boolean(m&&!m.hidden);
}

function renderBoardModalFromCache(){
  const statusEl=$('lbStatus'),tbody=$('lbBody'),meEl=$('lbMe');
  if(!statusEl||!tbody)return;
  const rows=lbCache.rows,selfRow=lbCache.selfRow,uid=getActiveLbUid();
  meEl.hidden=true;
  if(!rows.length){
    tbody.textContent='';
    statusEl.textContent='Noch keine Online-1v1-Matches gespielt.';
    return;
  }
  renderLbRows(tbody,rows,uid);
  statusEl.textContent=`Top ${rows.length} im Online-1v1`;
  if(selfRow){
    const pos=rows.findIndex(r=>r.id===uid);
    const rankStr=pos>=0?`Platz #${pos+1}`:'außerhalb der Top 50';
    meEl.textContent=`Deine Statistik: ${rankStr} · ${selfRow.wins} ${selfRow.wins===1?'Sieg':'Siege'} · Ø ${formatAvg(selfRow.avgPoints)} Tore`;
    meEl.hidden=false;
  }
}

async function loadBoardModal(force=false){
  const statusEl=$('lbStatus'),tbody=$('lbBody'),meEl=$('lbMe'),refreshBtn=$('lbRefresh');
  if(!statusEl||!tbody)return;
  if(!force&&lbCooldownRemaining()>0){
    renderBoardModalFromCache();
    syncRefreshButtonCooldown();
    return;
  }
  if(lbCooldownTimer){clearTimeout(lbCooldownTimer);lbCooldownTimer=null}
  statusEl.textContent='Lade Bestenliste …';
  meEl.hidden=true;
  if(refreshBtn){refreshBtn.disabled=true;refreshBtn.textContent='Aktualisieren'}

  try{
    await fetchLeaderboardSnapshot();
    renderBoardModalFromCache();
  }catch(err){
    logLbWarn('Bestenliste: Laden im Popup fehlgeschlagen.',err);
    tbody.textContent='';
    statusEl.textContent=describeLbError(err,'load');
  }finally{
    syncRefreshButtonCooldown();
  }
}

function openBoardModal(){
  const m=$('boardModal');
  if(!m)return;
  if(typeof closeAvatarMenu==='function')closeAvatarMenu();
  if(typeof clearHeld==='function')clearHeld();
  if(typeof isSim==='function'&&isSim()&&(state==='play'||state==='dead')&&typeof togglePause==='function')togglePause();
  m.hidden=false;
  const closeBtn=$('lbClose');
  if(closeBtn)closeBtn.focus();
  loadBoardModal();
}

function closeBoardModal(){
  const m=$('boardModal');
  if(!m)return;
  m.hidden=true;
  if(lbCooldownTimer){clearTimeout(lbCooldownTimer);lbCooldownTimer=null}
  const b=$('bBoard');
  if(b)b.focus();
}

function syncLeaderboardPlayerName(newName){
  if(!newName||!isFirebaseConfigured())return;
  LeaderboardStore.updateName({name:newName}).catch(err=>{
    logLbWarn('Bestenliste: Spielername konnte nicht aktualisiert werden.',err);
  });
}

function initLeaderboardUI(){
  const bBoard=$('bBoard'),ovMore=$('ovLbMore'),modal=$('boardModal');
  const closeBtn=$('lbClose'),doneBtn=$('lbDone'),refreshBtn=$('lbRefresh');
  if(bBoard)bBoard.addEventListener('click',e=>{e.currentTarget.blur();if(typeof initAudio==='function')initAudio();openBoardModal()});
  if(ovMore)ovMore.addEventListener('click',e=>{e.currentTarget.blur();if(typeof initAudio==='function')initAudio();openBoardModal()});
  if(closeBtn)closeBtn.addEventListener('click',closeBoardModal);
  if(doneBtn)doneBtn.addEventListener('click',closeBoardModal);
  if(refreshBtn)refreshBtn.addEventListener('click',()=>{refreshBtn.blur();loadBoardModal()});
  if(modal)modal.addEventListener('click',e=>{if(e.target===modal)closeBoardModal()});
}
initLeaderboardUI();
