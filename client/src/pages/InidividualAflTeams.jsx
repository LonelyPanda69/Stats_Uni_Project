import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';

export default function AflTeams() {
    const { id } = useParams();
    const [team, setTeam] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (!id) return;
        let cancelled = false;
        setLoading(true);
        setError(null);

        fetch(`/api/squiggle/teams/${id}`)
        .then((res) => {
            if (!res.ok) throw new Error("Failed to fetch AFL team");
            return res.json();
        })
        .then((data) => {
            if (!cancelled) return;
            let found = null;
            if (data?.teams && Array.isArray(data.teams)) {
                found = data.teams[0] || null;
            } else if (data?.id || data?.name) {
                found = data;
            } else if (data?.team) {
                found = data.team;
            }
            setTeam(found);
        })
        .catch((err) => {
            if (!cancelled) setError(err.message);
        })
        .finally(() => {
            if (!cancelled) setLoading(false);
        });
        return () => { cancelled = true; };
    }, [id]);

    if (loading) return <p>Loading team...</p>
    if(error) return <p>Error</p>
    if(!team) return <p>No Team Found</p>
    

    return (
        <div className="p-4 mx-auto">
            <div className="p-4 text-left"><Link to='/afl'>Back</Link></div>
            <h1>{team.name}</h1>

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