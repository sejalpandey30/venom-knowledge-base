import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Download, GitCompare, Maximize2 } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Badge } from '@astryxdesign/core/Badge';
import { Button } from '@astryxdesign/core/Button';
import { Heading } from '@astryxdesign/core/Heading';
import { Icon } from '@astryxdesign/core/Icon';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
} from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import type { CompiledSpecies } from '@/schemas';
import {
  DATASET,
  formatCitation,
  getAntivenomMap,
  getRefLabelMap,
  getToxinMap,
  getVenomGroupMap,
  getVenomTypeMap,
  safeHostname,
  type BadgeTone,
} from '@/lib/dataset';
import { speciesToBibTeX, speciesToMarkdown, triggerDownload } from '@/lib/export';
import { HighlightText } from '@/components/HighlightText';
import { WorldMap } from '@/components/WorldMap';
import { AppLink } from '@/components/AppLink';
import { getSpeciesProfile, getSpeciesPublicationLinks } from '@/lib/publications';
import {
  AntivenomBadge,
  FamilyBadge,
  ToneBadge,
  VenomTypeBadge,
  VerificationMark,
} from '@/components/badges';

interface SpeciesProfileViewProps {
  species: CompiledSpecies;
  highlightTerms?: string[];
  onBack?: () => void;
  showOpenFullLink?: boolean;
  isPageTitle?: boolean;
}

const CHART_TOOLTIP_STYLE = {
  background: 'var(--color-background-popover)',
  borderColor: 'var(--color-border)',
  borderRadius: 4,
  color: 'var(--color-text-primary)',
  fontSize: 12,
};

const THERAPEUTIC_STATUS: Record<string, { label: string; tone: BadgeTone }> = {
  approved: { label: 'approved', tone: 'success' },
  clinical_trial: { label: 'clinical trial', tone: 'info' },
  preclinical: { label: 'preclinical', tone: 'neutral' },
  research_tool: { label: 'research tool', tone: 'neutral' },
};

function iucnTone(status: string): BadgeTone {
  if (status === 'Vulnerable') return 'warning';
  if (status === 'Endangered' || status === 'Critically Endangered') return 'error';
  return 'neutral';
}

export function SpeciesProfileView({
  species: s,
  highlightTerms = [],
  onBack,
  showOpenFullLink = false,
  isPageTitle = false,
}: SpeciesProfileViewProps) {
  const [copied, setCopied] = useState(false);
  const [flashRefId, setFlashRefId] = useState<string | null>(null);

  const refLabelMap = useMemo(() => getRefLabelMap(s), [s]);
  const toxinMap = useMemo(() => getToxinMap(), []);
  const venomTypeMap = useMemo(() => getVenomTypeMap(), []);
  const antivenomMap = useMemo(() => getAntivenomMap(), []);
  const venomGroupMap = useMemo(() => getVenomGroupMap(), []);
  const publicationLinks = useMemo(() => getSpeciesPublicationLinks(s), [s]);
  const speciesProfile = useMemo(() => getSpeciesProfile(s), [s]);
  const extendedProfileFacts =
    speciesProfile?.venom_facts.filter(
      (fact) =>
        fact &&
        !s.summary.includes(fact) &&
        !s.distribution.text.includes(fact) &&
        !speciesProfile.distribution?.includes(fact)
    ) ?? [];

  const jumpToRef = (refId: string) => {
    const label = refLabelMap.get(refId) ?? refId;
    const el = document.getElementById(`ref-${s.id}-${label}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setFlashRefId(label);
      setTimeout(() => setFlashRefId(null), 1800);
    }
  };

  const renderCites = (refIds: string[]) => {
    if (!refIds.length) return null;
    return (
      <span className="atlas-cites">
        {refIds.map((id) => {
          const label = refLabelMap.get(id) ?? id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => jumpToRef(id)}
              title={`Jump to reference ${label}`}
              className="atlas-cite"
            >
              {label}
            </button>
          );
        })}
      </span>
    );
  };

  const handleCopyMd = async () => {
    const md = speciesToMarkdown(s, DATASET.references);
    try {
      await navigator.clipboard.writeText(md);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      triggerDownload(`${s.slug}.md`, md, 'text/markdown;charset=utf-8');
    }
  };

  const quantifiedChartData = s.quantified.map((q) => ({
    label: `${q.toxinFamilyId} (${q.basis === 'transcriptome' ? 'RNA' : 'Prot'})`,
    population: q.population,
    value: q.percentage ?? q.maxPct ?? q.minPct ?? 0,
    display:
      q.percentage !== undefined
        ? `${q.percentage}%`
        : `${q.minPct ?? '?'}–${q.maxPct ?? '?'}%`,
    refId: q.refId,
  }));

  const iucn = s.iucnStatus ?? s.fieldGuide?.iucnStatus;
  const hasToxicology = Boolean(
    s.toxicology &&
      (s.toxicology.ld50.length > 0 ||
        s.toxicology.venomYield ||
        s.toxicology.estimatedHumanLethalDose ||
        s.toxicology.untreatedMortality)
  );
  const therapeutics = s.therapeutics ?? [];

  const sections: Array<[string, string]> = [
    ['sec-dist', 'Distribution'],
    ...(s.fieldGuide ? ([['sec-field', 'Natural History']] as Array<[string, string]>) : []),
    ['sec-comp', 'Composition'],
    ...(hasToxicology ? ([['sec-tox', 'Toxicology']] as Array<[string, string]>) : []),
    ...(s.genome ? ([['sec-gen', 'Genome']] as Array<[string, string]>) : []),
    ...(s.clinical ? ([['sec-clin', 'Clinical']] as Array<[string, string]>) : []),
    ...(therapeutics.length > 0
      ? ([['sec-rx', 'Therapeutics']] as Array<[string, string]>)
      : []),
    ['sec-av', 'Antivenom'],
    ...(speciesProfile
      ? ([['sec-profile-notes', 'Extended Natural History']] as Array<[string, string]>)
      : []),
    ...(publicationLinks.direct.length > 0 || publicationLinks.related.length > 0
      ? ([['sec-publications', 'Publications']] as Array<[string, string]>)
      : []),
    ['sec-refs', `References (${s.paperRefs.length})`],
  ];

  const completenessFields: Array<[string, boolean]> = [
    ['Taxonomy', s.completeness.taxonomy],
    ['Distribution', s.completeness.distribution],
    ['Composition', s.completeness.composition],
    ['Quantified %', s.completeness.quantifiedProteome],
    ['Clinical', s.completeness.clinical],
    ['Genome', s.completeness.genome],
    ['Antivenom', s.completeness.antivenom],
    ['Refs ≥75% verified / secondary', s.completeness.verifiedRefs],
  ];

  const renderEntryTitle = (id: string, title: ReactNode, note?: ReactNode) => (
    <div className="atlas-entry-title">
      <Heading level={3} id={id} className="atlas-entry-label">
        {title}
      </Heading>
      {note}
    </div>
  );

  return (
    <article className="atlas-profile">
      {onBack && (
        <div className="atlas-only-mobile">
          <Button
            label="All species"
            variant="secondary"
            size="sm"
            icon={<Icon icon="chevronLeft" size="sm" />}
            onClick={onBack}
          />
        </div>
      )}

      {/* Monograph entry header */}
      <header className="atlas-profile-head" data-reveal={isPageTitle ? '' : undefined}>
        <div className="atlas-stack-tight">
          <div className="atlas-row">
            <FamilyBadge family={s.taxonomy.family} />
            <span className="atlas-plain-tag atlas-capitalize">
              {venomGroupMap.get(s.venomGroup)?.label ?? s.venomGroup.replace('_', ' ')}
            </span>
            {s.taxonomy.whoCategory !== 'not_applicable' && (
              <Badge variant="neutral" label={`WHO Cat ${s.taxonomy.whoCategory}`} />
            )}
            {iucn && <ToneBadge label={`IUCN: ${iucn}`} tone={iucnTone(iucn)} />}
            <AntivenomBadge status={s.antivenom.hasEffectiveAntivenom} />
          </div>
          <Heading level={isPageTitle ? 1 : 2} className="atlas-profile-name">
            {s.scientificName}
          </Heading>
          <Text color="secondary" as="p" className="atlas-profile-sub">
            {s.commonNames.join(' · ')}
            {s.taxonomy.ncbiTaxId && (
              <>
                {' '}
                <span className="atlas-mono">· NCBI TaxID {s.taxonomy.ncbiTaxId}</span>
              </>
            )}
          </Text>
          {(publicationLinks.direct.length > 0 || publicationLinks.related.length > 0) && (
            <div className="atlas-species-publications">
              {publicationLinks.direct.length > 0 && (
                <AppLink
                  to={`/publications?q=${encodeURIComponent(s.scientificName)}&taxon=${encodeURIComponent(
                    s.venomGroup === 'snake'
                      ? 'Snakes'
                      : s.venomGroup === 'spider'
                        ? 'Spiders'
                        : s.venomGroup === 'scorpion'
                          ? 'Scorpions'
                          : s.venomGroup === 'lizard'
                            ? 'Venomous Lizards'
                            : s.venomGroup === 'hymenoptera'
                              ? 'Hymenoptera'
                              : 'All taxa'
                  )}`}
                >
                  Papers on this species ({publicationLinks.direct.length})
                </AppLink>
              )}
              {publicationLinks.related.length > 0 && (
                <span>
                  <AppLink
                    to={`/publications?taxon=${encodeURIComponent(
                      s.venomGroup === 'snake'
                        ? 'Snakes'
                        : s.venomGroup === 'spider'
                          ? 'Spiders'
                          : s.venomGroup === 'scorpion'
                            ? 'Scorpions'
                            : s.venomGroup === 'lizard'
                              ? 'Venomous Lizards'
                              : s.venomGroup === 'hymenoptera'
                                ? 'Hymenoptera'
                                : 'All taxa'
                    )}`}
                  >
                    Related group papers ({publicationLinks.related.length})
                  </AppLink>
                </span>
              )}
            </div>
          )}
        </div>

        <div className="atlas-profile-actions">
          {showOpenFullLink && (
            <Button
              label="Full page"
              variant="secondary"
              size="sm"
              tooltip="Open full page view"
              href={`#/species/${s.slug}`}
              icon={<Icon icon={Maximize2} size="sm" />}
            />
          )}
          <Button
            label="Compare"
            variant="secondary"
            size="sm"
            href={`#/compare?ids=${s.slug}`}
            icon={<Icon icon={GitCompare} size="sm" />}
          />
          <Button
            label={copied ? 'Copied MD' : 'Copy MD'}
            variant="secondary"
            size="sm"
            onClick={handleCopyMd}
            icon={<Icon icon={copied ? 'check' : 'copy'} size="sm" />}
          />
          <Button
            label="JSON"
            variant="secondary"
            size="sm"
            tooltip="Download structured JSON record"
            onClick={() =>
              triggerDownload(`${s.slug}.json`, JSON.stringify(s, null, 2), 'application/json')
            }
            icon={<Icon icon={Download} size="sm" />}
          />
          <Button
            label="BibTeX"
            variant="secondary"
            size="sm"
            tooltip="Export BibTeX citations"
            onClick={() => triggerDownload(`${s.slug}.bib`, speciesToBibTeX(s, DATASET.references))}
            icon={<Icon icon={Download} size="sm" />}
          />
        </div>
      </header>

      {/* Classification tags */}
      <div className="atlas-row">
        {s.primaryVenomTypes.map((vt) => {
          const meta = venomTypeMap.get(vt);
          return (
            <VenomTypeBadge
              key={vt}
              colorToken={meta?.colorToken ?? ''}
              label={meta?.label ?? vt}
            />
          );
        })}
        {s.toxinFamilyIds.map((id) => (
          <AppLink key={id} to={`/toxins#${id}`} className="atlas-tag-link">
            {toxinMap.get(id)?.shortName ?? id}
          </AppLink>
        ))}
        {s.regions.map((r) => (
          <span key={r} className="atlas-plain-tag">
            {r}
          </span>
        ))}
      </div>

      {/* Summary lead */}
      <blockquote className="atlas-profile-lead">
        <HighlightText text={s.summary} terms={highlightTerms} />
      </blockquote>

      {/* Completeness */}
      <div className="atlas-completeness">
        <div className="atlas-completeness-head">
          <span>Profile Completeness</span>
          <span className="atlas-completeness-meta">
            <strong>{s.completeness.score}%</strong> · {s.verifiedRefCount}/{s.totalRefCount}{' '}
            verified / secondary refs
          </span>
        </div>
        <ProgressBar label="Profile completeness" value={s.completeness.score} isLabelHidden />
        <div className="atlas-completeness-chips">
          {completenessFields.map(([label, ok]) => (
            <Badge
              key={label}
              variant={ok ? 'green' : 'neutral'}
              label={`${ok ? '✓' : '○'} ${label}`}
            />
          ))}
        </div>
      </div>

      {/* Section jump list */}
      <nav className="atlas-toc" aria-label="Profile sections">
        {sections.map(([id, label]) => (
          <button
            key={id}
            type="button"
            className="atlas-toc-btn"
            onClick={() =>
              document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }
          >
            {label}
          </button>
        ))}
      </nav>

      {/* Distribution */}
      <section className="atlas-entry" id="sec-dist">
        {renderEntryTitle('sec-dist-title', 'Distribution')}
        <p className="atlas-prose">
          <HighlightText text={s.distribution.text} terms={highlightTerms} />
          {renderCites(s.distribution.refIds)}
        </p>
        <div className="atlas-table-card atlas-map-frame">
          <WorldMap
            species={DATASET.species}
            regions={DATASET.regions}
            highlightRegionLabels={s.regions}
            compact
          />
        </div>
      </section>

      {/* Natural history */}
      {s.fieldGuide && (
        <section className="atlas-entry" id="sec-field">
          {renderEntryTitle(
            'sec-field-title',
            'Natural History & Identification',
            s.fieldGuide.iucnStatus ? (
              <ToneBadge
                label={`IUCN: ${s.fieldGuide.iucnStatus}`}
                tone={iucnTone(s.fieldGuide.iucnStatus)}
              />
            ) : undefined
          )}
          {(s.fieldGuide.authority ||
            s.fieldGuide.fangType ||
            s.fieldGuide.activity ||
            s.fieldGuide.maxLength) && (
            <div className="atlas-metric-grid">
              {s.fieldGuide.authority && (
                <div className="atlas-ledger-cell">
                  <span className="atlas-ledger-label">Authority</span>
                  <span className="atlas-field-value">{s.fieldGuide.authority}</span>
                </div>
              )}
              {s.fieldGuide.fangType && (
                <div className="atlas-ledger-cell">
                  <span className="atlas-ledger-label">Fang type</span>
                  <span className="atlas-field-value">{s.fieldGuide.fangType}</span>
                </div>
              )}
              {s.fieldGuide.activity && (
                <div className="atlas-ledger-cell">
                  <span className="atlas-ledger-label">Activity</span>
                  <span className="atlas-field-value">{s.fieldGuide.activity}</span>
                </div>
              )}
              {s.fieldGuide.maxLength && (
                <div className="atlas-ledger-cell">
                  <span className="atlas-ledger-label">Approx. max length</span>
                  <span className="atlas-field-value">{s.fieldGuide.maxLength}</span>
                </div>
              )}
            </div>
          )}
          {s.fieldGuide.habitat && (
            <p className="atlas-prose">
              <strong>Habitat:</strong> {s.fieldGuide.habitat}
            </p>
          )}
          {(s.fieldGuide.lookAlikes ?? []).length > 0 && (
            <div className="atlas-row">
              <span className="atlas-entry-label atlas-entry-note">Common look-alikes</span>
              {s.fieldGuide.lookAlikes.map((lookAlike) => (
                <span key={lookAlike} className="atlas-plain-tag">
                  {lookAlike}
                </span>
              ))}
            </div>
          )}
          {s.fieldGuide.medicalTier && (
            <p className="atlas-prose">
              <strong>Medical tier:</strong> {s.fieldGuide.medicalTier}
            </p>
          )}
        </section>
      )}

      {/* Composition */}
      <section className="atlas-entry" id="sec-comp">
        {renderEntryTitle('sec-comp-title', 'Venom Composition')}
        <div className="atlas-table-scroll">
          <Table density="compact" dividers="rows">
            <TableHeader>
              <TableRow isHeaderRow>
                <TableHeaderCell>Population / Scope</TableHeaderCell>
                <TableHeaderCell>Finding</TableHeaderCell>
                <TableHeaderCell>Source citation</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {s.composition.map((c, idx) => (
                <TableRow key={idx}>
                  <TableCell className="atlas-cell-strong">{c.population}</TableCell>
                  <TableCell>
                    <HighlightText text={c.finding} terms={highlightTerms} />
                  </TableCell>
                  <TableCell>{renderCites(c.refIds)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {quantifiedChartData.length > 0 && (
          <div className="atlas-table-card atlas-chart-frame">
            <Heading level={4} className="atlas-entry-label">
              Quantified Toxin Abundance (reported values from cited studies)
            </Heading>
            <div
              className="atlas-chart"
              style={{ height: Math.max(120, quantifiedChartData.length * 46 + 56) }}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={quantifiedChartData}
                  layout="vertical"
                  margin={{ top: 8, right: 24, bottom: 4, left: 8 }}
                >
                  <CartesianGrid horizontal={false} stroke="var(--color-border)" strokeDasharray="2 4" />
                  <XAxis
                    type="number"
                    domain={[0, 100]}
                    unit="%"
                    tick={{ fontSize: 11, fill: 'var(--color-text-secondary)' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={112}
                    tick={{
                      fontSize: 11,
                      fill: 'var(--color-text-primary)',
                      fontFamily: 'var(--font-family-code)',
                    }}
                    axisLine={{ stroke: 'var(--color-border)' }}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(val: number, _name, item) => {
                      const payload = item?.payload as { display?: string } | undefined;
                      return [payload?.display ?? `${val}%`, 'Reported share'];
                    }}
                    labelFormatter={(label, payload) => {
                      const population = (
                        payload?.[0]?.payload as { population?: string } | undefined
                      )?.population;
                      return population ? `${label} · ${population}` : String(label);
                    }}
                    contentStyle={CHART_TOOLTIP_STYLE}
                    itemStyle={{ color: 'var(--color-text-primary)' }}
                    labelStyle={{ color: 'var(--color-text-secondary)' }}
                  />
                  <Bar
                    dataKey="value"
                    fill="var(--color-accent)"
                    radius={[0, 3, 3, 0]}
                    maxBarSize={18}
                    animationDuration={850}
                    animationEasing="ease-out"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="atlas-entry-note">
              For ranges, bars end at the reported upper bound; hover to see the full reported
              value. Protein and transcript measurements use different bases.
            </p>
            <p className="atlas-entry-note">
              Sources: {renderCites([...new Set(quantifiedChartData.map((item) => item.refId))])}
            </p>
          </div>
        )}

        {s.notableToxins.length > 0 && (
          <>
            <div className="atlas-row">
              <span className="atlas-entry-label atlas-entry-note">Notable toxins:</span>
              {s.notableToxins.map((nt) => (
                <span key={nt} className="atlas-plain-tag">
                  {nt}
                </span>
              ))}
            </div>
            <p className="atlas-entry-note">
              Per-toxin citations are not linked individually in this record.
            </p>
          </>
        )}
      </section>

      {/* Toxicology & lethality */}
      {hasToxicology && s.toxicology && (
        <section className="atlas-entry" id="sec-tox">
          {renderEntryTitle('sec-tox-title', 'Toxicology & Lethality Metrics')}
          {(s.toxicology.venomYield ||
            s.toxicology.estimatedHumanLethalDose ||
            s.toxicology.untreatedMortality) && (
            <>
              <div className="atlas-metric-grid">
                {s.toxicology.venomYield && (
                  <div className="atlas-ledger-cell">
                    <span className="atlas-ledger-label">Venom yield</span>
                    <span className="atlas-field-value">{s.toxicology.venomYield}</span>
                  </div>
                )}
                {s.toxicology.estimatedHumanLethalDose && (
                  <div className="atlas-ledger-cell">
                    <span className="atlas-ledger-label">Est. human lethal dose</span>
                    <span className="atlas-field-value">
                      {s.toxicology.estimatedHumanLethalDose}
                    </span>
                  </div>
                )}
                {s.toxicology.untreatedMortality && (
                  <div className="atlas-ledger-cell">
                    <span className="atlas-ledger-label">Untreated mortality</span>
                    <span className="atlas-field-value">{s.toxicology.untreatedMortality}</span>
                  </div>
                )}
              </div>
              <p className="atlas-entry-note">
                Individual citations are not linked to these summary values in this record.
              </p>
            </>
          )}
          {s.toxicology.ld50.length > 0 && (
            <div className="atlas-table-scroll">
              <Table density="compact" dividers="rows">
                <TableHeader>
                  <TableRow isHeaderRow>
                    <TableHeaderCell>Reported LD50</TableHeaderCell>
                    <TableHeaderCell>Route</TableHeaderCell>
                    <TableHeaderCell>Model / Note</TableHeaderCell>
                    <TableHeaderCell>Source</TableHeaderCell>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {s.toxicology.ld50.map((entry, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="atlas-cell-strong">{entry.value}</TableCell>
                      <TableCell>{entry.route ?? '—'}</TableCell>
                      <TableCell>
                        {[entry.model, entry.note].filter(Boolean).join(' · ') || '—'}
                      </TableCell>
                      <TableCell>
                        {entry.refIds.length > 0 ? (
                          renderCites(entry.refIds)
                        ) : (
                          <span className="atlas-entry-note">Citation not linked in this record</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
          <p className="atlas-prose atlas-entry-note">
            LD50 and lethal dose figures vary widely across populations, venom preparation methods,
            routes, and assay models; treat as comparative reference ranges only.
          </p>
        </section>
      )}

      {/* Genome */}
      {s.genome && (
        <section className="atlas-entry" id="sec-gen">
          {renderEntryTitle(
            'sec-gen-title',
            'Genome & Gene Families',
            s.genome.assemblyStatus ? (
              <span className="atlas-entry-label atlas-entry-note">
                ({s.genome.assemblyStatus}-level)
              </span>
            ) : undefined
          )}
          <p className="atlas-prose">
            <HighlightText text={s.genome.text} terms={highlightTerms} />
            {renderCites(s.genome.refIds)}
          </p>
        </section>
      )}

      {/* Clinical */}
      {s.clinical && (
        <section className="atlas-entry" id="sec-clin">
          {renderEntryTitle(
            'sec-clin-title',
            'Clinical Picture',
            s.clinical.onset || s.clinical.needsDetail ? (
              <span className="atlas-row">
                {s.clinical.onset && (
                  <Badge variant="info" label={`Onset: ${s.clinical.onset}`} />
                )}
                {s.clinical.needsDetail && <Badge variant="warning" label="Needs expansion" />}
              </span>
            ) : undefined
          )}
          <p className="atlas-prose">
            <HighlightText text={s.clinical.summary} terms={highlightTerms} />
            {renderCites(s.clinical.refIds)}
          </p>
          {s.clinical.bedsideFindings && (
            <p className="atlas-note">
              <span className="atlas-note-tag">Lab / bedside findings</span>
              {s.clinical.bedsideFindings}
            </p>
          )}
          {s.clinical.symptoms.length > 0 && (
            <ul className="atlas-prose atlas-bullets">
              {s.clinical.symptoms.map((sym) => (
                <li key={sym}>{sym}</li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* Therapeutics & drug discovery */}
      {therapeutics.length > 0 && (
        <section className="atlas-entry" id="sec-rx">
          {renderEntryTitle(
            'sec-rx-title',
            'Venom-Derived Therapeutics & Research Probes'
          )}
          <div className="lab-grid-2">
            {therapeutics.map((tx) => {
              const status = THERAPEUTIC_STATUS[tx.status] ?? {
                label: tx.status.replace('_', ' '),
                tone: 'neutral' as BadgeTone,
              };
              return (
                <div key={tx.name} className="atlas-note">
                  <div className="atlas-row-between">
                    <strong>{tx.name}</strong>
                    <ToneBadge label={status.label} tone={status.tone} />
                  </div>
                  <p className="atlas-ref-meta">
                    Derived from <strong>{tx.sourceToxin}</strong>
                  </p>
                  <p className="atlas-therapeutic-text">
                    {tx.indication}
                    {renderCites(tx.refIds)}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Antivenom */}
      <section className="atlas-entry" id="sec-av">
        {renderEntryTitle('sec-av-title', 'Antivenom Coverage & Gaps')}
        {s.antivenom.coveredByIds.length > 0 && (
          <div className="atlas-row">
            {s.antivenom.coveredByIds.map((id) => (
              <AppLink key={id} to="/antivenoms" className="atlas-tag-link">
                {antivenomMap.get(id)?.name ?? id}
              </AppLink>
            ))}
          </div>
        )}
        <div className="atlas-stack-tight">
          {s.antivenom.notes.map((n, idx) => (
            <p
              key={idx}
              className="atlas-note"
              data-tone={n.evidenceType === 'gap' ? 'gap' : undefined}
            >
              <span className="atlas-note-tag">{n.evidenceType.replace('_', ' ')}</span>
              <HighlightText text={n.text} terms={highlightTerms} />
              {renderCites(n.refIds)}
            </p>
          ))}
        </div>
      </section>

      {/* External databases */}
      {s.externalLinks.length > 0 && (
        <section className="atlas-entry">
          {renderEntryTitle('sec-links-title', 'External Databases')}
          <div className="atlas-row">
            {s.externalLinks.map((link) => (
              <Button
                key={link.url}
                label={link.label}
                variant="secondary"
                size="sm"
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                endContent={<Icon icon="externalLink" size="sm" />}
              />
            ))}
          </div>
        </section>
      )}

      {speciesProfile && (
        <section className="atlas-entry" id="sec-profile-notes">
          {renderEntryTitle('sec-profile-notes-title', 'Extended Natural History')}
          {speciesProfile.distribution && (
            <p className="atlas-prose">
              <strong>Distribution:</strong>{' '}
              {speciesProfile.distribution}
            </p>
          )}
          {extendedProfileFacts.length > 0 && (
            <div className="atlas-species-profile-facts">
              {extendedProfileFacts.map((fact) => (
                <p className="atlas-note" key={fact}>
                  {fact}
                </p>
              ))}
            </div>
          )}
          {speciesProfile.attribution_note && (
            <p className="atlas-ref-meta">
              Source attribution: {speciesProfile.attribution_note}
            </p>
          )}
        </section>
      )}

      {/* Publications tagged to this species */}
      {(publicationLinks.direct.length > 0 || publicationLinks.related.length > 0) && (
        <section className="atlas-entry" id="sec-publications">
          {renderEntryTitle(
            'sec-publications-title',
            'Publications',
            <span className="atlas-ref-meta">
              {publicationLinks.direct.length + publicationLinks.related.length} matching papers
            </span>
          )}

          {publicationLinks.direct.length > 0 && (
            <div className="atlas-species-publication-list">
              <h4>Papers on this species</h4>
              {publicationLinks.direct.map((paper) => (
                <article className="atlas-species-publication" key={`direct-${paper.id}`}>
                  <div className="atlas-row-between">
                    <strong>P{String(paper.id).padStart(3, '0')}</strong>
                    <span className="atlas-species-publication-type">{paper.type}</span>
                  </div>
                  <p className="atlas-species-publication-title">{paper.title || 'Untitled publication'}</p>
                  <p className="atlas-ref-meta">
                    {paper.authors}
                    {paper.venue ? ` · ${paper.venue}` : ''}
                    {paper.year ? ` · ${paper.year}` : ''}
                  </p>
                  {paper.themes.length > 0 && (
                    <div className="atlas-species-publication-themes">
                      {paper.themes.map((theme) => (
                        <span key={theme}>{theme}</span>
                      ))}
                    </div>
                  )}
                  {paper.url ? (
                    <a href={paper.url} target="_blank" rel="noopener noreferrer" className="atlas-link">
                      View publication →
                    </a>
                  ) : (
                    <span className="atlas-species-publication-no-link">No direct link yet</span>
                  )}
                  {paper.species.some((tag) => tag.inferred) && (
                    <span className="atlas-species-publication-review">Inferred species tag · needs review</span>
                  )}
                </article>
              ))}
            </div>
          )}

          {publicationLinks.related.length > 0 && (
            <div className="atlas-species-publication-list">
              <h4>Related group papers</h4>
              {publicationLinks.related.map((paper) => (
                <article className="atlas-species-publication" key={`related-${paper.id}`}>
                  <div className="atlas-row-between">
                    <strong>P{String(paper.id).padStart(3, '0')}</strong>
                    <span className="atlas-species-publication-type">{paper.type}</span>
                  </div>
                  <p className="atlas-species-publication-title">{paper.title || 'Untitled publication'}</p>
                  <p className="atlas-ref-meta">
                    {paper.authors}
                    {paper.venue ? ` · ${paper.venue}` : ''}
                    {paper.year ? ` · ${paper.year}` : ''}
                  </p>
                  {paper.url ? (
                    <a href={paper.url} target="_blank" rel="noopener noreferrer" className="atlas-link">
                      View publication →
                    </a>
                  ) : (
                    <span className="atlas-species-publication-no-link">No direct link yet</span>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* References */}
      <section className="atlas-entry" id="sec-refs">
        {renderEntryTitle('sec-refs-title', `Cited References (${s.paperRefs.length})`)}
        <ol className="atlas-ref-list">
          {s.paperRefs.map(({ label, refId }) => {
            const ref = DATASET.references[refId];
            if (!ref) return null;
            return (
              <li
                key={label}
                id={`ref-${s.id}-${label}`}
                className="atlas-ref"
                data-flash={flashRefId === label}
              >
                <span className="atlas-ref-label">{label}</span>
                <div className="atlas-ref-body">
                  <a
                    href={ref.canonicalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="atlas-ref-citation"
                  >
                    {formatCitation(ref)}
                  </a>
                  <div className="atlas-ref-meta">
                    <VerificationMark status={ref.verification.status} />
                    <span>{safeHostname(ref.canonicalUrl)}</span>
                    {ref.type !== 'journal_article' && (
                      <span className="atlas-plain-tag">{ref.type.replace('_', ' ')}</span>
                    )}
                    {ref.verification.lastVerified && (
                      <span>Checked {ref.verification.lastVerified}</span>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <div className="atlas-disclaimer">
        <p>
          Verify details against the original linked papers before citing or relying on them. For
          research and education only — not medical advice.
        </p>
        {(s.sourceAttribution || s.sourcePdf || s.wikipediaUrl) && (
          <p className="atlas-disclaimer-attr">
            {s.sourceAttribution && <span>{s.sourceAttribution} </span>}
            {s.sourcePdf && (
              <a
                href={s.sourcePdf.url}
                target="_blank"
                rel="noopener noreferrer"
                className="atlas-link"
              >
                {s.sourcePdf.label} (PDF)
              </a>
            )}
            {s.sourcePdf && s.wikipediaUrl && ' · '}
            {s.wikipediaUrl && (
              <a
                href={s.wikipediaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="atlas-link"
              >
                Wikipedia article (CC BY-SA 4.0)
              </a>
            )}
          </p>
        )}
      </div>
    </article>
  );
}
