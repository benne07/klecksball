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
