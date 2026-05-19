// js/teams-ui.js

const teamsUI = {
  _teamId:    null,
  _memberId:  null,
  _moveCache: {},   // pokemonId → string[]
  _itemCache: null, // string[]

  init() {
    document.getElementById('team-new-btn').addEventListener('click', () => this._create());
    document.getElementById('team-back-btn').addEventListener('click', () => this._showList());
    document.getElementById('team-delete-btn').addEventListener('click', () => this._deleteTeam());

    const nameInput = document.getElementById('team-name-input');
    nameInput.addEventListener('blur',    e => { if (this._teamId) teams.rename(this._teamId, e.target.value); });
    nameInput.addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });

    // Pokémon picker modal
    document.getElementById('tb-pk-close').addEventListener('click', () => this._closePkModal());
    document.getElementById('tb-pk-overlay').addEventListener('click', e => {
      if (e.target.id === 'tb-pk-overlay') this._closePkModal();
    });
    document.getElementById('tb-pk-search').addEventListener('input', e => this._searchPk(e.target.value));

    // Member editor modal
    document.getElementById('tb-me-close').addEventListener('click', () => this._closeMeModal());
    document.getElementById('tb-me-overlay').addEventListener('click', e => {
      if (e.target.id === 'tb-me-overlay') this._closeMeModal();
    });
    document.getElementById('tb-me-remove').addEventListener('click', () => this._removeMember());
  },

  show() { this._showList(); },

  // =========================================
  // LISTA DE TIMES
  // =========================================

  _showList() {
    this._teamId = null;
    document.getElementById('team-list-view').classList.remove('hidden');
    document.getElementById('team-editor-view').classList.add('hidden');
    this._renderList();
  },

  _renderList() {
    const all = teams.getAll();
    const el  = document.getElementById('teams-list');
    if (!all.length) {
      el.innerHTML = '<p class="teams-empty">Nenhum time ainda. Crie o seu!</p>';
      return;
    }
    el.innerHTML = all.map(t => {
      const sprites = Array.from({ length: 6 }, (_, i) => {
        const m = t.members[i];
        return m
          ? `<img class="tl-sprite" src="${m.sprite}" alt="${m.name}" title="${m.name}" />`
          : `<span class="tl-slot-empty"></span>`;
      }).join('');
      return `
        <div class="team-card">
          <div class="team-card-body">
            <span class="team-card-name">${t.name}</span>
            <div class="team-card-sprites">${sprites}</div>
          </div>
          <div class="team-card-actions">
            <button class="btn-team-edit" data-id="${t.id}">Editar</button>
            <button class="btn-team-del"  data-id="${t.id}" title="Excluir">✕</button>
          </div>
        </div>
      `;
    }).join('');
    el.querySelectorAll('.btn-team-edit').forEach(b =>
      b.addEventListener('click', () => this._openEditor(Number(b.dataset.id)))
    );
    el.querySelectorAll('.btn-team-del').forEach(b =>
      b.addEventListener('click', () => { teams.remove(Number(b.dataset.id)); this._renderList(); })
    );
  },

  _create() {
    const t = teams.create();
    this._openEditor(t.id);
  },

  // =========================================
  // EDITOR DO TIME
  // =========================================

  _openEditor(id) {
    this._teamId = id;
    const t = teams.get(id);
    document.getElementById('team-list-view').classList.add('hidden');
    document.getElementById('team-editor-view').classList.remove('hidden');
    document.getElementById('team-name-input').value = t.name;
    this._renderSlots();
  },

  _renderSlots() {
    const t  = teams.get(this._teamId);
    const el = document.getElementById('team-slots');
    el.innerHTML = Array.from({ length: 6 }, (_, i) => {
      const m = t.members[i];
      if (!m) return `
        <div class="team-slot empty" data-idx="${i}">
          <span class="slot-plus">+</span>
          <span class="slot-add-lbl">Adicionar</span>
        </div>`;

      const moveTags = (m.moves || []).filter(Boolean).length
        ? (m.moves || []).filter(Boolean).map(mv => `<span class="slot-move">${mv.replace(/-/g, ' ')}</span>`).join('')
        : '<span class="slot-no-data">Sem golpes</span>';
      const itemTag = m.item
        ? `<span class="slot-item">${m.item.replace(/-/g, ' ')}</span>`
        : '<span class="slot-no-data">Sem item</span>';

      return `
        <div class="team-slot filled" data-id="${m.id}">
          <button class="slot-x" data-id="${m.id}" title="Remover">✕</button>
          <img class="slot-sprite"
               src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${m.id}.png"
               alt="${m.name}"
               onerror="this.src='${m.sprite}'" />
          <div class="slot-details">
            <span class="slot-name">${m.name}</span>
            <div class="slot-moves">${moveTags}</div>
            <div class="slot-item-row">${itemTag}</div>
          </div>
        </div>`;
    }).join('');

    el.querySelectorAll('.team-slot.empty').forEach(s =>
      s.addEventListener('click', () => this._openPkModal())
    );
    el.querySelectorAll('.team-slot.filled').forEach(s =>
      s.addEventListener('click', e => {
        if (!e.target.classList.contains('slot-x')) this._openMeModal(Number(s.dataset.id));
      })
    );
    el.querySelectorAll('.slot-x').forEach(b =>
      b.addEventListener('click', e => {
        e.stopPropagation();
        teams.removeMember(this._teamId, Number(b.dataset.id));
        this._renderSlots();
      })
    );
  },

  _deleteTeam() {
    if (!confirm(`Excluir "${teams.get(this._teamId)?.name}"?`)) return;
    teams.remove(this._teamId);
    this._showList();
  },

  // =========================================
  // MODAL: ESCOLHER POKÉMON
  // =========================================

  _openPkModal() {
    const t = teams.get(this._teamId);
    if (t && t.members.length >= 6) return;
    document.getElementById('tb-pk-overlay').classList.remove('hidden');
    document.getElementById('tb-pk-search').value = '';
    document.getElementById('tb-pk-results').innerHTML = '';
    setTimeout(() => document.getElementById('tb-pk-search').focus(), 50);
  },

  _closePkModal() {
    document.getElementById('tb-pk-overlay').classList.add('hidden');
  },

  async _searchPk(query) {
    const container = document.getElementById('tb-pk-results');
    if (query.length < 2) { container.innerHTML = ''; return; }
    const all = await api.getAllPokemon();
    const matches = all
      .map(p => ({ ...p, score: api.scoreMatch(p.name, query) }))
      .filter(p => p.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);
    if (!matches.length) {
      container.innerHTML = '<p class="tb-no-results">Nenhum Pokémon encontrado.</p>';
      return;
    }
    const t = teams.get(this._teamId);
    container.innerHTML = matches.map(p => {
      const inTeam = t?.members.some(m => m.id === p.id);
      return `
        <div class="tb-pk-row ${inTeam ? 'in-team' : ''}" data-id="${p.id}" data-name="${p.name}">
          <img src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${p.id}.png" alt="${p.name}" />
          <span class="tb-pk-name">${p.name}</span>
          <span class="tb-pk-num">#${String(p.id).padStart(3, '0')}</span>
          ${inTeam ? '<span class="tb-pk-badge">No time</span>' : ''}
        </div>`;
    }).join('');
    container.querySelectorAll('.tb-pk-row:not(.in-team)').forEach(row =>
      row.addEventListener('click', () => this._addPokemon(Number(row.dataset.id), row.dataset.name))
    );
  },

  _addPokemon(id, name) {
    teams.addMember(this._teamId, { id, name });
    this._closePkModal();
    this._renderSlots();
  },

  // =========================================
  // MODAL: EDITOR DO MEMBRO (golpes + item)
  // =========================================

  async _openMeModal(pokemonId) {
    this._memberId = pokemonId;
    const member = teams.get(this._teamId)?.members.find(m => m.id === pokemonId);
    if (!member) return;

    document.getElementById('tb-me-overlay').classList.remove('hidden');
    document.getElementById('tb-me-name').textContent = member.name;
    document.getElementById('tb-me-sprite').src =
      `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${pokemonId}.png`;

    document.getElementById('tb-me-moves').innerHTML = '<p class="tb-loading">Carregando golpes…</p>';
    document.getElementById('tb-me-item').innerHTML  = '<p class="tb-loading">Carregando itens…</p>';

    const moveNames = await this._getMoves(pokemonId);
    this._renderMoves(member, moveNames);
    this._renderItem(member);
  },

  _closeMeModal() {
    document.getElementById('tb-me-overlay').classList.add('hidden');
    this._memberId = null;
  },

  _removeMember() {
    if (!this._memberId) return;
    teams.removeMember(this._teamId, this._memberId);
    this._closeMeModal();
    this._renderSlots();
  },

  async _getMoves(pokemonId) {
    if (this._moveCache[pokemonId]) return this._moveCache[pokemonId];
    try {
      const data  = await api.getPokemon(pokemonId);
      const moves = data.moves.map(m => m.move.name).sort();
      this._moveCache[pokemonId] = moves;
      return moves;
    } catch { return []; }
  },

  _renderMoves(member, moveNames) {
    const current = member.moves || [];
    const dlId    = `dl-moves-${member.id}`;
    const opts    = moveNames.map(m => `<option value="${m}">`).join('');
    const rows    = Array.from({ length: 4 }, (_, i) => `
      <div class="tb-move-row">
        <label class="tb-move-label">Golpe ${i + 1}</label>
        <input class="tb-move-input" list="${dlId}" data-slot="${i}"
               value="${current[i] || ''}" placeholder="Digite para buscar…" autocomplete="off" />
      </div>`).join('');
    document.getElementById('tb-me-moves').innerHTML = `<datalist id="${dlId}">${opts}</datalist>${rows}`;
    document.querySelectorAll('.tb-move-input').forEach(inp =>
      inp.addEventListener('change', () => this._saveMoves())
    );
  },

  _saveMoves() {
    const moves = Array.from(document.querySelectorAll('.tb-move-input'))
      .map(i => i.value.trim())
      .filter(Boolean);
    teams.updateMember(this._teamId, this._memberId, { moves });
    this._renderSlots();
  },

  async _renderItem(member) {
    const items = await this._getItems();
    let dl = document.getElementById('dl-items');
    if (!dl) {
      dl = document.createElement('datalist');
      dl.id = 'dl-items';
      dl.innerHTML = items.map(i => `<option value="${i}">`).join('');
      document.body.appendChild(dl);
    }
    document.getElementById('tb-me-item').innerHTML = `
      <input class="tb-item-input" list="dl-items"
             value="${member.item || ''}" placeholder="Digite para buscar item…" autocomplete="off" />`;
    document.querySelector('.tb-item-input').addEventListener('change', e => {
      teams.updateMember(this._teamId, this._memberId, { item: e.target.value.trim() || null });
      this._renderSlots();
    });
  },

  async _getItems() {
    if (this._itemCache) return this._itemCache;
    try {
      const res  = await fetch('https://pokeapi.co/api/v2/item?limit=2000&offset=0');
      const data = await res.json();
      this._itemCache = data.results.map(i => i.name);
      return this._itemCache;
    } catch { return []; }
  },
};
