# GTA VI map tiles + landmarks from gtadb.org

- Map tiles: GTA VI "Day" map, from https://github.com/rolux/gtadb.org (`maps/tiles/6/day`).
  "GTA VI Map Tiles (CC BY 4.0) — https://map.gtadb.org"
- Landmarks: `map/data/6/landmarks.json` from the same repo.
  "GTA VI Landmarks Data (CC BY 4.0) — https://map.gtadb.org"
- Attribution: gtadb.org and all contributors. License: https://creativecommons.org/licenses/by/4.0/

Changes made by Vice Tracker: tiles re-cut into a {z}/{x}/{y} pyramid cropped to the island (the poster's
legend/credits panel is left out), two extra low zoom levels and preview.webp made by downscaling, zoom 6-8 tiles are the original files; only the ones that had to be re-cut are re-encoded (JPEG quality 95). Landmarks grouped into our own categories.
Landmark positions converted to 0..1 fractions of this map, tags shortened, photos left out.
Source commit: rolux/gtadb.org 2bee6fa (Dec 30, 2026). Built with scripts/gtadb-map-tiles.py and scripts/gtadb-map-landmarks.py.
Built with: python3 scripts/gtadb-map-tiles.py <gtadb>/maps/tiles/6/day map/gtadb-day 2 47,144,176 && python3 scripts/gtadb-map-hd.py map/gtadb-day
Source commit for the Day tiles: rolux/gtadb.org 2bee6fa (Dec 30, 2026).
