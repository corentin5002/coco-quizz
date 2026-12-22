---
tags: [back, architecture, decisions]
---

# Back

## Où est quoi (`back/app/`)

- `game/` : la partie en direct. `engine.py` contient les règles sans aucun framework, `protocol.py` les messages, `room.py` les joueurs connectés.
- `api/` : REST et WebSocket. `services/` : passage de la base au jeu, lecture des médias. `models/` : tables. `schemas/` : entrées et sorties REST.
- `cms_setup.py` : décrit nos tables à Directus. `seed.py` : playlist de démo.

## Décisions

- **FastAPI + PostgreSQL**. Rejeté : Laravel, car le temps réel y demande un serveur Reverb séparé. Un portage vers Spring Boot est prévu plus tard, pour l'apprentissage : garder `engine.py` sans dépendance et le schéma SQL standard.
- **Directus pour saisir les questions**, sur la même base Postgres. Rejetés : Payload (son admin dépend de Next.js), SQLAdmin (saisie des réponses moins pratique). Directus survit à un changement de back. Il n'y a donc pas d'API REST pour créer des questions.
- **Alembic est le seul propriétaire de nos tables.** Ne pas ajouter de colonne depuis Directus. `migrations/env.py` ignore les tables `directus_*`.
- **`directus schema apply` ne marche pas ici** : il refuse les tables qu'il n'a pas créées. D'où `cms_setup.py`, qu'on peut relancer sans risque.
- **Médias servis par l'API** (`/api/media/{id}`), qui lit en lecture seule le dossier d'upload de Directus. Directus n'a donc pas besoin d'être exposé aux joueurs. Les SVG sont refusés, car ils peuvent contenir des scripts.
- **`position` porte l'ordre** : ordre d'affichage pour un choix, bonne réponse pour « remettre dans l'ordre ».
- **Une question mal remplie bloque la création de la partie**, avec un message qui nomme la question : Directus ne vérifie pas ces règles.
- **Un seul worker uvicorn** : les parties vivent en mémoire. Un redémarrage les coupe, y compris le rechargement automatique en développement.
- **Tests pytest limités** aux règles du jeu et au WebSocket : ils servent de boucle de vérification à Claude, pas d'objectif de couverture.

## Avant la mise en ligne

- Retirer `--reload` et le montage `./back:/code` du service `api` (la commande du `Dockerfile` suffit).
- N'importe qui connaissant l'adresse peut créer une partie : pas d'authentification pour l'instant.

## Voir aussi

- [[temps-reel]]
- [[conventions]]
- [[MOC-quizz]]
