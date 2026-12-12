/* Klecksball – Power-ups */

/* Power-ups: schweben zufällig über dem Feld. Wer den Ball zuletzt berührt hat und damit eins trifft, bekommt es.
   Online legt Rot sie an und vergibt sie; Blau meldet Treffer auf seiner Seite an Rot */
const PUK=['turbo','jump','slow','fire'];
const PU={turbo:{c:'#ffd65a',n:'TURBO!'},jump:{c:'#4fd8ff',n:'SPRUNGFEDER!'},slow:{c:'#a6e05a',n:'SCHLEIM!'},fire:{c:'#ff7a1a',n:'FEUERHAND!'}};
for(const k of PUK){FX['pu_'+k]={R:42,f:24,c:PU[k].c,w:[PU[k].n]};FXK.push('pu_'+k)}
const puLife=()=>sec(CFG.powerUps.lifetime),puDur=k=>sec(CFG.powerUps[k].duration);
let pups=[],puId=0,puT=360,eff=[[0,0,0,0],[0,0,0,0]],puGone=new Set(),pkN=0,pkLast=null,hostPkSeen={};
const effOn=(s,k)=>!!eff[s]&&eff[s][PUK.indexOf(k)]>0;
const puY=p=>p.y+Math.sin(p.a*.06+p.id)*6;
function resetPU(){pups=[];puT=sec(CFG.powerUps.firstAfter);eff=[[0,0,0,0],[0,0,0,0]];puGone=new Set()}
function puMaster(){
  const c=CFG.powerUps;
  if(state==='play'&&c.enabled&&--puT<=0){
    puT=sec(rr(c.intervalMin,c.intervalMax));
    if(pups.length<c.maxOnField){
      const s=Math.random()<.5?0:1,x=s?rr(NX+70,W-40):rr(40,NX-70),y=rr(Math.max(50,NT-160),Math.max(80,NT-35));
      if(!pups.some(p=>Math.hypot(p.x-x,p.y-y)<90))pups.push({id:++puId,k:PUK[Math.random()*4|0],x,y,a:0});
    }
  }
  if(state!=='play'&&state!=='dead')return;
  for(const p of pups)p.a++;
  pups=pups.filter(p=>p.a<puLife());
  for(const e of eff)for(let i=0;i<4;i++)if(e[i]>0)e[i]--;
}
function puCheck(){
  if(ball.held||!(ball.lt>=0)||state!=='play')return;
  for(const p of pups)if(!puGone.has(p.id)&&Math.hypot(ball.x-p.x,ball.y-puY(p))<BR+18)collect(p,ball.lt);
}
function collect(p,side){
  puGone.add(p.id);
  if(mode!=='online'||isHost())applyPU(p.id,side);
  else{pkN++;pkLast=[pkN,p.id,side];sendNow=true}
}
function applyPU(id,side){
  const p=pups.find(q=>q.id===id);if(!p)return;
  pups=pups.filter(q=>q!==p);puGone.delete(id);
  const to=p.k==='slow'?1-side:side;
  eff[to][PUK.indexOf(p.k)]=puDur(p.k);
  fx('pu_'+p.k,p.x,puY(p)+46);
}
function glyph(k){
  ctx.lineJoin='round';ctx.lineCap='round';ctx.strokeStyle='#14141a';ctx.lineWidth=2.6;ctx.fillStyle='#fff';
  ctx.beginPath();
  if(k==='turbo'){ctx.moveTo(3,-11);ctx.lineTo(-7,2);ctx.lineTo(0,2);ctx.lineTo(-3,11);ctx.lineTo(7,-2);ctx.lineTo(0,-2);ctx.closePath();ctx.fill();ctx.stroke()}
  else if(k==='jump'){
    ctx.moveTo(-8,10);ctx.lineTo(8,10);ctx.moveTo(0,10);
    for(const[a,b]of[[-7,7],[7,4],[-7,1],[7,-2],[0,-3]])ctx.lineTo(a,b);
    ctx.moveTo(0,-3);ctx.lineTo(0,-11);ctx.moveTo(-5,-6);ctx.lineTo(0,-11);ctx.lineTo(5,-6);ctx.stroke();
  }
  else if(k==='slow'){
    ctx.ellipse(1,8,12,3.6,0,0,7);ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.arc(-2,0,7.5,0,7);ctx.fill();ctx.stroke();
    ctx.beginPath();for(let a=0;a<9.5;a+=.3){const r=a*.7;ctx.lineTo(-2+Math.cos(a)*r,Math.sin(a)*r)}ctx.stroke();
    ctx.beginPath();ctx.moveTo(9,6);ctx.lineTo(10,-4);ctx.moveTo(11,6);ctx.lineTo(14,-2);ctx.stroke();
  }
  else{ctx.moveTo(0,11);ctx.bezierCurveTo(-11,10,-9,-2,-3,-6);ctx.bezierCurveTo(-3,-1,0,0,1,-12);ctx.bezierCurveTo(9,-5,11,8,0,11);ctx.closePath();ctx.fillStyle='#fff3a0';ctx.fill();ctx.stroke()}
}
function drawPU(){
  for(const p of pups){
    if(puGone.has(p.id))continue;
    const left=puLife()-p.a;if(left<120&&(left/7|0)%2)continue;
    const c=PU[p.k].c,s=Math.min(1,p.a/14)*(1+.06*Math.sin(p.a*.15));
    ctx.save();ctx.translate(p.x,puY(p));ctx.scale(s,s);
    ctx.globalAlpha=.3;ctx.fillStyle=c;ctx.beginPath();ctx.arc(0,0,29+3*Math.sin(p.a*.1),0,7);ctx.fill();ctx.globalAlpha=1;
    const g=ctx.createRadialGradient(-7,-8,2,0,0,22);g.addColorStop(0,'#fff');g.addColorStop(.5,c);g.addColorStop(1,c);
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,21,0,7);ctx.fill();ctx.lineWidth=3;ctx.strokeStyle='#14141a';ctx.stroke();
    glyph(p.k);
    ctx.restore();
  }
}
function drawEff(b,idx=b.side){
  const e=eff[b.side],on=[];for(let i=0;i<4;i++)if(e[i]>0)on.push(i);
  const hatOff=(typeof hasBlobHat==='function'&&hasBlobHat(b,idx))?Math.round(R*.55):0;
  on.forEach((i,n)=>{
    if(e[i]<90&&(e[i]/6|0)%2)return;
    const k=PUK[i],x=b.x+(n-(on.length-1)/2)*30,y=b.y-R*1.2-24-hatOff,f=Math.min(1,e[i]/puDur(k));
    ctx.save();ctx.translate(x,y);
    ctx.fillStyle=PU[k].c;ctx.beginPath();ctx.arc(0,0,12,0,7);ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#14141a';ctx.stroke();
    ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,15.5,-Math.PI/2,-Math.PI/2+f*Math.PI*2);ctx.stroke();
    ctx.scale(.55,.55);glyph(k);ctx.restore();
  });
}
