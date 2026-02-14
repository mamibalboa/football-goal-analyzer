import { useState, useEffect } from 'react';
import { 
  TrendingUp, TrendingDown, Minus, AlertTriangle, 
  Cloud, Wind, UserX, Trophy, Activity,
  ChevronDown, ChevronUp, Info
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ProbabilityBar } from '@/components/ProbabilityBar';
import { apiService } from '@/services/api';
import type { MatchDetail } from '@/types';

interface MatchDetailProps {
  matchId: string | null;
}

export function MatchDetail({ matchId }: MatchDetailProps) {
  const [match, setMatch] = useState<MatchDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [showExplanation, setShowExplanation] = useState(false);

  useEffect(() => {
    if (matchId) {
      loadMatchDetail(matchId);
    }
  }, [matchId]);

  const loadMatchDetail = async (id: string) => {
    setLoading(true);
    try {
      const data = await apiService.getMatchDetails(id);
      setMatch(data);
    } catch (error) {
      console.error('Failed to load match detail:', error);
    } finally {
      setLoading(false);
    }
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'improving': return <TrendingUp className="w-4 h-4 text-green-500" />;
      case 'declining': return <TrendingDown className="w-4 h-4 text-red-500" />;
      default: return <Minus className="w-4 h-4 text-yellow-500" />;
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
    if (score >= 80) return 'confidence-high';
    if (score >= 65) return 'confidence-medium';
    return 'confidence-low';
  };

  if (!matchId) {
    return (
      <div className="h-full flex items-center justify-center text-slate-500">
        <div className="text-center">
          <Activity className="w-16 h-16 mx-auto mb-4 opacity-30" />
          <p className="text-lg">Select a match to view analysis</p>
          <p className="text-sm mt-2">Click on any match from the list</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-32 bg-slate-800 rounded-lg animate-pulse" />
        <div className="h-64 bg-slate-800 rounded-lg animate-pulse" />
        <div className="h-48 bg-slate-800 rounded-lg animate-pulse" />
      </div>
    );
  }

  if (!match) return null;

  return (
    <div className="space-y-6">
      {/* Match Header */}
      <Card className="bg-slate-900 border-slate-800 card-glow-high">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <Badge variant="outline" className="bg-slate-950 border-slate-700 text-slate-400">
              {match.league}
            </Badge>
            {match.prediction?.riskLevel && (
              <Badge variant="outline" className={getRiskBadgeClass(match.prediction.riskLevel)}>
                {match.prediction.riskLevel} Risk
              </Badge>
            )}
          </div>
          
          <div className="flex items-center justify-center gap-8">
            {/* Home Team */}
            <div className="text-center">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-slate-700 to-slate-800 flex items-center justify-center text-xl font-bold mb-2 border-2 border-slate-600">
                {match.homeTeamShort}
              </div>
              <h3 className="text-lg font-semibold text-white">{match.homeTeam}</h3>
              <p className="text-sm text-slate-500">Home</p>
            </div>
            
            {/* VS */}
            <div className="text-center">
              <div className="text-3xl font-bold text-slate-600">VS</div>
              {match.prediction && (
                <div className="mt-2 text-sm text-slate-400">
                  xG: <span className="text-green-400 font-bold">{match.prediction.base.totalXg.toFixed(2)}</span>
                </div>
              )}
            </div>
            
            {/* Away Team */}
            <div className="text-center">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-slate-700 to-slate-800 flex items-center justify-center text-xl font-bold mb-2 border-2 border-slate-600">
                {match.awayTeamShort}
              </div>
              <h3 className="text-lg font-semibold text-white">{match.awayTeam}</h3>
              <p className="text-sm text-slate-500">Away</p>
            </div>
          </div>
          
          {/* Confidence Score */}
          {match.prediction?.confidenceScore && (
            <div className="mt-6 flex items-center justify-center gap-4">
              <div className="text-center">
                <div className="text-sm text-slate-500 mb-1">AI Confidence Score</div>
                <div className={`text-3xl font-bold ${getConfidenceColor(match.prediction.confidenceScore)}`}>
                  {match.prediction.confidenceScore}%
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Expected Goals */}
      {match.prediction && (
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Trophy className="w-5 h-5 text-green-500" />
              Expected Goals (xG)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center p-4 bg-slate-950 rounded-lg">
                <div className="text-sm text-slate-500 mb-1">Home xG</div>
                <div className="text-2xl font-bold text-slate-300">
                  {match.prediction.base.homeXg.toFixed(2)}
                </div>
              </div>
              <div className="text-center p-4 bg-slate-950 rounded-lg border border-green-500/30">
                <div className="text-sm text-slate-500 mb-1">Total xG</div>
                <div className="text-2xl font-bold text-green-400">
                  {match.prediction.base.totalXg.toFixed(2)}
                </div>
              </div>
              <div className="text-center p-4 bg-slate-950 rounded-lg">
                <div className="text-sm text-slate-500 mb-1">Away xG</div>
                <div className="text-2xl font-bold text-slate-300">
                  {match.prediction.base.awayXg.toFixed(2)}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Probability Bars */}
      {match.prediction && (
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Activity className="w-5 h-5 text-green-500" />
              Goal Probability Analysis
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <ProbabilityBar
              label="Over/Under 0.5 Goals"
              baseValue={match.prediction.base.over0_5}
              aiValue={match.prediction.aiAdjusted.over0_5}
              threshold="0.5"
            />
            <ProbabilityBar
              label="Over/Under 1.5 Goals"
              baseValue={match.prediction.base.over1_5}
              aiValue={match.prediction.aiAdjusted.over1_5}
              threshold="1.5"
            />
            <ProbabilityBar
              label="Over/Under 2.5 Goals"
              baseValue={match.prediction.base.over2_5}
              aiValue={match.prediction.aiAdjusted.over2_5}
              threshold="2.5"
            />
            <ProbabilityBar
              label="Over/Under 3.5 Goals"
              baseValue={match.prediction.base.over3_5}
              aiValue={match.prediction.aiAdjusted.over3_5}
              threshold="3.5"
            />
          </CardContent>
        </Card>
      )}

      {/* Team Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Home Team Stats */}
        {match.homeStats && (
          <Card className="bg-slate-900 border-slate-800">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <div className="team-badge text-xs">{match.homeTeamShort}</div>
                {match.homeTeam} Stats
                <span className="ml-auto flex items-center gap-1 text-xs text-slate-500">
                  Last 30 matches
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-950 rounded p-3 text-center">
                  <div className="text-xs text-slate-500 mb-1">Avg Scored</div>
                  <div className="text-lg font-bold text-green-400">{match.homeStats.avgScored.toFixed(2)}</div>
                </div>
                <div className="bg-slate-950 rounded p-3 text-center">
                  <div className="text-xs text-slate-500 mb-1">Avg Conceded</div>
                  <div className="text-lg font-bold text-red-400">{match.homeStats.avgConceded.toFixed(2)}</div>
                </div>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500">Over 2.5 Rate</span>
                <span className="font-medium text-slate-300">
                  {Math.round(match.homeStats.over2_5Rate * 100)}%
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500">Form Trend</span>
                <span className="flex items-center gap-1 font-medium text-slate-300">
                  {match.homeStats.last5Trend}
                  {getTrendIcon(match.homeStats.last5Trend)}
                </span>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Away Team Stats */}
        {match.awayStats && (
          <Card className="bg-slate-900 border-slate-800">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <div className="team-badge text-xs">{match.awayTeamShort}</div>
                {match.awayTeam} Stats
                <span className="ml-auto flex items-center gap-1 text-xs text-slate-500">
                  Last 30 matches
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-950 rounded p-3 text-center">
                  <div className="text-xs text-slate-500 mb-1">Avg Scored</div>
                  <div className="text-lg font-bold text-green-400">{match.awayStats.avgScored.toFixed(2)}</div>
                </div>
                <div className="bg-slate-950 rounded p-3 text-center">
                  <div className="text-xs text-slate-500 mb-1">Avg Conceded</div>
                  <div className="text-lg font-bold text-red-400">{match.awayStats.avgConceded.toFixed(2)}</div>
                </div>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500">Over 2.5 Rate</span>
                <span className="font-medium text-slate-300">
                  {Math.round(match.awayStats.over2_5Rate * 100)}%
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500">Form Trend</span>
                <span className="flex items-center gap-1 font-medium text-slate-300">
                  {match.awayStats.last5Trend}
                  {getTrendIcon(match.awayStats.last5Trend)}
                </span>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Context Data */}
      <Card className="bg-slate-900 border-slate-800">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Info className="w-5 h-5 text-green-500" />
            Match Context
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {match.weatherCondition && (
              <div className="flex items-center gap-2 text-sm">
                <Cloud className="w-4 h-4 text-slate-500" />
                <span className="text-slate-400">Weather:</span>
                <span className="text-slate-300">{match.weatherCondition}</span>
              </div>
            )}
            {match.windSpeed !== undefined && (
              <div className="flex items-center gap-2 text-sm">
                <Wind className="w-4 h-4 text-slate-500" />
                <span className="text-slate-400">Wind:</span>
                <span className="text-slate-300">{match.windSpeed} km/h</span>
              </div>
            )}
            {match.injuries && (
              <div className="flex items-center gap-2 text-sm">
                <UserX className="w-4 h-4 text-slate-500" />
                <span className="text-slate-400">Injuries:</span>
                <span className="text-slate-300">{match.injuries.home.length + match.injuries.away.length}</span>
              </div>
            )}
            {match.prediction?.adjustments.total !== undefined && (
              <div className="flex items-center gap-2 text-sm">
                <AlertTriangle className="w-4 h-4 text-slate-500" />
                <span className="text-slate-400">AI Adj:</span>
                <span className={`font-medium ${
                  match.prediction.adjustments.total > 0 ? 'text-green-400' : 
                  match.prediction.adjustments.total < 0 ? 'text-red-400' : 'text-slate-300'
                }`}>
                  {match.prediction.adjustments.total > 0 ? '+' : ''}
                  {(match.prediction.adjustments.total * 100).toFixed(1)}%
                </span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* AI Explanation */}
      {match.prediction?.explanation && match.prediction.explanation.length > 0 && (
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader 
            className="pb-3 cursor-pointer"
            onClick={() => setShowExplanation(!showExplanation)}
          >
            <CardTitle className="flex items-center gap-2 text-lg">
              <Activity className="w-5 h-5 text-green-500" />
              AI Adjustment Explanation
              {showExplanation ? (
                <ChevronUp className="w-5 h-5 ml-auto text-slate-500" />
              ) : (
                <ChevronDown className="w-5 h-5 ml-auto text-slate-500" />
              )}
            </CardTitle>
          </CardHeader>
          {showExplanation && (
            <CardContent>
              <ul className="space-y-2">
                {match.prediction.explanation.map((item, index) => (
                  <li key={index} className="flex items-start gap-2 text-sm text-slate-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-500 mt-2 flex-shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
            </CardContent>
          )}
        </Card>
      )}

      {/* Last Updated */}
      {match.prediction?.calculatedAt && (
        <div className="text-center text-xs text-slate-500">
          Last calculated: {new Date(match.prediction.calculatedAt).toLocaleString()}
        </div>
      )}
    </div>
  );
}
