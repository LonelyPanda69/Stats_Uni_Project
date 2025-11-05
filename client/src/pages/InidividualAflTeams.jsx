import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getApiUrl } from '../lib/api.js';

export default function IndividualAflTeam() {
  const { id } = useParams();
  const [team, setTeam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch(getApiUrl(`/api/squiggle/teams/${id}`))
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch AFL team");
        return res.json();
      })
      .then((data) => {
        if (cancelled) return;

        // Accept a few possible shapes
        let found = null;
        if (Array.isArray(data?.teams) && data.teams.length > 0) {
          found = data.teams[0];
        } else if (data?.team) {
          found = data.team;
        } else if (data?.id || data?.name) {
          found = data;
        }

        setTeam(found || null);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [id]);

  if (loading) return <p>Loading team...</p>;
  if (error) return <p style={{ color: "red" }}>{error}</p>;
  if (!team) return <p>No Team Found</p>;

  return (
    <div className="p-4 mx-auto">
      <div className="p-4 text-left">
        <Link to="/afl" className="text-blue-600 hover:underline">← Back</Link>
      </div>

      <h1 className="text-2xl font-bold text-center">{team.name}</h1>

      <div className="flex justify-center">
        {team.logo && (
          <img
            src={`https://squiggle.com.au${team.logo}`}
            alt={`${team.name} logo`}
            className="w-24 h-24 object-contain mt-3"
          />
        )}
      </div>
    </div>
  );
}
