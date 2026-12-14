# Corrections ciblées du 14 décembre 2026

## Version examinée

Les corrections partent du commit `7d24e9a62124aa7cb32e90e469a9bc1793650ddc`, publié le 14 décembre 2026. Elles complètent les changements déjà présents ce matin-là.

## Problèmes corrigés

- **Menu mobile et texte agrandi.** À 320 pixels CSS avec le réglage de lecture à 200 %, le retour à la ligne de l’en-tête déplaçait le bouton de menu et faisait dépasser le panneau vers la gauche. Le panneau se positionne maintenant par rapport à l’en-tête : ses limites mesurées sont de 24 à 296 pixels dans cette configuration.
- **Focus au redimensionnement.** Avec le texte agrandi, le site garde une navigation mobile sur écran large. Le script se base désormais sur la navigation réellement affichée avant de fermer le menu ou de déplacer le focus. Les contrôles couvrent les deux langues, à 125 % et 200 %.
- **Métadonnées des publications.** Les deux pages Publications utilisent le type Open Graph `website`, adapté à leur liste bibliographique, et déclarent les langues `fr_FR` et `en_GB`. Le type Schema.org `CollectionPage` était déjà correct.
- **Source de l’actualité du 19 novembre.** Le lien générique du département est remplacé par l’annonce précise du master sur LinkedIn, dans les deux langues.
- **Échanges d’enseignement.** Les pages Projets renvoient à l’offre publiée dans le catalogue ERUA 2026–2027, avec la langue, le format PDF et les pages indiqués.
- **Chargement de la nouvelle version.** Les 34 pages référencent les fichiers CSS et JavaScript communs avec la version `20261214-2`.
- **Vérification sans JavaScript.** Le test du message de repli utilise son identifiant actuel, `reading-fallback`.

## Vérifications avant publication

| Contrôle | Résultat |
|---|---|
| `python scripts/qa.py` | 34 pages, 1 858 références locales, aucune anomalie |
| W3C Nu 26.11.28, mode erreurs | Aucun message d’erreur sur les 34 pages HTML |
| `scripts/accessibility/interaction.cjs` | 61 contrôles réussis |
| `scripts/accessibility/academic-home.cjs` | 18 contrôles réussis |
| `scripts/accessibility/ux.cjs` | 122 contrôles réussis |
| Données structurées | 30 graphes JSON-LD valides ; références bibliographiques FR/EN cohérentes |
| Sitemap et langues | 30 URL indexables ; dates, URL canoniques et alternances FR/EN cohérentes |

Les essais d’interaction ont été exécutés avec Chromium 158 local et les dépendances Playwright et axe disponibles. Les parcours couvrent notamment 320 et 1 280 pixels CSS, les réglages de lecture, la navigation au clavier et les replis sans JavaScript. Les soumissions du formulaire sont interceptées ; aucun message de test n’est envoyé.

Ces vérifications ne remplacent pas un audit humain complet RGAA. Le bilan d’accessibilité de novembre garde sa date et son périmètre historique. Les dates du sitemap ne sont pas modifiées pour les seuls changements de cache des ressources communes.

## Sources vérifiées

- [Protocole Open Graph : types et langues](https://ogp.me/)
- [Annonce du master : matinée scientifique du 19 novembre 2026](https://fr.linkedin.com/posts/master-miashs-technologie-et-handicap_universit%C3%A9paris8-miashs-swpsuniversity-activity-7528696604745162753-t3e2)
- [Catalogue ERUA des échanges d’enseignement 2026–2027, pages 42–43](https://erua-eui.eu/wp-content/uploads/2026/11/Teaching-staff-exchange-catalogue-2026-2027_final.pdf#page=42)

L’examen du HTML a confirmé que les répétitions et certains mots apparemment accolés dans les extractions automatiques n’étaient pas des erreurs de la page. Les explications longues de candidature sont déjà repliées. Les textes scientifiques et les limites des études ont donc été conservés.
