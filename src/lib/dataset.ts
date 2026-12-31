import type { CompiledSpecies, KnowledgeBaseDataset, Reference } from '@/schemas';
import datasetUrl from '@/data/generated/dataset.json?url';

export let DATASET: KnowledgeBaseDataset;

let datasetLoad: Promise<void> | undefined;

export function loadDataset(load: () => Promise<unknown> = fetchDataset): Promise<void> {
  if (!datasetLoad) {
    datasetLoad = load()
      .then((rawDataset) => {
        DATASET = rawDataset as KnowledgeBaseDataset;
      })
      .catch((error: unknown) => {
        datasetLoad = undefined;
        throw error;
      });
  }

  return datasetLoad;
}

async function fetchDataset(): Promise<unknown> {
  const response = await fetch(datasetUrl);
  if (!response.ok) {
    throw new Error(`Failed to load the knowledge-base dataset (${response.status}).`);
  }
  return response.json();
}

export function getReferenceStatusSummary() {
  return Object.values(DATASET.references).reduce(
    (summary, reference) => {
      if (reference.verification.status === 'verified') summary.verified += 1;
      if (reference.verification.status === 'secondary') summary.secondary += 1;
      if (reference.verification.lastVerified) summary.withVerificationDate += 1;
      return summary;
    },
    { verified: 0, secondary: 0, withVerificationDate: 0 }
  );
}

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
  return text
    .replace(/&lt;\/?(?:i|em|b|strong|sup|sub)&gt;/gi, '')
    .replace(/<\/?(?:i|em|b|strong|sup|sub)>/gi, '');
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

export type BadgeTone =
  | 'neutral'
  | 'info'
  | 'success'
  | 'warning'
  | 'error'
  | 'blue'
  | 'cyan'
  | 'green'
  | 'orange'
  | 'pink'
  | 'purple'
  | 'red'
  | 'teal'
  | 'yellow';

export function getVerificationMeta(status: Reference['verification']['status']): {
  label: string;
  tone: BadgeTone;
} {
  switch (status) {
    case 'verified':
      return { label: 'Verified', tone: 'success' };
    case 'secondary':
      return { label: 'Secondary', tone: 'info' };
    case 'redirected':
      return { label: 'Redirected', tone: 'warning' };
    case 'needs_review':
      return { label: 'Needs review', tone: 'warning' };
    case 'broken':
      return { label: 'Broken link', tone: 'error' };
    default:
      return { label: 'Unverified', tone: 'neutral' };
  }
}

export function getVenomTypeTone(colorToken: string): BadgeTone {
  switch (colorToken) {
    case 'neuro':
      return 'blue';
    case 'hemo':
      return 'red';
    case 'cyto':
      return 'orange';
    case 'myo':
      return 'purple';
    case 'nephro':
      return 'teal';
    default:
      return 'neutral';
  }
}

export function getFamilyTone(family: string): BadgeTone {
  if (family === 'Elapidae') return 'blue';
  if (family === 'Viperidae') return 'orange';
  if (family === 'Colubridae' || family === 'Natricidae') return 'teal';
  if (
    family === 'Atracidae' ||
    family === 'Theridiidae' ||
    family === 'Loxoscelidae' ||
    family === 'Ctenidae'
  ) {
    return 'purple';
  }
  if (family === 'Buthidae') return 'yellow';
  if (
    family === 'Conidae' ||
    family === 'Octopodidae' ||
    family === 'Chirodropidae' ||
    family === 'Carukiidae' ||
    family === 'Synanceiidae'
  ) {
    return 'cyan';
  }
  if (family === 'Helodermatidae' || family === 'Dendrobatidae') return 'green';
  if (family === 'Apidae' || family === 'Vespidae' || family === 'Formicidae') {
    return 'pink';
  }
  return 'neutral';
}

export function getAntivenomMeta(
  status: CompiledSpecies['antivenom']['hasEffectiveAntivenom']
): { label: string; shortLabel: string; tone: BadgeTone } {
  switch (status) {
    case 'yes':
      return { label: 'Effective AV available', shortLabel: 'Effective', tone: 'green' };
    case 'partial':
      return { label: 'Partial / regional gaps', shortLabel: 'Partial / gaps', tone: 'warning' };
    case 'no':
      return { label: 'No effective AV', shortLabel: 'None', tone: 'error' };
    default:
      return { label: 'AV status unknown', shortLabel: 'Unknown', tone: 'neutral' };
  }
}
