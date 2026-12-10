/* Klecksball – Online-Modus direkt im Browser über WebRTC (PeerJS) */

/* Online: Jeder Browser rechnet seinen eigenen Klecks sofort selbst.
   Im 1v1 rechnet den Ball, auf wessen Seite er gerade ist; im 2v2 führt Rot 1 den Ball für alle und füllt freie Plätze per KI. */
const PEER_PREFIX='klecksball-v1-';
const SITE_URL='https://klecksball.web.app/';
const PEER_URLS=[
  'https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js',
  'https://unpkg.com/peerjs@1.5.5/dist/peerjs.min.js'
];
const PEER_OPTS={
  config:{
    iceServers:[
      {urls:'stun:stun.l.google.com:19302'},
      {urls:'stun:stun1.l.google.com:19302'},
      {urls:'stun:stun.cloudflare.com:3478'}
    ]
  }
};
const VALID_SLOTS=new Set(['guest','watch','r2','b1','b2']);
const FAST_DC_ID=7;
let peerLibPromise=null;
let room=null,role=null,code='',guestSeen=false,hostSeen=false,seq=0,lastSend=0,waitBack=false,joinTry=0,sendNow=false;
let ballOwner=0,ballK=0,lastH=-1,rally=0,seenRally=-1,seenReactId=0,reported=-1,prN=0,prLast=null,hostPrSeen=null,lastQ={},lastFxBy={};
let predLockUntil=0,predHitH=-1,matchId='',matchSeq=0,lastRawNms=['','','',''];
let hitN=0,hitLast=null,hostHitSeen={},groundGrace=0,groundPend=null,hostClockOff=null,lastPingUi=-1,lastPingUiAt=0;
const ballOff={x:0,y:0};
/* Laufzeitmessung: jeder sendet seine Uhrzeit mit und spiegelt die zuletzt empfangene zurück */
let rttEst=0,rttBy={},lastRemTs={},lastRemRecv={};
const rttSample=(prev,raw)=>{if(!(raw>=0&&raw<1000))return prev;if(!prev)return raw;const capped=Math.min(raw,prev*1.8+40);return prev*.85+capped*.15};
const leadFramesFloat=who=>{const r=who&&rttBy[who]!=null?rttBy[who]:rttEst;return Math.min(8,Math.max(0,r/2/STEP))};
const blobLeadFrames=who=>Math.min(5,leadFramesFloat(who));
function attachFastChannel(conn,onData){
  const pc=conn&&conn.peerConnection;
  if(!pc||typeof pc.createDataChannel!=='function')return null;
  try{
    const fdc=pc.createDataChannel('kb-fast',{negotiated:true,id:FAST_DC_ID,ordered:false,maxRetransmits:0});
    if(fdc.readyState==='open')netLogFastDc(fdc);
    fdc.onopen=()=>netLogFastDc(fdc);
    fdc.onmessage=ev=>{if(typeof ev.data==='string')try{onData(JSON.parse(ev.data),true)}catch(e){}};
    return fdc;
  }catch(e){return null}
}
const tgt={P:{x:175,y:G-R,vx:0,vy:0},A:{x:625,y:G-R,vx:0,vy:0}};
const tgt4=START_X4.map(x=>({x,y:G-R,vx:0,vy:0}));
const mySide=()=>role==='host'||role==='r2'?0:role==='guest'||role==='b1'||role==='b2'?1:-1;
const myBlobIdx=()=>is2v2()?({host:0,r2:1,b1:2,b2:3}[role]??-1):(role==='host'?0:role==='guest'?1:-1);
const myBlob=()=>{const i=myBlobIdx();return i>=0?activeBlobs()[i]:null};
const ownBall=()=>mode!=='online'||(is2v2()?role==='host':ballOwner===mySide());
const canSwap=()=>is2v2()&&(state==='wait'||state==='over');
const parseHash=()=>{const m=/^#spiel(2?)-([a-z0-9]{6})$/.exec(location.hash||'');return m?{code:m[2],fmt:m[1]==='2'?'2v2':'1v1'}:null};
const hashStr=(c,f=onlineFmt)=>`#spiel${f==='2v2'?'2':''}-${c}`;
const link=()=>(location.protocol==='file:'?SITE_URL:location.href.split('#')[0])+hashStr(code);
const newCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),x=>'abcdefghijkmnpqrstuvwxyz23456789'[x%32]).join('');
const hashCode=()=>parseHash()?.code||'';

function loadPeerJS(){
  if(typeof Peer!=='undefined')return Promise.resolve();
  if(peerLibPromise)return peerLibPromise;
  peerLibPromise=(async()=>{
    for(const url of PEER_URLS){
      try{
        await new Promise((res,rej)=>{
          const s=document.createElement('script');
          s.src=url;s.async=true;
          s.onload=()=>typeof Peer!=='undefined'?res():rej(new Error('Peer fehlt'));
          s.onerror=()=>rej(new Error('Laden fehlgeschlagen'));
          document.head.appendChild(s);
        });
        return;
      }catch(e){}
    }
    peerLibPromise=null;
    throw new Error('offline');
  })();
  return peerLibPromise;
}

function peerError(code,msg){const e=new Error(msg||code);e.code=code;return e}

/* Host-Raum: reserviert die Raum-ID bei PeerJS und verteilt Zustände an Mitspieler und Zuschauer */
function openHostRoom(roomCode,initFmt='1v1'){
  return new Promise((resolve,reject)=>{
    const peer=new Peer(PEER_PREFIX+roomCode,PEER_OPTS);
    let opened=false,closed=false,myPresence=null,lastSentAt=0,curFmt=initFmt==='2v2'?'2v2':'1v1';
    let slotPeer={};
    const clients=new Map();
    const slotOrder=()=>curFmt==='2v2'?['b1','r2','b2']:['guest'];
    const assignSlot=pid=>{for(const s of slotOrder())if(!slotPeer[s]){slotPeer[s]=pid;return s}return'watch'};
    const canSend=(conn,urgent)=>{
      if(!conn||!conn.open)return false;
      const dc=conn.dataChannel;
      return !dc||dc.bufferedAmount<=(urgent?65536:16384);
    };
    const buildSnap=excludePid=>{
      const snap=[];
      if(myPresence)snap.push({peer:peer.id,p:myPresence});
      if(curFmt!=='2v2')for(const [pid,o]of clients)if(pid!==excludePid&&o.presence)snap.push({peer:pid,p:o.presence});
      return snap;
    };
    const timer=setTimeout(()=>{
      if(opened)return;
      closed=true;clearInterval(hbTimer);try{peer.destroy()}catch(e){}
      reject(peerError('timeout','Zeitüberschreitung beim Verbinden'));
    },12000);

    const dropClient=pid=>{
      const entry=clients.get(pid);
      if(!entry)return;
      try{entry.fastDc?.close()}catch(e){}
      clients.delete(pid);
      const freed=entry.slot;
      if(freed&&freed!=='watch'&&slotPeer[freed]===pid){
        delete slotPeer[freed];
        for(const [npid,ne]of clients){
          if(ne.slot==='watch'&&ne.conn.open){ne.slot=freed;slotPeer[freed]=npid;try{ne.conn.send({slot:freed,fmt:curFmt})}catch(e){}break}
        }
      }
      for(const [,o]of clients)if(o.conn.open)try{o.conn.send({bye:pid})}catch(e){}
    };

    const hbTimer=setInterval(()=>{
      if(closed)return;
      const now=performance.now();
      const peerIds=curFmt==='1v1'?Array.from(clients.keys()):null;
      for(const [pid,e]of Array.from(clients.entries())){
        if(now-e.lastSeen>8000){try{e.conn.close()}catch(err){}dropClient(pid);continue}
        if(e.conn.open&&now-lastSentAt>1000){
          const hb={hb:1,slot:e.slot,fmt:curFmt};
          if(peerIds)hb.peers=peerIds;
          try{e.conn.send(hb)}catch(err){}
        }
      }
      if(now-lastSentAt>1000)lastSentAt=now;
    },1500);

    peer.on('open',()=>{
      if(closed)return;
      opened=true;clearTimeout(timer);
      resolve({
        isHost:true,
        slot:'host',
        get fmt(){return curFmt},
        setFmt(newFmt){
          curFmt=newFmt==='2v2'?'2v2':'1v1';
          slotPeer={};
          for(const [pid,e]of clients){
            e.slot=e.conn.open?assignSlot(pid):'watch';
            e.presence=null;e.lastQ=0;e.hit=null;
          }
          for(const [pid,e]of clients)if(e.conn.open){
            for(const [opid,oe]of clients)if(opid!==pid&&oe.conn.open)try{oe.conn.send({bye:pid})}catch(err){}
            try{e.conn.send({slot:e.slot,fmt:curFmt})}catch(err){}
          }
        },
        rotateTeams(){
          if(curFmt!=='2v2'||!canSwap())return;
          const ring=['r2','b1','b2'],prev={r2:slotPeer.r2,b1:slotPeer.b1,b2:slotPeer.b2};
          slotPeer={};
          for(let i=0;i<3;i++){
            const pid=prev[ring[i]];
            if(!pid)continue;
            const ns=ring[(i+1)%3];
            slotPeer[ns]=pid;
            const e=clients.get(pid);
            if(e){e.slot=ns;e.presence=null;e.lastQ=0;e.hit=null}
          }
          for(const [pid,e]of clients)if(e.conn.open){
            for(const [opid,oe]of clients)if(opid!==pid&&oe.conn.open)try{oe.conn.send({bye:pid})}catch(err){}
            try{e.conn.send({slot:e.slot,fmt:curFmt})}catch(err){}
          }
        },
        peers(){
          const list=[{peer:peer.id,sameTab:true,presence:myPresence,recvAt:0,hit:null,hitRecvAt:0}];
          for(const [pid,e]of clients)list.push({peer:pid,sameTab:false,presence:e.presence,recvAt:e.recvAt,hit:e.hit,hitRecvAt:e.hitRecvAt});
          return list;
        },
        presence(p,urgent){
          myPresence=p;lastSentAt=performance.now();
          let fastRaw=null;
          for(const [,e]of clients){
            const fdc=e.fastDc;
            if(fdc&&fdc.readyState==='open'){
              const buf=fdc.bufferedAmount;
              if(urgent||buf<=8192){
                if(!fastRaw)fastRaw=JSON.stringify({peer:peer.id,p});
                try{fdc.send(fastRaw);netLogTx(true,buf,false)}catch(err){}
              }else netLogTx(true,buf,true);
            }else if(canSend(e.conn,urgent)){
              const dc=e.conn.dataChannel;
              try{e.conn.send({peer:peer.id,p,slot:e.slot,fmt:curFmt});netLogTx(false,dc?dc.bufferedAmount:0,false)}catch(err){}
            }else if(e.conn&&e.conn.open){
              const dc=e.conn.dataChannel;
              netLogTx(false,dc?dc.bufferedAmount:0,true);
            }
          }
          return Promise.resolve();
        },
        leave(){
          if(closed)return Promise.resolve();
          closed=true;clearTimeout(timer);clearInterval(hbTimer);
          for(const [,e]of clients){try{e.fastDc?.close()}catch(err){}try{e.conn.close()}catch(err){}}
          clients.clear();slotPeer={};
          try{peer.destroy()}catch(err){}
          return Promise.resolve();
        }
      });
    });

    peer.on('connection',conn=>{
      if(closed){try{conn.close()}catch(e){}return}
      const entry={conn,fastDc:null,presence:null,slot:'watch',lastSeen:performance.now(),recvAt:0,lastQ:0,hit:null,hitRecvAt:0};
      const handleData=(d,fromFast)=>{
        if(closed||!d||typeof d!=='object')return;
        netLogRx(!!fromFast);
        const now=performance.now();
        entry.lastSeen=now;
        if(d.swap&&canSwap()&&curFmt==='2v2'){
          const cand=entry.slot==='r2'?['b1','b2']:entry.slot==='watch'?['b1','r2','b2']:['r2'];
          const ns=cand.find(s=>!slotPeer[s]);
          if(ns){
            if(entry.slot&&entry.slot!=='watch')delete slotPeer[entry.slot];
            entry.slot=ns;slotPeer[ns]=conn.peer;entry.presence=null;entry.lastQ=0;entry.hit=null;
            try{conn.send({slot:ns,fmt:curFmt})}catch(e){}
          }
          return;
        }
        if(curFmt==='2v2'&&Array.isArray(d.ht)){entry.hit=d.ht;entry.hitRecvAt=now}
        if(d.p&&typeof d.p==='object'){
          if(d.p.role!==entry.slot)return;
          const q=num(d.p.q);
          if(entry.lastQ&&q<=entry.lastQ&&entry.lastQ-q<100){netLogOoo();return}
          entry.lastQ=q;
          entry.presence=d.p;entry.recvAt=now;
          if(curFmt==='2v2'&&Array.isArray(d.p.ht)){entry.hit=d.p.ht;entry.hitRecvAt=now}
          if(curFmt==='1v1'){
            const pkt={peer:conn.peer,p:d.p};
            for(const [pid,o]of clients)if(pid!==conn.peer&&canSend(o.conn,false))try{o.conn.send(pkt)}catch(e){}
          }
        }
      };
      const onOpen=()=>{
        if(closed||clients.has(conn.peer))return;
        for(const s of slotOrder()){
          const sp=slotPeer[s],se=sp?clients.get(sp):null;
          if(sp&&(!se||!se.conn.open||performance.now()-se.lastSeen>3500)){
            try{se?.conn.close()}catch(e){}
            dropClient(sp);
          }
        }
        const slot=assignSlot(conn.peer);
        entry.slot=slot;
        clients.set(conn.peer,entry);
        entry.fastDc=attachFastChannel(conn,handleData);
        try{conn.send({snap:buildSnap(conn.peer),slot,fmt:curFmt})}catch(e){}
      };
      conn.on('open',onOpen);
      conn.on('data',d=>handleData(d,false));
      conn.on('close',()=>dropClient(conn.peer));
      conn.on('error',()=>dropClient(conn.peer));
      conn.on('iceStateChanged',st=>{if(st==='failed'||st==='closed')dropClient(conn.peer)});
      if(conn.open)onOpen();
    });

    peer.on('disconnected',()=>{
      if(!closed&&!peer.destroyed)setTimeout(()=>{if(!closed&&!peer.destroyed&&peer.disconnected)try{peer.reconnect()}catch(e){}},1500);
    });
    peer.on('error',err=>{
      if(!opened){
        closed=true;clearTimeout(timer);clearInterval(hbTimer);
        try{peer.destroy()}catch(e){}
        reject(peerError(err?.type||'error',err?.message));
      }
    });
  });
}

/* Gast-Raum: verbindet sich per WebRTC direkt mit dem Host (und verbindet bei Neustart von Rot automatisch neu) */
function openGuestRoom(roomCode){
  return new Promise((resolve,reject)=>{
    const hostId=PEER_PREFIX+roomCode;
    const peer=new Peer(PEER_OPTS);
    let ready=false,closed=false,conn=null,fastDc=null,connStart=0,myPresence=null,lastSentAt=0,lastHostSeen=0,reconnT=null,assignedSlot=null,assignedFmt=null;
    const remote=new Map(),remoteQ=new Map(),remoteRecv=new Map();

    const failInit=(errCode,msg)=>{
      if(ready||closed)return;
      closed=true;clearTimeout(initTimer);clearInterval(hbTimer);clearTimeout(reconnT);
      try{conn?.close()}catch(e){}
      try{peer.destroy()}catch(e){}
      reject(peerError(errCode,msg));
    };

    const initTimer=setTimeout(()=>failInit('webrtc-timeout','Direkte Verbindung (WebRTC) konnte nicht aufgebaut werden'),10000);

    const scheduleReconnect=()=>{
      if(closed||!ready||reconnT)return;
      reconnT=setTimeout(()=>{
        reconnT=null;
        if(closed||!ready||(conn&&conn.open))return;
        if(peer.destroyed)return;
        if(peer.disconnected){try{peer.reconnect()}catch(e){}scheduleReconnect();return}
        connectHost();
      },2500);
    };

    const dropHost=c=>{
      if(conn&&c&&conn!==c)return;
      try{fastDc?.close()}catch(e){}
      try{(c||conn)?.close()}catch(e){}
      fastDc=null;conn=null;remote.clear();remoteQ.clear();remoteRecv.clear();
      if(ready&&!closed)scheduleReconnect();
    };

    const finishReady=()=>{
      if(ready||closed)return;
      ready=true;clearTimeout(initTimer);
      resolve({
        isHost:false,
        get slot(){return assignedSlot},
        get fmt(){return assignedFmt},
        requestSwap(){if(conn&&conn.open)try{conn.send({swap:1})}catch(e){}},
        peers(){
          const list=[{peer:peer.id,sameTab:true,presence:myPresence,recvAt:0}];
          for(const [pid,p]of remote)list.push({peer:pid,sameTab:false,presence:p,recvAt:remoteRecv.get(pid)||0});
          return list;
        },
        sendHit(ht){
          if(fastDc&&fastDc.readyState==='open')try{fastDc.send(JSON.stringify({ht}))}catch(e){}
          if(conn&&conn.open)try{conn.send({ht})}catch(e){}
        },
        presence(p,urgent){
          myPresence=p;lastSentAt=performance.now();
          if(fastDc&&fastDc.readyState==='open'){
            const buf=fastDc.bufferedAmount;
            if(urgent||buf<=8192){try{fastDc.send(JSON.stringify({p}));netLogTx(true,buf,false)}catch(e){}}
            else netLogTx(true,buf,true);
          }else if(conn&&conn.open){
            const dc=conn.dataChannel,buf=dc?dc.bufferedAmount:0;
            if(urgent||!dc||buf<=16384){try{conn.send({p});netLogTx(false,buf,false)}catch(e){}}
            else netLogTx(false,buf,true);
          }
          return Promise.resolve();
        },
        leave(){
          if(closed)return Promise.resolve();
          closed=true;clearTimeout(initTimer);clearInterval(hbTimer);clearTimeout(reconnT);
          try{fastDc?.close()}catch(e){}
          try{conn?.close()}catch(e){}
          fastDc=null;remote.clear();remoteQ.clear();remoteRecv.clear();
          try{peer.destroy()}catch(e){}
          return Promise.resolve();
        }
      });
    };

    const connectHost=()=>{
      if(closed||peer.destroyed)return;
      if(fastDc){try{fastDc.close()}catch(e){}fastDc=null}
      if(conn){const prev=conn;conn=null;try{prev.close()}catch(e){}}
      connStart=performance.now();
      const c=peer.connect(hostId,{reliable:true,serialization:'json'});
      conn=c;
      const handleData=(d,fromFast)=>{
        if(closed||conn!==c||!d||typeof d!=='object')return;
        netLogRx(!!fromFast);
        const recvAt=performance.now();
        lastHostSeen=recvAt;
        if(d.fmt==='1v1'||d.fmt==='2v2')assignedFmt=d.fmt;
        if(VALID_SLOTS.has(d.slot))assignedSlot=d.slot;
        if(Array.isArray(d.peers)){
          const live=new Set(d.peers);
          for(const [pid,p]of Array.from(remote.entries())){
            if(p&&p.role!=='host'&&!live.has(pid)){remote.delete(pid);remoteQ.delete(pid);remoteRecv.delete(pid)}
          }
        }
        if(Array.isArray(d.snap)){
          remote.clear();remoteQ.clear();remoteRecv.clear();
          for(const item of d.snap)if(item&&item.peer&&item.p){
            remote.set(item.peer,item.p);
            remoteQ.set(item.peer,num(item.p.q));
            remoteRecv.set(item.peer,recvAt);
          }
          if(!ready&&Array.from(remote.values()).some(p=>p&&p.role==='host'))finishReady();
          return;
        }
        if(d.bye){remote.delete(d.bye);remoteQ.delete(d.bye);remoteRecv.delete(d.bye);if(!d.p)return}
        if(d.peer&&d.p&&typeof d.p==='object'){
          const q=num(d.p.q),prevQ=remoteQ.get(d.peer);
          if(prevQ&&q<=prevQ&&prevQ-q<100){netLogOoo();return}
          remote.set(d.peer,d.p);remoteQ.set(d.peer,q);remoteRecv.set(d.peer,recvAt);
          if(!ready&&d.p.role==='host')finishReady();
        }
      };
      c.on('open',()=>{
        if(closed||conn!==c){try{c.close()}catch(e){}return}
        lastHostSeen=performance.now();
        fastDc=attachFastChannel(c,handleData);
        if(myPresence)try{c.send({p:myPresence})}catch(e){}
      });
      c.on('data',d=>handleData(d,false));
      c.on('close',()=>dropHost(c));
      c.on('error',()=>dropHost(c));
      c.on('iceStateChanged',st=>{if(st==='failed'||st==='closed')dropHost(c)});
    };

    const hbTimer=setInterval(()=>{
      if(closed||!ready)return;
      const now=performance.now();
      if(conn&&conn.open){
        if(lastHostSeen&&now-lastHostSeen>8000){const old=conn;try{old.close()}catch(e){}dropHost(old);return}
        if(now-lastSentAt>1000){lastSentAt=now;try{conn.send({hb:1})}catch(e){}}
      }else if(conn){
        if(now-connStart>8000){const old=conn;try{old.close()}catch(e){}dropHost(old)}
      }else if(!reconnT)scheduleReconnect();
    },1500);

    peer.on('open',()=>{if(!closed)connectHost()});
    peer.on('disconnected',()=>{
      if(!closed&&!peer.destroyed)setTimeout(()=>{if(!closed&&!peer.destroyed&&peer.disconnected)try{peer.reconnect()}catch(e){}},1500);
    });
    peer.on('error',err=>{
      const t=err?.type||'error';
      if(!ready)failInit(t,err?.message);
      else if(t==='peer-unavailable')dropHost(conn);
    });
  });
}

function renderSlots(){
  const el=$('netSlots'),show=mode==='online'&&is2v2()&&!!room;
  el.hidden=!show;
  if(!show)return;
  el.textContent='';
  const mi=myBlobIdx();
  for(let i=0;i<4;i++){
    const s=SLOTS_2V2[i],me=i===mi,bot=!occ[i],who=i===0?'host':s;
    const b=document.createElement('span');
    b.className=`slot c${i}`+(me?' me':'')+(bot?' bot':'');
    const d=document.createElement('i');d.className='sdot';
    const lbl=me?(playerName?`${playerName} (du)`:`${SLOT_NAME[s]} (du)`):bot?`${SLOT_NAME[s]} (AI)`:(peerNames[who]||SLOT_NAME[s]);
    b.append(d,lbl);
    el.append(b);
  }
}
function netUI(){
  const n=$('netS'),ok=role==='host'?guestSeen:hostSeen,cnt=occ[0]+occ[1]+occ[2]+occ[3];
  let txt='Verbinde …';
  if(room){
    if(is2v2()){
      if(role==='host'){
        const rtts=['r2','b1','b2'].filter(s=>occ[SLOTS_2V2.indexOf(s)]&&rttBy[s]>0).map(s=>rttBy[s]);
        const avg=rtts.length?Math.round(rtts.reduce((a,b)=>a+b,0)/rtts.length):0;
        txt=guestSeen?`2v2 · ${cnt}/4 Spieler`+(avg>0?` · Ø ${avg} ms`:''):'2v2 · Warte auf Mitspieler (1/4)';
      }else if(role==='watch')txt='2v2 · Du schaust zu';
      else txt=hostSeen?`${SLOT_NAME[role]} · ${cnt}/4 Spieler`+(rttEst>0?` · ${Math.round(rttEst)} ms`:''):'Warte auf Rot 1';
    }else{
      txt=role==='host'?(guestSeen?'Blau ist verbunden':'Warte auf Mitspieler'):role==='guest'?(hostSeen?'Verbunden mit Rot':'Warte auf Rot'):role==='watch'?'Du schaust zu':'Verbinde …';
    }
  }
  n.textContent='';const d=document.createElement('i');d.className='dot'+(ok?' ok':'');n.append(d,txt);
  $('netL').value=code?link():'';
  renderSlots();
  const sw=$('bSwap');
  sw.hidden=!(mode==='online'&&is2v2()&&room&&canSwap()&&(role==='host'?guestSeen:role!=='watch'));
  sw.textContent=role==='host'?'Teams tauschen':'Team wechseln';
  for(const b of document.querySelectorAll('#onlineSeg button'))b.disabled=mode==='online'&&!!room&&role!=='host';
  names();
  $('bNew').disabled=$('bPause').disabled=mode==='online'&&role!=='host';
  netLogSyncPlayers();
  netLogUpdateUI();
}
function resetPeerNames(){peerNames={host:'',guest:'',r2:'',b1:'',b2:''}}
function resetNet(){
  ballOwner=0;ballK=0;lastH=-1;rally=0;seenRally=-1;seenReactId=0;reported=-1;prLast=null;hostPrSeen=null;lastQ={};lastFxBy={};pkLast=null;hostPkSeen=null;
  predLockUntil=0;predHitH=-1;ballOff.x=ballOff.y=0;fxLog=[];sendNow=false;rttEst=0;rttBy={};lastRemTs={};lastRemRecv={};msg.t=0;clearReact();matchId='';matchSeq=0;lastRawNms=['','','',''];
  hitLast=null;hostHitSeen={};groundGrace=0;groundPend=null;hostClockOff=null;lastPingUi=-1;lastPingUiAt=0;resetPeerNames();
}
const nextOnlineMatchId=()=>`${code||'lokal'}-${++matchSeq}-${newCode().slice(0,4)}`;
function syncFmt(f){
  if((f==='1v1'||f==='2v2')&&f!==onlineFmt){
    onlineFmt=f;
    syncCourt();
    if(typeof syncFmtUI==='function')syncFmtUI();
    if(code){try{history.replaceState(null,'',hashStr(code,onlineFmt))}catch(e){}}
    if(state==='wait'){P=mk(175,0,0);A=mk(625,1,2);resetBlobs4();ball=newBall(serveX(server),serveY(),0,0,true,0)}
  }
}
async function goOnline(c,creator){
  const my=++joinTry;
  if(room){room.leave().catch(()=>{});room=null}
  code=c;role=null;guestSeen=hostSeen=false;waitBack=false;occ=[1,0,0,0];resetNet();
  syncCourt();P=mk(175,0,0);A=mk(625,1,2);resetBlobs4();ball=newBall(serveX(0),serveY(),0,0,true,0);
  const wantHash=hashStr(c);
  if(location.hash!==wantHash){try{history.replaceState(null,'',wantHash)}catch(e){try{location.hash=wantHash.slice(1)}catch(e2){}}}
  score=[0,0];touches=[0,0];hud();state='wait';netUI();
  showOv('Verbinde …','Einen Moment, der Spielraum wird geöffnet.',null);
  if(typeof RTCPeerConnection==='undefined'){
    showOv('Online geht hier nicht','Dein Browser unterstützt kein WebRTC für direkte Verbindungen.',null);
    return;
  }
  try{await loadPeerJS()}catch(e){
    if(my===joinTry)showOv('Keine Verbindung','Der Online-Modus braucht eine Internetverbindung. Prüfe deine Verbindung und versuch es noch einmal.','Nochmal versuchen',()=>goOnline(code,creator));
    return;
  }
  if(my!==joinTry)return;

  let r=null;
  try{
    if(creator){
      for(let tries=0;tries<3;tries++){
        try{r=await openHostRoom(code,onlineFmt);break}
        catch(e){
          if(e?.code==='unavailable-id'&&tries<2){
            code=newCode();
            try{history.replaceState(null,'',hashStr(code))}catch(err){}
            netUI();
          }else throw e;
        }
      }
    }else{
      try{r=await openGuestRoom(code)}
      catch(e){
        if(my!==joinTry)return;
        if(e?.code==='peer-unavailable'){
          try{r=await openHostRoom(code,onlineFmt)}
          catch(e2){
            if(e2?.code==='unavailable-id')r=await openGuestRoom(code);
            else throw e2;
          }
        }else throw e;
      }
    }
  }catch(e){
    if(my!==joinTry)return;
    const msg=e?.code==='webrtc-timeout'
      ?'Direkte Verbindung blockiert (WebRTC). In manchen Schul- oder Firmen-WLANs sind direkte Verbindungen gesperrt – im Heim-WLAN oder per Mobilfunk klappt es meist sofort.'
      :`Der Raum ließ sich nicht öffnen (${String(e?.code||'Fehler')}). Versuch es gleich noch einmal.`;
    showOv('Verbindung fehlgeschlagen',msg,'Nochmal versuchen',()=>goOnline(code,creator));
    return;
  }
  if(my!==joinTry){r.leave().catch(()=>{});return}
  room=r;
  if(room.isHost){
    if(room.fmt!==onlineFmt)room.setFmt(onlineFmt);
    const want=hashStr(code,onlineFmt);
    if(location.hash!==want){try{history.replaceState(null,'',want)}catch(e){}}
    becomeHost();
  }
  else decideRole();
  netUI();
}
function others(){return room?room.peers().filter(p=>!p.sameTab&&p.presence&&typeof p.presence==='object'):[]}
function decideRole(){
  if(!room)return;
  if(room.fmt)syncFmt(room.fmt);
  const o=others(),h=o.some(p=>p.presence.role==='host'),g=o.some(p=>p.presence.role==='guest');
  if(!h)becomeHost();
  else{
    role=VALID_SLOTS.has(room.slot)?room.slot:(is2v2()?'b1':(g?'watch':'guest'));
    resetNet();syncCourt();
    P=mk(175,0,0);A=mk(625,1,2);resetBlobs4();ball=newBall(serveX(0),serveY(),0,0,true,0);
    room.presence({role,fmt:onlineFmt,nm:playerName,q:++seq,me:null,bl:null,g:null,pr:null,fx:[]}).catch(()=>{});
    state='wait';hostSeen=true;guestOverlay();
  }
  netUI();
}
function becomeHost(){
  role='host';resetNet();resetPU();resetAiStyle();syncCourt();score=[0,0];server=0;hud();P=mk(175,0,0);A=mk(625,1,2);resetBlobs4();
  ball=newBall(serveX(0),serveY(),0,0,true,0);state='wait';
  const o=others();
  if(is2v2()){
    occ=[1,0,0,0];
    for(let i=1;i<4;i++)occ[i]=o.some(p=>p.presence.role===SLOTS_2V2[i])?1:0;
    guestSeen=!!(occ[1]||occ[2]||occ[3]);
  }else{
    occ=[1,0,0,0];
    guestSeen=o.some(p=>p.presence.role==='guest');
  }
  room.presence(payload()).catch(()=>{});
  hostOverlay();netUI();
}
function hostSwitchFmt(f){
  if(mode!=='online'||role!=='host'||!room)return;
  netLogFinish('leave',false);
  onlineFmt=f==='2v2'?'2v2':'1v1';
  try{history.replaceState(null,'',hashStr(code,onlineFmt))}catch(e){}
  room.setFmt(onlineFmt);
  resetNet();resetPU();resetAiStyle();syncCourt();score=[0,0];server=0;hud();
  P=mk(175,0,0);A=mk(625,1,2);resetBlobs4();
  ball=newBall(serveX(0),serveY(),0,0,true,0);state='wait';waitBack=false;
  const o=others();
  if(is2v2()){
    occ=[1,0,0,0];
    for(let i=1;i<4;i++)occ[i]=o.some(p=>p.presence.role===SLOTS_2V2[i])?1:0;
    guestSeen=!!(occ[1]||occ[2]||occ[3]);
  }else{
    occ=[1,0,0,0];
    guestSeen=o.some(p=>p.presence.role==='guest');
  }
  room.presence(payload()).catch(()=>{});
  hostOverlay();netUI();
}
function hostRotateTeams(){
  if(mode!=='online'||role!=='host'||!room||!canSwap())return;
  room.rotateTeams();
  occ=[1,0,0,0];guestSeen=false;lastQ={};lastFxBy={};rttBy={};hostHitSeen={};resetPeerNames();
  resetBlobs4();room.presence(payload()).catch(()=>{});
  if(state==='wait')hostOverlay();
  netUI();
}
function guestSwapTeam(){
  if(mode!=='online'||!room||role==='host'||!canSwap())return;
  room.requestSwap();
}
function leaveOnline(){
  joinTry++;
  netLogFinish('leave',false);
  if(room)room.leave().catch(()=>{});
  room=null;role=null;code='';guestSeen=hostSeen=false;occ=[1,0,0,0];resetNet();
  if(hashCode()){try{location.hash=''}catch(e){}}
}
function hostOverlay(){
  if(is2v2()){
    const cnt=occ[0]+occ[1]+occ[2]+occ[3];
    if(!guestSeen)showOv('2v2 Online · Warte auf Mitspieler','Schick den Link an bis zu 3 Freunde. Freie Plätze füllt die KI – für den Anpfiff braucht es mindestens eine zweite Person.','Link kopieren',copyLink);
    else showOv(`2v2 bereit (${cnt}/4 Spieler)`,'Du spielst Rot 1 (links). Freie Plätze übernimmt die KI.', 'Anpfiff',newGame);
  }else{
    if(!guestSeen)showOv('Warte auf Mitspieler','Schick den Link unter dem Spielfeld an die Person, mit der du spielen willst. Sobald sie ihn öffnet, geht es los.','Link kopieren',copyLink);
    else showOv('Blau ist da','Du spielst Rot auf der linken Seite. Es geht los, sobald du anpfeifst.','Anpfiff',newGame);
  }
}
function guestOverlay(){
  if(role===null){showOv('Verbinde …','Einen Moment, ich suche das Spiel.',null);return}
  const hostName=is2v2()?'Rot 1':'Rot';
  const who=role==='watch'?(is2v2()?'Das Spiel ist voll, du schaust zu. ':'Es spielen schon zwei, du schaust zu. '):is2v2()?`Du spielst ${SLOT_NAME[role]} (${mySide()?'rechts':'links'}). `:'';
  if(!hostSeen){showOv(`Warte auf ${hostName}`,who+`${hostName} ist gerade nicht im Spiel. Sobald ${hostName} die Seite offen hat, geht es weiter.`,null);return}
  if(state==='play'||state==='dead'){hideOv();return}
  if(state==='paused'){showOv('Pause',who+`${hostName} hat das Spiel angehalten.`,null);return}
  if(state==='over'){const w=score[0]>score[1]?0:1;showOv(winText(w),`Endstand ${score[0]} : ${score[1]}. ${hostName} kann eine neue Runde starten.`,null);if(!is2v2()&&typeof showMatchLeaderboardInOverlay==='function')showMatchLeaderboardInOverlay();return}
  showOv('Verbunden',who?`${who}${hostName} pfeift gleich an.`:'Du spielst Blau auf der rechten Seite. Rot pfeift gleich an.',null);
}
function copyLink(){
  const b=$('bCopy'),l=link();
  try{navigator.clipboard.writeText(l).then(()=>{b.textContent='Kopiert';setTimeout(()=>b.textContent='Link kopieren',1600)},()=>$('netL').select())}catch(e){$('netL').select()}
}

/* Punkte: Rot vergibt sie selbst, Blau meldet Fehler auf seiner Seite (Ball im Sand, vier Berührungen) an Rot */
function scoreTo(w,why,ground=false){
  if(mode!=='online'||role==='host'){point(w,why,ground);return}
  if(!is2v2()&&role==='guest'&&reported!==rally){
    reported=rally;prN++;prLast=[prN,w,why,rally,ground?1:0];sendNow=true;
    if(ground)startReact(w,rally);
  }
}

/* Was gesendet wird: der eigene Klecks, der Ball (mit Besitzer und Wechselzähler), Effekte; Rot zusätzlich den Spielstand */
const r1=v=>Math.round(v*10)/10;
const num=v=>Number.isFinite(+v)?+v:0;
const at=(a,i)=>Array.isArray(a)?num(a[i]):0;
function blobPack(b){return[r1(b.x),r1(b.y),r1(b.vx),r1(b.vy),r1(b.sq),b.dash>0?1:0,b.dashDir,b.pw>0?1:0,b.pwLvl|0,b.pwDir<0?-1:1,b.onG?1:0]}
function applyRemoteBlob(b,g,arr,frames){
  g.x=at(arr,0);g.y=at(arr,1);g.vx=at(arr,2);g.vy=at(arr,3);g.age=0;
  b.sq=at(arr,4);b.dash=at(arr,5);b.dashDir=at(arr,6)<0?-1:1;
  if(arr.length>=10){b.pw=at(arr,7)?1:0;b.pwLvl=at(arr,8);b.pwDir=at(arr,9)<0?-1:1}
  const lo=b.side?NX+NW+R:R,hi=b.side?W-R:NX-NW-R;
  let rem=frames;
  while(rem>0){
    const h=Math.min(1,rem);
    g.x=Math.max(lo,Math.min(hi,g.x+g.vx*h));
    g.vy=Math.min(g.vy+CFG.player.gravity*h,20);
    g.y+=g.vy*h;
    if(g.y>=G-R){g.y=G-R;g.vy=0}
    rem-=h;
  }
  b.vx=g.vx;b.vy=g.vy;
  if(g.y>=G-R-.5)b.onG=true;
  else if(arr.length>=11)b.onG=!!at(arr,10);
}
function payload(){
  const s=mySide(),p={role,fmt:onlineFmt,nm:playerName,q:++seq,fx:fxLog},tn=performance.now();
  p.ts=Math.round(tn);
  if(is2v2()){
    if(role==='host'){
      const em={};
      for(const who of['r2','b1','b2'])if(lastRemTs[who]!=null)em[who]={et:lastRemTs[who],eh:Math.round(tn-lastRemRecv[who])};
      p.em=em;
      p.bs=B4.map(blobPack);
      p.bl={o:0,k:ballK,h:ball.h||0,x:r1(ball.x),y:r1(ball.y),vx:r1(ball.vx),vy:r1(ball.vy),hd:ball.held?1:0,r:r1(ball.rot),p:ball.power,tc0:touches[0],tc1:touches[1],lt:ball.lt,sc:(sideCool[0]>0?1:0)|(sideCool[1]>0?2:0)};
      p.g={fmt:'2v2',occ,nms:[playerName,occ[1]?peerNames.r2:'',occ[2]?peerNames.b1:'',occ[3]?peerNames.b2:''],st:state,sc:score,sv:server,ry:rally,m:[msg.w,msg.b,msg.t],rx:react.t>0?[react.id,react.w,react.t]:null,pu:pups.map(q=>[q.id,PUK.indexOf(q.k),r1(q.x),r1(q.y),q.a]),ef:eff};
    }else{
      if(lastRemTs.host!=null){p.et=lastRemTs.host;p.eh=Math.round(tn-lastRemRecv.host)}
      const mb=myBlob();if(mb)p.me=blobPack(mb);
      if(hitLast)p.ht=hitLast;
    }
    return p;
  }
  const other=role==='host'?'guest':'host';
  if(lastRemTs[other]!=null){p.et=lastRemTs[other];p.eh=Math.round(tn-lastRemRecv[other])}
  if(s>=0){
    p.me=blobPack(s?A:P);
    p.bl={o:ballOwner,k:ballK,h:ball.h||0,x:r1(ball.x),y:r1(ball.y),vx:r1(ball.vx),vy:r1(ball.vy),hd:ball.held?1:0,r:r1(ball.rot),p:ball.power,tc:touches[s],lt:ball.lt};
  }
  if(role==='host')p.g={fmt:'1v1',mid:matchId,st:state,sc:score,sv:server,ry:rally,m:[msg.w,msg.b,msg.t],rx:react.t>0?[react.id,react.w,react.t]:null,pu:pups.map(q=>[q.id,PUK.indexOf(q.k),r1(q.x),r1(q.y),q.a]),ef:eff};
  if(role==='guest'){p.pr=prLast;p.pk=pkLast}
  return p;
}
function sideMaxRtt(side){
  const slots=side?['b1','b2']:['r2'];
  let mx=0;
  for(const s of slots){
    const idx=SLOTS_2V2.indexOf(s);
    if(occ[idx]&&rttBy[s]>mx)mx=rttBy[s];
  }
  return mx||60;
}
function hostPacketLeadFrames(pTs,recvAt){
  const now=performance.now();
  if(hostClockOff!==null&&Number.isFinite(pTs)){
    return Math.max(0,Math.min(8,((now-hostClockOff)-pTs)/STEP));
  }
  const extra=recvAt?Math.min(3,Math.max(0,(now-recvAt)/STEP)):0;
  return Math.min(8,leadFramesFloat()+extra);
}
function onClientHit2v2(ht,who,recvAt){
  if(!Array.isArray(ht)||ht.length<9)return;
  const [hn,ry,bh,hidx,hx,hy,hvx,hvy,hpwr]=ht.map(num);
  if(!hn||hn===hostHitSeen[who])return;
  hostHitSeen[who]=hn;
  const idx=SLOTS_2V2.indexOf(who);
  if(idx<=0||hidx!==idx){netLogHitHost(false,'slot',who,0);return}
  if(state!=='play'||ry!==rally){netLogHitHost(false,'state',who,0);return}
  const side=idx<2?0:1;
  if(sideCool[side]>0){netLogHitHost(false,'cool',who,0);return}
  if(bh<(ball.h||0)){netLogHitHost(false,'stale',who,0);return}
  if((side===0?hx>NX+BR+45:hx<NX-BR-45)||hx<BR-10||hx>W-BR+10||hy>G-BR+15){netLogHitHost(false,'bounds',who,0);return}
  const hitDist=ball.held?0:Math.hypot(hx-ball.x,hy-ball.y);
  if(!ball.held&&hitDist>=340){netLogHitHost(false,'dist',who,hitDist);return}
  if(groundGrace>0)netLogGroundGrace('saved');
  netLogHitHost(true,null,who,hitDist);
  const pwr=Math.max(0,Math.min(2,hpwr|0));
  let vx=hvx,vy=hvy;
  const sp=Math.hypot(vx,vy),mx=MAXS[pwr]||MAXS[0];
  if(sp>mx&&sp>0){vx*=mx/sp;vy*=mx/sp}
  const b=newBall(Math.max(BR,Math.min(W-BR,hx)),Math.min(G-BR,hy),vx,vy,false,ball.rot);
  b.power=pwr;b.h=(ball.h||0)+1;b.lt=side;b.trail=ball.trail;
  const extra=recvAt?Math.min(2.5,Math.max(0,(performance.now()-recvAt)/STEP)):0;
  const ff=Math.min(6,leadFramesFloat(who)+extra);
  ball=ffBall(b,ff);
  groundGrace=0;groundPend=null;
  cool[idx]=12;sideCool[side]=5;
  B4[idx].sq=Math.max(B4[idx].sq,.5);if(pwr>0)B4[idx].pw=0;
  const fk=['hit','dash','fire'][pwr];
  playFx(fk,hx,hy);
  fxLog.push({i:++fxId,k:fk,x:r1(hx),y:r1(hy),by:who});if(fxLog.length>10)fxLog.shift();
  aiObserveHit(B4[idx],idx,pwr);
  touch(side);
  sendNow=true;
}
/* Ball aus einer Nachricht bauen und um die gemessene Laufzeit vorausrechnen (reine Flugbahn, ohne Punkte) */
function ballFrom(m){
  const b=newBall(num(m.x),num(m.y),num(m.vx),num(m.vy),!!m.hd,num(m.r));
  b.power=Math.max(0,Math.min(2,num(m.p)|0));b.h=num(m.h);b.lt=m.lt===0||m.lt===1?m.lt:-1;b.trail=ball.trail;return b;
}
function ffBall(b,frames){
  const keep=ball,st=state;ball=b;state='dead';
  let rem=frames;
  while(rem>0&&!ball.held){const h=Math.min(.5,rem);stepBall(h);ball.rot+=ball.vx*.025*h;rem-=h}
  const r=ball;ball=keep;state=st;return r;
}
function adopt(b,reason,posErr,velErr){
  const jumpPx=(!b.held&&!ball.held)?Math.hypot(ball.x+ballOff.x-b.x,ball.y+ballOff.y-b.y):0;
  netLogAdopt(reason,jumpPx,posErr||0,velErr||0);
  if(!b.held&&!ball.held){
    const dx=ball.x+ballOff.x-b.x,dy=ball.y+ballOff.y-b.y,d=Math.hypot(dx,dy);
    if(d<160){
      const k=d>70?70/d:1;
      ballOff.x=dx*k;ballOff.y=dy*k;
    }else ballOff.x=ballOff.y=0;
  }else ballOff.x=ballOff.y=0;
  ball=b;lastH=b.h;predLockUntil=0;
}
function onBall(m,from,recvAt,pTs){
  const k=num(m.k),o=is2v2()?0:(num(m.o)?1:0),me=mySide();
  const extra=recvAt?Math.min(3,Math.max(0,(performance.now()-recvAt)/STEP)):0;
  const ff=(from===0&&role!=='host')?hostPacketLeadFrames(pTs,recvAt):Math.min(8,leadFramesFloat()+extra);
  if(k>ballK){
    const b=ffBall(ballFrom(m),ff);ballK=k;ballOwner=o;adopt(b,'k',0,0);
    if(!is2v2()&&o===me){touches[me]=0;lastSide=-1;cool[me]=0}
    return;
  }
  /* Gleiche Ball-Hoheit: nur übernehmen, wenn der Besitzer den Ball getroffen hat oder die Flugbahn abweicht */
  if(k===ballK&&ballOwner===from&&(is2v2()?role!=='host':from!==me)){
    const b=ffBall(ballFrom(m),ff);
    if(b.h>lastH){adopt(b,'hit',0,0);return}
    if(is2v2()&&performance.now()<predLockUntil&&b.h<=predHitH)return;
    if(b.held!==ball.held){adopt(b,'held',0,0);return}
    const posErr=Math.hypot(ball.x-b.x,ball.y-b.y),velErr=Math.hypot(ball.vx-b.vx,ball.vy-b.vy);
    if(posErr>55||(velErr>4.5&&posErr>16)){adopt(b,posErr>55?'pos':'vel',posErr,velErr);return}
    if(posErr>6||velErr>.6){
      netLogSoftBlend(posErr);
      const kPos=posErr>22?.28:.15;
      ball.x+=(b.x-ball.x)*kPos;ball.y+=(b.y-ball.y)*kPos;
      ball.vx+=(b.vx-ball.vx)*.25;ball.vy+=(b.vy-ball.vy)*.25;
    }
    ball.power=b.power;ball.lt=b.lt;
  }
}
function applyGame(g){
  if(g.fmt==='1v1'||g.fmt==='2v2')syncFmt(g.fmt);
  if(Array.isArray(g.occ)&&g.occ.length===4){
    const next=g.occ.map(x=>x?1:0);
    if(next.some((v,i)=>v!==occ[i])){occ=next;netUI()}
  }
  if(Array.isArray(g.nms)&&g.nms.length===4){
    const keys4=['host','r2','b1','b2'];let nmChanged=false;
    for(let i=0;i<4;i++){
      const raw=occ[i]?String(g.nms[i]??''):'';
      if(raw!==lastRawNms[i]){
        lastRawNms[i]=raw;
        const v=occ[i]?sanitizeRemoteName(raw):'';
        if(peerNames[keys4[i]]!==v){peerNames[keys4[i]]=v;nmChanged=true}
      }else if(!occ[i]&&peerNames[keys4[i]]!==''){peerNames[keys4[i]]='';nmChanged=true}
    }
    if(nmChanged){names();renderSlots()}
  }
  const sc=[at(g.sc,0),at(g.sc,1)];
  if(sc[0]!==score[0]||sc[1]!==score[1]){const w=sc[0]>score[0]?0:sc[1]>score[1]?1:null;score=sc;hud(w);if(w!=null)sfx(660,.3,'triangle',.2)}
  server=num(g.sv)?1:0;
  msg.w=at(g.m,0)?1:0;msg.b=Array.isArray(g.m)?String(g.m[1]??'').slice(0,60):'';msg.t=at(g.m,2);
  const ry=num(g.ry);
  if(ry!==seenRally){
    seenRally=ry;rally=ry;lastH=-1;predHitH=-1;hitLast=null;
    clearReact();
    if(role!=='host'){
      if(is2v2()){resetBlobs4();touches=[0,0];lastSide=-1;cool=[0,0,0,0];sideCool=[0,0];dashReq[0]=0;predLockUntil=0}
      else if(role==='guest'){A=mk(625,1,2);touches=[0,0];lastSide=-1;cool=[0,0,0,0];dashReq[0]=0}
    }
  }
  const st=STATES.includes(g.st)?g.st:'wait';
  if(Array.isArray(g.rx)){
    const rid=num(g.rx[0]),rw=at(g.rx,1)?1:0,rt=Math.max(0,Math.min(REACT_DUR,at(g.rx,2)));
    if(rid!==seenReactId){
      seenReactId=rid;
      if(!(react.t>0&&react.ry===ry&&react.w===rw)){
        react.w=rw;react.max=REACT_DUR;react.t=rt;react.ry=ry;
      }
    }
  }else if(g.rx===null&&st!=='dead')clearReact();
  if(Array.isArray(g.pu)){
    if(g.pu.length===0&&pups.length===0){
      if(puGone.size)puGone.clear();
    }else{
      const old=new Map(pups.map(q=>[q.id,q]));
      pups=g.pu.filter(Array.isArray).slice(0,4).map(a=>{const id=at(a,0),k=PUK[at(a,1)]||'turbo',o=old.get(id),q=o||{id,k,x:0,y:0,a:0};q.k=k;q.x=at(a,2);q.y=at(a,3);if(Math.abs(q.a-at(a,4))>6)q.a=at(a,4);return q});
      for(const id of puGone)if(!pups.some(q=>q.id===id))puGone.delete(id);
    }
  }
  if(Array.isArray(g.ef)){
    for(let s=0;s<2;s++){
      const src=g.ef[s];
      for(let i=0;i<4;i++)eff[s][i]=Math.max(0,Math.min(600,at(src,i)));
    }
  }
  if(typeof g.mid==='string')matchId=g.mid.slice(0,64);
  if(st!==state){
    const prevSt=state;
    state=st;
    guestOverlay();
    if(st==='play'&&(prevSt==='wait'||prevSt==='over'))netLogStart();
    if(st==='over'){
      netLogFinish('over',true);
      if(!is2v2()&&typeof onOnline1v1MatchOver==='function'){
        onOnline1v1MatchOver(score[0]>score[1]?0:1,score[0],score[1],matchId);
      }
    }
  }
}
function onRemote(p,who,recvAt){
  const tn=recvAt||performance.now();
  const extra=recvAt?Math.min(3,Math.max(0,(performance.now()-recvAt)/STEP)):0;
  if(who==='host'&&p.em&&typeof p.em==='object'&&p.em[role]){
    const e=p.em[role];
    if(Number.isFinite(e.et)&&Number.isFinite(e.eh)&&e.et<=tn){const r=tn-e.et-e.eh;netLogRtt('host',r);rttEst=rttSample(rttEst,r)}
  }else if(Number.isFinite(p.et)&&Number.isFinite(p.eh)&&p.et<=tn){
    const r=tn-p.et-p.eh;
    netLogRtt(who,r);
    if(is2v2()&&role==='host')rttBy[who]=rttSample(rttBy[who],r);
    else rttEst=rttSample(rttEst,r);
  }
  if(who==='host'&&role!=='host'&&rttEst>0&&Number.isFinite(p.ts)){
    const sampleOff=(tn-p.ts)-rttEst/2;
    if(hostClockOff===null||Math.abs(sampleOff-hostClockOff)>400){if(hostClockOff!==null)netLogClockReset(sampleOff-hostClockOff);hostClockOff=sampleOff}
    else hostClockOff=hostClockOff*.96+sampleOff*.04;
  }
  if(Number.isFinite(p.ts)){lastRemTs[who]=p.ts;lastRemRecv[who]=tn}
  if(typeof p.nm==='string'){
    const nm=sanitizeRemoteName(p.nm);
    if(peerNames[who]!==nm){
      peerNames[who]=nm;names();renderSlots();
      if(role==='host'&&is2v2())sendNow=true;
    }
  }
  if(is2v2()){
    if(who==='host'&&role!=='host'){
      if(p.g&&typeof p.g==='object')applyGame(p.g);
      if(Array.isArray(p.bs)&&p.bs.length===4){
        const mi=myBlobIdx(),hostLead=Math.min(2,hostPacketLeadFrames(p.ts,recvAt));
        for(let i=0;i<4;i++){
          if(i===mi)continue;
          const bf=(i===0||!occ[i])?hostLead:0;
          applyRemoteBlob(B4[i],tgt4[i],p.bs[i],bf);
        }
      }
      if(p.bl&&typeof p.bl==='object'){
        onBall(p.bl,0,recvAt,p.ts);
        touches[0]=Math.max(0,Math.min(CFG.rules.maxTouches+1,num(p.bl.tc0)));
        touches[1]=Math.max(0,Math.min(CFG.rules.maxTouches+1,num(p.bl.tc1)));
        const sc=num(p.bl.sc)|0;
        if((sc&1)&&sideCool[0]<=0)sideCool[0]=5;
        if((sc&2)&&sideCool[1]<=0)sideCool[1]=5;
      }
    }else if(who!=='host'&&role==='host'){
      if(Array.isArray(p.ht))onClientHit2v2(p.ht,who,recvAt);
      const idx=SLOTS_2V2.indexOf(who);
      if(idx>0&&Array.isArray(p.me)){
        const bf=Math.min(2,leadFramesFloat(who));
        applyRemoteBlob(B4[idx],tgt4[idx],p.me,bf);
      }
    }
  }else{
    const from=who==='host'?0:1,b=from?A:P,g=from?tgt.A:tgt.P;
    if(who==='host'&&role!=='host'&&p.g&&typeof p.g==='object')applyGame(p.g);
    if(Array.isArray(p.me))applyRemoteBlob(b,g,p.me,Math.min(5,blobLeadFrames()+extra));
    if(p.bl&&typeof p.bl==='object'){onBall(p.bl,from,recvAt,p.ts);if(from!==mySide())touches[from]=Math.max(0,Math.min(4,num(p.bl.tc)))}
    if(who==='guest'&&role==='host'&&Array.isArray(p.pr)){
      const n=num(p.pr[0]);
      if(n!==hostPrSeen){hostPrSeen=n;if(state==='play'&&num(p.pr[3])===rally&&num(p.pr[1])===0)point(0,String(p.pr[2]??'').slice(0,60),p.pr.length>=5?!!p.pr[4]:true)}
    }
    if(who==='guest'&&role==='host'&&Array.isArray(p.pk)){
      const n=num(p.pk[0]);
      if(n!==hostPkSeen){hostPkSeen=n;const s=num(p.pk[2]);if(s===0||s===1)applyPU(num(p.pk[1]),s)}
    }
  }
  if(Array.isArray(p.fx)){
    const ev=p.fx.filter(e=>e&&typeof e==='object'),top=ev.length?num(ev[ev.length-1].i):0;
    if(lastFxBy[who]===undefined||top<lastFxBy[who])lastFxBy[who]=top;
    else for(const e of ev){
      const i=num(e.i);
      if(i>lastFxBy[who]){
        lastFxBy[who]=i;
        if(FXK.includes(e.k)){
          const ex=num(e.x),ey=num(e.y);
          if(!(e.by&&e.by===role))playFx(e.k,ex,ey);
          if(is2v2()&&role==='host'&&who!=='host'){
            fxLog.push({i:++fxId,k:e.k,x:r1(ex),y:r1(ey),by:who});
            if(fxLog.length>10)fxLog.shift();
          }
        }
      }
    }
  }
}
function netTick(ts){
  if(!room||!role)return;
  const all=room.peers();
  const o=all.filter(p=>!p.sameTab&&p.presence&&typeof p.presence==='object');
  if(role==='host'){
    const me=all.find(p=>p.sameTab),rival=o.find(p=>p.presence.role==='host');
    if(rival&&me&&rival.peer<me.peer){decideRole();return}
    if(is2v2()){
      const nextOcc=[1,0,0,0];
      for(let i=1;i<4;i++)nextOcc[i]=o.some(p=>p.presence.role===SLOTS_2V2[i])?1:0;
      let dropped=false,joined=false;
      for(let i=1;i<4;i++){
        if(occ[i]&&!nextOcc[i]){dropped=true;const s=SLOTS_2V2[i];delete lastQ[s];delete lastFxBy[s];delete rttBy[s];delete hostHitSeen[s];peerNames[s]=''}
        if(!occ[i]&&nextOcc[i])joined=true;
      }
      if(dropped||joined){
        occ=nextOcc;
        const has=!!(occ[1]||occ[2]||occ[3]);
        guestSeen=has;onPlayers2v2(has,dropped,joined);netUI();
      }
    }else{
      const has=o.some(p=>p.presence.role==='guest');
      if(has!==guestSeen){guestSeen=has;onGuest(has);netUI()}
    }
  }else{
    if(room.fmt&&room.fmt!==onlineFmt){
      syncFmt(room.fmt);resetNet();P=mk(175,0,0);A=mk(625,1,2);resetBlobs4();
      state='wait';guestOverlay();netUI();
    }
    const has=o.some(p=>p.presence.role==='host');
    if(has!==hostSeen){
      hostSeen=has;
      if(!has){lastQ.host=undefined;lastFxBy.host=undefined;reported=-1;peerNames.host=''}
      guestOverlay();netUI();
    }
    if(VALID_SLOTS.has(room.slot)&&room.slot!==role){
      role=room.slot;resetNet();P=mk(175,0,0);A=mk(625,1,2);resetBlobs4();
      room.presence({role,fmt:onlineFmt,nm:playerName,q:++seq,me:null,bl:null,g:null,pr:null,fx:[]},true).catch(()=>{});
      guestOverlay();netUI();
    }
  }
  const list=is2v2()?(role==='host'?['r2','b1','b2']:['host']):['host','guest'];
  for(const who of list){
    if(who===role)continue;
    const p=o.find(x=>x.presence.role===who);
    if(p){
      if(is2v2()&&role==='host'&&Array.isArray(p.hit))onClientHit2v2(p.hit,who,p.hitRecvAt);
      const pq=num(p.presence.q);
      if(lastQ[who]===undefined||pq>lastQ[who]||lastQ[who]-pq>100){
        lastQ[who]=pq;onRemote(p.presence,who,p.recvAt);
      }
    }
  }
  if(is2v2()){
    let curPing=0;
    if(role==='host'){
      const rtts=['r2','b1','b2'].filter(s=>occ[SLOTS_2V2.indexOf(s)]&&rttBy[s]>0).map(s=>rttBy[s]);
      if(rtts.length)curPing=Math.round(rtts.reduce((a,b)=>a+b,0)/rtts.length);
    }else if(role!=='watch'&&rttEst>0)curPing=Math.round(rttEst);
    if(curPing>0&&ts-lastPingUiAt>=1000&&(lastPingUi<0||Math.abs(curPing-lastPingUi)>=5)){
      lastPingUi=curPing;lastPingUiAt=ts;netUI();
    }
  }
  if(role!=='watch'&&(sendNow||ts-lastSend>=25)){const urgent=sendNow;sendNow=false;lastSend=ts;room.presence(payload(),urgent).catch(()=>{})}
}
function onPlayers2v2(has,dropped,joined){
  if(state==='wait'){hostOverlay();return}
  if(!has){
    if(state==='play'||state==='dead'){prev=state;state='paused';waitBack=true;showOv('Alle Mitspieler weg','Das Spiel wartet, bis wieder jemand beitritt.',null)}
    else if(state==='paused'&&waitBack)showOv('Alle Mitspieler weg','Das Spiel wartet, bis wieder jemand beitritt.',null);
    return;
  }
  if(dropped&&(state==='play'||state==='dead')){
    prev=state;state='paused';waitBack=true;
    showOv('Mitspieler weg',`Stand ${score[0]} : ${score[1]}. Du kannst mit KI auf dem freien Platz weiterspielen.`,'Mit KI weiter',resume);
  }else if(waitBack&&joined){
    showOv('Mitspieler ist zurück',`Stand ${score[0]} : ${score[1]}.`,'Weiter',resume);
  }
}
function onGuest(has){
  if(has){
    if(state==='wait')hostOverlay();
    else if(waitBack)showOv('Blau ist zurück',`Stand ${score[0]} : ${score[1]}.`,'Weiter',resume);
  }else{
    lastQ.guest=undefined;lastFxBy.guest=undefined;peerNames.guest='';names();
    if(state==='play'||state==='dead'){prev=state;state='paused';waitBack=true;showOv('Blau ist weg','Das Spiel wartet, bis Blau die Seite wieder offen hat.',null)}
    else if(state==='wait')hostOverlay();
    else if(state==='paused'&&waitBack)showOv('Blau ist weg','Das Spiel wartet, bis Blau die Seite wieder offen hat.',null);
  }
}
/* Gegner-Klecks: letzte gemeldete Position mit Geschwindigkeit fortschreiben, weich nachziehen */
function remoteBlobStep(b,g){
  g.age=(g.age||0)+1;
  if(g.age>3)g.vx*=.8;
  g.x+=g.vx;g.vy=Math.min(g.vy+CFG.player.gravity,20);g.y+=g.vy;
  if(g.y>=G-R){g.y=G-R;g.vy=0}
  const lo=b.side?NX+NW+R:R,hi=b.side?W-R:NX-NW-R;g.x=Math.max(lo,Math.min(hi,g.x));
  if(Math.hypot(g.x-b.x,g.y-b.y)>140){b.x=g.x;b.y=g.y}else{b.x+=(g.x-b.x)*.4;b.y+=(g.y-b.y)*.4}
  b.onG=b.y>=G-R-.5&&g.y>=G-R-1.5;
}
function onlineStep(){
  t++;
  const live=state==='play'||state==='dead';
  if(is2v2()){
    const mi=myBlobIdx();
    if(mi>=0){
      const me=B4[mi];
      if(live){if(dashReq[0]){startDash(me,dashReq[0]);dashReq[0]=0}const i=input('all');moveBlob(me,i.l,i.r,i.j)}
      else dashReq[0]=0;
    }
    for(let i=0;i<4;i++){
      if(i===mi)continue;
      if(role==='host'&&!occ[i]){if(live)aiUpdate2v2(i)}
      else remoteBlobStep(B4[i],tgt4[i]);
    }
    if(live){
      if(role==='host'){
        if(state==='play'&&!ball.held)aiObservePos();
        for(let i=0;i<4;i++)if(cool[i]>0)cool[i]--;
        if(sideCool[0]>0)sideCool[0]--;
        if(sideCool[1]>0)sideCool[1]--;
        for(let s=0;s<2;s++){
          stepBall(.5);
          for(let i=0;i<4;i++)if(i===0||!occ[i])hitBlob(B4[i],i,false);
        }
        if(groundGrace>0&&state==='play'&&--groundGrace<=0&&groundPend){
          const gp=groundPend;groundPend=null;
          netLogGroundGrace('scored');
          fx(gp.fire?'boom':'thud',gp.x,G);
          scoreTo(gp.w,gp.fire?'Feuerball eingeschlagen!':(isChristmas()?'Der Ball liegt im Schnee':'Der Ball liegt im Sand'),true);
        }
        puCheck();
        const side=ball.x<NX?0:1;
        if(side!==ballSide){aiObserveCross(ballSide);ballSide=side;touches=[0,0];lastSide=-1;aiReroll4()}
      }else{
        if(mi>=0&&cool[mi]>0)cool[mi]--;
        if(sideCool[0]>0)sideCool[0]--;
        if(sideCool[1]>0)sideCool[1]--;
        for(let s=0;s<2;s++){
          stepBall(.5);
          if(mi>=0&&hitBlob(B4[mi],mi,true)){
            netLogHitClient();
            predLockUntil=performance.now()+Math.max(120,Math.min(300,Math.round(rttEst+85)));
            predHitH=ball.h||0;
            hitLast=[++hitN,rally,predHitH,mi,r1(ball.x),r1(ball.y),r1(ball.vx),r1(ball.vy),ball.power];
            if(room&&typeof room.sendHit==='function')room.sendHit(hitLast);
            sendNow=true;
          }
        }
      }
      ball.rot+=ball.vx*.025;
    }
    if(role==='host')puMaster();
    else if(live){for(const q of pups)q.a++;for(const e of eff)for(let i=0;i<4;i++)if(e[i]>0)e[i]--}
    ballOff.x*=.72;ballOff.y*=.72;if(Math.abs(ballOff.x)<.3)ballOff.x=0;if(Math.abs(ballOff.y)<.3)ballOff.y=0;
    if(msg.t>0)msg.t--;
    if(live&&react.t>0)react.t--;
    fxStep();
    if(role==='host'&&state==='dead'&&--pauseT<=0)afterPoint();
    return;
  }
  const ms=mySide();
  if(ms>=0){
    const me=ms?A:P;
    if(live){if(dashReq[0]){startDash(me,dashReq[0]);dashReq[0]=0}const i=input('all');moveBlob(me,i.l,i.r,i.j)}
    else dashReq[0]=0;
  }
  if(ms!==0)remoteBlobStep(P,tgt.P);
  if(ms!==1)remoteBlobStep(A,tgt.A);
  if(live){
    if(ms>=0&&ballOwner===ms){
      cool[ms]--;
      for(let s=0;s<2;s++){stepBall(.5);hitBlob(ms?A:P)}
      puCheck();
      const side=ball.x<NX?0:1;
      if(side!==ms&&!ball.held){ballOwner=side;ballK++;touches[ms]=0;lastSide=-1;sendNow=true}
    }else{stepBall(.5);stepBall(.5)}
    ball.rot+=ball.vx*.025;
  }
  if(role==='host')puMaster();
  else if(live){for(const q of pups)q.a++;for(const e of eff)for(let i=0;i<4;i++)if(e[i]>0)e[i]--}
  ballOff.x*=.72;ballOff.y*=.72;if(Math.abs(ballOff.x)<.3)ballOff.x=0;if(Math.abs(ballOff.y)<.3)ballOff.y=0;
  if(msg.t>0)msg.t--;
  if(live&&react.t>0)react.t--;
  fxStep();
  if(role==='host'&&state==='dead'&&--pauseT<=0)afterPoint();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='online'&&room&&role==='host')room.presence(payload()).catch(()=>{})});
addEventListener('pagehide',()=>{if(typeof netLogFinish==='function')netLogFinish('leave',false);if(room)room.leave().catch(()=>{})});
