import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";

function avg(arr) {
	const vals = arr.filter((v) => typeof v === "number" && !isNaN(v));
	if (vals.length === 0) return 0;
	return vals.reduce((a, b) => a + b, 0) / vals.length;
}

export default function F1Driver() {
	const { number } = useParams();
	const location = useLocation();
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [meta, setMeta] = useState(null); // from OpenF1
	const [ergastId, setErgastId] = useState("");
	const [results, setResults] = useState([]);
	const [qualis, setQualis] = useState([]);
	const [standing, setStanding] = useState(null); 

	useEffect(() => {
		let alive = true;
		(async () => {
			try {
				setLoading(true);
				setError("");

				const r = await fetch(`https://api.openf1.org/v1/drivers?session_key=latest&driver_number=${encodeURIComponent(number)}`);
				if (!r.ok) throw new Error(`OpenF1 driver HTTP ${r.status}`);
				const arr = await r.json();
				const pickScore = (d) => (d?.country_code ? 2 : 0) + (d?.headshot_url ? 1 : 0) + (d?.broadcast_name ? 0.5 : 0);
				const best = (arr || []).reduce((best, d) => (best == null || pickScore(d) > pickScore(best) ? d : best), null);
				if (!best) throw new Error("Driver not found");
				if (!alive) return;
				setMeta({
					driver_number: best.driver_number,
					full_name: best.full_name || `${best.first_name || ""} ${best.last_name || ""}`.trim(),
					first_name: best.first_name,
					last_name: best.last_name,
					name_acronym: best.name_acronym,
					country_code: best.country_code,
					headshot_url: best.headshot_url,
					broadcast_name: best.broadcast_name,
					team_name: best.team_name,
					team_colour: best.team_colour,
				});

				const y = new Date().getFullYear();
				const rDrivers = await fetch(`https://api.jolpi.ca/ergast/f1/${y}/drivers.json`);
				const drvJson = await rDrivers.json();
				const list = drvJson?.MRData?.DriverTable?.Drivers || [];
				const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
				const target = norm(best.code || best.name_acronym || "");
				const full = norm(best.full_name || `${best.first_name} ${best.last_name}`);
				let match = list.find((d) => norm(d.code) === target);
				if (!match) match = list.find((d) => norm(`${d.givenName} ${d.familyName}`) === full);
				if (!match && target) match = list.find((d) => norm(`${d.givenName} ${d.familyName}`).includes(target));
				if (!match) match = list.find((d) => norm(`${d.givenName} ${d.familyName}`).includes(norm(best.last_name)));
				const driverId = match?.driverId || "";
				if (!alive) return;
				setErgastId(driverId);
						if (driverId) {
							const [rRes, rStand, rQuali] = await Promise.all([
								fetch(`https://api.jolpi.ca/ergast/f1/${y}/drivers/${driverId}/results.json`),
								fetch(`https://api.jolpi.ca/ergast/f1/${y}/drivers/${driverId}/driverStandings.json`),
								fetch(`https://api.jolpi.ca/ergast/f1/${y}/drivers/${driverId}/qualifying.json`),
							]);
							const [jRes, jStand, jQuali] = await Promise.all([rRes.json(), rStand.json(), rQuali.json()]);

							if (!alive) return;
							const races = jRes?.MRData?.RaceTable?.Races || [];
							const flatResults = races.map((r) => ({
								round: Number(r.round),
								raceName: r.raceName,
								circuit: r.Circuit?.circuitName,
								country: r.Circuit?.Location?.country,
								date: r.date,
								position: (() => {
									const p = r?.Results?.[0]?.positionText; 
									const pn = Number(r?.Results?.[0]?.position);
									return isFinite(pn) ? pn : p || null;
								})(),
								points: Number(r?.Results?.[0]?.points || 0),
								status: r?.Results?.[0]?.status || "",
								grid: Number(r?.Results?.[0]?.grid || 0),
								laps: Number(r?.Results?.[0]?.laps || 0),
							}));

							const standingsList = jStand?.MRData?.StandingsTable?.StandingsLists?.[0]?.DriverStandings?.[0] || null;
										const qualiRaces = jQuali?.MRData?.RaceTable?.Races || [];
										const flatQuali = qualiRaces.map((r) => ({
											round: Number(r.round),
											raceName: r.raceName,
											circuit: r.Circuit?.circuitName,
											country: r.Circuit?.Location?.country,
											date: r.date,
											qpos: (() => {
												const p = r?.QualifyingResults?.[0]?.position;
												return p ? Number(p) : null;
											})(),
										}));

							setResults(flatResults);
							setStanding(standingsList ? {
								position: Number(standingsList.position),
								points: Number(standingsList.points),
								wins: Number(standingsList.wins),
							} : null);
							setQualis(flatQuali);
						} else {
							// can't resolve ergast id - still display OpenF1 backup
							setResults([]);
							setStanding(null);
							setQualis([]);
						}
			} catch (e) {
				console.error("Driver page error:", e);
				setError(e.message || "Failed to load driver");
			} finally {
				if (alive) setLoading(false);
			}
		})();
		return () => { alive = false; };
	}, [number]);

	const stats = useMemo(() => {
		const completeResults = results.filter((r) => typeof r.position === "number");
		const avgFinish = avg(completeResults.map((r) => r.position));
		const bestFinish = completeResults.reduce((m, r) => (m == null || r.position < m ? r.position : m), null);
		const podiums = completeResults.filter((r) => r.position >= 1 && r.position <= 3).length;
		const finishes = completeResults.length;
		const points = (results || []).reduce((s, r) => s + (r.points || 0), 0);
		const wins = completeResults.filter((r) => r.position === 1).length;
		const retirements = results.filter((r) => typeof r.position !== "number").length;
		const avgQ = avg(qualis.map((q) => q.qpos || NaN));
		const recent = [...results].sort((a, b) => b.round - a.round).slice(0, 5);

		return { avgFinish, bestFinish, podiums, points, wins, finishes, retirements, avgQ, recent };
	}, [results, qualis]);

	const raceDateByRound = useMemo(() => {
		const m = new Map();
		(results || []).forEach((r) => {
			if (r && typeof r.round === "number" && r.date) m.set(r.round, r.date);
		});
		return m;
	}, [results]);

	if (loading) return <div style={{ padding: 24 }}>Loading driver…</div>;
	if (error) return <div style={{ padding: 24, color: "tomato" }}>Error: {error}</div>;
	if (!meta) return <div style={{ padding: 24 }}>No driver found.</div>;

	return (
		<div style={{ padding: 24 }}>
			<div style={{ maxWidth: 1100, margin: "0 auto" }}>
				{(() => {
					const fromTeamId = location?.state?.fromTeamId;
					const fallbackSlug = meta?.team_name ? meta.team_name.toLowerCase().replace(/\s+/g, "_") : null;
					const backTo = fromTeamId ? `/f1/team/${fromTeamId}` : (fallbackSlug ? `/f1/team/${fallbackSlug}` : "/f1");
					return (
						<Link to={backTo} style={{ color: "#8ab4f8", textDecoration: "none" }}>← Back to Team</Link>
					);
				})()}

				<div style={{ marginTop: 12, border: "1px solid #2a2a2a", borderRadius: 12, overflow: "hidden", background: "#121212" }}>
					<div style={{ display: "flex", alignItems: "center", gap: 16, padding: 16, background: `linear-gradient(0deg, rgba(0,0,0,0.25), rgba(0,0,0,0.25)), #${meta.team_colour || "333"}` }}>
						{meta.headshot_url ? (
							<img src={meta.headshot_url} alt={meta.full_name} style={{ width: 88, height: 88, borderRadius: 44, objectFit: "cover", border: "2px solid rgba(255,255,255,0.3)" }} />
						) : (
							<div style={{ width: 88, height: 88, borderRadius: 44, background: "rgba(0,0,0,0.25)", display: "grid", placeItems: "center", color: "#ddd", fontWeight: 700 }}>
								{meta.name_acronym || "DR"}
							</div>
						)}
						<div style={{ color: "white", textShadow: "0 1px 2px rgba(0,0,0,0.3)" }}>
							<div style={{ fontSize: 13, opacity: 0.9 }}>{meta.team_name}</div>
							<div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
								<h1 style={{ margin: 0 }}>{meta.full_name}</h1>
								<span style={{ background: "rgba(255,255,255,0.15)", padding: "2px 6px", borderRadius: 6, fontWeight: 700 }}>#{meta.driver_number}</span>
								{standing?.position ? (
									<span style={{ marginLeft: "auto", background: "rgba(255,255,255,0.1)", padding: "2px 6px", borderRadius: 6 }}>Season standing: P{standing.position}</span>
								) : null}
							</div>
						</div>
					</div>

					<div style={{ padding: 16 }}>
						<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12 }}>
							<Stat label="Points" value={standing?.points ?? stats.points} />
							<Stat label="Wins" value={standing?.wins ?? stats.wins} />
							<Stat label="Podiums" value={stats.podiums} />
							<Stat label="Avg finish" value={stats.avgFinish ? stats.avgFinish.toFixed(1) : "—"} />
							<Stat label="Best finish" value={stats.bestFinish || "—"} />
							<Stat label="Avg qualifying" value={stats.avgQ ? stats.avgQ.toFixed(1) : "—"} />
							<Stat label="Race finishes" value={stats.finishes} />
							<Stat label="DNF/NC" value={stats.retirements} />
						</div>

						{/* Recent results */}
						<div style={{ marginTop: 16, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 12 }}>
							<RecentResults title="Recent race results" items={stats.recent} />
							<QualiMini title="Qualifying (latest)" items={[...qualis].sort((a,b)=>b.round-a.round).slice(0,5)} raceDates={raceDateByRound} />
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}

function Stat({ label, value, sub }) {
	return (
		<div style={{ border: "1px solid #2a2a2a", borderRadius: 12, padding: 12, background: "#151515" }}>
			<div style={{ fontSize: 12, opacity: 0.7 }}>{label}</div>
			<div style={{ fontSize: 24, fontWeight: 700 }}>{value}</div>
			{sub ? <div style={{ fontSize: 12, opacity: 0.6, marginTop: 2 }}>{sub}</div> : null}
		</div>
	);
}

function RecentResults({ title, items }) {
	return (
		<div style={{ border: "1px solid #2a2a2a", borderRadius: 12, padding: 12, background: "#151515" }}>
			<div style={{ fontWeight: 700, marginBottom: 8 }}>{title}</div>
			{items.length === 0 ? (
				<div style={{ opacity: 0.7 }}>—</div>
			) : (
						<div style={{ display: "grid", gap: 10 }}>
					{items.map((r, idx) => {
						const isNumeric = typeof r.position === "number";
						const posNum = isNumeric ? r.position : null;
						const posBg = isNumeric
							? posNum === 1
								? "#f6c542" 
								: posNum === 2
								? "#c0c7cf"
								: posNum === 3
								? "#cd7f32" 
								: "#3a3a3a"
							: "#7a2e2e"; // DNF
						const posFg = isNumeric && posNum <= 3 ? "#000" : "#fff";
						const dateStr = r.date ? new Date(r.date).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "";
						const points = Number(r.points || 0);
						const ptsBg = points > 0 ? "#2e5232" : "#2a2a2a";
						const ptsFg = points > 0 ? "#b9e0c0" : "#bbb";
									return (
										<div key={idx} style={{ display: "flex", gap: 10, padding: 10, border: "1px solid #2a2a2a", borderRadius: 10, background: "#141414" }}>
											<div style={{ width: 26, height: 26, borderRadius: 8, background: "#222", display: "grid", placeItems: "center", fontSize: 12, fontWeight: 700 }}>{r.round}</div>
											<div style={{ minWidth: 0, flex: 1, display: "grid", gap: 4 }}>
												<div style={{ display: "flex", gap: 8, alignItems: "center" }}>
													<div style={{ fontSize: 13, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{r.raceName}</div>
													<div style={{ display: "flex", gap: 6, marginLeft: "auto", alignItems: "center" }}>
														<span title={`${points} pts`} style={{ fontSize: 11, background: ptsBg, color: ptsFg, padding: "2px 6px", borderRadius: 8 }}>+{points}</span>
														<span title={isNumeric ? `Finish: P${posNum}` : String(r.position || "")}
															style={{ fontSize: 12, background: posBg, color: posFg, padding: "2px 8px", borderRadius: 10, minWidth: 36, textAlign: "center", fontWeight: 700 }}>
															{isNumeric ? `P${posNum}` : String(r.position || "")}
														</span>
													</div>
												</div>
															<div style={{ fontSize: 13, opacity: 0.7 }}>
													{r.circuit} · {r.country}{dateStr ? ` · ${dateStr}` : ""}
												</div>
											</div>
										</div>
									);
					})}
				</div>
			)}
		</div>
	);
}

function QualiMini({ title, items, raceDates }) {
	return (
		<div style={{ border: "1px solid #2a2a2a", borderRadius: 12, padding: 12, background: "#151515" }}>
			<div style={{ fontWeight: 700, marginBottom: 8 }}>{title}</div>
			{items.length === 0 ? (
				<div style={{ opacity: 0.7 }}>—</div>
			) : (
				<div style={{ display: "grid", gap: 10 }}>
					{items.map((q, idx) => {
						const qpos = q.qpos;
						const isNumeric = typeof qpos === "number";
						const posBg = isNumeric
							? qpos === 1
								? "#5ab55a"
								: qpos <= 3
								? "#2e7d32"
								: "#3a3a3a"
							: "#7a2e2e";
						const posFg = isNumeric && qpos <= 3 ? "#fff" : "#fff";
						// Ergast qualifying date sometimes doesn't work, calculate through = raceDate - 1 day
						let qualDateStr = "";
						try {
							const raceDateBase = raceDates?.get ? raceDates.get(q.round) : undefined;
							if (raceDateBase) {
								const d = new Date(raceDateBase);
								if (!isNaN(d.getTime())) {
									d.setDate(d.getDate() - 1);
									qualDateStr = d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
								}
							}
						} catch {}
						return (
							<div key={idx} style={{ display: "flex", gap: 10, padding: 10, border: "1px solid #2a2a2a", borderRadius: 10, background: "#141414" }}>
								<div style={{ width: 26, height: 26, borderRadius: 8, background: "#222", display: "grid", placeItems: "center", fontSize: 12, fontWeight: 700 }}>{q.round}</div>
								<div style={{ minWidth: 0, flex: 1, display: "grid", gap: 4 }}>
									<div style={{ display: "flex", gap: 8, alignItems: "center" }}>
										<div style={{ fontSize: 13, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{q.raceName}</div>
										<div style={{ display: "flex", gap: 6, marginLeft: "auto", alignItems: "center" }}>
											<span title={isNumeric ? `Qualifying: Q${qpos}` : String(qpos || "")}
												style={{ fontSize: 12, background: posBg, color: posFg, padding: "2px 8px", borderRadius: 10, minWidth: 36, textAlign: "center", fontWeight: 700 }}>
												{isNumeric ? `P${qpos}` : String(qpos || "")}
											</span>
										</div>
									</div>
														<div style={{ fontSize: 13, opacity: 0.7 }}>
															{q.circuit} · {q.country}{qualDateStr ? ` · ${qualDateStr}` : ""}
														</div>
								</div>
							</div>
						);
					})}
				</div>
			)}
		</div>
	);
}

