import type { CompiledSpecies, KnowledgeBaseDataset, Reference } from '@/schemas';
import rawDataset from '@/data/generated/dataset.json';

export const DATASET = rawDataset as unknown as KnowledgeBaseDataset;

export function getToxinMap() {
  return new Map(DATASET.toxinFamilies.map((t) => [t.id, t]));
}

export function getVenomTypeMap() {
  return new Map(DATASET.venomTypes.map((v) => [v.id, v]));
}

export function getAntivenomMap() {
  return new Map(DATASET.antivenoms.map((a) => [a.id, a]));
}

export function getVenomGroupMap() {
  return new Map(DATASET.venomGroups.map((g) => [g.id, g]));
}

export function getSpeciesBySlug(slug: string): CompiledSpecies | undefined {
  return DATASET.species.find((s) => s.slug === slug);
}

export function getRefLabelMap(species: CompiledSpecies): Map<string, string> {
  return new Map(species.paperRefs.map((p) => [p.refId, p.label]));
}

export function getReference(refId: string): Reference | undefined {
  return DATASET.references[refId];
}

export function stripInlineHtml(text: string): string {
  return text.replace(/<\/?(?:i|em|b|strong|sup|sub)>/gi, '');
}

export function formatCitation(ref: Reference): string {
  const author =
    ref.authors.length > 0
      ? ref.authors.length > 3
        ? `${ref.authors[0].replace(/\.$/, '')} et al.`
        : ref.authors.join(', ').replace(/\.$/, '')
      : '';
  const parts: string[] = [];
  if (author) parts.push(author.endsWith('.') ? author : `${author}.`);
  const cleanTitle = stripInlineHtml(ref.title).replace(/\.$/, '');
  parts.push(`${cleanTitle}.`);
  if (ref.journal) {
    let j = ref.journal;
    if (ref.year) j += ` ${ref.year}`;
    if (ref.volume) j += `;${ref.volume}`;
    if (ref.issue) j += `(${ref.issue})`;
    if (ref.pages) j += `:${ref.pages}`;
    parts.push(`${j}.`);
  } else if (ref.year) {
    parts.push(`${ref.year}.`);
  }
  const ids: string[] = [];
  if (ref.pmid) ids.push(`PMID ${ref.pmid}`);
  if (ref.pmcid) ids.push(ref.pmcid);
  if (ref.doi) ids.push(`doi:${ref.doi}`);
  if (ids.length) parts.push(`(${ids.join(' · ')})`);
  return parts.join(' ');
}

export function safeHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

export function getVerificationBadgeMeta(status: Reference['verification']['status']) {
  switch (status) {
    case 'verified':
      return { label: 'Verified', className: 'kb-tag' };
    case 'secondary':
      return { label: 'Secondary', className: 'kb-tag kb-tag-info' };
    case 'redirected':
      return { label: 'Redirected', className: 'kb-tag kb-tag-warn' };
    case 'needs_review':
      return { label: 'Needs review', className: 'kb-tag kb-tag-warn' };
    case 'broken':
      return { label: 'Broken link', className: 'kb-tag kb-tag-danger' };
    default:
      return { label: 'Unverified', className: 'kb-tag kb-tag-plain' };
  }
}

export function getVenomTypeClass(colorToken: string): string {
  switch (colorToken) {
    case 'neuro':
      return 'kb-tag kb-tag-neuro';
    case 'hemo':
      return 'kb-tag kb-tag-hemo';
    case 'cyto':
      return 'kb-tag kb-tag-cyto';
    case 'myo':
      return 'kb-tag kb-tag-myo';
    case 'nephro':
      return 'kb-tag kb-tag-nephro';
    default:
      return 'kb-tag';
  }
}

export function getFamilyClass(family: string): string {
  if (family === 'Elapidae') return 'kb-tag kb-tag-elapidae';
  if (family === 'Viperidae') return 'kb-tag kb-tag-viperidae';
  if (family === 'Colubridae' || family === 'Natricidae') return 'kb-tag kb-tag-nephro';
  if (
    family === 'Atracidae' ||
    family === 'Theridiidae' ||
    family === 'Loxoscelidae' ||
    family === 'Ctenidae'
  ) {
    return 'kb-tag kb-tag-myo';
  }
  if (family === 'Buthidae') return 'kb-tag kb-tag-warn';
  if (
    family === 'Conidae' ||
    family === 'Octopodidae' ||
    family === 'Chirodropidae' ||
    family === 'Carukiidae' ||
    family === 'Synanceiidae'
  ) {
    return 'kb-tag kb-tag-info';
  }
  if (family === 'Helodermatidae' || family === 'Dendrobatidae') return 'kb-tag';
  if (family === 'Apidae' || family === 'Vespidae' || family === 'Formicidae') {
    return 'kb-tag kb-tag-warn';
  }
  return 'kb-tag kb-tag-plain';
}
