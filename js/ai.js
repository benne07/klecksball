/* Klecksball – Computergegner (inkl. adaptiver Spielstil-Anpassung) */

const mkStyle=()=>({samples:0,netBias:.5,aggro:.25,airBias:.3,shotDepth:.5,shotSamples:0});
let aiStyle=[mkStyle(),mkStyle()],slotNetBias=[.5,.5,.5,.5];
const ADAPT_W={leicht:.35,normal:.7,profi:1};
function resetAiStyle(){aiStyle=[mkStyle(),mkStyle()];slotNetBias=[.5,.5,.5,.5]}
const adaptFactor=st=>(ADAPT_W[diff]||.7)*Math.min(1,(st.samples+st.shotSamples)/6);
const ema=(v,x,a=.22)=>v*(1-a)+x*a;

function aiObservePos(){
  if(state!=='play'||ball.held||t%10!==0)return;
  if(mode==='ki'){
    const nd=Math.max(0,Math.min(1,1-Math.abs(P.x-NX)/NX));
    aiStyle[0].netBias=ema(aiStyle[0].netBias,nd,.15);
    slotNetBias[0]=ema(slotNetBias[0],nd,.18);
  }else if(is2v2()&&role==='host'){
    for(let i=0;i<4;i++){
      if(!occ[i])continue;
      const b=B4[i],nd=Math.max(0,Math.min(1,1-Math.abs(b.x-NX)/NX));
      slotNetBias[i]=ema(slotNetBias[i],nd,.2);
      aiStyle[b.side].netBias=ema(aiStyle[b.side].netBias,nd,.15);
    }
  }
}
function aiObserveHit(b,idx,pwr){
  const human=mode==='ki'?b.side===0:(is2v2()&&role==='host'&&occ[idx]===1);
  if(!human)return;
  const st=aiStyle[b.side],nd=Math.max(0,Math.min(1,1-Math.abs(b.x-NX)/NX));
  st.samples++;
  st.netBias=ema(st.netBias,nd,.25);
  st.aggro=ema(st.aggro,pwr===2?1:pwr===1?.65:0,.28);
  st.airBias=ema(st.airBias,b.onG?0:1,.25);
  if(idx>=0&&idx<4)slotNetBias[idx]=ema(slotNetBias[idx],nd,.28);
}
function aiObserveCross(fromSide){
  const hasHuman=mode==='ki'?fromSide===0:(is2v2()&&role==='host'&&((fromSide===0&&(occ[0]||occ[1]))||(fromSide===1&&(occ[2]||occ[3]))));
  if(!hasHuman)return;
  const px=predict(),oppSide=1-fromSide;
  if(oppSide?px<=NX:px>=NX)return;
  const depth=Math.max(0,Math.min(1,Math.abs(px-NX)/NX)),st=aiStyle[fromSide];
  st.shotSamples++;st.shotDepth=ema(st.shotDepth,depth,.3);
}

function aiRerollEntry(entry,opp){
  const d=DIFF[diff],k=opp?adaptFactor(opp):0;
  entry.err=(Math.random()*2-1)*d.err;
  const jmp=Math.min(.98,d.jump+k*Math.max(0,opp.airBias-.45)*.3);
  const dsh=d.dash>0?Math.min(.95,d.dash+k*Math.max(0,opp.aggro-.35)*.45):0;
  const fir=d.fire>0?Math.min(.9,d.fire+k*Math.max(0,.45-opp.aggro)*.35):0;
  entry.wantJump=Math.random()<jmp;
  entry.dashFar=Math.random()<dsh;
  entry.fire=Math.random()<fir;
}
function aiTargetPastNet(opp){
  const k=adaptFactor(opp),bias=opp.netBias-.5;
  const delta=bias>=0?k*NX*.38*(bias*2):-k*NX*.24*(-bias*2);
  return Math.max(55,Math.min(NX*.85,130+delta));
}
function aiBaseX(side,homeX,opp){
  const k=adaptFactor(opp),toNet=side?-1:1;
  const depthX=NX-toNet*(NX*(.26+opp.shotDepth*.54)+k*Math.max(0,opp.aggro-.35)*45);
  const raw=homeX*(1-k)+depthX*k;
  const lo=side?NX+R+12:R+12,hi=side?W-R-12:NX-R-12;
  return Math.max(lo,Math.min(hi,raw));
}

/* KI: sagt die Landestelle voraus und stellt sich so, dass der Ball zurück übers Netz geht */
function aiReroll(){aiRerollEntry(ai,aiStyle[0])}
function predict(){
  let x=ball.x,y=ball.y,vx=ball.vx,vy=ball.vy;
  for(let i=0;i<260;i++){
    vy+=GRAV;x+=vx;y+=vy;
    if(x<BR){x=BR;vx=-vx}
    if(x>W-BR){x=W-BR;vx=-vx}
    if(y>NT-BR&&Math.abs(x-NX)<NW+BR){vx=-vx;x+=vx*2}
    if(vy>0&&y>=HITY)return x;
  }
  return x;
}
function aiThink(){
  const opp=aiStyle[0],base=aiBaseX(1,620,opp);
  if(ball.held){ai.tx=server===1?ball.x+24:620;return}
  if(state!=='play'){ai.tx=620;return}
  const px=predict();
  if(px>NX-8){
    const need=(Math.max(px,NX+20)-NX+aiTargetPastNet(opp))/AIR;
    ai.off=Math.min(35,Math.max(8,need/SPD*(R+BR)));
    if(touches[1]===0&&px<NX+70)ai.off=Math.max(ai.off,14);
    ai.tx=px+ai.off+ai.err;
  }else ai.tx=base+ai.err*.3;
}
function aiUpdate(){
  const d=DIFF[diff];
  if(--ai.t<=0){ai.t=d.react;aiThink()}
  const dx=ai.tx-A.x,mv=Math.abs(dx)>3?Math.sign(dx):0;
  let j=false;
  if(state==='play'&&ball.held&&server===1){if(--ai.serveT<=0&&Math.abs(dx)<5)j=true}
  else if(state==='play'&&ball.x>NX&&ai.wantJump&&A.onG&&ball.x<NX+230){
    const rx=ball.x-A.x;
    if(ball.y<A.y-80&&ball.y>A.y-200&&Math.abs(rx+ai.off)<26&&ball.vy>-2)j=true;
  }
  /* Doppelsprung: in der Luft nachlegen, wenn der Ball noch zu hoch ist (ab Stufe Normal) */
  if(!j&&state==='play'&&!A.onG&&!A.dj&&A.vy>-1&&d.jump>=.5&&ball.x>NX&&Math.abs(ball.x-A.x+ai.off)<45&&ball.y<A.y-70&&ball.y>A.y-190)j=true;
  if(state==='play'&&!ball.held&&A.dashCd<=0){
    if(ai.dashFar&&Math.abs(dx)>120&&ball.x>NX-40){startDash(A,Math.sign(dx));ai.dashFar=false}
    else if(ai.fire&&!A.onG&&ball.x>NX&&ball.x<A.x+10&&ball.x>A.x-80&&ball.y<A.y&&ball.y>A.y-110){startDash(A,-1);ai.fire=false}
  }
  moveBlob(A,mv<0,mv>0,j,d.spd);
}

/* KI für 2v2: füllt freie Plätze auf beiden Seiten mit adaptiver Rollen- und Gegneranpassung */
function aiReroll4(){
  for(let i=0;i<4;i++){
    const side=i<2?0:1;
    aiRerollEntry(ai4[i],aiStyle[1-side]);
    ai4[i].serveT=45;
  }
}
function aiThink2v2(idx){
  const a=ai4[idx],b=B4[idx],s=b.side,toNet=s?-1:1,opp=aiStyle[1-s];
  const mateIdx=s?(idx===2?3:2):(idx===0?1:0),mate=B4[mateIdx],isFront=idx===1||idx===3;
  const mateHuman=!!occ[mateIdx],mateNet=slotNetBias[mateIdx];
  const compHome=mateHuman?NX-toNet*NX*(.28+mateNet*.55):START_X4[idx];
  const homeX=mateHuman?compHome:aiBaseX(s,START_X4[idx],opp);
  if(ball.held){
    a.tx=(server===s&&!isFront&&!mateHuman)?ball.x-toNet*24:START_X4[idx];
    return;
  }
  if(state!=='play'){a.tx=homeX;return}
  const px=predict();
  if(s?px>NX-8:px<NX+8){
    let myBall;
    if(!mateHuman){
      myBall=isFront?Math.abs(px-NX)<NX*.5:Math.abs(px-NX)>=NX*.5;
    }else{
      const distMe=Math.abs(px-b.x),distMate=Math.abs(px-mate.x);
      const zonePref=mateNet>.55?Math.abs(px-NX)>=NX*.42:mateNet<.4?Math.abs(px-NX)<=NX*.55:false;
      myBall=distMe<distMate-10||distMate>NX*.3||(zonePref&&distMe<distMate+40);
    }
    if(myBall){
      const need=(Math.max(20,Math.abs(px-NX))+aiTargetPastNet(opp))/AIR;
      a.off=Math.min(35,Math.max(8,need/SPD*(R+BR)));
      if(touches[s]===0&&Math.abs(px-NX)<70)a.off=Math.max(a.off,14);
      a.tx=px-toNet*a.off+a.err;
    }else a.tx=homeX+a.err*.25;
  }else a.tx=homeX+a.err*.3;
}
function aiUpdate2v2(idx){
  const d=DIFF[diff],a=ai4[idx],b=B4[idx],s=b.side,toNet=s?-1:1;
  const mateIdx=s?(idx===2?3:2):(idx===0?1:0),isFront=idx===1||idx===3;
  if(--a.t<=0){a.t=d.react;aiThink2v2(idx)}
  const dx=a.tx-b.x,mv=Math.abs(dx)>3?Math.sign(dx):0;
  let j=false;
  if(state==='play'&&ball.held&&server===s){if(!isFront&&!occ[mateIdx]&&--a.serveT<=0&&Math.abs(dx)<5)j=true}
  else if(state==='play'&&(s?ball.x>NX:ball.x<NX)){
    if(a.wantJump&&b.onG&&Math.abs(ball.x-NX)<NX*.7){
      const rx=ball.x-b.x;
      if(ball.y<b.y-80&&ball.y>b.y-200&&Math.abs(rx-toNet*a.off)<26&&ball.vy>-2)j=true;
    }
    if(!j&&!b.onG&&!b.dj&&b.vy>-1&&d.jump>=.5&&Math.abs(ball.x-b.x-toNet*a.off)<45&&ball.y<b.y-70&&ball.y>b.y-190)j=true;
  }
  if(state==='play'&&!ball.held&&b.dashCd<=0){
    if(a.dashFar&&Math.abs(dx)>120&&(s?ball.x>NX-40:ball.x<NX+40)){startDash(b,Math.sign(dx));a.dashFar=false}
    else if(a.fire&&!b.onG&&(s?ball.x>NX&&ball.x<b.x+10&&ball.x>b.x-80:ball.x<NX&&ball.x>b.x-10&&ball.x<b.x+80)&&ball.y<b.y&&ball.y>b.y-110){startDash(b,toNet);a.fire=false}
  }
  moveBlob(b,mv<0,mv>0,j,d.spd);
}
