import { useState, useEffect } from 'react';
import { Search, Filter, ChevronRight, Activity } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { apiService } from '@/services/api';
import type { Match } from '@/types';

interface MatchListProps {
  onMatchSelect: (matchId: string) => void;
  selectedMatchId: string | null;
}

export function MatchList({ onMatchSelect, selectedMatchId }: MatchListProps) {
  const [matches, setMatches] = useState<Match[]>([]);
  const [filteredMatches, setFilteredMatches] = useState<Match[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLeague, setSelectedLeague] = useState<string>('all');
  const [leagues, setLeagues] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadMatches();
  }, []);

  useEffect(() => {
    filterMatches();
  }, [searchTerm, selectedLeague, matches]);

  const loadMatches = async () => {
    try {
      const data = await apiService.getTodaysMatches();
      setMatches(data);
      setFilteredMatches(data);
      
      // Extract unique leagues
      const uniqueLeagues = [...new Set(data.map(m => m.league))];
      setLeagues(uniqueLeagues);
    } catch (error) {
      console.error('Failed to load matches:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterMatches = () => {
    let filtered = matches;

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(m => 
        m.homeTeam.toLowerCase().includes(term) ||
        m.awayTeam.toLowerCase().includes(term) ||
        m.league.toLowerCase().includes(term)
      );
    }

    if (selectedLeague !== 'all') {
      filtered = filtered.filter(m => m.league === selectedLeague);
    }

    setFilteredMatches(filtered);
  };

  const getRiskBadgeClass = (risk?: string) => {
    switch (risk) {
      case 'Low': return 'risk-low';
      case 'Medium': return 'risk-medium';
      case 'High': return 'risk-high';
      default: return 'bg-slate-700 text-slate-300';
    }
  };

  const getConfidenceColor = (score?: number) => {
    if (!score) return 'text-slate-500';
    if (score >= 80) return 'text-green-400';
    if (score >= 65) return 'text-yellow-400';
    return 'text-red-400';
  };

  const getOverProbColor = (prob?: number) => {
    if (!prob) return 'text-slate-500';
    if (prob >= 0.7) return 'text-green-400';
    if (prob >= 0.45) return 'text-yellow-400';
    return 'text-red-400';
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-24 bg-slate-800 rounded-lg animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Search and Filter */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <Input
            placeholder="Search teams or leagues..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 bg-slate-900 border-slate-700 text-slate-200 placeholder:text-slate-500"
          />
        </div>
        
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          <Filter className="w-4 h-4 text-slate-500 flex-shrink-0" />
          <button
            onClick={() => setSelectedLeague('all')}
            className={`px-3 py-1.5 rounded-full text-sm whitespace-nowrap transition-colors ${
              selectedLeague === 'all'
                ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
            }`}
          >
            All Leagues
          </button>
          {leagues.map((league) => (
            <button
              key={league}
              onClick={() => setSelectedLeague(league)}
              className={`px-3 py-1.5 rounded-full text-sm whitespace-nowrap transition-colors ${
                selectedLeague === league
                  ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                  : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
              }`}
            >
              {league}
            </button>
          ))}
        </div>
      </div>

      {/* Match Count */}
      <div className="flex items-center justify-between text-sm text-slate-500">
        <span>{filteredMatches.length} matches found</span>
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4" />
          <span>Live predictions</span>
        </div>
      </div>

      {/* Match Cards */}
      <div className="space-y-3">
        {filteredMatches.map((match) => (
          <Card
            key={match.matchId}
            onClick={() => onMatchSelect(match.matchId)}
            className={`cursor-pointer transition-all duration-300 ${
              selectedMatchId === match.matchId
                ? 'bg-slate-800 border-green-500/50 card-glow'
                : 'bg-slate-900 border-slate-800 hover:border-slate-700 hover:bg-slate-800/50'
            }`}
          >
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                {/* Teams */}
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="team-badge text-xs">{match.homeTeamShort}</div>
                    <span className="text-slate-400 text-sm">vs</span>
                    <div className="team-badge text-xs">{match.awayTeamShort}</div>
                  </div>
                  <div className="text-sm text-slate-300">
                    {match.homeTeam} <span className="text-slate-500">vs</span> {match.awayTeam}
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <Badge variant="outline" className="text-xs bg-slate-950 border-slate-700 text-slate-400">
                      {match.league}
                    </Badge>
                    {match.riskLevel && (
                      <Badge variant="outline" className={`text-xs ${getRiskBadgeClass(match.riskLevel)}`}>
                        {match.riskLevel} Risk
                      </Badge>
                    )}
                  </div>
                </div>

                {/* Stats */}
                <div className="flex items-center gap-6">
                  {match.aiOver2_5 !== undefined && (
                    <div className="text-center">
                      <div className="text-xs text-slate-500 mb-1">Over 2.5</div>
                      <div className={`font-bold ${getOverProbColor(match.aiOver2_5)}`}>
                        {Math.round(match.aiOver2_5 * 100)}%
                      </div>
                    </div>
                  )}
                  
                  {match.baseTotalXg !== undefined && (
                    <div className="text-center">
                      <div className="text-xs text-slate-500 mb-1">xG</div>
                      <div className="font-bold text-slate-300">
                        {match.baseTotalXg.toFixed(2)}
                      </div>
                    </div>
                  )}
                  
                  {match.confidenceScore !== undefined && (
                    <div className="text-center">
                      <div className="text-xs text-slate-500 mb-1">Confidence</div>
                      <div className={`font-bold ${getConfidenceColor(match.confidenceScore)}`}>
                        {match.confidenceScore}%
                      </div>
                    </div>
                  )}
                  
                  <ChevronRight className={`w-5 h-5 transition-colors ${
                    selectedMatchId === match.matchId ? 'text-green-500' : 'text-slate-600'
                  }`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredMatches.length === 0 && (
        <div className="text-center py-12 text-slate-500">
          <Search className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p>No matches found</p>
          <p className="text-sm mt-1">Try adjusting your search or filters</p>
        </div>
      )}
    </div>
  );
}
