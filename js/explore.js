// js/explore.js
const explore = (() => {
  const PAGE_SIZE = 48;
  const GEN_RANGES = [
    null,
    [1,   151],
    [152, 251],
    [252, 386],
    [387, 493],
    [494, 649],
    [650, 721],
    [722, 809],
    [810, 905],
    [906, 1025],
  ];

  let _all       = [];
  let _filtered  = [];
  let _page      = 0;
  let _observer  = null;
  let _ready     = false;
  let _loading   = false;
  let _everShown = false;
  let _activeGen = 0;
  let _query     = '';
  let _scrollY   = 0;

  async function show() {
    if (!_ready) {
      if (_loading) return;
      _loading = true;
      const grid = document.getElementById('explore-grid');
      if (grid) grid.innerHTML = '<div class="explore-loading"><div class="pokeball-spin"></div><p>Carregando Pokémon…</p></div>';
      try {
        const raw = await api.getAllPokemon();
        _all = raw.filter(p => p.id >= 1 && p.id <= 1025);
        _ready = true;
      } finally {
        _loading = false;
      }
      _everShown = false;
    }

    if (!_everShown) {
      _reset();
      _everShown = true;
    } else {
      window.scrollTo({ top: _scrollY, behavior: 'instant' });
    }
  }

  function _reset() {
    _page = 0;
    if (_observer) { _observer.disconnect(); _observer = null; }
    const grid = document.getElementById('explore-grid');
    if (grid) grid.innerHTML = '';
    _applyFilters();
    _updateCount();
    _renderBatch();
    _setupObserver();
    window.scrollTo({ top: 0, behavior: 'instant' });
    _scrollY = 0;
  }

  function _applyFilters() {
    let list = _all;
    if (_activeGen > 0) {
      const [min, max] = GEN_RANGES[_activeGen];
      list = list.filter(p => p.id >= min && p.id <= max);
    }
    if (_query) {
      const q = _query.toLowerCase();
      list = list.filter(p => p.name.includes(q) || String(p.id).startsWith(q));
    }
    _filtered = list;
  }

  function _updateCount() {
    const el = document.getElementById('explore-count');
    if (el) el.textContent = `${_filtered.length} Pokémon`;
  }

  function _formatName(name) {
    if (typeof render !== 'undefined' && render._formatName) return render._formatName(name);
    return name.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  }

  function _renderBatch() {
    const grid = document.getElementById('explore-grid');
    if (!grid) return;
    const start = _page * PAGE_SIZE;
    const end   = Math.min(start + PAGE_SIZE, _filtered.length);
    if (start >= _filtered.length) return;

    const frag = document.createDocumentFragment();
    for (let i = start; i < end; i++) {
      const p    = _filtered[i];
      const card = document.createElement('button');
      card.className = 'explore-card';
      card.dataset.name = p.name;
      card.innerHTML = `
        <img class="explore-card-img"
             src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${p.id}.png"
             alt="${p.name}" loading="lazy" />
        <span class="explore-card-id">#${String(p.id).padStart(3, '0')}</span>
        <span class="explore-card-name">${_formatName(p.name)}</span>
      `;
      card.addEventListener('click', () => {
        searchPokemon(p.name);
        setView('pokedex');
        if (typeof closeLeftPanel === 'function') closeLeftPanel();
      });
      frag.appendChild(card);
    }
    grid.appendChild(frag);
    _page++;
  }

  function _setupObserver() {
    const sentinel = document.getElementById('explore-sentinel');
    if (!sentinel) return;
    _observer = new IntersectionObserver(entries => {
      if (!entries[0].isIntersecting) return;
      _renderBatch();
      if (_page * PAGE_SIZE >= _filtered.length) {
        _observer.disconnect();
        _observer = null;
      }
    }, { rootMargin: '300px' });
    _observer.observe(sentinel);
  }

  // Salva scroll enquanto a aba Explorar está visível
  window.addEventListener('scroll', () => {
    if (!document.getElementById('view-explore')?.classList.contains('hidden')) {
      _scrollY = window.scrollY;
    }
  }, { passive: true });

  // Filtro por geração — clique no já ativo volta para "Todos"
  document.addEventListener('click', e => {
    const btn = e.target.closest('.explore-gen-btn');
    if (!btn) return;
    const gen = parseInt(btn.dataset.gen, 10);
    _activeGen = (gen === _activeGen && gen !== 0) ? 0 : gen;
    document.querySelectorAll('.explore-gen-btn').forEach(b =>
      b.classList.toggle('active', parseInt(b.dataset.gen, 10) === _activeGen)
    );
    if (_ready) _reset();
  });

  let _searchTimer = null;
  document.addEventListener('input', e => {
    if (e.target.id !== 'explore-search') return;
    clearTimeout(_searchTimer);
    _searchTimer = setTimeout(() => {
      _query = e.target.value.trim().toLowerCase();
      if (_ready) _reset();
    }, 250);
  });

  return { show };
})();
