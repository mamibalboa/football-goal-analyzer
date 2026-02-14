import { useState, useEffect } from 'react';
import { Trophy, Activity, Settings, Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface HeaderProps {
  onAdminClick: () => void;
  isAdminOpen: boolean;
}

export function Header({ onAdminClick, isAdminOpen }: HeaderProps) {
  const [lastUpdate, setLastUpdate] = useState<string>('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const now = new Date();
    setLastUpdate(now.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }));
  }, []);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-800 bg-slate-950/90 backdrop-blur-md">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-green-500 to-green-700 flex items-center justify-center">
            <Trophy className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white tracking-tight">
              Goal<span className="text-green-500">Predict</span>
            </h1>
            <p className="text-xs text-slate-400 hidden sm:block">Football Probability Analysis</p>
          </div>
        </div>

        {/* Desktop Navigation */}
        <div className="hidden md:flex items-center gap-6">
          <div className="flex items-center gap-2 text-sm text-slate-400">
            <Activity className="w-4 h-4 text-green-500" />
            <span>Last Update: <span className="text-slate-300">{lastUpdate}</span></span>
          </div>
          
          <Button
            variant="outline"
            size="sm"
            onClick={onAdminClick}
            className={`border-slate-700 hover:bg-slate-800 ${
              isAdminOpen ? 'bg-slate-800 text-green-400 border-green-500/50' : 'text-slate-300'
            }`}
          >
            <Settings className="w-4 h-4 mr-2" />
            Admin
          </Button>
        </div>

        {/* Mobile Menu Button */}
        <button
          className="md:hidden p-2 text-slate-400 hover:text-white"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-800 bg-slate-950 px-4 py-4 space-y-4">
          <div className="flex items-center gap-2 text-sm text-slate-400">
            <Activity className="w-4 h-4 text-green-500" />
            <span>Last Update: <span className="text-slate-300">{lastUpdate}</span></span>
          </div>
          
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              onAdminClick();
              setMobileMenuOpen(false);
            }}
            className="w-full border-slate-700 hover:bg-slate-800 text-slate-300"
          >
            <Settings className="w-4 h-4 mr-2" />
            Admin Panel
          </Button>
        </div>
      )}
    </header>
  );
}
