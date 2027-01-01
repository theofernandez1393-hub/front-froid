/* ===================== v166 : encyclopédie interactive des unités (v276 : et des bâtiments) ===================== */
/* Tous les chiffres viennent de UT, BT et des constantes du jeu. Les textes sont dans ENC_U (un objet par unité, [FR,EN]).
   Les animations et les duels ont leur propre état et leur propre canvas : ils ne modifient jamais G. */
const ENC={fac:'nato',fD:'ru',on:false,view:'list',unit:'htank',fk:'u',bld:'turret',cmpB:['nato:patriot','ru:patriot','nato:ciws'],fltB:'all',ak:'htank',nA:1,nD:1,tk:'u',tt:'htank',c4:0,cmp:['nato:htank','ru:htank','nato:ifv'],raf:0,run:null,flt:'all',srt:'lv'};
{
let ENF=null;const EN=()=>ENF!=null?!!ENF:window.__L&&window.__L.lang==='en',T=(f,e)=>EN()?e:f,TP=a=>a?T(a[0],a[1]):'';
const nf=(v,d=0)=>{const s=(Math.round(v*10**d)/10**d).toLocaleString(EN()?'en-US':'fr-FR',{maximumFractionDigits:d});return s.replace(/ /g,' ')};
const cs=px=>nf(px/TS,1),sec=s=>s>=59.95?Math.floor(Math.round(s)/60)+' min'+(Math.round(s)%60?' '+String(Math.round(s)%60).padStart(2,'0'):''):nf(s,s<10?1:0)+' s';
const usd=v=>EN()?'$'+nf(v):nf(v)+' $';
const D_=(k,t)=>(k==='b'?BT:UT)[t],NM=(k,t)=>D_(k,t).n;
/* ---------- v276 : deux camps, OTAN et Russie ----------
   Les tables d'un camp (FAC_UT, FAC_BT, FAC_H) sont mises en place par withFac le temps d'un calcul ou d'un dessin ;
   les modèles suivent G.fac (camp de chaque équipe), réglé le temps du dessin puis remis.
   Les 6 unités propres à la Russie (RU_VAR) sont des variantes d'un type de base : pendant leurs calculs,
   leur table remplace celle du type (withV), comme le fait le jeu (withU). */
/* les tables des camps vivent dans le bloc v223 (portée à part) : on y accède par window.__FAC */
const FX=()=>window.__FAC||{},PX=k=>new Proxy({},{get:(o,p)=>(FX()[k]||{})[p],has:(o,p)=>p in (FX()[k]||{})});
const RU_VAR=PX('VAR'),RU_VO=PX('VO'),RU_K=PX('K'),FC=()=>FX().cur?FX().cur():'nato',withFac=(f,fn)=>FX().with?FX().with(f,fn):fn();
const FACS=[['nato','OTAN','NATO'],['ru','Russie','Russia']],FN=f=>f==='ru'?T('Russie','Russia'):T('OTAN','NATO'),FOE=f=>f==='ru'?'nato':'ru';
const VB=t=>RU_VAR[t]?RU_VAR[t].base:t,VF=t=>RU_VAR[t].fac||'ru';/* v360 : le drone de reconnaissance est propre à l'OTAN */
const _isInf=t=>isInf(VB(t)),_isDrn=t=>isDrn(VB(t)),_isVeh=t=>isVeh(VB(t)),_isNav=t=>isNav(VB(t)),_isTank=t=>isTank(VB(t));
const SF={A:null,D:null};let VSW='',EWC=null;
function EW(fa,fd,fn){fd=fd||fa;const ar=[fa,fd,fd,fd,fd],g=G,P=FX().pend,sv=g?g.fac:P&&P(),pc=EWC;if(g)g.fac=ar;else if(P)P(ar);EWC=[fa,fd];try{return withFac(fa,fn)}finally{EWC=pc;if(g)g.fac=sv;else if(P)P(sv)}}
function withV(t,fn){const v=RU_VO[t];if(!v)return fn(t);const b=v.base,s=UT[b],p=VSW;UT[b]=v;VSW=t;try{return fn(b)}finally{UT[b]=s;VSW=p}}
const inF=(f,fn)=>withFac(f||FC(),fn);
function inS(f,fn){const a=SF.A,d=SF.D;SF.A=SF.D=f;try{return EW(f,f,fn)}finally{SF.A=a;SF.D=d}}
function inP(fa,fd,fn){const a=SF.A,d=SF.D;SF.A=fa;SF.D=fd;try{return EW(fa,fd,fn)}finally{SF.A=a;SF.D=d}}
function ctxRun(c,fn){const a=SF.A,d=SF.D;SF.A=c[0];SF.D=c[1];try{return c[2]?EW(c[2][0],c[2][1],fn):fn()}finally{SF.A=a;SF.D=d}}
const ctxNow=()=>[SF.A,SF.D,EWC&&EWC.slice()];
const EV=(u,fn)=>withFac(u.fac||FC(),()=>u.rv?withV(u.rv,fn):fn());
const hpOf=(k,t,f)=>k==='u'&&RU_VO[t]?RU_VO[t].hp:inF(f,()=>D_(k,t).hp);
const facOf=()=>{try{if(G&&G.fac&&inGame())return G.fac[0]==='ru'?'ru':'nato';return FX().my?FX().my():'nato'}catch(e){return 'nato'}};
/* gestionnaires d'événements : exécutés dans le camp de la vue qui les a posés */
function wrapH(r){const c=ctxNow();for(const e of r.querySelectorAll('*'))for(const p of ['onclick','onchange','oninput']){const f=e[p];if(f&&!f.__w){const w=function(ev){return ctxRun(c,()=>f.call(this,ev))};w.__w=1;e[p]=w}}}

/* ---------- règles de tir : les vraies fonctions du jeu, sur des entités fictives ---------- */
function foeTeam(){for(let t=1;t<5;t++)if(foe(0,t))return t;return 1}
const fake=(k,t,team)=>{const v=k==='u'&&RU_VO[t],d=v||D_(k,t);return {k,type:v?v.base:t,rv:v?t:(VSW&&RU_VAR[VSW].base===t?VSW:undefined),fac:FC(),team,x:0,y:0,tx:0,ty:0,w:d.w||1,h:d.h||1,hp:d.hp,mhp:d.hp,r:d.r||10,prog:1,parked:false,cargo:[],a:0,ta:0,order:null,path:null,mv:0,ak:1}};
const flies=(k,t)=>k==='u'&&flying(fake('u',t,1));
/* comportement au combat de chaque type (les autres unités ne combattent pas) */
const BEH0=t=>_isNav(t)?(t==='frigate'?'gun':t==='destroyer'?'dst':t==='carrier'?'cv':t==='sub'?'sub':null):t==='jet'?'jet':t==='bomber'?'bomb':t==='heli'||t==='tb2'?'air':t==='drone'||t==='fpv'?'kam':t==='idrone'?'icpt':t==='mlrs'?'mlrs':t==='caesar'?'caesar':t==='icbm'?'icbm':
  t==='laser'?'laser':t==='jammer'?'jam':t==='kodiak'?'kod':t==='swarm'?'swarm':t==='fpvop'?'op':UT[t]&&UT[t].dmg>0&&UT[t].rng?'gun':null;
const BEH=t=>{const v=RU_VO[t]||(VSW&&RU_VAR[VSW].base===t?RU_VO[VSW]:null);if(v&&!(v.dmg>1))return null;t=VB(t);if(t==='apc')return UT.apc&&UT.apc.dmg>0?'gun':null;if(t==='b52')return 'b52';return BEH0(t)};
const BBEH=t=>t==='ciws'?'ciws':t==='apdlab'?'apd':BT[t]&&BT[t].dmg>0&&BT[t].rng?'tur':null;
const hides=t=>(t=VB(t),t==='seal'||t==='bomber'||t==='sub');
const RM={};
/* le type at peut-il toucher le type dt (sans tenir compte de la furtivité) ? */
function canT(ak,at,dk,dt){
  if(ak==='u'&&RU_VO[at])return withV(at,b=>canT(ak,b,dk,dt));if(dk==='u')dt=VB(dt);
  const key=FC()+VSW+ak+at+dk+dt;if(RM.t!==G){for(const k in RM)delete RM[k];RM.t=G}if(RM[key]!==undefined)return RM[key];
  const F=foeTeam(),b=ak==='b'?BBEH(at):BEH(at),dr=dk==='u'&&_isDrn(dt),fl=flies(dk,dt);let r;
  if(!b)r=false;
  else if(dk==='u'&&dt==='sub'&&!['frigate','destroyer','sub'].includes(at))r=false;
  else if(b==='dst')r=true;
  else if(b==='cv')r=dk==='u'&&(fl||dr);
  else if(b==='sub')r=dk==='u'&&_isNav(dt)||!fl&&!dr;
  else if(b==='icpt')r=dr||(dk==='u'&&dt==='tb2');
  else if(b==='kam'||b==='swarm'||b==='op')r=!dr&&!fl;
  else if(b==='jam')r=dk==='u'&&(dt==='drone'||dt==='idrone');
  else if(b==='apd')r=dk==='u'&&(dt==='drone'||dt==='tb2');
  else if(b==='bomb'||b==='b52')r=!fl;
  else{const e=fake(dk,dt,F);e.rev=1e15;r=canHit(fake(ak,at,0),e)}
  return RM[key]=!!r;
}
/* attaque possible en duel : une unité furtive qui ne peut pas riposter ne se montre jamais */
const canDuel=(at,dk,dt)=>inF(SF.A,()=>canT('u',at,dk,dt))&&!(dk==='u'&&hides(dt)&&(VB(dt)==='bomber'||VB(dt)==='sub'&&VB(at)!=='sub'||!inF(SF.D,()=>canT('u',dt,'u',at))));
function mulOf(s,k,t){t=VB(t);return k==='b'?(s.mulB??1):(_isInf(t)||t==='drone'?(s.mulI??1):(flies('u',t)?(s.mulJ??1):(s.mulV??1)))}
/* dégâts d'un coup de at sur dt (null : arme de zone ou effet spécial) */
/* v285 : antiaérien russe (Kub) = salves de 3 missiles, mêmes chiffres que le jeu (window.__v283) */
const KUBQ=()=>(window.__v283&&window.__v283.KUB)||{n:3,gap:.22,rl:5,dmg:160,sp:600};
function hitDmg(ak,at,dk,dt,c4){
  if(ak==='u'&&RU_VO[at])return withV(at,b=>hitDmg(ak,b,dk,dt,c4));if(dk==='u')dt=VB(dt);
  const D=D_(ak,at),b=ak==='b'?BBEH(at):BEH(at);
  if(ak==='u'&&at==='aa'&&FC()==='ru')return flies(dk,dt)?Math.max(KUBQ().dmg,Math.ceil((D_(dk,dt).hp||300)/3)+1):_isDrn(dt)?KUBQ().dmg:null;
  if(b==='jet')return D.dmg*(dk==='b'?JET_MULB:1);
  if(b==='kam')return D.dmg*(dk==='b'?DRONE_BLD:_isInf(dt)?DRONE_INF:1)*(c4?2:1);
  if(b==='icpt')return D.dmg*(_isDrn(dt)?1:dt==='tb2'?IDR_TB:IDR_AIR);
  if(b==='dst')return flies(dk,dt)||dk==='u'&&_isDrn(dt)?BT.ciws.dmg*mulOf(BT.ciws,dk,dt):null;
  if(b==='cv')return dk==='u'&&_isDrn(dt)?BT.ciws.dmg*mulOf(BT.ciws,dk,dt):D.dmg*mulOf(D,dk,dt);
  if(b==='sub')return dk==='u'&&_isNav(dt)?TOR_DMG:null;
  if(b==='laser')return LASER_DMG;
  if(b==='gun'||b==='air'||b==='tur'||b==='ciws')return D.dmg*mulOf(D,dk,dt);
  return null;
}
const isCons=t=>['kam','icpt'].includes(BEH(t));
/* toutes les cibles qui existent vraiment dans la partie */
function targets(){
  const u=new Set(),b=['hq','bunker','wall','gate'];
  for(const k in BT)for(const t of BT[k].makes||[])if(UT[t]&&!UT[t].item&&UT[t].sp&&(UT[t].lv||1)<=8)u.add(t);
  for(const l in LVB)for(const t of LVB[l])if(BT[t]&&!b.includes(t))b.push(t);
  const L=[...u].map(t=>['u',t]).concat(b.filter(t=>BT[t]).map(t=>['b',t]));
  const g=([k,t])=>k==='u'&&_isNav(t)?'nav':k==='u'&&(_isDrn(t)||flies('u',t))?'air':k==='b'?(BBEH(t)||t==='bunker'||t==='wall'||t==='gate'?'def':'bld'):_isInf(t)?'inf':'veh';
  const o={inf:[],veh:[],air:[],nav:[],def:[],bld:[]};for(const x of L)o[g(x)].push(x);
  for(const k in o)o[k].sort((p,q)=>(D_(...p).cost||0)-(D_(...q).cost||0));
  return o;
}
/* ---------- simulation du duel : mêmes formules que le jeu (updUnit, updAir, updJet, updBomber, updDrone, updArty, updCaesar, updBld…) ---------- */
const turnA=(u,key,ang,rate,dt)=>{const d=wrapA(ang-u[key]);u[key]+=clamp(d,-rate*dt,rate*dt);return Math.abs(d)};
const jetAim=(u,tg)=>{const d=dist(u.x,u.y,tg.x,tg.y);return d<JET_RNG&&d>JET_MIN&&Math.abs(wrapA(Math.atan2(tg.y-u.y,tg.x-u.x)-u.a))<JET_ANG};
function jetGo(u,tx,ty,sp,dt){u.a+=clamp(wrapA(Math.atan2(ty-u.y,tx-u.x)-u.a),-2.5*dt,2.5*dt);u.x+=Math.cos(u.a)*sp*dt;u.y+=Math.sin(u.a)*sp*dt}
function mkSim(at,nA,dk,dtp,nD,o){
  o=o||{};const fA=SF.A||FC(),fD=SF.D||FC(),atK=at,dtK=dtp,DA=inF(fA,()=>D_('u',atK)),DD=inF(fD,()=>D_(dk,dtK)),ba=inF(fA,()=>BEH(atK)),bd=inF(fD,()=>dk==='b'?BBEH(dtK):BEH(dtK));at=VB(at);if(dk==='u')dtp=VB(dtp);const c4=o.c4?2:1,F=foeTeam();
  let sd=(o.seed||1)*7919+13;const rn=()=>{sd=(sd+0x6D2B79F5)|0;let t=Math.imul(sd^sd>>>15,1|sd);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296},rr=(a,b)=>a+rn()*(b-a);
  const arm=inF(fD,()=>canT(dk,dtK,'u',atK)),rngOf=(k,t)=>{const b=k==='b'?BBEH(t):BEH(t);return b==='jet'?JET_RNG:b==='jam'?JAM_R:b==='apd'?APD_R:b==='kam'||b==='icpt'||b==='bomb'?0:b==='swarm'?SW_FIRE:b==='kod'?170:b==='dst'?UT.caesar.rng:b==='sub'?TOR_R:D_(k,t).rng||0};
  const rA=inF(fA,()=>withV(atK,()=>rngOf('u',at))),rD=arm?inF(fD,()=>withV(dk==='u'?dtK:'',()=>rngOf(dk,dtp))):0,hw=dk==='b'?DD.w*TS/2:0;
  const ground=['gun','op'].includes(ba),far=ba==='icbm'||ba==='sub'&&!(dk==='u'&&_isNav(dtp))?1300:['mlrs','caesar','dst'].includes(ba)?Math.max(rA*.8,Math.min(rA*.97,rD+60)):ba==='swarm'?SW_FIRE*.95:Math.max(rA,rD)+(ba==='jet'?150:ground?90:ba==='kam'||ba==='icpt'||ba==='bomb'||ba==='b52'?260:90);
  const X0=-(far+hw);
  const S={t:0,A:[],D:[],B:[],M:[],C:[],X:[],Z:[],arm,X0,rA,rD,shots:0,hits:0,t0:null,tk:null,lost:0,lastPass:1,killPass:1,done:false,win:false,used:0,at,dk,dtp};
  const add=(L,k,t,tm,x,y,side,ex)=>{const u={...fake(k,t,tm),id:1000+Math.floor(Math.abs(y))+S.A.length*7+S.D.length*13,x,y,hx:x,hy:y,side,cd:0,sc:.1,a:side?Math.PI:0,ta:side?Math.PI:0,rl:0,dep:0,er:0,bc:0,atm:0,...ex};u.ga=u.a;if(k==='b'){u.tx=x/TS-u.w/2;u.ty=y/TS-u.h/2}L.push(u);return u};
  const spA=ba==='jet'||ba==='bomb'||ba==='b52'?44:_isInf(at)?18:(DA.r||10)*2+8;
  inF(fA,()=>{for(let i=0;i<nA;i++){const row=Math.floor(i/5),c=i%5,m=Math.min(5,nA-row*5);add(S.A,'u',atK,0,X0-(ba==='jet'?(i%2)*18:row*spA*1.3),(ba==='jet'?i-(nA-1)/2:c-(m-1)/2)*spA,0,{ammo:at==='jet'?DA.missiles:0,fl:0,pass:1,st:at==='fpvop'?FPV_STOCK:0,ld:at==='swarm'?DA.cap:0,jst:'out'})}});
  const gap=dk==='b'?dtp==='gate'?TS*3+10:DD.h*TS+(dtp==='wall'?0:22):_isInf(dtp)?22:Math.max(34,(DD.r||10)*2+10);
  inF(fD,()=>{for(let i=0;i<nD;i++)add(S.D,dk,dtK,F,0,(i-(nD-1)/2)*gap,1,{heat:0,spin:0,oh:0,sc:.1+i*.05,st:0,ld:dtp==='swarm'?DD.cap:0,abm:ABM_N,ammo:4});});
  const live=L=>L.filter(e=>e.hp>0),opp=u=>u.side?S.A:S.D,hid=e=>hides(e.type)&&e.k==='u'&&!(e.rev>S.t);
  const can=(u,e)=>e.hp>0&&(!hid(e)||e.type==='sub'&&u.type==='sub')&&canT(u.k,u.type,e.k,e.type);
  const dT=(u,e)=>e.k==='b'?Math.hypot(Math.max(e.tx*TS-u.x,0,u.x-(e.tx+e.w)*TS),Math.max(e.ty*TS-u.y,0,u.y-(e.ty+e.h)*TS)):Math.max(0,dist(u.x,u.y,e.x,e.y)-e.r);
  const near=(u,R,any)=>{let b=null,q=1e9;for(const e of opp(u)){if(e.hp<=0||!any&&!can(u,e))continue;const d=e.k==='b'?dT(u,e):dist(u.x,u.y,e.x,e.y);if(d<=R&&d<q){q=d;b=e}}return b};
  const first=u=>{if(!u.side){S.shots++;if(S.t0==null)S.t0=S.t}else if(S.td0==null)S.td0=S.t};
  const die=e=>{e.hp=0;S.X.push({x:e.x,y:e.y,t:S.t,r:e.k==='b'?64:_isInf(e.type)?14:_isDrn(e.type)?12:36});
    if(e.side){if(!live(S.D).length&&!S.win){S.win=true;S.tk=S.t-(S.t0??S.t);S.used=S.shots;S.lostW=S.lost}}else if(!e.sub){S.lost++;if(S.tl==null)S.tl=S.t-(S.td0??S.t)}};
  const hurt=(e,d,src,bul)=>{if(e.hp<=0)return;e.hp-=d;if(!src||!src.side)S.hits++;if(e.hp<=0)die(e);else if(bul&&src&&e.k==='u'&&!e.tg&&e.side&&UT[e.type].dmg>0&&!_isDrn(e.type)&&e.type!=='jet'&&can(e,src)){e.tg=src;e.auto=1}};
  const shot=(u,tg,dmg,sp,k)=>{first(u);u.lf=S.t;if(u.type==='seal')u.rev=S.t+SEAL_REV;S.B.push({x:u.x+Math.cos(u.k==='b'||!_isTank(u.type)?u.a:u.ta)*11,y:u.y+Math.sin(u.k==='b'||!_isTank(u.type)?u.a:u.ta)*11,tg,dmg,sp,k,src:u})};
  const miss=(u,x,y,kind,H,dur)=>{first(u);S.M.push({x0:u.x,y0:u.y,x1:x,y1:y,t:0,dur,R:H.R,dU:H.dU,dB:H.dB,h:H.h||60,kind,src:u})};
  const step2=(u,x,y,sp,dt)=>{const inf=_isInf(u.type),d=dist(u.x,u.y,x,y);if(d<3)return true;const da=wrapA(Math.atan2(y-u.y,x-u.x)-u.a),tr=(inf?14:3.4)*dt;u.a+=clamp(da,-tr,tr);const mv=Math.min(d,sp*(!inf&&Math.abs(da)>1.1?.15:1)*dt);u.x+=Math.cos(u.a)*mv;u.y+=Math.sin(u.a)*mv;if(_isTank(u.type))u.ta=u.a;u.mv=1;return false};
  const aStep=(u,x,y,dt)=>{const dx=x-u.x,dy=y-u.y,d=Math.hypot(dx,dy);if(d<6)return true;u.a+=clamp(wrapA(Math.atan2(dy,dx)-u.a),-3*dt,3*dt);const st=Math.min(d,UT[u.type].sp*Math.min(1,.3+d/90)*dt);u.x+=dx/d*st;u.y+=dy/d*st;return false};
  const spawn=(u,t,tg,n,q0,tot)=>{const L=u.side?S.D:S.A;for(let i=0;i<n;i++){const d={...fake('u',t,u.team),id:2000+L.length,x:u.x+rr(-8,8),y:u.y+rr(-8,8),side:u.side,cd:0,sc:0,sub:1,tg,a:u.a,op:t==='fpv'?u:null};if(tot){const j=q0+i,an=j/tot*6.283+u.a;d.lt0=S.t+.25+j*.09;d.x=u.x+Math.cos(an)*4;d.y=u.y+Math.sin(an)*4;d.spx=Math.cos(an);d.spy=Math.sin(an)}L.push(d);S.subs=(S.subs||0)+1}};
  const ACT={
    gun(u,dt){const D=UT[u.type];u.mv=0;
      if(u.type==='seal'&&u.cd>0)u.cd+=dt*(1-Math.max(0,Math.ceil(u.hp/(u.mhp/SEAL_N)-1e-6))/SEAL_N);
      if(u.type==='ifv'){u.atm-=dt;const e=u.tg;if(u.atm<=0&&e&&e.hp>0&&e.k==='u'&&_isVeh(e.type)&&dist(u.x,u.y,e.x,e.y)<=IFV_RNG){shot(u,e,IFV_DMG,SPD.jav,'jav');u.atm=IFV_CD}}
      if(u.tg&&(u.tg.hp<=0||hid(u.tg)))u.tg=null;
      if(!u.tg){if(!u.side){u.tg=near(u,1e9);if(!u.tg){const e=near(u,1e9,1);if(e)step2(u,e.x,e.y,D.sp,dt);return}}
        else{if(u.back){if(step2(u,u.hx,u.hy,D.sp,dt))u.back=0;return}if(u.sc<=0){u.sc=.3;u.tg=near(u,D.rng+25);if(!u.tg&&u.type==='jav'){const v=near(u,JAV_D.rng+25);if(v&&flies(v.k,v.type))u.tg=v}u.auto=1}if(!u.tg)return}}
      const e=u.tg;
      if(u.side){if(flies('u',e.type)&&dT(u,e)>D.rng*1.5){u.tg=null;return}if(dist(u.x,u.y,u.hx,u.hy)>230){u.tg=null;u.back=1;return}}
      if(dT(u,e)>(u.type==='jav'&&flies(e.k,e.type)?JAV_D.rng:D.rng)){step2(u,e.x,e.y,D.sp,dt);return}
      const key=_isTank(u.type)?'ta':'a',q=turnA(u,key,Math.atan2(e.y-u.y,e.x-u.x),_isTank(u.type)?(u.type==='htank'?2.4:4):14,dt);
      if(u.cd<=0&&q<.22){if(u.type==='aa'&&FC()==='ru'){const K=KUBQ();if(!(u.kbn>0))u.kbn=K.n;shot(u,e,hitDmg('u','aa',e.k,e.type),K.sp,'patriot');S.B[S.B.length-1].kub=1;u.kbn--;u.cd=u.kbn>0?K.gap:K.rl}else{shot(u,e,D.dmg*mulOf(D,e.k,e.type),SPD[u.type]||680,u.type);u.cd=D.cd/(u.type==='frigate'?3:1)}}},
    op(u,dt){if(u.side)return ACT.gun(u,dt);u.st2=(u.st2||0)+dt;if(u.st<FPV_STOCK&&u.st2>=FPV_REG){u.st2=0;u.st++}
      const e=near(u,1e9);if(e&&u.st>0&&dist(u.x,u.y,e.x,e.y)<UT.fpv.teth){const n=Math.ceil(e.hp/(hitDmg('u','fpv',e.k,e.type)*c4)-1e-9),on=S.A.filter(d=>d.sub&&d.hp>0&&d.tg===e).length;if(on<n){u.st--;if(u.st===FPV_STOCK-1)u.st2=0;spawn(u,'fpv',e,1)}}},
    air(u,dt){const D=UT[u.type];
      if(u.tg&&!can(u,u.tg))u.tg=null;
      if(!u.tg){if(!u.side)u.tg=near(u,1e9);else{if(u.back){if(aStep(u,u.hx,u.hy,dt))u.back=0;return}
        if(u.type==='tb2'){u.a+=.55*dt;u.x+=Math.cos(u.a)*D.sp*.5*dt;u.y+=Math.sin(u.a)*D.sp*.5*dt}
        if(u.sc<=0){u.sc=.3;u.tg=near(u,D.rng+40);if(u.tg){u.hx=u.x;u.hy=u.y}}}if(!u.tg)return}
      const e=u.tg;if(u.side&&dist(u.x,u.y,u.hx,u.hy)>320){u.tg=null;u.back=1;return}
      if(dT(u,e)>D.rng*.85)aStep(u,e.x,e.y,dt);
      if(dT(u,e)<=D.rng){const q=Math.abs(wrapA(Math.atan2(e.y-u.y,e.x-u.x)-u.a));turnA(u,'a',Math.atan2(e.y-u.y,e.x-u.x),3.5,dt);if(u.cd<=0&&q<.3){shot(u,e,D.dmg*mulOf(D,e.k,e.type),680,'heli');u.cd=D.cd;u.sd=!u.sd}}},
    jet(u,dt){const D=UT.jet;if(u.side){/* cible en vol : elle tourne au-dessus de son point, comme en survol */const an=Math.atan2(u.y-u.hy,u.x-u.hx)+.75;jetGo(u,u.hx+Math.cos(an)*110,u.hy+Math.sin(an)*110,D.sp,dt);return}
      u.fl+=dt;if(!u.tg||u.tg.hp<=0)u.tg=near(u,1e9);
      if(u.ammo<=0||!u.tg||u.fl>=FLT){u.ret=1;jetGo(u,X0-900,u.hy,D.sp,dt);return}
      const e=u.tg;jetGo(u,e.x,e.y,D.sp,dt);
      const bk=Math.abs(wrapA(Math.atan2(e.y-u.y,e.x-u.x)-u.a))>Math.PI/2;if(bk&&!u.bk&&u.sh)u.pass++;u.bk=bk;
      if(u.cd<=0&&jetAim(u,e)){first(u);S.B.push({x:u.x+Math.cos(u.a)*8,y:u.y+Math.sin(u.a)*8,tg:e,dmg:hitDmg('u','jet',e.k,e.type),sp:JET_MSP,k:'missile',src:u,ps:u.pass});u.ammo--;u.cd=JET_CD;u.sh=1}},
    bomb(u,dt){const D=UT.bomber;if(u.side){return}
      let tx,ty;const e=u.tg&&u.tg.hp>0?u.tg:u.tg=near(u,1e9);
      if(u.drop||!e){u.ret=1;tx=X0-900;ty=u.hy}else{tx=e.x;ty=e.y;const d=dist(u.x,u.y,tx,ty),da=Math.abs(wrapA(Math.atan2(ty-u.y,tx-u.x)-u.a));
        if(d<70||(d<170&&da>1.3)){u.drop=1;u.rev=S.t+BOMB_REV;for(let i=0;i<B2_N;i++)miss(u,tx+rr(-30,30),ty+rr(-30,30),'bomb',{R:B2_R,dU:B2_DU,dB:B2_DB,h:30},.75+i*.18)}}
      u.a+=clamp(wrapA(Math.atan2(ty-u.y,tx-u.x)-u.a),-1.6*dt,1.6*dt);u.x+=Math.cos(u.a)*D.sp*dt;u.y+=Math.sin(u.a)*D.sp*dt},
    b52(u,dt){const D=UT.b52;if(u.side)return;let tx,ty;const e=u.tg&&u.tg.hp>0?u.tg:u.tg=near(u,1e9);
      if(u.drop||!e){u.ret=1;tx=X0-900;ty=u.hy}else{tx=e.x;ty=e.y;if(dist(u.x,u.y,tx,ty)<230){u.drop=1;const N=FC()==='ru'?24:30,ca=Math.cos(u.a),sa=Math.sin(u.a);for(let i=0;i<N;i++){const q=i/(N-1)*400-200;miss(u,tx+ca*q,ty+sa*q,'bomb',{R:HEAVY.shell.R,dU:B52_DU,dB:B52_DB,h:90},1.3+i*.04)}}}
      u.a+=clamp(wrapA(Math.atan2(ty-u.y,tx-u.x)-u.a),-B52_TURN*dt,B52_TURN*dt);u.x+=Math.cos(u.a)*D.sp*dt;u.y+=Math.sin(u.a)*D.sp*dt},
    kam(u,dt){const D=UT[u.type];if(u.lt0!=null){const ag=S.t-u.lt0;if(ag<.35)return;if(ag<1.3){const k=(1.3-ag)*70*dt;u.x+=u.spx*k;u.y+=u.spy*k}}if(u.op&&u.op.hp<=0){die(u);return}
      if(u.tg&&(u.tg.hp<=0||hid(u.tg)))u.tg=null;
      if(!u.tg){if(u.side&&!u.sub){u.dsc=(u.dsc||0)-dt;if(u.dsc<=0){u.dsc=.15;u.tg=near(u,DRN_DEF_R)}}else{let b=null,q=1e9;for(const e of opp(u)){if(!can(u,e))continue;const busy=S.A.concat(S.D).filter(d=>d!==u&&d.side===u.side&&d.tg===e&&d.hp>0&&BEH(d.type)==='kam').length,s=dT(u,e)+busy*90;if(s<q){q=s;b=e}}u.tg=b}if(!u.tg)return}
      const e=u.tg,tx=e.k==='b'?clamp(u.x,e.tx*TS,(e.tx+e.w)*TS):e.x,ty=e.k==='b'?clamp(u.y,e.ty*TS,(e.ty+e.h)*TS):e.y,dx=tx-u.x,dy=ty-u.y,d=Math.hypot(dx,dy),st=D.sp*dt;u.a=Math.atan2(dy,dx);
      if(d<=st+8){first(u);S.X.push({x:u.x,y:u.y,t:S.t,r:26});for(const q of opp(u)){if(q.hp<=0||q.k==='u'&&(flies('u',q.type)))continue;const dd=dT(u,q);const inf=q.k==='u'&&_isInf(q.type);if(dd<=D.area*(inf?DRONE_INF_AREA:1))hurt(q,D.dmg*(q.k==='b'?DRONE_BLD:inf?DRONE_INF:1)*(u.side?1:c4),u)}u.boom=1;die(u);return}
      u.x+=dx/d*st;u.y+=dy/d*st},
    icpt(u,dt){const D=UT.idrone;if(u.tg&&u.tg.hp<=0)u.tg=null;
      if(!u.tg&&u.sc<=0){u.sc=.2;let b=null,q=1e9;for(const e of opp(u)){if(!can(u,e))continue;const dr=_isDrn(e.type),sl=['tb2','heli','chinook'].includes(e.type),d=dist(u.x,u.y,e.x,e.y);if(u.side&&(!dr&&!sl||d>(dr?560:380)))continue;const s=d+(u.side||S.A.length>S.D.length?0:0)+S.A.concat(S.D).filter(x=>x!==u&&x.side===u.side&&x.hp>0&&x.tg===e).length*(dr?400:120);if(s<q){q=s;b=e}}u.tg=b}
      const e=u.tg;if(!e){u.ph=(u.ph||0)+1.6*dt;const tx=u.hx+Math.cos(u.ph)*22,ty=u.hy+Math.sin(u.ph)*22,d=dist(u.x,u.y,tx,ty)||.01,st=Math.min(d,D.sp*.35*dt);u.a=Math.atan2(ty-u.y,tx-u.x);u.x+=(tx-u.x)/d*st;u.y+=(ty-u.y)/d*st;return}
      const dx=e.x-u.x,dy=e.y-u.y,d=Math.hypot(dx,dy)||.01;u.a=Math.atan2(dy,dx);
      if(d<12){first(u);S.X.push({x:u.x,y:u.y,t:S.t,r:14});hurt(e,hitDmg('u','idrone','u',e.type),u);u.boom=1;die(u);return}
      const st=Math.min(d,D.sp*dt);u.x+=dx/d*st;u.y+=dy/d*st},
    mlrs(u,dt){const D=UT.mlrs;u.rl=Math.max(0,u.rl-dt);const fi=u.sv>0,want=fi?Math.atan2(u.sy-u.y,u.sx-u.x):u.a+Math.PI;
      if(u.mel==null){u.mel=0;u.ta=u.a+Math.PI}if(!fi&&u.mel<=0)u.ta=u.a+Math.PI;else turnA(u,'ta',want,RK.trav,dt);
      const q=Math.abs(wrapA(want-u.ta));u.mel=clamp(u.mel+((fi&&q<.6)?dt/1.3:fi?0:-dt/1.8),0,1);u.rk=fi?u.sv:u.rl<=0?RK.N:0;
      if(fi&&q<.07&&u.mel>=.98){u.svt-=dt;if(u.svt<=0){u.svt=RK_CD;u.sv--;const x=u.sx+rr(-RK_SP,RK_SP),y=u.sy+rr(-RK_SP,RK_SP);miss(u,x,y,'mlrs',HEAVY.mlrs,clamp(dist(u.x,u.y,x,y)/HEAVY.mlrs.sp,1.3,3.8))}}
      if(fi||u.rl>0)return;const e=near(u,u.side?D.rng:1e9);if(!e)return;
      if(dist(u.x,u.y,e.x,e.y)>D.rng){step2(u,e.x,e.y,D.sp,dt);return}u.sv=RK.N;u.svt=0;u.sx=e.x;u.sy=e.y;u.rl=D.rl},
    caesar(u,dt){const D=UT.caesar;u.rl=Math.max(0,u.rl-dt);const e=near(u,u.side?Math.min(D.rng,D.sight):1e9);if(!e)return;const d=dist(u.x,u.y,e.x,e.y);
      if(d>D.rng){u.dep=Math.max(0,u.dep-dt/2);if(!u.dep)step2(u,e.x,e.y,D.sp,dt);u.ga=u.a;return}
      const q=turnA(u,'ga',Math.atan2(e.y-u.y,e.x-u.x),1.2,dt);if(u.dep<1){u.dep=Math.min(1,u.dep+dt/CAE_UP);return}if(u.rl>0||q>.15)return;
      const sp=d/D.rng*55,x=e.x+rr(-sp,sp),y=e.y+rr(-sp,sp);u.rl=D.cd;miss(u,x,y,'shell',HEAVY.shell,clamp(d/HEAVY.shell.sp,1.1,3.2))},
    icbm(u,dt){const D=UT.icbm;u.rl=Math.max(0,u.rl-dt);if(u.side)return;const e=near(u,1e9);if(!e||u.rl>0){u.er=Math.max(0,u.er-dt/4);return}const d=dist(u.x,u.y,e.x,e.y);
      turnA(u,'a',Math.atan2(e.y-u.y,e.x-u.x),1.4,dt);if(u.er<1){u.er=Math.min(1,u.er+dt/ICBM_UP);return}const q=BMQ('icbm');if(FC()==='ru'){u.rl=D.rl}else{u.icn=(u.icn||0)+1;if(u.icn>=2){u.icn=0;u.rl=D.rl}else u.rl=ICBM_2ND}const cx=Math.cos(u.a)*26,cy=Math.sin(u.a)*26;miss({...u,x:u.x-cx,y:u.y-cy,src:u},e.x,e.y,'icbm',{R:q.R,dU:q.dU,dB:q.dB,h:140},clamp((d+26)/330,4,13))},
    laser(u,dt){const D=UT.laser;u.lc=(u.lc||0)-dt;const e=near(u,1e9);if(!e)return;const d=dist(u.x,u.y,e.x,e.y);if(d>D.rng){if(!u.side)step2(u,e.x,e.y,D.sp,dt);return}if(u.lc>0)return;u.lc=LASER_CD;first(u);u.ta=Math.atan2(e.y-u.y,e.x-u.x);S.Z.push({x:u.x,y:u.y,x1:e.x,y1:e.y,t:S.t});hurt(e,LASER_DMG,u)},
    jam(u,dt){u.jt=(u.jt||0)-dt;const e=near(u,1e9);if(!u.side&&e&&dist(u.x,u.y,e.x,e.y)>=JAM_R)step2(u,e.x,e.y,UT.jammer.sp,dt);if(u.jt>0)return;u.jt=.25;for(const d of opp(u))if(d.hp>0&&canT('u','jammer','u',d.type)&&dist(d.x,d.y,u.x,u.y)<JAM_R){first(u);S.hits++;die(d)}},
    kod(u,dt){if(u.side)return;u.mg=(u.mg||0)-dt;let m=null,ms=1e9;for(const e of opp(u)){if(e.hp<=0||e.k!=='u'||flies('u',e.type)||_isDrn(e.type))continue;const d=dist(u.x,u.y,e.x,e.y);if(d>KOD_MG.rng)continue;const sc=d-(e.type==='jav'?1000:_isInf(e.type)?500:0);if(sc<ms){ms=sc;m=e}}if(m){u.ta=Math.atan2(m.y-u.y,m.x-u.x);if(u.mg<=0){u.mg=KOD_MG.cd;shot(u,m,KOD_MG.dmg*(_isInf(m.type)?KOD_MG.mulI:KOD_MG.mulV),680,'ugv')}}let e=null,bd=1e9;for(const q of opp(u))if(q.hp>0&&q.k==='b'){const d=dT(u,q);if(d<bd){bd=d;e=q}}if(!e){u.arm=Math.max(0,(u.arm||0)-dt);u.ah=0;const t=near(u,1e9);if(t&&dist(u.x,u.y,t.x,t.y)>KOD_MG.rng*.85)step2(u,t.x,t.y,UT.kodiak.sp,dt);return}if(bd>KOD_REACH){u.arm=Math.max(0,(u.arm||0)-dt);u.ah=0;step2(u,e.x,e.y,UT.kodiak.sp,dt);return}const cx=clamp(u.x,e.tx*TS,(e.tx+e.w)*TS),cy=clamp(u.y,e.ty*TS,(e.ty+e.h)*TS);u.arx=clamp(Math.hypot(cx-u.x,cy-u.y)+6,16,50);if(turnA(u,'a',Math.atan2(cy-u.y,cx-u.x),2,dt)>.3){u.ah=0;return}if(!((u.arm||0)>=1)){u.arm=Math.min(1,(u.arm||0)+dt/KOD_DEP);u.ast=.5;return}u.ah=1;const p0=u.ast==null?.5:u.ast,p=p0+dt/KOD_HCD;if(p0<KOD_IMP&&p>=KOD_IMP){first(u);hurt(e,KOD_HIT*(e.type==='wall'||e.type==='gate'?KOD_HIT_W:1),u);S.X.push({x:cx,y:cy,t:S.t,r:10})}u.ast=p%1},
    swarm(u,dt){if(u.side||!u.ld)return;const e=near(u,1e9);if(!e)return;if(dT(u,e)>=SW_FIRE){step2(u,e.x,e.y,UT.swarm.sp,dt);return}
      let left=u.ld;for(const q of live(S.D)){if(left<=0)break;const n=Math.max(1,Math.min(left,Math.ceil(q.hp/(UT.drone.dmg*c4*(q.k==='b'?DRONE_BLD:1)))-S.A.filter(d=>d.sub&&d.hp>0&&d.tg===q).length));spawn(u,'drone',q,n,u.ld-left,u.ld);left-=n}if(left>0)spawn(u,'drone',e,left,u.ld-left,u.ld);u.ld=0},
    dst(u,dt){const C=UT.caesar,M=UT.mlrs,W=BT.ciws;u.rl=Math.max(0,u.rl-dt);u.arl=Math.max(0,(u.arl||0)-dt);u.gc=(u.gc||0)-dt;
      if(u.sv>0){u.svt-=dt;if(u.svt<=0){u.svt=RK_CD;u.sv--;const x=u.sx+rr(-RK_SP,RK_SP),y=u.sy+rr(-RK_SP,RK_SP);miss(u,x,y,'mlrs',HEAVY.mlrs,clamp(dist(u.x,u.y,x,y)/HEAVY.mlrs.sp,1.3,3.8))}}
      let a=null,ad=1e9;for(const e of opp(u)){if(!can(u,e)||!(flies(e.k,e.type)||e.k==='u'&&_isDrn(e.type)))continue;const d=dT(u,e);if(d<ad){ad=d;a=e}}
      if(a&&ad<=W.rng&&u.gc<=0){shot(u,a,W.dmg*mulOf(W,a.k,a.type),SPD.aa,'aa');u.gc=W.cd/2}
      let e=null,bd=1e9;for(const q of opp(u)){if(!can(u,q)||flies(q.k,q.type)||q.k==='u'&&_isDrn(q.type))continue;const d=dT(u,q);if(d<bd){bd=d;e=q}}
      if(!e){if(a&&!u.side&&ad>W.rng*.85){step2(u,a.x,a.y,UT.destroyer.sp,dt);u.g1=u.a}return}if(u.side&&bd>C.rng)return;
      if(bd>C.rng*.96){step2(u,e.x,e.y,UT.destroyer.sp,dt);u.g1=u.a;return}
      const q=turnA(u,'ga',Math.atan2(e.y-u.y,e.x-u.x),1.4,dt);u.g1=u.ga;
      if(u.arl<=0&&q<.15){const d=dist(u.x,u.y,e.x,e.y),sp=d/C.rng*55;u.arl=C.cd;u.fl=G.t;miss(u,e.x+rr(-sp,sp),e.y+rr(-sp,sp),'shell',HEAVY.shell,clamp(d/HEAVY.shell.sp,1.1,3.2))}
      if(bd<=M.rng&&u.rl<=0&&!(u.sv>0)){u.sv=DST_RK;u.svt=0;u.sx=e.x;u.sy=e.y;u.rl=M.rl}},
    cv(u,dt){const P=UT.carrier,W=BT.ciws;u.gc=(u.gc||0)-dt;
      let e=null,bd=1e9;for(const q of opp(u)){if(!can(u,q))continue;const d=dT(u,q);if(d<bd){bd=d;e=q}}
      if(!e)return;if(!u.side&&bd>Math.min(P.rng,W.rng)*.9)step2(u,e.x,e.y,P.sp,dt);
      if(!(e.k==='u'&&_isDrn(e.type))&&bd<=P.rng&&u.cd<=0){shot(u,e,P.dmg*mulOf(P,e.k,e.type),SPD.patriot,'patriot');u.cd=P.cd}
      if(bd<=W.rng&&u.gc<=0){shot(u,e,W.dmg*mulOf(W,e.k,e.type),SPD.aa,'aa');u.gc=W.cd/2}},
    sub(u,dt){if(u.side)return;u.trl=Math.max(0,(u.trl||0)-dt);u.brl=Math.max(0,(u.brl||0)-dt);if(u.tq==null)u.tq=TOR_N;if(u.tq<=0&&u.trl<=0)u.tq=TOR_N;
      let e=null,bd=1e9;for(const q of opp(u)){if(!can(u,q))continue;const d=dT(u,q);if(d<bd){bd=d;e=q}}
      if(!e)return;
      if(e.k==='u'&&_isNav(e.type)){if(bd>TOR_R*.95){step2(u,e.x,e.y,UT.sub.sp,dt);return}
        if(u.tq>0&&u.cd<=0){shot(u,e,TOR_DMG,TOR_SP,'torp');u.tq--;u.cd=.7;u.rev=S.t+SUB_VIS;if(u.tq<=0)u.trl=TOR_RL*(window.ffRuK?ffRuK(u.team,'torRl'):1)}}
      else if(u.brl<=0){const d=dist(u.x,u.y,e.x,e.y);u.brl=SUB_BRL;u.rev=S.t+SUB_VIS;miss(u,e.x,e.y,'icbm',{R:MN_R,dU:SUB_DU,dB:MN_DB*HPK,h:140},clamp(d/330,4,13))}},
    tur(b,dt){const D=BT[b.type];if(!b.tg||b.tg.hp<=0||b.sc<=0){b.sc=.3;b.tg=near(b,D.rng)}const e=b.tg;if(!e||dT(b,e)>D.rng||!can(b,e)){b.tg=null;return}
      const q=turnA(b,'a',Math.atan2(e.y-b.y,e.x-b.x),b.type==='patriot'?7:6,dt);if(b.cd<=0&&q<.25){shot(b,e,D.dmg*mulOf(D,'u',e.type),SPD[b.type]||680,b.type);b.cd=D.cd}},
    ciws(b,dt){const D=BT.ciws,cool=()=>{b.heat=Math.max(0,b.heat-dt*1.6);b.spin=Math.max(0,b.spin-dt*1.2)};
      if(b.oh>S.t){b.heat=Math.max(0,b.heat-dt*CIWS_MAX/CIWS_COOL);b.spin=Math.max(0,b.spin-dt*1.2);return}
      if(b.sc<=0){b.sc=.2;b.tg=near(b,D.rng)}const e=b.tg;if(!e||!can(b,e)||dT(b,e)>D.rng){b.tg=null;cool();return}
      const q=turnA(b,'a',Math.atan2(e.y-b.y,e.x-b.x),9,dt);b.spin=Math.min(1,b.spin+dt*5);
      if(q<.3&&b.spin>.5){b.heat+=dt;if(b.cd<=0){const ms=_isDrn(e.type)&&rn()>CIWS_KAMI;shot(b,ms?{hp:0,k:'u',r:0,x:e.x+rr(-35,35),y:e.y+rr(-35,35)}:e,D.dmg*mulOf(D,'u',e.type),SPD.aa,'aa');b.cd=D.cd}if(b.heat>=CIWS_MAX)b.oh=S.t+CIWS_COOL}},
    apd(b,dt){b.jt=(b.jt||0)-dt;if(b.jt>0)return;b.jt=.25;for(const u of opp(b)){if(u.hp<=0||!canT('b','apdlab','u',u.type))continue;if(dist(b.x,b.y,u.x,u.y)>=APD_R){u.jam=Math.max(0,(u.jam||0)-.25);continue}if(S.td0==null)S.td0=S.t;u.jam=(u.jam||0)+.25;if(u.jam>=(u.type==='drone'?.5:3))die(u)}}
  };
  S.step=dt=>{
    if(S.done)return;S.t+=dt;
    for(const L of [S.A,S.D])inF(L===S.A?fA:fD,()=>{for(let i=0;i<L.length;i++){const u=L[i];if(u.hp<=0)continue;u.cd-=dt;u.sc-=dt;EV(u,()=>{const b=u.k==='b'?BBEH(u.type):BEH(u.type);if(b)ACT[b](u,dt)})}})
    for(let i=S.B.length-1;i>=0;i--){const b=S.B[i],e=b.tg;let x=e.x,y=e.y;
      if(e.k==='b'){x=clamp(b.x,e.tx*TS,(e.tx+e.w)*TS);y=clamp(b.y,e.ty*TS,(e.ty+e.h)*TS)}
      const dx=x-b.x,dy=y-b.y,d=Math.hypot(dx,dy)||.01,st=b.sp*dt;b.a=Math.atan2(dy,dx);
      if(d<=st+3&&e.hp>0&&e.k==='u'&&VB(e.type)==='jet'&&['missile','patriot','jav','heli'].includes(b.k)){const F=(window.__v259&&window.__v259.FLR)||{q:3,imm:3};
        let fl=e.flS!=null&&S.t<e.flS+F.imm;if(!fl&&(e.flq??F.q)>0){e.flq=(e.flq??F.q)-1;e.flS=S.t;fl=true;(S.FL||(S.FL=[])).push({x:e.x,y:e.y,a:e.a||0,t:S.t})}
        if(fl){S.B.splice(i,1);S.X.push({x:b.x+rr(-26,26),y:b.y+rr(-26,26),t:S.t,r:16});S.dec=(S.dec||0)+1;continue}}
      if(d<=st+3){S.B.splice(i,1);if(e.hp>0){const big=['missile','patriot','jav','tank','htank','turret'].includes(b.k);S.X.push({x:b.x,y:b.y,t:S.t,r:big?18:5});const w=S.win;hurt(e,b.dmg,b.src,1);if(e.hp<=0&&b.ps)S.killPass=Math.max(S.killPass,b.ps)}}
      else{b.x+=dx/d*st;b.y+=dy/d*st}}
    for(let i=S.M.length-1;i>=0;i--){const m=S.M[i];m.t+=dt;
      if(m.kind==='icbm'&&m.t>.6&&!m.int){const p=m.t/m.dur,gx=m.x0+(m.x1-m.x0)*p,gy=m.y0+(m.y1-m.y0)*p;for(const b of S.D)if(b.hp>0&&b.k==='b'&&b.type==='patriot'&&b.abm>0&&(dist(b.x,b.y,gx,gy)<ABM_R||dist(b.x,b.y,m.x1,m.y1)<ABM_R&&dist(b.x,b.y,gx,gy)<ABM_R*2.2)){const n=Math.min(b.abm,2);b.abm-=n;m.hn=(m.hn||0)+n;if(m.hn>=2){m.int=S.t+1.4;break}}}
      if(m.int&&S.t>m.int){S.M.splice(i,1);S.icpt=(S.icpt||0)+1;const p=m.t/m.dur;S.X.push({x:m.x0+(m.x1-m.x0)*p,y:m.y0+(m.y1-m.y0)*p-m.h*4*p*(1-p)*.3,t:S.t,r:60});continue}
      if(m.t<m.dur)continue;S.M.splice(i,1);S.X.push({x:m.x1,y:m.y1,t:S.t,r:m.R*(m.R>100?.8:.7)});
      for(const e of opp(m.src).slice()){if(e.hp<=0||e.k==='u'&&flies('u',e.type))continue;const d=dT({x:m.x1,y:m.y1},e);if(d<=m.R)hurt(e,(e.k==='b'?m.dB:m.dU)*(1-d/m.R*.65),m.src)}}
    for(let i=S.C.length-1;i>=0;i--){const c=S.C[i];c.t+=dt;if(c.t<1.1)continue;S.C.splice(i,1);for(let k=0;k<=8;k++)S.X.push({x:c.x0+(c.x1-c.x0)*k/8,y:c.y0+(c.y1-c.y0)*k/8,t:S.t+k*.04,r:26});
      for(const e of S.D.slice()){if(e.hp<=0)continue;if(e.k==='b'){let h=0;for(let k=0;k<=10&&!h;k++)if(dT({x:c.x0+(c.x1-c.x0)*k/10,y:c.y0+(c.y1-c.y0)*k/10},e)<26)h=1;if(h)hurt(e,e.type==='wall'||e.type==='gate'?KOD_W:e.type==='turret'?KOD_T:e.type==='bunker'?KOD_BK:KOD_B,c.src)}
        else if(!flies('u',e.type)&&!_isDrn(e.type)&&segDist(c,e.x,e.y)<40)hurt(e,KOD_U,c.src)}}
    const up=live(S.A),main=up.filter(u=>!u.sub),busy=S.B.length||S.M.length||S.C.length;
    const spent=main.every(u=>u.ret||isCons(at)&&0||at==='swarm'&&!u.ld)&&!up.some(u=>u.sub);
    if(S.win?(!busy&&(!S.arm||main.every(u=>!u.ret||u.x<-(rD+60)))||S.t>S.t0+S.tk+12):!up.length&&!busy||spent&&!busy&&main.every(u=>!u.ret||!S.arm||u.x<-(rD+60))||S.t>(o.cap||240)){S.done=true;S.tEnd=S.t;if(!S.win)S.used=S.shots}
  };
  return S;
}
/* v200 : mer sous les navires (duels, démos) */
function seaFill(g,x0,y0,x1,y1,sh){if(x1<=x0)return;g.fillStyle='#1f4a58';g.fillRect(x0,y0,x1-x0,y1-y0);
  g.strokeStyle='rgba(180,220,230,.12)';g.lineWidth=1.2;for(let y=Math.floor(y0/26)*26;y<y1;y+=26){const o=(Math.round(y/26)&1)*35;for(let x=Math.floor(x0/70)*70;x<x1;x+=70){const a=x+o;if(a<x0||a+18>x1)continue;g.beginPath();g.moveTo(a,y);g.quadraticCurveTo(a+9,y-3,a+18,y);g.stroke()}}
  if(sh){const xs=sh>0?x1:x0;g.fillStyle='#b9a77a';g.fillRect(sh>0?xs:xs-8,y0,8,y1-y0);g.fillStyle='rgba(225,242,246,.4)';g.fillRect(sh>0?xs-3:xs,y0,3,y1-y0)}}
function seaUnder(g,f,S){const na=_isNav(S.at),nd=S.dk==='u'&&_isNav(S.dtp);if(!na&&!nd)return;
  let xa=f.x0,xb=f.x0+f.vw,sh=0;if(na&&!nd){xb=-Math.max(S.rA*.5,(S.dk==='b'?BT[S.dtp].w*TS/2:20)+30);sh=1}else if(nd&&!na){xa=-(NVS[S.dtp].L/2+40);sh=-1}
  seaFill(g,xa,f.y0,xb,f.y0+f.vh,sh)}
const RND=['mlrs','caesar','bomber','destroyer','sub'];
function solve1(at,nA,k,t,nD,o){const s=mkSim(at,nA,k,t,nD,o),dt=1/60;let n=0;while(!s.done&&n++<16000)s.step(dt);return s}
let MEMO={sig:''};
function memo(){const now=performance.now();if(!VSW&&now-(MEMO.at||-1e9)>500){const f=()=>JSON.stringify([Object.values(UT).map(d=>[d.hp,d.sp,d.dmg,d.cd,d.rng,d.cost,d.tg,d.cap,d.missiles,d.area]),Object.values(BT).map(d=>[d.hp,d.dmg,d.cd,d.rng,d.cost]),HEAVY]);const sig=inF('nato',f)+inF('ru',f);if(MEMO.sig!==sig)MEMO={sig,m:{}};MEMO.at=now}const c=FC()+'|'+(SF.A||'')+'|'+(SF.D||'')+'|'+VSW;return MEMO.m[c]||(MEMO.m[c]={})}
/* armes imprécises : 5 tirages, on garde le résultat du milieu */
function duel(at,nA,k,t,nD,c4){const m=memo(),q=[at,nA,k,t,nD,c4?1:0].join('|');if(m[q])return m[q];
  if(!RND.includes(at)&&!(k==='u'&&RND.includes(t))&&!(k==='b'&&t==='ciws'&&_isDrn(at)))return m[q]=solve1(at,nA,k,t,nD,{c4});
  const L=[1,2,3,4,5].map(seed=>{const s=solve1(at,nA,k,t,nD,{c4,seed});s.seed=seed;return s}).sort((a,b)=>(b.win-a.win)||(a.win?a.tk-b.tk:a.hits-b.hits));return m[q]=L[2]}
function need(at,k,t,nD,c4,test){for(let n=1;n<=10;n++){const s=duel(at,n,k,t,nD,c4);if(s.win&&(!test||test(s)))return n}return 0}
/* coups qu'il faut pour abattre une cible, et durée sous ce feu */
function shootDown(ak,at,dk,dt){
  if(ak==='u'&&RU_VO[at])return withV(at,b=>shootDown(ak,b,dk,dt));const hp0=hpOf(dk,dt,SF.D);if(dk==='u')dt=VB(dt);
  const b=ak==='b'?BBEH(at):BEH(at),D=D_(ak,at),hp=hp0;if(!canT(ak,at,dk,dt))return null;
  if(b==='jam')return {n:1,t:.25,sp:1};if(b==='apd')return {n:1,t:dt==='drone'?.5:3,sp:1};
  const m=hitDmg(ak,at,dk,dt);if(m==null)return null;const n=Math.ceil(hp/m-1e-9),cd=b==='jet'?JET_CD:b==='laser'?LASER_CD:D.cd||0;
  return {n:b==='ciws'&&_isDrn(dt)?Math.ceil(n/CIWS_KAMI):n,t:(n-1)*Math.max(cd,1/60)*(b==='ciws'&&_isDrn(dt)?1/CIWS_KAMI:1)};
}
/* points forts et faibles : calculés par duels 1 contre 1, jamais écrits à la main */
function matchups(x){
  const m=memo(),q='mu'+x;if(m[q])return m[q];const fA=SF.A||FC(),fD=SF.D||FC(),g=inF(fD,targets),su=[],sb=[],wk=[],no=[],cost=UT[x].cost||1,at=!!BEH(x);
  const LS=(a,b)=>_isNav(a)!==_isNav(b)&&!(flies('u',a)||_isDrn(a)||flies('u',b)||_isDrn(b))&&!['mlrs','caesar','icbm'].includes(_isNav(a)?VB(b):VB(a));
  const rv=fn=>inP(fD,fA,fn);
  for(const c in g)for(const [k,t] of g[c]){if(k==='u'&&LS(x,t))continue;
    const D=inF(fD,()=>D_(k,t)),bt=inF(fD,()=>k==='b'?BBEH(t):BEH(t)),ct=inF(fD,()=>k==='u'&&isCons(t));
    if(at){if(!canDuel(x,k,t))no.push([k,t,c]);else{const s=duel(x,1,k,t,1);const paid=isCons(x)?cost:s.lost*cost;if(s.win&&s.tk<=45&&paid<=(D.cost||0)*(isCons(x)?1:0)){(k==='b'?sb:su).push([k,t,s,Math.min(D.cost||0,1500)/(s.tk+4)*(bt?1.8:1)])}}}
    if(k==='b'){const z=rv(()=>shootDown('b',t,'u',x));if(z&&VB(x)!=='bomber')wk.push([k,t,z.t,z,(D.cost+300)*(z.t+2)*.4])}
    else if(!(t===x&&fA===fD)&&bt&&D.cost<=cost*12+600&&rv(()=>canDuel(t,'u',x))){const s=rv(()=>duel(t,1,'u',x,1)),paid=ct||s.lost?D.cost:0;if(s.win&&!(s.lost&&!ct))wk.push([k,t,s.tk,s,(D.cost+300)*(s.tk+2)*(paid>cost?4:1)])
      else if(ct){const n=rv(()=>need(t,'u',x,1));if(n&&n*D.cost<=cost)wk.push([k,t,0,s,(n*D.cost+300)*2,n])}}
  }
  su.sort((a,b)=>b[3]-a[3]);sb.sort((a,b)=>b[3]-a[3]);wk.sort((a,b)=>a[4]-b[4]);
  return m[q]={strong:su.slice(0,6).concat(sb.slice(0,su.length?3:6)),weak:wk.slice(0,9),no};
}
/* ---------- textes : un seul objet par unité. r = rôle, c = ordres [titre, geste tactile, geste PC ou null], l = limites, d = démo ---------- */
const n1=v=>nf(v,1),tc=px=>cs(px);
const ATK=[['Attaquer','Attack'],['Touchez l’unité, puis l’ennemi.','Tap the unit, then the enemy.'],['Clic gauche sur l’unité, clic droit sur l’ennemi.','Left-click the unit, right-click the enemy.']];
const ADV=[['Avancer en tirant','Advance while firing'],['Bouton Attaque (épées), puis touchez la destination.','Attack button (swords), then tap the destination.'],['Touche A, puis clic sur la destination.','A key, then click the destination.']];
const HLD=[['Tenir la position','Hold position'],['Bouton Défense (bouclier) : elle tire sans poursuivre.','Defense button (shield): it fires without chasing.'],['Touche H : elle tire sans poursuivre.','H key: it fires without chasing.']];
const GAR=[['Occuper un bâtiment','Occupy a building'],['Touchez un immeuble de la ville ou un bunker : plus de portée, et à l’abri.','Tap a city building or a bunker: more range, and under cover.'],null];
const STR=[['Frapper une zone','Strike an area'],['Bouton Frappe, puis touchez la zone, même sans la voir.','Strike button, then tap the area, even out of sight.'],['Bouton Frappe, puis clic sur la zone, même sans la voir.','Strike button, then click the area, even out of sight.']];
const PAT=[['Patrouiller','Patrol'],['Bouton Patrouille, puis touchez un point : aller-retour en attaquant.','Patrol button, then tap a point: back and forth, attacking.'],['Bouton Patrouille, puis clic sur un point.','Patrol button, then click a point.']];
const AREP=[['Réparer','Repair'],['Bouton Réparation : retour à l’aéroport.','Repair button: back to the airport.'],null];
const GRG=[['Réparer','Repair'],['Bouton Garage : il rejoint un garage de réparation.','Garage button: it goes to a repair garage.'],null];
const NOAIR=['Ne peut pas viser un appareil en vol ni un drone.','Cannot target flying aircraft or drones.'],NOARM=['N’a aucune arme : à protéger.','Has no weapon: protect it.'];
const hk=t=>hackDur({type:t});
/* réserve de camions PC (v357), lue en direct */
const PCV=()=>window.__v357||{PC_RES:3,PC_PRIX:[2500,5000,10000],PC_NIV:[2,3,4]};
const PCTX=()=>{const V=PCV(),f=L=>L.length<2?L.join(''):L.slice(0,-1).join(', ')+T(' puis ',' then ')+L[L.length-1],p=f(V.PC_PRIX.map(v=>nf(v))),n=f(V.PC_NIV);return [`${V.PC_RES} par joueur pour toute la partie, un seul en production à la fois : ${p} crédits, aux niveaux ${n}.`,`${V.PC_RES} per player for the whole game, one in production at a time: ${p} credits, at levels ${n}.`]};
const ENC_U={
rifle:{r:['Le soldat de base : bon marché, à produire en nombre.','The basic soldier: cheap, built in numbers.'],c:[ATK,ADV,GAR],d:[3,'u','rifle',2],
  l:()=>[NOAIR,[`Peu efficace contre le blindage : ${n1(hitDmg('u','rifle','u','htank'))} dégâts par tir sur un véhicule.`,`Weak against armor: ${n1(hitDmg('u','rifle','u','htank'))} damage per shot on a vehicle.`]]},
jav:{r:['Le tueur de blindés à pied, qui touche aussi les appareils en vol.','The tank killer on foot, who also hits flying aircraft.'],c:[ATK,ADV,GAR],d:[2,'u','htank',1],
  l:()=>[[`Tire plus loin sur l’aviation : ${cs(JAV_D.rng)} cases, contre ${cs(UT.jav.rng)} sur une cible au sol.`,`Shoots farther at aircraft: ${cs(JAV_D.rng)} tiles, against ${cs(UT.jav.rng)} for ground targets.`],[`Un seul tir toutes les ${sec(UT.jav.cd)}.`,`Only one shot every ${sec(UT.jav.cd)}.`],[`Presque inutile contre l’infanterie : ${n1(hitDmg('u','jav','u','rifle'))} dégâts.`,`Almost useless against infantry: ${n1(hitDmg('u','jav','u','rifle'))} damage.`],['Ne peut pas viser les drones.','Cannot target drones.']]},
snip:{r:['Abat un fantassin d’une balle, de très loin.','Takes down a foot soldier with one bullet, from very far away.'],c:[ATK,HLD,GAR],d:[1,'u','rifle',3],
  l:()=>[NOAIR,[`Inutile contre les véhicules et les bâtiments : ${nf(hitDmg('u','snip','u','htank'))} et ${nf(hitDmg('u','snip','b','barracks'))} dégâts.`,`Useless against vehicles and buildings: ${nf(hitDmg('u','snip','u','htank'))} and ${nf(hitDmg('u','snip','b','barracks'))} damage.`],[`Très fragile : ${nf(UT.snip.hp)} PV.`,`Very fragile: ${nf(UT.snip.hp)} HP.`]]},
seal:{r:['Cinq soldats d’élite invisibles tant qu’ils ne tirent pas.','Five elite soldiers, invisible until they fire.'],d:[1,'u','rifle',5],
  c:[ATK,[['Prendre un bâtiment occupé','Storm an occupied building'],['Touchez un bâtiment ennemi occupé : assaut à l’intérieur.','Tap an enemy-occupied building: assault inside.'],null],[['Descendre en corde','Rope down'],['À bord d’un Chinook, touchez le bâtiment visé.','Aboard a Chinook, tap the target building.'],null]],
  l:()=>[NOAIR,[`Repérés pendant ${sec(SEAL_REV)} après chaque tir.`,`Visible for ${sec(SEAL_REV)} after each shot.`],['Chaque soldat perdu ralentit le tir du groupe.','Each soldier lost slows the group’s fire.'],[`Portée courte : ${tc(UT.seal.rng)} cases.`,`Short range: ${tc(UT.seal.rng)} tiles.`]]},
fpvop:{r:['Lance des drones guidés par fibre, impossibles à brouiller.','Launches fiber-guided drones that cannot be jammed.'],d:[1,'u','htank',1],
  c:[[['Lancer un drone','Launch a drone'],['Bouton Lancer FPV, puis touchez la cible.','Launch FPV button, then tap the target.'],['Bouton Lancer FPV, puis clic droit sur la cible.','Launch FPV button, then right-click the target.']],GAR],
  l:()=>[[`${FPV_STOCK} drones en réserve, puis un nouveau toutes les ${sec(FPV_REG)}.`,`${FPV_STOCK} drones in stock, then a new one every ${sec(FPV_REG)}.`],['S’il meurt, ses drones en vol sont perdus.','If he dies, his drones in flight are lost.'],[`Le câble s’arrête à ${tc(UT.fpv.teth)} cases de lui.`,`The cable ends ${tc(UT.fpv.teth)} tiles away from him.`]]},
medic:{r:['Soigne les soldats, un à la fois.','Heals soldiers, one at a time.'],d:'heal',
  c:[[['Soigner','Heal'],['Il soigne seul les blessés proches. Touchez un soldat pour le lui désigner.','He heals nearby wounded by himself. Tap a soldier to send him there.'],null],[['Suivre le groupe','Follow the group'],['Envoyé avec des combattants, il reste en retrait derrière eux.','Sent along with fighters, he stays behind them.'],null]],
  l:()=>[NOARM,['Ne soigne pas les véhicules.','Does not repair vehicles.']]},
mech:{r:['Répare les véhicules au plus près du front.','Repairs vehicles right behind the front line.'],d:'heal',
  c:[[['Réparer','Repair'],['Il répare seul le véhicule abîmé le plus proche. Touchez un véhicule pour le lui désigner.','He repairs the nearest damaged vehicle by himself. Tap a vehicle to send him there.'],null]],
  l:()=>[NOARM,['Ne répare ni les avions ni les bâtiments.','Repairs neither planes nor buildings.']]},
hacker:{r:['Vole les bâtiments ennemis sans les détruire.','Steals enemy buildings without destroying them.'],d:'hack',
  c:[[['Pirater un bâtiment','Hack a building'],['Touchez le bâtiment ennemi et laissez-le à côté jusqu’au bout.','Tap the enemy building and leave him next to it until it is done.'],['Clic droit sur le bâtiment ennemi, puis laissez-le à côté.','Right-click the enemy building, then leave him next to it.']],[['Braquer la banque','Rob the bank'],[`${BANK_HACK} hackers dans la banque de la ville rapportent ${nf(BANK_RATE)} crédits par seconde.`,`${BANK_HACK} hackers inside the city bank earn ${nf(BANK_RATE)} credits per second.`],null],[['Voler la camionnette','Steal the van'],['Touchez la camionnette de la zone industrielle.','Tap the van in the industrial zone.'],null]],
  l:()=>[NOARM,['Au niveau 5, il agit à une distance deux fois plus grande.','At level 5, he works from twice the distance.'],[`Plus le bâtiment est cher, plus c’est long : caserne ${sec(hk('barracks'))}, poste de commandement ${sec(hk('hq'))}, lanceur nucléaire ${sec(hk('nlaunch'))}.`,`The pricier the building, the longer it takes: barracks ${sec(hk('barracks'))}, command post ${sec(hk('hq'))}, nuclear launcher ${sec(hk('nlaunch'))}.`],['Ne pirate ni les murs ni les bâtiments de la ville.','Cannot hack walls or city buildings.']]},
tank:{r:['Le véhicule de combat à tout faire, dès le niveau 1.','The all-round fighting vehicle, available from level 1.'],c:[ATK,ADV,HLD,GRG],d:[2,'u','htank',1],l:()=>[NOAIR,['Un seul char perd contre une tourelle : venez à plusieurs.','A single tank loses to a turret: bring several.']]},
htank:{r:['Lent mais très solide, il ouvre la voie aux autres.','Slow but very tough, it leads the way for the others.'],c:[ATK,ADV,HLD,GRG],d:[1,'u','htank',2],l:()=>[NOAIR,[`Lent : ${n1(UT.htank.sp/TS)} case par seconde.`,`Slow: ${n1(UT.htank.sp/TS)} tile per second.`],[`Un tir toutes les ${sec(UT.htank.cd)} : débordé par le nombre.`,`One shot every ${sec(UT.htank.cd)}: overwhelmed by numbers.`]]},
tech:{r:['Pick-up armé, rapide et bon marché : sa mitrailleuse tourne seule et tire en roulant, au sol, en l’air et sur les drones.','A cheap, fast armed pickup: its machine gun turns by itself and fires on the move, at ground, air and drones.'],d:[1,'u','rifle',3],c:[ATK,ADV,HLD,GRG],l:()=>[['Peu blindé : il perd contre un char.','Lightly armoured: it loses to a tank.'],['Faible contre les bâtiments.','Weak against buildings.']]},
ugv:{r:['Petit robot mitrailleur, qui transporte 2 mines.','Small machine-gun robot that carries 2 mines.'],d:[1,'u','rifle',2],c:[ATK,[['Poser une mine','Lay a mine'],['Bouton Poser mine : elle tombe à l’endroit où il se trouve.','Lay mine button: it drops where the robot stands.'],null],GRG],l:()=>[NOAIR,['Faible contre les véhicules et les bâtiments.','Weak against vehicles and buildings.'],['Seulement 2 mines, jamais rechargées.','Only 2 mines, never restocked.']]},
ifv:{r:['Transporte l’infanterie et se bat bien contre presque tout au sol.','Carries infantry and fights well against almost anything on the ground.'],d:[1,'u','htank',1],
  c:[ATK,[['Transporter','Carry troops'],[`Touchez-le avec des soldats sélectionnés : ${UT.ifv.cap} places, ou 1 groupe de commandos.`,`Tap it with soldiers selected: ${UT.ifv.cap} seats, or 1 commando group.`],['Soldats sélectionnés, clic droit sur le VCI.','With soldiers selected, right-click the IFV.']],[['Débarquer','Unload'],['Bouton Débarquer.','Unload button.'],null],[['Lâcher des drones','Release drones'],['Avec des kamikazes à bord : bouton Déployer drones, puis la cible.','With kamikaze drones aboard: Deploy drones button, then the target.'],null]],
  l:()=>[NOAIR,[`Son missile antichar (${nf(IFV_DMG)} dégâts) ne part que toutes les ${sec(IFV_CD)}.`,`Its anti-tank missile (${nf(IFV_DMG)} damage) only fires every ${sec(IFV_CD)}.`],['Perd en duel contre un char lourd.','Loses a duel against a heavy tank.']]},
kodiak:{r:['Démolit bâtiments, murs et portails avec son bras de pelle ; sa mitrailleuse le défend contre l’infanterie.','Demolishes buildings, walls and gates with its excavator arm; its machine gun defends it against infantry.'],d:[1,'b','wall',3],
  c:[[['Démolir','Demolish'],['Touchez un bâtiment, un mur ou un portail ennemi : il s’en approche, déploie son bras et frappe.','Tap an enemy building, wall or gate: it drives up to it, deploys its arm and strikes.'],['Clic droit sur un bâtiment, un mur ou un portail ennemi.','Right-click an enemy building, wall or gate.']],[['Se défendre','Defend itself'],['Automatique : sa mitrailleuse tire sur l’infanterie proche, les Javelin d’abord, même pendant qu’il frappe.','Automatic: its machine gun fires at nearby infantry, Javelins first, even while it strikes.'],null],[['Déminer','Clear mines'],['Automatique : il neutralise les mines ennemies autour de lui.','Automatic: it disarms enemy mines around it.'],null],GRG],
  l:()=>[[`Doit être collé à sa cible : un coup de bras toutes les ${sec(KOD_HCD)}.`,`Must be right next to its target: one arm blow every ${sec(KOD_HCD)}.`],['Sa mitrailleuse ne fait presque rien aux véhicules.','Its machine gun barely hurts vehicles.'],NOAIR]},
aa:{r:['Vide le ciel autour de votre armée.','Clears the sky around your army.'],d:[1,'u','heli',1],c:[[['Protéger','Protect'],['Placez-le près de vos troupes : il tire seul sur tout appareil à portée.','Place it near your troops: it fires by itself at any aircraft in range.'],null],ADV,HLD,GRG],l:()=>[['Ne touche rien au sol.','Cannot hit anything on the ground.'],['Ne vise pas les petits drones.','Does not target small drones.']]},
gepard:{r:['Canon antiaérien sur chenilles : il vide le ciel autour de votre armée.','Tracked anti-aircraft gun: it clears the sky around your army.'],d:[1,'u','tb2',1],c:[[['Protéger','Protect'],['Placez-le près de vos troupes : il tire seul sur tout appareil à portée.','Place it near your troops: it fires by itself at any aircraft in range.'],null],ADV,HLD,GRG],l:()=>[['Ne touche rien au sol.','Cannot hit anything on the ground.'],['Ne vise pas les petits drones, sauf les leurres Gerbera.','Does not target small drones, except Gerbera decoys.']]},
jammer:{r:['Coupe le signal des drones ennemis et recharge celui des vôtres.','Cuts the signal of enemy drones and restores that of yours.'],d:['drone',3,'u','jammer',1],
  c:[[['Protéger du ciel','Shield from drones'],[`Gardez-le au milieu du groupe : tout kamikaze ou intercepteur à moins de ${tc(JAM_R)} cases tombe.`,`Keep it inside the group: any kamikaze or interceptor within ${tc(JAM_R)} tiles drops.`],null],[['Recharger vos drones','Recharge your drones'],['Amenez vos drones à court de signal près de lui.','Bring your drones that ran out of signal close to it.'],null],[['L’emmener avec soi','Take it along'],['Accroché à un hélicoptère ou à bord d’un transport de troupes, il reste actif.','Slung under a helicopter or aboard a troop transport, it stays active.'],null],GRG],
  l:()=>[NOARM,['Sans effet sur le TB2.','No effect on the TB2.']]},
laser:{r:['Le meilleur rempart contre les nuées de drones.','The best shield against drone swarms.'],d:[1,'u','drone',5],c:[[['Protéger une zone','Guard an area'],['Placez-le : il tire seul, sans munitions.','Place it: it fires by itself, no ammunition needed.'],null],GRG],l:()=>[['Ne détruit que les petits drones : kamikazes, intercepteurs et leurres.','Only destroys small drones: kamikazes, interceptors and decoys.'],[`Consomme ${LASER_PW} ⚡ : il s’éteint si l’énergie manque.`,`Uses ${LASER_PW} ⚡: it shuts down when power runs short.`]]},
swarm:{r:['Un camion qui lâche 8 drones d’un coup.','A truck that releases 8 drones at once.'],d:[1,'u','htank',3],
  c:[[['Lâcher les drones','Release the drones'],['Touchez la cible : les drones partent et se répartissent.','Tap the target: the drones take off and split up.'],['Clic droit sur la cible : les drones partent et se répartissent.','Right-click the target: the drones take off and split up.']],[['Choisir la charge','Choose the load'],['À l’usine d’armement, avant production : kamikazes ou intercepteurs.','At the armaments factory, before building: kamikazes or interceptors.'],null],[['Se camoufler','Disguise'],['Niveau 5, bouton Camoufler : il passe pour un camion civil.','Level 5, Disguise button: it looks like a civilian truck.'],null],[['Recharger','Refill'],[`Bouton Recharger, ${usd(UT.drone.cost)} par drone.`,`Refill button, ${usd(UT.drone.cost)} per drone.`],null]],
  l:()=>[['Désarmé une fois vidé.','Unarmed once empty.'],['Ses drones sont arrêtés par les brouilleurs, le laser et les intercepteurs.','Its drones are stopped by jammers, lasers and interceptors.']]},
mlrs:{r:['Arrose une zone de 12 roquettes, de très loin.','Blankets an area with 12 rockets from very far away.'],d:[1,'u','rifle',5],c:[STR,ATK,GRG],l:()=>[['Imprécis : les roquettes tombent autour du point visé.','Inaccurate: the rockets land around the aim point.'],[`${sec(UT.mlrs.rl)} de recharge après chaque salve.`,`${sec(UT.mlrs.rl)} of reloading after each salvo.`],['Sans défense de près.','Defenseless up close.']]},
caesar:{r:['Un canon qui frappe à très longue portée, coup après coup.','A gun that hits at very long range, shot after shot.'],d:[1,'u','htank',1],c:[STR,ATK,GRG],l:()=>[[`Doit se déployer ${sec(CAE_UP)} avant de tirer, et se replier pour bouger.`,`Must deploy for ${sec(CAE_UP)} before firing, and pack up to move.`],['Tout seul, il ne tire que sur ce que vous voyez.','By itself, it only fires at what you can see.'],['Plus la cible est loin, moins il est précis.','The farther the target, the less accurate it is.']]},
icbm:{r:()=>[`Lance deux missiles balistiques, à ${cs(UT.icbm.rng)} cases au plus.`,`Launches two ballistic missiles, up to ${cs(UT.icbm.rng)} tiles away.`],d:[1,'b','barracks',1],c:[STR,[['Deux cibles','Two targets'],['Bouton Frappe : le premier toucher donne la cible 1, le second la cible 2. Attaquer directement un ennemi envoie les deux missiles dessus.','Strike button: the first tap sets target 1, the second sets target 2. Attacking an enemy directly sends both missiles at it.'],null],[['Le transporter','Carry it'],['Sélectionnez le lanceur, touchez un hélicoptère de transport : il en faut deux, le second vient seul.','Select the launcher, tap a transport helicopter: it takes two, the second one comes by itself.'],null],GRG],l:()=>[[`Interceptable : 2 tirs de Patriot suffisent, et chaque Patriot en a ${ABM_N}.`,`Can be intercepted: 2 Patriot shots are enough, and each Patriot has ${ABM_N}.`],[`${sec(UT.icbm.rl)} de recharge.`,`${sec(UT.icbm.rl)} of reloading.`],[`Très lent : ${n1(UT.icbm.sp/TS)} case par seconde.`,`Very slow: ${n1(UT.icbm.sp/TS)} tile per second.`]]},
harv:{r:['Votre revenu : elle ramasse le minerai et le livre au PC.','Your income: it collects ore and delivers it to the command post.'],d:'harv',
  c:[[['Choisir un gisement','Choose a field'],['Touchez le gisement. Ensuite elle fait les trajets toute seule.','Tap the field. Then it drives back and forth by itself.'],['Clic droit sur le gisement.','Right-click the field.']],[['Rapporter plus','Earn more'],[`L’argent vaut ${n1(VAL.ag)} fois l’or, le cobalt ${n1(VAL.co)} fois. L’uranium sert aux bombes.`,`Silver is worth ${n1(VAL.ag)} times gold, cobalt ${n1(VAL.co)} times. Uranium is for bombs.`],null],GRG],
  l:()=>[NOARM,['Plus le PC est loin du gisement, moins elle rapporte.','The farther the command post, the less it earns.']]},
doz:{r:['Construit tous vos bâtiments.','Builds all your buildings.'],d:'doz',
  c:[[['Construire','Build'],['Sélectionnez-le, choisissez un bâtiment et posez-le : il y va.','Select it, choose a building and place it: it goes there.'],null],[['Aider un chantier','Help a site'],['Touchez un chantier. Plusieurs bulldozers vont plus vite.','Tap a construction site. Several bulldozers work faster.'],['Clic sur un chantier. Plusieurs bulldozers vont plus vite.','Click a construction site. Several bulldozers work faster.']],[['Déblayer','Clear rubble'],['Touchez des décombres.','Tap rubble.'],null],GRG],
  l:()=>[NOARM,['Sans bulldozer, les chantiers restent en attente.','Without a bulldozer, construction sites stay idle.']]},
rep:{r:['Répare vos bâtiments endommagés.','Repairs your damaged buildings.'],d:'rep',c:[[['Réparer','Repair'],['Bouton Réparer, puis touchez un bâtiment. Il s’occupe aussi seul de ceux qui sont proches.','Repair button, then tap a building. It also handles nearby ones by itself.'],null],GRG],l:()=>[NOARM,['Ne répare ni les véhicules ni les soldats.','Repairs neither vehicles nor soldiers.']]},
ambulance:{r:['Soigne jusqu’à 6 soldats en même temps.','Heals up to 6 soldiers at once.'],d:'heal',c:[[['Soigner','Heal'],['Elle soigne seule les blessés autour d’elle. Touchez un soldat pour l’y envoyer.','It heals the wounded around it by itself. Tap a soldier to send it there.'],null],GRG],l:()=>[NOARM,['Ne répare pas les véhicules.','Does not repair vehicles.']]},
mcv:{r:['Un poste de commandement sur roues, pour fonder une nouvelle base.','A command post on wheels, to found a new base.'],d:'mcv',c:[[['Déployer','Deploy'],['Bouton Déployer, sur un terrain dégagé.','Deploy button, on open ground.'],null],GRG],l:()=>[NOARM,PCTX(),['Sans PC ni camion PC, la partie est perdue.','Without a command post or command truck, the game is lost.']]},
tgev:{r:['Une camionnette volée, à transformer en voiture piégée.','A stolen van you can turn into a car bomb.'],d:'van',sp:1,how:['Se vole avec un hacker dans la zone industrielle','Stolen with a hacker in the industrial zone'],
  c:[[['La piéger','Rig it'],[`Bouton Voiture piégée : ${sec(VAN_UP)} d’atelier à l’usine d’armement lourd.`,`Car bomb button: ${sec(VAN_UP)} in the heavy armaments factory.`],null],[['La faire exploser','Detonate'],['Bouton d’explosion, une fois arrivée.','Detonate button, once it has arrived.'],null]],
  l:()=>[[`L’explosion touche tout à ${tc(NB_R)} cases, vos unités comprises.`,`The blast hits everything within ${tc(NB_R)} tiles, including your own units.`],['Les défenses l’ignorent, mais un joueur attentif peut la détruire ou la voler.','Defenses ignore it, but an attentive player can destroy or steal it.']]},
jet:{r:()=>[`Frappe éclair : ${UT.jet.missiles} missiles, puis ${sec(RLD)} au sol.`,`Lightning strike: ${UT.jet.missiles} missiles, then ${sec(RLD)} on the ground.`],d:'jet',
  c:[ATK,PAT,[['Survoler une zone','Circle an area'],['Touchez le sol : il tourne au-dessus du point et révèle la carte.','Tap the ground: it circles over the point and reveals the map.'],['Clic droit sur le sol.','Right-click the ground.']],[['Rentrer, se réparer','Return, repair'],['Boutons Rentrer et Réparation.','Return and Repair buttons.'],null]],
  l:()=>[['En l’air, il vise chasseurs, hélicoptères, Chinook et TB2, mais ni le B2 ni les petits drones.','In the air, it targets fighters, helicopters, Chinooks and TB2s, but not the B2 or small drones.'],[`${sec(FLT)} de vol au maximum, puis retour obligatoire.`,`${sec(FLT)} of flight at most, then it has to go home.`],[`Tire ${passShots()} missiles par passage, puis fait demi-tour.`,`Fires ${passShots()} missiles per pass, then turns around.`],(()=>{const F=(window.__v259&&window.__v259.FLR)||{q:3,imm:3};return [`Leurres : visé par un missile, il lâche une salve de leurres ; pendant ${F.imm} s les missiles explosent dessus. ${F.q} salves par sortie, rechargées à l’aéroport.`,`Flares: when a missile is fired at it, it drops a salvo of flares; for ${F.imm} s missiles explode on them. ${F.q} salvos per sortie, reloaded at the airport.`]})(),['Garé, il est détruit avec son aéroport.','When parked, it is destroyed with its airport.']]},
tb2:{r:['Un drone lent qui voit très loin et tire de petits missiles.','A slow drone that sees very far and fires small missiles.'],d:[1,'u','htank',1],c:[ATK,PAT,AREP],l:()=>[NOAIR,['Le bâtiment brouilleur anti-drone l’abat en 3 s.','The anti-drone jammer building brings it down in 3 s.'],[`Lent : ${n1(UT.tb2.sp/TS)} cases par seconde, facile à toucher.`,`Slow: ${n1(UT.tb2.sp/TS)} tiles per second, easy to hit.`]]},
heli:{r:['Chasse les blindés ; 30 missiles, puis retour automatique à l’aéroport le plus proche pour se recharger.','Hunts armor; 30 missiles, then it automatically returns to the nearest airport to reload.'],d:[1,'u','htank',1],c:[ATK,PAT,HLD,AREP],l:()=>[NOAIR,['Vulnérable à toute défense antiaérienne et aux chasseurs.','Vulnerable to any anti-aircraft defense and to fighters.']]},
chinook:{r:()=>[`Transporte ${UT.chinook.cap} fantassins et un véhicule suspendu.`,`Carries ${UT.chinook.cap} foot soldiers and one slung vehicle.`],d:'chinook',
  c:[[['Embarquer','Board'],['Sélectionnez les unités, puis touchez le Chinook.','Select the units, then tap the Chinook.'],['Unités sélectionnées, clic droit sur le Chinook.','With units selected, right-click the Chinook.']],[['Débarquer','Unload'],['Bouton Débarquer : il se pose d’abord.','Unload button: it lands first.'],null],[['Armer un toit','Arm a rooftop'],['Boutons Caisse Patriot ou Pantsir et Caisse canon AA, puis touchez un immeuble occupé par vos soldats : la caisse descend au filin.','Patriot or Pantsir crate and AA gun crate buttons, then tap a building held by your soldiers: the crate is lowered by cable.'],null],[['Porter un véhicule actif','Carry a working vehicle'],['Bulldozers compris. Un brouilleur mobile accroché continue d’abattre les drones.','Bulldozers included. A slung mobile jammer keeps bringing drones down.'],null],AREP],
  l:()=>[NOARM,['Ne porte ni lance-missiles, ni moissonneuse, ni essaim. Il faut deux appareils pour un lanceur balistique mobile : si l’un est abattu, le lanceur est perdu.','Cannot carry rocket launchers, harvesters or swarms. A mobile ballistic launcher takes two helicopters: if one is shot down, the launcher is lost.'],['Abattu, il entraîne tout son chargement.','If shot down, everything aboard is lost.']]},
bomber:{r:['Invisible jusqu’au largage, il rase un bâtiment en un passage.','Invisible until it drops its bombs, it levels a building in one pass.'],d:[1,'b','factory',1],
  c:[[['Bombarder','Bomb'],['Touchez la cible ennemie.','Tap the enemy target.'],['Clic droit sur la cible ennemie.','Right-click the enemy target.']],[['Se déplacer','Move'],['Touchez le sol.','Tap the ground.'],['Clic droit sur le sol.','Right-click the ground.']],AREP],
  l:()=>[[`Un seul largage de ${B2_N} bombes par vol, puis ${sec(BOMB_RL)} de réarmement.`,`A single drop of ${B2_N} bombs per flight, then ${sec(BOMB_RL)} to rearm.`],[`Visible et vulnérable ${sec(BOMB_REV)} après le largage.`,`Visible and vulnerable for ${sec(BOMB_REV)} after the drop.`],[`${B2_MAX} au maximum par joueur.`,`${B2_MAX} per player at most.`],['Ne touche pas les appareils en vol.','Does not hit flying aircraft.']]},
drone:{r:['Une bombe volante bon marché, à lancer à plusieurs.','A cheap flying bomb, best launched in groups.'],d:[3,'u','htank',1],
  c:[[['Frapper','Strike'],['Touchez la cible : il plonge dessus.','Tap the target: it dives onto it.'],['Clic droit sur la cible : il plonge dessus.','Right-click the target: it dives onto it.']],[['Monter la garde','Stand guard'],[`En mode Défense, il fonce sur tout ennemi à moins de ${tc(DRN_DEF_R)} cases.`,`In Defense mode, it rushes any enemy within ${tc(DRN_DEF_R)} tiles.`],null],[['Exploser sur place','Detonate'],['Bouton Détoner.','Detonate button.'],null]],
  l:()=>[['Détruit à l’impact.','Destroyed on impact.'],[`Signal limité à ${tc(UT.drone.fuel)} cases de vol, rechargé par un brouilleur mobile ami.`,`Signal limited to ${tc(UT.drone.fuel)} tiles of flight, recharged by a friendly mobile jammer.`],['Neutralisé par tous les brouilleurs.','Neutralized by every jammer.']]},
idrone:{r:['Chasse tous les drones : kamikazes, intercepteurs, reconnaissance et TB2. Ne touche ni les hélicoptères ni les avions.','Hunts every kind of drone: kamikaze, interceptor, reconnaissance and TB2. Cannot hit helicopters or planes.'],d:[3,'u','tb2',1],
  c:[[['Monter la garde','Stand guard'],['Laissez-le sur place : il attaque seul les drones proches, TB2 compris.','Leave it in place: it attacks nearby drones by itself, TB2s included.'],null],[['Intercepter','Intercept'],['Touchez l’appareil visé.','Tap the target aircraft.'],['Clic droit sur l’appareil visé.','Right-click the target aircraft.']]],
  l:()=>[['Détruit à l’impact, et sans effet au sol.','Destroyed on impact, and no effect on the ground.'],[`Signal limité à ${tc(UT.idrone.fuel)} cases de vol.`,`Signal limited to ${tc(UT.idrone.fuel)} tiles of flight.`],['Neutralisé par le brouilleur mobile.','Neutralized by the mobile jammer.']]},
fpv:{r:['Un kamikaze guidé par fibre, que rien ne brouille.','A fiber-guided kamikaze drone that nothing can jam.'],d:[2,'u','htank',1],
  c:[[['Frapper','Strike'],['Touchez la cible : il plonge dessus.','Tap the target: it dives onto it.'],['Clic droit sur la cible : il plonge dessus.','Right-click the target: it dives onto it.']]],
  l:()=>[['Détruit à l’impact.','Destroyed on impact.'],[`Câble de ${tc(UT.fpv.teth)} cases depuis son point de départ.`,`Cable of ${tc(UT.fpv.teth)} tiles from its starting point.`],['Le laser, les intercepteurs et la Gatling l’arrêtent quand même.','Lasers, interceptors and the Gatling turret still stop it.']]},
lmine:{r:['Un piège posé au sol, qui explose sous l’ennemi.','A trap laid on the ground that explodes under the enemy.'],d:'mine',sp:1,
  c:[[['Poser','Lay'],['Sélectionnez l’usine d’armement, bouton Poser mine, puis touchez le terrain.','Select the armaments factory, Lay mine button, then tap the ground.'],null]],
  l:()=>[['Sans effet sur les appareils en vol et les drones.','No effect on flying aircraft and drones.'],['Le char du génie la neutralise de loin.','The engineer tank disarms it from a distance.']]},
kaa:{r:['Un canon antiaérien à installer sur le toit d’un immeuble.','An anti-aircraft gun to install on the roof of a city building.'],d:'roof',sp:1,
  c:[[['Installer','Install'],['Hélicoptère de transport sélectionné, bouton Caisse canon AA : il la prend à l’usine d’armement. Touchez ensuite un immeuble occupé par vos soldats.','With a transport helicopter selected, AA gun crate button: it picks the crate up at the armaments factory. Then tap a building held by your soldiers.'],null]],
  l:()=>[['Ne marche que si vos soldats occupent l’immeuble.','Only works while your soldiers occupy the building.'],[`Une fois posé : ${nf(BT.roofaa.hp)} PV, ${cs(BT.roofaa.rng)} cases de portée. Ne vise que ce qui vole.`,`Once installed: ${nf(BT.roofaa.hp)} HP, range of ${cs(BT.roofaa.rng)} tiles. Only targets what flies.`]]},
kpat:{r:['Une défense antiaérienne à longue portée, à installer sur le toit d’un immeuble.','A long-range anti-aircraft defense to install on the roof of a city building.'],d:'roof',sp:1,
  c:[[['Installer','Install'],['Hélicoptère de transport sélectionné, bouton Caisse Patriot (Pantsir côté russe) : il la prend à l’usine d’armement. Touchez ensuite un immeuble occupé par vos soldats.','With a transport helicopter selected, Patriot crate button (Pantsir on the Russian side): it picks the crate up at the armaments factory. Then tap a building held by your soldiers.'],null]],
  l:()=>[['Ne marche que si vos soldats occupent l’immeuble.','Only works while your soldiers occupy the building.'],['Ne vise que les appareils et les missiles balistiques.','Only targets aircraft and ballistic missiles.'],[`Une fois posé : ${nf(BT.roofpat.hp)} PV, ${cs(BT.roofpat.rng)} cases de portée.`,`Once installed: ${nf(BT.roofpat.hp)} HP, range of ${cs(BT.roofpat.rng)} tiles.`]]},
bmis:{r:['Le missile du silo : il frappe n’importe où sur la carte.','The silo’s missile: it strikes anywhere on the map.'],d:'silo',sp:1,
  c:[[['Lancer','Launch'],['Sélectionnez le silo, bouton Lancer, puis touchez la cible.','Select the silo, Launch button, then tap the target.'],null]],
  l:()=>[['Un seul missile par silo à la fois.','Only one missile per silo at a time.'],['Interceptable par 2 tirs de Patriot.','Can be intercepted by 2 Patriot shots.']]},
frigate:{r:()=>[`Rapide, avec trois canons de char lourd qui tirent ${Math.round((FRG_K-1)*100)} % plus loin, et ${NMINE_N} mines marines.`,`Fast, with three heavy-tank guns that reach ${Math.round((FRG_K-1)*100)}% farther, and ${NMINE_N} sea mines.`],d:[2,'u','frigate',1],
  c:()=>[ATK,PAT,[['Poser une mine marine','Lay a sea mine'],[`Bouton Mine marine : elle tombe à côté de la frégate, invisible pour l’ennemi, ${nf(NMINE_DMG)} dégâts.`,`Sea mine button: it drops next to the frigate, invisible to the enemy, ${nf(NMINE_DMG)} damage.`],null],[['Escorter','Escort'],['Bouton Escorter, puis touchez le navire ou l’unité à protéger : il se place à côté, le suit et attaque ce qui le menace.','Escort button, then tap the ship or unit to protect: it takes position alongside, follows it and attacks threats.'],null],[['Réparer','Repair'],['Ramenez-le près de votre port militaire : il est réparé à moins de 5 cases.','Bring it back near your naval port: it is repaired within 5 tiles.'],null]],
  l:()=>[NOAIR,['Ne voit pas un sous-marin en plongée.','Cannot see a submerged submarine.'],['Ses mines se rechargent près du port.','Its mines are restocked near the port.']]},
ntrans:{r:()=>[`Le navire le plus rapide : ${UT.ntrans.cap} fantassins et un véhicule de combat.`,`The fastest ship: ${UT.ntrans.cap} foot soldiers and one combat vehicle.`],d:'ntrans',
  c:()=>[[['Embarquer','Board'],['Amenez-le contre le rivage, sélectionnez les unités, puis touchez le transport.','Bring it against the shore, select the units, then tap the transport.'],['Contre le rivage, unités sélectionnées, clic droit sur le transport.','Against the shore, with units selected, right-click the transport.']],[['Débarquer','Unload'],['Contre un rivage, bouton Débarquer.','Against a shore, Unload button.'],null],[['Combattre depuis le pont','Fight from the deck'],['Le véhicule embarqué tire tout seul. Touchez un ennemi : le navire l’amène à portée.','The vehicle aboard fires by itself. Tap an enemy: the ship brings it within range.'],null],[['Escorter','Escort'],['Bouton Escorter, puis touchez le navire ou l’unité à protéger : il se place à côté, le suit et attaque ce qui le menace.','Escort button, then tap the ship or unit to protect: it takes position alongside, follows it and attacks threats.'],null],[['Réparer','Repair'],['Ramenez-le près de votre port militaire : il est réparé à moins de 5 cases.','Bring it back near your naval port: it is repaired within 5 tiles.'],null]],
  l:()=>[NOARM,['N’embarque et ne débarque qu’au bord du rivage.','Only boards and unloads at the shoreline.'],['Coulé, il emporte tout son chargement.','If sunk, everything aboard is lost.']]},
barge:{r:['Emmène vos bulldozers et vos véhicules de réparation sur l’eau, et construit les plates-formes offshore.','Takes your bulldozers and repair vehicles across the water, and builds offshore platforms.'],d:'barge',
  c:()=>[[['Embarquer','Board'],['Contre le rivage, sélectionnez 2 bulldozers, véhicules de réparation ou moissonneuses, ou 1 camion PC, puis touchez la barge.','Against the shore, select 2 bulldozers, repair vehicles or harvesters, or 1 command truck, then tap the barge.'],null],[['Barge-pont','Bridge barge'],[`Avec un bulldozer à bord, bouton Barge-pont (niveau ${sbLv('jetee')}) : elle se pose en eau profonde, près du rivage.`,`With a bulldozer aboard, Bridge barge button (level ${sbLv('jetee')}): it is placed in deep water, near the shore.`],null],[['Plate-forme offshore','Offshore platform'],[`Avec un bulldozer à bord, bouton Plate-forme offshore, puis touchez un gisement en mer : ${nf(OFS_PAY.oil)} (pétrole) ou ${nf(OFS_PAY.gas)} (gaz) toutes les 30 s.`,`With a bulldozer aboard, Offshore platform button, then tap a sea deposit: ${nf(OFS_PAY.oil)} (oil) or ${nf(OFS_PAY.gas)} (gas) every 30 s.`],null],[['Réparer en mer','Repair at sea'],['Un véhicule de réparation à bord répare les navires, le port et la plate-forme proches.','A repair vehicle aboard repairs nearby ships, the port and the platform.'],null],[['Débarquer','Unload'],['Contre un rivage, bouton Débarquer.','Against a shore, Unload button.'],null]],
  l:()=>[NOARM,[`Lente : ${n1(UT.barge.sp/TS)} case par seconde.`,`Slow: ${n1(UT.barge.sp/TS)} tile per second.`],['La plate-forme demande le niveau 3 et un port terminé.','The platform needs level 3 and a finished port.']]},
destroyer:{r:()=>[`L’appui feu venu de la mer : canon CAESAR, salve de ${DST_RK} roquettes, 3 canons lourds à tir tendu redoutables contre les navires, deux Gatling contre les appareils, drones et fantassins ; côté OTAN, un laser abat drones et missiles.`,`Fire support from the sea: a CAESAR gun, a ${DST_RK}-rocket salvo, 3 heavy direct-fire guns deadly against ships, two Gatlings against aircraft, drones and infantry; NATO ships add a laser that downs drones and missiles.`],d:[1,'b','barracks',1],
  c:()=>[ATK,STR,PAT,[['Escorter','Escort'],['Bouton Escorter, puis touchez le navire ou l’unité à protéger : il se place à côté, le suit et attaque ce qui le menace.','Escort button, then tap the ship or unit to protect: it takes position alongside, follows it and attacks threats.'],null],[['Réparer','Repair'],['Ramenez-le près de votre port militaire : il est réparé à moins de 5 cases.','Bring it back near your naval port: it is repaired within 5 tiles.'],null]],
  l:()=>[[`Roquettes : ${sec(UT.mlrs.rl)} de recharge après chaque salve.`,`Rockets: ${sec(UT.mlrs.rl)} to reload after each salvo.`],['Imprécis à longue portée : les obus tombent autour du point visé.','Inaccurate at long range: shells land around the aim point.'],['Ne voit pas un sous-marin en plongée.','Cannot see a submerged submarine.']]},
carrier:{r:()=>[`Une base aérienne flottante : ${CV_CAP} avions de chasse, un Patriot et deux Gatling.`,`A floating air base: ${CV_CAP} fighter jets, a Patriot and two Gatlings.`],d:[1,'u','heli',2],
  c:()=>[[['Embarquer des avions','Take jets aboard'],['Sélectionnez des avions de chasse, puis touchez le porte-avions : ils se posent dans l’axe de la piste et y reviennent après chaque mission.','Select fighter jets, then tap the carrier: they land along the runway and come back after each mission.'],null],[['Réparer des appareils','Repair aircraft'],['Hélicoptère, Chinook ou TB2 sélectionnés, touchez le porte-avions : ils se posent sur le pont et se réparent.','With a helicopter, Chinook or TB2 selected, tap the carrier: they land on deck and get repaired.'],null],[['Arrêter les missiles','Stop missiles'],['Il intercepte seul les missiles balistiques ennemis à portée, comme un Patriot.','It intercepts enemy ballistic missiles in range by itself, like a Patriot.'],null],[['Escorter','Escort'],['Bouton Escorter, puis touchez le navire ou l’unité à protéger : il se place à côté, le suit et attaque ce qui le menace.','Escort button, then tap the ship or unit to protect: it takes position alongside, follows it and attacks threats.'],null],[['Réparer','Repair'],['Ramenez-le près de votre port militaire : il est réparé à moins de 5 cases.','Bring it back near your naval port: it is repaired within 5 tiles.'],null]],
  l:()=>[['Ne tire pas au sol : ce sont ses avions qui frappent.','Does not fire at the ground: its jets do the striking.'],[`Très lent : ${n1(UT.carrier.sp/TS)} case par seconde.`,`Very slow: ${n1(UT.carrier.sp/TS)} tile per second.`],[`${NAV_MAX.carrier} au maximum par joueur.`,`${NAV_MAX.carrier} per player at most.`],['Coulé, il emporte les avions posés sur son pont.','If sunk, the jets on its deck are lost.']]},
sub:{r:['Invisible en plongée : il torpille les navires et lance une mini-bombe nucléaire.','Invisible while submerged: it torpedoes ships and launches a mini nuke.'],d:[1,'u','frigate',1],
  c:()=>[[['Torpiller','Torpedo'],[`Touchez un navire ennemi : ${TOR_N} torpilles ; 2 torpilles coulent n’importe quel navire, sauf le porte-avions (${nf(TOR_DMG)} par torpille). Puis ${sec(TOR_RL)} de recharge.`,`Tap an enemy ship: ${TOR_N} torpedoes; 2 torpedoes sink any ship except the carrier (${nf(TOR_DMG)} each). Then ${sec(TOR_RL)} to reload.`],['Clic droit sur un navire ennemi.','Right-click an enemy ship.']],[['Mini-bombe nucléaire','Mini nuke'],[`Bouton Frappe, puis touchez la cible, au sol : une mini-bombe toutes les ${sec(SUB_BRL)}, rayon ${Math.round(MN_R/TS)} cases, touche aussi vos unités.`,`Strike button, then tap the target on land: one mini nuke every ${sec(SUB_BRL)}, ${Math.round(MN_R/TS)}-tile radius, also hits your own units.`],null],[['Réparer','Repair'],['Ramenez-le près de votre port militaire : il est réparé à moins de 5 cases.','Bring it back near your naval port: it is repaired within 5 tiles.'],null]],
  l:()=>[['Ne tire que sur ordre.','Only fires when ordered to.'],[`Visible ${sec(SUB_VIS)} après chaque tir, et ${sec(SUB_VIS)} toutes les ${sec(SUB_HID)} en plongée.`,`Visible for ${sec(SUB_VIS)} after each shot, and for ${sec(SUB_VIS)} every ${sec(SUB_HID)} while submerged.`],['La mini-bombe peut être interceptée par un Patriot. Son cratère, au bord de l’eau, se remplit et devient navigable.','The mini nuke can be intercepted by a Patriot. Near water, its crater floods and becomes navigable.'],['En plongée, seul un sous-marin ennemi peut le repérer et le toucher.','While submerged, only an enemy submarine can find and hit it.'],[`${NAV_MAX.sub} au maximum par joueur.`,`${NAV_MAX.sub} per player at most.`]]},
sat:{r:['Un œil dans le ciel, à déplacer où vous voulez.','An eye in the sky that you move wherever you want.'],d:'sat',sp:1,
  c:[[['Déplacer','Move'],['Touchez le satellite, puis la zone à observer, sur la carte ou la minicarte.','Tap the satellite, then the area to watch, on the map or minimap.'],['Clic sur le satellite, clic droit sur la zone.','Click the satellite, right-click the area.']]],
  l:()=>[[`1 satellite par joueur. Lent, ${SAT_LOCK} s de relais entre deux déplacements.`,`1 satellite per player. Slow, ${SAT_LOCK} s relay between two moves.`],['Coupé si l’énergie manque.','Shut down when power runs short.']]}
};
/* ---------- v276 : textes propres à la Russie, modèles réels, nouvelles unités russes ---------- */
/* modèle réel de chaque unité et bâtiment, par camp (choix de Theo : armee-russie-liste, armee-otan-choix) */
const MDL={
 ru:{rifle:'Motostrelok, AK-12',jav:'RPG-7V2',snip:'Orsis T-5000',seal:'Groupe Alpha (FSB)',fpvop:'Opérateur Rubikon',medic:'Infirmier militaire',mech:'Mécanicien de bataillon',hacker:'Unité 74455 Sandworm',
  tank:'T-80BVM',htank:'T-90M Proryv',apc:'BTR-82A',ifv:'BMD-3 Bakhcha',aa:'2K12 Kub',gepard:'2K22 Tunguska',jammer:'Tigr MK-BLA-01',ugv:'Nerekhta',kodiak:'BMO-T',laser:'Zadira',swarm:'KamAZ lance-Lancet',
  mlrs:'TOS-1A Solntsepyok',caesar:'2S43 Malva',icbm:'Oreshnik',harv:'Oural-4320 benne',doz:'Chetra T-35',rep:'Oural atelier MTO',ambulance:'BMR 6×6',mcv:'MZKT-7930 Astrolog',
  jet:'Su-35S',tb2:'Forpost-R',heli:'Mi-24 Hind',chinook:'Mi-26',bomber:'S-70 Okhotnik',b52:'Tu-160M Blackjack',drone:'Lancet-3',idrone:'Kinzhal',fpv:'VT-40',lmine:'PTM-3',kpat:'Caisse Pantsir',bmis:'RS-24 Yars',sat:'Persona',
  frigate:'Amiral Gorshkov',ntrans:'Zubr',barge:'Projet 1176 Akula',destroyer:'Udaloy II',carrier:'Amiral Kouznetsov',sub:'Iassen-M',
  orlan:'Orlan-10',geran:'Geran-2 (Shahed)',gerbera:'Gerbera',fparm:'Forpost-R armé',bmpt:'BMPT Terminator',su34:'Su-34',tech:'Toyota Hilux + ZPU-1',kaa:'Canon antiaérien de toit',tgev:'MAN TGE',drague:'Drague à godets',tunnel:'Foreuse à vis conique',plateforme:'Dalle préfabriquée sur piliers',jetee:'Barge « Shuiqiao »',pont:'Pont de barge « Shuiqiao »',
  hq:'Ministère de la Défense',barracks:'Baraquements',factory:'Kurganmashzavod',armsfac:'Alabuga',heavyfac:'Motovilikha',power:'Centrale GRES',nuke:'RBMK (Koursk)',mine:'Norilsk',well:'Chevalet de pompage',gaswell:'Yamal LNG',
  refinery:'Raffinerie d’Omsk',pipe:'Force de Sibérie',wall:'Sacs de terre, puis plaques PO-2',gate:'Volets coulissants, puis portail blindé',turret:'DOT, tourelle de char',ciws:'Kashtan',patriot:'S-300PMU2',apdlab:'Krasukha-4',bunker:'DOT de la ligne Staline',
  repairbay:'PARM',hospital:'Hôpital Burdenko',spy:'Loubianka (FSB)',airport:'Base de Khmeimim',silo:'Silo Voevoda',nlaunch:'RS-28 Sarmat',port:'Sébastopol',offshore:'Berkut'},
 nato:{orlan:'RQ-20 Puma',rifle:'Fantassin français, HK416F',seal:'SAS britannique',fpvop:'Opérateur Neros Archer',medic:'Infirmier belge',mech:'Mécanicien REME',hacker:'Cyberdéfense OTAN (Tallinn)',laser:'DE M-SHORAD (Stryker)',swarm:'Camion FMTV lance-Coyote',
  drone:'Warmate',idrone:'Roadrunner',fpv:'Neros Archer à fibre',lmine:'M15',kpat:'Conteneur PAC-3',kaa:'Canon antiaérien de toit',harv:'MAN HX 6×6 benne',doz:'Caterpillar D7 blindé',rep:'M88A2 Hercules',ambulance:'GTK Boxer sanitaire',mcv:'MAN HX 8×8 de commandement',tgev:'MAN TGE',
  drague:'Drague à tête coupante',tunnel:'Tunnelier à disque',plateforme:'Dalle préfabriquée sur piliers',jetee:'Barge « Shuiqiao »',pont:'Pont de barge « Shuiqiao »',
  barracks:'Caserne de l’US Army',factory:'KNDS (Munich)',armsfac:'AeroVironment',ciws:'Phalanx C-RAM sur HEMTT',bunker:'Casemate Maginot',silo:'Silo Minuteman III',
  tank:'Leopard 2A7',htank:'Challenger 3',apc:'VBMR Griffon',ifv:'M2A4 Bradley',aa:'M-SHORAD',gepard:'Gepard 1A2',jammer:'L-MADIS',ugv:'THeMIS',kodiak:'AEV 3 Kodiak',tech:'Chevrolet Suburban + GAU-17',mlrs:'M142 HIMARS',icbm:'Dark Eagle (LRHW)',caesar:'CAESAR 6×6',
  jet:'F-35A',heli:'Tigre HAD',chinook:'CH-47F Chinook',tb2:'Bayraktar TB2',bomber:'B-2 Spirit',b52:'B-52H Stratofortress',sat:'KH-11',bmis:'Minuteman III',jav:'FGM-148 Javelin',snip:'Barrett M82',
  frigate:'Constellation (FFG-62)',destroyer:'Type 45 Daring',carrier:'Charles de Gaulle',sub:'Classe Ohio',ntrans:'LCAC',barge:'LCU 1700',
  hq:'Siège de l’OTAN (Bruxelles)',heavyfac:'Rheinmetall Unterlüß',airport:'Base de Florennes',port:'Zeebrugge',hospital:'Hôpital Reine Astrid',spy:'MI6, Vauxhall Cross',repairbay:'Atelier blindé',power:'Centrale à charbon',
  nuke:'Cattenom',mine:'Kiruna',well:'Chevalet texan',gaswell:'Puits de schiste',refinery:'Raffinerie d’Anvers',pipe:'Gazoduc enterré',offshore:'Statfjord',wall:'Sacs de terre, puis T-walls',gate:'Volets coulissants, puis portail blindé',
  turret:'Tourelle de char sur casemate',patriot:'Patriot PAC-3',apdlab:'Radar et brouilleurs Hensoldt',nlaunch:'Silo Titan II, missile M51.3'}
};
/* v358 : noms de modèles qui changent en anglais */
const MDL_EN={'Fantassin français, HK416F':'French infantryman, HK416F','SAS britannique':'British SAS','Opérateur Neros Archer':'Neros Archer operator','Infirmier belge':'Belgian medic','Mécanicien REME':'REME mechanic','Cyberdéfense OTAN (Tallinn)':'NATO cyber defence (Tallinn)','Camion FMTV lance-Coyote':'FMTV truck, Coyote launcher','Neros Archer à fibre':'Fiber-optic Neros Archer','Conteneur PAC-3':'PAC-3 container','Canon antiaérien de toit':'Rooftop anti-aircraft gun','MAN HX 6×6 benne':'MAN HX 6×6 dump truck','Caterpillar D7 blindé':'Armored Caterpillar D7','GTK Boxer sanitaire':'GTK Boxer ambulance','MAN HX 8×8 de commandement':'MAN HX 8×8 command vehicle','Drague à tête coupante':'Cutter suction dredger','Tunnelier à disque':'Disc tunnel boring machine','Dalle préfabriquée sur piliers':'Precast slab on pillars','Barge « Shuiqiao »':'“Shuiqiao” barge','Pont de barge « Shuiqiao »':'“Shuiqiao” barge bridge','Caserne de l’US Army':'US Army barracks','Phalanx C-RAM sur HEMTT':'Phalanx C-RAM on HEMTT','Casemate Maginot':'Maginot casemate','Silo Minuteman III':'Minuteman III silo','Silo Titan II, missile M51.3':'Titan II silo, M51.3 missile','Tigre HAD':'Tiger HAD','Classe Ohio':'Ohio class','Radar et brouilleurs Hensoldt':'Hensoldt radar and jammers',
 'Siège de l’OTAN (Bruxelles)':'NATO headquarters (Brussels)','Base de Florennes':'Florennes Air Base','Hôpital Reine Astrid':'Queen Astrid Hospital','Atelier blindé':'Armor workshop','Centrale à charbon':'Coal-fired plant','Chevalet texan':'Texan pumpjack','Puits de schiste':'Shale gas well','Raffinerie d’Anvers':'Antwerp refinery','Gazoduc enterré':'Buried gas pipeline','Sacs de terre, puis T-walls':'Earth bags, then T-walls','Volets coulissants, puis portail blindé':'Sliding shutters, then armored gate','Tourelle de char sur casemate':'Tank turret on a casemate',
 'Groupe Alpha (FSB)':'Alpha Group (FSB)','Opérateur Rubikon':'Rubikon operator','Infirmier militaire':'Military medic','Mécanicien de bataillon':'Battalion mechanic','Unité 74455 Sandworm':'Unit 74455 Sandworm','KamAZ lance-Lancet':'KamAZ Lancet launcher','Oural-4320 benne':'Ural-4320 dump truck','Oural atelier MTO':'Ural MTO workshop truck','Caisse Pantsir':'Pantsir crate','Amiral Gorshkov':'Admiral Gorshkov','Projet 1176 Akula':'Project 1176 Akula','Amiral Kouznetsov':'Admiral Kuznetsov','Iassen-M':'Yasen-M','Forpost-R armé':'Armed Forpost-R','Drague à godets':'Bucket dredger','Foreuse à vis conique':'Conical screw borer',
 'Ministère de la Défense':'Ministry of Defence','Baraquements':'Barracks blocks','Centrale GRES':'GRES power station','Chevalet de pompage':'Pumpjack','Raffinerie d’Omsk':'Omsk refinery','Force de Sibérie':'Power of Siberia','Sacs de terre, puis plaques PO-2':'Earth bags, then PO-2 slabs','DOT, tourelle de char':'DOT, tank turret','DOT de la ligne Staline':'Stalin Line DOT','Hôpital Burdenko':'Burdenko Hospital','Loubianka (FSB)':'Lubyanka (FSB)','Base de Khmeimim':'Khmeimim Air Base','Silo Voevoda':'Voevoda silo','Sébastopol':'Sevastopol','RBMK (Koursk)':'RBMK (Kursk)'};
const mdlOf=t=>{const v=(MDL[FC()]||{})[t]||'';return EN()?MDL_EN[v]||v:v};
const B52N=()=>FC()==='ru'?24:30;
/* textes des unités russes qui se comportent autrement que leur version OTAN : remplacent r, c, l ou d */
const ENC_RU={
 jav:{r:['Le lance-roquettes antichar à l’épaule : bon marché, contre les blindés au sol.','The shoulder-fired anti-tank launcher: cheap, against ground armor.'],
  l:()=>[['Ne tire ni sur les appareils, ni sur les drones.','Fires at neither aircraft nor drones.'],[`Portée courte : ${cs(UT.jav.rng)} cases.`,`Short range: ${cs(UT.jav.rng)} tiles.`],[`Un seul tir toutes les ${sec(UT.jav.cd)}.`,`Only one shot every ${sec(UT.jav.cd)}.`],[`Presque inutile contre l’infanterie : ${n1(hitDmg('u','jav','u','rifle'))} dégâts.`,`Almost useless against infantry: ${n1(hitDmg('u','jav','u','rifle'))} damage.`]]},
 fpv:{r:['Un drone FPV radio, sans câble : il va aussi loin qu’il veut.','A radio FPV drone with no cable: it flies as far as it likes.'],
  l:()=>[['Détruit à l’impact.','Destroyed on impact.'],['Sans fibre optique : les brouilleurs le neutralisent.','No fiber: jammers neutralize it.'],['Le laser, les intercepteurs et la Gatling l’arrêtent aussi.','Lasers, interceptors and the Gatling turret stop it too.']]},
 mlrs:{r:['Lance-roquettes thermobarique : des roquettes deux fois plus puissantes, mais à moitié moins loin.','Thermobaric rocket launcher: rockets twice as powerful, but at half the range.'],
  l:()=>[['Imprécis : les roquettes tombent autour du point visé.','Inaccurate: the rockets land around the aim point.'],[`Portée : ${cs(UT.mlrs.rng)} cases seulement, il doit s’approcher.`,`Range: only ${cs(UT.mlrs.rng)} tiles, it has to get close.`],[`${sec(UT.mlrs.rl)} de recharge après chaque salve.`,`${sec(UT.mlrs.rl)} of reloading after each salvo.`],['Sur châssis de char : bien plus solide que le lance-roquettes de l’OTAN.','On a tank chassis: much tougher than the NATO launcher.']]},
 icbm:{c:()=>[STR,ATK,[['Le transporter','Carry it'],['Sélectionnez le lanceur, touchez un hélicoptère de transport : il en faut deux, le second vient seul.','Select the launcher, tap a transport helicopter: it takes two, the second one comes by itself.'],null],GRG],r:['Tire le missile Oreshnik : 6 têtes hypersoniques tombent autour de la cible.','Fires the Oreshnik missile: 6 hypersonic warheads land around the target.'],
  l:()=>[['Le Patriot ne peut abattre le porteur que pendant sa redescente, avant qu’il lâche ses têtes ; ensuite, les 6 têtes tombent trop vite pour être interceptées.','A Patriot can only shoot the carrier down during its descent, before it releases its warheads; after that, the 6 warheads fall too fast to be intercepted.'],[`Un missile toutes les ${sec(UT.icbm.rl)}.`,`One missile every ${sec(UT.icbm.rl)}.`],[`Très lent : ${n1(UT.icbm.sp/TS)} case par seconde.`,`Very slow: ${n1(UT.icbm.sp/TS)} tile per second.`]]},
 hacker:{r:['Pirate les bâtiments ennemis ; une centrale piratée plonge toute l’équipe dans le noir.','Hacks enemy buildings; a hacked power plant blacks out the whole team.'],
  c:()=>[[['Couper le courant','Cut the power'],['Touchez une centrale ennemie et laissez-le à côté : 45 s sans courant pour tout son camp, puis 90 s de recharge.','Tap an enemy power plant and leave him next to it: 45 s without power for that whole side, then 90 s to recharge.'],null],...(typeof ENC_U.hacker.c==='function'?ENC_U.hacker.c():ENC_U.hacker.c)]},
 aa:{r:['Lance-missiles antiaérien : une salve de 3 missiles abat un hélicoptère ou un avion.','Anti-aircraft missile launcher: a salvo of 3 missiles brings down a helicopter or an aircraft.'],
  l:()=>{const K=KUBQ();return [['Ne touche rien au sol.','Cannot hit anything on the ground.'],[`${K.n} missiles d’un coup, puis ${sec(K.rl)} de rechargement : entre deux salves, il est sans défense.`,`${K.n} missiles at once, then ${sec(K.rl)} of reloading: between two salvos it is defenseless.`],['Les leurres des avions de chasse détournent ses missiles.','Fighter jets’ flares divert its missiles.']]}},
 chinook:{r:()=>[`Le plus gros hélicoptère : ${UT.chinook.cap} fantassins et un véhicule suspendu, mais lent.`,`The biggest helicopter: ${UT.chinook.cap} foot soldiers and one slung vehicle, but slow.`]},
 sat:{l:()=>[[`1 satellite par joueur. Lent, ${SAT_LOCK} s de relais entre deux déplacements.`,`1 satellite per player. Slow, ${SAT_LOCK} s relay between two moves.`],['Coupé si l’énergie manque.','Shut down when power runs short.'],['Un Krasukha-4 ennemi l’aveugle s’il passe près de lui.','An enemy Krasukha-4 blinds it if it comes close.']]}
};
/* les 6 unités propres à la Russie (variantes d'un type de base, RU_VAR) */
Object.assign(ENC_U,{
 orlan:{r:['Petit drone de reconnaissance : il ne tire pas, mais voit très loin.','A small reconnaissance drone: it does not fire, but it sees very far.'],d:'scout',k:['Tout ce qui entre dans le cercle est révélé.','Everything inside the circle is revealed.'],
  c:[[['Observer','Watch'],['Touchez le sol : il y vole et révèle tout autour.','Tap the ground: it flies there and reveals everything around.'],['Clic droit sur le sol.','Right-click the ground.']],PAT,AREP],
  l:()=>[NOARM,[`Vision de ${cs(UT.orlan.sight)} cases, plus que n’importe quelle unité au sol.`,`Vision of ${cs(UT.orlan.sight)} tiles, more than any ground unit.`],[`Fragile : ${nf(UT.orlan.hp)} PV.`,`Fragile: ${nf(UT.orlan.hp)} HP.`]]},
 geran:{r:['Drone d’attaque à longue portée : une grosse charge qui traverse la carte.','Long-range attack drone: a heavy warhead that crosses the map.'],d:[1,'b','power',1],
  c:[[['Frapper','Strike'],['Touchez la cible, même très loin : il y vole et plonge dessus.','Tap the target, even very far away: it flies there and dives onto it.'],['Clic droit sur la cible.','Right-click the target.']],[['Exploser sur place','Detonate'],['Bouton Détoner.','Detonate button.'],null]],
  l:()=>[['Détruit à l’impact.','Destroyed on impact.'],[`${nf(UT.geran.dmg)} dégâts sur ${cs(UT.geran.area)} cases autour, ${nf(hitDmg('u','geran','b','barracks'))} seulement contre un bâtiment.`,`${nf(UT.geran.dmg)} damage within ${cs(UT.geran.area)} tiles, only ${nf(hitDmg('u','geran','b','barracks'))} against a building.`],['Gros et lent pour un drone : facile à abattre.','Big and slow for a drone: easy to shoot down.']]},
 gerbera:{r:['Faux drone bon marché : il attire les tirs de la défense antiaérienne.','A cheap fake drone: it draws anti-aircraft fire.'],d:'decoy',k:['La défense antiaérienne gaspille ses tirs sur les leurres.','Anti-aircraft defenses waste their fire on the decoys.'],
  c:[[['Saturer une défense','Saturate a defense'],['Envoyez-en plusieurs vers la défense ennemie, juste avant de vrais drones.','Send several at the enemy defense, just before real drones.'],['Clic droit sur la défense ennemie.','Right-click the enemy defense.']]],
  l:()=>[['Visé par les Patriot et S-300, les canons antiaériens et la Gatling.','Targeted by Patriots and S-300s, anti-aircraft guns and the Gatling.'],['Ne fait presque aucun dégât.','Does almost no damage.'],['Détruit dès qu’il est touché.','Destroyed as soon as it is hit.'],['Neutralisé par tous les brouilleurs.','Neutralized by every jammer.']]},
 fparm:{r:['Gros drone armé : il tire de loin sur les blindés et les bâtiments.','A large armed drone: it fires at armor and buildings from afar.'],d:[1,'u','htank',1],c:[ATK,PAT,AREP],
  l:()=>[NOAIR,[`Un tir toutes les ${sec(UT.fparm.cd)} seulement.`,`Only one shot every ${sec(UT.fparm.cd)}.`],['Le brouilleur anti-drone l’abat.','The anti-drone jammer brings it down.']]},
 bmpt:{r:['Blindé d’appui des chars : deux canons de 30 qui balaient l’infanterie.','Tank support vehicle: two 30 mm guns that sweep infantry.'],d:[1,'u','rifle',4],c:[ATK,ADV,HLD],
  l:()=>[NOAIR,[`Moins efficace contre les blindés : ${n1(hitDmg('u','bmpt','u','htank'))} dégâts par tir sur un char.`,`Less effective against armor: ${n1(hitDmg('u','bmpt','u','htank'))} damage per shot on a tank.`],[`Lent : ${n1(UT.bmpt.sp/TS)} case par seconde.`,`Slow: ${n1(UT.bmpt.sp/TS)} tile per second.`]]},
 su34:{r:()=>[`Bombardier tactique : ${UT.su34.missiles} gros missiles de ${nf(UT.su34.dmg)} dégâts.`,`Tactical bomber: ${UT.su34.missiles} heavy missiles of ${nf(UT.su34.dmg)} damage.`],d:[1,'u','htank',2],c:ENC_U.jet.c,
  l:()=>[['Moins de missiles que le chasseur, mais bien plus lourds.','Fewer missiles than the fighter, but much heavier.'],[`${sec(FLT)} de vol au maximum, puis retour obligatoire.`,`${sec(FLT)} of flight at most, then it has to go home.`],(()=>{const F=(window.__v259&&window.__v259.FLR)||{q:3,imm:3};return [`Leurres : visé par un missile, il lâche une salve de leurres ; pendant ${F.imm} s les missiles explosent dessus. ${F.q} salves par sortie, rechargées à l’aéroport.`,`Flares: when a missile is fired at it, it drops a salvo of flares; for ${F.imm} s missiles explode on them. ${F.q} salvos per sortie, reloaded at the airport.`]})(),['Garé, il est détruit avec son aéroport.','When parked, it is destroyed with its airport.']]},
 b52:{r:()=>[`Bombardier lourd : une ligne de ${B52N()} bombes, ou ${UT.b52.cap} parachutistes.`,`Heavy bomber: a line of ${B52N()} bombs, or ${UT.b52.cap} paratroopers.`],d:[1,'u','rifle',8],
  c:()=>[[['Bombarder','Bomb'],['Bouton Bombarder, appuyez au début de la ligne de bombes et étirez jusqu’à la fin.','Bomb button, press at the start of the bomb line and stretch to the end.'],['Bouton Bombarder, cliquez au début de la ligne et étirez jusqu’à la fin.','Bomb button, click at the start of the line and stretch to the end.']],[['Parachuter','Paradrop'],[`Embarquez jusqu’à ${UT.b52.cap} fantassins sur l’aéroport, bouton Parachuter, puis glissez sur la zone.`,`Board up to ${UT.b52.cap} foot soldiers at the airport, Paradrop button, then drag over the area.`],null],AREP],
  l:()=>[['Sans arme contre ce qui vole : escortez-le.','No weapon against anything flying: escort it.'],[`${B52N()} bombes de ${nf(B52_DU)} dégâts, sur une ligne d’environ ${cs(400)} cases.`,`${B52N()} bombs of ${nf(B52_DU)} damage, along a line of about ${cs(400)} tiles.`],['Gros et lent : une cible facile pour les Patriot et les chasseurs.','Big and slow: an easy target for Patriots and fighters.']]}
});
/* v345-v346 : charges du commando, canal au bombardier, drague, tunnelier */
const ENG_FOND=(g,f,t)=>{g.fillStyle='#4f5b35';g.fillRect(f.x0,f.y0,f.vw,f.vh);seaFill(g,f.x0,f.y0,-110,f.y0+f.vh,1);seaFill(g,110,f.y0,f.x0+f.vw,f.y0+f.vh,1)},ENG_EAU=(g,x0,x1,h)=>{if(x1<=x0)return;g.fillStyle='#8a6a45';g.fillRect(x0-4,-h/2-5,x1-x0+8,h+10);seaFill(g,x0-6,-h/2,x1+6,h/2,1)};
{const s=ENC_U.seal,b=ENC_U.b52,sl=s.l,bl=b.l,bc=b.c;s.c=[...s.c,[['Ouvrir un passage à l’eau','Open a waterway'],['Bouton Poser une charge, touchez la terre près de l’eau, puis Faire sauter.','Plant a charge button, tap the ground near the water, then Detonate.'],null]];
 s.l=()=>[...sl(),['10 groupes au maximum par joueur.','10 groups per player at most.'],['3 charges, une nouvelle toutes les 45 s ; reliées à 5 cases au plus, elles ouvrent une seule tranchée de 3 cases de large, que l’eau voisine remplit.','3 charges, a new one every 45 s; linked up to 5 tiles apart, they open a single trench 3 tiles wide, filled by nearby water.']];
 b.c=()=>{const L=bc();return [...L.slice(0,2),[['Ouvrir un canal','Open a canal'],['Bouton Ouvrir un canal ($3 000), appuyez au départ et étirez jusqu’à la fin : une tranchée de 20 cases au plus par bombardier, 3 de large. Elle perce la roche.','Open a canal button ($3,000), press at the start and stretch to the end: a trench up to 20 tiles per bomber, 3 wide. It breaks through rock.'],null],...L.slice(2)]}}
Object.assign(ENC_U,{
 drague:{r:['Creuse un canal dans la terre depuis l’eau, pour ouvrir un passage aux navires.','Digs a canal through the land from the water, to open a passage for ships.'],d:'drague',
  c:[[['Creuser un canal','Dig a canal'],['Bouton Creuser un canal, appuyez au bord de l’eau, glissez dans la direction voulue, puis relâchez.','Dig a canal button, press at the water’s edge, drag in the direction you want, then release.'],null]],
  l:()=>[NOARM,[`Une case toutes les 4 s, 25 cases au plus par canal.`,`One tile every 4 s, 25 tiles at most per canal.`],['S’arrête devant un bâtiment, un mur ou une falaise.','Stops at a building, a wall or a cliff.']]},
 tunnel:{r:['Creuse un tunnel sans être vu, puis le fait s’effondrer : tout ce qui est au-dessus est frappé et l’eau remplit la tranchée.','Digs a tunnel unseen, then collapses it: everything above is hit and water fills the trench.'],d:'tunnel',
  c:[[['Creuser un tunnel','Dig a tunnel'],['Bouton Creuser un tunnel, appuyez au départ, étirez jusqu’à la sortie, puis relâchez. Il passe sous les bâtiments, même ennemis, et sous la roche ; il faut 2 cases libres à chaque bout.','Dig a tunnel button, press at the start, stretch to the exit, then release. It goes under buildings, even enemy ones, and under rock; it needs 2 free tiles at each end.'],null],[['Effondrer','Collapse'],['Écartez le tunnelier, puis bouton Effondrer, quand vous voulez.','Move the borer away, then press Collapse, whenever you want.'],null],[['Prolonger un trou','Extend a pit'],['Touchez le fond d’une tranchée ou d’un cratère à sec : il y descend, y roule, et peut y commencer ou y finir un tunnel. Effondré, celui-ci prolonge le trou.','Tap the bottom of a dry trench or crater: it drives down and along it, and can start or end a tunnel there. Once collapsed, the tunnel extends the pit.'],null],[['Passer par le tunnel','Use the tunnel'],['Choisissez des unités, puis touchez une entrée (ou bouton Prendre le tunnel). Infanterie et véhicules terrestres, sauf camion PC et tunnelier.','Select units, then tap an entrance (or the Take the tunnel button). Infantry and ground vehicles, except the HQ truck and the tunnel borer.'],null]],
  l:()=>[NOARM,['Quatre par joueur, réutilisables ; quatre tunnels prêts au plus.','Four per player, reusable; four tunnels ready at most.'],['Sous terre, seul un satellite ennemi le voit.','Underground, only an enemy satellite sees it.'],['Dans le tunnel, vos unités sont invisibles ; mais un tir ou une frappe sur l’entrée ou la sortie le fait sauter avec tout le monde dedans.','Inside, your units are unseen; but a shot or a strike on the entrance or the exit blows it up with everyone inside.'],[`25 cases au plus. L’effondrement frappe aussi vos propres bâtiments.`,`25 tiles at most. The collapse also hits your own buildings.`]]}})
/* v358 : depuis la v318, toute unité mobile patrouille ; ajouté aux fiches qui ne le disaient pas */
const PATN=[['Patrouiller','Patrol'],['Bouton Patrouille, puis touchez un point : elle fait l’aller-retour.','Patrol button, then tap a point: it goes back and forth.'],['Bouton Patrouille, puis clic sur un point.','Patrol button, then click a point.']];
for(const t in ENC_U){const u=ENC_U[t];if(u.sp||['drone','fpv','idrone','geran','gerbera'].includes(t))continue;const c=u.c;u.c=()=>{const L=typeof c==='function'?c():c;return L.some(x=>x[0][0]==='Patrouiller')?L:[...L,BEH(t)&&t!=='jammer'?PAT:PATN]}}
const EU=t=>FC()==='ru'&&ENC_RU[t]?Object.assign({},ENC_U[t],ENC_RU[t]):ENC_U[t];

const GRP=[['inf','Infanterie','Infantry'],['veh','Véhicules','Vehicles'],['air','Appareils et drones','Aircraft and drones'],['nav','Marine','Navy'],['spc','Spécial','Special']];
/* liste des fiches : toutes les unités produites dans la partie, plus les spéciales */
function catalog(){
  const g=targets(),o={inf:g.inf.map(x=>x[1]),veh:g.veh.map(x=>x[1]),air:g.air.map(x=>x[1]),nav:(g.nav||[]).map(x=>x[1]),spc:[]};
  for(const t in ENC_U)if(ENC_U[t].sp&&UT[t])o.spc.push(t);
  for(const k in o)o[k]=o[k].filter(t=>ENC_U[t]).sort((a,b)=>lvOfU(a)-lvOfU(b)||(UT[a].cost||0)-(UT[b].cost||0));return o;
}
const groupOf=t=>{const c=catalog();for(const k in c)if(c[k].includes(t))return k;return 'veh'};
const madeBy=t=>{for(const k in BT)if((BT[k].makes||[]).includes(t))return k;return null};
function lvOfU(t){const b=madeBy(t);let l=UT[t].lv||1;if(l>8)l=1;if(b)for(const q in LVB)if(LVB[q].includes(b))l=Math.max(l,+q);return l}
function passShots(){const s=mkSim('jet',1,'b','hq',1);let n=0;while(!s.done&&s.A[0].pass===1&&n++<3000)s.step(1/60);return s.shots}
/* ---------- chiffres d'une unité, lus en direct ---------- */
/* missiles balistiques. Russie : somme mesurée des 6 têtes au point visé (4,4 têtes sur une unité, 4,8 sur un bâtiment). OTAN : lanceur mobile à 880 et ×1,6 (v308) */
const BMQ=t=>FC()==='ru'?{dU:BM_DU*2/3*4.4,dB:BM_DB*HPK*2/3*4.8,R:MIS_R*4/3+112}:t==='icbm'?{dU:880,dB:Math.round(BM_DB*HPK*1.6),R:MIS_R}:{dU:BM_DU,dB:BM_DB*HPK,R:MIS_R};
const AREA=t=>t==='b52'?{dU:B52_DU,dB:B52_DB,R:HEAVY.shell.R}:t==='mlrs'?HEAVY.mlrs:t==='caesar'?HEAVY.shell:t==='icbm'||t==='bmis'?BMQ(t):t==='bomber'?{dU:B2_DU,dB:B2_DB,R:B2_R}:t==='tgev'?{dU:VAN_DU,dB:VAN_DB*HPK,R:NB_R}:t==='lmine'?{dU:MINE_DMG,dB:null,R:MINE_R}:null;
function dmgTo(t,k,ref){if(t==='sub'&&k==='b')return MN_DB*HPK;if(t==='destroyer'&&!(flies(k,ref)||k==='u'&&_isDrn(ref))&&!(k==='u'&&ref==='sub'))return k==='b'?HEAVY.shell.dB:HEAVY.shell.dU;if(t==='sub'&&!(k==='u'&&_isNav(ref)))return flies(k,ref)||k==='u'&&_isDrn(ref)?null:k==='b'?BM_DB*HPK:SUB_DU;if(t==='kodiak')return k==='b'?KOD_HIT:flies(k,ref)||_isDrn(ref)?null:KOD_MG.dmg*(_isInf(ref)?KOD_MG.mulI:KOD_MG.mulV);const a=AREA(t);if(a)return flies(k,ref)||k==='u'&&_isDrn(ref)?null:k==='b'?a.dB:a.dU;const w=t==='swarm'?'drone':t==='fpvop'?'fpv':t;return BEH(w)&&canT('u',w,k,ref)?hitDmg('u',w,k,ref):null}
function stat(t){
  const d=UT[t],b=BEH(t),a=AREA(t),s={cost:d.cost||null,lv:lvOfU(t),t:d.cost?d.t:null,hp:d.hp>1?d.hp:null,sp:d.sp?d.sp/TS:null,sight:t==='sat'?SAT_R/TS:d.sight?d.sight/TS:null};
  s.dV=dmgTo(t,'u','htank');s.dI=dmgTo(t,'u','rifle');s.dB=dmgTo(t,'b','barracks');s.dJ=dmgTo(t,'u','heli');s.dD=b==='jam'?null:dmgTo(t,'u','drone');
  const mx=Math.max(s.dV||0,s.dI||0,s.dB||0,s.dJ||0,s.dD||0);
  s.cd=t==='frigate'?UT.frigate.cd/3:t==='destroyer'?UT.caesar.cd:t==='sub'?.7:t==='jet'?JET_CD:t==='mlrs'?RK_CD:t==='laser'?LASER_CD:b==='kod'?KOD_HCD:t==='fpvop'||b==='swarm'||b==='icbm'?null:b?d.cd||null:null;
  s.dps=s.cd&&mx?mx/s.cd:null;
  s.rng=t==='destroyer'?UT.caesar.rng/TS:t==='sub'?TOR_R/TS:b==='jet'?JET_RNG/TS:b==='jam'?JAM_R/TS:b==='swarm'?SW_FIRE/TS:b==='kod'?KOD_MG.rng/TS:t==='fpvop'?(UT.fpv.teth<1e8?UT.fpv.teth/TS:null):b&&d.rng?d.rng/TS:null;
  s.area=t==='sub'?MN_R/TS:a&&a.R?a.R/TS:b==='kam'?d.area/TS:null;
  s.ammo=t==='sub'?TOR_N:t==='destroyer'?DST_RK:t==='frigate'?NMINE_N:t==='jet'?d.missiles:t==='bomber'?B2_N:t==='mlrs'?RK.N:t==='icbm'?(FC()==='ru'?1:2):t==='bmis'?1:t==='b52'?B52N():t==='swarm'?d.cap:t==='fpvop'?FPV_STOCK:b==='kam'||b==='icpt'?1:null;
  s.fly=t==='jet'?FLT:t==='bomber'?BOMB_FLT:null;s.sig=t==='fpv'?(d.teth<1e8?d.teth/TS:null):d.fuel&&d.fuel<1e6?d.fuel/TS:null;
  s.rl=t==='sub'?TOR_RL:t==='destroyer'?UT.mlrs.rl:t==='jet'?RLD:t==='bomber'?BOMB_RL:t==='b52'?B52_RL:t==='fpvop'?FPV_REG:d.rl||null;
  if(t==='aa'&&FC()==='ru'){const K=KUBQ(),m2=Math.max(s.dJ||0,s.dD||0);s.cd=K.gap;s.ammo=K.n;s.rl=K.rl;s.dps=m2?K.n*m2/(K.rl+(K.n-1)*K.gap):null}
  s.heal=d.heal||(t==='rep'?REP_RATE*HPK:null);s.cap=t==='chinook'||t==='ifv'||t==='ntrans'||t==='barge'||t==='carrier'?d.cap:null;s.load=t==='harv'?d.cap:null;
  return s;
}
const tl=v=>nf(v,1)+T(Math.abs(v)<2?' case':' cases',Math.abs(v)===1?' tile':' tiles');
/* [clé, libellé, mise en forme, sens (+1 : plus c'est haut mieux c'est), toujours affiché pour une unité armée, texte si absent] */
const ROWS=[['cost','Coût','Cost',v=>usd(v),-1],['lv','Niveau requis','Level required',v=>nf(v),0],['t','Production','Build time',v=>sec(v),-1],['hp','PV','HP',v=>nf(v),1],
  ['dV','Dégâts : véhicule','Damage: vehicle',v=>n1(v),1,1],['dI','Dégâts : infanterie','Damage: infantry',v=>n1(v),1,1],['dB','Dégâts : bâtiment','Damage: building',v=>n1(v),1,1],['dJ','Dégâts : appareil','Damage: aircraft',v=>n1(v),1,1],['dD','Dégâts : drone','Damage: drone',v=>n1(v),1],
  ['area','Rayon d’explosion','Blast radius',tl,1],['cd','Cadence','Rate of fire',v=>T('1 tir / ','1 shot / ')+nf(v,2)+' s',-1],['dps','Dégâts par seconde','Damage per second',v=>nf(v),1],['rng','Portée','Range',tl,1],
  ['sp','Vitesse','Speed',v=>nf(v,1)+T(Math.abs(v)<2?' case/s':' cases/s',' tiles/s'),1],['sight','Vision','Vision',tl,1],['ammo','Munitions','Ammunition',v=>nf(v),1,1,['illimitées','unlimited']],['fly','Temps de vol','Flight time',v=>sec(v),1],['sig','Distance de signal','Signal distance',tl,1],
  ['rl','Rechargement','Reload',v=>sec(v),-1],['heal','Soin ou réparation','Healing or repair',v=>n1(v)+T(' PV/s',' HP/s'),1],['cap','Places à bord','Seats aboard',v=>nf(v),1],['load','Chargement','Load',v=>nf(v),1]];
const IMP=['impossible','impossible'];
/* explication d'un chiffre, la même règle pour toutes les unités */
const EXP={
  cost:(s,t)=>t==='htank'?['L’unité de mesure du jeu : beaucoup d’autres prix se comparent au char.','The yardstick of the game: many other prices are compared to the tank.']:[`Le prix de ${n1(s.cost/UT.htank.cost)} char${s.cost/UT.htank.cost>=2?'s':''}.`,`The price of ${n1(s.cost/UT.htank.cost)} tank${s.cost/UT.htank.cost===1?'':'s'}.`],
  lv:()=>['Niveau à atteindre avant de pouvoir la produire.','Level you must reach before you can build it.'],
  t:(s,t)=>{const b=madeBy(t);return [`Temps pour une unité dans un seul bâtiment. Deux bâtiments vont deux fois plus vite.`,`Time for one unit in a single building. Two buildings are twice as fast.`]},
  hp:(s,t)=>{const z=shootDown('b','turret','u',t)||shootDown('b','patriot','u',t);return z&&z.n>1?(canT('b','turret','u',t)?[`Une tourelle la détruit en ${nf(z.n)} tirs, soit ${sec(z.t)}.`,`A turret destroys it in ${nf(z.n)} shots, or ${sec(z.t)}.`]:[`Un Patriot la détruit en ${nf(z.n)} missiles.`,`A Patriot destroys it with ${nf(z.n)} missiles.`]):['Dégâts qu’elle encaisse avant d’être détruite.','Damage it takes before being destroyed.']},
  dV:s=>s.dV?[`Il en faut ${nf(Math.ceil(UT.htank.hp/s.dV-1e-9))} pour un char lourd.`,`It takes ${nf(Math.ceil(UT.htank.hp/s.dV-1e-9))} for a heavy tank.`]:['Elle ne peut pas viser un véhicule.','It cannot target a vehicle.'],
  dI:s=>s.dI?[`Il en faut ${nf(Math.ceil(UT.rifle.hp/s.dI-1e-9))} pour un fusilier.`,`It takes ${nf(Math.ceil(UT.rifle.hp/s.dI-1e-9))} for a rifleman.`]:['Elle ne peut pas viser l’infanterie.','It cannot target infantry.'],
  dB:s=>s.dB?[`Il en faut ${nf(Math.ceil(BT.barracks.hp/s.dB-1e-9))} pour une caserne, ${nf(Math.ceil(BT.hq.hp/s.dB-1e-9))} pour un poste de commandement.`,`It takes ${nf(Math.ceil(BT.barracks.hp/s.dB-1e-9))} for a barracks, ${nf(Math.ceil(BT.hq.hp/s.dB-1e-9))} for a command post.`]:['Elle ne peut pas viser un bâtiment.','It cannot target a building.'],
  dJ:s=>s.dJ?[`Il en faut ${nf(Math.ceil(UT.heli.hp/s.dJ-1e-9))} pour un hélicoptère de combat.`,`It takes ${nf(Math.ceil(UT.heli.hp/s.dJ-1e-9))} for a combat helicopter.`]:['Elle ne peut pas viser un appareil en vol.','It cannot target a flying aircraft.'],
  dD:s=>[`Un drone kamikaze a ${nf(UT.drone.hp)} PV.`,`A kamikaze drone has ${nf(UT.drone.hp)} HP.`],
  area:()=>['Tout ce qui est dans ce rayon est touché, de moins en moins fort vers le bord.','Everything within this radius is hit, less and less towards the edge.'],
  cd:()=>['Temps entre deux tirs.','Time between two shots.'],
  dps:()=>['Contre la cible qui lui convient le mieux, tant qu’elle a des munitions.','Against the target that suits it best, as long as it has ammunition.'],
  rng:s=>[`La tourelle tire à ${cs(BT.turret.rng)} cases, le Patriot à ${cs(BT.patriot.rng)}.`,`The turret fires at ${cs(BT.turret.rng)} tiles, the Patriot at ${cs(BT.patriot.rng)}.`],
  sp:s=>[`Traverse 50 cases en ${sec(50/s.sp)}. Un char met ${sec(50/(UT.htank.sp/TS))}.`,`Crosses 50 tiles in ${sec(50/s.sp)}. A tank takes ${sec(50/(UT.htank.sp/TS))}.`],
  sight:()=>['Rayon de carte révélé autour d’elle.','Radius of the map revealed around it.'],
  ammo:s=>s.ammo?['Ensuite il faut recharger, réarmer ou la remplacer.','After that it must reload, rearm or be replaced.']:['Elle tire sans jamais devoir recharger.','It fires without ever having to reload.'],
  fly:()=>['Au bout de ce temps, l’appareil rentre tout seul.','After this time, the aircraft goes home by itself.'],
  sig:()=>['Distance totale qu’il peut parcourir.','Total distance it can cover.'],
  rl:()=>['Temps d’attente avant de pouvoir recommencer.','Waiting time before it can do it again.'],
  heal:()=>['Points de vie rendus chaque seconde.','Hit points restored every second.'],
  cap:()=>['Un groupe de commandos compte pour 5 places.','A commando group takes 5 seats.'],
  load:()=>['Minerai transporté par voyage.','Ore carried per trip.']
};
/* ---------- v276 : bâtiments. r = rôle, c = [titre, geste tactile, geste PC ou null], l = limites, d = démo, k = légende de la démo ---------- */
const PB_=t=>-(PWU[t]||0)*(t==='nuke'&&FC()==='ru'?RU_K.nuke:1);
const MKE=[['Produire','Produce'],['Touchez le bâtiment, puis l’unité voulue. Appui long : le maximum possible.','Tap the building, then the unit you want. Long press: as many as possible.'],['Clic sur le bâtiment, puis sur l’unité voulue.','Click the building, then the unit you want.']];
const RAL=[['Point de ralliement','Rally point'],['Appui long d’une seconde sur le terrain, bâtiment sélectionné.','Long-press the ground for one second with the building selected.'],['Bouton Ralliement, puis clic sur le terrain.','Rally button, then click the ground.']];
const FST=[['Accélérer la production','Speed up production'],[`Niveau 3, bouton Production +50 % (${nf(FAST_COST)} crédits) : vaut pour tous vos bâtiments de ce type.`,`Level 3, Production +50% button (${nf(FAST_COST)} credits): applies to all your buildings of this type.`],null];
const AUT=[['La laisser travailler','Let it work'],['Rien à commander : elle tire seule sur ce qui entre à portée.','Nothing to order: it fires by itself at anything in range.'],null];
const LNK=[['La relier','Connect it'],['Bulldozer sélectionné, choisissez Conduite, puis étirez le tracé jusqu’à une raffinerie.','With a bulldozer selected, choose Pipeline, then drag the line to a refinery.'],null];
const NOPW=t=>[`Consomme ${nf(PWU[t])} ⚡ : à l’arrêt quand l’énergie manque.`,`Uses ${nf(PWU[t])} ⚡: it stops when power runs short.`];
const DEFG=[`Ne se pose pas à moins de ${DEF_GAP} cases d’un bâtiment ennemi.`,`Cannot be placed within ${DEF_GAP} tiles of an enemy building.`];
/* valeurs du jeu écrites en dur ailleurs (hôpital, service secret, explosion de centrale) */
const HOSP_RR=12,SPY_MAX=4,NUKE_DB=2400,NUKE_DU=1100,EAPM=()=>FC()==='ru'?10:6;
const ENC_B={
hq:{g:'base',r:['Le cœur de la base : les moissonneuses y livrent le minerai.','The heart of your base: harvesters deliver ore here.'],d:'harv',k:['Une moissonneuse livre son chargement.','A harvester delivers its load.'],
  c:[MKE,[['Déménager','Relocate'],[`Bouton de repli en camion (${nf(HQ_PACK)} crédits), puis Déployer ailleurs.`,`Pack into a truck (${nf(HQ_PACK)} credits), then Deploy somewhere else.`],null],[['S’étendre','Expand'],['Un second poste près d’un gisement raccourcit les trajets.','A second post near an ore field shortens the trips.'],null]],
  l:()=>[['Sans poste de commandement ni camion PC, la partie est perdue.','Without a command post or command truck, the game is lost.'],[`Ne fournit que ${nf(PB_('hq'))} ⚡ : il faut vite une centrale.`,`Only supplies ${nf(PB_('hq'))} ⚡: you soon need a power plant.`],['Ne se construit qu’en déployant un camion PC. Réserve : poste de départ plus '+PCV().PC_RES+' camions pour toute la partie.','Can only be built by deploying a command truck. Reserve: your first post plus '+PCV().PC_RES+' trucks for the whole game.'],['Sans courant, il ne produit plus que des bulldozers.','Without power, it only produces bulldozers.']]},
barracks:{g:'mil',r:['Forme l’infanterie, du fusilier au commando.','Trains infantry, from riflemen to commandos.'],d:'prod',c:[MKE,RAL,FST],l:()=>[['Demandée pour construire l’usine et la tourelle.','Required to build the factory and the turret.'],NOPW('barracks')]},
factory:{g:'mil',r:['Construit les chars et les véhicules de combat.','Builds tanks and combat vehicles.'],d:'prod',c:[MKE,RAL,FST],l:()=>[['Il faut d’abord une caserne.','Requires a barracks first.'],NOPW('factory')]},
armsfac:{g:'mil',r:['Fabrique les drones, les mines et les armes de toit.','Makes drones, mines and rooftop weapons.'],d:'prod',c:[MKE,[['Remplir un essaim','Refill a swarm'],['Envoyez le véhicule essaim vers l’usine, ou bouton Recharger.','Send the swarm vehicle to the factory, or use the Refill button.'],null],[['Charge C4','C4 charge'],[`Niveau 4 (${nf(C4_COST)} crédits) : dégâts des drones doublés.`,`Level 4 (${nf(C4_COST)} credits): drone damage doubled.`],null],FST],l:()=>[NOPW('armsfac')]},
heavyfac:{g:'mil',r:['Construit l’artillerie et les armes à très longue portée.','Builds artillery and very long range weapons.'],d:'prod',c:[MKE,[['Piéger la camionnette','Rig the van'],['Amenez-y la camionnette volée, bouton Voiture piégée.','Bring the stolen van here, Car bomb button.'],null],RAL],l:()=>[NOPW('heavyfac'),['Ses unités sont lentes : placez-la du côté du front.','Its units are slow: place it on the front side.']]},
airport:{g:'mil',r:['Abrite, réarme et répare votre aviation.','Houses, rearms and repairs your aircraft.'],d:'prod',c:[MKE,[['Réparer','Repair'],[`Avions garés, hélicoptères et TB2 envoyés avec Réparation : ${nf(AIR_RR)} PV par seconde au moins.`,`Parked planes, and helicopters or TB2s sent with Repair: at least ${nf(AIR_RR)} HP per second.`],null],FST],
  l:()=>[[`${EAPM()} avions au maximum par aéroport.`,`${EAPM()} planes per airport at most.`],['S’il est détruit, les avions garés le sont aussi.','If it is destroyed, the parked planes are lost too.'],NOPW('airport')]},
silo:{g:'mil',r:['Frappe n’importe quel point de la carte avec un missile balistique.','Strikes any point on the map with a ballistic missile.'],d:'silo',k:['Tir d’un missile sur une base ennemie.','A missile fired at an enemy base.'],
  c:[[['Acheter un missile','Buy a missile'],[`Sélectionnez le silo : ${usd(UT.bmis.cost)} et ${sec(UT.bmis.t)} de préparation.`,`Select the silo: ${usd(UT.bmis.cost)} and ${sec(UT.bmis.t)} of preparation.`],null],[['Lancer','Launch'],['Bouton Lancer, puis touchez la cible sur la carte ou la minicarte.','Launch button, then tap the target on the map or minimap.'],null]],
  l:()=>[['Un seul missile à la fois.','Only one missile at a time.'],['Deux tirs de Patriot suffisent à l’intercepter.','Two Patriot shots are enough to intercept it.'],NOPW('silo')]},
nlaunch:{g:'mil',r:['Prépare des bombes nucléaires que rien n’intercepte.','Prepares nuclear bombs that nothing can intercept.'],d:'nlaunch',k:['Le cercle rouge montre la zone détruite.','The red circle shows the destroyed area.'],
  c:[[['Charger','Charge'],[`${sec(NL_RL)} par bombe, plus ${nf(PU_BOMB)} d’uranium, soit deux chargements de moissonneuse.`,`${sec(NL_RL)} per bomb, plus ${nf(PU_BOMB)} uranium, or two harvester loads.`],null],[['Lancer','Launch'],['Bouton Lancer ☢, puis touchez la cible.','Launch ☢ button, then tap the target.'],null]],
  l:()=>[[`Ne se pose qu’avec ${nf(NL_PW)} ⚡ libres, soit environ deux centrales nucléaires.`,`Can only be placed with ${nf(NL_PW)} ⚡ available, about two nuclear plants.`],[`L’explosion couvre ${cs(NB_R)} cases et touche aussi vos unités.`,`The blast covers ${cs(NB_R)} tiles and also hits your own units.`],['Le cratère barre le passage au sol. S’il touche l’eau, il se remplit et ouvre un passage aux navires.','The crater blocks ground units. If it touches water, it floods and opens a passage for ships.'],['Tous les joueurs voient le compte à rebours.','Every player sees the countdown.']]},
turret:{g:'def',r:['La défense de base contre les attaques au sol.','The basic defense against ground attacks.'],d:['htank',1,'b','turret',1],c:[AUT,[['La poser sur un mur','Put it on a wall'],['Elle remplace le segment et tire par-dessus vos murs.','It replaces the segment and fires over your walls.'],null],[['La renforcer','Reinforce it'],[`Niveau 4 (${nf(FORT_COST)} crédits) : +50 % de PV et de portée.`,`Level 4 (${nf(FORT_COST)} credits): +50% HP and range.`],null]],
  l:()=>[['Ne tire pas sur ce qui vole.','Does not fire at anything flying.'],['Un mur ou un bâtiment entre elle et la cible bloque le tir.','A wall or building between it and the target blocks its fire.'],[`${TURRET_MAX} au maximum par joueur.`,`${TURRET_MAX} per player at most.`],DEFG,NOPW('turret')]},
ciws:{g:'def',r:['Un mur de balles contre les hélicoptères et l’infanterie.','A wall of bullets against helicopters and infantry.'],d:['heli',1,'b','ciws',1],c:[AUT,[['Protéger des roquettes','Stop rockets'],['Elle peut faire exploser en vol les roquettes ennemies.','It can blow up enemy rockets in flight.'],null],[['La poser sur un mur','Put it on a wall'],['Elle remplace le segment et tire par-dessus vos murs.','It replaces the segment and fires over your walls.'],null]],
  l:()=>[[`${sec(CIWS_MAX)} de tir au maximum, puis ${sec(CIWS_COOL)} pour refroidir.`,`${sec(CIWS_MAX)} of fire at most, then ${sec(CIWS_COOL)} to cool down.`],[`Ne touche un petit drone qu’une fois sur ${nf(1/CIWS_KAMI)}.`,`Only hits a small drone once in ${nf(1/CIWS_KAMI)} shots.`],['Presque sans effet sur les blindés.','Almost no effect on armor.'],[`${DEF_CAP.ciws[0]} au maximum par joueur.`,`${DEF_CAP.ciws[0]} per player at most.`],NOPW('ciws')]},
patriot:{g:'def',r:['Abat l’aviation de loin et intercepte les missiles balistiques.','Shoots down aircraft from afar and intercepts ballistic missiles.'],d:['tb2',1,'b','patriot',1],c:[AUT,[['Intercepter','Intercept'],[`${ABM_N} tirs en réserve contre les missiles, 2 par missile, rechargés en ${sec(ABM_RL)}.`,`${ABM_N} shots in reserve against missiles, 2 per missile, restocked in ${sec(ABM_RL)}.`],null],[['En poser plusieurs','Use several'],['Un seul perd contre un avion de chasse qui l’attaque.','A single one loses to a fighter jet attacking it.'],null]],
  l:()=>[['Ne tire ni sur les petits drones (sauf les leurres Gerbera), ni sur les roquettes, ni au sol.','Does not fire at small drones (except Gerbera decoys), rockets or ground targets.'],[`${DEF_CAP.patriot[0]} au maximum par joueur.`,`${DEF_CAP.patriot[0]} per player at most.`],DEFG,NOPW('patriot')]},
apdlab:{g:'def',r:['Fait tomber les drones sans fil dans un grand rayon.','Brings down wireless drones over a wide radius.'],d:['drone',4,'b','apdlab',1],c:[[['Couvrir la base','Cover the base'],['Placez-le au centre : il agit seul, sans munitions.','Place it in the middle: it works by itself, no ammunition needed.'],null],[['Protéger vos véhicules','Protect your vehicles'],['Tant qu’il est debout, vos véhicules ne reçoivent que 35 % des dégâts de drones, partout.','While it stands, your vehicles only take 35% of drone damage, anywhere.'],null]],
  l:()=>[['Un TB2 met 3 s à tomber et peut tirer avant.','A TB2 takes 3 s to fall and can fire before that.'],NOPW('apdlab')]},
bunker:{g:'def',r:()=>[`Met ${BUNK_CAP} fantassins à l’abri, qui tirent de l’intérieur.`,`Shelters ${BUNK_CAP} foot soldiers, who fire from inside.`],d:'bunker',k:['5 fusiliers et 5 antichars contre un char lourd.','5 riflemen and 5 anti-tank soldiers against a heavy tank.'],
  c:[[['Y entrer','Garrison it'],['Sélectionnez des soldats, puis touchez le bunker.','Select soldiers, then tap the bunker.'],['Soldats sélectionnés, clic droit sur le bunker.','With soldiers selected, right-click the bunker.']],[['Varier les occupants','Mix the garrison'],['Des antichars Javelin arrêtent blindés et hélicoptères, des fusiliers arrêtent l’infanterie.','Javelin soldiers stop armor and helicopters, riflemen stop infantry.'],null],[['En sortir','Leave it'],['Bouton Évacuer.','Evacuate button.'],null]],
  l:()=>[['Vide, il ne tire pas.','It does not fire when empty.'],['Sous 30 % de vie, les occupants sont touchés.','Below 30% health, the occupants get hit.'],['Les commandos peuvent le prendre d’assaut.','Commandos can storm it.']]},
wall:{g:'def',r:['En sacs de terre, puis en béton une fois renforcé. Retient les véhicules et bloque les tirs directs.','Bags of earth, then concrete once reinforced. Holds vehicles back and blocks direct fire.'],d:['htank',1,'b','wall',3],c:[[['Tracer','Draw'],['Maintenez et étirez : relâchez pour construire, dans toutes les directions.','Hold and drag, then release to build, in any direction.'],['Clic maintenu et glissé : relâchez pour construire.','Click and drag, then release to build.']],[['Renforcer','Reinforce'],[`Bouton Renforcer, ${usd(WALL_UP)} par segment : ${nf(WALL_BE)} PV au lieu de ${nf(WALL_SB)}.`,`Reinforce button, ${usd(WALL_UP)} per segment: ${nf(WALL_BE)} HP instead of ${nf(WALL_SB)}.`],null]],
  l:()=>[['L’artillerie, les roquettes et tout ce qui vole passent par-dessus.','Artillery, rockets and anything flying go over it.'],['Le char du génie y ouvre une brèche d’un seul tir.','The engineer tank breaches it in one shot.'],['Il bloque aussi les tirs de vos propres unités.','It also blocks your own units’ fire.']]},
gate:{g:'def',r:['S’ouvre pour vos unités, reste fermé aux autres.','Opens for your units, stays shut for others.'],d:'gate',k:['Votre char passe, puis le portail se referme devant l’ennemi.','Your tank goes through, then the gate closes on the enemy.'],
  c:[[['Le poser','Place it'],['Choisissez Portail, puis visez 3 segments de mur alignés et terminés.','Choose Gate, then aim at 3 finished wall segments in line.'],null],[['Le verrouiller','Lock it'],['Bouton Verrouiller : plus personne ne passe, même vous.','Lock button: nobody gets through, not even you.'],null]],
  l:()=>[['Ne se pose que sur un mur existant.','Can only be placed on an existing wall.'],['Même résistance qu’un mur, et se renforce comme lui.','Same strength as a wall, and can be reinforced like one.']]},
mine:{g:'res',r:['Extrait le minerai voisin sans moissonneuse.','Extracts nearby ore without a harvester.'],d:'minb',k:['Revenu pour de l’or ; l’argent et le cobalt rapportent plus.','Income for gold; silver and cobalt pay more.'],
  c:[[['La placer','Place it'],['Collez-la à un gisement d’or, d’argent ou de cobalt.','Put it right next to a gold, silver or cobalt field.'],null],[['Choisir le minerai','Choose the ore'],[`L’argent rapporte ${n1(VAL.ag)} fois l’or, le cobalt ${n1(VAL.co)} fois.`,`Silver pays ${n1(VAL.ag)} times gold, cobalt ${n1(VAL.co)} times.`],null]],
  l:()=>[['S’arrête quand le gisement est vide.','Stops when the field is empty.'],['Ne récolte pas l’uranium.','Does not collect uranium.']]},
well:{g:'res',r:['Pompe le pétrole, pour un revenu qui ne s’épuise pas.','Pumps oil for an income that never runs out.'],d:'oil',k:['Le puits paie à chaque cycle, une fois relié.','The well pays every cycle, once connected.'],c:[LNK,[['Le placer','Place it'],['Sur une tache de pétrole, jusqu’à 40 cases d’un de vos bâtiments.','On an oil patch, up to 40 tiles from one of your buildings.'],null]],
  l:()=>[['Ne rapporte rien sans conduite jusqu’à une raffinerie.','Earns nothing without a pipeline to a refinery.'],['Détruit, il brûle pendant 5 minutes.','When destroyed, it burns for 5 minutes.'],NOPW('well')]},
gaswell:{g:'res',r:['Exploite le gaz et rapporte plus qu’un puits de pétrole.','Extracts gas and earns more than an oil well.'],d:'oil',k:['L’usine paie à chaque cycle, une fois reliée.','The plant pays every cycle, once connected.'],c:[LNK,[['La placer','Place it'],['Sur un point de gaz, jusqu’à 40 cases d’un de vos bâtiments.','On a gas spot, up to 40 tiles from one of your buildings.'],null]],
  l:()=>[['Ne rapporte rien sans conduite jusqu’à une raffinerie.','Earns nothing without a pipeline to a refinery.'],['Détruite, elle explose et blesse ce qui l’entoure.','When destroyed, it explodes and damages what is around it.'],NOPW('gaswell')]},
refinery:{g:'res',r:['Transforme le pétrole et le gaz en crédits.','Turns oil and gas into credits.'],d:'oil',k:['Une seule raffinerie traite tous les puits reliés.','A single refinery handles every connected well.'],c:[[['La relier','Connect it'],['Tracez des conduites depuis chaque puits. Elles peuvent se rejoindre.','Draw pipelines from each well. They can join up.'],null],[['Voler un réseau','Steal a network'],['Les puits paient le propriétaire de la raffinerie : un hacker peut la détourner.','Wells pay whoever owns the refinery: a hacker can take it over.'],null]],
  l:()=>[['Ne rapporte rien toute seule.','Earns nothing on its own.'],['Sa perte coupe tous les puits reliés.','Losing it cuts off every connected well.'],NOPW('refinery')]},
pipe:{g:'res',r:['Amène le pétrole et le gaz à la raffinerie.','Carries oil and gas to the refinery.'],d:'oil',k:['Le revenu commence quand la conduite touche la raffinerie.','Income starts when the pipeline reaches the refinery.'],c:[[['Tracer','Draw'],['Maintenez et étirez du puits jusqu’à la raffinerie.','Hold and drag from the well to the refinery.'],null],[['Retirer','Remove'],['Bulldozer sélectionné, bouton Retirer.','With a bulldozer selected, Remove button.'],null]],
  l:()=>[['Un seul segment manquant arrête le revenu.','A single missing segment stops the income.'],['On ne construit pas de bâtiment par-dessus.','Buildings cannot be placed on top of it.']]},
power:{g:'inf',r:['Alimente la base en électricité.','Supplies the base with electricity.'],d:'energy',k:['Ce qu’une seule centrale peut alimenter, en plus du poste de commandement.','What a single plant can feed, on top of the command post.'],c:[[['Surveiller la jauge','Watch the gauge'],['La jauge ⚡ montre ce que la base consomme et ce qu’elle produit.','The ⚡ gauge shows what the base uses and what it produces.'],null],[['Garder de la marge','Keep a margin'],['Construisez la suivante avant que la jauge soit pleine.','Build the next one before the gauge is full.'],null]],
  l:()=>[['Quand l’énergie manque, la production, les défenses, les puits, la minicarte et les satellites s’arrêtent.','When power runs short, production, defenses, wells, the minimap and satellites stop.']]},
nuke:{g:'inf',r:()=>[`Autant d’énergie que ${nf(PB_('nuke')/PB_('power'))} centrales électriques.`,`As much power as ${nf(PB_('nuke')/PB_('power'))} power plants.`],d:'boomnuke',k:['Ce qui arrive si l’ennemi la détruit.','What happens if the enemy destroys it.'],c:[[['La mettre à l’écart','Keep it apart'],[`Laissez ${cs(NUKE_R)} cases entre elle et le reste de la base.`,`Leave ${cs(NUKE_R)} tiles between it and the rest of the base.`],null],[['Accélérer la recherche','Speed up research'],['Elle fait monter de niveau 30 % plus vite.','It makes levelling up 30% faster.'],null]],
  l:()=>[[`Détruite par l’ennemi, elle explose sur ${cs(NUKE_R)} cases.`,`If destroyed by the enemy, it explodes over ${cs(NUKE_R)} tiles.`],['La démolir vous-même ne provoque pas d’explosion.','Demolishing it yourself causes no explosion.']]},
hospital:{g:'inf',r:['Soigne tous les soldats qui s’en approchent.','Heals every soldier who comes close.'],d:'healb',k:['Trois fusiliers blessés, soignés en même temps.','Three wounded riflemen, healed at the same time.'],c:[[['Soigner','Heal'],['Amenez les blessés contre le bâtiment, sans limite de nombre.','Bring the wounded next to the building, no limit on numbers.'],null],MKE],l:()=>[['Ne soigne pas les véhicules.','Does not repair vehicles.'],NOPW('hospital')]},
repairbay:{g:'inf',r:['Répare rapidement tous les véhicules à côté.','Quickly repairs every vehicle next to it.'],d:'healb',k:['Deux chars abîmés, réparés en même temps.','Two damaged tanks, repaired at the same time.'],c:[[['Réparer','Repair'],['Véhicule sélectionné, bouton Garage : il y va tout seul.','With a vehicle selected, Garage button: it drives there by itself.'],null],MKE],l:()=>[['Ne répare ni les avions ni les bâtiments.','Repairs neither planes nor buildings.'],NOPW('repairbay')]},
spy:{g:'inf',r:['Met un satellite en orbite et forme les hackers.','Puts a satellite in orbit and trains hackers.'],d:'sat',k:['Le satellite révèle la carte là où vous l’envoyez.','The satellite reveals the map wherever you send it.'],
  c:[MKE,[['Voir toute la carte','See the whole map'],[`Niveau 5, Satellite global : ${usd(GSAT_COST)}.`,`Level 5, Global satellite: ${usd(GSAT_COST)}.`],null],[['Pirater de plus loin','Hack from farther'],['Au niveau 5, vos hackers agissent à une distance deux fois plus grande.','At level 5, your hackers work from twice the distance.'],null]],
  l:()=>[['Un seul satellite par service secret.','Only one satellite per secret service.'],[`${SPY_MAX} au maximum par joueur.`,`${SPY_MAX} per player at most.`],NOPW('spy')]},
bank:{g:'city',r:()=>[`${BANK_HACK} hackers à l’intérieur rapportent ${nf(BANK_RATE)} crédits par seconde.`,`${BANK_HACK} hackers inside earn ${nf(BANK_RATE)} credits per second.`],d:'bank',k:['Le revenu commence au quatrième hacker.','Income starts with the fourth hacker.'],c:[[['La braquer','Rob it'],['Sélectionnez 4 hackers, puis touchez la banque, au centre de la ville.','Select 4 hackers, then tap the bank, in the middle of the city.'],null]],
  l:()=>[['Le revenu s’arrête dès qu’un hacker sort.','Income stops as soon as one hacker leaves.'],['Les commandos ennemis peuvent la prendre d’assaut.','Enemy commandos can storm it.'],['Des chars, des avions ou des missiles peuvent la raser.','Tanks, planes or missiles can level it.']]},
sodyum:{g:'city',r:()=>[`Le premier soldat qui y entre rapporte ${nf(SOD_BONUS)} crédits.`,`The first soldier to enter earns ${nf(SOD_BONUS)} credits.`],d:'bank',k:['Un seul soldat suffit.','A single soldier is enough.'],c:[[['Y entrer','Enter it'],['Sélectionnez un soldat, puis touchez l’atelier, dans la zone industrielle.','Select a soldier, then tap the workshop, in the industrial zone.'],null]],
  l:()=>[['Le bonus n’est versé qu’une fois par joueur.','The bonus is only paid once per player.'],['Chaque joueur peut le toucher : pas besoin d’arriver le premier.','Every player can get it: no need to be first.']]}
};
/* ---------- v276 : marine (port, plate-forme) et bâtiments russes qui diffèrent ---------- */
const PORT_RR=()=>22*(FC()==='ru'?RU_K.portHeal:1),OFSK=()=>(FC()==='ru'?RU_K.ofs:1);
const NOPW2=t=>PWU[t]>0?[NOPW(t)]:[];
Object.assign(ENC_B,{
 port:{g:'mil',r:['Construit la marine et répare les navires.','Builds the navy and repairs ships.'],d:'prod',
  c:()=>[MKE,[['Réparer les navires','Repair ships'],[`Les navires à moins de 5 cases regagnent ${nf(PORT_RR())} PV par seconde.`,`Ships within 5 tiles regain ${nf(PORT_RR())} HP per second.`],null],[['Le poser','Place it'],['Sur l’eau profonde, contre le rivage, à 20 cases au plus d’un de vos bâtiments.','On deep water, against the shore, within 20 tiles of one of your buildings.'],null]],
  l:()=>[['Seulement sur les cartes avec de la mer.','Only on maps with sea.'],['Indispensable pour la plate-forme offshore.','Required for the offshore platform.'],...NOPW2('port')]},
 offshore:{g:'res',r:['Exploite un gisement en mer, sans conduite ni raffinerie.','Works a sea field, with no pipeline or refinery.'],d:'offs',k:['Revenu sur un gisement de pétrole ; le gaz rapporte plus.','Income on an oil field; gas pays more.'],
  c:[[['La construire','Build it'],['Il faut un port terminé, puis une barge avec un bulldozer à bord, sur un gisement en mer.','You need a finished port, then a barge carrying a bulldozer, on a sea field.'],null]],
  l:()=>[['Seulement sur un gisement en mer.','Only on a sea field.'],['À l’arrêt quand le courant manque.','Stops when power runs short.'],...NOPW2('offshore')]}
});
/* v348 : barge-pont et ponts */
/* v358 : pont de barge et phare d'Eckmühl */
Object.assign(ENC_B,{
 pont:{g:'mil',r:['Le tablier qui relie une barge-pont au rivage ou à une autre barge-pont.','The deck that links a bridge barge to the shore or to another bridge barge.'],d:'jetee',k:['Les ponts se déploient, puis les chars passent du rivage au large.','The bridges unfold, then the tanks drive from the shore out to sea.'],
  c:()=>[[['Le déployer','Unfold it'],['Sélectionnez une barge-pont terminée, bouton Construire un pont, puis touchez un hologramme vert. Pas besoin de bulldozer.','Select a finished bridge barge, Build a bridge button, then tap a green hologram. No bulldozer needed.'],null],[['Le replier','Fold it'],['Pont sélectionné, bouton Replier le pont : les navires passent, et son prix est remboursé.','With the bridge selected, Fold the bridge button: ships can pass, and its price is refunded.'],null]],
  l:()=>[['10 cases au plus, et deux ponts au plus par barge.','10 tiles at most, and two bridges at most per barge.'],['Il bloque les navires tant qu’il est déployé.','It blocks ships while it is unfolded.'],['Impossible à replier avec des unités dessus.','Cannot be folded with units on it.'],['Détruit, il emporte les unités qui le traversent.','If destroyed, the units crossing it are lost.']]}});
if(BT.phare)Object.assign(ENC_B,{
 phare:{g:'city',r:()=>[`Le premier fantassin qui y entre rapporte ${nf(SOD_BONUS)} crédits.`,`The first foot soldier to enter earns ${nf(SOD_BONUS)} credits.`],d:'bank',k:['Un seul soldat suffit.','A single soldier is enough.'],
  c:[[['Y entrer','Enter it'],['Sélectionnez un soldat, puis touchez le phare, au bord de la mer.','Select a soldier, then tap the lighthouse, on the seashore.'],null]],
  l:()=>[['Il remplace Sodyum sur les cartes sans ville : Ormuz et Îles en croissant.','It replaces Sodyum on maps with no town: Hormuz and Crescent Islands.'],['Le bonus n’est versé qu’une seule fois.','The bonus is only paid once.']]}});
Object.assign(ENC_B,{
 plateforme:{g:'inf',r:['Une dalle sur piliers au-dessus d’un cratère ou d’une tranchée : le terrain creusé redevient constructible.','A slab on pillars above a crater or a trench: dug ground can be built on again.'],d:'plateforme',k:['Les plateformes se posent l’une après l’autre depuis le bord, puis le char traverse et une tourelle s’installe dessus.','The platforms go in one after another from the edge, then the tank crosses and a turret is set up on top.'],
  c:()=>[[['La poser','Place it'],['Un bulldozer la construit. La première contre le bord du trou, les suivantes contre une plateforme déjà posée. Maintenez et glissez pour en poser plusieurs d’un coup.','A bulldozer builds it. The first one goes against the edge of the pit, the next ones against a platform already placed. Hold and drag to place several at once.'],null],
     [['Construire dessus','Build on it'],['Choisissez un bâtiment et posez-le dessus, comme sur le sol.','Choose a building and place it on top, as on the ground.'],null],
     [['Traverser','Cross'],['Toutes les unités au sol roulent dessus et y montent par les passerelles.','All ground units drive over it and get on by the ramps.'],null]],
  l:()=>[['Elle ne se pose pas sur l’eau naturelle ; une tranchée ou un cratère inondé convient, mais les navires n’y passent plus.','It cannot be placed on natural water; a flooded trench or crater is fine, but ships can no longer pass there.'],['La première se pose à 11 cases au plus d’un de vos bâtiments.','The first one must be within 11 tiles of one of your buildings.'],['Détruite, tout ce qu’elle porte tombe avec elle.','If destroyed, everything on it falls with it.'],['L’ennemi peut aussi rouler dessus.','The enemy can drive over it too.']]},
 jetee:{g:'mil',r:['Une barge géante sur pieux. Reliées par des ponts, plusieurs barges font passer vos unités au-dessus de la mer, jusqu’au rivage.','A giant barge standing on legs. Linked by bridges, several barges carry your units across the sea to the shore.'],d:'jetee',k:['Les ponts se déploient, puis les chars passent du rivage au large.','The bridges unfold, then the tanks drive from the shore out to sea.'],
  c:()=>[[['La construire','Build it'],['Une barge de construction avec un bulldozer à bord, bouton Barge-pont. Hologramme vert : 10 cases au plus d’un rivage ou d’une autre barge-pont. Pivoter change son sens.','A construction barge carrying a bulldozer, Bridge barge button. Green hologram: 10 tiles at most from a shore or another bridge barge. Rotate changes its direction.'],null],
     [['Construire un pont','Build a bridge'],[`Sélectionnez une barge-pont terminée, bouton Construire un pont (${usd(BT.pont.cost)}), puis touchez un hologramme vert : l’autre barge ou le rivage.`,`Select a finished bridge barge, Build a bridge button (${usd(BT.pont.cost)}), then tap a green hologram: the other barge or the shore.`],null],
     [['Replier un pont','Fold a bridge'],['Sélectionnez le pont, bouton Replier le pont : vos navires passent, et vous êtes remboursé.','Select the bridge, Fold the bridge button: your ships can pass, and you get a refund.'],null]],
  l:()=>[['Seulement sur les cartes avec de la mer.','Only on maps with sea.'],['Deux ponts au plus par barge, un à chaque bout.','Two bridges at most per barge, one at each end.'],['Toutes les unités au sol y passent, celles de l’ennemi aussi.','All ground units can cross it, the enemy’s too.'],['Si la barge ou le pont est détruit, les unités dessus sont perdues.','If the barge or the bridge is destroyed, the units on it are lost.']]}});
const ENC_BRU={
 silo:{r:['Tire le missile Voevoda : 6 têtes autour de la cible, avec 2 missiles en réserve.','Fires the Voevoda missile: 6 warheads around the target, with 2 missiles in reserve.'],
  l:()=>[['Deux missiles en réserve, au lieu d’un.','Two missiles in reserve, instead of one.'],['Le porteur n’est abattable qu’en fin de descente ; ensuite 2 tirs de Patriot par tête.','The carrier can only be shot down late in its descent; after that 2 Patriot shots per warhead.'],NOPW('silo')]},
 apdlab:{c:()=>[...(typeof ENC_B.apdlab.c==='function'?ENC_B.apdlab.c():ENC_B.apdlab.c),[['Aveugler les satellites','Blind satellites'],[`Alimenté, il brouille les satellites ennemis à moins de ${cs(typeof KRS_R==='number'?KRS_R:1000)} cases : ils ne voient plus rien.`,`When powered, it jams enemy satellites within ${cs(typeof KRS_R==='number'?KRS_R:1000)} tiles: they see nothing.`],null]]},
 power:{l:()=>[['Quand l’énergie manque, la production, les défenses, les puits, la minicarte et les satellites s’arrêtent.','When power runs short, production, defenses, wells, the minimap and satellites stop.'],['Un hacker Sandworm ennemi peut couper le courant de toute la base depuis une centrale.','An enemy Sandworm hacker can cut power to the whole base from a power plant.']]}
};
const EB=t=>FC()==='ru'&&ENC_BRU[t]?Object.assign({},ENC_B[t],ENC_BRU[t]):ENC_B[t];
const GRPB=[['base','Base','Base'],['res','Ressources','Resources'],['mil','Militaire','Military'],['def','Défense','Defense'],['inf','Infrastructure','Infrastructure'],['city','En ville','In the city']];
const lvOfB=t=>BT[t].city?0:t==='hq'?1:t==='pont'?sbLv('jetee'):sbLv(t);
function catalogB(){const o={};for(const g of GRPB)o[g[0]]=Object.keys(ENC_B).filter(t=>ENC_B[t].g===g[0]&&BT[t]).sort((a,b)=>lvOfB(a)-lvOfB(b)||BT[a].cost-BT[b].cost);return o}
/* ---------- chiffres d'un bâtiment, lus en direct ---------- */
function statB(t){
  const d=BT[t],b=BBEH(t),pw=d.city?0:t==='nuke'?-PB_(t):PWU[t]||0,s={cost:d.cost||null,lv:lvOfB(t)||null,t:d.cost?d.bt:null,hp:d.hp,gen:pw<0?-pw:null,use:pw>0?pw:null,sz:t==='gate'?3:d.w*d.h,sight:t==='pipe'||t==='wall'||t==='gate'||t==='pont'||t==='plateforme'||d.city?null:d.sight/TS};
  const h=(k,r)=>b&&b!=='apd'&&canT('b',t,k,r)?hitDmg('b',t,k,r):null;
  s.dV=h('u','htank');s.dI=h('u','rifle');s.dJ=h('u','heli');s.dD=h('u','drone');
  const mx=Math.max(s.dV||0,s.dI||0,s.dJ||0);s.cd=b&&b!=='apd'?d.cd:null;s.dps=s.cd?mx/s.cd:null;
  s.rng=b==='apd'?APD_R/TS:b?d.rng/TS:t==='bunker'?(UT.jav.rng+45)/TS:null;
  s.area=t==='nlaunch'?NB_R/TS:t==='silo'?AREA('bmis').R/TS:t==='nuke'?NUKE_R/TS:null;
  s.inc=t==='offshore'?OFS_PAY.oil*2*OFSK():t==='mine'?MINE_RATE*60:t==='well'?OIL_PAY*60/OIL_CYCLE:t==='gaswell'?GAS_PAY*60/OIL_CYCLE:t==='bank'?BANK_RATE*60:null;
  s.pay=s.inc&&s.cost?s.cost/s.inc*60:null;
  s.heal=t==='port'?PORT_RR():t==='hospital'?HOSP_RR:t==='repairbay'?RB_RATE:t==='airport'?AIR_RR:null;
  s.cap=t==='bunker'?BUNK_CAP:t==='airport'?EAPM():d.city?d.cap:null;
  s.rl=t==='nlaunch'?NL_RL:t==='silo'?UT.bmis.t:null;
  s.max=t==='turret'?TURRET_MAX:DEF_CAP[t]?DEF_CAP[t][0]:t==='spy'?SPY_MAX:null;
  return s;
}
const ROWSB=[['cost','Coût','Cost',v=>usd(v),-1],['lv','Niveau requis','Level required',v=>nf(v),0],['t','Construction','Build time',v=>sec(v),-1],['hp','PV','HP',v=>nf(v),1],
  ['gen','Énergie produite','Power produced',v=>nf(v)+' ⚡',1],['use','Énergie consommée','Power used',v=>nf(v)+' ⚡',-1],['inc','Revenu','Income',v=>nf(v)+'/min',1],['pay','Remboursé en','Pays for itself in',v=>sec(v),-1],
  ['dV','Dégâts : véhicule','Damage: vehicle',v=>n1(v),1],['dI','Dégâts : infanterie','Damage: infantry',v=>n1(v),1],['dJ','Dégâts : appareil','Damage: aircraft',v=>n1(v),1],['dD','Dégâts : drone','Damage: drone',v=>n1(v),1],
  ['cd','Cadence','Rate of fire',v=>T('1 tir / ','1 shot / ')+nf(v,2)+' s',-1],['dps','Dégâts par seconde','Damage per second',v=>nf(v),1],['rng','Portée','Range',tl,1],['area','Rayon d’explosion','Blast radius',tl,0],
  ['heal','PV rendus','HP restored',v=>nf(v)+T('/s','/s'),1],['cap','Places','Capacity',v=>nf(v),1],['rl','Préparation','Preparation',v=>sec(v),-1],['max','Maximum','Maximum',v=>nf(v),0],['sight','Vision','Vision',tl,1],
  ['sz','Emprise','Footprint',(v,t)=>t==='gate'?T('3 × 1 cases','3 × 1 tiles'):t?BT[t].w+' × '+BT[t].h+T(BT[t].w*BT[t].h>1?' cases':' case',BT[t].w*BT[t].h>1?' tiles':' tile'):nf(v),0]];
const EXPB={
  cost:s=>[`Le prix de ${n1(s.cost/UT.htank.cost)} char${s.cost/UT.htank.cost>=2?'s':''}. Le démolir rend la moitié.`,`The price of ${n1(s.cost/UT.htank.cost)} tank${s.cost/UT.htank.cost===1?'':'s'}. Demolishing it refunds half.`],
  lv:(s,t)=>{const r=window.__v357?window.__v357.LV_REQ:{};for(const k in r)if(r[k].includes(t)||t==='port'&&r[k].includes('airport'))return [`Exigé pour passer au niveau ${k}.`,`Required to reach level ${k}.`];return ['Niveau à atteindre pour le construire.','Level you must reach to build it.']},
  t:s=>[`Avec un bulldozer. À deux, ${sec(s.t/2)}.`,`With one bulldozer. With two, ${sec(s.t/2)}.`],
  hp:(s,t)=>{if(BT[t].city)return ['Seuls les chars, les avions, les lance-missiles et les missiles abîment les bâtiments de la ville.','Only tanks, planes, rocket launchers and missiles damage city buildings.'];if(t==='pipe')return ['Les unités ne visent pas les conduites, mais les explosions les abîment.','Units do not target pipelines, but explosions damage them.'];const z=duel('htank',3,'b',t,1);return z.win?[`Trois chars le rasent en ${sec(z.tk)}.`,`Three tanks level it in ${sec(z.tk)}.`]:['Trois chars n’en viennent pas à bout.','Three tanks cannot finish it.']},
  gen:s=>[`De quoi alimenter ${nf(Math.floor(s.gen/PWU.factory))} usine${s.gen/PWU.factory>=2?'s':''}.`,`Enough for ${nf(Math.floor(s.gen/PWU.factory))} ${s.gen/PWU.factory>=2?'factories':'factory'}.`],
  use:s=>s.use>PB_('power')?[`Il faut ${nf(Math.ceil(s.use/PB_('nuke')))} centrales nucléaires, ou ${nf(Math.ceil(s.use/PB_('power')))} centrales électriques.`,`It takes ${nf(Math.ceil(s.use/PB_('nuke')))} nuclear plants, or ${nf(Math.ceil(s.use/PB_('power')))} power plants.`]:[`${nf(s.use/PB_('power')*100)} % d’une centrale électrique.`,`${nf(s.use/PB_('power')*100)}% of a power plant.`],
  inc:(s,t)=>t==='mine'?[`Sur de l’or. Avec de l’argent, ${nf(s.inc*VAL.ag)} ; avec du cobalt, ${nf(s.inc*VAL.co)}.`,`On gold. With silver, ${nf(s.inc*VAL.ag)}; with cobalt, ${nf(s.inc*VAL.co)}.`]:t==='bank'?[`Avec ${BANK_HACK} hackers à l’intérieur.`,`With ${BANK_HACK} hackers inside.`]:[`${nf(t==='well'?OIL_PAY:GAS_PAY)} crédits toutes les ${sec(OIL_CYCLE)}.`,`${nf(t==='well'?OIL_PAY:GAS_PAY)} credits every ${sec(OIL_CYCLE)}.`],
  pay:()=>['Temps pour regagner son prix, sans compter la raffinerie ni les conduites.','Time to earn back its price, not counting the refinery or pipelines.'],
  dV:s=>[`Il en faut ${nf(Math.ceil(UT.htank.hp/s.dV-1e-9))} pour un char lourd.`,`It takes ${nf(Math.ceil(UT.htank.hp/s.dV-1e-9))} for a heavy tank.`],
  dI:s=>[`Il en faut ${nf(Math.ceil(UT.rifle.hp/s.dI-1e-9))} pour un fusilier.`,`It takes ${nf(Math.ceil(UT.rifle.hp/s.dI-1e-9))} for a rifleman.`],
  dJ:s=>[`Il en faut ${nf(Math.ceil(UT.heli.hp/s.dJ-1e-9))} pour un hélicoptère, ${nf(Math.ceil(UT.jet.hp/s.dJ-1e-9))} pour un avion de chasse.`,`It takes ${nf(Math.ceil(UT.heli.hp/s.dJ-1e-9))} for a helicopter, ${nf(Math.ceil(UT.jet.hp/s.dJ-1e-9))} for a fighter jet.`],
  dD:()=>[`Seulement si la balle touche : une fois sur ${nf(1/CIWS_KAMI)}.`,`Only if the bullet hits: once in ${nf(1/CIWS_KAMI)} shots.`],
  cd:()=>['Temps entre deux tirs.','Time between two shots.'],
  dps:(s,t)=>t==='ciws'?['Contre un appareil, pendant une rafale.','Against an aircraft, during a burst.']:['Contre la cible qui lui convient le mieux.','Against the target that suits it best.'],
  rng:(s,t)=>t==='bunker'?['Avec des antichars Javelin à l’intérieur. Les autres soldats tirent moins loin.','With Javelin soldiers inside. Other soldiers have a shorter range.']:[`Le char tire à ${cs(UT.htank.rng)} cases, le canon CAESAR à ${cs(UT.caesar.rng)}.`,`The tank fires at ${cs(UT.htank.rng)} tiles, the CAESAR gun at ${cs(UT.caesar.rng)}.`],
  area:(s,t)=>t==='nuke'?['Zone touchée si l’ennemi la détruit.','Area hit if the enemy destroys it.']:['Tout ce qui est dans ce rayon est touché, de moins en moins fort vers le bord.','Everything within this radius is hit, less and less towards the edge.'],
  heal:(s,t)=>t==='airport'?['Pour un avion garé. Un hélicoptère ou un TB2 est réparé 30 % plus vite.','For a parked plane. A helicopter or TB2 is repaired 30% faster.']:['Pour chaque unité à côté, toutes en même temps.','For each unit next to it, all at the same time.'],
  cap:(s,t)=>t==='airport'?['Avions de chasse et bombardiers. Les hélicoptères et TB2 ne comptent pas.','Fighter jets and bombers. Helicopters and TB2s do not count.']:['Nombre de soldats à l’intérieur.','Number of soldiers inside.'],
  rl:(s,t)=>t==='nlaunch'?['Pour une bombe, avec assez d’énergie et d’uranium.','For one bomb, with enough power and uranium.']:['Pour un missile, une fois acheté.','For one missile, once bought.'],
  max:()=>['Nombre autorisé par joueur, chantiers compris.','Number allowed per player, construction sites included.'],
  sight:()=>['Rayon de carte révélé, une fois le bâtiment terminé.','Radius of the map revealed, once the building is finished.'],
  sz:()=>['Place prise au sol. Il faut laisser une case libre autour.','Space taken on the ground. Leave one free tile around it.']
};
/* forces et faiblesses d'un bâtiment : duels d'une seule unité contre lui */
function matchB(t){
  const m=memo(),q='mb'+t;if(m[q])return m[q];const fA=SF.A||FC(),fD=SF.D||FC(),g=inF(fD,targets),st=[],wk=[],no=[],b=BBEH(t);if(t==='pipe'||BT[t].city)return m[q]={strong:[],weak:[],no:[]};
  const rv=fn=>inP(fD,fA,fn);
  for(const c of ['inf','veh','air','nav'])for(const [,x] of g[c]){
    const cost=inF(fD,()=>UT[x].cost),bx=inF(fD,()=>BEH(x)),cx=inF(fD,()=>isCons(x));
    const can=canT('b',t,'u',x),att=rv(()=>canDuel(x,'b',t)),s=att?rv(()=>duel(x,1,'b',t,1)):null;
    if(b&&!can)no.push(['u',x,c]);
    if(b&&can&&!(s&&s.win)){const z=s&&s.lost?s.tl:(shootDown('b',t,'u',x)||{}).t;if(z!=null&&VB(x)!=='bomber')st.push(['u',x,z,cost+(att?1e5:bx?5e4:0)])}
    if(s&&s.win&&!(s.lostW&&!cx))wk.push(['u',x,s.tk,(cost+600)*(s.tk+3)]);
    else if(att&&cx){const n=rv(()=>need(x,'b',t,1));if(n)wk.push(['u',x,0,(n*cost+600)*3,n])}
  }
  st.sort((a,b)=>b[3]-a[3]);wk.sort((a,b)=>a[3]-b[3]);
  return m[q]={strong:st.slice(0,9),weak:wk.slice(0,9),no};
}
/* ---------- dessin : vrais modèles du jeu ---------- */
function withCtx(g,fn){const o=ctx,l=NOLOD;try{ctx=g;NOLOD=true;fn()}catch(e){}finally{ctx=o;NOLOD=l}}
const BSP={};
/* bâtiment de la ville : modèle dessiné par cityModel2 */
const cityE=(t,team)=>Object.assign(fake('b',t,team),{id:1200,city:1,cargo:[],q:[],x:BT[t].w*TS/2,y:BT[t].h*TS/2});
function bspr(t,team,K){
  K=K||2.5;const k=t+team+(G?G.season:'')+'|'+K;if(BSP[k])return BSP[k];
  const d=BT[t],M=Math.max(70,((d.city?d.bh:BMH[t])||16)*KX+50),c=document.createElement('canvas');c.width=Math.ceil((d.w*TS+M*2)*K);c.height=Math.ceil((d.h*TS+M*2)*K);const g=c.getContext('2d');
  withCtx(g,()=>{g.setTransform(K,0,0,K,M*K,M*K);if(d.city)cityModel2(cityE(t,team),0,0);else MODELS[t](0,0,d.w*TS,d.h*TS,TC(team))});
  return BSP[k]={c,M,K};
}
/* objets sans modèle propre dans le jeu : mine, caisse, missile, satellite */
function artSp(g,t){
  const R=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  if(t==='lmine'){g.fillStyle='rgba(0,0,0,.4)';g.beginPath();g.ellipse(3,5,20,14,0,0,7);g.fill();g.fillStyle='#2c322c';g.beginPath();g.ellipse(0,2,20,15,0,0,7);g.fill();g.fillStyle='#4b554a';g.beginPath();g.ellipse(0,-1,20,15,0,0,7);g.fill();g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=1.2;g.beginPath();g.ellipse(0,-1,12,9,0,0,7);g.stroke();for(let i=0;i<6;i++){const a=i*1.047;g.fillStyle='#2c322c';g.beginPath();g.arc(Math.cos(a)*16,-1+Math.sin(a)*11.6,1.7,0,7);g.fill()}g.fillStyle='#ff6a57';g.beginPath();g.ellipse(0,-2,4.4,3.4,0,0,7);g.fill()}
  else if(t==='kpat'){g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(3,15,24,7,0,0,7);g.fill();R(-22,-12,44,26,'#5b6647');R(-22,-12,44,5,'#6f7b58');for(const x of [-22,-2,18])R(x,-12,4,26,'#414a33');R(-14,-3,12,9,'#dfe3d6');R(-12,-1,8,2,'#42a8ff');R(-12,3,8,1.4,'#8a917f');g.strokeStyle='#cfd5c8';g.lineWidth=1;g.beginPath();g.moveTo(-20,-12);g.lineTo(0,-23);g.lineTo(20,-12);g.stroke()}
  else if(t==='bmis'){g.save();g.rotate(-.5);g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(4,9,27,4,0,0,7);g.fill();R(-24,-5,38,10,'#e4e7df');R(-24,2,38,3,'#b9beb3');g.fillStyle='#c0392b';g.beginPath();g.moveTo(14,-5);g.quadraticCurveTo(24,-4,29,0);g.quadraticCurveTo(24,4,14,5);g.fill();R(-6,-5,3,10,'#42a8ff');g.fillStyle='#6a7266';for(const s of [-1,1]){g.beginPath();g.moveTo(-24,s*4);g.lineTo(-30,s*12);g.lineTo(-22,s*12);g.lineTo(-13,s*4);g.fill()}R(-28,-3,4,6,'#3a413a');g.restore()}
  else{g.save();g.rotate(-.35);for(const s of [-1,1]){const x=s<0?-30:10;R(x,-7,20,14,'#2f6ba3');g.strokeStyle='#8fc3ee';g.lineWidth=.6;for(let i=0;i<=4;i++){g.beginPath();g.moveTo(x+i*5,-7);g.lineTo(x+i*5,7);g.stroke()}g.beginPath();g.moveTo(x,0);g.lineTo(x+20,0);g.stroke()}R(-10,-1,20,2,'#aab0a6');R(-7,-9,14,18,'#d9ddd2');R(-7,4,14,5,'#b6bbae');R(-7,-2,14,2.4,'#e6b53c');g.fillStyle='#eef1ea';g.beginPath();g.arc(0,13,6,0,3.1416);g.fill();g.restore()}
}
function thumb(cv,k,t){if(t==='pont')t='jetee';if(window.__vig&&!(k==='b'&&BT[t].city)&&!cv.__v0){const f=FC();__vig.dessine(cv,t,f,Math.min(3,devicePixelRatio||1)*encZ(),.94,()=>{cv.__v0=1;try{withFac(f,()=>thumb(cv,k,t))}finally{cv.__v0=0}});return}
  if(k==='u'&&ENC_U[t]&&ENC_U[t].sp&&t!=='tgev'){const f=fit(cv),z=Math.min(f.w/70,f.h/46);f.g.setTransform(f.r*z,0,0,f.r*z,f.r*f.w/2,f.r*f.h/2);artSp(f.g,t);return}
  const w=cv.clientWidth||64,h=cv.clientHeight||46,r=Math.min(3,devicePixelRatio||1)*encZ();cv.width=Math.round(w*r);cv.height=Math.round(h*r);
  if(k==='b'&&BT[t].city){const d=BT[t],s=bspr(t,NEU),w0=d.w*TS,h0=d.h*TS,H0=(d.bh||16)+8,W=(w0+h0)*IA+12,H=(w0+h0)*IB+H0+14,z=Math.min(cv.width/W,cv.height/H),g=cv.getContext('2d');isoG(g,z,cv.width/2-(w0-h0)/2*IA*z,(cv.height-H*z)/2+(H0+4)*z);g.drawImage(s.c,-s.M,-s.M,w0+s.M*2,h0+s.M*2);g.setTransform(1,0,0,1,0,0);return}
  let th;try{const key=FC()+'|'+k+'|'+t+'|'+(G?G.season:'')+'|'+thumbK();th=ETH[key]||(ETH[key]=noCache(t,()=>k==='b'?sbThumb(t):uThumb(t)))}catch(e){return}if(!th||!th.w)return;
  const s=Math.min(cv.width/th.w,cv.height/th.h)*.94;cv.getContext('2d').drawImage(th.c,th.x0,th.y0,th.w,th.h,(cv.width-th.w*s)/2,(cv.height-th.h*s)/2,th.w*s,th.h*s);
}
function fit(cv){const r=Math.min(3,devicePixelRatio||1)*encZ(),w=cv.clientWidth,h=cv.clientHeight,W2=Math.round(w*r),H2=Math.round(h*r);if(cv.width!==W2||cv.height!==H2){cv.width=W2;cv.height=H2}return {g:cv.getContext('2d'),w,h,r}}
function ground(g,x0,y0,x1,y1){
  g.fillStyle='#26332a';g.fillRect(x0,y0,x1-x0,y1-y0);
  g.strokeStyle='rgba(221,230,217,.06)';g.lineWidth=1;g.beginPath();
  for(let x=Math.floor(x0/TS)*TS;x<x1;x+=TS){g.moveTo(x,y0);g.lineTo(x,y1)}for(let y=Math.floor(y0/TS)*TS;y<y1;y+=TS){g.moveTo(x0,y);g.lineTo(x1,y)}g.stroke();
}
function shotDraw(g,b){
  const mis=b.k==='missile'||b.k==='patriot'||b.k==='jav';g.save();g.translate(b.x,b.y);g.rotate(b.a||0);
  if(mis){const q=g.createLinearGradient(-46,0,0,0);q.addColorStop(0,'rgba(230,232,226,0)');q.addColorStop(1,'rgba(230,232,226,.6)');g.fillStyle=q;g.fillRect(-46,-1.6,44,3.2);g.fillStyle='#ffcf6a';g.fillRect(-7,-1.8,4,3.6);g.fillStyle='#f3f5ef';g.fillRect(-4,-1.6,10,3.2);g.fillStyle=b.k==='missile'?'#5db4ff':'#ff6a57';g.fillRect(4,-1.6,3,3.2)}
  else{g.fillStyle='#ffd98a';g.fillRect(-7,-.9,11,1.8)}
  g.restore();
}
/* v285 : salve de leurres dans les démonstrations (12 points qui s'écartent, traînées blanches) */
function flDraw(g,L,t){if(!L)return;g.save();for(const f of L){const age=t-f.t;if(age<0||age>4.2)continue;for(let j=0;j<12;j++){const sd=j%2?1:-1,k=j>>1,an=f.a+sd*(Math.PI/2+.1+k*.3),v=75+k*16,e=(1-Math.exp(-1.5*age))/1.5,x=f.x+Math.cos(an)*v*e+Math.cos(f.a)*40*e,y=f.y+Math.sin(an)*v*e+Math.sin(f.a)*40*e+3*age*age,fd=age>3.6?(4.2-age)/.6:1;
    g.globalCompositeOperation='source-over';g.strokeStyle=`rgba(246,247,246,${.55*fd})`;g.lineWidth=2+age*5;g.beginPath();g.moveTo(f.x,f.y);g.lineTo(x,y);g.stroke();
    g.globalCompositeOperation='lighter';const r=(9+4*Math.sin(t*38+j))*fd,gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(255,255,240,1)');gr.addColorStop(.35,'rgba(255,210,110,.75)');gr.addColorStop(1,'rgba(255,120,30,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill()}}
  g.restore();g.globalCompositeOperation='source-over'}
function boomDraw(g,X,t){for(const x of X){const q=(t-x.t)/(x.r>30?.9:.4);if(q<0||q>1)continue;const r=x.r*(.35+.65*Math.sqrt(q));
  const c=g.createRadialGradient(x.x,x.y,0,x.x,x.y,r);c.addColorStop(0,`rgba(255,236,170,${1-q})`);c.addColorStop(.45,`rgba(255,140,50,${.8*(1-q)})`);c.addColorStop(1,'rgba(70,60,50,0)');g.fillStyle=c;g.beginPath();g.arc(x.x,x.y,r,0,7);g.fill()}}
function wreck(g,e){g.save();g.translate(e.x,e.y);g.fillStyle='rgba(8,9,8,.62)';const r=e.k==='b'?Math.max(e.w,e.h)*TS*.45:e.r*1.3;g.beginPath();g.ellipse(0,0,r,r*.72,0,0,7);g.fill();g.restore()}
function drawB(g,e){const d=BT[e.type];let ok=true;const b={...e,id:e.id||1200,k:'b',x:(e.tx+d.w/2)*TS,y:(e.ty+d.h/2)*TS,w:d.w,h:d.h,prog:1,q:e.q||[],cargo:e.cargo||[],conn:e.conn??1,dead:false};
  withCtx(g,()=>{try{drawBld(b)}catch(x){ok=false}});if(ok&&e.hp<e.mhp){const x=e.tx*TS,y=e.ty*TS;g.fillStyle='rgba(0,0,0,.6)';g.fillRect(x,y-10,d.w*TS,5);g.fillStyle=e.hp>e.mhp*.5?'#6fd08c':e.hp>e.mhp*.25?'#e6b53c':'#ff6a57';g.fillRect(x,y-10,d.w*TS*e.hp/e.mhp,5)}return ok}
function entDraw(g,e){
  if(e.k==='b'&&e.type==='gate'){withCtx(g,()=>drawGate3({...e,id:null,gd:[0,1]}));if(e.hp<e.mhp){g.fillStyle='rgba(0,0,0,.6)';g.fillRect(e.x-24,e.y-62,48,5);g.fillStyle=e.hp>e.mhp*.5?'#6fd08c':'#e6b53c';g.fillRect(e.x-24,e.y-62,48*e.hp/e.mhp,5)}return}
  if(e.k==='b'&&!BT[e.type].city&&drawB(g,e))return;
  if(e.k==='b'){const s=bspr(e.type,e.team,e.hk),d=BT[e.type],x=e.tx*TS,y=e.ty*TS;g.drawImage(s.c,x-s.M,y-s.M,d.w*TS+s.M*2,d.h*TS+s.M*2);
    if(!d.city)withCtx(g,()=>{g.save();try{bldDyn({...e,x:d.w*TS/2+x,y:d.h*TS/2+y,q:[],cargo:[]},x,y,d.w*TS,d.h*TS,TC(e.team))}finally{g.restore()}});
    if(e.hp<e.mhp){g.fillStyle='rgba(0,0,0,.6)';g.fillRect(x,y-10,d.w*TS,5);g.fillStyle=e.hp>e.mhp*.5?'#6fd08c':e.hp>e.mhp*.25?'#e6b53c':'#ff6a57';g.fillRect(x,y-10,d.w*TS*e.hp/e.mhp,5)}}
  else withCtx(g,()=>drawUnit(e));
}
/* ---------- boucle d'animation : une seule, arrêtée si fermée ou hors de l'écran ---------- */
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
function play(cv,A,onEnd){
  halt();let last=performance.now(),vis=true,pause=false;const C_=ctxNow();
  const io='IntersectionObserver' in window?new IntersectionObserver(e=>{vis=e[e.length-1].isIntersecting;if(vis)last=performance.now()}):null;if(io)io.observe(cv);
  const fr=now=>{if(ENC.run!==R_)return;ENC.raf=requestAnimationFrame(fr);const dt=Math.min(.1,(now-last)/1000);last=now;if(!vis||pause||document.hidden)return;
    ctxRun(C_,()=>{let r=dt;while(r>1e-5){const s=Math.min(1/60,r);A.step(s);r-=s}A.draw()});if(A.over&&ctxRun(C_,()=>A.over())){halt();if(onEnd)onEnd()}};
  const R_=ENC.run={io,set pause(v){pause=v;last=performance.now()},get pause(){return pause}};ENC.raf=requestAnimationFrame(fr);return R_;
}
function halt(){if(ENC.run){if(ENC.run.io)ENC.run.io.disconnect();ENC.run=null}cancelAnimationFrame(ENC.raf)}
/* ---------- démo de la fiche : un vol complet ---------- */
const PH=[['Décollage','Takeoff'],['Frappe','Strike'],['Retour','Return'],['Recharge','Reload']];
function jetDemo(cv,ui){
  const AX=0,AY=-147,RY=0,TX=1150;let u,tg,B,X,ph,t,tm;
  const reset=()=>{const F=foeTeam();t=0;tm=0;ph=0;B=[];X=[];u={...fake('u','jet',0),id:1009,x:24,y:RY,a:0,ta:0,ak:0,ammo:UT.jet.missiles,cd:0,v:0,mv:1,order:null,path:null,taxi:{roll:1}};
    tg=[-1,0,1].map((i,n)=>({...fake('u','htank',F),id:1030+n,x:TX+Math.abs(i)*22,y:RY+i*52,a:Math.PI,ta:Math.PI,order:null,path:null,mv:0}))};
  reset();
  const W=BT.airport.w*TS;
  function step(dt){
    t+=dt;tm+=dt;
    if(ph===0){u.v=Math.min(UT.jet.sp,u.v+(u.x<W?120:200)*dt);u.x+=u.v*dt;u.ak=clamp((u.x-W*.5)/(W*.6),0,1);if(u.ak>=1)u.taxi=null;if(u.x>W+60&&u.v>=UT.jet.sp){ph=1;tm=0}}
    else if(ph===1){u.cd-=dt;let e=null,bd=1e9;for(const q of tg)if(q.hp>0){const d=dist(u.x,u.y,q.x,q.y);if(d<bd){bd=d;e=q}}
      if(!e||u.ammo<=0){ph=2;tm=0}else{jetGo(u,e.x,e.y,UT.jet.sp,dt);if(u.cd<=0&&jetAim(u,e)){B.push({x:u.x+Math.cos(u.a)*8,y:u.y+Math.sin(u.a)*8,tg:e,sp:JET_MSP,j:1,dmg:UT.jet.dmg});u.ammo--;u.cd=JET_CD}}}
    else if(ph===2){const ex=W+190,far=!u.fin&&(u.x>ex+20);if(!u.fin){jetGo(u,ex,RY,UT.jet.sp,dt);if(dist(u.x,u.y,ex,RY)<60&&Math.cos(u.a)<-.5)u.fin=1;if(u.x<ex-60)u.fin=1}
      else{const k=clamp((u.x-(W-40))/230,0,1);u.ak=k;const sp=90+(UT.jet.sp*.6-90)*k;u.a+=clamp(wrapA(Math.PI-u.a),-2.2*dt,2.2*dt);u.x-=sp*dt;u.y+=(RY-u.y)*Math.min(1,dt*4);if(u.x<=W-90){ph=3;tm=0;u.ak=0}}}
    else{const q=clamp(tm/3,0,1);u.ammo=Math.floor(UT.jet.missiles*q);if(tm>4)reset()}
    for(let i=B.length-1;i>=0;i--){const b=B[i],e=b.tg,dx=e.x-b.x,dy=e.y-b.y,d=Math.hypot(dx,dy),s=b.sp*dt;b.a=Math.atan2(dy,dx);
      if(d<=s+3){B.splice(i,1);X.push({x:b.x,y:b.y,t,r:20});if(e.hp>0){e.hp-=b.dmg;if(e.hp<=0)X.push({x:e.x,y:e.y,t,r:38})}}else{b.x+=dx/d*s;b.y+=dy/d*s}}
  }
  function draw(){
    const f=fit(cv),g=f.g;if(!f.w)return;const z=clamp(f.w/520,.72,1.5),vw=f.w/z,vh=f.h/z;
    const look=ph===1?clamp((TX-u.x)*.4,-120,120):ph===3?20:Math.cos(u.a)*70;u.cx=u.cx==null?u.x+look:u.cx+(u.x+look-u.cx)*.12;
    const x0=u.cx-vw/2-60,R=vw/2/(2*IA)+vh/2/(2*IB);isoG(g,f.r*z,f.r*(f.w/2-IA*u.cx*z),f.r*(f.h/2-IB*u.cx*z));
    ground(g,u.cx-R,-R,u.cx+R,R);
    if(x0<W+90)entDraw(g,{...fake('b','airport',0),tx:AX/TS,ty:AY/TS,id:1005,a:0});
    for(const e of tg)e.hp>0?entDraw(g,e):wreck(g,e);
    entDraw(g,u);for(const b of B)shotDraw(g,b);boomDraw(g,X,t);
    const fast=ph===3?Math.round(RLD/3):1;
    ui(ph,u.ammo,ph===3?T('accéléré ×','sped up ×')+fast:T('vitesse réelle','real speed'),ph===3?RLD*(1-clamp(tm/3,0,1)):null);
  }
  return {step,draw,still(){for(let i=0;i<9000&&!(ph===1&&u.ammo===UT.jet.missiles-2);i++)step(1/60);u.cx=null;draw()}};
}
/* ---------- scène de duel : sert aux démos et au simulateur ---------- */
const CAM=()=>({x:null,z:null});
function camTo(cam,x,y,z,k){if(cam.x==null){cam.x=x;cam.y=y;cam.z=z}else{cam.x+=(x-cam.x)*k;cam.y+=(y-cam.y)*k;cam.z+=(z-cam.z)*k}}
function begin(cv,cam){const f=fit(cv);if(!f.w)return null;const z=cam.z,vw=f.w/z,vh=f.h/z,x0=cam.x-vw/2,y0=cam.y-vh/2;const R=vw/2/(2*IA)+vh/2/(2*IB);isoG(f.g,f.r*z,f.r*(f.w/2-IA*(cam.x-cam.y)*z),f.r*(f.h/2-IB*(cam.x+cam.y)*z));ground(f.g,cam.x-R,cam.y-R,cam.x+R,cam.y+R);return Object.assign(f,{x0,y0,vw,vh,z})}
/* une unité furtive ennemie est dessinée pâle tant qu'elle n'a pas tiré */
function unitShow(g,S,u){
  const hid=hides(u.type)&&!(u.rev>S.t),c=Object.assign({},u,{rev:u.rev>S.t||u.side?1e12:0,mv:u.mv||0,lf:u.lf!=null&&S.t-u.lf<.12?G.t:-9,cargo:[],tg:null,hold:false});
  if(u.type==='ugv')c.mn=2;if(hid&&u.side)g.globalAlpha=.45;entDraw(g,c);g.globalAlpha=1;
}
function mslDraw(g,m){const p=m.t/m.dur,x=m.x0+(m.x1-m.x0)*p,y=m.y0+(m.y1-m.y0)*p,h=Math.min(170,m.h*.6)*4*p*(1-p),q=Math.max(0,p-.04),xq=m.x0+(m.x1-m.x0)*q,yq=m.y0+(m.y1-m.y0)*q-Math.min(170,m.h*.6)*4*q*(1-q),big=m.kind==='icbm';
  g.fillStyle='rgba(0,0,0,.28)';g.beginPath();g.ellipse(x,y,big?10:4,big?4:2,0,0,7);g.fill();
  const hq=y-0-yq,D9=isoD(x-xq,m.y0+(m.y1-m.y0)*(p-q)-m.y0,h-(m.y0+(m.y1-m.y0)*q-yq)),an=D9[0]||0,k=big?2.4:m.kind==='bomb'?1.6:1;g.save();isoStand(g,x-h*UPK,y-h*UPK);g.rotate(an);
  if(m.kind!=='bomb'&&m.kind!=='shell'){const w=g.createLinearGradient(-60*k,0,0,0);w.addColorStop(0,'rgba(235,235,228,0)');w.addColorStop(1,'rgba(235,235,228,.65)');g.fillStyle=w;g.fillRect(-60*k,-1.6*k,58*k,3.2*k)}
  g.fillStyle=m.kind==='bomb'||m.kind==='shell'?'#1a1d1a':'#eef0ea';g.fillRect(-6*k,-1.7*k,11*k,3.4*k);g.fillStyle=m.kind==='shell'?'#ffb35a':'#c0392b';g.fillRect(4*k,-1.7*k,3*k,3.4*k);g.restore()}
function drawSim(cv,S,cam,o){
  o=o||{};const f0=fit(cv);if(!f0.w)return;
  const A=S.A.filter(u=>u.hp>0&&!u.ret),ref=A.length?A:S.A.slice(0,1),xs=[],ys=[];
  const ctr=u=>{if(u.side&&u.type==='jet'){xs.push(u.hx);ys.push(u.hy)}else{xs.push(u.x);ys.push(u.y)}};
  const lead=S.at==='jet'||S.at==='bomber'||isCons(S.at)?ref.reduce((a,b)=>b.x>a.x?b:a,ref[0]):null;
  if(lead)ctr(Object.assign({},lead,{x:Math.max(lead.x,-520)}));else for(const u of ref)ctr(u);
  for(const d of S.D){ctr(d);if(d.k==='b'){xs.push(d.x+d.w*TS*.6);ys.push(d.y-d.h*TS*.6,d.y+d.h*TS*.6)}}
  const x0=Math.min(...xs)-46,x1=Math.max(...xs)+46,y0=Math.min(...ys)-44,y1=Math.max(...ys)+44,z=clamp(.92*Math.min(f0.w/((x1-x0+y1-y0)*IA),f0.h/((x1-x0+y1-y0)*IB+40)),.2,f0.w>600?2.2:1.7);
  camTo(cam,(x0+x1)/2,(y0+y1)/2,z,.09);const f=begin(cv,cam),g=f.g;seaUnder(g,f,S);
  if(S.arm&&S.rD&&!o.noring){g.strokeStyle='rgba(255,106,87,.75)';g.setLineDash([8,7]);g.lineWidth=1.5/f.z;{const L=S.D.filter(d=>d.hp>0&&!d.sub),d=L[L.length>>1];if(d){g.beginPath();g.arc(d.x,d.y,S.rD,0,7);g.stroke()}}g.setLineDash([])}
  if(S.at==='jammer'||S.dtp==='jammer'&&S.arm){const L=S.at==='jammer'?S.A:S.D;g.strokeStyle='rgba(188,149,255,.8)';g.lineWidth=1.5/f.z;for(const d of L)if(d.hp>0){g.beginPath();g.arc(d.x,d.y,JAM_R*((S.t*.7)%1),0,7);g.stroke()}}
  for(const d of S.D)if(!(d.hp>0)&&!d.sub&&!d.boom)wreck(g,d);for(const u of S.A)if(!(u.hp>0)&&!u.boom&&!isCons(u.type))wreck(g,u);
  for(const c of S.C){g.strokeStyle='#e6b53c';g.lineWidth=3;const q=Math.min(1,c.t/.5);g.beginPath();g.moveTo(c.x0,c.y0);g.lineTo(c.x0+(c.x1-c.x0)*q,c.y0+(c.y1-c.y0)*q);g.stroke()}
  for(const d of S.D)if(d.hp>0&&d.k==='b')entDraw(g,Object.assign({},d,{tg:null}));
  if(o.under)o.under(g,S);
  for(const d of S.D)if(d.hp>0&&d.k==='u')unitShow(g,S,d);
  for(const u of S.A)if(u.hp>0){if(u.op){g.strokeStyle='rgba(230,181,60,.8)';g.lineWidth=1/f.z;g.beginPath();g.moveTo(u.op.x,u.op.y);g.lineTo(u.x,u.y);g.stroke()}if(u.lt0!=null&&S.t<u.lt0)continue;if(!(o.hideA&&!u.sub))unitShow(g,S,u)}
  for(const q of S.Z)if(S.t-q.t<.16){g.strokeStyle='rgba(120,255,190,.9)';g.lineWidth=2.4/f.z;g.beginPath();g.moveTo(q.x,q.y);g.lineTo(q.x1,q.y1);g.stroke()}
  for(const b of S.B)shotDraw(g,b);for(const m of S.M)mslDraw(g,m);boomDraw(g,S.X,S.t);flDraw(g,S.FL,S.t);
}
/* ---------- démos ---------- */
const X1=k=>k>1?T('accéléré ×','sped up ×')+nf(k,k<3?1:0):T('vitesse réelle','real speed');
/* une démo = {step,draw,still,spd()} ; celles-ci rejouent un duel en boucle */
function simDemo(cv,d,o){
  const at=typeof d[0]==='string'?d[0]:ENC.unit,a=typeof d[0]==='string'?d.slice(1):d,[nA,k,t,nD]=a,seed=duel(at,nA,k,t,nD).seed||1;
  const full=solve1(at,nA,k,t,nD,{seed}),len=(full.win?(full.t0||0)+full.tk:full.tEnd)+1.4,spd=len>14?Math.ceil(len/11):1;
  let S,cam,w;const reset=()=>{S=mkSim(at,nA,k,t,nD,{seed});cam=CAM();w=0};reset();
  return {step(dt){for(let i=0;i<spd;i++){S.step(dt);w+=dt;if(S.done)S.t+=dt}if(w>len+.6*spd)reset()},draw(){drawSim(cv,S,cam,o)},spd:()=>X1(spd),
    still(){for(let i=0;i<14000&&!S.hits&&!S.done;i++)S.step(1/60);this.draw()}};
}
const ease=q=>q<0?0:q>1?1:q*q*(3-2*q),lerp=(a,b,q)=>a+(b-a)*q;
const bar2=(g,x,y,w,q,c)=>{g.save();isoStand(g,x,y);x=y=0;g.fillStyle='rgba(0,0,0,.6)';g.fillRect(x-w/2,y,w,5);g.fillStyle=c||'#e6b53c';g.fillRect(x-w/2,y,w*clamp(q,0,1),5);g.restore()};
const uAt=(t,x,y,a,ex)=>Object.assign({...fake('u',t,0),id:1100,x,y,a,ta:a},ex);
const bAt=(t,x,y,ex)=>{const d=BT[t];return Object.assign({...fake('b',t,0),id:1200,x,y,tx:x/TS-d.w/2,ty:y/TS-d.h/2},ex)};
/* scène écrite à la main : durée, accélération, cadrage (largeur, hauteur en px du jeu) et dessin en fonction du temps */
function scene(cv,len,spd,vw,vh,fn,cxy){let t=0;const cam=CAM();return {step(dt){t+=dt;if(t>len)t=0},draw(){const f=fit(cv);if(!f.w)return;const z=Math.min(f.w/((vw+vh)*IA),f.h/((vw+vh)*IB+30))*1.08;cam.x=cxy?cxy(t)[0]:0;cam.y=cxy?cxy(t)[1]:0;cam.z=z;const q=begin(cv,cam);fn(q.g,t,q)},spd:()=>typeof spd==='function'?spd(t):X1(spd),still(){t=len*.55;this.draw()}}}
const SCN={
plateforme:cv=>scene(cv,12,1,300,230,(g,t,f)=>{g.fillStyle='#4f5b35';g.fillRect(f.x0,f.y0,f.vw,f.vh);g.fillStyle='#7a6142';g.fillRect(-68,f.y0,136,f.vh);g.fillStyle='#4a3623';g.fillRect(-60,f.y0,120,f.vh);g.fillStyle='#38281a';g.fillRect(-60,f.y0,16,f.vh);
    const D=(x,q,a,b)=>{if(q<=0)return;g.save();g.translate(x,0);g.globalAlpha=Math.min(1,q);if(q>=1){g.fillStyle='#8f8b81';if(a)g.fillRect(-56,-15,26,30);if(b)g.fillRect(30,-15,26,30)}g.fillStyle='#a19d93';g.fillRect(-32,-32,64,64);g.strokeStyle='#5f5c56';g.lineWidth=1.2;g.strokeRect(-32,-32,64,64);g.beginPath();g.moveTo(0,-32);g.lineTo(0,32);g.moveTo(-32,0);g.lineTo(32,0);g.stroke();g.restore()};
    D(-32,t/2,1,0);D(32,(t-2.2)/2,0,1);if(t>7.6){g.globalAlpha=Math.min(1,(t-7.6)*1.4);entDraw(g,bAt('turret',-16,-16,{a:-.4,prog:1}));g.globalAlpha=1}if(t>4.6)entDraw(g,uAt('tank',lerp(-150,150,clamp((t-4.6)/5.6,0,1)),14,0,{mv:t<10.2?1:0}))},()=>[0,0]),
jetee:cv=>scene(cv,14,1,470,220,(g,t,f)=>{seaFill(g,f.x0,f.y0-400,f.x0+f.vw+500,f.y0+f.vh+400,1);g.fillStyle='#c9b283';g.fillRect(f.x0-300,f.y0-400,150-f.x0,f.vh+800);g.fillStyle='#4f5b35';g.fillRect(f.x0-300,f.y0-400,132-f.x0,f.vh+800);
    const B=(x,a)=>{g.save();g.globalAlpha=a;g.translate(x,0);g.fillStyle='#8f9aa0';g.beginPath();g.moveTo(-58,-13);g.lineTo(-46,-20);g.lineTo(58,-20);g.lineTo(58,20);g.lineTo(-46,20);g.lineTo(-58,13);g.closePath();g.fill();g.fillStyle='#585e62';g.fillRect(-58,-12,116,24);for(const q of [-34,-8,18,44])for(const s of [-16,16]){g.fillStyle='#d9d8d0';g.beginPath();g.arc(q,s,4.4,0,7);g.fill();g.fillStyle='#b2322a';g.beginPath();g.arc(q,s,2.4,0,7);g.fill()}g.fillStyle='#42a8ff';g.fillRect(4,-19,12,7);g.fillStyle='#424d59';g.fillRect(-56,-19,7,38);g.restore()},
      P=(x0,x1,q)=>{if(q<=0)return;const x=x1+(x0-x1)*q;g.fillStyle='#424d59';g.fillRect(x,-10,x1-x,20);g.fillStyle='#6a7075';g.fillRect(x,-8,x1-x,16);g.fillStyle='#e6e2d2';for(let i=x+4;i<x1-6;i+=14)g.fillRect(i,-.8,7,1.6)};
    B(-44,1);B(142,clamp(t/2.4,.15,1));P(-166,-98,clamp((t-2.6)/1.6,0,1));P(14,88,clamp((t-4)/1.6,0,1));
    if(t>5.6)for(let i=0;i<3;i++){const x=lerp(-214,150,clamp((t-5.6-i*.9)/5.6,0,1));if(x>-213)entDraw(g,uAt(['htank','ifv','htank'][i],x-(x>149?i*30:0),0,0,{mv:x<149?1:0}))}},()=>[0,0]),

drague:cv=>scene(cv,13,1,430,190,(g,t,f)=>{ENG_FOND(g,f);const q=clamp((t-1.6)/8.4,0,1),n=Math.floor(q*6+.001),x=lerp(-230,-150,ease(t/1.4))+Math.min(1,q)*200;ENG_EAU(g,-116,-110+n*220/6,44);g.save();g.translate(x,0);g.fillStyle='#8f9ca6';g.fillRect(-46,-15,80,30);g.fillStyle='#5d6e7d';g.fillRect(-44,-13,76,26);g.fillStyle='#c4ced5';g.fillRect(-38,-10,22,20);g.fillStyle='#c99a22';g.fillRect(6,-3,48,6);g.fillRect(20,-13,5,26);g.save();g.translate(56,0);g.rotate(q>0&&q<1?t*5:0);g.fillStyle='#b8b3a6';for(let i=0;i<6;i++){g.rotate(1.047);g.fillRect(2,-1.5,7,3)}g.restore();g.restore();if(q>=1){const k=clamp((t-10.3)/2.4,0,1);entDraw(g,uAt('frigate',lerp(230,-60,k)+40,0,Math.PI,{mv:1,spd:UT.frigate.sp}))}},()=>[0,0]),
tunnel:cv=>scene(cv,11,1,430,190,(g,t,f)=>{ENG_FOND(g,f);const s=clamp((t-1.4)/4.6,0,1),x=lerp(-86,88,s),e=clamp((t-7)/1,0,1),w=clamp((t-7.6)/2,0,1);if(e<=0){g.strokeStyle='#5cc8ff';g.lineWidth=3;g.setLineDash([7,6]);g.beginPath();g.moveTo(-86,0);g.lineTo(x,0);g.stroke();g.setLineDash([])}else{g.fillStyle='#6b5034';g.fillRect(-100,-20,200*e,40);if(w>0)ENG_EAU(g,-116,lerp(-110,116,w),34);if(e<1){g.fillStyle='rgba(255,170,80,.8)';g.beginPath();g.arc(-100+200*e,0,26,0,7);g.fill()}}
    if(t<7){g.save();g.translate(x,0);g.globalAlpha=t<1.4?1:.45;g.fillStyle='#4f5636';g.fillRect(-20,-10,32,20);g.fillStyle='#c99a22';g.fillRect(12,-11,6,22);g.fillStyle='#8b8f90';g.fillRect(18,-9,3,18);g.restore()}},()=>[0,0]),

  heal(cv){const me=ENC.unit,D=UT[me],mech=me==='mech',pt=mech?'htank':'rifle',n=me==='ambulance'?5:mech?1:3,M=UT[pt].hp,L=[...Array(n)].map((_,i)=>({x:me==='ambulance'?Math.cos(i*1.26)*62:mech?30:26+(i%2)*16,y:me==='ambulance'?Math.sin(i*1.26)*52:(i-(n-1)/2)*30}));
    const per=(M*.65)/D.heal,tot=me==='ambulance'?per:per*n,k=tot>9?Math.ceil(tot/8):1,len=1.4+tot/k+1.2;
    return scene(cv,len,k,250,150,(g,t)=>{const q=Math.max(0,t-1.4)*k;L.forEach((p,i)=>{const h=Math.min(M,M*.35+D.heal*(me==='ambulance'?q:clamp(q-i*per,0,per)));entDraw(g,uAt(pt,p.x,p.y,-.5,{id:1101+i,hp:h}))});
      const mx=lerp(-120,me==='ambulance'?0:-6,ease(t/1.3));g.strokeStyle=mech?'rgba(230,181,60,.45)':'rgba(111,208,140,.45)';g.lineWidth=1;g.setLineDash([4,4]);g.beginPath();g.arc(mx,0,D.hr,0,7);g.stroke();g.setLineDash([]);entDraw(g,uAt(me,mx,0,0,{mv:t<1.3?1:0,hl:t>1.4?G.t:-9}))})},
  rep(cv){const d=BT.barracks,R=REP_RATE*HPK,need=d.hp*.65/R,k=need>9?Math.ceil(need/8):1,len=1.5+need/k+1.2;return scene(cv,len,k,260,170,(g,t)=>{const q=Math.max(0,t-1.5)*k,h=Math.min(d.hp,d.hp*.35+R*q);entDraw(g,bAt('barracks',30,6,{hp:h}));const x=lerp(-130,-28,ease(t/1.4));if(t>1.5&&h<d.hp){g.strokeStyle='rgba(111,208,140,.8)';g.lineWidth=2;g.beginPath();g.moveTo(x+10,20);g.lineTo(18,6);g.stroke()}entDraw(g,uAt('rep',x,20,0,{mv:t<1.4?1:0}))})},
  doz(cv){const d=BT.power,k=Math.max(1,Math.round(d.bt/7)),len=1.5+d.bt/k+1.3;return scene(cv,len,k,270,180,(g,t)=>{const q=clamp((t-1.5)*k/d.bt,0,1),e=bAt('power',34,6),x=e.tx*TS,y=e.ty*TS,w=d.w*TS,h=d.h*TS;g.fillStyle='rgba(0,0,0,.28)';g.fillRect(x,y,w,h);g.strokeStyle='#e6b53c';g.setLineDash([6,5]);g.strokeRect(x,y,w,h);g.setLineDash([]);
      g.save();g.beginPath();const top=y-60,tot=h+64;g.rect(x-30,top+tot*(1-q),w+80,tot*q+30);g.clip();entDraw(g,e);g.restore();if(q<1)bar2(g,34,y-18,w,q);entDraw(g,uAt('doz',lerp(-140,-16,ease(t/1.4))+(q>0&&q<1?Math.sin(t*7)*2:0),18,0,{mv:t<1.4?1:0}))})},
  harv(cv){const cap=UT.harv.cap,fill=cap/16,trip=230/UT.harv.sp,k=Math.max(1,Math.round((fill+trip*2)/11)),a=fill/k,b=trip/k,len=a+2*b+1.2;return scene(cv,len,k,400,190,(g,t)=>{
      for(let i=0;i<26;i++){const x=-140+Math.sin(i*12.9)*40,y=Math.sin(i*7.3+1)*62;g.fillStyle=i%3?'#e6b53c':'#b98a22';g.beginPath();g.ellipse(x,y,5+(i%3),3.4,0,0,7);g.fill()}
      entDraw(g,bAt('hq',140,0));let x=-140,ang=0,ld=1;if(t<a)ld=t/a;else if(t<a+b)x=lerp(-140,78,(t-a)/b);else if(t<a+b+.8){x=78;ld=0}else{x=lerp(78,-140,clamp((t-a-b-.8)/b,0,1));ang=Math.PI;ld=0}
      entDraw(g,uAt('harv',x,20,ang,{load:ld*cap,mv:t>a?1:0}));bar2(g,x,-8,44,ld);if(t>a+b&&t<a+b+1){g.fillStyle='#e6b53c';g.font='700 15px Barlow,sans-serif';g.textAlign='center';g.fillText('+'+nf(cap*VAL.or),78,-14-(t-a-b)*14)}})},
  mcv(cv){const d=BT.hq,k=Math.max(1,Math.round(d.bt/6)),len=1.8+d.bt/k+1.5;return scene(cv,len,k,280,190,(g,t)=>{const q=clamp((t-1.8)*k/d.bt,0,1),e=bAt('hq',0,8);if(q<1&&t<1.8+.4)entDraw(g,uAt('mcv',lerp(-170,0,ease(t/1.7)),8,0,{mv:t<1.7?1:0}));
      if(q>0){const y=e.ty*TS,top=y-70,tot=d.h*TS+74;g.save();g.beginPath();g.rect(-90,top+tot*(1-q),200,tot*q+30);g.clip();entDraw(g,e);g.restore();if(q<1)bar2(g,0,y-22,96,q)}})},
  hack(cv){const D=hk('barracks'),len=1.6+D+1.8,F=foeTeam();return scene(cv,len,1,250,160,(g,t)=>{const q=clamp((t-1.6)/D,0,1);entDraw(g,bAt('barracks',26,4,{team:q<1?F:0}));if(q>0&&q<1){g.strokeStyle='rgba(111,208,140,.95)';g.lineWidth=5;g.beginPath();g.arc(26,4,50,-1.57,-1.57+6.283*q);g.stroke()}
      entDraw(g,uAt('hacker',lerp(-120,-24,ease(t/1.5)),18,0,{mv:t<1.5?1:0}))})},
  van(cv){const len=8,F=foeTeam(),B=[['barracks',70,-44],['power',120,40],['factory',10,44]];return scene(cv,len,1,430,250,(g,t)=>{const b=t>4.4;if(!b)for(const q of B)entDraw(g,bAt(q[0],q[1],q[2],{team:F}));else for(const q of B)wreck(g,bAt(q[0],q[1],q[2]));
      if(!b)entDraw(g,uAt('tgev',lerp(-220,44,ease(t/3.4)),2,0,{disg:1,bomb:1,mv:t<3.4?1:0}));else{const q=(t-4.4)/2.4;if(q<1){const r=230*Math.sqrt(q),c=g.createRadialGradient(44,2,0,44,2,r);c.addColorStop(0,`rgba(255,250,220,${1-q})`);c.addColorStop(.5,`rgba(255,160,60,${.85*(1-q)})`);c.addColorStop(1,'rgba(90,70,50,0)');g.fillStyle=c;g.beginPath();g.arc(44,2,r,0,7);g.fill()}}})},
  chinook(cv){const len=12;return scene(cv,len,1,440,230,(g,t)=>{/* 1 arrive, 2 se pose pour l'infanterie, 3 accroche le char, 4 repart */
      const hx=t<2?lerp(-280,-90,ease(t/2)):t<5?-90:t<6.5?lerp(-90,70,ease((t-5)/1.5)):t<8.5?70:lerp(70,330,ease((t-8.5)/3)),ld=t>2&&t<5?Math.min(1,(t-2)/.7,(5-t)/.6):0,cab=t>6.5?Math.min(1,(t-6.5)/1.2):0,up=t>8.5;
      for(let i=0;i<4;i++){const s=2.7+i*.35,q=ease((t-s)/.8);if(q<1)entDraw(g,uAt('rifle',lerp(-150,-96,q),lerp(40+((i%2)*18),4,q)+(i>1?14*(1-q):0),-.6,{id:1120+i,mv:q>0?1:0}))}
      const tx=up?hx:70;entDraw(g,uAt('htank',tx,30,0,{id:1130}));if(cab){g.strokeStyle='rgba(20,22,20,.85)';g.lineWidth=1.2;for(const s of [-9,9]){g.beginPath();g.moveTo(hx+s*.4,0);g.lineTo(hx+s,lerp(0,28,cab));g.stroke()}}
      entDraw(g,uAt('chinook',hx,0,0,{lnd:ld,mv:1}))})},
  mine(cv){const F=foeTeam(),len=7,hit=170/UT.htank.sp,d=MINE_DMG*(1-(UT.htank.r+10)/(MINE_R*1.5));return scene(cv,len,1,300,150,(g,t)=>{const b=t>hit,x=Math.min(-150+UT.htank.sp*t,-150+UT.htank.sp*hit+(b?UT.htank.sp*(t-hit):0));if(!b){g.fillStyle='#3a413a';g.beginPath();g.arc(42,0,5.5,0,7);g.fill();g.fillStyle='#ff6a57';g.beginPath();g.arc(42,0,1.8,0,7);g.fill()}
      entDraw(g,uAt('htank',x,0,0,{team:F,hp:b?UT.htank.hp-d:UT.htank.hp,mv:1}));boomDraw(g,[{x:42,y:0,t:hit,r:40}],t)})},
  roof(cv){const s=simDemo(cv,['heli',2,'b','patriot',1]);return s},
  silo(cv){const F=foeTeam(),B=[[380,-40,'barracks'],[420,50,'power']],len=8.5;return scene(cv,len,1,600,280,(g,t)=>{entDraw(g,bAt('silo',0,0));const hit=5.5;for(const b of B)if(t<hit)entDraw(g,bAt(b[2],b[0],b[1],{team:F}));else wreck(g,bAt(b[2],b[0],b[1]));
      if(t>1&&t<hit)mslDraw(g,{x0:0,y0:0,x1:395,y1:5,t:t-1,dur:hit-1,h:240,kind:'icbm'});boomDraw(g,[{x:395,y:5,t:hit,r:MIS_R*.8}],t)},()=>[200,0])},
  ntrans(cv){const len=11,L=NVS.ntrans.L,dock=-L/2-6;return scene(cv,len,1,430,210,(g,t,f)=>{seaFill(g,f.x0,f.y0,0,f.y0+f.vh,1);
      const sx=t<2.4?lerp(-320,dock,ease(t/2.4)):t<6.6?dock:lerp(dock,-340,ease((t-6.6)/3.6)),mv=t<2.4||t>6.6;
      const P=[[64,-40,2.7],[88,-14,3.1],[64,14,3.5],[90,38,3.9]];let n=0;
      P.forEach(([x,y,s],i)=>{const q=ease((t-s)/.9);if(t>=s+.9){n++;return}entDraw(g,uAt('rifle',lerp(x,8,q),lerp(y,y*.25,q),Math.PI,{id:1140+i,mv:q>0?1:0}))});
      {const s=4.6,q=ease((t-s)/1.2);if(t<s+1.2)entDraw(g,uAt('htank',lerp(150,24,q),0,Math.PI,{id:1146,mv:q>0?1:0}));else n++}
      entDraw(g,uAt('ntrans',sx,0,t>6.6?Math.PI:0,{mv:mv?1:0,spd:mv?UT.ntrans.sp:0}));
      if(t>2.6&&t<6.6){g.fillStyle='#dfe8ea';g.font='700 13px Barlow,sans-serif';g.textAlign='center';g.fillText(T('À bord : ','Aboard: ')+n,dock,-34)}},()=>[-40,0])},
  barge(cv){const d=BT.offshore,len=13,ox=-150;return scene(cv,len,1,470,220,(g,t,f)=>{seaFill(g,f.x0,f.y0,150,f.y0+f.vh,1);
      g.fillStyle='rgba(12,14,16,.5)';g.beginPath();g.ellipse(ox,0,48,32,0,0,7);g.fill();
      const bx=t<3.2?lerp(110,ox+76,ease(t/3.2)):ox+76,q=clamp((t-3.6)/(len-5.4),0,1);
      if(q>0){const e=bAt('offshore',ox,0),y=e.ty*TS,h=d.h*TS,top=y-60,tot=h+64;g.save();g.beginPath();g.rect(ox-90,top+tot*(1-q),180,tot*q+30);g.clip();entDraw(g,e);g.restore();if(q<1)bar2(g,ox,y-18,d.w*TS,q)}
      entDraw(g,uAt('barge',bx,30,Math.PI,{mv:t<3.2?1:0,spd:t<3.2?UT.barge.sp:0,cargo:[uAt('doz',0,0,0,{id:1151})]}))},()=>[-50,0])},
  sat(cv){const len=14;return scene(cv,len,1,SAT_R*3.2,SAT_R*1.9,(g,t,f)=>{const a=t/len*6.283,x=Math.cos(a)*SAT_R*.8,y=Math.sin(a)*SAT_R*.25;entDraw(g,bAt('hq',-260,80,{team:foeTeam()}));entDraw(g,bAt('factory',300,-120,{team:foeTeam()}));entDraw(g,bAt('airport',380,220,{team:foeTeam()}));
      g.fillStyle='rgba(5,8,6,.82)';g.beginPath();g.rect(f.x0,f.y0,f.vw,f.vh);g.moveTo(x+SAT_R,y);g.arc(x,y,SAT_R,0,6.2832,true);g.fill();g.strokeStyle='#8be0ff';g.lineWidth=3;g.beginPath();g.arc(x,y,SAT_R,0,7);g.stroke();g.fillStyle='#dfe8ea';g.fillRect(x-14,y-10,28,20);g.fillStyle='#3f7fb8';g.fillRect(x-58,y-9,40,18);g.fillRect(x+18,y-9,40,18)})}
};
function jetScene(cv,ui){const J=jetDemo(cv,(p,am,tx)=>{J.tx=tx;ui(p,am)});return Object.assign(J,{spd:()=>J.tx||''})}
function mkDemo(cv,U,ui){const d=U.d;return d==='jet'?jetScene(cv,ui):typeof d==='string'?SCN[d](cv):simDemo(cv,d)}
function demoCap(t,U){const d=U.d,n=(c,x)=>c+' × '+x;if(typeof d!=='object')return '';const s=typeof d[0]==='string',at=s?d[0]:t,a=s?d.slice(1):d;return `${n(a[0],UT[at].n)} ${T('contre','against')} ${n(a[3],NM(a[1],a[2]))}`}
/* ---------- v276 : démos des bâtiments ---------- */
const walkIn=(g,t,t0,x0,y0,x1,y1,type,i)=>{const q=ease((t-t0)/1.1);if(q<1)entDraw(g,uAt(type,lerp(x0,x1,q),lerp(y0,y1,q),Math.atan2(y1-y0,x1-x0),{id:1140+i,mv:q>0?1:0}));return q>=1};
const lab2=(g,x,y,s,c,z)=>{g.font='700 '+(z||15)+'px Barlow,sans-serif';g.textAlign='center';g.lineWidth=4;g.strokeStyle='rgba(8,12,9,.8)';g.strokeText(s,x,y);g.fillStyle=c||'#e6b53c';g.fillText(s,x,y)};
const pips=(g,x,y,n,on)=>{for(let i=0;i<n;i++){g.fillStyle='rgba(0,0,0,.6)';g.fillRect(x-n*4+i*8,y,7,8);if(i<on){g.fillStyle='#5db4ff';g.fillRect(x-n*4+i*8+1,y+1,5,6)}}};
Object.assign(SCN,{
  prod(cv){const t0=ENC.bld,d=BT[t0],L=d.makes.filter(x=>ENC_U[x]).sort((a,b)=>lvOfU(a)-lvOfU(b)||UT[a].cost-UT[b].cost),per=2.6,w=d.w*TS,X=w/2+16;let last='';
    return scene(cv,per*L.length,t=>{const x=L[Math.min(L.length-1,t/per|0)];return UT[x].n+' · '+sec(UT[x].t)},w+250,Math.max(130,d.h*TS+70),(g,t)=>{const i=Math.min(L.length-1,t/per|0),x=L[i],q=t-i*per;entDraw(g,bAt(t0,-95,6));
      if(q<1.3){bar2(g,-95,-d.h*TS/2-8,Math.max(48,w*.7),q/1.3);g.globalAlpha=.25+.5*q/1.3}const px=w/2-95+(q<1.3?34:34+ease((q-1.3)/1.2)*150);
      if(ENC_U[x].sp){g.save();g.translate(Math.min(px,w/2-20),6);artSp(g,x);g.restore()}else entDraw(g,uAt(x,Math.max(px,w/2-95+(UT[x].r||12)+12),6,0,{mv:q>1.3?1:0,id:1150}));g.globalAlpha=1})},
  energy(cv){const L=[['factory',-20,-64],['barracks',80,-64],['turret',150,-64],['armsfac',-20,64],['repairbay',95,64],['mine',185,64],['hospital',190,-10],['apdlab',95,0]],P=PB_('hq')+PB_('power');
    return scene(cv,L.length*.8+3.4,1,540,310,(g,t)=>{let c=0,n=0;entDraw(g,bAt('hq',-205,44));entDraw(g,bAt('power',-200,-58));for(const [b,x,y] of L){const a=1+n*.8;n++;if(t<a)continue;entDraw(g,bAt(b,x,y));c+=PWU[b]}
      const off=c>P;if(off&&(t*3|0)%2)for(const [b,x,y] of L)lab2(g,x,y+6,'⚡','#ff6a57',20);g.fillStyle='rgba(0,0,0,.6)';g.fillRect(-150,136,360,13);g.fillStyle=off?'#ff6a57':'#6fd08c';g.fillRect(-150,136,360*Math.min(1,c/P),13);lab2(g,30,128,nf(c)+' / '+nf(P)+' ⚡'+(off?T(' : tout s’arrête',': everything stops'):''),off?'#ff8a7a':'#dde6d9',24)})},
  boomnuke(cv){const F=foeTeam(),B=[['barracks',120,-30],['turret',-110,70],['factory',-170,-60],['power',60,130],['hq',270,60],['armsfac',-300,90],['turret',390,-40]],dm=d=>NUKE_DB*HPK*(1-.7*d/NUKE_R);return scene(cv,7,1,NUKE_R*2.5,NUKE_R*1.5,(g,t,f)=>{const b=t>2.4,e0=bAt('nuke',0,0,{team:F});
      const near=e=>Math.hypot(Math.max(e.tx*TS,-e.tx*TS-e.w*TS,0),Math.max(e.ty*TS,-e.ty*TS-e.h*TS,0));
      if(!b)entDraw(g,Object.assign(e0,{hp:e0.mhp*Math.max(.05,1-t/2.4)}));else wreck(g,e0);for(const [k,x,y] of B){const e=bAt(k,x,y,{team:F}),d=near(e),h=b&&d<NUKE_R?e.hp-dm(d):e.hp;if(h>0)entDraw(g,Object.assign(e,{hp:h}));else wreck(g,e)}
      g.strokeStyle='#ff6a57';g.setLineDash([10,8]);g.lineWidth=2/f.z;g.beginPath();g.arc(0,0,NUKE_R,0,7);g.stroke();g.setLineDash([]);boomDraw(g,[0,.12,.25].map((q,i)=>({x:i*18-18,y:0,t:2.4+q,r:NUKE_R*(1-i*.2)})),t)})},
  nlaunch(cv){const F=foeTeam(),cx=330,B=[['hq',0,0],['factory',-170,-90],['barracks',150,-110],['power',190,90],['turret',-120,130],['airport',-40,270],['turret',330,-210]];return scene(cv,9,1,1640,840,(g,t,f)=>{const hit=6.2,b=t>hit;entDraw(g,bAt('nlaunch',-640,0,{nb:t<2.4?1:0}));if(t<1.6)lab2(g,-640,-90,T('bombe prête','bomb ready'),'#b9ff8f',34);
      g.strokeStyle='#ff6a57';g.setLineDash([16,12]);g.lineWidth=2/f.z;g.beginPath();g.arc(cx,0,NB_R,0,7);g.stroke();g.setLineDash([]);for(const [k,x,y] of B){const e=bAt(k,cx+x,y,{team:F}),d=Math.max(0,Math.hypot(x,y)-e.w*TS/2),h=b?e.hp-VAN_DB*HPK*(1-d/NB_R*.65):e.hp;if(h>0)entDraw(g,Object.assign(e,{hp:h}));else wreck(g,e)}
      if(t>2.4&&!b){g.save();mslDraw(g,{x0:-640,y0:0,x1:cx,y1:0,t:t-2.4,dur:hit-2.4,h:280,kind:'icbm'});g.restore()}boomDraw(g,[0,.15,.3].map((q,i)=>({x:cx,y:i*-14,t:hit+q,r:NB_R*(1-i*.22)})),t)})},
  minb(cv){return scene(cv,8,1,270,170,(g,t)=>{for(let i=0;i<34;i++){const a=i*2.4,r=44+(i*7)%42,x=Math.cos(a)*r*1.35,y=Math.sin(a)*r*.85;g.fillStyle=i%3?'#e6b53c':'#b98a22';g.beginPath();g.ellipse(x,y,5+(i%3),3.4,0,0,7);g.fill()}
      for(let i=0;i<4;i++){const a=i*1.571+.5,q=(t*.6+i*.25)%1,x=Math.cos(a)*lerp(74,26,q),y=Math.sin(a)*lerp(52,20,q);g.fillStyle='#ffd45e';g.fillRect(x-3,y-3,6,6)}entDraw(g,bAt('mine',0,0));const p=t%1;g.globalAlpha=1-p*.7;lab2(g,0,-34-p*16,'+'+nf(MINE_RATE*VAL.or));g.globalAlpha=1;lab2(g,0,74,nf(MINE_RATE*VAL.or*(1+Math.floor(t)))+T(' crédits',' credits'),'#dde6d9',14)})},
  oil(cv){const k=ENC.bld,gas=k==='gaswell',two=k==='refinery',sp=10,cyc=OIL_CYCLE/sp,t0=k==='pipe'?3:1.4,len=t0+cyc*2+1.4,W=gas?[['gaswell',-130,16]]:two?[['well',-130,-48],['gaswell',-130,62]]:[['well',-130,16]];
    return scene(cv,len,t=>t<t0?T('tracé de la conduite','laying the pipeline'):X1(sp),380,210,(g,t)=>{const on=t>=t0,q=clamp(t/t0,0,1);for(const [w,x,y] of W){const P=two?[[x+16,y],[-40,y],[-40,16],[62,16]]:[[x+16,y],[62,16]];let tot=0;for(let i=1;i<P.length;i++)tot+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);
        for(const [lw,c] of [[12,'#14181a'],[7,on?'#8b958a':'#5d665c']]){let left=tot*q;g.strokeStyle=c;g.lineWidth=lw;g.lineCap='round';g.beginPath();g.moveTo(...P[0]);for(let i=1;i<P.length&&left>0;i++){const l=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]),u=Math.min(1,left/l);g.lineTo(lerp(P[i-1][0],P[i][0],u),lerp(P[i-1][1],P[i][1],u));left-=l}g.stroke()}
        if(on){g.strokeStyle=w==='gaswell'?'#8be0ff':'#e6b53c';g.lineWidth=2.4;g.setLineDash([8,12]);g.lineDashOffset=-t*40;g.beginPath();g.moveTo(...P[0]);for(let i=1;i<P.length;i++)g.lineTo(...P[i]);g.stroke();g.setLineDash([]);g.lineDashOffset=0}}
      g.lineCap='butt';entDraw(g,bAt('refinery',110,10));for(const [w,x,y] of W){entDraw(g,bAt(w,x,y,{conn:on?1:0}));const u=(t-t0)/cyc;if(on){bar2(g,x,y-34,44,u%1);const p=(u%1)*cyc;if(u>=1&&p<1.2){g.globalAlpha=1-p*.6;lab2(g,x,y-42-p*12,'+'+nf(w==='gaswell'?GAS_PAY:OIL_PAY));g.globalAlpha=1}}}})},
  bunker(cv){const F=foeTeam(),sum=(a,n)=>hitDmg('u',a,'u','htank')/UT[a].cd*n,hp=UT.htank.hp,Rj=UT.jav.rng+45,Rr=UT.rifle.rng+45,v=UT.htank.sp,X0=330,xs=UT.htank.rng+26,t1=2.6,H=t=>{/* dégâts cumulés : antichars dès leur portée, fusiliers ensuite */const x=u=>Math.max(xs,X0-v*u),tj=Math.max(0,(X0-Rj)/v),tr=Math.max(0,(X0-Rr)/v),u=t-t1;return hp-(u>tj?Math.floor((u-tj)/UT.jav.cd+1)*hitDmg('u','jav','u','htank')*5:0)-(u>tr&&x(u)<=Rr+1?(u-tr)*sum('rifle',5):0)};
    let len=t1;while(H(len)>0&&len<60)len+=.1;const dead=len;len+=1.8;return scene(cv,len,1,470,210,(g,t)=>{const u=t-t1,x=u>0?Math.max(xs,X0-v*u):X0,h=H(t);entDraw(g,bAt('bunker',0,0,{a:0}));let n=0;for(let i=0;i<10;i++)if(walkIn(g,t,.1+i*.13,-150-(i%5)*9,-34+i*8,-18,0,i%2?'jav':'rifle',i))n++;pips(g,0,-46,BUNK_CAP,n);
      if(h>0&&t<dead){entDraw(g,uAt('htank',x,0,Math.PI,{team:F,hp:h,mv:x>xs?1:0}));if(u>0){if(h<hp){const ph=((u-Math.max(0,(X0-Rj)/v))%UT.jav.cd);if(ph<.35)for(let i=0;i<5;i++)shotDraw(g,{k:'jav',a:0,x:lerp(26,x,ph/.35),y:(i-2)*7*(1-ph/.35)});if(x<=Rr+1&&(t*8|0)%2)for(let i=0;i<3;i++)shotDraw(g,{k:'rifle',a:0,x:30+((t*500+i*47)%Math.max(20,x-50)),y:i*5-5})}}}else{wreck(g,uAt('htank',x,0,0));boomDraw(g,[{x,y:0,t:dead,r:40}],t)}})},
  gate(cv){const F=foeTeam(),T0=UT.htank.sp,len=11;return scene(cv,len,1,360,220,(g,t)=>{const x=-170+T0*t,op=clamp(Math.min((x+62)/(T0*.55),(78-x)/(T0*.55)),0,1),e=op<.5?2*op*op:1-2*(1-op)**2;for(const y of [-96,-64,64,96])entDraw(g,bAt('wall',0,y));
      withCtx(g,()=>{const f=gateFloorSprite(0,1),S=gate3Sprite(0,1,0,Math.round(e*GOP_N),0),ox=-TS*1.5-G3M,oy=-TS*1.5-G3M;g.drawImage(f.c,ox,oy,f.c.width/CS,f.c.height/CS);if(op>.4&&x<40)g.globalAlpha=1;g.drawImage(S.c,ox,oy,S.c.width/CS,S.c.height/CS)});
      if(x<230)entDraw(g,uAt('htank',x,0,0,{mv:1}));if(t>4.4){const x2=Math.max(48,250-T0*(t-4.4)*1);entDraw(g,uAt('htank',x2,0,Math.PI,{team:F,mv:x2>48?1:0,id:1160}));if(x2<=48)lab2(g,x2,-26,'✕','#ff6a57',24)}})},
  healb(cv){const b=ENC.bld,d=BT[b],veh=b==='repairbay',pt=veh?'htank':'rifle',R=veh?RB_RATE:HOSP_RR,M=UT[pt].hp,n=veh?2:3,need=M*.7/R,k=need>7?Math.ceil(need/6):1,len=1.6+need/k+1.4,y0=d.h*TS/2+(veh?20:14);return scene(cv,len,k,270,170,(g,t)=>{entDraw(g,bAt(b,0,-14));const q=Math.max(0,t-1.6)*k;for(let i=0;i<n;i++){const x=(i-(n-1)/2)*(veh?58:26),h=Math.min(M,M*.3+R*q),a=ease(t/1.5);entDraw(g,uAt(pt,lerp(x-150,x,a),y0-6,0,{id:1101+i,hp:h,mv:a<1?1:0}));if(a>=1&&h<M)lab2(g,x,y0-24,'+','#6fd08c',17)}})},
  bank(cv){const b=ENC.bld,d=BT[b],bk=b==='bank',u=bk?'hacker':'rifle',n=bk?BANK_HACK:1,w=d.w*TS,h=d.h*TS,vh=Math.max(190,h+70),t1=.4+(n-1)*.45+1.1,len=t1+6;return scene(cv,len,1,w+230,vh,(g,t)=>{let k=0;for(let i=0;i<n;i++)if(t>=.4+i*.45+1.1)k++;entDraw(g,bAt(b,40,0,{team:k?0:NEU}));for(let i=0;i<n;i++)walkIn(g,t,.4+i*.45,-w/2-60,h/2-10+(i%2)*12,40-w/2-4,h/2-14,u,i);pips(g,40,-h/2-30,n,k);
      if(t>t1)lab2(g,40,h/2+24,'+'+nf(bk?BANK_RATE*Math.max(1,Math.floor(t-t1+1)):SOD_BONUS)+T(' crédits',' credits'),'#6fd08c',20)})}
});
/* ---------- styles ---------- */
/* Concept : fiche technique de hangar. Le modèle au centre, ses cotes autour, fond quadrillé de plan. */
const CSS=`
#enc{--air:#5db4ff;--drone:#bc95ff;position:fixed;inset:0;z-index:31;background:var(--bg);color:var(--fg);display:flex;flex-direction:column;font:15px/1.45 var(--body);touch-action:pan-y;
 padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) 0 env(safe-area-inset-left,0px)}
body.encon #toast{z-index:40!important;position:fixed!important;left:0!important;right:0!important;top:auto!important;bottom:calc(14px + env(safe-area-inset-bottom,0px))!important;margin:0 auto!important;transform:none!important;width:fit-content!important;max-width:min(88%,560px)!important;zoom:1!important;background:#141a16;font-size:15px}
body.encmenu #toast{display:none}
#enc *{box-sizing:border-box}#enc [hidden]{display:none!important}
#enc button{touch-action:manipulation}
#enc :focus-visible{outline:2px solid var(--accent);outline-offset:2px}
#enc .top{display:flex;align-items:center;gap:10px;padding:8px 14px;background:var(--panel);border-bottom:1px solid var(--line);flex:none}
#enc .top b{font:900 18px/1 var(--display);letter-spacing:.1em;text-transform:uppercase;color:var(--accent);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
#enc .bt{min-height:44px;padding:8px 14px;border-radius:4px;border:1px solid #3a4a3d;background:transparent;color:var(--fg);font:600 14px/1.15 var(--body);white-space:nowrap}
#enc .bt:hover{border-color:var(--accent)}
#enc .bt.pri{background:var(--accent);border-color:var(--accent);color:#1a1405}
#enc .top .bt.pz{margin-left:auto}
#enc .bod{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr)}
#enc .lst{display:none}
#enc .sc{overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;touch-action:pan-y;overscroll-behavior:contain}
#enc .in{max-width:1060px;margin:0 auto;padding:14px 16px calc(28px + env(safe-area-inset-bottom,0px));display:grid;gap:22px;grid-template-columns:minmax(0,1fr)}
#enc .tabs{display:grid;grid-template-columns:1fr 1fr;border:1px solid var(--line);border-radius:4px;overflow:hidden}
#enc .tabs button{min-height:44px;border:0;background:var(--panel);font:600 15px var(--body);color:#a9b6a8}
#enc .tabs button[aria-selected=true]{background:var(--panel2);color:var(--fg);box-shadow:inset 0 -3px var(--accent)}
#enc h2,#enc h3{margin:0;font-family:var(--display);text-transform:uppercase;text-wrap:balance}
#enc h2{overflow-wrap:anywhere;font-weight:900;font-size:40px;line-height:.95;letter-spacing:.03em}
#enc h3{font-weight:700;font-size:21px;line-height:1.1;letter-spacing:.05em}
#enc p{margin:0}
#enc .kd{color:var(--air);font-weight:600;font-size:14px}
#enc .role{font-size:18px;line-height:1.35;max-width:46ch;text-wrap:pretty}
#enc .hd{display:grid;gap:8px}
#enc .plan{position:relative;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.9fr) minmax(0,1fr);align-items:stretch;border:1px solid var(--line);border-radius:4px;overflow:hidden;
 background:linear-gradient(rgba(93,180,255,.07) 1px,transparent 1px) 0 0/22px 22px,linear-gradient(90deg,rgba(93,180,255,.07) 1px,transparent 1px) 0 0/22px 22px,#101a1c}
#enc .plan canvas{width:100%;height:210px;display:block}
#enc .plan .co{display:flex;flex-direction:column;justify-content:space-between;padding:16px 0 16px 12px}
#enc .plan .co.r{padding:16px 12px 16px 0;text-align:right}
#enc .plan .q b{display:block;font:700 25px/1 var(--display);font-variant-numeric:tabular-nums;white-space:nowrap}
#enc .plan .q span{font-size:13px;color:#a9c0cf;line-height:1.2;display:block;margin-top:3px}
#enc .plan .q{border-bottom:1px solid rgba(93,180,255,.5);padding-bottom:6px}
#enc .sec{display:grid;gap:10px;align-content:start}
#enc .demo{position:relative;border:1px solid var(--line);border-radius:4px;overflow:hidden;background:#26332a}
#enc .demo canvas{display:block;width:100%;height:220px}
#enc .ph{display:flex;flex-wrap:wrap;gap:4px 14px;align-items:center;font-size:14px;color:#a9b6a8}
#enc .ph i{font-style:normal}#enc .ph i.on{color:var(--fg);font-weight:600;box-shadow:0 2px var(--accent)}
#enc .ph .mi{margin-left:auto;display:flex;gap:3px;align-items:center}
#enc .ph .mi u{width:5px;height:14px;background:#38453b;border-radius:1px}#enc .ph .mi u.f{background:var(--accent)}
#enc .spd{position:absolute;left:8px;top:8px;background:rgba(10,14,11,.82);padding:3px 8px;border-radius:3px;font-size:13px;pointer-events:none}
#enc .pp{position:absolute;right:6px;top:6px;background:rgba(10,14,11,.82)}
#enc .vs{display:grid;gap:18px}
#enc .grd{display:grid;grid-template-columns:repeat(auto-fill,minmax(98px,1fr));gap:8px}
#enc .tg{display:grid;grid-template-rows:50px auto;gap:4px;justify-items:center;align-content:start;text-align:center;border:1px solid var(--line);border-radius:4px;background:var(--panel);padding:6px 5px 7px;color:var(--fg);font:500 13px/1.2 var(--body);min-height:96px}
#enc .tg:hover,#enc .tg[aria-pressed=true]{border-color:var(--accent);background:var(--panel2)}
#enc .tg canvas{width:80px;height:50px}
#enc .tg small{font-size:12.5px;color:#a9b6a8;display:block}
#enc .hh{display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}
#enc .hh span{font-size:14px;color:#a9b6a8}
#enc .ok h3{color:#6fd08c}#enc .ko h3{color:#ff8a7a}#enc .no h3{color:#c9c4b4}
#enc .tbl{display:grid;border-top:1px solid var(--line)}
#enc .rw{display:grid;grid-template-columns:minmax(102px,1.35fr) minmax(0,1fr) 120px;gap:10px;align-items:center;min-height:46px;padding:5px 2px;border:0;border-bottom:1px solid var(--line);background:none;text-align:left;font:inherit;color:inherit;width:100%}
#enc .rw:hover{background:var(--panel)}
#enc .rw .v{font:600 17px/1.15 var(--body);font-variant-numeric:tabular-nums;text-align:right;white-space:nowrap}
#enc .ax{position:relative;height:16px}
#enc .ax::before{content:"";position:absolute;left:0;right:0;top:7px;height:2px;background:var(--line)}
#enc .ax i{position:absolute;top:4px;width:2px;height:8px;background:#6d7d70;margin-left:-1px}
#enc .ax i.me{top:1px;width:14px;height:14px;margin-left:-7px;border-radius:50%;background:var(--air);border:2px solid var(--bg)}
#enc .xp{padding:10px 2px 14px;border-bottom:1px solid var(--line);display:grid;gap:10px}
#enc .rk{display:grid;grid-template-columns:minmax(102px,1.35fr) minmax(0,1fr) 120px;gap:3px 10px;font-size:13.5px;color:#b5c1b4;align-items:center}
#enc .rk div{height:8px;background:#3c4a40;border-radius:1px}#enc .rk .me{color:var(--fg);font-weight:600}#enc .rk div.me{background:var(--air)}
#enc .rk span:nth-child(3n){text-align:right;font-variant-numeric:tabular-nums}
#enc .od{display:grid;gap:12px}
#enc .od>div{display:grid;gap:2px}
#enc .od b{font-weight:600;font-size:16px}
#enc .od span{color:#b5c1b4;max-width:60ch}
#enc .li{margin:0;padding:0;list-style:none;display:grid;gap:9px}
#enc .li li{display:grid;grid-template-columns:20px minmax(0,1fr);max-width:62ch}
#enc .li li::before{content:"✕";color:#ff8a7a;font-weight:600}
#enc .du{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px}
#enc .sd{border:1px solid var(--line);border-radius:4px;background:var(--panel);padding:10px 8px;display:grid;grid-template-columns:minmax(0,1fr);gap:8px;justify-items:center;align-content:space-between}
#enc .sd.a{border-top:3px solid var(--me)}#enc .sd.d{border-top:3px solid var(--foe)}
#enc .sd .pk{background:none;border:0;padding:0;display:grid;justify-items:center;gap:4px;width:100%;min-height:44px;font:600 16px/1.2 var(--body);text-align:center;color:inherit}
#enc .sd .pk canvas{width:100%;max-width:130px;height:74px}
#enc .sd .pk em{font-style:normal;font-weight:600;font-size:14px;color:var(--accent);text-decoration:underline;text-underline-offset:3px}
#enc .st{display:flex;align-items:center;gap:2px}
#enc .st .bt{width:44px;padding:0;font-size:22px}
#enc .st output{min-width:32px;text-align:center;font:700 25px/1 var(--display);font-variant-numeric:tabular-nums}
#enc .ver{display:grid;gap:6px;border-left:4px solid var(--c);padding:2px 0 2px 14px}
#enc .ver strong{font:700 27px/1.08 var(--display);letter-spacing:.015em;color:var(--c);text-wrap:balance}
#enc .fx{display:flex;flex-wrap:wrap;gap:1px;background:var(--line);border:1px solid var(--line);border-radius:4px;overflow:hidden;margin:0}
#enc .fx div{flex:1 1 150px;background:var(--panel);padding:10px 12px}
#enc .fx dt{font-size:14px;color:#a9b6a8;line-height:1.25}#enc .fx dd{margin:3px 0 0;font:600 18px/1.2 var(--body);font-variant-numeric:tabular-nums}
#enc .fx dd small{display:block;font-weight:400;font-size:14px;color:#b5c1b4;margin-top:2px}
#enc .nt{font-size:14px;color:#a9b6a8;max-width:64ch}
#enc .pick{display:grid;gap:14px;border:1px solid var(--accent);border-radius:4px;padding:12px;background:#10150f}
#enc.wide .bod{grid-template-columns:236px minmax(0,1fr)}
#enc.wide .lst{display:block;border-right:1px solid var(--line);background:var(--panel);padding:10px}
#enc .lst button{display:grid;grid-template-columns:62px minmax(0,1fr);gap:8px;align-items:center;width:100%;min-height:54px;border:0;border-left:3px solid transparent;background:none;text-align:left;font:600 14.5px/1.2 var(--body);padding:4px 6px;color:var(--fg)}
#enc .lst button[aria-current]{background:var(--panel2);border-left-color:var(--air)}
#enc .lst button:disabled{opacity:.5;cursor:default}#enc .lst small{font-weight:400;font-size:13px;color:#a9b6a8;display:block}
#enc .lst canvas{width:62px;height:44px}
#enc.wide .in{padding:20px 26px 36px}
#enc.mid .two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:26px;align-items:start}
#enc .two{display:grid;gap:22px}
#enc.mid .plan canvas{height:236px}#enc.mid .demo canvas{height:270px}
#enc.mid h2{font-size:52px}
#enc.mid .tabs{max-width:420px}
#row .btn.encb{border-color:#5db4ff!important;color:#5db4ff!important}

#enc .tabs.nav{grid-template-columns:repeat(6,auto);border-radius:0;border-width:0 0 1px;flex:none}
#enc .tabs.nav button{font-size:14px;padding:0 2px;min-width:0;overflow:hidden}
#enc .flt{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
#enc .flt .bt[aria-pressed=true]{border-color:var(--accent);background:var(--panel2);color:var(--accent)}
#enc select{min-height:44px;background:var(--panel);color:var(--fg);border:1px solid #3a4a3d;border-radius:4px;padding:6px 10px;font:600 15px var(--body)}
#enc .flt label{display:flex;gap:8px;align-items:center;font-size:14px;color:#a9b6a8;margin-left:auto}
#enc .hg{display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:10px}
#enc .cd{position:relative;display:grid;gap:3px;align-content:start;text-align:left;border:1px solid var(--line);border-radius:4px;background:var(--panel);padding:0 10px 10px;color:var(--fg);font:400 14px/1.3 var(--body)}
#enc .cd:hover{border-color:var(--accent);background:var(--panel2)}
#enc .cd canvas{width:calc(100% + 20px);margin:0 -10px 5px;height:84px;background:#101a1c;border-radius:3px 3px 0 0}
#enc .cd b{font:600 16px/1.2 var(--body)}
#enc .cd .mo{font:500 13px/1.25 var(--body);color:#e0c987;overflow-wrap:anywhere}
#enc .cd span{color:#b5c1b4;font-variant-numeric:tabular-nums}
#enc .cd.lk canvas{opacity:.5}#enc .cd .lk2{color:#e6b53c}
#enc .pn{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:8px;align-items:center}
#enc .pn span{text-align:center;font-size:14px;color:#a9b6a8}
#enc .cap{font-size:14px;color:#a9b6a8}
#enc .wh{display:grid;gap:7px;margin:0;padding:0;list-style:none;color:#c9c4b4}
#enc .cm{width:100%;border-collapse:collapse;table-layout:fixed}
#enc .cm th,#enc .cm td{padding:9px 5px;border-bottom:1px solid var(--line);text-align:center;font:500 15px/1.2 var(--body);font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
#enc .cm th[scope=row]{text-align:left;font-size:14px;color:#b5c1b4;font-weight:400;width:30%;overflow-wrap:break-word;hyphens:auto}
#enc .cm td.bs{color:#6fd08c;font-weight:700}#enc .cm td.na{color:#87958a}
#enc .sl{display:grid;gap:8px;grid-template-columns:repeat(3,minmax(0,1fr))}
#enc .rgb_{display:grid;grid-template-columns:minmax(0,1fr);gap:9px}
#enc .rgb_>div{display:grid;grid-template-columns:minmax(0,1fr);gap:3px}
#enc .plan .q b.sm{font-size:20px}
#enc .rgb_ .lb{display:flex;justify-content:space-between;gap:10px;font-size:14.5px;font-variant-numeric:tabular-nums}
#enc .rgb_ .ln{height:12px;background:#1b231e;border-radius:2px;overflow:hidden}
#enc .rgb_ .ln i{display:block;height:100%;background:#ff8a7a;border-radius:2px}
#enc .rgb_ .me i{background:var(--air)}#enc .rgb_ .lo i{background:#6b5a55}
#enc .rgb_ .me .lb{font-weight:600}
#enc .ck{display:flex;gap:10px;align-items:center;min-height:44px;font-size:15px}
#enc .ck input{width:22px;height:22px;accent-color:var(--accent)}
#enc .lst h4{margin:14px 6px 4px;font:600 14px var(--body);color:#a9b6a8}#enc .lst h4:first-child{margin-top:2px}
#enc.wide .lst{overflow-y:auto}
#enc.mid .plan canvas{height:270px}
#enc.wide .tabs.nav button{font-size:15px}
#enc.nar .tabs.nav button{font-size:13px}#enc.nar h2{font-size:33px}#enc.nar .plan .q b.sm{font-size:17px}#enc.nar .plan .q span{font-size:12px}#enc.nar .plan .co{padding-left:8px}#enc.nar .plan .co.r{padding-left:0;padding-right:8px}
#enc.mid .tabs.nav{max-width:none}
#enc.mid .tabs.seg{max-width:420px}#enc .tabs.seg button{border-left:1px solid var(--line)}#enc .tabs.seg button:first-child{border-left:0}
#enc h2.lg{font-size:34px}#enc.mid h2.lg{font-size:46px}#enc.nar h2.lg{font-size:28px}
#enc .lst .tabs.seg{margin-bottom:10px}#enc .lst .tabs.seg button{display:block;min-height:44px;text-align:center;border-left:0;padding:0}
#enc .ln_{border:0;background:none;padding:12px 0;margin:-12px 0;color:inherit;font:inherit;text-decoration:underline;text-underline-offset:3px}
#enc .plan .q b.xs{font-size:17px}#enc.nar .plan .q b.sm{font-size:15px}#enc.nar .plan .q b.xs{font-size:13px}
#enc.nar .rk span{overflow-wrap:anywhere}
#enc .top .tf{margin-left:auto}#enc .top .tf+.bt.pz{margin-left:0}#enc .tabs.fac{grid-template-columns:1fr 1fr;min-width:150px}#enc .tabs.fac button{padding:0 10px;border-left:1px solid var(--line)}#enc .tabs.fac button:first-child{border-left:0}
@media (max-width:600px){#enc .top b{display:none}}#enc.nar .top b{display:none}#enc.nar .top .tf{margin-left:auto}#enc.nar .tabs.fac{min-width:0}#enc.nar .tabs.fac button{font-size:13px;padding:0 8px}
#enc .mdl{color:#c9c4b4;font-size:15px;font-weight:600}#enc .fl{display:block;font:600 12px var(--body);color:#a9b6a8;letter-spacing:.04em}
#enc .opp{display:flex;flex-wrap:wrap;align-items:center;gap:10px}#enc .opp>span{font-weight:600;color:#c9c4b4}#enc .opp .tabs.fac{min-width:180px}
#enc .pf{margin-bottom:10px}#enc .pf .tabs.fac{max-width:320px}
#enc .ru{display:grid;gap:26px}#enc .ru .sec{gap:8px}#enc .ru ul{margin:0;padding:0;list-style:none;display:grid;gap:8px}
#enc .ru li{display:grid;grid-template-columns:16px minmax(0,1fr);max-width:70ch;color:#cfd8cc}#enc .ru li::before{content:"";width:6px;height:6px;margin-top:8px;border-radius:50%;background:var(--accent)}
#enc .ru li b{color:var(--fg);font-weight:600}#enc .nvs{display:grid;gap:8px}#enc .nv{display:grid;grid-template-columns:42px minmax(0,1fr);gap:12px;align-items:center;padding:9px 12px;background:var(--panel);border:1px solid var(--line);border-radius:4px}#enc .nv i{font:900 26px/42px var(--display);font-style:normal;text-align:center;color:var(--accent);border:2px solid var(--accent);border-radius:50%;width:42px;height:42px;line-height:38px}#enc .nv div{display:grid;gap:1px}#enc .nv b{font-size:16px}#enc .nv span{color:#b5c1b4;font-size:14px}
#enc.wide .nvs{grid-template-columns:repeat(5,minmax(0,1fr))}#enc.wide .nv{grid-template-columns:minmax(0,1fr);align-content:start}
#enc.mid .ru{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}#enc.mid .ru .sec.lg{grid-column:1/-1}

#enc .fdf{display:grid;gap:10px}#enc .fdf .fdb{display:flex;flex-wrap:wrap;gap:8px}#enc table.fd th,#enc table.fd td{text-align:left}#enc table.fd thead th{font-size:13px;color:#a9b6a8}
`;
let el=null;
function encZ(){const z=window.UIZ||1,w=innerWidth;return Math.max(.7,Math.min(z,w/330,3))}
function size(){if(!el)return;const z=encZ();el.style.zoom=z;el.style.width=(innerWidth/z)+'px';el.style.height=(innerHeight/z)+'px';const w=innerWidth/z;el.classList.toggle('wide',w>=980);el.classList.toggle('mid',w>=700);el.classList.toggle('nar',w<360)}
const inGame=()=>G&&!overlayOn&&!G.over;
function tbtn(k,t,sub,tag,f){tag=tag||'button';f=f||FC();return `<${tag} class="tg" ${tag==='button'?'type="button"':''} data-k="${k}" data-tt="${t}" data-f="${f}"><canvas data-th="${k}:${t}:${f}"></canvas><span>${inF(f,()=>NM(k,t))}${sub?`<small>${sub}</small>`:''}</span></${tag}>`}
const tbo=(k,t,sub)=>tbtn(k,t,sub,null,SF.D||FC());
function thumbs(r){r.querySelectorAll('canvas[data-th]').forEach(c=>{const [k,t,f]=c.dataset.th.split(':');inS(f||FC(),()=>thumb(c,k,t))})}
const ETH={};
function noCache(t,fn){const S=[UTH,SB.cams],sv=[];for(const o of S)for(const k in o)if(k.startsWith(t+'|')){sv.push([o,k,o[k]]);delete o[k]}try{return fn()}finally{for(const o of S)for(const k in o)if(k.startsWith(t+'|'))delete o[k];for(const [o,k,v] of sv)o[k]=v}}
const $q=(r,s)=>r.querySelector(s),$a=(r,s)=>[...r.querySelectorAll(s)];
const GN=[['inf','Infanterie','Infantry'],['veh','Véhicules','Vehicles'],['air','Appareils et drones','Aircraft and drones'],['nav','Marine','Navy'],['def','Défenses','Defenses'],['bld','Bâtiments','Buildings']];
/* ---------- choix d'une unité ou d'un bâtiment (duel, comparateur) ---------- */
function picker(box,g,cur,cb){
  box.innerHTML=GN.filter(x=>g[x[0]]&&g[x[0]].length).map(([k,f,e])=>`<div class="sec"><h3>${T(f,e)}</h3><div class="grd">${g[k].map(a=>tbtn(a[0],a[1])).join('')}</div></div>`).join('');
  $a(box,'.tg').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.k+b.dataset.tt===cur));b.onclick=()=>cb(b.dataset.k,b.dataset.tt)});thumbs(box);
}
function pickerF(box,gen,cur,f0,cb){let f=f0;const draw=()=>{box.innerHTML=`<div class="pf">${facSeg('pf',f)}</div><div class="pb"></div>`;const pb=$q(box,'.pb');inS(f,()=>{picker(pb,gen(),f===f0?cur:'',(k,t)=>cb(k,t,f));wrapH(pb)});$a(box,'[data-pf]').forEach(b=>b.onclick=()=>{if(f===b.dataset.pf)return;f=b.dataset.pf;draw()})};draw()}
/* ---------- unités ou bâtiments : même sélecteur dans le catalogue, le comparateur et la portée ---------- */
const segH=()=>`<div class="tabs seg" role="group">${[['u','Unités','Units'],['b','Bâtiments','Buildings']].map(x=>`<button type="button" data-seg="${x[0]}" aria-selected="${ENC.fk===x[0]}">${T(x[1],x[2])}</button>`).join('')}</div>`;
const segOn=box=>$a(box,'[data-seg]').forEach(b=>b.onclick=()=>{if(ENC.fk===b.dataset.seg)return;ENC.fk=b.dataset.seg;go(ENC.view)});
/* ---------- hangar ---------- */
const SRTB=[['lv','Niveau','Level'],['cost','Coût','Cost'],['hp','PV','HP'],['use','Énergie consommée','Power used']];
const SRT=[['lv','Niveau','Level'],['cost','Coût','Cost'],['hp','PV','HP'],['sp','Vitesse','Speed'],['dps','Dégâts par seconde','Damage per second']];
function hangar(box){
  const B=ENC.fk==='b',C=B?catalogB():catalog(),GP=B?GRPB:GRP,SR=B?SRTB:SRT,RW=B?ROWSB:ROWS,D=B?BT:UT,ST=B?statB:stat,FK=B?'fltB':'flt',fl=[['all',...(B?['Tous','All']:['Toutes','All'])],...GP];
  if(!SR.some(x=>x[0]===ENC.srt))ENC.srt='lv';
  box.innerHTML=`${segH()}<div class="hd"><h2>${B?T('Bâtiments : ','Buildings: '):T('Armée : ','Army: ')}${FN(FC())}</h2><p class="role">${B?T('Touchez un bâtiment pour voir à quoi il sert et ce qui le détruit.','Tap a building to see what it does and what destroys it.'):T('Touchez une unité pour voir ce qu’elle vaut vraiment.','Tap a unit to see what it is really worth.')}</p></div>
  <div class="flt">${fl.map(f=>`<button class="bt" type="button" data-f="${f[0]}" aria-pressed="${ENC[FK]===f[0]}">${T(f[1],f[2])}</button>`).join('')}<label>${T('Trier par','Sort by')}<select>${SR.map(s=>`<option value="${s[0]}" ${ENC.srt===s[0]?'selected':''}>${T(s[1],s[2])}</option>`).join('')}</select></label></div><div class="vs"></div>`;
  const vs=$q(box,'.vs'),show=()=>{
    const card=t=>{const s=ST(t),lk=inGame()&&G.lv[0]<s.lv,k=ENC.srt,R=RW.find(r=>r[0]===k),x=k==='lv'||k==='cost'?'':(s[k]!=null?`<span>${T(R[1],R[2])}${T(' : ',': ')}${R[3](s[k])}</span>`:B?'':`<span>${T('Sans arme','Unarmed')}</span>`);
      return `<button class="cd${lk?' lk':''}" type="button" data-u="${t}"><canvas data-th="${ENC.fk}:${t}"></canvas><b>${D[t].n}</b>${mdlOf(t)&&mdlOf(t)!==D[t].n?`<em class="mo">${mdlOf(t)}</em>`:''}<span>${s.cost?usd(s.cost):B?T('à occuper','to occupy'):T('à voler','to steal')}${s.lv?` · <span class="${lk?'lk2':''}">${T('niveau ','level ')}${s.lv}</span>`:''}</span>${x}</button>`};
    const so=L=>ENC.srt==='lv'?L:L.slice().sort((a,b)=>{const p=ST(a)[ENC.srt]??-1,q=ST(b)[ENC.srt]??-1;return ENC.srt==='cost'?p-q:q-p});
    vs.innerHTML=GP.filter(g=>ENC[FK]==='all'||ENC[FK]===g[0]).map(g=>`<div class="sec"><h3>${T(g[1],g[2])}</h3><div class="hg">${so(C[g[0]]).map(card).join('')}</div></div>`).join('');
    $a(vs,'.cd').forEach(b=>b.onclick=()=>{ENC[B?'bld':'unit']=b.dataset.u;go('fiche')});thumbs(vs)};
  $a(box,'[data-f]').forEach(b=>b.onclick=()=>{ENC[FK]=b.dataset.f;$a(box,'[data-f]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));show()});
  $q(box,'select').onchange=e=>{ENC.srt=e.target.value;show()};segOn(box);show();
}
/* ---------- fiche ---------- */
function rowsHtml(t,peers){
  const B=ENC.fk==='b',ST=B?statB:stat,me=ST(t),all=peers.map(x=>[x,ST(x)]),armed=!B&&(!!BEH(t)&&t!=='jammer'||ENC_U[t].sp&&me.dV);
  return (B?ROWSB:ROWS).map(([k,f,e,fm,,al,none])=>{
    const v=me[k];if(v==null&&!(al&&armed))return '';
    const has=all.filter(a=>a[1][k]!=null),mx=Math.max(...has.map(a=>a[1][k]),v||0);
    const ax=v!=null&&has.length>1?`<span class="ax">${has.filter(a=>a[0]!==t).map(a=>`<i style="left:${(a[1][k]/mx*100).toFixed(1)}%"></i>`).join('')}<i class="me" style="left:${clamp(v/mx*100,2,98).toFixed(1)}%"></i></span>`:'<span></span>';
    return `<button class="rw" type="button" aria-expanded="false" data-r="${k}"><span>${T(f,e)}</span>${ax}<span class="v" data-v="${k}">${v==null?TP(none||IMP):fm(v,t)}</span></button>`}).join('');
}
function explain(t,k,peers){
  const B=ENC.fk==='b',ST=B?statB:stat,me=ST(t),R=(B?ROWSB:ROWS).find(r=>r[0]===k),x=(B?EXPB:EXP)[k],all=peers.map(a=>[a,ST(a)[k]]).filter(a=>a[1]!=null).sort((a,b)=>b[1]-a[1]),mx=all.length?all[0][1]:1;
  let L=all;if(all.length>7){const i=all.findIndex(a=>a[0]===t);L=all.filter((a,j)=>j<3||Math.abs(j-i)<=1||j===all.length-1)}
  return `<p>${x?TP(x(me,t)):''}</p>`+(me[k]!=null&&all.length>1?`<div class="rk">${L.map(a=>{const c=a[0]===t?' class="me"':'';return `<span${c}>${(B?BT:UT)[a[0]].n}</span><div${c} style="width:${Math.max(2,a[1]/mx*100).toFixed(1)}%"></div><span${c}>${R[3](a[1],a[0])}</span>`}).join('')}</div>`:'');
}
const ALLG={inf:['Toute l’infanterie','All infantry'],veh:['Tous les véhicules','All vehicles'],air:['Tous les appareils et drones','All aircraft and drones'],nav:['Tous les navires','All ships'],def:['Toutes les défenses','All defenses'],bld:['Tous les bâtiments','All buildings']};
function fiche(box){
  const t=ENC.unit,U=EU(t),d=UT[t],s=stat(t),arm=!!BEH(t),C=catalog(),gp=groupOf(t),flat=GRP.flatMap(g=>C[g[0]]),ix=flat.indexOf(t),peers=gp==='spc'?[t]:C[gp];
  const m=U.sp?{strong:[],weak:[],no:[]}:inP(FC(),ENC.fD,()=>matchups(t)),q=(v,l)=>v==null?'<div></div>':`<div class="q"><b${String(v).length>5?' class="sm"':''}>${v}</b><span>${l}</span></div>`,touch=matchMedia('(pointer:coarse)').matches,mk=madeBy(t);
  const kdm=t==='kodiak',main=kdm?s.dB:s.dV??s.dB??s.dJ??s.dI??s.dD,ml=kdm?T('dégâts par coup sur un bâtiment','damage per blow to a building'):s.dV!=null?T('dégâts sur un véhicule','damage to a vehicle'):s.dJ!=null?T('dégâts sur un appareil','damage to an aircraft'):T('dégâts par tir','damage per shot');
  const co=[[s.hp!=null?nf(s.hp):null,T('PV','HP')],[s.sp!=null?nf(s.sp,1):null,T(s.sp<2?'case par seconde':'cases par seconde','tiles per second')],main!=null&&t!=='jammer'?[n1(main),ml]:s.heal!=null?[n1(s.heal),T('PV rendus par seconde','HP restored per second')]:s.cap?[nf(s.cap),T('places à bord','seats aboard')]:s.load?[nf(s.load),T('minerai par voyage','ore per trip')]:[s.cost?usd(s.cost):null,T('à la production','to build')],
    s.rng!=null?[nf(s.rng,1),T('cases de portée','tiles of range')]:s.area?[nf(s.area,1),T('cases d’explosion','tiles of blast')]:[s.sight?nf(s.sight,1):null,T('cases de vision','tiles of vision')]];
  const gr=inF(ENC.fD,targets),wh=[],few=[];for(const k in gr){const L=m.no.filter(x=>x[2]===k);if(!L.length)continue;if(L.length===gr[k].length&&L.length>2)wh.push(TP(ALLG[k]));else few.push(...L)}
  const role=TP(typeof U.r==='function'?U.r():U.r),isJ=U.d==='jet';
  box.innerHTML=`
  <div class="pn"><button class="bt" type="button" data-n="-1" aria-label="${T('Unité précédente','Previous unit')}">←</button><span>${ix+1} / ${flat.length}</span><button class="bt" type="button" data-n="1" aria-label="${T('Unité suivante','Next unit')}">→</button></div>
  <div class="hd"><span class="kd">${TP(GRP.find(g=>g[0]===gp).slice(1))} · ${mk?`<button class="ln_" type="button" data-mk="${mk}">${BT[mk].n}</button>`:''}${U.how?TP(U.how):''}</span><h2${d.n.split(/[\s-]/).some(w=>w.length>11)?' class="lg"':''}>${d.n}</h2>${mdlOf(t)?`<p class="mdl">${mdlOf(t)} · ${FN(FC())}</p>`:''}<p class="role">${role}</p></div>
  <div class="two"><div class="plan"><div class="co">${q(...co[0])}${q(...co[1])}</div><canvas id="encH"></canvas><div class="co r">${q(...co[2])}${q(...co[3])}</div></div>
  <div class="sec"><div class="demo"><canvas id="encD" role="img" aria-label="${T('Démonstration animée','Animated demo')}"></canvas><span class="spd"></span><button class="bt pp" type="button"></button></div>
  ${isJ?`<div class="ph">${PH.map(p=>`<i>${TP(p)}</i>`).join('')}<span class="mi">${'<u></u>'.repeat(UT.jet.missiles)}</span></div>`:`<div class="cap">${demoCap(t,U)}</div>`}</div></div>
  ${U.sp?'':oppBar()}
  ${m.strong.length||m.weak.length||t==='bomber'?`<div class="vs two">
   ${m.strong.length?`<div class="sec ok"><div class="hh"><h3>▲ ${T('Forte contre','Strong against')}</h3><span>${isCons(t)?T('rapporte plus qu’elle ne coûte, à une seule','worth more than it costs, on its own'):T('gagne seule, sans y passer','wins alone and survives')}</span></div><div class="grd">${m.strong.map(a=>tbo(a[0],a[1],a[2].tk<.35?T('d’un coup','in one hit'):T('en ','in ')+sec(a[2].tk))).join('')}</div></div>`:''}
   <div class="sec ko"><div class="hh"><h3>▼ ${T('Faible contre','Weak against')}</h3><span>${T('ce qui la détruit le mieux','what destroys it best')}</span></div>${m.weak.length?`<div class="grd">${m.weak.map(a=>tbo(a[0],a[1],a[5]?T(`il en faut ${a[5]}`,`takes ${a[5]}`):a[2]<.35?T('d’un coup','in one hit'):T('en ','in ')+sec(a[2]))).join('')}</div>`:`<p>${T('Aucune défense seule n’a le temps de l’abattre pendant qu’il est visible. Visez-le garé à l’aéroport.','No single defense has time to bring it down while it is visible. Hit it when parked at the airport.')}</p>`}</div>
  </div>`:''}
  ${m.no.length?`<div class="sec no"><div class="hh"><h3>✕ ${T('Ne peut pas viser','Cannot target')}</h3></div>${wh.length?`<ul class="wh">${wh.map(x=>`<li>${x}</li>`).join('')}</ul>`:''}${few.length?`<div class="grd">${few.slice(0,12).map(a=>tbo(a[0],a[1])).join('')}</div>`:''}</div>`:''}
  ${facDiff('u',t)}
  <div class="two"><div class="sec"><div class="hh"><h3>${T('Chiffres','Figures')}</h3><span>${peers.length>1?T('point bleu : cette unité ; traits : les autres du même groupe. Touchez une ligne.','blue dot: this unit; ticks: others in the same group. Tap a row.'):T('Touchez une ligne pour l’explication.','Tap a row for an explanation.')}</span></div><div class="tbl">${rowsHtml(t,peers)}</div></div>
  <div class="two" style="grid-template-columns:minmax(0,1fr)"><div class="sec"><h3>${T('Comment s’en servir','How to use it')}</h3><div class="od">${(typeof U.c==='function'?U.c():U.c).map(c=>`<div><b>${TP(c[0])}</b><span>${TP(touch||!c[2]?c[1]:c[2])}</span></div>`).join('')}</div></div>
  <div class="sec"><h3>${T('Ses limites','Its limits')}</h3><ul class="li">${U.l().map(l=>`<li><span>${TP(l)}</span></li>`).join('')}</ul></div></div></div>
  ${U.sp?'':`<button class="bt pri" type="button" data-go>${arm?T('Essayer un duel','Try a duel'):T('La comparer à d’autres','Compare it with others')}</button>`}`;
  $a(box,'[data-n]').forEach(b=>b.onclick=()=>nav(+b.dataset.n));
  {const b=$q(box,'[data-mk]');if(b)b.onclick=()=>{ENC.fk='b';ENC.bld=b.dataset.mk;go('fiche')}}
  $a(box,'.ok .tg,.no .tg').forEach(b=>b.onclick=()=>{ENC.ak=t;ENC.tk=b.dataset.k;ENC.tt=b.dataset.tt;ENC.nA=ENC.nD=1;go('duel')});
  $a(box,'.ko .tg').forEach((b,i)=>b.onclick=()=>{const a=m.weak[i];if(a[0]==='u'){ENC.ak=a[1];ENC.nA=a[5]||1;ENC.tk='u';ENC.tt=t;const o=ENC.fac;ENC.fac=ENC.fD;ENC.fD=o}else{if(arm&&canT('u',t,'b',a[1])){ENC.ak=t;ENC.tk='b';ENC.tt=a[1];ENC.nA=1}else{ENC.unit=t;go('range');return}}ENC.nD=1;go('duel')});
  const gb=$q(box,'[data-go]');if(gb)gb.onclick=()=>{if(arm){ENC.ak=t;ENC.nA=ENC.nD=1;if(!canDuel(t,ENC.tk,ENC.tt)){const x=m.strong[0]||['u','htank'];ENC.tk=x[0];ENC.tt=x[1]}go('duel')}else{ENC.cmp=[t,...peers.filter(x=>x!==t)].slice(0,3).map(x=>FC()+':'+x);go('cmp')}};
  $a(box,'.rw').forEach(b=>b.onclick=()=>{const n=b.nextElementSibling,op=n&&n.classList.contains('xp');if(op){n.remove();b.setAttribute('aria-expanded','false');return}
    const x=document.createElement('div');x.className='xp';x.innerHTML=explain(t,b.dataset.r,peers);b.after(x);b.setAttribute('aria-expanded','true')});
  oppOn(box);facDiffOn(box);
  hero($q(box,'#encH'),t);
  const ph=$a(box,'.ph i'),mi=$a(box,'.mi u'),sp=$q(box,'.spd'),pp=$q(box,'.pp'),D=$q(box,'#encD');
  const A=mkDemo(D,U,(p,am)=>{ph.forEach((e,i)=>e.classList.toggle('on',i===p));mi.forEach((e,i)=>e.classList.toggle('f',i<am))}),dr=A.draw;
  A.draw=function(){dr.call(A);const x=A.spd();if(sp.textContent!==x)sp.textContent=x};
  let R0=null;const lab=()=>pp.textContent=R0&&!R0.pause?T('Pause','Pause'):T('Lire','Play');
  if(calm())A.still();else R0=play(D,A);lab();
  pp.onclick=()=>{if(!R0)R0=play(D,A);else R0.pause=!R0.pause;lab()};
}
/* grand modèle : vu de dessus, nez vers le haut pour les appareils */
function hero(cv,t){if((t==='drague'||t==='tunnel')&&window.__vig)return __vig.dessine(cv,t,FC(),Math.min(4,(devicePixelRatio||1)*1.5),.94,()=>{});
  if(ENC_U[t].sp&&t!=='tgev'||_isDrn(t)){thumb(cv,'u',t);return}
  const tb=VB(t),f=fit(cv),d=UT[t],r=_isNav(t)?NVS[tb].L*.53:tb==='bomber'?30:tb==='tb2'?25:tb==='chinook'?34:tb==='heli'?28:tb==='jet'?21:tb==='seal'?18:_isInf(t)?11:_isDrn(t)?10:tb==='icbm'?44:(d.r||12)*1.85,z=Math.min(f.w/(r*2),f.h/(r*2)),up=['jet','bomber','tb2','heli','chinook','b52'].includes(tb);
  isoG(f.g,f.r*z,f.r*(f.w/2),f.r*f.h*.56);withCtx(f.g,()=>drawUnit(Object.assign(fake('u',t,0),{id:1008,a:up?.35:.45,ta:up?0:.45,ammo:UT.jet.missiles,ak:tb==='jet'||tb==='bomber'?0:1,rk:RK.N,disg:tb==='tgev'?1:0})));
}
function nav(n){return inS(ENC.fac,()=>nav0(n))}
function nav0(n){if(ENC.fk==='b'){const C=catalogB(),L=GRPB.flatMap(g=>C[g[0]]),i=L.indexOf(ENC.bld);ENC.bld=L[(i+n+L.length)%L.length];go('fiche');return}
  const C=catalog(),L=GRP.flatMap(g=>C[g[0]]),i=L.indexOf(ENC.unit);ENC.unit=L[(i+n+L.length)%L.length];go('fiche')}

/* ---------- v276 : adversaires (camp des forces et faiblesses) et version de l'autre camp ---------- */
const facSeg=(attr,cur)=>`<div class="tabs fac" role="group">${FACS.map(x=>`<button type="button" data-${attr}="${x[0]}" aria-selected="${cur===x[0]}">${T(x[1],x[2])}</button>`).join('')}</div>`;
const oppBar=()=>`<div class="opp"><span>${T('Adversaires','Opponents')}</span>${facSeg('of',ENC.fD)}</div>`;
const oppOn=box=>$a(box,'[data-of]').forEach(b=>b.onclick=()=>{if(ENC.fD===b.dataset.of)return;ENC.fD=b.dataset.of;go(ENC.view,true)});
/* lignes de chiffres qui changent d'un camp à l'autre */
function facDiff(k,t){
  const B=k==='b',o=FOE(FC());
  if(!B&&RU_VAR[t]&&VF(t)==='nato')return `<div class="sec fdf"><h3>${T('Propre à l’OTAN','NATO only')}</h3><p>${T('Pas d’équivalent dans l’armée russe, qui a en échange le leurre Gerbera.','No Russian equivalent: Russia has the Gerbera decoy instead.')}</p></div>`;
  if(!B&&RU_VAR[t]){const b=RU_VAR[t].base;return `<div class="sec fdf"><h3>${T('Propre à la Russie','Russia only')}</h3><p>${T(`Pas d’équivalent dans l’OTAN. Variante du ${inF('ru',()=>UT[b].n)} russe, avec ses propres chiffres.`,`No NATO equivalent. A variant of the Russian ${inF('ru',()=>UT[b].n)}, with its own figures.`)}</p><div class="fdb"><button class="bt" type="button" data-fx="ru:${b}">${T('Voir ','See ')}${inF('ru',()=>UT[b].n)}</button></div></div>`}
  const ok=inF(o,()=>(B?BT:UT)[t]&&(B?ENC_B:ENC_U)[t]&&(B?catalogB():catalog())&&(B?Object.values(catalogB()).flat():Object.values(catalog()).flat()).includes(t));
  if(!ok)return '';
  const RW=B?ROWSB:ROWS,ST=B?statB:stat,me=ST(t),ot=inS(o,()=>ST(t)),nm=inF(o,()=>NM(k,t)),md=inF(o,()=>mdlOf(t));
  const L=RW.filter(r=>me[r[0]]!=null&&ot[r[0]]!=null&&Math.abs(me[r[0]]-ot[r[0]])>1e-6*Math.max(1,Math.abs(me[r[0]])));
  const fmt=(r,v)=>r[3](v,t);
  return `<div class="sec fdf"><div class="hh"><h3>${T('Version ','Version: ')}${FN(o)}</h3><span>${nm}${md?' · '+md:''}</span></div>
   ${L.length?`<table class="cm fd"><thead><tr><th></th><th scope="col">${FN(FC())}</th><th scope="col">${FN(o)}</th></tr></thead><tbody>${L.map(r=>`<tr><th scope="row">${T(r[1],r[2])}</th><td>${fmt(r,me[r[0]])}</td><td>${fmt(r,ot[r[0]])}</td></tr>`).join('')}</tbody></table>`:`<p>${T('Mêmes chiffres dans les deux camps ; seul le modèle change.','Same figures on both sides; only the model changes.')}</p>`}
   <div class="fdb"><button class="bt" type="button" data-fx="${o}:${t}">${T('Voir la fiche ','See the ')}${FN(o)}${EN()?' profile':''}</button>${!B&&BEH(t)&&inF(o,()=>BEH(t))?`<button class="bt" type="button" data-fd="${o}:${t}">${T('Duel contre la version ','Duel against the ')}${FN(o)}${EN()?' version':''}</button>`:''}</div></div>`;
}
const facDiffOn=box=>{$a(box,'[data-fx]').forEach(b=>b.onclick=()=>{const [f,t]=b.dataset.fx.split(':');ENC.fac=f;if(ENC.fk==='b')ENC.bld=t;else ENC.unit=t;go('fiche')});
  $a(box,'[data-fd]').forEach(b=>b.onclick=()=>{const [f,t]=b.dataset.fd.split(':');ENC.ak=t;ENC.tk='u';ENC.tt=t;ENC.fD=f;ENC.nA=ENC.nD=1;go('duel')})};
/* démos : drone de reconnaissance, leurres, plate-forme en mer */
Object.assign(SCN,{
 scout(cv){const F=foeTeam(),t0=ENC.unit,R=Math.min(UT[t0].sight||300,700),E=[[-.55,.3],[.15,-.62],[.62,.35],[-.1,.7]];
  return scene(cv,12,1,R*2.7,R*1.9,(g,t,f)=>{const a=t/12*6.283,x=Math.cos(a)*R*.42,y=Math.sin(a)*R*.28;
   E.forEach(([px,py],i)=>entDraw(g,uAt(i%2?'htank':'ifv',px*R,py*R,0,{team:F,id:1170+i})));
   g.save();g.fillStyle='rgba(6,9,8,.74)';g.beginPath();g.rect(-R*3,-R*3,R*6,R*6);g.arc(x,y,R,0,7,true);g.fill('evenodd');g.restore();
   g.strokeStyle='rgba(240,245,238,.7)';g.setLineDash([12,10]);g.lineWidth=2/f.z;g.beginPath();g.arc(x,y,R,0,7);g.stroke();g.setLineDash([]);
   entDraw(g,uAt(t0,x,y,a+Math.PI/2,{mv:1,id:1179}))})},
 decoy(cv){const F=foeTeam(),N=5;return scene(cv,9,1,560,300,(g,t)=>{entDraw(g,bAt('ciws',190,0,{team:F,a:Math.PI}));let w=0;
   for(let i=0;i<N;i++){const t0=i*.55,x=-260+(t-t0)*150,y=(i-2)*34,hit=1.6+i*.75;if(t<t0)continue;
    if(t<hit){entDraw(g,uAt(ENC.unit,Math.min(x,140),y,0,{mv:1,id:1180+i}));if(t>hit-.35){g.strokeStyle='#ffd45e';g.lineWidth=1.6;g.beginPath();g.moveTo(178,0);g.lineTo(Math.min(x,140),y);g.stroke()}}
    else{w++;boomDraw(g,[{x:Math.min(-260+(hit-t0)*150,140),y,t:hit,r:16}],t)}}
   lab2(g,0,128,w+T(w>1?' tirs gaspillés':' tir gaspillé',w>1?' wasted shots':' wasted shot'),'#e6b53c',20)})},
 offs(cv){const pay=OFS_PAY.oil*OFSK(),cyc=30,sp=10;return scene(cv,cyc/sp*2+1,sp,300,190,(g,t,f)=>{g.fillStyle='#21465a';g.fillRect(-400,-300,800,600);
   entDraw(g,bAt('offshore',0,0));const u=t*sp/cyc;bar2(g,0,-62,60,u%1);if(u>=1&&(t*sp)%cyc<12){g.globalAlpha=1-((t*sp)%cyc)/12;lab2(g,0,-72-((t*sp)%cyc),'+'+nf(pay));g.globalAlpha=1}
   lab2(g,0,82,nf(pay*Math.floor(u))+T(' crédits',' credits'),'#dde6d9',15)})}
});
/* ---------- fiche d'un bâtiment ---------- */
function ficheB(box){
  const t=ENC.bld,U=EB(t),d=BT[t],s=statB(t),C=catalogB(),flat=GRPB.flatMap(g=>C[g[0]]),ix=flat.indexOf(t),peers=flat.filter(x=>!BT[x].city||d.city),m=inP(FC(),ENC.fD,()=>matchB(t)),df=!!BBEH(t),touch=matchMedia('(pointer:coarse)').matches;
  const q=(v,l)=>v==null?'<div></div>':`<div class="q"><b${String(v).length>5||/⚡/.test(v)?String(v).length>7?' class="sm xs"':' class="sm"':''}>${v}</b><span>${l}</span></div>`,mk=d.makes.filter(x=>ENC_U[x]).sort((a,b)=>lvOfU(a)-lvOfU(b)||UT[a].cost-UT[b].cost);
  const main=s.dV?[n1(s.dV),T('dégâts sur un véhicule','damage to a vehicle')]:s.dJ?[n1(s.dJ),T('dégâts sur un appareil','damage to an aircraft')]:s.inc?[nf(s.inc),T('crédits par minute','credits per minute')]:s.heal&&t!=='airport'?[nf(s.heal),T('PV rendus par seconde','HP restored per second')]:mk.length?[mk.length,T(mk.length>1?'unités produites':'unité produite',mk.length>1?'units built':'unit built')]:s.cap?[nf(s.cap),T('places','seats')]:[null,''];
  const co=[[nf(s.hp),T('PV','HP')],s.gen?['+'+nf(s.gen)+' ⚡',T('énergie produite','power produced')]:s.use?['−'+nf(s.use)+' ⚡',T('énergie consommée','power used')]:[null,''],main,s.rng?[nf(s.rng,1),T('cases de portée','tiles of range')]:s.area?[nf(s.area,1),T('cases d’explosion','tiles of blast')]:s.cap&&main[0]!==nf(s.cap)?[nf(s.cap),t==='airport'?T('avions au maximum','planes at most'):T('places','seats')]:[s.cost?usd(s.cost):null,T('prix','price')]];
  const gr=inF(ENC.fD,targets),wh=[],few=[];for(const k in gr){const L=m.no.filter(x=>x[2]===k);if(!L.length)continue;if(L.length===gr[k].length&&L.length>2)wh.push(TP(ALLG[k]));else few.push(...L)}
  const role=TP(typeof U.r==='function'?U.r():U.r),cap=U.k?TP(U.k):typeof U.d==='object'?demoCap(t,U):T('Temps de production réel de chaque unité.','Real build time of each unit.');
  const one=a=>a[4]?T(`il en faut ${a[4]}`,`takes ${a[4]}`):a[2]<.35?T('d’un coup','in one hit'):T('en ','in ')+sec(a[2]);
  box.innerHTML=`
  <div class="pn"><button class="bt" type="button" data-n="-1" aria-label="${T('Bâtiment précédent','Previous building')}">←</button><span>${ix+1} / ${flat.length}</span><button class="bt" type="button" data-n="1" aria-label="${T('Bâtiment suivant','Next building')}">→</button></div>
  <div class="hd"><span class="kd">${TP(GRPB.find(g=>g[0]===U.g).slice(1))}${s.lv?' · '+T('niveau ','level ')+s.lv:''}</span><h2${d.n.split(/[\s-]/).some(w=>w.length>11)?' class="lg"':''}>${d.n}</h2>${mdlOf(t)?`<p class="mdl">${mdlOf(t)} · ${FN(FC())}</p>`:''}<p class="role">${role}</p></div>
  <div class="two"><div class="plan"><div class="co">${q(...co[0])}${q(...co[1])}</div><canvas id="encH"></canvas><div class="co r">${q(...co[2])}${q(...co[3])}</div></div>
  <div class="sec"><div class="demo"><canvas id="encD" role="img" aria-label="${T('Démonstration animée','Animated demo')}"></canvas><span class="spd"></span><button class="bt pp" type="button"></button></div><div class="cap">${cap}</div></div></div>
  ${mk.length?`<div class="sec mk"><div class="hh"><h3>${T('Ce qu’il produit','What it builds')}</h3><span>${T('touchez une unité pour sa fiche','tap a unit for its profile')}</span></div><div class="grd">${mk.map(x=>tbtn('u',x,usd(UT[x].cost)+' · '+T('niv. ','lvl ')+lvOfU(x))).join('')}</div></div>`:''}
  ${BT[t].city||t==='pipe'?'':oppBar()}
  ${m.strong.length||m.weak.length?`<div class="vs two">
   ${m.strong.length?`<div class="sec ok"><div class="hh"><h3>▲ ${T('Arrête','Stops')}</h3><span>${T('une seule unité de ce type, sans aide','a single unit of this type, without help')}</span></div><div class="grd">${m.strong.map(a=>tbo('u',a[1],a[2]<.35?T('d’un coup','in one hit'):T('en ','in ')+sec(a[2]))).join('')}</div></div>`:''}
   ${m.weak.length?`<div class="sec ko"><div class="hh"><h3>▼ ${df?T('Faible contre','Weak against'):T('Ce qui le détruit','What destroys it')}</h3><span>${T('une seule unité, si rien ne la gêne','a single unit, if nothing gets in its way')}</span></div><div class="grd">${m.weak.map(a=>tbo('u',a[1],one(a))).join('')}</div></div>`:''}
  </div>`:''}
  ${m.no.length?`<div class="sec no"><div class="hh"><h3>✕ ${T('Ne peut pas viser','Cannot target')}</h3></div>${wh.length?`<ul class="wh">${wh.map(x=>`<li>${x}</li>`).join('')}</ul>`:''}${few.length?`<div class="grd">${few.slice(0,12).map(a=>tbo('u',a[1])).join('')}</div>`:''}</div>`:''}
  ${facDiff('b',t)}
  <div class="two"><div class="sec"><div class="hh"><h3>${T('Chiffres','Figures')}</h3><span>${T('point bleu : ce bâtiment ; traits : les autres. Touchez une ligne.','blue dot: this building; ticks: the others. Tap a row.')}</span></div><div class="tbl">${rowsHtml(t,peers)}</div></div>
  <div class="two" style="grid-template-columns:minmax(0,1fr)"><div class="sec"><h3>${T('Comment s’en servir','How to use it')}</h3><div class="od">${(typeof U.c==='function'?U.c():U.c).map(c=>`<div><b>${TP(c[0])}</b><span>${TP(touch||!c[2]?c[1]:c[2])}</span></div>`).join('')}</div></div>
  <div class="sec"><h3>${T('Ses limites','Its limits')}</h3><ul class="li">${U.l().map(l=>`<li><span>${TP(l)}</span></li>`).join('')}</ul></div></div></div>
  ${m.weak.length?`<button class="bt pri" type="button" data-go>${T('Simuler une attaque','Simulate an attack')}</button>`:''}`;
  $a(box,'[data-n]').forEach(b=>b.onclick=()=>nav(+b.dataset.n));
  $a(box,'.mk .tg').forEach(b=>b.onclick=()=>{ENC.fk='u';ENC.unit=b.dataset.tt;go('fiche')});
  const att=(x,n)=>{if(!inP(ENC.fD,FC(),()=>canDuel(x,'b',t))){ENC.fk='b';go('range');return}const o=ENC.fac;ENC.fac=ENC.fD;ENC.fD=o;ENC.ak=x;ENC.nA=n||1;ENC.nD=1;ENC.tk='b';ENC.tt=t;go('duel')};
  $a(box,'.ok .tg,.no .tg').forEach(b=>b.onclick=()=>att(b.dataset.tt));$a(box,'.ko .tg').forEach((b,i)=>b.onclick=()=>att(b.dataset.tt,m.weak[i][4]));
  const gb=$q(box,'[data-go]');if(gb)gb.onclick=()=>att(inP(ENC.fD,FC(),()=>canDuel('htank','b',t))?'htank':m.weak[0][1],3);
  $a(box,'.rw').forEach(b=>b.onclick=()=>{const n=b.nextElementSibling,op=n&&n.classList.contains('xp');if(op){n.remove();b.setAttribute('aria-expanded','false');return}
    const x=document.createElement('div');x.className='xp';x.innerHTML=explain(t,b.dataset.r,peers);b.after(x);b.setAttribute('aria-expanded','true')});
  oppOn(box);facDiffOn(box);
  heroB($q(box,'#encH'),t);
  const sp=$q(box,'.spd'),pp=$q(box,'.pp'),D=$q(box,'#encD'),A=mkDemo(D,U,()=>{}),dr=A.draw;A.draw=function(){dr.call(A);const x=A.spd();if(sp.textContent!==x)sp.textContent=x};
  let R0=null;const lab=()=>pp.textContent=R0&&!R0.pause?T('Pause','Pause'):T('Lire','Play');if(calm())A.still();else R0=play(D,A);lab();pp.onclick=()=>{if(!R0)R0=play(D,A);else R0.pause=!R0.pause;lab()};
}
function heroB(cv,t){if(t==='pont')t='jetee';if((t==='jetee'||t==='plateforme')&&window.__vig)return __vig.dessine(cv,t,FC(),Math.min(4,(devicePixelRatio||1)*1.5),.94,()=>{});
  if(['wall','pipe','gate'].includes(t)){thumb(cv,'b',t);return}
  const f=fit(cv),d=BT[t],up=d.city?(d.bh||16)+6:(BMH[t]||20)+4,w=(d.w+d.h)*TS*IA+26,h=(d.w+d.h)*TS*IB+up+20,z=Math.min(f.w/w,f.h/h,3.4);
  isoG(f.g,f.r*z,f.r*f.w/2,f.r*(f.h/2+up*z*.45));entDraw(f.g,bAt(t,0,0,{team:d.city?NEU:0,hk:clamp(Math.ceil(z*f.r),3,8),a:-.5,conn:1}));
}
/* ---------- duel ---------- */
function shooters(k,t){const g=targets(),L=[];for(const c in g)for(const [a,b] of g[c])if(canT(a,b,k,t)&&!L.some(x=>x[1]===b)&&!(k==='u'&&t==='bomber'))L.push([a,b]);return L}
function whyNot(at,k,t){
  const fl=flies(k,t),dr=k==='u'&&_isDrn(t),A=UT[at].n;
  if(k==='u'&&t==='sub')return ['En plongée, le sous-marin est invisible. Seuls les navires de guerre le touchent, quand il se montre après un tir ; un autre sous-marin le repère au sonar.','While submerged, the submarine is invisible. Only warships can hit it, when it shows itself after firing; another submarine finds it by sonar.'];
  if(at==='sub')return ['Le sous-marin torpille les navires et frappe le sol avec son missile, rien d’autre.','The submarine torpedoes ships and strikes the ground with its missile, nothing else.'];
  if(at==='carrier')return ['Le porte-avions ne tire que sur les appareils et les drones : ce sont ses avions qui frappent au sol.','The carrier only fires at aircraft and drones: its jets do the ground strikes.'];
  if(k==='u'&&hides(t)&&canT('u',at,k,t))return t==='bomber'?[`Le B2 est invisible en vol. Il n’est vulnérable que ${sec(BOMB_REV)} après son largage, ou garé à l’aéroport.`,`The B2 is invisible in flight. It is only vulnerable for ${sec(BOMB_REV)} after its drop, or when parked at the airport.`]:['Les commandos restent invisibles tant qu’ils ne tirent pas, et ils ne peuvent pas tirer sur cette unité.','Commandos stay invisible until they fire, and they cannot fire at this unit.'];
  if(at==='laser')return ['Le laser ne détruit que les petits drones.','The laser only destroys small drones.'];
  if(at==='jammer')return ['Le brouilleur n’agit que sur les drones kamikazes et intercepteurs.','The jammer only affects kamikaze and interceptor drones.'];
  if(dr)return ['Trop petit et trop rapide : cette arme ne peut pas viser un drone.','Too small and too fast: this weapon cannot target a drone.'];
  if(fl)return ['Cette arme ne peut pas viser cet appareil en vol.','This weapon cannot target this aircraft in flight.'];
  return ['Cette arme ne vise que ce qui vole.','This weapon only targets what flies.'];
}
function duelView(box){
  if(!BEH(ENC.ak)||RU_VAR[ENC.ak]&&FC()!==VF(ENC.ak))ENC.ak='htank';if(ENC.tk==='u'&&RU_VAR[ENC.tt]&&ENC.fD!==VF(ENC.tt))ENC.tt='htank';const {ak,tk,tt}=ENC,fD=ENC.fD,ok=canDuel(ak,tk,tt),TN=inF(fD,()=>NM(tk,tt));
  const stp=(id,v)=>`<div class="st"><button class="bt" type="button" data-s="${id}-" aria-label="${T('Moins','Fewer')}">−</button><output>${v}</output><button class="bt" type="button" data-s="${id}+" aria-label="${T('Plus','More')}">+</button></div>`;
  box.innerHTML=`<div class="hd"><h2>${T('Qui gagne ?','Who wins?')}</h2>${FC()!==fD?`<p class="role">${FN(FC())} ${T('contre','against')} ${FN(fD)}</p>`:''}</div>
  <div class="du"><div class="sd a"><button class="pk" type="button" data-p="a"><canvas data-th="u:${ak}:${FC()}"></canvas><span>${UT[ak].n}</span><small class="fl">${FN(FC())}</small><em>${T('Changer','Change')}</em></button>${stp('A',ENC.nA)}</div>
  <div class="sd d"><button class="pk" type="button" data-p="d"><canvas data-th="${tk}:${tt}:${fD}"></canvas><span>${TN}</span><small class="fl">${FN(fD)}</small><em>${T('Changer','Change')}</em></button>${stp('D',ENC.nD)}</div></div>
  ${['drone','fpv','swarm','fpvop'].includes(ak)?`<label class="ck"><input type="checkbox" ${ENC.c4?'checked':''}>${T('Avec la charge C4 (niveau 4) : dégâts des drones doublés','With the C4 charge (level 4): drone damage doubled')}</label>`:''}
  <div class="pick" hidden></div><div class="res two" style="grid-template-columns:minmax(0,1fr)"></div>`;
  const pick=$q(box,'.pick'),res=$q(box,'.res');let op='';
  $a(box,'[data-p]').forEach(b=>b.onclick=()=>{const w=b.dataset.p;if(op===w){op='';pick.hidden=true;return}op=w;pick.hidden=false;
    if(w==='a')pickerF(pick,()=>{const g=targets(),h={};for(const k of ['inf','veh','air','nav'])h[k]=g[k].filter(x=>BEH(x[1]));return h},'u'+ak,FC(),(k,t,f)=>{ENC.fac=f;ENC.ak=t;ENC.unit=t;go('duel')});else pickerF(pick,targets,tk+tt,fD,(k,t,f)=>{ENC.tk=k;ENC.tt=t;ENC.fD=f;go('duel')})});
  const ck=$q(box,'.ck input');if(ck)ck.onchange=()=>{ENC.c4=ck.checked?1:0;show()};
  $a(box,'[data-s]').forEach(b=>b.onclick=()=>{const k='n'+b.dataset.s[0];ENC[k]=clamp(ENC[k]+(b.dataset.s[1]==='+'?1:-1),1,10);$q(b.parentNode,'output').textContent=ENC[k];show()});
  function show(){
    halt();const {nA,nD}=ENC,c4=ck?ENC.c4:0;
    if(!ok){const by=shooters(tk,tt);
      res.innerHTML=`<div class="ver" style="--c:#ff8a7a" data-win="no"><strong>✕ ${T('Attaque impossible','Attack impossible')}</strong><p>${TP(whyNot(ak,tk,tt))}</p></div>`+(by.length?`<div class="sec"><h3>${T('Utilisez plutôt','Use these instead')}</h3><div class="grd">${by.slice(0,12).map(a=>tbtn(a[0],a[1],'',a[0]==='u'?'button':'div')).join('')}</div></div>`:'');
      $a(res,'button.tg').forEach(b=>b.onclick=()=>{ENC.fac=b.dataset.f||ENC.fac;ENC.ak=b.dataset.tt;ENC.unit=b.dataset.tt;go('duel')});thumbs(res);return}
    const s=duel(ak,nA,tk,tt,nD,c4),cons=isCons(ak),b=BEH(ak),N=TN,left=s.D.reduce((a,d)=>a+Math.max(0,d.hp),0),lost=cons?0:s.win?(s.lostW??s.lost):s.lost;
    const tie=s.win&&!cons&&lost>=nA,win=s.win&&!tie,col=tie?'#e6b53c':win?(lost?'#e6b53c':'#6fd08c'):'#ff8a7a';
    const el1=n=>T(n>1?`${n} unités perdues`:'1 unité perdue',n>1?`${n} units lost`:'1 unit lost');
    const head=tie?T('Égalité : les deux camps sont détruits','Draw: both sides are destroyed'):win?(cons?T('Cible détruite','Target destroyed'):lost?T('Gagné, avec ','Won, with ')+el1(lost):T('Gagné sans perte','Won without losses')):s.icpt?T('Missile intercepté','Missile intercepted'):lost>=nA||cons?T('Perdu','Lost'):T('Pas assez pour en venir à bout','Not enough to finish it');
    const ps=b==='jet'&&s.win?(s.killPass>1?T(`, en ${s.killPass} passages`,`, in ${s.killPass} passes`):T(', en un passage',', in one pass')):'';
    const sub=s.win?`${nA} × ${UT[ak].n} ${T('contre','against')} ${nD} × ${N}${T(' : ',': ')}${s.tk<.35?T('d’un seul coup','in a single hit'):T('en ','in ')+sec(s.tk)}${ps}.`:T(`Il reste ${nf(Math.ceil(left))} PV à détruire.`,`${nf(Math.ceil(left))} HP still to destroy.`);
    const n0=need(ak,tk,tt,nD,c4),n2=cons?0:need(ak,tk,tt,nD,c4,x=>!(x.lostW??x.lost)&&(b!=='jet'||x.killPass===1)),f=(a,x,c)=>`<div><dt>${a}</dt><dd>${x}${c?`<small>${c}</small>`:''}</dd></div>`,mo=n=>n?nf(n):T('plus de 10','more than 10');
    const hd=hitDmg('u',ak,tk,tt,c4),sd=s.arm?inP(fD,FC(),()=>shootDown(tk,tt,'u',ak)):null,hpT=hpOf(tk,tt,fD),ar=AREA(ak),used=s.win?s.used:s.shots;
    const aw=inF(fD,()=>tk==='b'?BBEH(tt):BEH(tt));
    res.innerHTML=`<div class="ver" style="--c:${col}" data-win="${s.win?1:0}" data-t="${s.win?s.tk.toFixed(3):''}" data-lost="${lost}"><strong>${tie?'=':win?'✓':'✕'} ${head}</strong><p>${sub}</p></div>
    <div class="sec"><div class="demo"><canvas id="encA" role="img" aria-label="${T('Simulation du duel','Duel simulation')}"></canvas><span class="spd"></span><button class="bt pp" type="button">${T('Rejouer','Replay')}</button></div></div>
    <dl class="fx">${hd!=null?f(T('Coups au but par cible','Hits needed per target'),nf(Math.ceil(hpT/hd-1e-9)),T(`${n1(hd)} dégâts contre ${nf(hpT)} PV`,`${n1(hd)} damage against ${nf(hpT)} HP`)):ar?f(T('Dégâts au centre de l’impact','Damage at the center'),n1(tk==='b'?ar.dB:ar.dU),T(`contre ${nf(hpT)} PV`,`against ${nf(hpT)} HP`)):''}
    ${f(cons||b==='swarm'||b==='op'?T('Drones utilisés','Drones used'):T('Tirs effectués','Shots fired'),nf(used)+(b==='jet'?' / '+nA*UT.jet.missiles:''))}
    ${f(T('Combien pour gagner','How many to win'),mo(n0),cons?(n0?usd(n0*UT[ak].cost)+T(' de drones',' of drones'):''):n2!==n0?(b==='jet'?T('en un passage et sans perte : ','in one pass without losses: '):T('sans perte : ','without losses: '))+mo(n2):T('sans aucune perte','without any loss'))}
    ${f(T('Riposte','Return fire'),!s.arm?T('aucune','none'):sd&&sd.n>1?T(`détruit une unité en ${sec(sd.t)}`,`destroys a unit in ${sec(sd.t)}`):sd?T('détruit une unité d’un coup','destroys a unit in one hit'):T('oui','yes'),!s.arm?(aw?T('elle ne peut pas vous viser','it cannot target you'):T('la cible n’est pas armée','the target is unarmed')):sd?T(`${nf(sd.n)} tir${sd.n>1?'s':''} au but, portée ${cs(s.rD)} cases`,`${nf(sd.n)} hit${sd.n>1?'s':''}, range ${cs(s.rD)} tiles`):'')}
    ${f(T('Coût engagé','Cost at stake'),usd((UT[ak].cost||0)*nA)+' / '+usd((inF(fD,()=>D_(tk,tt).cost)||0)*nD),T('vous / la cible','you / the target'))}</dl>
    <p class="nt">${T('Estimation avec les formules du jeu, sur terrain dégagé, sans renforts, réparations ni améliorations.','Estimate using the game’s formulas, on open ground, without reinforcements, repairs or upgrades.')}${RND.includes(ak)?' '+T('Arme imprécise : le résultat change un peu à chaque fois.','Inaccurate weapon: the result varies a little each time.'):''}${tt==='bunker'?' '+T('Bunker vide.','Empty bunker.'):''}</p>`;
    const cv2=$q(res,'#encA'),sp=$q(res,'.spd'),R0=force=>{
      const S=mkSim(ak,nA,tk,tt,nD,{c4,seed:s.seed||1}),cam=CAM(),len=s.win?(s.t0||0)+s.tk:s.tEnd,v=len>16?Math.ceil(len/12):1;let post=0;
      const A={step:d=>{for(let i=0;i<v;i++)S.step(d);if(S.win||S.done){post+=d;if(S.done)S.t+=d}},over:()=>post>1.8,draw(){drawSim(cv2,S,cam);const tx=X1(v)+' · '+nf(S.t0==null?0:Math.min(S.t-S.t0,S.win?S.tk:1e9),1)+' s';if(sp.textContent!==tx)sp.textContent=tx}};
      if(calm()&&!force){for(let i=0;i<14000&&!S.hits&&!S.done;i++)S.step(1/60);A.draw()}else play(cv2,A)};
    $q(res,'.pp').onclick=()=>R0(true);R0(false);
  }
  show();
}
/* liste de bâtiments pour les sélecteurs */
const pkB=()=>{const C=catalogB(),f=L=>L.map(t=>['b',t]);return {def:f(C.def),bld:f([...C.base,...C.res,...C.mil,...C.inf,...C.city])}};
/* ---------- comparateur ---------- */
function cmpView(box){
  const B=ENC.fk==='b',ST=B?statB:stat,CK=B?'cmpB':'cmp',EX=B?ENC_B:ENC_U;
  const sl=ENC[CK]=ENC[CK].map(x=>x.includes(':')?x:FC()+':'+x).filter(x=>{const [f,t]=x.split(':');return inF(f,()=>(B?BT:UT)[t]&&EX[t]&&(!RU_VAR[t]||f===VF(t)))}).slice(0,3);let op=-1;
  const P=sl.map(x=>x.split(':')),S=P.map(([f,t])=>inS(f,()=>ST(t))),N=P.map(([f,t])=>inF(f,()=>(B?BT:UT)[t].n)),mix=new Set(P.map(p=>p[0])).size>1||P.some(p=>p[0]!==FC());
  box.innerHTML=`${segH()}<div class="hd"><h2>${T('Comparer','Compare')}</h2><p class="role">${T('Touchez une case pour choisir une unité de l’OTAN ou de la Russie.','Tap a slot to pick a NATO or Russian unit.')}</p></div><div class="sl">${[0,1,2].map(i=>`<div class="sd"><button class="pk" type="button" data-i="${i}">${P[i]?`<canvas data-th="${ENC.fk}:${P[i][1]}:${P[i][0]}"></canvas><span>${N[i]}</span><small class="fl">${FN(P[i][0])}</small><em>${T('Changer','Change')}</em>`:`<span>${B?T('Ajouter un bâtiment','Add a building'):T('Ajouter une unité','Add a unit')}</span>`}</button></div>`).join('')}</div><div class="pick" hidden></div>
  <table class="cm"><tbody>${(B?ROWSB:ROWS).map(([k,f,e,fm,dir,,none])=>{const V=S.map(s=>s[k]);if(V.every(v=>v==null))return '';const ok=V.filter(v=>v!=null),b=dir&&ok.length>1&&new Set(ok).size>1?(dir>0?Math.max(...ok):Math.min(...ok)):null;
    return `<tr><th scope="row">${T(f,e)}</th>${V.map((v,i)=>v==null?`<td class="na">${B?'–':inF(P[i][0],()=>k==='ammo'&&BEH(P[i][1])?TP(none):k[0]==='d'&&k.length===2&&BEH(P[i][1])?TP(IMP):'–')}</td>`:`<td class="${v===b?'bs':''}">${v===b?'★ ':''}${inF(P[i][0],()=>fm(v,P[i][1]))}</td>`).join('')}</tr>`}).join('')}
  ${(()=>{const V=S.map(s=>s.dps&&s.cost?s.dps/s.cost*1000:null);if(V.every(v=>v==null))return '';const m=Math.max(...V.filter(v=>v!=null));return `<tr><th scope="row">${T('Dégâts par seconde pour 1 000 $','Damage per second for $1,000')}</th>${V.map(v=>v==null?'<td class="na">–</td>':`<td class="${v===m&&sl.length>1?'bs':''}">${v===m&&sl.length>1?'★ ':''}${nf(v)}</td>`).join('')}</tr>`})()}</tbody></table>
  <p class="nt">★ ${T('meilleure valeur de la ligne.','best value in the row.')}</p>
  ${!B&&P.length>1&&P.every(p=>inF(p[0],()=>BEH(p[1])))?`<button class="bt pri" type="button" data-cd>${T('Duel entre les deux premières','Duel between the first two')}</button>`:''}`;
  segOn(box);const pick=$q(box,'.pick');$a(box,'[data-i]').forEach(b=>b.onclick=()=>{const i=+b.dataset.i;if(op===i){op=-1;pick.hidden=true;return}op=i;pick.hidden=false;const f0=P[i]?P[i][0]:FC();
    pickerF(pick,()=>{if(B)return pkB();const C=catalog(),g={};for(const k of ['inf','veh','air','nav'])g[k]=C[k].map(t=>['u',t]);return g},ENC.fk+(P[i]?P[i][1]:''),f0,(k,t,f)=>{sl[i]=f+':'+t;ENC[CK]=[...new Set(sl.filter(Boolean))];go('cmp')})});
  {const b=$q(box,'[data-cd]');if(b)b.onclick=()=>{ENC.fac=P[0][0];ENC.ak=P[0][1];ENC.fD=P[1][0];ENC.tk='u';ENC.tt=P[1][1];ENC.nA=ENC.nD=1;go('duel')}}
}
/* ---------- portée et vitesse à l'échelle ---------- */
function rangeView(box){
  const B=ENC.fk==='b',K=ENC.fk;let t=B?ENC.bld:ENC.unit;if(B){if(BT[t].city||t==='pipe')t='turret'}else if(ENC_U[t].sp)t='htank';const s=B?statB(t):stat(t),d=D_(K,t),fD=ENC.fD,g=inF(fD,targets),th=[];
  for(const c in g)for(const [k,x] of g[c])inF(fD,()=>{if(!canT(k,x,K,t)||x===t||k==='u'&&(isCons(x)||(B?['bomber','icbm']:['bomber','swarm','fpvop','icbm','mlrs','caesar']).includes(x)))return;const b=k==='b'?BBEH(x):BEH(x),r=b==='jet'?JET_RNG:b==='jam'?JAM_R:b==='apd'?APD_R:b==='kod'?170:b==='swarm'?SW_FIRE:b==='op'?UT.fpv.teth:D_(k,x).rng;if(r)th.push([k,x,r/TS])});
  th.sort((a,b)=>b[2]-a[2]);const top=th.slice(0,9),own=s.rng&&s.rng<40?s.rng:null,all=[...top.map(x=>[inF(fD,()=>NM(x[0],x[1])),x[2],0]),...(own?[[d.n,own,1]]:[])].sort((a,b)=>b[1]-a[1]),mx=Math.max(1,...all.map(x=>x[1]));
  box.innerHTML=`${segH()}<div class="hd"><h2>${B?T('Portée et zone','Range and area'):T('Portée et vitesse','Range and speed')}</h2></div>
  <div class="sd"><button class="pk" type="button" data-p><canvas data-th="${K}:${t}"></canvas><span>${d.n}</span><em>${T('Changer','Change')}</em></button></div><div class="pick" hidden></div>
  <div class="sec"><div class="demo"><canvas id="encR" role="img" aria-label="${B?T('Cercles de portée et de vision du bâtiment','Range and vision circles of the building'):T('L’unité traverse le terrain à sa vraie vitesse','The unit crosses the field at its real speed')}"></canvas><span class="spd"></span></div>
  <div class="cap">${T('Une case de la grille = une case du jeu. Cercle bleu : portée. Cercle blanc : vision.','One grid square = one game tile. Blue circle: range. White circle: vision.')}${B?T(' Cercle jaune : zone où il permet de construire.',' Yellow circle: area where it lets you build.'):''}</div></div>
  <div class="sec"><div class="hh"><h3>${T('Qui touche en premier ?','Who hits first?')}</h3></div>${oppBar()}${top.length?`<div class="rgb_">${all.map(x=>`<div class="${x[2]?'me':own&&x[1]<own?'lo':''}"><div class="lb"><span>${x[0]}</span><span>${tl(x[1])}</span></div><div class="ln"><i style="width:${(x[1]/mx*100).toFixed(1)}%"></i></div></div>`).join('')}</div><p class="nt">${own?B?T('Au-dessus de la barre bleue : ce qui peut le frapper sans risquer sa riposte.','Above the blue bar: what can hit it without risking return fire.'):T('Au-dessus de la barre bleue : ce qui la touche avant qu’elle puisse tirer.','Above the blue bar: what hits it before it can fire.'):B?T('Les unités qui peuvent le frapper, de la plus longue portée à la plus courte.','Units that can hit it, from the longest range to the shortest.'):T('Tout ce qui peut la toucher, de la plus longue portée à la plus courte.','Everything that can hit it, from the longest range to the shortest.')}</p>`:`<p>${T('Rien ne la vise à distance.','Nothing targets it from a distance.')}</p>`}</div>`;
  const pick=$q(box,'.pick');$q(box,'[data-p]').onclick=()=>{pick.hidden=!pick.hidden;if(!pick.firstChild){const C=catalog(),h=B?pkB():{};if(B){h.bld=h.bld.filter(x=>!BT[x[1]].city&&x[1]!=='pipe')}else for(const k of ['inf','veh','air','nav'])h[k]=C[k].map(x=>['u',x]);picker(pick,h,K+t,(k,x)=>{ENC[B?'bld':'unit']=x;go('range')});wrapH(pick)}};segOn(box);oppOn(box);
  const cv=$q(box,'#encR'),sp=$q(box,'.spd'),rp=own?own*TS:0,vr=Math.min(d.sight||0,620),cam=CAM();let x=-520,tt=0;if(B){const zr=t==='wall'||t==='gate'?0:11*TS,R=Math.max(rp,vr,zr)+30,A={step(){},draw(){const f0=fit(cv);if(!f0.w)return;cam.x=0;cam.y=0;cam.z=Math.min(f0.w/(R*2*IA*1.4142),f0.h/(R*2*IB*1.4142));const f=begin(cv,cam),g=f.g,C=(r,c,ds)=>{if(!r)return;g.strokeStyle=c;g.setLineDash(ds||[]);g.lineWidth=1.8/f.z;g.beginPath();g.arc(0,0,r,0,7);g.stroke();g.setLineDash([])};C(vr,'rgba(240,245,238,.6)',[9,8]);C(zr,'rgba(230,181,60,.75)',[3,7]);if(rp){g.fillStyle='rgba(93,180,255,.1)';g.beginPath();g.arc(0,0,rp,0,7);g.fill();C(rp,'#5db4ff')}entDraw(g,bAt(t,0,0,{a:-.5}));const tx=T('emprise : ','footprint: ')+ROWSB.find(r=>r[0]==='sz')[3](0,t);if(sp.textContent!==tx)sp.textContent=tx}};if(calm())A.draw();else play(cv,A);return}
  const A={step(dt){x+=d.sp*dt;tt+=dt;if(x>520){x=-520;tt=0}},draw(){const f0=fit(cv);if(!f0.w)return;cam.x=0;cam.y=0;cam.z=Math.min(f0.w/(f0.w>600?900:640),f0.h/(Math.min(1500,Math.max(330,Math.max(rp,Math.min(vr,300))*2+40))*IB*1.4142));const f=begin(cv,cam),g=f.g,hw=f.vw/2/(IA*1.4142)+30,Hh=Math.SQRT1_2;if(x<-hw)x=-hw;if(x>hw)x=-hw,tt=0;
    if(vr){g.strokeStyle='rgba(240,245,238,.55)';g.setLineDash([7,7]);g.lineWidth=1.4/f.z;g.beginPath();g.arc(x*Hh,-x*Hh,vr,0,7);g.stroke();g.setLineDash([])}
    if(rp){g.fillStyle='rgba(93,180,255,.1)';g.strokeStyle='#5db4ff';g.lineWidth=1.8/f.z;g.beginPath();g.arc(x*Hh,-x*Hh,rp,0,7);g.fill();g.stroke()}
    entDraw(g,uAt(t,x*Hh,-x*Hh,-Math.PI/4,{mv:1}));const tx=T('vitesse réelle : ','real speed: ')+nf(d.sp/TS,1)+T(' cases par seconde',' tiles per second');if(sp.textContent!==tx)sp.textContent=tx}};
  if(calm()){x=0;A.draw()}else play(cv,A);
}
/* ---------- ouverture, onglets, fermeture ---------- */
/* liste de gauche sur grand écran : unités ou bâtiments */
function side(){const n=$q(el,'.lst');if(n.dataset.k===ENC.fk+FC())return;n.dataset.k=ENC.fk+FC();const B=ENC.fk==='b',C=B?catalogB():catalog();
  n.innerHTML=segH()+(B?GRPB:GRP).map(g=>`<h4>${T(g[1],g[2])}</h4>`+C[g[0]].map(t=>`<button type="button" data-u="${t}"><canvas data-th="${ENC.fk}:${t}"></canvas><span>${(B?BT:UT)[t].n}${mdlOf(t)&&mdlOf(t)!==(B?BT:UT)[t].n?`<small>${mdlOf(t)}</small>`:''}</span></button>`).join('')).join('');
  $a(n,'[data-seg]').forEach(b=>b.onclick=()=>{if(ENC.fk===b.dataset.seg)return;ENC.fk=b.dataset.seg;go(ENC.view==='duel'?'fiche':ENC.view)});
  $a(n,'[data-u]').forEach(b=>b.onclick=()=>{const t=b.dataset.u;if(B){ENC.bld=t;go(ENC.view==='range'&&!BT[t].city&&t!=='pipe'?'range':'fiche');return}ENC.unit=t;if(ENC.view==='duel'&&BEH(t)){ENC.ak=t;go('duel')}else go(ENC.view==='range'&&!ENC_U[t].sp?'range':'fiche')});
  wrapH(n);if(el.classList.contains('wide'))thumbs(n)}
/* ---------- v358 : les règles de la partie. Tous les nombres viennent du jeu. ---------- */
function rulesView(box){
  const V=PCV(),RQ=(window.__v357||{}).LV_REQ||{},nm=t=>t==='airport'?T('aéroport ou port','airport or naval base'):low(BT[t].n),low=x=>{x=window.__L&&EN()?window.__L.tr(x):x;return x[0].toLowerCase()+x.slice(1)};
  const cu=catalog(),cb=catalogB(),U=Object.values(cu).flat().filter(t=>UT[t].cost),B=Object.values(cb).flat().filter(t=>!BT[t].city&&t!=='hq'),cnt=n=>[B.filter(t=>lvOfB(t)===n).length,U.filter(t=>(t==='mcv'?V.PC_NIV[0]:lvOfU(t))===n).length];
  const lv=[1,...Object.keys(LVC).map(Number)].map(n=>{const [b,u]=cnt(n);return `<div class="nv"><i>${n}</i><div><b>${n>1?usd(LVC[n])+' · '+sec(LVT[n]):T('Départ','Start')}</b>${n>1?`<span>${T('Il faut : ','Requires: ')}${(RQ[n]||[]).map(nm).join(', ')}</span>`:''}<span>${T(`Débloque ${b} bâtiments et ${u} unités`,`Unlocks ${b} buildings and ${u} units`)}</span></div></div>`}).join('');
  const li=(a,b)=>`<li><span>${T(a.replace(/ ([:;%])/g,'\u00a0$1'),b)}</span></li>`,S=(f,e,L,big)=>`<div class="sec${big?' lg':''}"><h3>${T(f,e)}</h3>${L}</div>`,ul=(...L)=>`<ul>${L.join('')}</ul>`,up=(f,e,p)=>li(`<b>${f}</b> : ${p}`,`<b>${e}</b>: ${p}`);
  const FL=(window.__v259&&window.__v259.FLR)||{q:3},ST=typeof STORM==='object'?STORM:{dur:120,slot:1800},TN=(window.__v355||{}).TUNMAX||4;
  box.innerHTML=`<div class="hd"><h2>${T('Les règles','The rules')}</h2><p class="role">${T('Ce qui vaut pour tout le monde : vous, vos amis et l’IA.','What applies to everyone: you, your friends and the AI.')}</p></div><div class="ru">
  ${S('Monter de niveau','Levelling up',`<div class="nvs">${lv}</div>${ul(li('Avec une centrale nucléaire, la recherche va 30 % plus vite.','With a nuclear plant, research runs 30% faster.'))}`,1)}
  ${S('Gagner et perdre','Winning and losing',ul(
    li('Un joueur sans poste de commandement ni camion PC est éliminé.','A player with no command post and no command truck is out.'),
    li(`<b>Réserve</b> : le poste de départ, plus ${V.PC_RES} camions PC pour toute la partie. Prix ${V.PC_PRIX.map(v=>nf(v)).join(', ')} crédits, aux niveaux ${V.PC_NIV.join(', ')}. Un seul en production à la fois.`,`<b>Reserve</b>: your first post, plus ${V.PC_RES} command trucks for the whole game. They cost ${V.PC_PRIX.map(v=>nf(v)).join(', ')} credits, at levels ${V.PC_NIV.join(', ')}. One in production at a time.`),
    li('Le compteur « PC » en haut de l’écran montre ce qu’il reste à chaque joueur, à sa couleur.','The “HQ” counter at the top of the screen shows what each player has left, in their color.'),
    li(`Replier un poste en camion coûte ${nf(HQ_PACK)} crédits et ne prend rien à la réserve.`,`Packing a post into a truck costs ${nf(HQ_PACK)} credits and takes nothing from the reserve.`)))}
  ${S('Maximum par joueur','Limits per player',ul(
    li(`<b>Défenses</b> : ${TURRET_MAX} tourelles, ${DEF_CAP.patriot[0]} ${BT.patriot.n}, ${DEF_CAP.ciws[0]} ${FC()==='ru'?BT.ciws.n:'Gatling'}.`,`<b>Defenses</b>: ${TURRET_MAX} turrets, ${DEF_CAP.patriot[0]} ${BT.patriot.n}, ${DEF_CAP.ciws[0]} ${FC()==='ru'?BT.ciws.n:'Gatling'}.`),
    li(`<b>Aviation</b> : ${EAPM()} avions par aéroport, ${B2_MAX} bombardiers furtifs.`,`<b>Air force</b>: ${EAPM()} planes per airport, ${B2_MAX} stealth bombers.`),
    li(`<b>Marine</b> : ${NAV_MAX.carrier} porte-avions, ${NAV_MAX.sub} sous-marins.`,`<b>Navy</b>: ${NAV_MAX.carrier} aircraft carriers, ${NAV_MAX.sub} submarines.`),
    li(`<b>Sous terre</b> : 4 tunneliers, ${TN} tunnels prêts.`,`<b>Underground</b>: 4 tunnel borers, ${TN} tunnels ready.`),
    li(`<b>Renseignement</b> : ${SPY_MAX} services secrets, 1 satellite.`,`<b>Intelligence</b>: ${SPY_MAX} secret services, 1 satellite.`)))}
  ${S('Améliorations','Upgrades',ul(
    up('Production +50 % (niveau 3, par type de bâtiment)','Production +50% (level 3, per building type)',usd(FAST_COST)),
    up('Charge C4, drones kamikazes deux fois plus puissants (niveau 4)','C4 charge, kamikaze drones twice as powerful (level 4)',usd(C4_COST)),
    up('Murs, portails et tourelles renforcés de 50 % (niveau 4)','Walls, gates and turrets reinforced by 50% (level 4)',usd(FORT_COST)),
    up('Gatling et Patriot : portée +35 % (niveau 4)','Gatling and Patriot: range +35% (level 4)',usd(DEFU_COST)),
    up('Satellite global (niveau 5, absent des duels)','Global satellite (level 5, not in duels)',usd(GSAT_COST)),
    up('Mur en béton, par segment','Concrete wall, per segment',usd(WALL_UP))))}
  ${S('Énergie et tempête','Power and storms',ul(
    li('Sans courant, tout s’arrête : production, puits, soins, défenses, silos, minicarte et satellites.','Without power everything stops: production, wells, healing, defenses, silos, the minimap and satellites.'),
    li('Deux exceptions : le poste de commandement produit encore des bulldozers, et les soldats des bunkers tirent toujours.','Two exceptions: the command post still builds bulldozers, and soldiers in bunkers keep firing.'),
    li(`<b>Tempête</b> : une fois par tranche de ${nf(ST.slot/60)} min, plus de courant pour personne pendant ${sec(ST.dur)}.`,`<b>Storm</b>: once in every ${nf(ST.slot/60)} min, nobody has power for ${sec(ST.dur)}.`)))}
  ${S('Cratères et eau','Craters and water',ul(
    li('Un cratère de missile balistique ou d’arme nucléaire barre la route aux unités au sol, et on ne construit plus dessus. Seul ce qui vole passe.','A crater left by a ballistic missile or a nuclear weapon blocks ground units, and nothing can be built on it. Only aircraft pass.'),
    li('Un cratère nucléaire qui touche l’eau se remplit : il devient navigable et peut relier deux plans d’eau.','A nuclear crater that touches water floods: ships can use it, and it can link two bodies of water.'),
    li('Une arme nucléaire, un canal ou un tunnel percent aussi la roche.','Nuclear weapons, canals and tunnels also break through rock.')))}
  ${S('Creuser un passage','Digging a passage',ul(
    li('<b>Drague</b> : un canal de 25 cases au plus, depuis l’eau.','<b>Dredger</b>: a canal of up to 25 tiles, starting from the water.'),
    li('<b>Commandos</b> : 3 charges, reliées en une tranchée quand elles sont à 5 cases au plus.','<b>Commandos</b>: 3 charges, joined into one trench when up to 5 tiles apart.'),
    li('<b>Bombardier lourd</b> : une ligne de 20 cases au plus, 3 000 crédits.','<b>Heavy bomber</b>: a line of up to 20 tiles, 3,000 credits.'),
    li('<b>Tunnelier</b> : un tunnel de 4 à 25 cases. Vos unités y passent sans être vues ; un tir sur une entrée le fait sauter avec tout le monde dedans.','<b>Tunnel borer</b>: a tunnel of 4 to 25 tiles. Your units go through unseen; one shot at an entrance blows it up with everyone inside.')))}
  ${S('Traverser la mer','Crossing the sea',ul(
    li('<b>Barges-ponts</b> : reliées par des ponts de 10 cases au plus, elles font passer toutes les unités au sol, ennemies comprises.','<b>Bridge barges</b>: linked by bridges of up to 10 tiles, they let all ground units cross, enemies included.'),
    li('<b>Transport de troupes</b> : le véhicule embarqué tire depuis le pont.','<b>Troop transport</b>: the vehicle aboard fires from the deck.'),
    li('<b>Hélicoptère de transport</b> : un véhicule sous câble, bulldozer compris. Il en faut deux pour un lanceur balistique mobile.','<b>Transport helicopter</b>: one slung vehicle, bulldozers included. It takes two for a mobile ballistic launcher.')))}
  ${S('Groupes et riposte','Groups and counter-attack',ul(
    li('<b>Formation</b> : dès 2 unités. Elle se déplace et se bat groupée jusqu’à « Briser ».','<b>Formation</b>: from 2 units up. It moves and fights together until you press “Break”.'),
    li('<b>Patrouille</b> : possible pour toutes les unités.','<b>Patrol</b>: available to every unit.'),
    li('<b>Défense</b> : si une unité est touchée, celles qui l’entourent en mode défensif contre-attaquent, puis reprennent leur poste.','<b>Defense</b>: when a unit is hit, those around it in defensive mode counter-attack, then return to their post.')))}
  ${S('La ville','The city',ul(
    li('L’infanterie occupe les immeubles : plus de portée, et à l’abri.','Infantry can occupy buildings: more range, and under cover.'),
    li(`<b>Banque</b> : ${BANK_HACK} hackers à l’intérieur rapportent ${nf(BANK_RATE)} crédits par seconde.`,`<b>Bank</b>: ${BANK_HACK} hackers inside earn ${nf(BANK_RATE)} credits per second.`),
    li(`<b>Sodyum</b>, ou le <b>phare d’Eckmühl</b> sur les cartes sans ville : ${nf(SOD_BONUS)} crédits au premier soldat qui y entre.`,`<b>Sodyum</b>, or the <b>Eckmühl lighthouse</b> on maps with no town: ${nf(SOD_BONUS)} credits for the first soldier inside.`),
    li('<b>Toits</b> : un hélicoptère de transport y pose un Patriot ou un canon antiaérien.','<b>Rooftops</b>: a transport helicopter can install a Patriot or an anti-aircraft gun.')))}
  ${S('Ressources','Resources',ul(
    li(`L’argent vaut ${n1(VAL.ag)} fois l’or, le cobalt ${n1(VAL.co)} fois.`,`Silver is worth ${n1(VAL.ag)} times gold, cobalt ${n1(VAL.co)} times.`),
    li(`<b>Uranium</b> : ${nf(PU_BOMB)} par bombe nucléaire. Seules les moissonneuses le récoltent.`,`<b>Uranium</b>: ${nf(PU_BOMB)} per nuclear bomb. Only harvesters collect it.`),
    li('Pétrole et gaz : il faut une conduite jusqu’à une raffinerie. En mer, une plate-forme suffit.','Oil and gas need a pipeline to a refinery. At sea, a platform is enough.')))}
  </div>`;
}
const VW={rules:rulesView,list:hangar,fiche:b=>ENC.fk==='b'?ficheB(b):fiche(b),duel:duelView,cmp:cmpView,range:rangeView};
function go(v,keep){
  if(!el)return;halt();ENC.view=v;const sc=$q(el,'.sc'),b=$q(el,'.vw');
  $a(el,'.tabs.nav button').forEach(x=>x.setAttribute('aria-selected',String(x.dataset.v===v)));
  const cu=ENC.fk==='b'?(v==='duel'?'':ENC.bld):v==='duel'?ENC.ak:ENC.unit;$a(el,'.lst [data-u]').forEach(x=>{const on=x.dataset.u===cu&&v!=='list'&&v!=='cmp'&&v!=='rules';x.toggleAttribute('aria-current',on);if(on&&el.classList.contains('wide'))x.scrollIntoView({block:'nearest'})});
  if(!keep)sc.scrollTop=0;$a(el,'[data-tf]').forEach(x=>x.setAttribute('aria-selected',String(x.dataset.tf===ENC.fac)));
  const run=()=>{side();VW[v](b);thumbs(b);wrapH(b)};if(v==='duel')inP(ENC.fac,ENC.fD,run);else inS(ENC.fac,run);
}
function pz(){const b=el&&$q(el,'.pz');if(!b)return;b.hidden=!(inGame()&&!G.duel);b.textContent=G.pause?T('▶ Reprendre','▶ Resume'):T('Mettre en pause','Pause the game')}
ENC.open=function(unit,view,fac){
  ENC.close();ENC.fac=fac==='ru'||fac==='nato'?fac:facOf();ENC.fD=FOE(ENC.fac);if(RU_VAR[unit]&&ENC.fac!==VF(unit)){ENC.fac=VF(unit);ENC.fD=FOE(ENC.fac)}if(unit&&!ENC_U[unit]&&ENC_B[unit]){ENC.fk='b';ENC.bld=unit}else if(unit&&ENC_U[unit]){ENC.fk='u';ENC.unit=unit;if(BEH(unit))ENC.ak=unit}
  if(!document.getElementById('encCss')){const s=document.createElement('style');s.id='encCss';s.textContent=CSS;(document.body||document.head).appendChild(s)}
  const C=catalog();el=document.createElement('div');el.id='enc';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label',T('Encyclopédie','Encyclopedia'));
  el.innerHTML=`<div class="top"><button class="bt cl" type="button">← ${T('Retour','Back')}</button><b>${T('Encyclopédie','Encyclopedia')}</b><div class="tf">${facSeg('tf',ENC.fac)}</div><button class="bt pz" type="button"></button></div>
  <div class="tabs nav" role="tablist">${[['list','Catalogue','Catalog'],['fiche','Fiche','Profile'],['duel','Duel','Duel'],['cmp','Comparer','Compare'],['range','Portée','Range'],['rules','Règles','Rules']].map(x=>`<button type="button" role="tab" data-v="${x[0]}">${T(x[1],x[2])}</button>`).join('')}</div>
  <div class="bod"><nav class="lst sc2"></nav>
  <div class="sc"><div class="in vw"></div></div></div>`;
  document.body.appendChild(el);document.body.classList.add('encon');document.body.classList.toggle('encmenu',!inGame());ENC.on=true;size();
  $q(el,'.cl').onclick=ENC.close;
  $a(el,'[data-tf]').forEach(b=>b.onclick=()=>{const f=b.dataset.tf;if(ENC.fac===f)return;ENC.fac=f;$a(el,'[data-tf]').forEach(x=>x.setAttribute('aria-selected',String(x.dataset.tf===f)));if(RU_VAR[ENC.unit]&&f!==VF(ENC.unit))ENC.unit=RU_VAR[ENC.unit].base;go(ENC.view)});$q(el,'.pz').onclick=()=>{togglePause();pz()};
  $a(el,'.tabs.nav button').forEach(b=>b.onclick=()=>{if(b.dataset.v==='duel'){if(ENC.fk==='b'){if(!BT[ENC.bld].city&&ENC.bld!=='pipe'){ENC.tk='b';ENC.tt=ENC.bld}}else if(BEH(ENC.unit))ENC.ak=ENC.unit}go(b.dataset.v)});
  /* glisser à gauche ou à droite : unité suivante ou précédente */
  let x0=null,y0=0;const sc=$q(el,'.sc');sc.addEventListener('touchstart',e=>{x0=e.touches.length===1?e.touches[0].clientX:null;y0=e.touches[0].clientY},{passive:true});
  sc.addEventListener('touchend',e=>{if(x0==null||ENC.view!=='fiche')return;const q=e.changedTouches[0],dx=q.clientX-x0,dy=q.clientY-y0;x0=null;if(Math.abs(dx)>70&&Math.abs(dx)>Math.abs(dy)*2.2)nav(dx<0?1:-1)},{passive:true});
  pz();go(view||'list');el.tabIndex=-1;el.style.outline='none';el.focus({preventScroll:true});
};
/* ---------- v358 : contenu de l'arborescence, lu dans le jeu pour les deux armées et les deux langues ---------- */
ENC.arbre=function(){
  const V=PCV(),RQ=(window.__v357||{}).LV_REQ||{},en=n=>window.__L&&window.__L.en?window.__L.en(n):n,z=ENF;
  const two=f=>{const r=[];for(const l of [0,1]){ENF=l;r.push(f(l))}ENF=z;return r},nom=n=>[n,en(n)];
  const CAT={hq:'eco',power:'eco',nuke:'eco',mine:'eco',refinery:'eco',well:'eco',gaswell:'eco',pipe:'eco',repairbay:'eco',hospital:'eco',barracks:'terre',factory:'terre',turret:'def',bunker:'def',wall:'def',gate:'def',patriot:'def',ciws:'def',apdlab:'def',airport:'air',armsfac:'drone',heavyfac:'strat',spy:'strat',silo:'strat',nlaunch:'strat',port:'mer',offshore:'mer',plateforme:'eco',jetee:'mer',pont:'mer'};
  const N=[1,...Object.keys(LVC).map(Number)],o={v:typeof GAME_VER==='string'?GAME_VER:'',my:facOf(),lv:N.map(n=>({n,cost:n>1?LVC[n]:0,t:n>1?LVT[n]:0,rq:(RQ[n]||[]).map(t=>t==='airport'?['Aéroport ou port','Airport or naval base']:nom(BT[t].n))})),f:{}};
  try{for(const f of ['nato','ru'])o.f[f]=inS(f,()=>{const B={},U={};
    for(const t of Object.values(catalogB()).flat()){const d=BT[t];if(d.city)continue;
      const r=two(l=>{const e=EB(t),x=typeof e.r==='function'?e.r():e.r;return x[l]});let extra=null;
      if(t==='hq')extra=two(l=>(l?'Command trucks: ':'Camions PC : ')+PCTX()[l]);else if(t==='patriot'||t==='ciws')extra=two(l=>l?`${DEF_CAP[t][0]} per player at most.`:`${DEF_CAP[t][0]} au maximum par joueur.`);else if(t==='turret')extra=two(l=>l?`${TURRET_MAX} per player at most.`:`${TURRET_MAX} au maximum par joueur.`);else if(t==='spy')extra=two(l=>l?`${SPY_MAX} per player at most.`:`${SPY_MAX} au maximum par joueur.`);else if(t==='airport')extra=two(l=>l?`${EAPM()} planes at most.`:`${EAPM()} avions au maximum.`);else if(t==='port')extra=two(l=>l?'Only on maps with sea.':'Seulement sur les cartes avec de la mer.');
      B[t]={n:nom(d.n),m:two(()=>mdlOf(t)),c:t==='hq'?0:d.cost,lv:Math.max(1,lvOfB(t)||1),cat:CAT[t]||'terre',r:extra?[r[0]+' '+extra[0],r[1]+' '+extra[1]]:r}}
    for(const t of Object.values(catalog()).flat()){const d=UT[t],b=madeBy(t);if(!b||!B[b])continue;
      U[t]={n:nom(d.n),m:two(()=>mdlOf(t)),c:t==='mcv'?V.PC_PRIX[0]:d.cost,lv:Math.max(B[b].lv,t==='mcv'?V.PC_NIV[0]:lvOfU(t)),b,x:RU_VAR[t]?1:0,mx:NAV_MAX[t]||(t==='seal'?10:t==='bomber'?B2_MAX:t==='tunnel'?4:t==='sat'?1:0)}}
    return {B,U}});}finally{ENF=z}
  o.x=[[3,'terre',['Production +50 %, par type de bâtiment','Production +50%, per building type'],FAST_COST],[4,'drone',['Charge C4 : drones deux fois plus puissants','C4 charge: drones twice as powerful'],C4_COST],[4,'def',['Murs, portails et tourelles +50 %','Walls, gates and turrets +50%'],FORT_COST],[4,'def',['Gatling et Patriot : portée +35 %','Gatling and Patriot: range +35%'],DEFU_COST],[5,'strat',['Satellite global (absent des duels)','Global satellite (not in duels)'],GSAT_COST],[5,'strat',['Essaim déguisé en camion civil','Swarm disguised as a civilian truck'],1000],[5,'strat',['Hackers : distance doublée','Hackers: twice the distance'],0]];
  return o};
ENC.close=function(){halt();if(el){el.remove();el=null}ENC.on=false;document.body.classList.remove('encon','encmenu')};
/* clavier : rien ne passe au jeu pendant la lecture */
addEventListener('keydown',e=>{if(!ENC.on)return;e.stopImmediatePropagation();if(e.key==='Escape'){e.preventDefault();ENC.close()}else if(ENC.view==='fiche'&&(e.key==='ArrowLeft'||e.key==='ArrowRight')&&!/SELECT|INPUT/.test(e.target.tagName||'')){e.preventDefault();nav(e.key==='ArrowRight'?1:-1)}},true);
addEventListener('resize',()=>{if(!ENC.on)return;clearTimeout(ENC.rz);ENC.rz=setTimeout(()=>{if(ENC.on&&el){size();if(el.classList.contains('wide'))thumbs($q(el,'.lst'));go(ENC.view,1)}},150)});
document.addEventListener('click',e=>{if(ENC.on&&e.target&&e.target.id==='toast'&&e.target.classList.contains('atk'))ENC.close()},true);
/* le terrain est entièrement caché : on ne le redessine que 4 fois par seconde (la simulation, elle, continue) */
{const r0=render;let n=0;render=function(){if(ENC.on){const t=performance.now();if(t-n<250)return;n=t}return r0.apply(this,arguments)}}
/* bouton ⓘ dans le panneau de l'unité sélectionnée */
{const bp=buildPanel;buildPanel=function(){const r=bp.apply(this,arguments);
  try{const s=G.sel,f=s[0],row=$('row');if(f&&f.k==='u'&&f.team===0&&ENC_U[f.type]&&s.every(x=>x.type===f.type)&&row&&!row.querySelector('.encb')){
    const b=mkBtn('ⓘ '+T('Fiche','Profile'),'','encb',()=>ENC.open(f.rv||f.type,'fiche',ffRuFac(f.team)),1);b.title=T('Ouvrir la fiche de cette unité','Open this unit’s profile');row.appendChild(b)}
    else if(f&&f.k==='b'&&ENC_B[f.type]&&G.tab!=='B'&&s.every(x=>x.type===f.type)&&row&&!row.querySelector('.encb')){const b=mkBtn('ⓘ '+T('Fiche','Profile'),'','encb',()=>ENC.open(f.rv||f.type,'fiche',ffRuFac(f.team)),1);b.title=T('Ouvrir la fiche de ce bâtiment','Open this building’s profile');row.appendChild(b)}}catch(e){}return r}}
window.__enc={ENC,ENC_RU,MDL,inS,inP,EW,facDiff,ENC_B,statB,catalogB,matchB,canT,canDuel,duel,mkSim,matchups,targets,shootDown,BEH,solve1,stat,catalog,hitDmg,go,SCN};
}
;ENC
