---
tags: [projet, conventions, nommage]
---

# Conventions

Règles de langue et de style : voir `CLAUDE.md` à la racine du repo (identifiants en anglais, contenus affichés et documentation en français).

## Interface

- Composants React : un dossier par composant, `Nom/Nom.tsx` et `Nom/Nom.scss`.
- CSS en BEM : `bloc__element--modificateur`, avec des mots en kebab-case à l'intérieur (`answer-option__label`).
- Champs Payload en camelCase (`timerSeconds`), booléens préfixés par `is`. Payload en tire les colonnes en `snake_case`.
- Éviter `type` comme nom de champ, par exemple `questionType`.
- Les messages échangés avec le service de jeu restent en `snake_case`, comme en Python.

## Voir aussi

- [[design-system-front]]
- [[MOC-quizz]]
