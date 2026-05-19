const firebaseConfig = {
  apiKey:            "AIzaSyCT7SZIv3bdO3ws-mxvU56PEGeqep49gD4",
  authDomain:        "pokelenco.firebaseapp.com",
  databaseURL:       "https://pokelenco-default-rtdb.firebaseio.com",
  projectId:         "pokelenco",
  storageBucket:     "pokelenco.firebasestorage.app",
  messagingSenderId: "759184663162",
  appId:             "1:759184663162:web:7b5be85f3330a3942411c3",
};

try {
  firebase.initializeApp(firebaseConfig);
} catch (e) {
  console.error('[Pokélenco] Erro ao inicializar Firebase:', e);
}
