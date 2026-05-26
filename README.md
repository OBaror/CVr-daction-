# CVrédaction Studio

Application Next.js pour préparer une candidature à partir d'un CV existant et d'une fiche de poste.

## Fonctions

- Analyse ATS des mots-clés présents et manquants.
- Adaptation du titre, du résumé, des compétences et des expériences du CV.
- Canvas CV rendu en `<canvas>` avec export PNG et impression PDF.
- Flux Canva : lien du design, collage du texte du CV, patch Canva prêt à appliquer.
- Lettre de motivation ciblée selon le poste, l'entreprise et les expériences.
- Pitch, histoires STAR, questions d'entretien et plan d'action.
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
