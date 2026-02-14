/**
 * Mathematical Goal Model - Base Engine
 * Calculates goal probabilities using Poisson distribution
 * Based strictly on last 30 completed matches
 */

class GoalModel {
    constructor() {
        // Default league average goals per match
        this.defaultLeagueAvgGoals = 2.67;
    }

    /**
     * Calculate factorial for Poisson distribution
     */
    factorial(n) {
        if (n === 0 || n === 1) return 1;
        let result = 1;
        for (let i = 2; i <= n; i++) {
            result *= i;
        }
        return result;
    }

    /**
     * Poisson probability mass function
     * P(X = k) = (λ^k * e^(-λ)) / k!
     */
    poissonProbability(lambda, k) {
        return (Math.pow(lambda, k) * Math.exp(-lambda)) / this.factorial(k);
    }

    /**
     * Calculate cumulative Poisson probability P(X <= k)
     */
    poissonCDF(lambda, k) {
        let sum = 0;
        for (let i = 0; i <= k; i++) {
            sum += this.poissonProbability(lambda, i);
        }
        return sum;
    }

    /**
     * Calculate team statistics from last 30 matches
     */
    calculateTeamStats(matches, teamId, isHome) {
        // Sort by date descending and take last 30
        const sortedMatches = matches
            .filter(m => m.is_completed === 1)
            .sort((a, b) => new Date(b.match_date) - new Date(a.match_date))
            .slice(0, 30);

        if (sortedMatches.length === 0) {
            return null;
        }

        const isHomeTeam = (match) => match.home_team_id === teamId;
        
        // Calculate overall stats
        let totalScored = 0;
        let totalConceded = 0;
        let over0_5 = 0;
        let over1_5 = 0;
        let over2_5 = 0;
        let over3_5 = 0;

        // Home stats
        let homeScored = 0;
        let homeConceded = 0;
        let homeMatches = 0;

        // Away stats
        let awayScored = 0;
        let awayConceded = 0;
        let awayMatches = 0;

        // Last 5 matches trend
        const last5Matches = sortedMatches.slice(0, 5);
        let last5Scored = 0;
        let last5Conceded = 0;

        sortedMatches.forEach((match, index) => {
            const isHomeInMatch = isHomeTeam(match);
            const scored = isHomeInMatch ? match.home_goals : match.away_goals;
            const conceded = isHomeInMatch ? match.away_goals : match.home_goals;
            const totalGoals = match.home_goals + match.away_goals;

            totalScored += scored;
            totalConceded += conceded;

            // Over/Under realization
            if (totalGoals > 0.5) over0_5++;
            if (totalGoals > 1.5) over1_5++;
            if (totalGoals > 2.5) over2_5++;
            if (totalGoals > 3.5) over3_5++;

            // Home/Away specific
            if (isHomeInMatch) {
                homeScored += scored;
                homeConceded += conceded;
                homeMatches++;
            } else {
                awayScored += scored;
                awayConceded += conceded;
                awayMatches++;
            }

            // Last 5 trend
            if (index < 5) {
                last5Scored += scored;
                last5Conceded += conceded;
            }
        });

        const matchCount = sortedMatches.length;

        // Determine trend
        const recentAvg = last5Scored / 5;
        const olderAvg = (totalScored - last5Scored) / Math.max(matchCount - 5, 1);
        let trend = 'stable';
        if (recentAvg > olderAvg * 1.2) trend = 'improving';
        else if (recentAvg < olderAvg * 0.8) trend = 'declining';

        return {
            avgScored: totalScored / matchCount,
            avgConceded: totalConceded / matchCount,
            matchesCount: matchCount,
            over0_5Rate: over0_5 / matchCount,
            over1_5Rate: over1_5 / matchCount,
            over2_5Rate: over2_5 / matchCount,
            over3_5Rate: over3_5 / matchCount,
            homeAvgScored: homeMatches > 0 ? homeScored / homeMatches : null,
            homeAvgConceded: homeMatches > 0 ? homeConceded / homeMatches : null,
            homeMatchesCount: homeMatches,
            awayAvgScored: awayMatches > 0 ? awayScored / awayMatches : null,
            awayAvgConceded: awayMatches > 0 ? awayConceded / awayMatches : null,
            awayMatchesCount: awayMatches,
            last5AvgScored: last5Scored / 5,
            last5AvgConceded: last5Conceded / 5,
            last5Trend: trend
        };
    }

    /**
     * Calculate expected goals (xG) for a match
     */
    calculateExpectedGoals(homeStats, awayStats, leagueAvgGoals = this.defaultLeagueAvgGoals) {
        // Use home/away specific stats when available
        const homeScored = homeStats.homeAvgScored || homeStats.avgScored;
        const homeConceded = homeStats.homeAvgConceded || homeStats.avgConceded;
        const awayScored = awayStats.awayAvgScored || awayStats.avgScored;
        const awayConceded = awayStats.awayAvgConceded || awayStats.avgConceded;

        // Expected goals formulas
        const homeXg = (homeScored * awayConceded) / leagueAvgGoals;
        const awayXg = (awayScored * homeConceded) / leagueAvgGoals;
        const totalXg = homeXg + awayXg;

        return {
            homeXg,
            awayXg,
            totalXg
        };
    }

    /**
     * Calculate Over/Under probabilities using Poisson distribution
     */
    calculateProbabilities(totalXg) {
        // Calculate P(total goals > threshold)
        // P(X > k) = 1 - P(X <= k) = 1 - CDF(k)
        
        const over0_5 = 1 - this.poissonCDF(totalXg, 0);  // P(X > 0)
        const over1_5 = 1 - this.poissonCDF(totalXg, 1);  // P(X > 1)
        const over2_5 = 1 - this.poissonCDF(totalXg, 2);  // P(X > 2)
        const over3_5 = 1 - this.poissonCDF(totalXg, 3);  // P(X > 3)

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

    /**
     * Full prediction calculation for a match
     */
    predictMatch(homeTeamMatches, awayTeamMatches, homeTeamId, awayTeamId, leagueAvgGoals = this.defaultLeagueAvgGoals) {
        // Calculate team stats
        const homeStats = this.calculateTeamStats(homeTeamMatches, homeTeamId, true);
        const awayStats = this.calculateTeamStats(awayTeamMatches, awayTeamId, false);

        if (!homeStats || !awayStats) {
            throw new Error('Insufficient match data for prediction');
        }

        // Calculate expected goals
        const xg = this.calculateExpectedGoals(homeStats, awayStats, leagueAvgGoals);

        // Calculate probabilities
        const probs = this.calculateProbabilities(xg.totalXg);

        return {
            homeStats,
            awayStats,
            expectedGoals: xg,
            probabilities: probs
        };
    }
}

module.exports = new GoalModel();
