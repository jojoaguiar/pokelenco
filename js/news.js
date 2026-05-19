// js/news.js — Busca de notícias Pokémon / Nintendo via RSS

const newsManager = {
  _CACHE_KEY: 'pdx_news_v1',
  _CACHE_TTL: 5 * 60 * 1000,   // 5 minutos
  _RSS2JSON:  'https://api.rss2json.com/v1/api.json',

  _FEEDS: [
    {
      name: 'Nintendo Life',
      tag:  'Nintendo',
      url:  'https://www.nintendolife.com/feeds/latest',
    },
    {
      name: 'Eurogamer',
      tag:  'Games',
      url:  'https://www.eurogamer.net/feed',
    },
  ],

  _POKEMON_KEYWORDS: [
    'pokemon', 'pokémon', 'pikachu', 'game freak', 'the pokémon company',
    'the pokemon company', 'scarlet', 'violet', 'sword', 'shield', 'legends',
    'arceus', 'paldea', 'pokédex', 'pokedex', 'shiny', 'tera', 'terastal',
    'gen 10', 'gen 9', 'nintendo switch', 'tcg pokémon', 'pokémon tcg',
    'pokemon tcg', 'tcg pokemon', 'go plus', 'pokémon go', 'pokemon go',
    'pokémon sleep', 'pokemon sleep', 'unite', 'masters ex',
  ],

  _isPokemon(article) {
    const text = `${article.title} ${article.description}`.toLowerCase();
    return this._POKEMON_KEYWORDS.some(kw => text.includes(kw));
  },

  async fetch(forceRefresh = false) {
    if (!forceRefresh) {
      const cached = this._getCache();
      if (cached) return cached;
    }

    const results = await Promise.allSettled(
      this._FEEDS.map(feed => this._fetchFeed(feed))
    );

    const articles = results
      .filter(r => r.status === 'fulfilled' && r.value.length > 0)
      .flatMap(r => r.value)
      .sort((a, b) => new Date(b.pubDate) - new Date(a.pubDate))
      .slice(0, 40);

    if (articles.length > 0) this._setCache(articles);
    return articles;
  },

  async _fetchFeed({ name, tag, url }) {
    try {
      const apiUrl = `${this._RSS2JSON}?rss_url=${encodeURIComponent(url)}`;
      const res    = await fetch(apiUrl, { signal: AbortSignal.timeout(8000) });
      if (!res.ok) return [];
      const data = await res.json();
      if (data.status !== 'ok' || !Array.isArray(data.items)) return [];

      return data.items.map(item => ({
        title:       item.title?.trim() || '',
        link:        item.link  || '#',
        pubDate:     item.pubDate || item.isoDate || '',
        description: this._stripHtml(item.description || item.content || '').substring(0, 220).trim(),
        thumbnail:   item.thumbnail || item.enclosure?.link || null,
        source:      name,
        tag,
      })).filter(a => a.title);
    } catch {
      return [];
    }
  },

  _stripHtml(html) {
    try {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      return doc.body.textContent || '';
    } catch {
      return html.replace(/<[^>]*>/g, '');
    }
  },

  formatDate(dateStr) {
    if (!dateStr) return '';
    try {
      return new Intl.DateTimeFormat('pt-BR', {
        day: '2-digit', month: 'short', year: 'numeric',
      }).format(new Date(dateStr));
    } catch {
      return dateStr.substring(0, 10);
    }
  },

  _getCache() {
    try {
      const raw = localStorage.getItem(this._CACHE_KEY);
      if (!raw) return null;
      const { data, ts } = JSON.parse(raw);
      if (Date.now() - ts > this._CACHE_TTL) return null;
      return data;
    } catch {
      return null;
    }
  },

  _setCache(data) {
    try {
      localStorage.setItem(this._CACHE_KEY, JSON.stringify({ data, ts: Date.now() }));
    } catch {
      // quota excedida — limpa cache antigo e tenta novamente
      try {
        localStorage.removeItem(this._CACHE_KEY);
        localStorage.setItem(this._CACHE_KEY, JSON.stringify({ data: data.slice(0, 10), ts: Date.now() }));
      } catch { /* ignora */ }
    }
  },

  invalidateCache() {
    localStorage.removeItem(this._CACHE_KEY);
  },
};
