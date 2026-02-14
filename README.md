# Football Goal Probability Analyzer

A comprehensive football goal probability analysis platform that calculates Over/Under probabilities based on mathematical models and AI contextual adjustments.

## Features

### Core Functionality
- **Mathematical Goal Model**: Uses Poisson distribution to calculate goal probabilities
- **AI Contextual Adjustment**: Adjusts probabilities based on weather, injuries, suspensions, form trends, and match importance
- **Daily Bulletin**: Automatically selects top 5 high-goal and top 5 low-goal matches
- **Team Comparison Panel**: Detailed stats based on last 30 matches
- **Probability Visualization**: Interactive bars showing base vs AI-adjusted probabilities

### Data Processing
- **Scheduled Batch Processing**: Runs daily at 00:00 server time
- **Last 30 Matches Rule**: All calculations strictly based on most recent 30 completed matches
- **No Season-Based Filtering**: Matches sorted by date only
- **Pre-computed Results**: No live API calls during user browsing

### Over/Under Probabilities
- Over/Under 0.5 goals
- Over/Under 1.5 goals
- Over/Under 2.5 goals
- Over/Under 3.5 goals

## System Architecture

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   Frontend      │────▶│   Backend API   │────▶│   SQLite DB     │
│   (React)       │     │   (Express)     │     │                 │
└─────────────────┘     └─────────────────┘     └─────────────────┘
                               │
                               ▼
                        ┌─────────────────┐
                        │  Batch Process  │
                        │  (Daily 00:00)  │
                        └─────────────────┘
```

## Tech Stack

### Frontend
- React + TypeScript
- Tailwind CSS
- shadcn/ui components
- Vite build tool

### Backend
- Node.js + Express
- SQLite database
- node-cron for scheduling
- date-fns for date handling

## Installation & Setup

### Prerequisites
- Node.js 18+ 
- npm or yarn

### Step 1: Install Dependencies
```bash
cd /mnt/okcomputer/output/app
npm install
```

### Step 2: Build the Frontend
```bash
npm run build
```

### Step 3: Start the Server
```bash
npm start
```

Or run server directly:
```bash
node server/index.js
```

The application will be available at `http://localhost:3001`

### Development Mode
For frontend development with hot reload:
```bash
npm run dev
```

Note: In development, the frontend runs on port 5173 and proxies API requests to port 3001.

## API Endpoints

### Public Endpoints
- `GET /api/health` - Health check
- `GET /api/leagues` - List all leagues
- `GET /api/teams` - List teams (optional: `?league=` filter)
- `GET /api/matches/today` - Today's matches with predictions
- `GET /api/matches/:matchId` - Match details with full prediction
- `GET /api/bulletin` - Daily bulletin

### Admin Endpoints
- `GET /api/admin/batch-status` - Batch processing status
- `POST /api/admin/trigger-batch` - Trigger manual batch
- `GET /api/admin/api-health` - API health monitoring
- `GET /api/admin/accuracy` - Prediction accuracy tracking
- `GET /api/admin/last-update` - Last update information

## Mathematical Model

### Expected Goals Calculation
```
Home_xG = (Home_avg_scored × Away_avg_conceded) ÷ League_avg_goals
Away_xG = (Away_avg_scored × Home_avg_conceded) ÷ League_avg_goals
Total_xG = Home_xG + Away_xG
```

### Poisson Distribution
```
P(X = k) = (λ^k × e^(-λ)) / k!
```

Where λ = Total_xG

### AI Adjustment Rules
- Maximum ±7% per factor
- Maximum ±15% total adjustment
- Factors: Weather, Injuries, Suspensions, Top Scorer, Form Trend, Match Importance

## Database Schema

### Tables
- `teams` - Team information
- `matches` - Match data
- `team_stats` - Calculated team statistics
- `predictions` - Prediction results
- `daily_bulletins` - Daily top matches
- `batch_logs` - Batch processing logs
- `player_absences` - Injury/suspension data
- `accuracy_tracking` - Prediction accuracy

## Daily Bulletin Criteria

### High Goal Matches
- Over 2.5 probability > 70%
- Total_xG > 2.8
- Confidence score > 75

### Low Goal Matches
- Over 2.5 probability < 40%
- Total_xG < 2.3
- Confidence score > 70

## Admin Panel

Access the admin panel by clicking the "Admin" button in the header.

Features:
- Manual batch trigger
- Batch processing logs
- System status monitoring
- API health checks
- Prediction accuracy tracking

## Configuration

### Environment Variables
```
PORT=3001  # Server port
NODE_ENV=production  # Environment
```

### Scheduled Batch
The batch process runs automatically at 00:00 daily using node-cron.

## File Structure

```
/mnt/okcomputer/output/app/
├── dist/                  # Built frontend
├── server/
│   ├── database/
│   │   ├── schema.sql     # Database schema
│   │   └── connection.js  # DB connection
│   ├── models/
│   │   ├── goalModel.js   # Mathematical model
│   │   └── aiAdjustment.js # AI adjustment layer
│   ├── services/
│   │   ├── mockDataService.js  # Mock data
│   │   └── batchProcessor.js   # Batch processing
│   └── index.js           # Express server
├── src/
│   ├── components/        # React components
│   ├── sections/          # Page sections
│   ├── services/          # Frontend API service
│   └── types/             # TypeScript types
└── data/                  # SQLite database
```

## Important Notes

1. **Personal Use Only**: This platform is for personal analytical use
2. **Statistical Projections**: All outputs are statistical projections, not betting advice
3. **Last 30 Matches**: All calculations strictly based on last 30 completed matches
4. **No Season Labels**: Season labels are ignored; matches sorted by date only
5. **Pre-computed**: All calculations happen during batch processing

## License

MIT License - For personal use only.
