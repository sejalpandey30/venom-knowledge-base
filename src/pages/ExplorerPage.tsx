import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, Search } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { Code } from '@astryxdesign/core/Code';
import { Heading } from '@astryxdesign/core/Heading';
import { Icon } from '@astryxdesign/core/Icon';
import { Kbd } from '@astryxdesign/core/Kbd';
import { Selector } from '@astryxdesign/core/Selector';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { ToggleButton } from '@astryxdesign/core/ToggleButton';
import {
  DATASET,
  getToxinMap,
  getVenomGroupMap,
  getVenomTypeMap,
} from '@/lib/dataset';
import { speciesListToCsv, triggerDownload } from '@/lib/export';
import { expandQueryTerms, scoreSpecies } from '@/lib/search';
import { HighlightText } from '@/components/HighlightText';
import { SpeciesProfileView } from '@/components/SpeciesProfileView';
import { AppLink } from '@/components/AppLink';
import { FamilyBadge, VenomTypeBadge } from '@/components/badges';
import { getSpeciesPublicationLinks } from '@/lib/publications';

export function ExplorerPage() {
  const [params, setParams] = useSearchParams();
  const inputRef = useRef<HTMLInputElement>(null);
  const detailRef = useRef<HTMLElement>(null);

  const [q, setQ] = useState(params.get('q') ?? '');
  const [group, setGroup] = useState(params.get('group') ?? '');
  const [family, setFamily] = useState(params.get('family') ?? '');
  const [region, setRegion] = useState(params.get('region') ?? '');
  const [toxin, setToxin] = useState(params.get('toxin') ?? '');
  const [venomType, setVenomType] = useState(params.get('venom') ?? '');
  const [avStatus, setAvStatus] = useState(params.get('av') ?? '');
  const [sort, setSort] = useState<'rel' | 'az' | 'papers' | 'score'>('rel');
  const [selSlug, setSelSlug] = useState<string | null>(params.get('species') ?? null);

  const toxinMap = useMemo(() => getToxinMap(), []);
  const venomTypeMap = useMemo(() => getVenomTypeMap(), []);
  const venomGroupMap = useMemo(() => getVenomGroupMap(), []);

  const options = useMemo(() => {
    const groups = Array.from(new Set(DATASET.species.map((s) => s.venomGroup))).sort();
    const families = Array.from(new Set(DATASET.species.map((s) => s.taxonomy.family))).sort();
    const regions = Array.from(new Set(DATASET.species.flatMap((s) => s.regions))).sort();
    const toxins = Array.from(new Set(DATASET.species.flatMap((s) => s.toxinFamilyIds))).sort();
    const venomTypes = Array.from(new Set(DATASET.species.flatMap((s) => s.primaryVenomTypes))).sort();
    return { groups, families, regions, toxins, venomTypes };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (e.key === '/' && tag !== 'input' && tag !== 'select' && tag !== 'textarea') {
        e.preventDefault();
        inputRef.current?.focus();
      } else if (e.key === 'Escape' && document.activeElement === inputRef.current) {
        setQ('');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const terms = useMemo(() => expandQueryTerms(q), [q]);

  const results = useMemo(() => {
    const items = DATASET.species
      .filter((s) => {
        if (group && s.venomGroup !== group) return false;
        if (family && s.taxonomy.family !== family) return false;
        if (region && !s.regions.includes(region)) return false;
        if (toxin && !s.toxinFamilyIds.includes(toxin)) return false;
        if (venomType && !s.primaryVenomTypes.includes(venomType)) return false;
        if (avStatus && s.antivenom.hasEffectiveAntivenom !== avStatus) return false;
        return true;
      })
      .map((s) => {
        const { score, snippet } = scoreSpecies(s, terms, DATASET.references);
        return { species: s, score, snippet };
      })
      .filter((r) => r.score > 0);

    items.sort((a, b) => {
      if (sort === 'az') return a.species.scientificName.localeCompare(b.species.scientificName);
      if (sort === 'papers') return b.species.paperRefs.length - a.species.paperRefs.length || a.species.scientificName.localeCompare(b.species.scientificName);
      if (sort === 'score') return b.species.completeness.score - a.species.completeness.score || a.species.scientificName.localeCompare(b.species.scientificName);
      return b.score - a.score || a.species.scientificName.localeCompare(b.species.scientificName);
    });
    return items;
  }, [group, family, region, toxin, venomType, avStatus, terms, sort]);

  const selected = useMemo(
    () => DATASET.species.find((s) => s.slug === selSlug) ?? null,
    [selSlug]
  );

  const selectSpecies = (slug: string | null) => {
    setSelSlug(slug);
    const next = new URLSearchParams(params);
    if (slug) next.set('species', slug);
    else next.delete('species');
    setParams(next, { replace: true });

    if (!slug) return;
    const pane = detailRef.current;
    if (!pane) return;
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const isStacked = window.matchMedia?.('(max-width: 1023.98px)').matches;
    // Stacked layouts swap the list for the profile; on desktop only pull a
    // deeply-scrolled profile back to its top so the sticky list stays put.
    if (isStacked || pane.getBoundingClientRect().top < 0) {
      requestAnimationFrame(() => {
        pane.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      });
    }
  };

  const clearFilters = () => {
    setQ('');
    setGroup('');
    setFamily('');
    setRegion('');
    setToxin('');
    setVenomType('');
    setAvStatus('');
    setSort('rel');
    setParams({}, { replace: true });
  };

  const hasActiveFilters = Boolean(q || group || family || region || toxin || venomType || avStatus);

  return (
    <div>
      <h1 className="atlas-sr-only">Species Explorer</h1>

      {/* Search & multi-facet filter bar */}
      <section className="atlas-filters" aria-label="Search and filters">
        <div className="atlas-search-row">
          <TextInput
            ref={inputRef}
            label="Search species knowledge base"
            isLabelHidden
            type="text"
            value={q}
            onChange={setQ}
            placeholder="Search species, toxin family (PLA2, 3FTx, SVMP), region, antivenom, or paper…"
            startIcon={Search}
            hasClear
          />
          <span className="atlas-kbd-hint">
            <Kbd keys="/" /> to search <Kbd keys="escape" /> to clear
          </span>
        </div>

        <div className="atlas-filter-row">
          <span className="atlas-eyebrow">Filters</span>

          {options.groups.length > 1 && (
            <Selector
              label="Taxon group"
              isLabelHidden
              size="sm"
              placeholder="All taxon groups"
              hasClear
              value={group || null}
              onChange={(value) => setGroup(value ?? '')}
              options={options.groups.map((g) => ({
                value: g,
                label: venomGroupMap.get(g)?.pluralLabel ?? g,
              }))}
            />
          )}

          <Selector
            label="Taxonomic family"
            isLabelHidden
            size="sm"
            placeholder="All families"
            hasClear
            value={family || null}
            onChange={(value) => setFamily(value ?? '')}
            options={options.families.map((f) => ({ value: f, label: f }))}
          />

          <Selector
            label="Region"
            isLabelHidden
            size="sm"
            placeholder="All regions"
            hasClear
            hasSearch
            searchPlaceholder="Search regions…"
            value={region || null}
            onChange={(value) => setRegion(value ?? '')}
            options={options.regions.map((r) => ({ value: r, label: r }))}
          />

          <Selector
            label="Venom type"
            isLabelHidden
            size="sm"
            placeholder="All venom types"
            hasClear
            value={venomType || null}
            onChange={(value) => setVenomType(value ?? '')}
            options={options.venomTypes.map((vt) => ({
              value: vt,
              label: venomTypeMap.get(vt)?.label ?? vt,
            }))}
          />

          <Selector
            label="Antivenom efficacy"
            isLabelHidden
            size="sm"
            placeholder="Any antivenom status"
            hasClear
            value={avStatus || null}
            onChange={(value) => setAvStatus(value ?? '')}
            options={[
              { value: 'yes', label: 'Effective antivenom' },
              { value: 'partial', label: 'Partial / regional gaps' },
              { value: 'no', label: 'No effective antivenom' },
            ]}
          />

          <Selector
            label="Sort order"
            isLabelHidden
            size="sm"
            value={sort}
            onChange={(value) => setSort(value as typeof sort)}
            options={[
              { value: 'rel', label: 'Sort: Best match' },
              { value: 'az', label: 'Sort: A to Z' },
              { value: 'papers', label: 'Sort: Most papers' },
              { value: 'score', label: 'Sort: Completeness' },
            ]}
          />

          {hasActiveFilters && (
            <Button
              label="Clear"
              variant="secondary"
              size="sm"
              icon={<Icon icon="close" size="sm" />}
              onClick={clearFilters}
            />
          )}

          <Button
            label={`Export CSV (${results.length})`}
            variant="secondary"
            size="sm"
            tooltip="Download filtered species as CSV"
            icon={<Icon icon={Download} size="sm" />}
            onClick={() =>
              triggerDownload(
                'venom-species-export.csv',
                speciesListToCsv(results.map((r) => r.species)),
                'text/csv;charset=utf-8'
              )
            }
          />
        </div>

        {/* Taxon group quick picks */}
        {options.groups.length > 1 && (
          <div className="atlas-chip-grid" role="group" aria-label="Filter by taxon group">
            <ToggleButton
              label={`All taxa (${DATASET.species.length})`}
              size="sm"
              isPressed={group === ''}
              onPressedChange={() => setGroup('')}
            />
            {options.groups.map((g) => {
              const active = group === g;
              const count = DATASET.species.filter((s) => s.venomGroup === g).length;
              return (
                <ToggleButton
                  key={g}
                  label={`${venomGroupMap.get(g)?.pluralLabel ?? g} (${count})`}
                  size="sm"
                  isPressed={active}
                  onPressedChange={() => setGroup(active ? '' : g)}
                />
              );
            })}
          </div>
        )}

        {/* Toxin chips */}
        <div className="atlas-chip-grid" role="group" aria-label="Filter by toxin family">
          {options.toxins.map((t) => {
            const active = toxin === t;
            const meta = toxinMap.get(t);
            return (
              <ToggleButton
                key={t}
                label={meta?.shortName ?? t}
                size="sm"
                isPressed={active}
                tooltip={meta?.name ?? t}
                onPressedChange={() => setToxin(active ? '' : t)}
              />
            );
          })}
        </div>
      </section>

      {/* Split layout: result list + profile */}
      <div className="atlas-split">
        <section
          className={`atlas-list-pane ${selected ? 'atlas-pane-hidden-mobile' : ''}`}
          aria-label="Species results"
        >
          <div className="atlas-result-meta">
            <span>
              {results.length} of {DATASET.species.length} species
            </span>
            <AppLink to="/compare">Compare species →</AppLink>
          </div>

          {results.length === 0 ? (
            <div className="atlas-empty">
              <Text as="p" color="secondary">
                No species match your filters. Try searching a toxin family (<Code>PLA2</Code>,{' '}
                <Code>3FTx</Code>, <Code>SVMP</Code>), region, or clearing filters.
              </Text>
            </div>
          ) : (
            <div className="atlas-result-list">
              {results.map(({ species: s, snippet }) => {
                const isSel = selected?.id === s.id;
                const publicationLinks = getSpeciesPublicationLinks(s);
                const publicationCount = publicationLinks.direct.length + publicationLinks.related.length;
                return (
                  <button
                    key={s.id}
                    type="button"
                    className="atlas-result"
                    aria-pressed={isSel}
                    onClick={() => selectSpecies(s.slug)}
                  >
                    <span className="atlas-row-between">
                      <span>
                        <span className="atlas-result-name">
                          <HighlightText text={s.scientificName} terms={terms} />
                        </span>
                        <span className="atlas-result-sub">
                          <HighlightText text={s.commonNames[0]} terms={terms} />
                        </span>
                      </span>
                      <span className="atlas-result-score">{s.completeness.score}%</span>
                    </span>

                    <span className="atlas-result-tags">
                      <FamilyBadge family={s.taxonomy.family} />
                      {s.primaryVenomTypes.slice(0, 2).map((vt) => {
                        const meta = venomTypeMap.get(vt);
                        return (
                          <VenomTypeBadge
                            key={vt}
                            colorToken={meta?.colorToken ?? ''}
                            label={meta?.shortLabel ?? vt}
                          />
                        );
                      })}
                      <span className="atlas-result-refs">{s.paperRefs.length} refs</span>
                      {publicationCount > 0 && (
                        <span className="atlas-result-publications">
                          {publicationCount} publication{publicationCount === 1 ? '' : 's'}
                        </span>
                      )}
                    </span>

                    {snippet && (
                      <span className="atlas-result-snippet">
                        <HighlightText text={snippet} terms={terms} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <article
          ref={detailRef}
          className={`atlas-detail-pane ${selected ? '' : 'atlas-pane-hidden-mobile'}`}
          aria-label="Species profile"
        >
          {selected ? (
            <SpeciesProfileView
              species={selected}
              highlightTerms={terms}
              onBack={() => selectSpecies(null)}
              showOpenFullLink
            />
          ) : (
            <div className="atlas-empty">
              <Heading level={2}>Select a species to explore its profile</Heading>
              <Text color="secondary" as="p">
                Search by scientific or common name, toxin family (<Code>3FTx</Code>,{' '}
                <Code>PLA2</Code>, <Code>SVMP</Code>), venom type, region, or paper title. Species
                summaries link to cited sources where available; check source status in the
                References library.
              </Text>
            </div>
          )}
        </article>
      </div>
    </div>
  );
}
