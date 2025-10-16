import express from "express";
import axios from "axios";
import { db } from "../firebase/firebaseAdmin.js";

const router = express.Router();

const RAPID_API_KEY =
  process.env.RAPID_API_KEY ||
  "dcaf562b23msha2bcc8c31a69e2fp1e57d2jsn984f09ffea81";
const BASE_URL = "https://nfl-api-data.p.rapidapi.com";

// Fetch all teams and store in Firestore
router.get("/update-teams", async (req, res) => {
  const teamIds = [
    1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21,
    22, 23, 24, 25, 26, 27, 28, 29, 30, 33, 34,
  ];

  const batch = db.batch();
  const storedTeams = [];

  try {
    for (const id of teamIds) {
      try {
        const response = await axios.get(`${BASE_URL}/nfl-team-info/v1/data`, {
          params: { id },
          headers: {
            "x-rapidapi-host": "nfl-api-data.p.rapidapi.com",
            "x-rapidapi-key": RAPID_API_KEY,
          },
        });

        const team = response.data?.team;
        if (!team) {
          console.warn(`No data for team ID ${id}`);
          continue;
        }

        // basic team info
        const basicTeam = {
          id: team.id ?? id,
          abbreviation: team.abbreviation ?? "",
          name: team.name ?? team.displayName ?? "",
          location: team.location ?? "",
          displayName: team.displayName ?? "",
          color: team.color ?? "#000000",
          logo: team.logo ?? "",
          record: team.recordSummary || "N/A",
          divisionStanding: team.standingSummary || "N/A",
          seasonSummary: team.seasonSummary || "N/A",
          updatedAt: new Date(),
        };

        const docRef = db.collection("nfl_teams").doc(team.id.toString());
        batch.set(docRef, basicTeam);
        storedTeams.push(basicTeam);

        console.log(`Stored ${team.displayName}`);
      } catch (err) {
        console.warn(`Failed to fetch team ID ${id}:`, err.message);
      }
    }

    await batch.commit();
    console.log(`Stored ${storedTeams.length} NFL teams in Firestore.`);
    res.json({
      message: "NFL team data successfully stored in Firestore",
      count: storedTeams.length,
    });
  } catch (error) {
    console.error("Error storing NFL teams:", error.message);
    res.status(500).json({ error: "Failed to update NFL teams" });
  }
});

// Retrieve stored teams
router.get("/teams", async (req, res) => {
  try {
    const snapshot = await db.collection("nfl_teams").get();
    const teams = snapshot.docs.map((doc) => doc.data());
    res.json(teams);
  } catch (error) {
    console.error("Error reading Firestore:", error.message);
    res.status(500).json({ error: "Failed to read NFL teams from Firestore" });
  }
});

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
    res.json(response.data.team);
  } catch (err) {
    console.error("Error fetching NFL team info:", err.message);
    res.status(500).json({ error: "Failed to fetch team info" });
  }
});

export default router;
