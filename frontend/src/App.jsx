import { lazy, Suspense, useEffect } from 'react';
import { domMax, LazyMotion, MotionConfig } from 'motion/react';
import * as M from 'motion/react-m';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import AuthProvider from './components/AuthProvider';
import RequireAuth from './components/RequireAuth';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Bloom from './components/ui/Bloom';
import LandingPage from './pages/LandingPage';

const LoginPage = lazy(() => import('./pages/LoginPage'));
const SignupPage = lazy(() => import('./pages/SignUp'));
const LearningStudio = lazy(() => import('./pages/LearningStudio'));
const CoursePage = lazy(() => import('./pages/CoursePage'));
const LibraryPage = lazy(() => import('./pages/LibraryPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

const TITLES = { '/studio': 'Studio', '/learn': 'Studio', '/library': 'Library', '/login': 'Log in', '/signup': 'Sign up' };

const PageLoading = () => (
  <div className="flex min-h-[60vh] items-center justify-center" role="status">
    <Bloom waiting className="h-12 w-12" />
    <span className="sr-only">Loading page</span>
  </div>
);

const Pages = () => {
  const { pathname, hash } = useLocation();
  const isAuthPage = pathname === '/login' || pathname === '/signup';

  useEffect(() => {
    const name = TITLES[pathname];
    document.title = name ? `${name} | CodeBloom` : 'CodeBloom: Learn. Build. Grow.';
  }, [pathname]);

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname, hash]);

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="btn btn-primary sr-only z-50 focus:not-sr-only focus:fixed focus:left-4 focus:top-3">Skip to content</a>
      {!isAuthPage && <Navbar />}
      <main id="main" className="flex-1">
        <M.div key={pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
          <Suspense fallback={<PageLoading />}>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/studio" element={<LearningStudio />} />
              <Route path="/learn" element={<LearningStudio />} />
              <Route path="/studio/:courseId" element={<RequireAuth><CoursePage /></RequireAuth>} />
              <Route path="/library" element={<RequireAuth><LibraryPage /></RequireAuth>} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </M.div>
      </main>
      {!isAuthPage && <Footer />}
    </div>
  );
};

const App = () => (
  <Router>
    <AuthProvider>
      <LazyMotion features={domMax} strict>
        <MotionConfig reducedMotion="user">
          <Pages />
        </MotionConfig>
      </LazyMotion>
    </AuthProvider>
  </Router>
);

export default App;
