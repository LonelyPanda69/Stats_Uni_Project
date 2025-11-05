import { useMemo, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import Autocomplete from "../components/Autocomplete.jsx";
import { SPORTS } from "../lib/sports.js";
import { getApiUrl } from "../lib/api.js";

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
    case "nba": {
      const yr = new Date().getFullYear();
      const tab = "home";
      return `/nba/${encodeURIComponent(id)}?tab=${tab}&season=${yr}`;
    }
    case "afl":
      return `/afl/team/${encodeURIComponent(id)}`;
    case "f1":
      return `/f1/team/${encodeURIComponent(id)}`;
    default:
      return `/`;
  }
}

export default function PickTeam() {
  const [sportKey, setSportKey] = useState("");
  const [sportText, setSportText] = useState("");

  // Visible input text for team Autocomplete
  const [teamName, setTeamName] = useState("");
  // Internal selected ID
  const [teamId, setTeamId] = useState("");

  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const { setPrefTeam } = useAuth();
  const navigate = useNavigate();

  const [aflTeams, setAflTeams] = useState([]);
  const [NflTeams, setNflTeams] = useState([]);
  const [NbaTeams, setNbaTeams] = useState([]);
  const [F1Teams, setF1Teams] = useState([]);

  // Load teams once per sport selection
  useEffect(() => {
    if (!sportKey) return;

    const load = async () => {
      try {
        setErr("");

        if (sportKey === "afl" && aflTeams.length === 0) {
          const res = await fetch(getApiUrl("/api/squiggle/teams"));
          if (!res.ok) throw new Error(`AFL HTTP ${res.status}`);
          const json = await res.json();
          setAflTeams(Array.isArray(json?.teams) ? json.teams : []);
          setTeamName("");
          setTeamId("");
        }

        if (sportKey === "nfl" && NflTeams.length === 0) {
          const res = await fetch(getApiUrl("/api/nfl/teams"));
          if (!res.ok) throw new Error(`NFL HTTP ${res.status}`);
          const json = await res.json();
          const arr = Array.isArray(json) ? json : [];
          arr.sort((a, b) =>
            (a.displayName || a.name).localeCompare(b.displayName || b.name)
          );
          setNflTeams(arr);
          setTeamName("");
          setTeamId("");
        }

        if (sportKey === "nba" && NbaTeams.length === 0) {
          const res = await fetch(getApiUrl("/api/nba/teams"));
          if (!res.ok) throw new Error(`NBA HTTP ${res.status}`);
          const json = await res.json();
          const arr = Array.isArray(json?.teams)
            ? json.teams
            : Array.isArray(json)
            ? json
            : [];
          arr.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
          setNbaTeams(arr);
          setTeamName("");
          setTeamId("");
        }

        if (sportKey === "f1" && F1Teams.length === 0) {
          const res = await fetch(getApiUrl("/api/f1/teams"));
          if (!res.ok) throw new Error(`F1 HTTP ${res.status}`);
          const json = await res.json();
          setF1Teams(Array.isArray(json?.teams) ? json.teams : []);
          setTeamName("");
          setTeamId("");
        }
      } catch (e) {
        console.error("Team load error:", e);
        setErr("Failed to load teams. Please try again.");
      }
    };

    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sportKey]);

  const sportsList = useMemo(
    () => Object.entries(SPORTS).map(([key, v]) => ({ key, label: v.label })),
    []
  );

  // Normalise to {id, name}
  const teamsForSport = useMemo(() => {
    if (!sportKey) return [];

    if (sportKey === "afl") {
      return (aflTeams || []).map((t) => ({
        id: t.id ?? t.teamId ?? t.abbrev ?? t.name,
        name:
          t.name ??
          t.displayName ??
          t.nickname ??
          String(t.id || t.teamId || ""),
      }));
    }

    if (sportKey === "nfl") {
      return (NflTeams || []).map((t) => ({
        id: t.id ?? t.teamId ?? t.abbrev ?? t.abbreviation ?? t.name,
        name: t.displayName || t.name,
      }));
    }

    if (sportKey === "nba") {
      return (NbaTeams || []).map((t) => {
        const fallbackName = `${t.city ? t.city + " " : ""}${
          t.nickname ?? ""
        }`.trim();
        return {
          id: String(t.id),
          name: t.name ?? t.displayName ?? (fallbackName || String(t.id)),
        };
      });
    }

    if (sportKey === "f1") {
      return (F1Teams || []).map((t) => ({
        id: t.id ?? t.constructorId ?? t.code ?? t.name,
        name: t.name,
      }));
    }

    const sport = SPORTS[sportKey];
    if (!sport?.teams) return [];
    return sport.teams.map((t) =>
      typeof t === "string"
        ? { id: t, name: t }
        : { id: t.id ?? t.name, name: t.name }
    );
  }, [sportKey, aflTeams, NflTeams, NbaTeams, F1Teams]);

  const onSubmit = async (e) => {
    e.preventDefault();
    setErr("");

    if (!sportKey) return setErr("Please select a sport from suggestions.");
    if (!teamId) return setErr("Please choose a team from the list.");

    const selected = teamsForSport.find((t) => t.id === teamId);
    if (!selected) return setErr("Please choose a team from the list.");

    try {
      setSaving(true);
      await setPrefTeam({
        sport: sportKey,
        teamId: selected.id,
        teamName: selected.name,
      });
      navigate(pathForTeam(sportKey, selected), { replace: true });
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
                setTeamName("");
                setTeamId("");
              }}
              options={sportsList.map((s) => ({
                value: s.key,
                label: s.label,
              }))}
              onSelect={(opt) => {
                setSportKey(opt.value);
                setSportText(opt.label);
                setTeamName("");
                setTeamId("");
              }}
              placeholder="Search sports… (e.g. NBA)"
              ariaLabel="Select sport"
            />
          </label>

          <label>
            Select Favourite Team{" "}
            {sportKey ? `(${SPORTS[sportKey].label})` : ""}
            <Autocomplete
              // show the label in the input
              value={teamName}
              onChange={(text) => {
                setTeamName(text);
                setTeamId("");
                setErr("");
              }}
              options={teamsForSport.map((t) => ({
                value: t.id,
                label: t.name,
              }))}
              onSelect={(opt) => {
                setTeamId(opt?.value || "");
                setTeamName(opt?.label || "");
              }}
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
