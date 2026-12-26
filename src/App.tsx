import { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AppProvider } from './context/AppContext';
import { Layout } from './components/layout/Layout';
import { ErrorBoundary } from './components/ui/Primitives';
import { HomePage } from './pages/HomePage';
import { StoriesPage } from './pages/StoriesPage';
import { SeniorAdvicesPage } from './pages/SeniorAdvicesPage';
import { StoryDetailPage } from './pages/StoryDetailPage';
import { SubmitPage } from './pages/SubmitPage';
import { AboutPage } from './pages/AboutPage';
import { ReportPage } from './pages/ReportPage';
import { NotFoundPage } from './pages/NotFoundPage';

// Lazy-load heavier pages for fast mobile initial load
const PosterPage = lazy(() =>
  import('./pages/PosterPage').then((m) => ({ default: m.PosterPage }))
);
const StatisticsPage = lazy(() =>
  import('./pages/StatisticsPage').then((m) => ({ default: m.StatisticsPage }))
);
const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((m) => ({ default: m.AdminPage }))
);

function RouteFallback() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 space-y-6">
      <div className="h-8 w-56 rounded-xl skeleton-purple" />
      <div className="h-64 w-full rounded-2xl skeleton-purple" />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <MotionConfig reducedMotion="user">
          <BrowserRouter>
            <Layout>
              <Suspense fallback={<RouteFallback />}>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/stories" element={<StoriesPage />} />
                  <Route path="/stories/:id" element={<StoryDetailPage />} />
                  <Route path="/advices" element={<SeniorAdvicesPage />} />
                  <Route path="/submit" element={<SubmitPage />} />
                  <Route path="/poster" element={<PosterPage />} />
                  <Route path="/statistics" element={<StatisticsPage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/report" element={<ReportPage />} />
                  <Route path="/admin" element={<AdminPage />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </Suspense>
            </Layout>
          </BrowserRouter>
        </MotionConfig>
      </AppProvider>
    </ErrorBoundary>
  );
}
