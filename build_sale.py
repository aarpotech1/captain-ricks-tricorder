#!/usr/bin/env python3
"""Sale build for Captain Rick's Personal Tricorder (AARPOTECH).

Rick's pricing, set 2026-12-23: FULL $19.99 (regularly $49.99).
DEMO: partial use + a 3-day trial, then it locks and points to the
full version. Sale route: eBay, Captain Rick's section, zip delivery.

This script builds, from the shipped master build in this folder:
  ~/workspace/your_files/captain-ricks-tricorder-full.zip
  ~/workspace/your_files/captain-ricks-tricorder-demo.zip

The FULL package is the master build as shipped (panel + server +
data + sounds + README + LICENSE) — the buyer receives the full
code, per the CODE RULE.

The DEMO is derived from the shipped panel by scripted, anchored
edits (every anchor must match or the build stops):
  * GEO + MET decks live; BIO, COMMS and DATA deck tools are
    visibly present but locked with a FULL VERSION note.
  * planet-data.js is NOT shipped (no NASA database in the demo);
    the panel already falls back to an empty index.
  * stanley-brain.js is replaced by stanley-brain-taste.js — a
    small taste of Stanley's bank (8 entries + 6 capitals),
    answered from a labeled taste panel. His full brain is not
    in the demo.
  * A 3-day trial clock: the first-launch date is kept in the
    demo's own local storage; from day 4 the demo locks to a buy
    screen naming the price and where to get the full build.
    The terms are printed on the demo's face. No dark patterns:
    the clock, the terms and the lock are all stated up front.

Run:  python3 build_sale.py
"""
import os
import re
import sys
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.expanduser("~/workspace/your_files")
PRICE = "$19.99"
REGULAR = "$49.99"
BUY_URL = "https://ebay.io/m/9rgzm8"  # AARPOTECH store on eBay (Rick's link)

FULL_FILES = [
    "tricorder-panel.html",
    "tricorder.py",
    "tricorder_scans.py",
    "planet_database.py",
    "planet_database.json",
    "planet-data.js",
    "stanley-brain.js",
    "build_data.py",
    "make_sounds.py",
    "build_sale.py",
    "README.txt",
    "BENCHMARK.txt",
    "BUILD-NOTES.txt",
    "LICENSE.txt",
]
SOUND_FILES = [
    "beep.wav", "chirp.wav", "lid_whir.wav", "radio_static.wav",
    "scan_warble.wav", "sweep_off.wav", "sweep_on.wav", "weed_sting.wav",
]

# ---------------------------------------------------------------- demo CSS
DEMO_CSS = """
  .demo-banner{margin:0 0 10px;padding:9px 11px;border:2px dashed var(--amber);border-radius:8px;
        color:var(--ink);font-size:12.5px;line-height:1.6;background:#141007}
  .demo-banner b{color:var(--amber);letter-spacing:.12em}
  .demo-banner .price{color:var(--phos)}
  button.demo-locked{opacity:.55}
  button.demo-locked .pill{color:#061208;background:var(--amber);border-color:var(--amber)}
  #trialLock{display:none;position:fixed;inset:0;background:rgba(4,5,8,.96);z-index:9999;
        align-items:center;justify-content:center;padding:16px}
  #trialLock.on{display:flex}
  #trialLock .lockcard{max-width:560px;background:linear-gradient(180deg,var(--hull2),var(--hull));
        border:2px solid var(--brass-dim);border-radius:14px;padding:22px 20px;text-align:center}
  #trialLock h2{color:var(--brass);letter-spacing:.15em;margin:6px 0 10px;font-size:20px}
  #trialLock p{font-size:13.5px;line-height:1.65;color:var(--ink)}
  #trialLock .peace{color:var(--brass);font-size:22px}
  #trialLock a{color:var(--console-blue);font-size:15px}
  #trialLock .fineprint{font-size:11.5px;color:var(--dim)}
"""

# ---------------------------------------------------------------- demo HTML
DEMO_BANNER = """
  <div class="demo-banner">
    <b>DEMO — PARTIAL USE.</b> The GEO and MET decks are live. The BIO, COMMS and DATA decks are in the FULL VERSION, and Stanley answers only a taste here.<br>
    <b>3-DAY TRIAL:</b> this demo runs for 3 days from its first launch on this device. When the trial ends it locks and points you to the full version. No tricks — those are the terms, printed here on the face.<br>
    <span id="trialLine">Trial status: checking the clock…</span><br>
    FULL VERSION: <span class="price"><b>$19.99</b></span> (regularly $49.99) — Captain Rick's Personal Tricorder, by AARPOTECH.
  </div>
"""

TASTE_PANEL = """
  <section class="panel open" id="tastePanel" style="display:block">
    <h3>ASK STANLEY — A TASTE (HIS FULL BRAIN IS IN THE FULL VERSION)</h3>
    <div style="font-size:11.5px;color:var(--dim);margin-bottom:6px">Stanley Do-Right answers a few questions from a small taste of his bank — try “capital of Michigan” or “what is pi”. His full brain, the NASA planet database and the National Library ride with the FULL VERSION.</div>
    <div class="rowflex">
      <input class="grow" id="tasteQ" type="text" placeholder="Ask Stanley (demo taste)">
      <button id="tasteBtn" style="text-align:center">ASK STANLEY</button>
    </div>
    <div class="stanans" id="tasteAnswer" style="display:none"></div>
  </section>
"""

TRIAL_LOCK_HTML = """
<div id="trialLock"><div class="lockcard">
  <div class="peace">&#9774;</div>
  <h2>DEMO TRIAL ENDED</h2>
  <p>This demo of <b>Captain Rick's Personal Tricorder</b> has run its 3 days — the terms were printed on her face from the first launch, and she kept them.</p>
  <p style="font-size:17px">FULL VERSION — <b style="color:var(--phos)">$19.99</b> (regularly $49.99)</p>
  <p>All five decks live — GEO &middot; MET &middot; BIO &middot; COMMS &middot; DATA — with the full NASA planet database, the National Library, and Stanley Do-Right's full brain. No trial clock. She is yours.</p>
  <p><a target="_blank" rel="noopener" href="https://ebay.io/m/9rgzm8">Get the full version at the AARPOTECH store on eBay</a><br>
  <span class="fineprint">Look for Captain Rick's Personal Tricorder in Captain Rick's section of the store.</span></p>
  <p class="fineprint">Captain Rick's Personal Tricorder, by AARPOTECH.</p>
</div></div>
"""

# ---------------------------------------------------------------- demo JS
DEMO_JS = """
<script>
"use strict";
/* === DEMO BUILD — partial use + 3-day trial. Terms are on the face. === */
var DEMO_LOCKED = { oxygen:1, lifesigns:1, weed:1, maritime:1, police:1, railroad:1, planets:1, library:1 };

/* TRIAL-CORE-BEGIN — the trial clock's pure core (tested headlessly) */
var TRIAL_DAYS = 3, TRIAL_DAY_MS = 86400000;
function trialInfo(firstStamp, now){
  if (firstStamp === null || firstStamp === undefined || isNaN(firstStamp))
    return { started:false, day:1, daysLeft:TRIAL_DAYS, expired:false };
  var elapsed = now - firstStamp; if (elapsed < 0) elapsed = 0;
  var daysUsed = Math.floor(elapsed / TRIAL_DAY_MS);
  return { started:true,
           day: Math.min(daysUsed + 1, TRIAL_DAYS),
           daysLeft: Math.max(0, TRIAL_DAYS - daysUsed),
           expired: daysUsed >= TRIAL_DAYS };
}
/* TRIAL-CORE-END */

var TRIAL_KEY = "captain-ricks-tricorder-demo-first-run-v1";
function trialRead(){
  var raw = null;
  try { raw = window.localStorage.getItem(TRIAL_KEY); } catch(e){}
  if (raw === null || raw === "" || isNaN(+raw)){
    var now = Date.now();
    try { window.localStorage.setItem(TRIAL_KEY, String(now)); } catch(e){}
    return trialInfo(now, now);
  }
  return trialInfo(+raw, Date.now());
}
function trialLock(){
  var lock = $("trialLock"); if (lock) lock.className = "on";
  var unit = document.querySelector(".unit");
  if (unit){ unit.style.pointerEvents = "none"; }
  try { radioStop(); } catch(e){}
  logScan("Demo trial ended — locked, pointing to the full version ($19.99, regularly $49.99).");
}
function trialPaint(){
  var info = trialRead(), line = $("trialLine");
  if (info.expired){ if (line) line.textContent = "Trial status: ENDED — this demo has locked."; trialLock(); return true; }
  if (line) line.textContent = "Trial status: day " + info.day + " of " + TRIAL_DAYS +
    " — " + info.daysLeft + (info.daysLeft === 1 ? " day" : " days") + " left, counting today.";
  return false;
}

/* --- deck locks: BIO, COMMS and DATA stay visibly present but locked --- */
function demoLockNotice(label){
  beep();
  setScreen("FULL VERSION", "DEMO", "", "&#128274; " + label,
    "That tool is in the FULL VERSION of Captain Rick's Personal Tricorder — $19.99 (regularly $49.99). " +
    "This demo carries the GEO and MET decks live. The full build is at the AARPOTECH store on eBay.");
  logScan(label + " — a FULL VERSION tool; locked in this demo.");
}
var _toggleTool = toggleTool;
toggleTool = function(id, forceOff){
  if (DEMO_LOCKED[id]){ demoLockNotice(TOOLS[id] ? TOOLS[id].label : id); return; }
  return _toggleTool(id, forceOff);
};
var _scanPlanetRandom = scanPlanetRandom;
scanPlanetRandom = function(){ demoLockNotice("PLANET DATABASE"); };
Object.keys(DEMO_LOCKED).forEach(function(id){
  var b = document.getElementById("btn-" + id); if (!b) return;
  b.classList.add("demo-locked");
  var pill = b.querySelector(".pill"); if (pill) pill.textContent = "FULL";
  var m = b.querySelector(".meaning");
  if (m) m.innerHTML += " <b style='color:var(--amber)'>FULL VERSION — locked in this demo.</b>";
});
var spb = document.getElementById("btn-scanplanet");
if (spb){ spb.classList.add("demo-locked"); var p2 = spb.querySelector(".pill"); if (p2) p2.textContent = "FULL"; }

/* --- Stanley: a taste only, from stanley-brain-taste.js --- */
function tasteAsk(){
  var q = $("tasteQ").value.trim(); if (!q) return;
  beep();
  var ans = stanleyAnswer(q), box = $("tasteAnswer");
  box.style.display = "block";
  if (ans){
    box.innerHTML = "<b>STANLEY:</b> " + ans;
    logScan("Stanley answered from the demo taste — \\u201C" + q + "\\u201D.");
  } else {
    box.innerHTML = "<b>STANLEY:</b> That one's past the demo taste — my full brain rides with the FULL VERSION ($19.99, regularly $49.99), at the AARPOTECH store on eBay.";
    logScan("Stanley taste — \\u201C" + q + "\\u201D is a full-version answer.");
  }
}
$("tasteBtn").addEventListener("click", tasteAsk);
$("tasteQ").addEventListener("keydown", function(e){ if (e.key === "Enter") tasteAsk(); });

/* --- trial clock: paint now, re-check every minute --- */
if (!trialPaint()) setInterval(trialPaint, 60000);
</script>
"""

# ---------------------------------------------------------------- taste bank
TASTE_JS = """// Stanley Do-Right's bank — DEMO TASTE for Captain Rick's Personal Tricorder.
// A small taste only: 8 entries + 6 capitals, lifted word-for-word from
// Stanley's real bank so every answer here is genuinely his. His full
// K-12 bank (~137 pattern entries + the full capitals table) ships ONLY
// with the full version. AARPOTECH, 2026-12-23.
window.STANLEY_BANK = [
    [["what is pi", "value of pi"], "Pi is the ratio of a circle's circumference to its diameter: about 3.14159. Its digits never end and never repeat."],
    [["pythagorean"], "The Pythagorean theorem: in a right triangle, a^2 + b^2 = c^2. The squares of the two short sides add up to the square of the hypotenuse, the long side."],
    [["speed of light"], "Light travels at about 299,792 kilometers per second in a vacuum - roughly 186,000 miles per second. Nothing known goes faster."],
    [["gravity"], "Gravity is the force that pulls things with mass toward each other. It keeps your feet on the ground and the moon in orbit around the Earth. Isaac Newton worked out its laws."],
    [["h2o", "chemical formula for water", "formula for water", "water made of"], "Water is H2O: two hydrogen atoms and one oxygen atom in every molecule."],
    [["mitochondria"], "The mitochondria is the powerhouse of the cell - it turns food into energy the cell can spend, a molecule called ATP."],
    [["photosynthesis"], "Photosynthesis is how plants make their food: sunlight, water, and carbon dioxide go in, and sugar and oxygen come out. Green leaves do it every sunny day."],
    [["bill of rights"], "The Bill of Rights is the first 10 amendments to the Constitution, ratified in 1791: free speech, free religion, fair trials, and more, written down plain."]
];
window.STANLEY_CAPITALS = {
    "michigan": "Lansing", "ohio": "Columbus", "texas": "Austin",
    "france": "Paris", "japan": "Tokyo", "canada": "Ottawa"
};
"""

README_DEMO = """CAPTAIN RICK'S PERSONAL TRICORDER — DEMO
by AARPOTECH

This is the DEMO of Captain Rick's Personal Tricorder. The terms
are printed on her face, and they are printed here too:

PARTIAL USE
-----------
LIVE in this demo: the GEO deck (EMF, radiation — simulated and
labeled, sound, light, motion, Wi-Fi, packet log) and the MET
deck (live National Weather Service environment scan, radar, and
WXK81 weather radio), plus a small taste of Stanley Do-Right's
answers.

LOCKED in this demo (visibly present, marked FULL VERSION): the
BIO deck, the COMMS deck and the DATA deck — the NASA planet
database and solar chart, the National Library, and Stanley's
full brain. Those ride with the full version.

3-DAY TRIAL
-----------
The demo runs for 3 days from its first launch on this device.
The first-launch date is kept in this demo's own local storage —
nothing is sent anywhere. When the 3 days are up, the demo locks
to a screen naming the price and where to get the full version.
(Plainly: if this browser's stored site data is cleared, the
demo cannot remember its first launch and the clock starts over.
The full version has no clock at all.)

THE FULL VERSION
----------------
$19.99 (regularly $49.99) — all five decks live, Stanley's full
brain, the planet database and the National Library, the Python
program and the full written code, per the AARPOTECH license.
Get it at the AARPOTECH store on eBay — Captain Rick's section:
    https://ebay.io/m/9rgzm8

RUN THE DEMO
------------
Open tricorder-panel.html in any phone or computer browser.
Keep stanley-brain-taste.js in the same folder — the demo loads
Stanley's taste from it. No server, no install, no account.

LICENSE
-------
LICENSE.txt — the AARPOTECH Attribution License. The credit
"Captain Rick's Personal Tricorder, by AARPOTECH" rides with
the work, demo included.
"""


def fail(msg):
    print("BUILD STOPPED: " + msg)
    sys.exit(1)


def replace_once(text, anchor, repl, what):
    if text.count(anchor) != 1:
        fail("anchor for %s matched %d times (need exactly 1)" % (what, text.count(anchor)))
    return text.replace(anchor, repl)


def build_demo_panel():
    src_path = os.path.join(HERE, "tricorder-panel.html")
    with open(src_path, encoding="utf-8") as f:
        html = f.read()

    html = replace_once(
        html,
        "<title>CAPTAIN RICK'S PERSONAL TRICORDER — SS DOOBER · AARPOTECH</title>",
        "<title>CAPTAIN RICK'S PERSONAL TRICORDER — DEMO · SS DOOBER · AARPOTECH</title>",
        "title")
    html = replace_once(
        html,
        '<div class="crew">For his team and the ground crew.</div>',
        '<div class="crew">For his team and the ground crew. — DEMO</div>',
        "crew line")
    html = replace_once(html, "</style>", DEMO_CSS + "</style>", "demo CSS")
    html = replace_once(
        html, '  <div class="locbar">', DEMO_BANNER + '  <div class="locbar">',
        "demo banner")
    html = replace_once(
        html,
        '<script src="planet-data.js"></script>\n<script src="stanley-brain.js"></script>',
        '<script src="stanley-brain-taste.js"></script>',
        "data script tags")
    html = replace_once(
        html, '  <div class="honest">', TASTE_PANEL + '  <div class="honest">',
        "taste panel")
    html = replace_once(html, "</body>", TRIAL_LOCK_HTML + DEMO_JS + "</body>",
                        "trial lock + demo script")

    # Purity guards on the generated demo panel itself.
    if "planet-data.js" in html or "stanley-brain.js" in html:
        fail("demo panel still references a full data file")
    if "PLANET_DB" in html and "typeof PLANET_DB" not in html:
        fail("demo panel carries planet database content")
    return html


def write_zip(path, entries):
    """entries: list of (arcname, source_path_or_None, bytes_or_None)."""
    if os.path.exists(path):
        os.remove(path)
    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED) as z:
        for arc, src, data in entries:
            if data is not None:
                z.writestr(arc, data)
            else:
                z.write(src, arc)
    return os.path.getsize(path)


def main():
    os.makedirs(OUT, exist_ok=True)

    # ---- FULL package: the master build, buyer gets the full code ----
    full_entries = []
    for name in FULL_FILES:
        p = os.path.join(HERE, name)
        if not os.path.isfile(p):
            fail("full package file missing: " + name)
        full_entries.append((name, p, None))
    for name in SOUND_FILES:
        p = os.path.join(HERE, "sounds", name)
        if not os.path.isfile(p):
            fail("sound file missing: " + name)
        full_entries.append(("sounds/" + name, p, None))
    full_zip = os.path.join(OUT, "captain-ricks-tricorder-full.zip")
    full_size = write_zip(full_zip, full_entries)

    # ---- DEMO package: partial use + 3-day trial ----
    demo_html = build_demo_panel()
    demo_entries = [
        ("tricorder-panel.html", None, demo_html.encode("utf-8")),
        ("stanley-brain-taste.js", None, TASTE_JS.encode("utf-8")),
        ("README-DEMO.txt", None, README_DEMO.encode("utf-8")),
        ("LICENSE.txt", os.path.join(HERE, "LICENSE.txt"), None),
    ]
    demo_zip = os.path.join(OUT, "captain-ricks-tricorder-demo.zip")
    demo_size = write_zip(demo_zip, demo_entries)

    print("FULL  %s  %d bytes  %d entries" % (full_zip, full_size, len(full_entries)))
    print("DEMO  %s  %d bytes  %d entries" % (demo_zip, demo_size, len(demo_entries)))


if __name__ == "__main__":
    main()
