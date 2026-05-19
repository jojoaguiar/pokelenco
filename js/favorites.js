// js/favorites.js
// Gerencia os Pokémon favoritos usando localStorage

const favorites = {

  STORAGE_KEY: 'pokedex_favorites',

  // Retorna todos os favoritos
  getAll() {
    const raw = localStorage.getItem(this.STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  },

  // Verifica se um Pokémon é favorito
  has(id) {
    return this.getAll().some(f => f.id === id);
  },

  // Adiciona um Pokémon aos favoritos
  add(pokemon) {
    const list = this.getAll();
    if (this.has(pokemon.id)) return;
    list.push({
      id: pokemon.id,
      name: pokemon.name,
      sprite: pokemon.sprites?.front_default || '',
    });
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(list));
  },

  // Remove um Pokémon dos favoritos
  remove(id) {
    const list = this.getAll().filter(f => f.id !== id);
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(list));
  },

  // Alterna favorito (add/remove)
  toggle(pokemon) {
    if (this.has(pokemon.id)) {
      this.remove(pokemon.id);
      return false;
    } else {
      this.add(pokemon);
      return true;
    }
  },

};
