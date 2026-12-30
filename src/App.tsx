import { lazy, Suspense } from 'react';
import { HashRouter, Route, Routes } from 'react-router-dom';
import { AtlasProviders } from '@/providers';
import { Layout } from '@/components/Layout';
import { SnakeCursor } from '@/components/SnakeCursor';
import { BrandMark } from '@/components/BrandMark';

const OverviewPage = lazy(() => import('@/pages/OverviewPage').then((m) => ({ default: m.OverviewPage })));
const ExplorerPage = lazy(() => import('@/pages/ExplorerPage').then((m) => ({ default: m.ExplorerPage })));
const SpeciesDetailPage = lazy(() => import('@/pages/SpeciesDetailPage').then((m) => ({ default: m.SpeciesDetailPage })));
const ComparePage = lazy(() => import('@/pages/ComparePage').then((m) => ({ default: m.ComparePage })));
const ToxinsPage = lazy(() => import('@/pages/ToxinsPage').then((m) => ({ default: m.ToxinsPage })));
const AntivenomsPage = lazy(() => import('@/pages/AntivenomsPage').then((m) => ({ default: m.AntivenomsPage })));
const SourcesPage = lazy(() => import('@/pages/SourcesPage').then((m) => ({ default: m.SourcesPage })));
const PublicationsPage = lazy(() => import('@/pages/PublicationsPage').then((m) => ({ default: m.PublicationsPage })));
const ContributePage = lazy(() => import('@/pages/ContributePage').then((m) => ({ default: m.ContributePage })));
const KnowledgeGraphPage = lazy(() =>
  import('@/pages/KnowledgeGraphPage').then((m) => ({ default: m.KnowledgeGraphPage }))
);

function PageLoader() {
  return (
    <div className="lab-loader" role="status" aria-live="polite">
      <BrandMark className="lab-loader-mark" />
      <span className="lab-loader-label">Loading view</span>
      <span className="lab-loader-bar" aria-hidden="true" />
    </div>
  );
}

export default function App() {
  return (
    <AtlasProviders>
      <HashRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Suspense fallback={<PageLoader />}><OverviewPage /></Suspense>} />
            <Route path="explorer" element={<Suspense fallback={<PageLoader />}><ExplorerPage /></Suspense>} />
            <Route path="species/:slug" element={<Suspense fallback={<PageLoader />}><SpeciesDetailPage /></Suspense>} />
            <Route path="compare" element={<Suspense fallback={<PageLoader />}><ComparePage /></Suspense>} />
            <Route path="toxins" element={<Suspense fallback={<PageLoader />}><ToxinsPage /></Suspense>} />
            <Route path="antivenoms" element={<Suspense fallback={<PageLoader />}><AntivenomsPage /></Suspense>} />
            <Route path="sources" element={<Suspense fallback={<PageLoader />}><SourcesPage /></Suspense>} />
            <Route path="publications" element={<Suspense fallback={<PageLoader />}><PublicationsPage /></Suspense>} />
            <Route path="contribute" element={<Suspense fallback={<PageLoader />}><ContributePage /></Suspense>} />
            <Route path="knowledge-graph" element={<Suspense fallback={<PageLoader />}><KnowledgeGraphPage /></Suspense>} />
          </Route>
        </Routes>
      </HashRouter>
      <SnakeCursor />
    </AtlasProviders>
  );
}
