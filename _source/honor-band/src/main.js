import './style.css';
import { STUDENT, EVENTS, AUDITION_TIMELINE, LINKS, CHECKLIST, PLACES } from './data.js';

const $ = (s, r = document) => r.querySelector(s);
const store = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem('hb.' + k)) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem('hb.' + k, JSON.stringify(v)); } catch { /* storage unavailable */ } },
};
const fmtTime = (d) => d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Los_Angeles' });
const fmtDay = (d) => d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', timeZone: 'America/Los_Angeles' });
const nav = (p) => {
  const dest = p.address ? encodeURIComponent(p.address) : `${p.lat},${p.lng}`;
  return {
    google: `https://www.google.com/maps/dir/?api=1&destination=${dest}&travelmode=driving`,
    apple: p.address ? `https://maps.apple.com/?daddr=${dest}&dirflg=d` : `https://maps.apple.com/?daddr=${dest}&dirflg=d`,
    waze: p.address ? `https://waze.com/ul?q=${dest}&navigate=yes` : `https://waze.com/ul?ll=${dest}&navigate=yes`,
  };
};
const navButtons = (p) => { const n = nav(p); return `<div class="nav-row"><a class="btn btn-ink" href="${n.google}" target="_blank" rel="noopener">Google Maps</a><a class="btn btn-ghost" href="${n.apple}" target="_blank" rel="noopener">Apple Maps</a><a class="btn btn-ghost" href="${n.waze}" target="_blank" rel="noopener">Waze</a></div>`; };

const audition = EVENTS[0];
const selected = () => store.get('selected', false);

$('#app').innerHTML = `
<header class="masthead">
  <div class="masthead-in">
    <div class="brand"><span class="brand-mark" aria-hidden="true"></span><span>Honor Band Day</span></div>
    <div class="brand-sub">FMCMEA 2026–27, ${STUDENT.group}</div>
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
        <h1>${STUDENT.first} auditions at 8:05 AM on Saturday, December 12.</h1>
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
          ${AUDITION_TIMELINE.map((s) => `<li><span class="tl-t">${s.t}</span><div><b>${s.what}</b><p>${s.detail}</p></div></li>`).join('')}
        </ol>

        <h2>Where to park</h2>
        <div class="card">
          <h3>Jensen Ave lot, west end</h3>
          <p>The large lot with solar canopies along E Jensen Ave. There are two ways in: the curved driveway off Fowler about 150 feet north of Jensen, which drops you closest to A-Building, or the east entrance off Jensen. Park at the west end, walk north to the gate at the south end of the plaza, then cross to A-Building's east doors.</p>
          ${navButtons(PLACES.jensenLot)}
          <p class="alt">Backup: the Fowler Ave lot, the long strip along Fowler. Its driveway is off Fowler about 100 feet north of the curved one. Walk to the gate beside the lot and use A-Building's west doors.</p>
          ${navButtons(PLACES.fowlerLot)}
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
    <a class="btn btn-amber btn-big" href="${LINKS.results}" target="_blank" rel="noopener">Check results on fmcmea.org</a>
    <label class="toggle big-toggle"><input type="checkbox" data-selected ${selected() ? 'checked' : ''}/> <span>${STUDENT.first} made the Intermediate Honor Band</span></label>
    <div class="card callout">
      <h3>If she's selected, the first rehearsal is the same day</h3>
      <p><b>Saturday, Dec 12, 2:30 to 5:30 PM, JFK Gym.</b> Attendance is mandatory. Missing it means losing the chair. The gym is on the same campus, east of the plaza.</p>
      <button class="btn btn-ink" data-goto="rehearsals">See the rehearsal plan</button>
    </div>
    <p class="muted">Audition music and the full schedule: <a href="${LINKS.music}" target="_blank" rel="noopener">Intermediate excerpts</a>, <a href="${LINKS.schedule}" target="_blank" rel="noopener">audition times sheet</a>, <a href="${LINKS.folder}" target="_blank" rel="noopener">director's letter and maps</a>.</p>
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
  <p>Questions about the event: <a href="${LINKS.director}">Melissa Vallejos, FMCMEA</a>. Sources: the director's letter, room list, audition schedule and campus maps, the FMCMEA band page, Darden Architects' project photos, and satellite and Street View imagery.</p>
</footer>
`;

// ---------------- tabs ----------------
let viewer = null; let viewerEl = null;
const tabs = [...document.querySelectorAll('.tabs button')];
function showTab(id, push = true) {
  tabs.forEach((b) => (b.dataset.tab === id ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  document.querySelectorAll('.tab-panel').forEach((p) => (p.hidden = p.id !== id));
  if (push) history.replaceState(null, '', '#' + id);
  const slot = document.querySelector(`[data-viewer-slot="${id}"]`);
  if (slot && viewerEl) {
    slot.appendChild(viewerEl);
    if (viewer) {
      if (id === 'rehearsals') { viewer.showRoute('gym'); viewer.setView('gym'); }
      else { const k = document.querySelector('[data-route][aria-pressed="true"]')?.dataset.route || 'jensen'; viewer.showRoute(k); }
      viewer.resize();
    }
  }
  scrollTo({ top: 0 });
}
tabs.forEach((b) => b.addEventListener('click', () => showTab(b.dataset.tab)));
addEventListener('hashchange', () => { const id = location.hash.slice(1); if (document.getElementById(id)?.classList.contains('tab-panel')) showTab(id, false); });
document.addEventListener('click', (e) => { const g = e.target.closest('[data-goto]'); if (g) showTab(g.dataset.goto); });

// ---------------- 3D viewer (lazy) ----------------
viewerEl = document.createElement('div'); viewerEl.className = 'viewer';
viewerEl.innerHTML = '<div class="viewer-loading">Building the campus…</div>';
document.querySelector('[data-viewer-slot="audition"]').appendChild(viewerEl);
import('./viewer.js').then(({ CampusViewer }) => {
  viewerEl.innerHTML = '';
  try {
    viewer = new CampusViewer(viewerEl); window.__viewer = viewer;
    const start = location.hash.slice(1); if (start) showTab(start, false);
  } catch (err) {
    viewerEl.innerHTML = '<div class="viewer-loading">The 3D view could not start on this browser. The plan and links below still work.</div>';
    console.error(err);
  }
});
document.addEventListener('click', (e) => {
  const v = e.target.closest('[data-view]'); if (v && viewer) {
    document.querySelectorAll('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b === v)));
    viewer.setView(v.dataset.view); viewer.setCutaway(v.dataset.view === 'inside' ? 'roof' : 'none');
  }
  const r = e.target.closest('[data-route]'); if (r && viewer) {
    document.querySelectorAll('[data-route]').forEach((b) => b.setAttribute('aria-pressed', String(b === r)));
    viewer.showRoute(r.dataset.route); document.querySelector('[data-walk]').dataset.walk = r.dataset.route;
  }
  const w = e.target.closest('[data-walk]'); if (w && viewer) viewer.startWalk(w.dataset.walk);
});
document.addEventListener('change', (e) => {
  if (e.target.matches('[data-fog]') && viewer) viewer.setFog(e.target.checked);
  if (e.target.matches('[data-selected]')) { store.set('selected', e.target.checked); renderEvents(); }
});

// ---------------- countdown ----------------
function tick() {
  const el = $('[data-countdown]'); const ms = audition.date - Date.now();
  if (ms <= 0) { el.textContent = Date.now() < audition.end.getTime() + 3600e3 ? "It's audition day." : 'Audition complete.'; return; }
  const d = Math.floor(ms / 864e5), h = Math.floor((ms % 864e5) / 36e5), m = Math.floor((ms % 36e5) / 6e4);
  el.textContent = d > 0 ? `${d} day${d > 1 ? 's' : ''}, ${h} hour${h !== 1 ? 's' : ''} to go` : `${h} h ${m} min to go`;
}
tick(); setInterval(tick, 30e3);

// ---------------- leave-time planner ----------------
const destCoords = { jensenLot: PLACES.jensenLot };
async function geocode(q) {
  const look = (qq) => fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=us&q=${encodeURIComponent(qq)}`, { headers: { Accept: 'application/json' } }).then((r) => r.json());
  let j = await look(q);
  // OpenStreetMap lacks some house numbers; the street itself is close enough for a drive time.
  if (!j[0] && /^\s*\d+\s+/.test(q)) j = await look(q.replace(/^\s*\d+\s+/, ''));
  if (!j[0]) throw new Error('not found');
  return { lat: +j[0].lat, lng: +j[0].lon, label: j[0].display_name.split(',').slice(0, 3).join(',') };
}
async function destFor(key) {
  if (destCoords[key]) return destCoords[key];
  const cached = store.get('dest.' + key); if (cached) return (destCoords[key] = cached);
  const p = PLACES[key]; const g = await geocode(p.address); store.set('dest.' + key, g); return (destCoords[key] = g);
}
async function driveTime(from, to) {
  const key = `drive.${from.lat.toFixed(4)},${from.lng.toFixed(4)}>${to.lat.toFixed(4)},${to.lng.toFixed(4)}`;
  const c = store.get(key); if (c) return c;
  const u = `https://router.project-osrm.org/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=false`;
  const j = await fetch(u).then((r) => r.json());
  if (!j.routes?.[0]) throw new Error('no route');
  const v = { sec: j.routes[0].duration, mi: j.routes[0].distance / 1609.34 }; store.set(key, v); return v;
}
async function leaveBy(ev) {
  const home = store.get('home'); if (!home || !ev.arriveBy) return null;
  const to = await destFor(ev.dest); const d = await driveTime(home, to);
  const fog = store.get('fog', true) && ev.arriveBy.getHours() < 11 ? 15 : 0;
  const minutes = Math.ceil((d.sec * 1.15) / 60) + 5 + fog;
  return { at: new Date(ev.arriveBy.getTime() - minutes * 60e3), drive: Math.round((d.sec * 1.15) / 60), mi: d.mi, fog };
}
function renderLeave() {
  const el = $('[data-leave="audition"]'); const home = store.get('home');
  if (!home) {
    el.innerHTML = `<h3>When to leave home</h3><p>Enter your home address once. It's saved only on this device and is never added to the website.</p>
      <form class="home-form"><input name="addr" autocomplete="street-address" placeholder="Street address, city" required /><button class="btn btn-ink">Save</button></form><p class="form-msg" role="status"></p>`;
    el.querySelector('form').addEventListener('submit', async (e) => {
      e.preventDefault(); const msg = el.querySelector('.form-msg'); msg.textContent = 'Finding the address…';
      try { const g = await geocode(e.target.addr.value); store.set('home', g); renderLeave(); renderEvents(); }
      catch { msg.textContent = 'That address was not found. Try adding the city and ZIP code.'; }
    });
    return;
  }
  el.innerHTML = `<h3>When to leave home</h3><p class="leave-big" data-leave-out>Working it out…</p>
    <label class="toggle"><input type="checkbox" data-fogbuf ${store.get('fog', true) ? 'checked' : ''}/> <span>Add 15 minutes for fog</span></label>
    <p class="muted small">From ${home.label}. <button class="linkish" data-clear-home>Change</button></p>`;
  el.querySelector('[data-clear-home]').addEventListener('click', () => { store.set('home', null); renderLeave(); renderEvents(); });
  el.querySelector('[data-fogbuf]').addEventListener('change', (e) => { store.set('fog', e.target.checked); renderLeave(); renderEvents(); });
  leaveBy(audition).then((r) => {
    el.querySelector('[data-leave-out]').innerHTML = `Leave by <b>${fmtTime(r.at)}</b><span>${r.drive} min drive (${r.mi.toFixed(1)} mi), plus 5 min to park${r.fog ? ', plus 15 for fog' : ''}. Parked by 7:15.</span>`;
  }).catch(() => { el.querySelector('[data-leave-out]').textContent = 'The drive time could not be loaded. Plan on 20 to 30 minutes from Clovis and check live traffic in Maps.'; });
}
renderLeave();

// ---------------- events (rehearsals, concert) ----------------
function ics(ev) {
  const z = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const loc = ev.dest === 'pac' ? PLACES.pac.address : 'JFK Middle School, 1850 S Fowler Ave, Fresno, CA 93727';
  const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//honor-band-day//EN', 'BEGIN:VEVENT', `UID:${ev.id}@honor-band-day`, `DTSTAMP:${z(new Date())}`, `DTSTART:${z(ev.date)}`, `DTEND:${z(ev.end)}`, `SUMMARY:FMCMEA ${ev.title}`, `LOCATION:${loc}`, `DESCRIPTION:${(ev.note || ev.where).replace(/,/g, '\\,')}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(body);
}
function renderEvents() {
  const sel = selected();
  const note = $('[data-sel-note]');
  if (note) note.textContent = sel ? `${STUDENT.first} is in. Every rehearsal and the concert are required.` : 'These apply if Ella is selected. Mark her as selected on the Results tab once results are posted.';
  for (const tab of ['rehearsals', 'concert']) {
    const wrap = document.querySelector(`[data-events="${tab}"]`);
    wrap.innerHTML = EVENTS.filter((e) => e.tab === tab).map((e) => {
      const p = PLACES[e.dest];
      return `<article class="event">
        <div class="event-date"><span>${e.date.toLocaleDateString('en-US', { month: 'short', timeZone: 'America/Los_Angeles' })}</span><b>${e.date.toLocaleDateString('en-US', { day: 'numeric', timeZone: 'America/Los_Angeles' })}</b></div>
        <div class="event-body">
          <span class="badge ${sel ? 'ok' : ''}">${sel ? 'Confirmed' : 'If selected'}</span>
          <h3>${e.title}</h3>
          <p class="event-when">${fmtDay(e.date)}, ${fmtTime(e.date)} to ${fmtTime(e.end)}</p>
          <p>${e.where}</p>
          ${e.note ? `<p class="event-note">${e.note}</p>` : ''}
          <p class="event-leave" data-leave-ev="${e.id}"></p>
          ${navButtons(p)}
          <a class="linkish" href="${ics(e)}" download="${e.id}.ics">Add to calendar</a>
        </div></article>`;
    }).join('');
  }
  EVENTS.filter((e) => e.tab !== 'audition').forEach((e) => {
    const out = document.querySelector(`[data-leave-ev="${e.id}"]`); if (!out) return;
    if (!e.arriveBy) { out.textContent = 'Arrival time to be announced.'; return; }
    if (!store.get('home')) { out.textContent = `Arrive by ${fmtTime(e.arriveBy)}. Save your home address on the Audition tab to get a leave time.`; return; }
    leaveBy(e).then((r) => { out.innerHTML = `Leave home by <b>${fmtTime(r.at)}</b> to arrive by ${fmtTime(e.arriveBy)}.`; }).catch(() => { out.textContent = `Arrive by ${fmtTime(e.arriveBy)}.`; });
  });
}
renderEvents();

// ---------------- weather ----------------
(async () => {
  const el = $('[data-weather]');
  try {
    const u = `https://api.open-meteo.com/v1/forecast?latitude=${PLACES.jensenLot.lat}&longitude=${PLACES.jensenLot.lng}&hourly=temperature_2m,visibility,weather_code&temperature_unit=fahrenheit&timezone=America%2FLos_Angeles&start_date=2026-12-12&end_date=2026-12-12`;
    const j = await fetch(u).then((r) => r.json());
    const i = j.hourly.time.findIndex((t) => t.endsWith('T07:00'));
    if (i < 0) throw new Error('no data');
    const temp = Math.round(j.hourly.temperature_2m[i]); const vis = j.hourly.visibility[i] / 1609.34; const code = j.hourly.weather_code[i];
    const foggy = code === 45 || code === 48 || vis < 1;
    el.innerHTML = `<h3>Saturday, 7 AM forecast</h3><p class="wx"><b>${temp}°F</b><span>Visibility ${vis < 10 ? vis.toFixed(1) : '10+'} mi${foggy ? ', fog likely' : ''}</span></p><p class="muted small">Open-Meteo forecast for the campus. Forecasts this far out can change, so check again Friday night.</p>`;
    if (foggy) { const fb = $('[data-fog]'); if (fb && !fb.checked) { fb.checked = true; viewer?.setFog(true); } }
  } catch { el.innerHTML = '<h3>Saturday, 7 AM forecast</h3><p class="muted">The forecast is not available right now. Check a weather app Friday night for fog.</p>'; }
})();

// ---------------- checklist ----------------
(() => {
  const el = $('[data-checklist]'); const done = store.get('check', {});
  el.innerHTML = Object.entries(CHECKLIST).map(([group, items]) => `<div class="check-group"><h2>${group}</h2>${items.map((it) => {
    const id = group + '|' + it; return `<label class="check"><input type="checkbox" data-check="${encodeURIComponent(id)}" ${done[id] ? 'checked' : ''}/><span>${it}</span></label>`;
  }).join('')}</div>`).join('');
  el.addEventListener('change', (e) => { const id = decodeURIComponent(e.target.dataset.check); done[id] = e.target.checked; store.set('check', done); });
})();

// ---------------- offline ----------------
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(() => {});
