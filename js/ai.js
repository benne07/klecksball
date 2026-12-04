/* Klecksball – Computergegner */

/* KI: sagt die Landestelle voraus und stellt sich so, dass der Ball zurück übers Netz geht */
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
  if(ball.held){ai.tx=server===1?ball.x+24:620;return}
  if(state!=='play'){ai.tx=620;return}
  const px=predict();
  if(px>NX-8){
    const need=(Math.max(px,NX+20)-NX+130)/AIR;
    ai.off=Math.min(30,Math.max(8,need/SPD*(R+BR)));
    if(touches[1]===0&&px<NX+70)ai.off=Math.max(ai.off,14);
    ai.tx=px+ai.off+ai.err;
  }else ai.tx=620+ai.err*.3;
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

/* KI für 2v2: füllt freie Plätze auf beiden Seiten mit passender Aufgabenteilung */
function aiReroll4(){
  const d=DIFF[diff];
  for(const a of ai4){a.err=(Math.random()*2-1)*d.err;a.wantJump=Math.random()<d.jump;a.dashFar=Math.random()<d.dash;a.fire=Math.random()<d.fire;a.serveT=45}
}
function aiThink2v2(idx){
  const a=ai4[idx],b=B4[idx],s=b.side,toNet=s?-1:1,homeX=START_X4[idx];
  const mateIdx=s?(idx===2?3:2):(idx===0?1:0),mate=B4[mateIdx],isFront=idx===1||idx===3;
  if(ball.held){
    a.tx=(server===s&&!isFront&&!occ[mateIdx])?ball.x-toNet*24:homeX;
    return;
  }
  if(state!=='play'){a.tx=homeX;return}
  const px=predict();
  if(s?px>NX-8:px<NX+8){
    const myBall=!occ[mateIdx]?(isFront?Math.abs(px-NX)<195:Math.abs(px-NX)>=195):(Math.abs(px-b.x)<Math.abs(px-mate.x)-10||Math.abs(px-mate.x)>120);
    if(myBall){
      const need=(Math.max(20,Math.abs(px-NX))+130)/AIR;
      a.off=Math.min(30,Math.max(8,need/SPD*(R+BR)));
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
    if(a.wantJump&&b.onG&&Math.abs(ball.x-NX)<260){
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
