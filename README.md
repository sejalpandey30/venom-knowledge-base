# Venom Knowledge Base

An extensible, reference-tracked multi-taxon dashboard showcasing medically important venomous species, toxin families, venom types, geographic distribution, genomic highlights, and antivenom coverage gaps.

## Highlights

- **60 medically important venomous species** across 10 taxonomic groups in a modular, Zod-validated JSON repository.
- **211 deduplicated references** (**189 verified**, **22 secondary**) audited for source provenance and link status. See [docs/reference-audit.md](docs/reference-audit.md).
- **Multi-taxon & multi-venom ready**: Folder layout, schemas, and toxin families support `snakes`, `spiders`, `scorpions`, `cone-snails`, `jellyfish`, `cephalopods`, `lizards`, `amphibians`, `hymenoptera`, and `fish`.
- **Full dashboard suite**:
  - **Overview**: KPIs, interactive `d3-geo` world map, toxin-family & antivenom charts, venom syndrome bars, curation priority queue, and taxa roadmap.
  - **Explorer**: Fast weighted search with synonym expansion, safe text highlighting, multi-facet filters (group, family, region, venom type, antivenom status, toxin chips), keyboard shortcuts (`/`, `Esc`), and deep-linked profiles.
  - **Species Detail**: Distribution map, composition table + quantified charts, accurate per-claim citations (fixing the prototype's hardcoded genome `S3` bug), external DB links, and **Markdown / BibTeX** export.
  - **Compare**: Side-by-side matrix for 2–4 species.
  - **Toxins & Venom Types**: Mechanistic encyclopedia linked to expressing species.
  - **Antivenoms**: Product catalog + regional neutralization gap alerts.
  - **Sources**: Searchable reference library with citation-type and verification-status filters.
  - **Add Species Studio**: Live Zod-validated JSON builder for expanding the dataset.

## Quick Start

```bash
npm install
npm run validate      # Check all JSON schemas and cross-references
npm run build:index   # Compile src/data/generated/dataset.json & completeness report
npm run dev           # Start Vite dev server
```

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start local development server |
| `npm run validate` | Validate all species, lookup tables, and foreign keys with Zod |
| `npm run build:index` | Generate compiled dataset + `docs/completeness-report.md` |
| `npm run verify:refs` | Audit references via PubMed, Europe PMC, Crossref & HTTP (add `-- --apply` to update `references.json`) |
| `npm run add:species` | Interactive CLI scaffold for adding a new species JSON file |
| `npm run test` | Run Vitest unit & validation test suite |
| `npm run typecheck` | Run TypeScript strict type checking |
| `npm run build` | Rebuild index, typecheck, and build production bundle to `dist/` |

## Repository Layout

```text
data/
  species/<group>/*.json   # Per-species structured profiles (+ _template.json)
  references.json          # Deduplicated, verified bibliography
  toxin-families.json      # Toxin mechanisms & aliases
  venom-types.json         # Clinical/mechanistic venom categories
  venom-groups.json        # Multi-taxon group definitions
  antivenoms.json          # Antivenom products & immunizing species
  regions.json             # Canonical regions mapped to ISO codes & centroids
scripts/
  verify-references.py     # Automated API citation verifier
  validate-data.ts         # Schema + foreign-key auditor
  build-index.ts           # Dataset compiler + completeness report generator
  add-species.ts           # CLI species scaffolder
docs/
  reference-audit.md       # Full citation audit report
  completeness-report.md   # Auto-generated species coverage matrix
  data-schema.md           # Contributor expansion guide
src/                       # React 19 + TypeScript + Tailwind CSS v4 app
tests/                     # Vitest tests
```

## Medical Disclaimer

For research and educational reference only — **not medical advice**. Summaries are paraphrased from cited literature and should be verified against primary sources. Any envenoming is a medical emergency requiring urgent professional care.
