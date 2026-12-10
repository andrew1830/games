(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const a of document.querySelectorAll('link[rel="modulepreload"]'))s(a);new MutationObserver(a=>{for(const o of a)if(o.type==="childList")for(const l of o.addedNodes)l.tagName==="LINK"&&l.rel==="modulepreload"&&s(l)}).observe(document,{childList:!0,subtree:!0});function n(a){const o={};return a.integrity&&(o.integrity=a.integrity),a.referrerPolicy&&(o.referrerPolicy=a.referrerPolicy),a.crossOrigin==="use-credentials"?o.credentials="include":a.crossOrigin==="anonymous"?o.credentials="omit":o.credentials="same-origin",o}function s(a){if(a.ep)return;a.ep=!0;const o=n(a);fetch(a.href,o)}})();const R="modulepreload",H=function(e,t){return new URL(e,t).href},I={},W=function(t,n,s){let a=Promise.resolve();if(n&&n.length>0){const l=document.getElementsByTagName("link"),r=document.querySelector("meta[property=csp-nonce]"),h=(r==null?void 0:r.nonce)||(r==null?void 0:r.getAttribute("nonce"));a=Promise.allSettled(n.map(u=>{if(u=H(u,s),u in I)return;I[u]=!0;const b=u.endsWith(".css"),_=b?'[rel="stylesheet"]':"";if(!!s)for(let y=l.length-1;y>=0;y--){const k=l[y];if(k.href===u&&(!b||k.rel==="stylesheet"))return}else if(document.querySelector(`link[href="${u}"]${_}`))return;const m=document.createElement("link");if(m.rel=b?"stylesheet":R,b||(m.as="script"),m.crossOrigin="",m.href=u,h&&m.setAttribute("nonce",h),document.head.appendChild(m),b)return new Promise((y,k)=>{m.addEventListener("load",y),m.addEventListener("error",()=>k(new Error(`Unable to preload CSS for ${u}`)))})}))}function o(l){const r=new Event("vite:preloadError",{cancelable:!0});if(r.payload=l,window.dispatchEvent(r),!r.defaultPrevented)throw l}return a.then(l=>{for(const r of l||[])r.status==="rejected"&&o(r.reason);return t().catch(o)})},T={first:"Ella",group:"Intermediate Honor Band"},P={lat:36.70895,lng:-119.6806},$=(e,t)=>({lat:+(P.lat-t/111320).toFixed(6),lng:+(P.lng+e/89241).toFixed(6)}),g={jensenLot:{name:"Jensen Ave parking lot (west end)",...$(-40,100)},fowlerLot:{name:"Fowler Ave parking lot",...$(-98,-60)},southGate:{name:"Campus south entrance",...$(10,75)},jfkGym:{name:"JFK Gym",...$(60,25)},pac:{name:"Paul Shaghoian Concert Hall",address:"2770 E International Ave, Fresno, CA 93730"}},c=e=>new Date(e),L=[{id:"audition",tab:"audition",title:"Audition",date:c("2026-12-12T08:05:00-08:00"),end:c("2026-12-12T08:15:00-08:00"),arriveBy:c("2026-12-12T07:15:00-08:00"),where:"JFK Middle School, A-Building, 2nd floor",rooms:{warmup:"A206",audition:"A207"},dest:"jensenLot"},{id:"reh1",tab:"rehearsals",title:"First rehearsal (mandatory)",date:c("2026-12-12T14:30:00-08:00"),end:c("2026-12-12T17:30:00-08:00"),arriveBy:c("2026-12-12T14:15:00-08:00"),where:"JFK Gym, same campus as the audition",dest:"jensenLot",onlyIfSelected:!0,note:"Missing this rehearsal means losing the chair. The spot goes to the next student on the list."},{id:"reh2",tab:"rehearsals",title:"Full-day rehearsal",date:c("2027-01-08T09:00:00-08:00"),end:c("2027-01-08T16:00:00-08:00"),arriveBy:c("2027-01-08T08:45:00-08:00"),where:"JFK Gym, same campus as the audition",dest:"jensenLot",onlyIfSelected:!0,note:"Friday, a school day. Seven hours, so pack a lunch and water."},{id:"reh3",tab:"rehearsals",title:"Concert-day rehearsal",date:c("2027-01-09T09:00:00-08:00"),end:c("2027-01-09T12:00:00-08:00"),arriveBy:c("2027-01-09T08:45:00-08:00"),where:"Clovis North Educational Center",dest:"pac",onlyIfSelected:!0,note:"The letter says the Intermediate band rehearses in the Clovis North HS band room. The FMCMEA website lists the Performing Arts Center. Confirm with the director which door to use."},{id:"concert",tab:"concert",title:"Concert",date:c("2027-01-09T18:00:00-08:00"),end:c("2027-01-09T19:00:00-08:00"),arriveBy:null,where:"Paul Shaghoian Concert Hall, Clovis North",dest:"pac",onlyIfSelected:!0,note:"Student arrival time has not been announced yet. The director says details will follow."}],q=[{t:"7:15",what:"Park in the Jensen Ave lot",detail:"All 15 sections start at 8:00, so about 475 families arrive at once. Get a spot before the rush."},{t:"7:20",what:"Walk in through the south entrance",detail:"Cross the plaza to the east doors of A-Building, then take the stairs to the 2nd floor."},{t:"7:25",what:"Warm up in A206",detail:"East side of the 2nd-floor balcony, next door to the audition room."},{t:"7:55",what:"Wait outside A207",detail:"Ella is second in line (8:00 goes first). Students wait outside until 1 to 2 students before their time."},{t:"8:05",what:"Audition in A207",detail:"Timed. If a judge stops her early, that is normal and not a bad sign."},{t:"After",what:"Watch for results",detail:"Posted on the FMCMEA band page. If selected, the first rehearsal is at 2:30 PM today in the JFK Gym."}],w={results:"https://www.fmcmea.org/band",music:"https://drive.google.com/drive/folders/1-2M-QxMfNmKADwPUxUqp8tiDFyyGrI8C?usp=sharing",schedule:"https://docs.google.com/spreadsheets/d/1F1JciveY2X2qt4V6nZb-IdDuTgeQ8N2D4E7iQ3ykOjU/edit?usp=sharing",folder:"https://drive.google.com/drive/folders/1DubKF-Aav0RpASIiH1ULzR0Z0tHupFTz",director:"mailto:melissa_vallejos@sangerusd.net"},O={"Audition morning":["Flute, cleaning rod and cloth","Printed Intermediate excerpts from the FMCMEA site","Pencil","Water bottle and a small snack","Warm layer (fog mornings are cold)","Phone charged, this app opened once on Wi-Fi so it works offline"],"If selected (Dec 12, 2:30 PM)":["Stay nearby. The rehearsal is the same afternoon","Music folder and pencils","Ask the director whether to bring a stand"],"Jan 8 full day":["Lunch and water","Excuse from school for Friday"],"Concert day, Jan 9":["Concert attire (ask the director what to wear)","Morning rehearsal 9 to 12, concert at 6:00 PM"]},v=(e,t=document)=>t.querySelector(e),d={get:(e,t)=>{try{return JSON.parse(localStorage.getItem("hb."+e))??t}catch{return t}},set:(e,t)=>{try{localStorage.setItem("hb."+e,JSON.stringify(t))}catch{}}},f=e=>e.toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit",timeZone:"America/Los_Angeles"}),J=e=>e.toLocaleDateString("en-US",{weekday:"long",month:"short",day:"numeric",timeZone:"America/Los_Angeles"}),U=e=>{const t=e.address?encodeURIComponent(e.address):`${e.lat},${e.lng}`;return{google:`https://www.google.com/maps/dir/?api=1&destination=${t}&travelmode=driving`,apple:e.address?`https://maps.apple.com/?daddr=${t}&dirflg=d`:`https://maps.apple.com/?daddr=${t}&dirflg=d`,waze:e.address?`https://waze.com/ul?q=${t}&navigate=yes`:`https://waze.com/ul?ll=${t}&navigate=yes`}},M=e=>{const t=U(e);return`<div class="nav-row"><a class="btn btn-ink" href="${t.google}" target="_blank" rel="noopener">Google Maps</a><a class="btn btn-ghost" href="${t.apple}" target="_blank" rel="noopener">Apple Maps</a><a class="btn btn-ghost" href="${t.waze}" target="_blank" rel="noopener">Waze</a></div>`},F=L[0],D=()=>d.get("selected",!1);v("#app").innerHTML=`
<header class="masthead">
  <div class="masthead-in">
    <div class="brand"><span class="brand-mark" aria-hidden="true"></span><span>Honor Band Day</span></div>
    <div class="brand-sub">FMCMEA 2026–27, ${T.group}</div>
  </div>
</header>

<nav class="tabs" aria-label="Sections">
  <button data-tab="audition" aria-current="page">Audition</button>
  <button data-tab="results">Results</button>
  <button data-tab="rehearsals">Rehearsals</button>
  <button data-tab="concert">Concert</button>
  <button data-tab="checklist">Checklist</button>
</nav>

<main>
  <section id="audition" class="tab-panel">
    <div class="hero">
      <div class="plates" aria-label="Rooms">
        <div class="plate plate-silver"><span class="plate-k">Warm up</span><span class="plate-n">A206</span><span class="plate-b" aria-hidden="true">⠠⠁⠼⠃⠚⠋</span></div>
        <div class="plate plate-royal"><span class="plate-k">Audition</span><span class="plate-n">A207</span><span class="plate-b" aria-hidden="true">⠠⠁⠼⠃⠚⠛</span></div>
      </div>
      <div class="hero-copy">
        <h1>${T.first} auditions at 8:05 AM on Saturday, December 12.</h1>
        <p class="lede">JFK Middle School, A-Building, 2nd floor. Both rooms sit side by side on the east balcony.</p>
        <p class="countdown" data-countdown></p>
      </div>
    </div>

    <div class="audition-grid">
      <div class="col-stage">
        <div class="viewer-slot" data-viewer-slot="audition"></div>
        <div class="stage-bar">
          <div class="chips" role="group" aria-label="Camera">
            <button class="chip" data-view="arrival" aria-pressed="true">Arrival</button>
            <button class="chip" data-view="inside">Inside A-Building</button>
            <button class="chip" data-view="campus">Whole campus</button>
          </div>
          <div class="chips" role="group" aria-label="Parking lot">
            <button class="chip" data-route="jensen" aria-pressed="true">From Jensen lot</button>
            <button class="chip" data-route="fowler">From Fowler lot</button>
          </div>
          <label class="toggle"><input type="checkbox" data-fog /> <span>Tule fog</span></label>
        </div>
        <button class="btn btn-amber btn-walk" data-walk="jensen">Walk it in first person</button>
        <p class="fineprint">Outside is traced from current satellite imagery. Inside follows the director's room map and the architect's photos, but stair and door positions are approximate. Follow posted signs on the day.</p>
      </div>

      <div class="col-info">
        <div class="card leave" data-leave="audition"></div>

        <h2>Morning plan</h2>
        <ol class="timeline">
          ${q.map(e=>`<li><span class="tl-t">${e.t}</span><div><b>${e.what}</b><p>${e.detail}</p></div></li>`).join("")}
        </ol>

        <h2>Where to park</h2>
        <div class="card">
          <h3>Jensen Ave lot, west end</h3>
          <p>The large lot with solar canopies along E Jensen Ave. There are two ways in: the curved driveway off Fowler about 150 feet north of Jensen, which drops you closest to A-Building, or the east entrance off Jensen. Park at the west end, walk north to the gate at the south end of the plaza, then cross to A-Building's east doors.</p>
          ${M(g.jensenLot)}
          <p class="alt">Backup: the Fowler Ave lot, the long strip along Fowler. Its driveway is off Fowler about 100 feet north of the curved one. Walk to the gate beside the lot and use A-Building's west doors.</p>
          ${M(g.fowlerLot)}
        </div>

        <h2>Watch out for</h2>
        <ul class="watch">
          <li><b>The GPS trap.</b> The letter's heading says Sanger West High School, but A-Building is on the JFK Middle School side at the south end. Sanger West's address (1760 S Fowler) takes you to the north end. Navigate to the Jensen lot instead.</li>
          <li><b>Fog.</b> December mornings in the valley often bring tule fog. The planner can add 15 minutes.</li>
          <li><b>No second chances.</b> A missed audition time cannot be rescheduled.</li>
        </ul>
        <div class="card weather" data-weather><p class="muted">Loading the 7 AM forecast…</p></div>
      </div>
    </div>
  </section>

  <section id="results" class="tab-panel" hidden>
    <h1>Results</h1>
    <p class="lede">The FMCMEA band page posts results after auditions. The letter doesn't say when. Auditions run until about 1:00 PM.</p>
    <a class="btn btn-amber btn-big" href="${w.results}" target="_blank" rel="noopener">Check results on fmcmea.org</a>
    <label class="toggle big-toggle"><input type="checkbox" data-selected ${D()?"checked":""}/> <span>${T.first} made the Intermediate Honor Band</span></label>
    <div class="card callout">
      <h3>If she's selected, the first rehearsal is the same day</h3>
      <p><b>Saturday, Dec 12, 2:30 to 5:30 PM, JFK Gym.</b> Attendance is mandatory. Missing it means losing the chair. The gym is on the same campus, east of the plaza.</p>
      <button class="btn btn-ink" data-goto="rehearsals">See the rehearsal plan</button>
    </div>
    <p class="muted">Audition music and the full schedule: <a href="${w.music}" target="_blank" rel="noopener">Intermediate excerpts</a>, <a href="${w.schedule}" target="_blank" rel="noopener">audition times sheet</a>, <a href="${w.folder}" target="_blank" rel="noopener">director's letter and maps</a>.</p>
  </section>

  <section id="rehearsals" class="tab-panel" hidden>
    <h1>Rehearsals</h1>
    <p class="lede" data-sel-note></p>
    <div class="events" data-events="rehearsals"></div>
    <h2>The walk to the JFK Gym</h2>
    <div class="viewer-slot" data-viewer-slot="rehearsals"></div>
    <button class="btn btn-amber btn-walk" data-walk="gym">Walk to the gym in first person</button>
  </section>

  <section id="concert" class="tab-panel" hidden>
    <h1>Concert</h1>
    <div class="events" data-events="concert"></div>
    <div class="card">
      <h3>Paul Shaghoian Concert Hall</h3>
      <p>Inside the Clovis Unified Performing Arts Center on the Clovis North Educational Center campus, at the southwest corner of International Ave and Chestnut Ave. It's the tallest building on campus. Free parking is right next to the hall on the west and south sides.</p>
      <p class="muted">Other ensembles the same day: High School Symphony Orchestra at 3:30 PM, High School Honor Band at 7:00 PM.</p>
    </div>
  </section>

  <section id="checklist" class="tab-panel" hidden>
    <h1>Checklist</h1>
    <p class="lede">Checks are saved on this device.</p>
    <div data-checklist></div>
  </section>
</main>

<footer class="foot">
  <p>Questions about the event: <a href="${w.director}">Melissa Vallejos, FMCMEA</a>. Sources: the director's letter, room list, audition schedule and campus maps, the FMCMEA band page, Darden Architects' project photos, and satellite and Street View imagery.</p>
</footer>
`;let i=null,p=null;const j=[...document.querySelectorAll(".tabs button")];function C(e,t=!0){var s;j.forEach(a=>a.dataset.tab===e?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current")),document.querySelectorAll(".tab-panel").forEach(a=>a.hidden=a.id!==e),t&&history.replaceState(null,"","#"+e);const n=document.querySelector(`[data-viewer-slot="${e}"]`);if(n&&p&&(n.appendChild(p),i)){if(e==="rehearsals")i.showRoute("gym"),i.setView("gym");else{const a=((s=document.querySelector('[data-route][aria-pressed="true"]'))==null?void 0:s.dataset.route)||"jensen";i.showRoute(a)}i.resize()}scrollTo({top:0})}j.forEach(e=>e.addEventListener("click",()=>C(e.dataset.tab)));addEventListener("hashchange",()=>{var t;const e=location.hash.slice(1);(t=document.getElementById(e))!=null&&t.classList.contains("tab-panel")&&C(e,!1)});document.addEventListener("click",e=>{const t=e.target.closest("[data-goto]");t&&C(t.dataset.goto)});p=document.createElement("div");p.className="viewer";p.innerHTML='<div class="viewer-loading">Building the campus…</div>';document.querySelector('[data-viewer-slot="audition"]').appendChild(p);W(async()=>{const{CampusViewer:e}=await import("./viewer-B3I605-B.js");return{CampusViewer:e}},[],import.meta.url).then(({CampusViewer:e})=>{p.innerHTML="";try{i=new e(p),window.__viewer=i;const t=location.hash.slice(1);t&&C(t,!1)}catch(t){p.innerHTML='<div class="viewer-loading">The 3D view could not start on this browser. The plan and links below still work.</div>',console.error(t)}});document.addEventListener("click",e=>{const t=e.target.closest("[data-view]");t&&i&&(document.querySelectorAll("[data-view]").forEach(a=>a.setAttribute("aria-pressed",String(a===t))),i.setView(t.dataset.view),i.setCutaway(t.dataset.view==="inside"?"roof":"none"));const n=e.target.closest("[data-route]");n&&i&&(document.querySelectorAll("[data-route]").forEach(a=>a.setAttribute("aria-pressed",String(a===n))),i.showRoute(n.dataset.route),document.querySelector("[data-walk]").dataset.walk=n.dataset.route);const s=e.target.closest("[data-walk]");s&&i&&i.startWalk(s.dataset.walk)});document.addEventListener("change",e=>{e.target.matches("[data-fog]")&&i&&i.setFog(e.target.checked),e.target.matches("[data-selected]")&&(d.set("selected",e.target.checked),A())});function B(){const e=v("[data-countdown]"),t=F.date-Date.now();if(t<=0){e.textContent=Date.now()<F.end.getTime()+36e5?"It's audition day.":"Audition complete.";return}const n=Math.floor(t/864e5),s=Math.floor(t%864e5/36e5),a=Math.floor(t%36e5/6e4);e.textContent=n>0?`${n} day${n>1?"s":""}, ${s} hour${s!==1?"s":""} to go`:`${s} h ${a} min to go`}B();setInterval(B,3e4);const S={jensenLot:g.jensenLot};async function x(e){const t=s=>fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=us&q=${encodeURIComponent(s)}`,{headers:{Accept:"application/json"}}).then(a=>a.json());let n=await t(e);if(!n[0]&&/^\s*\d+\s+/.test(e)&&(n=await t(e.replace(/^\s*\d+\s+/,""))),!n[0])throw new Error("not found");return{lat:+n[0].lat,lng:+n[0].lon,label:n[0].display_name.split(",").slice(0,3).join(",")}}async function V(e){if(S[e])return S[e];const t=d.get("dest."+e);if(t)return S[e]=t;const n=g[e],s=await x(n.address);return d.set("dest."+e,s),S[e]=s}async function G(e,t){var r;const n=`drive.${e.lat.toFixed(4)},${e.lng.toFixed(4)}>${t.lat.toFixed(4)},${t.lng.toFixed(4)}`,s=d.get(n);if(s)return s;const a=`https://router.project-osrm.org/route/v1/driving/${e.lng},${e.lat};${t.lng},${t.lat}?overview=false`,o=await fetch(a).then(h=>h.json());if(!((r=o.routes)!=null&&r[0]))throw new Error("no route");const l={sec:o.routes[0].duration,mi:o.routes[0].distance/1609.34};return d.set(n,l),l}async function N(e){const t=d.get("home");if(!t||!e.arriveBy)return null;const n=await V(e.dest),s=await G(t,n),a=d.get("fog",!0)&&e.arriveBy.getHours()<11?15:0,o=Math.ceil(s.sec*1.15/60)+5+a;return{at:new Date(e.arriveBy.getTime()-o*6e4),drive:Math.round(s.sec*1.15/60),mi:s.mi,fog:a}}function E(){const e=v('[data-leave="audition"]'),t=d.get("home");if(!t){e.innerHTML=`<h3>When to leave home</h3><p>Enter your home address once. It's saved only on this device and is never added to the website.</p>
      <form class="home-form"><input name="addr" autocomplete="street-address" placeholder="Street address, city" required /><button class="btn btn-ink">Save</button></form><p class="form-msg" role="status"></p>`,e.querySelector("form").addEventListener("submit",async n=>{n.preventDefault();const s=e.querySelector(".form-msg");s.textContent="Finding the address…";try{const a=await x(n.target.addr.value);d.set("home",a),E(),A()}catch{s.textContent="That address was not found. Try adding the city and ZIP code."}});return}e.innerHTML=`<h3>When to leave home</h3><p class="leave-big" data-leave-out>Working it out…</p>
    <label class="toggle"><input type="checkbox" data-fogbuf ${d.get("fog",!0)?"checked":""}/> <span>Add 15 minutes for fog</span></label>
    <p class="muted small">From ${t.label}. <button class="linkish" data-clear-home>Change</button></p>`,e.querySelector("[data-clear-home]").addEventListener("click",()=>{d.set("home",null),E(),A()}),e.querySelector("[data-fogbuf]").addEventListener("change",n=>{d.set("fog",n.target.checked),E(),A()}),N(F).then(n=>{e.querySelector("[data-leave-out]").innerHTML=`Leave by <b>${f(n.at)}</b><span>${n.drive} min drive (${n.mi.toFixed(1)} mi), plus 5 min to park${n.fog?", plus 15 for fog":""}. Parked by 7:15.</span>`}).catch(()=>{e.querySelector("[data-leave-out]").textContent="The drive time could not be loaded. Plan on 20 to 30 minutes from Clovis and check live traffic in Maps."})}E();function K(e){const t=a=>a.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,""),n=e.dest==="pac"?g.pac.address:"JFK Middle School, 1850 S Fowler Ave, Fresno, CA 93727",s=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//honor-band-day//EN","BEGIN:VEVENT",`UID:${e.id}@honor-band-day`,`DTSTAMP:${t(new Date)}`,`DTSTART:${t(e.date)}`,`DTEND:${t(e.end)}`,`SUMMARY:FMCMEA ${e.title}`,`LOCATION:${n}`,`DESCRIPTION:${(e.note||e.where).replace(/,/g,"\\,")}`,"END:VEVENT","END:VCALENDAR"].join(`\r
`);return"data:text/calendar;charset=utf-8,"+encodeURIComponent(s)}function A(){const e=D(),t=v("[data-sel-note]");t&&(t.textContent=e?`${T.first} is in. Every rehearsal and the concert are required.`:"These apply if Ella is selected. Mark her as selected on the Results tab once results are posted.");for(const n of["rehearsals","concert"]){const s=document.querySelector(`[data-events="${n}"]`);s.innerHTML=L.filter(a=>a.tab===n).map(a=>{const o=g[a.dest];return`<article class="event">
        <div class="event-date"><span>${a.date.toLocaleDateString("en-US",{month:"short",timeZone:"America/Los_Angeles"})}</span><b>${a.date.toLocaleDateString("en-US",{day:"numeric",timeZone:"America/Los_Angeles"})}</b></div>
        <div class="event-body">
          <span class="badge ${e?"ok":""}">${e?"Confirmed":"If selected"}</span>
          <h3>${a.title}</h3>
          <p class="event-when">${J(a.date)}, ${f(a.date)} to ${f(a.end)}</p>
          <p>${a.where}</p>
          ${a.note?`<p class="event-note">${a.note}</p>`:""}
          <p class="event-leave" data-leave-ev="${a.id}"></p>
          ${M(o)}
          <a class="linkish" href="${K(a)}" download="${a.id}.ics">Add to calendar</a>
        </div></article>`}).join("")}L.filter(n=>n.tab!=="audition").forEach(n=>{const s=document.querySelector(`[data-leave-ev="${n.id}"]`);if(s){if(!n.arriveBy){s.textContent="Arrival time to be announced.";return}if(!d.get("home")){s.textContent=`Arrive by ${f(n.arriveBy)}. Save your home address on the Audition tab to get a leave time.`;return}N(n).then(a=>{s.innerHTML=`Leave home by <b>${f(a.at)}</b> to arrive by ${f(n.arriveBy)}.`}).catch(()=>{s.textContent=`Arrive by ${f(n.arriveBy)}.`})}})}A();(async()=>{const e=v("[data-weather]");try{const t=`https://api.open-meteo.com/v1/forecast?latitude=${g.jensenLot.lat}&longitude=${g.jensenLot.lng}&hourly=temperature_2m,visibility,weather_code&temperature_unit=fahrenheit&timezone=America%2FLos_Angeles&start_date=2026-12-12&end_date=2026-12-12`,n=await fetch(t).then(h=>h.json()),s=n.hourly.time.findIndex(h=>h.endsWith("T07:00"));if(s<0)throw new Error("no data");const a=Math.round(n.hourly.temperature_2m[s]),o=n.hourly.visibility[s]/1609.34,l=n.hourly.weather_code[s],r=l===45||l===48||o<1;if(e.innerHTML=`<h3>Saturday, 7 AM forecast</h3><p class="wx"><b>${a}°F</b><span>Visibility ${o<10?o.toFixed(1):"10+"} mi${r?", fog likely":""}</span></p><p class="muted small">Open-Meteo forecast for the campus. Forecasts this far out can change, so check again Friday night.</p>`,r){const h=v("[data-fog]");h&&!h.checked&&(h.checked=!0,i==null||i.setFog(!0))}}catch{e.innerHTML='<h3>Saturday, 7 AM forecast</h3><p class="muted">The forecast is not available right now. Check a weather app Friday night for fog.</p>'}})();(()=>{const e=v("[data-checklist]"),t=d.get("check",{});e.innerHTML=Object.entries(O).map(([n,s])=>`<div class="check-group"><h2>${n}</h2>${s.map(a=>{const o=n+"|"+a;return`<label class="check"><input type="checkbox" data-check="${encodeURIComponent(o)}" ${t[o]?"checked":""}/><span>${a}</span></label>`}).join("")}</div>`).join(""),e.addEventListener("change",n=>{const s=decodeURIComponent(n.target.dataset.check);t[s]=n.target.checked,d.set("check",t)})})();"serviceWorker"in navigator&&location.protocol==="https:"&&navigator.serviceWorker.register("./sw.js").catch(()=>{});
