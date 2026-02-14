export interface Team {
  id: string;
  name: string;
  shortName: string;
  country?: string;
  league: string;
}

export interface TeamStats {
  avgScored: number;
  avgConceded: number;
  matchesCount: number;
  over0_5Rate: number;
  over1_5Rate: number;
  over2_5Rate: number;
  over3_5Rate: number;
  homeAvgScored?: number;
  homeAvgConceded?: number;
  awayAvgScored?: number;
  awayAvgConceded?: number;
  last5Trend: string;
}

export interface Prediction {
  base: {
    homeXg: number;
    awayXg: number;
    totalXg: number;
    over0_5: number;
    over1_5: number;
    over2_5: number;
    over3_5: number;
    under0_5: number;
    under1_5: number;
    under2_5: number;
    under3_5: number;
  };
  aiAdjusted: {
    over0_5: number;
    over1_5: number;
    over2_5: number;
    over3_5: number;
    under0_5: number;
    under1_5: number;
    under2_5: number;
    under3_5: number;
  };
  adjustments: {
    weather: number;
    injury: number;
    suspension: number;
    topScorer: number;
    trend: number;
    importance: number;
    total: number;
  };
  explanation: string[];
  confidenceScore: number;
  riskLevel: 'Low' | 'Medium' | 'High';
  calculatedAt: string;
}

export interface Match {
  id: number;
  matchId: string;
  matchDate: string;
  league: string;
  weatherCondition?: string;
  windSpeed?: number;
  homeTeam: string;
  homeTeamShort: string;
  awayTeam: string;
  awayTeamShort: string;
  baseTotalXg?: number;
  baseOver0_5?: number;
  baseOver1_5?: number;
  baseOver2_5?: number;
  baseOver3_5?: number;
  aiOver0_5?: number;
  aiOver1_5?: number;
  aiOver2_5?: number;
  aiOver3_5?: number;
  confidenceScore?: number;
  riskLevel?: string;
  calculatedAt?: string;
  prediction?: Prediction;
  homeStats?: TeamStats;
  awayStats?: TeamStats;
}

export interface MatchDetail extends Match {
  injuries: {
    home: any[];
    away: any[];
  };
}

export interface BulletinMatch {
  matchId: string;
  homeTeam: string;
  awayTeam: string;
  homeShort: string;
  awayShort: string;
  over2_5Prob: number;
  totalXg: number;
  confidence: number;
  riskLevel: string;
}

export interface DailyBulletin {
  date: string;
  highGoalMatches: BulletinMatch[];
  lowGoalMatches: BulletinMatch[];
  totalMatches?: number;
  highGoalCount?: number;
  lowGoalCount?: number;
  message?: string;
}

export interface BatchLog {
  id: number;
  batch_type: string;
  started_at: string;
  completed_at: string;
  status: string;
  matches_processed: number;
  predictions_calculated: number;
  errors?: string;
  execution_time_ms: number;
}

export interface AdminStatus {
  isRunning: boolean;
  lastBatch: BatchLog | null;
  recentLogs: BatchLog[];
}
