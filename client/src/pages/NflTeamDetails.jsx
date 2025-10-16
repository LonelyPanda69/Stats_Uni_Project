import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";

export default function NFLTeamDetails() {
  const { teamId } = useParams();
  const [team, setTeam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // ⚠️
  const RAPID_API_KEY = "dcaf562b23msha2bcc8c31a69e2fp1e57d2jsn984f09ffea81";
  const BASE_URL = "https://nfl-api-data.p.rapidapi.com";

  useEffect(() => {
    async function fetchTeam() {
      try {
        const response = await fetch(
          `${BASE_URL}/nfl-team-info/v1/data?id=${teamId}`,
          {
            headers: {
              "x-rapidapi-host": "nfl-api-data.p.rapidapi.com",
              "x-rapidapi-key": RAPID_API_KEY,
            },
          }
        );

        if (!response.ok) throw new Error("Failed to fetch team info");

        const data = await response.json();
        setTeam(data.team); // API returns { team: {...} }
        setLoading(false);
      } catch (err) {
        console.error("Error:", err);
        setError(err.message);
        setLoading(false);
      }
    }

    fetchTeam();
  }, [teamId]);

  if (loading) return <p>Loading team info...</p>;
  if (error) return <p style={{ color: "red" }}>{error}</p>;
  if (!team) return <p>No team data found.</p>;

  return (
    <div className="p-6 max-w-xl mx-auto">
      <Link
        to="/nfl"
        className="inline-block mb-4 text-blue-600 hover:underline"
      >
        ← Back to NFL Teams
      </Link>

      <div className="p-6 border rounded-lg shadow bg-white text-center">
        {team.logo && (
          <img
            src={team.logo}
            alt={team.displayName || team.name}
            className="w-24 h-24 object-contain mx-auto mb-4"
          />
        )}

        <h1 className="text-2xl font-bold mb-2">
          {team.displayName || team.name}
        </h1>

        <p className="text-gray-600 mb-2">
          <strong>Conference:</strong> {team.conference || "N/A"}
        </p>

        <p className="text-gray-600 mb-2">
          <strong>Division:</strong> {team.division || "N/A"}
        </p>

        <p className="text-gray-600 mb-2">
          <strong>Record:</strong> {team.recordSummary || "N/A"}
        </p>

        <p className="text-gray-600 mb-2">
          <strong>Season:</strong> {team.seasonSummary || "N/A"}
        </p>

        <a
          href={team.clubhouse}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-500 underline mt-4 block"
        >
          View Team Profile on ESPN
        </a>
      </div>
    </div>
  );
}
