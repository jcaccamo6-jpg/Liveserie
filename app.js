/* ==========================================================================
   Suivi Séries v4 — Application logique complète (autonome, compatible file://)
   ========================================================================== */

let currentUser = null;
let userShows = [];
let activeLibraryFilter = 'all';
let librarySearchQuery = '';
let librarySortMode = 'recent';
let libraryPlatformFilter = 'all';
let libraryModeFilter = 'all';
let selectedShowId = null;
let viewedDetailSeason = 1;
let activeRecapMode = 'episode';
let minuteModalShowId = null;
let minuteModalRuntime = null;
let detailMinuteTimer = null;
let detailNotesTimer = null;
let lastUndoAction = null;
let activeDiscoverGenre = 'all';
let discoverPage = 0;
let discoverCandidatesCache = new Map();
let expandedRecIds = new Set();
let isDiscoverLoading = false;
const importingShowIds = new Set();
const activeConfirmResolver = { fn: null };

const THEME_PRESETS = [
    { id: 'indigo', name: 'Indigo Cinéma', start: '#6366F1', end: '#A855F7', text: '#818CF8', glow: 'rgba(124, 58, 237, 0.4)' },
    { id: 'emerald', name: 'Émeraude', start: '#10B981', end: '#0D9488', text: '#34D399', glow: 'rgba(16, 185, 129, 0.4)' },
    { id: 'ruby', name: 'Rubis', start: '#F43F5E', end: '#E11D48', text: '#FB7185', glow: 'rgba(244, 63, 94, 0.4)' },
    { id: 'amber', name: 'Ambre Solaire', start: '#F59E0B', end: '#EA580C', text: '#FBBF24', glow: 'rgba(245, 158, 11, 0.4)' },
    { id: 'cyan', name: 'Cyan Océan', start: '#06B6D4', end: '#2563EB', text: '#22D3EE', glow: 'rgba(6, 182, 212, 0.4)' },
    { id: 'pink', name: 'Rose Néon', start: '#EC4899', end: '#9333EA', text: '#F472B6', glow: 'rgba(236, 72, 153, 0.4)' }
];

const RANK_TIERS = [
    { id: 'curieux', title: 'Spectateur Curieux', minPoints: 0, icon: 'ph-fill ph-popcorn' },
    { id: 'pilotes', title: 'Amateur de Pilotes', minPoints: 100, icon: 'ph-fill ph-ticket' },
    { id: 'canape', title: 'Habitué du Canapé', minPoints: 300, icon: 'ph-fill ph-armchair' },
    { id: 'binge', title: 'Binge-Watcher Confirmé', minPoints: 700, icon: 'ph-fill ph-fire' },
    { id: 'critique', title: 'Critique Sérievore', minPoints: 1500, icon: 'ph-fill ph-medal' },
    { id: 'legende', title: 'Légende du Streaming', minPoints: 3000, icon: 'ph-fill ph-crown' }
];

const GENRE_FR = {
    'Drama': 'Drame',
    'Comedy': 'Comédie',
    'Crime': 'Policier',
    'Fantasy': 'Fantastique',
    'Horror': 'Horreur',
    'Science-Fiction': 'Science-Fiction',
    'Sci-Fi & Fantasy': 'SF & Fantastique',
    'Thriller': 'Thriller',
    'Action': 'Action',
    'Action & Adventure': 'Action & Aventure',
    'Adventure': 'Aventure',
    'Mystery': 'Mystère',
    'Romance': 'Romance',
    'Animation': 'Animation',
    'Family': 'Famille',
    'War': 'Guerre',
    'War & Politics': 'Guerre & Politique',
    'History': 'Histoire',
    'Documentary': 'Documentaire',
    'Supernatural': 'Surnaturel',
    'Medical': 'Médical',
    'Legal': 'Juridique',
    'Sports': 'Sport',
    'Music': 'Musique',
    'Western': 'Western',
    'Espionage': 'Espionnage',
    'Nature': 'Nature'
};

const LOCAL_USERS_KEY = 'suivi_series_users_v1';
const LOCAL_PROFILES_KEY = 'suivi_series_profiles_v4';
const LOCAL_SESSION_KEY = 'suivi_series_session_v1';
const FR_CACHE_KEY = 'suivi_series_fr_cache_v1';
const TMDB_KEY_STORAGE = 'suivi_series_tmdb_key_v1';
const THEME_STORAGE_KEY = 'suivi_series_theme_v1';
const getLocalShowsKey = (uid) => 'suivi_series_shows_' + uid + '_v1';
const getLastRankKey = (uid) => 'suivi_series_last_rank_' + uid;

const FALLBACK_CATALOG = [
    { id: 82, name: 'Game of Thrones', genres: ['Drama', 'Fantasy', 'Adventure'], rating: { average: 8.9 }, network: { name: 'HBO' }, averageRuntime: 58, status: 'Ended', image: { medium: 'https://static.tvmaze.com/uploads/images/medium_portrait/498/1245274.jpg' }, summary: 'Neuf familles nobles se battent pour le contrôle des terres mythiques de Westeros.' },
    { id: 169, name: 'Breaking Bad', genres: ['Drama', 'Crime', 'Thriller'], rating: { average: 9.2 }, network: { name: 'AMC' }, averageRuntime: 47, status: 'Ended', image: { medium: 'https://static.tvmaze.com/uploads/images/medium_portrait/501/1253519.jpg' }, summary: "Un professeur de chimie atteint d'un cancer s'associe à un ancien élève pour fabriquer de la méthamphétamine." },
    { id: 2993, name: 'Stranger Things', genres: ['Drama', 'Horror', 'Science-Fiction'], rating: { average: 8.5 }, webChannel: { name: 'Netflix' }, averageRuntime: 55, status: 'Running', image: { medium: 'https://static.tvmaze.com/uploads/images/medium_portrait/595/1489169.jpg' }, summary: 'Quand un jeune garçon disparaît, une petite ville découvre des expériences secrètes et des forces surnaturelles.' },
    { id: 44933, name: 'Severance', genres: ['Drama', 'Science-Fiction', 'Thriller'], rating: { average: 8.4 }, webChannel: { name: 'Apple TV+' }, averageRuntime: 48, status: 'Running', image: { medium: 'https://static.tvmaze.com/uploads/images/medium_portrait/550/1376450.jpg' }, summary: 'Les souvenirs professionnels et personnels des employés de Lumon Industries ont été chirurgicalement séparés.' },
    { id: 52663, name: 'The Bear', genres: ['Drama', 'Comedy'], rating: { average: 8.2 }, webChannel: { name: 'Disney+' }, averageRuntime: 32, status: 'Running', image: { medium: 'https://static.tvmaze.com/uploads/images/medium_portrait/523/1308338.jpg' }, summary: 'Un jeune chef gastronomique rentre à Chicago pour reprendre la sandwicherie familiale.' },
    { id: 50039, name: 'The Last of Us', genres: ['Drama', 'Action', 'Science-Fiction'], rating: { average: 8.4 }, network: { name: 'HBO' }, averageRuntime: 55, status: 'Running', image: { medium: 'https://static.tvmaze.com/uploads/images/medium_portrait/563/1409008.jpg' }, summary: 'Vingt ans après la destruction de la civilisation moderne, Joel est engagé pour escorter Ellie hors d’une zone de quarantaine.' },
    { id: 17861, name: 'Dark', genres: ['Drama', 'Mystery', 'Science-Fiction'], rating: { average: 8.6 }, webChannel: { name: 'Netflix' }, averageRuntime: 52, status: 'Ended', image: { medium: 'https://static.tvmaze.com/uploads/images/medium_portrait/504/1262353.jpg' }, summary: 'La disparition d’enfants dans une ville allemande révèle des secrets et un mystère temporel sur quatre générations.' },
    { id: 305, name: 'Black Mirror', genres: ['Drama', 'Science-Fiction', 'Thriller'], rating: { average: 8.3 }, webChannel: { name: 'Netflix' }, averageRuntime: 55, status: 'Running', image: { medium: 'https://static.tvmaze.com/uploads/images/medium_portrait/565/1414147.jpg' }, summary: 'Une anthologie explorant les dérives sombres et fascinantes de la technologie moderne.' },
    { id: 431, name: 'Friends', genres: ['Comedy', 'Romance'], rating: { average: 8.5 }, network: { name: 'NBC' }, averageRuntime: 22, status: 'Ended', image: { medium: 'https://static.tvmaze.com/uploads/images/medium_portrait/41/104550.jpg' }, summary: 'La vie quotidienne, les amours et les amitiés de six jeunes New-Yorkais inséparables.' },
    { id: 32668, name: 'Arcane', genres: ['Animation', 'Action', 'Fantasy'], rating: { average: 8.8 }, webChannel: { name: 'Netflix' }, averageRuntime: 42, status: 'Ended', image: { medium: 'https://static.tvmaze.com/uploads/images/medium_portrait/541/1354558.jpg' }, summary: 'Dans les cités rivales de Piltover et Zaun, deux sœurs s’affrontent sur fond de magie et de conflits.' },
    { id: 41698, name: 'Ted Lasso', genres: ['Comedy', 'Drama', 'Sports'], rating: { average: 8.5 }, webChannel: { name: 'Apple TV+' }, averageRuntime: 34, status: 'Running', image: { medium: 'https://static.tvmaze.com/uploads/images/medium_portrait/454/1136723.jpg' }, summary: 'Un entraîneur de football américain optimiste est recruté pour diriger un club de football anglais.' },
    { id: 618, name: 'Better Call Saul', genres: ['Drama', 'Crime', 'Legal'], rating: { average: 8.7 }, network: { name: 'AMC' }, averageRuntime: 48, status: 'Ended', image: { medium: 'https://static.tvmaze.com/uploads/images/medium_portrait/501/1253515.jpg' }, summary: "L'ascension et la transformation de l'avocat Jimmy McGill en Saul Goodman." }
];

/* --------------------------------------------------------------------------
   Helpers généraux & stockage sécurisé
   -------------------------------------------------------------------------- */
const getFallbackPoster = (t) => 'https://placehold.co/300x450/161A26/818CF8?text=' + encodeURIComponent((t || 'Série').slice(0, 16));
const escapeHtml = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const stripHtml = (h) => {
    const d = document.createElement('div');
    d.innerHTML = h || '';
    return (d.textContent || '').trim();
};

function safeGetStorage(key, fallback = null) {
    try {
        const val = localStorage.getItem(key);
        return val === null ? fallback : val;
    } catch {
        return fallback;
    }
}

function safeSetStorage(key, value) {
    try {
        localStorage.setItem(key, value);
        return true;
    } catch {
        showToast("Espace de stockage local saturé. Exportez vos données ou supprimez d'anciennes séries.", 'error');
        return false;
    }
}

function translateGenre(g) {
    return GENRE_FR[g] || g || '';
}

function formatWatchTime(totalMinutes) {
    const mins = Math.max(0, Math.round(Number(totalMinutes) || 0));
    if (mins < 60) return mins + ' min';
    const hours = Math.floor(mins / 60);
    const remMins = mins % 60;
    if (hours < 24) return remMins > 0 ? (hours + 'h ' + remMins + 'm') : (hours + 'h');
    const days = Math.floor(hours / 24);
    const remHours = hours % 24;
    return remHours > 0 ? (days + 'j ' + remHours + 'h') : (days + 'j');
}

function formatAirDateFR(dateStr) {
    if (!dateStr) return '';
    const parts = String(dateStr).split('-');
    if (parts.length !== 3) return dateStr;
    return parts[2] + '/' + parts[1];
}

function isFutureDate(dateStr) {
    if (!dateStr) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const d = new Date(dateStr + 'T00:00:00');
    return !isNaN(d.getTime()) && d > today;
}

function getGreeting() {
    const h = new Date().getHours();
    if (h >= 18 || h < 5) return 'Bonsoir,';
    return 'Bonjour,';
}

function detectPlatform(networkName) {
    const n = String(networkName || '').toLowerCase();
    if (!n) return 'Autre';
    if (n.includes('netflix')) return 'Netflix';
    if (n.includes('amazon') || n.includes('prime video')) return 'Prime Video';
    if (n.includes('disney') || n.includes('hulu') || n.includes('fx')) return 'Disney+';
    if (n.includes('apple')) return 'Apple TV+';
    if (n.includes('canal')) return 'Canal+';
    if (n.includes('hbo') || n.includes('max')) return 'Max';
    return 'Autre';
}

function getTmdbKey() {
    return (safeGetStorage(TMDB_KEY_STORAGE, '') || '').trim();
}

function updateSourceBadges() {
    const hasTmdb = !!getTmdbKey();
    const badge = document.getElementById('add-source-badge');
    if (badge) {
        badge.textContent = hasTmdb ? 'TMDB FR' : 'TVMaze';
        badge.className = hasTmdb
            ? 'px-2 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-[10px] font-bold text-emerald-300 shrink-0'
            : 'px-2 py-1 rounded-full glass-pill text-[10px] font-bold text-indigo-300 shrink-0';
    }
    const label = document.getElementById('tmdb-status-label');
    if (label) {
        label.textContent = hasTmdb ? 'Activé — Recherche & résumés natifs en français' : 'Désactivé — TVMaze utilisé par défaut';
        label.className = hasTmdb ? 'text-[10px] text-emerald-300 truncate' : 'text-[10px] text-zinc-400 truncate';
    }
}

function safeSlugId(name) {
    const clean = String(name || 'profil')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');
    return 'local_' + (clean || 'user');
}

/* --------------------------------------------------------------------------
   Toasts & Modales génériques (Confirmation, Rank Up, Install Guide)
   -------------------------------------------------------------------------- */
function showToast(msg, type = 'info', options = {}) {
    const c = document.getElementById('toast-container');
    if (!c) return;
    const el = document.createElement('div');
    const bg = type === 'success'
        ? 'bg-emerald-950/95 border-emerald-500/40 text-emerald-100'
        : (type === 'error'
            ? 'bg-rose-950/95 border-rose-500/40 text-rose-100'
            : 'bg-cinema-900/95 border-indigo-500/40 text-white');
    el.className = 'toast-item pointer-events-auto px-4 py-3 rounded-2xl border shadow-xl text-xs font-semibold flex items-center justify-between gap-3 ' + bg;
    const textSpan = document.createElement('span');
    textSpan.textContent = msg;
    el.appendChild(textSpan);

    const duration = options.duration || (options.actionLabel ? 4500 : 2600);
    if (options.actionLabel && typeof options.onAction === 'function') {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11px] font-extrabold shrink-0';
        btn.textContent = options.actionLabel;
        btn.onclick = () => {
            el.remove();
            options.onAction();
        };
        el.appendChild(btn);
    }

    c.appendChild(el);
    setTimeout(() => { if (el.parentNode) el.remove(); }, duration);
}

function askConfirmation(title, message, options = {}) {
    return new Promise((resolve) => {
        const m = document.getElementById('confirm-modal');
        const okBtn = document.getElementById('confirm-ok-btn');
        const cancelBtn = document.getElementById('confirm-cancel-btn');
        const altBtn = document.getElementById('confirm-alt-btn');
        document.getElementById('confirm-title').textContent = title;
        document.getElementById('confirm-message').textContent = message;
        okBtn.textContent = options.okLabel || 'Confirmer';
        okBtn.className = options.okClass || 'px-4 py-2.5 rounded-xl text-sm font-semibold bg-rose-600 text-white';
        cancelBtn.textContent = options.cancelLabel || 'Annuler';

        if (options.altLabel) {
            altBtn.textContent = options.altLabel;
            altBtn.classList.remove('hidden');
        } else {
            altBtn.classList.add('hidden');
        }

        m.classList.remove('hidden');
        m.classList.add('flex');

        const done = (result) => {
            m.classList.add('hidden');
            m.classList.remove('flex');
            activeConfirmResolver.fn = null;
            resolve(result);
        };
        activeConfirmResolver.fn = done;
        cancelBtn.onclick = () => done(false);
        okBtn.onclick = () => done(true);
        altBtn.onclick = () => done('alt');
    });
}

function showRankUpModal(rank, points) {
    const m = document.getElementById('rankup-modal');
    if (!m) return;
    document.getElementById('rankup-icon-box').innerHTML = '<i class="' + rank.icon + '"></i>';
    document.getElementById('rankup-title').textContent = rank.title;
    document.getElementById('rankup-points').textContent = points + ' points';
    m.classList.remove('hidden');
    m.classList.add('flex');
}

function closeRankUpModal() {
    const m = document.getElementById('rankup-modal');
    if (!m) return;
    m.classList.add('hidden');
    m.classList.remove('flex');
}

function closeInstallGuideModal() {
    const m = document.getElementById('install-guide-modal');
    if (!m) return;
    m.classList.add('hidden');
    m.classList.remove('flex');
}

/* --------------------------------------------------------------------------
   Thèmes d'accentuation
   -------------------------------------------------------------------------- */
function applyAccentTheme(id) {
    const t = THEME_PRESETS.find((x) => x.id === id) || THEME_PRESETS[0];
    document.documentElement.style.setProperty('--accent-start', t.start);
    document.documentElement.style.setProperty('--accent-end', t.end);
    document.documentElement.style.setProperty('--accent-text', t.text);
    document.documentElement.style.setProperty('--accent-glow', t.glow);
    safeSetStorage(THEME_STORAGE_KEY, t.id);
    const label = document.getElementById('current-theme-label');
    if (label) label.textContent = t.name;
    const picker = document.getElementById('theme-color-picker');
    if (picker) {
        picker.innerHTML = THEME_PRESETS.map((p) =>
            '<button type="button" aria-label="' + escapeHtml(p.name) + '" onclick="selectAccentTheme(\'' + p.id + '\')" style="background:linear-gradient(135deg,' + p.start + ',' + p.end + ')" class="aspect-square rounded-2xl flex items-center justify-center ' + (p.id === t.id ? 'ring-2 ring-white' : 'opacity-75') + '">' +
            (p.id === t.id ? '<i class="ph-bold ph-check text-white text-sm"></i>' : '') +
            '</button>'
        ).join('');
    }
}
window.selectAccentTheme = (id) => applyAccentTheme(id);

/* --------------------------------------------------------------------------
   Profils locaux (sans mot de passe en clair) & compatibilité v1-v3
   -------------------------------------------------------------------------- */
function getStoredProfiles() {
    const map = new Map();
    try {
        const list = JSON.parse(safeGetStorage(LOCAL_PROFILES_KEY, '[]') || '[]');
        if (Array.isArray(list)) {
            list.forEach((p) => { if (p && p.uid) map.set(p.uid, p); });
        }
    } catch {}
    // Lecture rétrocompatible d'anciens profils créés en v1-v3 (sans jamais conserver/afficher de mot de passe)
    try {
        const legacy = JSON.parse(safeGetStorage(LOCAL_USERS_KEY, '{}') || '{}');
        Object.values(legacy).forEach((u) => {
            if (u && u.uid && !map.has(u.uid)) {
                const name = u.name || (u.email ? u.email.split('@')[0] : 'Cinéphile');
                map.set(u.uid, { uid: u.uid, name, email: u.email || '', isAnonymous: false });
            }
        });
    } catch {}
    return Array.from(map.values());
}

function saveStoredProfile(profile) {
    if (!profile || !profile.uid || profile.isAnonymous) return;
    let list = [];
    try {
        const raw = JSON.parse(safeGetStorage(LOCAL_PROFILES_KEY, '[]') || '[]');
        if (Array.isArray(raw)) list = raw;
    } catch {}
    const idx = list.findIndex((p) => p.uid === profile.uid);
    const clean = { uid: profile.uid, name: profile.name, email: profile.email || '', isAnonymous: false };
    if (idx !== -1) list[idx] = clean;
    else list.unshift(clean);
    safeSetStorage(LOCAL_PROFILES_KEY, JSON.stringify(list));
}

function renderProfileSelectorList() {
    const profiles = getStoredProfiles();
    const section = document.getElementById('existing-profiles-section');
    const listEl = document.getElementById('existing-profiles-list');
    if (!section || !listEl) return;
    if (profiles.length === 0) {
        section.classList.add('hidden');
        return;
    }
    section.classList.remove('hidden');
    listEl.innerHTML = profiles.map((p) => {
        const label = p.name || (p.email ? p.email.split('@')[0] : 'Profil');
        const initial = label.charAt(0).toUpperCase();
        const showsCount = getLocalShows(p.uid).length;
        return '<button type="button" onclick="openLocalProfile(\'' + escapeHtml(p.uid) + '\')" class="w-full glass-pill rounded-2xl p-3 flex items-center gap-3 text-left">' +
            '<span class="w-10 h-10 rounded-xl btn-cinema text-white font-extrabold flex items-center justify-center shrink-0">' + escapeHtml(initial) + '</span>' +
            '<span class="flex-1 min-w-0">' +
                '<span class="block text-sm font-bold text-white truncate">' + escapeHtml(label) + '</span>' +
                '<span class="block text-[11px] text-zinc-400">' + showsCount + ' série(s)</span>' +
            '</span>' +
            '<i class="ph-bold ph-caret-right text-zinc-400"></i>' +
        '</button>';
    }).join('');
}

window.openLocalProfile = (uid) => {
    const profile = getStoredProfiles().find((p) => p.uid === uid);
    if (!profile) return;
    safeSetStorage(LOCAL_SESSION_KEY, JSON.stringify(profile));
    applyAuthenticatedUserUI(profile);
};

/* --------------------------------------------------------------------------
   CRUD Séries (localStorage)
   -------------------------------------------------------------------------- */
const getLocalShows = (uid) => {
    try {
        const raw = JSON.parse(safeGetStorage(getLocalShowsKey(uid), '[]') || '[]');
        return Array.isArray(raw) ? raw : [];
    } catch {
        return [];
    }
};
const saveLocalShows = (uid, list) => safeSetStorage(getLocalShowsKey(uid), JSON.stringify(list));

function refreshLocalState() {
    if (!currentUser) return;
    userShows = getLocalShows(currentUser.uid).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    renderAllViews();
    if (selectedShowId) {
        const s = userShows.find((x) => x.id === selectedShowId);
        if (s) populateDetailModal(s, false);
        else closeDetailModal();
    }
}

function createUserShow(data) {
    const list = getLocalShows(currentUser.uid);
    list.unshift({ id: 'show_' + Date.now() + '_' + Math.floor(Math.random() * 1000), ...data });
    if (saveLocalShows(currentUser.uid, list)) {
        refreshLocalState();
    }
}

function modifyUserShow(id, fields) {
    const list = getLocalShows(currentUser.uid);
    const idx = list.findIndex((s) => s.id === id);
    if (idx !== -1) {
        list[idx] = { ...list[idx], ...fields };
        if (saveLocalShows(currentUser.uid, list)) {
            refreshLocalState();
        }
    }
}

function removeUserShow(id) {
    const next = getLocalShows(currentUser.uid).filter((s) => s.id !== id);
    if (saveLocalShows(currentUser.uid, next)) {
        refreshLocalState();
    }
}

function applyAuthenticatedUserUI(user) {
    document.getElementById('greeting-text').textContent = getGreeting();
    if (user) {
        currentUser = user;
        document.getElementById('auth-screen').classList.add('hidden');
        document.getElementById('auth-screen').classList.remove('flex');
        document.getElementById('app-shell').classList.remove('hidden');
        document.getElementById('app-shell').classList.add('flex');
        document.getElementById('bottom-nav').classList.remove('hidden');
        const name = user.isAnonymous ? 'Invité Cinéma' : (user.name || user.email?.split('@')[0] || 'Cinéphile');
        document.getElementById('header-user-name').textContent = name;
        document.getElementById('profile-name').textContent = name;
        document.getElementById('profile-avatar-large').textContent = name.charAt(0).toUpperCase();
        document.getElementById('profile-email').textContent = user.isAnonymous
            ? 'Mode invité • Données locales'
            : (user.email ? user.email + ' • Local' : 'Profil local sur cet appareil');
        updateSourceBadges();
        refreshLocalState();
    } else {
        currentUser = null;
        document.getElementById('app-shell').classList.add('hidden');
        document.getElementById('app-shell').classList.remove('flex');
        document.getElementById('bottom-nav').classList.add('hidden');
        document.getElementById('auth-screen').classList.remove('hidden');
        document.getElementById('auth-screen').classList.add('flex');
        renderProfileSelectorList();
    }
}

/* --------------------------------------------------------------------------
   Traduction française avec cache persistant (max 200 entrées)
   -------------------------------------------------------------------------- */
const translationCache = new Map();
(function loadTranslationCache() {
    try {
        const stored = JSON.parse(safeGetStorage(FR_CACHE_KEY, '{}') || '{}');
        if (stored && typeof stored === 'object') {
            Object.entries(stored).slice(-200).forEach(([k, v]) => translationCache.set(k, v));
        }
    } catch {}
})();

function persistTranslationCache() {
    try {
        const obj = {};
        const entries = Array.from(translationCache.entries()).slice(-200);
        entries.forEach(([k, v]) => { obj[k] = v; });
        safeSetStorage(FR_CACHE_KEY, JSON.stringify(obj));
    } catch {}
}

async function translateTextToFrench(text) {
    const clean = (text || '').replace(/\s+/g, ' ').trim();
    if (!clean) return '';
    if (translationCache.has(clean)) return translationCache.get(clean);
    try {
        const res = await fetchWithTimeout(
            'https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=fr&dt=t&q=' + encodeURIComponent(clean),
            5500
        );
        if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data?.[0])) {
                const fr = data[0].map((p) => p[0] || '').join('').trim();
                if (fr) {
                    translationCache.set(clean, fr);
                    persistTranslationCache();
                    return fr;
                }
            }
        }
    } catch {}
    return clean;
}

async function fetchWithTimeout(url, ms = 6500) {
    const c = new AbortController();
    const t = setTimeout(() => c.abort(), ms);
    try {
        return await fetch(url, { signal: c.signal });
    } finally {
        clearTimeout(t);
    }
}

/* --------------------------------------------------------------------------
   Recherche & Import (TVMaze par défaut, TMDB FR optionnel)
   -------------------------------------------------------------------------- */
function showAlreadyInLibrary(id, title, source = 'tvmaze') {
    const idStr = String(id);
    const titleLow = (title || '').toLowerCase();
    return userShows.some((u) => {
        if (source === 'tmdb' && u.tmdbId && String(u.tmdbId) === idStr) return true;
        if (source === 'tvmaze' && u.tvmazeId && String(u.tvmazeId) === idStr) return true;
        return (u.title || '').toLowerCase() === titleLow;
    });
}

async function searchShowsFromTMDB(query) {
    const key = getTmdbKey();
    const res = await fetchWithTimeout(
        'https://api.themoviedb.org/3/search/tv?api_key=' + encodeURIComponent(key) + '&language=fr-FR&query=' + encodeURIComponent(query),
        6500
    );
    if (!res.ok) throw new Error('TMDB HTTP ' + res.status);
    const data = await res.json();
    return (data.results || []).slice(0, 10).map((r) => ({
        source: 'tmdb',
        id: r.id,
        name: r.name || r.original_name || 'Série',
        poster: r.poster_path ? 'https://image.tmdb.org/t/p/w342' + r.poster_path : getFallbackPoster(r.name),
        summary: r.overview || '',
        year: r.first_air_date ? r.first_air_date.slice(0, 4) : '',
        rating: r.vote_average ? Number(r.vote_average).toFixed(1) : null,
        alreadyFr: true
    }));
}

async function searchShowsFromTVMaze(query) {
    const res = await fetchWithTimeout('https://api.tvmaze.com/search/shows?q=' + encodeURIComponent(query), 6500);
    if (!res.ok) throw new Error('TVMaze HTTP ' + res.status);
    const data = await res.json();
    return (data || []).slice(0, 10).map((item) => {
        const s = item.show;
        return {
            source: 'tvmaze',
            id: s.id,
            name: s.name || 'Série',
            poster: s.image?.medium || getFallbackPoster(s.name),
            summary: stripHtml(s.summary),
            year: s.premiered ? s.premiered.slice(0, 4) : '',
            rating: s.rating?.average || null,
            network: s.network?.name || s.webChannel?.name || '',
            alreadyFr: false
        };
    });
}

function renderSearchResults(results) {
    const container = document.getElementById('search-results');
    container.innerHTML = results.map((s) => {
        const added = showAlreadyInLibrary(s.id, s.name, s.source);
        const btnKey = s.source + '_' + s.id;
        const importing = importingShowIds.has(btnKey);
        const metaParts = [];
        if (s.year) metaParts.push(s.year);
        if (s.network) metaParts.push(escapeHtml(s.network));
        if (s.rating) metaParts.push('★ ' + s.rating);
        const onclickAttr = s.source === 'tmdb'
            ? 'importTMDBShow(' + s.id + ', this)'
            : 'importTVMazeShow(' + s.id + ', this)';
        return '<div class="glass-card rounded-2xl p-3 flex gap-3 items-start">' +
            '<img src="' + s.poster + '" alt="' + escapeHtml(s.name) + '" class="w-16 h-24 object-cover rounded-xl shrink-0 bg-cinema-800">' +
            '<div class="flex-1 min-w-0">' +
                '<h4 class="text-sm font-extrabold text-white truncate">' + escapeHtml(s.name) + '</h4>' +
                (metaParts.length ? '<p class="text-[10px] font-semibold text-zinc-400 mt-0.5">' + metaParts.join(' • ') + '</p>' : '') +
                '<p id="search-summary-' + s.source + '-' + s.id + '" class="text-[11px] text-zinc-400 line-clamp-2 mt-1">' + escapeHtml(s.summary || 'Aucun résumé.') + '</p>' +
                '<div class="mt-2 flex justify-end">' +
                    '<button type="button" data-import-btn="' + btnKey + '" ' + ((added || importing) ? 'disabled' : 'onclick="' + onclickAttr + '"') +
                    ' class="px-3.5 py-1.5 rounded-xl text-xs font-bold ' + (added ? 'bg-emerald-500/15 text-emerald-300' : (importing ? 'bg-white/10 text-zinc-400' : 'btn-cinema text-white')) + '">' +
                    (added ? 'Dans ma liste' : (importing ? 'Ajout...' : '+ Ajouter')) +
                    '</button>' +
                '</div>' +
            '</div>' +
        '</div>';
    }).join('');
}

function markImportButtonsAsAdded(key) {
    document.querySelectorAll('[data-import-btn="' + key + '"]').forEach((btn) => {
        btn.disabled = true;
        btn.removeAttribute('onclick');
        btn.className = 'px-3.5 py-1.5 rounded-xl text-xs font-bold bg-emerald-500/15 text-emerald-300';
        btn.textContent = 'Dans ma liste';
    });
}

async function fetchEpisodesMapFromTVMaze(tvmazeId) {
    const res = await fetchWithTimeout('https://api.tvmaze.com/shows/' + tvmazeId + '/episodes', 6500);
    if (!res.ok) return null;
    const epsList = await res.json();
    const map = {};
    let count = 0;
    for (const ep of epsList) {
        if (!ep || ep.season == null || ep.number == null) continue;
        const k = String(ep.season);
        if (!map[k]) map[k] = [];
        map[k].push({
            number: ep.number,
            name: ep.name || ('Épisode ' + ep.number),
            summary: stripHtml(ep.summary),
            runtime: ep.runtime || null,
            airdate: ep.airdate || null
        });
        count++;
    }
    return { episodesBySeason: map, totalEpisodes: count, totalSeasons: Object.keys(map).length || 1 };
}

async function fetchShowMetaFromTVMaze(tvmazeId) {
    const res = await fetchWithTimeout('https://api.tvmaze.com/shows/' + tvmazeId + '?embed=episodes', 6500);
    if (!res.ok) return null;
    const d = await res.json();
    const episodesBySeason = {};
    let totalEpisodes = 0;
    for (const ep of (d._embedded?.episodes || [])) {
        if (!ep || ep.season == null || ep.number == null) continue;
        const k = String(ep.season);
        if (!episodesBySeason[k]) episodesBySeason[k] = [];
        episodesBySeason[k].push({
            number: ep.number,
            name: ep.name || ('Épisode ' + ep.number),
            summary: stripHtml(ep.summary),
            runtime: ep.runtime || null,
            airdate: ep.airdate || null
        });
        totalEpisodes++;
    }
    return {
        showObj: d,
        episodesBySeason,
        totalEpisodes,
        totalSeasons: Object.keys(episodesBySeason).length || 1,
        averageRuntime: d.averageRuntime || d.runtime || null,
        showStatus: d.status || ''
    };
}

window.importTVMazeShow = async function (id, btnEl) {
    const key = 'tvmaze_' + id;
    if (importingShowIds.has(key)) return;
    importingShowIds.add(key);
    if (btnEl) {
        btnEl.disabled = true;
        btnEl.textContent = 'Ajout...';
        btnEl.className = 'px-3.5 py-1.5 rounded-xl text-xs font-bold bg-white/10 text-zinc-300';
    }
    try {
        let showObj = FALLBACK_CATALOG.find((s) => Number(s.id) === Number(id));
        let episodesBySeason = {};
        let totalEpisodes = 0;
        let totalSeasons = 1;
        let averageRuntime = showObj?.averageRuntime || null;
        let showStatus = showObj?.status || '';

        try {
            const fetched = await fetchShowMetaFromTVMaze(id);
            if (fetched) {
                showObj = fetched.showObj;
                episodesBySeason = fetched.episodesBySeason;
                totalEpisodes = fetched.totalEpisodes;
                totalSeasons = fetched.totalSeasons;
                averageRuntime = fetched.averageRuntime;
                showStatus = fetched.showStatus;
            }
        } catch {}

        if (!showObj) {
            showToast('Impossible de récupérer cette série.', 'error');
            return;
        }
        if (showAlreadyInLibrary(showObj.id, showObj.name, 'tvmaze')) {
            markImportButtonsAsAdded(key);
            showToast('"' + showObj.name + '" est déjà dans votre liste.', 'info');
            return;
        }

        const networkName = showObj.network?.name || showObj.webChannel?.name || 'Série TV';
        const rawSum = stripHtml(showObj.summary);
        const frSum = rawSum ? await translateTextToFrench(rawSum) : '';

        createUserShow({
            tvmazeId: String(showObj.id),
            source: 'tvmaze',
            title: showObj.name,
            poster: showObj.image?.medium || getFallbackPoster(showObj.name),
            banner: showObj.image?.original || showObj.image?.medium || getFallbackPoster(showObj.name),
            network: networkName,
            platform: detectPlatform(networkName),
            genres: showObj.genres || [],
            rating: showObj.rating?.average || null,
            userRating: 0,
            averageRuntime,
            showStatus,
            summary: frSum || rawSum,
            summaryLang: 'fr',
            status: 'En cours',
            viewingMode: 'Solo',
            currentSeason: 1,
            currentEpisode: 1,
            currentMinute: 0,
            totalSeasons,
            totalEpisodes,
            episodesBySeason,
            notes: '',
            updatedAt: Date.now()
        });
        markImportButtonsAsAdded(key);
        showToast('"' + showObj.name + '" ajoutée !', 'success');
    } finally {
        importingShowIds.delete(key);
    }
};

window.importTMDBShow = async function (id, btnEl) {
    const apiKey = getTmdbKey();
    if (!apiKey) return;
    const key = 'tmdb_' + id;
    if (importingShowIds.has(key)) return;
    importingShowIds.add(key);
    if (btnEl) {
        btnEl.disabled = true;
        btnEl.textContent = 'Ajout...';
        btnEl.className = 'px-3.5 py-1.5 rounded-xl text-xs font-bold bg-white/10 text-zinc-300';
    }
    try {
        const res = await fetchWithTimeout(
            'https://api.themoviedb.org/3/tv/' + id + '?api_key=' + encodeURIComponent(apiKey) + '&language=fr-FR&append_to_response=watch/providers',
            7000
        );
        if (!res.ok) throw new Error('TMDB detail error');
        const showObj = await res.json();

        if (showAlreadyInLibrary(showObj.id, showObj.name, 'tmdb')) {
            markImportButtonsAsAdded(key);
            showToast('"' + showObj.name + '" est déjà dans votre liste.', 'info');
            return;
        }

        const episodesBySeason = {};
        let totalEpisodes = 0;
        const seasons = (showObj.seasons || []).filter((s) => s.season_number >= 1).slice(0, 15);
        for (const sMeta of seasons) {
            try {
                const sRes = await fetchWithTimeout(
                    'https://api.themoviedb.org/3/tv/' + id + '/season/' + sMeta.season_number + '?api_key=' + encodeURIComponent(apiKey) + '&language=fr-FR',
                    6000
                );
                if (sRes.ok) {
                    const sData = await sRes.json();
                    const k = String(sMeta.season_number);
                    episodesBySeason[k] = (sData.episodes || []).map((ep) => ({
                        number: ep.episode_number,
                        name: ep.name || ('Épisode ' + ep.episode_number),
                        summary: ep.overview || '',
                        runtime: ep.runtime || null,
                        airdate: ep.air_date || null
                    }));
                    totalEpisodes += episodesBySeason[k].length;
                }
            } catch {}
        }

        // Plateforme FR si dispo
        let platform = 'Autre';
        const frFlat = showObj['watch/providers']?.results?.FR?.flatrate || [];
        if (frFlat.length > 0) {
            platform = detectPlatform(frFlat[0].provider_name);
        }
        if (platform === 'Autre' && showObj.networks?.length > 0) {
            platform = detectPlatform(showObj.networks[0].name);
        }

        const networkName = showObj.networks?.[0]?.name || frFlat[0]?.provider_name || 'Série TV';
        const averageRuntime = Array.isArray(showObj.episode_run_time) && showObj.episode_run_time[0]
            ? showObj.episode_run_time[0]
            : null;
        const showStatus = (showObj.status === 'Returning Series' || showObj.status === 'In Production') ? 'Running' : (showObj.status === 'Ended' || showObj.status === 'Canceled' ? 'Ended' : showObj.status || '');

        createUserShow({
            tmdbId: String(showObj.id),
            source: 'tmdb',
            title: showObj.name || showObj.original_name,
            poster: showObj.poster_path ? 'https://image.tmdb.org/t/p/w342' + showObj.poster_path : getFallbackPoster(showObj.name),
            banner: showObj.backdrop_path
                ? 'https://image.tmdb.org/t/p/w780' + showObj.backdrop_path
                : (showObj.poster_path ? 'https://image.tmdb.org/t/p/w500' + showObj.poster_path : getFallbackPoster(showObj.name)),
            network: networkName,
            platform,
            genres: (showObj.genres || []).map((g) => g.name),
            rating: showObj.vote_average ? Number(showObj.vote_average.toFixed(1)) : null,
            userRating: 0,
            averageRuntime,
            showStatus,
            summary: showObj.overview || '',
            summaryLang: 'fr',
            status: 'En cours',
            viewingMode: 'Solo',
            currentSeason: 1,
            currentEpisode: 1,
            currentMinute: 0,
            totalSeasons: Object.keys(episodesBySeason).length || showObj.number_of_seasons || 1,
            totalEpisodes: totalEpisodes || showObj.number_of_episodes || 0,
            episodesBySeason,
            notes: '',
            updatedAt: Date.now()
        });
        markImportButtonsAsAdded(key);
        showToast('"' + showObj.name + '" ajoutée (FR) !', 'success');
    } catch {
        showToast('Erreur lors de l’import TMDB. Vérifiez votre clé API.', 'error');
    } finally {
        importingShowIds.delete(key);
    }
};

/* --------------------------------------------------------------------------
   Calculs de progression, minutes & temps total regardé
   -------------------------------------------------------------------------- */
function getCurrentEpisodeObject(show) {
    if (!show) return null;
    const curS = show.currentSeason || 1;
    const curE = show.currentEpisode || 1;
    return (show.episodesBySeason?.[String(curS)] || []).find((e) => e.number === curE) || null;
}

function getCurrentEpisodeRuntime(show) {
    if (!show) return null;
    const epObj = getCurrentEpisodeObject(show);
    return epObj?.runtime || show.averageRuntime || null;
}

function formatMinuteLabel(min, runtime) {
    const val = Math.max(0, Math.round(Number(min) || 0));
    if (val <= 0) return '';
    return runtime ? (val + ' / ' + runtime + ' min') : (val + ' min');
}

function getShowWatchedStats(show) {
    const curS = show.currentSeason || 1;
    const curE = show.currentEpisode || 1;
    const keys = Object.keys(show.episodesBySeason || {}).map(Number).sort((a, b) => a - b);
    const defaultEpLen = show.averageRuntime || 42;
    let watchedEps = 0;
    let completedSeasons = 0;
    let watchedMinutes = 0;

    if (show.status === 'Terminée') {
        if (keys.length > 0) {
            for (const s of keys) {
                const eps = show.episodesBySeason[String(s)] || [];
                watchedEps += eps.length;
                for (const ep of eps) watchedMinutes += (ep.runtime || defaultEpLen);
            }
            completedSeasons = keys.length;
        } else {
            watchedEps = show.totalEpisodes || Math.max(1, curS * 8);
            completedSeasons = curS;
            watchedMinutes = watchedEps * defaultEpLen;
        }
        return { watchedEps, completedSeasons, watchedMinutes };
    }

    if (keys.length > 0) {
        for (const s of keys) {
            const eps = show.episodesBySeason[String(s)] || [];
            if (s < curS) {
                watchedEps += eps.length;
                completedSeasons++;
                for (const ep of eps) watchedMinutes += (ep.runtime || defaultEpLen);
            } else if (s === curS) {
                const isUpToDate = show.status === 'À jour';
                for (const ep of eps) {
                    if (isUpToDate || ep.number < curE) {
                        watchedEps++;
                        watchedMinutes += (ep.runtime || defaultEpLen);
                    }
                }
                if (isUpToDate && eps.length > 0) completedSeasons++;
            }
        }
    } else {
        watchedEps = ((curS - 1) * 10) + Math.max(0, curE - 1);
        completedSeasons = Math.max(0, curS - 1);
        watchedMinutes = watchedEps * defaultEpLen;
    }

    // Ajouter la minute en cours s'il est en pause dans l'épisode
    if (show.status !== 'À jour' && (show.currentMinute || 0) > 0) {
        watchedMinutes += Math.max(0, Math.round(Number(show.currentMinute) || 0));
    }

    return { watchedEps, completedSeasons, watchedMinutes };
}

function getShowProgressPercent(show) {
    if (show.status === 'Terminée' || show.status === 'À jour') return 100;
    const { watchedEps } = getShowWatchedStats(show);
    if (show.totalEpisodes > 0) {
        return Math.min(100, Math.round((watchedEps / show.totalEpisodes) * 100));
    }
    return 0;
}

function updateEpisodeMinute(id, minutes, { showFeedback = false } = {}) {
    const show = userShows.find((x) => x.id === id);
    if (!show) return;
    const val = Math.max(0, Math.min(600, Math.round(Number(minutes) || 0)));
    const nextStatus = (val > 0 && (show.status === 'À voir' || show.status === 'Terminée' || show.status === 'À jour'))
        ? 'En cours'
        : show.status;
    modifyUserShow(id, { currentMinute: val, status: nextStatus, updatedAt: Date.now() });
    if (showFeedback) {
        showToast(val > 0 ? ('Arrêt enregistré à ' + val + ' min') : "Minute d'arrêt réinitialisée", 'success');
    }
}

/* --------------------------------------------------------------------------
   Rendu principal (En cours, À jour, Ma Liste, Stats & Rang)
   -------------------------------------------------------------------------- */
function renderWatchCard(s, isHero) {
    const min = Math.max(0, Math.round(Number(s.currentMinute) || 0));
    const run = getCurrentEpisodeRuntime(s);
    const label = formatMinuteLabel(min, run);
    const epPct = (min > 0 && run > 0) ? Math.min(100, Math.round((min / run) * 100)) : 0;
    const badge = label ? '<span class="px-1.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/30 text-[10px] font-bold text-amber-300 shrink-0">⏸ ' + label + '</span>' : '';
    const bar = epPct > 0 ? '<div class="w-full h-1 bg-cinema-950 rounded-full overflow-hidden ' + (isHero ? 'mt-2' : 'mt-1.5') + '"><div class="h-full bg-amber-400" style="width:' + epPct + '%"></div></div>' : '';
    const pauseCls = min > 0 ? 'bg-amber-500/20 border border-amber-400/40 text-amber-300' : 'glass-pill text-zinc-300';
    const epObj = getCurrentEpisodeObject(s);
    const airBadge = (epObj?.airdate && isFutureDate(epObj.airdate))
        ? '<span class="px-1.5 py-0.5 rounded-full bg-sky-500/20 text-sky-300 text-[9px] font-bold shrink-0">Sort le ' + formatAirDateFR(epObj.airdate) + '</span>'
        : '';
    const code = 'S' + String(s.currentSeason || 1).padStart(2, '0') + ' • E' + String(s.currentEpisode || 1).padStart(2, '0');

    return '<div onclick="openDetailModal(\'' + s.id + '\')" class="glass-card ' + (isHero ? 'rounded-3xl p-4 gap-3.5' : 'rounded-2xl p-3 gap-3') + ' flex items-center cursor-pointer">' +
        '<img src="' + s.poster + '" alt="' + escapeHtml(s.title) + '" class="' + (isHero ? 'w-16 h-24 rounded-2xl' : 'w-14 h-20 rounded-xl') + ' object-cover shrink-0 bg-cinema-800">' +
        '<div class="flex-1 min-w-0">' +
            '<h4 class="' + (isHero ? 'text-base' : 'text-sm') + ' font-extrabold text-white truncate">' + escapeHtml(s.title) + '</h4>' +
            '<div class="flex items-center gap-1.5 flex-wrap mt-1">' +
                '<p class="' + (isHero ? 'text-xs font-bold text-indigo-300' : 'text-[11px] font-semibold text-zinc-300') + '">' + code + '</p>' +
                badge + airBadge +
            '</div>' +
            (isHero && epObj?.name ? '<p class="text-[11px] text-zinc-400 truncate mt-0.5">' + escapeHtml(epObj.name) + '</p>' : '') +
            bar +
        '</div>' +
        '<div class="flex items-center gap-1.5 shrink-0">' +
            '<button type="button" aria-label="Noter la minute d\'arrêt" onclick="event.stopPropagation(); openMinuteModal(\'' + s.id + '\')" class="' + (isHero ? 'w-10 h-11 rounded-2xl' : 'w-9 h-10 rounded-xl') + ' ' + pauseCls + ' flex items-center justify-center"><i class="ph-fill ph-pause text-base"></i></button>' +
            '<button type="button" aria-label="Marquer épisode vu" onclick="event.stopPropagation(); advanceNextEpisode(\'' + s.id + '\')" class="' + (isHero ? 'w-11 h-11 rounded-2xl btn-cinema text-white' : 'w-10 h-10 rounded-xl glass-pill text-indigo-300') + ' flex items-center justify-center"><i class="ph-bold ph-check ' + (isHero ? 'text-lg' : '') + '"></i></button>' +
        '</div>' +
    '</div>';
}

function renderAllViews() {
    let eps = 0;
    let seasons = 0;
    let showsDone = 0;
    let totalMinutes = 0;

    for (const s of userShows) {
        const st = getShowWatchedStats(s);
        eps += st.watchedEps;
        seasons += st.completedSeasons;
        totalMinutes += st.watchedMinutes;
        if (s.status === 'Terminée') showsDone++;
    }

    const pts = (eps * 5) + (seasons * 15) + (showsDone * 50);
    let rankIndex = 0;
    let next = null;
    for (let i = 0; i < RANK_TIERS.length; i++) {
        if (pts >= RANK_TIERS[i].minPoints) {
            rankIndex = i;
            next = RANK_TIERS[i + 1] || null;
        }
    }
    const rank = RANK_TIERS[rankIndex];

    // Détection passage de rang
    if (currentUser) {
        const rankStorageKey = getLastRankKey(currentUser.uid);
        const storedRankRaw = safeGetStorage(rankStorageKey, null);
        if (storedRankRaw !== null) {
            const prevRankIndex = parseInt(storedRankRaw, 10);
            if (!isNaN(prevRankIndex) && rankIndex > prevRankIndex) {
                showRankUpModal(rank, pts);
            }
        }
        safeSetStorage(rankStorageKey, String(rankIndex));
    }

    const formattedTime = formatWatchTime(totalMinutes);
    document.getElementById('header-rank-icon').innerHTML = '<i class="' + rank.icon + '"></i>';
    document.getElementById('header-rank-title').textContent = rank.title;
    document.getElementById('header-rank-points').textContent = pts + ' pts';
    document.getElementById('prof-rank-name').textContent = rank.title;
    document.getElementById('prof-total-points').textContent = pts;
    document.getElementById('prof-rank-next-label').textContent = next
        ? ('Encore ' + (next.minPoints - pts) + ' pts avant ' + next.title)
        : 'Rang maximal atteint !';
    document.getElementById('prof-rank-bar').style.width = next
        ? Math.min(100, Math.max(5, Math.round(((pts - rank.minPoints) / (next.minPoints - rank.minPoints)) * 100))) + '%'
        : '100%';

    document.getElementById('prof-stat-eps').textContent = eps;
    document.getElementById('prof-stat-seasons').textContent = seasons;
    document.getElementById('prof-stat-shows').textContent = showsDone;
    document.getElementById('prof-stat-time').textContent = formattedTime;

    const watching = userShows.filter((s) => s.status === 'En cours');
    const upToDate = userShows.filter((s) => s.status === 'À jour');

    document.getElementById('stat-watching').textContent = watching.length;
    document.getElementById('stat-episodes').textContent = eps;
    document.getElementById('stat-completed').textContent = showsDone;
    document.getElementById('stat-watchtime').textContent = formattedTime;

    const heroCont = document.getElementById('hero-resume-container');
    const listEl = document.getElementById('watching-list');
    if (watching.length === 0) {
        heroCont.classList.add('hidden');
        listEl.innerHTML = '<div class="glass-card rounded-3xl p-6 text-center space-y-3"><p class="text-sm font-bold text-white">Aucune série en cours</p><p class="text-xs text-zinc-400">Ajoutez une série ou reprenez-en une depuis Ma Liste.</p><button type="button" onclick="switchTab(\'add\')" class="px-4 py-2.5 rounded-xl btn-cinema text-white text-xs font-bold">+ Ajouter une série</button></div>';
    } else {
        heroCont.classList.remove('hidden');
        document.getElementById('hero-resume-card').innerHTML = renderWatchCard(watching[0], true);
        listEl.innerHTML = watching.slice(1).map((s) => renderWatchCard(s, false)).join('');
        if (watching.length === 1) {
            listEl.innerHTML = '<p class="text-[11px] text-zinc-500 text-center py-2">Une seule série en cours pour le moment.</p>';
        }
    }

    const upSection = document.getElementById('uptodate-section');
    const upList = document.getElementById('uptodate-list');
    if (upToDate.length === 0) {
        upSection.classList.add('hidden');
    } else {
        upSection.classList.remove('hidden');
        upList.innerHTML = upToDate.map((s) => {
            const nextFuture = findNextUpcomingEpisode(s);
            const info = nextFuture
                ? ('Prochain ép. le ' + formatAirDateFR(nextFuture.airdate))
                : 'En attente de nouveaux épisodes';
            return '<div onclick="openDetailModal(\'' + s.id + '\')" class="glass-card rounded-2xl p-3 flex items-center gap-3 cursor-pointer">' +
                '<img src="' + s.poster + '" alt="' + escapeHtml(s.title) + '" class="w-12 h-16 object-cover rounded-xl shrink-0 bg-cinema-800">' +
                '<div class="flex-1 min-w-0">' +
                    '<h4 class="text-sm font-bold text-white truncate">' + escapeHtml(s.title) + '</h4>' +
                    '<p class="text-[11px] font-semibold text-sky-300 mt-0.5">' + info + '</p>' +
                '</div>' +
                '<span class="px-2 py-1 rounded-full bg-sky-500/15 text-sky-300 text-[10px] font-bold shrink-0">À jour</span>' +
            '</div>';
        }).join('');
    }

    // Ma Vidéothèque (filtres + tri)
    let filtered = [...userShows];
    if (activeLibraryFilter !== 'all') filtered = filtered.filter((s) => s.status === activeLibraryFilter);
    if (libraryPlatformFilter !== 'all') filtered = filtered.filter((s) => (s.platform || 'Autre') === libraryPlatformFilter);
    if (libraryModeFilter !== 'all') filtered = filtered.filter((s) => (s.viewingMode || 'Solo') === libraryModeFilter);
    if (librarySearchQuery) {
        const q = librarySearchQuery.toLowerCase();
        filtered = filtered.filter((s) => (s.title || '').toLowerCase().includes(q));
    }

    if (librarySortMode === 'title') {
        filtered.sort((a, b) => (a.title || '').localeCompare(b.title || '', 'fr'));
    } else if (librarySortMode === 'progress') {
        filtered.sort((a, b) => getShowProgressPercent(b) - getShowProgressPercent(a));
    } else if (librarySortMode === 'rating') {
        filtered.sort((a, b) => (b.userRating || 0) - (a.userRating || 0) || (b.updatedAt || 0) - (a.updatedAt || 0));
    } else {
        filtered.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    }

    document.getElementById('library-total-badge').textContent = filtered.length === userShows.length
        ? userShows.length + ' série(s)'
        : filtered.length + ' / ' + userShows.length;

    const libEl = document.getElementById('library-list');
    libEl.innerHTML = filtered.length === 0
        ? '<div class="glass-card rounded-3xl p-8 text-center text-xs text-zinc-400">Aucune série ne correspond à ces critères.</div>'
        : '<div class="grid grid-cols-2 gap-3">' + filtered.map((s) => {
            const lMin = Math.max(0, Math.round(Number(s.currentMinute) || 0));
            const pauseBadge = (lMin > 0 && s.status !== 'Terminée' && s.status !== 'À jour')
                ? '<span class="absolute top-2 right-2 px-1.5 py-0.5 rounded-full bg-amber-500/95 text-cinema-950 text-[10px] font-extrabold shadow">⏸ ' + lMin + ' min</span>'
                : '';
            const ratingBadge = (s.userRating > 0)
                ? '<span class="absolute top-2 left-2 px-1.5 py-0.5 rounded-full bg-black/75 text-amber-300 text-[10px] font-extrabold">★ ' + s.userRating + '</span>'
                : '';
            const statusText = s.status === 'Terminée'
                ? '<span class="text-emerald-300">Terminée</span>'
                : (s.status === 'À jour'
                    ? '<span class="text-sky-300">À jour</span>'
                    : ('S' + String(s.currentSeason || 1).padStart(2, '0') + ' • E' + String(s.currentEpisode || 1).padStart(2, '0')));
            return '<div onclick="openDetailModal(\'' + s.id + '\')" class="glass-card rounded-2xl overflow-hidden cursor-pointer">' +
                '<div class="relative aspect-[2/3] bg-cinema-800">' +
                    '<img src="' + s.poster + '" alt="' + escapeHtml(s.title) + '" class="w-full h-full object-cover">' +
                    '<div class="absolute inset-0 bg-gradient-to-t from-cinema-950 via-transparent to-black/30"></div>' +
                    ratingBadge + pauseBadge +
                    '<div class="absolute bottom-2 left-2.5 right-2.5">' +
                        '<p class="text-[10px] font-extrabold text-indigo-300">' + statusText + '</p>' +
                        '<h4 class="text-xs font-extrabold text-white truncate">' + escapeHtml(s.title) + '</h4>' +
                    '</div>' +
                '</div>' +
            '</div>';
        }).join('') + '</div>';
}

function findNextUpcomingEpisode(show) {
    const keys = Object.keys(show.episodesBySeason || {}).map(Number).sort((a, b) => a - b);
    for (const s of keys) {
        const eps = show.episodesBySeason[String(s)] || [];
        for (const ep of eps) {
            if (ep.airdate && isFutureDate(ep.airdate)) {
                return { season: s, ...ep };
            }
        }
    }
    return null;
}

/* --------------------------------------------------------------------------
   Avancer d'un épisode, saison vue & Undo
   -------------------------------------------------------------------------- */
function restoreUndoAction() {
    if (!lastUndoAction) return;
    const { showId, prevShow } = lastUndoAction;
    lastUndoAction = null;
    modifyUserShow(showId, prevShow);
    showToast('Modification annulée', 'info');
}

window.advanceNextEpisode = (id) => {
    const s = userShows.find((x) => x.id === id);
    if (!s) return;
    const prevSnapshot = {
        currentSeason: s.currentSeason || 1,
        currentEpisode: s.currentEpisode || 1,
        currentMinute: s.currentMinute || 0,
        status: s.status || 'En cours',
        updatedAt: s.updatedAt || Date.now()
    };
    lastUndoAction = { showId: id, prevShow: prevSnapshot };

    let curS = s.currentSeason || 1;
    let curE = s.currentEpisode || 1;
    const eps = s.episodesBySeason?.[String(curS)];
    const hasCurrentList = Array.isArray(eps) && eps.length > 0;
    const nextSeasonEps = s.episodesBySeason?.[String(curS + 1)];

    if (hasCurrentList && curE >= eps.length) {
        if (Array.isArray(nextSeasonEps) && nextSeasonEps.length > 0) {
            const firstNext = nextSeasonEps[0];
            if (firstNext?.airdate && isFutureDate(firstNext.airdate)) {
                modifyUserShow(id, { currentSeason: curS + 1, currentEpisode: firstNext.number, currentMinute: 0, status: 'À jour', updatedAt: Date.now() });
                return showToast('Vous êtes à jour ! (+5 pts)', 'success', { actionLabel: 'Annuler', onAction: restoreUndoAction });
            }
            curS++;
            curE = 1;
        } else if (s.showStatus === 'Running') {
            modifyUserShow(id, { currentMinute: 0, status: 'À jour', updatedAt: Date.now() });
            return showToast('Vous êtes à jour ! (+5 pts)', 'success', { actionLabel: 'Annuler', onAction: restoreUndoAction });
        } else {
            modifyUserShow(id, { status: 'Terminée', currentMinute: 0, updatedAt: Date.now() });
            return showToast('Série terminée (+50 pts) !', 'success', { actionLabel: 'Annuler', onAction: restoreUndoAction });
        }
    } else {
        curE++;
        const nextEpObj = hasCurrentList ? eps.find((e) => e.number === curE) : null;
        if (nextEpObj?.airdate && isFutureDate(nextEpObj.airdate)) {
            modifyUserShow(id, { currentSeason: curS, currentEpisode: curE, currentMinute: 0, status: 'À jour', updatedAt: Date.now() });
            return showToast('Vous êtes à jour ! (+5 pts)', 'success', { actionLabel: 'Annuler', onAction: restoreUndoAction });
        }
    }

    modifyUserShow(id, { currentSeason: curS, currentEpisode: curE, currentMinute: 0, status: 'En cours', updatedAt: Date.now() });
    showToast('Épisode validé (+5 pts) !', 'success', { actionLabel: 'Annuler', onAction: restoreUndoAction });
};

function markCurrentViewedSeasonWatched() {
    if (!selectedShowId) return;
    const s = userShows.find((x) => x.id === selectedShowId);
    if (!s) return;
    const prevSnapshot = {
        currentSeason: s.currentSeason || 1,
        currentEpisode: s.currentEpisode || 1,
        currentMinute: s.currentMinute || 0,
        status: s.status || 'En cours',
        updatedAt: s.updatedAt || Date.now()
    };
    lastUndoAction = { showId: s.id, prevShow: prevSnapshot };

    const seasonKeys = Object.keys(s.episodesBySeason || {}).map(Number).sort((a, b) => a - b);
    const nextSeason = seasonKeys.find((k) => k > viewedDetailSeason);
    if (nextSeason && s.episodesBySeason?.[String(nextSeason)]?.length > 0) {
        const firstNext = s.episodesBySeason[String(nextSeason)][0];
        const nextStatus = (firstNext?.airdate && isFutureDate(firstNext.airdate)) ? 'À jour' : 'En cours';
        modifyUserShow(s.id, { currentSeason: nextSeason, currentEpisode: firstNext.number || 1, currentMinute: 0, status: nextStatus, updatedAt: Date.now() });
        showToast('Saison ' + viewedDetailSeason + ' marquée vue !', 'success', { actionLabel: 'Annuler', onAction: restoreUndoAction });
    } else if (s.showStatus === 'Running') {
        modifyUserShow(s.id, { currentSeason: viewedDetailSeason, currentMinute: 0, status: 'À jour', updatedAt: Date.now() });
        showToast('Saison ' + viewedDetailSeason + ' vue — À jour !', 'success', { actionLabel: 'Annuler', onAction: restoreUndoAction });
    } else {
        modifyUserShow(s.id, { currentSeason: viewedDetailSeason, currentMinute: 0, status: 'Terminée', updatedAt: Date.now() });
        showToast('Série terminée (+50 pts) !', 'success', { actionLabel: 'Annuler', onAction: restoreUndoAction });
    }
}

/* --------------------------------------------------------------------------
   Rappel « Précédemment », Saisons & Fiche Détail
   -------------------------------------------------------------------------- */
function syncRecapButtonsUI(show) {
    const epBtn = document.getElementById('recap-tab-ep');
    const sBtn = document.getElementById('recap-tab-season');
    const curS = show ? (show.currentSeason || 1) : 1;
    const canSeason = curS > 1;
    sBtn.classList.toggle('hidden', !canSeason);
    if (!canSeason && activeRecapMode === 'season') activeRecapMode = 'episode';

    if (activeRecapMode === 'episode') {
        epBtn.className = 'px-2.5 py-1 rounded-md text-[10px] font-bold btn-cinema text-white';
        sBtn.className = 'px-2.5 py-1 rounded-md text-[10px] font-bold text-zinc-400' + (canSeason ? '' : ' hidden');
    } else {
        sBtn.className = 'px-2.5 py-1 rounded-md text-[10px] font-bold btn-cinema text-white';
        epBtn.className = 'px-2.5 py-1 rounded-md text-[10px] font-bold text-zinc-400';
    }
}

window.switchRecapMode = function (mode) {
    const show = userShows.find((s) => s.id === selectedShowId);
    if (mode === 'season' && show && (show.currentSeason || 1) <= 1) return;
    activeRecapMode = mode;
    syncRecapButtonsUI(show);
    if (show) renderPreviouslyRecap(show);
};

function renderPreviouslyRecap(show) {
    syncRecapButtonsUI(show);
    const headingEl = document.getElementById('detail-recap-heading');
    const textEl = document.getElementById('detail-recap-text');
    const curS = show.currentSeason || 1;
    const curE = show.currentEpisode || 1;

    if (curS === 1 && curE <= 1 && show.status !== 'À jour' && show.status !== 'Terminée') {
        headingEl.textContent = 'Début de la série (S01 • E01)';
        textEl.textContent = 'Vous êtes au tout premier épisode. Dès que vous avancerez, le résumé des épisodes et saisons précédentes apparaîtra ici.';
        return;
    }

    let targetEp = null;
    let label = '';
    if (activeRecapMode === 'season' && curS > 1) {
        const prevSeasonEps = show.episodesBySeason?.[String(curS - 1)];
        if (Array.isArray(prevSeasonEps) && prevSeasonEps.length > 0) {
            const lastEp = prevSeasonEps[prevSeasonEps.length - 1];
            label = 'Fin de la Saison ' + (curS - 1) + ' — Ép. ' + lastEp.number + ' : ' + lastEp.name;
            targetEp = lastEp;
        } else {
            label = 'Saison ' + (curS - 1) + ' terminée';
        }
    } else {
        if (show.status === 'À jour' || show.status === 'Terminée') {
            const sEps = show.episodesBySeason?.[String(curS)] || [];
            targetEp = sEps[sEps.length - 1] || null;
            label = 'Dernier épisode vu' + (targetEp ? (' — S' + String(curS).padStart(2, '0') + 'E' + String(targetEp.number).padStart(2, '0') + ' : ' + targetEp.name) : '');
        } else if (curE > 1) {
            const sEps = show.episodesBySeason?.[String(curS)] || [];
            targetEp = sEps.find((e) => e.number === curE - 1);
            label = 'S' + String(curS).padStart(2, '0') + ' • E' + String(curE - 1).padStart(2, '0') + (targetEp?.name ? ' — ' + targetEp.name : '');
        } else if (curS > 1) {
            const prevSeasonEps = show.episodesBySeason?.[String(curS - 1)] || [];
            targetEp = prevSeasonEps[prevSeasonEps.length - 1];
            label = 'S' + String(curS - 1).padStart(2, '0') + ' • E' + String(targetEp?.number || 1).padStart(2, '0') + (targetEp?.name ? ' — ' + targetEp.name : '');
        }
    }

    headingEl.textContent = label;
    const rawSummary = targetEp?.summary || '';
    if (!rawSummary) {
        textEl.textContent = show.notes
            ? 'Votre mémo personnel : "' + show.notes + '"'
            : 'Résumé non renseigné pour cet épisode.';
        return;
    }
    if (show.source === 'tmdb') {
        textEl.textContent = rawSummary;
        return;
    }
    textEl.textContent = rawSummary;
    translateTextToFrench(rawSummary).then((fr) => {
        if (fr && document.getElementById('detail-recap-heading').textContent === label) {
            textEl.textContent = fr;
        }
    });
}

function renderSeasonPillsAndEpisodes(show) {
    const pillsContainer = document.getElementById('detail-season-pills');
    const checklistContainer = document.getElementById('detail-episodes-checklist');
    const curS = show.currentSeason || 1;
    const curE = show.currentEpisode || 1;
    const seasonKeys = Object.keys(show.episodesBySeason || {}).map(Number).sort((a, b) => a - b);
    const seasonsList = seasonKeys.length > 0 ? seasonKeys : Array.from({ length: Math.max(curS + 2, 5) }, (_, i) => i + 1);
    if (!seasonsList.includes(viewedDetailSeason)) viewedDetailSeason = seasonsList[0] || 1;

    pillsContainer.innerHTML = seasonsList.map((s) =>
        '<button type="button" onclick="selectDetailSeason(' + s + ')" class="px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap ' +
        (s === viewedDetailSeason ? 'btn-cinema text-white' : 'glass-pill text-zinc-400') + '">Saison ' + s + '</button>'
    ).join('');

    let eps = show.episodesBySeason?.[String(viewedDetailSeason)];
    if (!Array.isArray(eps) || eps.length === 0) {
        eps = Array.from({ length: Math.max(curE + 5, 10) }, (_, i) => ({ number: i + 1, name: 'Épisode ' + (i + 1) }));
    }

    checklistContainer.innerHTML = eps.map((ep) => {
        const isWatched = show.status === 'Terminée' || (show.status === 'À jour' && viewedDetailSeason <= curS) || viewedDetailSeason < curS || (viewedDetailSeason === curS && ep.number < curE);
        const isNext = show.status !== 'Terminée' && show.status !== 'À jour' && viewedDetailSeason === curS && ep.number === curE;
        const upcoming = ep.airdate && isFutureDate(ep.airdate);
        const metaPieces = [];
        if (ep.runtime) metaPieces.push(ep.runtime + ' min');
        if (upcoming) metaPieces.push('À venir • ' + formatAirDateFR(ep.airdate));
        return '<div onclick="setResumePoint(' + viewedDetailSeason + ', ' + ep.number + ')" class="flex items-center justify-between gap-3 p-2.5 rounded-xl border cursor-pointer ' +
            (isNext ? 'bg-indigo-500/20 border-indigo-500/40' : (isWatched ? 'bg-white/[0.02] border-white/5 opacity-65' : 'bg-cinema-950/70 border-white/5')) + '">' +
            '<div class="flex items-center gap-2.5 min-w-0">' +
                '<span class="w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ' + (isWatched ? 'bg-emerald-500/20 text-emerald-400' : (isNext ? 'btn-cinema text-white' : (upcoming ? 'bg-sky-500/15 text-sky-300' : 'bg-white/5 text-zinc-400'))) + '">' + (isWatched ? '✓' : ep.number) + '</span>' +
                '<div class="min-w-0">' +
                    '<span class="block text-xs font-semibold text-white truncate">E' + String(ep.number).padStart(2, '0') + ' • ' + escapeHtml(ep.name) + '</span>' +
                    (metaPieces.length ? '<span class="block text-[10px] ' + (upcoming ? 'text-sky-300' : 'text-zinc-500') + '">' + metaPieces.join(' • ') + '</span>' : '') +
                '</div>' +
            '</div>' +
            '<span class="text-[10px] font-bold text-indigo-300 shrink-0">' + (isNext ? 'En cours' : 'Reprendre') + '</span>' +
        '</div>';
    }).join('');
}

window.selectDetailSeason = (s) => {
    viewedDetailSeason = s;
    const show = userShows.find((x) => x.id === selectedShowId);
    if (show) renderSeasonPillsAndEpisodes(show);
};

window.setResumePoint = (s, ep) => {
    if (!selectedShowId) return;
    modifyUserShow(selectedShowId, { currentSeason: s, currentEpisode: ep, currentMinute: 0, status: 'En cours', updatedAt: Date.now() });
    showToast('Reprise sur S' + String(s).padStart(2, '0') + 'E' + String(ep).padStart(2, '0'), 'success');
};

function renderRatingStars(rating) {
    const val = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));
    document.querySelectorAll('#detail-rating-stars [data-star]').forEach((btn) => {
        const star = parseInt(btn.dataset.star, 10) || 0;
        btn.classList.toggle('is-active', star <= val);
    });
}

function populateDetailModal(s, resetSeason = false) {
    if (resetSeason) viewedDetailSeason = s.currentSeason || 1;
    document.getElementById('detail-banner').src = s.banner || s.poster;
    document.getElementById('detail-poster').src = s.poster;
    document.getElementById('detail-network').textContent = s.network || 'Série TV';

    const airStatusEl = document.getElementById('detail-air-status');
    if (s.showStatus === 'Running') {
        airStatusEl.textContent = 'En diffusion';
        airStatusEl.className = 'px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 text-[10px] font-bold';
    } else if (s.showStatus === 'Ended') {
        airStatusEl.textContent = 'Terminée (TV)';
        airStatusEl.className = 'px-2 py-0.5 rounded-full bg-zinc-500/25 text-zinc-300 text-[10px] font-bold';
    } else {
        airStatusEl.className = 'hidden';
    }

    document.getElementById('detail-title').textContent = s.title;
    document.getElementById('detail-meta').textContent = (s.totalSeasons || 1) + ' saison(s)' + (s.totalEpisodes ? ' • ' + s.totalEpisodes + ' ép.' : '');

    const curS = s.currentSeason || 1;
    const curE = s.currentEpisode || 1;
    const epObj = getCurrentEpisodeObject(s);
    document.getElementById('detail-current-ep-code').textContent = 'S' + String(curS).padStart(2, '0') + ' • E' + String(curE).padStart(2, '0');
    document.getElementById('detail-current-ep-title').textContent = epObj?.name || ('Épisode ' + curE);

    const nextAirEl = document.getElementById('detail-next-airdate');
    if (epObj?.airdate && isFutureDate(epObj.airdate)) {
        nextAirEl.textContent = 'Sort le ' + formatAirDateFR(epObj.airdate);
        nextAirEl.classList.remove('hidden');
    } else {
        nextAirEl.classList.add('hidden');
    }

    const pct = getShowProgressPercent(s);
    document.getElementById('detail-progress-pct').textContent = pct + '%';
    document.getElementById('detail-progress-bar').style.width = pct + '%';

    const minuteSection = document.getElementById('detail-minute-section');
    if (s.status === 'Terminée' || s.status === 'À jour') {
        minuteSection.classList.add('hidden');
    } else {
        minuteSection.classList.remove('hidden');
        const curMin = Math.max(0, Math.round(Number(s.currentMinute) || 0));
        const runtime = getCurrentEpisodeRuntime(s);
        const detailSlider = document.getElementById('detail-minute-slider');
        const detailInput = document.getElementById('detail-minute-input');
        const detailBadge = document.getElementById('detail-minute-badge');
        const detailReset = document.getElementById('detail-minute-reset');
        detailSlider.max = Math.max(runtime || 60, curMin, 60);
        detailSlider.value = curMin;
        if (document.activeElement !== detailInput) {
            detailInput.value = curMin;
        }
        detailBadge.textContent = curMin > 0 ? ('⏸ ' + formatMinuteLabel(curMin, runtime)) : 'Début (0 min)';
        detailReset.classList.toggle('hidden', curMin === 0);
    }

    renderRatingStars(s.userRating || 0);
    document.getElementById('detail-status').value = s.status || 'En cours';
    document.getElementById('detail-platform').value = s.platform || 'Autre';
    document.getElementById('detail-mode').value = s.viewingMode || 'Solo';
    if (document.activeElement !== document.getElementById('detail-notes')) {
        document.getElementById('detail-notes').value = s.notes || '';
    }

    const refreshBtn = document.getElementById('detail-refresh-eps-btn');
    refreshBtn.classList.toggle('hidden', !s.tvmazeId);

    renderPreviouslyRecap(s);
    renderSeasonPillsAndEpisodes(s);

    if (s.summary) {
        document.getElementById('detail-summary-box').classList.remove('hidden');
        document.getElementById('detail-summary').textContent = s.summary;
    } else {
        document.getElementById('detail-summary-box').classList.add('hidden');
    }
}

window.openDetailModal = async (id) => {
    const s = userShows.find((x) => x.id === id);
    if (!s) return;
    selectedShowId = id;
    viewedDetailSeason = s.currentSeason || 1;
    activeRecapMode = 'episode';
    populateDetailModal(s, true);
    document.getElementById('detail-modal').classList.remove('hidden');
    document.getElementById('detail-modal').classList.add('flex');

    if (s.tvmazeId && (!s.episodesBySeason || Object.keys(s.episodesBySeason).length === 0)) {
        const loader = document.getElementById('detail-episodes-loading');
        if (loader) loader.classList.remove('hidden');
        try {
            const fetched = await fetchEpisodesMapFromTVMaze(s.tvmazeId);
            if (fetched && Object.keys(fetched.episodesBySeason).length > 0) {
                modifyUserShow(s.id, {
                    episodesBySeason: fetched.episodesBySeason,
                    totalEpisodes: fetched.totalEpisodes,
                    totalSeasons: fetched.totalSeasons
                });
            }
        } finally {
            if (loader) loader.classList.add('hidden');
        }
    }
};

function closeDetailModal() {
    selectedShowId = null;
    document.getElementById('detail-modal').classList.add('hidden');
    document.getElementById('detail-modal').classList.remove('flex');
}

/* --------------------------------------------------------------------------
   Modale rapide « Minute d'arrêt »
   -------------------------------------------------------------------------- */
function syncMinuteModalUI(rawVal, { updateInput = true } = {}) {
    const val = Math.max(0, Math.min(600, Math.round(Number(rawVal) || 0)));
    const slider = document.getElementById('minute-modal-slider');
    const input = document.getElementById('minute-modal-input');
    const display = document.getElementById('minute-modal-display');
    slider.max = Math.max(minuteModalRuntime || 60, val, 60);
    slider.value = val;
    if (updateInput) input.value = val;
    display.textContent = val > 0 ? formatMinuteLabel(val, minuteModalRuntime) : 'Début (0 min)';
    return val;
}

window.openMinuteModal = (id) => {
    const show = userShows.find((x) => x.id === id);
    if (!show) return;
    minuteModalShowId = id;
    minuteModalRuntime = getCurrentEpisodeRuntime(show);
    const curS = show.currentSeason || 1;
    const curE = show.currentEpisode || 1;
    document.getElementById('minute-modal-subtitle').textContent = (show.title || 'Série') + ' • S' + String(curS).padStart(2, '0') + ' • E' + String(curE).padStart(2, '0');
    syncMinuteModalUI(show.currentMinute || 0);
    const m = document.getElementById('minute-modal');
    m.classList.remove('hidden');
    m.classList.add('flex');
};

function closeMinuteModal() {
    minuteModalShowId = null;
    const m = document.getElementById('minute-modal');
    m.classList.add('hidden');
    m.classList.remove('flex');
}

/* --------------------------------------------------------------------------
   Onglet « Pour vous » — Recommandations personnalisées & filtres par genres
   -------------------------------------------------------------------------- */
function computeFavoriteGenres() {
    const scores = new Map();
    for (const s of userShows) {
        const weight = (s.userRating >= 4 ? 3 : (s.status === 'Terminée' || s.status === 'En cours' ? 2 : 1));
        for (const g of (s.genres || [])) {
            if (!g) continue;
            scores.set(g, (scores.get(g) || 0) + weight);
        }
    }
    return Array.from(scores.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([genre, score]) => ({ genre, score }));
}

function renderDiscoverGenresBar(favGenres) {
    const bar = document.getElementById('discover-genres-bar');
    if (!bar) return;
    const genres = favGenres.length > 0
        ? favGenres.slice(0, 7).map((g) => g.genre)
        : ['Drama', 'Science-Fiction', 'Thriller', 'Comedy', 'Crime', 'Fantasy'];
    const items = [{ key: 'all', label: 'Mes goûts' }].concat(genres.map((g) => ({ key: g, label: translateGenre(g) })));
    bar.innerHTML = items.map((item) =>
        '<button type="button" onclick="selectDiscoverGenre(\'' + escapeHtml(item.key) + '\')" class="px-3.5 py-1.5 rounded-full text-xs whitespace-nowrap ' +
        (activeDiscoverGenre === item.key ? 'btn-cinema text-white font-bold' : 'glass-pill text-zinc-300 font-semibold') + '">' +
        escapeHtml(item.label) + '</button>'
    ).join('');
}

window.selectDiscoverGenre = (genre) => {
    activeDiscoverGenre = genre;
    renderDiscoverCards();
};

window.toggleRecCard = (key) => {
    if (expandedRecIds.has(key)) expandedRecIds.delete(key);
    else expandedRecIds.add(key);
    renderDiscoverCards();
};

async function fetchDiscoverCandidates(forceRefresh) {
    const cacheKey = getTmdbKey() ? 'tmdb_' + discoverPage : 'tvmaze_' + discoverPage;
    if (!forceRefresh && discoverCandidatesCache.has(cacheKey)) {
        return discoverCandidatesCache.get(cacheKey);
    }

    const tmdbKey = getTmdbKey();
    if (tmdbKey) {
        const seedShow = userShows.find((s) => s.tmdbId);
        try {
            const url = seedShow
                ? 'https://api.themoviedb.org/3/tv/' + seedShow.tmdbId + '/recommendations?api_key=' + encodeURIComponent(tmdbKey) + '&language=fr-FR&page=' + ((discoverPage % 3) + 1)
                : 'https://api.themoviedb.org/3/tv/popular?api_key=' + encodeURIComponent(tmdbKey) + '&language=fr-FR&page=' + ((discoverPage % 5) + 1);
            const res = await fetchWithTimeout(url, 6500);
            if (res.ok) {
                const data = await res.json();
                const normalized = (data.results || []).map((r) => ({
                    source: 'tmdb',
                    id: r.id,
                    name: r.name || r.original_name || 'Série',
                    genres: [],
                    rating: r.vote_average ? Number(r.vote_average.toFixed(1)) : null,
                    poster: r.poster_path ? 'https://image.tmdb.org/t/p/w342' + r.poster_path : getFallbackPoster(r.name),
                    summary: r.overview || '',
                    alreadyFr: true
                }));
                discoverCandidatesCache.set(cacheKey, normalized);
                return normalized;
            }
        } catch {}
    }

    try {
        const res = await fetchWithTimeout('https://api.tvmaze.com/shows?page=' + discoverPage, 6500);
        if (res.ok) {
            const data = await res.json();
            const normalized = (data || [])
                .filter((s) => s && s.image?.medium && (s.rating?.average || 0) >= 7.0)
                .map((s) => ({
                    source: 'tvmaze',
                    id: s.id,
                    name: s.name,
                    genres: s.genres || [],
                    rating: s.rating?.average || null,
                    poster: s.image.medium,
                    summary: stripHtml(s.summary),
                    alreadyFr: false
                }));
            const merged = normalized.length > 0 ? normalized : FALLBACK_CATALOG.map(normalizeFallbackRec);
            discoverCandidatesCache.set(cacheKey, merged);
            return merged;
        }
    } catch {}

    const fb = FALLBACK_CATALOG.map(normalizeFallbackRec);
    discoverCandidatesCache.set(cacheKey, fb);
    return fb;
}

function normalizeFallbackRec(s) {
    return {
        source: 'tvmaze',
        id: s.id,
        name: s.name,
        genres: s.genres || [],
        rating: s.rating?.average || null,
        poster: s.image?.medium || getFallbackPoster(s.name),
        summary: stripHtml(s.summary),
        alreadyFr: true
    };
}

let currentDiscoverPool = [];
function renderDiscoverCards() {
    const favGenres = computeFavoriteGenres();
    renderDiscoverGenresBar(favGenres);
    const favScoreMap = new Map(favGenres.map((f) => [f.genre, f.score]));
    const listEl = document.getElementById('discover-list');

    let pool = currentDiscoverPool.filter((s) => !showAlreadyInLibrary(s.id, s.name, s.source));
    if (activeDiscoverGenre !== 'all') {
        const byGenre = pool.filter((s) => (s.genres || []).includes(activeDiscoverGenre));
        pool = byGenre;
    }

    const scored = pool.map((s) => {
        let affinity = 0;
        const matched = [];
        for (const g of (s.genres || [])) {
            if (favScoreMap.has(g)) {
                affinity += favScoreMap.get(g);
                matched.push(translateGenre(g));
            }
        }
        return { ...s, affinity, matched, totalScore: (affinity * 2) + (s.rating || 0) };
    }).sort((a, b) => b.totalScore - a.totalScore).slice(0, 12);

    if (scored.length === 0) {
        listEl.innerHTML = '<div class="glass-card rounded-3xl p-6 text-center text-xs text-zinc-400">Aucune nouvelle suggestion pour ce genre sur cette page. Essayez « Actualiser » !</div>';
        return;
    }

    listEl.innerHTML = scored.map((s) => {
        const key = s.source + '_' + s.id;
        const isOpen = expandedRecIds.has(key);
        const genresFr = (s.genres || []).slice(0, 3).map(translateGenre).join(' • ');
        const reason = s.matched.length > 0
            ? ('Car vous aimez : ' + s.matched.slice(0, 2).join(', '))
            : (genresFr || 'Suggestion populaire');
        const onclickImport = s.source === 'tmdb'
            ? 'importTMDBShow(' + s.id + ', this)'
            : 'importTVMazeShow(' + s.id + ', this)';

        if (isOpen && !s.alreadyFr && s.summary) {
            translateTextToFrench(s.summary).then((fr) => {
                const el = document.getElementById('rec-summary-' + key);
                if (el && fr) el.textContent = fr;
                s.summary = fr;
                s.alreadyFr = true;
            });
        }

        return '<div onclick="toggleRecCard(\'' + key + '\')" class="glass-card rounded-2xl p-3.5 cursor-pointer space-y-2">' +
            '<div class="flex gap-3 items-start">' +
                '<img src="' + s.poster + '" alt="' + escapeHtml(s.name) + '" class="w-16 h-24 object-cover rounded-xl shrink-0 bg-cinema-800">' +
                '<div class="flex-1 min-w-0">' +
                    '<div class="flex items-start justify-between gap-2">' +
                        '<h4 class="text-sm font-extrabold text-white truncate">' + escapeHtml(s.name) + '</h4>' +
                        (s.rating ? '<span class="text-[10px] font-bold text-amber-300 shrink-0">★ ' + s.rating + '</span>' : '') +
                    '</div>' +
                    '<p class="text-[11px] font-semibold text-amber-300/90 line-clamp-2 mt-1">' + escapeHtml(reason) + '</p>' +
                    '<div class="mt-2.5 flex items-center justify-between gap-2">' +
                        '<span class="text-[10px] text-zinc-500">' + (isOpen ? 'Masquer le pitch' : 'Voir le pitch') + '</span>' +
                        '<button type="button" data-import-btn="' + key + '" onclick="event.stopPropagation(); ' + onclickImport + '" class="px-3 py-1.5 rounded-xl text-[11px] font-bold btn-cinema text-white">+ Ajouter</button>' +
                    '</div>' +
                '</div>' +
            '</div>' +
            (isOpen ? '<p id="rec-summary-' + key + '" class="text-xs text-zinc-300 pt-2 border-t border-white/10 leading-relaxed">' + escapeHtml(s.summary || 'Aucun résumé disponible.') + '</p>' : '') +
        '</div>';
    }).join('');
}

window.loadPersonalizedRecommendations = async (forceRefresh = false) => {
    if (isDiscoverLoading) return;
    isDiscoverLoading = true;
    const statusEl = document.getElementById('discover-status');
    if (forceRefresh) {
        discoverPage = (discoverPage + 1) % 8;
        statusEl.textContent = 'Recherche de nouvelles suggestions...';
        statusEl.classList.remove('hidden');
    } else if (currentDiscoverPool.length === 0) {
        statusEl.textContent = 'Chargement des suggestions...';
        statusEl.classList.remove('hidden');
    }
    try {
        currentDiscoverPool = await fetchDiscoverCandidates(forceRefresh);
        renderDiscoverCards();
    } finally {
        statusEl.classList.add('hidden');
        isDiscoverLoading = false;
    }
};

/* --------------------------------------------------------------------------
   Navigation par onglets
   -------------------------------------------------------------------------- */
window.switchTab = (tab) => {
    ['watching', 'library', 'discover', 'add', 'profile'].forEach((v) => {
        document.getElementById('view-' + v).classList.toggle('hidden', v !== tab);
        const nav = document.getElementById('nav-' + v);
        if (nav) {
            nav.className = v === tab
                ? 'nav-item active flex flex-col items-center justify-center gap-1 text-white'
                : 'nav-item flex flex-col items-center justify-center gap-1 text-zinc-500';
            const icon = nav.querySelector('i');
            if (icon) icon.classList.toggle('nav-active-icon', v === tab);
        }
    });
    if (tab === 'discover') {
        loadPersonalizedRecommendations(false);
    }
};

/* --------------------------------------------------------------------------
   Initialisation des événements DOM
   -------------------------------------------------------------------------- */
function bindEvents() {
    // Profils locaux
    document.getElementById('profile-form').onsubmit = (e) => {
        e.preventDefault();
        const name = document.getElementById('profile-name-input').value.trim();
        if (name.length < 2) return;
        const uid = safeSlugId(name);
        const user = { uid, name, email: '', isAnonymous: false };
        saveStoredProfile(user);
        safeSetStorage(LOCAL_SESSION_KEY, JSON.stringify(user));
        e.target.reset();
        applyAuthenticatedUserUI(user);
    };

    document.getElementById('guest-auth-btn').onclick = () => {
        const u = { uid: 'local_guest', name: 'Invité Cinéma', email: '', isAnonymous: true };
        safeSetStorage(LOCAL_SESSION_KEY, JSON.stringify(u));
        applyAuthenticatedUserUI(u);
    };

    document.getElementById('logout-btn').onclick = async () => {
        if (await askConfirmation('Changer de profil', 'Revenir au sélecteur de profils locaux ? Vos séries restent sauvegardées sur cet appareil.', { okLabel: 'Changer' })) {
            localStorage.removeItem(LOCAL_SESSION_KEY);
            applyAuthenticatedUserUI(null);
        }
    };

    // Export / Import JSON sécurisé
    document.getElementById('export-data-btn').onclick = () => {
        const blob = new Blob([JSON.stringify(userShows, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'suivi-series-v4.json';
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast('Sauvegarde exportée !', 'success');
    };

    document.getElementById('import-data-input').onchange = (e) => {
        const f = e.target.files[0];
        e.target.value = '';
        if (!f) return;
        const r = new FileReader();
        r.onload = async (ev) => {
            try {
                const data = JSON.parse(ev.target.result);
                if (!Array.isArray(data) || !data.every((item) => item && typeof item === 'object' && item.title)) {
                    return showToast('Fichier JSON invalide.', 'error');
                }
                const existing = getLocalShows(currentUser.uid);
                if (existing.length > 0) {
                    const choice = await askConfirmation(
                        'Importer ' + data.length + ' série(s)',
                        'Voulez-vous fusionner avec vos ' + existing.length + ' série(s) actuelle(s) ou tout remplacer ?',
                        { okLabel: 'Remplacer', altLabel: 'Fusionner' }
                    );
                    if (choice === false) return;
                    if (choice === 'alt') {
                        const existingKeys = new Set(existing.map((x) => (x.title || '').toLowerCase()));
                        const added = data.filter((x) => !existingKeys.has((x.title || '').toLowerCase()));
                        const merged = existing.concat(added.map((x, idx) => ({
                            ...x,
                            id: x.id || ('show_' + Date.now() + '_' + idx)
                        })));
                        if (saveLocalShows(currentUser.uid, merged)) {
                            refreshLocalState();
                            showToast(added.length + ' nouvelle(s) série(s) ajoutée(s) !', 'success');
                        }
                        return;
                    }
                }
                const normalized = data.map((x, idx) => ({
                    ...x,
                    id: x.id || ('show_' + Date.now() + '_' + idx)
                }));
                if (saveLocalShows(currentUser.uid, normalized)) {
                    refreshLocalState();
                    showToast(normalized.length + ' série(s) importée(s) !', 'success');
                }
            } catch {
                showToast('Impossible de lire ce fichier JSON.', 'error');
            }
        };
        r.readAsText(f);
    };

    // Clé TMDB optionnelle
    document.getElementById('tmdb-api-key-input').value = getTmdbKey();
    document.getElementById('tmdb-save-btn').onclick = () => {
        const val = document.getElementById('tmdb-api-key-input').value.trim();
        safeSetStorage(TMDB_KEY_STORAGE, val);
        discoverCandidatesCache.clear();
        updateSourceBadges();
        showToast(val ? 'Clé TMDB enregistrée !' : 'Clé TMDB effacée.', 'success');
    };
    document.getElementById('tmdb-clear-btn').onclick = () => {
        localStorage.removeItem(TMDB_KEY_STORAGE);
        document.getElementById('tmdb-api-key-input').value = '';
        discoverCandidatesCache.clear();
        updateSourceBadges();
        showToast('Retour sur TVMaze par défaut.', 'info');
    };

    // Ma Liste : filtres & tri
    document.getElementById('library-search-input').oninput = (e) => {
        librarySearchQuery = e.target.value.trim();
        renderAllViews();
    };
    document.getElementById('library-sort').onchange = (e) => {
        librarySortMode = e.target.value;
        renderAllViews();
    };
    document.getElementById('library-platform-filter').onchange = (e) => {
        libraryPlatformFilter = e.target.value;
        renderAllViews();
    };
    document.getElementById('library-mode-filter').onchange = (e) => {
        libraryModeFilter = e.target.value;
        renderAllViews();
    };
    document.querySelectorAll('#library-filters .filter-pill').forEach((btn) => {
        btn.onclick = () => {
            activeLibraryFilter = btn.dataset.filter;
            document.querySelectorAll('#library-filters .filter-pill').forEach((b) => {
                b.className = 'filter-pill px-3.5 py-2 rounded-full text-xs font-semibold glass-pill text-zinc-300 whitespace-nowrap';
            });
            btn.className = 'filter-pill active px-3.5 py-2 rounded-full text-xs font-bold btn-cinema text-white whitespace-nowrap';
            renderAllViews();
        };
    });

    // Ajouter : modes & recherche
    let searchTimer = null;
    const searchInput = document.getElementById('tvmaze-search-input');
    const clearSearchBtn = document.getElementById('clear-search-btn');
    const searchStatus = document.getElementById('search-status');
    const searchResults = document.getElementById('search-results');

    document.getElementById('mode-auto-btn').onclick = () => {
        document.getElementById('mode-auto-btn').className = 'py-2.5 px-3 rounded-xl text-xs font-bold btn-cinema text-white flex items-center justify-center gap-1.5';
        document.getElementById('mode-manual-btn').className = 'py-2.5 px-3 rounded-xl text-xs font-bold text-zinc-400 flex items-center justify-center gap-1.5';
        document.getElementById('add-auto-section').classList.remove('hidden');
        document.getElementById('add-manual-section').classList.add('hidden');
    };
    document.getElementById('mode-manual-btn').onclick = () => {
        document.getElementById('mode-manual-btn').className = 'py-2.5 px-3 rounded-xl text-xs font-bold btn-cinema text-white flex items-center justify-center gap-1.5';
        document.getElementById('mode-auto-btn').className = 'py-2.5 px-3 rounded-xl text-xs font-bold text-zinc-400 flex items-center justify-center gap-1.5';
        document.getElementById('add-manual-section').classList.remove('hidden');
        document.getElementById('add-auto-section').classList.add('hidden');
    };
    clearSearchBtn.onclick = () => {
        searchInput.value = '';
        clearSearchBtn.classList.add('hidden');
        searchResults.innerHTML = '';
        searchStatus.classList.remove('hidden');
        searchStatus.innerHTML = '<p class="font-semibold text-zinc-200 text-sm">Recherche instantanée</p><p>Tapez le titre d\'une série pour importer automatiquement son affiche, ses saisons, ses épisodes, leurs durées et leurs résumés.</p>';
    };

    searchInput.oninput = (e) => {
        const q = e.target.value.trim();
        clearSearchBtn.classList.toggle('hidden', !q);
        clearTimeout(searchTimer);
        if (q.length < 2) {
            searchResults.innerHTML = '';
            searchStatus.classList.remove('hidden');
            return;
        }
        searchStatus.classList.remove('hidden');
        searchStatus.innerHTML = '<p class="text-indigo-300 font-semibold">Recherche en cours...</p>';
        searchTimer = setTimeout(async () => {
            try {
                const useTmdb = !!getTmdbKey();
                const results = useTmdb ? await searchShowsFromTMDB(q) : await searchShowsFromTVMaze(q);
                if (!results.length) {
                    searchResults.innerHTML = '';
                    searchStatus.innerHTML = '<p>Aucun résultat pour « ' + escapeHtml(q) + ' ».</p>';
                    return;
                }
                searchStatus.classList.add('hidden');
                renderSearchResults(results);
                results.forEach(async (item) => {
                    if (item.alreadyFr || !item.summary) return;
                    const fr = await translateTextToFrench(item.summary);
                    const el = document.getElementById('search-summary-' + item.source + '-' + item.id);
                    if (el && fr) el.textContent = fr;
                });
            } catch {
                const local = FALLBACK_CATALOG
                    .filter((s) => s.name.toLowerCase().includes(q.toLowerCase()))
                    .map((s) => ({
                        source: 'tvmaze',
                        id: s.id,
                        name: s.name,
                        poster: s.image?.medium || getFallbackPoster(s.name),
                        summary: stripHtml(s.summary),
                        network: s.network?.name || s.webChannel?.name || '',
                        rating: s.rating?.average || null,
                        alreadyFr: true
                    }));
                if (local.length) {
                    searchStatus.classList.add('hidden');
                    renderSearchResults(local);
                } else {
                    searchResults.innerHTML = '';
                    searchStatus.innerHTML = '<p>Hors ligne ou service indisponible. Utilisez l\'ajout manuel.</p>';
                }
            }
        }, 350);
    };

    document.getElementById('manual-add-form').onsubmit = (e) => {
        e.preventDefault();
        const title = document.getElementById('manual-title').value.trim();
        if (!title) return;
        const s = Math.max(1, parseInt(document.getElementById('manual-season').value, 10) || 1);
        const ep = Math.max(1, parseInt(document.getElementById('manual-episode').value, 10) || 1);
        const runtimeRaw = parseInt(document.getElementById('manual-runtime').value, 10);
        const averageRuntime = (!isNaN(runtimeRaw) && runtimeRaw > 0) ? runtimeRaw : null;
        const platform = document.getElementById('manual-platform').value;
        createUserShow({
            title,
            poster: getFallbackPoster(title),
            banner: getFallbackPoster(title),
            network: platform,
            platform,
            genres: [],
            userRating: 0,
            averageRuntime,
            showStatus: '',
            status: 'En cours',
            viewingMode: document.getElementById('manual-mode').value,
            currentSeason: s,
            currentEpisode: ep,
            currentMinute: 0,
            totalSeasons: s,
            totalEpisodes: 0,
            episodesBySeason: {},
            notes: document.getElementById('manual-notes').value.trim(),
            updatedAt: Date.now()
        });
        e.target.reset();
        showToast('"' + title + '" ajoutée !', 'success');
        switchTab('watching');
    };

    // Pour vous
    document.getElementById('discover-refresh-btn').onclick = () => loadPersonalizedRecommendations(true);

    // Modale Détail
    const detailModalEl = document.getElementById('detail-modal');
    detailModalEl.addEventListener('click', (e) => { if (e.target === detailModalEl) closeDetailModal(); });
    document.getElementById('close-detail-btn').onclick = closeDetailModal;
    document.getElementById('save-close-detail-btn').onclick = closeDetailModal;
    document.getElementById('detail-next-ep-btn').onclick = () => { if (selectedShowId) advanceNextEpisode(selectedShowId); };
    document.getElementById('detail-mark-season-btn').onclick = markCurrentViewedSeasonWatched;
    document.getElementById('detail-refresh-eps-btn').onclick = async () => {
        if (!selectedShowId) return;
        const s = userShows.find((x) => x.id === selectedShowId);
        if (!s || !s.tvmazeId) return;
        const loader = document.getElementById('detail-episodes-loading');
        loader.classList.remove('hidden');
        try {
            const fetched = await fetchShowMetaFromTVMaze(s.tvmazeId);
            if (fetched && Object.keys(fetched.episodesBySeason).length > 0) {
                modifyUserShow(s.id, {
                    episodesBySeason: fetched.episodesBySeason,
                    totalEpisodes: fetched.totalEpisodes,
                    totalSeasons: fetched.totalSeasons,
                    averageRuntime: fetched.averageRuntime,
                    showStatus: fetched.showStatus
                });
                showToast('Épisodes et dates mis à jour !', 'success');
            } else {
                showToast('Aucune nouvelle donnée reçue.', 'info');
            }
        } catch {
            showToast('Impossible de joindre TVMaze.', 'error');
        } finally {
            loader.classList.add('hidden');
        }
    };

    document.getElementById('delete-show-btn').onclick = async () => {
        if (selectedShowId && await askConfirmation('Supprimer', 'Retirer cette série de votre vidéothèque ?', { okLabel: 'Supprimer' })) {
            const id = selectedShowId;
            closeDetailModal();
            removeUserShow(id);
            showToast('Série supprimée', 'info');
        }
    };

    document.getElementById('detail-status').onchange = (e) => {
        if (!selectedShowId) return;
        const fields = { status: e.target.value, updatedAt: Date.now() };
        if (e.target.value === 'Terminée' || e.target.value === 'À jour') fields.currentMinute = 0;
        modifyUserShow(selectedShowId, fields);
    };
    document.getElementById('detail-platform').onchange = (e) => {
        if (selectedShowId) modifyUserShow(selectedShowId, { platform: e.target.value, updatedAt: Date.now() });
    };
    document.getElementById('detail-mode').onchange = (e) => {
        if (selectedShowId) modifyUserShow(selectedShowId, { viewingMode: e.target.value, updatedAt: Date.now() });
    };

    // Carnet de notes debouncé (400 ms)
    document.getElementById('detail-notes').oninput = (e) => {
        const val = e.target.value;
        const id = selectedShowId;
        clearTimeout(detailNotesTimer);
        if (!id) return;
        detailNotesTimer = setTimeout(() => {
            modifyUserShow(id, { notes: val, updatedAt: Date.now() });
        }, 400);
    };

    // Étoiles de notation
    document.querySelectorAll('#detail-rating-stars [data-star]').forEach((btn) => {
        btn.onclick = () => {
            if (!selectedShowId) return;
            const s = userShows.find((x) => x.id === selectedShowId);
            if (!s) return;
            const star = parseInt(btn.dataset.star, 10) || 0;
            const nextRating = (s.userRating === star) ? 0 : star;
            modifyUserShow(selectedShowId, { userRating: nextRating, updatedAt: Date.now() });
        };
    });

    // Minute d'arrêt — Modale rapide
    const minuteModalEl = document.getElementById('minute-modal');
    minuteModalEl.addEventListener('click', (e) => { if (e.target === minuteModalEl) closeMinuteModal(); });
    document.getElementById('minute-modal-cancel-btn').onclick = closeMinuteModal;
    document.getElementById('minute-modal-reset-btn').onclick = () => syncMinuteModalUI(0);
    document.getElementById('minute-modal-slider').oninput = (e) => syncMinuteModalUI(e.target.value);
    document.getElementById('minute-modal-input').oninput = (e) => {
        if (e.target.value === '') { syncMinuteModalUI(0, { updateInput: false }); return; }
        syncMinuteModalUI(e.target.value, { updateInput: false });
    };
    document.querySelectorAll('#minute-modal [data-minute-delta]').forEach((btn) => {
        btn.onclick = () => {
            const cur = parseInt(document.getElementById('minute-modal-input').value, 10) || 0;
            const delta = parseInt(btn.dataset.minuteDelta, 10) || 0;
            syncMinuteModalUI(cur + delta);
        };
    });
    document.getElementById('minute-modal-save-btn').onclick = () => {
        if (!minuteModalShowId) return;
        const val = parseInt(document.getElementById('minute-modal-input').value, 10) || 0;
        const id = minuteModalShowId;
        closeMinuteModal();
        updateEpisodeMinute(id, val, { showFeedback: true });
    };

    // Minute d'arrêt — Fiche Détail
    const detailMinuteSlider = document.getElementById('detail-minute-slider');
    const detailMinuteInput = document.getElementById('detail-minute-input');
    detailMinuteSlider.oninput = (e) => {
        const show = userShows.find((x) => x.id === selectedShowId);
        const runtime = getCurrentEpisodeRuntime(show);
        const val = Math.max(0, Math.min(600, Math.round(Number(e.target.value) || 0)));
        detailMinuteInput.value = val;
        document.getElementById('detail-minute-badge').textContent = val > 0 ? ('⏸ ' + formatMinuteLabel(val, runtime)) : 'Début (0 min)';
        document.getElementById('detail-minute-reset').classList.toggle('hidden', val === 0);
    };
    detailMinuteSlider.onchange = (e) => {
        if (selectedShowId) updateEpisodeMinute(selectedShowId, e.target.value);
    };
    detailMinuteInput.oninput = (e) => {
        clearTimeout(detailMinuteTimer);
        if (e.target.value === '' || !selectedShowId) return;
        detailMinuteTimer = setTimeout(() => {
            if (selectedShowId && detailMinuteInput.value !== '') {
                updateEpisodeMinute(selectedShowId, detailMinuteInput.value);
            }
        }, 350);
    };
    detailMinuteInput.onchange = (e) => {
        clearTimeout(detailMinuteTimer);
        if (selectedShowId) updateEpisodeMinute(selectedShowId, e.target.value);
    };
    document.getElementById('detail-minute-reset').onclick = () => {
        if (selectedShowId) updateEpisodeMinute(selectedShowId, 0);
    };
    document.querySelectorAll('#detail-minute-section [data-detail-minute-delta]').forEach((btn) => {
        btn.onclick = () => {
            const show = userShows.find((x) => x.id === selectedShowId);
            if (!show) return;
            const cur = Math.max(0, Math.round(Number(show.currentMinute) || 0));
            const delta = parseInt(btn.dataset.detailMinuteDelta, 10) || 0;
            updateEpisodeMinute(selectedShowId, cur + delta);
        };
    });

    // Rank Up & Install Guide & Confirm backdrop
    const rankupModalEl = document.getElementById('rankup-modal');
    rankupModalEl.addEventListener('click', (e) => { if (e.target === rankupModalEl) closeRankUpModal(); });
    document.getElementById('rankup-close-btn').onclick = closeRankUpModal;

    const installModalEl = document.getElementById('install-guide-modal');
    installModalEl.addEventListener('click', (e) => { if (e.target === installModalEl) closeInstallGuideModal(); });
    document.getElementById('ok-install-guide-btn').onclick = closeInstallGuideModal;

    const confirmModalEl = document.getElementById('confirm-modal');
    confirmModalEl.addEventListener('click', (e) => {
        if (e.target === confirmModalEl && activeConfirmResolver.fn) activeConfirmResolver.fn(false);
    });

    // Fermeture via touche Échap (par priorité d'empilement)
    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        if (activeConfirmResolver.fn) { activeConfirmResolver.fn(false); return; }
        if (!rankupModalEl.classList.contains('hidden')) { closeRankUpModal(); return; }
        if (!installModalEl.classList.contains('hidden')) { closeInstallGuideModal(); return; }
        if (minuteModalShowId) { closeMinuteModal(); return; }
        if (selectedShowId) { closeDetailModal(); }
    });

    // Installation PWA & Partage
    let deferredPrompt = window.__deferredInstallPrompt || null;
    window.addEventListener('pwa-install-ready', () => {
        deferredPrompt = window.__deferredInstallPrompt;
        document.getElementById('install-app-subtitle').textContent = 'Prêt à installer directement en 1 clic !';
    });
    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredPrompt = e;
        document.getElementById('install-app-subtitle').textContent = 'Prêt à installer directement en 1 clic !';
    });
    document.getElementById('install-home-btn').onclick = async () => {
        const p = deferredPrompt || window.__deferredInstallPrompt;
        if (p) {
            p.prompt();
            await p.userChoice;
            deferredPrompt = null;
        } else {
            document.getElementById('install-guide-steps').innerHTML =
                '<p><strong>Android / Chrome :</strong> appuyez sur les <strong>3 petits points (⋮)</strong> en haut à droite puis sur <strong>« Installer l\'application »</strong>.</p>' +
                '<p><strong>iPhone / Safari :</strong> appuyez sur le bouton <strong>Partager</strong> puis sur <strong>« Sur l\'écran d\'accueil »</strong>.</p>';
            installModalEl.classList.remove('hidden');
            installModalEl.classList.add('flex');
        }
    };

    const copyCurrentUrl = async () => {
        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(window.location.href);
                showToast('Lien copié !', 'success');
                return;
            }
        } catch {}
        showToast('Copie impossible : ' + window.location.href, 'info', { duration: 4000 });
    };
    document.getElementById('share-app-btn').onclick = async () => {
        if (navigator.share) {
            try {
                await navigator.share({ title: 'Suivi Séries', url: window.location.href });
            } catch {}
        } else {
            await copyCurrentUrl();
        }
    };
    document.getElementById('copy-link-btn').onclick = copyCurrentUrl;
}

window.addEventListener('DOMContentLoaded', () => {
    applyAccentTheme(safeGetStorage(THEME_STORAGE_KEY, 'indigo') || 'indigo');
    bindEvents();
    let savedUser = null;
    try {
        const raw = safeGetStorage(LOCAL_SESSION_KEY, null);
        savedUser = raw ? JSON.parse(raw) : null;
    } catch {}
    applyAuthenticatedUserUI(savedUser);
});
