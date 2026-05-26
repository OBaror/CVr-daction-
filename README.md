# CVrédaction Studio

Application Next.js pour préparer une candidature à partir d'un CV existant et d'une fiche de poste.

## Fonctions

- Analyse ATS des mots-clés présents et manquants.
- Import d'offres depuis un lien public LinkedIn, Welcome, Indeed ou site carrière.
- Adaptation du titre, du résumé, des compétences et des expériences du CV.
- Canvas CV rendu en `<canvas>` avec export PNG et impression PDF.
- Flux Canva : lien du design, collage du texte du CV, patch Canva prêt à appliquer.
- Lettre de motivation ciblée selon le poste, l'entreprise et les expériences.
- Pitch, histoires STAR, questions d'entretien et plan d'action.
- Kit de candidature simplifiée : message court, relance, tracker et checklist.
- Sauvegarde locale dans le navigateur.

## Lancer en local

```bash
npm install
npm run dev
```

Ouvrir [http://localhost:3000](http://localhost:3000).

## Vérifier

```bash
npm run lint
npm run build
```

## Déployer

Le projet est prêt pour Vercel avec une configuration Next.js standard.

## Canva

Le site ne stocke pas le CV dans le code source. Pour utiliser un CV Canva :

1. Coller le lien Canva dans `Source Canva`.
2. Ouvrir le design, copier le texte du CV, puis utiliser `Coller CV`.
3. Coller une fiche de poste.
4. Utiliser l'onglet `Canva` pour récupérer le titre, le profil, les compétences et les expériences à remplacer dans Canva.

Une synchronisation Canva totalement automatique doit passer par une intégration OAuth côté serveur, avec les secrets configurés dans Vercel.

## Offres d'emploi

Le champ `Offre à importer` tente de lire une page publique côté serveur avec `/api/job-link`.

- Si le site expose des données `JobPosting` ou des balises de description, le poste, l'entreprise, la localisation et la fiche de poste sont remplis automatiquement.
- Si LinkedIn ou un autre site bloque l'accès, ouvrir l'offre, copier le texte et utiliser `Coller annonce`.
- L'onglet `Postuler` donne ensuite les étapes d'envoi, le message court, la relance J+7 et une ligne de suivi.
