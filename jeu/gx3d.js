/* v302 : affichage 3D du jeu complet. Évalué dans la portée du jeu (comme gx301.js). Ne touche ni aux règles, ni aux positions, ni au réseau.
   Le canevas 2D reste au-dessus (transparent) pour l'interface, les jauges, le brouillard, et tout ce qui n'a pas encore son modèle 3D. */
if(window.__D3){
const MPP=10/TS,T3={api:null,G:null,mapG:null,busy:0,season:null,err:null,cv:null,fr:0,last:0,q:null,dpr:1,st:{},ev:[],apres:0,jeton:null,/* pertes de la carte graphique */perdu:0,nbP:0,nbF:0,recul:0,stop:0,vu:0};window.__t3=window.T3=T3;
const SAIS={summer:'ete',winter:'neige',desert:'desert'};
const withCtx=(g,fn)=>{const o=ctx,l=NOLOD;try{ctx=g;NOLOD=true;fn()}finally{ctx=o;NOLOD=l}};
const GF=window.__GF||{tel:0,qualite:()=>matchMedia('(pointer:coarse)').matches?'mid':'high',choix:()=>'auto',regle(){},plafonne(){},plafond:()=>null,note(){},journal:()=>[],etape(){},fin(){},temoin:()=>null};
/* un seul canevas 3D, donc un seul contexte WebGL, pour toute la vie de la page ; remplacé seulement si la carte graphique ne le rend jamais */
const mkCv=()=>{if(T3.cv)return T3.cv;const c=document.createElement('canvas');c.id='c3';c.width=c.height=1;c.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%;display:none;pointer-events:none';cv.parentNode.insertBefore(c,cv);T3.cv=c;
  c.addEventListener('webglcontextlost',e=>{if(T3.cv!==c)return;e.preventDefault();perte()});
  c.addEventListener('webglcontextrestored',()=>{if(T3.cv===c)retour()});return c};
/* ---- la carte graphique a lâché : tout libérer, laisser respirer, reconstruire UNE fois un cran plus bas ; si cela recommence, finir la partie en 2D ---- */
function perte(){if(T3.perdu)return;const now=performance.now(),cache=document.hidden||now-T3.vu<4000,avait=!!T3.api||T3.busy;T3.perdu=now;T3.jeton=null;T3.libere();T3.mapG=G;
  if(!avait)return;const etp=T3.et||'';if(!T3.busy)etape('en jeu 2D',{d3:0,jeu:1});GF.note({k:'perte',et:etp,s:Math.round(G&&G.t||0),q:T3.qe||'',u:G?G.units.length:0,mo:T3.mo||0,f:cache?1:0});console.warn('3D : carte graphique perdue',cache?'(arrière-plan)':'');
  if(cache)T3.nbF++;else{T3.nbP++;T3.recul++}
  if(T3.nbP>=2||T3.nbF>=4)abandon();else{/* la page de chargement couvre la reprise ; pas en ligne, où la partie continue */if(!(DG.on&&DG.st==='run'))ATT.fini=null;if(!cache)avis(T('La 3D a été interrompue : elle revient dans un instant, en plus léger.'),null,null,6000)}}
function abandon(){T3.stop=1;T3.mapG=G;if(GF.plafond()!=='low')GF.plafonne('low');avis(T("La 3D s'est arrêtée. La partie continue en 2D."),T('Réessayer la 3D'),()=>{T3.stop=0;T3.nbP=1;T3.nbF=0;T3.rallume()},0)}
function retour(){if(!T3.perdu)return;T3.perdu=0;T3.apres=performance.now()+2500;if(!T3.stop)T3.mapG=null}
/* rend toute la mémoire 3D ; le jeu se dessine en 2D dès l'image suivante */
T3.libere=()=>{const a=T3.api;T3.api=null;T3.sz='';if(T3.cv)T3.cv.style.display='none';if(!a)return;try{a.dispose()}catch(e){console.warn('3D : libération',e)}
  CARD.clear();T3.ev.length=0;T3.st={};T3.apres=Math.max(T3.apres,performance.now()+500);T3.pal=0;T3.essai=null;T3.net=0;T3.dpr=1;if(T3.cal){T3.cal=0;resize()}try{window.__ff2dRetour&&window.__ff2dRetour()}catch(e){}};
T3.rallume=()=>{ATT.fini=null;T3.err=null;T3.mapG=null;T3.stop=0;cacheAvis()};
/* ---- message court avec un bouton, en haut de l'écran ---- */
/* textes de la 3D : leur propre lexique anglais (celui du jeu n'accepte plus de mots après son démarrage) */const EN3={},T=x=>window.__L&&window.__L.lang==='en'?EN3[x]||window.__L.tr(x):x;let AV=null,avT=0;const cacheAvis=()=>{if(AV)AV.style.display='none'};
function avis(t,b,f,ms){if(!AV){AV=document.createElement('div');AV.id='avis3';AV.setAttribute('role','status');AV.style.cssText='position:absolute;left:50%;top:54px;transform:translateX(-50%);z-index:8;max-width:min(460px,86vw);display:flex;align-items:center;gap:10px;padding:8px 10px 8px 14px;border-radius:8px;border:1px solid #2b372e;background:rgba(17,23,19,.95);color:#e8ece6;font:500 13px/1.3 var(--body,sans-serif);box-shadow:0 6px 20px rgba(0,0,0,.45)';AV.innerHTML='<span></span><button type="button"></button><button type="button" aria-label="Fermer">×</button>';
    for(const x of AV.children)if(x.tagName==='BUTTON')x.style.cssText='flex:0 0 auto;height:34px;padding:0 12px;border:0;border-radius:6px;background:#e6b53c;color:#1a1405;font:700 13px var(--body,sans-serif);cursor:pointer';AV.children[2].style.background='transparent';AV.children[2].style.color='#9aa89a';AV.children[2].onclick=cacheAvis;AV.addEventListener('pointerdown',e=>e.stopPropagation());cv.parentNode.appendChild(AV)}
  AV.children[0].textContent=t;AV.children[1].textContent=b||'';AV.children[1].style.display=b?'':'none';AV.children[1].onclick=()=>{cacheAvis();if(f)f()};AV.style.display='flex';clearTimeout(avT);if(ms)avT=setTimeout(cacheAvis,ms)}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)T3.vu=performance.now()});
/* front3d.js (3,7 Mo) n'est chargé qu'à la première partie en 3D */
let moteur=null;const charge=()=>window.FF3D?Promise.resolve():moteur||(moteur=new Promise((ok,ko)=>{const s=document.createElement('script');s.src='front3d.js';s.onload=()=>window.FF3D?ok():ko(new Error('front3d.js incomplet'));s.onerror=()=>ko(new Error('front3d.js introuvable'));document.head.appendChild(s)}).catch(e=>{moteur=null;throw e}));
/* étape pour le témoin de plantage */
const etape=(e,o)=>{T3.et=e;GF.etape(e,Object.assign({d3:1,q:T3.qe||'',jeu:0},o))};
let tMo=0;GF.info=()=>{const n=performance.now();if(T3.api&&n-tMo>20000){tMo=n;try{T3.mo=T3.api.E.memoire()}catch(e){}}return {u:G?G.units.length:0,b:G?G.blds.length:0,z:G?Math.round(G.cam.z*100)/100:0,pv:window.__PV3||0,v:GAME_VER,mo:T3.mo||0,ips:Math.round(T3.ips||0)}};
const ruOf=t=>typeof ffRuFac==='function'&&ffRuFac(t)==='ru';
/* description de la carte : les tableaux sont ceux du jeu, en direct */
const mkJ=()=>({season:SAIS[G.season]||'ete',/* cartes importées : feuillage et mer d'une carte du même genre, hauteur des falaises, routes goudronnées */map:impOn()&&impC().alias||G.mapt||'std',kh:impOn()?impC().kh:0,roche:impOn()?impC().roche:0,mont:impOn()&&impC().mont||0,mer:impOn()&&impC().mer||0,auto:impOn()&&DHWY.length>0,/* v362, Lac de Côme : lac, route de corniche, villages et modèles propres à la carte */lac:impOn()&&impC().lac||0,carte:G.mapt,/* v364 : lumière et montagnes propres à la carte */amb:impOn()&&impC().amb||'',relief:impOn()&&impC().relief||null,vari:typeof coFiches==='function'&&coOn()?coFiches().o:null,varo:typeof coFiches==='function'&&coOn()?coFiches().v:null,pave:typeof coPave==='function'&&coOn()?coPave():null,platanes:typeof coT==='function'&&coOn()?new Set(coT().a.map(p=>p[1]*MW+p[0])):null,quais:typeof coFiches==='function'&&coOn()?CO_D.vil.map(v=>[v[3]*MW/250,v[4]*MW/250,v[2],v[0]]).concat([[CO_D.ile[0]*MW/250,(CO_D.ile[1]+6)*MW/250,4,'Isola Comacina']]):null,n:MW,blk:G.blk,road:G.road,wat:G.wat||null,plat:G.plat||null,ore:G.ore,oreAt:G.oreAt,oil:G.oil,oilAt:G.oilAt,pipe:G.pipe,rail:G.rail,terr,G,TS,MPP,TQ,
  city:G.season==='desert'?DCITY.map(c=>({x:c.x,y:c.y,hw:c.hw,hh:c.hh})):[{x:CX,y:CY}],inCity:(x,y,m)=>inCity(x,y,m||0),BT,UT,same:(a,b)=>same(a,b),ruOf,/* place d'un missile (x, y au sol, hauteur) et couleur d'un camp, pour j_missiles.js */mq:(m,p)=>isoQ(m,p),TC:t=>TC(t),
  /* armées présentes : seuls leurs modèles sont construits */camps:(()=>{const c={nato:0,ru:0};for(const o of G.units.concat(G.blds))if(o.team!=null&&o.team!==NEU)c[ruOf(o.team)?'ru':'nato']=1;return c.nato||c.ru?c:{nato:1,ru:0}})()});
T3.build=async()=>{if(T3.busy)return;T3.busy=1;const g=G,moi=T3.jeton={},vif=()=>T3.jeton===moi&&G===g&&!T3.perdu;try{T3.libere();
    T3.qe=T3.q||GF.qualite(T3.recul);etape('chargement');await charge();if(!vif())return;
    const a=await FF3D.create(mkCv(),mkJ(),{quality:T3.qe,keep:!!window.__D3KEEP,tel:GF.tel,vif,etape,avance:f=>{ATT.f=Math.max(ATT.f,f)}});
    if(!vif()){a.dispose();return}T3.api=a;T3.mapG=g;T3.sz='';T3.err=null;T3.ev.length=0;T3.debut=performance.now();T3.mo=a.E.memoire();T3.cv.style.display='block';etape('en jeu',{jeu:1});try{window.__ff3dPrete&&window.__ff3dPrete()}catch(e){}}
  catch(e){if(window.FF3D&&e===FF3D.ABANDON)return;T3.err=String(e&&e.stack||e);T3.mapG=g;console.warn('3D',e);try{ffErr('3D',e)}catch(_){}
    if(!T3.perdu){GF.note({k:'erreur',et:T3.et,s:Math.round(g.t),q:T3.qe,m:String(e&&e.message||e).slice(0,90)});avis(T("La 3D n'a pas pu démarrer. La partie continue en 2D."),T('Réessayer la 3D'),T3.rallume,0)}}
  finally{T3.busy=0;if(!T3.api)etape('en jeu 2D',{d3:0,jeu:1})}};
{const v=document.getElementById('vig');if(v)v.style.opacity=.45}
T3.on=()=>!window.__D3OFF&&!!T3.api&&T3.mapG===G&&!T3.perdu;
/* images de repli des bâtiments : dessinés une fois par le jeu lui-même, dans la même projection */
/* v305 : une image animée (grue du QG, chantier) est redessinée dans SON canevas ; avant, un canevas de 3 Mo et une texture neufs 11 fois par seconde.
   Place bornée : les images non vues depuis 20 s (1,5 s si le total dépasse CMAX pixels) sont rendues. */
const CTEL=matchMedia('(pointer:coarse)').matches,CARD=new Map(),CK=CTEL?1.9:2.6,CMAX=CTEL?6e6:4e7;let CPX=0;
const cardMenage=now=>{for(const [k,o] of CARD)if(now-o.vu>(CPX>CMAX?1500:20000)){CPX-=o.im.c.width*o.im.c.height;o.im.c.width=o.im.c.height=0;CARD.delete(k)}};
const cardKey=b=>b.type+'|'+b.team+'|'+(ruOf(b.team)?1:0)+'|'+G.season+'|'+(b.v||b.vr||b.sk||0)+'|'+(b.city?b.id%7:'')+'|'+(b.gd||'')+'|'+(b.type==='wall'||b.type==='gate'?wallMask(b):'')+'|'+(b.prog>=1?1:Math.floor(b.prog*8)/8)+'|'+(b.mis?1:0);
function cardIm(b,live){const key=cardKey(b)+(live?'|'+b.id:'');let c=CARD.get(key);const now=performance.now();if(c){c.vu=now;if(!live||now-c.t<live)return c}
  const w=b.w*TS,h=b.h*TS,Hh=(b.city?((BT[b.type]||{}).bh||16):bldTop(b))+26,W0=(w+h)*IA+140,H0=(w+h)*IB+Hh*1.1+150,K=Math.min(CK,1500/Math.max(W0,H0));
  const lw=Math.ceil(W0*K),lh=Math.ceil(H0*K);if(!c||c.im.c.width!==lw||c.im.c.height!==lh){if(c)CPX-=c.im.c.width*c.im.c.height;else cardMenage(now);const q=document.createElement('canvas');q.width=lw;q.height=lh;CPX+=lw*lh;c={key,vu:now,im:{c:q,v:0}}}
  const n=c.im.c,g=n.getContext('2d'),ax=n.width/2,ay=n.height-((w+h)*IB/2+70)*K;
  if(g.reset)g.reset();else n.width=lw;withCtx(g,()=>{isoG(g,K,ax-K*IA*(b.x-b.y),ay-K*IB*(b.x+b.y));const hp=b.hp,s=G.sel;b.hp=b.mhp;G.sel=[];try{drawBld(b)}finally{b.hp=hp;G.sel=s}});
  c.t=now;c.im.v++;c.im.ax=ax;c.im.ay=ay;c.im.k=K*Math.SQRT2*IA/MPP;CARD.set(key,c);return c}
const LIVE={mine:120,well:120,nlaunch:400,offshore:200,airport:500};
/* unité → description en mètres ; les champs du jeu restent accessibles par u.src */
const un=u=>{const o=un0(u);/* v366 : au fond d'un trou, l'engin est avancé vers la caméra : même place à l'écran, et le sol ne le cache pas */if(o.yf<0){const h=-o.yf;o.x+=.68676*h;o.z+=.68676*h;o.y=Math.min(.03,o.y+h)}return o};
const un0=u=>({id:u.id,type:u.type,ru:ruOf(u.team),team:u.team,col:TC(u.team),x:u.x*MPP,z:u.y*MPP,a:u.a,ta:u.ta==null?u.a:u.ta,hp:u.hp,mhp:u.mhp,sel:G.sel.includes(u),src:u,
  ...(window.__v348&&!isNav(u.type)&&!flying(u)?__v348.pos(u):{y:0}),yf:u.type==='tunnel'&&!u.sou&&window.__v348?Math.min(0,__v348.pos(u).y):0,...(u.pl||u.sou?window.__v346.pose3(u):null),moving:!!u.mv,spd:u._sp3||0,turn:u._tr3||0,aim:G.t-(u.lf||-9)<1.2,dead:false});
function mesure(u,dt){if(u._x3!=null&&dt>0){const d=Math.hypot(u.x-u._x3,u.y-u._y3)*MPP/dt,k=Math.min(1,dt*8);u._sp3=(u._sp3||0)+((d>60?0:d)-(u._sp3||0))*k;let a=u.a-u._a3;a=Math.atan2(Math.sin(a),Math.cos(a))/dt;u._tr3=(u._tr3||0)+(a-(u._tr3||0))*k}u._x3=u.x;u._y3=u.y;u._a3=u.a}
/* repères 2D d'une unité dessinée en 3D : tout ce que drawUnit et ses ajouts écrivaient autour du modèle */
const lab=(u,t,x,y)=>{const w=8+t.length*6;ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(x,y,w,11);ctx.fillStyle='#e8ece6';ctx.font='600 9px IBM Plex Mono,monospace';ctx.textAlign='center';ctx.fillText(t,x+w/2,y+8.5)};
const cerc=(x,y,R)=>{ctx.strokeStyle='rgba(111,208,140,.4)';ctx.lineWidth=1;ctx.setLineDash([5,5]);ctx.beginPath();ctx.arc(x,y,R,0,7);ctx.stroke();ctx.setLineDash([])};
const TRANS={apc:1,ntrans:1,barge:1,swarm:1,ifv:1};
function uiU(u){const t=u.type,sel=G.sel.includes(u),nav=isNav(t),av=t==='jet'||t==='bomber'||t==='b52',S=nav&&typeof NVS!=='undefined'&&NVS[t],r=S?S.W*.6:av?18:u.r*(isAir(t)?1.1:USC(u)),R=S?S.L*.52:t==='b52'?50:av?22:isAir(t)?u.r+8:(u.r+5)*USC(u)+3;
  if(u.type==='jet'&&u.cvp&&!NVJ&&!sel)return;
  if(sel){ctx.strokeStyle='#cfe8ff';ctx.lineWidth=1.4;ctx.beginPath();if(S)ctx.ellipse(u.x,u.y,R,Math.max(S.W*.7,R*.4),u.a,0,7);else ctx.arc(u.x,u.y,R,0,7);ctx.stroke();
    if(u.hold){if(t==='idrone')cerc(u.hx??u.x,u.hy??u.y,IDR_DEF);else if(t==='swarm')cerc(u.x,u.y,SW_R);else if(t==='drone'||t==='fpv')cerc(u.x,u.y,DRN_DEF_R);else if(UT[t].rng)cerc(u.x,u.y,UT[t].rng)}}
  if(sel&&isVeh(t)&&G.apd[u.team]){ctx.strokeStyle='rgba(120,220,255,.4)';ctx.lineWidth=1.2;ctx.setLineDash([3,4]);ctx.beginPath();ctx.arc(u.x,u.y,u.r*USC(u)+7,0,7);ctx.stroke();ctx.setLineDash([])}
  const rep=u.rbm!=null&&G.t-u.rbm<.3,c=u.cargo?u.cargo.length:0,H=r+8;
  if(u.hold||rep||c||sel&&(t==='jet'||t==='b52'||t==='bomber')||t==='harv'&&u.team===0){isoA(u);try{
    if(rep){ctx.fillStyle='#4fc46f';ctx.fillRect(u.x-1.5,u.y-H-8,3,9);ctx.fillRect(u.x-4.5,u.y-H-5,9,3)}
    if(u.hold){ctx.fillStyle='#6fd08c';ctx.beginPath();ctx.moveTo(u.x+r+5,u.y-H-3);ctx.lineTo(u.x+r+9,u.y-H+1);ctx.lineTo(u.x+r+5,u.y-H+5);ctx.lineTo(u.x+r+1,u.y-H+1);ctx.closePath();ctx.fill()}
    if(t==='harv'&&u.team===0){const f=clamp((u.load||0)/UT.harv.cap,0,1),y=u.y-r-((sel||u.hp<u.mhp)?30:24),x=u.x-13;ctx.fillStyle='rgba(0,0,0,.75)';ctx.fillRect(x-1.5,y-1.5,29,7);ctx.fillStyle=f>=.99?'#ffe58a':'#e6b53c';ctx.fillRect(x,y,26*f,4);ctx.fillStyle='rgba(0,0,0,.45)';for(let i=1;i<4;i++)ctx.fillRect(x+6.5*i-.5,y,1,4)}
    if(sel&&t==='jet')for(let i=0;i<UT.jet.missiles;i++){ctx.fillStyle=i<u.ammo?'#e6b53c':'rgba(255,255,255,.18)';ctx.fillRect(u.x-10+i*3.6,u.y+16,2.6,5)}
    if(sel&&t==='bomber'&&u.parked&&u.rl>0){ctx.fillStyle='rgba(255,255,255,.18)';ctx.fillRect(u.x-12,u.y+18,24,3);ctx.fillStyle='#e6b53c';ctx.fillRect(u.x-12,u.y+18,24*(1-u.rl/BOMB_RL),3)}
    if(sel&&t==='b52'&&u.team===0){const bm=u.bm==null?B52_N:u.bm,y=u.y+46;for(let i=0;i<B52_N;i++){ctx.fillStyle=i<bm?'#e6b53c':'rgba(255,255,255,.18)';ctx.fillRect(u.x-30+i*2,y,1.5,4)}
      if(c){ctx.font='700 9px IBM Plex Mono,monospace';ctx.textAlign='center';ctx.fillStyle='#cfe8ff';ctx.fillText('⛀ '+c,u.x,y+13)}
      if(u.parked&&u.rlg&&u.rl>0){ctx.fillStyle='rgba(255,255,255,.18)';ctx.fillRect(u.x-22,y+16,44,3);ctx.fillStyle='#e6b53c';ctx.fillRect(u.x-22,y+16,44*(1-u.rl/B52_RL),3)}}
    else if(c&&(t==='chinook'||TRANS[t])&&same(0,u.team)){let ni=0;for(const q of u.cargo)if(!q.type||!vehX(q.type))ni++;const nv=c-ni;lab(u,(ni||'')+(nv?(ni?'+':'')+nv+'🚙':''),u.x+r+6,u.y-6)}
  }finally{isoZ()}}
  if(sel&&t==='b52'&&u.team===0){const o=u.order;if(o&&(o.t==='bomb'||o.t==='para')&&o.dir!=null){const N=o.t==='para'?Math.max(1,b52Inf(u).length||u.run&&u.run.n||1):Math.ceil(B52_N/B52_SAL),L=(N-1)*(o.t==='para'?B52_PSPC:B52_SPC),ca=Math.cos(o.dir),sa=Math.sin(o.dir),z=G.cam.z||1;
    ctx.save();ctx.strokeStyle=o.t==='para'?'rgba(139,224,255,.8)':'rgba(255,106,87,.8)';ctx.lineWidth=3/z;ctx.setLineDash([8/z,6/z]);ctx.beginPath();ctx.moveTo(o.x-ca*L/2,o.y-sa*L/2);ctx.lineTo(o.x+ca*L/2,o.y+sa*L/2);ctx.stroke();ctx.restore()}}
  if(sel||u.hp<u.mhp){const L=S?44:t==='b52'?36:20;isoAn=u;try{bar(u.x-L/2,u.y-r-8-(isAir(t)||av?6:0),L,u.hp/u.mhp)}finally{isoAn=null}}}
/* bâtiment de ville en 3D : places occupées, missiles et vie des armes de toit (dessinés avant par drawCity3) */
const dessus=(b,r)=>{const c=T3.api.M.cite;return c.dessus?c.dessus({id:b.id,type:b.type,x:b.x*MPP,z:b.y*MPP},r.x*MPP,r.y*MPP):(BT[b.type].bh||0)*MPP};
function uiCite(b){const rf=roofsOf(b);if(b.team===NEU&&!rf.length)return;const a=isoTop(b);isoA(a);
  if(b.team!==NEU&&b.cargo){const tc=TC(b.team),cap=capOf(b),n=b.cargo.length,p=Math.min(4,110/Math.max(1,cap));for(let i=0;i<cap;i++){ctx.fillStyle=i<n?tc:'rgba(0,0,0,.5)';ctx.fillRect(a.x-cap*p/2+i*p,a.y-14,p-1,4)}}
  isoZ();for(const r of rf){const H=dessus(b,r)/MPP*KX,q={x:r.x-H,y:r.y-H};isoA(q);if(r.type==='roofpat'&&r.team===0){const m=r.abm==null?ABM_N:r.abm;for(let i=0;i<ABM_N;i++){ctx.fillStyle=i<m?'#8be0ff':'rgba(0,0,0,.55)';ctx.fillRect(q.x-15+i*8,q.y-20,6,5)}}isoZ();if(r.hp<r.mhp){const o=isoAn;isoAn=q;try{bar(q.x-12,q.y-13,24,r.hp/r.mhp)}finally{isoAn=o}}}}
/* bâtiment d'armée en 3D : avancement du chantier, raccordement des puits, places du bunker */
function uiBat(b){if(b.prog<1){const L=Math.max(30,Math.min(110,(b.w+b.h)*TS*.42)),X=b.x-L/2,Y=b.y;isoA(b);ctx.fillStyle='rgba(0,0,0,.65)';ctx.fillRect(X,Y-3,L,6);ctx.fillStyle=b.hp<b.mhp*(b.prog-.02)?'#ff6a57':'#e6b53c';ctx.fillRect(X+1,Y-2,(L-2)*b.prog,4);isoZ();return}
  if((b.type==='well'||b.type==='gaswell')&&b.team===0){ctx.fillStyle=b.conn?'#6fd08c':'#ff6a57';ctx.beginPath();ctx.arc(b.tx*TS+TS-6,b.ty*TS+6,3.2,0,7);ctx.fill()}
  if(b.type==='bunker'&&same(0,b.team)){const n=b.cargo?b.cargo.length:0,N=typeof BUNK_CAP!=='undefined'?BUNK_CAP:6,tc=TC(b.team);isoA(b);for(let i=0;i<N;i++){ctx.fillStyle=i<n?tc:'rgba(0,0,0,.55)';ctx.fillRect(b.x-N*2+i*4,b.y+18,3,4)}isoZ()}}
/* le champignon se voit au-dessus du brouillard de guerre, comme en 2D : on ouvre le brouillard à sa forme */
const perce=(x,z,h,r,a,b)=>{x/=MPP;z/=MPP;if(visAt(x,z)===2)return;ctx.save();isoA(null,x,z);const H=h/MPP/1.2483,L=r/MPP,D=b/MPP;ctx.globalCompositeOperation='destination-out';
  const el=(cy,rx,ry)=>{ctx.save();ctx.translate(x,z-cy);ctx.scale(rx,ry);const g=ctx.createRadialGradient(0,0,.72,0,0,1);g.addColorStop(0,'rgba(0,0,0,'+a+')');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()};el(H*.80,L*1.5,L*1.05);el(H*.40,L*.6,H*.62);el(D*.05,D*1.22,D*.95);ctx.restore();isoZ()};
/* missiles dessinés en 3D : le calque 2D garde les zones visées, le symbole nucléaire et les comptes à rebours, comme dans drawMissiles et ses ajouts */
function reperes(L){const z=G.cam.z||1,rond=(x,y,R,c,w)=>{ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.arc(x,y,R,0,7);ctx.stroke()};
  const texte=(t,x,y,d,px,col)=>{ctx.save();ctx.textAlign='center';ctx.font='700 '+px+'px IBM Plex Mono,monospace';ctx.lineWidth=px*.16;ctx.lineJoin='round';ctx.strokeStyle='rgba(0,0,0,.8)';ctx.fillStyle=col;isoA(null,x,y);ctx.strokeText(t,x,y-d);ctx.fillText(t,x,y-d);isoZ();ctx.restore()};let ore=null;
  for(const m of L){const p=Math.min(1,m.t/m.dur),R=m.R||MIS_R,k=m.kind,mini=k==='mlrs'||k==='shell'||k==='bomb';if(k==='oresh'||k==='owh'){(ore=ore||[]).push(m);continue}
    if(k==='nbomb'){const pu=.5+.5*Math.sin(G.t*6);ctx.fillStyle='rgba(255,80,40,'+(.05+.07*pu)+')';ctx.beginPath();ctx.arc(m.x1,m.y1,R,0,7);ctx.fill();ctx.fillStyle='rgba(255,214,90,.9)';ctx.font='700 40px sans-serif';ctx.textAlign='center';ctx.fillText('☢',m.x1,m.y1+14)}
    if(!mini||p>.5){const pu=.5+.5*Math.sin(G.t*8),c='rgba(255,90,70,'+((mini?.25:.45)+.3*pu)+')';rond(m.x1,m.y1,R,c,mini?1:2);if(!mini)rond(m.x1,m.y1,R*.4,c,2)}
    if(k==='nbomb')texte(Math.max(0,Math.ceil(m.dur-m.t))+' s',m.x1,m.y1,46/z,28/z,'#ffd65a');
    if(m.mn&&!m.dead){const r=window.__v216?window.__v216.MN_R:R;ctx.setLineDash([10/z,8/z]);rond(m.x1,m.y1,r,'rgba(255,120,80,'+(.35+.25*Math.sin(G.t*6))+')',2/z);ctx.setLineDash([]);texte('☢ '+Math.max(0,Math.ceil(m.dur-m.t))+' s',m.x1,m.y1,40/z,22/z,'#ffb35a')}}
  if(!ore)return;const pu=.5+.5*Math.sin(G.t*7),V6=window.__v262,G2=new Map();
  for(const m of ore){let g=G2.get(m.gid);if(!g)G2.set(m.gid,g={x:0,y:0,n:0,rem:0,sx:0,sy:0});
    if(m.kind==='oresh'){ctx.setLineDash([7,5]);for(const q of V6.oreTargets(m))rond(q[0],q[1],m.R||120,'rgba(255,90,70,'+(.45+.3*pu)+')',Math.max(1.6,2/z));ctx.setLineDash([]);g.x=m.tx;g.y=m.ty;g.rem=Math.max(g.rem,m.dur-m.t+4)}
    else{const c='rgba(255,80,60,'+(.6+.35*pu)+')';rond(m.x1,m.y1,m.R||120,c,Math.max(2,2.6/z));ctx.beginPath();ctx.moveTo(m.x1-8,m.y1);ctx.lineTo(m.x1+8,m.y1);ctx.moveTo(m.x1,m.y1-8);ctx.lineTo(m.x1,m.y1+8);ctx.stroke();g.sx+=m.x1;g.sy+=m.y1;g.n++;g.rem=Math.max(g.rem,m.dur-m.t)}}
  const px=Math.max(11,14/z);for(const g of G2.values()){const n=g.n||6;texte('ORESHNIK · '+n+(n>1?' têtes · ':' tête · ')+Math.max(0,Math.ceil(g.rem))+' s',g.n?g.sx/g.n:g.x,g.n?g.sy/g.n:g.y,V6.ORE.SP*.6+26/z,px,'#ff8a6a')}}
T3.frame=function(){
  const now=performance.now(),dt=T3.last?Math.min(.1,(now-T3.last)/1000):.016;T3.last=now;const A=T3.api,z=G.cam.z,V=isoView(),inV=isoIn;
  const sk=W+'|'+H+'|'+dpr;if(sk!==T3.sz){T3.sz=sk;const m=A.E.q==='high'?2:A.E.q==='mid'?1.6:1;T3.cv.style.width=cv.clientWidth+'px';A.size(W,H,window.__D3DPR||Math.min(dpr,m)*T3.dpr)}
  {const s=G.shake>0?G.shake*7*dpr*z:0;A.E.C.shake=0;const jx=s?rnd(-s,s):0,jy=s?rnd(-s,s):0;isoT(ctx,jx,jy);T3.cv.style.transform=s?'translate('+jx/dpr+'px,'+jy/dpr+'px)':''}
  A.view(isoCx()*MPP,isoCy()*MPP,W/z/(IA*Math.SQRT2)*MPP);
  const vis=u=>u.team===0||visAt(u.x,u.y)===2;
  /* invité en ligne : les cases du portail étaient marquées par le dessin 2D */
  for(const b of G.blds)if(b.type==='gate'&&b.gd&&!b.city)for(const [x,y] of gExt(b)){const k=y*MW+x;if(k>=0&&k<N&&G.blk[k]===0){G.blk[k]=3;G.gt[k]=b.team}}
  const us=G.units.filter(u=>inV(u.x,u.y,isNav(u.type)?160:60)&&vis(u)&&!sealHidden(u,0)).sort((a,b)=>a.x+a.y-b.x-b.y),vb=G.blds.filter(b=>inV(b.x,b.y,b.city?300:b.type==='pont'||b.type==='jetee'?380:200)&&(b.team===0||visAt(b.x,b.y)>=1));
  const M=A.M,u3=[],u2=[],b3=[],cards=[];
  for(const u of us){mesure(u,dt);if(M.armee.has(u.type,ruOf(u.team),u)&&!(u.pdr>0))u3.push(un(u));else u2.push(u)}
  for(const b of vb){if(b.roof)continue;const ru=ruOf(b.team),mod=b.city?M.cite:M.batis;const o={id:b.id,type:b.type,ru,team:b.team,col:TC(b.team),x:b.x*MPP,z:b.y*MPP,w:b.w*10,d:b.h*10,prog:b.prog,hp:b.hp/b.mhp,a:b.a,sel:G.sel.includes(b),src:b};
    const an=typeof hqBusy==='function'&&hqBusy(b);if(!an&&mod.has(b.type,ru,b)){b3.push(o);continue}
    if(b.type==='pipe'||b.type==='rail'||b.type==='pont'||b.type==='jetee'){cards.push({key:'',b});continue}
    const c=cardIm(b,b.prog<1||typeof hqBusy==='function'&&hqBusy(b)?(CTEL?160:90):LIVE[b.type]||(b.tg?160:0));cards.push({key:c.key,im:c.im,x:o.x,z:o.z,hw:o.w/2,hd:o.d/2,h:Math.max(2,(b.city?((BT[b.type]||{}).bh||16):bldTop(b))*MPP)})}
  const S={t:G.t,units:u3,blds:b3,cards:cards.filter(c=>c.im),bul:G.bul,ms:G.ms,ev:T3.ev,G};T3.st=A.frame(dt,S);T3.ev.length=0;
  /* le témoin dit si une très grosse explosion est à l'écran */
  {const v=M.effets&&M.effets.volumes,b=v&&v.actifs()?1:0;if(b!==T3.bombe&&T3.bombe!==undefined&&!T3.busy)etape(b?'bombe':'en jeu',{jeu:1});T3.bombe=b}
  /* ---- calque 2D ---- */
  for(const c of cards)if(!c.im)drawBld(c.b);
  drawTrains();
  for(const u of u2)if(!flying(u))drawUnit(u);
  for(const b of vb){drawBldUI(b);if(b.city?M.cite.has(b.type,false,b):!b.roof&&M.batis.has(b.type,ruOf(b.team),b)){if(b.city)uiCite(b);else uiBat(b)}}
  /* rayons de réparation */
  for(const u of G.units)if(u.beam&&u.beam.w&&alive(u.beam)&&G.t-u.bm<.2){ctx.globalCompositeOperation='lighter';ctx.strokeStyle='rgba(120,255,160,.8)';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(u.x,u.y);ctx.lineTo(clamp(u.x,u.beam.tx*TS,(u.beam.tx+u.beam.w)*TS),clamp(u.y,u.beam.ty*TS,(u.beam.ty+u.beam.h)*TS));ctx.stroke();ctx.globalCompositeOperation='source-over'}
  for(const u of us)if(!u2.includes(u)){/* v348 : repères à la hauteur du pont */const h=window.__v348&&!isNav(u.type)&&!flying(u)?__v348.pos(u).y/MPP*KX:0;if(!h){uiU(u);continue}const x=u.x,y=u.y;u.x-=h;u.y-=h;try{uiU(u)}finally{u.x=x;u.y=y}}
  for(const u of u2)if(flying(u))drawUnit(u);
  drawJamRings();
  const fx3=M.effets,c=V,vw=c.w,vh=c.h;
  isoUp(ctx);for(const f of G.fx)if(f.k==='sm'&&!fx3.has('fx','sm',f))isoFx(f);isoT(ctx,isoSx,isoSy);
  if(!fx3.has('parts'))drawParticles(c.x,c.y,c.x+vw,c.y+vh,0);
  for(const b of G.bul)if(!fx3.has('bul',b.kind,b))drawBullet(b);
  for(const f of G.fx)if(f.k!=='sm'&&!fx3.has('fx',f.k,f)){if(ISO_FXG[f.k])drawFx(f);else{isoUp(ctx);isoFx(f);isoT(ctx,isoSx,isoSy)}}
  if(!fx3.has('parts'))drawParticles(c.x,c.y,c.x+vw,c.y+vh,1);
  /* avions en chute et navires qui coulent : dessins liés aux particules ou au sol 2D, appelés à part */
  if(fx3.has('parts')&&A.rate.armee&&G.ud)for(const o of G.ud)if(o.k==='cz'&&inV(o.x,o.y,80))udDrawCrash(o);
  /* roquettes, obus et bombes en 3D : on ne garde ici que le cercle de la zone visée ; les autres missiles gardent leur dessin */
  {const all=G.ms,ab=G.ab,g3=all.filter(m=>fx3.has('ms',m.kind,m)),OR=window.__v262&&window.__v262.ORE,db=OR&&OR.deb;
    if(g3.length||fx3.has('ab')){reperes(g3);G.ms=all.filter(m=>!g3.includes(m));if(fx3.has('ab'))G.ab=[];if(db&&fx3.has('deb'))OR.deb=[];try{drawMissiles()}finally{G.ms=all;G.ab=ab;if(db)OR.deb=db}}else drawMissiles()}
  drawV26fx();drawV31fx();
  /* champignons en 3D : le dessin 2D ne sert plus, on garde seulement le retrait après 12 s que faisait drawNukes */
  const nk3=fx3.has('nuk');if(!nk3)drawNukes();else if(G.nuk&&G.nuk.length)G.nuk=G.nuk.filter(n=>G.t-n.t0<=12);
  ctx.imageSmoothingEnabled=true;ctx.drawImage(fogC,0,0,WW,WH);if(window.__visee)__visee();/* v355 */
  if(nk3&&fx3.nuages)fx3.nuages(perce);
  {const nk=G.nuk;if(nk3)G.nuk=null;try{drawSat()}finally{if(nk3)G.nuk=nk}}T3.fin();T3.compte()};
/* fin de l'image, commune avec l'affichage 2D (pose d'un bâtiment, cadre, minicarte) : remplie par render() */
/* carte prête en arrière-plan ; en attendant, l'affichage 2D du jeu continue */
T3.tick=function(){if(!G||!terr||window.__D3OFF)return false;
  /* la 3D d'une carte n'est préparée qu'une fois la partie lancée (pas pour le décor du menu) */
  const now=performance.now(),dehors=overlayOn&&!window.__D3KEEP&&!(DG.on&&DG.st==='run');
  if(T3.dG!==G){/* nouvelle partie : compteurs à zéro */T3.dG=G;T3.nbP=T3.nbF=T3.recul=T3.stop=0;cacheAvis()}
  if(T3.api&&T3.mapG!==G&&!T3.busy)T3.libere();
  if(dehors){/* retour au menu : la mémoire 3D est rendue au bout de 3 s */if(!T3.tDeh)T3.tDeh=now;if(T3.api&&now-T3.tDeh>3000){T3.libere();T3.mapG=null}if(!T3.api&&!T3.busy&&T3.dehors!==1){T3.dehors=1;const t=GF.temoin();if(t&&t.et!=='démarrage')GF.fin()}return T3.on()}
  T3.tDeh=0;if(T3.dehors!==0){T3.dehors=0;if(!T3.api&&!T3.busy)etape('en jeu 2D',{d3:0,jeu:1})}
  /* contexte jamais rendu : on repart sur un canevas neuf (page visible depuis assez longtemps) */
  if(T3.perdu&&now-T3.perdu>9000&&now-T3.vu>5000&&!T3.stop){T3.perdu=0;try{FF3D.quitter()}catch(e){}if(T3.cv){T3.cv.remove();T3.cv=null}T3.mapG=null}
  if(T3.mapG!==G&&!T3.busy&&!T3.perdu&&!T3.stop&&now>=T3.apres&&(T3.q||GF.qualite(0)!=='2d'))T3.build();return T3.on()};
/* ---- page de chargement : couvre tout dès le lancement d'une partie et ne s'ouvre que sur la 3D complète (jamais sur les anciens dessins).
   En solo la partie attend (T3.fige) ; en ligne elle continue derrière, pour ne pas bloquer l'autre joueur. ---- */
const ATT={on:0,f:0,a:0,t:0,n:0,G:null,el:null},NCA=()=>{try{const s=document.querySelector('.m2sum');return s?s.textContent.trim():''}catch(e){return ''}};
T3.fige=()=>!!ATT.on&&!(DG.on&&DG.st==='run');
function attPage(){if(ATT.el)return ATT.el;const st=document.createElement('style');st.textContent='#att3{position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:24px;background:radial-gradient(120% 80% at 50% 38%,#24301f 0,#121912 55%,#090d0a 100%);color:#e8ece6;font-family:var(--body,sans-serif);text-align:center;transition:opacity .45s;touch-action:none}#att3 b{font:900 clamp(38px,11vw,76px)/1 var(--display,sans-serif);letter-spacing:.08em;color:var(--accent,#e6b53c)}#att3 i{display:block;width:min(340px,76vw);height:6px;border-radius:3px;background:#2b372e;overflow:hidden}#att3 i>u{display:block;height:100%;width:100%;background:var(--accent,#e6b53c);transform-origin:0 0;transform:scaleX(0)}#att3 span{font-size:15px;opacity:.85}';document.head.appendChild(st);
  const d=ATT.el=document.createElement('div');d.id='att3';d.setAttribute('role','status');d.innerHTML='<b>FRONT FROID</b><i><u></u></i><span></span>';d.style.display='none';for(const k of ['pointerdown','touchstart','mousedown','click','wheel'])d.addEventListener(k,e=>e.stopPropagation());document.body.appendChild(d);return d}
Object.assign(EN3,{'Chargement de la carte…':'Loading the map…','Mise en place des armées…':'Deploying the armies…','Derniers réglages…':'Final touches…'});
function attOuvre(){const d=attPage();ATT.on=1;ATT.f=ATT.a=ATT.n=0;ATT.t=performance.now();ATT.G=G;d.style.display='flex';d.style.opacity=1;d.style.pointerEvents='auto'}
function attFerme(){if(!ATT.on)return;ATT.on=0;const d=ATT.el;d.style.pointerEvents='none';d.style.opacity=0;setTimeout(()=>{if(!ATT.on)d.style.display='none'},480)}
/* bâtiments et unités du joueur tous en 3D ? (les modèles se construisent par étapes) */
function attPret(){const M=T3.api.M,vu=o=>G.vis[(o.y/TS|0)*MW+(o.x/TS|0)]>0;for(const b of G.blds)if(!b.roof&&b.type!=='rail'&&vu(b)&&!(b.city?M.cite.has(b.type,false,b):M.batis.has(b.type,ruOf(b.team),b)))return false;for(const u of G.units)if(same(u.team,0)&&!M.armee.pretU(u.type,ruOf(u.team),u))return false;return true}
/* à chaque image, avant le dessin ; renvoie true quand rien n'est à peindre */
T3.attend=()=>{const veut=G&&!window.__D3KEEP&&!window.__D3OFF&&(!overlayOn||DG.on&&DG.st==='run')&&!T3.stop&&(!T3.perdu||ATT.on||ATT.fini!==G)&&(T3.q||GF.qualite(0)!=='2d'),pret=T3.on(),now=performance.now();
  if(veut&&!pret&&!ATT.on&&ATT.fini!==G&&!(T3.err&&T3.mapG===G))attOuvre();if(!ATT.on)return false;
  /* renoncements : retour au menu, 3D en panne ou refusée, trop long (la partie s'ouvre et la 3D arrive quand elle peut) */
  if(!veut||T3.err&&T3.mapG===G||now-ATT.t>60000){ATT.fini=G;attFerme();return false}if(ATT.G!==G){ATT.G=G;ATT.t=now;ATT.f=ATT.a=ATT.n=0}
  if(pret){ATT.f=1;/* quelques images dessinées cachées : textures envoyées, modèles finis */if(!ATT.n++)ATT.p=now;if(ATT.n>4&&(attPret()||now-ATT.p>9000)&&(ATT.k=(ATT.k||0)+1)>3){ATT.k=0;ATT.fini=G;attFerme();return false}}
  ATT.a+=(ATT.f-ATT.a)*.12;const [,i,s]=ATT.el.children;i.firstChild.style.transform='scaleX('+Math.max(.03,ATT.a).toFixed(3)+')';const t=T(ATT.f<.4?'Chargement de la carte…':ATT.f<.7?'Mise en place des armées…':'Derniers réglages…');if(s.textContent!==t)s.textContent=t;return !pret};
/* la 3D de la partie finie est rendue AVANT que la suivante ne prenne de la mémoire */
{const o=newGame;newGame=function(){if(T3.api||T3.busy){T3.jeton=null;T3.libere()}return o.apply(this,arguments)}}
/* le sol 2D est caché sous la 3D : ses traces ne sont plus calculées ni peintes */
{const t0=trackBake,f0=footBake;trackBake=function(u,L){if(!T3.on())return t0(u,L)};footBake=function(u,L){if(!T3.on())return f0(u,L)}}
/* satellite : une centaine de traits par image ; peint à part 3 fois par seconde, puis posé d'un seul coup */
{const CA=new Map();T3.sat=f0=>function(u,tc){if(!T3.on()||ctx.canvas!==cv)return f0.apply(this,arguments);
  const M=ctx.getTransform(),q=Math.max(Math.hypot(M.a,M.b),Math.hypot(M.c,M.d)),S=Math.min(700,Math.ceil(q*150/40)*40),now=performance.now();let c=CA.get(u.id);
  if(!c||c.S!==S||now-c.t>330){c=c||{c:document.createElement('canvas')};if(c.S!==S){c.c.width=c.c.height=S;c.S=S}c.t=now;const g=c.c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,S,S);g.setTransform(M.a,M.b,M.c,M.d,S/2,S/2);const o=ctx;try{ctx=g;f0.apply(this,arguments)}finally{ctx=o}CA.set(u.id,c);for(const [k,o] of CA)if(now-o.t>4000||CA.size>8&&k!==u.id){o.c.width=o.c.height=0;CA.delete(k)}}
  ctx.setTransform(1,0,0,1,M.e-S/2,M.f-S/2);ctx.drawImage(c.c,0,0);ctx.setTransform(M)}}
/* fluidité : compteur en bas à gauche (images par seconde, temps de calcul du jeu) et économies par paliers.
   Chaque palier est mesuré : si baisser la définition n'apporte rien, elle est rendue, l'image reste nette. */
{let n=0,t0=0,js=0,cap=0,der=0,bas=0,haut=0;const e=document.createElement('div');e.id='ips3';e.style.cssText='position:absolute;left:8px;bottom:6px;z-index:6;font:600 11px IBM Plex Mono,monospace;color:#cfe0d2;opacity:.65;pointer-events:none;text-shadow:0 1px 2px #000';cv.parentNode.appendChild(e);
 const pt=perfTick;perfTick=function(ms){js+=ms;return pt.apply(this,arguments)};
 /* paliers : ombres une image sur 3, calque 2D allégé, puis définition */
 const P=[['ombres'],['calque'],['def',.85],['def',.7]];T3.pal=0;T3.essai=null;T3.net=0;
 const pose=(p,on)=>{if(p[0]==='ombres')T3.api.E.ombres=on?3:0;else if(p[0]==='calque'){T3.cal=on?1.5:0;resize()}else{T3.dpr=on?p[1]:1;T3.sz=''}};
 {const r0=resize;resize=function(){r0.apply(this,arguments);if(T3.cal&&T3.on()&&dpr>T3.cal){dpr=T3.cal;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)}};removeEventListener('resize',r0);addEventListener('resize',()=>resize())}
 T3.regle=(f,c)=>{const pris=c>.6;/* cadence tenue par le téléphone à 30 : rien à gagner */
  if(T3.essai){const x=T3.essai;if(++x.k<2)return;T3.essai=null;if(f<x.f*1.06&&P[x.i][0]==='def'){pose(P[x.i],0);T3.net=1;T3.pal=x.i;return}}
  if(pris||T3.net&&T3.pal>1){bas=0;return}
  if(f<38){haut=0;if(++bas>1&&T3.pal<P.length){bas=0;const i=T3.pal++;pose(P[i],1);T3.essai={i,f,k:0}}}
  else{bas=0;if(f>52&&++haut>8&&T3.pal>2){haut=0;T3.pal=2;pose(P[2],0)}}};
 T3.compte=()=>{const now=performance.now();if(der){const d=now-der;if(d>30&&d<37)cap++}der=now;if(!t0||now-t0>6000){t0=now;n=0;js=0;cap=0;return}n++;
  if(now-t0>2000){const f=n*1000/(now-t0),c=cap/n;T3.ips=f;T3.jsm=js/n;e.textContent=Math.round(f)+' i/s · calcul '+Math.round(js/n)+' ms'+(T3.dpr<1?' · '+Math.round(T3.dpr*100)+' %':'')+(c>.6&&js/n<22?' · bridé à 30':'')+(T3.api&&T3.api.E&&T3.api.E.refus?' · 3D refusée : '+T3.api.E.refus:'');t0=now;n=0;js=0;cap=0;if(!document.hidden&&!window.__D3KEEP&&!overlayOn&&!G.pause)T3.regle(f,c)}}}
/* réglage « Qualité 3D » (Réglages et menu) : appliqué tout de suite, sans recharger la page ; journal des derniers arrêts */
{Object.assign(EN3,{'Volume général':'Master volume','Véhicules':'Vehicles','Impacts':'Impacts','chargement':'loading','compilation':'compiling','en jeu':'in game','en jeu 2D':'in game, 2D','bombe':'bomb','démarrage':'start','fond':'background','Mo':'MB','Qualité 3D':'3D quality','Auto':'Auto','Élevée':'High','Moyenne':'Medium','Légère':'Light','Réessayer la 3D':'Try 3D again','Derniers arrêts':'Last stops','Aucun arrêt noté.':'No stops recorded.',
   'La 3D a été interrompue : elle revient dans un instant, en plus léger.':'3D was interrupted. It will be back in a moment, in a lighter version.',"La 3D s'est arrêtée. La partie continue en 2D.":'3D has stopped. The game continues in 2D.',"La 3D n'a pas pu démarrer. La partie continue en 2D.":'3D could not start. The game continues in 2D.',
   "Le jeu s'est arrêté brusquement la dernière fois. La 3D passe en qualité Légère.":'The game stopped suddenly last time. 3D is now set to Light quality.',"Le jeu s'est arrêté brusquement plusieurs fois. Il s'affiche en 2D pour l'instant.":'The game stopped suddenly several times. It is shown in 2D for now.',"Le jeu s'est arrêté brusquement plusieurs fois. Les graphismes passent en Éco.":'The game stopped suddenly several times. Graphics are now set to Eco.',"3D limitée à la qualité Légère depuis un arrêt brusque.":'3D limited to Light quality since a sudden stop.',"Affichage 2D depuis plusieurs arrêts brusques.":'2D display since several sudden stops.','Remettre la 3D':'Turn 3D back on','Remettre Auto':'Back to Auto','Voir les arrêts':'See the stops',
   'plantage':'crash','carte graphique perdue':'graphics lost','erreur 3D':'3D error','unités':'units','bâtiments':'buildings'});
 const CH=[['auto','Auto'],['high','Élevée'],['mid','Moyenne'],['low','Légère'],['2d','2D']],NQ={high:'Élevée',mid:'Moyenne',low:'Légère','2d':'2D'};
 const css=document.createElement('style');css.textContent='#setm .q3{flex-wrap:wrap}#setm .q3>b{flex:1 1 100%;font-size:13px;font-weight:inherit}#setm .q3 .q3b{display:flex;width:100%;gap:3px}#setm .q3 .q3b button{flex:1 1 auto;min-width:0;padding:0 3px;font-size:11px;letter-spacing:-.01em}#setm .j3 pre{margin:0;width:100%;white-space:pre-wrap;font:500 11px/1.45 var(--mono,monospace);color:#cfe0d2;max-height:150px;overflow:auto}#setm.open{max-height:calc(100vh - 60px);overflow-y:auto;overscroll-behavior:contain}'
  +'.gf3{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin:0 0 12px;padding:10px 12px;border:1px solid var(--line,#2b372e);border-left:3px solid var(--accent,#e6b53c);border-radius:8px;background:var(--panel2,#1b241d);font:500 13px/1.4 var(--body,sans-serif);color:var(--fg,#e8ece6)}.gf3>span{flex:1 1 220px}.gf3 button{min-height:36px;padding:0 12px;border:0;border-radius:6px;background:var(--accent,#e6b53c);color:#1a1405;font:700 13px var(--body,sans-serif);cursor:pointer}.gf3 button+button{background:transparent;color:inherit;border:1px solid var(--line,#2b372e)}.gf3 pre{flex:1 1 100%;margin:0;white-space:pre-wrap;font:500 11px/1.5 var(--mono,monospace);opacity:.85}.m2set .q3m .btn .n{white-space:nowrap}';document.head.appendChild(css);
 const h=n=>String(n).padStart(2,'0');
 T3.journal=()=>{const L=GF.journal();if(!L.length)return T('Aucun arrêt noté.');return L.map(o=>{const d=new Date(o.d),s=o.s||0;return h(d.getDate())+'/'+h(d.getMonth()+1)+' '+h(d.getHours())+':'+h(d.getMinutes())+' · '+T(o.k==='perte'?'carte graphique perdue':o.k==='erreur'?'erreur 3D':'plantage')+' · '+T(o.et||'?')+' · '+Math.floor(s/60)+' min '+h(s%60)+' s'+(o.q?' · '+T(NQ[o.q]||o.q):'')+(o.mo?' · 3D ~'+o.mo+' '+T('Mo'):'')+(o.u?' · '+o.u+' '+T('unités'):'')+(o.b?' · '+o.b+' '+T('bâtiments'):'')+(o.f?' · '+T('fond'):'')+(o.p===0?' · ?':'')+(o.m?' · '+o.m:'')}).join('\n')};
 T3.choisit=q=>{GF.regle(q);GFX.q=q==='low'?'eco':'high';saveGFX();T3.nbP=T3.nbF=T3.recul=T3.stop=0;T3.jeton=null;cacheAvis();if(T3.api)T3.libere();T3.err=null;if(q==='2d'){T3.mapG=G;if(!overlayOn)etape('en jeu 2D',{d3:0,jeu:1})}else T3.mapG=null;sync()};
 const m=document.getElementById('setm'),sd=m&&m.querySelector('[data-a="snd"]'),row=sd&&sd.closest('.sr');
 if(row){row.insertAdjacentHTML('beforebegin','<div class="sr q3"><b></b><div class="q3b">'+CH.map(c=>'<button type="button" data-q3="'+c[0]+'"></button>').join('')+'</div></div>');
  m.insertAdjacentHTML('beforeend','<div class="sr j3"><button type="button" class="wide" data-j3="1"></button><pre hidden></pre></div>');m.querySelector('.j3').style.flexWrap='wrap';
  m.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-q3],[data-j3]');if(!b)return;e.stopPropagation();if(b.dataset.q3)T3.choisit(b.dataset.q3);else{const p=m.querySelector('.j3 pre');p.hidden=!p.hidden;p.textContent=T3.journal()}},true)}
 const sync=()=>{if(row){m.querySelector('.q3>b').textContent=T('Qualité 3D');for(const [k,n] of CH){const b=m.querySelector('[data-q3="'+k+'"]');b.textContent=T(n);b.classList.toggle('on',GF.choix()===k)}m.querySelector('[data-j3]').textContent=T('Derniers arrêts');
   /* les lignes ajoutées au fil des versions décalaient les titres anglais du menu : chacun est retrouvé par son bouton */
   for(const [k,n] of [['snd','Son'],['zm',"Taille de l'interface"],['fr','Langue']]){const b=m.querySelector('[data-a="'+k+'"]'),e=b&&b.closest('.sr').querySelector('span');if(e)e.textContent=T(n)}
   Promise.resolve().then(()=>{for(const [k,n] of [['m','Volume général'],['v','Véhicules'],['i','Impacts']]){const e=m.querySelector('[data-vk="'+k+'"] span');if(e)e.textContent=T(n)}})}
  for(const b of document.querySelectorAll('[data-q3m]'))b.classList.toggle('act',GF.choix()===b.dataset.q3m)};
 {const o=setmSync;setmSync=function(){const r=o.apply(this,arguments);try{sync();const p=m.querySelector('.j3 pre');if(p&&!p.hidden)p.textContent=T3.journal()}catch(_){}return r}}
 /* menu : même choix, et une ligne claire après un arrêt brusque */
 const AVIS={low:"Le jeu s'est arrêté brusquement la dernière fois. La 3D passe en qualité Légère.",'2d':"Le jeu s'est arrêté brusquement plusieurs fois. Il s'affiche en 2D pour l'instant.",eco:"Le jeu s'est arrêté brusquement plusieurs fois. Les graphismes passent en Éco.",rlow:"3D limitée à la qualité Légère depuis un arrêt brusque.",r2d:"Affichage 2D depuis plusieurs arrêts brusques."};
 const menu=()=>{const card=$('card'),gs=card&&card.querySelector('.m2gs');if(!gs||gs.querySelector('.q3m'))return;
  const g=document.createElement('div');g.className='q3m';g.innerHTML='<div class="m2gt"></div><div class="diff">'+CH.map(c=>'<button type="button" class="btn" data-q3m="'+c[0]+'"><span class="n"></span></button>').join('')+'</div>';g.firstChild.textContent=T('Qualité 3D');g.querySelectorAll('[data-q3m]').forEach((b,i)=>{b.firstChild.textContent=T(CH[i][1]);b.onclick=()=>{T3.choisit(b.dataset.q3m);const a=card.querySelector('.gf3');if(a)a.remove()}});gs.appendChild(g);
  const pl=GF.plafond(),k=GF.avis||(pl&&'r'+pl);if(k&&AVIS[k]){const a=document.createElement('div'),d=/2d$/.test(k);a.className='gf3';a.innerHTML='<span></span><button type="button"></button><button type="button"></button><pre hidden></pre>';const [s,b1,b2,p]=a.children;s.textContent=T(AVIS[k]);b1.textContent=T(d?'Remettre la 3D':'Remettre Auto');b2.textContent=T('Voir les arrêts');if(k==='eco')b1.remove();
    /* après des arrêts en série, la 3D revient par le bas */b1.onclick=()=>{T3.choisit(d?'low':'auto');a.remove()};b2.onclick=()=>{p.hidden=!p.hidden;p.textContent=T3.journal()};(card.querySelector('.m2go')||gs).prepend(a)}sync()};
 {const o=showOverlay;showOverlay=function(){const r=o.apply(this,arguments);try{menu()}catch(e){console.warn('menu 3D',e)}return r}}
 sync();setTimeout(()=>{try{menu()}catch(e){}},0)}
/* explosions, morts et tirs : transmis aux effets 3D */
/* étalonnage 2D (teinte « multiply » plein écran et vignette) : sur un canevas transparent il devient un voile laiteux ; la 3D a déjà le sien */
let BM=0;/* dans boom() : les particules d'explosion 2D ne sont pas créées quand la 3D les remplace (le reste de boom est inchangé) */
{const o=pAdd;pAdd=function(p){if(BM)return null;if(T3.on()){const f=T3.api.M.effets;if(f.garde&&!f.garde(p))return null}return o.apply(this,arguments)}}
{const o=boom;boom=function(x,y,s,delay){const on=T3.on();if(on&&T3.ev.length<200)T3.ev.push({k:'boom',x:x*MPP,z:y*MPP,s,delay:delay||0});const b=BM;if(on&&T3.api.M.effets.has('parts'))BM=1;try{return o.apply(this,arguments)}finally{BM=b}}}
{const o=fire;fire=function(s,tg,d,kind){if(s)s._f3=(s._f3||0)+1;if(T3.on()&&T3.ev.length<200&&s&&tg)T3.ev.push({k:'fire',kind,id:s.id,src:s,tg,x:s.x*MPP,z:s.y*MPP});return o.apply(this,arguments)}}
{const o=kill;kill=function(e){if(T3.on()&&e&&!e.dead&&T3.ev.length<200)T3.ev.push({k:'kill',e:e.k,id:e.id,type:e.type,ru:ruOf(e.team),team:e.team,x:e.x*MPP,z:e.y*MPP,a:e.a,w:(e.w||0)*10,d:(e.h||0)*10,src:e});return o.apply(this,arguments)}}
/* cratères : le jeu ne les note qu'en qualité haute ; la 3D en a besoin dans toutes */
{const o=craterBake;craterBake=function(x,y,r){if(window.__sansCr)return;if(T3.on()&&!HIQ()&&r<39&&window.__gx&&window.__gx.crater&&!wetAt(x,y))window.__gx.crater(x,y,r);return o.apply(this,arguments)}}
}
