import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

export default function NFLTeams() {
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Fetch from backend
    fetch("/api/nfl/teams")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch NFL teams");
        return res.json();
      })
      .then((data) => {
        // sort alphabetically by displayName if available, fallback to name
        const sorted = data.sort((a, b) =>
          (a.displayName || a.name).localeCompare(b.displayName || b.name)
        );
        setTeams(sorted);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error:", err);
        setError(err.message);
        setLoading(false);
      });
  }, []);

  if (loading) return <p>Loading NFL teams...</p>;
  if (error) return <p style={{ color: "red" }}>{error}</p>;

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4">NFL Teams</h1>
      <ul className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {teams.map((team) => (
          <Link key={team.id} to={`/nfl/team/${team.id}`}>
            <li className="p-3 border rounded-lg shadow hover:shadow-lg transition text-center">
              <h2 className="font-semibold">{team.displayName || team.name}</h2>
              {team.logo && (
                <img
                  src={team.logo}
                  alt={team.displayName || team.name}
                  className="w-16 h-16 object-contain mt-2 mx-auto"
                />
              )}
              <p className="text-sm mt-2 text-gray-600">
                {team.divisionStanding}
              </p>
            </li>
          </Link>
        ))}
      </ul>
    </div>
  );
}
