// js/profile-ui.js — UI do painel de perfil

const profileUI = {
  _open: false,
  _PANEL_W_DEFAULT: '240px',
  _PANEL_W_EXPANDED: '320px',

  init() {
    document.getElementById('profile-open-btn')?.addEventListener('click', () => this.open());
    document.getElementById('nav-profile-btn')?.addEventListener('click', () => this.open());
    document.getElementById('profile-back-btn')?.addEventListener('click', () => this.close());

    document.getElementById('profile-name-save')?.addEventListener('click', () => this._saveName());
    document.getElementById('profile-name-input')?.addEventListener('keydown', e => {
      if (e.key === 'Enter') this._saveName();
    });

    document.getElementById('avatar-search')?.addEventListener('input', e => {
      this._filterAvatarGrid(e.target.value);
    });

    this._renderAvatarGrid();
    this._renderBgPicker();
    this._syncToUI();
  },

  open() {
    if (this._open) return;
    this._syncToUI();
    document.getElementById('panel-view-main').classList.add('panel-view--out');
    document.getElementById('panel-view-profile').classList.remove('panel-view--hidden');
    document.getElementById('nav-profile-btn')?.classList.add('active');
    document.getElementById('left-panel').style.width = this._PANEL_W_EXPANDED;
    document.getElementById('avatar-search')?.focus();
    this._open = true;
  },

  close() {
    if (!this._open) return;
    document.getElementById('panel-view-profile').classList.add('panel-view--hidden');
    document.getElementById('panel-view-main').classList.remove('panel-view--out');
    document.getElementById('nav-profile-btn')?.classList.remove('active');
    document.getElementById('left-panel').style.width = '';
    this._open = false;
  },

  _syncToUI() {
    const nameInput = document.getElementById('profile-name-input');
    if (nameInput) {
      const user    = auth.getUser();
      const current = profile.getName() || user?.username || '';
      nameInput.value = current;
    }
    this._updateAvatarPreview();
    this._highlightSelectedAvatar();
    this._highlightSelectedBg();
  },

  _updateAvatarPreview() {
    const preview = document.getElementById('profile-avatar-big');
    if (!preview) return;
    const avatarId = profile.getAvatarId();
    const bgColor  = profile.getAvatarBgColor();

    // Garante dimensões mesmo se o CSS ainda não carregou
    preview.style.width  = '72px';
    preview.style.height = '72px';
    preview.style.overflow = 'hidden';
    preview.style.flexShrink = '0';

    if (avatarId) {
      const spriteUrl = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${avatarId}.png`;
      preview.innerHTML = `<img src="${spriteUrl}" alt="avatar" style="width:100%;height:100%;object-fit:contain;" />`;
      preview.classList.add('has-image');
      preview.style.background = bgColor || '#7c3aed';
    } else {
      const user  = auth.getUser();
      const init  = user ? user.initial : '?';
      preview.textContent = init;
      preview.classList.remove('has-image');
      preview.style.background = bgColor || '';
    }
  },

  _renderAvatarGrid() {
    const grid = document.getElementById('avatar-grid');
    if (!grid) return;

    grid.innerHTML = profile.AVATAR_POKEMON.map(p => {
      const sprite = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${p.id}.png`;
      return `
        <button class="avatar-option" data-pokemon-id="${p.id}" title="${p.name}" aria-label="${p.name}">
          <img src="${sprite}" alt="${p.name}" loading="lazy" />
        </button>
      `;
    }).join('');

    grid.addEventListener('click', e => {
      const btn = e.target.closest('.avatar-option');
      if (!btn) return;
      const id = parseInt(btn.dataset.pokemonId, 10);
      profile.setAvatarId(id);
      this._highlightSelectedAvatar();
      this._updateAvatarPreview();
      render.userPanel(this._buildPanelUser());

      try {
        firebase.auth().currentUser?.updateProfile({
          photoURL: profile.getAvatarUrl(id),
        }).catch(() => {});
      } catch { /* Firebase pode não estar disponível */ }
    });
  },

  _filterAvatarGrid(query) {
    const q = query.toLowerCase().trim();
    document.querySelectorAll('.avatar-option').forEach(btn => {
      const name = btn.title.toLowerCase();
      const id   = btn.dataset.pokemonId;
      btn.style.display = (!q || name.includes(q) || id.startsWith(q)) ? '' : 'none';
    });
  },

  _highlightSelectedAvatar() {
    const currentId = profile.getAvatarId();
    document.querySelectorAll('.avatar-option').forEach(btn => {
      btn.classList.toggle('selected', parseInt(btn.dataset.pokemonId, 10) === currentId);
    });
  },

  _renderBgPicker() {
    const picker = document.getElementById('bg-picker');
    if (!picker) return;

    picker.innerHTML = profile.BACKGROUNDS.map(bg => `
      <button class="bg-swatch" data-bg-id="${bg.id}" title="${bg.label}"
              style="--swatch-color:${bg.color}" aria-label="Cor ${bg.label}">
        <span class="bg-swatch-check">✓</span>
      </button>
    `).join('');

    picker.addEventListener('click', e => {
      const btn = e.target.closest('.bg-swatch');
      if (!btn) return;
      profile.setBg(btn.dataset.bgId);
      this._highlightSelectedBg();
      this._updateAvatarPreview();
      render.userPanel(this._buildPanelUser());
    });

    this._highlightSelectedBg();
  },

  _highlightSelectedBg() {
    const current = profile.getBg();
    document.querySelectorAll('.bg-swatch').forEach(btn => {
      btn.classList.toggle('selected', btn.dataset.bgId === current);
    });
  },

  _saveName() {
    const input   = document.getElementById('profile-name-input');
    if (!input) return;
    const newName = profile.setName(input.value);

    try {
      firebase.auth().currentUser?.updateProfile({ displayName: newName }).catch(() => {});
    } catch { /* ignora */ }

    render.userPanel(this._buildPanelUser());
    this._flash(document.getElementById('profile-name-save'), 'Salvo ✓');
  },

  _buildPanelUser() {
    const user = auth.getUser();
    const overrideName   = profile.getName();
    const avatarId       = profile.getAvatarId();
    const displayName    = overrideName || user?.username || null;
    const displayInitial = displayName ? displayName[0].toUpperCase() : (user?.initial || '?');
    const avatarUrl      = avatarId ? profile.getAvatarUrl(avatarId) : null;
    const avatarBg       = profile.getAvatarBgColor();

    return user
      ? { ...user, username: displayName || user.username, initial: displayInitial, avatarUrl, avatarBg }
      : { username: displayName || 'Visitante', initial: displayInitial, avatarUrl, avatarBg, uid: null };
  },

  _flash(btn, text) {
    if (!btn) return;
    const orig = btn.textContent;
    btn.textContent = text;
    btn.disabled = true;
    setTimeout(() => { btn.textContent = orig; btn.disabled = false; }, 1600);
  },
};
