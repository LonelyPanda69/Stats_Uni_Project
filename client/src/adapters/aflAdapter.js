import axios from "axios";

export async function getAflLastResult(teamId) {
    const year = new Date().getFullYear();
    const params = { year, team: teamId, complete: 100 };

    console.log("Fetching AFL last result with:", params);

    const res = await axios.get("http://localhost:5000/api/squiggle/games", {
         params
    });
    console.log("Raw response from backend:", res.data);
    const games = res.data.games;
    if(!games || games.length === 0) return null;

    games.sort((a, b) => new Date(a.date) - new Date(b.date));
    const lastThree = games.slice(-3);

    const mapGame = (game) => {
        const isAway = game.ateamid === teamId;
        const opponent = isAway ? game.hteam : game.ateam;
        const round = game.round;

        let outcome = "Draw";
        if(game.winnerteamid === teamId) outcome = "Win";
        else if (game.winner && game.winnderteamid !== teamId) outcome = "Loss";

        return {
            date: game.date,
            opponent,
            score: `${game.hteam} ${game.hscore} - ${game.ateam} ${game.ascore}`,
            outcome,
            round,
        };
    };

    const results = lastThree.map(mapGame);
    return results;
}

export async function getAflStandings() {
    try {
        const res = await axios.get("http://localhost:5000/api/squiggle/standings");

        if(!res.data || !Array.isArray(res.data.standings)) {
            console.error("Invalid standings response", res.data);
            return [];
        }
        console.log("Raw response from backend for standings:", res.data);
        const standings = res.data.standings.map((t) => ({
            rank: t.rank,
            team: t.name,
            played: t.played,
            wins: t.wins,
            losses: t.losses,
            draws: t.draws,
            points: t.pts,
            percentage: t.percentage,
            abbrv: t.abbrev,
        }));
        console.log("AFL standings retrieved: ", standings.length, "teams");
        return standings;
    } catch (err) {
        console.error("Error fetching AFL Standings: ", err.message);
        return [];
    }
}

export async function getUpcomingFixtures(teamId) {

    try {
        const params = { team: teamId };
        console.log("Fetching AFL fixture with:", params);

        const res = await axios.get(`http://localhost:5000/api/squiggle/fixture/${teamId}`);
        console.log("Raw response from backend:", res.data);
        const games = res.data?.games || [];
        if (games.length === 0) {
            console.log("No upcoming games found");
            return null;
        };

        games.sort((a, b) => new Date(a.date) - new Date(b.date));
        const nextThree = games.slice(0, 3);
        const fixtures = nextThree.map((game) => {
            const isAway = game.ateamid === teamId;
            const opponent = isAway ? game.hteam : game.ateam;
            const round = game.round;
            const venue = game.venue || "TBC";
            return {
                date: game.date,
                opponent,
                round,
                venue,
                hteam: game.hteam,
                ateam: game.ateam,
                hscore: game.hscore,
                ascore: game.ascore,
                completed: game.complete,
            };
        });
        return fixtures;
    } catch (err) {
        console.error("Error fetching AFL fixtures: ", err.message);
        return null;
    }

    
}

export async function getAflUpcomingGames(limit = 5) {
  const year = new Date().getFullYear();

  const res = await axios.get(
    "http://localhost:5000/api/squiggle/games",
    {
      params: {
        year,
        complete: "!100",
      },
    }
  );

  const games = res.data?.games || [];
  if (games.length === 0) return [];

  games.sort((a, b) => new Date(a.date) - new Date(b.date));

  return games.slice(0, limit).map((game) => ({
    id: game.id,
    date: game.date,
    round: game.round,
    venue: game.venue || "TBC",
    hteam: game.hteam,
    ateam: game.ateam,
  }));
}

export async function getAflNews(limit = 5) {
  const res = await axios.get(
    `http://localhost:5000/api/squiggle/news?pageSize=${limit}`
  );
  return res.data?.news || [];
}