/* Klecksball – Zeichnen auf dem Canvas */

/* Szene: Wolken, Glitzer, Sandkörner mit festem Zufall */
let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
const clouds=[[80,60,1],[330,40,.7],[520,95,1.2],[760,55,.8]].map(([x,y,s])=>({u:x/800,v:y/450,s}));
const glints=Array.from({length:22},()=>({u:rnd(),v:rnd(),w:8+rnd()*22,p:rnd()*6}));
const grains=Array.from({length:90},()=>({u:rnd(),v:rnd(),r:.8+rnd()*1.4}));
const stars=Array.from({length:36},()=>({u:rnd(),v:rnd(),r:.9+rnd()*1.6,p:rnd()*6.28}));
const flakes=Array.from({length:48},()=>({u:rnd(),v:rnd(),r:1.4+rnd()*2.2,sp:.35+rnd()*.55,p:rnd()*6.28}));
const bgCv=document.createElement('canvas'),bgCtx=bgCv.getContext('2d');
let bgKey='',blobGradR=0,blobGradCache=Object.create(null),tagWCache=Object.create(null),tagWCount=0;
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{tagWCache=Object.create(null);tagWCount=0});

/* Zeichnen */
function fit(){
  const w=cv.clientWidth;if(!w||w===lastW)return;lastW=w;
  const dpr=Math.min(2,window.devicePixelRatio||1);
  cv.width=Math.round(w*dpr);cv.height=Math.round(w*9/16*dpr);
}
function cloud(x,y,s,fill='rgba(255,255,255,.92)'){ctx.fillStyle=fill;ctx.beginPath();ctx.ellipse(x,y,34*s,14*s,0,0,7);ctx.ellipse(x-20*s,y+4*s,20*s,11*s,0,0,7);ctx.ellipse(x+14*s,y-8*s,22*s,15*s,0,0,7);ctx.fill()}
function drawStar(x,y,ro,ri,pts=5){
  ctx.beginPath();
  for(let i=0;i<pts*2;i++){
    const a=-Math.PI/2+i*Math.PI/pts,r=i%2?ri:ro;
    const px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;
    if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);
  }
  ctx.closePath();
}
function pineTree(x,by,h,dec,S,c=ctx){
  const w=h*.54;
  c.fillStyle='#52321c';c.fillRect(x-3.5*S,by-h*.14,7*S,h*.14);
  for(let i=0;i<3;i++){
    const top=by-h*(.42+i*.25),bot=by-h*(.12+i*.23),tw=w*(1-i*.2);
    c.fillStyle=i%2?'#1c6340':'#154c32';
    c.beginPath();c.moveTo(x,top);c.lineTo(x+tw*.5,bot);c.lineTo(x-tw*.5,bot);c.closePath();c.fill();
    c.fillStyle='#eaf5ff';
    c.beginPath();c.moveTo(x,top);c.lineTo(x+tw*.22,top+(bot-top)*.36);c.quadraticCurveTo(x,top+(bot-top)*.24,x-tw*.22,top+(bot-top)*.36);c.closePath();c.fill();
  }
  if(dec){
    const cols=['#ff4757','#ffd65a','#45caff','#ff7a1a'];
    const orbs=[[-.14,.32],[.12,.38],[-.09,.56],[.11,.61],[0,.76]];
    orbs.forEach(([ox,oy],i)=>{
      c.fillStyle=cols[i%cols.length];
      c.beginPath();c.arc(x+w*ox,by-h*oy,2.8*S,0,7);c.fill();
    });
    c.fillStyle='#ffd65a';
    c.beginPath();
    for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?2.3*S:5.5*S,px=x+Math.cos(a)*r,py=by-h*.96+Math.sin(a)*r;if(i===0)c.moveTo(px,py);else c.lineTo(px,py)}
    c.closePath();c.fill();
  }
}
function cabinStatic(x,by,S,c=ctx){
  const w=54*S,h=30*S,chX=x+12*S,chY=by-h-18*S;
  c.fillStyle='#4b2b18';c.fillRect(chX,chY,8*S,14*S);
  c.fillStyle='#784828';c.fillRect(x-w/2,by-h,w,h);
  c.fillStyle='#4d2b15';c.fillRect(x-6*S,by-h*.56,12*S,h*.56);
  for(const wx of[-17*S,11*S]){
    c.fillStyle='#ffd65a';c.fillRect(x+wx,by-h*.68,10*S,10*S);
    c.strokeStyle='#4d2b15';c.lineWidth=1.4*S;c.strokeRect(x+wx,by-h*.68,10*S,10*S);
  }
  c.fillStyle='#5c3419';c.beginPath();c.moveTo(x-w*.62,by-h+2*S);c.lineTo(x,by-h-22*S);c.lineTo(x+w*.62,by-h+2*S);c.closePath();c.fill();
  c.strokeStyle='#f2f8ff';c.lineWidth=5*S;c.lineCap='round';c.lineJoin='round';
  c.beginPath();c.moveTo(x-w*.62,by-h+1*S);c.lineTo(x,by-h-22*S);c.lineTo(x+w*.62,by-h+1*S);c.stroke();
}
function cabinSmoke(x,by,S){
  const chX=x+12*S,chY=by-30*S-18*S;
  ctx.fillStyle='rgba(230,242,255,.35)';
  ctx.beginPath();
  for(let i=0;i<3;i++){const sx=chX+4*S+Math.sin(t*.04+i)*3*S,sy=chY-6*S-i*9*S,sr=(3.5+i*1.6)*S;ctx.moveTo(sx+sr,sy);ctx.arc(sx,sy,sr,0,7)}
  ctx.fill();
}
function ensureBgCache(mapSkin){
  const key=`${cv.width}x${cv.height}:${W}x${H}:${mapSkin}`;
  if(bgKey===key)return;
  bgKey=key;
  bgCv.width=cv.width||W;bgCv.height=cv.height||H;
  bgCtx.setTransform(bgCv.width/W,0,0,bgCv.height/H,0,0);
  bgCtx.clearRect(0,0,W,H);
  const S=W/800,hy=G-100,seaTop=G-104,seaBot=G-40,sandTop=G-42;
  if(mapSkin==='weihnachten'){
    const peaks=[[0,0,.18,52,.36,0],[.26,0,.44,44,.62,0],[.54,0,.74,60,.94,0],[.82,0,.95,38,1.06,0]];
    for(const [x0,y0,px,py,x1,y1]of peaks){
      bgCtx.fillStyle='#2b5582';bgCtx.beginPath();bgCtx.moveTo(x0*W,hy+y0);bgCtx.lineTo(px*W,hy-py*S);bgCtx.lineTo(x1*W,hy+y1);bgCtx.closePath();bgCtx.fill();
      bgCtx.fillStyle='#dbeeff';bgCtx.beginPath();bgCtx.moveTo(px*W,hy-py*S);bgCtx.lineTo((px+(x1-px)*.34)*W,hy-py*.62*S);bgCtx.quadraticCurveTo(px*W,hy-py*.72*S,(px-(px-x0)*.34)*W,hy-py*.62*S);bgCtx.closePath();bgCtx.fill();
    }
    let g=bgCtx.createLinearGradient(0,seaTop,0,seaBot);g.addColorStop(0,'#5d97be');g.addColorStop(1,'#cbe5f5');
    bgCtx.fillStyle=g;bgCtx.fillRect(0,seaTop,W,seaBot-seaTop+2);
    g=bgCtx.createLinearGradient(0,sandTop-2,0,H);g.addColorStop(0,'#f2f8ff');g.addColorStop(1,'#cfe3f5');
    bgCtx.fillStyle=g;bgCtx.fillRect(0,sandTop,W,H-sandTop);
    bgCtx.fillStyle='#ffffff';bgCtx.beginPath();bgCtx.moveTo(0,sandTop+5);
    for(let x=0;x<=W;x+=24)bgCtx.lineTo(x,sandTop-1+Math.sin(x*.025)*2.2);
    bgCtx.lineTo(W,sandTop+5);bgCtx.closePath();bgCtx.fill();
    cabinStatic(W*.115,sandTop+6*S,S,bgCtx);
    pineTree(W*.04,sandTop+8*S,68*S,false,S,bgCtx);
    pineTree(W*.195,sandTop+7*S,58*S,true,S,bgCtx);
    pineTree(W*.77,sandTop+7*S,56*S,false,S,bgCtx);
    pineTree(W*.845,sandTop+8*S,78*S,true,S,bgCtx);
    pineTree(W*.93,sandTop+7*S,64*S,false,S,bgCtx);
    bgCtx.fillStyle='rgba(110,160,210,.25)';bgCtx.beginPath();
    for(const s of grains){const gx=s.u*W,gy=sandTop+8+s.v*(H-sandTop-12);bgCtx.moveTo(gx+s.r,gy);bgCtx.arc(gx,gy,s.r,0,7)}
    bgCtx.fill();
    bgCtx.fillStyle='rgba(55,105,155,.32)';bgCtx.fillRect(0,G+1,W,3);
    return;
  }
  if(mapSkin==='sonnenuntergang'){
    bgCtx.fillStyle='#5c2c52';bgCtx.beginPath();bgCtx.moveTo(0,hy+2);bgCtx.quadraticCurveTo(W*.14,hy-32*S,W*.3,hy+2);bgCtx.closePath();bgCtx.fill();
    bgCtx.fillStyle='#4a2145';bgCtx.beginPath();bgCtx.moveTo(W*.68,hy+2);bgCtx.quadraticCurveTo(W*.85,hy-26*S,W,hy+2);bgCtx.closePath();bgCtx.fill();
    let g=bgCtx.createLinearGradient(0,seaTop,0,seaBot);g.addColorStop(0,'#b84a69');g.addColorStop(1,'#58254d');
    bgCtx.fillStyle=g;bgCtx.fillRect(0,seaTop,W,seaBot-seaTop+2);
    g=bgCtx.createLinearGradient(0,sandTop-2,0,H);g.addColorStop(0,'#d99066');g.addColorStop(1,'#9e5540');
    bgCtx.fillStyle=g;bgCtx.fillRect(0,sandTop,W,H-sandTop);
    bgCtx.fillStyle='rgba(92,35,28,.24)';bgCtx.beginPath();
    for(const s of grains){const gx=s.u*W,gy=sandTop+8+s.v*(H-sandTop-12);bgCtx.moveTo(gx+s.r,gy);bgCtx.arc(gx,gy,s.r,0,7)}
    bgCtx.fill();
    bgCtx.fillStyle='rgba(255,214,160,.38)';bgCtx.fillRect(0,G+1,W,3);
    return;
  }
  if(mapSkin==='nachtstrand'){
    bgCtx.fillStyle='#0d2542';bgCtx.beginPath();bgCtx.ellipse(W*.14,hy,130*S,28*S,0,Math.PI,0);bgCtx.fill();
    bgCtx.fillStyle='#0a1b33';bgCtx.beginPath();bgCtx.ellipse(W*.86,hy,95*S,20*S,0,Math.PI,0);bgCtx.fill();
    let g=bgCtx.createLinearGradient(0,seaTop,0,seaBot);g.addColorStop(0,'#12416b');g.addColorStop(1,'#08213a');
    bgCtx.fillStyle=g;bgCtx.fillRect(0,seaTop,W,seaBot-seaTop+2);
    g=bgCtx.createLinearGradient(0,sandTop-2,0,H);g.addColorStop(0,'#5d6e8a');g.addColorStop(1,'#39455c');
    bgCtx.fillStyle=g;bgCtx.fillRect(0,sandTop,W,H-sandTop);
    bgCtx.fillStyle='rgba(175,210,255,.16)';bgCtx.beginPath();
    for(const s of grains){const gx=s.u*W,gy=sandTop+8+s.v*(H-sandTop-12);bgCtx.moveTo(gx+s.r,gy);bgCtx.arc(gx,gy,s.r,0,7)}
    bgCtx.fill();
    bgCtx.fillStyle='rgba(100,235,215,.35)';bgCtx.fillRect(0,G+1,W,3);
    return;
  }
  let g=bgCtx.createLinearGradient(0,0,0,hy);g.addColorStop(0,'#4fb9ef');g.addColorStop(1,'#d6f2ff');
  bgCtx.fillStyle=g;bgCtx.fillRect(0,0,W,hy);
  bgCtx.fillStyle='rgba(255,236,150,.35)';bgCtx.beginPath();bgCtx.arc(W*.8625,H*.178,72*S,0,7);bgCtx.fill();
  bgCtx.fillStyle='#ffe27a';bgCtx.beginPath();bgCtx.arc(W*.8625,H*.178,42*S,0,7);bgCtx.fill();
  bgCtx.fillStyle='#93cfd2';bgCtx.beginPath();bgCtx.ellipse(W*.1375,hy,120*S,30*S,0,Math.PI,0);bgCtx.fill();
  bgCtx.fillStyle='#7cbfc4';bgCtx.beginPath();bgCtx.ellipse(W*.21875,hy,60*S,16*S,0,Math.PI,0);bgCtx.fill();
  g=bgCtx.createLinearGradient(0,seaTop,0,seaBot);g.addColorStop(0,'#2bb3d0');g.addColorStop(1,'#0f86a8');
  bgCtx.fillStyle=g;bgCtx.fillRect(0,seaTop,W,seaBot-seaTop+2);
  g=bgCtx.createLinearGradient(0,sandTop-2,0,H);g.addColorStop(0,'#f8de9f');g.addColorStop(1,'#e8b663');
  bgCtx.fillStyle=g;bgCtx.fillRect(0,sandTop,W,H-sandTop);
  bgCtx.fillStyle='rgba(150,95,30,.28)';bgCtx.beginPath();
  for(const s of grains){const gx=s.u*W,gy=sandTop+8+s.v*(H-sandTop-12);bgCtx.moveTo(gx+s.r,gy);bgCtx.arc(gx,gy,s.r,0,7)}
  bgCtx.fill();
  bgCtx.fillStyle='rgba(255,255,255,.55)';bgCtx.fillRect(0,G+1,W,3);
}
function sceneChristmas(){
  ensureBgCache('weihnachten');
  const S=W/800,hy=G-100,seaTop=G-104,sandTop=G-42;
  const g=ctx.createLinearGradient(0,0,0,hy);
  g.addColorStop(0,'#0d1f42');g.addColorStop(.58,'#1c4273');g.addColorStop(1,'#5a8ebf');
  ctx.fillStyle=g;ctx.fillRect(0,0,W,hy);
  for(const s of stars){
    const a=.4+.55*(.5+.5*Math.sin(t*.045+s.p));
    ctx.fillStyle=`rgba(255,250,225,${a})`;
    ctx.beginPath();ctx.arc(s.u*W,s.v*(hy-22),s.r*S,0,7);ctx.fill();
  }
  const mx=W*.8625,my=H*.178;
  ctx.fillStyle='rgba(220,240,255,.18)';ctx.beginPath();ctx.arc(mx,my,68*S,0,7);ctx.fill();
  ctx.fillStyle='#f6f2d8';ctx.beginPath();ctx.arc(mx,my,36*S,0,7);ctx.fill();
  ctx.fillStyle='rgba(195,190,155,.35)';
  ctx.beginPath();ctx.arc(mx-10*S,my-8*S,7*S,0,7);ctx.arc(mx+12*S,my+9*S,5*S,0,7);ctx.arc(mx-4*S,my+14*S,4*S,0,7);ctx.fill();
  for(const c of clouds)cloud(((c.u*W+t*c.s*.12*S)%(W+240*S))-120*S,c.v*H,c.s*S,'rgba(225,240,255,.26)');
  ctx.drawImage(bgCv,0,0,W,H);
  cabinSmoke(W*.115,sandTop+6*S,S);
  ctx.fillStyle='rgba(255,255,255,.45)';
  for(const s of glints)ctx.fillRect(s.u*W+Math.sin(t*.015+s.p)*4,seaTop+8+s.v*46,s.w*S,2);
  ctx.fillStyle='rgba(255,255,255,.8)';
  ctx.beginPath();
  for(const f of flakes){
    const fx=((f.u*W+Math.sin(t*.02+f.p)*16*S)%(W+20)+W+20)%(W+20)-10;
    const fy=(f.v*(G-6)+t*f.sp)%(G-6),fr=f.r*S;
    ctx.moveTo(fx+fr,fy);ctx.arc(fx,fy,fr,0,7);
  }
  ctx.fill();
}
function sceneSunset(){
  ensureBgCache('sonnenuntergang');
  const S=W/800,hy=G-100,seaTop=G-104,sandTop=G-42;
  const g=ctx.createLinearGradient(0,0,0,hy);
  g.addColorStop(0,'#3b1e54');g.addColorStop(.48,'#9d3b63');g.addColorStop(.82,'#ea6f53');g.addColorStop(1,'#ffb56b');
  ctx.fillStyle=g;ctx.fillRect(0,0,W,hy);
  const sx=W*.5,sy=hy-14*S;
  ctx.fillStyle='rgba(255,180,90,.24)';ctx.beginPath();ctx.arc(sx,sy,88*S,0,7);ctx.fill();
  ctx.fillStyle='#ffd166';ctx.beginPath();ctx.arc(sx,sy,48*S,0,7);ctx.fill();
  for(const c of clouds)cloud(((c.u*W+t*c.s*.1*S)%(W+240*S))-120*S,c.v*H,c.s*S,'rgba(255,198,162,.45)');
  ctx.drawImage(bgCv,0,0,W,H);
  ctx.fillStyle='rgba(255,216,130,.5)';
  for(const s of glints)ctx.fillRect(s.u*W+Math.sin(t*.02+s.p)*5,seaTop+8+s.v*46,s.w*S,2);
  ctx.fillStyle='rgba(255,215,150,.32)';
  for(let i=0;i<5;i++){
    const rw=(76-i*11)*S+Math.sin(t*.06+i)*6*S;
    ctx.fillRect(sx-rw/2,seaTop+8+i*10*S,rw,3);
  }
  ctx.fillStyle='#ffe1c4';ctx.beginPath();ctx.moveTo(0,sandTop+6);
  for(let x=0;x<=W;x+=16)ctx.lineTo(x,sandTop-1+Math.sin((x+t*.8)*.045)*2.4);
  ctx.lineTo(W,sandTop+6);ctx.closePath();ctx.fill();
}
function sceneNightBeach(){
  ensureBgCache('nachtstrand');
  const S=W/800,hy=G-100,seaTop=G-104,sandTop=G-42;
  const g=ctx.createLinearGradient(0,0,0,hy);
  g.addColorStop(0,'#061024');g.addColorStop(.6,'#0d2342');g.addColorStop(1,'#183f63');
  ctx.fillStyle=g;ctx.fillRect(0,0,W,hy);
  for(const s of stars){
    const a=.35+.6*(.5+.5*Math.sin(t*.05+s.p));
    ctx.fillStyle=`rgba(255,248,215,${a})`;
    ctx.beginPath();ctx.arc(s.u*W,s.v*(hy-18),s.r*S,0,7);ctx.fill();
  }
  const mx=W*.8625,my=H*.178;
  ctx.fillStyle='rgba(160,225,255,.15)';ctx.beginPath();ctx.arc(mx,my,66*S,0,7);ctx.fill();
  ctx.fillStyle='#fff6cf';ctx.beginPath();ctx.arc(mx,my,34*S,0,7);ctx.fill();
  ctx.fillStyle='#0b1d39';ctx.beginPath();ctx.arc(mx+12*S,my-7*S,30*S,0,7);ctx.fill();
  for(const c of clouds)cloud(((c.u*W+t*c.s*.09*S)%(W+240*S))-120*S,c.v*H,c.s*S,'rgba(155,195,235,.16)');
  ctx.drawImage(bgCv,0,0,W,H);
  ctx.fillStyle='rgba(80,245,220,.45)';
  for(const s of glints)ctx.fillRect(s.u*W+Math.sin(t*.02+s.p)*5,seaTop+8+s.v*46,s.w*S,2);
  ctx.fillStyle='#72f5df';ctx.globalAlpha=.65;ctx.beginPath();ctx.moveTo(0,sandTop+5);
  for(let x=0;x<=W;x+=16)ctx.lineTo(x,sandTop-1+Math.sin((x+t*.85)*.045)*2.4);
  ctx.lineTo(W,sandTop+5);ctx.closePath();ctx.fill();ctx.globalAlpha=1;
  for(let i=0;i<7;i++){
    const fx=(.12+i*.13)*W+Math.sin(t*.025+i*2.1)*18*S;
    const fy=sandTop-14*S+Math.cos(t*.032+i*1.7)*14*S;
    const a=.35+.55*(.5+.5*Math.sin(t*.08+i*1.9));
    ctx.fillStyle=`rgba(190,255,150,${a})`;
    ctx.beginPath();ctx.arc(fx,fy,2.3*S,0,7);ctx.fill();
  }
}
function scene(){
  const m=activeMapSkin();
  if(m==='weihnachten'){sceneChristmas();return}
  if(m==='sonnenuntergang'){sceneSunset();return}
  if(m==='nachtstrand'){sceneNightBeach();return}
  ensureBgCache('strand');
  const S=W/800,seaTop=G-104,sandTop=G-42;
  ctx.drawImage(bgCv,0,0,W,H);
  for(const c of clouds)cloud(((c.u*W+t*c.s*.12*S)%(W+240*S))-120*S,c.v*H,c.s*S);
  ctx.fillStyle='rgba(255,255,255,.55)';
  for(const s of glints)ctx.fillRect(s.u*W+Math.sin(t*.02+s.p)*6,seaTop+8+s.v*46,s.w*S,2);
  ctx.fillStyle='#effbff';ctx.beginPath();ctx.moveTo(0,sandTop+6);
  for(let x=0;x<=W;x+=16)ctx.lineTo(x,sandTop-1+Math.sin((x+t*.8)*.045)*2.4);
  ctx.lineTo(W,sandTop+6);ctx.closePath();ctx.fill();
}
function shadow(x,hgt,rx){
  const k=Math.max(.35,1-hgt/260),m=activeMapSkin();
  const rgb=m==='weihnachten'?'35,65,105':m==='nachtstrand'?'10,20,38':m==='sonnenuntergang'?'70,28,28':'120,70,20';
  ctx.fillStyle=`rgba(${rgb},${.28*k})`;ctx.beginPath();ctx.ellipse(x,G+4,rx*k,6*k,0,0,7);ctx.fill();
}
function netChristmas(){
  ctx.fillStyle='rgba(35,65,105,.3)';ctx.beginPath();ctx.ellipse(NX,G+4,16,5,0,0,7);ctx.fill();
  ctx.fillStyle='#15402d';ctx.fillRect(NX-NW,NT,NW*2,G-NT);
  ctx.fillStyle='#226144';ctx.fillRect(NX-NW,NT,2.5,G-NT);
  const bulbs=['#ff4757','#ffd65a','#2ed573','#45caff'],pts=[];
  for(let y=NT+12,i=0;y<=G-10;y+=16,i++)pts.push([NX+(i%2?NW+2.5:-NW-2.5),y]);
  ctx.strokeStyle='#14241c';ctx.lineWidth=2;ctx.lineJoin='round';
  ctx.beginPath();pts.forEach(([x,y],i)=>{if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)});ctx.stroke();
  pts.forEach(([x,y],i)=>{
    const c=bulbs[i%bulbs.length],g=.65+.35*Math.sin(t*.1+i*1.1);
    ctx.globalAlpha=.35*g;ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,8.5,0,7);ctx.fill();
    ctx.globalAlpha=.75+.25*g;ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,3.6,0,7);ctx.fill();
    ctx.globalAlpha=1;ctx.fillStyle='rgba(255,255,255,.85)';ctx.beginPath();ctx.arc(x-1,y-1,1.1,0,7);ctx.fill();
  });
  ctx.fillStyle='#ffd65a';ctx.strokeStyle='#8f5600';ctx.lineWidth=1.8;ctx.lineJoin='round';
  drawStar(NX,NT,NW+6.5,NW+1.5);ctx.fill();ctx.stroke();
}
function net(){
  const m=activeMapSkin();
  if(m==='weihnachten'){netChristmas();return}
  if(m==='sonnenuntergang'){
    ctx.fillStyle='rgba(70,28,28,.32)';ctx.beginPath();ctx.ellipse(NX,G+4,16,5,0,0,7);ctx.fill();
    ctx.fillStyle='#3b1e38';ctx.fillRect(NX-NW,NT,NW*2,G-NT);
    ctx.fillStyle='#ffd166';for(let y=NT+8;y<G;y+=26)ctx.fillRect(NX-NW,y,NW*2,10);
    ctx.fillStyle='#ffd166';ctx.beginPath();ctx.arc(NX,NT,NW+2.5,0,7);ctx.fill();
    ctx.strokeStyle='#3b1e38';ctx.lineWidth=2;ctx.stroke();
    return;
  }
  if(m==='nachtstrand'){
    ctx.fillStyle='rgba(10,20,38,.36)';ctx.beginPath();ctx.ellipse(NX,G+4,16,5,0,0,7);ctx.fill();
    ctx.fillStyle='#16263b';ctx.fillRect(NX-NW,NT,NW*2,G-NT);
    ctx.fillStyle='rgba(64,232,208,.8)';for(let y=NT+8;y<G;y+=24)ctx.fillRect(NX-NW+1,y,NW*2-2,9);
    ctx.fillStyle='rgba(114,245,223,.3)';ctx.beginPath();ctx.arc(NX,NT,NW+9,0,7);ctx.fill();
    ctx.fillStyle='#7cf5e8';ctx.beginPath();ctx.arc(NX,NT,NW+2.5,0,7);ctx.fill();
    ctx.strokeStyle='#16263b';ctx.lineWidth=2;ctx.stroke();
    return;
  }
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
function blobTrail(b,idx=b.side){
  const n=b.trail.length,c=BLOB_COL[b.col]||COL[b.side],tr=blobTrailSkin(b,idx);
  const rbCols=['#ff595e','#ffca3a','#8ac926','#1982c4','#9b5de5'];
  for(let i=0;i<n;i++){
    const p=b.trail[i];
    ctx.save();ctx.globalAlpha=.12+.22*i/n;ctx.translate(p.x,p.y+R);blobPath();
    ctx.fillStyle=tr==='rainbow'?rbCols[i%rbCols.length]:tr==='stars'?'#ffd65a':tr==='bubbles'?'#8ff3ff':c.l;
    ctx.fill();ctx.restore();
  }
  if(b.dash>0){
    ctx.lineWidth=3;
    for(let i=0;i<3;i++){
      ctx.strokeStyle=tr==='rainbow'?rbCols[i%rbCols.length]:tr==='stars'?'rgba(255,214,90,.9)':tr==='bubbles'?'rgba(165,243,255,.9)':'rgba(255,255,255,.8)';
      const y=b.y-R*.6+i*18,x=b.x-b.dashDir*(R+10);
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-b.dashDir*(26+i*8),y);ctx.stroke();
    }
  }
}
function getBlobGrad(b,c){
  if(blobGradR!==R){blobGradR=R;blobGradCache=Object.create(null)}
  const key=b.col!=null?b.col:'s'+b.side;
  if(blobGradCache[key])return blobGradCache[key];
  const g=ctx.createRadialGradient(-R*.35,-R*1.55,3,0,-R*.9,R*1.7);
  g.addColorStop(0,c.l);g.addColorStop(.5,c.c);g.addColorStop(1,c.d);
  blobGradCache[key]=g;
  return g;
}
function drawBlobCosmetic(b,idx=b.side){
  const sk=blobCharSkin(b,idx);
  if(sk==='santa')drawSantaHat(b);
  else if(sk==='shades')drawShades(b);
  else if(sk==='cap')drawBaseballCap(b);
  else if(sk==='pirate')drawPirateHat(b);
  else if(sk==='crown')drawCrown(b);
}
function blob(b,idx=b.side){
  const c=BLOB_COL[b.col]||COL[b.side],sx=1+b.sq*.16,sy=1-b.sq*.16;
  ctx.save();ctx.translate(b.x,b.y+R);ctx.scale(sx,sy);
  blobPath();
  ctx.fillStyle=getBlobGrad(b,c);ctx.fill();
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
  drawBlobFace(b);
  drawBlobCosmetic(b,idx);
  ctx.restore();
}
function drawBlobFace(b){
  const face=b.side?-5:5;
  const active=react.t>0&&(state==='dead'||state==='play'||state==='paused');
  const mood=active?(b.side===react.w?'grin':'sad'):'normal';
  if(mood==='grin'){
    ctx.fillStyle='rgba(255,255,255,.32)';
    for(const o of[-15,15]){ctx.beginPath();ctx.ellipse(face+o,-R*1.12,4.5,2.6,0,0,7);ctx.fill()}
    for(const o of[-10,10]){
      ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(face+o,-R*1.42,7,8.2,0,0,7);ctx.fill();
      ctx.fillStyle='#0b2530';ctx.beginPath();ctx.arc(face+o+(b.side?-1.2:1.2),-R*1.45,3.5,0,7);ctx.fill();
      ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(face+o+(b.side?-2.2:.2),-R*1.51,1.3,0,7);ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(face-12.5,-R*1.08);
    ctx.quadraticCurveTo(face,-R*1.01,face+12.5,-R*1.08);
    ctx.quadraticCurveTo(face,-R*.52,face-12.5,-R*1.08);
    ctx.closePath();
    ctx.fillStyle='#fff';ctx.fill();
    ctx.strokeStyle='#0b2530';ctx.lineWidth=2.3;ctx.lineJoin='round';ctx.stroke();
    return;
  }
  if(mood==='sad'){
    const p=Math.max(0,Math.min(1,1-react.t/(react.max||REACT_DUR)));
    for(const o of[-10,10]){
      const px=face+o+(o<0?1.2:-1.2),py=-R*1.32;
      ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(face+o,-R*1.38,7,8.5,0,0,7);ctx.fill();
      ctx.fillStyle='#0b2530';ctx.beginPath();ctx.arc(px,py,3.3,0,7);ctx.fill();
      ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(px-1,py-1.2,1.2,0,7);ctx.fill();
      ctx.strokeStyle='rgba(135,220,255,.75)';ctx.lineWidth=2.1;ctx.lineCap='round';
      ctx.beginPath();ctx.arc(face+o,-R*1.35,6.2,.22*Math.PI,.78*Math.PI);ctx.stroke();
    }
    ctx.strokeStyle='#0b2530';ctx.lineWidth=2.4;ctx.lineCap='round';
    ctx.beginPath();
    ctx.moveTo(face-16.5,-R*1.56);ctx.lineTo(face-5.5,-R*1.68);
    ctx.moveTo(face+5.5,-R*1.68);ctx.lineTo(face+16.5,-R*1.56);
    ctx.stroke();
    const qv=Math.sin(t*.55)*.6;
    ctx.beginPath();ctx.arc(face,-R*.78+qv,8,1.2*Math.PI,1.8*Math.PI);ctx.stroke();
    const grow=Math.min(1,p/.18),roll=p<=.18?0:Math.min(1,(p-.18)/.72),fade=p<=.85?1:Math.max(0,1-(p-.85)/.15);
    if(grow>0&&fade>0){
      const ease=roll*roll*.55+roll*.45,eyeX=face+(b.side?-11:11);
      const tx=eyeX+(b.side?-1:1)*Math.sin(roll*Math.PI)*2.5,ty=-R*1.13+ease*(R*1.05),tr=4.4*grow;
      ctx.save();
      ctx.globalAlpha*=fade;
      ctx.translate(tx,ty);
      ctx.beginPath();
      ctx.moveTo(0,-tr*1.45);
      ctx.bezierCurveTo(tr*.75,-tr*.55,tr,tr*.2,0,tr);
      ctx.bezierCurveTo(-tr,tr*.2,-tr*.75,-tr*.55,0,-tr*1.45);
      ctx.closePath();
      const tg=ctx.createRadialGradient(-tr*.25,-tr*.1,tr*.1,0,tr*.15,tr*1.3);
      tg.addColorStop(0,'#e8fbff');tg.addColorStop(.45,'#72d8ff');tg.addColorStop(1,'#1e90e8');
      ctx.fillStyle=tg;ctx.fill();
      ctx.strokeStyle='rgba(7,37,48,.55)';ctx.lineWidth=1.3;ctx.stroke();
      ctx.fillStyle='rgba(255,255,255,.9)';ctx.beginPath();ctx.arc(-tr*.28,tr*.05,tr*.26,0,7);ctx.fill();
      ctx.restore();
    }
    return;
  }
  const ex=ball.x-b.x,ey=ball.y-(b.y-R*.5),ed=Math.hypot(ex,ey)||1;
  for(const o of[-10,10]){
    ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(face+o,-R*1.4,7,9,0,0,7);ctx.fill();
    ctx.fillStyle='#0b2530';ctx.beginPath();ctx.arc(face+o+ex/ed*3,-R*1.4+ey/ed*4,3.6,0,7);ctx.fill();
  }
  ctx.strokeStyle='#0b2530';ctx.lineWidth=2.4;ctx.lineCap='round';
  ctx.beginPath();ctx.arc(face,-R*1.02,6,.2*Math.PI,.8*Math.PI);ctx.stroke();
}
function drawSantaHat(b){
  const dir=b.side?1:-1,bob=Math.max(-4,Math.min(4,-b.vx*.4)),vyBob=Math.max(-4,Math.min(4,b.vy*.35));
  const tx=dir*R*.72+bob,ty=-R*2.75+vyBob;
  const g=ctx.createLinearGradient(-R*.5,-R*2.8,R*.5,-R*1.95);
  g.addColorStop(0,'#ff4757');g.addColorStop(.6,'#d92027');g.addColorStop(1,'#a31018');
  ctx.fillStyle=g;ctx.strokeStyle='rgba(7,37,48,.45)';ctx.lineWidth=1.8;
  ctx.beginPath();ctx.moveTo(-R*.64,-R*2.02);
  ctx.quadraticCurveTo(-R*.15,-R*2.88,tx,ty);
  ctx.quadraticCurveTo(R*.35,-R*2.55,R*.64,-R*2.02);
  ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#fff';ctx.strokeStyle='rgba(7,37,48,.35)';ctx.lineWidth=1.6;
  ctx.beginPath();ctx.arc(tx,ty,R*.21,0,7);ctx.fill();ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-R*.68,-R*1.88);
  ctx.quadraticCurveTo(-R*.76,-R*2.02,-R*.62,-R*2.12);
  ctx.quadraticCurveTo(-R*.3,-R*2.2,0,-R*2.17);
  ctx.quadraticCurveTo(R*.3,-R*2.2,R*.62,-R*2.12);
  ctx.quadraticCurveTo(R*.76,-R*2.02,R*.68,-R*1.88);
  ctx.quadraticCurveTo(0,-R*1.96,-R*.68,-R*1.88);
  ctx.closePath();ctx.fill();ctx.stroke();
}
function drawShades(b){
  const face=b.side?-5:5,y=-R*1.4-7.5;
  ctx.fillStyle='#141c24';ctx.strokeStyle='#ffd65a';ctx.lineWidth=2;
  for(const o of[-10,10]){
    ctx.beginPath();ctx.roundRect(face+o-8.5,y,17,13,4);ctx.fill();ctx.stroke();
    ctx.strokeStyle='rgba(255,255,255,.55)';ctx.lineWidth=1.5;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(face+o-5,y+3.5);ctx.lineTo(face+o+2,y+3.5);ctx.stroke();
    ctx.strokeStyle='#ffd65a';ctx.lineWidth=2;
  }
  ctx.fillStyle='#ffd65a';ctx.fillRect(face-2,y+4.5,4,3);
}
function drawBaseballCap(b){
  const dir=b.side?-1:1;
  ctx.fillStyle='#2f6fed';ctx.strokeStyle='rgba(7,37,48,.55)';ctx.lineWidth=1.8;
  ctx.beginPath();ctx.arc(0,-R*1.94,R*.62,Math.PI,0);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#1c46a8';
  ctx.beginPath();ctx.moveTo(0,-R*1.98);ctx.lineTo(dir*R*1.12,-R*1.86);ctx.quadraticCurveTo(dir*R*1.04,-R*1.74,0,-R*1.84);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#ffd65a';ctx.beginPath();ctx.arc(0,-R*2.56,3,0,7);ctx.fill();
}
function drawPirateHat(b){
  ctx.fillStyle='#1e232c';ctx.strokeStyle='#ffd65a';ctx.lineWidth=1.9;ctx.lineJoin='round';
  ctx.beginPath();
  ctx.moveTo(-R*.95,-R*1.92);
  ctx.quadraticCurveTo(0,-R*2.58,R*.95,-R*1.92);
  ctx.lineTo(R*.68,-R*2.5);
  ctx.quadraticCurveTo(0,-R*2.82,-R*.68,-R*2.5);
  ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#f7f8fa';ctx.beginPath();ctx.arc(0,-R*2.32,4.5,0,7);ctx.fill();
  ctx.strokeStyle='#f7f8fa';ctx.lineWidth=1.8;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(-5,-R*2.18);ctx.lineTo(5,-R*2.38);ctx.moveTo(-5,-R*2.38);ctx.lineTo(5,-R*2.18);ctx.stroke();
}
function drawCrown(b){
  const g=ctx.createLinearGradient(0,-R*2.75,0,-R*1.95);
  g.addColorStop(0,'#ffe875');g.addColorStop(1,'#e69d00');
  ctx.fillStyle=g;ctx.strokeStyle='#7a4b00';ctx.lineWidth=1.8;ctx.lineJoin='round';
  ctx.beginPath();
  ctx.moveTo(-R*.56,-R*1.98);
  ctx.lineTo(-R*.64,-R*2.56);
  ctx.lineTo(-R*.28,-R*2.26);
  ctx.lineTo(0,-R*2.68);
  ctx.lineTo(R*.28,-R*2.26);
  ctx.lineTo(R*.64,-R*2.56);
  ctx.lineTo(R*.56,-R*1.98);
  ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#ff4757';ctx.beginPath();ctx.arc(0,-R*2.18,3,0,7);ctx.fill();
  ctx.fillStyle='#3aa7ff';ctx.beginPath();ctx.arc(-R*.34,-R*2.15,2.2,0,7);ctx.fill();
  ctx.fillStyle='#2ed573';ctx.beginPath();ctx.arc(R*.34,-R*2.15,2.2,0,7);ctx.fill();
}
function drawGingerbreadBall(){
  const g=ctx.createRadialGradient(-BR*.3,-BR*.3,BR*.15,0,0,BR);
  g.addColorStop(0,'#d88f4c');g.addColorStop(.6,'#ad5e26');g.addColorStop(1,'#7b3c12');
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,BR,0,7);ctx.fill();
  ctx.fillStyle='rgba(74,32,8,.32)';
  for(const[sx,sy]of[[-.52,-.34],[.48,-.4],[.56,.24],[-.46,.42],[.12,-.62],[-.18,.68]]){
    ctx.beginPath();ctx.arc(BR*sx,BR*sy,BR*.045,0,7);ctx.fill();
  }
  ctx.strokeStyle='#fff9f0';ctx.lineWidth=Math.max(2,BR*.12);ctx.lineJoin='round';
  ctx.beginPath();
  for(let i=0;i<12;i++){
    const a1=i/12*Math.PI*2,a2=(i+1)/12*Math.PI*2,am=(a1+a2)/2;
    const x1=Math.cos(a1)*BR*.76,y1=Math.sin(a1)*BR*.76;
    const xc=Math.cos(am)*BR*.9,yc=Math.sin(am)*BR*.9;
    const x2=Math.cos(a2)*BR*.76,y2=Math.sin(a2)*BR*.76;
    if(i===0)ctx.moveTo(x1,y1);
    ctx.quadraticCurveTo(xc,yc,x2,y2);
  }
  ctx.closePath();ctx.stroke();
  for(const ox of[-1,1]){
    ctx.fillStyle='#fff9f0';ctx.beginPath();ctx.arc(ox*BR*.26,-BR*.16,BR*.13,0,7);ctx.fill();
    ctx.fillStyle='#3b1a07';ctx.beginPath();ctx.arc(ox*BR*.26,-BR*.16,BR*.065,0,7);ctx.fill();
    ctx.fillStyle='rgba(255,95,95,.65)';ctx.beginPath();ctx.arc(ox*BR*.42,BR*.04,BR*.08,0,7);ctx.fill();
  }
  ctx.strokeStyle='#fff9f0';ctx.lineWidth=Math.max(1.8,BR*.09);ctx.lineCap='round';
  ctx.beginPath();ctx.arc(0,BR*.06,BR*.26,.18*Math.PI,.82*Math.PI);ctx.stroke();
  ctx.fillStyle='#ff4757';ctx.beginPath();ctx.arc(-BR*.17,BR*.48,BR*.075,0,7);ctx.fill();
  ctx.fillStyle='#2ed573';ctx.beginPath();ctx.arc(BR*.17,BR*.48,BR*.075,0,7);ctx.fill();
}
function drawVolleyball(){
  ctx.fillStyle='#fffaf0';ctx.beginPath();ctx.arc(0,0,BR,0,7);ctx.fill();
  ctx.save();ctx.beginPath();ctx.arc(0,0,BR,0,7);ctx.clip();
  ctx.fillStyle='#ffd65a';
  ctx.beginPath();ctx.moveTo(-BR,-BR*.25);ctx.quadraticCurveTo(0,-BR*.7,BR,-BR*.2);ctx.lineTo(BR,-BR);ctx.lineTo(-BR,-BR);ctx.closePath();ctx.fill();
  ctx.fillStyle='#2f6fed';
  ctx.beginPath();ctx.moveTo(-BR,BR*.25);ctx.quadraticCurveTo(0,BR*.7,BR,BR*.2);ctx.lineTo(BR,BR);ctx.lineTo(-BR,BR);ctx.closePath();ctx.fill();
  ctx.strokeStyle='#0b3340';ctx.lineWidth=Math.max(1.4,BR*.07);
  ctx.beginPath();
  ctx.moveTo(-BR,-BR*.25);ctx.quadraticCurveTo(0,-BR*.7,BR,-BR*.2);
  ctx.moveTo(-BR,BR*.25);ctx.quadraticCurveTo(0,BR*.7,BR,BR*.2);
  ctx.moveTo(0,-BR);ctx.quadraticCurveTo(-BR*.22,0,0,BR);
  ctx.stroke();ctx.restore();
}
function drawFootball(){
  ctx.fillStyle='#f7f8fa';ctx.beginPath();ctx.arc(0,0,BR,0,7);ctx.fill();
  ctx.save();ctx.beginPath();ctx.arc(0,0,BR,0,7);ctx.clip();
  ctx.fillStyle='#1c2530';
  drawStar(0,0,BR*.38,BR*.38,5);ctx.fill();
  ctx.strokeStyle='#1c2530';ctx.lineWidth=Math.max(1.2,BR*.065);
  for(let i=0;i<5;i++){
    const a=-Math.PI/2+i*Math.PI*2/5;
    const x1=Math.cos(a)*BR*.38,y1=Math.sin(a)*BR*.38;
    const x2=Math.cos(a)*BR*.95,y2=Math.sin(a)*BR*.95;
    ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
    ctx.beginPath();ctx.arc(Math.cos(a)*BR*1.04,Math.sin(a)*BR*1.04,BR*.28,0,7);ctx.fill();
  }
  ctx.restore();
}
function drawMelonBall(){
  const g=ctx.createRadialGradient(-BR*.3,-BR*.3,BR*.1,0,0,BR);
  g.addColorStop(0,'#6ad46e');g.addColorStop(.7,'#3aa83e');g.addColorStop(1,'#1e6e24');
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,BR,0,7);ctx.fill();
  ctx.save();ctx.beginPath();ctx.arc(0,0,BR,0,7);ctx.clip();
  ctx.strokeStyle='#144e19';ctx.lineWidth=Math.max(2.6,BR*.16);ctx.lineCap='round';
  for(const ox of[-.48,0,.48]){
    ctx.beginPath();ctx.moveTo(BR*ox,-BR);ctx.quadraticCurveTo(BR*ox*.55,0,BR*ox,BR);ctx.stroke();
  }
  ctx.fillStyle='#6c4423';ctx.beginPath();ctx.arc(0,-BR*.88,BR*.12,0,7);ctx.fill();
  ctx.restore();
}
function drawGoldBall(){
  const g=ctx.createRadialGradient(-BR*.35,-BR*.35,BR*.1,0,0,BR);
  g.addColorStop(0,'#fff5a8');g.addColorStop(.45,'#ffd23f');g.addColorStop(1,'#b57400');
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,BR,0,7);ctx.fill();
  ctx.strokeStyle='rgba(255,248,200,.85)';ctx.lineWidth=Math.max(1.8,BR*.09);
  ctx.save();ctx.rotate(-.35);ctx.beginPath();ctx.ellipse(0,0,BR*.9,BR*.3,0,0,7);ctx.stroke();ctx.restore();
  ctx.fillStyle='#fffbe0';ctx.strokeStyle='#8f5600';ctx.lineWidth=1.2;
  drawStar(0,0,BR*.42,BR*.18,5);ctx.fill();ctx.stroke();
}
function drawBall(){
  const n=ball.trail.length,hot=ball.power===2,m=activeMapSkin(),bSkin=activeBallSkin();
  for(let i=0;i<n;i++){const p=ball.trail[i],k=i/n;ctx.fillStyle=hot?`rgba(255,${120+k*100|0},30,${.35*k})`:`rgba(255,255,255,${.4*k})`;ctx.beginPath();ctx.arc(p.x,p.y,BR*(.35+.6*k),0,7);ctx.fill()}
  if(ball.power>0){const g=ctx.createRadialGradient(ball.x,ball.y,BR*.6,ball.x,ball.y,BR*(hot?2.8:2));g.addColorStop(0,hot?'rgba(255,200,60,.85)':'rgba(220,250,255,.7)');g.addColorStop(1,hot?'rgba(255,70,0,0)':'rgba(127,227,255,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(ball.x,ball.y,BR*(hot?2.8:2),0,7);ctx.fill()}
  if(ball.held){const p=.5+.5*Math.sin(t*.12);ctx.strokeStyle=`rgba(255,255,255,${.35+.4*p})`;ctx.lineWidth=3;ctx.beginPath();ctx.arc(ball.x,ball.y,BR+6+p*4,0,7);ctx.stroke()}
  ctx.save();ctx.translate(ball.x,ball.y);ctx.rotate(ball.rot);
  if(bSkin==='lebkuchen')drawGingerbreadBall();
  else if(bSkin==='volleyball')drawVolleyball();
  else if(bSkin==='fussball')drawFootball();
  else if(bSkin==='melone')drawMelonBall();
  else if(bSkin==='gold')drawGoldBall();
  else{
    ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(0,0,BR,0,7);ctx.fill();
    const cs=['#ff6150','#ffd65a','#3aa7ff'];
    for(let i=0;i<3;i++){ctx.fillStyle=cs[i];ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,BR,i*2.0944,i*2.0944+1.0472);ctx.closePath();ctx.fill()}
    ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(0,0,BR*.24,0,7);ctx.fill();
  }
  ctx.restore();
  if(hot){ctx.fillStyle='rgba(255,80,20,.5)';ctx.beginPath();ctx.arc(ball.x,ball.y,BR,0,7);ctx.fill()}
  ctx.fillStyle=bSkin==='lebkuchen'?'rgba(255,255,255,.28)':'rgba(255,255,255,.75)';ctx.beginPath();ctx.ellipse(ball.x-BR*.35,ball.y-BR*.4,BR*.3,BR*.2,-.6,0,7);ctx.fill();
  ctx.strokeStyle=bSkin==='lebkuchen'?'#4a2008':bSkin==='gold'?'#7a4b00':'rgba(7,37,48,.4)';ctx.lineWidth=(bSkin==='lebkuchen'||bSkin==='gold')?2:1.5;ctx.beginPath();ctx.arc(ball.x,ball.y,BR,0,7);ctx.stroke();
  if(ball.y<-BR){
    const x=Math.max(14,Math.min(W-14,ball.x)),darkSky=m==='weihnachten'||m==='nachtstrand'||m==='sonnenuntergang';
    ctx.fillStyle=darkSky?'#ffd65a':'#0b3340';
    ctx.beginPath();ctx.moveTo(x,6);ctx.lineTo(x-9,20);ctx.lineTo(x+9,20);ctx.closePath();ctx.fill();
    if(darkSky){ctx.strokeStyle='#0a192b';ctx.lineWidth=1.5;ctx.stroke()}
  }
}
function dots(){
  const y=G+30,S=W/800,m=activeMapSkin();
  const emptyCol=m==='weihnachten'?'rgba(40,80,125,.24)':m==='nachtstrand'?'rgba(180,220,255,.26)':'rgba(120,70,20,.22)';
  for(let s=0;s<2;s++)for(let i=0;i<CFG.rules.maxTouches;i++){
    const x=s?W-26*S-i*20*S:26*S+i*20*S;
    ctx.beginPath();ctx.arc(x,y,6.5*S,0,7);
    ctx.fillStyle=i<touches[s]?COL[s].c:emptyCol;ctx.fill();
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
  const m=activeMapSkin();
  for(const p of parts){
    const k=p.l/p.m,a=1-k;
    if(p.k==='sand'){
      const rgb=m==='weihnachten'?'235,246,255':m==='nachtstrand'?'115,135,170':m==='sonnenuntergang'?'180,108,74':'214,160,80';
      ctx.fillStyle=`rgba(${rgb},${a})`;
      ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.fill();
      continue;
    }
    if(p.k==='bubble'){
      ctx.save();ctx.globalAlpha=.75*a;
      ctx.fillStyle='rgba(175,245,255,.28)';ctx.strokeStyle='#a8f5ff';ctx.lineWidth=1.3;
      ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.fill();ctx.stroke();
      ctx.fillStyle='rgba(255,255,255,.8)';ctx.beginPath();ctx.arc(p.x-p.r*.3,p.y-p.r*.3,p.r*.25,0,7);ctx.fill();
      ctx.restore();continue;
    }
    if(p.k==='star'){
      ctx.save();ctx.globalAlpha=.9*a;ctx.translate(p.x,p.y);ctx.rotate(p.rot||0);
      ctx.fillStyle='#ffe14d';drawStar(0,0,p.r,p.r*.42,4);ctx.fill();
      ctx.restore();continue;
    }
    if(p.k==='rainbow'){
      ctx.save();ctx.globalAlpha=.75*a;ctx.fillStyle=p.c||'#ff595e';
      ctx.beginPath();ctx.arc(p.x,p.y,p.r*(1-k*.3),0,7);ctx.fill();
      ctx.restore();continue;
    }
    if(p.k==='smoke')ctx.fillStyle=`rgba(70,62,62,${.45*a})`;
    else if(p.k==='air')ctx.fillStyle=`rgba(255,255,255,${.85*a})`;
    else if(p.k==='slime')ctx.fillStyle=`rgba(120,200,50,${.9*a})`;
    else ctx.fillStyle=k<.25?'#fff3a0':k<.5?'#ffb020':k<.8?'#ff4a1a':`rgba(90,70,60,${a})`;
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
function blobTagInfo(b,idx){
  if(mode==='ki')return idx===0?{label:playerName||'Du',me:true,bot:false}:{label:'AI',me:false,bot:true};
  if(mode==='local')return idx===0?{label:playerName||'Rot',me:true,bot:false}:{label:'Blau',me:false,bot:false};
  if(mode==='online'&&!is2v2()){
    const s=SLOTS_1V1[idx],def=SLOT_NAME_1V1[s];
    if(role===s)return{label:playerName||def,me:true,bot:false};
    if(!occ[idx])return{label:'Frei',me:false,bot:true};
    return{label:peerNames[s]||def,me:false,bot:false};
  }
  const mi=myBlobIdx(),s=SLOTS_2V2[idx];
  if(idx===mi)return{label:playerName||'Du',me:true,bot:false};
  if(!occ[idx])return{label:'AI',me:false,bot:true};
  return{label:peerNames[s]||SLOT_NAME[s],me:false,bot:false};
}
function measureTagWidth(label){
  if(tagWCache[label]!==undefined)return tagWCache[label];
  const tw=ctx.measureText(label).width;
  if(tagWCount>=64){tagWCache=Object.create(null);tagWCount=0}
  tagWCache[label]=tw;tagWCount++;
  return tw;
}
function drawTag(b,idx){
  const{label,me,bot}=blobTagInfo(b,idx);
  const sc=W/800>1.3?1.12:1,hasEff=eff[b.side]?.some(v=>v>0),hatOff=blobHatOffset(b,idx);
  const rawY=b.y-R*1.2-(hasEff?56:22)-hatOff;
  ctx.save();
  ctx.font='800 13px Nunito, sans-serif';
  const tw=measureTagWidth(label),pw=Math.max(34,Math.ceil(tw+16)),ph=20,halfW=(pw/2)*sc;
  const tx=Math.max(halfW+6,Math.min(W-halfW-6,b.x)),ty=Math.max(16*sc,rawY);
  ctx.translate(tx,ty);ctx.scale(sc,sc);ctx.textAlign='center';ctx.textBaseline='middle';
  if(me){
    const tip=Math.max(-pw/2+10,Math.min(pw/2-10,(b.x-tx)/sc));
    ctx.fillStyle='#ffd65a';ctx.strokeStyle='#072530';ctx.lineWidth=2.2;
    ctx.beginPath();ctx.roundRect(-pw/2,-ph/2,pw,ph,8);ctx.stroke();
    ctx.beginPath();ctx.moveTo(tip-5,ph/2-1);ctx.lineTo(tip+5,ph/2-1);ctx.lineTo(tip,ph/2+6);ctx.closePath();ctx.stroke();
    ctx.beginPath();ctx.roundRect(-pw/2,-ph/2,pw,ph,8);ctx.fill();
    ctx.beginPath();ctx.moveTo(tip-5,ph/2-2);ctx.lineTo(tip+5,ph/2-2);ctx.lineTo(tip,ph/2+6);ctx.closePath();ctx.fill();
    ctx.fillStyle='#0b3340';ctx.fillText(label,0,.5);
  }else if(bot){
    const tc=COL[b.side];
    ctx.fillStyle=tc.c;ctx.strokeStyle=tc.d;ctx.lineWidth=2.2;
    ctx.beginPath();ctx.roundRect(-pw/2,-ph/2,pw,ph,8);ctx.fill();ctx.stroke();
    ctx.fillStyle='#fff';ctx.fillText(label,0,.5);
  }else{
    ctx.fillStyle='rgba(7,37,48,.84)';ctx.strokeStyle=COL[b.side].c;ctx.lineWidth=2;
    ctx.beginPath();ctx.roundRect(-pw/2,-ph/2,pw,ph,8);ctx.fill();ctx.stroke();
    ctx.fillStyle='#f6f1e7';ctx.fillText(label,0,.5);
  }
  ctx.restore();
}
function draw(){
  fit();
  ctx.setTransform(cv.width/W,0,0,cv.height/H,0,0);
  if(shake){
    const m=activeMapSkin();
    ctx.fillStyle=m==='weihnachten'?'#cfe3f5':m==='nachtstrand'?'#39455c':m==='sonnenuntergang'?'#9e5540':'#e8b663';
    ctx.fillRect(0,0,W,H);ctx.translate(rr(-shake,shake),rr(-shake,shake));
  }
  scene();
  for(const s of scorch){ctx.fillStyle=`rgba(45,25,12,${.5*(1-s.t/s.m)})`;ctx.beginPath();ctx.ellipse(s.x,G+6,54,9,0,0,7);ctx.fill()}
  const bx=ball.x,by=ball.y;ball.x+=ballOff.x;ball.y+=ballOff.y;
  const blobs=activeBlobs(),mi=is2v2()?myBlobIdx():-1;
  const order=blobs.map((b,i)=>({b,i}));
  if(mi>=0){const k=order.findIndex(o=>o.i===mi);if(k>=0)order.push(order.splice(k,1)[0])}
  for(const b of blobs)shadow(b.x,G-R-b.y,R*.95);
  shadow(ball.x,G-BR-ball.y,BR*1.1);
  net();drawPU();
  for(const{b,i}of order)blobTrail(b,i);
  for(const{b,i}of order)blob(b,i);
  drawParts();
  for(const{b,i}of order)drawEff(b,i);
  drawBall();
  for(const{b,i}of order)drawTag(b,i);
  ball.x=bx;ball.y=by;
  drawRings();dots();banner();
  for(const b of bursts)drawBurst(b);
}
