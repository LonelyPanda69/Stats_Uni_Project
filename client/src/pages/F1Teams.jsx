import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

export default function F1Teams() {
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchTeams() {
      try {
        // fetch drivers from the latest session to get team information
        const response = await fetch("https://api.openf1.org/v1/drivers?session_key=latest");
        
        if (!response.ok) throw new Error("Failed to fetch F1 drivers");

        const driversData = await response.json();
        
        // extract unique teams from drivers data
        const teamMap = new Map();
        
        driversData.forEach(driver => {
          if (driver.team_name && !teamMap.has(driver.team_name)) {
            teamMap.set(driver.team_name, {
              id: driver.team_name.toLowerCase().replace(/\s+/g, '_'), // Create simple ID
              name: driver.team_name,
              team_colour: driver.team_colour,
              drivers: []
            });
          }
          
          // add driver to team
          if (driver.team_name && teamMap.has(driver.team_name)) {
            teamMap.get(driver.team_name).drivers.push({
              number: driver.driver_number,
              name: driver.full_name,
              acronym: driver.name_acronym
            });
          }
        });

        // convert map to array and sort
        const teamsArray = Array.from(teamMap.values()).sort((a, b) => 
          a.name.localeCompare(b.name)
        );
        
        setTeams(teamsArray);
        setLoading(false);
      } catch (err) {
        console.error("Error:", err);
        setError(err.message);
        setLoading(false);
      }
    }

    fetchTeams();
  }, []);

  if (loading) return <p>Loading F1 teams...</p>;
  if (error) return <p style={{ color: "red" }}>{error}</p>;

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4 text-center">F1 Teams 2025</h1>
      <ul className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
        {teams.map((team) => (
          <Link key={team.id} to={`/f1/team/${team.id}`}>
            <li className="p-4 border rounded-xl shadow hover:shadow-lg transition text-center bg-transparent">
              {/* team accent colour */}
              <div 
                className="w-full h-2 mb-3 rounded"
                style={{ backgroundColor: `#${team.team_colour}` }}
              ></div>
              
              <h2 className="font-semibold text-lg mb-2">
                {team.name}
              </h2>
              
              <div className="text-xs text-gray-600">
                <p>Drivers: {team.drivers.length}</p>
                <p className="mt-1">
                  {team.drivers.map(d => d.acronym).join(", ")}
                </p>
              </div>
            </li>
          </Link>
        ))}
      </ul>
    </div>
  );
}
