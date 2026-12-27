/* ==========================================================================
   Suivi Séries v5 — Logique complète 100 % autonome (zéro CDN, compatible file://)
   ========================================================================== */

let currentUser = null;
let userShows = [];
let userHistory = [];
let activeLibraryFilter = 'all';
let librarySearchQuery = '';
let librarySortMode = 'recent';
let libraryPlatformFilter = 'all';
let libraryModeFilter = 'all';
let libraryTagFilter = 'all';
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
let currentDiscoverPool = [];
let expandedRecIds = new Set();
let isDiscoverLoading = false;
let manualCustomPoster = '';
let tonightPickedId = null;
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
    { id: 'curieux', title: 'Spectateur Curieux', minPoints: 0, icon: 'popcorn' },
    { id: 'pilotes', title: 'Amateur de Pilotes', minPoints: 100, icon: 'ticket' },
    { id: 'canape', title: 'Habitué du Canapé', minPoints: 300, icon: 'play' },
    { id: 'binge', title: 'Binge-Watcher Confirmé', minPoints: 700, icon: 'flame' },
    { id: 'critique', title: 'Critique Sérievore', minPoints: 1500, icon: 'medal' },
    { id: 'legende', title: 'Légende du Streaming', minPoints: 3000, icon: 'crown' }
];

const DEFAULT_TAG_SUGGESTIONS = ['Coups de cœur', 'Mini-série', 'À finir vite', 'Détente'];

const GENRE_FR = {
    'Drama': 'Drame', 'Comedy': 'Comédie', 'Crime': 'Policier', 'Fantasy': 'Fantastique',
    'Horror': 'Horreur', 'Science-Fiction': 'Science-Fiction', 'Sci-Fi & Fantasy': 'SF & Fantastique',
    'Thriller': 'Thriller', 'Action': 'Action', 'Action & Adventure': 'Action & Aventure',
    'Adventure': 'Aventure', 'Mystery': 'Mystère', 'Romance': 'Romance', 'Animation': 'Animation',
    'Family': 'Famille', 'War': 'Guerre', 'War & Politics': 'Guerre & Politique', 'History': 'Histoire',
    'Documentary': 'Documentaire', 'Supernatural': 'Surnaturel', 'Medical': 'Médical', 'Legal': 'Juridique',
    'Sports': 'Sport', 'Music': 'Musique', 'Western': 'Western', 'Espionage': 'Espionnage', 'Nature': 'Nature'
};

const MONTHS_FR = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];

const LOCAL_USERS_KEY = 'suivi_series_users_v1';
const LOCAL_PROFILES_KEY = 'suivi_series_profiles_v4';
const LOCAL_SESSION_KEY = 'suivi_series_session_v1';
const FR_CACHE_KEY = 'suivi_series_fr_cache_v1';
const TMDB_KEY_STORAGE = 'suivi_series_tmdb_key_v1';
const THEME_STORAGE_KEY = 'suivi_series_theme_v1';
const PACE_STORAGE_KEY = 'suivi_series_pace_v5';
const getLocalShowsKey = (uid) => 'suivi_series_shows_' + uid + '_v1';
const getLocalHistoryKey = (uid) => 'suivi_series_history_' + uid + '_v5';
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
   Helpers généraux, icônes SVG & stockage local sécurisé
   -------------------------------------------------------------------------- */
const svgIcon = (name, cls = 'ic-sm') => '<svg class="ic ' + cls + '"><use href="#ic-' + name + '"></use></svg>';
const escapeHtml = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const stripHtml = (h) => {
    const d = document.createElement('div');
    d.innerHTML = h || '';
    return (d.textContent || '').trim();
};

// Poster de secours SVG local (100 % hors-ligne, zéro service externe)
function getFallbackPoster(title) {
    const label = escapeHtml((title || 'Série').slice(0, 14));
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="450" viewBox="0 0 300 450">' +
        '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1E2333"/><stop offset="100%" stop-color="#090B10"/></linearGradient></defs>' +
        '<rect width="300" height="450" fill="url(#g)"/>' +
        '<rect x="96" y="135" width="108" height="84" rx="14" fill="none" stroke="#818CF8" stroke-width="6"/>' +
        '<polygon points="140,162 140,192 168,177" fill="#818CF8"/>' +
        '<text x="150" y="268" text-anchor="middle" fill="#F4F4F6" font-family="sans-serif" font-size="22" font-weight="700">' + label + '</text>' +
        '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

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

function translateGenre(g) { return GENRE_FR[g] || g || ''; }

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

function getTodayDateISO() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function formatAirDateFR(dateStr) {
    if (!dateStr) return '';
    const parts = String(dateStr).split('-');
    if (parts.length !== 3) return dateStr;
    return parts[2] + '/' + parts[1];
}

function formatFullDateFR(dateObj) {
    return dateObj.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}

function isFutureDate(dateStr) {
    if (!dateStr) return false;
    return String(dateStr) > getTodayDateISO();
}

function isTodayDate(dateStr) {
    return !!dateStr && String(dateStr) === getTodayDateISO();
}

function getGreeting() {
    const h = new Date().getHours();
    return (h >= 18 || h < 5) ? 'Bonsoir,' : 'Bonjour,';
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
        badge.className = hasTmdb ? 'badge badge-emerald shrink-0' : 'badge badge-accent shrink-0';
    }
    const label = document.getElementById('tmdb-status-label');
    if (label) {
        label.textContent = hasTmdb ? 'Activé — Recherche & résumés natifs en français' : 'Désactivé — TVMaze utilisé par défaut';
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

/* Redimensionnement & compression image locale pour affiche perso */
function resizeImageToDataUrl(file, maxW = 240, maxH = 360, quality = 0.78) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Lecture impossible'));
        reader.onload = (ev) => {
            const img = new Image();
            img.onerror = () => reject(new Error('Image invalide'));
            img.onload = () => {
                const ratio = Math.min(maxW / img.width, maxH / img.height, 1);
                const w = Math.max(1, Math.round(img.width * ratio));
                const h = Math.max(1, Math.round(img.height * ratio));
                const canvas = document.createElement('canvas');
                canvas.width = w;
                canvas.height = h;
                const ctx = canvas.getContext('2d');
                ctx.fillStyle = '#090B10';
                ctx.fillRect(0, 0, w, h);
                ctx.drawImage(img, 0, 0, w, h);
                resolve(canvas.toDataURL('image/jpeg', quality));
            };
            img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
    });
}

/* Encodage/décodage Base64 UTF-8 pour transfert rapide */
function encodeUtf8Base64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeUtf8Base64(b64) {
    const padded = b64.replace(/-/g, '+').replace(/_/g, '/');
    const norm = padded + '='.repeat((4 - (padded.length % 4)) % 4);
    const bin = atob(norm);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
}

/* --------------------------------------------------------------------------
   Toasts & Modales génériques
   -------------------------------------------------------------------------- */
function showToast(msg, type = 'info', options = {}) {
    const c = document.getElementById('toast-container');
    if (!c) return;
    const el = document.createElement('div');
    el.className = 'toast-item' + (type === 'success' ? ' toast-success' : (type === 'error' ? ' toast-error' : ''));
    const textSpan = document.createElement('span');
    textSpan.textContent = msg;
    el.appendChild(textSpan);

    const duration = options.duration || (options.actionLabel ? 4600 : 2600);
    if (options.actionLabel && typeof options.onAction === 'function') {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'toast-action';
        btn.textContent = options.actionLabel;
        btn.onclick = () => { el.remove(); options.onAction(); };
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
        okBtn.className = options.okClass || 'btn-danger-solid';
        cancelBtn.textContent = options.cancelLabel || 'Annuler';
        if (options.altLabel) {
            altBtn.textContent = options.altLabel;
            altBtn.classList.remove('hidden');
        } else {
            altBtn.classList.add('hidden');
        }
        m.classList.remove('hidden');

        const done = (res) => {
            m.classList.add('hidden');
            activeConfirmResolver.fn = null;
            resolve(res);
        };
        activeConfirmResolver.fn = done;
        cancelBtn.onclick = () => done(false);
        okBtn.onclick = () => done(true);
        altBtn.onclick = () => done('alt');
    });
}

function showModal(id) {
    const m = document.getElementById(id);
    if (m) m.classList.remove('hidden');
}

function hideModal(id) {
    const m = document.getElementById(id);
    if (m) m.classList.add('hidden');
}

function showRankUpModal(rank, points) {
    document.getElementById('rankup-icon-box').innerHTML = svgIcon(rank.icon, 'ic-xl');
    document.getElementById('rankup-title').textContent = rank.title;
    document.getElementById('rankup-points').textContent = points + ' points';
    showModal('rankup-modal');
}

window.openLegalModal = () => showModal('legal-modal');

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
    document.getElementById('current-theme-label').textContent = t.name;
    document.getElementById('theme-color-picker').innerHTML = THEME_PRESETS.map((p) =>
        '<button type="button" aria-label="' + escapeHtml(p.name) + '" onclick="selectAccentTheme(\'' + p.id + '\')" style="background:linear-gradient(135deg,' + p.start + ',' + p.end + ')" class="swatch ' + (p.id === t.id ? 'is-active' : '') + '">' +
        (p.id === t.id ? svgIcon('check', 'ic-sm') : '') +
        '</button>'
    ).join('');
}
window.selectAccentTheme = (id) => applyAccentTheme(id);

/* --------------------------------------------------------------------------
   Profils locaux & historique de visionnage (v5)
   -------------------------------------------------------------------------- */
function getStoredProfiles() {
    const map = new Map();
    try {
        const list = JSON.parse(safeGetStorage(LOCAL_PROFILES_KEY, '[]') || '[]');
        if (Array.isArray(list)) list.forEach((p) => { if (p && p.uid) map.set(p.uid, p); });
    } catch {}
    try {
        const legacy = JSON.parse(safeGetStorage(LOCAL_USERS_KEY, '{}') || '{}');
        Object.values(legacy).forEach((u) => {
            if (u && u.uid && !map.has(u.uid)) {
                map.set(u.uid, { uid: u.uid, name: u.name || (u.email ? u.email.split('@')[0] : 'Cinéphile'), email: u.email || '', isAnonymous: false });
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
    if (profiles.length === 0) {
        section.classList.add('hidden');
        return;
    }
    section.classList.remove('hidden');
    listEl.innerHTML = profiles.map((p) => {
        const label = p.name || (p.email ? p.email.split('@')[0] : 'Profil');
        const initial = label.charAt(0).toUpperCase();
        const showsCount = getLocalShows(p.uid).length;
        return '<button type="button" onclick="openLocalProfile(\'' + escapeHtml(p.uid) + '\')" class="glass-pill profile-row-btn">' +
            '<span class="avatar-sm btn-cinema">' + escapeHtml(initial) + '</span>' +
            '<span class="flex-1 min-w-0">' +
                '<span class="text-sm font-bold text-white truncate" style="display:block;">' + escapeHtml(label) + '</span>' +
                '<span class="text-xs text-muted">' + showsCount + ' série(s)</span>' +
            '</span>' +
            svgIcon('chevron-right', 'ic-sm text-muted') +
        '</button>';
    }).join('');
}

window.openLocalProfile = (uid) => {
    const profile = getStoredProfiles().find((p) => p.uid === uid);
    if (!profile) return;
    safeSetStorage(LOCAL_SESSION_KEY, JSON.stringify(profile));
    applyAuthenticatedUserUI(profile);
};

const getLocalShows = (uid) => {
    try {
        const raw = JSON.parse(safeGetStorage(getLocalShowsKey(uid), '[]') || '[]');
        return Array.isArray(raw) ? raw : [];
    } catch { return []; }
};
const saveLocalShows = (uid, list) => safeSetStorage(getLocalShowsKey(uid), JSON.stringify(list));

const getLocalHistory = (uid) => {
    try {
        const raw = JSON.parse(safeGetStorage(getLocalHistoryKey(uid), '[]') || '[]');
        return Array.isArray(raw) ? raw : [];
    } catch { return []; }
};
const saveLocalHistory = (uid, list) => safeSetStorage(getLocalHistoryKey(uid), JSON.stringify(list.slice(-3000)));

function recordHistoryEntries(entries) {
    if (!currentUser || !entries.length) return;
    userHistory = getLocalHistory(currentUser.uid).concat(entries);
    saveLocalHistory(currentUser.uid, userHistory);
}

function removeHistoryEntriesByTs(tsSet) {
    if (!currentUser || !tsSet.size) return;
    userHistory = getLocalHistory(currentUser.uid).filter((e) => !tsSet.has(e.ts));
    saveLocalHistory(currentUser.uid, userHistory);
}

function refreshLocalState() {
    if (!currentUser) return;
    userShows = getLocalShows(currentUser.uid).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    userHistory = getLocalHistory(currentUser.uid);
    renderAllViews();
    if (selectedShowId) {
        const s = userShows.find((x) => x.id === selectedShowId);
        if (s) populateDetailModal(s, false);
        else closeDetailModal();
    }
}

function createUserShow(data) {
    const list = getLocalShows(currentUser.uid);
    list.unshift({
        id: 'show_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
        tags: [],
        rewatchCount: 0,
        completedDates: [],
        ...data
    });
    if (saveLocalShows(currentUser.uid, list)) refreshLocalState();
}

function modifyUserShow(id, fields) {
    const list = getLocalShows(currentUser.uid);
    const idx = list.findIndex((s) => s.id === id);
    if (idx !== -1) {
        list[idx] = { ...list[idx], ...fields };
        if (saveLocalShows(currentUser.uid, list)) refreshLocalState();
    }
}

function removeUserShow(id) {
    if (saveLocalShows(currentUser.uid, getLocalShows(currentUser.uid).filter((s) => s.id !== id))) {
        refreshLocalState();
    }
}

function applyAuthenticatedUserUI(user) {
    document.getElementById('greeting-text').textContent = getGreeting();
    if (user) {
        currentUser = user;
        hideModal('auth-screen');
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
        checkIncomingImportHash();
    } else {
        currentUser = null;
        document.getElementById('app-shell').classList.add('hidden');
        document.getElementById('app-shell').classList.remove('flex');
        document.getElementById('bottom-nav').classList.add('hidden');
        showModal('auth-screen');
        renderProfileSelectorList();
    }
}

/* --------------------------------------------------------------------------
   Traduction FR avec cache persistant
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
        Array.from(translationCache.entries()).slice(-200).forEach(([k, v]) => { obj[k] = v; });
        safeSetStorage(FR_CACHE_KEY, JSON.stringify(obj));
    } catch {}
}

async function fetchWithTimeout(url, ms = 6500) {
    const c = new AbortController();
    const t = setTimeout(() => c.abort(), ms);
    try { return await fetch(url, { signal: c.signal }); } finally { clearTimeout(t); }
}

async function translateTextToFrench(text) {
    const clean = (text || '').replace(/\s+/g, ' ').trim();
    if (!clean) return '';
    if (translationCache.has(clean)) return translationCache.get(clean);
    try {
        const res = await fetchWithTimeout('https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=fr&dt=t&q=' + encodeURIComponent(clean), 5500);
        if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data?.[0])) {
                const fr = data[0].map((p) => p[0] || '').join('').trim();
                if (fr) { translationCache.set(clean, fr); persistTranslationCache(); return fr; }
            }
        }
    } catch {}
    return clean;
}

/* --------------------------------------------------------------------------
   API TVMaze & TMDB optionnel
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
    const res = await fetchWithTimeout('https://api.themoviedb.org/3/search/tv?api_key=' + encodeURIComponent(key) + '&language=fr-FR&query=' + encodeURIComponent(query), 6500);
    if (!res.ok) throw new Error('TMDB HTTP ' + res.status);
    const data = await res.json();
    return (data.results || []).slice(0, 10).map((r) => ({
        source: 'tmdb', id: r.id, name: r.name || r.original_name || 'Série',
        poster: r.poster_path ? 'https://image.tmdb.org/t/p/w342' + r.poster_path : getFallbackPoster(r.name),
        summary: r.overview || '', year: r.first_air_date ? r.first_air_date.slice(0, 4) : '',
        rating: r.vote_average ? Number(r.vote_average).toFixed(1) : null, alreadyFr: true
    }));
}

async function searchShowsFromTVMaze(query) {
    const res = await fetchWithTimeout('https://api.tvmaze.com/search/shows?q=' + encodeURIComponent(query), 6500);
    if (!res.ok) throw new Error('TVMaze HTTP ' + res.status);
    const data = await res.json();
    return (data || []).slice(0, 10).map((item) => {
        const s = item.show;
        return {
            source: 'tvmaze', id: s.id, name: s.name || 'Série',
            poster: s.image?.medium || getFallbackPoster(s.name),
            summary: stripHtml(s.summary), year: s.premiered ? s.premiered.slice(0, 4) : '',
            rating: s.rating?.average || null, network: s.network?.name || s.webChannel?.name || '', alreadyFr: false
        };
    });
}

function renderSearchResults(results) {
    document.getElementById('search-results').innerHTML = results.map((s) => {
        const added = showAlreadyInLibrary(s.id, s.name, s.source);
        const btnKey = s.source + '_' + s.id;
        const importing = importingShowIds.has(btnKey);
        const meta = [];
        if (s.year) meta.push(s.year);
        if (s.network) meta.push(escapeHtml(s.network));
        if (s.rating) meta.push('★ ' + s.rating);
        const onclickAttr = s.source === 'tmdb' ? 'importTMDBShow(' + s.id + ', this)' : 'importTVMazeShow(' + s.id + ', this)';
        return '<div class="glass-card card-pad-sm flex gap-3 items-start">' +
            '<img src="' + s.poster + '" alt="' + escapeHtml(s.name) + '" class="poster-lg">' +
            '<div class="flex-1 min-w-0">' +
                '<h4 class="text-sm font-extrabold text-white truncate">' + escapeHtml(s.name) + '</h4>' +
                (meta.length ? '<p class="text-2xs font-semibold text-muted mt-0.5">' + meta.join(' • ') + '</p>' : '') +
                '<p id="search-summary-' + s.source + '-' + s.id + '" class="text-xs text-muted line-clamp-2 mt-1">' + escapeHtml(s.summary || 'Aucun résumé.') + '</p>' +
                '<div class="flex justify-end mt-2">' +
                    '<button type="button" data-import-btn="' + btnKey + '" ' + ((added || importing) ? 'disabled' : 'onclick="' + onclickAttr + '"') +
                    ' class="' + (added ? 'btn-added' : (importing ? 'btn-ghost btn-xs' : 'btn-cinema btn-primary btn-xs')) + '">' +
                    (added ? 'Dans ma liste' : (importing ? 'Ajout...' : '+ Ajouter')) + '</button>' +
                '</div>' +
            '</div>' +
        '</div>';
    }).join('');
}

function markImportButtonsAsAdded(key) {
    document.querySelectorAll('[data-import-btn="' + key + '"]').forEach((btn) => {
        btn.disabled = true;
        btn.removeAttribute('onclick');
        btn.className = 'btn-added';
        btn.textContent = 'Dans ma liste';
    });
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
            number: ep.number, name: ep.name || ('Épisode ' + ep.number),
            summary: stripHtml(ep.summary), runtime: ep.runtime || null, airdate: ep.airdate || null
        });
        totalEpisodes++;
    }
    return {
        showObj: d, episodesBySeason, totalEpisodes,
        totalSeasons: Object.keys(episodesBySeason).length || 1,
        averageRuntime: d.averageRuntime || d.runtime || null, showStatus: d.status || ''
    };
}

window.importTVMazeShow = async function (id, btnEl) {
    const key = 'tvmaze_' + id;
    if (importingShowIds.has(key)) return;
    importingShowIds.add(key);
    if (btnEl) { btnEl.disabled = true; btnEl.textContent = 'Ajout...'; btnEl.className = 'btn-ghost btn-xs'; }
    try {
        let showObj = FALLBACK_CATALOG.find((s) => Number(s.id) === Number(id));
        let episodesBySeason = {}, totalEpisodes = 0, totalSeasons = 1;
        let averageRuntime = showObj?.averageRuntime || null, showStatus = showObj?.status || '';
        try {
            const fetched = await fetchShowMetaFromTVMaze(id);
            if (fetched) {
                showObj = fetched.showObj; episodesBySeason = fetched.episodesBySeason;
                totalEpisodes = fetched.totalEpisodes; totalSeasons = fetched.totalSeasons;
                averageRuntime = fetched.averageRuntime; showStatus = fetched.showStatus;
            }
        } catch {}
        if (!showObj) return showToast('Impossible de récupérer cette série.', 'error');
        if (showAlreadyInLibrary(showObj.id, showObj.name, 'tvmaze')) {
            markImportButtonsAsAdded(key);
            return showToast('"' + showObj.name + '" est déjà dans votre liste.', 'info');
        }
        const networkName = showObj.network?.name || showObj.webChannel?.name || 'Série TV';
        const rawSum = stripHtml(showObj.summary);
        const frSum = rawSum ? await translateTextToFrench(rawSum) : '';
        createUserShow({
            tvmazeId: String(showObj.id), source: 'tvmaze', title: showObj.name,
            poster: showObj.image?.medium || getFallbackPoster(showObj.name),
            banner: showObj.image?.original || showObj.image?.medium || getFallbackPoster(showObj.name),
            network: networkName, platform: detectPlatform(networkName),
            genres: showObj.genres || [], rating: showObj.rating?.average || null, userRating: 0,
            averageRuntime, showStatus, summary: frSum || rawSum, summaryLang: 'fr',
            status: 'En cours', viewingMode: 'Solo', currentSeason: 1, currentEpisode: 1, currentMinute: 0,
            totalSeasons, totalEpisodes, episodesBySeason, notes: '', tags: [], rewatchCount: 0, completedDates: [], updatedAt: Date.now()
        });
        markImportButtonsAsAdded(key);
        showToast('"' + showObj.name + '" ajoutée !', 'success');
    } finally { importingShowIds.delete(key); }
};

window.importTMDBShow = async function (id, btnEl) {
    const apiKey = getTmdbKey();
    if (!apiKey) return;
    const key = 'tmdb_' + id;
    if (importingShowIds.has(key)) return;
    importingShowIds.add(key);
    if (btnEl) { btnEl.disabled = true; btnEl.textContent = 'Ajout...'; btnEl.className = 'btn-ghost btn-xs'; }
    try {
        const res = await fetchWithTimeout('https://api.themoviedb.org/3/tv/' + id + '?api_key=' + encodeURIComponent(apiKey) + '&language=fr-FR&append_to_response=watch/providers', 7000);
        if (!res.ok) throw new Error('TMDB error');
        const showObj = await res.json();
        if (showAlreadyInLibrary(showObj.id, showObj.name, 'tmdb')) {
            markImportButtonsAsAdded(key);
            return showToast('"' + showObj.name + '" est déjà dans votre liste.', 'info');
        }
        const episodesBySeason = {};
        let totalEpisodes = 0;
        const seasons = (showObj.seasons || []).filter((s) => s.season_number >= 1).slice(0, 15);
        for (const sMeta of seasons) {
            try {
                const sRes = await fetchWithTimeout('https://api.themoviedb.org/3/tv/' + id + '/season/' + sMeta.season_number + '?api_key=' + encodeURIComponent(apiKey) + '&language=fr-FR', 6000);
                if (sRes.ok) {
                    const sData = await sRes.json();
                    const k = String(sMeta.season_number);
                    episodesBySeason[k] = (sData.episodes || []).map((ep) => ({
                        number: ep.episode_number, name: ep.name || ('Épisode ' + ep.episode_number),
                        summary: ep.overview || '', runtime: ep.runtime || null, airdate: ep.air_date || null
                    }));
                    totalEpisodes += episodesBySeason[k].length;
                }
            } catch {}
        }
        const frFlat = showObj['watch/providers']?.results?.FR?.flatrate || [];
        let platform = frFlat.length ? detectPlatform(frFlat[0].provider_name) : 'Autre';
        if (platform === 'Autre' && showObj.networks?.length) platform = detectPlatform(showObj.networks[0].name);
        const networkName = showObj.networks?.[0]?.name || frFlat[0]?.provider_name || 'Série TV';
        const averageRuntime = Array.isArray(showObj.episode_run_time) && showObj.episode_run_time[0] ? showObj.episode_run_time[0] : null;
        const showStatus = (showObj.status === 'Returning Series' || showObj.status === 'In Production') ? 'Running' : ((showObj.status === 'Ended' || showObj.status === 'Canceled') ? 'Ended' : showObj.status || '');
        createUserShow({
            tmdbId: String(showObj.id), source: 'tmdb', title: showObj.name || showObj.original_name,
            poster: showObj.poster_path ? 'https://image.tmdb.org/t/p/w342' + showObj.poster_path : getFallbackPoster(showObj.name),
            banner: showObj.backdrop_path ? 'https://image.tmdb.org/t/p/w780' + showObj.backdrop_path : (showObj.poster_path ? 'https://image.tmdb.org/t/p/w500' + showObj.poster_path : getFallbackPoster(showObj.name)),
            network: networkName, platform, genres: (showObj.genres || []).map((g) => g.name),
            rating: showObj.vote_average ? Number(showObj.vote_average.toFixed(1)) : null, userRating: 0,
            averageRuntime, showStatus, summary: showObj.overview || '', summaryLang: 'fr',
            status: 'En cours', viewingMode: 'Solo', currentSeason: 1, currentEpisode: 1, currentMinute: 0,
            totalSeasons: Object.keys(episodesBySeason).length || showObj.number_of_seasons || 1,
            totalEpisodes: totalEpisodes || showObj.number_of_episodes || 0,
            episodesBySeason, notes: '', tags: [], rewatchCount: 0, completedDates: [], updatedAt: Date.now()
        });
        markImportButtonsAsAdded(key);
        showToast('"' + showObj.name + '" ajoutée (FR) !', 'success');
    } catch {
        showToast('Erreur TMDB. Vérifiez votre clé API.', 'error');
    } finally { importingShowIds.delete(key); }
};

/* --------------------------------------------------------------------------
   Calculs de progression, minutes, temps restant & multi-visionnages
   -------------------------------------------------------------------------- */
function getCurrentEpisodeObject(show) {
    if (!show) return null;
    const curS = show.currentSeason || 1;
    const curE = show.currentEpisode || 1;
    return (show.episodesBySeason?.[String(curS)] || []).find((e) => e.number === curE) || null;
}

function getCurrentEpisodeRuntime(show) {
    if (!show) return null;
    return getCurrentEpisodeObject(show)?.runtime || show.averageRuntime || null;
}

function formatMinuteLabel(min, runtime) {
    const val = Math.max(0, Math.round(Number(min) || 0));
    if (val <= 0) return '';
    return runtime ? (val + ' / ' + runtime + ' min') : (val + ' min');
}

function getFullShowTotals(show) {
    const keys = Object.keys(show.episodesBySeason || {}).map(Number);
    const defaultEpLen = show.averageRuntime || 42;
    if (keys.length > 0) {
        let eps = 0, mins = 0;
        for (const s of keys) {
            const list = show.episodesBySeason[String(s)] || [];
            eps += list.length;
            for (const ep of list) mins += (ep.runtime || defaultEpLen);
        }
        return { eps, seasons: keys.length, mins };
    }
    const estEps = show.totalEpisodes || Math.max(1, (show.totalSeasons || show.currentSeason || 1) * 8);
    return { eps: estEps, seasons: show.totalSeasons || show.currentSeason || 1, mins: estEps * defaultEpLen };
}

function getShowWatchedStats(show) {
    const curS = show.currentSeason || 1;
    const curE = show.currentEpisode || 1;
    const keys = Object.keys(show.episodesBySeason || {}).map(Number).sort((a, b) => a - b);
    const defaultEpLen = show.averageRuntime || 42;
    const rewatches = Math.max(0, parseInt(show.rewatchCount, 10) || 0);
    const full = getFullShowTotals(show);

    let watchedEps = 0, completedSeasons = 0, watchedMinutes = 0;
    if (show.status === 'Terminée') {
        watchedEps = full.eps;
        completedSeasons = full.seasons;
        watchedMinutes = full.mins;
    } else if (keys.length > 0) {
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

    if (show.status !== 'Terminée' && show.status !== 'À jour' && (show.currentMinute || 0) > 0) {
        watchedMinutes += Math.max(0, Math.round(Number(show.currentMinute) || 0));
    }

    // Additionner les visionnages complets précédents (Rewatch)
    if (rewatches > 0) {
        watchedEps += rewatches * full.eps;
        completedSeasons += rewatches * full.seasons;
        watchedMinutes += rewatches * full.mins;
    }
    return { watchedEps, completedSeasons, watchedMinutes };
}

function getShowProgressPercent(show) {
    if (show.status === 'Terminée' || show.status === 'À jour') return 100;
    const keys = Object.keys(show.episodesBySeason || {}).map(Number);
    const curS = show.currentSeason || 1;
    const curE = show.currentEpisode || 1;
    let curRunEps = 0;
    if (keys.length > 0) {
        for (const s of keys) {
            const eps = show.episodesBySeason[String(s)] || [];
            if (s < curS) curRunEps += eps.length;
            else if (s === curS) curRunEps += eps.filter((e) => e.number < curE).length;
        }
        const total = show.totalEpisodes || getFullShowTotals(show).eps;
        return total > 0 ? Math.min(100, Math.round((curRunEps / total) * 100)) : 0;
    }
    return 0;
}

function getShowRemainingStats(show) {
    const curS = show.currentSeason || 1;
    const curE = show.currentEpisode || 1;
    const curMin = Math.max(0, Math.round(Number(show.currentMinute) || 0));
    const defaultLen = show.averageRuntime || 42;
    const keys = Object.keys(show.episodesBySeason || {}).map(Number).sort((a, b) => a - b);

    let seasonEpsLeft = 0, seasonMinsLeft = 0, totalEpsLeft = 0, totalMinsLeft = 0;
    if (keys.length > 0) {
        for (const s of keys) {
            if (s < curS) continue;
            const eps = show.episodesBySeason[String(s)] || [];
            for (const ep of eps) {
                if (s === curS && ep.number < curE) continue;
                const dur = ep.runtime || defaultLen;
                const eff = (s === curS && ep.number === curE) ? Math.max(0, dur - curMin) : dur;
                totalEpsLeft++;
                totalMinsLeft += eff;
                if (s === curS) { seasonEpsLeft++; seasonMinsLeft += eff; }
            }
        }
    } else {
        seasonEpsLeft = 0;
        totalEpsLeft = 0;
    }
    return { seasonEpsLeft, seasonMinsLeft, totalEpsLeft, totalMinsLeft };
}

function updateEpisodeMinute(id, minutes, { showFeedback = false } = {}) {
    const show = userShows.find((x) => x.id === id);
    if (!show) return;
    const val = Math.max(0, Math.min(600, Math.round(Number(minutes) || 0)));
    const nextStatus = (val > 0 && (show.status === 'À voir' || show.status === 'Terminée' || show.status === 'À jour')) ? 'En cours' : show.status;
    modifyUserShow(id, { currentMinute: val, status: nextStatus, updatedAt: Date.now() });
    if (showFeedback) showToast(val > 0 ? ('Arrêt enregistré à ' + val + ' min') : "Minute d'arrêt réinitialisée", 'success');
}

function findNextUpcomingEpisode(show) {
    const keys = Object.keys(show.episodesBySeason || {}).map(Number).sort((a, b) => a - b);
    const today = getTodayDateISO();
    for (const s of keys) {
        for (const ep of (show.episodesBySeason[String(s)] || [])) {
            if (ep.airdate && ep.airdate >= today) return { season: s, ...ep };
        }
    }
    return null;
}

/* --------------------------------------------------------------------------
   Rendu principal : En cours, À jour, Ma Liste, Stats & Rang
   -------------------------------------------------------------------------- */
function renderWatchCard(s, isHero) {
    const min = Math.max(0, Math.round(Number(s.currentMinute) || 0));
    const run = getCurrentEpisodeRuntime(s);
    const label = formatMinuteLabel(min, run);
    const epPct = (min > 0 && run > 0) ? Math.min(100, Math.round((min / run) * 100)) : 0;
    const pauseBadge = label ? '<span class="badge badge-amber">⏸ ' + label + '</span>' : '';
    const rwBadge = s.rewatchCount > 0 ? '<span class="badge badge-emerald">↻ #' + (s.rewatchCount + 1) + '</span>' : '';
    const epObj = getCurrentEpisodeObject(s);
    const airBadge = (epObj?.airdate && isTodayDate(epObj.airdate))
        ? '<span class="badge badge-sky">Sort aujourd\'hui !</span>'
        : ((epObj?.airdate && isFutureDate(epObj.airdate)) ? '<span class="badge badge-sky">Sort le ' + formatAirDateFR(epObj.airdate) + '</span>' : '');
    const bar = epPct > 0 ? '<div class="progress-track progress-track-thin mt-1.5"><div class="progress-fill-amber" style="width:' + epPct + '%"></div></div>' : '';
    const code = 'S' + String(s.currentSeason || 1).padStart(2, '0') + ' • E' + String(s.currentEpisode || 1).padStart(2, '0');

    return '<div onclick="openDetailModal(\'' + s.id + '\')" class="glass-card watch-card ' + (isHero ? 'watch-card-hero' : '') + '">' +
        '<img src="' + s.poster + '" alt="' + escapeHtml(s.title) + '" class="' + (isHero ? 'poster-lg' : 'poster-md') + '">' +
        '<div class="flex-1 min-w-0">' +
            '<h4 class="' + (isHero ? 'text-base' : 'text-sm') + ' font-extrabold text-white truncate">' + escapeHtml(s.title) + '</h4>' +
            '<div class="flex items-center gap-1.5 flex-wrap mt-1">' +
                '<span class="text-xs font-bold text-accent">' + code + '</span>' +
                pauseBadge + rwBadge + airBadge +
            '</div>' +
            (isHero && epObj?.name ? '<p class="text-xs text-muted truncate mt-0.5">' + escapeHtml(epObj.name) + '</p>' : '') +
            bar +
        '</div>' +
        '<div class="flex items-center gap-1.5 shrink-0">' +
            '<button type="button" aria-label="Noter la minute d\'arrêt" onclick="event.stopPropagation(); openMinuteModal(\'' + s.id + '\')" class="btn-icon ' + (min > 0 ? 'btn-pause-active' : 'glass-pill') + '">' + svgIcon('pause', 'ic-sm') + '</button>' +
            '<button type="button" aria-label="Marquer épisode vu" onclick="event.stopPropagation(); advanceNextEpisode(\'' + s.id + '\')" class="btn-icon ' + (isHero ? 'btn-cinema' : 'glass-pill text-accent') + '">' + svgIcon('check', 'ic-md') + '</button>' +
        '</div>' +
    '</div>';
}

function getAllUniqueTags() {
    const set = new Set();
    for (const s of userShows) {
        for (const t of (s.tags || [])) {
            if (t && String(t).trim()) set.add(String(t).trim());
        }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'fr'));
}

function renderAllViews() {
    let eps = 0, seasons = 0, showsDone = 0, totalMinutes = 0;
    for (const s of userShows) {
        const st = getShowWatchedStats(s);
        eps += st.watchedEps;
        seasons += st.completedSeasons;
        totalMinutes += st.watchedMinutes;
        if (s.status === 'Terminée') showsDone += Math.max(1, (s.rewatchCount || 0) + 1);
        else showsDone += (s.rewatchCount || 0);
    }

    const pts = (eps * 5) + (seasons * 15) + (showsDone * 50);
    let rankIndex = 0, next = null;
    for (let i = 0; i < RANK_TIERS.length; i++) {
        if (pts >= RANK_TIERS[i].minPoints) { rankIndex = i; next = RANK_TIERS[i + 1] || null; }
    }
    const rank = RANK_TIERS[rankIndex];

    if (currentUser) {
        const rkKey = getLastRankKey(currentUser.uid);
        const prevRaw = safeGetStorage(rkKey, null);
        if (prevRaw !== null) {
            const prevIdx = parseInt(prevRaw, 10);
            if (!isNaN(prevIdx) && rankIndex > prevIdx) showRankUpModal(rank, pts);
        }
        safeSetStorage(rkKey, String(rankIndex));
    }

    const formattedTime = formatWatchTime(totalMinutes);
    document.getElementById('header-rank-icon').innerHTML = svgIcon(rank.icon, 'ic-sm');
    document.getElementById('header-rank-title').textContent = rank.title;
    document.getElementById('header-rank-points').textContent = pts + ' pts';
    document.getElementById('prof-rank-name').textContent = rank.title;
    document.getElementById('prof-total-points').textContent = pts;
    document.getElementById('prof-rank-next-label').textContent = next ? ('Encore ' + (next.minPoints - pts) + ' pts avant ' + next.title) : 'Rang maximal atteint !';
    document.getElementById('prof-rank-bar').style.width = next ? Math.min(100, Math.max(5, Math.round(((pts - rank.minPoints) / (next.minPoints - rank.minPoints)) * 100))) + '%' : '100%';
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
        listEl.innerHTML = '<div class="glass-card card-pad text-center space-y-3"><p class="text-sm font-bold text-white">Aucune série en cours</p><p class="text-xs text-muted">Ajoutez une série ou reprenez-en une depuis Ma Liste.</p><button type="button" onclick="switchTab(\'add\')" class="btn-cinema btn-primary btn-sm">+ Ajouter une série</button></div>';
    } else {
        heroCont.classList.remove('hidden');
        document.getElementById('hero-resume-card').innerHTML = renderWatchCard(watching[0], true);
        listEl.innerHTML = watching.length > 1
            ? watching.slice(1).map((s) => renderWatchCard(s, false)).join('')
            : '<p class="text-xs text-dim text-center">Une seule série en cours pour le moment.</p>';
    }

    const upSection = document.getElementById('uptodate-section');
    const upList = document.getElementById('uptodate-list');
    if (upToDate.length === 0) {
        upSection.classList.add('hidden');
    } else {
        upSection.classList.remove('hidden');
        upList.innerHTML = upToDate.map((s) => {
            const nf = findNextUpcomingEpisode(s);
            const info = nf ? (isTodayDate(nf.airdate) ? "Sort aujourd'hui !" : ('Prochain ép. le ' + formatAirDateFR(nf.airdate))) : 'En attente de nouveaux épisodes';
            return '<div onclick="openDetailModal(\'' + s.id + '\')" class="glass-card watch-card">' +
                '<img src="' + s.poster + '" alt="' + escapeHtml(s.title) + '" class="poster-sm">' +
                '<div class="flex-1 min-w-0">' +
                    '<h4 class="text-sm font-bold text-white truncate">' + escapeHtml(s.title) + '</h4>' +
                    '<p class="text-xs font-semibold text-sky mt-0.5">' + info + '</p>' +
                '</div>' +
                '<span class="badge badge-sky">À jour</span>' +
            '</div>';
        }).join('');
    }

    // Mettre à jour le filtre des tags dans Ma Liste
    const tagSel = document.getElementById('library-tag-filter');
    const allTags = getAllUniqueTags();
    if (libraryTagFilter !== 'all' && !allTags.includes(libraryTagFilter)) libraryTagFilter = 'all';
    tagSel.innerHTML = '<option value="all">Tous les tags</option>' +
        allTags.map((t) => '<option value="' + escapeHtml(t) + '"' + (t === libraryTagFilter ? ' selected' : '') + '>' + escapeHtml(t) + '</option>').join('');

    let filtered = [...userShows];
    if (activeLibraryFilter !== 'all') filtered = filtered.filter((s) => s.status === activeLibraryFilter);
    if (libraryPlatformFilter !== 'all') filtered = filtered.filter((s) => (s.platform || 'Autre') === libraryPlatformFilter);
    if (libraryModeFilter !== 'all') filtered = filtered.filter((s) => (s.viewingMode || 'Solo') === libraryModeFilter);
    if (libraryTagFilter !== 'all') filtered = filtered.filter((s) => Array.isArray(s.tags) && s.tags.includes(libraryTagFilter));
    if (librarySearchQuery) {
        const q = librarySearchQuery.toLowerCase();
        filtered = filtered.filter((s) => (s.title || '').toLowerCase().includes(q));
    }

    if (librarySortMode === 'title') filtered.sort((a, b) => (a.title || '').localeCompare(b.title || '', 'fr'));
    else if (librarySortMode === 'progress') filtered.sort((a, b) => getShowProgressPercent(b) - getShowProgressPercent(a));
    else if (librarySortMode === 'rating') filtered.sort((a, b) => (b.userRating || 0) - (a.userRating || 0) || (b.updatedAt || 0) - (a.updatedAt || 0));
    else filtered.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

    document.getElementById('library-total-badge').textContent = filtered.length === userShows.length
        ? userShows.length + ' série(s)'
        : filtered.length + ' / ' + userShows.length;

    document.getElementById('library-list').innerHTML = filtered.length === 0
        ? '<div class="glass-card card-pad text-center text-xs text-muted">Aucune série ne correspond à ces critères.</div>'
        : '<div class="grid-2">' + filtered.map((s) => {
            const lMin = Math.max(0, Math.round(Number(s.currentMinute) || 0));
            const pauseBadge = (lMin > 0 && s.status !== 'Terminée' && s.status !== 'À jour')
                ? '<div class="lib-top-right"><span class="badge badge-amber-solid">⏸ ' + lMin + 'm</span></div>' : '';
            const leftBadges = [];
            if (s.userRating > 0) leftBadges.push('<span class="badge badge-dark">★ ' + s.userRating + '</span>');
            if (s.rewatchCount > 0) leftBadges.push('<span class="badge badge-emerald">↻ ' + s.rewatchCount + '</span>');
            const stLabel = s.status === 'Terminée' ? '<span class="text-emerald">Terminée</span>'
                : (s.status === 'À jour' ? '<span class="text-sky">À jour</span>'
                    : 'S' + String(s.currentSeason || 1).padStart(2, '0') + ' • E' + String(s.currentEpisode || 1).padStart(2, '0'));
            return '<div onclick="openDetailModal(\'' + s.id + '\')" class="glass-card lib-card">' +
                '<div class="lib-poster-wrap">' +
                    '<img src="' + s.poster + '" alt="' + escapeHtml(s.title) + '">' +
                    '<div class="lib-poster-grad"></div>' +
                    (leftBadges.length ? '<div class="lib-top-left">' + leftBadges.join('') + '</div>' : '') +
                    pauseBadge +
                    '<div class="lib-bottom">' +
                        '<p class="text-2xs font-extrabold text-accent">' + stLabel + '</p>' +
                        '<h4 class="text-xs font-extrabold text-white truncate">' + escapeHtml(s.title) + '</h4>' +
                    '</div>' +
                '</div>' +
            '</div>';
        }).join('') + '</div>';
}

/* --------------------------------------------------------------------------
   Avancement épisode, saison vue, rewatch & Undo (avec historique v5)
   -------------------------------------------------------------------------- */
function restoreUndoAction() {
    if (!lastUndoAction) return;
    const { showId, prevShow, addedHistoryTs } = lastUndoAction;
    lastUndoAction = null;
    if (addedHistoryTs && addedHistoryTs.size) removeHistoryEntriesByTs(addedHistoryTs);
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
        completedDates: Array.isArray(s.completedDates) ? [...s.completedDates] : [],
        updatedAt: s.updatedAt || Date.now()
    };

    const curS = s.currentSeason || 1;
    const curE = s.currentEpisode || 1;
    const epObj = getCurrentEpisodeObject(s);
    const nowTs = Date.now();
    const addedHistoryTs = new Set([nowTs]);
    recordHistoryEntries([{
        ts: nowTs, showId: s.id, title: s.title, season: curS, episode: curE,
        minutes: epObj?.runtime || s.averageRuntime || 42,
        genres: s.genres || [], platform: s.platform || 'Autre'
    }]);
    lastUndoAction = { showId: id, prevShow: prevSnapshot, addedHistoryTs };

    const eps = s.episodesBySeason?.[String(curS)];
    const hasCurrentList = Array.isArray(eps) && eps.length > 0;
    const nextSeasonEps = s.episodesBySeason?.[String(curS + 1)];
    let nextS = curS, nextE = curE;

    if (hasCurrentList && curE >= eps.length) {
        if (Array.isArray(nextSeasonEps) && nextSeasonEps.length > 0) {
            const firstNext = nextSeasonEps[0];
            if (firstNext?.airdate && isFutureDate(firstNext.airdate)) {
                modifyUserShow(id, { currentSeason: curS + 1, currentEpisode: firstNext.number, currentMinute: 0, status: 'À jour', updatedAt: nowTs });
                return showToast('Vous êtes à jour ! (+5 pts)', 'success', { actionLabel: 'Annuler', onAction: restoreUndoAction });
            }
            nextS = curS + 1;
            nextE = firstNext.number || 1;
        } else if (s.showStatus === 'Running') {
            modifyUserShow(id, { currentMinute: 0, status: 'À jour', updatedAt: nowTs });
            return showToast('Vous êtes à jour ! (+5 pts)', 'success', { actionLabel: 'Annuler', onAction: restoreUndoAction });
        } else {
            const dates = [...prevSnapshot.completedDates, nowTs];
            modifyUserShow(id, { status: 'Terminée', currentMinute: 0, completedDates: dates, updatedAt: nowTs });
            return showToast('Série terminée (+50 pts) !', 'success', { actionLabel: 'Annuler', onAction: restoreUndoAction });
        }
    } else {
        nextE = curE + 1;
        const nextEpObj = hasCurrentList ? eps.find((e) => e.number === nextE) : null;
        if (nextEpObj?.airdate && isFutureDate(nextEpObj.airdate)) {
            modifyUserShow(id, { currentSeason: nextS, currentEpisode: nextE, currentMinute: 0, status: 'À jour', updatedAt: nowTs });
            return showToast('Vous êtes à jour ! (+5 pts)', 'success', { actionLabel: 'Annuler', onAction: restoreUndoAction });
        }
    }

    modifyUserShow(id, { currentSeason: nextS, currentEpisode: nextE, currentMinute: 0, status: 'En cours', updatedAt: nowTs });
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
        completedDates: Array.isArray(s.completedDates) ? [...s.completedDates] : [],
        updatedAt: s.updatedAt || Date.now()
    };

    const seasonEps = s.episodesBySeason?.[String(viewedDetailSeason)] || [];
    const baseTs = Date.now();
    const addedHistoryTs = new Set();
    const entries = [];
    seasonEps.forEach((ep, i) => {
        const alreadyWatched = s.status === 'Terminée' || (s.currentSeason || 1) > viewedDetailSeason || ((s.currentSeason || 1) === viewedDetailSeason && ep.number < (s.currentEpisode || 1));
        if (!alreadyWatched) {
            const ts = baseTs + i;
            addedHistoryTs.add(ts);
            entries.push({
                ts, showId: s.id, title: s.title, season: viewedDetailSeason, episode: ep.number,
                minutes: ep.runtime || s.averageRuntime || 42, genres: s.genres || [], platform: s.platform || 'Autre'
            });
        }
    });
    recordHistoryEntries(entries);
    lastUndoAction = { showId: s.id, prevShow: prevSnapshot, addedHistoryTs };

    const seasonKeys = Object.keys(s.episodesBySeason || {}).map(Number).sort((a, b) => a - b);
    const nextSeason = seasonKeys.find((k) => k > viewedDetailSeason);
    if (nextSeason && s.episodesBySeason?.[String(nextSeason)]?.length > 0) {
        const firstNext = s.episodesBySeason[String(nextSeason)][0];
        const nextStatus = (firstNext?.airdate && isFutureDate(firstNext.airdate)) ? 'À jour' : 'En cours';
        modifyUserShow(s.id, { currentSeason: nextSeason, currentEpisode: firstNext.number || 1, currentMinute: 0, status: nextStatus, updatedAt: baseTs });
        showToast('Saison ' + viewedDetailSeason + ' marquée vue !', 'success', { actionLabel: 'Annuler', onAction: restoreUndoAction });
    } else if (s.showStatus === 'Running') {
        modifyUserShow(s.id, { currentSeason: viewedDetailSeason, currentMinute: 0, status: 'À jour', updatedAt: baseTs });
        showToast('Saison ' + viewedDetailSeason + ' vue — À jour !', 'success', { actionLabel: 'Annuler', onAction: restoreUndoAction });
    } else {
        const dates = [...prevSnapshot.completedDates, baseTs];
        modifyUserShow(s.id, { currentSeason: viewedDetailSeason, currentMinute: 0, status: 'Terminée', completedDates: dates, updatedAt: baseTs });
        showToast('Série terminée (+50 pts) !', 'success', { actionLabel: 'Annuler', onAction: restoreUndoAction });
    }
}

async function startRewatch() {
    if (!selectedShowId) return;
    const s = userShows.find((x) => x.id === selectedShowId);
    if (!s) return;
    const ok = await askConfirmation(
        'Revoir cette série ?',
        'La progression reviendra à S01 • E01 tout en conservant votre visionnage précédent dans vos statistiques et points.',
        { okLabel: 'Lancer le rewatch', okClass: 'btn-cinema btn-primary btn-sm' }
    );
    if (!ok) return;
    const dates = Array.isArray(s.completedDates) ? [...s.completedDates] : [];
    if (dates.length === 0) dates.push(s.updatedAt || Date.now());
    modifyUserShow(s.id, {
        rewatchCount: (parseInt(s.rewatchCount, 10) || 0) + 1,
        completedDates: dates,
        currentSeason: 1,
        currentEpisode: 1,
        currentMinute: 0,
        status: 'En cours',
        updatedAt: Date.now()
    });
    showToast('Bon revisionnage de "' + s.title + '" !', 'success');
}

/* --------------------------------------------------------------------------
   Calendrier des prochaines sorties + Export .ics (v5)
   -------------------------------------------------------------------------- */
function collectUpcomingEpisodes() {
    const today = getTodayDateISO();
    const items = [];
    for (const s of userShows) {
        if (s.status !== 'En cours' && s.status !== 'À jour') continue;
        const keys = Object.keys(s.episodesBySeason || {}).map(Number).sort((a, b) => a - b);
        for (const sn of keys) {
            for (const ep of (s.episodesBySeason[String(sn)] || [])) {
                if (ep.airdate && ep.airdate >= today) {
                    items.push({
                        showId: s.id, title: s.title, poster: s.poster,
                        platform: s.platform || 'Autre', season: sn,
                        episode: ep.number, name: ep.name || ('Épisode ' + ep.number),
                        airdate: ep.airdate, runtime: ep.runtime || s.averageRuntime || 45
                    });
                }
            }
        }
    }
    return items.sort((a, b) => a.airdate.localeCompare(b.airdate) || a.title.localeCompare(b.title, 'fr'));
}

function renderCalendarModal() {
    const listEl = document.getElementById('calendar-list');
    const items = collectUpcomingEpisodes();
    if (items.length === 0) {
        listEl.innerHTML = '<div class="card-sub text-center text-xs text-muted">Aucune sortie à venir détectée dans vos séries en cours ou à jour. Cliquez sur « Actualiser TVMaze » pour vérifier les nouvelles dates.</div>';
        return;
    }

    const todayStr = getTodayDateISO();
    const weekDate = new Date();
    weekDate.setDate(weekDate.getDate() + 7);
    const weekStr = weekDate.getFullYear() + '-' + String(weekDate.getMonth() + 1).padStart(2, '0') + '-' + String(weekDate.getDate()).padStart(2, '0');

    const groups = [
        { label: "Aujourd'hui", color: 'text-sky', list: items.filter((i) => i.airdate === todayStr) },
        { label: 'Cette semaine (7 jours)', color: 'text-amber', list: items.filter((i) => i.airdate > todayStr && i.airdate <= weekStr) },
        { label: 'À venir', color: 'text-muted', list: items.filter((i) => i.airdate > weekStr).slice(0, 40) }
    ].filter((g) => g.list.length > 0);

    listEl.innerHTML = groups.map((g) =>
        '<div>' +
            '<div class="cal-group-title ' + g.color + '">' + g.label + '</div>' +
            '<div class="space-y-2">' + g.list.map((it) => {
                const code = 'S' + String(it.season).padStart(2, '0') + 'E' + String(it.episode).padStart(2, '0');
                return '<div onclick="hideModal(\'calendar-modal\'); openDetailModal(\'' + it.showId + '\')" class="card-sub flex items-center gap-3" style="cursor:pointer;">' +
                    '<img src="' + it.poster + '" alt="' + escapeHtml(it.title) + '" class="poster-sm" style="width:38px;height:56px;">' +
                    '<div class="flex-1 min-w-0">' +
                        '<h4 class="text-xs font-extrabold text-white truncate">' + escapeHtml(it.title) + '</h4>' +
                        '<p class="text-2xs text-soft truncate">' + code + ' • ' + escapeHtml(it.name) + '</p>' +
                        '<p class="text-2xs text-muted">' + escapeHtml(it.platform) + '</p>' +
                    '</div>' +
                    '<span class="badge ' + (it.airdate === todayStr ? 'badge-sky' : 'badge-neutral') + '">' + (it.airdate === todayStr ? "Auj." : formatAirDateFR(it.airdate)) + '</span>' +
                '</div>';
            }).join('') + '</div>' +
        '</div>'
    ).join('');
}

async function refreshRunningShowsFromTVMaze() {
    const statusEl = document.getElementById('calendar-status');
    const targets = userShows.filter((s) => s.tvmazeId && (s.status === 'En cours' || s.status === 'À jour' || s.showStatus === 'Running'));
    if (targets.length === 0) return showToast('Aucune série TVMaze à actualiser.', 'info');
    statusEl.textContent = 'Actualisation de ' + targets.length + ' série(s)...';
    statusEl.classList.remove('hidden');
    let updated = 0;
    for (const s of targets) {
        try {
            const fetched = await fetchShowMetaFromTVMaze(s.tvmazeId);
            if (fetched) {
                modifyUserShow(s.id, {
                    episodesBySeason: fetched.episodesBySeason,
                    totalEpisodes: fetched.totalEpisodes,
                    totalSeasons: fetched.totalSeasons,
                    averageRuntime: fetched.averageRuntime,
                    showStatus: fetched.showStatus
                });
                updated++;
            }
        } catch {}
    }
    statusEl.classList.add('hidden');
    renderCalendarModal();
    showToast(updated + ' série(s) actualisée(s) !', 'success');
}

function exportCalendarIcs() {
    const items = collectUpcomingEpisodes().slice(0, 100);
    if (items.length === 0) return showToast('Aucune sortie à exporter.', 'info');
    const esc = (str) => String(str || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, ' ');
    const lines = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Suivi Series v5//FR',
        'CALSCALE:GREGORIAN',
        'X-WR-CALNAME:Sorties Séries'
    ];
    for (const it of items) {
        const dt = it.airdate.replace(/-/g, '');
        const code = 'S' + String(it.season).padStart(2, '0') + 'E' + String(it.episode).padStart(2, '0');
        lines.push('BEGIN:VEVENT');
        lines.push('UID:' + it.showId + '-' + code + '-' + dt + '@suivi-series.local');
        lines.push('DTSTART;VALUE=DATE:' + dt);
        lines.push('SUMMARY:' + esc(it.title + ' — ' + code));
        lines.push('DESCRIPTION:' + esc(it.name + ' (' + it.platform + ')'));
        lines.push('END:VEVENT');
    }
    lines.push('END:VCALENDAR');
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sorties-series.ics';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Calendrier .ics exporté (' + items.length + ' sorties) !', 'success');
}

/* --------------------------------------------------------------------------
   Mode « Qu'est-ce qu'on regarde ce soir ? » (v5)
   -------------------------------------------------------------------------- */
function getTonightMatches() {
    const st = document.getElementById('tonight-status').value;
    const dur = document.getElementById('tonight-duration').value;
    const mode = document.getElementById('tonight-mode').value;
    const plat = document.getElementById('tonight-platform').value;
    return userShows.filter((s) => {
        if (st === 'both' && s.status !== 'En cours' && s.status !== 'À voir') return false;
        if (st !== 'both' && s.status !== st) return false;
        if (mode !== 'all' && (s.viewingMode || 'Solo') !== mode) return false;
        if (plat !== 'all' && (s.platform || 'Autre') !== plat) return false;
        const epLen = getCurrentEpisodeRuntime(s) || 45;
        const rem = Math.max(5, epLen - (s.currentMinute || 0));
        if (dur === '35' && rem > 35) return false;
        if (dur === '55' && rem > 55) return false;
        if (dur === '60' && rem < 60) return false;
        return true;
    });
}

function renderTonightModal(rollRandom = false) {
    const matches = getTonightMatches();
    document.getElementById('tonight-count').textContent = matches.length + ' série(s) compatible(s)';
    const pickBox = document.getElementById('tonight-pick-box');
    const listEl = document.getElementById('tonight-matches-list');

    if (matches.length === 0) {
        tonightPickedId = null;
        pickBox.classList.add('hidden');
        listEl.innerHTML = '<div class="card-sub text-center text-xs text-muted">Aucune série ne correspond à ces filtres.</div>';
        return;
    }

    if (rollRandom) {
        const pool = matches.length > 1 ? matches.filter((m) => m.id !== tonightPickedId) : matches;
        tonightPickedId = pool[Math.floor(Math.random() * pool.length)].id;
    } else if (!matches.some((m) => m.id === tonightPickedId)) {
        tonightPickedId = null;
    }

    const picked = tonightPickedId ? matches.find((m) => m.id === tonightPickedId) : null;
    if (picked) {
        const code = 'S' + String(picked.currentSeason || 1).padStart(2, '0') + ' • E' + String(picked.currentEpisode || 1).padStart(2, '0');
        const run = getCurrentEpisodeRuntime(picked) || 45;
        const minLeft = Math.max(1, run - (picked.currentMinute || 0));
        pickBox.classList.remove('hidden');
        pickBox.innerHTML = '<div class="tonight-pick space-y-2.5">' +
            '<span class="badge badge-amber">Notre choix pour ce soir</span>' +
            '<div class="flex items-center gap-3">' +
                '<img src="' + picked.poster + '" alt="' + escapeHtml(picked.title) + '" class="poster-md">' +
                '<div class="flex-1 min-w-0">' +
                    '<h4 class="text-base font-extrabold text-white truncate">' + escapeHtml(picked.title) + '</h4>' +
                    '<p class="text-xs font-bold text-accent">' + code + '</p>' +
                    '<p class="text-xs text-muted">' + escapeHtml(picked.platform || 'Autre') + ' • ~' + minLeft + ' min restantes</p>' +
                '</div>' +
            '</div>' +
            '<div class="grid-2">' +
                '<button type="button" onclick="renderTonightModal(true)" class="btn-secondary btn-sm w-full">' + svgIcon('dice', 'ic-xs') + ' Autre idée</button>' +
                '<button type="button" onclick="hideModal(\'tonight-modal\'); openDetailModal(\'' + picked.id + '\')" class="btn-cinema btn-primary btn-sm w-full">Ouvrir</button>' +
            '</div>' +
        '</div>';
    } else {
        pickBox.classList.add('hidden');
    }

    listEl.innerHTML = matches.map((s) => {
        const run = getCurrentEpisodeRuntime(s) || 45;
        const minLeft = Math.max(1, run - (s.currentMinute || 0));
        return '<div onclick="hideModal(\'tonight-modal\'); openDetailModal(\'' + s.id + '\')" class="card-sub flex items-center gap-3" style="cursor:pointer;">' +
            '<img src="' + s.poster + '" alt="' + escapeHtml(s.title) + '" class="poster-sm" style="width:36px;height:52px;">' +
            '<div class="flex-1 min-w-0">' +
                '<h4 class="text-xs font-bold text-white truncate">' + escapeHtml(s.title) + '</h4>' +
                '<p class="text-2xs text-muted">' + escapeHtml(s.platform || 'Autre') + ' • ' + escapeHtml(s.viewingMode || 'Solo') + '</p>' +
            '</div>' +
            '<span class="badge badge-neutral">~' + minLeft + ' min</span>' +
        '</div>';
    }).join('');
}

/* --------------------------------------------------------------------------
   Mon bilan séries (Wrapped annuel + Graphique + Export PNG) (v5)
   -------------------------------------------------------------------------- */
function computeWrappedStats(yearFilter) {
    const entries = yearFilter === 'all'
        ? userHistory
        : userHistory.filter((e) => new Date(e.ts).getFullYear() === Number(yearFilter));

    const months = new Array(12).fill(0);
    const genreCounts = new Map();
    const platCounts = new Map();
    let totalMins = 0;

    for (const e of entries) {
        const m = new Date(e.ts).getMonth();
        if (m >= 0 && m < 12) months[m]++;
        totalMins += (e.minutes || 42);
        for (const g of (e.genres || [])) genreCounts.set(g, (genreCounts.get(g) || 0) + 1);
        const p = e.platform || 'Autre';
        platCounts.set(p, (platCounts.get(p) || 0) + 1);
    }

    // Repli utile si l'utilisateur vient de migrer depuis v4 et n'a pas encore d'historique daté
    let epsTotal = entries.length;
    if (epsTotal === 0 && yearFilter === 'all') {
        for (const s of userShows) {
            const st = getShowWatchedStats(s);
            epsTotal += st.watchedEps;
            totalMins += st.watchedMinutes;
            for (const g of (s.genres || [])) genreCounts.set(g, (genreCounts.get(g) || 0) + st.watchedEps);
            const p = s.platform || 'Autre';
            platCounts.set(p, (platCounts.get(p) || 0) + st.watchedEps);
        }
    }

    let showsDone = 0, rewatches = 0;
    for (const s of userShows) {
        rewatches += (parseInt(s.rewatchCount, 10) || 0);
        if (yearFilter === 'all') {
            if (s.status === 'Terminée') showsDone++;
        } else {
            const hit = (s.completedDates || []).some((ts) => new Date(ts).getFullYear() === Number(yearFilter));
            if (hit) showsDone++;
        }
    }

    const topGenres = Array.from(genreCounts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([g, c]) => ({ name: translateGenre(g), count: c }));
    const topPlatforms = Array.from(platCounts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([p, c]) => ({ name: p, count: c }));
    const topRated = userShows.filter((s) => s.userRating > 0).sort((a, b) => b.userRating - a.userRating).slice(0, 3);

    return { epsTotal, totalMins, showsDone, rewatches, months, topGenres, topPlatforms, topRated, hasDated: entries.length > 0 };
}

function renderWrappedModal() {
    const sel = document.getElementById('wrapped-year-select');
    const curYear = new Date().getFullYear();
    const years = new Set([curYear]);
    userHistory.forEach((e) => years.add(new Date(e.ts).getFullYear()));
    const prevVal = sel.value || String(curYear);
    const sortedYears = Array.from(years).sort((a, b) => b - a);
    sel.innerHTML = sortedYears.map((y) => '<option value="' + y + '">' + y + '</option>').join('') + '<option value="all">Tout</option>';
    if (prevVal === 'all' || years.has(Number(prevVal))) sel.value = prevVal;

    const chosen = sel.value;
    const st = computeWrappedStats(chosen);
    const maxMonth = Math.max(1, ...st.months);

    const chartHtml = '<div class="card-sub space-y-2">' +
        '<h4 class="text-xs font-bold text-white">Épisodes vus par mois</h4>' +
        '<div class="bar-chart">' + st.months.map((cnt, i) => {
            const pct = cnt > 0 ? Math.max(12, Math.round((cnt / maxMonth) * 100)) : 5;
            return '<div class="bar-col" title="' + MONTHS_FR[i] + ' : ' + cnt + ' ép.">' +
                '<div class="bar-track"><div class="bar-fill ' + (cnt === 0 ? 'is-zero' : '') + '" style="height:' + pct + '%"></div></div>' +
                '<span class="bar-label">' + MONTHS_FR[i][0] + '</span>' +
            '</div>';
        }).join('') + '</div>' +
        (!st.hasDated ? '<p class="text-2xs text-dim">Les dates seront enregistrées automatiquement à chaque épisode validé dans la v5.</p>' : '') +
    '</div>';

    const topGenresHtml = st.topGenres.length
        ? '<div class="card-sub space-y-1.5"><h4 class="text-xs font-bold text-white">Top genres</h4>' +
            st.topGenres.map((g, i) => '<div class="flex justify-between text-xs"><span class="text-soft">' + (i + 1) + '. ' + escapeHtml(g.name) + '</span><span class="text-accent font-bold">' + g.count + ' ép.</span></div>').join('') +
        '</div>' : '';

    const topPlatHtml = st.topPlatforms.length
        ? '<div class="card-sub space-y-1.5"><h4 class="text-xs font-bold text-white">Top plateformes</h4>' +
            st.topPlatforms.map((p, i) => '<div class="flex justify-between text-xs"><span class="text-soft">' + (i + 1) + '. ' + escapeHtml(p.name) + '</span><span class="text-amber font-bold">' + p.count + ' ép.</span></div>').join('') +
        '</div>' : '';

    const topRatedHtml = st.topRated.length
        ? '<div class="card-sub space-y-1.5"><h4 class="text-xs font-bold text-white">Vos séries les mieux notées</h4>' +
            st.topRated.map((s) => '<div class="flex justify-between text-xs gap-2"><span class="text-soft truncate">' + escapeHtml(s.title) + '</span><span class="text-amber font-bold shrink-0">★ ' + s.userRating + '/5</span></div>').join('') +
        '</div>' : '';

    document.getElementById('wrapped-content').innerHTML =
        '<div class="grid-2">' +
            '<div class="card-sub text-center"><span class="text-xl font-extrabold text-white" style="display:block;">' + st.epsTotal + '</span><span class="text-2xs text-muted">Épisodes vus</span></div>' +
            '<div class="card-sub text-center"><span class="text-xl font-extrabold text-amber" style="display:block;">' + formatWatchTime(st.totalMins) + '</span><span class="text-2xs text-muted">Temps cumulé</span></div>' +
            '<div class="card-sub text-center"><span class="text-xl font-extrabold text-emerald" style="display:block;">' + st.showsDone + '</span><span class="text-2xs text-muted">Séries terminées</span></div>' +
            '<div class="card-sub text-center"><span class="text-xl font-extrabold text-sky" style="display:block;">' + st.rewatches + '</span><span class="text-2xs text-muted">Rewatches</span></div>' +
        '</div>' +
        chartHtml + topGenresHtml + topPlatHtml + topRatedHtml;
}

function exportWrappedPng() {
    const chosen = document.getElementById('wrapped-year-select').value || 'all';
    const st = computeWrappedStats(chosen);
    const canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 1000;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 800, 1000);
    grad.addColorStop(0, '#090B10');
    grad.addColorStop(0.5, '#161A26');
    grad.addColorStop(1, '#1E1B4B');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 800, 1000);

    ctx.fillStyle = '#818CF8';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('SUIVI SÉRIES • BILAN ' + (chosen === 'all' ? 'GLOBAL' : chosen), 60, 86);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 54px sans-serif';
    const userLabel = currentUser?.name || 'Cinéphile';
    ctx.fillText(userLabel, 60, 152);

    const drawCard = (x, y, label, val, color) => {
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fillRect(x, y, 325, 130);
        ctx.fillStyle = color;
        ctx.font = 'bold 46px sans-serif';
        ctx.fillText(val, x + 28, y + 68);
        ctx.fillStyle = '#A1A1AA';
        ctx.font = '22px sans-serif';
        ctx.fillText(label, x + 28, y + 106);
    };
    drawCard(60, 200, 'Épisodes vus', String(st.epsTotal), '#FFFFFF');
    drawCard(415, 200, 'Temps de visionnage', formatWatchTime(st.totalMins), '#FBBF24');
    drawCard(60, 355, 'Séries terminées', String(st.showsDone), '#34D399');
    drawCard(415, 355, 'Rewatches', String(st.rewatches), '#38BDF8');

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('Top genres', 60, 560);
    ctx.font = '26px sans-serif';
    ctx.fillStyle = '#D4D4D8';
    (st.topGenres.length ? st.topGenres : [{ name: '—', count: 0 }]).forEach((g, i) => {
        ctx.fillText((i + 1) + '. ' + g.name + (g.count ? ' (' + g.count + ' ép.)' : ''), 60, 610 + i * 42);
    });

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('Séries préférées', 60, 775);
    ctx.font = '26px sans-serif';
    ctx.fillStyle = '#FBBF24';
    (st.topRated.length ? st.topRated : [{ title: 'Aucune note enregistrée', userRating: '' }]).forEach((s, i) => {
        const txt = s.userRating ? (s.title + ' — ★ ' + s.userRating + '/5') : s.title;
        ctx.fillText(txt.slice(0, 38), 60, 825 + i * 42);
    });

    ctx.fillStyle = '#71717A';
    ctx.font = '18px sans-serif';
    ctx.fillText('© 2026 Suivi Séries v5 — Généré localement', 60, 950);

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = 'bilan-series-' + chosen + '.png';
    a.click();
    showToast('Carte bilan PNG téléchargée !', 'success');
}

/* --------------------------------------------------------------------------
   Transfert rapide sans serveur (Code compact / Lien #import=...) (v5)
   -------------------------------------------------------------------------- */
function buildTransferCode() {
    const compact = userShows.map((s) => ({
        t: s.title,
        st: s.status || 'En cours',
        s: s.currentSeason || 1,
        e: s.currentEpisode || 1,
        m: s.currentMinute || 0,
        p: s.platform || 'Autre',
        mo: s.viewingMode || 'Solo',
        r: s.userRating || 0,
        n: s.notes || '',
        tg: Array.isArray(s.tags) ? s.tags : [],
        rw: s.rewatchCount || 0,
        ar: s.averageRuntime || null,
        id: s.tvmazeId || null,
        g: Array.isArray(s.genres) ? s.genres.slice(0, 3) : []
    }));
    return encodeUtf8Base64(JSON.stringify({ v: 5, d: compact }));
}

function parseTransferCode(code) {
    const clean = String(code || '').trim().replace(/^.*#import=/, '');
    if (!clean) throw new Error('Code vide');
    const parsed = JSON.parse(decodeUtf8Base64(clean));
    if (!parsed || !Array.isArray(parsed.d)) throw new Error('Format invalide');
    return parsed.d.filter((x) => x && x.t).map((x, idx) => ({
        id: 'show_' + Date.now() + '_' + idx,
        tvmazeId: x.id ? String(x.id) : undefined,
        source: x.id ? 'tvmaze' : undefined,
        title: x.t,
        poster: getFallbackPoster(x.t),
        banner: getFallbackPoster(x.t),
        network: x.p || 'Série TV',
        platform: x.p || 'Autre',
        viewingMode: x.mo || 'Solo',
        status: x.st || 'En cours',
        currentSeason: x.s || 1,
        currentEpisode: x.e || 1,
        currentMinute: x.m || 0,
        userRating: x.r || 0,
        notes: x.n || '',
        tags: Array.isArray(x.tg) ? x.tg : [],
        rewatchCount: x.rw || 0,
        completedDates: [],
        averageRuntime: x.ar || null,
        genres: Array.isArray(x.g) ? x.g : [],
        totalSeasons: x.s || 1,
        totalEpisodes: 0,
        episodesBySeason: {},
        updatedAt: Date.now()
    }));
}

async function importNormalizedShowsWithPrompt(list, sourceLabel) {
    const existing = getLocalShows(currentUser.uid);
    if (existing.length > 0) {
        const choice = await askConfirmation(
            'Importer ' + list.length + ' série(s)',
            sourceLabel + ' : fusionner avec vos ' + existing.length + ' série(s) ou tout remplacer ?',
            { okLabel: 'Remplacer', altLabel: 'Fusionner' }
        );
        if (choice === false) return false;
        if (choice === 'alt') {
            const keys = new Set(existing.map((x) => (x.title || '').toLowerCase()));
            const added = list.filter((x) => !keys.has((x.title || '').toLowerCase()));
            if (saveLocalShows(currentUser.uid, existing.concat(added))) {
                refreshLocalState();
                showToast(added.length + ' nouvelle(s) série(s) fusionnée(s) !', 'success');
                return true;
            }
            return false;
        }
    }
    if (saveLocalShows(currentUser.uid, list)) {
        refreshLocalState();
        showToast(list.length + ' série(s) importée(s) !', 'success');
        return true;
    }
    return false;
}

function openTransferModal() {
    document.getElementById('transfer-export-code').value = buildTransferCode();
    document.getElementById('transfer-import-code').value = '';
    showModal('transfer-modal');
}

async function checkIncomingImportHash() {
    if (!window.location.hash.startsWith('#import=')) return;
    const raw = window.location.hash.slice('#import='.length);
    try {
        history.replaceState(null, '', window.location.pathname + window.location.search);
    } catch {}
    try {
        const list = parseTransferCode(raw);
        if (list.length > 0) await importNormalizedShowsWithPrompt(list, 'Lien de transfert');
    } catch {
        showToast('Lien de transfert invalide.', 'error');
    }
}

/* --------------------------------------------------------------------------
   Rappel "Précédemment", Saisons, Tags, Rattrapage & Fiche Détail
   -------------------------------------------------------------------------- */
function syncRecapButtonsUI(show) {
    const epBtn = document.getElementById('recap-tab-ep');
    const sBtn = document.getElementById('recap-tab-season');
    const canSeason = (show ? (show.currentSeason || 1) : 1) > 1;
    sBtn.classList.toggle('hidden', !canSeason);
    if (!canSeason && activeRecapMode === 'season') activeRecapMode = 'episode';
    epBtn.className = 'recap-tab' + (activeRecapMode === 'episode' ? ' btn-cinema' : '');
    sBtn.className = 'recap-tab' + (activeRecapMode === 'season' ? ' btn-cinema' : '') + (canSeason ? '' : ' hidden');
}

window.switchRecapMode = (mode) => {
    const show = userShows.find((s) => s.id === selectedShowId);
    if (mode === 'season' && show && (show.currentSeason || 1) <= 1) return;
    activeRecapMode = mode;
    if (show) renderPreviouslyRecap(show);
};

function renderPreviouslyRecap(show) {
    syncRecapButtonsUI(show);
    const headingEl = document.getElementById('detail-recap-heading');
    const textEl = document.getElementById('detail-recap-text');
    const curS = show.currentSeason || 1, curE = show.currentEpisode || 1;
    if (curS === 1 && curE <= 1 && show.status !== 'À jour' && show.status !== 'Terminée') {
        headingEl.textContent = 'Début de la série (S01 • E01)';
        textEl.textContent = 'Vous êtes au tout premier épisode. Dès que vous avancerez, le résumé précédent apparaîtra ici.';
        return;
    }
    let targetEp = null, label = '';
    if (activeRecapMode === 'season' && curS > 1) {
        const prev = show.episodesBySeason?.[String(curS - 1)];
        if (Array.isArray(prev) && prev.length) {
            targetEp = prev[prev.length - 1];
            label = 'Fin Saison ' + (curS - 1) + ' — Ép. ' + targetEp.number + ' : ' + targetEp.name;
        } else label = 'Saison ' + (curS - 1) + ' terminée';
    } else if (show.status === 'À jour' || show.status === 'Terminée') {
        const eps = show.episodesBySeason?.[String(curS)] || [];
        targetEp = eps[eps.length - 1] || null;
        label = 'Dernier épisode vu' + (targetEp ? (' — S' + String(curS).padStart(2, '0') + 'E' + String(targetEp.number).padStart(2, '0')) : '');
    } else if (curE > 1) {
        targetEp = (show.episodesBySeason?.[String(curS)] || []).find((e) => e.number === curE - 1);
        label = 'S' + String(curS).padStart(2, '0') + ' • E' + String(curE - 1).padStart(2, '0') + (targetEp?.name ? ' — ' + targetEp.name : '');
    } else if (curS > 1) {
        const prev = show.episodesBySeason?.[String(curS - 1)] || [];
        targetEp = prev[prev.length - 1];
        label = 'S' + String(curS - 1).padStart(2, '0') + ' • E' + String(targetEp?.number || 1).padStart(2, '0');
    }
    headingEl.textContent = label;
    const raw = targetEp?.summary || '';
    if (!raw) {
        textEl.textContent = show.notes ? 'Mémo : "' + show.notes + '"' : 'Résumé non renseigné pour cet épisode.';
        return;
    }
    textEl.textContent = raw;
    if (show.source !== 'tmdb') {
        translateTextToFrench(raw).then((fr) => {
            if (fr && document.getElementById('detail-recap-heading').textContent === label) textEl.textContent = fr;
        });
    }
}

function renderCatchupBox(show) {
    const box = document.getElementById('detail-catchup-box');
    const rem = getShowRemainingStats(show);
    if (show.status === 'Terminée' || show.status === 'À jour' || rem.totalEpsLeft <= 0) {
        box.classList.add('hidden');
        return;
    }
    box.classList.remove('hidden');
    const paceSel = document.getElementById('detail-pace-select');
    const pace = Math.max(0.2, parseFloat(paceSel.value) || 1);
    const days = Math.max(1, Math.ceil(rem.seasonEpsLeft / pace));
    const eta = new Date();
    eta.setDate(eta.getDate() + days);

    document.getElementById('detail-catchup-season').textContent =
        rem.seasonEpsLeft + ' ép. restant(s) dans la saison (' + formatWatchTime(rem.seasonMinsLeft) + ') — Fin estimée : ' + formatFullDateFR(eta);
    document.getElementById('detail-catchup-total').textContent =
        'Reste sur toute la série : ' + rem.totalEpsLeft + ' ép. (' + formatWatchTime(rem.totalMinsLeft) + ')';
}

function renderDetailTags(show) {
    const tags = Array.isArray(show.tags) ? show.tags : [];
    document.getElementById('detail-tags-list').innerHTML = tags.length
        ? tags.map((t) =>
            '<span class="tag-chip">' + escapeHtml(t) +
            '<button type="button" aria-label="Retirer ' + escapeHtml(t) + '" onclick="removeTagFromSelected(\'' + escapeHtml(t).replace(/'/g, "\\'") + '\')" style="color:inherit;display:inline-flex;">' + svgIcon('x', 'ic-xs') + '</button></span>'
        ).join('')
        : '<span class="text-2xs text-dim">Aucun tag pour cette série.</span>';

    const suggestions = DEFAULT_TAG_SUGGESTIONS.filter((t) => !tags.includes(t));
    document.getElementById('detail-tags-suggestions').innerHTML = suggestions.map((t) =>
        '<button type="button" onclick="addTagToSelected(\'' + escapeHtml(t).replace(/'/g, "\\'") + '\')" class="tag-chip tag-chip-suggest">+ ' + escapeHtml(t) + '</button>'
    ).join('');
}

window.addTagToSelected = (rawTag) => {
    if (!selectedShowId) return;
    const tag = String(rawTag || '').trim().slice(0, 24);
    if (!tag) return;
    const s = userShows.find((x) => x.id === selectedShowId);
    if (!s) return;
    const tags = Array.isArray(s.tags) ? [...s.tags] : [];
    if (!tags.includes(tag)) {
        tags.push(tag);
        modifyUserShow(s.id, { tags, updatedAt: Date.now() });
    }
};

window.removeTagFromSelected = (tag) => {
    if (!selectedShowId) return;
    const s = userShows.find((x) => x.id === selectedShowId);
    if (!s) return;
    const tags = (Array.isArray(s.tags) ? s.tags : []).filter((t) => t !== tag);
    modifyUserShow(s.id, { tags, updatedAt: Date.now() });
};

function renderSeasonPillsAndEpisodes(show) {
    const pills = document.getElementById('detail-season-pills');
    const list = document.getElementById('detail-episodes-checklist');
    const curS = show.currentSeason || 1, curE = show.currentEpisode || 1;
    const keys = Object.keys(show.episodesBySeason || {}).map(Number).sort((a, b) => a - b);
    const seasons = keys.length > 0 ? keys : Array.from({ length: Math.max(curS + 2, 5) }, (_, i) => i + 1);
    if (!seasons.includes(viewedDetailSeason)) viewedDetailSeason = seasons[0] || 1;

    pills.innerHTML = seasons.map((s) =>
        '<button type="button" onclick="selectDetailSeason(' + s + ')" class="pill-btn ' + (s === viewedDetailSeason ? 'btn-cinema' : 'glass-pill') + '">Saison ' + s + '</button>'
    ).join('');

    let eps = show.episodesBySeason?.[String(viewedDetailSeason)];
    if (!Array.isArray(eps) || !eps.length) {
        eps = Array.from({ length: Math.max(curE + 5, 10) }, (_, i) => ({ number: i + 1, name: 'Épisode ' + (i + 1) }));
    }

    list.innerHTML = eps.map((ep) => {
        const isWatched = show.status === 'Terminée' || (show.status === 'À jour' && viewedDetailSeason <= curS) || viewedDetailSeason < curS || (viewedDetailSeason === curS && ep.number < curE);
        const isNext = show.status !== 'Terminée' && show.status !== 'À jour' && viewedDetailSeason === curS && ep.number === curE;
        const upcoming = ep.airdate && isFutureDate(ep.airdate);
        const today = ep.airdate && isTodayDate(ep.airdate);
        const meta = [];
        if (ep.runtime) meta.push(ep.runtime + ' min');
        if (today) meta.push("Sort aujourd'hui");
        else if (upcoming) meta.push('À venir • ' + formatAirDateFR(ep.airdate));
        return '<div onclick="setResumePoint(' + viewedDetailSeason + ', ' + ep.number + ')" class="ep-row ' + (isNext ? 'is-next' : (isWatched ? 'is-watched' : '')) + '">' +
            '<div class="flex items-center gap-2.5 min-w-0">' +
                '<span class="ep-num ' + (isWatched ? 'is-watched' : (isNext ? 'btn-cinema' : (upcoming || today ? 'is-upcoming' : ''))) + '">' + (isWatched ? '✓' : ep.number) + '</span>' +
                '<div class="min-w-0">' +
                    '<span class="text-xs font-semibold text-white truncate" style="display:block;">E' + String(ep.number).padStart(2, '0') + ' • ' + escapeHtml(ep.name) + '</span>' +
                    (meta.length ? '<span class="text-2xs ' + (upcoming || today ? 'text-sky' : 'text-dim') + '">' + meta.join(' • ') + '</span>' : '') +
                '</div>' +
            '</div>' +
            '<span class="text-2xs font-bold text-accent shrink-0">' + (isNext ? 'En cours' : 'Reprendre') + '</span>' +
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
        btn.classList.toggle('is-active', (parseInt(btn.dataset.star, 10) || 0) <= val);
    });
}

function populateDetailModal(s, resetSeason = false) {
    if (resetSeason) viewedDetailSeason = s.currentSeason || 1;
    document.getElementById('detail-banner').src = s.banner || s.poster;
    document.getElementById('detail-poster').src = s.poster;
    document.getElementById('detail-network').textContent = s.network || 'Série TV';

    const airStatusEl = document.getElementById('detail-air-status');
    if (s.showStatus === 'Running') { airStatusEl.textContent = 'En diffusion'; airStatusEl.className = 'badge badge-sky'; }
    else if (s.showStatus === 'Ended') { airStatusEl.textContent = 'Terminée (TV)'; airStatusEl.className = 'badge badge-neutral'; }
    else airStatusEl.className = 'badge hidden';

    const rwBadge = document.getElementById('detail-rewatch-badge');
    if (s.rewatchCount > 0) {
        rwBadge.textContent = '↻ Visionnage #' + (s.rewatchCount + 1);
        rwBadge.classList.remove('hidden');
    } else rwBadge.classList.add('hidden');

    document.getElementById('detail-title').textContent = s.title;
    document.getElementById('detail-meta').textContent = (s.totalSeasons || 1) + ' saison(s)' + (s.totalEpisodes ? ' • ' + s.totalEpisodes + ' ép.' : '');

    const curS = s.currentSeason || 1, curE = s.currentEpisode || 1;
    const epObj = getCurrentEpisodeObject(s);
    document.getElementById('detail-current-ep-code').textContent = 'S' + String(curS).padStart(2, '0') + ' • E' + String(curE).padStart(2, '0');
    document.getElementById('detail-current-ep-title').textContent = epObj?.name || ('Épisode ' + curE);

    const nextAirEl = document.getElementById('detail-next-airdate');
    if (epObj?.airdate && isTodayDate(epObj.airdate)) { nextAirEl.textContent = "Sort aujourd'hui"; nextAirEl.classList.remove('hidden'); }
    else if (epObj?.airdate && isFutureDate(epObj.airdate)) { nextAirEl.textContent = 'Sort le ' + formatAirDateFR(epObj.airdate); nextAirEl.classList.remove('hidden'); }
    else nextAirEl.classList.add('hidden');

    const pct = getShowProgressPercent(s);
    document.getElementById('detail-progress-pct').textContent = pct + '%';
    document.getElementById('detail-progress-bar').style.width = pct + '%';

    document.getElementById('detail-rewatch-btn').classList.toggle('hidden', s.status !== 'Terminée');

    const minSec = document.getElementById('detail-minute-section');
    if (s.status === 'Terminée' || s.status === 'À jour') {
        minSec.classList.add('hidden');
    } else {
        minSec.classList.remove('hidden');
        const curMin = Math.max(0, Math.round(Number(s.currentMinute) || 0));
        const run = getCurrentEpisodeRuntime(s);
        const slider = document.getElementById('detail-minute-slider');
        const input = document.getElementById('detail-minute-input');
        slider.max = Math.max(run || 60, curMin, 60);
        slider.value = curMin;
        if (document.activeElement !== input) input.value = curMin;
        document.getElementById('detail-minute-badge').textContent = curMin > 0 ? ('⏸ ' + formatMinuteLabel(curMin, run)) : 'Début (0 min)';
        document.getElementById('detail-minute-reset').classList.toggle('hidden', curMin === 0);
    }

    renderCatchupBox(s);
    renderRatingStars(s.userRating || 0);
    renderDetailTags(s);
    document.getElementById('detail-status').value = s.status || 'En cours';
    document.getElementById('detail-platform').value = s.platform || 'Autre';
    document.getElementById('detail-mode').value = s.viewingMode || 'Solo';
    if (document.activeElement !== document.getElementById('detail-notes')) {
        document.getElementById('detail-notes').value = s.notes || '';
    }
    document.getElementById('detail-refresh-eps-btn').classList.toggle('hidden', !s.tvmazeId);

    renderPreviouslyRecap(s);
    renderSeasonPillsAndEpisodes(s);

    if (s.summary) {
        document.getElementById('detail-summary-box').classList.remove('hidden');
        document.getElementById('detail-summary').textContent = s.summary;
    } else document.getElementById('detail-summary-box').classList.add('hidden');
}

window.openDetailModal = async (id) => {
    const s = userShows.find((x) => x.id === id);
    if (!s) return;
    selectedShowId = id;
    viewedDetailSeason = s.currentSeason || 1;
    activeRecapMode = 'episode';
    populateDetailModal(s, true);
    showModal('detail-modal');
    if (s.tvmazeId && (!s.episodesBySeason || !Object.keys(s.episodesBySeason).length)) {
        const loader = document.getElementById('detail-episodes-loading');
        loader.classList.remove('hidden');
        try {
            const fetched = await fetchShowMetaFromTVMaze(s.tvmazeId);
            if (fetched && Object.keys(fetched.episodesBySeason).length) {
                modifyUserShow(s.id, {
                    episodesBySeason: fetched.episodesBySeason,
                    totalEpisodes: fetched.totalEpisodes,
                    totalSeasons: fetched.totalSeasons,
                    averageRuntime: fetched.averageRuntime,
                    showStatus: fetched.showStatus
                });
            }
        } catch {} finally { loader.classList.add('hidden'); }
    }
};

function closeDetailModal() {
    selectedShowId = null;
    hideModal('detail-modal');
}

/* --------------------------------------------------------------------------
   Modale rapide "Minute d'arrêt"
   -------------------------------------------------------------------------- */
function syncMinuteModalUI(rawVal, { updateInput = true } = {}) {
    const val = Math.max(0, Math.min(600, Math.round(Number(rawVal) || 0)));
    const slider = document.getElementById('minute-modal-slider');
    const input = document.getElementById('minute-modal-input');
    slider.max = Math.max(minuteModalRuntime || 60, val, 60);
    slider.value = val;
    if (updateInput) input.value = val;
    document.getElementById('minute-modal-display').textContent = val > 0 ? formatMinuteLabel(val, minuteModalRuntime) : 'Début (0 min)';
    return val;
}

window.openMinuteModal = (id) => {
    const show = userShows.find((x) => x.id === id);
    if (!show) return;
    minuteModalShowId = id;
    minuteModalRuntime = getCurrentEpisodeRuntime(show);
    document.getElementById('minute-modal-subtitle').textContent = show.title + ' • S' + String(show.currentSeason || 1).padStart(2, '0') + ' • E' + String(show.currentEpisode || 1).padStart(2, '0');
    syncMinuteModalUI(show.currentMinute || 0);
    showModal('minute-modal');
};

function closeMinuteModal() {
    minuteModalShowId = null;
    hideModal('minute-modal');
}

/* --------------------------------------------------------------------------
   Onglet "Pour vous"
   -------------------------------------------------------------------------- */
function computeFavoriteGenres() {
    const scores = new Map();
    for (const s of userShows) {
        const w = (s.userRating >= 4 ? 3 : (s.status === 'Terminée' || s.status === 'En cours' ? 2 : 1));
        for (const g of (s.genres || [])) if (g) scores.set(g, (scores.get(g) || 0) + w);
    }
    return Array.from(scores.entries()).sort((a, b) => b[1] - a[1]).map(([genre, score]) => ({ genre, score }));
}

function renderDiscoverGenresBar(favs) {
    const genres = favs.length ? favs.slice(0, 7).map((g) => g.genre) : ['Drama', 'Science-Fiction', 'Thriller', 'Comedy', 'Crime', 'Fantasy'];
    const items = [{ key: 'all', label: 'Mes goûts' }].concat(genres.map((g) => ({ key: g, label: translateGenre(g) })));
    document.getElementById('discover-genres-bar').innerHTML = items.map((it) =>
        '<button type="button" onclick="selectDiscoverGenre(\'' + escapeHtml(it.key) + '\')" class="pill-btn ' + (activeDiscoverGenre === it.key ? 'btn-cinema' : 'glass-pill') + '">' + escapeHtml(it.label) + '</button>'
    ).join('');
}

window.selectDiscoverGenre = (g) => { activeDiscoverGenre = g; renderDiscoverCards(); };
window.toggleRecCard = (key) => {
    if (expandedRecIds.has(key)) expandedRecIds.delete(key); else expandedRecIds.add(key);
    renderDiscoverCards();
};

const normalizeFallbackRec = (s) => ({
    source: 'tvmaze', id: s.id, name: s.name, genres: s.genres || [],
    rating: s.rating?.average || null, poster: s.image?.medium || getFallbackPoster(s.name),
    summary: stripHtml(s.summary), alreadyFr: true
});

async function fetchDiscoverCandidates(forceRefresh) {
    const cacheKey = getTmdbKey() ? 'tmdb_' + discoverPage : 'tvmaze_' + discoverPage;
    if (!forceRefresh && discoverCandidatesCache.has(cacheKey)) return discoverCandidatesCache.get(cacheKey);
    const tmdbKey = getTmdbKey();
    if (tmdbKey) {
        const seed = userShows.find((s) => s.tmdbId);
        try {
            const url = seed
                ? 'https://api.themoviedb.org/3/tv/' + seed.tmdbId + '/recommendations?api_key=' + encodeURIComponent(tmdbKey) + '&language=fr-FR&page=' + ((discoverPage % 3) + 1)
                : 'https://api.themoviedb.org/3/tv/popular?api_key=' + encodeURIComponent(tmdbKey) + '&language=fr-FR&page=' + ((discoverPage % 5) + 1);
            const res = await fetchWithTimeout(url, 6500);
            if (res.ok) {
                const data = await res.json();
                const norm = (data.results || []).map((r) => ({
                    source: 'tmdb', id: r.id, name: r.name || r.original_name || 'Série', genres: [],
                    rating: r.vote_average ? Number(r.vote_average.toFixed(1)) : null,
                    poster: r.poster_path ? 'https://image.tmdb.org/t/p/w342' + r.poster_path : getFallbackPoster(r.name),
                    summary: r.overview || '', alreadyFr: true
                }));
                discoverCandidatesCache.set(cacheKey, norm);
                return norm;
            }
        } catch {}
    }
    try {
        const res = await fetchWithTimeout('https://api.tvmaze.com/shows?page=' + discoverPage, 6500);
        if (res.ok) {
            const data = await res.json();
            const norm = (data || []).filter((s) => s && s.image?.medium && (s.rating?.average || 0) >= 7.0).map((s) => ({
                source: 'tvmaze', id: s.id, name: s.name, genres: s.genres || [],
                rating: s.rating?.average || null, poster: s.image.medium, summary: stripHtml(s.summary), alreadyFr: false
            }));
            const merged = norm.length ? norm : FALLBACK_CATALOG.map(normalizeFallbackRec);
            discoverCandidatesCache.set(cacheKey, merged);
            return merged;
        }
    } catch {}
    const fb = FALLBACK_CATALOG.map(normalizeFallbackRec);
    discoverCandidatesCache.set(cacheKey, fb);
    return fb;
}

function renderDiscoverCards() {
    const favs = computeFavoriteGenres();
    renderDiscoverGenresBar(favs);
    const favMap = new Map(favs.map((f) => [f.genre, f.score]));
    let pool = currentDiscoverPool.filter((s) => !showAlreadyInLibrary(s.id, s.name, s.source));
    if (activeDiscoverGenre !== 'all') pool = pool.filter((s) => (s.genres || []).includes(activeDiscoverGenre));
    const scored = pool.map((s) => {
        let affinity = 0; const matched = [];
        for (const g of (s.genres || [])) {
            if (favMap.has(g)) { affinity += favMap.get(g); matched.push(translateGenre(g)); }
        }
        return { ...s, matched, totalScore: (affinity * 2) + (s.rating || 0) };
    }).sort((a, b) => b.totalScore - a.totalScore).slice(0, 12);

    const listEl = document.getElementById('discover-list');
    if (!scored.length) {
        listEl.innerHTML = '<div class="glass-card card-pad text-center text-xs text-muted">Aucune nouvelle suggestion pour ce genre. Essayez « Actualiser » !</div>';
        return;
    }
    listEl.innerHTML = scored.map((s) => {
        const key = s.source + '_' + s.id;
        const isOpen = expandedRecIds.has(key);
        const reason = s.matched.length ? ('Car vous aimez : ' + s.matched.slice(0, 2).join(', ')) : ((s.genres || []).slice(0, 3).map(translateGenre).join(' • ') || 'Suggestion populaire');
        const onclickImport = s.source === 'tmdb' ? 'importTMDBShow(' + s.id + ', this)' : 'importTVMazeShow(' + s.id + ', this)';
        if (isOpen && !s.alreadyFr && s.summary) {
            translateTextToFrench(s.summary).then((fr) => {
                const el = document.getElementById('rec-summary-' + key);
                if (el && fr) el.textContent = fr;
                s.summary = fr; s.alreadyFr = true;
            });
        }
        return '<div onclick="toggleRecCard(\'' + key + '\')" class="glass-card card-pad-sm space-y-2" style="cursor:pointer;">' +
            '<div class="flex gap-3 items-start">' +
                '<img src="' + s.poster + '" alt="' + escapeHtml(s.name) + '" class="poster-lg">' +
                '<div class="flex-1 min-w-0">' +
                    '<div class="flex items-start justify-between gap-2">' +
                        '<h4 class="text-sm font-extrabold text-white truncate">' + escapeHtml(s.name) + '</h4>' +
                        (s.rating ? '<span class="text-2xs font-bold text-amber shrink-0">★ ' + s.rating + '</span>' : '') +
                    '</div>' +
                    '<p class="text-xs font-semibold text-amber line-clamp-2 mt-1">' + escapeHtml(reason) + '</p>' +
                    '<div class="flex items-center justify-between gap-2 mt-2">' +
                        '<span class="text-2xs text-dim">' + (isOpen ? 'Masquer' : 'Voir le pitch') + '</span>' +
                        '<button type="button" data-import-btn="' + key + '" onclick="event.stopPropagation(); ' + onclickImport + '" class="btn-cinema btn-primary btn-xs">+ Ajouter</button>' +
                    '</div>' +
                '</div>' +
            '</div>' +
            (isOpen ? '<p id="rec-summary-' + key + '" class="text-xs text-soft divider-top">' + escapeHtml(s.summary || 'Aucun résumé disponible.') + '</p>' : '') +
        '</div>';
    }).join('');
}

window.loadPersonalizedRecommendations = async (forceRefresh = false) => {
    if (isDiscoverLoading) return;
    isDiscoverLoading = true;
    const statusEl = document.getElementById('discover-status');
    if (forceRefresh) { discoverPage = (discoverPage + 1) % 8; statusEl.textContent = 'Recherche de nouvelles suggestions...'; statusEl.classList.remove('hidden'); }
    else if (!currentDiscoverPool.length) { statusEl.textContent = 'Chargement des suggestions...'; statusEl.classList.remove('hidden'); }
    try {
        currentDiscoverPool = await fetchDiscoverCandidates(forceRefresh);
        renderDiscoverCards();
    } finally { statusEl.classList.add('hidden'); isDiscoverLoading = false; }
};

/* --------------------------------------------------------------------------
   Navigation par onglets
   -------------------------------------------------------------------------- */
window.switchTab = (tab) => {
    ['watching', 'library', 'discover', 'add', 'profile'].forEach((v) => {
        document.getElementById('view-' + v).classList.toggle('hidden', v !== tab);
        const nav = document.getElementById('nav-' + v);
        if (nav) nav.classList.toggle('active', v === tab);
    });
    if (tab === 'discover') loadPersonalizedRecommendations(false);
};

/* --------------------------------------------------------------------------
   Initialisation & câblage des événements
   -------------------------------------------------------------------------- */
function bindEvents() {
    // Pace saved
    const savedPace = safeGetStorage(PACE_STORAGE_KEY, '1');
    if (savedPace) document.getElementById('detail-pace-select').value = savedPace;
    document.getElementById('detail-pace-select').onchange = (e) => {
        safeSetStorage(PACE_STORAGE_KEY, e.target.value);
        const s = userShows.find((x) => x.id === selectedShowId);
        if (s) renderCatchupBox(s);
    };

    // Outils rapides v5
    document.getElementById('open-calendar-btn').onclick = () => { renderCalendarModal(); showModal('calendar-modal'); };
    document.getElementById('close-calendar-btn').onclick = () => hideModal('calendar-modal');
    document.getElementById('calendar-refresh-btn').onclick = refreshRunningShowsFromTVMaze;
    document.getElementById('calendar-export-ics-btn').onclick = exportCalendarIcs;

    document.getElementById('open-tonight-btn').onclick = () => { renderTonightModal(false); showModal('tonight-modal'); };
    document.getElementById('close-tonight-btn').onclick = () => hideModal('tonight-modal');
    ['tonight-status', 'tonight-duration', 'tonight-mode', 'tonight-platform'].forEach((id) => {
        document.getElementById(id).onchange = () => renderTonightModal(false);
    });
    document.getElementById('tonight-roll-btn').onclick = () => renderTonightModal(true);

    document.getElementById('open-wrapped-btn').onclick = () => { renderWrappedModal(); showModal('wrapped-modal'); };
    document.getElementById('close-wrapped-btn').onclick = () => hideModal('wrapped-modal');
    document.getElementById('wrapped-year-select').onchange = renderWrappedModal;
    document.getElementById('wrapped-export-png-btn').onclick = exportWrappedPng;

    // Transfert rapide v5
    document.getElementById('open-transfer-btn').onclick = openTransferModal;
    document.getElementById('close-transfer-btn').onclick = () => hideModal('transfer-modal');
    document.getElementById('transfer-copy-code-btn').onclick = async () => {
        const code = document.getElementById('transfer-export-code').value;
        try { await navigator.clipboard?.writeText(code); showToast('Code de transfert copié !', 'success'); }
        catch { showToast('Sélectionnez le code pour le copier.', 'info'); }
    };
    document.getElementById('transfer-copy-link-btn').onclick = async () => {
        const code = document.getElementById('transfer-export-code').value;
        if (code.length > 6000) {
            return showToast('Liste trop grande pour un lien court — utilisez le code ou l’export JSON.', 'info', { duration: 4000 });
        }
        const link = window.location.href.split('#')[0] + '#import=' + code;
        try { await navigator.clipboard?.writeText(link); showToast('Lien de transfert copié !', 'success'); }
        catch { showToast('Copie impossible.', 'error'); }
    };
    document.getElementById('transfer-import-btn').onclick = async () => {
        try {
            const list = parseTransferCode(document.getElementById('transfer-import-code').value);
            hideModal('transfer-modal');
            await importNormalizedShowsWithPrompt(list, 'Code de transfert');
        } catch {
            showToast('Code de transfert invalide.', 'error');
        }
    };

    // Profils locaux
    document.getElementById('profile-form').onsubmit = (e) => {
        e.preventDefault();
        const name = document.getElementById('profile-name-input').value.trim();
        if (name.length < 2) return;
        const user = { uid: safeSlugId(name), name, email: '', isAnonymous: false };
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

    // Export / Import JSON
    document.getElementById('export-data-btn').onclick = () => {
        const blob = new Blob([JSON.stringify(userShows, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = 'suivi-series-v5.json'; a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast('Sauvegarde JSON exportée !', 'success');
    };
    document.getElementById('import-data-input').onchange = (e) => {
        const f = e.target.files[0]; e.target.value = '';
        if (!f) return;
        const r = new FileReader();
        r.onload = async (ev) => {
            try {
                const data = JSON.parse(ev.target.result);
                if (!Array.isArray(data) || !data.every((it) => it && typeof it === 'object' && it.title)) {
                    return showToast('Fichier JSON invalide.', 'error');
                }
                const norm = data.map((x, idx) => ({ ...x, id: x.id || ('show_' + Date.now() + '_' + idx), tags: Array.isArray(x.tags) ? x.tags : [], rewatchCount: x.rewatchCount || 0, completedDates: Array.isArray(x.completedDates) ? x.completedDates : [] }));
                await importNormalizedShowsWithPrompt(norm, 'Fichier JSON');
            } catch { showToast('Impossible de lire ce fichier JSON.', 'error'); }
        };
        r.readAsText(f);
    };

    // TMDB optionnel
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
    document.getElementById('library-search-input').oninput = (e) => { librarySearchQuery = e.target.value.trim(); renderAllViews(); };
    document.getElementById('library-sort').onchange = (e) => { librarySortMode = e.target.value; renderAllViews(); };
    document.getElementById('library-tag-filter').onchange = (e) => { libraryTagFilter = e.target.value; renderAllViews(); };
    document.getElementById('library-platform-filter').onchange = (e) => { libraryPlatformFilter = e.target.value; renderAllViews(); };
    document.getElementById('library-mode-filter').onchange = (e) => { libraryModeFilter = e.target.value; renderAllViews(); };
    document.querySelectorAll('#library-filters .filter-pill').forEach((btn) => {
        btn.onclick = () => {
            activeLibraryFilter = btn.dataset.filter;
            document.querySelectorAll('#library-filters .filter-pill').forEach((b) => { b.className = 'filter-pill pill-btn glass-pill'; });
            btn.className = 'filter-pill pill-btn btn-cinema';
            renderAllViews();
        };
    });

    // Ajouter : modes, recherche & affiche manuelle
    let searchTimer = null;
    const searchInput = document.getElementById('tvmaze-search-input');
    const clearBtn = document.getElementById('clear-search-btn');
    const searchStatus = document.getElementById('search-status');
    document.getElementById('mode-auto-btn').onclick = () => {
        document.getElementById('mode-auto-btn').className = 'segmented-btn btn-cinema';
        document.getElementById('mode-manual-btn').className = 'segmented-btn';
        document.getElementById('add-auto-section').classList.remove('hidden');
        document.getElementById('add-manual-section').classList.add('hidden');
    };
    document.getElementById('mode-manual-btn').onclick = () => {
        document.getElementById('mode-manual-btn').className = 'segmented-btn btn-cinema';
        document.getElementById('mode-auto-btn').className = 'segmented-btn';
        document.getElementById('add-manual-section').classList.remove('hidden');
        document.getElementById('add-auto-section').classList.add('hidden');
    };
    clearBtn.onclick = () => {
        searchInput.value = ''; clearBtn.classList.add('hidden');
        document.getElementById('search-results').innerHTML = '';
        searchStatus.classList.remove('hidden');
        searchStatus.innerHTML = '<p class="font-semibold text-soft text-sm">Recherche instantanée</p><p>Importez automatiquement affiche, saisons, épisodes, durées, dates de sortie et résumés.</p>';
    };
    searchInput.oninput = (e) => {
        const q = e.target.value.trim();
        clearBtn.classList.toggle('hidden', !q);
        clearTimeout(searchTimer);
        if (q.length < 2) { document.getElementById('search-results').innerHTML = ''; searchStatus.classList.remove('hidden'); return; }
        searchStatus.classList.remove('hidden');
        searchStatus.innerHTML = '<p class="text-accent font-semibold">Recherche en cours...</p>';
        searchTimer = setTimeout(async () => {
            try {
                const results = getTmdbKey() ? await searchShowsFromTMDB(q) : await searchShowsFromTVMaze(q);
                if (!results.length) { document.getElementById('search-results').innerHTML = ''; searchStatus.innerHTML = '<p>Aucun résultat pour « ' + escapeHtml(q) + ' ».</p>'; return; }
                searchStatus.classList.add('hidden');
                renderSearchResults(results);
                results.forEach(async (item) => {
                    if (item.alreadyFr || !item.summary) return;
                    const fr = await translateTextToFrench(item.summary);
                    const el = document.getElementById('search-summary-' + item.source + '-' + item.id);
                    if (el && fr) el.textContent = fr;
                });
            } catch {
                const local = FALLBACK_CATALOG.filter((s) => s.name.toLowerCase().includes(q.toLowerCase())).map((s) => ({
                    source: 'tvmaze', id: s.id, name: s.name, poster: s.image?.medium || getFallbackPoster(s.name),
                    summary: stripHtml(s.summary), network: s.network?.name || s.webChannel?.name || '', rating: s.rating?.average || null, alreadyFr: true
                }));
                if (local.length) { searchStatus.classList.add('hidden'); renderSearchResults(local); }
                else { document.getElementById('search-results').innerHTML = ''; searchStatus.innerHTML = "<p>Hors ligne. Utilisez l'ajout manuel.</p>"; }
            }
        }, 350);
    };

    document.getElementById('manual-poster-input').onchange = async (e) => {
        const f = e.target.files[0]; if (!f) return;
        try {
            manualCustomPoster = await resizeImageToDataUrl(f);
            document.getElementById('manual-poster-label').textContent = 'Image chargée : ' + f.name.slice(0, 18);
            showToast('Affiche prête !', 'success');
        } catch { showToast('Image invalide.', 'error'); }
    };

    document.getElementById('manual-add-form').onsubmit = (e) => {
        e.preventDefault();
        const title = document.getElementById('manual-title').value.trim();
        if (!title) return;
        const s = Math.max(1, parseInt(document.getElementById('manual-season').value, 10) || 1);
        const ep = Math.max(1, parseInt(document.getElementById('manual-episode').value, 10) || 1);
        const runRaw = parseInt(document.getElementById('manual-runtime').value, 10);
        const poster = manualCustomPoster || getFallbackPoster(title);
        const platform = document.getElementById('manual-platform').value;
        createUserShow({
            title, poster, banner: poster, network: platform, platform, genres: [], userRating: 0,
            averageRuntime: (!isNaN(runRaw) && runRaw > 0) ? runRaw : null, showStatus: '',
            status: 'En cours', viewingMode: document.getElementById('manual-mode').value,
            currentSeason: s, currentEpisode: ep, currentMinute: 0, totalSeasons: s, totalEpisodes: 0,
            episodesBySeason: {}, notes: document.getElementById('manual-notes').value.trim(),
            tags: [], rewatchCount: 0, completedDates: [], updatedAt: Date.now()
        });
        manualCustomPoster = '';
        document.getElementById('manual-poster-label').textContent = 'Choisir une image locale';
        e.target.reset();
        showToast('"' + title + '" ajoutée !', 'success');
        switchTab('watching');
    };

    // Pour vous
    document.getElementById('discover-refresh-btn').onclick = () => loadPersonalizedRecommendations(true);

    // Fiche détail
    document.getElementById('close-detail-btn').onclick = closeDetailModal;
    document.getElementById('save-close-detail-btn').onclick = closeDetailModal;
    document.getElementById('detail-next-ep-btn').onclick = () => { if (selectedShowId) advanceNextEpisode(selectedShowId); };
    document.getElementById('detail-rewatch-btn').onclick = startRewatch;
    document.getElementById('detail-mark-season-btn').onclick = markCurrentViewedSeasonWatched;
    document.getElementById('detail-poster-input').onchange = async (e) => {
        const f = e.target.files[0]; e.target.value = '';
        if (!f || !selectedShowId) return;
        try {
            const url = await resizeImageToDataUrl(f);
            modifyUserShow(selectedShowId, { poster: url, banner: url, updatedAt: Date.now() });
            showToast('Affiche personnalisée enregistrée !', 'success');
        } catch { showToast('Impossible de charger cette image.', 'error'); }
    };
    document.getElementById('detail-tag-add-btn').onclick = () => {
        const inp = document.getElementById('detail-tag-input');
        addTagToSelected(inp.value);
        inp.value = '';
    };
    document.getElementById('detail-tag-input').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); addTagToSelected(e.target.value); e.target.value = ''; }
    });
    document.getElementById('detail-refresh-eps-btn').onclick = async () => {
        if (!selectedShowId) return;
        const s = userShows.find((x) => x.id === selectedShowId);
        if (!s || !s.tvmazeId) return;
        const loader = document.getElementById('detail-episodes-loading');
        loader.classList.remove('hidden');
        try {
            const fetched = await fetchShowMetaFromTVMaze(s.tvmazeId);
            if (fetched && Object.keys(fetched.episodesBySeason).length) {
                modifyUserShow(s.id, {
                    episodesBySeason: fetched.episodesBySeason, totalEpisodes: fetched.totalEpisodes,
                    totalSeasons: fetched.totalSeasons, averageRuntime: fetched.averageRuntime, showStatus: fetched.showStatus
                });
                showToast('Épisodes et dates mis à jour !', 'success');
            }
        } catch { showToast('Impossible de joindre TVMaze.', 'error'); }
        finally { loader.classList.add('hidden'); }
    };
    document.getElementById('delete-show-btn').onclick = async () => {
        if (selectedShowId && await askConfirmation('Supprimer', 'Retirer cette série de votre vidéothèque ?', { okLabel: 'Supprimer' })) {
            const id = selectedShowId; closeDetailModal(); removeUserShow(id); showToast('Série supprimée', 'info');
        }
    };
    document.getElementById('detail-status').onchange = (e) => {
        if (!selectedShowId) return;
        const s = userShows.find((x) => x.id === selectedShowId);
        const fields = { status: e.target.value, updatedAt: Date.now() };
        if (e.target.value === 'Terminée' || e.target.value === 'À jour') fields.currentMinute = 0;
        if (e.target.value === 'Terminée' && s) {
            fields.completedDates = [...(Array.isArray(s.completedDates) ? s.completedDates : []), Date.now()];
        }
        modifyUserShow(selectedShowId, fields);
    };
    document.getElementById('detail-platform').onchange = (e) => { if (selectedShowId) modifyUserShow(selectedShowId, { platform: e.target.value, updatedAt: Date.now() }); };
    document.getElementById('detail-mode').onchange = (e) => { if (selectedShowId) modifyUserShow(selectedShowId, { viewingMode: e.target.value, updatedAt: Date.now() }); };
    document.getElementById('detail-notes').oninput = (e) => {
        const val = e.target.value, id = selectedShowId;
        clearTimeout(detailNotesTimer);
        if (id) detailNotesTimer = setTimeout(() => modifyUserShow(id, { notes: val, updatedAt: Date.now() }), 400);
    };
    document.querySelectorAll('#detail-rating-stars [data-star]').forEach((btn) => {
        btn.onclick = () => {
            if (!selectedShowId) return;
            const s = userShows.find((x) => x.id === selectedShowId);
            if (!s) return;
            const star = parseInt(btn.dataset.star, 10) || 0;
            modifyUserShow(selectedShowId, { userRating: s.userRating === star ? 0 : star, updatedAt: Date.now() });
        };
    });

    // Minute modal & inline detail minute
    document.getElementById('minute-modal-cancel-btn').onclick = closeMinuteModal;
    document.getElementById('minute-modal-reset-btn').onclick = () => syncMinuteModalUI(0);
    document.getElementById('minute-modal-slider').oninput = (e) => syncMinuteModalUI(e.target.value);
    document.getElementById('minute-modal-input').oninput = (e) => syncMinuteModalUI(e.target.value === '' ? 0 : e.target.value, { updateInput: false });
    document.querySelectorAll('#minute-modal [data-minute-delta]').forEach((btn) => {
        btn.onclick = () => syncMinuteModalUI((parseInt(document.getElementById('minute-modal-input').value, 10) || 0) + (parseInt(btn.dataset.minuteDelta, 10) || 0));
    });
    document.getElementById('minute-modal-save-btn').onclick = () => {
        if (!minuteModalShowId) return;
        const val = parseInt(document.getElementById('minute-modal-input').value, 10) || 0;
        const id = minuteModalShowId; closeMinuteModal(); updateEpisodeMinute(id, val, { showFeedback: true });
    };

    const dSlider = document.getElementById('detail-minute-slider');
    const dInput = document.getElementById('detail-minute-input');
    dSlider.oninput = (e) => {
        const show = userShows.find((x) => x.id === selectedShowId);
        const run = getCurrentEpisodeRuntime(show);
        const val = Math.max(0, Math.min(600, Math.round(Number(e.target.value) || 0)));
        dInput.value = val;
        document.getElementById('detail-minute-badge').textContent = val > 0 ? ('⏸ ' + formatMinuteLabel(val, run)) : 'Début (0 min)';
        document.getElementById('detail-minute-reset').classList.toggle('hidden', val === 0);
    };
    dSlider.onchange = (e) => { if (selectedShowId) updateEpisodeMinute(selectedShowId, e.target.value); };
    dInput.oninput = (e) => {
        clearTimeout(detailMinuteTimer);
        if (e.target.value === '' || !selectedShowId) return;
        detailMinuteTimer = setTimeout(() => { if (selectedShowId && dInput.value !== '') updateEpisodeMinute(selectedShowId, dInput.value); }, 350);
    };
    dInput.onchange = (e) => { clearTimeout(detailMinuteTimer); if (selectedShowId) updateEpisodeMinute(selectedShowId, e.target.value); };
    document.getElementById('detail-minute-reset').onclick = () => { if (selectedShowId) updateEpisodeMinute(selectedShowId, 0); };
    document.querySelectorAll('#detail-minute-section [data-detail-minute-delta]').forEach((btn) => {
        btn.onclick = () => {
            const show = userShows.find((x) => x.id === selectedShowId);
            if (!show) return;
            updateEpisodeMinute(selectedShowId, Math.max(0, Math.round(Number(show.currentMinute) || 0)) + (parseInt(btn.dataset.detailMinuteDelta, 10) || 0));
        };
    });

    // Rank up, install guide, legal & backdrops
    document.getElementById('rankup-close-btn').onclick = () => hideModal('rankup-modal');
    document.getElementById('ok-install-guide-btn').onclick = () => hideModal('install-guide-modal');
    document.getElementById('close-legal-x-btn').onclick = () => hideModal('legal-modal');
    document.getElementById('ok-legal-btn').onclick = () => hideModal('legal-modal');

    const backdropClosers = [
        ['confirm-modal', () => { if (activeConfirmResolver.fn) activeConfirmResolver.fn(false); }],
        ['rankup-modal', () => hideModal('rankup-modal')],
        ['install-guide-modal', () => hideModal('install-guide-modal')],
        ['legal-modal', () => hideModal('legal-modal')],
        ['calendar-modal', () => hideModal('calendar-modal')],
        ['tonight-modal', () => hideModal('tonight-modal')],
        ['wrapped-modal', () => hideModal('wrapped-modal')],
        ['transfer-modal', () => hideModal('transfer-modal')],
        ['minute-modal', closeMinuteModal],
        ['detail-modal', closeDetailModal]
    ];
    backdropClosers.forEach(([id, fn]) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('click', (e) => { if (e.target === el) fn(); });
    });

    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        for (const [id, fn] of backdropClosers) {
            const el = document.getElementById(id);
            if (el && !el.classList.contains('hidden')) { fn(); return; }
        }
    });

    // Installation PWA & partage
    let deferredPrompt = window.__deferredInstallPrompt || null;
    window.addEventListener('pwa-install-ready', () => {
        deferredPrompt = window.__deferredInstallPrompt;
        document.getElementById('install-app-subtitle').textContent = 'Prêt à installer directement en 1 clic !';
    });
    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault(); deferredPrompt = e;
        document.getElementById('install-app-subtitle').textContent = 'Prêt à installer directement en 1 clic !';
    });
    document.getElementById('install-home-btn').onclick = async () => {
        const p = deferredPrompt || window.__deferredInstallPrompt;
        if (p) { p.prompt(); await p.userChoice; deferredPrompt = null; }
        else {
            document.getElementById('install-guide-steps').innerHTML =
                '<p><strong>Android / Chrome :</strong> appuyez sur <strong>⋮</strong> en haut à droite puis sur <strong>« Installer l\'application »</strong>.</p>' +
                '<p><strong>iPhone / Safari :</strong> appuyez sur <strong>Partager</strong> puis sur <strong>« Sur l\'écran d\'accueil »</strong>.</p>';
            showModal('install-guide-modal');
        }
    };
    const copyCurrentUrl = async () => {
        try { await navigator.clipboard?.writeText(window.location.href); showToast('Lien copié !', 'success'); }
        catch { showToast('Copie impossible : ' + window.location.href, 'info', { duration: 4000 }); }
    };
    document.getElementById('share-app-btn').onclick = async () => {
        if (navigator.share) { try { await navigator.share({ title: 'Suivi Séries v5', url: window.location.href }); } catch {} }
        else await copyCurrentUrl();
    };
    document.getElementById('copy-link-btn').onclick = copyCurrentUrl;
}

window.addEventListener('DOMContentLoaded', () => {
    applyAccentTheme(safeGetStorage(THEME_STORAGE_KEY, 'indigo') || 'indigo');
    bindEvents();
    let savedUser = null;
    try { const raw = safeGetStorage(LOCAL_SESSION_KEY, null); savedUser = raw ? JSON.parse(raw) : null; } catch {}
    applyAuthenticatedUserUI(savedUser);
});
