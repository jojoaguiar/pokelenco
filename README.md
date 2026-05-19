# Pokélenco

Pokédex feita com HTML, CSS e JavaScript puro — sem framework, sem bundler.

**[pokelenco.web.app](https://pokelenco.web.app/)**

---

Projeto pessoal que acabou virando portfólio. O objetivo era construir algo funcional e bem acabado sem depender de nenhum framework, só o básico da web mesmo. Dados da [PokéAPI](https://pokeapi.co/), autenticação via Firebase.

## Funcionalidades

- Busca com autocomplete, fuzzy matching e histórico clicável
- Card completo: stats, tipos, habilidades (traduzidas pro PT-BR), evoluções, golpes por nível e por MT
- Fraquezas/resistências defensivas e cobertura ofensiva por tipo
- Formas alternativas: Mega, Alola, Galar, Hisui, Paldea...
- Aba Explorar com os 1025 Pokémon em grid e infinite scroll, filtrado por geração
- Tabela de tipos 18×18 em painel lateral
- Times de até 6 Pokémon com golpes e item, salvos localmente
- Login com e-mail/senha ou Google via Firebase Auth
- Dark mode ativado por padrão, parallax no fundo

## Rodando localmente

Não tem build. Só servir a pasta com qualquer servidor estático:

```bash
python3 -m http.server 8080
```

Abrir o `index.html` direto no browser dá problema de CORS com o Firebase.

Para a autenticação funcionar, crie um projeto no [Firebase Console](https://console.firebase.google.com/), ative os métodos Email/Password e Google, e cole o `firebaseConfig` em `js/firebase-config.js`.

---

Pokémon © Nintendo / Game Freak / Creatures Inc. Projeto de fã, sem fins lucrativos.  
[MIT License](LICENSE)
