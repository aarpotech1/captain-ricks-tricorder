CAPTAIN RICK'S PERSONAL TRICORDER — by AARPOTECH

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
  tricorder-panel.html    her face
  BENCHMARK.txt           the full every-button benchmark
  BUILD-NOTES.txt         how she was built and verified
  LICENSE.txt             AARPOTECH Attribution License

PRICE
-----
No price has been set for Captain Rick's Personal Tricorder.

Built at Captain Rick's word, 2026-12-23: "Give me a working
Captain Rick's tricorder... make it workable, and give it sounds
so that it sounds like a real thing."
