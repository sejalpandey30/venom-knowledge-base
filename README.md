# Venom Knowledge Base

Venom Knowledge Base is an interactive, research-oriented web application for exploring medically important venomous species and the data that describes them. It combines structured species profiles, toxin science, antivenom coverage, geographic distribution, references, and comparison tools in one searchable dashboard.

The application is designed for researchers, clinicians, educators, students, and developers who need a consistent, extensible view of venom-related knowledge. The underlying repository is source-controlled and Zod-validated, while the interface provides human-friendly discovery and export workflows.

## Table of Contents

- [What the Application Provides](#what-the-application-provides)
- [Dataset at a Glance](#dataset-at-a-glance)
- [Application Views](#application-views)
- [How the System Works](#how-the-system-works)
- [Technology Stack](#technology-stack)
- [Getting Started](#getting-started)
- [Available Commands](#available-commands)
- [Repository Structure](#repository-structure)
- [Data and Reference Workflow](#data-and-reference-workflow)
- [Design and Theme](#design-and-theme)
- [Adding or Updating a Species](#adding-or-updating-a-species)
- [Testing and Quality Checks](#testing-and-quality-checks)
- [Contributing](#contributing)
- [Medical Disclaimer](#medical-disclaimer)

## What the Application Provides

- **A structured multi-taxon atlas** covering medically important snakes, spiders, scorpions, cone snails, jellyfish, cephalopods, lizards, amphibians, hymenopterans, and venomous fish.
- **A high-context species explorer** with weighted search, synonym expansion, safe text highlighting, faceted filters, keyboard navigation, and direct profile links.
- **Evidence-linked profiles** containing taxonomy, geographic distribution, natural history, venom composition, quantified findings, toxicology, clinical effects, treatment information, genome context, and external database links.
- **Comparative analysis** for two to four species through side-by-side matrices.
- **Mechanistic reference views** that connect toxin families and venom types to their associated species.
- **Antivenom information** for products and immunizing species, with regional coverage-gap alerts.
- **A searchable source library** showing citation metadata, citation type, verification state, and provenance.
- **Data curation tools** for validating profiles, adding species, auditing references, and monitoring data completeness.
- **Export support** for Markdown, JSON, and BibTeX representations of species profiles.

## Dataset at a Glance

The current source dataset contains:

- **60 medically important venomous species**
- **10 venomous-taxon groups**
- **211 deduplicated references**
- **189 verified references and 22 secondary sources**

Reference verification status and source-level details are maintained in [data/references.json](data/references.json), [docs/reference-audit.md](docs/reference-audit.md), and [docs/reference-audit.json](docs/reference-audit.json). Generated dataset coverage and completeness totals are recorded in [docs/completeness-report.md](docs/completeness-report.md).

## Application Views

| View | Purpose |
|---|---|
| **Overview** | Displays collection totals, geographic distribution, toxin-family and antivenom summaries, venom syndromes, therapeutics, protein trends, curation priorities, and taxon coverage. |
| **Explorer** | Searches and filters the full species collection, supports deep links to profiles, and uses keyboard shortcuts for fast navigation. |
| **Species Detail** | Presents a complete evidence-linked species profile, including distribution, field guide, composition, toxicology, clinical information, therapeutics, genomic highlights, and exports. |
| **Compare** | Compares two to four species side by side across taxonomy, distribution, venom characteristics, clinical findings, and antivenom status. |
| **Toxins** | Explains venom types and toxin families and identifies species associated with them. |
| **Antivenoms** | Lists antivenom products, immunizing species, and known regional neutralization gaps. |
| **Sources** | Provides a searchable bibliography with verification and citation-type filters. |
| **Publications** | Groups and displays research publication information available in the application dataset. |
| **Knowledge Graph** | Visualizes relationships between species, toxins, venom types, and other knowledge-base entities. |
| **Add Species** | Offers an in-browser, live Zod-validated workflow for preparing a new species JSON record. |

Routes are hash-based, making the built application suitable for static hosting. Examples include `/#/explorer`, `/#/species/<slug>`, `/#/compare`, and `/#/knowledge-graph`.

## How the System Works

The application follows a source-first data pipeline:

1. Contributor-maintained JSON records describe species and shared lookup data under `data/`.
2. Zod schemas in `src/schemas/index.ts` enforce field types and record structure.
3. `scripts/validate-data.ts` checks schema validity, foreign keys, duplicate IDs, and cross-record references.
4. `scripts/build-index.ts` compiles the source JSON into `src/data/generated/dataset.json`.
5. The build process calculates per-species completeness scores and regenerates `docs/completeness-report.md`.
6. React consumes the compiled dataset without a runtime database or application server.
7. The Vite production build emits a static bundle in `dist/`.

This separation keeps scientific data reviewable as ordinary files while giving the web interface a fast, consistent, fully typed dataset.

## Technology Stack

| Area | Technology |
|---|---|
| Frontend | React 19, TypeScript |
| Routing | React Router with hash routing |
| Build and development | Vite |
| Data validation | Zod |
| UI system | Astryx design system |
| Charts and maps | Recharts, D3 Geo, TopoJSON, World Atlas |
| Testing | Vitest, Testing Library |
| Data tooling | TypeScript / TSX and Python reference utilities |

## Getting Started

### Prerequisites

- A supported Node.js and npm installation
- Python 3 only if you use the reference-verification utility

### Install and Run Locally

```bash
npm install
npm run validate
npm run build:index
npm run dev
```

Open the local URL printed by Vite. The development server normally uses `http://localhost:5173`.

### Production Build

```bash
npm run build
npm run preview
```

`npm run build` rebuilds the generated dataset, performs strict TypeScript checking, and creates the deployable static bundle in `dist/`.

## Available Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Vite development server. |
| `npm run validate` | Validate JSON records and cross-references with Zod. |
| `npm run build:index` | Compile source data and regenerate the completeness report. |
| `npm run verify:refs` | Audit references against PubMed, Europe PMC, Crossref, and direct HTTP responses. |
| `npm run verify:refs -- --apply` | Apply verification results back to `data/references.json`. |
| `npm run add:species` | Launch the interactive species JSON scaffold. |
| `npm run test` | Run the Vitest test suite once. |
| `npm run test:watch` | Run Vitest in watch mode. |
| `npm run typecheck` | Run strict TypeScript checking without a production build. |
| `npm run lint` | Run ESLint across the project. |
| `npm run build` | Rebuild data, typecheck, and produce `dist/`. |
| `npm run preview` | Preview the production build locally. |

## Repository Structure

```text
data/
  species/<taxon>/             Species profile JSON records
  species/_template.json       Starting template for a species record
  references.json              Deduplicated bibliography and verification state
  toxin-families.json          Toxin families, aliases, mechanisms, and effects
  venom-types.json             Venom-type definitions and clinical hallmarks
  venom-groups.json            Taxonomic and clinical group metadata
  antivenoms.json              Antivenom products and immunizing species
  regions.json                 Canonical regions and geographic coordinates

src/
  App.tsx                      Hash-based application routes
  components/                  Reusable dashboard, map, export, and profile components
  pages/                       Top-level application views
  lib/                         Dataset access, search, exports, graphs, and motion helpers
  schemas/                     Zod schemas and shared TypeScript types
  data/generated/dataset.json  Generated compiled application dataset
  theme.ts                     Source definition for the Astryx theme
  styles/index.css             Application layout and custom presentation styles

scripts/
  validate-data.ts             Schema and referential-integrity validation
  build-index.ts               Dataset compiler and completeness-report generator
  verify-references.py         Citation and source-link verification
  add-species.ts               Interactive JSON scaffold

docs/
  data-schema.md               Data expansion and contribution guide
  completeness-report.md       Generated species completeness matrix
  reference-audit.md           Human-readable reference audit
  reference-audit.json         Machine-readable reference audit

tests/                         Vitest unit and validation tests
public/                        Favicons, manifest, and static assets
```

## Data and Reference Workflow

Source records use stable IDs and linked foreign keys. For example, a species profile can reference toxin families, venom types, regions, antivenom records, and literature records by ID. The build and validation tools resolve these relationships into the generated dataset.

When updating or adding evidence:

1. Preserve stable IDs for existing entities.
2. Keep species profile fields factual and concise.
3. Attach claims to the relevant reference IDs instead of relying on untracked prose.
4. Prefer primary literature or authoritative databases where available.
5. Mark uncertain or incomplete fields rather than presenting gaps as confirmed facts.
6. Run validation and reference checks before submitting a change.

Species completeness is calculated from taxonomy, distribution, composition findings, quantified findings, clinical detail, genomic information, antivenom status, and reference verification. The 100-point rubric is documented in [docs/data-schema.md](docs/data-schema.md).

## Design and Theme

The interface uses a custom **Venom Lab Console** theme built on Astryx. It provides obsidian and daylight-lab color modes, Space Grotesk headings, Inter interface copy, and JetBrains Mono labels and citations.

Theme and brand assets are connected as follows:

- `src/theme.ts` defines the Astryx theme source.
- `src/theme.css` and `src/venom-atlas.js` are generated committed artifacts.
- `src/styles/index.css` defines application layout, motion tokens, reveal behavior, and lab-console components.
- `src/components/BrandMark.tsx` defines the shared pit-viper brand geometry.
- `public/favicon.svg` and the generated PNG/ICO assets use the same visual identity.

After editing `src/theme.ts`, rebuild the generated theme artifacts:

```bash
npx --yes --legacy-peer-deps @astryxdesign/cli@0.7.0 theme build src/theme.ts --out src/theme.css
```

## Adding or Updating a Species

The recommended workflow is:

```bash
npm run add:species
npm run verify:refs -- --apply
npm run validate
npm run build:index
npm run test
npm run build
```

For manual edits, copy `data/species/_template.json`, place the completed record in the appropriate directory under `data/species/<taxon>/`, and update references in `data/references.json`.

Detailed field definitions and expansion rules are in [docs/data-schema.md](docs/data-schema.md). The in-browser studio is available at `/#/contribute`.

## Testing and Quality Checks

Before submitting a change:

```bash
npm run validate
npm run test
npm run typecheck
npm run lint
npm run build
```

The validation suite checks record structure and relationships, while Vitest covers application behavior and data-related regressions. A successful production build also confirms that the generated dataset can be consumed by the strict TypeScript application.

## Contributing

Contributions are welcome in these areas:

- Correcting or expanding species records
- Adding primary and secondary references
- Improving toxin, venom-type, or antivenom mappings
- Fixing geographic or taxonomic metadata
- Improving search, accessibility, comparison, and data-visualization experiences
- Writing or extending validation and test coverage
- Improving documentation and scientific provenance

Before opening a pull request, run the relevant validation commands and include a concise summary of scientific or behavioral changes. For content corrections, identify the source or data issue that motivated the update.

## Medical Disclaimer

This project is for research and educational reference only. It is **not medical advice** and must not replace urgent professional diagnosis or treatment.

Venom summaries are paraphrased from cited literature and should be verified against primary sources. Any suspected envenoming is a medical emergency requiring immediate local emergency care and an appropriate poison or antivenom specialist.
