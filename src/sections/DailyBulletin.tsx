import { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, Target, Shield, Zap, Calendar } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { apiService } from '@/services/api';
import type { DailyBulletin, BulletinMatch } from '@/types';

interface DailyBulletinProps {
  onMatchSelect: (matchId: string) => void;
}

export function DailyBulletin({ onMatchSelect }: DailyBulletinProps) {
  const [bulletin, setBulletin] = useState<DailyBulletin | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadBulletin();
  }, []);

  const loadBulletin = async () => {
    try {
      const data = await apiService.getDailyBulletin();
      setBulletin(data);
    } catch (error) {
      console.error('Failed to load bulletin:', error);
    } finally {
      setLoading(false);
    }
  };

  const getRiskBadgeClass = (risk: string) => {
    switch (risk) {
      case 'Low': return 'risk-low';
      case 'Medium': return 'risk-medium';
      case 'High': return 'risk-high';
      default: return 'bg-slate-700 text-slate-300';
    }
  };

  const getConfidenceColor = (score: number) => {
    if (score >= 80) return 'text-green-400';
    if (score >= 65) return 'text-yellow-400';
    return 'text-red-400';
  };

  const MatchCard = ({ match, type }: { match: BulletinMatch; type: 'high' | 'low' }) => (
    <div 
      onClick={() => onMatchSelect(match.matchId)}
      className="group cursor-pointer bg-slate-900/50 border border-slate-800 rounded-lg p-4 hover:border-green-500/50 hover:bg-slate-800/50 transition-all duration-300"
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          {type === 'high' ? (
            <TrendingUp className="w-4 h-4 text-green-500" />
          ) : (
            <TrendingDown className="w-4 h-4 text-red-500" />
          )}
          <span className="text-xs text-slate-400">{match.homeShort} vs {match.awayShort}</span>
        </div>
        <Badge variant="outline" className={getRiskBadgeClass(match.riskLevel)}>
          {match.riskLevel} Risk
        </Badge>
      </div>
      
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="team-badge text-xs">{match.homeShort}</div>
          <span className="text-slate-500">vs</span>
          <div className="team-badge text-xs">{match.awayShort}</div>
        </div>
      </div>
      
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="bg-slate-950 rounded p-2">
          <div className="text-xs text-slate-500 mb-1">Over 2.5</div>
          <div className={`font-bold ${type === 'high' ? 'text-green-400' : 'text-red-400'}`}>
            {Math.round(match.over2_5Prob * 100)}%
          </div>
        </div>
        <div className="bg-slate-950 rounded p-2">
          <div className="text-xs text-slate-500 mb-1">xG Total</div>
          <div className="font-bold text-slate-300">{match.totalXg.toFixed(2)}</div>
        </div>
        <div className="bg-slate-950 rounded p-2">
          <div className="text-xs text-slate-500 mb-1">Confidence</div>
          <div className={`font-bold ${getConfidenceColor(match.confidence)}`}>
            {match.confidence}%
          </div>
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {[1, 2].map((i) => (
          <Card key={i} className="bg-slate-900 border-slate-800">
            <CardHeader>
              <div className="h-6 w-48 bg-slate-800 rounded animate-pulse" />
            </CardHeader>
            <CardContent className="space-y-4">
              {[1, 2, 3].map((j) => (
                <div key={j} className="h-32 bg-slate-800 rounded animate-pulse" />
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (!bulletin) return null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-green-500/20 to-green-700/20 flex items-center justify-center border border-green-500/30">
            <Calendar className="w-5 h-5 text-green-500" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">Daily Bulletin</h2>
            <p className="text-sm text-slate-400">{bulletin.date}</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-2xl font-bold text-green-500">{bulletin.highGoalCount}</div>
            <div className="text-xs text-slate-500">High Goal</div>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-red-500">{bulletin.lowGoalCount}</div>
            <div className="text-xs text-slate-500">Low Goal</div>
          </div>
        </div>
      </div>

      <div className="section-divider" />

      {/* Bulletin Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* High Goal Matches */}
        <Card className="bg-slate-900 border-slate-800 card-glow">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Target className="w-5 h-5 text-green-500" />
              Top 5 High Goal Matches
              <Badge className="bg-green-500/20 text-green-400 border-green-500/30 ml-auto">
                Over 2.5 &gt; 70%
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {bulletin.highGoalMatches && bulletin.highGoalMatches.length > 0 ? (
              bulletin.highGoalMatches.map((match, index) => (
                <div key={match.matchId} className="relative">
                  <div className="absolute -left-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-green-500/20 flex items-center justify-center text-xs font-bold text-green-500 border border-green-500/30">
                    {index + 1}
                  </div>
                  <div className="ml-6">
                    <MatchCard match={match} type="high" />
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-slate-500">
                <Zap className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>No high goal matches meet the criteria today</p>
                <p className="text-sm mt-1">Over 2.5 &gt; 70%, xG &gt; 2.8, Confidence &gt; 75%</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Low Goal Matches */}
        <Card className="bg-slate-900 border-slate-800 card-glow">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Shield className="w-5 h-5 text-red-500" />
              Top 5 Low Goal Matches
              <Badge className="bg-red-500/20 text-red-400 border-red-500/30 ml-auto">
                Over 2.5 &lt; 40%
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {bulletin.lowGoalMatches && bulletin.lowGoalMatches.length > 0 ? (
              bulletin.lowGoalMatches.map((match, index) => (
                <div key={match.matchId} className="relative">
                  <div className="absolute -left-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-red-500/20 flex items-center justify-center text-xs font-bold text-red-500 border border-red-500/30">
                    {index + 1}
                  </div>
                  <div className="ml-6">
                    <MatchCard match={match} type="low" />
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-slate-500">
                <Shield className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>No low goal matches meet the criteria today</p>
                <p className="text-sm mt-1">Over 2.5 &lt; 40%, xG &lt; 2.3, Confidence &gt; 70%</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
