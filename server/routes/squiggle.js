const express = require('express');
const axios = require('axios');
const router = express.Router();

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

module.exports = router;