# StatNerds - Unified Multi-Sport Analytics Platform

![Navigation Preview](client/public/statnerdsnav.png)



StatNerds is a modern sports analytics platform that brings AFL, NFL, NBA, and Formula 1 into one place. Our goal is to avoid the usual problem of having several tabs open across different sites every time you want to compare stats or check multiple leagues. With a consistent layout, clean data, and simple navigation, the idea is to make exploring sport a more enjoyable and efficient experience.

![](screenshots/home-page.png)

---

## Demo Access
To explore the app immediately, you can log in with the following:

> [!NOTE]
> The free tier may pause when idle so the first request can take a short time to warm up.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Render-46E3B7?style=flat-square)](https://group-project-statnerds-1.onrender.com/)

Link incase badge isn't working: https://group-project-statnerds-1.onrender.com/

Email: `demostatnerds@example.com`  

Password: `statnerds123`  


(These credentials are also included in the project submission and DEPLOYMENT.md.)

---

## Overview

### What Problem We Wanted to Solve

Sports information is often scattered, inconsistent, and split across separate platforms. If you follow more than one league, you quickly notice how frustrating it can be to jump between different websites just to compare form, view fixtures, or check standings. 



StatNerds brings everything together in one clear interface, and keeps the focus on presenting useful information rather than overwhelming you with noise.

### Who It Is For

- Fans who follow multiple sports and want everything in one place  
- Fantasy sports players who rely on quick stats and form guides  
- Students and analysts looking for clean, structured data  
- Casual fans who want an easy way to stay up to date  

### Data sources

| League | Primary source |
| --- | --- |
| NFL | RapidAPI (NFL) |
| NBA | RapidAPI (NBA) |
| AFL | Squiggle API |
| F1 | RapidAPI (F1), Ergast Clone, OpenF1 |
| News | NewsAPI, SuperAuto RSS Feed |

---

## Core Features

### Implemented in the MVP

- Login and signup with Firebase Authentication
- User onboarding where you pick your favourite team and sport
- Personalised home experience (custom landing page after login)
- Full league pages for AFL, NFL, NBA, and Formula 1
- Individual team and driver pages with form, standings, and fixtures
- News feeds for each sport pulled from real data sources
- Team comparison tool with side-by-side stats
- Fully responsive design optimised for desktop and mobile

---

## Project Structure (Summary)

- Client: React application, authentication, UI components, league pages
- Server: Node proxy to securely manage API keys and rate limits
- Firebase: User profiles and preferences stored in Firestore
- Deployment: Live environment configured via Render

### File Structure

```shell
group-project-statnerds/
> tree

├─ client/ # React app
│ ├─ public/ # Static assets (incl. statnerdsnav.png)
│ └─ src/
│ ├─ adapters/ # API adapters (e.g., aflAdapter.js)
│ ├─ assets/ # Icons, images
│ ├─ components/ # Reusable UI (Autocomplete, CompareTool, Navbar, etc.)
│ ├─ context/ # AuthContext (Firebase auth + Firestore profile)
│ ├─ hooks/ # useAuthUser, useGlobalSearchOptions
│ ├─ lib/ # api.js, firebase.js, sports.js, types
│ ├─ pages/ # Route components (NFL/NBA/AFL/F1, auth pages, etc.)
│ ├─ App.jsx # Routes and layout
│ └─ index.css # Tailwind base styles
│
├─ server/ # Express backend
│ ├─ firebase/ # Admin SDK init
│ ├─ routes/ # f1.js, nba.js, nfl-league.js, rapidnfl.js, squiggle.js, news.js, users.js
│ └─ server.js # App, CORS, route mounting, rate limiting
│
├─ screenshots/ # Screens and usage notes
├─ README.md # This file
└─ DEPLOYMENT.MD # Deployment steps and configuration
```

### Pointers

- Authentication and profiles: `client/src/context/AuthContext.jsx`, UI in `pages/Login.jsx`, `pages/Signup.jsx`, guard in `components/ProtectedRoute.jsx`.  
- API client and configuration: `client/src/lib/api.js`, Firebase config in `client/src/lib/firebase.js`, sports constants in `client/src/lib/sports.js`.  
- League pages: see `client/src/pages/` (e.g., `NflTeams.jsx`, `NBATeam.jsx`, `AflTeams.jsx`, `F1Driver.jsx`).  
- Backend routes and proxies: `server/routes/*` with central setup in `server/server.js`.

---

## Next steps

If development continued, we would focus on these areas

1) **Better analytics**  
    Rolling form charts, strength-of-schedule, head-to-head summaries, and player pages with league-wide leaderboards. These can be added incrementally with lightweight charts and cached endpoints.

2) **Personalisation and sharing**  
    Multiple favourites across leagues, saved comparisons, deep links to prefilled comparisons, and optional notifications for scores and breaking news.

3) **Reliability and performance**  
    Server-side caching for standings and fixtures, simple fallback providers for critical endpoints, code-splitting by route, and image optimisation. Where sensible, we would store historical snapshots for trend views.

---

## Team roles and communication

### Roles and contributions

**Joseph Anderson**

Auth and Firestore integration, `AuthContext` and onboarding flow, landing and home pages, protected routing, NFL pages, segmented toggle component, desktop sidebar, news integration, UI consistency and design polish.


**Mohnish Sharma**

Express proxy architecture, key masking and environment security, rate-limiting and caching, client & server Render deployment, environment and deployment config, Firebase Admin integration, F1 endpoints and pages, monitoring and basic CI setup, deployment docs.

**Rex Crabb**

Squiggle API adapter, AFL ladder and team pages with percentage, responsive team cards and tables, dark theme refinements, image optimisation, fixtures display, adapter null-safety and error handling.

**Ronald Van**

NBA adapter and team pages, fixtures sidebar, form indicators, loading/error states, responsive conference standings, NBA search integration, browser/UI testing.



### Communication and workflow

- Version control: feature branches against `main`, conventional commit messages, PRs require review and passing checks.  
- Planning: GitHub Projects board (backlog, to do, in progress, review, done) with issues linked to PRs and clear acceptance criteria.  
- Daily practice: Discord for async chat, short stand-ups once times a week, screenshots or clips attached to PRs for UI changes.  

---

## Getting Started Locally)

A more detailed guide is avaiable in [DEPLOYMENT.md](./DEPLOYMENT.md).

### Prerequisites). A Firebase project for auth and Firestore.

Node.js 18+, npm 9+, Git. Optional keys for NewsAPI (found below). A Firebase project for auth and Firestore.

### Local setup

**Backend:**

```bash
cd server
npm install
touch .env   # if present, otherwise create .env as below and fill with api keys.
npm run dev
```

**Frontend (in a seperate terminal):**

```
cd client
npm install
npm run dev

```

### Environment variables

```
NEWS_API_KEY="cebc0356b3784d2fb1959fbdda9c38d2"
```

### Production

See [DEPLOYMENT.md](./DEPLOYMENT.md) for Render configuration, build commands, environment variables, and linking the frontend to the backend.
