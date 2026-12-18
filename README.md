# Vice Tracker data

The remote config for the Vice Tracker app: missions, side quests, collectibles, cheat codes, home screen cards, ads, the launch countdown and the store-update prompt. The app downloads `data.json` from this repo's GitHub Pages site, so editing this file updates every player's app without shipping a new build.

Live file: `https://ayham-em48.github.io/vice-tracker-data/data.json`

The same site also hosts `privacy.html` and `support.html` (linked from the App Store and Play listings) and `index.html`.

## How the app uses it

- The app ships with a copy of this file built in, so it works offline and on first launch.
- On launch, and when the player pulls to refresh on the home screen, it downloads the live file.
- It only switches to the downloaded file if its `version` is **higher** than the one it already has. Otherwise the download is ignored.
- Each player's ticked missions and saved items are stored against item `id`s, on their phone.

## Publishing an update

### With the editor (easiest)

Open the editor at `https://ayham-em48.github.io/vice-tracker-data/admin.html` from any device, or double-click `admin.html` in this folder. The first time, it asks for a GitHub token: create a [fine-grained token](https://github.com/settings/personal-access-tokens/new) for this repo only, with **Contents: Read and write** and **Actions: Read**.

Edit anything, then click **Submit** (or Ctrl+S). The editor:

- sets `version` (+0.1) and `updatedAt` (today) for you,
- checks the file with the same rules as the Action (`scripts/check.mjs`) and, if anything's wrong, lists the problems before pushing. Choose **Go back and fix**, or **Submit anyway** to publish as is: that adds `[submit anyway]` to the commit message, and the Action then reports the problems as warnings instead of blocking the publish,
- commits `data.json` to `main`, follows the **Validate and publish** run, and tells you whether it went live, failed validation, or failed to publish.

The editor covers every section the app reads: story missions by chapter (the **Chapter** field writes the `Chapter N: ` prefix the app's Story page groups by, and the editor warns when a mission has none), side quests, collectibles with their `count`, challenge and milestone groups and their items (add, rename, reorder, remove), cheats with their tag, unlock rule and a **Code coming soon** switch, home cards, ads, the countdown and the update prompt. Milestones and challenge groups show which cheats they unlock.

Ids of published items are locked in the editor. The page is public but does nothing without your token, which stays in your browser and is only sent to GitHub.

### By hand

1. Edit `data.json`. You can do this in the browser: open the file on GitHub, click the pencil icon, edit, commit.
2. Raise `version` by 0.1 (2.1 → 2.2, 2.9 → 3.0) and set `updatedAt` to today's date.
3. Commit to `main`.
4. In the **Actions** tab, wait for **Validate and publish** to go green (about a minute). If it goes red, open the run: it lists exactly what's wrong. Nothing is published until it passes.
5. GitHub Pages caches files for up to 10 minutes. After that, players get the update the next time they open the app or pull to refresh.

## Rules

- **Never change or reuse an `id`.** Players' progress is stored against it. Renaming `story-001` to `story-1` silently un-ticks it for everyone. Change `name` freely instead.
- **Always bump `version`.** Without it, the app ignores the update.
- **Don't delete items players may have ticked.** It loses their progress on those items. The check fails if an `id` disappears and lists which ones; if you really mean it, use **Submit anyway** in the editor (or put `[submit anyway]` in the commit message when editing by hand). Removing a category in the editor also removes its home card. When a pull request removes ids, merge it with **Squash and merge** and keep `[submit anyway]` in the commit title: a regular merge commit doesn't carry it, so the publish fails. To publish after that happens, merge any follow-up commit that doesn't touch `data.json`.
- `id`s are lowercase letters, numbers and dashes, unique across categories, items and cheats. Card ids are separate, so a card can share its category's id (`"id": "story"`, `"categoryId": "story"`).

## Format

Top-level sections, in file order:

| Key          | Required | What it controls |
| ------------ | -------- | ---------------- |
| `version`    | yes      | Bump by 0.1 on every publish. |
| `updatedAt`  | yes      | Date of the update, shown in Settings. |
| `update`     | no       | Store-update pop-up. |
| `cards`      | no       | Home screen cards and their order. |
| `ads`        | no       | Remote ad settings. |
| `countdown`  | no       | Countdown to the game's launch. |
| `categories` | yes      | Missions, side quests and collectibles. |
| `cheats`     | yes      | Cheat codes (use `[]` for none). |

```jsonc
{
  "$schema": "./data.schema.json",   // lets editors autocomplete and check the file
  "version": 1.1,                   // +0.1 on every publish: 1.1, 1.2 ... 1.9, 2.0
  "updatedAt": "2026-10-30",        // YYYY-MM-DD, shown in Settings

  "update": {
    "latestVersion": "1.0.0",       // players on an older app version get an optional "update" prompt
    "minVersion": "1.0.0",          // players below this get a required one
    "androidUrl": "https://play.google.com/store/apps/details?id=com.ayhamem48.vicetracker",
    "iosUrl": "https://apps.apple.com/app/id0000000000",
    "title": "Update available",    // max 40 characters
    "message": "A new version of Vice Tracker is ready ..."   // max 200 characters
  },

  "cards": [
    { "id": "favorites", "type": "favorites", "order": 0, "status": "live" },
    {
      "id": "cheats", "type": "cheats", "order": 1, "status": "live",
      "badge": { "label": "New", "style": "new", "expiresAt": "2026-11-26" }
    },
    {
      "id": "story", "type": "category", "categoryId": "story", "order": 2,
      "status": "partial",
      "notice": "Still being added: more missions every day."
    },
    {
      "id": "collectibles", "type": "category", "categoryId": "collectibles", "order": 4,
      "status": "coming_soon",
      "comingSoonText": "Locations land after launch week."
    }
  ],

  "ads": {
    "enabled": false,               // master switch
    "nativeEvery": 8,               // one native ad every N list items, minimum 4
    "listBanner": false,
    "detailBanner": true
  },

  "countdown": {
    "enabled": true,
    "launchDate": "2026-11-19",     // YYYY-MM-DD
    "game": "GTA 6",
    "outNowLabel": "Out now",       // shown instead of the countdown once the date passes
    "outNowDays": 7                 // for this many days
  },

  "categories": [
    {
      "id": "story",                // permanent
      "name": "Story missions",
      "items": [
        {
          "id": "story-001",        // permanent
          "name": "Prologue",
          "description": "One line shown in the list.",  // optional
          "character": "Michael, Trevor",                // optional: playable character(s)
          "spoiler": true           // optional: name hidden until completed when spoilers are hidden
        }
      ]
    },
    {
      "id": "side",
      "name": "Side quests",
      "items": [
        { "id": "side-001", "name": "Pulling Favors", "character": "Franklin",
          "giver": "Tonya" }        // optional: who gives the quest
      ]
    },
    {
      "id": "collectibles",
      "name": "Collectibles",
      "items": [
        { "id": "col-001", "name": "Letter Scraps (50)", "character": "Any",
          "count": 50 }             // optional: how many there are to find
      ]
    }
  ],

  "cheats": [
    {
      "id": "cheat-001",            // permanent
      "name": "Invincibility",
      "effect": "One line on what it does.",
      "details": "Optional longer notes.",                 // optional
      "codes": { "playstation": "Right, X, Right, ...", "xbox": "Right, A, Right, ..." }  // one or both
    }
  ]
}
```

### Cards

Cards are the stacked cards on the home screen. Without `cards`, the app shows Favorites, one card per category, then Cheats.

- `type`: `favorites`, `cheats`, `challenges` / `milestones` (open that page; hidden while it has nothing), or `category` (which also needs a `categoryId` matching a `categories[].id`).
- `order`: lower shows higher. Favorites is always first.
- `status`:
  - `live` (default): normal.
  - `partial`: open, with `notice` (max 80 characters) as a banner at the top of the list.
  - `coming_soon`: shown but locked, with `comingSoonText` (max 60 characters, default "Coming soon") as the subtitle.
  - `hidden`: not shown.
- `title`: optional, overrides the default card title.
- `badge`: optional. `label` (max 12 characters, empty means no badge), `style` (`new`, `hot` or `info`, default `info`), `expiresAt` (YYYY-MM-DD, the badge disappears after it).

### Challenges and locked cheats

`challenges` lists the in-game challenges by group (Combat, Criminal, ...), each `{ "id", "name", "items": [{ "id", "name", "description" }] }`. Players tick them on the Challenges page. They count towards the overall % (with `completion`, as one line: 70 of 80).

A cheat with an `unlock` rule shows locked (code hidden) until the rule is met:

- `{ "type": "story" }`: every story mission ticked.
- `{ "type": "challenges", "group": "g6-ch-combat", "count": 5 }`: 5 challenges ticked in that group. Leave out `group` to count across all groups.
- `{ "type": "milestone", "id": "g6-ms-body-armor" }`: that milestone ticked on the Milestones page.

`milestones` has the same shape as `challenges`: groups of goals that each unlock one cheat (Complete 100 workouts, Find 10 watches, ...). Cheats are never ticked on themselves.

A cheat with an `unlock` rule may have empty `codes` (`{}`) until the code is known; the app shows "Code not confirmed yet". App builds before 1.1 ignore `challenges`, `milestones` and `unlock`, and show every cheat unlocked, so cheats without codes show "Not on this console" there. Publish those only once the build with Challenges is live.

### 100% checklist (overall %)

`completion` copies the game's own 100% Completion list (Progress > Stats > 100% Completion), so the app's overall % matches the game's:

- `lines`: one per checklist line, `{ "id", "name", "group", "weight", "need", "source" }`. `weight` is the percent the line is worth; all weights add up to 100 (story 50). `source` is exactly one of `{ "category": "story" }` (missions ticked), `{ "item": "<id>" }` (a collectible's or activity's count), `{ "completeOf": [ids] }` (how many of those are complete, e.g. 15 of 18 card sets) or `{ "challenges": true }`.
- `partial`: `true` (default) gives a half-done line half its weight; `false` counts a line only once it's met.
- `activities`: counters for lines the rest of the app doesn't track (vaults, stunts, animals...), `{ "id", "name", "count", "description" }`. Players count them like collectibles.
- `lists`: tickable lists, `{ "id", "unit", "groups": [{ "id", "name", "items" }] }`, used by a `{ "list": "gangs" }` source (the 39 gang hideouts by gang). A group can name its side quest with `quest` (an item id), so the app shows which quest the list belongs to; `car-deliveries` holds Moses's 7 cars and Randy's Wish List (16 plus 6 later requests), each car ticked on its own and counted in Optional tasks through a `list` part of its `sum`.
- Two more sources: `{ "list": "<id>" }` (items ticked in a list) and `{ "sum": [sources] }` (several added up, each with an optional `name`; optional tasks by type). A line can have a `description`, shown on its page.

Home (app 1.2+) follows the game's sections through the `cards` block: a card's `section` puts it under that heading (cards in a row with the same section are grouped, and the heading shows their share), `lines` lists the completion lines it covers (its % pill), and a `checklist` card (`title`, `icon`, `lines`) opens a page with those lines. Cheat codes go first with the lowest `order` after Favorites. Older builds skip checklist cards and ignore the new fields.

App builds before 1.2 ignore `completion` and keep counting every mission, side quest, collectible, challenge and milestone equally. The admin editor keeps the block when saving and can set a card's section, but doesn't edit lines, lists or activities yet; edit those by hand.

### Ads

Missing or invalid values fall back to the defaults: `enabled: true`, `nativeEvery: 6`, `listBanner: true`, `detailBanner: true`.

`data.schema.json` describes the format, so editors like VS Code autocomplete fields and flag mistakes while you type.

## Checking locally (optional)

With Node.js installed:

```bash
node scripts/validate.mjs                    # checks data.json
node scripts/validate.mjs old-data.json      # also checks version went up and no ids vanished
```
