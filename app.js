// State Management
let appState = {
    classes: [],
    selectedClassId: null,
    currentWeekIndex: 0,
    lastModified: Date.now()
};

let syncTimeout = null;
let isSyncing = false;

// Generate unique ID
function generateId() {
    return Math.random().toString(36).substr(2, 9);
}

// Classes that have finished their course and should be archived by default
const DEFAULT_ARCHIVED_CLASSES = ['CB206', 'CB210', 'CB211', 'CB213', 'ONB103'];

// Initial Data Seed
const SEED_CLASSES = [
    { name: "CB206", startDate: "2026-04-02", daysOfWeek: [2, 4, 6], duration: 4.5, archived: true },
    { 
        name: "CB210", 
        startDate: "2026-05-22", 
        daysOfWeek: [1, 3, 5], 
        duration: 4.5,
        timeSlot: "16g45 - 18g15",
        scheduleChanges: [
            { effectiveDate: "2026-10-05", daysOfWeek: [2, 4, 6], timeSlot: "16g45 - 18g15" }
        ],
        totalLessons: 85,
        archived: true
    },
    { name: "CB211", startDate: "2026-06-17", daysOfWeek: [1, 3, 5], duration: 4.5, archived: true },
    { name: "CB213", startDate: "2026-06-27", daysOfWeek: [2, 4, 6], duration: 4.5, archived: true },
    { name: "CB219", startDate: "2026-10-02", daysOfWeek: [1, 3, 5], duration: 4.5, timeSlot: "20h15 - 21h45" },
    { name: "CB220", startDate: "2026-10-26", daysOfWeek: [1, 3, 5], duration: 4.5, timeSlot: "18h30 - 20h" },
    { name: "ONB103", startDate: "2026-06-17", daysOfWeek: [1, 3, 5], duration: 4.5, archived: true },
    { name: "B212", startDate: "2026-07-07", endDate: "2026-12-24", daysOfWeek: [2, 4, 6], duration: 6, timeSlot: "20h15 - 21h45", totalLessons: 74 }
];

const SEED_STUDENTS = {
    "ONB103": [
        "Nguyễn Thị Duy", "Phạm Trần Mỹ Hân", "Trịnh Thị Thu Hiền", "Nguyễn Hoàng Kha",
        "Phạm Thị Út Lua", "Lê Huỳnh Diễm My", "Nguyễn Thị Ngọc Mỹ", "Huỳnh Thị Kim Ngân",
        "Trần Thị Kim Ngân", "Nguyễn Thị Tiểu Phụng", "Trần Yến Phụng", "Phạm Ngọc Thạch",
        "Cao Thị Thu Trang", "Nguyễn Thị Thanh Tuyền", "Trần Phạm Phương Uyên", "Trần Ngô Mỹ Vy"
    ],
    "CB210": [
        "Nguyễn Võ Thành Đạt", "Lê Huỳnh Thanh Duy", "Nguyễn Cao Kỳ Duyên", "Đào Ngọc Hân", 
        "Trần Văn Hữu", "Trần Văn Kim Khoa", "Nguyễn Thanh Nâng", "Huỳnh Kỳ Nguyên", 
        "Võ Thị Kim Nguyên", "Võ Hùng Sanh", "Tiền Thị Thanh Thảo", "Trần Thị Thanh Thảo", "Đặng Thị Kim Thoa", 
        "Trần Thị Tiên Tiên", "Lê Kim Tuyền"
    ],
    "CB211": [
        "Hồ Anh Quân", "Lê Thành Nghiệp", "Lê Khánh Lâm", "Huỳnh Thị Ngọc Thắm", 
        "Mai Trần Xuân Mai", "Lê Thị Uyển Nhi", "Nguyễn Thụy Thanh Trúc"
    ],
    "CB213": [
        "Nguyễn Quốc Anh", "Hoàng Hợp Minh Châu", "Đặng Châu Gia Huy", "Trần Minh Tuệ Mẩn", 
        "Đặng Thị Trúc Măng", "Trương Thị Kha My", "Ngô Diễm My", "Chiêm Chúc Ngân", 
        "Huỳnh Thị Yến Nhi", "Phạm Nguyễn Tâm Như", "Phạm Nhựt Tiến", "Lê Thị Tú Trinh", 
        "Trần Ngọc Vinh"
    ],
    "B212": [
        "Nguyễn Duy Hồng Anh", "Nguyễn Ngọc Minh Anh", "Nguyễn Lê Mỹ Hân", "Nguyễn Hồng Minh Huy",
        "Nguyễn Quốc Khải", "Lê Nguyễn Gia Khánh", "Nguyễn Hữu Khánh", "Hồ Thị Ngọc Lan",
        "Trần Thị Hồng Lỉnh", "Võ Thị Triệu Minh", "Hứa Đình Nghi", "Võ Thị Bảo Ngọc",
        "Lê Tiến Phát", "Trần Hoàng Thông", "Nguyễn Kim Tiền", "Lê Thị Bảo Trân", "Võ Thị Diễm Trinh",
        "Nguyễn Tấn Trung", "Trần Thị Ánh Tuyết", "Đặng Nguyễn Khánh Uyên", "Nguyễn Thị Chúc Yến"
    ],
    "CB206": [
        "Văn Như Anh", "Nguyễn Thị Vân Anh", "Nguyễn Thị Hồng Duyên", "Nguyễn Thị Thúy Hồng",
        "Trương Ngọc Nhi", "Nguyễn Phạm Như Quỳnh", "Trần Lê Quỳnh", "Thị Mỹ Tâm", "Ông Lê Thành",
        "Trần Nguyễn Thanh Thảo", "Phan Nhật Thiện", "Nguyễn Mỹ Tiên", "Trần Thị Cẩm Tiên",
        "Võ Trần Bảo Tính", "Trương Thanh Toàn", "Phạm Ngọc Trâm", "Nguyễn Võ Bảo Trân"
    ],
    "CB219": [
        "Lưu Thị Vân Anh", "Nguyễn Tuấn Anh", "Trần Thị Huỳnh Duy", "Duy Thị Quỳnh Hân",
        "Trần Thị Xuân Hoa", "Nguyễn Phạm Khang", "Đặng Văn Khánh", "Chim Nhật Luân",
        "Nguyễn Chí Thiện", "Trần Thị Ngọc Thơ",
        "Thị Thu Trinh", "Nguyễn Thị Mỹ Xuyên", "Nguyễn Như Ý"
    ],
    "CB220": [
        "Lý Quốc Dũng", "Phan Minh Khôi", "Huỳnh Văn My", "Mai Thúy Ngân",
        "Võ Huỳnh Thảo Nguyên", "Đặng Dũ Nguyên", "Nguyễn Gia Nguyễn", "Trương Thị Thảo Như",
        "Huỳnh Nhật Phát", "Nguyễn Huỳnh Thanh Sơn", "Thái Nhựt Thịnh", "Trần Nguyễn Huỳnh Trâm",
        "Nguyễn Thị Tường Vi", "Lê Tường Vy", "Bùi Ngọc Như Ý"
    ]
};

// ==========================================
// INDEXEDDB PHOTO STORAGE (DUNG LƯỢNG LỚN, KHÔNG BỊ TRÀN BỘ NHỚ)
// ==========================================
const DB_NAME = 'AttendancePhotosDB';
const DB_STORE = 'photos';
let dbInstance = null;

function getPhotoDB() {
    if (dbInstance) return Promise.resolve(dbInstance);
    return new Promise((resolve) => {
        if (!window.indexedDB) {
            console.warn('IndexedDB không được hỗ trợ trên trình duyệt này');
            resolve(null);
            return;
        }
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = (e) => {
            const db = e.target.result;
            if (!db.objectStoreNames.contains(DB_STORE)) {
                db.createObjectStore(DB_STORE, { keyPath: 'key' });
            }
        };
        req.onsuccess = (e) => {
            dbInstance = e.target.result;
            resolve(dbInstance);
        };
        req.onerror = (e) => {
            console.error('IndexedDB open error:', e);
            resolve(null);
        };
    });
}

async function savePhotosToStorage(classId, dateStr, photos) {
    try {
        const db = await getPhotoDB();
        if (!db) return false;
        return new Promise((resolve) => {
            const tx = db.transaction(DB_STORE, 'readwrite');
            const store = tx.objectStore(DB_STORE);
            const key = `${classId}_${dateStr}`;
            if (!photos || photos.length === 0) {
                store.delete(key);
            } else {
                store.put({ key, photos, updatedAt: Date.now() });
            }
            tx.oncomplete = () => resolve(true);
            tx.onerror = (err) => {
                console.error('Save photos err:', err);
                resolve(false);
            };
        });
    } catch(err) {
        console.error('savePhotosToStorage error:', err);
        return false;
    }
}

async function loadPhotosFromStorage(classId, dateStr) {
    try {
        const db = await getPhotoDB();
        if (!db) return [];
        return new Promise((resolve) => {
            const tx = db.transaction(DB_STORE, 'readonly');
            const store = tx.objectStore(DB_STORE);
            const key = `${classId}_${dateStr}`;
            const req = store.get(key);
            req.onsuccess = () => {
                if (req.result && req.result.photos) {
                    resolve(req.result.photos);
                } else {
                    resolve([]);
                }
            };
            req.onerror = () => resolve([]);
        });
    } catch(err) {
        console.error('loadPhotosFromStorage error:', err);
        return [];
    }
}

function cleanHeavyDataFromState(state) {
    if (!state || !state.classes) return false;
    let cleaned = false;
    state.classes.forEach(cls => {
        if (!cls.attendance) return;
        Object.keys(cls.attendance).forEach(dateStr => {
            const rec = cls.attendance[dateStr];
            if (rec && rec.images && Array.isArray(rec.images) && rec.images.length > 0) {
                savePhotosToStorage(cls.id, dateStr, rec.images);
                rec.photoCount = rec.images.length;
                delete rec.images;
                cleaned = true;
            }
        });
    });
    return cleaned;
}

function loadState() {
    const saved = localStorage.getItem('attendance_app_v2');
    if (saved) {
        try {
            appState = JSON.parse(saved);
        } catch(e) {
            console.error('Lỗi đọc dữ liệu cũ:', e);
        }
    }
    
    let stateChanged = false;
    if (cleanHeavyDataFromState(appState)) {
        stateChanged = true;
    }
    if (ensureAllSeedClassesExist(appState)) {
        stateChanged = true;
    }

    // Migration: fix CB210 schedule (was mistakenly set to [2,4,6] instead of [1,3,5])
    const cb210 = appState.classes.find(c => c.name === 'CB210');
    if (cb210 && cb210.schedule.daysOfWeek.join(',') === '2,4,6') {
        cb210.schedule.daysOfWeek = [1, 3, 5];
        stateChanged = true;
    }

    // Migration: Fix totalLessons calculation to account for 4.4 weeks/month + holidays
    appState.classes.forEach(c => {
        if (c.schedule && c.schedule.endDate) return;
        const expectedLessons = Math.floor(c.schedule.durationMonths * 4.4 * c.schedule.daysOfWeek.length) + 6;
        if (c.schedule.totalLessons < expectedLessons) {
            c.schedule.totalLessons = expectedLessons;
            stateChanged = true;
        }
    });

    // Migration: Add 3 extra weeks (9 lessons) to CB206
    const cb206 = appState.classes.find(c => c.name === 'CB206');
    if (cb206 && !cb206.extended3Weeks) {
        cb206.schedule.totalLessons += 9;
        cb206.extended3Weeks = true;
        stateChanged = true;
    }

    // Migration: CB210 switches to 357 (16g45 - 18g15) from week of 2026-10-05
    if (ensureClassScheduleMigrations(appState)) {
        stateChanged = true;
    }

    // Migration: Fix student name typo in CB219: "Duy Thị Huỳnh Hân" -> "Duy Thị Quỳnh Hân"
    if (ensureStudentNameFixes(appState)) {
        stateChanged = true;
    }

    // Migration: Archive finished courses (CB206, CB211, CB213, ONB103)
    if (ensureClassArchiveMigrations(appState)) {
        stateChanged = true;
    }

    if (stateChanged) {
        saveState();
    }
}

function ensureClassScheduleMigrations(state) {
    if (!state || !state.classes) return false;
    let changed = false;
    const cb210 = state.classes.find(c => c.name === 'CB210');
    if (cb210) {
        if (!cb210.schedule.scheduleChanges) {
            cb210.schedule.scheduleChanges = [];
        }
        const hasOctChange = cb210.schedule.scheduleChanges.some(c => c.effectiveDate === '2026-10-05');
        if (!hasOctChange) {
            cb210.schedule.scheduleChanges.push({
                effectiveDate: '2026-10-05',
                daysOfWeek: [2, 4, 6],
                timeSlot: '16g45 - 18g15'
            });
            cb210.schedule.timeSlot = '16g45 - 18g15';
            if (!cb210.schedule.totalLessons || cb210.schedule.totalLessons < 85) {
                cb210.schedule.totalLessons = 85;
            }
            changed = true;
        }
    }

    // Migration: B212 runs through 24/12/2026 (74 lessons, T3-T5-T7 20h15 - 21h45) and stays active until then
    const b212 = state.classes.find(c => c.name === 'B212');
    if (b212 && !b212.b212EndDateMigration_20261210) {
        b212.schedule.startDate = '2026-07-07';
        b212.schedule.endDate = '2026-12-24';
        b212.schedule.daysOfWeek = [2, 4, 6];
        b212.schedule.durationMonths = 6;
        b212.schedule.totalLessons = 74;
        if (!b212.schedule.timeSlot) {
            b212.schedule.timeSlot = '20h15 - 21h45';
        }
        const todayIso = new Date().toISOString().split('T')[0];
        if (todayIso <= '2026-12-24' && b212.archived) {
            b212.archived = false;
        }
        b212.b212EndDateMigration_20261210 = true;
        changed = true;
    }

    return changed;
}

function ensureAllSeedClassesExist(state) {
    if (!state || !state.classes) return false;
    let changed = false;
    SEED_CLASSES.forEach(seed => {
        const exists = state.classes.find(c => c.name === seed.name);
        if (!exists) {
            let initialStudents = [];
            if (SEED_STUDENTS[seed.name]) {
                initialStudents = SEED_STUDENTS[seed.name].map(name => ({ id: generateId(), name }));
            }
            
            state.classes.push({
                id: generateId(),
                name: seed.name,
                archived: !!seed.archived,
                archivedAt: seed.archived ? '2026-12-04' : null,
                archiveMigration_20261204: !!seed.archived,
                schedule: {
                    startDate: seed.startDate,
                    endDate: seed.endDate || null,
                    durationMonths: seed.duration,
                    daysOfWeek: seed.daysOfWeek,
                    timeSlot: seed.timeSlot || '',
                    scheduleChanges: seed.scheduleChanges || [],
                    totalLessons: seed.totalLessons || (Math.floor(seed.duration * 4.4 * seed.daysOfWeek.length) + 6)
                },
                students: initialStudents,
                attendance: {}
            });
            changed = true;
        }
    });
    return changed;
}

function ensureStudentNameFixes(state) {
    if (!state || !state.classes) return false;
    let changed = false;
    const cb219 = state.classes.find(c => c.name === 'CB219');
    if (cb219 && cb219.students) {
        cb219.students.forEach(st => {
            if (st.name === 'Duy Thị Huỳnh Hân' || st.name === 'Huỳnh Hân') {
                st.name = 'Duy Thị Quỳnh Hân';
                changed = true;
            }
        });
    }
    const b212 = state.classes.find(c => c.name === 'B212');
    if (b212 && b212.students) {
        let hasTran = b212.students.some(st => st.name === 'Trần Hoàng Thông');
        b212.students.forEach(st => {
            if (st.name === 'Nguyễn Hoàng Thông' && !hasTran) {
                st.name = 'Trần Hoàng Thông';
                hasTran = true;
                changed = true;
            }
        });
        if (!hasTran && !b212.b212AddTranHoangThong_20261230) {
            const idx = b212.students.findIndex(st => st.name === 'Lê Tiến Phát');
            const newStudent = { id: generateId(), name: 'Trần Hoàng Thông' };
            if (idx >= 0) {
                b212.students.splice(idx + 1, 0, newStudent);
            } else {
                b212.students.push(newStudent);
            }
            b212.b212AddTranHoangThong_20261230 = true;
            changed = true;
        }
    }
    return changed;
}

function ensureClassArchiveMigrations(state) {
    if (!state || !state.classes) return false;
    let changed = false;
    state.classes.forEach(cls => {
        if (cls && cls.name && DEFAULT_ARCHIVED_CLASSES.includes(cls.name.trim().toUpperCase())) {
            if (!cls.archiveMigration_20261204) {
                cls.archived = true;
                cls.archivedAt = cls.archivedAt || '2026-12-04';
                cls.archiveMigration_20261204 = true;
                changed = true;
            }
        }
    });
    return changed;
}

function sortClassesList(classes) {
    return [...classes].sort((a, b) => {
        if (a.name.toUpperCase() === 'B212') return 1;
        if (b.name.toUpperCase() === 'B212') return -1;
        return a.name.localeCompare(b.name, 'vi', { numeric: true });
    });
}

function saveState() {
    appState.lastModified = Date.now();
    try {
        localStorage.setItem('attendance_app_v2', JSON.stringify(appState));
    } catch (err) {
        console.warn('Lỗi localStorage (có thể do ảnh cũ làm đầy bộ nhớ), đang dọn dẹp...', err);
        cleanHeavyDataFromState(appState);
        try {
            localStorage.setItem('attendance_app_v2', JSON.stringify(appState));
        } catch (retryErr) {
            console.error('Không thể lưu localStorage:', retryErr);
        }
    }
    
    // Auto sync
    const scriptUrl = localStorage.getItem('googleAppsScriptUrl');
    if (scriptUrl) {
        updateCloudStatus('Đang lưu mây...', 'fa-spinner fa-spin');
        clearTimeout(syncTimeout);
        syncTimeout = setTimeout(() => {
            postToCloud(scriptUrl);
        }, 1500);
    }
}

// Logic: Calculate all lesson dates for a course
function getCourseDates(schedule) {
    const dates = [];
    let d = new Date(schedule.startDate);
    d.setHours(0,0,0,0);
    
    const hasEndDate = !!(schedule.endDate && /^\d{4}-\d{2}-\d{2}$/.test(schedule.endDate));
    
    // Safety break
    let limit = 0;
    while ((hasEndDate ? true : dates.length < schedule.totalLessons) && limit < 1500) {
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        const dateStr = `${yyyy}-${mm}-${dd}`;

        if (hasEndDate && dateStr > schedule.endDate) {
            break;
        }

        let currentDaysOfWeek = schedule.daysOfWeek;
        if (schedule.scheduleChanges && schedule.scheduleChanges.length > 0) {
            for (const ch of schedule.scheduleChanges) {
                if (dateStr >= ch.effectiveDate) {
                    currentDaysOfWeek = ch.daysOfWeek;
                }
            }
        }

        if (currentDaysOfWeek.includes(d.getDay())) {
            dates.push(dateStr);
        }
        d.setDate(d.getDate() + 1);
        limit++;
    }
    return dates;
}

// DOM Elements
const sidebarClassesList = document.getElementById('sidebar-classes-list');
const btnShowAddClassModal = document.getElementById('btn-show-add-class-modal');
const themeToggle = document.getElementById('theme-toggle');

const emptyStateView = document.getElementById('empty-state-view');
const classView = document.getElementById('class-view');

const pageTitle = document.getElementById('page-title');
const pageSubtitle = document.getElementById('page-subtitle');
const classArchivedBadge = document.getElementById('class-archived-badge');
const btnEditClass = document.getElementById('btn-edit-class');
const btnToggleArchiveClass = document.getElementById('btn-toggle-archive-class');
const btnExportCSV = document.getElementById('btn-export-csv');
const btnSyncCloud = document.getElementById('btn-sync-cloud');
const btnSaveData = document.getElementById('btn-save-data');
const btnOpenArchiveModal = document.getElementById('btn-open-archive-modal');
const archivedCountBadge = document.getElementById('archived-count-badge');

const btnHomeNav = document.getElementById('btn-home-nav');
const homeView = document.getElementById('home-view');
const randomClassSelect = document.getElementById('random-class-select');
const btnPickRandom = document.getElementById('btn-pick-random');
const randomResultName = document.getElementById('random-result-name');
const randomResultBox = document.getElementById('random-result-box');

const tabSlot = document.getElementById('tab-slot');
const tabWheel = document.getElementById('tab-wheel');
const modeSlot = document.getElementById('mode-slot');
const modeWheel = document.getElementById('mode-wheel');
const luckyWheelCanvas = document.getElementById('lucky-wheel');
const btnSpinWheel = document.getElementById('btn-spin-wheel');
const wheelResultCenter = document.getElementById('wheel-result-center');

// Flower Garden is initialized via flower_garden.js

const btnPrevWeek = document.getElementById('btn-prev-week');
const btnNextWeek = document.getElementById('btn-next-week');
const weekDisplayTitle = document.getElementById('week-display-title');
const weekDisplayDates = document.getElementById('week-display-dates');

const matrixNotesRow = document.getElementById('matrix-notes-row');
const matrixDatesRow = document.getElementById('matrix-dates-row');
const matrixBody = document.getElementById('matrix-body');

// Modals
const addClassModal = document.getElementById('add-class-modal');
const manageStudentsModal = document.getElementById('manage-students-modal');
const announcementModal = document.getElementById('announcement-modal');
const lessonDetailsModal = document.getElementById('lesson-details-modal');
const archivedClassesModal = document.getElementById('archived-classes-modal');
const btnCloseModals = document.querySelectorAll('.close-modal');

// Init
function init() {
    loadState();
    
    // Data Migration: Fix ONB103 start date to 2026-06-17 based on new requirements
    const onb103 = appState.classes.find(c => c.name === "ONB103");
    if (onb103 && onb103.schedule.startDate === "2026-06-20") {
        onb103.schedule.startDate = "2026-06-17";
        saveState();
    }
    
    // Data Migration: Populate actual students and schedules for seeded classes
    ["CB210", "CB211", "CB213", "B212", "CB219", "CB220"].forEach(clsName => {
        const cls = appState.classes.find(c => c.name === clsName);
        if (cls) {
            const seedInfo = SEED_CLASSES.find(s => s.name === clsName);
            cls.schedule.startDate = seedInfo.startDate;
            cls.schedule.daysOfWeek = seedInfo.daysOfWeek;
            if (seedInfo.scheduleChanges) {
                cls.schedule.scheduleChanges = seedInfo.scheduleChanges;
            }
            if (seedInfo.timeSlot) {
                cls.schedule.timeSlot = seedInfo.timeSlot;
            }
            if (seedInfo.endDate) {
                cls.schedule.endDate = seedInfo.endDate;
            }
            if (seedInfo.totalLessons && (!cls.schedule.totalLessons || cls.schedule.totalLessons < seedInfo.totalLessons || seedInfo.endDate)) {
                cls.schedule.totalLessons = seedInfo.totalLessons;
            }
            
            if (cls.students.length === 0) {
                cls.students = SEED_STUDENTS[clsName].map(name => ({ id: generateId(), name }));
            }
        }
    });

    // Data Migration: Fix student name typo in CB219: "Duy Thị Huỳnh Hân" -> "Duy Thị Quỳnh Hân"
    if (ensureStudentNameFixes(appState)) {
        saveState();
    }
    
    // Data Migration: Pre-populate ONB103 Historical Data from Zalo posts
    if (onb103 && !onb103.historicalDataSeeded) {
        const history = [
            { date: "2026-06-19", absents: ["Nguyễn Hoàng Kha", "Lê Huỳnh Diễm My"], topic: "SPEAKING LESSON 01", content: "GETTING TO KNOW EACH OTHER", hw: "Không.", note: "Anh chị và các bạn nhớ xem lại nội dung bài đã học và luyện tập nói nhen. Có thể vào web cô đã thiết kế để ôn bài ạ.", next: "LISTENING" },
            { date: "2026-06-22", absents: ["Nguyễn Thị Thanh Tuyền"], topic: "LISTENING LESSON 01", content: "PART 01: SHORT TALKS/CONVERSATIONS - DẠNG 01: CÂU HỎI MỤC ĐÍCH GIAO TIẾP", hw: "Example 03 & 04", note: "- Anh chị và các bạn nhớ làm bài tập và nghe lại các ví dụ, sau đó ghi chú câu chứa đáp án vào tài liệu của mình nhen ạ.\n- Anh chị và các bạn sử dụng trang web để làm bài và học bài nhé.", next: "WRITING" },
            { date: "2026-06-24", absents: [], topic: "WRITING LESSON 01", content: "CÁC THÀNH PHẦN CÂU CƠ BẢN", hw: "XÁC ĐỊNH THÀNH PHẦN CÂU (10 câu)", note: "- Anh chị và các bạn vào trang web bên dưới để ôn lý thuyết và làm bài tập nhé. Mọi người xem HƯỚNG DẪN HỌC ở phần TRANG CHỦ ạ.\n- Làm bài tập xong anh chị và các bạn gửi kết quả lên nhóm Zalo để xác nhận nhen.", next: "READING LESSON 01" },
            { date: "2026-06-26", absents: ["Huỳnh Thị Kim Ngân"], topic: "READING LESSON 01", content: "TỔNG QUAN VỀ READING", hw: "0", note: "", next: "SPEAKING LESSON 02" },
            { date: "2026-06-29", absents: [], topic: "SPEAKING LESSON 02", content: "GETTING TO KNOW EACH OTHER (tiếp theo) & SPEAKING PART 01", hw: "Thực hành tự giới thiệu bản thân", note: "Anh chị và các bạn nhớ xem lại nội dung bài đã học và luyện tập nói nhen ạ.", next: "LISTENING" },
            { date: "2026-07-01", absents: ["Trần Phạm Phương Uyên"], topic: "LISTENING LESSON 02", content: "PART 01: SHORT TALKS/CONVERSATIONS - DẠNG 02: CÂU HỎI Ý CHÍNH", hw: "0", note: "- Anh chị và bạn nhớ nghe lại các ví dụ, sau đó ghi chú câu chứa đáp án vào tài liệu của mình nhen ạ.\n- Các bạn sử dụng trang web để làm bài và học bài nhé.", next: "WRITING" },
            { date: "2026-07-03", absents: ["Nguyễn Thị Thanh Tuyền"], topic: "WRITING LESSON 02", content: "CÁC CẤU TRÚC CÂU CƠ BẢN", hw: "Xác định cấu trúc câu (10 câu trong phần LUYỆN TẬP trên web)", note: "- Anh chị và các bạn vào trang web bên dưới để ôn lý thuyết và làm bài tập nhé.\n- Làm bài tập xong anh chị và các bạn gửi kết quả lên nhóm Zalo để xác nhận nhen!", next: "READING LESSON 02" }
        ];
        
        history.forEach(rec => {
            if (!onb103.attendance[rec.date]) {
                onb103.attendance[rec.date] = { absentIds: [], noHomeworkIds: [], noLessonIds: [], details: {} };
            }
            const att = onb103.attendance[rec.date];
            
            // Map student names to IDs
            rec.absents.forEach(name => {
                const s = onb103.students.find(st => st.name === name);
                if (s && !att.absentIds.includes(s.id)) {
                    att.absentIds.push(s.id);
                }
            });
            
            // Populate details
            att.details = {
                topic: rec.topic,
                content: rec.content,
                homework: rec.hw,
                note: rec.note,
                next: rec.next
            };
        });
        
        onb103.historicalDataSeeded = true;
    }
    
    // Data Migration: Pre-populate CB211 Historical Data from Zalo posts
    const cb211 = appState.classes.find(c => c.name === "CB211");
    if (cb211 && !cb211.historicalDataSeeded) {
        const historyCB211 = [
            { date: "2026-06-19", absents: ["Mai Trần Xuân Mai"], topic: "SPEAKING LESSON 01", content: "GETTING TO KNOW EACH OTHER", hw: "Không.", note: "Các bạn nhớ xem lại nội dung bài đã học và luyện tập nói nhen. Có thể vào web cô đã thiết kế để ôn bài ạ.", next: "LISTENING" },
            { date: "2026-06-22", absents: ["Nguyễn Thụy Thanh Trúc"], topic: "LISTENING LESSON 01", content: "PART 01: SHORT TALKS/CONVERSATIONS - DẠNG 01: CÂU HỎI MỤC ĐÍCH GIAO TIẾP", hw: "Không.", note: "- Các bạn nhớ nghe lại các ví dụ, sau đó ghi chú câu chứa đáp án vào tài liệu của mình nhen ạ.\n- Các bạn sử dụng trang web để làm bài và học bài nhé.", next: "WRITING" },
            { date: "2026-06-24", absents: [], topic: "WRITING LESSON 01", content: "CÁC THÀNH PHẦN CÂU CƠ BẢ", hw: "XÁC ĐỊNH THÀNH PHẦN CÂU (10 câu)", note: "- Các bạn vào trang web bên dưới để ôn lý thuyết và làm bài tập nhé. Mọi người xem HƯỚNG DẪN HỌC ở phần TRANG CHỦ nhen.\n- Làm bài tập xong các bạn gửi kết quả lên nhóm Zalo để xác nhận nhen.", next: "READING LESSON 01" },
            { date: "2026-06-26", absents: ["Lê Khánh Lâm", "Lê Thành Nghiệp", "Huỳnh Thị Ngọc Thắm"], topic: "READING LESSON 01", content: "TỔNG QUAN VỀ READING", hw: "0", note: "", next: "SPEAKING LESSON 02" },
            { date: "2026-07-01", absents: ["Mai Trần Xuân Mai"], topic: "LISTENING LESSON 02", content: "PART 01: SHORT TALKS/CONVERSATIONS - DẠNG 02: CÂU HỎI Ý CHÍNH + DẠNG 03: CÂU HỎI CHI TIẾT", hw: "EXAMPLE 03 & 04", note: "- Các bạn nhớ nghe lại các ví dụ, sau đó ghi chú câu chứa đáp án vào tài liệu của mình nhen ạ.\n- Các bạn sử dụng trang web để làm bài và học bài nhé.\n\nP/S thấy bài đăng thì tương tác các bạn ơi, cô nhắc nhiều quá rồi mà 🥹🥹🥹", next: "WRITING" },
            { date: "2026-07-03", absents: ["Nguyễn Thụy Thanh Trúc"], topic: "WRITING LESSON 02", content: "CÁC CẤU TRÚC CÂU CƠ BẢN", hw: "Xác định cấu trúc câu (10 câu trong phần LUYỆN TẬP trên web)", note: "- Các bạn vào trang web bên dưới để ôn lý thuyết và làm bài tập nhé.\n- Làm bài tập xong các bạn gửi kết quả lên nhóm Zalo để xác nhận nhen!\n\nP/S Mọi người lưu ý là link đã đổi rồi nhen!", next: "READING LESSON 02" },
            { date: "2026-07-06", absents: ["Huỳnh Thị Ngọc Thắm"], topic: "READING LESSON 02", content: "SKIMMING & SCANNING + DẠNG 01: CÂU HỎI TÌM Ý CHÍNH", hw: "PRACTICE 03 & 04", note: "Các bạn nhớ xem lại nội dung lý thuyết, làm bài tập và học từ vựng nhé!", next: "SPEAKING PART 01 (tiếp theo)" }
        ];
        
        historyCB211.forEach(rec => {
            if (!cb211.attendance[rec.date]) {
                cb211.attendance[rec.date] = { absentIds: [], noHomeworkIds: [], noLessonIds: [], details: {} };
            }
            const att = cb211.attendance[rec.date];
            
            rec.absents.forEach(name => {
                const s = cb211.students.find(st => st.name === name);
                if (s && !att.absentIds.includes(s.id)) {
                    att.absentIds.push(s.id);
                }
            });
            
            att.details = {
                topic: rec.topic,
                content: rec.content,
                homework: rec.hw,
                note: rec.note,
                next: rec.next
            };
        });
        
        cb211.historicalDataSeeded = true;
    }
    
    // Data Migration: Pre-populate CB213 Historical Data from Zalo posts
    const cb213 = appState.classes.find(c => c.name === "CB213");
    if (cb213 && !cb213.historicalDataSeeded) {
        const historyCB213 = [
            { date: "2026-06-30", absents: ["Trương Thị Kha My", "Trần Ngọc Vinh"], topic: "SPEAKING LESSON 01", content: "GETTING TO KNOW EACH OTHER", hw: "Thực hành tự giới thiệu bản thân.", note: "Các bạn nhớ xem lại nội dung bài đã học và luyện tập nói nhen. Có thể vào web cô đã thiết kế để ôn bài ạ.\n\nP/S Các bạn nhận thông báo nhớ \"react\" cho cô biết nhen!", next: "LISTENING" },
            { date: "2026-07-02", absents: [], topic: "LISTENING LESSON 01", content: "PART 01: SHORT TALKS/CONVERSATIONS - DẠNG 01: CÂU HỎI MỤC ĐÍCH GIAO TIẾP", hw: "Example 03 & 04", note: "- Các bạn nhớ làm bài tập và nghe lại các ví dụ, sau đó ghi chú câu chứa đáp án vào tài liệu của mình nhen ạ.\n- Các các bạn sử dụng trang web để làm bài và học bài nhé. (chỉ vào những phần đã học)", next: "WRITING" },
            { date: "2026-07-04", absents: ["Lê Thị Tú Trinh", "Hoàng Hợp Minh Châu"], topic: "WRITING LESSON 01", content: "CÁC THÀNH PHẦN CÂU CƠ BẢN", hw: "Không.", note: "- Học chưa xong chủ điểm này nên cô chưa đăng trang web nhen mọi người.", next: "READING LESSON 01" },
            { date: "2026-07-07", absents: ["Trần Minh Tuệ Mẩn"], topic: "READING LESSON 01", content: "", hw: "", note: "", next: "" }
        ];
        
        historyCB213.forEach(rec => {
            if (!cb213.attendance[rec.date]) {
                cb213.attendance[rec.date] = { absentIds: [], noHomeworkIds: [], noLessonIds: [], details: {} };
            }
            const att = cb213.attendance[rec.date];
            
            rec.absents.forEach(name => {
                const s = cb213.students.find(st => st.name === name);
                if (s && !att.absentIds.includes(s.id)) {
                    att.absentIds.push(s.id);
                }
            });
            
            att.details = {
                topic: rec.topic,
                content: rec.content,
                homework: rec.hw,
                note: rec.note,
                next: rec.next
            };
        });
        
        cb213.historicalDataSeeded = true;
    }
    
    saveState();
    
    if (localStorage.getItem('theme') === 'dark') {
        document.body.setAttribute('data-theme', 'dark');
        themeToggle.innerHTML = '<i class="fa-solid fa-sun"></i>';
    }
    
    renderSidebar();
    
    // Default to Home View
    appState.selectedClassId = null;
    showHomeView();
    
    if (appState.classes.length > 0) {
        // Monthly Export Reminder
        const lastExportMonth = localStorage.getItem('lastExportMonth');
        const currentMonth = new Date().toISOString().substring(0, 7);
        if (lastExportMonth && lastExportMonth !== currentMonth) {
            setTimeout(() => {
                if (confirm(`Đã sang tháng mới (${currentMonth}), cô có muốn xuất file Excel điểm danh của tháng cũ không?`)) {
                    // Temporarily select the first active class to export if no class selected
                    const firstActive = appState.classes.find(c => !c.archived) || appState.classes[0];
                    if (!appState.selectedClassId && firstActive) appState.selectedClassId = firstActive.id;
                    exportToCSV();
                }
                localStorage.setItem('lastExportMonth', currentMonth);
            }, 1000);
        } else if (!lastExportMonth) {
            localStorage.setItem('lastExportMonth', currentMonth);
        }
    }
    
    // Auto fetch from cloud on load (cloud fetch will trigger E-Learning sync when done)
    if (localStorage.getItem('googleAppsScriptUrl')) {
        fetchFromCloud();
    } else {
        setTimeout(() => { syncWithElearningCloud(); }, 300);
    }
}

// Theme
themeToggle.addEventListener('click', () => {
    const isDark = document.body.getAttribute('data-theme') === 'dark';
    if (isDark) {
        document.body.removeAttribute('data-theme');
        themeToggle.innerHTML = '<i class="fa-solid fa-moon"></i>';
        localStorage.setItem('theme', 'light');
    } else {
        document.body.setAttribute('data-theme', 'dark');
        themeToggle.innerHTML = '<i class="fa-solid fa-sun"></i>';
        localStorage.setItem('theme', 'dark');
    }
});

// Toast
function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
}

// Sidebar Rendering (Only active classes; archived classes live in Kho Lưu Trữ)
function renderSidebar() {
    sidebarClassesList.innerHTML = '';
    const activeClasses = sortClassesList(appState.classes.filter(c => !c.archived));
    const archivedCount = appState.classes.filter(c => c.archived).length;

    if (archivedCountBadge) {
        archivedCountBadge.textContent = archivedCount;
    }

    activeClasses.forEach(c => {
        const item = document.createElement('div');
        item.className = `class-nav-item ${appState.selectedClassId === c.id ? 'active' : ''}`;
        
        const titleSpan = document.createElement('span');
        titleSpan.textContent = c.name;

        const actionsWrap = document.createElement('div');
        actionsWrap.className = 'class-nav-actions';

        const archiveBtn = document.createElement('i');
        archiveBtn.className = 'fa-solid fa-box-archive archive-class';
        archiveBtn.title = `Lưu trữ lớp ${c.name} (Hết khoá)`;
        archiveBtn.onclick = (e) => {
            e.stopPropagation();
            toggleArchiveClass(c.id, true);
        };
        
        const delBtn = document.createElement('i');
        delBtn.className = 'fa-solid fa-trash delete-class';
        delBtn.title = `Xóa vĩnh viễn lớp ${c.name}`;
        delBtn.onclick = (e) => {
            e.stopPropagation();
            if (confirm(`Bạn có chắc muốn xóa lớp ${c.name}? Mọi dữ liệu sẽ bị mất.`)) {
                appState.classes = appState.classes.filter(cls => cls.id !== c.id);
                if (appState.selectedClassId === c.id) {
                    appState.selectedClassId = null;
                    showClassView();
                }
                saveState();
                renderSidebar();
            }
        };

        actionsWrap.appendChild(archiveBtn);
        actionsWrap.appendChild(delBtn);
        
        item.onclick = () => {
            appState.selectedClassId = c.id;
            appState.currentWeekIndex = getCurrentWeekIndexForClass(c); // Go to current week automatically
            btnHomeNav.classList.remove('active');
            renderSidebar();
            showClassView();
        };
        
        item.appendChild(titleSpan);
        item.appendChild(actionsWrap);
        sidebarClassesList.appendChild(item);
    });
}

function toggleArchiveClass(classId, archiveState) {
    const cls = appState.classes.find(c => c.id === classId);
    if (!cls) return;

    if (archiveState) {
        if (!confirm(`Chuyển lớp ${cls.name} vào Kho lưu trữ (đã hết khoá)?\n\nLớp sẽ ẩn khỏi danh sách chính nhưng toàn bộ dữ liệu điểm danh và ảnh vẫn được giữ nguyên an toàn.`)) {
            return;
        }
        cls.archived = true;
        cls.archivedAt = new Date().toISOString().split('T')[0];
        cls.archiveMigration_20261204 = true;
        saveState();
        if (appState.selectedClassId === cls.id) {
            appState.selectedClassId = null;
            btnHomeNav.classList.add('active');
            showHomeView();
        }
        renderSidebar();
        renderArchivedClassesModal();
        showToast(`📦 Đã lưu trữ lớp ${cls.name} (hết khoá)!`);
    } else {
        if (!confirm(`Khôi phục lớp ${cls.name} trở lại danh sách lớp đang dạy?`)) {
            return;
        }
        cls.archived = false;
        cls.archiveMigration_20261204 = true;
        saveState();
        renderSidebar();
        renderArchivedClassesModal();
        if (appState.selectedClassId === cls.id) {
            showClassView();
        } else if (!homeView.classList.contains('hidden')) {
            showHomeView();
        }
        showToast(`✅ Đã khôi phục lớp ${cls.name} về danh sách chính!`);
    }
}

function renderArchivedClassesModal() {
    const listEl = document.getElementById('archived-classes-list');
    if (!listEl) return;

    const archivedClasses = sortClassesList(appState.classes.filter(c => c.archived));
    if (archivedClasses.length === 0) {
        listEl.innerHTML = `
            <div class="archived-empty">
                <i class="fa-solid fa-box-open"></i>
                <p>Chưa có lớp nào được lưu trữ.</p>
            </div>
        `;
        return;
    }

    listEl.innerHTML = '';
    archivedClasses.forEach(c => {
        const card = document.createElement('div');
        card.className = 'archived-class-card';

        const recordedLessons = c.attendance ? Object.keys(c.attendance).length : 0;
        const scheduleText = c.schedule ? getClassScheduleInfo(c.schedule) : '';
        const startDateText = c.schedule && c.schedule.startDate ? formatDate(c.schedule.startDate) : '';

        card.innerHTML = `
            <div class="archived-class-info">
                <div class="archived-class-title-row">
                    <strong>Lớp ${c.name}</strong>
                    <span class="archived-pill">Đã hết khoá</span>
                </div>
                <div class="archived-class-meta">
                    <span><i class="fa-solid fa-users"></i> ${c.students ? c.students.length : 0} học viên</span>
                    <span><i class="fa-regular fa-calendar"></i> KG: ${startDateText}</span>
                    <span><i class="fa-regular fa-clock"></i> ${scheduleText}</span>
                    ${recordedLessons > 0 ? `<span><i class="fa-solid fa-check-double"></i> ${recordedLessons} buổi đã ghi</span>` : ''}
                </div>
            </div>
            <div class="archived-class-actions">
                <button class="btn btn-secondary btn-small" data-action="view" title="Mở xem lại sổ điểm danh & ảnh">
                    <i class="fa-solid fa-folder-open"></i> Xem sổ
                </button>
                <button class="btn btn-secondary btn-small" data-action="export" title="Xuất file Excel điểm danh lớp này">
                    <i class="fa-solid fa-file-csv"></i> Excel
                </button>
                <button class="btn btn-primary btn-small" data-action="restore" title="Đưa lớp quay lại danh sách đang dạy">
                    <i class="fa-solid fa-rotate-left"></i> Khôi phục
                </button>
            </div>
        `;

        card.querySelector('[data-action="view"]').onclick = () => {
            appState.selectedClassId = c.id;
            appState.currentWeekIndex = getCurrentWeekIndexForClass(c);
            btnHomeNav.classList.remove('active');
            if (archivedClassesModal) archivedClassesModal.classList.remove('active');
            renderSidebar();
            showClassView();
        };

        card.querySelector('[data-action="export"]').onclick = () => {
            exportToCSV(c.id);
        };

        card.querySelector('[data-action="restore"]').onclick = () => {
            toggleArchiveClass(c.id, false);
        };

        listEl.appendChild(card);
    });
}

if (btnOpenArchiveModal) {
    btnOpenArchiveModal.addEventListener('click', () => {
        renderArchivedClassesModal();
        if (archivedClassesModal) archivedClassesModal.classList.add('active');
    });
}

if (btnToggleArchiveClass) {
    btnToggleArchiveClass.addEventListener('click', () => {
        const cls = appState.classes.find(c => c.id === appState.selectedClassId);
        if (!cls) return;
        toggleArchiveClass(cls.id, !cls.archived);
    });
}

btnHomeNav.addEventListener('click', () => {
    appState.selectedClassId = null;
    btnHomeNav.classList.add('active');
    renderSidebar();
    showHomeView();
});

function showHomeView() {
    emptyStateView.classList.add('hidden');
    classView.classList.add('hidden');
    homeView.classList.remove('hidden');
    
    // Populate Random Picker class select (only active classes)
    randomClassSelect.innerHTML = '<option value="">-- Chọn lớp --</option>';
    const sortedClasses = sortClassesList(appState.classes.filter(c => !c.archived));
    
    sortedClasses.forEach(c => {
        const option = document.createElement('option');
        option.value = c.id;
        option.textContent = c.name;
        randomClassSelect.appendChild(option);
    });
    
    if (typeof window !== "undefined" && window.FlowerGarden) window.FlowerGarden.init();
    initDailyInfoCard();
}

function showClassView() {
    homeView.classList.add('hidden');
    if (!appState.selectedClassId) {
        emptyStateView.classList.remove('hidden');
        classView.classList.add('hidden');
        return;
    }
    
    emptyStateView.classList.add('hidden');
    classView.classList.remove('hidden');
    
    const classObj = appState.classes.find(c => c.id === appState.selectedClassId);
    if (!classObj) {
        emptyStateView.classList.remove('hidden');
        classView.classList.add('hidden');
        return;
    }
    pageTitle.textContent = `Lớp ${classObj.name}`;
    const endDatePart = classObj.schedule.endDate ? ` | Hết khoá: ${formatDate(classObj.schedule.endDate)}` : '';
    pageSubtitle.textContent = `Sĩ số: ${classObj.students.length} học viên | Ngày khai giảng: ${formatDate(classObj.schedule.startDate)}${endDatePart} | Lịch học: ${getClassScheduleInfo(classObj.schedule)}`;

    if (classArchivedBadge) {
        if (classObj.archived) classArchivedBadge.classList.remove('hidden');
        else classArchivedBadge.classList.add('hidden');
    }

    if (btnToggleArchiveClass) {
        if (classObj.archived) {
            btnToggleArchiveClass.innerHTML = '<i class="fa-solid fa-rotate-left"></i> <span>Khôi phục lớp</span>';
            btnToggleArchiveClass.title = 'Khôi phục lớp này về danh sách đang dạy';
        } else {
            btnToggleArchiveClass.innerHTML = '<i class="fa-solid fa-box-archive"></i> <span>Lưu trữ</span>';
            btnToggleArchiveClass.title = 'Lưu trữ lớp đã hết khoá';
        }
    }
    
    renderMatrix();
}

// Matrix Rendering
function formatDate(dateStr) {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    return `${parts[2]}/${parts[1]}`;
}

function formatShortDate(dateStr) {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    return `${parts[2]}/${parts[1]}`;
}

function formatSchedule(daysArr) {
    const map = { 1: 'T2', 2: 'T3', 3: 'T4', 4: 'T5', 5: 'T6', 6: 'T7', 0: 'CN' };
    return daysArr.map(d => map[d]).join(', ');
}

function getClassScheduleInfo(schedule) {
    let days = schedule.daysOfWeek;
    let time = schedule.timeSlot || '';
    if (schedule.scheduleChanges && schedule.scheduleChanges.length > 0) {
        const latest = schedule.scheduleChanges[schedule.scheduleChanges.length - 1];
        days = latest.daysOfWeek;
        if (latest.timeSlot) time = latest.timeSlot;
    }
    const daysText = formatSchedule(days);
    return time ? `${daysText} (${time})` : daysText;
}

// Group dates into calendar weeks (Mon - Sun)
function groupDatesByCalendarWeek(dates) {
    const weeks = [];
    let currentWeek = [];
    let currentMonday = null;
    
    function getMonday(dStr) {
        const d = new Date(dStr);
        const day = d.getDay();
        const diff = d.getDate() - day + (day === 0 ? -6 : 1);
        return new Date(d.getFullYear(), d.getMonth(), diff).getTime();
    }
    
    dates.forEach(dateStr => {
        const monday = getMonday(dateStr);
        if (currentMonday === null) {
            currentMonday = monday;
            currentWeek.push(dateStr);
        } else if (monday === currentMonday) {
            currentWeek.push(dateStr);
        } else {
            weeks.push(currentWeek);
            currentWeek = [dateStr];
            currentMonday = monday;
        }
    });
    
    if (currentWeek.length > 0) {
        weeks.push(currentWeek);
    }
    
    return weeks;
}

function getCurrentWeekIndexForClass(classObj) {
    if (!classObj || !classObj.schedule) return 0;
    const allDates = getCourseDates(classObj.schedule);
    if (allDates.length === 0) return 0;
    const calendarWeeks = groupDatesByCalendarWeek(allDates);
    
    const today = new Date();
    today.setHours(0,0,0,0);
    const todayTime = today.getTime();
    
    let closestIndex = 0;
    let minDiff = Infinity;
    
    calendarWeeks.forEach((week, idx) => {
        week.forEach(dateStr => {
            const dTime = new Date(dateStr).getTime();
            const diff = Math.abs(dTime - todayTime);
            if (diff < minDiff) {
                minDiff = diff;
                closestIndex = idx;
            }
        });
    });
    
    return closestIndex;
}

function sortStudentsByFirstName(a, b) {
    const getFirstName = (name) => {
        const parts = name.trim().split(' ');
        return parts[parts.length - 1];
    };
    const firstA = getFirstName(a.name);
    const firstB = getFirstName(b.name);
    
    const cmp = firstA.localeCompare(firstB, 'vi');
    if (cmp !== 0) return cmp;
    return a.name.localeCompare(b.name, 'vi');
}

function renderMatrix() {
    const classObj = appState.classes.find(c => c.id === appState.selectedClassId);
    if (!classObj) return;
    
    const allDates = getCourseDates(classObj.schedule);
    const calendarWeeks = groupDatesByCalendarWeek(allDates);
    
    // Bounds check
    if (appState.currentWeekIndex < 0) appState.currentWeekIndex = 0;
    if (appState.currentWeekIndex >= calendarWeeks.length) appState.currentWeekIndex = Math.max(0, calendarWeeks.length - 1);
    
    const weekDates = calendarWeeks[appState.currentWeekIndex] || [];
    
    // Calculate global lesson number offset for the current week
    let lessonOffset = 0;
    for (let i = 0; i < appState.currentWeekIndex; i++) {
        lessonOffset += calendarWeeks[i].length;
    }
    
    // Update Week Header
    weekDisplayTitle.textContent = `Tuần ${appState.currentWeekIndex + 1}`;
    if (weekDates.length > 0) {
        const first = weekDates[0];
        const last = weekDates[weekDates.length - 1];
        weekDisplayDates.textContent = `${formatDate(first)} - ${formatDate(last)}`;
    } else {
        weekDisplayDates.textContent = 'Chưa có lịch học';
    }
    
    btnPrevWeek.disabled = appState.currentWeekIndex === 0;
    btnPrevWeek.style.opacity = appState.currentWeekIndex === 0 ? 0.3 : 1;
    btnNextWeek.disabled = appState.currentWeekIndex >= calendarWeeks.length - 1;
    btnNextWeek.style.opacity = appState.currentWeekIndex >= calendarWeeks.length - 1 ? 0.3 : 1;
    
    // Render Table Headers (Notes Row)
    matrixNotesRow.innerHTML = `
        <th colspan="2" style="text-align: right; vertical-align: middle;">
            <strong>Thông báo buổi học:</strong>
        </th>
    `;
    
    // Render Table Headers (Dates Row)
    matrixDatesRow.innerHTML = `
        <th class="col-stt">STT</th>
        <th class="col-name">Họ và Tên</th>
    `;
    
    // Populate Columns based on week dates
    weekDates.forEach((dateStr, idx) => {
        const globalLessonNum = lessonOffset + idx + 1;
        const record = classObj.attendance[dateStr] || { absentIds: [], details: {} };
        
        // Notes cell
        const thNote = document.createElement('th');
        const photoCount = record.photoCount || (record.images ? record.images.length : 0);
        const photoBadgeHtml = photoCount > 0 ? `
            <button class="btn-photo-badge" onclick="event.stopPropagation(); openImageViewer('${dateStr}', ${globalLessonNum})" title="Xem ${photoCount} ảnh điểm danh">
                <i class="fa-solid fa-camera"></i> ${photoCount} ảnh
            </button>
        ` : '';

        thNote.innerHTML = `
            <button class="btn btn-primary btn-small w-100" onclick="openLessonDetails('${dateStr}', ${globalLessonNum})">
                <i class="fa-solid fa-pen-to-square"></i> Soạn & Thông Báo
            </button>
            ${photoBadgeHtml}
        `;
        matrixNotesRow.appendChild(thNote);
        
        // Date cell
        const thDate = document.createElement('th');
        thDate.innerHTML = `
            ${formatDate(dateStr)}
            <span class="lesson-number">Buổi ${globalLessonNum}</span>
        `;
        matrixDatesRow.appendChild(thDate);
    });
    
    // Render Students Body
    matrixBody.innerHTML = '';
    const sortedStudents = [...classObj.students].sort(sortStudentsByFirstName);
    
    if (sortedStudents.length === 0) {
        matrixBody.innerHTML = `<tr><td colspan="${2 + weekDates.length}" class="text-center">Chưa có học viên nào trong lớp này.</td></tr>`;
        return;
    }
    
    sortedStudents.forEach((student, sIdx) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td class="text-center">${sIdx + 1}</td>
            <td style="font-weight: 500; white-space: nowrap;">${student.name}</td>
        `;
        
        weekDates.forEach(dateStr => {
            const td = document.createElement('td');
            td.className = 'checkbox-cell';
            
            const record = classObj.attendance[dateStr] || { absentIds: [], noHomeworkIds: [], noLessonIds: [], details: {} };
            
            const group = document.createElement('div');
            group.className = 'checkbox-group';
            
            const createCheckbox = (typeClass, title, listKey) => {
                const cb = document.createElement('div');
                const isChecked = (record[listKey] || []).includes(student.id);
                cb.className = `matrix-checkbox ${typeClass} ${isChecked ? 'checked' : ''}`;
                cb.title = title;
                cb.onclick = () => {
                    if (!classObj.attendance[dateStr]) {
                        classObj.attendance[dateStr] = { absentIds: [], noHomeworkIds: [], noLessonIds: [], details: {} };
                    }
                    const curRecord = classObj.attendance[dateStr];
                    if (!curRecord.noHomeworkIds) curRecord.noHomeworkIds = [];
                    if (!curRecord.noLessonIds) curRecord.noLessonIds = [];
                    
                    const list = curRecord[listKey];
                    if (list.includes(student.id)) {
                        curRecord[listKey] = list.filter(id => id !== student.id);
                        cb.classList.remove('checked');
                    } else {
                        list.push(student.id);
                        cb.classList.add('checked');
                    }
                    curRecord.updatedAt = Date.now();
                    saveState();
                    schedulePushSessionToElearning(classObj, dateStr, false);

                    // Award effort water to flower garden (throttled once every 4 seconds)
                    if (typeof window !== 'undefined' && window.FlowerGarden) {
                        const now = Date.now();
                        if (!window._lastAttendanceWaterTime || (now - window._lastAttendanceWaterTime > 4000)) {
                            window._lastAttendanceWaterTime = now;
                            window.FlowerGarden.addWaterDrops(2, 'Điểm danh chuyên cần', false);
                        }
                    }
                };
                return cb;
            };
            
            group.appendChild(createCheckbox('cb-absent', 'Vắng', 'absentIds'));
            group.appendChild(createCheckbox('cb-hw', 'Không làm bài', 'noHomeworkIds'));
            group.appendChild(createCheckbox('cb-lesson', 'Không thuộc bài', 'noLessonIds'));
            
            td.appendChild(group);
            tr.appendChild(td);
        });
        
        matrixBody.appendChild(tr);
    });
}

btnPrevWeek.addEventListener('click', () => {
    appState.currentWeekIndex--;
    renderMatrix();
});

btnNextWeek.addEventListener('click', () => {
    appState.currentWeekIndex++;
    renderMatrix();
});

// Modals Handling
const imageViewerModal = document.getElementById('image-viewer-modal');
btnCloseModals.forEach(btn => {
    btn.addEventListener('click', () => {
        addClassModal.classList.remove('active');
        manageStudentsModal.classList.remove('active');
        announcementModal.classList.remove('active');
        lessonDetailsModal.classList.remove('active');
        if (archivedClassesModal) archivedClassesModal.classList.remove('active');
        if (imageViewerModal) imageViewerModal.classList.remove('active');
    });
});

if (archivedClassesModal) {
    archivedClassesModal.addEventListener('click', (e) => {
        if (e.target === archivedClassesModal) {
            archivedClassesModal.classList.remove('active');
        }
    });
}

if (imageViewerModal) {
    imageViewerModal.addEventListener('click', (e) => {
        if (e.target === imageViewerModal) {
            imageViewerModal.classList.remove('active');
        }
    });
}

// Add Class Logic
btnShowAddClassModal.addEventListener('click', () => {
    addClassModal.classList.add('active');
});

document.getElementById('btn-add-class-submit').addEventListener('click', () => {
    const name = document.getElementById('new-class-name').value.trim();
    const startDate = document.getElementById('new-class-start').value;
    const duration = parseFloat(document.getElementById('new-class-duration').value) || 0;
    const checkboxes = document.querySelectorAll('#new-class-days input[type="checkbox"]:checked');
    const daysOfWeek = Array.from(checkboxes).map(cb => parseInt(cb.value));
    
    if (!name || !startDate || daysOfWeek.length === 0) {
        showToast('Vui lòng nhập tên lớp, ngày khai giảng và chọn lịch học!');
        return;
    }
    
    const totalLessons = Math.round(duration * 4.333 * daysOfWeek.length);
    
    appState.classes.push({
        id: generateId(),
        name: name,
        schedule: {
            startDate,
            durationMonths: duration,
            daysOfWeek,
            totalLessons
        },
        students: [],
        attendance: {}
    });
    
    saveState();
    renderSidebar();
    addClassModal.classList.remove('active');
    
    // Reset Form
    document.getElementById('new-class-name').value = '';
    document.getElementById('new-class-start').value = '';
    document.querySelectorAll('#new-class-days input[type="checkbox"]').forEach(c => c.checked = false);
    
    showToast('Đã thêm lớp thành công!');
});

// Manage Students Logic
btnEditClass.addEventListener('click', () => {
    renderEditStudentList();
    manageStudentsModal.classList.add('active');
});

btnExportCSV.addEventListener('click', () => {
    exportToCSV();
    const currentMonth = new Date().toISOString().substring(0, 7);
    localStorage.setItem('lastExportMonth', currentMonth);
});

function exportToCSV(targetClassId = null) {
    const classId = targetClassId || appState.selectedClassId;
    const classObj = appState.classes.find(c => c.id === classId);
    if (!classObj) return;

    const allDates = getCourseDates(classObj.schedule);

    if (allDates.length === 0) {
        alert('Lớp này chưa có lịch học để xuất.');
        return;
    }

    let csvContent = '\uFEFF'; // BOM for UTF-8 Excel support
    
    // Header
    const headerRow = ["STT", "Họ Tên", ...allDates.map(d => formatShortDate(d))];
    csvContent += headerRow.map(h => `"${h}"`).join(',') + '\n';

    const sortedStudents = [...classObj.students].sort(sortStudentsByFirstName);

    // Rows
    sortedStudents.forEach((student, idx) => {
        const row = [idx + 1, `"${student.name}"`];
        allDates.forEach(dateStr => {
            const record = classObj.attendance[dateStr];
            if (record) {
                const marks = [];
                if ((record.absentIds || []).includes(student.id)) marks.push('V');
                if ((record.noHomeworkIds || []).includes(student.id)) marks.push('KLBT');
                if ((record.noLessonIds || []).includes(student.id)) marks.push('KTB');
                row.push(`"${marks.join(' - ')}"`);
            } else {
                row.push('""');
            }
        });
        csvContent += row.join(',') + '\n';
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    const today = new Date().toISOString().split('T')[0];
    link.setAttribute("download", `DiemDanh_${classObj.name}_${today}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

if (btnSyncCloud) {
    btnSyncCloud.addEventListener('click', () => {
        let scriptUrl = localStorage.getItem('googleAppsScriptUrl');
        if (!scriptUrl) {
            scriptUrl = prompt('Lần đầu sử dụng Đám Mây! Vui lòng dán Link Web App (Google Apps Script) của cô vào đây:');
            if (scriptUrl) {
                localStorage.setItem('googleAppsScriptUrl', scriptUrl);
                fetchFromCloud();
            }
        } else {
            if (confirm('Cô có muốn đổi đường link cấu hình Đám Mây không? Nếu không, bấm Cancel để tải dữ liệu mới nhất.')) {
                scriptUrl = prompt('Nhập Link Web App mới:', scriptUrl);
                if (scriptUrl) {
                    localStorage.setItem('googleAppsScriptUrl', scriptUrl);
                    fetchFromCloud();
                }
            } else {
                fetchFromCloud();
            }
        }
    });
}

function updateCloudStatus(text, iconClass) {
    if (btnSyncCloud) {
        btnSyncCloud.innerHTML = `<i class="fa-solid ${iconClass}"></i> <span id="cloud-status-text">${text}</span>`;
    }
}

async function postToCloud(scriptUrl) {
    if (isSyncing) return;
    isSyncing = true;
    try {
        const response = await fetch(scriptUrl, {
            method: 'POST',
            body: JSON.stringify(appState)
        });
        updateCloudStatus('Đã đồng bộ', 'fa-check');
    } catch(e) {
        console.error(e);
        updateCloudStatus('Lỗi đồng bộ', 'fa-triangle-exclamation');
    } finally {
        isSyncing = false;
        setTimeout(() => updateCloudStatus('Đám mây: Bật', 'fa-cloud'), 3000);
    }
}

async function fetchFromCloud() {
    const scriptUrl = localStorage.getItem('googleAppsScriptUrl');
    if (!scriptUrl) return;
    
    updateCloudStatus('Đang tải mây...', 'fa-spinner fa-spin');
    try {
        const response = await fetch(scriptUrl);
        const cloudData = await response.json();
        
        if (cloudData && cloudData.classes && cloudData.lastModified) {
            // Overwrite local state if cloud data is newer
            if (!appState.lastModified || cloudData.lastModified > appState.lastModified) {
                appState = cloudData;
                const addedSeeds = ensureAllSeedClassesExist(appState);
                const migrated = ensureClassScheduleMigrations(appState);
                const studentFix = ensureStudentNameFixes(appState);
                const archiveMigrated = ensureClassArchiveMigrations(appState);
                localStorage.setItem('attendance_app_v2', JSON.stringify(appState));
                if (addedSeeds || migrated || studentFix || archiveMigrated) {
                    saveState();

                    // Award effort water to flower garden (throttled once every 4 seconds)
                    if (typeof window !== 'undefined' && window.FlowerGarden) {
                        const now = Date.now();
                        if (!window._lastAttendanceWaterTime || (now - window._lastAttendanceWaterTime > 4000)) {
                            window._lastAttendanceWaterTime = now;
                            window.FlowerGarden.addWaterDrops(2, 'Điểm danh chuyên cần', false);
                        }
                    }
                }
                
                if (appState.selectedClassId) {
                    renderSidebar();
                    showClassView();
                } else {
                    renderSidebar();
                    showHomeView();
                }
            }
        }
        updateCloudStatus('Đã đồng bộ', 'fa-check');
    } catch(e) {
        console.error(e);
        updateCloudStatus('Lỗi kết nối', 'fa-triangle-exclamation');
    } finally {
        setTimeout(() => updateCloudStatus('Đám mây: Bật', 'fa-cloud'), 3000);
        syncWithElearningCloud();
    }
}

if (btnSaveData) {
    btnSaveData.addEventListener('click', () => {
        saveState();
        showToast('Đã lưu dữ liệu thành công!');
    });
}

function renderEditStudentList() {
    const listEl = document.getElementById('edit-student-list');
    listEl.innerHTML = '';
    
    const classObj = appState.classes.find(c => c.id === appState.selectedClassId);
    if (!classObj) return;
    
    const sorted = [...classObj.students].sort(sortStudentsByFirstName);
    
    if(sorted.length === 0) {
        listEl.innerHTML = '<p class="text-secondary text-center">Chưa có học viên.</p>';
        return;
    }
    
    sorted.forEach(s => {
        const item = document.createElement('div');
        item.className = 'edit-student-item';
        item.innerHTML = `
            <span>${s.name}</span>
            <button onclick="removeStudent('${s.id}')"><i class="fa-solid fa-trash"></i></button>
        `;
        listEl.appendChild(item);
    });
}

window.removeStudent = function(studentId) {
    if(confirm('Bạn có chắc muốn xóa học viên này?')) {
        const classObj = appState.classes.find(c => c.id === appState.selectedClassId);
        classObj.students = classObj.students.filter(s => s.id !== studentId);
        saveState();
        renderEditStudentList();
        renderMatrix();
        
        pageSubtitle.textContent = `Sĩ số: ${classObj.students.length} học viên | Ngày khai giảng: ${formatDate(classObj.schedule.startDate)} | Lịch học: ${getClassScheduleInfo(classObj.schedule)}`;
    }
};

document.getElementById('btn-save-students').addEventListener('click', () => {
    const input = document.getElementById('batch-student-names').value;
    const names = input.split('\n').map(n => n.trim()).filter(n => n);
    
    if (names.length === 0) return;
    
    const classObj = appState.classes.find(c => c.id === appState.selectedClassId);
    
    names.forEach(name => {
        classObj.students.push({ id: generateId(), name: name });
    });
    
    saveState();
    renderEditStudentList();
    renderMatrix();
    
    pageSubtitle.textContent = `Sĩ số: ${classObj.students.length} học viên | Ngày khai giảng: ${formatDate(classObj.schedule.startDate)} | Lịch học: ${getClassScheduleInfo(classObj.schedule)}`;
    
    document.getElementById('batch-student-names').value = '';
    showToast(`Đã thêm ${names.length} học viên!`);
});

function formatEnglishDate(dateStr) {
    const d = new Date(dateStr);
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    
    const dayName = days[d.getDay()];
    const monthName = months[d.getMonth()];
    const dateNum = d.getDate();
    const year = d.getFullYear();
    
    let suffix = "th";
    if (dateNum % 10 === 1 && dateNum !== 11) suffix = "st";
    else if (dateNum % 10 === 2 && dateNum !== 12) suffix = "nd";
    else if (dateNum % 10 === 3 && dateNum !== 13) suffix = "rd";
    
    return `${dayName}, ${monthName} ${dateNum}${suffix}, ${year}`;
}

// Image Compression (Resize & optimize JPEG)
function compressImage(file, maxWidth = 1000, quality = 0.72) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                let width = img.width;
                let height = img.height;

                if (width > maxWidth) {
                    height = Math.round((height * maxWidth) / width);
                    width = maxWidth;
                }

                canvas.width = width;
                canvas.height = height;

                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);

                const dataUrl = canvas.toDataURL('image/jpeg', quality);
                resolve(dataUrl);
            };
            img.onerror = reject;
            img.src = e.target.result;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

// Attendance Photo Management
let currentEditingPhotos = [];

function renderEditingPhotoGrid() {
    const grid = document.getElementById('ld-photo-grid');
    if (!grid) return;
    grid.innerHTML = '';
    currentEditingPhotos.forEach((src, idx) => {
        const item = document.createElement('div');
        item.className = 'photo-preview-item';
        item.innerHTML = `
            <img src="${src}" alt="Ảnh ${idx + 1}" title="Bấm để xem phóng to">
            <button type="button" class="photo-remove-btn" title="Xóa ảnh này">
                <i class="fa-solid fa-xmark"></i>
            </button>
        `;
        item.querySelector('img').onclick = () => previewSinglePhoto(src);
        item.querySelector('.photo-remove-btn').onclick = (e) => {
            e.stopPropagation();
            removeEditingPhoto(idx);
        };
        grid.appendChild(item);
    });
}

window.removeEditingPhoto = function(idx) {
    currentEditingPhotos.splice(idx, 1);
    renderEditingPhotoGrid();
};

window.previewSinglePhoto = function(src) {
    currentViewerImages = [src];
    currentViewerIndex = 0;
    renderImageViewer();
    if (imageViewerModal) imageViewerModal.classList.add('active');
};

async function processAndAddPhotos(files) {
    if (!files || files.length === 0) return;
    showToast(`Đang nén ${files.length} ảnh...`);
    for (const file of files) {
        try {
            const compressed = await compressImage(file, 1280, 0.78);
            currentEditingPhotos.push(compressed);
        } catch (err) {
            console.error('Lỗi khi nén ảnh:', err);
            showToast(`Không thể đọc ảnh: ${file.name || 'clipboard'}`);
        }
    }
    renderEditingPhotoGrid();
    showToast('Đã thêm ảnh thành công! 📸');
}

const photoInput = document.getElementById('ld-photo-input');
if (photoInput) {
    photoInput.addEventListener('change', async (e) => {
        const files = Array.from(e.target.files);
        await processAndAddPhotos(files);
        photoInput.value = '';
    });
}

// Drag & Drop Photo onto Dropzone
const dropzone = document.getElementById('ld-photo-dropzone');
if (dropzone) {
    ['dragenter', 'dragover'].forEach(eventName => {
        dropzone.addEventListener(eventName, (e) => {
            e.preventDefault();
            e.stopPropagation();
            dropzone.classList.add('dragover');
        });
    });
    ['dragleave', 'drop'].forEach(eventName => {
        dropzone.addEventListener(eventName, (e) => {
            e.preventDefault();
            e.stopPropagation();
            dropzone.classList.remove('dragover');
        });
    });
    dropzone.addEventListener('drop', async (e) => {
        const dt = e.dataTransfer;
        if (dt && dt.files && dt.files.length > 0) {
            const imageFiles = Array.from(dt.files).filter(f => f.type.startsWith('image/'));
            if (imageFiles.length > 0) {
                await processAndAddPhotos(imageFiles);
            }
        }
    });
}

// Copy & Paste (Ctrl+V / Cmd+V) image directly from clipboard
window.addEventListener('paste', async (e) => {
    // Only handle image paste if lessonDetailsModal is open
    if (!lessonDetailsModal || !lessonDetailsModal.classList.contains('active')) return;

    const clipboardData = e.clipboardData || window.clipboardData;
    if (!clipboardData || !clipboardData.items) return;

    const imageFiles = [];
    for (const item of clipboardData.items) {
        if (item.type.startsWith('image/')) {
            const file = item.getAsFile();
            if (file) {
                imageFiles.push(file);
            }
        }
    }

    if (imageFiles.length > 0) {
        e.preventDefault(); // Prevent inserting image binary into text inputs
        showToast('Đang xử lý ảnh vừa dán (Ctrl+V)... 📋');
        await processAndAddPhotos(imageFiles);
    }
});

// Image Viewer Lightbox
let currentViewerImages = [];
let currentViewerIndex = 0;

window.openImageViewer = async function(dateStr, globalLessonNum) {
    const classObj = appState.classes.find(c => c.id === appState.selectedClassId);
    if (!classObj) return;
    const record = classObj.attendance[dateStr];

    let photos = await loadPhotosFromStorage(classObj.id, dateStr);
    if ((!photos || photos.length === 0) && record && record.images && record.images.length > 0) {
        photos = [...record.images];
    }

    if (!photos || photos.length === 0) {
        showToast('Buổi học này chưa có ảnh điểm danh.');
        return;
    }

    currentViewerImages = [...photos];
    currentViewerIndex = 0;

    const titleEl = document.getElementById('iv-title');
    if (titleEl) {
        titleEl.innerHTML = `<i class="fa-solid fa-camera" style="color: var(--primary);"></i> Ảnh Điểm Danh - Buổi ${globalLessonNum} (${formatDate(dateStr)})`;
    }

    renderImageViewer();
    if (imageViewerModal) imageViewerModal.classList.add('active');
};

function renderImageViewer() {
    if (currentViewerImages.length === 0) return;
    if (currentViewerIndex >= currentViewerImages.length) currentViewerIndex = 0;

    const currentSrc = currentViewerImages[currentViewerIndex];
    const mainImg = document.getElementById('iv-main-img');
    const counterEl = document.getElementById('iv-counter');
    const downloadBtn = document.getElementById('iv-download-btn');
    const thumbsBar = document.getElementById('iv-thumbs-bar');

    if (mainImg) mainImg.src = currentSrc;
    if (counterEl) counterEl.textContent = `Ảnh ${currentViewerIndex + 1} / ${currentViewerImages.length}`;
    if (downloadBtn) {
        downloadBtn.href = currentSrc;
        downloadBtn.download = `diem_danh_${currentViewerIndex + 1}.jpg`;
    }

    if (thumbsBar) {
        thumbsBar.innerHTML = '';
        currentViewerImages.forEach((src, idx) => {
            const thumb = document.createElement('img');
            thumb.className = `iv-thumb ${idx === currentViewerIndex ? 'active' : ''}`;
            thumb.src = src;
            thumb.onclick = () => {
                currentViewerIndex = idx;
                renderImageViewer();
            };
            thumbsBar.appendChild(thumb);
        });
    }
}

// Helper: Save lesson details and photos to IndexedDB
async function saveLessonDetailsData(dateStr, globalLessonNum) {
    const classObj = appState.classes.find(c => c.id === appState.selectedClassId);
    if (!classObj) {
        showToast('Không tìm thấy lớp học!');
        return null;
    }
    if (!classObj.attendance[dateStr]) {
        classObj.attendance[dateStr] = { absentIds: [], details: {} };
    }
    const record = classObj.attendance[dateStr];
    
    const topic = document.getElementById('ld-topic').value.trim();
    const content = document.getElementById('ld-content').value.trim();
    const homework = document.getElementById('ld-homework').value.trim();
    const note = document.getElementById('ld-note').value.trim();
    const next = document.getElementById('ld-next').value.trim();
    
    // Save details
    record.details = { topic, content, homework, note, next };
    
    // Save photos to IndexedDB (unlimited capacity) and record photoCount
    record.photoCount = currentEditingPhotos.length;
    record.updatedAt = Date.now();
    if (record.images) delete record.images; // Free up localStorage!
    await savePhotosToStorage(classObj.id, dateStr, currentEditingPhotos);
    // Phản chiếu ảnh sang khóa của E-Learning Profile (chung IndexedDB trên cùng tên miền)
    const elCode = elNormalizeClassCode(classObj.name);
    if (elCode) await savePhotosToStorage(`lp_${elCode}`, dateStr, currentEditingPhotos);
    
    saveState();
    schedulePushSessionToElearning(classObj, dateStr, true);
    renderMatrix();
    if (typeof window !== 'undefined' && window.FlowerGarden) {
        window.FlowerGarden.addWaterDrops(10, 'Ghi nhận điểm danh & lưu nhật ký lớp học');
    }
    return { classObj, record, topic, content, homework, note, next };
}

// ==========================================
// 4-SKILL ROTATION & LESSON SUGGESTIONS ENGINE (SPEAKING -> LISTENING -> WRITING -> READING)
// ==========================================
const VSTEP_SKILLS_ROTATION = ['SPEAKING', 'LISTENING', 'WRITING', 'READING'];

const VSTEP_SKILL_TEMPLATES = {
    SPEAKING: {
        skill: 'SPEAKING',
        icon: 'fa-comments',
        label: 'Speaking',
        color: '#7C3AED',
        defaultContents: [
            'GETTING TO KNOW EACH OTHER & SPEAKING PART 01',
            'SPEAKING PART 01: SOCIAL INTERACTION (CÔNG THỨC ANSWER + REASON + EXAMPLE)',
            'SPEAKING PART 02: SOLUTION DISCUSSION (3 BƯỚC PHÂN TÍCH & QUY TẮC VÀNG)',
            'SPEAKING PART 03: TOPIC DEVELOPMENT (TRIỂN KHAI SƠ ĐỒ TƯ DUY 3 BƯỚC)'
        ],
        defaultHomework: 'Thực hành tự giới thiệu bản thân & luyện phản xạ theo Bảng Lợi Ích.',
        defaultNote: 'Các bạn nhớ xem lại nội dung bài đã học và luyện tập nói nhen. Có thể vào web cô đã thiết kế để ôn bài ạ.'
    },
    LISTENING: {
        skill: 'LISTENING',
        icon: 'fa-headphones',
        label: 'Listening',
        color: '#0284C7',
        defaultContents: [
            'PART 01: SHORT TALKS/CONVERSATIONS - DẠNG 01: CÂU HỎI MỤC ĐÍCH GIAO TIẾP',
            'PART 01: SHORT TALKS/CONVERSATIONS - DẠNG 02: CÂU HỎI Ý CHÍNH',
            'PART 01: SHORT TALKS/CONVERSATIONS - DẠNG 03: CÂU HỎI CHI TIẾT',
            'PART 02: CONVERSATIONS - BÍ QUYẾT BẮT TỪ KHÓA & NHẬN DIỆN MỐI QUAN HỆ',
            'PART 03: TALKS/LECTURES - KỸ THUẬT NOTE-TAKING THEO TỪ NỐI'
        ],
        defaultHomework: 'Example 03 & 04 (Nghe lại các ví dụ và làm bài tập trên web).',
        defaultNote: '- Các bạn nhớ nghe lại các ví dụ, sau đó ghi chú câu chứa đáp án vào tài liệu của mình nhen ạ.\n- Các bạn sử dụng trang web để làm bài và học bài nhé.'
    },
    WRITING: {
        skill: 'WRITING',
        icon: 'fa-pen-fancy',
        label: 'Writing',
        color: '#D97706',
        defaultContents: [
            'CÁC THÀNH PHẦN CÂU CƠ BẢN (XÁC ĐỊNH S-V-O-C-A)',
            'CÁC CẤU TRÚC CÂU CƠ BẢN & CÂU PHỨC NÂNG BAND',
            'TASK 01: HƯỚNG DẪN 7 DẠNG THƯ & CÔNG THỨC MỞ BÀI/KẾT THƯ CHUẨN',
            'TASK 02: HƯỚNG DẪN 4 DẠNG BÀI LUẬN & DÀN BÀI 3 PHÚT'
        ],
        defaultHomework: 'Làm bài tập trên web (10 câu trong phần LUYỆN TẬP).',
        defaultNote: '- Các bạn vào trang web để ôn lý thuyết và làm bài tập nhé. Mọi người xem HƯỚNG DẪN HỌC ở phần TRANG CHỦ ạ.\n- Làm bài tập xong các bạn chụp kết quả gửi lên nhóm Zalo để xác nhận nhen.'
    },
    READING: {
        skill: 'READING',
        icon: 'fa-book-open',
        label: 'Reading',
        color: '#059669',
        defaultContents: [
            'TỔNG QUAN VỀ READING & CHIẾN LƯỢC QUẢN LÝ THỜI GIAN 15 PHÚT/BÀI',
            'SKIMMING (ĐỌC LƯỚT Ý CHÍNH) & SCANNING (TÌM TỪ KHÓA)',
            'DẠNG 01: CÂU HỎI TÌM Ý CHÍNH (MAIN IDEA / TITLE)',
            'DẠNG 02: CÂU HỎI TÌM CHI TIẾT (FACTS & DETAILS / EXCEPT)',
            'DẠNG 03: CÂU HỎI TỪ VỰNG NGỮ CẢNH (CONTEXTUAL VOCABULARY)'
        ],
        defaultHomework: 'Practice 01 & 02 (Làm bài tập đọc hiểu trên web).',
        defaultNote: 'Các bạn nhớ xem lại nội dung lý thuyết, làm bài tập và học từ vựng nhé!'
    }
};

function detectSkillFromText(text) {
    if (!text || typeof text !== 'string') return null;
    const clean = text.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (clean.includes('SPEAK') || clean.includes('NOI')) return 'SPEAKING';
    if (clean.includes('LISTEN') || clean.includes('NGHE')) return 'LISTENING';
    if (clean.includes('WRIT') || clean.includes('VIET')) return 'WRITING';
    if (clean.includes('READ') || clean.includes('DOC')) return 'READING';
    return null;
}

function getNextSkillInRotation(currSkill) {
    const idx = VSTEP_SKILLS_ROTATION.indexOf(currSkill);
    if (idx === -1) return VSTEP_SKILLS_ROTATION[0]; // fallback SPEAKING
    return VSTEP_SKILLS_ROTATION[(idx + 1) % VSTEP_SKILLS_ROTATION.length];
}

function calculateLessonRotation(classObj, dateStr, globalLessonNum) {
    const allDates = getCourseDates(classObj.schedule);
    let dateIdx = allDates.indexOf(dateStr);
    if (dateIdx === -1) {
        dateIdx = globalLessonNum ? globalLessonNum - 1 : 0;
    }

    let detectedCurrentSkill = null;
    
    // 1. Check previous lessons in this class
    for (let i = dateIdx - 1; i >= 0; i--) {
        const prevDate = allDates[i];
        const prevRecord = classObj.attendance && classObj.attendance[prevDate];
        if (prevRecord && prevRecord.details) {
            if (prevRecord.details.next) {
                const s = detectSkillFromText(prevRecord.details.next);
                if (s) {
                    detectedCurrentSkill = s;
                    break;
                }
            }
            if (prevRecord.details.topic) {
                const s = detectSkillFromText(prevRecord.details.topic);
                if (s) {
                    detectedCurrentSkill = getNextSkillInRotation(s);
                    break;
                }
            }
        }
    }

    // 2. Fallback to standard 4-skill modulo if no previous history
    if (!detectedCurrentSkill) {
        detectedCurrentSkill = VSTEP_SKILLS_ROTATION[dateIdx % 4];
    }

    // Calculate lesson cycle count for this skill
    const cycle = Math.max(1, Math.floor(dateIdx / 4) + 1);
    const lessonNumFormatted = String(cycle).padStart(2, '0');
    const suggestedTopic = `${detectedCurrentSkill} LESSON ${lessonNumFormatted}`;

    const nextSkill = getNextSkillInRotation(detectedCurrentSkill);
    const suggestedNext = nextSkill;

    return {
        currentSkill: detectedCurrentSkill,
        suggestedTopic,
        nextSkill,
        suggestedNext,
        cycle
    };
}

window.applySkillToTopic = function(skill, autoFillContent = false) {
    const topicInput = document.getElementById('ld-topic');
    const lessonNumEl = document.getElementById('ld-lesson-num');
    const num = lessonNumEl ? parseInt(lessonNumEl.value, 10) : 1;
    const cycle = Math.max(1, Math.floor((num - 1) / 4) + 1);
    const numFormatted = String(cycle).padStart(2, '0');

    if (topicInput) {
        topicInput.value = `${skill} LESSON ${numFormatted}`;
    }
    
    // Auto-update next skill accordingly
    const nextSkill = getNextSkillInRotation(skill);
    const nextInput = document.getElementById('ld-next');
    if (nextInput) {
        nextInput.value = nextSkill;
    }
    
    updateActiveSkillPills(skill, nextSkill);
    renderContentSuggestions(skill);

    if (autoFillContent) {
        const tmpl = VSTEP_SKILL_TEMPLATES[skill];
        if (tmpl) {
            const contentInput = document.getElementById('ld-content');
            const hwInput = document.getElementById('ld-homework');
            const noteInput = document.getElementById('ld-note');
            if (contentInput && !contentInput.value.trim() && tmpl.defaultContents.length > 0) {
                contentInput.value = tmpl.defaultContents[0];
            }
            if (hwInput && !hwInput.value.trim()) {
                hwInput.value = tmpl.defaultHomework;
            }
            if (noteInput && !noteInput.value.trim()) {
                noteInput.value = tmpl.defaultNote;
            }
        }
    }
};

window.applySkillToNext = function(skill) {
    const nextInput = document.getElementById('ld-next');
    if (nextInput) {
        nextInput.value = skill;
    }
    const topicVal = document.getElementById('ld-topic') ? document.getElementById('ld-topic').value : '';
    const topicSkill = detectSkillFromText(topicVal);
    updateActiveSkillPills(topicSkill, skill);
};

window.autoSuggestNextSkill = function() {
    const topicVal = document.getElementById('ld-topic') ? document.getElementById('ld-topic').value : '';
    const currSkill = detectSkillFromText(topicVal) || 'SPEAKING';
    const nextSkill = getNextSkillInRotation(currSkill);
    const nextInput = document.getElementById('ld-next');
    if (nextInput) {
        nextInput.value = nextSkill;
    }
    updateActiveSkillPills(currSkill, nextSkill);
    if (typeof showToast === 'function') {
        showToast(`✨ Đã gợi ý tiết tới: ${nextSkill}`);
    }
};

function updateActiveSkillPills(topicSkill, nextSkill) {
    document.querySelectorAll('#topic-skill-pills .skill-pill').forEach(btn => {
        if (btn.dataset.skill === topicSkill) btn.classList.add('active');
        else btn.classList.remove('active');
    });
    document.querySelectorAll('#next-skill-pills .skill-pill').forEach(btn => {
        if (btn.dataset.skill === nextSkill) btn.classList.add('active');
        else btn.classList.remove('active');
    });
}

function renderContentSuggestions(skill) {
    const box = document.getElementById('content-suggestions-box');
    if (!box) return;
    const tmpl = VSTEP_SKILL_TEMPLATES[skill];
    if (!tmpl || !tmpl.defaultContents || tmpl.defaultContents.length === 0) {
        box.innerHTML = '';
        box.classList.add('hidden');
        return;
    }
    box.innerHTML = `
        <div style="width:100%; font-size:0.75rem; color:var(--text-secondary); margin-bottom:4px; font-weight:700;">
            <i class="fa-solid fa-list-check" style="color:${tmpl.color};"></i> Bấm để chọn nhanh nội dung mẫu cho ${tmpl.label}:
        </div>
        ${tmpl.defaultContents.map(c => `
            <span class="content-suggestion-chip" onclick="fillLessonContent('${c.replace(/'/g, "\\'")}', '${tmpl.defaultHomework.replace(/'/g, "\\'")}', '${tmpl.defaultNote.replace(/\n/g, '\\n').replace(/'/g, "\\'")}')">
                ${c}
            </span>
        `).join('')}
    `;
}

window.fillLessonContent = function(content, defaultHw, defaultNote) {
    const contentInput = document.getElementById('ld-content');
    if (contentInput) contentInput.value = content;
    const hwInput = document.getElementById('ld-homework');
    if (hwInput && !hwInput.value.trim() && defaultHw) hwInput.value = defaultHw;
    const noteInput = document.getElementById('ld-note');
    if (noteInput && !noteInput.value.trim() && defaultNote) noteInput.value = defaultNote;
    if (typeof showToast === 'function') {
        showToast('✨ Đã áp dụng mẫu nội dung bài học!');
    }
};

// Generate Announcement Logic
window.openLessonDetails = async function(dateStr, globalLessonNum) {
    const classObj = appState.classes.find(c => c.id === appState.selectedClassId);
    if (!classObj) return;
    if (!classObj.attendance[dateStr]) {
        classObj.attendance[dateStr] = { absentIds: [], details: {} };
        saveState();
    }
    
    const record = classObj.attendance[dateStr];
    const details = record.details || {};
    
    document.getElementById('ld-date').value = dateStr;
    document.getElementById('ld-lesson-num').value = globalLessonNum;
    
    // 4-Skill Rotation Calculation (SPEAKING -> LISTENING -> WRITING -> READING)
    const rotation = calculateLessonRotation(classObj, dateStr, globalLessonNum);

    // If topic is empty, suggest standard topic based on rotation
    const initialTopic = (details.topic && details.topic.trim()) ? details.topic : rotation.suggestedTopic;
    document.getElementById('ld-topic').value = initialTopic;
    
    document.getElementById('ld-content').value = details.content || '';
    document.getElementById('ld-homework').value = details.homework || '';
    document.getElementById('ld-note').value = details.note || '';
    
    // If next lesson is empty, automatically suggest the next skill according to the rotation!
    const initialNext = (details.next && details.next.trim()) ? details.next : rotation.suggestedNext;
    document.getElementById('ld-next').value = initialNext;
    
    // Update active badges & content suggestions
    const currentSkill = detectSkillFromText(initialTopic) || rotation.currentSkill;
    const nextSkill = detectSkillFromText(initialNext) || rotation.nextSkill;
    updateActiveSkillPills(currentSkill, nextSkill);
    renderContentSuggestions(currentSkill);

    // Realtime listener on ld-topic: when teacher types or changes topic, auto-adapt ld-next
    const topicInput = document.getElementById('ld-topic');
    if (topicInput && !topicInput._hasRotationListener) {
        topicInput._hasRotationListener = true;
        topicInput.addEventListener('input', () => {
            const detected = detectSkillFromText(topicInput.value);
            if (detected) {
                const nextExpected = getNextSkillInRotation(detected);
                const nextInput = document.getElementById('ld-next');
                if (nextInput) {
                    const currentNextSkill = detectSkillFromText(nextInput.value);
                    if (!nextInput.value.trim() || currentNextSkill) {
                        nextInput.value = nextExpected;
                    }
                }
                updateActiveSkillPills(detected, detectSkillFromText(nextInput ? nextInput.value : '') || nextExpected);
                renderContentSuggestions(detected);
            }
        });
    }

    // Toggle content suggestions button
    const btnToggleSugg = document.getElementById('btn-toggle-content-suggestions');
    if (btnToggleSugg && !btnToggleSugg._hasClickListener) {
        btnToggleSugg._hasClickListener = true;
        btnToggleSugg.addEventListener('click', () => {
            const box = document.getElementById('content-suggestions-box');
            if (box) box.classList.toggle('hidden');
        });
    }

    // Load existing photos from IndexedDB or fallback
    let photos = await loadPhotosFromStorage(classObj.id, dateStr);
    if ((!photos || photos.length === 0) && record && record.images && record.images.length > 0) {
        photos = [...record.images];
    }
    currentEditingPhotos = photos ? [...photos] : [];
    renderEditingPhotoGrid();
    
    lessonDetailsModal.classList.add('active');
};

// Button "Lưu" (chỉ lưu nội dung & ảnh, không mở khung thông báo)
const btnSaveLessonOnly = document.getElementById('btn-save-lesson-only');
if (btnSaveLessonOnly) {
    btnSaveLessonOnly.addEventListener('click', async () => {
        const dateStr = document.getElementById('ld-date').value;
        const globalLessonNum = document.getElementById('ld-lesson-num').value;
        const res = await saveLessonDetailsData(dateStr, globalLessonNum);
        if (res) {
            lessonDetailsModal.classList.remove('active');
            showToast('Đã lưu nội dung buổi học thành công! 💾');
        }
    });
}

// Button "Lưu & Tạo Thông Báo"
document.getElementById('btn-generate-structured').addEventListener('click', async () => {
    const dateStr = document.getElementById('ld-date').value;
    const globalLessonNum = document.getElementById('ld-lesson-num').value;
    
    const res = await saveLessonDetailsData(dateStr, globalLessonNum);
    if (!res) return;
    
    const { classObj, record, topic, content, homework, note, next } = res;
    
    // Format Date: Friday, June 19th, 2026
    const englishDate = formatEnglishDate(dateStr);
    
    // Get lists
    const absentNames = classObj.students
        .filter(s => (record.absentIds || []).includes(s.id))
        .map(s => s.name);
        
    const hwNames = classObj.students
        .filter(s => (record.noHomeworkIds || []).includes(s.id))
        .map(s => s.name);
        
    const lessonNames = classObj.students
        .filter(s => (record.noLessonIds || []).includes(s.id))
        .map(s => s.name);
    
    // Build Announcement using the exact requested template
    const displayTopic = topic ? ` - ${topic}` : '';
    let announcement = `${classObj.name}${displayTopic} - ${englishDate}\n`;
    
    announcement += `🍄 Vắng: ${absentNames.length > 0 ? absentNames.join(', ') : 'Không có'}\n`;
    if (hwNames.length > 0) announcement += `🍄 Không làm bài: ${hwNames.join(', ')}\n`;
    if (lessonNames.length > 0) announcement += `🍄 Không thuộc bài: ${lessonNames.join(', ')}\n`;
    
    announcement += `🍄 Nội dung buổi học: ${content || 'Không có'}\n`;
    announcement += `🍄 Bài tập: ${homework || 'Không.'}\n`;
    announcement += `🍄 Lưu ý chung: ${note || 'Không có.'}\n`;
    
    if (next) {
        announcement += `🌱 Tiết tới chúng ta sẽ học ${next}.\n`;
    }
    
    lessonDetailsModal.classList.remove('active');
    document.getElementById('announcement-preview').textContent = announcement;
    announcementModal.classList.add('active');
    showToast('Đã lưu và tạo bài thông báo! ✨');
});

document.getElementById('btn-copy-announcement').addEventListener('click', () => {
    const text = document.getElementById('announcement-preview').textContent;
    navigator.clipboard.writeText(text).then(() => {
        const btn = document.getElementById('btn-copy-announcement');
        const orig = btn.innerHTML;
        btn.innerHTML = '<i class="fa-solid fa-check"></i> Đã Copy';
        setTimeout(() => { btn.innerHTML = orig; }, 2000);
    });
});

// --- RANDOM STUDENT PICKER LOGIC ---
let isRolling = false;
// Use MP3 for better Safari compatibility
const applauseSound = new Audio('https://assets.mixkit.co/active_storage/sfx/2013/2013-preview.mp3');

// Tab Switching
tabSlot.addEventListener('click', () => {
    tabSlot.classList.add('active');
    tabWheel.classList.remove('active');
    modeSlot.classList.remove('hidden');
    modeWheel.classList.add('hidden');
});

tabWheel.addEventListener('click', () => {
    tabWheel.classList.add('active');
    tabSlot.classList.remove('active');
    modeWheel.classList.remove('hidden');
    modeSlot.classList.add('hidden');
    drawWheel();
});

// Re-draw wheel if class changes
randomClassSelect.addEventListener('change', drawWheel);

btnPickRandom.addEventListener('click', () => {
    if (isRolling) return;

    const rewardBarSlot = document.getElementById('picker-reward-bar-slot');
    if (rewardBarSlot) rewardBarSlot.style.display = 'none';
    
    // Unlock Audio for browsers (Safari/Chrome) by playing and pausing immediately during user interaction
    applauseSound.volume = 0;
    applauseSound.play().then(() => {
        applauseSound.pause();
        applauseSound.currentTime = 0;
        applauseSound.volume = 1;
    }).catch(e => console.log('Audio unlock failed:', e));
    
    const classId = randomClassSelect.value;
    if (!classId) {
        alert('Vui lòng chọn một lớp để bốc thăm!');
        return;
    }
    
    const classObj = appState.classes.find(c => c.id === classId);
    if (!classObj || classObj.students.length === 0) {
        alert('Lớp này chưa có học viên nào!');
        return;
    }
    
    const students = classObj.students.map(s => s.name);
    isRolling = true;
    randomResultBox.classList.add('rolling');
    
    let rollCount = 0;
    const maxRolls = 30; // Number of times it switches names
    const intervalTime = 50; // ms per switch
    
    // Play a "rolling" effect
    const rollInterval = setInterval(() => {
        const randomName = students[Math.floor(Math.random() * students.length)];
        randomResultName.textContent = randomName;
        randomResultName.style.color = 'var(--text-secondary)';
        rollCount++;
        
        if (rollCount >= maxRolls) {
            clearInterval(rollInterval);
            isRolling = false;
            randomResultBox.classList.remove('rolling');
            
            // Final Pick
            const finalPick = students[Math.floor(Math.random() * students.length)];
            randomResultName.textContent = `🎉 ${finalPick} 🎉`;
            randomResultName.style.color = 'var(--primary)';
            
            // Audio & Visual Effects
            applauseSound.currentTime = 0;
            applauseSound.play().catch(e => console.log('Audio autoplay prevented'));

            // Show assessment reward bar
            const rewardBarSlot = document.getElementById('picker-reward-bar-slot');
            if (rewardBarSlot) rewardBarSlot.style.display = 'flex';
            
            if (typeof confetti === 'function') {
                const rect = randomResultBox.getBoundingClientRect();
                const xOrigin = (rect.left + rect.width / 2) / window.innerWidth;
                const yOrigin = (rect.top + rect.height / 2) / window.innerHeight;
                
                confetti({
                    particleCount: 150,
                    spread: 80,
                    origin: { x: xOrigin, y: yOrigin },
                    colors: ['#f2a6a6', '#a3d9b1', '#ffd1a9', '#cbaacb']
                });
            }
        }
    }, intervalTime);
});

// --- LUCKY WHEEL LOGIC ---
let wheelRotation = 0;
const wheelColors = ['#f2a6a6', '#a3d9b1', '#ffd1a9', '#cbaacb', '#fdf2f2', '#eee4e4'];

function drawWheel() {
    const classId = randomClassSelect.value;
    const ctx = luckyWheelCanvas.getContext('2d');
    const radius = luckyWheelCanvas.width / 2;
    ctx.clearRect(0, 0, luckyWheelCanvas.width, luckyWheelCanvas.height);
    
    if (!classId) return;
    const classObj = appState.classes.find(c => c.id === classId);
    if (!classObj || classObj.students.length === 0) return;
    
    const students = classObj.students.map(s => s.name);
    const numSlices = students.length;
    const arc = (2 * Math.PI) / numSlices;
    
    for (let i = 0; i < numSlices; i++) {
        const angle = i * arc;
        ctx.beginPath();
        ctx.fillStyle = wheelColors[i % wheelColors.length];
        ctx.moveTo(radius, radius);
        ctx.arc(radius, radius, radius, angle, angle + arc);
        ctx.lineTo(radius, radius);
        ctx.fill();
        
        ctx.save();
        ctx.translate(radius, radius);
        ctx.rotate(angle + arc / 2);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#5c4f4f';
        ctx.font = '14px Roboto Serif';
        
        // Truncate name if too long
        let displayName = students[i];
        if (displayName.length > 15) displayName = displayName.substring(0, 15) + '...';
        
        ctx.fillText(displayName, radius - 10, 5);
        ctx.restore();
    }
}

btnSpinWheel.addEventListener('click', () => {
    if (isRolling) return;

    const rewardBarWheel = document.getElementById('picker-reward-bar-wheel');
    if (rewardBarWheel) rewardBarWheel.style.display = 'none';
    
    const classId = randomClassSelect.value;
    if (!classId) {
        alert('Vui lòng chọn một lớp để bốc thăm!');
        return;
    }
    const classObj = appState.classes.find(c => c.id === classId);
    if (!classObj || classObj.students.length === 0) {
        alert('Lớp này chưa có học viên nào!');
        return;
    }
    
    // Unlock Audio
    applauseSound.volume = 0;
    applauseSound.play().then(() => {
        applauseSound.pause();
        applauseSound.currentTime = 0;
        applauseSound.volume = 1;
    }).catch(e => console.log('Audio unlock failed:', e));
    
    const students = classObj.students.map(s => s.name);
    isRolling = true;
    btnSpinWheel.disabled = true;
    wheelResultCenter.classList.remove('show');
    
    // Spin formula
    const numSlices = students.length;
    const spinSpins = Math.floor(Math.random() * 5) + 5; // 5 to 10 full spins
    const spinDegrees = Math.floor(Math.random() * 360);
    const totalRotation = wheelRotation + (spinSpins * 360) + spinDegrees;
    wheelRotation = totalRotation;
    
    luckyWheelCanvas.style.transform = `rotate(${wheelRotation}deg)`;
    
    setTimeout(() => {
        isRolling = false;
        btnSpinWheel.disabled = false;
        
        // Calculate winner
        const actualRotation = wheelRotation % 360;
        // The pointer is at top (270 degrees in canvas coords). 
        // We calculate which slice is at 270 degrees after the rotation.
        const sliceAngle = 360 / numSlices;
        const pointerAngle = (360 - actualRotation + 270) % 360;
        const winningIndex = Math.floor(pointerAngle / sliceAngle);
        const finalPick = students[winningIndex];
        
        // Audio & Visual Effects
        applauseSound.currentTime = 0;
        applauseSound.play().catch(e => console.log('Audio autoplay prevented'));
        
        if (typeof confetti === 'function') {
            const rect = luckyWheelCanvas.getBoundingClientRect();
            const xOrigin = (rect.left + rect.width / 2) / window.innerWidth;
            const yOrigin = (rect.top + rect.height / 2) / window.innerHeight;
            
            confetti({
                particleCount: 150,
                spread: 80,
                origin: { x: xOrigin, y: yOrigin },
                colors: ['#f2a6a6', '#a3d9b1', '#ffd1a9', '#cbaacb']
            });
        }
        
        wheelResultCenter.textContent = finalPick;
        wheelResultCenter.classList.add('show');

        // Show assessment reward bar
        const rewardBarWheel = document.getElementById('picker-reward-bar-wheel');
        if (rewardBarWheel) rewardBarWheel.style.display = 'flex';
        
    }, 3000); // 3 seconds matching the CSS transition
});

// Setup click handlers for student response reward buttons
document.querySelectorAll('.btn-reward').forEach(btn => {
    btn.addEventListener('click', (e) => {
        const pts = parseInt(btn.dataset.points, 10) || 10;
        const bar = btn.closest('.picker-reward-bar');
        if (bar) bar.style.display = 'none';

        if (typeof window !== 'undefined' && window.FlowerGarden) {
            window.FlowerGarden.addWaterDrops(pts, pts >= 10 ? 'Trả lời xuất sắc' : 'Trả lời tốt');
        }
        if (typeof confetti === 'function') {
            confetti({
                particleCount: 80,
                spread: 60,
                origin: { y: 0.7 },
                colors: ['#38BDF8', '#34D399', '#FBBF24']
            });
        }
    });
});

// ==========================================
// FLOWER GARDEN ("VƯỜN HOA CỦA CÔ NGUYỆT")
// Modularly loaded from flower_definitions.js & flower_garden.js
// ==========================================
if (typeof window !== 'undefined' && window.FlowerGarden) {
    window.FlowerGarden.init();
}

// ==========================================
// THÔNG ĐIỆP HÔM NAY (DAILY INSPIRATION BANNER)
// ==========================================
function initDailyInfoCard() {
    const card = document.getElementById('daily-info-card');
    if (!card) return;

    const enEl = document.getElementById('daily-quote-en');
    const viEl = document.getElementById('daily-quote-vi');
    const btnRefresh = document.getElementById('btn-refresh-daily-quote');

    const TODAY_CACHE_KEY = 'miss_nguyet_today_quote_cache_v1';
    const todayStr = new Date().toISOString().substring(0, 10);

    function displayQuote(q, animate = true) {
        if (!q) return;
        if (animate) {
            card.classList.add('fade-transition');
            setTimeout(() => {
                if (enEl) enEl.textContent = `"${q.english}"`;
                if (viEl) viEl.innerHTML = `<em>"${q.vietnamese}"</em>`;
                card.classList.remove('fade-transition');
            }, 180);
        } else {
            if (enEl) enEl.textContent = `"${q.english}"`;
            if (viEl) viEl.innerHTML = `<em>"${q.vietnamese}"</em>`;
        }
    }

    // Check if we already have today's quote cached
    let currentQuote = null;
    try {
        const cached = localStorage.getItem(TODAY_CACHE_KEY);
        if (cached) {
            const parsed = JSON.parse(cached);
            if (parsed && parsed.date === todayStr && parsed.quote) {
                currentQuote = parsed.quote;
            }
        }
    } catch(e) {}

    if (!currentQuote) {
        if (typeof window !== 'undefined' && typeof window.getRandomNonRepeatingQuote === 'function') {
            currentQuote = window.getRandomNonRepeatingQuote();
        } else if (typeof window !== 'undefined' && window.DAILY_INSPIRATION_QUOTES) {
            currentQuote = window.DAILY_INSPIRATION_QUOTES[0];
        } else {
            currentQuote = {
                english: "Believe you can and you're halfway there.",
                vietnamese: "Hãy tin rằng bạn có thể làm được, và bạn đã đi được nửa chặng đường rồi.",
                signature: "From Miss Nguyet with LOVE ❤️"
            };
        }
        try {
            localStorage.setItem(TODAY_CACHE_KEY, JSON.stringify({ date: todayStr, quote: currentQuote }));
        } catch(e) {}
    }

    displayQuote(currentQuote, false);

    // Refresh button click handler (non-repeating)
    if (btnRefresh && !btnRefresh._hasClick) {
        btnRefresh._hasClick = true;
        btnRefresh.addEventListener('click', () => {
            const icon = btnRefresh.querySelector('i');
            if (icon) {
                icon.classList.add('fa-spin');
                setTimeout(() => icon.classList.remove('fa-spin'), 600);
            }
            if (typeof window !== 'undefined' && typeof window.getRandomNonRepeatingQuote === 'function') {
                const nextQuote = window.getRandomNonRepeatingQuote();
                if (nextQuote) {
                    displayQuote(nextQuote, true);
                    try {
                        localStorage.setItem(TODAY_CACHE_KEY, JSON.stringify({ date: todayStr, quote: nextQuote }));
                    } catch(e) {}
                }
            }
        });
    }
}

// ==========================================
// ĐỒNG BỘ 2 CHIỀU TỰ ĐỘNG VỚI E-LEARNING PROFILE (GOOGLE SHEET CHUNG)
// ==========================================
const ELEARNING_SYNC_API = 'https://script.google.com/macros/s/AKfycbyV8efK2p2EuHl24OVW3njDJfAl12OOsArvvxgXVX0du1aM1_EbmtkUrkac9d9uZLmL/exec';
const ELEARNING_SYNC_KEY = 'PTMN_VSTEP_2026';
const ELEARNING_LESSON_SITE_ID = '__LESSON_LOG__';
const elearningLessonIdMap = {}; // "CB220|2026-12-16" -> { id, updatedAt }
const elearningPushTimers = {};
let elearningSyncInFlight = false;

function elNormalizeClassCode(name) {
    return String(name || '').replace(/^(LỚP|LOP|CLASS)\s*/i, '').replace(/\s+/g, '').toUpperCase().trim();
}

function elSlugName(str) {
    return String(str || '')
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd')
        .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function elInferLevel(clsCode) {
    const c = String(clsCode || '').toUpperCase();
    if (/^(TOEIC|TC|TO)/.test(c)) return 'TOEIC';
    if (/^B2/.test(c)) return 'B2';
    return 'B1';
}

function elDetectSkill(text) {
    const t = elSlugName(text).toUpperCase();
    if (t.includes('SPEAKING') || t.includes('NOI')) return 'SPEAKING';
    if (t.includes('LISTENING') || t.includes('NGHE')) return 'LISTENING';
    if (t.includes('WRITING') || t.includes('VIET') || t.includes('LUAN') || t.includes('THU')) return 'WRITING';
    if (t.includes('READING') || t.includes('DOC')) return 'READING';
    return '';
}

function elComputeLessonNum(classObj, dateStr) {
    try {
        if (classObj && classObj.schedule && typeof getCourseDates === 'function') {
            const dates = getCourseDates(classObj.schedule);
            const idx = dates.indexOf(dateStr);
            if (idx >= 0) return idx + 1;
        }
    } catch (_) {}
    const recorded = Object.keys((classObj && classObj.attendance) || {}).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
    const pos = recorded.indexOf(dateStr);
    return pos >= 0 ? pos + 1 : 1;
}

function elFormatVnDate(dateIso) {
    const m = String(dateIso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? `${m[3]}/${m[2]}/${m[1]}` : String(dateIso || '');
}

function elParseIsoFromDue(raw, fallbackId, payloadDate) {
    if (payloadDate && /^\d{4}-\d{2}-\d{2}$/.test(String(payloadDate).trim())) {
        return String(payloadDate).trim();
    }
    const s = String(raw || '').trim();
    const mIso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (mIso) return `${mIso[1]}-${mIso[2]}-${mIso[3]}`;
    const mVn = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (mVn) return `${mVn[3]}-${mVn[2].padStart(2, '0')}-${mVn[1].padStart(2, '0')}`;
    const mEng = s.match(/^[A-Za-z]{3}\s+([A-Za-z]{3})\s+(\d{1,2})\s+(\d{4})/);
    if (mEng) {
        const monMap = { jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06', jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12' };
        const mm = monMap[mEng[1].toLowerCase()];
        if (mm) return `${mEng[3]}-${mm}-${mEng[2].padStart(2, '0')}`;
    }
    const mId = String(fallbackId || '').match(/(\d{4}-\d{2}-\d{2})/);
    if (mId) return mId[1];
    return '';
}

function elSerializeInstructions(fields) {
    const clip = (s, n) => String(s || '').trim().slice(0, n);
    const cleanArr = (arr) => Array.isArray(arr) ? arr.map(x => String(x || '').trim()).filter(Boolean) : [];
    const num = Math.max(1, parseInt(fields.lessonNum, 10) || 1);
    const d = /^\d{4}-\d{2}-\d{2}$/.test(String(fields.dateIso || '')) ? String(fields.dateIso) : '';
    const sk = String(fields.skill || elDetectSkill(fields.topic || fields.content) || '').toUpperCase();
    const nx = clip(fields.next, 80);
    const v = cleanArr(fields.absent);
    const b = cleanArr(fields.noHw);
    const t = cleanArr(fields.noLesson);
    const pc = Math.max(0, parseInt(fields.photoCount, 10) || 0);
    const u = Number(fields.updatedAt) || Date.now();
    const build = (cLen, hLen, ntLen) => {
        const obj = { n: num, sk, c: clip(fields.content, cLen), h: clip(fields.homework, hLen), nt: clip(fields.note, ntLen), nx, u };
        if (d) obj.d = d;
        if (v.length) obj.v = v;
        if (b.length) obj.b = b;
        if (t.length) obj.t = t;
        if (pc > 0) obj.pc = pc;
        return JSON.stringify(obj);
    };
    const budgets = [[360, 200, 200], [220, 130, 130], [140, 90, 90], [80, 60, 60]];
    for (let i = 0; i < budgets.length; i++) {
        const j = build(budgets[i][0], budgets[i][1], budgets[i][2]);
        if (j.length <= 950) return j;
    }
    return build(60, 40, 40);
}

function elFetchDashboardJsonp(url) {
    return new Promise((resolve, reject) => {
        const cb = '__elCmSyncCb_' + Date.now() + '_' + Math.floor(Math.random() * 10000);
        const script = document.createElement('script');
        let done = false;
        const cleanup = () => {
            try { delete window[cb]; } catch (_) { window[cb] = undefined; }
            if (script.parentNode) script.parentNode.removeChild(script);
        };
        const timer = setTimeout(() => {
            if (!done) { done = true; cleanup(); reject(new Error('timeout')); }
        }, 20000);
        window[cb] = (data) => {
            if (!done) { done = true; clearTimeout(timer); cleanup(); resolve(data); }
        };
        script.onerror = () => {
            if (!done) { done = true; clearTimeout(timer); cleanup(); reject(new Error('jsonp_error')); }
        };
        script.src = url + (url.includes('?') ? '&' : '?') + 'callback=' + cb;
        document.head.appendChild(script);
    });
}

async function elFetchDashboard() {
    const url = `${ELEARNING_SYNC_API}?action=teacher_dashboard&days=1&classCode=ALL&key=${encodeURIComponent(ELEARNING_SYNC_KEY)}&_t=${Date.now()}`;
    try {
        const res = await fetch(url, { method: 'GET' });
        if (res.ok) return await res.json();
    } catch (_) {}
    return await elFetchDashboardJsonp(url);
}

async function pushSessionToElearning(classObj, dateStr) {
    if (!classObj || !dateStr || !classObj.attendance || !classObj.attendance[dateStr]) return false;
    const clsCode = elNormalizeClassCode(classObj.name);
    if (!clsCode || clsCode === 'CB206') return false;
    const rec = classObj.attendance[dateStr];
    const det = rec.details || {};
    const idToName = {};
    (classObj.students || []).forEach(s => { if (s && s.id && s.name) idToName[s.id] = String(s.name).trim(); });
    const absent = (rec.absentIds || []).map(id => idToName[id]).filter(Boolean);
    const noHw = (rec.noHomeworkIds || []).map(id => idToName[id]).filter(Boolean);
    const noLesson = (rec.noLessonIds || []).map(id => idToName[id]).filter(Boolean);
    const hasDetails = !!(String(det.topic || '').trim() || String(det.content || '').trim() || String(det.homework || '').trim() || String(det.note || '').trim() || String(det.next || '').trim());
    const hasAtt = absent.length > 0 || noHw.length > 0 || noLesson.length > 0;
    const photoCount = Number(rec.photoCount) || 0;
    if (!hasDetails && !hasAtt && photoCount === 0) return false;

    const lessonNum = elComputeLessonNum(classObj, dateStr);
    const topic = String(det.topic || '').trim() || `BUỔI ${lessonNum} (${elFormatVnDate(dateStr)})`;
    const skill = elDetectSkill(topic) || elDetectSkill(det.content || '');
    const key = `${clsCode}|${dateStr}`;
    const existing = elearningLessonIdMap[key];
    const id = rec.elearningId || (existing && existing.id) || `lp_cm_${clsCode}_${dateStr}`;
    const nowTs = Number(rec.updatedAt) || Date.now();
    const instructions = elSerializeInstructions({
        lessonNum, dateIso: dateStr, skill,
        content: det.content || '',
        homework: det.homework || '',
        note: det.note || '',
        next: det.next || '',
        topic, absent, noHw, noLesson, photoCount, updatedAt: nowTs
    });

    try {
        const res = await fetch(ELEARNING_SYNC_API, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({
                action: 'save_assignment',
                key: ELEARNING_SYNC_KEY,
                id,
                classCode: clsCode,
                level: elInferLevel(clsCode),
                title: topic,
                siteId: ELEARNING_LESSON_SITE_ID,
                siteName: `Buổi ${lessonNum}${skill ? ` | ${skill}` : ''}`,
                instructions,
                dueDate: dateStr
            })
        });
        const json = await res.json().catch(() => null);
        if (json && json.ok) {
            rec.elearningId = id;
            rec.updatedAt = nowTs;
            elearningLessonIdMap[key] = { id, updatedAt: nowTs };
            try { localStorage.setItem('attendance_app_v2', JSON.stringify(appState)); } catch (_) {}
            return true;
        }
    } catch (_) {}
    return false;
}

function schedulePushSessionToElearning(classObj, dateStr, immediate) {
    if (!classObj || !dateStr) return;
    const key = `${elNormalizeClassCode(classObj.name)}|${dateStr}`;
    if (elearningPushTimers[key]) clearTimeout(elearningPushTimers[key]);
    elearningPushTimers[key] = setTimeout(() => {
        delete elearningPushTimers[key];
        pushSessionToElearning(classObj, dateStr);
    }, immediate ? 150 : 1500);
}

async function syncWithElearningCloud() {
    if (elearningSyncInFlight) return;
    elearningSyncInFlight = true;
    try {
        const res = await elFetchDashboard();
        if (!res || !res.ok || !Array.isArray(res.assignments)) return;

        const remoteLessons = [];
        res.assignments.forEach((a) => {
            if (!a || String(a.siteId || '').trim() !== ELEARNING_LESSON_SITE_ID) return;
            let p = {};
            const inst = String(a.instructions || '').trim();
            if (inst.startsWith('{')) { try { p = JSON.parse(inst); } catch (_) { p = { c: inst }; } }
            else if (inst) p = { c: inst };
            const classCode = elNormalizeClassCode(a.classCode);
            const dateIso = elParseIsoFromDue(a.dueDate, a.id, p.d);
            if (!classCode || !dateIso) return;
            const updatedAt = Number(p.u) || 0;
            const item = {
                id: a.id,
                classCode,
                dateIso,
                topic: String(a.title || '').trim(),
                content: String(p.c || '').trim(),
                homework: String(p.h || '').trim(),
                note: String(p.nt || '').trim(),
                next: String(p.nx || '').trim(),
                absent: Array.isArray(p.v) ? p.v : [],
                noHw: Array.isArray(p.b) ? p.b : [],
                noLesson: Array.isArray(p.t) ? p.t : [],
                photoCount: Math.max(0, Number(p.pc) || 0),
                updatedAt
            };
            remoteLessons.push(item);
            elearningLessonIdMap[`${classCode}|${dateIso}`] = { id: a.id, updatedAt };
        });

        // Bước 1: Kéo các buổi mới/đã sửa từ E-Learning Profile -> CLASS MANAGEMENT
        let pulledCount = 0;
        remoteLessons.forEach((lp) => {
            const clsObj = (appState.classes || []).find(c => elNormalizeClassCode(c.name) === lp.classCode);
            if (!clsObj) return;
            if (!clsObj.attendance) clsObj.attendance = {};
            const localRec = clsObj.attendance[lp.dateIso];
            const localUp = localRec ? (Number(localRec.updatedAt) || 0) : 0;
            const localDet = (localRec && localRec.details) || {};
            const localHasContent = !!(localDet.topic || localDet.content || localDet.homework || localDet.note);
            const remoteHasContent = !!(lp.topic || lp.content || lp.homework || lp.note);

            const shouldPull = !localRec || (lp.updatedAt > 0 && lp.updatedAt > localUp + 500) || (!localHasContent && remoteHasContent && localUp === 0);
            if (!shouldPull) {
                if (localRec && !localRec.elearningId) localRec.elearningId = lp.id;
                return;
            }
            const mapNames = (names) => {
                const set = new Set((names || []).map(elSlugName).filter(Boolean));
                return (clsObj.students || []).filter(s => s && set.has(elSlugName(s.name))).map(s => s.id);
            };
            clsObj.attendance[lp.dateIso] = {
                absentIds: mapNames(lp.absent),
                noHomeworkIds: mapNames(lp.noHw),
                noLessonIds: mapNames(lp.noLesson),
                details: {
                    topic: lp.topic,
                    content: lp.content,
                    homework: lp.homework,
                    note: lp.note,
                    next: lp.next
                },
                photoCount: Math.max(lp.photoCount, (localRec && localRec.photoCount) || 0),
                updatedAt: lp.updatedAt || Date.now(),
                elearningId: lp.id
            };
            pulledCount++;
        });

        if (pulledCount > 0) {
            appState.lastModified = Date.now();
            try { localStorage.setItem('attendance_app_v2', JSON.stringify(appState)); } catch (_) {}
            if (appState.selectedClassId) renderMatrix();
            else showHomeView();
            if (typeof showToast === 'function') {
                showToast(`Đã tự động đồng bộ ${pulledCount} buổi học từ E-Learning!`);
            }
        }

        // Bước 2: Đẩy các buổi cũ/mới hơn của các lớp đang dạy từ CLASS MANAGEMENT -> E-Learning Profile
        const toPush = [];
        (appState.classes || []).forEach((clsObj) => {
            if (!clsObj || clsObj.archived || !clsObj.attendance) return;
            const clsCode = elNormalizeClassCode(clsObj.name);
            if (!clsCode || clsCode === 'CB206') return;
            Object.keys(clsObj.attendance).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort().forEach((dateStr) => {
                const rec = clsObj.attendance[dateStr];
                if (!rec) return;
                const det = rec.details || {};
                const hasAny = !!(
                    (det.topic || det.content || det.homework || det.note || det.next || '').trim() ||
                    (rec.absentIds && rec.absentIds.length) ||
                    (rec.noHomeworkIds && rec.noHomeworkIds.length) ||
                    (rec.noLessonIds && rec.noLessonIds.length) ||
                    (rec.photoCount > 0)
                );
                if (!hasAny) return;
                const remoteInfo = elearningLessonIdMap[`${clsCode}|${dateStr}`];
                const localUp = Number(rec.updatedAt) || 0;
                if (!remoteInfo || (localUp > 0 && localUp > (remoteInfo.updatedAt || 0) + 500)) {
                    toPush.push({ clsObj, dateStr });
                }
            });
        });

        // Đẩy các buổi mới nhất trước để cô thấy ngay các buổi gần đây, chạy 3 luồng song song cho nhanh
        toPush.sort((a, b) => b.dateStr.localeCompare(a.dateStr));

        if (toPush.length > 0) {
            let pushedCount = 0;
            let cursor = 0;
            const total = toPush.length;
            if (typeof showToast === 'function') {
                showToast(`Đang đồng bộ ${total} buổi học sang E-Learning...`);
            }
            const worker = async () => {
                while (cursor < total) {
                    const idx = cursor++;
                    const item = toPush[idx];
                    const ok = await pushSessionToElearning(item.clsObj, item.dateStr);
                    if (ok) {
                        pushedCount++;
                        updateCloudStatus(`E-Learning ${pushedCount}/${total}`, 'fa-spinner fa-spin');
                    }
                }
            };
            await Promise.all([worker(), worker(), worker()]);
            updateCloudStatus('Đã đồng bộ', 'fa-check');
            setTimeout(() => updateCloudStatus('Đám mây: Bật', 'fa-cloud'), 3000);
            if (pushedCount > 0 && typeof showToast === 'function') {
                showToast(`Đã đồng bộ đủ ${pushedCount}/${total} buổi học sang E-Learning!`);
            }
        }
    } catch (_) {
    } finally {
        elearningSyncInFlight = false;
    }
}

document.addEventListener('DOMContentLoaded', init);
