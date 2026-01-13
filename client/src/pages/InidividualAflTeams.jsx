import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getApiUrl } from '../lib/api.js';

export default function IndividualAflTeam() {
  const { id } = useParams();
  const [team, setTeam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [games, setGames] = useState([]);
  const [ladder, setLadder] = useState([]);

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

  useEffect(() => {
    if (!id) return;
    const year = new Date().getFullYear();

    fetch(
      getApiUrl(`/api/squiggle/games?team=${id}&year=${year}`)
    )
      .then(res => res.json())
      .then(data => {
        setGames(data?.games || []);
      })
      .catch(() => {});
  }, [id]);

  useEffect(() => {
    fetch(getApiUrl(`/api/squiggle/standings?year=${new Date().getFullYear()}`))
      .then(res => res.json())
      .then(data => setLadder(data?.standings || []));
  }, []);

  const ladderRow = ladder.find(l => String(l.id) === String(id));

  if (loading) return <p>Loading team...</p>;
  if (error) return <p style={{ color: "red" }}>{error}</p>;
  if (!team) return <p>No Team Found</p>;

return (
    <div className="min-h-screen py-6 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Back link */}
        <Link
          to="/afl"
          className="inline-block mb-4 text-sm text-blue-600 hover:underline"
        >
          ← Back to AFL
        </Link>

        {/* Team header card */}
        <div className="bg-white dark:bg-[#111827] rounded-xl shadow-sm p-6 mb-6">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            {team.logo && (
              <img
                src={`https://squiggle.com.au${team.logo}`}
                alt={`${team.name} logo`}
                className="w-28 h-28 object-contain"
              />
            )}

            <div className="text-center sm:text-left">
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                {team.name}
              </h1>

              {ladderRow && (
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                  Ladder position{" "}
                  <span className="font-semibold">
                    #{ladderRow.rank}
                  </span>{" "}
                  · {ladderRow.wins}-{ladderRow.losses}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Recent games */}
        <div className="bg-white dark:bg-[#111827] rounded-xl shadow-sm p-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            Recent Games
          </h2>

          {games.length === 0 && (
            <p className="text-gray-500 text-sm">
              No games found for this team.
            </p>
          )}

          <div className="divide-y divide-gray-200 dark:divide-neutral-700">
            {games.slice(0, 5).map((g) => (
              <div
                key={g.id}
                className="flex justify-between items-center py-3 text-sm"
              >
                <span className="text-gray-800 dark:text-gray-200">
                  {g.hteam} <span className="opacity-60">vs</span> {g.ateam}
                </span>

                <span className="font-mono text-gray-700 dark:text-gray-300">
                  {g.hscore} – {g.ascore}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
