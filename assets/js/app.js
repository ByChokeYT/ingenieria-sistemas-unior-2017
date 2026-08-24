/* ========================================================
   UNIOR - INGENIERÍA DE SISTEMAS (PLAN 2017)
   Portal Académico de Alta Ingeniería | Ing. José Luis Choquevilca
   Application Logic & Master-Grade Reader Engine
   ======================================================== */

// Global Application State
const AppState = {
    theme: 'dark',
    currentView: 'cards', // 'cards' | 'matrix' | 'table'
    selectedSemester: 'all',
    selectedArea: 'all',
    searchQuery: '',
    onlyFavorites: false,
    onlyWithFiles: false,
    currentCourse: null,
    favorites: JSON.parse(localStorage.getItem('unior_favorites') || '[]'),
    spotlightIndex: 0,
    spotlightResults: [],
    isLargeFont: false,
    isFocusMode: false
};

// DOM Elements Cache
const DOM = {
    searchInput: null,
    btnClearSearch: null,
    semesterChips: null,
    areaChips: null,
    resultsCount: null,
    viewCards: null,
    viewMatrix: null,
    viewTable: null,
    matrixGrid: null,
    tableBody: null,
    paneDashboard: null,
    paneDetail: null,
    spotlightModal: null,
    spotlightInput: null,
    spotlightResults: null,
    toastShelf: null
};

// Initialization on DOM Ready
document.addEventListener('DOMContentLoaded', () => {
    cacheDOMElements();
    initTheme();
    renderFilterChips();
    renderFilteredCourses();
    renderMatrixView();
    initKeyboardShortcuts();
    checkUrlHashNavigation();
    initHeroCarousel();

    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }
});

// Cache DOM Elements
function cacheDOMElements() {
    DOM.searchInput = document.getElementById('mainSearchInput');
    DOM.btnClearSearch = document.getElementById('btnClearSearch');
    DOM.semesterChips = document.getElementById('semesterChipsContainer');
    DOM.areaChips = document.getElementById('areaChipsContainer');
    DOM.resultsCount = document.getElementById('resultsCountText');
    DOM.viewCards = document.getElementById('viewContainerCards');
    DOM.viewMatrix = document.getElementById('viewContainerMatrix');
    DOM.viewTable = document.getElementById('viewContainerTable');
    DOM.matrixGrid = document.getElementById('matrixColumnsContainer');
    DOM.tableBody = document.getElementById('tableBodyContainer');
    DOM.paneDashboard = document.getElementById('pane-dashboard');
    DOM.paneDetail = document.getElementById('pane-course-detail');
    DOM.spotlightModal = document.getElementById('spotlightModal');
    DOM.spotlightInput = document.getElementById('spotlightInput');
    DOM.spotlightResults = document.getElementById('spotlightResultsContainer');
    DOM.toastShelf = document.getElementById('toastShelf');
}

// Theme Management
function initTheme() {
    const savedTheme = localStorage.getItem('unior_theme') || 'dark';
    setTheme(savedTheme);
}

function toggleTheme() {
    const newTheme = AppState.theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
}

function setTheme(theme) {
    AppState.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('unior_theme', theme);
    const themeIcon = document.getElementById('themeIcon');
    if (themeIcon) {
        themeIcon.setAttribute('data-lucide', theme === 'dark' ? 'moon' : 'sun');
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }
}

// View Switcher (Cards / Matrix / Table)
function switchMainView(viewId) {
    AppState.currentView = viewId;
    
    document.querySelectorAll('.view-nav-btn').forEach(btn => btn.classList.remove('active'));
    DOM.viewCards.style.display = 'none';
    DOM.viewMatrix.style.display = 'none';
    DOM.viewTable.style.display = 'none';

    if (viewId === 'cards') {
        document.getElementById('btnViewCards').classList.add('active');
        DOM.viewCards.style.display = 'grid';
        renderFilteredCourses();
    } else if (viewId === 'matrix') {
        document.getElementById('btnViewMatrix').classList.add('active');
        DOM.viewMatrix.style.display = 'flex';
        renderMatrixView();
    } else if (viewId === 'table') {
        document.getElementById('btnViewTable').classList.add('active');
        DOM.viewTable.style.display = 'block';
        renderTableView();
    }

    if (typeof lucide !== 'undefined') lucide.createIcons();
}

// ========================================================
// FILTER CHIPS & CONTROLS
// ========================================================
function renderFilterChips() {
    // Semesters Tabs (All, 1º to 9º)
    let semHtml = `<button class="sem-tab ${AppState.selectedSemester === 'all' ? 'active' : ''}" onclick="setSemesterFilter('all')">Todos</button>`;
    for (let s = 1; s <= 9; s++) {
        semHtml += `<button class="sem-tab ${AppState.selectedSemester === s ? 'active' : ''}" onclick="setSemesterFilter(${s})">${s}º Semestre</button>`;
    }
    DOM.semesterChips.innerHTML = semHtml;

    // Area Filter Chips
    const areas = [
        { id: 'all', label: 'Todas las Áreas', icon: 'layers' },
        { id: 'software', label: 'Software', icon: 'code-2' },
        { id: 'redes', label: 'Redes', icon: 'wifi' },
        { id: 'matematicas', label: 'Matemáticas', icon: 'sigma' },
        { id: 'gestion', label: 'Gestión & Sistemas', icon: 'briefcase' }
    ];

    let areaHtml = '';
    areas.forEach(a => {
        const isActive = AppState.selectedArea === a.id ? 'active' : '';
        areaHtml += `
            <button class="area-tab ${isActive}" onclick="setAreaFilter('${a.id}')">
                <i data-lucide="${a.icon}" style="width: 13px; height: 13px;"></i>
                <span>${a.label}</span>
            </button>
        `;
    });
    DOM.areaChips.innerHTML = areaHtml;
}

function setSemesterFilter(sem) {
    AppState.selectedSemester = sem;
    renderFilterChips();
    renderFilteredCourses();
}

function setAreaFilter(areaId) {
    AppState.selectedArea = areaId;
    renderFilterChips();
    renderFilteredCourses();
}

function toggleFavsFilter() {
    AppState.onlyFavorites = !AppState.onlyFavorites;
    document.getElementById('btnFilterFavs').classList.toggle('active', AppState.onlyFavorites);
    renderFilteredCourses();
}

function toggleFilesFilter() {
    AppState.onlyWithFiles = !AppState.onlyWithFiles;
    document.getElementById('btnFilterFiles').classList.toggle('active', AppState.onlyWithFiles);
    renderFilteredCourses();
}

function handleSearchInput() {
    AppState.searchQuery = DOM.searchInput.value.trim().toLowerCase();
    DOM.btnClearSearch.style.display = AppState.searchQuery ? 'block' : 'none';
    renderFilteredCourses();
}

function clearSearch() {
    DOM.searchInput.value = '';
    AppState.searchQuery = '';
    DOM.btnClearSearch.style.display = 'none';
    renderFilteredCourses();
    DOM.searchInput.focus();
}

// Get Filtered Courses Data
function getFilteredCourses() {
    let list = COURSES_DATA.filter(course => {
        // Semester Filter
        if (AppState.selectedSemester !== 'all' && course.sem_num !== AppState.selectedSemester) {
            return false;
        }

        // Area Filter
        if (AppState.selectedArea !== 'all' && course.area_id !== AppState.selectedArea) {
            return false;
        }

        // Favorites Filter
        if (AppState.onlyFavorites && !AppState.favorites.includes(course.code)) {
            return false;
        }

        // Files Filter
        if (AppState.onlyWithFiles && (!course.existing_files || course.existing_files.length === 0)) {
            return false;
        }

        // Search Query (Code, Name, Description, Topics)
        if (AppState.searchQuery) {
            const query = AppState.searchQuery;
            const matchCode = course.code.toLowerCase().includes(query);
            const matchName = course.name.toLowerCase().includes(query);
            const matchDesc = (course.description || '').toLowerCase().includes(query);
            const matchNotes = (course.apuntes || '').toLowerCase().includes(query);
            if (!matchCode && !matchName && !matchDesc && !matchNotes) {
                return false;
            }
        }

        return true;
    });

    // Sorting
    const sortOrder = document.getElementById('selectSortOrder')?.value || 'sem_asc';
    list.sort((a, b) => {
        if (sortOrder === 'sem_asc') return a.sem_num - b.sem_num || a.code.localeCompare(b.code);
        if (sortOrder === 'sem_desc') return b.sem_num - a.sem_num || a.code.localeCompare(b.code);
        if (sortOrder === 'name_asc') return a.name.localeCompare(b.name);
        if (sortOrder === 'code_asc') return a.code.localeCompare(b.code);
        return 0;
    });

    return list;
}

// ========================================================
// VIEW 1: RENDER CARDS GRID
// ========================================================
function renderFilteredCourses() {
    const list = getFilteredCourses();
    DOM.resultsCount.textContent = `${list.length} asignaturas encontradas`;

    if (list.length === 0) {
        DOM.viewCards.innerHTML = `
            <div style="grid-column: 1 / -1; padding: 4rem 1rem; text-align: center; color: var(--text-muted);">
                <i data-lucide="inbox" style="width: 32px; height: 32px; margin-bottom: 0.5rem; opacity: 0.5;"></i>
                <div style="font-weight: 600; font-size: 1rem; color: var(--text-primary);">No se encontraron asignaturas</div>
                <div style="font-size: 0.85rem; margin-top: 0.25rem;">Intenta con otros filtros o términos de búsqueda.</div>
            </div>
        `;
        if (typeof lucide !== 'undefined') lucide.createIcons();
        return;
    }

    let html = '';
    list.forEach(c => {
        const isFav = AppState.favorites.includes(c.code);
        const prereqText = c.prereq_codes && c.prereq_codes.length > 0 
            ? `Req: ${c.prereq_codes.join(', ')}` 
            : 'Sin prerrequisito';

        html += `
            <div class="course-item-card" onclick="openCourseDetail('${c.code}')">
                <div>
                    <div class="card-header-line">
                        <span class="course-code-pill">${c.code}</span>
                        <span class="card-sem-badge">${c.sem_num}º Semestre</span>
                    </div>

                    <h3 class="card-title-text" title="${c.name}">${c.name}</h3>

                    <div class="card-prereq-text" title="${prereqText}">
                        <i data-lucide="git-branch" style="width: 12px; height: 12px;"></i>
                        <span>${prereqText}</span>
                    </div>
                </div>

                <div class="card-footer-line" onclick="event.stopPropagation()">
                    <span class="card-area-tag">${c.area_name}</span>
                    <button class="card-fav-btn ${isFav ? 'active' : ''}" onclick="toggleFavorite('${c.code}', this)" title="${isFav ? 'Quitar de Favoritos' : 'Agregar a Favoritos'}">
                        <i data-lucide="star" style="width: 15px; height: 15px; fill: ${isFav ? 'currentColor' : 'none'};"></i>
                    </button>
                </div>
            </div>
        `;
    });

    DOM.viewCards.innerHTML = html;
    if (typeof lucide !== 'undefined') lucide.createIcons();
}

// ========================================================
// VIEW 2: MALLA MATRIX VIEW (9 SEMESTRES INTERACTIVOS)
// ========================================================
function renderMatrixView() {
    let html = '';

    for (let sem = 1; sem <= 9; sem++) {
        const semCourses = COURSES_DATA.filter(c => c.sem_num === sem);
        
        html += `
            <div class="matrix-sem-col">
                <div class="matrix-sem-title">${sem}º Semestre</div>
                <div style="display: flex; flex-direction: column; gap: 0.55rem;">
        `;

        semCourses.forEach(c => {
            html += `
                <div class="matrix-cell" id="matrixCell_${c.code}" 
                     onclick="handleMatrixCellClick('${c.code}')" 
                     ondblclick="openCourseDetail('${c.code}')"
                     title="Clic para trazar correlatividades | Doble clic para ver apuntes">
                    <span class="cell-code">${c.code}</span>
                    <span class="cell-name">${c.name}</span>
                </div>
            `;
        });

        html += `
                </div>
            </div>
        `;
    }

    DOM.matrixGrid.innerHTML = html;
}

function handleMatrixCellClick(code) {
    const allCells = document.querySelectorAll('.matrix-cell');
    const targetCourse = COURSES_DATA.find(c => c.code === code);
    if (!targetCourse) return;

    // If already active, toggle off
    const cellEl = document.getElementById(`matrixCell_${code}`);
    const isAlreadySelected = cellEl && cellEl.classList.contains('selected-active');

    allCells.forEach(cell => {
        cell.classList.remove('selected-active', 'is-prereq', 'is-unlocked', 'is-dimmed');
    });

    if (isAlreadySelected) return;

    // Apply Dimming to all
    allCells.forEach(cell => cell.classList.add('is-dimmed'));

    // Highlight Target
    if (cellEl) {
        cellEl.classList.remove('is-dimmed');
        cellEl.classList.add('selected-active');
    }

    // Highlight Prerequisites (Orange/Gold)
    if (targetCourse.prereq_codes && targetCourse.prereq_codes.length > 0) {
        targetCourse.prereq_codes.forEach(pCode => {
            const pCell = document.getElementById(`matrixCell_${pCode}`);
            if (pCell) {
                pCell.classList.remove('is-dimmed');
                pCell.classList.add('is-prereq');
            }
        });
    }

    // Highlight Unlocks (Emerald Green)
    if (targetCourse.unlocks_codes && targetCourse.unlocks_codes.length > 0) {
        targetCourse.unlocks_codes.forEach(uCode => {
            const uCell = document.getElementById(`matrixCell_${uCode}`);
            if (uCell) {
                uCell.classList.remove('is-dimmed');
                uCell.classList.add('is-unlocked');
            }
        });
    }
}

function clearMatrixSelection() {
    const allCells = document.querySelectorAll('.matrix-cell');
    allCells.forEach(cell => {
        cell.classList.remove('selected-active', 'is-prereq', 'is-unlocked', 'is-dimmed');
    });
}

// ========================================================
// VIEW 3: TABLE VIEW
// ========================================================
function renderTableView() {
    const list = getFilteredCourses();
    let html = '';

    list.forEach(c => {
        const prereqs = (c.prereq_codes && c.prereq_codes.length > 0) ? c.prereq_codes.join(', ') : '—';
        const fileCount = c.existing_files ? c.existing_files.length : 0;
        
        html += `
            <tr onclick="openCourseDetail('${c.code}')" style="cursor: pointer;">
                <td><span class="card-sem-badge">${c.sem_num}º</span></td>
                <td><span class="course-code-pill">${c.code}</span></td>
                <td style="font-weight: 600;">${c.name}</td>
                <td><span class="card-area-tag">${c.area_name}</span></td>
                <td style="color: var(--text-muted); font-size: 0.78rem;">${prereqs}</td>
                <td>
                    <span style="font-size: 0.75rem; color: var(--text-muted);">
                        ${fileCount > 0 ? `${fileCount} archivos` : 'Apuntes'}
                    </span>
                </td>
            </tr>
        `;
    });

    DOM.tableBody.innerHTML = html;
}

// ========================================================
// FAVORITES SYSTEM (PERSISTENT IN LOCALSTORAGE)
// ========================================================
function toggleFavorite(code, btnElement) {
    const index = AppState.favorites.indexOf(code);
    if (index > -1) {
        AppState.favorites.splice(index, 1);
        if (btnElement) {
            btnElement.classList.remove('active');
            const svg = btnElement.querySelector('svg');
            if (svg) svg.style.fill = 'none';
        }
        showToast(`Eliminado de favoritos: ${code}`);
    } else {
        AppState.favorites.push(code);
        if (btnElement) {
            btnElement.classList.add('active');
            const svg = btnElement.querySelector('svg');
            if (svg) svg.style.fill = 'currentColor';
        }
        showToast(`Agregado a favoritos: ${code}`);
    }

    localStorage.setItem('unior_favorites', JSON.stringify(AppState.favorites));

    if (AppState.onlyFavorites) {
        renderFilteredCourses();
    }
}

function toggleCurrentDetailFav() {
    if (!AppState.currentCourse) return;
    const btn = document.getElementById('btnDetailFav');
    toggleFavorite(AppState.currentCourse.code, btn);
}

// ========================================================
// MASTER-GRADE COURSE DETAIL & NOTES VIEWER ENGINE
// ========================================================
function openCourseDetail(code) {
    const course = COURSES_DATA.find(c => c.code === code);
    if (!course) return;

    AppState.currentCourse = course;
    window.location.hash = course.code;

    // Reset Reader Modifiers
    AppState.isLargeFont = false;
    AppState.isFocusMode = false;
    document.getElementById('detailMainGrid')?.classList.remove('focus-mode-active');
    document.getElementById('detailNotesContainer')?.classList.remove('reader-large-font');

    // Badges & Title
    document.getElementById('detailCodeBadge').textContent = course.code;
    document.getElementById('detailSemBadge').textContent = `${course.sem_num}º Semestre`;
    document.getElementById('detailAreaBadge').textContent = course.area_name;
    document.getElementById('detailCourseTitle').textContent = course.name;

    // Favorite Button State
    const isFav = AppState.favorites.includes(course.code);
    const favBtn = document.getElementById('btnDetailFav');
    favBtn.classList.toggle('active', isFav);
    const favIcon = favBtn.querySelector('svg');
    if (favIcon) favIcon.style.fill = isFav ? 'currentColor' : 'none';

    // README Raw Link
    const readmeBtn = document.getElementById('detailRawReadmeLink');
    if (readmeBtn) {
        readmeBtn.href = `${course.folder_path}/README.md`;
    }

    // Sidebar Meta
    document.getElementById('sidebarSemestre').textContent = `${course.sem_num}º Semestre`;
    document.getElementById('sidebarArea').textContent = course.area_name;
    const prereqStr = (course.prereq_codes && course.prereq_codes.length > 0) 
        ? course.prereq_codes.join(', ') 
        : 'Ninguno (1º Semestre)';
    document.getElementById('sidebarPrereq').textContent = prereqStr;
    document.getElementById('sidebarDescription').textContent = course.description || 'Sin descripción adicional.';

    // Render Topic Tabs & Default Overview Presentation
    renderTopicTabs(course);
    selectCourseTopic('overview');

    // Populate Files List with Extension Badges
    const filesContainer = document.getElementById('detailFilesContainer');
    filesContainer.innerHTML = '';
    if (course.existing_files && course.existing_files.length > 0) {
        course.existing_files.forEach(file => {
            const encFile = encodeURIComponent(file);
            const ext = getFileExtension(file);
            filesContainer.innerHTML += `
                <a href="${course.folder_path}/${encFile}" target="_blank" class="file-row">
                    <div class="file-info-group">
                        <span class="file-ext-badge">${ext}</span>
                        <span style="font-weight: 500;">${file}</span>
                    </div>
                    <i data-lucide="download" style="width: 14px; height: 14px; color: var(--text-muted);"></i>
                </a>
            `;
        });
    } else {
        filesContainer.innerHTML = '<div style="font-size: 0.8rem; color: var(--text-muted);">No hay archivos adjuntos específicos en esta asignatura.</div>';
    }

    // Populate Dirs List
    const dirsContainer = document.getElementById('detailDirsContainer');
    dirsContainer.innerHTML = '';
    if (course.existing_dirs && course.existing_dirs.length > 0) {
        course.existing_dirs.forEach(dir => {
            const encDir = encodeURIComponent(dir);
            dirsContainer.innerHTML += `
                <a href="${course.folder_path}/${encDir}" target="_blank" class="file-row">
                    <div class="file-info-group">
                        <span class="file-ext-badge" style="color: var(--accent);">DIR</span>
                        <span style="font-weight: 500;">${dir}/</span>
                    </div>
                    <i data-lucide="folder" style="width: 14px; height: 14px; color: var(--accent);"></i>
                </a>
            `;
        });
    } else {
        dirsContainer.innerHTML = '<div style="font-size: 0.8rem; color: var(--text-muted);">No hay carpetas adicionales registradas.</div>';
    }

    // Personal Notes
    const savedNote = localStorage.getItem(`unior_note_${course.code}`) || '';
    const notepadEl = document.getElementById('coursePersonalNotepad');
    notepadEl.value = savedNote;
    updateNotepadStats(savedNote);

    // Prerequisite Graph
    renderDetailPrereqTree(course);

    // Update Pagination
    updateDetailPagination(course);

    // Default Tab
    switchDetailTab('notes');

    // Switch View Pane
    DOM.paneDashboard.style.display = 'none';
    DOM.paneDetail.classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (typeof lucide !== 'undefined') lucide.createIcons();
}

function closeCourseDetail() {
    DOM.paneDetail.classList.remove('active');
    DOM.paneDashboard.style.display = 'block';
    history.pushState("", document.title, window.location.pathname + window.location.search);
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function showDashboardView() {
    closeCourseDetail();
    switchMainView('cards');
}

function switchDetailTab(tabId) {
    document.querySelectorAll('.tab-btn-clean').forEach(btn => btn.classList.remove('active'));
    document.getElementById('tabContentNotes').style.display = 'none';
    document.getElementById('tabContentFiles').style.display = 'none';
    document.getElementById('tabContentNotepad').style.display = 'none';
    document.getElementById('tabContentGraph').style.display = 'none';

    if (tabId === 'notes') {
        document.getElementById('tabBtnNotes').classList.add('active');
        document.getElementById('tabContentNotes').style.display = 'block';
    } else if (tabId === 'files') {
        document.getElementById('tabBtnFiles').classList.add('active');
        document.getElementById('tabContentFiles').style.display = 'block';
    } else if (tabId === 'notepad') {
        document.getElementById('tabBtnNotepad').classList.add('active');
        document.getElementById('tabContentNotepad').style.display = 'block';
    } else if (tabId === 'graph') {
        document.getElementById('tabBtnGraph').classList.add('active');
        document.getElementById('tabContentGraph').style.display = 'block';
    }

    if (typeof lucide !== 'undefined') lucide.createIcons();
}

// Topic Tabs Selector Engine
function renderTopicTabs(course) {
    const container = document.getElementById('topicTabsContainer');
    const bar = document.getElementById('topicTabsBar');
    if (!container || !bar) return;

    const temas = course.temas || [];
    if (temas.length === 0) {
        bar.style.display = 'none';
        return;
    }

    bar.style.display = 'flex';

    let html = `
        <button class="topic-tab-pill active" id="tabTopic_overview" onclick="selectCourseTopic('overview')">
            <i data-lucide="compass" style="width: 13px; height: 13px;"></i>
            <span>Presentación del Curso</span>
        </button>
    `;

    temas.forEach(t => {
        html += `
            <button class="topic-tab-pill" id="tabTopic_${t.num}" onclick="selectCourseTopic(${t.num})" title="${t.title}">
                <span>Tema ${t.num}</span>
            </button>
        `;
    });

    html += `
        <button class="topic-tab-pill" id="tabTopic_all" onclick="selectCourseTopic('all')" title="Ver todos los temas juntos">
            <i data-lucide="layers" style="width: 12px; height: 12px;"></i>
            <span>Ver Todos (${temas.length})</span>
        </button>
    `;

    container.innerHTML = html;
    if (typeof lucide !== 'undefined') lucide.createIcons();
}

function renderCourseOverview(course) {
    const temas = course.temas || [];
    const prereqStr = (course.prereq_codes && course.prereq_codes.length > 0) 
        ? course.prereq_codes.join(', ') 
        : 'Ninguno (1º Semestre)';

    let roadmapCardsHtml = '';
    temas.forEach(t => {
        roadmapCardsHtml += `
            <div class="roadmap-unit-card" onclick="selectCourseTopic(${t.num})">
                <div>
                    <div class="roadmap-unit-header">
                        <span class="unit-card-badge">Tema ${t.num}</span>
                        <i data-lucide="book-open" style="width: 14px; height: 14px; color: var(--accent);"></i>
                    </div>
                    <h3 class="unit-card-title">${t.title}</h3>
                    <p class="unit-card-desc">Accede a los apuntes estructurados, tablas comparativas, fórmulas y banco de preguntas de auto-evaluación.</p>
                </div>
                <div class="unit-card-action">
                    <span>Estudiar este Tema</span>
                    <i data-lucide="arrow-right" style="width: 13px; height: 13px;"></i>
                </div>
            </div>
        `;
    });

    return `
        <div class="course-overview-container">
            <!-- Hero Presentation Banner -->
            <div class="course-overview-hero">
                <div class="overview-pill-label">
                    <span class="dot-indicator"></span>
                    <span>PLAN 2017 · INGENIERÍA DE SISTEMAS UNIOR</span>
                </div>

                <h2 class="overview-course-name">${course.code} · ${course.name}</h2>

                <p class="overview-course-desc">
                    ${course.description || 'Programa de estudios y banco de apuntes académicos de la carrera de Ingeniería de Sistemas de la Universidad Privada de Oruro (UNIOR).'}
                </p>

                <!-- 4 Metrics Boxes -->
                <div class="overview-metrics-grid">
                    <div class="overview-metric-box">
                        <span class="overview-metric-label">Semestre Lectivo</span>
                        <span class="overview-metric-value">
                            <i data-lucide="calendar" style="width: 14px; height: 14px; color: var(--accent);"></i>
                            ${course.sem_num}º Semestre
                        </span>
                    </div>
                    <div class="overview-metric-box">
                        <span class="overview-metric-label">Área Curricular</span>
                        <span class="overview-metric-value">
                            <i data-lucide="layers" style="width: 14px; height: 14px; color: var(--gold);"></i>
                            ${course.area_name}
                        </span>
                    </div>
                    <div class="overview-metric-box">
                        <span class="overview-metric-label">Prerrequisitos</span>
                        <span class="overview-metric-value" style="font-size: 0.85rem;">
                            <i data-lucide="git-branch" style="width: 14px; height: 14px; color: var(--emerald);"></i>
                            ${prereqStr}
                        </span>
                    </div>
                    <div class="overview-metric-box">
                        <span class="overview-metric-label">Unidades Desarrolladas</span>
                        <span class="overview-metric-value">
                            <i data-lucide="book-open" style="width: 14px; height: 14px; color: var(--accent);"></i>
                            ${temas.length} Temas Clave
                        </span>
                    </div>
                </div>
            </div>

            <!-- Roadmap Grid of Topics -->
            <div class="course-roadmap-section">
                <div class="roadmap-section-title">
                    <i data-lucide="layout-grid" style="width: 16px; height: 16px; color: var(--accent);"></i>
                    <span>Mapa de Unidades Temáticas del Curso</span>
                </div>
                <div class="course-roadmap-grid">
                    ${roadmapCardsHtml}
                </div>
            </div>
        </div>
    `;
}

function selectCourseTopic(topicId) {
    if (!AppState.currentCourse) return;
    const course = AppState.currentCourse;
    const notesContainer = document.getElementById('detailNotesContainer');

    // Update active tab button
    document.querySelectorAll('.topic-tab-pill').forEach(btn => btn.classList.remove('active'));
    const activeBtn = document.getElementById(`tabTopic_${topicId}`);
    if (activeBtn) activeBtn.classList.add('active');

    let readingMin = 5;
    let unitLabel = '';

    if (topicId === 'overview') {
        notesContainer.innerHTML = renderCourseOverview(course);
        readingMin = 2;
        unitLabel = `Presentación · ${(course.temas || []).length} temas`;
        
        // Build TOC for all temas
        const tocItems = (course.temas || []).map(t => ({
            id: `topic-unit-${t.num}`,
            num: t.num,
            title: t.title
        }));
        renderTableOfContents(tocItems);
    } else if (topicId === 'all') {
        const { html, toc, wordCount, topicsCount } = parseMarkdownToHTMLWithTOC(course.apuntes);
        notesContainer.innerHTML = html;
        readingMin = Math.max(1, Math.ceil(wordCount / 180));
        unitLabel = `${topicsCount} temas en el apunte`;
        renderTableOfContents(toc);
    } else {
        const targetTema = (course.temas || []).find(t => t.num === topicId);
        if (targetTema) {
            const parsed = parseSingleTopicMarkdown(targetTema);
            notesContainer.innerHTML = parsed.html;
            readingMin = Math.max(1, Math.ceil(parsed.wordCount / 180));
            unitLabel = `Tema ${targetTema.num} de ${(course.temas || []).length}`;
            
            // Build TOC with all topics
            const tocItems = (course.temas || []).map(t => ({
                id: `topic-unit-${t.num}`,
                num: t.num,
                title: t.title
            }));
            renderTableOfContents(tocItems);
        }
    }

    // KaTeX Math Rendering
    if (typeof renderMathInElement === 'function') {
        renderMathInElement(notesContainer, {
            delimiters: [
                {left: '$$', right: '$$', display: true},
                {left: '$', right: '$', display: false}
            ],
            throwOnError: false
        });
    }

    // Update Reader Stats
    document.getElementById('readerReadingTime').textContent = `Lectura estimada: ${readingMin} min`;
    document.getElementById('readerUnitsCount').textContent = unitLabel;

    if (typeof lucide !== 'undefined') lucide.createIcons();
}

function parseSingleTopicMarkdown(tema) {
    let md = tema.content || '';
    const wordCount = md.trim().split(/\s+/).length;

    // Header Banner Card
    let bannerHtml = `
        <div class="topic-banner-header" id="topic-unit-${tema.num}">
            <div class="topic-banner-number">Unidad Temática · Tema ${tema.num}</div>
            <h2 class="topic-banner-title">${tema.title}</h2>
        </div>
    `;

    // Filter out duplicate top title lines
    let lines = md.split('\n');
    if (lines.length > 0 && lines[0].startsWith('# ')) {
        lines.shift();
    }
    if (lines.length > 0 && lines[0].toLowerCase().includes('materia:')) {
        lines.shift();
    }

    let cleanMd = lines.join('\n').trim();

    // Parse Markdown
    const { html } = parseMarkdownToHTMLWithTOC(cleanMd);

    return {
        html: bannerHtml + html,
        wordCount: wordCount
    };
}

// Table of Contents (TOC) Renderer
function renderTableOfContents(tocList) {
    const tocContainer = document.getElementById('detailTocContainer');
    if (!tocContainer) return;

    if (!tocList || tocList.length === 0) {
        tocContainer.innerHTML = '<span style="font-size: 0.76rem; color: var(--text-muted); padding: 0.5rem 0;">Sin temas adicionales.</span>';
        return;
    }

    let tocHtml = '';
    tocList.forEach((item) => {
        tocHtml += `
            <a href="#${item.id}" class="toc-link-item" onclick="handleTocClick(${item.num}, '${item.id}', event)">
                <span style="color: var(--accent); font-weight: 700; margin-right: 0.35rem;">${item.num}.</span>
                <span>${item.title}</span>
            </a>
        `;
    });
    tocContainer.innerHTML = tocHtml;
}

function handleTocClick(topicNum, topicId, e) {
    if (e) e.preventDefault();
    if (AppState.currentCourse && AppState.currentCourse.temas && AppState.currentCourse.temas.length > 0) {
        selectCourseTopic(topicNum);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
        smoothScrollToTopic(topicId, e);
    }
}

function smoothScrollToTopic(topicId, e) {
    if (e) e.preventDefault();
    const el = document.getElementById(topicId);
    if (el) {
        const yOffset = -80; // Account for sticky top navbar
        const y = el.getBoundingClientRect().top + window.pageYOffset + yOffset;
        window.scrollTo({ top: y, behavior: 'smooth' });
    }
}

// Reader Toolbar Actions
function toggleReaderFontSize() {
    AppState.isLargeFont = !AppState.isLargeFont;
    const notesEl = document.getElementById('detailNotesContainer');
    const btn = document.getElementById('btnFontSizeToggle');
    if (notesEl) {
        notesEl.classList.toggle('reader-large-font', AppState.isLargeFont);
    }
    if (btn) {
        btn.classList.toggle('active', AppState.isLargeFont);
    }
}

function toggleFocusMode() {
    AppState.isFocusMode = !AppState.isFocusMode;
    const grid = document.getElementById('detailMainGrid');
    const btn = document.getElementById('btnFocusMode');
    if (grid) {
        grid.classList.toggle('focus-mode-active', AppState.isFocusMode);
    }
    if (btn) {
        btn.classList.toggle('active', AppState.isFocusMode);
    }
    showToast(AppState.isFocusMode ? 'Modo Enfoque Activado' : 'Modo Estándar');
}

function copyCurrentNotesMarkdown() {
    if (!AppState.currentCourse || !AppState.currentCourse.apuntes) return;
    navigator.clipboard.writeText(AppState.currentCourse.apuntes).then(() => {
        showToast('Apuntes completos copiados al portapapeles');
        const label = document.getElementById('btnCopyNotesLabel');
        if (label) {
            label.textContent = '¡Copiado!';
            setTimeout(() => label.textContent = 'Copiar', 2000);
        }
    });
}

// Personal Notepad Functions
function savePersonalNotes() {
    if (!AppState.currentCourse) return;
    const content = document.getElementById('coursePersonalNotepad').value;
    localStorage.setItem(`unior_note_${AppState.currentCourse.code}`, content);
    document.getElementById('notepadSaveStatus').textContent = 'Guardado ' + new Date().toLocaleTimeString();
    updateNotepadStats(content);
}

function updateNotepadStats(text) {
    const trimmed = text.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const chars = text.length;
    const statsEl = document.getElementById('notepadWordCount');
    if (statsEl) {
        statsEl.textContent = `${words} palabras · ${chars} caracteres`;
    }
}

function exportPersonalNoteAsTxt() {
    if (!AppState.currentCourse) return;
    const content = document.getElementById('coursePersonalNotepad').value;
    if (!content.trim()) {
        showToast('El cuaderno de notas está vacío.');
        return;
    }
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${AppState.currentCourse.code}_Mis_Notas.txt`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('Archivo de notas descargado');
}

function clearPersonalNote() {
    if (!AppState.currentCourse) return;
    if (confirm(`¿Estás seguro de borrar las notas de ${AppState.currentCourse.code}?`)) {
        document.getElementById('coursePersonalNotepad').value = '';
        localStorage.removeItem(`unior_note_${AppState.currentCourse.code}`);
        updateNotepadStats('');
        document.getElementById('notepadSaveStatus').textContent = 'Notas eliminadas';
        showToast('Notas borradas.');
    }
}

function renderDetailPrereqTree(course) {
    const container = document.getElementById('detailPrereqTreeContainer');
    let treeHtml = '<div style="display: flex; flex-direction: column; gap: 1.25rem; font-size: 0.82rem;">';

    // Prerequisites
    treeHtml += '<div><div style="color: var(--gold); font-weight: 700; margin-bottom: 0.5rem; display: flex; align-items: center; gap: 0.35rem;"><i data-lucide="corner-left-down" style="width: 14px; height: 14px;"></i> Prerrequisitos requeridos:</div><div style="display: flex; gap: 0.6rem; flex-wrap: wrap;">';
    if (course.prereq_codes && course.prereq_codes.length > 0) {
        course.prereq_codes.forEach(pCode => {
            const pCourse = COURSES_DATA.find(c => c.code === pCode);
            if (pCourse) {
                treeHtml += `
                    <div class="matrix-cell is-prereq" onclick="openCourseDetail('${pCourse.code}')" style="min-width: 150px;">
                        <span class="cell-code">${pCourse.code}</span>
                        <span class="cell-name">${pCourse.name}</span>
                    </div>
                `;
            }
        });
    } else {
        treeHtml += '<span style="color: var(--text-muted); font-style: italic;">Sin prerrequisitos (Asignatura de 1º Semestre o troncal directa).</span>';
    }
    treeHtml += '</div></div>';

    // Unlocks
    treeHtml += '<div><div style="color: var(--emerald); font-weight: 700; margin-bottom: 0.5rem; display: flex; align-items: center; gap: 0.35rem;"><i data-lucide="corner-right-up" style="width: 14px; height: 14px;"></i> Asignaturas que desbloquea a futuro:</div><div style="display: flex; gap: 0.6rem; flex-wrap: wrap;">';
    if (course.unlocks_codes && course.unlocks_codes.length > 0) {
        course.unlocks_codes.forEach(uCode => {
            const uCourse = COURSES_DATA.find(c => c.code === uCode);
            if (uCourse) {
                treeHtml += `
                    <div class="matrix-cell is-unlocked" onclick="openCourseDetail('${uCourse.code}')" style="min-width: 150px;">
                        <span class="cell-code">${uCourse.code}</span>
                        <span class="cell-name">${uCourse.name}</span>
                    </div>
                `;
            }
        });
    } else {
        treeHtml += '<span style="color: var(--text-muted); font-style: italic;">Materia terminal de especialidad (No es requisito de semestres posteriores).</span>';
    }
    treeHtml += '</div></div>';

    treeHtml += '</div>';
    container.innerHTML = treeHtml;
}

function updateDetailPagination(course) {
    const index = COURSES_DATA.findIndex(c => c.code === course.code);
    document.getElementById('btnPrevCourse').disabled = (index <= 0);
    document.getElementById('btnNextCourse').disabled = (index >= COURSES_DATA.length - 1);
}

function navigateCourse(delta) {
    if (!AppState.currentCourse) return;
    const index = COURSES_DATA.findIndex(c => c.code === AppState.currentCourse.code);
    const targetIndex = index + delta;
    if (targetIndex >= 0 && targetIndex < COURSES_DATA.length) {
        openCourseDetail(COURSES_DATA[targetIndex].code);
    }
}

function copyDetailLink() {
    if (!AppState.currentCourse) return;
    const url = `${window.location.origin}${window.location.pathname}#${AppState.currentCourse.code}`;
    navigator.clipboard.writeText(url).then(() => {
        showToast('Enlace permanente copiado al portapapeles');
    });
}

// ========================================================
// COMMAND PALETTE / SPOTLIGHT SEARCH MODAL (Ctrl + K)
// ========================================================
function openSpotlightModal() {
    DOM.spotlightModal.classList.add('open');
    DOM.spotlightInput.value = '';
    AppState.spotlightIndex = 0;
    renderSpotlightResults('');
    setTimeout(() => DOM.spotlightInput.focus(), 50);
}

function closeSpotlightModal() {
    DOM.spotlightModal.classList.remove('open');
}

function handleSpotlightBackdropClick(e) {
    if (e.target === DOM.spotlightModal) closeSpotlightModal();
}

function handleSpotlightInput() {
    const query = DOM.spotlightInput.value.trim().toLowerCase();
    AppState.spotlightIndex = 0;
    renderSpotlightResults(query);
}

function renderSpotlightResults(query) {
    let results = [];

    if (!query) {
        COURSES_DATA.slice(0, 6).forEach(c => {
            results.push({
                type: 'course',
                code: c.code,
                title: `${c.code} · ${c.name}`,
                desc: `${c.sem_num}º Semestre · ${c.area_name}`,
                action: () => { closeSpotlightModal(); openCourseDetail(c.code); }
            });
        });
    } else {
        COURSES_DATA.forEach(c => {
            const matchName = c.name.toLowerCase().includes(query);
            const matchCode = c.code.toLowerCase().includes(query);
            const matchDesc = (c.description || '').toLowerCase().includes(query);
            const matchApuntes = (c.apuntes || '').toLowerCase().includes(query);

            if (matchName || matchCode || matchDesc || matchApuntes) {
                results.push({
                    type: 'course',
                    code: c.code,
                    title: `${c.code} · ${c.name}`,
                    desc: `${c.sem_num}º Semestre · ${c.area_name}`,
                    action: () => { closeSpotlightModal(); openCourseDetail(c.code); }
                });
            }
        });
    }

    AppState.spotlightResults = results;

    if (results.length === 0) {
        DOM.spotlightResults.innerHTML = '<div style="padding: 1.5rem; text-align: center; color: var(--text-muted); font-size: 0.8rem;">Sin resultados para esa búsqueda</div>';
        return;
    }

    let html = '';
    results.forEach((r, idx) => {
        const isSelected = idx === AppState.spotlightIndex ? 'highlighted' : '';
        html += `
            <div class="spotlight-item ${isSelected}" onclick="executeSpotlightResult(${idx})">
                <div>
                    <div style="font-weight: 600; font-size: 0.82rem;">${r.title}</div>
                    <div style="font-size: 0.72rem; color: var(--text-muted);">${r.desc}</div>
                </div>
            </div>
        `;
    });
    DOM.spotlightResults.innerHTML = html;
}

function executeSpotlightResult(index) {
    if (AppState.spotlightResults[index]) {
        AppState.spotlightResults[index].action();
    }
}

function handleSpotlightKeydown(e) {
    if (e.key === 'Escape') {
        closeSpotlightModal();
        return;
    }

    if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (AppState.spotlightResults.length > 0) {
            AppState.spotlightIndex = (AppState.spotlightIndex + 1) % AppState.spotlightResults.length;
            renderSpotlightResults(DOM.spotlightInput.value.trim().toLowerCase());
        }
        return;
    }

    if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (AppState.spotlightResults.length > 0) {
            AppState.spotlightIndex = (AppState.spotlightIndex - 1 + AppState.spotlightResults.length) % AppState.spotlightResults.length;
            renderSpotlightResults(DOM.spotlightInput.value.trim().toLowerCase());
        }
        return;
    }

    if (e.key === 'Enter') {
        e.preventDefault();
        executeSpotlightResult(AppState.spotlightIndex);
    }
}

function initKeyboardShortcuts() {
    window.addEventListener('keydown', (e) => {
        // Ctrl + K or Cmd + K
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
            e.preventDefault();
            openSpotlightModal();
        }
        // ESC closes detail or modal
        if (e.key === 'Escape') {
            if (DOM.spotlightModal.classList.contains('open')) {
                closeSpotlightModal();
            }
        }
    });
}

function checkUrlHashNavigation() {
    const hash = window.location.hash.replace('#', '').trim();
    if (hash) {
        const match = COURSES_DATA.find(c => c.code.toLowerCase() === hash.toLowerCase());
        if (match) openCourseDetail(match.code);
    }
}

// Toast System
function showToast(message) {
    const toast = document.createElement('div');
    toast.className = 'toast-pill';
    toast.textContent = message;
    DOM.toastShelf.appendChild(toast);

    setTimeout(() => {
        toast.style.transition = 'opacity 0.2s ease';
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 200);
    }, 2500);
}

// ========================================================
// MASTER-GRADE MARKDOWN & KATEX PARSER ENGINE
// ========================================================
function parseMarkdownToHTMLWithTOC(mdText) {
    if (!mdText) {
        return {
            html: '<p style="color: var(--text-muted); font-size: 0.85rem;">No hay apuntes registrados en esta asignatura.</p>',
            toc: [],
            wordCount: 0,
            topicsCount: 0
        };
    }
    
    let lines = mdText.split('\n');
    let resultLines = [];
    let inList = false;
    let inOrderList = false;
    let inTable = false;
    let inCodeBlock = false;
    let codeLanguage = 'text';
    let codeContent = [];
    let tableRows = [];
    let tocList = [];
    let seenTopicKeys = new Set();
    let topicIndex = 0;
    
    const wordCount = mdText.trim().split(/\s+/).length;

    for (let i = 0; i < lines.length; i++) {
        let rawLine = lines[i];
        let line = rawLine.trim();
        
        // Code blocks ```lang
        if (line.startsWith('```')) {
            if (inCodeBlock) {
                const fullCodeEscaped = codeContent.join('\n');
                resultLines.push(`
                    <div class="code-wrapper-box">
                        <div class="code-header-bar">
                            <span class="code-lang-label">${codeLanguage}</span>
                            <button class="copy-code-btn" onclick="copyCodeSnippet(this)">Copiar</button>
                        </div>
                        <pre><code class="language-${codeLanguage}">${fullCodeEscaped}</code></pre>
                    </div>
                `);
                inCodeBlock = false;
                codeContent = [];
            } else {
                codeLanguage = line.replace('```', '').trim() || 'codigo';
                inCodeBlock = true;
                codeContent = [];
            }
            continue;
        }
        
        if (inCodeBlock) {
            let escaped = rawLine.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
            codeContent.push(escaped);
            continue;
        }

        // Tables | ... |
        if (line.startsWith('|') && line.endsWith('|')) {
            if (inList) { resultLines.push('</ul>'); inList = false; }
            if (inOrderList) { resultLines.push('</ol>'); inOrderList = false; }
            if (!inTable) { inTable = true; tableRows = []; }
            tableRows.push(line);
            continue;
        } else {
            if (inTable) {
                resultLines.push(renderHTMLTable(tableRows));
                inTable = false;
                tableRows = [];
            }
        }
        
        // Horizontal Rule ---
        if (line === '---') {
            if (inList) { resultLines.push('</ul>'); inList = false; }
            if (inOrderList) { resultLines.push('</ol>'); inOrderList = false; }
            resultLines.push('<hr style="border: none; height: 1px; background: var(--border); margin: 1.5rem 0;">');
            continue;
        }

        // Blockquotes
        if (line.startsWith('>')) {
            if (inList) { resultLines.push('</ul>'); inList = false; }
            if (inOrderList) { resultLines.push('</ol>'); inOrderList = false; }
            let content = parseInlineStyles(line.replace(/^>\s?/, ''));
            let blockClass = 'note-standard';
            if (line.toLowerCase().includes('tip') || line.toLowerCase().includes('práctica')) blockClass = 'note-tip';
            if (line.toLowerCase().includes('nota') || line.toLowerCase().includes('importante')) blockClass = 'note-info';
            resultLines.push(`<blockquote class="${blockClass}">${content}</blockquote>`);
            continue;
        }

        // Headers
        let headerMatch = line.match(/^(\#{1,6})\s+(.*)$/);
        if (headerMatch) {
            if (inList) { resultLines.push('</ul>'); inList = false; }
            if (inOrderList) { resultLines.push('</ol>'); inOrderList = false; }
            let level = headerMatch[1].length;
            let rawTitle = headerMatch[2].trim();
            let cleanTitle = parseInlineStyles(rawTitle);

            // Clean title string for matching and TOC display
            let pureText = rawTitle
                .replace(/[💻📂📁📚🏫🎯⚡🚀📖🔍✅❌]/g, '')
                .replace(/\*\*(.*?)\*\*/g, '$1')
                .replace(/\*(.*?)\*/g, '$1')
                .replace(/`(.*?)`/g, '$1')
                .replace(/^\d+\.\d+\s+/, '')
                .trim();

            let lowerPure = pureText.toLowerCase();

            // Detect if this header is a Real Unit / Topic
            const topicMatch = pureText.match(/(?:Tema|Unidad|M[oó]dulo|Cap[ií]tulo|Laboratorio|Pr[aá]ctica)\s*#?\s*(\d+)[:\s\-]*(.*)/i);

            // Skip administrative / boilerplate headers
            const isIgnoredHeader = lowerPure.startsWith('carrera:') || 
                                   lowerPure.startsWith('materia:') || 
                                   lowerPure.startsWith('universidad') ||
                                   lowerPure.includes('ficha técnica') ||
                                   lowerPure.includes('archivos y tareas') || 
                                   lowerPure.includes('apuntes y conceptos') || 
                                   lowerPure.includes('recursos recomendados') || 
                                   lowerPure.includes('bibliograf') || 
                                   lowerPure.includes('ruta de aprendizaje');

            if (topicMatch && !isIgnoredHeader) {
                const topicNum = parseInt(topicMatch[1], 10);
                const topicDesc = topicMatch[2].trim();
                const topicKey = `topic_${topicNum}`;
                const topicId = `topic-unit-${topicNum}`;

                if (!seenTopicKeys.has(topicKey)) {
                    seenTopicKeys.add(topicKey);
                    topicIndex++;
                    const displayTitle = topicDesc ? `Tema ${topicNum}: ${topicDesc}` : `Tema ${topicNum}`;
                    tocList.push({ id: topicId, num: topicNum, title: displayTitle });
                }

                resultLines.push(`
                    <div class="unit-topic-box" id="${topicId}">
                        <h4>
                            <span class="topic-tag-badge">Tema ${topicNum}</span>
                            <span>${topicDesc ? topicDesc : cleanTitle}</span>
                        </h4>
                    </div>
                `);
            } else if (level === 1) {
                resultLines.push(`<h3 style="font-size: 1.35rem; font-weight: 800; color: var(--text-primary); margin: 1.5rem 0 0.5rem 0;">${cleanTitle}</h3>`);
            } else if (level === 2) {
                resultLines.push(`<h4 style="font-size: 1.15rem; font-weight: 700; color: var(--text-primary); margin: 1.25rem 0 0.4rem 0;">${cleanTitle}</h4>`);
            } else if (level === 3) {
                resultLines.push(`<h5 style="font-size: 1rem; font-weight: 700; color: var(--gold); margin: 1.1rem 0 0.35rem 0;">${cleanTitle}</h5>`);
            } else if (level === 4) {
                resultLines.push(`<h5 style="font-size: 0.95rem; font-weight: 600; color: var(--text-primary); margin: 0.9rem 0 0.3rem 0;">${cleanTitle}</h5>`);
            } else {
                resultLines.push(`<h6 style="font-size: 0.88rem; font-weight: 600; color: var(--text-secondary); margin: 0.75rem 0 0.25rem 0;">${cleanTitle}</h6>`);
            }
            continue;
        }

        // Ordered List
        let numMatch = line.match(/^(\d+)\.\s+(.*)$/);
        if (numMatch) {
            if (inList) { resultLines.push('</ul>'); inList = false; }
            if (!inOrderList) { resultLines.push('<ol>'); inOrderList = true; }
            resultLines.push(`<li>${parseInlineStyles(numMatch[2])}</li>`);
            continue;
        }

        // Unordered List
        if (line.startsWith('*') || line.startsWith('-')) {
            if (inOrderList) { resultLines.push('</ol>'); inOrderList = false; }
            if (!inList) { resultLines.push('<ul>'); inList = true; }
            let rawContent = line.replace(/^[*+-]\s+/, '');
            let content = parseInlineStyles(rawContent);
            if (rawContent.toLowerCase().includes('respuesta:') || rawContent.toLowerCase().includes('respuesta correcta:')) {
                resultLines.push(`<li style="list-style: none; margin: 0.35rem 0;"><div class="quiz-answer-box"><i data-lucide="check-circle-2" style="width: 13px; height: 13px; color: var(--emerald); display: inline-block; vertical-align: middle; margin-right: 0.3rem;"></i> ${content}</div></li>`);
            } else {
                resultLines.push(`<li>${content}</li>`);
            }
            continue;
        }

        // Close open lists
        if (inList) { resultLines.push('</ul>'); inList = false; }
        if (inOrderList) { resultLines.push('</ol>'); inOrderList = false; }

        if (line !== '') {
            resultLines.push(`<p>${parseInlineStyles(rawLine)}</p>`);
        }
    }

    if (inCodeBlock) {
        const fullCodeEscaped = codeContent.join('\n');
        resultLines.push(`
            <div class="code-wrapper-box">
                <div class="code-header-bar">
                    <span class="code-lang-label">${codeLanguage}</span>
                    <button class="copy-code-btn" onclick="copyCodeSnippet(this)">Copiar</button>
                </div>
                <pre><code class="language-${codeLanguage}">${fullCodeEscaped}</code></pre>
            </div>
        `);
    }
    if (inTable) resultLines.push(renderHTMLTable(tableRows));
    if (inList) resultLines.push('</ul>');
    if (inOrderList) resultLines.push('</ol>');
    
    function parseInlineStyles(text) {
        let t = text;
        t = t.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        t = t.replace(/__(.*?)__/g, '<strong>$1</strong>');
        t = t.replace(/`(.*?)`/g, '<code class="inline-code">$1</code>');
        return t;
    }

    function renderHTMLTable(rows) {
        if (rows.length < 1) return '';
        let tableHtml = '<div style="width: 100%; overflow-x: auto; margin: 1rem 0;"><table class="minimal-table">';
        for (let r = 0; r < rows.length; r++) {
            let cols = rows[r].split('|').map(c => c.trim()).filter((c, idx, arr) => idx > 0 && idx < arr.length - 1);
            if (rows[r].replace(/[\s|:\-]/g, '') === '') continue;
            let parsedCols = cols.map(c => parseInlineStyles(c));
            if (r === 0) {
                tableHtml += '<thead><tr>' + parsedCols.map(c => '<th>' + c + '</th>').join('') + '</tr></thead><tbody>';
            } else {
                tableHtml += '<tr>' + parsedCols.map(c => '<td>' + c + '</td>').join('') + '</tr>';
            }
        }
        tableHtml += '</tbody></table></div>';
        return tableHtml;
    }
    
    return {
        html: resultLines.join('\n'),
        toc: tocList,
        wordCount: wordCount,
        topicsCount: tocList.length
    };
}

window.copyCodeSnippet = function(btn) {
    const wrapper = btn.closest('.code-wrapper-box');
    const code = wrapper ? wrapper.querySelector('code') : null;
    if (!code) return;
    navigator.clipboard.writeText(code.textContent).then(() => {
        btn.textContent = '¡Copiado!';
        setTimeout(() => {
            btn.textContent = 'Copiar';
        }, 2000);
    });
};

function scrollToCourses() {
    const el = document.getElementById('coursesFilterSection');
    if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
    }
}

function filterByAreaService(areaId) {
    setAreaFilter(areaId);
    scrollToCourses();
}

// ========================================================
// HERO BACKGROUND SHOWCASE CAROUSEL CONTROLLER
// ========================================================
let heroCurrentSlide = 0;
let heroSlideTimer = null;
const heroSlidesData = [
    {
        caption: "01 / 03 · Carrera de Ingeniería de Sistemas UNIOR (Plan 2017)"
    },
    {
        caption: "02 / 03 · Laboratorios de Redes Cisco & Telecomunicaciones"
    },
    {
        caption: "03 / 03 · Arquitectura de Software, Algoritmos & Web"
    }
];

function initHeroCarousel() {
    const slides = document.querySelectorAll('.hero-carousel-slide');
    if (!slides || slides.length === 0) return;
    
    startHeroSlideAutoTimer();

    const container = document.getElementById('heroShowcaseSection');
    if (container) {
        container.addEventListener('mouseenter', () => {
            if (heroSlideTimer) clearInterval(heroSlideTimer);
        });
        container.addEventListener('mouseleave', () => {
            startHeroSlideAutoTimer();
        });
    }
}

function startHeroSlideAutoTimer() {
    if (heroSlideTimer) clearInterval(heroSlideTimer);
    heroSlideTimer = setInterval(() => {
        nextHeroSlide();
    }, 6000);
}

function setHeroSlide(index) {
    const slides = document.querySelectorAll('.hero-carousel-slide');
    const dots = document.querySelectorAll('.carousel-dot');
    const captionEl = document.getElementById('heroCarouselCaption');
    if (!slides || slides.length === 0) return;

    heroCurrentSlide = (index + slides.length) % slides.length;

    slides.forEach((s, idx) => {
        s.classList.toggle('active', idx === heroCurrentSlide);
    });

    dots.forEach((d, idx) => {
        d.classList.toggle('active', idx === heroCurrentSlide);
    });

    if (captionEl && heroSlidesData[heroCurrentSlide]) {
        captionEl.textContent = heroSlidesData[heroCurrentSlide].caption;
    }

    startHeroSlideAutoTimer();
}

function nextHeroSlide() {
    const slides = document.querySelectorAll('.hero-carousel-slide');
    if (!slides || slides.length === 0) return;
    setHeroSlide(heroCurrentSlide + 1);
}

function prevHeroSlide() {
    const slides = document.querySelectorAll('.hero-carousel-slide');
    if (!slides || slides.length === 0) return;
    setHeroSlide(heroCurrentSlide - 1);
}
