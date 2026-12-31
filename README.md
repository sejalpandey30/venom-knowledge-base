# Venom Knowledge Base

An interactive, evidence-oriented web application for exploring medically important venomous species, toxins, antivenoms, geographic coverage, and published references.

[![CI](https://github.com/sejalpandey30/venom-knowledge-base/actions/workflows/ci.yml/badge.svg)](https://github.com/sejalpandey30/venom-knowledge-base/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

## Purpose

Venom Knowledge Base gives researchers, clinicians, educators, students, and developers a consistent, searchable view of venom-related knowledge. It combines structured species profiles, toxin families, antivenom coverage, reference provenance, comparison tools, and interactive data visualizations.

**This project is a research and educational reference. It is not a substitute for professional medical advice, diagnosis, or treatment.**

## Dataset at a Glance

| Metric | Current coverage |
|---|---:|
| Venomous species | 60 |
| Venomous-taxon groups | 10 |
| Deduplicated references | 211 |
| Verified references | 189 |
| Secondary sources | 22 |

Reference verification details are maintained in [`data/references.json`](data/references.json), [`docs/reference-audit.md`](docs/reference-audit.md), and [`docs/reference-audit.json`](docs/reference-audit.json).

## Features

- Weighted species search with synonyms and safe highlighting
- Faceted filtering and keyboard-friendly profile navigation
- Evidence-linked species profiles with taxonomy, distribution, venom composition, toxicology, clinical findings, therapeutics, and genomic context
- Side-by-side comparison of two to four species
- Toxin-family and venom-type relationships
- Antivenom products, immunizing species, and regional coverage notes
- Searchable bibliography with citation verification and source type
- Interactive knowledge graph, geographic views, and publication library
- Markdown, JSON, CSV, and BibTeX export
- Hash-based routing for static hosting
- Zod-validated, source-controlled JSON data

## Application Views

| Route | View |
|---|---|
| `#/` | Collection overview and coverage summary |
| `#/explorer` | Searchable species explorer |
| `#/species/<slug>` | Complete species profile |
| `#/compare` | Side-by-side species comparison |
| `#/toxins` | Venom types and toxin families |
| `#/antivenoms` | Antivenom products and regional coverage |
| `#/sources` | Bibliography and reference audit |
| `#/publications` | Research publication library |
| `#/knowledge-graph` | Species, toxin, and reference relationships |
| `#/contribute` | Zod-validated species contribution studio |

## Technology

- React 19 and TypeScript
- React Router with hash routing
- Vite 6
- Zod for data schemas
- Recharts and D3 for charts and geographic views
- TopoJSON and World Atlas for map data
- Vitest and Testing Library
- TypeScript and Python data-automation utilities

The application is fully static after build. It does not require a database or application server.

## Getting Started

### Prerequisites

- Node.js 22
- npm 10 or compatible
- Python 3 only for reference-verification utilities

### Install and Run

```bash
git clone https://github.com/sejalpandey30/venom-knowledge-base.git
cd venom-knowledge-base
npm ci
npm run validate
npm run build:index
npm run dev
```

Open `http://localhost:5173`.

### Production Build

```bash
npm run build
npm run preview
```

The build regenerates the compiled dataset, performs strict TypeScript checking, and creates the deployable static bundle in `dist/`.

## Available Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Vite development server |
| `npm run validate` | Validate JSON schemas and cross-record references |
| `npm run build:index` | Compile source data and regenerate the completeness report |
| `npm run verify:refs` | Audit references against supported providers |
| `npm run verify:refs -- --apply` | Apply reference verification results |
| `npm run add:species` | Launch the interactive species JSON scaffold |
| `npm run test` | Run the Vitest suite once |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run typecheck` | Run strict TypeScript checking |
| `npm run lint` | Run ESLint |
| `npm run build` | Rebuild data, typecheck, and create `dist/` |
| `npm run preview` | Preview the production build |

## Repository Structure

```text
data/
  species/                 Source species JSON, grouped by taxon
  species/_template.json   Starting template for a species
  references.json          Deduplicated bibliography
  toxin-families.json      Toxin family definitions
  venom-types.json         Venom-type definitions
  venom-groups.json        Taxon and clinical group metadata
  antivenoms.json          Antivenom records
  regions.json             Canonical geographic regions

src/
  App.tsx                  Application routes
  components/              Reusable interface components
  pages/                   Top-level application views
  lib/                     Search, exports, graphs, and data access
  schemas/                 Zod schemas and shared types
  data/generated/          Generated compiled dataset

scripts/
  validate-data.ts         Schema and referential-integrity validation
  build-index.ts           Dataset compiler and completeness report
  verify-references.py     Citation verification utility
  add-species.ts           Interactive JSON scaffold

docs/
  data-schema.md           Schema and expansion guide
  completeness-report.md   Generated completeness matrix
  reference-audit.md       Human-readable reference audit

tests/                     Vitest unit and regression tests
public/                    Favicons, manifest, and static assets
```

## Data and Reference Workflow

Source records use stable IDs and linked foreign keys. A species profile can reference toxin families, venom types, regions, antivenoms, and literature records by ID. Validation and build scripts resolve these relationships into the compiled application dataset.

Before updating or adding evidence:

1. Preserve stable IDs for existing entities.
2. Keep profiles factual and concise.
3. Link claims to the relevant reference IDs.
4. Prefer primary literature or authoritative databases.
5. Mark uncertainty rather than presenting gaps as confirmed facts.
6. Run validation, tests, and a production build.

Species completeness is based on taxonomy, distribution, composition findings, quantified findings, clinical detail, genomic information, antivenom status, and reference verification. The rubric is documented in [`docs/data-schema.md`](docs/data-schema.md).

## Adding or Updating a Species

```bash
npm run add:species
npm run verify:refs -- --apply
npm run validate
npm run build:index
npm run test
npm run build
```

For manual edits, copy `data/species/_template.json`, place the record in the appropriate directory under `data/species/<taxon>/`, and update references in `data/references.json`. Detailed field definitions are in [`docs/data-schema.md`](docs/data-schema.md).

## Quality Checks

The CI workflow runs on pushes and pull requests to `main` or `master`:

```bash
npm ci
npm run validate
npm run typecheck
npm run test
npm run build
```

The full local pre-delivery check is:

```bash
npm run validate
npm run test
npm run typecheck
npm run lint
npm run build
```

## Deployment

The contents of `dist/` can be deployed to any static host. Configure the host to serve `index.html` for application routes, while preserving hash-route URLs such as `#/species/naja-naja`.

Common deployment checks:

- Confirm that public assets and generated dataset files are included.
- Verify that deep links and browser refreshes work.
- Confirm HTTPS and caching headers.
- Review third-party references and external links.

No environment variables or secrets are required for the normal static build.

## Contributing

Please review [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md) before participating. Contributions may cover species records, references, taxonomic metadata, geographic coverage, antivenom mappings, accessibility, visualizations, validation, tests, or documentation.

Before opening a pull request:

- Create or update focused tests for behavior changes.
- Keep scientific claims linked to reliable sources.
- Run the relevant local quality checks.
- Provide a concise summary and the source or data issue motivating content changes.

## Medical Disclaimer

Venom Knowledge Base is not medical advice and must not replace urgent professional diagnosis or treatment.

Suspected envenoming is a medical emergency. Seek immediate local emergency care and an appropriate poison-center or antivenom specialist. Verify critical clinical details against primary literature and current local treatment guidance.

## Security

Do not include secrets, credentials, private patient data, or sensitive clinical records in issues or source files. If you discover a security issue, report it privately to the repository owner rather than opening a public issue.

## License

Licensed under the [MIT License](LICENSE).
