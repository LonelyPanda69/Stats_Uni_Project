/**
 * This step is where they should be able to choose another team if they wanted to after
 * their initial sign up. However did not do much as I still needed to check with the
 * team this is what we wanted.
 */

import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import Autocomplete from "../components/Autocomplete.jsx";
import { SPORTS } from "../lib/sports.js";
import { useEffect } from "react";
import axios from "axios";

function pathForTeam(sport, selected) {
  const id =
    selected.id ??
    selected.teamId ??
    selected.code ??
    selected.abbrev ??
    selected.name;
  switch (sport) {
    case "nfl":
      return `/nfl/team/${encodeURIComponent(id)}`;
    case "nba":
      return `/nba/team/${encodeURIComponent(id)}`;
    case "afl":
      return `/afl/team/${encodeURIComponent(id)}`;
    case "f1":
      return `/f1/team/${encodeURIComponent(id)}`;
    default:
      return `/pick-team`;
  }
}

export default function PickTeam() {
  const [sportKey, setSportKey] = useState("");
  const [sportText, setSportText] = useState("");
  const [team, setTeam] = useState("");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const { setPrefTeam } = useAuth();
  const navigate = useNavigate();
  const [aflTeams, setAflTeams] = useState([]);
  const [NflTeams, setNflTeams] = useState([]);
  const [NbaTeams, setNbaTeams] = useState([]);

  /*
   * Whenever sportKey changes, this runs.
   * If user selects afl and afl teams haven't already been loaded
   * \-> fetch list from backend (Squiggle API wrapper)
   * Store in aflTeams hook.
   */
  useEffect(() => {
    if (sportKey === "afl" && aflTeams.length === 0) {
      axios
        .get("http://localhost:5000/api/squiggle/teams")
        .then((res) => {
          setAflTeams(res.data.teams);
          setTeam("");
        })
        .catch((err) => console.error("Failed to lead AFL teams", err));
    }
    if (sportKey === "nfl" && NflTeams.length === 0) {
      axios
        .get("http://localhost:5000/api/nfl/teams")
        .then((res) => {
          const sorted = res.data.sort((a, b) =>
            (a.displayName || a.name).localeCompare(b.displayName || b.name)
          );
          setNflTeams(sorted);
          setTeam("");
        })
        .catch((err) => console.error("Failed to load NFL teams", err));
    }
    if (sportKey === "nba" && NbaTeams.length === 0) {
      axios
        .get("/api/nba/teams")
        .then((res) => {
          const sorted = res.data.sort((a, b) => a.name.localeCompare(b.name));
          setNbaTeams(sorted);
          setTeam("");
        })
        .catch((err) => console.error("Failed to load NBA teams", err));
    }
  }, [sportKey, aflTeams.length, NflTeams.length, NbaTeams.length]);

  const sportsList = useMemo(
    () => Object.entries(SPORTS).map(([key, v]) => ({ key, label: v.label })),
    []
  );

  /**
   * Build dropdown list of teams for current sport.
   * Recalculates when sportKey is changed.
   */
  const teamsForSport = useMemo(() => {
    if (!sportKey) return [];

    if (sportKey === "afl") return aflTeams;
    if (sportKey === "nfl") {
      return NflTeams.map((t) => ({
        id: t.id,
        name: t.displayName || t.name,
      }));
    }
    if (sportKey === "nba") {
      return NbaTeams.map((t) => ({ id: t.id, name: t.name }));
    }

    const sport = SPORTS[sportKey];
    if (!sport?.teams) return [];
    return sport.teams.map((t) => (typeof t === "string" ? { name: t } : t));
  }, [sportKey, aflTeams, NflTeams, NbaTeams]);

  const onSubmit = async (e) => {
    e.preventDefault();
    setErr("");
    //const t = team.trim()
    if (!sportKey) {
      setErr("Please select a sport from suggestions.");
      return;
    }
    if (!team) {
      setErr("Please select a team.");
      return;
    }
    const selected = teamsForSport.find((teamObj) => teamObj.name === team);
    const valid = teamsForSport.some((teamObj) => teamObj.name === team);
    if (!selected) {
      setErr("Please choose a team from the list.");
      return;
    }
    try {
      setSaving(true);
      await setPrefTeam({
        sport: sportKey,
        teamId: selected.id ?? null,
        teamName: selected.name,
      });
      const dest = pathForTeam(sportKey, selected);
      navigate(dest, { replace: true });
    } catch (e) {
      setErr("Failed to save your team. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="auth">
      <section className="card">
        <h1>Select your team</h1>
        <form className="form" onSubmit={onSubmit}>
          <label>
            Select Sport
            <Autocomplete
              value={sportText}
              onChange={(text) => {
                setSportText(text);
                setErr("");
                if (sportKey) setSportKey("");
                if (team) setTeam("");
              }}
              options={sportsList.map((s) => ({
                value: s.key,
                label: s.label,
              }))}
              onSelect={(opt) => {
                setSportKey(opt.value);
                setSportText(opt.label);
                setTeam("");
              }}
              placeholder="Search sports… (e.g. F1)"
              ariaLabel="Select sport"
            />
          </label>

          <label>
            Select Favourite Team{" "}
            {sportKey ? `(${SPORTS[sportKey].label})` : ""}
            <Autocomplete
              value={team}
              onChange={(text) => {
                setTeam(text);
                setErr("");
              }}
              options={teamsForSport.map((t) => ({
                value: t.name,
                label: t.name,
              }))}
              onSelect={(opt) => setTeam(opt.value)}
              placeholder={sportKey ? "Search teams…" : "Pick a sport first"}
              disabled={!sportKey}
              ariaLabel="Select favourite team"
            />
          </label>
          {err && <p className="msg err">{err}</p>}
          <button type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save & continue"}
          </button>
        </form>
      </section>
    </div>
  );
}
