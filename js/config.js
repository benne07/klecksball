/* Klecksball – Konstanten, Spielfeldmaße und gemeinsamer Spielzustand */

const ART_URL='https://claude.ai/artifact/Gb7SPCVkPDZFGsPMZJhZM4';
const cv=document.getElementById('c'),ctx=cv.getContext('2d');
const W=800,H=450,G=400,NX=400,NT=250,NW=5,R=34,BR=22,HITY=G-R-(R+BR),STEP=1000/60;
const GRAV=.22,SPD=9.8,AIR=89,MAXS=[12.5,15.5,19.5];
const DIFF={leicht:{spd:.66,err:44,react:15,jump:.15,dash:0,fire:0,name:'Leicht'},normal:{spd:.86,err:18,react:7,jump:.5,dash:.35,fire:.25,name:'Normal'},profi:{spd:1,err:5,react:2,jump:.9,dash:.7,fire:.55,name:'Profi'}};
const COL=[{c:'#ff6150',l:'#ffc0b2',d:'#c7362a'},{c:'#6f7bff',l:'#d0d4ff',d:'#3b43c4'}];
const RB=['Rot','Blau'],STATES=['wait','intro','play','dead','paused','over'];
const mk=(x,side)=>({x,y:G-R,vx:0,vy:0,side,sq:0,onG:true,dash:0,dashDir:side?-1:1,dashCd:0,pw:0,trail:[]});
const newBall=(x,y,vx,vy,held,rot)=>({x,y,vx,vy,held,rot,power:0,trail:[],h:0,lt:-1});
const $=id=>document.getElementById(id);
let diff='normal',mode='ki';
try{const s=localStorage.getItem('klecks-diff');if(DIFF[s])diff=s;const m=localStorage.getItem('klecks-mode');if(m==='ki'||m==='local')mode=m}catch(e){}
let P=mk(150,0),A=mk(640,1);
P.y=G-R-55;P.onG=false;
let ball=newBall(205,175,3,-4,false,.6);
let parts=[],bursts=[],rings=[],scorch=[],shake=0,fxId=0,fxLog=[],lastFx=0;
const dashReq=[0,0],lastTap=[{l:0,r:0},{l:0,r:0}];
let score=[0,0],touches=[0,0],lastSide=-1,cool=[0,0],server=0,ballSide=0;
let state='intro',prev='play',pauseT=0,t=0,lastW=-1;
const msg={w:0,b:'',t:0};
const ai={t:0,tx:620,err:0,off:16,wantJump:false,serveT:0};
const keys={},tch=[{l:false,r:false,j:false},{l:false,r:false,j:false}];
