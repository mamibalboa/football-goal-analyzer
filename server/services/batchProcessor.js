/**
 * Batch Processor Service
 * Runs daily at 00:00 to fetch data and calculate predictions
 */

const { format, addDays } = require('date-fns');
const { run, get, all } = require('../database/connection');
const goalModel = require('../models/goalModel');
const aiAdjustment = require('../models/aiAdjustment');
const footballDataService = require('./footballDataService');
const mockDataService = require('./mockDataService');

// Use real APIs by default, fallback to mock if USE_REAL_APIS is false
const USE_REAL_APIS = process.env.USE_REAL_APIS !== 'false';

class BatchProcessor {
    constructor() {
        this.isRunning = false;
    }

    /**
     * Start the batch process
     */
    async start(batchType = 'daily') {
        if (this.isRunning) {
            console.log('Batch process already running');
            return { success: false, message: 'Already running' };
        }

        this.isRunning = true;
        const startTime = Date.now();
        let batchLogId = null;

        try {
            console.log(`Starting ${batchType} batch process...`);

            // Create batch log entry
            const batchResult = await run(
                'INSERT INTO batch_logs (batch_type, status) VALUES (?, ?)',
                [batchType, 'running']
            );
            batchLogId = batchResult.id;

            // Step 1: Fetch today's matches
            console.log('Fetching today\'s matches...');
            let todaysMatches = [];
            
            if (USE_REAL_APIS) {
                try {
                    todaysMatches = await footballDataService.getTodaysMatches();
                    console.log(`Found ${todaysMatches.length} matches from real APIs`);
                } catch (error) {
                    console.log('Real API failed, falling back to mock data:', error.message);
                    todaysMatches = await mockDataService.getTodaysMatches();
                }
            } else {
                todaysMatches = await mockDataService.getTodaysMatches();
            }
            
            console.log(`Found ${todaysMatches.length} matches for today`);

            // Step 2: Process each match
            let processedCount = 0;
            let predictionsCount = 0;

            for (const match of todaysMatches) {
                try {
                    await this.processMatch(match);
                    processedCount++;
                    predictionsCount++;
                } catch (error) {
                    console.error(`Error processing match ${match.id}:`, error.message);
                }
            }

            // Step 3: Generate daily bulletin
            console.log('Generating daily bulletin...');
            await this.generateDailyBulletin();

            // Update batch log
            const executionTime = Date.now() - startTime;
            await run(
                `UPDATE batch_logs 
                 SET status = ?, completed_at = ?, matches_processed = ?, predictions_calculated = ?, execution_time_ms = ?
                 WHERE id = ?`,
                ['completed', format(new Date(), 'yyyy-MM-dd HH:mm:ss'), processedCount, predictionsCount, executionTime, batchLogId]
            );

            console.log(`Batch process completed in ${executionTime}ms`);
            this.isRunning = false;

            return {
                success: true,
                matchesProcessed: processedCount,
                predictionsCalculated: predictionsCount,
                executionTime
            };

        } catch (error) {
            console.error('Batch process failed:', error);

            // Update batch log with error
            if (batchLogId) {
                await run(
                    'UPDATE batch_logs SET status = ?, errors = ? WHERE id = ?',
                    ['failed', error.message, batchLogId]
                );
            }

            this.isRunning = false;
            return { success: false, error: error.message };
        }
    }

    /**
     * Process a single match
     */
    async processMatch(match) {
        // Get or create teams
        const homeTeam = await this.getOrCreateTeam({
            id: match.home_team_id,
            name: match.home_team_name,
            shortName: match.home_team_short,
            league: match.league
        });

        const awayTeam = await this.getOrCreateTeam({
            id: match.away_team_id,
            name: match.away_team_name,
            shortName: match.away_team_short,
            league: match.league
        });

        // Store match in database
        const matchResult = await run(
            `INSERT OR REPLACE INTO matches 
             (external_id, home_team_id, away_team_id, match_date, league, is_completed, weather_condition, wind_speed)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [match.id, homeTeam.id, awayTeam.id, match.match_date, match.league, 0, match.weather_condition, match.wind_speed]
        );
        const matchDbId = matchResult.id;

        // Fetch last 30 matches for each team
        let homeTeamMatches = [];
        let awayTeamMatches = [];
        
        if (USE_REAL_APIS) {
            try {
                homeTeamMatches = await footballDataService.getTeamLast30Matches(match.home_team_id);
                awayTeamMatches = await footballDataService.getTeamLast30Matches(match.away_team_id);
            } catch (error) {
                console.log('Real API team matches failed, using mock:', error.message);
                homeTeamMatches = await mockDataService.getTeamLast30Matches(match.home_team_id);
                awayTeamMatches = await mockDataService.getTeamLast30Matches(match.away_team_id);
            }
        } else {
            homeTeamMatches = await mockDataService.getTeamLast30Matches(match.home_team_id);
            awayTeamMatches = await mockDataService.getTeamLast30Matches(match.away_team_id);
        }

        // Get league average goals
        const league = (await mockDataService.getLeagues()).find(l => l.name === match.league);
        const leagueAvgGoals = league ? league.avgGoals : 2.67;

        // Calculate base prediction
        const basePrediction = goalModel.predictMatch(
            homeTeamMatches,
            awayTeamMatches,
            match.home_team_id,
            match.away_team_id,
            leagueAvgGoals
        );

        // Store team stats
        await this.storeTeamStats(homeTeam.id, basePrediction.homeStats, true);
        await this.storeTeamStats(awayTeam.id, basePrediction.awayStats, false);

        // Get contextual data
        let homeInjuries = [];
        let awayInjuries = [];
        
        if (USE_REAL_APIS) {
            try {
                homeInjuries = await footballDataService.getTeamInjuries(match.home_team_id);
                awayInjuries = await footballDataService.getTeamInjuries(match.away_team_id);
            } catch (error) {
                console.log('Real API injuries failed, using mock:', error.message);
                homeInjuries = await mockDataService.getTeamInjuries(match.home_team_id);
                awayInjuries = await mockDataService.getTeamInjuries(match.away_team_id);
            }
        } else {
            homeInjuries = await mockDataService.getTeamInjuries(match.home_team_id);
            awayInjuries = await mockDataService.getTeamInjuries(match.away_team_id);
        }

        // AI adjustment
        const aiContext = {
            homeStats: basePrediction.homeStats,
            awayStats: basePrediction.awayStats,
            weatherCondition: match.weather_condition,
            windSpeed: match.wind_speed,
            homeInjuries: homeInjuries.filter(i => i.absence_type === 'injury'),
            awayInjuries: awayInjuries.filter(i => i.absence_type === 'injury'),
            homeSuspensions: homeInjuries.filter(i => i.absence_type === 'suspension'),
            awaySuspensions: awayInjuries.filter(i => i.absence_type === 'suspension'),
            homeTopScorerAvailable: Math.random() > 0.15, // 85% chance available
            awayTopScorerAvailable: Math.random() > 0.15,
            homeTopScorerName: 'Top Scorer',
            awayTopScorerName: 'Top Scorer',
            matchImportance: this.determineMatchImportance(homeTeam, awayTeam)
        };

        const aiResult = aiAdjustment.adjustProbabilities(
            basePrediction.probabilities,
            aiContext
        );

        // Store prediction
        await run(
            `INSERT OR REPLACE INTO predictions 
             (match_id, calculated_at,
              base_home_xg, base_away_xg, base_total_xg,
              base_over_0_5, base_over_1_5, base_over_2_5, base_over_3_5,
              base_under_0_5, base_under_1_5, base_under_2_5, base_under_3_5,
              ai_over_0_5, ai_over_1_5, ai_over_2_5, ai_over_3_5,
              ai_under_0_5, ai_under_1_5, ai_under_2_5, ai_under_3_5,
              ai_adjustment_explanation, ai_confidence_score, ai_risk_level,
              weather_adjustment, injury_adjustment, suspension_adjustment,
              topscorer_adjustment, trend_adjustment, importance_adjustment, total_adjustment,
              weather_condition, wind_speed, key_injuries_count, key_suspensions_count,
              topscorer_available, match_importance)
             VALUES (?, datetime('now'), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                matchDbId,
                basePrediction.expectedGoals.homeXg,
                basePrediction.expectedGoals.awayXg,
                basePrediction.expectedGoals.totalXg,
                basePrediction.probabilities.over0_5,
                basePrediction.probabilities.over1_5,
                basePrediction.probabilities.over2_5,
                basePrediction.probabilities.over3_5,
                basePrediction.probabilities.under0_5,
                basePrediction.probabilities.under1_5,
                basePrediction.probabilities.under2_5,
                basePrediction.probabilities.under3_5,
                aiResult.adjustedProbs.over0_5,
                aiResult.adjustedProbs.over1_5,
                aiResult.adjustedProbs.over2_5,
                aiResult.adjustedProbs.over3_5,
                aiResult.adjustedProbs.under0_5,
                aiResult.adjustedProbs.under1_5,
                aiResult.adjustedProbs.under2_5,
                aiResult.adjustedProbs.under3_5,
                JSON.stringify(aiResult.explanation),
                aiResult.confidenceScore,
                aiResult.riskLevel,
                aiResult.adjustments.weather,
                aiResult.adjustments.homeInjury + aiResult.adjustments.awayInjury,
                aiResult.adjustments.homeSuspension + aiResult.adjustments.awaySuspension,
                aiResult.adjustments.homeTopScorer + aiResult.adjustments.awayTopScorer,
                aiResult.adjustments.trend,
                aiResult.adjustments.importance,
                aiResult.adjustments.total,
                match.weather_condition,
                match.wind_speed,
                aiResult.contextData.keyInjuriesCount,
                aiResult.contextData.keySuspensionsCount,
                aiResult.contextData.homeTopScorerAvailable && aiResult.contextData.awayTopScorerAvailable ? 1 : 0,
                aiContext.matchImportance
            ]
        );

        return { success: true };
    }

    /**
     * Get or create team in database
     */
    async getOrCreateTeam(teamData) {
        // Check if team exists
        let team = await get('SELECT * FROM teams WHERE external_id = ?', [teamData.id]);
        
        if (!team) {
            // Create team
            const league = (await mockDataService.getLeagues()).find(l => l.name === teamData.league);
            const result = await run(
                'INSERT INTO teams (external_id, name, short_name, league, league_avg_goals) VALUES (?, ?, ?, ?, ?)',
                [teamData.id, teamData.name, teamData.shortName, teamData.league, league ? league.avgGoals : 2.67]
            );
            
            team = {
                id: result.id,
                external_id: teamData.id,
                name: teamData.name,
                short_name: teamData.shortName,
                league: teamData.league
            };
        }
        
        return team;
    }

    /**
     * Store team statistics
     */
    async storeTeamStats(teamId, stats, isHome) {
        await run(
            `INSERT INTO team_stats 
             (team_id, avg_scored, avg_conceded, matches_count,
              over_0_5_rate, over_1_5_rate, over_2_5_rate, over_3_5_rate,
              home_avg_scored, home_avg_conceded, home_matches_count,
              away_avg_scored, away_avg_conceded, away_matches_count,
              last5_avg_scored, last5_avg_conceded, last5_trend)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                teamId,
                stats.avgScored,
                stats.avgConceded,
                stats.matchesCount,
                stats.over0_5Rate,
                stats.over1_5Rate,
                stats.over2_5Rate,
                stats.over3_5Rate,
                stats.homeAvgScored,
                stats.homeAvgConceded,
                stats.homeMatchesCount,
                stats.awayAvgScored,
                stats.awayAvgConceded,
                stats.awayMatchesCount,
                stats.last5AvgScored,
                stats.last5AvgConceded,
                stats.last5Trend
            ]
        );
    }

    /**
     * Determine match importance
     */
    determineMatchImportance(homeTeam, awayTeam) {
        const rand = Math.random();
        
        if (rand < 0.05) return 'derby';
        if (rand < 0.10) return 'title_decider';
        if (rand < 0.15) return 'relegation';
        if (rand < 0.20) return 'champions_league';
        
        return 'regular';
    }

    /**
     * Generate daily bulletin with top matches
     */
    async generateDailyBulletin() {
        const today = format(new Date(), 'yyyy-MM-dd');
        
        // Get all predictions for today with match details
        const predictions = await all(`
            SELECT 
                p.*,
                m.id as match_db_id,
                m.external_id as match_id,
                m.home_team_id,
                m.away_team_id,
                m.league,
                ht.name as home_team_name,
                ht.short_name as home_team_short,
                at.name as away_team_name,
                at.short_name as away_team_short
            FROM predictions p
            JOIN matches m ON p.match_id = m.id
            JOIN teams ht ON m.home_team_id = ht.id
            JOIN teams at ON m.away_team_id = at.id
            WHERE m.match_date = ?
            ORDER BY p.calculated_at DESC
        `, [today]);

        // Select top 5 high goal matches
        const highGoalMatches = predictions
            .filter(p => p.ai_over_2_5 > 0.70 && p.base_total_xg > 2.8 && p.ai_confidence_score > 75)
            .sort((a, b) => b.ai_over_2_5 - a.ai_over_2_5)
            .slice(0, 5)
            .map(p => ({
                matchId: p.match_id,
                homeTeam: p.home_team_name,
                awayTeam: p.away_team_name,
                homeShort: p.home_team_short,
                awayShort: p.away_team_short,
                over2_5Prob: p.ai_over_2_5,
                totalXg: p.base_total_xg,
                confidence: p.ai_confidence_score,
                riskLevel: p.ai_risk_level
            }));

        // Select top 5 low goal matches
        const lowGoalMatches = predictions
            .filter(p => p.ai_over_2_5 < 0.40 && p.base_total_xg < 2.3 && p.ai_confidence_score > 70)
            .sort((a, b) => a.ai_over_2_5 - b.ai_over_2_5)
            .slice(0, 5)
            .map(p => ({
                matchId: p.match_id,
                homeTeam: p.home_team_name,
                awayTeam: p.away_team_name,
                homeShort: p.home_team_short,
                awayShort: p.away_team_short,
                over2_5Prob: p.ai_over_2_5,
                totalXg: p.base_total_xg,
                confidence: p.ai_confidence_score,
                riskLevel: p.ai_risk_level
            }));

        // Store bulletin
        await run(
            `INSERT OR REPLACE INTO daily_bulletins 
             (bulletin_date, high_goal_matches, low_goal_matches, total_matches_processed, high_goal_count, low_goal_count)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
                today,
                JSON.stringify(highGoalMatches),
                JSON.stringify(lowGoalMatches),
                predictions.length,
                highGoalMatches.length,
                lowGoalMatches.length
            ]
        );

        console.log(`Daily bulletin created: ${highGoalMatches.length} high goal, ${lowGoalMatches.length} low goal matches`);
    }

    /**
     * Get batch status
     */
    async getStatus() {
        const lastBatch = await get(
            'SELECT * FROM batch_logs ORDER BY started_at DESC LIMIT 1'
        );
        
        return {
            isRunning: this.isRunning,
            lastBatch: lastBatch || null
        };
    }
}

module.exports = new BatchProcessor();
