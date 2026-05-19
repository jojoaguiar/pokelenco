// js/auth.js — Firebase Authentication

const auth = {
  _user: null,

  init(onStateChange) {
    try {
      // Captura resultado de signInWithRedirect (fallback de popup bloqueado)
      firebase.auth().getRedirectResult()
        .then(result => { if (result?.user) onStateChange(this._mapUser(result.user)); })
        .catch(() => {});

      firebase.auth().onAuthStateChanged(firebaseUser => {
        this._user = firebaseUser ? this._mapUser(firebaseUser) : null;
        onStateChange(this._user);
      });
    } catch (e) {
      console.warn('[Pokélenco] Firebase não configurado:', e.message);
      onStateChange(null);
    }
  },

  _mapUser(fu) {
    const name = (fu.displayName || fu.email.split('@')[0]).trim().substring(0, 20);
    return {
      username: name,
      initial:  name[0].toUpperCase(),
      email:    fu.email,
      uid:      fu.uid,
    };
  },

  async loginWithEmail(email, password) {
    try {
      const { user } = await firebase.auth().signInWithEmailAndPassword(email, password);
      this._user = this._mapUser(user);
      return this._user;
    } catch (err) {
      console.error('[Auth] loginWithEmail error:', err.code, err.message);
      throw err;
    }
  },

  async registerWithEmail(username, email, password) {
    try {
      const { user } = await firebase.auth().createUserWithEmailAndPassword(email, password);
      const displayName = username.trim().substring(0, 20);
      await user.updateProfile({ displayName });
      this._user = { username: displayName, initial: displayName[0].toUpperCase(), email: user.email, uid: user.uid };
      return this._user;
    } catch (err) {
      console.error('[Auth] registerWithEmail error:', err.code, err.message);
      throw err;
    }
  },

  async loginWithGoogle() {
    const provider = new firebase.auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    try {
      const { user } = await firebase.auth().signInWithPopup(provider);
      this._user = this._mapUser(user);
      return this._user;
    } catch (err) {
      console.error('[Auth] loginWithGoogle error:', err.code, err.message);
      // Popup bloqueado → fallback para redirect
      if (err.code === 'auth/popup-blocked' || err.code === 'auth/cancelled-popup-request') {
        await firebase.auth().signInWithRedirect(provider);
        return null;
      }
      throw err;
    }
  },

  async logout() {
    await firebase.auth().signOut();
    this._user = null;
  },

  isLoggedIn() { return !!this._user; },
  getUser()    { return this._user; },
};
