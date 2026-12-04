/* Klecksball – Overlay, Punkteanzeige und Namen */

/* Overlay und Anzeige */
const ov=$('ov'),ovT=$('ovT'),ovP=$('ovP'),ovB=$('ovB');
let ovAction=null;
function showOv(title,text,label,fn){ovT.textContent=title;ovP.textContent=text;ovB.hidden=!label;ovB.textContent=label||'';ovAction=fn||null;ov.hidden=false}
function hideOv(){ov.hidden=true;ovAction=null}
ovB.addEventListener('click',()=>{initAudio();ovB.blur();if(ovAction)ovAction()});
const sEl=[$('sMe'),$('sKi')];
function hud(w){sEl[0].textContent=score[0];sEl[1].textContent=score[1];if(w!=null){const e=sEl[w];e.classList.remove('bump');void e.offsetWidth;e.classList.add('bump')}}
function names(){
  let n;
  if(mode==='ki')n=['Du','KI'];
  else if(is2v2()){
    const ms=mySide();
    n=ms===0?['Team Rot (du)','Team Blau']:ms===1?['Team Rot','Team Blau (du)']:['Team Rot','Team Blau'];
  }
  else n=mode==='online'&&role==='host'?['Rot (du)','Blau']:mode==='online'&&role==='guest'?['Rot','Blau (du)']:RB;
  $('n0').textContent=n[0];$('n1').textContent=n[1];
}
function setDiff(d){diff=d;for(const b of document.querySelectorAll('#diffSeg button'))b.setAttribute('aria-pressed',b.dataset.d===d);try{localStorage.setItem('klecks-diff',d)}catch(e){}}
function syncFmtUI(){for(const b of document.querySelectorAll('#onlineSeg button'))b.setAttribute('aria-pressed',b.dataset.f===onlineFmt)}
function setOnlineFmt(f,user){
  if(f!=='1v1'&&f!=='2v2')return;
  if(user&&mode==='online'&&room&&role!=='host')return;
  const changed=f!==onlineFmt;
  onlineFmt=f;syncCourt();syncFmtUI();
  try{localStorage.setItem('klecks-fmt',f)}catch(e){}
  if(user&&changed&&mode==='online'){
    if(room&&role==='host')hostSwitchFmt(f);
    else if(!room&&code){
      try{history.replaceState(null,'',hashStr(code,f))}catch(e){}
      P=mk(175,0,0);A=mk(625,1,2);resetBlobs4();ball=newBall(serveX(0),serveY(),0,0,true,0);
      netUI();
    }
  }
}
const isSim=()=>mode!=='online'||role==='host';
