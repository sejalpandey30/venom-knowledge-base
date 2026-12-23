import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Search } from 'lucide-react';
import { DATASET, formatCitation, getVerificationBadgeMeta, safeHostname } from '@/lib/dataset';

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

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold m-0">Verified Reference Library</h1>
        <p className="text-sm m-0 mt-1" style={{ color: 'var(--mute)' }}>
          Centralized deduplicated bibliography audited against PubMed E-utilities, Europe PMC, and Crossref.
        </p>
      </div>

      {/* Status chips */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setStatusFilter('')}
          className={statusFilter === '' ? 'kb-btn kb-btn-primary text-xs' : 'kb-btn text-xs'}
        >
          All ({DATASET.stats.referenceCount})
        </button>
        {Object.entries(statusCounts).map(([st, cnt]) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(statusFilter === st ? '' : st)}
            className={statusFilter === st ? 'kb-btn kb-btn-primary text-xs capitalize' : 'kb-btn text-xs capitalize'}
          >
            {st.replace('_', ' ')} ({cnt})
          </button>
        ))}
      </div>

      <div className="kb-card p-3.5 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[220px]">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--mute)' }} />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Filter by title, author, journal, year, PMID, PMCID, or DOI…"
            className="kb-input w-full py-2 pl-9 pr-3 text-sm"
          />
        </div>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="kb-input text-xs py-2 px-2.5">
          <option value="">All source types</option>
          <option value="journal_article">Journal article</option>
          <option value="review">Review</option>
          <option value="database">Database</option>
          <option value="news">News / secondary</option>
          <option value="encyclopedia">Encyclopedia</option>
        </select>
        <span className="text-xs" style={{ color: 'var(--mute)' }}>
          Showing {rows.length} of {DATASET.stats.referenceCount}
        </span>
      </div>

      <div className="kb-card divide-y" style={{ borderColor: 'var(--line)' }}>
        {rows.map(({ ref, citedBy }) => {
          const badge = getVerificationBadgeMeta(ref.verification.status);
          return (
            <div key={ref.id} className="p-4 space-y-1.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <a
                  href={ref.canonicalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium no-underline hover:underline flex-1 min-w-[260px]"
                  style={{ color: 'var(--ink)' }}
                >
                  {formatCitation(ref)}
                </a>
                <a
                  href={ref.canonicalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="kb-btn text-xs py-1 px-2 no-underline shrink-0"
                >
                  Open <ExternalLink size={11} />
                </a>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs" style={{ color: 'var(--mute)' }}>
                <span className={badge.className}>{badge.label}</span>
                <span className="kb-tag kb-tag-plain capitalize">{ref.type.replace('_', ' ')}</span>
                <span>{safeHostname(ref.canonicalUrl)}</span>
                {citedBy.length > 0 && (
                  <span>
                    · Cited by:{' '}
                    {citedBy.map((c, i) => (
                      <span key={c.slug}>
                        <Link to={`/species/${c.slug}`} className="italic no-underline hover:underline">
                          {c.name}
                        </Link>
                        {i < citedBy.length - 1 ? ', ' : ''}
                      </span>
                    ))}
                  </span>
                )}
              </div>
              {ref.verification.notes && (
                <div className="text-[11px]" style={{ color: 'var(--mute)' }}>
                  Audit note: {ref.verification.notes}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
