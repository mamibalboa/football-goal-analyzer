# Deployment Guide - Football Goal Probability Analyzer

## Free Cloud Hosting Options

### Option 1: Render.com (Recommended - Best Free Tier)
**Pros:** Free web service + free PostgreSQL, 24/7 uptime, easy deployment
**Cons:** Spins down after 15 min inactivity (wakes up in ~30 seconds)

### Option 2: Railway.app
**Pros:** $5 free credit monthly, easy deployment
**Cons:** Requires credit card, limited free tier

### Option 3: Fly.io
**Pros:** Generous free tier, global edge deployment
**Cons:** Requires credit card for verification

---

## Render.com Deployment (Step-by-Step)

### Step 1: Create Render Account
1. Go to https://render.com
2. Sign up with GitHub (recommended) or email
3. Verify your email

### Step 2: Push Code to GitHub
```bash
# Create a new GitHub repository first, then:
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/YOUR_USERNAME/football-goal-analyzer.git
git push -u origin main
```

### Step 3: Deploy on Render

#### 3.1 Create Web Service
1. In Render dashboard, click **"New +"** → **"Web Service"**
2. Connect your GitHub repository
3. Configure:
   - **Name:** `football-goal-analyzer`
   - **Environment:** `Node`
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
   - **Plan:** Free

#### 3.2 Add Environment Variables
Click **"Environment"** tab, add:
```
NODE_ENV=production
USE_REAL_APIS=true
FOOTBALL_DATA_API_KEY=e75a9a7827404e96859505d203dc9529
SPORTMONKS_API_KEY=SOesJKr7PN1rJ3XClKp88PzdsftoqEZP6oENQV26BYSxhPtcW220378zOWIP
API_FOOTBALL_KEY=4909c1a357b952bad6d9c06b2abd4d17
```

#### 3.3 Deploy
Click **"Create Web Service"**

Render will:
- Install dependencies
- Build the frontend
- Start the server
- Give you a URL like `https://football-goal-analyzer.onrender.com`

---

## Alternative: Deploy Without GitHub (Direct Upload)

### Using Render's Blueprint

1. Create `render.yaml` in your project root:

```yaml
services:
  - type: web
    name: football-goal-analyzer
    runtime: node
    buildCommand: npm install && npm run build
    startCommand: npm start
    envVars:
      - key: NODE_ENV
        value: production
      - key: USE_REAL_APIS
        value: true
      - key: FOOTBALL_DATA_API_KEY
        value: e75a9a7827404e96859505d203dc9529
      - key: SPORTMONKS_API_KEY
        value: SOesJKr7PN1rJ3XClKp88PzdsftoqEZP6oENQV26BYSxhPtcW220378zOWIP
      - key: API_FOOTBALL_KEY
        value: 4909c1a357b952bad6d9c06b2abd4d17
```

2. Go to https://dashboard.render.com/blueprints
3. Click **"New Blueprint Instance"**
4. Upload your code as a zip file or connect GitHub
5. Render will auto-configure from `render.yaml`

---

## Railway.app Deployment

### Step 1: Create Account
1. Go to https://railway.app
2. Sign up with GitHub
3. Verify with credit card (won't be charged on free tier)

### Step 2: Deploy
1. Click **"New Project"**
2. Select **"Deploy from GitHub repo"**
3. Choose your repository
4. Railway auto-detects Node.js
5. Add environment variables in **Variables** tab
6. Deploy!

### Cost
- $5 free credit per month
- Should cover light usage

---

## Fly.io Deployment

### Step 1: Install Fly CLI
```bash
# macOS/Linux
curl -L https://fly.io/install.sh | sh

# Windows (PowerShell)
iwr https://fly.io/install.ps1 -useb | iex
```

### Step 2: Sign Up & Login
```bash
fly auth signup  # Requires credit card (not charged)
fly auth login
```

### Step 3: Create App
```bash
cd /mnt/okcomputer/output/app
fly launch --name football-goal-analyzer --region ord
```

### Step 4: Set Secrets
```bash
fly secrets set NODE_ENV=production
fly secrets set USE_REAL_APIS=true
fly secrets set FOOTBALL_DATA_API_KEY=e75a9a7827404e96859505d203dc9529
fly secrets set SPORTMONKS_API_KEY=SOesJKr7PN1rJ3XClKp88PzdsftoqEZP6oENQV26BYSxhPtcW220378zOWIP
fly secrets set API_FOOTBALL_KEY=4909c1a357b952bad6d9c06b2abd4d17
```

### Step 5: Deploy
```bash
fly deploy
```

---

## Keeping Free Tier Active 24/7

### Problem
Free tiers spin down after inactivity (15 min on Render)

### Solution: UptimeRobot (Free Ping Service)

1. Go to https://uptimerobot.com
2. Create free account
3. Click **"Add New Monitor"**
4. Configure:
   - **Monitor Type:** HTTP(s)
   - **Friendly Name:** `Football Goal Analyzer`
   - **URL:** Your Render/Railway/Fly URL
   - **Monitoring Interval:** 5 minutes (free tier)
5. Click **"Create Monitor"**

This pings your site every 5 minutes, keeping it awake!

---

## Updating Your Deployed App

### After Code Changes:

**GitHub Method:**
```bash
git add .
git commit -m "Update description"
git push origin main
```
Render/Railway auto-deploy!

**Direct Method:**
1. Go to Render dashboard
2. Click your service
3. Click **"Manual Deploy"** → **"Deploy latest commit"**

---

## Troubleshooting

### "Build failed"
- Check Node version (should be 18+)
- Check `package.json` has correct build/start scripts

### "API not responding"
- Verify environment variables are set
- Check API keys are valid

### "Database errors"
- SQLite is file-based, no external DB needed
- Data persists in `/data` folder on Render

### Free tier limits reached
- Render: 750 hours/month (enough for 1 app)
- Railway: $5 credit
- Fly.io: 2340 hours/month

---

## Quick Start Summary

```bash
# 1. Push to GitHub
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/YOUR_USERNAME/football-goal-analyzer.git
git push -u origin main

# 2. Go to render.com → New Web Service → Connect GitHub

# 3. Set environment variables

# 4. Deploy!

# 5. Set up UptimeRobot to keep it awake
```

---

## Your App Will Have:
- ✅ 24/7 availability (with UptimeRobot)
- ✅ Real football data from your API keys
- ✅ Daily automatic updates at 00:00 UTC
- ✅ Full backend with SQLite database
- ✅ Custom domain support (on paid tiers)

---

## Need Help?
- Render docs: https://render.com/docs
- Railway docs: https://docs.railway.app
- Fly.io docs: https://fly.io/docs
