import { useEffect, useState } from "react";
import { getApiUrl } from "../lib/api.js";

export default function useGlobalSearchOptions() {
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setLoading(true);
        const tasks = [
          fetch(getApiUrl("/api/afl/teams"))
            .then(async (r) => {
              if (!r.ok) throw new Error("afl");
              const arr = await r.json();
              return (arr || []).map((t) => ({
                sport: "AFL",
                id: String(t.id ?? t.teamId ?? ""),
                label: `${t.name || t.team || "Unknown"} · AFL`,
                value: `/afl/team/${t.id ?? t.teamId}`,
              }));
            })
            .catch(() => []),
          fetch(getApiUrl("/api/nfl/teams"))
            .then(async (r) => {
              if (!r.ok) throw new Error("nfl");
              const arr = await r.json();
              return (arr || []).map((t) => ({
                sport: "NFL",
                id: String(t.id),
                label: `${t.displayName || t.name || "Unknown"} · NFL`,
                value: `/nfl/team/${t.id}`,
              }));
            })
            .catch(() => []),
          fetch(getApiUrl("/api/nba/teams"))
            .then(async (r) => {
              if (!r.ok) throw new Error("nba");
              const obj = await r.json();
              const teams = obj?.teams || [];
              return teams.map((t) => ({
                sport: "NBA",
                id: String(t.id),
                label: `${t.name || "Unknown"} · NBA`,
                value: `/nba/${t.id}`,
              }));
            })
            .catch(() => []),
          fetch(getApiUrl("/api/f1/teams"))
            .then(async (r) => {
              if (!r.ok) throw new Error("f1");
              const obj = await r.json();
              const teams = obj?.teams || [];
              return teams.map((t) => ({
                sport: "F1",
                id: String(t.id),
                label: `${t.name || "Unknown"} · F1`,
                value: `/f1/team/${t.id}`,
              }));
            })
            .catch(() => []),
        ];

        const settled = await Promise.allSettled(tasks);
        if (!alive) return;
        const all = settled.flatMap((s) => (s.status === "fulfilled" ? s.value : []));
        all.sort((a, b) => a.label.localeCompare(b.label));
        setOptions(all);
      } catch (_) {
        if (alive) setOptions([]);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  return { options, loading };
}
