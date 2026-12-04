/* Klecksball – Hauptschleife, Moduswechsel und Start */

/* Schleife mit festem Takt (60 Schritte pro Sekunde) */
let last=performance.now(),acc=0;
function frame(ts){
  requestAnimationFrame(frame);
  const dt=Math.min(100,ts-last);last=ts;
  acc+=dt;
  while(acc>=STEP){
    if(mode==='online'&&role)onlineStep();
    else if(mode!=='online'&&(state==='play'||state==='dead'))update();
    else{t++;fxStep()}
    acc-=STEP;
  }
  if(mode==='online')netTick(ts);
  draw();
}

/* Modus */
function intro(){
  state='intro';
  if(mode==='local')showOv('Zu zweit','Rot spielt links mit A, D und W, Blau rechts mit den Pfeiltasten. '+touchesText(),'Anpfiff',newGame);
  else showOv('Klecksball','Spiel den Wasserball über das Netz. Landet er in deinem Sand, punktet die KI. '+touchesText(),'Anpfiff',newGame);
}
/* Regeltext unter dem Spielfeld an die Einstellungen anpassen */
function rulesUI(){
  const r=CFG.rules;
  $('rWin').textContent=`${r.pointsToWin} ${r.pointsToWin===1?'Punkt':'Punkte'}`;
  $('rLead').textContent=`${r.winLead} ${r.winLead===1?'Punkt':'Punkten'}`;
  $('rPu').hidden=!CFG.powerUps.enabled;
}
function setMode(m,user){
  if(mode==='online'&&m!=='online')leaveOnline();
  mode=m;
  for(const b of document.querySelectorAll('[data-m]'))b.setAttribute('aria-pressed',b.dataset.m===m);
  $('diffSeg').hidden=m!=='ki';$('keysA').hidden=m==='local';$('keysB').hidden=m!=='local';
  $('grp2').hidden=m!=='local';$('pad').classList.toggle('two',m==='local');$('net').hidden=m!=='online';
  $('bNew').disabled=$('bPause').disabled=false;
  names();
  if(m!=='online'){try{localStorage.setItem('klecks-mode',m)}catch(e){}}
  if(m==='online'){if(user)goOnline(newCode(),true);return}
  if(user){score=[0,0];server=0;hud();intro()}
}

/* Start, mit Spielstand-Übernahme bei neuer Version */
window.claude?.hot?.snapshot?.(()=>({score,diff,server,mode:mode==='online'?'ki':mode}));
function start(d){
  P=mk(150,0);A=mk(640,1);P.y=G-R-55;P.onG=false;tgt.P.y=tgt.A.y=G-R;
  resetPU();rulesUI();
  if(d&&DIFF[d.diff])diff=d.diff;
  if(d&&(d.mode==='ki'||d.mode==='local'))mode=d.mode;
  setDiff(diff);
  const c=hashCode();
  if(c){setMode('online',false);goOnline(c,false)}
  else{
    setMode(mode,false);
    if(d&&Array.isArray(d.score)&&d.score[0]+d.score[1]>0){
      score=d.score.map(Number);server=d.server?1:0;hud();state='intro';
      showOv('Weiter geht’s',`Stand ${score[0]} : ${score[1]}.`,'Weiter',()=>{resetRally();hideOv()});
    }else intro();
  }
  requestAnimationFrame(frame);
}
loadConfig().then(()=>{window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{})});
