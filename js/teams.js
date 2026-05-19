// js/teams.js
const teams = {
  _KEY: 'pdx_teams',
  _data: [],

  init() {
    try {
      const raw = localStorage.getItem(this._KEY);
      if (raw) this._data = JSON.parse(raw);
    } catch (e) { this._data = []; }
  },

  _save() { localStorage.setItem(this._KEY, JSON.stringify(this._data)); },

  create(name) {
    const team = { id: Date.now(), name: name || `Time ${this._data.length + 1}`, members: [] };
    this._data.push(team);
    this._save();
    return team;
  },

  remove(id) {
    this._data = this._data.filter(t => t.id !== id);
    this._save();
  },

  rename(teamId, name) {
    const team = this.get(teamId);
    if (!team) return;
    const trimmed = (name || '').trim().substring(0, 30);
    if (trimmed) team.name = trimmed;
    this._save();
  },

  addMember(teamId, pokemon) {
    const team = this.get(teamId);
    if (!team || team.members.length >= 6) return false;
    if (team.members.some(m => m.id === pokemon.id)) return false;
    team.members.push({
      id:     pokemon.id,
      name:   pokemon.name,
      sprite: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${pokemon.id}.png`,
      moves:  [],
      item:   null,
    });
    this._save();
    return true;
  },

  removeMember(teamId, pokemonId) {
    const team = this.get(teamId);
    if (!team) return;
    team.members = team.members.filter(m => m.id !== pokemonId);
    this._save();
  },

  updateMember(teamId, pokemonId, patch) {
    const team = this.get(teamId);
    if (!team) return;
    const member = team.members.find(m => m.id === pokemonId);
    if (!member) return;
    Object.assign(member, patch);
    this._save();
  },

  get(id)   { return this._data.find(t => t.id === id); },
  getAll()  { return this._data; },
};
