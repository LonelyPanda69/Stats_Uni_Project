import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

export default function AflTeams() {
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Fetch from backend
    fetch("/api/afl/teams")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch AFL teams");
        return res.json();
      })
      .then((data) => {
        setTeams(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error:", err);
        setError(err.message);
        setLoading(false);
      });
  }, []);

  if (loading) return <p>Loading AFL teams...</p>;
  if (error) return <p style={{ color: "red" }}>{error}</p>;

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4">AFL Teams</h1>
      <ul className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {teams.map((team) => (
          <Link to={`/afl/team/${team.id}`}>
            <li
              key={team.id}
              className="p-3 border rounded-lg shadow hover:shadow-lg transition"
            >

              <h2 className="font-semibold">{team.name}</h2>
              {team.logo && (
                <img
                  src={`https://squiggle.com.au${team.logo}`}
                  alt={team.name}
                  className="w-16 h-16 object-contain mt-2"
                />
              )}

            </li>
          </Link>
        ))}
      </ul>
    </div>
  );
}
