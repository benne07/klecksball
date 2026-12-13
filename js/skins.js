/* Klecksball – Skins, Kosmetiks, Level-Belohnungen, Saison-Standard und Vorschauen */

const SEASONS={
  weihnachten:{id:'weihnachten',label:'Weihnachten',mapSkin:'weihnachten',charSkin:'santa',hint:'bis 27.12.'},
  standard:{id:'standard',label:'Strand',mapSkin:'strand',charSkin:'none',hint:''}
};

const MAP_SKIN_LIST=[
  {id:'auto',label:'Saison-Standard',sub:'',minLevel:1,badge:'Saison'},
  {id:'strand',label:'Strand',sub:'Sonne, Meer & Sand',minLevel:1},
  {id:'weihnachten',label:'Weihnachten',sub:'Schnee & Lichter',minLevel:1},
  {id:'sonnenuntergang',label:'Sonnenuntergang',sub:'Abendrot & warmes Meer',minLevel:5},
  {id:'nachtstrand',label:'Nachtstrand',sub:'Sternenhimmel & Mondschein',minLevel:9}
];

const BALL_SKIN_LIST=[
  {id:'auto',label:'Passend zur Map',sub:'',minLevel:1,badge:'Map'},
  {id:'wasserball',label:'Wasserball',sub:'Klassischer Strandball',minLevel:1},
  {id:'lebkuchen',label:'Lebkuchenball',sub:'Winterlicher Keksball',minLevel:1},
  {id:'volleyball',label:'Volleyball',sub:'Gelb-blauer Beachball',minLevel:3},
  {id:'fussball',label:'Fußball',sub:'Klassisch Schwarz-Weiß',minLevel:6},
  {id:'melone',label:'Wassermelone',sub:'Sommerlich gestreift',minLevel:8},
  {id:'gold',label:'Goldball',sub:'Funkelnder Meisterball',minLevel:10}
];

const CHAR_SKIN_LIST=[
  {id:'auto',label:'Saison-Standard',sub:'',minLevel:1,badge:'Saison'},
  {id:'santa',label:'Weihnachtsmütze',sub:'Rote Zipfelmütze',minLevel:1},
  {id:'none',label:'Ohne',sub:'Klassischer Klecks',minLevel:1},
  {id:'shades',label:'Sonnenbrille',sub:'Coole Strandbrille',minLevel:2},
  {id:'cap',label:'Basecap',sub:'Sportliche Schirmmütze',minLevel:4},
  {id:'pirate',label:'Piratenhut',sub:'Dreispitz mit Totenkopf',minLevel:7},
  {id:'crown',label:'Krone',sub:'Goldene Königskrone',minLevel:10}
];

const TRAIL_SKIN_LIST=[
  {id:'none',label:'Standard',sub:'Schlichter Dash-Schweif',minLevel:1},
  {id:'bubbles',label:'Seifenblasen',sub:'Schimmernde Blasen-Spur',minLevel:5},
  {id:'stars',label:'Sternenstaub',sub:'Funkelnde goldene Sterne',minLevel:7},
  {id:'rainbow',label:'Regenbogen',sub:'Bunter Regenbogen-Schweif',minLevel:9}
];

const toMetaMap=list=>Object.fromEntries(list.map(x=>[x.id,x]));
const MAP_SKIN_META=toMetaMap(MAP_SKIN_LIST);
const BALL_SKIN_META=toMetaMap(BALL_SKIN_LIST);
const CHAR_SKIN_META=toMetaMap(CHAR_SKIN_LIST);
const TRAIL_SKIN_META=toMetaMap(TRAIL_SKIN_LIST);
const SKIN_CATALOGS={
  map:{list:MAP_SKIN_LIST,meta:MAP_SKIN_META,kindLabel:'Map'},
  ball:{list:BALL_SKIN_LIST,meta:BALL_SKIN_META,kindLabel:'Ball'},
  char:{list:CHAR_SKIN_LIST,meta:CHAR_SKIN_META,kindLabel:'Kosmetik'},
  trail:{list:TRAIL_SKIN_LIST,meta:TRAIL_SKIN_META,kindLabel:'Spur'}
};

function currentSeason(d=new Date()){
  return isChristmasDate(d)?SEASONS.weihnachten:SEASONS.standard;
}
const defaultSeasonMapSkin=()=>currentSeason().mapSkin;
const defaultSeasonCharSkin=()=>currentSeason().charSkin;
const defaultBallSkinForMap=m=>m==='weihnachten'?'lebkuchen':'wasserball';

const canUseSkins=()=>typeof isAccountSignedIn==='function'&&isAccountSignedIn();
const sanitizeMapSkinPref=v=>MAP_SKIN_PREFS.includes(v)?v:'';
const sanitizeBallSkinPref=v=>BALL_SKIN_PREFS.includes(v)?v:'';
const sanitizeCharSkinPref=v=>CHAR_SKIN_PREFS.includes(v)?v:'';
const sanitizeTrailSkinPref=v=>TRAIL_SKIN_PREFS.includes(v)?v:'';
const sanitizeMapSkin=v=>MAP_SKINS.includes(v)?v:'';
const sanitizeBallSkin=v=>BALL_SKINS.includes(v)?v:'';
const sanitizeCharSkin=v=>CHAR_SKINS.includes(v)?v:'';
const sanitizeTrailSkin=v=>TRAIL_SKINS.includes(v)?v:'';

const defaultCfgMapSkin=()=>CFG&&CFG.skins&&MAP_SKIN_PREFS.includes(CFG.skins.map)?CFG.skins.map:'auto';
const defaultCfgBallSkin=()=>CFG&&CFG.skins&&BALL_SKIN_PREFS.includes(CFG.skins.ball)?CFG.skins.ball:'auto';
const defaultCfgCharSkin=()=>CFG&&CFG.skins&&CHAR_SKIN_PREFS.includes(CFG.skins.character)?CFG.skins.character:'auto';
const defaultCfgTrailSkin=()=>CFG&&CFG.skins&&TRAIL_SKIN_PREFS.includes(CFG.skins.trail)?CFG.skins.trail:'none';

function currentSkinLevel(){
  if(!canUseSkins())return 0;
  if(typeof getLevelProgress==='function'&&typeof accountUser!=='undefined'&&accountUser){
    return getLevelProgress(accountUser.xp).level;
  }
  return 1;
}
function getSkinMinLevel(kind,id){
  const cat=SKIN_CATALOGS[kind];
  return cat&&cat.meta[id]?cat.meta[id].minLevel:1;
}
function isSkinUnlocked(kind,id){
  return canUseSkins()&&currentSkinLevel()>=getSkinMinLevel(kind,id);
}
function getAllLevelRewards(){
  const out=[];
  for(const kind of['char','ball','map','trail']){
    const cat=SKIN_CATALOGS[kind];
    for(const item of cat.list){
      if(item.minLevel>1)out.push({kind,kindLabel:cat.kindLabel,id:item.id,label:item.label,minLevel:item.minLevel});
    }
  }
  out.sort((a,b)=>a.minLevel-b.minLevel||a.label.localeCompare(b.label,'de'));
  return out;
}
function getRewardsUnlockedBetween(fromLevel,toLevel){
  const from=Math.max(1,Math.floor(Number(fromLevel)||1));
  const to=Math.max(from,Math.floor(Number(toLevel)||from));
  if(to<=from)return[];
  return getAllLevelRewards().filter(r=>r.minLevel>from&&r.minLevel<=to);
}
function getNextLevelReward(level){
  const lvl=Math.max(1,Math.floor(Number(level)||1));
  const next=getAllLevelRewards().filter(r=>r.minLevel>lvl);
  if(!next.length)return null;
  const targetLvl=next[0].minLevel;
  return{level:targetLvl,items:next.filter(r=>r.minLevel===targetLvl)};
}

let mapSkinPref=defaultCfgMapSkin();
let ballSkinPref=defaultCfgBallSkin();
let charSkinPref=defaultCfgCharSkin();
let charSkin2Pref=defaultCfgCharSkin();
let trailSkinPref=defaultCfgTrailSkin();

function applySkinConfig(c){
  if(canUseSkins())return;
  const s=c&&c.skins;
  if(!s)return;
  mapSkinPref=MAP_SKIN_PREFS.includes(s.map)?s.map:'auto';
  ballSkinPref=BALL_SKIN_PREFS.includes(s.ball)?s.ball:'auto';
  charSkinPref=CHAR_SKIN_PREFS.includes(s.character)?s.character:'auto';
  charSkin2Pref=CHAR_SKIN_PREFS.includes(s.character)?s.character:'auto';
  trailSkinPref=TRAIL_SKIN_PREFS.includes(s.trail)?s.trail:'none';
}
applySkinConfig(CFG);

function resolvedMapSkin(){
  if(!canUseSkins())return defaultSeasonMapSkin();
  if(mapSkinPref==='auto'||!isSkinUnlocked('map',mapSkinPref))return defaultSeasonMapSkin();
  return mapSkinPref;
}
function activeMapSkin(){
  if(mode==='online'&&typeof room!=='undefined'&&room&&typeof isHost==='function'&&!isHost()&&onlineMapSkin){
    return onlineMapSkin;
  }
  return resolvedMapSkin();
}
const isChristmasMap=()=>activeMapSkin()==='weihnachten';
const isChristmas=()=>isChristmasMap();

function resolvedBallSkin(){
  const m=resolvedMapSkin();
  if(!canUseSkins())return defaultBallSkinForMap(m);
  if(ballSkinPref==='auto'||!isSkinUnlocked('ball',ballSkinPref))return defaultBallSkinForMap(m);
  return ballSkinPref;
}
function activeBallSkin(){
  if(mode==='online'&&typeof room!=='undefined'&&room&&typeof isHost==='function'&&!isHost()){
    return onlineBallSkin||defaultBallSkinForMap(activeMapSkin());
  }
  return resolvedBallSkin();
}

function resolvedCharSkin(){
  if(!canUseSkins())return defaultSeasonCharSkin();
  if(charSkinPref==='auto'||!isSkinUnlocked('char',charSkinPref))return defaultSeasonCharSkin();
  return charSkinPref;
}
function resolvedCharSkin2(){
  if(!canUseSkins())return defaultSeasonCharSkin();
  if(charSkin2Pref==='auto'||!isSkinUnlocked('char',charSkin2Pref))return defaultSeasonCharSkin();
  return charSkin2Pref;
}
function resolvedTrailSkin(){
  if(!canUseSkins())return'none';
  if(!isSkinUnlocked('trail',trailSkinPref))return'none';
  return trailSkinPref;
}

function blobCharSkin(b,idx){
  if(mode==='ki')return idx===0?resolvedCharSkin():defaultSeasonCharSkin();
  if(mode==='local')return idx===0?resolvedCharSkin():resolvedCharSkin2();
  if(mode==='online'){
    const slots=is2v2()?SLOTS_2V2:SLOTS_1V1;
    const s=slots[idx];
    const mi=typeof myBlobIdx==='function'?myBlobIdx():-1;
    if(idx===mi)return resolvedCharSkin();
    if(typeof isHost==='function'&&isHost())return occ[idx]?(peerSkins[s]||defaultSeasonCharSkin()):defaultSeasonCharSkin();
    return peerSkins[s]||defaultSeasonCharSkin();
  }
  return defaultSeasonCharSkin();
}
function blobTrailSkin(b,idx){
  if(mode==='ki')return idx===0?resolvedTrailSkin():'none';
  if(mode==='local')return idx===0?resolvedTrailSkin():'none';
  if(mode==='online'){
    const slots=is2v2()?SLOTS_2V2:SLOTS_1V1;
    const s=slots[idx];
    const mi=typeof myBlobIdx==='function'?myBlobIdx():-1;
    if(idx===mi)return resolvedTrailSkin();
    if(typeof isHost==='function'&&isHost())return occ[idx]?(peerTrails[s]||'none'):'none';
    return peerTrails[s]||'none';
  }
  return'none';
}
function blobHatOffset(b,idx){
  const sk=blobCharSkin(b,idx);
  if(sk==='santa'||sk==='pirate')return Math.round(R*.55);
  if(sk==='crown')return Math.round(R*.52);
  if(sk==='cap')return Math.round(R*.38);
  return 0;
}
const hasBlobHat=(b,idx)=>blobHatOffset(b,idx)>0;

function currentSkinsPayload(){
  return{mapSkin:mapSkinPref,ballSkin:ballSkinPref,charSkin:charSkinPref,charSkin2:charSkin2Pref,trailSkin:trailSkinPref};
}

function syncLocalSkinsOnline(roomChanged,charChanged){
  if(mode!=='online'||typeof room==='undefined'||!room||typeof role==='undefined'||!role)return;
  if(typeof isHost==='function'&&isHost()){
    if(roomChanged||charChanged){
      sendNow=true;
      room.presence(payload(),true).catch(()=>{});
    }
    return;
  }
  if(charChanged){
    if(role!=='watch'){
      sendNow=true;
      room.presence(payload(),true).catch(()=>{});
    }
    if(typeof room.sendSkin==='function')room.sendSkin(resolvedCharSkin(),resolvedTrailSkin());
  }
}

function setMapSkin(id,save=true){
  if(!canUseSkins()||!MAP_SKIN_PREFS.includes(id)||!isSkinUnlocked('map',id))return;
  mapSkinPref=id;
  if(typeof applyThemeUI==='function')applyThemeUI();
  if(typeof state!=='undefined'&&state==='intro'&&typeof intro==='function')intro();
  syncLocalSkinsOnline(true,false);
  if(save&&typeof saveSignedInAccountSkins==='function')saveSignedInAccountSkins(currentSkinsPayload());
}

function setBallSkin(id,save=true){
  if(!canUseSkins()||!BALL_SKIN_PREFS.includes(id)||!isSkinUnlocked('ball',id))return;
  ballSkinPref=id;
  if(typeof applyThemeUI==='function')applyThemeUI();
  if(typeof state!=='undefined'&&state==='intro'&&typeof intro==='function')intro();
  syncLocalSkinsOnline(true,false);
  if(save&&typeof saveSignedInAccountSkins==='function')saveSignedInAccountSkins(currentSkinsPayload());
}

function setCharSkin(id,save=true){
  if(!canUseSkins()||!CHAR_SKIN_PREFS.includes(id)||!isSkinUnlocked('char',id))return;
  charSkinPref=id;
  renderSkinsUI();
  if(typeof renderAccountUI==='function')renderAccountUI();
  if(typeof isProfileModalOpen==='function'&&isProfileModalOpen()&&typeof renderProfileModal==='function')renderProfileModal();
  syncLocalSkinsOnline(false,true);
  if(save&&typeof saveSignedInAccountSkins==='function')saveSignedInAccountSkins(currentSkinsPayload());
}

function setCharSkin2(id,save=true){
  if(!canUseSkins()||!CHAR_SKIN_PREFS.includes(id)||!isSkinUnlocked('char',id))return;
  charSkin2Pref=id;
  renderSkinsUI();
  if(save&&typeof saveSignedInAccountSkins==='function')saveSignedInAccountSkins(currentSkinsPayload());
}

function setTrailSkin(id,save=true){
  if(!canUseSkins()||!TRAIL_SKIN_PREFS.includes(id)||!isSkinUnlocked('trail',id))return;
  trailSkinPref=id;
  renderSkinsUI();
  syncLocalSkinsOnline(false,true);
  if(save&&typeof saveSignedInAccountSkins==='function')saveSignedInAccountSkins(currentSkinsPayload());
}

function applyAccountSkins(skins){
  const m=sanitizeMapSkinPref(skins&&skins.mapSkin)||defaultCfgMapSkin();
  const b=sanitizeBallSkinPref(skins&&skins.ballSkin)||defaultCfgBallSkin();
  const c1=sanitizeCharSkinPref(skins&&skins.charSkin)||defaultCfgCharSkin();
  const c2=sanitizeCharSkinPref(skins&&skins.charSkin2)||defaultCfgCharSkin();
  const tr=sanitizeTrailSkinPref(skins&&skins.trailSkin)||defaultCfgTrailSkin();
  mapSkinPref=isSkinUnlocked('map',m)?m:defaultCfgMapSkin();
  ballSkinPref=isSkinUnlocked('ball',b)?b:defaultCfgBallSkin();
  charSkinPref=isSkinUnlocked('char',c1)?c1:defaultCfgCharSkin();
  charSkin2Pref=isSkinUnlocked('char',c2)?c2:defaultCfgCharSkin();
  trailSkinPref=isSkinUnlocked('trail',tr)?tr:defaultCfgTrailSkin();
  if(typeof applyThemeUI==='function')applyThemeUI();
  if(typeof state!=='undefined'&&state==='intro'&&typeof intro==='function')intro();
  syncLocalSkinsOnline(true,true);
}

function clearAccountSkins(){
  mapSkinPref=defaultCfgMapSkin();
  ballSkinPref=defaultCfgBallSkin();
  charSkinPref=defaultCfgCharSkin();
  charSkin2Pref=defaultCfgCharSkin();
  trailSkinPref=defaultCfgTrailSkin();
  if(typeof applyThemeUI==='function')applyThemeUI();
  if(typeof state!=='undefined'&&state==='intro'&&typeof intro==='function')intro();
  syncLocalSkinsOnline(true,true);
}

function resetSkinsToDefault(){
  mapSkinPref=defaultCfgMapSkin();
  ballSkinPref=defaultCfgBallSkin();
  charSkinPref=defaultCfgCharSkin();
  charSkin2Pref=defaultCfgCharSkin();
  trailSkinPref=defaultCfgTrailSkin();
  if(typeof applyThemeUI==='function')applyThemeUI();
  if(typeof state!=='undefined'&&state==='intro'&&typeof intro==='function')intro();
  if(typeof renderAccountUI==='function')renderAccountUI();
  syncLocalSkinsOnline(true,true);
  if(canUseSkins()&&typeof saveSignedInAccountSkins==='function'){
    saveSignedInAccountSkins(currentSkinsPayload());
  }
}

/* SVG-Vorschauen für Skins und Kosmetiks */
function skinSvgEl(tag,attrs){
  const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
  if(attrs)for(const k in attrs)el.setAttribute(k,String(attrs[k]));
  return el;
}

function buildMapPreviewSvg(skinId){
  const r=skinId==='auto'?defaultSeasonMapSkin():skinId;
  const svg=skinSvgEl('svg',{viewBox:'0 0 120 68','aria-hidden':'true'});
  if(r==='weihnachten'){
    svg.append(
      skinSvgEl('rect',{x:0,y:0,width:120,height:42,fill:'#183a68'}),
      skinSvgEl('circle',{cx:18,cy:12,r:1.2,fill:'#fff8dc'}),
      skinSvgEl('circle',{cx:45,cy:8,r:1,fill:'#fff8dc'}),
      skinSvgEl('circle',{cx:74,cy:14,r:1.2,fill:'#fff8dc'}),
      skinSvgEl('circle',{cx:100,cy:16,r:8,fill:'#f6f2d8'}),
      skinSvgEl('polygon',{points:'0,42 22,25 46,42',fill:'#2b5582'}),
      skinSvgEl('polygon',{points:'68,42 92,22 120,42',fill:'#2b5582'}),
      skinSvgEl('rect',{x:0,y:40,width:120,height:10,fill:'#6aa4c9'}),
      skinSvgEl('rect',{x:0,y:50,width:120,height:18,fill:'#e4f1fc'}),
      skinSvgEl('rect',{x:58,y:34,width:4,height:26,rx:1,fill:'#15402d'}),
      skinSvgEl('circle',{cx:60,cy:32,r:3,fill:'#ffd65a'}),
      skinSvgEl('circle',{cx:38,cy:26,r:6.5,fill:'#ad5e26',stroke:'#fff9f0','stroke-width':1.3}),
      skinSvgEl('circle',{cx:20,cy:56,r:2.2,fill:'#fff'}),
      skinSvgEl('circle',{cx:88,cy:20,r:1.5,fill:'#fff'})
    );
  }else if(r==='sonnenuntergang'){
    svg.append(
      skinSvgEl('rect',{x:0,y:0,width:120,height:22,fill:'#5a356e'}),
      skinSvgEl('rect',{x:0,y:22,width:120,height:20,fill:'#eb6b56'}),
      skinSvgEl('circle',{cx:60,cy:39,r:14,fill:'#ffd166',opacity:.92}),
      skinSvgEl('circle',{cx:60,cy:39,r:21,fill:'#ff9f43',opacity:.25}),
      skinSvgEl('ellipse',{cx:20,cy:41,rx:22,ry:7,fill:'#592d4f'}),
      skinSvgEl('rect',{x:0,y:40,width:120,height:10,fill:'#b04a6c'}),
      skinSvgEl('rect',{x:48,y:42,width:24,height:2,rx:1,fill:'#ffd166',opacity:.75}),
      skinSvgEl('rect',{x:0,y:50,width:120,height:18,fill:'#c9815b'}),
      skinSvgEl('rect',{x:58,y:34,width:4,height:26,rx:1,fill:'#3b1e38'}),
      skinSvgEl('circle',{cx:60,cy:33,r:2.6,fill:'#ffd166'})
    );
  }else if(r==='nachtstrand'){
    svg.append(
      skinSvgEl('rect',{x:0,y:0,width:120,height:42,fill:'#09172e'}),
      skinSvgEl('circle',{cx:18,cy:10,r:1.2,fill:'#fff7d6'}),
      skinSvgEl('circle',{cx:42,cy:16,r:1,fill:'#fff7d6'}),
      skinSvgEl('circle',{cx:70,cy:9,r:1.3,fill:'#fff7d6'}),
      skinSvgEl('circle',{cx:100,cy:15,r:8,fill:'#fff6cf'}),
      skinSvgEl('circle',{cx:103,cy:13,r:7,fill:'#09172e'}),
      skinSvgEl('rect',{x:0,y:40,width:120,height:10,fill:'#103a5e'}),
      skinSvgEl('rect',{x:0,y:49,width:120,height:2,fill:'#40e8d0',opacity:.75}),
      skinSvgEl('rect',{x:0,y:50,width:120,height:18,fill:'#3e4a63'}),
      skinSvgEl('rect',{x:58,y:34,width:4,height:26,rx:1,fill:'#17273b'}),
      skinSvgEl('rect',{x:58,y:38,width:4,height:16,fill:'#40e8d0',opacity:.8}),
      skinSvgEl('circle',{cx:60,cy:33,r:3,fill:'#7cf5e8'})
    );
  }else{
    svg.append(
      skinSvgEl('rect',{x:0,y:0,width:120,height:42,fill:'#5fc3f3'}),
      skinSvgEl('circle',{cx:100,cy:16,r:9,fill:'#ffe27a'}),
      skinSvgEl('ellipse',{cx:22,cy:42,rx:22,ry:8,fill:'#8cd0d3'}),
      skinSvgEl('rect',{x:0,y:40,width:120,height:10,fill:'#1ba1c2'}),
      skinSvgEl('rect',{x:0,y:50,width:120,height:18,fill:'#f5d28a'}),
      skinSvgEl('rect',{x:58,y:34,width:4,height:26,rx:1,fill:'#1d3b47'}),
      skinSvgEl('rect',{x:58,y:38,width:4,height:5,fill:'#fff'}),
      skinSvgEl('rect',{x:58,y:48,width:4,height:5,fill:'#fff'}),
      skinSvgEl('circle',{cx:60,cy:33,r:2.5,fill:'#ffd65a'}),
      skinSvgEl('circle',{cx:38,cy:26,r:6.5,fill:'#fff',stroke:'#0b3340','stroke-width':1}),
      skinSvgEl('path',{d:'M38,26 L38,19.5 A6.5,6.5 0 0,1 44.5,26 Z',fill:'#ff6150'}),
      skinSvgEl('path',{d:'M38,26 L31.5,26 A6.5,6.5 0 0,1 38,19.5 Z',fill:'#3aa7ff'})
    );
  }
  return svg;
}

function buildBallPreviewSvg(skinId){
  const r=skinId==='auto'?defaultBallSkinForMap(resolvedMapSkin()):skinId;
  const svg=skinSvgEl('svg',{viewBox:'0 0 80 68','aria-hidden':'true'});
  svg.append(
    skinSvgEl('rect',{x:0,y:0,width:80,height:68,fill:'#0f3c4c'}),
    skinSvgEl('ellipse',{cx:40,cy:57,rx:16,ry:3.5,fill:'rgba(0,0,0,.28)'})
  );
  const cx=40,cy=34,rad=19;
  if(r==='lebkuchen'){
    svg.append(
      skinSvgEl('circle',{cx,cy,r:rad,fill:'#ad5e26',stroke:'#4a2008','stroke-width':1.8}),
      skinSvgEl('circle',{cx,cy,r:rad-3.5,fill:'none',stroke:'#fff9f0','stroke-width':1.8,'stroke-dasharray':'3 2.5'}),
      skinSvgEl('circle',{cx:35,cy:31,r:2.2,fill:'#fff9f0'}),
      skinSvgEl('circle',{cx:45,cy:31,r:2.2,fill:'#fff9f0'}),
      skinSvgEl('path',{d:'M35 37 Q40 42 45 37',fill:'none',stroke:'#fff9f0','stroke-width':1.8,'stroke-linecap':'round'}),
      skinSvgEl('circle',{cx:37,cy:43,r:1.5,fill:'#ff4757'}),
      skinSvgEl('circle',{cx:43,cy:43,r:1.5,fill:'#2ed573'})
    );
  }else if(r==='volleyball'){
    svg.append(
      skinSvgEl('circle',{cx,cy,r:rad,fill:'#fffaf0',stroke:'#0b3340','stroke-width':1.6}),
      skinSvgEl('path',{d:'M22 28 Q39 20 57 29 Q54 17 40 15 Q26 17 22 28 Z',fill:'#ffd65a'}),
      skinSvgEl('path',{d:'M22 40 Q40 49 58 39 Q53 51 40 53 Q27 51 22 40 Z',fill:'#2f6fed'}),
      skinSvgEl('path',{d:'M22 28 Q39 20 57 29 M22 40 Q40 49 58 39 M40 15 Q36 34 40 53',fill:'none',stroke:'#0b3340','stroke-width':1.4})
    );
  }else if(r==='fussball'){
    svg.append(
      skinSvgEl('circle',{cx,cy,r:rad,fill:'#f7f8fa',stroke:'#141c24','stroke-width':1.6}),
      skinSvgEl('polygon',{points:'40,27 46.5,31.8 44,39.5 36,39.5 33.5,31.8',fill:'#1c2530'}),
      skinSvgEl('polygon',{points:'40,15 44,19 36,19',fill:'#1c2530'}),
      skinSvgEl('polygon',{points:'22,30 26,34 23,39',fill:'#1c2530'}),
      skinSvgEl('polygon',{points:'58,30 54,34 57,39',fill:'#1c2530'}),
      skinSvgEl('polygon',{points:'31,51 35,46 39,53',fill:'#1c2530'}),
      skinSvgEl('polygon',{points:'49,51 45,46 41,53',fill:'#1c2530'}),
      skinSvgEl('path',{d:'M40 27 L40 19 M33.5 31.8 L26 34 M46.5 31.8 L54 34 M36 39.5 L35 46 M44 39.5 L45 46',stroke:'#1c2530','stroke-width':1.3})
    );
  }else if(r==='melone'){
    svg.append(
      skinSvgEl('circle',{cx,cy,r:rad,fill:'#45b649',stroke:'#134a1c','stroke-width':1.6}),
      skinSvgEl('path',{d:'M31 17 Q27 34 31 51',fill:'none',stroke:'#1b6b28','stroke-width':3.4,'stroke-linecap':'round'}),
      skinSvgEl('path',{d:'M40 15 Q38 34 40 53',fill:'none',stroke:'#1b6b28','stroke-width':3.4,'stroke-linecap':'round'}),
      skinSvgEl('path',{d:'M49 17 Q53 34 49 51',fill:'none',stroke:'#1b6b28','stroke-width':3.4,'stroke-linecap':'round'}),
      skinSvgEl('circle',{cx:40,cy:16,r:2.2,fill:'#6c4423'})
    );
  }else if(r==='gold'){
    svg.append(
      skinSvgEl('circle',{cx,cy,r:rad,fill:'#f5b82e',stroke:'#7a4b00','stroke-width':1.6}),
      skinSvgEl('circle',{cx:cx-4,cy:cy-5,r:rad*.65,fill:'#ffe885',opacity:.65}),
      skinSvgEl('ellipse',{cx,cy,rx:rad*.92,ry:5.5,fill:'none',stroke:'#fff3b8','stroke-width':1.8,transform:'rotate(-22 40 34)'}),
      skinSvgEl('polygon',{points:'40,26 42,31 47,31 43,34.5 44.5,39.5 40,36.5 35.5,39.5 37,34.5 33,31 38,31',fill:'#fff8d6',stroke:'#9a5d00','stroke-width':1})
    );
  }else{
    svg.append(
      skinSvgEl('circle',{cx,cy,r:rad,fill:'#ffffff',stroke:'#0b3340','stroke-width':1.5}),
      skinSvgEl('path',{d:`M${cx},${cy} L${cx},${cy-rad} A${rad},${rad} 0 0,1 ${cx+rad},${cy} Z`,fill:'#ff6150'}),
      skinSvgEl('path',{d:`M${cx},${cy} L${cx-rad},${cy} A${rad},${rad} 0 0,1 ${cx},${cy-rad} Z`,fill:'#3aa7ff'}),
      skinSvgEl('path',{d:`M${cx},${cy} L${cx},${cy+rad} A${rad},${rad} 0 0,1 ${cx-rad},${cy} Z`,fill:'#ffd65a'}),
      skinSvgEl('circle',{cx,cy,r:4.5,fill:'#ffffff'})
    );
  }
  svg.append(skinSvgEl('ellipse',{cx:cx-6,cy:cy-7,rx:5,ry:3,transform:`rotate(-30 ${cx-6} ${cy-7})`,fill:'#fff',opacity:.55}));
  return svg;
}

function appendCharCosmeticPreviewSvg(svg,resolved){
  if(resolved==='santa'){
    svg.append(
      skinSvgEl('path',{d:'M25 26 Q33 10 23 11 Q42 13 55 26 Z',fill:'#e2272f',stroke:'#072530','stroke-width':1.5,'stroke-linejoin':'round'}),
      skinSvgEl('circle',{cx:23,cy:11,r:4.5,fill:'#fff',stroke:'#072530','stroke-width':1.3}),
      skinSvgEl('rect',{x:23,y:23,width:34,height:6,rx:3,fill:'#fff',stroke:'#072530','stroke-width':1.3})
    );
  }else if(resolved==='shades'){
    svg.append(
      skinSvgEl('rect',{x:24,y:34,width:14,height:10,rx:3.5,fill:'#141c24',stroke:'#ffd65a','stroke-width':1.6}),
      skinSvgEl('rect',{x:42,y:34,width:14,height:10,rx:3.5,fill:'#141c24',stroke:'#ffd65a','stroke-width':1.6}),
      skinSvgEl('rect',{x:38,y:37,width:4,height:2.4,fill:'#ffd65a'}),
      skinSvgEl('line',{x1:26,y1:37,x2:32,y2:37,stroke:'#fff','stroke-width':1.4,'stroke-linecap':'round',opacity:.7}),
      skinSvgEl('line',{x1:44,y1:37,x2:50,y2:37,stroke:'#fff','stroke-width':1.4,'stroke-linecap':'round',opacity:.7})
    );
  }else if(resolved==='cap'){
    svg.append(
      skinSvgEl('path',{d:'M23 26 C24 14 56 14 57 26 Z',fill:'#2f6fed',stroke:'#072530','stroke-width':1.5}),
      skinSvgEl('path',{d:'M39 24 L66 26 Q64 30 39 27 Z',fill:'#1c46a8',stroke:'#072530','stroke-width':1.4,'stroke-linejoin':'round'}),
      skinSvgEl('circle',{cx:40,cy:15.5,r:2.3,fill:'#ffd65a',stroke:'#072530','stroke-width':1})
    );
  }else if(resolved==='pirate'){
    svg.append(
      skinSvgEl('path',{d:'M17 26 Q40 12 63 26 L56 15 Q40 9 24 15 Z',fill:'#1f242d',stroke:'#ffd65a','stroke-width':1.4,'stroke-linejoin':'round'}),
      skinSvgEl('circle',{cx:40,cy:18,r:3.2,fill:'#f7f8fa'}),
      skinSvgEl('line',{x1:36,y1:21,x2:44,y2:15,stroke:'#f7f8fa','stroke-width':1.4,'stroke-linecap':'round'}),
      skinSvgEl('line',{x1:36,y1:15,x2:44,y2:21,stroke:'#f7f8fa','stroke-width':1.4,'stroke-linecap':'round'})
    );
  }else if(resolved==='crown'){
    svg.append(
      skinSvgEl('polygon',{points:'24,25 22,12 31,18 40,9 49,18 58,12 56,25',fill:'#ffd65a',stroke:'#8f5600','stroke-width':1.5,'stroke-linejoin':'round'}),
      skinSvgEl('circle',{cx:40,cy:19,r:2.2,fill:'#ff4757'}),
      skinSvgEl('circle',{cx:30,cy:20.5,r:1.7,fill:'#3aa7ff'}),
      skinSvgEl('circle',{cx:50,cy:20.5,r:1.7,fill:'#2ed573'})
    );
  }
}

function appendAvatarCharCosmeticSvg(svg,skinId){
  if(!skinId||skinId==='none')return;
  if(skinId==='santa'){
    svg.append(
      skinSvgEl('path',{d:'M14 13 Q20 3 13 4 Q24 5 30 13 Z',fill:'#e2272f',stroke:'#072530','stroke-width':1.1,'stroke-linejoin':'round'}),
      skinSvgEl('circle',{cx:13,cy:4,r:2.6,fill:'#ffffff',stroke:'#072530','stroke-width':.9}),
      skinSvgEl('rect',{x:13,y:11,width:18,height:3.6,rx:1.8,fill:'#ffffff',stroke:'#072530','stroke-width':.9})
    );
  }else if(skinId==='shades'){
    svg.append(
      skinSvgEl('rect',{x:11.5,y:18.5,width:9,height:6.5,rx:2.2,fill:'#141c24',stroke:'#ffd65a','stroke-width':1.1}),
      skinSvgEl('rect',{x:23.5,y:18.5,width:9,height:6.5,rx:2.2,fill:'#141c24',stroke:'#ffd65a','stroke-width':1.1}),
      skinSvgEl('rect',{x:20.5,y:20.6,width:3,height:1.6,fill:'#ffd65a'})
    );
  }else if(skinId==='cap'){
    svg.append(
      skinSvgEl('path',{d:'M11 13 C12 6 32 6 33 13 Z',fill:'#2f6fed',stroke:'#072530','stroke-width':1.1}),
      skinSvgEl('path',{d:'M21 12 L38 13 Q37 16 21 14 Z',fill:'#1c46a8',stroke:'#072530','stroke-width':1,'stroke-linejoin':'round'}),
      skinSvgEl('circle',{cx:22,cy:7.2,r:1.5,fill:'#ffd65a'})
    );
  }else if(skinId==='pirate'){
    svg.append(
      skinSvgEl('path',{d:'M8 14 Q22 5 36 14 L32 7 Q22 3 12 7 Z',fill:'#1f242d',stroke:'#ffd65a','stroke-width':1,'stroke-linejoin':'round'}),
      skinSvgEl('circle',{cx:22,cy:9.5,r:2,fill:'#ffffff'})
    );
  }else if(skinId==='crown'){
    svg.append(
      skinSvgEl('polygon',{points:'12,13 11,4.5 16.5,8.5 22,3 27.5,8.5 33,4.5 32,13',fill:'#ffd65a',stroke:'#8f5600','stroke-width':1.1,'stroke-linejoin':'round'}),
      skinSvgEl('circle',{cx:22,cy:9.5,r:1.5,fill:'#ff4757'})
    );
  }
}

function buildCharPreviewSvg(skinId){
  const resolved=skinId==='auto'?defaultSeasonCharSkin():skinId;
  const svg=skinSvgEl('svg',{viewBox:'0 0 80 68','aria-hidden':'true'});
  svg.append(
    skinSvgEl('rect',{x:0,y:0,width:80,height:68,fill:'#0f3c4c'}),
    skinSvgEl('ellipse',{cx:40,cy:58,rx:22,ry:4,fill:'rgba(0,0,0,.28)'}),
    skinSvgEl('path',{
      d:'M18 55 C16 37 25 22 40 22 C55 22 64 37 62 55 Q40 59 18 55 Z',
      fill:'#ff6150',
      stroke:'#c7362a',
      'stroke-width':2,
      'stroke-linejoin':'round'
    }),
    skinSvgEl('ellipse',{cx:31,cy:30,rx:3,ry:5.5,transform:'rotate(24 31 30)',fill:'#ffc0b2',opacity:.75}),
    skinSvgEl('ellipse',{cx:34,cy:39,rx:4.5,ry:5.8,fill:'#fff'}),
    skinSvgEl('ellipse',{cx:46,cy:39,rx:4.5,ry:5.8,fill:'#fff'}),
    skinSvgEl('circle',{cx:35,cy:39.5,r:2.2,fill:'#0b2530'}),
    skinSvgEl('circle',{cx:47,cy:39.5,r:2.2,fill:'#0b2530'}),
    skinSvgEl('path',{d:'M35.5 48 Q40 52 44.5 48',fill:'none',stroke:'#0b2530','stroke-width':2.2,'stroke-linecap':'round'})
  );
  appendCharCosmeticPreviewSvg(svg,resolved);
  return svg;
}

function buildTrailPreviewSvg(skinId){
  const svg=skinSvgEl('svg',{viewBox:'0 0 80 68','aria-hidden':'true'});
  svg.append(skinSvgEl('rect',{x:0,y:0,width:80,height:68,fill:'#0f3c4c'}));
  if(skinId==='bubbles'){
    for(const [cx,cy,r,op] of[[16,42,4.5,.45],[26,35,6,.55],[36,44,4,.65],[45,32,5.5,.7]]){
      svg.append(skinSvgEl('circle',{cx,cy,r,fill:'rgba(165,243,255,.35)',stroke:'#a5f3ff','stroke-width':1.3,opacity:op}));
    }
  }else if(skinId==='stars'){
    for(const [x,y,s,c] of[[16,38,4.5,'#ffd65a'],[27,29,3.5,'#fff3a0'],[34,45,4,'#ffd65a'],[44,33,5,'#ffe14d']]){
      svg.append(skinSvgEl('polygon',{
        points:`${x},${y-s} ${x+s*.35},${y-s*.35} ${x+s},${y} ${x+s*.35},${y+s*.35} ${x},${y+s} ${x-s*.35},${y+s*.35} ${x-s},${y} ${x-s*.35},${y-s*.35}`,
        fill:c
      }));
    }
  }else if(skinId==='rainbow'){
    const cols=['#ff595e','#ffca3a','#8ac926','#1982c4','#6a4c93'];
    cols.forEach((c,i)=>{
      svg.append(skinSvgEl('line',{x1:10,y1:28+i*4.5,x2:52,y2:28+i*4.5,stroke:c,'stroke-width':3.4,'stroke-linecap':'round',opacity:.88}));
    });
  }else{
    for(const y of[30,37,44]){
      svg.append(skinSvgEl('line',{x1:14,y1:y,x2:44,y2:y,stroke:'#ffc0b2','stroke-width':2.5,'stroke-linecap':'round',opacity:.55}));
    }
  }
  svg.append(
    skinSvgEl('path',{
      d:'M42 54 C40 39 47 26 58 26 C69 26 75 39 73 54 Q58 57 42 54 Z',
      fill:'#ff6150',stroke:'#c7362a','stroke-width':1.8,'stroke-linejoin':'round'
    }),
    skinSvgEl('circle',{cx:54,cy:39,r:3,fill:'#fff'}),
    skinSvgEl('circle',{cx:63,cy:39,r:3,fill:'#fff'}),
    skinSvgEl('circle',{cx:55,cy:39,r:1.5,fill:'#0b2530'}),
    skinSvgEl('circle',{cx:64,cy:39,r:1.5,fill:'#0b2530'})
  );
  return svg;
}

/* Dynamischer DOM-Aufbau für alle Skin-Karten */
let skinsDomBuilt=false;
function createSkinCard(attrName,item){
  const btn=document.createElement('button');
  btn.type='button';
  btn.className='skin-card';
  btn.dataset[attrName]=item.id;
  btn.setAttribute('aria-pressed','false');

  const badge=document.createElement('span');
  badge.className='skin-badge';
  if(item.badge){
    badge.textContent=item.badge;
  }else{
    badge.hidden=true;
  }

  const prev=document.createElement('span');
  prev.className='skin-preview';

  const name=document.createElement('span');
  name.className='skin-name';
  name.textContent=item.label;

  const sub=document.createElement('span');
  sub.className='skin-sub';
  sub.textContent=item.sub||'';

  btn.append(badge,prev,name,sub);
  return btn;
}

function ensureSkinsDom(){
  if(skinsDomBuilt)return;
  const mapGrid=$('mapSkinGrid'),ballGrid=$('ballSkinGrid'),charGrid=$('charSkinGrid'),trailGrid=$('trailSkinGrid'),seg2=$('charSkin2Seg');
  if(!mapGrid||!ballGrid||!charGrid||!trailGrid||!seg2)return;
  skinsDomBuilt=true;

  mapGrid.textContent='';
  for(const item of MAP_SKIN_LIST)mapGrid.appendChild(createSkinCard('mapSkin',item));

  ballGrid.textContent='';
  for(const item of BALL_SKIN_LIST)ballGrid.appendChild(createSkinCard('ballSkin',item));

  charGrid.textContent='';
  for(const item of CHAR_SKIN_LIST)charGrid.appendChild(createSkinCard('charSkin',item));

  trailGrid.textContent='';
  for(const item of TRAIL_SKIN_LIST)trailGrid.appendChild(createSkinCard('trailSkin',item));

  seg2.textContent='';
  for(const item of CHAR_SKIN_LIST){
    const b=document.createElement('button');
    b.type='button';
    b.dataset.charSkin2=item.id;
    b.setAttribute('aria-pressed','false');
    const lbl=document.createElement('span');
    lbl.textContent=item.label;
    b.appendChild(lbl);
    if(item.minLevel>1){
      const lv=document.createElement('span');
      lv.className='skin2-lvl';
      lv.textContent=`Lvl ${item.minLevel}`;
      b.appendChild(lv);
    }
    seg2.appendChild(b);
  }
}

let lastPreviewKey='';
function initSkinPreviews(){
  ensureSkinsDom();
  const season=currentSeason();
  const key=`${season.id}:${resolvedMapSkin()}`;
  if(lastPreviewKey===key)return;
  lastPreviewKey=key;
  for(const btn of document.querySelectorAll('[data-map-skin]')){
    const box=btn.querySelector('.skin-preview');
    if(!box)continue;
    box.textContent='';
    box.appendChild(buildMapPreviewSvg(btn.dataset.mapSkin));
  }
  for(const btn of document.querySelectorAll('[data-ball-skin]')){
    const box=btn.querySelector('.skin-preview');
    if(!box)continue;
    box.textContent='';
    box.appendChild(buildBallPreviewSvg(btn.dataset.ballSkin));
  }
  for(const btn of document.querySelectorAll('[data-char-skin]')){
    const box=btn.querySelector('.skin-preview');
    if(!box)continue;
    box.textContent='';
    box.appendChild(buildCharPreviewSvg(btn.dataset.charSkin));
  }
  for(const btn of document.querySelectorAll('[data-trail-skin]')){
    const box=btn.querySelector('.skin-preview');
    if(!box)continue;
    box.textContent='';
    box.appendChild(buildTrailPreviewSvg(btn.dataset.trailSkin));
  }
}

function updateSkinCardsState(selector,dataKey,kind,curPref,unlocked,lvl){
  const cat=SKIN_CATALOGS[kind];
  for(const b of document.querySelectorAll(selector)){
    const id=b.dataset[dataKey];
    const item=cat.meta[id];
    const minLvl=item?item.minLevel:1;
    const levelLocked=minLvl>1&&(!unlocked||lvl<minLvl);
    const selectable=unlocked&&!levelLocked;
    b.disabled=!selectable;
    b.classList.toggle('is-level-locked',levelLocked);
    b.setAttribute('aria-pressed',selectable&&id===curPref?'true':'false');

    const badge=b.querySelector('.skin-badge');
    if(badge){
      if(levelLocked){
        badge.textContent=`🔒 Lvl ${minLvl}`;
        badge.classList.add('is-lock');
        badge.hidden=false;
      }else if(item&&item.badge){
        badge.textContent=item.badge;
        badge.classList.remove('is-lock');
        badge.hidden=false;
      }else{
        badge.hidden=true;
        badge.classList.remove('is-lock');
      }
    }
    if(levelLocked){
      b.setAttribute('aria-label',`${item?item.label:id} – Ab Level ${minLvl}`);
      b.title=`Freigeschaltet ab Level ${minLvl}`;
    }else{
      b.removeAttribute('aria-label');
      b.removeAttribute('title');
    }
  }
}

function renderSkinsUI(){
  initSkinPreviews();
  const season=currentSeason();
  const unlocked=canUseSkins();
  const lvl=currentSkinLevel();

  const banner=$('seasonBanner');
  if(banner){
    const hint=season.hint?` (${season.hint})`:'';
    banner.textContent=`Aktuelle Saison: ${season.label}${hint} · Standard für „Saison-Standard“`;
  }

  const lvlBanner=$('skinLevelBanner');
  if(lvlBanner){
    if(!unlocked){
      lvlBanner.hidden=true;
    }else{
      const allRewards=getAllLevelRewards();
      const got=allRewards.filter(r=>r.minLevel<=lvl).length;
      const next=getNextLevelReward(lvl);
      if(next){
        const names=next.items.map(i=>i.label).join(' + ');
        lvlBanner.textContent=`Level ${lvl} · ${got} / ${allRewards.length} Belohnungen freigeschaltet · Nächstes Ziel (Lvl ${next.level}): ${names}`;
      }else{
        lvlBanner.textContent=`Level ${lvl} · Alle ${allRewards.length} Level-Belohnungen freigeschaltet!`;
      }
      lvlBanner.hidden=false;
    }
  }

  const lockBox=$('skinLockBox'),sections=$('skinSections');
  if(lockBox)lockBox.hidden=unlocked;
  if(sections)sections.classList.toggle('is-locked',!unlocked);

  const curMapPref=unlocked?mapSkinPref:'auto';
  const curBallPref=unlocked?ballSkinPref:'auto';
  const curCharPref=unlocked?charSkinPref:'auto';
  const curChar2Pref=unlocked?charSkin2Pref:'auto';
  const curTrailPref=unlocked?trailSkinPref:'none';

  updateSkinCardsState('[data-map-skin]','mapSkin','map',curMapPref,unlocked,lvl);
  updateSkinCardsState('[data-ball-skin]','ballSkin','ball',curBallPref,unlocked,lvl);
  updateSkinCardsState('[data-char-skin]','charSkin','char',curCharPref,unlocked,lvl);
  updateSkinCardsState('[data-trail-skin]','trailSkin','trail',curTrailPref,unlocked,lvl);

  for(const b of document.querySelectorAll('#charSkin2Seg button')){
    const id=b.dataset.charSkin2;
    const item=CHAR_SKIN_META[id];
    const minLvl=item?item.minLevel:1;
    const levelLocked=minLvl>1&&(!unlocked||lvl<minLvl);
    const selectable=unlocked&&!levelLocked;
    b.disabled=!selectable;
    b.classList.toggle('is-level-locked',levelLocked);
    b.setAttribute('aria-pressed',selectable&&id===curChar2Pref?'true':'false');
    const lvTag=b.querySelector('.skin2-lvl');
    if(lvTag)lvTag.hidden=!levelLocked;
    if(levelLocked)b.title=`Freigeschaltet ab Level ${minLvl}`;
    else b.removeAttribute('title');
  }

  const autoMapSub=document.querySelector('[data-map-skin="auto"] .skin-sub');
  if(autoMapSub)autoMapSub.textContent=`Aktuell: ${MAP_SKIN_META[season.mapSkin].label}`;
  const autoBallSub=document.querySelector('[data-ball-skin="auto"] .skin-sub');
  if(autoBallSub){
    const defBall=defaultBallSkinForMap(resolvedMapSkin());
    autoBallSub.textContent=`Aktuell: ${BALL_SKIN_META[defBall].label}`;
  }
  const autoCharSub=document.querySelector('[data-char-skin="auto"] .skin-sub');
  if(autoCharSub)autoCharSub.textContent=`Aktuell: ${CHAR_SKIN_META[season.charSkin].label}`;

  const mapHint=$('mapSkinHint');
  if(mapHint){
    const cur=activeMapSkin();
    const lbl=MAP_SKIN_META[cur]?.label||cur;
    mapHint.textContent=unlocked?`Aktiv: ${lbl}`:`Saison-Standard: ${lbl}`;
  }
  const ballHint=$('ballSkinHint');
  if(ballHint){
    const cur=activeBallSkin();
    const lbl=BALL_SKIN_META[cur]?.label||cur;
    ballHint.textContent=unlocked?`Aktiv: ${lbl}`:`Map-Standard: ${lbl}`;
  }
  const charHint=$('charSkinHint');
  if(charHint){
    const cur=resolvedCharSkin();
    const lbl=CHAR_SKIN_META[cur]?.label||cur;
    charHint.textContent=unlocked?`Aktiv: ${lbl}`:`Saison-Standard: ${lbl}`;
  }
  const trailHint=$('trailSkinHint');
  if(trailHint){
    const cur=resolvedTrailSkin();
    const lbl=TRAIL_SKIN_META[cur]?.label||cur;
    trailHint.textContent=unlocked?`Aktiv: ${lbl}`:'Standard';
  }
  const char2Hint=$('charSkin2Hint');
  if(char2Hint){
    const cur=resolvedCharSkin2();
    const lbl=CHAR_SKIN_META[cur]?.label||cur;
    char2Hint.textContent=unlocked?`Aktiv: ${lbl}`:`Saison-Standard: ${lbl}`;
  }

  const inOnline=typeof mode!=='undefined'&&mode==='online'&&typeof room!=='undefined'&&!!room;
  const host=typeof isHost==='function'&&isHost();
  const mapNote=$('mapSkinOnlineNote');
  if(mapNote){
    mapNote.hidden=!inOnline;
    if(inOnline){
      const curLabel=MAP_SKIN_META[activeMapSkin()]?.label||activeMapSkin();
      if(host){
        mapNote.textContent=unlocked
          ?`Du bist Host – deine Map-Auswahl gilt für alle im Raum (aktuell: ${curLabel}).`
          :`Du bist Host – im Gastmodus gilt der Saison-Standard (${curLabel}). Melde dich an, um die Map zu wechseln.`;
      }else{
        mapNote.textContent=unlocked
          ?`Im Online-Raum legt der Host die Map fest (aktuell: ${curLabel}). Deine Auswahl gilt lokal und als Host.`
          :`Im Online-Raum legt der Host die Map fest (aktuell: ${curLabel}).`;
      }
    }
  }
  const ballNote=$('ballSkinOnlineNote');
  if(ballNote){
    ballNote.hidden=!inOnline;
    if(inOnline){
      const curLabel=BALL_SKIN_META[activeBallSkin()]?.label||activeBallSkin();
      if(host){
        ballNote.textContent=unlocked
          ?`Du bist Host – dein Ball-Skin gilt für alle im Raum (aktuell: ${curLabel}).`
          :`Du bist Host – im Gastmodus gilt der Standard-Ball (${curLabel}).`;
      }else{
        ballNote.textContent=unlocked
          ?`Im Online-Raum legt der Host den Ball-Skin fest (aktuell: ${curLabel}).`
          :`Im Online-Raum legt der Host den Ball-Skin fest (aktuell: ${curLabel}).`;
      }
    }
  }
  const charNote=$('charSkinOnlineNote');
  if(charNote){
    charNote.hidden=!inOnline;
    if(inOnline){
      charNote.textContent=unlocked
        ?'Dein Charakter-Skin ist für alle Spieler und Zuschauer sichtbar.'
        :'Im Gastmodus trägt dein Klecks den Saison-Standard. Melde dich an für eigene Kosmetiks.';
    }
  }
  const trailNote=$('trailSkinOnlineNote');
  if(trailNote){
    trailNote.hidden=!inOnline;
    if(inOnline){
      trailNote.textContent=unlocked
        ?'Deine Klecks-Spur ist für alle Spieler und Zuschauer sichtbar.'
        :'Im Gastmodus gilt die Standard-Spur. Melde dich an für eigene Spuren.';
    }
  }
}
