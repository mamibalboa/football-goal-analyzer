-- Football Goal Probability Analysis Database Schema

-- Teams table
CREATE TABLE IF NOT EXISTS teams (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    external_id TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    short_name TEXT,
    country TEXT,
    league TEXT,
    league_avg_goals REAL DEFAULT 2.67,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Matches table - stores all matches
CREATE TABLE IF NOT EXISTS matches (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    external_id TEXT UNIQUE NOT NULL,
    home_team_id INTEGER NOT NULL,
    away_team_id INTEGER NOT NULL,
    home_goals INTEGER,
    away_goals INTEGER,
    match_date DATETIME NOT NULL,
    league TEXT NOT NULL,
    season TEXT,
    is_completed BOOLEAN DEFAULT 0,
    weather_condition TEXT,
    temperature REAL,
    wind_speed REAL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (home_team_id) REFERENCES teams(id),
    FOREIGN KEY (away_team_id) REFERENCES teams(id)
);

-- Team Statistics - calculated from last 30 matches
CREATE TABLE IF NOT EXISTS team_stats (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    team_id INTEGER NOT NULL,
    calculated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    -- Overall stats (last 30 matches)
    avg_scored REAL NOT NULL,
    avg_conceded REAL NOT NULL,
    matches_count INTEGER DEFAULT 30,
    
    -- Over/Under realization rates
    over_0_5_rate REAL NOT NULL,
    over_1_5_rate REAL NOT NULL,
    over_2_5_rate REAL NOT NULL,
    over_3_5_rate REAL NOT NULL,
    
    -- Home performance
    home_avg_scored REAL,
    home_avg_conceded REAL,
    home_matches_count INTEGER,
    
    -- Away performance
    away_avg_scored REAL,
    away_avg_conceded REAL,
    away_matches_count INTEGER,
    
    -- Last 5 matches trend
    last5_avg_scored REAL,
    last5_avg_conceded REAL,
    last5_trend TEXT, -- 'improving', 'declining', 'stable'
    
    FOREIGN KEY (team_id) REFERENCES teams(id)
);

-- Injury and Suspension data
CREATE TABLE IF NOT EXISTS player_absences (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    team_id INTEGER NOT NULL,
    player_name TEXT NOT NULL,
    absence_type TEXT NOT NULL, -- 'injury', 'suspension', 'other'
    importance_level INTEGER DEFAULT 3, -- 1-5, 5 being top scorer/key player
    expected_return DATE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (team_id) REFERENCES teams(id)
);

-- Predictions table - stores calculated predictions
CREATE TABLE IF NOT EXISTS predictions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    match_id INTEGER NOT NULL,
    calculated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    -- Base model results
    base_home_xg REAL NOT NULL,
    base_away_xg REAL NOT NULL,
    base_total_xg REAL NOT NULL,
    
    base_over_0_5 REAL NOT NULL,
    base_over_1_5 REAL NOT NULL,
    base_over_2_5 REAL NOT NULL,
    base_over_3_5 REAL NOT NULL,
    
    base_under_0_5 REAL NOT NULL,
    base_under_1_5 REAL NOT NULL,
    base_under_2_5 REAL NOT NULL,
    base_under_3_5 REAL NOT NULL,
    
    -- AI adjusted results
    ai_over_0_5 REAL NOT NULL,
    ai_over_1_5 REAL NOT NULL,
    ai_over_2_5 REAL NOT NULL,
    ai_over_3_5 REAL NOT NULL,
    
    ai_under_0_5 REAL NOT NULL,
    ai_under_1_5 REAL NOT NULL,
    ai_under_2_5 REAL NOT NULL,
    ai_under_3_5 REAL NOT NULL,
    
    -- AI adjustment details
    ai_adjustment_explanation TEXT,
    ai_confidence_score INTEGER NOT NULL, -- 0-100
    ai_risk_level TEXT NOT NULL, -- 'Low', 'Medium', 'High'
    
    -- Adjustment factors applied
    weather_adjustment REAL DEFAULT 0,
    injury_adjustment REAL DEFAULT 0,
    suspension_adjustment REAL DEFAULT 0,
    topscorer_adjustment REAL DEFAULT 0,
    trend_adjustment REAL DEFAULT 0,
    importance_adjustment REAL DEFAULT 0,
    total_adjustment REAL DEFAULT 0,
    
    -- Context data used
    weather_condition TEXT,
    wind_speed REAL,
    key_injuries_count INTEGER DEFAULT 0,
    key_suspensions_count INTEGER DEFAULT 0,
    topscorer_available BOOLEAN DEFAULT 1,
    match_importance TEXT,
    
    FOREIGN KEY (match_id) REFERENCES matches(id)
);

-- Daily Bulletin - top matches selection
CREATE TABLE IF NOT EXISTS daily_bulletins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    bulletin_date DATE NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    -- High goal matches (JSON array of match IDs)
    high_goal_matches TEXT NOT NULL,
    
    -- Low goal matches (JSON array of match IDs)
    low_goal_matches TEXT NOT NULL,
    
    -- Summary stats
    total_matches_processed INTEGER DEFAULT 0,
    high_goal_count INTEGER DEFAULT 0,
    low_goal_count INTEGER DEFAULT 0
);

-- Batch processing logs
CREATE TABLE IF NOT EXISTS batch_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    batch_type TEXT NOT NULL, -- 'daily', 'manual', 'test'
    started_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    completed_at DATETIME,
    status TEXT DEFAULT 'running', -- 'running', 'completed', 'failed'
    matches_processed INTEGER DEFAULT 0,
    predictions_calculated INTEGER DEFAULT 0,
    errors TEXT,
    execution_time_ms INTEGER
);

-- API Health monitoring
CREATE TABLE IF NOT EXISTS api_health (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    api_name TEXT NOT NULL,
    checked_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    status TEXT NOT NULL, -- 'healthy', 'degraded', 'down'
    response_time_ms INTEGER,
    error_message TEXT
);

-- Prediction accuracy tracking
CREATE TABLE IF NOT EXISTS accuracy_tracking (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    prediction_id INTEGER NOT NULL,
    match_id INTEGER NOT NULL,
    
    -- What was predicted
    predicted_over_2_5 REAL NOT NULL,
    predicted_under_2_5 REAL NOT NULL,
    
    -- Actual result
    actual_total_goals INTEGER NOT NULL,
    actual_over_2_5 BOOLEAN NOT NULL,
    
    -- Accuracy assessment
    prediction_correct BOOLEAN NOT NULL,
    probability_calibration REAL, -- how close was the probability to actual outcome
    
    assessed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (prediction_id) REFERENCES predictions(id),
    FOREIGN KEY (match_id) REFERENCES matches(id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_matches_date ON matches(match_date);
CREATE INDEX IF NOT EXISTS idx_matches_home_team ON matches(home_team_id);
CREATE INDEX IF NOT EXISTS idx_matches_away_team ON matches(away_team_id);
CREATE INDEX IF NOT EXISTS idx_matches_completed ON matches(is_completed);
CREATE INDEX IF NOT EXISTS idx_team_stats_team ON team_stats(team_id);
CREATE INDEX IF NOT EXISTS idx_team_stats_calculated ON team_stats(calculated_at);
CREATE INDEX IF NOT EXISTS idx_predictions_match ON predictions(match_id);
CREATE INDEX IF NOT EXISTS idx_predictions_calculated ON predictions(calculated_at);
CREATE INDEX IF NOT EXISTS idx_daily_bulletin_date ON daily_bulletins(bulletin_date);
CREATE INDEX IF NOT EXISTS idx_player_absences_team ON player_absences(team_id);
