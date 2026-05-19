// js/history.js
// Gerencia o histórico de buscas recentes

const history = {

  STORAGE_KEY: 'pokedex_history',
  MAX_ITEMS: 8,

  // Retorna o histórico
  getAll() {
    const raw = localStorage.getItem(this.STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  },

  // Adiciona uma busca ao histórico
  add(name) {
    const max = typeof settings !== 'undefined' ? settings.get('historyMax') : this.MAX_ITEMS;
    const list = this.getAll().filter(n => n !== name);
    list.unshift(name);
    const trimmed = list.slice(0, max);
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(trimmed));
  },

  // Limpa o histórico
  clear() {
    localStorage.removeItem(this.STORAGE_KEY);
  },

};
