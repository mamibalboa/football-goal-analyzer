import type { Match, MatchDetail, TeamStats, DailyBulletin } from '@/types';

// Generate realistic football data
const leagues = [
  { name: 'Premier League', country: 'England', avgGoals: 2.77 },
  { name: 'La Liga', country: 'Spain', avgGoals: 2.51 },
  { name: 'Bundesliga', country: 'Germany', avgGoals: 2.93 },
  { name: 'Serie A', country: 'Italy', avgGoals: 2.87 },
  { name: 'Ligue 1', country: 'France', avgGoals: 2.35 }
];

const teamNames: Record<string, string[]> = {
  'Premier League': ['Manchester City', 'Liverpool', 'Arsenal', 'Chelsea', 'Manchester United', 'Tottenham', 'Newcastle', 'Aston Villa', 'West Ham', 'Brighton'],
  'La Liga': ['Real Madrid', 'Barcelona', 'Atletico Madrid', 'Sevilla', 'Real Sociedad', 'Real Betis', 'Villarreal', 'Athletic Bilbao', 'Valencia', 'Celta Vigo'],
  'Bundesliga': ['Bayern Munich', 'Borussia Dortmund', 'Bayer Leverkusen', 'RB Leipzig', 'Eintracht Frankfurt', 'Wolfsburg', 'Freiburg', 'Union Berlin', 'Monchengladbach', 'Mainz'],
  'Serie A': ['Inter Milan', 'AC Milan', 'Juventus', 'Napoli', 'Roma', 'Lazio', 'Atalanta', 'Fiorentina', 'Bologna', 'Torino'],
  'Ligue 1': ['Paris Saint-Germain', 'Monaco', 'Marseille', 'Rennes', 'Lille', 'Nice', 'Lens', 'Reims', 'Lyon', 'Montpellier']
};

// Generate team short names
function getShortName(name: string): string {
  const parts = name.split(' ');
  if (parts.length > 1) {
    return parts.slice(-1)[0].substring(0, 3).toUpperCase();
  }
  return name.substring(0, 3).toUpperCase();
}

// Poisson probability calculation
function factorial(n: number): number {
  if (n === 0 || n === 1) return 1;
  let result = 1;
  for (let i = 2; i <= n; i++) result *= i;
  return result;
}

function poissonProbability(lambda: number, k: number): number {
  return (Math.pow(lambda, k) * Math.exp(-lambda)) / factorial(k);
}

function poissonCDF(lambda: number, k: number): number {
  let sum = 0;
  for (let i = 0; i <= k; i++) {
    sum += poissonProbability(lambda, i);
  }
  return sum;
}

// Generate team stats from last 30 matches
function generateTeamStats(attackStrength: number, defenseStrength: number, leagueAvg: number): TeamStats {
  const avgScored = (leagueAvg / 2) * attackStrength * (0.9 + Math.random() * 0.2);
  const avgConceded = (leagueAvg / 2) * (2 - defenseStrength) * (0.9 + Math.random() * 0.2);
  
  // Generate realistic over rates
  const over0_5Rate = 0.85 + Math.random() * 0.1;
  const over1_5Rate = 0.55 + Math.random() * 0.25;
  const over2_5Rate = 0.35 + Math.random() * 0.3;
  const over3_5Rate = 0.15 + Math.random() * 0.25;
  
  const trends = ['improving', 'declining', 'stable'];
  
  return {
    avgScored: Math.round(avgScored * 100) / 100,
    avgConceded: Math.round(avgConceded * 100) / 100,
    matchesCount: 30,
    over0_5Rate: Math.round(over0_5Rate * 100) / 100,
    over1_5Rate: Math.round(over1_5Rate * 100) / 100,
    over2_5Rate: Math.round(over2_5Rate * 100) / 100,
    over3_5Rate: Math.round(over3_5Rate * 100) / 100,
    homeAvgScored: Math.round(avgScored * 1.15 * 100) / 100,
    homeAvgConceded: Math.round(avgConceded * 0.95 * 100) / 100,
    awayAvgScored: Math.round(avgScored * 0.85 * 100) / 100,
    awayAvgConceded: Math.round(avgConceded * 1.05 * 100) / 100,
    last5Trend: trends[Math.floor(Math.random() * trends.length)]
  };
}

// Calculate expected goals
function calculateExpectedGoals(homeStats: TeamStats, awayStats: TeamStats, leagueAvg: number) {
  const homeScored = homeStats.homeAvgScored || homeStats.avgScored;
  const homeConceded = homeStats.homeAvgConceded || homeStats.avgConceded;
  const awayScored = awayStats.awayAvgScored || awayStats.avgScored;
  const awayConceded = awayStats.awayAvgConceded || awayStats.avgConceded;

  const homeXg = (homeScored * awayConceded) / leagueAvg;
  const awayXg = (awayScored * homeConceded) / leagueAvg;
  
  return {
    homeXg: Math.round(homeXg * 100) / 100,
    awayXg: Math.round(awayXg * 100) / 100,
    totalXg: Math.round((homeXg + awayXg) * 100) / 100
  };
}

// Calculate probabilities
function calculateProbabilities(totalXg: number) {
  const over0_5 = 1 - poissonCDF(totalXg, 0);
  const over1_5 = 1 - poissonCDF(totalXg, 1);
  const over2_5 = 1 - poissonCDF(totalXg, 2);
  const over3_5 = 1 - poissonCDF(totalXg, 3);

  return {
    over0_5: Math.round(over0_5 * 100) / 100,
    over1_5: Math.round(over1_5 * 100) / 100,
    over2_5: Math.round(over2_5 * 100) / 100,
    over3_5: Math.round(over3_5 * 100) / 100,
    under0_5: Math.round((1 - over0_5) * 100) / 100,
    under1_5: Math.round((1 - over1_5) * 100) / 100,
    under2_5: Math.round((1 - over2_5) * 100) / 100,
    under3_5: Math.round((1 - over3_5) * 100) / 100
  };
}

// AI adjustment
function calculateAIAdjustment(baseProbs: any, homeStats: TeamStats, awayStats: TeamStats) {
  let totalAdjustment = 0;
  const explanations: string[] = [];
  
  // Weather adjustment (random for demo)
  const weatherConditions = ['Clear', 'Light rain', 'Cloudy'];
  const weather = weatherConditions[Math.floor(Math.random() * weatherConditions.length)];
  let weatherAdj = 0;
  if (weather === 'Light rain') {
    weatherAdj = -0.03;
    explanations.push(`Weather: Light rain may slightly reduce goal scoring (${(weatherAdj * 100).toFixed(1)}%)`);
  } else if (weather === 'Clear') {
    weatherAdj = 0.02;
    explanations.push(`Weather: Clear conditions favor goal scoring (+2.0%)`);
  } else {
    explanations.push('Weather: Cloudy conditions neutral (0.0%)');
  }
  totalAdjustment += weatherAdj;
  
  // Form trend adjustment
  let trendAdj = 0;
  if (homeStats.last5Trend === 'improving') {
    trendAdj += 0.03;
    explanations.push('Form trends: Home team showing improving attack (+3.0%)');
  } else if (homeStats.last5Trend === 'declining') {
    trendAdj -= 0.03;
    explanations.push('Form trends: Home team attack declining (-3.0%)');
  }
  if (awayStats.last5Trend === 'improving') {
    trendAdj += 0.03;
    explanations.push('Form trends: Away team showing improving attack (+3.0%)');
  } else if (awayStats.last5Trend === 'declining') {
    trendAdj -= 0.03;
    explanations.push('Form trends: Away team attack declining (-3.0%)');
  }
  if (trendAdj === 0) {
    explanations.push('Form trends: Both teams stable (0.0%)');
  }
  totalAdjustment += trendAdj;
  
  // Cap total adjustment at ±15%
  totalAdjustment = Math.max(-0.15, Math.min(0.15, totalAdjustment));
  
  // Apply adjustment
  const adjustedOver2_5 = Math.max(0, Math.min(1, baseProbs.over2_5 + totalAdjustment));
  const adjustedOver1_5 = Math.max(0, Math.min(1, baseProbs.over1_5 + totalAdjustment * 0.8));
  const adjustedOver0_5 = Math.max(0, Math.min(1, baseProbs.over0_5 + totalAdjustment * 0.5));
  const adjustedOver3_5 = Math.max(0, Math.min(1, baseProbs.over3_5 + totalAdjustment * 1.2));
  
  // Calculate confidence score
  let confidence = 70;
  if (homeStats.matchesCount >= 30 && awayStats.matchesCount >= 30) confidence += 10;
  confidence += Math.floor(Math.random() * 15);
  confidence = Math.min(100, confidence);
  
  // Determine risk level
  let riskLevel: 'Low' | 'Medium' | 'High' = 'Low';
  if (confidence < 65 || Math.abs(totalAdjustment) > 0.1) riskLevel = 'Medium';
  if (confidence < 55 || Math.abs(totalAdjustment) > 0.13) riskLevel = 'High';
  
  explanations.push(`Total adjustment applied: ${totalAdjustment >= 0 ? '+' : ''}${(totalAdjustment * 100).toFixed(1)}%`);
  
  return {
    adjustedProbs: {
      over0_5: Math.round(adjustedOver0_5 * 100) / 100,
      over1_5: Math.round(adjustedOver1_5 * 100) / 100,
      over2_5: Math.round(adjustedOver2_5 * 100) / 100,
      over3_5: Math.round(adjustedOver3_5 * 100) / 100,
      under0_5: Math.round((1 - adjustedOver0_5) * 100) / 100,
      under1_5: Math.round((1 - adjustedOver1_5) * 100) / 100,
      under2_5: Math.round((1 - adjustedOver2_5) * 100) / 100,
      under3_5: Math.round((1 - adjustedOver3_5) * 100) / 100
    },
    adjustments: {
      weather: weatherAdj,
      injury: 0,
      suspension: 0,
      topScorer: 0,
      trend: trendAdj,
      importance: 0,
      total: totalAdjustment
    },
    explanation: explanations,
    confidenceScore: confidence,
    riskLevel,
    weatherCondition: weather
  };
}

// Generate today's matches
function generateTodaysMatches(): Match[] {
  const today = new Date().toISOString().split('T')[0];
  const matches: Match[] = [];
  let matchId = 1;
  
  for (const league of leagues) {
    const teams = teamNames[league.name];
    // Generate 2-3 matches per league
    const numMatches = 2 + Math.floor(Math.random() * 2);
    
    for (let i = 0; i < numMatches; i++) {
      const homeIdx = Math.floor(Math.random() * teams.length);
      let awayIdx = Math.floor(Math.random() * teams.length);
      while (awayIdx === homeIdx) awayIdx = Math.floor(Math.random() * teams.length);
      
      const homeTeam = teams[homeIdx];
      const awayTeam = teams[awayIdx];
      
      // Generate team stats
      const homeAttack = 0.8 + Math.random() * 0.4;
      const homeDefense = 0.8 + Math.random() * 0.4;
      const awayAttack = 0.8 + Math.random() * 0.4;
      const awayDefense = 0.8 + Math.random() * 0.4;
      
      const homeStats = generateTeamStats(homeAttack, homeDefense, league.avgGoals);
      const awayStats = generateTeamStats(awayAttack, awayDefense, league.avgGoals);
      
      // Calculate predictions
      const xg = calculateExpectedGoals(homeStats, awayStats, league.avgGoals);
      const baseProbs = calculateProbabilities(xg.totalXg);
      const aiResult = calculateAIAdjustment(baseProbs, homeStats, awayStats);
      
      matches.push({
        id: matchId,
        matchId: `match_${matchId}`,
        matchDate: today,
        league: league.name,
        weatherCondition: aiResult.weatherCondition,
        windSpeed: Math.floor(Math.random() * 30),
        homeTeam,
        homeTeamShort: getShortName(homeTeam),
        awayTeam,
        awayTeamShort: getShortName(awayTeam),
        baseTotalXg: xg.totalXg,
        baseOver0_5: baseProbs.over0_5,
        baseOver1_5: baseProbs.over1_5,
        baseOver2_5: baseProbs.over2_5,
        baseOver3_5: baseProbs.over3_5,
        aiOver0_5: aiResult.adjustedProbs.over0_5,
        aiOver1_5: aiResult.adjustedProbs.over1_5,
        aiOver2_5: aiResult.adjustedProbs.over2_5,
        aiOver3_5: aiResult.adjustedProbs.over3_5,
        confidenceScore: aiResult.confidenceScore,
        riskLevel: aiResult.riskLevel,
        calculatedAt: new Date().toISOString(),
        homeStats,
        awayStats,
        prediction: {
          base: { ...xg, ...baseProbs },
          aiAdjusted: aiResult.adjustedProbs,
          adjustments: aiResult.adjustments,
          explanation: aiResult.explanation,
          confidenceScore: aiResult.confidenceScore,
          riskLevel: aiResult.riskLevel,
          calculatedAt: new Date().toISOString()
        }
      });
      
      matchId++;
    }
  }
  
  return matches.sort((a, b) => (b.confidenceScore || 0) - (a.confidenceScore || 0));
}

// Generate daily bulletin
function generateDailyBulletin(matches: Match[]): DailyBulletin {
  const today = new Date().toISOString().split('T')[0];
  
  const highGoalMatches = matches
    .filter(m => (m.aiOver2_5 || 0) > 0.70 && (m.baseTotalXg || 0) > 2.8 && (m.confidenceScore || 0) > 75)
    .sort((a, b) => (b.aiOver2_5 || 0) - (a.aiOver2_5 || 0))
    .slice(0, 5)
    .map(m => ({
      matchId: m.matchId,
      homeTeam: m.homeTeam,
      awayTeam: m.awayTeam,
      homeShort: m.homeTeamShort,
      awayShort: m.awayTeamShort,
      over2_5Prob: m.aiOver2_5 || 0,
      totalXg: m.baseTotalXg || 0,
      confidence: m.confidenceScore || 0,
      riskLevel: m.riskLevel || 'Medium'
    }));
  
  const lowGoalMatches = matches
    .filter(m => (m.aiOver2_5 || 0) < 0.40 && (m.baseTotalXg || 0) < 2.3 && (m.confidenceScore || 0) > 70)
    .sort((a, b) => (a.aiOver2_5 || 0) - (b.aiOver2_5 || 0))
    .slice(0, 5)
    .map(m => ({
      matchId: m.matchId,
      homeTeam: m.homeTeam,
      awayTeam: m.awayTeam,
      homeShort: m.homeTeamShort,
      awayShort: m.awayTeamShort,
      over2_5Prob: m.aiOver2_5 || 0,
      totalXg: m.baseTotalXg || 0,
      confidence: m.confidenceScore || 0,
      riskLevel: m.riskLevel || 'Medium'
    }));
  
  return {
    date: today,
    highGoalMatches,
    lowGoalMatches,
    totalMatches: matches.length,
    highGoalCount: highGoalMatches.length,
    lowGoalCount: lowGoalMatches.length
  };
}

// Store data in memory
let cachedMatches: Match[] | null = null;
let cachedBulletin: DailyBulletin | null = null;
let lastGenerated: string = '';

function ensureData() {
  const today = new Date().toISOString().split('T')[0];
  if (!cachedMatches || lastGenerated !== today) {
    cachedMatches = generateTodaysMatches();
    cachedBulletin = generateDailyBulletin(cachedMatches);
    lastGenerated = today;
  }
}

// Mock API service
export const mockApiService = {
  async healthCheck() {
    return { status: 'ok', timestamp: new Date().toISOString() };
  },
  
  async getLeagues() {
    return leagues;
  },
  
  async getTodaysMatches(): Promise<Match[]> {
    ensureData();
    return cachedMatches || [];
  },
  
  async getMatchDetails(matchId: string): Promise<MatchDetail | null> {
    ensureData();
    const match = cachedMatches?.find(m => m.matchId === matchId);
    if (!match) return null;
    
    return {
      ...match,
      injuries: { home: [], away: [] }
    };
  },
  
  async getDailyBulletin(): Promise<DailyBulletin> {
    ensureData();
    return cachedBulletin || { date: new Date().toISOString().split('T')[0], highGoalMatches: [], lowGoalMatches: [] };
  },
  
  async getBatchStatus() {
    return {
      isRunning: false,
      lastBatch: {
        id: 1,
        batch_type: 'manual',
        started_at: new Date().toISOString(),
        completed_at: new Date().toISOString(),
        status: 'completed',
        matches_processed: cachedMatches?.length || 0,
        predictions_calculated: cachedMatches?.length || 0,
        execution_time_ms: 1500
      },
      recentLogs: []
    };
  },
  
  async triggerBatch() {
    ensureData();
    return { success: true, message: 'Batch completed' };
  },
  
  async getLastUpdate() {
    return {
      lastBatch: {
        type: 'manual',
        completedAt: new Date().toISOString(),
        matchesProcessed: cachedMatches?.length || 0,
        predictionsCalculated: cachedMatches?.length || 0,
        executionTimeMs: 1500
      },
      totals: {
        predictions: cachedMatches?.length || 0,
        matches: cachedMatches?.length || 0
      }
    };
  }
};
