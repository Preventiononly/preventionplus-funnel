# PreventionPlus Nutrition Score Funnel

Physician-led nutrition quiz → personalised score → report → app onboarding.
Built for [PreventionOnly](https://preventiononly.com) by Dr. Saneka.

---

## Deploy in 3 steps

### 1. Upload to GitHub
- Create a new repository on github.com
- Upload this entire folder (all files, keeping the folder structure)

### 2. Connect to Vercel
- Go to vercel.com → "Add New Project"
- Select your GitHub repository
- Click Deploy — no settings to change, Vercel auto-detects Vite

### 3. Your live URL
- Vercel gives you: `your-repo-name.vercel.app`
- Add a custom domain in Vercel → Settings → Domains

---

## Embed in Wix

Once deployed, paste this into a Wix HTML iFrame element:

```html
<iframe
  src="https://your-vercel-url.vercel.app"
  width="100%"
  height="780px"
  frameborder="0"
  style="border-radius:8px;">
</iframe>
```

---

## Local development

```bash
npm install
npm run dev
```

Open http://localhost:5173

---

## Project structure

```
preventionplus-funnel/
├── index.html          ← Entry point + Open Graph meta tags
├── vite.config.js      ← Vite config
├── package.json        ← Dependencies
└── src/
    ├── main.jsx        ← React root
    └── App.jsx         ← Full funnel (quiz, score, report, onboarding)
```

---

## Customisation

All brand colours are at the top of `src/App.jsx`:

```js
const RED   = "#E5272A";   // PreventionPlus red
const DARK  = "#0A0A0A";   // Background
const CARD  = "#141414";   // Card background
const WHITE = "#F5F5F5";   // Text
```

Scoring weights are in the `WEIGHTS` object. Milk base scores are in `BASE_MILK_SCORES`.

---

PreventionOnly™ · Physician-led preventive cardiology
