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
/* ?osborne: a page to share that is only the show (owner, 29 Nov 2026: "add a link for legacy streetview so I can share just that. That
   link should just play the show on repeat at night"). Streets of America's street view at 7 pm on a December night, the clock held there,
   the dance playing over and over with no gap, and none of the site's controls. */
OSB.only=typeof HS14!=='undefined'&&HS14&&/[?&]osborne\b/.test(location.search);
function osbOnlyHold(){if(!OSB.only)return;OSB.userOn=true;if(OSB.loop0==null)OSB.loop0=performance.now()/1000;document.body.classList.add('osbOnly');
 if(typeof LIVE!=='undefined'&&LIVE.follow&&typeof liveUnfollow==='function')liveUnfollow();if(Math.abs(T-19*3600)>120)seek(19*3600);playing=false;if(typeof SV!=='undefined'&&!SV.on&&typeof setView==='function')setView(true)}
if(OSB.only){const go=()=>{osbOnlyHold();setInterval(osbOnlyHold,2000)};document.readyState==='complete'?setTimeout(go,1200):addEventListener('load',()=>setTimeout(go,1200))}
const osbLegacy=()=>typeof HS14!=='undefined'&&HS14&&!!(OSM.lands&&OSM.lands.soa);
function osbSeason(){if(OSB.userOn)return true;const m=/^\d{4}-(\d{2})-(\d{2})/.exec(dateStr||'');if(!m)return false;const md=+m[1]*100+ +m[2];return md>=1106||md<=104}
/* lit from dusk until the park closes (and ten minutes after, while the last guests walk out) */
function osbLit(){if(OSB.only)return osbLegacy();return osbLegacy()&&osbSeason()&&T>=OSB.dusk*3600&&(T<=HCLOSE*3600+600||OSB.extra!=null&&T<OSB.extra+OSB.D+60)}
/* dance start times: 6:00 pm, then every half hour while a whole show still fits before closing */
function osbTimes(){const o=[];for(let t=18*3600;t+OSB.D<=HCLOSE*3600;t+=1800)o.push(t);return o}
function osbClock(){if(!osbLit())return null;if(OSB.only)return OSB.loop0==null?null:(performance.now()/1000-OSB.loop0)%OSB.D;if(OSB.extra!=null&&T>=OSB.extra&&T<OSB.extra+OSB.D)return T-OSB.extra;for(const t0 of osbTimes())if(T>=t0&&T<t0+OSB.D)return T-t0;return null}
const osbTV=()=>osbClock()!==null;
/* Watch (Entertainment): jumps to the next dance, turning the display on outside the season if need be. Before dusk it jumps to 6:00 pm;
   after the last dance it starts one straight away */
function osbWatch(){if(!osbLegacy())return;OSB.userOn=true;if(typeof LIVE!=='undefined'&&LIVE.follow&&typeof liveUnfollow==='function')liveUnfollow();if(!AU.ready)auInit();
 let n=osbTimes().find(t=>t>T+15);if(n===undefined){OSB.extra=Math.max(T,OSB.dusk*3600);n=OSB.extra}else seek(n-15,n<T);
 if(typeof TV!=='undefined'&&TV.on)TVHOLD=n+OSB.D+30;speed=1;playing=true;if(typeof sync==='function')sync();
 if(SV.on)setView(false);follow=null;sel=null;const G=osbGeo();cam.x=cam.tx=G.c[0];cam.y=cam.ty=G.c[1]+5;cam.tm=Math.max(2.6,Math.min(cam.tm,3.6));cam.m=cam.tm;
 if(typeof closeSheet==='function')closeSheet();if(!OSB.a.ready)toast('Add audio/osborne.mp3 to hear the music');OSB.a.audio.play().then(()=>OSB.a.audio.pause()).catch(()=>{})}
const osbNext=()=>osbLegacy()&&osbSeason()?osbTimes().find(t=>t>T):undefined;
/* the display: bulbs along Streets of America's walkways, its buildings' rooflines, canopies across the streets, a tree and a globe */
function osbGeo(){if(OSB.geo)return OSB.geo;const L=OSM.lands.soa,c=polyC(L),bx=[1e9,1e9,-1e9,-1e9];for(const[x,y]of L){bx[0]=Math.min(bx[0],x);bx[1]=Math.min(bx[1],y);bx[2]=Math.max(bx[2],x);bx[3]=Math.max(bx[3],y)}
 const B=[],add=(x,y,h,g,ty)=>{if(B.length<9000)B.push([x,y,h,g,Math.abs((Math.sin(x*12.99+y*78.23)*43758.5)%1),B.length,ty])},line=(a,b,h0,h1,sag,g,step,ty)=>{const L_=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L_/step));
  for(let i=0;i<=n;i++){const f=i/n;add(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,h0+(h1-h0)*f-Math.sin(f*Math.PI)*sag,g,ty||0)}};
 /* the display filled the New York and San Francisco streets round Muppet*Vision, the Premiere Theater and the Honey, I Shrunk the Kids
    set, not the stunt show's arena beyond them */
 const K_=["Jim Henson's Muppet*Vision 3-D",'Premiere Theater','Honey, I Shrunk The Kids Movie Set Adventure'].map(n=>POS[n]&&POS[n].c).filter(Boolean),SC_=K_.length?[K_.reduce((a,q)=>a+q[0],0)/K_.length,K_.reduce((a,q)=>a+q[1],0)/K_.length]:c,RS=95;
 const inS=(x,y)=>ptIn(x,y,L)&&Math.hypot(x-SC_[0],y-SC_[1])<RS;
 /* walkways: two strands along each side at head height, and a sagging canopy strand over the middle */
 let k=0;for(const P of OSM.paths){if(!P.p||P.p.length<2)continue;for(let i=1;i<P.p.length;i++){const a=P.p[i-1],b=P.p[i];if(!inS((a[0]+b[0])/2,(a[1]+b[1])/2))continue;
  const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,nx=-dy/l*(P.w||3)*.6,ny=dx/l*(P.w||3)*.6,g=(k++)%6;
  line([a[0]+nx,a[1]+ny],[b[0]+nx,b[1]+ny],2.2,2.2,0,g,1.3,0);line([a[0]-nx,a[1]-ny],[b[0]-nx,b[1]-ny],2.2,2.2,0,(g+3)%6,1.3,0);
  if(l>8&&(P.w||3)>=3.5)for(let f=.5*9/l;f<1;f+=9/l){const p=[a[0]+dx*f,a[1]+dy*f];line([p[0]+nx*1.3,p[1]+ny*1.3],[p[0]-nx*1.3,p[1]-ny*1.3],5,5,1.6,(g+Math.round(f*6))%6,1.1,1)}}}
 /* buildings: the roofline and the corners */
 for(const q of OSM.buildings){const cc=polyC(q.p);if(!inS(cc[0],cc[1]))continue;const h=Math.min(14,(q.h||8)*.9),g=(k++)%6;
  for(let i=0;i<q.p.length;i++){const a=q.p[i],b=q.p[(i+1)%q.p.length];line(a,b,h,h,0,g,1.2,2);if(i%2===0)line(a,[a[0]+.01,a[1]],0,h,0,(g+2)%6,1.2,3)}}
 /* the tree (in the widest open spot near the middle) and the globe beside it */
 let best=[c[0],c[1]],bd=-1;for(let gx=SC_[0]-RS;gx<SC_[0]+RS;gx+=4)for(let gy=SC_[1]-RS;gy<SC_[1]+RS;gy+=4){if(!inS(gx,gy))continue;let dmin=1e9;for(const q of OSM.buildings){const cc=polyC(q.p);const d=Math.hypot(cc[0]-gx,cc[1]-gy);if(d<dmin)dmin=d}const sc=dmin-Math.hypot(gx-SC_[0],gy-SC_[1])*.15;if(sc>bd){bd=sc;best=[gx,gy]}}
 const tree=best,TH=22;for(let j=0;j<14;j++){const r=(1-j/14)*6.5,h=j/14*TH,n=Math.max(4,Math.round(r*3));for(let i=0;i<n;i++){const a=i/n*6.283+j*.7;B.push([tree[0]+Math.cos(a)*r,tree[1]+Math.sin(a)*r*.5,h,6,(i*.37+j*.11)%1,B.length,6,(a/6.283+j*.11)%1])}}
 const globe=[tree[0]+12,tree[1]+6],beams=[0,1,2].map(i=>{const a=i/3*6.283+.5;return[SC_[0]+Math.cos(a)*RS*.55,SC_[1]+Math.sin(a)*RS*.4]});
 const sb=[SC_[0]-RS,SC_[1]-RS,SC_[0]+RS,SC_[1]+RS];return OSB.geo={c:SC_,bx:sb,B,tree,globe,TH,inS,beams}}
/* the show's palettes, one per song */
const OSB_PAL=[['#ff3b3b','#3bff6a','#ffd24a','#4aa8ff','#ff7ad9','#ffffff'],['#ff2a2a','#ffffff','#ff2a2a','#2aff5a','#ffffff','#2aff5a'],['#6ab8ff','#ffffff','#a0d8ff','#3a7aff','#e8f4ff','#ffffff'],
 ['#ffcf4a','#ff9a3a','#fff2c0','#ffcf4a','#ffb84a','#ffffff'],['#c06aff','#ff6ad0','#6affff','#ffe14a','#6aff8a','#ff6a6a'],['#ff3b3b','#3bff6a','#ffd24a','#4aa8ff','#ff7ad9','#ffffff']];
const OSB_WARM=['#ffd9a0','#ff5a4a','#5aff7a','#ffe08a','#6ab0ff','#fff0d0','#7aff9a'];
const osbDig=(s,i)=>i>=0&&i<s.length?(s.charCodeAt(i)-48)/9:0;
/* the state of the lights at show second s: [env, song, beats since the start, seconds since the last beat] */
function osbState(s){const C=CHOREO_OSB,i=Math.floor(s*C.fps),env=osbDig(C.env,i);let lo=0,hi=C.beats.length;while(lo<hi){const m=(lo+hi)>>1;if(C.beats[m]<=s)lo=m+1;else hi=m}
 let song=0;for(let j=0;j<C.songs.length;j++)if(C.songs[j]<=s)song=j;return[env,song,lo,lo?s-C.beats[lo-1]:9,osbDig(C.bri,i)]}
function osbDraw(now,nf){if(!osbLit()||nf<.15)return;const G=osbGeo(),z=zf();
 if(G.c[0]<cam.x-cw/2/z-80||G.c[0]>cam.x+cw/2/z+80||G.c[1]<cam.y-ch/2/z-80||G.c[1]>cam.y+ch/2/z+80)return;
 const s=typeof CHOREO_OSB!=='undefined'?osbClock():null,t=now/1000,on=Math.min(1,(nf-.15)/.35);let env=0,song=0,bt=0,since=9,bri=0;
 if(s!==null)[env,song,bt,since,bri]=osbState(s);
 const pal=OSB_PAL[song%OSB_PAL.length],pat=song%4,flash=Math.exp(-since*5),sweep=(s||0)*.35%1,w=G.bx[2]-G.bx[0]||1;
 cx.save();cx.globalCompositeOperation='lighter';
 /* the glow over the whole street */
 {const r=Math.max(w,G.bx[3]-G.bx[1])*.75,gl=cx.createRadialGradient(G.c[0],G.c[1],2,G.c[0],G.c[1],r),a=on*(s!==null?.22+.35*env*(.5+.5*flash):.28);gl.addColorStop(0,`rgba(255,200,140,${a})`);gl.addColorStop(1,'rgba(255,200,140,0)');cx.fillStyle=gl;cx.fillRect(G.c[0]-r,G.c[1]-r,r*2,r*2)}
 if(z>.9){const sz=Math.max(.35,Math.min(.9,1.4/z));
  const hz=sz*3.2,N=G.B.length,heads=[0,1,2,3,4,5,6,7].map(k=>((t*(s!==null?60:30)+k*N/8)%N)),rw=s!==null?(s*.45)%1:0;
  for(const b of G.B){let a,col;const ty=b[6];
   if(s===null){a=.75+.25*Math.sin(t*2+b[4]*40);col=b[3]===6?OSB_WARM[(b[4]*7|0)%7]:OSB_WARM[(b[3]+((b[4]*3)|0))%7];
    if(ty===2)a=(((b[5]-t*10)%5+5)%5)<2?1:.35; /* the rooflines: marquee chasers running round the buildings */
    else if(ty===1)col=OSB_WARM[Math.floor(((b[5]*.04-t*.6)%7+7)%7)]; /* the canopies: slow waves of colour along them */
    else if(ty===6){const f=((b[2]/G.TH*2.5+b[7]-t*.35)%1+1)%1;a=f<.35?1:.4} /* the tree: a spiral of light climbing it */}
   else{const zone=b[3];
    if(pat===0)a=((zone+bt)%6<2?1:.3)*(.45+.55*env);
    else if(pat===1)a=.3+.7*Math.max(flash,.3)*(.4+.6*env);
    else if(pat===2){const ph=(b[0]-G.bx[0])/w,d=Math.abs(ph-sweep);a=(d<.15||d>.85?1:.3)*(.45+.55*env)}
    else a=(.25+.75*env)*((zone+bt)%2?1:.35);
    col=pal[(zone+(pat===3?bt:0))%6];if(b[3]===6)col=pal[(Math.floor(b[2]/3)+bt)%6];
    if(ty===1){const d=Math.hypot(b[0]-G.c[0],b[1]-G.c[1])/95,f=((d-rw)%1+1)%1;if(f<.12)a=Math.max(a,.6+.4*env)} /* rings of light rolling out over the canopies */
    else if(ty===6){const f=((b[2]/G.TH*2.5+b[7]-s*.8)%1+1)%1;if(f<.3)a=1}}
   if(ty===0||ty===2)for(const hd of heads){const d=((hd-b[5])%N+N)%N;if(d<16){a=Math.max(a,1-d/16);if(d<3)col='#ffffff';break}} /* comets racing along the strands */
   const y=b[1]-b[2];cx.fillStyle=col;cx.globalAlpha=Math.min(1,a*on)*.22;cx.fillRect(b[0]-hz/2,y-hz/2,hz,hz);cx.globalAlpha=Math.min(1,a*on);cx.fillRect(b[0]-sz/2,y-sz/2,sz,sz)}
  /* the globe: a ring of lights turning */
  const[gx,gy]=G.globe;for(let m=0;m<4;m++){const ph=t*.9+m*Math.PI/4,cw_=Math.cos(ph);for(let i=0;i<20;i++){const a=i/20*6.283,x=gx+Math.sin(a)*4.5*cw_,yy=gy-9-Math.cos(a)*4.5;
   cx.globalAlpha=on*(s===null?.55+.35*Math.abs(cw_):.35+.65*env);cx.fillStyle=s===null?(m%2?'#9fd4ff':'#ffe9a0'):pal[(i+m+bt)%6];cx.fillRect(x-sz/2,yy-sz/2,sz,sz)}} /* the globe turning */
  for(let i=0;i<24;i++){const a=i/24*6.283-t*1.4;cx.globalAlpha=on*.8;cx.fillStyle=i%3?'#ffd9a0':'#ff5a4a';cx.fillRect(gx+Math.cos(a)*5.5-sz/2,gy-9+Math.sin(a)*1.6-sz/2,sz,sz)} /* its ring, turning the other way */
  if(s!==null)for(let i=0;i<G.beams.length;i++){const[bx_,by_]=G.beams[i],ang=-Math.PI/2+Math.sin(t*.6+i*2.1)*.7,L=55,sp=.09,g2=cx.createLinearGradient(bx_,by_,bx_+Math.cos(ang)*L,by_+Math.sin(ang)*L);
   const cc=pal[(i*2+bt)%6];g2.addColorStop(0,cc);g2.addColorStop(1,'rgba(0,0,0,0)');cx.globalAlpha=on*(.12+.25*env);cx.fillStyle=g2;cx.beginPath();cx.moveTo(bx_,by_);
   cx.lineTo(bx_+Math.cos(ang-sp)*L,by_+Math.sin(ang-sp)*L);cx.lineTo(bx_+Math.cos(ang+sp)*L,by_+Math.sin(ang+sp)*L);cx.closePath();cx.fill()} /* searchlights sweeping the sky while the lights dance */
  cx.globalAlpha=on;cx.fillStyle='#fff6c8';cx.beginPath();cx.arc(G.tree[0],G.tree[1]-G.TH-1.2,1.1+(s!==null?flash*.8:0),0,7);cx.fill()} /* the tree's star */
 cx.restore();
 /* the snow: soap flakes falling through the street while the lights dance */
 if(s!==null){const k=Math.min(1,s/15,(OSB.D-s)/15),n=Math.round(380*k*(.5+.5*env)),sec=now/1000;cx.save();cx.fillStyle='rgba(255,255,255,.9)';
  for(let i=0;i<n;i++){const a=Math.abs((Math.sin(i*12.9898)*43758.5453)%1),b=Math.abs((Math.sin(i*78.233)*12345.678)%1),x=G.bx[0]+a*(G.bx[2]-G.bx[0])+Math.sin(sec*.7+i)*2,y=G.bx[1]+b*(G.bx[3]-G.bx[1]);
   if(!G.inS(x,y))continue;const hh=24-((sec*2.2+b*24+a*9)%24);cx.beginPath();cx.arc(x,y-hh,.35+a*.3,0,7);cx.fill()}cx.restore()}}
/* the soundtrack, in time with the dance while the map is near Streets of America */
function osbNear(){if(!osbLegacy())return 0;if(SV.on)return 1;const G=osbGeo();return Math.max(0,Math.min(1,prox(G.c[0],G.c[1],170)*1.8-.1))}
const osbPlaying=()=>!OSB.a.audio.paused;
function osbSync(){const A=OSB.a,a=A.audio,st=typeof CHOREO_OSB!=='undefined'&&osbLegacy()?osbClock():null,near=osbNear(),want=st!==null&&A.ready&&(playing||OSB.only)&&speed===1&&!FF&&near>.02&&st<a.duration-.5;
 if(!want){if(!a.paused)a.pause();return}setVol(a,(AU.mute?0:AU.v.master)*near);
 if(a.paused){a.currentTime=Math.max(0,st);a.play().catch(()=>{})}else syncTrack(A,a,a.currentTime-st,()=>{a.currentTime=Math.max(0,st)})}
/* ===== Streets of America street view (owner, 29 Nov 2026: "add a streetview for that like main street ... It should look like this and the
   lights should dance", with a photo): standing in the crowd on the New York street, looking down it. Both sides are brownstone and
   clapboard fronts covered edge to edge in lights (magenta, violet, gold, green, ice blue), their windows outlined; overhead the canopy of
   white and blue lights runs to the far end, where the green tree stands with its star; lit trees and a gold carousel hang from the
   canopy; a street lamp on the right; the crowd's heads in front. Between dances the lights twinkle and chase; during one they flash,
   sweep and change colour with the music (the same cues as the map) and snow falls. Legacy mode's street view (in place of Main Street). */
const OSV={geo:null};
function osvGeo(){if(OSV.geo)return OSV.geo;const r=seeded(1989),B=[];
 for(const side of[-1,1]){let z=2.5;let i=0;while(z<66){const L=5+r()*6,h=8+r()*7;B.push({side,z0:z,z1:Math.min(66,z+L),h,X:side*(5.6+r()*.5),c:i+(side>0?3:0),win:r()<.7,ww:1.8+r()*.8,wh:2.3+r()*.6});z+=L+.2;i++}}
 const P=[];for(let i=0;i<70;i++){const u=r();P.push({x:u,s:.75+r()*.55,d:r(),c:r()})}P.sort((a,b)=>a.s-b.s);
 return OSV.geo={B,P}}
const OSV_COL=['#ff3fb4','#b04aff','#ffc23a','#4aff8a','#3ad8ff','#ff5a5a','#ff7ad9','#7a8cff','#fff0c8'];
function osbStreet(rdt){const G=osvGeo(),t=performance.now()/1000,w=cw,h=ch,f=h*.95,hy=h*.5,EY=1.7,c=cx;
 const P=(X,Y,Z)=>[w/2+X*f/Z,hy-(Y-EY)*f/Z];
 const lit=osbLit()&&nf>.15,on=lit?Math.min(1,(nf-.15)/.35):0,s=lit&&typeof CHOREO_OSB!=='undefined'?osbClock():null;let env=0,song=0,bt=0,since=9;
 if(s!==null)[env,song,bt,since]=osbState(s);
 const pal=OSB_PAL[song%OSB_PAL.length],pat=song%4,flash=Math.exp(-since*5),day=1-Math.min(1,nf*1.4);
 c.setTransform(dpr,0,0,dpr,0,0);c.globalCompositeOperation='source-over';c.globalAlpha=1;
 /* sky and street */
 {const g=c.createLinearGradient(0,0,0,hy);g.addColorStop(0,`rgb(${8+120*day|0},${8+160*day|0},${20+210*day|0})`);g.addColorStop(1,`rgb(${20+170*day|0},${18+190*day|0},${40+200*day|0})`);c.fillStyle=g;c.fillRect(0,0,w,hy+2)}
 {const g=c.createLinearGradient(0,hy,0,h);g.addColorStop(0,`rgb(${30+110*day|0},${26+100*day|0},${36+90*day|0})`);g.addColorStop(1,`rgb(${14+90*day|0},${12+84*day|0},${20+76*day|0})`);c.fillStyle=g;c.fillRect(0,hy,w,h-hy)}
 /* the far end: a dark backdrop, then the fronts */
 {const a=P(-5.6,14,66),b=P(5.6,0,66);c.fillStyle=`rgb(${20+120*day|0},${18+100*day|0},${26+90*day|0})`;c.fillRect(a[0],a[1],b[0]-a[0],b[1]-a[1])}
 const dayW=['#c98f7a','#e6d2b0','#b8857a','#d9c7a0','#a8b8c0','#e0c0a8','#c0a890','#d8d0c0','#b89880'];
 for(const b of G.B){const q=[P(b.X,0,b.z0),P(b.X,b.h,b.z0),P(b.X,b.h,b.z1),P(b.X,0,b.z1)];c.fillStyle=day>.05?dayW[b.c%9]:'#0d0a14';c.globalAlpha=1;if(day>.05&&day<1)c.fillStyle=dayW[b.c%9];
  c.beginPath();c.moveTo(...q[0]);for(const p of q.slice(1))c.lineTo(...p);c.closePath();c.fill();if(day<1){c.globalAlpha=1-day;c.fillStyle='#0d0a14';c.fill();c.globalAlpha=1}
  /* the cornice */
  const a=P(b.X,b.h,b.z0),e=P(b.X,b.h,b.z1);c.strokeStyle=day>.3?'rgba(80,60,50,.6)':'rgba(0,0,0,.6)';c.lineWidth=Math.max(1,f/b.z0*.2);c.beginPath();c.moveTo(...a);c.lineTo(...e);c.stroke()}
 c.globalCompositeOperation='lighter';
 const dot=(x,y,r,col,a)=>{if(a<.02)return;c.fillStyle=col;c.globalAlpha=Math.min(1,a)*.22;c.fillRect(x-r*1.8,y-r*1.8,r*3.6,r*3.6);c.globalAlpha=Math.min(1,a);c.fillRect(x-r/2,y-r/2,r,r)};
 const zstep=z=>Math.max(.32,z*.028),SP=Math.max(5,Math.min(8,w/150)); /* bulbs about this many pixels apart, however near */
 if(on>0){
  /* the fronts: every light, in perspective; the windows dark with lit frames */
  for(let bi=0;bi<G.B.length;bi++){const b=G.B[bi];let base=OSV_COL[b.c%OSV_COL.length],frame=OSV_COL[(b.c+4)%OSV_COL.length];
   let A=1;if(s!==null){if(pat===0)A=((bi+bt)%3===0?1:.3)*(.45+.55*env);else if(pat===1)A=.3+.7*Math.max(flash,.25)*(.4+.6*env);else if(pat===3){base=pal[(bi+bt)%6];frame=pal[(bi+bt+3)%6];A=.4+.6*env}else A=.35+.4*env}
   {const q=[P(b.X,0,b.z0),P(b.X,b.h,b.z0),P(b.X,b.h,b.z1),P(b.X,0,b.z1)];c.globalAlpha=Math.min(1,A)*on*.16;c.fillStyle=base;c.beginPath();c.moveTo(...q[0]);for(const p of q.slice(1))c.lineTo(...p);c.closePath();c.fill()} /* the wash of colour the bulbs give the whole front */
   for(let z=b.z0;z<b.z1;z+=Math.max(.006,SP*z*z/(f*Math.abs(b.X)))){const sz=Math.max(1.1,Math.min(2.6,.03*f/z)),zl=z-b.z0,wf=s!==null&&pat===2?Math.max(0,1-Math.abs(z-(3+(s*14)%60))/4):0;
    for(let y=.4;y<b.h;y+=Math.max(.02,SP*z/f)){let col=base,a=A;
     if(b.win&&y>2.6&&y<b.h-.8){const u=zl%b.ww,v=(y-2.6)%b.wh;if(u>.45&&u<b.ww-.35&&v>.55&&v<b.wh-.35){const edge=Math.min(u-.45,b.ww-.35-u,v-.55,b.wh-.35-v);if(edge>.22)continue;col=frame;a*=1.1}}
     if(y>b.h-.6){col=frame}
     if(s===null)a*=.72+.28*Math.sin(t*2.2+z*3.1+y*5.3);
     a=Math.max(a,wf);const[x,yy]=P(b.X,y,z);dot(x,yy,sz,col,a*on)}}}
  /* the canopy: strands over the street from here to the far end */
  for(let X=-5.2;X<=5.21;X+=.3)for(let z=1.6;z<62;z+=Math.max(.01,SP*z*z/(f*4.8))){const Y=6.4+Math.cos(X/5.6*1.4)*.5;let col=((Math.round(X/.3)+Math.round(z*3))%5===0)?'#7ab8ff':'#e8f2ff',a=.55+.45*Math.sin(t*3+X*7+z*2.3);
   if(s!==null){const ring=((z/8-s*1.6)%1+1)%1;a=(.25+.75*env)*(ring<.22?1:.35)+flash*.4;if(pat===3||pat===0)col=ring<.22?pal[(Math.floor(z/8)+bt)%6]:col}
   const[x,y]=P(X,Y,z);if(y<-5)continue;dot(x,y,Math.max(1,Math.min(2.4,.03*f/z)),col,a*on)}
  /* the tree at the far end, and its star */
  for(let j=0;j<26;j++){const yy=j/26*8,r=(1-j/26)*2.6,n=Math.max(3,Math.round(r*7));for(let i=0;i<n;i++){const an=i/n*6.283+j*.5+t*.4,X=Math.cos(an)*r,z=46+Math.sin(an)*r*.6;if(Math.sin(an)<-.2)continue;
   const sp=((j/26*2.5+i/n-t*.35)%1+1)%1;let col='#5aff8a',a=sp<.3?1:.6;if(s!==null){col=sp<.3?pal[bt%6]:'#4aff7a';a=.5+.5*env}const[x,y]=P(X,yy,z);dot(x,y,1.6,col,a*on)}}
  {const[x,y]=P(0,8.5,46);c.globalAlpha=on;const g=c.createRadialGradient(x,y,0,x,y,14+flash*10);g.addColorStop(0,'rgba(255,250,210,1)');g.addColorStop(1,'rgba(255,240,180,0)');c.fillStyle=g;c.fillRect(x-30,y-30,60,60)}
  /* hanging pieces: white light trees, a turning gold carousel, a red ornament */
  for(const[X,Z,col]of[[1.4,11,'#e8fff4'],[-1.8,20,'#cfe8ff'],[2.2,30,'#fff2c8']]){for(let j=0;j<12;j++){const yy=6-j*.25,r=j/12*.9,n=Math.max(2,Math.round(r*10)+2);for(let i=0;i<n;i++){const an=i/n*6.283+t*.6;const[x,y]=P(X+Math.cos(an)*r,yy,Z+Math.sin(an)*r*.5);dot(x,y,Math.max(1,.04*f/Z),s!==null?pal[(i+bt)%6]:col,(s!==null?.4+.6*env:.85)*on)}}}
  {const X=-3,Z=8.5,Y=5.2;for(let ring=0;ring<2;ring++)for(let i=0;i<36;i++){const an=i/36*6.283+t*.5*(ring?-1:1);const[x,y]=P(X+Math.cos(an)*1.4,Y-ring*.9,Z+Math.sin(an)*.7);dot(x,y,Math.max(1,.045*f/Z),i%6===0?'#7ac8ff':'#ffc23a',(s!==null?.5+.5*env:.9)*on)}
   for(let i=0;i<6;i++){const an=i/6*6.283+t*.5;const[x,y]=P(X+Math.cos(an)*1.2,Y-.45+Math.sin(t*2+i)*.15,Z+Math.sin(an)*.6);dot(x,y,Math.max(2,.12*f/Z),'#9ad8ff',.8*on)}}
  {const X=2.8,Z=17,Y=5.4;for(let i=0;i<40;i++){const an=i/40*6.283,X2=X+Math.cos(an)*.7,Y2=Y+Math.sin(an)*.7;const[x,y]=P(X2,Y2,Z);dot(x,y,Math.max(1,.045*f/Z),s!==null?pal[(bt+1)%6]:'#ff4a5a',(s!==null?.4+.6*env:.85)*on)}}}
 if(on>0){c.globalCompositeOperation='lighter';const gl=c.createLinearGradient(0,hy,0,h),k=on*(s!==null?.25+.35*env:.3);gl.addColorStop(0,'rgba(0,0,0,0)');gl.addColorStop(.35,`rgba(200,90,220,${k*.5})`);gl.addColorStop(1,`rgba(120,90,255,${k*.35})`);c.globalAlpha=1;c.fillStyle=gl;c.fillRect(0,hy,w,h-hy)} /* the street lit by them */
 c.globalCompositeOperation='source-over';c.globalAlpha=1;
 /* the street lamp on the right */
 {const a=P(4.6,0,5),b=P(4.6,4.2,5);c.strokeStyle='#08070c';c.lineWidth=Math.max(2,f/5*.12);c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke();
  c.fillStyle='#08070c';c.beginPath();c.arc(b[0],b[1],f/5*.18,0,7);c.fill();if(nf>.2){c.globalCompositeOperation='lighter';const g=c.createRadialGradient(b[0],b[1],0,b[0],b[1],f/5*.6);g.addColorStop(0,'rgba(255,220,150,.9)');g.addColorStop(1,'rgba(255,220,150,0)');c.fillStyle=g;c.fillRect(b[0]-f/5*.6,b[1]-f/5*.6,f/5*1.2,f/5*1.2);c.globalCompositeOperation='source-over'}}
 /* snow */
 if(s!==null){const k=Math.min(1,s/15,(OSB.D-s)/15),n=Math.round(260*k*(.5+.5*env));c.fillStyle='rgba(255,255,255,.85)';
  for(let i=0;i<n;i++){const a=Math.abs((Math.sin(i*12.9898)*43758.5453)%1),b=Math.abs((Math.sin(i*78.233)*12345.678)%1),sp=.5+b,x=((a*w+Math.sin(t*.8+i)*14)%w+w)%w,y=((b*h+t*40*sp)%h),r=1+b*2.2;c.beginPath();c.arc(x,y,r,0,7);c.fill()}}
 /* the crowd */
 for(const p of G.P){const sc=p.s*h*.11,x=p.x*w,y=h-sc*(.55+p.d*.5)+Math.sin(t*1.3+p.d*9)*sc*.02;
  c.fillStyle=`rgb(${10+p.c*14+60*day|0},${8+p.c*10+50*day|0},${16+p.c*12+40*day|0})`;c.beginPath();c.ellipse(x,y+sc*1.15,sc*.95,sc*.7,0,Math.PI,0);c.lineTo(x+sc*.95,h+2);c.lineTo(x-sc*.95,h+2);c.fill();
  c.beginPath();c.arc(x,y,sc*.42,0,7);c.fill();
  if(on>0){c.strokeStyle=`rgba(${s!==null?'255,160,230':'255,200,160'},${.18*on})`;c.lineWidth=1.2;c.beginPath();c.arc(x,y,sc*.42,Math.PI*1.1,Math.PI*1.9);c.stroke()}}
 if(!osbLit()&&nf>.3){c.fillStyle='rgba(255,255,255,.75)';c.font='600 14px system-ui';c.textAlign='center';c.fillText(osbSeason()?'The lights come on at 5:45 pm':'The Osborne Lights are on from 6 November to 4 January',w/2,hy-f*.3)}}
