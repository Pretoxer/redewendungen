const START_DATE = '2026-07-11';

const state = {
  view: 'today',
  currentDay: 0,
  favorites: new Set(JSON.parse(localStorage.getItem('rw-favs') || '[]')),
  searchQuery: ''
};

function getUnlockedCount() {
  const start = new Date(START_DATE + 'T00:00:00');
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const diff = Math.floor((now - start) / 86400000);
  return Math.max(0, Math.min(diff + 1, REDEWENDUNGEN.length));
}

function saveFavorites() {
  localStorage.setItem('rw-favs', JSON.stringify([...state.favorites]));
}

function toggleFav(index) {
  if (state.favorites.has(index)) {
    state.favorites.delete(index);
  } else {
    state.favorites.add(index);
  }
  saveFavorites();
  render();
}

function showDetail(index) {
  const r = REDEWENDUNGEN[index];
  const overlay = document.getElementById('modal-overlay');
  const isFav = state.favorites.has(index);
  document.getElementById('modal-content').innerHTML = `
    <button class="close-btn" onclick="closeModal()">✕</button>
    <button class="fav-btn ${isFav ? 'active' : ''}" onclick="toggleFav(${index}); showDetail(${index})" style="top:12px;right:52px">${isFav ? '★' : '☆'}</button>
    <div class="redewendung">${r.text}</div>
    <div class="section-label">Bedeutung</div>
    <div class="bedeutung">${r.bedeutung}</div>
    <div class="divider"></div>
    <div class="section-label">Herkunft</div>
    <div class="herkunft">${r.herkunft}</div>
  `;
  overlay.classList.add('open');
}

function closeModal() {
  document.getElementById('modal-overlay').classList.remove('open');
}

function renderToday() {
  const unlocked = getUnlockedCount();
  if (unlocked === 0) {
    return `
      <div class="today-view">
        <div class="empty-state">
          <div class="empty-icon">📅</div>
          <div>Es geht am <strong>${new Date(START_DATE).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })}</strong> los!<br>Dann wartet hier jeden Tag eine neue Redewendung auf dich.</div>
        </div>
      </div>
    `;
  }

  const todayIndex = Math.min(unlocked - 1, REDEWENDUNGEN.length - 1);
  const dayIndex = state.currentDay >= 0 && state.currentDay < unlocked ? state.currentDay : todayIndex;
  state.currentDay = dayIndex;
  const r = REDEWENDUNGEN[dayIndex];
  const isFav = state.favorites.has(dayIndex);

  return `
    <div class="today-view">
      <div class="day-badge">📖 Tag ${dayIndex + 1} von ${REDEWENDUNGEN.length}</div>
      <div class="progress-bar"><div class="fill" style="width:${(unlocked / REDEWENDUNGEN.length) * 100}%"></div></div>
      <div class="progress-text">${unlocked} von ${REDEWENDUNGEN.length} freigeschaltet</div>
      <div class="card">
        <button class="fav-btn ${isFav ? 'active' : ''}" onclick="toggleFav(${dayIndex})">${isFav ? '★' : '☆'}</button>
        <div class="redewendung">${r.text}</div>
        <div class="section-label">Bedeutung</div>
        <div class="bedeutung">${r.bedeutung}</div>
        <div class="divider"></div>
        <div class="section-label">Herkunft</div>
        <div class="herkunft">${r.herkunft}</div>
      </div>
      <div class="nav-arrows">
        <button onclick="state.currentDay--;render()" ${dayIndex === 0 ? 'disabled' : ''}>‹</button>
        <span class="day-counter">Tag ${dayIndex + 1} / ${unlocked}</span>
        <button onclick="state.currentDay++;render()" ${dayIndex >= unlocked - 1 ? 'disabled' : ''}>›</button>
      </div>
    </div>
  `;
}

function renderList() {
  const unlocked = getUnlockedCount();
  const query = state.searchQuery.toLowerCase();
  let html = `
    <div class="list-view">
      <div class="search-bar">
        <input type="text" placeholder="Suchen…" value="${state.searchQuery}" oninput="state.searchQuery=this.value;render()">
      </div>
  `;

  for (let i = 0; i < unlocked; i++) {
    const r = REDEWENDUNGEN[i];
    if (query && !r.text.toLowerCase().includes(query) && !r.bedeutung.toLowerCase().includes(query)) continue;
    const isFav = state.favorites.has(i);
    html += `
      <div class="list-item" onclick="showDetail(${i})">
        <div class="number">${i + 1}</div>
        <div class="item-text">
          <div class="item-title">${r.text}</div>
          <div class="item-preview">${r.bedeutung}</div>
        </div>
        <div class="item-fav ${isFav ? 'active' : ''}">★</div>
      </div>
    `;
  }

  if (!query) {
    const remaining = REDEWENDUNGEN.length - unlocked;
    if (remaining > 0) {
      html += `
        <div class="locked-item">
          <div class="lock-icon">🔒</div>
          <div class="lock-text">Noch ${remaining} Redewendungen warten auf dich</div>
        </div>
      `;
    }
  }

  html += '</div>';
  return html;
}

function renderFavorites() {
  if (state.favorites.size === 0) {
    return `
      <div class="empty-state">
        <div class="empty-icon">☆</div>
        <div>Noch keine Favoriten.<br>Tippe auf den Stern, um Redewendungen zu speichern.</div>
      </div>
    `;
  }

  const sorted = [...state.favorites].sort((a, b) => a - b);
  let html = '<div class="fav-view">';
  for (const i of sorted) {
    const r = REDEWENDUNGEN[i];
    html += `
      <div class="list-item" onclick="showDetail(${i})">
        <div class="number">${i + 1}</div>
        <div class="item-text">
          <div class="item-title">${r.text}</div>
          <div class="item-preview">${r.bedeutung}</div>
        </div>
        <div class="item-fav active">★</div>
      </div>
    `;
  }
  html += '</div>';
  return html;
}

function render() {
  const main = document.getElementById('main');
  const titles = { today: 'Redewendung des Tages', list: 'Alle Redewendungen', favorites: 'Favoriten' };
  const subtitles = { today: 'Jeden Tag eine neue entdecken', list: `${getUnlockedCount()} freigeschaltet`, favorites: `${state.favorites.size} gespeichert` };

  document.getElementById('title').textContent = titles[state.view];
  document.getElementById('subtitle').textContent = subtitles[state.view];

  if (state.view === 'today') main.innerHTML = renderToday();
  else if (state.view === 'list') main.innerHTML = renderList();
  else main.innerHTML = renderFavorites();

  document.querySelectorAll('nav button').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.view === state.view);
  });

  if (state.view === 'list') {
    const input = main.querySelector('.search-bar input');
    if (input && state.searchQuery) {
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    }
  }
}

function switchView(view) {
  state.view = view;
  state.searchQuery = '';
  if (view === 'today') state.currentDay = getUnlockedCount() - 1;
  render();
  window.scrollTo(0, 0);
}

document.getElementById('modal-overlay').addEventListener('click', e => {
  if (e.target === e.currentTarget) closeModal();
});

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js');
}

render();
