// js/api.js
const API_BASE = 'https://pokeapi.co/api/v2';
const TRANSLATE_CACHE_KEY = 'pdx_translate_v1';
const POKEMON_CACHE_KEY   = 'pdx_pokemon_cache_v1';
const CACHE_MAX_AGE       = 24 * 60 * 60 * 1000; // 24h

const api = {

  _pokemonList: null,
  _pokemonListPromise: null,

  // Em-flight deduplication: evita buscar o mesmo Pokémon em paralelo
  _inFlight: new Map(),

  async _fetchDeduped(url) {
    if (this._inFlight.has(url)) return this._inFlight.get(url);
    const promise = fetch(url).then(r => {
      if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { status: r.status });
      return r.json();
    }).finally(() => {
      this._inFlight.delete(url);
    });
    this._inFlight.set(url, promise);
    return promise;
  },

  // Cache de Pokémon por nome/id no localStorage (24h TTL)
  _getPokemonCached(key) {
    try {
      const store = JSON.parse(localStorage.getItem(POKEMON_CACHE_KEY) || '{}');
      const entry = store[key];
      if (!entry) return null;
      if (Date.now() - entry.ts > CACHE_MAX_AGE) return null;
      return entry.data;
    } catch { return null; }
  },

  _setPokemonCached(key, data) {
    try {
      const store = JSON.parse(localStorage.getItem(POKEMON_CACHE_KEY) || '{}');
      store[key] = { data, ts: Date.now() };
      // Mantém máximo 200 entradas (evita quota excedida)
      const keys = Object.keys(store);
      if (keys.length > 200) {
        keys.sort((a, b) => store[a].ts - store[b].ts)
            .slice(0, keys.length - 200)
            .forEach(k => delete store[k]);
      }
      localStorage.setItem(POKEMON_CACHE_KEY, JSON.stringify(store));
    } catch { /* quota excedida — ignora */ }
  },

  async getPokemon(nameOrId) {
    const key = String(nameOrId).toLowerCase().trim();
    const cached = this._getPokemonCached(key);
    if (cached) return cached;

    const url = `${API_BASE}/pokemon/${key}`;
    let data;
    try {
      data = await this._fetchDeduped(url);
    } catch (err) {
      if (err.status === 404) throw new Error('Pokémon não encontrado. Verifique o nome ou número.');
      throw new Error('Erro de conexão. Verifique sua internet e tente novamente.');
    }

    this._setPokemonCached(key, data);
    if (data.id) this._setPokemonCached(String(data.id), data);
    return data;
  },

  async getEvolutionChain(pokemonId) {
    try {
      const species   = await this._fetchDeduped(`${API_BASE}/pokemon-species/${pokemonId}`);
      const chainData = await this._fetchDeduped(species.evolution_chain.url);
      return api._flattenChain(chainData.chain);
    } catch { return []; }
  },

  _flattenChain(node) {
    const id = parseInt(node.species.url.split('/').filter(Boolean).pop());
    const result = [{ name: node.species.name, id }];
    if (node.evolves_to.length > 0) {
      return result.concat(api._flattenChain(node.evolves_to[0]));
    }
    return result;
  },

  async getAllPokemon() {
    if (this._pokemonList) return this._pokemonList;
    // Deduplication para chamadas simultâneas na inicialização
    if (this._pokemonListPromise) return this._pokemonListPromise;

    this._pokemonListPromise = (async () => {
      try {
        const data = await this._fetchDeduped(`${API_BASE}/pokemon?limit=1302&offset=0`);
        this._pokemonList = data.results.map(p => {
          const id = parseInt(p.url.split('/').filter(Boolean).pop());
          return { name: p.name, id };
        });
        return this._pokemonList;
      } catch { return []; }
      finally { this._pokemonListPromise = null; }
    })();

    return this._pokemonListPromise;
  },

  // ---- Tradução (MyMemory API + cache localStorage) ----

  _translateCache: null,

  _loadCache() {
    if (this._translateCache) return this._translateCache;
    try {
      const raw = localStorage.getItem(TRANSLATE_CACHE_KEY);
      this._translateCache = raw ? JSON.parse(raw) : {};
    } catch {
      this._translateCache = {};
    }
    return this._translateCache;
  },

  _saveCache() {
    try {
      const cache = this._translateCache;
      const keys  = Object.keys(cache);
      if (keys.length > 300) {
        keys.slice(0, keys.length - 300).forEach(k => delete cache[k]);
      }
      localStorage.setItem(TRANSLATE_CACHE_KEY, JSON.stringify(cache));
    } catch { /* quota exceeded — ignora */ }
  },

  async translateToPT(text) {
    if (!text || text.length < 3) return text;
    if (typeof settings !== 'undefined' && !settings.get('translateAbilities')) return text;
    const cache = this._loadCache();
    if (cache[text]) return cache[text];

    try {
      const res = await fetch(
        `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=en|pt-BR`
      );
      if (!res.ok) return text;
      const data = await res.json();
      if (data.responseStatus !== 200 || !data.responseData?.translatedText) return text;
      const translated = data.responseData.translatedText;
      if (translated.toLowerCase() === text.toLowerCase()) return text;
      cache[text] = translated;
      this._saveCache();
      return translated;
    } catch {
      return text;
    }
  },

  // ---- Habilidades (com tradução automática) ----

  _abilityCache: {},

  async getAbilityInfo(name) {
    if (this._abilityCache[name]) return this._abilityCache[name];
    try {
      const data = await this._fetchDeduped(`${API_BASE}/ability/${name}`);

      const flavor = data.flavor_text_entries
        .filter(e => e.language.name === 'en')
        .pop()?.flavor_text?.replace(/[\n\f\r]/g, ' ') || '';

      const effect = data.effect_entries
        .find(e => e.language.name === 'en')?.short_effect?.replace(/[\n\f\r]/g, ' ') || '';

      const englishText = flavor || effect;
      const text = await this.translateToPT(englishText);

      const result = { name: data.name, text };
      this._abilityCache[name] = result;
      return result;
    } catch {
      return { name, text: '' };
    }
  },

  // Scores a pokemon name against a search query (higher = better match)
  scoreMatch(name, query) {
    const n = name.toLowerCase();
    const q = query.toLowerCase();

    if (!q) return 0;
    if (n === q) return 10000;
    if (n.startsWith(q)) return 8000 + Math.round((q.length / n.length) * 1000);

    const idx = n.indexOf(q);
    if (idx >= 0) return 6000 - idx * 8 + Math.round((q.length / n.length) * 800);

    // Fuzzy: all query chars appear in order
    let qi = 0, gaps = 0, lastPos = -1;
    for (let ci = 0; ci < n.length && qi < q.length; ci++) {
      if (n[ci] === q[qi]) {
        if (lastPos >= 0) gaps += ci - lastPos - 1;
        lastPos = ci;
        qi++;
      }
    }
    if (qi === q.length) return 2000 - gaps * 15 + Math.round((q.length / n.length) * 400);

    return 0;
  },

  _moveCache: {},

  async getMoveDetails(name) {
    if (this._moveCache[name]) return this._moveCache[name];
    try {
      const d = await this._fetchDeduped(`${API_BASE}/move/${name}`);
      const effect = (d.effect_entries?.find(e => e.language.name === 'en')?.short_effect || '')
        .replace(/\$effect_chance/g, d.effect_chance ?? '?');
      const flavor = d.flavor_text_entries
        ?.filter(e => e.language.name === 'en')
        .pop()?.flavor_text?.replace(/[\n\f\r]/g, ' ') || '';
      const desc = await this.translateToPT(effect || flavor || '');
      const result = {
        name:     d.name,
        type:     d.type?.name || null,
        category: d.damage_class?.name || null,
        power:    d.power,
        accuracy: d.accuracy,
        pp:       d.pp,
        priority: d.priority,
        desc,
      };
      this._moveCache[name] = result;
      return result;
    } catch { return null; }
  },

  async getSpeciesVariants(speciesUrl) {
    try {
      const data = await this._fetchDeduped(speciesUrl);
      if (!data.varieties || data.varieties.length <= 1) return null;
      return data.varieties.map(v => ({ name: v.pokemon.name, isDefault: v.is_default }));
    } catch { return null; }
  },

  getSpriteUrl(id) {
    return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;
  },

  async getRandomPokemon() {
    const id = Math.floor(Math.random() * 1025) + 1;
    return api.getPokemon(id);
  },
};
