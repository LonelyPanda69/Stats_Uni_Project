/**
 * This is the sign up page for creating that new users with optional option of choosing
 * their favourite team. Will also consider creating selection option once our team talk
 * together in meeting.
 */

import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function Signup() {
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [err, setErr] = useState("");
  const { signup, asFriendlyError, setPrefTeam } = useAuth();
  const navigate = useNavigate();

  const onSubmit = async (e) => {
    e.preventDefault();
    setErr("");
    try {
      await signup({ email, password, displayName });
      navigate("/pick-team", { replace: true });
    } catch (e) {
      setErr(asFriendlyError(e));
    }
  };

  return (
    <div className="auth">
      <section className="card">
        <h1>Create account</h1>
        <form className="form" onSubmit={onSubmit}>
          <label>
            Display name (optional)
            <input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          </label>
          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
            />
          </label>
          <label>
            Preferred team (optional for now)
            <input
              value={team}
              onChange={(e) => setTeam(e.target.value)}
              placeholder="e.g. Boston Celtics"
            />
          </label>
          {err && <p className="msg err">{err}</p>}
          <button type="submit">Sign up</button>
        </form>
        <p className="helper" style={{ marginTop: 12 }}>
          Have an account? <Link to="/login">Log in</Link>
        </p>
      </section>
    </div>
  );
}
