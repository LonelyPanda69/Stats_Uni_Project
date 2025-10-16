import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";

export default function IndividualF1Teams() {
  const { id } = useParams();
  const [team, setTeam] = useState(null);
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchTeamDetails() {
      try {
        // fetch drivers from the latest session
        const response = await fetch("https://api.openf1.org/v1/drivers?session_key=latest");
        
        if (!response.ok) throw new Error("Failed to fetch team information");

        const driversData = await response.json();
        
        // find team by matching the ID format
        const teamName = id.replace(/_/g, ' ');
        const teamDrivers = driversData.filter(driver => 
          driver.team_name && 
          driver.team_name.toLowerCase().replace(/\s+/g, '_') === id
        );

        if (teamDrivers.length === 0) {
          throw new Error("Team not found");
        }

        // get team information from first driver
        const teamInfo = {
          id: id,
          name: teamDrivers[0].team_name,
          team_colour: teamDrivers[0].team_colour,
        };

        // get detailed driver information
        const detailedDrivers = teamDrivers.map(driver => ({
          number: driver.driver_number,
          full_name: driver.full_name,
          first_name: driver.first_name,
          last_name: driver.last_name,
          name_acronym: driver.name_acronym,
          country_code: driver.country_code,
          headshot_url: driver.headshot_url,
          broadcast_name: driver.broadcast_name // half these dont work -- investigate later
        }));

        setTeam(teamInfo);
        setDrivers(detailedDrivers);
        setLoading(false);
      } catch (err) {
        console.error("Error:", err);
        setError(err.message);
        setLoading(false);
      }
    }

    fetchTeamDetails();
  }, [id]);

  if (loading) return <p>Loading team info...</p>;
  if (error) return <p style={{ color: "red" }}>{error}</p>;
  if (!team) return <p>No team data found.</p>;

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <Link
        to="/f1"
        className="inline-block mb-4 text-blue-600 hover:underline"
      >
        ← Back to F1 Teams
      </Link>

  <div className="bg-transparent rounded-lg shadow-lg overflow-hidden">
        {/* team header with color */}
        <div 
          className="h-24 flex items-center justify-center text-white text-3xl font-bold"
          style={{ backgroundColor: `#${team.team_colour}` }}
        >
          {team.name}
        </div>

        <div className="p-6">
          <h2 className="text-xl font-semibold mb-4 text-center">Team Drivers</h2>
          
          <div className="grid md:grid-cols-2 gap-6">
            {drivers.map((driver) => (
              <div key={driver.number} className="border rounded-lg p-4 bg-transparent">
                <div className="flex items-center space-x-4">
                  {driver.headshot_url && (
                    <img
                      src={driver.headshot_url}
                      alt={driver.full_name}
                      className="w-16 h-16 rounded-full object-cover border-2"
                      style={{ borderColor: `#${team.team_colour}` }}
                    />
                  )}
                  
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-2">
                      <span 
                        className="text-white px-2 py-1 rounded text-sm font-bold"
                        style={{ backgroundColor: `#${team.team_colour}` }}
                      >
                        #{driver.number}
                      </span>
                      <span className="text-lg font-semibold">{driver.name_acronym}</span>
                    </div>
                    
                    <h3 className="font-bold text-lg">{driver.full_name}</h3>
                    <p className="text-gray-600">Country: {driver.country_code}</p>
                    <p className="text-gray-600 text-sm">TV Name: {driver.broadcast_name}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

        </div>
      </div>
    </div>
  );
}
