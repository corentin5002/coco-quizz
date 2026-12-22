---
tags: [temps-reel, websocket, api]
---

# Temps réel

Le serveur pilote la partie et envoie l'état complet à chaque changement. Le front remplace son état par le dernier reçu et ne calcule rien. Contrat exact : `back/app/game/protocol.py`.

## Rejoindre

1. L'hôte crée la partie depuis le hub (`/`) : `POST /api/games` avec `{host_name, host_plays}`. `host_plays: false` donne un maître du jeu, qui ne répond pas.
2. Il arrive sur `/partie/{code}`, l'adresse qu'il partage. Changer cette route casse les liens déjà envoyés.
3. Les autres ouvrent le lien : `GET /api/games/{code}` donne le nom de l'hôte, puis `POST /api/games/{code}/players` avec `{name}`.
4. Ces deux POST renvoient `{code, player_id, token}`. **Garder le `token` dans le `localStorage`** : c'est lui qui permet de revenir après une mise en veille du téléphone.

Les erreurs REST ont un `detail` en français, affichable tel quel pour les codes 404 et 409.

## Salon (phase `lobby`)

- Chaque joueur se déclare prêt. L'hôte n'a pas à le faire : lancer la partie suffit.
- L'hôte choisit la collection (`GET /api/playlists`, puis `select_playlist`).
- `start_blocker` dit ce qui manque pour lancer, en français, ou `null` si l'hôte peut lancer. Le serveur refait la vérification au lancement.
- **Un joueur déconnecté ne bloque pas** : un onglet fermé ne doit pas coincer tout le monde. Il peut revenir après le lancement. On peut aussi rejoindre une partie déjà lancée.
- Un hôte qui joue peut lancer seul. Un maître du jeu a besoin d'au moins un joueur connecté.

## Socket `/ws/games/{code}`

Messages envoyés par le front :

| Message | Quand |
|---|---|
| `{"type":"join","token":"…"}` | toujours le premier, dans les 10 secondes |
| `{"type":"ready","is_ready":true}` | dans le salon |
| `{"type":"select_playlist","playlist_id":0}` | hôte seulement, dans le salon. `shuffle: true` mélange les questions, pas encore dans l'interface |
| `{"type":"answer","step":1,"option_ids":["…"]}` | en phase `question`, modifiable jusqu'à la révélation. Une liste vide retire la réponse |
| `{"type":"advance","step":1}` | hôte seulement, passe à la phase suivante |

`step` est recopié du dernier état reçu : un double clic ne saute donc pas de phase.

Messages reçus : `{"type":"state", …}` et `{"type":"error","message":"…"}` (en français, affichable). Une fermeture avec le code `4404` veut dire partie ou token inconnu : effacer le token et revenir à l'accueil. Pour toute autre fermeture, se reconnecter et renvoyer `join`.

## Phases

`lobby → question → reveal → leaderboard → question → … → reveal → finished`

- `question` est `null` hors des phases `question` et `reveal`.
- `seconds_left` donne le temps restant au moment de l'envoi, ou `null` sans timer. À zéro, le serveur passe seul en `reveal`.
- `votes` n'est rempli qu'à la révélation d'une question « Tu préfères ».
- `solution` et `detail` restent `null` avant `reveal`, pour tout le monde, maître du jeu compris : son écran peut être projeté.
- Pour `ordering`, `option_ids` et `solution` sont des listes ordonnées. Les options arrivent déjà mélangées.
- Une réponse entièrement juste vaut 1 point, sinon 0. Les ex æquo partagent le même `rank`.

## Côté front (`front/src/app/`)

- `core/game/game-connection.ts` : la socket, la reconnexion et le dernier état reçu, en signals. Fournie par la page de partie, elle se ferme avec elle.
- `core/game/game.models.ts` : copie en TypeScript du contrat, à garder à jour avec le back.
- `pages/hub/` et `pages/game/`. La même adresse affiche tour à tour : pseudo, salon, questions. Changer de phase ne change pas d'URL, donc recharger la page ramène toujours au bon écran.
- `pages/game/question/` affiche la question puis sa révélation (voir [[questions-qcm]]), `pages/game/ranking/` le classement et le résultat final. `action-bar/` est la barre du bas commune à tous les écrans.

## Voir aussi

- [[back]]
- [[questions-qcm]]
- [[design-system-front]]
- [[MOC-quizz]]
