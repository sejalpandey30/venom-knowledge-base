import type { CompiledSpecies, Reference } from '@/schemas';
import { formatCitation, stripInlineHtml } from './dataset';

export function speciesToMarkdown(s: CompiledSpecies, refs: Record<string, Reference>): string {
  const refLabel = new Map(s.paperRefs.map((p) => [p.refId, p.label]));
  const citeTag = (ids: string[]) =>
    ids.length ? ` [${ids.map((id) => refLabel.get(id) ?? id).join(', ')}]` : '';

  const lines: string[] = [
    `# *${s.scientificName}* (${s.commonNames.join(', ')})`,
    '',
    s.summary,
    '',
    `**Group:** ${s.venomGroup} | **Family:** ${s.taxonomy.family} | **WHO Category:** ${s.taxonomy.whoCategory} | **IUCN:** ${s.iucnStatus ?? s.fieldGuide?.iucnStatus ?? 'N/A'} | **Regions:** ${s.regions.join(', ')}`,
    `**Venom types:** ${s.primaryVenomTypes.join(', ')} | **Toxin families:** ${s.toxinFamilyIds.join(', ')}`,
    `**Completeness score:** ${s.completeness.score}%`,
    '',
    '## Distribution',
    `${s.distribution.text}${citeTag(s.distribution.refIds)}`,
    '',
    '## Venom Composition',
    ...s.composition.map((c) => `- **${c.population}**: ${c.finding}${citeTag(c.refIds)}`),
  ];

  if (s.quantified.length > 0) {
    lines.push('', '### Quantified Toxin Shares');
    for (const q of s.quantified) {
      const val =
        q.percentage !== undefined
          ? `${q.percentage}%`
          : `${q.minPct ?? '?'}–${q.maxPct ?? '?'}%`;
      lines.push(`- **${q.toxinFamilyId}** (${q.population}, ${q.basis}): ${val}${citeTag([q.refId])}`);
    }
  }

  if (s.toxicology && (s.toxicology.ld50.length > 0 || s.toxicology.venomYield || s.toxicology.estimatedHumanLethalDose || s.toxicology.untreatedMortality)) {
    lines.push('', '## Toxicology & Lethality');
    if (s.toxicology.venomYield) lines.push(`- **Venom yield:** ${s.toxicology.venomYield}`);
    if (s.toxicology.estimatedHumanLethalDose) lines.push(`- **Estimated human lethal dose:** ${s.toxicology.estimatedHumanLethalDose}`);
    if (s.toxicology.untreatedMortality) lines.push(`- **Untreated mortality:** ${s.toxicology.untreatedMortality}`);
    for (const l of s.toxicology.ld50) {
      const meta = [l.route, l.model].filter(Boolean).join(', ');
      lines.push(`- **LD50${meta ? ` (${meta})` : ''}:** ${l.value}${citeTag(l.refIds)}`);
    }
  }

  if (s.genome) {
    lines.push('', '## Genome & Gene Families', `${s.genome.text}${citeTag(s.genome.refIds)}`);
  }

  if (s.clinical) {
    lines.push('', '## Clinical Picture', `${s.clinical.summary}${citeTag(s.clinical.refIds)}`);
    if (s.clinical.symptoms.length) {
      lines.push('', ...s.clinical.symptoms.map((sym) => `- ${sym}`));
    }
  }

  lines.push('', '## Antivenom');
  if (s.antivenom.notes.length) {
    lines.push(...s.antivenom.notes.map((n) => `- ${n.text}${citeTag(n.refIds)}`));
  } else {
    lines.push('- No antivenom notes recorded.');
  }

  lines.push('', '## References');
  for (const p of s.paperRefs) {
    const r = refs[p.refId];
    if (r) {
      lines.push(`- **${p.label}**: ${formatCitation(r)} ${r.canonicalUrl}`);
    }
  }

  lines.push('', '---', '*Research prototype. Verify details against original cited papers. Not medical advice.*');
  if (s.sourceAttribution) {
    lines.push(`*${s.sourceAttribution}*`);
  }
  return lines.join('\n') + '\n';
}

export function speciesToBibTeX(s: CompiledSpecies, refs: Record<string, Reference>): string {
  const entries: string[] = [];
  for (const p of s.paperRefs) {
    const r = refs[p.refId];
    if (!r || r.type === 'database' || r.type === 'news' || r.type === 'encyclopedia') continue;
    const key = r.id.replace(/[^a-zA-Z0-9_]/g, '_');
    const fields: string[] = [
      `  title = {${stripInlineHtml(r.title)}}`,
      r.authors.length ? `  author = {${r.authors.join(' and ')}}` : '',
      r.journal ? `  journal = {${r.journal}}` : '',
      r.year ? `  year = {${r.year}}` : '',
      r.volume ? `  volume = {${r.volume}}` : '',
      r.issue ? `  number = {${r.issue}}` : '',
      r.pages ? `  pages = {${r.pages}}` : '',
      r.doi ? `  doi = {${r.doi}}` : '',
      `  url = {${r.canonicalUrl}}`,
    ].filter(Boolean);
    entries.push(`@article{${key},\n${fields.join(',\n')}\n}`);
  }
  return entries.join('\n\n') + '\n';
}

export function triggerDownload(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function csvCell(value: string | number | undefined | null): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function speciesListToCsv(species: CompiledSpecies[]): string {
  const headers = [
    'id',
    'scientificName',
    'commonNames',
    'venomGroup',
    'family',
    'whoCategory',
    'iucnStatus',
    'regions',
    'primaryVenomTypes',
    'toxinFamilies',
    'venomYield',
    'ld50Summary',
    'antivenomStatus',
    'uniprotReviewedVenomProteins',
    'completenessScore',
    'verifiedRefs',
    'totalRefs',
  ];
  const rows = species.map((s) =>
    [
      s.id,
      s.scientificName,
      s.commonNames.join('; '),
      s.venomGroup,
      s.taxonomy.family,
      s.taxonomy.whoCategory,
      s.iucnStatus ?? s.fieldGuide?.iucnStatus ?? '',
      s.regions.join('; '),
      s.primaryVenomTypes.join('; '),
      s.toxinFamilyIds.join('; '),
      s.toxicology?.venomYield ?? '',
      s.toxicology?.ld50.map((l) => `${l.value}${l.route ? ` (${l.route})` : ''}`).join('; ') ?? '',
      s.antivenom.hasEffectiveAntivenom,
      s.uniprotData?.reviewedVenomProteins ?? '',
      s.completeness.score,
      s.verifiedRefCount,
      s.totalRefCount,
    ]
      .map(csvCell)
      .join(',')
  );
  return [headers.join(','), ...rows].join('\n') + '\n';
}
