// js/profile.js — Gerenciamento de dados de perfil do usuário

const profile = {
  _KEY_NAME:   'pdx_profile_name',
  _KEY_AVATAR: 'pdx_profile_avatar_id',
  _KEY_BG:     'pdx_profile_bg',

  AVATAR_POKEMON: [
    { id: 1,   name: 'Bulbasaur'  }, { id: 4,   name: 'Charmander' }, { id: 7,   name: 'Squirtle'  },
    { id: 25,  name: 'Pikachu'    }, { id: 39,  name: 'Jigglypuff' }, { id: 52,  name: 'Meowth'    },
    { id: 54,  name: 'Psyduck'    }, { id: 94,  name: 'Gengar'     }, { id: 131, name: 'Lapras'    },
    { id: 133, name: 'Eevee'      }, { id: 143, name: 'Snorlax'    }, { id: 149, name: 'Dragonite' },
    { id: 196, name: 'Espeon'     }, { id: 197, name: 'Umbreon'    }, { id: 249, name: 'Lugia'     },
    { id: 250, name: 'Ho-oh'      }, { id: 252, name: 'Treecko'    }, { id: 255, name: 'Torchic'   },
    { id: 258, name: 'Mudkip'     }, { id: 302, name: 'Sableye'    }, { id: 359, name: 'Absol'     },
    { id: 385, name: 'Jirachi'    }, { id: 393, name: 'Piplup'     }, { id: 448, name: 'Lucario'   },
    { id: 468, name: 'Togekiss'   }, { id: 470, name: 'Leafeon'    }, { id: 471, name: 'Glaceon'   },
    { id: 501, name: 'Oshawott'   }, { id: 570, name: 'Zorua'      }, { id: 658, name: 'Greninja'  },
    { id: 700, name: 'Sylveon'    }, { id: 725, name: 'Litten'     }, { id: 831, name: 'Wooloo'    },
    { id: 888, name: 'Zacian'     }, { id: 935, name: 'Bombirdier' }, { id: 963, name: 'Palafin'   },
  ],

  BACKGROUNDS: [
    { id: 'default',  label: 'Padrão',     color: '#7c3aed' },
    { id: 'ocean',    label: 'Oceano',     color: '#0369a1' },
    { id: 'forest',   label: 'Floresta',   color: '#15803d' },
    { id: 'flame',    label: 'Chama',      color: '#b91c1c' },
    { id: 'gold',     label: 'Dourado',    color: '#b45309' },
    { id: 'cherry',   label: 'Cereja',     color: '#be185d' },
  ],

  getName() {
    return localStorage.getItem(this._KEY_NAME);
  },

  setName(name) {
    const trimmed = name.trim().substring(0, 20);
    if (trimmed) localStorage.setItem(this._KEY_NAME, trimmed);
    else         localStorage.removeItem(this._KEY_NAME);
    return trimmed;
  },

  getAvatarId() {
    const v = localStorage.getItem(this._KEY_AVATAR);
    return v ? parseInt(v, 10) : null;
  },

  setAvatarId(pokemonId) {
    localStorage.setItem(this._KEY_AVATAR, String(pokemonId));
  },

  getAvatarUrl(pokemonId) {
    const id = pokemonId ?? this.getAvatarId();
    if (!id) return null;
    return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;
  },

  getBg() {
    return localStorage.getItem(this._KEY_BG) || 'default';
  },

  setBg(bgId) {
    localStorage.setItem(this._KEY_BG, bgId);
  },

  getAvatarBgColor() {
    const id = this.getBg();
    return this.BACKGROUNDS.find(b => b.id === id)?.color || null;
  },

  init() { /* sem efeito colateral no DOM */ },

  getEffectiveName(firebaseUser) {
    const override = this.getName();
    if (override) return override;
    if (firebaseUser?.username) return firebaseUser.username;
    return null;
  },
};
