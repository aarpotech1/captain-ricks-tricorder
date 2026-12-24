========================================================================
THE UPDATE SHELF — HOW UPDATE PACKAGES WORK
The Captain's distribution ruling, Dec 23, 2026 — fleet standard.
AARPOTECH.
========================================================================

THE RULING
----------
Updates ship as separate UPDATE PACKAGES — different updates,
different packages. A package waits on the program's UPDATE SHELF.
When the owner OPENS the program, the shelf is checked and ALL
waiting packages apply at once, in order, each one
checksum-verified as it lands, staging purged after each — and the
panel reports plainly what applied. Updates are given away: free
to everyone who owns the program, automatic at open. Nothing is
ever taken silently, and a package that fails its checksums is
refused whole and named — never half-applied.

THE PACKAGE FORM (any house program can take the same shelf)
------------------------------------------------------------
A package is one ZIP. At its root:

  update-manifest.json   What the package is and what it does.
  README.txt             The update's own paper: what it carries,
                         how it applies, how it is verified.
  update_shelf.py        The applier itself, so the package can
                         install the shelf onto a program that does
                         not carry it yet (the bootstrap road).
  payload/<path>         The changed files, each riding at the
                         path it will hold inside the program.

update-manifest.json carries:
  format     "aarpotech-update-package" — the form's name.
  update_id  The update's own number, in the Captain's naming
             (Update 1.1 is "1.1").
  order      An integer. Packages apply lowest-first when several
             wait on the shelf together.
  name       The update's name in plain words.
  program    The program the package belongs to.
  base       The build the package expects to land on.
  created    The date the package was made.
  files      Every payload file, named with its path, its size,
             the SHA-256 of its bytes, and its action — "replace"
             for a file the program already carries, "add" for a
             new one.
  notes      Anything the owner should know, in plain words.

HOW A PACKAGE IS MADE
---------------------
1. Build the change into the program and verify it on the bench
   (the scoped way: what changed, tested; the panel, regressed).
2. Gather the changed files — no more, no less — into payload/ at
   their program paths.
3. Write update-manifest.json over them: every file's size and
   SHA-256 counted from the bytes themselves.
4. Write the package README: what the update carries, how it
   applies, how it is verified — this document's words, made
   specific to the update.
5. Ride a copy of update_shelf.py at the package root.
6. Zip the whole thing, whole and flat: the manifest, the README,
   the applier, and payload/ — nothing else.
The house builder for Update 1.1 is build_update_package.py, kept
with the Tricorder's build papers; the same steps serve any
program in the fleet.

HOW IT APPLIES
--------------
The program carries update_shelf.py and an updates/ folder:

  updates/shelf/     where waiting packages sit (one .zip each)
  updates/staging/   the workbench — emptied after every package
  updates/refused/   where a refused package is kept, with the
                     report naming why
  updates/applied.json        the record of what has landed
  updates/last-update-report.txt   the last run, in plain words
  updates/update-report.js    the same report, for the panel.
                              A fresh install ships a standing-by
                              report here so her face never points
                              at a missing file; the first open
                              replaces it with the real one.

At open, the program (the Tricorder's tricorder.py) calls the
shelf before she serves a page:
  1. Every package on the shelf is read for its manifest and
     sorted by (order, update_id).
  2. Each package in turn: EVERY payload file is verified against
     the manifest — size and SHA-256 — before a single file is
     touched. All or nothing.
  3. If every file in the program already matches its checksum,
     the update is ALREADY ABOARD (it came in with a full build):
     the report says so, the landing is recorded, and the package
     is purged from the shelf. The store road and the package road
     agree — the same update, either way she arrives.
  4. Otherwise the payload stages into updates/staging/, the
     files it replaces are backed up beside it, the new files
     land and are re-verified where they lie, and the staging is
     PURGED — build, then purge. If a landing fails midway, the
     backups go back and the report names the failure; nothing is
     left half-applied.
  5. A package that fails verification, or whose manifest is
     missing or malformed, is REFUSED: nothing applies, the
     package moves to updates/refused/, and the report names the
     file and the reason.
  6. The panel reports what applied: her SHIP'S DIAGNOSTIC face
     carries the shelf's report, read from update-report.js (or
     from the program's /api/updates when she is served).

THE BOOTSTRAP — HOW THE FIRST PACKAGE LANDS
-------------------------------------------
A program built before the shelf has no shelf to check. So the
first package carries the shelf in her own payload: Update 1.1's
payload holds the new panel, the new tricorder.py (which calls
the shelf at open), update_shelf.py herself, and this paper. She
is applied by hand, once, with her own applier:

  python3 update_shelf.py update-1.1-seismic.zip  <the Tricorder's folder>

— unzipped anywhere; the applier rides inside the package. From
that landing on, the shelf is aboard, and every later package is
just dropped into updates/shelf/ to apply at the next open.

HOW IT IS VERIFIED
------------------
- Every payload file: SHA-256 + size, checked before landing and
  again where it lies. The manifest is the contract; the bytes
  must match it exactly.
- All or nothing: one bad file refuses the whole package.
- The record: updates/applied.json names every landed update —
  its number, its order, its verdict, when it landed, how many
  files it carried.
- On the bench, Update 1.1 was proven three ways: applied by hand
  to a standing 1.7 install (she gained the window); applied at
  open from the shelf alongside a second package, in order, both
  reported; and refused — a package with one byte changed in a
  payload file was refused whole, by name, and the program stood
  untouched.

THE FLEET NOTE
--------------
Nothing here is Tricorder-only. Any house program that carries
update_shelf.py and an updates/ folder has the shelf; any update
for any program can be packed in this form. Different updates,
different packages — one shelf, one rite, every program.
========================================================================
VERSION 1.8 — THE +0.1 NOTES & CREDITS UPDATE (Dec 23, 2026): her compiled notes and credits folded into her papers; no behavior changes.

