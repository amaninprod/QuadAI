import { useEffect, useState } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import Help1930 from './components/Help1930.jsx';
import Home from './pages/Home.jsx';
import Analyze from './pages/Analyze.jsx';
import Learn from './pages/Learn.jsx';
import LiveCall from './pages/LiveCall.jsx';
import ScamBait from './pages/ScamBait.jsx';
import Intel from './pages/Intel.jsx';
import NotFound from './pages/NotFound.jsx';
import { api } from './lib/api.js';

export default function App() {
  const [health, setHealth] = useState(null);
  const { pathname } = useLocation();

  useEffect(() => {
    api.health().then(setHealth).catch(() => setHealth({ status: 'offline' }));
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-electric-600 focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>
      <Navbar />
      <main id="main" className="flex-1 pb-16">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/analyze" element={<Analyze health={health} />} />
          <Route path="/live" element={<LiveCall />} />
          <Route path="/scambait" element={<ScamBait />} />
          <Route path="/intel" element={<Intel />} />
          <Route path="/learn" element={<Learn />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
      <Help1930 />
    </div>
  );
}
