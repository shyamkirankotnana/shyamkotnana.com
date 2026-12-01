"""Convert the TracksideTransport Mumbai Suburban GTFS feed into one compact JSON
for the browser tool (tools/assets/mumbai-locals.json).

Usage: python3 build_locals.py <gtfs_dir> <out.json>
"""
import csv, json, math, sys, collections

src, out = sys.argv[1], sys.argv[2]
rd = lambda f: list(csv.DictReader(open(f"{src}/{f}", encoding="utf-8")))

stops = rd("stops.txt")
routes = rd("routes.txt")
trips = rd("trips.txt")
stimes = rd("stop_times.txt")
cal = rd("calendar.txt")
caldates = rd("calendar_dates.txt")
feed = rd("feed_info.txt")[0]

def hm(t):
    h, m, s = map(int, t.split(":"))
    return h * 60 + m + (1 if s >= 30 else 0)

# --- stations (index order = alphabetical by code for stability)
stops.sort(key=lambda s: s["stop_id"])
sidx = {s["stop_id"]: i for i, s in enumerate(stops)}

# --- routes / lines
LINE_OF = {
    "WR_WESTERN": "W", "WR_WESTERN_AC": "W",
    "CR_CENTRAL": "C", "CR_CENTRAL_AC": "C",
    "CR_HARBOUR": "H", "CR_HARBOUR_AC": "H",
    "CR_TRANSHARBOUR": "T", "CR_PORT": "P",
}
LINES = {
    "W": {"name": "Western", "color": "#EF4A27", "text": "#FFFFFF", "south": "Churchgate"},
    "C": {"name": "Central", "color": "#34B556", "text": "#FFFFFF", "south": "CSMT"},
    "H": {"name": "Harbour", "color": "#5664AE", "text": "#FFFFFF", "south": "CSMT"},
    "T": {"name": "Trans-Harbour", "color": "#EBAB27", "text": "#170B26", "south": "Thane"},
    "P": {"name": "Port", "color": "#F06291", "text": "#170B26", "south": "Nerul"},
}
ridx = {r["route_id"]: i for i, r in enumerate(routes)}
route_out = [
    {"id": r["route_id"], "line": LINE_OF[r["route_id"]], "ac": r["route_id"].endswith("_AC"),
     "name": r["route_long_name"]}
    for r in routes
]

# --- services
DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]
svc_ids = [c["service_id"] for c in cal]
svcidx = {s: i for i, s in enumerate(svc_ids)}
services = []
for c in cal:
    services.append({
        "id": c["service_id"],
        "days": [int(c[d]) for d in DAYS],  # Mon..Sun
        "start": c["start_date"], "end": c["end_date"],
        "added": sorted(d["date"] for d in caldates if d["service_id"] == c["service_id"] and d["exception_type"] == "1"),
        "removed": sorted(d["date"] for d in caldates if d["service_id"] == c["service_id"] and d["exception_type"] == "2"),
    })

# --- stop times grouped by trip
by_trip = collections.defaultdict(list)
for r in stimes:
    by_trip[r["trip_id"]].append(r)
for v in by_trip.values():
    v.sort(key=lambda r: int(r["stop_sequence"]))

# --- edge graph per line to detect skipped stations (fast trains)
edges = collections.defaultdict(dict)  # line -> {(a,b): dist}
for t in trips:
    line = LINE_OF[t["route_id"]]
    seq = by_trip[t["trip_id"]]
    for a, b in zip(seq, seq[1:]):
        d = float(b["shape_dist_traveled"]) - float(a["shape_dist_traveled"])
        key = (a["stop_id"], b["stop_id"])
        edges[line][key] = min(d, edges[line].get(key, 1e9))

adj = {line: collections.defaultdict(list) for line in edges}
for line, es in edges.items():
    for (a, b), d in es.items():
        adj[line][a].append((b, d))

def skipped(line, a, b, d):
    """Return the stations a train skips between consecutive stops a->b (empty if none).
    Finds the path with the most hops from a to b whose length matches d within 8%."""
    best = []
    stack = [(a, 0.0, [])]
    while stack:
        node, dist, path = stack.pop()
        if len(path) > 25 or dist > d * 1.08 + 0.3:
            continue
        for nxt, dd in adj[line][node]:
            if nxt == b:
                tot = dist + dd
                if abs(tot - d) <= d * 0.08 + 0.3 and len(path) > len(best):
                    best = path
            elif nxt not in path and nxt != a:
                stack.append((nxt, dist + dd, path + [nxt]))
    return best

skip_cache = {}
trip_out = []
fast_count = 0
for t in trips:
    line = LINE_OF[t["route_id"]]
    seq = by_trip[t["trip_id"]]
    flat = []
    skips = 0
    for i, r in enumerate(seq):
        flat += [sidx[r["stop_id"]], hm(r["departure_time"] if i < len(seq) - 1 else r["arrival_time"])]
    for a, b in zip(seq, seq[1:]):
        key = (line, a["stop_id"], b["stop_id"])
        if key not in skip_cache:
            d = float(b["shape_dist_traveled"]) - float(a["shape_dist_traveled"])
            skip_cache[key] = skipped(line, a["stop_id"], b["stop_id"], d)
        skips += len(skip_cache[key])
    fast = skips >= 2
    fast_count += fast
    trip_out.append([
        ridx[t["route_id"]],            # 0 route index
        t["trip_short_name"],           # 1 train number
        svcidx[t["service_id"]],        # 2 service index
        int(t["direction_id"]),         # 3 direction (0 = away from the city terminus, 1 = towards it)
        1 if fast else 0,               # 4 fast flag (skips 2+ stations)
        flat,                           # 5 [stationIdx, minutesSinceMidnight, ...] (minutes can exceed 1440 after midnight)
    ])

# --- which lines serve each station, and an ordered "all stations" list per line for diagrams
serves = collections.defaultdict(set)
for t in trip_out:
    line = route_out[t[0]]["line"]
    for i in range(0, len(t[5]), 2):
        serves[t[5][i]].add(line)

def line_order(line):
    """Longest-chain ordering of stations per branch, from the edge graph (slow-train edges only)."""
    es = edges[line]
    local = {k: v for k, v in es.items() if not skip_cache.get((line,) + k)}
    branches = []
    # pick trips with the most stops for each distinct terminal pair, direction 1 (towards city), as branch patterns
    seen = set()
    cands = sorted((t for t in trips if LINE_OF[t["route_id"]] == line and not t["route_id"].endswith("_AC")),
                   key=lambda t: -len(by_trip[t["trip_id"]]))
    for t in cands:
        seq = [r["stop_id"] for r in by_trip[t["trip_id"]]]
        if t["direction_id"] == "0":
            seq = seq[::-1]
        if any(set(seq) <= s for s in seen):
            continue
        # only keep all-stations patterns
        if any(skip_cache.get((line, a, b)) for a, b in zip(seq, seq[1:])) and any(
                skip_cache.get((line, b, a)) for a, b in zip(seq, seq[1:])):
            pass
        seen.add(frozenset(seq))
        branches.append(seq[::-1])  # city terminus first
        if len(branches) >= 4:
            break
    return branches

lines_out = {}
for k, v in LINES.items():
    lines_out[k] = dict(v, patterns=[[sidx[s] for s in b] for b in line_order(k)])

stations_out = [
    {"code": s["stop_id"], "name": s["stop_name"], "lat": round(float(s["stop_lat"]), 5),
     "lng": round(float(s["stop_lon"]), 5), "lines": sorted(serves[i])}
    for i, s in enumerate(stops)
]

data = {
    "meta": {
        "title": "Mumbai Suburban Railway timetable (compact)",
        "feed_version": feed["feed_version"],
        "valid_from": feed["feed_start_date"], "valid_to": feed["feed_end_date"],
        "timezone": "Asia/Kolkata",
        "source": "TracksideTransport/Mumbai-Suburban-Rail-GTFS (community-maintained, unofficial)",
        "source_url": "https://github.com/TracksideTransport/Mumbai-Suburban-Rail-GTFS",
        "licence": "ODbL 1.0. Station coordinates © OpenStreetMap contributors (ODbL 1.0); station names and codes from Wikipedia (CC BY-SA 4.0); timetable facts from Central Railway and Western Railway public time tables.",
        "disclaimer": "Unofficial, timetable-based, not live. Trains can run late or be cancelled. Check station displays, announcements or the RailOne app before you travel.",
        "trip_format": ["routeIndex", "trainNumber", "serviceIndex", "direction(1=towards city terminus)", "fast(skips 2+ stations)", "[stationIndex, minutesSinceMidnight, ...]"],
        "fast_trips": fast_count,
    },
    "lines": lines_out,
    "routes": route_out,
    "services": services,
    "stations": stations_out,
    "trips": trip_out,
}
json.dump(data, open(out, "w"), ensure_ascii=False, separators=(",", ":"))
print("stations", len(stations_out), "trips", len(trip_out), "fast", fast_count)
