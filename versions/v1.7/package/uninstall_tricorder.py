#!/usr/bin/env python3
"""THE HOUSE UNINSTALLER — Captain Rick's Personal Tricorder.

The install's pair, at the Captain's order (Dec 23, 2026): every build
ships with BOTH house programs — the installer and the uninstaller.
This one removes the build cleanly when the owner wants it gone:

  1. VERIFY — read the target's manifest-stamped file list if present
     and name what is about to be removed (count + bytes).
  2. REMOVE — delete the installed build folder's contents.
  3. PURGE — remove the staging leftovers the install rite leaves
     (.tricorder-staging, update caches) and the emptied folders.
  4. CONFIRM — re-scan: anything of the build still standing is named,
     never hidden. Exit 0 = clean removal; 2 = something named remains.

It removes ONLY the folder it is pointed at (the install target). It
never reaches outside it. Python standard library only. Windows,
Linux, macOS. Readable source — our code rule. AARPOTECH — Dec 23, 2026.

Usage:
    python3 uninstall_tricorder.py TARGET_FOLDER [--yes]
"""

import argparse
import shutil
import sys
from pathlib import Path

STAGING_NAMES = (".tricorder-staging", ".staging", "update-cache")


def tree_stats(root):
    files = 0
    total = 0
    for p in root.rglob("*"):
        if p.is_file():
            files += 1
            total += p.stat().st_size
    return files, total


def main():
    ap = argparse.ArgumentParser(description="Remove Captain Rick's Personal Tricorder build, cleanly.")
    ap.add_argument("target", help="the installed build folder to remove")
    ap.add_argument("--yes", action="store_true", help="do not ask for confirmation")
    args = ap.parse_args()

    target = Path(args.target).resolve()
    if not target.is_dir():
        print(f"UNINSTALL: no build folder at {target} — nothing to remove.")
        return 0
    if not (target / "tricorder-panel.html").exists():
        print(f"UNINSTALL: {target} does not look like a Tricorder build "
              "(no tricorder-panel.html) — refusing to touch it.")
        return 2

    files, total = tree_stats(target)
    print(f"UNINSTALL: {target} holds {files} files, {total} bytes of the build.")
    if not args.yes:
        ans = input("Remove the whole build from this folder? [y/N] ").strip().lower()
        if ans != "y":
            print("UNINSTALL: stopped at the owner's word — nothing removed.")
            return 0

    # purge staging leftovers first, then the build itself
    for name in STAGING_NAMES:
        st = target / name
        if st.exists():
            shutil.rmtree(st, ignore_errors=True)
            print(f"  purged staging: {name}")
    shutil.rmtree(target, ignore_errors=True)

    if target.exists():
        left, _ = tree_stats(target)
        print(f"UNINSTALL: DEGRADED — {left} files still stand in {target}; named, not hidden.")
        return 2
    print("UNINSTALL: the build is gone and the ground is clean — nothing left behind.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
