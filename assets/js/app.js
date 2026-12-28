/* ==========================================================================
   INGENIERÍA DE SISTEMAS — UNIOR (Plan 2017)
   Client Application Logic
   ========================================================================== */

'use strict';

const STORAGE_KEYS = {
    theme: 'unior_theme',
    favorites: 'unior_favorites',
    studied: 'unior_studied_topics',
    approved: 'unior_approved_courses',
    lastVisited: 'unior_last_visited',
    flashcardsMastered: 'unior_flashcards_mastered',
    notePrefix: 'unior_note_'
};

const EXAM_PRACTICE_RX = /examen|parcial|practica|práctica|final|laboratorio|\blab\b|proyecto|ejerc|guia|guía/i;

const AREA_META = {
    software: { label: 'Software & Programación', short: 'Software', icon: 'code-2' },
    redes: { label: 'Redes & Hardware', short: 'Redes', icon: 'network' },
    matematicas: { label: 'Matemáticas & Ciencias', short: 'Matemáticas', icon: 'sigma' },
    gestion: { label: 'Gestión & Sistemas', short: 'Gestión', icon: 'briefcase' },
    ia_datos: { label: 'IA & Tecnologías', short: 'IA & Datos', icon: 'cpu' },
    idiomas: { label: 'Idiomas & Metodología', short: 'Idiomas', icon: 'globe' }
};

const AREA_ORDER = ['gestion', 'matematicas', 'software', 'ia_datos', 'redes', 'idiomas'];
const RING_CIRCUMFERENCE = 226.19; // 2 * Math.PI * 36

const AppState = {
    courses: [],
    courseMap: new Map(),
    theme: 'dark',
    activeMainView: 'cards', // 'cards' | 'matrix' | 'library' | 'table'
    libraryCategory: 'all',
    selectedSemester: 0,     // 0 = all
    selectedArea: 'all',     // 'all' | area key
    onlyFavorites: false,
    onlyWithFiles: false,
    onlyExamsPractices: false,
    searchQuery: '',
    sortOrder: 'sem_asc',
    matrixSelectedCode: null,
    matrixSimMode: false,
    currentCourseCode: null,
    activeDetailTab: 'notes', // 'notes' | 'files' | 'notepad' | 'graph'
    activeTopicNum: 0,        // 0 = temario overview, >=1 = unit
    largeReaderText: false,
    focusMode: false,
    favorites: new Set(),
    studiedTopics: new Set(), // entries like "ADM-100:1"
    approvedCourses: new Set(), // entries like "ADM-100"
    flashcardsMastered: new Set(), // entries like "ADM-100:1:0"
    fcDeck: [],
    fcTopicFilter: 0,         // 0 = all topics
    fcIndex: 0,
    fcFlipped: false,
    lastVisited: null,        // { code, topicNum }
    spotlightResults: [],     // { type: 'course'|'topic', code, topicNum, title, meta, snippet, area }
    spotlightIndex: 0,
    deferredInstallPrompt: null,
    isIOS: false,
    clearNoteConfirmTimer: null,
    clearNoteArmed: false
};

/* ==========================================================================
   INITIALIZATION
   ========================================================================== */
document.addEventListener('DOMContentLoaded', () => {
    AppState.courses = Array.isArray(window.COURSES_DATA)
        ? window.COURSES_DATA
        : (typeof COURSES_DATA !== 'undefined' && Array.isArray(COURSES_DATA) ? COURSES_DATA : []);

    AppState.courseMap.clear();
    AppState.courses.forEach(course => AppState.courseMap.set(course.code, course));

    loadPersistedState();
    applyTheme(AppState.theme);

    populateHeroMetrics();
    renderHeroAreasBreakdown();
    updateHeroProgress();
    renderResumeAndShortcuts();
    renderSemesterChips();
    renderAreaChips();
    refreshActiveDashboardView();

    bindGlobalShortcuts();
    initPWAFeatures();
    refreshIcons();
    handleInitialHash();
});

function loadPersistedState() {
    try {
        const savedTheme = localStorage.getItem(STORAGE_KEYS.theme);
        if (savedTheme === 'light' || savedTheme === 'dark') {
            AppState.theme = savedTheme;
        } else {
            AppState.theme = 'dark';
        }

        const rawFavs = localStorage.getItem(STORAGE_KEYS.favorites);
        if (rawFavs) {
            const parsed = JSON.parse(rawFavs);
            if (Array.isArray(parsed)) AppState.favorites = new Set(parsed);
        }

        const rawStudied = localStorage.getItem(STORAGE_KEYS.studied);
        if (rawStudied) {
            const parsed = JSON.parse(rawStudied);
            if (Array.isArray(parsed)) AppState.studiedTopics = new Set(parsed);
        }

        const rawApproved = localStorage.getItem(STORAGE_KEYS.approved);
        if (rawApproved) {
            const parsed = JSON.parse(rawApproved);
            if (Array.isArray(parsed)) AppState.approvedCourses = new Set(parsed);
        }

        const rawFc = localStorage.getItem(STORAGE_KEYS.flashcardsMastered);
        if (rawFc) {
            const parsed = JSON.parse(rawFc);
            if (Array.isArray(parsed)) AppState.flashcardsMastered = new Set(parsed);
        }

        const rawLast = localStorage.getItem(STORAGE_KEYS.lastVisited);
        if (rawLast) {
            const parsed = JSON.parse(rawLast);
            if (parsed && typeof parsed.code === 'string' && AppState.courseMap.has(parsed.code)) {
                AppState.lastVisited = {
                    code: parsed.code,
                    topicNum: Number(parsed.topicNum) || 0
                };
            }
        }
    } catch (_) {
        // Ignore storage errors gracefully
    }
}

function saveFavorites() {
    try {
        localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify([...AppState.favorites]));
    } catch (_) {}
}

function saveStudiedTopics() {
    try {
        localStorage.setItem(STORAGE_KEYS.studied, JSON.stringify([...AppState.studiedTopics]));
    } catch (_) {}
}

function saveLastVisited(code, topicNum) {
    AppState.lastVisited = { code, topicNum: Number(topicNum) || 0 };
    try {
        localStorage.setItem(STORAGE_KEYS.lastVisited, JSON.stringify(AppState.lastVisited));
    } catch (_) {}
}

function saveApprovedCourses() {
    try {
        localStorage.setItem(STORAGE_KEYS.approved, JSON.stringify([...AppState.approvedCourses]));
    } catch (_) {}
}

function saveFlashcardsMastered() {
    try {
        localStorage.setItem(STORAGE_KEYS.flashcardsMastered, JSON.stringify([...AppState.flashcardsMastered]));
    } catch (_) {}
}

function courseHasExamsOrPractices(course) {
    return (course.existing_files || []).some(f => EXAM_PRACTICE_RX.test(f))
        || (course.existing_dirs || []).some(d => EXAM_PRACTICE_RX.test(d));
}

function isCourseAvailable(course) {
    if (AppState.approvedCourses.has(course.code)) return false;
    const prereqs = course.prereq_codes || [];
    return prereqs.every(code => AppState.approvedCourses.has(code));
}

function getApprovedSummary() {
    const total = AppState.courses.length;
    const approved = AppState.approvedCourses.size;
    const available = AppState.courses.filter(c => isCourseAvailable(c)).length;
    return { total, approved, available };
}

function renderResumeAndShortcuts() {
    const favCountEl = document.getElementById('quickFavCount');
    if (favCountEl) {
        const n = AppState.favorites.size;
        favCountEl.textContent = n === 1 ? '1 materia' : `${n} materias`;
    }

    const examsCountEl = document.getElementById('quickExamsCount');
    if (examsCountEl) {
        const n = AppState.courses.filter(courseHasExamsOrPractices).length;
        examsCountEl.textContent = `${n} materias con material`;
    }

    const approvedCountEl = document.getElementById('quickApprovedCount');
    if (approvedCountEl) {
        const { approved, total } = getApprovedSummary();
        approvedCountEl.textContent = `${approved} / ${total} aprobadas`;
    }

    const slot = document.getElementById('resumeReadingSlot');
    if (!slot) return;

    const last = AppState.lastVisited;
    const course = last ? AppState.courseMap.get(last.code) : null;
    if (!course) {
        slot.style.display = 'none';
        slot.innerHTML = '';
        return;
    }

    const topic = last.topicNum > 0
        ? (course.temas || []).find(t => t.num === last.topicNum)
        : null;
    const meta = getAreaMeta(course.area);
    const subtitle = topic
        ? `Tema ${topic.num} · ${topic.title}`
        : `Temario de ${course.name}`;

    slot.style.display = 'flex';
    slot.innerHTML = `
        <div class="resume-card-left ${getAreaClass(course.area)}">
            <span class="resume-card-icon" aria-hidden="true">
                <i data-lucide="${escapeHtml(meta.icon)}"></i>
            </span>
            <div class="resume-card-text">
                <span class="resume-card-kicker">Continuar estudiando · <span class="mono-text">${escapeHtml(course.code)}</span></span>
                <strong class="resume-card-title">${escapeHtml(course.name)}</strong>
                <span class="resume-card-sub">${escapeHtml(subtitle)}</span>
            </div>
        </div>
        <button type="button" class="btn-resume" onclick="openCourseDetail('${escapeHtml(course.code)}', ${topic ? topic.num : 0})">
            <span>Retomar lectura</span>
            <i data-lucide="arrow-right" aria-hidden="true"></i>
        </button>
    `;
    refreshIcons();
}

function applyQuickExamsFilter() {
    AppState.selectedSemester = 0;
    AppState.selectedArea = 'all';
    AppState.onlyFavorites = false;
    AppState.onlyWithFiles = false;
    AppState.onlyExamsPractices = true;
    AppState.sortOrder = 'files_desc';

    document.getElementById('btnFilterFavs')?.classList.remove('active');
    document.getElementById('btnFilterFiles')?.classList.remove('active');
    document.getElementById('btnFilterExams')?.classList.add('active');
    const sortSel = document.getElementById('selectSortOrder');
    if (sortSel) sortSel.value = 'files_desc';

    switchMainView('cards');
    renderSemesterChips();
    renderAreaChips();
    refreshActiveDashboardView();
    scrollToCourses();
}

function applyQuickFavsFilter() {
    AppState.selectedSemester = 0;
    AppState.selectedArea = 'all';
    AppState.onlyWithFiles = false;
    AppState.onlyExamsPractices = false;
    AppState.onlyFavorites = true;

    document.getElementById('btnFilterFiles')?.classList.remove('active');
    document.getElementById('btnFilterExams')?.classList.remove('active');
    document.getElementById('btnFilterFavs')?.classList.add('active');

    switchMainView('cards');
    renderSemesterChips();
    renderAreaChips();
    refreshActiveDashboardView();
    scrollToCourses();
}

function handleInitialHash() {
    const hash = window.location.hash.replace('#', '').trim();
    if (hash && AppState.courseMap.has(hash)) {
        openCourseDetail(hash);
    }
}

/* ==========================================================================
   HELPERS
   ========================================================================== */
function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function safeUrl(raw) {
    if (!raw || typeof raw !== 'string') return '#';
    const trimmed = raw.trim();
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('./') || trimmed.startsWith('/')) {
        return trimmed;
    }
    return '#';
}

function getAreaMeta(areaKey) {
    return AREA_META[areaKey] || { label: 'General', short: 'General', icon: 'book-open' };
}

function getAreaClass(areaKey) {
    return AREA_META[areaKey] ? `area-${areaKey}` : 'area-gestion';
}

function getTopicKey(courseCode, topicNum) {
    return `${courseCode}:${topicNum}`;
}

function getCourseProgress(course) {
    const temas = Array.isArray(course.temas) ? course.temas : [];
    const total = temas.length;
    if (total === 0) return { done: 0, total: 0, pct: 0 };
    let done = 0;
    temas.forEach(t => {
        if (AppState.studiedTopics.has(getTopicKey(course.code, t.num))) done++;
    });
    return { done, total, pct: Math.round((done / total) * 100) };
}

function getTotalTopicsCount() {
    return AppState.courses.reduce((sum, c) => sum + (Array.isArray(c.temas) ? c.temas.length : 0), 0);
}

function getTotalFilesCount() {
    return AppState.courses.reduce((sum, c) => sum + (Array.isArray(c.existing_files) ? c.existing_files.length : 0), 0);
}

function estimateReadingMinutes(text) {
    const words = String(text || '').trim().split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.round(words / 180));
}

function buildResourceUrl(folderPath, fileName) {
    const base = String(folderPath || '').replace(/^\.\//, '').replace(/\/+$/, '');
    const full = fileName ? `${base}/${fileName}` : base;
    if (!full) return '#';
    return './' + full.split('/').map(seg => encodeURIComponent(seg)).join('/');
}

function refreshIcons() {
    if (typeof lucide !== 'undefined' && typeof lucide.createIcons === 'function') {
        lucide.createIcons();
    }
}

function showToast(message) {
    const shelf = document.getElementById('toastShelf');
    if (!shelf) return;
    const el = document.createElement('div');
    el.className = 'toast-msg';
    el.textContent = message;
    shelf.appendChild(el);
    setTimeout(() => {
        el.style.opacity = '0';
        el.style.transition = 'opacity 0.25s ease';
        setTimeout(() => el.remove(), 260);
    }, 2600);
}

function copyTextToClipboard(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(
            () => showToast(successMsg),
            () => fallbackCopy(text, successMsg)
        );
    } else {
        fallbackCopy(text, successMsg);
    }
}

function fallbackCopy(text, successMsg) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
        document.execCommand('copy');
        showToast(successMsg);
    } catch (_) {
        showToast('No se pudo copiar al portapapeles.');
    }
    ta.remove();
}

/* ==========================================================================
   THEME
   ========================================================================== */
function applyTheme(theme) {
    AppState.theme = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', AppState.theme);
    const iconEl = document.getElementById('themeIcon');
    if (iconEl) {
        iconEl.setAttribute('data-lucide', AppState.theme === 'dark' ? 'sun' : 'moon');
    }
    const metaTheme = document.querySelector && document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
        metaTheme.setAttribute('content', AppState.theme === 'dark' ? '#0D1016' : '#F6F7F9');
    }
    refreshIcons();
}

function toggleTheme() {
    const next = AppState.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    try {
        localStorage.setItem(STORAGE_KEYS.theme, next);
    } catch (_) {}
}

/* ==========================================================================
   HERO METRICS, PROGRESS RING & AREAS BREAKDOWN
   ========================================================================== */
function populateHeroMetrics() {
    const coursesEl = document.getElementById('metricCoursesCount');
    const topicsEl = document.getElementById('metricTopicsCount');
    const filesEl = document.getElementById('metricFilesCount');
    if (coursesEl) coursesEl.textContent = String(AppState.courses.length);
    if (topicsEl) topicsEl.textContent = String(getTotalTopicsCount());
    if (filesEl) filesEl.textContent = String(getTotalFilesCount());
}

function updateHeroProgress() {
    const total = getTotalTopicsCount();
    let studied = 0;
    AppState.courses.forEach(c => {
        (c.temas || []).forEach(t => {
            if (AppState.studiedTopics.has(getTopicKey(c.code, t.num))) studied++;
        });
    });

    const pct = total > 0 ? Math.round((studied / total) * 100) : 0;
    const ring = document.getElementById('heroProgressRing');
    const pctEl = document.getElementById('heroStudyPct');
    const detailEl = document.getElementById('heroStudyDetail');

    if (ring) {
        const offset = RING_CIRCUMFERENCE * (1 - pct / 100);
        ring.style.strokeDashoffset = String(offset.toFixed(2));
    }
    if (pctEl) pctEl.textContent = `${pct}%`;
    if (detailEl) detailEl.textContent = `${studied} de ${total} temas marcados como estudiados`;
}

function renderHeroAreasBreakdown() {
    const container = document.getElementById('heroAreasBreakdown');
    if (!container) return;

    const counts = {};
    AREA_ORDER.forEach(a => { counts[a] = 0; });
    AppState.courses.forEach(c => {
        if (counts[c.area] !== undefined) counts[c.area]++;
        else counts[c.area] = 1;
    });

    const maxCount = Math.max(1, ...Object.values(counts));

    container.innerHTML = AREA_ORDER.map(areaKey => {
        const meta = getAreaMeta(areaKey);
        const count = counts[areaKey] || 0;
        const pct = Math.round((count / maxCount) * 100);
        return `
            <button type="button" class="hero-area-row ${getAreaClass(areaKey)}" onclick="filterByAreaFromHero('${escapeHtml(areaKey)}')">
                <span class="hero-area-icon" aria-hidden="true">
                    <i data-lucide="${escapeHtml(meta.icon)}"></i>
                </span>
                <span class="hero-area-info">
                    <span class="hero-area-name">${escapeHtml(meta.label)}</span>
                    <span class="hero-area-track">
                        <span class="hero-area-fill" style="width: ${pct}%;"></span>
                    </span>
                </span>
                <span class="hero-area-count">${count}</span>
            </button>
        `;
    }).join('');
}

function filterByAreaFromHero(areaKey) {
    AppState.selectedArea = areaKey;
    AppState.selectedSemester = 0;
    showDashboardView();
    switchMainView('cards');
    renderSemesterChips();
    renderAreaChips();
    refreshActiveDashboardView();
    scrollToCourses();
}

function scrollToCourses() {
    const el = document.getElementById('coursesFilterSection');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ==========================================================================
   FILTER CHIPS & NAVIGATION
   ========================================================================== */
function renderSemesterChips() {
    const container = document.getElementById('semesterChipsContainer');
    if (!container) return;

    const buttons = [
        `<button type="button" role="tab" aria-selected="${AppState.selectedSemester === 0}" class="sem-tab ${AppState.selectedSemester === 0 ? 'active' : ''}" onclick="setSemesterFilter(0)">Todos</button>`
    ];
    for (let s = 1; s <= 9; s++) {
        buttons.push(
            `<button type="button" role="tab" aria-selected="${AppState.selectedSemester === s}" class="sem-tab ${AppState.selectedSemester === s ? 'active' : ''}" onclick="setSemesterFilter(${s})">${s}.º Sem</button>`
        );
    }
    container.innerHTML = buttons.join('');
}

function renderAreaChips() {
    const container = document.getElementById('areaChipsContainer');
    if (!container) return;

    const counts = {};
    AppState.courses.forEach(c => {
        counts[c.area] = (counts[c.area] || 0) + 1;
    });

    const html = [
        `<button type="button" class="area-filter-btn ${AppState.selectedArea === 'all' ? 'active' : ''}" onclick="setAreaFilter('all')">
            <i data-lucide="layers" aria-hidden="true"></i>
            <span>Todas las áreas</span>
            <span class="area-count-chip">${AppState.courses.length}</span>
        </button>`
    ];

    AREA_ORDER.forEach(areaKey => {
        const meta = getAreaMeta(areaKey);
        const count = counts[areaKey] || 0;
        html.push(`
            <button type="button" class="area-filter-btn ${getAreaClass(areaKey)} ${AppState.selectedArea === areaKey ? 'active' : ''}" onclick="setAreaFilter('${escapeHtml(areaKey)}')">
                <i data-lucide="${escapeHtml(meta.icon)}" aria-hidden="true"></i>
                <span>${escapeHtml(meta.short)}</span>
                <span class="area-count-chip">${count}</span>
            </button>
        `);
    });

    container.innerHTML = html.join('');
    refreshIcons();
}

function setSemesterFilter(sem) {
    AppState.selectedSemester = sem;
    renderSemesterChips();
    refreshActiveDashboardView();
}

function setAreaFilter(area) {
    AppState.selectedArea = area;
    renderAreaChips();
    refreshActiveDashboardView();
}

function handleSearchInput() {
    const input = document.getElementById('mainSearchInput');
    const clearBtn = document.getElementById('btnClearSearch');
    AppState.searchQuery = input ? input.value.trim() : '';
    if (clearBtn) clearBtn.classList.toggle('visible', AppState.searchQuery.length > 0);
    refreshActiveDashboardView();
}

function clearSearch() {
    const input = document.getElementById('mainSearchInput');
    if (input) input.value = '';
    AppState.searchQuery = '';
    const clearBtn = document.getElementById('btnClearSearch');
    if (clearBtn) clearBtn.classList.remove('visible');
    refreshActiveDashboardView();
}

function toggleFavsFilter() {
    AppState.onlyFavorites = !AppState.onlyFavorites;
    const btn = document.getElementById('btnFilterFavs');
    if (btn) btn.classList.toggle('active', AppState.onlyFavorites);
    refreshActiveDashboardView();
}

function toggleFilesFilter() {
    AppState.onlyWithFiles = !AppState.onlyWithFiles;
    const btn = document.getElementById('btnFilterFiles');
    if (btn) btn.classList.toggle('active', AppState.onlyWithFiles);
    refreshActiveDashboardView();
}

function toggleExamsFilter() {
    AppState.onlyExamsPractices = !AppState.onlyExamsPractices;
    const btn = document.getElementById('btnFilterExams');
    if (btn) btn.classList.toggle('active', AppState.onlyExamsPractices);
    refreshActiveDashboardView();
}

function resetAllFilters() {
    AppState.selectedSemester = 0;
    AppState.selectedArea = 'all';
    AppState.onlyFavorites = false;
    AppState.onlyWithFiles = false;
    AppState.onlyExamsPractices = false;
    AppState.searchQuery = '';
    AppState.sortOrder = 'sem_asc';

    const input = document.getElementById('mainSearchInput');
    if (input) input.value = '';
    const clearBtn = document.getElementById('btnClearSearch');
    if (clearBtn) clearBtn.classList.remove('visible');
    document.getElementById('btnFilterFavs')?.classList.remove('active');
    document.getElementById('btnFilterFiles')?.classList.remove('active');
    document.getElementById('btnFilterExams')?.classList.remove('active');
    const sortSel = document.getElementById('selectSortOrder');
    if (sortSel) sortSel.value = 'sem_asc';

    renderSemesterChips();
    renderAreaChips();
    refreshActiveDashboardView();
}

function getFilteredCourses() {
    const q = AppState.searchQuery.toLowerCase();
    const sortSelect = document.getElementById('selectSortOrder');
    if (sortSelect) AppState.sortOrder = sortSelect.value;

    const list = AppState.courses.filter(course => {
        if (AppState.selectedSemester !== 0 && course.sem_num !== AppState.selectedSemester) return false;
        if (AppState.selectedArea !== 'all' && course.area !== AppState.selectedArea) return false;
        if (AppState.onlyFavorites && !AppState.favorites.has(course.code)) return false;
        if (AppState.onlyWithFiles && (!course.existing_files || course.existing_files.length === 0)) return false;
        if (AppState.onlyExamsPractices && !courseHasExamsOrPractices(course)) return false;

        if (q) {
            const haystack = [
                course.code,
                course.name,
                course.area_name,
                course.description,
                course.prereq,
                ...(course.temas || []).map(t => `${t.title} ${t.content || ''}`)
            ].join(' ').toLowerCase();
            if (!haystack.includes(q)) return false;
        }
        return true;
    });

    list.sort((a, b) => {
        switch (AppState.sortOrder) {
            case 'sem_desc':
                return b.sem_num - a.sem_num || a.code.localeCompare(b.code);
            case 'name_asc':
                return a.name.localeCompare(b.name, 'es');
            case 'code_asc':
                return a.code.localeCompare(b.code);
            case 'files_desc': {
                const fa = (a.existing_files || []).length;
                const fb = (b.existing_files || []).length;
                return fb - fa || a.sem_num - b.sem_num || a.code.localeCompare(b.code);
            }
            case 'sem_asc':
            default:
                return a.sem_num - b.sem_num || a.code.localeCompare(b.code);
        }
    });

    return list;
}

/* ==========================================================================
   MAIN VIEWS (CARDS / MATRIX / TABLE)
   ========================================================================== */
function switchMainView(view) {
    AppState.activeMainView = view;
    showDashboardView();

    document.getElementById('btnViewCards')?.classList.toggle('active', view === 'cards');
    document.getElementById('btnViewMatrix')?.classList.toggle('active', view === 'matrix');
    document.getElementById('btnViewLibrary')?.classList.toggle('active', view === 'library');
    document.getElementById('btnViewTable')?.classList.toggle('active', view === 'table');

    const cardsEl = document.getElementById('viewContainerCards');
    const matrixEl = document.getElementById('viewContainerMatrix');
    const libraryEl = document.getElementById('viewContainerLibrary');
    const tableEl = document.getElementById('viewContainerTable');
    const filterEl = document.getElementById('coursesFilterSection');
    const statusRow = document.querySelector && document.querySelector('.status-counter-row');

    if (cardsEl) cardsEl.style.display = view === 'cards' ? 'grid' : 'none';
    if (matrixEl) matrixEl.style.display = view === 'matrix' ? 'flex' : 'none';
    if (libraryEl) libraryEl.style.display = view === 'library' ? 'flex' : 'none';
    if (tableEl) tableEl.style.display = view === 'table' ? 'block' : 'none';

    // Hide course filter panel when browsing the dedicated Biblioteca
    if (filterEl) filterEl.style.display = view === 'library' ? 'none' : '';
    if (statusRow) statusRow.style.display = view === 'library' ? 'none' : '';

    refreshActiveDashboardView();
}

function showDashboardView() {
    const hero = document.getElementById('heroShowcaseSection');
    const dash = document.getElementById('pane-dashboard');
    const detail = document.getElementById('pane-course-detail');

    if (hero) hero.style.display = '';
    if (dash) dash.style.display = '';
    if (detail) detail.classList.remove('active');
    AppState.currentCourseCode = null;
    updateHeroProgress();
    renderResumeAndShortcuts();
}

function refreshActiveDashboardView() {
    const filtered = getFilteredCourses();
    const countText = document.getElementById('resultsCountText');
    const resetBtn = document.getElementById('btnResetAllFilters');

    const hasActiveFilter = AppState.selectedSemester !== 0
        || AppState.selectedArea !== 'all'
        || AppState.onlyFavorites
        || AppState.onlyWithFiles
        || AppState.onlyExamsPractices
        || AppState.searchQuery.length > 0;

    if (countText) {
        countText.textContent = filtered.length === 1
            ? '1 asignatura encontrada'
            : `${filtered.length} asignaturas`;
    }
    if (resetBtn) resetBtn.style.display = hasActiveFilter ? 'inline-flex' : 'none';

    if (AppState.activeMainView === 'cards') {
        renderCardsView(filtered);
    } else if (AppState.activeMainView === 'matrix') {
        renderMatrixView(filtered);
    } else if (AppState.activeMainView === 'library') {
        renderLibraryView();
    } else if (AppState.activeMainView === 'table') {
        renderTableView(filtered);
    }
    refreshIcons();
}

/* ==========================================================================
   BIBLIOTECA CENTRAL DE DOCUMENTOS Y PRÁCTICAS
   ========================================================================== */
const LIBRARY_CATEGORIES = [
    { key: 'all', label: 'Todos' },
    { key: 'pdf', label: 'PDF' },
    { key: 'word', label: 'Word' },
    { key: 'exams', label: 'Exámenes y prácticas' },
    { key: 'slides', label: 'Presentaciones' },
    { key: 'code', label: 'Código y BD' },
    { key: 'media', label: 'Multimedia' }
];

function classifyLibraryFile(fileName) {
    const ext = fileName.includes('.') ? fileName.split('.').pop().toLowerCase() : '';
    const isExam = EXAM_PRACTICE_RX.test(fileName);
    let kind = 'other';
    let badge = ext ? ext.toUpperCase() : 'ARCHIVO';
    let icon = 'file';
    let tone = 'doc-tone-neutral';

    if (ext === 'pdf') {
        kind = 'pdf'; icon = 'file-text'; tone = 'doc-tone-pdf';
    } else if (['doc', 'docx', 'odt', 'txt', 'md'].includes(ext)) {
        kind = 'word'; icon = 'file-type'; tone = 'doc-tone-word';
    } else if (['ppt', 'pptx'].includes(ext)) {
        kind = 'slides'; icon = 'presentation'; tone = 'doc-tone-slides';
    } else if (['php', 'html', 'htm', 'js', 'css', 'bat', 'mwb', 'pkt', 'sql', 'bak'].includes(ext)) {
        kind = 'code'; icon = ext === 'mwb' ? 'database' : (ext === 'pkt' ? 'network' : 'file-code'); tone = 'doc-tone-code';
    } else if (['jpg', 'jpeg', 'png', 'mp4', 'ai', 'rar', 'zip'].includes(ext)) {
        kind = 'media'; icon = ext === 'mp4' ? 'video' : (['rar', 'zip'].includes(ext) ? 'file-archive' : 'image'); tone = 'doc-tone-media';
    } else if (['xls', 'xlsx', 'csv'].includes(ext)) {
        kind = 'word'; icon = 'file-spreadsheet'; tone = 'doc-tone-code';
    }

    return { ext, kind, isExam, badge, icon, tone };
}

function getAllLibraryDocuments() {
    const docs = [];
    AppState.courses.forEach(course => {
        (course.existing_files || []).forEach(file => {
            const info = classifyLibraryFile(file);
            const cleanTitle = file
                .replace(/\.[^.]+$/, '')
                .replace(/[_]+/g, ' ')
                .replace(/\s+/g, ' ')
                .trim();
            docs.push({
                file,
                title: cleanTitle || file,
                href: safeUrl(buildResourceUrl(course.folder_path, file)),
                code: course.code,
                courseName: course.name,
                sem_num: course.sem_num,
                area: course.area,
                ...info
            });
        });
    });
    return docs;
}

function setLibraryCategory(catKey) {
    AppState.libraryCategory = catKey;
    renderLibraryView();
    refreshIcons();
}

function renderLibraryView() {
    const tabsEl = document.getElementById('libraryCategoryTabs');
    const statsEl = document.getElementById('libraryStatsStrip');
    const countEl = document.getElementById('libraryCountText');
    const gridEl = document.getElementById('libraryCardsContainer');
    if (!gridEl) return;

    const allDocs = getAllLibraryDocuments();
    const q = (document.getElementById('librarySearchInput')?.value || '').trim().toLowerCase();
    const sem = Number(document.getElementById('librarySemesterSelect')?.value || 0);

    // Summary stats
    if (statsEl) {
        const pdfCount = allDocs.filter(d => d.kind === 'pdf').length;
        const wordCount = allDocs.filter(d => d.kind === 'word').length;
        const slideCount = allDocs.filter(d => d.kind === 'slides').length;
        const examCount = allDocs.filter(d => d.isExam).length;
        statsEl.innerHTML = `
            <span class="lib-stat-item"><strong>${allDocs.length}</strong> totales</span>
            <span class="lib-stat-item"><strong>${pdfCount}</strong> PDF</span>
            <span class="lib-stat-item"><strong>${wordCount}</strong> Word</span>
            <span class="lib-stat-item"><strong>${examCount}</strong> prácticas</span>
            <span class="lib-stat-item"><strong>${slideCount}</strong> slides</span>
        `;
    }

    // Category tabs
    if (tabsEl) {
        tabsEl.innerHTML = LIBRARY_CATEGORIES.map(cat => {
            const count = cat.key === 'all'
                ? allDocs.length
                : cat.key === 'exams'
                    ? allDocs.filter(d => d.isExam).length
                    : allDocs.filter(d => d.kind === cat.key).length;
            const active = AppState.libraryCategory === cat.key;
            return `
                <button type="button" role="tab" aria-selected="${active}" class="sem-tab ${active ? 'active' : ''}" onclick="setLibraryCategory('${cat.key}')">
                    ${escapeHtml(cat.label)} <span class="lib-tab-num">${count}</span>
                </button>
            `;
        }).join('');
    }

    // Filtered list
    const filtered = allDocs.filter(doc => {
        if (sem !== 0 && doc.sem_num !== sem) return false;
        if (AppState.libraryCategory === 'exams' && !doc.isExam) return false;
        if (AppState.libraryCategory !== 'all' && AppState.libraryCategory !== 'exams' && doc.kind !== AppState.libraryCategory) return false;
        if (q) {
            const hay = `${doc.file} ${doc.title} ${doc.code} ${doc.courseName} ${doc.badge}`.toLowerCase();
            if (!hay.includes(q)) return false;
        }
        return true;
    });

    if (countEl) {
        countEl.textContent = filtered.length === 1
            ? '1 documento encontrado'
            : `${filtered.length} documentos`;
    }

    if (filtered.length === 0) {
        gridEl.innerHTML = `
            <div class="empty-state-box">
                <i data-lucide="file-search" aria-hidden="true"></i>
                <h3>Sin documentos</h3>
                <p>No hay archivos que coincidan con tu búsqueda o filtro actual.</p>
                <button type="button" class="btn-subtle" onclick="setLibraryCategory('all'); document.getElementById('librarySearchInput').value=''; document.getElementById('librarySemesterSelect').value='0'; renderLibraryView(); refreshIcons();">
                    <i data-lucide="rotate-ccw" aria-hidden="true"></i>
                    <span>Mostrar todos</span>
                </button>
            </div>
        `;
        return;
    }

    gridEl.innerHTML = filtered.map((doc, idx) => `
        <article class="doc-card" style="animation-delay: ${Math.min(idx * 14, 220)}ms;">
            <div class="doc-card-top">
                <span class="doc-type-icon ${doc.tone}" aria-hidden="true">
                    <i data-lucide="${escapeHtml(doc.icon)}"></i>
                </span>
                <div class="doc-card-badges">
                    ${doc.isExam ? `<span class="doc-kind-tag">Práctica / Examen</span>` : ''}
                    <span class="doc-ext-chip mono-text">${escapeHtml(doc.badge)}</span>
                </div>
            </div>

            <h3 class="doc-card-title" title="${escapeHtml(doc.file)}">${escapeHtml(doc.title)}</h3>
            <p class="doc-card-course">
                <span class="mono-text">${escapeHtml(doc.code)}</span>
                <span aria-hidden="true">·</span>
                <span>${doc.sem_num}.º Sem</span>
                <span aria-hidden="true">·</span>
                <span>${escapeHtml(doc.courseName)}</span>
            </p>

            <div class="doc-card-actions">
                <button type="button" class="doc-link-course" onclick="openCourseDetail('${escapeHtml(doc.code)}')">
                    Ver materia
                </button>
                <a class="doc-open-btn" href="${doc.href}" target="_blank" rel="noopener noreferrer">
                    <i data-lucide="external-link" aria-hidden="true"></i>
                    <span>Abrir</span>
                </a>
            </div>
        </article>
    `).join('');
}

function renderCardsView(courses) {
    const container = document.getElementById('viewContainerCards');
    if (!container) return;

    if (courses.length === 0) {
        container.innerHTML = `
            <div class="empty-state-box">
                <i data-lucide="search-x" aria-hidden="true"></i>
                <h3>Sin resultados</h3>
                <p>No hay asignaturas que coincidan con los filtros seleccionados.</p>
                <button type="button" class="btn-subtle" onclick="resetAllFilters()">
                    <i data-lucide="rotate-ccw" aria-hidden="true"></i>
                    <span>Restablecer filtros</span>
                </button>
            </div>
        `;
        return;
    }

    container.innerHTML = courses.map((course, idx) => {
        const meta = getAreaMeta(course.area);
        const isFav = AppState.favorites.has(course.code);
        const filesCount = (course.existing_files || []).length;
        const progress = getCourseProgress(course);
        const delay = Math.min(idx * 22, 260);

        return `
            <article class="course-card ${getAreaClass(course.area)}" style="animation-delay: ${delay}ms;" onclick="openCourseDetail('${escapeHtml(course.code)}')">
                <div class="card-top-row">
                    <div class="card-identity">
                        <span class="card-area-icon" aria-hidden="true">
                            <i data-lucide="${escapeHtml(meta.icon)}"></i>
                        </span>
                        <div class="card-meta-stack">
                            <span class="card-code-line">${escapeHtml(course.code)} · ${course.sem_num}.º Sem</span>
                            <span class="card-area-label">${escapeHtml(meta.label)}</span>
                        </div>
                    </div>
                    <button type="button" class="card-fav-btn ${isFav ? 'active' : ''}" onclick="toggleCardFav('${escapeHtml(course.code)}', event)" title="${isFav ? 'Quitar de favoritas' : 'Guardar en favoritas'}" aria-label="Marcar como favorita">
                        <i data-lucide="star" aria-hidden="true"></i>
                    </button>
                </div>

                <h3 class="card-title">${escapeHtml(course.name)}</h3>
                <p class="card-desc">${escapeHtml(course.description || 'Apuntes y recursos de la asignatura.')}</p>

                ${progress.done > 0 ? `
                    <div class="card-progress-mini">
                        <div class="card-progress-meta">
                            <span>Progreso de lectura</span>
                            <strong>${progress.done}/${progress.total} (${progress.pct}%)</strong>
                        </div>
                        <div class="progress-track">
                            <div class="progress-fill" style="width: ${progress.pct}%;"></div>
                        </div>
                    </div>
                ` : ''}

                <div class="card-footer-row">
                    <div class="card-stats-inline">
                        <span class="card-stat-item" title="Unidades del temario">
                            <i data-lucide="book-open" aria-hidden="true"></i>
                            ${progress.total} temas
                        </span>
                        <span class="card-stat-item" title="Archivos disponibles">
                            <i data-lucide="file-text" aria-hidden="true"></i>
                            ${filesCount} ${filesCount === 1 ? 'archivo' : 'archivos'}
                        </span>
                    </div>
                    <span class="card-open-cue">
                        Abrir <i data-lucide="arrow-right" aria-hidden="true"></i>
                    </span>
                </div>
            </article>
        `;
    }).join('');
}

function toggleMatrixSimMode(forceState) {
    AppState.matrixSimMode = typeof forceState === 'boolean' ? forceState : !AppState.matrixSimMode;
    const btn = document.getElementById('btnMatrixSimMode');
    const lbl = document.getElementById('matrixSimModeLabel');
    const hint = document.getElementById('matrixSimHint');
    if (btn) btn.classList.toggle('active-sim', AppState.matrixSimMode);
    if (lbl) lbl.textContent = AppState.matrixSimMode ? 'Saliendo del simulador' : 'Marcar aprobadas';
    if (hint) {
        hint.textContent = AppState.matrixSimMode
            ? 'Haz clic en cualquier materia para marcarla como aprobada o pendiente.'
            : 'Activa «Marcar aprobadas» para simular tu ruta de carrera y ver qué materias ya puedes cursar.';
    }
    if (AppState.matrixSimMode) AppState.matrixSelectedCode = null;
    renderMatrixView(getFilteredCourses());
    refreshIcons();
}

function toggleCourseApproved(code) {
    if (AppState.approvedCourses.has(code)) {
        AppState.approvedCourses.delete(code);
        showToast(`${code} marcada como pendiente.`);
    } else {
        AppState.approvedCourses.add(code);
        showToast(`${code} marcada como aprobada.`);
    }
    saveApprovedCourses();
    renderResumeAndShortcuts();
    if (AppState.activeMainView === 'matrix') {
        renderMatrixView(getFilteredCourses());
        refreshIcons();
    }
}

function toggleCurrentCourseApproved() {
    if (!AppState.currentCourseCode) return;
    toggleCourseApproved(AppState.currentCourseCode);
    updateDetailApprovedButton();
}

function updateDetailApprovedButton() {
    const btn = document.getElementById('btnDetailApproved');
    const lbl = document.getElementById('detailApprovedLabel');
    if (!btn || !lbl || !AppState.currentCourseCode) return;
    const isApproved = AppState.approvedCourses.has(AppState.currentCourseCode);
    btn.classList.toggle('active-approved', isApproved);
    lbl.textContent = isApproved ? 'Aprobada' : 'Marcar aprobada';
}

function renderMatrixView(filteredCourses) {
    const container = document.getElementById('matrixColumnsContainer');
    const selBar = document.getElementById('matrixSelectionBar');
    const statsEl = document.getElementById('matrixApprovedStats');
    if (!container) return;

    const { total, approved, available } = getApprovedSummary();
    if (statsEl) {
        statsEl.innerHTML = `<span><strong>${approved} / ${total}</strong> aprobadas</span><span aria-hidden="true">·</span><span><strong>${available}</strong> disponibles para inscribir</span>`;
    }

    const visibleCodes = new Set(filteredCourses.map(c => c.code));
    const selectedCourse = AppState.matrixSelectedCode ? AppState.courseMap.get(AppState.matrixSelectedCode) : null;
    const prereqSet = new Set(selectedCourse ? (selectedCourse.prereq_codes || []) : []);
    const unlockSet = new Set(selectedCourse ? (selectedCourse.unlocks_codes || []) : []);

    if (selBar) {
        if (selectedCourse && !AppState.matrixSimMode) {
            const pText = prereqSet.size > 0 ? [...prereqSet].join(', ') : 'Ninguno';
            const uText = unlockSet.size > 0 ? [...unlockSet].join(', ') : 'Ninguna';
            selBar.style.display = 'flex';
            selBar.innerHTML = `
                <div class="matrix-sel-info">
                    <strong class="mono-text">${escapeHtml(selectedCourse.code)}</strong>
                    <span>${escapeHtml(selectedCourse.name)}</span>
                    <span aria-hidden="true">·</span>
                    <span>Req: <strong class="mono-text">${escapeHtml(pText)}</strong></span>
                    <span aria-hidden="true">·</span>
                    <span>Habilita: <strong class="mono-text">${escapeHtml(uText)}</strong></span>
                </div>
                <button type="button" class="btn-primary" style="padding: 7px 14px; font-size: 0.82rem;" onclick="openCourseDetail('${escapeHtml(selectedCourse.code)}')">
                    <i data-lucide="book-open" aria-hidden="true"></i>
                    <span>Abrir apuntes</span>
                </button>
            `;
        } else {
            selBar.style.display = 'none';
            selBar.innerHTML = '';
        }
    }

    const columnsHtml = [];
    for (let s = 1; s <= 9; s++) {
        const semCourses = AppState.courses.filter(c => c.sem_num === s);
        const nodesHtml = semCourses.map(course => {
            const meta = getAreaMeta(course.area);
            const classes = ['matrix-node', getAreaClass(course.area)];
            const isSelected = selectedCourse && course.code === selectedCourse.code;
            const isPrereq = prereqSet.has(course.code);
            const isUnlock = unlockSet.has(course.code);
            const isApproved = AppState.approvedCourses.has(course.code);
            const isAvail = isCourseAvailable(course);

            if (isSelected) classes.push('selected');
            else if (isPrereq) classes.push('is-prereq');
            else if (isUnlock) classes.push('is-unlock');
            else if (isApproved) classes.push('is-approved');
            else if (isAvail && (AppState.matrixSimMode || AppState.approvedCourses.size > 0)) classes.push('is-available');
            else if (selectedCourse || !visibleCodes.has(course.code)) classes.push('dimmed');

            const badgeIcon = isApproved ? 'check-circle-2' : (isAvail && AppState.approvedCourses.size > 0 ? 'unlock' : meta.icon);

            return `
                <button
                    type="button"
                    class="${classes.join(' ')}"
                    onclick="selectMatrixCourse('${escapeHtml(course.code)}')"
                    ondblclick="openCourseDetail('${escapeHtml(course.code)}')"
                    title="${escapeHtml(course.name)}"
                >
                    <div class="matrix-node-code">
                        <span>${escapeHtml(course.code)}</span>
                        <i data-lucide="${escapeHtml(badgeIcon)}" aria-hidden="true"></i>
                    </div>
                    <div class="matrix-node-name">${escapeHtml(course.name)}</div>
                </button>
            `;
        }).join('');

        columnsHtml.push(`
            <div class="matrix-col">
                <div class="matrix-col-head">
                    <span>${s}.º Semestre</span>
                    <span class="matrix-col-count">${semCourses.length}</span>
                </div>
                ${nodesHtml}
            </div>
        `);
    }

    container.innerHTML = columnsHtml.join('');
}

function selectMatrixCourse(code) {
    if (AppState.matrixSimMode) {
        toggleCourseApproved(code);
        return;
    }
    AppState.matrixSelectedCode = AppState.matrixSelectedCode === code ? null : code;
    renderMatrixView(getFilteredCourses());
    refreshIcons();
}

function clearMatrixSelection() {
    AppState.matrixSelectedCode = null;
    if (AppState.matrixSimMode) toggleMatrixSimMode(false);
    renderMatrixView(getFilteredCourses());
    refreshIcons();
}

function renderTableView(courses) {
    const body = document.getElementById('tableBodyContainer');
    if (!body) return;

    if (courses.length === 0) {
        body.innerHTML = `<tr><td colspan="8" style="text-align: center; padding: 36px; color: var(--text-muted);">No hay asignaturas con los filtros actuales.</td></tr>`;
        return;
    }

    body.innerHTML = courses.map(course => {
        const meta = getAreaMeta(course.area);
        const progress = getCourseProgress(course);
        const filesCount = (course.existing_files || []).length;
        const prereq = course.prereq && course.prereq.trim() ? course.prereq : 'Ninguno';
        return `
            <tr onclick="openCourseDetail('${escapeHtml(course.code)}')">
                <td class="col-num mono-text">${course.sem_num}.º</td>
                <td class="col-code">${escapeHtml(course.code)}</td>
                <td class="table-title-cell">${escapeHtml(course.name)}</td>
                <td>
                    <span class="table-area-inline ${getAreaClass(course.area)}">
                        <i data-lucide="${escapeHtml(meta.icon)}" aria-hidden="true"></i>
                        ${escapeHtml(meta.short)}
                    </span>
                </td>
                <td>${escapeHtml(prereq)}</td>
                <td class="col-num mono-text">${progress.total}</td>
                <td>
                    <div class="table-progress-wrap">
                        <div class="progress-track">
                            <div class="progress-fill" style="width: ${progress.pct}%;"></div>
                        </div>
                        <span>${progress.done}/${progress.total}</span>
                    </div>
                </td>
                <td class="mono-text">${filesCount} ${filesCount === 1 ? 'archivo' : 'archivos'}</td>
            </tr>
        `;
    }).join('');
}

/* ==========================================================================
   FAVORITES
   ========================================================================== */
function toggleCardFav(code, event) {
    if (event) event.stopPropagation();
    if (AppState.favorites.has(code)) {
        AppState.favorites.delete(code);
        showToast(`${code} quitada de favoritas`);
    } else {
        AppState.favorites.add(code);
        showToast(`${code} guardada en favoritas`);
    }
    saveFavorites();
    renderResumeAndShortcuts();
    refreshActiveDashboardView();
}

function toggleCurrentDetailFav() {
    if (!AppState.currentCourseCode) return;
    const code = AppState.currentCourseCode;
    if (AppState.favorites.has(code)) {
        AppState.favorites.delete(code);
        showToast(`${code} quitada de favoritas`);
    } else {
        AppState.favorites.add(code);
        showToast(`${code} guardada en favoritas`);
    }
    saveFavorites();
    renderResumeAndShortcuts();
    updateDetailFavButton();
}

function updateDetailFavButton() {
    const btn = document.getElementById('btnDetailFav');
    const lbl = document.getElementById('detailFavLabel');
    if (!btn || !lbl || !AppState.currentCourseCode) return;
    const isFav = AppState.favorites.has(AppState.currentCourseCode);
    btn.classList.toggle('active-fav', isFav);
    lbl.textContent = isFav ? 'Guardada' : 'Guardar';
}

/* ==========================================================================
   COURSE DETAIL VIEW
   ========================================================================== */
function openCourseDetail(code, initialTopicNum = 0) {
    const course = AppState.courseMap.get(code);
    if (!course) return;

    AppState.currentCourseCode = code;
    AppState.activeDetailTab = 'notes';
    AppState.activeTopicNum = Number(initialTopicNum) || 0;
    saveLastVisited(code, AppState.activeTopicNum);
    disarmClearNoteConfirm();

    const hero = document.getElementById('heroShowcaseSection');
    const dash = document.getElementById('pane-dashboard');
    const detail = document.getElementById('pane-course-detail');

    if (hero) hero.style.display = 'none';
    if (dash) dash.style.display = 'none';
    if (detail) detail.classList.add('active');

    populateDetailMasthead(course);
    updateDetailProgressBar(course);
    updateDetailNavButtons(course);
    renderTopicTabs(course);
    renderTopicContent(course);
    renderCourseFiles(course);
    initCourseFlashcards(course);
    loadCourseNotepad(course);
    renderPrereqTree(course);
    switchDetailTab('notes');

    const contribLink = document.getElementById('detailContributeLink');
    if (contribLink) {
        const issueTitle = encodeURIComponent(`Aporte o corrección: ${course.code} — ${course.name}`);
        contribLink.href = `https://github.com/ByChokeYT/ingenieria-sistemas-unior-2017/issues/new?title=${issueTitle}`;
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
    history.replaceState(null, '', `#${code}`);
}

function closeCourseDetail() {
    history.replaceState(null, '', window.location.pathname + window.location.search);
    showDashboardView();
    refreshActiveDashboardView();
    scrollToCourses();
}

function navigateCourse(offset) {
    if (!AppState.currentCourseCode) return;
    const idx = AppState.courses.findIndex(c => c.code === AppState.currentCourseCode);
    if (idx === -1) return;
    const next = AppState.courses[idx + offset];
    if (next) openCourseDetail(next.code);
}

function updateDetailNavButtons(course) {
    const idx = AppState.courses.findIndex(c => c.code === course.code);
    const prevBtn = document.getElementById('btnPrevCourse');
    const nextBtn = document.getElementById('btnNextCourse');
    if (prevBtn) prevBtn.disabled = idx <= 0;
    if (nextBtn) nextBtn.disabled = idx === -1 || idx >= AppState.courses.length - 1;
}

function populateDetailMasthead(course) {
    const meta = getAreaMeta(course.area);
    const areaCls = getAreaClass(course.area);

    const masthead = document.getElementById('detailMasthead');
    if (masthead) {
        masthead.className = `detail-masthead ${areaCls}`;
    }

    const iconBox = document.getElementById('detailAreaIconBox');
    if (iconBox) {
        iconBox.innerHTML = `<i data-lucide="${escapeHtml(meta.icon)}"></i>`;
    }

    const codeEl = document.getElementById('detailCodeBadge');
    const semEl = document.getElementById('detailSemBadge');
    const areaEl = document.getElementById('detailAreaBadge');
    const titleEl = document.getElementById('detailCourseTitle');
    const descEl = document.getElementById('detailCourseDesc');
    const rawLink = document.getElementById('detailRawReadmeLink');
    const filesCountEl = document.getElementById('tabFilesCount');

    if (codeEl) codeEl.textContent = course.code;
    if (semEl) semEl.textContent = `${course.sem_num}.º Semestre`;
    if (areaEl) areaEl.textContent = meta.label;
    if (titleEl) titleEl.textContent = course.name;
    if (descEl) descEl.textContent = course.description || 'Apuntes, unidades y materiales del Plan 2017.';
    if (rawLink) rawLink.href = safeUrl(buildResourceUrl(course.folder_path, 'README.md'));
    if (filesCountEl) filesCountEl.textContent = String((course.existing_files || []).length);

    // Sidebar Ficha Académica
    const sCode = document.getElementById('sidebarCode');
    const sSem = document.getElementById('sidebarSemestre');
    const sArea = document.getElementById('sidebarArea');
    const sPre = document.getElementById('sidebarPrereq');
    const sUnits = document.getElementById('sidebarUnits');
    if (sCode) sCode.textContent = course.code;
    if (sSem) sSem.textContent = `${course.sem_num}.º Semestre`;
    if (sArea) sArea.textContent = meta.short;
    if (sPre) sPre.textContent = course.prereq && course.prereq.trim() ? course.prereq : 'Ninguno';
    if (sUnits) sUnits.textContent = `${(course.temas || []).length} temas`;

    updateDetailFavButton();
    updateDetailApprovedButton();
    refreshIcons();
}

function downloadCourseStudyGuide() {
    if (!AppState.currentCourseCode) return;
    const course = AppState.courseMap.get(AppState.currentCourseCode);
    if (!course) return;

    const meta = getAreaMeta(course.area);
    const sections = (course.temas || []).map(t => `
        <section class="unit">
            <h2>Unidad ${escapeHtml(t.num)}: ${escapeHtml(t.title)}</h2>
            ${renderMarkdownWithInteractiveQuizzes(t.content || '')}
        </section>
    `).join('\n');

    const guideHtml = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<title>Guía de Estudio — ${escapeHtml(course.code)} ${escapeHtml(course.name)}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; max-width: 820px; margin: 0 auto; padding: 32px 24px; color: #111827; line-height: 1.65; }
  header { border-bottom: 2px solid #B91C2B; padding-bottom: 16px; margin-bottom: 28px; }
  .kicker { font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; color: #B91C2B; font-weight: 700; }
  h1 { margin: 6px 0 8px; font-size: 28px; }
  .meta { color: #4B5563; font-size: 14px; }
  .unit { margin-bottom: 36px; padding-bottom: 24px; border-bottom: 1px solid #E5E7EB; page-break-inside: avoid; }
  h2 { color: #111827; font-size: 20px; margin-top: 24px; }
  table { width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 14px; }
  th, td { border: 1px solid #D1D5DB; padding: 8px 10px; text-align: left; }
  th { background: #F3F4F6; }
  pre { background: #0F172A; color: #F1F5F9; padding: 12px; border-radius: 6px; overflow-x: auto; font-size: 13px; }
  code { font-family: ui-monospace, monospace; background: #F3F4F6; padding: 1px 4px; border-radius: 3px; }
  pre code { background: transparent; padding: 0; }
  .btn-copy-code { display: none; }
  .quiz-card { border: 1px solid #E5E7EB; border-radius: 8px; padding: 12px 14px; margin: 10px 0; background: #F9FAFB; }
  .quiz-answer-body { margin-top: 6px; padding-top: 6px; border-top: 1px dashed #D1D5DB; }
  footer { margin-top: 32px; font-size: 12px; color: #6B7280; text-align: center; }
  @media print { body { padding: 0; } details { display: block; } }
</style>
</head>
<body>
  <header>
    <div class="kicker">Ingeniería de Sistemas · UNIOR (Plan 2017)</div>
    <h1>${escapeHtml(course.code)} — ${escapeHtml(course.name)}</h1>
    <div class="meta">${course.sem_num}.º Semestre · ${escapeHtml(meta.label)} · Prerrequisitos: ${escapeHtml(course.prereq || 'Ninguno')}</div>
  </header>
  ${sections || `<p>${escapeHtml(course.description || '')}</p>`}
  <footer>Guía generada desde el repositorio comunitario de Ingeniería de Sistemas — UNIOR</footer>
</body>
</html>`;

    const blob = new Blob([guideHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `guia-${course.code}.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`Guía descargada: guia-${course.code}.html`);
}

function updateDetailProgressBar(course) {
    const progress = getCourseProgress(course);
    const label = document.getElementById('detailProgressLabel');
    const bar = document.getElementById('detailProgressBar');
    if (label) label.textContent = `${progress.done} / ${progress.total} temas (${progress.pct}%)`;
    if (bar) bar.style.width = `${progress.pct}%`;
    updateHeroProgress();
}

function copyDetailLink() {
    if (!AppState.currentCourseCode) return;
    const url = `${window.location.origin}${window.location.pathname}#${AppState.currentCourseCode}`;
    copyTextToClipboard(url, 'Enlace copiado al portapapeles.');
}

function switchDetailTab(tab) {
    AppState.activeDetailTab = tab;
    const tabs = ['notes', 'flashcards', 'files', 'notepad', 'graph'];
    tabs.forEach(t => {
        const cap = t.charAt(0).toUpperCase() + t.slice(1);
        document.getElementById(`tabBtn${cap}`)?.classList.toggle('active', t === tab);
        const panel = document.getElementById(`tabContent${cap}`);
        if (panel) panel.style.display = t === tab ? 'block' : 'none';
    });
    if (tab === 'flashcards') {
        renderFlashcardsView();
    }
    refreshIcons();
}

/* ==========================================================================
   TAB: ACTIVE RECALL FLASHCARDS (from real Banco de Preguntas)
   ========================================================================== */
function extractCourseFlashcards(course) {
    const cards = [];
    (course.temas || []).forEach(topic => {
        const lines = String(topic.content || '').replace(/\r\n/g, '\n').split('\n');
        let inQuiz = false;
        let i = 0;
        while (i < lines.length) {
            const trimmed = lines[i].trim();
            if (/^---+$/.test(trimmed)) {
                inQuiz = false;
                i++;
                continue;
            }
            const hMatch = trimmed.match(/^(#{1,5})\s+(.*)$/);
            if (hMatch) {
                const headingText = hMatch[2].trim();
                if (/Banco de Preguntas|Auto-?Evaluaci[oó]n|Preguntas de Examen/i.test(headingText)) {
                    inQuiz = true;
                } else if (hMatch[1].length <= 3) {
                    inQuiz = false;
                }
                i++;
                continue;
            }
            const qm = inQuiz ? trimmed.match(/^(\d+)\.\s+(.*)$/) : null;
            if (!qm) {
                i++;
                continue;
            }
            const qNum = Number(qm[1]);
            const qText = qm[2].trim();
            const options = [];
            let answerText = '';
            let answerCode = '';
            let hasAnswer = false;
            i++;

            while (i < lines.length) {
                const sub = lines[i].trim();
                if (sub === '') {
                    i++;
                    continue;
                }
                if (hasAnswer && sub.startsWith('```')) {
                    const lang = sub.slice(3).trim() || 'texto';
                    const codeLines = [];
                    i++;
                    while (i < lines.length && !lines[i].trim().startsWith('```')) {
                        codeLines.push(lines[i].replace(/^ {2,6}/, ''));
                        i++;
                    }
                    if (i < lines.length) i++;
                    answerCode = `<div class="code-block-wrap" style="margin: 10px 0 0; text-align: left;"><div class="code-block-head"><span>${escapeHtml(lang)}</span><button type="button" class="btn-copy-code" onclick="event.stopPropagation(); copyCodeBlock(this)">Copiar</button></div><pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre></div>`;
                    continue;
                }
                const bulletMatch = sub.match(/^[-*]\s+(.*)$/);
                if (!bulletMatch) break;
                const content = bulletMatch[1];
                const ansMatch = content.match(/^\*?\s*Respuesta(?:\s+correcta)?\s*:\s*\*?\s*(.*)$/i);
                if (ansMatch) {
                    hasAnswer = true;
                    answerText = ansMatch[1].trim();
                } else if (!hasAnswer) {
                    options.push(content);
                } else {
                    answerText += (answerText ? ' ' : '') + content;
                }
                i++;
            }

            if (hasAnswer && (answerText || answerCode)) {
                cards.push({
                    id: `${course.code}:${topic.num}:${qNum}`,
                    topicNum: topic.num,
                    topicTitle: topic.title,
                    question: qText,
                    options,
                    answerText,
                    answerCode
                });
            }
        }
    });
    return cards;
}

function initCourseFlashcards(course) {
    AppState.fcDeck = extractCourseFlashcards(course);
    AppState.fcTopicFilter = 0;
    AppState.fcIndex = 0;
    AppState.fcFlipped = false;

    const countEl = document.getElementById('tabFlashcardsCount');
    if (countEl) countEl.textContent = String(AppState.fcDeck.length);
}

function getFilteredFlashcards() {
    if (AppState.fcTopicFilter === 0) return AppState.fcDeck;
    return AppState.fcDeck.filter(c => c.topicNum === AppState.fcTopicFilter);
}

function filterFlashcardsByTopic(topicNum) {
    AppState.fcTopicFilter = Number(topicNum) || 0;
    AppState.fcIndex = 0;
    AppState.fcFlipped = false;
    renderFlashcardsView();
    refreshIcons();
}

function flipFlashcard() {
    const deck = getFilteredFlashcards();
    if (deck.length === 0) return;
    AppState.fcFlipped = !AppState.fcFlipped;
    renderFlashcardsView();
    refreshIcons();
}

function stepFlashcard(offset) {
    const deck = getFilteredFlashcards();
    if (deck.length === 0) return;
    AppState.fcIndex = (AppState.fcIndex + offset + deck.length) % deck.length;
    AppState.fcFlipped = false;
    renderFlashcardsView();
    refreshIcons();
}

function setFlashcardMastery(mastered) {
    const deck = getFilteredFlashcards();
    const card = deck[AppState.fcIndex];
    if (!card) return;
    if (mastered) {
        AppState.flashcardsMastered.add(card.id);
    } else {
        AppState.flashcardsMastered.delete(card.id);
    }
    saveFlashcardsMastered();
    if (mastered && deck.length > 1) {
        AppState.fcIndex = (AppState.fcIndex + 1) % deck.length;
        AppState.fcFlipped = false;
    }
    renderFlashcardsView();
    refreshIcons();
}

function shuffleFlashcards() {
    const arr = [...AppState.fcDeck];
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    AppState.fcDeck = arr;
    AppState.fcIndex = 0;
    AppState.fcFlipped = false;
    renderFlashcardsView();
    refreshIcons();
    showToast('Tarjetas mezcladas.');
}

function resetCourseFlashcards() {
    if (!AppState.currentCourseCode) return;
    const prefix = `${AppState.currentCourseCode}:`;
    [...AppState.flashcardsMastered].forEach(id => {
        if (id.startsWith(prefix)) AppState.flashcardsMastered.delete(id);
    });
    saveFlashcardsMastered();
    AppState.fcIndex = 0;
    AppState.fcFlipped = false;
    renderFlashcardsView();
    refreshIcons();
    showToast('Progreso de tarjetas reiniciado.');
}

function renderFlashcardsView() {
    const stage = document.getElementById('fcStageContainer');
    const filtersEl = document.getElementById('fcTopicFilterRow');
    const posEl = document.getElementById('fcPositionText');
    const masteredEl = document.getElementById('fcMasteredText');
    const barEl = document.getElementById('fcProgressBar');
    if (!stage) return;

    const allCards = AppState.fcDeck;
    if (allCards.length === 0) {
        if (filtersEl) filtersEl.innerHTML = '';
        if (posEl) posEl.textContent = 'Sin tarjetas';
        if (masteredEl) masteredEl.textContent = '0 dominadas';
        if (barEl) barEl.style.width = '0%';
        stage.innerHTML = `
            <div class="empty-state-box">
                <i data-lucide="layers" aria-hidden="true"></i>
                <h3>Esta materia aún no tiene banco de preguntas</h3>
                <p>Puedes leer los temas en «Temario y apuntes» o proponer preguntas de examen para ayudar a la comunidad.</p>
            </div>
        `;
        return;
    }

    // Topic chips
    if (filtersEl) {
        const topicNums = [...new Set(allCards.map(c => c.topicNum))].sort((a, b) => a - b);
        filtersEl.innerHTML = [
            `<button type="button" class="fc-topic-chip ${AppState.fcTopicFilter === 0 ? 'active' : ''}" onclick="filterFlashcardsByTopic(0)">Todas (${allCards.length})</button>`,
            ...topicNums.map(num => {
                const cnt = allCards.filter(c => c.topicNum === num).length;
                return `<button type="button" class="fc-topic-chip ${AppState.fcTopicFilter === num ? 'active' : ''}" onclick="filterFlashcardsByTopic(${num})">Tema ${num} (${cnt})</button>`;
            })
        ].join('');
    }

    const deck = getFilteredFlashcards();
    if (AppState.fcIndex >= deck.length) AppState.fcIndex = 0;
    const card = deck[AppState.fcIndex];
    const masteredInDeck = deck.filter(c => AppState.flashcardsMastered.has(c.id)).length;
    const pct = deck.length > 0 ? Math.round((masteredInDeck / deck.length) * 100) : 0;
    const isMastered = card ? AppState.flashcardsMastered.has(card.id) : false;

    if (posEl) posEl.textContent = `Tarjeta ${AppState.fcIndex + 1} de ${deck.length}`;
    if (masteredEl) masteredEl.textContent = `${masteredInDeck} / ${deck.length} dominadas (${pct}%)`;
    if (barEl) barEl.style.width = `${pct}%`;

    const optsHtml = card.options.length > 0
        ? `<ul class="fc-options-list">${card.options.map(o => `<li>${formatInlineMarkdown(o)}</li>`).join('')}</ul>`
        : '';

    const answerHtml = `${card.answerText ? `<div class="fc-answer-text">${formatInlineMarkdown(card.answerText)}</div>` : ''}${card.answerCode || ''}`;

    stage.innerHTML = `
        <div class="fc-card ${AppState.fcFlipped ? 'is-flipped' : ''} ${isMastered ? 'is-mastered' : ''}" onclick="flipFlashcard()" role="button" tabindex="0" aria-label="${AppState.fcFlipped ? 'Mostrando respuesta. Haz clic para ver la pregunta' : 'Mostrando pregunta. Haz clic para revelar la respuesta'}" onkeydown="if(event.key==='Enter'){event.preventDefault();flipFlashcard();}">
            <div class="fc-card-meta">
                <span class="fc-topic-label">Tema ${card.topicNum} · ${escapeHtml(card.topicTitle)}</span>
                <span class="fc-side-tag">${AppState.fcFlipped ? 'Respuesta' : 'Pregunta'}${isMastered ? ' · Dominada' : ''}</span>
            </div>

            <div class="fc-card-body">
                ${AppState.fcFlipped
                    ? answerHtml
                    : `<div class="fc-question-text">${formatInlineMarkdown(card.question)}</div>${optsHtml}`
                }
            </div>

            <div class="fc-card-hint">
                <i data-lucide="rotate-cw" aria-hidden="true"></i>
                <span>${AppState.fcFlipped ? 'Clic para volver a la pregunta' : 'Clic para mostrar la respuesta'}</span>
            </div>
        </div>

        <div class="fc-controls-row">
            <button type="button" class="btn-page" onclick="stepFlashcard(-1)">
                <i data-lucide="chevron-left" aria-hidden="true"></i>
                <span>Anterior</span>
            </button>

            <div class="fc-mastery-btns">
                <button type="button" class="fc-action-btn ${!isMastered ? 'active-review' : ''}" onclick="setFlashcardMastery(false)">
                    <i data-lucide="repeat-2" aria-hidden="true"></i>
                    <span>Repasar luego</span>
                </button>
                <button type="button" class="fc-action-btn fc-action-know ${isMastered ? 'active-know' : ''}" onclick="setFlashcardMastery(true)">
                    <i data-lucide="check-circle-2" aria-hidden="true"></i>
                    <span>Me la sé</span>
                </button>
            </div>

            <button type="button" class="btn-page" onclick="stepFlashcard(1)">
                <span>Siguiente</span>
                <i data-lucide="chevron-right" aria-hidden="true"></i>
            </button>
        </div>
    `;
}

/* ==========================================================================
   TEMARIO OVERVIEW, UNIT TABS, PROGRESS & READER
   ========================================================================== */
function renderTopicTabs(course) {
    const container = document.getElementById('topicTabsContainer');
    const sidebarToc = document.getElementById('detailTocContainer');
    const temas = course.temas || [];

    if (container) {
        const buttons = [
            `<button type="button" class="topic-tab-btn ${AppState.activeTopicNum === 0 ? 'active' : ''}" onclick="selectTopic(0)">
                <i data-lucide="layout-grid" aria-hidden="true"></i>
                <span>Temario</span>
            </button>`
        ];
        temas.forEach(t => {
            const studied = AppState.studiedTopics.has(getTopicKey(course.code, t.num));
            buttons.push(`
                <button type="button" class="topic-tab-btn ${AppState.activeTopicNum === t.num ? 'active' : ''} ${studied ? 'studied' : ''}" onclick="selectTopic(${t.num})">
                    <i data-lucide="${studied ? 'check-circle-2' : 'file-text'}" aria-hidden="true"></i>
                    <span>Tema ${t.num}</span>
                </button>
            `);
        });
        container.innerHTML = buttons.join('');
    }

    if (sidebarToc) {
        const links = [
            `<button type="button" class="toc-link-btn ${AppState.activeTopicNum === 0 ? 'active' : ''}" onclick="selectTopic(0)">
                <i data-lucide="layout-grid" aria-hidden="true"></i>
                <span>Vista general del temario</span>
            </button>`
        ];
        temas.forEach(t => {
            const studied = AppState.studiedTopics.has(getTopicKey(course.code, t.num));
            links.push(`
                <button type="button" class="toc-link-btn ${AppState.activeTopicNum === t.num ? 'active' : ''} ${studied ? 'studied' : ''}" onclick="selectTopic(${t.num})">
                    <i data-lucide="${studied ? 'check-circle-2' : 'circle'}" aria-hidden="true"></i>
                    <span>${t.num}. ${escapeHtml(t.title)}</span>
                </button>
            `);
        });
        sidebarToc.innerHTML = links.join('');
    }
}

function selectTopic(topicNum) {
    if (!AppState.currentCourseCode) return;
    const course = AppState.courseMap.get(AppState.currentCourseCode);
    if (!course) return;
    AppState.activeTopicNum = topicNum;
    saveLastVisited(course.code, topicNum);
    renderTopicTabs(course);
    renderTopicContent(course);
    refreshIcons();
}

function toggleTopicStudied(code, topicNum, event) {
    if (event) event.stopPropagation();
    const key = getTopicKey(code, topicNum);
    if (AppState.studiedTopics.has(key)) {
        AppState.studiedTopics.delete(key);
        showToast(`Tema ${topicNum} marcado como pendiente.`);
    } else {
        AppState.studiedTopics.add(key);
        showToast(`Tema ${topicNum} completado.`);
    }
    saveStudiedTopics();

    const course = AppState.courseMap.get(code);
    if (course && AppState.currentCourseCode === code) {
        updateDetailProgressBar(course);
        renderTopicTabs(course);
        renderTopicContent(course);
        refreshIcons();
    }
}

function renderTopicContent(course) {
    const container = document.getElementById('detailNotesContainer');
    const footerNav = document.getElementById('topicFooterNav');
    const readTimeEl = document.getElementById('readerReadingTime');
    const unitsEl = document.getElementById('readerUnitsCount');
    if (!container) return;

    const temas = course.temas || [];
    const areaCls = getAreaClass(course.area);

    if (AppState.activeTopicNum === 0) {
        if (footerNav) footerNav.style.display = 'none';
        const totalMin = temas.reduce((acc, t) => acc + estimateReadingMinutes(t.content), 0);
        if (readTimeEl) readTimeEl.textContent = `Lectura total: ~${totalMin} min`;
        if (unitsEl) unitsEl.textContent = `${temas.length} unidades`;

        if (temas.length === 0) {
            container.innerHTML = renderMarkdownWithInteractiveQuizzes(course.apuntes || 'Sin apuntes registrados.');
            applyMathRendering(container);
            return;
        }

        const cardsHtml = temas.map((t, idx) => {
            const studied = AppState.studiedTopics.has(getTopicKey(course.code, t.num));
            const mins = estimateReadingMinutes(t.content);
            return `
                <div class="temario-card ${areaCls} ${studied ? 'studied' : ''}" style="animation-delay: ${idx * 40}ms;" onclick="selectTopic(${t.num})">
                    <div class="temario-card-top">
                        <span class="temario-num-badge">UNIDAD ${String(t.num).padStart(2, '0')}</span>
                        <button type="button" class="temario-check-btn ${studied ? 'active' : ''}" onclick="toggleTopicStudied('${escapeHtml(course.code)}', ${t.num}, event)" title="${studied ? 'Marcar como pendiente' : 'Marcar como estudiado'}" aria-label="Marcar unidad ${t.num} como estudiada">
                            <i data-lucide="check" aria-hidden="true"></i>
                        </button>
                    </div>
                    <h3 class="temario-card-title">${escapeHtml(t.title)}</h3>
                    <div class="temario-card-footer">
                        <span class="temario-read-time">
                            <i data-lucide="clock" aria-hidden="true"></i>
                            ~${mins} min
                        </span>
                        <span class="temario-cta">
                            Estudiar unidad
                            <i data-lucide="arrow-right" aria-hidden="true"></i>
                        </span>
                    </div>
                </div>
            `;
        }).join('');

        container.innerHTML = `
            <div class="temario-overview-intro">
                <h2>Temario de ${escapeHtml(course.name)}</h2>
                <p>Selecciona una unidad para abrir los apuntes completos, fórmulas y preguntas de autoevaluación interactivas.</p>
            </div>
            <div class="temario-grid">${cardsHtml}</div>
        `;
        refreshIcons();
        return;
    }

    // Individual Topic View
    const idx = temas.findIndex(t => t.num === AppState.activeTopicNum);
    const topic = idx >= 0 ? temas[idx] : temas[0];
    if (!topic) return;

    const mins = estimateReadingMinutes(topic.content);
    if (readTimeEl) readTimeEl.textContent = `Lectura: ~${mins} min`;
    if (unitsEl) unitsEl.textContent = `Unidad ${topic.num} de ${temas.length}`;

    container.innerHTML = renderMarkdownWithInteractiveQuizzes(topic.content || '');
    applyMathRendering(container);

    if (footerNav) {
        const prevTopic = idx > 0 ? temas[idx - 1] : null;
        const nextTopic = idx < temas.length - 1 ? temas[idx + 1] : null;
        const studied = AppState.studiedTopics.has(getTopicKey(course.code, topic.num));

        footerNav.style.display = 'flex';
        footerNav.innerHTML = `
            <button type="button" class="btn-page" ${prevTopic ? `onclick="selectTopic(${prevTopic.num})"` : `onclick="selectTopic(0)"`}>
                <i data-lucide="chevron-left" aria-hidden="true"></i>
                <span>${prevTopic ? `Tema ${prevTopic.num}` : 'Ver temario'}</span>
            </button>

            <button type="button" class="btn-mark-studied ${studied ? 'studied' : ''}" onclick="toggleTopicStudied('${escapeHtml(course.code)}', ${topic.num}, event)">
                <i data-lucide="${studied ? 'check-circle-2' : 'circle'}" aria-hidden="true"></i>
                <span>${studied ? 'Estudiado' : 'Marcar como estudiado'}</span>
            </button>

            <button type="button" class="btn-page" ${nextTopic ? `onclick="selectTopic(${nextTopic.num})"` : `onclick="selectTopic(0)"`}>
                <span>${nextTopic ? `Tema ${nextTopic.num}` : 'Volver al temario'}</span>
                <i data-lucide="chevron-right" aria-hidden="true"></i>
            </button>
        `;
    }
    refreshIcons();
}

function toggleReaderFontSize() {
    AppState.largeReaderText = !AppState.largeReaderText;
    const container = document.getElementById('detailNotesContainer');
    const btn = document.getElementById('btnFontSizeToggle');
    if (container) container.classList.toggle('large-text', AppState.largeReaderText);
    if (btn) btn.classList.toggle('active', AppState.largeReaderText);
}

function toggleFocusMode() {
    AppState.focusMode = !AppState.focusMode;
    const grid = document.getElementById('detailMainGrid');
    const lbl = document.getElementById('btnFocusModeLabel');
    const btn = document.getElementById('btnFocusMode');
    if (grid) grid.classList.toggle('focus-mode', AppState.focusMode);
    if (lbl) lbl.textContent = AppState.focusMode ? 'Mostrar panel' : 'Enfoque';
    if (btn) btn.classList.toggle('active', AppState.focusMode);
}

function copyCurrentNotesMarkdown() {
    if (!AppState.currentCourseCode) return;
    const course = AppState.courseMap.get(AppState.currentCourseCode);
    if (!course) return;
    let text = '';
    if (AppState.activeTopicNum === 0) {
        text = course.apuntes || '';
    } else {
        const topic = (course.temas || []).find(t => t.num === AppState.activeTopicNum);
        text = topic ? topic.content : '';
    }
    copyTextToClipboard(text, 'Apuntes copiados en formato Markdown.');
}

function copyCodeBlock(btn) {
    const pre = btn.closest('.code-block-wrap')?.querySelector('pre code');
    if (!pre) return;
    copyTextToClipboard(pre.textContent || '', 'Código copiado.');
}

/* ==========================================================================
   MARKDOWN PARSER + INTERACTIVE CLICK-TO-REVEAL QUIZ ACCORDIONS
   ========================================================================== */
function formatInlineMarkdown(text) {
    // Protect inline math $...$ before escaping HTML
    const mathTokens = [];
    let str = String(text ?? '').replace(/\$([^$\n]+?)\$/g, (m) => {
        const id = `@@MATH_INL_${mathTokens.length}@@`;
        mathTokens.push(m);
        return id;
    });

    str = escapeHtml(str);

    // Inline code
    const codeTokens = [];
    str = str.replace(/`([^`]+)`/g, (_, code) => {
        const id = `@@CODE_INL_${codeTokens.length}@@`;
        codeTokens.push(`<code>${code}</code>`);
        return id;
    });

    // Bold & italic
    str = str
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/\*([^*\n]+)\*/g, '<em>$1</em>')
        .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" style="color: var(--accent-bright); text-decoration: underline;">$1</a>');

    codeTokens.forEach((html, i) => {
        str = str.replace(`@@CODE_INL_${i}@@`, html);
    });
    mathTokens.forEach((raw, i) => {
        str = str.replace(`@@MATH_INL_${i}@@`, escapeHtml(raw));
    });
    return str;
}

function renderMarkdownWithInteractiveQuizzes(rawMarkdown) {
    if (!rawMarkdown) return '<p>Sin contenido disponible.</p>';

    const lines = rawMarkdown.replace(/\r\n/g, '\n').split('\n');
    const out = [];
    let i = 0;
    let inQuizSection = false;

    while (i < lines.length) {
        const line = lines[i];
        const trimmed = line.trim();

        // Fenced code blocks
        if (trimmed.startsWith('```')) {
            const lang = trimmed.slice(3).trim() || 'código';
            const codeLines = [];
            i++;
            while (i < lines.length && !lines[i].trim().startsWith('```')) {
                codeLines.push(lines[i]);
                i++;
            }
            i++; // skip closing ```
            out.push(`
                <div class="code-block-wrap">
                    <div class="code-block-head">
                        <span>${escapeHtml(lang)}</span>
                        <button type="button" class="btn-copy-code" onclick="copyCodeBlock(this)">Copiar</button>
                    </div>
                    <pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>
                </div>
            `);
            continue;
        }

        // Block display math $$...$$
        if (trimmed.startsWith('$$')) {
            const mathLines = [line];
            if (!trimmed.endsWith('$$') || trimmed === '$$') {
                i++;
                while (i < lines.length) {
                    mathLines.push(lines[i]);
                    if (lines[i].trim().endsWith('$$')) {
                        i++;
                        break;
                    }
                    i++;
                }
            } else {
                i++;
            }
            out.push(`<div class="katex-display">${escapeHtml(mathLines.join('\n'))}</div>`);
            continue;
        }

        // Blank line
        if (trimmed === '') {
            i++;
            continue;
        }

        // Horizontal rule
        if (/^---+$/.test(trimmed)) {
            out.push('<hr>');
            inQuizSection = false;
            i++;
            continue;
        }

        // Headings
        const hMatch = trimmed.match(/^(#{1,5})\s+(.*)$/);
        if (hMatch) {
            const level = Math.min(5, hMatch[1].length);
            const headingText = hMatch[2].trim();
            if (/Banco de Preguntas|Auto-?Evaluaci[oó]n|Preguntas de Examen/i.test(headingText)) {
                inQuizSection = true;
            } else if (level <= 3) {
                inQuizSection = false;
            }
            out.push(`<h${level}>${formatInlineMarkdown(headingText)}</h${level}>`);
            i++;
            continue;
        }

        // Interactive quiz block inside Banco de Preguntas
        const qStart = trimmed.match(/^(\d+)\.\s+(.*)$/);
        if (inQuizSection && qStart) {
            const quizItems = [];
            while (i < lines.length) {
                const cur = lines[i].trim();
                const qm = cur.match(/^(\d+)\.\s+(.*)$/);
                if (!qm) break;
                const qNum = qm[1];
                const qText = qm[2];
                const options = [];
                let answerText = '';
                let answerCode = '';
                let hasAnswer = false;
                i++;

                while (i < lines.length) {
                    const sub = lines[i].trim();
                    if (sub === '') {
                        i++;
                        continue;
                    }
                    // Fenced code block belonging to the answer
                    if (hasAnswer && sub.startsWith('```')) {
                        const lang = sub.slice(3).trim() || 'texto';
                        const codeLines = [];
                        i++;
                        while (i < lines.length && !lines[i].trim().startsWith('```')) {
                            codeLines.push(lines[i].replace(/^ {2,6}/, ''));
                            i++;
                        }
                        if (i < lines.length) i++;
                        answerCode = `<div class="code-block-wrap" style="margin: 8px 0 0;"><div class="code-block-head"><span>${escapeHtml(lang)}</span><button type="button" class="btn-copy-code" onclick="copyCodeBlock(this)">Copiar</button></div><pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre></div>`;
                        continue;
                    }
                    const bulletMatch = sub.match(/^[-*]\s+(.*)$/);
                    if (!bulletMatch) break;
                    const content = bulletMatch[1];
                    const ansMatch = content.match(/^\*?\s*Respuesta(?:\s+correcta)?\s*:\s*\*?\s*(.*)$/i);
                    if (ansMatch) {
                        hasAnswer = true;
                        answerText = ansMatch[1].trim();
                    } else if (!hasAnswer) {
                        options.push(content);
                    } else {
                        answerText += (answerText ? ' ' : '') + content;
                    }
                    i++;
                }

                quizItems.push({ num: qNum, question: qText, options, hasAnswer, answerText, answerCode });
            }

            if (quizItems.length > 0) {
                out.push(`<div class="quiz-list">`);
                quizItems.forEach(item => {
                    const optsHtml = item.options.length > 0
                        ? `<ul class="quiz-options-list">${item.options.map(o => `<li>${formatInlineMarkdown(o)}</li>`).join('')}</ul>`
                        : '';
                    const ansBody = `${item.answerText ? formatInlineMarkdown(item.answerText) : ''}${item.answerCode || ''}`;
                    const ansHtml = item.hasAnswer && ansBody
                        ? `<details class="quiz-accordion">
                            <summary>Ver respuesta</summary>
                            <div class="quiz-answer-body">${ansBody}</div>
                           </details>`
                        : '';
                    out.push(`
                        <div class="quiz-card">
                            <div class="quiz-question-row">
                                <span class="quiz-num-tag">P${escapeHtml(item.num)}</span>
                                <span class="quiz-question-text">${formatInlineMarkdown(item.question)}</span>
                            </div>
                            ${optsHtml}
                            ${ansHtml}
                        </div>
                    `);
                });
                out.push(`</div>`);
                continue;
            }
        }

        // Markdown tables
        if (trimmed.startsWith('|') && i + 1 < lines.length && /^\|?[\s:-]+\|/.test(lines[i + 1].trim())) {
            const headerCells = trimmed.split('|').filter((c, idx, arr) => !(idx === 0 && c === '') && !(idx === arr.length - 1 && c === ''));
            i += 2; // skip header + separator
            const bodyRows = [];
            while (i < lines.length && lines[i].trim().startsWith('|')) {
                const cells = lines[i].trim().split('|').filter((c, idx, arr) => !(idx === 0 && c === '') && !(idx === arr.length - 1 && c === ''));
                bodyRows.push(cells);
                i++;
            }
            out.push(`
                <div class="md-table-wrap">
                    <table>
                        <thead><tr>${headerCells.map(c => `<th>${formatInlineMarkdown(c.trim())}</th>`).join('')}</tr></thead>
                        <tbody>
                            ${bodyRows.map(r => `<tr>${r.map(c => `<td>${formatInlineMarkdown(c.trim())}</td>`).join('')}</tr>`).join('')}
                        </tbody>
                    </table>
                </div>
            `);
            continue;
        }

        // Blockquote
        if (trimmed.startsWith('>')) {
            const bqLines = [];
            while (i < lines.length && lines[i].trim().startsWith('>')) {
                bqLines.push(lines[i].trim().replace(/^>\s?/, ''));
                i++;
            }
            out.push(`<blockquote>${bqLines.map(formatInlineMarkdown).join('<br>')}</blockquote>`);
            continue;
        }

        // Unordered list
        if (/^[-*+]\s+/.test(trimmed)) {
            const items = [];
            while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
                items.push(lines[i].trim().replace(/^[-*+]\s+/, ''));
                i++;
            }
            out.push(`<ul>${items.map(it => `<li>${formatInlineMarkdown(it)}</li>`).join('')}</ul>`);
            continue;
        }

        // Ordered list
        if (/^\d+\.\s+/.test(trimmed)) {
            const items = [];
            while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
                items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
                i++;
            }
            out.push(`<ol>${items.map(it => `<li>${formatInlineMarkdown(it)}</li>`).join('')}</ol>`);
            continue;
        }

        // Paragraph
        const pLines = [];
        while (i < lines.length) {
            const cur = lines[i].trim();
            if (cur === '' || /^(#{1,5}\s|```|\$\$|>|[-*+]\s|\d+\.\s|\||---+$)/.test(cur)) break;
            pLines.push(cur);
            i++;
        }
        out.push(`<p>${pLines.map(formatInlineMarkdown).join(' ')}</p>`);
    }

    return out.join('\n');
}

function applyMathRendering(container) {
    if (typeof renderMathInElement === 'function') {
        try {
            renderMathInElement(container, {
                delimiters: [
                    { left: '$$', right: '$$', display: true },
                    { left: '$', right: '$', display: false }
                ],
                throwOnError: false
            });
        } catch (_) {}
    }
}

/* ==========================================================================
   TAB 2: FILES & DIRECTORIES
   ========================================================================== */
function getFileIcon(name) {
    const ext = (name.split('.').pop() || '').toLowerCase();
    if (ext === 'pdf') return 'file-type';
    if (['doc', 'docx', 'odt', 'txt', 'md'].includes(ext)) return 'file-text';
    if (['xls', 'xlsx', 'csv'].includes(ext)) return 'file-spreadsheet';
    if (['ppt', 'pptx'].includes(ext)) return 'presentation';
    if (['zip', 'rar', '7z'].includes(ext)) return 'file-archive';
    if (['js', 'ts', 'py', 'java', 'cpp', 'c', 'html', 'css', 'sql', 'php', 'json'].includes(ext)) return 'file-code';
    if (['jpg', 'jpeg', 'png', 'gif', 'svg'].includes(ext)) return 'image';
    return 'file';
}

function renderCourseFiles(course) {
    const filesEl = document.getElementById('detailFilesContainer');
    const dirsEl = document.getElementById('detailDirsContainer');
    const files = course.existing_files || [];
    const dirs = course.existing_dirs || [];

    if (filesEl) {
        if (files.length === 0) {
            filesEl.innerHTML = `<p style="color: var(--text-muted); margin: 0;">No hay archivos sueltos registrados en el repositorio local para esta asignatura.</p>`;
        } else {
            filesEl.innerHTML = files.map(file => {
                const ext = file.includes('.') ? file.split('.').pop().toUpperCase() : 'ARCHIVO';
                const href = safeUrl(buildResourceUrl(course.folder_path, file));
                return `
                    <a class="file-item-row" href="${href}" target="_blank" rel="noopener noreferrer">
                        <span class="file-item-left">
                            <span class="file-icon-box" aria-hidden="true">
                                <i data-lucide="${getFileIcon(file)}"></i>
                            </span>
                            <span class="file-name">${escapeHtml(file)}</span>
                        </span>
                        <span class="file-ext-tag">${escapeHtml(ext)}</span>
                    </a>
                `;
            }).join('');
        }
    }

    if (dirsEl) {
        if (dirs.length === 0) {
            dirsEl.innerHTML = `<p style="color: var(--text-muted); margin: 0;">No hay subcarpetas listadas para esta materia.</p>`;
        } else {
            dirsEl.innerHTML = dirs.map(dir => {
                const href = safeUrl(buildResourceUrl(course.folder_path, `${dir}/README.md`));
                return `
                    <a class="file-item-row" href="${href}" target="_blank" rel="noopener noreferrer">
                        <span class="file-item-left">
                            <span class="file-icon-box" aria-hidden="true">
                                <i data-lucide="folder"></i>
                            </span>
                            <span class="file-name">${escapeHtml(dir)}</span>
                        </span>
                        <span class="file-ext-tag">CARPETA</span>
                    </a>
                `;
            }).join('');
        }
    }
}

/* ==========================================================================
   TAB 3: PERSONAL NOTEPAD (with inline 2-click clear confirmation)
   ========================================================================== */
function loadCourseNotepad(course) {
    const ta = document.getElementById('coursePersonalNotepad');
    const status = document.getElementById('notepadSaveStatus');
    if (!ta) return;
    let saved = '';
    try {
        saved = localStorage.getItem(STORAGE_KEYS.notePrefix + course.code) || '';
    } catch (_) {}
    ta.value = saved;
    updateNotepadCounters(saved);
    if (status) status.textContent = saved ? 'Guardado local' : 'Sin notas aún';
}

function savePersonalNotes() {
    if (!AppState.currentCourseCode) return;
    const ta = document.getElementById('coursePersonalNotepad');
    const status = document.getElementById('notepadSaveStatus');
    if (!ta) return;
    try {
        localStorage.setItem(STORAGE_KEYS.notePrefix + AppState.currentCourseCode, ta.value);
    } catch (_) {}
    updateNotepadCounters(ta.value);
    if (status) status.textContent = 'Guardado automáticamente';
}

function updateNotepadCounters(text) {
    const el = document.getElementById('notepadWordCount');
    if (!el) return;
    const trimmed = text.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    el.textContent = `${words} ${words === 1 ? 'palabra' : 'palabras'} · ${text.length} caracteres`;
}

function exportPersonalNoteAsTxt() {
    if (!AppState.currentCourseCode) return;
    const ta = document.getElementById('coursePersonalNotepad');
    const text = ta ? ta.value : '';
    if (!text.trim()) {
        showToast('No hay notas para descargar.');
        return;
    }
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `notas-${AppState.currentCourseCode}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`Descargado notas-${AppState.currentCourseCode}.txt`);
}

function disarmClearNoteConfirm() {
    AppState.clearNoteArmed = false;
    if (AppState.clearNoteConfirmTimer) {
        clearTimeout(AppState.clearNoteConfirmTimer);
        AppState.clearNoteConfirmTimer = null;
    }
    const btn = document.getElementById('btnClearPersonalNote');
    if (btn) {
        btn.classList.remove('confirm-danger');
        btn.innerHTML = `<i data-lucide="trash-2" aria-hidden="true"></i><span>Limpiar</span>`;
        refreshIcons();
    }
}

function clearPersonalNote() {
    if (!AppState.currentCourseCode) return;
    const ta = document.getElementById('coursePersonalNotepad');
    if (!ta || !ta.value.trim()) {
        showToast('El cuaderno ya está vacío.');
        return;
    }
    if (!AppState.clearNoteArmed) {
        AppState.clearNoteArmed = true;
        const btn = document.getElementById('btnClearPersonalNote');
        if (btn) {
            btn.classList.add('confirm-danger');
            btn.innerHTML = `<i data-lucide="alert-triangle" aria-hidden="true"></i><span>Confirmar borrado</span>`;
            refreshIcons();
        }
        AppState.clearNoteConfirmTimer = setTimeout(disarmClearNoteConfirm, 4000);
        return;
    }

    ta.value = '';
    savePersonalNotes();
    disarmClearNoteConfirm();
    showToast('Notas personales eliminadas.');
}

/* ==========================================================================
   TAB 4: PREREQUISITE TREE
   ========================================================================== */
function renderPrereqTree(course) {
    const container = document.getElementById('detailPrereqTreeContainer');
    if (!container) return;

    const prereqs = (course.prereq_codes || []).map(c => AppState.courseMap.get(c)).filter(Boolean);
    const unlocks = (course.unlocks_codes || []).map(c => AppState.courseMap.get(c)).filter(Boolean);

    const renderGroup = (title, items, isCurrent = false) => {
        if (items.length === 0) {
            return `
                <div class="prereq-group">
                    <h3 class="prereq-group-title">${escapeHtml(title)}</h3>
                    <p style="color: var(--text-muted); margin: 0; font-size: 0.9rem;">Ninguna asignatura registrada en este grupo.</p>
                </div>
            `;
        }
        return `
            <div class="prereq-group">
                <h3 class="prereq-group-title">${escapeHtml(title)}</h3>
                <div class="prereq-cards-row">
                    ${items.map(item => `
                        <button type="button" class="prereq-mini-card ${getAreaClass(item.area)} ${isCurrent ? 'current' : ''}" onclick="openCourseDetail('${escapeHtml(item.code)}')">
                            <span class="prereq-mini-code">${escapeHtml(item.code)} · ${item.sem_num}.º Sem</span>
                            <span class="prereq-mini-name">${escapeHtml(item.name)}</span>
                        </button>
                    `).join('')}
                </div>
            </div>
        `;
    };

    container.innerHTML = [
        renderGroup('Prerrequisitos necesarios', prereqs),
        renderGroup('Asignatura actual', [course], true),
        renderGroup('Asignaturas que habilita', unlocks)
    ].join('');
}

/* ==========================================================================
   SPOTLIGHT MODAL (Ctrl + K)
   ========================================================================== */
function openSpotlightModal() {
    const modal = document.getElementById('spotlightModal');
    const input = document.getElementById('spotlightInput');
    if (!modal) return;
    modal.classList.add('open');
    if (input) {
        input.value = '';
        setTimeout(() => input.focus(), 40);
    }
    handleSpotlightInput();
}

function closeSpotlightModal() {
    const modal = document.getElementById('spotlightModal');
    if (modal) modal.classList.remove('open');
}

function handleSpotlightBackdropClick(event) {
    if (event.target === document.getElementById('spotlightModal')) {
        closeSpotlightModal();
    }
}

function buildSearchSnippet(rawText, query) {
    const clean = String(rawText || '').replace(/[#*`>|_]+/g, ' ').replace(/\s+/g, ' ').trim();
    const idx = clean.toLowerCase().indexOf(query);
    if (idx === -1) return '';
    const start = Math.max(0, idx - 34);
    const end = Math.min(clean.length, idx + query.length + 58);
    const prefix = start > 0 ? '…' : '';
    const suffix = end < clean.length ? '…' : '';
    return `${prefix}${clean.slice(start, end)}${suffix}`;
}

function handleSpotlightInput() {
    const input = document.getElementById('spotlightInput');
    const q = (input ? input.value : '').trim().toLowerCase();

    if (!q) {
        AppState.spotlightResults = AppState.courses.slice(0, 8).map(c => ({
            type: 'course',
            code: c.code,
            topicNum: 0,
            title: c.name,
            meta: `${c.code} · ${c.sem_num}.º Semestre`,
            snippet: '',
            area: c.area
        }));
        AppState.spotlightIndex = 0;
        renderSpotlightResults();
        return;
    }

    const courseHits = [];
    const topicHits = [];

    for (const c of AppState.courses) {
        const courseMatch = `${c.code} ${c.name} ${c.area_name}`.toLowerCase().includes(q);
        if (courseMatch && courseHits.length < 6) {
            courseHits.push({
                type: 'course',
                code: c.code,
                topicNum: 0,
                title: c.name,
                meta: `${c.code} · ${c.sem_num}.º Semestre · Materia`,
                snippet: '',
                area: c.area
            });
        }

        if (q.length >= 2 && topicHits.length < 10) {
            for (const t of (c.temas || [])) {
                const titleHit = (t.title || '').toLowerCase().includes(q);
                const contentHit = (t.content || '').toLowerCase().includes(q);
                if (titleHit || contentHit) {
                    topicHits.push({
                        type: 'topic',
                        code: c.code,
                        topicNum: t.num,
                        title: `Tema ${t.num}: ${t.title}`,
                        meta: `${c.code} · ${c.name}`,
                        snippet: contentHit ? buildSearchSnippet(t.content, q) : '',
                        area: c.area
                    });
                    if (topicHits.length >= 10) break;
                }
            }
        }
    }

    AppState.spotlightResults = [...courseHits, ...topicHits].slice(0, 14);
    AppState.spotlightIndex = 0;
    renderSpotlightResults();
}

function renderSpotlightResults() {
    const shelf = document.getElementById('spotlightResultsContainer');
    if (!shelf) return;

    if (AppState.spotlightResults.length === 0) {
        shelf.innerHTML = `<div style="padding: 24px; text-align: center; color: var(--text-muted); font-size: 0.88rem;">Sin coincidencias en materias ni temas.</div>`;
        return;
    }

    shelf.innerHTML = AppState.spotlightResults.map((item, idx) => {
        const meta = getAreaMeta(item.area);
        const iconName = item.type === 'topic' ? 'file-text' : meta.icon;
        return `
            <button type="button" class="spotlight-item ${getAreaClass(item.area)} ${idx === AppState.spotlightIndex ? 'selected' : ''}" onclick="selectSpotlightCourse('${escapeHtml(item.code)}', ${item.topicNum})">
                <span class="spotlight-item-left">
                    <span class="spotlight-item-icon" aria-hidden="true">
                        <i data-lucide="${escapeHtml(iconName)}"></i>
                    </span>
                    <span style="min-width: 0;">
                        <div class="spotlight-item-title">${escapeHtml(item.title)}</div>
                        <div class="spotlight-item-meta">${escapeHtml(item.meta)}</div>
                        ${item.snippet ? `<div class="spotlight-item-snippet">${escapeHtml(item.snippet)}</div>` : ''}
                    </span>
                </span>
                <i data-lucide="corner-down-left" style="width: 14px; height: 14px; color: var(--text-muted); flex-shrink: 0;" aria-hidden="true"></i>
            </button>
        `;
    }).join('');
    refreshIcons();
}

function selectSpotlightCourse(code, topicNum = 0) {
    closeSpotlightModal();
    openCourseDetail(code, topicNum);
}

function handleSpotlightKeydown(event) {
    if (event.key === 'ArrowDown') {
        event.preventDefault();
        if (AppState.spotlightResults.length > 0) {
            AppState.spotlightIndex = (AppState.spotlightIndex + 1) % AppState.spotlightResults.length;
            renderSpotlightResults();
        }
    } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        if (AppState.spotlightResults.length > 0) {
            AppState.spotlightIndex = (AppState.spotlightIndex - 1 + AppState.spotlightResults.length) % AppState.spotlightResults.length;
            renderSpotlightResults();
        }
    } else if (event.key === 'Enter') {
        event.preventDefault();
        const chosen = AppState.spotlightResults[AppState.spotlightIndex];
        if (chosen) selectSpotlightCourse(chosen.code, chosen.topicNum || 0);
    } else if (event.key === 'Escape') {
        closeSpotlightModal();
    }
}

/* ==========================================================================
   COMMUNITY & IOS MODALS
   ========================================================================== */
function openContributeModal() {
    document.getElementById('contributeModal')?.classList.add('open');
    refreshIcons();
}

function closeContributeModal() {
    document.getElementById('contributeModal')?.classList.remove('open');
}

function closeIOSInstallModal() {
    document.getElementById('iosInstallModal')?.classList.remove('open');
}

function handleModalBackdropClick(event, modalId) {
    if (event.target === document.getElementById(modalId)) {
        document.getElementById(modalId)?.classList.remove('open');
    }
}

/* ==========================================================================
   PWA (Service Worker, Install Prompt & Offline Banner)
   ========================================================================== */
function initPWAFeatures() {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') return;

    // Register Service Worker
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    // Online / offline connectivity banner
    const updateOnlineBanner = () => {
        const banner = document.getElementById('offlineBanner');
        if (banner) banner.style.display = navigator.onLine ? 'none' : 'inline-flex';
    };
    updateOnlineBanner();
    window.addEventListener('online', () => {
        updateOnlineBanner();
        showToast('Conexión restablecida.');
    });
    window.addEventListener('offline', updateOnlineBanner);

    // Install button logic
    const installBtn = document.getElementById('btnInstallApp');
    const isStandalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)
        || window.navigator.standalone === true;

    if (isStandalone) return;

    const ua = (navigator.userAgent || '').toLowerCase();
    AppState.isIOS = /iphone|ipad|ipod/.test(ua);
    if (AppState.isIOS && installBtn) {
        installBtn.style.display = 'inline-flex';
    }

    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        AppState.deferredInstallPrompt = e;
        if (installBtn) installBtn.style.display = 'inline-flex';
    });

    window.addEventListener('appinstalled', () => {
        AppState.deferredInstallPrompt = null;
        if (installBtn) installBtn.style.display = 'none';
        showToast('Aplicación instalada en tu dispositivo.');
    });
}

async function handleInstallAppClick() {
    if (AppState.deferredInstallPrompt) {
        try {
            await AppState.deferredInstallPrompt.prompt();
            const choice = await AppState.deferredInstallPrompt.userChoice;
            if (choice && choice.outcome === 'accepted') {
                AppState.deferredInstallPrompt = null;
                const installBtn = document.getElementById('btnInstallApp');
                if (installBtn) installBtn.style.display = 'none';
            }
        } catch (_) {}
        return;
    }

    if (AppState.isIOS) {
        document.getElementById('iosInstallModal')?.classList.add('open');
        refreshIcons();
    }
}

function bindGlobalShortcuts() {
    document.addEventListener('keydown', (event) => {
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
            event.preventDefault();
            openSpotlightModal();
            return;
        }
        if (event.key === 'Escape') {
            closeSpotlightModal();
            closeContributeModal();
            closeIOSInstallModal();
            return;
        }

        const tag = (event.target && event.target.tagName || '').toLowerCase();
        const inInput = tag === 'input' || tag === 'textarea' || tag === 'select';
        const detailOpen = document.getElementById('pane-course-detail')?.classList.contains('active');
        if (!inInput && detailOpen && AppState.activeDetailTab === 'flashcards') {
            if (event.code === 'Space') {
                event.preventDefault();
                flipFlashcard();
            } else if (event.key === 'ArrowRight') {
                event.preventDefault();
                stepFlashcard(1);
            } else if (event.key === 'ArrowLeft') {
                event.preventDefault();
                stepFlashcard(-1);
            }
        }
    });
}
