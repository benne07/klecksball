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
  const n=mode==='ki'?['Du','KI']:mode==='online'&&role==='host'?['Rot (du)','Blau']:mode==='online'&&role==='guest'?['Rot','Blau (du)']:RB;
  $('n0').textContent=n[0];$('n1').textContent=n[1];
}
function setDiff(d){diff=d;for(const b of document.querySelectorAll('#diffSeg button'))b.setAttribute('aria-pressed',b.dataset.d===d);try{localStorage.setItem('klecks-diff',d)}catch(e){}}
const isSim=()=>mode!=='online'||role==='host';
