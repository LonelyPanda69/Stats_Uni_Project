import express from "express";
import axios from "axios";
import NodeCache from "node-cache";
import { fetchAflNews } from "./news.js";

const router = express.Router();
const cache = new NodeCache({ stdTTL: 3600 }); //1 hour

router.get('/teams', async (req, res) => {
    try {
        const response = await axios.get('https://api.squiggle.com.au/?q=teams', {
            headers: {
                'User-Agent': 'StatNerds Uni Project (crabbrex@gmail.com)'
            }
        });
        const teams = response.data.teams.map(team => ({
            id: team.id,
            name: team.name,
            abbrev: team.abbrev,
            logo: team.logo
        }));

        res.json({ label: "AFL", teams })
    } catch (err) {
        console.error("Error fetching AFL teams: ", err.message)
        res.status(500).json({error: 'Failed to fetch teams from squiggle'});
    }
});


router.get('/teams/:id', async (req, res) => {
    const { id } = req.params;
    const cacheKey = `team_${id}`;
    try {
        const cached = cache.get(cacheKey);
        if(cached) {
            console.log(`serving from cache: ${cacheKey}`);
            return res.json(cached);
        }
        const url = new URL('https://api.squiggle.com.au/');
        url.searchParams.set('q', 'teams');
        url.searchParams.set('team', id);
        console.log("Squiggle URL:", url.toString());

        const response = await axios.get(url.toString(), {
            headers: {
                'User-Agent': 'StatNerds Uni Project (crabbrex@gmail.com)'
            }
        });
        const data = {
            label: "AFL",
            teams: response.data.teams.map(team => ({
                id: team.id,
                name: team.name,
                abbrev: team.abbrev,
                logo: team.logo
            })),
        }
        cache.set(cacheKey, data);
        console.log(`Cached new result: ${cacheKey}`);

        res.json(data);
    } catch (err) {
        console.error("Error fetching AFL teams: ", err.message)
        res.status(500).json({error: 'Failed to fetch teams from squiggle'});
    }
});

router.get('/game/:year', async (req, res) => {
    const { year } = req.params;
    try {
        const response = await axios.get(`https://api.squiggle.com.au/?q=games&year=${year}`);
        res.json(response.data);
    } catch (err) {
        console.error(err);
        res.status(500).json({error: 'Failed to fetch games from API'});
    }
});

router.get('/games', async (req, res) => {
    const {year, team, round, complete } = req.query;
    const cacheKey = `games_${year || "any"}_${team || "any"}_${complete || "all"}`;
    try {
        const cached = cache.get(cacheKey);
        if (cached) {
            console.log(`serving from cache: ${cacheKey}`);
            return res.json(cached);
        }
        const url = new URL('https://api.squiggle.com.au/');
        url.searchParams.set('q', 'games');
        if (year) url.searchParams.set('year', year);
        if (team) url.searchParams.set('team', team);
        //if (round) url.searchParams.set('round', round);
        if (complete) url.searchParams.set('complete', complete);

        console.log("Squiggle URL:", url.toString());

        const response = await axios.get(url.toString(), {
            headers: {
                'User-Agent': 'StatNerds Uni Project (crabbrex@gmail.com)'
            }
        });

        //Cache retrieved data
        cache.set(cacheKey, response.data);
        console.log(`Cached new result: ${cacheKey}`);

        res.json(response.data);
    } catch (err) {
        console.error("Error fetch AFL games:", err.message);
        res.status(500).json({ error: 'Failed to fetch games from Squiggle' })
    }
})

router.get("/standings", async (req, res) => {
  const year = Number(req.query.year) || new Date().getFullYear();
  const cacheKey = `standings_${year}`;

  try {
    const cached = cache.get(cacheKey);
    if (cached) {
      console.log(`serving from cache: ${cacheKey}`);
      return res.json(cached);
    }

    const url = new URL("https://api.squiggle.com.au/");
    url.searchParams.set("q", "standings");
    url.searchParams.set("year", year);

    console.log("Squiggle standings URL:", url.toString());

    const response = await axios.get(url.toString(), {
      headers: {
        "User-Agent": "StatNerds Uni Project (crabbrex@gmail.com)",
      },
    });

    cache.set(cacheKey, response.data);
    console.log(`Cached new standings: ${cacheKey}`);

    res.json(response.data);
  } catch (err) {
    console.error("Error fetching AFL standings:", err.message);
    res.status(500).json({ error: "Failed to fetch standings from Squiggle" });
  }
});


router.get('/fixture/:teamId', async (req, res) => {
    const { teamId } = req.params;
    const cacheKey = `fixture_${teamId}`;
    try {
        const cached = cache.get(cacheKey);
        if(cached) {
            console.log(`serving from fixture cache: ${cacheKey}`);
            return res.json(cached);
        }
        const url = new URL('https://api.squiggle.com.au/?q=games');
        url.searchParams.set('team', teamId);
        url.searchParams.set('complete', "!100");

        console.log("Squiggle URL:", url.toString());

        const response = await axios.get(url.toString(), {
            headers: {
                'User-Agent': 'StatNerds Uni Project (crabbrex@gmail.com)'
            }
        });
        cache.set(cacheKey, response.data);
        console.log(`Cached new fixture: ${cacheKey}`);
        res.json(response.data);
    }
    catch (err) {
        console.error("Error fetch AFL fixture:", err.message);
        res.status(500).json({ error: 'Failed to fetch fixtures from Squiggle' });
    }
})

router.get("/news", async (req, res) => {
    try {
        const pageSize = Number(req.query.pageSize) || 5;
        const news = await fetchAflNews({ pageSize});
        res.json({ news });
    } catch (err) {
        console.error("AFL news error: ", err.message);
        res.status(500).json({ error: "Failed to fetch AFL news" });
    }
});

export default router;