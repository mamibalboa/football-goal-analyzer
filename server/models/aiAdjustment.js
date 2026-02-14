/**
 * AI Contextual Adjustment Layer
 * Adjusts base probabilities based on contextual factors
 * Maximum ±7% per factor, ±15% total
 */

class AIAdjustmentModel {
    constructor() {
        this.maxPerFactor = 0.07;  // ±7%
        this.maxTotal = 0.15;      // ±15%
    }

    /**
     * Analyze weather impact on goal probability
     */
    analyzeWeather(weatherCondition, windSpeed) {
        let adjustment = 0;
        let explanation = '';

        const condition = (weatherCondition || '').toLowerCase();

        // Rain impact
        if (condition.includes('rain') || condition.includes('drizzle')) {
            adjustment -= 0.03;
            explanation = 'Light rain may slightly reduce goal scoring';
        } else if (condition.includes('heavy rain') || condition.includes('downpour')) {
            adjustment -= 0.06;
            explanation = 'Heavy rain conditions significantly impact scoring';
        }

        // Snow impact
        else if (condition.includes('snow')) {
            adjustment -= 0.07;
            explanation = 'Snow conditions severely impact goal scoring';
        }

        // Wind impact
        if (windSpeed > 30) {
            adjustment -= 0.05;
            explanation += explanation ? ', strong winds affect play' : 'Strong winds affect goal scoring';
        } else if (windSpeed > 20) {
            adjustment -= 0.03;
            explanation += explanation ? ', moderate winds' : 'Moderate winds may affect play';
        }

        // Ideal conditions
        if (adjustment === 0 && condition.includes('clear')) {
            adjustment += 0.02;
            explanation = 'Clear conditions favor goal scoring';
        }

        return {
            adjustment: Math.max(-this.maxPerFactor, Math.min(this.maxPerFactor, adjustment)),
            explanation: explanation || 'Weather conditions neutral',
            rawAdjustment: adjustment
        };
    }

    /**
     * Analyze injury impact
     */
    analyzeInjuries(injuries) {
        if (!injuries || injuries.length === 0) {
            return {
                adjustment: 0,
                explanation: 'No significant injuries reported',
                keyPlayersOut: 0
            };
        }

        // Count key players (importance >= 4)
        const keyInjuries = injuries.filter(i => i.importance_level >= 4);
        const keyCount = keyInjuries.length;

        let adjustment = 0;
        let explanation = '';

        if (keyCount >= 3) {
            adjustment = -0.07;
            explanation = `Multiple key players injured (${keyCount})`;
        } else if (keyCount === 2) {
            adjustment = -0.05;
            explanation = 'Two key players unavailable due to injury';
        } else if (keyCount === 1) {
            adjustment = -0.03;
            explanation = `Key player injured: ${keyInjuries[0].player_name}`;
        } else {
            adjustment = -0.01;
            explanation = 'Minor injuries in squad';
        }

        return {
            adjustment: Math.max(-this.maxPerFactor, Math.min(this.maxPerFactor, adjustment)),
            explanation,
            keyPlayersOut: keyCount
        };
    }

    /**
     * Analyze suspension impact
     */
    analyzeSuspensions(suspensions) {
        if (!suspensions || suspensions.length === 0) {
            return {
                adjustment: 0,
                explanation: 'No suspensions',
                keyPlayersOut: 0
            };
        }

        const keySuspensions = suspensions.filter(s => s.importance_level >= 4);
        const keyCount = keySuspensions.length;

        let adjustment = 0;
        let explanation = '';

        if (keyCount >= 2) {
            adjustment = -0.06;
            explanation = `Multiple key players suspended (${keyCount})`;
        } else if (keyCount === 1) {
            adjustment = -0.04;
            explanation = `Key player suspended: ${keySuspensions[0].player_name}`;
        } else {
            adjustment = -0.02;
            explanation = 'Squad player(s) suspended';
        }

        return {
            adjustment: Math.max(-this.maxPerFactor, Math.min(this.maxPerFactor, adjustment)),
            explanation,
            keyPlayersOut: keyCount
        };
    }

    /**
     * Analyze top scorer availability
     */
    analyzeTopScorer(topScorerAvailable, topScorerName) {
        if (topScorerAvailable === false || topScorerAvailable === 0) {
            return {
                adjustment: -0.05,
                explanation: topScorerName 
                    ? `Top scorer unavailable: ${topScorerName}` 
                    : 'Top scorer unavailable',
                available: false
            };
        }

        return {
            adjustment: 0,
            explanation: topScorerName 
                ? `Top scorer available: ${topScorerName}` 
                : 'Top scorer available',
            available: true
        };
    }

    /**
     * Analyze last 5 matches scoring trend
     */
    analyzeTrend(homeTrend, awayTrend, homeLast5Avg, awayLast5Avg, homeOverallAvg, awayOverallAvg) {
        let adjustment = 0;
        const explanations = [];

        // Home team trend
        if (homeTrend === 'improving') {
            adjustment += 0.03;
            explanations.push('Home team showing improving attack');
        } else if (homeTrend === 'declining') {
            adjustment -= 0.03;
            explanations.push('Home team attack declining');
        }

        // Away team trend
        if (awayTrend === 'improving') {
            adjustment += 0.03;
            explanations.push('Away team showing improving attack');
        } else if (awayTrend === 'declining') {
            adjustment -= 0.03;
            explanations.push('Away team attack declining');
        }

        // Combined recent form
        const recentCombined = homeLast5Avg + awayLast5Avg;
        const overallCombined = homeOverallAvg + awayOverallAvg;
        
        if (recentCombined > overallCombined * 1.15) {
            adjustment += 0.02;
            explanations.push('Both teams in high-scoring form');
        } else if (recentCombined < overallCombined * 0.85) {
            adjustment -= 0.02;
            explanations.push('Both teams in low-scoring form');
        }

        return {
            adjustment: Math.max(-this.maxPerFactor, Math.min(this.maxPerFactor, adjustment)),
            explanation: explanations.join('; ') || 'Form trends neutral',
            homeTrend,
            awayTrend
        };
    }

    /**
     * Analyze match importance impact
     */
    analyzeImportance(importance) {
        const importanceMap = {
            'derby': { adj: -0.04, desc: 'Derby match - typically tight affair' },
            'title_decider': { adj: -0.03, desc: 'Title decider - high stakes, cautious approach' },
            'relegation': { adj: -0.02, desc: 'Relegation battle - defensive mindset' },
            'cup_final': { adj: -0.03, desc: 'Cup final - nerves may affect scoring' },
            'champions_league': { adj: 0.02, desc: 'Champions League - open, attacking play' },
            'europa_league': { adj: 0.01, desc: 'Europa League match' },
            'regular': { adj: 0, desc: 'Regular league match' },
            'friendly': { adj: 0.02, desc: 'Friendly - less defensive pressure' }
        };

        const mapped = importanceMap[importance] || importanceMap['regular'];

        return {
            adjustment: Math.max(-this.maxPerFactor, Math.min(this.maxPerFactor, mapped.adj)),
            explanation: mapped.desc,
            importance: importance || 'regular'
        };
    }

    /**
     * Calculate confidence score based on data quality
     */
    calculateConfidence(homeStats, awayStats, contextData) {
        let score = 70; // Base confidence

        // Data completeness
        if (homeStats.matchesCount >= 30 && awayStats.matchesCount >= 30) {
            score += 10;
        } else if (homeStats.matchesCount >= 20 && awayStats.matchesCount >= 20) {
            score += 5;
        } else {
            score -= 10;
        }

        // Context data availability
        if (contextData.weather) score += 3;
        if (contextData.injuries) score += 3;
        if (contextData.trend) score += 3;
        if (contextData.importance) score += 3;

        // Consistency check
        if (homeStats.last5Trend === 'stable' && awayStats.last5Trend === 'stable') {
            score += 5;
        }

        // Cap at 100
        return Math.min(100, Math.max(0, score));
    }

    /**
     * Determine risk level
     */
    calculateRiskLevel(confidence, totalAdjustment, homeStats, awayStats) {
        let riskPoints = 0;

        // Low confidence increases risk
        if (confidence < 60) riskPoints += 2;
        else if (confidence < 75) riskPoints += 1;

        // Large adjustments increase uncertainty
        if (Math.abs(totalAdjustment) > 0.10) riskPoints += 2;
        else if (Math.abs(totalAdjustment) > 0.07) riskPoints += 1;

        // Insufficient data increases risk
        if (homeStats.matchesCount < 20 || awayStats.matchesCount < 20) {
            riskPoints += 2;
        }

        // High variance in recent form
        if (homeStats.last5Trend !== 'stable' || awayStats.last5Trend !== 'stable') {
            riskPoints += 1;
        }

        if (riskPoints >= 4) return 'High';
        if (riskPoints >= 2) return 'Medium';
        return 'Low';
    }

    /**
     * Main adjustment method
     */
    adjustProbabilities(baseProbs, context) {
        const {
            homeStats,
            awayStats,
            weatherCondition,
            windSpeed,
            homeInjuries,
            awayInjuries,
            homeSuspensions,
            awaySuspensions,
            homeTopScorerAvailable,
            awayTopScorerAvailable,
            homeTopScorerName,
            awayTopScorerName,
            matchImportance
        } = context;

        // Analyze each factor
        const weatherAnalysis = this.analyzeWeather(weatherCondition, windSpeed);
        const homeInjuryAnalysis = this.analyzeInjuries(homeInjuries);
        const awayInjuryAnalysis = this.analyzeInjuries(awayInjuries);
        const homeSuspensionAnalysis = this.analyzeSuspensions(homeSuspensions);
        const awaySuspensionAnalysis = this.analyzeSuspensions(awaySuspensions);
        const homeTopScorerAnalysis = this.analyzeTopScorer(homeTopScorerAvailable, homeTopScorerName);
        const awayTopScorerAnalysis = this.analyzeTopScorer(awayTopScorerAvailable, awayTopScorerName);
        const trendAnalysis = this.analyzeTrend(
            homeStats.last5Trend,
            awayStats.last5Trend,
            homeStats.last5AvgScored,
            awayStats.last5AvgScored,
            homeStats.avgScored,
            awayStats.avgScored
        );
        const importanceAnalysis = this.analyzeImportance(matchImportance);

        // Sum all adjustments
        let totalAdjustment = 
            weatherAnalysis.adjustment +
            homeInjuryAnalysis.adjustment +
            awayInjuryAnalysis.adjustment +
            homeSuspensionAnalysis.adjustment +
            awaySuspensionAnalysis.adjustment +
            homeTopScorerAnalysis.adjustment +
            awayTopScorerAnalysis.adjustment +
            trendAnalysis.adjustment +
            importanceAnalysis.adjustment;

        // Cap total adjustment
        totalAdjustment = Math.max(-this.maxTotal, Math.min(this.maxTotal, totalAdjustment));

        // Apply adjustment to Over probabilities (positive = more goals expected)
        const adjustedOver2_5 = Math.max(0, Math.min(1, baseProbs.over2_5 + totalAdjustment));
        const adjustedOver1_5 = Math.max(0, Math.min(1, baseProbs.over1_5 + totalAdjustment * 0.8));
        const adjustedOver0_5 = Math.max(0, Math.min(1, baseProbs.over0_5 + totalAdjustment * 0.5));
        const adjustedOver3_5 = Math.max(0, Math.min(1, baseProbs.over3_5 + totalAdjustment * 1.2));

        // Build explanation
        const explanations = [
            `Weather: ${weatherAnalysis.explanation} (${this.formatAdjustment(weatherAnalysis.adjustment)})`,
            `Home injuries: ${homeInjuryAnalysis.explanation} (${this.formatAdjustment(homeInjuryAnalysis.adjustment)})`,
            `Away injuries: ${awayInjuryAnalysis.explanation} (${this.formatAdjustment(awayInjuryAnalysis.adjustment)})`,
            `Home suspensions: ${homeSuspensionAnalysis.explanation} (${this.formatAdjustment(homeSuspensionAnalysis.adjustment)})`,
            `Away suspensions: ${awaySuspensionAnalysis.explanation} (${this.formatAdjustment(awaySuspensionAnalysis.adjustment)})`,
            `Top scorers: ${homeTopScorerAnalysis.explanation}, ${awayTopScorerAnalysis.explanation} (${this.formatAdjustment(homeTopScorerAnalysis.adjustment + awayTopScorerAnalysis.adjustment)})`,
            `Form trends: ${trendAnalysis.explanation} (${this.formatAdjustment(trendAnalysis.adjustment)})`,
            `Match importance: ${importanceAnalysis.explanation} (${this.formatAdjustment(importanceAnalysis.adjustment)})`,
            `Total adjustment applied: ${this.formatAdjustment(totalAdjustment)}`
        ];

        // Calculate confidence and risk
        const confidence = this.calculateConfidence(homeStats, awayStats, {
            weather: !!weatherCondition,
            injuries: !!(homeInjuries || awayInjuries),
            trend: true,
            importance: !!matchImportance
        });

        const riskLevel = this.calculateRiskLevel(confidence, totalAdjustment, homeStats, awayStats);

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
                weather: weatherAnalysis.adjustment,
                homeInjury: homeInjuryAnalysis.adjustment,
                awayInjury: awayInjuryAnalysis.adjustment,
                homeSuspension: homeSuspensionAnalysis.adjustment,
                awaySuspension: awaySuspensionAnalysis.adjustment,
                homeTopScorer: homeTopScorerAnalysis.adjustment,
                awayTopScorer: awayTopScorerAnalysis.adjustment,
                trend: trendAnalysis.adjustment,
                importance: importanceAnalysis.adjustment,
                total: totalAdjustment
            },
            explanation: explanations,
            confidenceScore: confidence,
            riskLevel,
            contextData: {
                weatherCondition,
                windSpeed,
                keyInjuriesCount: homeInjuryAnalysis.keyPlayersOut + awayInjuryAnalysis.keyPlayersOut,
                keySuspensionsCount: homeSuspensionAnalysis.keyPlayersOut + awaySuspensionAnalysis.keyPlayersOut,
                homeTopScorerAvailable: homeTopScorerAnalysis.available,
                awayTopScorerAvailable: awayTopScorerAnalysis.available,
                matchImportance
            }
        };
    }

    formatAdjustment(adj) {
        const sign = adj >= 0 ? '+' : '';
        return `${sign}${(adj * 100).toFixed(1)}%`;
    }
}

module.exports = new AIAdjustmentModel();
