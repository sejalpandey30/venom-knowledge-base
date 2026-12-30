import { DATASET } from '@/lib/dataset';

export interface VenomGraphNode {
  id: string;
  type: string;
  label: string;
  [key: string]: string | number | undefined;
}

export interface VenomGraphEdge {
  source: string;
  target: string;
  type: string;
  review_status: string;
  outcome?: string;
  evidence_type?: string;
  evidence?: string;
  confidence?: number;
  population?: string;
  basis?: string;
  percent_min?: string;
  percent_max?: string;
}

export interface VenomGraphData {
  meta: { version: string; generated: string };
  nodes: VenomGraphNode[];
  edges: VenomGraphEdge[];
}

const slugId = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function buildVenomGraphData(): VenomGraphData {
  const nodes: VenomGraphNode[] = [];
  const edges: VenomGraphEdge[] = [];
  const speciesIds = new Map(DATASET.species.map((species) => [species.id, `sp-${species.slug}`]));
  const familyIds = new Map(DATASET.toxinFamilies.map((family) => [family.id, `fam-${slugId(family.id)}`]));
  const antivenomIds = new Map(DATASET.antivenoms.map((antivenom) => [antivenom.id, `av-${slugId(antivenom.id)}`]));
  const regionIds = new Map(DATASET.regions.map((region) => [region.label, `loc-${slugId(region.id)}`]));
  const venomTypeIds = new Map(DATASET.venomTypes.map((venomType) => [venomType.id, `vt-${slugId(venomType.id)}`]));
  const venomGroupIds = new Map(
    DATASET.venomGroups.map((group) => [group.id, `tax-group-${slugId(group.id)}`])
  );
  const referenceIds = new Map<string, string>();
  const taxonIds = new Map<string, string>();

  const addEdge = (
    source: string | undefined,
    target: string | undefined,
    type: string,
    details: Omit<VenomGraphEdge, 'source' | 'target' | 'type' | 'review_status'> = {}
  ) => {
    if (!source || !target) return;
    edges.push({ source, target, type, review_status: 'curated', ...details });
  };

  const ensurePublication = (refId: string): string | undefined => {
    const reference = DATASET.references[refId];
    if (!reference) return undefined;
    const existing = referenceIds.get(refId);
    if (existing) return existing;

    const publicationNodeId = `pub-${slugId(refId)}`;
    referenceIds.set(refId, publicationNodeId);
    nodes.push({
      id: publicationNodeId,
      type: 'Publication',
      label: reference.title,
      year: reference.year,
      url: reference.canonicalUrl,
      reference_type: reference.type,
      verification_status: reference.verification.status,
      last_verified: reference.verification.lastVerified,
      verification_source: reference.verification.source,
    });
    return publicationNodeId;
  };

  const addSupportingReferences = (
    source: string,
    refIds: string[],
    evidenceType: string,
    evidence?: string
  ) => {
    refIds.forEach((refId) => {
      addEdge(source, ensurePublication(refId), 'SUPPORTED_BY', {
        evidence_type: evidenceType,
        evidence,
      });
    });
  };

  DATASET.toxinFamilies.forEach((family) => {
    nodes.push({
      id: familyIds.get(family.id)!,
      type: 'GeneFamily',
      label: family.name,
      kind: family.category,
      typical_mass_kda: family.typicalMassKda,
      venom_groups: family.venomGroups.join(', '),
    });
  });

  DATASET.venomTypes.forEach((venomType) => {
    nodes.push({
      id: venomTypeIds.get(venomType.id)!,
      type: 'VenomType',
      label: venomType.label,
      kind: venomType.id,
    });
  });

  DATASET.venomGroups.forEach((group) => {
    nodes.push({
      id: venomGroupIds.get(group.id)!,
      type: 'Taxon',
      label: group.pluralLabel,
      rank: 'venom_group',
      kind: 'venom group',
    });
  });

  DATASET.regions.forEach((region) => {
    nodes.push({
      id: regionIds.get(region.label)!,
      type: 'Location',
      label: region.label,
      level: region.type === 'country' ? 'country' : region.type,
    });
  });

  DATASET.species.forEach((species) => {
    const speciesNodeId = speciesIds.get(species.id)!;
    const taxonNodeId =
      taxonIds.get(species.taxonomy.family) ?? `tax-${slugId(species.taxonomy.family)}`;
    if (!taxonIds.has(species.taxonomy.family)) {
      nodes.push({
        id: taxonNodeId,
        type: 'Taxon',
        label: species.taxonomy.family,
        rank: 'family',
        kind: 'taxonomic family',
      });
    }
    taxonIds.set(species.taxonomy.family, taxonNodeId);

    nodes.push({
      id: speciesNodeId,
      type: 'Species',
      label: species.scientificName,
      scientific_name: species.scientificName,
      common_name: species.commonNames[0],
      rank: 'species',
      family: species.taxonomy.family,
      taxon_group:
        DATASET.venomGroups.find((group) => group.id === species.venomGroup)?.pluralLabel ??
        species.venomGroup,
    });
    addEdge(speciesNodeId, taxonNodeId, 'CLASSIFIED_IN');
    addEdge(speciesNodeId, venomGroupIds.get(species.venomGroup), 'GROUPED_AS', {
      evidence_type: 'curated species record',
      evidence: 'Venom group recorded in the species profile.',
    });

    species.toxinFamilyIds.forEach((familyId) => {
      addEdge(speciesNodeId, familyIds.get(familyId), 'EXPRESSES_FAMILY', {
        evidence_type: 'curated species record',
        evidence: 'Toxin family association recorded in the species profile.',
      });
    });

    species.primaryVenomTypes.forEach((venomTypeId) => {
      addEdge(speciesNodeId, venomTypeIds.get(venomTypeId), 'HAS_VENOM_TYPE', {
        evidence_type: 'curated species record',
        evidence: 'Primary venom type recorded in the species profile.',
      });
    });

    species.notableToxins.forEach((toxin) => {
      const toxinNodeId = `toxin-${slugId(toxin)}`;
      if (!nodes.some((node) => node.id === toxinNodeId)) {
        nodes.push({ id: toxinNodeId, type: 'Toxin', label: toxin, kind: 'notable toxin' });
      }
      addEdge(speciesNodeId, toxinNodeId, 'PRODUCES', {
        evidence_type: 'curated species record',
        evidence: 'Listed as a notable toxin in the species profile.',
      });
    });

    species.regions.forEach((label) => {
      addEdge(speciesNodeId, regionIds.get(label), 'FOUND_IN', {
        evidence_type: 'curated species record',
        evidence: 'Distribution region recorded in the species profile.',
      });
    });

    species.paperRefs.forEach(({ refId }) => {
      addEdge(speciesNodeId, ensurePublication(refId), 'MENTIONS', {
        evidence_type: 'species profile citation',
        evidence: 'Citation attached to the species profile.',
      });
    });
    addSupportingReferences(
      speciesNodeId,
      species.distribution.refIds,
      'distribution citation',
      'Source cited for the recorded distribution statement.'
    );
    if (species.genome) {
      addSupportingReferences(
        speciesNodeId,
        species.genome.refIds,
        'genome citation',
        'Source cited for the recorded genome statement.'
      );
    }
    if (species.clinical) {
      addSupportingReferences(
        speciesNodeId,
        species.clinical.refIds,
        'clinical citation',
        'Source cited for the recorded clinical summary.'
      );
    }

    species.composition.forEach((finding, index) => {
      const profileId = `profile-${species.slug}-finding-${index + 1}`;
      nodes.push({
        id: profileId,
        type: 'VenomProfile',
        label: `${species.scientificName} — ${finding.population}`,
        population: finding.population,
      });
      addEdge(speciesNodeId, profileId, 'HAS_PROFILE');
      finding.refIds.forEach((refId) => {
        addEdge(profileId, ensurePublication(refId), 'SUPPORTED_BY', {
          evidence_type: 'composition citation',
        });
      });
    });

    const quantifiedGroups = new Map<
      string,
      (typeof species.quantified)[number][]
    >();
    species.quantified.forEach((finding) => {
      const key = `${finding.population}\u0000${finding.refId}`;
      const group = quantifiedGroups.get(key) ?? [];
      group.push(finding);
      quantifiedGroups.set(key, group);
    });

    [...quantifiedGroups.values()].forEach((findings, index) => {
      const first = findings[0];
      const profileId = `profile-${species.slug}-quantified-${index + 1}`;
      nodes.push({
        id: profileId,
        type: 'VenomProfile',
        label: `${species.scientificName} — ${first.population}`,
        population: first.population,
      });
      addEdge(speciesNodeId, profileId, 'HAS_PROFILE');
      addEdge(profileId, ensurePublication(first.refId), 'SUPPORTED_BY', {
        evidence_type: 'quantified composition citation',
      });

      findings.forEach((finding) => {
        const familyId = familyIds.get(finding.toxinFamilyId);
        const min = finding.minPct ?? finding.percentage;
        const max = finding.maxPct ?? finding.percentage;
        addEdge(profileId, familyId, 'CONTAINS', {
          population: finding.population,
          basis: finding.note ? `${finding.basis}: ${finding.note}` : finding.basis,
          percent_min: min === undefined ? undefined : String(min),
          percent_max: max === undefined ? undefined : String(max),
          evidence_type: 'quantified species record',
        });
      });
    });
  });

  DATASET.antivenoms.forEach((antivenom) => {
    const antivenomNodeId = antivenomIds.get(antivenom.id)!;
    nodes.push({
      id: antivenomNodeId,
      type: 'Antivenom',
      label: antivenom.name,
      origin: antivenom.country,
      kind: antivenom.antibodyFormat,
    });

    antivenom.immunizingSpeciesIds.forEach((speciesId) => {
      addEdge(antivenomNodeId, speciesIds.get(speciesId), 'IMMUNIZED_WITH', {
        evidence_type: 'antivenom record',
        evidence: 'Immunizing species listed in the antivenom record.',
      });
    });

    antivenom.regionsServed.forEach((region) => {
      addEdge(antivenomNodeId, regionIds.get(region), 'SERVED_IN', {
        evidence_type: 'antivenom record',
        evidence: 'Region listed in the antivenom record.',
      });
    });

    antivenom.refIds?.forEach((refId) => {
      addEdge(antivenomNodeId, ensurePublication(refId), 'SUPPORTED_BY', {
        evidence_type: 'antivenom citation',
      });
    });
  });

  DATASET.species.forEach((species) => {
    const speciesNodeId = speciesIds.get(species.id)!;
    species.antivenom.coveredByIds.forEach((antivenomId) => {
      addEdge(antivenomIds.get(antivenomId), speciesNodeId, 'COVERS', {
        evidence_type: 'species antivenom coverage record',
        evidence: `Listed as an antivenom for ${species.scientificName} in the species profile.`,
      });
    });

    species.antivenom.notes.forEach((note) => {
      addSupportingReferences(
        speciesNodeId,
        note.refIds,
        `antivenom ${note.evidenceType} citation`,
        note.text
      );

      note.antivenomIds.forEach((antivenomId) => {
        const antivenomNodeId = antivenomIds.get(antivenomId);
        const edgeDetails = {
          evidence_type: note.evidenceType,
          evidence: note.text,
        };
        if (note.evidenceType === 'gap') {
          addEdge(antivenomNodeId, speciesNodeId, 'GAP_FOR', edgeDetails);
        } else if (
          note.evidenceType === 'efficacy' ||
          note.evidenceType === 'cross_neutralization'
        ) {
          addEdge(antivenomNodeId, speciesNodeId, 'TESTED_AGAINST', edgeDetails);
        }

        if (antivenomNodeId) {
          addSupportingReferences(
            antivenomNodeId,
            note.refIds,
            `species-specific ${note.evidenceType} citation`,
            note.text
          );
        }
      });
    });
  });

  return {
    meta: { version: 'dataset-derived', generated: DATASET.generatedAt },
    nodes,
    edges,
  };
}
