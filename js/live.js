/* ===== LIVE: the real park, right now =====
   Real wait times, ride closures, show times and park hours for Magic Kingdom come from the free ThemeParks.wiki API
   (https://themeparks.wiki — not affiliated with Disney), refreshed every five minutes. When "Live" is on, the
   simulator's clock follows the real time in Orlando at 1× and every wait time shown is the posted one; the guests,
   vehicles and crowds are still simulated around those numbers. Scrub the time, pause or change speed and it drops back
   to a plain simulation until you press Live again. If the data can't be fetched, everything simply stays simulated. */
/* Disneyland: its two parks' feeds (Disneyland Park in Magic Kingdom's slot, California Adventure in EPCOT's) and Anaheim's clock */
const TZ=DL?'America/Los_Angeles':'America/New_York';
const LIVE={on:false,follow:false,ok:false,at:0,err:'',matched:0,api:'https://api.themeparks.wiki/v1/entity/75ea578a-adc8-4116-a54d-dccb60765ef9',epApi:'https://api.themeparks.wiki/v1/entity/47f90d2c-e191-4239-a466-5892ef59a88b',epHours:null,hsApi:'https://api.themeparks.wiki/v1/entity/288747d1-8b4f-4a64-867e-ea7c9b27bad8',hsHours:null,akApi:'https://api.themeparks.wiki/v1/entity/1c84a229-8862-4648-9c71-378ddd2c7693',akHours:null,schedAt:0,inTick:false,hours:null};
if(DL){LIVE.api='https://api.themeparks.wiki/v1/entity/7340550b-c14d-4def-80bb-acdb51d49a66';LIVE.epApi='https://api.themeparks.wiki/v1/entity/832fcd51-ea19-4e77-85c7-75d5843b127c'}
// the time in the park: {date:'YYYY-MM-DD', s: seconds since midnight}
function parkClock(){const p={};for(const x of new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date()))p[x.type]=x.value;
 return{date:`${p.year}-${p.month}-${p.day}`,s:+p.hour%24*3600+ +p.minute*60+ +p.second+Date.now()%1000/1000}}
const liveNorm=s=>s.toLowerCase().replace(/[’']/g,'').replace(/&/g,'and').replace(/\b(the|walt disneys|disney|mickeys)\b/g,'').replace(/[^a-z0-9]/g,'').replace('jinglecruise','junglecruise'); // (the Jungle Cruise is renamed for Christmas)
// which of the park's shows drive which of ours; the first pattern that matches wins
const LIVE_SHOWS=DL?[[/^fantasmic/i,'fmic'],[/^.?believe/i,'fire'],[/christmas fantasy parade/i,'xmas'],[/^disneyland band/i,'band'],[/storytelling at royal theatre/i,'castle'],[/flag retreat/i,'flag']]:[[/festival of fantasy/i,'parade'],[/boo.to.you/i,'boo'],[/once upon a christmastime parade/i,'xmas'],[/happily ever after|fireworks/i,'fire'],[/friendship faire/i,'castle'],[/flag retreat/i,'flag'],[/cavalcade/i,'caval'],[/philharmonic/i,'band']];
const isoSec=(iso,date)=>{const m=/^(\d{4}-\d\d-\d\d)T(\d\d):(\d\d)/.exec(iso||'');if(!m)return null;const s=+m[2]*3600+ +m[3]*60;return m[1]===date?s:m[1]>date?86400+s:null}; // seconds into `date`; past midnight counts on
async function liveFetch(){try{const c=parkClock(),get=u=>fetch(u,{cache:'no-store'}).then(r=>r.ok?r.json():Promise.reject(new Error('HTTP '+r.status)));
  const live=await get(LIVE.api+'/live'),ep=await get(LIVE.epApi+'/live').catch(()=>null),hs=OSM.hs?await get(LIVE.hsApi+'/live').catch(()=>null):null,ak=OSM.ak?await get(LIVE.akApi+'/live').catch(()=>null):null; /* EPCOT's, Hollywood Studios' and Animal Kingdom's rides too */
  if(Date.now()-LIVE.schedAt>36e5||LIVE.schedDate!==c.date){try{LIVE.sched=await get(LIVE.api+'/schedule');LIVE.schedAt=Date.now();LIVE.schedDate=c.date}catch(e){}try{LIVE.epSched=await get(LIVE.epApi+'/schedule')}catch(e){}if(OSM.hs)try{LIVE.hsSched=await get(LIVE.hsApi+'/schedule')}catch(e){}if(OSM.ak)try{LIVE.akSched=await get(LIVE.akApi+'/schedule')}catch(e){}}
  liveApply(live,c,ep,hs,ak);LIVE.ok=true;LIVE.at=Date.now();LIVE.err=''}catch(e){LIVE.err=String(e.message||e);if(Date.now()-LIVE.at>30*60e3)LIVE.ok=false}
 liveBadge()}
// names that differ between the map data and the live feed (Soarin' is showing its America film for 2026)
const LIVE_ALIAS=DL?{'"It\'s a Small World"':['"it\'s a small world" Holiday'],'The Haunted Mansion':['Haunted Mansion Holiday','Haunted Mansion'],"Mater's Junkyard Jamboree":["Mater's Jingle Jamboree"],"Luigi's Rollickin' Roadsters":["Luigi's Joy to the Whirl"],
 'Soarin\' Around the World':['Soarin’ Across America','Soarin’ Around the World'],'Pixar Pal-A-Round':['Pixar Pal-A-Round - Swinging'],'Adventureland Treehouse':['Adventureland Treehouse inspired by Walt Disney’s Swiss Family Robinson'],'Guardians of the Galaxy: Mission Breakout':['Guardians of the Galaxy - Mission: BREAKOUT!']}:{'Soarin\' Around The World':['Soarin\' Across America','Soarin\' Around the World'],'Canada Far and Wide':['Canada Far and Wide in Circle-Vision 360'],'Impressions de France;Beauty and the Beast Sing-Along':['Impressions de France'],'Mickey Shorts Theater':['Vacation Fun - An Original Animated Short with Mickey & Minnie'],'The Magic of Disney Animation':['Olaf Draws!'],'Expedition Everest: Legend of the Forbidden Mountain':['Expedition Everest - Legend of the Forbidden Mountain']};
function liveApply(live,c,ep,hs,ak){const by={};for(const x of[...(live.liveData||[]),...(ep&&ep.liveData||[]),...(hs&&hs.liveData||[]),...(ak&&ak.liveData||[])])if(x.entityType==='ATTRACTION')by[liveNorm(x.name)]=x;
 LIVE.matched=0;for(const a of AT){const x=by[liveNorm(a.osm)]||by[liveNorm(a.n)]||(LIVE_ALIAS[a.osm]||[]).map(n=>by[liveNorm(n)]).find(Boolean);if(!x||HS14&&a.pk===2){a.live=null;continue} /* legacy Hollywood Studios: 2014's rides keep simulated waits */const w=x.queue&&x.queue.STANDBY?x.queue.STANDBY.waitTime:null;a.live={st:x.status||'OPERATING',w:typeof w==='number'?w:null,at:x.lastUpdated};LIVE.matched++}
 {const ws=AT.filter(a=>a.live&&a.live.st==='OPERATING'&&a.live.w!==null).map(a=>a.live.w);LIVE.crowd=ws.length>5?Math.max(.6,Math.min(1.5,ws.reduce((p,q)=>p+q,0)/ws.length/26)):1} /* how busy the real park is: the average posted wait against a typical day's */
 // park hours today: regular hours, plus any ticketed event (a party) that runs on into the night
 if(LIVE.sched){const day=(LIVE.sched.schedule||[]).filter(e=>e.date===c.date),op=day.find(e=>e.type==='OPERATING');
  if(op){const o=isoSec(op.openingTime,c.date);let cl=isoSec(op.closingTime,c.date);for(const e of day)if(e.type==='TICKETED_EVENT'){const s=isoSec(e.openingTime,c.date),en=isoSec(e.closingTime,c.date);if(s!==null&&en!==null&&s>=cl-3600&&en>cl)cl=en}
   if(o!==null&&cl!==null)LIVE.hours=[o/3600,Math.min(23.75,cl/3600)]}}
 if(LIVE.epSched){const op=(LIVE.epSched.schedule||[]).find(e=>e.date===c.date&&e.type==='OPERATING');if(op){const o=isoSec(op.openingTime,c.date),cl=isoSec(op.closingTime,c.date);if(o!==null&&cl!==null)LIVE.epHours=[o/3600,Math.min(23.75,cl/3600)]}} /* EPCOT's own hours */
 if(LIVE.hsSched){const op=(LIVE.hsSched.schedule||[]).find(e=>e.date===c.date&&e.type==='OPERATING');if(op){const o=isoSec(op.openingTime,c.date),cl=isoSec(op.closingTime,c.date);if(o!==null&&cl!==null)LIVE.hsHours=[o/3600,Math.min(23.75,cl/3600)]}} /* and Hollywood Studios' */
 if(LIVE.akSched){const op=(LIVE.akSched.schedule||[]).find(e=>e.date===c.date&&e.type==='OPERATING');if(op){const o=isoSec(op.openingTime,c.date),cl=isoSec(op.closingTime,c.date);if(o!==null&&cl!==null)LIVE.akHours=[o/3600,Math.min(23.75,cl/3600)]}} /* and Animal Kingdom's */
 // today's show times
 const times={};for(const x of live.liveData||[]){if(x.entityType!=='SHOW')continue;const m=LIVE_SHOWS.find(([re])=>re.test(x.name));if(!m)continue;const t=times[m[1]]||(times[m[1]]=new Set());for(const s of x.showtimes||[]){const v=isoSec(s.startTime,c.date);if(v!==null&&v<86400-20*60)t.add(v)}}
 LIVE.fwShow=(live.liveData||[]).some(x=>x.entityType==='SHOW'&&/minnie.*fireworks/i.test(x.name)&&(x.showtimes||[]).some(s=>isoSec(s.startTime,c.date)!==null))?'minnie':'hea'; /* party night: Minnie's fireworks instead of Happily Ever After */
 LIVE.shows={};for(const[,id]of LIVE_SHOWS)LIVE.shows[id]=[...(times[id]||[])].sort((a,b)=>a-b);
 {const lt=new Set();for(const x of(ep&&ep.liveData)||[])if(x.entityType==='SHOW'&&/luminous/i.test(x.name))for(const s of x.showtimes||[]){const v=isoSec(s.startTime,c.date);if(v!==null&&v<86400-20*60)lt.add(v)}if(ep)LIVE.shows.lum=[...lt].sort((a,b)=>a-b)} /* EPCOT's Luminous, from its own feed */
 {const ft=new Set();for(const x of(hs&&hs.liveData)||[])if(x.entityType==='SHOW'&&/^fantasmic/i.test(x.name))for(const s of x.showtimes||[]){const v=isoSec(s.startTime,c.date);if(v!==null&&v<86400-30*60)ft.add(v)}if(hs)LIVE.shows.fmic=[...ft].sort((a,b)=>a-b)} /* and Hollywood Studios' Fantasmic! */
 if(ak){const bt=new Set();for(const x of ak.liveData||[])if(x.entityType==='SHOW'&&/feathered friends|flights of wonder/i.test(x.name))for(const s of x.showtimes||[]){const v=isoSec(s.startTime,c.date);if(v!==null)bt.add(v)}LIVE.shows.bird=[...bt].sort((a,b)=>a-b)} /* Animal Kingdom's bird show (birdshow.js) */
 if(DL&&ep){const wt=new Set();for(const x of ep.liveData||[])if(x.entityType==='SHOW'&&/world of color/i.test(x.name))for(const s of x.showtimes||[]){const v=isoSec(s.startTime,c.date);if(v!==null&&v<86400-20*60)wt.add(v)}LIVE.shows.woc=[...wt].sort((a,b)=>a-b)} /* California Adventure's World of Color, from its own feed */
 if(LIVE.follow)liveSchedule(true)}
// put today's real hours and show times into the simulation (on), or give back the built-in ones (off)
function liveSchedule(on){for(const e of EV){if(!LIVE.shows||!(e.id in LIVE.shows))continue;if(e.t0===undefined){e.t0=e.t.slice();e.on0=e.on;e.userOn0=e.userOn}
  if(on){const t=LIVE.shows[e.id];if(t.length){e.t=t.slice();e.on=true}else e.on=false;e.userOn=true}else{e.t=e.t0.slice();e.on=e.on0;e.userOn=e.userOn0;delete e.t0}
  if(e.force&&e.force.length){e.t=[...new Set([...e.t,...e.force])].sort((a,b)=>a-b);e.on=true}} /* a show started by hand keeps going */
 if(on&&LIVE.hours)setHours(LIVE.hours[0],LIVE.hours[1]);else if(!on){setHours(DL?8:9,DL?23:22);dayParams()}
 if(on&&LIVE.epHours)setHoursEP(LIVE.epHours[0],LIVE.epHours[1]);else if(!on)setHoursEP(DL?8:9,DL?22:21);
 if(on&&LIVE.hsHours)setHoursHS(LIVE.hsHours[0],LIVE.hsHours[1]);else if(!on)setHoursHS(9,21);
 if(on&&LIVE.akHours)setHoursAK(LIVE.akHours[0],LIVE.akHours[1]);else if(!on)setHoursAK(8,19)}
function liveFollow(){TVHOLD=null;if(!LIVE.ok)return;LIVE.on=LIVE.follow=true;liveSchedule(true);const c=parkClock();LIVE.inTick=true;dateStr=c.date;reset(Math.min(7*3600,c.s));seekLater(c.s);LIVE.inTick=false;speed=1;playing=true;sync();liveBadge()}
function liveUnfollow(){if(!LIVE.follow)return;LIVE.follow=false;LIVENOW=false;CROWDX=1;liveSchedule(false);liveBadge()}
// called every frame: keep the clock on the real time, and say whether the live numbers apply right now
function liveTick(){if(!LIVE.follow){LIVENOW=false;return}const c=parkClock();if(BGSEEK){BGSEEK.to=Math.max(BGSEEK.to,c.s);LIVENOW=LIVE.ok&&Date.now()-LIVE.at<25*60e3;CROWDX=LIVENOW?LIVE.crowd||1:1;return} /* still catching up */LIVE.inTick=true;
 if(dateStr!==c.date){dateStr=c.date;liveSchedule(true);reset(Math.min(7*3600,c.s));seek(c.s,false)}
 else{const d=c.s-T,music=(HEA.ready&&!HEA.audio.paused)||PARADES.some(P=>parPlaying(P.id))||ewpPlaying()||lumPlaying()||fmPlaying(); // while a show's music is playing it keeps the time
  if(!music&&Math.abs(d)>3){if(d>0&&d<=120||d<0&&d>-120)T=c.s;else if(d>0)seekLater(c.s);else seek(c.s,true)}}
 LIVE.inTick=false;if(speed!==1||!playing){speed=1;playing=true;sync()}
 LIVENOW=LIVE.ok&&Date.now()-LIVE.at<25*60e3;CROWDX=LIVENOW?LIVE.crowd||1:1}
// any jump in time that isn't ours means the viewer has taken the clock back
{const seek0=seek;seek=function(t,force){if(!LIVE.inTick&&!CATCHUP)liveUnfollow();return seek0(t,force)}}
function liveBadge(){if(typeof WX!=='undefined'&&!liveBadge.in){liveBadge.in=1;try{wxShow()}finally{liveBadge.in=0}return}const b=$('#liveBtn');if(!b)return;b.hidden=!LIVE.ok;b.classList.toggle('on',LIVE.follow);b.textContent=LIVE.follow?'● Live':'Go live';b.title=LIVE.follow?'Showing the real park right now. Live data: ThemeParks.wiki':'Jump to the real time and real wait times';
 const o=$('#osmc');if(o)o.innerHTML='<span class="lg">Map data </span>© OpenStreetMap contributors'+(LIVE.follow?' · <span class="lg">Live data: </span>ThemeParks.wiki':'')+(typeof wxOn==='function'&&wxOn()?' · <span class="lg">Weather: </span>Open-Meteo':'')} /* on narrow screens the "Map data"/"Live data" words drop (CSS) so it stays one small line */
const liveText=a=>a.ph!==undefined?'Placeholder wait (this show closed in 2024)':LIVENOW&&a.live?`Live from the park${a.live.at?' · updated '+new Date(a.live.at).toLocaleTimeString('en-US',{timeZone:TZ,hour:'numeric',minute:'2-digit'}):''}`:'Simulated estimate';
// start: fetch now and every five minutes; go live as soon as there is data (add ?sim to the address to stay simulated)
function liveInit(){const want=!/[?&]sim\b/.test(location.search);liveFetch().then(()=>{if(want&&LIVE.ok)liveFollow()});setInterval(liveFetch,5*60e3);wxFetch();setInterval(wxFetch,15*60e3)}

/* ===== Weather (owner, 26 Nov 2026: "Can we add the current weather to the map somewhere as well") =====
   The current weather at the resort (and at the other one, for TV mode's "Meanwhile at" card) from Open-Meteo (free, no key, CC BY 4.0:
   credited next to the map data while shown), every 15 minutes. Shown only while the clock is on the real time (Live), since it
   wouldn't match a replayed or scrubbed hour. */
var WX={at:0,here:null,there:null,pts:DL?[[33.8105,-117.9190],[28.3850,-81.5640]]:[[28.3850,-81.5640],[33.8105,-117.9190]]};
const WXN=[[0,'Clear'],[1,'Mostly clear'],[2,'Partly cloudy'],[3,'Cloudy'],[45,'Fog'],[48,'Fog'],[51,'Drizzle'],[53,'Drizzle'],[55,'Drizzle'],[56,'Freezing drizzle'],[57,'Freezing drizzle'],[61,'Light rain'],[63,'Rain'],[65,'Heavy rain'],[66,'Freezing rain'],[67,'Freezing rain'],[71,'Light snow'],[73,'Snow'],[75,'Heavy snow'],[77,'Snow'],[80,'Showers'],[81,'Showers'],[82,'Heavy showers'],[85,'Snow showers'],[86,'Snow showers'],[95,'Thunderstorms'],[96,'Thunderstorms'],[99,'Thunderstorms']];
function wxIcon(c,day){return c===0?(day?'☀️':'🌙'):c<=2?(day?'🌤️':'☁️'):c===3?'☁️':c<=48?'🌫️':c<=57?'🌦️':c<=67?'🌧️':c<=77?'🌨️':c<=82?'🌦️':c<=86?'🌨️':'⛈️'}
async function wxFetch(){if(document.hidden&&WX.at)return;try{const q=WX.pts,u='https://api.open-meteo.com/v1/forecast?latitude='+q.map(p=>p[0]).join(',')+'&longitude='+q.map(p=>p[1]).join(',')+'&current=temperature_2m,weather_code,is_day,wind_speed_10m&temperature_unit=fahrenheit&wind_speed_unit=mph';
  const r=await fetch(u,{cache:'no-store'});if(!r.ok)throw r.status;let j=await r.json();if(!Array.isArray(j))j=[j];
  const one=x=>{const c=x&&x.current;if(!c)return null;const code=c.weather_code;return{t:Math.round(c.temperature_2m),code,day:!!c.is_day,wind:Math.round(c.wind_speed_10m),n:(WXN.find(w=>w[0]===code)||[0,''])[1],i:wxIcon(code,!!c.is_day)}};
  WX.here=one(j[0]);WX.there=one(j[1]);WX.at=Date.now()}catch(e){}wxShow()}
const wxOn=()=>WX.here&&LIVE.follow&&Date.now()-WX.at<60*60e3; /* real time and a reading less than an hour old */
function wxShow(){const on=wxOn(),w=WX.here,el=$('#wx');if(el){el.hidden=!on;if(on){el.textContent=`${w.i} ${w.t}°`;el.title=`${w.n}, ${w.t}°F, wind ${w.wind} mph · Weather: Open-Meteo.com`}}
 const tv=$('#tvWx');if(tv){tv.hidden=!on;if(on)tv.textContent=`${w.i} ${w.t}°F · ${w.n}`}liveBadge()}
