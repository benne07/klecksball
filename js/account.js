/* Klecksball – Optionales Spielerkonto (Anmelden, Registrieren, Avatar) */

const ACCT_HINT_KEY='klecks-acct-hint';
const ACCT_SKINS_CACHE_KEY='klecks-acct-skins';
const ACCT_XP_CACHE_KEY='klecks-acct-xp';
const ACCT_XP_MAX=10000000;
const ACCT_EMAIL_DOMAIN='users.klecksball.app';
const AVATAR_COLORS={
  coral:{label:'Koralle',c:'#ff6150',l:'#ffc0b2',d:'#c7362a'},
  orange:{label:'Orange',c:'#ff8847',l:'#ffd7b8',d:'#c74f18'},
  blue:{label:'Blau',c:'#6f7bff',l:'#d0d4ff',d:'#3b43c4'},
  cyan:{label:'Türkis',c:'#33b8e8',l:'#c2f0ff',d:'#1976a8'},
  sun:{label:'Sonnengelb',c:'#f5b82e',l:'#ffe9a6',d:'#b87900'},
  mint:{label:'Minzgrün',c:'#3fd08a',l:'#c2f7dc',d:'#1d8553'}
};
const AVATAR_COLOR_KEYS=Object.keys(AVATAR_COLORS);
const GUEST_AVATAR_COLOR={c:'#6e94a0',l:'#b7d4dd',d:'#3d5e69'};

const SHA256_K=new Uint32Array([
  0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
  0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
  0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
  0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
  0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
  0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
  0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
  0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
]);

function utf8Bytes(str){
  if(typeof TextEncoder!=='undefined')return new TextEncoder().encode(str);
  const out=[];
  for(let i=0;i<str.length;i++){
    let c=str.charCodeAt(i);
    if(c<0x80)out.push(c);
    else if(c<0x800)out.push(0xc0|(c>>6),0x80|(c&0x3f));
    else if(c>=0xd800&&c<=0xdbff&&i+1<str.length){
      const c2=str.charCodeAt(++i);
      const cp=0x10000+(((c&0x3ff)<<10)|(c2&0x3ff));
      out.push(0xf0|(cp>>18),0x80|((cp>>12)&0x3f),0x80|((cp>>6)&0x3f),0x80|(cp&0x3f));
    }else out.push(0xe0|(c>>12),0x80|((c>>6)&0x3f),0x80|(c&0x3f));
  }
  return new Uint8Array(out);
}

/* Reines JS SHA-256 (funktioniert auch unter file:// und lokalem HTTP ohne crypto.subtle) */
function sha256Hex(str){
  const bytes=utf8Bytes(String(str||''));
  const bitLen=bytes.length*8;
  const padLen=((bytes.length+9+63)>>6)<<6;
  const buf=new Uint8Array(padLen);
  buf.set(bytes);
  buf[bytes.length]=0x80;
  const view=new DataView(buf.buffer);
  view.setUint32(padLen-8,Math.floor(bitLen/0x100000000),false);
  view.setUint32(padLen-4,bitLen>>>0,false);

  const H=new Uint32Array([
    0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,
    0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19
  ]);
  const w=new Uint32Array(64);
  const rotr=(v,n)=>(v>>>n)|(v<<(32-n));

  for(let off=0;off<padLen;off+=64){
    for(let i=0;i<16;i++)w[i]=view.getUint32(off+i*4,false);
    for(let i=16;i<64;i++){
      const s0=rotr(w[i-15],7)^rotr(w[i-15],18)^(w[i-15]>>>3);
      const s1=rotr(w[i-2],17)^rotr(w[i-2],19)^(w[i-2]>>>10);
      w[i]=(w[i-16]+s0+w[i-7]+s1)>>>0;
    }
    let a=H[0],b=H[1],c=H[2],d=H[3],e=H[4],f=H[5],g=H[6],h=H[7];
    for(let i=0;i<64;i++){
      const S1=rotr(e,6)^rotr(e,11)^rotr(e,25);
      const ch=(e&f)^((~e)&g);
      const t1=(h+S1+ch+SHA256_K[i]+w[i])>>>0;
      const S0=rotr(a,2)^rotr(a,13)^rotr(a,22);
      const maj=(a&b)^(a&c)^(b&c);
      const t2=(S0+maj)>>>0;
      h=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b;b=a;a=(t1+t2)>>>0;
    }
    H[0]=(H[0]+a)>>>0;H[1]=(H[1]+b)>>>0;H[2]=(H[2]+c)>>>0;H[3]=(H[3]+d)>>>0;
    H[4]=(H[4]+e)>>>0;H[5]=(H[5]+f)>>>0;H[6]=(H[6]+g)>>>0;H[7]=(H[7]+h)>>>0;
  }
  let hex='';
  for(let i=0;i<8;i++)hex+=H[i].toString(16).padStart(8,'0');
  return hex;
}

function accountUsernameKey(cleanName){
  return sha256Hex(String(cleanName||'').toLowerCase()).slice(0,32);
}

function accountEmailForName(cleanName){
  return`u.${accountUsernameKey(cleanName)}@${ACCT_EMAIL_DOMAIN}`;
}

function validAvatarColor(key){
  return Object.prototype.hasOwnProperty.call(AVATAR_COLORS,key)?key:'';
}

function defaultAvatarColor(key){
  const n=parseInt(String(key||'0').slice(0,8),16);
  const idx=Number.isFinite(n)?(n>>>0)%AVATAR_COLOR_KEYS.length:0;
  return AVATAR_COLOR_KEYS[idx];
}

function svgEl(tag,attrs){
  const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
  if(attrs)for(const k in attrs)el.setAttribute(k,String(attrs[k]));
  return el;
}

function renderKlecksAvatar(container,colorKey,size=38){
  if(!container)return;
  const col=colorKey==='guest'?GUEST_AVATAR_COLOR:AVATAR_COLORS[validAvatarColor(colorKey)||'coral'];
  container.textContent='';
  const svg=svgEl('svg',{viewBox:'0 0 44 44',width:size,height:size,'aria-hidden':'true'});
  svg.append(
    svgEl('circle',{cx:22,cy:22,r:21,fill:'#0f3c4c'}),
    svgEl('path',{
      d:'M7 33 C6 20 12 10 22 10 C32 10 38 20 37 33 Q22 36 7 33 Z',
      fill:col.c,
      stroke:col.d,
      'stroke-width':2,
      'stroke-linejoin':'round'
    }),
    svgEl('ellipse',{cx:15.5,cy:16,rx:2.3,ry:4.2,transform:'rotate(24 15.5 16)',fill:col.l,opacity:.78}),
    svgEl('ellipse',{cx:17.5,cy:22,rx:3.4,ry:4.4,fill:'#ffffff'}),
    svgEl('ellipse',{cx:26.5,cy:22,rx:3.4,ry:4.4,fill:'#ffffff'}),
    svgEl('circle',{cx:18.2,cy:22.4,r:1.8,fill:'#0b2530'}),
    svgEl('circle',{cx:27.2,cy:22.4,r:1.8,fill:'#0b2530'}),
    svgEl('path',{d:'M18.5 28.5 Q22 31.3 25.5 28.5',fill:'none',stroke:'#0b2530','stroke-width':1.8,'stroke-linecap':'round'})
  );
  if(colorKey!=='guest'&&typeof canUseSkins==='function'&&canUseSkins()&&typeof resolvedCharSkin==='function'&&typeof appendAvatarCharCosmeticSvg==='function'){
    appendAvatarCharCosmeticSvg(svg,resolvedCharSkin());
  }
  container.appendChild(svg);
}

let accountUser=null;
let accountAuthBound=false;
let accountAuthSuppress=false;
let accountBusy=false;
let authTab='login';
let reopenNameAfterAuth=false;
let accountLastFocus=null;
let profileLastFocus=null;
const awardedXpMatchIds=new Set();
let lastOverlayXp=null;

function isAccountSignedIn(){
  return Boolean(accountUser&&accountUser.uid);
}

function sanitizeXp(val){
  if(val===null||val===undefined||val==='')return null;
  const n=Number(val);
  if(!Number.isFinite(n)||n<0)return null;
  return Math.min(ACCT_XP_MAX,Math.floor(n));
}

function xpNeededForLevel(level){
  const lvl=Math.max(1,Math.floor(Number(level)||1));
  const base=typeof CFG!=='undefined'&&CFG&&CFG.xp&&Number.isFinite(CFG.xp.levelBase)?CFG.xp.levelBase:100;
  const step=typeof CFG!=='undefined'&&CFG&&CFG.xp&&Number.isFinite(CFG.xp.levelStep)?CFG.xp.levelStep:50;
  return Math.max(1,Math.round(base+(lvl-1)*step));
}

function getLevelProgress(totalXp){
  const xp=sanitizeXp(totalXp)||0;
  let level=1,rem=xp,needed=xpNeededForLevel(1);
  while(rem>=needed&&level<999){
    rem-=needed;
    level++;
    needed=xpNeededForLevel(level);
  }
  const pct=Math.max(0,Math.min(100,Math.round((rem/needed)*1000)/10));
  return{level,currentXp:rem,neededXp:needed,totalXp:xp,pct};
}

function readAccountXpCache(uid){
  if(!uid)return null;
  try{
    const raw=localStorage.getItem(ACCT_XP_CACHE_KEY);
    if(!raw)return null;
    const all=JSON.parse(raw);
    return all&&typeof all==='object'?sanitizeXp(all[uid]):null;
  }catch(e){return null}
}

function writeAccountXpCache(uid,xp){
  const clean=sanitizeXp(xp);
  if(!uid||clean===null)return;
  try{
    let all={};
    const raw=localStorage.getItem(ACCT_XP_CACHE_KEY);
    if(raw){
      const parsed=JSON.parse(raw);
      if(parsed&&typeof parsed==='object'&&!Array.isArray(parsed))all=parsed;
    }
    all[uid]=clean;
    localStorage.setItem(ACCT_XP_CACHE_KEY,JSON.stringify(all));
  }catch(e){}
}

function readStoredAccountHint(){
  try{
    const raw=localStorage.getItem(ACCT_HINT_KEY);
    if(!raw)return null;
    const d=JSON.parse(raw);
    if(!d||typeof d!=='object')return null;
    const nm=validatePlayerName(d.username);
    if(!nm.ok)return null;
    const col=validAvatarColor(d.avatarColor)||defaultAvatarColor(accountUsernameKey(nm.name));
    const xp=sanitizeXp(d.xp)||0;
    return{username:nm.name,avatarColor:col,xp};
  }catch(e){return null}
}

function hasStoredAccountHint(){
  return Boolean(readStoredAccountHint());
}

function saveAccountHint(user){
  if(!user||!user.username)return;
  try{
    localStorage.setItem(ACCT_HINT_KEY,JSON.stringify({
      username:user.username,
      avatarColor:validAvatarColor(user.avatarColor)||'coral',
      xp:sanitizeXp(user.xp)||0
    }));
  }catch(e){}
}

function readAccountSkinCache(uid){
  if(!uid)return null;
  try{
    const raw=localStorage.getItem(ACCT_SKINS_CACHE_KEY);
    if(!raw)return null;
    const all=JSON.parse(raw);
    const d=all&&typeof all==='object'?all[uid]:null;
    if(!d||typeof d!=='object')return null;
    const mapSkin=typeof sanitizeMapSkinPref==='function'?(sanitizeMapSkinPref(d.mapSkin)||'auto'):'auto';
    const ballSkin=typeof sanitizeBallSkinPref==='function'?(sanitizeBallSkinPref(d.ballSkin)||'auto'):'auto';
    const charSkin=typeof sanitizeCharSkinPref==='function'?(sanitizeCharSkinPref(d.charSkin)||'auto'):'auto';
    const charSkin2=typeof sanitizeCharSkinPref==='function'?(sanitizeCharSkinPref(d.charSkin2)||'auto'):'auto';
    const trailSkin=typeof sanitizeTrailSkinPref==='function'?(sanitizeTrailSkinPref(d.trailSkin)||'none'):'none';
    return{mapSkin,ballSkin,charSkin,charSkin2,trailSkin};
  }catch(e){return null}
}

function writeAccountSkinCache(uid,skins){
  if(!uid||!skins)return;
  try{
    let all={};
    const raw=localStorage.getItem(ACCT_SKINS_CACHE_KEY);
    if(raw){
      const parsed=JSON.parse(raw);
      if(parsed&&typeof parsed==='object'&&!Array.isArray(parsed))all=parsed;
    }
    all[uid]={
      mapSkin:(typeof sanitizeMapSkinPref==='function'&&sanitizeMapSkinPref(skins.mapSkin))||'auto',
      ballSkin:(typeof sanitizeBallSkinPref==='function'&&sanitizeBallSkinPref(skins.ballSkin))||'auto',
      charSkin:(typeof sanitizeCharSkinPref==='function'&&sanitizeCharSkinPref(skins.charSkin))||'auto',
      charSkin2:(typeof sanitizeCharSkinPref==='function'&&sanitizeCharSkinPref(skins.charSkin2))||'auto',
      trailSkin:(typeof sanitizeTrailSkinPref==='function'&&sanitizeTrailSkinPref(skins.trailSkin))||'none'
    };
    localStorage.setItem(ACCT_SKINS_CACHE_KEY,JSON.stringify(all));
  }catch(e){}
}

function clearAccountHint(){
  try{localStorage.removeItem(ACCT_HINT_KEY)}catch(e){}
}

function getHeaderAvatarState(){
  if(isAccountSignedIn())return{signedIn:true,username:accountUser.username,avatarColor:accountUser.avatarColor,xp:sanitizeXp(accountUser.xp)||0,pending:false};
  const hint=readStoredAccountHint();
  if(hint)return{signedIn:true,username:hint.username,avatarColor:hint.avatarColor,xp:sanitizeXp(hint.xp)||0,pending:true};
  return{signedIn:false,username:'',avatarColor:'coral',xp:0,pending:false};
}

function renderXpBarElements({lvlEl,valEl,barEl,fillEl},prog){
  if(lvlEl)lvlEl.textContent=`Level ${prog.level}`;
  if(valEl)valEl.textContent=`${prog.currentXp} / ${prog.neededXp} XP`;
  if(barEl){
    barEl.setAttribute('aria-valuemax',String(prog.neededXp));
    barEl.setAttribute('aria-valuenow',String(prog.currentXp));
    barEl.setAttribute('aria-valuetext',`Level ${prog.level}, ${prog.currentXp} von ${prog.neededXp} XP`);
  }
  if(fillEl)fillEl.style.width=`${prog.pct}%`;
}

function isAvatarMenuOpen(){
  const m=$('avatarMenu');
  return Boolean(m&&!m.hidden);
}

function renderAvatarMenu(){
  const av=$('menuAvatar'),nm=$('menuName'),badge=$('menuBadge'),xpBox=$('menuXpBox');
  const mProf=$('menuProfile'),mLogin=$('menuLogin'),mReg=$('menuRegister'),mLogout=$('menuLogout');
  const st=getHeaderAvatarState();
  if(av)renderKlecksAvatar(av,st.signedIn?st.avatarColor:'guest',38);
  if(nm)nm.textContent=st.signedIn?st.username:(playerName||'Gast');
  if(badge){
    badge.textContent=st.signedIn?'Angemeldet':'Gastmodus';
    badge.classList.toggle('is-guest',!st.signedIn);
  }
  if(xpBox){
    xpBox.hidden=!st.signedIn;
    if(st.signedIn){
      renderXpBarElements({
        lvlEl:$('menuXpLvl'),
        valEl:$('menuXpVal'),
        barEl:$('menuXpBar'),
        fillEl:$('menuXpFill')
      },getLevelProgress(st.xp));
    }
  }
  if(mProf)mProf.hidden=!st.signedIn;
  if(mLogout)mLogout.hidden=!st.signedIn;
  if(mLogin)mLogin.hidden=st.signedIn;
  if(mReg)mReg.hidden=st.signedIn;
}

function openAvatarMenu(){
  const m=$('avatarMenu'),btn=$('bAvatar');
  if(!m||!btn)return;
  renderAvatarMenu();
  m.hidden=false;
  btn.setAttribute('aria-expanded','true');
  btn.classList.add('open');
}

function closeAvatarMenu({restoreFocus=false}={}){
  const m=$('avatarMenu'),btn=$('bAvatar');
  if(!m||m.hidden)return;
  m.hidden=true;
  if(btn){
    btn.setAttribute('aria-expanded','false');
    btn.classList.remove('open');
    if(restoreFocus)btn.focus();
  }
}

function toggleAvatarMenu(){
  if(isAvatarMenuOpen())closeAvatarMenu();
  else openAvatarMenu();
}

function renderAccountUI(){
  const guest=$('acctGuest'),avatarBtn=$('bAvatar'),avatarPic=$('avatarPic'),avatarLvl=$('avatarLvl');
  if(!guest||!avatarBtn)return;
  const picTarget=avatarPic||avatarBtn;
  const st=getHeaderAvatarState();
  avatarBtn.hidden=false;
  if(st.signedIn){
    const prog=getLevelProgress(st.xp);
    guest.hidden=true;
    avatarBtn.classList.remove('is-guest');
    renderKlecksAvatar(picTarget,st.avatarColor,38);
    if(avatarLvl){
      avatarLvl.hidden=false;
      avatarLvl.textContent=`Lvl ${prog.level}`;
    }
    const label=`Menü: ${st.username} (Level ${prog.level})`;
    avatarBtn.setAttribute('aria-label',label);
    avatarBtn.title=label;
  }else{
    guest.hidden=false;
    avatarBtn.classList.add('is-guest');
    renderKlecksAvatar(picTarget,'guest',38);
    if(avatarLvl)avatarLvl.hidden=true;
    const label=playerName?`Menü: ${playerName}`:'Menü & Einstellungen';
    avatarBtn.setAttribute('aria-label',label);
    avatarBtn.title=label;
  }
  renderAvatarMenu();
}

function renderOverlayXp(){
  const box=$('ovXp'),gainEl=$('ovXpGain'),subEl=$('ovXpSub'),unlockEl=$('ovXpUnlock');
  if(!box||!gainEl||!subEl)return;
  const ov=$('ov');
  const canShow=Boolean(lastOverlayXp&&isAccountSignedIn()&&typeof state!=='undefined'&&state==='over'&&ov&&!ov.hidden);
  if(!canShow){
    box.hidden=true;
    box.classList.remove('is-lvlup');
    if(unlockEl){unlockEl.hidden=true;unlockEl.textContent=''}
    return;
  }
  gainEl.textContent=`+${lastOverlayXp.gained} XP`;
  subEl.textContent=lastOverlayXp.leveledUp
    ?`Level ${lastOverlayXp.level} erreicht! · ${lastOverlayXp.currentXp} / ${lastOverlayXp.neededXp} XP`
    :`Level ${lastOverlayXp.level} · ${lastOverlayXp.currentXp} / ${lastOverlayXp.neededXp} XP`;
  if(unlockEl){
    const labels=Array.isArray(lastOverlayXp.unlockedLabels)?lastOverlayXp.unlockedLabels:[];
    if(lastOverlayXp.leveledUp&&labels.length){
      unlockEl.textContent=`Neu freigeschaltet: ${labels.join(', ')}`;
      unlockEl.hidden=false;
    }else{
      unlockEl.hidden=true;
      unlockEl.textContent='';
    }
  }
  box.classList.toggle('is-lvlup',Boolean(lastOverlayXp.leveledUp));
  box.hidden=false;
}

function showMatchXpInOverlay(){
  renderOverlayXp();
}

function hideMatchXpInOverlay(){
  const box=$('ovXp'),unlockEl=$('ovXpUnlock');
  if(box){
    box.hidden=true;
    box.classList.remove('is-lvlup');
  }
  if(unlockEl){unlockEl.hidden=true;unlockEl.textContent=''}
}

function syncSettingsNameAccountState(){
  const inp=$('setNameInput'),btn=$('setNameSave'),hint=$('nameSetHint'),msg=$('setNameMsg');
  if(!inp||!btn)return;
  const signedIn=isAccountSignedIn();
  inp.disabled=signedIn;
  btn.disabled=signedIn;
  if(signedIn){
    inp.value=accountUser.username;
    if(hint)hint.textContent='Fest über Konto verknüpft';
    if(msg&&!msg.textContent)msg.textContent='';
  }else{
    if(hint)hint.textContent='Max. 16 Zeichen · nicht „AI“';
  }
}

function applySignedInAccount(user,profile){
  const rawName=(profile&&profile.username)||user.displayName||playerName||'Spieler';
  const cleanName=sanitizeRemoteName(rawName)||'Spieler';
  const key=(profile&&typeof profile.usernameKey==='string'&&/^[0-9a-f]{32}$/.test(profile.usernameKey))
    ?profile.usernameKey
    :accountUsernameKey(cleanName);
  const avatarColor=validAvatarColor(profile&&profile.avatarColor)||defaultAvatarColor(key);
  const cached=readAccountSkinCache(user.uid);
  const mapSkin=(typeof sanitizeMapSkinPref==='function'&&(sanitizeMapSkinPref(profile&&profile.mapSkin)||sanitizeMapSkinPref(cached&&cached.mapSkin)))||'auto';
  const ballSkin=(typeof sanitizeBallSkinPref==='function'&&(sanitizeBallSkinPref(profile&&profile.ballSkin)||sanitizeBallSkinPref(cached&&cached.ballSkin)))||'auto';
  const charSkin=(typeof sanitizeCharSkinPref==='function'&&(sanitizeCharSkinPref(profile&&profile.charSkin)||sanitizeCharSkinPref(cached&&cached.charSkin)))||'auto';
  const charSkin2=(typeof sanitizeCharSkinPref==='function'&&(sanitizeCharSkinPref(profile&&profile.charSkin2)||sanitizeCharSkinPref(cached&&cached.charSkin2)))||'auto';
  const trailSkin=(typeof sanitizeTrailSkinPref==='function'&&(sanitizeTrailSkinPref(profile&&profile.trailSkin)||sanitizeTrailSkinPref(cached&&cached.trailSkin)))||'none';
  const profileXp=profile&&profile.xp!==undefined?sanitizeXp(profile.xp):null;
  const cachedXp=readAccountXpCache(user.uid);
  const xp=profileXp!==null?profileXp:(profile?0:(cachedXp!==null?cachedXp:0));

  accountUser={uid:user.uid,username:cleanName,usernameKey:key,avatarColor,mapSkin,ballSkin,charSkin,charSkin2,trailSkin,xp};
  reopenNameAfterAuth=false;
  saveAccountHint(accountUser);
  writeAccountSkinCache(user.uid,{mapSkin,ballSkin,charSkin,charSkin2,trailSkin});
  writeAccountXpCache(user.uid,xp);
  if(typeof applyAccountSkins==='function')applyAccountSkins({mapSkin,ballSkin,charSkin,charSkin2,trailSkin});
  if(typeof syncLeaderboardAuthState==='function')syncLeaderboardAuthState(user.uid);
  if(typeof setPlayerName==='function')setPlayerName(cleanName,{fromAccount:true});
  if(typeof closeNameModal==='function'&&$('nameModal')&&!$('nameModal').hidden)closeNameModal();
  renderAccountUI();
  syncSettingsNameAccountState();
  if(isProfileModalOpen())renderProfileModal();
}

async function persistUserProfileDocs(db,uid,username,usernameKey,avatarColor,createNameClaim){
  try{
    const userRef=db.collection('users').doc(uid);
    const snap=await userRef.get();
    if(!snap.exists){
      const now=firebase.firestore.FieldValue.serverTimestamp();
      await userRef.set({
        username,
        usernameKey,
        avatarColor,
        xp:0,
        createdAt:now,
        updatedAt:now
      });
    }
    if(createNameClaim){
      try{
        await db.collection('usernames').doc(usernameKey).set({
          uid,
          username,
          createdAt:firebase.firestore.FieldValue.serverTimestamp()
        });
      }catch(err){
        if(!err||err.code!=='permission-denied')throw err;
      }
    }
  }catch(err){
    const code=err&&err.code?`[${err.code}] `:'';
    console.warn(`Konto: Profildaten konnten nicht in Firestore gespeichert werden. ${code}${err&&err.message?err.message:''}`.trim());
  }
}

async function handleSignedInFirebaseUser(user){
  if(!user||user.isAnonymous||accountAuthSuppress)return;
  try{
    const {db}=await ensureAppAndDb();
    let profile=null;
    try{
      const snap=await db.collection('users').doc(user.uid).get();
      if(snap.exists)profile=snap.data();
    }catch(err){
      console.warn('Konto: Profil konnte nicht aus Firestore geladen werden.',err&&err.message?err.message:err);
    }
    if(accountAuthSuppress)return;
    applySignedInAccount(user,profile);
  }catch(err){
    console.warn('Konto: Sitzung konnte nicht synchronisiert werden.',err&&err.message?err.message:err);
  }
}

function bindAccountAuthListener(auth){
  if(!auth||accountAuthBound)return;
  accountAuthBound=true;
  auth.onAuthStateChanged(user=>{
    if(accountAuthSuppress)return;
    if(user&&!user.isAnonymous){
      handleSignedInFirebaseUser(user);
      return;
    }
    accountUser=null;
    awardedXpMatchIds.clear();
    lastOverlayXp=null;
    hideMatchXpInOverlay();
    clearAccountHint();
    if(typeof clearAccountSkins==='function')clearAccountSkins();
    if(typeof syncLeaderboardAuthState==='function')syncLeaderboardAuthState(user?user.uid:'');
    renderAccountUI();
    syncSettingsNameAccountState();
    if(isProfileModalOpen())closeProfileModal();
  });
}

async function initAccountAuth(){
  renderAccountUI();
  syncSettingsNameAccountState();
  if(typeof isFirebaseConfigured!=='function'||!isFirebaseConfigured())return;
  try{
    const {auth}=await ensureAppAndDb();
    await waitForAuthHydration(auth);
    const cur=auth.currentUser;
    if(cur&&!cur.isAnonymous)await handleSignedInFirebaseUser(cur);
    else{
      accountUser=null;
      clearAccountHint();
      if(typeof clearAccountSkins==='function')clearAccountSkins();
      renderAccountUI();
      syncSettingsNameAccountState();
    }
  }catch(err){
    console.warn('Konto: Initialisierung übersprungen.',err&&err.message?err.message:err);
  }
}

function describeAuthError(err){
  const code=err&&err.code?String(err.code):'';
  const msg=err&&err.message?String(err.message):'';
  if(msg==='firebase-unconfigured')return'Konto-Funktion benötigt eine aktive Firebase-Konfiguration (über Webserver starten, siehe README).';
  if(code==='auth/email-already-in-use'||code==='auth/credential-already-in-use')return'Dieser Spielername ist bereits vergeben.';
  if(code==='auth/invalid-credential'||code==='auth/invalid-login-credentials'||code==='auth/user-not-found'||code==='auth/wrong-password'){
    return'Spielername oder Passwort ist falsch.';
  }
  if(code==='auth/weak-password')return'Das Passwort muss mindestens 6 Zeichen lang sein.';
  if(code==='auth/too-many-requests')return'Zu viele Versuche. Bitte kurz warten und erneut versuchen.';
  if(code==='auth/operation-not-allowed'||code==='auth/admin-restricted-operation'||code==='auth/configuration-not-found'){
    return'E-Mail/Passwort-Anmeldung ist in Firebase Authentication noch nicht aktiviert.';
  }
  if(code==='auth/unauthorized-domain')return'Diese Domain ist in Firebase Authentication nicht freigegeben.';
  if(code==='auth/operation-not-supported-in-this-environment'){
    return'Anmeldung in dieser Umgebung nicht unterstützt (bitte über Webserver/HTTPS öffnen).';
  }
  if(code==='auth/network-request-failed'||code==='unavailable'||msg.includes('Skript konnte nicht geladen werden')){
    return'Anmeldedienst gerade nicht erreichbar (offline?).';
  }
  return code?`Anmeldung fehlgeschlagen (${code}).`:'Anmeldung fehlgeschlagen.';
}

function matchesExistingGuestName(cleanName,guestName){
  const g=typeof guestName==='string'?guestName.trim().replace(/\s+/g,' '):'';
  return Boolean(g&&cleanName&&cleanName.toLowerCase()===g.toLowerCase());
}

async function shouldReuseAnonymousUser(db,auth,cleanName,prevGuestName){
  if(!auth||!auth.currentUser||!auth.currentUser.isAnonymous)return false;
  if(matchesExistingGuestName(cleanName,prevGuestName))return true;
  if(db){
    try{
      const col=typeof lbCollectionName==='function'?lbCollectionName():'leaderboard_1v1';
      const snap=await db.collection(col).doc(auth.currentUser.uid).get();
      if(snap.exists){
        const d=snap.data();
        if(matchesExistingGuestName(cleanName,d&&d.name))return true;
      }
    }catch(e){}
    try{
      const statsCol=typeof PLAYER_STATS_COLLECTION==='string'?PLAYER_STATS_COLLECTION:'player_stats';
      const snap=await db.collection(statsCol).doc(auth.currentUser.uid).get();
      if(snap.exists){
        const d=snap.data();
        if(matchesExistingGuestName(cleanName,d&&d.name))return true;
      }
    }catch(e){}
  }
  return false;
}

async function registerAccount(rawName,pass,pass2){
  const nv=validatePlayerName(rawName);
  if(!nv.ok)return{ok:false,error:nv.error,field:'name'};
  if(typeof pass!=='string'||pass.length<6)return{ok:false,error:'Das Passwort muss mindestens 6 Zeichen lang sein.',field:'pass'};
  if(pass.length>128)return{ok:false,error:'Das Passwort darf höchstens 128 Zeichen lang sein.',field:'pass'};
  if(pass!==pass2)return{ok:false,error:'Die Passwörter stimmen nicht überein.',field:'pass2'};
  if(typeof isFirebaseConfigured!=='function'||!isFirebaseConfigured()){
    return{ok:false,error:describeAuthError(new Error('firebase-unconfigured'))};
  }

  const cleanName=nv.name;
  const prevGuestName=playerName;
  const key=accountUsernameKey(cleanName);
  const email=accountEmailForName(cleanName);
  const color=defaultAvatarColor(key);

  accountAuthSuppress=true;
  try{
    const {db,auth}=await ensureAppAndDb();
    await waitForAuthHydration(auth);
    let cred;
    const reuseAnon=await shouldReuseAnonymousUser(db,auth,cleanName,prevGuestName);
    if(reuseAnon){
      const credential=firebase.auth.EmailAuthProvider.credential(email,pass);
      cred=await auth.currentUser.linkWithCredential(credential);
    }else{
      cred=await auth.createUserWithEmailAndPassword(email,pass);
    }
    const user=(cred&&cred.user)||auth.currentUser;
    if(!user)throw new Error('Konto konnte nicht erstellt werden.');
    if(reuseAnon){
      try{await user.getIdToken(true)}catch(e){}
    }
    try{await user.updateProfile({displayName:cleanName})}catch(e){}
    await persistUserProfileDocs(db,user.uid,cleanName,key,color,true);
    applySignedInAccount(user,{username:cleanName,usernameKey:key,avatarColor:color});
    return{ok:true};
  }catch(err){
    return{ok:false,error:describeAuthError(err)};
  }finally{
    accountAuthSuppress=false;
  }
}

async function loginAccount(rawName,pass){
  const nv=validatePlayerName(rawName);
  if(!nv.ok)return{ok:false,error:nv.error,field:'name'};
  if(typeof pass!=='string'||!pass)return{ok:false,error:'Bitte gib dein Passwort ein.',field:'pass'};
  if(typeof isFirebaseConfigured!=='function'||!isFirebaseConfigured()){
    return{ok:false,error:describeAuthError(new Error('firebase-unconfigured'))};
  }

  const cleanName=nv.name;
  const key=accountUsernameKey(cleanName);
  const email=accountEmailForName(cleanName);

  accountAuthSuppress=true;
  try{
    const {db,auth}=await ensureAppAndDb();
    const cred=await auth.signInWithEmailAndPassword(email,pass);
    const user=(cred&&cred.user)||auth.currentUser;
    if(!user)throw new Error('Anmeldung fehlgeschlagen.');
    let profile=null;
    try{
      const snap=await db.collection('users').doc(user.uid).get();
      if(snap.exists)profile=snap.data();
    }catch(e){}
    if(!profile){
      const fallbackName=sanitizeRemoteName(user.displayName)||cleanName;
      const fallbackKey=accountUsernameKey(fallbackName);
      profile={username:fallbackName,usernameKey:fallbackKey,avatarColor:defaultAvatarColor(fallbackKey)};
      await persistUserProfileDocs(db,user.uid,profile.username,profile.usernameKey,profile.avatarColor,true);
    }
    applySignedInAccount(user,profile);
    return{ok:true};
  }catch(err){
    return{ok:false,error:describeAuthError(err)};
  }finally{
    accountAuthSuppress=false;
  }
}

async function logoutAccount(){
  if(accountBusy)return;
  setAccountBusy(true);
  try{
    if(typeof firebase!=='undefined'&&firebase.apps&&firebase.apps.length&&typeof firebase.auth==='function'){
      await firebase.auth().signOut();
    }
  }catch(err){
    console.warn('Konto: Abmelden fehlgeschlagen.',err&&err.message?err.message:err);
  }finally{
    accountUser=null;
    awardedXpMatchIds.clear();
    lastOverlayXp=null;
    hideMatchXpInOverlay();
    clearAccountHint();
    if(typeof clearAccountSkins==='function')clearAccountSkins();
    if(typeof syncLeaderboardAuthState==='function')syncLeaderboardAuthState('');
    renderAccountUI();
    syncSettingsNameAccountState();
    setAccountBusy(false);
    closeProfileModal();
  }
}

async function saveSignedInAccountSkins(skins){
  if(!isAccountSignedIn())return;
  const mapSkin=(typeof sanitizeMapSkinPref==='function'&&sanitizeMapSkinPref(skins&&skins.mapSkin))||'auto';
  const ballSkin=(typeof sanitizeBallSkinPref==='function'&&sanitizeBallSkinPref(skins&&skins.ballSkin))||'auto';
  const charSkin=(typeof sanitizeCharSkinPref==='function'&&sanitizeCharSkinPref(skins&&skins.charSkin))||'auto';
  const charSkin2=(typeof sanitizeCharSkinPref==='function'&&sanitizeCharSkinPref(skins&&skins.charSkin2))||'auto';
  const trailSkin=(typeof sanitizeTrailSkinPref==='function'&&sanitizeTrailSkinPref(skins&&skins.trailSkin))||'none';
  accountUser.mapSkin=mapSkin;
  accountUser.ballSkin=ballSkin;
  accountUser.charSkin=charSkin;
  accountUser.charSkin2=charSkin2;
  accountUser.trailSkin=trailSkin;
  writeAccountSkinCache(accountUser.uid,{mapSkin,ballSkin,charSkin,charSkin2,trailSkin});
  if(typeof isFirebaseConfigured!=='function'||!isFirebaseConfigured())return;
  try{
    const {db}=await ensureAppAndDb();
    const ref=db.collection('users').doc(accountUser.uid);
    const snap=await ref.get();
    const now=firebase.firestore.FieldValue.serverTimestamp();
    if(snap.exists){
      await ref.update({mapSkin,ballSkin,charSkin,charSkin2,trailSkin,updatedAt:now});
    }else{
      await ref.set({
        username:accountUser.username,
        usernameKey:accountUser.usernameKey,
        avatarColor:accountUser.avatarColor,
        mapSkin,
        ballSkin,
        charSkin,
        charSkin2,
        trailSkin,
        xp:0,
        createdAt:now,
        updatedAt:now
      });
    }
  }catch(err){
    console.warn('Konto: Skins konnten nicht in Firestore gespeichert werden.',err&&err.message?err.message:err);
  }
}

async function updateAccountAvatarColor(colorKey){
  const cleanColor=validAvatarColor(colorKey);
  if(!cleanColor||!isAccountSignedIn())return;
  accountUser.avatarColor=cleanColor;
  saveAccountHint(accountUser);
  renderAccountUI();
  renderProfileModal();
  const msg=$('profMsg');
  if(msg)msg.textContent='';
  try{
    const {db}=await ensureAppAndDb();
    const ref=db.collection('users').doc(accountUser.uid);
    const snap=await ref.get();
    const now=firebase.firestore.FieldValue.serverTimestamp();
    if(snap.exists){
      await ref.update({avatarColor:cleanColor,updatedAt:now});
    }else{
      await ref.set({
        username:accountUser.username,
        usernameKey:accountUser.usernameKey,
        avatarColor:cleanColor,
        xp:0,
        createdAt:now,
        updatedAt:now
      });
    }
    if(msg)msg.textContent='Avatar-Farbe gespeichert.';
  }catch(err){
    console.warn('Konto: Avatar-Farbe konnte nicht synchronisiert werden.',err&&err.message?err.message:err);
  }
}

async function awardMatchXp({modeType,winnerSide,matchId}={}){
  if(!isAccountSignedIn())return null;
  if(modeType!=='local'&&modeType!=='online_1v1'&&modeType!=='online_2v2')return null;
  let won=false;
  if(modeType==='local'){
    won=winnerSide===0;
  }else{
    const ms=typeof mySide==='function'?mySide():-1;
    if(ms!==0&&ms!==1)return null;
    won=winnerSide===ms;
  }
  const cleanMatchId=typeof sanitizeTrackMatchId==='function'
    ?sanitizeTrackMatchId(matchId)
    :(String(matchId||'').replace(/[^a-zA-Z0-9_-]/g,'').slice(0,64)||`m-${Date.now().toString(36)}`);
  const targetUid=accountUser.uid;
  const dedupKey=`${targetUid}:${cleanMatchId}`;
  if(awardedXpMatchIds.has(dedupKey))return null;
  awardedXpMatchIds.add(dedupKey);

  const rawWin=typeof CFG!=='undefined'&&CFG&&CFG.xp&&Number.isFinite(CFG.xp.win)?CFG.xp.win:10;
  const rawLoss=typeof CFG!=='undefined'&&CFG&&CFG.xp&&Number.isFinite(CFG.xp.loss)?CFG.xp.loss:4;
  const gain=Math.max(1,Math.min(200,Math.round(won?rawWin:rawLoss)));

  const beforeXp=sanitizeXp(accountUser.xp)||0;
  const beforeProg=getLevelProgress(beforeXp);
  const optimisticXp=Math.min(ACCT_XP_MAX,beforeXp+gain);
  const afterProg=getLevelProgress(optimisticXp);

  accountUser.xp=optimisticXp;
  saveAccountHint(accountUser);
  writeAccountXpCache(targetUid,optimisticXp);
  const unlockedLabels=afterProg.level>beforeProg.level&&typeof getRewardsUnlockedBetween==='function'
    ?getRewardsUnlockedBetween(beforeProg.level,afterProg.level).map(r=>r.label)
    :[];
  lastOverlayXp={
    gained:gain,
    leveledUp:afterProg.level>beforeProg.level,
    level:afterProg.level,
    currentXp:afterProg.currentXp,
    neededXp:afterProg.neededXp,
    unlockedLabels,
    matchId:cleanMatchId
  };
  renderAccountUI();
  if(typeof renderSkinsUI==='function')renderSkinsUI();
  if(isProfileModalOpen())renderProfileModal();
  renderOverlayXp();
  if(afterProg.level>beforeProg.level){
    const lvlEl=$('avatarLvl');
    if(lvlEl){lvlEl.classList.remove('lvl-up');void lvlEl.offsetWidth;lvlEl.classList.add('lvl-up')}
  }

  if(typeof isFirebaseConfigured!=='function'||!isFirebaseConfigured())return afterProg;
  try{
    const {db,auth}=await ensureAppAndDb();
    const cur=auth&&auth.currentUser;
    if(!cur||cur.isAnonymous||cur.uid!==targetUid)return afterProg;
    const ref=db.collection('users').doc(targetUid);
    const preSnap=await ref.get();
    if(!preSnap.exists){
      await persistUserProfileDocs(db,targetUid,accountUser.username,accountUser.usernameKey,accountUser.avatarColor,true);
    }
    let committedXp=optimisticXp;
    await db.runTransaction(async tx=>{
      const snap=await tx.get(ref);
      if(!snap.exists)return;
      const prev=snap.data()||{};
      const prevXp=sanitizeXp(prev.xp)||0;
      if(prev.lastXpMatchId===cleanMatchId){
        committedXp=prevXp;
        return;
      }
      const nextXp=Math.min(ACCT_XP_MAX,prevXp+gain);
      tx.update(ref,{
        xp:nextXp,
        lastXpMatchId:cleanMatchId,
        updatedAt:firebase.firestore.FieldValue.serverTimestamp()
      });
      committedXp=nextXp;
    });
    if(isAccountSignedIn()&&accountUser.uid===targetUid){
      accountUser.xp=committedXp;
      saveAccountHint(accountUser);
      writeAccountXpCache(targetUid,committedXp);
      const syncedProg=getLevelProgress(committedXp);
      if(lastOverlayXp&&lastOverlayXp.matchId===cleanMatchId){
        lastOverlayXp.leveledUp=syncedProg.level>beforeProg.level;
        lastOverlayXp.level=syncedProg.level;
        lastOverlayXp.currentXp=syncedProg.currentXp;
        lastOverlayXp.neededXp=syncedProg.neededXp;
        lastOverlayXp.unlockedLabels=syncedProg.level>beforeProg.level&&typeof getRewardsUnlockedBetween==='function'
          ?getRewardsUnlockedBetween(beforeProg.level,syncedProg.level).map(r=>r.label)
          :[];
      }
      renderAccountUI();
      if(typeof renderSkinsUI==='function')renderSkinsUI();
      if(isProfileModalOpen())renderProfileModal();
      renderOverlayXp();
      return syncedProg;
    }
  }catch(err){
    console.warn('Konto: XP konnten nicht in Firestore gespeichert werden.',err&&err.message?err.message:err);
  }
  return afterProg;
}

function setAccountBusy(busy){
  accountBusy=Boolean(busy);
  const submit=$('authSubmit'),logout=$('bLogout');
  if(submit){
    submit.disabled=accountBusy;
    submit.textContent=accountBusy
      ?(authTab==='register'?'Erstelle Konto …':'Melde an …')
      :(authTab==='register'?'Konto erstellen':'Anmelden');
  }
  if(logout)logout.disabled=accountBusy;
}

function isAuthModalOpen(){
  const m=$('authModal');
  return Boolean(m&&!m.hidden);
}

function isProfileModalOpen(){
  const m=$('profileModal');
  return Boolean(m&&!m.hidden);
}

function syncAuthReuseNote(){
  const note=$('authReuseNote'),nameIn=$('authNameInput');
  if(!note)return;
  if(authTab!=='register'||isAccountSignedIn()||!playerName){
    note.hidden=true;
    note.textContent='';
    return;
  }
  const typed=validatePlayerName(nameIn?nameIn.value:'');
  if(typed.ok&&matchesExistingGuestName(typed.name,playerName)){
    note.textContent=`Dein bisheriger Spieler „${playerName}“ (inkl. Bestenlisten-Stand) wird direkt in dieses Konto übernommen.`;
    note.hidden=false;
  }else{
    note.hidden=true;
    note.textContent='';
  }
}

function setAuthTab(tab){
  authTab=tab==='register'?'register':'login';
  const isReg=authTab==='register';
  const title=$('authModalT'),hint=$('authHint'),p2Wrap=$('authPass2Wrap'),p2=$('authPass2Input'),pass=$('authPassInput'),msg=$('authMsg');
  if(title)title.textContent=isReg?'Registrieren':'Anmelden';
  if(hint)hint.textContent=isReg
    ?'Optionales Konto mit eindeutigem Spielernamen und Passwort (für spätere Errungenschaften).'
    :'Melde dich mit deinem Spielernamen und Passwort an.';
  for(const b of document.querySelectorAll('#authModal [data-auth-tab]')){
    b.setAttribute('aria-pressed',b.dataset.authTab===authTab?'true':'false');
  }
  if(p2Wrap)p2Wrap.hidden=!isReg;
  if(p2){p2.required=isReg;if(!isReg)p2.value='';}
  if(pass)pass.setAttribute('autocomplete',isReg?'new-password':'current-password');
  if(msg)msg.textContent='';
  setAccountBusy(accountBusy);
  syncAuthReuseNote();
}

function openAuthModal(tab='login',{fromNameModal=false}={}){
  const m=$('authModal');
  if(!m)return;
  const active=document.activeElement,menu=$('avatarMenu');
  accountLastFocus=menu&&active&&menu.contains(active)?$('bAvatar'):active;
  closeAvatarMenu();
  if(typeof clearHeld==='function')clearHeld();
  if(typeof isSim==='function'&&isSim()&&(state==='play'||state==='dead')&&typeof togglePause==='function')togglePause();
  reopenNameAfterAuth=Boolean(fromNameModal);
  if(fromNameModal&&typeof closeNameModal==='function')closeNameModal();

  const nameIn=$('authNameInput'),passIn=$('authPassInput'),p2In=$('authPass2Input'),eye=$('authPassToggle');
  if(nameIn)nameIn.value=playerName||'';
  setAuthTab(tab);
  if(passIn){passIn.value='';passIn.type='password';}
  if(p2In){p2In.value='';p2In.type='password';}
  if(eye){eye.textContent='Zeigen';eye.setAttribute('aria-pressed','false');}
  setAccountBusy(false);
  m.hidden=false;
  if(nameIn&&!nameIn.value)nameIn.focus();
  else if(passIn)passIn.focus();
}

function closeAuthModal(){
  const m=$('authModal');
  if(!m||m.hidden)return;
  m.hidden=true;
  setAccountBusy(false);
  const msg=$('authMsg');
  if(msg)msg.textContent='';
  if(reopenNameAfterAuth&&!playerName&&!isAccountSignedIn()&&typeof openNameModal==='function'){
    reopenNameAfterAuth=false;
    openNameModal();
    return;
  }
  reopenNameAfterAuth=false;
  if(accountLastFocus&&typeof accountLastFocus.focus==='function'&&document.contains(accountLastFocus)){
    accountLastFocus.focus();
  }else if($('bLogin')&&!$('acctGuest').hidden)$('bLogin').focus();
}

function renderProfileModal(){
  const av=$('profAvatar'),nm=$('profName'),colors=$('profColors'),lvlBadge=$('profLvl');
  const st=getHeaderAvatarState();
  const prog=getLevelProgress(st.xp);
  if(av)renderKlecksAvatar(av,st.avatarColor,64);
  if(lvlBadge){
    lvlBadge.hidden=!st.signedIn;
    if(st.signedIn)lvlBadge.textContent=`Lvl ${prog.level}`;
  }
  if(nm)nm.textContent=st.username||playerName||'Spieler';
  renderXpBarElements({
    lvlEl:$('profXpLvl'),
    valEl:$('profXpVal'),
    barEl:$('profXpBar'),
    fillEl:$('profXpFill')
  },prog);
  const nextEl=$('profXpNext');
  if(nextEl){
    if(!st.signedIn){
      nextEl.hidden=true;
      nextEl.textContent='';
    }else if(typeof getNextLevelReward==='function'){
      const next=getNextLevelReward(prog.level);
      nextEl.textContent=next
        ?`Nächste Belohnung (Level ${next.level}): ${next.items.map(i=>i.label).join(' + ')}`
        :'Alle Level-Belohnungen (bis Level 10) freigeschaltet!';
      nextEl.hidden=false;
    }
  }
  if(colors){
    for(const b of colors.querySelectorAll('[data-avatar-color]')){
      b.setAttribute('aria-pressed',b.dataset.avatarColor===st.avatarColor?'true':'false');
    }
  }
}

function openProfileModal(){
  const m=$('profileModal');
  if(!m)return;
  const active=document.activeElement,menu=$('avatarMenu');
  const nextFocus=menu&&active&&menu.contains(active)?$('bAvatar'):active;
  closeAvatarMenu();
  if(!isAccountSignedIn()){
    if(hasStoredAccountHint()&&typeof isFirebaseConfigured==='function'&&isFirebaseConfigured()){
      initAccountAuth();
    }else{
      openAuthModal('login');
      return;
    }
  }
  if(typeof clearHeld==='function')clearHeld();
  if(typeof isSim==='function'&&isSim()&&(state==='play'||state==='dead')&&typeof togglePause==='function')togglePause();
  profileLastFocus=nextFocus;
  const msg=$('profMsg');
  if(msg)msg.textContent='';
  renderProfileModal();
  m.hidden=false;
  const closeBtn=$('profClose');
  if(closeBtn)closeBtn.focus();
}

function closeProfileModal(){
  const m=$('profileModal');
  if(!m||m.hidden)return;
  m.hidden=true;
  if(profileLastFocus&&typeof profileLastFocus.focus==='function'&&document.contains(profileLastFocus)){
    profileLastFocus.focus();
  }else if($('bAvatar')&&!$('bAvatar').hidden)$('bAvatar').focus();
}

function initAccountUI(){
  const bLogin=$('bLogin'),bReg=$('bRegister'),bAvatar=$('bAvatar');
  const mProf=$('menuProfile'),mSkins=$('menuSkins'),mSet=$('menuSettings'),mLogin=$('menuLogin'),mReg=$('menuRegister'),mLogout=$('menuLogout');
  const authModal=$('authModal'),authForm=$('authForm'),authClose=$('authClose');
  const authName=$('authNameInput'),authPass=$('authPassInput'),authPass2=$('authPass2Input'),authMsg=$('authMsg'),eye=$('authPassToggle');
  const profModal=$('profileModal'),profClose=$('profClose'),profDone=$('profDone'),bLogout=$('bLogout'),profColors=$('profColors');
  const nameToLogin=$('nameToLogin'),nameToReg=$('nameToReg');
  const skinToLogin=$('skinToLogin'),skinToReg=$('skinToReg');

  if(bLogin)bLogin.addEventListener('click',e=>{e.currentTarget.blur();closeAvatarMenu();if(typeof initAudio==='function')initAudio();openAuthModal('login')});
  if(bReg)bReg.addEventListener('click',e=>{e.currentTarget.blur();closeAvatarMenu();if(typeof initAudio==='function')initAudio();openAuthModal('register')});
  if(bAvatar)bAvatar.addEventListener('click',e=>{e.currentTarget.blur();if(typeof initAudio==='function')initAudio();toggleAvatarMenu()});

  if(mProf)mProf.addEventListener('click',()=>{if(typeof initAudio==='function')initAudio();openProfileModal()});
  if(mSkins)mSkins.addEventListener('click',()=>{closeAvatarMenu();if(typeof initAudio==='function')initAudio();if(typeof openSettingsModal==='function')openSettingsModal('skins')});
  if(mSet)mSet.addEventListener('click',()=>{closeAvatarMenu();if(typeof initAudio==='function')initAudio();if(typeof openSettingsModal==='function')openSettingsModal()});
  if(mLogin)mLogin.addEventListener('click',()=>{if(typeof initAudio==='function')initAudio();openAuthModal('login')});
  if(mReg)mReg.addEventListener('click',()=>{if(typeof initAudio==='function')initAudio();openAuthModal('register')});
  if(mLogout)mLogout.addEventListener('click',()=>{closeAvatarMenu();if(typeof initAudio==='function')initAudio();logoutAccount()});
  document.addEventListener('pointerdown',e=>{
    if(!isAvatarMenuOpen())return;
    const wrap=$('avatarWrap');
    if(wrap&&!wrap.contains(e.target))closeAvatarMenu();
  });

  if(nameToLogin)nameToLogin.addEventListener('click',()=>{if(typeof initAudio==='function')initAudio();openAuthModal('login',{fromNameModal:true})});
  if(nameToReg)nameToReg.addEventListener('click',()=>{if(typeof initAudio==='function')initAudio();openAuthModal('register',{fromNameModal:true})});
  if(skinToLogin)skinToLogin.addEventListener('click',()=>{if(typeof initAudio==='function')initAudio();if(typeof closeSettingsModal==='function')closeSettingsModal();openAuthModal('login')});
  if(skinToReg)skinToReg.addEventListener('click',()=>{if(typeof initAudio==='function')initAudio();if(typeof closeSettingsModal==='function')closeSettingsModal();openAuthModal('register')});

  if(authClose)authClose.addEventListener('click',closeAuthModal);
  if(authModal)authModal.addEventListener('click',e=>{if(e.target===authModal)closeAuthModal()});
  for(const b of document.querySelectorAll('#authModal [data-auth-tab]')){
    b.addEventListener('click',()=>{
      setAuthTab(b.dataset.authTab);
      if(authName)authName.focus();
    });
  }
  if(eye){
    eye.addEventListener('click',()=>{
      const show=authPass&&authPass.type==='password';
      if(authPass)authPass.type=show?'text':'password';
      if(authPass2)authPass2.type=show?'text':'password';
      eye.textContent=show?'Verbergen':'Zeigen';
      eye.setAttribute('aria-pressed',show?'true':'false');
    });
  }
  for(const inp of[authName,authPass,authPass2]){
    if(inp)inp.addEventListener('input',()=>{
      if(authMsg)authMsg.textContent='';
      if(inp===authName)syncAuthReuseNote();
    });
  }
  if(authForm){
    authForm.addEventListener('submit',async e=>{
      e.preventDefault();
      if(accountBusy)return;
      if(typeof initAudio==='function')initAudio();
      if(authMsg)authMsg.textContent='';
      setAccountBusy(true);
      const nm=authName?authName.value:'';
      const p1=authPass?authPass.value:'';
      const p2=authPass2?authPass2.value:'';
      const res=authTab==='register'
        ?await registerAccount(nm,p1,p2)
        :await loginAccount(nm,p1);
      setAccountBusy(false);
      if(res.ok){
        closeAuthModal();
        return;
      }
      if(authMsg)authMsg.textContent=res.error;
      if(res.field==='name'&&authName)authName.focus();
      else if(res.field==='pass'&&authPass)authPass.focus();
      else if(res.field==='pass2'&&authPass2)authPass2.focus();
    });
  }

  if(profColors){
    for(const key of AVATAR_COLOR_KEYS){
      const col=AVATAR_COLORS[key];
      const btn=document.createElement('button');
      btn.type='button';
      btn.className='prof-swatch';
      btn.dataset.avatarColor=key;
      btn.setAttribute('aria-label',col.label);
      btn.title=col.label;
      btn.style.setProperty('--sw',col.c);
      btn.style.setProperty('--sw-d',col.d);
      btn.addEventListener('click',()=>updateAccountAvatarColor(key));
      profColors.appendChild(btn);
    }
  }
  if(profClose)profClose.addEventListener('click',closeProfileModal);
  if(profDone)profDone.addEventListener('click',closeProfileModal);
  if(bLogout)bLogout.addEventListener('click',logoutAccount);
  if(profModal)profModal.addEventListener('click',e=>{if(e.target===profModal)closeProfileModal()});

  renderAccountUI();
}
initAccountUI();
