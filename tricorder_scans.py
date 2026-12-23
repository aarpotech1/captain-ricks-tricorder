"""Captain Rick's Tricorder — scan engines (Python).

The logic underneath the panel face:
- ToggleMachine: Rick's control spec. Every tool has its own ON/OFF
  button. ON plays the scan sweep first, then the tool engages.
  OFF plays the sweep, then it stops. Both directions sweep.
- Simulated scan generators for the two scans a phone has no sensor
  for (radiation, oxygen). They are labeled SIMULATED everywhere —
  the house honesty rule.
- EMF math helpers (field magnitude, change from baseline) shared
  with the panel, which reads the real magnetometer in the browser.

AARPOTECH — Captain Rick's Personal Tricorder.
"""
import math
import random

SWEEP_MS = 900  # the startup/shutdown sweep, in milliseconds

# Mission groups — the button deck, each button with its mission meaning.
MISSION_GROUPS = {
    "GEO": [
        ("emf", "EMF SCAN", "Reads the magnetic field around the ship (real phone sensor)."),
        ("radiation", "RADIATION SCAN", "Background radiation watch (SIMULATED — no phone sensor exists)."),
        ("sound", "SOUND SCAN", "Listens to the room through the microphone (real levels)."),
        ("light", "LIGHT SCAN", "Measures the light where the crew is standing."),
        ("motion", "MOTION SCAN", "Feels movement and tilt through the ship's motion sensors."),
        ("wifi", "WI-FI DETECTOR", "Shows the real link the tricorder is riding on."),
        ("packets", "PACKET LOG", "Watches the tricorder's OWN data packets come and go."),
    ],
    "MET": [
        ("env", "ENVIRONMENT SCAN", "Real local air from the National Weather Service."),
        ("radar", "WEATHER RADAR", "Live NWS radar loop for where you are."),
        ("wxradio", "WEATHER RADIO", "NOAA Weather Radio, live — the free public broadcast."),
    ],
    "BIO": [
        ("oxygen", "OXYGEN SCAN", "Air check — oxygen share (SIMULATED — no phone sensor exists)."),
        ("lifesigns", "LIFE SIGNS", "Presence watch: hears sound, feels motion, right here in the room."),
        ("weed", "WEED SCAN", "The Captain's scan. One button — it says we have found weed."),
    ],
    "COMMS": [
        ("maritime", "MARITIME RADIO", "Live marine VHF — ships and the Coast Guard."),
        ("police", "POLICE SCANNER", "Public safety feeds for your county (directory)."),
        ("railroad", "RAILROAD SCANNER", "Railroad radio feeds for your area (directory)."),
    ],
    "DATA": [
        ("planets", "PLANET DATABASE", "NASA's planets, moons and maps — searchable."),
        ("scanplanet", "SCAN PLANET", "Sweeps the solar map and lands on a world at random."),
        ("library", "NATIONAL LIBRARY", "Her brain — the Library of Congress, live through links."),
        ("search", "INTERNAL SEARCH", "Stanley's brain first, then Captain Rick's Navigational Chart engines — Google home base."),
    ],
}

ALL_TOOLS = [t[0] for group in MISSION_GROUPS.values() for t in group]

WEED_MESSAGE = "We have found weed."


class ToggleMachine:
    """One tool's ON/OFF control. States: off -> starting -> on -> stopping -> off.

    start() and stop() both pass through a sweep of SWEEP_MS, driven by
    tick(ms) so the panel and the tests share the same clock logic.
    """

    def __init__(self, sweep_ms=SWEEP_MS):
        self.sweep_ms = sweep_ms
        self.state = "off"
        self.elapsed = 0

    def start(self):
        if self.state != "off":
            return False
        self.state = "starting"
        self.elapsed = 0
        return True

    def stop(self):
        if self.state != "on":
            return False
        self.state = "stopping"
        self.elapsed = 0
        return True

    def tick(self, ms):
        if self.state in ("starting", "stopping"):
            self.elapsed += ms
            if self.elapsed >= self.sweep_ms:
                self.state = "on" if self.state == "starting" else "off"
                self.elapsed = 0
        return self.state

    @property
    def is_on(self):
        return self.state == "on"


def sim_radiation(rng=None):
    """SIMULATED background radiation, uSv/h (typical background band)."""
    r = rng or random
    return round(0.08 + r.random() * 0.09, 3)


def sim_oxygen(rng=None):
    """SIMULATED oxygen share of air, percent (Earth-normal band)."""
    r = rng or random
    return round(20.9 + (r.random() - 0.5) * 0.4, 1)


def emf_magnitude(x, y, z):
    """Total magnetic field strength in uT from its three axes."""
    return math.sqrt(x * x + y * y + z * z)


def emf_delta(magnitude, baseline):
    """Change from the calibrated baseline, in uT."""
    return round(magnitude - baseline, 2)


if __name__ == "__main__":
    m = ToggleMachine()
    assert m.start() is True and m.state == "starting"
    m.tick(SWEEP_MS)
    assert m.state == "on" and m.is_on
    assert m.stop() is True and m.state == "stopping"
    m.tick(SWEEP_MS)
    assert m.state == "off"
    rng = random.Random(42)
    for _ in range(500):
        assert 0.08 <= sim_radiation(rng) <= 0.17
        assert 20.7 <= sim_oxygen(rng) <= 21.1
    assert abs(emf_magnitude(3, 4, 0) - 5.0) < 1e-9
    print("tricorder_scans self-check OK: toggle sweep both ways, sim bands, EMF math.")
    print("Tools on the deck: %d across %d mission groups." % (len(ALL_TOOLS), len(MISSION_GROUPS)))
