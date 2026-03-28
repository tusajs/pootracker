// --- Хранилище и ключ ---
const STORAGE_KEY = "poop_entries";
let entries = [];

// DOM элементы
const currentDatetimeSpan = document.getElementById("currentDatetime");
const starContainer = document.getElementById("starRatingWidget");
const ratingValueInput = document.getElementById("ratingValue");
const ratingHint = document.getElementById("ratingHint");
const commentInput = document.getElementById("commentInput");
const photoInput = document.getElementById("photoInput");
const photoPreview = document.getElementById("photoPreview");
const addBtn = document.getElementById("addBtn");
const entriesListDiv = document.getElementById("entriesList");
const entriesCountSpan = document.getElementById("entriesCount");

// Кнопки управления данными
const exportBtn = document.getElementById("exportBtn");
const importFileInput = document.getElementById("importFileInput");
const clearAllBtn = document.getElementById("clearAllBtn");

// --- Инициализация ---
function loadEntries() {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
        try {
            entries = JSON.parse(stored);
            // Проверяем, что каждое фото корректно (базовое восстановление)
            entries = entries.map(entry => ({
                ...entry,
                photoData: entry.photoData || null,
                photoMime: entry.photoMime || null
            }));
        } catch(e) { entries = []; }
    } else {
        entries = [];
    }
    renderEntries();
}

function saveEntries() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    renderEntries();
}

// --- Вспомогательные ---
function updateCurrentDateTime() {
    const now = new Date();
    const formatted = now.toLocaleString('ru-RU', {
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit'
    });
    currentDatetimeSpan.textContent = formatted;
}

// Рендер звездной оценки в форме
let currentRating = 0;
function renderStarWidget() {
    starContainer.innerHTML = '';
    for (let i = 1; i <= 5; i++) {
        const starSpan = document.createElement('span');
        starSpan.classList.add('star');
        starSpan.textContent = '☆';
        if (i <= currentRating) {
            starSpan.textContent = '★';
            starSpan.classList.add('active');
        } else {
            starSpan.textContent = '☆';
            starSpan.classList.remove('active');
        }
        starSpan.addEventListener('click', (e) => {
            e.stopPropagation();
            currentRating = i;
            ratingValueInput.value = currentRating;
            updateStarDisplay();
            ratingHint.textContent = `Оценка: ${currentRating} звезд${getStarWord(currentRating)}`;
        });
        starContainer.appendChild(starSpan);
    }
}

function updateStarDisplay() {
    const stars = document.querySelectorAll('#starRatingWidget .star');
    stars.forEach((star, idx) => {
        if (idx < currentRating) {
            star.textContent = '★';
            star.classList.add('active');
        } else {
            star.textContent = '☆';
            star.classList.remove('active');
        }
    });
}

function getStarWord(rating) {
    if (rating === 1) return 'а';
    if (rating >= 2 && rating <= 4) return 'ы';
    return '';
}

// Предпросмотр фото
photoInput.addEventListener('change', (event) => {
    const file = event.target.files[0];
    if (!file) {
        photoPreview.innerHTML = '';
        return;
    }
    if (!file.type.startsWith('image/')) {
        alert('Пожалуйста, выберите изображение');
        photoInput.value = '';
        return;
    }
    const reader = new FileReader();
    reader.onload = function(e) {
        photoPreview.innerHTML = `<img src="${e.target.result}" alt="preview">`;
    };
    reader.readAsDataURL(file);
});

// Добавить запись
function addEntry() {
    const now = new Date();
    const dateStr = now.toISOString();
    const displayDateTime = now.toLocaleString('ru-RU');

    const rating = parseInt(ratingValueInput.value, 10);
    if (isNaN(rating) || rating < 0 || rating > 5) {
        alert('Пожалуйста, выберите оценку от 0 до 5 звёзд');
        return;
    }

    const comment = commentInput.value.trim() || '';

    let photoData = null;
    let photoMime = null;
    const previewImg = photoPreview.querySelector('img');
    if (previewImg && previewImg.src && previewImg.src.startsWith('data:image')) {
        photoData = previewImg.src; // полная base64
        // попробуем вытащить mime
        const match = photoData.match(/^data:(image\/\w+);base64,/);
        if (match) photoMime = match[1];
    }

    const newEntry = {
        id: Date.now() + Math.random() * 10000,
        timestamp: dateStr,
        displayDateTime: displayDateTime,
        rating: rating,
        comment: comment,
        photoData: photoData,
        photoMime: photoMime
    };

    entries.unshift(newEntry); // новые сверху
    saveEntries();

    // Сброс формы (но не дату/время, они обновляются динамически)
    currentRating = 0;
    ratingValueInput.value = '0';
    updateStarDisplay();
    commentInput.value = '';
    photoInput.value = '';
    photoPreview.innerHTML = '';
    ratingHint.textContent = 'Нажмите на звёзды, чтобы оценить';
    updateCurrentDateTime(); // обновим отображение актуального времени
}

// Удалить запись
function deleteEntry(id) {
    entries = entries.filter(entry => entry.id !== id);
    saveEntries();
}

// Рендер всего списка
function renderEntries() {
    if (!entriesListDiv) return;
    if (entries.length === 0) {
        entriesListDiv.innerHTML = `<div class="empty-state">💩 Пока нет ни одной записи. Добавьте первый акт! 💪</div>`;
        entriesCountSpan.textContent = `0 записей`;
        return;
    }
    entriesCountSpan.textContent = `${entries.length} ${getDeclension(entries.length)}`;

    const html = entries.map(entry => {
        const starsFull = '★'.repeat(entry.rating) + '☆'.repeat(5 - entry.rating);
        const commentHtml = entry.comment ? `<div class="entry-comment">📌 ${escapeHtml(entry.comment)}</div>` : '';
        let photoHtml = '';
        if (entry.photoData) {
            photoHtml = `<div class="entry-photo"><img src="${entry.photoData}" alt="фото испражнения"></div>`;
        }
        return `
            <div class="entry-card" data-id="${entry.id}">
                <div class="entry-header">
                    <span class="entry-date">🗓️ ${escapeHtml(entry.displayDateTime)}</span>
                    <span class="entry-rating">${starsFull}</span>
                    <button class="delete-btn" data-id="${entry.id}" title="Удалить">🗑️</button>
                </div>
                ${commentHtml}
                ${photoHtml}
            </div>
        `;
    }).join('');

    entriesListDiv.innerHTML = html;

    // Вешаем обработчики на кнопки удаления
    document.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const id = Number(btn.dataset.id);
            deleteEntry(id);
        });
    });
}

function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>]/g, function(m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    }).replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, function(c) {
        return c;
    });
}

function getDeclension(count) {
    const lastDigit = count % 10;
    const lastTwo = count % 100;
    if (lastTwo >= 11 && lastTwo <= 14) return 'записей';
    if (lastDigit === 1) return 'запись';
    if (lastDigit >= 2 && lastDigit <= 4) return 'записи';
    return 'записей';
}

// --- ЭКСПОРТ ---
function exportData() {
    if (entries.length === 0) {
        alert('Нет данных для экспорта. Сначала добавьте записи.');
        return;
    }
    const dataToExport = JSON.stringify(entries, null, 2);
    const blob = new Blob([dataToExport], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pooptracker_export_${new Date().toISOString().slice(0,19)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// --- ИМПОРТ (замена данных)---
function importData(file) {
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const importedEntries = JSON.parse(e.target.result);
            if (!Array.isArray(importedEntries)) {
                throw new Error('Неверный формат: ожидается массив записей');
            }
            // Валидация минимальной структуры
            const isValid = importedEntries.every(entry =>
                typeof entry === 'object' && entry !== null &&
                (entry.id !== undefined && entry.timestamp && typeof entry.rating === 'number')
            );
            if (!isValid) {
                throw new Error('Файл повреждён или содержит некорректные поля');
            }
            if (confirm(`Импорт полностью заменит текущую историю (${entries.length} записей). Продолжить?`)) {
                entries = importedEntries;
                saveEntries();
                alert(`Успешно импортировано ${entries.length} записей!`);
                // обновим форму, очистим предпросмотр
                resetFormAfterImport();
            }
        } catch (err) {
            alert('Ошибка импорта: ' + err.message);
        }
    };
    reader.onerror = () => alert('Не удалось прочитать файл');
    reader.readAsText(file);
}

function resetFormAfterImport() {
    currentRating = 0;
    ratingValueInput.value = '0';
    updateStarDisplay();
    commentInput.value = '';
    photoInput.value = '';
    photoPreview.innerHTML = '';
    ratingHint.textContent = 'Нажмите на звёзды, чтобы оценить';
    updateCurrentDateTime();
}

// Очистка всех данных
function clearAllHistory() {
    if (entries.length === 0) {
        alert('История уже пуста');
        return;
    }
    if (confirm(`ВНИМАНИЕ! Удалить ВСЕ записи (${entries.length} шт.) безвозвратно?`)) {
        entries = [];
        saveEntries();
        resetFormAfterImport();
        alert('Вся история очищена');
    }
}

// --- Инициализация и слушатели ---
function init() {
    loadEntries();
    updateCurrentDateTime();
    setInterval(updateCurrentDateTime, 1000);
    currentRating = 0;
    ratingValueInput.value = '0';
    renderStarWidget();

    addBtn.addEventListener('click', addEntry);
    exportBtn.addEventListener('click', exportData);
    clearAllBtn.addEventListener('click', clearAllHistory);
    importFileInput.addEventListener('change', (e) => {
        if (e.target.files && e.target.files.length > 0) {
            importData(e.target.files[0]);
            importFileInput.value = ''; // очищаем, чтобы можно было повторно выбрать тот же файл
        }
    });
}

init();