/* Klecksball – Skins, Kosmetiks, Saison-Standard und Vorschauen */

const SEASONS={
  weihnachten:{id:'weihnachten',label:'Weihnachten',mapSkin:'weihnachten',charSkin:'santa',hint:'bis 27.12.'},
  standard:{id:'standard',label:'Strand',mapSkin:'strand',charSkin:'none',hint:''}
};
const MAP_SKIN_META={
  auto:{label:'Saison-Standard',sub:''},
  weihnachten:{label:'Weihnachten',sub:'Schnee & Lebkuchenball'},
  strand:{label:'Strand',sub:'Sand & Wasserball'}
};
const CHAR_SKIN_META={
  auto:{label:'Saison-Standard',sub:''},
  santa:{label:'Weihnachtsmütze',sub:'Rote Zipfelmütze'},
  none:{label:'Ohne',sub:'Klassischer Klecks'}
};

const MAP_SKIN_KEY='klecks-map-skin';
const CHAR_SKIN_KEY='klecks-char-skin';
const CHAR_SKIN2_KEY='klecks-char-skin-2';
const LEGACY_THEME_KEY='klecks-theme';

function currentSeason(d=new Date()){
  return isChristmasDate(d)?SEASONS.weihnachten:SEASONS.standard;
}
const defaultSeasonMapSkin=()=>currentSeason().mapSkin;
const defaultSeasonCharSkin=()=>currentSeason().charSkin;

let mapSkinPref='auto',mapSkinSaved=false;
let charSkinPref='auto',charSkinSaved=false;
let charSkin2Pref='auto',charSkin2Saved=false;

(function loadSavedSkins(){
  try{
    const ms=localStorage.getItem(MAP_SKIN_KEY);
    if(MAP_SKIN_PREFS.includes(ms)){mapSkinPref=ms;mapSkinSaved=true}
    else{
      const legacy=localStorage.getItem(LEGACY_THEME_KEY);
      if(MAP_SKIN_PREFS.includes(legacy)){mapSkinPref=legacy;mapSkinSaved=true}
    }
    const cs=localStorage.getItem(CHAR_SKIN_KEY);
    if(CHAR_SKIN_PREFS.includes(cs)){charSkinPref=cs;charSkinSaved=true}
    const cs2=localStorage.getItem(CHAR_SKIN2_KEY);
    if(CHAR_SKIN_PREFS.includes(cs2)){charSkin2Pref=cs2;charSkin2Saved=true}
  }catch(e){}
})();

function applySkinConfig(c){
  const s=c&&c.skins;
  if(!s)return;
  if(!mapSkinSaved)mapSkinPref=MAP_SKIN_PREFS.includes(s.map)?s.map:'auto';
  if(!charSkinSaved)charSkinPref=CHAR_SKIN_PREFS.includes(s.character)?s.character:'auto';
  if(!charSkin2Saved)charSkin2Pref=CHAR_SKIN_PREFS.includes(s.character)?s.character:'auto';
}
applySkinConfig(CFG);

const sanitizeMapSkin=v=>MAP_SKINS.includes(v)?v:'';
const sanitizeCharSkin=v=>CHAR_SKINS.includes(v)?v:'';

const resolvedMapSkin=()=>mapSkinPref==='auto'?defaultSeasonMapSkin():mapSkinPref;
function activeMapSkin(){
  if(mode==='online'&&typeof room!=='undefined'&&room&&typeof isHost==='function'&&!isHost()&&onlineMapSkin){
    return onlineMapSkin;
  }
  return resolvedMapSkin();
}
const isChristmasMap=()=>activeMapSkin()==='weihnachten';
const isChristmas=()=>isChristmasMap();

const resolvedCharSkin=()=>charSkinPref==='auto'?defaultSeasonCharSkin():charSkinPref;
const resolvedCharSkin2=()=>charSkin2Pref==='auto'?defaultSeasonCharSkin():charSkin2Pref;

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
const hasBlobHat=(b,idx)=>blobCharSkin(b,idx)==='santa';

function syncLocalSkinsOnline(mapChanged,charChanged){
  if(mode!=='online'||typeof room==='undefined'||!room||typeof role==='undefined'||!role)return;
  if(typeof isHost==='function'&&isHost()){
    if(mapChanged||charChanged){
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
    if(typeof room.sendSkin==='function')room.sendSkin(resolvedCharSkin());
  }
}

function setMapSkin(id,save=true){
  if(!MAP_SKIN_PREFS.includes(id))return;
  mapSkinPref=id;
  if(save){mapSkinSaved=true;try{localStorage.setItem(MAP_SKIN_KEY,id)}catch(e){}}
  if(typeof applyThemeUI==='function')applyThemeUI();
  if(typeof state!=='undefined'&&state==='intro'&&typeof intro==='function')intro();
  syncLocalSkinsOnline(true,false);
}

function setCharSkin(id,save=true){
  if(!CHAR_SKIN_PREFS.includes(id))return;
  charSkinPref=id;
  if(save){charSkinSaved=true;try{localStorage.setItem(CHAR_SKIN_KEY,id)}catch(e){}}
  renderSkinsUI();
  syncLocalSkinsOnline(false,true);
}

function setCharSkin2(id,save=true){
  if(!CHAR_SKIN_PREFS.includes(id))return;
  charSkin2Pref=id;
  if(save){charSkin2Saved=true;try{localStorage.setItem(CHAR_SKIN2_KEY,id)}catch(e){}}
  renderSkinsUI();
}

function resetSkinsToDefault(){
  mapSkinSaved=false;charSkinSaved=false;charSkin2Saved=false;
  try{
    localStorage.removeItem(MAP_SKIN_KEY);
    localStorage.removeItem(CHAR_SKIN_KEY);
    localStorage.removeItem(CHAR_SKIN2_KEY);
    localStorage.removeItem(LEGACY_THEME_KEY);
  }catch(e){}
  const defMap=CFG&&CFG.skins&&MAP_SKIN_PREFS.includes(CFG.skins.map)?CFG.skins.map:'auto';
  const defChar=CFG&&CFG.skins&&CHAR_SKIN_PREFS.includes(CFG.skins.character)?CFG.skins.character:'auto';
  mapSkinPref=defMap;charSkinPref=defChar;charSkin2Pref=defChar;
  if(typeof applyThemeUI==='function')applyThemeUI();
  if(typeof state!=='undefined'&&state==='intro'&&typeof intro==='function')intro();
  syncLocalSkinsOnline(true,true);
}

/* SVG-Vorschauen für Skins und Kosmetiks */
function skinSvgEl(tag,attrs){
  const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
  if(attrs)for(const k in attrs)el.setAttribute(k,String(attrs[k]));
  return el;
}

function buildMapPreviewSvg(skinId){
  const resolved=skinId==='auto'?defaultSeasonMapSkin():skinId;
  const xmas=resolved==='weihnachten';
  const svg=skinSvgEl('svg',{viewBox:'0 0 120 68','aria-hidden':'true'});
  if(xmas){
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

function buildCharPreviewSvg(skinId){
  const resolved=skinId==='auto'?defaultSeasonCharSkin():skinId;
  const santa=resolved==='santa';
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
  if(santa){
    svg.append(
      skinSvgEl('path',{d:'M25 26 Q33 10 23 11 Q42 13 55 26 Z',fill:'#e2272f',stroke:'#072530','stroke-width':1.5,'stroke-linejoin':'round'}),
      skinSvgEl('circle',{cx:23,cy:11,r:4.5,fill:'#fff',stroke:'#072530','stroke-width':1.3}),
      skinSvgEl('rect',{x:23,y:23,width:34,height:6,rx:3,fill:'#fff',stroke:'#072530','stroke-width':1.3})
    );
  }
  return svg;
}

let lastPreviewSeason='';
function initSkinPreviews(){
  const season=currentSeason();
  if(lastPreviewSeason===season.id)return;
  lastPreviewSeason=season.id;
  for(const btn of document.querySelectorAll('[data-map-skin]')){
    const box=btn.querySelector('.skin-preview');
    if(!box)continue;
    box.textContent='';
    box.appendChild(buildMapPreviewSvg(btn.dataset.mapSkin));
  }
  for(const btn of document.querySelectorAll('[data-char-skin]')){
    const box=btn.querySelector('.skin-preview');
    if(!box)continue;
    box.textContent='';
    box.appendChild(buildCharPreviewSvg(btn.dataset.charSkin));
  }
}

function renderSkinsUI(){
  initSkinPreviews();
  const season=currentSeason();
  const banner=$('seasonBanner');
  if(banner){
    const hint=season.hint?` (${season.hint})`:'';
    banner.textContent=`Aktuelle Saison: ${season.label}${hint} · Standard für „Saison-Standard“`;
  }

  for(const b of document.querySelectorAll('[data-map-skin]')){
    b.setAttribute('aria-pressed',b.dataset.mapSkin===mapSkinPref?'true':'false');
  }
  for(const b of document.querySelectorAll('[data-char-skin]')){
    b.setAttribute('aria-pressed',b.dataset.charSkin===charSkinPref?'true':'false');
  }
  for(const b of document.querySelectorAll('#charSkin2Seg button')){
    b.setAttribute('aria-pressed',b.dataset.charSkin2===charSkin2Pref?'true':'false');
  }

  const autoMapSub=document.querySelector('[data-map-skin="auto"] .skin-sub');
  if(autoMapSub)autoMapSub.textContent=`Aktuell: ${MAP_SKIN_META[season.mapSkin].label}`;
  const autoCharSub=document.querySelector('[data-char-skin="auto"] .skin-sub');
  if(autoCharSub)autoCharSub.textContent=`Aktuell: ${CHAR_SKIN_META[season.charSkin].label}`;

  const mapHint=$('mapSkinHint');
  if(mapHint){
    const cur=activeMapSkin();
    mapHint.textContent=`Aktiv: ${MAP_SKIN_META[cur]?.label||cur}`;
  }
  const charHint=$('charSkinHint');
  if(charHint){
    const cur=resolvedCharSkin();
    charHint.textContent=`Aktiv: ${CHAR_SKIN_META[cur]?.label||cur}`;
  }
  const char2Hint=$('charSkin2Hint');
  if(char2Hint){
    const cur=resolvedCharSkin2();
    char2Hint.textContent=`Aktiv: ${CHAR_SKIN_META[cur]?.label||cur}`;
  }

  const inOnline=typeof mode!=='undefined'&&mode==='online'&&typeof room!=='undefined'&&!!room;
  const host=typeof isHost==='function'&&isHost();
  const mapNote=$('mapSkinOnlineNote');
  if(mapNote){
    mapNote.hidden=!inOnline;
    if(inOnline){
      const curLabel=MAP_SKIN_META[activeMapSkin()]?.label||activeMapSkin();
      mapNote.textContent=host
        ?`Du bist Host – deine Map-Auswahl gilt für alle im Raum (aktuell: ${curLabel}).`
        :`Im Online-Raum legt der Host die Map fest (aktuell: ${curLabel}). Deine Auswahl gilt lokal und als Host.`;
    }
  }
  const charNote=$('charSkinOnlineNote');
  if(charNote){
    charNote.hidden=!inOnline;
    if(inOnline)charNote.textContent='Dein Charakter-Skin ist für alle Spieler und Zuschauer sichtbar.';
  }
}
