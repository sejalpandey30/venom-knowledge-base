import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  GitCompare,
  Maximize2,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import type { CompiledSpecies } from '@/schemas';
import {
  DATASET,
  formatCitation,
  getAntivenomMap,
  getFamilyClass,
  getRefLabelMap,
  getToxinMap,
  getVenomTypeClass,
  getVenomTypeMap,
  getVerificationBadgeMeta,
  safeHostname,
} from '@/lib/dataset';
import { speciesToBibTeX, speciesToMarkdown, triggerDownload } from '@/lib/export';
import { HighlightText } from '@/components/HighlightText';
import { WorldMap } from '@/components/WorldMap';

interface SpeciesProfileViewProps {
  species: CompiledSpecies;
  highlightTerms?: string[];
  onBack?: () => void;
  showOpenFullLink?: boolean;
}

const CHART_COLORS = ['#0f6e56', '#2b5cb0', '#9a4a12', '#6b3ea8', '#0d6e78', '#b85c24'];

export function SpeciesProfileView({
  species: s,
  highlightTerms = [],
  onBack,
  showOpenFullLink = false,
}: SpeciesProfileViewProps) {
  const [copied, setCopied] = useState(false);
  const [flashRefId, setFlashRefId] = useState<string | null>(null);

  const refLabelMap = useMemo(() => getRefLabelMap(s), [s]);
  const toxinMap = useMemo(() => getToxinMap(), []);
  const venomTypeMap = useMemo(() => getVenomTypeMap(), []);
  const antivenomMap = useMemo(() => getAntivenomMap(), []);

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
      <span className="inline-flex flex-wrap gap-1 ml-1 align-middle">
        {refIds.map((id) => {
          const label = refLabelMap.get(id) ?? id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => jumpToRef(id)}
              title={`Jump to reference ${label}`}
              className="text-[11px] font-semibold px-1.5 py-0 rounded border cursor-pointer transition-colors"
              style={{ borderColor: 'var(--acc)', color: 'var(--acc)', background: 'transparent' }}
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
    value:
      q.percentage !== undefined
        ? q.percentage
        : q.minPct !== undefined && q.maxPct !== undefined
        ? (q.minPct + q.maxPct) / 2
        : 0,
    display:
      q.percentage !== undefined
        ? `${q.percentage}%`
        : `${q.minPct ?? '?'}–${q.maxPct ?? '?'}%`,
  }));

  const avStatusBadge = (() => {
    switch (s.antivenom.hasEffectiveAntivenom) {
      case 'yes':
        return { label: 'Effective AV available', cls: 'kb-tag' };
      case 'partial':
        return { label: 'Partial / regional gaps', cls: 'kb-tag kb-tag-warn' };
      case 'no':
        return { label: 'No effective AV', cls: 'kb-tag kb-tag-danger' };
      default:
        return { label: 'AV status unknown', cls: 'kb-tag kb-tag-plain' };
    }
  })();

  const sections = [
    ['sec-dist', 'Distribution'],
    ['sec-comp', 'Composition'],
    ...(s.toxicology && (s.toxicology.ld50.length > 0 || s.toxicology.venomYield || s.toxicology.estimatedHumanLethalDose || s.toxicology.untreatedMortality)
      ? [['sec-tox', 'Toxicology']]
      : []),
    ...(s.genome ? [['sec-gen', 'Genome']] : []),
    ...(s.clinical ? [['sec-clin', 'Clinical']] : []),
    ...((s.therapeutics ?? []).length > 0 ? [['sec-rx', 'Therapeutics']] : []),
    ['sec-av', 'Antivenom'],
    ['sec-refs', `References (${s.paperRefs.length})`],
  ];

  return (
    <div className="kb-card p-5 sm:p-7 space-y-6">
      {onBack && (
        <button type="button" onClick={onBack} className="kb-btn lg:hidden">
          <ArrowLeft size={14} /> All species
        </button>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="kb-tag kb-tag-plain capitalize">{s.venomGroup.replace('_', ' ')}</span>
            <span className={getFamilyClass(s.taxonomy.family)}>{s.taxonomy.family}</span>
            {s.taxonomy.whoCategory !== 'not_applicable' && (
              <span className="kb-tag kb-tag-plain">WHO Cat {s.taxonomy.whoCategory}</span>
            )}
            {(s.iucnStatus ?? s.fieldGuide?.iucnStatus) && (
              <span
                className={
                  (s.iucnStatus ?? s.fieldGuide?.iucnStatus) === 'Vulnerable'
                    ? 'kb-tag kb-tag-warn'
                    : (s.iucnStatus ?? s.fieldGuide?.iucnStatus) === 'Endangered' ||
                      (s.iucnStatus ?? s.fieldGuide?.iucnStatus) === 'Critically Endangered'
                    ? 'kb-tag kb-tag-danger'
                    : 'kb-tag kb-tag-plain'
                }
              >
                IUCN: {s.iucnStatus ?? s.fieldGuide?.iucnStatus}
              </span>
            )}
            <span className={avStatusBadge.cls}>{avStatusBadge.label}</span>
            {s.uniprotData && s.uniprotData.reviewedVenomProteins > 0 && (
              <span className="kb-tag kb-tag-info">
                UniProt: {s.uniprotData.reviewedVenomProteins} reviewed
              </span>
            )}
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold italic tracking-tight m-0">
            {s.scientificName}
          </h2>
          <div className="text-sm mt-0.5" style={{ color: 'var(--mute)' }}>
            {s.commonNames.join(' · ')}
            {s.taxonomy.ncbiTaxId && (
              <span className="ml-2 text-xs">· NCBI TaxID {s.taxonomy.ncbiTaxId}</span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {showOpenFullLink && (
            <Link to={`/species/${s.slug}`} className="kb-btn no-underline" title="Open full page view">
              <Maximize2 size={13} /> Full page
            </Link>
          )}
          <Link to={`/compare?ids=${s.slug}`} className="kb-btn no-underline">
            <GitCompare size={13} /> Compare
          </Link>
          <button type="button" onClick={handleCopyMd} className="kb-btn">
            {copied ? <Check size={13} /> : <Copy size={13} />}
            {copied ? 'Copied MD' : 'Copy MD'}
          </button>
          <button
            type="button"
            onClick={() => triggerDownload(`${s.slug}.json`, JSON.stringify(s, null, 2), 'application/json')}
            className="kb-btn"
            title="Download structured JSON record"
          >
            <Download size={13} /> JSON
          </button>
          <button
            type="button"
            onClick={() => triggerDownload(`${s.slug}.bib`, speciesToBibTeX(s, DATASET.references))}
            className="kb-btn"
            title="Export BibTeX citations"
          >
            <Download size={13} /> BibTeX
          </button>
        </div>
      </div>

      {/* Tags */}
      <div className="flex flex-wrap gap-1.5">
        {s.primaryVenomTypes.map((vt) => {
          const meta = venomTypeMap.get(vt);
          return (
            <span key={vt} className={getVenomTypeClass(meta?.colorToken ?? '')}>
              {meta?.label ?? vt}
            </span>
          );
        })}
        {s.toxinFamilyIds.map((id) => (
          <Link key={id} to={`/toxins#${id}`} className="kb-tag no-underline hover:opacity-80">
            {toxinMap.get(id)?.shortName ?? id}
          </Link>
        ))}
        {s.regions.map((r) => (
          <span key={r} className="kb-tag kb-tag-plain">{r}</span>
        ))}
      </div>

      {/* Summary Lead */}
      <div
        className="rounded-lg p-4 text-sm leading-relaxed"
        style={{ background: 'var(--acc2)', borderLeft: '3px solid var(--acc)' }}
      >
        <HighlightText text={s.summary} terms={highlightTerms} />
      </div>

      {/* Completeness Bar */}
      <div className="rounded-lg border p-3.5" style={{ borderColor: 'var(--line)' }}>
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="font-semibold">Profile Completeness</span>
          <span style={{ color: 'var(--acc)' }}>
            <strong>{s.completeness.score}%</strong> · {s.verifiedRefCount}/{s.totalRefCount} verified refs
          </span>
        </div>
        <div className="h-2 rounded-full overflow-hidden mb-2.5" style={{ background: 'var(--surface-alt)' }}>
          <div
            className="h-full rounded-full"
            style={{ width: `${s.completeness.score}%`, background: 'var(--acc)' }}
          />
        </div>
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          {(
            [
              ['Taxonomy', s.completeness.taxonomy],
              ['Distribution', s.completeness.distribution],
              ['Composition', s.completeness.composition],
              ['Quantified %', s.completeness.quantifiedProteome],
              ['Clinical', s.completeness.clinical],
              ['Genome', s.completeness.genome],
              ['Antivenom', s.completeness.antivenom],
              ['Refs ≥75%', s.completeness.verifiedRefs],
            ] as Array<[string, boolean]>
          ).map(([label, ok]) => (
            <span
              key={label}
              className="px-2 py-0.5 rounded-full border"
              style={{
                borderColor: ok ? 'var(--acc)' : 'var(--line)',
                color: ok ? 'var(--acc)' : 'var(--mute)',
                background: ok ? 'var(--acc2)' : 'transparent',
              }}
            >
              {ok ? '✓' : '○'} {label}
            </span>
          ))}
        </div>
      </div>

      {/* Section TOC */}
      <div className="flex flex-wrap gap-1.5 border-b pb-3" style={{ borderColor: 'var(--line)' }}>
        {sections.map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            className="text-xs font-medium px-2.5 py-1 rounded-md border-0 cursor-pointer transition-colors"
            style={{ background: 'var(--surface-alt)', color: 'var(--acc)' }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Distribution */}
      <section id="sec-dist" className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider m-0" style={{ color: 'var(--mute)' }}>
          Distribution
        </h3>
        <p className="text-sm m-0">
          <HighlightText text={s.distribution.text} terms={highlightTerms} />
          {renderCites(s.distribution.refIds)}
        </p>
        <div className="rounded-lg border p-3" style={{ borderColor: 'var(--line)' }}>
          <WorldMap
            species={DATASET.species}
            regions={DATASET.regions}
            highlightRegionLabels={s.regions}
            compact
          />
        </div>
      </section>

      {/* Field Guide & Natural History (when populated) */}
      {s.fieldGuide && (
        <section className="rounded-lg border p-4 space-y-2.5" style={{ borderColor: 'var(--line)', background: 'var(--surface-alt)' }}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider m-0" style={{ color: 'var(--mute)' }}>
              Natural History &amp; Identification
            </h3>
            {s.fieldGuide.iucnStatus && (
              <span className="kb-tag kb-tag-plain">IUCN: {s.fieldGuide.iucnStatus}</span>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            {s.fieldGuide.authority && (
              <div>
                <div className="font-semibold" style={{ color: 'var(--mute)' }}>Authority</div>
                <div>{s.fieldGuide.authority}</div>
              </div>
            )}
            {s.fieldGuide.fangType && (
              <div>
                <div className="font-semibold" style={{ color: 'var(--mute)' }}>Fang Type</div>
                <div>{s.fieldGuide.fangType}</div>
              </div>
            )}
            {s.fieldGuide.activity && (
              <div>
                <div className="font-semibold" style={{ color: 'var(--mute)' }}>Activity</div>
                <div>{s.fieldGuide.activity}</div>
              </div>
            )}
            {s.fieldGuide.maxLength && (
              <div>
                <div className="font-semibold" style={{ color: 'var(--mute)' }}>Approx. Max Length</div>
                <div>{s.fieldGuide.maxLength}</div>
              </div>
            )}
          </div>
          {s.fieldGuide.habitat && (
            <div className="text-xs">
              <strong style={{ color: 'var(--mute)' }}>Habitat:</strong> {s.fieldGuide.habitat}
            </div>
          )}
          {(s.fieldGuide.lookAlikes ?? []).length > 0 && (
            <div className="text-xs">
              <strong style={{ color: 'var(--mute)' }}>Common look-alikes:</strong> {s.fieldGuide.lookAlikes.join(', ')}
            </div>
          )}
          {s.fieldGuide.medicalTier && (
            <div className="text-xs">
              <strong style={{ color: 'var(--mute)' }}>Medical tier:</strong> {s.fieldGuide.medicalTier}
            </div>
          )}
        </section>
      )}

      {/* Composition */}
      <section id="sec-comp" className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider m-0" style={{ color: 'var(--mute)' }}>
          Venom Composition
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--line)', color: 'var(--mute)' }}>
                <th className="text-left py-2 pr-3 font-semibold text-xs">Population / Scope</th>
                <th className="text-left py-2 pr-3 font-semibold text-xs">Finding</th>
                <th className="text-left py-2 font-semibold text-xs whitespace-nowrap">Source</th>
              </tr>
            </thead>
            <tbody>
              {s.composition.map((c, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid var(--line)' }}>
                  <td className="py-2.5 pr-3 font-semibold align-top whitespace-nowrap text-xs sm:text-sm">
                    {c.population}
                  </td>
                  <td className="py-2.5 pr-3 align-top">
                    <HighlightText text={c.finding} terms={highlightTerms} />
                  </td>
                  <td className="py-2.5 align-top whitespace-nowrap">{renderCites(c.refIds)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {quantifiedChartData.length > 0 && (
          <div className="rounded-lg border p-4" style={{ borderColor: 'var(--line)' }}>
            <div className="text-xs font-semibold mb-2">
              Quantified Toxin Abundance (reported values from cited studies)
            </div>
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={quantifiedChartData} layout="vertical" margin={{ left: 12, right: 24, top: 4, bottom: 4 }}>
                  <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: 'var(--mute)' }} />
                  <YAxis type="category" dataKey="label" width={110} tick={{ fontSize: 11, fill: 'var(--ink)' }} />
                  <Tooltip
                    formatter={(val: number) => [`${val}%`, 'Reported share']}
                    contentStyle={{
                      background: 'var(--surface)',
                      borderColor: 'var(--line)',
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="value" radius={[0, 5, 5, 0]}>
                    {quantifiedChartData.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {s.notableToxins.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="font-semibold" style={{ color: 'var(--mute)' }}>Notable toxins:</span>
            {s.notableToxins.map((nt) => (
              <span key={nt} className="kb-tag kb-tag-plain">{nt}</span>
            ))}
          </div>
        )}
      </section>

      {/* Toxicology & Lethality */}
      {s.toxicology && (s.toxicology.ld50.length > 0 || s.toxicology.venomYield || s.toxicology.estimatedHumanLethalDose || s.toxicology.untreatedMortality) && (
        <section id="sec-tox" className="rounded-lg border p-4 space-y-3" style={{ borderColor: 'var(--line)', background: 'var(--surface-alt)' }}>
          <h3 className="text-xs font-bold uppercase tracking-wider m-0" style={{ color: 'var(--mute)' }}>
            Toxicology &amp; Lethality Metrics
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            {s.toxicology.venomYield && (
              <div className="rounded-md border p-2.5" style={{ borderColor: 'var(--line)', background: 'var(--surface)' }}>
                <div className="font-semibold mb-0.5" style={{ color: 'var(--mute)' }}>Venom Yield</div>
                <div>{s.toxicology.venomYield}</div>
              </div>
            )}
            {s.toxicology.estimatedHumanLethalDose && (
              <div className="rounded-md border p-2.5" style={{ borderColor: 'var(--line)', background: 'var(--surface)' }}>
                <div className="font-semibold mb-0.5" style={{ color: 'var(--mute)' }}>Est. Human Lethal Dose</div>
                <div>{s.toxicology.estimatedHumanLethalDose}</div>
              </div>
            )}
            {s.toxicology.untreatedMortality && (
              <div className="rounded-md border p-2.5" style={{ borderColor: 'var(--line)', background: 'var(--surface)' }}>
                <div className="font-semibold mb-0.5" style={{ color: 'var(--mute)' }}>Untreated Mortality</div>
                <div>{s.toxicology.untreatedMortality}</div>
              </div>
            )}
          </div>
          {s.toxicology.ld50.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--line)', color: 'var(--mute)' }}>
                    <th className="text-left py-1.5 pr-3 font-semibold">Reported LD50</th>
                    <th className="text-left py-1.5 pr-3 font-semibold">Route</th>
                    <th className="text-left py-1.5 pr-3 font-semibold">Model / Note</th>
                    <th className="text-left py-1.5 font-semibold">Source</th>
                  </tr>
                </thead>
                <tbody>
                  {s.toxicology.ld50.map((entry, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid var(--line)' }}>
                      <td className="py-1.5 pr-3 font-semibold">{entry.value}</td>
                      <td className="py-1.5 pr-3">{entry.route ?? '—'}</td>
                      <td className="py-1.5 pr-3">
                        {[entry.model, entry.note].filter(Boolean).join(' · ') || '—'}
                      </td>
                      <td className="py-1.5 whitespace-nowrap">{renderCites(entry.refIds)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="text-[11px]" style={{ color: 'var(--mute)' }}>
            LD50 and lethal dose figures vary widely across populations, venom preparation methods, routes, and assay models; treat as comparative reference ranges only.
          </div>
        </section>
      )}

      {/* Genome (accurate per-claim citations — fixes prototype S3 bug!) */}
      {s.genome && (
        <section id="sec-gen" className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider m-0" style={{ color: 'var(--mute)' }}>
            Genome &amp; Gene Families
            {s.genome.assemblyStatus && (
              <span className="ml-2 font-normal normal-case">({s.genome.assemblyStatus}-level)</span>
            )}
          </h3>
          <p className="text-sm m-0">
            <HighlightText text={s.genome.text} terms={highlightTerms} />
            {renderCites(s.genome.refIds)}
          </p>
        </section>
      )}

      {/* Clinical */}
      {s.clinical && (
        <section id="sec-clin" className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider m-0" style={{ color: 'var(--mute)' }}>
              Clinical Picture
            </h3>
            {s.clinical.onset && (
              <span className="kb-tag kb-tag-info">Onset: {s.clinical.onset}</span>
            )}
            {s.clinical.needsDetail && (
              <span className="kb-tag kb-tag-warn">Needs expansion</span>
            )}
          </div>
          <p className="text-sm m-0">
            <HighlightText text={s.clinical.summary} terms={highlightTerms} />
            {renderCites(s.clinical.refIds)}
          </p>
          {s.clinical.bedsideFindings && (
            <div
              className="rounded-lg border px-3 py-2 text-xs"
              style={{ borderColor: 'var(--line)', background: 'var(--surface-alt)' }}
            >
              <strong>Typical lab / bedside findings:</strong> {s.clinical.bedsideFindings}
            </div>
          )}
          {s.clinical.symptoms.length > 0 && (
            <ul className="list-disc pl-5 text-sm space-y-1 m-0">
              {s.clinical.symptoms.map((sym) => (
                <li key={sym}>{sym}</li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* Therapeutics & Drug Discovery */}
      {(s.therapeutics ?? []).length > 0 && (
        <section id="sec-rx" className="space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider m-0" style={{ color: 'var(--mute)' }}>
            Venom-Derived Therapeutics &amp; Research Probes
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {s.therapeutics.map((tx) => (
              <div
                key={tx.name}
                className="rounded-lg border p-3.5 space-y-1"
                style={{ borderColor: 'var(--line)', background: 'var(--surface-alt)' }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-sm">{tx.name}</span>
                  <span
                    className={
                      tx.status === 'approved'
                        ? 'kb-tag'
                        : tx.status === 'clinical_trial'
                        ? 'kb-tag kb-tag-info'
                        : 'kb-tag kb-tag-plain'
                    }
                  >
                    {tx.status.replace('_', ' ')}
                  </span>
                </div>
                <div className="text-xs" style={{ color: 'var(--mute)' }}>
                  Derived from: <strong>{tx.sourceToxin}</strong>
                </div>
                <div className="text-xs">
                  {tx.indication}
                  {renderCites(tx.refIds)}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Antivenom */}
      <section id="sec-av" className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider m-0" style={{ color: 'var(--mute)' }}>
          Antivenom Coverage &amp; Gaps
        </h3>
        {s.antivenom.coveredByIds.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {s.antivenom.coveredByIds.map((id) => (
              <Link key={id} to="/antivenoms" className="kb-tag kb-tag-info no-underline">
                {antivenomMap.get(id)?.name ?? id}
              </Link>
            ))}
          </div>
        )}
        <ul className="space-y-2 pl-0 list-none m-0">
          {s.antivenom.notes.map((n, idx) => (
            <li
              key={idx}
              className="text-sm rounded-lg border px-3.5 py-2.5"
              style={{
                borderColor: n.evidenceType === 'gap' ? 'var(--warn)' : 'var(--line)',
                background: n.evidenceType === 'gap' ? 'var(--warn-bg)' : 'transparent',
              }}
            >
              <span className="capitalize text-[10.5px] font-bold uppercase tracking-wide mr-2" style={{ color: n.evidenceType === 'gap' ? 'var(--warn)' : 'var(--mute)' }}>
                {n.evidenceType.replace('_', ' ')}
              </span>
              <HighlightText text={n.text} terms={highlightTerms} />
              {renderCites(n.refIds)}
            </li>
          ))}
        </ul>
      </section>

      {/* External Databases */}
      {s.externalLinks.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider m-0" style={{ color: 'var(--mute)' }}>
            External Databases
          </h3>
          <div className="flex flex-wrap gap-2">
            {s.externalLinks.map((link) => (
              <a
                key={link.url}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="kb-btn text-xs no-underline"
              >
                {link.label} <ExternalLink size={12} />
              </a>
            ))}
          </div>
        </section>
      )}

      {/* References */}
      <section id="sec-refs" className="space-y-2">
        <h3 className="text-xs font-bold uppercase tracking-wider m-0" style={{ color: 'var(--mute)' }}>
          Cited References ({s.paperRefs.length})
        </h3>
        <ol className="list-none p-0 m-0 divide-y" style={{ borderColor: 'var(--line)' }}>
          {s.paperRefs.map(({ label, refId }) => {
            const ref = DATASET.references[refId];
            if (!ref) return null;
            const badge = getVerificationBadgeMeta(ref.verification.status);
            const isFlashing = flashRefId === label;
            return (
              <li
                key={label}
                id={`ref-${s.id}-${label}`}
                className="py-3 px-2 rounded-md flex gap-3 transition-colors"
                style={isFlashing ? { background: 'var(--acc2)' } : undefined}
              >
                <span className="font-bold text-xs w-7 shrink-0 pt-0.5" style={{ color: 'var(--acc)' }}>
                  {label}
                </span>
                <div className="text-xs sm:text-sm min-w-0 flex-1 space-y-1">
                  <a
                    href={ref.canonicalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium no-underline hover:underline"
                    style={{ color: 'var(--ink)' }}
                  >
                    {formatCitation(ref)}
                  </a>
                  <div className="flex flex-wrap items-center gap-2 text-[11px]" style={{ color: 'var(--mute)' }}>
                    <span className={badge.className}>{badge.label}</span>
                    <span>{safeHostname(ref.canonicalUrl)}</span>
                    {ref.type !== 'journal_article' && (
                      <span className="kb-tag kb-tag-plain capitalize">{ref.type}</span>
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

      <div
        className="rounded-lg p-3 text-xs space-y-1.5"
        style={{ background: 'var(--warn-bg)', color: 'var(--warn)' }}
      >
        <div>
          Verify details against the original linked papers before citing or relying on them. For research and education only — not medical advice.
        </div>
        {(s.sourceAttribution || s.wikipediaUrl) && (
          <div className="pt-1 border-t" style={{ borderColor: 'rgba(154, 74, 18, 0.25)', color: 'var(--ink)' }}>
            {s.sourceAttribution && <span>{s.sourceAttribution} </span>}
            {s.sourcePdf && (
              <a
                href={s.sourcePdf.url}
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-medium mr-3"
                style={{ color: 'var(--acc)' }}
              >
                {s.sourcePdf.label} (PDF)
              </a>
            )}
            {s.wikipediaUrl && (
              <a
                href={s.wikipediaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-medium"
                style={{ color: 'var(--acc)' }}
              >
                Wikipedia article (CC BY-SA 4.0)
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
