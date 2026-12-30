import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { Selector } from '@astryxdesign/core/Selector';
import { TextInput } from '@astryxdesign/core/TextInput';
import { ToggleButton } from '@astryxdesign/core/ToggleButton';
import { DATASET, formatCitation, safeHostname } from '@/lib/dataset';
import { PageIntro } from '@/components/atlas';
import { AppLink } from '@/components/AppLink';
import { VerificationMark } from '@/components/badges';

export function SourcesPage() {
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  const rows = useMemo(() => {
    const usage = new Map<string, Array<{ slug: string; name: string }>>();
    for (const s of DATASET.species) {
      for (const p of s.paperRefs) {
        const list = usage.get(p.refId) ?? [];
        list.push({ slug: s.slug, name: s.scientificName });
        usage.set(p.refId, list);
      }
    }

    return Object.values(DATASET.references)
      .map((ref) => ({ ref, citedBy: usage.get(ref.id) ?? [] }))
      .filter(({ ref }) => {
        if (statusFilter && ref.verification.status !== statusFilter) return false;
        if (typeFilter && ref.type !== typeFilter) return false;
        if (q.trim()) {
          const ql = q.toLowerCase();
          const hay = `${ref.title} ${ref.authors.join(' ')} ${ref.journal ?? ''} ${ref.pmid ?? ''} ${ref.pmcid ?? ''} ${ref.doi ?? ''} ${ref.year ?? ''}`.toLowerCase();
          if (!hay.includes(ql)) return false;
        }
        return true;
      })
      .sort((a, b) => (b.ref.year ?? 0) - (a.ref.year ?? 0) || a.ref.title.localeCompare(b.ref.title));
  }, [q, statusFilter, typeFilter]);

  const statusCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const r of Object.values(DATASET.references)) {
      map[r.verification.status] = (map[r.verification.status] ?? 0) + 1;
    }
    return map;
  }, []);

  const typeOptions = useMemo(() => {
    const labels: Record<string, string> = {
      journal_article: 'Journal article',
      review: 'Review',
      database: 'Database',
      encyclopedia: 'Encyclopedia',
      news: 'News / secondary',
    };
    const order = Object.keys(labels);
    const present = new Set(Object.values(DATASET.references).map((r) => r.type));
    return Array.from(present)
      .sort((a, b) => {
        const ai = order.indexOf(a);
        const bi = order.indexOf(b);
        return (ai === -1 ? order.length : ai) - (bi === -1 ? order.length : bi) || a.localeCompare(b);
      })
      .map((type) => ({ value: type, label: labels[type] ?? type.replace('_', ' ') }));
  }, []);

  return (
    <div>
      <PageIntro
        eyebrow="06 · Sources"
        title="Reference Library"
        description="Centralized bibliography with recorded metadata-verification statuses from PubMed E-utilities, Europe PMC, Crossref, or direct URL checks."
      />

      <section className="atlas-filters" aria-label="Filter references">
        <div className="atlas-chip-grid" role="group" aria-label="Verification status">
          <ToggleButton
            label={`All (${DATASET.stats.referenceCount})`}
            size="sm"
            isPressed={statusFilter === ''}
            onPressedChange={() => setStatusFilter('')}
          />
          {Object.entries(statusCounts).map(([st, cnt]) => (
            <ToggleButton
              key={st}
              label={`${st.replace('_', ' ').replace(/^./, (c) => c.toUpperCase())} (${cnt})`}
              size="sm"
              isPressed={statusFilter === st}
              onPressedChange={(pressed) => setStatusFilter(pressed ? st : '')}
            />
          ))}
        </div>

        <div className="atlas-search-row">
          <TextInput
            label="Filter references"
            isLabelHidden
            value={q}
            onChange={setQ}
            placeholder="Filter by title, author, journal, year, PMID, PMCID, or DOI…"
            startIcon={Search}
            hasClear
          />
          <Selector
            label="Source type"
            isLabelHidden
            placeholder="All source types"
            hasClear
            value={typeFilter || null}
            onChange={(value) => setTypeFilter(value ?? '')}
            options={typeOptions}
          />
        </div>

        <span className="atlas-eyebrow">
          Showing {rows.length} of {DATASET.stats.referenceCount}
        </span>
      </section>

      {rows.length === 0 ? (
        <div className="atlas-empty">
          No references match the current search or filters. Clear the search field or choose a
          different verification status.
        </div>
      ) : (
        <div className="atlas-source-list">
          {rows.map(({ ref, citedBy }) => (
            <article key={ref.id} className="atlas-source-row">
              <div className="atlas-row-between">
                <a
                  href={ref.canonicalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="atlas-source-title"
                >
                  {formatCitation(ref)}
                </a>
                <Button
                  label="Open"
                  variant="secondary"
                  size="sm"
                  href={ref.canonicalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  endContent={<Icon icon="externalLink" size="sm" />}
                />
              </div>
              <div className="atlas-source-meta">
                <VerificationMark status={ref.verification.status} />
                <span className="atlas-plain-tag atlas-capitalize">
                  {ref.type.replace('_', ' ')}
                </span>
                <span>{safeHostname(ref.canonicalUrl)}</span>
                {citedBy.length > 0 && (
                  <span className="atlas-source-cited">
                    · Cited by:{' '}
                    {citedBy.map((c, i) => (
                      <span key={c.slug}>
                        <AppLink to={`/species/${c.slug}`}>{c.name}</AppLink>
                        {i < citedBy.length - 1 ? ', ' : ''}
                      </span>
                    ))}
                  </span>
                )}
              </div>
              {ref.verification.notes && (
                <span className="atlas-source-note">Audit note: {ref.verification.notes}</span>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
