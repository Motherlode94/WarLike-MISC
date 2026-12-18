# WarLike MISC — Music Instrument School

Une application web d'apprentissage instrumental pour l'écosystème WarLike.

## Version 0.3.1 — académie, laboratoire et coach instrumental

Corrections de la 0.3.1 : l'accordeur ne se trompe plus d'octave sur une note tenue et mesure à moins de 2 cents près ; le piano se joue avec les mêmes touches physiques en AZERTY et en QWERTY.

- **Piano** : 2 octaves jouables au clic, au toucher ou au clavier, timbres synthétiques Web Audio.
- **Guitare** : manche jouable en accordage standard E A D G B E, de la corde à vide à la 12e case.
- **6 leçons** : séquences de notes vérifiées sur l'instrument virtuel ; progression enregistrée en local.
- **Accordeur** : détection de hauteur monophonique par autocorrélation via microphone, indication en cents.
- **Métronome** : 40–220 BPM, mesures 2/4, 3/4, 4/4, accent sur le premier temps.
- **Interface responsive** : ordinateur et mobile, sans dépendance externe.

## Nouveau : laboratoire musical (`practice.html`)

- **Explorateur de gammes** : majeure, mineure naturelle et pentatonique mineure, 12 tonalités.
- **Explorateur d'accords** : majeur, mineur, dominante 7, majeur 7, mineur 7, écoute séquentielle ou simultanée.
- **Entraînement de l'oreille** : reconnaissance de notes naturelles ou chromatiques, score et précision en local.
- **Précision rythmique** : exercice avec clics à 60–140 BPM, touches ou écran tactile, mesure de l'erreur moyenne en millisecondes.
- Accès depuis le menu de `index.html` ; aucune bibliothèque externe requise.

## Nouveau : coach instrumental (`coach.html`)

- **7 exercices de notes** : premiers pas au piano, gamme et arpège, cordes de guitare, gamme de Mi mineur, basse et chromatisme.
- **Microphone** : analyse monophonique en local par différence normalisée de type YIN, estimation de note, cents et indication de justesse.
- **Clavier MIDI** : accès Web MIDI sur navigateur compatible, sélection du port et lecture des messages note-on.
- **Évaluation** : comparaison de la suite attendue, progression et erreurs, sauvegarde des exercices terminés sur l'appareil.
- **Démonstration** : les exercices peuvent être testés sans instrument avec un bouton de note virtuelle.
- **Confidentialité** : le flux audio n'est pas envoyé au serveur ; le navigateur demande les autorisations d'accès.

### Limites du coach

- La détection par microphone est expérimentale et monophonique ; le bruit et les harmoniques peuvent donner des notes erronées.
- L'écoute ne vérifie pas encore les accords complets, les attaques, les nuances, la posture, ni le tempo de chaque note.
- Un instrument MIDI doit être relié à un navigateur qui supporte Web MIDI.
- Le coach ne prétend pas remplacer un professeur : la notation reste limitée à la justesse et l'ordre des notes.
- Les notes basses, particulièrement la corde Mi1 de basse (41,2 Hz), ne sont pas couvertes par la plage actuelle du microphone ; utiliser MIDI pour cet exercice.

## Nouveau : Beat Lab (`beat-lab.html`)

- Séquenceur **16 pas**, boucle d'une mesure en 4/4.
- Six pistes : grosse caisse, caisse claire, charleston, basse, accords et mélodie.
- Sons Web Audio synthétiques, lecteur en boucle et mixage local (volume/mute).
- Tonalité (12 notes) et gamme majeure/mineure ; composition par degrés de gamme.
- Démo préprogrammée et progression pour apprendre la construction d'un groove.
- Sauvegarde automatique dans le navigateur et nom de projet modifiable.
- **Export MIDI standard format 1**, sept pistes au total (une tempo + six instruments), sans serveur.

L'export MIDI transporte des notes, des canaux et le tempo, pas les sons Web Audio ni les réglages de volume du mixage.

## Melody Boost — Beat Lab 0.5

- Génération de motifs mélodiques originaux avec quatre ambiances : sombre, éthérée, mélancolique, tension/énergie.
- Choix de densité (aérée, équilibrée, rapide), variation mélodique et registre du lead (−12, 0, +12 demi-tons).
- Génération optionnelle d'un accompagnement basse et accords sur la grille existante.
- Préécoute du lead et écho synthétique réglable (effet audio uniquement, non exporté en MIDI).
- Les notes et patterns restent modifiables manuellement ; projet sauvegardé localement.

Le générateur est algorithmique et utilise une seule mesure de 16 pas, non une imitation exacte d'un artiste ou d'une chanson.

## Démarrer

Ouvrir `index.html` dans un navigateur moderne. Le piano, la guitare et le métronome fonctionnent en local. Pour le microphone, servir le projet en **HTTPS** ou sur `localhost`.

Exemple avec Python :

```bash
python -m http.server 8000
```

Puis ouvrir http://localhost:8000.

## Déploiement Cloudflare Pages

Connecter ce dépôt à Cloudflare Pages. Aucun build requis : choisir **aucune commande de build** et le répertoire de sortie **/** (racine du projet), ou utiliser un déploiement statique direct.

## Vérifier une modification

Node.js 22 ou plus récent, sans dépendance à installer pour les tests de base :

```bash
npm test             # scripts des pages, liens, politique de sécurité, accordeur sur notes synthétisées
npm run headers      # à relancer après toute modification du script d'une page
```

Les pages sont aussi essayées dans un vrai navigateur, microphone simulé compris :

```bash
npm install --no-save playwright && npx playwright install chromium
npm run test:browser
```

`_headers` envoie une Content-Security-Policy qui n'autorise que le script de chaque page, par empreinte. Après avoir modifié un script, `npm run headers` recalcule les empreintes ; un test échoue si c'est oublié.

## Limites connues

- L'accordeur identifie une seule note à la fois, pas les accords complets.
- Les sons piano/guitare sont des oscillateurs de synthèse : ce ne sont pas encore des instruments échantillonnés réalistes.
- Les exercices utilisent les clics et touches sur l'instrument virtuel ; le microphone n'évalue pas encore la performance des leçons.
- Les données de progression restent dans le navigateur via `localStorage` et ne sont pas synchronisées entre appareils.
- Pas encore de connexion WarLike Hub / Studio, de serveur, ni d'export MIDI.

## Feuille de route

1. Sons d'instruments authentiques et gestion des enveloppes ADSR.
2. Exercices structurés par instrument, accords, partitions et tablatures.
3. Évaluation microphone/MIDI des exercices adaptés.
4. Comptes, sauvegarde cloud, statistiques et intégration Hub.
5. Connexion WarLike Studio (MIDI / projets).
6. Batterie, basse et parcours avancés.

## Licence

Aucune licence explicite ajoutée à ce stade. © WarLike — Tous droits réservés, sauf indication contraire.
