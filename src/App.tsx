import { useState } from 'react';
import { Header } from '@/sections/Header';
import { DailyBulletin } from '@/sections/DailyBulletin';
import { MatchList } from '@/sections/MatchList';
import { MatchDetail } from '@/sections/MatchDetail';
import { AdminPanel } from '@/sections/AdminPanel';
import { Toaster } from '@/components/ui/sonner';

function App() {
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const [isAdminOpen, setIsAdminOpen] = useState(false);

  const handleMatchSelect = (matchId: string) => {
    setSelectedMatchId(matchId);
    // On mobile, scroll to detail view
    if (window.innerWidth < 1024) {
      const detailElement = document.getElementById('match-detail');
      if (detailElement) {
        detailElement.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 sports-gradient grid-pattern">
      <Toaster />
      
      {/* Header */}
      <Header 
        onAdminClick={() => setIsAdminOpen(true)} 
        isAdminOpen={isAdminOpen}
      />
      
      {/* Admin Panel */}
      <AdminPanel 
        isOpen={isAdminOpen} 
        onClose={() => setIsAdminOpen(false)} 
      />
      
      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Daily Bulletin Section */}
        <section className="mb-12">
          <DailyBulletin onMatchSelect={handleMatchSelect} />
        </section>
        
        <div className="section-divider mb-12" />
        
        {/* Match Analysis Section */}
        <section>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-green-500/20 to-green-700/20 flex items-center justify-center border border-green-500/30">
              <svg className="w-5 h-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Match Analysis</h2>
              <p className="text-sm text-slate-400">Select a match to view detailed predictions</p>
            </div>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            {/* Match List */}
            <div className="lg:col-span-2">
              <MatchList 
                onMatchSelect={handleMatchSelect}
                selectedMatchId={selectedMatchId}
              />
            </div>
            
            {/* Match Detail */}
            <div id="match-detail" className="lg:col-span-3">
              <MatchDetail matchId={selectedMatchId} />
            </div>
          </div>
        </section>
      </main>
      
      {/* Footer */}
      <footer className="border-t border-slate-800 mt-12 py-8">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="text-center md:text-left">
              <p className="text-sm text-slate-500">
                <span className="font-semibold text-slate-400">GoalPredict</span> - Football Goal Probability Analysis
              </p>
              <p className="text-xs text-slate-600 mt-1">
                Based on last 30 matches • Poisson distribution model • AI contextual adjustments
              </p>
            </div>
            
            <div className="flex items-center gap-6 text-xs text-slate-500">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-green-500" />
                <span>Mathematical Model</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-500" />
                <span>AI Adjustments</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-purple-500" />
                <span>Daily Updates</span>
              </div>
            </div>
          </div>
          
          <div className="mt-6 pt-6 border-t border-slate-900 text-center">
            <p className="text-xs text-slate-600">
              This platform is for personal analytical use only. All outputs are statistical projections, not betting advice.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
