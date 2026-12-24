import rawPublications from '@/data/publications.json';
import rawSpeciesProfiles from '@/data/species-profiles.json';
import type { CompiledSpecies } from '@/schemas';

export type PublicationSpeciesTag = {
  common: string;
  scientific: string;
  rank: 'species' | 'genus' | 'family' | 'group';
  inferred: boolean;
};

export type Publication = {
  id: number | string;
  title: string;
  authors: string;
  venue: string;
  type: 'Research article' | 'Review' | 'Book chapter' | 'Editorial' | 'Referenced paper';
  taxa: string[];
  themes: string[];
  species: PublicationSpeciesTag[];
  year: number | null;
  url: string | null;
  cover: boolean;
  press: boolean;
  issues: string[];
  collection: 'Lab publications' | 'Referenced literature';
  pmid: string | null;
  type_inferred: boolean;
};

export type PublicationTaxon = {
  taxon: string;
  paper_count: number;
  species_groups: Array<{
    common_name: string;
    scientific_name: string;
    rank: 'species' | 'genus' | 'family' | 'group' | 'general';
    paper_count: number;
    paper_ids: Array<number | string>;
  }>;
  general_paper_ids: Array<number | string>;
};

export type PublicationsData = {
  meta: {
    total_papers: number;
    collections?: Record<string, number>;
    article_classes: string[];
    notes: string[];
  };
  taxon_hierarchy: PublicationTaxon[];
  papers: Publication[];
};

export const PUBLICATIONS = rawPublications as PublicationsData;
export const PUBLICATION_PAPERS = PUBLICATIONS.papers;

export type SpeciesProfile = {
  id: string;
  common_name: string;
  scientific_name: string;
  taxon_group: string;
  taxonomy: Record<string, string | undefined>;
  iucn_status: string | null;
  summary: string | null;
  distribution: string | null;
  venom_facts: string[];
  related_papers: {
    direct_ids: Array<number | string>;
    related_ids: Array<number | string>;
  } | null;
  source_file: string;
  source_pages: number;
  attribution_note: string;
  needs_review: string[];
};

export const SPECIES_PROFILES = rawSpeciesProfiles as unknown as {
  meta: Record<string, unknown>;
  species: SpeciesProfile[];
};

export function getTaxonPaperCount(taxon: string): number {
  return PUBLICATIONS.taxon_hierarchy.find((entry) => entry.taxon === taxon)?.paper_count ?? 0;
}

export function getActivePublications(): Publication[] {
  return PUBLICATION_PAPERS.filter((paper) => !paper.taxa.includes('Not venom-related'));
}

export function normalizeBinomial(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function getSpeciesProfile(species: CompiledSpecies): SpeciesProfile | undefined {
  const binomial = normalizeBinomial(species.scientificName);
  return SPECIES_PROFILES.species.find(
    (profile) => normalizeBinomial(profile.scientific_name) === binomial
  );
}

export function getSpeciesPublicationLinks(species: CompiledSpecies): {
  direct: Publication[];
  related: Publication[];
} {
  const binomial = normalizeBinomial(species.scientificName);
  const genus = binomial.split(' ')[0];
  const family = normalizeBinomial(species.taxonomy.family);
  const taxonByGroup: Record<string, string> = {
    snake: 'Snakes',
    spider: 'Spiders',
    scorpion: 'Scorpions',
    cone_snail: 'Cone Snails',
    jellyfish: 'Jellyfish',
    cephalopod: 'Cephalopods',
    lizard: 'Venomous Lizards',
    amphibian: 'Amphibians',
    hymenoptera: 'Hymenoptera',
    fish: 'Venomous Fish',
  };
  const taxon = taxonByGroup[species.venomGroup];

  const direct: Publication[] = [];
  const related: Publication[] = [];
  const profile = getSpeciesProfile(species);
  const directIds = new Set(profile?.related_papers?.direct_ids?.map(String) ?? []);
  const relatedIds = new Set(profile?.related_papers?.related_ids?.map(String) ?? []);

  for (const paper of PUBLICATION_PAPERS) {
    const paperId = String(paper.id);
    if (directIds.has(paperId)) {
      direct.push(paper);
      continue;
    }
    if (relatedIds.has(paperId)) {
      related.push(paper);
      continue;
    }
    const matches = paper.species.some((tag) => {
      const scientific = normalizeBinomial(tag.scientific);
      if (tag.rank === 'species') return scientific === binomial;
      if (tag.rank === 'genus') return genus !== '' && scientific === genus;
      if (tag.rank === 'family') return family !== '' && scientific === family;
      if (tag.rank === 'group') return Boolean(taxon && paper.taxa.includes(taxon));
      return false;
    });

    if (matches) {
      const directMatch = paper.species.some(
        (tag) => tag.rank === 'species' && normalizeBinomial(tag.scientific) === binomial
      );
      (directMatch ? direct : related).push(paper);
    }
  }

  return { direct, related };
}
