// js/app.js

let currentPokemon = null;
let pokemonList    = [];
let activeSuggestionIndex = -1;
let _newsAutoRefreshId = null;

// =========================================
// BUSCA PRINCIPAL
// =========================================

async function searchPokemon(nameOrId) {
  if (!nameOrId) return;

  render.hideSuggestions();
  render.showLoading();
  render.hideError();
  activeSuggestionIndex = -1;

  try {
    const pokemon = await api.getPokemon(String(nameOrId).toLowerCase().trim());
    currentPokemon = pokemon;

    render.pokemon(pokemon);
    render.favButton(favorites.has(pokemon.id));
    render.levelUpMoves(pokemon.moves);
    render.tmMoves(pokemon.moves);

    history.add(pokemon.name);
    render.historyTags(history.getAll(), searchPokemon);

    api.getSpeciesVariants(pokemon.species.url)
      .then(variants => render.formSwitcher(variants, pokemon.name, searchPokemon))
      .catch(() => render.formSwitcher(null, pokemon.name, null));

    api.getEvolutionChain(pokemon.id)
      .then(chain => render.evolutions(chain, searchPokemon))
      .catch(() => {
        document.getElementById('pokemon-evolutions').innerHTML =
          '<span class="no-data">Não disponível</span>';
      });

    Promise.all(pokemon.abilities.map(a => api.getAbilityInfo(a.ability.name)))
      .then(descriptions => render.abilityCards(pokemon.abilities, descriptions))
      .catch(() => {});

    render.favoritesList(favorites.getAll(), searchPokemon);
    document.getElementById('search-input').value = '';

  } catch (err) {
    render.showError(err.message);
  } finally {
    render.hideLoading();
  }
}

// =========================================
// SUGESTÕES DE BUSCA
// =========================================

async function loadPokemonList() {
  pokemonList = await api.getAllPokemon();
}

function getTopSuggestions(query, limit = 8) {
  if (!query || !pokemonList.length) return [];
  const scored = pokemonList
    .map(p => ({ ...p, score: api.scoreMatch(p.name, query) }))
    .filter(p => p.score > 0);
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit);
}

function showSuggestions(query) {
  activeSuggestionIndex = -1;
  if (!query.trim()) { render.hideSuggestions(); return; }
  const matches = getTopSuggestions(query);
  render.suggestions(matches, query, name => {
    searchPokemon(name);
    document.getElementById('search-input').value = '';
  });
}

function setActiveSuggestion(delta) {
  const items = document.querySelectorAll('.suggestion-item');
  if (!items.length) return;
  items[activeSuggestionIndex]?.classList.remove('active');
  activeSuggestionIndex = Math.max(-1, Math.min(items.length - 1, activeSuggestionIndex + delta));
  if (activeSuggestionIndex >= 0) {
    items[activeSuggestionIndex].classList.add('active');
    document.getElementById('search-input').value = items[activeSuggestionIndex].dataset.name;
  }
}

// =========================================
// BARRA DE BUSCA
// =========================================

const searchInput = document.getElementById('search-input');

searchInput.addEventListener('input', e => {
  showSuggestions(e.target.value.trim());
});

searchInput.addEventListener('keydown', e => {
  const suggestionsEl = document.getElementById('search-suggestions');
  const hasSuggestions = !suggestionsEl.classList.contains('hidden');

  if (e.key === 'ArrowDown' && hasSuggestions) {
    e.preventDefault();
    setActiveSuggestion(1);
  } else if (e.key === 'ArrowUp' && hasSuggestions) {
    e.preventDefault();
    setActiveSuggestion(-1);
  } else if (e.key === 'Escape') {
    render.hideSuggestions();
    activeSuggestionIndex = -1;
  } else if (e.key === 'Enter') {
    const query = e.target.value.trim();
    if (!query) return;
    if (activeSuggestionIndex >= 0) {
      const items = document.querySelectorAll('.suggestion-item');
      searchPokemon(items[activeSuggestionIndex]?.dataset.name || query);
    } else {
      const matches = getTopSuggestions(query, 1);
      searchPokemon(matches.length ? matches[0].name : query);
    }
  }
});

searchInput.addEventListener('blur', () => {
  setTimeout(() => render.hideSuggestions(), 150);
});

document.getElementById('search-btn').addEventListener('click', () => {
  const query = searchInput.value.trim();
  if (!query) return;
  const matches = getTopSuggestions(query, 1);
  searchPokemon(matches.length ? matches[0].name : query);
});

document.getElementById('random-btn').addEventListener('click', async () => {
  render.showLoading();
  render.hideError();
  try {
    const pokemon = await api.getRandomPokemon();
    searchPokemon(pokemon.name);
  } catch (err) {
    render.showError(err.message);
    render.hideLoading();
  }
});

// =========================================
// NAVEGAÇÃO (Anterior / Próximo)
// =========================================

document.getElementById('prev-btn').addEventListener('click', () => {
  if (!currentPokemon || currentPokemon.id <= 1) return;
  searchPokemon(currentPokemon.id - 1);
});

document.getElementById('next-btn').addEventListener('click', () => {
  if (!currentPokemon) return;
  searchPokemon(currentPokemon.id + 1);
});

// =========================================
// FAVORITOS
// =========================================

document.getElementById('fav-btn').addEventListener('click', () => {
  if (!currentPokemon) return;
  const isFav = favorites.toggle(currentPokemon);
  render.favButton(isFav);
  render.favoritesList(favorites.getAll(), searchPokemon);
});

// =========================================
// TROCA DE VIEWS
// =========================================

const VIEWS = ['pokedex', 'explore', 'teams', 'news', 'about'];

function setView(view) {
  // Fecha o perfil se estiver aberto antes de trocar de view
  if (typeof profileUI !== 'undefined' && profileUI._open) profileUI.close();

  VIEWS.forEach(v => {
    document.getElementById(`view-${v}`)?.classList.toggle('hidden', v !== view);
    document.getElementById(`nav-${v}-btn`)?.classList.toggle('active', v === view);
  });
  document.getElementById('nav-profile-btn')?.classList.remove('active');

  if (view === 'news') {
    _loadNewsView();
  }
  if (view === 'explore') {
    explore.show();
  }
}

document.getElementById('nav-pokedex-btn').addEventListener('click', () => {
  setView('pokedex');
  closeLeftPanel();
});

document.getElementById('nav-explore-btn').addEventListener('click', () => {
  setView('explore');
  closeLeftPanel();
});

document.getElementById('nav-teams-btn').addEventListener('click', () => {
  setView('teams');
  teamsUI.show();
  closeLeftPanel();
});

document.getElementById('nav-news-btn').addEventListener('click', () => {
  setView('news');
  closeLeftPanel();
});

document.getElementById('nav-about-btn').addEventListener('click', () => {
  setView('about');
  closeLeftPanel();
});

// =========================================
// VIEW: NOTÍCIAS
// =========================================

async function _loadNewsView(forceRefresh = false) {
  const loading   = document.getElementById('news-loading');
  const errorEl   = document.getElementById('news-error');
  const grid      = document.getElementById('news-grid');
  const lastUpEl  = document.getElementById('news-last-update');
  const refreshBtn = document.getElementById('news-refresh-btn');

  loading.classList.remove('hidden');
  errorEl.classList.add('hidden');
  grid.innerHTML = '';
  refreshBtn.classList.add('spinning');

  try {
    const articles = await newsManager.fetch(forceRefresh);

    if (!articles.length) {
      grid.innerHTML = `
        <div class="news-empty">
          <div class="news-empty-icon">📰</div>
          <p>Nenhuma notícia disponível no momento. Verifique sua conexão e tente novamente.</p>
        </div>
      `;
      return;
    }

    grid.innerHTML = articles.map((a, i) => {
      const date    = newsManager.formatDate(a.pubDate);
      const imgHtml = a.thumbnail
        ? `<img class="news-card-img" src="${a.thumbnail}" alt="" loading="lazy" onerror="this.closest('.news-card-img-wrap').innerHTML='<div class=\\"news-card-img-placeholder\\">📰</div>'" />`
        : `<div class="news-card-img-placeholder">📰</div>`;
      return `
        <a class="news-card" href="${a.link}" target="_blank" rel="noopener noreferrer"
           style="animation-delay:${Math.min(i * 0.05, 0.6)}s">
          <div class="news-card-img-wrap">${imgHtml}</div>
          <div class="news-card-body">
            <div class="news-card-top">
              <span class="news-card-tag">${a.tag}</span>
              <span class="news-card-date">${date}</span>
            </div>
            <div class="news-card-title">${_escapeHtml(a.title)}</div>
            ${a.description ? `<div class="news-card-desc">${_escapeHtml(a.description)}</div>` : ''}
            <div class="news-card-source">${_escapeHtml(a.source)}</div>
          </div>
        </a>
      `;
    }).join('');

    const now = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(new Date());
    lastUpEl.textContent = `Atualizado às ${now}`;

  } catch (err) {
    errorEl.textContent = 'Erro ao carregar notícias. Verifique sua conexão.';
    errorEl.classList.remove('hidden');
  } finally {
    loading.classList.add('hidden');
    refreshBtn.classList.remove('spinning');
  }
}

document.getElementById('news-refresh-btn').addEventListener('click', () => {
  newsManager.invalidateCache();
  _loadNewsView(true);
});

function _escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// =========================================
// PAINEL ESQUERDO (mobile)
// =========================================

const leftPanel = document.getElementById('left-panel');

function openLeftPanel() {
  leftPanel.classList.add('open');
  document.getElementById('panel-backdrop')?.classList.remove('hidden');
}

function closeLeftPanel() {
  leftPanel.classList.remove('open');
  document.getElementById('panel-backdrop')?.classList.add('hidden');
}

document.getElementById('left-panel-fab').addEventListener('click', openLeftPanel);
document.getElementById('left-panel-close').addEventListener('click', closeLeftPanel);
document.getElementById('panel-backdrop')?.addEventListener('click', closeLeftPanel);

// =========================================
// PAINEL DIREITO: TABELA DE TIPOS
// =========================================

const typePanel  = document.getElementById('type-chart-panel');
const tcToggle   = document.getElementById('type-chart-toggle');
const tcArrow    = document.getElementById('tc-arrow');
let typePanelOpen = false;

function setTypePanelOpen(open) {
  typePanelOpen = open;
  if (open) {
    typePanel.classList.remove('tc-hidden');
    tcToggle.classList.remove('closed');
    tcArrow.textContent = '›';
  } else {
    typePanel.classList.add('tc-hidden');
    tcToggle.classList.add('closed');
    tcArrow.textContent = '‹';
  }
}

tcToggle.addEventListener('click', () => {
  setTypePanelOpen(!typePanelOpen);
  dismissTutorial();
});
document.getElementById('type-chart-close').addEventListener('click', () => setTypePanelOpen(false));

// =========================================
// MODAL: TABELA COMPLETA
// =========================================

const typeModal = document.getElementById('type-modal');

document.getElementById('type-chart-expand').addEventListener('click', () => {
  render.typeMatrix();
  typeModal.classList.remove('hidden');
});

document.getElementById('type-modal-close').addEventListener('click', () => {
  typeModal.classList.add('hidden');
});

typeModal.addEventListener('click', e => {
  if (e.target === typeModal) typeModal.classList.add('hidden');
});

// =========================================
// TUTORIAL TOOLTIP
// =========================================

const TUTORIAL_KEY = 'pdx_tc_tutorial_v1';
const tutorialTip  = document.getElementById('tutorial-tip');
let tutorialVisible = false;

function dismissTutorial() {
  if (!tutorialVisible) return;
  tutorialVisible = false;
  localStorage.setItem(TUTORIAL_KEY, '1');
  tutorialTip.classList.add('fading');
  setTimeout(() => {
    tutorialTip.classList.add('hidden');
    tutorialTip.classList.remove('fading');
  }, 320);
}

function showTutorialIfNeeded() {
  if (localStorage.getItem(TUTORIAL_KEY)) return;
  tutorialVisible = true;
  tutorialTip.style.animation = 'none';
  tutorialTip.offsetHeight;
  tutorialTip.style.animation = '';
  tutorialTip.classList.remove('hidden');
  setTimeout(() => dismissTutorial(), 6000);
}

document.getElementById('tutorial-tip-close').addEventListener('click', dismissTutorial);

// =========================================
// MODAL: LOGIN / REGISTRO
// =========================================

const loginModal = document.getElementById('login-modal');

function openAuthModal(tab = 'login') {
  loginModal.classList.remove('hidden');
  setAuthTab(tab);
  setTimeout(() => {
    const id = tab === 'login' ? 'login-email' : 'reg-username';
    document.getElementById(id).focus();
  }, 100);
}

function closeAuthModal() {
  loginModal.classList.add('hidden');
  document.getElementById('login-error').classList.add('hidden');
  document.getElementById('register-error').classList.add('hidden');
}

function setAuthTab(tab) {
  document.querySelectorAll('.auth-tab').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });
  document.getElementById('form-login').classList.toggle('hidden', tab !== 'login');
  document.getElementById('form-register').classList.toggle('hidden', tab !== 'register');
}

function setAuthError(id, msg) {
  const el = document.getElementById(id);
  el.textContent = msg;
  el.classList.remove('hidden');
}

function setBtnLoading(btnId, loading, label) {
  const btn = document.getElementById(btnId);
  btn.disabled = loading;
  btn.textContent = loading ? 'Aguarde...' : label;
}

function translateFirebaseError(code) {
  const map = {
    'auth/user-not-found':             'Email não cadastrado.',
    'auth/wrong-password':             'Senha incorreta.',
    'auth/invalid-email':              'Email inválido.',
    'auth/email-already-in-use':       'Este email já está em uso.',
    'auth/weak-password':              'A senha deve ter no mínimo 6 caracteres.',
    'auth/too-many-requests':          'Muitas tentativas. Tente novamente mais tarde.',
    'auth/popup-closed-by-user':       'Login cancelado.',
    'auth/network-request-failed':     'Erro de rede. Verifique sua conexão.',
    'auth/invalid-credential':         'Email ou senha incorretos.',
    'auth/operation-not-allowed':      'Método de login não ativado.',
    'auth/admin-restricted-operation': 'Método de login não ativado.',
    'auth/configuration-not-found':    'Firebase não configurado corretamente.',
    'auth/internal-error':             'Erro interno do Firebase.',
    'auth/app-not-authorized':         'Domínio não autorizado no Firebase.',
  };
  return map[code] || `Erro (${code || 'desconhecido'}). Veja o console para detalhes.`;
}

document.getElementById('user-action-btn').addEventListener('click', () => {
  if (!auth.isLoggedIn()) openAuthModal('login');
});

document.getElementById('logout-btn').addEventListener('click', () => {
  auth.logout();
  closeLeftPanel();
});

document.querySelectorAll('.auth-tab').forEach(tab => {
  tab.addEventListener('click', () => setAuthTab(tab.dataset.tab));
});

document.getElementById('login-submit').addEventListener('click', async () => {
  const email    = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  if (!email || !password) { setAuthError('login-error', 'Preencha email e senha.'); return; }
  setBtnLoading('login-submit', true, 'Entrar');
  try {
    const user = await auth.loginWithEmail(email, password);
    render.userPanel(_buildPanelUser(user));
    closeAuthModal();
  } catch (err) {
    setAuthError('login-error', translateFirebaseError(err.code));
  } finally {
    setBtnLoading('login-submit', false, 'Entrar');
  }
});

document.getElementById('login-google').addEventListener('click', async () => {
  const btn = document.getElementById('login-google');
  btn.disabled = true;
  try {
    const user = await auth.loginWithGoogle();
    if (user) { render.userPanel(_buildPanelUser(user)); closeAuthModal(); }
  } catch (err) {
    setAuthError('login-error', translateFirebaseError(err.code));
    btn.disabled = false;
  }
});

document.getElementById('register-submit').addEventListener('click', async () => {
  const username = document.getElementById('reg-username').value.trim();
  const email    = document.getElementById('reg-email').value.trim();
  const password = document.getElementById('reg-password').value;
  if (!username || !email || !password) { setAuthError('register-error', 'Preencha todos os campos.'); return; }
  setBtnLoading('register-submit', true, 'Criar conta');
  try {
    const user = await auth.registerWithEmail(username, email, password);
    render.userPanel(_buildPanelUser(user));
    closeAuthModal();
  } catch (err) {
    setAuthError('register-error', translateFirebaseError(err.code));
  } finally {
    setBtnLoading('register-submit', false, 'Criar conta');
  }
});

document.getElementById('register-google').addEventListener('click', async () => {
  const btn = document.getElementById('register-google');
  btn.disabled = true;
  try {
    const user = await auth.loginWithGoogle();
    if (user) { render.userPanel(_buildPanelUser(user)); closeAuthModal(); }
  } catch (err) {
    setAuthError('register-error', translateFirebaseError(err.code));
    btn.disabled = false;
  }
});

document.getElementById('login-email').addEventListener('keydown', e => {
  if (e.key === 'Enter') document.getElementById('login-password').focus();
});
document.getElementById('login-password').addEventListener('keydown', e => {
  if (e.key === 'Enter') document.getElementById('login-submit').click();
});
document.getElementById('reg-username').addEventListener('keydown', e => {
  if (e.key === 'Enter') document.getElementById('reg-email').focus();
});
document.getElementById('reg-email').addEventListener('keydown', e => {
  if (e.key === 'Enter') document.getElementById('reg-password').focus();
});
document.getElementById('reg-password').addEventListener('keydown', e => {
  if (e.key === 'Enter') document.getElementById('register-submit').click();
});

document.getElementById('login-cancel').addEventListener('click', closeAuthModal);
document.getElementById('login-close').addEventListener('click', closeAuthModal);
loginModal.addEventListener('click', e => {
  if (e.target === loginModal) closeAuthModal();
});

// =========================================
// PARALLAX SCROLL
// =========================================

(function () {
  const els = {
    pb1:  document.querySelector('.pb-1'),
    pb2:  document.querySelector('.pb-2'),
    pb3:  document.querySelector('.pb-3'),
    pbR1: document.querySelector('.pb-r1'),
    pbR2: document.querySelector('.pb-r2'),
    pbR3: document.querySelector('.pb-r3'),
    pbSt: document.querySelector('.pb-stars'),
  };
  let tick = false;
  window.addEventListener('scroll', () => {
    if (tick) return;
    tick = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      if (els.pb1)  els.pb1.style.transform  = `translate3d(0,${y * 0.28}px,0)`;
      if (els.pb2)  els.pb2.style.transform  = `translate3d(0,${-y * 0.18}px,0)`;
      if (els.pb3)  els.pb3.style.transform  = `translate3d(0,${y * 0.12}px,0)`;
      if (els.pbR1) els.pbR1.style.transform = `translate3d(0,${y * 0.09}px,0)`;
      if (els.pbR2) els.pbR2.style.transform = `translate3d(0,${-y * 0.13}px,0)`;
      if (els.pbR3) els.pbR3.style.transform = `translate3d(0,${y * 0.06}px,0)`;
      if (els.pbSt) els.pbSt.style.transform = `translate3d(0,${y * 0.04}px,0)`;
      tick = false;
    });
  }, { passive: true });
})();

// =========================================
// MODAL: TIPO
// =========================================

document.addEventListener('click', e => {
  const el = e.target.closest('[data-type]');
  if (el) render.typeInfoModal(el.dataset.type);
});

document.getElementById('type-modal-info-close').addEventListener('click', () => {
  document.getElementById('type-modal-info').classList.add('hidden');
});
document.getElementById('type-modal-info').addEventListener('click', e => {
  if (e.target.id === 'type-modal-info') document.getElementById('type-modal-info').classList.add('hidden');
});

// =========================================
// MODAL: GOLPE
// =========================================

document.addEventListener('click', async e => {
  const el = e.target.closest('[data-move]');
  if (!el) return;
  const name  = el.dataset.move;
  const modal = document.getElementById('move-modal');
  document.getElementById('move-modal-name').textContent = name.replace(/-/g, ' ');
  document.getElementById('move-modal-body').innerHTML   = '<div class="move-modal-loading">Carregando…</div>';
  modal.classList.remove('hidden');
  const data = await api.getMoveDetails(name);
  if (data) render.moveModal(data);
});

document.getElementById('move-modal-close').addEventListener('click', () => {
  document.getElementById('move-modal').classList.add('hidden');
});
document.getElementById('move-modal').addEventListener('click', e => {
  if (e.target.id === 'move-modal') document.getElementById('move-modal').classList.add('hidden');
});

// =========================================
// HELPER: monta objeto de usuário para o painel
// =========================================

function _buildPanelUser(firebaseUser) {
  const overrideName = profile.getName();
  const avatarId     = profile.getAvatarId();
  const avatarUrl    = avatarId ? profile.getAvatarUrl(avatarId) : null;
  const avatarBg     = profile.getAvatarBgColor();

  if (!firebaseUser) {
    return {
      username: overrideName || 'Visitante',
      initial:  (overrideName || 'V')[0].toUpperCase(),
      avatarUrl,
      avatarBg,
      uid: null,
    };
  }

  const displayName = overrideName || firebaseUser.username;
  return {
    ...firebaseUser,
    username: displayName,
    initial:  displayName[0].toUpperCase(),
    avatarUrl,
    avatarBg,
  };
}

// =========================================
// INICIALIZAÇÃO
// =========================================

settings.init();
settingsUI.init();
teams.init();
teamsUI.init();
profile.init();

auth.init(user => render.userPanel(_buildPanelUser(user)));
profileUI.init();

render.typeChart();
render.historyTags(history.getAll(), searchPokemon);
render.favoritesList(favorites.getAll(), searchPokemon);

loadPokemonList();
setTypePanelOpen(settings.get('showTypeChart'));
setTimeout(() => showTutorialIfNeeded(), 1800);

api.getRandomPokemon()
  .then(p => searchPokemon(p.name))
  .catch(() => searchPokemon('absol'));

// =========================================
// SCROLL TO TOP
// =========================================

(function () {
  const btn = document.getElementById('scroll-top-btn');
  if (!btn) return;
  window.addEventListener('scroll', () => {
    btn.classList.toggle('visible', window.scrollY > 320);
  }, { passive: true });
  btn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
})();

// =========================================
// LIGHTBOX — zoom da imagem do Pokémon
// =========================================

const _spriteZoomModal = document.getElementById('sprite-zoom-modal');
const _spriteZoomImg   = document.getElementById('sprite-zoom-img');

document.getElementById('pokemon-sprite').addEventListener('click', () => {
  const src = document.getElementById('pokemon-sprite').src;
  if (!src) return;
  _spriteZoomImg.src = src;
  _spriteZoomImg.alt = document.getElementById('pokemon-sprite').alt;
  _spriteZoomModal.classList.remove('hidden');
});

document.getElementById('sprite-zoom-close').addEventListener('click', () => {
  _spriteZoomModal.classList.add('hidden');
});

_spriteZoomModal.addEventListener('click', e => {
  if (e.target === _spriteZoomModal) _spriteZoomModal.classList.add('hidden');
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') _spriteZoomModal.classList.add('hidden');
});
