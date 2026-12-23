---
tags: [temps-reel, websocket, api]
---

# Temps réel

Le serveur pilote la partie et envoie l'état complet à chaque changement. Le front remplace son état par le dernier reçu et ne calcule rien. Contrat exact : `back/app/game/protocol.py`, recopié dans `interface/src/game/types.ts`.

## Rejoindre

Le navigateur passe par des server actions (`interface/src/actions/game.ts`), qui appellent FastAPI.

1. L'hôte crée la partie depuis le hub (`/`) : `createGame`, puis `POST /games`. `host_plays: false` donne un maître du jeu, qui ne répond pas.
2. Il arrive sur `/partie/{code}`, l'adresse qu'il partage. Changer cette route casse les liens déjà envoyés.
3. Les autres ouvrent le lien, qui affiche le nom de l'hôte, puis `joinGame` appelle `POST /games/{code}/players`.
4. Les deux renvoient `{code, player_id, token}`. **Le `token` est gardé dans le `localStorage`** : c'est lui qui permet de revenir après une mise en veille du téléphone.

Les erreurs ont un message en français, affichable tel quel.

## Salon (phase `lobby`)

- Chaque joueur se déclare prêt. L'hôte n'a pas à le faire : lancer la partie suffit.
- L'hôte choisit la collection : `choosePlaylist` lit la collection dans Payload et l'envoie en entier avec `PUT /games/{code}/playlist`. Une modification faite ensuite dans l'admin ne change pas la partie, sauf si l'hôte rechoisit la collection.
- `start_blocker` dit ce qui manque pour lancer, en français, ou `null` si l'hôte peut lancer. Le serveur refait la vérification au lancement.
- **Un joueur déconnecté ne bloque pas** : un onglet fermé ne doit pas coincer tout le monde. Il peut revenir après le lancement. On peut aussi rejoindre une partie déjà lancée.
- Un hôte qui joue peut lancer seul. Un maître du jeu a besoin d'au moins un joueur connecté.

## Socket `/game-socket/{code}`

Next.js la redirige vers `/games/{code}/ws` de FastAPI.

Messages envoyés par le front :

| Message | Quand |
|---|---|
| `{"type":"join","token":"…"}` | toujours le premier, dans les 10 secondes |
| `{"type":"ready","is_ready":true}` | dans le salon |
| `{"type":"timer","is_timed":true,"seconds":60}` | hôte seulement, dans le salon |
| `{"type":"shuffle","is_shuffled":true}` | hôte seulement, dans le salon |
| `{"type":"answer","step":1,"option_ids":["…"]}` | en phase `question`, modifiable jusqu'à la révélation. Une liste vide retire la réponse |
| `{"type":"advance","step":1}` | hôte seulement, passe à la phase suivante |

`step` est recopié du dernier état reçu : un double clic ne saute donc pas de phase.

Messages reçus : `{"type":"state", …}` et `{"type":"error","message":"…"}` (en français, affichable). Une fermeture avec le code `4404` veut dire partie ou token inconnu : effacer le token et revenir à l'invitation. Pour toute autre fermeture, se reconnecter et renvoyer `join`.

## Phases

`lobby → question → reveal → question → … → reveal → finished`

Pas d'écran de scores entre deux questions. Le classement est toujours accessible pendant les questions : à droite sur ordinateur, derrière le bouton hamburger sur téléphone. Il change à la révélation.

- `question` est `null` hors des phases `question` et `reveal`.
- `seconds_left` donne le temps restant au moment de l'envoi, ou `null` sans minuteur. À zéro, le serveur passe seul en `reveal`.
- `votes` n'est rempli qu'à la révélation d'une question « Tu préfères ».
- `solution`, `detail` et `answer_description` restent `null` avant `reveal`, pour tout le monde, maître du jeu compris : son écran peut être projeté.
- Pour `ordering`, `option_ids` et `solution` sont des listes ordonnées. Les options arrivent déjà mélangées.
- `prompt`, `label` et `answer_description` sont des listes de morceaux `{text, bold, italic}`, voir [[questions-qcm]].
- `gained` donne les points gagnés sur la question, à la révélation seulement. Barème : [[questions-qcm]]. Les ex æquo partagent le même `rank`.

## Côté interface

- `game/GameConnection.ts` : la socket, la reconnexion et le dernier état reçu, sans React. `game/GameContext.tsx` la relie aux composants.
- `components/game/GamePage/` : la même adresse affiche tour à tour pseudo, salon, questions, résultat final. Changer de phase ne change pas d'URL, donc recharger la page ramène toujours au bon écran.
- La sélection du joueur s'affiche sans attendre le serveur. Elle est liée au `step` : un nouvel état du même `step` ne l'efface pas.

## Voir aussi

- [[architecture]]
- [[questions-qcm]]
- [[design-system-front]]
- [[MOC-quizz]]
