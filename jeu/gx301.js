/* ===== v300 (refonte graphique) — lot 1 : sol entièrement redessiné, en tuiles ; passe « douce » : ni grain ni micro-relief, peu d'éléments =====
   1) Le sol naturel (herbe, sable, neige) est calculé pixel par pixel dans des tuiles de 256 px autour de la caméra :
      relief éclairé du nord-ouest (dunes, vallonnements, congères), zones de végétation, terre nue, grain.
   2) Tout ce que le jeu peint sur le sol (routes, villes, villages, falaises, rives, eau, petit décor) est ENREGISTRÉ
      pendant genTerrain puis redessiné net dans chaque tuile, à la définition de la tuile.
   3) Champs et chemins de terre : leurs emplacements sont relevés pendant la peinture d'origine, puis redessinés en détail.
   L'image `terr` d'origine reste peinte comme avant : elle sert de secours tant qu'une tuile manque.
   Dessin seulement : aucun accès en écriture à l'état de la partie, aucun tirage du jeu. */
const GX=window.__gx={on:1,st:{n:0,ms:0,bk:0,last:0},dbg:{}};
{
const SZ=256,PZ=SZ+2,NZ=256,/* niveau 3 : 1 px par unité, arbres et rochers compris (vue de très loin) */RES=[1,2,4,1],TMAX=110;
let NW=null,NF=null,NS=null,NM=null,tiles=new Map(),dirty=[];
/* fond d'ensemble : toute la carte en tuiles grossières (1 px pour 8 unités), affichées tant qu'une tuile nette manque */
const CRES=.125,CWS=SZ/CRES,FLAT=new Float32Array([128,128,128]);let ctiles=new Map(),cq=[];
function mkNoise(){
  let s=987654321;const r=()=>{s=(s*16807)%2147483647;return (s-1)/2147483646};
  NW=new Float32Array(NZ*NZ);for(let i=0;i<NW.length;i++)NW[i]=r();
  /* NS : bruit lisse (2 octaves larges) pour les hauteurs, dont on prend la pente ; NF : bruit détaillé (5 octaves) pour les teintes */
  NS=new Float32Array(NZ*NZ);NM=new Float32Array(NZ*NZ);NF=new Float32Array(NZ*NZ);let amp=.5,tot=0;
  for(const c of [4,8,16,32,64]){const g=new Float32Array(c*c);for(let i=0;i<g.length;i++)g[i]=r();
    for(let y=0;y<NZ;y++){const fy=y/NZ*c,y0=fy|0,ty=fy-y0,sy=ty*ty*(3-2*ty),y1=(y0+1)%c;
      for(let x=0;x<NZ;x++){const fx=x/NZ*c,x0=fx|0,tx=fx-x0,sx=tx*tx*(3-2*tx),x1=(x0+1)%c;
        const v=(g[y0*c+x0]*(1-sx)+g[y0*c+x1]*sx)*(1-sy)+(g[y1*c+x0]*(1-sx)+g[y1*c+x1]*sx)*sy;NF[y*NZ+x]+=amp*v;if(c<=8)NS[y*NZ+x]+=(c===4?.68:.32)*v;if(c<=16)NM[y*NZ+x]+=(c===4?.5:c===8?.32:.18)*v}}
    tot+=amp;amp*=.5}
  {let mn=9,mx=-9;for(let i=0;i<NS.length;i++){if(NS[i]<mn)mn=NS[i];if(NS[i]>mx)mx=NS[i]}for(let i=0;i<NS.length;i++)NS[i]=(NS[i]-mn)/(mx-mn)}
  /* NM : bruit moyen et doux (3 octaves), pour les nuances de près */
  {let mn=9,mx=-9;for(let i=0;i<NM.length;i++){if(NM[i]<mn)mn=NM[i];if(NM[i]>mx)mx=NM[i]}for(let i=0;i<NM.length;i++)NM[i]=(NM[i]-mn)/(mx-mn)}
  let mn=9,mx=-9;for(let i=0;i<NF.length;i++){NF[i]/=tot;if(NF[i]<mn)mn=NF[i];if(NF[i]>mx)mx=NF[i]}
  for(let i=0;i<NF.length;i++)NF[i]=(NF[i]-mn)/(mx-mn);
}
/* échantillonnage bilinéaire périodique (u,v en tours de texture) */
function bl(T,u,v){u-=Math.floor(u);v-=Math.floor(v);const x=u*NZ,y=v*NZ,x0=x|0,y0=y|0,tx=x-x0,ty=y-y0,x1=(x0+1)&255,y1=(y0+1)&255,a=T[y0*NZ+x0],b=T[y0*NZ+x1],c=T[y1*NZ+x0],d=T[y1*NZ+x1];return (a+(b-a)*tx)*(1-ty)+(c+(d-c)*tx)*ty}
Object.defineProperty(GX,'N',{get(){return NM?{NF,NS,NM,bl}:null}});
const ss=(a,b,x)=>{x=(x-a)/(b-a);return x<=0?0:x>=1?1:x*x*(3-2*x)};
const mkc=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h||w;return c};

/* =====================================================================================================
   ENREGISTREUR : le contexte de `terr` est remplacé par un relais qui transmet tout au vrai contexte et
   note chaque tracé en coordonnées du monde. Tampons compacts + grille de recherche par zone.
   ===================================================================================================== */
const REC={on:0,mute:0,bad:'',ok:0,terr:null,n:0,st:[],sm:null,im:[],dash:[[]],grid:null,glob:[],late:[],fields:[],roads:[],CS:256};
let pa=new Float32Array(1<<18),pn=0,T=null,act=0;
const LS=new Float32Array(1024);let ln=0;
function recReset(){
  pn=0;REC.n=0;REC.st=[];REC.sm=new Map();REC.im=[];REC.dash=[[]];REC.grid=new Map();REC.glob=[];REC.late=[];REC.fields=[];REC.roads=[];REC.deco=new Map();REC.bad='';REC.ok=0;REC.mute=0;
  T={o:new Uint32Array(8192),l:new Uint32Array(8192),k:new Uint8Array(8192),f:new Uint32Array(8192),w:new Float32Array(8192),m:new Uint8Array(8192),d:new Uint16Array(8192),z:new Uint8Array(8192)};
}
const setAct=()=>{act=REC.on?(REC.mute?0:1):(REC.ok?2:0)};
/* tracés du jeu écartés du nouveau sol : ombres dures et neige en pastilles sous les rochers, arcs d'écume, traits de reflet ; plaques de glace adoucies */
const DROP=new Set(['rgba(10,14,24,.25)','rgba(244,247,250,.78)','rgba(235,242,248,.35)','rgba(255,255,255,.26)','rgba(255,255,255,.11)']),SOFTEN={'rgba(240,245,250,.8)':'rgba(226,236,244,.42)'};
function mkWrap(real){
  const w={},P=CanvasRenderingContext2D.prototype,iT=1/TQ;
  for(const k of Object.getOwnPropertyNames(P)){if(k==='constructor')continue;const d=Object.getOwnPropertyDescriptor(P,k);
    if(typeof d.value==='function')w[k]=function(){return real[k].apply(real,arguments)};
    else if(d.get)Object.defineProperty(w,k,{get(){return real[k]},set(v){real[k]=v},enumerable:true,configurable:true})}
  /* état suivi : matrice, styles */
  let a=1,b=0,c=0,d=1,e=0,f=0,sc=iT,rot=0,fs='#000',sk='#000',lw=1,cap=0,join=0,dsh=0,stack=[];
  let p0=0,x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  const upd=()=>{sc=Math.sqrt(Math.abs(a*d-b*c))*iT;rot=Math.atan2(b,a);if(a*d-b*c<0||Math.abs(Math.hypot(a,b)-Math.hypot(c,d))>1e-3*Math.hypot(a,b))REC.bad=REC.bad||'matrice'};
  const X=(x,y)=>(a*x+c*y+e)*iT,Y=(x,y)=>(b*x+d*y+f)*iT;
  const bb=(x,y,r)=>{if(x-r<x0)x0=x-r;if(y-r<y0)y0=y-r;if(x+r>x1)x1=x+r;if(y+r>y1)y1=y+r};
  const put=(n,c0,v1,v2,v3,v4,v5,v6,v7,v8)=>{
    if(act===1){if(pn+n>pa.length){const q=new Float32Array(pa.length*2);q.set(pa);pa=q}
      pa[pn++]=c0;if(n>1){pa[pn++]=v1;pa[pn++]=v2;if(n>3){pa[pn++]=v3;if(n>4){pa[pn++]=v4;if(n>5){pa[pn++]=v5;if(n>6){pa[pn++]=v6;if(n>7){pa[pn++]=v7;if(n>8)pa[pn++]=v8}}}}}}}
    else{if(ln<0||ln+n>LS.length){ln=-1;return}
      LS[ln++]=c0;if(n>1){LS[ln++]=v1;LS[ln++]=v2;if(n>3){LS[ln++]=v3;if(n>4){LS[ln++]=v4;if(n>5){LS[ln++]=v5;if(n>6){LS[ln++]=v6;if(n>7){LS[ln++]=v7;if(n>8)LS[ln++]=v8}}}}}}}};
  const grad=g=>{const q=g.p;return {t:g.t,s:g.s,p:g.t==='r'?[X(q[0],q[1]),Y(q[0],q[1]),q[2]*sc,X(q[3],q[4]),Y(q[3],q[4]),q[5]*sc]:[X(q[0],q[1]),Y(q[0],q[1]),X(q[2],q[3]),Y(q[2],q[3])]}};
  const style=v=>{if(typeof v==='string'){let i=REC.sm.get(v);if(i===undefined){i=REC.st.length;REC.st.push(v);REC.sm.set(v,i)}return i}
    /* dégradé : coordonnées résolues dans le repère du monde au moment du tracé */
    if(!v||!v.__gx){REC.bad=REC.bad||'style';return 0}
    REC.st.push(grad(v.__gx));return REC.st.length-1};
  const lateStyle=v=>typeof v==='string'?v:v&&v.__gx?grad(v.__gx):'rgba(0,0,0,0)';
  const emit=(kind,o,l,sty,m)=>{
    if(x1<x0)return;let n=REC.n;if(n>=T.o.length){for(const k in T){const q=new T[k].constructor(T[k].length*2);q.set(T[k]);T[k]=q}}
    T.o[n]=o;T.l[n]=l;T.k[n]=kind;T.f[n]=sty;T.w[n]=lw*sc;T.m[n]=cap|join<<2;T.d[n]=dsh;{const z=Math.max(x1-x0,y1-y0)+m*2;T.z[n]=z>255?255:z}REC.n=n+1;
    const C=REC.CS,i0=Math.floor((x0-m)/C),i1=Math.floor((x1+m)/C),j0=Math.floor((y0-m)/C),j1=Math.floor((y1+m)/C);
    if((i1-i0+1)*(j1-j0+1)>36){REC.glob.push(n);return}
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const k=i+'|'+j;let L=REC.grid.get(k);if(!L)REC.grid.set(k,L=[]);L.push(n)}};
  const late=(kind,sty)=>{if(ln<=0||x1<x0||Math.max(x1-x0,y1-y0)<6)return;
    REC.late.push({b:LS.slice(0,ln),k:kind,st:lateStyle(sty),w:lw*sc,x0,y0,x1,y1});if(REC.late.length>500)REC.late.shift();
    if(dirty.length<600)dirty.push((x0+x1)/2,(y0+y1)/2,Math.max(x1-x0,y1-y0)/2+4)};
  const quad=(x,y,ww,hh)=>{const A=[X(x,y),Y(x,y),X(x+ww,y),Y(x+ww,y),X(x+ww,y+hh),Y(x+ww,y+hh),X(x,y+hh),Y(x,y+hh)];x0=y0=1e9;x1=y1=-1e9;for(let i=0;i<8;i+=2)bb(A[i],A[i+1],0);return A};
  Object.assign(w,{
    save(){real.save();stack.push([a,b,c,d,e,f,fs,sk,lw,cap,join,dsh])},
    restore(){real.restore();const s=stack.pop();if(s){a=s[0];b=s[1];c=s[2];d=s[3];e=s[4];f=s[5];fs=s[6];sk=s[7];lw=s[8];cap=s[9];join=s[10];dsh=s[11];upd()}},
    translate(x,y){real.translate(x,y);e+=a*x+c*y;f+=b*x+d*y},
    scale(x,y){real.scale(x,y);a*=x;b*=x;c*=y;d*=y;upd()},
    rotate(t){real.rotate(t);const co=Math.cos(t),si=Math.sin(t),na=a*co+c*si,nb=b*co+d*si;c=c*co-a*si;d=d*co-b*si;a=na;b=nb;upd()},
    transform(){real.transform.apply(real,arguments);REC.bad=REC.bad||'transform'},
    setTransform(){real.setTransform.apply(real,arguments);REC.bad=REC.bad||'setTransform'},
    resetTransform(){real.resetTransform();REC.bad=REC.bad||'resetTransform'},
    clip(){real.clip.apply(real,arguments);if(act===1)REC.bad=REC.bad||'clip'},
    fillText(){real.fillText.apply(real,arguments);if(act===1)REC.bad=REC.bad||'texte'},
    putImageData(){real.putImageData.apply(real,arguments);if(act===1)REC.bad=REC.bad||'pixels'},
    beginPath(){real.beginPath();if(act){p0=pn;ln=0;x0=y0=1e9;x1=y1=-1e9}},
    closePath(){real.closePath();if(act)put(1,8)},
    moveTo(x,y){real.moveTo(x,y);if(act){const px=X(x,y),py=Y(x,y);put(3,1,px,py);bb(px,py,0)}},
    lineTo(x,y){real.lineTo(x,y);if(act){const px=X(x,y),py=Y(x,y);put(3,2,px,py);bb(px,py,0)}},
    quadraticCurveTo(u,v,x,y){real.quadraticCurveTo(u,v,x,y);if(act){const qx=X(u,v),qy=Y(u,v),px=X(x,y),py=Y(x,y);put(5,6,qx,qy,px,py);bb(qx,qy,0);bb(px,py,0)}},
    bezierCurveTo(u,v,u2,v2,x,y){real.bezierCurveTo(u,v,u2,v2,x,y);if(act){const px=X(x,y),py=Y(x,y);put(7,7,X(u,v),Y(u,v),X(u2,v2),Y(u2,v2),px,py);bb(X(u,v),Y(u,v),0);bb(X(u2,v2),Y(u2,v2),0);bb(px,py,0)}},
    rect(x,y,ww,hh){real.rect(x,y,ww,hh);if(act){put(3,1,X(x,y),Y(x,y));put(3,2,X(x+ww,y),Y(x+ww,y));put(3,2,X(x+ww,y+hh),Y(x+ww,y+hh));put(3,2,X(x,y+hh),Y(x,y+hh));put(1,8);bb(X(x,y),Y(x,y),0);bb(X(x+ww,y+hh),Y(x+ww,y+hh),0);bb(X(x+ww,y),Y(x+ww,y),0);bb(X(x,y+hh),Y(x,y+hh),0)}},
    arc(x,y,r,s0,s1,cc){real.arc(x,y,r,s0,s1,cc);if(act){const px=X(x,y),py=Y(x,y),R=r*sc;put(7,3,px,py,R,s0+rot,s1+rot,cc?1:0);bb(px,py,R)}},
    ellipse(x,y,rx,ry,ro,s0,s1,cc){real.ellipse(x,y,rx,ry,ro,s0,s1,cc);if(act){const px=X(x,y),py=Y(x,y);put(8,4,px,py,rx*sc,ry*sc,ro+rot,s0,s1+(cc?1e3:0));bb(px,py,Math.max(rx,ry)*sc)}},
    arcTo(){real.arcTo.apply(real,arguments);if(act===1)REC.bad=REC.bad||'arcTo'},
    roundRect(){real.roundRect.apply(real,arguments);if(act===1)REC.bad=REC.bad||'roundRect'},
    fill(r){if(r!==undefined)real.fill(r);else real.fill();if(act===1){if(pn>p0&&!DROP.has(fs))emit(0,p0,pn-p0,style(SOFTEN[fs]||fs),0)}else if(act===2)late(0,fs)},
    stroke(){real.stroke();if(act===1){if(pn>p0&&!DROP.has(sk))emit(1,p0,pn-p0,style(sk),lw*sc)}else if(act===2)late(1,sk)},
    /* rectangles et images : notés à part (codes 5 et 9, ignorés quand on rejoue un tracé), sans toucher au tracé en cours */
    fillRect(x,y,ww,hh){real.fillRect(x,y,ww,hh);if(act!==1)return;
      const sx0=x0,sy0=y0,sx1=x1,sy1=y1,o=pn;
      if(b===0&&c===0){const px=X(x,y),py=Y(x,y),pw=ww*a*iT,ph=hh*d*iT;x0=Math.min(px,px+pw);x1=Math.max(px,px+pw);y0=Math.min(py,py+ph);y1=Math.max(py,py+ph);put(5,5,px,py,pw,ph);emit(2,o,5,style(fs),0)}
      else{const A=quad(x,y,ww,hh);put(9,9,A[0],A[1],A[2],A[3],A[4],A[5],A[6],A[7]);emit(4,o,9,style(fs),0)}
      x0=sx0;y0=sy0;x1=sx1;y1=sy1},
    strokeRect(x,y,ww,hh){real.strokeRect(x,y,ww,hh);if(act!==1)return;
      const sx0=x0,sy0=y0,sx1=x1,sy1=y1,o=pn,A=quad(x,y,ww,hh);put(9,9,A[0],A[1],A[2],A[3],A[4],A[5],A[6],A[7]);emit(5,o,9,style(sk),lw*sc);
      x0=sx0;y0=sy0;x1=sx1;y1=sy1},
    clearRect(x,y,ww,hh){real.clearRect(x,y,ww,hh);if(act===1)REC.bad=REC.bad||'clearRect'},
    drawImage(im,p1,p2,p3,p4,p5,p6,p7,p8){real.drawImage.apply(real,arguments);if(act!==1)return;
      let sx=0,sy=0,sw=im.width,sh=im.height,dx,dy,dw,dh;const n=arguments.length;
      if(n===3){dx=p1;dy=p2;dw=sw;dh=sh}else if(n===5){dx=p1;dy=p2;dw=p3;dh=p4}else{sx=p1;sy=p2;sw=p3;sh=p4;dx=p5;dy=p6;dw=p7;dh=p8}
      if(b!==0||c!==0){REC.bad=REC.bad||'image tournée';return}
      const sx0=x0,sy0=y0,sx1=x1,sy1=y1,px=X(dx,dy),py=Y(dx,dy),pw=dw*a*iT,ph=dh*d*iT;x0=px;y0=py;x1=px+pw;y1=py+ph;
      REC.im.push({c:im,sx,sy,sw,sh,x:px,y:py,w:pw,h:ph,sm:real.imageSmoothingEnabled!==false,q:real.imageSmoothingQuality||'low'});
      emit(3,REC.im.length-1,0,0,0);x0=sx0;y0=sy0;x1=sx1;y1=sy1},
    setLineDash(A){real.setLineDash(A);if(!A||!A.length){dsh=0;return}REC.dash.push(A.map(v=>v*sc));dsh=REC.dash.length-1},
    createRadialGradient(p,q,r,p2,q2,r2){const G0=real.createRadialGradient(p,q,r,p2,q2,r2),D={t:'r',p:[p,q,r,p2,q2,r2],s:[]};return {__real:G0,__gx:D,addColorStop(o,cl){G0.addColorStop(o,cl);D.s.push(o,cl)}}},
    createLinearGradient(p,q,p2,q2){const G0=real.createLinearGradient(p,q,p2,q2),D={t:'l',p:[p,q,p2,q2],s:[]};return {__real:G0,__gx:D,addColorStop(o,cl){G0.addColorStop(o,cl);D.s.push(o,cl)}}},
    createPattern(){if(act===1)REC.bad=REC.bad||'motif';return real.createPattern.apply(real,arguments)}
  });
  const acc=(k,get,set)=>Object.defineProperty(w,k,{get,set,enumerable:true,configurable:true});
  acc('fillStyle',()=>fs&&fs.__real?fs:real.fillStyle,v=>{fs=v;real.fillStyle=v&&v.__real?v.__real:v});
  acc('strokeStyle',()=>sk&&sk.__real?sk:real.strokeStyle,v=>{sk=v;real.strokeStyle=v&&v.__real?v.__real:v});
  acc('lineWidth',()=>lw,v=>{lw=v;real.lineWidth=v});
  acc('lineCap',()=>real.lineCap,v=>{real.lineCap=v;cap=v==='round'?1:v==='square'?2:0});
  acc('lineJoin',()=>real.lineJoin,v=>{real.lineJoin=v;join=v==='round'?1:v==='bevel'?2:0});
  acc('globalAlpha',()=>real.globalAlpha,v=>{real.globalAlpha=v;if(act===1&&v!==1)REC.bad=REC.bad||'alpha'});
  acc('globalCompositeOperation',()=>real.globalCompositeOperation,v=>{real.globalCompositeOperation=v;if(act===1&&v!=='source-over')REC.bad=REC.bad||'fusion'});
  w.__gx=1;w.__real=real;
  return w;
}
/* rejoue un tracé enregistré */
const CAPS=['butt','round','square'],JOINS=['miter','round','bevel'];
function playPath(g,A,q,e){
  g.beginPath();
  while(q<e){const c=A[q];
    if(c===1){g.moveTo(A[q+1],A[q+2]);q+=3}else if(c===2){g.lineTo(A[q+1],A[q+2]);q+=3}
    else if(c===3){g.arc(A[q+1],A[q+2],A[q+3],A[q+4],A[q+5],A[q+6]===1);q+=7}
    else if(c===4){const cc=A[q+7]>500;g.ellipse(A[q+1],A[q+2],A[q+3],A[q+4],A[q+5],A[q+6],cc?A[q+7]-1e3:A[q+7],cc);q+=8}
    else if(c===6){g.quadraticCurveTo(A[q+1],A[q+2],A[q+3],A[q+4]);q+=5}
    else if(c===7){g.bezierCurveTo(A[q+1],A[q+2],A[q+3],A[q+4],A[q+5],A[q+6]);q+=7}
    else if(c===8){g.closePath();q+=1}else if(c===5)q+=5;else if(c===9)q+=9;else break}
}
const mkStyle=(g,s)=>{if(typeof s==='string')return s;const p=s.p,G0=s.t==='r'?g.createRadialGradient(p[0],p[1],p[2],p[3],p[4],p[5]):g.createLinearGradient(p[0],p[1],p[2],p[3]);for(let i=0;i<s.s.length;i+=2)G0.addColorStop(s.s[i],s.s[i+1]);return G0};
function recDraw(g,wx0,wy0,wx1,wy1,zmin){
  const C=REC.CS,S=REC.glob.slice();
  for(let j=Math.floor(wy0/C);j<=Math.floor(wy1/C);j++)for(let i=Math.floor(wx0/C);i<=Math.floor(wx1/C);i++){const L=REC.grid.get(i+'|'+j);if(L)for(let k=0;k<L.length;k++)S.push(L[k])}
  if(S.length){S.sort((a,b)=>a-b);
    let last=-1,lf=-1,lsk=-1,lm=-1,ld=0;g.setLineDash([]);
    for(let si=0;si<S.length;si++){const n=S[si];if(n===last)continue;last=n;if(T.z[n]<zmin)continue;const k=T.k[n],q=T.o[n];
      if(k===3){const im=REC.im[q];if(im.x>wx1||im.y>wy1||im.x+im.w<wx0||im.y+im.h<wy0)continue;g.imageSmoothingEnabled=im.sm;g.imageSmoothingQuality=im.q;
        /* seule la partie utile de l'image est dessinée */
        const kx=im.sw/im.w,ky=im.sh/im.h,ax=Math.max(im.x,wx0-8),ay=Math.max(im.y,wy0-8),bx=Math.min(im.x+im.w,wx1+8),by=Math.min(im.y+im.h,wy1+8);
        g.drawImage(im.c,im.sx+(ax-im.x)*kx,im.sy+(ay-im.y)*ky,(bx-ax)*kx,(by-ay)*ky,ax,ay,bx-ax,by-ay);continue}
      const f=T.f[n];
      if(k===2){if(f!==lf||typeof REC.st[f]!=='string'){g.fillStyle=mkStyle(g,REC.st[f]);lf=f}g.fillRect(pa[q+1],pa[q+2],pa[q+3],pa[q+4]);continue}
      if(k>=4){g.beginPath();g.moveTo(pa[q+1],pa[q+2]);g.lineTo(pa[q+3],pa[q+4]);g.lineTo(pa[q+5],pa[q+6]);g.lineTo(pa[q+7],pa[q+8]);g.closePath()}
      else playPath(g,pa,q,q+T.l[n]);
      if(k===0||k===4){if(f!==lf||typeof REC.st[f]!=='string'){g.fillStyle=mkStyle(g,REC.st[f]);lf=f}g.fill()}
      else{if(f!==lsk||typeof REC.st[f]!=='string'){g.strokeStyle=mkStyle(g,REC.st[f]);lsk=f}
        const m=T.m[n];if(m!==lm){g.lineCap=CAPS[m&3];g.lineJoin=JOINS[m>>2];lm=m}
        const d=T.d[n];if(d!==ld){g.setLineDash(REC.dash[d]);ld=d}
        g.lineWidth=T.w[n];g.stroke()}}
    g.setLineDash([])}
  /* marques posées en cours de partie (brûlures, taches d'épave, sang) */
  for(const L of REC.late){if(L.x0>wx1||L.y0>wy1||L.x1<wx0||L.y1<wy0)continue;playPath(g,L.b,0,L.b.length);
    if(L.k===0){g.fillStyle=mkStyle(g,L.st);g.fill()}else{g.strokeStyle=mkStyle(g,L.st);g.lineWidth=L.w;g.lineCap='round';g.stroke()}}
}
/* branchement : pendant genTerrain, le premier contexte demandé pour l'image du sol est le relais */
{const o=genTerrain;genTerrain=function(){
  const HP=HTMLCanvasElement.prototype,gc=HP.getContext;let done=0;
  if(GX.on){try{recReset();REC.on=1;setAct();const tw=Math.floor(WW*TQ);
    HP.getContext=function(t){const c=gc.apply(this,arguments);if(!done&&t==='2d'&&c&&this.width===tw&&this.width>600){done=1;try{return mkWrap(c)}catch(e){REC.bad='relais '+e;return c}}return c}}catch(e){REC.bad='départ '+e}}
  if(GX.cr)GX.cr.length=0;
  try{return o.apply(this,arguments)}
  finally{HP.getContext=gc;REC.on=0;REC.mute=0;REC.ok=done&&!REC.bad?1:0;REC.terr=terr;setAct();tiles.clear();dirty.length=0;ctiles.clear();cq=[];if(REC.ok){for(let j=0;j*CWS<WH;j++)for(let i=0;i*CWS<WW;i++)cq.push(i,j);
    /* préparé pendant le chargement de la carte, pas à la première image */
    try{if(!NW)mkNoise();const W=WIN(),DS=!W&&G.season==='desert';if(!FF2D.leger())for(const k of W?['snow','ice','dirt']:DS?['sandf','sand','reg']:['ga','gb','dirt'])if(!ATL[k])mkAtlas(k)}catch(e){}}GX.st.rec=REC.n;GX.st.bad=REC.bad}
}}
/* le fond naturel d'origine n'est pas enregistré (il est remplacé) ; champs et chemins : on relève seulement où ils sont */
{const o=terrBase;terrBase=function(g){const m=REC.mute;REC.mute=1;setAct();try{return o.apply(this,arguments)}finally{REC.mute=m;setAct()}}}
{const o=terrFields;terrFields=function(g,W){
  if(!REC.on||!g||!g.__gx)return o.apply(this,arguments);
  const cg=Object.create(g);let cur=null,fsv='';
  Object.defineProperty(cg,'fillStyle',{get(){return g.fillStyle},set(v){fsv=v;g.fillStyle=v}});
  cg.translate=(x,y)=>{cur={x,y,a:0,w:0,h:0,c:''};g.translate(x,y)};
  cg.rotate=t=>{if(cur)cur.a=t;g.rotate(t)};
  cg.fillRect=(x,y,w,h)=>{if(cur&&!cur.w&&w>60&&h>60){cur.w=w;cur.h=h;cur.c=String(fsv)}g.fillRect(x,y,w,h)};
  cg.restore=()=>{if(cur&&cur.w)REC.fields.push(cur);cur=null;g.restore()};
  return o.call(this,cg,W)}}
{const o=terrRoads;terrRoads=function(g,W){
  if(!REC.on||!g||!g.__gx)return o.apply(this,arguments);
  const cg=Object.create(g);let pts=[],lwv=1;
  Object.defineProperty(cg,'lineWidth',{get(){return lwv},set(v){lwv=v;g.lineWidth=v}});
  cg.beginPath=()=>{pts=[];g.beginPath()};cg.moveTo=(x,y)=>{pts.push(x,y);g.moveTo(x,y)};cg.lineTo=(x,y)=>{pts.push(x,y);g.lineTo(x,y)};
  cg.stroke=()=>{if(lwv>=18&&pts.length>=8)REC.roads.push(pts.slice());g.stroke()};
  return o.call(this,cg,W)}}

/* petit décor : rien n'est rejoué tel quel, sauf les lampadaires et plaques d'égout. On relève buissons, pierres et foin par leur ombre,
   on en garde une petite partie (choix fixe selon la position) et on les redessine doux. */
const DCS=256,LAMP=new Set(['rgba(20,28,45,.28)','rgba(60,40,20,.3)','rgba(60,40,20,.28)','rgba(30,32,34,.7)']);
{const o=terrClutter;terrClutter=function(g){
  if(!REC.on||!g||!g.__gx)return o.apply(this,arguments);
  const cg=Object.create(g),m=REC.mute;let fsv='';REC.mute=1;setAct();
  const lamp=v=>{if(REC.mute&&LAMP.has(v)){REC.mute=m;setAct()}};
  Object.defineProperty(cg,'fillStyle',{get(){return g.fillStyle},set(v){fsv=v;lamp(v);g.fillStyle=v}});
  Object.defineProperty(cg,'strokeStyle',{get(){return g.strokeStyle},set(v){lamp(v);g.strokeStyle=v}});
  cg.ellipse=(x,y,rx,ry,ro,a,b)=>{g.ellipse(x,y,rx,ry,ro,a,b);
    if(fsv!=='rgba(20,28,45,.22)'&&fsv!=='rgba(90,55,25,.22)')return;
    const r=ry/.55,X=x-rx*.7,Y=y-r*.45,q=rx/r,h=(Math.imul(X|0,73856093)^Math.imul(Y|0,19349663))>>>0,t=(h%997)/997;
    let k=0;if(rx===6)k=3;else if(rx===1.5)return;else if(q>1.2)k=t<.3?1:0;else k=r>2.2&&t<.22?2:0;
    if(!k)return;const key=(X/DCS|0)+'|'+(Y/DCS|0);let L=REC.deco.get(key);if(!L)REC.deco.set(key,L=[]);L.push(k,X,Y,r,h)};
  try{return o.call(this,cg)}finally{REC.mute=m;setAct()}}}

/* =====================================================================================================
   GRAIN : atlas périodiques (128 unités), calculés une fois, avec leur micro-relief éclairé du nord-ouest.
   Valeurs = multiplicateur de couleur ×128. 3 définitions : 1, 2 et 4 px par unité.
   ===================================================================================================== */
const AZ=512,AP=128,ATL={};
function mkAtlas(kind){
  if(!NW)mkNoise();
  /* nuances très douces : pas de point isolé, pas de relief gravé. Amplitude totale de 2 à 6 %. */
  const L0=new Float32Array(AZ*AZ*3),P=(T,kx,ky,ox,oy,u,v)=>bl(T,u*kx/AP+ox,v*ky/AP+oy);
  for(let y=0,i=0;y<AZ;y++){const wy=y/4;for(let x=0;x<AZ;x++,i+=3){const wx=x/4;
    const a=P(NM,3,3,.11,.43,wx,wy)-.5,c=P(NM,5,5,.71,.29,wx+wy,wy-wx)-.5;let d=0,w=0;
    if(kind==='ga'||kind==='gb'){const B=kind==='gb',bd=P(NM,B?7:9,3,.2,.6,2*wx+wy,2*wy-wx)-.5;d=a*.035+bd*(B?.085:.05)+c*.02;w=.5}
    else if(kind==='dirt')d=a*.05+c*.05;
    else if(kind==='reg')d=a*.045+c*.04;
    else if(kind==='snow')d=a*.014+c*.01;
    else if(kind==='ice')d=a*.01;
    else if(kind==='sandf')d=a*.022+c*.018;
    else if(kind==='sand'){
      /* rides du vent : longues ondulations fondues */
      const rp=Math.sin((wx*3+wy*8)*6.2832*2/AP+a*5+c*2.4);d=a*.02+rp*.026;w=.3}
    L0[i]=128*(1+d);L0[i+1]=128*(1+d);L0[i+2]=128*(1+d*(1-w*.5))}}
  const half=(S,n)=>{const m=n>>1,D=new Float32Array(m*m*3);for(let y=0;y<m;y++)for(let x=0;x<m;x++)for(let c=0;c<3;c++){const a=(2*y*n+2*x)*3+c;D[(y*m+x)*3+c]=(S[a]+S[a+3]+S[a+n*3]+S[a+n*3+3])/4}return D};
  const L1=half(L0,AZ),L2=half(L1,AZ>>1);
  return ATL[kind]=[L2,L1,L0];
}

/* =====================================================================================================
   GRAND RELIEF ET ZONES : calculés sur une grille de 4 px puis interpolés. Par nœud : couleur de base déjà
   éclairée (R,V,B), éclairement seul (L), dosage de la 2e variante de grain (vb), dosage de la terre nue (wb).
   ===================================================================================================== */
const GS=4,GN=((PZ+GS-1)/GS|0)+2,GH=new Float32Array((GN+2)*(GN+2)),CH=[0,1,2,3,4,5].map(()=>new Float32Array(GN*GN)),ROW=[0,1,2,3,4,5].map(()=>new Float32Array(GN));
/* hauteur du terrain (unités), par décor */
function hDesert(x,y){
  /* dunes : rangées de crêtes sinueuses en travers du vent ; chaque dune a une longueur finie, ses pointes partent sous le vent.
     Profil : montée douce au vent, crête vive, face d'avalanche raide qui s'adoucit ensuite. */
  const u=x*.94-y*.34,v=x*.34+y*.94;
  const w1=bl(NS,u/2600+.1,v/2600+.7),w2=bl(NS,u/900+.3,v/900+.9);
  const ph=(v+(w1-.5)*760+(w2-.5)*190)/290,pi=Math.floor(ph),p=ph-pi;
  const am=bl(NS,u/1700+pi*.37,pi*.61+.2),zone=.3+.7*ss(.3,.6,bl(NS,x/5200+.52,y/5200+.21)),A=ss(.22,.72,am)*zone;
  let q=p-(1-ss(.3,.75,am))*.22;if(q<0)q=0;
  /* crête arrondie : minimum adouci entre la montée et la face d'avalanche */
  const a=Math.pow(q/.58,1.6),b=Math.exp(-(q-.58)/.2),h=-Math.log(Math.exp(-4*a)+Math.exp(-4*b))/4*ss(1,.78,p);
  return h*A*42+(bl(NS,x/1300+.2,y/1300+.8)-.5)*12;
}
function hSummer(x,y){
  const u=x*.8+y*.6,v=y*.8-x*.6;
  return (bl(NS,x/3600+.3,y/3600+.1)-.5)*110+(bl(NS,u/1300+.6,v/1300+.2)-.5)*44+(bl(NS,x/420+.1,y/420+.5)-.5)*11;
}
function hWinter(x,y){
  /* congères : grandes ondulations douces, étirées dans le sens du vent */
  const u=x*.85+y*.52,v=y*.85-x*.52;
  return (bl(NS,u/3000+.3,v/1900+.1)-.5)*60+(bl(NS,u/1000+.2,v/520+.6)-.5)*17+(bl(NS,u/330+.7,v/150+.4)-.5)*4;
}
const soft=(s,k)=>s/(1+Math.abs(s)*k);
function grid(wx0,wy0,res,W,DS){
  if(!NW)mkNoise();
  /* chaque carte a son propre relief : décalage tiré de son nom (le même chez l'hôte et l'invité) */
  let hs=7;for(const ch of String(G.mapt||'std'))hs=(hs*131+ch.charCodeAt(0))%9973;const OX=hs*37,OY=(hs*61%9973)*29;
  const st=GS/res,hf=W?hWinter:DS?hDesert:hSummer,GW=GN+2;
  for(let j=0,q=0;j<GW;j++){const y=wy0+(j-1)*st+OY;for(let i=0;i<GW;i++,q++)GH[q]=hf(wx0+(i-1)*st+OX,y)}
  const ks=1/(2*st*1.414),C0=CH[0],C1=CH[1],C2=CH[2],C3=CH[3],C4=CH[4],C5=CH[5];
  for(let j=0,q=0;j<GN;j++){const y=wy0+j*st+OY;for(let i=0;i<GN;i++,q++){const x=wx0+i*st+OX,o=(j+1)*GW+i+1;
    /* pente face à la lumière (nord-ouest) */
    const sl=(GH[o+GW+1]-GH[o-GW-1])*ks,hh=GH[o];
    const u=x*.8+y*.6,v=y*.8-x*.6;
    let r,g,b,L,vb=0,wb=0;
    /* sentes et pistes : quelques longues courbes, bords fondus */
    let trail=0;{const e=6,t0=bl(NS,x/2300+.13,y/2300+.57),gx=(bl(NS,(x+e)/2300+.13,y/2300+.57)-t0)/e,gy=(bl(NS,x/2300+.13,(y+e)/2300+.57)-t0)/e,gm=Math.sqrt(gx*gx+gy*gy)+1e-6;
      const d1=Math.abs(t0-.5)/gm;if(d1<11)trail=(1-ss(1,9,d1))*ss(.5,.68,bl(NS,x/1500+.2,y/1500+.4))}
    if(DS){
      const big=bl(NM,x/2600+.4,y/2600+.9),md=bl(NM,u/900+.1,v/900+.3),sm=bl(NM,x/260+.7,y/260+.2);
      const sh=soft(sl,sl<0?2.2:4)*.9;
      /* sable : beige doré, un peu plus chaud par grandes zones */
      const t=ss(.25,.75,big*.6+md*.4);
      r=221+t*5;g=186-t*11;b=134-t*20;
      const f=(sm-.5)*.05+(md-.5)*.04;r*=1+f;g*=1+f;b*=1+f;
      /* versants : ombre brune légère, lumière pâle, passage progressif */
      if(sh<0){const k=.72*(1-Math.exp(sh*3));r+=(158-r)*k;g+=(114-g)*k;b+=(76-b)*k}else{const k=.7*(1-Math.exp(-sh*3.4));r+=(246-r)*k;g+=(222-g)*k;b+=(176-b)*k}
      L=1+sh*.5;
      /* plaines sans dunes : sol un peu plus ferme et plus gris */
      const flat=1-ss(.6,6,hh+2.5);wb=flat*ss(.45,.75,md*.5+bl(NM,u/300+.3,v/300+.6)*.5)*.4;
      /* rides : seulement par grandes plages, très fondues */
      vb=ss(.52,.78,bl(NM,u/520+.2,v/380+.5))*(sh<0?Math.max(0,1+sh*5):1);
      if(trail>0){const k=1-trail*.07;r*=k;g*=k;b*=k;vb*=1-trail}
    }else if(W){
      const big=bl(NM,x/2100+.4,y/2100+.9),md=bl(NM,u/620+.1,v/620+.3),pt=bl(NM,u/210+.2,v/210+.8);
      const sh=soft(sl,sl<0?4:9)*1.7;
      r=238;g=242;b=247;
      /* congères : ombres bleutées légères */
      if(sh<0){const k=.85*(1-Math.exp(sh*5.4));r+=(186-r)*k;g+=(203-g)*k;b+=(230-b)*k}else{r+=sh*48;g+=sh*40;b+=sh*18}
      const lo=(big-.5)*.045+(pt-.5)*.014;r*=1+lo;g*=1+lo;b*=1+lo*.6;
      L=1+sh*.5;
      if(trail>0){const k=1-trail*.075;r*=k;g*=k;b*=k*1.012;wb=Math.max(wb,trail*.1)}
    }else{
      const big=bl(NM,(x*.9-y*.43)/2300+.3,(y*.9+x*.43)/2300+.8),md=bl(NM,u/760+.5,v/760+.17),sm=bl(NM,x/300+.7,y/300+.2),pt=bl(NM,u/120+.2,v/120+.6),pt2=bl(NM,x/52+.6,y/52+.1);
      const sh=soft(sl,5)*1.5;
      /* prairie : trois verts proches, fondus les uns dans les autres */
      const moist=ss(.25,.75,big*.45+md*.55-(hh/130)),dry=ss(.5,.8,sm*.5+md*.5+(hh/180))*(1-moist*.8);
      r=107-moist*22;g=134-moist*20;b=65-moist*6;
      r+=(160-r)*dry*.6;g+=(154-g)*dry*.6;b+=(88-b)*dry*.6;
      const tall=ss(.5,.75,pt)*ss(.3,.7,sm)*(1-dry*.6);r*=1-tall*.12;g*=1-tall*.08;b*=1-tall*.12;vb=tall*.7;
      const f=(pt2-.5)*.09+(pt-.5)*.1;r*=1+f*1.1;g*=1+f;b*=1+f*.7;
      r*=1+sh*1.05;g*=1+sh;b*=1+sh*.6;
      L=1+sh;
      /* terre nue : rare, bords fondus */
      wb=ss(.62,.85,pt*.4+sm*.6)*ss(.45,.8,dry)*.5;
      if(trail>0){wb=Math.max(wb,trail*.62);r+=(142-r)*trail*.35;g+=(140-g)*trail*.35;b+=(80-b)*trail*.35}
    }
    C0[q]=r;C1[q]=g;C2[q]=b;C3[q]=L;C4[q]=vb;C5[q]=wb}}
}
/* tuile : sol naturel (pixels), puis champs, chemins, tracés enregistrés */
function bake(lv,ti,tj){

  const W=WIN(),DS=!W&&G.season==='desert';
  const kinds=W?['snow','ice','dirt']:DS?['sandf','sand','reg']:['ga','gb','dirt'];if(lv>=0)for(const k of kinds)if(!ATL[k])mkAtlas(k);
  const far=lv<0,res=far?CRES:RES[lv],ws=SZ/res,wx0=ti*ws-1/res,wy0=tj*ws-1/res,gx0=ti*SZ-1,gy0=tj*SZ-1;
  const c=mkc(PZ),g=c.getContext('2d'),im=g.createImageData(PZ,PZ),D=im.data;
  grid(wx0,wy0,res,W,DS);
  /* fond d'ensemble : pas de grain (il serait agrandi 8 fois) */
  const al=lv===3?0:lv,A0=far?FLAT:ATL[kinds[0]][al],A1=far?FLAT:ATL[kinds[1]][al],A2=far?FLAT:ATL[kinds[2]][al],am=far?0:(AP*res)-1,ash=far?0:AP*res;
  /* couleur de la terre nue (×1/128) */
  const bR=(W?186:DS?196:148)/128,bG=(W?184:DS?162:124)/128,bB=(W?176:DS?122:84)/128,i128=1/128;
  const R0=ROW[0],R1=ROW[1],R2_=ROW[2],R3=ROW[3],R4=ROW[4],R5=ROW[5];
  let o=0;
  for(let py=0;py<PZ;py++){
    const gy=gy0+py,ay=(gy&am)*ash,j=(py/GS|0)*GN,ty=(py%GS)/GS;
    for(let k=0;k<6;k++){const C=CH[k],Rw=ROW[k];for(let i=0;i<GN;i++){const a=C[j+i];Rw[i]=a+(C[j+GN+i]-a)*ty}}
    for(let px=0;px<PZ;px++,o+=4){
      const i=px>>2,tx=(px&3)*.25,ai=(ay+((gx0+px)&am))*3;
      let r=R0[i]+(R0[i+1]-R0[i])*tx,gg=R1[i]+(R1[i+1]-R1[i])*tx,b=R2_[i]+(R2_[i+1]-R2_[i])*tx;
      const vb=R4[i]+(R4[i+1]-R4[i])*tx;let wb=R5[i]+(R5[i+1]-R5[i])*tx;
      if(vb>.01){const va=1-vb;r*=(A0[ai]*va+A1[ai]*vb)*i128;gg*=(A0[ai+1]*va+A1[ai+1]*vb)*i128;b*=(A0[ai+2]*va+A1[ai+2]*vb)*i128}
      else{r*=A0[ai]*i128;gg*=A0[ai+1]*i128;b*=A0[ai+2]*i128}
      if(wb>.01){const L=(R3[i]+(R3[i+1]-R3[i])*tx)*wb,k=1-wb;r=r*k+bR*A2[ai]*L;gg=gg*k+bG*A2[ai+1]*L;b=b*k+bB*A2[ai+2]*L}
      D[o]=r;D[o+1]=gg;D[o+2]=b;D[o+3]=255;
    }}
  g.putImageData(im,0,0);
  g.setTransform(res,0,0,res,-wx0*res,-wy0*res);
  const bx1=wx0+PZ/res,by1=wy0+PZ/res;
  try{drawFields(g,wx0,wy0,bx1,by1,W);drawRoads(g,wx0,wy0,bx1,by1,W);recDraw(g,wx0-2,wy0-2,bx1+2,by1+2,far?20:res===1?1.2:0);if(!far){drawDeco(g,wx0,wy0,bx1,by1,W,DS);if(GX.crSol)c.cs=GX.crSol(g,wx0,wy0,bx1,by1,res);if(GX.arbSol)c.cells=GX.arbSol(g,wx0,wy0,bx1,by1,lv===3,res)}}catch(e){GX.recErr=String(e)}
  return c;
}

/* =====================================================================================================
   CHAMPS ET CHEMINS DE TERRE (emplacements relevés dans la peinture d'origine)
   ===================================================================================================== */
const rng=s=>{s=(s%2147483646)+1;return ()=>{s=(s*16807)%2147483647;return (s-1)/2147483646}};
function drawFields(g,x0,y0,x1,y1,W){
  const F=REC.fields;
  for(let n=0;n<F.length;n++){if(W?n%2:n%3===2)continue;
    const f=F[n],rad=Math.hypot(f.w,f.h)/2+14;if(f.x+rad<x0||f.x-rad>x1||f.y+rad<y0||f.y-rad>y1)continue;
    const r=rng(n*7919+13),w=f.w,h=f.h,gold=f.c.indexOf('170')>=0,type=W?4:gold?1:n%2?3:0;
    g.save();g.translate(f.x,f.y);g.rotate(f.a);
    const base=type===0?'134,112,74':type===1?'186,168,102':type===3?'126,146,78':'226,228,232',al=W?.13:.17;
    /* bord fondu : cinq couches rentrantes */
    for(let k=0;k<5;k++){g.fillStyle=`rgba(${base},${al})`;const o=k*3.4-7;g.beginPath();g.roundRect(-w/2+o,-h/2+o,w-o*2,h-o*2,16-k*2);g.fill()}
    /* larges bandes peu contrastées dans le sens du travail */
    const sp=type===3?22:W?15:12;g.lineCap='round';
    for(let y=-h/2+sp;y<h/2-sp*.6;y+=sp){const e=6+r()*10;
      g.strokeStyle=W?'rgba(150,158,176,.13)':type===0?'rgba(92,72,42,.17)':type===1?'rgba(142,120,60,.16)':'rgba(88,114,52,.17)';g.lineWidth=sp*.52;g.beginPath();g.moveTo(-w/2+e,y);g.lineTo(w/2-e,y);g.stroke();
      g.strokeStyle=W?'rgba(150,158,176,.1)':type===0?'rgba(92,72,42,.12)':'rgba(110,104,54,.1)';g.lineWidth=sp*.26;g.stroke()}
    g.restore()}
}
/* petit décor redessiné : sprites flous préparés une fois par décor */
let DSP=null;
function decoSprites(W,DS){
  const key=W?'w':DS?'d':'s';if(DSP&&DSP.k===key)return DSP;const A=[];
  const blob=(g,x,y,r,c0,c1,e)=>{const q=g.createRadialGradient(x-r*.3,y-r*.35,r*.1,x,y,r);q.addColorStop(0,c0);q.addColorStop(e||.72,c1);q.addColorStop(1,c1.replace(/[\d.]+\)$/,'0)'));g.fillStyle=q;g.beginPath();g.arc(x,y,r,0,7);g.fill()};
  for(let k=1;k<=3;k++)for(let v=0;v<3;v++){const c=mkc(96),g=c.getContext('2d'),r=rng(k*131+v*17);g.translate(44,44);g.scale(16,16);
    /* ombre fondue, dans le sens des bâtiments */
    g.save();g.translate(.6,.45);g.rotate(.5);g.scale(1.5,.95);blob(g,0,0,1,W?'rgba(70,86,120,.3)':DS?'rgba(96,60,28,.32)':'rgba(16,30,14,.36)',W?'rgba(70,86,120,.16)':DS?'rgba(96,60,28,.17)':'rgba(16,30,14,.2)',.5);g.restore();
    if(k===1){const P=W?[['rgba(238,243,248,1)','rgba(196,206,220,1)'],['rgba(170,172,170,1)','rgba(128,130,128,1)']]:DS?[['rgba(150,142,92,1)','rgba(112,104,62,1)'],['rgba(136,130,84,1)','rgba(104,98,58,1)']]:[['rgba(98,132,70,1)','rgba(58,90,46,1)'],['rgba(86,120,62,1)','rgba(52,82,42,1)']];
      for(let i=0;i<5;i++){const a=i*1.26+v,d=i?.5:0,p=P[W?(i<2?1:0):i%2];blob(g,Math.cos(a)*d,Math.sin(a)*d*.85,.55+r()*.25,p[0],p[1],.78)}}
    else if(k===2){g.save();g.rotate(r()*3);g.scale(1.15,.9);blob(g,0,0,.95,W?'rgba(236,240,245,1)':DS?'rgba(204,178,140,1)':'rgba(166,164,150,1)',W?'rgba(150,156,166,1)':DS?'rgba(158,128,92,1)':'rgba(116,114,102,1)',.84);g.restore()}
    else{blob(g,0,0,1,W?'rgba(244,247,250,1)':'rgba(206,182,116,1)',W?'rgba(196,186,156,1)':'rgba(160,134,76,1)',.88)}
    A.push(c)}
  return DSP={k:key,A};
}
function drawDeco(g,x0,y0,x1,y1,W,DS){
  if(!REC.deco)return;const S=decoSprites(W,DS).A,m=36;g.imageSmoothingEnabled=true;
  for(let j=Math.floor((y0-m)/DCS);j<=Math.floor((y1+m)/DCS);j++)for(let i=Math.floor((x0-m)/DCS);i<=Math.floor((x1+m)/DCS);i++){const L=REC.deco.get(i+'|'+j);if(!L)continue;
    for(let q=0;q<L.length;q+=5){const x=L[q+1],y=L[q+2],k=L[q],r=k===3?5:L[q+3]*(k===1?1.25:1);if(x+r*5<x0||x-r*3>x1||y+r*4<y0||y-r*3>y1)continue;
      if(k===1&&GX.buis){const B=GX.buis.L[(L[q+4]>>>3)%3],z=r/8.5;g.imageSmoothingQuality='high';g.save();isoStand(g,x,y);g.globalAlpha=.42;g.drawImage(B.s,B.sx*z,B.sy*z,B.sw*z,B.sh*z);g.globalAlpha=1;g.drawImage(B.m[1],B.x*z,B.y*z,B.w*z,B.h*z);g.restore();continue}
      const u=r/16;g.save();isoStand(g,x,y);g.drawImage(S[(k-1)*3+(L[q+4]>>>3)%3],-44*u,-44*u,96*u,96*u);g.restore()}}
}
function roadGeo(R){
  if(R.geo)return R.geo;const n=R.length/2,L=[];let bx0=1e9,by0=1e9,bx1=-1e9,by1=-1e9;
  for(let i=0;i<n;i++){const x=R[i*2],y=R[i*2+1],xa=R[Math.max(0,i-1)*2],ya=R[Math.max(0,i-1)*2+1],xb=R[Math.min(n-1,i+1)*2],yb=R[Math.min(n-1,i+1)*2+1],d=Math.hypot(xb-xa,yb-ya)||1,nx=-(yb-ya)/d,ny=(xb-xa)/d;
    L.push(nx,ny);if(x<bx0)bx0=x;if(y<by0)by0=y;if(x>bx1)bx1=x;if(y>by1)by1=y}
  return R.geo={n,N:L,bx0,by0,bx1,by1};
}
function roadPath(g,R,G0,off){
  const n=G0.n,N=G0.N,P=i=>[R[i*2]+N[i*2]*off,R[i*2+1]+N[i*2+1]*off];
  g.beginPath();let p=P(0);g.moveTo(p[0],p[1]);
  for(let i=1;i<n-1;i++){const a=P(i),b=P(i+1);g.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2)}
  p=P(n-1);g.lineTo(p[0],p[1]);
}
function drawRoads(g,x0,y0,x1,y1,W){
  for(let k=0;k<REC.roads.length;k++){const R=REC.roads[k],G0=roadGeo(R);if(G0.bx0-30>x1||G0.by0-30>y1||G0.bx1+30<x0||G0.by1+30<y0)continue;
    g.lineCap='round';g.lineJoin='round';
    const S=(off,w,col,dash)=>{roadPath(g,R,G0,off);g.strokeStyle=col;g.lineWidth=w;if(dash){g.setLineDash(dash)}g.stroke();if(dash)g.setLineDash([])};
    /* bords fondus, deux ornières douces, rien d'autre */
    if(W){for(let q=38;q>=19;q-=1.6)S(0,q,'rgba(160,156,158,.062)');for(const o of [-5.6,5.6])for(let q=7.6;q>1.5;q-=1)S(o,q,'rgba(112,104,100,.065)')}
    else{for(let q=38;q>=19;q-=1.6)S(0,q,'rgba(152,130,90,.095)');for(const o of [-5.6,5.6])for(let q=7.6;q>1.5;q-=1)S(o,q,'rgba(104,82,50,.062)');for(let q=5;q>1.5;q-=1)S(0,q,'rgba(120,132,74,.07)')}
  }
}

/* =====================================================================================================
   AFFICHAGE
   ===================================================================================================== */
let lastChk=0;
function flushDirty(){
  if(!dirty.length)return;
  for(const [k,t] of tiles){const ws=SZ/RES[t.lv],x=t.i*ws,y=t.j*ws;
    for(let i=0;i<dirty.length;i+=3){const r=dirty[i+2];if(dirty[i]>x-r&&dirty[i]<x+ws+r&&dirty[i+1]>y-r&&dirty[i+1]<y+ws+r){t.old=1;break}}}
  dirty.length=0;
}
GX.fond=()=>{if(!cq.length)return false;const i=cq[0],j=cq[1];cq.splice(0,2);try{const c=bake(-1,i,j);if(c)ctiles.set(i+'|'+j,c)}catch(e){GX.recErr=String(e)}return true};
/* dessin du sol visible : renvoie false si le mode net est indisponible (l'ancien agrandissement prend le relais) */
GX.sol=function(sx,sy,ex,ey,pxu){
  GX.arbVu=0;
  if(!GX.on||!terr||!REC.ok||REC.terr!==terr||GX.q===0||FF2D.leger()){if(GX.pump)GX.pump();return false}
  flushDirty();
  const lv=pxu<=.8&&GX.arbSol&&GX.arb.A?3:pxu<=1.35||GX.q===1?0:pxu<=2.7?1:2,res=RES[lv],ws=SZ/res,now=performance.now();
  const i0=Math.floor(sx/ws),j0=Math.floor(sy/ws),i1=Math.floor((ex-.01)/ws),j1=Math.floor((ey-.01)/ws);
  const ci0=Math.max(0,Math.floor(sx/CWS)),cj0=Math.max(0,Math.floor(sy/CWS)),ci1=Math.floor((ex-.01)/CWS),cj1=Math.floor((ey-.01)/CWS);
  /* un arbre ou un rocher gravé dans une tuile a disparu : la tuile est refaite */
  if(now-lastChk>250){lastChk=now;for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const t=tiles.get(lv+'|'+i+'|'+j),L=t&&t.c.cells;if(L&&!t.old)for(let q=0;q<L.length;q+=2)if(G.blk[L[q]]!==L[q+1]){t.old=1;t.bt=0;break}}}
  const need=[];let miss=0,busy=0;
  /* une tuile marquée (tache de sang, brûlure) est refaite au plus une fois par seconde et demie */
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){if(isoOut(i*ws,j*ws,ws,ws,0))continue;const k=lv+'|'+i+'|'+j,t=tiles.get(k);if(!t){miss++;need.push(i,j)}else if(t.old&&now-t.bt>1500)need.push(i,j)}
  /* Travail étalé : UNE création par image, dans cet ordre.
     1) fond d'ensemble de la zone vue (toutes ses tuiles d'un coup au tout premier affichage : c'est encore le chargement) */
  if(cq.length){const first=!ctiles.size;
    for(let n=0;n<cq.length&&(first||!busy);n+=2){const i=cq[n],j=cq[n+1];if(i<ci0||i>ci1||j<cj0||j>cj1)continue;
      let c=null;try{c=bake(-1,i,j)}catch(e){GX.recErr=String(e)}cq.splice(n,2);n-=2;if(c)ctiles.set(i+'|'+j,c);busy=1}}
  /* 2) une tuile nette, la plus proche du centre */
  if(!busy&&need.length){
    const cx=(sx+ex)/2/ws-.5,cy=(sy+ey)/2/ws-.5;let bi=0,bd=1e18;for(let n=0;n<need.length;n+=2){const d=(need[n]-cx)**2+(need[n+1]-cy)**2;if(d<bd){bd=d;bi=n}}
    const i=need[bi],j=need[bi+1],k=lv+'|'+i+'|'+j,old=tiles.get(k),t0=performance.now();let c=null;
    try{c=bake(lv,i,j)}catch(e){GX.on=0;GX.err=String(e);return false}
    if(c){tiles.delete(k);tiles.set(k,{c,lv,i,j,bt:now});if(!old)miss--}GX.st.bk++;busy=1;GX.st.last=performance.now()-t0;
    if(tiles.size>TMAX){let n=tiles.size-TMAX;for(const k of tiles.keys()){if(n--<=0)break;const t=tiles.get(k);if(t.lv===lv&&t.i>=i0&&t.i<=i1&&t.j>=j0&&t.j<=j1)continue;tiles.delete(k)}}
  }
  /* 3) sinon le reste du fond d'ensemble, puis la finition des modèles */
  if(!busy&&cq.length){const i=cq[0],j=cq[1];cq.splice(0,2);try{const c=bake(-1,i,j);if(c)ctiles.set(i+'|'+j,c)}catch(e){GX.recErr=String(e)}busy=1}
  if(!busy&&GX.pump)GX.pump();
  if(miss>0){let full=1;for(let j=cj0;j<=cj1&&full;j++)for(let i=ci0;i<=ci1;i++)if(i*CWS<WW&&j*CWS<WH&&!ctiles.has(i+'|'+j)){full=0;break}
    if(!full)ctx.drawImage(terr,sx*TQ,sy*TQ,(ex-sx)*TQ,(ey-sy)*TQ,sx,sy,ex-sx,ey-sy);
    ctx.save();ctx.beginPath();ctx.rect(sx,sy,ex-sx,ey-sy);ctx.clip();ctx.imageSmoothingEnabled=true;
    for(let j=cj0;j<=cj1;j++)for(let i=ci0;i<=ci1;i++){if(isoOut(i*CWS,j*CWS,CWS,CWS,0))continue;const c=ctiles.get(i+'|'+j),q=CWS/SZ;if(c)ctx.drawImage(c,0,0,SZ+2,SZ+2,i*CWS-q,j*CWS-q,CWS+2*q,CWS+2*q)}
    ctx.restore()}
  ctx.save();ctx.beginPath();ctx.rect(sx,sy,ex-sx,ey-sy);ctx.clip();
  const m=1/res;
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){if(isoOut(i*ws,j*ws,ws,ws,0))continue;const k=lv+'|'+i+'|'+j,t=tiles.get(k);if(!t)continue;tiles.delete(k);tiles.set(k,t);ctx.drawImage(t.c,i*ws-m,j*ws-m,ws+2*m,ws+2*m)}
  ctx.restore();
  /* 1 : ombres déjà dans le sol ; 2 : arbres et rochers aussi */
  GX.arbVu=GX.arbSol&&GX.arb.A?(lv===3&&miss<=0?2:1):0;
  GX.st.n=tiles.size;GX.st.cq=cq.length/2;GX.st.miss=miss;
  if(GX.drawCraters)GX.drawCraters(sx,sy,ex,ey,{tiles,lv,i0,j0,i1,j1,ws});
  return true;
};
/* rochers : une seule ombre fondue, plus de débris en carrés autour */
{const o=rockMass;rockMass=function(g,cx,cy,R,n,seed,W,small){
  const q=g.createRadialGradient(0,0,0,0,0,1);const c=W?'62,76,108':G.season==='desert'?'84,52,26':'14,22,14';q.addColorStop(0,`rgba(${c},.42)`);q.addColorStop(.55,`rgba(${c},.26)`);q.addColorStop(1,`rgba(${c},0)`);
  g.save();g.translate(cx+R*.3,cy+R*.28);g.rotate(.45);g.scale(R*1.35,R*.98);g.fillStyle=q;g.beginPath();g.arc(0,0,1,0,7);g.fill();g.restore();
  let first=1;g.fillRect=()=>{};g.fill=function(){if(first){first=0;return}CanvasRenderingContext2D.prototype.fill.apply(this,arguments)};
  try{return o.apply(this,arguments)}finally{delete g.fillRect;delete g.fill}}}
{const o=rockSprites2;rockSprites2=function(){const r=o();if(r&&!r.gx){r.gx=1;const W=WIN(),c=W?'122,132,150':G.season==='desert'?'132,96,60':'74,70,52';
  for(const k of r.sc){const g=k.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,128,128);const q=g.createRadialGradient(64,64,4,64,64,62);const k0=W?.5:.72;q.addColorStop(0,`rgba(${c},${k0})`);q.addColorStop(.42,`rgba(${c},${k0*.72})`);q.addColorStop(1,`rgba(${c},0)`);g.fillStyle=q;g.fillRect(0,0,128,128)}}return r}}
GX.plein=()=>{cq=[];for(let j=0;j*CWS<WH;j++)for(let i=0;i*CWS<WW;i++)if(!ctiles.has(i+'|'+j))cq.push(i,j);if(GX.arb)GX.arb.refait()};
GX.purge=()=>{const v=c=>{if(c)c.width=c.height=0};for(const t of tiles.values())v(t.c);tiles.clear();for(const c of ctiles.values())v(c);ctiles.clear();cq=[];dirty.length=0;for(const k in ATL)delete ATL[k];DSP=null;GX.buis=null;if(GX.arb)GX.arb.vide();if(GX.crat)GX.crat.vide()};
GX.bake=bake;GX.tiles=()=>tiles;GX.rec=REC;GX.mark=(x,y,r)=>{if(dirty.length<600)dirty.push(x,y,r)};
}
/* ===== v287 (refonte graphique) — scène témoin : explosions, minerai d'or, finition des modèles, compteur =====
   Tout est du dessin : tirages par Math.random (comme gfxBoom d'origine), jamais ceux de la partie ; rien ne modifie l'état du jeu. */
{
const NZ=256;let NF=null,NW=null;
const nz=()=>{if(NF)return;let s=24681357;const r=()=>{s=(s*16807)%2147483647;return (s-1)/2147483646};NW=new Float32Array(NZ*NZ);for(let i=0;i<NW.length;i++)NW[i]=r();
  NF=new Float32Array(NZ*NZ);let amp=.5,tot=0;for(const c of [4,8,16,32,64]){const g=new Float32Array(c*c);for(let i=0;i<g.length;i++)g[i]=r();
    for(let y=0;y<NZ;y++){const fy=y/NZ*c,y0=fy|0,ty=fy-y0,sy=ty*ty*(3-2*ty),y1=(y0+1)%c;for(let x=0;x<NZ;x++){const fx=x/NZ*c,x0=fx|0,tx=fx-x0,sx=tx*tx*(3-2*tx),x1=(x0+1)%c;
      NF[y*NZ+x]+=amp*((g[y0*c+x0]*(1-sx)+g[y0*c+x1]*sx)*(1-sy)+(g[y1*c+x0]*(1-sx)+g[y1*c+x1]*sx)*sy)}}tot+=amp;amp*=.5}
  let mn=9,mx=-9;for(let i=0;i<NF.length;i++){NF[i]/=tot;if(NF[i]<mn)mn=NF[i];if(NF[i]>mx)mx=NF[i]}for(let i=0;i<NF.length;i++)NF[i]=(NF[i]-mn)/(mx-mn)};
const bl=(T,u,v)=>{u-=Math.floor(u);v-=Math.floor(v);const x=u*NZ,y=v*NZ,x0=x|0,y0=y|0,tx=x-x0,ty=y-y0,x1=(x0+1)&255,y1=(y0+1)&255,a=T[y0*NZ+x0],b=T[y0*NZ+x1],c=T[y1*NZ+x0],d=T[y1*NZ+x1];return (a+(b-a)*tx)*(1-ty)+(c+(d-c)*tx)*ty};
const ss=(a,b,x)=>{x=(x-a)/(b-a);return x<=0?0:x>=1?1:x*x*(3-2*x)},cl=(x,a,b)=>x<a?a:x>b?b:x;
const mkc=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h||w;return c};

/* ---------- images des effets : volutes éclairées, flammes à cœur chaud, anneau de poussière, éclair ---------- */
const FX={};
function puff(seed,lit,dark,dens,turb){
  const S=128,c=mkc(S),g=c.getContext('2d'),im=g.createImageData(S,S),D=im.data,ox=seed*.371,oy=seed*.613;
  for(let y=0,o=0;y<S;y++)for(let x=0;x<S;x++,o+=4){const nx=(x/S-.5)*2,ny=(y/S-.5)*2,r=Math.hypot(nx,ny);
    const n1=bl(NF,x/S*.55+ox,y/S*.55+oy),n2=bl(NF,x/S*1.7+oy,y/S*1.7+ox),n1b=bl(NF,(x+4)/S*.55+ox,(y+4)/S*.55+oy);
    const dn=1.02-r*1.12+(n1-.5)*turb+(n2-.5)*turb*.45,a=ss(0,.4,dn)*dens*ss(.99,.8,r),li=cl(.5+(n1-n1b)*7+(-nx-ny)*.24+(n2-.5)*.25,0,1);
    D[o]=dark[0]+(lit[0]-dark[0])*li;D[o+1]=dark[1]+(lit[1]-dark[1])*li;D[o+2]=dark[2]+(lit[2]-dark[2])*li;D[o+3]=a*255}
  g.putImageData(im,0,0);return c}
function flame(seed,ramp){
  const S=128,c=mkc(S),g=c.getContext('2d'),im=g.createImageData(S,S),D=im.data,ox=seed*.291,oy=seed*.757;
  for(let y=0,o=0;y<S;y++)for(let x=0;x<S;x++,o+=4){const nx=(x/S-.5)*2,ny=(y/S-.5)*2,r=Math.hypot(nx,ny);
    const n1=bl(NF,x/S*.6+ox,y/S*.6+oy),n2=bl(NF,x/S*1.9+oy,y/S*1.9+ox);
    const dn=1-r*1.1+(n1-.5)*1.25+(n2-.5)*.5,T=cl(dn*1.15+(n2-.5)*.5,0,.999)*(ramp.length-1),i=T|0,f=T-i,A=ramp[i],B=ramp[i+1];
    D[o]=A[0]+(B[0]-A[0])*f;D[o+1]=A[1]+(B[1]-A[1])*f;D[o+2]=A[2]+(B[2]-A[2])*f;D[o+3]=ss(0,.3,dn)*ss(.99,.78,r)*255}
  g.putImageData(im,0,0);return c}
function mkFx(){
  nz();const W=WIN(),DS=!W&&G&&G.season==='desert';FX.se=G&&G.season;
  FX.sm=[1,2,3,4].map(k=>puff(k*3.1,[104,98,92],[22,20,19],.92,1.15));        /* fumée noire de combustion */
  FX.sg=[1,2,3,4].map(k=>puff(k*5.3+1,[196,192,186],[84,82,82],.8,1.05));      /* fumée grise qui se dissipe */
  FX.du=[1,2,3].map(k=>puff(k*7.7+2,W?[250,252,255]:DS?[236,208,160]:[176,150,112],W?[178,190,206]:DS?[150,118,78]:[92,74,50],.72,1));  /* poussière du décor */
  FX.hot=[1,2,3].map(k=>flame(k*2.3,[[130,30,8],[235,92,20],[255,176,60],[255,236,170],[255,255,246]]));
  FX.mid=[1,2,3].map(k=>flame(k*4.9+3,[[40,14,8],[120,34,10],[214,78,18],[255,150,48],[255,214,120]]));
  /* anneau de souffle : couronne de poussière irrégulière */
  {const S=192,c=mkc(S),g=c.getContext('2d'),im=g.createImageData(S,S),D=im.data,col=W?[240,246,252]:DS?[232,206,160]:[205,190,160];
    for(let y=0,o=0;y<S;y++)for(let x=0;x<S;x++,o+=4){const nx=(x/S-.5)*2,ny=(y/S-.5)*2,r=Math.hypot(nx,ny),n=bl(NF,x/S*1.3+.2,y/S*1.3+.6),n2=bl(NF,x/S*4+.5,y/S*4+.1);
      const q=(r-.78-(n-.5)*.16)/.085,a=Math.exp(-q*q)*cl(.35+(n2-.35)*2.2,0,1)+Math.exp(-Math.pow((r-.6)/.2,2))*.18*n;D[o]=col[0];D[o+1]=col[1];D[o+2]=col[2];D[o+3]=cl(a,0,1)*255}
    g.putImageData(im,0,0);FX.ring=c}
  /* éclair : cœur + rayons inégaux */
  {const S=160,c=mkc(S),g=c.getContext('2d');let gr=g.createRadialGradient(80,80,0,80,80,78);gr.addColorStop(0,'rgba(255,255,250,1)');gr.addColorStop(.18,'rgba(255,240,190,.85)');gr.addColorStop(.45,'rgba(255,170,70,.3)');gr.addColorStop(1,'rgba(255,120,40,0)');g.fillStyle=gr;g.fillRect(0,0,S,S);
    g.globalCompositeOperation='lighter';let s=77;const r=()=>{s=(s*16807)%2147483647;return (s-1)/2147483646};
    for(let i=0;i<11;i++){const a=i/11*6.283+r()*.4,L=38+r()*40,w=1.6+r()*3.2;g.save();g.translate(80,80);g.rotate(a);const g2=g.createLinearGradient(0,0,L,0);g2.addColorStop(0,'rgba(255,250,220,.9)');g2.addColorStop(1,'rgba(255,190,90,0)');g.fillStyle=g2;g.beginPath();g.moveTo(0,-w);g.lineTo(L,0);g.lineTo(0,w);g.closePath();g.fill();g.restore()}
    FX.flash=c}
  /* lumière chaude posée sur le sol et les volumes voisins */
  {const S=128,c=mkc(S),g=c.getContext('2d'),gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(255,232,184,1)');gr.addColorStop(.35,'rgba(255,214,160,.6)');gr.addColorStop(.7,'rgba(255,200,150,.2)');gr.addColorStop(1,'rgba(255,196,150,0)');g.fillStyle=gr;g.fillRect(0,0,S,S);FX.light=c}
}
const fxReady=()=>{if(!FX.sm||FX.se!==(G&&G.season))mkFx()};

/* ---------- explosion : éclair, boule de feu irrégulière qui refroidit, fumée en volume, poussière rasante, éclats qui rebondissent ---------- */
GX.boom=function(x,y,s,delay){
  if(GX.fxOff||!HIQ())return false;
  /* les petits impacts (obus, balles) sont très fréquents : moins de particules, plus courtes */
  fxReady();const sm=s<.6,q=QF()*(sm?.6:1),lf=sm?.7:1,d0=-(delay||0),n=k=>Math.max(1,Math.round(k*q)),R=Math.random,rs=Math.sqrt(s);
  for(let i=0;i<n(3+3*s);i++){const a=R()*6.283,v=R()*30*s;pAdd({gx:1,s:'f2',x:x+Math.cos(a)*7*s*R(),y:y+Math.sin(a)*6*s*R(),z:2+R()*8*s,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.8,vz:16+R()*36,r:(6+R()*5)*rs,gr:(13+R()*11)*rs,a:1,life:.5+R()*.35+.25*s,dr:3.4,t:d0-R()*.05})}
  for(let i=0;i<n(3+4*s);i++){const a=R()*6.283;pAdd({gx:1,s:'s2',x:x+Math.cos(a)*9*s*R(),y:y+Math.sin(a)*8*s*R(),z:4+R()*12*s,vx:(R()-.5)*26,vy:(R()-.5)*18,vz:(9+R()*15)*(.6+.4*s),r:(7+R()*5)*rs,gr:(6+R()*5)*rs,a:.74,life:(3+R()*3+1.3*s)*lf,dr:.7,w:.8,k2:R()<.45?1:0,t:d0-.1-R()*.28})}
  for(let i=0;i<n(3+4*s);i++){const a=R()*6.283,v=(55+R()*85)*rs;pAdd({gx:1,s:'dz',x,y,z:1,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.8,vz:6+R()*18*s,r:4+3*s,gr:(15+R()*10)*rs,a:.62,life:(.8+R()*.9)*lf,dr:2.4,w:.4,t:d0-R()*.04})}
  for(let i=0;i<n(3+4*s);i++){const a=R()*6.283,v=(40+R()*90)*rs,vz=(100+R()*170)*rs;pAdd({gx:2,s:'d2',x,y,z:3,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.85,vz,vz0:vz,bn:1+(R()*2|0),g:540,r:.55+R()*.8*Math.min(1.4,s),ln:.7+R()*1.7*Math.min(1.4,s),ro:R()*6.283,vr:(R()-.5)*26,hot:R()<.3?1:0,a:1,life:(1.5+R()*.9)*lf,t:d0})}
  for(let i=0;i<n(4*s);i++){const a=R()*6.283,v=170+R()*190;pAdd({s:'sk',add:1,x,y,z:6,vx:Math.cos(a)*v,vy:Math.sin(a)*v,vz:40+R()*150,g:300,r:1,a:1,life:.25+R()*.3,t:d0})}
  if(s>=.5)craterBake(x,y,7+11*s);
  return true;
};
/* cratères : images créées une fois (6 formes × 3 tailles par décor), posées sur le sol à chaque image ; les plus anciens s'effacent */
GX.cr=[];const CRS=new Map();
GX.crater=function(x,y,r){if(!(x===x&&y===y&&r>0))return;GX.cr.push({x,y,r,v:(Math.random()*6)|0,t:G.t});if(GX.cr.length>220)GX.cr.splice(0,GX.cr.length-220)};
GX.drawCraters=function(sx,sy,ex,ey){
  const L=GX.cr,n=L.length;if(!n||GX.dbg.noCr)return;const KZ=G.cam.z*dpr>3?4:G.cam.z*dpr>1.5?2:1;
  for(let i=0;i<n;i++){const c=L[i],R=c.r*1.7;if(c.x+R<sx||c.x-R>ex||c.y+R<sy||c.y-R>ey)continue;
    const b=c.r<13?10:c.r<22?18:28,K=KZ,key=G.season+'|'+c.v+'|'+b+'|'+K;let sp=CRS.get(key);
    if(!sp){const S=Math.ceil(b*3.4*K);sp=mkc(S);const g=sp.getContext('2d');g.setTransform(K,0,0,K,S/2,S/2);GX.craters(g,[{x:0,y:0,r:b,sd:c.v*7919+b*31+5}]);sp.R=b*1.7;CRS.set(key,sp)}
    const k=c.r/b,R2=sp.R*k,old=n-i>180?(n-i-180)/40:0;ctx.globalAlpha=old>0?Math.max(.15,1-old):1;ctx.drawImage(sp,c.x-R2,c.y-R2,R2*2,R2*2)}
  ctx.globalAlpha=1;
};
GX.craters=function(g,list){
  const W=WIN(),DS=!W&&G.season==='desert';
  for(const c of list){
    let s=c.sd%2147483646+1;const r=()=>{s=(s*16807)%2147483647;return (s-1)/2147483646},x=c.x,y=c.y,q=c.r;
    const earth=W?[64,54,44]:DS?[118,92,60]:[62,48,30],E=(k,a)=>`rgba(${earth.map(v=>Math.min(255,v*k)|0)},${a})`;
    const q0=q;
    {const q=q0*.5;
    /* sol brûlé, puis terre projetée : traînées courtes et mottes, plus denses près du bord */
    let gr=g.createRadialGradient(x,y,q*.4,x,y,q*2.6);gr.addColorStop(0,'rgba(20,15,10,.5)');gr.addColorStop(.55,'rgba(28,21,14,.22)');gr.addColorStop(1,'rgba(30,24,18,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,q*2.6,0,7);g.fill();
    for(let i=0,n=46+q*3;i<n;i++){const a=r()*6.283,t=r()*r(),d=q*(1.05+t*2.6),L=q*(.12+r()*.5)*(1-t*.6),w=q*(.03+r()*.07),px=x+Math.cos(a)*d,py=y+Math.sin(a)*d*.86;
      g.fillStyle=E(.75+r()*.7,(.5+r()*.35)*(1-t*.5));g.beginPath();g.ellipse(px,py,L,w,Math.atan2(Math.sin(a)*.86,Math.cos(a)),0,7);g.fill()}
    for(let i=0,n=20+q*2;i<n;i++){const a=r()*6.283,d=q*(1.1+r()*r()*3),z=q*(.03+r()*.07),px=x+Math.cos(a)*d,py=y+Math.sin(a)*d*.86;g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(px+z*.6,py+z*.6,z,z*.7,0,0,7);g.fill();g.fillStyle=E(1.1+r()*.8,.95);g.beginPath();g.ellipse(px,py,z,z*.75,r()*3,0,7);g.fill()}
    /* cuvette au contour souple */
    const P=[];for(let i=0;i<16;i++){const a=i/16*6.283,k=q*(.84+r()*.26);P.push([x+Math.cos(a)*k,y+Math.sin(a)*k*.86])}
    const loop=(f)=>{g.beginPath();for(let i=0;i<=16;i++){const p=P[i%16],n=P[(i+1)%16],mx=x+((p[0]+n[0])/2-x)*f,my=y+((p[1]+n[1])/2-y)*f;if(!i)g.moveTo(mx,my);else{const c=P[i%16];g.quadraticCurveTo(x+(c[0]-x)*f,y+(c[1]-y)*f,mx,my)}}g.closePath()};
    gr=g.createRadialGradient(x+q*.1,y+q*.1,q*.05,x,y,q*.95);gr.addColorStop(0,'rgba(14,11,8,.96)');gr.addColorStop(.6,E(.42,.96));gr.addColorStop(1,E(.8,.95));g.fillStyle=gr;loop(1);g.fill();
    /* bourrelet granuleux : mottes éclairées au nord-ouest, à l'ombre au sud-est */
    for(let i=0,n=38+q*2;i<n;i++){const a=r()*6.283,k=q*(.9+r()*.28),z=q*(.07+r()*.1),px=x+Math.cos(a)*k,py=y+Math.sin(a)*k*.86,l=-Math.cos(a)*.7-Math.sin(a)*.72;
      g.fillStyle='rgba(0,0,0,.28)';g.beginPath();g.ellipse(px+z*.5,py+z*.55,z,z*.72,0,0,7);g.fill();
      g.fillStyle=E(1.05+l*.5+r()*.3,1);g.beginPath();g.ellipse(px,py,z,z*.74,r()*3,0,7);g.fill();
      if(l>.2){g.fillStyle=`rgba(255,238,206,${(.3*l).toFixed(2)})`;g.beginPath();g.ellipse(px-z*.25,py-z*.28,z*.5,z*.32,0,0,7);g.fill()}}
    g.strokeStyle='rgba(255,236,200,.16)';g.lineWidth=q*.09;g.lineCap='round';g.beginPath();g.arc(x,y,q*.6,.4,1.45);g.stroke();
    }
  }
};
/* au plafond de particules : on retire la plus usée d'un échantillon, jamais la nouvelle explosion */
let evI=0;
GX.evict=function(){const P=G.pts,n=P.length;if(!n)return false;let b=-1,bs=-1;for(let k=0;k<56;k++){const i=(evI+k*7)%n,p=P[i],sc=(p.t<0?0:p.t/p.life)+(p.s==='f2'||p.s==='fi'?-.3:0)+(p.s==='d2'||p.s==='db'||p.s==='sk'?.25:0);if(sc>bs){bs=sc;b=i}}
  evI=(evI+397)%n;if(b<0||bs<.12)return false;P[b]=P[n-1];P.pop();return true};
/* rebond des éclats (après le calcul d'origine, qui les arrête au sol) */
{const o=gfxUpdate;gfxUpdate=function(dt){const r=o.apply(this,arguments);const P=G.pts;if(P)for(let i=0;i<P.length;i++){const p=P[i];if(p.gx===2&&p.z===0&&p.vz===0&&p.t>0){if(p.bn>0){p.bn--;p.vz0*=.42;p.vz=p.vz0;p.vx*=.55;p.vy*=.55;p.vr*=.6}else{p.vx*=.8;p.vy*=.8;p.vr=0}}}return r}}
GX.parts=function(x0,y0,x1,y1,layer){
  const P=G.pts;if(!P||!P.length||GX.dbg.noParts)return;fxReady();const pz=G.cam.z*dpr,far=pz<1.15;
  for(const p of P){
    if(!p.gx||p.t<0)continue;if(p.x<x0-90||p.y<y0-90||p.x>x1+90||p.y>y1+130)continue;
    const k=p.t/p.life,s=p.s;
    if(layer===0){
      if(s==='s2'){const a=p.a*(k<.08?k/.08:Math.pow(1-k,1.25));if(a<.01)continue;const r=p.r,S=p.k2&&k>.25?FX.sg:FX.sm;ctx.globalAlpha=a;ctx.drawImage(S[p.v+(p.k2?1:0)],p.x-r,p.y-p.z-r,r*2,r*2);
}
      else if(s==='dz'){if(far&&(p.v&1))continue;const a=p.a*(k<.1?k/.1:(1-k)*(1-k));if(a<.01)continue;const r=p.r;ctx.globalAlpha=a;ctx.drawImage(FX.du[p.v],p.x-r,p.y-p.z-r*.8,r*2,r*1.6)}
    }else{
      if(s==='f2'){const r=p.r,X=p.x,Y=p.y-p.z;
        /* flammes opaques et marbrées, cœur chaud additif au début, puis la flamme se fond en fumée noire */
        const am=k<.08?k/.08:k<.5?1:(1-k)/.5,ah=k<.3?1-k/.3:0,as=k>.35?(k<.7?(k-.35)/.35:(1-k)/.3):0;
        if(r*pz<9){if(k<.5){ctx.globalAlpha=am;ctx.drawImage(k<.18?FX.hot[p.v]:FX.mid[p.v],X-r,Y-r,r*2,r*2)}else{ctx.globalAlpha=as*.85;ctx.drawImage(FX.sm[p.v],X-r*1.1,Y-r*1.1,r*2.2,r*2.2)}}
        else{if(as>.01){ctx.globalAlpha=as*.85;ctx.drawImage(FX.sm[p.v],X-r*1.1,Y-r*1.1,r*2.2,r*2.2)}
          if(am>.01&&k<.9){ctx.globalAlpha=am;ctx.drawImage(FX.mid[p.v],X-r,Y-r,r*2,r*2)}
          if(ah>.01){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=ah*.6;ctx.drawImage(FX.hot[(p.v+1)%3],X-r*.8,Y-r*.8,r*1.6,r*1.6);ctx.globalCompositeOperation='source-over'}}}
      else if(s==='d2'){const X=p.x,Y=p.y-p.z;ctx.globalAlpha=k>.8?(1-k)*5:1;
        if(p.ln*pz<3.2){const w=p.r*1.5;if(p.z>1.5){ctx.fillStyle='rgba(0,0,0,.22)';ctx.fillRect(X-w/2+p.z*.45,p.y-w/2+p.z*.28,w,w)}ctx.fillStyle=p.hot&&k<.4?'#e8792a':'#24211d';ctx.fillRect(X-w/2,Y-w/2,w,w)}
        else{const an=p.ro+p.vr*p.t,cx=Math.cos(an)*p.ln,sy=Math.sin(an)*p.ln;ctx.lineCap='butt';ctx.lineWidth=p.r;
          if(p.z>1.5){ctx.strokeStyle='rgba(0,0,0,.22)';ctx.beginPath();ctx.moveTo(X-cx+p.z*.45,p.y-sy*.5+p.z*.28);ctx.lineTo(X+cx+p.z*.45,p.y+sy*.5+p.z*.28);ctx.stroke()}
          ctx.strokeStyle=p.v===0?'#2b2723':p.v===1?'#3d3a36':'#1c1a18';ctx.beginPath();ctx.moveTo(X-cx,Y-sy);ctx.lineTo(X+cx,Y+sy);ctx.stroke();
          if(p.hot&&k<.5){ctx.globalCompositeOperation='lighter';ctx.strokeStyle='rgba(255,150,50,'+(1-k*2).toFixed(2)+')';ctx.lineWidth=p.r*1.2;ctx.beginPath();ctx.moveTo(X-cx,Y-sy);ctx.lineTo(X+cx,Y+sy);ctx.stroke();ctx.globalCompositeOperation='source-over'}}}
    }
  }
  ctx.globalAlpha=1;
};
/* éclair et lumière ('ex'), souffle au sol ('sw') : remplacent le disque et le cercle parfaits */
GX.fx=function(f){
  if(GX.fxOff||!HIQ()||(f.k!=='ex'&&f.k!=='sw'))return false;
  if(GX.dbg.noFx)return true;
  fxReady();const p=f.t/f.max,x=f.x,y=f.y;
  if(f.k==='sw'){const r=f.r*(.25+.95*Math.sqrt(p));ctx.globalAlpha=(1-p)*(1-p)*.8;ctx.drawImage(FX.ring,x-r,y-r*.82,r*2,r*1.64);ctx.globalAlpha=1;return true}
  /* lumière : éclaire le sol et les unités proches en respectant leur matière (les zones sombres restent sombres) */
  /* lumière : courte et de taille contenue (un grand fondu « overlay » coûte cher) ; elle éclaire le sol et les unités proches
     en respectant leur matière : les zones sombres restent sombres */
  if(p<.6&&f.r>=56){const L=f.r*(1.05+.5*p),la=(1-p/.6)*(1-p/.6);ctx.globalCompositeOperation='overlay';ctx.globalAlpha=la*.9;ctx.drawImage(FX.light,x-L,y-L*.85,L*2,L*1.7);ctx.globalCompositeOperation='lighter'}
  else ctx.globalCompositeOperation='lighter';
  if(f.r<56){if(p<.5){const r=f.r*(.35+.5*p);ctx.globalAlpha=(1-p*2)*.8;ctx.drawImage(FX.light,x-r,y-r,r*2,r*2)}}
  else if(p<.16){const q=p/.16,r=f.r*(.5+.9*q);ctx.globalAlpha=(1-q)*(1-q)*.95;ctx.drawImage(FX.flash,x-r,y-r,r*2,r*2)}
  ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';return true;
};

/* ---------- minerai d'or : terre retournée, filons épais et brillants, blocs de roche à facettes porteurs d'or, amas de pépites.
   Même gabarit que l'image d'origine (56 unités, centre 28) : mêmes cases, même taille à l'écran. ---------- */
GX.ore=function(k){
  if(k!=='or'||GX.oreOff)return null;
  const out=[],W=WIN();
  for(let v=0;v<6;v++){
    const K=4,c=mkc(56*K),g=c.getContext('2d');g.scale(K,K);
    let s=v*7919+977;const r=()=>{s=(s*16807)%2147483647;return (s-1)/2147483646};const cx=28,cy=28;
    /* terre retournée : bords diffus pour se fondre avec les cases voisines */
    for(let i=0;i<16;i++){const a=r()*6.283,d=r()*11,rx=7+r()*9,ry=5+r()*7,x=cx+Math.cos(a)*d,y=cy+Math.sin(a)*d,gr=g.createRadialGradient(x,y,0,x,y,rx),b=W?'132,126,118':i%3?'96,76,50':'74,58,38';
      gr.addColorStop(0,`rgba(${b},.42)`);gr.addColorStop(1,`rgba(${b},0)`);g.fillStyle=gr;g.beginPath();g.ellipse(x,y,rx,ry,r()*3,0,7);g.fill()}
    /* gravier et mottes, avec leur ombre */
    for(let i=0;i<90;i++){const a=r()*6.283,d=Math.sqrt(r())*20,x=cx+Math.cos(a)*d,y=cy+Math.sin(a)*d*.85,z=.25+r()*.6;g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(x+z*.5,y+z*.5,z,z*.7,0,0,7);g.fill();g.fillStyle=r()<.5?'rgba(58,46,32,.9)':'rgba(176,160,132,.85)';g.beginPath();g.ellipse(x,y,z,z*.72,r()*3,0,7);g.fill()}
    /* filons affleurants : fins, brisés, d'épaisseur inégale (tranchée sombre, or mat, filet de lumière) */
    for(let n=0;n<4;n++){let x=cx+(r()-.5)*28,y=cy+(r()-.5)*22,a=r()*6.283;
      for(let j=0;j<5;j++){const L=1.6+r()*3.4,x2=x+Math.cos(a)*L,y2=y+Math.sin(a)*L*.85,w=.35+r()*.6;
        if(r()<.82)for(const [ww,col,dx] of [[w+.55,'rgba(40,26,8,.55)',.22],[w,'#c98a17',0],[w*.45,'#f8d04a',-.1]]){g.strokeStyle=col;g.lineWidth=ww;g.lineCap='round';g.beginPath();g.moveTo(x+dx,y+dx);g.lineTo(x2+dx,y2+dx);g.stroke()}
        x=x2;y=y2;a+=(r()-.5)*1.9}}
    const nug=(x,y,z)=>{const n=5+(r()*2|0),P=[];for(let i=0;i<n;i++){const a=i/n*6.283+r()*.5,q=z*(.7+r()*.45);P.push([x+Math.cos(a)*q,y+Math.sin(a)*q*.85])}
      g.fillStyle='rgba(0,0,0,.42)';g.beginPath();g.ellipse(x+z*.45,y+z*.5,z*1.05,z*.66,.3,0,7);g.fill();
      g.fillStyle='#8a5a0c';g.beginPath();P.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fill();
      for(let i=0;i<n;i++){const p=P[i],q=P[(i+1)%n],l=(-(p[0]+q[0]-2*x)*.7-(p[1]+q[1]-2*y)*.75)/(2*z);g.fillStyle=l>.35?'#fff0a8':l>0?'#f7c531':l>-.4?'#d1921a':'#9d660f';g.beginPath();g.moveTo(x-z*.12,y-z*.15);g.lineTo(p[0],p[1]);g.lineTo(q[0],q[1]);g.closePath();g.fill()}
      g.fillStyle='rgba(255,255,255,.95)';g.beginPath();g.arc(x-z*.3,y-z*.35,Math.max(.2,z*.16),0,7);g.fill()};
    /* blocs de roche à facettes (lumière du nord-ouest), veinés d'or */
    const rock=(x,y,R)=>{const m=8,pts=[],inn=[];for(let i=0;i<m;i++){const a=i/m*6.283+r()*.35,q=R*(.74+r()*.3);pts.push([x+Math.cos(a)*q,y+Math.sin(a)*q*.78]);const q2=q*(.44+r()*.14);inn.push([x-R*.12+Math.cos(a)*q2,y-R*.22+Math.sin(a)*q2*.78])}
      for(let i=0;i<3;i++){g.fillStyle='rgba(0,0,0,.15)';g.beginPath();g.ellipse(x+R*.26+i*.3,y+R*.3+i*.3,R*(1-i*.08),R*(.66-i*.05),.35,0,7);g.fill()}
      const base=W?[122,120,118]:[112,98,84],sh=f=>`rgb(${base.map(q=>Math.max(0,Math.min(255,q*f))|0)})`;
      g.fillStyle=sh(.4);g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fill();
      for(let i=0;i<m;i++){const p=pts[i],q=pts[(i+1)%m],a=inn[i],b=inn[(i+1)%m],l=(-((p[0]+q[0])/2-x)*.7-((p[1]+q[1])/2-y)*.75)/R;g.fillStyle=sh(.72+.62*Math.max(-.62,Math.min(1,l))+(r()-.5)*.1);g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);g.lineTo(b[0],b[1]);g.lineTo(a[0],a[1]);g.closePath();g.fill()}
      g.fillStyle=sh(1.3);g.beginPath();inn.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fill();
      if(W){g.fillStyle='rgba(246,249,252,.92)';g.beginPath();g.ellipse(x-R*.2,y-R*.3,R*.55,R*.3,-.2,0,7);g.fill()}
      /* veine d'or en travers du bloc */
      const a0=r()*6.283,x0=x+Math.cos(a0)*R*.7,y0=y+Math.sin(a0)*R*.5,x1=x-Math.cos(a0+.5)*R*.7,y1=y-Math.sin(a0+.5)*R*.5;
      for(const [w,col] of [[R*.2,'rgba(60,38,8,.7)'],[R*.13,'#d79a1e'],[R*.05,'#ffe680']]){g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(x0,y0);g.quadraticCurveTo(x+(r()-.5)*R*.3,y-R*.2,x1,y1);g.stroke()}
      for(let i=0;i<2;i++)nug(x+(r()-.5)*R*.9,y-R*.15+(r()-.5)*R*.6,R*(.16+r()*.14))};
    const nb=2+(v%2);for(let i=0;i<nb;i++){const a=i/nb*6.283+r()*1.2,d=5+r()*8;rock(cx+Math.cos(a)*d,cy+Math.sin(a)*d*.8,3.4+r()*2.6)}
    /* amas de pépites à ras du sol */
    for(let i=0;i<4;i++){const a=r()*6.283,d=Math.sqrt(r())*15,x=cx+Math.cos(a)*d,y=cy+Math.sin(a)*d*.85;for(let j=0;j<3+(r()*3|0);j++)nug(x+(r()-.5)*4.5,y+(r()-.5)*3.6,.75+r()*1.15)}
    for(let i=0;i<8;i++){const a=r()*6.283,d=Math.sqrt(r())*18;nug(cx+Math.cos(a)*d,cy+Math.sin(a)*d*.85,.45+r()*.6)}
    out.push(c);
  }
  return out;
};

/* ---------- finition des modèles (unités et bâtiments) : appliquée une fois par image en cache.
   Arêtes éclairées au nord-ouest, arêtes sombres au sud-est, relief accentué, dégradé de lumière, salissure, ombre de contact. ---------- */
/* Le travail est différé et découpé en bandes (quelques millisecondes par image) : aucune saccade à la création d'un modèle. */
const PQ=[];
GX.polish=function(c,q,kind){nz();if(GX.polOff||!c||c.width<10||c.height<10||c.width*c.height>4e6||c.__gx)return;c.__gx=1;PQ.push({c,q,kind,y:0});if(PQ.length>400)PQ.shift()};
function polStrip(J,rows){
  const c=J.c,q=J.q,kind=J.kind,w=c.width,h=c.height,y0=J.y,y1=Math.min(h,y0+rows);
  const d=Math.max(1,Math.round(q*.5)),e=Math.max(1,Math.round(q*.4)),rb=Math.max(2,Math.round(q*(kind==='b'?3.2:1.7))),off=Math.round(q*(kind==='b'?1.6:.9)),m=rb+off+d+2;
  const ya=Math.max(0,y0-m),yb=Math.min(h,y1+m),hh=yb-ya,n=w*hh,g=c.getContext('2d'),im=g.getImageData(0,ya,w,hh),D=im.data;
  const A=new Uint8Array(n);for(let i=0,o=3;i<n;i++,o+=4)A[i]=D[o];
  /* ombre de contact : silhouette floutée (moyenne glissante en deux passes) */
  const T=new Float32Array(n),H=new Float32Array(n);
  for(let y=0;y<hh;y++){let s=0;const r0=y*w;for(let x=-rb;x<w;x++){const a=x+rb,b=x-rb-1;if(a<w)s+=A[r0+a];if(b>=0)s-=A[r0+b];if(x>=0)T[r0+x]=s}}
  for(let x=0;x<w;x++){let s=0;for(let y=-rb;y<hh;y++){const a=y+rb,b=y-rb-1;if(a<hh)s+=T[a*w+x];if(b>=0)s-=T[b*w+x];if(y>=0)H[y*w+x]=s}}
  const hk=1/((2*rb+1)*(2*rb+1))*(kind==='b'?.5:.62),W=WIN(),DS=!W&&G&&G.season==='desert',d0=W?232:DS?196:92,d1=W?238:DS?166:80,d2=W?244:DS?120:58,dw=d*w+d,ew=(e*w+e)*4,iq=3/q,iq2=1/(q*5),kn=kind==='b'?.028:.07,kf=kind==='b'?.07:.12,ke=kind==='b'?.003:.0042;
  for(let y=y0-ya;y<y1-ya;y++){const Y=y+ya,gy=Y/h,ny=((Y*iq)&255)*NZ,fy=((Y*iq2)&255)*NZ;
    for(let x=0,i=y*w,o=i*4;x<w;x++,i++,o+=4){const a=A[i];
      if(a>=205){
        const ul=x>=d&&y>=d?A[i-dw]:0,dr=x+d<w&&y+d<hh?A[i+dw]:0;let k=1.07-.17*((x/w+gy)*.5);
        if(ul>=205){if(x>=e&&y>=e){const p=o-ew,dv=(.3*(D[o]-D[p])+.59*(D[o+1]-D[p+1])+.11*(D[o+2]-D[p+2]))*ke;k+=dv>.14?.14:dv<-.14?-.14:dv}}else if(ul<95)k+=.2;
        if(dr<95)k-=.2;
        const nf=NF[fy+((x*iq2)&255)];k*=1+(NW[ny+((x*iq)&255)]-.5)*kn+(nf-.5)*kf;
        let r=D[o]*k,gg=D[o+1]*k,b=D[o+2]*k;
        const t=(gy-.5)*(.35+nf)*.32;if(t>0){r+=(d0-r)*t;gg+=(d1-gg)*t;b+=(d2-b)*t}
        D[o]=r>255?255:r;D[o+1]=gg>255?255:gg;D[o+2]=b>255?255:b;
      }else if(a<250){
        const xx=x-off,yy=y-off;if(xx<0||yy<0)continue;const sh=H[yy*w+xx]*hk;if(sh<2)continue;
        const oa=a/255,na=oa+(sh/255)*(1-oa);if(na<=0)continue;const f=oa/na;D[o]*=f;D[o+1]*=f;D[o+2]*=f;D[o+3]=na*255}
    }}
  g.putImageData(im,0,ya,0,y0-ya,w,y1-y0);J.y=y1;return y1>=h;
}
/* à appeler une fois par image : traite la file pendant ~3 ms */
GX.pump=function(){if(!PQ.length)return;const t0=performance.now();let n=0;
  while(PQ.length&&(n===0||performance.now()-t0<(GX.polBudget||3))){const J=PQ[0];n++;try{if(polStrip(J,Math.max(24,Math.round(52000/J.c.width))))PQ.shift()}catch(e){GX.polErr=String(e);PQ.shift()}}
  GX.st.pq=PQ.length};
/* unités : branché dans r2sprite par un remplacement (le moteur r2 est dans un bloc fermé) */
{const o=window.__bq;if(o)window.__bq=(base,make)=>o(base,q=>{const s=make(q);if(s&&s.c&&HIQ())try{GX.polish(s.c,q,'b')}catch(e){GX.polErr=String(e)}return s})}

/* ---------- compteur caché : adresse avec ?perf=1 ---------- */
try{if(/[?&]perf=1/.test(location.search)){
  const el=document.createElement('div');el.style.cssText='position:fixed;left:6px;bottom:6px;z-index:99999;font:11px/1.35 monospace;color:#bfe;background:rgba(0,0,0,.62);padding:4px 7px;border-radius:5px;pointer-events:none;white-space:pre';(document.body||document.documentElement).appendChild(el);
  let n=0,acc=0,t0=performance.now(),mx=0;const o=render;
  render=function(){const a=performance.now(),r=o.apply(this,arguments),d=performance.now()-a;n++;acc+=d;if(d>mx)mx=d;
    if(a-t0>=500){el.textContent=(n*1000/(a-t0)).toFixed(0)+' img/s · dessin '+(acc/n).toFixed(1)+' ms (max '+mx.toFixed(0)+')\nparticules '+((G&&G.pts&&G.pts.length)||0)+' · tuiles '+GX.st.n+' · qualité '+(HIQ()?'Élevée':'Éco')+' · '+GAME_VER;n=0;acc=0;mx=0;t0=a}return r}}}catch(e){}
}
/* ===== v290 (refonte graphique) — arbres : chaque essence est construite en volume (tronc, branches, feuilles ou aiguilles, neige),
   éclairée du nord-ouest, puis gardée en image à trois définitions. Dessin seulement : les cases occupées ne changent pas,
   et l'essence d'un arbre ne dépend que de sa case et du nom de la carte (même forêt chez l'hôte et l'invité). ===== */
{
const PU=5,BW=112,BH=128,BX=56,BY=100;           /* px par unité, boîte de travail, pied de l'arbre dans la boîte */
const PY=.6,PZ_=.8,LEAN=.05;                      /* vue plongeante : le sol est aplati, la hauteur monte */
const L3=[-.56,-.4,.725];
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const rnd0=s=>{s=(Math.imul(s,48271)>>>0)%2147483646+1;return ()=>{s=(s*16807)%2147483647;return (s-1)/2147483646}};
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
/* gamme de 24 teintes : ombre → milieu → lumière */
const ramp=(a,b,c)=>{const R=[];for(let i=0;i<24;i++){const t=i/23,q=t<.5?mix(a,b,t*2):mix(b,c,t*2-1);R.push('rgb('+(q[0]|0)+','+(q[1]|0)+','+(q[2]|0)+')')}return R};
const pick=(R,t)=>R[t<=0?0:t>=1?23:(t*23.99)|0];
/* scène : liste d'éléments triés du fond vers l'avant ; T = trait, F = feuille (ellipse), S = paquet de neige */
function scene(){return {e:[],sh:[]}}
const X_=(p)=>p[0]-p[2]*LEAN,Y_=(p)=>p[1]*PY-p[2]*PZ_,K_=(p)=>p[1]*PZ_+p[2]*PY;
const trait=(S,a,b,w,c,dk)=>S.e.push([(K_(a)+K_(b))/2+(dk||0),0,X_(a),Y_(a),X_(b),Y_(b),w,c]);
const feuille=(S,p,l,w,an,c,dk)=>S.e.push([K_(p)+(dk||0),1,X_(p),Y_(p),l,w,an,c]);
const ombre=(S,p,r)=>S.sh.push(p[0],p[1],p[2],r);
/* tronc : suite de points, avec côté éclairé et côté sombre */
function tronc(S,P,w0,w1,R,r,rings){
  for(let i=0;i<P.length-1;i++){const t=i/(P.length-1),w=w0+(w1-w0)*t,a=P[i],b=P[i+1];
    trait(S,a,b,w,R[5],-7);trait(S,[a[0]-w*.18,a[1],a[2]],[b[0]-w*.18,b[1],b[2]],w*.55,R[13],-5);trait(S,[a[0]-w*.3,a[1],a[2]],[b[0]-w*.3,b[1],b[2]],w*.2,R[19],-4);
    if(rings){const p=X_(b),q=Y_(b);S.e.push([K_(b)-3,0,p-w*.5,q+.1,p+w*.45,q+.5,.45,R[2]])}
    for(let j=0;j<4;j++){const u=j/4;ombre(S,[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u],w*.62+.5)}}
  /* pied : contact avec le sol */
  ombre(S,[P[0][0]+.6,P[0][1]+.5,0],w0*1.25);
}
const courbe=(x,y,z,dx,dy,n,bend)=>{const P=[];for(let i=0;i<=n;i++){const t=i/n;P.push([x+dx*t+(bend||0)*Math.sin(t*3.14),y+dy*t,z*t])}return P};
/* ---------- feuillus : couronne faite de bouquets de feuilles ---------- */
function feuillu(seed,o){
  const S=scene(),r=rnd0(seed),H=o.h,rx=o.rx,rz=o.rz,zc=H-rz,G3=o.G,B=o.B;
  const nt=o.tr||1;for(let k=0;k<nt;k++){const d=nt>1?(k-(nt-1)/2)*o.sp:0;tronc(S,courbe(d*.25,0,zc+rz*.1,d,(r()-.5)*2,6,(r()-.5)*2),o.tw,o.tw*.5,B,r)}
  /* charpentières visibles entre les bouquets */
  for(let i=0;i<9;i++){const a=i*.7+r(),q=rx*(.45+r()*.4),p0=[0,0,zc-rz*(.55-r()*.4)],p1=[Math.cos(a)*q,Math.sin(a)*q,zc+rz*(r()*.7-.35)];trait(S,p0,p1,o.tw*.3,B[7],-3)}
  const U=[];for(let i=0;i<o.n;i++){const f=(i+.5)/o.n,cz=1-1.75*f,a=i*2.39996+r()*.5,sq=Math.sqrt(Math.max(0,1-cz*cz)),q=.66+r()*.2;
    U.push([Math.cos(a)*sq*rx*q,Math.sin(a)*sq*rx*q,zc+cz*rz*q*(cz<0?o.fl||.75:1),o.pr*(.75+r()*.5)])}
  for(const u of U){
    /* cœur sombre du bouquet, pour que le ciel ne passe pas à travers */
    for(let i=0;i<7;i++){const a=r()*6.28,q=u[3]*r()*.5;feuille(S,[u[0]+Math.cos(a)*q,u[1]+Math.sin(a)*q,u[2]-u[3]*.15],u[3]*.52,u[3]*.42,r()*3,G3[1+(r()*3|0)],-u[3]*.55)}
    ombre(S,[u[0],u[1],u[2]],u[3]*.78);
    const n=(o.d||86)*u[3]*u[3]/20|0;
    for(let i=0;i<n;i++){const z=r()*1.8-.8,a=r()*6.283,sq=Math.sqrt(Math.max(0,1-z*z)),nx=Math.cos(a)*sq,ny=Math.sin(a)*sq,q=u[3]*(.72+r()*.42),p=[u[0]+nx*q,u[1]+ny*q,u[2]+z*q*.86];
      let cx=p[0]/rx,cy=p[1]/rx,cz=(p[2]-zc)/rz;const m=Math.hypot(cx,cy,cz)||1;cx/=m;cy/=m;cz/=m;
      const l1=nx*L3[0]+ny*L3[1]+z*L3[2],l2=cx*L3[0]+cy*L3[1]+cz*L3[2];
      let t=.35+l1*.36+l2*.25+(r()-.5)*.15;if(m<.8)t-=(.8-m)*.4;if(z<-.2)t-=.07;
      feuille(S,p,o.lf*.68*(.7+r()*.6),o.lf*.68*(.45+r()*.25),r()*3.14,pick(G3,t));
      if(i%14===0)ombre(S,p,.9)}
    /* quelques rameaux qui dépassent : contour vivant */
    if(o.tw2!==0)for(let i=0;i<3;i++){const a=r()*6.283,q=u[3]*(1.05+r()*.35),z=r()*.9-.3,c=Math.cos(a),s=Math.sin(a);
      for(let j=0;j<5;j++){const v=q*(.78+j*.075),p=[u[0]+c*v,u[1]+s*v,u[2]+z*v];feuille(S,p,o.lf*.6,o.lf*.36,a+j,pick(G3,.4+(c*L3[0]+s*L3[1]+z*L3[2])*.4+r()*.12))}}}
  return S;
}
/* ---------- conifères : étages de branches tombantes, rameaux d'aiguilles, neige posée dessus ---------- */
function conifere(seed,o){
  const S=scene(),r=rnd0(seed),H=o.h,R0=o.r,z0=o.z0,N=o.lv,G3=o.G,W=o.snow||0,NG=o.NG;
  tronc(S,courbe(0,0,H*.96,0,0,8,0),o.tw,.7,o.B,r);
  for(let k=0;k<N;k++){const f=k/(N-1),z=z0+(H-z0)*Math.pow(f,.92),R=R0*Math.pow(1-f,o.pw||.85)*(.9+r()*.2)+1.1,nb=Math.max(5,Math.round(5+R*.5)),off=r()*6.28;
    for(let b=0;b<nb;b++){const a=off+b/nb*6.283+(r()-.5)*.35,c=Math.cos(a),s=Math.sin(a),L=R*(.78+r()*.34),dr=(o.dr||.42)*(1-f*.6);
      const at=t=>[c*L*t,s*L*t,z-dr*L*(t*t*.95-t*.18)];
      const lit=c*L3[0]+s*L3[1],m=Math.max(3,Math.round(L*.62));
      trait(S,at(0),at(.75),.55,o.B[6],-.5);ombre(S,at(.45),L*.2);ombre(S,at(.8),L*.15);
      for(let j=1;j<=m;j++){const t=j/m,p=at(t),w=L*.34*(1-t*.62)+.9;
        for(const sd of [-1,1]){const aa=a+sd*(.95-t*.45),q=[p[0]+Math.cos(aa)*w,p[1]+Math.sin(aa)*w,p[2]-w*.34];
          const l=.33+lit*.34+t*.2+f*.14+(r()-.5)*.16;trait(S,p,q,1.15,pick(G3,l-.12));trait(S,[p[0],p[1],p[2]+.35],[q[0]*.5+p[0]*.5,q[1]*.5+p[1]*.5,q[2]*.5+p[2]*.5+.35],.75,pick(G3,l+.14),.1)}
        /* neige : coussins sur le dessus, plus épais vers le bout des branches */
        if(W&&r()<W*(.55+t*.5)){const sz=(.95+L*.075)*(.7+r()*.6)*(1.15-Math.abs(t-.65)*.7),h=[p[0],p[1],p[2]+.75],l2=.66+lit*.24+(r()-.5)*.1;
          feuille(S,[h[0],h[1],h[2]-.35],sz*1.12,sz*.74,a*.3,pick(NG,l2-.42),.25);feuille(S,[h[0]-.15,h[1]-.1,h[2]+.2],sz,sz*.62,a*.3,pick(NG,l2+.12),.3)}}
      /* bout de branche */
      const e=at(1.06);feuille(S,e,1.15,.6,a,W?pick(NG,.62+lit*.3):pick(G3,.6+lit*.3+f*.1),.2)}}
  for(let i=0;i<5;i++)feuille(S,[0,0,H-2+i*.8],.95-i*.14,.8-i*.1,1.5,W?NG[19]:G3[17],2);
  return S;
}
/* ---------- arbres nus : ramure en volume, givre sur le dessus ---------- */
function nu(seed,o){
  const S=scene(),r=rnd0(seed),B=o.B;
  const br=(p,d,l,w,n)=>{const q=[p[0]+d[0]*l,p[1]+d[1]*l,p[2]+d[2]*l],lit=.42+(d[1]*-.2)+(r()-.5)*.2;
    trait(S,p,q,w,pick(B,lit-.2));if(w>.6)trait(S,[p[0]-w*.2,p[1],p[2]],[q[0]-w*.2,q[1],q[2]],w*.42,pick(B,lit+.35),.05);
    if(o.frost&&w<2.4)trait(S,[p[0]-.1,p[1],p[2]+w*.4+.1],[q[0]-.1,q[1],q[2]+w*.4+.1],Math.max(.24,w*.42),pick(o.NG,.5+lit*.5+(r()-.5)*.3),.12);
    for(let j=1;j<=(n>4?6:2);j++){const u=j/(n>4?6:2);ombre(S,[p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u,p[2]+(q[2]-p[2])*u],w*.55+.5)}
    if(n<=0){if(o.frost&&r()<o.frost)feuille(S,[q[0]+(r()-.5)*1.2,q[1]+(r()-.5)*1.2,q[2]+r()*.8],.5+r()*.35,.32,r()*3,pick(o.NG,.42+r()*.5),.2);return}
    const m=n>4?(o.fk||3):2+(r()<.35?1:0),a0=r()*6.28;
    for(let i=0;i<m;i++){const a=a0+i/m*6.283+(r()-.5)*.7,sp=o.sp*(.7+r()*.6),ux=Math.cos(a)*sp,uy=Math.sin(a)*sp;let v=[d[0]*.8+ux,d[1]*.8+uy,d[2]*.8+.16];const M=Math.hypot(v[0],v[1],v[2]);v=[v[0]/M,v[1]/M,v[2]/M];br(q,v,l*(.68+r()*.2),w*.62,n-1)}};
  br([0,0,0],[(r()-.5)*.12,0,1],o.l,o.tw,o.n||6);return S;
}
/* ---------- palmiers : stipe annelé, palmes arquées à folioles ---------- */
function palmier(seed,o){
  const S=scene(),r=rnd0(seed),H=o.h,dx=o.dx,P=[];for(let i=0;i<=14;i++){const t=i/14;P.push([dx*(o.cv?t*t:t)+Math.sin(t*3.14)*(o.bd||0),0,H*t])}
  tronc(S,P,o.tw,o.tw*.68,o.B,r,1);const T=P[14];
  const palme=(a,L,up,dp,R,dk)=>{const c=Math.cos(a),s=Math.sin(a),at=t=>[T[0]+c*L*t*(1-.1*t),T[1]+s*L*t*(1-.1*t),T[2]+up*L*t-dp*L*t*t];const n=Math.round(L*1.45),lit=c*L3[0]+s*L3[1];
    let q=at(0);for(let j=1;j<=n;j++){const t=j/n,p=at(t);trait(S,q,p,.8*(1-t*.55),R[17],dk+.6);q=p;if(j<2)continue;
      const w=L*.3*Math.sin(Math.min(1,t*1.1+.12)*2.75)+.6;
      for(const sd of [-1,1]){const aa=a+sd*(1.02-t*.55),e=[p[0]+Math.cos(aa)*w,p[1]+Math.sin(aa)*w,p[2]-w*(.5+r()*.16)],l=.42+lit*.2+(sd*(-Math.sin(a)*L3[0]+Math.cos(a)*L3[1]))*.16+(up-2*dp*t)*.12+(r()-.5)*.14;
        trait(S,p,e,.5,pick(R,l),dk);trait(S,[p[0],p[1],p[2]+.15],[p[0]*.4+e[0]*.6,p[1]*.4+e[1]*.6,p[2]*.4+e[2]*.6+.15],.28,pick(R,l+.26),dk+.1)}}
    for(let j=2;j<10;j++)ombre(S,at(j/10),L*(.05+.045*Math.sin(j*.32)))};
  /* palmes sèches qui pendent, puis couronne basse, puis palmes dressées */
  for(let i=0;i<(o.dry||0);i++)palme(i*1.7+r(),o.L*.72,-.25,.75,o.D,-1.5);
  for(let i=0;i<o.n;i++)palme(i/o.n*6.283+r()*.3,o.L*(.9+r()*.2),.5,.95,o.G,-.3);
  const nh=Math.round(o.n*.55);for(let i=0;i<nh;i++)palme(i/nh*6.283+r()*.5+.3,o.L*(.7+r()*.16),1.15,.8,o.G,1.2);
  if(o.fr)for(let i=0;i<26;i++){const a=i%3*2.1+.6,q=1.6+r()*1.5;feuille(S,[T[0]+Math.cos(a)*q+r()-.5,T[1]+Math.sin(a)*q+1.2,T[2]-1.5-r()*3.6],.62,.55,0,pick(o.fr,.3+r()*.7),1.5)}
  return S;
}
/* fougère / buisson bas */
function touffe(seed,o){const S=scene(),r=rnd0(seed);for(let i=0;i<o.n;i++){const a=i/o.n*6.283+r()*.4,L=o.L*(.75+r()*.4),c=Math.cos(a),s=Math.sin(a),at=t=>[c*L*t,s*L*t,o.up*L*t-L*.72*t*t+1],n=Math.round(L*1.3);
    for(let j=1;j<=n;j++){const t=j/n,p=at(t),w=L*.22*(1-t)+.7;for(const sd of [-1,1]){const aa=a+sd*1.05;trait(S,p,[p[0]+Math.cos(aa)*w,p[1]+Math.sin(aa)*w,p[2]-w*.3],.85,pick(o.G,.42+(c*L3[0]+s*L3[1])*.22+t*.14+(r()-.5)*.16))}}ombre(S,at(.5),L*.14);ombre(S,at(.85),L*.1)}return S}

/* ---------- rendu d'une scène en image ---------- */
const half=c=>{const o=mk(Math.max(1,(c.width+1)>>1),Math.max(1,(c.height+1)>>1)),g=o.getContext('2d');g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(c,0,0,c.width/2,c.height/2);return o};
let SCR=null;
function rendre(S,sc,cs){
  const W=BW*PU,Hh=BH*PU,c0=SCR||(SCR=mk(W,Hh)),g=c0.getContext('2d',{willReadFrequently:true});
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,Hh);g.setTransform(PU*sc,0,0,PU*sc,BX*PU,BY*PU);g.lineCap='round';
  const E=S.e;E.sort((a,b)=>a[0]-b[0]);let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  for(let i=0;i<E.length;i++){const e=E[i];
    if(e[1]===0){g.strokeStyle=e[7];g.lineWidth=e[6];g.beginPath();g.moveTo(e[2],e[3]);g.lineTo(e[4],e[5]);g.stroke();const m=e[6];x0=Math.min(x0,e[2]-m,e[4]-m);x1=Math.max(x1,e[2]+m,e[4]+m);y0=Math.min(y0,e[3]-m,e[5]-m);y1=Math.max(y1,e[3]+m,e[5]+m)}
    else{g.fillStyle=e[7];g.beginPath();g.ellipse(e[2],e[3],e[4],e[5],e[6],0,7);g.fill();const m=e[4];x0=Math.min(x0,e[2]-m);x1=Math.max(x1,e[2]+m);y0=Math.min(y0,e[3]-m);y1=Math.max(y1,e[3]+m)}}
  const px=Math.max(0,Math.floor((x0*sc+BX)*PU/4)*4-4),py=Math.max(0,Math.floor((y0*sc+BY)*PU/4)*4-4),qx=Math.min(W,Math.ceil((x1*sc+BX)*PU/4)*4+4),qy=Math.min(Hh,Math.ceil((y1*sc+BY)*PU/4)*4+4);
  const c=mk(qx-px,qy-py);c.getContext('2d').drawImage(c0,-px,-py);
  const m1=half(c),m2=half(m1),R={m:[c,m1,m2],x:px/PU-BX,y:py/PU-BY,w:(qx-px)/PU,h:(qy-py)/PU};
  /* ombre portée : la ramure projetée au sol, fondue */
  {const q=2,K=S.sh,sw=130,shh=90,ox=42,oy=34,a=mk(sw*q,shh*q),t=a.getContext('2d');t.setTransform(q*sc,0,0,q*sc,ox*q,oy*q);t.fillStyle='#000';
    for(let i=0;i<K.length;i+=4){const z=K[i+2];t.beginPath();t.ellipse(K[i]+z*.62,K[i+1]*PY+z*.36,K[i+3]*1.05,K[i+3]*.8,.5,0,7);t.fill()}
    let b=half(half(a));const d=mk(sw*q/2,shh*q/2),u=d.getContext('2d');u.imageSmoothingEnabled=true;u.imageSmoothingQuality='high';u.globalAlpha=.5;u.drawImage(b,0,0,d.width,d.height);u.globalAlpha=.5;u.drawImage(half(a),0,0);
    u.globalAlpha=1;u.globalCompositeOperation='source-in';u.fillStyle=cs;u.fillRect(0,0,d.width,d.height);R.s=d;R.sx=-ox;R.sy=-oy;R.sw=sw;R.sh=shh}
  return R;
}

/* ---------- essences ---------- */
const EC=ramp([44,34,26],[96,76,56],[164,138,106]),EG=ramp([52,48,46],[108,102,94],[176,170,158]),EB=ramp([112,108,104],[196,194,188],[244,243,238]),EP=ramp([66,46,28],[138,108,72],[206,178,134]);
const NEI=ramp([118,140,172],[204,217,234],[255,255,255]);
const V=(a,b,c)=>ramp(a,b,c);
const ESS={
  chene:s=>feuillu(s,{h:43,rx:18.5,rz:14.5,n:22,pr:7.2,lf:1.25,tw:4.2,G:V([22,40,18],[62,98,38],[146,176,78]),B:EC}),
  tilleul:s=>feuillu(s,{h:46,rx:15,rz:18,n:22,pr:6.4,lf:1.15,tw:3.4,G:V([22,44,24],[58,98,48],[136,168,90]),B:EC}),
  erable:s=>feuillu(s,{h:39,rx:16.5,rz:13,n:19,pr:6.2,lf:1.3,tw:3.2,G:V([34,52,20],[88,116,44],[164,182,92]),B:EC,tr:2,sp:7}),
  bouleau:s=>feuillu(s,{h:47,rx:10.5,rz:18,n:17,pr:4.9,lf:.95,tw:2.3,d:92,G:V([42,62,24],[104,136,52],[188,206,108]),B:EB}),
  peuplier:s=>feuillu(s,{h:54,rx:7.4,rz:24,n:22,pr:4.8,lf:.95,tw:2.8,fl:.92,G:V([20,42,20],[54,98,42],[134,170,76]),B:EG}),
  cuivre:s=>feuillu(s,{h:41,rx:16,rz:14,n:20,pr:6.4,lf:1.2,tw:3.4,G:V([52,32,18],[116,76,40],[174,134,78]),B:EC}),
  pinpar:s=>feuillu(s,{h:43,rx:19,rz:6.6,n:20,pr:5.2,lf:1.05,tw:3.2,fl:.35,G:V([16,34,18],[44,78,36],[108,140,66]),B:EC}),
  acacia:s=>feuillu(s,{h:33,rx:19,rz:5.2,n:18,pr:4.3,lf:.95,tw:2.4,fl:.35,tr:3,sp:9,d:84,G:V([44,50,22],[100,110,50],[172,172,94]),B:EC}),
  jungle:s=>feuillu(s,{h:47,rx:19,rz:15,n:24,pr:7,lf:1.65,tw:4.4,G:V([14,36,18],[46,88,42],[122,160,80]),B:EG}),
  epicea:s=>conifere(s,{h:56,r:15.5,z0:8,lv:15,tw:3,G:V([12,30,20],[38,74,44],[104,140,84]),B:EC}),
  sapbleu:s=>conifere(s,{h:47,r:14.5,z0:5,lv:13,tw:2.8,dr:.3,G:V([20,42,44],[56,92,88],[136,166,154]),B:EC}),
  meleze:s=>conifere(s,{h:52,r:12.5,z0:13,lv:13,tw:2.6,G:V([30,48,20],[80,108,44],[156,174,88]),B:EC}),
  sapneige:s=>conifere(s,{h:56,r:16,z0:7,lv:15,tw:3,snow:.95,NG:NEI,G:V([16,32,28],[44,72,60],[104,130,112]),B:EC}),
  sapneige2:s=>conifere(s,{h:46,r:14.5,z0:4,lv:12,tw:2.8,snow:1.25,NG:NEI,G:V([24,40,40],[60,84,80],[126,148,142]),B:EC}),
  sapneige3:s=>conifere(s,{h:52,r:13,z0:16,lv:12,tw:2.8,snow:.7,NG:NEI,G:V([18,36,26],[50,80,56],[116,140,104]),B:EC}),
  givre:s=>nu(s,{l:12.5,tw:3.6,sp:.62,n:7,frost:.55,NG:NEI,B:V([46,40,40],[98,88,84],[158,148,142])}),
  bouleaugivre:s=>nu(s,{l:14,tw:2.3,sp:.42,n:7,fk:3,frost:.4,NG:NEI,B:V([84,82,86],[158,156,160],[232,232,232])}),
  chenenu:s=>nu(s,{l:11,tw:4.2,sp:.76,n:7,frost:0,NG:NEI,B:EC}),
  dattier:s=>palmier(s,{h:38,dx:(s%3-1)*4,tw:3.6,L:20,n:9,dry:4,G:V([26,44,22],[88,118,60],[180,196,124]),D:V([78,58,30],[150,122,72],[206,184,128]),B:EP,fr:V([120,66,18],[190,120,40],[232,176,84])}),
  cocotier:s=>palmier(s,{h:42,dx:s%2?11:-10,cv:1,bd:s%2?-2:2,tw:2.9,L:19,n:7,dry:1,G:V([24,48,22],[74,114,50],[164,188,98]),D:V([88,72,30],[158,138,64],[214,198,112]),B:EP}),
  chamaerops:s=>palmier(s,{h:12,dx:1,tw:4.4,L:13,n:9,dry:2,G:V([34,54,28],[90,122,62],[166,186,110]),D:V([88,66,34],[150,124,72],[200,178,122]),B:EP}),
  fougere:s=>touffe(s,{n:12,L:14,up:1,G:V([14,44,18],[52,110,40],[142,190,80])}),
  buissec:s=>feuillu(s,{h:13,rx:10,rz:6.5,n:13,pr:3.8,lf:.9,tw:1.4,tr:3,sp:6,d:84,G:V([50,50,26],[104,102,54],[168,160,98]),B:EC}),
  buisson:s=>feuillu(s,{h:12,rx:9,rz:6.6,n:13,pr:3.9,lf:.95,tw:1.4,d:84,G:V([22,42,20],[60,94,40],[134,162,78]),B:EC}),
  buisneige:s=>feuillu(s,{h:11,rx:9,rz:6,n:12,pr:3.7,lf:.95,tw:1.4,tw2:0,d:84,G:V([84,96,104],[186,198,212],[252,253,255]),B:EC})
};
/* peuplements : [essence, poids] par carte ; le 1er tirage donne l'essence dominante du bosquet */
const FOR={
  summer:[['chene',5],['tilleul',4],['epicea',4],['bouleau',3],['erable',3],['sapbleu',2],['peuplier',2],['cuivre',.6]],
  highland:[['epicea',6],['sapbleu',3],['meleze',3],['bouleau',3],['chene',2],['cuivre',.5]],
  coastal:[['pinpar',5],['chene',4],['tilleul',3],['peuplier',2],['erable',2]],
  crescent:[['pinpar',4],['cocotier',4],['chene',3],['erable',2]],
  cenotes:[['jungle',7],['cocotier',4],['fougere',2],['tilleul',1.5]],
  winter:[['sapneige',6],['sapneige2',4],['givre',3],['sapneige3',2],['bouleaugivre',2],['chenenu',1]],
  mongolia:[['sapneige3',5],['bouleaugivre',4],['sapneige',3],['chenenu',2],['givre',2]],
  ghost:[['givre',5],['sapneige',4],['chenenu',3],['sapneige2',3],['bouleaugivre',2]],
  desert:[['dattier',6],['acacia',3],['cocotier',2],['chamaerops',2],['buissec',1.6]],
  oasis:[['dattier',7],['cocotier',4],['chamaerops',2.5],['acacia',1]],
  arabia:[['acacia',5],['dattier',4],['buissec',3],['chamaerops',1]]
};
const forêt=()=>FOR[G.mapt]||FOR[G.season]||FOR.summer;
let A=null;const NVAR=3;
/* préparées pendant le chargement de la carte ; gardées tant que le décor et les essences servent */
function prépare(){
  const F=forêt(),key=G.season+'|'+F.map(f=>f[0]).join();if(A&&A.k===key)return A;
  const cs=WIN()?'#40547c':G.season==='desert'?'#5c3416':'#0e1c10',t0=performance.now(),B={k:key,s:{},f:F,tot:F.reduce((a,f)=>a+f[1],0)};
  for(const [n] of F)B.s[n]=(A&&A.cs===cs&&A.s[n])||Array.from({length:n==='cuivre'?1:NVAR},(_,v)=>rendre(ESS[n](n.length*977+v*131+11+v),[1,.93,1.06][v],cs));
  /* buissons isolés posés dans le sol (voir drawDeco) */
  {const n=WIN()?'buisneige':G.season==='desert'?'buissec':'buisson';if(!GX.buis||GX.buis.n!==n)GX.buis={n,L:[0,1,2].map(v=>rendre(ESS[n](5501+v*77),1,cs))}}
  B.cs=cs;A=B;GX.st.arb=Math.round(performance.now()-t0);treeSprS=null;treeL=null;return B;
}
const h32=(x,y,s)=>{let h=Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(s,83492791);h=Math.imul(h^h>>>15,2246822519);return (h^h>>>13)>>>0};
const tire=(B,u)=>{u*=B.tot;for(const f of B.f){if((u-=f[1])<0)return f[0]}return B.f[0][0]};
/* essence, variante, décalage et taille d'un arbre : ne dépendent que de la case */
const CHX=new Map();let CHK='';
function choix(B,tx,ty){
  if(CHK!==B.k){CHK=B.k;CHX.clear()}const k=ty*MW+tx;let c=CHX.get(k);if(c)return c;if(CHX.size>30000)CHX.clear();
  const h=h32(tx,ty,1),h2=h32(tx,ty,2),g=h32((tx+(h&1))>>3,(ty+(h>>1&1))>>3,3),n=tire(B,(h2&1023)/1024<.62?(g%4096)/4096:(h%4096)/4096),L=B.s[n];
  c={s:L[(h>>>14)%L.length],x:(tx+.5)*TS+((h>>>4)%17-8),y:(ty+.5)*TS+7+((h>>>8)%15-7),z:.86+((h2>>>12)%100)/100*.26};CHX.set(k,c);return c;
}
const niveau=(R,p)=>R.m[p>=PU*.62?0:p>=PU*.3?1:2];
function pose(g,c,p){const R=c.s,z=c.z*ISO_TR;if(ISO){g.save();isoStand(g,c.x,c.y);g.drawImage(niveau(R,p*z),R.x*z,R.y*z,R.w*z,R.h*z);g.restore();return}g.drawImage(niveau(R,p*z),c.x+R.x*z,c.y+R.y*z,R.w*z,R.h*z)}
function poseOmbre(g,c){const R=c.s,z=c.z*ISO_TR;g.save();isoStand(g,c.x,c.y);g.drawImage(R.s,R.sx*z,R.sy*z,R.sw*z,R.sh*z);g.restore()}
GX.arb={ESS,FOR,rendre,prépare,choix,get A(){return A},refait(){try{CHX.clear();prépare()}catch(e){GX.arbErr=String(e);A=null}},
  vide(){if(A)for(const n in A.s)for(const R of A.s[n]){for(const c of R.m)c.width=c.height=0;R.s.width=R.s.height=0}A=null;CHX.clear();if(SCR){SCR.width=SCR.height=0;SCR=null}}};

/* ---------- branchements ---------- */
{const o=genTerrain;genTerrain=function(){const r=o.apply(this,arguments);try{if(GX.on){CHX.clear();if(FF2D.leger()){A=null;treeSprS=null;treeL=null}else prépare()}}catch(e){GX.arbErr=String(e);A=null}return r}}
/* images 84 × 84 attendues par la vue de très loin (qualité Éco) */
{const o=makeTreeSprites2;makeTreeSprites2=function(w){
  if(!GX.on||!A)return o.apply(this,arguments);
  const F=A.f,out=[];for(let i=0;i<6;i++){const L=A.s[F[[0,1,0,2,1,3][i]%F.length][0]],R=L[i%L.length],c=mk(84,84),g=c.getContext('2d');g.imageSmoothingQuality='high';g.globalAlpha=.36;g.drawImage(R.s,34+R.sx,41+R.sy,R.sw,R.sh);g.globalAlpha=1;g.drawImage(R.m[2],34+R.x,41+R.y,R.w,R.h);out.push(c)}return out}}
/* sol des falaises, assise des rochers, ombres : gravés dans les tuiles du sol (GX.arbSol) */
function assises(g,a,b,c,d){const R=rockSprites2(),P=G.plat,K=G.blk;g.fillStyle=WIN()?'#bcc4cc':'#6e6250';
  for(let ty=b;ty<=d;ty++)for(let tx=a;tx<=c;tx++){const k=ty*MW+tx;if(P&&P[k]===2)g.fillRect(tx*TS-.5,ty*TS-.5,TS+1,TS+1);else if(K[k]===1&&isRock(tx,ty)){const h=((tx*73856093)^(ty*19349663))>>>0;g.drawImage(R.sc[h%4],(tx+.5)*TS-34,(ty+.5)*TS-34,68,68)}}}
/* les ombres passent avant tous les arbres : elles ne salissent pas les arbres voisins */
function ombres(g,a,b,c,d){const P=G.plat,K=G.blk;g.globalAlpha=WIN()?.4:.44;for(let ty=b;ty<=d;ty++)for(let tx=a;tx<=c;tx++){const k=ty*MW+tx;if(K[k]===5&&!(P&&P[k]===2))poseOmbre(g,choix(A,tx,ty))}g.globalAlpha=1}
function corps(g,a,b,c,d,p){const P=G.plat,K=G.blk;for(let ty=b;ty<=d;ty++)for(let tx=a;tx<=c;tx++){const k=ty*MW+tx;
    if(P&&P[k]===2){drawCliffTile(g,tx,ty,1);continue}
    if(K[k]===1){if(isRock(tx,ty))drawRockTile(g,tx,ty,1);continue}
    if(K[k]===5){if(g===ctx&&isoOut(tx*TS,ty*TS,TS,TS,70))continue;pose(g,choix(A,tx,ty),p)}}}
const bx=v=>Math.max(0,Math.min(MW-1,Math.floor(v/TS))),by=v=>Math.max(0,Math.min(MH-1,Math.floor(v/TS)));
/* appelé pour chaque tuile du sol : renvoie les cases gravées, pour savoir quand la refaire */
GX.arbSol=function(g,x0,y0,x1,y1,tout,p){
  if(!A)return null;const a=bx(x0-100),b=by(y0-100),c=bx(x1+(tout?100:60)),d=by(y1+(tout?100:60)),L=[],K=G.blk;g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  for(let ty=b;ty<=d;ty++)for(let tx=a;tx<=c;tx++){const k=ty*MW+tx;if(K[k]===5||K[k]===1)L.push(k,K[k])}
  assises(g,bx(x0-40),by(y0-40),bx(x1+40),by(y1+40));ombres(g,a,b,c,d);if(tout)corps(g,bx(x0-60),by(y0-60),bx(x1+100),by(y1+100),p);return L};
{const o=drawTrees2;drawTrees2=function(x0,y0,x1,y1){
  if(!GX.on||!A||GX.arb.off)return o.apply(this,arguments);
  if(GX.arbVu===2)return;
  /* marge d'une case de plus : les arbres dépassent de la leur, surtout vers le haut */
  const a=bx(x0),b=by(y0),c=bx(x1),d=by(y1+24);
  if(!GX.arbVu){assises(ctx,a,b,c,d);ombres(ctx,Math.max(0,a-1),Math.max(0,b-1),c,d)}
  corps(ctx,a,b,c,d,dpr*G.cam.z)}}
/* vue éloignée : les vrais arbres en petite définition au lieu d'une image floue de toute la carte */
{const o=drawTreesLOD;drawTreesLOD=function(sx,sy,ex,ey){if(!GX.on||!A||GX.arb.off||!HIQ())return o.apply(this,arguments);drawTrees2(sx-40,sy-40,ex+40,ey+60)}}
}
/* ===== v291 (refonte graphique) — cratères : chaque cratère est un petit relief (cuvette, ravines, bourrelet, terre projetée) éclairé
   du nord-ouest et vu en plongée comme les arbres. Taille d'après l'explosion, reçue aussi par l'invité :
   obus/bombe/épave → petit ; missile balistique → gros ; mini-bombe et centrale → très gros ; bombe nucléaire → énorme.
   Dessin seulement : rien n'entre dans l'état de la partie. ===== */
{
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const cl=(a,b,v)=>v<a?a:v>b?b:v,ss=(a,b,v)=>{v=cl(0,1,(v-a)/(b-a));return v*v*(3-2*v)};
const rng=s=>{s=(Math.imul(s,48271)>>>0)%2147483646+1;return ()=>{s=(s*16807)%2147483647;return (s-1)/2147483646}};
/* classes : R0 = rayon du bourrelet en unités, X = étendue (en rayons), K = px par unité, V = variantes, D = profondeur */
const C=[
  {R0:10,X:2.5,K:5,V:4,D:.5,g:9,ch:16},          /* 0 : obus, bombes, épaves */
  {R0:19,X:2.4,K:4,V:3,D:.48,g:13,ch:26},        /* 1 : grosses charges */
  {R0:64,X:2.3,K:2.3,V:3,D:.44,g:24,ch:70},      /* 2 : missiles balistiques */
  {R0:122,X:2.25,K:1.7,V:2,D:.4,g:34,ch:110},    /* 3 : mini-bombe, centrale */
  {R0:255,X:2.1,K:1.1,V:2,D:.36,g:50,ch:190}]; /* 4 : bombe nucléaire */
const SQ=.84,EL=.55;                              /* sol aplati, hauteur qui monte à l'écran */
const PAL={
  summer:{e:[[42,31,21],[98,75,49],[150,120,82]],b:[24,18,13],ch:[[70,54,36],[138,112,78]]},
  desert:{e:[[96,62,34],[182,134,82],[236,200,142]],b:[62,40,24],ch:[[134,96,58],[222,186,132]]},
  winter:{e:[[46,40,38],[104,94,86],[172,164,158]],b:[30,26,26],ch:[[82,76,74],[186,184,184]]},
  asph:{e:[[40,33,26],[92,76,58],[140,120,94]],b:[24,20,17],ch:[[74,74,74],[150,150,148]]}};
let SP=new Map(),jobs=[];
/* fabrique par tranches : d'abord une version légère, puis la version fine ; jamais plus de quelques millisecondes par image */
function* sculpte(o,k,v,pal,q){
  const c=C[k],K=c.K*q,R=c.R0,N=GX.N,bl=N.bl,w=Math.ceil(R*c.X*2*K),h=Math.ceil(R*c.X*2*SQ*K),cx=w/2,cy=h/2,P=PAL[pal],rd=rng(k*977+v*131+7);
  const o1=rd(),o2=rd(),o3=rd(),A=720,rim=new Float32Array(A+1),gul=new Float32Array(A+1),ray=new Float32Array(A+1),hi=new Float32Array(A+1);
  /* profils selon l'angle : contour irrégulier, ravines des parois, jets de terre, hauteur du bourrelet */
  for(let i=0;i<=A;i++){const a=i%A/A*6.28318,x=Math.cos(a),y=Math.sin(a);
    rim[i]=1+.045*Math.sin(2*a+o1*6.3)+.035*Math.sin(3*a+o2*6.3)+.026*Math.sin(5*a+o3*6.3)+.016*Math.sin(9*a+o1*31)+(bl(N.NM,x*.6+o2,y*.6+o3)-.5)*.05;
    gul[i]=Math.sin(a*c.g+bl(N.NM,x*.35+o3,y*.35+o1)*16)*.5+Math.sin(a*c.g*2.3+bl(N.NM,x*.5+o1,y*.5+o3)*22)*.3;
    ray[i]=.5+.5*(Math.sin(a*c.g*.42+o1*6.3+2.2*Math.sin(a*2+o2*6.3))*.5+Math.sin(a*c.g*.93+o3*6.3+1.7*Math.sin(a*3+o1*6.3))*.34);
    hi[i]=.7+bl(N.NM,x*.5+o3,y*.5+o2)*.7}
  const H=new Float32Array(w*h),Q=new Float32Array(w*h),T=new Uint16Array(w*h),iR=1/(R*K);
  const base=p=>p<1?-c.D*(1-ss(.3,1,p)):0;
  for(let y=0,i=0;y<h;y++){
    for(let x=0;x<w;x++,i++){
      const u=(x-cx)*iR;let vv=(y-cy)*iR/SQ;
      /* plongée : la paroi du fond se voit plus que celle de devant */
      let p=Math.hypot(u,vv);const v0=vv;vv=v0+base(p)*EL;p=Math.hypot(u,vv);vv=v0+base(p)*EL;
      const a=Math.atan2(vv,u),t=((a+6.28318)%6.28318)/6.28318*A|0;p=Math.hypot(u,vv)/rim[t];
      const n1=bl(N.NM,u*.55+o1,vv*.55+o2)-.5,n2=bl(N.NM,u*1.7+o2,vv*1.7+o3)-.5;
      const d=p-1,cr=Math.exp(-d*d/(d<0?.012:.028))*hi[t];
      H[i]=base(p)+cr*.12+(d>0?.05*Math.exp(-d*2.6)*ray[t]:0)+gul[t]*.05*ss(.28,.7,p)*(1-ss(.92,1.12,p))+n1*.07*(1-ss(1,1.9,p))+n2*.05*(1-ss(1.05,1.7,p));
      Q[i]=p;T[i]=t}
    if(y%(k>2?6:14)===0)yield}
  const cv=mk(w,h),g=cv.getContext('2d'),bh=Math.max(4,Math.min(h,Math.ceil(9000/w)));
  const st=Math.max(1,Math.round(R*K*.045)),f=1/(st*iR*2);
  for(let y0=0;y0<h;y0+=bh){const hh=Math.min(bh,h-y0),I=g.createImageData(w,hh),D=I.data;
    for(let y=y0,j=0;y<y0+hh;y++)for(let x=0;x<w;x++,j+=4){const i=y*w+x,p=Q[i],t=T[i];
      /* transparence : plein jusqu'au bourrelet, puis terre projetée en jets qui se fondent */
      /* manteau continu qui s'éclaircit, à peine rayé, et déchiqueté par un bruit doux */
      const u=(x-cx)*iR,vv=(y-cy)*iR,m2=bl(N.NM,u*1.1+o3,vv*1.1+o1)-.5,far=1.5+ray[t]*.5+m2*.5,q1=cl(0,1,(p-1.04)/(Math.min(far,c.X-.12)-1.04)),ef=p<1.04?1:Math.pow(1-q1,1.7)*(.78+ray[t]*.22+m2*.3);if(ef<=.004)continue;
      const xa=x>=st?i-st:i,xb=x<w-st?i+st:i,ya=y>=st?i-st*w:i,yb=y<h-st?i+st*w:i;
      const nx=(H[xb]-H[xa])*f*iR*R*K,ny=(H[yb]-H[ya])*f*iR*R*K;
      /* lumière du nord-ouest */
      let l=.5+(nx*.62+ny*.5)*.34;
      /* ombre portée du bourrelet dans la cuvette */
      let sh=0;const h0=H[i];for(let q=1;q<=5;q++){const m=Math.round(q*R*K*.11),X=x-m,Y=y-Math.round(m*.72);if(X<0||Y<0)break;const e=H[Y*w+X]-h0-q*.058;if(e>sh)sh=e}
      l-=Math.min(.24,sh*1.9);l+=cl(-.1,.09,h0*.3);l=cl(0,1,l);
      const e=P.e,B=l<.5?0:1,z=l<.5?l*2:l*2-1;let r=e[B][0]+(e[B+1][0]-e[B][0])*z,gg=e[B][1]+(e[B+1][1]-e[B][1])*z,b=e[B][2]+(e[B+1][2]-e[B][2])*z;
      /* fond brûlé */
      const br=(1-ss(.05,.74,p))*.5;r+=(P.b[0]-r)*br;gg+=(P.b[1]-gg)*br;b+=(P.b[2]-b)*br;
      D[j]=r;D[j+1]=gg;D[j+2]=b;D[j+3]=255*cl(0,1,ef)}
    g.putImageData(I,0,y0);yield}
  /* mottes et blocs, surtout sur le bourrelet et juste derrière */
  g.setTransform(K,0,0,K,cx,cy);const plq=pal==='asph',nb=Math.round(c.ch*(plq?1.7:1)),zu=R<30?1:R<80?1.6:R<150?2.1:2.7;
  for(let i=0;i<nb;i++){const a=rd()*6.283,t=(a/6.28318*A|0)%A,pd=rim[t]*(plq?.86+rd()*.62:.98+rd()*rd()*1.15),x=Math.cos(a)*pd*R,y=Math.sin(a)*pd*R*SQ-(Math.abs(pd-1)<.12?R*.05:0),z=(plq?1.5+rd()*2.2:.55+rd()*rd()*1.7)*zu*(1.25-Math.abs(pd-1)*.45);
    const m=plq?4:5+(rd()*2|0),a0=rd()*6.28,pt=[];for(let q=0;q<m;q++){const b=a0+q/m*6.283,s=z*(.75+rd()*.45);pt.push([Math.cos(b)*s,Math.sin(b)*s*.72])}
    const path=(dx,dy,s)=>{g.beginPath();pt.forEach((q,n)=>n?g.lineTo(x+dx+q[0]*s,y+dy+q[1]*s):g.moveTo(x+dx+q[0]*s,y+dy+q[1]*s));g.closePath()};
    g.fillStyle='rgba(12,9,7,.3)';path(z*.5,z*.42,1.08);g.fill();const c0=P.ch[0],c1=P.ch[1],s=.25+rd()*.5;
    g.fillStyle=`rgb(${c0.map(v=>v*.8|0)})`;path(0,z*.2,1);g.fill();g.fillStyle=`rgb(${c0.map((v,n)=>v+(c1[n]-v)*s|0)})`;path(0,-z*.1,.96);g.fill();g.fillStyle=`rgba(${c1},.55)`;path(-z*.12,-z*.22,.55);g.fill()}
  o.c=cv;o.q=q;o.w=w/K;o.h=h/K;
  /* version réduite pour la vue éloignée */
  {const s=mk(w>>1||1,h>>1||1),u=s.getContext('2d');u.imageSmoothingQuality='high';u.drawImage(cv,0,0,s.width,s.height);o.s=s}
}
function image(k,v,pal){const key=pal+k+'|'+v;let o=SP.get(key);if(!o){o={k,key,c:null};SP.set(key,o);if(k>1)jobs.unshift(sculpte(o,k,v,pal,.25));jobs.push(sculpte(o,k,v,pal,1))}return o}
function avance(ms){const t=performance.now();while(jobs.length&&performance.now()-t<ms){try{if(jobs[0].next().done)jobs.shift()}catch(e){GX.crErr=String(e);jobs.shift()}}}
/* terre roussie très large autour des plus gros cratères (petite image étirée : elle est toute en dégradés) */
let BRU=new Map();
function brule(k,v){const key=G.season+k+v;let c=BRU.get(key);if(c)return c;const S=240,rd=rng(k*31+v*7+3),N=GX.N,o1=rd(),o2=rd();c=mk(S,S);const g=c.getContext('2d'),I=g.createImageData(S,S),D=I.data,W=WIN(),DS=G.season==='desert',col=W?[58,54,58]:DS?[84,54,32]:[32,27,20];
  for(let y=0,j=0;y<S;y++)for(let x=0;x<S;x++,j+=4){const u=(x/S-.5)*2,w=(y/S-.5)*2,p=Math.hypot(u,w),a=Math.atan2(w,u),n=N.bl(N.NM,Math.cos(a)*.9+o1,Math.sin(a)*.9+o2),m=N.bl(N.NM,u*.5+o2,w*.5+o1),e=.52+n*.46;
    const f=1-ss(e*.28,e,p);D[j]=col[0];D[j+1]=col[1];D[j+2]=col[2];D[j+3]=255*f*(.5+m*.36)}
  g.putImageData(I,0,0);BRU.set(key,c);return c}

const eauK=k=>{const v=G.wat&&G.wat[k];return v===1||v===2},wetXY=(x,y)=>x>=0&&y>=0&&x<MW*TS&&y<MH*TS&&eauK((y/TS|0)*MW+(x/TS|0));
/* découpe : pas de cratère sur l'eau (rive touchée par une grosse explosion). Copie propre à ce cratère. */
const eau=(x,y,rx,ry)=>{if(!G.wat)return false;for(let j=-6;j<=6;j++)for(let i=-6;i<=6;i++){const X=x+i/6*rx,Y=y+j/6*ry;if(X>0&&Y>0&&X<MW*TS&&Y<MH*TS&&eauK((Y/TS|0)*MW+(X/TS|0)))return true}return false};
function sansEau(src,x,y,w,h){const c=mk(src.width,src.height),g=c.getContext('2d');g.drawImage(src,0,0);
  const x0=Math.max(0,Math.floor((x-w/2)/TS)-1),y0=Math.max(0,Math.floor((y-h/2)/TS)-1),x1=Math.min(MW-1,Math.ceil((x+w/2)/TS)+1),y1=Math.min(MH-1,Math.ceil((y+h/2)/TS)+1);
  /* masque à 1 px par case, élargi d'une demi-case puis adouci : le cratère se fond vers la rive, sans marches */
  const mw=x1-x0+1,mh=y1-y0+1,m=mk(mw,mh),u=m.getContext('2d');for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++)if(eauK(ty*MW+tx))u.fillRect(tx-x0,ty-y0,1,1);
  const m2=mk(mw*6,mh*6),v=m2.getContext('2d');v.imageSmoothingEnabled=true;v.imageSmoothingQuality='high';v.globalAlpha=.34;for(const [dx,dy] of [[0,0],[3,0],[-3,0],[0,3],[0,-3],[2,2],[-2,2],[2,-2],[-2,-2]])v.drawImage(m,dx,dy,mw*6,mh*6);
  g.globalCompositeOperation='destination-out';g.imageSmoothingEnabled=true;const k=c.width/w,ky=c.height/h;g.drawImage(m2,(x0*TS-x+w/2)*k,(y0*TS-y+h/2)*ky,mw*TS*k,mh*TS*ky);return c}

/* ---------- liste ---------- */
GX.cr=[];const MAXP=200,MAXG=36;
const dur=(x,y)=>{const v=G.road&&G.road[(y/TS|0)*MW+(x/TS|0)];return v===1||v===5||v===4};
const ajoute=(x,y,k,R)=>{const h=(Math.imul(x|0,73856093)^Math.imul(y|0,19349663))>>>0,c=C[k];
  const o={x,y,k,z:R/c.R0,v:h%c.V,t:G.t,p:k<2&&dur(x,y)?'asph':G.season};
  if(k>=2){/* le gros cratère avale les petits qui l'accompagnent */
    GX.cr=GX.cr.filter(a=>a.k>=2||Math.hypot(a.x-x,(a.y-y)/SQ)>R*(G.t-a.t<3?2.2:1.15)||!(a.mort=1));
    /* deux coups au même endroit : un seul cratère, le plus gros */
    const a=GX.cr.find(a=>a.k>=2&&Math.hypot(a.x-x,a.y-y)<R*.3);if(a){if(a.k>k)return;a.mort=1;GX.cr.splice(GX.cr.indexOf(a),1)}
    const E=C[k].R0*C[k].X*o.z;o.e=eau(x,y,E,E*SQ)}
  if(!FF2D.leger())image(k,o.v,o.p);GX.cr.push(o);GX.cr.sort((a,b)=>b.k-a.k);
  let np=0,ng=0;for(const a of GX.cr)a.k<2?np++:ng++;
  if(np>MAXP){const i=GX.cr.findIndex(a=>a.k<2);let b=i;for(let q=i;q<GX.cr.length;q++)if(GX.cr[q].t<GX.cr[b].t)b=q;GX.cr.splice(b,1)[0].mort=1}
  if(ng>MAXG){let b=0;for(let q=0;q<GX.cr.length&&GX.cr[q].k>=2;q++)if(GX.cr[q].t<GX.cr[b].t)b=q;GX.cr.splice(b,1)[0].mort=1}};
/* appelé par craterBake : r = 7 + 11 × taille de l'explosion */
GX.crater=function(x,y,r){if(!(x===x&&y===y&&r>0)||!GX.N)return;const s=(r-7)/11;
  if(s>=3.9)return ajoute(x,y,4,C[4].R0);
  if(s>=2.9)return ajoute(x,y,3,C[3].R0);
  if(s>=2.55)return ajoute(x,y,2,C[2].R0*(.94+(Math.abs(x*7+y*3)%13)/100));
  /* petit : ignoré dans un gros cratère tout frais (explosions d'accompagnement), fondu avec un petit voisin déjà là */
  for(const a of GX.cr){const R=C[a.k].R0*a.z,d=Math.hypot(a.x-x,(a.y-y)/SQ);if(a.k>=2){if(G.t-a.t<2.5&&d<R*2.2)return}else if(d<R*.7){if(a.gr)return;a.z=Math.min(a.z*1.06,1.5);a.t=G.t;return}}
  const R=s>=1.5?8+s*7:5.5+s*5.2;ajoute(x,y,R>14.5?1:0,R)};
/* tête de l'Oreshnik : cratère de missile, quatre fois celui d'une bombe du B-2 (5.5+.95*5.2 = 10.44) */
GX.cratOr=(x,y)=>{if(!GX.on||!HIQ()||!GX.N||wetXY(x,y))return;GX.cr=GX.cr.filter(a=>a.k>=2||G.t-a.t>.5||Math.hypot(a.x-x,a.y-y)>14||!(a.mort=1));ajoute(x,y,1,41.8)};
const bord=c=>{const k=C[c.k];return c.k>2?(c.k===4?2.35:2.3)*k.R0:k.R0*k.X*c.z};
/* cratère sans sa braise ; p = px par unité */
function dessine(g,c,p,F){const k=C[c.k],o=image(c.k,c.v,c.p);
  if(c.k>2){let b=brule(c.k,c.v);if(c.e){if(!c.bm)c.bm=sansEau(b,c.x,c.y,F*2,F*2*SQ);b=c.bm}g.globalAlpha=Math.min(1,(G.t-c.t)*1.4+.15);g.drawImage(b,c.x-F,c.y-F*SQ,F*2,F*2*SQ);g.globalAlpha=1}
  if(!o.c)return;let S=o.s&&p*c.z<k.K*o.q*.6?o.s:o.c;const w=o.w*c.z,h=o.h*c.z;
  if(c.e){if(!c.m||c.mq!==o.q){c.m=sansEau(o.c,c.x,c.y,w,h);c.mq=o.q}S=c.m}
  g.drawImage(S,c.x-w/2,c.y-h/2,w,h)}
/* un cratère refroidi est gravé dans les tuiles du sol : il ne coûte plus rien à l'affichage */
const pret=c=>{const o=SP.get(c.p+c.k+'|'+c.v);return o&&o.c&&o.q===1&&G.t-c.t>(c.k>1?1.5:4)};
const touche=(c,F,x0,y0,x1,y1)=>c.x+F>x0&&c.x-F<x1&&c.y+F>y0&&c.y-F<y1;
GX.crSol=function(g,x0,y0,x1,y1,p){const L=[];g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';for(const c of GX.cr){const F=bord(c);if(touche(c,F,x0,y0,x1,y1)&&pret(c)){dessine(g,c,p,F);c.gr=1;L.push(c)}}return L};
let verif=0;
GX.drawCraters=function(sx,sy,ex,ey,vue){
  if(jobs.length)avance(3);const L=GX.cr,n=L.length,p=G.cam.z*dpr,V=vue,now=performance.now();
  /* tuiles visibles à refaire : gros cratère prêt, une dizaine de petits, ou cratère disparu */
  if(V&&now-verif>250){verif=now;for(let j=V.j0;j<=V.j1;j++)for(let i=V.i0;i<=V.i1;i++){const t=V.tiles.get(V.lv+'|'+i+'|'+j);if(!t||t.old)continue;const cs=t.c.cs;if(!cs)continue;
      let q=0;for(const c of cs)if(c.mort){q=99;break}
      if(q<99)for(const c of L)if(touche(c,bord(c),i*V.ws,j*V.ws,(i+1)*V.ws,(j+1)*V.ws)&&!cs.includes(c)&&pret(c))q+=c.k>1?99:1;
      if(q>=10){t.old=1;t.bt=0}}}
  if(!n||GX.dbg.noCr)return;ctx.imageSmoothingEnabled=true;
  for(let i=0;i<n;i++){const c=L[i],F=bord(c);if(c.x+F<sx||c.x-F>ex||c.y+F<sy||c.y-F>ey)continue;const k=C[c.k],a=G.t-c.t;
    /* seulement sur les tuiles où il n'est pas encore gravé */
    let tout=1,rien=1,Z=null;if(V&&c.gr){Z=[];for(let j=Math.max(V.j0,Math.floor((c.y-F)/V.ws));j<=Math.min(V.j1,Math.floor((c.y+F)/V.ws));j++)for(let q=Math.max(V.i0,Math.floor((c.x-F)/V.ws));q<=Math.min(V.i1,Math.floor((c.x+F)/V.ws));q++){const t=V.tiles.get(V.lv+'|'+q+'|'+j);if(t&&t.c.cs&&t.c.cs.includes(c))rien=0;else{tout=0;Z.push(q,j)}}}else tout=0;
    if(!tout){if(rien)dessine(ctx,c,p,F);else{ctx.save();ctx.beginPath();for(let q=0;q<Z.length;q+=2)ctx.rect(Z[q]*V.ws,Z[q+1]*V.ws,V.ws,V.ws);ctx.clip();dessine(ctx,c,p,F);ctx.restore()}}
    /* fond encore rougeoyant, qui s'éteint */
    const g=c.k===4?26:c.k===3?18:c.k===2?9:0;if(g&&a<g&&!c.e&&a>0){const R=k.R0*c.z*.62,q=(1-a/g)*(1-a/g)*(.88+.12*Math.sin(a*5));ctx.globalCompositeOperation='lighter';ctx.globalAlpha=q*.75;ctx.drawImage(braise(),c.x-R,c.y+R*.12-R*SQ,R*2,R*2*SQ);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}}
};
let BR=null;function braise(){if(BR)return BR;const c=mk(96,96),g=c.getContext('2d'),q=g.createRadialGradient(48,48,0,48,48,48);q.addColorStop(0,'rgba(255,150,60,.8)');q.addColorStop(.4,'rgba(210,70,20,.42)');q.addColorStop(1,'rgba(120,20,0,0)');g.fillStyle=q;g.fillRect(0,0,96,96);return BR=c}
/* anciennes marques rondes semées par les grosses explosions : remplacées */
{const o=addDecal;addDecal=function(d){if(d&&d.k==='cr'&&GX.on&&GX.N&&(HIQ()||d.r>=16)){if(d.r<10)GX.crater(d.x,d.y,9);return}return o.apply(this,arguments)}}
/* invité : la bombe tombe parfois hors de sa vue ; le cratère est là quand il y revient */
{const o=nukeFxLite;nukeFxLite=function(x,y){const r=o.apply(this,arguments);if(GX.on&&!wetXY(x,y))GX.crater(x,y,51);return r}}
{const o=miniNukeFx;miniNukeFx=function(x,y,l){const r=o.apply(this,arguments);if(l&&GX.on&&!wetXY(x,y))GX.crater(x,y,40);return r}}
/* nouvelle carte : on repart d'un sol intact ; les petits formats du décor sont prêts avant le premier tir */
{const o=genTerrain;genTerrain=function(){const r=o.apply(this,arguments);GX.cr=[];try{if(GX.on&&GX.N){for(const [k,v] of SP)if(!k.startsWith(G.season)&&!k.startsWith('asph'))SP.delete(k);BRU.clear();jobs=[];for(const [k,o] of SP)if(!o.c||o.q<1)SP.delete(k);const t=performance.now();if(!FF2D.leger()){for(let v=0;v<C[0].V;v++)image(0,v,G.season);avance(1e4)}GX.st.cra=Math.round(performance.now()-t)}}catch(e){GX.crErr=String(e)}return r}}
GX.crat={C,image,avance,SP,get jobs(){return jobs},vide(){for(const o of SP.values())for(const c of [o.c,o.s])if(c)c.width=c.height=0;SP.clear();BRU.clear();jobs=[];for(const c of GX.cr)c.m=c.bm=null}};
}
/* ===== v292 — règle demandée par Theo (22/12/2026) : une bombe nucléaire fait disparaître les ressources prises dans son cratère.
   Minerais (or, argent, cobalt, plutonium), pétrole et gaz au sol. Calculé par l'hôte (ou en solo) ; indépendant de la qualité graphique.
   Les quantités de minerai partent déjà dans l'instantané (S.o) ; les gisements de pétrole et de gaz détruits partent dans S.ox. ===== */
{
const NC_R=255,NC_P=122,NC_K=.84;   /* rayon du cratère de la bombe, puis de la mini-bombe et de la centrale (v293), aplati comme à l'écran (mêmes valeurs que g4_crateres) */
const eau=k=>{const v=G.wat&&G.wat[k];return v===1||v===2};
const dedans=(tx,ty,x,y,R)=>{const dx=(tx+.5)*TS-x,dy=((ty+.5)*TS-y)/NC_K;return dx*dx+dy*dy<R*R};
const oteOil=L=>{const K=new Set(L.map(a=>a[1]*MW+a[0])),n=G.oil.length;G.oil=G.oil.filter(o=>!K.has(o.y*MW+o.x));if(G.oil.length===n)return;
  G.oilAt.fill(-1);G.oil.forEach((o,i)=>{G.oilAt[o.y*MW+o.x]=i});
  if(G.oilF)G.oilF=G.oilF.filter(f=>G.oil.some(o=>Math.abs(o.x-f.x)<4&&Math.abs(o.y-f.y)<4));G.sig=''};
function efface(x,y,R=NC_R){
  if(!G||!G.ore||!G.oil||!(x===x&&y===y))return;const tx=x/TS|0,ty=y/TS|0;
  if(tx<0||ty<0||tx>=MW||ty>=MH||eau(ty*MW+tx))return;               /* bombe tombée dans l'eau : pas de cratère */
  for(const o of G.ore)if(o.a>0&&!eau(o.y*MW+o.x)&&dedans(o.x,o.y,x,y,R))o.a=0;
  /* + 26 : une flaque ou une fuite de gaz sous le bourrelet serait cachée par la terre tout en existant encore */
  const L=G.oil.filter(o=>!o.sea&&!eau(o.y*MW+o.x)&&dedans(o.x,o.y,x,y,R+26)).map(o=>[o.x,o.y]);
  if(L.length){(G.oilX||(G.oilX=[])).push(...L);oteOil(L)}
}
const regle=(x,y,R)=>{try{if(!(DG.on&&DG.role==='guest'))efface(x,y,R)}catch(e){if(typeof ffErr==='function')ffErr('cratère nucléaire',e)}};
{const o=nukeFx;nukeFx=function(x,y){const r=o.apply(this,arguments);regle(x,y,NC_R);return r}}
/* v293 : même règle, dans leur cratère plus petit, pour la mini-bombe du sous-marin et la centrale nucléaire qui explose */
{const o=miniNukeFx;miniNukeFx=function(x,y,l){const r=o.apply(this,arguments);if(!l)regle(x,y,NC_P);return r}}
{const o=nukeBlast;nukeBlast=function(b){const r=o.apply(this,arguments);if(b)regle(b.x,b.y,NC_P);return r}}
{const o=dHostSnap;dHostSnap=function(P){const S=o.apply(this,arguments);if(G.oilX&&(P.oxN!==G.oilX.length||S.n%25===0)){S.ox=G.oilX;P.oxN=G.oilX.length}return S}}
{const o=dGuestApply;dGuestApply=function(S){const r=o.apply(this,arguments);if(S&&S.ox)oteOil(S.ox);return r}}
/* qualité Éco : les cratères nucléaires (bombe, mini-bombe, centrale) se voient aussi (une fois gravé dans le sol, il ne coûte rien) */
{const o=craterBake;craterBake=function(x,y,r){if(r>=39&&GX.on&&GX.N&&!HIQ()){const tx=x/TS|0,ty=y/TS|0;if(tx>=0&&ty>=0&&tx<MW&&ty<MH&&!eau(ty*MW+tx))GX.crater(x,y,r);return}return o.apply(this,arguments)}}
GX.nuc={efface,oteOil};
}
/* ===== v294 — torpilles du sous-marin (demande de Theo, 22/12/2026) : +150 de dégâts, portée doublée (constantes TOR_R=880 et TOR_DMG=700 dans la page),
   le sous-marin tourne sa proue vers le navire visé avant de tirer, torpille à tête chercheuse qui suit la cible et contourne la terre.
   Calculé par l'hôte (ou en solo) ; l'invité reçoit cap du sous-marin et torpilles dans l'instantané, comme avant. ===== */
{
const VISE=.09;                                    /* écart de cap accepté au tir : 5 degrés */
const navire=e=>!!e&&e.k==='u'&&isNav(e.type);
const ecart=(u,tg)=>wrapA(Math.atan2(tg.y-u.y,tg.x-u.x)-u.a);
const loin=(u,tg)=>Math.max(0,dist(u.x,u.y,tg.x,tg.y)-tg.r);
const libre=(u,tg)=>navLine(u.x,u.y,tg.x,tg.y,0);  /* pas de terre entre les deux */
/* dégâts d'avant la v294 (la moitié de la vie du navire, 550 au moins ; porte-avions : 550) + 150 */
window.__torDmg=e=>{const b=TOR_DMG-150;return 150+(e&&e.type!=='carrier'?Math.max(b,Math.ceil((e.mhp||UT[e.type].hp)/2)+1):b)};
/* la torpille part de la proue, dans l'axe du sous-marin */
torLaunch=function(u,tg){
  let P=nvPt(u,NVS.sub.L*.45,0);if(!navAt(P[0],P[1]))P=[u.x,u.y];
  (G.tor||(G.tor=[])).push({x:P[0],y:P[1],a:u.a,tg,team:u.team,src:u,sp:TOR_SP,life:22});
  G.fx.push({k:'sp',x:P[0],y:P[1],t:0,max:.4,r:14})};
/* tir seulement une fois aligné, à portée, sans terre entre les deux */
{const o=subTick;subTick=function(u,dt){const ord=u.order,tg=ord&&ord.t==='atk'&&!ord.auto?ord.tg:null;
  if(navire(tg)&&alive(tg)&&u.tq!==0&&loin(u,tg)<=TOR_R&&!(Math.abs(ecart(u,tg))<=VISE&&libre(u,tg)))u.tcd=Math.max(u.tcd||0,dt*1.5);
  return o.apply(this,arguments)}}
/* à portée : le sous-marin s'arrête et tourne vers la cible ; sinon il s'approche */
{const o=updShip;updShip=function(u,dt){const ord=u.order,tg=ord&&ord.tg;
  if(u.type!=='sub'||!ord||ord.t!=='atk'||ord.auto||!navire(tg)||!alive(tg)||!hostile(tg,u.team))return o.apply(this,arguments);
  if(ord.esc&&(!alive(ord.esc.tg)||dist(u.x,u.y,ord.esc.tg.x,ord.esc.tg.y)>900))return o.apply(this,arguments);
  u.cd-=dt;u.rp-=dt;u.sc-=dt;
  try{subTick(u,dt)}catch(e){ffErr('armes sub',e,u)}
  if(u.order!==ord)return;
  if((ord.vt=(ord.vt||0)-dt)<=0){ord.vt=.25;ord.ok=loin(u,tg)<=TOR_R*(ord.ok?.99:.95)&&libre(u,tg)}
  if(ord.ok){u.path=null;shipCoast(u,dt);const q=NVS.sub.tr*dt;u.a+=clamp(ecart(u,tg),-q,q);u.ta=u.a;return}
  if(u.rp<=0||!u.path){u.rp=2;if(!navSet(u,tg.x,tg.y)){u.order=null;if(u.team===0)msg('Inaccessible par la mer');return}}
  if(shipStep(u,dt)&&u.rp>0)u.path=null}}
/* tête chercheuse */
updTorps=function(dt){
  if(!G.tor)return;
  for(let i=G.tor.length-1;i>=0;i--){const t=G.tor[i];t.life-=dt;
    if(alive(t.tg)){
      let x=t.tg.x,y=t.tg.y,R=1.8;
      if((t.vt=(t.vt||0)-dt)<=0){t.vt=.3;if(navLine(t.x,t.y,x,y,0))t.p=null;else{t.p=navPath({x:t.x,y:t.y},x,y);t.pi=0;t.vt=.8}}
      if(t.p&&t.p.length){while(t.pi<t.p.length-1&&dist(t.x,t.y,t.p[t.pi].x,t.p[t.pi].y)<18)t.pi++;x=t.p[t.pi].x;y=t.p[t.pi].y;R=5}
      /* plus elle est proche, plus elle tourne court : elle ne peut pas tourner en rond autour de sa cible */
      const q=Math.max(R,2.2*t.sp/Math.max(20,dist(x,y,t.x,t.y)))*dt;t.a+=clamp(wrapA(Math.atan2(y-t.y,x-t.x)-t.a),-q,q);
    }else if(t.life>2.5)t.life=2.5;                /* cible coulée : elle finit sa course tout droit */
    let nx=t.x+Math.cos(t.a)*t.sp*dt,ny=t.y+Math.sin(t.a)*t.sp*dt,mur=0;
    if(!navAt(nx,ny)){if(!t.p||(t.gl=(t.gl||0)+dt)>1.5)mur=1;else if(navAt(nx,t.y))ny=t.y;else if(navAt(t.x,ny))nx=t.x;else{nx=t.x;ny=t.y}}
    t.x=nx;t.y=ny;
    let hit=null;forNear(t.x,t.y,80,e=>{if(!hit&&!e.dead&&e.k==='u'&&isNav(e.type)&&foe(e.team,t.team)&&dist(e.x,e.y,t.x,t.y)<e.r*.75+6)hit=e});
    if(hit){G.tor.splice(i,1);hit.hp-=__torDmg(hit);hit.lastHit={src:t.src,t:G.t};hit.mmh={src:t.src,t:G.t};boom(t.x,t.y,1.3);nvSplash(t.x,t.y,1.4);if(hit.hp<=0)kill(hit);continue}
    if(t.life<=0||mur){G.tor.splice(i,1);nvSplash(t.x,t.y,.6)}
  }};
}
/* ===== v295 — demande de Theo (22/12/2026) : tous les drones, russes et OTAN, volent en permanence et font des rondes ; seuls les FPV restent fixes.
   v297 : l'ordre d'affichage unités / bâtiments est revenu à celui d'origine (« Remets comme c'était avant ») ; v300 : seuls les drones passent au-dessus. ===== */
{
/* ronde : cercle parcouru sans arrêt, tangent au point où le drone est arrivé ; R rayon, v vitesse. Aucun signal consommé, aucun hasard. */
const borne=(u,x,y)=>{u.x=clamp(x,8,WW-8);u.y=clamp(y,8,WH-8)};
function ronde(u,dt,R,v){let c=u.rnd8;const ex=c?u.x-c.px:0,ey=c?u.y-c.py:0;
  if(!c||c.R!==R||G.t-c.g>.3||Math.hypot(ex,ey)>12)c=u.rnd8={R,x:u.x-Math.sin(u.a)*R,y:u.y+Math.cos(u.a)*R,t:u.a-Math.PI/2};
  else{c.x+=ex;c.y+=ey}                              /* écarté par un drone voisin : tout le cercle se décale */
  c.g=G.t;c.t=wrapA(c.t+v/R*dt);u.a=wrapA(c.t+Math.PI/2);borne(u,c.x+Math.cos(c.t)*R,c.y+Math.sin(c.t)*R);c.px=u.x;c.py=u.y}
/* kamikaze et Lancet, Shahed, Gerbera (le FPV passe aussi par updDrone : exclu) */
{const o=updDrone;updDrone=function(u,dt){const r=o.apply(this,arguments);
  if(u.type==='drone'&&!u.dead&&!u.order&&!(u.lt0!=null&&G.t-u.lt0<1.3)){const v=UT.drone.sp*.4;ronde(u,dt,Math.max(44,v*.8),v)}
  return r}}
/* intercepteur : il tournait déjà, sauf une fois son signal épuisé */
{const o=updIDrone;updIDrone=function(u,dt){const r=o.apply(this,arguments);if(!u.dead&&u.fuel<=0&&!u.order)ronde(u,dt,22,35);return r}}
/* v300 : l'espacement des appareils en vol (airSep) repoussait l'intercepteur à 16 unités d'un TB2, Forpost ou Orlan, alors qu'il explose à 12 : il ne les touchait presque jamais.
   Au contact de l'appareil (26 unités), il le percute. */
{const o=updIDrone;updIDrone=function(u,dt){const q=u.order&&u.order.t==='atk'?u.order.tg:u.itg;
  if(q&&q.type==='tb2'&&alive(q)&&foe(q.team,u.team)&&!(u.fuel<=0)){const d=dist(u.x,u.y,q.x,q.y);if(d<26&&d>=10){u.x=q.x+(u.x-q.x)/d*8;u.y=q.y+(u.y-q.y)/d*8}}
  return o.apply(this,arguments)}}
/* Orlan-10 : comme il n'a pas d'arme, le code des TB2 le laissait sur place */
{const o=updAir;updAir=function(u,dt){const r=o.apply(this,arguments),D=UT.tb2;if(u.type==='tb2'&&!u.dead&&!u.order&&!D.dmg)ronde(u,dt,D.sp*.5/.55,D.sp*.5);return r}}
/* TB2, Forpost-R et Forpost armé : ils tirent sans s'arrêter, en tournant près de leur cible */
{const o=airFire;airFire=function(u,tg,dt){
  if(u.type!=='tb2')return o.apply(this,arguments);
  const D=UT.tb2,R=40,d=distTo(u,tg);
  if(u.cd<=0){fire(u,tg,D,'heli');u.cd=D.cd;u.side=!u.side}
  if(d>D.rng*.85){u.tir8=null;return}                 /* encore en approche : le code d'origine le fait avancer */
  let c=u.tir8;if(!c||c.tg!==tg){const L=Math.hypot(tg.x-u.x,tg.y-u.y)||1,k=Math.max(0,d-(D.rng*.85-R-6))/L;c=u.tir8={tg,x:u.x+(tg.x-u.x)*k-tg.x,y:u.y+(tg.y-u.y)*k-tg.y}}
  const dx=u.x-tg.x-c.x,dy=u.y-tg.y-c.y,e=Math.hypot(dx,dy)||.01,cap=Math.atan2(dy,dx)+Math.PI/2+clamp((e-R)/R,-1,1)*1.2;
  u.a=wrapA(u.a+clamp(wrapA(cap-u.a),-2.4*dt,2.4*dt));const st=D.sp*.75*dt;borne(u,u.x+Math.cos(u.a)*st,u.y+Math.sin(u.a)*st)}}
/* v297 : poser un bâtiment repousse les unités des cases occupées ; un drone en vol ne doit pas bouger (il sautait d'une case ou deux) */
const enVol=fn=>function(){const L=[];if(G&&G.units)for(const u of G.units)if(isDrn(u.type))L.push(u,u.x,u.y,u.path);
  try{return fn.apply(this,arguments)}finally{for(let i=0;i<L.length;i+=4){const u=L[i];u.x=L[i+1];u.y=L[i+2];u.path=L[i+3]}}};
placeBld=enVol(placeBld);pendFix=enVol(pendFix);mcvDeploy=enVol(mcvDeploy);
/* v300 — demande de Theo (22/12/2026, 18:59, capture) : TOUS les drones passent au-dessus des bâtiments, comme des avions. Les véhicules restent derrière, comme avant. */
{const o=drawScene3;drawScene3=function(vb,us){const vol=us.filter(u=>isDrn(u.type));if(!vol.length)return o.apply(this,arguments);
  o.call(this,vb,us.filter(u=>!isDrn(u.type)));for(const u of vol)drawUnit(u)}}
/* v300 : une variante (Shahed, Gerbera, Orlan, Forpost armé, Su-34, Terminator) n'est plus confondue avec son type de base (u.type) :
   double toucher, onglets du panneau, nom et signal affichés, explosion déclenchée à la main (elle prenait les dégâts du kamikaze) */
const cle=u=>u.rv||u.type,nomU=k=>UT[k]?UT[k].n:k;
{const o=selSame;selSame=function(e){if(!e||e.k!=='u')return o.apply(this,arguments);
  const L=G.units.filter(x=>x.team===0&&cle(x)===cle(e)&&isoIn(x.x,x.y,0));
  select(L.length?L:[e]);if(L.length>1)msg(L.length+' × '+nomU(cle(e))+' sélectionnés')}}
{const o=droneBlast;droneBlast=function(u){const V=u&&u.rv&&UT[u.rv];if(!V)return o.apply(this,arguments);
  const t=u.type,s=UT[t];UT[t]=V;try{return o.apply(this,arguments)}finally{UT[t]=s}}}
{const o=buildPanel;buildPanel=function(){const r=o.apply(this,arguments);try{
  const us=G?G.sel.filter(e=>e.k==='u'&&e.team===0):[];if(!us.some(u=>u.rv))return r;
  const row=$('row'),vieux=document.getElementById('utabs');if(vieux)vieux.remove();
  const n=new Map();for(const u of us)n.set(cle(u),(n.get(cle(u))||0)+1);
  ($('app')||document.body).classList.toggle('mixsel',n.size>=2);if(n.size<2||!row)return r;
  const T=document.createElement('div');T.id='utabs';
  for(const [k,q] of n){const b=document.createElement('button');b.type='button';b.title=nomU(k)+' ('+q+')';b.innerHTML='<span></span><b></b>';b.querySelector('span').textContent=nomU(k);b.querySelector('b').textContent='×'+q;
    b.onclick=()=>{select(G.sel.filter(u=>u.k==='u'&&u.team===0&&cle(u)===k));G.sig=''};T.appendChild(b)}
  row.parentNode.insertBefore(T,row.nextSibling)}catch(e){console.warn('onglets',e)}return r}}
{const o=uiTick;uiTick=function(){const r=o.apply(this,arguments);try{const s=G.sel,f=s[0];if(!f||f.k!=='u'||!s.some(u=>u.rv))return r;let i='';
  if(s.length>1){const c={};for(const u of s){const k=u.k==='b'?BT[u.type].n:nomU(cle(u));c[k]=(c[k]||0)+1}i=Object.entries(c).map(([k,v])=>v+'× '+k).join(' · ')}
  else if(isDrn(f.type)||f.type==='tb2'){i=(f.team?'Ennemi · ':'')+nomU(cle(f))+' · PV '+Math.max(0,Math.ceil(f.hp))+'/'+f.mhp;if(f.fuel!=null&&UT[f.rv].fuel)i+=' · signal '+Math.max(0,Math.round(f.fuel/UT[f.rv].fuel*100))+'%'}
  if(i)$('sinfo').textContent=i}catch(e){}return r}}
GX.drones={ronde};
}
/* ===== v298, v299 — demandes de Theo (22/12/2026) :
   1) le cadre de sélection prend aussi les bâtiments, plusieurs à la fois, seuls ou avec des unités ; production possible sur tous les types sélectionnés ;
   2) un chantier commence à 0 PV (1 PV, sinon il serait déjà détruit) et monte jusqu'à 100 % avec sa construction ; les dégâts reçus pendant le chantier restent ;
   3) l'IA ne répare plus ses bâtiments toute seule : il faut un véhicule de réparation, comme pour le joueur. ===== */
{
const EN8=()=>!!(window.__L&&window.__L.lang==='en');
const LIN=['wall','gate','pipe','rail'];
const monB=b=>!!b&&b.k==='b'&&b.team===0&&!b.dead&&!b.city,monU=u=>!!u&&u.k==='u'&&u.team===0&&!u.dead;
const pret=b=>b.prog>=1&&b.pk==null&&!b.hd,prodB=b=>monB(b)&&pret(b)&&((BT[b.type]||{}).makes||[]).length>0;
const avecU=()=>!!G&&G.sel.some(monU),avecB=()=>!!G&&G.sel.some(monB);
const mixte=()=>avecU()&&avecB();
const types=l=>{const m=new Map();for(const e of l){const k=e.k+(e.rv||e.type);if(!m.has(k))m.set(k,[]);m.get(k).push(e)}return m};
const multi=()=>mixte()||(avecB()&&types(G.sel.filter(monB)).size>1);

/* ---------- 1a. cadre : unités et bâtiments. Murs, portails et conduites seulement s'il n'y a rien d'autre ---------- */
boxSelect=function(bx){
  const X0=Math.min(bx.x0,bx.x1),X1=Math.max(bx.x0,bx.x1),Y0=Math.min(bx.y0,bx.y1),Y1=Math.max(bx.y0,bx.y1);
  const dans=e=>{const p=isoS(e.x,e.y);return p.x>=X0&&p.x<=X1&&p.y>=Y0&&p.y<=Y1},touche=e=>{const r=isoBox(e,isoPick(e));return r[0]<X1&&r[2]>X0&&r[1]<Y1&&r[3]>Y0};
  const us=G.units.filter(u=>u.team===0&&dans(u)),B=G.blds.filter(x=>x.team===0&&!x.dead&&!x.roof),pl=B.filter(x=>!x.city&&!LIN.includes(x.type));
  let bs=pl.filter(dans);
  if(!us.length&&!bs.length)bs=pl.filter(touche);              /* petit cadre tracé sur un coin de bâtiment */
  if(!us.length&&!bs.length){
    const s=G.sats.find(z=>z.team===0&&dans(z));
    if(s){select([]);G.ssel=s;G.tab='S';G.sig='';msg('Satellite sélectionné : clic droit (ou toucher) pour le déplacer');return}
    bs=B.filter(x=>!x.city&&LIN.includes(x.type)&&dans(x));
    if(!bs.length)bs=B.filter(x=>x.city&&dans(x)).slice(0,1);
  }
  bs.sort((p,q)=>(pret(q)?1:0)-(pret(p)?1:0));                 /* les chantiers en dernier : ils ne bloquent pas la production des autres */
  select(us.concat(bs));
};
/* Maj + clic : ajoute ou retire un bâtiment, comme une unité */
{const o=clickSelect;clickSelect=function(w,shift,dbl){
  if(G&&shift&&!dbl&&!anyMode()&&!G.rlmode&&G.sel.some(e=>monU(e)||monB(e))){const e=entityAt(w.x,w.y,8);
    if(monB(e)){select(G.sel.includes(e)?G.sel.filter(x=>x!==e):G.sel.concat(e));return}}
  return o.apply(this,arguments)}}
/* unités et bâtiments ensemble : les ordres ne vont qu'aux unités, le point de ralliement des bâtiments ne bouge pas */
{const o=orderAt;orderAt=function(){
  if(!mixte())return o.apply(this,arguments);
  const S=G.sel,bs=S.filter(monB),T=S.filter(e=>!monB(e));G.sel=T;
  try{return o.apply(this,arguments)}finally{G.sel=G.sel===T?S:G.sel.concat(bs.filter(b=>!b.dead&&!G.sel.includes(b)))}}}

/* ---------- 1b. barre latérale : production de tous les bâtiments sélectionnés ---------- */
bldSel=function(){if(!G||!G.sel.length)return null;const bs=G.sel.filter(monB);if(!bs.length)return null;
  if(bs.length===G.sel.length)return bs[0];
  return G.sel.every(e=>monB(e)||monU(e))?bs.find(prodB)||null:null};
prodSel=function(){return G&&bldSel()?G.sel.find(prodB)||null:null};
bbSync=function(){const app=$('app')||document.body,on=!!bldSel()&&!multi();if(app.classList.contains('sbbld')!==on)app.classList.toggle('sbbld',on)};
{const o=sbProdSync;sbProdSync=function(){if(SB.prod&&!SB.mk!==!prodSel())SB.pk=null;const r=o.apply(this,arguments);bbSync();return r}}
{const st=document.createElement('style');st.textContent=`
#bsb .sbgrp{grid-column:1/-1;display:flex;align-items:center;gap:6px;width:100%;min-height:44px;padding:6px 8px;border:1px solid #3a4a3e;border-left:3px solid var(--accent);border-radius:4px;background:#1b241d;color:#dde6d9;text-align:left;cursor:pointer}
#bsb .sbgrp span{flex:1;min-width:0;font:700 12px/1.15 var(--body);overflow-wrap:anywhere}
#bsb .sbgrp b{flex:none;font:700 12px var(--mono);color:var(--accent)}
#bsb .sbgrp em{flex:none;min-width:18px;padding:1px 4px;border-radius:9px;background:var(--accent);color:#1a1405;font:800 11px var(--mono);font-style:normal;text-align:center}
#bsb .sbgrp em:empty{display:none}
#bsb .sbgrp i{flex:none;width:8px;height:8px;border-right:2px solid #9aa89a;border-bottom:2px solid #9aa89a;transform:rotate(-45deg);transition:transform .15s}
#bsb .sbgrp.ouv{background:#2a372d}#bsb .sbgrp.ouv i{transform:rotate(45deg)}
#bsb .sbc.plie{display:none}
#bsb .sbqs.vide8{display:none}
@media (max-width:899px),(max-height:519px){#bsb .sbgrp{flex-wrap:wrap;gap:3px 5px;padding:6px}#bsb .sbgrp span{flex:1 1 100%;font-size:11px}#bsb .sbgrp i{margin-left:auto;margin-right:3px}}
#utabs button.bt{border-color:rgba(230,181,60,.65);background:rgba(150,110,25,.38)}
#utabs button.bt:hover{background:rgba(180,135,35,.55)}
.btabs #row,.btabs #sinfo{display:none!important}.btabs #utabs{padding-top:2px}
#bsb.prod .sbg{grid-auto-rows:max-content}
#row .v298{display:none!important}`;(document.body||document.head).appendChild(st)}
{const o=sbRenderProd;sbRenderProd=function(){const r=o.apply(this,arguments);
  try{const hd=SB.el.querySelector('.sbpt');if(hd&&multi()){
    const nb=G.sel.filter(monB).length,t=hd.querySelector('b');
    t.textContent=types(G.sel.filter(monB)).size>1?nb+' bâtiments':BT[SB.prod.type].n+(nb>1?' ×'+nb:'');
    listeProd()}}catch(e){console.warn(e)}
  return r}}
/* v299 : liste dépliable, un nom par type de bâtiment ; le toucher montre ou cache ses unités. L'état ouvert ou fermé est gardé pendant la partie */
const OUV=new Map();
function listeProd(){
  if(!SB.mk||!SB.el)return;const grid=SB.el.querySelector('.sbg');if(!grid)return;
  const T=types(G.sel.filter(prodB)),gr=[...T.values()].map(l=>l[0].type);
  const de=t=>{const b=sbSrc(t);return b&&b.dataset.bt||''};
  for(const h of [...grid.querySelectorAll('.sbgrp')])if(!gr.includes(h.dataset.b)||!SB.cells.some(c=>de(c[0])===h.dataset.b))h.remove();
  for(const bt of gr){
    const C=SB.cells.filter(c=>de(c[0])===bt);if(!C.length)continue;
    const l=T.get('b'+bt),on=OUV.has(bt)?OUV.get(bt):gr.length===1;
    let h=[...grid.querySelectorAll('.sbgrp')].find(x=>x.dataset.b===bt);
    if(!h){h=document.createElement('button');h.type='button';h.className='sbgrp';h.dataset.b=bt;h.innerHTML='<span></span><b></b><em></em><i></i>';h.querySelector('span').textContent=BT[bt].n;
      h.onclick=()=>{const v=!h.classList.contains('ouv');OUV.set(bt,v);listeProd();
        if(v)requestAnimationFrame(()=>{for(const [t,c] of SB.cells)if(de(t)===bt)try{uDraw(c.querySelector('canvas'),t)}catch(e){}})}}
    if(h.nextSibling!==C[0][1])grid.insertBefore(h,C[0][1]);
    h.classList.toggle('ouv',on);h.setAttribute('aria-expanded',on);
    const n='×'+l.length,q=l.reduce((a,b)=>a+b.q.length,0),qt=q?String(q):'',B=h.querySelector('b'),E=h.querySelector('em');
    if(B.textContent!==n)B.textContent=n;if(E.textContent!==qt)E.textContent=qt;
    for(const c of C)c[1].classList.toggle('plie',!on);
  }
  const qs=grid.querySelector('.sbqs');if(qs)qs.classList.toggle('vide8',!qs.querySelector('.qi'));
}
{const o=sbProdTick;sbProdTick=function(){const r=o.apply(this,arguments);try{if(SB.prod&&multi())listeProd()}catch(e){console.warn(e)}return r}}
{const o=newGame;newGame=function(){OUV.clear();return o.apply(this,arguments)}}
/* v299 : vignettes en bas, une par type (unités en bleu, bâtiments en ambre) ; en toucher une ne garde que ce type */
function vignettes(){
  const row=$('row'),old=document.getElementById('utabs');if(old)old.remove();
  const app=$('app')||document.body,m=!!G&&G.tab!=='B'&&!G.fmenu&&multi();app.classList.toggle('btabs',m&&!avecU());
  if(!m)return;app.classList.add('mixsel');
  const d=document.createElement('div');d.id='utabs';
  for(const l of [...types(G.sel.filter(monU)).values(),...types(G.sel.filter(monB)).values()]){
    const e=l[0],b=document.createElement('button'),n=(e.k==='b'?BT:UT)[e.rv||e.type].n;b.type='button';if(e.k==='b')b.className='bt';b.title=n+' ('+l.length+')';
    b.innerHTML='<span></span><b></b>';b.querySelector('span').textContent=n;b.querySelector('b').textContent='×'+l.length;
    b.onclick=()=>{select(G.sel.filter(x=>x.k===e.k&&(x.rv||x.type)===(e.rv||e.type)&&x.team===0&&!x.dead));G.sig=''};d.appendChild(b)}
  row.parentNode.insertBefore(d,row.nextSibling);
}
{const o=rowActs;rowActs=function(){const L=o.apply(this,arguments);return mixte()?L.filter(b=>b.dataset.rally):L}}
{const o=sbActs;sbActs=function(){const r=o.apply(this,arguments);if(mixte()){const k=SB.el&&SB.el.querySelector('.sbkill');if(k&&k.firstChild)k.innerHTML=''}return r}}
/* le bouton rouge agit sur toute la sélection : il dit combien d'unités et de bâtiments */
{const o=kcLook;kcLook=function(b){const r=o.apply(this,arguments);
  if(mixte()&&!kcOn()){const s=b.querySelector('small');const nu=G.sel.filter(monU).length,nb=G.sel.filter(monB).length;if(s)s.textContent=EN8()?nu+(nu>1?' units · ':' unit · ')+nb+(nb>1?' buildings':' building'):nu+(nu>1?' unités · ':' unité · ')+nb+(nb>1?' bâtiments':' bâtiment')}return r}}
/* panneau : les fiches de production sont construites type par type, puis réunies */
{const o=buildPanel;buildPanel=function(){
  if(!G||G.tab==='B'||G.fmenu||!multi()){($('app')||document.body).classList.remove('btabs');return o.apply(this,arguments)}
  const row=$('row'),S=G.sel,us=S.filter(monU),bs=S.filter(monB),P=[],vu=new Set();let r;
  try{
    for(const l of types(bs.filter(prodB)).values()){G.sel=l;o.call(this);
      for(const b of row.querySelectorAll('.btn[data-t]')){const t=b.dataset.t;if(UT[t]&&!vu.has(t)){vu.add(t);b.dataset.bt=l[0].type;P.push(b)}}}
    G.sel=us.length?us:bs;r=o.call(this);
  }finally{G.sel=S}
  if(!us.length)for(const e of [...row.children])if(!(e.dataset&&(e.dataset.rally||e.dataset.kill||e.dataset.cancel))&&!e.classList.contains('bhp'))e.remove();
  const av=row.querySelector('[data-rally],[data-kill],[data-cancel]');for(const b of P)row.insertBefore(b,av);
  if(us.length){const h=row.querySelector(':scope > .bhp');if(h)h.remove();
    if(rallyBlds().length){const b=mkBtn('Ralliement','',G.rlmode?'act':'',()=>{G.rlmode=!G.rlmode;if(G.rlmode)msg('Touchez le point de ralliement sur la carte');G.sig=''},1);b.dataset.rally=1;b.classList.add('v298');row.appendChild(b)}}
  try{kcAll();vignettes()}catch(e){console.warn(e)}
  return r}}
/* PV des bâtiments : pas dans la barre des unités */
{const o=hpTick;hpTick=function(){const r=o.apply(this,arguments);if(mixte()){const d=document.querySelector('#row > .bhp');if(d)d.remove()}return r}}

/* ---------- 2. chantiers : les PV montent avec la construction ---------- */
{const o=placeBld;placeBld=function(){const b=o.apply(this,arguments);
  if(b&&b.k==='b'&&!b.stub&&!b.city&&b.mhp>0&&b.prog<1){b.pvc=b.prog||0;b.hp=Math.max(1,b.mhp*b.pvc)}
  return b}}
function pvChantiers(){for(const b of G.blds){if(b.pvc==null)continue;
  const d=b.prog-b.pvc;if(d>0&&!b.dead&&b.hp>0){b.hp=Math.min(b.mhp,b.hp+b.mhp*d);b.pvc=b.prog}
  if(b.prog>=1)b.pvc=null}}
{const o=update;update=function(){const r=o.apply(this,arguments);if(G&&!(DG.on&&DG.role==='guest'))try{pvChantiers()}catch(e){ffErr('PV des chantiers',e)}return r}}
/* un véhicule de réparation ne termine pas un chantier à la place du bulldozer */
{const o=updRep;updRep=function(u){const d=u.order;
  if(d&&d.t==='rep'&&d.tg&&d.tg.k==='b'&&d.tg.prog<1){u.order=null;if(u.team===0)msg(EN8()?'Building site: send a bulldozer':'Chantier : envoyez un bulldozer')}
  return o.apply(this,arguments)}}

/* ---------- 3. IA : réparation par véhicule seulement ---------- */
aiRepair=function(){};
function camionsIA(tm){
  if(!G.ais[tm]||(G.elim&&G.elim[tm]))return;
  const cam=G.units.filter(u=>u.team===tm&&u.type==='rep'&&!u.dead);
  for(const u of cam){const d=u.order;if(d&&d.ia8&&G.t-d.ia8>75){if(d.tg)d.tg.ia8no=G.t+90;u.order=null;u.path=null}}   /* inaccessible ou trop long : au suivant */
  const ab=G.blds.filter(b=>b.team===tm&&b.prog>=1&&!b.dead&&!b.roof&&!b.city&&!NAVB.includes(b.type)&&b.hp<b.mhp*.97&&!(b.ia8no>G.t));
  if(!ab.length)return;
  if(!cam.length){const hq=aiHQs(tm).find(b=>b.q.length<3);
    if(hq&&!G.blds.some(b=>b.team===tm&&b.q&&b.q.some(q=>q.type==='rep'))&&G.cr[tm]>=UT.rep.cost+300){G.cr[tm]-=UT.rep.cost;hq.q.push({type:'rep',p:0})}
    return}
  const pris=new Set(cam.map(u=>u.order&&u.order.tg||u.rt).filter(Boolean));
  for(const u of cam){if(u.order||alive(u.rt))continue;
    let best=null,bd=1e12;for(const b of ab){const d=dist(b.x,b.y,u.x,u.y)*(.5+b.hp/b.mhp)*(pris.has(b)?3:1);if(d<bd){bd=d;best=b}}
    if(best){pris.add(best);u.order={t:'rep',tg:best,ia8:G.t};u.path=null;u.rp=0}}
}
{const o=aiTick;aiTick=function(tm){const r=o.apply(this,arguments);try{camionsIA(tm)}catch(e){ffErr('réparation IA',e)}return r}}
}
