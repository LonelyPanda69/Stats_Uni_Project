import { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  sendPasswordResetEmail,
} from "firebase/auth";
import { auth, db } from "../lib/firebase.js";
import { doc, getDoc, setDoc } from "firebase/firestore";

const AuthContext = createContext(null);

const friendly = (code, msg) =>
  ({
    "auth/invalid-email": "That email looks invalid.",
    "auth/missing-password": "Please enter your password.",
    "auth/weak-password": "Password should be at least 6 characters.",
    "auth/email-already-in-use": "That email is already in use.",
    "auth/invalid-credential": "Incorrect email or password.",
    "auth/too-many-requests": "Too many attempts. Try again later.",
  }[code] ||
  msg ||
  "Something went wrong.");

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [prefSport, setPrefSport] = useState(null);
  const [prefTeam, setPrefTeamState] = useState(null);
  const [prefTeamId, setPrefTeamId] = useState(null);
  const [prefTeamName, setPrefTeamName] = useState(null);

  const userDocRef = (uid) => doc(db, "users", uid);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        try {
          const snap = await getDoc(userDocRef(u.uid));
          if (snap.exists()) {
            const data = snap.data();
            setPrefSport(data.prefSport || null);
            setPrefTeamId(data.prefTeamId || null);
            setPrefTeamName(data.prefTeamName || data.prefTeam || null);
            setPrefTeamState(data.prefTeam || null);
          }
        } catch (e) {
          console.error("Failed loading user profile:", e);
        }
      } else {
        setPrefTeamState(null);
        setPrefSport(null);
        setPrefTeamId(null);
        setPrefTeamName(null);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  const value = useMemo(
    () => ({
      user,
      prefTeam,
      prefTeamId,
      prefSport,
      prefTeamName,
      async setPrefTeam({ sport, teamId, teamName }) {
        setPrefSport(sport);
        setPrefTeamId(teamId);
        setPrefTeamName(teamName);
        setPrefTeamState(teamName);
        if (!user) return;
        const ref = userDocRef(user.uid);
        try {
          await setDoc(
            ref,
            {
              prefSport: sport,
              prefTeamId: teamId,
              prefTeam: teamName,
              prefTeamName: teamName,
            },
            { merge: true }
          );
        } catch (e) {
          console.error("Failed saving preferred team:", e);
          throw e;
        }
      },
      async signup({ email, password, displayName }) {
        const cred = await createUserWithEmailAndPassword(
          auth,
          email,
          password
        );
        if (displayName) await updateProfile(cred.user, { displayName });
        try {
          await setDoc(userDocRef(cred.user.uid), {}, { merge: true });
        } catch {}
        return cred.user;
      },
      async login({ email, password }) {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        return cred.user;
      },
      async logout() {
        await signOut(auth);
      },
      async resetPassword(email) {
        await sendPasswordResetEmail(auth, email);
      },
      asFriendlyError: (e) => friendly(e?.code, e?.message),
    }),
    [user, prefTeam, prefTeamId, prefSport, prefTeamName]
  );

  if (loading) return <div style={{ padding: 24 }}>Loading…</div>;
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
