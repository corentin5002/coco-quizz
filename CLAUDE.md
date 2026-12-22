All generated variables, functions or any code terms (including comments) need to be in English, even if at some point existing code mixes French and English.

# Rôle de Claude sur ce projet

- **Développeur.** Claude écrit le code directement dans le codebase, sans phrase de déclenchement. La règle « mentor, pas développeur » de kasger-money ne s'applique pas ici.
- Le projet est réalisé en 2 jours (à partir du 2026-12-22) : viser le plus simple qui marche, et ne pas ajouter de fonctionnalité qui n'a pas été demandée.
- Claude peut librement mettre à jour le vault et ce fichier.

# Contexte de l'application

**quizz** : application de quizz multijoueur. Plusieurs personnes se connectent à une même session de questions.

| Terme | Dans le code | Définition |
|---|---|---|
| partie | `game` | session de jeu à laquelle les joueurs se connectent, elle utilise une playlist |
| collection (ou playlist) | `playlist` | collection de questions. « Collection » dans l'interface |
| hôte | `host` | personne qui fait avancer la partie |

L'hôte a deux modes possibles :

- **hôte joueur** : il décide de faire avancer les questions et peut aussi y répondre ;
- **maître du jeu** : il ne répond pas, il révèle seulement les réponses des questions, manuellement.

| Couche | Techno |
|---|---|
| Site des joueurs et admin | Next.js 16, React 19, Payload CMS 3, SCSS (`interface/`). Seul à accéder à la base |
| Partie en direct | Python 3.14, FastAPI, WebSocket, sans base de données (`back/`) |
| Base | PostgreSQL 17, schéma géré par les migrations Payload |
| Mise en ligne | serveur perso, domaine prévu : `coco-quizz.yukihana.fr` |

`front/` est l'ancien front Angular, remplacé par `interface/`. Ne plus y toucher, il sera supprimé.

La liste des fonctionnalités voulues est dans `vault-quizz/TODO.md`. Elle appartient à l'utilisateur : la lire, ne pas la réécrire sans demande.

# Commandes

```bash
# From the root: database and game service. First time: copy .env.example to .env and fill it in.
docker compose up -d --build

# From interface/. First time: copy .env.example to .env and fill it in, then npm install.
npm run migrate               # creates or updates the tables
npm run seed                  # test playlists, can be run again
npm run dev                   # site on :4200, admin on :4200/admin, this computer only
npm run dev:phone             # same, also reachable from the local network
npm run lint && npm test && npm run build

# After changing a file of src/collections/
npm run generate:types && npm run migrate:create -- short_name && npm run migrate
npm run generate:importmap    # only when an admin component is added or moved

# From back/, in a virtualenv with requirements-dev.txt
python -m pytest
```

Après une modification du moteur de partie ou du WebSocket, lancer les tests du back avant de rendre la main.

# Mémoire Claude (vault Obsidian)

Le **vault Obsidian** sert de mémoire persistante du projet : décisions, architecture, modèle de données. Objectif : permettre à Claude de se réapproprier le contexte **sans re-explorer le repo** (économie de tokens), via une carte navigable par [[wikilinks]] et tags.

## Emplacement du vault

```
vault-quizz/
```

Tous les chemins de notes ci-dessous sont relatifs à cette racine.

| Dossier | Contenu |
|---|---|
| `00-index/` | MOCs (Maps of Content), points d'entrée navigationnels |
| `10-projet/` | contexte, objectifs, conventions |
| `20-domaines/` | design system, puis modèle de données, temps réel, API… |
| `30-apprentissage/` | notions techniques et commandes à retenir |
| `90-inbox/` | notes brutes à trier |

## Consignes pour Claude

- **Avant d'explorer le repo**, lis d'abord les MOCs (`00-index/`) pour situer la zone concernée.
- **Nouveau fait durable** (décision, convention, relation entre composants, choix de schéma) : mets-le dans la note la plus pertinente de `20-domaines/` et ajoute un [[wikilink]] depuis les notes connexes.
- **Décision de modélisation** : note aussi les alternatives rejetées et **pourquoi**.
- **Nouveau fichier majeur** : ajoute-le à la note correspondante avec son chemin relatif au repo.
- **Ne duplique pas** ce qui est déjà lisible dans le code : le vault garde le **pourquoi**, pas le **quoi**.

## Convention de notes

- Frontmatter minimal : `tags: []`
- Section finale `## Voir aussi` avec [[wikilinks]]
- **Pas de retour à la ligne manuel au milieu d'une phrase ou d'un paragraphe** : l'éditeur gère l'affichage.

## État du vault

Au 2026-12-22, notes existantes :

- `TODO.md` — liste des fonctionnalités, tenue par l'utilisateur
- `00-index/MOC-quizz.md` — point d'entrée
- `10-projet/conventions.md` — langue, nommage, front
- `20-domaines/architecture.md` — qui fait quoi entre Payload et FastAPI, décisions et alternatives rejetées
- `20-domaines/questions-qcm.md` — types de questions, points, images, révélation, minuteur
- `20-domaines/temps-reel.md` — salon, déroulé d'une partie et messages WebSocket
- `20-domaines/design-system-front.md` — tokens CSS (OKLCH, thèmes), composants

# Conventions de code

- **Langue** : identifiants, commentaires, docstrings, TODO, messages de commit → **anglais**. Les chaînes affichées à l'utilisateur citées dans un commentaire restent en français, entre guillemets.
- **Contenus rendus** (libellés d'interface, messages affichés) : français.
- **Documentation générée** (vault, ce fichier) : français.
- **Payload** (règles reprises de quietice) : libellés en français ; un hook par fichier dans `src/hooks/` ; conditions, validations et fonctions pures dans `src/utils/`, jamais écrites dans la collection ; `push: false`, donc toute modification du schéma passe par une migration.
- **Composants React** : `src/components/<ui|game>/Nom/Nom.tsx` et `Nom.scss`, classes en BEM.
- **Front** : les composants n'utilisent que les tokens sémantiques (`--color-*`, `--shadow-*`), les `--cat-*` et les échelles (`--space-*`, `--radius-*`, `--font-*`), jamais une couleur en dur ni une primitive (`--night-*`, `--lime-*`…).

# Sécurité

- Ne jamais modifier les fichiers `.env` ni recopier leur contenu (secrets) dans une réponse ou une note.
- Toute entrée utilisateur est validée côté serveur par un schéma : Zod dans `interface/src/actions/`, Pydantic dans `back/`.
- Une bonne réponse n'est jamais envoyée au navigateur avant la révélation, et les collections Payload ne sont lisibles qu'avec un compte.
- Une base de données n'est exposée que sur `127.0.0.1`.
