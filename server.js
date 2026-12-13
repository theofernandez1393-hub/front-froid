/* Front Froid — serveur de jeu
   1) sert la page du jeu (index.html, compressée)
   2) relaie les messages du duel entre les joueurs d'un même salon (WebSocket /ws)
   Aucune partie n'est calculée ici : l'hôte (un des deux joueurs) fait tourner la simulation. */
const http=require('http'),fs=require('fs'),path=require('path'),zlib=require('zlib');
const {WebSocketServer}=require('ws');
const PORT=process.env.PORT||3000;
const LAG=+process.env.FF_LAG||0;   /* tests seulement : retard artificiel en ms */
const MAX_MSG=512*1024,MAX_PEERS=8;
const TOPIC=/^ff\.[a-z]{1,6}$/,ROOM=/^[a-z0-9-]{1,40}$/,PEER=/^[a-z0-9]{4,16}$/;

/* ---------- page du jeu ---------- */
const PAGE=process.env.FF_PAGE||path.join(__dirname,'index.html');
let page=null;
function loadPage(){const raw=fs.readFileSync(PAGE);page={raw,gz:zlib.gzipSync(raw,{level:9}),br:zlib.brotliCompressSync(raw),etag:'"'+require('crypto').createHash('sha1').update(raw).digest('hex').slice(0,16)+'"'}}
loadPage();
const server=http.createServer((req,res)=>{
  const url=(req.url||'/').split('?')[0];
  if(url==='/healthz'){res.writeHead(200,{'content-type':'text/plain'});return res.end('ok')}
  if(url!=='/'&&url!=='/index.html'){res.writeHead(404,{'content-type':'text/plain'});return res.end('introuvable')}
  const h={'content-type':'text/html; charset=utf-8','cache-control':'no-cache','etag':page.etag,'vary':'accept-encoding'};
  if(req.headers['if-none-match']===page.etag){res.writeHead(304,h);return res.end()}
  const ae=req.headers['accept-encoding']||'';
  if(/\bbr\b/.test(ae)){h['content-encoding']='br';res.writeHead(200,h);return res.end(page.br)}
  if(/\bgzip\b/.test(ae)){h['content-encoding']='gzip';res.writeHead(200,h);return res.end(page.gz)}
  res.writeHead(200,h);res.end(page.raw);
});

/* ---------- relais des salons ---------- */
const rooms=new Map();   // nom → Set de sockets
const wss=new WebSocketServer({server,path:'/ws',maxPayload:MAX_MSG,
  perMessageDeflate:{threshold:512,zlibDeflateOptions:{level:3},serverNoContextTakeover:false,clientNoContextTakeover:false}});
function leave(ws){
  if(!ws.room)return;
  const r=rooms.get(ws.room);
  if(r){r.delete(ws);if(!r.size)rooms.delete(ws.room)}
  ws.room=null;
}
wss.on('connection',ws=>{
  ws.alive=true;ws.room=null;ws.peer=null;
  ws.on('pong',()=>{ws.alive=true});
  ws.on('message',(buf,isBin)=>{
    ws.alive=true;
    if(isBin)return;
    let m;try{m=JSON.parse(buf.toString())}catch(e){return}
    if(!m||typeof m!=='object')return;
    if(m.ping){ws.send('{"pong":'+(+m.ping||0)+'}');return}
    if(typeof m.j==='string'){                      // rejoindre un salon
      if(!ROOM.test(m.j)||typeof m.p!=='string'||!PEER.test(m.p))return;
      leave(ws);
      let r=rooms.get(m.j);if(!r){r=new Set();rooms.set(m.j,r)}
      /* une reconnexion du même joueur remplace son ancienne connexion */
      for(const o of r)if(o.peer===m.p&&o!==ws){r.delete(o);o.room=null;try{o.close(4000,'remplacé')}catch(e){}}
      if(r.size>=MAX_PEERS){ws.send('{"err":"plein"}');return}
      ws.room=m.j;ws.peer=m.p;r.add(ws);
      ws.send(JSON.stringify({ok:m.j,n:r.size}));
      return;
    }
    if(m.l){leave(ws);return}
    if(typeof m.e==='string'){                      // message pour les autres joueurs du salon
      if(!ws.room||!TOPIC.test(m.e))return;
      const r=rooms.get(ws.room);if(!r)return;
      const out=JSON.stringify({t:m.e,p:ws.peer,d:m.d===undefined?null:m.d});
      if(LAG)setTimeout(()=>{for(const o of r)if(o!==ws&&o.readyState===1)o.send(out)},LAG);else for(const o of r)if(o!==ws&&o.readyState===1)o.send(out);
    }
  });
  ws.on('close',()=>leave(ws));
  ws.on('error',()=>{});
});
/* connexions mortes (téléphone en veille, réseau perdu) */
setInterval(()=>{for(const ws of wss.clients){if(!ws.alive){ws.terminate();continue}ws.alive=false;try{ws.ping()}catch(e){}}},20000);

server.listen(PORT,()=>console.log('Front Froid prêt sur le port '+PORT));
