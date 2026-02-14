# Quick Deploy to Render.com (5 Minutes)

## Option A: One-Click Deploy (Easiest)

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy)

**Note:** You'll need to set environment variables after deployment.

---

## Option B: Manual Deploy (Recommended)

### Step 1: Push to GitHub (2 min)
```bash
# Run this in your project folder
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/YOUR_USERNAME/football-goal-analyzer.git
git push -u origin main
```

### Step 2: Create Render Account (1 min)
1. Go to https://render.com
2. Click **"Get Started for Free"**
3. Sign up with **GitHub**

### Step 3: Deploy (2 min)
1. In Render dashboard, click **"New +"** → **"Web Service"**
2. Find and select your `football-goal-analyzer` repo
3. Fill in:
   - **Name:** `football-goal-analyzer`
   - **Environment:** `Node`
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
   - **Plan:** `Free`
4. Click **"Advanced"** → Add these environment variables:

```
NODE_ENV=production
USE_REAL_APIS=true
FOOTBALL_DATA_API_KEY=e75a9a7827404e96859505d203dc9529
SPORTMONKS_API_KEY=SOesJKr7PN1rJ3XClKp88PzdsftoqEZP6oENQV26BYSxhPtcW220378zOWIP
API_FOOTBALL_KEY=4909c1a357b952bad6d9c06b2abd4d17
```

5. Click **"Create Web Service"**

### Step 4: Done! 🎉
Your app will be live at:
`https://football-goal-analyzer.onrender.com`

---

## Keep It Running 24/7 (Free)

Free tier sleeps after 15 min inactivity. Fix with UptimeRobot:

1. Go to https://uptimerobot.com
2. Sign up (free)
3. Click **"Add New Monitor"**
4. Set:
   - **Type:** HTTP(s)
   - **URL:** Your Render URL
   - **Interval:** 5 minutes
5. Save

Your site now stays awake! ☕

---

## Update Your Deployed App

After making changes:
```bash
git add .
git commit -m "Your changes"
git push origin main
```

Render auto-deploys! 🚀

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| Build fails | Check Node version is 18+ in package.json |
| API errors | Verify environment variables are set correctly |
| Site sleeps | Set up UptimeRobot ping |
| Slow first load | Normal - free tier wakes from sleep (~30 sec) |

---

## Your Live App Will Have:
- ✅ Real football data from API keys
- ✅ Daily automatic updates at 00:00 UTC
- ✅ Full backend with database
- ✅ 24/7 availability (with UptimeRobot)
- ✅ Custom domain ready (upgrade to paid)

---

## Need Help?
- 📖 Full guide: See `DEPLOY.md`
- 🎬 Video guide: https://render.com/docs/deploy-node-express-app
- 💬 Render support: https://render.com/help
