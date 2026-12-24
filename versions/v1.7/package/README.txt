========================================================================
BUILT AS NEEDED
THE MICRO INSTALLER — CAPTAIN RICK'S PERSONAL TRICORDER
The fleet's install law, in the Captain's words, and the road it builds.
AARPOTECH — Dec 23, 2026.
========================================================================

THE PHILOSOPHY — "BUILT AS NEEDED"
----------------------------------
The program could be up to FOUR TERABYTES once built — and there is
no cargo ceiling, because nothing is carried. A couple-megabyte seed
installs, and the build grows to whatever the machine and the work
need, assembled from the links as needed. That is the philosophy
every AARPOTECH install is built under:

    BUILT AS NEEDED.

THE DELIVERY — "TELEPORTED, NOT DELIVERED"
------------------------------------------
Programs aren't delivered — they're TELEPORTED. The micro seed is
the pattern that beams in; the build materializes on the machine
from the links, transporter-style. Nothing heavy travels as cargo
because nothing has to: the pattern arrives light, and the build
takes shape where it lands.

    "Programs aren't delivered — they're teleported."
    — Captain Rick, Dec 23, 2026

THE DOCTRINE — THE CAPTAIN'S WORDS
----------------------------------
"All the drivers and everything install — everything installs on the
install. So it looks for everything it needs for the build, just like
a Geek Squad disc. It does the install, and then asks for all the
references, and then downloads the programs for the build, and then
builds the build. That's how the Tricorder is going to work — in all
our work."
    — Captain Rick, Dec 23, 2026

So every AARPOTECH program is made the same way: a MICRO installer
and a MANIFEST of references. The programs themselves stay micro;
everything they need rides in on links and references and installs
onto the build. Because the program never fights the hardware — it
assembles on the machine and rides the machine's own roads — it
works with every graphics card: a strong card gets the full show, a
weaker one scales down honest instead of dying.

THE SPLIT — 90/10
-----------------
The base program we ship is only 10% — THE INSTALL. 90% of the
program lives as THE UPDATE on the build, fetched down the links
after install, to save space.

THE BASE (the tenth that ships): the installer, the manifest, and a
bundle carrying the program herself — her face (the panel), Stan's
brain, her device roads, her written code, her core papers — plus
the package's own working film copies, so the seed stands and plays
the moment it installs. A couple-megabyte seed.

THE UPDATE (the nine-tenths, fetched — never carried): the FULL
MASTER films (best of everything — they replace the seed's working
copies), her graphics, her data, her sounds, and her 3D stage. Each
rides as its own package in the update manifest, named with its
reference, size and checksum, and verified as it lands.

Every install report states the split with real numbers from the
build itself: base bytes vs update bytes.

THE SIZE DOCTRINE
-----------------
"We go small — and then we wait for the bloat."
    — Captain Rick, Dec 23, 2026

The DOWNLOAD stays micro: the installer and its manifest are the
small number we tell. Once opened, the build grows as needed — to a
gigabyte, to four terabytes — as the references install. (The
earlier 150–200 MB figure was the floor, not the ceiling.) Both
numbers — download and installed — are stated in every install
report. The bloat is expected, named, and never hidden.

BEST OF EVERYTHING, ZIPPED WHOLE
--------------------------------
The build carries the best graphics and best components the
references offer — where a full master exists, the master is what
the build ends up running. Quality is the point, and the install
may take its ~30 seconds for it. Each load travels zipped; the
installer unzips and installs in one motion. The zip/unzip engine
is built INTO the program: our own code — Python's zipfile
machinery inside the installer. Rick said "get WinZip in on the
program"; the house road is our own code doing that job in-house,
so no outside product rides and nothing is owed to anybody. It
opens on install: the owner opens the package and the install runs
as one act — no separate manual steps.

THE UPDATE RITE — THE DOCTRINE'S CLOSING LINE
---------------------------------------------
"We don't carry the 400-megabyte graphics-card update in the
program."
    — Captain Rick, Dec 23, 2026

Install first — THEN the build looks for the updates and downloads
them. Every program installs, then looks for all the links for the
updates for its build, and downloads them. Updates are fetched,
never carried as cargo. The look always happens; the download
follows the owner's AUTO / MANUAL choice — the road her
version.json already keeps: AUTO checks and takes the newer build,
MANUAL waits for the owner's word. In MANUAL the seed stands lean
and the works stand ready down their links, named in the report as
awaiting — the owner's choice, never counted a failure.

HOW IT RUNS
-----------
    python3 install_tricorder.py TARGET_FOLDER [--update-mode auto|manual]

or open install.sh (Linux/macOS) / install.bat (Windows) — one act.
Python 3, standard library only, every OS the house builds for.

WHAT'S HERE
-----------
install_tricorder.py   The micro installer — the whole rite in one file.
build_manifest.py      Builds manifest.json + the loads from the shelf.
manifest.json          The base list + the update manifest: every
                       component named with reference, size, SHA-256,
                       and the split stated with real numbers.
bundle/                The base — the tenth, zipped (core rides first).
shelf/                 The component source the loads were built from.
updates/               The nine-tenths: films-masters.zip,
                       graphics-update.zip, data-update.zip,
                       sound-update.zip, webgl-stage-update.zip —
                       fetched after install, never carried.
bench-run/             The bench run's assembled build (AUTO) + report.
bench-run-manual/      The bench run under MANUAL (look, no download).

THE BENCH RUN — SAID PLAINLY
----------------------------
The bench run installs on THIS machine, and this bench's own roads
(file:// references into our own homes) stand in for a customer's
machine and its download roads. The rite, the checksums, the split
and both update behaviors are real; the road is local. On a
customer's machine the same references ride the real download roads
from our own shelves and repos.
========================================================================
