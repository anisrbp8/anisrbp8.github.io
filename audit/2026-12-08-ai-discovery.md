# Identification et découverte des contenus — 8 décembre 2026

## Périmètre

Site existant : <https://anisrojbi.fr/>, 34 pages HTML, 30 URL indexables.
Révision de départ : `f3be6cf10e2ab0ef85011b72b5c6fbf3f3bff67a`.
L'accueil public correspondait à cette révision lors de la lecture initiale.

## Constats et corrections

| Élément | Avant | Après |
| --- | --- | --- |
| Identité d'Anis Rojbi | Identifiant stable uniquement sur les deux accueils | Même `https://anisrojbi.fr/#anis-rojbi` dans les 30 pages indexables |
| Auteurs des publications | Anis / A. Rojbi sans identifiant dans les 17 notices de chaque langue | 34 associations vers le profil commun ; Sami Rojbi reste distinct |
| Identité des travaux | Pas d'identifiant partagé explicite entre les deux langues | 17 identifiants communs, DOI ou URL existante ; liens vers les deux notices locales |
| Description des pages | Person seule, ou CollectionPage pour la bibliographie | Graphe Person, WebSite et page ; 8 ProfilePage, 2 CollectionPage, 20 WebPage |
| Biographies | Texte et PDF, sans sources institutionnelles dans le corps | Liens vers Paris 8 (ICH et master), ERUA/CHArt, axes et publications représentatives |
| Découverte des biographies | Accès indirect depuis l'accueil | Lien direct dans la section académique des deux accueils |
| Recherche FR/EN | Titres génériques | Titres et descriptions nominatifs précisant IA, accessibilité et interfaces cerveau-machine |
| Actualisation | Pieds de page CV différents de l'accueil | Mois de maintenance cohérent ; sitemap actualisé pour les 30 pages modifiées |

L'identifiant de personne déjà utilisé est conservé. Les fonctions, les affiliations
et les profils proviennent des informations existantes du site et de sources
institutionnelles vérifiées. Aucune URL ORCID, HAL ou Google Scholar n'est inventée.

Les types, dates, statuts, coauteurs, ordre des auteurs, titres, DOI et références des
17 travaux restent inchangés. La communication ICMV sans DOI et la prépublication
arXiv restent distinguées des articles et chapitres publiés. Les textes biographiques
initiaux, les PDF, les styles, les scripts, les formulaires et les URL sont préservés.

## Validation

- Contrôle initial `scripts/qa.py` : deux écarts de date de pied de page, sur les CV.
- Contrôle après modification : 34 pages et 1 854 références locales sans anomalie,
  résultat conservé dans `VALIDATION-REPORT.json`.
- Revue indépendante des 30 graphes, des 34 associations d'auteur et des 17 paires
  de travaux FR/EN : cohérents avec les contenus et références existants.
- `git diff --check` : aucune erreur d'espacement.
- Les workflows du dépôt et la vérification publique complètent ces contrôles.

`robots.txt` autorisait déjà l'exploration. Il reste inchangé, comme les choix
d'entraînement et les exclusions `noindex` des pages 404 et de confirmation.
Les balises de validation Google et Bing sont conservées.

## Références

- [Université Paris 8 — département ICH](https://ufr-erites.univ-paris8.fr/Presentation-1153)
- [Université Paris 8 — master](https://www.univ-paris8.fr/-Master-Technologie-et-Handicap-676-)
- [ERUA — profil chercheur](https://researchportal.erua-eui.eu/researchers/anis-rojbi)
- [Google — pages de profil](https://developers.google.com/search/docs/appearance/structured-data/profile-page)
- [Schema.org — ScholarlyArticle](https://schema.org/ScholarlyArticle)
- [Google — fonctionnalités génératives](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)

Ces changements améliorent la cohérence des informations et les possibilités
d'exploration. Ils ne constituent pas une mesure de classement ni une garantie
de citation par un assistant IA. Les observations privées Search Console et le
protocole de suivi ne sont pas publiés dans ce dépôt.
