import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, ChevronDown, Dna, FileCheck2, Gauge, Globe2 } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { DATASET, getReferenceStatusSummary } from '@/lib/dataset';
import { WorldMap } from '@/components/WorldMap';
import { NeutralizationGaps } from '@/components/NeutralizationGaps';
import { OverviewDeepDive } from '@/components/OverviewDeepDive';
import { AppLink } from '@/components/AppLink';
import { Eyebrow, LedgerCell, MeterBar, SectionHeading } from '@/components/atlas';
import { ToneBadge } from '@/components/badges';
import type { BadgeTone } from '@/lib/dataset';
import { getTaxonPaperCount } from '@/lib/publications';

const TOOLTIP_STYLE = {
  background: 'var(--color-background-popover)',
  borderColor: 'var(--color-border)',
  borderRadius: 10,
  color: 'var(--color-text-primary)',
  fontSize: 12,
};

const THERAPEUTIC_STATUS: Record<string, { label: string; tone: BadgeTone }> = {
  approved: { label: 'approved', tone: 'success' },
  clinical_trial: { label: 'clinical trial', tone: 'info' },
  preclinical: { label: 'preclinical', tone: 'neutral' },
  research_tool: { label: 'research tool', tone: 'neutral' },
};

export function OverviewPage() {
  const navigate = useNavigate();
  const [showAllTherapeutics, setShowAllTherapeutics] = useState(false);
  const { stats, species, toxinFamilies, venomTypes, venomGroups, regions, antivenoms } = DATASET;
  const referenceStatus = getReferenceStatusSummary();

  const toxinCounts = toxinFamilies
    .map((tf) => ({
      name: tf.shortName,
      fullName: tf.name,
      count: species.filter((s) => s.toxinFamilyIds.includes(tf.id)).length,
    }))
    .filter((d) => d.count > 0)
    .sort((a, b) => b.count - a.count);

  const venomTypeCounts = venomTypes
    .map((vt) => ({
      name: vt.shortLabel,
      fullName: vt.label,
      count: species.filter((s) => s.primaryVenomTypes.includes(vt.id)).length,
    }))
    .filter((d) => d.count > 0)
    .sort((a, b) => b.count - a.count);

  const avStatus = [
    { name: 'Effective', value: species.filter((s) => s.antivenom.hasEffectiveAntivenom === 'yes').length, color: 'var(--color-success)' },
    { name: 'Partial / Regional Gaps', value: species.filter((s) => s.antivenom.hasEffectiveAntivenom === 'partial').length, color: 'var(--color-warning)' },
    { name: 'No Effective AV', value: species.filter((s) => s.antivenom.hasEffectiveAntivenom === 'no').length, color: 'var(--color-error)' },
    { name: 'Unknown', value: species.filter((s) => s.antivenom.hasEffectiveAntivenom === 'unknown').length, color: 'var(--color-border-emphasized)' },
  ].filter((x) => x.value > 0);

  const therapeuticsList = species.flatMap((s) =>
    (s.therapeutics ?? []).map((tx) => ({
      ...tx,
      speciesName: s.scientificName,
      speciesSlug: s.slug,
      group: s.venomGroup,
    }))
  );

  const activeGroups = new Set(species.map((s) => s.venomGroup));
  const missingAntivenomCount = species.filter((s) => s.antivenom.hasEffectiveAntivenom === 'no').length;

  return (
    <div>
      {/* Console cover */}
      <section className="lab-hero" aria-labelledby="hero-title">
        <div className="lab-hero-copy">
          <Eyebrow>
            <span className="lab-pulse" aria-hidden="true" />
            {stats.venomGroupCount} Taxon Groups · Extensible Schema · Literature-Linked Data
          </Eyebrow>
          <h1 id="hero-title" className="lab-hero-title">
            Venom &amp; Antivenom <span className="lab-hero-em">Knowledge</span> Dashboard
          </h1>
          <p className="lab-hero-lede">
            A structured, literature-linked atlas spanning snakes, spiders, scorpions, cone snails,
            jellyfish, blue-ringed octopuses, venomous lizards, poison frogs, hymenopterans, and
            venomous fish—tracking toxin families, clinical syndromes, antivenom gaps, and
            venom-derived therapeutics.
          </p>
          <div className="lab-hero-actions">
            <Button
              label="Open Explorer"
              variant="primary"
              href="#/explorer"
              endContent={<Icon icon={ArrowRight} size="sm" />}
            />
            <Button label="Add New Species" variant="secondary" href="#/contribute" />
          </div>
        </div>

        <figure className="lab-scan">
          <div className="lab-scan-viewport">
            <img
              src="/images/specimen-scan.png"
              alt="Fluorescent scan of a hooded cobra and a coiled viper glowing in acid-lime contours on black"
            />
            <span className="lab-scan-beam" aria-hidden="true" />
            <span className="lab-scan-corner lab-scan-corner-tl" aria-hidden="true" />
            <span className="lab-scan-corner lab-scan-corner-tr" aria-hidden="true" />
            <span className="lab-scan-corner lab-scan-corner-bl" aria-hidden="true" />
            <span className="lab-scan-corner lab-scan-corner-br" aria-hidden="true" />
            <div className="lab-scan-hud" aria-hidden="true">
              <div className="lab-scan-hud-row">
                <span className="lab-scan-chip">Scan · 01</span>
                <span className="lab-scan-chip">Elapidae / Viperidae</span>
              </div>
              <div className="lab-scan-hud-row">
                <span className="lab-scan-chip lab-scan-chip-live">
                  <span className="lab-pulse" />
                  Live readout
                </span>
                <span className="lab-scan-chip">{stats.speciesCount} specimens</span>
              </div>
            </div>
          </div>
          <figcaption className="lab-scan-caption">
            <span>Specimen plate 01</span>
            <span>Fluorescence view</span>
          </figcaption>
        </figure>
      </section>

      {/* Collection readout */}
      <section aria-label="Collection summary">
        <div className="atlas-ledger">
          <LedgerCell
            icon={<Icon icon={Dna} size="sm" />}
            label="Species Profiled"
            value={stats.speciesCount}
            sub={`${stats.venomGroupCount} taxa · ${stats.familyCount} families`}
          />
          <LedgerCell
            icon={<Icon icon={FileCheck2} size="sm" />}
            label="Reference Metadata Status"
            value={`${referenceStatus.verified} verified · ${referenceStatus.secondary} secondary`}
            sub={`${referenceStatus.withVerificationDate}/${stats.referenceCount} have a verification date`}
          />
          <LedgerCell
            icon={<Icon icon={Globe2} size="sm" />}
            label="Regions Mapped"
            value={stats.regionCount}
            sub={`${antivenoms.length} antivenoms`}
          />
          <LedgerCell
            icon={<Icon icon={Gauge} size="sm" />}
            label="Avg Completeness"
            value={`${stats.avgCompleteness}%`}
            sub={`${missingAntivenomCount} w/o effective AV`}
          />
        </div>
      </section>

      <div className="atlas-sections">
        {/* Neutralization gaps */}
        <NeutralizationGaps species={species} />

        {/* Distribution */}
        <section className="atlas-section" id="overview-distribution" data-spy-section>
          <SectionHeading
            title="Global Species Distribution"
            description={`Geographic footprint across ${stats.regionCount} documented regions and countries`}
            action={<AppLink to="/explorer">Browse all species →</AppLink>}
          />
          <WorldMap
            species={species}
            regions={regions}
            onSelectRegion={(label) => navigate(`/explorer?region=${encodeURIComponent(label)}`)}
          />
        </section>

        {/* Prevalence & coverage */}
        <div className="lab-grid-2" id="overview-coverage" data-spy-section>
          <section className="atlas-section">
            <SectionHeading
              title="Toxin Family Prevalence"
              description="Number of documented species expressing each major toxin family"
            />
            <div
              className="atlas-chart atlas-chart-tall"
              style={{ height: Math.max(256, toxinCounts.length * 26 + 24) }}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={toxinCounts}
                  layout="vertical"
                  margin={{ top: 2, right: 18, bottom: 2, left: 4 }}
                >
                  <CartesianGrid horizontal={false} stroke="var(--color-border)" strokeDasharray="2 4" />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: 'var(--color-text-secondary)' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={84}
                    interval={0}
                    tick={{
                      fontSize: 11,
                      fill: 'var(--color-text-secondary)',
                      fontFamily: 'var(--font-family-code)',
                    }}
                    axisLine={{ stroke: 'var(--color-border)' }}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: 'var(--color-background-muted)', fillOpacity: 0.55 }}
                    formatter={(value: number, _name, item) => [
                      `${value} species`,
                      (item?.payload as { fullName?: string } | undefined)?.fullName ?? 'Species',
                    ]}
                    contentStyle={TOOLTIP_STYLE}
                    labelStyle={{ color: 'var(--color-text-secondary)' }}
                    itemStyle={{ color: 'var(--color-text-primary)' }}
                  />
                  <Bar
                    dataKey="count"
                    fill="var(--color-accent)"
                    radius={[0, 4, 4, 0]}
                    maxBarSize={16}
                    animationDuration={850}
                    animationEasing="ease-out"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="atlas-section">
            <SectionHeading
              title="Antivenom Coverage"
              description="Documented efficacy status per species"
            />
            <div className="atlas-chart atlas-chart-sm">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={avStatus}
                    animationDuration={850}
                    animationEasing="ease-out"
                    dataKey="value"
                    nameKey="name"
                    innerRadius={52}
                    outerRadius={78}
                    paddingAngle={2}
                    startAngle={90}
                    endAngle={-270}
                    stroke="var(--color-background-card)"
                    strokeWidth={2}
                  >
                    {avStatus.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number, name) => [`${value} species`, name]}
                    contentStyle={TOOLTIP_STYLE}
                    itemStyle={{ color: 'var(--color-text-primary)' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="atlas-legend">
              {avStatus.map((item) => (
                <div key={item.name} className="atlas-legend-row">
                  <span className="atlas-legend-item">
                    <span className="atlas-swatch" style={{ background: item.color }} />
                    {item.name}
                  </span>
                  <span className="atlas-legend-value">{item.value}</span>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Syndromes & therapeutics */}
        <div className="lab-grid-2" id="overview-syndromes" data-spy-section>
          <section className="atlas-section">
            <SectionHeading
              title="Venom Syndromes & Types"
              description="Primary clinical/mechanistic classifications represented"
            />
            <div className="atlas-stack-tight">
              {venomTypeCounts.map((vt) => (
                <MeterBar
                  key={vt.name}
                  label={vt.fullName}
                  count={vt.count}
                  total={stats.speciesCount}
                />
              ))}
            </div>
          </section>

          <section className="atlas-section">
            <SectionHeading
              title="Venom-Derived Drugs & Therapeutic Leads"
              description={`${therapeuticsList.length} drug leads and research probes traced to their source species`}
              action={
                therapeuticsList.length > 8 ? (
                  <button
                    type="button"
                    className="atlas-disclosure-btn"
                    aria-expanded={showAllTherapeutics}
                    aria-controls="overview-therapeutics-list"
                    onClick={() => setShowAllTherapeutics((value) => !value)}
                  >
                    {showAllTherapeutics ? 'Show fewer' : `Show all ${therapeuticsList.length}`}
                    <Icon icon={ChevronDown} size="sm" />
                  </button>
                ) : undefined
              }
            />
            {therapeuticsList.length === 0 ? (
              <p className="atlas-prose">No therapeutics catalogued yet.</p>
            ) : (
              <div className="atlas-queue" id="overview-therapeutics-list">
                {(showAllTherapeutics ? therapeuticsList : therapeuticsList.slice(0, 8)).map((tx) => {
                  const status = THERAPEUTIC_STATUS[tx.status] ?? {
                    label: tx.status.replace('_', ' '),
                    tone: 'neutral' as BadgeTone,
                  };
                  return (
                    <div key={`${tx.speciesSlug}-${tx.name}`} className="atlas-queue-row">
                      <span className="atlas-queue-name">
                        <span className="atlas-queue-link">{tx.name}</span>
                        <span className="atlas-queue-meta">
                          <AppLink to={`/species/${tx.speciesSlug}`} className="atlas-latin">
                            {tx.speciesName}
                          </AppLink>{' '}
                          · {tx.indication} · Derived from {tx.sourceToxin}
                        </span>
                      </span>
                      <ToneBadge label={status.label} tone={status.tone} />
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* UniProt & curation */}
        <OverviewDeepDive species={species} />

        {/* Taxa roadmap */}
        <section className="atlas-section" id="overview-taxa" data-spy-section>
          <SectionHeading
            title="Venomous Taxa Roadmap"
            description={`${activeGroups.size} of ${venomGroups.length} taxonomic groups populated — select an active group to filter the Explorer`}
            action={<AppLink to="/contribute">Scaffold a species →</AppLink>}
          />
          <div className="atlas-taxa">
            {(() => {
              const publicationTaxonMap: Record<string, string> = {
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
              const tiles = venomGroups.map((g) => {
                const count = species.filter((s) => s.venomGroup === g.id).length;
                const active = activeGroups.has(g.id);
                const publicationTaxon = publicationTaxonMap[g.id];
                const paperCount = publicationTaxon ? getTaxonPaperCount(publicationTaxon) : 0;
                const body = (
                  <>
                    <span className="atlas-taxon-name">{g.pluralLabel}</span>
                    <span className="atlas-taxon-status">
                      {active ? `${count} species active` : 'Schema ready'}
                      {publicationTaxon && paperCount > 0 ? ` · ${paperCount} papers` : ''}
                      {' →'}
                    </span>
                  </>
                );
                return publicationTaxon ? (
                  <a
                    key={g.id}
                    href={`#/publications?taxon=${encodeURIComponent(publicationTaxon)}`}
                    className="atlas-taxon"
                    data-active="true"
                  >
                    {body}
                  </a>
                ) : active ? (
                  <a
                    key={g.id}
                    href={`#/explorer?group=${encodeURIComponent(g.id)}`}
                    className="atlas-taxon"
                    data-active="true"
                  >
                    {body}
                  </a>
                ) : (
                  <div key={g.id} className="atlas-taxon" data-active="false">
                    {body}
                  </div>
                );
              });
              const extraTaxa = [
                'Other Arthropods',
                'Other Invertebrates',
                'Venomous Mammals',
                'Multi-taxon',
                'General Pharmacology',
              ];
              return [
                ...tiles,
                ...extraTaxa.map((taxon) => (
                  <a
                    key={taxon}
                    href={`#/publications?taxon=${encodeURIComponent(taxon)}`}
                    className="atlas-taxon"
                    data-active="true"
                  >
                    <span className="atlas-taxon-name">{taxon}</span>
                    <span className="atlas-taxon-status">
                      {getTaxonPaperCount(taxon)} papers →
                    </span>
                  </a>
                )),
              ];
            })()}
          </div>
        </section>
      </div>
    </div>
  );
}
