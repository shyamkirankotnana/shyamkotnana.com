# Shared data for the tools

| File | What | Source and licence |
| --- | --- | --- |
| `india-states.geojson` | Simplified state and UT boundaries of India (official outline) | DataMeet maps, States/Admin2 (github.com/datameet/maps), MIT |
| `ritu-calendar.json` | Telugu months and ritus for 2026-28, IMD normal monsoon dates, typical crop seasons by region | Sources listed inside the file under `meta.sources` |
| `mumbai-locals.json` | Mumbai Suburban Railway stations (123) and timetable (3,255 trains: Western, Central, Harbour, Trans-Harbour, Port), with a fast/slow flag | Derived from the community-maintained, unofficial [TracksideTransport/Mumbai-Suburban-Rail-GTFS](https://github.com/TracksideTransport/Mumbai-Suburban-Rail-GTFS) feed (version inside `meta.feed_version`). **ODbL 1.0**: station coordinates © OpenStreetMap contributors; station names and codes from Wikipedia (CC BY-SA 4.0); timetable facts from Central Railway and Western Railway public time tables. This derived database is offered under ODbL 1.0. Rebuild with `build/mumbai_locals.py`. |

## mumbai-locals.json format

- `stations[i]`: `{code, name, lat, lng, lines[]}` (lines: W Western, C Central, H Harbour, T Trans-Harbour, P Port)
- `routes[i]`: `{id, line, ac, name}`
- `services[i]`: `{id, days[Mon..Sun], start, end, added[], removed[]}` (dates `YYYYMMDD`; `added`/`removed` are holiday swaps)
- `trips[i]`: `[routeIndex, trainNumber, serviceIndex, direction, fast, [stationIndex, minutes, stationIndex, minutes, ...]]`
  - `direction` 1 = towards the city terminus (Churchgate, CSMT, Thane on Trans-Harbour), 0 = away from it
  - `fast` 1 = the train skips two or more stations
  - `minutes` = minutes after midnight of the service day, Asia/Kolkata; values of 1440 and more are after midnight
- `lines[k].patterns`: ordered station-index lists (city terminus first) for drawing line diagrams

Not live: these are scheduled times. Trains can run late or be cancelled.
