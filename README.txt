CAPTAIN RICK'S PERSONAL TRICORDER — by AARPOTECH

=====================================================================
#1 OFFICIAL FLAGSHIP RELEASE
Tricorder v1.6.2 is Captain Rick's #1 Official Flagship Tricorder
by Richard Dale Medcoff Jr. / AARPOTECH.
=====================================================================

VERSION 1.6.2 — #1 OFFICIAL FLAGSHIP (2026-12-23). Rick's ladder:
1.5, 1.5.1, then 1.6.2 — his number. Benchmarked end to end before
release: 99 checks, 0 failed (see BENCHMARK.txt; the harness that
ran them rides in this package as benchmark-harness-v162.js).

The root panel (tricorder-panel.html and index.html) is the
verified v1.6.2 stable build matching commit c4fc1b9.
teleport-captain.mp4 and teleport-crew.mp4 are bundled beside
the flagship panel and verified working.

Later experimental zips and panels (1.6.3 through 1.8) remain
preserved in versions/ as archives. Nothing in versions/, the
release notes, or the media files is removed.

Captain Rick's own hand scanner, built for his team and the ground
crew of the SS Doober. A working model: mission buttons, real
sensors where the ship has them, real data through live links, and
honest labels on everything she plays at.

HER SEARCH RUNS ON CAPTAIN RICK'S OWN ENGINES, INSIDE THE PROGRAM.
Stanley Do-Right's brain answers first from his own knowledge bank;
what he doesn't know goes out through Captain Rick's Navigational
Chart engines — Google home base, plus Bing, DuckDuckGo, Yahoo,
Brave and Startpage — from inside the DATA deck, not a bar on her face.

THE ANTENNA
-----------
Her flip-up sensor antenna sits above the name plate — the
phone's built-in sensor antenna. It rises and lights while any
scan or radio is on: every reading and every stream comes in
through her, through the phone's own sensors and network reach.
At rest, she lowers it.

RUN HER
-------
As a Python program (the real build):
    python3 tricorder.py            (or: python3 tricorder.py 9000)
then open http://localhost:8765/ on this machine, or the machine's
network address on the Captain's phone. Python 3, standard library
only — nothing to install.

Or open tricorder-panel.html in any browser. Keep planet-data.js
and stanley-brain.js in the same folder — she loads her database
and Stanley's brain from those files.

THE BUTTON DECK — MISSION GROUPS
--------------------------------
Every tool has its own ON/OFF button. ON plays the scan sweep
first, then the tool engages. OFF sweeps, then stops. Both ways.

  GEO — the ground and the field
    EMF SCAN (real magnetometer) · RADIATION SCAN (simulated) ·
    SOUND SCAN (real microphone levels) · LIGHT SCAN (sensor or
    camera estimate) · MOTION SCAN (real motion sensors) ·
    WI-FI DETECTOR (your real link) · PACKET LOG (her OWN traffic)
  MET — the sky
    ENVIRONMENT SCAN (live NWS) · WEATHER RADAR (live NWS loop for
    your ZIP/location) · WEATHER RADIO (WXK81, live)
  BIO — the crew and the air
    OXYGEN SCAN (simulated) · LIFE SIGNS (presence in this room) ·
    WEED SCAN — one button: "We have found weed."
  COMMS — voices on the air
    MARITIME RADIO (live marine VHF relay) · POLICE SCANNER
    (your county's feeds, directory) · RAILROAD SCANNER (directory)
  DATA — what the ship knows
    PLANET DATABASE + SOLAR MAP (NASA) · SCAN PLANET (random sweep
    to a full world readout) · NATIONAL LIBRARY (her brain — the
    Library of Congress, live) · ASK STANLEY + internal engine search

LOCATION
--------
Turn location ON (or enter a ZIP) so the data for where you are
can reach you. Radar, weather, environment and the scanner
directory all key to your spot. Default until then: home —
Holt / Lansing, Michigan, ZIP 48842.

HOW SHE'S BUILT (Rick's architecture)
-------------------------------------
The program holds links and logic, not bulk data. Each tool, when
switched on, fetches what it needs live: weather and radar from
the National Weather Service, radios from their streams, planet
cards from the NASA database file that rides beside her, library
answers from loc.gov. The one small index in her face is the
planet name list the solar chart is drawn from. The Python
program follows the same rule — its /api endpoints fetch through
the links as needed (see tricorder.py).

WHAT'S REAL, WHAT'S PLAY — PLAINLY
----------------------------------
Real: EMF/sound/light/motion sensors where the browser exposes
them; all weather, radar and environment data (NWS); weather
radio (WXK81 via the GWES volunteer relay); maritime radio
(a volunteer marine VHF relay, Puget Sound); the NASA planet
data; the Library of Congress search.
Simulated, and labeled every time: radiation and oxygen — no
phone carries those sensors.
Directory, honestly: police and railroad feeds — Broadcastify
keeps its audio in its own player (direct pulls answer 401), so
the tricorder takes you to your area's feeds instead of playing
some other city's and calling it yours.

COMPATIBILITY — WHERE SHE RUNS
------------------------------
Desktop: Windows 10 and Windows 11, and Linux — in a current
browser (Edge, Chrome, Firefox, Safari). At desktop widths she
lays out for the big screen, wide and two-column where it helps;
the mouse works everything, hover states show what's live, and
the keyboard works everything too — every control is a real
button, and the Bridge portrait itself takes Enter or Space.
Phones: iPhone Safari and Android Chrome. Where a sensor is not
exposed she degrades honestly — a labeled answer, never a dead
button.
Safari gets her own roads, all aboard in 1.6.2: webkit audio
(webkitAudioContext), speech voices that load asynchronously —
she listens for voiceschanged, so Stan speaks in a real voice
once the list lands — speech recognition through
webkitSpeechRecognition where offered (typing always works),
the iOS tap-to-allow motion permission, inline video
(playsinline) for the transporter and bridge clips, and a
memory fallback where Safari private mode blocks storage.
The one wall Apple builds — no magnetometer API on iPhone —
is labeled on her face. Never faked.
The Python program is standard-library only, with no
platform-specific paths: Windows 10/11 and Linux alike.

FILES IN THE PACKAGE
--------------------
  tricorder.py            the program (stdlib Python server + APIs)
  tricorder_scans.py      scan engines, mission deck, toggle logic
  planet_database.py      NASA database module (search, cards)
  planet_database.json    the NASA database file (19 worlds)
  planet-data.js          the same database, rendered for the panel
  stanley-brain.js        Stanley Do-Right's knowledge bank
  build_data.py           rebuilds planet-data.js from the JSON
  make_sounds.py          renders the sound set (sounds/)
  sounds/                 8 synthesized WAVs — her voice, packaged
  tricorder-panel.html    her face (the v1.6.2 panel)
  teleport-captain.mp4    the Captain's beam-up cut (8s)
  teleport-crew.mp4       the crew's revolving-door cut (10s)
  bridge-captain-15s.mp4  the Captain on his bridge (exactly 15s)
  bridge-captain.jpg      his portrait in the chair (full)
  bridge-captain-face.jpg the portrait, button-sized — her icon
  RELEASE-NOTES-162.txt   what 1.6.2 carries, and how she was checked
  benchmark-harness-v162.js  the release benchmark, readable and re-runnable
  BENCHMARK.txt           the full every-button benchmark
  BUILD-NOTES.txt         how she was built and verified
  LICENSE.txt             AARPOTECH Attribution License

PRICE
-----
FULL VERSION: $19.99 (regularly $49.99).

The DEMO is partial use — the GEO and MET decks live, the BIO,
COMMS and DATA decks locked — on a 3-day trial from first launch;
when the trial ends the demo locks and points here. The full
version carries all five decks, Stanley's full brain, the planet
database and the National Library, with no trial clock. Sold
through the AARPOTECH storefront on Gumroad (Captain Rick's
Personal Tricorder, $19.99), delivered as a zip file.

Built at Captain Rick's word, 2026-12-23: "Give me a working
Captain Rick's tricorder... make it workable, and give it sounds
so that it sounds like a real thing."

----------------------------------------------------------------
FINE PRINT
----------------------------------------------------------------
        ******************************************
        *      AARPOTECH · SEAL OF INTEGRITY      *
        ******************************************
        True words in the papers. Honest counts
        on the bench. Nothing forced on anybody.

Everything we sell is a program that we package.

FCC NOTICE — RECEIVE-ONLY SOFTWARE. This program is software only. It contains no radio transmitter and no radio receiver, it emits no radio-frequency energy, and it is not a radio frequency device under 47 CFR 2.801 or 47 CFR Part 15; no FCC equipment authorization is required for this software, none is held for it, and AARPOTECH claims no FCC certification, approval, or endorsement for it. The program reads data published for the public (such as USGS and NASA feeds) and plays, by link, the streams that licensed stations publish for the public, over your own device's internet connection; the stations — not this program — hold the FCC licenses for their transmissions. Any radio hardware you use with this program (your telephone, or a receiver or antenna you supply) is the equipment of its own manufacturer, which is responsible for that hardware's compliance with Part 15 of the FCC Rules; the maker of this software is not the manufacturer of your hardware. Operation of any radio frequency device is subject to the condition that it must not cause harmful interference (47 CFR 15.5). This software is not designed or marketed to receive cellular telephone frequencies, and it must not be used to intercept private communications (47 CFR 15.9 and 15.121; 18 U.S.C. 2511; 47 U.S.C. 605).


THE CAPTAIN'S COMPILED NOTES
----------------------------
The Captain's own notes for this build — compiled and edited
from the note papers in this folder — stand in COMPILED-NOTES.txt,
distributed with her papers under the house Notes Law
(December 23, 2026).

=====================================================================
TESTERS WANTED — CAPTAIN RICK'S PERSONAL TRICORDER
=====================================================================
The Captain is asking for testers, and for design help, to bring
her up to par.

What to test: all five decks; the EARTHQUAKE WATCH window; the update shelf; and her fit on phone, tablet, and computer screens.

How to report: open an Issue on her GitHub repo and say what you
pressed, what happened, and your device and browser. Design help
is welcome by the same road.

THE CAPTAIN'S PROMISE: testers and design helpers whose work lands
in the build will be mentioned in the final build for their
attributes — your name in her credits, for what you gave.

