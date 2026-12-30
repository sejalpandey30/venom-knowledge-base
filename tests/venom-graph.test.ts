import { describe, expect, it } from 'vitest';
import { DATASET } from '@/lib/dataset';
import { buildVenomGraphData } from '@/lib/venom-graph';

describe('buildVenomGraphData', () => {
  it('creates connected graph nodes for the existing knowledge base', () => {
    const graph = buildVenomGraphData();
    const nodeIds = new Set(graph.nodes.map((node) => node.id));

    expect(nodeIds.size).toBe(graph.nodes.length);
    expect(graph.nodes.filter((node) => node.type === 'Species')).toHaveLength(
      DATASET.species.length
    );
    expect(graph.nodes.filter((node) => node.type === 'Antivenom')).toHaveLength(
      DATASET.antivenoms.length
    );
    expect(graph.edges.length).toBeGreaterThan(0);
    expect(
      graph.edges.every((edge) => nodeIds.has(edge.source) && nodeIds.has(edge.target))
    ).toBe(true);
  });

  it('preserves profile evidence and antivenom coverage links', () => {
    const graph = buildVenomGraphData();

    expect(graph.edges.some((edge) => edge.type === 'CONTAINS')).toBe(
      DATASET.species.some((species) => species.quantified.length > 0)
    );
    expect(graph.edges.some((edge) => edge.type === 'SUPPORTED_BY')).toBe(true);
    expect(graph.edges.some((edge) => edge.type === 'COVERS')).toBe(
      DATASET.species.some((species) => species.antivenom.coveredByIds.length > 0)
    );
    expect(graph.edges.every((edge) => edge.review_status === 'curated')).toBe(true);
  });

  it('represents species classification and venom-type relationships explicitly', () => {
    const graph = buildVenomGraphData();
    const edgeCount = (type: string) => graph.edges.filter((edge) => edge.type === type).length;
    const expectedVenomTypeLinks = DATASET.species.reduce(
      (count, species) => count + species.primaryVenomTypes.length,
      0
    );

    expect(graph.nodes.filter((node) => node.type === 'VenomType')).toHaveLength(
      DATASET.venomTypes.length
    );
    expect(edgeCount('GROUPED_AS')).toBe(DATASET.species.length);
    expect(edgeCount('HAS_VENOM_TYPE')).toBe(expectedVenomTypeLinks);
    expect(edgeCount('SERVED_IN')).toBe(
      DATASET.antivenoms.reduce(
        (count, antivenom) => count + antivenom.regionsServed.length,
        0
      )
    );
    expect(edgeCount('IMMUNIZED_WITH')).toBe(
      DATASET.antivenoms.reduce(
        (count, antivenom) => count + antivenom.immunizingSpeciesIds.length,
        0
      )
    );
  });

  it('keeps coverage, testing, gaps, and citation verification distinct', () => {
    const graph = buildVenomGraphData();
    const edgeCount = (type: string) => graph.edges.filter((edge) => edge.type === type).length;
    const expectedCount = (evidenceType: string) =>
      DATASET.species.reduce(
        (count, species) =>
          count +
          species.antivenom.notes
            .filter((note) => note.evidenceType === evidenceType)
            .reduce((noteCount, note) => noteCount + note.antivenomIds.length, 0),
        0
      );
    const expectedCoverage = DATASET.species.reduce(
      (count, species) => count + species.antivenom.coveredByIds.length,
      0
    );

    expect(edgeCount('COVERS')).toBe(expectedCoverage);
    expect(edgeCount('TESTED_AGAINST')).toBe(
      expectedCount('efficacy') + expectedCount('cross_neutralization')
    );
    expect(edgeCount('GAP_FOR')).toBe(expectedCount('gap'));
    expect(
      graph.edges
        .filter((edge) => edge.type === 'TESTED_AGAINST')
        .every(
          (edge) =>
            edge.evidence_type === 'efficacy' ||
            edge.evidence_type === 'cross_neutralization'
        )
    ).toBe(true);

    const publications = graph.nodes.filter((node) => node.type === 'Publication');
    expect(publications.length).toBeGreaterThan(0);
    for (const publication of publications) {
      const source = Object.values(DATASET.references).find(
        (reference) => reference.canonicalUrl === publication.url
      );
      expect(source).toBeDefined();
      expect(publication.verification_status).toBe(source?.verification.status);
      expect(publication.last_verified).toBe(source?.verification.lastVerified);
      expect(publication.verification_source).toBe(source?.verification.source);
    }
  });
});
