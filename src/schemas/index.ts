import { z } from 'zod';

/**
 * Supported venomous taxonomic groups.
 * Adding a new group is as simple as appending here and adding metadata in data/venom-groups.json.
 */
export const VenomGroupIdSchema = z.enum([
  'snake',
  'spider',
  'scorpion',
  'cone_snail',
  'jellyfish',
  'cephalopod',
  'lizard',
  'amphibian',
  'hymenoptera',
  'fish',
  'other',
]);

export type VenomGroupId = z.infer<typeof VenomGroupIdSchema>;

export const ReferenceTypeSchema = z.enum([
  'journal_article',
  'review',
  'book_chapter',
  'database',
  'preprint',
  'news',
  'report',
  'encyclopedia',
]);

export type ReferenceType = z.infer<typeof ReferenceTypeSchema>;

export const VerificationStatusSchema = z.enum([
  'verified',
  'redirected',
  'needs_review',
  'broken',
  'secondary',
  'unverified',
]);

export type VerificationStatus = z.infer<typeof VerificationStatusSchema>;

export const ReferenceSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  authors: z.array(z.string()).default([]),
  journal: z.string().optional(),
  year: z.number().int().min(1800).max(2030).optional(),
  volume: z.string().optional(),
  issue: z.string().optional(),
  pages: z.string().optional(),
  pmid: z.string().regex(/^\d+$/).optional(),
  pmcid: z.string().regex(/^PMC\d+$/).optional(),
  doi: z.string().optional(),
  canonicalUrl: z.string().url(),
  originalUrls: z.array(z.string()).default([]),
  type: ReferenceTypeSchema.default('journal_article'),
  verification: z.object({
    status: VerificationStatusSchema.default('unverified'),
    lastVerified: z.string().optional(),
    resolvedUrl: z.string().optional(),
    httpStatus: z.number().int().optional(),
    source: z.string().optional(),
    notes: z.string().optional(),
  }),
});

export type Reference = z.infer<typeof ReferenceSchema>;

export const ToxinFamilySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  shortName: z.string().min(1),
  aliases: z.array(z.string()).default([]),
  category: z.enum(['enzymatic', 'non_enzymatic', 'peptide', 'small_molecule', 'other']),
  primaryEffects: z.array(z.string()).min(1),
  mechanism: z.string().min(1),
  typicalMassKda: z.string().optional(),
  venomGroups: z.array(VenomGroupIdSchema).default(['snake']),
  uniprotKeyword: z.string().optional(),
  venomZoneUrl: z.string().url().optional(),
});

export type ToxinFamily = z.infer<typeof ToxinFamilySchema>;

export const VenomTypeSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  shortLabel: z.string().min(1),
  colorToken: z.string().min(1),
  description: z.string().min(1),
  clinicalHallmarks: z.array(z.string()).min(1),
});

export type VenomType = z.infer<typeof VenomTypeSchema>;

export const AntivenomSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  manufacturer: z.string().min(1),
  country: z.string().min(1),
  regionsServed: z.array(z.string()).min(1),
  valence: z.enum(['monovalent', 'polyvalent', 'bivalent']),
  antibodyFormat: z.enum(['Fab', 'F(ab\')2', 'IgG', 'unknown']).default('unknown'),
  immunizingSpeciesIds: z.array(z.string()).default([]),
  notes: z.string().optional(),
  refIds: z.array(z.string()).default([]),
});

export type Antivenom = z.infer<typeof AntivenomSchema>;

export const RegionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  type: z.enum(['country', 'subregion', 'region', 'marine']),
  /** ISO 3166-1 numeric country codes used by world-atlas TopoJSON */
  isoNumericCodes: z.array(z.string()).default([]),
  /** Approximate centroid [lon, lat] for marker placement */
  centroid: z.tuple([z.number(), z.number()]).optional(),
});

export type Region = z.infer<typeof RegionSchema>;

export const VenomGroupMetaSchema = z.object({
  id: VenomGroupIdSchema,
  label: z.string().min(1),
  pluralLabel: z.string().min(1),
  folder: z.string().min(1),
  description: z.string().min(1),
  deliveryMechanism: z.string().min(1),
});

export type VenomGroupMeta = z.infer<typeof VenomGroupMetaSchema>;

export const CompositionFindingSchema = z.object({
  population: z.string().min(1),
  finding: z.string().min(1),
  refIds: z.array(z.string()).min(1),
});

export const QuantifiedToxinSchema = z.object({
  toxinFamilyId: z.string().min(1),
  population: z.string().min(1),
  percentage: z.number().min(0).max(100).optional(),
  minPct: z.number().min(0).max(100).optional(),
  maxPct: z.number().min(0).max(100).optional(),
  basis: z.enum(['proteome', 'transcriptome', 'unspecified']).default('proteome'),
  note: z.string().optional(),
  refId: z.string().min(1),
});

export const AntivenomNoteSchema = z.object({
  text: z.string().min(1),
  antivenomIds: z.array(z.string()).default([]),
  refIds: z.array(z.string()).default([]),
  evidenceType: z.enum(['efficacy', 'cross_neutralization', 'gap', 'production', 'general']).default('general'),
});

export const ExternalLinkSchema = z.object({
  label: z.string().min(1),
  source: z.enum(['VenomZone', 'UniProt', 'NCBI Taxonomy', 'WHO', 'RepBase', 'Other']),
  url: z.string().url(),
});

export const SourcePdfSchema = z.object({
  label: z.string().min(1),
  url: z.string().min(1),
});

export const TaxonomySchema = z.object({
  kingdom: z.string().default('Animalia'),
  phylum: z.string().default('Chordata'),
  class: z.string().default('Reptilia'),
  order: z.string().default('Squamata'),
  family: z.string().min(1),
  subfamily: z.string().optional(),
  genus: z.string().min(1),
  species: z.string().min(1),
  subspecies: z.array(z.string()).default([]),
  ncbiTaxId: z.number().int().positive().optional(),
  whoCategory: z.enum(['1', '2', 'not_listed', 'not_applicable']).default('not_applicable'),
});

export const Ld50EntrySchema = z.object({
  value: z.string().min(1),
  route: z.string().optional(),
  model: z.string().optional(),
  note: z.string().optional(),
  refIds: z.array(z.string()).default([]),
});

export const ToxicologySchema = z.object({
  ld50: z.array(Ld50EntrySchema).default([]),
  venomYield: z.string().optional(),
  estimatedHumanLethalDose: z.string().optional(),
  untreatedMortality: z.string().optional(),
});

export const SpeciesRecordSchema = z.object({
  id: z.string().regex(/^[a-z0-9_]+$/),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  scientificName: z.string().min(1),
  commonNames: z.array(z.string()).min(1),
  venomGroup: VenomGroupIdSchema,
  taxonomy: TaxonomySchema,
  regions: z.array(z.string()).min(1),
  primaryVenomTypes: z.array(z.string()).min(1),
  toxinFamilyIds: z.array(z.string()).min(1),
  summary: z.string().min(1),
  distribution: z.object({
    text: z.string().min(1),
    refIds: z.array(z.string()).default([]),
  }),
  composition: z.array(CompositionFindingSchema).min(1),
  quantified: z.array(QuantifiedToxinSchema).default([]),
  genome: z
    .object({
      text: z.string().min(1),
      assemblyStatus: z.enum(['chromosome', 'scaffold', 'draft', 'none']).optional(),
      refIds: z.array(z.string()).min(1),
    })
    .optional(),
  clinical: z
    .object({
      summary: z.string().min(1),
      symptoms: z.array(z.string()).default([]),
      bedsideFindings: z.string().optional(),
      onset: z.string().optional(),
      refIds: z.array(z.string()).default([]),
      needsDetail: z.boolean().default(false),
    })
    .optional(),
  fieldGuide: z
    .object({
      authority: z.string().optional(),
      fangType: z.string().optional(),
      medicalTier: z.string().optional(),
      habitat: z.string().optional(),
      activity: z.string().optional(),
      maxLength: z.string().optional(),
      lookAlikes: z.array(z.string()).default([]),
      iucnStatus: z.string().optional(),
    })
    .optional(),
  iucnStatus: z.string().optional(),
  wikipediaUrl: z.string().url().optional(),
  sourceAttribution: z.string().optional(),
  mapCoords: z.tuple([z.number(), z.number()]).optional(),
  toxicology: ToxicologySchema.optional(),
  antivenom: z.object({
    coveredByIds: z.array(z.string()).default([]),
    notes: z.array(AntivenomNoteSchema).default([]),
    hasEffectiveAntivenom: z.enum(['yes', 'partial', 'no', 'unknown']).default('unknown'),
  }),
  notableToxins: z.array(z.string()).default([]),
  therapeutics: z
    .array(
      z.object({
        name: z.string().min(1),
        sourceToxin: z.string().min(1),
        status: z.enum(['approved', 'clinical_trial', 'preclinical', 'research_tool']),
        indication: z.string().min(1),
        refIds: z.array(z.string()).default([]),
      })
    )
    .default([]),
  uniprotData: z
    .object({
      reviewedVenomProteins: z.number().int().nonnegative(),
      queryUrl: z.string().url(),
      checkedAt: z.string(),
    })
    .optional(),
  paperRefs: z
    .array(
      z.object({
        label: z.string().regex(/^S\d+$/),
        refId: z.string().min(1),
      })
    )
    .min(1),
  externalLinks: z.array(ExternalLinkSchema).default([]),
  sourcePdf: SourcePdfSchema.optional(),
  lastUpdated: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export type SpeciesRecord = z.infer<typeof SpeciesRecordSchema>;

export interface CompletenessBreakdown {
  taxonomy: boolean;
  distribution: boolean;
  composition: boolean;
  quantifiedProteome: boolean;
  clinical: boolean;
  genome: boolean;
  antivenom: boolean;
  verifiedRefs: boolean;
  score: number; // 0..100
  maxPoints: number;
  points: number;
}

export interface CompiledSpecies extends SpeciesRecord {
  completeness: CompletenessBreakdown;
  verifiedRefCount: number;
  totalRefCount: number;
  regionIds: string[];
}

export interface KnowledgeBaseDataset {
  generatedAt: string;
  stats: {
    speciesCount: number;
    venomGroupCount: number;
    familyCount: number;
    regionCount: number;
    toxinFamilyCount: number;
    venomTypeCount: number;
    antivenomCount: number;
    referenceCount: number;
    verifiedReferenceCount: number;
    avgCompleteness: number;
  };
  venomGroups: VenomGroupMeta[];
  venomTypes: VenomType[];
  toxinFamilies: ToxinFamily[];
  regions: Region[];
  antivenoms: Antivenom[];
  references: Record<string, Reference>;
  species: CompiledSpecies[];
}
