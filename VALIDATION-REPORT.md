# Livraison bilingue du 29 novembre 2026

Le site compte 17 paires de pages français/anglais. Le bilan RGAA du 23 novembre reste celui de son échantillon de 29 pages, avec 67 critères validés sur 69 applicables, soit 97,1 %. Les deux mentions légales, les deux confirmations de contact et la page d’erreur anglaise sont identifiées dans le périmètre actuel.

## Pages

Toutes les pages disposent d’une canonique propre, de liens de langue réciproques et d’une version anglaise par défaut. Le pied de page contient les mentions légales, le lien vers le bilan provisoire, la date de novembre 2026 et le badge Nu de la page. Les URL des ressources partagées portent la version du 29 novembre.

| Fichier français | Fichier anglais | Modification propre à la paire |
|---|---|---|
| `index.html` | `en/index.html` | Titres et fiche Person, quatrième carte pour les entreprises, grille à trois résolutions et description annoncée, trois publications, candidatures sous un résumé replié, profils académiques. |
| `enseignement.html` | `en/teaching.html` | Compétences, tableau des quatre formats, conseils de dépôt et accès au formulaire avec le motif entreprise. Ancres `#entreprises` et `#companies`. |
| `contact.html` | `en/contact.html` | Six motifs étiquetés, retour Formspree `_next`, texte de retour sans script et lien vers le reçu après un envoi confirmé avec JavaScript. |
| `merci.html` | `en/thank-you.html` | Nouvelles confirmations de contact avec fil d’Ariane et retours vers l’accueil et le formulaire. |
| `parcours.html` | `en/profile.html` | Profils externes, biographies de 50 et 150 mots, copie au clavier avec annonce de réussite ou sélection du texte pour copie manuelle. |
| `projets.html` | `en/projects.html` | Propositions de contribution à des consortiums Horizon Europe, Erasmus+ CBHE, aux mobilités ERUA et aux PHC bilatéraux. |
| `accessibilite.html` | `en/accessibility.html` | Distinction entre les pages du bilan daté et les ajouts. Précisions sur les critères 1.6 et 7.1 et le parcours du formulaire. |
| `plan-du-site.html` | `en/site-map.html` | Accès direct au calendrier des stages, aux consortiums et aux biographies pour la presse. |
| `404.html` | `en/404.html` | Page anglaise ajoutée et reliée à la page d’erreur bilingue que GitHub Pages sert aux adresses introuvables. |
| `biographie.html` | `en/biography.html` | Métadonnées de langue et ressources communes. |
| `confidentialite.html` | `en/privacy.html` | Métadonnées de langue et ressources communes. |
| `cv.html` | `en/cv.html` | Métadonnées de langue et ressources communes. |
| `glossaire.html` | `en/glossary.html` | Métadonnées de langue et ressources communes. |
| `mentions-legales.html` | `en/legal-notice.html` | Métadonnées de langue et ressources communes. |
| `presentation-simple.html` | `en/plain-language.html` | Métadonnées de langue et ressources communes. |
| `publications.html` | `en/publications.html` | Métadonnées de langue et ressources communes. Les deux liens vers le texte intégral sur arXiv précisent le sujet de l’article dans leur nom accessible. |
| `recherche.html` | `en/research.html` | Métadonnées de langue et ressources communes. Le script partagé gère le dialogue natif des figures et le retour au déclencheur. |

## Ressources et contrôles du dépôt

| Fichier | Modification |
|---|---|
| `assets/css/styles.css` | Grille 2 × 2 sur écran large, affichage des profils, tableau défilant et prise en compte du menu Objet dans les états d’erreur. |
| `assets/css/academic-home.css` | Présentation des trois boutons de résolution. Le soulignement et la graisse identifient le choix actif. |
| `assets/js/granularity-demo.js` | Synchronisation de la résolution, des états pressés, de la description et de la réinitialisation. |
| `assets/js/site.js` | Présélection du motif, gestion des erreurs sur le menu et affichage du reçu après confirmation. Copie des biographies et des citations. Conservation d’identifiants uniques dans la modale. |
| `sitemap.xml` | Dates des pages dont le contenu a changé. Les confirmations et pages d’erreur portent la directive `noindex`. |
| `scripts/qa.py` | Vérification des paires de langues et de leurs canoniques, des pieds de page, du champ Objet et des destinations de confirmation. |
| `scripts/accessibility/academic-home.cjs` | Trois publications, navigation entre résolutions, état de chaque bouton et région d’annonce. |
| `scripts/accessibility/interaction.cjs` | Validation des champs, choix de l’objet et disponibilité du reçu après confirmation. |
| `scripts/accessibility/ux.cjs` | Parcours entreprises, choix du motif, copie des biographies et envois sans JavaScript avec reçu Formspree ou redirection vers le site, simulés dans les deux langues. |
| `scripts/accessibility/rgaa-documents.cjs` | En-têtes des tableaux d’accueil et usage des trois résolutions au clavier et au pointeur. |
| `scripts/accessibility/rgaa-structure.cjs` | Extension du contrôle de structure aux 34 pages. |
| `scripts/accessibility/rgaa-images-colours.cjs` | Contrôles visuels du formulaire avec son menu Objet. |
| `scripts/accessibility/form_rgaa.py` | Parcours des champs et prise en compte du groupe de boutons nommé. |
| `scripts/accessibility/rgaa-nvda.cjs` | Scénarios du nouveau sélecteur de résolution et du formulaire pour NVDA. |
| `scripts/accessibility/rgaa-voiceover.cjs` | Scénarios correspondants pour VoiceOver. |
| `scripts/accessibility/mobile/talkback.py` | Activation tactile des résolutions et saisie du motif pour TalkBack. |
| `README.md` | Inventaire actuel et fonctionnement de la confirmation selon la configuration Formspree. |
| `VALIDATION-REPORT.json` | Résultats du contrôle des références locales et de la structure. |
| `VALIDATION-REPORT.md` | Présent relevé de livraison. |

## Résultats et informations à compléter

- W3C Nu 26.10.12 (version du dépôt) et 26.11.28 ont vérifié les 34 fichiers HTML. Les deux versions ont renvoyé zéro erreur.
- Le contrôle du dépôt a vérifié 1 834 références locales, y compris les fragments, les liens entre langues et les ressources. Il a signalé zéro problème.
- Chromium et axe ont contrôlé les 34 pages à cinq largeurs, de 320 à 1 440 pixels CSS. Les vérifications de structure, de contraste et d’ordre du focus ont également parcouru les 34 pages. Le pictogramme du menu mobile a fait l’objet d’une mesure complémentaire, menu ouvert et fermé, en français et en anglais, avec cinq réglages de couleurs. Le contraste le plus faible mesuré était de 14,87 pour 1.
- Les contrôles Chromium couvrent notamment le parcours de l’accueil au formulaire, le choix manuel du motif sans JavaScript, les accordéons natifs, l’ouverture de la figure EEG, la fermeture par Échap, le retour du focus et les quatre biographies. Les tests d’envoi interceptent les requêtes dans le navigateur.
- ORCID, HAL, Google Scholar et LinkedIn attendent les URL personnelles. Les deux accueils et les deux parcours contiennent chacun quatre commentaires `<!-- TODO: renseigner URL -->`. Les liens DBLP, ERUA et ResearchGate reprennent les identifiants du dépôt.
- L’équipe pédagogique doit confirmer les dates exactes des stages, les jours d’alternance en M2 et les fenêtres de dépôt de l’année. Le stage de M1 est facultatif. Le stage de M2 dure au moins cinq mois. [Modalités à Paris 8](https://www.univ-paris8.fr/Stage-5614)
- Le formulaire utilise la page de confirmation standard de Formspree pour les envois sans JavaScript. Les essais interceptent les requêtes et vérifient le retour par le navigateur depuis un reçu simulé, les deux valeurs de `_next` et les pages de confirmation locales.
- Les critères RGAA 1.6 et 7.1 restent ouverts dans la déclaration provisoire. La validation complète avec les technologies d’assistance concernées est nécessaire avant de publier un nouveau taux.
