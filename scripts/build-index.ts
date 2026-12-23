import fs from 'node:fs';
import path from 'node:path';
import {
  SpeciesRecordSchema,
  type Antivenom,
  type CompiledSpecies,
  type CompletenessBreakdown,
  type KnowledgeBaseDataset,
  type Reference,
  type Region,
  type SpeciesRecord,
  type ToxinFamily,
  type VenomGroupMeta,
  type VenomType,
} from '../src/schemas/index.ts';

const ROOT = path.resolve(import.meta.dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
const OUT_FILE = path.join(ROOT, 'src', 'data', 'generated', 'dataset.json');
const REPORT_MD = path.join(ROOT, 'docs', 'completeness-report.md');

function readJson<T>(filePath: string): T {
  return JSON.parse(fs.readFileSync(filePath, 'utf-8')) as T;
}

function collectSpeciesFiles(dir: string): string[] {
  const results: string[] = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectSpeciesFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.json') && !entry.name.startsWith('_')) {
      results.push(full);
    }
  }
  return results.sort();
}

function computeCompleteness(
  s: SpeciesRecord,
  refs: Record<string, Reference>
): { completeness: CompletenessBreakdown; verifiedRefCount: number; totalRefCount: number } {
  const totalRefCount = s.paperRefs.length;
  const verifiedRefCount = s.paperRefs.filter((p) => {
    const st = refs[p.refId]?.verification.status;
    return st === 'verified' || st === 'secondary';
  }).length;

  const taxonomy = Boolean(s.taxonomy.family && s.taxonomy.genus && s.taxonomy.ncbiTaxId);
  const distribution = Boolean(s.distribution.text && s.distribution.refIds.length > 0);
  const composition = s.composition.length >= 2;
  const quantifiedProteome = s.quantified.length > 0;
  const clinical = Boolean(s.clinical && !s.clinical.needsDetail && s.clinical.symptoms.length >= 2);
  const genome = Boolean(s.genome && s.genome.text.length > 0);
  const antivenom = s.antivenom.notes.length > 0 && s.antivenom.hasEffectiveAntivenom !== 'unknown';
  const verifiedRefs = totalRefCount > 0 && verifiedRefCount / totalRefCount >= 0.75;

  // Weighted rubric summing to 100
  const weights: Array<[boolean, number]> = [
    [taxonomy, 15],
    [distribution, 10],
    [composition, 15],
    [quantifiedProteome, 15],
    [clinical, 15],
    [genome, 10],
    [antivenom, 10],
    [verifiedRefs, 10],
  ];
  const points = weights.reduce((acc, [ok, w]) => acc + (ok ? w : 0), 0);
  const maxPoints = weights.reduce((acc, [, w]) => acc + w, 0);

  return {
    completeness: {
      taxonomy,
      distribution,
      composition,
      quantifiedProteome,
      clinical,
      genome,
      antivenom,
      verifiedRefs,
      score: Math.round((points / maxPoints) * 100),
      maxPoints,
      points,
    },
    verifiedRefCount,
    totalRefCount,
  };
}

function buildDataset(): void {
  const venomGroups = readJson<VenomGroupMeta[]>(path.join(DATA_DIR, 'venom-groups.json'));
  const venomTypes = readJson<VenomType[]>(path.join(DATA_DIR, 'venom-types.json'));
  const toxinFamilies = readJson<ToxinFamily[]>(path.join(DATA_DIR, 'toxin-families.json'));
  const regions = readJson<Region[]>(path.join(DATA_DIR, 'regions.json'));
  const antivenoms = readJson<Antivenom[]>(path.join(DATA_DIR, 'antivenoms.json'));
  const references = readJson<Record<string, Reference>>(path.join(DATA_DIR, 'references.json'));

  const regionByLabel = new Map(regions.map((r) => [r.label.toLowerCase(), r.id]));

  const speciesFiles = collectSpeciesFiles(path.join(DATA_DIR, 'species'));
  const compiledSpecies: CompiledSpecies[] = speciesFiles.map((file) => {
    const raw = SpeciesRecordSchema.parse(readJson<unknown>(file));
    const { completeness, verifiedRefCount, totalRefCount } = computeCompleteness(raw, references);
    const regionIds = raw.regions
      .map((label) => regionByLabel.get(label.toLowerCase()))
      .filter((id): id is string => Boolean(id));
    return {
      ...raw,
      completeness,
      verifiedRefCount,
      totalRefCount,
      regionIds,
    };
  });

  compiledSpecies.sort((a, b) => a.scientificName.localeCompare(b.scientificName));

  const activeGroups = new Set(compiledSpecies.map((s) => s.venomGroup));
  const activeFamilies = new Set(compiledSpecies.map((s) => s.taxonomy.family));
  const activeRegions = new Set(compiledSpecies.flatMap((s) => s.regions));
  const refList = Object.values(references);
  const verifiedRefTotal = refList.filter(
    (r) => r.verification.status === 'verified' || r.verification.status === 'secondary'
  ).length;
  const avgCompleteness = compiledSpecies.length
    ? Math.round(compiledSpecies.reduce((sum, s) => sum + s.completeness.score, 0) / compiledSpecies.length)
    : 0;

  const dataset: KnowledgeBaseDataset = {
    generatedAt: new Date().toISOString(),
    stats: {
      speciesCount: compiledSpecies.length,
      venomGroupCount: activeGroups.size,
      familyCount: activeFamilies.size,
      regionCount: activeRegions.size,
      toxinFamilyCount: toxinFamilies.length,
      venomTypeCount: venomTypes.length,
      antivenomCount: antivenoms.length,
      referenceCount: refList.length,
      verifiedReferenceCount: verifiedRefTotal,
      avgCompleteness,
    },
    venomGroups,
    venomTypes,
    toxinFamilies,
    regions,
    antivenoms,
    references,
    species: compiledSpecies,
  };

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(dataset, null, 2) + '\n', 'utf-8');

  // Auto-generate completeness report
  const check = (b: boolean) => (b ? '✓' : '—');
  const lines = [
    '# Species Data Completeness Report',
    '',
    `- **Generated**: ${dataset.generatedAt.slice(0, 10)}`,
    `- **Species count**: ${compiledSpecies.length}`,
    `- **Average completeness score**: ${avgCompleteness}%`,
    `- **Verified references**: ${verifiedRefTotal} / ${refList.length}`,
    '',
    '| Species | Group | Family | Score | Tax | Dist | Comp | Quant | Clin | Gen | AV | Refs |',
    '|---|---|---|---|---|---|---|---|---|---|---|---|',
    ...compiledSpecies.map((s) => {
      const c = s.completeness;
      return `| *${s.scientificName}* | ${s.venomGroup} | ${s.taxonomy.family} | **${c.score}%** | ${check(c.taxonomy)} | ${check(c.distribution)} | ${check(c.composition)} | ${check(c.quantifiedProteome)} | ${check(c.clinical)} | ${check(c.genome)} | ${check(c.antivenom)} | ${s.verifiedRefCount}/${s.totalRefCount} |`;
    }),
  ];
  fs.mkdirSync(path.dirname(REPORT_MD), { recursive: true });
  fs.writeFileSync(REPORT_MD, lines.join('\n') + '\n', 'utf-8');

  console.log(`Built ${OUT_FILE} (${compiledSpecies.length} species, ${refList.length} refs, avg completeness ${avgCompleteness}%).`);
}

buildDataset();
