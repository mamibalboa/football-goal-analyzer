#!/bin/bash

# Deploy Football Goal Analyzer to Render.com
# This script helps prepare the project for deployment

echo "🚀 Preparing Football Goal Analyzer for Render.com deployment..."
echo ""

# Check if git is initialized
if [ ! -d ".git" ]; then
    echo "📦 Initializing Git repository..."
    git init
    git add .
    git commit -m "Initial commit for Render deployment"
fi

echo ""
echo "✅ Project is ready for deployment!"
echo ""
echo "Next steps:"
echo ""
echo "1. Create a GitHub repository at https://github.com/new"
echo "   Name it: football-goal-analyzer"
echo ""
echo "2. Push your code to GitHub:"
echo "   git remote add origin https://github.com/YOUR_USERNAME/football-goal-analyzer.git"
echo "   git push -u origin main"
echo ""
echo "3. Go to https://render.com and sign up with GitHub"
echo ""
echo "4. Click 'New +' → 'Web Service'"
echo "   - Connect your GitHub repo"
echo "   - Name: football-goal-analyzer"
echo "   - Environment: Node"
echo "   - Build Command: npm install && npm run build"
echo "   - Start Command: npm start"
echo "   - Plan: Free"
echo ""
echo "5. Add Environment Variables:"
echo "   - NODE_ENV=production"
echo "   - USE_REAL_APIS=true"
echo "   - FOOTBALL_DATA_API_KEY=e75a9a7827404e96859505d203dc9529"
echo "   - SPORTMONKS_API_KEY=SOesJKr7PN1rJ3XClKp88PzdsftoqEZP6oENQV26BYSxhPtcW220378zOWIP"
echo "   - API_FOOTBALL_KEY=4909c1a357b952bad6d9c06b2abd4d17"
echo ""
echo "6. Click 'Create Web Service'"
echo ""
echo "7. (Optional) Set up UptimeRobot to keep it awake 24/7:"
echo "   - Go to https://uptimerobot.com"
echo "   - Add monitor with your Render URL"
echo "   - Set interval to 5 minutes"
echo ""
echo "📖 Full guide: See DEPLOY.md for detailed instructions"
