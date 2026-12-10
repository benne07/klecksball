/* Klecksball – Overlay, Punkteanzeige und Namen */

/* Overlay und Anzeige */
const ov=$('ov'),ovT=$('ovT'),ovP=$('ovP'),ovB=$('ovB');
let ovAction=null;
function showOv(title,text,label,fn){if(typeof hideMatchLeaderboardInOverlay==='function')hideMatchLeaderboardInOverlay();ovT.textContent=title;ovP.textContent=text;ovB.hidden=!label;ovB.textContent=label||'';ovAction=fn||null;ov.hidden=false}
function hideOv(){if(typeof hideMatchLeaderboardInOverlay==='function')hideMatchLeaderboardInOverlay();ov.hidden=true;ovAction=null}
ovB.addEventListener('click',()=>{initAudio();ovB.blur();if(ovAction)ovAction()});
const sEl=[$('sMe'),$('sKi')];
function hud(w){sEl[0].textContent=score[0];sEl[1].textContent=score[1];if(w!=null){const e=sEl[w];e.classList.remove('bump');void e.offsetWidth;e.classList.add('bump')}}
function setPlayerName(raw,opts){
  if(typeof isAccountSignedIn==='function'&&isAccountSignedIn()&&!(opts&&opts.fromAccount)){
    return{ok:false,name:playerName,error:'Spielername wird über dein Konto verwaltet.'};
  }
  const res=validatePlayerName(raw);
  if(!res.ok)return res;
  playerName=res.name;
  try{localStorage.setItem(NAME_KEY,playerName)}catch(e){}
  names();
  if(typeof renderAccountUI==='function')renderAccountUI();
  if(typeof renderSlots==='function')renderSlots();
  if(typeof syncLeaderboardPlayerName==='function')syncLeaderboardPlayerName(playerName);
  if(typeof syncTrackedPlayerName==='function')syncTrackedPlayerName(playerName);
  if(mode==='online'&&typeof room!=='undefined'&&room&&typeof role!=='undefined'&&role){
    if(isHost()||role!=='watch'){
      sendNow=true;
      room.presence(payload()).catch(()=>{});
    }else if(typeof room.sendName==='function'){
      room.sendName(playerName);
    }
  }
  return res;
}
function names(){
  let n;
  if(mode==='ki')n=[playerName||'Du','AI'];
  else if(mode==='local')n=[playerName||'Rot','Blau'];
  else if(is2v2()){
    const ms=mySide();
    n=ms===0?['Team Rot (du)','Team Blau']:ms===1?['Team Rot','Team Blau (du)']:['Team Rot','Team Blau'];
  }else if(mode==='online'){
    const h=role==='r1'?(playerName||'Rot'):(occ[0]?(peerNames.r1||'Rot'):'Rot (frei)');
    const g=role==='b1'?(playerName||'Blau'):(occ[1]?(peerNames.b1||'Blau'):'Blau (frei)');
    n=role==='r1'?[h+' (du)',g]:role==='b1'?[h,g+' (du)']:[h,g];
  }else n=RB;
  $('n0').textContent=n[0];$('n1').textContent=n[1];
}
function setDiff(d){diff=d;for(const b of document.querySelectorAll('#diffSeg button'))b.setAttribute('aria-pressed',b.dataset.d===d);try{localStorage.setItem('klecks-diff',d)}catch(e){}}
function syncFmtUI(){for(const b of document.querySelectorAll('#onlineSeg button'))b.setAttribute('aria-pressed',b.dataset.f===onlineFmt)}
function setOnlineFmt(f,user){
  if(f!=='1v1'&&f!=='2v2')return;
  if(user&&mode==='online'&&room&&!isHost())return;
  const changed=f!==onlineFmt;
  onlineFmt=f;syncCourt();syncFmtUI();
  try{localStorage.setItem('klecks-fmt',f)}catch(e){}
  if(user&&changed&&mode==='online'){
    if(room&&isHost())hostSwitchFmt(f);
    else if(!room&&code){
      try{history.replaceState(null,'',hashStr(code,f))}catch(e){}
      P=mk(175,0,0);A=mk(625,1,2);resetBlobs4();ball=newBall(serveX(0),serveY(),0,0,true,0);
      netUI();
    }
  }
}
const isSim=()=>mode!=='online'||(typeof room!=='undefined'&&!!room&&!!room.isHost);

function applyThemeUI(){
  const xmas=isChristmas();
  document.documentElement.dataset.theme=xmas?'weihnachten':'strand';
  cv.setAttribute('aria-label',xmas
    ?'Spielfeld: Weihnachtslandschaft mit Lichterketten-Netz, links der rote Klecks mit Weihnachtsmütze, rechts der blaue mit Weihnachtsmütze'
    :'Spielfeld: Strand mit Netz, links der rote Klecks, rechts der blaue');
  for(const b of document.querySelectorAll('#themeSeg button'))b.setAttribute('aria-pressed',b.dataset.theme===themePref);
  const h=$('themeHint');
  if(h){
    h.textContent=themePref==='auto'
      ?(xmas?'Aktiv: Weihnachten (bis 27.12.)':'Aktiv: Strand (Weihnachten bis 27.12.)')
      :(xmas?'Weihnachtsmap dauerhaft aktiv':'Strandmap dauerhaft aktiv');
  }
}
function setTheme(th,save=true){
  if(!THEMES.includes(th))return;
  themePref=th;
  if(save){themeSaved=true;try{localStorage.setItem('klecks-theme',th)}catch(e){}}
  applyThemeUI();
  if(typeof state!=='undefined'&&state==='intro'&&typeof intro==='function')intro();
}
applyThemeUI();
