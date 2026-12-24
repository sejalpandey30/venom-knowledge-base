import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ExternalLink, Search } from 'lucide-react';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Selector } from '@astryxdesign/core/Selector';
import { ToggleButton } from '@astryxdesign/core/ToggleButton';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { SectionHeading } from '@/components/atlas';
import { PUBLICATIONS, type Publication } from '@/lib/publications';

export function PublicationsPage() {
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState(params.get('q') ?? '');
  const [taxon, setTaxon] = useState(params.get('taxon') ?? '');
  const [theme, setTheme] = useState(params.get('theme') ?? '');
  const [articleType, setArticleType] = useState(params.get('type') ?? '');
  const [collection, setCollection] = useState(params.get('collection') ?? '');
  const [coversOnly, setCoversOnly] = useState(params.get('covers') === '1');

  const taxa = useMemo(
    () => PUBLICATIONS.taxon_hierarchy.map((entry) => entry.taxon).filter((name) => name !== 'Not venom-related'),
    []
  );
  const themes = useMemo(
    () => Array.from(new Set(PUBLICATIONS.papers.flatMap((paper) => paper.themes))).sort(),
    []
  );

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const clearFilters = () => {
    setQuery('');
    setTaxon('');
    setTheme('');
    setArticleType('');
    setCollection('');
    setCoversOnly(false);
    setParams({}, { replace: true });
  };

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return PUBLICATIONS.papers.filter((paper) => {
      if (!taxon || taxon === 'All taxa') {
        if (paper.taxa.includes('Not venom-related')) return false;
      } else if (!paper.taxa.includes(taxon)) {
        return false;
      }
      if (theme && !paper.themes.includes(theme)) return false;
      if (articleType && paper.type !== articleType) return false;
      if (collection && paper.collection !== collection) return false;
      if (coversOnly && !paper.cover) return false;
      if (needle) {
        const haystack = `${paper.title} ${paper.authors} ${paper.venue} ${paper.themes.join(' ')} ${paper.taxa.join(' ')} ${paper.species.map((tag) => `${tag.common} ${tag.scientific}`).join(' ')}`.toLowerCase();
        if (!haystack.includes(needle)) return false;
      }
      return true;
    });
  }, [query, taxon, theme, articleType, collection, coversOnly]);

  const renderedTaxa = taxon && taxon !== 'All taxa'
    ? [taxon]
    : taxa;

  const papersForTaxon = (taxonName: string) =>
    filtered.filter((paper) => paper.taxa.includes(taxonName));

  const totalLabel = taxon && taxon !== 'All taxa'
    ? `${filtered.length} papers`
    : `${filtered.length} papers · ${PUBLICATIONS.meta.total_papers} in the library`;

  return (
    <div>
      <SectionHeading
        index="09"
        title="Publications"
        description="Literature-linked research across venomous taxa, toxin families, antivenoms, and clinical science"
        action={<span className="atlas-result-refs">{totalLabel}</span>}
      />

      <section className="atlas-filters" aria-label="Publication filters">
        <div className="atlas-search-row">
          <TextInput
            label="Search publications"
            isLabelHidden
            type="text"
            value={query}
            onChange={setQuery}
            placeholder="Search title, author, venue, or theme…"
            startIcon={Search}
            hasClear
          />
        </div>
        <div className="atlas-filter-row">
          <span className="atlas-eyebrow">Filters</span>
          <Selector
            label="Taxon"
            isLabelHidden
            size="sm"
            placeholder="All taxa"
            hasClear
            value={taxon || null}
            onChange={(value) => {
              const next = value ?? '';
              setTaxon(next);
              updateParam('taxon', next);
            }}
            options={taxa.map((name) => ({ value: name, label: name }))}
          />
          <Selector
            label="Theme"
            isLabelHidden
            size="sm"
            placeholder="All themes"
            hasClear
            value={theme || null}
            onChange={(value) => {
              const next = value ?? '';
              setTheme(next);
              updateParam('theme', next);
            }}
            options={themes.map((name) => ({ value: name, label: name }))}
          />
          <Selector
            label="Article class"
            isLabelHidden
            size="sm"
            placeholder="All article classes"
            hasClear
            value={articleType || null}
            onChange={(value) => {
              const next = value ?? '';
              setArticleType(next);
              updateParam('type', next);
            }}
            options={PUBLICATIONS.meta.article_classes.map((name) => ({ value: name, label: name }))}
          />
          <Selector
            label="Collection"
            isLabelHidden
            size="sm"
            placeholder="All collections"
            hasClear
            value={collection || null}
            onChange={(value) => {
              const next = value ?? '';
              setCollection(next);
              updateParam('collection', next);
            }}
            options={[
              { value: 'Lab publications', label: 'Lab publications' },
              { value: 'Referenced literature', label: 'Referenced literature' },
            ]}
          />
          <ToggleButton
            label="Journal covers only"
            size="sm"
            isPressed={coversOnly}
            onPressedChange={(pressed) => {
              setCoversOnly(pressed);
              updateParam('covers', pressed ? '1' : '');
            }}
          />
          {(query || taxon || theme || articleType || collection || coversOnly) && (
            <Button label="Clear" variant="secondary" size="sm" onClick={clearFilters} />
          )}
        </div>
      </section>

      <div className="atlas-publications">
        {renderedTaxa.map((taxonName) => {
          const papers = papersForTaxon(taxonName);
          if (!taxonName || (taxon && taxon !== 'All taxa' && papers.length === 0)) return null;
          if (!papers.length) return null;
          const hierarchy = PUBLICATIONS.taxon_hierarchy.find((entry) => entry.taxon === taxonName);
          const generalIds = new Set((hierarchy?.general_paper_ids ?? []).map(String));
          const general = papers.filter((paper) => generalIds.has(String(paper.id)));
          const speciesGroups = hierarchy?.species_groups ?? [];

          return (
            <section className="atlas-publication-taxon" key={taxonName}>
              <div className="atlas-publication-taxon-head">
                <h2>{taxonName}</h2>
                <span>{papers.length} papers</span>
              </div>

              {speciesGroups.map((group) => {
                const groupIds = new Set(group.paper_ids.map(String));
                const groupPapers = papers.filter((paper) => groupIds.has(String(paper.id)));
                if (!groupPapers.length) return null;
                return (
                  <PublicationGroup
                    key={`${group.rank}-${group.scientific_name || group.common_name}`}
                    title={group.common_name || group.scientific_name}
                    subtitle={group.scientific_name && group.scientific_name !== group.common_name
                      ? group.scientific_name
                      : group.rank}
                    papers={groupPapers}
                  />
                );
              })}

              {general.length > 0 && (
                <PublicationGroup title="General / multi-species" papers={general} />
              )}

              {papers.filter((paper) => {
                const grouped = speciesGroups.some((group) => group.paper_ids.map(String).includes(String(paper.id)));
                return !grouped && !generalIds.has(String(paper.id));
              }).length > 0 && (
                <PublicationGroup
                  title="Additional tagged papers"
                  papers={papers.filter((paper) => {
                    const grouped = speciesGroups.some((group) => group.paper_ids.map(String).includes(String(paper.id)));
                    return !grouped && !generalIds.has(String(paper.id));
                  })}
                />
              )}
            </section>
          );
        })}

        {filtered.length === 0 && (
          <div className="atlas-empty">No publications match the selected filters.</div>
        )}
      </div>
    </div>
  );
}

function PublicationGroup({
  title,
  subtitle,
  papers,
}: {
  title: string;
  subtitle?: string;
  papers: Publication[];
}) {
  return (
    <div className="atlas-publication-group">
      <div className="atlas-publication-group-head">
        <h3>{title}</h3>
        {subtitle && <span>{subtitle}</span>}
      </div>
      <div className="atlas-publication-list">
        {papers.map((paper) => (
          <article className="atlas-publication-card" key={paper.id}>
            <div className="atlas-publication-card-top">
              <span className="atlas-publication-id">P{String(paper.id).padStart(3, '0')}</span>
              {paper.collection && (
                <span className="atlas-publication-cover">{paper.collection}</span>
              )}
              {paper.cover && <span className="atlas-publication-cover">Journal cover</span>}
            </div>
            <h4>{paper.title || 'Untitled publication'}</h4>
            <p className="atlas-publication-meta">
              {paper.authors}
              {paper.venue ? ` · ${paper.venue}` : ''}
              {paper.year ? ` · ${paper.year}` : ''}
            </p>
            <div className="atlas-publication-tags">
              <span>{paper.type}</span>
              {paper.themes.map((item) => <span key={item}>{item}</span>)}
            </div>
            {paper.species.some((tag) => tag.inferred) && (
              <div className="atlas-publication-review">Inferred species tag · needs review</div>
            )}
            {paper.url ? (
              <a className="atlas-publication-link" href={paper.url} target="_blank" rel="noreferrer">
                {paper.collection === 'Referenced literature' ? 'View on PubMed' : 'View publication'} <Icon icon={ExternalLink} size="sm" />
              </a>
            ) : (
              <span className="atlas-publication-link atlas-publication-no-link">No direct link yet</span>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
