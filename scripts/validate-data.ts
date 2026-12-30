import fs from 'node:fs';
import path from 'node:path';
import {
  AntivenomSchema,
  RegionSchema,
  ReferenceSchema,
  SpeciesRecordSchema,
  ToxinFamilySchema,
  VenomGroupMetaSchema,
  VenomTypeSchema,
  type SpeciesRecord,
} from '../src/schemas/index.ts';

const ROOT = path.resolve(import.meta.dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');

export interface ValidationIssue {
  level: 'error' | 'warning';
  file: string;
  message: string;
}

function readJson(filePath: string): unknown {
  return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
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

export function validateAll(): { issues: ValidationIssue[]; speciesCount: number; refCount: number } {
  const issues: ValidationIssue[] = [];

  // 1. Validate lookup tables
  const venomGroups = new Set<string>();
  const rawGroups = readJson(path.join(DATA_DIR, 'venom-groups.json'));
  if (Array.isArray(rawGroups)) {
    rawGroups.forEach((g, idx) => {
      const parsed = VenomGroupMetaSchema.safeParse(g);
      if (!parsed.success) {
        issues.push({ level: 'error', file: `data/venom-groups.json[${idx}]`, message: parsed.error.message });
      } else {
        venomGroups.add(parsed.data.id);
      }
    });
  } else {
    issues.push({ level: 'error', file: 'data/venom-groups.json', message: 'Expected an array' });
  }

  const venomTypes = new Set<string>();
  const rawVenomTypes = readJson(path.join(DATA_DIR, 'venom-types.json'));
  if (Array.isArray(rawVenomTypes)) {
    rawVenomTypes.forEach((vt, idx) => {
      const parsed = VenomTypeSchema.safeParse(vt);
      if (!parsed.success) {
        issues.push({ level: 'error', file: `data/venom-types.json[${idx}]`, message: parsed.error.message });
      } else {
        venomTypes.add(parsed.data.id);
      }
    });
  }

  const toxinFamilies = new Set<string>();
  const rawToxins = readJson(path.join(DATA_DIR, 'toxin-families.json'));
  if (Array.isArray(rawToxins)) {
    rawToxins.forEach((t, idx) => {
      const parsed = ToxinFamilySchema.safeParse(t);
      if (!parsed.success) {
        issues.push({ level: 'error', file: `data/toxin-families.json[${idx}]`, message: parsed.error.message });
      } else {
        toxinFamilies.add(parsed.data.id);
      }
    });
  }

  const regions = new Set<string>();
  const rawRegions = readJson(path.join(DATA_DIR, 'regions.json'));
  if (Array.isArray(rawRegions)) {
    rawRegions.forEach((r, idx) => {
      const parsed = RegionSchema.safeParse(r);
      if (!parsed.success) {
        issues.push({ level: 'error', file: `data/regions.json[${idx}]`, message: parsed.error.message });
      } else {
        regions.add(parsed.data.label);
      }
    });
  }

  const refs = new Map<string, ReturnType<typeof ReferenceSchema.parse>>();
  const rawRefs = readJson(path.join(DATA_DIR, 'references.json')) as Record<string, unknown>;
  for (const [key, value] of Object.entries(rawRefs)) {
    const parsed = ReferenceSchema.safeParse(value);
    if (!parsed.success) {
      issues.push({ level: 'error', file: `data/references.json#${key}`, message: parsed.error.message });
    } else {
      if (parsed.data.id !== key) {
        issues.push({
          level: 'error',
          file: `data/references.json#${key}`,
          message: `Key "${key}" does not match ref.id "${parsed.data.id}"`,
        });
      }
      refs.set(key, parsed.data);
    }
  }

  const antivenoms = new Set<string>();
  const validAntivenoms: Array<ReturnType<typeof AntivenomSchema.parse>> = [];
  const rawAntivenoms = readJson(path.join(DATA_DIR, 'antivenoms.json'));
  if (Array.isArray(rawAntivenoms)) {
    rawAntivenoms.forEach((av, idx) => {
      const parsed = AntivenomSchema.safeParse(av);
      if (!parsed.success) {
        issues.push({ level: 'error', file: `data/antivenoms.json[${idx}]`, message: parsed.error.message });
      } else {
        antivenoms.add(parsed.data.id);
        validAntivenoms.push(parsed.data);
      }
    });
  }

  // 2. Validate species files & foreign keys
  const speciesFiles = collectSpeciesFiles(path.join(DATA_DIR, 'species'));
  const seenIds = new Set<string>();
  const seenSlugs = new Set<string>();
  const usedRefIds = new Set<string>();
  const validSpecies: SpeciesRecord[] = [];

  for (const file of speciesFiles) {
    const rel = path.relative(ROOT, file).replace(/\\/g, '/');
    const parsed = SpeciesRecordSchema.safeParse(readJson(file));
    if (!parsed.success) {
      issues.push({ level: 'error', file: rel, message: parsed.error.message });
      continue;
    }
    const s = parsed.data;
    validSpecies.push(s);

    if (seenIds.has(s.id)) issues.push({ level: 'error', file: rel, message: `Duplicate species id "${s.id}"` });
    seenIds.add(s.id);
    if (seenSlugs.has(s.slug)) issues.push({ level: 'error', file: rel, message: `Duplicate species slug "${s.slug}"` });
    seenSlugs.add(s.slug);

    if (!venomGroups.has(s.venomGroup)) {
      issues.push({ level: 'error', file: rel, message: `Unknown venomGroup "${s.venomGroup}"` });
    }
    for (const r of s.regions) {
      if (!regions.has(r)) issues.push({ level: 'warning', file: rel, message: `Region "${r}" not found in data/regions.json` });
    }
    for (const vt of s.primaryVenomTypes) {
      if (!venomTypes.has(vt)) issues.push({ level: 'error', file: rel, message: `Unknown venom type "${vt}"` });
    }
    for (const tf of s.toxinFamilyIds) {
      if (!toxinFamilies.has(tf)) issues.push({ level: 'error', file: rel, message: `Unknown toxin family "${tf}"` });
    }
    for (const av of s.antivenom.coveredByIds) {
      if (!antivenoms.has(av)) issues.push({ level: 'error', file: rel, message: `Unknown antivenom "${av}"` });
    }

    const paperRefSet = new Set(s.paperRefs.map((p) => p.refId));
    for (const p of s.paperRefs) {
      if (!refs.has(p.refId)) {
        issues.push({ level: 'error', file: rel, message: `paperRefs[${p.label}] references unknown refId "${p.refId}"` });
      } else {
        usedRefIds.add(p.refId);
      }
    }

    const checkRefList = (ctx: string, list: string[]) => {
      for (const id of list) {
        if (!refs.has(id)) {
          issues.push({ level: 'error', file: rel, message: `${ctx} references unknown refId "${id}"` });
        } else if (!paperRefSet.has(id)) {
          issues.push({ level: 'warning', file: rel, message: `${ctx} uses refId "${id}" not listed in paperRefs` });
        }
        usedRefIds.add(id);
      }
    };

    checkRefList('distribution', s.distribution.refIds);
    s.composition.forEach((c, i) => checkRefList(`composition[${i}]`, c.refIds));
    s.quantified.forEach((q, i) => {
      if (!toxinFamilies.has(q.toxinFamilyId)) {
        issues.push({ level: 'error', file: rel, message: `quantified[${i}] unknown toxinFamilyId "${q.toxinFamilyId}"` });
      }
      checkRefList(`quantified[${i}]`, [q.refId]);
    });
    if (s.genome) checkRefList('genome', s.genome.refIds);
    if (s.clinical) checkRefList('clinical', s.clinical.refIds);
    s.antivenom.notes.forEach((n, i) => {
      checkRefList(`antivenom.notes[${i}]`, n.refIds);
      for (const avId of n.antivenomIds) {
        if (!antivenoms.has(avId)) {
          issues.push({ level: 'error', file: rel, message: `antivenom.notes[${i}] unknown antivenomId "${avId}"` });
        }
      }
    });
  }

  const speciesIds = new Set(validSpecies.map((species) => species.id));
  for (const antivenom of validAntivenoms) {
    for (const speciesId of antivenom.immunizingSpeciesIds) {
      if (!speciesIds.has(speciesId)) {
        issues.push({
          level: 'error',
          file: `data/antivenoms.json#${antivenom.id}`,
          message: `immunizingSpeciesIds references unknown species "${speciesId}"`,
        });
      }
    }
    for (const refId of antivenom.refIds) {
      if (!refs.has(refId)) {
        issues.push({
          level: 'error',
          file: `data/antivenoms.json#${antivenom.id}`,
          message: `refIds references unknown refId "${refId}"`,
        });
      } else {
        usedRefIds.add(refId);
      }
    }
  }

  for (const refId of refs.keys()) {
    if (!usedRefIds.has(refId)) {
      issues.push({ level: 'warning', file: 'data/references.json', message: `Orphaned reference "${refId}" (unused by any species)` });
    }
  }

  // Warn on broken references
  for (const [id, ref] of refs.entries()) {
    if (ref.verification.status === 'broken') {
      issues.push({ level: 'warning', file: `data/references.json#${id}`, message: `Reference marked BROKEN: ${ref.verification.notes ?? ref.canonicalUrl}` });
    }
  }

  return { issues, speciesCount: validSpecies.length, refCount: refs.size };
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('validate-data.ts')) {
  const { issues, speciesCount, refCount } = validateAll();
  const errors = issues.filter((i) => i.level === 'error');
  const warnings = issues.filter((i) => i.level === 'warning');

  console.log(`Validated ${speciesCount} species and ${refCount} unique references.`);
  for (const issue of issues) {
    const tag = issue.level === 'error' ? 'ERROR' : 'WARN ';
    console.log(`  [${tag}] ${issue.file}: ${issue.message}`);
  }
  console.log(`\nSummary: ${errors.length} error(s), ${warnings.length} warning(s).`);
  if (errors.length > 0) process.exit(1);
}
