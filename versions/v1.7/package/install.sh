#!/bin/sh
# Captain Rick's Personal Tricorder — one act: open this, the install runs.
# It installs into "CaptainRicksTricorder" beside this file (or a folder you name).
DIR="$(cd "$(dirname "$0")" && pwd)"
TARGET="${1:-$DIR/../CaptainRicksTricorder}"
python3 "$DIR/install_tricorder.py" "$TARGET" --update-mode auto
