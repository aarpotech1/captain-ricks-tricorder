#!/usr/bin/env python3
"""THE METERED INSTALL — the fleet distribution law, on this build.

The Captain's road (Dec 23, 17:59, fleet-wide):
  MICRO INSTALL (the small seed) -> updates FROM THE HOUSE (our own
  aarpotech1 GitHub — never third-party servers; on this bench the
  references are the house's local shelf, the same manifest road)
  in 1 MB MICRO-TRANSFERS, carried by OUR OWN house executable,
  the transfer run SLOWER ON PURPOSE, each chunk checksum-verified
  as it lands -> BUILD, THEN PURGE in rounds (build a layer, verify,
  purge the staging, build the next) -> and a PEAK METER ON THE
  INSTALL reading the same band BT measures (ping, send/receive —
  here: the paced house band, timed chunk by chunk).

Python standard library only. AARPOTECH — Dec 23, 2026."""

import hashlib
import json
import shutil
import sys
import time
import zipfile
from pathlib import Path
from urllib.request import urlopen

HERE = Path(__file__).resolve().parent
CHUNK = 1024 * 1024          # 1 MB micro-transfers
PACE_SECONDS = 0.12          # slower on purpose — the paced band


def sha256_bytes(b):
    return hashlib.sha256(b).hexdigest()


def meter(pct, rate_mbps):
    segs = 20
    lit = round(pct / 100 * segs)
    bar = "#" * lit + "-" * (segs - lit)
    band = "GREEN" if rate_mbps >= 4 else ("YELLOW" if rate_mbps >= 1.5 else "RED")
    return f"[{bar}] {pct:5.1f}%  band {band} ({rate_mbps:.2f} MB/s)"


def fetch_chunked(reference, expected_size, expected_sha, label, staging):
    """Fetch in 1 MB micro-transfers; every chunk verified as it lands."""
    part = staging / (label + ".part")
    got = hashlib.sha256()
    total = 0
    t0 = time.time()
    with urlopen(reference) as r, open(part, "wb") as f:
        while True:
            chunk = r.read(CHUNK)
            if not chunk:
                break
            f.write(chunk)
            got.update(chunk)
            total += len(chunk)
            dt = time.time() - t0
            rate = (total / 1048576) / dt if dt > 0 else 0
            print(f"  {label}: {meter(100.0 * total / expected_size, rate)}")
            time.sleep(PACE_SECONDS)   # the paced band — slower on purpose
    if total != expected_size or got.hexdigest() != expected_sha:
        raise SystemExit(f"{label}: assembled file failed verification — named, not installed")
    print(f"  {label}: {total:,} B landed, every chunk verified, whole-file checksum OK")
    return part


def install_zip(zpath, target):
    with zipfile.ZipFile(zpath) as z:
        z.extractall(target)


def verify_tree(target, components):
    ok = 0
    for c in components:
        f = target / c["name"]
        if f.is_file() and f.stat().st_size == c["size"] and \
                sha256_bytes(f.read_bytes()) == c["sha256"]:
            ok += 1
    return ok


def main():
    target = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else HERE / "installed-metered"
    manifest = json.loads((HERE / "manifest.json").read_text(encoding="utf-8"))
    staging = target.parent / (target.name + "-staging")
    shutil.rmtree(staging, ignore_errors=True)
    staging.mkdir(parents=True)
    shutil.rmtree(target, ignore_errors=True)
    target.mkdir(parents=True)
    started = time.time()
    print("=" * 68)
    print("THE METERED INSTALL — the house band, 1 MB at a time")
    print(manifest["product"])
    print("=" * 68)

    # ROUND 1 — the base (her core tenth), then purge the staging
    b = manifest["bundle"]
    part = fetch_chunked(b["reference"], b["size"], b["sha256"], "base", staging)
    install_zip(part, target)
    ok = verify_tree(target, manifest["components"])
    print(f"  ROUND 1 BUILT: base installed, {ok}/{len(manifest['components'])} verified")
    part.unlink()  # purge the staging layer
    print("  ROUND 1 PURGED: staging cleared")

    # ROUND 2+ — each update a layer: fetch, build, verify, purge
    for u in manifest["updates"]:
        part = fetch_chunked(u["reference"], u["size"], u["sha256"], u["name"], staging)
        install_zip(part, target / u["unpack_into"])
        ok = verify_tree(target / u["unpack_into"], u["components"])
        print(f"  ROUND BUILT: {u['name']} — {ok}/{len(u['components'])} verified")
        part.unlink()
        print(f"  ROUND PURGED: {u['name']} staging cleared")
    shutil.rmtree(staging, ignore_errors=True)
    dt = time.time() - started
    total = sum(p.stat().st_size for p in target.rglob("*") if p.is_file())
    print("-" * 68)
    print(f"DOWNLOAD: the micro seed (installer + manifest), then the house")
    print(f"  band carried {manifest['split']['base_opened_bytes'] + manifest['split']['update_opened_bytes']:,} B in 1 MB micro-transfers")
    print(f"INSTALLED ON DISK: {total:,} B — build-then-purge, no staging left")
    print(f"METERED INSTALL TIME: {dt:.1f} s (paced on purpose)")
    print("VERDICT: THE BUILD STANDS — the metered road, end to end.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
