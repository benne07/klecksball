/* Klecksball – Hauptschleife, Moduswechsel und Start */

/* Schleife mit festem Takt (60 Schritte pro Sekunde) */
let last=performance.now(),acc=0;
function frame(ts){
  requestAnimationFrame(frame);
  const rawDt=ts-last,dt=Math.min(100,rawDt);last=ts;
  if(mode==='online'&&state==='play')netLogFrame(rawDt);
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
  clearReact();
  state='intro';
  if(mode==='local'){
    const p1=binds.p1,p2=binds.p2;
    const d1=p1.dash?`, ${keyLabel(p1.dash)} + Richtung für Dash`:'';
    const d2=p2.dash?`, ${keyLabel(p2.dash)} + Richtung für Dash`:'';
    showOv('Zu zweit',`Rot spielt links mit ${keyLabel(p1.left)}, ${keyLabel(p1.right)} und ${keyLabel(p1.jump)}${d1}, Blau rechts mit ${keyLabel(p2.left)}, ${keyLabel(p2.right)} und ${keyLabel(p2.jump)}${d2}. `+touchesText(),'Anpfiff',newGame);
  }
  else{
    const ballName=typeof activeBallSkin==='function'&&typeof BALL_SKIN_META!=='undefined'?(BALL_SKIN_META[activeBallSkin()]?.label||'Ball'):'Wasserball';
    const mapText=isChristmasMap()
      ?`Spiel den ${ballName} über das Lichterketten-Netz. Landet er in deinem Schnee, punktet die KI. `
      :`Spiel den ${ballName} über das Netz. Landet er in deinem Sand, punktet die KI. `;
    showOv('Klecksball',mapText+touchesText(),'Anpfiff',newGame);
  }
}
/* Regeltext unter dem Spielfeld an die Einstellungen anpassen */
function rulesUI(){
  const r=CFG.rules,ms=CFG.online?CFG.online.maxSpectators:5;
  $('rWin').textContent=`${r.pointsToWin} ${r.pointsToWin===1?'Punkt':'Punkte'}`;
  $('rLead').textContent=`${r.winLead} ${r.winLead===1?'Punkt':'Punkten'}`;
  $('rPu').hidden=!CFG.powerUps.enabled;
  if($('rSpec'))$('rSpec').textContent=ms===0?'keine Zuschauer':`maximal ${ms} Zuschauer`;
}
function setMode(m,user){
  if(mode==='online'&&m!=='online')leaveOnline();
  mode=m;syncCourt();
  for(const b of document.querySelectorAll('[data-m]'))b.setAttribute('aria-pressed',b.dataset.m===m);
  $('diffSeg').hidden=m!=='ki';$('onlineSeg').hidden=m!=='online';$('keysA').hidden=m==='local';$('keysB').hidden=m!=='local';
  $('grp2').hidden=m!=='local';$('pad').classList.toggle('two',m==='local');$('net').hidden=m!=='online';
  $('bNew').disabled=$('bPause').disabled=false;
  syncFmtUI();netUI();
  if(m!=='online'){try{localStorage.setItem('klecks-mode',m)}catch(e){}}
  if(m==='online'){if(user)goOnline(newCode(),true);return}
  if(user){clearReact();P=mk(150,0,0);A=mk(640,1,2);P.y=G-R-55;P.onG=false;ball=newBall(205,175,3,-4,false,.6);score=[0,0];server=0;hud();intro()}
}

/* Start */
function start(){
  syncCourt();
  P=mk(150,0,0);A=mk(640,1,2);P.y=G-R-55;P.onG=false;tgt.P.y=tgt.A.y=G-R;resetBlobs4();
  resetPU();rulesUI();keysUI();applyThemeUI();
  setDiff(diff);syncFmtUI();
  const h=parseHash();
  if(h){setOnlineFmt(h.fmt,false);setMode('online',false);goOnline(h.code,false)}
  else{setMode(mode,false);intro()}
  requestAnimationFrame(frame);
  if(typeof initAccountAuth==='function')initAccountAuth();
  if(!playerName&&!(typeof hasStoredAccountHint==='function'&&hasStoredAccountHint()))openNameModal();
}
loadConfig().then(start);
