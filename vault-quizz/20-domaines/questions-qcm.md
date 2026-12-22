---
tags: [questions, qcm, collections, spec]
---

# Questions et modes de collection

Spec donnée par l'utilisateur le 2026-12-22. **Développée**, timer compris. Design pensé en priorité pour le mobile, côté hôte comme côté joueurs.

## Modèle d'une question QCM

- Un énoncé, obligatoire.
- Jusqu'à 4 propositions de réponse.
- Au moins une réponse juste, donc plusieurs possibles.
- Une image facultative, pour donner du contexte.

## À la révélation

| Réponse | Bordure | Fond | Texte |
|---|---|---|---|
| Fausse et sélectionnée par le joueur | rouge | teinte de rouge | rouge |
| Juste, sélectionnée ou non | verte | teinte de vert | vert |
| Fausse et non sélectionnée | inchangée | inchangé | inchangé |

Si le joueur a sélectionné une réponse juste : petite animation qui la fait grossir (`scale(1.2)`, effet rebond), avec une explosion de particules jaunes et dorées.

## Modes d'une collection

- **Manuel** : l'hôte fait avancer les questions.
- **Avec timer** : pour les parties où l'hôte est aussi joueur.

## Décisions prises en développant

- Écran : `interface/src/components/game/Question/`. La question et sa révélation sont le même composant, pour que les couleurs et l'animation s'enchaînent sans changer d'écran.
- Une coche ou une croix accompagne le vert et le rouge, pour les joueurs daltoniens. L'animation est coupée si le téléphone demande moins de mouvements.
- Le joueur est prévenu quand plusieurs réponses sont possibles.
- Le nombre de propositions et la présence d'une bonne réponse sont vérifiés dès la saisie dans Payload (`utils/validateAnswers.ts`), puis de nouveau par le service de jeu.
- Dans l'admin il n'y a qu'un type « QCM ». Le jeu en déduit « une seule » ou « plusieurs » réponses selon le nombre de cases cochées, pour ne pas pouvoir se tromper de type.
- Les questions « remettre dans l'ordre » ont un écran simple : on touche les réponses dans l'ordre.

## Timer

- Réglé par collection dans l'admin : « Avec timer » et « Durée par question » (60 s par défaut, entre 5 et 600).
- À la fin, **la réponse se révèle toute seule**, puis l'hôte passe à la suite quand il veut. Il peut aussi révéler avant la fin.
- Le minuteur tourne côté serveur (`Room` dans `back/app/game/room.py`). Le front reçoit `seconds_left`, une durée et pas une heure, car les horloges des téléphones diffèrent. Son compte à rebours n'est qu'un affichage.

## Questions « Tu préfères »

Type `would_you_rather` : un vote, de 2 à 4 choix, sans bonne réponse ni points.

- À la révélation, le pourcentage remplit le fond de chaque choix comme une jauge, avec le nombre de votes à droite et le pourcentage en dessous.
- Le pourcentage est calculé sur les joueurs qui ont voté : ceux qui n'ont pas répondu ne comptent pas.
- Une case « Bonne réponse » cochée avant de changer le type est ignorée.

## À préciser

- Points : aujourd'hui, une réponse incomplète à un choix multiple vaut 0.

## Voir aussi

- [[temps-reel]]
- [[design-system-front]]
- [[Questions ecrites QCM]]
- [[MOC-quizz]]
