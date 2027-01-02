# Collectible pins

Puts the game's collectibles on the gtadb map. The locations come from written guides (see the `where` text); no guide's map coordinates were copied. Each spot is matched by name to a gtadb landmark (`map/gtadb-day/landmarks.json`).

- `waink.txt`, `manual.txt`: spots placed by hand on a gtadb landmark (`label|landmark id|precision|where|dx,dy`).
- `cards.txt`, `others.txt`, `flamingos.txt`: guide descriptions (`label|district|where`), matched by `place.js`.
- `build.js` writes `test/collectible-pins.json` (every known spot, placed or not) and adds the placed ones as `pins` to the test data file.

Precision: `exact` = gtadb names the object itself; `near` = at the named gtadb building or business; `street` = on the named street; `approx` = placed by hand near a named island, coast or landmark; `area` = only the district is known, so there's no pin yet.

    cd scripts/collectibles
    for f in cards others flamingos; do node place.js $f.txt; done
    node build.js ../../test/data-map-test.json ../../test/data-map-test.json ../../test/collectible-pins.json
