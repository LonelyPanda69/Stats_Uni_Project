# StatNerds

StatNerds is A modern, multi-league sports statistics web app that unifies **AFL, NFL, NBA, and F1** into one consistent, interactive experience. Users can explore standings, recent results, team pages, and side-by-side comparisons, along with sport-specific news through a clean, dark-themed UI.

**Tech**: React (Vite), Tailwind CSS, React Router, Firebase Auth + Firestore, optional Node/Express API adapters, Render (hosting)



![](client/public/statnerdsnav.png)



---

## 1 Project Outline

### Problem

Sports data is fragmented across many sites, each with different UIs and metrics. Fans, fantasy players, and analysts waste time switching between tabs and formats.

### Solution

**StatNerds** provides a single dashboard with:

- Consistent navigation and components across sports
- Team pages with key stats + recent form
- A comparison tool for side-by-side team metrics
- Integrated news feeds per league
- Personalisation (preferred sport/team, quick links, tailored news)

### Goals

- Make discovery **fast** (few clicks to meaningful insights)
- Make visuals **clear** (consistent cards, ladders, and panels)
- Make usage **sticky** (favourites, saved context, and comparisons)

---

## 2 MVP Features

### A. Home Dashboard

- App overview + quick navigation to **AFL / NFL / NBA / F1**
- Cross-sport **recent games** snapshot
- **Global search** for teams/players/news
- **Personalised tiles** (if signed in: favourite team, quick link to team page, sport-specific feed)

### B. Per-Sport Pages

- **Standings/Leaderboard** sidebar (always visible on desktop)
- Recent **fixtures/results** and **team detail pages**
- **SegmentedToggle** to switch view modes (e.g. _Home / Stats / Compare_ or _Stats / Games_)

### C. Team Comparison

- Pick a league, then two teams
- Compare wins, losses, form indicators, typical points/averages (per API availability)
- Clean side-by-side cards with highlights

### D. News Integration

- League-aware news lists on the sport pages
- Headlines open in a new tab

### E. Personalisation + Auth

- **Firebase Auth** (Email/Password)
- **Firestore**: stores `prefSport`, `prefTeamId`, `prefTeamName`
- Onboarding: **Pick Team** flow; “My Team” quick-nav

### F. Robust UI System

- Reusable cards, panels, ladders, toggles
- Tailwind-driven dark theme with consistent spacing, radii, and subtle borders

---

## 3 Guide to the Source Code

> Directory names are illustrative—adjust to your repo if needed.

```
statnerds/
├─ client/                      # React + Vite frontend
│  ├─ src/
│  │  ├─ adapters/              # League API adapters (aflAdapter.js, nbaAdapter.js, nflAdapter.js, f1Adapter.js)
│  │  ├─ components/            # UI atoms/molecules (SegmentedToggle.jsx, CompareTool.jsx, Autocomplete.jsx, CardShell.jsx, etc.)
│  │  ├─ context/               # AuthContext.jsx (user + pref team/sport)
│  │  ├─ hooks/                 # useGlobalSearchOptions.js, other data hooks
│  │  ├─ lib/                   # api.js (getApiUrl), firebase.js, sports.js (SPORTS constants)
│  │  ├─ pages/                 # Landing.jsx, Home.jsx, league pages, team details
│  │  ├─ styles/                # tailwind.css, theme tokens
│  │  ├─ App.jsx                # routes + top-level layout
│  │  └─ main.jsx               # Vite entry
│  ├─ index.html
│  └─ vite.config.js
├─ server/                      # Optional Node/Express proxy/adapters (key masking, rate-limit, caching)
│  ├─ src/
│  │  ├─ routes/                # /nba, /nfl, /afl, /f1 endpoints that call providers
│  │  └─ middlewares/           # caching, error handling
│  └─ index.js
└─ README.md
```

### Key Files

- `src/context/AuthContext.jsx` — Centralises auth state; reads/writes Firestore profile & preferences.
- `src/components/SegmentedToggle.jsx` — Reusable segmented control for page modes.
- `src/components/CompareTool.jsx` — League + two-team picker; renders comparison cards.
- `src/adapters/*Adapter.js` — Normalise provider responses (team ids, names, standings, recent games).
- `src/lib/api.js` — `getApiUrl()` based on environment (dev/prod, proxy vs direct).
- `src/pages/*` — Route views; per-sport pages share atoms for consistent UX.

---

## 4 Getting Started (Local)

### Prerequisites

- Node.js 18+
- (Optional) Firebase project (Auth + Firestore)
- (Optional) API keys for sports/news providers

### Environment Variables (`client/.env`)

```
# If using a backend proxy (recommended to hide keys)
VITE_API_BASE_URL=http://localhost:5000

# Firebase
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...

# Provider keys (examples; align with adapters)
VITE_SPORTS_API_KEY=...
VITE_NEWS_API_KEY=...
```

### Install & Run (Frontend)

```bash
cd client
npm install
npm run dev
# http://localhost:5173
```

### (Optional) Run Backend Adapters

```bash
cd server
npm install
npm run dev
# http://localhost:5000
```

> Set `VITE_API_BASE_URL` to your server URL when using the proxy so keys aren’t exposed in the client.

---

## 5 Testing / Demo Credentials

Use this **demo account** to log in:

- **Email:** `demostatnerds@example.com`
- **Password:** `statnerds123`

If your Firestore is empty, sign up with those credentials, then set these fields on the user profile:

- `prefSport: "nba"`
- `prefTeamId: "4"` (example; ensure this id exists in your dataset)
- `prefTeamName: "Lakers"` (example)

---

## 6 Team Roles, Contributions & Communication

### Roles & Contributions

- **Joseph Anderson — NFL Stats & Integration**  
  Routing architecture; Landing/Home redesign; **Pick Team** onboarding; **AuthContext/Firestore** wiring; UI polish (SegmentedToggle, leaderboard sidebar); news integration; NBA/NFL team pages & recent results.

- **Ronald Van — NBA Data & Components**  
  NBA adapter integration; schedule/fixtures sidebar; team detail pages (leaders, recent form); comparison edge cases.

- **Mohnish — Backend Adapters & DevOps + F1 Data**  
  Node/Express proxy (API key masking); caching/rate limiting; Render deployment (frontend + backend); env configuration.

- **Rex — AFL & Visuals**  
  AFL adapter (Squiggle) + standings normalisation; asset optimisation.

> All members contributed to bug triage, PR reviews, and QA.

### Communication & Workflow

- **GitHub**: feature branches (`feat/nba-schedule`, `fix/auth-redirect`), PR reviews with screenshots/short clips
- **Project board**: Backlog → In Progress → Review → Done
- **Standups**: 10–15 min thrice weekly on Discord
- **Documentation**: Shared Notion for API notes, response shapes, env setup
- **Code reviews**: At least one reviewer; checks for UI consistency, adapter safety (null guards, fallbacks)

---

## 7 Next Steps (Roadmap)

- Player pages & leaderboards
- Advanced team metrics (form over last N, strength of schedule, rolling averages)
- Saved comparisons & shareable deep links
- Notifications (game start, injury, breaking news)
- Accessibility & i18n (keyboard nav, aria roles, localisation)
- Performance (adapter-level caching, suspense/skeletons)
- Additional leagues (NBL, EPL, NRL; women’s comps)

---

## 8 Design Principles

- **Consistency first** — shared components, spacing, and typography
- **Information density** — compact yet scannable cards/tables
- **Progressive disclosure** — top-level KPIs with drill-downs
- **Resilience** — clear loading/empty/error states and fallbacks

---

## 9 Data, Caching & Error Handling

- **Adapters** normalise provider-specific responses (ids, names, standings, games)
- **Retries & fallbacks** on network errors; friendly UI messages
- **(Optional) Server cache** for hot endpoints (standings, today’s fixtures) to reduce rate-limit hits
- **Shape stability** documented in `adapters/` (recommended)

---

## 10 Known Issues & Limitations

- Metrics vary by provider availability
- Real-time/live data may require dedicated live endpoints and polling
- Team ids are league-scoped (not globally unique)

---

## 11 Contributing

1. Open/claim an issue on the board
2. Branch from `main` → `feat/xyz`
3. Keep PRs small; attach screenshots/clips for UI
4. Add null guards for adapter calls; keep components presentational where possible

