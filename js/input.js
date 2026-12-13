/* Klecksball – Tastatur, Tastenbelegung, Touch-Tasten und Knöpfe */

const BINDS_DEFAULT={
  p1:{left:'KeyA',right:'KeyD',jump:'KeyW',dash:''},
  p2:{left:'ArrowLeft',right:'ArrowRight',jump:'ArrowUp',dash:''},
  pause:'KeyP',
  doubleTapDash:true,
  labels:{}
};
const KEY_NAMES={
  ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓',
  Space:'Leertaste',ShiftLeft:'L-Shift',ShiftRight:'R-Shift',
  ControlLeft:'L-Strg',ControlRight:'R-Strg',AltLeft:'Alt',AltRight:'AltGr',
  Enter:'Enter',NumpadEnter:'Num-Enter',Tab:'Tab',Backspace:'Rücktaste',
  Delete:'Entf',CapsLock:'Feststell',Comma:',',Period:'.',
  NumpadAdd:'Num +',NumpadSubtract:'Num -',NumpadMultiply:'Num *',
  NumpadDivide:'Num /',NumpadDecimal:'Num ,'
};
const SLOT_LIST=[
  {path:'p1.left',label:'Rot – Links',optional:false},
  {path:'p1.right',label:'Rot – Rechts',optional:false},
  {path:'p1.jump',label:'Rot – Springen',optional:false},
  {path:'p1.dash',label:'Rot – Dash',optional:true},
  {path:'p2.left',label:'Blau – Links',optional:false},
  {path:'p2.right',label:'Blau – Rechts',optional:false},
  {path:'p2.jump',label:'Blau – Springen',optional:false},
  {path:'p2.dash',label:'Blau – Dash',optional:true},
  {path:'pause',label:'Pause',optional:false}
];
const DISALLOWED_KEYS=new Set(['MetaLeft','MetaRight','OSLeft','OSRight','ContextMenu','PrintScreen']);
const GAME=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'];

function cloneDefaultBinds(){
  return{p1:{...BINDS_DEFAULT.p1},p2:{...BINDS_DEFAULT.p2},pause:BINDS_DEFAULT.pause,doubleTapDash:BINDS_DEFAULT.doubleTapDash,labels:{}};
}
function loadBinds(){
  const out=cloneDefaultBinds();
  try{
    const raw=localStorage.getItem('klecks-keys');
    if(!raw)return out;
    const d=JSON.parse(raw);
    if(!d||typeof d!=='object')return out;
    for(const side of['p1','p2']){
      const s=d[side];
      if(!s||typeof s!=='object')continue;
      for(const k of['left','right','jump'])if(typeof s[k]==='string'&&s[k])out[side][k]=s[k];
      if(typeof s.dash==='string')out[side].dash=s.dash;
    }
    if(typeof d.pause==='string'&&d.pause)out.pause=d.pause;
    if(typeof d.doubleTapDash==='boolean')out.doubleTapDash=d.doubleTapDash;
    if(d.labels&&typeof d.labels==='object'){
      for(const k in d.labels)if(typeof d.labels[k]==='string'&&d.labels[k].length<=16)out.labels[k]=d.labels[k];
    }
  }catch(e){}
  return out;
}
let binds=loadBinds();
function saveBinds(){try{localStorage.setItem('klecks-keys',JSON.stringify(binds))}catch(e){}}
function getBind(path){const p=path.split('.');return p.length===2?binds[p[0]][p[1]]:binds[p[0]]}
function setBind(path,code){const p=path.split('.');if(p.length===2)binds[p[0]][p[1]]=code;else binds[p[0]]=code}
const isKeyBound=code=>!!code&&SLOT_LIST.some(s=>getBind(s.path)===code);
const isGameKey=code=>GAME.includes(code)||isKeyBound(code);

function keyLabel(code){
  if(!code)return'Nicht belegt';
  if(KEY_NAMES[code])return KEY_NAMES[code];
  if(binds.labels&&binds.labels[code])return binds.labels[code];
  if(/^Key[A-Z]$/.test(code))return code.slice(3);
  if(/^Digit[0-9]$/.test(code))return code.slice(5);
  if(/^Numpad[0-9]$/.test(code))return'Num '+code.slice(6);
  return code;
}

/* Eingaben je Modus: alle Tasten, nur Rot oder nur Blau */
function input(set){
  const k=keys,a=tch[0],b=tch[1],p1=binds.p1,p2=binds.p2;
  const sp=!isKeyBound('Space')&&!!k.Space;
  if(set==='p1')return{l:!!(k[p1.left]||a.l),r:!!(k[p1.right]||a.r),j:!!(k[p1.jump]||sp||a.j)};
  if(set==='p2')return{l:!!(k[p2.left]||b.l),r:!!(k[p2.right]||b.r),j:!!(k[p2.jump]||b.j)};
  return{l:!!(k[p1.left]||k[p2.left]||a.l),r:!!(k[p1.right]||k[p2.right]||a.r),j:!!(k[p1.jump]||k[p2.jump]||sp||a.j)};
}

function tap(p,dir){
  const now=performance.now(),k=dir<0?'l':'r';
  if(now-lastTap[p][k]<260){dashReq[p]=dir;lastTap[p][k]=0}else lastTap[p][k]=now;
}
function dashHeld(p){
  if(mode==='local'){
    const code=p?binds.p2.dash:binds.p1.dash;
    return !!(code&&keys[code]);
  }
  return !!((binds.p1.dash&&keys[binds.p1.dash])||(binds.p2.dash&&keys[binds.p2.dash]));
}
function onDirKey(p,dir){
  if(dashHeld(p)){dashReq[p]=dir;lastTap[p][dir<0?'l':'r']=0}
  else if(binds.doubleTapDash)tap(p,dir);
}
function triggerDashKey(p){
  const inp=input(mode==='local'?(p?'p2':'p1'):'all');
  const dir=inp.l&&!inp.r?-1:inp.r&&!inp.l?1:0;
  if(dir)dashReq[p]=dir;
}

/* Tastenanzeige unter dem Spielfeld */
const kbdEl=code=>{const e=document.createElement('kbd');e.textContent=keyLabel(code);return e};
function appendDashList(el,codes){
  codes.forEach((c,i)=>{if(i)el.append(' / ');el.append(kbdEl(c))});
}
function keysUI(){
  const p1=binds.p1,p2=binds.p2,a=$('keysA'),b=$('keysB');
  a.textContent='';
  a.append(kbdEl(p2.left),' ',kbdEl(p2.right),' oder ',kbdEl(p1.left),' ',kbdEl(p1.right),' laufen · ',kbdEl(p2.jump),' ',kbdEl(p1.jump));
  if(!isKeyBound('Space'))a.append(' oder ',kbdEl('Space'));
  a.append(' springen · ',kbdEl(binds.pause),' Pause · ');
  const dKeys=[];
  if(p1.dash)dKeys.push(p1.dash);
  if(p2.dash&&p2.dash!==p1.dash)dKeys.push(p2.dash);
  if(binds.doubleTapDash&&dKeys.length){
    a.append('2× ',kbdEl(p2.left),'/',kbdEl(p2.right),' oder ');appendDashList(a,dKeys);a.append(' + Richtung Dash');
  }else if(binds.doubleTapDash){
    a.append('2× ',kbdEl(p2.left),' oder ',kbdEl(p2.right),' Dash');
  }else if(dKeys.length){
    appendDashList(a,dKeys);a.append(' + Richtung Dash');
  }else a.append('Dash aus');
  a.append(' · in der Luft nochmal springen: Doppelsprung');

  b.textContent='';
  b.append('Rot: ',kbdEl(p1.left),' ',kbdEl(p1.right),' laufen, ',kbdEl(p1.jump),' springen');
  if(p1.dash)b.append(', ',kbdEl(p1.dash),' + Richtung Dash');
  b.append(' · Blau: ',kbdEl(p2.left),' ',kbdEl(p2.right),' laufen, ',kbdEl(p2.jump),' springen');
  if(p2.dash)b.append(', ',kbdEl(p2.dash),' + Richtung Dash');
  if(binds.doubleTapDash)b.append(' · Richtung 2× tippen: Dash');
  b.append(' · in der Luft nochmal springen: Doppelsprung · ',kbdEl(binds.pause),' Pause');
}

/* Einstellungs-Dialog */
const settingsModal=$('settingsModal'),kMsg=$('kMsg'),kDblTap=$('kDblTap');
const nameModal=$('nameModal'),nameForm=$('nameForm'),nameInput=$('nameInput'),nameMsg=$('nameMsg');
const setNameForm=$('setNameForm'),setNameInput=$('setNameInput'),setNameMsg=$('setNameMsg');
const netLogForm=$('netLogForm'),netLogNote=$('netLogNote'),netLogMsg=$('netLogMsg');
const sfxVolRange=$('sfxVolRange'),sfxVolVal=$('sfxVolVal'),audioStateHint=$('audioStateHint'),audioVolBox=$('audioVolBox'),audioVolHint=$('audioVolHint'),bAudioTest=$('bAudioTest');
const SETTINGS_TABS=['general','skins','controls','audio'];
let settingsTab='general',settingsLastFocus=null,listenSlot=null;
const setKeyMsg=txt=>{kMsg.textContent=txt||''};
const dashOffWarning=()=>!binds.doubleTapDash&&!binds.p1.dash&&!binds.p2.dash?'Hinweis: Dash ist aktuell weder auf einer Taste noch per Doppeltippen aktiv.':'';
function openNameModal(){
  if(typeof closeAvatarMenu==='function')closeAvatarMenu();
  clearHeld();
  nameInput.value='';
  nameMsg.textContent='';
  nameModal.hidden=false;
  nameInput.focus();
}
function closeNameModal(){
  nameModal.hidden=true;
}
function renderAudioSettingsUI(){
  const vol=typeof sfxVolume==='number'?sfxVolume:1;
  const pct=Math.round(vol*100);
  for(const b of document.querySelectorAll('#audioMuteSeg button')){
    b.setAttribute('aria-pressed',(b.dataset.audioMute==='true')===muted?'true':'false');
  }
  if(audioStateHint){
    audioStateHint.textContent=muted?'Stummgeschaltet':(pct===0?'Lautstärke auf 0 %':'Soundeffekte aktiv');
  }
  if(sfxVolRange){
    sfxVolRange.value=String(pct);
    sfxVolRange.style.setProperty('--val',pct+'%');
  }
  if(sfxVolVal)sfxVolVal.textContent=`${pct} %`;
  if(audioVolBox)audioVolBox.classList.toggle('is-muted',muted);
  if(audioVolHint){
    audioVolHint.textContent=muted?'Ton ist aus – Regler bewegen schaltet ihn wieder ein.':'Gilt für alle Spiel- und Effektgeräusche.';
  }
  if(bAudioTest)bAudioTest.disabled=muted||pct<=0;
}
function setSettingsTab(tab){
  const next=SETTINGS_TABS.includes(tab)?tab:'general';
  settingsTab=next;
  listenSlot=null;
  setKeyMsg('');
  for(const b of document.querySelectorAll('#settingsModal [data-settings-tab]')){
    const active=b.dataset.settingsTab===next;
    b.setAttribute('aria-selected',active?'true':'false');
    b.tabIndex=active?0:-1;
  }
  for(const p of document.querySelectorAll('#settingsModal [data-settings-panel]')){
    p.hidden=p.dataset.settingsPanel!==next;
  }
  renderSettingsModal();
}
function renderSettingsModal(){
  applyThemeUI();
  if(typeof renderSkinsUI==='function')renderSkinsUI();
  for(const b of document.querySelectorAll('#settingsModal [data-bind]')){
    const slot=b.dataset.bind,code=getBind(slot),isL=listenSlot===slot;
    b.textContent=isL?'Taste drücken …':keyLabel(code);
    b.classList.toggle('listen',isL);
    b.classList.toggle('empty',!isL&&!code);
    b.setAttribute('aria-pressed',isL?'true':'false');
  }
  for(const b of document.querySelectorAll('#settingsModal [data-clear]'))b.hidden=!getBind(b.dataset.clear);
  kDblTap.checked=!!binds.doubleTapDash;
  if(typeof syncSettingsNameAccountState==='function')syncSettingsNameAccountState();
  if(typeof renderNetLogSettingsUI==='function')renderNetLogSettingsUI();
  renderAudioSettingsUI();
}
function clearHeld(){
  for(const k in keys)keys[k]=false;
  for(const s of tch)s.l=s.r=s.j=false;
}
function openSettingsModal(tab='general'){
  const active=document.activeElement,menu=$('avatarMenu');
  settingsLastFocus=menu&&active&&menu.contains(active)?$('bAvatar'):active;
  if(typeof closeAvatarMenu==='function')closeAvatarMenu();
  clearHeld();
  if(isSim()&&(state==='play'||state==='dead'))togglePause();
  listenSlot=null;setKeyMsg('');
  setNameInput.value=playerName;setNameMsg.textContent='';
  if(netLogMsg)netLogMsg.textContent='';
  setSettingsTab(tab);
  if(typeof syncSettingsNameAccountState==='function')syncSettingsNameAccountState();
  settingsModal.hidden=false;$('kClose').focus();
}
function closeSettingsModal(){
  listenSlot=null;settingsModal.hidden=true;
  if(settingsLastFocus&&typeof settingsLastFocus.focus==='function'&&document.contains(settingsLastFocus)){
    settingsLastFocus.focus();
  }else if($('bAvatar'))$('bAvatar').focus();
}
function assignKey(e){
  e.preventDefault();e.stopPropagation();
  if(!e.code)return;
  if(e.code==='Escape'){listenSlot=null;renderSettingsModal();setKeyMsg('');return}
  if(DISALLOWED_KEYS.has(e.code)||/^F\d{1,2}$/.test(e.code)){setKeyMsg('Diese Taste kann nicht belegt werden.');return}
  if(!KEY_NAMES[e.code]&&e.key&&e.key.length===1&&e.key!==' ')binds.labels[e.code]=e.key.toUpperCase();
  const prevCode=getBind(listenSlot);
  const other=SLOT_LIST.find(s=>s.path!==listenSlot&&getBind(s.path)===e.code);
  let msg='';
  if(other){
    if(other.optional){
      setBind(other.path,'');setBind(listenSlot,e.code);
      msg=`„${keyLabel(e.code)}“ von ${other.label} übernommen.`;
    }else if(prevCode){
      setBind(other.path,prevCode);setBind(listenSlot,e.code);
      msg=`Mit ${other.label} getauscht.`;
    }else{
      listenSlot=null;renderSettingsModal();
      setKeyMsg(`„${keyLabel(e.code)}“ ist schon für ${other.label} belegt.`);
      return;
    }
  }else setBind(listenSlot,e.code);
  listenSlot=null;saveBinds();renderSettingsModal();keysUI();
  if(state==='intro')intro();
  setKeyMsg(msg||dashOffWarning());
}

/* Eingaben */
function togglePause(){
  if(!isSim())return;
  if(state==='play'||state==='dead'){
    prev=state;state='paused';waitBack=false;
    if(mode==='online'){pauseReason='';sendNow=true;hostOverlay()}
    else showOv('Pause',`Stand ${score[0]} : ${score[1]}.`,'Weiter',resume);
  }else if(state==='paused'&&!waitBack){
    if(mode==='online'&&!hasEnoughPlayers())return;
    resume();
  }
}
function resume(){
  if(mode==='online'&&(!isHost()||!hasEnoughPlayers()))return;
  state=prev;waitBack=false;
  if(mode==='online'){
    pauseReason='';
    ballK++;
    ballOwner=ball.held?server:(ball.x<NX?0:1);
    resumeSync=15;
    sendNow=true;
  }
  hideOv();
}
addEventListener('keydown',e=>{
  if(!nameModal.hidden)return;
  if(typeof isAuthModalOpen==='function'&&isAuthModalOpen()){
    if(e.code==='Escape'){e.preventDefault();closeAuthModal()}
    return;
  }
  if(typeof isProfileModalOpen==='function'&&isProfileModalOpen()){
    if(e.code==='Escape'){e.preventDefault();closeProfileModal()}
    return;
  }
  if(typeof isBoardModalOpen==='function'&&isBoardModalOpen()){
    if(e.code==='Escape'){e.preventDefault();closeBoardModal()}
    return;
  }
  if(!settingsModal.hidden){
    if(listenSlot){assignKey(e);return}
    if(e.code==='Escape'){e.preventDefault();closeSettingsModal()}
    return;
  }
  if(typeof isAvatarMenuOpen==='function'&&isAvatarMenuOpen()){
    if(e.code==='Escape'){e.preventDefault();closeAvatarMenu({restoreFocus:true});return}
  }
  if(e.target&&e.target.tagName==='INPUT'&&!GAME.includes(e.code))return;
  if(isGameKey(e.code))e.preventDefault();
  initAudio();
  if(e.code===binds.pause||e.code==='Escape'){if(!e.repeat)togglePause();return}
  if(!ov.hidden&&ovAction&&(e.code==='Space'||e.code==='Enter')){e.preventDefault();if(!e.repeat)ovAction();return}
  keys[e.code]=true;
  if(!e.repeat&&(state==='play'||state==='dead')){
    const p2i=mode==='local'?1:0;
    if(e.code===binds.p1.left)onDirKey(0,-1);
    else if(e.code===binds.p1.right)onDirKey(0,1);
    if(e.code===binds.p2.left)onDirKey(p2i,-1);
    else if(e.code===binds.p2.right)onDirKey(p2i,1);
    if(binds.p1.dash&&e.code===binds.p1.dash)triggerDashKey(0);
    if(binds.p2.dash&&e.code===binds.p2.dash)triggerDashKey(p2i);
  }
});
addEventListener('keyup',e=>{keys[e.code]=false});
addEventListener('blur',clearHeld);
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearHeld();if(isSim()&&(state==='play'||state==='dead'))togglePause()}});
addEventListener('hashchange',()=>{const h=parseHash();if(h&&(h.code!==code||h.fmt!==onlineFmt)){setOnlineFmt(h.fmt,false);setMode('online',false);goOnline(h.code,false)}});
for(const b of document.querySelectorAll('.pad button')){
  const p=+b.parentElement.dataset.p,k=b.dataset.k;
  const on=e=>{e.preventDefault();initAudio();if(k!=='j'&&!tch[p][k])tap(p,k==='l'?-1:1);tch[p][k]=true;b.classList.add('on')},off=()=>{tch[p][k]=false;b.classList.remove('on')};
  b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('pointerleave',off);
  b.addEventListener('contextmenu',e=>e.preventDefault());
}
for(const b of document.querySelectorAll('#diffSeg button'))b.addEventListener('click',()=>{setDiff(b.dataset.d);b.blur()});
for(const b of document.querySelectorAll('#onlineSeg button'))b.addEventListener('click',()=>{b.blur();initAudio();setOnlineFmt(b.dataset.f,true)});
if($('bSpec'))$('bSpec').addEventListener('click',e=>{e.currentTarget.blur();initAudio();toggleSpectator()});
$('bSwap').addEventListener('click',e=>{e.currentTarget.blur();initAudio();if(isHost())hostRotateTeams();else guestSwapTeam()});
for(const b of document.querySelectorAll('[data-m]'))b.addEventListener('click',()=>{b.blur();initAudio();if(b.dataset.m!==mode||b.dataset.m==='online'&&!room)setMode(b.dataset.m,true)});
$('bPause').addEventListener('click',e=>{e.currentTarget.blur();if(state!=='intro'&&state!=='over'&&state!=='wait')togglePause()});
for(const b of document.querySelectorAll('#settingsModal [data-settings-tab]')){
  b.addEventListener('click',()=>{setSettingsTab(b.dataset.settingsTab);b.blur()});
  b.addEventListener('keydown',e=>{
    if(e.code!=='ArrowLeft'&&e.code!=='ArrowRight')return;
    e.preventDefault();
    const idx=SETTINGS_TABS.indexOf(b.dataset.settingsTab);
    const nextIdx=(idx+(e.code==='ArrowRight'?1:-1)+SETTINGS_TABS.length)%SETTINGS_TABS.length;
    const nextTab=SETTINGS_TABS[nextIdx];
    setSettingsTab(nextTab);
    const nextBtn=document.querySelector(`#settingsModal [data-settings-tab="${nextTab}"]`);
    if(nextBtn)nextBtn.focus();
  });
}
nameForm.addEventListener('submit',e=>{
  e.preventDefault();initAudio();
  const res=setPlayerName(nameInput.value);
  if(!res.ok){nameMsg.textContent=res.error;nameInput.focus();return}
  nameMsg.textContent='';closeNameModal();
});
nameInput.addEventListener('input',()=>{nameMsg.textContent=''});
setNameForm.addEventListener('submit',e=>{
  e.preventDefault();listenSlot=null;initAudio();
  const res=setPlayerName(setNameInput.value);
  if(!res.ok){setNameMsg.textContent=res.error;setNameInput.focus();return}
  setNameInput.value=res.name;setNameMsg.textContent='Spielername gespeichert.';
});
setNameInput.addEventListener('input',()=>{setNameMsg.textContent=''});
$('kClose').addEventListener('click',closeSettingsModal);
$('kDone').addEventListener('click',()=>{
  const signedIn=typeof isAccountSignedIn==='function'&&isAccountSignedIn();
  if(!signedIn){
    const raw=setNameInput.value.trim().replace(/\s+/g,' ');
    if(raw!==playerName){
      const res=setPlayerName(setNameInput.value);
      if(!res.ok){setSettingsTab('general');setNameMsg.textContent=res.error;setNameInput.focus();return}
      setNameInput.value=res.name;
    }
  }
  closeSettingsModal();
});
settingsModal.addEventListener('click',e=>{if(e.target===settingsModal)closeSettingsModal()});
const skinSectionsEl=$('skinSections');
if(skinSectionsEl){
  skinSectionsEl.addEventListener('click',e=>{
    const b=e.target&&e.target.closest?e.target.closest('button'):null;
    if(!b||b.disabled||!skinSectionsEl.contains(b))return;
    listenSlot=null;initAudio();
    if(b.dataset.mapSkin!==undefined&&typeof setMapSkin==='function')setMapSkin(b.dataset.mapSkin,true);
    else if(b.dataset.ballSkin!==undefined&&typeof setBallSkin==='function')setBallSkin(b.dataset.ballSkin,true);
    else if(b.dataset.charSkin!==undefined&&typeof setCharSkin==='function')setCharSkin(b.dataset.charSkin,true);
    else if(b.dataset.trailSkin!==undefined&&typeof setTrailSkin==='function')setTrailSkin(b.dataset.trailSkin,true);
    else if(b.dataset.charSkin2!==undefined&&typeof setCharSkin2==='function')setCharSkin2(b.dataset.charSkin2,true);
    else return;
    renderSettingsModal();setKeyMsg('');b.blur();
  });
}
for(const b of document.querySelectorAll('#settingsModal [data-bind]'))b.addEventListener('click',()=>{listenSlot=listenSlot===b.dataset.bind?null:b.dataset.bind;setKeyMsg(listenSlot?'Drück eine Taste (Esc zum Abbrechen).':'');renderSettingsModal()});
for(const b of document.querySelectorAll('#settingsModal [data-clear]'))b.addEventListener('click',()=>{const s=b.dataset.clear;setBind(s,'');if(listenSlot===s)listenSlot=null;saveBinds();renderSettingsModal();keysUI();if(state==='intro')intro();setKeyMsg(dashOffWarning()||'Belegung entfernt.')});
kDblTap.addEventListener('change',()=>{binds.doubleTapDash=kDblTap.checked;saveBinds();keysUI();if(state==='intro')intro();setKeyMsg(dashOffWarning())});
for(const b of document.querySelectorAll('#audioMuteSeg button'))b.addEventListener('click',()=>{
  initAudio();
  if(typeof setAudioMuted==='function')setAudioMuted(b.dataset.audioMute==='true');
  renderAudioSettingsUI();
  setKeyMsg('');
  b.blur();
});
if(sfxVolRange){
  sfxVolRange.addEventListener('input',()=>{
    const v=Number(sfxVolRange.value)/100;
    if(typeof setSfxVolume==='function')setSfxVolume(v);
    if(muted&&v>0&&typeof setAudioMuted==='function')setAudioMuted(false);
    renderAudioSettingsUI();
    setKeyMsg('');
  });
  sfxVolRange.addEventListener('change',()=>{if(typeof playTestSfx==='function')playTestSfx()});
}
if(bAudioTest)bAudioTest.addEventListener('click',e=>{e.currentTarget.blur();if(typeof playTestSfx==='function')playTestSfx()});
$('kReset').addEventListener('click',()=>{
  binds=cloneDefaultBinds();listenSlot=null;saveBinds();
  if(typeof resetSkinsToDefault==='function')resetSkinsToDefault();
  if(typeof resetAudioSettings==='function')resetAudioSettings();
  renderSettingsModal();keysUI();if(state==='intro')intro();
  setKeyMsg('Standardeinstellungen wiederhergestellt.');
});
$('bNew').addEventListener('click',e=>{e.currentTarget.blur();initAudio();if(mode==='online')newGame();else{score=[0,0];server=0;hud();intro()}});
$('bCopy').addEventListener('click',e=>{e.currentTarget.blur();copyLink()});
if(netLogForm){
  netLogForm.addEventListener('submit',async e=>{
    e.preventDefault();listenSlot=null;initAudio();
    if(netLogMsg)netLogMsg.textContent='';
    if(typeof sendNetLogToFirestore!=='function')return;
    const res=await sendNetLogToFirestore(netLogNote?netLogNote.value:'');
    if(netLogMsg)netLogMsg.textContent=res&&res.message?res.message:'';
    if(res&&res.ok&&netLogNote)netLogNote.value='';
  });
}
renderAudioSettingsUI();
