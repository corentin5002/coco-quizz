---
tags: [architecture, payload, back, decisions]
---

# Architecture

## Qui fait quoi

- **`interface/`** (Next.js + Payload) : l'admin sur `/admin`, le site des joueurs, et la base de données. Seul service visible de l'extérieur.
- **`back/`** (FastAPI) : la partie en direct, et rien d'autre. Pas de base, pas de compte, pas de question enregistrée. `game/engine.py` contient les règles sans aucun framework, `protocol.py` les messages, `room.py` les joueurs connectés et le minuteur.

La dépendance va dans un seul sens : l'interface connaît le service de jeu, jamais l'inverse. Quand l'hôte choisit une collection, l'interface la lit dans Payload et l'envoie en entier au service de jeu.

## Où est quoi (`interface/src/`)

- `collections/` : Questions, Playlists (« Collections » à l'écran), Media, Users.
- `actions/game.ts` : ce que le navigateur peut demander (créer, rejoindre, choisir une collection), validé par Zod.
- `game/gameService.ts` : appels au service de jeu, côté serveur. `game/toGamePlaylist.ts` : de Payload vers le format du jeu. `game/GameConnection.ts` : la socket, côté navigateur.
- `components/game/` : les écrans, `components/ui/` : les composants réutilisables.

## Décisions

- **Payload** remplace Directus (gratuit limité à 25 collections et 3 comptes). Licence MIT, sans quota. Son admin a besoin de Next.js, donc le front est passé d'Angular à React pour ne garder qu'une seule appli.
- **FastAPI conservé pour le jeu**, plutôt que tout en JavaScript : le moteur était écrit et testé, les routes Next.js ne gèrent pas les WebSockets, et les parties en cours survivent à un redémarrage du site. Prix : deux services à lancer. Un portage vers Spring Boot reste possible, `engine.py` n'ayant aucune dépendance.
- **L'interface envoie les questions**, plutôt que de laisser FastAPI lire la base ou l'API de Payload : pas de clé à partager, pas de dépendance aux tables de Payload, et en développement un conteneur n'a pas à joindre le PC à travers le pare-feu.
- **Seule la socket est ouverte aux joueurs** : Next.js redirige `/game-socket/{code}` vers FastAPI (`next.config.ts`). Les routes REST de FastAPI ne sont appelées que par le serveur Next.js, elles ne doivent donc pas être exposées.
- **Volume `payload-db`** : l'ancien volume `pgdata` contient les tables de Directus, qui portent les mêmes noms.
- **Un seul worker uvicorn** : les parties vivent en mémoire. Un redémarrage du service de jeu les coupe, y compris le rechargement automatique en développement.
- **Médias** : un joueur peut ouvrir un fichier dont il a l'adresse, pas la liste. SVG refusés (scripts possibles), images réduites à 1600 px. Le nom du fichier reste visible dans l'adresse : éviter `canberra.jpg`.
- **Collections de test** créées par `npm run seed`, modifiables dans l'admin comme les autres.

## Avant la mise en ligne

- Écrire un `Dockerfile` pour `interface/` et un compose de production, sur le modèle de quietice (service `migrate`, volume pour `media/`, réseau `yukihana-net`).
- `GAME_SERVICE_URL` est lue **pendant le build** pour la redirection de la socket.
- Remplir `PAYLOAD_PUBLIC_SERVER_URL`, et créer le compte admin avant d'ouvrir le site : `/admin` propose de créer le premier compte à n'importe qui.
- Retirer `--reload` et le montage `./back:/code` du service `game`.
- N'importe qui connaissant l'adresse peut créer une partie.

## Voir aussi

- [[temps-reel]]
- [[questions-qcm]]
- [[conventions]]
- [[MOC-quizz]]
