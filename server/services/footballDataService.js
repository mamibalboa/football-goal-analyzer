/**
 * Football Data Service - Real API Integration
 * Uses football-data.org, sportmonks, and api-football
 */

// Use environment variables for API keys (set in Render dashboard)
const API_KEYS = {
    FOOTBALL_DATA: process.env.FOOTBALL_DATA_API_KEY || 'e75a9a7827404e96859505d203dc9529',
    SPORTMONKS: process.env.SPORTMONKS_API_KEY || 'SOesJKr7PN1rJ3XClKp88PzdsftoqEZP6oENQV26BYSxhPtcW220378zOWIP',
    API_FOOTBALL: process.env.API_FOOTBALL_KEY || '4909c1a357b952bad6d9c06b2abd4d17'
};

class FootballDataService {
    constructor() {
        this.baseUrls = {
            footballData: 'https://api.football-data.org/v4',
            sportmonks: 'https://api.sportmonks.com/v3/football',
            apiFootball: 'https://v3.football.api-sports.io'
        };
        this.leagueMapping = {
            // football-data.org competition IDs
            'Premier League': { id: 2021, code: 'PL' },
            'La Liga': { id: 2014, code: 'PD' },
            'Bundesliga': { id: 2002, code: 'BL1' },
            'Serie A': { id: 2019, code: 'SA' },
            'Ligue 1': { id: 2015, code: 'FL1' },
            'Champions League': { id: 2001, code: 'CL' }
        };
    }

    /**
     * Fetch from football-data.org
     */
    async fetchFootballData(endpoint) {
        const url = `${this.baseUrls.footballData}${endpoint}`;
        const response = await fetch(url, {
            headers: {
                'X-Auth-Token': API_KEYS.FOOTBALL_DATA
            }
        });
        
        if (!response.ok) {
            throw new Error(`Football-data API error: ${response.status}`);
        }
        
        return await response.json();
    }

    /**
     * Fetch from Sportmonks
     */
    async fetchSportmonks(endpoint, params = {}) {
        const queryParams = new URLSearchParams({
            api_token: API_KEYS.SPORTMONKS,
            ...params
        });
        const url = `${this.baseUrls.sportmonks}${endpoint}?${queryParams}`;
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error(`Sportmonks API error: ${response.status}`);
        }
        
        return await response.json();
    }

    /**
     * Fetch from API-Football
     */
    async fetchApiFootball(endpoint, params = {}) {
        const queryParams = new URLSearchParams(params);
        const url = `${this.baseUrls.apiFootball}${endpoint}${queryParams ? '?' + queryParams : ''}`;
        const response = await fetch(url, {
            headers: {
                'x-apisports-key': API_KEYS.API_FOOTBALL
            }
        });
        
        if (!response.ok) {
            throw new Error(`API-Football error: ${response.status}`);
        }
        
        return await response.json();
    }

    /**
     * Get today's matches from all leagues
     */
    async getTodaysMatches() {
        const today = new Date().toISOString().split('T')[0];
        const matches = [];

        try {
            // Try football-data.org first
            for (const [leagueName, leagueInfo] of Object.entries(this.leagueMapping)) {
                try {
                    const data = await this.fetchFootballData(`/competitions/${leagueInfo.code}/matches?dateFrom=${today}&dateTo=${today}&status=SCHEDULED`);
                    
                    if (data.matches) {
                        for (const match of data.matches) {
                            matches.push({
                                id: `fd_${match.id}`,
                                home_team_id: `team_${match.homeTeam.id}`,
                                away_team_id: `team_${match.awayTeam.id}`,
                                home_team_name: match.homeTeam.name,
                                away_team_name: match.awayTeam.name,
                                home_team_short: match.homeTeam.shortName || match.homeTeam.tla,
                                away_team_short: match.awayTeam.shortName || match.awayTeam.tla,
                                match_date: today,
                                league: leagueName,
                                is_completed: 0,
                                weather_condition: null,
                                wind_speed: null,
                                temperature: null
                            });
                        }
                    }
                } catch (e) {
                    console.log(`Football-data API failed for ${leagueName}: ${e.message}`);
                }
            }
        } catch (error) {
            console.log('Football-data API failed, trying Sportmonks...');
        }

        // If no matches from football-data, try Sportmonks
        if (matches.length === 0) {
            try {
                const leagueIds = {
                    'Premier League': 8,
                    'La Liga': 564,
                    'Bundesliga': 82,
                    'Serie A': 384,
                    'Ligue 1': 301
                };

                for (const [leagueName, leagueId] of Object.entries(leagueIds)) {
                    try {
                        const data = await this.fetchSportmonks('/fixtures', {
                            'filter[league_id]': leagueId,
                            'filter[date]': today
                        });

                        if (data.data) {
                            for (const fixture of data.data) {
                                matches.push({
                                    id: `sm_${fixture.id}`,
                                    home_team_id: `team_${fixture.participants?.[0]?.id}`,
                                    away_team_id: `team_${fixture.participants?.[1]?.id}`,
                                    home_team_name: fixture.participants?.[0]?.name || 'Unknown',
                                    away_team_name: fixture.participants?.[1]?.name || 'Unknown',
                                    home_team_short: fixture.participants?.[0]?.short_code || 'TBD',
                                    away_team_short: fixture.participants?.[1]?.short_code || 'TBD',
                                    match_date: today,
                                    league: leagueName,
                                    is_completed: 0,
                                    weather_condition: null,
                                    wind_speed: null,
                                    temperature: null
                                });
                            }
                        }
                    } catch (e) {
                        console.log(`Sportmonks API failed for ${leagueName}: ${e.message}`);
                    }
                }
            } catch (error) {
                console.log('Sportmonks API failed, trying API-Football...');
            }
        }

        // If still no matches, try API-Football
        if (matches.length === 0) {
            try {
                const data = await this.fetchApiFootball('/fixtures', {
                    date: today
                });

                if (data.response) {
                    for (const fixture of data.response) {
                        matches.push({
                            id: `af_${fixture.fixture.id}`,
                            home_team_id: `team_${fixture.teams.home.id}`,
                            away_team_id: `team_${fixture.teams.away.id}`,
                            home_team_name: fixture.teams.home.name,
                            away_team_name: fixture.teams.away.name,
                            home_team_short: fixture.teams.home.code || 'TBD',
                            away_team_short: fixture.teams.away.code || 'TBD',
                            match_date: today,
                            league: fixture.league.name,
                            is_completed: 0,
                            weather_condition: null,
                            wind_speed: null,
                            temperature: null
                        });
                    }
                }
            } catch (error) {
                console.log('API-Football failed:', error.message);
            }
        }

        return matches;
    }

    /**
     * Get last 30 completed matches for a team
     */
    async getTeamLast30Matches(teamId) {
        const matches = [];
        const teamNumericId = teamId.replace('team_', '');

        try {
            // Try football-data.org
            const data = await this.fetchFootballData(`/teams/${teamNumericId}/matches?status=FINISHED&limit=30`);
            
            if (data.matches) {
                for (const match of data.matches) {
                    matches.push({
                        id: `fd_${match.id}`,
                        home_team_id: `team_${match.homeTeam.id}`,
                        away_team_id: `team_${match.awayTeam.id}`,
                        home_goals: match.score.fullTime.home,
                        away_goals: match.score.fullTime.away,
                        match_date: match.utcDate.split('T')[0],
                        league: match.competition.name,
                        is_completed: 1,
                        weather_condition: null,
                        wind_speed: null
                    });
                }
            }
        } catch (error) {
            console.log('Football-data team matches failed, trying Sportmonks...');
        }

        // Fallback to Sportmonks
        if (matches.length === 0) {
            try {
                const data = await this.fetchSportmonks('/fixtures', {
                    'filter[participant_id]': teamNumericId,
                    'filter[status]': 'FT'
                });

                if (data.data) {
                    for (const fixture of data.data.slice(0, 30)) {
                        const scores = fixture.scores || [];
                        const homeScore = scores.find(s => s.participant_id == fixture.participants?.[0]?.id)?.score;
                        const awayScore = scores.find(s => s.participant_id == fixture.participants?.[1]?.id)?.score;

                        matches.push({
                            id: `sm_${fixture.id}`,
                            home_team_id: `team_${fixture.participants?.[0]?.id}`,
                            away_team_id: `team_${fixture.participants?.[1]?.id}`,
                            home_goals: homeScore || 0,
                            away_goals: awayScore || 0,
                            match_date: fixture.starting_at?.split('T')[0],
                            league: fixture.league?.name || 'Unknown',
                            is_completed: 1,
                            weather_condition: null,
                            wind_speed: null
                        });
                    }
                }
            } catch (error) {
                console.log('Sportmonks team matches failed:', error.message);
            }
        }

        // Sort by date descending and return last 30
        return matches
            .sort((a, b) => new Date(b.match_date) - new Date(a.match_date))
            .slice(0, 30);
    }

    /**
     * Get team information
     */
    async getTeam(teamId) {
        const teamNumericId = teamId.replace('team_', '');

        try {
            const data = await this.fetchFootballData(`/teams/${teamNumericId}`);
            
            return {
                id: teamId,
                name: data.name,
                shortName: data.shortName || data.tla,
                country: data.area?.name,
                league: null // Will be set by caller
            };
        } catch (error) {
            console.log('Football-data team failed:', error.message);
            return null;
        }
    }

    /**
     * Get injury data for a team
     */
    async getTeamInjuries(teamId) {
        const injuries = [];
        const teamNumericId = teamId.replace('team_', '');

        try {
            // Try API-Football for injuries
            const data = await this.fetchApiFootball('/injuries', {
                team: teamNumericId
            });

            if (data.response) {
                for (const injury of data.response) {
                    injuries.push({
                        team_id: teamId,
                        player_name: injury.player.name,
                        absence_type: 'injury',
                        importance_level: this.estimatePlayerImportance(injury.player),
                        expected_return: injury.fixture?.date
                    });
                }
            }
        } catch (error) {
            console.log('API-Football injuries failed:', error.message);
        }

        return injuries;
    }

    /**
     * Estimate player importance based on available data
     */
    estimatePlayerImportance(player) {
        // Default to average importance
        // In a real system, this would use historical performance data
        if (player.number && player.number <= 11) {
            return 4; // Likely starter
        }
        return 3; // Squad player
    }

    /**
     * Get weather forecast for match location
     */
    async getWeatherForecast(location) {
        // For now, return null as weather requires a separate weather API
        // This could be integrated with OpenWeatherMap or similar
        return {
            condition: null,
            temperature: null,
            wind_speed: null,
            humidity: null
        };
    }

    /**
     * Get all available leagues
     */
    async getLeagues() {
        return [
            { name: 'Premier League', country: 'England', avgGoals: 2.77 },
            { name: 'La Liga', country: 'Spain', avgGoals: 2.51 },
            { name: 'Bundesliga', country: 'Germany', avgGoals: 2.93 },
            { name: 'Serie A', country: 'Italy', avgGoals: 2.87 },
            { name: 'Ligue 1', country: 'France', avgGoals: 2.35 }
        ];
    }

    /**
     * Get all teams (limited by API constraints)
     */
    async getAllTeams() {
        const teams = [];
        
        try {
            for (const [leagueName, leagueInfo] of Object.entries(this.leagueMapping)) {
                const data = await this.fetchFootballData(`/competitions/${leagueInfo.code}/teams`);
                
                if (data.teams) {
                    for (const team of data.teams) {
                        teams.push({
                            id: `team_${team.id}`,
                            name: team.name,
                            shortName: team.shortName || team.tla,
                            country: team.area?.name,
                            league: leagueName
                        });
                    }
                }
            }
        } catch (error) {
            console.log('Failed to fetch teams:', error.message);
        }

        return teams;
    }

    /**
     * Get teams by league
     */
    async getTeamsByLeague(league) {
        const leagueInfo = this.leagueMapping[league];
        if (!leagueInfo) return [];

        try {
            const data = await this.fetchFootballData(`/competitions/${leagueInfo.code}/teams`);
            
            return (data.teams || []).map(team => ({
                id: `team_${team.id}`,
                name: team.name,
                shortName: team.shortName || team.tla,
                country: team.area?.name,
                league
            }));
        } catch (error) {
            console.log(`Failed to fetch teams for ${league}:`, error.message);
            return [];
        }
    }
}

module.exports = new FootballDataService();
