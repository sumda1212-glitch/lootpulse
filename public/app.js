const LAUNCHERS = [
  { id: 'all', label: 'All Launchers', color: '#b6ff4d' },
  { id: 'steam', label: 'Steam', color: '#66c0f4' },
  { id: 'epic', label: 'Epic Games', color: '#f8fafc' },
  { id: 'gog', label: 'GOG', color: '#c084fc' },
  { id: 'playstation', label: 'PlayStation', color: '#3b82f6' },
  { id: 'xbox', label: 'Xbox', color: '#22c55e' },
  { id: 'switch', label: 'Switch', color: '#ef4444' },
  { id: 'itch', label: 'Itch.io', color: '#fa5c5c' },
  { id: 'ubisoft', label: 'Ubisoft', color: '#38bdf8' },
  { id: 'ea', label: 'EA App', color: '#fb7185' },
  { id: 'battlenet', label: 'Battle.net', color: '#0ea5e9' },
  { id: 'prime', label: 'Prime Gaming', color: '#a855f7' },
  { id: 'mobile', label: 'Mobile', color: '#14b8a6' },
  { id: 'drmfree', label: 'DRM-Free', color: '#f59e0b' },
  { id: 'other', label: 'Other', color: '#94a3b8' },
];

const LAUNCHER_MAP = Object.fromEntries(LAUNCHERS.map((l) => [l.id, l]));

const STORAGE_KEYS = {
  saved: 'lootpulse_saved_v1',
  claimed: 'lootpulse_claimed_v1',
  theme: 'lootpulse_theme_v1',
  notifyLaunchers: 'lootpulse_notify_launchers_v1',
  seenIds: 'lootpulse_seen_ids_v1',
  accent: 'claimdeck_accent_v1',
  hypeIds: 'claimdeck_hype_v1',
  lang: 'claimdeck_lang_v1',
  webhook: 'claimdeck_discord_webhook_v1',
};

const state = {
  tab: 'live',
  giveaways: [],
  news: [],
  health: null,
  giveawaysMeta: { isFallback: false, updatedAt: null, sources: {} },
  newsMeta: { isFallback: false, updatedAt: null, sources: {} },
  loading: true,
  search: '',
  launcher: 'all',
  device: 'all',
  type: 'all',
  sort: 'ending',
  hideClaimed: false,
  highValueOnly: false,
  aaaOnly: false,
  newsMode: 'freebie',
  savedIds: new Set(readJson(STORAGE_KEYS.saved, [])),
  claimedIds: new Set(readJson(STORAGE_KEYS.claimed, [])),
  hypeIds: new Set(readJson(STORAGE_KEYS.hypeIds, [])),
  selectedIds: new Set(),
  notifyLaunchers: new Set(readJson(STORAGE_KEYS.notifyLaunchers, ['steam', 'epic', 'gog', 'playstation', 'xbox'])),
};

const els = {
  searchInput: document.getElementById('searchInput'),
  clearSearchBtn: document.getElementById('clearSearchBtn'),
  statusDot: document.getElementById('statusDot'),
  statusLabel: document.getElementById('statusLabel'),
  syncStatusBtn: document.getElementById('syncStatusBtn'),
  refreshBtn: document.getElementById('refreshBtn'),
  themeToggleBtn: document.getElementById('themeToggleBtn'),
  langToggleBtn: document.getElementById('langToggleBtn'),
  langLabel: document.getElementById('langLabel'),
  backToTopBtn: document.getElementById('backToTopBtn'),
  brandHome: document.getElementById('brandHome'),
  fallbackBanner: document.getElementById('fallbackBanner'),
  tickerBar: document.getElementById('tickerBar'),
  heroSection: document.getElementById('heroSection'),
  frontUpcomingSection: document.getElementById('frontUpcomingSection'),
  frontNewsSection: document.getElementById('frontNewsSection'),
  statsStrip: document.getElementById('statsStrip'),
  filterBar: document.getElementById('filterBar'),
  launcherChips: document.getElementById('launcherChips'),
  giveawayFilterControls: document.getElementById('giveawayFilterControls'),
  newsFilterControls: document.getElementById('newsFilterControls'),
  newsHint: document.getElementById('newsHint'),
  deviceFilter: document.getElementById('deviceFilter'),
  typeFilter: document.getElementById('typeFilter'),
  sortSelect: document.getElementById('sortSelect'),
  toggleHideClaimed: document.getElementById('toggleHideClaimed'),
  toggleHighValue: document.getElementById('toggleHighValue'),
  toggleAaaOnly: document.getElementById('toggleAaaOnly'),
  selectAllVisibleBtn: document.getElementById('selectAllVisibleBtn'),
  bulkClaimBtn: document.getElementById('bulkClaimBtn'),
  resetFiltersBtn: document.getElementById('resetFiltersBtn'),
  viewHeader: document.getElementById('viewHeader'),
  viewTitle: document.getElementById('viewTitle'),
  viewSubtitle: document.getElementById('viewSubtitle'),
  resultsCount: document.getElementById('resultsCount'),
  cardsGrid: document.getElementById('cardsGrid'),
  launchersHub: document.getElementById('launchersHub'),
  newsList: document.getElementById('newsList'),
  sourcesPanel: document.getElementById('sourcesPanel'),
  statActive: document.getElementById('statActive'),
  statValue: document.getElementById('statValue'),
  statExpiring: document.getElementById('statExpiring'),
  statSavedValue: document.getElementById('statSavedValue'),
  statSavedCount: document.getElementById('statSavedCount'),
  countLive: document.getElementById('countLive'),
  countUpcoming: document.getElementById('countUpcoming'),
  countNews: document.getElementById('countNews'),
  countSaved: document.getElementById('countSaved'),
  detailModal: document.getElementById('detailModal'),
  modalContent: document.getElementById('modalContent'),
  toastStack: document.getElementById('toastStack'),
};

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeUrl(url = '') {
  try {
    const parsed = new URL(url, window.location.origin);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return parsed.href;
  } catch {}
  return '#';
}

function toast(msg) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  els.toastStack.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 200ms ease';
    setTimeout(() => el.remove(), 220);
  }, 2600);
}

function hashHue(str = '') {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) % 360;
  }
  return hash;
}

function fallbackGradient(item) {
  const hue = hashHue(item.title || item.id);
  const hue2 = (hue + 52) % 360;
  return `linear-gradient(135deg, hsl(${hue} 65% 24%), hsl(${hue2} 70% 16%))`;
}

function formatCountdown(isoDate, mode = 'end') {
  if (!isoDate) return mode === 'start' ? 'Scheduled soon' : 'No expiry listed';
  const target = Date.parse(isoDate);
  if (Number.isNaN(target)) return 'Limited time';
  const diff = target - Date.now();
  if (diff <= 0) return mode === 'start' ? 'Unlocking now' : 'Expired';

  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(mins / 60);
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  const remMins = mins % 60;

  if (mode === 'start') {
    if (days > 0) return `Unlocks in ${days}d ${remHours}h`;
    if (hours > 0) return `Unlocks in ${hours}h ${remMins}m`;
    return `Unlocks in ${Math.max(1, remMins)}m`;
  }

  if (days > 0) return `Ends in ${days}d ${remHours}h`;
  if (hours > 0) return `Ends in ${hours}h ${remMins}m`;
  return `Ends in ${Math.max(1, remMins)}m`;
}

function isUrgent(isoDate) {
  if (!isoDate) return false;
  const diff = Date.parse(isoDate) - Date.now();
  return diff > 0 && diff <= 48 * 3600 * 1000;
}

function formatRelativeTime(isoDate) {
  if (!isoDate) return '';
  const diffSec = Math.max(1, Math.floor((Date.now() - Date.parse(isoDate)) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

function applyTheme(theme) {
  const chosen = theme === 'light' ? 'light' : 'dark';
  document.documentElement.dataset.theme = chosen;
  writeJson(STORAGE_KEYS.theme, chosen);
}

function renderSkeletons() {
  els.cardsGrid.hidden = false;
  els.newsList.hidden = true;
  els.sourcesPanel.hidden = true;
  els.cardsGrid.innerHTML = Array.from({ length: 8 }, () => '<div class="skeleton-card" aria-hidden="true"></div>').join('');
}

async function fetchJsonWithFallback(url) {
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function loadAllData(force = false) {
  els.refreshBtn.classList.add('spinning');
  if (!state.giveaways.length) renderSkeletons();
  els.statusLabel.textContent = force ? 'Refreshing…' : 'Syncing…';
  els.statusDot.className = 'pulse-dot';

  try {
    const suffix = force ? '?refresh=1' : '';
    const [giveawaysRes, newsRes] = await Promise.allSettled([
      fetchJsonWithFallback(`/api/giveaways${suffix}`),
      fetchJsonWithFallback(`/api/news${suffix}`),
    ]);

    if (giveawaysRes.status === 'fulfilled') {
      state.giveaways = giveawaysRes.value.items || [];
      state.giveawaysMeta = {
        isFallback: Boolean(giveawaysRes.value.isFallback),
        updatedAt: giveawaysRes.value.updatedAt,
        sources: giveawaysRes.value.sources || {},
      };
    }

    if (newsRes.status === 'fulfilled') {
      state.news = newsRes.value.items || [];
      state.newsMeta = {
        isFallback: Boolean(newsRes.value.isFallback),
        updatedAt: newsRes.value.updatedAt,
        sources: newsRes.value.sources || {},
      };
    }

    if (giveawaysRes.status === 'rejected' && newsRes.status === 'rejected') {
      const snap = await fetchJsonWithFallback('/data/fallback.json');
      state.giveaways = snap.giveaways || [];
      state.news = snap.news || [];
      state.giveawaysMeta = { isFallback: true, updatedAt: new Date().toISOString(), sources: {} };
      state.newsMeta = { isFallback: true, updatedAt: new Date().toISOString(), sources: {} };
    }

    checkForNewGiveawayNotifications();
    state.loading = false;
    updateStatusPill();
    render();
    if (force) toast('Feeds refreshed');
  } catch (err) {
    console.error(err);
    state.loading = false;
    els.statusLabel.textContent = 'Offline';
    els.statusDot.className = 'pulse-dot fallback';
    toast('Could not refresh right now');
    render();
  } finally {
    els.refreshBtn.classList.remove('spinning');
  }
}

function checkForNewGiveawayNotifications() {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const seen = new Set(readJson(STORAGE_KEYS.seenIds, []));
  const firstRun = seen.size === 0;
  const fresh = [];

  for (const item of state.giveaways) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      if (!firstRun && item.status === 'active' && state.notifyLaunchers.has(item.primaryLauncher)) {
        fresh.push(item);
      }
    }
  }
  writeJson(STORAGE_KEYS.seenIds, [...seen].slice(-300));

  if (fresh.length > 0) {
    const top = fresh[0];
    new Notification(`New Free Game on ${LAUNCHER_MAP[top.primaryLauncher]?.label || 'Store'}`, {
      body: fresh.length === 1 ? `${top.title} (${top.worthText})` : `${top.title} + ${fresh.length - 1} more free drops!`,
      icon: '/icon.svg',
    });
  }
}

function updateStatusPill() {
  const fallback = state.giveawaysMeta.isFallback && state.newsMeta.isFallback;
  const partialFallback = state.giveawaysMeta.isFallback || state.newsMeta.isFallback;
  els.fallbackBanner.hidden = !partialFallback;

  if (fallback) {
    els.statusDot.className = 'pulse-dot fallback';
    els.statusLabel.textContent = 'Offline snapshot';
  } else {
    els.statusDot.className = 'pulse-dot live';
    const time = state.giveawaysMeta.updatedAt ? formatRelativeTime(state.giveawaysMeta.updatedAt) : 'now';
    els.statusLabel.textContent = `Live · ${time}`;
  }
}

function updateCountsAndStats() {
  const now = Date.now();
  const active = state.giveaways.filter((i) => i.status === 'active' && (!i.endDate || Date.parse(i.endDate) > now));
  const upcoming = state.giveaways.filter((i) => i.status === 'upcoming');
  const totalWorth = active.reduce((sum, i) => sum + (Number(i.worth) || 0), 0);
  const expiringSoon = active.filter((i) => isUrgent(i.endDate)).length;
  const savedUnion = new Set([...state.savedIds, ...state.claimedIds]);
  const claimedWorth = state.giveaways
    .filter((i) => state.claimedIds.has(i.id))
    .reduce((sum, i) => sum + (Number(i.worth) || 0), 0);

  els.countLive.textContent = String(active.length);
  els.countUpcoming.textContent = String(upcoming.length);
  els.countNews.textContent = String(state.news.filter((n) => n.isFreebie).length);
  els.countSaved.textContent = String(savedUnion.size);

  els.statActive.textContent = String(active.length);
  els.statValue.textContent = `$${totalWorth.toFixed(0)}`;
  els.statExpiring.textContent = String(expiringSoon);
  els.statSavedValue.textContent = `$${claimedWorth.toFixed(2)}`;
  els.statSavedCount.textContent = `${state.claimedIds.size} claimed · ${state.savedIds.size} saved`;
}

function renderLauncherChips() {
  const counts = {};
  const now = Date.now();
  const pool = state.tab === 'upcoming'
    ? state.giveaways.filter((i) => i.status === 'upcoming')
    : state.tab === 'news'
      ? state.news
      : state.tab === 'saved'
        ? state.giveaways.filter((i) => state.savedIds.has(i.id) || state.claimedIds.has(i.id))
        : state.giveaways.filter((i) => i.status === 'active' && (!i.endDate || Date.parse(i.endDate) > now));

  for (const item of pool) {
    for (const l of item.launchers || ['other']) {
      counts[l] = (counts[l] || 0) + 1;
    }
  }

  const visibleLaunchers = LAUNCHERS.filter((l) => l.id === 'all' || counts[l.id] > 0 || state.launcher === l.id);

  els.launcherChips.innerHTML = visibleLaunchers
    .map((l) => {
      const count = l.id === 'all' ? pool.length : counts[l.id] || 0;
      const active = state.launcher === l.id ? 'active' : '';
      return `
        <button class="launcher-chip ${active}" data-launcher="${l.id}" type="button" aria-pressed="${state.launcher === l.id}">
          <span class="launcher-dot" style="background:${l.color}" aria-hidden="true"></span>
          <span>${escapeHtml(l.label)}</span>
          <span style="opacity:.65;font-family:var(--font-mono);font-size:.74rem">${count}</span>
        </button>
      `;
    })
    .join('');
}

function getFilteredGiveaways() {
  const q = state.search.trim().toLowerCase();
  let items = state.giveaways.slice();

  if (state.tab === 'live') {
    const now = Date.now();
    items = items.filter((i) => i.status === 'active' && (!i.endDate || Date.parse(i.endDate) > now));
  } else if (state.tab === 'upcoming') {
    items = items.filter((i) => i.status === 'upcoming');
  } else if (state.tab === 'saved') {
    items = items.filter((i) => state.savedIds.has(i.id) || state.claimedIds.has(i.id));
  }

  if (state.launcher !== 'all') {
    items = items.filter((i) => (i.launchers || []).includes(state.launcher));
  }
  if (state.device !== 'all') {
    items = items.filter((i) => (i.deviceCategories || []).includes(state.device));
  }
  if (state.type !== 'all') {
    items = items.filter((i) => i.type === state.type);
  }
  if (state.hideClaimed && state.tab !== 'saved') {
    items = items.filter((i) => !state.claimedIds.has(i.id));
  }
  if (state.highValueOnly) {
    items = items.filter((i) => Number(i.worth) >= 15);
  }
  if (state.aaaOnly) {
    items = items.filter((i) => Number(i.worth) >= 30);
  }
  if (q) {
    items = items.filter((i) =>
      `${i.title} ${i.description} ${(i.platforms || []).join(' ')} ${(i.launchers || []).join(' ')} ${i.source}`
        .toLowerCase()
        .includes(q)
    );
  }

  items.sort((a, b) => {
    if (state.sort === 'worth') return (b.worth || 0) - (a.worth || 0);
    if (state.sort === 'newest') return Date.parse(b.startDate || 0) - Date.parse(a.startDate || 0);
    if (state.sort === 'popular') return (b.popularity || 0) - (a.popularity || 0);
    // ending soonest (items without endDate go to end)
    const ta = a.endDate ? Date.parse(a.endDate) : Number.MAX_SAFE_INTEGER;
    const tb = b.endDate ? Date.parse(b.endDate) : Number.MAX_SAFE_INTEGER;
    return ta - tb;
  });

  return items;
}

function getFilteredNews() {
  const q = state.search.trim().toLowerCase();
  let items = state.news.slice();

  if (state.newsMode === 'freebie') {
    items = items.filter((n) => n.isFreebie);
  } else if (state.newsMode === 'pc') {
    items = items.filter((n) =>
      ['pcgamer', 'rps'].includes(n.sourceId) ||
      (n.tags || []).some((t) => ['steam', 'epic', 'gog'].includes(t)) ||
      (n.launchers || []).some((l) => ['steam', 'epic', 'gog', 'ubisoft', 'ea', 'itch'].includes(l))
    );
  } else if (state.newsMode === 'playstation') {
    items = items.filter((n) =>
      n.sourceId === 'playstation' ||
      (n.tags || []).includes('playstation') ||
      (n.launchers || []).includes('playstation')
    );
  } else if (state.newsMode === 'console') {
    items = items.filter((n) =>
      ['playstation', 'xbox', 'nintendolife'].includes(n.sourceId) ||
      (n.tags || []).some((t) => ['playstation', 'xbox', 'switch'].includes(t)) ||
      (n.launchers || []).some((l) => ['playstation', 'xbox', 'switch'].includes(l))
    );
  } else if (state.newsMode === 'hardware') {
    items = items.filter((n) =>
      ['tomshardware', 'videocardz'].includes(n.sourceId) ||
      (n.tags || []).includes('hardware')
    );
  } else if (state.newsMode === 'drm') {
    items = items.filter((n) =>
      (n.tags || []).includes('drm') ||
      /(denuvo|drm|anti-tamper)/i.test(`${n.title} ${n.summary}`)
    );
  } else if (state.newsMode === 'upcoming') {
    items = items.filter((n) =>
      (n.tags || []).includes('upcoming') ||
      /(upcoming|release date|announced|reveal|trailer|coming soon|launches|delayed|2027|2028)/i.test(`${n.title} ${n.summary}`)
    );
  }
  if (state.launcher !== 'all') {
    items = items.filter((n) => (n.launchers || []).includes(state.launcher) || (n.tags || []).includes(state.launcher));
  }
  if (q) {
    items = items.filter((n) =>
      `${n.title} ${n.summary} ${n.outlet} ${(n.tags || []).join(' ')}`.toLowerCase().includes(q)
    );
  }
  return items;
}

function steamDeepLink(item) {
  if (item.url && item.url.includes('store.steampowered.com')) {
    return `steam://openurl/${item.url}`;
  }
  const cleanTitle = String(item.title || '')
    .split(':')[0]
    .split(' - ')[0]
    .replace(/\(steam\).*/i, '')
    .replace(/\b(giveaway|key|dlc|pack|bundle|free|promo|mystery box)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  return `steam://openurl/https://store.steampowered.com/search/?term=${encodeURIComponent(cleanTitle || item.title)}`;
}

function renderMediaBlock(item, cls = '') {
  const launcher = LAUNCHER_MAP[item.primaryLauncher] || LAUNCHER_MAP.other;
  if (item.image) {
    return `
      <img
        src="${escapeHtml(item.image)}"
        alt="${escapeHtml(item.title)}"
        loading="lazy"
        decoding="async"
        class="${cls}"
        data-fallback-title="${escapeHtml(item.title)}"
        data-fallback-bg="${escapeHtml(fallbackGradient(item))}"
        data-fallback-launcher="${escapeHtml(launcher.label)}"
      />
    `;
  }
  return `
    <div class="art-fallback" style="background:${fallbackGradient(item)}">
      <span class="art-fallback-label">${escapeHtml(item.title)}</span>
    </div>
  `;
}

function attachImgFallbacks(root) {
  root.querySelectorAll('img[data-fallback-title]').forEach((img) => {
    img.addEventListener('error', () => {
      const box = document.createElement('div');
      box.className = 'art-fallback';
      box.style.background = img.dataset.fallbackBg;
      const label = document.createElement('span');
      label.className = 'art-fallback-label';
      label.textContent = img.dataset.fallbackTitle;
      box.appendChild(label);
      img.replaceWith(box);
    }, { once: true });
  });
}

function renderHero() {
  const showHero = state.tab === 'live' && !state.search && state.launcher === 'all' && state.device === 'all' && state.type === 'all';
  if (!showHero) {
    els.heroSection.hidden = true;
    return;
  }

  const now = Date.now();
  const active = state.giveaways.filter((i) => i.status === 'active' && (!i.endDate || Date.parse(i.endDate) > now));
  if (!active.length) {
    els.heroSection.hidden = true;
    return;
  }

  const featured =
    active
      .slice()
      .sort((a, b) => {
        const scoreA = (a.primaryLauncher === 'epic' ? 20 : 0) + (a.type === 'game' ? 15 : 0) + (a.worth || 0);
        const scoreB = (b.primaryLauncher === 'epic' ? 20 : 0) + (b.type === 'game' ? 15 : 0) + (b.worth || 0);
        return scoreB - scoreA;
      })[0];

  const launcher = LAUNCHER_MAP[featured.primaryLauncher] || LAUNCHER_MAP.other;
  const countdown = featured.endDate ? formatCountdown(featured.endDate, 'end') : 'Active right now';

  els.heroSection.hidden = false;
  els.heroSection.innerHTML = `
    <article class="hero-card">
      <div>
        <div class="hero-kicker">
          <span class="launcher-dot" style="background:${launcher.color}"></span>
          Featured Free Drop · ${escapeHtml(launcher.label)}
        </div>
        <h2 class="hero-title">${escapeHtml(featured.title)}</h2>
        <p class="hero-desc">${escapeHtml(featured.description || 'Claim this freebie before the promotion window closes and keep it in your library.')}</p>
        <div class="hero-meta">
          <span class="price-tag">
            ${featured.worth > 0 ? `<span class="price-old">${escapeHtml(featured.worthText)}</span>` : ''}
            <span class="price-free">FREE</span>
          </span>
          <span class="countdown-pill" data-timer="${escapeHtml(featured.endDate || '')}" data-mode="end">
            ${escapeHtml(countdown)}
          </span>
        </div>
        <div class="hero-actions">
          <a class="btn btn-primary" href="${escapeHtml(safeUrl(featured.url))}" target="_blank" rel="noopener noreferrer">
            Claim on ${escapeHtml(launcher.label)} →
          </a>
          <button class="btn btn-secondary" type="button" data-open-modal="${escapeHtml(featured.id)}">
            How to Claim
          </button>
        </div>
      </div>
      <div class="hero-media">
        ${renderMediaBlock(featured)}
      </div>
    </article>
  `;
  attachImgFallbacks(els.heroSection);
}

function renderGiveawayCards() {
  const items = getFilteredGiveaways();
  els.cardsGrid.hidden = false;
  els.newsList.hidden = true;
  els.sourcesPanel.hidden = true;
  els.resultsCount.textContent = `${items.length} result${items.length === 1 ? '' : 's'}`;

  const hasFilters = state.launcher !== 'all' || state.device !== 'all' || state.type !== 'all' || state.hideClaimed || state.highValueOnly || Boolean(state.search);
  els.resetFiltersBtn.hidden = !hasFilters;

  if (!items.length) {
    els.cardsGrid.innerHTML = `
      <div class="empty-state">
        <h3>${state.tab === 'saved' ? 'No saved or claimed games yet' : 'No matching freebies found'}</h3>
        <p>${state.tab === 'saved' ? 'Bookmark freebies you want later or mark games as claimed to track your total savings.' : 'Try clearing a filter or switching launchers to see more live offers.'}</p>
        <button class="btn btn-secondary" type="button" id="emptyResetBtn">${state.tab === 'saved' ? 'Browse Live Freebies' : 'Reset All Filters'}</button>
      </div>
    `;
    document.getElementById('emptyResetBtn')?.addEventListener('click', () => {
      if (state.tab === 'saved') {
        switchTab('live');
      } else {
        resetFilters();
      }
    });
    return;
  }

  els.cardsGrid.innerHTML = items
    .map((item) => {
      const launcher = LAUNCHER_MAP[item.primaryLauncher] || LAUNCHER_MAP.other;
      const saved = state.savedIds.has(item.id);
      const claimed = state.claimedIds.has(item.id);
      const selected = state.selectedIds.has(item.id);
      const mode = item.status === 'upcoming' ? 'start' : 'end';
      const dateRef = item.status === 'upcoming' ? item.startDate : item.endDate;
      const timerLabel = formatCountdown(dateRef, mode);
      const urgent = item.status === 'active' && isUrgent(item.endDate);

      return `
        <article class="game-card ${claimed ? 'is-claimed' : ''} ${selected ? 'is-selected' : ''}">
          <div class="card-media" data-open-modal="${escapeHtml(item.id)}">
            <div class="badge-top-left">
              <span class="pill pill-launcher">
                <span class="launcher-dot" style="background:${launcher.color}"></span>
                ${escapeHtml(launcher.label)}
              </span>
              ${item.status === 'upcoming' ? '<span class="pill pill-upcoming">SOON</span>' : ''}
              ${claimed ? '<span class="pill pill-claimed">CLAIMED</span>' : ''}
            </div>
            <div class="badge-top-right">
              <span class="pill pill-worth">${escapeHtml(item.worth > 0 ? `SAVE ${item.worthText}` : item.type.toUpperCase())}</span>
            </div>
            ${renderMediaBlock(item)}
          </div>

          <div class="card-body">
            <h3 class="card-title" data-open-modal="${escapeHtml(item.id)}">${escapeHtml(item.title)}</h3>
            <p class="card-desc">${escapeHtml(item.description || item.platforms?.join(' · ') || 'Free limited-time gaming offer.')}</p>
            <div class="card-meta-row">
              <span style="display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap">
                <span class="pill pill-type">${escapeHtml(item.type)}</span>
                ${Number(item.worth) >= 30 ? '<span class="aaa-pill">AAA</span>' : ''}
                ${item.rating ? `<span class="rating-pill">${escapeHtml(item.rating.replace(' Positive', ''))}</span>` : ''}
              </span>
              <span class="timer-text ${urgent ? 'urgent' : ''}" data-timer="${escapeHtml(dateRef || '')}" data-mode="${mode}">
                ${escapeHtml(timerLabel)}
              </span>
            </div>
            <div class="card-actions">
              <a class="btn btn-primary btn-sm btn-claim" href="${escapeHtml(item.primaryLauncher === 'steam' ? steamDeepLink(item) : safeUrl(item.url))}" ${item.primaryLauncher === 'steam' ? '' : 'target="_blank" rel="noopener noreferrer"'}>
                ${item.primaryLauncher === 'steam' ? 'Open in Steam App' : item.status === 'upcoming' ? 'Preview Drop' : 'Claim Free'}
              </a>
              <button class="mini-icon-btn ${selected ? 'active-select' : ''}" type="button" data-toggle-select="${escapeHtml(item.id)}" aria-label="${selected ? 'Deselect game' : 'Select for 1-click claim'}" title="${selected ? 'Selected' : 'Select for 1-click claim'}">
                <svg viewBox="0 0 24 24" fill="none"><rect x="4" y="4" width="16" height="16" rx="4" stroke="currentColor" stroke-width="2"/>${selected ? '<path d="m8 12 3 3 5-6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' : ''}</svg>
              </button>
              <button class="mini-icon-btn ${claimed ? 'active-claim' : ''}" type="button" data-toggle-claim="${escapeHtml(item.id)}" aria-label="${claimed ? 'Unmark as claimed' : 'Mark as claimed'}" title="${claimed ? 'Claimed' : 'Mark as claimed'}">
                <svg viewBox="0 0 24 24" fill="none"><path d="m5 12 4.5 4.5L19 7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </button>
              <button class="mini-icon-btn ${saved ? 'active-save' : ''}" type="button" data-toggle-save="${escapeHtml(item.id)}" aria-label="${saved ? 'Remove bookmark' : 'Save for later'}" title="${saved ? 'Saved' : 'Save for later'}">
                <svg viewBox="0 0 24 24" fill="${saved ? 'currentColor' : 'none'}"><path d="M6 4h12v17l-6-4-6 4V4Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>
              </button>
              <button class="mini-icon-btn ${state.hypeIds.has(item.id) ? 'active-claim' : ''}" type="button" data-toggle-hype="${escapeHtml(item.id)}" aria-label="Hype this freebie" title="Hype / Upvote">
                🔥
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  attachImgFallbacks(els.cardsGrid);
}

function renderNews() {
  const items = getFilteredNews();
  els.cardsGrid.hidden = true;
  els.newsList.hidden = false;
  els.sourcesPanel.hidden = true;
  els.resultsCount.textContent = `${items.length} article${items.length === 1 ? '' : 's'}`;
  els.newsHint.textContent = state.newsMode === 'freebie'
    ? 'Filtered to giveaways, free games, discounts & launcher drops'
    : 'Latest headlines from PC Gamer, Eurogamer, RPS & IGN';

  if (!items.length) {
    els.newsList.innerHTML = `
      <div class="empty-state">
        <h3>No matching news stories</h3>
        <p>Try switching to "All Gaming News" or clearing the launcher filter.</p>
        <button class="btn btn-secondary" type="button" id="showAllNewsBtn">Show All Gaming News</button>
      </div>
    `;
    document.getElementById('showAllNewsBtn')?.addEventListener('click', () => {
      state.newsMode = 'all';
      state.launcher = 'all';
      state.search = '';
      els.searchInput.value = '';
      render();
    });
    return;
  }

  els.newsList.innerHTML = items
    .map((item) => `
      <a class="news-card" href="${escapeHtml(safeUrl(item.url))}" target="_blank" rel="noopener noreferrer">
        <div class="news-top">
          <span class="news-outlet">${escapeHtml(item.outlet)}</span>
          <time datetime="${escapeHtml(item.publishedAt)}">${escapeHtml(formatRelativeTime(item.publishedAt))}</time>
        </div>
        <h3 class="news-title">${escapeHtml(item.title)}</h3>
        <p class="news-summary">${escapeHtml(item.summary)}</p>
        <div class="news-tags">
          ${(item.tags || []).slice(0, 4).map((tag) => `<span class="tag-chip ${tag === 'freebie' || tag === 'deal' ? 'freebie' : ''}">${escapeHtml(tag)}</span>`).join('')}
        </div>
      </a>
    `)
    .join('');
}

function renderSources() {
  els.cardsGrid.hidden = true;
  els.newsList.hidden = true;
  els.sourcesPanel.hidden = false;
  els.resultsCount.textContent = '';

  const allSources = { ...(state.giveawaysMeta.sources || {}), ...(state.newsMeta.sources || {}) };
  const sourceEntries = Object.values(allSources);
  const perm = 'Notification' in window ? Notification.permission : 'unsupported';

  els.sourcesPanel.innerHTML = `
    <div class="panel-card">
      <h2>Instant Browser Alerts</h2>
      <p>Get notified inside your browser whenever LootPulse detects a new free game drop on your chosen launchers.</p>
      <div class="alert-actions">
        <button class="btn btn-primary btn-sm" id="enableNotifBtn" type="button" ${perm === 'granted' ? 'disabled' : ''}>
          ${perm === 'granted' ? 'Notifications Enabled ✓' : perm === 'unsupported' ? 'Not Supported Here' : 'Enable Desktop Alerts'}
        </button>
        <button class="btn btn-secondary btn-sm" id="exportDataBtn" type="button">
          Export Saved / Claimed JSON
        </button>
        <button class="btn btn-secondary btn-sm" id="clearLocalBtn" type="button">
          Clear Tracking Data
        </button>
      </div>
      <div class="pref-grid" aria-label="Launchers to notify for">
        ${LAUNCHERS.filter((l) => l.id !== 'all' && l.id !== 'other').map((l) => {
          const active = state.notifyLaunchers.has(l.id);
          return `
            <button class="chip-toggle" type="button" data-notify-launcher="${l.id}" aria-pressed="${active}">
              <span class="launcher-dot" style="background:${l.color};display:inline-block;margin-right:6px"></span>
              ${escapeHtml(l.label)}
            </button>
          `;
        }).join('')}
      </div>
      <div class="alert-actions" style="margin-top:14px">
        <input id="discordWebhookInput" type="url" placeholder="Paste Discord Webhook URL (optional)" value="${escapeHtml(readJson(STORAGE_KEYS.webhook, ''))}" style="flex:1;min-width:220px;height:36px;padding:0 12px;border-radius:10px;border:1px solid var(--border);background:var(--bg-elev);color:var(--text)" />
        <button class="btn btn-secondary btn-sm" id="testWebhookBtn" type="button">Send Test to Discord</button>
      </div>
    </div>

    <div class="panel-card">
      <h2>Live Upstream Feed Health</h2>
      <p>ClaimDeck pulls directly from public giveaway APIs and gaming RSS feeds with server-side caching so it stays fast and avoids CORS issues.</p>
      <div class="sources-grid">
        ${sourceEntries.length ? sourceEntries.map((s) => `
          <div class="source-item">
            <div class="source-head">
              <strong>${escapeHtml(s.name)}</strong>
              <span class="source-badge ${escapeHtml(s.status)}">${escapeHtml(s.status)}</span>
            </div>
            <span class="source-meta">${escapeHtml(s.category)} · ${Number(s.count || 0)} items</span>
            <span class="source-meta">${s.error ? `Error: ${escapeHtml(s.error)}` : s.updatedAt ? `Synced ${formatRelativeTime(s.updatedAt)}` : 'Waiting'}</span>
          </div>
        `).join('') : '<p>No live feed metadata yet (running from offline snapshot). Click Refresh to retry.</p>'}
      </div>
    </div>
  `;

  document.getElementById('testWebhookBtn')?.addEventListener('click', async () => {
    const url = (document.getElementById('discordWebhookInput')?.value || '').trim();
    writeJson(STORAGE_KEYS.webhook, url);
    if (!url || !url.startsWith('https://discord.com/api/webhooks/')) {
      toast('Enter a valid Discord Webhook URL');
      return;
    }
    const top = state.giveaways.find((g) => g.status === 'active');
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: top
            ? `🎮 **ClaimDeck Alert:** ${top.title} (${top.worthText}) is FREE!\n${safeUrl(top.url)}\nMore free games: https://claimdeck.vercel.app`
            : '🎮 **ClaimDeck Test Alert** — Discord webhook connected!',
        }),
      });
      toast(res.ok ? 'Sent to Discord! 🎉' : `Discord error (${res.status})`);
    } catch {
      toast('Could not reach Discord webhook');
    }
  });

  document.getElementById('enableNotifBtn')?.addEventListener('click', async () => {
    if (!('Notification' in window)) return;
    const result = await Notification.requestPermission();
    toast(result === 'granted' ? 'Browser alerts enabled!' : 'Notifications blocked by browser');
    renderSources();
  });

  document.getElementById('exportDataBtn')?.addEventListener('click', () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      saved: state.giveaways.filter((i) => state.savedIds.has(i.id)),
      claimed: state.giveaways.filter((i) => state.claimedIds.has(i.id)),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lootpulse-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('Backup exported as JSON');
  });

  document.getElementById('clearLocalBtn')?.addEventListener('click', () => {
    state.savedIds.clear();
    state.claimedIds.clear();
    writeJson(STORAGE_KEYS.saved, []);
    writeJson(STORAGE_KEYS.claimed, []);
    updateCountsAndStats();
    toast('Cleared local saved & claimed history');
  });

  els.sourcesPanel.querySelectorAll('[data-notify-launcher]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.notifyLauncher;
      if (state.notifyLaunchers.has(id)) state.notifyLaunchers.delete(id);
      else state.notifyLaunchers.add(id);
      writeJson(STORAGE_KEYS.notifyLaunchers, [...state.notifyLaunchers]);
      btn.setAttribute('aria-pressed', String(state.notifyLaunchers.has(id)));
    });
  });
}

function renderViewCopy() {
  const copy = {
    live: {
      title: 'Live Free Games & Giveaways',
      sub: 'Tracking Steam, Epic Games, GOG, PlayStation, Xbox, Nintendo Switch, Itch.io, Ubisoft, EA, Battle.net & Mobile.',
    },
    launchers: {
      title: 'Launcher Hub — Pick & Claim',
      sub: 'Select any launcher below to view all its free games with one-click Claim buttons right next to each title.',
    },
    upcoming: {
      title: 'Coming Soon Freebies',
      sub: 'Preview scheduled giveaways like next week’s Epic Games Store drop and plan your claims ahead.',
    },
    news: {
      title: 'Free Game News & Deal Headlines',
      sub: 'Real-time gaming news aggregated from PC Gamer, Eurogamer, Rock Paper Shotgun, and IGN.',
    },
    saved: {
      title: 'Saved & Claimed Library',
      sub: 'Keep tabs on what you bookmarked and track how much money you’ve saved claiming free games.',
    },
    sources: {
      title: 'Alerts & Feed Sources',
      sub: 'Manage browser notifications, preferred launchers, backup exports, and live API health.',
    },
  }[state.tab];

  els.viewTitle.textContent = copy.title;
  els.viewSubtitle.textContent = copy.sub;
}

function renderTicker() {
  if (!els.tickerBar) return;
  const freebies = state.giveaways
    .filter((i) => i.status === 'active')
    .slice(0, 6)
    .map((i) => ({ label: `FREE: ${i.title}${i.worth > 0 ? ` (${i.worthText})` : ''}`, url: safeUrl(i.url) }));
  const headlines = state.news
    .slice(0, 4)
    .map((n) => ({ label: `${n.outlet}: ${n.title}`, url: safeUrl(n.url) }));
  const entries = [...freebies, ...headlines];
  if (!entries.length) {
    els.tickerBar.hidden = true;
    return;
  }
  const markup = entries
    .map((e) => `<a class="ticker-item" href="${escapeHtml(e.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(e.label)}</a>`)
    .join('');
  els.tickerBar.hidden = false;
  els.tickerBar.innerHTML = `
    <span class="ticker-label">LIVE</span>
    <div class="ticker-viewport">
      <div class="ticker-track">${markup}${markup}</div>
    </div>
  `;
}

let carouselIndex = 0;
let carouselDir = 'next';
let carouselTimer = null;
let carouselHovered = false;

function renderFrontNews() {
  const show = state.tab === 'live' && !state.search && state.news.length > 0;
  if (!show) {
    els.frontNewsSection.hidden = true;
    return;
  }

  const gamingOnlyIds = new Set(['pcgamer', 'rps', 'eurogamer', 'ign', 'playstation', 'xbox', 'nintendolife']);
  const blockedWords = /(doja cat|kardashian|celebrity|rapper|singer|tiktok|influenc|onlyfans|nsfw|bikini|lingerie|gossip|drama|actor|actress|politics|election|trump|biden|president|netflix|hbo|disney\+)/i;
  const sortedNews = state.news
    .filter((n) => gamingOnlyIds.has(n.sourceId) && !blockedWords.test(`${n.title} ${n.summary}`))
    .slice()
    .sort((a, b) => Date.parse(b.publishedAt || 0) - Date.parse(a.publishedAt || 0));
  const pool = sortedNews.length ? sortedNews : state.news;
  const withImages = pool.filter((n) => Boolean(n.image));
  const latest = withImages.length >= 5 ? withImages : [...withImages, ...pool.filter((n) => !n.image)];

  const slides = latest.slice(0, 5);
  if (carouselIndex >= slides.length) carouselIndex = 0;
  const activeSlide = slides[carouselIndex];

  const row1Cards = [];
  const row2Cards = [];
  const activeFreebies = state.giveaways.filter((i) => i.status === 'active' && (!i.endDate || Date.parse(i.endDate) > Date.now()));
  const miniTiles = activeFreebies.slice(0, 9);
  const totalWorth = activeFreebies.reduce((sum, i) => sum + (Number(i.worth) || 0), 0);
  const expiringSoon = activeFreebies.filter((i) => isUrgent(i.endDate)).length;
  const publishers = [
    { id: 'steam', label: 'Steam', color: '#66c0f4' },
    { id: 'epic', label: 'Epic Games', color: '#f8fafc' },
    { id: 'gog', label: 'GOG', color: '#c084fc' },
    { id: 'playstation', label: 'PlayStation', color: '#3b82f6' },
    { id: 'xbox', label: 'Xbox', color: '#22c55e' },
  ];

  els.frontNewsSection.hidden = false;
  els.frontNewsSection.innerHTML = `
    <div class="front-news-header">
      <div class="front-news-title-wrap">
        <span class="breaking-badge">
          <span class="pulse-dot live" aria-hidden="true"></span>
          Discover Feed
        </span>
        <h2 class="front-news-heading">Gaming News &amp; Freebies</h2>
      </div>
      <button class="text-btn" type="button" id="frontViewAllNewsBtn">View All News →</button>
    </div>

    <div class="edge-bento">
      <!-- Featured Full-Width Carousel -->
      <article class="edge-carousel slide-in-${carouselDir}" id="edgeCarouselCard" style="grid-column: 1 / -1; min-height: 640px">
        <a href="${escapeHtml(safeUrl(activeSlide.url))}" target="_blank" rel="noopener noreferrer" aria-label="Open article on ${escapeHtml(activeSlide.outlet)}" style="position:absolute;inset:0;z-index:1">
          ${activeSlide.image
            ? `<img class="edge-carousel-bg" src="${escapeHtml(activeSlide.image)}" alt="${escapeHtml(activeSlide.title)}" loading="lazy" data-fallback-title="${escapeHtml(activeSlide.title)}" data-fallback-bg="${escapeHtml(fallbackGradient(activeSlide))}" />`
            : `<div class="edge-carousel-bg" style="background:${fallbackGradient(activeSlide)}"></div>`}
        </a>
        <button class="edge-carousel-nav prev" type="button" id="carouselPrevBtn" aria-label="Previous story">‹</button>
        <button class="edge-carousel-nav next" type="button" id="carouselNextBtn" aria-label="Next story">›</button>
        <div class="edge-carousel-overlay">
          <a class="edge-carousel-link" href="${escapeHtml(safeUrl(activeSlide.url))}" target="_blank" rel="noopener noreferrer">
            <div class="news-top" style="color:rgba(248,250,252,.8)">
              <span class="news-outlet" style="color:var(--accent)">${escapeHtml(activeSlide.outlet)}</span>
              <time datetime="${escapeHtml(activeSlide.publishedAt)}">${escapeHtml(formatRelativeTime(activeSlide.publishedAt))}</time>
            </div>
            <h3 class="edge-carousel-title">${escapeHtml(activeSlide.title)}</h3>
          </a>
          <div class="edge-dots" role="tablist" aria-label="Featured story slides">
            ${slides.map((_, idx) => `<button class="edge-dot ${idx === carouselIndex ? 'active' : ''}" type="button" data-slide="${idx}" aria-label="Go to slide ${idx + 1}"></button>`).join('')}
          </div>
        </div>
      </article>

      <!-- Middle image news card -->
      ${row1Cards.map((item) => `
        <a class="edge-news-card" href="${escapeHtml(safeUrl(item.url))}" target="_blank" rel="noopener noreferrer">
          <div class="edge-news-media">
            ${renderMediaBlock(item)}
          </div>
          <div class="edge-news-body">
            <div class="news-top">
              <span class="news-outlet">${escapeHtml(item.outlet)}</span>
              <time datetime="${escapeHtml(item.publishedAt)}">${escapeHtml(formatRelativeTime(item.publishedAt))}</time>
            </div>
            <h3 class="edge-news-headline">${escapeHtml(item.title)}</h3>
          </div>
        </a>
      `).join('')}

      <!-- Right 3x3 Quick Freebies Tile Widget -->
      <aside class="edge-widget" aria-label="Quick free games">
        <div class="edge-widget-head">
          <span>Free Games</span>
          <span style="font-family:var(--font-mono);font-size:.72rem;color:var(--accent)">${activeFreebies.length} live</span>
        </div>
        <div class="edge-tiles-grid">
          ${miniTiles.map((g) => `
            <button class="edge-tile" type="button" data-open-modal="${escapeHtml(g.id)}" title="${escapeHtml(g.title)} (${escapeHtml(g.worthText)})">
              ${renderMediaBlock(g)}
            </button>
          `).join('')}
        </div>
        <button class="text-btn" type="button" id="exploreFreebiesBtn" style="padding:2px 0;text-align:right">Explore more freebies →</button>
      </aside>

      <!-- Row 2 Left: Follow Launchers -->
      <aside class="edge-widget" aria-label="Suggested launchers to follow">
        <div class="edge-widget-head">
          <span>Suggested for you</span>
        </div>
        <div class="edge-follow-list">
          ${publishers.map((p) => {
            const on = state.notifyLaunchers.has(p.id);
            return `
              <div class="edge-follow-row">
                <span style="display:flex;align-items:center;gap:8px">
                  <span class="launcher-dot" style="background:${p.color}"></span>
                  ${escapeHtml(p.label)}
                </span>
                <button class="edge-follow-btn ${on ? 'following' : ''}" type="button" data-follow-pub="${p.id}" aria-label="${on ? `Unfollow ${p.label}` : `Follow ${p.label}`}">${on ? '✓' : '+'}</button>
              </div>
            `;
          }).join('')}
        </div>
      </aside>

      <!-- Row 2 Middle: 2 Image News Cards -->
      ${row2Cards.map((item) => `
        <a class="edge-news-card" href="${escapeHtml(safeUrl(item.url))}" target="_blank" rel="noopener noreferrer">
          <div class="edge-news-media">
            ${renderMediaBlock(item)}
          </div>
          <div class="edge-news-body">
            <div class="news-top">
              <span class="news-outlet">${escapeHtml(item.outlet)}</span>
              <time datetime="${escapeHtml(item.publishedAt)}">${escapeHtml(formatRelativeTime(item.publishedAt))}</time>
            </div>
            <h3 class="edge-news-headline">${escapeHtml(item.title)}</h3>
          </div>
        </a>
      `).join('')}

      <!-- Row 2 Right: Compact Live Radar Card (Edge Weather-style) -->
      <aside class="edge-radar-card" aria-label="Live freebie radar summary">
        <div class="edge-widget-head" style="margin-bottom:0">
          <span>Live Radar</span>
          <span style="font-family:var(--font-mono);font-size:.7rem;color:var(--cyan)">24/7</span>
        </div>
        <div>
          <div class="edge-radar-big">$${totalWorth.toFixed(0)}</div>
          <div style="font-size:.78rem;color:var(--text-muted);margin-top:4px">Total free value claimable right now</div>
        </div>
        <div class="edge-radar-grid">
          <div class="edge-radar-mini">
            <span>Active</span>
            <strong>${activeFreebies.length}</strong>
          </div>
          <div class="edge-radar-mini">
            <span>&lt;48h Left</span>
            <strong style="color:var(--warn)">${expiringSoon}</strong>
          </div>
        </div>
      </aside>
    </div>

    <div class="news-grid" style="margin-top:16px">
      ${pool.slice(5, 17).map((item) => `
        <a class="edge-news-card" href="${escapeHtml(safeUrl(item.url))}" target="_blank" rel="noopener noreferrer">
          <div class="edge-news-media">
            ${renderMediaBlock(item)}
          </div>
          <div class="edge-news-body">
            <div class="news-top">
              <span class="news-outlet">${escapeHtml(item.outlet)}</span>
              <time datetime="${escapeHtml(item.publishedAt)}">${escapeHtml(formatRelativeTime(item.publishedAt))}</time>
            </div>
            <h3 class="edge-news-headline">${escapeHtml(item.title)}</h3>
          </div>
        </a>
      `).join('')}
    </div>
  `;

  attachImgFallbacks(els.frontNewsSection);

  document.getElementById('carouselPrevBtn')?.addEventListener('click', () => {
    carouselDir = 'prev';
    carouselIndex = (carouselIndex - 1 + slides.length) % slides.length;
    renderFrontNews();
  });
  document.getElementById('carouselNextBtn')?.addEventListener('click', () => {
    carouselDir = 'next';
    carouselIndex = (carouselIndex + 1) % slides.length;
    renderFrontNews();
  });
  els.frontNewsSection.querySelectorAll('[data-slide]').forEach((dot) => {
    dot.addEventListener('click', () => {
      const nextIdx = Number(dot.dataset.slide);
      carouselDir = nextIdx >= carouselIndex ? 'next' : 'prev';
      carouselIndex = nextIdx;
      renderFrontNews();
    });
  });

  const carouselEl = document.getElementById('edgeCarouselCard');
  if (carouselEl) {
    carouselEl.addEventListener('mouseenter', () => { carouselHovered = true; });
    carouselEl.addEventListener('mouseleave', () => { carouselHovered = false; });
  }
  if (!carouselTimer) {
    carouselTimer = setInterval(() => {
      if (carouselHovered || state.tab !== 'live' || state.search || els.detailModal.open) return;
      const count = Math.min(5, state.news.filter((n) => n.image).length || state.news.length);
      if (count < 2) return;
      carouselDir = 'next';
      carouselIndex = (carouselIndex + 1) % count;
      renderFrontNews();
    }, 5500);
  }
  els.frontNewsSection.querySelectorAll('[data-follow-pub]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.followPub;
      if (state.notifyLaunchers.has(id)) state.notifyLaunchers.delete(id);
      else state.notifyLaunchers.add(id);
      writeJson(STORAGE_KEYS.notifyLaunchers, [...state.notifyLaunchers]);
      renderFrontNews();
      toast(`Updated ${LAUNCHER_MAP[id]?.label || id} alerts`);
    });
  });
  document.getElementById('exploreFreebiesBtn')?.addEventListener('click', () => {
    document.getElementById('filterBar')?.scrollIntoView({ behavior: 'smooth' });
  });
  document.getElementById('frontViewAllNewsBtn')?.addEventListener('click', () => {
    state.newsMode = 'all';
    switchTab('news');
  });
}

function renderLaunchersHub() {
  els.cardsGrid.hidden = true;
  els.newsList.hidden = true;
  els.sourcesPanel.hidden = true;
  els.launchersHub.hidden = false;

  const now = Date.now();
  const active = state.giveaways.filter((i) => i.status === 'active' && (!i.endDate || Date.parse(i.endDate) > now));
  const sections = LAUNCHERS
    .filter((l) => l.id !== 'all' && l.id !== 'other')
    .map((l) => ({
      ...l,
      games: active.filter((i) => (i.launchers || []).includes(l.id)),
    }))
    .filter((s) => s.games.length > 0);

  els.resultsCount.textContent = `${sections.length} launchers · ${active.length} freebies`;

  els.launchersHub.innerHTML = `
    <div class="panel-card">
      <h2>Quick Jump by Launcher</h2>
      <p>Click any launcher below to jump directly to its separate free games section.</p>
      <div class="pref-grid" style="margin-top:0">
        ${sections.map((s) => `
          <button class="launcher-chip" type="button" data-jump-section="hub-sec-${s.id}">
            <span class="launcher-dot" style="background:${s.color}"></span>
            <span>${escapeHtml(s.label)}</span>
            <span style="opacity:.65;font-family:var(--font-mono);font-size:.74rem">${s.games.length}</span>
          </button>
        `).join('')}
      </div>
    </div>

    ${sections.map((s) => `
      <div class="panel-card" id="hub-sec-${s.id}">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px;flex-wrap:wrap">
          <h2 style="margin:0;display:flex;align-items:center;gap:10px">
            <span class="launcher-dot" style="background:${s.color};width:11px;height:11px"></span>
            ${escapeHtml(s.label)} Free Games
          </h2>
          <span class="source-badge ok">${s.games.length} free</span>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px">
          ${s.games.map((item) => {
            const claimed = state.claimedIds.has(item.id);
              const typeBadge = item.type === 'dlc'
                ? '<span style="padding:2px 8px;border-radius:999px;font-family:var(--font-mono);font-size:0.68rem;font-weight:700;background:rgba(168,85,247,0.2);color:#c084fc;border:1px solid rgba(168,85,247,0.45)">DLC</span>'
                : item.type === 'game'
                  ? '<span style="padding:2px 8px;border-radius:999px;font-family:var(--font-mono);font-size:0.68rem;font-weight:700;background:rgba(34,197,94,0.18);color:#4ade80;border:1px solid rgba(34,197,94,0.45)">GAME</span>'
                  : `<span style="padding:2px 8px;border-radius:999px;font-family:var(--font-mono);font-size:0.68rem;font-weight:700;background:var(--border);color:var(--text-muted)">${escapeHtml(item.type.toUpperCase())}</span>`;
            return `
              <div class="edge-follow-row" style="padding:10px 14px;gap:12px;flex-wrap:wrap">
                <div style="flex:1;min-width:200px">
                  <div style="font-weight:700;font-size:0.94rem;display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                    <span>${escapeHtml(item.title)}</span>
                    ${typeBadge}
                  </div>
                  <div style="font-size:0.78rem;color:var(--text-dim)">
                    ${escapeHtml(item.worth > 0 ? `${item.worthText} → FREE` : 'FREE')} · ${escapeHtml(formatCountdown(item.endDate, 'end'))}
                  </div>
                </div>
                <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
                  ${s.id === 'steam' ? `<a class="btn btn-primary btn-sm" href="${escapeHtml(steamDeepLink(item))}" data-auto-mark-claim="${escapeHtml(item.id)}">Open in Steam App</a>` : ''}
                  <a class="btn ${s.id === 'steam' ? 'btn-secondary' : 'btn-primary'} btn-sm" href="${escapeHtml(safeUrl(item.url))}" target="_blank" rel="noopener noreferrer" data-auto-mark-claim="${escapeHtml(item.id)}">
                    ${claimed ? 'Open Store' : 'Claim →'}
                  </a>
                  <button class="btn btn-secondary btn-sm" type="button" data-toggle-claim="${escapeHtml(item.id)}">
                    ${claimed ? 'Claimed ✓' : 'Mark Claimed'}
                  </button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `).join('')}
  `;

  attachImgFallbacks(els.launchersHub);

  els.launchersHub.querySelectorAll('[data-jump-section]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById(btn.dataset.jumpSection)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  els.launchersHub.querySelectorAll('[data-auto-mark-claim]').forEach((link) => {
    link.addEventListener('click', () => {
      const id = link.dataset.autoMarkClaim;
      if (!state.claimedIds.has(id)) {
        state.claimedIds.add(id);
        writeJson(STORAGE_KEYS.claimed, [...state.claimedIds]);
        updateCountsAndStats();
        toast('Opened claim page & marked as claimed!');
        setTimeout(() => renderLaunchersHub(), 150);
      }
    });
  });
}

function renderFrontUpcoming() {
  if (!els.frontUpcomingSection) return;
  const upcoming = state.giveaways.filter((i) => i.status === 'upcoming');
  const show = state.tab === 'live' && !state.search && upcoming.length > 0;
  if (!show) {
    els.frontUpcomingSection.hidden = true;
    return;
  }

  els.frontUpcomingSection.hidden = false;
  els.frontUpcomingSection.innerHTML = `
    <div class="front-news-header">
      <div class="front-news-title-wrap">
        <span class="breaking-badge">
          <span class="pulse-dot" aria-hidden="true"></span>
          Coming Soon
        </span>
        <h2 class="front-news-heading">Upcoming Free Games (${upcoming.length})</h2>
      </div>
      <button class="text-btn" type="button" id="frontViewUpcomingBtn">Open Coming Soon →</button>
    </div>
    <div class="cards-grid">
      ${upcoming.slice(0, 4).map((item) => {
        const launcher = LAUNCHER_MAP[item.primaryLauncher] || LAUNCHER_MAP.other;
        return `
          <article class="game-card">
            <div class="card-media" data-open-modal="${escapeHtml(item.id)}">
              <div class="badge-top-left">
                <span class="pill pill-launcher">
                  <span class="launcher-dot" style="background:${launcher.color}"></span>
                  ${escapeHtml(launcher.label)}
                </span>
                <span class="pill pill-upcoming">SOON</span>
              </div>
              <div class="badge-top-right">
                <span class="pill pill-worth">${escapeHtml(item.worth > 0 ? `SAVE ${item.worthText}` : 'FREE')}</span>
              </div>
              ${renderMediaBlock(item)}
            </div>
            <div class="card-body">
              <h3 class="card-title" data-open-modal="${escapeHtml(item.id)}">${escapeHtml(item.title)}</h3>
              <div class="card-meta-row">
                <span class="pill pill-type">${escapeHtml(item.type)}</span>
                <span class="timer-text urgent" data-timer="${escapeHtml(item.startDate || '')}" data-mode="start">
                  ${escapeHtml(formatCountdown(item.startDate, 'start'))}
                </span>
              </div>
              <div class="card-actions">
                <a class="btn btn-primary btn-sm btn-claim" href="${escapeHtml(safeUrl(item.url))}" target="_blank" rel="noopener noreferrer">
                  Preview Drop →
                </a>
                <button class="mini-icon-btn ${state.savedIds.has(item.id) ? 'active-save' : ''}" type="button" data-toggle-save="${escapeHtml(item.id)}" aria-label="Save upcoming drop" title="Remind / Save">
                  <svg viewBox="0 0 24 24" fill="${state.savedIds.has(item.id) ? 'currentColor' : 'none'}"><path d="M6 4h12v17l-6-4-6 4V4Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>
                </button>
              </div>
            </div>
          </article>
        `;
      }).join('')}
    </div>
  `;

  attachImgFallbacks(els.frontUpcomingSection);
  document.getElementById('frontViewUpcomingBtn')?.addEventListener('click', () => switchTab('upcoming'));
}

function render() {
  document.querySelectorAll('.nav-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === state.tab);
  });
  document.querySelectorAll('[data-news-mode]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.newsMode === state.newsMode);
  });

  els.toggleHideClaimed.setAttribute('aria-pressed', String(state.hideClaimed));
  els.toggleHighValue.setAttribute('aria-pressed', String(state.highValueOnly));
  if (els.toggleAaaOnly) els.toggleAaaOnly.setAttribute('aria-pressed', String(state.aaaOnly));
  els.clearSearchBtn.hidden = !state.search;
  if (els.bulkClaimBtn) {
    const selCount = state.selectedIds.size;
    els.bulkClaimBtn.hidden = selCount === 0 || state.tab === 'news' || state.tab === 'sources';
    els.bulkClaimBtn.textContent = `Claim Selected (${selCount}) →`;
  }

  const isSources = state.tab === 'sources';
  const isLaunchers = state.tab === 'launchers';
  const isNews = state.tab === 'news';
  els.statsStrip.hidden = isSources || isLaunchers;
  els.filterBar.hidden = isSources || isLaunchers;
  els.giveawayFilterControls.hidden = isNews || isSources || isLaunchers;
  els.newsFilterControls.hidden = !isNews;

  updateCountsAndStats();
  renderViewCopy();
  renderTicker();
  renderHero();
  renderFrontUpcoming();
  renderFrontNews();

  if (!isSources && !isLaunchers) renderLauncherChips();

  if (isSources) {
    els.launchersHub.hidden = true;
    renderSources();
  } else if (isLaunchers) {
    renderLaunchersHub();
  } else if (isNews) {
    els.launchersHub.hidden = true;
    renderNews();
  } else {
    els.launchersHub.hidden = true;
    renderGiveawayCards();
  }
}

function openModal(id) {
  const item = state.giveaways.find((g) => g.id === id);
  if (!item) return;
  const launcher = LAUNCHER_MAP[item.primaryLauncher] || LAUNCHER_MAP.other;
  const saved = state.savedIds.has(item.id);
  const claimed = state.claimedIds.has(item.id);
  const mode = item.status === 'upcoming' ? 'start' : 'end';
  const dateRef = item.status === 'upcoming' ? item.startDate : item.endDate;

  els.modalContent.innerHTML = `
    <div class="modal-media">
      <button class="modal-close" type="button" id="closeModalBtn" aria-label="Close modal">×</button>
      ${renderMediaBlock(item)}
    </div>
    <div class="modal-body">
      <div class="hero-meta" style="margin-bottom:0">
        <span class="pill pill-launcher">
          <span class="launcher-dot" style="background:${launcher.color}"></span>
          ${escapeHtml(launcher.label)}
        </span>
        <span class="pill pill-worth">${escapeHtml(item.worth > 0 ? `${item.worthText} → FREE` : 'FREE')}</span>
        <span class="countdown-pill" data-timer="${escapeHtml(dateRef || '')}" data-mode="${mode}">
          ${escapeHtml(formatCountdown(dateRef, mode))}
        </span>
      </div>
      <h2 id="modalTitle">${escapeHtml(item.title)}</h2>
      <p style="margin:0;color:var(--text-muted)">${escapeHtml(item.description || 'Limited-time free gaming offer.')}</p>
      <div class="modal-instructions" style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px">
        <div>
          <strong>Original Price</strong>
          <span style="font-family:var(--font-mono);text-decoration:line-through;color:var(--text-dim)">${escapeHtml(item.worth > 0 ? item.worthText : '$0.00')}</span>
        </div>
        <div>
          <strong>Current Price</strong>
          <span style="font-family:var(--font-mono);color:var(--accent);font-weight:700">$0.00 FREE</span>
        </div>
        <div>
          <strong>Savings</strong>
          <span style="font-family:var(--font-mono);color:var(--cyan);font-weight:700">${item.worth > 0 ? `100% OFF (${escapeHtml(item.worthText)})` : 'Free Offer'}</span>
        </div>
      </div>
      <div class="modal-instructions">
        <strong>Price History (Last 30 Days)</strong>
        ${item.worth > 0 ? `
          <svg viewBox="0 0 360 72" width="100%" height="72" style="display:block;margin-top:6px" role="img" aria-label="Price dropped from ${escapeHtml(item.worthText)} to $0.00 FREE">
            <line x1="0" y1="62" x2="360" y2="62" stroke="rgba(255,255,255,0.12)" stroke-width="1"/>
            <polyline fill="none" stroke="var(--cyan)" stroke-width="2.5" stroke-linejoin="round" points="10,16 110,16 190,16 250,34 295,34 340,60"/>
            <circle cx="10" cy="16" r="3.5" fill="var(--text-muted)"/>
            <circle cx="250" cy="34" r="3.5" fill="var(--warn)"/>
            <circle cx="340" cy="60" r="5" fill="var(--accent)"/>
            <text x="10" y="10" fill="var(--text-muted)" font-size="10" font-family="monospace">${escapeHtml(item.worthText)}</text>
            <text x="220" y="28" fill="var(--warn)" font-size="10" font-family="monospace">Sale Drop</text>
            <text x="292" y="54" fill="var(--accent)" font-size="10" font-weight="bold" font-family="monospace">FREE ($0)</text>
          </svg>
        ` : '<span style="font-size:0.84rem;color:var(--text-muted)">Always free / promotional offer ($0.00)</span>'}
      </div>
      <div class="modal-instructions">
        <strong>How to claim</strong>
        ${escapeHtml(item.instructions || 'Click Claim Now and add the item to your library before the timer expires.')}
      </div>
      <div style="font-size:0.8rem;color:var(--text-dim)">
        Platforms: ${escapeHtml((item.platforms || []).join(', ') || launcher.label)} · Source: ${escapeHtml(item.source)}
      </div>
      <div class="modal-actions">
        <a class="btn btn-primary" href="${escapeHtml(safeUrl(item.url))}" target="_blank" rel="noopener noreferrer">
          ${item.status === 'upcoming' ? 'Open Store Page' : 'Claim Free Now →'}
        </a>
        <button class="btn btn-secondary" type="button" id="modalClaimBtn">${claimed ? 'Claimed ✓' : 'Mark Claimed'}</button>
        <button class="btn btn-secondary" type="button" id="modalSaveBtn">${saved ? 'Saved ✓' : 'Save'}</button>
        <button class="btn btn-secondary" type="button" id="modalCopyBtn">Copy Link</button>
        <a class="btn btn-secondary" href="https://wa.me/?text=${encodeURIComponent(`Free game on ClaimDeck: ${item.title} (${item.worth > 0 ? item.worthText : 'FREE'}) -> ${safeUrl(item.url)}`)}" target="_blank" rel="noopener noreferrer">WhatsApp</a>
        <a class="btn btn-secondary" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent('https://claimdeck.vercel.app/')}" target="_blank" rel="noopener noreferrer">Facebook</a>
      </div>
    </div>
  `;

  attachImgFallbacks(els.modalContent);
  document.getElementById('closeModalBtn')?.addEventListener('click', () => els.detailModal.close());
  document.getElementById('modalClaimBtn')?.addEventListener('click', () => {
    toggleClaim(item.id);
    openModal(item.id);
  });
  document.getElementById('modalSaveBtn')?.addEventListener('click', () => {
    toggleSave(item.id);
    openModal(item.id);
  });
  document.getElementById('modalCopyBtn')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(safeUrl(item.url));
      toast('Offer link copied!');
    } catch {
      toast('Could not copy link');
    }
  });

  if (!els.detailModal.open) els.detailModal.showModal();
}

function toggleSave(id) {
  if (state.savedIds.has(id)) {
    state.savedIds.delete(id);
    toast('Removed from saved');
  } else {
    state.savedIds.add(id);
    toast('Saved for later');
  }
  writeJson(STORAGE_KEYS.saved, [...state.savedIds]);
  render();
}

function toggleClaim(id) {
  if (state.claimedIds.has(id)) {
    state.claimedIds.delete(id);
    toast('Unmarked as claimed');
  } else {
    state.claimedIds.add(id);
    toast('Marked as claimed — savings updated!');
  }
  writeJson(STORAGE_KEYS.claimed, [...state.claimedIds]);
  render();
}

function switchTab(tab) {
  state.tab = tab;
  state.launcher = 'all';
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function resetFilters() {
  state.search = '';
  state.launcher = 'all';
  state.device = 'all';
  state.type = 'all';
  state.hideClaimed = false;
  state.highValueOnly = false;
  els.searchInput.value = '';
  els.deviceFilter.value = 'all';
  els.typeFilter.value = 'all';
  render();
}

// Event bindings
document.querySelectorAll('.nav-tab').forEach((btn) => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

els.brandHome.addEventListener('click', (e) => {
  e.preventDefault();
  switchTab('live');
});

els.syncStatusBtn.addEventListener('click', () => switchTab('sources'));
els.refreshBtn.addEventListener('click', () => loadAllData(true));
els.themeToggleBtn.addEventListener('click', () => {
  applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
});

els.searchInput.addEventListener('input', () => {
  state.search = els.searchInput.value;
  render();
});
els.clearSearchBtn.addEventListener('click', () => {
  state.search = '';
  els.searchInput.value = '';
  els.searchInput.focus();
  render();
});

els.deviceFilter.addEventListener('change', () => {
  state.device = els.deviceFilter.value;
  render();
});
els.typeFilter.addEventListener('change', () => {
  state.type = els.typeFilter.value;
  render();
});
els.sortSelect.addEventListener('change', () => {
  state.sort = els.sortSelect.value;
  render();
});
els.toggleHideClaimed.addEventListener('click', () => {
  state.hideClaimed = !state.hideClaimed;
  render();
});
els.toggleHighValue.addEventListener('click', () => {
  state.highValueOnly = !state.highValueOnly;
  render();
});
els.toggleAaaOnly?.addEventListener('click', () => {
  state.aaaOnly = !state.aaaOnly;
  render();
});
els.selectAllVisibleBtn?.addEventListener('click', () => {
  const visible = getFilteredGiveaways();
  const allSelected = visible.length > 0 && visible.every((i) => state.selectedIds.has(i.id));
  if (allSelected) {
    visible.forEach((i) => state.selectedIds.delete(i.id));
    toast('Cleared selection');
  } else {
    visible.forEach((i) => state.selectedIds.add(i.id));
    toast(`Selected ${visible.length} free game${visible.length === 1 ? '' : 's'}`);
  }
  render();
});
els.bulkClaimBtn?.addEventListener('click', () => {
  const picked = state.giveaways.filter((i) => state.selectedIds.has(i.id));
  if (!picked.length) return;
  let opened = 0;
  for (const item of picked) {
    const win = window.open(safeUrl(item.url), '_blank', 'noopener,noreferrer');
    if (win) opened++;
    state.claimedIds.add(item.id);
  }
  state.selectedIds.clear();
  writeJson(STORAGE_KEYS.claimed, [...state.claimedIds]);
  render();
  toast(opened === picked.length
    ? `Opened ${opened} claim page${opened === 1 ? '' : 's'} & marked claimed!`
    : `Opened ${opened}/${picked.length} tabs (allow popups to open all at once)`);
});
els.resetFiltersBtn.addEventListener('click', resetFilters);

document.querySelectorAll('[data-news-mode]').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.newsMode = btn.dataset.newsMode;
    render();
  });
});

document.addEventListener('click', (e) => {
  const launcherBtn = e.target.closest('[data-launcher]');
  if (launcherBtn) {
    state.launcher = launcherBtn.dataset.launcher;
    render();
    return;
  }
  const modalTrigger = e.target.closest('[data-open-modal]');
  if (modalTrigger) {
    openModal(modalTrigger.dataset.openModal);
    return;
  }
  const selectBtn = e.target.closest('[data-toggle-select]');
  if (selectBtn) {
    const id = selectBtn.dataset.toggleSelect;
    if (state.selectedIds.has(id)) state.selectedIds.delete(id);
    else state.selectedIds.add(id);
    render();
    return;
  }
  const claimBtn = e.target.closest('[data-toggle-claim]');
  if (claimBtn) {
    toggleClaim(claimBtn.dataset.toggleClaim);
    return;
  }
  const saveBtn = e.target.closest('[data-toggle-save]');
  if (saveBtn) {
    toggleSave(saveBtn.dataset.toggleSave);
    return;
  }
  const hypeBtn = e.target.closest('[data-toggle-hype]');
  if (hypeBtn) {
    const id = hypeBtn.dataset.toggleHype;
    if (state.hypeIds.has(id)) {
      state.hypeIds.delete(id);
    } else {
      state.hypeIds.add(id);
      toast('Hyped! 🔥');
    }
    writeJson(STORAGE_KEYS.hypeIds, [...state.hypeIds]);
    render();
    return;
  }
  const swatchBtn = e.target.closest('[data-accent]');
  if (swatchBtn) {
    const accent = swatchBtn.dataset.accent;
    document.documentElement.dataset.accent = accent;
    writeJson(STORAGE_KEYS.accent, accent);
    document.querySelectorAll('.swatch-btn').forEach((b) => b.classList.toggle('active', b.dataset.accent === accent));
    toast(`Theme: ${accent}`);
  }
});

els.detailModal.addEventListener('click', (e) => {
  if (e.target === els.detailModal) els.detailModal.close();
});

document.addEventListener('keydown', (e) => {
  if (e.key === '/' && document.activeElement !== els.searchInput && !els.detailModal.open) {
    e.preventDefault();
    els.searchInput.focus();
  }
});

// Live countdown ticker every 60s
setInterval(() => {
  document.querySelectorAll('[data-timer]').forEach((el) => {
    const dt = el.dataset.timer;
    if (!dt) return;
    el.textContent = formatCountdown(dt, el.dataset.mode || 'end');
  });
}, 60000);

// Back to top button
window.addEventListener('scroll', () => {
  if (els.backToTopBtn) els.backToTopBtn.hidden = window.scrollY < 420;
}, { passive: true });
els.backToTopBtn?.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

// Language switcher (EN / বাংলা)
function applyLang(lang) {
  const isBn = lang === 'bn';
  writeJson(STORAGE_KEYS.lang, lang);
  if (els.langLabel) els.langLabel.textContent = isBn ? 'EN' : 'বাং';
  const labels = isBn
    ? { live: 'লাইভ ফ্রি গেম', upcoming: 'আসছে', news: 'গেমিং নিউজ', saved: 'সেভ ও ক্লেইম', sources: 'অ্যালার্ট ও সোর্স' }
    : { live: 'Live Freebies', upcoming: 'Coming Soon', news: 'Free News', saved: 'Saved & Claimed', sources: 'Alerts & Sources' };
  document.querySelectorAll('.nav-tab').forEach((btn) => {
    const key = btn.dataset.tab;
    const countEl = btn.querySelector('.tab-count');
    if (labels[key]) {
      btn.childNodes[0].textContent = `${labels[key]} `;
      if (countEl) btn.appendChild(countEl);
    }
  });
}
els.langToggleBtn?.addEventListener('click', () => {
  const cur = readJson(STORAGE_KEYS.lang, 'en');
  applyLang(cur === 'en' ? 'bn' : 'en');
  toast(cur === 'en' ? 'ভাষা: বাংলা' : 'Language: English');
});

// Init
applyLang(readJson(STORAGE_KEYS.lang, 'en'));
const initialTab = new URLSearchParams(window.location.search).get('tab');
if (initialTab && ['live', 'launchers', 'upcoming', 'news', 'saved', 'sources'].includes(initialTab)) {
  state.tab = initialTab;
}
applyTheme(readJson(STORAGE_KEYS.theme, 'dark'));
const savedAccent = readJson(STORAGE_KEYS.accent, 'lime');
document.documentElement.dataset.accent = savedAccent;
document.querySelectorAll('.swatch-btn').forEach((b) => b.classList.toggle('active', b.dataset.accent === savedAccent));
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}
loadAllData(false);
