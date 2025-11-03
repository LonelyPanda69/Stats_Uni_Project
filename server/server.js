// server.js
import express from "express";
import cors from "cors";
import fetch from "node-fetch";
import { db } from "./firebase/firebaseAdmin.js"; // our new admin config
import squiggleRoute from "./routes/squiggle.js"; // existing route
import nflRoute from "./routes/rapidnfl.js";
import nbaRouter from "./routes/nba.js";
import f1Router from "./routes/f1.js";
import newsRouter from "./routes/news.js";
import nflLeague from "./routes/nfl-league.js";
import dotenv from "dotenv";
dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// nfl route
app.use("/api/nfl", nflRoute);

app.use("/api/nfl", nflLeague);

// Squiggle API route for afl
app.use("/api/squiggle", squiggleRoute);

// nba route
app.get("/api/nba-test", (_req, res) =>
  res.json({ ok: true, from: "server.js" })
);
app.use("/api/nba", nbaRouter);

// f1 route
app.use("/api/f1", f1Router);

// news route
app.use("/api/news", newsRouter);

app.get("/api/fs-test", async (_req, res) => {
  try {
    await db
      .collection("debug_test")
      .doc("hello")
      .set({ ok: true, at: Date.now() }, { merge: true });
    res.json({ wrote: true });
  } catch (e) {
    console.error("fs-test error:", e);
    res.status(500).json({ error: String(e.message || e) });
  }
});
// New route to fetch & store AFL data in Firestore
app.get("/api/update/afl", async (req, res) => {
  try {
    // include a custom User-Agent as required by Squiggle API
    const response = await fetch("https://api.squiggle.com.au/?q=teams", {
      headers: {
        "User-Agent": "StatNerds (https://github.com/group-project-statnerds)",
      },
    });

    const data = await response.json();
    console.log("Raw API response:", data);

    if (!data || !data.teams || !Array.isArray(data.teams)) {
      console.error("Invalid API response:", data);
      return res.status(400).json({ error: "Invalid response from API" });
    }

    const batch = db.batch();
    data.teams.forEach((team) => {
      if (!team.id) return;
      const docRef = db.collection("afl_teams").doc(team.id.toString());
      batch.set(docRef, team);
    });

    await batch.commit();
    console.log("Firestore write complete");
    res.json({
      message: "AFL team data successfully stored in Firestore",
      count: data.teams.length,
    });
  } catch (err) {
    console.error("Error updating AFL data:", err);
    res.status(500).json({ error: "Failed to fetch or store AFL data" });
  }
});

// mock route to retrieve stored data
app.get("/api/afl/teams", async (req, res) => {
  try {
    const snapshot = await db.collection("afl_teams").get();
    const teams = snapshot.docs.map((doc) => doc.data());
    res.json(teams);
  } catch (err) {
    console.error("Error reading Firestore:", err);
    res.status(500).json({ error: "Failed to read AFL teams from Firestore" });
  }
});

//Get specified afl team.
app.get("/api/afl/teams/:teamId", async (req, res) => {
  try {
    const { teamId } = req.params;
    const docRef = db.collection("afl_teams").doc(teamId);
    const docSnap = await docRef.get();

    if (!docSnap.exists) {
      return res.status(404).json({ error: "Team not found" });
    }
    res.json(docSnap.data());
  } catch (err) {
    console.error("Error reading Firestore:", err);
    res.status(500).json({ error: "Failed to read AFL team from Firestore" });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
