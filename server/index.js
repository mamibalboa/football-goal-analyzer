/**
 * Football Goal Probability Analysis API Server
 */

const express = require('express');
const cors = require('cors');
const path = require('path');
const cron = require('node-cron');
const { format } = require('date-fns');

const { initializeDatabase, run, get, all } = require('./database/connection');
const batchProcessor = require('./services/batchProcessor');
const footballDataService = require('./services/footballDataService');
const mockDataService = require('./services/mockDataService');

// Use real APIs by default, fallback to mock if USE_REAL_APIS is false
const USE_REAL_APIS = process.env.USE_REAL_APIS !== 'false';

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize database and mock data
async function initialize() {
    await initializeDatabase();
    await mockDataService.initialize();
    console.log('Server initialization complete');
}

// Schedule daily batch at 00:00
cron.schedule('0 0 * * *', async () => {
    console.log('Running scheduled daily batch...');
    await batchProcessor.start('daily');
});

// Also run batch on startup for demo purposes
setTimeout(async () => {
    console.log('Running initial batch for demo...');
    await batchProcessor.start('manual');
}, 5000);

// ===== API ROUTES =====

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Get all leagues
app.get('/api/leagues', async (req, res) => {
    try {
        let leagues;
        if (USE_REAL_APIS) {
            try {
                leagues = await footballDataService.getLeagues();
            } catch (error) {
                console.log('Real API leagues failed, using mock:', error.message);
                leagues = await mockDataService.getLeagues();
            }
        } else {
            leagues = await mockDataService.getLeagues();
        }
        res.json(leagues);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get teams by league
app.get('/api/teams', async (req, res) => {
    try {
        const { league } = req.query;
        let teams;
        
        if (USE_REAL_APIS) {
            try {
                if (league) {
                    teams = await footballDataService.getTeamsByLeague(league);
                } else {
                    teams = await footballDataService.getAllTeams();
                }
            } catch (error) {
                console.log('Real API teams failed, using mock:', error.message);
                if (league) {
                    teams = await mockDataService.getTeamsByLeague(league);
                } else {
                    teams = await mockDataService.getAllTeams();
                }
            }
        } else {
            if (league) {
                teams = await mockDataService.getTeamsByLeague(league);
            } else {
                teams = await mockDataService.getAllTeams();
            }
        }
        
        res.json(teams);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get today's matches with predictions
app.get('/api/matches/today', async (req, res) => {
    try {
        const today = format(new Date(), 'yyyy-MM-dd');
        
        const matches = await all(`
            SELECT 
                m.id,
                m.external_id as matchId,
                m.match_date as matchDate,
                m.league,
                m.weather_condition as weatherCondition,
                m.wind_speed as windSpeed,
                ht.name as homeTeam,
                ht.short_name as homeTeamShort,
                at.name as awayTeam,
                at.short_name as awayTeamShort,
                p.base_total_xg as baseTotalXg,
                p.base_over_0_5 as baseOver0_5,
                p.base_over_1_5 as baseOver1_5,
                p.base_over_2_5 as baseOver2_5,
                p.base_over_3_5 as baseOver3_5,
                p.ai_over_0_5 as aiOver0_5,
                p.ai_over_1_5 as aiOver1_5,
                p.ai_over_2_5 as aiOver2_5,
                p.ai_over_3_5 as aiOver3_5,
                p.ai_confidence_score as confidenceScore,
                p.ai_risk_level as riskLevel,
                p.calculated_at as calculatedAt
            FROM matches m
            JOIN teams ht ON m.home_team_id = ht.id
            JOIN teams at ON m.away_team_id = at.id
            LEFT JOIN predictions p ON m.id = p.match_id
            WHERE m.match_date = ?
            ORDER BY p.ai_confidence_score DESC
        `, [today]);
        
        res.json(matches);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get match details with full prediction
app.get('/api/matches/:matchId', async (req, res) => {
    try {
        const { matchId } = req.params;
        
        const match = await get(`
            SELECT 
                m.id,
                m.external_id as matchId,
                m.match_date as matchDate,
                m.league,
                m.weather_condition as weatherCondition,
                m.wind_speed as windSpeed,
                ht.id as homeTeamId,
                ht.name as homeTeam,
                ht.short_name as homeTeamShort,
                at.id as awayTeamId,
                at.name as awayTeam,
                at.short_name as awayTeamShort
            FROM matches m
            JOIN teams ht ON m.home_team_id = ht.id
            JOIN teams at ON m.away_team_id = at.id
            WHERE m.external_id = ?
        `, [matchId]);
        
        if (!match) {
            return res.status(404).json({ error: 'Match not found' });
        }
        
        // Get prediction
        const prediction = await get(`
            SELECT * FROM predictions WHERE match_id = ?
        `, [match.id]);
        
        // Get team stats
        const homeStats = await get(`
            SELECT * FROM team_stats 
            WHERE team_id = ? 
            ORDER BY calculated_at DESC LIMIT 1
        `, [match.homeTeamId]);
        
        const awayStats = await get(`
            SELECT * FROM team_stats 
            WHERE team_id = ? 
            ORDER BY calculated_at DESC LIMIT 1
        `, [match.awayTeamId]);
        
        // Get injuries
        const homeInjuries = await all(`
            SELECT * FROM player_absences 
            WHERE team_id = ? AND absence_type = 'injury'
        `, [match.homeTeamId]);
        
        const awayInjuries = await all(`
            SELECT * FROM player_absences 
            WHERE team_id = ? AND absence_type = 'injury'
        `, [match.awayTeamId]);
        
        res.json({
            ...match,
            prediction: prediction ? {
                base: {
                    homeXg: prediction.base_home_xg,
                    awayXg: prediction.base_away_xg,
                    totalXg: prediction.base_total_xg,
                    over0_5: prediction.base_over_0_5,
                    over1_5: prediction.base_over_1_5,
                    over2_5: prediction.base_over_2_5,
                    over3_5: prediction.base_over_3_5,
                    under0_5: prediction.base_under_0_5,
                    under1_5: prediction.base_under_1_5,
                    under2_5: prediction.base_under_2_5,
                    under3_5: prediction.base_under_3_5
                },
                aiAdjusted: {
                    over0_5: prediction.ai_over_0_5,
                    over1_5: prediction.ai_over_1_5,
                    over2_5: prediction.ai_over_2_5,
                    over3_5: prediction.ai_over_3_5,
                    under0_5: prediction.ai_under_0_5,
                    under1_5: prediction.ai_under_1_5,
                    under2_5: prediction.ai_under_2_5,
                    under3_5: prediction.ai_under_3_5
                },
                adjustments: {
                    weather: prediction.weather_adjustment,
                    injury: prediction.injury_adjustment,
                    suspension: prediction.suspension_adjustment,
                    topScorer: prediction.topscorer_adjustment,
                    trend: prediction.trend_adjustment,
                    importance: prediction.importance_adjustment,
                    total: prediction.total_adjustment
                },
                explanation: prediction.ai_adjustment_explanation ? 
                    JSON.parse(prediction.ai_adjustment_explanation) : [],
                confidenceScore: prediction.ai_confidence_score,
                riskLevel: prediction.ai_risk_level,
                calculatedAt: prediction.calculated_at
            } : null,
            homeStats: homeStats ? {
                avgScored: homeStats.avg_scored,
                avgConceded: homeStats.avg_conceded,
                matchesCount: homeStats.matches_count,
                over0_5Rate: homeStats.over_0_5_rate,
                over1_5Rate: homeStats.over_1_5_rate,
                over2_5Rate: homeStats.over_2_5_rate,
                over3_5Rate: homeStats.over_3_5_rate,
                homeAvgScored: homeStats.home_avg_scored,
                homeAvgConceded: homeStats.home_avg_conceded,
                awayAvgScored: homeStats.away_avg_scored,
                awayAvgConceded: homeStats.away_avg_conceded,
                last5Trend: homeStats.last5_trend
            } : null,
            awayStats: awayStats ? {
                avgScored: awayStats.avg_scored,
                avgConceded: awayStats.avg_conceded,
                matchesCount: awayStats.matches_count,
                over0_5Rate: awayStats.over_0_5_rate,
                over1_5Rate: awayStats.over_1_5_rate,
                over2_5Rate: awayStats.over_2_5_rate,
                over3_5Rate: awayStats.over_3_5_rate,
                homeAvgScored: awayStats.home_avg_scored,
                homeAvgConceded: awayStats.home_avg_conceded,
                awayAvgScored: awayStats.away_avg_scored,
                awayAvgConceded: awayStats.away_avg_conceded,
                last5Trend: awayStats.last5_trend
            } : null,
            injuries: {
                home: homeInjuries,
                away: awayInjuries
            }
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get daily bulletin
app.get('/api/bulletin', async (req, res) => {
    try {
        const today = format(new Date(), 'yyyy-MM-dd');
        
        const bulletin = await get(`
            SELECT * FROM daily_bulletins WHERE bulletin_date = ?
        `, [today]);
        
        if (!bulletin) {
            return res.json({ 
                date: today,
                highGoalMatches: [],
                lowGoalMatches: [],
                message: 'No bulletin available yet. Please wait for batch processing.'
            });
        }
        
        res.json({
            date: bulletin.bulletin_date,
            highGoalMatches: JSON.parse(bulletin.high_goal_matches),
            lowGoalMatches: JSON.parse(bulletin.low_goal_matches),
            totalMatches: bulletin.total_matches_processed,
            highGoalCount: bulletin.high_goal_count,
            lowGoalCount: bulletin.low_goal_count
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ===== ADMIN ROUTES =====

// Get batch status
app.get('/api/admin/batch-status', async (req, res) => {
    try {
        const status = await batchProcessor.getStatus();
        const recentLogs = await all(`
            SELECT * FROM batch_logs 
            ORDER BY started_at DESC 
            LIMIT 10
        `);
        
        res.json({
            ...status,
            recentLogs
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Trigger manual batch
app.post('/api/admin/trigger-batch', async (req, res) => {
    try {
        const result = await batchProcessor.start('manual');
        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get API health status
app.get('/api/admin/api-health', async (req, res) => {
    try {
        const healthChecks = await all(`
            SELECT * FROM api_health 
            ORDER BY checked_at DESC 
            LIMIT 20
        `);
        
        res.json({
            checks: healthChecks,
            overall: healthChecks.length > 0 && healthChecks[0].status === 'healthy' ? 'healthy' : 'degraded'
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get accuracy tracking
app.get('/api/admin/accuracy', async (req, res) => {
    try {
        const stats = await get(`
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN prediction_correct = 1 THEN 1 ELSE 0 END) as correct,
                AVG(CASE WHEN prediction_correct = 1 THEN 1.0 ELSE 0 END) * 100 as accuracyRate
            FROM accuracy_tracking
        `);
        
        const recent = await all(`
            SELECT 
                at.*,
                m.home_team_id,
                m.away_team_id,
                ht.name as home_team_name,
                at.name as away_team_name
            FROM accuracy_tracking at
            JOIN matches m ON at.match_id = m.id
            JOIN teams ht ON m.home_team_id = ht.id
            JOIN teams at ON m.away_team_id = at.id
            ORDER BY at.assessed_at DESC
            LIMIT 20
        `);
        
        res.json({
            statistics: stats,
            recentAssessments: recent
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get last update info
app.get('/api/admin/last-update', async (req, res) => {
    try {
        const lastBatch = await get(`
            SELECT * FROM batch_logs 
            WHERE status = 'completed'
            ORDER BY completed_at DESC 
            LIMIT 1
        `);
        
        const predictionCount = await get(`
            SELECT COUNT(*) as count FROM predictions
        `);
        
        const matchCount = await get(`
            SELECT COUNT(*) as count FROM matches
        `);
        
        res.json({
            lastBatch: lastBatch ? {
                type: lastBatch.batch_type,
                completedAt: lastBatch.completed_at,
                matchesProcessed: lastBatch.matches_processed,
                predictionsCalculated: lastBatch.predictions_calculated,
                executionTimeMs: lastBatch.execution_time_ms
            } : null,
            totals: {
                predictions: predictionCount.count,
                matches: matchCount.count
            }
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Serve static files
app.use(express.static(path.join(__dirname, '..', 'dist')));

// Catch-all route for SPA
app.use((req, res) => {
    res.sendFile(path.join(__dirname, '..', 'dist', 'index.html'));
});

// Start server
initialize().then(() => {
    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
}).catch(err => {
    console.error('Failed to initialize server:', err);
    process.exit(1);
});

module.exports = app;
