const express = require('express');
const router = express.Router();


const fakeUsers = {
    bob: {
        name: "Bob Bobalooba",
        favouriteSports: ["AFL"],
        favouriteTeam: ["Sydney Swans"],
    },
    alice: {
        name: "Alice Alicebob",
        favouriteSports: ["F1"],
        favouriteTeam: ["McLaren"],
    }
};

router.get('/:username', (req, res) => {
    const { username } = req.params;
    const user = fakeUsers[username.toLowerCase()];
    if (user) {
        res.json(user);
    } else {
        res.status(404).json({error: "User not found"});
    }
});

module.exports = router;