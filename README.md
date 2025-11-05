StatNerds (A Sports Statistics Web Application)
The project overview

Purpose:
The Purpose of StatNerds was designed to be a unique modern web platform that displays teams statistics across multiple sports. It also includes a comparing feature that analyses the teams statistics allow the audience to be able to match different teams togehter and check the differences between their attributes. The app mainly focuses on data visualisation and interactivity that allows the users to quickly explore the different team metrics and news in one website without the need of checking across multiple sources.

Main Ideas:
The main idea that our team had initially wanted was to combine differe sport (AFL, NFL, NBA, F1) into a single dashoard-style web app that will have consisent UI nad interactive comparisons. This idea was thought from one of our team member experiencing the lack of experience when wanting to search sports stats in different sport. 

Target Audience:
The target Users are:
    - General sports fans who want to have access to quick, visual insights into a team's performance.
    - Fantasy league players who use stats to make weekly decisions.
    - Students or developers interested in API-based web development and data integration.
    - Coaches or Amateur Teams that will look at professional team performance.
    - Sports bloggers or analysts who need quick access to team data.

Data Sources:
The data is mainly done by sports data APIs providing live and historical data for multiple leagues such as the team names, wins, losses, standings, and recent game results. There are also news articles relating to the specific sport on their page to keep user's up to date. The data is also fetched dynamically through REST API requests from the frontend.

Core Technology Stack:
    - Frontend: React, Vite, JavaScript (ES6+), Tailwind CSS.
    - Routing: React Router for page navigation.
    - Styling: We included cstom Tailwind components and a dark theme UI.
    - Platform used: Render (for backend + frontend hosting).

MVP (Minimum Viable Product) Features
Main Functions that was Implemented:
    - Home Dashboard: This displays a landing page that shows the app information and quick navigation to each sport category. Itt will showcase all the sports news, recent games from all sports and top performing sports. The page will also contain search bars that will allow news articles to be quickly searched up and for any teams or players in any sports. 
    - Multi-League Support: Tabs for NBA, NFL, AFL, and F1, each with its own leaderboard and stats for their respective sport.
    - Leaderboard Component: This will be always be located on the right side of the page wher it lists top-performing teams for each league. This list will include the team name, ranking, score and a clickale access to the team's details.
    - Team Comparison Page: Users will be able to select two teams with the sport and compare them side-by-side highlighting different metrics (wins, losses, average score). 
    - Recent Games Section: This displayed the last few matches for the selected teams and is fetched via API calls.
    - Segmented Toggle UI: A custom-built toggle component that switches between "Stats" and "Games" and "views.ustom-built toggle component to switch between "Stats" and "Games" views.
    - Routing and Linking: Each of the team name in the Nav will link to a dedicated team page that is done via React Router.
    - Responsive Design: This design was tested on a ipad, phone, computer and laptop.
  