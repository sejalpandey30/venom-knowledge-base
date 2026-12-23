import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Download, Search, SlidersHorizontal, X } from 'lucide-react';
import {
  DATASET,
  getFamilyClass,
  getToxinMap,
  getVenomGroupMap,
  getVenomTypeClass,
  getVenomTypeMap,
} from '@/lib/dataset';
import { speciesListToCsv, triggerDownload } from '@/lib/export';
import { expandQueryTerms, scoreSpecies } from '@/lib/search';
import { HighlightText } from '@/components/HighlightText';
import { SpeciesProfileView } from '@/components/SpeciesProfileView';

export function ExplorerPage() {
  const [params, setParams] = useSearchParams();
  const inputRef = useRef<HTMLInputElement>(null);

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
    <div className="space-y-4">
      {/* Search & Multi-Facet Filter Bar */}
      <section className="kb-card p-4 space-y-3">
        <div className="relative">
          <Search
            size={17}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ color: 'var(--mute)' }}
          />
          <input
            ref={inputRef}
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search species, toxin family (PLA2, 3FTx, SVMP), region, antivenom, or paper…"
            aria-label="Search species knowledge base"
            className="kb-input w-full py-2.5 pl-10 pr-12 text-sm sm:text-base"
          />
          <kbd
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-mono px-1.5 py-0.5 rounded border hidden sm:inline"
            style={{ borderColor: 'var(--line)', color: 'var(--mute)' }}
          >
            /
          </kbd>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-medium mr-1" style={{ color: 'var(--mute)' }}>
            <SlidersHorizontal size={13} /> Filters:
          </span>

          {options.groups.length > 1 && (
            <select value={group} onChange={(e) => setGroup(e.target.value)} className="kb-input text-xs py-1.5 px-2.5" aria-label="Taxon group">
              <option value="">All taxon groups</option>
              {options.groups.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          )}

          <select value={family} onChange={(e) => setFamily(e.target.value)} className="kb-input text-xs py-1.5 px-2.5" aria-label="Taxonomic family">
            <option value="">All families</option>
            {options.families.map((f) => (
              <option key={f} value={f}>{f}</option>
            ))}
          </select>

          <select value={region} onChange={(e) => setRegion(e.target.value)} className="kb-input text-xs py-1.5 px-2.5" aria-label="Region">
            <option value="">All regions</option>
            {options.regions.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>

          <select value={venomType} onChange={(e) => setVenomType(e.target.value)} className="kb-input text-xs py-1.5 px-2.5" aria-label="Venom type">
            <option value="">All venom types</option>
            {options.venomTypes.map((vt) => (
              <option key={vt} value={vt}>{venomTypeMap.get(vt)?.label ?? vt}</option>
            ))}
          </select>

          <select value={avStatus} onChange={(e) => setAvStatus(e.target.value)} className="kb-input text-xs py-1.5 px-2.5" aria-label="Antivenom efficacy">
            <option value="">Any antivenom status</option>
            <option value="yes">Effective antivenom</option>
            <option value="partial">Partial / regional gaps</option>
            <option value="no">No effective antivenom</option>
          </select>

          <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="kb-input text-xs py-1.5 px-2.5" aria-label="Sort order">
            <option value="rel">Sort: Best match</option>
            <option value="az">Sort: A to Z</option>
            <option value="papers">Sort: Most papers</option>
            <option value="score">Sort: Completeness</option>
          </select>

          {hasActiveFilters && (
            <button type="button" onClick={clearFilters} className="kb-btn py-1 px-2 text-xs">
              <X size={12} /> Clear
            </button>
          )}
        </div>

        {/* Taxon Group Quick Pills */}
        <div className="flex flex-wrap gap-1.5 pb-1 border-b" style={{ borderColor: 'var(--line)' }}>
          <button
            type="button"
            onClick={() => setGroup('')}
            className="text-xs px-2.5 py-1 rounded-full border cursor-pointer transition-colors font-medium"
            style={
              !group
                ? { background: 'var(--acc)', borderColor: 'var(--acc)', color: 'var(--acc-ink)' }
                : { background: 'var(--surface)', borderColor: 'var(--line)', color: 'var(--ink)' }
            }
          >
            All taxa ({DATASET.species.length})
          </button>
          {options.groups.map((g) => {
            const active = group === g;
            const meta = venomGroupMap.get(g);
            const cnt = DATASET.species.filter((s) => s.venomGroup === g).length;
            return (
              <button
                key={g}
                type="button"
                onClick={() => setGroup(active ? '' : g)}
                className="text-xs px-2.5 py-1 rounded-full border cursor-pointer transition-colors font-medium"
                style={
                  active
                    ? { background: 'var(--acc)', borderColor: 'var(--acc)', color: 'var(--acc-ink)' }
                    : { background: 'var(--surface)', borderColor: 'var(--line)', color: 'var(--ink)' }
                }
              >
                {meta?.pluralLabel ?? g} ({cnt})
              </button>
            );
          })}
          <button
            type="button"
            onClick={() =>
              triggerDownload(
                'venom-species-export.csv',
                speciesListToCsv(results.map((r) => r.species)),
                'text/csv;charset=utf-8'
              )
            }
            className="kb-btn py-1 px-2.5 text-xs ml-auto"
            title="Download filtered species as CSV"
          >
            <Download size={12} /> Export CSV ({results.length})
          </button>
        </div>

        {/* Toxin chips */}
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {options.toxins.map((t) => {
            const active = toxin === t;
            const meta = toxinMap.get(t);
            return (
              <button
                key={t}
                type="button"
                onClick={() => setToxin(active ? '' : t)}
                className="text-xs px-2.5 py-1 rounded-full border cursor-pointer transition-colors"
                title={meta?.name ?? t}
                style={
                  active
                    ? { background: 'var(--acc)', borderColor: 'var(--acc)', color: 'var(--acc-ink)' }
                    : { background: 'var(--surface)', borderColor: 'var(--line)', color: 'var(--ink)' }
                }
              >
                {meta?.shortName ?? t}
              </button>
            );
          })}
        </div>
      </section>

      {/* Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Species List */}
        <section
          className={`lg:col-span-4 space-y-2 ${selected ? 'hidden lg:block' : 'block'}`}
          aria-label="Species results"
        >
          <div className="flex items-center justify-between text-xs px-1" style={{ color: 'var(--mute)' }}>
            <span>{results.length} of {DATASET.species.length} species</span>
            <Link to="/compare" className="no-underline hover:underline">Compare species →</Link>
          </div>

          <div className="space-y-2 max-h-[calc(100vh-220px)] overflow-y-auto pr-1">
            {results.length === 0 ? (
              <div className="kb-card p-8 text-center text-sm" style={{ color: 'var(--mute)' }}>
                No species match your filters. Try searching a toxin family (<code>PLA2</code>, <code>3FTx</code>, <code>SVMP</code>), region, or clearing filters.
              </div>
            ) : (
              results.map(({ species: s, snippet }) => {
                const isSel = selected?.id === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => selectSpecies(s.slug)}
                    className="w-full text-left kb-card p-3.5 cursor-pointer transition-colors"
                    style={
                      isSel
                        ? { borderColor: 'var(--acc)', boxShadow: 'inset 3px 0 0 var(--acc)' }
                        : undefined
                    }
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold text-sm italic">
                          <HighlightText text={s.scientificName} terms={terms} />
                        </div>
                        <div className="text-xs" style={{ color: 'var(--mute)' }}>
                          <HighlightText text={s.commonNames[0]} terms={terms} />
                        </div>
                      </div>
                      <span className="text-[11px] font-medium shrink-0" style={{ color: 'var(--mute)' }}>
                        {s.completeness.score}%
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1 mt-2 items-center">
                      <span className={getFamilyClass(s.taxonomy.family)}>{s.taxonomy.family}</span>
                      {s.primaryVenomTypes.slice(0, 2).map((vt) => {
                        const meta = venomTypeMap.get(vt);
                        return (
                          <span key={vt} className={getVenomTypeClass(meta?.colorToken ?? '')}>
                            {meta?.shortLabel ?? vt}
                          </span>
                        );
                      })}
                      <span className="text-[11px] ml-auto" style={{ color: 'var(--mute)' }}>
                        {s.paperRefs.length} refs
                      </span>
                    </div>

                    {snippet && (
                      <div className="text-[11.5px] mt-2 line-clamp-2" style={{ color: 'var(--mute)' }}>
                        <HighlightText text={snippet} terms={terms} />
                      </div>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </section>

        {/* Detail Pane */}
        <article className={`lg:col-span-8 ${selected ? 'block' : 'hidden lg:block'}`}>
          {selected ? (
            <SpeciesProfileView
              species={selected}
              highlightTerms={terms}
              onBack={() => selectSpecies(null)}
              showOpenFullLink
            />
          ) : (
            <div className="kb-card p-12 text-center" style={{ color: 'var(--mute)' }}>
              <div className="text-base font-semibold mb-1" style={{ color: 'var(--ink)' }}>
                Select a species to explore its profile
              </div>
              <p className="text-sm max-w-md mx-auto m-0">
                Search by scientific or common name, toxin family (<code>3FTx</code>, <code>PLA2</code>, <code>SVMP</code>), venom type, region, or paper title. Every claim links directly to its verified source.
              </p>
            </div>
          )}
        </article>
      </div>
    </div>
  );
}
