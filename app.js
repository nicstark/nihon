/* Nat & Nic Ride Nihon — mockup: one persistent map, whole-trip timeline, day-by-day chapter */
const P = "photos/";

/* every load starts at the cover, and a button brings you back there */
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
scrollTo(0, 0);

/* placements saved from tools/place.html: where each photo was really taken, and your captions.
   Read once at load; anything not placed yet falls back to the guess written in DAYS below. */
const PLACED = (() => {
  try { const x = new XMLHttpRequest(); x.open("GET", "data/placements.json?" + Date.now(), false); x.send();
        return x.status === 200 ? (JSON.parse(x.responseText).photos || {}) : {}; } catch (e) { return {}; }
})();
// the map runs east from Japan, so anything placed in the Americas sits one world to the right (New York ≈ 286°E)
Object.values(PLACED).forEach(r => { if (r.lon != null && r.lon < -30) r.lon += 360; });
/* day 1 starts at JFK: a great-circle flight to Haneda goes in front of the recorded track */
(function flight() {
  const A = [40.641, -73.778], B = [35.549, 139.78], R = Math.PI / 180;
  const v = ([la, lo]) => [Math.cos(la * R) * Math.cos(lo * R), Math.cos(la * R) * Math.sin(lo * R), Math.sin(la * R)];
  const a = v(A), b = v(B), w = Math.acos(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]), pts = [];
  for (let k = 0; k <= 48; k++) {
    const t = k / 48, s1 = Math.sin((1 - t) * w) / Math.sin(w), s2 = Math.sin(t * w) / Math.sin(w);
    const x = s1 * a[0] + s2 * b[0], y = s1 * a[1] + s2 * b[1], z = s1 * a[2] + s2 * b[2];
    let lo = Math.atan2(y, x) / R; if (lo < 0) lo += 360;
    pts.push([Math.atan2(z, Math.hypot(x, y)) / R, lo, "fly", "05-24"]);
  }
  TRACK.unshift(...pts);
})();
const where = i => { const r = PLACED[i.f]; return r && r.lat != null ? [r.lat, r.lon] : i.at; };
const capOf = i => (PLACED[i.f] && PLACED[i.f].caption) || i.cap;
const MON = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun"];
const fmt = d => +d.slice(3) + " " + MON[+d.slice(0, 2)];
const pad = n => String(n).padStart(2, "0");
const num = n => Math.round(n).toLocaleString("en-US");

/* ---------- travel modes ---------- */
const MODES = {
  bike:  { name: "By bike",      short: "by bike",      svg: '<circle cx="6" cy="16" r="4.2"/><circle cx="18" cy="16" r="4.2"/><path d="M6 16l4-8h6l2 8M10 8l3 8H6M15 5h3"/>' },
  rail:  { name: "Train & road", short: "train & road", svg: '<rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 10h14M9 21l1.5-4M15 21l-1.5-4"/><circle cx="9" cy="13.5" r=".6"/><circle cx="15" cy="13.5" r=".6"/>' },
  ferry: { name: "Ferry",        short: "by ferry",     svg: '<path d="M3 15h18l-3 5H6zM7 15v-5h8v5M11 10V6h3v4"/>' },
  fly:   { name: "Flights in Japan", short: "by air",   svg: '<path d="M2 13l20-7-6 15-3-6z"/>' },
  walk:  { name: "On foot",      short: "on foot",      svg: '<circle cx="12" cy="4.5" r="2"/><path d="M12 7v7l-3 7M12 14l4 7M8 11l4-3 4 3"/>' },
};
const ORDER = ["bike", "rail", "ferry", "fly", "walk"];
const sumMiles = keys => { const t = {}; keys.forEach(k => Object.entries(MILES[k] || {}).forEach(([m, v]) => t[m] = (t[m] || 0) + v)); return t; };
const mileLine = t => ORDER.filter(m => (t[m] || 0) >= 1).map(m => `<b>${num(t[m])} mi</b> ${MODES[m].short}`).join(" · ");

/* ---------- trip-wide data for the timeline ---------- */
const RAIN = [1.7, 1.3, 0.8, 20.1, 0.4, 6.1, 0, 0, 0, 53.5, 48.4, 1, 0.2, 0, 10, 14.9, 14.5, 2.2, 2.5, 5.3, 7.1, 0.7, 0.9, 6.8, 0.2, 0, 2.8];
const CHAPTERS = [["01 Kyushu", 0, 3], ["02 Seto Inland Sea", 3, 5], ["03 Kansai", 8, 4], ["04 Tokyo", 12, 3], ["05 Tōhoku", 15, 5], ["06 Hokkaido", 20, 7]];
const dayKey = i => { const d = new Date(Date.UTC(2026, 4, 24 + i)); return pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate()); };

/* ---------- Chapters 01 and 02, day by day ----------
   Every photo you pinned in tools/place.html is shown, on the day whose track passes closest to where you pinned it.
   Photos not pinned yet sit with the photo before them. What's written here is only the extras:
   captions, price tags, cards and birds, each attached to a photo by its number. */
const DAYS = [
  { ch: 1, d: "05-24", n: 1, wd: "Sun", leg: "New York → Fukuoka", z: 3, hi: 27.0, lo: 13.9, rain: 1.7, gust: 35, sky: "Drizzle on landing", stop: 1, night: "Fukuoka", njp: "福岡" },
  { ch: 1, d: "05-25", n: 2, wd: "Mon", leg: "Fukuoka → Munakata coast", hi: 31.9, lo: 20.0, rain: 1.3, gust: 41, sky: "Hot, light drizzle", stop: 2, night: "Munakata coast", njp: "宗像" },
  { ch: 1, d: "05-26", n: 3, wd: "Tue", leg: "Munakata → Kokura", hi: 29.3, lo: 19.5, rain: 0.8, gust: 60, sky: "Windy, drizzle", stop: 3, night: "Kokura", njp: "小倉" },
  { ch: 2, d: "05-27", n: 4, wd: "Wed", leg: "Kokura → Hiroshima", hi: 24.5, lo: 20.4, rain: 20.1, gust: 78, sky: "Rain, hard gusts", stop: 4, night: "Hiroshima", njp: "広島" },
  { ch: 2, d: "05-28", n: 5, wd: "Thu", leg: "Hiroshima → Matsuyama", hi: 24.7, lo: 19.1, rain: 0.4, gust: 26, sky: "Drizzle", stop: 5, night: "Matsuyama", njp: "松山" },
  { ch: 2, d: "05-29", n: 6, wd: "Fri", leg: "Matsuyama → Imabari", hi: 26.5, lo: 17.9, rain: 6.1, gust: 35, sky: "Light rain early", stop: 6, night: "Imabari", njp: "今治" },
  { ch: 2, d: "05-30", n: 7, wd: "Sat", leg: "Imabari → Hakata Island", hi: 26.6, lo: 13.8, rain: 0, gust: 22, sky: "Overcast, dry", stop: 7, night: "Hakata Island", njp: "伯方島" },
  { ch: 2, d: "05-31", n: 8, wd: "Sun", leg: "Hakata Island → Osaka", hi: 30.7, lo: 18.4, rain: 0, gust: 31, sky: "Hot, overcast", stop: 8, night: "Osaka", njp: "大阪 · 2 nights" },
];
/* draft captions by photo number (a caption typed in the placement tool wins) */
const CAPS = {
  "0001": "JFK, about to cross the Pacific", "0003": "First morning, helmet on", "0004": "Shrine gate, bike parked", "0005": "Festival float on display",
  "0010": "Through the coastal pines", "0012": "Both bikes, first beach", "0013": "A stone head watching the sea", "0014": "The view from the room",
  "0016": "Coast path out of Munakata", "0021": "Sea wall and island", "0023": "The rock arch", "0027": "Gate, bike, sea",
  "0029": "Cans and bottles go here", "0031": "Wakato Bridge", "0032": "Rust and murals", "0035": "Oysters in Kokura",
  "0055": "The strait, under cloud", "0056": "Walking under the sea", "0059": "Out of the rain, onto the train",
  "0065": "Tram", "0068": "The castle", "0079": "Bikes lashed down on the car deck", "0084": "Corridor, that night",
  "0087": "Clear water", "0094": "First islands", "0096": "Rainbow Mountain Blend", "0097": "And the other one", "0107": "Shipyard cranes",
  "0108": "Under the first bridge", "0111": "Little guy, roadside", "0125": "Both bikes, harbour wall", "0145": "Beach finds", "0147": "Hull in the yard",
  "0156": "Pagoda, Kōsan-ji", "0168": "The marble hill", "0169": "Door", "0173": "Last bridge before the train",
};
const TAGS = { "0079": ["$72.85", "Ferry to Matsuyama"], "0156": ["$22.62", "Temple museum"], "0173": ["$74.64", "Train to Osaka × 2"] };
const ZOOM = { "0001": 3, "0079": 9 };
const FALLBACK = { "0001": [35.549, 139.785] };            // where an unpinned photo sits, if not beside its neighbour
/* extras placed after a photo; if that photo isn't in the day, they go at the end of the day */
const EXTRAS = [
  { d: "05-24", after: "0001", chips: [["¥9,841", "Hotel in Hakata, one night"]] },
  { d: "05-25", after: "0003", card: { no: "01", jp: "さあ、行こう", ro: "sā, ikō", en: "Let's go!", tone: "red" } },
  { d: "05-25", after: "0005", chips: [["$7.06", "FamilyMart"], ["$5.25", "Lawson"]] },
  { d: "05-26", after: "0027", chips: [["$11.75", "FamilyMart"], ["$6.12", "7-Eleven"]] },
  { d: "05-27", after: "0059", chips: [["$9.34", "Ramen, Yamaguchi"], ["$1.13", "Vending machine cola"]] },
  { d: "05-29", after: "0097", chips: [["$3.66", "Lawson"], ["$19.93", "Curry house"]] },
  { d: "05-29", after: "0097", card: { no: "02", jp: "自転車<br>置き場", ro: "jitensha okiba", en: "Bicycle parking lot", tone: "indigo" } },
  { d: "05-29", after: "0107", bird: { no: 2, en: "Black Kite", jp: "トビ", ro: "tobi", la: "Milvus migrans", photo: 25504811, song: 220833251 } },
  { d: "05-30", after: "0125", bird: { no: 1, en: "Japanese Bush Warbler", jp: "ウグイス", ro: "uguisu", la: "Horornis diphone", photo: 24366041, song: 214569401 } },
  { d: "05-30", after: "0147", chips: [["$14.23", "Lawson, supplies"]] },
  { d: "05-30", after: "0147", paper: { title: "Picked up on Hakata Island", items: [
      ["20260701161328_001_03.jpg", "Poster, temple music festival Vol. 7", "伯方島 Hakata Island"]] } },
  { d: "05-31", after: "0168", paper: { title: "Marble hill postcards", items: [
      ["Marble/20260701155133_001_05.jpg", "Postcard, the marble hill", "生口島 Ikuchijima"],
      ["Marble/20260701155826_001_02.jpg", "Postcard, the marble hill", "生口島 Ikuchijima"],
      ["Marble/20260701155826_001_04.jpg", "Postcard, the marble hill", "生口島 Ikuchijima"],
      ["Marble/20260701155826_001_07.jpg", "Postcard, the marble hill", "生口島 Ikuchijima"]] } },
  { d: "05-31", after: "0169", chips: [["$6.91", "Café stop"]] },
];

(function assignPhotos() {
  const dates = DAYS.map(D => D.d), byDate = {};
  dates.forEach(d => byDate[d] = TRACK.filter(p => p[3] === d));
  const near = (la, lo, d) => { let m = 1e9; for (const p of byDate[d]) { const q = Math.hypot(p[0] - la, (p[1] - lo) * .83); if (q < m) m = q; } return m; };
  const num = f => f.split("__")[0];
  const rec = f => PLACED[f] || {};
  // pass 1: day for every pinned photo, never going backwards in album order
  let prev = dates[0], lastIn = -1;
  const plan = ALBUM.map(([f, w, h], i) => {
    const r = rec(f); if (r.hide) return null;
    if (r.lat == null) return { f, w, h, pinned: false };
    const ds = dates.map(d => near(r.lat, r.lon, d)), best = Math.min(...ds);
    if (best > .5) return { f, w, h, pinned: true, out: true };                       // not in these chapters
    const ok = dates.filter((d, k) => ds[k] <= Math.max(.02, best * 1.5));
    const d = ok.find(x => x >= prev) || dates[ds.indexOf(best)];
    prev = d; lastIn = i;
    return { f, w, h, pinned: true, d, at: [r.lat, r.lon] };
  });
  // pass 2: unpinned photos join the pinned photo before them (or the first day, if nothing came before)
  let curD = dates[0], curAt = null;
  plan.forEach((p, i) => {
    if (!p || p.out || !p.pinned) { if (p) p.skip = true; return; }             // only photos you pinned; the rest wait until they are
    curD = p.d; curAt = p.at;
  });
  // pass 3: build each day's items. Four or more photos taken within ~250 m of each other become one pinned,
  // side-scrolling run; the rest alternate between full-width and paired half-width photos.
  const km = (a, b) => Math.hypot((a[0] - b[0]) * 111, (a[1] - b[1]) * 91);
  // on foot? (nearest point of that day's track was walking) — walking stretches zoom down to the block
  const onFoot = (at, d) => TRACK.some(t => t[3] === d && t[2] === "walk" && km(at, t) < .2);
  const zFor = (spread, foot) => Math.max(9.5, Math.min(foot ? 16 : 13, Math.round((13.4 - Math.log2(Math.max(foot ? .07 : .25, spread) / .4)) * 2) / 2));
  DAYS.forEach(D => {
    const photos = plan.filter(p => p && !p.skip && p.d === D.d);
    // zoom for each photo from how far its neighbours are: a tight cluster zooms right in, a long ride pulls out
    photos.forEach((p, k) => {
      // spread = distance to the nearer neighbour, so one far-off photo doesn't pull a walk back out
      const nb = [photos[k - 1], photos[k + 1]].filter(Boolean), spread = nb.length ? Math.min(...nb.map(q => km(p.at, q.at))) : 1;
      p.foot = onFoot(p.at, D.d);
      p.z0 = zFor(spread, p.foot);
    });
    // then take the middle value of each photo and its neighbours, so one odd photo doesn't zoom the map in and back out
    photos.forEach((p, k) => {
      const w = photos.slice(Math.max(0, k - 2), k + 3).map(q => q.z0).sort((a, b) => a - b);
      p.z = ZOOM[num(p.f)] || w[w.length >> 1];
    });
    const items = []; let open = false, since = 0, k = 0;
    const extrasAfter = n => EXTRAS.filter(x => x.d === D.d && x.after === n);
    while (k < photos.length) {
      let j = k + 1;
      while (j < photos.length && j - k < 12 && km(photos[k].at, photos[j].at) < .25 && !extrasAfter(num(photos[j - 1].f)).length) j++;
      if (j - k >= 4) {                                           // a run
        const run = photos.slice(k, j), c = [run.reduce((s, p) => s + p.at[0], 0) / run.length, run.reduce((s, p) => s + p.at[1], 0) / run.length];
        items.push({ run: run.map(p => ({ f: p.f, no: num(p.f).slice(1), w: p.w, ht: p.h, cap: CAPS[num(p.f)] || "" })), at: c,
          z: zFor(Math.max(...run.map(p => km(c, p.at))) * 2, run.some(p => p.foot)) });
        open = false; since = 0;
        extrasAfter(num(run[run.length - 1].f)).forEach(x => items.push(x));
        k = j; continue;
      }
      const p = photos[k], n = num(p.f), portrait = p.h > p.w;
      let half;
      if (portrait || open) half = true; else if (k === 0 || since >= 3) half = false; else half = true;
      if (half) { open = !open; since++; } else { open = false; since = 0; }
      items.push({ f: p.f, no: n.slice(1), w: p.w, ht: p.h, cap: CAPS[n] || "", at: p.at, z: p.z, h: half ? 1 : 0,
                   tag: TAGS[n], en: D.night.toUpperCase(), jp: D.njp });
      extrasAfter(n).forEach(x => { items.push(x); open = false; since = 0; });
      k++;
    }
    EXTRAS.filter(x => x.d === D.d && !photos.some(p => num(p.f) === x.after)).forEach(x => items.push(x));
    D.items = items;
  });
})();
// bird cards sit on the map at the photo they follow
DAYS.forEach(D => D.items.forEach((it, k) => { if (it.bird || it.paper) { const before = D.items.slice(0, k).reverse().find(x => x.f); it.at = before ? before.at : [34.1, 133]; } }));

/* ---------- timeline ---------- */
const tl = document.getElementById("tl");
// it doubles as the table of contents: a chapter jumps to its opener, a day to its title card.
// Chapters and days not written yet stay in the bar, dimmed, so the whole trip is still there at a glance.
const written = new Set(DAYS.map(D => D.d)), writtenCh = new Set(DAYS.map(D => D.ch));
const tlLink = (ok, href, cls, attrs, body, title) => ok
  ? `<a class="${cls}" href="${href}" ${attrs} title="${title}">${body}</a>`
  : `<span class="${cls} soon" ${attrs} title="${title} · coming soon">${body}</span>`;
tl.innerHTML = CHAPTERS.map(([name, s, len], i) => tlLink(writtenCh.has(i + 1), `#ch-${i + 1}`, "ch", `data-ch="${i + 1}" style="grid-column:${s + 1} / span ${len}"`, name, name)).join("") +
  RAIN.map((r, i) => { const d = dayKey(i); return tlLink(written.has(d), `#day-${d}`, "c", `data-d="${d}" style="grid-column:${i + 1}"`, `<b>${+d.slice(3)}</b>`, `Day ${i + 1} · ${fmt(d)}`); }).join("");
function setTime(day, ch) {
  tl.querySelectorAll(".c").forEach(c => c.classList.toggle("on", c.dataset.d === day));
  tl.querySelectorAll(".ch").forEach(c => c.classList.toggle("on", c.dataset.ch === String(ch || "")));
}

/* ---------- mileage ---------- */
const TOTAL = sumMiles(Object.keys(MILES)), tmax = Math.max(...ORDER.map(m => TOTAL[m] || 0));
document.getElementById("miles").innerHTML = ORDER.map(m =>
  `<div class="mrow"><span class="ic"><svg viewBox="0 0 24 24">${MODES[m].svg}</svg></span><span>${MODES[m].name}</span>
   <span class="bar"><i class="${m}" style="width:${Math.max(2, (TOTAL[m] || 0) / tmax * 100)}%"></i></span><b>${num(TOTAL[m] || 0)} mi</b></div>`).join("");
document.getElementById("bikemi").textContent = "≈ " + num(TOTAL.bike) + " mi";
document.getElementById("chmiles").innerHTML = mileLine(sumMiles(DAYS.filter(D => D.ch === 2).map(D => D.d)));
document.getElementById("chmiles1").innerHTML = mileLine(sumMiles(DAYS.filter(D => D.ch === 1).map(D => D.d)));

/* ---------- weather panel: one sky pictogram and three instruments on fixed scales, the same for every day ---------- */
const CLOUD = '<path d="M7 15h10a3.5 3.5 0 0 0 .4-7 5 5 0 0 0-9.7 1.1A3 3 0 0 0 7 15z"/>';
const SKY = {
  storm:   CLOUD + '<path d="M6 18l-2 4M10 18l-2 4M14 18l-2 4M18 18l-2 4"/>',
  rain:    CLOUD + '<path d="M8 18l-1 3M12 18l-1 3M16 18l-1 3"/>',
  drizzle: CLOUD + '<path d="M9 18.5v1.5M14 18.5v1.5"/>',
  cloud:   CLOUD,
  sun:     '<circle cx="17" cy="7" r="3"/><path d="M17 1.5v1.2M22.5 7h-1.2M21 3l-.9.9"/><path d="M5 19h9a3 3 0 0 0 .3-6 4.3 4.3 0 0 0-8.3 1A2.6 2.6 0 0 0 5 19z"/>',
};
const skyOf = D => D.rain >= 15 || D.gust >= 70 ? "storm" : D.rain >= 3 ? "rain" : D.rain >= 0.3 ? "drizzle" : D.hi >= 28 ? "sun" : "cloud";
const T0 = 5, T1 = 35, RMAX = 50, GMAX = 100;       // scales: 5-35 C, 0-50 mm, 0-100 km/h
const pips = (n, cls) => Array.from({ length: 10 }, (_, i) => `<u class="${i < n ? "f" : ""}"></u>`).join("");
function weatherPanel(D) {
  const l = (D.lo - T0) / (T1 - T0) * 100, w = (D.hi - D.lo) / (T1 - T0) * 100;
  return `<div class="wxp mono" aria-label="Weather: ${D.sky}, ${D.lo} to ${D.hi} degrees, ${D.rain} millimetres of rain, gusts ${D.gust} kilometres per hour">
    <div class="sky"><svg viewBox="0 0 24 24">${SKY[skyOf(D)]}</svg><span>${D.sky}</span></div>
    <div class="inst"><span class="rng"><u style="left:${l}%;width:${w}%"></u></span><span><b>${Math.round(D.lo)}–${Math.round(D.hi)}°</b>C</span></div>
    <div class="inst"><span class="drops">${pips(Math.ceil(Math.min(D.rain, RMAX) / RMAX * 10))}</span><span><b>${D.rain}</b> mm rain</span></div>
    <div class="inst"><span class="barbs">${pips(Math.ceil(Math.min(D.gust, GMAX) / GMAX * 10))}</span><span><b>${D.gust}</b> km/h gusts</span></div>
  </div>`;
}

/* ---------- stamps: original designs in the style of Japanese station stamps, one per overnight stop ---------- */
const WAVES = '<path d="M30 73q5-3 10 0t10 0t10 0t10 0"/>';
const MOTIF = {
  // Fukuoka: Fukuoka Tower, the city's landmark by the sea
  1: '<path d="M50 26v8M44 66l4-32h4l4 32M40 66h20M45 42h10M44.5 50h11M43.6 58h12.8"/>' + WAVES,
  // Munakata: a torii standing in the sea, for the shrine on the coast
  2: '<path d="M30 40q20-5 40 0M34 46h32M38 40v24M62 40v24M50 46v-6"/>' + WAVES,
  // Kokura: Kokura Castle's stacked roofs
  3: '<path d="M30 66h40M34 66v-8h32v8M31 58l5-5h28l5 5zM39 53v-5h22v5M36 48l4-4h20l4 4zM43 44v-5h14v5M41 39l9-7 9 7zM47 66v-5h6v5"/>',
  // Hiroshima: the station's own stamp marks it as the gateway to the A-Bomb Dome
  4: '<path d="M30 66h40M33 66V48h34v18M31 48h38M40 48v-7h20v7M41 41a9 10 0 0 1 18 0M50 31v10M45.5 32.5l1.5 8.5M54.5 32.5l-1.5 8.5M41.5 36.5l3 4.5M58.5 36.5l-3 4.5M38 53v8M44 53v8M56 53v8M62 53v8M48 66v-7h4v7"/>',
  // Matsuyama: "the station with Japan's oldest hot spring" - Dogo Onsen's tiered bathhouse
  5: '<path d="M29 66h42M34 66V57h32v9M29 57l6-6h30l6 6zM38 51v-5h24v5M34 46l5-5h22l5 5zM45 41v-5h10v5M43 36l7-6 7 6zM50 30v-3M47 66v-6h6v6"/>',
  // Imabari: "the station of Japan's top towel production" - a stack of folded towels
  6: '<path d="M30 66h40v-7H30zM33 59h34v-7H33zM36 52h28v-7H36zM30 62.5h40M33 55.5h34M36 48.5h28M40 45q10-12 20 0"/>',
  // Hakata Island: real design unknown; the island is known for its salt - a salt heap over waves
  7: '<path d="M29 64q21-34 42 0zM40 56l3-3 3 3-3 3zM49 46l3-3 3 3-3 3zM55 58l3-3 3 3-3 3z"/>' + WAVES,
  // Osaka: the Namba tourist office stamp shows Dotonbori - the canal, a bridge and tall shop signs (no trademarked characters)
  8: '<path d="M33 30h8v28h-8zM59 34h8v24h-8zM36 35h2M36 41h2M36 47h2M36 53h2M62 39h2M62 45h2M62 51h2M27 64h46M31 64q19-11 38 0"/>' + WAVES,
};
const STAMP_JP = { 1: "福岡", 2: "宗像", 3: "小倉", 4: "広島", 5: "松山", 6: "今治", 7: "伯方島", 8: "大阪" };
function stamp(s) {
  const r = ((s.n * 37) % 11) - 5;
  return `<div class="stamp" data-n="${s.n}" style="--r:${r}deg" role="img" aria-label="Stamp: ${s.name}, ${fmt(s.date)}">
    <svg viewBox="0 0 100 100"><defs><path id="sa${s.n}" d="M10 50A40 40 0 0 1 90 50"/><path id="sb${s.n}" d="M4.5 50A45.5 45.5 0 0 0 95.5 50"/></defs>
      <g fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="50" cy="50" r="48"/><circle cx="50" cy="50" r="37.5" stroke-width="1.4"/>${MOTIF[s.n] || ""}</g>
      <g fill="currentColor" font-family="IBM Plex Mono, monospace" font-weight="700" font-size="7.4" letter-spacing=".8" text-anchor="middle">
        <text><textPath href="#sa${s.n}" startOffset="50%">${s.name.toUpperCase()} · ${STAMP_JP[s.n] || ""}</textPath></text>
        <text><textPath href="#sb${s.n}" startOffset="50%">${fmt(s.date).toUpperCase()} 2026 · NIGHT ${pad(s.n)}</textPath></text></g>
    </svg></div>`;
}

/* ---------- days ---------- */
const stopOf = n => STOPS.find(s => s.n === n);
/* ---------- day takeover: a full-screen card that fades in between days, with two banners rolling past ---------- */
const FROM_JP = { 1: "ニューヨーク" };
/* the day's real weather, played out behind the card: rain falls as hard as it fell (mm), slanted and joined by
   wind streaks as hard as it gusted (km/h); hot days get a halftone sun rising as you scroll, overcast days drifting cloud */
function skyFX(D) {
  const rnd = (i, k) => ((Math.sin(i * 12.9898 + k * 78.233 + D.n * 4.1) * 43758.5453) % 1 + 1) % 1;   // same pattern every load
  const tilt = Math.min(32, D.gust / 2.4), out = [];
  if (D.hi >= 28) out.push(`<div class="fxsun${D.rain > 0 || /overcast/i.test(D.sky) ? " dim" : ""}"></div>`);
  if (/overcast|cloud/i.test(D.sky) || D.rain >= 15)
    out.push(`<div class="fxcloud">${[0, 1, 2].map(i => `<svg viewBox="4 3 16 13" style="top:${4 + (i % 2) * 18}%;left:${-6 + i * 36}%;--s:${.7 + rnd(i, 9) * .6}"><path d="${CLOUD.match(/d="([^"]+)"/)[1]}"/></svg>`).join("")}</div>`);
  if (D.rain >= .3) {
    const n = Math.round(Math.min(140, 14 + D.rain * 6)), len = D.rain >= 3 ? 6 + Math.min(10, D.rain / 2) : 4;
    out.push(`<div class="fxrain" style="--tilt:${tilt}deg;--len:${len}vh">${Array.from({ length: n }, (_, i) =>
      `<i style="left:${rnd(i, 1) * 130 - 15}%;animation-delay:-${(rnd(i, 2) * 1.2).toFixed(2)}s;animation-duration:${(.55 + rnd(i, 3) * .5 + (D.rain < 3 ? .6 : 0)).toFixed(2)}s;opacity:${(.25 + rnd(i, 4) * .5).toFixed(2)}"></i>`).join("")}</div>`);
  }
  if (D.gust >= 40) {
    const n = Math.round((D.gust - 30) / 4);
    out.push(`<div class="fxwind">${Array.from({ length: n }, (_, i) =>
      `<i style="top:${(rnd(i, 5) * 92 + 4).toFixed(1)}%;width:${(8 + rnd(i, 6) * 18).toFixed(1)}vw;animation-delay:-${(rnd(i, 7) * 3).toFixed(2)}s;animation-duration:${(140 / D.gust * (1 + rnd(i, 8))).toFixed(2)}s"></i>`).join("")}</div>`);
  }
  return out.length ? `<div class="fx">${out.join("")}</div>` : "";
}
function dayTake(D) {
  const prev = DAYS.find(x => x.n === D.n - 1), clean = t => t.replace(/ ·.*$/, "");
  const from = D.leg.split(" → ")[0], to = D.leg.split(" → ")[1] || D.night;
  const fromJp = prev ? clean(prev.njp) : (FROM_JP[D.n] || ""), toJp = clean(D.njp);
  const line = `${from.toUpperCase()} → ${to.toUpperCase()} · ${fromJp} → ${toJp} · ${D.wd.toUpperCase()} ${fmt(D.d).toUpperCase()} · `;
  const roll = t => `<span>${t.repeat(6)}</span>`;
  return `<div class="take daytake" id="day-${D.d}"><div class="takecard dayc ch${D.ch}" aria-hidden="true">
      ${skyFX(D)}
      <div class="roll r1 mono">${roll(line)}</div>
      <div class="dwx mono">
        <div><span>Sky</span><svg viewBox="0 0 24 24">${SKY[skyOf(D)]}</svg><em>${D.sky}</em></div>
        <div><span>High / low °C</span><b>${Math.round(D.hi)}°<i>/${Math.round(D.lo)}°</i></b></div>
        <div><span>Rain</span><b>${D.rain}<i>mm</i></b></div>
        <div><span>Gusts</span><b>${D.gust}<i>km/h</i></b></div>
      </div>
      <span class="tl1 mono">Day ${pad(D.n)} of 27</span><span class="tr1 mono">${D.wd} ${fmt(D.d)} 2026</span>
      <div class="tc"><div class="dbig">${pad(D.n)}</div><div class="dleg">${from.toUpperCase()}<b> → </b>${to.toUpperCase()}</div>
        <div class="djp">${fromJp} → ${toJp}</div></div>
      <div class="roll r2 mono">${roll(line)}</div>
    </div></div>`;
}
const dayHTML = D => {
  const st = stopOf(D.stop);
  const body = D.items.map(i => {
    if (i.chips) return `<div class="chips">${i.chips.map(c => `<span class="tag"><b>${c[0]}</b>${c[1]}</span>`).join("")}</div>`;
    if (i.bird) { const b = i.bird, cdn = (id, k) => `https://cdn.download.ams.birds.cornell.edu/api/v2/asset/${id}/${k}`;
      return `<article class="bird step glide" data-at="${i.at}" data-z="10.5" data-day="${D.d}" data-ch="${D.ch}">
        <div class="bph"><img src="${cdn(b.photo, 900)}" alt="${b.en}"></div>
        <div class="bt">
          <div class="bh mono"><span>Heard and seen · bird ${pad(b.no)} of 14</span><span>${fmt(D.d)}</span></div>
          <h3>${b.en.toUpperCase()}</h3><span class="bjp">${b.jp}</span><span class="bla mono"><i>${b.la}</i> · ${b.ro}</span>
          <button class="call mono" type="button" aria-label="Play the ${b.en}'s call"><span class="ic">▶</span><span class="lb">Hear the call</span></button>
          <audio preload="none" src="${cdn(b.song, "mp3")}"></audio>
          <div class="bc mono">Photo ML${b.photo} · call ML${b.song} · Macaulay Library, Cornell Lab</div>
        </div>
      </article>`; }
    if (i.run) return `<section class="pin step glide" data-at="${i.at}" data-z="${i.z}" data-day="${D.d}" data-ch="${D.ch}" data-en="${D.night.toUpperCase()}" data-jp="${D.njp}" style="--n:${i.run.length}">
      <div class="pinin"><div class="pinhead mono"><span>${i.run.length} photos, one spot</span><span class="pinhint">scroll to move along →</span></div>
        <div class="ptrack">${i.run.map(r => `<figure class="pslide"><img data-src="${P}${r.f}" alt="" decoding="async" width="${r.w}" height="${r.ht}"><figcaption class="mono"><i>${r.no}</i> ${capOf(r) || ""}</figcaption></figure>`).join("")}</div>
        <div class="pinbar"><i></i></div></div></section>`;
    if (i.paper) return `<section class="pin paperpin step glide" data-at="${i.at}" data-z="13" data-day="${D.d}" data-ch="${D.ch}" data-en="${D.night.toUpperCase()}" data-jp="${D.njp}" style="--n:${i.paper.items.length + .4}">
      <div class="pinin"><div class="pinhead mono"><span>Paper trail · ${i.paper.title}</span><span class="pinhint">${i.paper.items.length > 1 ? "scroll to leaf through →" : ""}</span></div>
        <div class="ptrack">${i.paper.items.map(([f, what, where]) => `<figure class="pslide"><img data-src="paper/${f.split("/").map(encodeURIComponent).join("/")}" alt="${what}" decoding="async"><figcaption class="mono"><b>${what}</b> · ${where}</figcaption></figure>`).join("")}</div>
        <div class="pinbar"><i></i></div></div></section>`;
    if (i.card) return `<div class="take"><div class="takecard ${i.card.tone}" aria-hidden="true">
        <span class="tl1 mono">Phrase ${i.card.no}</span><span class="tr1 mono">Things we learned to say</span>
        <div class="tc"><div class="tjp">${i.card.jp}</div><div class="tro mono">${i.card.ro}</div><div class="ten">${i.card.en.toUpperCase()}</div></div>
      </div><p class="sr">${i.card.jp.replace("<br>", "")} (${i.card.ro}): ${i.card.en}</p></div>`;
    return `<figure class="plate step glide${i.h ? " h" : ""}${PLACED[i.f] && PLACED[i.f].lat != null ? " placed" : ""}" data-at="${where(i)}" data-z="${i.z || 10.5}" data-day="${D.d}" data-ch="${D.ch}" data-en="${i.en}" data-jp="${i.jp} · ${fmt(D.d)}">
      <img src="${P}${i.f}" alt="" loading="lazy" decoding="async" width="${i.w}" height="${i.ht}">${i.tag ? `<span class="tag"><b>${i.tag[0]}</b>${i.tag[1]}</span>` : ""}
      <figcaption><i>${i.no}</i><span>${capOf(i) || ""}</span></figcaption></figure>`;
  }).join("");
  return `${dayTake(D)}<div class="dayblock">
    <header class="day step glide" data-edge="start" data-z="${D.z || 10.5}" data-day="${D.d}" data-ch="${D.ch}" data-en="DAY ${pad(D.n)}" data-jp="${D.leg}">
      <div class="dn"><small>DAY</small>${pad(D.n)}</div>
      <div class="leg">${D.leg.toUpperCase()}</div>
      <div class="date mono">${D.wd} ${fmt(D.d)} 2026</div>
      ${weatherPanel(D)}
      <div class="mi mono">${mileLine(MILES[D.d] || {})}</div>
    </header>
    <div class="plates">${body}</div>
    <div class="night step glide mono" data-edge="end" data-z="10.5" data-day="${D.d}" data-ch="${D.ch}" data-en="NIGHT ${pad(D.stop)}" data-jp="${D.night} ${D.njp}">
      <div class="nb"><span><i>${pad(D.stop)}</i><b>NIGHT IN ${D.night.toUpperCase()}</b></span><span>${D.njp} · end of day ${pad(D.n)}</span></div>
      <div class="ns">${stamp(st)}</div></div>
  </div>`;
};
document.getElementById("days1").innerHTML = DAYS.filter(D => D.ch === 1).map(dayHTML).join("");
document.getElementById("days").innerHTML = DAYS.filter(D => D.ch === 2).map(dayHTML).join("");

document.getElementById("nights").innerHTML = STOPS.map(s =>
  `<li><i>${pad(s.n)}</i><span>${s.name}</span><span>${fmt(s.date)}${s.nights > 1 ? " ×" + s.nights : ""}</span></li>`).join("");

/* ---------- stamp book: every stop has a slot; the ones in this chapter get pressed as they scroll into view ---------- */
const got = new Set(DAYS.map(D => D.stop).concat([9, 14, 15]));     // later stops with real stamps already in the folder
document.getElementById("stampcount").textContent = `${got.size} of ${STOPS.length} collected so far`;
document.getElementById("stampgrid").innerHTML = STOPS.map(s => got.has(s.n)
  ? `<div class="slot">${stamp(s)}</div>` : `<div class="slot empty"><span class="mono">${pad(s.n)}</span></div>`).join("");
const stampIO = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting || e.target.classList.contains("in")) return;
  const inBook = e.target.closest("#stampgrid"), k = inBook ? [...inBook.children].indexOf(e.target.parentNode) : 0;
  setTimeout(() => e.target.classList.add("in"), inBook ? 70 * k : 0);
}), { threshold: .7 });
document.querySelectorAll(".stamp").forEach(s => stampIO.observe(s));

/* ---------- real stamps: photographed impressions in stamps/, re-inked in the page's red.
   Drop a file named below into the stamps folder and it replaces the drawing; until then the drawing shows. ---------- */
const STAMP_FILE = { 4: "hiroshima.jpg", 5: "matsuyama.jpg", 6: "imabari.jpg", 7: "hakata.jpg", 8: "osaka-namba.jpg",
                     9: "kyoto.jpg", 14: "sendai.jpg", 15: "morioka.jpg" };
const inkCache = {};
function inkify(url) {
  if (inkCache[url]) return inkCache[url];
  return inkCache[url] = new Promise((ok, fail) => {
    const im = new Image();
    im.onload = () => {
      const W = im.naturalWidth, H = im.naturalHeight, c = document.createElement("canvas"); c.width = W; c.height = H;
      const x = c.getContext("2d"); x.drawImage(im, 0, 0);
      const d = x.getImageData(0, 0, W, H), p = d.data;
      // paper colour: median-ish of the four corners
      const cs = [[4, 4], [W - 5, 4], [4, H - 5], [W - 5, H - 5]].map(([a, b]) => { const i = (b * W + a) * 4; return [p[i], p[i + 1], p[i + 2]]; });
      const pr = cs.reduce((s, v) => s + v[0], 0) / 4, pg = cs.reduce((s, v) => s + v[1], 0) / 4, pb = cs.reduce((s, v) => s + v[2], 0) / 4;
      let x0 = W, y0 = H, x1 = 0, y1 = 0;
      const dist = new Float32Array(p.length / 4);
      for (let i = 0, k = 0; i < p.length; i += 4, k++) dist[k] = Math.hypot(p[i] - pr, p[i + 1] - pg, p[i + 2] - pb);
      const sorted = Float32Array.from(dist).sort(), q = f => sorted[Math.floor(f * (sorted.length - 1))];
      const lo = Math.max(14, q(.5) + 10), hi = Math.max(lo + 25, lo + (q(.99) - lo) * .65);   // paper noise .. strong ink
      for (let i = 0; i < p.length; i += 4) {
        const a = Math.max(0, Math.min(1, (dist[i / 4] - lo) / (hi - lo)));                    // paper -> 0, ink -> 1
        p[i] = 215; p[i + 1] = 55; p[i + 2] = 42; p[i + 3] = Math.round(a * 255);
        if (a > .5) { const k = i / 4, px = k % W, py = (k / W) | 0; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; }
      }
      x.putImageData(d, 0, 0);
      const m = 6, cw = x1 - x0 + 2 * m, ch = y1 - y0 + 2 * m, side = Math.max(cw, ch), o = document.createElement("canvas");
      o.width = o.height = side;
      o.getContext("2d").drawImage(c, x0 - m, y0 - m, cw, ch, (side - cw) / 2, (side - ch) / 2, cw, ch);
      ok(o.toDataURL("image/png"));
    };
    im.onerror = fail; im.src = url;
  });
}
function useRealStamps() {
  document.querySelectorAll(".stamp[data-n]").forEach(el => {
    const f = STAMP_FILE[el.dataset.n]; if (!f) return;
    inkify("stamps/" + f).then(src => {
      el.classList.add("real");
      el.querySelector("svg").replaceWith(Object.assign(new Image(), { src, alt: "" }));
    }).catch(() => {});                                              // no file yet: keep the drawing
  });
}
useRealStamps();

/* ---------- the one map ---------- */
const mapEl = document.getElementById("map");
const map = L.map(mapEl, { zoomControl: false, dragging: false, scrollWheelZoom: false, doubleClickZoom: false, touchZoom: false, boxZoom: false, keyboard: false, zoomSnap: 0.25, fadeAnimation: false });
L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Shaded_Relief/MapServer/tile/{z}/{y}/{x}",
  { maxNativeZoom: 13, maxZoom: 17, attribution: "Relief: Esri, USGS", keepBuffer: 6, updateWhenZooming: false, updateWhenIdle: false }).addTo(map);
// at block level the relief has nothing left to show, so the GSI street map fades in over it (Japan only)
L.tileLayer("https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png",
  { minZoom: 13.75, maxNativeZoom: 18, maxZoom: 17, opacity: .7, className: "streets", attribution: "GSI", keepBuffer: 4, updateWhenZooming: false }).addTo(map);
map.attributionControl.setPrefix(false);
map.fitBounds([[31, 129.4], [45.6, 145.9]], { padding: [8, 8] });

/* route, drawn in runs of one travel mode */
(function route() {
  const runs = { bike: [], rail: [], ferry: [], walk: [], fly: [] };
  let cur = [TRACK[0]], mode = TRACK[1][2];
  for (let i = 1; i < TRACK.length; i++) {
    const m = TRACK[i][2];
    if (m !== mode) { if (runs[mode]) runs[mode].push(cur.map(p => [p[0], p[1]])); cur = [TRACK[i - 1]]; mode = m; }
    cur.push(TRACK[i]);
  }
  if (runs[mode]) runs[mode].push(cur.map(p => [p[0], p[1]]));
  L.polyline(runs.rail, { color: "#151412", weight: 2, dashArray: "2 7", opacity: .85 }).addTo(map);
  L.polyline(runs.ferry, { color: "#1e2d5a", weight: 2.5, dashArray: "8 6" }).addTo(map);
  L.polyline([...runs.bike, ...runs.walk], { color: "#f6f1e4", weight: 8, opacity: .9 }).addTo(map);
  L.polyline(runs.walk, { color: "#d7372a", weight: 2 }).addTo(map);
  L.polyline(runs.bike, { color: "#d7372a", weight: 3.5 }).addTo(map);
})();
/* places from the shared "Nihon" list, only those within 300 m of where we rode or walked.
   Names show once the map is zoomed in close. */
POI.filter(([, , , , km, day]) => day && km <= .3).forEach(([name, la, lo, note]) => {
  L.marker([la, lo], { keyboard: false, zIndexOffset: -100, icon: L.divIcon({ className: "poi", iconSize: [10, 10] }) })
    .bindTooltip(name + (note ? " · " + note : ""), { direction: "top", offset: [0, -6], className: "poitip on", permanent: true })
    .addTo(map);
});
STOPS.forEach(s => L.marker([s.lat, s.lon], { keyboard: false, icon: L.divIcon({ className: "stop", html: pad(s.n), iconSize: [22, 22] }) }).addTo(map)
  .bindTooltip(`<b>${s.name}</b> ${fmt(s.date)}`, { permanent: true, direction: "right", offset: [12, 0], className: "stoptip" }));
const here = L.marker([0, 0], { interactive: false, zIndexOffset: 500, opacity: 0, icon: L.divIcon({ className: "here", html: "", iconSize: [40, 40] }) }).addTo(map);
let hereMode = "";
function setMode(m) {
  if (m === hereMode) return; hereMode = m;
  const el = here.getElement(); if (!el) return;
  el.innerHTML = `<svg viewBox="0 0 24 24">${MODES[m].svg}</svg>`; el.dataset.mode = m;
}
map.on("zoomend", () => { mapEl.classList.toggle("far", map.getZoom() < 8.5); mapEl.classList.toggle("close", map.getZoom() >= 12); });
addEventListener("resize", () => map.invalidateSize());

/* ---------- anchors: each day header, photo and night is pinned to a point on the track ---------- */
const dist2 = (a, b) => (a[0] - b[0]) ** 2 + ((a[1] - b[1]) * .83) ** 2;
const glides = [...document.querySelectorAll(".glide")];
let floor = 0;
const anchors = glides.map(el => {
  const d = el.dataset; let idx = -1;
  const first = TRACK.findIndex(p => p[3] === d.day), lastI = TRACK.map(p => p[3]).lastIndexOf(d.day);
  if (d.edge === "start") idx = first;
  else if (d.edge === "end") idx = lastI;
  else { const ll = d.at.split(",").map(Number); let best = 1e9;
    for (let i = Math.max(first, Math.floor(floor)); i < lastI; i++) {          // nearest point on each track segment
      const a = TRACK[i], b = TRACK[i + 1], vx = (b[1] - a[1]) * .83, vy = b[0] - a[0], wx = (ll[1] - a[1]) * .83, wy = ll[0] - a[0];
      const u = Math.min(1, Math.max(0, (vx * wx + vy * wy) / (vx * vx + vy * vy || 1))), q = (wx - u * vx) ** 2 + (wy - u * vy) ** 2;
      if (q < best) { best = q; idx = i + u; } } }
  idx = Math.max(idx, floor); floor = idx;
  return { el, idx, z: +d.z };
});
/* the track as one line measured in "effort": a km on foot counts for more scroll than a km on the bike, and a km by
   train or plane for far less. Between two anchors the marker covers equal effort for equal scroll, so it keeps a steady
   pace for each way of travelling instead of racing through sparse GPS points and crawling through dense ones. */
const PACE = { walk: 2.5, bike: 1, ferry: .25, rail: .12, fly: .01 };
const E = [0];
for (let i = 1; i < TRACK.length; i++) {
  const a = TRACK[i - 1], b = TRACK[i];
  E.push(E[i - 1] + Math.hypot((b[0] - a[0]) * 111, (b[1] - a[1]) * 91) * (PACE[b[2]] ?? 1));
}
const eAt = f => { const i = Math.max(0, Math.min(Math.floor(f), TRACK.length - 2)), u = f - i; return E[i] + (E[i + 1] - E[i]) * u; };
function atE(e) {                                 // effort -> a point on the track (never off it) and the mode there
  let lo = 0, hi = E.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (E[m] <= e) lo = m; else hi = m; }
  const a = TRACK[lo], b = TRACK[hi], u = E[hi] > E[lo] ? Math.max(0, Math.min(1, (e - E[lo]) / (E[hi] - E[lo]))) : 0;
  return { pos: [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], mode: b[2] };
}
anchors.forEach(a => a.e = eAt(a.idx));

/* the bar under the map always shows the same two things: which part you're in, and its dates and leg */
function label(el) {
  const d = el.dataset, D = d.day && DAYS.find(x => x.d === d.day);
  document.getElementById("place").textContent = D ? "DAY " + pad(D.n) : d.en;
  document.getElementById("placejp").textContent = D ? `${D.wd} ${fmt(D.d)} · ${D.leg}` : d.jp;
  setTime(d.day, d.ch);
  // chapter openers start that chapter's first song; days play their own; the cover and route play song 1; anything else keeps playing
  const k = el.classList.contains("opener") ? trackFor(chapterStart(d.ch)) : d.day ? trackFor(d.day) : !d.ch ? 0 : null;
  if (k != null) queueMicrotask(() => setTrack(k));          // music section follows the day (runs after the script has loaded)
}

/* scroll position -> position along the track */
let gliding = false, flying = false, ticking = false, lastOv = null;
const overviews = [...document.querySelectorAll('.step[data-bounds]')];
/* stationary cards: each fades in over the whole screen, holds, and fades out, driven by scroll; nothing slides */
const takes = [...document.querySelectorAll(".take")];
const pins = [...document.querySelectorAll(".pin")];
// a run's photos sit off to the side, so the browser's own lazy loading misses them: load them as the run comes near
const pinLoad = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return;
  e.target.querySelectorAll("img[data-src]").forEach(im => { im.src = im.dataset.src; im.removeAttribute("data-src"); }); pinLoad.unobserve(e.target); }),
  { rootMargin: "150% 0px" });
pins.forEach(p => pinLoad.observe(p));
function pinned() {
  pins.forEach(pin => {
    const r = pin.getBoundingClientRect(), inner = pin.firstElementChild, tr = inner.querySelector(".ptrack");
    const p = Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - inner.offsetHeight + (r.top > 0 ? 0 : 0))));
    const dist = Math.max(0, tr.scrollWidth - inner.clientWidth);
    tr.style.transform = `translateX(${-p * dist}px)`;
    inner.querySelector(".pinbar i").style.width = (p * 100) + "%";
  });
}
function takeovers() {
  pinned();
  takes.forEach(t => {
    const r = t.getBoundingClientRect(), p = (innerHeight / 2 - r.top) / r.height, c = t.firstElementChild;
    const o = p <= 0 || p >= 1 ? 0 : Math.min(1, p / .22, (1 - p) / .22);
    c.style.opacity = o; c.style.visibility = o ? "visible" : "hidden"; c.classList.toggle("live", o > 0);
    c.style.setProperty("--k", o); c.style.setProperty("--p", Math.max(0, Math.min(1, p)));
  });
}
function frame() {
  ticking = false;
  takeovers();
  // full-screen cards hide the map, so the scroll spent on them doesn't count: measured this way the marker
  // stops when a card comes up and carries on from the same spot once it's gone
  const tr = takes.map(t => t.getBoundingClientRect());
  const eff = y => tr.reduce((s, r) => s - Math.max(0, Math.min(r.height, y - r.top)), y);
  const raw = innerHeight * (innerWidth <= 860 ? .62 : .5), mid = eff(raw);
  const rs = anchors.map(a => a.el.getBoundingClientRect());
  // two photos side by side share a row: give the left one the upper part of the row and the right one the lower,
  // so the icon has scroll to travel between them instead of crossing the gap in one frame
  const ys = rs.map((r, i) => {
    const prev = rs[i - 1], next = rs[i + 1], f =
      next && Math.abs(next.top - r.top) < 2 && next.left > r.left ? .25 :
      prev && Math.abs(prev.top - r.top) < 2 && prev.left < r.left ? .75 : .5;
    return eff(r.top + r.height * f);
  });
  // a chapter opener (or any overview section) on screen always shows its overview, even between two days
  const ovHere = overviews.find(o => { const r = o.getBoundingClientRect(); return r.top <= raw && r.bottom >= raw; });
  if (mid < ys[0] || mid > ys[ys.length - 1] || ovHere) {
    if (gliding) { gliding = false; here.setOpacity(0); hereMode = ""; }
    const ov = ovHere;
    if (ov && ov !== lastOv) { lastOv = ov; const b = ov.dataset.bounds.split(",").map(Number);
      map.flyToBounds([[b[0], b[1]], [b[2], b[3]]], { padding: [14, 14], duration: 1.8 }); label(ov); }
    return;
  }
  lastOv = null;
  let k = 0; while (k < ys.length - 2 && ys[k + 1] <= mid) k++;
  const t = Math.min(1, Math.max(0, (mid - ys[k]) / Math.max(1, ys[k + 1] - ys[k])));
  const e = anchors[k].e + t * (anchors[k + 1].e - anchors[k].e);
  // zoom: the nearer photo's own zoom, but pulled back far enough that the whole stretch of track to the next
  // photo fits on screen, so the map never has to race to keep up with the scroll
  const z = Math.min(anchors[t < .5 ? k : k + 1].z, fitZ(k));
  goalE = e;
  label(anchors[t < .5 ? k : k + 1].el);
  const p = atE(e);
  here.setOpacity(1); here.setLatLng(p.pos); setMode(p.mode);
  if (!gliding) { gliding = true; zoomTo(p.pos, z, 1.2); return; }     // arriving from an overview: one smooth move
  if (flying) return;                                                // mid-zoom: the map catches the marker when it lands
  if (Math.abs(map.getZoom() - z) >= .75) zoomTo(p.pos, z);           // less than a step is ignored: no breathing in and out
  else map.panTo(p.pos, { animate: false });
}

/* The icon is tied straight to the scroll: no easing, no catching up. Each scroll frame puts it at its place on the
   track and centres the map on it. Zoom changes are quick (Leaflet's own short zoom), and when one lands the map
   recentres on wherever the scroll has got to. */
let goalE = null;
function zoomTo(pos, z, dur) {
  flying = true;
  let done = false;
  const land = () => { if (done) return; done = true; flying = false; map.off("moveend", land);
    if (gliding && goalE != null) map.panTo(atE(goalE).pos, { animate: false }); };
  map.on("moveend", land);
  setTimeout(land, (dur || .35) * 1000 + 300);        // Leaflet doesn't always report the end of a zoom; never stay stuck
  if (dur) map.flyTo(pos, z, { duration: dur }); else map.setView(pos, z, { animate: true });
}
const fitCache = {};
addEventListener("resize", () => { for (const k in fitCache) delete fitCache[k]; });
function fitZ(k) {
  if (fitCache[k] != null) return fitCache[k];
  const a = anchors[k], b = anchors[k + 1], pts = [];
  for (let i = Math.floor(a.idx); i <= Math.min(TRACK.length - 1, Math.ceil(b.idx)); i++) pts.push([TRACK[i][0], TRACK[i][1]]);
  if (pts.length < 2) return (fitCache[k] = 18);
  const W = mapEl.clientWidth, H = mapEl.clientHeight;
  // fit the stretch into the middle of the map with room to spare (it's centred on the icon, not on the stretch)
  const z = map.getBoundsZoom(L.latLngBounds(pts), false, L.point(W * .55, H * .55));
  return (fitCache[k] = Math.floor(z * 2) / 2);
}
addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }, { passive: true });

frame();



/* ---------- music: the Songs tab in its own order, which is the order you heard them - one song per day ----------
   Two players take turns, so the outgoing song fades down while the next fades up over the same few seconds.
   `hook` is where each song starts, in seconds (guesses: set them to the bit you want people to hear first). */
const TRACKS = [
  { id: "FoNw72d8_Dc", hook: 0,  title: "TOM CAT — ふられ気分でRock'n Roll" },   // title card: from the top
  { id: "s0CvSIhF_tA", hook: 30, title: "Stan Rogers — Barrett's Privateers" },
  { id: "5ZDUEilS5M4", hook: 30, title: "Kurtis Blow — The Breaks" },
  { id: "hX1FKO8L47s", hook: 40, title: "Vida Grande — Organic Simplicity" },
  { id: "U6wul03abtk", hook: 30, title: "Martina Gebhardt — DDundDF" },
  { id: "-YP_I9C7i4o", hook: 45, title: "SixTONES — Strawberry Breakfast" },
  { id: "1hPwlcoayWE", hook: 30, title: "GPP — ATE!" },
  { id: "ZueM0DP8NAE", hook: 40, title: "Real Peace — Paradise" },
  { id: "DAD0aCb010w", hook: 40, title: "Laura Misch — Blue Dot" },
  { id: "i48Go0GXdi8", hook: 30, title: "Christopher Willits — Sun Body" },
  { id: "g4uOqJurpE8", hook: 30, title: "Nils Frahm & Anne Müller — Long Enough" },
  { id: "p5A_6TH-pb0", hook: 0,  title: "Jacques Loussier Trio — Italian Concerto, Allegro" },
  { id: "lXd5ZX56Aak", hook: 45, title: "Chiaki Fujita — I Want Your Love" },
  { id: "5AgDZcM8In8", hook: 40, title: "Paul Russell — Lil Boo Thang" },
  { id: "Wn8J_ED43ZM", hook: 30, title: "Jazz Liberatorz — Ease My Mind" },
  { id: "fw64fXeWe_8", hook: 20, title: "J Dilla — So Far to Go" },
  { id: "Ls4ZV_4L5MI", hook: 0,  title: "Joe Pass — Indian Summer" },
  { id: "Cqdv032mFbg", hook: 33, title: "細野晴臣 Haruomi Hosono — Sports Men" },
  { id: "WRHRmfY1g00", hook: 40, title: "Hiatus Kaiyote — The Lung" },
  { id: "U8QPh7iEor0", hook: 30, title: "The Bees — Got To Let Go" },
  { id: "Zi4rVzlm5ig", hook: 25, title: "The Human Beinz — Dance On Through" },
  { id: "Xbl7qYhpxUI", hook: 30, title: "The English Beat — Rotating Head" },
  { id: "P1uzK828bG4", hook: 40, title: "Frost — The Woods" },
  { id: "jJp3kVelU3c", hook: 58, title: "Phoenix — If I Ever Feel Better" },
  { id: "V1Lr-_AxeR8", hook: 45, title: "LE SSERAFIM — BOOMPALA" },
];
// the cover plays song 1; day N of the trip plays song N+1 (the last days keep the last song)
const trackFor = day => { if (!day) return 0; const n = Math.round((Date.UTC(2026, +day.slice(0, 2) - 1, +day.slice(3)) - Date.UTC(2026, 4, 24)) / 864e5); return Math.max(0, Math.min(TRACKS.length - 1, n + 1)); };
const chapterStart = ch => (DAYS.find(D => D.ch === +ch) || {}).d;
const XFADE = 4, MAXVOL = 70;                                   // crossfade length (s), music level (0-100)
let musicOn = false, curTrack = null, duck = 1, apiReady = false;
const decks = [0, 1].map(i => ({ el: "ytp" + i, p: null, ready: false, track: null, vol: 0, target: 0 }));
let live = 0;                                                   // the deck that should be heard
window.onYouTubeIframeAPIReady = () => {
  apiReady = true;
  decks.forEach((d, i) => {
    d.p = new YT.Player(d.el, { width: 200, height: 113, playerVars: { controls: 0, disablekb: 1, playsinline: 1, rel: 0, iv_load_policy: 3 },
      events: { onReady: () => { d.ready = true; d.p.setVolume(0); if (i === live && musicOn && curTrack != null) cue(curTrack); },
                onStateChange: e => { if (e.data === 1 && musicOn && i === live) np.style.display = "flex"; },
                onError: () => { if (i === live) document.getElementById("nptitle").textContent = "Track unavailable"; } } });
  });
};
function loadYT() { if (document.getElementById("ytapi")) return; const s = document.createElement("script"); s.id = "ytapi"; s.src = "https://www.youtube.com/iframe_api"; document.head.appendChild(s); }
function cue(k) {                                               // start k on the live deck at its hook and fade it up; fade the other down
  const d = decks[live], o = decks[1 - live];
  if (!d.ready) return;
  d.track = k; d.vol = 0; d.p.setVolume(0);
  d.p.loadVideoById({ videoId: TRACKS[k].id, startSeconds: TRACKS[k].hook });
  d.target = MAXVOL; o.target = 0;
  document.getElementById("ytbox").dataset.live = live;
}
function setTrack(k) {
  if (k === curTrack) return;
  curTrack = k;
  document.getElementById("nptitle").textContent = TRACKS[k].title;
  if (!musicOn) return;
  if (decks[live].track != null) live = 1 - live;                       // something is already playing: bring the next one in on the other deck
  cue(k);
}
let lastTick = performance.now();
setInterval(() => {                                             // both decks glide toward their targets; music ducks under bird calls
  const now = performance.now(), step = (now - lastTick) / 1000 * MAXVOL / XFADE; lastTick = now;
  decks.forEach(d => {
    if (!d.ready || d.track == null) return;
    d.vol += Math.sign(d.target - d.vol) * Math.min(step, Math.abs(d.target - d.vol));
    d.p.setVolume(Math.round(d.vol * duck));
    if (d.target === 0 && d.vol <= 0.5 && d.p.getPlayerState() === 1) d.p.pauseVideo();
  });
}, 50);
function musicOnOff(on) {
  musicOn = on;
  if (on) { loadYT(); if (decks[live].ready && curTrack != null) cue(curTrack); }
  else decks.forEach(d => { d.target = 0; d.vol = 0; d.track = null; if (d.ready) d.p.pauseVideo(); });
}

/* ---------- bird calls: with sound on, each call plays for a few seconds as its card passes the middle of the screen;
   the button plays it any time ---------- */
let birdsOn = false;
const CALL_SECONDS = 6, FADE = .6;
function playCall(card, manual) {
  const a = card.querySelector("audio"); if (!a || (!manual && card.dataset.heard)) return;
  card.dataset.heard = "1";
  document.querySelectorAll(".bird audio").forEach(o => { if (o !== a) o.pause(); });
  a.currentTime = 0; a.volume = 0;
  const len = manual ? 20 : CALL_SECONDS;
  a.play().then(() => {
    card.classList.add("hearing"); duck = .25;
    const t0 = performance.now();
    (function ramp(now) {
      const t = (now - t0) / 1000;
      if (a.paused || t >= len) { a.pause(); card.classList.remove("hearing"); duck = 1; return; }
      a.volume = Math.max(0, Math.min(1, t / FADE, (len - t) / FADE)) * .85;
      requestAnimationFrame(ramp);
    })(t0);
  }).catch(() => {});
}
const callIO = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { if (birdsOn) playCall(e.target); }
  else delete e.target.dataset.heard;                               // scroll away and back: it plays again
}), { rootMargin: "-40% 0px -40% 0px" });
document.querySelectorAll(".bird").forEach(b => {
  callIO.observe(b);
  b.querySelector(".call").onclick = () => { const a = b.querySelector("audio"); if (!a.paused) a.pause(); else playCall(b, true); };
});

/* ---------- sound popup ---------- */
const dlg = document.getElementById("sound"), np = document.querySelector(".np");
function setSound(on) {
  birdsOn = on; musicOnOff(on);
  if (on && curTrack == null) setTrack(0);                          // the title card starts with a song
  if (!on) document.querySelectorAll(".bird audio").forEach(a => a.pause());
  dlg.classList.remove("open");
  if (!on) np.style.display = "none";                          // shown later, when the first song actually starts
  document.getElementById("soundbtn").innerHTML = on ? "♪ Sound <b>on</b>" : "♪ Sound <b>off</b>";
}
document.getElementById("yes").onclick = () => setSound(true);
document.getElementById("no").onclick = () => setSound(false);
document.getElementById("soundbtn").onclick = () => dlg.classList.add("open");
// Mute keeps the player where it is; press again to pick up the same song
let muted = false;
np.querySelector("button").onclick = e => {
  muted = !muted; e.currentTarget.textContent = muted ? "Unmute" : "Mute";
  birdsOn = !muted; musicOnOff(!muted);
  if (muted) document.querySelectorAll(".bird audio").forEach(a => a.pause());
  np.classList.toggle("muted", muted);
  document.getElementById("soundbtn").innerHTML = muted ? "♪ Sound <b>off</b>" : "♪ Sound <b>on</b>";
};
addEventListener("keydown", e => { if (e.key === "Escape" && dlg.classList.contains("open")) setSound(false); });

const toTop = document.getElementById("totop");
toTop.onclick = () => scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
addEventListener("scroll", () => toTop.classList.toggle("show", scrollY > innerHeight * 1.2), { passive: true });
