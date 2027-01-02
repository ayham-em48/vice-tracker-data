# Collectible spots for the map (Jan 2, 2027)

All positions are 0-1 fractions of our gtadb Day map crop (same as `pins`), taken from
gtadb's CC BY landmark positions. Nothing here is copied from another site's map pins.
Written descriptions come from PowerPyx and Gfinity guides; each spot keeps its `hint` text.

`sure` tells the app how to draw a spot:
- `exact`: gtadb has this very spot (the scan or object itself). Normal pin.
- `near`: pinned on the named shop or building the guide names. The item is in or beside it.
- `area`: only the district is known. The pin sits on that district, so show it as a faded "area" pin and lean on the hint.
- `none`: no pin, list only (with the hint).

| File | Set | Total | exact | near | area | none |
|---|---|---|---|---|---|---|
| waink-spots.json | WAiNK scans | 103 | 65 | 15 | 20 | 3 |
| magazine-spots.json | Magazines, books, comics | 27 | 0 | 21 | 5 | 1 |
| card-spots.json | 18 card sets | 480 | 0 | 92 | 368 | 20 |
| stunt-spots.json | Stunt jumps | 130 | 0 | 17 | 91 | 22 |
| character-spots.json | Side quest people (Moses, Randy, Brian, Mandy...) | 16 | 16 | | | |

Notes
- WAiNK: PowerPyx counts 108; the 100% needs 100. We have 103 named ones.
- Magazines: 27 fixed pickups; the 100% line counts 30 with Book Swaps.
- Cards: guides mostly say "garage in Waning Sands", so most cards are area level only.
- Stunts: only stunt jumps (130). Under the Bridges (202), Knife Flights (40) and Base Jumps (25) are not in.
- Moses cars pin to L348 Watkins Auto Parts (Port Gellhorn), Randy to L3743 Leonida Auto World (Balsero).

Rebuild: `python3 build_waink.py waink-spots.json`, `python3 build_mags.py magazine-spots.json`,
`python3 match_spots.py sources/cards card-spots.json`, `python3 match_spots.py sources/stunts stunt-spots.json`
(needs gtadb's map/data/6/landmarks.json at /tmp/gtadbsrc/...).
