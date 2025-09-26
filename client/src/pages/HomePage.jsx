import { useEffect, useState } from "react";

function HomePage() {
    const [user, setUser] = useState(null);

    useEffect(() => {
        //Replace with firebase.auth().currentUser.uid
        const username = "alice";

        fetch(`/api/users/${username}`)
            .then(res => res.json())
            .then(data => setUser(data))
            .catch(err => console.error("Error fetching user data:", err));
    }, []);

    if (!user) return <p>Loading user...</p>

    return (
        <div>
            <h1>Welcome, {user.name}!</h1>
            <p>Your favourite sports: {user.favouriteSports.join(", ")}</p>
            <p>Your favourite team: {user.favouriteTeam.join(", ")}</p>
        </div>
    )
}
export default HomePage;