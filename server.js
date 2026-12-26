/* Front Froid — serveur de jeu
   1) sert la page du jeu (index.html, compressée) et les fichiers du dossier jeu/ (3D, textures, sons)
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
function loadPage(){const raw=fs.readFileSync(PAGE);page={raw,gz:zlib.gzipSync(raw,{level:9}),br:null,etag:'"'+require('crypto').createHash('sha1').update(raw).digest('hex').slice(0,16)+'"'}}
loadPage();
/* Brotli en arrière-plan (qualité 11 = 20 s+ sur un petit CPU) : le port s'ouvre tout de suite, gzip en attendant */
{const cur=page;zlib.brotliCompress(cur.raw,(e,br)=>{if(!e&&page===cur)cur.br=br})}
/* ---------- fichiers du jeu (dossier jeu/, liste fermée au démarrage) : compressés une fois, gardés par le navigateur tant qu'ils ne changent pas ---------- */
const TYPES={'.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.mp3':'audio/mpeg','.wav':'audio/wav'};
const DIR=path.join(__dirname,'jeu'),files=new Map();
for(const f of fs.existsSync(DIR)?fs.readdirSync(DIR):[]){const type=TYPES[path.extname(f)];if(!type)continue;
  const raw=fs.readFileSync(path.join(DIR,f));files.set('/'+f,{raw,gz:null,type,etag:'"'+require('crypto').createHash('sha1').update(raw).digest('hex').slice(0,16)+'"'})}
/* compression l'une après l'autre, en arrière-plan */
(async()=>{for(const o of files.values())if(!o.type.startsWith('audio'))o.gz=await new Promise(ok=>zlib.gzip(o.raw,{level:6},(e,z)=>ok(e?null:z)))})();
function sendFile(req,res,o){
  const h={'content-type':o.type,'cache-control':'no-cache','etag':o.etag,'vary':'accept-encoding','accept-ranges':'bytes'};
  if(req.headers['if-none-match']===o.etag){res.writeHead(304,h);return res.end()}
  const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range||''),n=o.raw.length;
  if(m&&(m[1]||m[2])){                              // Safari lit les sons par morceaux
    const a=m[1]?+m[1]:Math.max(0,n-+m[2]),b=m[1]&&m[2]?Math.min(+m[2],n-1):n-1;
    if(a>b||a>=n){res.writeHead(416,{'content-range':'bytes */'+n});return res.end()}
    h['content-range']='bytes '+a+'-'+b+'/'+n;h['content-length']=b-a+1;res.writeHead(206,h);return res.end(req.method==='HEAD'?undefined:o.raw.subarray(a,b+1));
  }
  const z=o.gz&&/\bgzip\b/.test(req.headers['accept-encoding']||'');if(z)h['content-encoding']='gzip';
  const body=z?o.gz:o.raw;h['content-length']=body.length;res.writeHead(200,h);res.end(req.method==='HEAD'?undefined:body);
}
const server=http.createServer((req,res)=>{
  const url=(req.url||'/').split('?')[0];
  if(url==='/healthz'){res.writeHead(200,{'content-type':'text/plain'});return res.end('ok')}
  if(url==='/log'&&req.method==='POST')return gameLog(req,res);
  const fic=files.get(url);if(fic)return sendFile(req,res,fic);
  if(url!=='/'&&url!=='/index.html'){res.writeHead(404,{'content-type':'text/plain'});return res.end('introuvable')}
  const h={'content-type':'text/html; charset=utf-8','cache-control':'no-cache','etag':page.etag,'vary':'accept-encoding'};
  if(req.headers['if-none-match']===page.etag){res.writeHead(304,h);return res.end()}
  const ae=req.headers['accept-encoding']||'';
  if(page.br&&/\bbr\b/.test(ae)){h['content-encoding']='br';res.writeHead(200,h);return res.end(page.br)}
  if(/\bgzip\b/.test(ae)){h['content-encoding']='gzip';res.writeHead(200,h);return res.end(page.gz)}
  res.writeHead(200,h);res.end(page.raw);
});

/* ---------- journal du jeu : les navigateurs envoient leurs erreurs et résumés (POST /log) → logs Render ---------- */
const logRate=new Map();   // ip → [début de la minute, nombre]
function gameLog(req,res){
  const ip=String(req.headers['x-forwarded-for']||req.socket.remoteAddress||'').split(',')[0].trim();
  const now=Date.now();let r=logRate.get(ip);if(!r||now-r[0]>60000){r=[now,0];logRate.set(ip,r)}
  let body='',big=false;
  req.on('data',c=>{body+=c;if(body.length>20000){big=true;req.destroy()}});
  req.on('end',()=>{
    res.writeHead(204);res.end();
    if(big||++r[1]>40)return;
    let m;try{m=JSON.parse(body)}catch(e){return}
    if(!m||typeof m!=='object'||typeof m.col!=='string'||!m.doc||typeof m.doc!=='object')return;
    const d=m.doc,tag=m.col==='sessions'?'SESSION':String(d.kind||'log').toUpperCase();
    console.log('[JEU '+tag+'] '+JSON.stringify({id:String(m.id||'').slice(0,40),...d}).slice(0,6000));
  });
  req.on('error',()=>{});
}
setInterval(()=>{const t=Date.now();for(const [k,v] of logRate)if(t-v[0]>120000)logRate.delete(k)},60000);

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
      console.log('[SALON] '+m.j+' + '+m.p+' ('+r.size+' connecté'+(r.size>1?'s':'')+')');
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
  ws.on('close',(code)=>{if(ws.room)console.log('[SALON] '+ws.room+' - '+ws.peer+' (fermeture '+code+(ws.dead?', ne répondait plus':'')+')');leave(ws)});
  ws.on('error',()=>{});
});
/* connexions mortes (téléphone en veille, réseau perdu) */
setInterval(()=>{for(const ws of wss.clients){if(!ws.alive){ws.dead=1;ws.terminate();continue}ws.alive=false;try{ws.ping()}catch(e){}}},20000);

server.listen(PORT,()=>console.log('Front Froid prêt sur le port '+PORT));
