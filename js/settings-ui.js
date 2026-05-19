// js/settings-ui.js

const settingsUI = {

  init() {
    document.getElementById('settings-open-btn').addEventListener('click', () => this._open());
    document.getElementById('settings-back-btn').addEventListener('click', () => this._close());

    this._populate();

    document.getElementById('setting-dark-mode').addEventListener('change', e => {
      settings.set('darkMode', e.target.checked);
    });

    document.querySelectorAll('#seg-font .seg-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        settings.set('fontSize', btn.dataset.value);
        this._updateSeg('seg-font', btn.dataset.value);
      });
    });

    document.getElementById('setting-translate').addEventListener('change', e => {
      settings.set('translateAbilities', e.target.checked);
    });

    document.querySelectorAll('#seg-history .seg-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        settings.set('historyMax', Number(btn.dataset.value));
        this._updateSeg('seg-history', btn.dataset.value);
      });
    });

    document.getElementById('setting-clear-history').addEventListener('click', () => {
      history.clear();
      render.historyTags([], null);
      this._flash('setting-clear-history', 'Limpo!');
    });

    document.getElementById('setting-clear-cache').addEventListener('click', () => {
      localStorage.removeItem('pdx_translate_v1');
      api._translateCache = null;
      this._flash('setting-clear-cache', 'Limpo!');
    });

    document.getElementById('setting-clear-favorites').addEventListener('click', () => {
      if (!confirm('Remover todos os favoritos?')) return;
      localStorage.removeItem(favorites.STORAGE_KEY);
      render.favoritesList([], null);
      this._flash('setting-clear-favorites', 'Removido!');
    });

    document.getElementById('setting-reset').addEventListener('click', () => {
      if (!confirm('Restaurar todas as configurações padrão?')) return;
      settings.reset();
      if (typeof setTypePanelOpen === 'function') setTypePanelOpen(false);
      this._populate();
      this._flash('setting-reset', 'Restaurado!');
    });
  },

  _open() {
    if (typeof profileUI !== 'undefined' && profileUI._open) profileUI.close();
    document.getElementById('panel-view-main').classList.add('panel-view--out');
    document.getElementById('panel-view-settings').classList.remove('panel-view--hidden');
    this._populate();
  },

  _close() {
    document.getElementById('panel-view-main').classList.remove('panel-view--out');
    document.getElementById('panel-view-settings').classList.add('panel-view--hidden');
  },

  _populate() {
    const dm = document.getElementById('setting-dark-mode');
    if (dm) dm.checked = settings.get('darkMode');

    const tr = document.getElementById('setting-translate');
    if (tr) tr.checked = settings.get('translateAbilities');

    this._updateSeg('seg-font', settings.get('fontSize'));
    this._updateSeg('seg-history', String(settings.get('historyMax')));
  },

  _updateSeg(groupId, activeValue) {
    document.querySelectorAll(`#${groupId} .seg-btn`).forEach(btn => {
      btn.classList.toggle('active', btn.dataset.value === String(activeValue));
    });
  },

  _flash(btnId, label) {
    const btn = document.getElementById(btnId);
    if (!btn) return;
    const orig = btn.textContent;
    btn.textContent = label;
    btn.disabled = true;
    setTimeout(() => { btn.textContent = orig; btn.disabled = false; }, 1500);
  },
};
