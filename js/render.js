/* Klecksball – Zeichnen auf dem Canvas */

/* Szene: Wolken, Glitzer, Sandkörner mit festem Zufall */
let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
const clouds=[[80,60,1],[330,40,.7],[520,95,1.2],[760,55,.8]].map(([x,y,s])=>({u:x/800,v:y/450,s}));
const glints=Array.from({length:22},()=>({u:rnd(),v:rnd(),w:8+rnd()*22,p:rnd()*6}));
const grains=Array.from({length:90},()=>({u:rnd(),v:rnd(),r:.8+rnd()*1.4}));

/* Zeichnen */
function fit(){
  const w=cv.clientWidth;if(!w||w===lastW)return;lastW=w;
  const dpr=Math.min(2,window.devicePixelRatio||1);
  cv.width=Math.round(w*dpr);cv.height=Math.round(w*9/16*dpr);
}
function cloud(x,y,s){ctx.fillStyle='rgba(255,255,255,.92)';ctx.beginPath();ctx.ellipse(x,y,34*s,14*s,0,0,7);ctx.ellipse(x-20*s,y+4*s,20*s,11*s,0,0,7);ctx.ellipse(x+14*s,y-8*s,22*s,15*s,0,0,7);ctx.fill()}
function scene(){
  const S=W/800,hy=G-100,seaTop=G-104,seaBot=G-40,sandTop=G-42;
  let g=ctx.createLinearGradient(0,0,0,hy);g.addColorStop(0,'#4fb9ef');g.addColorStop(1,'#d6f2ff');
  ctx.fillStyle=g;ctx.fillRect(0,0,W,hy);
  ctx.fillStyle='rgba(255,236,150,.35)';ctx.beginPath();ctx.arc(W*.8625,H*.178,72*S,0,7);ctx.fill();
  ctx.fillStyle='#ffe27a';ctx.beginPath();ctx.arc(W*.8625,H*.178,42*S,0,7);ctx.fill();
  for(const c of clouds)cloud(((c.u*W+t*c.s*.12*S)%(W+240*S))-120*S,c.v*H,c.s*S);
  ctx.fillStyle='#93cfd2';ctx.beginPath();ctx.ellipse(W*.1375,hy,120*S,30*S,0,Math.PI,0);ctx.fill();
  ctx.fillStyle='#7cbfc4';ctx.beginPath();ctx.ellipse(W*.21875,hy,60*S,16*S,0,Math.PI,0);ctx.fill();
  g=ctx.createLinearGradient(0,seaTop,0,seaBot);g.addColorStop(0,'#2bb3d0');g.addColorStop(1,'#0f86a8');
  ctx.fillStyle=g;ctx.fillRect(0,seaTop,W,seaBot-seaTop+2);
  ctx.fillStyle='rgba(255,255,255,.55)';
  for(const s of glints)ctx.fillRect(s.u*W+Math.sin(t*.02+s.p)*6,seaTop+8+s.v*46,s.w*S,2);
  g=ctx.createLinearGradient(0,sandTop-2,0,H);g.addColorStop(0,'#f8de9f');g.addColorStop(1,'#e8b663');
  ctx.fillStyle=g;ctx.fillRect(0,sandTop,W,H-sandTop);
  ctx.fillStyle='#effbff';ctx.beginPath();ctx.moveTo(0,sandTop+6);
  for(let x=0;x<=W;x+=16)ctx.lineTo(x,sandTop-1+Math.sin((x+t*.8)*.045)*2.4);
  ctx.lineTo(W,sandTop+6);ctx.closePath();ctx.fill();
  ctx.fillStyle='rgba(150,95,30,.28)';for(const s of grains){ctx.beginPath();ctx.arc(s.u*W,sandTop+8+s.v*(H-sandTop-12),s.r,0,7);ctx.fill()}
  ctx.fillStyle='rgba(255,255,255,.55)';ctx.fillRect(0,G+1,W,3);
}
function shadow(x,hgt,rx){const k=Math.max(.35,1-hgt/260);ctx.fillStyle=`rgba(120,70,20,${.28*k})`;ctx.beginPath();ctx.ellipse(x,G+4,rx*k,6*k,0,0,7);ctx.fill()}
function net(){
  ctx.fillStyle='rgba(120,70,20,.3)';ctx.beginPath();ctx.ellipse(NX,G+4,16,5,0,0,7);ctx.fill();
  ctx.fillStyle='#1d3b47';ctx.fillRect(NX-NW,NT,NW*2,G-NT);
  ctx.fillStyle='#fff';for(let y=NT+8;y<G;y+=26)ctx.fillRect(NX-NW,y,NW*2,11);
  ctx.fillStyle='#ffd65a';ctx.beginPath();ctx.arc(NX,NT,NW+2,0,7);ctx.fill();
  ctx.strokeStyle='#1d3b47';ctx.lineWidth=2;ctx.stroke();
}
function blobPath(){
  ctx.beginPath();ctx.moveTo(-R,0);
  ctx.bezierCurveTo(-R*1.06,-R*.9,-R*.75,-R*2.2,0,-R*2.2);
  ctx.bezierCurveTo(R*.75,-R*2.2,R*1.06,-R*.9,R,0);
  ctx.quadraticCurveTo(0,R*.14,-R,0);ctx.closePath();
}
function blobTrail(b){
  const n=b.trail.length,c=BLOB_COL[b.col]||COL[b.side];
  for(let i=0;i<n;i++){const p=b.trail[i];ctx.save();ctx.globalAlpha=.1+.22*i/n;ctx.translate(p.x,p.y+R);blobPath();ctx.fillStyle=c.l;ctx.fill();ctx.restore()}
  if(b.dash>0){ctx.strokeStyle='rgba(255,255,255,.8)';ctx.lineWidth=3;for(let i=0;i<3;i++){const y=b.y-R*.6+i*18,x=b.x-b.dashDir*(R+10);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-b.dashDir*(26+i*8),y);ctx.stroke()}}
}
function blob(b){
  const c=BLOB_COL[b.col]||COL[b.side],sx=1+b.sq*.16,sy=1-b.sq*.16;
  ctx.save();ctx.translate(b.x,b.y+R);ctx.scale(sx,sy);
  blobPath();
  const g=ctx.createRadialGradient(-R*.35,-R*1.55,3,0,-R*.9,R*1.7);
  g.addColorStop(0,c.l);g.addColorStop(.5,c.c);g.addColorStop(1,c.d);
  ctx.fillStyle=g;ctx.fill();
  ctx.lineWidth=2;ctx.strokeStyle='rgba(7,37,48,.35)';ctx.stroke();
  ctx.fillStyle='rgba(255,255,255,.5)';ctx.beginPath();ctx.ellipse(-R*.45,-R*1.55,5,10,.5,0,7);ctx.fill();
  if(c.band){
    const tail=b.side?1:-1;
    ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(-R*.64,-R*1.74);ctx.quadraticCurveTo(0,-R*1.86,R*.64,-R*1.74);
    ctx.strokeStyle='#14141a';ctx.lineWidth=7;ctx.stroke();
    ctx.strokeStyle='#fff';ctx.lineWidth=4.2;ctx.stroke();
    for(const dy of[-2,3]){
      ctx.beginPath();ctx.moveTo(tail*R*.62,-R*1.74);ctx.lineTo(tail*R*.9,-R*1.74+dy);
      ctx.strokeStyle='#14141a';ctx.lineWidth=4.5;ctx.stroke();
      ctx.strokeStyle='#fff';ctx.lineWidth=2.4;ctx.stroke();
    }
  }
  const face=b.side?-5:5,ex=ball.x-b.x,ey=ball.y-(b.y-R*.5),ed=Math.hypot(ex,ey)||1;
  for(const o of[-10,10]){
    ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(face+o,-R*1.4,7,9,0,0,7);ctx.fill();
    ctx.fillStyle='#0b2530';ctx.beginPath();ctx.arc(face+o+ex/ed*3,-R*1.4+ey/ed*4,3.6,0,7);ctx.fill();
  }
  ctx.strokeStyle='#0b2530';ctx.lineWidth=2.4;ctx.lineCap='round';
  ctx.beginPath();ctx.arc(face,-R*1.02,6,.2*Math.PI,.8*Math.PI);ctx.stroke();
  ctx.restore();
}
function drawBall(){
  const n=ball.trail.length,hot=ball.power===2;
  for(let i=0;i<n;i++){const p=ball.trail[i],k=i/n;ctx.fillStyle=hot?`rgba(255,${120+k*100|0},30,${.35*k})`:`rgba(255,255,255,${.4*k})`;ctx.beginPath();ctx.arc(p.x,p.y,BR*(.35+.6*k),0,7);ctx.fill()}
  if(ball.power>0){const g=ctx.createRadialGradient(ball.x,ball.y,BR*.6,ball.x,ball.y,BR*(hot?2.8:2));g.addColorStop(0,hot?'rgba(255,200,60,.85)':'rgba(220,250,255,.7)');g.addColorStop(1,hot?'rgba(255,70,0,0)':'rgba(127,227,255,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(ball.x,ball.y,BR*(hot?2.8:2),0,7);ctx.fill()}
  if(ball.held){const p=.5+.5*Math.sin(t*.12);ctx.strokeStyle=`rgba(255,255,255,${.35+.4*p})`;ctx.lineWidth=3;ctx.beginPath();ctx.arc(ball.x,ball.y,BR+6+p*4,0,7);ctx.stroke()}
  ctx.save();ctx.translate(ball.x,ball.y);ctx.rotate(ball.rot);
  ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(0,0,BR,0,7);ctx.fill();
  const cs=['#ff6150','#ffd65a','#3aa7ff'];
  for(let i=0;i<3;i++){ctx.fillStyle=cs[i];ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,BR,i*2.0944,i*2.0944+1.0472);ctx.closePath();ctx.fill()}
  ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(0,0,BR*.24,0,7);ctx.fill();
  ctx.restore();
  if(hot){ctx.fillStyle='rgba(255,80,20,.5)';ctx.beginPath();ctx.arc(ball.x,ball.y,BR,0,7);ctx.fill()}
  ctx.fillStyle='rgba(255,255,255,.75)';ctx.beginPath();ctx.ellipse(ball.x-BR*.35,ball.y-BR*.4,BR*.3,BR*.2,-.6,0,7);ctx.fill();
  ctx.strokeStyle='rgba(7,37,48,.4)';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(ball.x,ball.y,BR,0,7);ctx.stroke();
  if(ball.y<-BR){const x=Math.max(14,Math.min(W-14,ball.x));ctx.fillStyle='#0b3340';ctx.beginPath();ctx.moveTo(x,6);ctx.lineTo(x-9,20);ctx.lineTo(x+9,20);ctx.closePath();ctx.fill()}
}
function dots(){
  const y=G+30,S=W/800;
  for(let s=0;s<2;s++)for(let i=0;i<CFG.rules.maxTouches;i++){
    const x=s?W-26*S-i*20*S:26*S+i*20*S;
    ctx.beginPath();ctx.arc(x,y,6.5*S,0,7);
    ctx.fillStyle=i<touches[s]?COL[s].c:'rgba(120,70,20,.22)';ctx.fill();
  }
}
function banner(){
  if(msg.t<=0)return;
  const a=Math.min(1,msg.t/15),S=W/800,by=Math.round(H/3);ctx.globalAlpha=a;ctx.textAlign='center';
  ctx.font=`${Math.round(42*S)}px "Lilita One", Impact, sans-serif`;ctx.lineJoin='round';ctx.lineWidth=8*S;ctx.strokeStyle='rgba(7,37,48,.6)';
  const txt=msgText(msg.w);
  ctx.strokeText(txt,W/2,by);ctx.fillStyle=COL[msg.w].c;ctx.fillText(txt,W/2,by);
  ctx.font=`800 ${Math.round(18*S)}px Nunito, sans-serif`;ctx.lineWidth=5*S;ctx.strokeText(msg.b,W/2,by+Math.round(30*S));ctx.fillStyle='#fff';ctx.fillText(msg.b,W/2,by+Math.round(30*S));
  ctx.globalAlpha=1;
}
function drawParts(){
  for(const p of parts){
    const k=p.l/p.m;
    if(p.k==='sand')ctx.fillStyle=`rgba(214,160,80,${1-k})`;
    else if(p.k==='smoke')ctx.fillStyle=`rgba(70,62,62,${.45*(1-k)})`;
    else if(p.k==='air')ctx.fillStyle=`rgba(255,255,255,${.85*(1-k)})`;
    else if(p.k==='slime')ctx.fillStyle=`rgba(120,200,50,${.9*(1-k)})`;
    else ctx.fillStyle=k<.25?'#fff3a0':k<.5?'#ffb020':k<.8?'#ff4a1a':`rgba(90,70,60,${1-k})`;
    ctx.beginPath();ctx.arc(p.x,p.y,p.k==='flame'?p.r*(1-k*.6):p.r,0,7);ctx.fill();
  }
}
function drawBurst(b){
  const p=b.t/b.max,s=b.t<5?b.t/5*1.25:b.t<9?1.25-(b.t-5)*.0625:1,a=p>.75?1-(p-.75)/.25:1;
  ctx.save();ctx.globalAlpha=a;ctx.translate(b.x,b.y);ctx.rotate(b.rot);ctx.scale(s,s);
  ctx.font=`${b.f}px "Lilita One", Impact, sans-serif`;
  const tw=ctx.measureText(b.txt).width,rx=Math.max(b.R,tw*.62+14),ry=b.R*.9,n=14;
  const star=f=>{ctx.beginPath();for(let i=0;i<n*2;i++){const g=i/(n*2)*Math.PI*2,j=(b.sd*(i+3)*7919%100)/100,q=(i%2?.64+.08*j:1+.2*j)*f;ctx.lineTo(Math.cos(g)*rx*q,Math.sin(g)*ry*q)}ctx.closePath()};
  star(1);ctx.fillStyle=b.c;ctx.fill();ctx.lineWidth=3.5;ctx.lineJoin='miter';ctx.strokeStyle='#14141a';ctx.stroke();
  if(b.R>=50){star(.72);ctx.fillStyle='#ffe14d';ctx.fill()}
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';ctx.lineWidth=6;ctx.strokeStyle='#14141a';
  ctx.strokeText(b.txt,0,2);ctx.fillStyle='#fff';ctx.fillText(b.txt,0,2);
  ctx.restore();
}
function drawRings(){
  for(const r of rings){
    const p=r.t/r.m;
    if(r.t<5){ctx.fillStyle=`rgba(255,250,220,${.7*(1-r.t/5)})`;ctx.beginPath();ctx.arc(r.x,G-30,90,0,7);ctx.fill()}
    ctx.strokeStyle=`rgba(255,240,200,${1-p})`;ctx.lineWidth=7*(1-p)+1;
    ctx.beginPath();ctx.ellipse(r.x,G,24+p*190,6+p*46,0,0,7);ctx.stroke();
  }
}
function drawTag(b,idx){
  const me=idx===myBlobIdx(),bot=!occ[idx];
  if(!me&&!bot)return;
  const sc=W/800>1.3?1.12:1,hasEff=eff[b.side]?.some(v=>v>0),y=b.y-R*1.2-(hasEff?56:22);
  ctx.save();ctx.translate(b.x,y);ctx.scale(sc,sc);ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='800 13px Nunito, sans-serif';
  if(me){
    ctx.fillStyle='#ffd65a';ctx.strokeStyle='#072530';ctx.lineWidth=2.2;
    ctx.beginPath();ctx.roundRect(-16,-11,32,19,8);ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.moveTo(-5,8);ctx.lineTo(5,8);ctx.lineTo(0,14);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle='#0b3340';ctx.fillText('DU',0,-1);
  }else{
    ctx.fillStyle='rgba(7,37,48,.8)';ctx.strokeStyle='rgba(255,255,255,.5)';ctx.lineWidth=1.5;
    ctx.beginPath();ctx.roundRect(-14,-10,28,18,7);ctx.fill();ctx.stroke();
    ctx.fillStyle='#d9eef5';ctx.fillText('KI',0,-.5);
  }
  ctx.restore();
}
function draw(){
  fit();
  ctx.setTransform(cv.width/W,0,0,cv.height/H,0,0);
  if(shake){ctx.fillStyle='#e8b663';ctx.fillRect(0,0,W,H);ctx.translate(rr(-shake,shake),rr(-shake,shake))}
  scene();
  for(const s of scorch){ctx.fillStyle=`rgba(45,25,12,${.5*(1-s.t/s.m)})`;ctx.beginPath();ctx.ellipse(s.x,G+6,54,9,0,0,7);ctx.fill()}
  const bx=ball.x,by=ball.y;ball.x+=ballOff.x;ball.y+=ballOff.y;
  const blobs=activeBlobs(),mi=is2v2()?myBlobIdx():-1;
  const order=blobs.map((b,i)=>({b,i}));
  if(mi>=0){const k=order.findIndex(o=>o.i===mi);if(k>=0)order.push(order.splice(k,1)[0])}
  for(const b of blobs)shadow(b.x,G-R-b.y,R*.95);
  shadow(ball.x,G-BR-ball.y,BR*1.1);
  net();drawPU();
  for(const{b}of order)blobTrail(b);
  for(const{b}of order)blob(b);
  drawParts();
  for(const{b}of order)drawEff(b);
  drawBall();
  if(is2v2())for(const{b,i}of order)drawTag(b,i);
  ball.x=bx;ball.y=by;
  drawRings();dots();banner();
  for(const b of bursts)drawBurst(b);
}
