#!/usr/bin/env python3
"""
THE MICRO INSTALLER — Captain Rick's Personal Tricorder.

BUILT AS NEEDED. The fleet's install law, in the Captain's words:
"Everything installs on the install — like a Geek Squad disc. It does
the install, then asks for all the references, then downloads the
programs for the build, and then builds the build. That's how the
Tricorder is going to work — in all our work."

THE SPLIT — 90/10: the base program we ship is only 10% — THE INSTALL.
90% of the program lives as THE UPDATE on the build, fetched down the
links after install, to save space. This one small program does the
whole rite in one act — the owner opens the package and the install
runs; there are no separate manual steps:

  1. INSTALL THE MICRO CORE — the core entries ride first in the base
     bundle and land first.
  2. ASK FOR THE REFERENCES — it reads the manifest: the base list,
     and the update manifest carrying the other nine-tenths.
  3. DOWNLOAD THE BASE — the tenth travels as ONE zip; the installer
     pulls it down its reference and UNZIPS AND INSTALLS IN ONE
     MOTION, with the program's own zip engine (Python's zipfile
     machinery, built in — the WinZip job done in-house).
  4. BUILD THE BUILD — the seed assembles into her home on this
     machine, riding this machine's own roads and graphics card.
     She stands and plays from the seed alone.
  5. VERIFY THE BASE — every assembled file re-hashed against the
     manifest. Anything that cannot install is named, never faked.
  6. THE UPDATE RITE — install first, THEN the build looks for its
     updates: the master films, her graphics, her data, her sounds,
     her 3D stage — the works — each looked for down its link (the
     look always happens) and downloaded per the owner's AUTO /
     MANUAL choice, the road her version.json already keeps. Updates
     are fetched, never carried as cargo — we do not carry the
     400-megabyte graphics-card update in the program.

BUILT AS NEEDED: nothing is carried, so there is no cargo ceiling.
The couple-megabyte seed installs, and the build grows to whatever
the machine and the work need — up to four terabytes once built —
assembled from the links as needed. Every report states the split
with real numbers: base bytes vs update bytes, and both size numbers
(the micro download we tell, and the opened build on the machine).

Usage:
    python3 install_tricorder.py TARGET_FOLDER [--update-mode auto|manual]
                                 [--manifest PATH]

Exit code 0 = clean. Exit code 2 = the build stands but something
named in the report did not — degraded, honestly. (In MANUAL mode,
updates awaiting the owner's word are NOT a degradation; they are
the owner's choice, and the report says so.)

Python standard library only. Windows, Linux, macOS. Readable
source — our code rule. AARPOTECH — Dec 23, 2026.
"""

import argparse
import hashlib
import json
import platform
import sys
import time
import urllib.request
import zipfile
from html.parser import HTMLParser
from pathlib import Path

HERE = Path(__file__).resolve().parent


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 256), b""):
            h.update(chunk)
    return h.hexdigest()


def fetch(reference: str) -> bytes:
    """Pull a reference down its link. file:// on the bench stands in for
    the download road; http(s):// rides the same code on a real machine."""
    with urllib.request.urlopen(reference) as r:
        return r.read()


def look(reference: str) -> bool:
    """The update LOOK: touch the reference and confirm it answers.
    The look always happens, in AUTO and MANUAL alike."""
    try:
        with urllib.request.urlopen(reference) as r:
            r.read(64)
        return True
    except Exception:
        return False


class AssetRefs(HTMLParser):
    """Collect the panel's literal local asset references (src / href)."""

    def __init__(self) -> None:
        super().__init__()
        self.refs = []

    def handle_starttag(self, tag, attrs):
        for key, value in attrs:
            if key in ("src", "href") and value:
                v = value.strip()
                if v.startswith(("http://", "https://", "#", "data:", "'")):
                    continue
                if "NN" in v or "{" in v or "+" in v:  # JS-built at runtime
                    continue
                self.refs.append(v)


def verify_components(target: Path, components: list, say, problems: list,
                      label: str, sub: str = ".") -> int:
    """Re-hash assembled files against the manifest. Returns bytes verified."""
    root = target if sub in (".", "") else target / sub
    ok, verified_bytes = 0, 0
    for c in components:
        f = root / c["name"]
        if not f.is_file():
            problems.append(f"{label}: {c['name']} — missing after install")
            say(f"  NAMED: {c['name']} — missing after install")
            continue
        if f.stat().st_size == c["size"] and sha256_file(f) == c["sha256"]:
            ok += 1
            verified_bytes += c["size"]
        else:
            problems.append(f"{label}: {c['name']} — checksum mismatch")
            say(f"  NAMED: {c['name']} — checksum mismatch")
    say(f"  {label}: {ok}/{len(components)} verified")
    return verified_bytes


def main() -> int:
    ap = argparse.ArgumentParser(description="Captain Rick's Tricorder — the micro installer")
    ap.add_argument("target", help="folder the build installs into")
    ap.add_argument("--manifest", default=str(HERE / "manifest.json"))
    ap.add_argument("--update-mode", choices=("auto", "manual"), default="auto",
                    help="AUTO downloads the nine-tenths after the look; MANUAL looks and waits for the owner's word")
    args = ap.parse_args()

    started = time.perf_counter()
    target = Path(args.target).resolve()
    manifest_path = Path(args.manifest).resolve()
    lines = []

    def say(text: str = "") -> None:
        print(text)
        lines.append(text)

    say("=" * 68)
    say("CAPTAIN RICK'S PERSONAL TRICORDER — THE INSTALL")
    say("BUILT AS NEEDED. Everything installs on the install — one act.")
    say("=" * 68)
    say(f"Machine: {platform.system()} {platform.release()} / {platform.machine()}")
    say(f"Python:  {platform.python_version()} (standard library only)")
    say(f"Target:  {target}")
    say("")

    download_bytes = Path(__file__).stat().st_size + manifest_path.stat().st_size
    say(f"THE DOWNLOAD (the number we tell): {download_bytes:,} bytes "
        f"— this installer and its manifest. Micro, by design.")
    say("")

    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    components = manifest["components"]
    core = [c for c in components if c["core"]]
    split = manifest["split"]
    say(f"THE MANIFEST: {manifest['product']}")
    say(f"  {manifest['line']}")
    say(f"  THE SPLIT, as built: base {split['base_opened_bytes']:,} B "
        f"({split['base_percent']}%) / update {split['update_opened_bytes']:,} B "
        f"({split['update_percent']}%) — the Captain's 90/10.")
    say(f"  Base: {len(components)} components, {len(core)} of them micro-core.")
    say("")

    problems = []

    # -- Download the base: one zip, down its reference ------------------
    bundle = manifest["bundle"]
    say("DOWNLOADING THE BASE — the tenth, one zip, down its reference:")
    say(f"  {bundle['reference']}")
    try:
        blob = fetch(bundle["reference"])
    except Exception as exc:
        say(f"  THE BASE DID NOT COME DOWN: {exc}")
        say("  The install cannot stand without it. Nothing was faked.")
        target.mkdir(parents=True, exist_ok=True)
        (target / "INSTALL-REPORT.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")
        return 2
    if sha256_bytes(blob) != bundle["sha256"]:
        problems.append("the base bundle's checksum did not match its manifest entry")
        say("  WARNING: bundle checksum mismatch — named; per-component verification decides.")
    say(f"  base down: {len(blob):,} bytes, checksum "
        f"{'OK' if sha256_bytes(blob) == bundle['sha256'] else 'MISMATCH (named above)'}")
    say("")

    # -- Unzip and install in one motion; build the build ----------------
    say("UNZIPPING AND INSTALLING IN ONE MOTION — the program's own zip engine:")
    target.mkdir(parents=True, exist_ok=True)
    bundle_path = target / ".bundle.zip"
    bundle_path.write_bytes(blob)
    core_names = {c["name"] for c in core}
    landed_core = landed_rest = 0
    with zipfile.ZipFile(bundle_path) as z:
        for name in z.namelist():  # bundle order: micro-core rides first
            z.extract(name, target)
            if name in core_names:
                landed_core += 1
            else:
                landed_rest += 1
    bundle_path.unlink()
    say(f"  micro core landed first: {landed_core} files")
    say(f"  the rest of the base:    {landed_rest} files")
    say(f"  the seed stands in her home: {target}")
    say("")

    # -- Verify the base ---------------------------------------------------
    say("VERIFYING THE BASE — every file re-hashed against the manifest:")
    base_bytes = verify_components(target, components, say, problems, "base")
    say("")

    # -- The update rite: the nine-tenths, fetched — never carried --------
    say(f"THE UPDATE RITE — the nine-tenths live here (mode: {args.update_mode.upper()}):")
    update_bytes = 0
    awaiting = []
    for u in manifest.get("updates", []):
        if not look(u["reference"]):
            problems.append(f"update '{u['name']}' — its reference did not answer the look")
            say(f"  {u['name']}: the link did not answer. Named, not faked.")
            continue
        opened = sum(c["size"] for c in u["components"])
        say(f"  {u['name']}: FOUND down its link — {u['title']} "
            f"({opened:,} B opened; fetched, never carried).")
        if args.update_mode == "manual":
            awaiting.append(u["name"])
            say("    MANUAL: the look happened; the download waits for the owner's word.")
            continue
        try:
            ublob = fetch(u["reference"])
            if len(ublob) != u["size"] or sha256_bytes(ublob) != u["sha256"]:
                problems.append(f"update '{u['name']}' — checksum mismatch, not applied")
                say("    checksum mismatch — NOT applied, and named here.")
                continue
            upath = target / ".update.zip"
            upath.write_bytes(ublob)
            with zipfile.ZipFile(upath) as z:
                z.extractall(target / u["unpack_into"])
            upath.unlink()
            update_bytes += verify_components(target, u["components"], say, problems,
                                                f"update {u['name']}", sub=u["unpack_into"])
        except Exception as exc:
            problems.append(f"update '{u['name']}' — download failed: {exc}")
            say(f"    download failed: {exc} — named, not faked.")
    say("")

    # -- The panel, in the assembled home ---------------------------------
    panel = target / "tricorder-panel.html"
    if panel.is_file():
        parser = AssetRefs()
        parser.feed(panel.read_text(encoding="utf-8", errors="replace"))
        missing = [r for r in sorted(set(parser.refs)) if not (target / r).is_file()]
        if missing and awaiting:
            say(f"HER FACE: the seed stands; {len(missing)} of {len(set(parser.refs))} "
                f"panel references await the updates the owner hasn't called yet: "
                + ", ".join(missing))
        elif missing:
            problems.append("panel asset references missing: " + ", ".join(missing))
            say(f"HER FACE: panel references missing: {', '.join(missing)} — named.")
        else:
            say(f"HER FACE: the panel loads from the assembled home — "
                f"{len(set(parser.refs))} literal asset references, 0 missing.")
    else:
        problems.append("the panel file is missing from the assembled home")
        say("HER FACE: the panel file is missing — named.")
    say("")

    # -- The report ---------------------------------------------------------
    elapsed = time.perf_counter() - started
    built_bytes = sum(f.stat().st_size for f in target.rglob("*") if f.is_file())
    fetched = split["update_opened_bytes"] if not awaiting else update_bytes
    say("THE SPLIT, WITH REAL NUMBERS FROM THIS BUILD:")
    say(f"  BASE  (shipped, the install): {split['base_opened_bytes']:,} B "
        f"— {split['base_percent']}% of the program.")
    say(f"  UPDATE (fetched down the links): {split['update_opened_bytes']:,} B "
        f"— {split['update_percent']}% of the program.")
    say(f"  This run fetched {update_bytes:,} B of updates; "
        f"the build on disk stands at {built_bytes:,} B.")
    say("THE TWO NUMBERS, HONEST:")
    say(f"  DOWNLOAD: {download_bytes:,} bytes (installer + manifest).")
    say(f"  OPENED BUILD ON THIS MACHINE: {built_bytes:,} bytes — and free to")
    say("  grow to whatever the machine and the work need, up to four")
    say("  terabytes once built. Built as needed; the bloat is expected,")
    say("  named, and never hidden.")
    say(f"INSTALL TIME: {elapsed:.1f} seconds (the Captain's allowance: ~30).")
    if awaiting:
        say(f"NOTE: {len(awaiting)} update load(s) await the owner's word "
            f"({', '.join(awaiting)}) — the owner's choice, not a failure.")
    if problems:
        say(f"VERDICT: THE BUILD STANDS, DEGRADED — {len(problems)} item(s) named above.")
        verdict = 2
    else:
        say("VERDICT: THE BUILD STANDS — clean, verified, built as needed.")
        verdict = 0
    say("=" * 68)

    (target / "INSTALL-REPORT.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")
    return verdict


if __name__ == "__main__":
    sys.exit(main())
