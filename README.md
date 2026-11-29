# Anis Rojbi — site académique

Site bilingue français / anglais : https://anisrojbi.fr/

## Publication
Site statique HTML/CSS/JavaScript. GitHub Pages : branche `main`, dossier racine. Aucune compilation nécessaire.

## Organisation
- 34 pages HTML, soit 17 paires français/anglais. La page `404.html` sert également les adresses introuvables sur GitHub Pages.
- `assets/css/styles.css` : système graphique unique, responsive, contrastes, focus et préférences de lecture, partagé par les deux langues.
- `assets/js/site.js` : fermeture du menu mobile, gestion du clavier et du focus, préférences locales de lecture, filtres bibliographiques, copie de références, agrandissement des figures et soumission progressive du formulaire de contact.
- `assets/img/` : portraits et logos ; `assets/figures/` : schémas scientifiques FR/EN et aperçus de figures publiées, avec sources et crédits ; `assets/docs/` : quatre documents PDF.

## Contact
Les pages `contact.html` et `en/contact.html` utilisent Formspree en HTTPS pour transmettre les messages. L’adresse électronique destinataire n’est pas publiée dans le code. Les formulaires conservent des labels visibles, les champs obligatoires natifs, un champ honeypot anti-spam sans CAPTCHA et un message d’état accessible. Le motif du contact est un menu natif. Le paramètre facultatif `motif` le présélectionne. Sans JavaScript, le visiteur peut le choisir avant l’envoi en POST.

Les formulaires transmettent `_language` et `_next`. Les destinations demandées sont `/merci.html` et `/en/thank-you.html`. Pour les formulaires à identifiant, le retour personnalisé dépend également des [réglages de redirection de Formspree](https://help.formspree.io/articles/form-and-project-settings/thank-you-redirect). Si les deux langues partagent une destination dans le tableau de bord, les [règles conditionnelles de Formspree](https://help.formspree.io/articles/advanced-features/form-rules) permettent de distinguer les retours lorsque le forfait les inclut. Avec JavaScript, le formulaire annonce le résultat sur place et propose le reçu dans la langue de la page après confirmation de l’envoi.

## Vérification
Exécuter `python scripts/qa.py` (Python standard, sans dépendance), puis ouvrir le site avec `python -m http.server 8000`.
Le script contrôle notamment les références locales, la structure des pages et la configuration des formulaires Formspree. Les vérifications automatiques ne constituent pas un audit complet de conformité RGAA.

Les fichiers `netlify.toml`, `_headers` et `configure_site.py` issus de l’archive sont conservés pour une éventuelle migration. Ils ne sont pas utilisés par GitHub Pages.

## Audit d’accessibilité

Le [bilan du 23 novembre 2026 portant sur 29 pages](accessibilite.html) donne le nombre de critères RGAA validés et le périmètre des téléchargements. Les [résultats par page](audit/rgaa-2026-11/grille.csv) servent de référence au contrôle du pourcentage affiché en français et en anglais.

Voir [le rapport technique](audit/RAPPORT-ACCESSIBILITE.md), les résultats JSON et la matrice RGAA dans `audit/`. Ces documents ne constituent pas une certification. Les résultats bruts antérieurs sont conservés comme historique de leur révision ; le rapport précise leur date et leur périmètre. Le workflow axe/Playwright parcourt toutes les pages à 320, 390, 768, 1 280 et 1 440 pixels CSS. Un second job vérifie les zooms natifs de Chromium à 200 % et 400 % et la lecture des champs de contact par Orca en français et en anglais. Les quatre PDF disposent de versions HTML intégrales accessibles depuis leurs liens de téléchargement.

## Figures du séminaire ICH

Les figures de `recherche.html` et `en/research.html` sont des adaptations vectorielles de `ICH_Seminar_Anis8BIS.pptx`, fourni par Anis Rojbi. La correspondance précise figure/diapositive et les choix de traduction figurent dans [assets/figures/README.md](assets/figures/README.md). `python scripts/research_figures.py` régénère les dix SVG.

Les figures 2 et 8 de l’article EEG disposent d’agrandissements hébergés sur le site. Les liens vers l’éditeur et les crédits accompagnent leurs descriptions.

Chaque figure dispose de libellés localisés, d’une légende avec source, d’une description HTML complète et d’un lien vers le SVG à sa taille native. La figure de fatigue est une synthèse du texte de la diapositive 4, et non une figure expérimentale présente dans le diaporama. Aucun graphique EEG n’est attribué à ce document, qui n’en contient pas.

## Ergonomie et mise en valeur des recherches

Voir le [rapport du 15 novembre 2026](audit/ux-2026-11-15/README.md) pour les constats, changements, sources scientifiques, captures avant/après et limites des vérifications. Les filtres utilisent les attributs `data-year` et `data-topics` des publications ; la référence visible dans `data-citation` est le texte proposé à la copie. Les liens `data-figure-open` restent des liens directs utilisables sans JavaScript.
