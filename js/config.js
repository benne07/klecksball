/* Klecksball – Konstanten, Spielfeldmaße und gemeinsamer Spielzustand */

const cv=document.getElementById('c'),ctx=cv.getContext('2d');
/* Einstellungen: Standardwerte hier, config.json im Spielordner überschreibt sie beim Start (siehe README).
   Geschwindigkeiten in Pixel pro Bild (60 Bilder pro Sekunde), Zeiten in Sekunden, Größen in Pixel */
const MAP_SKINS=['strand','weihnachten','sonnenuntergang','nachtstrand'];
const MAP_SKIN_PREFS=['auto',...MAP_SKINS];
const BALL_SKINS=['wasserball','lebkuchen','volleyball','fussball','melone','gold'];
const BALL_SKIN_PREFS=['auto',...BALL_SKINS];
const CHAR_SKINS=['none','santa','shades','cap','pirate','crown'];
const CHAR_SKIN_PREFS=['auto',...CHAR_SKINS];
const TRAIL_SKINS=['none','bubbles','stars','rainbow'];
const TRAIL_SKIN_PREFS=[...TRAIL_SKINS];
const CFG_DEFAULT={
  skins:{map:'auto',ball:'auto',character:'auto',trail:'none'},
  ball:{radius:22,gravity:.22,hitSpeed:9.8,maxSpeed:12.5,dashFactor:1.4,dashMaxSpeed:15.5,fireFactor:1.8,fireMaxSpeed:19.5},
  player:{radius:34,runSpeed:6,gravity:.5,jumpSpeed:11.8,doubleJumpSpeed:10.5,dashSpeed:13,dashDuration:.23,dashCooldown:.75},
  net:{height:150},
  rules:{pointsToWin:15,winLead:2,maxTouches:3},
  powerUps:{enabled:true,firstAfter:6,intervalMin:8,intervalMax:13,maxOnField:2,lifetime:11,
    turbo:{duration:8,factor:1.4},jump:{duration:8,factor:1.15},slow:{duration:6,factor:.6},fire:{duration:6}},
  ai:{
    leicht:{speed:.66,error:44,reaction:15,jumpChance:.15,dashChance:0,fireChance:0},
    normal:{speed:.86,error:18,reaction:7,jumpChance:.5,dashChance:.35,fireChance:.25},
    profi:{speed:1,error:5,reaction:2,jumpChance:.9,dashChance:.7,fireChance:.55}},
  online:{maxSpectators:5},
  xp:{win:10,loss:4,levelBase:100,levelStep:50},
  firebase:{apiKey:'',authDomain:'',projectId:'',storageBucket:'',messagingSenderId:'',appId:'',collection:'leaderboard_1v1'},
};
/* Grenzen, damit ein Tippfehler in config.json das Spiel nicht unspielbar macht */
const CFG_LIMITS={'ball.radius':[6,60],'player.radius':[12,70],'net.height':[20,330],'rules.pointsToWin':[1,99],'rules.winLead':[1,10],'rules.maxTouches':[1,10],
  'powerUps.maxOnField':[0,6],'powerUps.intervalMin':[1,120],'powerUps.intervalMax':[1,120],'powerUps.lifetime':[1,120],'online.maxSpectators':[0,20],
  'xp.win':[1,200],'xp.loss':[1,200],'xp.levelBase':[10,10000],'xp.levelStep':[0,5000]};
let W=800,H=450,G=400,NX=400;
const NW=5,STEP=1000/60,FPS=60,AIR=89;
let CFG,NT,R,BR,HITY,GRAV,SPD,MAXS,courtInit=false;
const DIFF={};
const sec=s=>Math.max(1,Math.round(s*FPS));
function mergeCfg(def,user,path,warn){
  const ok=user&&typeof user==='object'&&!Array.isArray(user),u=ok?user:{},out={};
  if(user!==undefined&&!ok)warn.push(path.slice(0,-1)+' (kein Objekt)');
  for(const k in def){
    const d=def[k],v=u[k],p=path+k;
    if(d&&typeof d==='object')out[k]=mergeCfg(d,v,p+'.',warn);
    else if(v===undefined)out[k]=d;
    else if(typeof v!==typeof d||typeof v==='number'&&!(Number.isFinite(v)&&v>=0)){warn.push(p);out[k]=d}
    else if(p==='skins.map'&&!MAP_SKIN_PREFS.includes(v)){warn.push(p);out[k]=d}
    else if(p==='skins.ball'&&!BALL_SKIN_PREFS.includes(v)){warn.push(p);out[k]=d}
    else if(p==='skins.character'&&!CHAR_SKIN_PREFS.includes(v)){warn.push(p);out[k]=d}
    else if(p==='skins.trail'&&!TRAIL_SKIN_PREFS.includes(v)){warn.push(p);out[k]=d}
    else{const l=CFG_LIMITS[p];out[k]=l?Math.min(l[1],Math.max(l[0],v)):v;if(out[k]!==v)warn.push(`${p} (auf ${out[k]} begrenzt)`)}
  }
  for(const k in u)if(!(k in def)&&!k.startsWith('_'))warn.push(path+k+' (unbekannt)');
  return out;
}
function isChristmasDate(d=new Date()){return d.getMonth()===11&&d.getDate()<=27}
function applyConfig(c){
  c.rules.pointsToWin=Math.round(c.rules.pointsToWin);c.rules.winLead=Math.round(c.rules.winLead);
  c.rules.maxTouches=Math.round(c.rules.maxTouches);c.powerUps.maxOnField=Math.round(c.powerUps.maxOnField);
  c.online.maxSpectators=Math.round(c.online.maxSpectators);
  if(c.xp){
    c.xp.win=Math.round(c.xp.win);c.xp.loss=Math.round(c.xp.loss);
    c.xp.levelBase=Math.round(c.xp.levelBase);c.xp.levelStep=Math.round(c.xp.levelStep);
    if(c.xp.loss>c.xp.win)c.xp.loss=c.xp.win;
  }
  if(c.powerUps.intervalMax<c.powerUps.intervalMin)c.powerUps.intervalMax=c.powerUps.intervalMin;
  if(c.firebase){
    for(const k in c.firebase)if(typeof c.firebase[k]==='string')c.firebase[k]=c.firebase[k].trim();
    if(!c.firebase.collection)c.firebase.collection='leaderboard_1v1';
  }
  CFG=c;R=c.player.radius;BR=c.ball.radius;NT=G-c.net.height;HITY=G-R-(R+BR);
  GRAV=c.ball.gravity;SPD=c.ball.hitSpeed;MAXS=[c.ball.maxSpeed,c.ball.dashMaxSpeed,c.ball.fireMaxSpeed];
  if(typeof applySkinConfig==='function')applySkinConfig(c);
  if(typeof applyThemeUI==='function')applyThemeUI();
  if(courtInit)syncCourt();
  if(typeof renderAccountUI==='function')renderAccountUI();
  if(typeof isProfileModalOpen==='function'&&isProfileModalOpen()&&typeof renderProfileModal==='function')renderProfileModal();
  const names={leicht:'Leicht',normal:'Normal',profi:'Profi'};
  for(const k in names){const a=c.ai[k];DIFF[k]={spd:a.speed,err:a.error,react:a.reaction,jump:a.jumpChance,dash:a.dashChance,fire:a.fireChance,name:names[k]}}
}
applyConfig(mergeCfg(CFG_DEFAULT,{},'',[]));
/* config.json laden. Das klappt nur über einen Webserver; eine direkt geöffnete Datei darf der Browser nicht nachladen */
async function loadConfig(){
  let user;
  try{
    const r=await fetch('config.json',{cache:'no-store'});
    if(!r.ok){if(r.status!==404)console.warn(`config.json: HTTP ${r.status}, es gelten die Standardwerte.`);return}
    user=await r.json();
  }catch(e){
    console.warn('config.json ließ sich nicht laden, es gelten die Standardwerte.',location.protocol==='file:'?'Die Seite ist direkt als Datei geöffnet; starte sie über einen lokalen Webserver (siehe README).':String(e));
    return;
  }
  const warn=[];
  applyConfig(mergeCfg(CFG_DEFAULT,user,'',warn));
  if(warn.length)console.warn('config.json: Diese Einträge wurden ignoriert oder angepasst:',warn.join(', '));
}
const WORDS=['null','eine','zwei','drei','vier','fünf','sechs','sieben','acht','neun','zehn','elf'];
const numWord=n=>WORDS[n]||String(n);
const touchesText=()=>`Pro Seite höchstens ${CFG.rules.maxTouches===1?'eine Berührung':numWord(CFG.rules.maxTouches)+' Berührungen'}.`;
const COL=[{c:'#ff6150',l:'#ffc0b2',d:'#c7362a'},{c:'#6f7bff',l:'#d0d4ff',d:'#3b43c4'}];
const BLOB_COL=[
  {c:'#ff6150',l:'#ffc0b2',d:'#c7362a',band:false},
  {c:'#ff8847',l:'#ffd7b8',d:'#c74f18',band:true},
  {c:'#6f7bff',l:'#d0d4ff',d:'#3b43c4',band:false},
  {c:'#33b8e8',l:'#c2f0ff',d:'#1976a8',band:true}
];
const SLOTS_1V1=['r1','b1'];
const SLOTS_2V2=['r1','r2','b1','b2'];
const SLOT_NAME_1V1={r1:'Rot',b1:'Blau',watch:'Zuschauer'};
const SLOT_NAME={r1:'Rot 1',r2:'Rot 2',b1:'Blau 1',b2:'Blau 2',watch:'Zuschauer'};
const START_X4=[175,420,1025,780];
const RB=['Rot','Blau'],STATES=['wait','intro','play','dead','paused','over'];
const NAME_KEY='klecks-name',NAME_MAX=16;
function validatePlayerName(raw){
  const clean=typeof raw==='string'?raw.trim().replace(/\s+/g,' '):'';
  if(!clean)return{ok:false,name:'',error:'Bitte gib einen Spielernamen ein.'};
  if(clean.length>NAME_MAX)return{ok:false,name:'',error:`Höchstens ${NAME_MAX} Zeichen erlaubt.`};
  if(clean.toLowerCase()==='ai')return{ok:false,name:'',error:'Der Name „AI“ ist für Bots reserviert.'};
  return{ok:true,name:clean,error:''};
}
const sanitizeRemoteName=raw=>{const v=validatePlayerName(raw);return v.ok?v.name:''};
const mk=(x,side,col=side?2:0)=>({x,y:G-R,vx:0,vy:0,side,col,sq:0,onG:true,dash:0,dashDir:side?-1:1,faceDir:side?-1:1,dashCd:0,pw:0,pwLvl:0,pwDir:side?-1:1,trail:[]});
const newBall=(x,y,vx,vy,held,rot)=>({x,y,vx,vy,held,rot,power:0,trail:[],h:0,lt:-1});
const $=id=>document.getElementById(id);
let diff='normal',mode='ki',onlineFmt='1v1',playerName='',peerNames={r1:'',r2:'',b1:'',b2:''},peerSkins={r1:'',r2:'',b1:'',b2:''},peerTrails={r1:'',r2:'',b1:'',b2:''},onlineMapSkin='',onlineBallSkin='';
try{
  const s=localStorage.getItem('klecks-diff');if(DIFF[s])diff=s;
  const m=localStorage.getItem('klecks-mode');if(m==='ki'||m==='local')mode=m;
  const f=localStorage.getItem('klecks-fmt');if(f==='1v1'||f==='2v2')onlineFmt=f;
  const nm=validatePlayerName(localStorage.getItem(NAME_KEY));if(nm.ok)playerName=nm.name;
}catch(e){}
const is2v2=()=>mode==='online'&&onlineFmt==='2v2';
const serveX=s=>s?Math.round(NX+NX/2):Math.round(NX/2);
const serveY=()=>G-170;
function syncCourt(){
  if(is2v2()){W=1200;H=675;G=610;NX=600}
  else{W=800;H=450;G=400;NX=400}
  if(CFG){
    const bf=is2v2()?1.1:1;
    NT=G-CFG.net.height;HITY=G-R-(R+BR);
    SPD=CFG.ball.hitSpeed*bf;
    MAXS=[CFG.ball.maxSpeed*bf,CFG.ball.dashMaxSpeed*bf,CFG.ball.fireMaxSpeed*bf];
  }
}
courtInit=true;
let P=mk(150,0,0),A=mk(640,1,2);
P.y=G-R-55;P.onG=false;
let B4=[mk(START_X4[0],0,0),mk(START_X4[1],0,1),mk(START_X4[2],1,2),mk(START_X4[3],1,3)];
const activeBlobs=()=>is2v2()?B4:[P,A];
let occ=[1,0,0,0];
let ball=newBall(205,175,3,-4,false,.6);
let parts=[],bursts=[],rings=[],scorch=[],shake=0,fxId=0,fxLog=[],lastFx=0;
const dashReq=[0,0],lastTap=[{l:0,r:0},{l:0,r:0}];
let score=[0,0],touches=[0,0],lastSide=-1,cool=[0,0,0,0],sideCool=[0,0],server=0,ballSide=0;
let state='intro',prev='play',pauseT=0,t=0,lastW=-1;
const msg={w:0,b:'',t:0};
const REACT_DUR=85;
const react={w:0,t:0,max:REACT_DUR,id:0,ry:-1};
const ai={t:0,tx:620,err:0,off:16,wantJump:false,serveT:0};
const ai4=Array.from({length:4},()=>({t:0,tx:400,err:0,off:16,wantJump:false,dashFar:false,fire:false,serveT:45}));
const keys={},tch=[{l:false,r:false,j:false},{l:false,r:false,j:false}];
