import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.join(__dirname, 'public');
const FALLBACK_PATH = path.join(PUBLIC_DIR, 'data', 'fallback.json');
const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.HOST || '127.0.0.1';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
};

const CACHE_TTL = {
  giveaways: 5 * 60 * 1000,
  deals: 5 * 60 * 1000,
  news: 10 * 60 * 1000,
};

const cache = {
  giveaways: { data: null, expiresAt: 0, updatedAt: null },
  deals: { data: null, expiresAt: 0, updatedAt: null },
  news: { data: null, expiresAt: 0, updatedAt: null },
};

const sourceHealth = {
  gamerpower: { name: 'GamerPower API', category: 'Giveaways', status: 'idle', count: 0, updatedAt: null, error: null },
  epic: { name: 'Epic Games Store', category: 'Weekly Freebies', status: 'idle', count: 0, updatedAt: null, error: null },
  cheapshark: { name: 'CheapShark API', category: '100% Off Deals', status: 'idle', count: 0, updatedAt: null, error: null },
  pcgamer: { name: 'PC Gamer RSS', category: 'PC News', status: 'idle', count: 0, updatedAt: null, error: null },
  eurogamer: { name: 'Eurogamer RSS', category: 'Gaming News', status: 'idle', count: 0, updatedAt: null, error: null },
  rps: { name: 'Rock Paper Shotgun RSS', category: 'PC News', status: 'idle', count: 0, updatedAt: null, error: null },
  ign: { name: 'IGN Games RSS', category: 'Multi-Platform News', status: 'idle', count: 0, updatedAt: null, error: null },
  playstation: { name: 'PlayStation Blog RSS', category: 'PlayStation News', status: 'idle', count: 0, updatedAt: null, error: null },
  xbox: { name: 'Xbox Wire RSS', category: 'Xbox / Console News', status: 'idle', count: 0, updatedAt: null, error: null },
  nintendolife: { name: 'Nintendo Life RSS', category: 'Switch / Console News', status: 'idle', count: 0, updatedAt: null, error: null },
  tomshardware: { name: "Tom's Hardware RSS", category: 'PC Hardware News', status: 'idle', count: 0, updatedAt: null, error: null },
  videocardz: { name: 'Wccftech Hardware RSS', category: 'GPU / PC Hardware News', status: 'idle', count: 0, updatedAt: null, error: null },
};

const CHEAPSHARK_STORES = {
  '1': { slug: 'steam', label: 'Steam' },
  '2': { slug: 'gamersgate', label: 'GamersGate' },
  '3': { slug: 'greenmangaming', label: 'GreenManGaming' },
  '7': { slug: 'gog', label: 'GOG' },
  '8': { slug: 'ea', label: 'EA App' },
  '11': { slug: 'humble', label: 'Humble' },
  '13': { slug: 'ubisoft', label: 'Ubisoft' },
  '15': { slug: 'fanatical', label: 'Fanatical' },
  '21': { slug: 'other', label: 'WinGameStore' },
  '23': { slug: 'other', label: 'GameBillet' },
  '25': { slug: 'epic', label: 'Epic Games' },
  '27': { slug: 'other', label: 'Gamesplanet' },
  '30': { slug: 'other', label: 'IndieGala' },
  '35': { slug: 'other', label: 'DreamGame' },
};

let fallbackCache = null;
async function loadFallback() {
  if (fallbackCache) return fallbackCache;
  const raw = await fs.readFile(FALLBACK_PATH, 'utf8');
  fallbackCache = JSON.parse(raw);
  return fallbackCache;
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 4000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'User-Agent': 'LootPulse/1.0 (Free Game Aggregator)',
        Accept: 'application/json, application/xml, text/xml, */*',
        ...(options.headers || {}),
      },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} ${res.statusText}`);
    }
    return res;
  } finally {
    clearTimeout(timer);
  }
}

function parseWorth(raw) {
  if (!raw || raw === 'N/A') return 0;
  const num = Number(String(raw).replace(/[^0-9.]/g, ''));
  return Number.isFinite(num) ? Number(num.toFixed(2)) : 0;
}

function parseDateIso(raw) {
  if (!raw || raw === 'N/A') return null;
  const normalized = String(raw).includes('T') ? String(raw) : String(raw).replace(' ', 'T') + 'Z';
  const d = new Date(normalized);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function detectLaunchers(text = '') {
  const lower = text.toLowerCase();
  const found = [];
  if (lower.includes('steam')) found.push('steam');
  if (lower.includes('epic')) found.push('epic');
  if (lower.includes('gog')) found.push('gog');
  if (lower.includes('playstation') || lower.includes('ps4') || lower.includes('ps5')) found.push('playstation');
  if (lower.includes('xbox')) found.push('xbox');
  if (lower.includes('nintendo') || lower.includes('switch')) found.push('switch');
  if (lower.includes('itch.io') || lower.includes('itch')) found.push('itch');
  if (lower.includes('ubisoft') || lower.includes('uplay')) found.push('ubisoft');
  if (lower.includes('origin') || lower.includes('ea app') || /\bea\b/.test(lower)) found.push('ea');
  if (lower.includes('battle.net') || lower.includes('blizzard')) found.push('battlenet');
  if (lower.includes('android') || lower.includes('ios') || lower.includes('mobile') || lower.includes('google play') || lower.includes('app store')) found.push('mobile');
  if (lower.includes('prime gaming') || lower.includes('amazon')) found.push('prime');
  if (lower.includes('drm-free') || lower.includes('drm free')) found.push('drmfree');
  return found.length ? [...new Set(found)] : ['other'];
}

function detectDeviceCategory(platforms = []) {
  const set = new Set();
  const joined = platforms.join(' ').toLowerCase();
  if (/(pc|windows|steam|epic|gog|ubisoft|ea|battle|itch|drm|mac|linux)/.test(joined)) set.add('pc');
  if (/(playstation|ps4|ps5|xbox|switch|nintendo|console)/.test(joined)) set.add('console');
  if (/(android|ios|mobile|phone|tablet)/.test(joined)) set.add('mobile');
  if (/(browser|web|html5)/.test(joined)) set.add('web');
  return set.size ? [...set] : ['pc'];
}

function normalizeGamerPowerType(type = '') {
  const lower = type.toLowerCase();
  if (lower === 'game') return 'game';
  if (lower.includes('dlc')) return 'dlc';
  if (lower.includes('beta') || lower.includes('early access')) return 'beta';
  return 'loot';
}

function normalizeKey(title = '') {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/\b(free|giveaway|key|game|edition|standard|steam|epic|gog|pc)\b/g, '').trim();
}

function recordSourceHealth(id, status, count = 0, error = null) {
  sourceHealth[id] = {
    ...sourceHealth[id],
    status,
    count,
    updatedAt: new Date().toISOString(),
    error: error ? String(error.message || error) : null,
  };
}

async function fetchGamerPower() {
  try {
    const res = await fetchWithTimeout('https://www.gamerpower.com/api/giveaways?sort-by=date');
    const items = await res.json();
    if (!Array.isArray(items)) throw new Error('Unexpected GamerPower payload');
    const now = Date.now();
    const mapped = items
      .filter((item) => {
        if (item.status && item.status.toLowerCase() !== 'active') return false;
        const endIso = parseDateIso(item.end_date);
        if (endIso && Date.parse(endIso) <= now) return false;
        return true;
      })
      .map((item) => {
        const platforms = String(item.platforms || '')
          .split(',')
          .map((p) => p.trim())
          .filter(Boolean);
        const launchers = detectLaunchers(`${item.platforms || ''} ${item.title || ''} ${item.instructions || ''}`);
        const worth = parseWorth(item.worth);
        return {
          id: `gp-${item.id}`,
          title: item.title,
          description: item.description || '',
          instructions: item.instructions || 'Click Claim Now and sign in on the linked store page to add it to your library.',
          image: item.image || item.thumbnail || '',
          thumbnail: item.thumbnail || item.image || '',
          url: item.open_giveaway_url || item.open_giveaway || '',
          worth,
          worthText: worth > 0 ? `$${worth.toFixed(2)}` : 'Free',
          type: normalizeGamerPowerType(item.type),
          platforms,
          launchers,
          primaryLauncher: launchers[0],
          deviceCategories: detectDeviceCategory([...platforms, ...launchers]),
          status: 'active',
          startDate: parseDateIso(item.published_date),
          endDate: parseDateIso(item.end_date),
          popularity: Number(item.users || 0),
          source: 'GamerPower',
          sourceId: 'gamerpower',
          isLive: true,
        };
      });
    recordSourceHealth('gamerpower', 'ok', mapped.length);
    return mapped;
  } catch (err) {
    recordSourceHealth('gamerpower', 'error', 0, err);
    return [];
  }
}

async function fetchEpicFreebies() {
  try {
    const url = 'https://store-site-backend-static.ak.epicgames.com/freeGamesPromotions?locale=en-US&country=US&allowCountries=US';
    const res = await fetchWithTimeout(url);
    const json = await res.json();
    const elements = json?.data?.Catalog?.searchStore?.elements;
    if (!Array.isArray(elements)) throw new Error('Unexpected Epic payload');

    const now = Date.now();
    const results = [];

    for (const el of elements) {
      const promos = el.promotions || {};
      const activeGroup = promos.promotionalOffers?.[0]?.promotionalOffers || [];
      const upcomingGroup = promos.upcomingPromotionalOffers?.[0]?.promotionalOffers || [];

      const freeActive = activeGroup.find(
        (offer) => Number(offer?.discountSetting?.discountPercentage) === 0
      );
      const freeUpcoming = upcomingGroup.find(
        (offer) => Number(offer?.discountSetting?.discountPercentage) === 0
      );

      const chosen = freeActive || freeUpcoming;
      if (!chosen) continue;

      const startMs = Date.parse(chosen.startDate);
      const endMs = Date.parse(chosen.endDate);
      const status = freeActive && startMs <= now && endMs >= now ? 'active' : startMs > now ? 'upcoming' : null;
      if (!status) continue;

      const rawPrice = Number(el.price?.totalPrice?.originalPrice || 0) / 100;
      const slug = el.catalogNs?.mappings?.[0]?.pageSlug || el.productSlug || el.urlSlug || '';
      const wideImg = el.keyImages?.find((i) => i.type === 'OfferImageWide')?.url;
      const tallImg = el.keyImages?.find((i) => i.type === 'Thumbnail')?.url;
      const img = wideImg || tallImg || el.keyImages?.[0]?.url || '';
      const offerType = String(el.offerType || '').toUpperCase();

      results.push({
        id: `epic-${el.id}`,
        title: el.title,
        description: el.description || `Claim ${el.title} for free on the Epic Games Store and keep it forever.`,
        instructions: status === 'active'
          ? 'Open the Epic Games Store page, sign in, click Get, and complete the $0.00 checkout to keep forever.'
          : 'Bookmark this drop — it unlocks on the Epic Games Store when the countdown hits zero.',
        image: img,
        thumbnail: img,
        url: slug ? `https://store.epicgames.com/en-US/p/${slug.replace(/\/home$/, '')}` : 'https://store.epicgames.com/en-US/free-games',
        worth: Number(rawPrice.toFixed(2)),
        worthText: rawPrice > 0 ? `$${rawPrice.toFixed(2)}` : 'Free',
        type: offerType === 'ADD_ON' || offerType === 'DLC' ? 'dlc' : 'game',
        platforms: ['Epic Games Store', 'PC'],
        launchers: ['epic'],
        primaryLauncher: 'epic',
        deviceCategories: ['pc'],
        status,
        startDate: chosen.startDate || null,
        endDate: chosen.endDate || null,
        popularity: 50000 + Math.round(rawPrice * 1000),
        source: 'Epic Games Store',
        sourceId: 'epic',
        isLive: true,
      });
    }

    recordSourceHealth('epic', 'ok', results.length);
    return results;
  } catch (err) {
    recordSourceHealth('epic', 'error', 0, err);
    return [];
  }
}

async function fetchCheapSharkDeals() {
  try {
    const res = await fetchWithTimeout('https://www.cheapshark.com/api/1.0/deals?upperPrice=0&pageSize=24&sortBy=Savings');
    const items = await res.json();
    if (!Array.isArray(items)) throw new Error('Unexpected CheapShark payload');
    const mapped = items.map((d) => {
      const store = CHEAPSHARK_STORES[String(d.storeID)] || { slug: 'other', label: 'PC Store' };
      const worth = Number(d.normalPrice || 0);
      return {
        id: `cs-${d.dealID}`,
        title: d.title,
        description: `100% off deal on ${store.label}${d.steamRatingPercent && Number(d.steamRatingPercent) > 0 ? ` • ${d.steamRatingPercent}% Steam Rating` : ''}${d.metacriticScore && Number(d.metacriticScore) > 0 ? ` • Metacritic ${d.metacriticScore}` : ''}.`,
        instructions: `Open the ${store.label} offer link via CheapShark redirect to claim at $0.00.`,
        image: d.thumb || '',
        thumbnail: d.thumb || '',
        url: `https://www.cheapshark.com/redirect?dealID=${encodeURIComponent(d.dealID)}`,
        worth: Number(worth.toFixed(2)),
        worthText: worth > 0 ? `$${worth.toFixed(2)}` : 'Free',
        type: 'game',
        platforms: [store.label, 'PC'],
        launchers: [store.slug],
        primaryLauncher: store.slug,
        deviceCategories: ['pc'],
        status: 'active',
        startDate: d.lastChange ? new Date(Number(d.lastChange) * 1000).toISOString() : null,
        endDate: null,
        popularity: Number(d.steamRatingCount || 0) || Math.round(Number(d.dealRating || 5) * 1000),
        source: `CheapShark · ${store.label}`,
        sourceId: 'cheapshark',
        isLive: true,
        rating: d.steamRatingPercent && Number(d.steamRatingPercent) > 0 ? `${d.steamRatingPercent}% Positive` : null,
      };
    });
    recordSourceHealth('cheapshark', 'ok', mapped.length);
    return mapped;
  } catch (err) {
    recordSourceHealth('cheapshark', 'error', 0, err);
    return [];
  }
}

function decodeHtmlEntities(str = '') {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)));
}

function stripTags(str = '') {
  return decodeHtmlEntities(str).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

function extractTag(block, tag) {
  const regex = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const m = block.match(regex);
  return m ? m[1] : '';
}

function extractImageFromXml(block) {
  const media = block.match(/<(?:media:content|media:thumbnail|enclosure)[^>]+url=["']([^"']+)["']/i);
  if (media) return media[1];
  const imgTag = decodeHtmlEntities(block).match(/<img[^>]+src=["']([^"']+)["']/i);
  if (imgTag) return imgTag[1];
  return '';
}

function classifyNewsTags(title = '', summary = '') {
  const text = `${title} ${summary}`.toLowerCase();
  const tags = [];
  if (/(free game|freebie|giveaway|free to play|free-to-play|free weekend|100% off|claim free|free on )/.test(text)) {
    tags.push('freebie');
  }
  if (/(deal|discount|sale|bundle|humble|cheap|price drop)/.test(text)) tags.push('deal');
  if (/(steam|valve|steam deck)/.test(text)) tags.push('steam');
  if (/(epic games|epic store)/.test(text)) tags.push('epic');
  if (/(gog\.com|\bgog\b)/.test(text)) tags.push('gog');
  if (/(playstation|ps5|ps4|ps plus|sony)/.test(text)) tags.push('playstation');
  if (/(xbox|game pass|microsoft)/.test(text)) tags.push('xbox');
  if (/(nintendo|switch)/.test(text)) tags.push('switch');
  if (/(ubisoft|ea app|battle\.net|itch\.io|mobile|android|ios)/.test(text)) tags.push('launcher');
  if (/(gpu|cpu|rtx|radeon|geforce|nvidia|amd|intel|ryzen|ddr5|ssd|nvme|motherboard|monitor|hardware|benchmark|ram|cooler|psu|graphics card|laptop)/.test(text)) {
    tags.push('hardware');
  }
  if (/(denuvo|drm|anti-tamper|drm-free|drm free|anti-cheat)/.test(text)) {
    tags.push('drm');
  }
  if (/(upcoming|release date|announced|reveal|trailer|coming soon|launches|delayed|showcase|early access|2027|2028)/.test(text)) {
    tags.push('upcoming');
  }
  if (!tags.length) tags.push('general');
  return [...new Set(tags)];
}

async function fetchRssFeed({ id, url, outlet }) {
  try {
    const res = await fetchWithTimeout(url, {}, 6500);
    const xml = await res.text();
    const isAtom = /<feed[\s>]/i.test(xml) && /<entry[\s>]/i.test(xml);
    const blocks = isAtom
      ? xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) || []
      : xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || [];

    const items = blocks.slice(0, 14).map((block, idx) => {
      const title = stripTags(extractTag(block, 'title'));
      let link = stripTags(extractTag(block, 'link'));
      if (!link) {
        const hrefMatch = block.match(/<link[^>]+href=["']([^"']+)["']/i);
        if (hrefMatch) link = hrefMatch[1];
      }
      const rawDesc = extractTag(block, 'description') || extractTag(block, 'summary') || extractTag(block, 'content:encoded');
      const summary = stripTags(rawDesc).slice(0, 220);
      const pubRaw = stripTags(extractTag(block, 'pubDate') || extractTag(block, 'published') || extractTag(block, 'updated'));
      const pubDate = pubRaw && !Number.isNaN(Date.parse(pubRaw)) ? new Date(pubRaw).toISOString() : new Date().toISOString();
      const image = extractImageFromXml(block);
      const tags = classifyNewsTags(title, summary);

      return {
        id: `${id}-${idx}-${Buffer.from(link || title).toString('base64url').slice(0, 10)}`,
        title,
        summary: summary.length >= 218 ? `${summary}…` : summary,
        url: link,
        image,
        outlet,
        sourceId: id,
        publishedAt: pubDate,
        tags,
        isFreebie: tags.includes('freebie') || tags.includes('deal'),
        launchers: detectLaunchers(`${title} ${summary}`),
        isLive: true,
      };
    }).filter((item) => item.title && item.url);

    recordSourceHealth(id, 'ok', items.length);
    return items;
  } catch (err) {
    recordSourceHealth(id, 'error', 0, err);
    return [];
  }
}

async function getGiveaways(force = false) {
  const now = Date.now();
  if (!force && cache.giveaways.data) {
    if (cache.giveaways.expiresAt <= now) {
      getGiveaways(true).catch(() => {});
    }
    return { ...cache.giveaways.data, cached: true };
  }

  const [gpResult, epicResult, csResult] = await Promise.allSettled([
    fetchGamerPower(),
    fetchEpicFreebies(),
    fetchCheapSharkDeals(),
  ]);

  const gpItems = gpResult.status === 'fulfilled' ? gpResult.value : [];
  const epicItems = epicResult.status === 'fulfilled' ? epicResult.value : [];
  const csItems = csResult.status === 'fulfilled' ? csResult.value : [];

  // Prefer Epic direct records first, then GamerPower, then CheapShark 100% off deals.
  const seen = new Set();
  const merged = [];

  for (const item of [...epicItems, ...gpItems, ...csItems]) {
    const key = `${item.status}:${item.primaryLauncher}:${normalizeKey(item.title)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(item);
  }

  let isFallback = false;
  let items = merged;
  if (items.length === 0) {
    const fallback = await loadFallback();
    items = fallback.giveaways;
    isFallback = true;
  }

  const payload = {
    items,
    total: items.length,
    activeCount: items.filter((i) => i.status === 'active').length,
    upcomingCount: items.filter((i) => i.status === 'upcoming').length,
    updatedAt: new Date().toISOString(),
    isFallback,
    sources: {
      gamerpower: sourceHealth.gamerpower,
      epic: sourceHealth.epic,
      cheapshark: sourceHealth.cheapshark,
    },
  };

  cache.giveaways = { data: payload, expiresAt: now + CACHE_TTL.giveaways, updatedAt: payload.updatedAt };
  return { ...payload, cached: false };
}

async function getNews(force = false) {
  const now = Date.now();
  if (!force && cache.news.data) {
    if (cache.news.expiresAt <= now) {
      getNews(true).catch(() => {});
    }
    return { ...cache.news.data, cached: true };
  }

  const feeds = [
    { id: 'pcgamer', url: 'https://www.pcgamer.com/rss/', outlet: 'PC Gamer' },
    { id: 'eurogamer', url: 'https://www.eurogamer.net/feed', outlet: 'Eurogamer' },
    { id: 'rps', url: 'https://www.rockpapershotgun.com/feed', outlet: 'Rock Paper Shotgun' },
    { id: 'ign', url: 'https://feeds.feedburner.com/ign/games-all', outlet: 'IGN' },
    { id: 'playstation', url: 'https://www.pushsquare.com/feeds/latest', outlet: 'Push Square (PS)' },
    { id: 'xbox', url: 'https://news.xbox.com/en-us/feed/', outlet: 'Xbox Wire' },
    { id: 'nintendolife', url: 'https://www.nintendolife.com/feeds/latest', outlet: 'Nintendo Life' },
    { id: 'tomshardware', url: 'https://www.tomshardware.com/feeds/all', outlet: "Tom's Hardware" },
    { id: 'videocardz', url: 'https://wccftech.com/feed/', outlet: 'Wccftech' },
  ];

  const settled = await Promise.allSettled(feeds.map((f) => fetchRssFeed(f)));
  let items = settled
    .filter((r) => r.status === 'fulfilled')
    .flatMap((r) => r.value)
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));

  // Deduplicate by normalized title
  const seen = new Set();
  items = items.filter((item) => {
    const key = normalizeKey(item.title);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  let isFallback = false;
  if (items.length === 0) {
    const fallback = await loadFallback();
    items = fallback.news;
    isFallback = true;
  }

  const payload = {
    items,
    total: items.length,
    freebieCount: items.filter((i) => i.isFreebie).length,
    updatedAt: new Date().toISOString(),
    isFallback,
    sources: {
      pcgamer: sourceHealth.pcgamer,
      eurogamer: sourceHealth.eurogamer,
      rps: sourceHealth.rps,
      ign: sourceHealth.ign,
      playstation: sourceHealth.playstation,
      xbox: sourceHealth.xbox,
      nintendolife: sourceHealth.nintendolife,
      tomshardware: sourceHealth.tomshardware,
      videocardz: sourceHealth.videocardz,
    },
  };

  cache.news = { data: payload, expiresAt: now + CACHE_TTL.news, updatedAt: payload.updatedAt };
  return { ...payload, cached: false };
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
  });
  res.end(JSON.stringify(data));
}

async function serveStatic(reqUrl, res) {
  const cleanPath = decodeURIComponent(reqUrl.pathname === '/' ? '/index.html' : reqUrl.pathname);
  const resolved = path.normalize(path.join(PUBLIC_DIR, cleanPath));
  if (!resolved.startsWith(PUBLIC_DIR)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  try {
    const stat = await fs.stat(resolved);
    const target = stat.isDirectory() ? path.join(resolved, 'index.html') : resolved;
    const ext = path.extname(target).toLowerCase();
    const content = await fs.readFile(target);
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': ['.html', '.js', '.mjs', '.css'].includes(ext) ? 'no-cache' : 'public, max-age=3600',
    });
    res.end(content);
  } catch {
    if (!path.extname(cleanPath)) {
      const indexHtml = await fs.readFile(path.join(PUBLIC_DIR, 'index.html'));
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(indexHtml);
      return;
    }
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
  }
}

const server = http.createServer(async (req, res) => {
  const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const force = reqUrl.searchParams.get('refresh') === '1';

  try {
    if (reqUrl.pathname === '/api/giveaways') {
      const data = await getGiveaways(force);
      return sendJson(res, 200, data);
    }
    if (reqUrl.pathname === '/api/news') {
      const data = await getNews(force);
      return sendJson(res, 200, data);
    }
    if (reqUrl.pathname === '/api/health') {
      return sendJson(res, 200, {
        status: 'ok',
        now: new Date().toISOString(),
        cache: {
          giveawaysUpdatedAt: cache.giveaways.updatedAt,
          newsUpdatedAt: cache.news.updatedAt,
        },
        sources: sourceHealth,
      });
    }
    await serveStatic(reqUrl, res);
  } catch (err) {
    console.error('Server error:', err);
    sendJson(res, 500, { error: 'Internal server error', message: String(err.message || err) });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`LootPulse server running at http://${HOST}:${PORT}`);
  // Pre-warm caches immediately so the app opens instantaneously.
  getGiveaways(true).catch(() => {});
  getNews(true).catch(() => {});
});
