/* Klecksball – Töne über die Web Audio API */

/* Ton und Soundeffekt-Lautstärke */
const AUDIO_KEY='klecks-audio';
const AUDIO_DEFAULT={muted:false,sfxVolume:1};
let ac=null,muted=AUDIO_DEFAULT.muted,sfxVolume=AUDIO_DEFAULT.sfxVolume;
function clampVolume(v){
  if(!Number.isFinite(v))return AUDIO_DEFAULT.sfxVolume;
  return Math.round(Math.min(1,Math.max(0,v))*100)/100;
}
function loadAudioSettings(){
  muted=AUDIO_DEFAULT.muted;
  sfxVolume=AUDIO_DEFAULT.sfxVolume;
  try{
    const raw=localStorage.getItem(AUDIO_KEY);
    if(!raw)return;
    const d=JSON.parse(raw);
    if(!d||typeof d!=='object')return;
    if(typeof d.muted==='boolean')muted=d.muted;
    if(typeof d.sfxVolume==='number'&&Number.isFinite(d.sfxVolume)&&d.sfxVolume>=0&&d.sfxVolume<=1){
      sfxVolume=clampVolume(d.sfxVolume);
    }
  }catch(e){}
}
function saveAudioSettings(){
  try{localStorage.setItem(AUDIO_KEY,JSON.stringify({muted,sfxVolume}))}catch(e){}
}
function setAudioMuted(m){
  muted=Boolean(m);
  saveAudioSettings();
}
function setSfxVolume(v){
  sfxVolume=clampVolume(v);
  saveAudioSettings();
}
function resetAudioSettings(){
  muted=AUDIO_DEFAULT.muted;
  sfxVolume=AUDIO_DEFAULT.sfxVolume;
  try{localStorage.removeItem(AUDIO_KEY)}catch(e){}
}
loadAudioSettings();

const initAudio=()=>{
  if(ac){
    if(ac.state==='suspended')ac.resume().catch(()=>{});
    return;
  }
  try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}
};
function sfx(f,d=.09,type='sine',v=.16){
  if(muted||!ac||sfxVolume<=0)return;
  try{
    const n=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();
    const startG=Math.max(.0001,v*sfxVolume);
    const endG=Math.max(.0001,Math.min(.001,startG*.05));
    o.type=type;o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(f*.55,n+d);
    g.gain.setValueAtTime(startG,n);g.gain.exponentialRampToValueAtTime(endG,n+d);
    o.connect(g).connect(ac.destination);o.start(n);o.stop(n+d+.02);
  }catch(e){}
}
function boomSnd(){
  if(muted||!ac||sfxVolume<=0)return;
  try{const n=ac.currentTime,len=ac.sampleRate*.7|0,buf=ac.createBuffer(1,len,ac.sampleRate),d=buf.getChannelData(0);
    for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.2);
    const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();f.type='lowpass';f.frequency.value=900;g.gain.value=.5*sfxVolume;
    s.buffer=buf;s.connect(f).connect(g).connect(ac.destination);s.start(n)}catch(e){}
  sfx(110,.6,'sine',.3);
}
function playTestSfx(){
  initAudio();
  if(muted||!ac||sfxVolume<=0)return;
  sfx(520,.09,'sine',.16);
  setTimeout(()=>sfx(780,.14,'triangle',.16),70);
}
