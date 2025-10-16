import express from "express";
import axios from "axios";

const router = express.Router();

const RAPID_API_KEY =
  process.env.RAPID_API_KEY ||
  "dcaf562b23msha2bcc8c31a69e2fp1e57d2jsn984f09ffea81";
const BASE_URL = "https://nfl-api-data.p.rapidapi.com";

// Get info for a specific team by ID
router.get("/team/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const response = await axios.get(`${BASE_URL}/nfl-team-info/v1/data`, {
      params: { id },
      headers: {
        "x-rapidapi-host": "nfl-api-data.p.rapidapi.com",
        "x-rapidapi-key": RAPID_API_KEY,
      },
    });
    res.json(response.data);
  } catch (error) {
    console.error("Error fetching NFL team info:");
    if (error.response) {
      console.error("Status:", error.response.status);
      console.error("Data:", error.response.data);
    } else {
      console.error("Message:", error.message);
    }
    res.status(500).json({ error: "Failed to fetch NFL team info" });
  }
});

// Get league info (test route)
router.get("/info", async (req, res) => {
  try {
    const response = await axios.get(`${BASE_URL}/nfl-leagueinfo`, {
      headers: {
        "x-rapidapi-host": "nfl-api-data.p.rapidapi.com",
        "x-rapidapi-key": RAPID_API_KEY,
      },
    });
    res.json(response.data);
  } catch (error) {
    console.error("Error fetching NFL league info:", error.message);
    res.status(500).json({ error: "Failed to fetch NFL info" });
  }
});

export default router;
