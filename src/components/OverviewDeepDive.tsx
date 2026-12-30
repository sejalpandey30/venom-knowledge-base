import { useState, type KeyboardEvent } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChevronDown } from 'lucide-react';
import { Icon } from '@astryxdesign/core/Icon';
import { AppLink } from '@/components/AppLink';
import { SectionHeading } from '@/components/atlas';
import { ToneBadge } from '@/components/badges';
import type { CompiledSpecies } from '@/schemas';

const TOOLTIP_STYLE = {
  background: 'var(--color-background-popover)',
  borderColor: 'var(--color-border)',
  borderRadius: 10,
  color: 'var(--color-text-primary)',
  fontSize: 12,
};

type DeepDiveTab = 'uniprot' | 'curation';

const TABS: { id: DeepDiveTab; label: string }[] = [
  { id: 'uniprot', label: 'UniProt proteins' },
  { id: 'curation', label: 'Curation queue' },
];

interface OverviewDeepDiveProps {
  species: CompiledSpecies[];
}

/**
 * Deeper analytics are folded behind a disclosure and split across tabs so the
 * Overview keeps its top-level rhythm.
 */
export function OverviewDeepDive({ species }: OverviewDeepDiveProps) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<DeepDiveTab>('uniprot');

  const topUniprot = [...species]
    .filter((s) => (s.uniprotData?.reviewedVenomProteins ?? 0) > 0)
    .sort(
      (a, b) =>
        (b.uniprotData?.reviewedVenomProteins ?? 0) - (a.uniprotData?.reviewedVenomProteins ?? 0)
    )
    .slice(0, 10)
    .map((s) => ({
      name: `${s.scientificName.split(' ')[0][0]}. ${s.scientificName.split(' ')[1]}`,
      fullName: s.scientificName,
      count: s.uniprotData?.reviewedVenomProteins ?? 0,
      slug: s.slug,
    }));

  const lowestCompleteness = [...species]
    .sort((a, b) => a.completeness.score - b.completeness.score)
    .slice(0, 5);

  const focusTab = (id: DeepDiveTab) => {
    setTab(id);
    document.getElementById(`deepdive-tab-${id}`)?.focus();
  };

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % TABS.length;
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + TABS.length) % TABS.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = TABS.length - 1;
    else return;

    event.preventDefault();
    focusTab(TABS[nextIndex].id);
  };

  return (
    <section
      id="overview-deep-dive"
      className="atlas-section atlas-deepdive"
      data-spy-section
      aria-labelledby="overview-deep-dive-title"
    >
      <SectionHeading
        id="overview-deep-dive-title"
        title="Deep-Dive Analytics"
        description="UniProt-reviewed protein coverage and the profiles that most need curation, folded away to keep the Overview scannable."
        action={
          <button
            type="button"
            className="atlas-disclosure-btn"
            aria-expanded={open}
            aria-controls="overview-deep-dive-panel"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? 'Hide deeper analytics' : 'Show deeper analytics'}
            <Icon icon={ChevronDown} size="sm" />
          </button>
        }
      />

      <div id="overview-deep-dive-panel" className="atlas-deepdive-panel" hidden={!open}>
        <div className="atlas-tabs" role="tablist" aria-label="Deep-dive analytics views">
          {TABS.map((item, index) => (
            <button
              key={item.id}
              id={`deepdive-tab-${item.id}`}
              type="button"
              role="tab"
              className="atlas-tab"
              aria-selected={tab === item.id}
              aria-controls={`deepdive-panel-${item.id}`}
              tabIndex={tab === item.id ? 0 : -1}
              onClick={() => setTab(item.id)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div
          id="deepdive-panel-uniprot"
          role="tabpanel"
          aria-labelledby="deepdive-tab-uniprot"
          className="atlas-tabpanel"
          hidden={tab !== 'uniprot'}
        >
          <div className="atlas-tabpanel-head">
            <h3 className="atlas-tabpanel-title">Reviewed Venom Proteins</h3>
            <p className="atlas-tabpanel-desc">
              Top 10 species by live reviewed toxin and venom protein entries in UniProtKB
              (Tox-Prot).
            </p>
          </div>
          {topUniprot.length === 0 ? (
            <p className="atlas-prose">No UniProt records linked yet.</p>
          ) : open && tab === 'uniprot' ? (
            <div
              className="atlas-chart atlas-chart-tall"
              style={{ height: Math.max(240, topUniprot.length * 24 + 24) }}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={topUniprot}
                  layout="vertical"
                  margin={{ top: 2, right: 18, bottom: 2, left: 4 }}
                >
                  <CartesianGrid
                    horizontal={false}
                    stroke="var(--color-border)"
                    strokeDasharray="2 4"
                  />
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
                      fontStyle: 'italic',
                    }}
                    axisLine={{ stroke: 'var(--color-border)' }}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: 'var(--color-background-muted)', fillOpacity: 0.55 }}
                    formatter={(value: number, _name, item) => [
                      `${value} reviewed proteins`,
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
                    maxBarSize={14}
                    animationDuration={850}
                    animationEasing="ease-out"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : null}
        </div>

        <div
          id="deepdive-panel-curation"
          role="tabpanel"
          aria-labelledby="deepdive-tab-curation"
          className="atlas-tabpanel"
          hidden={tab !== 'curation'}
        >
          <div className="atlas-tabpanel-head">
            <h3 className="atlas-tabpanel-title">Curation Priority Queue</h3>
            <p className="atlas-tabpanel-desc">
              Profiles with the lowest auto-computed completeness scores — good targets for
              clinical or proteomic enrichment.
            </p>
          </div>
          <div className="atlas-queue">
            {lowestCompleteness.map((s, index) => (
              <div key={s.id} className="atlas-queue-row">
                <span className="atlas-queue-rank">{String(index + 1).padStart(2, '0')}</span>
                <div className="atlas-queue-name">
                  <AppLink to={`/species/${s.slug}`} className="atlas-queue-link">
                    {s.scientificName}
                  </AppLink>
                  <span className="atlas-queue-meta">
                    {s.commonNames[0]} · Missing:{' '}
                    {[
                      !s.completeness.clinical && 'clinical',
                      !s.completeness.quantifiedProteome && 'quantified %',
                      !s.completeness.genome && 'genome',
                    ]
                      .filter(Boolean)
                      .join(', ') || 'minor details'}
                  </span>
                </div>
                <ToneBadge label={`${s.completeness.score}%`} tone="warning" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
