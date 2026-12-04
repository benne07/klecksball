/* Klecksball – Töne über die Web Audio API */

/* Ton */
let ac=null,muted=false;
const initAudio=()=>{if(ac)return;try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}};
function sfx(f,d=.09,type='sine',v=.16){
  if(muted||!ac)return;
  try{const n=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(f*.55,n+d);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+d);o.connect(g).connect(ac.destination);o.start(n);o.stop(n+d+.02)}catch(e){}
}
function boomSnd(){
  if(muted||!ac)return;
  try{const n=ac.currentTime,len=ac.sampleRate*.7|0,buf=ac.createBuffer(1,len,ac.sampleRate),d=buf.getChannelData(0);
    for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.2);
    const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();f.type='lowpass';f.frequency.value=900;g.gain.value=.5;
    s.buffer=buf;s.connect(f).connect(g).connect(ac.destination);s.start(n)}catch(e){}
  sfx(110,.6,'sine',.3);
}
