/* ===== AERIAL MAP ART =====
   A painted, 3/4 bird's-eye illustration of the park and the resort area around Seven Seas Lagoon, built into cached canvases:
   MAP.base  – ground, water, roads, paths, trees and buildings (daylight colours), the whole map at a modest resolution
   MAP.glow  – lit windows and lamps, added on top at night
   MAP.detail – sharper copies of the busy places (the park, each resort, the Ticket Center, EPCOT), painted when you zoom in near one
                and let go after a while away (detailTick)
                and drawn over the base when you zoom in. paintMap() makes every layer from the same data, so they line up.
   MAP.castle – the castle on its own (used as a mask for show projections)
   Coordinates are the simulator's map units (W×H). "Up" on screen is north; buildings show their roof
   and south face, the way theme-park guide maps are drawn. */
/* castle illustration (images/castle.png); loaded before the map is built, with the drawn castle as a fallback */
let CASTLE_IMG=null;
function loadCastleImage(){return new Promise(res=>{const i=new Image();i.onload=()=>{CASTLE_IMG=i;res()};i.onerror=()=>{console.warn(i.src+' not found; using the drawn castle');res()};i.src=DL?'images/castle-dl.png':'images/castle.png'})} /* Disneyland: the owner's Sleeping Beauty Castle illustration */
let MSS=3; // pixels per map unit in the close-up layers (2 on phones)
const MAP={};
/* "Keep the whole map in memory" (Sound & settings, remembered): paint every piece of the map in the background once the page
   is up and never let any go, so panning and zooming anywhere is instant. Costs memory: about 0.5 GB on a computer. */
MAP.keep=false;try{MAP.keep=localStorage.getItem('mk-keepmap')==='1'}catch(e){}
function setKeepMap(on){MAP.keep=!!on;try{localStorage.setItem('mk-keepmap',on?'1':'0')}catch(e){}}
function keepMapStat(){const all=[...(MAP.detail||[]).filter(d=>!d.tmp),...(MAP.tiles||[])];return[all.filter(d=>d.base).length,all.length]}
function seeded(seed){let s=seed>>>0||1;return()=>{s=(s*16807)%2147483647;return s/2147483647}}
const tone=(col,a)=>{let r,g,b;if(col[0]==='#'){const n=parseInt(col.slice(1),16);r=n>>16;g=n>>8&255;b=n&255}else{[r,g,b]=col.match(/[\d.]+/g).map(Number)}const t=a<0?0:255,p=Math.abs(a);return`rgb(${Math.round(r+(t-r)*p)},${Math.round(g+(t-g)*p)},${Math.round(b+(t-b)*p)})`};
const PAL={grass:'#94c45c',grass2:'#7fb04e',path:'#ede1d6',pathEdge:'#cbbcae',road:'#a9adb6',water:'#86cde0',waterEdge:'#5fb3cd',waterDeep:'#6fbfd6',
 tree:['#4f8f3f','#5b9b45','#3f7d37','#6aa74c','#477f3a'],trunk:'#6b4a30'};
/* ---------- painterly helpers ---------- */
function vnoise(seed){const h=(x,y)=>{let n=x*374761393+y*668265263+seed*144665;n=(n^(n>>>13))*1274126177;return((n^(n>>>16))>>>0)/4294967295};
 const sm=t=>t*t*(3-2*t);return(x,y)=>{const xi=Math.floor(x),yi=Math.floor(y),xf=sm(x-xi),yf=sm(y-yi),a=h(xi,yi),b=h(xi+1,yi),c=h(xi,yi+1),d=h(xi+1,yi+1);return a+(b-a)*xf+(c-a)*yf+(a-b-c+d)*xf*yf}}
const NZ=vnoise(7),NZ2=vnoise(19);const fbm=(x,y)=>NZ(x/90,y/90)*.6+NZ(x/34,y/34)*.3+NZ2(x/12,y/12)*.1;
/* soft blur that works in every browser: shrink, then scale back up with smoothing */
function softBlur(src,f){const w=Math.max(1,src.width/f|0),h=Math.max(1,src.height/f|0),t=document.createElement('canvas');t.width=w;t.height=h;const x=t.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(src,0,0,w,h);
 const o=document.createElement('canvas');o.width=src.width;o.height=src.height;const y=o.getContext('2d');y.imageSmoothingQuality='high';y.drawImage(t,0,0,src.width,src.height);return o}
/* pre-lit tree-crown sprites (light from the upper left), a few colour families */
const CROWN=(()=>{const fam=[['#a9d46c','#62a03e','#3d7a32'],['#9cca64','#57943a','#356f2e'],['#97c774','#4f9246','#33683a'],['#b5d872','#76a63e','#4b7a2c'],['#8bc068','#448a3e','#2c5f30']];
 return fam.map(([hi,mid,lo],k)=>{const S=48,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d'),r=seeded(31+k);
  const ball=(bx,by,br)=>{const g=x.createRadialGradient(bx-br*.4,by-br*.45,br*.1,bx,by,br);g.addColorStop(0,hi);g.addColorStop(.55,mid);g.addColorStop(1,lo);x.fillStyle=g;x.beginPath();x.arc(bx,by,br,0,7);x.fill()};
  ball(24,25,17);for(let i=0;i<11;i++){const a=r()*6.283,d=5+r()*9;ball(24+Math.cos(a)*d,25+Math.sin(a)*d*.85-2,4.5+r()*4.5)}ball(19,18,6);return c})})();
const PINE=(()=>{const c=document.createElement('canvas');c.width=32;c.height=48;const x=c.getContext('2d');for(let i=0;i<3;i++){const y0=12+i*10,w=7+i*3.5;const g=x.createLinearGradient(16-w,0,16+w,0);g.addColorStop(0,'#6fa64a');g.addColorStop(.5,'#3c7a35');g.addColorStop(1,'#1f4f25');
  x.fillStyle=g;x.beginPath();x.moveTo(16,y0-10);x.lineTo(16+w,y0+8);x.lineTo(16-w,y0+8);x.closePath();x.fill()}x.fillStyle='#5b3d26';x.fillRect(14.5,40,3,6);return c})();
/* ---------- primitives ---------- */
function shadow(c,pts,dx,dy){c.fillStyle='rgba(30,50,20,.10)';c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x+dx,y+dy):c.moveTo(x+dx,y+dy));c.closePath();c.fill()}
function poly(c,pts,fill){c.fillStyle=fill;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill()}
/* Box building: plan footprint x0..x1 / y0..y1, height h (map units). o = {wall, roof, roofType, win, door, trim, dormers, glowWin} */
function building(c,e,x0,y0,x1,y1,h,o){const w=x1-x0,d=y1-y0,sk=o.sk??.32,dx=d*sk,sx=sk<0?x0:x1,rt=o.roofType||'gable',rh=o.rh??Math.min(d*.5,h*.7);
 const R=(x,y)=>[x+(y1-y)*sk,y-h]; // roof-plane point above plan (x,y)
 // south face (lit), with base shading
 const g=c.createLinearGradient(x0,0,x1,0);g.addColorStop(0,tone(o.wall,.12));g.addColorStop(1,tone(o.wall,-.04));c.fillStyle=g;c.fillRect(x0,y1-h,w,h);
 const ao=c.createLinearGradient(0,y1-h*.35,0,y1);ao.addColorStop(0,'rgba(0,0,0,0)');ao.addColorStop(1,'rgba(30,20,40,.22)');c.fillStyle=ao;c.fillRect(x0,y1-h*.35,w,h*.35);
 // east face (shade)
 poly(c,[[sx,y1],[sx,y1-h],[sx+dx,y0-h],[sx+dx,y0]],tone(o.wall,o.sideLit?-.08:-.28));
 if(o.sideLit){// a street-facing facade: shop windows, awning, upper windows along the side
  const n=Math.max(2,Math.round(d/2.6)),P=(t,v)=>[sx+dx*t,y1-v-d*t];
  for(let i=0;i<n;i++){const t0=(i+.2)/n,t1=(i+.8)/n;for(const[v0,v1,col]of[[.6,h*.32,'#cfe3ee'],[h*.48,h*.62,'#4f6f96'],[h*.72,h*.86,'#4f6f96']]){if(v1>h-.6)continue;poly(c,[P(t0,v0),P(t1,v0),P(t1,v1),P(t0,v1)],col);
    if(e&&o.glowWin!==false){e.fillStyle='rgba(255,205,130,.95)';e.beginPath();[P(t0,v0),P(t1,v0),P(t1,v1),P(t0,v1)].forEach(([x,y],k)=>k?e.lineTo(x,y):e.moveTo(x,y));e.fill()}}}
  if(o.awn){const m=Math.max(3,Math.round(d/1.1)),out=sk<0?1.4:-1.4;for(let i=0;i<m;i++){const t0=i/m,t1=(i+1)/m,a0=P(t0,h*.36),a1=P(t1,h*.36);poly(c,[a0,a1,[a1[0]+out,a1[1]+1.3],[a0[0]+out,a0[1]+1.3]],i%2?'#fff':o.awn)}}
  c.fillStyle=o.trim||'#fff';c.beginPath();const t0=P(0,h-.5),t1=P(1,h-.5);c.moveTo(...t0);c.lineTo(...t1);c.lineTo(t1[0],t1[1]+.6);c.lineTo(t0[0],t0[1]+.6);c.fill()}
 if(o.trim){c.fillStyle=o.trim;c.fillRect(x0,y1-h,w,Math.max(.6,h*.07));c.fillRect(x0,y1-Math.max(.9,h*.13),w,Math.max(.45,h*.04))}
 // windows: south face + a few on the east face
 const rows=Math.max(1,Math.round(h/5)),cols=Math.max(1,Math.round(w/3.6));
 for(let r=0;r<rows;r++)for(let k=0;k<cols;k++){const ww=Math.min(1.5,w/cols*.42),wh=Math.min(2.4,h/rows*.46),wx=x0+(k+.5)*w/cols-ww/2,wy=y1-h+h*(r+.3)/rows;
  c.fillStyle=tone(o.win||'#4f6f96',.0);c.fillRect(wx,wy,ww,wh);c.fillStyle='rgba(255,255,255,.35)';c.fillRect(wx,wy,ww*.45,wh*.4);c.fillStyle=o.trim||'#fff';c.fillRect(wx-.2,wy+wh,ww+.4,.35);
  if(e&&o.glowWin!==false){e.fillStyle='rgba(255,200,120,.9)';e.fillRect(wx,wy,ww,wh)}}
 if(!o.sideLit)for(let r=0;r<rows;r++)for(let k=1;k<Math.max(2,d/4);k++){const t=k/Math.max(2,d/4),wx=sx+dx*t,wy=y1-h+h*(r+.32)/rows-d*t;c.fillStyle=tone(o.win||'#4f6f96',-.3);c.beginPath();c.moveTo(wx-.3,wy);c.lineTo(wx+.5,wy-.6);c.lineTo(wx+.5,wy+1.4);c.lineTo(wx-.3,wy+2);c.fill()}
 if(o.door){c.fillStyle=o.door;c.fillRect(x0+w/2-1.2,y1-Math.min(3.2,h*.5),2.4,Math.min(3.2,h*.5))}
 if(o.awn){const n=Math.max(2,Math.round(w/1.4));for(let i=0;i<n;i++){c.fillStyle=i%2?'#fff':o.awn;c.beginPath();c.moveTo(x0+i*w/n,y1-h*.42);c.lineTo(x0+(i+1)*w/n,y1-h*.42);c.lineTo(x0+(i+1)*w/n+.2,y1-h*.3);c.lineTo(x0+i*w/n+.2,y1-h*.3);c.fill()}}
 // roof
 const p00=R(x0,y0),p10=R(x1,y0),p11=R(x1,y1),p01=R(x0,y1);
 const shingles=(pts,col,n)=>{poly(c,pts,col);c.save();c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.clip();c.strokeStyle='rgba(0,0,0,.12)';c.lineWidth=.35;
  const[ax,ay]=pts[0],[bx,by]=pts[3];for(let i=1;i<n;i++){const t=i/n;c.beginPath();c.moveTo(ax+(bx-ax)*t-20,ay+(by-ay)*t);c.lineTo(ax+(bx-ax)*t+w+20,ay+(by-ay)*t);c.stroke()}c.restore()};
 if(rt==='flat'){poly(c,[p01,p11,p10,p00],tone(o.roof,.05));poly(c,[[p01[0]+.8,p01[1]-.6],[p11[0]-.8,p11[1]-.6],[p10[0]-.8,p10[1]+.6],[p00[0]+.8,p00[1]+.6]],tone(o.roof,-.06));c.fillStyle=tone(o.roof,.35);c.fillRect(p01[0],p01[1]-.5,w,.6)}
 else if(rt==='gable'||rt==='hip'){const m0=R(x0,(y0+y1)/2),m1=R(x1,(y0+y1)/2),up=rh*.8,ins=rt==='hip'?Math.min(w*.28,d*.5):0;
  const r0=[m0[0]+ins,m0[1]-up],r1=[m1[0]-ins,m1[1]-up];
  shingles([p00,p10,r1,r0],tone(o.roof,.22),5);shingles([r0,r1,p11,p01],o.roof,5);
  if(rt==='hip'){poly(c,[p01,p00,r0],tone(o.roof,.1));poly(c,[p11,p10,r1],tone(o.roof,-.25))}else{poly(c,sk<0?[p01,p00,r0]:[p11,p10,r1],tone(o.wall,-.3))}
  c.strokeStyle=tone(o.roof,.45);c.lineWidth=.45;c.beginPath();c.moveTo(...r0);c.lineTo(...r1);c.stroke()}
 else if(rt==='mansard'){poly(c,[p01,p11,p10,p00],tone(o.roof,-.05));const q=(p,dx2,dy2)=>[p[0]+dx2,p[1]+dy2];const i0=q(p01,1.6,-2.2),i1=q(p11,-1.6,-2.2),i2=q(p10,-1.6,1.4),i3=q(p00,1.6,1.4);
  poly(c,[p01,p11,i1,i0],o.roof);poly(c,[i0,i1,i2,i3],tone(o.roof,.3));for(let x=x0+2;x<x1-1;x+=3){c.fillStyle='#f6f1e6';c.fillRect(x-.8,p01[1]-2.1,1.6,1.8);c.fillStyle='#4f6f96';c.fillRect(x-.45,p01[1]-1.8,.9,1)}}
 if(o.dome){const cxm=(p00[0]+p10[0])/2,cy=(p00[1]+p01[1])/2;c.fillStyle=o.trim||'#fff';c.fillRect(cxm-2,cy-3,4,3.4);const dg=c.createRadialGradient(cxm-1,cy-6,.3,cxm,cy-4,3.6);dg.addColorStop(0,tone(o.dome,.4));dg.addColorStop(1,tone(o.dome,-.2));c.fillStyle=dg;c.beginPath();c.ellipse(cxm,cy-3,2.8,3.6,0,Math.PI,0);c.fill();c.fillStyle='#e8b84a';c.fillRect(cxm-.25,cy-8.2,.5,1.8)}
 if(o.flag){const[fx,fy]=p00;c.strokeStyle='#eee';c.lineWidth=.4;c.beginPath();c.moveTo(fx+1,fy);c.lineTo(fx+1,fy-5);c.stroke();poly(c,[[fx+1,fy-5],[fx+4,fy-4.3],[fx+1,fy-3.6]],o.flag)}}
function tree(c,x,y,r,col,kind){
 c.fillStyle='rgba(25,45,20,.25)';c.beginPath();c.ellipse(x+r*.55,y+r*.25,r*1.05,r*.6,0,0,7);c.fill();
 if(kind==='pine'){c.fillStyle=tone(col,-.2);poly(c,[[x-r*.85,y],[x,y-r*2.4],[x+r*.85,y]],tone(col,-.15));poly(c,[[x-r*.7,y-r*.6],[x,y-r*2.6],[x+r*.2,y-r*.6]],tone(col,.1));return}
 if(kind==='palm'){c.strokeStyle='#8a6a45';c.lineWidth=r*.22;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+r*.3,y-r,x+r*.1,y-r*1.8);c.stroke();
  for(let i=0;i<7;i++){const a=i/7*6.283,ex=x+r*.1+Math.cos(a)*r*1.1,ey=y-r*1.8+Math.sin(a)*r*.6;c.strokeStyle=i%2?'#4f9a3c':'#3f8530';c.lineWidth=r*.28;c.beginPath();c.moveTo(x+r*.1,y-r*1.8);c.quadraticCurveTo((x+ex)/2,y-r*2.3,ex,ey);c.stroke()}return}
 c.fillStyle=tone(col,-.18);c.beginPath();c.arc(x,y-r*.7,r,0,7);c.fill();
 c.fillStyle=col;c.beginPath();c.arc(x-r*.12,y-r*.85,r*.86,0,7);c.fill();
 c.fillStyle=tone(col,.2);c.beginPath();c.arc(x-r*.35,y-r*1.15,r*.45,0,7);c.fill()}
function flowerBed(c,x,y,rx,ry,seed){const r=seeded(seed);c.fillStyle='#7cb85a';c.beginPath();c.ellipse(x,y,rx,ry,0,0,7);c.fill();
 for(let i=0;i<rx*ry*.5;i++){const a=r()*6.283,q=Math.sqrt(r());c.fillStyle=['#ff5e7e','#ffd34d','#ff8fc8','#ffffff','#e84a3c','#b06ae8'][r()*6|0];c.fillRect(x+Math.cos(a)*rx*q*.9,y+Math.sin(a)*ry*q*.9,.9,.9)}}
/* ---------- Cinderella Castle (front elevation, metres; u across, v up) ----------
   Massing follows the real castle: a wide rusticated stone base with a pointed-arch passage and round corner
   bastions, a crenellated second tier, then clusters of slender turrets stepping up to one tall central spire. */
const CST={ // [u, v0 base, width, wall height, cone height, layer 0 back → 4 front]
 towers:[[-9,24,4.6,20,11,0],[9,24,4.6,20,11,0],[-4,40,3,9,8,0],[4,40,3,9,8,0],
  [-15,18,4.2,16,10,1],[15,18,4.2,16,10,1],[-21,9,5.6,18,11,1],[21,9,5.6,18,11,1],
  [-6,30,3.2,10,8.5,2],[6,30,3.2,10,8.5,2],[-17.5,16,2.6,12,9,2],[17.5,16,2.6,12,9,2],[-11.5,12,2.2,9,6.5,3],[11.5,12,2.2,9,6.5,3],
  [-27,0,7,14,8,4],[27,0,7,14,8,4],[-7,8,2.6,9,7,4],[7,8,2.6,9,7,4]],
 walls:[[-28,0,28,10,'base'],[-21,9,21,19,'tier'],[-13,18,13,30,'tier'],[-7,28,7,38,'tier']],
 keep:[[0,34,7.4,14,0],[0,48,5,5.5,17]],keepWin:[0,40,2,5],great:[0,20,3.6,7.5],gate:[4.2,8.6],w:61,box:[74,80],
 pal:['#f5d9df','#d3a9b6','#e4ddd6','#b9b0a8','#f2c444','#7aa2f2','#2c55cf','#18338f']};
/* Sleeping Beauty Castle at Disneyland (same drawing, its own massing): much smaller, about 23 m to the spire's tip; a grey stone
   base with the drawbridge gate over the moat, pink walls stepping up to the central gatehouse spire, round towers each side and
   blue-turquoise roofs with gold trim. An original drawing made in code (no Disney artwork). */
const SBC={towers:[[-6,15,2.6,8,7,0],[6,15,2.6,8,7,0],[-10,8,3.4,10,7.5,1],[10,8,3.4,10,7.5,1],[-3.5,16,2.2,7,6.5,2],[3.5,16,2.2,7,6.5,2],
  [-14,6,2.2,8,5.5,3],[14,6,2.2,8,5.5,3],[-18,0,4.6,10,6,4],[18,0,4.6,10,6,4]],
 walls:[[-18,0,18,7,'base'],[-12,6,12,12,'tier'],[-7,11,7,16,'tier'],[-4,15,4,19,'tier']],
 keep:[[0,14,5,7,0],[0,21,3.2,3,8.5]],keepWin:[0,17,1.4,3],great:[0,8.5,2.6,4],gate:[3,5],w:41,box:[50,44],
 pal:['#f9d3dc','#d897a8','#d9d4cc','#a9a299','#f2c444','#86cdf2','#2f8ccf','#1d5b98']};
function castleArt(c,e,ox,oy,k,sy,CS){CS=CS||CST;const P=(u,v)=>[ox+u*k,oy-v*k*sy];
 const[WALL1,WALL2,STONE1,STONE2,GOLD,RF1,RF2,RF3]=CS.pal;
 c.save();c.lineJoin='round';
 // rocky base and moat wall
 const rk=c.createLinearGradient(0,oy-6,0,oy+7);rk.addColorStop(0,'#cfc5b6');rk.addColorStop(1,'#8f8576');c.fillStyle=rk;c.beginPath();c.moveTo(...P(-34,-2));c.quadraticCurveTo(...P(-26,4),...P(0,3));c.quadraticCurveTo(...P(26,4),...P(34,-2));c.quadraticCurveTo(...P(0,-6),...P(-34,-2));c.fill();
 const gwin=(u,v,w,h,lit)=>{const[x,y]=P(u-w/2,v),ww=w*k,hh=h*k*sy;const path=ctx=>{ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y-hh*.62);ctx.quadraticCurveTo(x,y-hh*.9,x+ww/2,y-hh);ctx.quadraticCurveTo(x+ww,y-hh*.9,x+ww,y-hh*.62);ctx.lineTo(x+ww,y);ctx.closePath()};
  c.fillStyle='#34407a';path(c);c.fill();if(e&&lit!==false){e.fillStyle='rgba(255,205,125,.95)';path(e);e.fill()}};
 const crenel=(u0,u1,v,col)=>{c.fillStyle=col;const n=Math.max(3,Math.round((u1-u0)/1.3));for(let i=0;i<n;i+=2){const a=u0+(u1-u0)*i/n,b=u0+(u1-u0)*(i+1)/n,[x,y]=P(a,v+1);c.fillRect(x,y,(b-a)*k,k*sy)}};
 const tower=([u,v0,w,h,rh])=>{const[x,y]=P(u-w/2,v0+h),g=c.createLinearGradient(x,0,x+w*k,0);g.addColorStop(0,'#fff8f8');g.addColorStop(.5,WALL1);g.addColorStop(1,WALL2);
  c.fillStyle=g;c.fillRect(x,y,w*k,h*k*sy);
  // corbelled gold band under the roof
  c.fillStyle=GOLD;c.fillRect(x-.25*k,y,(w+.5)*k,Math.max(.35,.45*k*sy));c.fillStyle='rgba(120,90,40,.35)';c.fillRect(x-.25*k,y+.45*k*sy,(w+.5)*k,Math.max(.2,.2*k*sy));
  for(let v=v0+2.4;v<v0+h-2.6;v+=4.4)gwin(u,v,Math.min(1.1,w*.24),2.2);
  if(rh>0){const rg=c.createLinearGradient(x,0,x+w*k,0);rg.addColorStop(0,RF1);rg.addColorStop(.42,RF2);rg.addColorStop(1,RF3);c.fillStyle=rg;c.beginPath();
   c.moveTo(...P(u-w/2-.45,v0+h));c.quadraticCurveTo(...P(u-w*.12,v0+h+rh*.35),...P(u,v0+h+rh));c.quadraticCurveTo(...P(u+w*.12,v0+h+rh*.35),...P(u+w/2+.45,v0+h));c.closePath();c.fill();
   c.fillStyle=GOLD;c.fillRect(...P(u-w*.2,v0+h+rh*.42),w*.4*k,Math.max(.3,.35*k*sy)); // gold roof band
   c.strokeStyle=GOLD;c.lineWidth=Math.max(.35,.22*k);c.beginPath();c.moveTo(...P(u,v0+h+rh));c.lineTo(...P(u,v0+h+rh+2.2));c.stroke();c.fillStyle=GOLD;c.beginPath();c.arc(...P(u,v0+h+rh+1.2),Math.max(.35,.32*k),0,7);c.fill()}};
 const wall=([u0,v0,u1,v1,kind])=>{const[x,y]=P(u0,v1),g=c.createLinearGradient(x,0,x+(u1-u0)*k,0);
  if(kind==='base'){g.addColorStop(0,STONE1);g.addColorStop(.6,'#efe9e2');g.addColorStop(1,STONE2);c.fillStyle=g;c.beginPath();c.moveTo(...P(u0-2,v0));c.lineTo(...P(u0,v1));c.lineTo(...P(u1,v1));c.lineTo(...P(u1+2,v0));c.closePath();c.fill();
   c.strokeStyle='rgba(110,100,95,.35)';c.lineWidth=Math.max(.25,.12*k);for(let v=v0+1.2;v<v1;v+=1.3){c.beginPath();c.moveTo(...P(u0-1.6,v));c.lineTo(...P(u1+1.6,v));c.stroke()}
   crenel(u0,u1,v1,STONE2)}
  else{g.addColorStop(0,'#fff6f6');g.addColorStop(.55,WALL1);g.addColorStop(1,WALL2);c.fillStyle=g;c.fillRect(x,y,(u1-u0)*k,(v1-v0)*k*sy);crenel(u0,u1,v1,WALL2);
   c.fillStyle=GOLD;c.fillRect(x,y+1*k*sy,(u1-u0)*k,Math.max(.3,.3*k*sy));for(let u=u0+2.4;u<u1-1.6;u+=3.2)if(Math.abs(u)>2.2)gwin(u,v0+2,1,3)}};
 // back towers, keep, upper tiers
 for(const t of CS.towers)if(t[5]===0)tower(t);
 wall(CS.walls[3]);
 // the keep: tall central tower with an octagonal lantern and the main spire
 tower(CS.keep[0]);tower(CS.keep[1]);gwin(...CS.keepWin);
 for(const t of CS.towers)if(t[5]===1)tower(t);
 wall(CS.walls[2]);gwin(...CS.great); // great window
 for(const t of CS.towers)if(t[5]===2)tower(t);
 wall(CS.walls[1]);
 for(const t of CS.towers)if(t[5]===3)tower(t);
 wall(CS.walls[0]);
 // pointed-arch passage with gold trim
 const[gx,gy]=P(-CS.gate[0],0);const pw=CS.gate[0]*2*k,ph=CS.gate[1]*k*sy;c.fillStyle='#2e2933';c.beginPath();c.moveTo(gx,gy);c.lineTo(gx,gy-ph*.55);c.quadraticCurveTo(gx,gy-ph*.92,gx+pw/2,gy-ph);c.quadraticCurveTo(gx+pw,gy-ph*.92,gx+pw,gy-ph*.55);c.lineTo(gx+pw,gy);c.fill();
 c.strokeStyle=GOLD;c.lineWidth=Math.max(.5,.35*k);c.stroke();
 if(e){e.fillStyle='rgba(255,190,110,.6)';e.fillRect(gx+pw*.2,gy-ph*.5,pw*.6,ph*.5)}
 for(const t of CS.towers)if(t[5]===4)tower(t);
 c.restore()}
function turret(c,e,x,y){const w=5,h=9;c.fillStyle='rgba(30,40,30,.18)';c.beginPath();c.ellipse(x+3,y+1,4,2,0,0,7);c.fill();
 const g=c.createLinearGradient(x-w/2,0,x+w/2,0);g.addColorStop(0,'#fff3f4');g.addColorStop(.6,'#f1d3d8');g.addColorStop(1,'#c9a3ab');c.fillStyle=g;c.fillRect(x-w/2,y-h,w,h);c.fillStyle='#f0c040';c.fillRect(x-w/2,y-h,w,.6);
 c.fillStyle='#2e3f72';c.fillRect(x-.5,y-h+2.5,1,2);if(e){e.fillStyle='rgba(255,205,120,.95)';e.fillRect(x-.5,y-h+2.5,1,2)}
 const rg=c.createLinearGradient(x-w/2,0,x+w/2,0);rg.addColorStop(0,'#6f9cf0');rg.addColorStop(.45,'#2f5ad0');rg.addColorStop(1,'#1a3a96');c.fillStyle=rg;c.beginPath();c.moveTo(x-w/2-.6,y-h);c.quadraticCurveTo(x-1,y-h-4,x,y-h-9);c.quadraticCurveTo(x+1,y-h-4,x+w/2+.6,y-h);c.fill();
 c.fillStyle='#f0c040';c.fillRect(x-.25,y-h-10.5,.5,1.6)}
/* ---------- land lookup from the real land boundaries ---------- */
/* a fast landOf for bulk use (placing ~300,000 trees): the lands drawn once into a coarse picture, one colour per land, read
   back per spot; spots outside every land fall back to the nearest land centre, as landOf does */
let LANDR=null;
function landFast(x,y){if(!LANDR){const K=.25,keys=Object.keys(OSM.lands),cw_=Math.ceil(W*K),ch_=Math.ceil(H*K),cv=document.createElement('canvas');cv.width=cw_;cv.height=ch_;const g=cv.getContext('2d');g.scale(K,K);
  keys.forEach((k,i)=>{g.fillStyle='rgb('+(i+1)+',0,0)';g.beginPath();OSM.lands[k].forEach(([px,py],j)=>j?g.lineTo(px,py):g.moveTo(px,py));g.closePath();g.fill()});
  LANDR={K,w:cw_,h:ch_,d:g.getImageData(0,0,cw_,ch_).data,keys}}
 const r=landRaster(x,y);if(r)return r;
 return landNear(x,y)}
function landRaster(x,y){if(!LANDR)landFast(-1e9,-1e9);const i=((y*LANDR.K|0)*LANDR.w+(x*LANDR.K|0))*4;if(x>=0&&y>=0&&i>=0&&i<LANDR.d.length&&LANDR.d[i+3]>250){const v=LANDR.d[i];if(v>0&&v<=LANDR.keys.length)return LANDR.keys[v-1]}return null}
function landNear(x,y){let b='ms',d0=1e9;for(const k in LANDS){if(k==='hub')continue;const d=Math.hypot(LANDS[k][1]-x,LANDS[k][2]-y);if(d<d0){d0=d;b=k}}return d0<140?b:null}
/* for each building: the raster's answer confirmed against that one land's outline (exact, and one test instead of all) */
function landBld(x,y){const r=landRaster(x,y);if(r)return ptIn(x,y,OSM.lands[r])?r:landOf(x,y);return landNear(x,y)}
function landOf(x,y){for(const k in OSM.lands)if(ptIn(x,y,OSM.lands[k]))return k;let b='ms',d0=1e9;for(const k in LANDS){if(k==='hub')continue;const d=Math.hypot(LANDS[k][1]-x,LANDS[k][2]-y);if(d<d0){d0=d;b=k}}return d0<140?b:null}
// buildings outside the park take their look from the nearest resort
function resortOf(x,y){let b=null,d0=330;for(const k in RESORTS){if(k==='mk')continue;const c=RESORTS[k].c,d=Math.hypot(c[0]-x,c[1]-y);if(d<d0){d0=d;b=k}}return b}
const LANDSTYLE={ // [walls], [roofs]
 cont:[['#f3f0e8','#e9e5db','#f7f5ef'],['#d6d2c6','#c4c9cf','#b8bcc0']],
 poly:[['#c9a878','#b8905e','#d8bd90','#e6d3ae'],['#7a5a3a','#8f624e','#6b4a30','#94703f']],
 gf:[['#fbf8f2','#f6f1e7','#ffffff'],['#c0463a','#b53f36','#cc5548']],
 ttc:[['#ece4d4','#e0d8c6'],['#5f8f8a','#7a9aa8','#b8603a']],
 wl:[['#8a5a3a','#9a6a45','#7a4f32','#a87a52'],['#3f6b4a','#4a7a55','#35593f']],   // log lodge, green roofs
 fw:[['#a9825a','#b8905e','#8a6a45'],['#6b4a30','#7a5a3a','#4a6a45']],             // cabins and the settlement
 ms:[['#f2dcc4','#f6e7b4','#cfe2d1','#e9c7c9','#c9dceb','#efd3a8','#d9c8e6','#f4efe3'],['#b5463f','#3d6aa8','#3f7a4f','#7b4a8c','#c98a2c','#4b5d73','#9b3b3b']],
 adv:[['#ead6ae','#e2c79a','#f0e2c4','#d9bf8f'],['#b8603a','#c9a45c','#a9523a','#8f6a3a']],
 fr:[['#b98352','#a06a42','#c8955f','#d2b48a'],['#6f4a2f','#8a5a3a','#5d4a3a','#7a3f2f']],
 lib:[['#b9563f','#efe8da','#a84a3a','#e6dccb','#4f6b8a'],['#566070','#3d4a5c','#6a5a4a','#4a4f58']],
 fan:[['#f4e8d6','#f1dcc8','#e8d9ef','#f6efe0'],['#6a4fb0','#3f6ad0','#b33a4a','#2f7a6a','#8a4fb0']],
 tom:[['#e4ebf3','#d6e0ec','#eef2f7'],['#9fbfe0','#c7d3e2','#7fa2c9','#b7c4d6']],
 /* Disneyland's lands that Magic Kingdom doesn't have, and California Adventure's */
 nos:[['#efe2cf','#e8c9b0','#d9b9a3','#f3e6d6','#c9a98f'],['#5a4f63','#6b4a3a','#3f5a5f','#7a4a3f']],     // French Quarter stucco, iron balconies
 bc:[['#a8875f','#9a7a52','#b8986a','#c2a77e'],['#5f6b3a','#6f4a2f','#4f5a35']],                          // bayou shacks
 tt:[['#fbd6e4','#ffe6a8','#c9e6f6','#d8f0c8','#f6c9a8'],['#e8507a','#3f8ad0','#f0a020','#5ab04a','#a050c0']], // cartoon colours
 gx:[['#d8c4a4','#cbb593','#e0cfb2'],['#b8a07a','#a58c66','#c9b28a']],                                    // Batuu's sandy spires
 bv:[['#f0e2cc','#e8d2b4','#f4ead8','#dcc8a8'],['#9a5a3a','#6a4a3a','#3f5a4a','#b0703f']],
 hl:[['#f3e4c8','#f2d6cf','#d9ebdf','#f6eedb','#ead8ab'],['#d6cab2','#c8b693','#e2d8c5','#bba47f']],                    // Hollywood Land: cream, rose and mint art-deco fronts, pale flat studio roofs
 av:[['#c9a27e','#bdb5a8','#d8c6a8','#a98b6b'],['#6a6f78','#8a5a40','#7a7f88','#5a5f68']],                    // Avengers Campus: old brick and concrete works buildings, metal and rust roofs
 cl:[['#e8b98a','#d9a070','#f0caa0','#c98a5a'],['#a8603a','#8a4a2f','#c0703f']],                          // Radiator Springs
 pp:[['#f4f0e6','#e8f0f6','#fbe6d6'],['#3f7fc0','#d9473f','#f0b030','#2f9a8a']],                         // the seaside pier
 pg:[['#f4ead6','#efe0c8','#e8f0e8'],['#3f8a8a','#c0563a','#5a7aa8']],
 gp:[['#a87a52','#9a6a45','#b88a5f'],['#4a6a45','#6b4a30','#3f5a3f']],
 sf:[['#f0dcd0','#e8ccc0','#f6e8e0','#d8b8a8'],['#c04050','#3f5a6a','#8a4a3f']],
 none:[['#d9d6cf','#cfccc4'],['#9aa0a6','#8d939a','#a8aaa6']]};
const hsh=i=>{i=(i*2654435761)>>>0;return(i^(i>>>15))>>>0};
function poly4(c,pts,fill){c.fillStyle=fill;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill()}
function bbox(p){let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const[x,y]of p){if(x<a)a=x;if(y<b)b=y;if(x>c)c=x;if(y>d)d=y}return[a,b,c,d]}
function pathOf(c,p,close){c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));if(close)c.closePath()}
function areaPath(c,a){c.beginPath();for(const ring of[a.o,...(a.i||[])]){ring.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath()}}
/* oblique extrusion of a real building footprint: roof lifted by its height, south-facing walls visible */
function extrude(c,e,poly,hh,wall,roof,o){o=o||{};const n=poly.length;
 /* the building hides the night lights of whatever is behind it (owner, 26 Nov 2026: "There are multiple buildings in magic kingdom where
    lights are shown through them at night"): the glow layer is its own canvas, so clear this building's whole silhouette from it first */
 if(e&&!o.keepGlow){e.save();e.globalCompositeOperation='destination-out';e.fillStyle='#000';const sub=P=>{e.beginPath();P.forEach(([x,y],i)=>i?e.lineTo(x,y):e.moveTo(x,y));e.closePath();e.fill()};
  sub(poly);sub(poly.map(([x,y])=>[x,y-hh]));for(let i=0;i<n;i++){const p=poly[i],q=poly[(i+1)%n];sub([p,q,[q[0],q[1]-hh],[p[0],p[1]-hh]])}e.restore()}let A=0;for(let i=0;i<n;i++){const p=poly[i],q=poly[(i+1)%n];A+=p[0]*q[1]-q[0]*p[1]}const sgn=A>0?1:-1;
 const walls=[];for(let i=0;i<n;i++){const p=poly[i],q=poly[(i+1)%n],dx=q[0]-p[0],dy=q[1]-p[1],L=Math.hypot(dx,dy)||1,nx=dy/L*sgn,ny=-dx/L*sgn;if(ny>0.02)walls.push([p,q,nx,ny,L])}
 walls.sort((u,v)=>Math.max(u[0][1],u[1][1])-Math.max(v[0][1],v[1][1]));
 for(const[p,q,nx,ny,L]of walls){const sh=.06-nx*.22-(1-ny)*.08;poly4(c,[p,q,[q[0],q[1]-hh],[p[0],p[1]-hh]],tone(wall,sh));
  if(L>3&&hh>3&&!o.noWin){const rows=Math.max(1,Math.floor(hh/3.6)),cols=Math.max(1,Math.floor(L/3.1));for(let r=0;r<rows;r++)for(let k=0;k<cols;k++){const t0=(k+.3)/cols,t1=(k+.7)/cols,v0=hh*(r+.32)/rows,v1=hh*(r+.68)/rows;
    const pts=[[p[0]+(q[0]-p[0])*t0,p[1]+(q[1]-p[1])*t0-v0],[p[0]+(q[0]-p[0])*t1,p[1]+(q[1]-p[1])*t1-v0],[p[0]+(q[0]-p[0])*t1,p[1]+(q[1]-p[1])*t1-v1],[p[0]+(q[0]-p[0])*t0,p[1]+(q[1]-p[1])*t0-v1]];
    poly4(c,pts,tone(o.win||'#4f6f96',sh*.5));if(e&&!o.noGlow&&(hsh(k*7+r*13+(p[0]|0))%10)<7)poly4(e,pts,'rgba(255,200,120,.9)')}}
  if(o.deco)o.deco(c,p,q,L,hh);
  c.strokeStyle=tone(roof,-.35);c.lineWidth=.35;c.beginPath();c.moveTo(p[0],p[1]-hh);c.lineTo(q[0],q[1]-hh);c.stroke()}
 const top=poly.map(([x,y])=>[x,y-hh]);const bb=bbox(top);
 const g=c.createLinearGradient(bb[0],bb[1],bb[2],bb[3]);g.addColorStop(0,tone(roof,.18));g.addColorStop(1,tone(roof,-.12));poly4(c,top,g);
 c.save();c.beginPath();top.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.clip();c.strokeStyle=tone(roof,.32);c.lineWidth=.9;c.stroke();
 if(o.ridge!==false){c.strokeStyle='rgba(0,0,0,.05)';c.lineWidth=.3;for(let y=bb[1]+3.4;y<bb[3];y+=3.4){c.beginPath();c.moveTo(bb[0],y);c.lineTo(bb[2],y);c.stroke()}}
 c.restore()}
// Main Street blocks are single footprints in the data; paint them as rows of individual storefront roofs
function storefronts(c,poly,hh,bb,seed){const top=poly.map(([x,y])=>[x,y-hh]),pal=LANDSTYLE.ms[1],R2=seeded(seed);c.save();pathOf(c,top,1);c.clip();
 const vertical=(bb[3]-bb[1])>(bb[2]-bb[0]);let p=vertical?bb[1]:bb[0];const end=vertical?bb[3]:bb[2];
 while(p<end){const w=5+R2()*6,col=tone(pal[(R2()*pal.length)|0],.22);c.fillStyle=col;if(vertical)c.fillRect(bb[0]-1,p-hh,bb[2]-bb[0]+2,w);else c.fillRect(p,bb[1]-hh-1,w,bb[3]-bb[1]+2);
  c.fillStyle='rgba(255,255,255,.35)';if(vertical)c.fillRect(bb[0]-1,p-hh,bb[2]-bb[0]+2,.5);else c.fillRect(p,bb[1]-hh-1,.5,bb[3]-bb[1]+2);
  // dormers and a few domes/cupolas
  if(R2()<.35){const cx_=vertical?(bb[0]+bb[2])/2:p+w/2,cy_=vertical?p+w/2-hh:(bb[1]+bb[3])/2-hh;c.fillStyle='#f6f1e6';c.fillRect(cx_-1,cy_-1.2,2,2);c.fillStyle='#4f6f96';c.fillRect(cx_-.5,cy_-.8,1,1)}
  p+=w}
 c.restore();c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=.7;pathOf(c,top,1);c.stroke()}
/* The Contemporary's tower: an A-frame. Sloping east and west sides lined with balconies, a narrow flat roof, and a
   glass end wall facing south, where the monorail goes in. Drawn on the tower's real footprint (bb) at height hh. */
function aframe(c,e,bb,hh){const[x0,y0,x1,y1]=bb,ins=(x1-x0)*.3,L=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
 const SW=[x0,y1],SE=[x1,y1],NW=[x0,y0],NE=[x1,y0],tSW=[x0+ins,y1-hh],tSE=[x1-ins,y1-hh],tNW=[x0+ins,y0-hh],tNE=[x1-ins,y0-hh];
 const slope=(a,b,ta,tb,col,line)=>{poly4(c,[a,b,tb,ta],col);const n=13;for(let i=1;i<n;i++){const p=L(a,ta,i/n),q=L(b,tb,i/n);c.strokeStyle=line;c.lineWidth=.9;c.beginPath();c.moveTo(...p);c.lineTo(...q);c.stroke();
   if(e){const m=Math.round(Math.hypot(q[0]-p[0],q[1]-p[1])/4);for(let k=0;k<m;k++)if(hsh(i*37+k*11)%10<6){const u=L(p,q,(k+.3)/m),v=L(p,q,(k+.7)/m);e.strokeStyle='rgba(255,205,130,.9)';e.lineWidth=.9;e.beginPath();e.moveTo(...u);e.lineTo(...v);e.stroke()}}}};
 slope(NW,SW,tNW,tSW,'#f6f3ec','#7f8fa6');slope(NE,SE,tNE,tSE,'#d5d1c7','#66758c');
 const g=c.createLinearGradient(tNW[0],0,tNE[0],0);g.addColorStop(0,'#ecebe6');g.addColorStop(1,'#c9cbcd');poly4(c,[tNW,tNE,tSE,tSW],g);
 // south end: glass in a white frame
 poly4(c,[SW,SE,tSE,tSW],'#f4f1ea');const in2=(p,q,t)=>L(p,q,t),a=in2(SW,SE,.1),b=in2(SW,SE,.9),ta=in2(tSW,tSE,.1),tb=in2(tSW,tSE,.9),g2=c.createLinearGradient(0,y1-hh,0,y1);g2.addColorStop(0,'#9fc3dc');g2.addColorStop(1,'#5f86a8');
 const A=L(a,ta,.04),B=L(b,tb,.04),TA=L(a,ta,.95),TB=L(b,tb,.95);poly4(c,[A,B,TB,TA],g2);if(e)poly4(e,[A,B,TB,TA],'rgba(255,214,150,.55)');
 c.strokeStyle='rgba(255,255,255,.7)';c.lineWidth=.5;for(let i=1;i<10;i++){const p=L(A,TA,i/10),q=L(B,TB,i/10);c.beginPath();c.moveTo(...p);c.lineTo(...q);c.stroke()}for(let i=1;i<6;i++){const p=L(A,B,i/6),q=L(TA,TB,i/6);c.beginPath();c.moveTo(...p);c.lineTo(...q);c.stroke()}
 const mx=(x0+x1)/2;c.fillStyle='#2c3644';c.fillRect(mx-6,y1-13,12,6)} // where the monorail beams pass through
/* TRON Lightcycle / Run: the show building is a big dark box, and out front the coaster runs under its famous canopy:
   a long, wavy, translucent shell of panels held up on slim supports, pale silver-blue by day and edged in blue and
   orange light at night. Both are drawn on their real OpenStreetMap outlines. */
const TRON_LIFT=7;
// the TRON show building and its canopy (the largest open roof just in front of it), from the map data
function tronParts(){const b=OSM.buildings.find(q=>/TRON/.test(q.n)&&q.k!=='roof');if(!b)return{};const T=bbox(b.p);let cv=null,best=0;
 for(const q of OSM.buildings){if(q.k!=='roof'||q.p.length<3)continue;const r=bbox(q.p),x=(r[0]+r[2])/2,y=(r[1]+r[3])/2,ar=(r[2]-r[0])*(r[3]-r[1]);if(x>T[0]-120&&x<T[2]&&y>T[1]+40&&y<T[3]+50&&ar>best){best=ar;cv=q}}return{b,cv}}
function tronCanopy(c,e,p,bb){const top=p.map(([x,y])=>[x,y-TRON_LIFT]),path=(ctx,pts)=>{ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath()};
 poly4(c,p,'rgba(20,30,50,.24)'); /* its shade on the ground */
 c.strokeStyle='#59616e';c.lineWidth=.55;for(let i=0;i<p.length;i+=7){const[x,y]=p[i];if(y<(bb[1]+bb[3])/2-6)continue;c.beginPath();c.moveTo(x,y);c.lineTo(x,y-TRON_LIFT);c.stroke()} /* supports along the front */
 const g=c.createLinearGradient(bb[0],bb[1]-TRON_LIFT,bb[2],bb[3]-TRON_LIFT);g.addColorStop(0,'rgba(226,236,246,.93)');g.addColorStop(.45,'rgba(160,184,212,.9)');g.addColorStop(.7,'rgba(214,226,240,.92)');g.addColorStop(1,'rgba(150,172,200,.9)');
 c.save();path(c,top);c.fillStyle=g;c.fill();c.clip();
 c.strokeStyle='rgba(55,75,105,.38)';c.lineWidth=.4;for(let x=bb[0]-30;x<bb[2]+10;x+=3.4){c.beginPath();c.moveTo(x,bb[1]-TRON_LIFT-4);c.quadraticCurveTo(x+9,(bb[1]+bb[3])/2-TRON_LIFT,x+16,bb[3]-TRON_LIFT+4);c.stroke()} /* the panel ribs, sweeping across */
 c.strokeStyle='rgba(255,255,255,.45)';c.lineWidth=2.2;for(const k of[.3,.62]){c.beginPath();for(let x=bb[0];x<=bb[2];x+=4){const y=bb[1]+(bb[3]-bb[1])*k+Math.sin(x/9)*4-TRON_LIFT;x===bb[0]?c.moveTo(x,y):c.lineTo(x,y)}c.stroke()} /* sheen */
 c.restore();c.strokeStyle='#4e6a8a';c.lineWidth=.7;path(c,top);c.stroke();
 if(e){e.lineJoin='round';e.strokeStyle='rgba(70,200,255,1)';e.lineWidth=1.3;path(e,top);e.stroke();
  e.save();path(e,top);e.clip();e.strokeStyle='rgba(70,160,255,.35)';e.lineWidth=.5;for(let x=bb[0]-30;x<bb[2]+10;x+=6.8){e.beginPath();e.moveTo(x,bb[1]-TRON_LIFT-4);e.quadraticCurveTo(x+9,(bb[1]+bb[3])/2-TRON_LIFT,x+16,bb[3]-TRON_LIFT+4);e.stroke()}e.restore();
  e.strokeStyle='rgba(255,140,50,.95)';e.lineWidth=1;e.beginPath();const n=top.length;for(let i=Math.floor(n*.55);i<Math.floor(n*.8);i++)i===Math.floor(n*.55)?e.moveTo(...top[i]):e.lineTo(...top[i]);e.stroke()}}
function tronBuilding(c,e,q,hh){extrude(c,e,q.p,hh,'#323a48','#252c38',{noWin:true,noGlow:true,ridge:false});if(e){const top=q.p.map(([x,y])=>[x,y-hh]);e.strokeStyle='rgba(70,200,255,.85)';e.lineWidth=.8;e.beginPath();top.forEach(([x,y],i)=>i?e.lineTo(x,y):e.moveTo(x,y));e.closePath();e.stroke()}}
function tent(c,x,y,r,h,col){c.fillStyle='rgba(30,50,20,.22)';c.beginPath();c.ellipse(x+r*.4,y+1,r*1.1,r*.45,0,0,7);c.fill();const n=10;for(let i=0;i<n;i++)poly4(c,[[x,y-h],[x-r+i*2*r/n,y],[x-r+(i+1)*2*r/n,y]],i%2?col:'#fff');c.fillStyle='#f0c040';c.fillRect(x-.3,y-h-3,.6,3)}
/* Space Mountain: one white cone rising straight from its round base (no separate disc under it), lit from the left,
   with ribs running from the top down to the rim, a pale band round the foot and its little blue lights along the bottom */
/* the dome's outline as drawn (round base seen at a slant, then the cone): shared by the dome, the PeopleMover beam's cut-out
   and the hidden PeopleMover cars, so the track runs right up to the dome and disappears exactly at its edge */
function domePath(p,x,y,R){const Hc=R*.95,t=R*.09;p.ellipse(x,y,R,R*.95,0,0,Math.PI);p.quadraticCurveTo(x-R*.52,y-Hc*.2,x-t,y-Hc);p.lineTo(x+t,y-Hc);p.quadraticCurveTo(x+R*.52,y-Hc*.2,x+R,y);p.closePath()}
const SMDOME=()=>{const q=OSM.buildings.find(q=>q.n==='Space Mountain');if(!q)return null;const b=bbox(q.p);return[(b[0]+b[2])/2,(b[1]+b[3])/2,(b[2]-b[0])/2]};
/* Space Mountain (owner, 26 Nov 2026: "Space mountain looks wonky"; it was a tall witch's hat with a dark disc beside it): a broad,
   fairly low white cone (about 300 ft across, 183 ft tall), its sides flaring out a little at the foot, white ribs running from the
   rim to a small flat top with a short spire, and the ring of white fins standing round its base */
function spaceDome(c,e,x,y,R,again){const Hc=R*.95,ry=R*.95,t=R*.09,A=(a)=>[x+R*Math.cos(a),y+ry*Math.sin(a)];
 if(!again){c.fillStyle='rgba(30,50,20,.14)';c.beginPath();c.ellipse(x+R*.22,y+ry*.16,R*1.06,ry*1.02,0,0,7);c.fill()} /* soft shadow toward the lower right, like the other buildings' */
 c.fillStyle='#d9dde2';c.beginPath();c.ellipse(x,y,R*1.04,ry*1.04,0,0,7);c.fill();c.strokeStyle='rgba(120,130,140,.35)';c.lineWidth=Math.max(.3,R*.01);c.stroke(); /* its round concrete plinth: the whole footprint, so no bare ground shows behind the lower cone */
 const g=c.createLinearGradient(x-R,0,x+R,0);g.addColorStop(0,'#ffffff');g.addColorStop(.45,'#f1f4f8');g.addColorStop(1,'#b4bdca');
 c.fillStyle=g;c.beginPath();domePath(c,x,y,R);c.fill();
 c.strokeStyle='rgba(150,160,175,.7)';c.lineWidth=Math.max(.3,R*.012);for(let k=1;k<24;k++){const a=k/24*Math.PI,[px,py]=A(a),tx=x+t*Math.cos(a)*1.0;c.beginPath();c.moveTo(px,py);c.quadraticCurveTo(x+(px-x)*.52,y-Hc*.2+(py-y)*.3,tx,y-Hc);c.stroke()}
 c.fillStyle='#e9edf2';c.beginPath();c.ellipse(x,y-Hc,t,t*.4,0,0,7);c.fill(); /* the flat top */
 c.strokeStyle='#d6dbe2';c.lineWidth=Math.max(.4,R*.02);c.beginPath();c.moveTo(x,y-Hc);c.lineTo(x,y-Hc-R*.22);c.stroke(); /* its spire */
 for(let k=0;k<=12;k++){const a=k/12*Math.PI,[px,py]=A(a),ox=Math.cos(a),oy=Math.sin(a)*.95,f=R*.07,h=R*.16; /* the fins at the foot */
  c.fillStyle=ox<-.2?'#ffffff':ox>.4?'#c5ccd6':'#e6eaf0';c.beginPath();c.moveTo(px-oy*f*.25,py+ox*f*.25*.95);c.lineTo(px+ox*f,py+oy*f);c.lineTo(px+ox*f*.2,py+oy*f*.2-h);c.lineTo(px+oy*f*.25,py-ox*f*.25*.95);c.closePath();c.fill()}
 c.strokeStyle='#cfd5de';c.lineWidth=R*.05;c.beginPath();c.ellipse(x,y-R*.02,R*.985,ry*.97,0,.05,Math.PI-.05);c.stroke();
 e.fillStyle='rgba(140,200,255,.8)';for(let k=2;k<24;k+=2){const[px,py]=A(k/24*Math.PI);e.fillRect(px-.4,py-1.6,.8,1.6)}e.fillStyle='rgba(200,230,255,.9)';e.beginPath();e.arc(x,y-Hc-R*.22,R*.025+.3,0,7);e.fill()}
/* Test Track as it looks now: a round show building with dark walls and a white roof in pie-slice panels, and its outdoor
   track (OSM.routes.testtrack) on white stilts - round the building's rim and out to the loop over a round pad with a blue
   disc painted on it. The track is painted in short pieces so the building hides the part behind it */
function ttBuilding(c,e,q,bb,S2){const hh=13*S2,x=(bb[0]+bb[2])/2,y=(bb[1]+bb[3])/2;extrude(c,e,q.p,hh,'#2e3238','#e6e9ec',{noWin:true,ridge:false});
 const n=q.p.length;for(let i=0;i<n;i+=Math.max(1,Math.round(n/14))){const[a,b]=q.p[i],[a2,b2]=q.p[(i+Math.max(1,Math.round(n/28)))%n];c.fillStyle=(i/Math.max(1,Math.round(n/14)))%2?'rgba(120,128,140,.16)':'rgba(255,255,255,.18)';
  c.beginPath();c.moveTo(x,y-hh);c.lineTo(a,b-hh);c.lineTo(a2,b2-hh);c.closePath();c.fill()}
 c.strokeStyle='rgba(110,118,128,.55)';c.lineWidth=.35;for(let i=0;i<n;i+=Math.max(1,Math.round(n/14))){c.beginPath();c.moveTo(x,y-hh);c.lineTo(q.p[i][0],q.p[i][1]-hh);c.stroke()}
 c.fillStyle='#9aa2ac';for(let i=0;i<12;i++){const a=i*2.4,r=(bb[2]-bb[0])*.18*(1+(i%3)*.5);c.fillRect(x+Math.cos(a)*r-.8,y-hh+Math.sin(a)*r-.6,1.6,1.2)}
 e.fillStyle='rgba(80,170,255,.55)';for(let i=0;i<n;i+=2){const[a,b]=q.p[i];if(b>y)e.fillRect(a-.4,b-hh*.55,.8,.8)}}
const TT_E=()=>4.5*OSM.S*.78;
const TTSKIP=(()=>{const t=OSM.routes&&OSM.routes.testtrack,q=OSM.buildings.find(q=>q.n==='Test Track');if(!t||!q)return()=>false;const B=[bbox(t),bbox(q.p)];
 return bb=>B.some(b=>Math.abs(bb[0]-b[0])<7&&Math.abs(bb[1]-b[1])<7&&Math.abs(bb[2]-b[2])<7&&Math.abs(bb[3]-b[3])<7)})();
function ttPad(c){const t=OSM.routes&&OSM.routes.testtrack;if(!t)return;const lp=t.filter(p=>p[0]>t[0][0]+90);if(lp.length<6)return;const b=bbox(lp),x=(b[0]+b[2])/2,y=(b[1]+b[3])/2,r=Math.min(b[2]-b[0],b[3]-b[1])/2;
 c.fillStyle='#8e9196';c.beginPath();c.arc(x,y,r*.95,0,7);c.fill();c.fillStyle='#2f6fc0';c.beginPath();c.arc(x,y,r*.48,0,7);c.fill();
 c.strokeStyle='rgba(220,236,255,.85)';c.lineWidth=.9;for(const k of[.18,.3,.4]){c.beginPath();c.arc(x,y,r*k,-.4,4.4);c.stroke()}}
function ttTrack(c,e,B,vis){const t=OSM.routes&&OSM.routes.testtrack;if(!t||!vis(bbox(t)))return;const E=TT_E();
 for(let i=0;i<t.length-1;i+=4){const seg=t.slice(i,Math.min(t.length,i+5));let ym=-1e9;for(const p of seg)ym=Math.max(ym,p[1]);
  B.push({y:ym,f:()=>{c.lineCap='round';c.lineJoin='round';c.strokeStyle='rgba(30,35,40,.22)';c.lineWidth=2.6;c.beginPath();seg.forEach(([x,y],j)=>j?c.lineTo(x+E*.5,y):c.moveTo(x+E*.5,y));c.stroke();
   c.strokeStyle='#e9ecef';c.lineWidth=.55;for(const[x,y]of seg.slice(0,-1)){c.beginPath();c.moveTo(x,y);c.lineTo(x,y-E);c.stroke()}
   for(const[col,w]of[['#7d858f',2.6],['#cfd4da',1.9],['#3d434b',.35]]){c.strokeStyle=col;c.lineWidth=w;c.beginPath();seg.forEach(([x,y],j)=>j?c.lineTo(x,y-E):c.moveTo(x,y-E));c.stroke()}
   e.fillStyle='rgba(90,180,255,.75)';for(const[x,y]of seg)e.fillRect(x-.35,y-E-.35,.7,.7)}})}}
/* ---------- the Disney Skyliner ----------
   Its cables (OSM.skyliner.lines, each a pair a few metres apart, carried about 12 m up) and its pylons, painted with the
   other elevated tracks; the cabins ride them live (drawSkyliner in render.js). skyOff gives a line moved sideways by o,
   used for each of the pair */
const SKY_E=()=>12*OSM.S*.78;
function skyOff(p,o){return p.map((q,i)=>{const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1;return[q[0]-dy/L*o,q[1]+dx/L*o]})}
function skylinerArt(c,e,vis){const S=OSM.skyliner;if(!S)return;const E=SKY_E();
 for(const[x,y]of S.pylons){if(!vis([x-6,y-E-6,x+6,y+6]))continue;let best=1e9,an=0;for(const L of S.lines)for(let i=0;i<L.p.length-1;i++){const[a,b]=[L.p[i],L.p[i+1]],mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,d=(mx-x)**2+(my-y)**2;if(d<best){best=d;an=Math.atan2(b[1]-a[1],b[0]-a[0])}}
  const px=-Math.sin(an)*4,py=Math.cos(an)*4;c.fillStyle='rgba(30,40,40,.18)';c.beginPath();c.ellipse(x+1.5,y+.5,2.2,.9,0,0,7);c.fill();
  c.strokeStyle='#8c949d';c.lineWidth=1.3;c.beginPath();c.moveTo(x,y);c.lineTo(x,y-E);c.stroke();c.strokeStyle='#6f7780';c.lineWidth=.9;c.beginPath();c.moveTo(x-px,y-E-py);c.lineTo(x+px,y-E+py);c.stroke()}
 for(const L of S.lines){if(!vis(bbox(L.p)))continue;for(const o of[-3,3]){const q=skyOff(L.p,o);c.strokeStyle='rgba(30,40,40,.12)';c.lineWidth=.5;c.beginPath();q.forEach(([x,y],i)=>i?c.lineTo(x+2,y):c.moveTo(x+2,y));c.stroke();
  c.strokeStyle='rgba(55,60,68,.9)';c.lineWidth=.45;c.beginPath();q.forEach(([x,y],i)=>i?c.lineTo(x,y-E):c.moveTo(x,y-E));c.stroke()}}}
/* ---------- EPCOT ----------
   Its own look: Future World's white and silver show buildings, each World Showcase pavilion in its country's colours
   (found from the pavilion buildings' names in the map data), and Spaceship Earth as a faceted silver sphere. */
const EP_PAV=[['mexico','Mexico',/^Mexico Pavilion$/],['norway','Norway',/^Norway Pavilion$/],['china','China',/^China Pavilion$/],['germany','Germany',/^Germany Pavilion$/],
 ['italy','Italy',/^Tutto Italia|^Via Napoli/],['usa','The American Adventure',/^The American Adventure$/],['japan','Japan',/^Japan Pavilion$/],['morocco','Morocco',/^Restaurant Marrakesh$|^Spice Road Table$/],
 ['france','France',/^Impressions de France|^Souvenirs de France$/],['uk','United Kingdom',/^Rose & Crown/],['canada','Canada',/^Canada Far and Wide$/]];
const EPCOT=(()=>{if(!EPR||!OSM.epcot)return null;const pav=[];
 for(const[k,n,re]of EP_PAV){const bs=OSM.buildings.filter(b=>re.test(b.n)&&b.p.length>2);if(!bs.length)continue;let x=0,y=0;for(const b of bs){const r=bbox(b.p);x+=(r[0]+r[2])/2;y+=(r[1]+r[3])/2}pav.push({k,n,x:x/bs.length,y:y/bs.length})}
 let lag=OSM.places.epcot,best=0;for(const w of OSM.areas){if(w.k!=='water'||!(w.o[0][0]>EPR[0]&&w.o[0][1]>EPR[1]))continue;let A=0,X=0,Y=0;w.o.forEach(([x0,y0],i)=>{const[x1,y1]=w.o[(i+1)%w.o.length],f=x0*y1-x1*y0;A+=f;X+=(x0+x1)*f;Y+=(y0+y1)*f});if(Math.abs(A)>best){best=Math.abs(A);lag=[X/3/A,Y/3/A]}} /* World Showcase Lagoon: the biggest body of water in Epcot, labelled at its middle */
 return{pav,c:lag,sse:OSM.places.sse}})();
Object.assign(LANDSTYLE,{
 ep_fw:[['#eef1f5','#e2e7ee','#f6f7f9','#d9e0e8'],['#c3ccd7','#d8dfe7','#aab8c7','#e6ebf0']],
 ep_mexico:[['#d9a066','#e2b47e','#c98a4b'],['#8d5a3a','#a8693f']],ep_norway:[['#a5523a','#d8c9a8','#8a4a35'],['#3c4a3a','#4a3a2e']],
 ep_china:[['#c23b2b','#e6d2a8','#b23328'],['#2f6b5a','#d9a441','#2a5a4c']],ep_germany:[['#efe3c8','#d9b98a','#f2e6cf','#e8cfa6'],['#9b3d2b','#7a3a2a','#a8523a']],
 ep_italy:[['#e8c9a0','#d7a77b','#efd9b8'],['#b4553a','#a8483a']],ep_usa:[['#c8724f','#b9633f','#e9dfcf'],['#5b6b7a','#4f5a66']],
 ep_japan:[['#efe8dc','#e6dccb','#d8cbb5'],['#3b4148','#a8372d','#454b52']],ep_morocco:[['#e8d5b0','#d9c19a','#efe2c6'],['#3e8a7a','#4a9a88']],
 ep_france:[['#e6dccb','#efe6d6','#ddd0bb'],['#4f5966','#5a6470']],ep_uk:[['#d8cbb0','#8a5a45','#e6dccb','#7a4f3c'],['#5a5e66','#4a4e56','#6a4a3a']],
 ep_canada:[['#9a6a4a','#c9b79a','#8a5a3a'],['#4f6b4f','#3f5a45','#6a4a3a']]});
// which Epcot style a point takes: the nearest pavilion, Future World inside the park, or plain backstage grey outside it
function epLand(x,y){if(!EPCOT||x<EPR[0]||y<EPR[1]||x>EPR[2]||y>EPR[3])return null;if(!ptIn(x,y,OSM.epcot))return'none';
 let b=null,d0=95;for(const p of EPCOT.pav){const d=Math.hypot(p.x-x,p.y-y);if(d<d0){d0=d;b=p.k}}return b?'ep_'+b:'ep_fw'}
// Spaceship Earth: a silver geodesic sphere on its legs. At night it is lit softly from below; its twinkling lights are drawn live each frame (sseNight in render.js)
let SSE_AT=null;
function spaceshipEarth(c,e,x,y,R,S2){const yc=y-R*.25-R*S2*1.05;SSE_AT={x,yc,R};
 c.fillStyle='rgba(30,50,40,.25)';c.beginPath();c.ellipse(x+R*.7,y+R*.25,R*1.1,R*.55,0,0,7);c.fill();
 c.strokeStyle='#6d7682';c.lineWidth=R*.12;for(const dx of[-.45,.45,0]){c.beginPath();c.moveTo(x+dx*R,y+(dx?0:R*.25));c.lineTo(x+dx*R*.5,yc+R*.6);c.stroke()}
 const g=c.createRadialGradient(x-R*.4,yc-R*.45,R*.05,x,yc,R);g.addColorStop(0,'#ffffff');g.addColorStop(.45,'#d4dae2');g.addColorStop(.85,'#8f9aa8');g.addColorStop(1,'#727d8c');
 c.fillStyle=g;c.beginPath();c.arc(x,yc,R,0,7);c.fill();
 c.save();c.beginPath();c.arc(x,yc,R,0,7);c.clip();const s=R/6.5;c.strokeStyle='rgba(80,92,110,.32)';c.lineWidth=Math.max(.2,R*.012);
 for(const a of[0,Math.PI/3,-Math.PI/3]){const ca=Math.cos(a),sa=Math.sin(a);for(let k=-8;k<=8;k++){const ox=-sa*k*s,oy=ca*k*s;c.beginPath();c.moveTo(x+ox-ca*R*1.2,yc+oy-sa*R*1.2);c.lineTo(x+ox+ca*R*1.2,yc+oy+sa*R*1.2);c.stroke()}}
 c.restore();c.strokeStyle='#66717f';c.lineWidth=Math.max(.3,R*.02);c.beginPath();c.arc(x,yc,R,0,7);c.stroke();
 if(e){const h=e.createRadialGradient(x,yc,R*.2,x,yc,R*1.25);h.addColorStop(0,'rgba(110,90,200,.07)');h.addColorStop(.8,'rgba(70,110,220,.12)');h.addColorStop(1,'rgba(80,140,255,0)');e.fillStyle=h;e.beginPath();e.arc(x,yc,R*1.12,0,7);e.fill();
  /* uplighting on the lower half, from the lights round its base */
  const u=e.createLinearGradient(0,yc+R,0,yc-R*.2);u.addColorStop(0,'rgba(120,110,255,.16)');u.addColorStop(1,'rgba(120,110,255,0)');e.save();e.beginPath();e.arc(x,yc,R,0,7);e.clip();e.fillStyle=u;e.fillRect(x-R,yc-R,R*2,R*2);e.restore()}}
/* ---------- the Epcot resorts on Crescent Lake: Yacht Club, Beach Club, BoardWalk, Swan and Dolphin ----------
   Each takes its real colours: the Yacht Club grey-blue clapboard with white trim, the Beach Club sea-foam clapboard, the
   BoardWalk's mix of seaside facades under green roofs, and the Swan and Dolphin (Michael Graves) coral and turquoise with
   their wave bands. The Dolphin gets its triangle tower and two dolphin statues, the Swan its arched centre block with a
   swan at each end; the Yacht Club its lighthouse, Stormalong Bay its shipwreck, and the BoardWalk its wooden boardwalk. */
const CRES=(()=>{const C=OSM.crescent;if(!C||!C.lake)return null;const R=[['yc',/Yacht/],['bcv',/Beach Club Villas/],['bc',/Beach Club/],['bwv',/BoardWalk Villas/],['bwi',/BoardWalk|Boardwalk Joe/],['swr',/Swan Reserve/],['swan',/World Swan/],['dol',/Dolphin/]],res=[];
 for(const q of OSM.buildings){if(!q.n||q.p.length<3)continue;const m=R.find(([k,re])=>re.test(q.n));if(!m)continue;const bb=bbox(q.p);res.push({k:m[0],q,bb,c:[(bb[0]+bb[2])/2,(bb[1]+bb[3])/2]})}
 if(!res.length)return null;let box=[1e9,1e9,-1e9,-1e9];for(const r of res){box=[Math.min(box[0],r.bb[0]),Math.min(box[1],r.bb[1]),Math.max(box[2],r.bb[2]),Math.max(box[3],r.bb[3])]}
 return{res,box,bw:C.bw,lake:C.lake,storm:C.storm,luna:C.luna}})();
/* which of those resorts a building belongs to: the one whose footprint it is in, or the nearest one close by */
/* Disney Springs: inside its outline the shops get the district's mix of brick, cream, mustard and painted clapboard (garages stay grey) */
const DSBB=OSM.springs?bbox(OSM.springs):null;
function dsOf(x,y,k){return DSBB&&k!=='parking'&&x>=DSBB[0]&&y>=DSBB[1]&&x<=DSBB[2]&&y<=DSBB[3]&&ptIn(x,y,OSM.springs)?'ds':null}
function cresOf(x,y){if(!CRES||x<CRES.box[0]-60||y<CRES.box[1]-60||x>CRES.box[2]+60||y>CRES.box[3]+60)return null;
 for(const r of CRES.res)if(x>=r.bb[0]&&x<=r.bb[2]&&y>=r.bb[1]&&y<=r.bb[3]&&ptIn(x,y,r.q.p))return r.k;
 let b=null,d0=110;for(const r of CRES.res){const d=Math.hypot(r.c[0]-x,r.c[1]-y);if(d<d0){d0=d;b=r.k}}return b}
Object.assign(LANDSTYLE,{
 yc:[['#a9b4bf','#a0acb8','#b3bdc7'],['#5c6671','#66707b','#545e69']],
 bc:[['#97cfc1','#8cc8ba','#a3d6c9'],['#e4e8ea','#d6dde2']],
 bcv:[['#bcdfe4','#f1e4b4','#c7e3cf','#f0d2c2'],['#d6dde2','#c3ccd3']],
 ds:[['#b5523b','#a8462f','#efe2c4','#e2b44c','#7fb3b0','#f4efe4','#c98a5a','#6f8fb5'],['#5a5f68','#7b4b3a','#4f6f78','#8a6a4a','#6a7a5a']],
 bwi:[['#f0e4c6','#e8d4a6','#efe9da','#c96b52'],['#6f9a72','#5f8b66','#7aa37c']],
 bwv:[['#c75d4b','#e9c47c','#a3bfcc','#efc6a4','#ece4cf','#8fb59d'],['#6f9a72','#b45a4c','#5f8b66']],
 dol:[['#f09d84','#ea8e74'],['#f2b3a0','#eaa792']],
 swan:[['#f7f0e6','#f2e9dc'],['#ef9a80','#38b4ae']],
 swr:[['#ece9e3','#ddd9d1'],['#8c949c','#7d858d']]});
/* wall decoration per resort, drawn on each visible wall by extrude(): clapboard lines and white trim, or the Graves wave bands */
function cresDeco(k){
 if(k==='yc'||k==='bc'||k==='bcv'||k==='bwi')return(c,p,q,L,hh)=>{c.strokeStyle='rgba(255,255,255,.28)';c.lineWidth=.2;for(let v=1.2;v<hh;v+=1.2){c.beginPath();c.moveTo(p[0],p[1]-v);c.lineTo(q[0],q[1]-v);c.stroke()}
  c.strokeStyle='#fbfbf8';c.lineWidth=.7;c.beginPath();c.moveTo(p[0],p[1]-hh+.35);c.lineTo(q[0],q[1]-hh+.35);c.stroke();c.lineWidth=.5;c.beginPath();c.moveTo(p[0],p[1]);c.lineTo(p[0],p[1]-hh);c.moveTo(q[0],q[1]);c.lineTo(q[0],q[1]-hh);c.stroke()};
 if(k==='dol')return(c,p,q,L,hh)=>{ /* the Dolphin: big turquoise banana leaves hanging down each wall from a turquoise cornice */
  poly4(c,[[p[0],p[1]-hh],[q[0],q[1]-hh],[q[0],q[1]-hh*.9],[p[0],p[1]-hh*.9]],'#2fa9a3');const n=Math.max(1,Math.round(L/7));
  for(let i=0;i<n;i++){const t=(i+.5)/n,x=p[0]+(q[0]-p[0])*t,y=p[1]+(q[1]-p[1])*t,y0=y-hh*.9,y1=y-hh*.42,w=Math.min(2.6,L/n*.38);c.fillStyle='#38b3ac';c.beginPath();c.moveTo(x,y0);c.quadraticCurveTo(x-w*1.4,(y0+y1)/2,x,y1);c.quadraticCurveTo(x+w*1.4,(y0+y1)/2,x,y0);c.fill();
   c.strokeStyle='#1f8c86';c.lineWidth=.25;c.beginPath();c.moveTo(x,y0);c.lineTo(x,y1);for(let k=1;k<5;k++){const yy=y0+(y1-y0)*k/5;c.moveTo(x,yy);c.lineTo(x-w*.9,yy+1.2);c.moveTo(x,yy);c.lineTo(x+w*.9,yy+1.2)}c.stroke()}
  c.fillStyle='#2fa9a3';poly4(c,[p,q,[q[0],q[1]-hh*.05],[p[0],p[1]-hh*.05]],'#2fa9a3')};
 if(k==='swan')return(c,p,q,L,hh)=>{const band=(f,col,w,amp)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();const n=Math.max(2,Math.ceil(L/1.5));for(let i=0;i<=n;i++){const t=i/n,x=p[0]+(q[0]-p[0])*t,y=p[1]+(q[1]-p[1])*t-hh*f+Math.sin(t*L/4.5*6.283)*amp;i?c.lineTo(x,y):c.moveTo(x,y)}c.stroke()};
  band(.9,'#2fa9a3',Math.max(.6,hh*.07),hh*.03);band(.78,k==='swan'?'#ef9a80':'#f7e7d2',Math.max(.4,hh*.04),hh*.025);c.fillStyle='#2fa9a3';poly4(c,[p,q,[q[0],q[1]-hh*.06],[p[0],p[1]-hh*.06]],'#2fa9a3')};
 return null}
/* a dolphin statue: head down on its plinth, body arching up to a fanned tail */
function dolphinStatue(c,x,y,h,flip){const s=flip?-1:1,w=h*.32;c.save();c.translate(x,y);c.scale(s,1);
 c.fillStyle='#e9ddc8';c.fillRect(-w*.6,-h*.08,w*1.2,h*.08);
 const g=c.createLinearGradient(-w,0,w,0);g.addColorStop(0,'#5fd0c8');g.addColorStop(1,'#1f8f8a');c.fillStyle=g;
 c.beginPath();c.moveTo(-w*.15,-h*.08);c.bezierCurveTo(-w*1.1,-h*.35,-w*.9,-h*.8,w*.05,-h*.86);c.bezierCurveTo(w*.35,-h*.7,w*.1,-h*.45,w*.45,-h*.12);c.closePath();c.fill();
 c.beginPath();c.moveTo(w*.05,-h*.84);c.lineTo(-w*.55,-h*1.02);c.lineTo(-w*.05,-h*.9);c.lineTo(w*.45,-h*1.04);c.closePath();c.fill();
 c.fillStyle='#173d3b';c.beginPath();c.arc(-w*.05,-h*.2,Math.max(.25,w*.07),0,7);c.fill();c.restore()}
/* a swan statue: white body, S-curved neck, orange-gold beak */
function swanStatue(c,x,y,h,flip){const s=flip?-1:1;c.save();c.translate(x,y);c.scale(s,1);const w=h*.55;
 c.fillStyle='#e9ddc8';c.fillRect(-w*.7,-h*.06,w*1.4,h*.06);
 c.fillStyle='#fbfaf6';c.beginPath();c.moveTo(-w*.8,-h*.12);c.bezierCurveTo(-w*.7,-h*.5,w*.3,-h*.55,w*.75,-h*.3);c.lineTo(w*.55,-h*.12);c.closePath();c.fill();
 c.strokeStyle='#fbfaf6';c.lineWidth=Math.max(.5,h*.11);c.lineCap='round';c.beginPath();c.moveTo(-w*.45,-h*.35);c.bezierCurveTo(-w*.95,-h*.6,-w*.1,-h*.8,-w*.45,-h*.98);c.stroke();
 c.fillStyle='#e9a23b';c.beginPath();c.moveTo(-w*.48,-h*.99);c.lineTo(-w*.82,-h*.93);c.lineTo(-w*.48,-h*.91);c.fill();
 c.strokeStyle='rgba(120,130,140,.45)';c.lineWidth=Math.max(.2,h*.03);c.beginPath();c.moveTo(-w*.4,-h*.3);c.quadraticCurveTo(0,-h*.42,w*.5,-h*.28);c.stroke();c.restore()}
/* the Dolphin as built (as seen from the Swan across the causeway): a long 12-storey coral block running north-east to
   south-west, with the great turquoise pyramid (78 m, a grid of square windows and a tall dark glass panel in its middle)
   standing on its lake side (south-east) and rising high over it. Lower wings reach toward the lake, each ending in a round
   turquoise tower topped by a shell basin; a 17 m dolphin stands on the shells of the two outer towers. The tiered shell
   fountain is at the foot of the pyramid. The lobby on the north-west side is low. OSM has no heights for it, so the parts are
   placed by hand from the footprint's bbox corner (2879,6245 in today's data) so they follow it. */
function dolphinResort(c,e,q,S2){const bb=bbox(q.p),P=(x,y)=>[bb[0]+x-2879,bb[1]+y-6245],deco=cresDeco('dol'),main=40*S2,wing=28*S2,
  u=[.723,-.691],n=[.691,.723],add=(p,v,k)=>[p[0]+v[0]*k,p[1]+v[1]*k]; /* u: along the block toward the north-east; n: toward the lake */
 const W='#f09d84',R='#f3c3b0',ex=(pts,h)=>extrude(c,e,pts,h,W,R,{deco,ridge:false}),tw=(p,top,dol)=>dolphinTowerEnd(c,e,p,top,dol,S2);
 ex(q.p,10*S2); /* the low lobby and the base of everything */
 ex([P(2879,6426),P(3068,6245),P(3081,6259),P(2892,6440)],main); /* the long block */
 ex([P(3052,6287),P(3066,6273),P(3095,6303),P(3081,6317)],wing);tw(P(3088,6310),wing,'ne'); /* the north-east wing and its tower */
 const C=[P(2942,6366),P(3004,6307),P(3042,6347),P(2980,6405)];ex(C,wing); /* the lower wings either side of the pyramid */
 tw(C[2],wing,false);
 const mid=add([(C[2][0]+C[3][0])/2,(C[2][1]+C[3][1])/2],n,-4);
 dolphinPyramid(c,e,add(mid,u,-30),add(mid,u,30),[-n[0]*52,-n[1]*52],78*S2);
 {let fp=add(mid,n,9),best=60;for(const w of OSM.areas||[]){if(w.k!=='water')continue;const b=bbox(w.o||w.p||w);if(b[2]-b[0]>45||b[3]-b[1]>45)continue;const cx=(b[0]+b[2])/2,cy=(b[1]+b[3])/2,dd=Math.hypot(cx-fp[0],cy-fp[1]);if(dd<best){best=dd;fp=[cx,cy+2]}}
  shellFountain(c,e,fp,S2)} /* in the round pool of the driveway circle in front (the nearest small pool), or just in front of the pyramid */
 tw(C[3],wing,false);
 ex([P(2920,6412),P(2949,6443),P(2935,6456),P(2907,6426)],wing);tw(P(2942,6450),wing,'sw')} /* the south-west wing, in front */
/* one of the round turquoise towers at a wing's lake end: a little taller than the wing, white balcony rails, a shell basin on
   top, and on the outer two a dolphin standing in the shell */
function dolphinTowerEnd(c,e,p,wingH,dol,S2){const r=5.5,h=wingH+6,x=p[0],y=p[1];
 c.fillStyle='rgba(40,30,20,.2)';c.beginPath();c.ellipse(x+r*.6,y+.8,r*1.3,r*.45,0,0,7);c.fill();
 const g=c.createLinearGradient(x-r,0,x+r,0);g.addColorStop(0,'#7fd0c2');g.addColorStop(.55,'#4fb3a5');g.addColorStop(1,'#2f8f84');c.fillStyle=g;
 c.beginPath();c.moveTo(x-r,y);c.lineTo(x-r,y-h);c.ellipse(x,y-h,r,r*.4,0,Math.PI,0,true);c.lineTo(x+r,y);c.ellipse(x,y,r,r*.4,0,0,Math.PI);c.fill();
 c.strokeStyle='rgba(255,255,255,.7)';c.lineWidth=.35;for(let v=3;v<h-1;v+=3.2){c.beginPath();c.ellipse(x,y-v,r,r*.4,0,0,Math.PI);c.stroke()}
 if(e){e.fillStyle='rgba(255,205,130,.6)';for(let v=4;v<h-2;v+=3.2)e.fillRect(x-r*.5,y-v,r,1)}
 /* the shell basin: a wide fluted cup */
 const cy=y-h,cw=r*1.7,ch=r*1.1;c.fillStyle='#3f978c';c.beginPath();c.moveTo(x-r*.55,cy);c.lineTo(x-cw,cy-ch);c.lineTo(x+cw,cy-ch);c.lineTo(x+r*.55,cy);c.fill();
 c.fillStyle='#5fbfb2';c.beginPath();c.ellipse(x,cy-ch,cw,cw*.32,0,0,7);c.fill();c.strokeStyle='#2f7f76';c.lineWidth=.3;for(let k=-3;k<=3;k++){c.beginPath();c.moveTo(x+k*r*.17,cy);c.lineTo(x+k*cw/3.2,cy-ch);c.stroke()}
 if(dol)dolphinStatue(c,x,cy-ch+.5,17*S2*2,dol==='ne')}
/* the pyramid: base front edge L–R on the ground facing the lake, back edge moved by back; apex over the base's middle. The
   near (south-west) side and the front face show; a grid of square windows, and the tall dark glass panel in the middle */
function dolphinPyramid(c,e,Lp,Rp,back,H){const BL=[Lp[0]+back[0],Lp[1]+back[1]],BR=[Rp[0]+back[0],Rp[1]+back[1]],
  ctr=[(Lp[0]+Rp[0]+BL[0]+BR[0])/4,(Lp[1]+Rp[1]+BL[1]+BR[1])/4],A=[ctr[0],ctr[1]-H],
  F=(s,v)=>[(1-v)*(Lp[0]+(Rp[0]-Lp[0])*s)+v*A[0],(1-v)*(Lp[1]+(Rp[1]-Lp[1])*s)+v*A[1]]; /* a point on the front face */
 poly4(c,[Rp,BR,A],'#3f9a86');poly4(c,[BL,Lp,A],'#7fcfb6');
 /* the near side's windows too (no glass panel there) */
 {const G=(s,v)=>[(1-v)*(BL[0]+(Lp[0]-BL[0])*s)+v*A[0],(1-v)*(BL[1]+(Lp[1]-BL[1])*s)+v*A[1]];c.save();pathOf(c,[BL,Lp,A],1);c.clip();
  for(let r=0;r<26;r++){const v=(r+.4)/26,cols=Math.max(1,Math.round(18*(1-v)));for(let k=0;k<cols;k++){const p=G((k+.5)/cols,v),q2=G((k+.85)/cols,v+.45/26),w=Math.max(.6,Math.abs(q2[0]-p[0])),h=Math.max(.6,Math.abs(q2[1]-p[1]));c.fillStyle='#3d7a6c';c.fillRect(p[0],p[1]-h,w,h);
   if(e&&hsh(k*5+r*11)%10<6){e.fillStyle='rgba(255,205,130,.85)';e.fillRect(p[0],p[1]-h,w,h)}}}c.restore()}
 poly4(c,[Lp,Rp,A],'#63bba2');
 const face=[Lp,Rp,A];c.save();pathOf(c,face,1);c.clip();
 const rows=26;for(let r=0;r<rows;r++){const v=(r+.4)/rows,cols=Math.max(1,Math.round(22*(1-v)));for(let k=0;k<cols;k++){const s=(k+.5)/cols;if(s>.36&&s<.64&&v>.22&&v<.62)continue;
  const p=F(s,v),q2=F(s+.35/cols,v+.45/rows),w=Math.max(.6,Math.abs(q2[0]-p[0])),h=Math.max(.6,Math.abs(q2[1]-p[1]));c.fillStyle='#2c5d55';c.fillRect(p[0],p[1]-h,w,h);
  if(e&&hsh(k*7+r*13)%10<6){e.fillStyle='rgba(255,205,130,.85)';e.fillRect(p[0],p[1]-h,w,h)}}}
 const gl=[F(.36,.22),F(.64,.22),F(.64,.62),F(.36,.62)];poly4(c,gl,'#1f2f45');c.strokeStyle='rgba(140,170,210,.45)';c.lineWidth=.25;
 for(let k=1;k<8;k++){const a=F(.36+.28*k/8,.22),b=F(.36+.28*k/8,.62);c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke()}for(let k=1;k<10;k++){const a=F(.36,.22+.4*k/10),b=F(.64,.22+.4*k/10);c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke()}
 if(e)poly4(e,gl,'rgba(255,215,150,.55)');
 /* the slit window high in the middle, and the coral cornice at the base */
 poly4(c,[F(.47,.7),F(.53,.7),F(.53,.84),F(.47,.84)],'#3a4f6a');c.restore();
 c.strokeStyle='#2f8a76';c.lineWidth=.5;pathOf(c,face,1);c.stroke()}
/* the tiered shell fountain at the pyramid's foot */
function shellFountain(c,e,p,S2){const x=p[0],y=p[1];c.fillStyle='rgba(40,30,20,.18)';c.beginPath();c.ellipse(x+2,y+1,9,3,0,0,7);c.fill();
 c.fillStyle='#4aa8c8';c.beginPath();c.ellipse(x,y-1,8,2.6,0,0,7);c.fill();
 for(let i=0;i<4;i++){const yy=y-3-i*3.6,r=6.5-i*1.4;c.fillStyle='#e9f3f2';c.fillRect(x-.6,yy,1.2,3.6);c.fillStyle=i%2?'#5fbfb2':'#8fd6e0';c.beginPath();c.moveTo(x-r,yy);c.quadraticCurveTo(x,yy+r*.7,x+r,yy);c.closePath();c.fill();
  c.strokeStyle='rgba(255,255,255,.8)';c.lineWidth=.3;c.beginPath();c.moveTo(x-r,yy);c.quadraticCurveTo(x-r*1.1,yy+2,x-r*.9,yy+3.4);c.moveTo(x+r,yy);c.quadraticCurveTo(x+r*1.1,yy+2,x+r*.9,yy+3.4);c.stroke()}}
/* the Swan as built (an H in plan): the long 12-storey centre block runs north-east to south-west, its roofline rising in a
   gentle curve to the middle with a swan at each end; a 7-storey wing crosses near each end; the lobby and meeting rooms
   around them are low. Places are measured from the footprint (bbox corner 2991,6455 in today's data) so they follow it. */
function swanResort(c,e,q,S2){const bb=bbox(q.p),P=(x,y)=>[bb[0]+x-2991,bb[1]+y-6455],deco=cresDeco('swan');
 extrude(c,e,q.p,9*S2,'#f7f0e6','#f0b8a3',{deco,ridge:false}); /* the low lobby, shops and meeting rooms */
 const wing=24*S2;
 extrude(c,e,[P(3083,6519),P(3096,6506),P(3143,6553),P(3130,6566)],wing,'#f7f0e6','#ef9a80',{deco,ridge:false});
 extrude(c,e,[P(3137,6471),P(3150,6458),P(3207,6518),P(3194,6531)],wing,'#f7f0e6','#ef9a80',{deco,ridge:false});
 swanCentre(c,e,P(3131,6547),P(3176,6501),P(3197.5,6522),P(3152.5,6568),36*S2,11*S2)}
/* the centre block from its four corners (SW-end on the north-west side, NE-end on that side, then the south-east side's NE and
   SW ends): the visible walls are the south-east side and the south-west end; the roof curves up along the block's length */
function swanCentre(c,e,a,b,d,f,H,arch){const n=28,lerp=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t],h=t=>H+Math.sin(t*Math.PI)*arch,
  nw=t=>lerp(a,b,t),se=t=>lerp(f,d,t),up=(p,t)=>[p[0],p[1]-h(t)];
 /* roof, in strips so each is shaded by its slope: lit where it rises, shaded where it falls */
 for(let i=0;i<n;i++){const t0=i/n,t1=(i+1)/n,sl=Math.cos((t0+t1)/2*Math.PI);poly4(c,[up(nw(t0),t0),up(nw(t1),t1),up(se(t1),t1),up(se(t0),t0)],tone('#ef9a80',.1+sl*.12))}
 c.strokeStyle='rgba(150,70,50,.3)';c.lineWidth=.3;for(let i=1;i<n;i+=2){const t=i/n;c.beginPath();c.moveTo(...up(nw(t),t));c.lineTo(...up(se(t),t));c.stroke()}
 /* the south-west end wall */
 poly4(c,[f,a,up(a,0),up(f,0)],'#e9dfd0');
 c.save();pathOf(c,[f,a,up(a,0),up(f,0)],1);c.clip();for(let r=1;r<H/3.4;r++)for(let k=1;k<6;k++){const p=lerp(f,a,k/6);c.fillStyle='#55698a';c.fillRect(p[0]-.5,p[1]-r*3.4-1,1.1,1.5)}c.restore();
 /* the south-east face, with its arched top edge */
 const face=[];for(let i=0;i<=n;i++)face.push(se(i/n));for(let i=n;i>=0;i--)face.push(up(se(i/n),i/n));
 poly4(c,face,'#f7f0e6');c.save();pathOf(c,face,1);c.clip();
 const L=Math.hypot(d[0]-f[0],d[1]-f[1]),cols=Math.floor(L/2.6);
 for(let k=0;k<cols;k++){const t=(k+.5)/cols,p=se(t),top=h(t);for(let v=3;v<top-2;v+=3.3){c.fillStyle='#5a6f8c';c.fillRect(p[0]-.55,p[1]-v-1.5,1.1,1.5);if(e&&hsh(k*7+(v*3|0))%10<6){e.fillStyle='rgba(255,205,130,.9)';e.fillRect(p[0]-.55,p[1]-v-1.5,1.1,1.5)}}}
 for(const[g,col,lw]of[[.06,'#2fa9a3',H*.06],[.84,'#ef9a80',H*.04],[.94,'#2fa9a3',H*.065]]){c.strokeStyle=col;c.lineWidth=lw;c.beginPath();for(let i=0;i<=60;i++){const t=i/60,p=se(t),yy=p[1]-(g<.5?H*g:h(t)*g)+Math.sin(t*L/5*6.283)*H*.022;i?c.lineTo(p[0],yy):c.moveTo(p[0],yy)}c.stroke()}
 c.restore();c.strokeStyle='#d98a72';c.lineWidth=.5;pathOf(c,face,1);c.stroke();
 /* a swan at each end of the roof, on its centre line, facing outward */
 const sh=H*.62;for(const t of[.06,.94]){const m=lerp(nw(t),se(t),.5);swanStatue(c,m[0],m[1]-h(t),sh,t>.5)}}
/* Muppets Courtyard (Grand Avenue, closed 2024): the Muppet*Vision 3D theatre in cream with coloured stripes along its walls, a
   big red roof sign (plain lettering, not the attraction's logo), and the courtyard's round fountain */
function muppetDeco(c,p,q,L,hh){for(const[f,col]of[[.82,'#d6453d'],[.74,'#f2b632'],[.66,'#3b8fd0'],[.58,'#4fae5a']]){c.strokeStyle=col;c.lineWidth=Math.max(.5,hh*.05);c.beginPath();c.moveTo(p[0],p[1]-hh*f);c.lineTo(q[0],q[1]-hh*f);c.stroke()}}
function muppetSign(c,e,bb,hh){const x=(bb[0]+bb[2])/2,y=bb[1]+(bb[3]-bb[1])*.45-hh,w=Math.min(36,(bb[2]-bb[0])*.9),h=w*.3;
 c.fillStyle='#6a5a48';c.fillRect(x-w*.3,y-h*.15,1.2,h*.4);c.fillRect(x+w*.3,y-h*.15,1.2,h*.4); /* its legs on the roof */
 c.fillStyle='rgba(40,20,10,.25)';c.fillRect(x-w/2+1.2,y-h*.2+1.2,w,h*.12);
 const g=c.createLinearGradient(0,y-h-h*.2,0,y-h*.2);g.addColorStop(0,'#e0483c');g.addColorStop(1,'#b8302a');c.fillStyle=g;c.fillRect(x-w/2,y-h-h*.2,w,h);
 c.strokeStyle='#f6d34a';c.lineWidth=.8;c.strokeRect(x-w/2+.6,y-h-h*.2+.6,w-1.2,h-1.2);
 c.fillStyle='#fff3c4';c.font=`900 ${(h*.42).toFixed(1)}px sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText('MUPPET*VISION',x,y-h*.88);
 c.fillStyle='#f6d34a';c.font=`900 ${(h*.3).toFixed(1)}px sans-serif`;c.fillText('3 D',x,y-h*.46);
 if(e){e.fillStyle='rgba(255,220,140,.75)';e.fillRect(x-w/2,y-h-h*.2,w,h)}}
function courtyardFountain(c,e,x,y){c.fillStyle='rgba(40,30,20,.2)';c.beginPath();c.ellipse(x+1.5,y+1.2,8.5,3.2,0,0,7);c.fill();
 c.fillStyle='#d9cdb4';c.beginPath();c.ellipse(x,y,8,3,0,0,7);c.fill();c.fillStyle='#c4b697';c.fillRect(x-8,y,16,1.4);c.beginPath();c.ellipse(x,y+1.4,8,3,0,0,Math.PI);c.fill();
 c.fillStyle='#5fb7d6';c.beginPath();c.ellipse(x,y-.2,6.8,2.4,0,0,7);c.fill();
 c.fillStyle='#d9cdb4';c.fillRect(x-1,y-6,2,6);c.beginPath();c.ellipse(x,y-6,3.4,1.2,0,0,7);c.fill();c.fillStyle='#8fd3ea';c.beginPath();c.ellipse(x,y-6.1,2.6,.8,0,0,7);c.fill();
 c.strokeStyle='rgba(235,250,255,.9)';c.lineWidth=.45;for(const s of[-1,1]){c.beginPath();c.moveTo(x,y-8.5);c.quadraticCurveTo(x+s*2.6,y-10,x+s*3.4,y-6.2);c.stroke();c.beginPath();c.moveTo(x+s*3.2,y-5.8);c.quadraticCurveTo(x+s*5.6,y-5,x+s*6,y-.4);c.stroke()}
 c.beginPath();c.moveTo(x,y-6.5);c.lineTo(x,y-10);c.stroke()}
/* the Yacht Club's lighthouse at the end of its dock */
function lighthouse(c,e,x,y,h){c.fillStyle='rgba(30,50,60,.25)';c.beginPath();c.ellipse(x+h*.25,y+.6,h*.22,h*.08,0,0,7);c.fill();
 poly4(c,[[x-h*.11,y],[x+h*.11,y],[x+h*.07,y-h*.78],[x-h*.07,y-h*.78]],'#fbfaf6');poly4(c,[[x+h*.02,y],[x+h*.11,y],[x+h*.07,y-h*.78],[x+h*.02,y-h*.78]],'#dfe2e4');
 c.fillStyle='#3f4a57';c.fillRect(x-h*.1,y-h*.82,h*.2,h*.05);c.fillStyle='#f6e6a8';c.fillRect(x-h*.06,y-h*.93,h*.12,h*.11);c.fillStyle='#3f4a57';c.beginPath();c.moveTo(x-h*.09,y-h*.93);c.lineTo(x,y-h*1.02);c.lineTo(x+h*.09,y-h*.93);c.fill();
 if(e){const g=e.createRadialGradient(x,y-h*.88,0,x,y-h*.88,h*.8);g.addColorStop(0,'rgba(255,240,180,.95)');g.addColorStop(1,'rgba(255,240,180,0)');e.fillStyle=g;e.beginPath();e.arc(x,y-h*.88,h*.8,0,7);e.fill()}}
/* Stormalong Bay's shipwreck (the slide), and the Luna Park pool's wooden coaster slide */
function shipwreck(c,x,y,s){c.fillStyle='rgba(30,50,40,.25)';c.beginPath();c.ellipse(x+s*.3,y+.8,s*.9,s*.25,0,0,7);c.fill();
 c.fillStyle='#7a5434';c.beginPath();c.moveTo(x-s,y-s*.25);c.quadraticCurveTo(x,y+s*.25,x+s*.9,y-s*.35);c.lineTo(x+s*.6,y-s*.05);c.quadraticCurveTo(x,y+s*.05,x-s*.8,y-s*.05);c.closePath();c.fill();
 c.fillStyle='#9a6e45';c.fillRect(x-s*.7,y-s*.32,s*1.3,s*.12);c.strokeStyle='#5a3e26';c.lineWidth=Math.max(.35,s*.07);c.beginPath();c.moveTo(x-s*.1,y-s*.2);c.lineTo(x-s*.25,y-s*1.5);c.stroke();
 c.strokeStyle='rgba(240,235,220,.85)';c.lineWidth=Math.max(.2,s*.03);c.beginPath();c.moveTo(x-s*.25,y-s*1.45);c.lineTo(x-s*.9,y-s*.3);c.moveTo(x-s*.25,y-s*1.45);c.lineTo(x+s*.6,y-s*.3);c.stroke();
 c.fillStyle='#efe6d2';c.beginPath();c.moveTo(x-s*.22,y-s*1.3);c.quadraticCurveTo(x+s*.25,y-s*1.05,x-s*.18,y-s*.7);c.closePath();c.fill()}
function coasterSlide(c,x,y,s){c.strokeStyle='#8a6440';c.lineWidth=Math.max(.3,s*.05);for(let i=0;i<=6;i++){const xx=x-s+i*s/3,hh=s*(.35+.25*Math.sin(i*1.3));c.beginPath();c.moveTo(xx,y);c.lineTo(xx,y-hh);c.stroke()}
 c.strokeStyle='#f2efe6';c.lineWidth=Math.max(.4,s*.09);c.beginPath();for(let i=0;i<=24;i++){const t=i/24,xx=x-s+2*s*t,yy=y-s*(.35+.25*Math.sin(t*6*1.3))-s*.05;i?c.lineTo(xx,yy):c.moveTo(xx,yy)}c.stroke();
 c.strokeStyle='#d9473f';c.lineWidth=Math.max(.2,s*.04);c.stroke()}
/* the BoardWalk's boardwalk: walkways inside the BoardWalk's outline and along Crescent Lake's shore are laid in planks */
function onBoardwalk(x,y){if(!CRES||!CRES.bw||!ptIn(x,y,CRES.bw))return false;const P=CRES.lake;let d=1e9;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));d=Math.min(d,Math.hypot(a[0]+dx*t-x,a[1]+dy*t-y))}return d<48}
/* The Land (EPCOT): a low sandstone building whose walls run in layered earth-tone bands, like the strata under the
   ground, under a great stepped glass roof over the central atrium (the "glass mountain" the pavilion is known for), with
   the glass entrance facing Future World and the Living with the Land greenhouses' sawtooth glass roofs at the back. */
const LANDSTRATA=['#c8743f','#d99a55','#b5603a','#e3b878','#a9573a'];
function strataDeco(c,p,q,L,hh){const n=LANDSTRATA.length;for(let i=0;i<n;i++){const v0=hh*i/n,v1=hh*(i+1)/n,wob=t=>Math.sin(t*L/9+i*1.7)*hh*.04;c.fillStyle=LANDSTRATA[i];c.beginPath();
  for(let k=0;k<=12;k++){const t=k/12;c.lineTo(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t-v0-(i?wob(t):0))}for(let k=12;k>=0;k--){const t=k/12;c.lineTo(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t-v1-(i<n-1?wob(t+.3):0))}c.closePath();c.globalAlpha=.55;c.fill();c.globalAlpha=1}}
/* a glass frustum/pyramid tier: plan rectangle x0..x1 / y0..y1 at height z0, rising to an inset top at z1 */
function glassTier(c,e,x0,y0,x1,y1,z0,z1,ins){const P=(x,y,z)=>[x,y-z],a=P(x0,y0,z0),b=P(x1,y0,z0),cc=P(x1,y1,z0),d=P(x0,y1,z0),A=P(x0+ins,y0+ins*.8,z1),Bq=P(x1-ins,y0+ins*.8,z1),C=P(x1-ins,y1-ins*.8,z1),D=P(x0+ins,y1-ins*.8,z1);
 const face=(pts,c0,c1)=>{const bb_=bbox(pts),g=c.createLinearGradient(bb_[0],bb_[1],bb_[2],bb_[3]);g.addColorStop(0,c0);g.addColorStop(1,c1);poly4(c,pts,g);
  c.save();pathOf(c,pts,1);c.clip();c.strokeStyle='rgba(255,255,255,.45)';c.lineWidth=.22;const[p0,p1,p2,p3]=pts;for(let t=0;t<=1;t+=1/8){c.beginPath();c.moveTo(p0[0]+(p1[0]-p0[0])*t,p0[1]+(p1[1]-p0[1])*t);c.lineTo(p3[0]+(p2[0]-p3[0])*t,p3[1]+(p2[1]-p3[1])*t);c.stroke()}
  for(let t=0;t<=1;t+=1/3){c.beginPath();c.moveTo(p0[0]+(p3[0]-p0[0])*t,p0[1]+(p3[1]-p0[1])*t);c.lineTo(p1[0]+(p2[0]-p1[0])*t,p1[1]+(p2[1]-p1[1])*t);c.stroke()}c.restore();
  if(e&&lit)poly4(e,pts,'rgba(255,214,150,.4)')};let lit=false;
 c.fillStyle='rgba(40,50,40,.22)';c.beginPath();c.moveTo(b[0],b[1]);c.lineTo(Bq[0]+(z1-z0)*.6,Bq[1]+(z1-z0)*.15);c.lineTo(C[0]+(z1-z0)*.6,C[1]+(z1-z0)*.15+ins*.8);c.lineTo(cc[0],cc[1]);c.closePath();c.fill();
 face([a,b,Bq,A],'#3f6b7d','#355d6e');face([d,a,A,D],'#d6f1f6','#bfe5ee');face([b,cc,C,Bq],'#4d8196','#41707f');lit=true;face([d,cc,C,D],'#a3d3df','#86bfcf');
 poly4(c,[A,Bq,C,D],'#eaf8fb');if(e)poly4(e,[A,Bq,C,D],'rgba(255,214,150,.3)');c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=.35;for(const[u,v]of[[d,D],[cc,C],[a,A],[b,Bq]]){c.beginPath();c.moveTo(...u);c.lineTo(...v);c.stroke()}pathOf(c,[A,Bq,C,D],1);c.stroke();c.strokeStyle='rgba(60,90,100,.5)';c.lineWidth=.3;pathOf(c,[a,b,cc,d],1);c.stroke()}
/* a glass hall: low glass walls (the south one seen) under a hipped glass roof rising to a ridge */
function glassHall(c,e,x0,y0,x1,y1,z0,wh,rh){const r=Math.min((y1-y0)/2,(x1-x0)/2),cy=(y0+y1)/2,P=(x,y,z)=>[x,y-z],zt=z0+wh,
  a=P(x0,y0,zt),b=P(x1,y0,zt),cc=P(x1,y1,zt),d=P(x0,y1,zt),R0=P(x0+r,cy,zt+rh),R1=P(x1-r,cy,zt+rh),grid=(pts,n,m)=>{c.save();pathOf(c,pts,1);c.clip();c.strokeStyle='rgba(255,255,255,.5)';c.lineWidth=.22;const bb_=bbox(pts);
   for(let x=bb_[0];x<bb_[2];x+=(bb_[2]-bb_[0])/n){c.beginPath();c.moveTo(x,bb_[1]);c.lineTo(x,bb_[3]);c.stroke()}for(let y=bb_[1];y<bb_[3];y+=(bb_[3]-bb_[1])/m){c.beginPath();c.moveTo(bb_[0],y);c.lineTo(bb_[2],y);c.stroke()}c.restore()};
 c.fillStyle='rgba(40,50,40,.22)';pathOf(c,[cc,b,[R1[0]+rh*.7,R1[1]+rh*.4],[cc[0]+rh*.7,cc[1]+rh*.25]],1);c.fill();
 const sw=[P(x0,y1,z0),P(x1,y1,z0),cc,d];poly4(c,sw,'#6fa8ba');grid(sw,Math.round((x1-x0)/4),2);if(e)poly4(e,sw,'rgba(255,214,150,.6)');
 const ew=[P(x1,y1,z0),P(x1,y0,z0),b,cc];poly4(c,ew,'#4b7f92');
 poly4(c,[a,b,R1,R0],'#3e6a7c');poly4(c,[b,cc,R1],'#5b90a4');
 const sf=[d,cc,R1,R0],g=c.createLinearGradient(0,d[1],0,R0[1]);g.addColorStop(0,'#9fd0dd');g.addColorStop(1,'#d3eef4');poly4(c,sf,g);grid(sf,Math.round((x1-x0)/3.4),4);
 const wf=[a,R0,d],g2=c.createLinearGradient(a[0],0,R0[0],0);g2.addColorStop(0,'#e3f6f9');g2.addColorStop(1,'#c2e6ee');poly4(c,wf,g2);grid(wf,5,4);
 if(e){poly4(e,sf,'rgba(255,214,150,.35)');poly4(e,wf,'rgba(255,214,150,.35)')}
 c.strokeStyle='rgba(255,255,255,.9)';c.lineWidth=.4;c.beginPath();c.moveTo(...R0);c.lineTo(...R1);c.moveTo(...d);c.lineTo(...R0);c.lineTo(...a);c.moveTo(...cc);c.lineTo(...R1);c.moveTo(...d);c.lineTo(...cc);c.stroke()}
function landPavilion(c,e,q,bb,S2){const hh=11*S2;extrude(c,e,q.p,hh,'#d9a868','#e4d2b0',{noWin:true,deco:strataDeco,ridge:false});
 /* the details below are at fixed map spots from before the map grew west for Animal Kingdom: shifted by OSM.dx */
 c.save();c.translate(OSM.dx||0,0);if(e){e.save();e.translate(OSM.dx||0,0)}
 /* the greenhouses (Living with the Land) at the back, north-west: rows of sawtooth glass */
 for(let x=3713;x<3756;x+=4.2){const y0=5525,y1=5551;poly4(c,[[x,y1-hh],[x+4.2,y1-hh],[x+4.2,y0-hh],[x,y0-hh]],'#b8dde4');poly4(c,[[x+2.6,y1-hh-1.6],[x+4.2,y1-hh],[x+4.2,y0-hh],[x+2.6,y0-hh-1.6]],'#7fb0bf');c.strokeStyle='rgba(255,255,255,.6)';c.lineWidth=.2;c.beginPath();c.moveTo(x+2.6,y1-hh-1.6);c.lineTo(x+2.6,y0-hh-1.6);c.stroke();if(e)poly4(e,[[x,y1-hh],[x+4.2,y1-hh],[x+4.2,y0-hh],[x,y0-hh]],'rgba(200,120,255,.35)')}
 /* the round greenhouse at the west end: a low glass dome */
 {const x=3716,y=5585-hh,r=17,g=c.createRadialGradient(x-r*.4,y-r*.5,1,x,y,r);g.addColorStop(0,'#e4f5f8');g.addColorStop(1,'#6fa6b8');c.fillStyle=g;c.beginPath();c.ellipse(x,y,r,r*.8,0,0,7);c.fill();
  c.strokeStyle='rgba(255,255,255,.5)';c.lineWidth=.25;for(let a=0;a<12;a++){c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a*.5236)*r,y+Math.sin(a*.5236)*r*.8);c.stroke()}for(const k of[.4,.75]){c.beginPath();c.ellipse(x,y,r*k,r*.8*k,0,0,7);c.stroke()}
  if(e){e.fillStyle='rgba(200,120,255,.35)';e.beginPath();e.ellipse(x,y,r,r*.8,0,0,7);e.fill()}}
 /* the great glass roof over the atrium */
 const cx_=3797,cy_=5603;glassHall(c,e,cx_-46,cy_-34,cx_+46,cy_+34,hh,5*S2,18*S2);
 /* the glass entrance facing Future World (east): a tall sloped glass front with its canopy */
 glassHall(c,e,3848,5582,3866,5612,0,hh+2*S2,7*S2);
 c.fillStyle='#b5603a';c.fillRect(3848,5614,16,1.2);c.restore();if(e)e.restore()}
/* The Mexico pavilion: a Mesoamerican stepped pyramid in the style of Teotihuacan, lined up with the building's real
   footprint (which sits at an angle), its grand staircase facing the World Showcase Lagoon and a small temple on top.
   The plaza and boat ride are in the plain show building behind it. Each tier slopes (talud) and carries a darker
   panel band (tablero); faces are lit from the upper left like the rest of the map. */
function mexicoPyramid(c,e,poly,S2){const P_=[...new Map(poly.map(p=>[p.join(),p])).values()];let mx=0,my=0;for(const[x,y]of P_){mx+=x;my+=y}mx/=P_.length;my/=P_.length;
 let sxx=0,syy=0,sxy=0;for(const[x,y]of P_){sxx+=(x-mx)**2;syy+=(y-my)**2;sxy+=(x-mx)*(y-my)}const th=.5*Math.atan2(2*sxy,sxx-syy);let U=[Math.cos(th),Math.sin(th)];
 const lag=EPCOT?EPCOT.c:[mx,my+100];if((lag[0]-mx)*U[0]+(lag[1]-my)*U[1]<0)U=[-U[0],-U[1]];const V=[-U[1],U[0]];
 let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(const[x,y]of P_){const u=(x-mx)*U[0]+(y-my)*U[1],v=(x-mx)*V[0]+(y-my)*V[1];u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)}
 const P=(u,v,z)=>[mx+u*U[0]+v*V[0],my+u*U[1]+v*V[1]-z],s=(v1-v0)*.98,uc=u1-s/2,vc=(v0+v1)/2,N=5,Hp=24*S2,
  sq=(h,z)=>[P(uc+h,vc-h,z),P(uc+h,vc+h,z),P(uc-h,vc+h,z),P(uc-h,vc-h,z)], /* front-left, front-right, back-right, back-left */
  nrm=[U,V,[-U[0],-U[1]],[-V[0],-V[1]]], /* outward normals of the sides front, right, back, left */
  shade=n=>{const k=-(n[0]*-.6+n[1]*-.8);return k}; /* how much a side faces away from the light (upper left) */
 /* the show building behind: a plain flat-roofed block */
 extrude(c,e,poly,7*S2,'#c9b48e','#a8987a',{noWin:true,ridge:false});
 c.fillStyle='rgba(40,40,30,.25)';poly4(c,[P(uc+s*.5,vc+s*.5,0),P(uc-s*.5,vc+s*.5,0),P(uc-s*.5+Hp*.5,vc+s*.5+Hp*.6,0),P(uc+s*.5+Hp*.5,vc+s*.5+Hp*.6,0)],'rgba(40,40,30,.22)');
 for(let i=0;i<N;i++){const hb=s/2*(1-i*.15),ht=hb-s*.04,za=Hp*i/N,zb=Hp*(i+1)/N,B=sq(hb,za),T=sq(ht,zb),order=[0,1,2,3].sort((a,b)=>nrm[a][1]-nrm[b][1]);
  for(const k of order){const k2=(k+1)%4,f=[B[k],B[k2],T[k2],T[k]],sh=shade(nrm[k]);poly4(c,f,tone('#cdb894',-.05-sh*.22));
   const mid=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];poly4(c,[mid(B[k],T[k],.45),mid(B[k2],T[k2],.45),mid(B[k2],T[k2],.85),mid(B[k],T[k],.85)],tone('#9c8664',-sh*.2));
   c.strokeStyle='rgba(90,70,45,.45)';c.lineWidth=.25;c.beginPath();c.moveTo(...T[k]);c.lineTo(...T[k2]);c.stroke()}
  poly4(c,T,'#e2d3b2')}
 /* the grand staircase up the front, with its balustrades, and the temple on top */
 const hT=s/2*(1-(N-1)*.15)-s*.04,w=s*.11,st=[P(uc+s/2+2,vc-w,0),P(uc+s/2+2,vc+w,0),P(uc+hT,vc+w,Hp),P(uc+hT,vc-w,Hp)];poly4(c,st,'#d8c7a2');
 c.strokeStyle='rgba(110,90,60,.55)';c.lineWidth=.2;for(let t=.04;t<1;t+=.045){const a=[st[0][0]+(st[3][0]-st[0][0])*t,st[0][1]+(st[3][1]-st[0][1])*t],b=[st[1][0]+(st[2][0]-st[1][0])*t,st[1][1]+(st[2][1]-st[1][1])*t];c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke()}
 c.strokeStyle='#8f7a58';c.lineWidth=.7;c.beginPath();c.moveTo(...st[0]);c.lineTo(...st[3]);c.moveTo(...st[1]);c.lineTo(...st[2]);c.stroke();
 const tb=hT*.62,tz=Hp,th2=5*S2,Tb=sq(tb,tz),Tt=sq(tb,tz+th2);for(const k of[0,1,2,3].sort((a,b)=>nrm[a][1]-nrm[b][1])){const k2=(k+1)%4;poly4(c,[Tb[k],Tb[k2],Tt[k2],Tt[k]],tone('#d9c9a6',-shade(nrm[k])*.22))}
 poly4(c,Tt,'#a8473b');{const d0=P(uc+tb,vc-tb*.3,tz),d1=P(uc+tb,vc+tb*.3,tz),d2=P(uc+tb,vc+tb*.3,tz+th2*.6),d3=P(uc+tb,vc-tb*.3,tz+th2*.6);poly4(c,[d0,d1,d2,d3],'#3a2a22');if(e)poly4(e,[d0,d1,d2,d3],'rgba(255,170,90,.9)')}
 c.strokeStyle='#a8473b';c.lineWidth=.6;c.beginPath();c.moveTo(...Tt[0]);c.lineTo(...Tt[1]);c.stroke();
 if(e){e.fillStyle='rgba(255,180,100,.5)';for(let t=.1;t<1;t+=.2){const p=[st[0][0]+(st[3][0]-st[0][0])*t,st[0][1]+(st[3][1]-st[0][1])*t],q=[st[1][0]+(st[2][0]-st[1][0])*t,st[1][1]+(st[2][1]-st[1][1])*t];e.beginPath();e.arc(p[0],p[1],.8,0,7);e.arc(q[0],q[1],.8,0,7);e.fill()}}}
/* ---------- Hollywood Studios ----------
   Each area keeps its own look: Hollywood and Sunset Boulevards' pastel Art Deco and Spanish-revival storefronts,
   Echo Lake's California seaside, the plain soundstages of Grand Avenue and Animation Courtyard, Toy Story Land's giant
   toy colours and Galaxy's Edge's weathered Batuu stone under its petrified spires. Landmarks: the Hollywood Tower Hotel
   (Tower of Terror), the Chinese Theatre in front of Mickey & Minnie's Runaway Railway, the giant guitar at Rock 'n'
   Roller Coaster and the Millennium Falcon on its landing pad. */
const HSL_ART=new Set(['hb','el','ga','sw','ts','ac','sb','soa','px']); /* soa, px: legacy 2014's Streets of America and Pixar Place */
Object.assign(LANDSTYLE,{
 hb:[['#f4e6cf','#f1d6c6','#e4ead8','#f5e3b8','#dce8ec','#efd9e4'],['#c99a6a','#a5836a','#b86c55','#8fa3a8']],
 sb:[['#f3ddc2','#eed2ba','#f7e8cd','#e6c7aa'],['#b6573a','#a35d3c','#c7764a']],
 el:[['#eef2f2','#f3e5c6','#d3e4ea','#f0d9c8'],['#5d87a8','#9aa7b2','#c46a4a']],
 ga:[['#cbb79f','#bba78f','#dacdb8'],['#7e6e5e','#91806d','#6f6458']],
 ac:[['#ebe5f2','#dde2f1','#f3ecdb'],['#6c76c9','#8a93d6','#9aa0b8']],
 ts:[['#f3d56c','#ea6a5e','#70aadb','#83c870','#f2efe4'],['#e8605a','#3f7fd0','#f2c24a','#58a85a']],
 sw:[['#cfb99c','#c0a78a','#d9c8ae','#b9a284'],['#a39279','#93836c','#b3a286']],
 soa:[['#b9553f','#a86a4f','#c9a27a','#8a5a4a','#d8c6a8','#9a7a62'],['#5e5650','#6f6458','#4f4a48']],
 px:[['#f3ecdb','#e9e2d4','#f6e3b0'],['#c9ccd6','#bfc4cf','#d4d6dc']]});
/* ---------- Animal Kingdom ----------
   Land palettes: the Oasis's rockwork and thatch, Discovery Island's bright painted wood, Harambe's (Africa) weathered
   plaster and thatch, Anandapur's (Asia) ochre and red with faded green roofs, Pandora's moss and stone. Its resorts:
   Animal Kingdom Lodge and Kidani Village in dark timber under thatch-brown roofs, Coronado Springs in Mexican stucco and
   terracotta, the All-Stars in their bright primary colours. Landmarks drawn by hand: the Tree of Life, Expedition
   Everest's snowy peaks, Pandora's floating mountains and Blizzard Beach's Mount Gushmore. */
const AKL_ART=new Set(['oa','di','pa','af','as']);
Object.assign(LANDSTYLE,{
 oa:[['#cbb08a','#b99a74','#d8c3a0'],['#8a6a44','#7a5c3a','#6f6a4a']],
 di:[['#e9b85a','#d9734f','#6fb3b0','#9ac06a','#e6d3a8','#c96a8a'],['#b5603a','#7d5a3a','#4f8a7a','#8a6a3e']],
 af:[['#e8d6b0','#d9c094','#c9a97a','#efe0c2','#d7b98c'],['#8b6a3e','#a5562f','#7a5c35','#96703f']],
 as:[['#d9a066','#c6704a','#e3c08a','#b85a3e','#e8cfa0'],['#8a4a32','#5f7a6a','#a36a3a','#6f8a6a']],
 pa:[['#9db3a0','#a7a28a','#8fa79a','#b5ae94'],['#6e8a6a','#5d6f78','#7a8a5a']],
 akl:[['#7a5638','#8a6442','#6b4a30','#9a7450'],['#5a4630','#6e553a','#7a5e3c']],
 csr:[['#f0d9b5','#e8c89c','#f2e2c4','#e3b98f','#c9e0d8'],['#b65a3a','#c4673f','#a8502f']],
 asr:[['#f4f1e8','#e9524a','#3f7fd0','#f2c24a','#58a85a','#f08a3a'],['#3f7fd0','#e9524a','#f2c24a','#58a85a']]});
/* which Animal Kingdom resort a building near it belongs to (by distance to the resort's middle) */
function akResOf(x,y){const P=OSM.places;if(!P.ak)return null;
 for(const[k,key,r]of[['akl','akl',190],['akl','kidani',170],['csr','csr',300],['asr','asports',230],['asr','amusic',230],['asr','amovies',230]]){const q=P[key];if(q&&Math.hypot(q[0]-x,q[1]-y)<r)return k}return null}
/* the Tree of Life: a broad trunk carved with animals (suggested by lines of lighter wood) under a wide, layered canopy;
   at night its carvings glow softly as in the evening Awakenings */
let TOL_AT=null;
function treeOfLife(c,e,x,y,R,S2){const H=44*S2,top=y-H,r=seeded(1998);TOL_AT={x,y,R,H};
 c.fillStyle='rgba(30,50,30,.28)';c.beginPath();c.ellipse(x+R*.5,y+R*.15,R*1.15,R*.5,0,0,7);c.fill();
 /* roots and trunk */
 const tw=R*.32;c.fillStyle='#8a6a4a';c.beginPath();c.moveTo(x-tw*2.2,y);c.quadraticCurveTo(x-tw*.9,y-H*.15,x-tw,y-H*.55);c.lineTo(x-tw*.6,top+H*.12);c.lineTo(x+tw*.6,top+H*.12);c.lineTo(x+tw,y-H*.55);c.quadraticCurveTo(x+tw*.9,y-H*.15,x+tw*2.2,y);c.closePath();c.fill();
 c.fillStyle='#6f5238';c.beginPath();c.moveTo(x+tw*.1,y);c.lineTo(x+tw*2.2,y);c.quadraticCurveTo(x+tw*.9,y-H*.15,x+tw,y-H*.55);c.lineTo(x+tw*.6,top+H*.12);c.lineTo(x+tw*.1,top+H*.12);c.closePath();c.fill();
 c.strokeStyle='rgba(235,215,180,.45)';c.lineWidth=Math.max(.15,R*.012);for(let i=0;i<26;i++){const yy=y-r()*H*.8,xx=x+(r()-.5)*tw*1.6,w=tw*(.2+r()*.35);c.beginPath();c.moveTo(xx-w,yy);c.quadraticCurveTo(xx,yy-w*.8,xx+w,yy);c.stroke()}
 /* branches out to the canopy */
 c.strokeStyle='#7a5c40';c.lineCap='round';for(const[a,l]of[[-2.5,.9],[-2,.75],[-1.1,.7],[-.6,.85],[-1.6,.6]]){c.lineWidth=tw*.35;c.beginPath();c.moveTo(x,top+H*.2);c.quadraticCurveTo(x+Math.cos(a)*R*l*.5,top+H*.1,x+Math.cos(a)*R*l,top+Math.sin(a)*R*.18);c.stroke()}
 /* the canopy: layered clumps of leaves, darker underneath */
 const cl=[];for(let i=0;i<46;i++){const a=r()*6.283,d=Math.sqrt(r()),cx_=x+Math.cos(a)*R*1.05*d,cy_=top+Math.sin(a)*R*.42*d-R*.05;cl.push([cx_,cy_,R*(.14+r()*.12)])}
 cl.sort((p,q)=>p[1]-q[1]);for(const[cx_,cy_,rr]of cl){c.fillStyle='#3f6e34';c.beginPath();c.arc(cx_+rr*.15,cy_+rr*.2,rr,0,7);c.fill()}
 for(const[cx_,cy_,rr]of cl){const g=c.createRadialGradient(cx_-rr*.4,cy_-rr*.4,rr*.1,cx_,cy_,rr);g.addColorStop(0,'#9ccc6a');g.addColorStop(1,'#4f8a3e');c.fillStyle=g;c.beginPath();c.arc(cx_,cy_-rr*.1,rr*.92,0,7);c.fill()}
 if(e){const g=e.createRadialGradient(x,y-H*.4,1,x,y-H*.4,H*.55);g.addColorStop(0,'rgba(140,200,255,.45)');g.addColorStop(.6,'rgba(170,120,255,.2)');g.addColorStop(1,'rgba(170,120,255,0)');e.fillStyle=g;e.fillRect(x-H*.6,y-H,H*1.2,H*1.1)}}
/* Disneyland's Matterhorn: one tall crooked grey rock peak (about 44 m) on its round footprint, its upper part under snow with a
   ragged lower edge and streaks running down the gullies, pines round its foot and a waterfall into the pool. Lit from the left. */
function matterhorn(c,e,x,y,R,S2){const H=Math.max(44*S2,R*1.6),r=seeded(1959),top=[x+R*.08,y-H],sh=[x+R*.62,y-H*.48],lf=[x-R*.7,y-H*.42];
 c.fillStyle='rgba(30,40,30,.25)';c.beginPath();c.ellipse(x+H*.3,y+2,R*1.25,R*.42,0,0,7);c.fill();
 const face=(pts,col)=>{c.fillStyle=col;c.beginPath();pts.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.closePath();c.fill()};
 /* rock: the sunlit west face and the shaded east face, with a shoulder on each side */
 face([[x-R,y],lf,[x-R*.18,y-H*.72],top,[x+R*.05,y]],'#9c968c');face([[x+R*.05,y],top,[x+R*.3,y-H*.7],sh,[x+R,y]],'#6f6a62');
 face([[x-R*.18,y-H*.72],top,[x+R*.05,y-H*.55],[x-R*.25,y-H*.5]],'#b1aba0');
 c.strokeStyle='rgba(60,55,50,.45)';c.lineWidth=Math.max(.2,R*.02);for(let i=0;i<14;i++){const t=r(),xx=x-R*.8+r()*R*1.6,yy=y-H*(.1+t*.5);c.beginPath();c.moveTo(xx,yy);c.lineTo(xx+(r()-.5)*R*.2,yy-H*.12);c.stroke()}
 /* snow: the upper part, ragged at its lower edge, brighter on the lit side */
 const sn=(px,py,k)=>[top[0]+(px-top[0])*k,top[1]+(py-top[1])*k];
 c.fillStyle='#f6f8fb';c.beginPath();c.moveTo(...top);const L=[sn(...lf,.85),sn(x-R*.55,y,.42),sn(x-R*.2,y,.5),sn(x+R*.1,y,.38),sn(x+R*.45,y,.48),sn(...sh,.8)];
 c.lineTo(...sn(...lf,.92));for(const q of L)c.lineTo(q[0]+(r()-.5)*R*.12,q[1]+r()*H*.05);c.closePath();c.fill();
 c.fillStyle='rgba(165,180,200,.55)';c.beginPath();c.moveTo(...top);c.lineTo(...sn(x+R*.1,y,.38));c.lineTo(...sn(x+R*.45,y,.48));c.lineTo(...sn(...sh,.8));c.closePath();c.fill();
 c.strokeStyle='rgba(246,248,251,.9)';c.lineWidth=Math.max(.3,R*.04);for(let i=0;i<7;i++){const a=sn(x-R*.6+i*R*.2,y,.45+r()*.1);c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(a[0]+(r()-.5)*R*.1,a[1]+H*(.08+r()*.12));c.stroke()}
 /* the waterfall down the front and the pines at its foot */
 c.strokeStyle='rgba(225,240,255,.85)';c.lineWidth=Math.max(.4,R*.05);c.beginPath();c.moveTo(x-R*.3,y-H*.3);c.quadraticCurveTo(x-R*.34,y-H*.12,x-R*.3,y-1);c.stroke();
 for(let i=0;i<16;i++){const a=Math.PI*(.05+r()*.9),px=x+Math.cos(a)*R*(.85+r()*.2),py=y-Math.sin(a)*R*.08,h=R*(.18+r()*.12);c.fillStyle=r()<.5?'#2f5a34':'#3b6b3c';c.beginPath();c.moveTo(px-h*.35,py);c.lineTo(px,py-h);c.lineTo(px+h*.35,py);c.closePath();c.fill()}
 if(e){e.fillStyle='rgba(200,225,255,.18)';e.beginPath();e.moveTo(...top);e.lineTo(x-R*.6,y-H*.35);e.lineTo(x+R*.6,y-H*.35);e.closePath();e.fill()}}
/* Expedition Everest's Forbidden Mountain: a cluster of grey-brown rock peaks capped with snow, the tallest about 61 m,
   with the coaster's track glimpsed on its flank */
function everestMtn(c,e,x,y,S2){const H=61*S2,r=seeded(1955);
 c.fillStyle='rgba(30,40,30,.25)';c.beginPath();c.ellipse(x+H*.35,y+4,H*.75,H*.22,0,0,7);c.fill();
 const peaks=[[-.55,.5,.38],[.5,.55,.4],[-.2,.78,.42],[.25,1,.42],[.05,.62,.5]];
 for(const[dx,h,w]of peaks){const px=x+dx*H*.7,pt=y-h*H,bw=w*H;
  c.fillStyle='#8c8478';c.beginPath();c.moveTo(px-bw,y);c.lineTo(px-bw*.25,pt+H*.08);c.lineTo(px,pt);c.lineTo(px+bw*.2,pt+H*.1);c.lineTo(px+bw,y);c.closePath();c.fill();
  c.fillStyle='#6e675d';c.beginPath();c.moveTo(px,pt);c.lineTo(px+bw*.2,pt+H*.1);c.lineTo(px+bw,y);c.lineTo(px+bw*.1,y);c.closePath();c.fill();
  /* snow on the upper part, ragged at its lower edge */
  const sn=h*H*.32;c.fillStyle='#f4f6f8';c.beginPath();c.moveTo(px,pt);c.lineTo(px+bw*.2,pt+H*.1);c.lineTo(px+bw*.34,pt+sn);
  for(let k=0;k<5;k++){const t=k/4;c.lineTo(px+bw*.34-t*bw*.68,pt+sn*(.7+.35*r()))}c.lineTo(px-bw*.25,pt+H*.08);c.closePath();c.fill();
  c.fillStyle='rgba(170,185,205,.5)';c.beginPath();c.moveTo(px,pt);c.lineTo(px+bw*.2,pt+H*.1);c.lineTo(px+bw*.34,pt+sn);c.lineTo(px+bw*.05,pt+sn*.8);c.closePath();c.fill()}
 c.strokeStyle='rgba(120,70,50,.8)';c.lineWidth=Math.max(.3,H*.012);c.beginPath();c.moveTo(x-H*.6,y-H*.12);c.quadraticCurveTo(x-H*.1,y-H*.42,x+H*.45,y-H*.2);c.stroke();
 if(e){e.fillStyle='rgba(255,220,170,.25)';e.beginPath();e.ellipse(x,y-H*.15,H*.4,H*.12,0,0,7);e.fill()}}
/* Pandora's floating mountains: rock islands hanging in the air over the land, vines trailing and a waterfall off each */
function floatingMtns(c,e,x,y,S2){const r=seeded(2017);
 for(const[dx,dy,s]of[[-40,8,1],[28,-6,.8],[2,30,.65],[52,34,.5]]){const px=x+dx*S2,py=y+dy*S2,w=12*s*S2,h=26*S2*s,lift=34*S2*s;
  c.fillStyle='rgba(20,40,30,.22)';c.beginPath();c.ellipse(px+lift*.4,py+2,w,w*.35,0,0,7);c.fill();
  const b=py-lift;c.fillStyle='#7d7766';c.beginPath();c.moveTo(px-w,b-h*.55);c.lineTo(px-w*.4,b+h*.25);c.lineTo(px,b+h*.55);c.lineTo(px+w*.5,b+h*.2);c.lineTo(px+w,b-h*.5);c.closePath();c.fill();
  c.fillStyle='#625d50';c.beginPath();c.moveTo(px,b+h*.55);c.lineTo(px+w*.5,b+h*.2);c.lineTo(px+w,b-h*.5);c.lineTo(px+w*.2,b-h*.4);c.closePath();c.fill();
  c.fillStyle='#4f8a4a';c.beginPath();c.ellipse(px,b-h*.55,w*1.05,w*.42,0,0,7);c.fill();for(let i=0;i<7;i++){c.fillStyle=i%2?'#6fb05a':'#3f7a3e';c.beginPath();c.arc(px+(r()-.5)*w*1.6,b-h*.62-r()*w*.25,w*(.18+r()*.12),0,7);c.fill()}
  c.strokeStyle='rgba(60,110,60,.85)';c.lineWidth=.35;for(let i=0;i<6;i++){const vx=px+(r()-.5)*w*1.4;c.beginPath();c.moveTo(vx,b-h*.3);c.lineTo(vx+(r()-.5)*2,b+h*(.2+r()*.6));c.stroke()}
  c.strokeStyle='rgba(225,245,255,.75)';c.lineWidth=.9*s;c.beginPath();c.moveTo(px-w*.55,b-h*.5);c.lineTo(px-w*.6,py-2);c.stroke();
  if(e){e.fillStyle='rgba(90,220,255,.35)';for(let i=0;i<8;i++){e.beginPath();e.arc(px+(r()-.5)*w*1.6,b-h*.55+(r()-.5)*w*.5,.6+r()*.6,0,7);e.fill()}}}}
/* Blizzard Beach's Mount Gushmore: a white "snow"-capped hill with the ski-jump slide down its face */
function gushmore(c,e,x,y,S2){const H=36*S2;c.fillStyle='rgba(30,40,30,.22)';c.beginPath();c.ellipse(x+H*.4,y+3,H*1.1,H*.3,0,0,7);c.fill();
 c.fillStyle='#a8a090';c.beginPath();c.moveTo(x-H*1.1,y);c.quadraticCurveTo(x-H*.4,y-H*.9,x,y-H);c.quadraticCurveTo(x+H*.5,y-H*.85,x+H*1.1,y);c.closePath();c.fill();
 c.fillStyle='#f4f7fa';c.beginPath();c.moveTo(x-H*.55,y-H*.62);c.quadraticCurveTo(x-H*.25,y-H*.95,x,y-H);c.quadraticCurveTo(x+H*.3,y-H*.92,x+H*.6,y-H*.58);c.quadraticCurveTo(x+H*.2,y-H*.5,x,y-H*.62);c.quadraticCurveTo(x-H*.25,y-H*.5,x-H*.55,y-H*.62);c.fill();
 c.strokeStyle='#e9a23a';c.lineWidth=Math.max(.4,H*.03);c.beginPath();c.moveTo(x+H*.05,y-H*.95);c.lineTo(x+H*.35,y-H*.15);c.stroke();c.strokeStyle='#3f8fd0';c.beginPath();c.moveTo(x-H*.1,y-H*.92);c.quadraticCurveTo(x-H*.5,y-H*.5,x-H*.3,y-H*.05);c.stroke()}
/* the Hollywood Tower Hotel: a tall block of pink-tan stucco with terracotta trim, Moorish arches along its top, its
   lightning-split face and the hotel's name in neon */
function towerHotel(c,e,q,bb,S2){const cx_=(bb[0]+bb[2])/2,cy_=(bb[1]+bb[3])/2,s=.6,P=q.p.map(([x,y])=>[cx_+(x-cx_)*s,cy_-6+(y-cy_)*s]),hh=61*S2,tb=bbox(P);
 extrude(c,e,q.p,14*S2,'#dcb197','#b4583c',{noWin:true,ridge:false});
 extrude(c,e,P,hh,'#e2b9a0','#9a4a35',{ridge:false});
 c.strokeStyle='#b4583c';c.lineWidth=.8;for(const f of[.33,.66,.93]){c.beginPath();c.moveTo(tb[0],tb[3]-hh*f);c.lineTo(tb[2],tb[3]-hh*f);c.stroke()}
 c.fillStyle='#7a3a2a';for(let x=tb[0]+2;x<tb[2]-2;x+=4){c.beginPath();c.arc(x+1.5,tb[3]-hh+3,1.4,Math.PI,0);c.fill()}
 c.strokeStyle='rgba(40,30,30,.75)';c.lineWidth=1.1;c.beginPath();c.moveTo((tb[0]+tb[2])/2+3,tb[3]-hh*.98);c.lineTo((tb[0]+tb[2])/2-2,tb[3]-hh*.75);c.lineTo((tb[0]+tb[2])/2+4,tb[3]-hh*.6);c.lineTo((tb[0]+tb[2])/2,tb[3]-hh*.42);c.stroke();
 c.fillStyle='#3a2e2a';c.fillRect(tb[0]+3,tb[1]-hh-5,tb[2]-tb[0]-6,4);if(e){e.fillStyle='rgba(255,90,70,.95)';e.fillRect(tb[0]+4,tb[1]-hh-4.4,tb[2]-tb[0]-8,2.6)}else{c.fillStyle='#e86a55';c.fillRect(tb[0]+4,tb[1]-hh-4.4,tb[2]-tb[0]-8,1.2)}}
/* the Chinese Theatre: red columns and two jade-green pagoda roofs, at the building's front toward the Boulevard */
function chineseTheatre(c,e,bb,S2){const fr=OSM.places.hsbooth||[bb[2],bb[1]],cx_=(bb[0]+bb[2])/2,cy_=(bb[1]+bb[3])/2,d=Math.hypot(fr[0]-cx_,fr[1]-cy_)||1,ux=(fr[0]-cx_)/d,uy=(fr[1]-cy_)/d,
  x=cx_+ux*Math.min((bb[2]-bb[0]),(bb[3]-bb[1]))*.48,y=cy_+uy*Math.min((bb[2]-bb[0]),(bb[3]-bb[1]))*.48,w=16,h=14*S2;
 c.fillStyle='rgba(40,40,30,.25)';c.beginPath();c.ellipse(x+5,y+2,w*1.1,4,0,0,7);c.fill();
 poly4(c,[[x-w,y],[x+w,y],[x+w,y-h],[x-w,y-h]],'#e9d9bd');c.fillStyle='#b8322a';for(let i=-3;i<=3;i++)c.fillRect(x+i*w/3.6-.8,y-h*.95,1.6,h*.95);
 const roof=(yb,ww,hh2,col)=>{c.fillStyle=col;c.beginPath();c.moveTo(x-ww-3,yb+1.5);c.quadraticCurveTo(x-ww*.6,yb-hh2*.2,x-ww*.35,yb-hh2);c.lineTo(x+ww*.35,yb-hh2);c.quadraticCurveTo(x+ww*.6,yb-hh2*.2,x+ww+3,yb+1.5);c.closePath();c.fill();c.strokeStyle='#e0b84a';c.lineWidth=.4;c.stroke()};
 roof(y-h,w,h*.45,'#3f8a6e');poly4(c,[[x-w*.45,y-h*1.4],[x+w*.45,y-h*1.4],[x+w*.45,y-h*1.75],[x-w*.45,y-h*1.75]],'#b8322a');roof(y-h*1.75,w*.6,h*.4,'#357a60');
 c.fillStyle='#e0b84a';c.fillRect(x-.4,y-h*2.3,.8,h*.2);if(e){e.fillStyle='rgba(255,200,120,.8)';e.fillRect(x-w,y-h*.6,w*2,h*.5)}}
/* the giant red guitar outside Rock 'n' Roller Coaster */
function bigGuitar(c,x,y,h){c.save();c.translate(x,y);c.rotate(-.35);c.fillStyle='rgba(30,30,30,.25)';c.beginPath();c.ellipse(h*.2,1,h*.3,h*.08,0,0,7);c.fill();
 c.fillStyle='#c8232c';c.beginPath();c.ellipse(0,-h*.18,h*.16,h*.2,0,0,7);c.fill();c.beginPath();c.ellipse(0,-h*.42,h*.12,h*.14,0,0,7);c.fill();
 c.fillStyle='#f2efe6';c.fillRect(-h*.06,-h*.36,h*.12,h*.12);c.fillStyle='#6b4a2a';c.fillRect(-h*.025,-h*1.0,h*.05,h*.5);c.fillStyle='#e8e8e8';c.fillRect(-h*.05,-h*1.06,h*.1,h*.1);c.restore()}
/* legacy 2014: the Sorcerer's Hat (1.0, 2001 to 2015), 37 m tall at the end of Hollywood Boulevard: Mickey's blue wizard hat with
   its tip curling back, gold stars and moons, and two black mouse ears */
function sorcHat(c,e,x,y,S2){const h=37*S2,w=h*.32;
 c.fillStyle='rgba(30,40,50,.25)';c.beginPath();c.ellipse(x+h*.35,y+2,w*1.3,w*.35,0,0,7);c.fill();
 c.fillStyle='#1d1d22';for(const sg of[-1,1]){c.beginPath();c.arc(x+sg*w*.95,y-h*.62,w*.45,0,7);c.fill()} /* the ears, behind */
 const g=c.createLinearGradient(x-w,0,x+w,0);g.addColorStop(0,'#2a3f9a');g.addColorStop(.6,'#3b5ccf');g.addColorStop(1,'#22337a');c.fillStyle=g;
 c.beginPath();c.moveTo(x-w*1.25,y);c.quadraticCurveTo(x-w*.5,y-h*.45,x-w*.25,y-h*.8);c.quadraticCurveTo(x-w*.2,y-h*1.02,x+w*.55,y-h*.92);c.quadraticCurveTo(x+w*.1,y-h*.85,x+w*.45,y-h*.55);c.quadraticCurveTo(x+w*.7,y-h*.2,x+w*1.25,y);c.closePath();c.fill();
 c.fillStyle='#2a3f9a';c.beginPath();c.ellipse(x,y,w*1.35,w*.32,0,0,7);c.fill(); /* the brim */
 c.fillStyle='#f2c94a';const star=(sx,sy,r)=>{c.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,rr=i%2?r*.45:r;c.lineTo(sx+Math.cos(a)*rr,sy+Math.sin(a)*rr)}c.fill()};
 star(x-w*.3,y-h*.3,w*.16);star(x+w*.35,y-h*.42,w*.12);star(x-w*.05,y-h*.6,w*.1);star(x+w*.3,y-h*.86,w*.09);
 c.beginPath();c.arc(x+w*.15,y-h*.18,w*.14,0,7);c.fill();c.fillStyle='#3b5ccf';c.beginPath();c.arc(x+w*.21,y-h*.2,w*.12,0,7);c.fill(); /* a moon */
 if(e){e.fillStyle='rgba(120,160,255,.35)';e.beginPath();e.ellipse(x,y-h*.4,w*1.1,h*.45,0,0,7);e.fill()}}
/* legacy 2014: the Earful Tower, the studio water tower with Mickey's ears (to 2016) */
function earfulTower(c,e,x,y,S2){const h=40*S2,r=h*.16;
 c.fillStyle='rgba(30,40,30,.25)';c.beginPath();c.ellipse(x+h*.3,y+1.5,r*1.4,r*.4,0,0,7);c.fill();
 c.strokeStyle='#8a8f96';c.lineWidth=.8;c.beginPath();for(const dx of[-r*.8,-r*.3,r*.3,r*.8]){c.moveTo(x+dx*1.15,y);c.lineTo(x+dx*.85,y-h*.55)}c.moveTo(x-r,y-h*.28);c.lineTo(x+r,y-h*.28);c.stroke();
 const g=c.createLinearGradient(x-r,0,x+r,0);g.addColorStop(0,'#aeb4bb');g.addColorStop(.5,'#dfe3e8');g.addColorStop(1,'#9aa1a9');c.fillStyle=g;c.fillRect(x-r,y-h*.82,r*2,h*.27);
 c.fillStyle='#c4c9cf';c.beginPath();c.ellipse(x,y-h*.55,r,r*.3,0,0,7);c.fill();
 c.fillStyle='#e9ecef';c.beginPath();c.moveTo(x-r*1.1,y-h*.82);c.lineTo(x,y-h*.97);c.lineTo(x+r*1.1,y-h*.82);c.closePath();c.fill();
 c.fillStyle='#1d1d22';for(const sg of[-1,1]){c.beginPath();c.arc(x+sg*r*1.05,y-h*.95,r*.55,0,7);c.fill()}
 c.fillStyle='#c8232c';c.font=`bold ${Math.max(2,r*.55)}px sans-serif`;c.textAlign='center';c.fillText('★',x,y-h*.66)}
/* the Millennium Falcon on its outline in the map data: the saucer, its two forward mandibles and the side cockpit */
function falcon(c,e,o){const b=bbox(o),x=(b[0]+b[2])/2,y=(b[1]+b[3])/2,r=Math.min(b[2]-b[0],b[3]-b[1])*.5,z=2.2;
 c.fillStyle='rgba(30,40,30,.3)';c.beginPath();c.ellipse(x+3,y+2,r*1.05,r*.95,0,0,7);c.fill();
 const g=c.createRadialGradient(x-r*.3,y-z-r*.3,1,x,y-z,r);g.addColorStop(0,'#eceae4');g.addColorStop(1,'#a9a69f');c.fillStyle=g;c.beginPath();c.arc(x,y-z,r,0,7);c.fill();
 c.fillStyle='#b9b6ae';c.fillRect(x+r*.55,y-z-r*.42,r*.75,r*.3);c.fillRect(x+r*.55,y-z+r*.12,r*.75,r*.3);
 c.strokeStyle='#8a8780';c.lineWidth=.3;for(const k of[.35,.6,.85]){c.beginPath();c.arc(x,y-z,r*k,0,7);c.stroke()}for(let a=0;a<12;a++){c.beginPath();c.moveTo(x,y-z);c.lineTo(x+Math.cos(a*.5236)*r,y-z+Math.sin(a*.5236)*r);c.stroke()}
 c.fillStyle='#d6d3cc';c.beginPath();c.arc(x,y-z,r*.18,0,7);c.fill();c.fillStyle='#c2bfb8';c.save();c.translate(x-r*.1,y-z+r*.78);c.rotate(.5);c.fillRect(0,-r*.1,r*.45,r*.2);c.fillStyle='#3a4a5a';c.beginPath();c.arc(r*.47,0,r*.11,0,7);c.fill();c.restore();
 c.fillStyle='#d65a3a';c.fillRect(x-r*.8,y-z-r*.05,r*.15,r*.1);if(e){e.fillStyle='rgba(120,180,255,.9)';e.fillRect(x-r*1.02,y-z-r*.35,r*.12,r*.7)}}
/* ---------- the build: everything from OpenStreetMap ---------- */
let dbox;
function buildMap(){
 const phone=Math.min(screen.width,screen.height)<700,P=OSM.places,box=dbox=(x0,y0,x1,y1,k)=>({x:Math.max(0,x0),y:Math.max(0,y0),w:Math.min(W,x1)-Math.max(0,x0),h:Math.min(H,y1)-Math.max(0,y0),k,base:null,glow:null});
 MSS=phone?2:3;const R0=REGIONS[0];MAP.mss=Math.min(MSS,Math.sqrt((phone?8e6:16e6)/((R0[2]-R0[0])*(R0[3]-R0[1]))));
 /* one layer per region at the same sharpness (Magic Kingdom first, then Epcot); the blank land between them isn't painted */
 /* one layer per region at the same sharpness (Magic Kingdom first, then Epcot); the blank land between them isn't painted.
    Only the first (where the map opens) is painted before the map appears; the others follow one at a time just after
    (paintRestLayers), so the first picture comes sooner. */
 const fade=L=>{if(!FULL)return;const G=L.r||L,eL=L.x>0&&L.x<=G.x+.5,eT=L.y>0&&L.y<=G.y+.5,eR=L.x+L.w<W-1&&L.x+L.w>=G.x+G.w-.5,eB=L.y+L.h<H-1&&L.y+L.h>=G.y+G.h-.5; /* only the park's own outer edges fade, not the seams between its pieces */for(const q of[L.base,L.glow]){const c=q.getContext('2d'),s=q.width/L.w,F=50*s;c.globalCompositeOperation='destination-out'; /* fade each park's edges into the land around it */
  const side=(x0,y0,x1,y1,gx0,gy0,gx1,gy1)=>{const g=c.createLinearGradient(gx0,gy0,gx1,gy1);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(x0,y0,x1-x0,y1-y0)};
  if(eL)side(0,0,F,q.height,0,0,F,0);if(eT)side(0,0,q.width,F,0,0,0,F);if(eR)side(q.width-F,0,q.width,q.height,q.width,0,q.width-F,0);if(eB)side(0,q.height-F,q.width,q.height,0,q.height,0,q.height-F);c.globalCompositeOperation='source-over'}};
 MAP.paintLayer=L=>{Object.assign(L,paintMap(L.x,L.y,L.w,L.h,MAP.mss));fade(L)};
 MAP.layers=PARKR.map(R=>{const L={x:Math.max(0,R[0]),y:Math.max(0,R[1]),base:null,glow:null};L.w=Math.min(W,R[2])-L.x;L.h=Math.min(H,R[3])-L.y;return L});
 /* The first park's layer is split: the park itself (inside its railroad, plus the entrance), where the map opens, is painted
    before the map appears; the land round it (the resorts, the lakes) follows in up to four strips just after, with the
    other parks. Each strip reaches 3 units into the next, so no seam shows. */
 {const L0=MAP.layers[0],rr0=bbox(OSM.routes.rail),cx0=Math.max(L0.x,rr0[0]-90),cy0=Math.max(L0.y,rr0[1]-80),cx1=Math.min(L0.x+L0.w,rr0[2]+90),cy1=Math.min(L0.y+L0.h,P.monostation[1]+110);
  if(FULL&&cx1>cx0&&cy1>cy0&&(cx1-cx0)*(cy1-cy0)<L0.w*L0.h*.6){const G={x:L0.x,y:L0.y,w:L0.w,h:L0.h},pc=(x0,y0,x1,y1)=>x1-x0>4&&y1-y0>4?{x:x0,y:y0,w:x1-x0,h:y1-y0,r:G,base:null,glow:null}:null,O=3,X1=L0.x+L0.w,Y1=L0.y+L0.h;
   const parts=[pc(cx0,cy0,cx1,cy1),pc(L0.x,L0.y,X1,cy0+O),pc(L0.x,cy1-O,X1,Y1),pc(L0.x,cy0,cx0+O,cy1),pc(cx1-O,cy0,X1,cy1)].filter(Boolean);
   MAP.layers.splice(0,1,...parts)}}
 if(window.OSB_ONLY&&OSM.regions&&OSM.regions[2]){const R2=OSM.regions[2];MAP.layers=MAP.layers.filter(L=>L.x<R2[2]&&L.x+L.w>R2[0]&&L.y<R2[3]&&L.y+L.h>R2[1])} /* ?osborne: only Hollywood Studios' picture (the other parks are never on screen there) */
 MAP.paintLayer(MAP.layers[0]);
 MAP.base=MAP.layers[0].base;MAP.glow=MAP.layers[0].glow;
 /* the land between the parks: tiles, painted when they come into view and let go after a while away (detailTick) */
 MAP.tiles=[];if(FULL){const TS=1100,k=MAP.mss*.6;for(let y=0;y<H;y+=TS)for(let x=0;x<W;x+=TS){const w=Math.min(TS+3,W-x),h=Math.min(TS+3,H-y); /* each tile reaches a little into the next, so no hairline seam shows where they meet */if(PARKR.some(R=>x>=R[0]&&y>=R[1]&&x+w<=R[2]&&y+h<=R[3]))continue;MAP.tiles.push({x,y,w,h,k,base:null,glow:null})}}
 // close-up layers: the park (the railroad loop plus the entrance), then each stop on the monorail loop
 const rr=bbox(OSM.routes.rail);
 if(DL){const c=bbox(OSM.dca);MAP.detail=[box(rr[0]-70,rr[1]-60,rr[2]+70,P.monostation[1]+90,MSS),box(c[0]-40,c[1]-40,c[2]+40,c[3]+40,MSS-.5)]} /* Disneyland: the park, then California Adventure */
 else MAP.detail=[box(rr[0]-70,rr[1]-60,rr[2]+70,P.monostation[1]+90,MSS),box(P.cont[0]-230,P.cont[1]-230,P.cont[0]+300,P.cont[1]+200,MSS-.5),box(P.ttc[0]-230,P.ttc[1]-190,P.ttc[0]+250,P.ttc[1]+200,MSS-.5),
  box(P.poly[0]-260,P.poly[1]-280,P.poly[0]+260,P.poly[1]+190,MSS-.5),box(P.gf[0]-200,P.gf[1]-280,P.gf[0]+300,P.gf[1]+230,MSS-.5)];
 if(window.OSB_ONLY)MAP.detail=[]; /* ?osborne: only Hollywood Studios gets a sharp layer */
 if(!window.OSB_ONLY&&P.epcot&&OSM.epcot){const e=bbox(OSM.epcot);MAP.detail.push(box(e[0]-40,e[1]-40,e[2]+40,e[3]+40,MSS-.5))} /* Epcot close up */
 if(OSM.hs){const e=bbox(OSM.hs);MAP.detail.push(box(e[0]-40,e[1]-40,e[2]+40,e[3]+40,MSS-.5))} /* Hollywood Studios close up */
 if(!window.OSB_ONLY&&P.wl)MAP.detail.push(box(P.wl[0]-230,P.wl[1]-260,P.wl[0]+260,P.wl[1]+200,MSS-.5));if(!window.OSB_ONLY&&P.fw)MAP.detail.push(box(P.fw[0]-220,P.fw[1]-130,P.fw[0]+230,P.fw[1]+330,MSS-.5));
 /* then, a frame or two apart: the other parks' layers, then the park's own close-up */
 const rest=()=>{const L=MAP.layers.find(L=>!L.base);if(L){MAP.paintLayer(L);if(typeof OCC!=='undefined')OCC.R=null;setTimeout(rest,60);return} /* (what buildings hide is worked out again with every park painted) */
  const d=MAP.detail[0];if(!d.base)Object.assign(d,paintMap(d.x,d.y,d.w,d.h,d.k))};setTimeout(rest,250)}
/* Close-up layers are painted only when you zoom in near one, and let go again after a while away, so only the ones
   in use take memory (each is tens of MB). Checked a few times a second; one is painted at a time. */
function dropDetail(d){for(const k of['base','glow'])if(d[k]){d[k].width=d[k].height=0;d[k]=null}if(d.tmp)MAP.detail.splice(MAP.detail.indexOf(d),1)}
function detailTick(z){const now=performance.now();if(now-(MAP.dtAt||0)<300)return;MAP.dtAt=now;
 const want=z*dpr>MAP.mss*1.15||cam.tm*baseZ()*dpr>MAP.mss*1.15,views=[[cam.x,cam.y],[cam.tx,cam.ty]],hw=cw/2/z*1.6+150,hh=ch/2/z*1.6+150;
 for(const d of[...MAP.detail]){const near=want&&views.some(([x,y])=>d.x<x+hw&&d.x+d.w>x-hw&&d.y<y+hh&&d.y+d.h>y-hh);
  if(near)d.seen=now;
  if(near&&!d.base&&!MAP.dtBusy){MAP.dtBusy=true;setTimeout(()=>{if(!d.base)Object.assign(d,paintMap(d.x,d.y,d.w,d.h,d.k));d.seen=performance.now();MAP.dtBusy=false},0)}
  else if(d.base&&!near&&now-(d.seen||0)>90e3&&d!==MAP.detail[0]&&!MAP.keep)dropDetail(d)}
 /* anywhere else zoomed in close (the resorts round Crescent Lake, the land east of EPCOT...): paint a sharp patch round
    the view, as sharp as the close-ups, and let it go like them; at most four are kept, the oldest goes first */
 if(want&&FULL&&!MAP.dtBusy&&!window.OSB_ONLY){const ax=cw/2/z,ay=ch/2/z; /* not on the ?osborne page: each patch is ~80 MB of picture, too much for a phone switching back from the street view */
  for(const[x,y]of views){if(MAP.detail.some(d=>d.x<=Math.max(0,x-ax)&&d.y<=Math.max(0,y-ay)&&d.x+d.w>=Math.min(W,x+ax)&&d.y+d.h>=Math.min(H,y+ay)))continue;
   const hx=Math.max(450,ax*1.5),hy=Math.max(450,ay*1.5),d=dbox(x-hx,y-hy,x+hx,y+hy,MSS);d.tmp=true;d.seen=now;
   const tmp=MAP.detail.filter(q=>q.tmp);if(tmp.length>=(MAP.keep?12:4)){const o=tmp.reduce((a,b)=>(a.seen||0)<(b.seen||0)?a:b);dropDetail(o)}
   MAP.detail.push(d);MAP.dtBusy=true;setTimeout(()=>{if(!d.base&&MAP.detail.includes(d))Object.assign(d,paintMap(d.x,d.y,d.w,d.h,d.k));d.seen=performance.now();MAP.dtBusy=false},0);break}}
 const vw=cw/2/z+60,vh=ch/2/z+60;
 for(const d of MAP.tiles||[]){const near=views.some(([x,y])=>d.x<x+vw&&d.x+d.w>x-vw&&d.y<y+vh&&d.y+d.h>y-vh);if(near)d.seen=now;
  if(near&&!d.base&&!MAP.dtBusy){MAP.dtBusy=true;setTimeout(()=>{if(!d.base)Object.assign(d,paintMap(d.x,d.y,d.w,d.h,d.k));d.seen=performance.now();MAP.dtBusy=false},0)}
  else if(d.base&&!near&&now-(d.seen||0)>90e3&&!MAP.keep){for(const k of['base','glow']){d[k].width=d[k].height=0;d[k]=null}}}
 /* keeping the whole map: with nothing wanted on screen, paint the next unpainted piece (close-ups first, then the land) */
 if(MAP.keep&&!MAP.dtBusy){const d=[...MAP.detail.filter(q=>!q.tmp),...(MAP.tiles||[])].find(q=>!q.base);
  if(d){MAP.dtBusy=true;setTimeout(()=>{if(!d.base)Object.assign(d,paintMap(d.x,d.y,d.w,d.h,d.k));d.seen=performance.now();MAP.dtBusy=false},0)}}} /* away for 90 s: let it go (the park's own stays), unless keeping the whole map */
/* Paint the rectangle (rx,ry,rw,rh) of the map at `mss` pixels per map unit. Every call walks the same data in the same
   order with the same random seed, so a close-up layer is the same picture as the base, just sharper. */
/* Working masks (where trees may grow, the forests, the soft shadows) are kept at a reduced scale HS on a big map, so
   they stay a sensible size in memory (full size would be well over 100 MB each once Epcot is on the map). */
const HS=Math.min(1,Math.sqrt(8e6/(W*H)));
// the parts of the map that have content: Magic Kingdom and its resorts, and Epcot (the land between is left blank for now)
const REGIONS=OSM.regions||[[0,0,W,H]],inRegion=(x,y)=>REGIONS.some(r=>x>=r[0]&&y>=r[1]&&x<=r[2]&&y<=r[3]);
/* With the land between the parks filled in, OSM.regions has a third entry (the whole map). The two park areas are still
   painted as before; the land between is painted as tiles when it comes into view, and its forests are a canopy texture
   rather than one tree at a time (there are square kilometres of them). */
const PARKR=REGIONS.slice(0,OSM.nparks||2),FULL=REGIONS.length>PARKR.length,inParkR=(x,y,m=0)=>PARKR.some(r=>x>=r[0]-m&&y>=r[1]-m&&x<=r[2]+m&&y<=r[3]+m);
function canopy(c){if(!MAP._canopy){const U=120,K=4,t=document.createElement('canvas');t.width=t.height=U*K;const x=t.getContext('2d');x.scale(K,K);x.fillStyle='#2a5a28';x.fillRect(0,0,U,U);const r=seeded(99),pts=[];
  for(let i=0;i<1700;i++)pts.push([r()*U,r()*U,3+r()*2.4,(r()*CROWN.length)|0]);pts.sort((p,q)=>p[1]-q[1]);
  const all=[];for(const[px,py,rd,v]of pts)for(const ox of[-U,0,U])for(const oy of[-U,0,U]){const X=px+ox,Y=py+oy;if(X>-8&&X<U+8&&Y>-8&&Y<U+8)all.push([X,Y,rd,v])}
  x.fillStyle='rgba(20,45,20,.22)';for(const[X,Y,rd]of all){x.beginPath();x.ellipse(X+rd*.6,Y-rd*.4,rd*1.2,rd*.85,0,0,7);x.fill()} /* the shadows first, then the tree tops nearest-last, so it tiles without seams */
  all.sort((p,q)=>p[1]-q[1]);for(const[X,Y,rd,v]of all)x.drawImage(CROWN[v],X-rd*1.25,Y-rd*2.2,rd*2.5,rd*2.5)
  MAP._canopy=t}
 const p=c.createPattern(MAP._canopy,'repeat');p.setTransform(new DOMMatrix().scale(1/4));return p}
const GLOWK=.5;
/* The mask of where trees may not grow (sand, parking, building sites, walkways, gardens, water, rock, roads, hedges,
   tracks and buildings), for the whole map at once. Made with the first paint, which then draws only its own park. */
function maskAll(b){const S2=OSM.S*.78,RW={road1:8.5,road2:6.5,road3:3.8},FILL={sand:1,parking:1,construction:1,ped:1,garden:1};
 b.fillStyle=b.strokeStyle='#000';b.lineCap=b.lineJoin='round';
 for(const a of OSM.areas){if(a.o.length<3)continue;
  if(FILL[a.k]){areaPath(b,a);b.fill('evenodd');if(a.k==='construction')MAP.construction=a}
  else if(a.k==='water'){areaPath(b,a);b.fill('evenodd');b.lineWidth=6;b.stroke()}
  else if(a.k==='rock'){const bb=bbox(a.o),tall=landOf((bb[0]+bb[2])/2,(bb[1]+bb[3])/2)==='sw'?2.6:1;b.fillRect(bb[0],bb[1]-20*tall,bb[2]-bb[0],bb[3]-bb[1]+20*tall)}}
 for(const l of OSM.lines){const w=RW[l.k]?RW[l.k]+5:l.k==='hedge'?4:l.k==='race'?9:0;if(!w)continue;b.lineWidth=w;for(const p of l.p){pathOf(b,p);b.stroke()}}
 for(const p of OSM.paths){if(p.a){pathOf(b,p.p,1);b.fill()}else{b.lineWidth=p.w+6;pathOf(b,p.p);b.stroke()}}
 b.lineWidth=10;pathOf(b,OSM.routes.rail);b.stroke();
 for(const q of OSM.buildings){if(q.p.length<3)continue;const bb=bbox(q.p);b.fillRect(bb[0]-1,bb[1]-q.h*S2-1,bb[2]-bb[0]+2,bb[3]-bb[1]+q.h*S2+2)}}
function paintMap(rx,ry,rw,rh,mss){
 const base=document.createElement('canvas'),glow=document.createElement('canvas'),blk=document.createElement('canvas');
 base.width=Math.round(rw*mss);base.height=Math.round(rh*mss);glow.width=Math.round(rw*mss*GLOWK);glow.height=Math.round(rh*mss*GLOWK); /* the night lights are soft glows: half the sharpness is plenty and saves the memory */if(!MAP.crowns){blk.width=Math.ceil(W*HS);blk.height=Math.ceil(H*HS)}else blk.width=blk.height=1; /* the tree mask is only needed the first time */
 const c=base.getContext('2d'),e=glow.getContext('2d'),b=blk.getContext('2d');b.scale(HS,HS);c.scale(mss,mss);e.scale(mss*GLOWK,mss*GLOWK);for(const q of[c,e])q.translate(-rx,-ry);c.lineJoin=c.lineCap='round';
 /* After the first paint (which also builds the whole-map masks), only what reaches this rectangle is drawn: a close-up
    is a small patch of a big map, and walking everything made each one take seconds and freeze the page. */
 const first=!MAP.crowns,MG=70,vis=bb=>bb[2]>rx-MG&&bb[0]<rx+rw+MG&&bb[3]>ry-MG&&bb[1]<ry+rh+MG*1.6,bbOf=o=>o._bb||(o._bb=bbox(o)),lp=l=>l.p.filter(q=>vis(bbOf(q)));
 if(first)maskAll(b); /* the first paint also makes the whole map's no-tree mask, in one quick pass of its own, so the drawing itself can stay inside this rectangle */
 const RA_=rw*rh/94e4; /* this rectangle's size relative to the park alone: sets how many sparkles and speckles */
 const r=seeded(4242),S2=OSM.S*.78,AREA=W*H/94e4; // S2: height foreshortening for the 3/4 view; AREA: map size relative to the park alone
 /* painterly grass */
 {let g=MAP._grass;if(!g){const gs=Math.min(.5,HS*.6),gw=W*gs|0,gh=H*gs|0;g=MAP._grass=document.createElement('canvas');g.width=gw;g.height=gh;const gx=g.getContext('2d'),im=gx.createImageData(gw,gh);
  for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){const n=fbm(x/gs,y/gs),i=(y*gw+x)*4;im.data[i]=118+n*60;im.data[i+1]=170+n*48;im.data[i+2]=72+n*22;im.data[i+3]=255}gx.putImageData(im,0,0)}c.imageSmoothingQuality='high';c.drawImage(g,0,0,W,H)}
 const A=OSM.areas,by=k=>A.filter(a=>a.k===k&&a.o.length>2&&vis(bbOf(a.o)));
 b.fillStyle='#000';b.strokeStyle='#000';b.lineCap=b.lineJoin='round'; // mask of where trees may not grow
 /* lawns, scrub, sand, parking, construction */
 for(const a of by('grass')){areaPath(c,a);c.fillStyle='#a6d36c';c.fill('evenodd');c.strokeStyle='rgba(60,110,40,.35)';c.lineWidth=.8;c.stroke()}
 for(const a of by('scrub')){areaPath(c,a);c.fillStyle='#8db560';c.fill('evenodd')}
 for(const a of by('sand')){areaPath(c,a);c.fillStyle='#eddcaa';c.fill('evenodd');areaPath(b,a);b.fill('evenodd')}
 for(const a of by('parking')){areaPath(c,a);c.fillStyle='#b4b8bf';c.fill('evenodd');areaPath(b,a);b.fill('evenodd')}
 for(const a of by('construction')){areaPath(c,a);c.fillStyle='#c9a77c';c.fill('evenodd');c.save();areaPath(c,a);c.clip('evenodd');const bb=bbox(a.o);
  for(let i=0;i<500;i++){c.fillStyle=r()<.5?'rgba(120,90,50,.25)':'rgba(255,240,210,.2)';c.beginPath();c.ellipse(bb[0]+r()*(bb[2]-bb[0]),bb[1]+r()*(bb[3]-bb[1]),1+r()*4,.6+r()*2,r()*3,0,7);c.fill()}
  c.strokeStyle='rgba(110,80,50,.35)';c.lineWidth=1.4;for(let i=0;i<30;i++){const x=bb[0]+r()*(bb[2]-bb[0]),y=bb[1]+r()*(bb[3]-bb[1]);c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+16,y+8*(r()-.5),x+32,y+r()*8);c.stroke()}c.restore();
  c.strokeStyle='#5f6b62';c.lineWidth=1.2;c.setLineDash([3,1.5]);areaPath(c,a);c.stroke();c.setLineDash([]);areaPath(b,a);b.fill('evenodd');MAP.construction=a}
 /* forest floor */
 const forest=by('forest');for(const a of forest){areaPath(c,a);c.fillStyle='#4a8238';c.fill('evenodd')}
 if(FULL&&forest.length&&PARKR.some(R=>!(rx>=R[0]&&ry>=R[1]&&rx+rw<=R[2]&&ry+rh<=R[3]))){c.save();c.beginPath();c.rect(rx,ry,rw,rh);for(const R of PARKR)c.rect(R[0],R[1],R[2]-R[0],R[3]-R[1]);c.clip('evenodd'); /* outside the parks: a canopy of tree tops */
  const pat=canopy(c);for(const a of forest){areaPath(c,a);c.fillStyle=pat;c.fill('evenodd')}c.restore()}
 /* water: bank shadow, pale rim, turquoise, deeper centre */
 const water=by('water');
 for(const a of water){areaPath(c,a);c.strokeStyle='rgba(60,95,45,.35)';c.lineWidth=5;c.stroke();areaPath(b,a);b.fill('evenodd');b.lineWidth=6;b.stroke()}
 for(const a of water){c.save();areaPath(c,a);c.clip('evenodd');areaPath(c,a);c.fillStyle='#4fb3d0';c.fill('evenodd');
  for(const[w,col]of[[26,'#5cbcd6'],[14,'#6fcbe0'],[7,'#9fe0e8'],[2.4,'#d8f3f2']]){c.strokeStyle=col;c.lineWidth=w;areaPath(c,a);c.stroke()}c.restore()}
 for(const l of OSM.lines.filter(l=>l.k==='stream'))for(const p of lp(l)){c.strokeStyle='#8fd8e6';c.lineWidth=3;pathOf(c,p);c.stroke()}
 const waterQ=first?OSM.areas.filter(a=>a.k==='water'&&a.o.length>2):water,onWater=(x,y)=>waterQ.some(a=>{const q=bbOf(a.o);return x>=q[0]&&x<=q[2]&&y>=q[1]&&y<=q[3]&&ptIn(x,y,a.o)&&!(a.i||[]).some(h=>ptIn(x,y,h))});
 c.strokeStyle='rgba(255,255,255,.4)';c.lineWidth=.5;for(let i=0;i<1500*RA_;i++){const x=rx+r()*rw,y=ry+r()*rh;if(!onWater(x,y))continue;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+2,y-1,x+4,y);c.stroke()}
 /* roads (real alignments): resort drives, service roads; bus loops */
 {const RW={road1:8.5,road2:6.5,road3:3.8},roads=OSM.lines.filter(l=>RW[l.k]).sort((p,q)=>RW[p.k]-RW[q.k]);
  for(const pass of[0,1])for(const l of roads)for(const p of lp(l)){c.strokeStyle=pass?(l.k==='road3'?'#c3c5cb':'#b3b7c0'):'rgba(90,96,104,.55)';c.lineWidth=RW[l.k]+(pass?0:1.3);pathOf(c,p);c.stroke();if(!pass){b.lineWidth=RW[l.k]+5;pathOf(b,p);b.stroke()}}
  c.strokeStyle='rgba(255,255,255,.7)';c.lineWidth=.45;c.setLineDash([3,3.5]);for(const l of roads)if(l.k!=='road3')for(const p of lp(l)){pathOf(c,p);c.stroke()}c.setLineDash([])}
 /* paved plazas and walkways */
 const PAVE='#ede1d6',EDGE='#cdbcae';
 const WOOD='#cfa978',WEDGE='#94714b',woodA=a=>{if(!CRES)return false;const q=bbOf(a.o);return onBoardwalk((q[0]+q[2])/2,(q[1]+q[3])/2)},woodP=p=>{if(!CRES)return false;const m=p.p[p.p.length>>1];return onBoardwalk(m[0],m[1])};
 for(const a of by('ped')){const w_=woodA(a);areaPath(c,a);c.strokeStyle=w_?WEDGE:EDGE;c.lineWidth=1.4;c.stroke();c.fillStyle=w_?WOOD:PAVE;c.fill('evenodd');
  if(w_){const q=bbOf(a.o);c.save();areaPath(c,a);c.clip('evenodd');c.strokeStyle='rgba(110,80,45,.35)';c.lineWidth=.22;for(let x=q[0]-(q[3]-q[1]);x<q[2];x+=1.1){c.beginPath();c.moveTo(x,q[3]);c.lineTo(x+(q[3]-q[1])*.35,q[1]);c.stroke()}c.restore()}
  areaPath(b,a);b.fill('evenodd')}
 for(const p of OSM.paths.filter(p=>p.a&&vis(bbOf(p.p)))){c.fillStyle=PAVE;pathOf(c,p.p,1);c.fill();pathOf(b,p.p,1);b.fill()}
 const paths=OSM.paths.filter(p=>!p.a&&vis(bbOf(p.p)));
 for(const pass of[0,1])for(const p of paths){const w_=woodP(p);c.strokeStyle=pass?(w_?WOOD:p.q?'#e3d6c8':PAVE):(w_?WEDGE:EDGE);c.lineWidth=p.w+(pass?0:1.2);pathOf(c,p.p);c.stroke();if(!pass){b.lineWidth=p.w+6;pathOf(b,p.p);b.stroke()}}
 if(CRES){c.strokeStyle='rgba(110,80,45,.4)';c.setLineDash([.22,.9]);for(const p of paths)if(woodP(p)){c.lineWidth=p.w;pathOf(c,p.p);c.stroke()}c.setLineDash([])} /* the boardwalk's planks */
 for(let i=0;i<5000*RA_;i++){const x=rx+r()*rw,y=ry+r()*rh;c.fillStyle=r()<.5?'rgba(170,140,120,.10)':'rgba(255,255,255,.12)';c.fillRect(x,y,.6,.6)}
 /* gardens: lawn beds with flower borders */
 for(const a of by('garden')){areaPath(c,a);c.fillStyle='#93c862';c.fill('evenodd');c.save();areaPath(c,a);c.clip('evenodd');c.strokeStyle='#5f9e45';c.lineWidth=1.6;areaPath(c,a);c.stroke();
  const L=a.o.length;for(let i=0;i<L;i++){const p=a.o[i],q=a.o[(i+1)%L],d=Math.hypot(q[0]-p[0],q[1]-p[1]);for(let t=0;t<d;t+=1.1){const x=p[0]+(q[0]-p[0])*t/d,y=p[1]+(q[1]-p[1])*t/d;c.fillStyle=['#e8455f','#f6c445','#ff8fc8','#ffffff','#e84a3c','#b06ae8'][hsh(i*31+(t*7|0))%6];c.beginPath();c.arc(x,y,.75,0,7);c.fill()}}c.restore();areaPath(b,a);b.fill('evenodd')}
 for(const a of[...by('bridge'),...by('pier')]){areaPath(c,a);c.fillStyle=a.k==='pier'?'#b98e5e':'#dccbb4';c.fill();c.strokeStyle=a.k==='pier'?'#8a6a45':'#b9a68d';c.lineWidth=.6;c.stroke()}
 for(const l of OSM.lines.filter(l=>l.k==='pier'))for(const p of lp(l)){c.strokeStyle='#b98e5e';c.lineWidth=2.5;pathOf(c,p);c.stroke()}
 for(const l of OSM.lines.filter(l=>l.k==='hedge'))for(const p of lp(l)){c.strokeStyle='#3f7a35';c.lineWidth=2.2;pathOf(c,p);c.stroke();b.lineWidth=4;pathOf(b,p);b.stroke()}
 /* railroad (real alignment), streetcar tracks, Speedway */
 const rail=OSM.routes.rail;c.strokeStyle='#8a7357';c.lineWidth=3.6;pathOf(c,rail);c.stroke();
 {const R_=mkPath(rail);c.strokeStyle='#5d4a36';c.lineWidth=.6;for(let d=0;d<R_.L;d+=2.4){const[x,y,a]=R_.at(d),nx=-Math.sin(a)*2.1,ny=Math.cos(a)*2.1;c.beginPath();c.moveTo(x-nx,y-ny);c.lineTo(x+nx,y+ny);c.stroke()}
  c.strokeStyle='#cfc8bc';c.lineWidth=.45;for(const off of[-1,1]){c.beginPath();for(let d=0;d<R_.L;d+=3){const[x,y,a]=R_.at(d);const px=x-Math.sin(a)*off,py=y+Math.cos(a)*off;d?c.lineTo(px,py):c.moveTo(px,py)}c.stroke()}}
 b.lineWidth=10;pathOf(b,rail);b.stroke();
 for(const l of OSM.lines.filter(l=>l.k==='rail'))for(const p of lp(l)){c.strokeStyle='#8a7357';c.lineWidth=3;pathOf(c,p);c.stroke()}
 {const T_=mkPath(OSM.routes.tram);c.strokeStyle='#8b8e94';c.lineWidth=.35;for(const off of[-.7,.7]){c.beginPath();for(let d=0;d<T_.L;d+=2){const[x,y,a]=T_.at(d);d?c.lineTo(x-Math.sin(a)*off,y+Math.cos(a)*off):c.moveTo(x-Math.sin(a)*off,y+Math.cos(a)*off)}c.stroke()}}
 const race=OSM.lines.filter(l=>l.k==='race');
 if(OSM.routes.safari){const sp=OSM.routes.safari;if(vis(bbOf(sp))){for(const[col,w]of[['rgba(90,70,40,.25)',5.5],['#c9ae7c',4],['rgba(150,120,80,.5)',.5]]){c.strokeStyle=col;c.lineWidth=w;c.lineJoin='round';c.lineCap='round';pathOf(c,sp);c.stroke()}}} /* Kilimanjaro Safaris' dirt road through the savannas (its trucks are drawn live in render.js) */
 if(OSM.routes.testtrack)ttPad(c); /* the pad inside Test Track's loop */
 for(const[col,w]of[['rgba(30,40,30,.25)',7],['#5d636d',5],['#ffffff',.4]]){c.strokeStyle=col;c.lineWidth=w;if(w<1)c.setLineDash([2,2]);for(const l of race)for(const p of lp(l)){pathOf(c,p);c.stroke()}c.setLineDash([])}
 for(const l of race)for(const p of lp(l)){b.lineWidth=9;pathOf(b,p);b.stroke()}
 /* buildings, rockwork and trees, painted north-to-south so nearer things overlap farther ones */
 const{b:tronB,cv:tronCv}=tronParts();
 let evB=null; /* Everest's show building, whose footprint the mountain fills */
 const B=[],late=[],castleB=OSM.buildings.find(q=>q.n===(DL?'Sleeping Beauty Castle':'Cinderella Castle')),towerB=OSM.buildings.find(q=>q.n==='The Twilight Zone Tower of Terror');
 for(const q of OSM.buildings){if(q.p.length<3)continue;const bb=bbOf(q.p);if(!vis(bb))continue;
  const cx_=(bb[0]+bb[2])/2,cy_=(bb[1]+bb[3])/2,ep_=epLand(cx_,cy_),land=(ep_&&ep_!=='none'?ep_:cresOf(cx_,cy_)||dsOf(cx_,cy_,q.k))||ep_||landBld(cx_,cy_)||akResOf(cx_,cy_)||resortOf(cx_,cy_)||'none',st=LANDSTYLE[land]||LANDSTYLE.none,hs=hsh(Math.round(cx_*31+cy_*17));
  if(q===castleB||(castleB&&ptIn(cx_,cy_,castleB.p))||q.n==='Space Mountain'||DL&&q.n==='Matterhorn Bobsleds')continue;
  let wall=st[0][hs%st[0].length],roof=q.c&&/^#/.test(q.c)?q.c:st[1][(hs>>>4)%st[1].length],hh=q.h*S2;
   if(DL&&typeof dlBuilding==='function'){const f=dlBuilding(q,bb,land,hh,hs);if(f===false)continue;if(Array.isArray(f)){for(const it of f)B.push({y:it.y,f:()=>it.f(c,e)});continue}if(f){B.push({y:bb[3],f:()=>f(c,e)});continue}} /* Disneyland's landmarks and show buildings (map-art-dl.js) */
   if(!DL&&typeof wdwBuilding==='function'){const f=wdwBuilding(q,bb,land,hh,hs);if(f===false)continue;if(Array.isArray(f)){for(const it of f)B.push({y:it.y,f:()=>it.f(c,e)});continue}if(f){B.push({y:bb[3],f:()=>f(c,e)});continue}} /* Walt Disney World's land façades and landmarks (map-art-wdw.js) */
  if(q.n==='Disney’s Contemporary Resort'||q.n==="Disney's Contemporary Resort"){late.push(()=>aframe(c,e,bb,hh));continue} // painted after the monorail beams, which run behind and through it
  if(q.k==='tent'){B.push({y:bb[3],f:()=>tent(c,cx_,bb[3],(bb[2]-bb[0])/2,hh+4,['#d65a8a','#5a8ad6','#e2a321','#7b4fc0'][hs%4])});continue}
  if(land.startsWith('ep')&&q.n==='The Land'){const qq=q;B.push({y:bb[3],f:()=>landPavilion(c,e,qq,bb,S2)});continue}
  if(land.startsWith('ep')&&q.k==='greenhouse'&&bb[0]>3650+(OSM.dx||0)&&bb[2]<3900+(OSM.dx||0)&&bb[1]>5450&&bb[3]<5700)continue; /* The Land's round greenhouse: part of its painting */
  if(!q.n&&TTSKIP(bb))continue; /* the map's unnamed copy of Test Track's building and the 'roof' it draws over the whole outdoor track */
  if(land.startsWith('ep')&&q.n==='Test Track'){const qq=q;B.push({y:bb[3],f:()=>ttBuilding(c,e,qq,bb,S2)});continue}
  if(land.startsWith('ep')&&q.n==='Spaceship Earth'){B.push({y:bb[3],f:()=>spaceshipEarth(c,e,cx_,(bb[1]+bb[3])/2,(bb[2]-bb[0])/2,S2)});continue}
  if(land==='ep_mexico'&&q.n==='Mexico Pavilion'){B.push({y:bb[3],f:()=>mexicoPyramid(c,e,q.p,S2)});continue}
  if(q.n==='Walt Disney World Dolphin Resort'){const qq=q;B.push({y:bb[3],f:()=>dolphinResort(c,e,qq,S2)});continue}
  if(q.n==='Walt Disney World Swan Resort'){const qq=q;B.push({y:bb[3],f:()=>swanResort(c,e,qq,S2)});continue}
  if(OSM.ak&&OSM.places.everest&&land==='as'&&Math.hypot(cx_-OSM.places.everest[0],cy_-OSM.places.everest[1])<48&&(bb[2]-bb[0])>20){if(!evB||(bb[2]-bb[0])*(bb[3]-bb[1])>(evB[2]-evB[0])*(evB[3]-evB[1]))evB=bb;continue} /* Expedition Everest's show building: the painted mountain stands on its footprint instead (below) */
  if(q.n==='Tree of Life'&&OSM.ak&&land==='di'){B.push({y:bb[3],f:()=>treeOfLife(c,e,cx_,bb[3]-(bb[3]-bb[1])*.3,(bb[2]-bb[0])/2,S2)});continue}
  if(q.n==='The Twilight Zone Tower of Terror'){const qq=q;B.push({y:bb[3],f:()=>towerHotel(c,e,qq,bb,S2)});continue}
  if(towerB&&q!==towerB&&!q.n&&ptIn(cx_,cy_,towerB.p))continue; /* the Tower's own inner outline: part of its painting */
  if(q.n==="Jim Henson's Muppet*Vision 3-D"){const qq=q;B.push({y:bb[3],f:()=>{extrude(c,e,qq.p,hh,'#f1e3bd','#cdb98f',{noWin:true,ridge:false,deco:muppetDeco});muppetSign(c,e,bb,hh)}});
   const W_=OSM.areas.find(a=>a.k==='water'&&(()=>{const b=bbox(a.o);return b[2]-b[0]<14&&Math.abs(b[0]-bb[2])<25&&Math.abs(b[1]-bb[1])<25})());
   if(W_){const wb=bbox(W_.o);B.push({y:wb[3]+.5,f:()=>courtyardFountain(c,e,(wb[0]+wb[2])/2,(wb[1]+wb[3])/2)})}continue}
  if(!q.n&&POS['Pizza Rizzo']&&ptIn(POS['Pizza Rizzo'].c[0],POS['Pizza Rizzo'].c[1],q.p)){const qq=q;B.push({y:bb[3],f:()=>extrude(c,e,qq.p,hh,'#b9553f','#7a4b3c',{ridge:false,deco:(c,p,q2,L,h)=>{c.strokeStyle='#f3e6c8';c.lineWidth=.6;c.beginPath();c.moveTo(p[0],p[1]-h+.4);c.lineTo(q2[0],q2[1]-h+.4);c.moveTo(p[0],p[1]-h*.45);c.lineTo(q2[0],q2[1]-h*.45);c.stroke()}})});continue} /* PizzeRizzo and Mama Melrose's: brick, cream trim */
  if(q.n==="The Sorcerer's Hat"){B.push({y:bb[3]+2,f:()=>sorcHat(c,e,cx_,(bb[1]+bb[3])/2,S2)});continue}
  if(q.n==='Earful Tower'){B.push({y:bb[3]+1,f:()=>earfulTower(c,e,cx_,(bb[1]+bb[3])/2,S2)});continue}
  if(q.n==="Mickey and Minnie's Runaway Railway"||q.n==='The Great Movie Ride'){const qq=q;B.push({y:bb[3],f:()=>{extrude(c,e,qq.p,hh,'#d8c9b0','#9d8f7a',{noWin:true,ridge:false});chineseTheatre(c,e,bb,S2)}});continue}
  if(q.n==='Rock ’n’ Roller Coaster Starring The Muppets'||q.n==="Rock 'n' Roller Coaster Starring Aerosmith"){const qq=q;B.push({y:bb[3],f:()=>{extrude(c,e,qq.p,hh,'#3a3d48','#5a5e6a',{noWin:true,ridge:false});const g_=OSM.places.hsbooth||[bb[2],bb[3]];bigGuitar(c,bb[2]-8,bb[3]-4,26)}});continue}
  if(tronB&&q===tronB){B.push({y:bb[3],f:()=>tronBuilding(c,e,q,hh)});continue}
  if(tronCv&&q===tronCv){const qq=q;B.push({y:bb[3]+2,f:()=>tronCanopy(c,e,qq.p,bb)});continue} /* the TRON canopy */
  if(q.k==='roof'){roof=tone(roof,.25);hh=Math.min(hh,3.4)}
  if(/Rapunzel/.test(q.n)){B.push({y:bb[3],f:()=>{extrude(c,e,q.p,26,'#e9d8c6','#7b4fc0',{noWin:true});c.fillStyle='#7b4fc0';c.beginPath();c.moveTo(bb[0]-1,bb[1]-26);c.lineTo(cx_,bb[1]-38);c.lineTo(bb[2]+1,bb[1]-26);c.fill()}});continue}
  if(/train_station/.test(q.k||'')){wall='#c9563f';roof='#9e2f2f'}
  if(LANDSTYLE[land]&&/^(yc|bc|bcv|bwi|bwv|dol|swan|swr)$/.test(land)&&/Convention/.test(q.n||''))roof='#c6cacd'; /* the resorts' convention halls: plain pale roofs */
  if(land.startsWith('ep')&&/^Project Tomorrow/.test(q.n))hh=Math.min(hh,6*S2); /* Spaceship Earth's low post-show building, not a tower */
  const qq=q,big=(land.startsWith('ep')||HSL_ART.has(land)||AKL_ART.has(land))&&(bb[2]-bb[0])*(bb[3]-bb[1])>1500;B.push({y:bb[3],f:()=>{extrude(c,e,qq.p,hh,wall,roof,{noGlow:land==='none',ridge:land!=='ms'&&land!=='ep_fw',noWin:big||land==='ep_fw'||/Convention/.test(qq.n||''),deco:cresDeco(land)||(DL&&land==='nos'&&typeof nosDeco==='function'?nosDeco:undefined)});if(land==='ms'&&(bb[2]-bb[0])*(bb[3]-bb[1])>120)storefronts(c,qq.p,hh,bb,hs)}})}
 if(DL&&typeof dlLandmarks==='function')dlLandmarks(c,e,B,vis,S2); /* Disneyland's rock spires, mountains, wheel and coaster tracks */
 if(OSM.ak){const P2=OSM.places; /* Animal Kingdom's hand-drawn landmarks */
  if(evB){const b_=evB,hw=(b_[2]-b_[0])/2,k=Math.min(1.1,hw*.75/.8/(61*S2)),bx=(b_[0]+b_[2])/2+(b_[2]-b_[0])*.12,by=(b_[1]+b_[3])/2+(b_[3]-b_[1])*.12;B.push({y:b_[3],f:()=>everestMtn(c,e,bx,by,S2*k)})} /* inside the building's footprint, set back from its walkway side (south-west), so the walkway and queue in front stay clear */
  if(OSM.lands.pa){const pb=bbox(OSM.lands.pa),mx=(pb[0]+pb[2])/2+25,my=(pb[1]+pb[3])/2-30;if(vis([mx-90,my-110,mx+90,my+60]))B.push({y:pb[3]+60,f:()=>floatingMtns(c,e,mx,my,S2*1.6)})} /* over Pandora's walkways, drawn after its show buildings */
  if(P2.blizzard&&vis([P2.blizzard[0]-60,P2.blizzard[1]-60,P2.blizzard[0]+60,P2.blizzard[1]+10]))B.push({y:P2.blizzard[1]+40,f:()=>gushmore(c,e,P2.blizzard[0],P2.blizzard[1]+15,S2*1.3)})}
 if(OSM.falcon){const fb=bbox(OSM.falcon);if(vis(fb))B.push({y:fb[3]+200,f:()=>falcon(c,e,OSM.falcon)})} /* drawn after Smugglers Run's building, which its pad sits against */
 /* Crescent Lake details: the Yacht Club's lighthouse, Stormalong Bay's shipwreck, Luna Park's coaster slide */
 if(CRES){const P2=OSM.places;
  if(CRES.storm){const sb=bbox(CRES.storm);pathOf(c,CRES.storm,1);c.fillStyle='#8fd8d0';c.fill();c.strokeStyle='#e9dcb8';c.lineWidth=1.4;c.stroke();c.save();pathOf(c,CRES.storm,1);c.clip();c.strokeStyle='rgba(255,255,255,.5)';c.lineWidth=.4;for(let i=0;i<40;i++){const x=sb[0]+hsh(i*7)%1000/1000*(sb[2]-sb[0]),y=sb[1]+hsh(i*13+5)%1000/1000*(sb[3]-sb[1]);c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+1.5,y-.8,x+3,y);c.stroke()}c.restore();
   if(vis(sb))B.push({y:sb[3]-2,f:()=>shipwreck(c,sb[0]+(sb[2]-sb[0])*.3,(sb[1]+sb[3])/2,11)})}
  if(P2.bydock&&vis([P2.bydock[0]-10,P2.bydock[1]-20,P2.bydock[0]+10,P2.bydock[1]+5]))B.push({y:P2.bydock[1],f:()=>lighthouse(c,e,P2.bydock[0],P2.bydock[1],20)});
  if(CRES.luna){const lb=bbox(CRES.luna);if(vis(lb))B.push({y:lb[3],f:()=>coasterSlide(c,lb[2]+4,(lb[1]+lb[3])/2+4,6)})}}
 // rockwork: the real rock areas (Big Thunder, Tiana's, Seven Dwarfs, the Beast's hill) raised into spires
 for(const a of by('rock')){const bb=bbox(a.o),land=landOf((bb[0]+bb[2])/2,(bb[1]+bb[3])/2),col=land==='fr'?['#c9683a','#dd8a4e','#a54b2a']:land==='adv'?['#b9a27a','#d1bd94','#93805c']:land==='sw'?['#bfa889','#d8c4a4','#8f7a5e']:['#9c9a92','#b9b6ac','#7f7c74'],tall=land==='sw'?2.6:1;b.fillRect(bb[0],bb[1]-20*tall,bb[2]-bb[0],bb[3]-bb[1]+20*tall);
  B.push({y:bb[3],f:()=>{areaPath(c,a);c.fillStyle=col[2];c.fill('evenodd');const R2=seeded(bb[0]*7+bb[1]|0),sp=[];
   const big=Math.min(1,Math.sqrt((bb[2]-bb[0])*(bb[3]-bb[1]))/45);for(let i=0;i<Math.max(3,(bb[2]-bb[0])*(bb[3]-bb[1])/110);i++){const x=bb[0]+R2()*(bb[2]-bb[0]),y=bb[1]+R2()*(bb[3]-bb[1]);if(ptIn(x,y,a.o))sp.push([x,y,(3+R2()*14)*(.35+.65*big)*tall,(2+R2()*4)*(.5+.5*big)])}
   sp.sort((u,v)=>u[1]-v[1]);for(const[x,y,h,w]of sp){poly4(c,[[x-w,y],[x-w*.6,y-h*.6],[x-w*.2,y-h],[x+w*.3,y-h*.85],[x+w*.7,y-h*.4],[x+w,y]],col[0]);poly4(c,[[x-w*.2,y-h],[x+w*.3,y-h*.85],[x+w*.1,y-h*.2],[x-w*.4,y-h*.5]],col[1])}}})}
 // Cinderella Castle on its real footprint
 if(castleB){const CS=DL?SBC:CST,bb=bbox(castleB.p),k=DL?Math.max((bb[2]-bb[0])/CS.w,30*OSM.S/CS.w)*1.3:Math.max((bb[2]-bb[0])/66,58*OSM.S/66)*1.25,cx_=(bb[0]+bb[2])/2,oy=bb[3]-2;MAP.castleAt=[cx_,oy,k];MAP.castleFoot=bb;
  const img=CASTLE_IMG&&CASTLE_IMG.naturalWidth?CASTLE_IMG:null; /* the owner's illustration of each resort's castle (castle.png / castle-dl.png); the drawn castle if it is missing */
  if(img){ // the illustrated castle image, standing on the castle's real footprint (bottom centre = the front gate)
   const w=DL?CS.box[0]*k*1.1:66*k*1.3,h=w*img.naturalHeight/img.naturalWidth,x0=cx_-w/2,y0=oy-h*(DL?.95:1)+2;MAP.castleImg=true; /* Disneyland's picture has its drawbridge and path at the bottom: they reach out in front of the footprint */
   B.push({y:bb[3],f:()=>{c.drawImage(img,x0,y0,w,h);e.save();e.globalAlpha=.32;e.drawImage(img,x0,y0,w,h);e.restore()}}); // the glow copy makes it read as floodlit at night
   if(!(MAP.castleMSS>=mss)){const cc=document.createElement('canvas');cc.width=Math.ceil(w*mss);cc.height=Math.ceil(h*mss);cc.getContext('2d').drawImage(img,0,0,cc.width,cc.height);
    MAP.castle=cc;MAP.castleBox=[x0,y0,w,h];MAP.castleMSS=mss}}
  else{B.push({y:bb[3],f:()=>castleArt(c,e,cx_,oy,k,.9,CS)});
   if(!(MAP.castleMSS>=mss)){const cw_=CS.box[0]*k,ch_=CS.box[1]*k,cc=document.createElement('canvas');cc.width=Math.ceil(cw_*mss);cc.height=Math.ceil(ch_*mss);const ccx=cc.getContext('2d');ccx.scale(mss,mss);castleArt(ccx,null,cw_/2,ch_-4,k,.9,CS);
    MAP.castle=cc;MAP.castleBox=[cx_-cw_/2,oy-ch_+4,cw_,ch_];MAP.castleMSS=mss}}}
 ttTrack(c,e,B,vis); /* Test Track's outdoor track on its stilts */
 // Space Mountain on its real footprint
 {const q=OSM.buildings.find(q=>q.n==='Space Mountain');if(q){const bb=bbox(q.p),rx=(bb[2]-bb[0])/2;B.push({y:bb[3],f:()=>spaceDome(c,e,(bb[0]+bb[2])/2,(bb[1]+bb[3])/2,rx)})}}
 if(DL){const q=OSM.buildings.find(q=>q.n==='Matterhorn Bobsleds');if(q){const bb=bbox(q.p),rx=Math.min(bb[2]-bb[0],bb[3]-bb[1])/2;if(vis(bb))B.push({y:bb[3],f:()=>matterhorn(c,e,(bb[0]+bb[2])/2,bb[3]-rx*.35,rx,S2)})}} /* Disneyland's Matterhorn on its real footprint */
 // details OpenStreetMap doesn't model: flume mountain, mine mountain, treehouse, TRON canopy
 for(const a of AT){if(!['mtn2','mtn3','tree'].includes(a.k)&&!(a.k==='tron'&&!tronB)||!vis([a.x-40,a.y-40,a.x+40,a.y+40]))continue; /* TRON has its own art on its real outlines, when the map data has them */const f=attractionArt(c,e,a);if(!f)continue;const S=a.k==='tron'?1.6:1.25;
  B.push({y:a.y+12,f:()=>{for(const ctx of[c,e]){ctx.save();ctx.translate(a.x,a.y);ctx.scale(S,S);ctx.translate(-a.x,-a.y)}f();c.restore();e.restore()}})}
 /* trees: every mapped tree, plus canopy filling the real forests (worked out once, reused by the close-up layers) */
 if(!MAP.crowns){const BW=blk.width,BH=blk.height,bd=b.getImageData(0,0,BW,BH).data,free=(x,y)=>{if(!(x>1&&y>1&&x<W-1&&y<H-1)||!inRegion(x,y))return false;return bd[((y*HS|0)*BW+(x*HS|0))*4+3]<10};
  const fm=document.createElement('canvas');fm.width=BW;fm.height=BH;{const f=fm.getContext('2d');f.scale(HS,HS);f.fillStyle='#000';for(const a of OSM.areas.filter(a=>a.k==='forest'&&a.o.length>2)){areaPath(f,a);f.fill('evenodd')}}
  const fmd=fm.getContext('2d').getImageData(0,0,BW,BH).data,inForest=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&fmd[((y*HS|0)*BW+(x*HS|0))*4+3]>10;
  /* which land a tree stands in, looked up once per 6-unit cell (searching every land's outline for each of ~300,000 trees took a minute) */
  const LK=new Map(),landAt=(x,y)=>{const key=((x/6)|0)*65536+((y/6)|0);let v=LK.get(key);if(v===undefined){v=landFast(x,y)||resortOf(x,y)||'';LK.set(key,v)}return v||null};
  const PALM={adv:.6,poly:.55,gf:.25,cont:.2,ttc:.3},kind=(x,y,f)=>{const l=landAt(x,y),q=r();return q<(PALM[l]||0)*f?'palm':(l==='fr'||l==='lib'||l==='wl'||l==='fw'||(!l&&f<1))&&q<(l==='wl'||l==='fw'?.55:f<1?.22:.3)?'pine':'crown'};
  const mk=n=>{try{performance.mark('dah-'+n)}catch(e){}};mk('crowns0');MAP.crowns=[];
  for(const[x,y]of OSM.trees)if(!onWater(x,y))MAP.crowns.push([x,y,2.8+r()*1.6,kind(x,y,1),(r()*CROWN.length)|0,inForest(x,y)]);
  /* the filler trees, on a staggered 3.6-unit grid. Only round the parks (each park's box plus the 72 units over which its trees
     thin out into the canopy texture): walking the whole map was ~8 million points at Walt Disney World, a long wait at start-up */
  const RB=FULL?PARKR.map(R=>[Math.max(0,R[0]-72),Math.max(0,R[1]-72),Math.min(W,R[2]+72),Math.min(H,R[3]+72)]):[[0,0,W,H]];
  RB.forEach((G,gi)=>{const y0=3+Math.ceil(Math.max(0,G[1]-3)/3.6)*3.6;for(let y=y0;y<G[3];y+=3.6){const x0=3+((y/3.6|0)%2)*1.8;for(let x=x0+Math.ceil(Math.max(0,G[0]-x0)/3.6)*3.6;x<G[2];x+=3.6){
   let dup=false;for(let k=0;k<gi;k++){const E=RB[k];if(x>=E[0]&&x<E[2]&&y>=E[1]&&y<E[3]){dup=true;break}}if(dup)continue; /* already done for an earlier park */
   const jx=x+(r()-.5)*2,jy=y+(r()-.5)*2;if(FULL&&!inParkR(jx,jy)){let d=1e9;for(const R of PARKR)d=Math.min(d,Math.hypot(Math.max(R[0]-jx,0,jx-R[2]),Math.max(R[1]-jy,0,jy-R[3])));if(d>70||r()<d/70)continue} /* between the parks: the canopy texture instead; the park's own trees thin out over it for a little way, so the two blend */if(!free(jx,jy)||!free(jx,jy-3))continue;
   const inF=inForest(jx,jy);if(!inF&&r()>.012)continue;MAP.crowns.push([jx,jy,inF?3+r()*2.4:3+r()*1.6,kind(jx,jy,.75),(r()*CROWN.length)|0,inF])}}})
  mk('crowns-placed');/* soft shadows (light from the upper left) */
  const sh=document.createElement('canvas');sh.width=BW;sh.height=BH;const sx=sh.getContext('2d');sx.scale(HS,HS);sx.fillStyle='#000';
  for(const[x,y,rd]of MAP.crowns){sx.beginPath();sx.ellipse(x+rd*.9,y+rd*.5,rd*1.2,rd*.85,0,0,7);sx.fill()}
  for(const q of OSM.buildings){if(q.p.length<3)continue;const hh=q.h*S2;for(let t=0;t<=1;t+=.25){sx.beginPath();q.p.forEach(([x,y],i)=>i?sx.lineTo(x+hh*.55*t,y+hh*.12*t):sx.moveTo(x+hh*.55*t,y+hh*.12*t));sx.closePath();sx.fill()}}
  mk('shadows-drawn');MAP._shadow=softBlur(softBlur(sh,Math.max(1.5,4*HS)),Math.max(1.2,2*HS));mk('shadows-blurred')}
 c.save();c.globalAlpha=.34;c.drawImage(MAP._shadow,0,0,W,H);c.restore();
 const seen=(x,y)=>x>rx-10&&x<rx+rw+10&&y>ry-4&&y<ry+rh+22;
 c.fillStyle='#2a5a28';for(const[x,y,rd,k,v,inF]of MAP.crowns)if(k==='crown'&&inF&&seen(x,y)){c.beginPath();c.arc(x+rd*.2,y-rd*.5,rd*1.12,0,7);c.fill()}
 for(const[x,y,rd,k,v]of MAP.crowns)if(seen(x,y))B.push({y,f:k==='crown'?()=>c.drawImage(CROWN[v],x-rd*1.25,y-rd*2.2,rd*2.5,rd*2.5):k==='pine'?()=>c.drawImage(PINE,x-rd*.9,y-rd*2.9,rd*1.8,rd*2.9):()=>tree(c,x,y,rd*1.1,'#4f9a3c','palm')});
 /* real street lamps, in depth order with everything else, so a building in front of one hides it */
 for(const[x,y]of OSM.lamps)if(vis([x-1,y-4,x+1,y+1]))B.push({y,f:()=>{c.fillStyle='rgba(70,80,75,.55)';c.fillRect(x-.18,y-2.6,.36,2.6);c.fillStyle='#fffaf0';c.beginPath();c.arc(x,y-2.9,.5,0,7);c.fill()}});
 B.sort((p,q)=>p.y-q.y).forEach(o=>o.f());
 /* elevated tracks over everything: PeopleMover and monorail beams */
 const beam=(p,w,col)=>{c.strokeStyle='rgba(30,40,40,.18)';c.lineWidth=w+2;c.save();c.translate(2,2);pathOf(c,p);c.stroke();c.restore();c.strokeStyle=tone(col,-.25);c.lineWidth=w+.8;pathOf(c,p);c.stroke();c.strokeStyle=col;c.lineWidth=w;pathOf(c,p);c.stroke()};
 {const d=SMDOME();c.save();if(d){c.beginPath();c.rect(-1e5,-1e5,3e5,3e5);domePath(c,d[0],d[1],d[2]*.97);c.clip('evenodd')}beam(OSM.routes.pm,2.4,'#dfe5ec');c.restore()} /* the PeopleMover runs right up to Space Mountain and goes indoors at the dome's edge */
 {const q=OSM.buildings.find(q=>q.n==='Space Mountain');if(q){const bb=bbox(q.p);if(vis(bb)){MAP.nulE=MAP.nulE||document.createElement('canvas').getContext('2d');spaceDome(c,MAP.nulE,(bb[0]+bb[2])/2,(bb[1]+bb[3])/2,(bb[2]-bb[0])/2,true)}}} /* (again: no second shadow, which had darkened the trees round it) */ /* the PeopleMover runs into Space Mountain, so the dome is painted again over its beam */
for(const p of OSM.monoLines)beam(p,2.6,'#f1f3f6');if(DL&&typeof dlMonoThrough==='function')dlMonoThrough(c,e,vis);skylinerArt(c,e,vis);late.forEach(f=>f());
 MAP.lamps=OSM.lamps; /* (painted above, in depth order) */
 return{base,glow}}
/* ---------- attraction illustrations ---------- */
function attractionArt(c,e,a){const x=a.x,y=a.y,L=SC[a.l];
 switch(a.k){
  case'box':return()=>{const st={tom:{wall:'#e4ebf3',roof:'#9fbfe0',roofType:'flat',trim:'#7aa6d6',win:'#3d6fa8'},fan:{wall:'#f4e8d6',roof:'#6a4fb0',roofType:'gable',trim:'#fff',win:'#4f6f96'},
   lib:{wall:'#c25c48',roof:'#566070',roofType:'gable',trim:'#f4ece0',win:'#3b4a66'},fr:{wall:'#b98352',roof:'#6f4a2f',roofType:'gable',trim:'#e8d2a8',win:'#3b2a22'},adv:{wall:'#e2c89a',roof:'#c9a45c',roofType:'hip',trim:'#8a6a3a'},ms:{wall:'#f2dcc4',roof:'#b5463f',roofType:'mansard',trim:'#fff'}}[a.l]||{wall:L[0],roof:L[1]};
   building(c,e,x-15,y-9,x+15,y+9,11,Object.assign({door:'#4a3a3a'},st));
   if(a.l==='tom'){for(const dx of[-12,12]){const g=c.createLinearGradient(x+dx-1,0,x+dx+1,0);g.addColorStop(0,'#fff');g.addColorStop(1,'#a9b9cc');c.fillStyle=g;c.beginPath();c.moveTo(x+dx-1.4,y-20);c.lineTo(x+dx,y-31);c.lineTo(x+dx+1.4,y-20);c.fill()}
    c.strokeStyle='#5fa8e8';c.lineWidth=.8;c.beginPath();c.ellipse(x+3,y-22,10,3,0,0,7);c.stroke();if(e){e.strokeStyle='rgba(110,190,255,1)';e.lineWidth=.8;e.beginPath();e.ellipse(x+3,y-22,10,3,0,0,7);e.stroke()}}
   if(a.l==='fan'){for(const dx of[-11,13]){c.fillStyle='#f4e8d6';c.fillRect(x+dx-1.6,y-24,3.2,8);c.fillStyle='#6a4fb0';c.beginPath();c.moveTo(x+dx-2.2,y-24);c.lineTo(x+dx,y-31);c.lineTo(x+dx+2.2,y-24);c.fill();c.fillStyle='#f0c040';c.fillRect(x+dx-.2,y-32.5,.4,1.6)}
    c.strokeStyle='rgba(90,60,40,.55)';c.lineWidth=.45;for(let i=0;i<6;i++){c.beginPath();c.moveTo(x-14+i*5.6,y+9);c.lineTo(x-14+i*5.6,y-2);c.stroke()}}};
  case'hut':return()=>{building(c,e,x-14,y-8,x+14,y+8,7,{wall:'#e2c89a',roof:'#c9a45c',roofType:'hip',rh:8,trim:'#8a6a3a',door:'#5a3a2a'});c.strokeStyle='rgba(120,90,40,.5)';c.lineWidth=.4;for(let i=0;i<10;i++){c.beginPath();c.moveTo(x-12+i*2.6,y-15);c.lineTo(x-13+i*2.7,y-1);c.stroke()}
   for(const dx of[-17,17]){c.fillStyle='#6b4a30';c.fillRect(x+dx-.3,y+2,.6,6);c.fillStyle='#ffb347';c.beginPath();c.arc(x+dx,y+1.6,1,0,7);c.fill();e.fillStyle='rgba(255,160,60,1)';e.beginPath();e.arc(x+dx,y+1.6,1.4,0,7);e.fill()}};
  case'fort':return()=>{building(c,e,x-18,y-10,x+16,y+10,10,{wall:'#efe6d8',roof:'#c0623b',roofType:'hip',trim:'#d8c8ab',door:'#5a3a2a'});building(c,e,x+12,y-4,x+22,y+8,18,{wall:'#e8dcc8',roof:'#b0532f',roofType:'hip',trim:'#d8c8ab'});
   c.strokeStyle='#ddd';c.lineWidth=.4;c.beginPath();c.moveTo(x+17,y-22);c.lineTo(x+17,y-29);c.stroke();poly(c,[[x+17,y-29],[x+22,y-28],[x+17,y-27]],'#222')};
  case'spin':return()=>{c.fillStyle='rgba(30,50,20,.22)';c.beginPath();c.ellipse(x+3,y+2,17,8,0,0,7);c.fill();c.fillStyle='#e8dcc6';c.beginPath();c.ellipse(x,y,16,7.5,0,0,7);c.fill();c.strokeStyle='#cbb894';c.lineWidth=.6;c.stroke()};
  case'mtn':return()=>{const R=seeded(11);for(let k=0;k<7;k++){const px=x-20+k*6.5+R()*3,h=14+R()*16;const col=['#c0582f','#d4733e','#a9472a'][k%3];c.fillStyle='rgba(30,50,20,.2)';c.beginPath();c.ellipse(px+4,y+3,7,3,0,0,7);c.fill();
    poly(c,[[px-6,y+3],[px-3.5,y-h*.6],[px-1.5,y-h],[px+1.5,y-h*.9],[px+4,y-h*.45],[px+6,y+3]],col);poly(c,[[px-1.5,y-h],[px+1.5,y-h*.9],[px+.5,y-h*.2],[px-1,y-h*.4]],tone(col,.2))}
   c.strokeStyle='#6b4a30';c.lineWidth=1;c.beginPath();c.moveTo(x-22,y+5);c.bezierCurveTo(x-10,y-10,x+5,y+12,x+22,y-2);c.stroke();c.strokeStyle='#c9b38a';c.lineWidth=.4;c.stroke()};
  case'mtn2':return()=>{c.fillStyle='rgba(30,50,20,.2)';c.beginPath();c.ellipse(x+4,y+3,22,7,0,0,7);c.fill();poly(c,[[x-22,y+4],[x-12,y-12],[x-2,y-18],[x+8,y-10],[x+20,y+4]],'#8a7a5a');poly(c,[[x-2,y-18],[x+8,y-10],[x+2,y-4]],'#a8987a');
   c.fillStyle='#7fb3c9';c.fillRect(x-1,y-14,3,16);c.fillStyle='#fff';c.fillRect(x-.2,y-12,.8,13);tree(c,x-14,y+2,4,'#4f8f3f');tree(c,x+14,y+2,4,'#3f7d37');
   c.strokeStyle='#7fc4d8';c.lineWidth=2;c.beginPath();c.moveTo(x+1,y+3);c.bezierCurveTo(x+14,y+12,x+24,y+2,x+26,y-6);c.stroke()};
  case'mtn3':return()=>{c.fillStyle='rgba(30,50,20,.2)';c.beginPath();c.ellipse(x+4,y+3,22,7,0,0,7);c.fill();poly(c,[[x-22,y+4],[x-14,y-10],[x-4,y-20],[x+6,y-14],[x+12,y-22],[x+22,y+4]],'#8d8f86');poly(c,[[x-4,y-20],[x+6,y-14],[x,y-6]],'#aaaca2');
   for(const[dx,dy]of[[-15,-1],[-7,-8],[14,-6],[6,2]])tree(c,x+dx,y+dy,3.5,'#3f7d37','pine');c.strokeStyle='#6b4a30';c.lineWidth=1.1;c.beginPath();c.moveTo(x-24,y+6);c.bezierCurveTo(x-6,y-6,x+8,y+10,x+24,y);c.stroke()};
  case'house':return()=>{building(c,e,x-17,y-10,x+17,y+10,15,{wall:'#a3473c',roof:'#3d4250',roofType:'mansard',trim:'#efe6d8',door:'#2a2228',win:'#3b3f52'});building(c,e,x-4,y-14,x+4,y-8,22,{wall:'#a3473c',roof:'#3d4250',roofType:'hip',trim:'#efe6d8'});
   for(const dx of[-24,22])tree(c,x+dx,y+8,4.5,'#3f6b36','pine')};
  case'clock':return()=>{building(c,e,x-22,y-8,x+22,y+8,12,{wall:'#fbfbf6',roof:'#f2d56b',roofType:'flat',trim:'#f0c040',door:'#6a8ad6'});
   for(let i=0;i<9;i++){const px=x-20+i*5,h=6+(i%3)*4;poly(c,[[px-1.8,y-12],[px,y-12-h],[px+1.8,y-12]],i%2?'#f0c040':'#fff')}
   c.fillStyle='#fff';c.beginPath();c.arc(x,y-8,3.6,0,7);c.fill();c.strokeStyle='#d6a020';c.lineWidth=.6;c.stroke();c.strokeStyle='#333';c.lineWidth=.35;c.beginPath();c.moveTo(x,y-8);c.lineTo(x,y-10.4);c.moveTo(x,y-8);c.lineTo(x+1.6,y-8);c.stroke()};
  case'dome':return()=>{c.fillStyle='rgba(30,50,20,.22)';c.beginPath();c.ellipse(x+6,y+4,26,9,0,0,7);c.fill();c.fillStyle='#d9dee6';c.beginPath();c.ellipse(x,y+2,24,8,0,0,7);c.fill();
   const g=c.createLinearGradient(x-22,0,x+22,0);g.addColorStop(0,'#ffffff');g.addColorStop(.6,'#e8edf3');g.addColorStop(1,'#b9c2cf');c.fillStyle=g;c.beginPath();c.moveTo(x-22,y+2);c.quadraticCurveTo(x-10,y-24,x,y-30);c.quadraticCurveTo(x+10,y-24,x+22,y+2);c.closePath();c.fill();
   c.strokeStyle='#9aa5b4';c.lineWidth=.5;for(let i=-4;i<=4;i++){c.beginPath();c.moveTo(x+i*5,y+2);c.quadraticCurveTo(x+i*2,y-18,x,y-30);c.stroke()}
   e.fillStyle='rgba(140,200,255,.8)';for(let i=-4;i<=4;i+=2){e.fillRect(x+i*5-.4,y,.8,2)}};
  case'tron':return()=>{c.fillStyle='rgba(30,50,20,.2)';c.beginPath();c.ellipse(x+4,y+4,26,7,0,0,7);c.fill();
   for(const[ctx,col,lw]of[[c,'#2c3e63',0],[e,'rgba(80,200,255,1)',1]]){ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(x-26,y+4);ctx.bezierCurveTo(x-18,y-12,x-6,y-4,x,y-10);ctx.bezierCurveTo(x+8,y-16,x+18,y-6,x+26,y+4);
    if(lw){ctx.strokeStyle=col;ctx.lineWidth=.8;ctx.stroke()}else{ctx.closePath();ctx.fill()}}
   c.strokeStyle='#7fd6ff';c.lineWidth=.6;c.beginPath();c.moveTo(x-24,y+3);c.bezierCurveTo(x-16,y-10,x-6,y-2,x,y-8);c.bezierCurveTo(x+8,y-14,x+18,y-5,x+24,y+3);c.stroke()};
  case'tree':return()=>{c.fillStyle='rgba(30,50,20,.25)';c.beginPath();c.ellipse(x+5,y+3,15,6,0,0,7);c.fill();c.fillStyle='#6b4a30';c.fillRect(x-2,y-14,4,16);
   for(const[dx,dy,r2]of[[-8,-18,8],[8,-20,8],[0,-26,9],[-4,-14,7],[6,-12,7]])c.drawImage(CROWN[2],x+dx-r2,y+dy-r2,r2*2,r2*2);c.fillStyle='#8a5a32';c.fillRect(x-6,y-16,12,3);c.fillRect(x-1,y-24,8,2.4)};
  case'track':return()=>{const P=MAP.speedway;
   c.lineCap='round';c.lineJoin='round';for(const[col,w]of[['rgba(30,40,30,.25)',11],['#5d636d',8],['#ffffff',.5]]){c.strokeStyle=col;c.lineWidth=w;if(w<1)c.setLineDash([2,2]);c.beginPath();P.forEach(([px,py],i)=>i?c.lineTo(px,py):c.moveTo(px,py));c.stroke();c.setLineDash([])}
   building(c,e,x-10,y+50,x+10,y+60,6,{wall:'#e8eef5',roof:'#d23a3a',roofType:'flat',trim:'#fff'})};
  case'pm':return null;
  case'round':return()=>{c.fillStyle='rgba(30,50,20,.22)';c.beginPath();c.ellipse(x+5,y+3,24,10,0,0,7);c.fill();const g=c.createLinearGradient(x-22,0,x+22,0);g.addColorStop(0,'#eef3fa');g.addColorStop(1,'#9fb3cc');c.fillStyle=g;c.fillRect(x-22,y-10,44,10);
   c.fillStyle=g;c.beginPath();c.ellipse(x,y,22,8,0,0,Math.PI);c.fill();c.fillStyle='#7f9fd0';c.beginPath();c.ellipse(x,y-10,22,8,0,0,7);c.fill();c.fillStyle='#b9cdea';c.beginPath();c.ellipse(x,y-10,12,4.4,0,0,7);c.fill();
   for(let i=-3;i<=3;i++){c.fillStyle='#3d6fa8';c.fillRect(x+i*6-1.2,y-7,2.4,4);if(e){e.fillStyle='rgba(140,200,255,.9)';e.fillRect(x+i*6-1.2,y-7,2.4,4)}}};
  default:return()=>building(c,e,x-12,y-8,x+12,y+8,10,{wall:L[0],roof:L[1],roofType:'gable',trim:'#fff'})}}
