#!/usr/bin/env python3
"""Captain Rick's Tricorder — the program (Python, stdlib only).

Run her:  python3 tricorder.py [port]     (default port 8765)
Then open http://localhost:8765/ on the phone or computer on the
same network — the panel is the tricorder's face; this program is
the machine underneath.

Rick's architecture: the program holds links and logic, not bulk
data. Every tool fetches what it needs, live, when it is switched on:
  /api/planets          the NASA planet index (names + card links)
  /api/planets/<name>   one body's full NASA attribute card
  /api/search?q=        search the planet database
  /api/simscan?kind=    SIMULATED radiation / oxygen readings
  /api/library?q=       the National Library brain — live loc.gov search
  /api/weather?lat&lon  live National Weather Service conditions

AARPOTECH — Captain Rick's Personal Tricorder, for his team and
the ground crew of the SS Doober.
"""
import json
import os
import sys
import urllib.parse
import urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

import planet_database
import tricorder_scans

_HERE = os.path.dirname(os.path.abspath(__file__))
BROWSER_UA = ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
              "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36")


def fetch_json(url, timeout=25):
    req = urllib.request.Request(url, headers={"User-Agent": BROWSER_UA,
                                               "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8", "replace"))


def library_search(query, count=8):
    """The National Library brain: live search of the Library of
    Congress public API (loc.gov, no key). Nothing is stored."""
    url = "https://www.loc.gov/search/?q=%s&fo=json&c=%d" % (
        urllib.parse.quote(query), count)
    data = fetch_json(url)
    results = []
    for item in data.get("results", []):
        results.append({
            "title": item.get("title", "Untitled"),
            "url": item.get("url", ""),
            "date": item.get("date", ""),
        })
    return results


def nws_conditions(lat, lon):
    """Live conditions from the National Weather Service for a point."""
    points = fetch_json("https://api.weather.gov/points/%s,%s" % (lat, lon))
    props = points["properties"]
    stations = fetch_json(props["observationStations"])
    station = stations["features"][0]["properties"]["stationIdentifier"]
    obs = fetch_json("https://api.weather.gov/stations/%s/observations/latest" % station)
    o = obs["properties"]
    temp_c = (o.get("temperature") or {}).get("value")
    humidity = (o.get("relativeHumidity") or {}).get("value")
    wind_kmh = (o.get("windSpeed") or {}).get("value")
    return {
        "station": station,
        "radar_station": props.get("radarStation"),
        "description": o.get("textDescription"),
        "temperature_f": round(temp_c * 9 / 5 + 32, 1) if temp_c is not None else None,
        "humidity_percent": round(humidity) if humidity is not None else None,
        "wind_mph": round(wind_kmh * 0.621371, 1) if wind_kmh is not None else None,
    }


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=_HERE, **kwargs)

    def log_message(self, fmt, *args):  # quiet console
        sys.stderr.write("%s - %s\n" % (self.address_string(), fmt % args))

    def _json(self, payload, status=200):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        path, qs = parsed.path, urllib.parse.parse_qs(parsed.query)
        try:
            if path == "/api/planets":
                return self._json({"source": planet_database.SOURCE,
                                   "bodies": planet_database.BODIES})
            if path.startswith("/api/planets/"):
                body = planet_database.get_body(urllib.parse.unquote(path.split("/")[-1]))
                return self._json(body or {"error": "no such body"}, 200 if body else 404)
            if path == "/api/search":
                hits = planet_database.search(qs.get("q", [""])[0])
                return self._json({"results": [h["name"] for h in hits]})
            if path == "/api/simscan":
                kind = qs.get("kind", [""])[0]
                if kind == "radiation":
                    return self._json({"kind": kind, "simulated": True,
                                       "value": tricorder_scans.sim_radiation(), "unit": "uSv/h"})
                if kind == "oxygen":
                    return self._json({"kind": kind, "simulated": True,
                                       "value": tricorder_scans.sim_oxygen(), "unit": "% O2"})
                return self._json({"error": "unknown simscan kind"}, 400)
            if path == "/api/library":
                return self._json({"results": library_search(qs.get("q", [""])[0])})
            if path == "/api/weather":
                lat = qs.get("lat", ["42.6915"])[0]
                lon = qs.get("lon", ["-84.5484"])[0]
                return self._json(nws_conditions(lat, lon))
        except Exception as exc:  # a dead link reports itself, never fakes data
            return self._json({"error": str(exc)}, 502)
        if path == "/":
            self.path = "/tricorder-panel.html"
        return super().do_GET()


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
    server = ThreadingHTTPServer(("0.0.0.0", port), Handler)
    print("Captain Rick's Tricorder is on watch at http://localhost:%d/" % port)
    print("Panel: tricorder-panel.html | Brain: National Library (loc.gov) | Data: NASA + NWS, fetched live.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nTricorder standing down.")


if __name__ == "__main__":
    main()
