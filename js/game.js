/* Klecksball – Spielablauf: Ballwechsel, Punkte, Klecks- und Ballphysik, ein Spielschritt */

/* Spielablauf */
function resetBlobs4(){
  B4=[mk(START_X4[0],0,0),mk(START_X4[1],0,1),mk(START_X4[2],1,2),mk(START_X4[3],1,3)];
  if(typeof tgt4!=='undefined')for(let i=0;i<4;i++){tgt4[i].x=B4[i].x;tgt4[i].y=B4[i].y;tgt4[i].vx=tgt4[i].vy=0}
}
function resetRally(){
  syncCourt();
  P=mk(175,0,0);A=mk(625,1,2);resetBlobs4();
  ball=newBall(serveX(server),serveY(),0,0,true,0);
  touches=[0,0];lastSide=-1;cool=[0,0,0,0];sideCool=[0,0];ballSide=server;dashReq[0]=dashReq[1]=0;
  ai.serveT=45;ai.t=0;aiReroll();aiReroll4();clearReact();state='play';
  if(mode==='online'){rally++;ballOwner=is2v2()?0:server;ballK+=5;lastH=-1;ballOff.x=ballOff.y=0;if(typeof groundGrace!=='undefined'){groundGrace=0;groundPend=null}if(typeof resumeSync!=='undefined')resumeSync=15;sendNow=true}
}
function newGame(){
  if(mode==='online'&&(!isHost()||!hasEnoughPlayers()))return;
  if(mode==='online'){
    if(isHost()&&typeof nextOnlineMatchId==='function')matchId=nextOnlineMatchId();
  }else if(typeof nextOfflineMatchId==='function'){
    matchId=nextOfflineMatchId(mode==='ki'?'ki':'local');
  }
  if(typeof markMatchStarted==='function')markMatchStarted();
  score=[0,0];server=0;hud();resetPU();resetAiStyle();resetRally();hideOv();if(mode==='online')netLogStart();
}
const msgText=w=>mode==='ki'?(w===0?'Punkt für dich!':'Punkt für die KI'):is2v2()?`Punkt für Team ${RB[w]}!`:`Punkt für ${RB[w]}!`;
function startReact(w,ry){
  react.w=w?1:0;react.max=REACT_DUR;react.t=REACT_DUR;react.id++;
  if(ry!==undefined)react.ry=ry;
}
function clearReact(){react.t=0;react.ry=-1}
function point(w,why,ground=false){
  score[w]++;server=w;state='dead';pauseT=85;hud(w);
  msg.w=w;msg.b=why;msg.t=85;
  if(ground)startReact(w,typeof rally!=='undefined'?rally:-1);else clearReact();
  sfx(w===0||mode!=='ki'?660:220,.3,'triangle',.2);
}
function winText(w){
  if(mode==='ki')return w===0?'Gewonnen!':'Die KI gewinnt';
  if(is2v2())return`Team ${RB[w]} gewinnt!`;
  return`${RB[w]} gewinnt!`;
}
function afterPoint(){
  const w=score[0]>score[1]?0:1;
  if(score[w]>=CFG.rules.pointsToWin&&score[w]-score[1-w]>=CFG.rules.winLead){
    state='over';sfx(880,.6,'triangle',.22);
    const extra=mode==='ki'?` auf Stufe ${DIFF[diff].name}.`+(w===0&&diff!=='profi'?' Probier mal die nächste Stufe.':''):'.';
    if(mode==='online'){
      sendNow=true;
      netLogFinish('over');
      hostOverlay();
      if(!is2v2()&&typeof onOnline1v1MatchOver==='function')onOnline1v1MatchOver(w,score[0],score[1],matchId);
      else if(is2v2()){
        if(typeof trackFinishedMatch==='function')trackFinishedMatch({modeType:'online_2v2',winnerSide:w,scoreRed:score[0],scoreBlue:score[1],matchId});
        if(typeof awardMatchXp==='function')awardMatchXp({modeType:'online_2v2',winnerSide:w,matchId});
      }
    }else{
      showOv(winText(w),`Endstand ${score[0]} : ${score[1]}`+extra,'Nochmal',newGame);
      if(typeof trackFinishedMatch==='function')trackFinishedMatch({modeType:mode,difficulty:mode==='ki'?diff:'',winnerSide:w,scoreRed:score[0],scoreBlue:score[1],matchId});
      if(typeof awardMatchXp==='function')awardMatchXp({modeType:mode,winnerSide:w,matchId});
    }
  }else resetRally();
}
function touch(side){
  if(state!=='play')return;
  if(lastSide!==side){touches=[0,0];lastSide=side}
  touches[side]++;
  if(touches[side]>CFG.rules.maxTouches){const n=numWord(CFG.rules.maxTouches+1);scoreTo(1-side,n[0].toUpperCase()+n.slice(1)+' Berührungen auf einer Seite')}
  else if(is2v2())aiReroll4();
  else if(side===1)aiReroll();
}

/* Dash: kurzer Sprint, der den nächsten Ballkontakt verstärkt (in der Luft: Feuerball) */
function startDash(b,dir){
  if(b.dashCd>0)return;
  b.dash=sec(CFG.player.dashDuration);b.dashDir=dir;b.dashCd=sec(CFG.player.dashCooldown);b.pw=20;b.pwLvl=0;b.pwDir=dir;
  fx('dust',b.x,b.y+R);
}
function moveBlob(b,l,r,j,f=1){
  const pc=CFG.player,pu=CFG.powerUps;
  const ef=(effOn(b.side,'turbo')?pu.turbo.factor:1)*(effOn(b.side,'slow')?pu.slow.factor:1),jf=effOn(b.side,'jump')?pu.jump.factor:1;
  const sp=pc.runSpeed*f*ef;
  if(b.dashCd>0)b.dashCd--;
  if(b.pw>0)b.pw--;
  if(b.dash>0){b.vx=b.dashDir*pc.dashSpeed*ef;b.dash--}
  else b.vx=(r?sp:0)-(l?sp:0);
  if(l&&!r)b.faceDir=-1;else if(r&&!l)b.faceDir=1;
  if(j&&b.onG){b.vy=-pc.jumpSpeed*jf;b.onG=false;b.dj=false}
  else if(j&&!b.jHeld&&!b.onG&&!b.dj){
    b.vy=-pc.doubleJumpSpeed*jf;b.dj=true;b.sq=-.6;fx('air',b.x,b.y+R*.9);
    if(b.pw<=0){b.pw=20;b.pwLvl=1;b.pwDir=b.side?-1:1}
  }
  b.jHeld=!!j;
  b.vy+=pc.gravity;b.x+=b.vx;b.y+=b.vy;
  if(b.y>=G-R){if(!b.onG&&b.vy>3)b.sq=1;b.y=G-R;b.vy=0;b.onG=true;b.dj=false}
  const lo=b.side?NX+NW+R:R,hi=b.side?W-R:NX-NW-R;
  b.x=Math.max(lo,Math.min(hi,b.x));
  b.sq*=.84;
}
function hitBlob(b,idx=b.side,predictOnly=false){
  const dx=ball.x-b.x,dy=ball.y-b.y,d=Math.hypot(dx,dy),m=R+BR;
  if(d>=m||d===0)return false;
  const nx=dx/d,ny=dy/d;
  ball.x=b.x+nx*m;ball.y=b.y+ny*m;
  if(cool[idx]>0&&ball.power>0){cool[idx]=12;return false}
  if(is2v2()&&sideCool[b.side]>0){cool[idx]=6;return false}
  const fireBuff=effOn(b.side,'fire');
  const airFire=b.pw>0&&!b.pwLvl&&!b.onG;
  const pwr=fireBuff||airFire?2:(b.pw>0?1:0);
  if(pwr===0){ball.vx=nx*SPD+b.vx*.25;ball.vy=ny*SPD+Math.min(b.vy,0)*.15}
  else{
    const dir=b.pw>0?(b.pwDir||b.dashDir):Math.max(-1,Math.min(1,nx*2+(Math.abs(b.vx)>.5?Math.sign(b.vx)*.5:0)));
    const S=SPD*(pwr===2?CFG.ball.fireFactor:CFG.ball.dashFactor);
    const hx=airFire?dir:nx*.5+dir*.8,hy=airFire?(ball.y<NT-30?.15:-.35):Math.min(ny,-.3),l=Math.hypot(hx,hy)||1;
    ball.vx=hx/l*S;ball.vy=hy/l*S;if(pwr>0)b.pw=0;
  }
  ball.power=pwr;ball.held=false;b.sq=Math.max(b.sq,.5);
  if(predictOnly){if(cool[idx]<=0&&state==='play')playFx(['hit','dash','fire'][pwr],ball.x,ball.y);cool[idx]=12;sideCool[b.side]=5;sendNow=true;return true}
  ball.h=(ball.h||0)+1;ball.lt=b.side;
  if(cool[idx]<=0&&state==='play'){fx(['hit','dash','fire'][pwr],ball.x,ball.y);aiObserveHit(b,idx,pwr);touch(b.side);if(is2v2()&&isHost())sendNow=true}
  cool[idx]=12;sideCool[b.side]=5;
  return true;
}
function walls(o){
  if(o.x<BR){o.x=BR;o.vx=Math.abs(o.vx)}
  if(o.x>W-BR){o.x=W-BR;o.vx=-Math.abs(o.vx)}
}
function stepBall(h){
  if(ball.held)return;
  ball.vy+=GRAV*h;ball.x+=ball.vx*h;ball.y+=ball.vy*h;
  walls(ball);
  if(ball.y>NT&&Math.abs(ball.x-NX)<NW+BR){
    ball.x=ball.x<NX?NX-NW-BR:NX+NW+BR;ball.vx=-ball.vx*.9;
  }else{
    const dx=ball.x-NX,dy=ball.y-NT,d=Math.hypot(dx,dy),m=NW+BR;
    if(d<m&&d>0){const nx=dx/d,ny=dy/d;ball.x=NX+nx*m;ball.y=NT+ny*m;const dot=ball.vx*nx+ball.vy*ny;if(dot<0){ball.vx=(ball.vx-2*dot*nx)*.9;ball.vy=(ball.vy-2*dot*ny)*.9}}
  }
  if(ball.y+BR>=G){
    ball.y=G-BR;
    if(state==='play'&&ownBall()){
      if(is2v2()&&isHost()){
        const gSide=ball.x<NX?0:1,mi=myBlobIdx();
        let nearRemote=false;
        for(let i=0;i<4;i++)if(i!==mi&&occ[i]&&B4[i].side===gSide&&Math.abs(B4[i].x-ball.x)<220){nearRemote=true;break}
        if(nearRemote){
          if(groundGrace<=0){
            groundGrace=Math.min(7,Math.max(3,Math.ceil(sideMaxRtt(gSide)/2/STEP)+2));
            groundPend={w:1-gSide,fire:ball.power===2,x:ball.x};
            netLogGroundGrace('triggered');
          }
          ball.power=0;ball.vy=0;ball.vx*=.5;
          return;
        }
      }
      const fire=ball.power===2;
      fx(fire?'boom':'thud',ball.x,G);
      scoreTo(ball.x<NX?1:0,fire?'Feuerball eingeschlagen!':(isChristmasMap()?'Der Ball liegt im Schnee':'Der Ball liegt im Sand'),true);
    }
    ball.power=0;ball.vy=-Math.abs(ball.vy)*.45;ball.vx*=.7;
  }
  const s=Math.hypot(ball.vx,ball.vy),mx=MAXS[ball.power]||MAXS[0];if(s>mx){ball.vx*=mx/s;ball.vy*=mx/s}
}

function update(){
  t++;
  if(dashReq[0]){startDash(P,dashReq[0]);dashReq[0]=0}
  if(mode==='local'&&dashReq[1]){startDash(A,dashReq[1]);dashReq[1]=0}
  const a=input(mode==='local'?'p1':'all');
  moveBlob(P,a.l,a.r,a.j);
  if(mode==='ki')aiUpdate();
  else{const b=input('p2');moveBlob(A,b.l,b.r,b.j)}
  if(mode==='ki'&&state==='play'&&!ball.held)aiObservePos();
  cool[0]--;cool[1]--;
  for(let s=0;s<2;s++){stepBall(.5);hitBlob(P);hitBlob(A)}
  puCheck();puMaster();
  const side=ball.x<NX?0:1;
  if(side!==ballSide){if(mode==='ki')aiObserveCross(ballSide);ballSide=side;touches=[0,0];lastSide=-1;if(side===1)aiReroll()}
  ball.rot+=ball.vx*.025;
  if(msg.t>0)msg.t--;
  if(react.t>0)react.t--;
  fxStep();
  if(state==='dead'&&--pauseT<=0)afterPoint();
}
