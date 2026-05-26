import React, { useState } from 'react';
import Dashboard from './pages/Dashboard';
import TailorWizard from './pages/TailorWizard';
import ApplicationDetails from './pages/ApplicationDetails';
import { Briefcase, ShieldCheck, Sparkles, FolderGit } from 'lucide-react';

function App() {
  const [page, setPage] = useState('dashboard'); // 'dashboard', 'tailor', 'details'
  const [selectedAppId, setSelectedAppId] = useState(null);

  const navigateTo = (nextPage) => {
    setPage(nextPage);
  };

  const viewDetails = (appId) => {
    setSelectedAppId(appId);
    setPage('details');
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#070b14] text-slate-100 selection:bg-blue-500/30 selection:text-blue-200">
      {/* Top Navbar */}
      <header className="glass-panel sticky top-0 z-50 w-full border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          {/* Logo and Brand */}
          <div 
            onClick={() => navigateTo('dashboard')} 
            className="flex items-center gap-2.5 cursor-pointer group"
          >
            <div className="p-2 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-md shadow-blue-500/10 group-hover:scale-105 transition-transform duration-200">
              <FolderGit size={20} />
            </div>
            <div>
              <span className="font-black text-xl tracking-tight text-white flex items-center gap-1.5">
                Job<span className="text-blue-400">Vault</span>
              </span>
            </div>
          </div>

          {/* Quick Stats Badge or Slogan */}
          <div className="flex items-center gap-4">
            <span className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-[11px] font-semibold text-gray-400">
              <Sparkles size={11} className="text-yellow-500" />
              Powered by Gemini AI
            </span>
            
            {page !== 'dashboard' && (
              <button
                onClick={() => navigateTo('dashboard')}
                className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 border border-slate-800 text-gray-300 hover:text-white hover:border-slate-700 transition-colors cursor-pointer"
              >
                Dashboard
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Page Content */}
      <main className="flex-1 flex flex-col">
        {page === 'dashboard' && (
          <Dashboard onNavigate={navigateTo} onViewDetails={viewDetails} />
        )}
        {page === 'tailor' && (
          <TailorWizard onNavigate={navigateTo} />
        )}
        {page === 'details' && (
          <ApplicationDetails appId={selectedAppId} onNavigate={navigateTo} />
        )}
      </main>

      {/* Footer */}
      <footer className="w-full border-t border-slate-900/60 bg-[#060910] py-6 mt-12 text-center text-xs text-gray-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>&copy; {new Date().getFullYear()} JobVault Inc. All rights reserved.</span>
          <span className="flex items-center gap-1 text-[11px]">
            <ShieldCheck size={13} className="text-blue-500" /> Secure SQLite Storage
          </span>
        </div>
      </footer>
    </div>
  );
}

export default App;
