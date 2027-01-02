// The rules data.json must pass. Used by scripts/validate.mjs (the GitHub Action) and by admin.html,
// so the editor flags exactly what the Action would reject.
// Pass the live file as prev to also check that the version went up and no ids vanished.

// Versions go up in steps of 0.1 (2.1, 2.2, ... 2.9, 3.0). It's a plain number, so 2.10 would equal 2.1.
export const nextVersion = v => (Math.round(v * 10) + 1) / 10;

export function check(data, prev) {
  const errors = [];
  const fail = msg => errors.push(msg);
  const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
  const DATE = /^\d{4}-\d{2}-\d{2}$/;
  const seen = new Map();

  function checkId(id, where) {
    if (typeof id !== 'string' || !ID.test(id)) return fail(`${where}: id "${id}" must be lowercase letters, numbers and dashes`);
    if (seen.has(id)) return fail(`${where}: id "${id}" is already used by ${seen.get(id)}`);
    seen.set(id, where);
  }
  const text = (v, where, field) => {
    if (typeof v !== 'string' || !v.trim()) fail(`${where}: "${field}" is missing or empty`);
  };

  // At most one decimal place, so the version can always be bumped by exactly 0.1.
  const oneDecimal =v => typeof v === 'number' && Number.isFinite(v) && Math.abs(v * 10 - Math.round(v * 10)) < 1e-9;
  if (!oneDecimal(data.version) || data.version < 1) fail('"version" must be a number like 2.1, 1 or higher, with at most one decimal place');
  if (typeof data.updatedAt !== 'string' || !DATE.test(data.updatedAt)) fail('"updatedAt" must be a date like 2026-10-24');

  if (!Array.isArray(data.categories) || !data.categories.length) fail('"categories" must be a non-empty list');
  for (const [ci, cat] of (data.categories ?? []).entries()) {
    const where = `categories[${ci}] (${cat?.name ?? '?'})`;
    checkId(cat?.id, where);
    text(cat?.name, where, 'name');
    if (!Array.isArray(cat?.items)) { fail(`${where}: "items" must be a list`); continue; }
    for (const [ii, item] of cat.items.entries()) {
      const at = `${where} > items[${ii}] (${item?.name ?? '?'})`;
      checkId(item?.id, at);
      text(item?.name, at, 'name');
      if (item?.description !== undefined && typeof item.description !== 'string') fail(`${at}: "description" must be text`);
      if (item?.spoiler !== undefined && typeof item.spoiler !== 'boolean') fail(`${at}: "spoiler" must be true or false`);
      for (const f of ['character', 'giver']) if (item?.[f] !== undefined) text(item[f], at, f);
      if (item?.count !== undefined && !(Number.isInteger(item.count) && item.count >= 1)) fail(`${at}: "count" must be a whole number, 1 or higher`);
      if (item?.pins !== undefined) {
        if (!Array.isArray(item.pins)) fail(`${at}: "pins" must be a list`);
        else item.pins.forEach((p, pi) => {
          const ok = v => typeof v === 'number' && v >= 0 && v <= 1;
          if (!ok(p?.x) || !ok(p?.y)) fail(`${at}: pins[${pi}] needs x and y between 0 and 1`);
          if (p?.label !== undefined) text(p.label, `${at} > pins[${pi}]`, 'label');
        });
      }
    }
  }

  // Challenges and milestones: groups of tickable in-game goals, same shape. Both optional.
  const groupSize = new Map();
  const milestoneIds = new Set();
  for (const key of ['challenges', 'milestones']) {
    if (data[key] === undefined) continue;
    if (!Array.isArray(data[key])) { fail(`"${key}" must be a list`); continue; }
    for (const [gi, g] of data[key].entries()) {
      const where = `${key}[${gi}] (${g?.name ?? '?'})`;
      checkId(g?.id, where);
      text(g?.name, where, 'name');
      if (!Array.isArray(g?.items)) { fail(`${where}: "items" must be a list`); continue; }
      if (key === 'challenges') groupSize.set(g.id, g.items.length);
      for (const [ii, item] of g.items.entries()) {
        if (key === 'milestones') milestoneIds.add(item?.id);
        const at = `${where} > items[${ii}] (${item?.name ?? '?'})`;
        checkId(item?.id, at);
        text(item?.name, at, 'name');
        if (item?.description !== undefined && typeof item.description !== 'string') fail(`${at}: "description" must be text`);
      }
    }
  }
  const allChallenges = [...groupSize.values()].reduce((a, b) => a + b, 0);

  if (!Array.isArray(data.cheats)) fail('"cheats" must be a list (use [] for none)');
  for (const [i, c] of (data.cheats ?? []).entries()) {
    const at = `cheats[${i}] (${c?.name ?? '?'})`;
    checkId(c?.id, at);
    text(c?.name, at, 'name');
    text(c?.effect, at, 'effect');
    if (c?.tag !== undefined && !['unofficial', 'verified'].includes(c.tag)) fail(`${at}: "tag" must be unofficial or verified`);
    const u = c?.unlock;
    if (u !== undefined) {
      if (!u || typeof u !== 'object') fail(`${at}: "unlock" must be an object`);
      else if (u.type === 'story') {
        // nothing else to check
      } else if (u.type === 'milestone') {
        if (!milestoneIds.has(u.id)) fail(`${at}: "unlock.id" "${u.id}" doesn't match any milestone (milestones[].items[].id)`);
      } else if (u.type === 'challenges') {
        const max = u.group === undefined ? allChallenges : groupSize.get(u.group);
        if (u.group !== undefined && max === undefined) fail(`${at}: "unlock.group" "${u.group}" doesn't match any challenges[].id`);
        else if (!(Number.isInteger(u.count) && u.count >= 1 && u.count <= max)) fail(`${at}: "unlock.count" must be a whole number from 1 to ${max}`);
      } else fail(`${at}: "unlock.type" must be story, challenges or milestone`);
    }
    const codes = c?.codes ?? {};
    const platforms = Object.keys(codes);
    // A locked cheat may be listed before its code is known; the app shows "Code not confirmed yet".
    if (!platforms.length && u === undefined) fail(`${at}: "codes" needs at least one of playstation / xbox`);
    for (const p of platforms) {
      if (p !== 'playstation' && p !== 'xbox') fail(`${at}: unknown platform "${p}" (use playstation or xbox)`);
      else text(codes[p], at, `codes.${p}`);
    }
  }

  // Home screen cards. Card ids are their own namespace, so they may match category ids.
  const CARD_TYPES = ['favorites', 'category', 'cheats', 'challenges', 'milestones', 'checklist'];
  const lineIds = new Set(Array.isArray(data.completion?.lines) ? data.completion.lines.map(l => l?.id) : []);
  const STATUSES = ['live', 'partial', 'coming_soon', 'hidden'];
  const BADGE_STYLES = ['new', 'hot', 'info'];
  const categoryIds = new Set((data.categories ?? []).map(c => c?.id));
  const maxLen = (v, n, at, field) => {
    if (v === undefined) return;
    if (typeof v !== 'string') fail(`${at}: "${field}" must be text`);
    else if (v.length > n) fail(`${at}: "${field}" is ${v.length} characters, max ${n}`);
  };
  if (data.cards !== undefined) {
    if (!Array.isArray(data.cards)) fail('"cards" must be a list');
    const cardIds = new Set();
    for (const [i, card] of (Array.isArray(data.cards) ? data.cards : []).entries()) {
      const at = `cards[${i}] (${card?.id ?? '?'})`;
      if (typeof card?.id !== 'string' || !ID.test(card.id)) fail(`${at}: id must be lowercase letters, numbers and dashes`);
      else if (cardIds.has(card.id)) fail(`${at}: card id "${card.id}" is used twice`);
      else cardIds.add(card.id);
      if (!CARD_TYPES.includes(card?.type)) fail(`${at}: "type" must be one of ${CARD_TYPES.join(', ')}`);
      if (card?.type === 'category' && !categoryIds.has(card.categoryId)) fail(`${at}: "categoryId" "${card.categoryId}" doesn't match any category id`);
      if (!Number.isInteger(card?.order)) fail(`${at}: "order" must be a whole number`);
      if (card?.status !== undefined && !STATUSES.includes(card.status)) fail(`${at}: "status" must be one of ${STATUSES.join(', ')}`);
      maxLen(card?.notice, 80, at, 'notice');
      maxLen(card?.comingSoonText, 60, at, 'comingSoonText');
      if (card?.title !== undefined) text(card.title, at, 'title');
      maxLen(card?.section, 40, at, 'section');
      if (card?.icon !== undefined && (typeof card.icon !== 'string' || !/^[a-z0-9-]+$/.test(card.icon))) fail(`${at}: "icon" must be an Ionicons name like "cash" or "flag-outline"`);
      if (card?.lines !== undefined) {
        if (!Array.isArray(card.lines)) fail(`${at}: "lines" must be a list of completion line ids`);
        else for (const id of card.lines) if (!lineIds.has(id)) fail(`${at}: line "${id}" doesn't match any completion.lines[].id`);
      }
      if (card?.type === 'checklist' && !(Array.isArray(card.lines) && card.lines.length)) fail(`${at}: a checklist card needs "lines"`);
      if (card?.type === 'checklist' && card.title === undefined) fail(`${at}: a checklist card needs a "title"`);
      const b = card?.badge;
      if (b !== undefined) {
        maxLen(b?.label, 12, at, 'badge.label');
        if (b?.style !== undefined && !BADGE_STYLES.includes(b.style)) fail(`${at}: "badge.style" must be one of ${BADGE_STYLES.join(', ')}`);
        if (b?.expiresAt !== undefined && (typeof b.expiresAt !== 'string' || !DATE.test(b.expiresAt))) fail(`${at}: "badge.expiresAt" must be a date like 2026-11-26`);
      }
    }
  }

  // The game's 100% checklist: weighted lines, plus counters (activities) for lines tracked nowhere else.
  if (data.completion !== undefined) {
    const c = data.completion;
    if (typeof c !== 'object' || c === null || Array.isArray(c)) fail('"completion" must be an object');
    else {
      if (c.partial !== undefined && typeof c.partial !== 'boolean') fail('completion: "partial" must be true or false');
      const counted = new Set((data.categories ?? []).filter(cat => cat?.id?.includes('collect')).flatMap(cat => cat.items ?? []).map(i => i?.id));
      if (c.activities !== undefined && !Array.isArray(c.activities)) fail('completion: "activities" must be a list');
      for (const [ai, item] of (Array.isArray(c.activities) ? c.activities : []).entries()) {
        const at = `completion > activities[${ai}] (${item?.name ?? '?'})`;
        checkId(item?.id, at);
        text(item?.name, at, 'name');
        if (item?.description !== undefined && typeof item.description !== 'string') fail(`${at}: "description" must be text`);
        if (!(Number.isInteger(item?.count) && item.count >= 1)) fail(`${at}: "count" must be a whole number, 1 or higher`);
        counted.add(item?.id);
      }
      const listIds = new Set();
      if (c.lists !== undefined && !Array.isArray(c.lists)) fail('completion: "lists" must be a list');
      for (const [li, list] of (Array.isArray(c.lists) ? c.lists : []).entries()) {
        const at = `completion > lists[${li}] (${list?.id ?? '?'})`;
        if (typeof list?.id !== 'string' || !ID.test(list.id)) fail(`${at}: id must be lowercase letters, numbers and dashes`);
        else listIds.add(list.id);
        if (list?.unit !== undefined) text(list.unit, at, 'unit');
        if (!Array.isArray(list?.groups) || !list.groups.length) { fail(`${at}: "groups" must be a non-empty list`); continue; }
        for (const [gi, g] of list.groups.entries()) {
          const gat = `${at} > groups[${gi}] (${g?.name ?? '?'})`;
          checkId(g?.id, gat);
          text(g?.name, gat, 'name');
          if (g?.quest !== undefined && !(data.categories ?? []).some(cat => (cat?.items ?? []).some(i => i?.id === g.quest))) fail(`${gat}: "quest" "${g.quest}" doesn't match any item id`);
          if (!Array.isArray(g?.items) || !g.items.length) { fail(`${gat}: "items" must be a non-empty list`); continue; }
          for (const [ii, item] of g.items.entries()) {
            const iat = `${gat} > items[${ii}] (${item?.name ?? '?'})`;
            checkId(item?.id, iat);
            text(item?.name, iat, 'name');
            if (item?.description !== undefined && typeof item.description !== 'string') fail(`${iat}: "description" must be text`);
          }
        }
      }
      const categoryIds = new Set((data.categories ?? []).map(cat => cat?.id));
      const challengeIds = new Set((Array.isArray(data.challenges) ? data.challenges : []).flatMap(g => g?.items ?? []).map(i => i?.id));
      if (!Array.isArray(c.lines) || !c.lines.length) fail('completion: "lines" must be a non-empty list');
      let total = 0;
      for (const [li, line] of (Array.isArray(c.lines) ? c.lines : []).entries()) {
        const at = `completion > lines[${li}] (${line?.name ?? '?'})`;
        checkId(line?.id, at);
        text(line?.name, at, 'name');
        text(line?.group, at, 'group');
        if (!(typeof line?.weight === 'number' && line.weight > 0)) fail(`${at}: "weight" must be a number above 0`);
        else total += line.weight;
        if (!(Number.isInteger(line?.need) && line.need >= 1)) fail(`${at}: "need" must be a whole number, 1 or higher`);
        if (line?.description !== undefined && typeof line.description !== 'string') fail(`${at}: "description" must be text`);
        checkSource(line?.source ?? {}, at, line?.need, true);
      }
      function checkSource(src, at, need, top) {
        const kinds = ['category', 'item', 'completeOf', 'challenges', 'list', 'sum'].filter(k => src[k] !== undefined);
        if (kinds.length !== 1) return fail(`${at}: "source" needs exactly one of category, item, completeOf, challenges, list, sum`);
        if (src.name !== undefined) text(src.name, at, 'source name');
        if (src.list !== undefined && !listIds.has(src.list)) fail(`${at}: source list "${src.list}" doesn't match any completion.lists[].id`);
        if (src.sum !== undefined) {
          if (!top) fail(`${at}: a "sum" can't be inside another sum`);
          else if (!Array.isArray(src.sum) || !src.sum.length) fail(`${at}: "sum" must be a non-empty list of sources`);
          else src.sum.forEach((part, pi) => checkSource(part ?? {}, `${at} > sum[${pi}]`, undefined, false));
        }
        const line = { need };
        if (src.category !== undefined && !categoryIds.has(src.category)) fail(`${at}: source category "${src.category}" doesn't match any categories[].id`);
        if (src.item !== undefined && !counted.has(src.item)) fail(`${at}: source item "${src.item}" isn't a collectible or a completion activity`);
        if (src.completeOf !== undefined) {
          if (!Array.isArray(src.completeOf) || !src.completeOf.length) fail(`${at}: "completeOf" must be a non-empty list of item ids`);
          else for (const id of src.completeOf) if (!counted.has(id)) fail(`${at}: completeOf "${id}" isn't a collectible or a completion activity`);
          if (Array.isArray(src.completeOf) && Number.isInteger(line?.need) && line.need > src.completeOf.length) fail(`${at}: "need" is more than the ${src.completeOf.length} items in completeOf`);
        }
        if (src.challenges !== undefined) {
          if (src.challenges !== true) fail(`${at}: "challenges" must be true`);
          else if (Number.isInteger(line?.need) && line.need > challengeIds.size) fail(`${at}: "need" is more than the ${challengeIds.size} challenges`);
        }
      }
      if (total && Math.abs(total - 100) > 1e-9) fail(`completion: line weights add up to ${total}, not 100`);
    }
  }

  // The in-app map: one image (plus optional tiles) and its size in pixels.
  if (data.mapImage !== undefined) {
    const m = data.mapImage;
    const https = v => typeof v === 'string' && v.startsWith('https://');
    if (typeof m !== 'object' || m === null || Array.isArray(m)) fail('"mapImage" must be an object');
    else {
      if (!https(m.image)) fail('mapImage: "image" must be an https:// link');
      for (const f of ['width', 'height']) if (!(Number.isInteger(m[f]) && m[f] >= 256)) fail(`mapImage: "${f}" must be a whole number of pixels, 256 or more`);
      if (m.tiles !== undefined && !(https(m.tiles) && /\{z\}.*\{x\}.*\{y\}/.test(m.tiles))) fail('mapImage: "tiles" must be an https:// link with {z}, {x} and {y}');
      if (m.tilesHD !== undefined && !(https(m.tilesHD) && /\{z\}.*\{x\}.*\{y\}/.test(m.tilesHD))) fail('mapImage: "tilesHD" must be an https:// link with {z}, {x} and {y}');
      if (m.tileSize !== undefined && !(Number.isInteger(m.tileSize) && m.tileSize >= 128)) fail('mapImage: "tileSize" must be a whole number, 128 or more');
      if (m.home !== undefined && typeof m.home !== 'boolean') fail('mapImage: "home" must be true or false');
      if (m.enabled !== undefined && typeof m.enabled !== 'boolean') fail('mapImage: "enabled" must be true or false');
      if (m.landmarks !== undefined && !https(m.landmarks)) fail('mapImage: "landmarks" must be an https:// link');
      if (m.spots !== undefined && !https(m.spots)) fail('mapImage: "spots" must be an https:// link');
      if (m.creditUrl !== undefined && !https(m.creditUrl)) fail('mapImage: "creditUrl" must be an https:// link');
      if (m.accessMinutes !== undefined && !(Number.isInteger(m.accessMinutes) && m.accessMinutes >= 0 && m.accessMinutes <= 1440)) fail('mapImage: "accessMinutes" must be a whole number of minutes, 0 to 1440');
      maxLen(m.title, 40, 'mapImage', 'title');
      maxLen(m.credit, 100, 'mapImage', 'credit');
    }
  }

  if (data.ads !== undefined) {
    const ads = data.ads;
    if (typeof ads !== 'object' || ads === null || Array.isArray(ads)) fail('"ads" must be an object');
    else {
      for (const f of ['enabled', 'listBanner', 'detailBanner']) if (ads[f] !== undefined && typeof ads[f] !== 'boolean') fail(`ads: "${f}" must be true or false`);
      if (ads.nativeEvery !== undefined && !(Number.isInteger(ads.nativeEvery) && ads.nativeEvery >= 4)) fail('ads: "nativeEvery" must be a whole number, 4 or higher');
    }
  }

  if (prev) {
    if (data.version <= prev.version) fail(`"version" is ${data.version} but the live file is already ${prev.version}: bump it to ${nextVersion(prev.version)} or the app will ignore this update`);
    const ids = p => [
      ...p.categories.flatMap(c => [c.id, ...c.items.map(i => i.id)]),
      ...[...(Array.isArray(p.challenges) ? p.challenges : []), ...(Array.isArray(p.milestones) ? p.milestones : [])].flatMap(g => [g.id, ...g.items.map(i => i.id)]),
      ...p.cheats.map(c => c.id),
      ...(Array.isArray(p.completion?.activities) ? p.completion.activities.map(i => i.id) : []),
      ...(Array.isArray(p.completion?.lists) ? p.completion.lists.flatMap(l => (l.groups ?? []).flatMap(g => [g.id, ...(g.items ?? []).map(i => i.id)])) : []),
    ];
    const now = new Set(ids(data));
    const gone = ids(prev).filter(id => !now.has(id));
    if (gone.length) fail(`these ids were removed or renamed, which wipes players' progress on them: ${gone.join(', ')}`);
  }

  return errors;
}
