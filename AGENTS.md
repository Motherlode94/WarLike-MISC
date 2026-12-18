# Règles du dépôt — WarLike MISC

## Ce dépôt

Une école d'instruments dans le navigateur : accordeur, exercices, coach à l'écoute, Beat Lab. Cinq pages HTML autonomes, sans dépendance ni étape de compilation. Il ne doit pas devenir un service en ligne : rien de ce que joue ou enregistre l'utilisateur ne quitte sa machine.

## Avant de proposer un changement

```sh
npm test                 # détection de hauteur, pages, politique de sécurité
npm run test:browser     # les cinq pages dans un navigateur, microphone simulé
npm run headers          # après toute modification d'un script écrit dans une page
```

`_headers` est généré : il porte l'empreinte de chaque script. Une page modifiée sans `npm run headers` est bloquée par le navigateur, et `npm test` le signale.

## Interdit ici

- Effacer ou réécrire les données enregistrées (WL-DATA-001). Clés à protéger : `warlike-misc-v1`, `warlike-misc-beatlab-v1`, `warlike.extensions.v1`.
- Charger un script, une police ou un son depuis un autre site (WL-WEB-004) ; gestionnaires dans le HTML (`onclick="…"`).
- Deux versions de la détection de hauteur : `detectPitch` est la même dans `index.html` et `coach.html`, et un test les compare.
- Annoncer qu'une note est « juste » sans mesure : l'accordeur n'a été essayé qu'avec un microphone simulé, pas avec de vrais instruments (WL-HONEST-001).
- Préréglages ou exercices qui recopient une œuvre protégée (WL-REPO-004).

## Autorisations

- Travail sur branche dédiée ; cinq pull requests ouvertes au plus (WL-PR-005).
- Ouvrir une PR, fusionner, modifier `main`, déployer : autorisation explicite du propriétaire (WL-PR-006).

## Règles communes

Ce dépôt suit la bible de production WarLike (dépôt `WarLike-Bible-`). Quand les capacités changent, le README et la version changent dans la même PR (WL-WORK-004).
