---
tags: [temps-reel, websocket, api]
---

# Temps réel

Le serveur pilote la partie et envoie l'état complet à chaque changement. Le front remplace son état par le dernier reçu et ne calcule rien. Contrat exact : `back/app/game/protocol.py`.

## Rejoindre

1. `GET /api/playlists` liste les playlists jouables.
2. L'hôte crée la partie : `POST /api/games` avec `{playlist_id, host_name, host_plays, shuffle}`. `host_plays: false` donne un maître du jeu, qui ne répond pas.
3. Les autres : `POST /api/games/{code}/players` avec `{name}`. `GET /api/games/{code}` permet de vérifier un code.
4. Ces deux POST renvoient `{code, player_id, token}`. **Garder le `token` dans le `localStorage`** : c'est lui qui permet de revenir après une mise en veille du téléphone.

Les erreurs REST ont un `detail` en français, affichable tel quel pour les codes 404 et 409.

## Socket `/ws/games/{code}`

Messages envoyés par le front :

| Message | Quand |
|---|---|
| `{"type":"join","token":"…"}` | toujours le premier, dans les 10 secondes |
| `{"type":"answer","step":1,"option_ids":["…"]}` | en phase `question`, modifiable jusqu'à la révélation |
| `{"type":"advance","step":1}` | hôte seulement, passe à la phase suivante |

`step` est recopié du dernier état reçu : un double clic ne saute donc pas de phase.

Messages reçus : `{"type":"state", …}` et `{"type":"error","message":"…"}` (en français, affichable). Une fermeture avec le code `4404` veut dire partie ou token inconnu : effacer le token et revenir à l'accueil. Pour toute autre fermeture, se reconnecter et renvoyer `join`.

## Phases

`lobby → question → reveal → leaderboard → question → … → reveal → finished`

- `question` est `null` hors des phases `question` et `reveal`.
- `solution` et `detail` restent `null` avant `reveal`, pour tout le monde, maître du jeu compris : son écran peut être projeté.
- Pour `ordering`, `option_ids` et `solution` sont des listes ordonnées. Les options arrivent déjà mélangées.
- Une réponse entièrement juste vaut 1 point, sinon 0. Les ex æquo partagent le même `rank`.

## Voir aussi

- [[back]]
- [[design-system-front]]
- [[MOC-quizz]]
