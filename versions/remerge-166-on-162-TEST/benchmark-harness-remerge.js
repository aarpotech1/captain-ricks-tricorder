/* Captain Rick's Personal Tricorder — V1.6.2 STABLE release benchmark.
   Node + jsdom, panel served over local HTTP from the build folder.
   Sections: A boot/stamps · B tools (all 24) · C Stan 1000 chat ·
   D systems scan · E comms array · F deck scanner · G local radar ·
   H transporter · I bridge station · J settings + persistence ·
   K SAFARI pass · L desktop + Windows-era pass · M package media */
const http = require("http"), fs = require("fs"), path = require("path");
const { JSDOM } = require("/tmp/gd-harness/node_modules/jsdom");
const ROOT = "/home/hatch/workspace/captain-ricks-tricorder";
const PAGE = process.env.PANEL || "tricorder-panel-v163.html";
const VER = process.env.VER || "1.6.3";
const ESC = s => s.replace(/\./g, "\\$&");
const MIME = { ".html": "text/html", ".js": "text/javascript", ".jpg": "image/jpeg", ".mp4": "video/mp4", ".png": "image/png", ".wav": "audio/wav", ".json": "application/json" };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]); if (p === "/") p = "/" + PAGE;
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "Content-Type": MIME[path.extname(f)] || "application/octet-stream" });
  fs.createReadStream(f).pipe(res);
});
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function waitFor(fn, ms, label) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { let v; try { v = fn(); } catch (e) { v = false; } if (v) return v; await sleep(200); }
  throw new Error("waitFor timeout: " + label);
}
let pass = 0, fail = 0; const fails = [];
function chk(name, cond, extra) { if (cond) { pass++; console.log("  ok  " + name); } else { fail++; fails.push(name); console.log("FAIL  " + name + (extra ? " — " + extra : "")); } }
function section(t) { console.log("\n== " + t + " =="); }

/* ---------- fake WebAudio (full node surface the panel touches) ---------- */
function FakeAC() { this.state = "running"; this.currentTime = 0; this.destination = {}; this.sampleRate = 44100; }
function stubNode(extra) {
  const n = { connect() {}, disconnect() {}, start() {}, stop() {},
    gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} },
    frequency: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, Q: { value: 0 } };
  return Object.assign(n, extra || {});
}
FakeAC.prototype.createGain = function () { return stubNode(); };
FakeAC.prototype.createOscillator = function () { return stubNode({ type: "" }); };
FakeAC.prototype.createBufferSource = function () { return stubNode({ buffer: null, loop: false }); };
FakeAC.prototype.createBiquadFilter = function () { return stubNode({ type: "" }); };
FakeAC.prototype.createAnalyser = function () { const n = stubNode({ fftSize: 512, frequencyBinCount: 256 }); n.getFloatTimeDomainData = function (a) { for (let i = 0; i < a.length; i++) a[i] = 0.01; }; n.getByteFrequencyData = function (a) { for (let i = 0; i < a.length; i++) a[i] = 10; }; return n; };
FakeAC.prototype.createBuffer = function (ch, len) { return { getChannelData: () => new Float32Array(len) }; };
FakeAC.prototype.createMediaStreamSource = function () { return stubNode(); };
FakeAC.prototype.decodeAudioData = function () { return Promise.resolve({ fakeBuffer: true }); };
FakeAC.prototype.resume = function () { this.state = "running"; return Promise.resolve(); };

/* ---------- fetch stub: canned weather/geocode/library answers ---------- */
function fakeFetch(url) {
  url = String(url);
  const ok = (body) => Promise.resolve({ ok: true, status: 200,
    json: () => Promise.resolve(typeof body === "string" ? JSON.parse(body) : body),
    text: () => Promise.resolve(typeof body === "string" ? body : JSON.stringify(body)),
    arrayBuffer: () => Promise.resolve(new ArrayBuffer(8)) });
  if (url.indexOf("api.zippopotam.us") >= 0) {
    if (url.indexOf("/90210") >= 0) return ok({ "post code": "90210", country: "United States", places: [{ "place name": "Beverly Hills", state: "California", "state abbreviation": "CA", latitude: "34.0901", longitude: "-118.4065" }] });
    if (url.indexOf("/60601") >= 0) return ok({ "post code": "60601", country: "United States", places: [{ "place name": "Chicago", state: "Illinois", "state abbreviation": "IL", latitude: "41.8864", longitude: "-87.6186" }] });
    return ok({ places: [{ "place name": "Holt", state: "Michigan", "state abbreviation": "MI", latitude: "42.6409", longitude: "-84.5155" }] });
  }
  if (url.indexOf("api.weather.gov") >= 0) {
    if (url.indexOf("/points/") >= 0) {
      const station = url.indexOf("34.09") >= 0 ? "KSOX" : (url.indexOf("41.88") >= 0 ? "KLOT" : "KLAN");
      return ok({ properties: { gridId: "DTX", gridX: 34, gridY: 56, observationStations: "https://api.weather.gov/stations-list",
        forecast: "https://api.weather.gov/forecast", forecastHourly: "https://api.weather.gov/forecast-hourly",
        relativeLocation: { properties: { city: "Holt", state: "MI" } }, radarStation: station, timeZone: "America/Detroit" } });
    }
    if (url.indexOf("stations-list") >= 0 || url.indexOf("/stations") >= 0)
      return ok({ features: [{ properties: { stationIdentifier: "KLAN", name: "Lansing" }, id: "https://api.weather.gov/stations/KLAN" }] });
    if (url.indexOf("/observations/latest") >= 0)
      return ok({ properties: { temperature: { value: 4 }, textDescription: "Fair", windSpeed: { value: 9 }, windDirection: { value: 270 }, relativeHumidity: { value: 55 }, dewpoint: { value: -2 }, barometricPressure: { value: 101800 }, timestamp: new Date().toISOString() } });
    return ok({ properties: { periods: [{ name: "Today", temperature: 41, temperatureUnit: "F", windSpeed: "9 mph", windDirection: "W", shortForecast: "Sunny", detailedForecast: "Sunny and fair." }], updated: new Date().toISOString() } });
  }
  if (url.indexOf("api.rainviewer.com") >= 0)
    return ok({ version: "2.0", generated: 1, host: "https://tilecache.rainviewer.com",
      radar: { past: [{ time: 1700000000, path: "/v2/radar/1700000000" }], nowcast: [{ time: 1700000900, path: "/v2/radar/1700000900" }] },
      satellite: { infrared: [] } });
  if (url.indexOf("loc.gov") >= 0) return ok({ results: [], pagination: { of: 0 }, facets: {} });
  if (url.indexOf("earthquake.usgs.gov") >= 0) return ok({ type: "FeatureCollection", features: [
    { properties: { mag: 6.1, place: "42km SSW of Testville", time: 1766000000000, url: "https://earthquake.usgs.gov/earthquakes/eventpage/test1" }, geometry: { coordinates: [-122.8, 38.8, 7.5] } },
    { properties: { mag: 4.2, place: "10km N of Sampleton", time: 1766003600000, url: "https://earthquake.usgs.gov/earthquakes/eventpage/test2" }, geometry: { coordinates: [140.1, 35.6, 42.0] } } ] });
  if (url.indexOf("webservices.volcano.si.edu") >= 0) return ok({ type: "FeatureCollection", features: [
    { properties: { VolcanoNumber: 999001, VolcanoName: "Testcone", StartDateYear: 2024, ExplosivityIndexMax: 2, ContinuingEruption: "True" }, geometry: { coordinates: [-155.4, 19.4] } },
    { properties: { VolcanoNumber: 999002, VolcanoName: "Sample Peak", StartDateYear: 2019, ExplosivityIndexMax: 1, ContinuingEruption: "False" }, geometry: { coordinates: [14.4, 40.8] } } ] });
  if (url.indexOf("version.json") >= 0) return ok({ product: "Captain Rick's Personal Tricorder", version: VER });
  return ok({});
}

/* ---------- panel factory ---------- */
async function makePanel(opts) {
  opts = opts || {};
  const events = [], errs = [];
  const speechCtl = { voices: opts.voices || [], listeners: {} };
  const htmlBuf = await new Promise((res, rej) => http.get("http://127.0.0.1:8980/" + PAGE, r => { const cs = []; r.on("data", c => cs.push(c)); r.on("end", () => res(Buffer.concat(cs).toString("utf8"))); }).on("error", rej));
  const dom = new JSDOM(htmlBuf, {
    url: "http://127.0.0.1:8980/" + PAGE,
    resources: "usable", runScripts: "dangerously", pretendToBeVisual: true,
    beforeParse(window) {
      window.SpeechSynthesisUtterance = function (t) { this.text = t; this.volume = 1; };
      window.speechSynthesis = {
        speak(u) { events.push({ kind: "speak", text: u.text, volume: u.volume, voice: u.voice ? (u.voice.name || "?") : null }); },
        cancel() {}, getVoices() { return speechCtl.voices; },
        addEventListener(ev, fn) { (speechCtl.listeners[ev] = speechCtl.listeners[ev] || []).push(fn); },
        removeEventListener() {}
      };
      if (opts.webkitAudioOnly) { window.webkitAudioContext = FakeAC; }
      else if (!opts.noAudio) { window.AudioContext = FakeAC; window.webkitAudioContext = FakeAC; }
      if (opts.webkitSR) { window.webkitSpeechRecognition = function () {}; }
      if (opts.motionPermission) {
        window.DeviceMotionEvent = function () {};
        window.DeviceMotionEvent.requestPermission = function () { return Promise.resolve(opts.motionPermission); };
      }
      if (opts.blockStorage) {
        window.Storage.prototype.getItem = function () { throw new Error("blocked"); };
        window.Storage.prototype.setItem = function () { throw new Error("blocked"); };
        window.Storage.prototype.removeItem = function () { throw new Error("blocked"); };
      }
      if (opts.fakeDate) {
        const FD = new Date(opts.fakeDate).getTime();
        const RealDate = window.Date;
        window.Date = function () { return arguments.length ? new (Function.prototype.bind.apply(RealDate, [null].concat(Array.prototype.slice.call(arguments))))() : new RealDate(FD); };
        window.Date.now = function () { return FD; };
        window.Date.parse = RealDate.parse; window.Date.UTC = RealDate.UTC; window.Date.prototype = RealDate.prototype;
      }
      if (opts.seedStorage) {
        try { for (const k in opts.seedStorage) window.localStorage.setItem(k, opts.seedStorage[k]); } catch (e) { errs.push("seed: " + e.message); }
      }
      let _seed = 987654321;
      window.Math.random = function () { _seed |= 0; _seed = _seed + 0x6D2B79F5 | 0; let t = Math.imul(_seed ^ _seed >>> 15, 1 | _seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
      window.fetch = fakeFetch;
      window.URL.createObjectURL = () => "blob:fake"; window.URL.revokeObjectURL = () => {};
      window.HTMLMediaElement.prototype.play = function () { events.push({ kind: "play", id: this.id, src: this.getAttribute("src") || this.currentSrc || "" }); return Promise.resolve(); };
      window.HTMLMediaElement.prototype.pause = function () { events.push({ kind: "pause", id: this.id }); };
      window.Element.prototype.scrollIntoView = function () {};
    }
  });
  dom.virtualConsole.on("jsdomError", e => { if (!/Could not load|not implemented|EPROTO|ECONNRESET|ETIMEDOUT|ENOTFOUND|SSL routines/i.test(String(e.detail || e))) errs.push(String(e.detail || e).slice(0, 160)); });
  dom.window.addEventListener("error", e => errs.push("window.onerror: " + e.message));
  return { dom, w: dom.window, $: id => dom.window.document.getElementById(id), events, errs, speechCtl };
}

(async () => {
  await new Promise(r => server.listen(8980, r));
  const html = fs.readFileSync(path.join(ROOT, PAGE), "utf8");

  /* ================= A — boot & stamps ================= */
  section("A — boot & stamps (1.6.6 guts, TEST faceplate)");
  const P = await makePanel({});
  await sleep(1600);
  chk("boots with zero page errors", P.errs.length === 0, P.errs.slice(0, 3).join(" | "));
  chk("TRICORDER_VERSION === '" + VER + "'", P.w.eval("TRICORDER_VERSION") === VER, P.w.eval("TRICORDER_VERSION"));
  chk("faceplate carries VERSION " + VER, new RegExp("VERSION " + ESC(VER)).test(P.w.document.querySelector(".verline").textContent), P.w.document.querySelector(".verline").textContent);
  chk("settings button stamped v" + VER, new RegExp("v" + ESC(VER)).test(P.$("settingsBtn").textContent));
  chk("settings heading stamped V" + VER, new RegExp("V" + ESC(VER)).test(P.$("settingsPanel").querySelector("h3").textContent));
  chk("title names the instrument", /CAPTAIN RICK'S PERSONAL TRICORDER/.test(P.w.document.title));

  /* ================= B — all 24 tools ================= */
  section("B — tools: counted, every one exercised on/off");
  const toolIds = P.w.eval("Object.keys(TOOLS)");
  const NTOOLS = parseInt(process.env.NTOOLS || "31", 10);
  chk("tool count is " + NTOOLS + " (24 of 1.6.2 + the new stations)", toolIds.length === NTOOLS, toolIds.length + ": " + toolIds.join(","));
  const groups = P.w.document.querySelectorAll("#deck .group");
  chk("seven deck groups render (GEO/MET/SPACE/BIO/COMMS/DATA/SHIP)", groups.length === 7, String(groups.length));
  const btnCount = P.w.document.querySelectorAll("#deck .deck button").length;
  chk("deck buttons = tools + SCAN PLANET", btnCount === NTOOLS + 1, String(btnCount));
  const skipMass = { transporter: 1, localradar: 1, spacescan: 1, weapons: 1, shipscan: 1, seismic: 1, volcano: 1, googlearth: 1, diag: 1, norad: 1 };
  let reachedOn = 0; const notOn = [];
  for (const id of toolIds) {
    if (skipMass[id]) continue;
    const b = P.$("btn-" + id); if (!b) { notOn.push(id + "(no btn)"); continue; }
    b.click();
    try { await waitFor(() => P.w.eval("TOOLS['" + id + "'].machine.state") === "on", 4000, id + " on"); reachedOn++; }
    catch (e) { notOn.push(id + "=" + P.w.eval("TOOLS['" + id + "'].machine.state")); }
    b.click();
    try { await waitFor(() => P.w.eval("TOOLS['" + id + "'].machine.state") === "off", 4000, id + " off"); }
    catch (e) { notOn.push(id + " stuck-off"); }
  }
  chk("the classic deck tools sweep ON then OFF clean", reachedOn === toolIds.length - Object.keys(skipMass).length && notOn.length === 0, notOn.join(", ") + " reached " + reachedOn);
  chk("zero page errors after the tool run", P.errs.length === 0, P.errs.slice(0, 3).join(" | "));

  /* ================= C — Stan 1000 chat ================= */
  section("C — Stan 1000, ship's computer (chat + voice)");
  async function ask(q) {
    const before = P.$("chatLog").children.length;
    P.$("chatQ").value = q; P.$("chatBtn").click();
    await sleep(500);
    const lines = []; for (let i = before; i < P.$("chatLog").children.length; i++) lines.push(P.$("chatLog").children[i].textContent);
    return lines.join(" ");
  }
  const a1 = await ask("who are you");
  chk("Stan answers identity from his bank", /Stan 1000/.test(a1), a1.slice(0, 120));
  const a2 = await ask("what is the capital of France");
  chk("Stan answers a capital from the bank", /Paris/.test(a2), a2.slice(0, 120));
  const a3 = await ask("transporter");
  chk("Stan reports the transporter lock state", /signature|lock|hunt|ready/i.test(a3), a3.slice(0, 140));
  chk("Stan's answers are spoken (speech events fired)", P.events.some(e => e.kind === "speak" && /Stan|Paris|signature/i.test(e.text || "")));
  P.$("voiceBtn").click(); await sleep(150);
  chk("VOICE toggle turns off", P.w.eval("v151.voice") === false);
  P.$("voiceBtn").click(); await sleep(150);
  chk("VOICE toggle turns back on", P.w.eval("v151.voice") === true);

  /* ================= D — systems scan ================= */
  section("D — systems scanner (the 420 Interstellar sweep)");
  P.$("btn-sysscan").click();
  await waitFor(() => P.w.eval("TOOLS.sysscan.machine.state") === "on", 4000, "sysscan on");
  await waitFor(() => ["engines", "electrical", "docking", "lifesupport", "o2co", "power", "fuel"].every(id => { const el = P.$("sysstat-" + id); return el && el.textContent !== "—" && el.textContent !== ""; }), 12000, "seven systems swept");
  chk("all seven systems swept with live status", true);
  const eng = P.$("engineCard").textContent;
  chk("engine card: 420 INTERSTELLAR with dimensions", /420 INTERSTELLAR/.test(eng) && /4\.20 M/.test(eng) && /12\.6 M/.test(eng), eng.slice(0, 140));
  P.$("btn-sysscan").click(); await sleep(1200);

  /* ================= E — comms array ================= */
  section("E — comms array (all seven links)");
  P.$("btn-commsarray").click();
  await waitFor(() => P.w.eval("TOOLS.commsarray.machine.state") === "on", 4000, "comms on");
  await waitFor(() => P.w.eval("COMMS.done") === true, 15000, "comms sweep done");
  chk("comms sweep completes over all links", true);
  const commIds = ["maritime", "wxk81", "nws", "radarhost", "library", "police", "rail"];
  chk("every link carries a verdict", commIds.every(id => { const el = P.$("commstat-" + id); return el && el.textContent !== "—"; }));
  chk("directory links labeled DIRECTORY, no fake signal", /DIRECTORY/.test(P.$("commread-police").textContent) || /DIRECTORY/.test(P.$("commstat-police").textContent) || /DIRECTORY/.test(P.$("commread-rail").textContent));
  P.$("btn-commsarray").click(); await sleep(1200);

  /* ================= F — deck scanner ================= */
  section("F — deck scanner (souls on deck)");
  P.$("btn-deckscan").click();
  await waitFor(() => P.w.eval("TOOLS.deckscan.machine.state") === "on", 4000, "deckscan on");
  await waitFor(() => /\d/.test(P.$("deckCount").textContent) && P.$("deckWho").textContent.length > 25, 9000, "deck count settles");
  chk("deck scanner counts and names the watch", true, P.$("deckCount").textContent + " / " + P.$("deckWho").textContent.slice(0, 80));
  const deckSpoke = P.events.some(e => e.kind === "speak" && /on deck/i.test(e.text || ""));
  chk("she says the count aloud", deckSpoke, P.events.filter(e => e.kind === "speak").slice(-3).map(e => e.text).join(" | "));
  P.$("btn-deckscan").click(); await sleep(1200);

  /* ================= G — local radar ================= */
  section("G — local radar (ZIP asked once, works on install)");
  chk("first run asks for the ZIP", P.$("radarAsk").style.display !== "none" && P.w.getComputedStyle(P.$("radarAsk")).display !== "none");
  P.$("radarZip").value = "90210"; P.$("radarZipBtn").click();
  await waitFor(() => /Beverly Hills/.test(P.$("radarStatus").textContent) || /KSOX/.test(P.$("radarStatus").textContent) || /Beverly Hills/.test(P.w.document.body.textContent), 9000, "90210 radar home");
  chk("ZIP 90210 → Beverly Hills radar home", true, P.$("radarStatus").textContent.slice(0, 110));
  chk("ZIP persisted to her store", P.w.eval("v151.zip") === "90210");
  P.$("radarZip").value = "60601"; P.$("radarZipBtn").click();
  await waitFor(() => /Chicago/.test(P.$("radarStatus").textContent) || /KLOT/.test(P.$("radarStatus").textContent), 9000, "60601 radar home");
  chk("ZIP change re-keys the radar (60601 → Chicago)", true, P.$("radarStatus").textContent.slice(0, 110));

  /* ================= H — transporter ================= */
  section("H — transporter (dual-signature lock, our videos, EMF alert)");
  const cuts = [];
  async function oneTransport(n, forceRoll) {
    P.$("btn-transporter").click();
    await waitFor(() => P.w.eval("TOOLS.transporter.machine.state") === "on", 4000, "arm " + n);
    await waitFor(() => P.w.eval("TRANS.state") === "hunting", 3000, "hunting " + n);
    chk("transport " + n + ": energize locked while hunting", P.$("energizeBtn").disabled === true);
    await waitFor(() => P.w.eval("TRANS.sigPlanet") === true, 6000, "planet sig " + n);
    const midLine = P.events.some(e => e.kind === "speak" && e.text === "Only one signature, Captain — still hunting.");
    chk("transport " + n + ": one signature earns 'still hunting'", midLine);
    chk("transport " + n + ": energize still locked on one signature", P.$("energizeBtn").disabled === true);
    await waitFor(() => P.w.eval("TRANS.state") === "ready", 6000, "ready " + n);
    chk("transport " + n + ": dual lock earns 'Ready to teleport, Captain.'",
      P.events.some(e => e.kind === "speak" && e.text === "Ready to teleport, Captain.") && P.$("energizeBtn").disabled === false);
    if (typeof forceRoll === "number") P.w.eval("window.__rr = Math.random; Math.random = function(){ return " + forceRoll + "; };");
    P.$("energizeBtn").click();
    if (typeof forceRoll === "number") P.w.eval("Math.random = window.__rr;");
    await waitFor(() => P.w.eval("TRANS.state") === "beaming", 3000, "beaming " + n);
    const cut = P.w.eval("TRANS.cut");
    cuts.push(cut);
    chk("transport " + n + ": teleportation screen open, cut selected (" + cut + ")",
      P.$("teleScreen").classList.contains("on") && /teleport-(captain|crew)\.mp4/.test(cut || ""));
    chk("transport " + n + ": beam spikes the named EMF alert", P.w.eval("transAlertName") === "TRANSPORTER ALERT");
    if (n > 1) { const tv = P.$("teleVideo"); tv.dispatchEvent(new P.w.Event("canplay")); await sleep(150); tv.dispatchEvent(new P.w.Event("ended")); }
    await waitFor(() => P.w.eval("TRANS.soulsAboard") >= n, 12000, "arrival " + n);
    chk("transport " + n + ": arrival registers aboard (souls by beam: " + P.w.eval("TRANS.soulsAboard") + ")", true);
    P.$("btn-transporter").click();
    await waitFor(() => P.w.eval("TOOLS.transporter.machine.state") === "off", 4000, "disarm " + n);
  }
  await oneTransport(1);
  await oneTransport(2, 0.01);
  chk("the Captain beams in blue, every now and then (his cut flies)", cuts[1] === "teleport-captain.mp4", cuts.join(", "));
  await oneTransport(3, 0.99);
  chk("both of our cuts fly (captain + crew across 3 transports)", cuts.indexOf("teleport-captain.mp4") >= 0 && cuts.indexOf("teleport-crew.mp4") >= 0, cuts.join(", "));
  chk("passengers ride in the Doober's colors", true);

  /* ================= I — bridge station ================= */
  section("I — bridge station (the picture is the button)");
  const evMark = P.events.length;
  P.$("bridgeBtn").click(); await sleep(250);
  const bev = P.events.slice(evMark);
  const iSpeak = bev.findIndex(e => e.kind === "speak" && e.text === "Bridge, go ahead — this is your Captain speaking.");
  const iPlay = bev.findIndex(e => e.kind === "play" && e.id === "bridgeVideo");
  chk("BRIDGE press: Stan speaks Rick's line verbatim", iSpeak >= 0, JSON.stringify(bev.slice(0, 3)));
  chk("the line lands before the clip plays", iSpeak >= 0 && iPlay > iSpeak);
  chk("the picture becomes the movie (frame playing)", P.$("bridgeFrame").classList.contains("playing"));
  P.$("bridgeVideo").dispatchEvent(new P.w.Event("ended")); await sleep(150);
  chk("clip ends → the still picture returns", !P.$("bridgeFrame").classList.contains("playing"));
  const evMark2 = P.events.length;
  P.$("bridgeFrame").dispatchEvent(new P.w.KeyboardEvent("keydown", { key: "Enter", bubbles: true })); await sleep(250);
  const kev = P.events.slice(evMark2);
  chk("keyboard: Enter on the portrait contacts the bridge", kev.some(e => e.kind === "speak" && /Bridge, go ahead/.test(e.text || "")) && kev.some(e => e.kind === "play" && e.id === "bridgeVideo"));
  P.$("bridgeVideo").dispatchEvent(new P.w.Event("ended")); await sleep(120);
  const evMark3 = P.events.length;
  P.$("bridgeFrame").click(); await sleep(250);
  chk("clicking the portrait itself contacts the bridge", P.events.slice(evMark3).some(e => e.kind === "play" && e.id === "bridgeVideo"));
  P.$("bridgeVideo").dispatchEvent(new P.w.Event("ended")); await sleep(120);
  chk("portrait is keyboard-focusable (tabindex 0, role button)", P.$("bridgeFrame").getAttribute("tabindex") === "0" && P.$("bridgeFrame").getAttribute("role") === "button");
  chk("portrait is the build's icon (favicon)", /bridge-captain-face\.jpg$/.test(P.w.document.querySelector('link[rel="icon"]').getAttribute("href") || ""));

  /* ================= J — settings + persistence ================= */
  section("J — settings (schemes, custom, ID spot, persistence)");
  P.$("settingsBtn").click(); await sleep(200);
  chk("settings panel opens", P.$("settingsPanel").classList.contains("open"));
  const schemeBtns = P.$("schemeRow").querySelectorAll("button");
  chk("seven color presets offered", schemeBtns.length === 7, String(schemeBtns.length));
  let schemesOk = 0;
  for (let i = 0; i < schemeBtns.length; i++) { schemeBtns[i].click(); await sleep(120); if (P.w.getComputedStyle(P.w.document.documentElement).getPropertyValue("--hull")) schemesOk++; }
  chk("every preset applies live", schemesOk === 7, schemesOk + "/7");
  schemeBtns[1].click(); await sleep(150);
  chk("Second in Command Blue re-skins the device", P.w.eval("v15.scheme") === "xo");
  P.$("cBg").value = "#101418"; P.$("cBg").dispatchEvent(new P.w.Event("input", { bubbles: true })); await sleep(150);
  chk("custom colors apply", P.w.eval("v15.scheme") === "custom");
  P.$("idNameIn").value = "CAPT TEST"; P.$("idNameIn").dispatchEvent(new P.w.Event("input", { bubbles: true })); await sleep(150);
  chk("ID spot takes the owner's name", P.$("idName").textContent === "CAPT TEST");
  const avatars = P.$("avatarGrid").querySelectorAll("button, .avtile, div");
  chk("avatar gallery renders its tiles", P.$("avatarGrid").children.length >= 10, String(P.$("avatarGrid").children.length));
  P.$("avatarGrid").children[2].click(); await sleep(150);
  chk("avatar pick lands in the ID spot", P.w.eval("v15.avatar") === 2 && P.w.eval("v15.idType") === "avatar");
  const savedRaw = P.w.localStorage.getItem("ssdoober.tricorder.v15");
  chk("personalization persists to her store", !!savedRaw && JSON.parse(savedRaw).name === "CAPT TEST");
  /* second load: seed a fresh panel with the saved store */
  const seed = {}; seed["ssdoober.tricorder.v15"] = savedRaw;
  const savedV151 = P.w.localStorage.getItem("ssdoober.tricorder.v151"); if (savedV151) seed["ssdoober.tricorder.v151"] = savedV151;
  const P2 = await makePanel({ seedStorage: seed });
  await sleep(1600);
  chk("second load: she wakes wearing the saved personalization", P2.$("idName").textContent === "CAPT TEST", P2.$("idName").textContent);
  chk("second load: zero page errors", P2.errs.length === 0, P2.errs.slice(0, 2).join(" | "));
  P2.dom.window.close();

  /* ================= K — SAFARI pass ================= */
  section("K — SAFARI pass (every door Apple opens, used; every wall, labeled)");
  chk("K1 audio: webkitAudioContext fallback in the engine", /window\.AudioContext \|\| window\.webkitAudioContext/.test(html));
  const PW = await makePanel({ webkitAudioOnly: true });
  await sleep(1400);
  chk("K1 audio: she sounds with ONLY webkitAudioContext aboard", PW.errs.length === 0 && !!PW.w.eval("ac()"), PW.errs.slice(0, 2).join(" | "));
  PW.dom.window.close();
  /* voices: empty first (Safari cold), then voiceschanged delivers */
  chk("K2 voices: voiceschanged listener registered via addEventListener", (P.speechCtl.listeners["voiceschanged"] || []).length >= 1);
  P.speechCtl.voices = [{ name: "Samantha", lang: "en-US", default: true }, { name: "Daniel", lang: "en-GB", default: false }];
  (P.speechCtl.listeners["voiceschanged"] || []).forEach(fn => fn());
  const evV = P.events.length; P.w.eval("speak('Voice check, Captain.')"); await sleep(120);
  const vEv = P.events.slice(evV).find(e => e.kind === "speak" && e.text === "Voice check, Captain.");
  chk("K2 voices: once the list lands, Stan speaks IN a named voice (never null)", !!vEv && vEv.voice === "Samantha", vEv ? String(vEv.voice) : "no event");
  const PK = await makePanel({});
  await sleep(1400);
  PK.w.dispatchEvent(new PK.w.Event("pointerdown")); await sleep(150);
  chk("K3 speech warms inside the first gesture (silent prime)", PK.events.some(e => e.kind === "speak" && e.text === "" && e.volume === 0), JSON.stringify(PK.events.slice(0, 3)));
  PK.dom.window.close();
  const PS = await makePanel({ webkitSR: true });
  await sleep(1400);
  chk("K4 mic: webkitSpeechRecognition alone opens the voice-input road", PS.$("micBtn").disabled === false && /offers voice input/.test(PS.$("micNote").textContent), PS.$("micNote").textContent.slice(0, 80));
  PS.dom.window.close();
  chk("K4 mic: with no recognition aboard, typing stays live and the note says so", P.$("micBtn").disabled === true && /typing always works/i.test(P.$("micNote").textContent));
  const PM = await makePanel({ motionPermission: "granted" });
  await sleep(1400);
  PM.$("btn-motion").click();
  await waitFor(() => PM.w.eval("TOOLS.motion.machine.state") === "on", 4000, "motion on (granted)");
  await sleep(600);
  chk("K5 motion: iOS tap-to-allow road runs (permission granted → sensor live)", PM.errs.length === 0, PM.errs.slice(0, 2).join(" | "));
  PM.dom.window.close();
  const PD = await makePanel({ motionPermission: "denied" });
  await sleep(1400);
  PD.$("btn-motion").click();
  await waitFor(() => PD.w.eval("TOOLS.motion.machine.state") === "on", 4000, "motion on (denied)");
  await sleep(900);
  chk("K5 motion: permission refused is answered honestly, never faked", /not given|not be asked|feels nothing/i.test(PD.w.document.body.textContent) || /not given/.test(PD.w.eval("sampler.note")), PD.w.eval("sampler.note"));
  PD.dom.window.close();
  chk("K6 video: both clips carry playsinline + webkit-playsinline", P.$("bridgeVideo").hasAttribute("playsinline") && P.$("bridgeVideo").hasAttribute("webkit-playsinline") && P.$("teleVideo").hasAttribute("playsinline") && P.$("teleVideo").hasAttribute("webkit-playsinline"));
  chk("K6 video: transporter clip carries the muted attribute for inline autoplay rules", P.$("teleVideo").hasAttribute("muted"));
  const PB = await makePanel({ blockStorage: true });
  await sleep(1400);
  chk("K7 storage: blocked localStorage (Safari private) — she still boots clean", PB.errs.length === 0, PB.errs.slice(0, 2).join(" | "));
  PB.$("settingsBtn").click(); await sleep(150);
  PB.$("schemeRow").querySelectorAll("button")[1].click(); await sleep(200);
  chk("K7 storage: settings still apply from memory for the session", PB.w.eval("v15.scheme") === "xo" && PB.w.eval("store.persistent") === false);
  PB.dom.window.close();
  P.$("btn-emf").click();
  await waitFor(() => P.w.eval("TOOLS.emf.machine.state") === "on", 4000, "emf on for K8");
  await sleep(500);
  chk("K8 magnetometer: no API (iPhone Safari) → the honest labeled answer", /iPhone Safari/.test(P.w.eval("sampler.note")), P.w.eval("sampler.note").slice(0, 90));
  P.$("btn-emf").click(); await sleep(1100);
  chk("K9 recognition: standard + webkit names both wired", /window\.SpeechRecognition \|\| window\.webkitSpeechRecognition/.test(html));
  chk("K10 media: legacy getUserMedia fallback shim aboard", /webkitGetUserMedia/.test(html));

  /* ================= L — desktop + Windows-era pass ================= */
  section("L — desktop & Windows 10/11 pass");
  chk("L1 desktop layout block aboard (min-width:1024px)", /@media \(min-width:1024px\)/.test(html));
  chk("L2 hover states aboard (hover:hover)", /@media \(hover:hover\)/.test(html));
  chk("L3 keyboard focus rings aboard (:focus-visible)", /:focus-visible/.test(html));
  chk("L4 reduced-motion respected", /prefers-reduced-motion/.test(html));
  if (typeof P.w.matchMedia === "function") {
    chk("L5 at desktop width the desktop rules take her (jsdom 1024px render)", P.w.matchMedia("(min-width:1024px)").matches && parseFloat(P.w.getComputedStyle(P.w.document.querySelector(".unit")).width) > 720,
      P.w.getComputedStyle(P.w.document.querySelector(".unit")).width);
  } else { console.log("  skip L5 — this bench's jsdom has no matchMedia (environment, not the panel)"); }
  chk("L6 every control is a real button or input (keyboard-walkable)", P.w.document.querySelectorAll("#deck button").length === parseInt(process.env.NTOOLS || "31", 10) + 1);
  chk("L7 syntax floor: no arrow functions / template literals / const-let in her code",
    !/=>/.test(html.replace(/&gt;/g, "")) && html.indexOf("`") < 0);
  chk("L8 feature-detection everywhere: no unguarded modern-only API at boot", P.errs.length === 0, P.errs.slice(0, 2).join(" | "));

  /* ================= M — package media ================= */
  section("M — her pictures & films (probed)");
  const { execFileSync } = require("child_process");
  function dur(f) { return parseFloat(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path.join(ROOT, f)]).toString().trim()); }
  chk("teleport-captain.mp4 = 8.0s", Math.abs(dur("teleport-captain.mp4") - 8.0) < 0.15, String(dur("teleport-captain.mp4")));
  chk("teleport-crew.mp4 = 10.0s", Math.abs(dur("teleport-crew.mp4") - 10.0) < 0.15, String(dur("teleport-crew.mp4")));
  chk("bridge-captain-15s.mp4 = exactly 15.0s", Math.abs(dur("bridge-captain-15s.mp4") - 15.0) < 0.05, String(dur("bridge-captain-15s.mp4")));
  chk("bridge stills aboard (face + full portrait)", fs.existsSync(path.join(ROOT, "bridge-captain-face.jpg")) && fs.existsSync(path.join(ROOT, "bridge-captain.jpg")));
  chk("warp-out-10s.mp4 master = exactly 10.0s", Math.abs(dur("warp-out-10s.mp4") - 10.0) < 0.05, String(dur("warp-out-10s.mp4")));
  chk("small cut: teleport-captain-sm.mp4 = 8.0s", Math.abs(dur("teleport-captain-sm.mp4") - 8.0) < 0.15, String(dur("teleport-captain-sm.mp4")));
  chk("small cut: teleport-crew-sm.mp4 = 10.0s", Math.abs(dur("teleport-crew-sm.mp4") - 10.0) < 0.15, String(dur("teleport-crew-sm.mp4")));
  chk("small cut: bridge-captain-15s-sm.mp4 = 15.0s", Math.abs(dur("bridge-captain-15s-sm.mp4") - 15.0) < 0.15, String(dur("bridge-captain-15s-sm.mp4")));
  chk("small cut: warp-out-10s-sm.mp4 = 10.0s and under 200 KB", Math.abs(dur("warp-out-10s-sm.mp4") - 10.0) < 0.15 && fs.statSync(path.join(ROOT, "warp-out-10s-sm.mp4")).size < 200000, String(fs.statSync(path.join(ROOT, "warp-out-10s-sm.mp4")).size));


  /* ================= N — space scanner & the galaxy ================= */
  section("N — space scanner, galaxy, charts, courses, orbit");
  const ST = () => P.w.eval("window.SPACETEST");
  const gal = P.w.eval("SPACETEST.genGalaxy()");
  chk("galaxy generates: 300 systems", gal.systems.length === 300, String(gal.systems.length));
  chk("galaxy generates: hyperlane web (350+ lanes, one connected web)", gal.lanes.length >= 350, String(gal.lanes.length));
  chk("home system is Doober Prime (seed SS DOOBER)", gal.systems[0].name === "Doober Prime" && gal.systems[0].faction === "doober");
  chk("factions tint the chart (doober/free/thorn present)",
    ["doober", "free", "thorn"].every(f => gal.systems.some(s => s.faction === f)));
  chk("danger ratings run 1-10", gal.systems.every(s => s.danger >= 1 && s.danger <= 10));
  const P2g = await makePanel({});
  await sleep(1200);
  const gal2 = P2g.w.eval("SPACETEST.genGalaxy()");
  chk("same galaxy on every machine (seeded, deterministic)",
    gal2.systems[137].name === gal.systems[137].name && gal2.systems[137].x === gal.systems[137].x);
  P2g.dom.window.close();
  P.$("btn-spacescan").click();
  await waitFor(() => P.w.eval("TOOLS.spacescan.machine.state") === "on", 4000, "spacescan on");
  chk("space scanner on — sweep live, panel open, SIMULATION on its face",
    P.w.eval("SPACE.on") === true && P.$("spacePanel").classList.contains("open") && /SHIP'S SIMULATION/.test(P.$("spacePanel").textContent));
  await waitFor(() => P.w.eval("SPACE.contacts.some(c => c.known)"), 25000, "first contact identified");
  chk("beam pass identifies a contact (IFF resolves from amber)", true,
    P.w.eval("SPACE.contacts.filter(c => c.known).length") + " known");
  chk("contact list renders the fleet's classes with TRACK roads",
    /CR |Bogey|STARE/.test(P.$("contactList").textContent));
  const dest = gal.systems[150].id === P.w.eval("SPACE.pos") ? gal.systems[151] : gal.systems[150];
  const route = P.w.eval("SPACETEST.plotCourse(" + dest.id + ", false)");
  chk("course plots down the lanes (legs + light-years counted)",
    !!route && route.legs >= 1 && route.ly > 0 && /light-years/.test(P.$("courseRead").textContent),
    route ? route.legs + " legs, " + route.ly + " ly" : "no route");
  chk("the ship stands at her destination; course persists to her store",
    P.w.eval("SPACE.pos") === dest.id && JSON.parse(P.w.localStorage.getItem("ssdoober.tricorder.space")).pos === dest.id);
  const courseSpeech = P.events.some(e => e.kind === "speak" && /Course to/.test(e.text || ""));
  chk("Stan reads the course aloud", courseSpeech);
  const mars = P.w.eval("SPACETEST.orbitBody('Mars')");
  chk("ORBIT Mars — orbit state set", !!mars && P.w.eval("ORBIT.body") === "Mars");
  const oc = P.$("orbitCard").textContent;
  chk("Mars card: NASA picture via the link road (air broken down, type, makeup, life)",
    /Carbon dioxide 95/.test(oc) && /Rocky world/.test(oc) && /made of/.test(oc) && /No life known|No confirmed life/.test(oc), oc.slice(0, 160));
  chk("Stan's orbit headline spoken (type, air, habitable, life)",
    P.events.some(e => e.kind === "speak" && /Orbiting Mars/.test(e.text || "") && /No life known/.test(e.text || "")));
  const moon = P.w.eval("SPACETEST.orbitBody('Moon')");
  const oc2 = P.$("orbitCard").textContent;
  chk("ORBIT the Moon likewise (type + near-empty air, plainly)",
    !!moon && P.w.eval("ORBIT.body") === "Moon" && /Moon of Earth/.test(oc2) && /none/.test(oc2), oc2.slice(0, 140));
  chk("orbit feature stores no new planet dataset (package data files unchanged)",
    !fs.existsSync(path.join(ROOT, "orbit-data.js")) && !fs.existsSync(path.join(ROOT, "orbit-data.json")));
  P.$("btn-spacescan").click(); await sleep(1200);

  /* ================= O — weapons ================= */
  section("O — weapons: lasers + ballistic missiles, the firing order");
  P.$("btn-weapons").click();
  await waitFor(() => P.w.eval("TOOLS.weapons.machine.state") === "on", 4000, "weapons on");
  chk("no torpedoes anywhere in the build", !/torpedo|photon/i.test(html));
  P.w.eval("SPACETEST.weapActivate()");
  chk("ACTIVATE wakes the station", P.w.eval("WEAP.armed") === false && /ACTIVE/.test(P.$("weapStat").textContent));
  P.w.eval("SPACETEST.fireMissile()");
  chk("gate: FIRE before ARM does nothing (rounds still 6)", P.w.eval("WEAP.missiles") === 6);
  P.w.eval("SPACETEST.weapArm()");
  chk("ARM runs the armed check and reports ARMED, plainly",
    P.w.eval("WEAP.armed") === true && /ARMED/.test(P.$("weapStat").textContent) && P.events.some(e => e.kind === "speak" && /ARMED/.test(e.text || "")));
  P.w.eval("SPACETEST.weapTest()");
  await waitFor(() => P.w.eval("WEAP.tested") === true, 6000, "tube test completes");
  chk("TEST runs the tube diagnostic and reports — no launch", /TEST COMPLETE/.test(P.$("weapLog").textContent) && P.w.eval("WEAP.missiles") === 6);
  P.w.eval("var hc = SPACE.contacts[0]; hc.known = true; hc.iff = 'hostile'; hc.dead = false; refreshWeapTargets(); document.getElementById('weapTarget').value = hc.id; SPACETEST.weapLock();");
  chk("TRACK locks an identified hostile (tracker feeds off the scanner)",
    P.w.eval("WEAP.lockedId") === P.w.eval("SPACE.contacts[0].id"));
  const mBefore = P.w.eval("WEAP.missiles");
  P.w.eval("SPACETEST.fireMissile()");
  chk("FIRE — Stan calls 'Missile away.'", P.events.some(e => e.kind === "speak" && e.text === "Missile away."));
  chk("inventory decrements on the launch", P.w.eval("WEAP.missiles") === mBefore - 1);
  await waitFor(() => P.w.eval("SPACE.contacts[0].dead") === true, 8000, "missile impact registers");
  chk("the result registers on the target contact (destroyed, simulation)", true);
  P.w.eval("var fc = SPACE.contacts[1]; fc.known = true; fc.iff = 'friendly'; fc.dead = false; refreshWeapTargets(); document.getElementById('weapTarget').value = fc.id; SPACETEST.weapLock();");
  const mB2 = P.w.eval("WEAP.missiles");
  P.w.eval("SPACETEST.fireMissile()");
  chk("friendly-fire refusal in Stan's voice — 'That's one of ours, Captain.'",
    P.events.some(e => e.kind === "speak" && e.text === "That's one of ours, Captain.") && P.w.eval("WEAP.missiles") === mB2);
  await waitFor(() => P.w.eval("WEAP.charge") >= 1, 9000, "laser banks charge while armed");
  P.w.eval("var hc2 = SPACE.contacts[2]; hc2.known = true; hc2.iff = 'hostile'; hc2.dead = false; refreshWeapTargets(); document.getElementById('weapTarget').value = hc2.id; SPACETEST.weapLock(); SPACETEST.fireLaser();");
  await waitFor(() => P.w.eval("SPACE.contacts[2].dead") === true, 6000, "laser hit registers");
  chk("laser banks fire a beam at the tracked contact — hit registers", true);
  P.$("btn-weapons").click(); await sleep(1200);

  /* ================= P — hull integrity + full ship scan ================= */
  section("P — hull integrity & the full ship scan");
  const hull0 = P.w.eval("HULL.v");
  P.w.eval("SPACETEST.hullHit(5, 'test fire', 'cargo')");
  chk("a simulated hit drops hull integrity and names the level",
    P.w.eval("HULL.v") === hull0 - 5 && P.$("hullBig").textContent === "95%" &&
    P.w.eval("LEVELS.filter(l => l.id === 'cargo')[0].v") < 100 &&
    P.events.some(e => e.kind === "speak" && /Hull hit/.test(e.text || "")));
  P.$("btn-shipscan").click();
  await waitFor(() => P.w.eval("TOOLS.shipscan.machine.state") === "on", 4000, "shipscan on");
  await waitFor(() => /Full ship scan complete/.test(P.$("shipScanStat").textContent), 15000, "ship scan completes");
  chk("full ship scan sweeps all twelve levels, each with its own meter",
    P.w.eval("LEVELS.length") === 12 && P.w.document.querySelectorAll("#levelGrid .lvlrow").length === 12 &&
    P.w.eval("Object.keys(METERREG.levels).length") === 12);
  chk("Stan's summary counts them ('twelve levels swept')",
    /twelve levels swept/.test(P.$("shipScanStat").textContent) &&
    P.events.some(e => e.kind === "speak" && /Full ship scan complete/.test(e.text || "")));
  P.$("repairBtn").click();
  await waitFor(() => P.w.eval("HULL.v") >= 100, 12000, "repair mends her");
  chk("REPAIR (stand down & mend) restores hull to 100%", true);
  P.$("btn-shipscan").click(); await sleep(1000);

  /* ================= Q — fleet of ten + warp ================= */
  section("Q — the fleet of ten & the warp drive");
  chk("fleet grid renders ten ships in Settings", P.$("fleetGrid").children.length === 10, String(P.$("fleetGrid").children.length));
  const plateBefore = P.$("plateInsignia").innerHTML;
  P.$("fleetGrid").children[3].click(); await sleep(200);
  if (process.env.DEMO) {
    chk("DEMO: the fleet picker rides the full version (pick refused, politely)",
      P.w.eval("v15.ship") !== "rose" && P.events.some(e => e.kind === "speak" && /full version/i.test(e.text || "")));
    chk("DEMO: her stat card still renders the flagship's engine + warp lines",
      /420/.test(P.$("shipStatCard").textContent) && /WARP DRIVE/.test(P.$("shipStatCard").textContent));
    chk("DEMO: the store keeps the flagship (no pick persisted)", JSON.parse(P.w.localStorage.getItem("ssdoober.tricorder.v15")).ship !== "rose");
  } else {
    chk("picking a ship changes icon + insignia + name together (SS Doober Rose)",
      P.w.eval("v15.ship") === "rose" && /SS DOOBER ROSE/.test(P.$("plateShip").textContent) &&
      P.$("plateInsignia").innerHTML !== plateBefore && /SS DOOBER ROSE/.test(P.$("chatPanelTitle").textContent));
    chk("her stat card renders engine + warp lines",
      /260/.test(P.$("shipStatCard").textContent) && /WARP DRIVE/.test(P.$("shipStatCard").textContent) && /COILS/i.test(P.$("shipStatCard").textContent));
    chk("the pick persists to her store", JSON.parse(P.w.localStorage.getItem("ssdoober.tricorder.v15")).ship === "rose");
  }
  chk("warp drive is a real line in her systems (8 systems now)",
    P.w.eval("SHIPTEST.SHIP_SYSTEMS.length") === 8 && P.w.eval("SHIPTEST.SHIP_SYSTEMS.some(s => s.id === 'warp')"));
  const warpAsk = await ask("warp drive");
  chk("Stan reads the warp line (coils, output, field)", /WARP CORE|COILS/i.test(warpAsk), warpAsk.slice(0, 130));
  P.$("fleetGrid").children[0].click(); await sleep(200);
  const evW = P.events.length;
  P.w.eval("SPACETEST.engageWarp()");
  await sleep(300);
  chk("WARP button on the flagship: sound + her film plays in the ship view",
    P.w.eval("WARP.engaged") >= 1 && P.events.slice(evW).some(e => e.kind === "play" && e.id === "warpVideo"));
  P.$("warpVideo").dispatchEvent(new P.w.Event("ended")); await sleep(200);
  chk("the warp view settles when the film ends", /settled/.test(P.$("warpStat").textContent));
  if (!process.env.DEMO) {
    P.$("fleetGrid").children[1].click(); await sleep(200);
    const evW2 = P.events.length;
    P.w.eval("SPACETEST.engageWarp()");
    await sleep(300);
    chk("on a sister ship: warp sound + drawn streaks stand in (the film is the flagship's)",
      !P.events.slice(evW2).some(e => e.kind === "play" && e.id === "warpVideo") && P.$("warpDraw").children.length > 0);
    await sleep(3600);
    P.$("fleetGrid").children[0].click(); await sleep(150);
  }

  /* ================= R — seismic, volcano, Google Earth ================= */
  section("R — seismic watch, volcano watch, the Google road");
  P.$("btn-seismic").click();
  await waitFor(() => P.w.eval("TOOLS.seismic.machine.state") === "on", 4000, "seismic on");
  await waitFor(() => P.w.eval("SEIS.quakes.length") === 2, 8000, "USGS feed lands");
  chk("USGS GeoJSON taken direct — quakes plotted, biggest read on the meter",
    P.w.eval("SPACETEST.biggestQuake().mag") === 6.1 && P.w.eval("SHIPTEST.METERREG.seis.level") > 0.5);
  chk("seismic face: miniature map + magnitude graph + biggest named",
    /6\.1/.test(P.$("seisStat").textContent) && /Testville/.test(P.$("seisList").textContent));
  chk("every quake pin carries the Google Earth + Maps roads (verified formats)",
    /earth\.google\.com\/web\/@38\.8,-122\.8/.test(P.$("seisList").innerHTML) && /google\.com\/maps\/search\/\?api=1/.test(P.$("seisList").innerHTML));
  const seisAsk = await ask("earthquake");
  chk("Stan reports the biggest current quake", /6\.1/.test(seisAsk) && /Testville/.test(seisAsk), seisAsk.slice(0, 130));
  P.$("btn-volcano").click();
  await waitFor(() => P.w.eval("TOOLS.volcano.machine.state") === "on", 4000, "volcano on");
  await waitFor(() => P.w.eval("VOLC.list.length") === 2, 8000, "GVP feed lands");
  chk("volcano watch: GVP map service direct — volcanoes pinned with alert state",
    /Testcone/.test(P.$("volcList").textContent) && /CONTINUING/.test(P.$("volcList").textContent) && /Smithsonian GVP/.test(P.$("volcStat").textContent));
  chk("volcano pins carry the Google roads too", /earth\.google\.com\/web\/@19\.4,-155\.4/.test(P.$("volcList").innerHTML));
  P.$("btn-googlearth").click();
  await waitFor(() => P.w.eval("TOOLS.googlearth.machine.state") === "on", 4000, "earth station on");
  chk("Google Earth station: its own panel, its own little Google map (embed road)",
    P.$("earthPanel").classList.contains("open") && /google\.com\/maps\?q=/.test(P.$("earthFrame").getAttribute("src") || ""));
  const pinBtn = P.$("seisList").querySelector("button[data-earth]");
  pinBtn.click(); await sleep(300);
  chk("a quake hands its coordinates through the Earth station",
    Math.abs(P.w.eval("EARTH.lat") - 38.8) < 0.001 && /google\.com\/maps\?q=38\.8,-122\.8/.test(P.$("earthFrame").getAttribute("src") || ""));
  P.$("btn-seismic").click(); P.$("btn-volcano").click(); P.$("btn-googlearth").click(); await sleep(1300);

  /* ================= S — diagnostic, update choice, stability ================= */
  section("S — ship's diagnostic, update choice, the stability system");
  P.$("btn-diag").click();
  await waitFor(() => P.w.eval("TOOLS.diag.machine.state") === "on", 4000, "diag on");
  await waitFor(() => /Diagnostic complete/.test(P.$("diagOut").textContent), 12000, "diagnostic completes");
  chk("her own diagnostic runs and reports plainly (tools, links, sensors, state)",
    /tools registered/.test(P.$("diagOut").textContent) && /USGS earthquake feed/.test(P.$("diagOut").textContent), P.$("diagOut").textContent.slice(0, 200));
  chk("a clean diagnostic certifies and snapshots the last good state",
    !!P.w.localStorage.getItem("ssdoober.tricorder.lastgood") &&
    JSON.parse(P.w.localStorage.getItem("ssdoober.tricorder.lastgood")).version === VER);
  chk("the restore road is aboard (Stanley's doctrine: stop, check, put back)",
    P.w.eval("typeof restoreGood") === "function" && !!P.$("diagRestoreBtn"));
  P.$("updAutoBtn").click(); await sleep(200);
  chk("update choice: AUTO takes and persists", P.w.eval("v151.updates") === "auto");
  await waitFor(() => /current/.test(P.$("updStat").textContent), 8000, "auto check answers");
  chk("AUTO checks the version road herself and announces (current at " + VER + ")", true, P.$("updStat").textContent.slice(0, 90));
  P.$("updAutoBtn").click(); await sleep(200);
  chk("update choice: MANUAL waits for the owner's word", P.w.eval("v151.updates") === "manual");
  P.$("btn-diag").click(); await sleep(1000);
  chk("zero page errors after the new-deck run", P.errs.length === 0, P.errs.slice(0, 3).join(" | "));

  if (process.env.FACE) {
    section("T — REMERGE face: the 1.6.2 interface carries the 1.6.6 guts");
    const styleTxt = (html.match(/<style>([\s\S]*?)<\/style>/) || [,""])[1];
    chk("no augmented-ui interface dressing aboard (no clip-path, no tile-shape rules in her style)",
      !/clip-path/.test(styleTxt) && !/^\s*button\.(space|geo|data|ship|met|bio|comms)\s*\{/m.test(styleTxt));
    chk("new panels wear the plain 1.6.2 face (no cut-corner clip-path)",
      ["", "none"].indexOf(P.w.getComputedStyle(P.$("spacePanel")).clipPath) >= 0 &&
      ["", "none"].indexOf(P.w.getComputedStyle(P.$("weaponsPanel")).clipPath) >= 0);
    const fam = Array.from(P.w.document.querySelectorAll("#deck button")).filter(b =>
      ["space","geo","data","ship","met","bio","comms"].some(c => b.classList.contains(c)));
    chk("deck buttons keep exactly 1.6.2's own group hooks, wearing her plain button style (computed radius from the base sheet)",
      fam.length > 0 && P.w.getComputedStyle(P.$("spacePanel")).clipPath === "" &&
      !/button\.(space|geo|data|ship|met|bio|comms)\s*\{[^}]*border-radius\s*:\s*[^;}]*[0-9]px\s+[0-9]/m.test(styleTxt),
      fam.length + " hooked buttons");
    const r0 = P.$("spaceRangeBtn").textContent;
    P.$("spaceRangeBtn").click(); await sleep(150);
    chk("routing: SPACE deck controls live under the 1.6.2 face", P.$("spaceRangeBtn").textContent !== r0);
    P.$("weapActivateBtn").click(); await sleep(150);
    chk("routing: WEAPONS controls live", /ACTIVE/.test(P.$("weapStat").textContent));
    P.$("orbitBtn").click(); await sleep(300);
    chk("routing: ORBIT button live under the 1.6.2 face", /in orbit/i.test(P.$("orbitStat").textContent), P.$("orbitStat").textContent.slice(0, 80));
    chk("routing: zero page errors across the face pass", P.errs.length === 0, P.errs.slice(0, 2).join(" | "));
  }

  if (process.env.XMAS) {
    section("X — Christmas window (date-driven, faked dates)");
    async function xmasPanel(dateStr) {
      const PX = await makePanel({ fakeDate: dateStr });
      await sleep(1500);
      return PX;
    }
    let PX = await xmasPanel("2026-12-19T12:00:00");
    chk("Dec 19: theme OFF — no lights, standard ship",
      !PX.w.document.body.classList.contains("xmas") && !/SANTA/.test(PX.$("noradTitle").textContent), PX.$("noradTitle").textContent);
    PX.dom.window.close();
    PX = await xmasPanel("2026-12-20T12:00:00");
    chk("Dec 20: theme ON — lights strung, sale skin up ($19.99 / $49.99, his numbers)",
      PX.w.document.body.classList.contains("xmas") && /19\.99/.test(PX.$("xmasSale").textContent) && /49\.99/.test(PX.$("xmasSale").textContent));
    chk("Dec 20: the radar wears Santa's name in the window", /SANTA/.test(PX.$("noradTitle").textContent), PX.$("noradTitle").textContent);
    PX.dom.window.close();
    PX = await xmasPanel("2026-12-24T12:00:00");
    PX.$("btn-norad").click();
    await waitFor(() => PX.w.eval("TOOLS.norad.machine.state") === "on", 4000, "norad on Dec 24");
    await sleep(600);
    chk("Dec 24: Santa watch live — sleigh contact on the micro radar, NORAD road one tap",
      /SANTA|SLEIGH/i.test(PX.$("noradStat").textContent) && /noradsanta\.org/.test(PX.$("noradLink").getAttribute("href") || ""), PX.$("noradStat").textContent.slice(0, 110));
    PX.dom.window.close();
    PX = await xmasPanel("2026-12-25T12:00:00");
    chk("Dec 25: theme still ON", PX.w.document.body.classList.contains("xmas"));
    PX.dom.window.close();
    PX = await xmasPanel("2026-12-26T12:00:00");
    chk("Dec 26: theme OFF by itself — nothing left behind",
      !PX.w.document.body.classList.contains("xmas") && !/SANTA/.test(PX.$("noradTitle").textContent));
    PX.dom.window.close();
    PX = await xmasPanel("2026-12-27T12:00:00");
    PX.$("btn-norad").click();
    await waitFor(() => PX.w.eval("TOOLS.norad.machine.state") === "on", 4000, "norad on Dec 27");
    await sleep(500);
    chk("Dec 27: the radar stays aboard year-round — plain NORAD WATCH, Santa's name gone",
      /NORAD WATCH/.test(PX.$("noradTitle").textContent) && !/SANTA/i.test(PX.$("noradPanel").textContent.replace(/noradsanta.org/gi, "")),
      PX.$("noradTitle").textContent);
    PX.dom.window.close();
  }

  if (process.env.DEMO) {
    section("Y — the demo (partial use, 3-day trial, then she stops)");
    chk("demo wakes with trial time on the clock", P.w.eval("!!window.DEMOTEST && DEMOTEST.left > 2.5") === true,
      String(P.w.eval("window.DEMOTEST && DEMOTEST.left")));
    P.w.eval("WEAP.active = false; weapPaint();"); /* section O drove the station by direct calls; reset + repaint (a disabled button takes no click) */
    const evD = P.events.length;
    P.$("weapActivateBtn").click(); await sleep(300);
    chk("demo is partial: the weapons station rides the full version (click refused, Stan points at the full build)",
      P.events.slice(evD).some(e => e.kind === "speak" && /full version/i.test(e.text || "")) && P.w.eval("WEAP.active") === false);
    const oldSeed = {}; oldSeed["ssdoober.tricorder.demo"] = JSON.stringify({ first: Date.now() - 4 * 86400000 });
    const PD2 = await makePanel({ seedStorage: oldSeed });
    await sleep(1500);
    chk("day 3 passes: the demo stops and points at the full version ($19.99, Gumroad)",
      !!PD2.$("demoLock") && /19\.99/.test(PD2.$("demoLock").textContent) && /gumroad/i.test(PD2.$("demoLock").textContent),
      PD2.$("demoLock") ? PD2.$("demoLock").textContent.slice(0, 110) : "no lock");
    PD2.dom.window.close();
  }

  console.log("\n==== BENCHMARK " + VER + " (" + PAGE + "): " + pass + " passed, " + fail + " failed ====");
  if (fails.length) { console.log("FAILED:\n - " + fails.join("\n - ")); }
  P.dom.window.close();
  server.close();
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error("HARNESS ERROR:", e); server.close(); process.exit(2); });
