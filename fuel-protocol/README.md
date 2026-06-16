# Fuel Protocol 🔥
> Daily Nutrition Engine — BMR, TDEE, Macros, Micros, South Indian Meals

## Deploy to Vercel (5 minutes)

### Step 1 — Get your Anthropic API key
Go to https://console.anthropic.com → API Keys → Create Key → Copy it

### Step 2 — Push to GitHub
1. Create a new repo on github.com (name it `fuel-protocol`)
2. Run these commands in your terminal:
```bash
cd fuel-protocol
git init
git add .
git commit -m "init"
git remote add origin https://github.com/YOUR_USERNAME/fuel-protocol.git
git push -u origin main
```

### Step 3 — Deploy on Vercel
1. Go to https://vercel.com → Sign in with GitHub
2. Click "New Project" → Import `fuel-protocol`
3. Before deploying, click **Environment Variables**:
   - Name: `ANTHROPIC_API_KEY`
   - Value: `sk-ant-...` (your key from Step 1)
4. Click **Deploy** ✅

### Step 4 — Open on phone
Vercel gives you a URL like `fuel-protocol.vercel.app`
Open it on your phone — works on any browser, no install needed!

## Run locally
```bash
npm install
echo "ANTHROPIC_API_KEY=sk-ant-your-key" > .env
npx vercel dev   # runs both React + serverless functions locally
```

## Features
- 📊 BMR + TDEE calculation (Mifflin-St Jeor)
- 🎯 Fat loss calorie target with deficit
- 💪 Macro split (protein/carbs/fat) with progress bars
- 🧪 10 micronutrients (K, Mg, P, Ca, Fe, Zn, Vit D, B12, C, Omega-3)
- 🍛 South Indian meal suggestions
- 🛌 Auto-detects Sat/Sun as rest days
- 📸 Workout screenshot upload (optional reference)
