/* Klecksball – Tastatur, Touch-Tasten und Knöpfe */

/* Eingaben je Modus: alle Tasten, nur Rot (A D W) oder nur Blau (Pfeile) */
function input(set){
  const k=keys,a=tch[0],b=tch[1];
  if(set==='p1')return{l:!!(k.KeyA||a.l),r:!!(k.KeyD||a.r),j:!!(k.KeyW||k.Space||a.j)};
  if(set==='p2')return{l:!!(k.ArrowLeft||b.l),r:!!(k.ArrowRight||b.r),j:!!(k.ArrowUp||b.j)};
  return{l:!!(k.ArrowLeft||k.KeyA||a.l),r:!!(k.ArrowRight||k.KeyD||a.r),j:!!(k.ArrowUp||k.KeyW||k.Space||a.j)};
}

function tap(p,dir){
  const now=performance.now(),k=dir<0?'l':'r';
  if(now-lastTap[p][k]<260){dashReq[p]=dir;lastTap[p][k]=0}else lastTap[p][k]=now;
}

/* Eingaben */
function togglePause(){
  if(!isSim())return;
  if(state==='play'||state==='dead'){prev=state;state='paused';waitBack=false;showOv('Pause',`Stand ${score[0]} : ${score[1]}.`,'Weiter',resume)}
  else if(state==='paused'&&!waitBack)resume();
}
function resume(){state=prev;waitBack=false;hideOv()}
const GAME=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'];
const TAP={KeyA:[0,-1],KeyD:[0,1],ArrowLeft:[1,-1],ArrowRight:[1,1]};
addEventListener('keydown',e=>{
  if(e.target&&e.target.tagName==='INPUT'&&!GAME.includes(e.code))return;
  if(GAME.includes(e.code))e.preventDefault();
  initAudio();
  if(e.code==='KeyP'||e.code==='Escape'){togglePause();return}
  if(!ov.hidden&&ovAction&&(e.code==='Space'||e.code==='Enter')){e.preventDefault();if(!e.repeat)ovAction();return}
  const tp=TAP[e.code];
  if(tp&&!e.repeat)tap(mode==='local'?tp[0]:0,tp[1]);
  keys[e.code]=true;
});
addEventListener('keyup',e=>{keys[e.code]=false});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;for(const s of tch)s.l=s.r=s.j=false});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&isSim()&&(state==='play'||state==='dead'))togglePause()});
addEventListener('hashchange',()=>{const c=hashCode();if(c&&c!==code){setMode('online',false);goOnline(c,false)}});
for(const b of document.querySelectorAll('.pad button')){
  const p=+b.parentElement.dataset.p,k=b.dataset.k;
  const on=e=>{e.preventDefault();initAudio();if(k!=='j'&&!tch[p][k])tap(p,k==='l'?-1:1);tch[p][k]=true;b.classList.add('on')},off=()=>{tch[p][k]=false;b.classList.remove('on')};
  b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('pointerleave',off);
  b.addEventListener('contextmenu',e=>e.preventDefault());
}
for(const b of document.querySelectorAll('#diffSeg button'))b.addEventListener('click',()=>{setDiff(b.dataset.d);b.blur()});
for(const b of document.querySelectorAll('[data-m]'))b.addEventListener('click',()=>{b.blur();initAudio();if(b.dataset.m!==mode||b.dataset.m==='online'&&!room)setMode(b.dataset.m,true)});
$('bPause').addEventListener('click',e=>{e.currentTarget.blur();if(state!=='intro'&&state!=='over'&&state!=='wait')togglePause()});
$('bNew').addEventListener('click',e=>{e.currentTarget.blur();initAudio();if(mode==='online')newGame();else{score=[0,0];server=0;hud();intro()}});
$('bCopy').addEventListener('click',e=>{e.currentTarget.blur();copyLink()});
const bS=$('bSound');
bS.addEventListener('click',()=>{muted=!muted;bS.textContent=muted?'Ton: aus':'Ton: an';bS.blur();initAudio()});
