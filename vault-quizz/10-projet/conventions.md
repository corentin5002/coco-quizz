---
tags: [projet, conventions, nommage]
---

# Conventions

Règles de langue et de style : voir `CLAUDE.md` à la racine du repo (identifiants en anglais, contenus affichés et documentation en français).

## Front

- Préfixe des sélecteurs : `quizz` (dans `angular.json`), par exemple `<quizz-root>` ou `button[quizzButton]`.
- Fichiers, dossiers et sélecteurs en kebab-case, classes en PascalCase, sans suffixe `.component`.
- CSS en BEM : `bloc__element--modificateur`, avec des mots en kebab-case à l'intérieur (`category-chip__label`).
- `shared/ui/` pour les composants réutilisables, `shared/svg/` pour les icônes, `pages/` à la racine de `src/app/` pour les nouvelles pages routées.

## Nommage SQL / base de données

- `snake_case` minuscule, tables au pluriel, colonnes au singulier.
- **Le suffixe dit le type** : `_date` → date sans heure, `_at` → horodatage, `is_` (préfixe) → booléen, `_id` → clé étrangère.
- Éviter les mots-clés SQL comme noms de colonne (`type`, `user`, `order`…), par exemple `question_type`.

## Voir aussi

- [[design-system-front]]
- [[MOC-quizz]]
