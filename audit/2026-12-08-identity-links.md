# Profils et identifiants scientifiques — 8 décembre 2026

## Ajouts publiables

Les 30 pages indexables utilisaient déjà le même objet `Person`, identifié par
`https://anisrojbi.fr/#anis-rojbi`, avec des liens vers ERUA, les contributions
ResearchGate et la bibliographie DBLP.

Trois notices personnelles supplémentaires ont été vérifiées et ajoutées à
`sameAs` sur ces 30 pages :

- [Fiche personnelle Paris 8 — ICH](https://dept-ich.univ-paris8.fr/departement/equipe/3165dccf-dab5-4c80-a349-345356a1b100) : Anis ROJBI, directeur du département, maître de conférences, section 61 du CNU.
- [Personne Theses.fr](https://theses.fr/090179536) : Anis Rojbi, auteur de la thèse soutenue à Paris 6 en 2004 sous la direction de Georges Alquié.
- [Notice IdRef](https://www.idref.fr/090179536) : même auteur, même thèse et rattachement au laboratoire CHArt.

`givenName`, `familyName` et des identifiants `PropertyValue` (DBLP `152/8945`,
IdRef et personne Theses.fr `090179536`) complètent l'objet `Person`.
Les biographies et les pages Parcours/Profile françaises et anglaises donnent
également accès à ces notices par des liens visibles.

La notice de la thèse `https://theses.fr/2004PA066491` décrit un document : elle
reste distincte de la notice de personne utilisée dans `sameAs`.
La page ResearchGate existante est une liste de contributions attribuées à l'auteur,
pas une preuve qu'il a revendiqué un compte personnel.

## Validation

- 34 pages et 1 854 références locales contrôlées par `scripts/qa.py` : aucune anomalie.
- Six URL `sameAs` cohérentes dans les 30 objets `Person`.
- Aucune modification des titres, dates, types, auteurs ou DOI des notices bibliographiques.
- Aucun identifiant ORCID, idHAL, Google Scholar, LinkedIn ou Wikidata ajouté sans profil correspondant vérifié et publié.

## Références de modélisation

- [Schema.org — sameAs](https://schema.org/sameAs)
- [Schema.org — Person](https://schema.org/Person)
- [Schema.org — identifier](https://schema.org/identifier)

Ces relations documentent l'identité de la personne. Elles ne constituent ni un
score de référencement, ni une garantie de citation par un moteur ou un assistant IA.

## Complément — 8 décembre 2026

La [fiche Wikidata d'Anis Rojbi](https://www.wikidata.org/wiki/Q142410665)
est publiée. Cette mise à jour ajoute son URL aux 30 objets `Person`, qui
comportent désormais sept liens `sameAs`, ainsi qu'un identifiant `PropertyValue`
Wikidata de valeur `Q142410665`. Les quatre pages Biographie et Parcours/Profile
françaises et anglaises donnent également accès à cette fiche par un lien visible.

Les six autres liens et les identifiants existants sont inchangés. Le bilan
initial ci-dessus est conservé comme historique de la première mise à jour.
