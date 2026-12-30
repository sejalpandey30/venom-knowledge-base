import { describe, expect, it } from 'vitest';
import { expandQueryTerms, splitHighlightParts } from '@/lib/search';
import { speciesListToCsv, speciesToBibTeX, speciesToMarkdown } from '@/lib/export';
import { DATASET } from '@/lib/dataset';
import { PUBLICATIONS } from '@/lib/publications';
import { validateAll } from '../scripts/validate-data';

describe('search & highlighting utilities', () => {
  it('expands toxin and common-name synonyms', () => {
    expect(expandQueryTerms('three-finger')).toContain('3ftx');
    expect(expandQueryTerms('phospholipase')).toContain('pla2');
    expect(expandQueryTerms('rattlesnake')).toContain('crotalus');
    expect(expandQueryTerms('cone snail')).toContain('conotoxin');
  });

  it('highlights matches safely without breaking HTML special characters', () => {
    const parts = splitHighlightParts('A < B & C > D PLA2 test', ['pla2', 'amp']);
    expect(parts.some((p) => p.match && p.text === 'PLA2')).toBe(true);
    expect(parts.map((p) => p.text).join('')).toBe('A < B & C > D PLA2 test');
  });
});

describe('dataset integrity & export', () => {
  it('passes full schema and foreign-key validation with zero errors', () => {
    const { issues, speciesCount, refCount } = validateAll();
    const errors = issues.filter((i) => i.level === 'error');
    expect(errors).toEqual([]);
    expect(speciesCount).toBeGreaterThanOrEqual(60);
    expect(refCount).toBeGreaterThanOrEqual(160);
  }, 20000);

  it('spans 10 venomous taxon groups and includes therapeutics, toxicology & attribution metadata', () => {
    const groups = new Set(DATASET.species.map((s) => s.venomGroup));
    expect(groups.size).toBeGreaterThanOrEqual(10);
    expect(groups.has('snake')).toBe(true);
    expect(groups.has('spider')).toBe(true);
    expect(groups.has('scorpion')).toBe(true);
    expect(groups.has('cone_snail')).toBe(true);
    expect(groups.has('jellyfish')).toBe(true);
    expect(groups.has('cephalopod')).toBe(true);
    expect(groups.has('lizard')).toBe(true);
    expect(groups.has('hymenoptera')).toBe(true);
    expect(groups.has('amphibian')).toBe(true);
    expect(groups.has('fish')).toBe(true);

    const gila = DATASET.species.find((s) => s.id === 'h_suspectum');
    expect(gila?.therapeutics.some((t) => t.name.toLowerCase().includes('exenatide'))).toBe(true);

    const naja = DATASET.species.find((s) => s.id === 'naja_naja');
    expect(naja?.fieldGuide?.fangType).toContain('Proteroglyph');
    expect(naja?.wikipediaUrl).toContain('wikipedia.org');
    expect(naja?.toxicology?.ld50.length).toBeGreaterThan(0);

    const stonefish = DATASET.species.find((s) => s.id === 's_verrucosa');
    expect(stonefish?.venomGroup).toBe('fish');

    const frog = DATASET.species.find((s) => s.id === 'p_terribilis');
    expect(frog?.venomGroup).toBe('amphibian');
  });

  it('exports valid CSV for species filtering', () => {
    const csv = speciesListToCsv(DATASET.species.slice(0, 3));
    expect(csv.split('\n')[0]).toContain('scientificName');
    expect(csv.split('\n').length).toBeGreaterThanOrEqual(4);
  });

  it('does not expose missing publication titles as catalog values', () => {
    const placeholderTitles = PUBLICATIONS.papers.filter((paper) =>
      /\b(title missing|missing in source data)\b/i.test(paper.title)
    );
    expect(placeholderTitles).toEqual([]);
  });

  it('has accurate genome citation for Ophiophagus hannah (Vonk et al. 2013, not S3)', () => {
    const kingCobra = DATASET.species.find((s) => s.id === 'o_hannah');
    expect(kingCobra).toBeDefined();
    expect(kingCobra?.genome?.refIds).toContain('pmid_24297900');
    expect(kingCobra?.genome?.refIds).not.toContain('scielo_ohannah_jvatitd');
  });

  it('links imported natural-history PDFs to their exact secondary-source revisions', () => {
    const importedProfiles = DATASET.species.filter((s) => s.sourcePdf);
    expect(importedProfiles.length).toBeGreaterThanOrEqual(21);

    for (const species of importedProfiles) {
      const sourceRefId = species.paperRefs.find((paper) => paper.refId.startsWith('source_pdf_'))?.refId;
      expect(sourceRefId).toBeDefined();
      const sourceRef = DATASET.references[sourceRefId!];
      expect(sourceRef?.type).toBe('encyclopedia');
      expect(sourceRef?.verification.status).toBe('secondary');
      expect(sourceRef?.canonicalUrl).toMatch(/wikipedia\.org\/w\/index\.php\?.*oldid=\d+/);
      expect(sourceRef?.originalUrls).toHaveLength(1);
    }

    expect(DATASET.species.find((s) => s.id === 'c_atrox')?.fieldGuide?.maxLength).toContain('2.13 m');
    expect(DATASET.species.find((s) => s.id === 'e_ocellatus')?.fieldGuide?.maxLength).toContain('0.65 m');
  });

  it('exports valid Markdown and BibTeX with inline citation labels', () => {
    const naja = DATASET.species.find((s) => s.id === 'naja_naja')!;
    const md = speciesToMarkdown(naja, DATASET.references);
    expect(md).toContain('# *Naja naja*');
    expect(md).toContain('[S3]');
    expect(md.toLowerCase()).toContain('not medical advice');
    expect(md).not.toContain('<i>');
    expect(md).not.toContain('et al..');

    const bib = speciesToBibTeX(naja, DATASET.references);
    expect(bib).toContain('@article{pmid_31907489');
  });
});
