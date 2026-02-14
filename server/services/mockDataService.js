/**
 * Mock Data Service for Football APIs
 * Generates realistic football data for demonstration
 */

const { format, addDays, subDays } = require('date-fns');

class MockDataService {
    constructor() {
        this.leagues = [
            { name: 'Premier League', country: 'England', avgGoals: 2.77 },
            { name: 'La Liga', country: 'Spain', avgGoals: 2.51 },
            { name: 'Bundesliga', country: 'Germany', avgGoals: 2.93 },
            { name: 'Serie A', country: 'Italy', avgGoals: 2.87 },
            { name: 'Ligue 1', country: 'France', avgGoals: 2.35 }
        ];

        this.teamNames = {
            'Premier League': [
                'Manchester City', 'Liverpool', 'Arsenal', 'Chelsea', 'Manchester United',
                'Tottenham', 'Newcastle', 'Aston Villa', 'West Ham', 'Brighton',
                'Wolves', 'Everton', 'Brentford', 'Crystal Palace', 'Fulham',
                'Bournemouth', 'Burnley', 'Sheffield United', 'Luton Town', 'Nottingham Forest'
            ],
            'La Liga': [
                'Real Madrid', 'Barcelona', 'Atletico Madrid', 'Sevilla', 'Real Sociedad',
                'Real Betis', 'Villarreal', 'Athletic Bilbao', 'Valencia', 'Celta Vigo',
                'Getafe', 'Osasuna', 'Rayo Vallecano', 'Mallorca', 'Las Palmas',
                'Alaves', 'Cadiz', 'Granada', 'Almeria', 'Girona'
            ],
            'Bundesliga': [
                'Bayern Munich', 'Borussia Dortmund', 'Bayer Leverkusen', 'RB Leipzig', 'Eintracht Frankfurt',
                'Wolfsburg', 'Freiburg', 'Union Berlin', 'Monchengladbach', 'Mainz',
                'Augsburg', 'Stuttgart', 'Werder Bremen', 'Hoffenheim', 'Heidenheim',
                'Darmstadt', 'Bochum', 'Koln'
            ],
            'Serie A': [
                'Inter Milan', 'AC Milan', 'Juventus', 'Napoli', 'Roma',
                'Lazio', 'Atalanta', 'Fiorentina', 'Bologna', 'Torino',
                'Monza', 'Sassuolo', 'Udinese', 'Lecce', 'Empoli',
                'Verona', 'Cagliari', 'Frosinone', 'Genoa', 'Salernitana'
            ],
            'Ligue 1': [
                'Paris Saint-Germain', 'Monaco', 'Marseille', 'Rennes', 'Lille',
                'Nice', 'Lens', 'Reims', 'Lyon', 'Montpellier',
                'Strasbourg', 'Nantes', 'Le Havre', 'Metz', 'Brest',
                'Toulouse', 'Clermont', 'Lorient'
            ]
        };

        this.teams = new Map();
        this.matches = new Map();
        this.injuries = new Map();
        this.initialized = false;
    }

    /**
     * Initialize mock data
     */
    async initialize() {
        if (this.initialized) return;

        // Generate teams for each league
        this.leagues.forEach(league => {
            const teams = this.teamNames[league.name].map((name, idx) => ({
                id: `${league.name.replace(/\s+/g, '_')}_${idx}`,
                name,
                shortName: name.split(' ').pop().substring(0, 3).toUpperCase(),
                country: league.country,
                league: league.name,
                leagueAvgGoals: league.avgGoals,
                attackStrength: 0.8 + Math.random() * 0.4,  // 0.8 to 1.2
                defenseStrength: 0.8 + Math.random() * 0.4   // 0.8 to 1.2
            }));
            
            teams.forEach(team => {
                this.teams.set(team.id, team);
            });
        });

        // Generate historical matches for each team (last 30+ matches)
        await this.generateHistoricalMatches();

        // Generate injury/suspension data
        this.generateInjuryData();

        this.initialized = true;
        console.log('Mock data service initialized');
    }

    /**
     * Generate historical matches for all teams
     */
    async generateHistoricalMatches() {
        const today = new Date();
        
        for (const [teamId, team] of this.teams) {
            const matches = [];
            
            // Generate 35 matches per team (to ensure we have 30 completed)
            for (let i = 0; i < 35; i++) {
                const matchDate = subDays(today, i + 1);
                const isHome = Math.random() > 0.5;
                
                // Find opponent from same league
                const opponents = Array.from(this.teams.values())
                    .filter(t => t.league === team.league && t.id !== teamId);
                const opponent = opponents[Math.floor(Math.random() * opponents.length)];
                
                if (!opponent) continue;

                // Generate realistic scores based on team strengths
                const homeTeam = isHome ? team : opponent;
                const awayTeam = isHome ? opponent : team;
                
                const { homeGoals, awayGoals } = this.generateScore(homeTeam, awayTeam);
                
                const match = {
                    id: `match_${teamId}_${i}`,
                    home_team_id: isHome ? teamId : opponent.id,
                    away_team_id: isHome ? opponent.id : teamId,
                    home_goals: homeGoals,
                    away_goals: awayGoals,
                    match_date: format(matchDate, 'yyyy-MM-dd'),
                    league: team.league,
                    is_completed: 1,
                    weather_condition: this.getRandomWeather(),
                    wind_speed: Math.floor(Math.random() * 40)
                };
                
                matches.push(match);
            }
            
            this.matches.set(teamId, matches);
        }
    }

    /**
     * Generate realistic score based on team strengths
     */
    generateScore(homeTeam, awayTeam) {
        const leagueAvg = homeTeam.leagueAvgGoals / 2;
        
        // Home advantage factor
        const homeAdvantage = 1.15;
        
        // Expected goals
        const homeExpected = leagueAvg * homeTeam.attackStrength * (2 - awayTeam.defenseStrength) * homeAdvantage;
        const awayExpected = leagueAvg * awayTeam.attackStrength * (2 - homeTeam.defenseStrength);
        
        // Poisson simulation (simplified)
        const homeGoals = this.poissonRandom(homeExpected);
        const awayGoals = this.poissonRandom(awayExpected);
        
        return { homeGoals, awayGoals };
    }

    /**
     * Poisson random number generator
     */
    poissonRandom(lambda) {
        const L = Math.exp(-lambda);
        let k = 0;
        let p = 1;
        
        do {
            k++;
            p *= Math.random();
        } while (p > L);
        
        return k - 1;
    }

    /**
     * Get random weather condition
     */
    getRandomWeather() {
        const conditions = [
            'Clear', 'Partly cloudy', 'Cloudy', 'Light rain', 
            'Rain', 'Overcast', 'Sunny', 'Misty'
        ];
        return conditions[Math.floor(Math.random() * conditions.length)];
    }

    /**
     * Generate injury/suspension data
     */
    generateInjuryData() {
        for (const [teamId, team] of this.teams) {
            const injuries = [];
            
            // 20% chance of having injuries
            if (Math.random() > 0.8) {
                const numInjuries = Math.floor(Math.random() * 3) + 1;
                
                for (let i = 0; i < numInjuries; i++) {
                    injuries.push({
                        team_id: teamId,
                        player_name: `Player_${teamId}_${i}`,
                        absence_type: Math.random() > 0.3 ? 'injury' : 'suspension',
                        importance_level: Math.floor(Math.random() * 5) + 1,
                        expected_return: format(addDays(new Date(), Math.floor(Math.random() * 30)), 'yyyy-MM-dd')
                    });
                }
            }
            
            this.injuries.set(teamId, injuries);
        }
    }

    /**
     * Get today's matches
     */
    async getTodaysMatches() {
        await this.initialize();
        
        const today = format(new Date(), 'yyyy-MM-dd');
        const todaysMatches = [];
        
        // Generate 5-10 matches for today
        const numMatches = 5 + Math.floor(Math.random() * 6);
        const leagues = this.leagues.map(l => l.name);
        
        for (let i = 0; i < numMatches; i++) {
            const league = leagues[Math.floor(Math.random() * leagues.length)];
            const leagueTeams = Array.from(this.teams.values()).filter(t => t.league === league);
            
            if (leagueTeams.length < 2) continue;
            
            const homeTeam = leagueTeams[Math.floor(Math.random() * leagueTeams.length)];
            const awayTeam = leagueTeams.filter(t => t.id !== homeTeam.id)[Math.floor(Math.random() * (leagueTeams.length - 1))];
            
            todaysMatches.push({
                id: `today_match_${i}`,
                home_team_id: homeTeam.id,
                away_team_id: awayTeam.id,
                home_team_name: homeTeam.name,
                away_team_name: awayTeam.name,
                home_team_short: homeTeam.shortName,
                away_team_short: awayTeam.shortName,
                match_date: today,
                league: league,
                is_completed: 0,
                weather_condition: this.getRandomWeather(),
                wind_speed: Math.floor(Math.random() * 40),
                temperature: 5 + Math.floor(Math.random() * 25)
            });
        }
        
        return todaysMatches;
    }

    /**
     * Get last 30 completed matches for a team
     */
    async getTeamLast30Matches(teamId) {
        await this.initialize();
        
        const teamMatches = this.matches.get(teamId) || [];
        
        // Return matches where this team participated
        return teamMatches
            .filter(m => m.home_team_id === teamId || m.away_team_id === teamId)
            .slice(0, 30);
    }

    /**
     * Get team details
     */
    async getTeam(teamId) {
        await this.initialize();
        return this.teams.get(teamId);
    }

    /**
     * Get injuries for a team
     */
    async getTeamInjuries(teamId) {
        await this.initialize();
        return this.injuries.get(teamId) || [];
    }

    /**
     * Get weather forecast for location
     */
    async getWeatherForecast(location) {
        return {
            condition: this.getRandomWeather(),
            temperature: 5 + Math.floor(Math.random() * 25),
            wind_speed: Math.floor(Math.random() * 40),
            humidity: 40 + Math.floor(Math.random() * 50)
        };
    }

    /**
     * Get all teams
     */
    async getAllTeams() {
        await this.initialize();
        return Array.from(this.teams.values());
    }

    /**
     * Get teams by league
     */
    async getTeamsByLeague(league) {
        await this.initialize();
        return Array.from(this.teams.values()).filter(t => t.league === league);
    }

    /**
     * Get all leagues
     */
    async getLeagues() {
        return this.leagues;
    }
}

module.exports = new MockDataService();
