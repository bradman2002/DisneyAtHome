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
   the dance playing over and over with no gap; it opens on the map centred on the lights, with only the Map / Streets of America switch. */
OSB.only=typeof HS14!=='undefined'&&HS14&&/[?&]osborne\b/.test(location.search);
function osbOnlyHold(){if(!OSB.only)return;OSB.userOn=true;if(OSB.loop0==null)OSB.loop0=performance.now()/1000;document.body.classList.add('osbOnly');
 if(typeof LIVE!=='undefined'&&LIVE.follow&&typeof liveUnfollow==='function')liveUnfollow();if(Math.abs(T-19*3600)>120)T=19*3600;playing=false;
 /* framed to fit every light on any screen (owner: on a phone the fixed zoom cut some of the lights off), with room at the top for the
    Map / Streets of America switch; framed again when the screen changes size (turning the phone, Safari's bars) */
 const frame=()=>{const G=osbGeo();if(!OSB.lb){const b=[1e9,1e9,-1e9,-1e9];for(const p of G.B){b[0]=Math.min(b[0],p[0]);b[1]=Math.min(b[1],p[1]);b[2]=Math.max(b[2],p[0]);b[3]=Math.max(b[3],p[1])}OSB.lb=b}
  const b=OSB.lb,pad=10,top=54,z=Math.min(cw/(b[2]-b[0]+pad*2),(ch-top)/(b[3]-b[1]+pad*2));follow=null;cam.tm=Math.max(1.2,Math.min(4.2,z/baseZ()));
  const zz=baseZ()*cam.tm;cam.tx=(b[0]+b[2])/2;cam.ty=(b[1]+b[3])/2-top/2/zz;OSB.fitW=cw;OSB.fitH=ch};
 if(!OSB.framed&&typeof cam!=='undefined'){OSB.framed=true;if(typeof SV!=='undefined'&&SV.on)setView(false);frame();cam.x=cam.tx;cam.y=cam.ty;cam.m=cam.tm}
 else if(OSB.framed&&(OSB.fitW!==cw||OSB.fitH!==ch)){frame();if(SV.on){cam.x=cam.tx;cam.y=cam.ty;cam.m=cam.tm}}
 /* it switches between the map and the street view by itself every 20 to 30 seconds (owner, 29 Nov 2026); a tap on Map / Streets of
    America holds that view for half a minute */
 const now=performance.now();if(OSB.swAt==null)OSB.swAt=now+25000;
 if(now>OSB.swAt&&!OSB.fading)osbAutoSwitch();
 /* in the street view the map's sharp pictures aren't used: let them go (about 70 MB), so a phone doesn't run short of graphics memory
    there (owner's phone: the street picture broke up 15 s before the switch); back on the map they are painted again, one at a time */
 if(typeof SV!=='undefined'&&SV.on&&typeof dropDetail==='function'){let n=0;for(const d of[...MAP.detail])if(d.base){dropDetail(d);n++}
  for(const d of MAP.tiles||[])if(d.base){for(const k of['base','glow'])if(d[k]){d[k].width=d[k].height=0;d[k]=null}n++}if(n)OSB.freed=(OSB.freed||0)+n}}
/* if iOS takes the canvas away (short of memory), say so in the &debug read-out */
if(OSB.only){{const c=document.getElementById('cv');if(c){
  c.addEventListener('contextlost',()=>OSB.errs.push('canvas lost '+(SV&&SV.on?'(street)':'(map)')));c.addEventListener('contextrestored',()=>OSB.errs.push('canvas back'))}}
 addEventListener('pagehide',()=>{try{sessionStorage.removeItem('osbSw')}catch(e){}})} /* a normal reload or leaving is not a crash */
/* The automatic switch does just what a tap on Map / Streets of America does (owner: the manual switch always worked, the automatic one
   broke on phones), under a short fade through black. Going back to the map the canvas is made afresh, as when Safari's bars move after
   a tap. (No warm-up of every map picture any more: pulling them all back at once is what a phone could not take.) If the page is reloaded
   while the map comes back (iOS throws a tab out when it runs short of memory), the next load notices and stays put on the map. */
let OSB_SAFE=false;try{if(OSB.only&&sessionStorage.getItem('osbSw')){OSB_SAFE=true;sessionStorage.removeItem('osbSw')}}catch(e){}
function osbAutoSwitch(){if(OSB_SAFE&&!SV.on){OSB.swAt=Infinity;return}OSB.fading=true;const toMap=SV.on;let f=document.getElementById('osbFade');
 if(!f){f=document.createElement('div');f.id='osbFade';f.style.cssText='position:fixed;inset:0;background:#05040a;opacity:0;transition:opacity .4s ease;pointer-events:none;z-index:6';document.body.appendChild(f)}
 void f.offsetWidth;f.style.opacity='1'; /* straight away, not on the next frame: a late frame could otherwise leave it black */
 setTimeout(()=>{if(toMap){try{sessionStorage.setItem('osbSw','1');setTimeout(()=>{try{sessionStorage.removeItem('osbSw')}catch(e){}},8000)}catch(e){}}
  const btn=document.getElementById(toMap?'vMap':'vStreet');if(btn)btn.click();else setView(!toMap);
  if(toMap&&typeof resize==='function'){try{stableW=0;resize()}catch(e){}}
  setTimeout(()=>{f.style.opacity='0';OSB.fading=false;OSB.swAt=performance.now()+20000+Math.random()*10000},250)},450)}
/* full screen: browsers allow it only after a tap or key, so the first one anywhere on the page goes full screen (and starts the sound);
   the full-screen button stays for coming back to it */
if(OSB.only){const fs1=()=>{removeEventListener('pointerdown',fs1,true);removeEventListener('keydown',fs1,true);if(typeof toggleFS==='function'&&!document.body.classList.contains('fs'))toggleFS()};
 addEventListener('pointerdown',fs1,true);addEventListener('keydown',fs1,true);
 addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#views'))OSB.swAt=performance.now()+30000},true)} /* opens on the map, centred on the lights (owner: "let the export for the osborne lights be the map by default"); the Map / Streets of America switch stays for the street view */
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
 {const k=s!==null?Math.min(1,s/15,(OSB.D-s)/15):0,n=Math.round(220*on+320*k*(.5+.5*env)),sec=now/1000; /* the soap snow on the map too: light all evening, thick during a dance */cx.save();cx.fillStyle='rgba(255,255,255,.9)';
  for(let i=0;i<n;i++){const a=Math.abs((Math.sin(i*12.9898)*43758.5453)%1),b=Math.abs((Math.sin(i*78.233)*12345.678)%1),x=G.bx[0]+a*(G.bx[2]-G.bx[0])+Math.sin(sec*.7+i)*2,y=G.bx[1]+b*(G.bx[3]-G.bx[1]);
   if(!G.inS(x,y))continue;const hh=24-((sec*2.2+b*24+a*9)%24);cx.beginPath();cx.arc(x,y-hh,.6+a*.55,0,7);cx.fill()}cx.restore()}}
/* the soundtrack, in time with the dance while the map is near Streets of America */
function osbNear(){if(!osbLegacy())return 0;if(SV.on)return 1;const G=osbGeo();return Math.max(0,Math.min(1,prox(G.c[0],G.c[1],170)*1.8-.1))}
const osbPlaying=()=>!OSB.a.audio.paused;
/* ?osborne, every frame: the clock stays at 7 pm and stopped whatever else happens (a phone was reaching daytime on the switch back to
   the map), and with &debug a read-out of the state and any error, for a screenshot */
OSB.dbg=OSB.only&&/[?&]debug\b/.test(location.search);OSB.errs=[];
if(OSB.only)addEventListener('error',e=>{OSB.errs.push((e.message||'error')+' @'+String(e.filename||'').split('/').pop()+':'+e.lineno);if(OSB.errs.length>4)OSB.errs.shift()});
function osbHoldFrame(){if(!OSB.only)return;if(!OSB.fading){const f_=document.getElementById('osbFade');if(f_&&f_.style.opacity!=='0')f_.style.opacity='0'}if(!OSB.noSeek){OSB.noSeek=true;seek=function(){};seekLater=function(){}} /* nothing may jump the clock here */if(T!==68400)T=68400;playing=false;if(speed!==1)speed=1;if(typeof TV!=='undefined'&&TV.on&&typeof tvStop==='function')tvStop();
 if(OSB.dbg){let el=document.getElementById('osbDbg');if(!el){el=document.createElement('pre');el.id='osbDbg';el.style.cssText='position:fixed;left:6px;bottom:6px;z-index:99;margin:0;padding:6px 8px;background:rgba(0,0,0,.7);color:#9f9;font:11px/1.35 ui-monospace,monospace;pointer-events:none;max-width:94vw;white-space:pre-wrap';document.body.appendChild(el)}
  const now=performance.now();OSB.fc=(OSB.fc||0)+1;if(!OSB.fa||now-OSB.fa>1000){OSB.fps=OSB.fc;OSB.fc=0;OSB.fa=now}
  el.textContent=`T ${fmt(T)}  nf ${nf.toFixed(2)}  ${SV.on?'street':'map'}  fps ${OSB.fps||0}\nplaying ${playing} speed ${speed} live ${typeof LIVE!=='undefined'&&LIVE.follow} bg ${!!BGSEEK}\ncam ${cam.x|0},${cam.y|0} z${cam.m.toFixed(2)}  ${cw}x${ch}@${dpr}  next ${OSB.swAt===Infinity?"off (recovered)":OSB.swAt?Math.round((OSB.swAt-now)/1000)+"s":"-"}  freed ${OSB.freed||0}\n${OSB.errs.join('\n')}`}}
/* ?osborne: start the music the moment the browser allows it. A browser that allows autoplay for the site plays it on load; one that
   blocks it is asked again every 2 s (not every frame), and the first tap or key press starts it inside the gesture, which every browser allows */
function osbTry(a,st){const now=performance.now();if(OSB.trying||now<(OSB.tryAt||0))return;OSB.trying=true;a.currentTime=Math.max(0,st);
 const p=a.play();const done=ok=>{OSB.trying=false;if(!ok)OSB.tryAt=performance.now()+2000;if(typeof soundHint==='function')soundHint()};if(p&&p.then)p.then(()=>done(true),()=>done(false));else done(true)}
if(OSB.only){const go=()=>{const a=OSB.a&&OSB.a.audio;if(!a||!a.paused||!OSB.a.ready)return;const st=typeof CHOREO_OSB!=='undefined'?osbClock():null;
  if(st!==null&&st<a.duration-.5){a.currentTime=Math.max(0,st);a.play().then(()=>{if(typeof soundHint==='function')soundHint()},()=>{})}};
 for(const e of['pointerdown','touchend','keydown','click'])addEventListener(e,go,true)}
function osbSync(){osbHoldFrame();const A=OSB.a,a=A.audio,st=typeof CHOREO_OSB!=='undefined'&&osbLegacy()?osbClock():null,near=osbNear(),want=st!==null&&A.ready&&(playing||OSB.only)&&speed===1&&!FF&&near>.02&&st<a.duration-.5;
 if(!want){if(!a.paused)a.pause();return}setVol(a,(AU.mute?0:AU.v.master)*near);
 if(a.paused){if(!OSB.only){a.currentTime=Math.max(0,st);a.play().catch(()=>{})}else osbTry(a,st)}else if(OSB.only){if(Math.abs(a.currentTime-st)>.6)a.currentTime=Math.max(0,st)} /* ?osborne: the music follows the looping show and never moves the park clock (syncTrack would seek the clock to catch up) */
 else syncTrack(A,a,a.currentTime-st,()=>{a.currentTime=Math.max(0,st)})}
/* ===== Streets of America street view (owner, 29 Nov 2026: "add a streetview for that like main street ... It should look like this and the
   lights should dance", then "the stuff that should be on the roofs and like on the side. There should be people walking on the street ...
   It should feel just like main street, alive"). Built like the Main Street view: real facades in perspective (New York brownstones,
   a theatre and shops on the left; San Francisco Victorians with bay windows on the right), water towers on the roofs, fire escapes,
   awnings and street lamps, the park's own guests walking the street (from the simulation, mapped from Streets of America on the map)
   plus the evening crowd strolling and stopping to look up. In the season after dark the Osborne Lights cover the fronts, outline the
   cornices and windows, stand on the roofs (lit trees, angels, stars, reindeer) and hang on the walls (wreaths, candy canes, snowflakes);
   the canopy runs overhead to the tree at the end. Between dances they twinkle and chase; during one they flash, sweep and change
   colour with the music and snow falls. Drag to look around, as on Main Street. Legacy mode's street view (in place of Main Street). */
const OSV={geo:null,HW:7.5,EY:2.6,Z0:6,Z1:96};
/* [sign, length m, height m, storeys, wall, trim, awning, roof, extras] */
const OSV_L=[['GROCERY',9,11,3,'#9a4a3a','#e9dcc0','#2a6a3d','flat',{esc:1}],['NEW YORK STREET',12,15,4,'#7a5a4a','#d8c8a8','#8a2a2a','flat',{tank:1,esc:1}],['THEATER',14,13,3,'#c9b89a','#7a2a2a','#c8323a','flat',{marquee:1}],
 ['DELI',8,10,3,'#a85a42','#f0e6d0','#2f4f7a','flat',{esc:1}],['HOTEL',13,17,5,'#8a6450','#e2d4b8','#5a3a6a','flat',{tank:1}],['BAKERY',9,11,3,'#b8704f','#f3ead3','#c87a2a','flat',{esc:1}],
 ['TAILOR',10,12,3,'#6f5a4a','#d8c8a8','#2a6a3d','flat',{}],['MAMA MELROSE’S',14,13,3,'#c96a4a','#f3ead3','#2a6a3d','flat',{tank:1}]];
const OSV_R=[['CABLE CAR',10,12,3,'#e8c8d0','#ffffff','#7a3f8c','gable',{bay:1}],['ANTIQUES',9,11,3,'#bcd6c8','#ffffff','#2d8a8a','gable',{bay:1}],['PRINT SHOP',11,13,3,'#f3e2a8','#ffffff','#c87a2a','gable',{bay:1}],
 ['GALLERY',9,11,3,'#c8d0ea','#ffffff','#1f4f9a','gable',{bay:1}],['FLOWERS',10,12,3,'#f0c8b8','#ffffff','#c8323a','gable',{bay:1}],['PIZZA PLANET',13,10,2,'#d0d8e8','#2f4f6f','#3a5ac8','flat',{marquee:1}],
 ['CAFE',9,11,3,'#e8dcc0','#ffffff','#2a6a3d','gable',{bay:1}],['BOOKS',11,12,3,'#d8b8d8','#ffffff','#7a3f8c','gable',{bay:1}]];
function osvGeo(){if(OSV.geo)return OSV.geo;const B=[],r=seeded(2014);
 for(const[side,L]of[[-1,OSV_L],[1,OSV_R]]){let z=OSV.Z0,i=0;while(z<OSV.Z1){const[sign,len,h,st,wall,trim,awn,roof,x]=L[i%L.length];B.push({side,z0:z,z1:Math.min(OSV.Z1,z+len),h:h*(.92+r()*.16),st,wall,trim,awn,roof,sign,i,...x,deco:Math.floor(r()*4)});z+=len;i++}}
 /* where the street runs on the map: the main direction of Streets of America's walkways, for placing the park's guests on it */
 const G=osbGeo();let sxx=0,sxy=0,syy=0;for(const P of OSM.paths){if(!P.p)continue;for(let i=1;i<P.p.length;i++){const a=P.p[i-1],b=P.p[i];if(!G.inS((a[0]+b[0])/2,(a[1]+b[1])/2))continue;const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;sxx+=dx*dx/l;sxy+=dx*dy/l;syy+=dy*dy/l}}
 const an=.5*Math.atan2(2*sxy,sxx-syy),ax=[Math.cos(an),Math.sin(an)];
 const W=[];for(let i=0;i<110;i++)W.push({x:(r()-.5)*2*(OSV.HW-1.2),z0:r()*90,v:r()<.22?0:(.7+r()*.7)*(r()<.5?-1:1),c:Math.floor(r()*6),sk:Math.floor(r()*5),hr:Math.floor(r()*5),n:1+(r()<.35?1:0)+(r()<.15?1:0),ph:r()*9});
 return OSV.geo={B,ax,W}}
const OSV_COL=['#ff3fb4','#b04aff','#ffc23a','#4aff8a','#3ad8ff','#ff5a5a','#ff7ad9','#7a8cff','#fff0c8'];
const osvMix=(a,b,t)=>{const pa=parseInt(a.slice(1),16),pb=parseInt(b.slice(1),16),m=k=>Math.round(((pa>>k)&255)+(((pb>>k)&255)-((pa>>k)&255))*t);return'#'+((1<<24)+(m(16)<<16)+(m(8)<<8)+m(0)).toString(16).slice(1)}; /* like mixC, but hex in and out so it can be mixed again */
function osbStreet(rdt){if(typeof svLayout==='function'&&(!SV.f||SV.dirty&&!SV.hy))svLayout();const G=osvGeo(),t=performance.now()/1000,w=cw,h=ch,por=ch>cw*1.05,f=por?Math.min(SV.f*.48,cw*1.15):SV.f*.48,hy=por?ch*.6:SV.hy+ch*.2,EY=OSV.EY,HW=OSV.HW,c=cx;
 const P=(X,Y,Z)=>[w/2+(X-SV.pan*.5)*f/Z,hy-(Y-EY)*f/Z];
 const lit=osbLit()&&nf>.15,on=lit?Math.min(1,(nf-.15)/.35):0,s=lit&&typeof CHOREO_OSB!=='undefined'?osbClock():null;let env=0,song=0,bt=0,since=9;
 if(s!==null)[env,song,bt,since]=osbState(s);
 const pal=OSB_PAL[song%OSB_PAL.length],pat=song%4,flash=Math.exp(-since*5),day=1-Math.min(1,nf*1.25),dk=Math.min(.8,nf*.75);
 const shadeC=col=>osvMix(col,'#120f22',dk);
 c.setTransform(dpr,0,0,dpr,0,0);c.globalCompositeOperation='source-over';c.globalAlpha=1;
 /* sky and street */
 {const g=c.createLinearGradient(0,0,0,hy);g.addColorStop(0,`rgb(${10+110*day|0},${10+150*day|0},${26+200*day|0})`);g.addColorStop(1,`rgb(${28+180*day|0},${24+190*day|0},${48+190*day|0})`);c.fillStyle=g;c.fillRect(0,0,w,hy+2)}
 {const a=P(-HW,0,OSV.Z1),b=P(HW,0,OSV.Z1);c.fillStyle=shadeC('#9a948a');c.fillRect(0,a[1],w,h-a[1]);
  const sw=(x0,x1)=>{const q=[P(x0,0,OSV.Z0-4),P(x1,0,OSV.Z0-4),P(x1,0,OSV.Z1),P(x0,0,OSV.Z1)];c.beginPath();c.moveTo(...q[0]);for(const p of q.slice(1))c.lineTo(...p);c.closePath();c.fill()};
  c.fillStyle=shadeC('#b8b0a2');sw(-HW,-HW+2.2);sw(HW-2.2,HW); /* the pavements */
  c.strokeStyle=shadeC('#77706a');c.lineWidth=1;c.beginPath();for(const X of[-HW+2.2,HW-2.2]){c.moveTo(...P(X,0,OSV.Z0-4));c.lineTo(...P(X,0,OSV.Z1))}c.stroke()}
 /* the far end: a cross street with a backdrop of buildings, and the tree */
 {const a=P(-HW-4,13,OSV.Z1),b=P(HW+4,0,OSV.Z1);OSV.endA=[a,b];c.fillStyle=shadeC('#b8433a');c.fillRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);
  c.fillStyle=nf>.4?(osbLit()?'rgba(255,220,150,.14)':'rgba(255,220,150,.5)'):'rgba(40,40,60,.5)';for(let X=-HW-3;X<HW+3;X+=2.2)for(let Y=3;Y<12;Y+=2.6){const p=P(X,Y,OSV.Z1),q=P(X+1,Y+1.4,OSV.Z1);c.fillRect(p[0],q[1],q[0]-p[0],p[1]-q[1])}}
 const glow=[],flush=()=>{if(!glow.length)return;c.save();c.globalCompositeOperation='lighter';for(let i=0;i<glow.length;i+=5){const x=glow[i],y=glow[i+1],r=glow[i+2],col=glow[i+3],a=Math.min(1,glow[i+4]);c.fillStyle=col;c.globalAlpha=a*.2;c.fillRect(x-r*1.9,y-r*1.9,r*3.8,r*3.8);c.globalAlpha=a;c.fillRect(x-r/2,y-r/2,r,r)}c.restore();glow.length=0};
 const dot=(x,y,r,col,a)=>{if(a<.03)return;glow.push(x,y,r,col,a)},dz=(p,z,col,a)=>{if(a<.03)return;glow.push(p[0],p[1],Math.max(.9,Math.min(3,.075*f/z)),col,a)};
 /* the fronts, far ones first */
 const B=G.B.slice().sort((a,b)=>b.z0-a.z0);
 for(const b of B){const X=b.side*HW,zA=b.z0,zB=b.z1,Hh=b.h,q=(za,zb,ya,yb)=>[P(X,ya,za),P(X,ya,zb),P(X,yb,zb),P(X,yb,za)],poly=(Q,col)=>{c.fillStyle=col;c.beginPath();c.moveTo(...Q[0]);for(const p of Q.slice(1))c.lineTo(...p);c.closePath();c.fill()};
  if(P(X,0,zA)[0]<-200&&b.side<0&&P(X,0,zB)[0]<-200)continue;if(P(X,0,zA)[0]>w+200&&b.side>0&&P(X,0,zB)[0]>w+200)continue;
  /* each building in turn, far to near: its roof displays first, then its front over their feet (the parapet hides where they stand), so nearer
     buildings hide what stands behind them */
  let POST=null;if(on>0){
   /* on the roof (from the real display: the lights covered the rooftops, with lit trees, two 30-foot carousels of 12 angels each,
      the spinning Earth with Little Rock and Bethlehem marked, Santa and his reindeer, and toy soldiers) */
   {const kind=b.tank?'trees':(b.side<0?['trees','trees','carousel','globe','santa','trees','soldiers','trees']:['trees','soldiers','trees','carousel','trees','santa','trees','trees'])[b.i%8],
     zm=(zA+zB)/2,Xb=X+b.side*2.2,Yb=Hh+.1,a=(s!==null?.5+.5*env:.92)*on,cc=k=>s!==null?pal[(k+bt)%6]:null;
    if(kind==='trees'||b.roof==='gable'){const n=Math.max(1,Math.round((zB-zA)/5));for(let m=0;m<n;m++){const Zt=zA+(m+.5)*(zB-zA)/n,Xt=b.roof==='gable'?X+b.side*1.2:Xb,Yt=b.roof==='gable'?Hh+1.2:Yb,TH=4.5+((b.i*7+m*3)%3)*1,c1=['#4aff7a','#ffffff','#ffd24a'][(b.i+m)%3];
      for(let j=0;j<22;j++){const yy=Yt+j/22*TH,rr=(1-j/22)*TH*.3,nn=Math.max(3,Math.round(rr*14));for(let k=0;k<nn;k++){const an=k/nn*6.283+j*.4;dz(P(Xt+Math.cos(an)*rr,yy,Zt+Math.sin(an)*rr),Zt,cc(j+k)||((j+k)%5?c1:'#ff5a5a'),a)}}
      dz(P(Xt,Yt+TH+.2,Zt),Zt,'#fff6c8',a)}}
    else if(kind==='carousel'){POST=()=>{ /* the angel carousel (Yesterland's 2015 photo): a big twelve-sided wheel outlined in gold lights on a pole above the roof,
      spokes from each corner down to a hub on the pole and chords crossing in a star, an outline angel with a trumpet at every corner (gold and
      blue in turn, flat panels facing out), turning slowly */
     const Xb=X-b.side*.4,R0=4.4,Yc=Yb+7,Yh=Yb+3.8, /* out over the edge of the front, as in the photo */rot=t*(s!==null?.5:.25),V=[];for(let k=0;k<12;k++){const an=k/12*6.283+rot;V.push([Xb+Math.cos(an)*R0,zm+Math.sin(an)*R0,an])}
     const gold=cc(0)||'#ffc65a',seg=(A,B,col,n)=>{for(let u=0;u<=1.001;u+=1/n)dz(P(A[0]+(B[0]-A[0])*u,A[1]+(B[1]-A[1])*u,A[2]+(B[2]-A[2])*u),(A[2]+B[2])/2,col,a)};
     for(let u=0;u<=1;u+=.06)dz(P(Xb,Yb+u*(Yh-Yb),zm),zm,'#fff0c8',a*.8); /* the pole */
     for(let k=0;k<12;k++){const A=[V[k][0],Yc,V[k][1]],B=[V[(k+1)%12][0],Yc,V[(k+1)%12][1]],C=[V[(k+5)%12][0],Yc,V[(k+5)%12][1]];seg(A,B,gold,8);seg(A,[Xb,Yh,zm],gold,12);if(k%2===0)seg(A,C,gold,16)}
     for(let k=0;k<12;k++){const[vx,vz,an]=V[k],tx=-Math.sin(an),tz=Math.cos(an),col=k%2?(cc(k)||'#3a6aff'):(cc(k+3)||'#ffc23a');
      /* the angel, in the plane along the rim: u along it, v up; robe, wings, head and trumpet as one outline */
      const O=[[-.1,0],[.25,.9],[.1,1.5],[-.15,1.6],[-.4,1.1],[-.1,0],null,[.1,1.4],[.6,1.9],[1,1.7],[.55,1.25],null,[-.1,1.4],[-.75,2],[-1,1.75],[-.5,1.2],null,[.15,1.5],[.7,1.62],[.85,1.75],[.85,1.5],[.7,1.62]];
      let prev=null;for(const q of O){if(!q){prev=null;continue}const pt=[vx+tx*q[0],Yc+q[1]-.9,vz+tz*q[0]];if(prev)seg(prev,pt,col,6);prev=pt}
      const hd=[vx+tx*.0,Yc+1.85-.9,vz+tz*.0];for(let m=0;m<8;m++){const q=m/8*6.283;dz(P(hd[0]+tx*Math.cos(q)*.17,hd[1]+Math.sin(q)*.17,hd[2]+tz*Math.cos(q)*.17),vz,col,a)}}
     for(let k=0;k<6;k++){const an=k/6*6.283;dz(P(Xb+Math.cos(an)*.9,Yb+.4,zm+Math.sin(an)*.9),zm,'#bfe0ff',on*.7)}}} /* the floodlights at its foot */
    else if(kind==='globe'){const R0=3,Yc=Yb+3.8,rot=t*.5;
     for(let lo=0;lo<12;lo++)for(let la=-8;la<=8;la++){const L1=lo/12*6.283+rot,L2=la/8*Math.PI/2,x=Math.cos(L2)*Math.cos(L1),y=Math.sin(L2),z=Math.cos(L2)*Math.sin(L1);if(z*-b.side>.35&&false)continue;dz(P(Xb+x*R0,Yc+y*R0,zm+z*R0),zm,cc(lo)||(lo%3?'#6ab0ff':'#4aff8a'),a*(.55+.45*Math.max(0,-x*b.side)))}
     for(const[lon,lat]of[[-.42+rot,.61],[.6+rot,.55]]){dz(P(Xb+Math.cos(lat)*Math.cos(lon)*R0,Yc+Math.sin(lat)*R0,zm+Math.cos(lat)*Math.sin(lon)*R0),zm,'#ffd24a',on)} /* Little Rock and Bethlehem */
     for(let k=0;k<30;k++){const an=k/30*6.283-rot*1.6;dz(P(Xb+Math.cos(an)*R0*1.35,Yc+Math.sin(an)*.35,zm+Math.sin(an)*R0*1.35),zm,'#ff5a5a',a)} /* its ring */
     for(let u=0;u<=1;u+=.1)dz(P(Xb,Yb+u*(Yc-Yb-R0),zm),zm,'#fff0c8',a)}
    else if(kind==='santa'){const Xs=X+b.side*1.4,len=zB-zA,z0=zA+len*.08;for(let r_=0;r_<4;r_++)for(let pair=0;pair<2;pair++){const zr=z0+r_*1.6,xo=Xs+b.side*pair*.6,yb=Yb+.6+Math.sin(t*2+r_)*.08; /* the reindeer, two by two */
      for(let u=0;u<=1;u+=.2){dz(P(xo,yb+.6,zr+u*1),zr,'#c89a5a',a);dz(P(xo,yb,zr+u*.1),zr,'#c89a5a',a);dz(P(xo,yb,zr+1-u*.1),zr,'#c89a5a',a);dz(P(xo,yb+.6+u*.5,zr-.1),zr,'#c89a5a',a)}dz(P(xo,yb+1.3,zr-.3),zr,'#e8d0a0',a);dz(P(xo,yb+1.4,zr),zr,'#e8d0a0',a)}
     dz(P(Xs,Yb+1.7,z0-.4),z0,'#ff2a2a',on);const zs=z0+6.6;for(let u=0;u<=1;u+=.08){dz(P(Xs+b.side*.3,Yb+.5,zs+u*2.4),zs,'#ff3a3a',a);dz(P(Xs+b.side*.3,Yb+1.4,zs+.4+u*2),zs,'#ff3a3a',a);if(u<.3)dz(P(Xs+b.side*.3,Yb+.5+u*3,zs+u*.6),zs,'#ffd24a',a)}
     for(let u=0;u<=1;u+=.15){dz(P(Xs+b.side*.3,Yb+1.5+u*.8,zs+1.4),zs,'#ff2a2a',a);dz(P(Xs+b.side*.3,Yb+2.4,zs+1.4),zs,'#ffffff',a)}}
    else if(kind==='soldiers'){const n=Math.max(2,Math.round((zB-zA)/2.2));for(let m=0;m<n;m++){const zz=zA+(m+.5)*(zB-zA)/n,xs=X+b.side*1.2;
      for(let u=0;u<=1;u+=.12){dz(P(xs,Yb+u*1.4,zz),zz,'#ff3a3a',a);dz(P(xs,Yb+1.4+u*.8,zz),zz,'#1a1aff',a)}dz(P(xs,Yb+1,zz+.15),zz,'#ffffff',a);dz(P(xs,Yb+.6,zz-.15),zz,'#ffffff',a);dz(P(xs,Yb+2.3,zz),zz,'#ffd24a',a)}}}
  }flush();
  poly(q(zA,zB,0,Hh),shadeC(b.wall));
  /* the end wall where it stands taller than its neighbour, seen past the corner */
  poly([P(X,0,zA),P(X,Hh,zA),P(X+b.side*3,Hh,zA),P(X+b.side*3,0,zA)],shadeC(osvMix(b.wall,'#000000',.25)));
  /* brick coursing for the brownstones */
  if(b.side<0&&nf<.7){c.strokeStyle='rgba(60,30,20,.12)';c.lineWidth=.6;c.beginPath();for(let y=.6;y<Hh;y+=.6){c.moveTo(...P(X,y,zA));c.lineTo(...P(X,y,zB))}c.stroke()}
  /* storefront, awning, sign */
  poly(q(zA+.5,zB-.5,.3,3.1),nf>.35?'#4a3a2a':'#2e3a44');if(nf>.35)poly(q(zA+.7,zB-.7,.5,2.9),`rgba(255,210,140,${on>0?.14:.5})`); /* shop windows: dim beside the Osborne Lights */
  poly([P(X,3.4,zA+.3),P(X,3.4,zB-.3),P(X-b.side*1.2,2.8,zB-.3),P(X-b.side*1.2,2.8,zA+.3)],shadeC(b.awn));
  for(let z=zA+.3;z<zB-.3;z+=.9){poly([P(X,3.4,z),P(X,3.4,z+.45),P(X-b.side*1.2,2.8,z+.45),P(X-b.side*1.2,2.8,z)],shadeC('#ffffff'))}
  if(b.sign){const a=P(X,4.2,zA+1),e=P(X,4.2,zB-1),fs=Math.max(5,Math.min(26,f/((zA+zB)/2)*.75));c.save();c.fillStyle=shadeC(b.trim);poly(q(zA+1,zB-1,3.7,4.7),shadeC(b.side<0?'#2a2a32':'#f3ead3'));c.fillStyle=b.side<0?'#f3e2b0':'#3a2a2a';
   c.save();c.textAlign='center';c.textBaseline='middle';const n_=b.sign.length,za_=zA+1.2,L_=(zB-1.2)-za_;for(let i=0;i<n_;i++){const z1_=za_+(b.side>0?n_-1-i:i)*L_/n_,z2_=z1_+L_/n_,p1=P(X,4.2,z1_),p2=P(X,4.2,z2_),zc=(z1_+z2_)/2,pc=P(X,4.2,zc),fz=Math.max(3,f/zc*.7);
    c.font=`700 ${fz}px Georgia,serif`;const mw=c.measureText(b.sign[i]).width||1,sx=Math.min(1.3,Math.abs(p2[0]-p1[0])/mw*.95);if(sx<.08)continue;c.setTransform(dpr,0,0,dpr,0,0);c.translate(pc[0],pc[1]);c.scale(sx,1);c.fillText(b.sign[i],0,0)}c.restore();c.restore()} /* both saves undone: one was left behind every frame, and Safari stops saving at ~16,000, which broke the picture after ~30 s on iPhones */
  if(b.marquee){poly(q(zA+1.5,zB-1.5,4.8,6.6),shadeC('#7a1f2a'));for(let z=zA+1.8;z<zB-1.6;z+=.5)dot(...P(X,6.6,z),1.4,'#ffe9a0',nf>.3?(on>0?.4:.9):.35)}
  /* windows: tall sashes with frames; San Francisco's bays stand out from the wall */
  const nw=Math.max(2,Math.round((zB-zA)/2.6)),ww=(zB-zA)/nw;
  for(let fl=1;fl<b.st;fl++){const y0=3.4+fl*((Hh-4.6)/b.st)+.3,y1=y0+((Hh-4.6)/b.st)*.62;
   for(let i=0;i<nw;i++){const za=zA+i*ww+ww*.25,zb=za+ww*.5;const bay=b.bay&&i%2===0,Xo=bay?X-b.side*.6:X,Q=[P(Xo,y0,za),P(Xo,y0,zb),P(Xo,y1,zb),P(Xo,y1,za)];
    if(bay)poly([P(X,y0-.2,za-.2),P(Xo,y0-.2,za),P(Xo,y1+.2,za),P(X,y1+.2,za-.2)],shadeC(osvMix(b.wall,'#000000',.15)));
    poly(Q,nf>.35?((i*7+fl*3+b.i)%4?(on>0?'#4a3e3a':'#ffd88a'):'#2a2430'):'#3a4a5a');c.strokeStyle=shadeC(b.trim);c.lineWidth=Math.max(1,f/za*.06);c.beginPath();c.moveTo(...Q[0]);for(const p of Q.slice(1))c.lineTo(...p);c.closePath();c.stroke()}}
  /* fire escapes on the brownstones */
  if(b.esc){c.strokeStyle=shadeC('#1e1e24');c.lineWidth=Math.max(1,f/zA*.05);const zm=(zA+zB)/2;for(let fl=1;fl<b.st;fl++){const y=3.4+fl*((Hh-4.6)/b.st);c.beginPath();c.moveTo(...P(X-b.side*.9,y,zm-1.6));c.lineTo(...P(X-b.side*.9,y,zm+1.6));c.moveTo(...P(X-b.side*.9,y+.9,zm-1.6));c.lineTo(...P(X-b.side*.9,y+.9,zm+1.6));c.moveTo(...P(X-b.side*.9,y,zm-1.4));c.lineTo(...P(X-b.side*.9,y+((Hh-4.6)/b.st),zm+1.4));c.stroke()}}
  /* cornice and roof */
  poly(q(zA,zB,Hh-.7,Hh),shadeC(b.trim));poly([P(X,Hh,zA),P(X,Hh,zB),P(X-b.side*.7,Hh+.25,zB),P(X-b.side*.7,Hh+.25,zA)],shadeC(osvMix(b.trim,'#000000',.2)));
  if(b.roof==='gable'){const zm=(zA+zB)/2;poly([P(X,Hh,zA+.4),P(X,Hh+2.6,zm),P(X,Hh,zB-.4)],shadeC(osvMix(b.wall,'#ffffff',.2)));c.strokeStyle=shadeC(b.trim);c.lineWidth=Math.max(1,f/zA*.08);c.beginPath();c.moveTo(...P(X,Hh,zA+.4));c.lineTo(...P(X,Hh+2.6,zm));c.lineTo(...P(X,Hh,zB-.4));c.stroke();b._peak=[X,Hh+2.6,zm]}
  if(b.tank){const zm=(zA+zB)/2,Xt=X+b.side*2.5;c.strokeStyle=shadeC('#3a3028');c.lineWidth=Math.max(1,f/zm*.08);c.beginPath();for(const dz of[-.9,.9]){c.moveTo(...P(Xt,Hh,zm+dz));c.lineTo(...P(Xt,Hh+2,zm+dz*.8))}c.stroke();
   poly([P(Xt,Hh+2,zm-1.1),P(Xt,Hh+2,zm+1.1),P(Xt,Hh+4.2,zm+1.1),P(Xt,Hh+4.2,zm-1.1)],shadeC('#8a6a4a'));poly([P(Xt,Hh+4.2,zm-1.2),P(Xt,Hh+5.2,zm),P(Xt,Hh+4.2,zm+1.2)],shadeC('#5a4a3a'))}
  /* the lights on this front */
  if(on>0){let base=OSV_COL[(b.i+(b.side>0?4:0))%OSV_COL.length],frame=OSV_COL[(b.i+(b.side>0?4:0)+3)%OSV_COL.length],A=1;const bi=b.i+(b.side>0?20:0);
   if(s!==null){if(pat===0)A=((bi+bt)%3===0?1:.3)*(.45+.55*env);else if(pat===1)A=.3+.7*Math.max(flash,.25)*(.4+.6*env);else if(pat===3){base=pal[(bi+bt)%6];frame=pal[(bi+bt+3)%6];A=.4+.6*env}else A=.35+.4*env}
   {const Q=q(zA,zB,3.4,Hh);c.save();c.globalCompositeOperation='lighter';c.globalAlpha=Math.min(1,A)*on*.22;c.fillStyle=base;c.beginPath();c.moveTo(...Q[0]);for(const p of Q.slice(1))c.lineTo(...p);c.closePath();c.fill();c.restore()} /* the colour wash the bulbs give the whole front */
   const SP=Math.max(6,Math.min(9,w/130));
   for(let z=zA;z<zB;z+=Math.max(.01,SP*z*z/(f*HW))){const wf=s!==null&&pat===2?Math.max(0,1-Math.abs(z-(OSV.Z0+(s*16)%80))/5):0;
    for(let y=3.6;y<Hh;y+=Math.max(.03,SP*z/f)){let a=A*.85,col=base;if(y>Hh-.8){a=A;col=frame}
     if(s===null)a*=.75+.25*Math.sin(t*2.2+z*3.1+y*5.3);dot(...P(X,y,z),Math.max(1,Math.min(2.4,.03*f/z)),col,Math.max(a,wf)*on)}}
   for(let z=zA+.2;z<zB;z+=Math.max(.05,SP*z*z/(f*HW))){dot(...P(X,3.45,z),1.6,frame,A*on);if(s===null&&(((z*4-t*6)%3+3)%3)<1)dot(...P(X,Hh,z),2.2,'#ffffff',on)} /* the awning line, and chasers along the cornice */
   if(b._peak){const[px,py,pz]=b._peak;for(let u=0;u<=1;u+=.04){dot(...P(X,Hh+(py-Hh)*u,zA+.4+(pz-zA-.4)*u),1.8,frame,A*on);dot(...P(X,Hh+(py-Hh)*u,zB-.4-(zB-.4-pz)*u),1.8,frame,A*on)}}
  }flush();if(POST){POST();flush()}} /* the carousel overhangs its own front, so it goes on after it */
 /* street lamps */
 const lamps=[];for(let z=OSV.Z0+2;z<OSV.Z1;z+=11)for(const sd of[-1,1])lamps.push([sd*(HW-1.4),z]);lamps.sort((a,b)=>b[1]-a[1]);
 /* the people: the park's guests on Streets of America, and the evening crowd */
 const ppl=[];const G0=osbGeo(),ax=G.ax;
 if(typeof guests!=='undefined')for(let i=0;i<guests.length;i++){const g=guests[i];if(g.st===7||g.st===1||g.st===2||g.st===3||!G0.inS(g.x,g.y))continue;const dx=g.x-G0.c[0],dy=g.y-G0.c[1],al=dx*ax[0]+dy*ax[1],ac=-dx*ax[1]+dy*ax[0];
  const z=OSV.Z0+4+(al+95)/190*80,x=Math.max(-HW+.8,Math.min(HW-.8,ac*.12));for(let j=0;j<g.n;j++){const hh=(i*131+j*977)%1000/1000;ppl.push([x+(hh-.5)*1.6,z+((i*71+j*313)%1000/1000-.5)*2,(g.col+j)%6,(i+j)%5,(i*3+j)%5,t*7+i+j,g.st===0,0])}}
 const busy=Math.max(.35,Math.min(1,(lit?1:.55)*(osbSeason()?1:.7)));
 for(let i=0;i<G.W.length*busy;i++){const p=G.W[i],span=86,zz=OSV.Z0+2+(((p.z0+p.v*t)%span)+span)%span;for(let j=0;j<p.n;j++)ppl.push([p.x+j*.55,zz+j*.3,(p.c+j)%6,(p.sk+j)%5,(p.hr+j)%5,t*7*Math.abs(p.v||0)+p.ph+j,p.v!==0,p.v===0&&lit?1:0])}
 /* the canopy: a tent of blue and violet lights over the street on a black steel frame (flat on top, sloping down to the posts),
    from the near end to the tree */
 const PX=HW-1.6,TY=8.8,EY2=6.2,cy=X=>{const a=Math.abs(X);return a<3.2?TY:TY-(a-3.2)/(PX-3.2)*(TY-EY2)};OSV.cy=cy;
 if(on>0)for(let X=-PX;X<=PX+.01;X+=.3)for(let z=OSV.Z0-2;z<OSV.Z1-4;z+=Math.max(.012,7*z*z/(f*5))){const Y=cy(X),k_=(Math.round(X/.3)*7+Math.round(z*3))%9;let col=k_===0?'#ffffff':k_<4?'#6a6cff':k_<7?'#8a78ff':'#b0a0ff',a=.8+.2*Math.sin(t*3+X*7+z*2.3);
  if(s!==null){const ring=((z/9-s*1.6)%1+1)%1;a=(.45+.55*env)*(ring<.22?1:.55)+flash*.35;if(pat===3||pat===0)col=ring<.22?pal[(Math.floor(z/9)+bt)%6]:col}
  const p=P(X,Y,z);if(p[1]<-5)continue;dot(p[0],p[1],Math.max(1,Math.min(2.6,.034*f/z)),col,a*on)}
 /* hanging from the canopy: lit trees (point up, a star on top), a gold geodesic ornament turning slowly, a red sleigh */
 if(on>0){const HANG=[]; /* no hanging trees (owner, 29 Nov 2026: "There should be no hanging trees") */
  for(const[X0,Z0,c1,c2]of HANG){const top=cy(X0)-.4,Hh2=2.6,a=(s!==null?.45+.55*env:.9)*on;for(let j=0;j<=16;j++){const yy=top-j/16*Hh2,rr=j/16*1.05,n=Math.max(1,Math.round(rr*14));for(let k=0;k<n;k++){const an=k/n*6.283+t*.3;
    if(Math.sin(an)<-.3)continue;dz(P(X0+Math.cos(an)*rr,yy,Z0+Math.sin(an)*rr*.5),Z0,s!==null&&(j+k+bt)%5===0?pal[(bt+j)%6]:((j+k)%4?c1:c2),a)}}
   const[sx,sy]=P(X0,top+.25,Z0);glow.push(sx,sy,Math.max(1.5,.12*f/Z0),'#fff6c8',on)}
  /* (the gold geodesic ornament that hung on the right is gone: the owner found it looked wrong in the street view) */
  /* the red sleigh */
  {const X0=-2.6,Z0=19,Y0=cy(-2.6)-1.6,a=(s!==null?.5+.5*env:.9)*on;for(let u=0;u<=1.001;u+=.05){dz(P(X0-1+u*2,Y0,Z0),Z0,'#ff3a3a',a);dz(P(X0-1+u*1.5,Y0+.7,Z0),Z0,'#ff3a3a',a);if(u>.75)dz(P(X0+1+Math.sin((u-.75)*12)*.25,Y0+(u-.75)*3,Z0),Z0,'#ffd24a',a)}
   for(let v=0;v<=1;v+=.15){dz(P(X0-1,Y0+v*.7,Z0),Z0,'#ff3a3a',a);dz(P(X0+.5,Y0+v*.7,Z0),Z0,'#ff3a3a',a)}}}
 /* the tree at the far end */
 {const Zt=OSV.Z1-6,TH=11;for(let j=0;j<30;j++){const yy=j/30*TH,rr=(1-j/30)*3.4,n=Math.max(3,Math.round(rr*8));for(let i=0;i<n;i++){const an=i/n*6.283+j*.5+t*.4;if(Math.sin(an)<-.2)continue;
   const sp=((j/30*2.5+i/n-t*.35)%1+1)%1;let col='#5aff8a',a=sp<.3?1:.6;if(s!==null){col=sp<.3?pal[bt%6]:'#4aff7a';a=.5+.5*env}if(on>0)dot(...P(Math.cos(an)*rr,yy,Zt+Math.sin(an)*rr*.6),1.7,col,a*on);else if(j%3===0&&i%2===0){const p=P(Math.cos(an)*rr,yy,Zt+Math.sin(an)*rr*.6);c.fillStyle='#2f6a3a';c.fillRect(p[0]-1,p[1]-1,2,2)}}}
  if(on>0){const[x,y]=P(0,TH+.6,Zt);glow.push(x,y,6+flash*5,'#fff6c8',on)}}
 /* paint the lights (one pass, additive) */
 c.globalCompositeOperation='lighter';for(let i=0;i<glow.length;i+=5){const x=glow[i],y=glow[i+1],r=glow[i+2],col=glow[i+3],a=Math.min(1,glow[i+4]);c.fillStyle=col;c.globalAlpha=a*.2;c.fillRect(x-r*1.9,y-r*1.9,r*3.8,r*3.8);c.globalAlpha=a;c.fillRect(x-r/2,y-r/2,r,r)}
 if(on>0){const gl=c.createLinearGradient(0,hy,0,h),k=on*(s!==null?.18+.3*env:.22);gl.addColorStop(0,'rgba(0,0,0,0)');gl.addColorStop(.4,`rgba(200,90,220,${k*.5})`);gl.addColorStop(1,`rgba(120,110,255,${k*.35})`);c.globalAlpha=1;c.fillStyle=gl;c.fillRect(0,hy,w,h-hy)}
 c.globalCompositeOperation='source-over';c.globalAlpha=1;
 {c.strokeStyle=nf>.3?'#0b0a12':'#3a3a42';for(let z=OSV.Z1-10;z>=OSV.Z0;z-=12){const lw=Math.max(1,f/z*.14);c.lineWidth=lw;c.beginPath();
   for(const sd of[-1,1]){c.moveTo(...P(sd*PX,0,z));c.lineTo(...P(sd*PX,EY2,z))}c.moveTo(...P(-PX,EY2,z));c.lineTo(...P(-3.2,TY,z));c.lineTo(...P(3.2,TY,z));c.lineTo(...P(PX,EY2,z));c.stroke()}
  c.lineWidth=1.5;c.beginPath();for(const X of[-PX,-3.2,3.2,PX]){const Y=cy(X);c.moveTo(...P(X,Y,OSV.Z0-2));c.lineTo(...P(X,Y,OSV.Z1-10))}c.stroke()} /* the black steel frame holding the canopy */
 if(on>0&&OSV.endA){const[a,b]=OSV.endA;c.globalCompositeOperation='lighter';c.fillStyle='#fff0d0';c.globalAlpha=.85*on;for(let x=a[0];x<b[0];x+=3){c.fillRect(x,a[1],1.4,1.4)}for(let y=a[1];y<b[1];y+=3){c.fillRect(a[0],y,1.4,1.4);c.fillRect(b[0]-1.4,y,1.4,1.4)}
  const mx=(a[0]+b[0])/2,r=(b[1]-a[1])*.22;for(let k=0;k<=24;k++){const an=Math.PI+k/24*Math.PI;c.fillRect(mx+Math.cos(an)*r,b[1]-r*1.1+Math.sin(an)*r,1.6,1.6)}c.globalAlpha=1;c.globalCompositeOperation='source-over'} /* the end building's outline and arched door */
 /* lamps and people, far to near */
 const items=[...lamps.map(l=>[l[0],l[1],'lamp']),...ppl].sort((a,b)=>b[1]-a[1]);
 for(const it of items){const z=it[1];if(z<2.5)continue;const p=P(it[0],0,z),k=f/z;if(p[0]<-60||p[0]>w+60)continue;
  if(it[2]==='lamp'){const top=P(it[0],4.4,z);c.strokeStyle='#1a1a20';c.lineWidth=Math.max(1,.14*k);c.beginPath();c.moveTo(...p);c.lineTo(...top);c.stroke();c.fillStyle='#1a1a20';c.fillRect(top[0]-.25*k,top[1]-.5*k,.5*k,.5*k);
   if(nf>.2){c.globalCompositeOperation='lighter';const g=c.createRadialGradient(top[0],top[1]-.25*k,0,top[0],top[1]-.25*k,(on>0?.7:1.4)*k);g.addColorStop(0,`rgba(255,220,150,${on>0?.35:.9})`);g.addColorStop(1,'rgba(255,220,150,0)');c.fillStyle=g;c.fillRect(top[0]-1.4*k,top[1]-1.65*k,2.8*k,2.8*k);c.globalCompositeOperation='source-over'}continue}
  const[x,,ci,sk,hr,ph,mv]=it,col=SHIRT[ci],sh=dk>0?osvMix(col,'#141a33',dk):col;person(c,p[0],p[1],k,sh,osvMix(SKIN[sk],'#141a33',dk),HAIR[hr],ph,mv,dk>.3);
  if(on>0&&k>3){c.globalCompositeOperation='lighter';c.fillStyle=s!==null?pal[(ci+bt)%6]:'#ffb0d8';c.globalAlpha=.25*on;c.beginPath();c.arc(p[0],p[1]-1.56*k,.17*k,Math.PI*1.1,Math.PI*1.9);c.fill();c.globalAlpha=1;c.globalCompositeOperation='source-over'}}
 /* snow */
 if(on>0){const kk=s!==null?Math.min(1,s/15,(OSB.D-s)/15):0,n=Math.round(90*on+200*kk*(.5+.5*env)); /* the soap snow: drifting all evening, falling thick while the lights dance */c.fillStyle='rgba(255,255,255,.85)';
  for(let i=0;i<n;i++){const a=Math.abs((Math.sin(i*12.9898)*43758.5453)%1),b=Math.abs((Math.sin(i*78.233)*12345.678)%1),sp=.5+b,x=((a*w+Math.sin(t*.8+i)*14)%w+w)%w,y=((b*h+t*40*sp)%h),r=1+b*2.2;c.beginPath();c.arc(x,y,r,0,7);c.fill()}}
 if(!osbLit()&&nf>.3){c.fillStyle='rgba(255,255,255,.75)';c.font='600 14px system-ui';c.textAlign='center';c.fillText(osbSeason()?'The lights come on at 5:45 pm':'The Osborne Lights are on from 6 November to 4 January',w/2,hy*.35)}}
