# Data Schema & Expansion Guide

This repository uses a **multi-taxon JSON architecture** validated with **Zod** (`src/schemas/index.ts`).

## Adding a New Species (Any Venomous Taxon)

1. Choose or add the taxon folder under `data/species/`:
   - `snakes/`, `spiders/`, `scorpions/`, `cone-snails/`, `jellyfish/`, `cephalopods/`, `lizards/`, `amphibians/`, `hymenoptera/`
2. Run the interactive scaffold:
   ```bash
   npm run add:species
   ```
   Or copy `data/species/_template.json`, or use the in-app **Add Species** studio (`/#/contribute`).
3. Add any new cited papers to `data/references.json` (keyed by a unique ID such as `pmid_12345678` or `author_year_journal`).
   Supported reference types include journal articles, reviews, book chapters, databases, preprints, news, reports, and encyclopedias. Encyclopedia entries are secondary sources; use a fixed revision URL when citing an imported snapshot.
4. Verify new references against PubMed E-utilities, Europe PMC, and Crossref:
   ```bash
   npm run verify:refs -- --apply
   ```
5. Validate foreign keys, schema, and completeness:
   ```bash
   npm run validate
   ```
6. Rebuild the compiled index and run tests:
   ```bash
   npm run build && npm run test
   ```

## Adding a New Venom Type or Toxin Family

- **Venom type**: append an object to `data/venom-types.json` (`id`, `label`, `shortLabel`, `colorToken`, `description`, `clinicalHallmarks`).
- **Toxin family**: append an object to `data/toxin-families.json` (`id`, `name`, `shortName`, `aliases`, `category`, `primaryEffects`, `mechanism`, `venomGroups`).
- **Venom group** (e.g., `centipede`): add the enum ID in `VenomGroupIdSchema` (`src/schemas/index.ts`) and metadata in `data/venom-groups.json`.

## Completeness Score Rubric (100 points)

Computed automatically by `scripts/build-index.ts`:
- Taxonomy with NCBI TaxID (15)
- Distribution with citation (10)
- ≥ 2 composition findings (15)
- Quantified proteome/transcriptome shares (15)
- Detailed clinical summary + ≥ 2 symptoms (15)
- Genome & gene-family summary (10)
- Antivenom efficacy status + notes (10)
- ≥ 75% verified citations (10)
