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

Sans JavaScript, Formspree affiche sa page de confirmation standard. Le bouton Retour du navigateur ramène à la page Contact. Avec JavaScript, le formulaire annonce le résultat sur place et propose un lien vers la confirmation dans la langue du formulaire après un envoi réussi.

Les formulaires transmettent `_language` et `_next`. Les destinations préparées sont `/merci.html` et `/en/thank-you.html`. Une redirection native vers le site nécessite une configuration côté Formspree. [Configurer une redirection](https://help.formspree.io/articles/form-and-project-settings/thank-you-redirect) · [Redirections conditionnelles](https://help.formspree.io/articles/advanced-features/form-rules)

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

Chaque figure dispose de libellés localisés, d’une légende avec source, d’une description HTML complète et d’un lien vers le SVG à sa taille native. La figure 5 présente le projet décrit par Anis Rojbi sur l’apprentissage par transfert et la détection de la fatigue chez les personnes âgées. Le modèle reste à évaluer, et la plateforme est une application envisagée. Aucun graphique EEG n’est attribué à ce document, qui n’en contient pas.

## Ergonomie et mise en valeur des recherches

Voir le [rapport du 15 novembre 2026](audit/ux-2026-11-15/README.md) pour les constats, changements, sources scientifiques, captures avant/après et limites des vérifications. Les filtres utilisent les attributs `data-year` et `data-topics` des publications ; la référence visible dans `data-citation` est le texte proposé à la copie. Les liens `data-figure-open` restent des liens directs utilisables sans JavaScript.

### Rejouer les contrôles de publication

Après une modification des feuilles de style ou des scripts, exécuter `python3 scripts/asset_versions.py` puis `python3 scripts/qa.py`. Le premier synchronise les URL des ressources sur les pages françaises et anglaises à partir du contenu des fichiers. Le second signale une version périmée sans la modifier.

Depuis la racine du dépôt, avec Node 22 et Python 3, exécuter les commandes suivantes.

```sh
(cd scripts/accessibility && npm ci --ignore-scripts && npx playwright install chromium)
node scripts/accessibility/ux.cjs
node scripts/accessibility/interaction.cjs
```

Le parcours sans JavaScript utilise deux tabulations depuis le message puis la touche Entrée. Les réponses 422, 200 et 303 sont produites dans le navigateur. Les assertions portent sur le POST, son contenu, les retours arrière et la destination finale. Elles ne prouvent ni la réception d’un courriel ni la configuration d’une redirection chez le prestataire.

Pour comparer les 34 pages HTML et les quatre PDF publiés au code du déploiement, exécuter `BASE_URL=https://anisrojbi.fr node scripts/accessibility/ux.cjs` depuis la révision publiée. Les résultats se trouvent dans `test-output/ux-results.json`.

### Vérifier les CV et les biographies

Les textes des CV et des biographies proviennent du contenu principal des pages HTML correspondantes. Après une modification, régénérer les documents avec `scripts/build_profile_documents.py` et relire chaque page avant le remplacement dans `assets/docs`.

Exécuter `python3 scripts/check_profile_documents.py` avec Python 3, lxml et les outils Poppler `pdftotext` et `pdftohtml`. Ce contrôle local compare le texte alphanumérique normalisé et les destinations des liens de chaque document, y compris les liens de retour vers le site. Il ignore la ponctuation, la disposition et la répétition d’un même lien. Vérifier séparément les titres, le balisage, l’ordre de lecture et les liens en contexte.
