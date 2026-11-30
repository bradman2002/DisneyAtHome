/* ===== THE OSBORNE FAMILY SPECTACLE OF DANCING LIGHTS: legacy Hollywood Studios (owner, 29 Nov 2026: "I want the osborne lights in it
   and the shows that went with them with the fake snow") =====
   Only in legacy mode (HS14, the park as it was in December 2014) and only in the holiday season, 6 November to 4 January, like the
   real display. Millions of lights strung along Streets of America: along every walkway, on the buildings' rooflines, in canopies across
   the streets, round a tall tree and a spinning globe. They come on at dusk (5:45 pm) and stay lit until the park closes. On the hour
   and the half hour they dance: the whole display flashes, chases and sweeps in time with the owner's soundtrack (audio/osborne.mp3,
   never committed), using the cues in choreo-osborne.js (made by tools/osborne_from_audio.py), while soap "snow" falls over the street.
   A pure function of the clock, like the bird show (no EV event). */
const OSB={file:'audio/osborne.mp3',dusk:17.75,D:typeof CHOREO_OSB!=='undefined'?CHOREO_OSB.dur:727,geo:null,a:{audio:new Audio(),ready:false,src:'file',name:'audio/osborne.mp3'}};
if(typeof HS14!=='undefined'&&HS14){const A=OSB.a,a=A.audio;a.preload='auto';a.loop=false;a.addEventListener('canplay',()=>{A.ready=true});a.addEventListener('error',()=>{A.ready=false;A.src='none'});setTimeout(()=>loadTrack(a,OSB.file),0)}
const osbLegacy=()=>typeof HS14!=='undefined'&&HS14&&!!(OSM.lands&&OSM.lands.soa);
function osbSeason(){const m=/^\d{4}-(\d{2})-(\d{2})/.exec(dateStr||'');if(!m)return false;const md=+m[1]*100+ +m[2];return md>=1106||md<=104}
/* lit from dusk until the park closes (and ten minutes after, while the last guests walk out) */
function osbLit(){return osbLegacy()&&osbSeason()&&T>=OSB.dusk*3600&&T<=HCLOSE*3600+600}
/* dance start times: 6:00 pm, then every half hour while a whole show still fits before closing */
function osbTimes(){const o=[];for(let t=18*3600;t+OSB.D<=HCLOSE*3600;t+=1800)o.push(t);return o}
function osbClock(){if(!osbLit())return null;for(const t0 of osbTimes())if(T>=t0&&T<t0+OSB.D)return T-t0;return null}
const osbTV=()=>osbClock()!==null;
const osbNext=()=>osbLegacy()&&osbSeason()?osbTimes().find(t=>t>T):undefined;
/* the display: bulbs along Streets of America's walkways, its buildings' rooflines, canopies across the streets, a tree and a globe */
function osbGeo(){if(OSB.geo)return OSB.geo;const L=OSM.lands.soa,c=polyC(L),bx=[1e9,1e9,-1e9,-1e9];for(const[x,y]of L){bx[0]=Math.min(bx[0],x);bx[1]=Math.min(bx[1],y);bx[2]=Math.max(bx[2],x);bx[3]=Math.max(bx[3],y)}
 const B=[],add=(x,y,h,g)=>{if(B.length<9000)B.push([x,y,h,g,(Math.sin(x*12.99+y*78.23)*43758.5)%1])},line=(a,b,h0,h1,sag,g,step)=>{const L_=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L_/step));
  for(let i=0;i<=n;i++){const f=i/n;add(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,h0+(h1-h0)*f-Math.sin(f*Math.PI)*sag,g)}};
 /* the display filled the New York and San Francisco streets round Muppet*Vision, the Premiere Theater and the Honey, I Shrunk the Kids
    set, not the stunt show's arena beyond them */
 const K_=["Jim Henson's Muppet*Vision 3-D",'Premiere Theater','Honey, I Shrunk The Kids Movie Set Adventure'].map(n=>POS[n]&&POS[n].c).filter(Boolean),SC_=K_.length?[K_.reduce((a,q)=>a+q[0],0)/K_.length,K_.reduce((a,q)=>a+q[1],0)/K_.length]:c,RS=95;
 const inS=(x,y)=>ptIn(x,y,L)&&Math.hypot(x-SC_[0],y-SC_[1])<RS;
 /* walkways: two strands along each side at head height, and a sagging canopy strand over the middle */
 let k=0;for(const P of OSM.paths){if(!P.p||P.p.length<2)continue;for(let i=1;i<P.p.length;i++){const a=P.p[i-1],b=P.p[i];if(!inS((a[0]+b[0])/2,(a[1]+b[1])/2))continue;
  const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,nx=-dy/l*(P.w||3)*.6,ny=dx/l*(P.w||3)*.6,g=(k++)%6;
  line([a[0]+nx,a[1]+ny],[b[0]+nx,b[1]+ny],2.2,2.2,0,g,1.3);line([a[0]-nx,a[1]-ny],[b[0]-nx,b[1]-ny],2.2,2.2,0,(g+3)%6,1.3);
  if(l>8&&(P.w||3)>=3.5)for(let f=.5*9/l;f<1;f+=9/l){const p=[a[0]+dx*f,a[1]+dy*f];line([p[0]+nx*1.3,p[1]+ny*1.3],[p[0]-nx*1.3,p[1]-ny*1.3],5,5,1.6,(g+Math.round(f*6))%6,1.1)}}}
 /* buildings: the roofline and the corners */
 for(const q of OSM.buildings){const cc=polyC(q.p);if(!inS(cc[0],cc[1]))continue;const h=Math.min(14,(q.h||8)*.9),g=(k++)%6;
  for(let i=0;i<q.p.length;i++){const a=q.p[i],b=q.p[(i+1)%q.p.length];line(a,b,h,h,0,g,1.2);if(i%2===0)line(a,a,0,h,0,(g+2)%6,1.2)}}
 /* the tree (in the widest open spot near the middle) and the globe beside it */
 let best=[c[0],c[1]],bd=-1;for(let gx=SC_[0]-RS;gx<SC_[0]+RS;gx+=4)for(let gy=SC_[1]-RS;gy<SC_[1]+RS;gy+=4){if(!inS(gx,gy))continue;let dmin=1e9;for(const q of OSM.buildings){const cc=polyC(q.p);const d=Math.hypot(cc[0]-gx,cc[1]-gy);if(d<dmin)dmin=d}const sc=dmin-Math.hypot(gx-SC_[0],gy-SC_[1])*.15;if(sc>bd){bd=sc;best=[gx,gy]}}
 const tree=best,TH=22;for(let j=0;j<14;j++){const r=(1-j/14)*6.5,h=j/14*TH,n=Math.max(4,Math.round(r*3));for(let i=0;i<n;i++){const a=i/n*6.283+j*.7;B.push([tree[0]+Math.cos(a)*r,tree[1]+Math.sin(a)*r*.5,h,6,(i*.37+j*.11)%1])}}
 const globe=[tree[0]+12,tree[1]+6];
 const sb=[SC_[0]-RS,SC_[1]-RS,SC_[0]+RS,SC_[1]+RS];return OSB.geo={c:SC_,bx:sb,B,tree,globe,TH,inS}}
/* the show's palettes, one per song */
const OSB_PAL=[['#ff3b3b','#3bff6a','#ffd24a','#4aa8ff','#ff7ad9','#ffffff'],['#ff2a2a','#ffffff','#ff2a2a','#2aff5a','#ffffff','#2aff5a'],['#6ab8ff','#ffffff','#a0d8ff','#3a7aff','#e8f4ff','#ffffff'],
 ['#ffcf4a','#ff9a3a','#fff2c0','#ffcf4a','#ffb84a','#ffffff'],['#c06aff','#ff6ad0','#6affff','#ffe14a','#6aff8a','#ff6a6a'],['#ff3b3b','#3bff6a','#ffd24a','#4aa8ff','#ff7ad9','#ffffff']];
const OSB_WARM=['#ffd9a0','#ff5a4a','#5aff7a','#ffe08a','#6ab0ff','#fff0d0','#7aff9a'];
const osbDig=(s,i)=>i>=0&&i<s.length?(s.charCodeAt(i)-48)/9:0;
/* the state of the lights at show second s: [env, song, beats since the start, seconds since the last beat] */
function osbState(s){const C=CHOREO_OSB,i=Math.floor(s*C.fps),env=osbDig(C.env,i);let lo=0,hi=C.beats.length;while(lo<hi){const m=(lo+hi)>>1;if(C.beats[m]<=s)lo=m+1;else hi=m}
 let song=0;for(let j=0;j<C.songs.length;j++)if(C.songs[j]<=s)song=j;return[env,song,lo,lo?s-C.beats[lo-1]:9,osbDig(C.bri,i)]}
function osbDraw(now,nf){if(SV.on||!osbLit()||nf<.15)return;const G=osbGeo(),z=zf();
 if(G.c[0]<cam.x-cw/2/z-80||G.c[0]>cam.x+cw/2/z+80||G.c[1]<cam.y-ch/2/z-80||G.c[1]>cam.y+ch/2/z+80)return;
 const s=typeof CHOREO_OSB!=='undefined'?osbClock():null,t=now/1000,on=Math.min(1,(nf-.15)/.35);let env=0,song=0,bt=0,since=9,bri=0;
 if(s!==null)[env,song,bt,since,bri]=osbState(s);
 const pal=OSB_PAL[song%OSB_PAL.length],pat=song%4,flash=Math.exp(-since*5),sweep=(s||0)*.35%1,w=G.bx[2]-G.bx[0]||1;
 cx.save();cx.globalCompositeOperation='lighter';
 /* the glow over the whole street */
 {const r=Math.max(w,G.bx[3]-G.bx[1])*.75,gl=cx.createRadialGradient(G.c[0],G.c[1],2,G.c[0],G.c[1],r),a=on*(s!==null?.22+.35*env*(.5+.5*flash):.28);gl.addColorStop(0,`rgba(255,200,140,${a})`);gl.addColorStop(1,'rgba(255,200,140,0)');cx.fillStyle=gl;cx.fillRect(G.c[0]-r,G.c[1]-r,r*2,r*2)}
 if(z>.9){const sz=Math.max(.35,Math.min(.9,1.4/z));
  const hz=sz*3.2;for(const b of G.B){let a,col;
   if(s===null){a=.75+.25*Math.sin(t*2+b[4]*40);col=b[3]===6?OSB_WARM[(b[4]*7|0)%7]:OSB_WARM[(b[3]+((b[4]*3)|0))%7]}
   else{const zone=b[3];
    if(pat===0)a=((zone+bt)%6<2?1:.3)*(.45+.55*env);
    else if(pat===1)a=.3+.7*Math.max(flash,.3)*(.4+.6*env);
    else if(pat===2){const ph=(b[0]-G.bx[0])/w,d=Math.abs(ph-sweep);a=(d<.15||d>.85?1:.3)*(.45+.55*env)}
    else a=(.25+.75*env)*((zone+bt)%2?1:.35);
    col=pal[(zone+(pat===3?bt:0))%6];if(b[3]===6)col=pal[(Math.floor(b[2]/3)+bt)%6]}
   const y=b[1]-b[2];cx.fillStyle=col;cx.globalAlpha=Math.min(1,a*on)*.22;cx.fillRect(b[0]-hz/2,y-hz/2,hz,hz);cx.globalAlpha=Math.min(1,a*on);cx.fillRect(b[0]-sz/2,y-sz/2,sz,sz)}
  /* the globe: a ring of lights turning */
  const[gx,gy]=G.globe;for(let i=0;i<24;i++){const a=i/24*6.283+t*.8,x=gx+Math.cos(a)*4,yy=gy-8+Math.sin(i/24*6.283*2)*4;cx.globalAlpha=on*(s===null?.8:.4+.6*env);cx.fillStyle=s===null?'#9fd4ff':pal[i%6];cx.fillRect(x-sz/2,yy-sz/2,sz,sz)}
  cx.globalAlpha=on;cx.fillStyle='#fff6c8';cx.beginPath();cx.arc(G.tree[0],G.tree[1]-G.TH-1.2,1.1+(s!==null?flash*.8:0),0,7);cx.fill()} /* the tree's star */
 cx.restore();
 /* the snow: soap flakes falling through the street while the lights dance */
 if(s!==null){const k=Math.min(1,s/15,(OSB.D-s)/15),n=Math.round(380*k*(.5+.5*env)),sec=now/1000;cx.save();cx.fillStyle='rgba(255,255,255,.9)';
  for(let i=0;i<n;i++){const a=Math.abs((Math.sin(i*12.9898)*43758.5453)%1),b=Math.abs((Math.sin(i*78.233)*12345.678)%1),x=G.bx[0]+a*(G.bx[2]-G.bx[0])+Math.sin(sec*.7+i)*2,y=G.bx[1]+b*(G.bx[3]-G.bx[1]);
   if(!G.inS(x,y))continue;const hh=24-((sec*2.2+b*24+a*9)%24);cx.beginPath();cx.arc(x,y-hh,.35+a*.3,0,7);cx.fill()}cx.restore()}}
/* the soundtrack, in time with the dance while the map is near Streets of America */
function osbNear(){if(SV.on||!osbLegacy())return 0;const G=osbGeo();return Math.max(0,Math.min(1,prox(G.c[0],G.c[1],170)*1.8-.1))}
const osbPlaying=()=>!OSB.a.audio.paused;
function osbSync(){const A=OSB.a,a=A.audio,st=typeof CHOREO_OSB!=='undefined'&&osbLegacy()?osbClock():null,near=osbNear(),want=st!==null&&A.ready&&playing&&speed===1&&!FF&&near>.02&&st<a.duration-.5;
 if(!want){if(!a.paused)a.pause();return}setVol(a,(AU.mute?0:AU.v.master)*near);
 if(a.paused){a.currentTime=Math.max(0,st);a.play().catch(()=>{})}else syncTrack(A,a,a.currentTime-st,()=>{a.currentTime=Math.max(0,st)})}
