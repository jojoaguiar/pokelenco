// js/render.js

const TYPES_LIST = ['normal','fire','water','electric','grass','ice','fighting','poison',
  'ground','flying','psychic','bug','rock','ghost','dragon','dark','steel','fairy'];

const TYPE_PT = {
  normal:'Normal', fire:'Fogo', water:'Água', electric:'Elétrico',
  grass:'Planta', ice:'Gelo', fighting:'Lutador', poison:'Veneno',
  ground:'Terra', flying:'Voador', psychic:'Psíquico', bug:'Inseto',
  rock:'Pedra', ghost:'Fantasma', dragon:'Dragão', dark:'Sombrio',
  steel:'Aço', fairy:'Fada',
};

const TYPE_ATK = {
  normal:   { rock:0.5, ghost:0, steel:0.5 },
  fire:     { fire:0.5, water:0.5, grass:2, ice:2, bug:2, rock:0.5, dragon:0.5, steel:2 },
  water:    { fire:2, water:0.5, grass:0.5, ground:2, rock:2, dragon:0.5 },
  electric: { water:2, electric:0.5, grass:0.5, ground:0, flying:2, dragon:0.5 },
  grass:    { fire:0.5, water:2, grass:0.5, poison:0.5, ground:2, flying:0.5, bug:0.5, rock:2, dragon:0.5, steel:0.5 },
  ice:      { fire:0.5, water:0.5, grass:2, ice:0.5, ground:2, flying:2, dragon:2, steel:0.5 },
  fighting: { normal:2, ice:2, poison:0.5, flying:0.5, psychic:0.5, bug:0.5, rock:2, ghost:0, dark:2, steel:2, fairy:0.5 },
  poison:   { grass:2, poison:0.5, ground:0.5, rock:0.5, ghost:0.5, steel:0, fairy:2 },
  ground:   { fire:2, electric:2, grass:0.5, poison:2, flying:0, bug:0.5, rock:2, steel:2 },
  flying:   { electric:0.5, grass:2, fighting:2, bug:2, rock:0.5, steel:0.5 },
  psychic:  { fighting:2, poison:2, psychic:0.5, dark:0, steel:0.5 },
  bug:      { fire:0.5, grass:2, fighting:0.5, flying:0.5, psychic:2, ghost:0.5, dark:2, steel:0.5, fairy:0.5 },
  rock:     { fire:2, ice:2, fighting:0.5, ground:0.5, flying:2, bug:2, steel:0.5 },
  ghost:    { normal:0, psychic:2, ghost:2, dark:0.5 },
  dragon:   { dragon:2, steel:0.5, fairy:0 },
  dark:     { fighting:0.5, psychic:2, ghost:2, dark:0.5, fairy:0.5 },
  steel:    { fire:0.5, water:0.5, electric:0.5, ice:2, rock:2, steel:0.5, fairy:2 },
  fairy:    { fire:0.5, fighting:2, poison:0.5, dragon:2, dark:2, steel:0.5 },
};

const TYPE_COLORS = {
  fire:'#D85A30', water:'#378ADD', grass:'#639922',
  electric:'#C49B17', psychic:'#D4537E', dark:'#5F5E5A',
  dragon:'#7F77DD', fighting:'#C43A2A', poison:'#994AB0',
  ground:'#B07816', rock:'#888780', bug:'#639922',
  ghost:'#534AB7', steel:'#7a7a70', ice:'#1D9E75',
  flying:'#378ADD', normal:'#888780', fairy:'#D4537E',
};

const STAT_LABELS = {
  hp:'HP', attack:'ATK', defense:'DEF',
  'special-attack':'SP.ATK', 'special-defense':'SP.DEF', speed:'SPD',
};

const render = {

  // ---- Utilitário: formata "mr-mime" → "Mr. Mime", "giratina-origin" → "Giratina Origin" ----
  _formatName(name) {
    if (!name) return '';
    const special = { 'nidoran-m': 'Nidoran♂', 'nidoran-f': 'Nidoran♀', 'mr-mime': 'Mr. Mime', 'mime-jr': 'Mime Jr.', 'mr-rime': 'Mr. Rime', 'type-null': 'Type: Null', 'porygon-z': 'Porygon-Z', 'jangmo-o': 'Jangmo-o', 'hakamo-o': 'Hakamo-o', 'kommo-o': 'Kommo-o' };
    if (special[name]) return special[name];
    return name.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  },

  // ---- Card do Pokémon ----

  pokemon(pokemon) {
    const sprite =
      pokemon.sprites?.other?.['official-artwork']?.front_default ||
      pokemon.sprites?.front_default;

    const imgEl = document.getElementById('pokemon-sprite');
    imgEl.style.opacity = '0';
    imgEl.src = sprite || '';
    imgEl.alt = pokemon.name;
    imgEl.onload = () => { imgEl.style.opacity = '1'; };

    document.getElementById('pokemon-id').textContent = `#${String(pokemon.id).padStart(3, '0')}`;
    document.getElementById('pokemon-name').textContent = render._formatName(pokemon.name);

    // Tipos em português
    document.getElementById('pokemon-types').innerHTML = pokemon.types
      .map(t => {
        const color = TYPE_COLORS[t.type.name] || '#888';
        const label = TYPE_PT[t.type.name] || t.type.name;
        return `<span class="type-badge clickable-type" data-type="${t.type.name}" style="background:${color}">${label}</span>`;
      })
      .join('');

    // Meta
    const bst = pokemon.stats.reduce((acc, s) => acc + s.base_stat, 0);
    document.getElementById('pokemon-meta').innerHTML = `
      <span class="meta-chip">${(pokemon.height / 10).toFixed(1)}m</span>
      <span class="meta-chip">${(pokemon.weight / 10).toFixed(1)}kg</span>
      <span class="meta-chip">BST ${bst}</span>
    `;

    // Gradiente do header baseado no tipo
    const pc = TYPE_COLORS[pokemon.types[0].type.name] || '#888';
    const sc = pokemon.types[1] ? TYPE_COLORS[pokemon.types[1].type.name] : pc;
    document.getElementById('card-header').style.background =
      `linear-gradient(135deg, ${pc}25 0%, ${sc}50 100%)`;

    // Stats
    document.getElementById('pokemon-stats').innerHTML = pokemon.stats
      .map(s => {
        const pct = Math.min(Math.round((s.base_stat / 255) * 100), 100);
        const barColor =
          s.base_stat >= 100 ? '#16a34a' :
          s.base_stat >= 60  ? '#d97706' : '#dc2626';
        return `
          <div class="stat-row">
            <span class="stat-name">${STAT_LABELS[s.stat.name] || s.stat.name}</span>
            <span class="stat-value">${s.base_stat}</span>
            <div class="stat-bar-bg">
              <div class="stat-bar-fill" style="width:${pct}%; background:${barColor}"></div>
            </div>
          </div>
        `;
      })
      .join('');

    // Habilidades — placeholder de loading enquanto busca descrições
    document.getElementById('pokemon-abilities').innerHTML = pokemon.abilities
      .map(a => `
        <div class="ability-card" id="ability-card-${a.ability.name}">
          <div class="ability-card-hd">
            <span class="ability-card-name">${a.ability.name.replace(/-/g, ' ')}</span>
            ${a.is_hidden ? '<span class="ability-hidden-tag">oculta</span>' : ''}
          </div>
          <div class="ability-skeleton"></div>
        </div>
      `)
      .join('');

    // Efetividade de tipos (defensiva + ofensiva)
    const typeNames = pokemon.types.map(t => t.type.name);
    render._renderMatchups(typeNames);
    render._renderOffensiveMatchups(typeNames);

    document.getElementById('pokemon-card').classList.remove('hidden');
  },

  // ---- Calcula e renderiza fraquezas / resistências ----

  _renderMatchups(typeNames) {
    const groups = { 4: [], 2: [], 0.5: [], 0.25: [], 0: [] };

    for (const atk of TYPES_LIST) {
      let mult = 1;
      for (const def of typeNames) {
        const row = TYPE_ATK[atk] || {};
        mult *= (row[def] !== undefined ? row[def] : 1);
      }
      // Round to avoid floating point issues
      const key = Math.round(mult * 100) / 100;
      if (groups[key] !== undefined) groups[key].push(atk);
    }

    const badge = (type, mult) => {
      const color = TYPE_COLORS[type] || '#888';
      const label = TYPE_PT[type] || type;
      const multStr = mult === 0.5 ? '½×' : mult === 0.25 ? '¼×' : `${mult}×`;
      return `<span class="matchup-badge clickable-type" data-type="${type}" style="--type-color:${color}">${label}<span class="matchup-mult">${multStr}</span></span>`;
    };

    const container = document.getElementById('pokemon-matchups');

    const sections = [
      { key: 4,    label: 'Muito fraco',   cls: 'weak-4x' },
      { key: 2,    label: 'Fraco',         cls: 'weak-2x' },
      { key: 0.5,  label: 'Resistente',    cls: 'resist' },
      { key: 0.25, label: 'Muito resist.', cls: 'resist-4x' },
      { key: 0,    label: 'Imune',         cls: 'immune' },
    ];

    container.innerHTML = sections
      .filter(s => groups[s.key]?.length > 0)
      .map((s, i) => `
        <div class="matchup-row" style="animation-delay:${i * 0.07}s">
          <span class="matchup-row-label ${s.cls}">${s.label}</span>
          <div class="matchup-badges">
            ${groups[s.key].map(t => badge(t, s.key)).join('')}
          </div>
        </div>
      `)
      .join('') || '<span class="no-matchup">Tipo normal (sem vantagens especiais)</span>';
  },

  // ---- Calcula cobertura ofensiva (com base nos tipos do Pokémon) ----

  _renderOffensiveMatchups(typeNames) {
    const groups = { 2: [], 0.5: [], 0: [] };

    for (const def of TYPES_LIST) {
      let best       = 0;
      let hasNonZero = false;

      for (const atk of typeNames) {
        const m = (TYPE_ATK[atk] || {})[def] ?? 1;
        if (m > 0)    hasNonZero = true;
        if (m > best) best = m;
      }

      if (!hasNonZero)       groups[0].push(def);
      else if (best >= 2)    groups[2].push(def);
      else if (best <= 0.5)  groups[0.5].push(def);
    }

    const badge = (type, mult) => {
      const color   = TYPE_COLORS[type] || '#888';
      const label   = TYPE_PT[type] || type;
      const multStr = mult === 0.5 ? '½×' : `${mult}×`;
      return `<span class="matchup-badge clickable-type" data-type="${type}" style="--type-color:${color}">${label}<span class="matchup-mult">${multStr}</span></span>`;
    };

    const container = document.getElementById('pokemon-offensive-matchups');
    const sections  = [
      { key: 2,   label: 'Super efetivo', cls: 'weak-2x' },
      { key: 0.5, label: 'Pouco efetivo', cls: 'resist'  },
      { key: 0,   label: 'Sem efeito',    cls: 'immune'  },
    ];

    container.innerHTML = sections
      .filter(s => groups[s.key]?.length > 0)
      .map((s, i) => `
        <div class="matchup-row" style="animation-delay:${i * 0.07}s">
          <span class="matchup-row-label ${s.cls}">${s.label}</span>
          <div class="matchup-badges">
            ${groups[s.key].map(t => badge(t, s.key)).join('')}
          </div>
        </div>
      `)
      .join('') || '<span class="no-matchup">Cobertura neutra</span>';
  },

  // ---- Atualiza habilidades com descrições buscadas da API ----

  abilityCards(abilities, descriptions) {
    abilities.forEach((a, i) => {
      const card = document.getElementById(`ability-card-${a.ability.name}`);
      if (!card) return;
      const desc = descriptions[i];
      const skeleton = card.querySelector('.ability-skeleton');
      if (skeleton) {
        if (desc?.text) {
          skeleton.outerHTML = `<p class="ability-card-desc">${desc.text}</p>`;
        } else {
          skeleton.outerHTML = `<p class="ability-card-desc no-desc">Sem descrição disponível.</p>`;
        }
      }
    });
  },

  // ---- Evoluções ----

  evolutions(chain, onClickEvo) {
    const container = document.getElementById('pokemon-evolutions');

    if (chain.length <= 1) {
      container.innerHTML = '<span class="no-data">Não evolui</span>';
      return;
    }

    container.innerHTML = chain
      .map((evo, i) => {
        const artwork = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${evo.id}.png`;
        const fallback = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${evo.id}.png`;
        const arrow = i < chain.length - 1 ? '<span class="evo-arrow">→</span>' : '';
        return `
          <div class="evo-item" data-name="${evo.name}" style="animation-delay:${i * 0.08}s">
            <img src="${artwork}" alt="${render._formatName(evo.name)}" onerror="this.src='${fallback}'" />
            <span class="evo-name">${render._formatName(evo.name)}</span>
          </div>
          ${arrow}
        `;
      })
      .join('');

    container.querySelectorAll('.evo-item').forEach(el => {
      el.addEventListener('click', () => onClickEvo(el.dataset.name));
    });
  },

  // ---- Modal de Info do Tipo ----

  typeInfoModal(typeName) {
    const color = TYPE_COLORS[typeName] || '#888';
    const label = TYPE_PT[typeName] || typeName;
    const badge = document.getElementById('type-modal-badge');
    badge.textContent    = label;
    badge.style.background = color;

    const atk   = TYPE_ATK[typeName] || {};
    const chip  = (t) => {
      const c = TYPE_COLORS[t] || '#888';
      const l = TYPE_PT[t] || t;
      return `<span class="type-chip clickable-type" data-type="${t}" style="background:${c}">${l}</span>`;
    };

    const se   = TYPES_LIST.filter(t => (atk[t] ?? 1) >= 2);
    const nve  = TYPES_LIST.filter(t => { const m = atk[t] ?? 1; return m < 1 && m > 0; });
    const imm  = TYPES_LIST.filter(t => atk[t] === 0);

    const wkTo = TYPES_LIST.filter(t => (TYPE_ATK[t]?.[typeName] ?? 1) >= 2);
    const rsTo = TYPES_LIST.filter(t => { const m = TYPE_ATK[t]?.[typeName] ?? 1; return m < 1 && m > 0; });
    const imTo = TYPES_LIST.filter(t => (TYPE_ATK[t]?.[typeName] ?? 1) === 0);

    const row  = (label, types, cls) => types.length
      ? `<div class="ti-row"><span class="ti-lbl ${cls}">${label}</span><div class="ti-chips">${types.map(chip).join('')}</div></div>`
      : '';

    document.getElementById('type-modal-body').innerHTML = `
      <div class="ti-col">
        <h4 class="ti-heading">Quando ataca</h4>
        ${row('Super efetivo', se, 'ti-se')}
        ${row('Pouco efetivo', nve, 'ti-nve')}
        ${row('Sem efeito',    imm, 'ti-imm')}
        ${!se.length && !nve.length && !imm.length ? '<p class="ti-none">Efetividade normal em tudo.</p>' : ''}
      </div>
      <div class="ti-divider"></div>
      <div class="ti-col">
        <h4 class="ti-heading">Quando defende</h4>
        ${row('Fraco a',     wkTo, 'ti-se')}
        ${row('Resistente a', rsTo, 'ti-nve')}
        ${row('Imune a',     imTo, 'ti-imm')}
        ${!wkTo.length && !rsTo.length && !imTo.length ? '<p class="ti-none">Nenhuma vantagem especial.</p>' : ''}
      </div>
    `;
    document.getElementById('type-modal-info').classList.remove('hidden');
  },

  // ---- Modal de Detalhes do Golpe ----

  moveModal(move) {
    const modal = document.getElementById('move-modal');
    document.getElementById('move-modal-name').textContent = move.name.replace(/-/g, ' ');
    const catLabel = { physical: 'Físico', special: 'Especial', status: 'Status' };
    const catColor = { physical: '#c43a2a', special: '#378add', status: '#888780' };
    const color    = TYPE_COLORS[move.type] || '#888';
    const typeLabel = TYPE_PT[move.type] || move.type || '—';
    document.getElementById('move-modal-body').innerHTML = `
      <div class="move-meta-row">
        <span class="type-badge" style="background:${color}">${typeLabel}</span>
        ${move.category ? `<span class="move-cat-badge" style="background:${catColor[move.category] || '#888'}">${catLabel[move.category] || move.category}</span>` : ''}
      </div>
      <div class="move-stats-grid">
        <div class="move-stat"><span class="move-stat-lbl">Poder</span><span class="move-stat-val">${move.power ?? '—'}</span></div>
        <div class="move-stat"><span class="move-stat-lbl">Precisão</span><span class="move-stat-val">${move.accuracy != null ? move.accuracy + '%' : '—'}</span></div>
        <div class="move-stat"><span class="move-stat-lbl">PP</span><span class="move-stat-val">${move.pp ?? '—'}</span></div>
        <div class="move-stat"><span class="move-stat-lbl">Prioridade</span><span class="move-stat-val">${move.priority >= 0 ? '+' : ''}${move.priority ?? 0}</span></div>
      </div>
      ${move.desc ? `<p class="move-desc">${move.desc}</p>` : ''}
    `;
    modal.classList.remove('hidden');
  },

  // ---- Formas / Variações ----

  formSwitcher(variants, currentName, onSelect) {
    const container = document.getElementById('pokemon-forms');
    if (!variants || variants.length <= 1) { container.innerHTML = ''; return; }
    const baseName = variants.find(v => v.isDefault)?.name || currentName;
    container.innerHTML = variants.map(v => {
      const label  = render._formLabel(baseName, v.name);
      const active = v.name === currentName;
      return `<button class="form-btn${active ? ' active' : ''}" data-name="${v.name}">${label}</button>`;
    }).join('');
    container.querySelectorAll('.form-btn:not(.active)').forEach(btn =>
      btn.addEventListener('click', () => onSelect(btn.dataset.name))
    );
  },

  _formLabel(baseName, varietyName) {
    if (varietyName === baseName) return 'Normal';
    const suffix = varietyName.startsWith(baseName + '-')
      ? varietyName.slice(baseName.length + 1)
      : varietyName;
    const map = {
      'alola': 'Alola', 'galar': 'Galar', 'hisui': 'Hisui', 'paldea': 'Paldea',
      'mega': 'Mega', 'mega-x': 'Mega X', 'mega-y': 'Mega Y',
      'gmax': 'Gigantamax', 'primal': 'Primal', 'origin': 'Origem',
      'sky': 'Sky', 'therian': 'Therian', 'black': 'Black', 'white': 'White',
      'resolute': 'Resolute', 'pirouette': 'Pirouette', 'ash': 'Ash',
      'rapid-strike': 'Rapid Strike', 'single-strike': 'Single Strike',
      'ice': 'Ice', 'shadow': 'Shadow', 'dawn': 'Dawn', 'dusk': 'Dusk',
      'midday': 'Midday', 'midnight': 'Midnight',
    };
    return map[suffix] || suffix.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  },

  // ---- Botão de favorito ----

  favButton(isFav) {
    const btn = document.getElementById('fav-btn');
    btn.textContent = isFav ? '♥ Favoritado' : '♡ Favoritar';
    btn.classList.toggle('active', isFav);
  },

  // ---- Histórico ----

  historyTags(list, onClickTag) {
    const container = document.getElementById('history-container');
    if (list.length === 0) { container.innerHTML = ''; return; }
    container.innerHTML = list
      .map((name, i) => `<span class="history-tag" data-name="${name}" style="animation-delay:${i * 0.04}s">${render._formatName(name)}</span>`)
      .join('');
    container.querySelectorAll('.history-tag').forEach(tag => {
      tag.addEventListener('click', () => onClickTag(tag.dataset.name));
    });
  },

  // ---- Favoritos (painel esquerdo) ----

  favoritesList(list, onClickFav) {
    const container = document.getElementById('favorites-list');
    if (!container) return;
    if (list.length === 0) {
      container.innerHTML = '<p class="panel-empty">Nenhum favorito</p>';
      return;
    }
    container.innerHTML = list
      .map((f, i) => `
        <div class="fav-item" data-name="${f.name}" style="animation-delay:${i * 0.05}s">
          <img src="${f.sprite}" alt="${render._formatName(f.name)}" />
          <span class="fav-item-name">${render._formatName(f.name)}</span>
        </div>
      `)
      .join('');
    container.querySelectorAll('.fav-item').forEach(el => {
      el.addEventListener('click', () => onClickFav(el.dataset.name));
    });
  },

  // ---- Painel do usuário ----

  userPanel(user) {
    const avatar    = document.getElementById('user-avatar');
    const nameEl    = document.getElementById('user-name');
    const actionBtn = document.getElementById('user-action-btn');
    const logoutSec = document.getElementById('panel-logout');

    const isLoggedIn = user?.uid != null;

    // Avatar: imagem de Pokémon > inicial do nome > '?'
    if (user?.avatarUrl) {
      avatar.innerHTML = `<img src="${user.avatarUrl}" alt="${user.username}" />`;
      avatar.classList.add('has-image');
      avatar.style.background = user.avatarBg || '';
    } else {
      avatar.innerHTML = user ? user.initial : '?';
      avatar.classList.remove('has-image');
      avatar.style.background = '';
    }

    nameEl.textContent = user?.username || 'Visitante';

    if (isLoggedIn) {
      actionBtn.style.display = 'none';
      logoutSec?.classList.remove('hidden');
    } else {
      actionBtn.style.display = '';
      actionBtn.textContent   = 'Entrar';
      logoutSec?.classList.add('hidden');
    }
  },

  // ---- Sugestões de busca ----

  suggestions(matches, query, onSelect) {
    const container = document.getElementById('search-suggestions');
    if (!matches.length) { container.classList.add('hidden'); return; }

    container.innerHTML = matches.map((p, i) => {
      const spriteUrl = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${p.id}.png`;
      const highlighted = render._highlight(p.name, query);
      return `
        <div class="suggestion-item" data-name="${p.name}" data-index="${i}">
          <img class="suggestion-img" src="${spriteUrl}" alt="${p.name}" />
          <span class="suggestion-name">${highlighted}</span>
          <span class="suggestion-id">#${String(p.id).padStart(3, '0')}</span>
        </div>
      `;
    }).join('');

    container.querySelectorAll('.suggestion-item').forEach(item => {
      item.addEventListener('mousedown', e => {
        e.preventDefault();
        onSelect(item.dataset.name);
      });
    });

    container.classList.remove('hidden');
  },

  _highlight(name, query) {
    const q = query.toLowerCase();
    const n = name.toLowerCase();
    const idx = n.indexOf(q);
    if (idx >= 0) {
      return name.slice(0, idx) +
        `<strong>${name.slice(idx, idx + q.length)}</strong>` +
        name.slice(idx + q.length);
    }
    return name;
  },

  hideSuggestions() {
    document.getElementById('search-suggestions').classList.add('hidden');
  },

  // ---- Tabela de Tipos (painel direito) ----

  typeChart() {
    const container = document.getElementById('type-chart-rows');
    if (!container) return;

    const mini = (t) => {
      const color = TYPE_COLORS[t] || '#888';
      const label = (TYPE_PT[t] || t).substring(0, 3);
      return `<span class="type-mini" style="background:${color}" title="${TYPE_PT[t]||t}">${label}</span>`;
    };

    container.innerHTML = TYPES_LIST.map((atk, i) => {
      const eff  = TYPE_ATK[atk] || {};
      const se   = TYPES_LIST.filter(t => eff[t] === 2);
      const nve  = TYPES_LIST.filter(t => eff[t] === 0.5);
      const imm  = TYPES_LIST.filter(t => eff[t] === 0);
      const color = TYPE_COLORS[atk] || '#888';
      const nome  = TYPE_PT[atk] || atk;
      return `
        <div class="tc-row" style="animation-delay:${i * 0.03}s">
          <span class="type-badge tc-badge" style="background:${color}">${nome}</span>
          <div class="tc-eff">
            ${se.length  ? `<div class="tc-group"><span class="tc-label tc-se-label">2×</span>${se.map(mini).join('')}</div>`  : ''}
            ${nve.length ? `<div class="tc-group"><span class="tc-label tc-nve-label">½×</span>${nve.map(mini).join('')}</div>` : ''}
            ${imm.length ? `<div class="tc-group"><span class="tc-label tc-imm-label">0×</span>${imm.map(mini).join('')}</div>` : ''}
          </div>
        </div>
      `;
    }).join('');
  },

  // ---- Tabela completa 18×18 ----

  typeMatrix() {
    const table = document.getElementById('type-matrix');
    if (!table) return;

    const getMult = (atk, def) => {
      const row = TYPE_ATK[atk];
      return row && row[def] !== undefined ? row[def] : 1;
    };
    const abbr = t => (TYPE_PT[t] || t).substring(0, 3);
    const col  = TYPE_COLORS;

    const headerCells = TYPES_LIST.map(t =>
      `<th class="tm-head" style="background:${col[t]||'#888'}" title="${TYPE_PT[t]||t}">${abbr(t)}</th>`
    ).join('');

    const rows = TYPES_LIST.map(atk => {
      const cells = TYPES_LIST.map(def => {
        const m = getMult(atk, def);
        if (m === 2)   return `<td class="tm-cell tm-se" title="${TYPE_PT[atk]} → ${TYPE_PT[def]}: 2×">2</td>`;
        if (m === 0.5) return `<td class="tm-cell tm-nve" title="${TYPE_PT[atk]} → ${TYPE_PT[def]}: ½×">½</td>`;
        if (m === 0)   return `<td class="tm-cell tm-imm" title="${TYPE_PT[atk]} → ${TYPE_PT[def]}: imune">✗</td>`;
        return `<td class="tm-cell tm-normal" title="${TYPE_PT[atk]} → ${TYPE_PT[def]}: 1×"></td>`;
      }).join('');
      return `<tr>
        <th class="tm-row-head" style="background:${col[atk]||'#888'}" title="${TYPE_PT[atk]}">${abbr(atk)}</th>
        ${cells}
      </tr>`;
    }).join('');

    table.innerHTML = `
      <thead><tr><th class="tm-corner">ATQ ╲ DEF</th>${headerCells}</tr></thead>
      <tbody>${rows}</tbody>
    `;
  },

  // ---- Golpes por Nível ----

  levelUpMoves(moves) {
    const container = document.getElementById('pokemon-levelup-moves');

    const levelMoves = moves
      .map(m => {
        const details = m.version_group_details
          .filter(d => d.move_learn_method.name === 'level-up');
        if (!details.length) return null;
        // Pega a versão mais recente (maior ID de version_group)
        details.sort((a, b) => {
          const idA = parseInt(a.version_group.url.split('/').filter(Boolean).pop());
          const idB = parseInt(b.version_group.url.split('/').filter(Boolean).pop());
          return idB - idA;
        });
        return { name: m.move.name, level: details[0].level_learned_at };
      })
      .filter(Boolean)
      .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));

    if (!levelMoves.length) {
      container.innerHTML = '<span class="no-data">Sem golpes por nível.</span>';
      return;
    }

    container.innerHTML = levelMoves.map((m, i) => `
      <div class="lvl-move" data-move="${m.name}" style="animation-delay:${Math.min(i * 0.025, 0.6)}s">
        <span class="lvl-badge">${m.level === 0 ? 'Evo' : `Nv.${m.level}`}</span>
        <span class="lvl-name">${m.name.replace(/-/g, ' ')}</span>
      </div>
    `).join('');
  },

  // ---- Golpes por MT/MO ----

  tmMoves(moves) {
    const container = document.getElementById('pokemon-tm-moves');

    const machineMoves = moves
      .filter(m => m.version_group_details.some(d => d.move_learn_method.name === 'machine'))
      .map(m => ({ name: m.move.name }))
      .sort((a, b) => a.name.localeCompare(b.name));

    if (!machineMoves.length) {
      container.innerHTML = '<span class="no-data">Sem golpes por MT/MO.</span>';
      return;
    }

    container.innerHTML = machineMoves.map((m, i) => `
      <div class="lvl-move" data-move="${m.name}" style="animation-delay:${Math.min(i * 0.025, 0.6)}s">
        <span class="lvl-badge lvl-badge--tm">MT</span>
        <span class="lvl-name">${m.name.replace(/-/g, ' ')}</span>
      </div>
    `).join('');
  },

  // ---- Estados de UI ----

  showLoading() {
    const img = document.getElementById('pokemon-sprite');
    img.src = '';
    img.style.opacity = '0';
    document.getElementById('card-header').style.background = '';
    document.getElementById('loading').classList.remove('hidden');
    document.getElementById('pokemon-card').classList.add('hidden');
    document.getElementById('error-msg').classList.add('hidden');
  },

  hideLoading() { document.getElementById('loading').classList.add('hidden'); },

  showError(msg) {
    const el = document.getElementById('error-msg');
    el.textContent = msg;
    el.classList.remove('hidden');
  },

  hideError() { document.getElementById('error-msg').classList.add('hidden'); },
};
