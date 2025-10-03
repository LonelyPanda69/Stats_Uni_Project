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
    const lastGame = games[games.length - 1];

    const opponent = lastGame.ateamid === teamId ? lastGame.hteam : lastGame.ateam;
    let outcome = "Draw";
    if (lastGame.winnerteamid === teamId) outcome = "Win";
    else if (lastGame.winner && lastGame.winnerteamid !== teamId) outcome = "Loss";

    return {
        date: lastGame.date,
        opponent,
        score: `${lastGame.hteam} ${lastGame.hscore} – ${lastGame.ateam} ${lastGame.ascore}`,
        outcome
    };
}