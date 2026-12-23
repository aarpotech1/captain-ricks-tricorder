"""Captain Rick's Tricorder — NASA planet database (Python module).

Loads planet_database.json (NASA Planetary Fact Sheet values, downloaded
and verified 2026-12-23) and provides the lookups the tricorder runs on:
search by name or feature, full attribute cards, and the random planet
pick for SCAN PLANET mode.

AARPOTECH — Captain Rick's Personal Tricorder.
"""
import json
import os
import random

_HERE = os.path.dirname(os.path.abspath(__file__))
_DB_PATH = os.path.join(_HERE, "planet_database.json")


def load_database(path=_DB_PATH):
    """Load the planet database file. Returns (source_note, bodies list)."""
    with open(path, "r", encoding="utf-8") as fh:
        data = json.load(fh)
    return data.get("source", ""), data["bodies"]


SOURCE, BODIES = load_database()
BY_NAME = {b["name"].lower(): b for b in BODIES}
PLANETS = [b for b in BODIES if b["kind"] == "planet"]
EXTENDED = [b for b in BODIES if b["kind"] != "planet"]


def get_body(name):
    """Return the full attribute card for a body, or None."""
    if not name:
        return None
    return BY_NAME.get(str(name).strip().lower())


def search(query):
    """Search bodies by name, kind, parent, or notable feature.

    Returns a list of matching body dicts (possibly empty).
    """
    q = str(query or "").strip().lower()
    if not q:
        return []
    hits = []
    for body in BODIES:
        hay = " ".join([
            body["name"], body["kind"], body.get("parent", ""),
            " ".join(f["name"] for f in body.get("features", [])),
        ]).lower()
        if q in hay:
            hits.append(body)
    return hits


def random_body(rng=None):
    """Pick a body at random — the SCAN PLANET landing."""
    pick = (rng or random).choice(BODIES)
    return pick


def oxygen_percent(body):
    """Best published oxygen figure for a body's atmosphere, as text."""
    atmo = body.get("atmosphere", "").lower()
    if body["name"] == "Earth":
        return "20.95%"
    if body["name"] == "Mars":
        return "0.13%"
    if "oxygen" in atmo:
        return "traces (thin exosphere)"
    return "none detected"


def card_text(body):
    """Render a body's full card as plain text (used by the CLI/server)."""
    lines = [
        "%s — %s of %s" % (body["name"].upper(), body["kind"], body.get("parent", "")),
        "Diameter: %s km | Mass: %s | Gravity: %s m/s^2 | Mean temp: %s C"
        % (body["diameter_km"], body["mass"], body["gravity_ms2"], body["mean_temp_c"]),
        "Distance: %s" % body["distance"],
        "Year: %s | Day: %s (rotation %s)" % (body["orbital_period"], body["day_length"], body["rotation"]),
        "Moons: %s" % body["moons"],
        "Atmosphere: %s" % body["atmosphere"],
        "Oxygen: %s" % oxygen_percent(body),
        "Life forms: %s" % body["life"],
        "Coordinates: pole RA %s, Dec %s; prime meridian %s; axial tilt %s"
        % (body["coords"]["pole_ra"], body["coords"]["pole_dec"],
           body["coords"]["prime_meridian"], body["coords"]["axial_tilt"]),
    ]
    for feat in body.get("features", []):
        lines.append("Feature: %s — %s" % (feat["name"], feat["coords"]))
    for link in body.get("maps", []):
        lines.append("Map: %s — %s" % (link["label"], link["url"]))
    return "\n".join(lines)


if __name__ == "__main__":
    print("Database source: %s" % SOURCE)
    print("Bodies loaded: %d (%d planets, %d extended)" % (len(BODIES), len(PLANETS), len(EXTENDED)))
    for b in BODIES:
        assert b["life"], b["name"]
        assert "confirmed" in b["life"].lower(), b["name"]
    print("Self-check: every card carries its life-forms line. OK")
