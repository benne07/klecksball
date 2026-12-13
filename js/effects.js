/* Klecksball – Optische Effekte und ihre Partikel */

/* Effekte: Comic-Treffer, Staub, Flammen, Explosion. Rein optisch, laufen bei allen Spielern */
const FX={hit:{R:30,f:20,c:'#ffe14d',w:['BAAAM!','PENG!','ZACK!','BOING!','PATSCH!']},dash:{R:40,f:24,c:'#7fe3ff',w:['WUSCH!','WHAMM!','ZOOOM!']},fire:{R:50,f:26,c:'#ff8a1f',w:['FEUERBALL!','WUAAAH!']},boom:{R:80,f:44,c:'#ff3b2f',w:['KABUMM!!']}};
const FXK=['hit','dash','fire','boom','dust','thud','air'];
const rr=(a,b)=>a+Math.random()*(b-a);
function fx(k,x,y){
  if(mode==='online'){fxLog.push({i:++fxId,k,x:r1(x),y:r1(y)});if(fxLog.length>10)fxLog.shift()}
  playFx(k,x,y);
}
function puff(x,y,n,sp){for(let i=0;i<n;i++)parts.push({k:'sand',x:x+rr(-14,14),y:y-2,vx:rr(-sp,sp),vy:rr(-sp*1.1,-1),l:0,m:rr(22,38),r:rr(2,4)})}
function playFx(k,x,y){
  if(k==='dust'){puff(x,y,10,2.4);sfx(1200,.14,'sawtooth',.04);return}
  if(k==='thud'){puff(x,y,14,3);sfx(140,.12,'sine',.2);return}
  if(k==='air'){for(let i=0;i<10;i++){const a=i/10*Math.PI*2;parts.push({k:'air',x:x+Math.cos(a)*8,y,vx:Math.cos(a)*2.6,vy:Math.sin(a)*.8+.6,l:0,m:rr(16,24),r:rr(4,7)})}sfx(760,.1,'triangle',.1);return}
  const s=FX[k];if(!s)return;
  const txt=s.w[Math.random()*s.w.length|0];
  ctx.font=`${s.f}px "Lilita One", Impact, sans-serif`;
  const hw=Math.max(s.R,ctx.measureText(txt).width*.62+14)*1.3+8,hh=s.R*1.3+8;
  bursts.push({x:Math.max(hw,Math.min(W-hw,x)),y:Math.max(hh,Math.min(H-hh,y-(k==='boom'?80:46))),txt,R:s.R,f:s.f,c:s.c,t:0,max:k==='boom'?62:34,rot:rr(-.18,.18),sd:Math.random()*97|0});
  if(k==='hit')sfx(520,.08,'sine',.16);
  if(k.startsWith('pu_')){sfx(660,.08,'triangle',.14);setTimeout(()=>sfx(990,.18,'triangle',.14),70);for(let i=0;i<16;i++){const a=i/16*Math.PI*2;parts.push({k:'air',x,y:y-46,vx:Math.cos(a)*3.2,vy:Math.sin(a)*3.2,l:0,m:rr(16,24),r:rr(3,6)})}}
  if(k==='dash'){sfx(320,.16,'square',.1);shake=Math.max(shake,3)}
  if(k==='fire'){sfx(170,.4,'sawtooth',.16);shake=Math.max(shake,6);for(let i=0;i<14;i++)parts.push({k:'flame',x,y,vx:rr(-4,4),vy:rr(-4,3),l:0,m:rr(16,28),r:rr(5,9)})}
  if(k==='boom'){
    shake=18;boomSnd();rings.push({x,t:0,m:42});scorch.push({x,t:0,m:260});
    for(let i=0;i<36;i++){const a=rr(Math.PI*1.05,Math.PI*1.95),sp=rr(3,10);parts.push({k:'flame',x:x+rr(-10,10),y:y-8,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,l:0,m:rr(24,46),r:rr(6,13)})}
    for(let i=0;i<12;i++)parts.push({k:'smoke',x:x+rr(-30,30),y:y-rr(10,50),vx:rr(-1,1),vy:rr(-1.6,-.5),l:0,m:rr(60,90),r:rr(14,24)});
    puff(x,y,22,6);
  }
}
function fxStep(){
  if(ball.power===2&&!ball.held&&(state==='play'||state==='dead'))for(let i=0;i<2;i++)parts.push({k:'flame',x:ball.x+rr(-6,6),y:ball.y+rr(-6,6),vx:-ball.vx*.12+rr(-.8,.8),vy:-ball.vy*.12-rr(.3,1.2),l:0,m:rr(16,26),r:rr(5,9)});
  if(ball.power>0&&!ball.held){ball.trail.push({x:ball.x,y:ball.y});if(ball.trail.length>10)ball.trail.shift()}else if(ball.trail.length)ball.trail.shift();
  for(const b of activeBlobs()){if(b.dash>0){b.trail.push({x:b.x,y:b.y});if(b.trail.length>5)b.trail.shift()}else if(b.trail.length)b.trail.shift()}
  for(const p of parts){
    p.l++;p.x+=p.vx;p.y+=p.vy;
    if(p.k==='sand'){p.vy+=.25;if(p.y>G+6){p.y=G+6;p.vy=0;p.vx*=.6}}
    else if(p.k==='flame'){p.vx*=.95;p.vy=p.vy*.95-.05}
    else if(p.k==='slime'){p.vy+=.12;if(p.y>G+4){p.y=G+4;p.vy=0}}
    else if(p.k==='bubble'){p.vy-=.03;p.vx*=.97}
    else if(p.k==='star'){p.vx*=.95;p.vy*=.95;p.rot=(p.rot||0)+.1}
    else if(p.k==='rainbow'){p.vx*=.94;p.vy*=.94}
    else{p.vx*=.98;p.r+=.25}
  }
  parts=parts.filter(p=>p.l<p.m);if(parts.length>400)parts.splice(0,parts.length-400);
  for(const b of bursts)b.t++;bursts=bursts.filter(b=>b.t<b.max);
  for(const r of rings)r.t++;rings=rings.filter(r=>r.t<r.m);
  for(const s of scorch)s.t++;scorch=scorch.filter(s=>s.t<s.m);
  shake=shake>.3?shake*.86:0;
  const rbCols=['#ff595e','#ffca3a','#8ac926','#1982c4','#9b5de5'];
  activeBlobs().forEach((b,idx)=>{
    const e=eff[b.side];
    if(e[2]>0&&t%5===0)parts.push({k:'slime',x:b.x+rr(-R*.8,R*.8),y:b.y+rr(-R*.7,R*.3),vx:0,vy:rr(.3,.9),l:0,m:rr(24,40),r:rr(3,5.5)});
    if(e[0]>0&&Math.abs(b.vx)>3&&t%2===0)parts.push({k:'air',x:b.x-Math.sign(b.vx)*R*.9,y:b.y+rr(-R*.7,R*.6),vx:-b.vx*.25,vy:0,l:0,m:14,r:rr(3,5)});
    if(e[3]>0&&t%3===0)parts.push({k:'flame',x:b.x+rr(-R*.5,R*.5),y:b.y-R*1.05+rr(-4,4),vx:rr(-.5,.5),vy:rr(-1.6,-.6),l:0,m:rr(12,20),r:rr(3,6)});
    const tr=typeof blobTrailSkin==='function'?blobTrailSkin(b,idx):'none';
    if(tr!=='none'&&(state==='play'||state==='dead')){
      const moving=Math.hypot(b.vx,b.vy)>2.2||b.dash>0;
      const step=b.dash>0?2:4;
      if(moving&&t%step===0){
        if(tr==='bubbles')parts.push({k:'bubble',x:b.x+rr(-R*.6,R*.6),y:b.y+rr(-R*.4,R*.5),vx:-b.vx*.15+rr(-.5,.5),vy:rr(-1.4,-.4),l:0,m:rr(22,34),r:rr(3.5,6.5)});
        else if(tr==='stars')parts.push({k:'star',x:b.x+rr(-R*.6,R*.6),y:b.y+rr(-R*.5,R*.5),vx:-b.vx*.15+rr(-.6,.6),vy:rr(-.8,.3),rot:rr(0,6.28),l:0,m:rr(18,28),r:rr(4,7)});
        else if(tr==='rainbow')parts.push({k:'rainbow',c:rbCols[(t+idx)%rbCols.length],x:b.x-Math.sign(b.vx||1)*R*.4+rr(-6,6),y:b.y+rr(-R*.4,R*.4),vx:-b.vx*.12+rr(-.4,.4),vy:rr(-.3,.3),l:0,m:rr(18,26),r:rr(4.5,7.5)});
      }
    }
  });
}
