# Venom Knowledge Base

An extensible, reference-tracked multi-taxon dashboard showcasing medically important venomous species, toxin families, venom types, geographic distribution, genomic highlights, and antivenom coverage gaps.

## Highlights

- **60 medically important venomous species** across 10 taxonomic groups in a modular, Zod-validated JSON repository (snakes, spiders, scorpions, cone snails, jellyfish, cephalopods, venomous lizards, amphibians, hymenoptera, and venomous fish).
- **211 deduplicated references** (**189 verified**, **22 secondary**) audited for source provenance and link status. See [docs/reference-audit.md](docs/reference-audit.md).
- **Multi-taxon & multi-venom ready**: Folder layout, schemas, and toxin families support `snakes`, `spiders`, `scorpions`, `cone-snails`, `jellyfish`, `cephalopods`, `lizards`, `amphibians`, `hymenoptera`, and `fish`.
- **Full dashboard suite** (redesigned as a lab-console interface on the Astryx design system):
  - **Overview**: collection ledger, interactive `d3-geo` world map, toxin-family & antivenom charts, venom syndrome bars, therapeutics spotlight, UniProt venom-protein chart, curation priority queue, and clickable taxa roadmap.
  - **Explorer**: Fast weighted search with synonym expansion, safe text highlighting, multi-facet filters (group, family, region, venom type, antivenom status, toxin chips), keyboard shortcuts (`/`, `Esc`), and deep-linked profiles.
  - **Species Detail**: Distribution map, natural-history field guide, composition table + quantified charts, toxicology & lethality metrics, clinical picture, venom-derived therapeutics, accurate per-claim citations (fixing the prototype's hardcoded genome `S3` bug), external DB links, and **Markdown / JSON / BibTeX** export.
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
src/                       # React 19 + TypeScript + Astryx design system app
  theme.ts                 # Custom Astryx theme (built to theme.css + venom-atlas.js)
  styles/index.css         # Product layout styles on Astryx tokens
tests/                     # Vitest tests
```

## Design System & Theme

The interface is built on the [Astryx](https://github.com/facebook/astryx) design system (`@astryxdesign/core@0.7.0`) with a custom "Venom Lab Console" theme in `src/theme.ts`: an obsidian dark mode with acid-lime data accents and a clean daylight-lab light mode, Space Grotesk for headings, Inter for UI copy, and JetBrains Mono for identifiers, labels, and citations. The shell is a sticky console sidebar on desktop with a compact top bar and pill nav on mobile; content sits in rounded bento panels, and the overview opens with a fluorescent specimen scan generated for the theme.

**Brand mark & favicon.** The logo is a top-down pit-viper head (slit eyes, forked tongue) on an obsidian tile, defined once as geometry in `src/components/BrandMark.tsx` and mirrored in `public/favicon.svg`. The raster icon set (`favicon.ico`, `favicon-16/32.png`, `apple-touch-icon.png`, `icon-192/512.png`, `icon-maskable-512.png`) and `public/site.webmanifest` are generated from the same SVG; regenerate them together if the mark changes.

**Motion system.** Timings live in `src/styles/index.css` as `--atlas-ease` (expo-out) and `--atlas-motion-fast/base/slow`. Route changes fade the page wrapper; `useScrollReveal` (`src/lib/reveal.ts`) arms `[data-reveal]` targets for a staggered rise-and-fade and keeps watching for lazily loaded route content, skipping itself entirely for `prefers-reduced-motion`. Ledger stats count up (`atlas.tsx`), proportional rules draw in once revealed, the hero specimen scan sweeps a scanning beam over a slowly drifting plate, and the sidebar theme toggle, nav indicator, and buttons share the same easing tokens.

The theme is compiled ahead of time. After editing `src/theme.ts`, rebuild the committed artifacts:

```bash
npx --yes --legacy-peer-deps @astryxdesign/cli@0.7.0 theme build src/theme.ts --out src/theme.css
```

This regenerates `src/theme.css`, `src/venom-atlas.js`, and their declarations. Fonts are loaded in `index.html`.

## Medical Disclaimer

For research and educational reference only — **not medical advice**. Summaries are paraphrased from cited literature and should be verified against primary sources. Any envenoming is a medical emergency requiring urgent professional care.
