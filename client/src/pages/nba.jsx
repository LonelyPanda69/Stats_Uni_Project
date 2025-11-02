import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import SegmentedToggle from "../components/SegmentedToggle.jsx";

const todayISO = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

function Panel({ title, children }) {
  return (
    <section
      style={{
        border: "1px solid #2a2a2a",
        borderRadius: 12,
        padding: 16,
        background: "#151515",
      }}
    >
      <h3 style={{ marginTop: 0 }}>{title}</h3>
      {children}
    </section>
  );
}

function GameRow({ g }) {
  const hasScore = g.away.score != null && g.home.score != null;
  const score = hasScore ? `${g.away.score}–${g.home.score}` : g.status;
  return (
    <Link to={`/nba/${g.home.id}`} style={{ textDecoration: "none", color: "inherit" }}>
      <div
        style={{
          border: "1px solid #2a2a2a",
          borderRadius: 10,
          padding: 10,
          background: "#141414",
          display: "flex",
          alignItems: "center",
          gap: 8,
          cursor: "pointer",
          transition: "background 120ms ease",
        }}
        onMouseEnter={(e) => (e.currentTarget.style.background = "#1b1b1b")}
        onMouseLeave={(e) => (e.currentTarget.style.background = "#141414")}
      >
        <span style={{ fontSize: 12, opacity: 0.7, minWidth: 72 }}>
          {new Date(g.date).toLocaleDateString()}
        </span>
        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          {g.away.logo ? <img src={g.away.logo} alt="" width={18} height={18} /> : null}
          <span style={{ fontSize: 13 }}>{g.away.code || g.away.name}</span>
          <span style={{ opacity: 0.6 }}>@</span>
          {g.home.logo ? <img src={g.home.logo} alt="" width={18} height={18} /> : null}
          <span style={{ fontSize: 13 }}>{g.home.code || g.home.name}</span>
        </div>
        <div style={{ marginLeft: "auto" }}>
          <strong>{score}</strong>
        </div>
      </div>
    </Link>
  );
}

function LadderRow({ idx, team }) {
  return (
    <Link to={`/nba/${team.id}`} style={{ textDecoration: "none", color: "inherit" }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "8px 10px",
          borderBottom: "1px solid #222",
          transition: "background 120ms ease",
          cursor: "pointer",
        }}
        onMouseEnter={(e) => (e.currentTarget.style.background = "#1b1b1b")}
        onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
      >
        <div
          style={{
            width: 22,
            height: 22,
            borderRadius: 6,
            background: "#222",
            display: "grid",
            placeItems: "center",
            fontSize: 12,
          }}
        >
          {idx}
        </div>
        {team.logo ? (
          <img
            src={team.logo}
            alt=""
            width={22}
            height={22}
            style={{ objectFit: "contain" }}
          />
        ) : (
          <div
            style={{
              width: 22,
              height: 22,
              borderRadius: 4,
              background: "#222",
            }}
          />
        )}
        <div style={{ overflow: "hidden", flex: 1 }}>
          <strong style={{ fontSize: 14 }}>{team.name}</strong>
          <div style={{ fontSize: 12, opacity: 0.7 }}>{team.city}</div>
        </div>
      </div>
    </Link>
  );
}

// News Card Component (adapted to work with your news API format)
function NewsCard({ article }) {
  const timeAgo = (date) => {
    const seconds = Math.floor((new Date() - new Date(date)) / 1000);
    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + " years ago";
    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + " months ago";
    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + " days ago";
    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + " hours ago";
    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + " minutes ago";
    return Math.floor(seconds) + " seconds ago";
  };

  return (
    <a 
      href={article.url} 
      target="_blank" 
      rel="noopener noreferrer"
      style={{ 
        textDecoration: "none", 
        color: "inherit",
        display: "block"
      }}
    >
      <div
        style={{
          border: "1px solid #2a2a2a",
          borderRadius: 10,
          overflow: "hidden",
          background: "#141414",
          cursor: "pointer",
          transition: "all 120ms ease",
          marginBottom: 16
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = "#1b1b1b";
          e.currentTarget.style.borderColor = "#3a3a3a";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = "#141414";
          e.currentTarget.style.borderColor = "#2a2a2a";
        }}
      >
        {/* Image - using 'image' field from your API */}
        {article.image && (
          <div
            style={{
              width: "100%",
              height: 200,
              backgroundImage: `url(${article.image})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
          />
        )}

        {/* Content */}
        <div style={{ padding: 16 }}>
          {/* Source and time - using 'source' field from your API */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 8,
              fontSize: 12,
              opacity: 0.7,
            }}
          >
            <span style={{ fontWeight: 600 }}>{article.source || "Unknown"}</span>
            <span>{timeAgo(article.publishedAt)}</span>
          </div>

          {/* Title */}
          <h4
            style={{
              margin: "0 0 8px 0",
              fontSize: 16,
              fontWeight: 600,
              lineHeight: 1.4,
            }}
          >
            {article.title}
          </h4>

          {/* Description */}
          {article.description && (
            <p
              style={{
                margin: 0,
                fontSize: 14,
                opacity: 0.8,
                lineHeight: 1.5,
                display: "-webkit-box",
                WebkitLineClamp: 2,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
              }}
            >
              {article.description}
            </p>
          )}
        </div>
      </div>
    </a>
  );
}

export default function NBA() {
  const [tab, setTab] = useState("home");
  const [games, setGames] = useState([]);
  const [teams, setTeams] = useState([]);
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newsLoading, setNewsLoading] = useState(true);
  const [err, setErr] = useState("");

  const date = todayISO();

  // Fetch NBA games and teams
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setLoading(true);
        setErr("");
        
        console.log('Fetching NBA data for date:', date);
        
        const [gRes, tRes] = await Promise.all([
          fetch(`/api/nba/games?date=${date}&league=standard`),
          fetch(`/api/nba/teams`),
        ]);

        if (!gRes.ok) {
          const errorText = await gRes.text();
          console.error('Games API error:', gRes.status, errorText);
          throw new Error(`Games API returned ${gRes.status}`);
        }
        
        if (!tRes.ok) {
          const errorText = await tRes.text();
          console.error('Teams API error:', tRes.status, errorText);
          throw new Error(`Teams API returned ${tRes.status}`);
        }

        const gJson = await gRes.json();
        const tJson = await tRes.json();

        if (!alive) return;

        const gamesParsed = (gJson.response || []).map((g) => ({
          id: g.id,
          date: g.date?.start,
          status: g.status?.long || g.status?.short || "Scheduled",
          home: {
            id: g.teams?.home?.id,
            name: g.teams?.home?.name,
            code: g.teams?.home?.code,
            logo: g.teams?.home?.logo,
            score: g.scores?.home?.points,
          },
          away: {
            id: g.teams?.away?.id,
            name: g.teams?.away?.name,
            code: g.teams?.away?.code,
            logo: g.teams?.away?.logo,
            score: g.scores?.away?.points,
          },
        }));

        // Filter to NBA teams only 
        const nbaTeams = (tJson?.teams || []).filter(team => 
          team.conference && team.conference !== ""
        );
        
        console.log(`Filtered to ${nbaTeams.length} NBA teams`);

        const shuffled = [...nbaTeams].sort(() => Math.random() - 0.5);

        setGames(gamesParsed);
        setTeams(shuffled);
        
        console.log('Loaded games:', gamesParsed.length);
        console.log('Loaded NBA teams:', shuffled.length);
      } catch (e) {
        console.error('NBA data loading error:', e);
        if (alive) setErr(e.message || "Failed to load NBA data");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [date]);

  // Fetch news using YOUR existing news API
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setNewsLoading(true);
        console.log('Fetching sports news...');
        
        // Using your existing /api/news endpoint
        const res = await fetch('/api/news');
        
        if (!res.ok) {
          console.error('News API error:', res.status);
          throw new Error(`News API returned ${res.status}`);
        }

        const data = await res.json();
        console.log('News response:', data);

        if (!alive) return;

        // Your API returns { articles: [...] }
        const articles = data.articles || [];
        
        // Filter for NBA/basketball related news
        const nbaNews = articles.filter(article => {
          const text = `${article.title} ${article.description}`.toLowerCase();
          return text.includes('nba') || 
                 text.includes('basketball') || 
                 text.includes('lakers') || 
                 text.includes('celtics') ||
                 text.includes('warriors') ||
                 text.includes('lebron') ||
                 text.includes('curry');
        });

        const newsToShow = nbaNews.length > 0 ? nbaNews.slice(0, 5) : articles.slice(0, 5);
        
        setNews(newsToShow);
        console.log('Loaded news articles:', newsToShow.length);
      } catch (e) {
        console.error('News loading error:', e);
      } finally {
        if (alive) setNewsLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  if (loading) {
    return (
      <div style={{ padding: 24, textAlign: "center" }}>
        <div>Loading NBA data...</div>
        <div style={{ fontSize: 12, opacity: 0.6, marginTop: 8 }}>
          Fetching teams and games from API
        </div>
      </div>
    );
  }

  if (err) {
    return (
      <div style={{ padding: 24 }}>
        <div style={{ color: "tomato", marginBottom: 16 }}>
          <strong>Error:</strong> {err}
        </div>
        <div style={{ fontSize: 14, opacity: 0.7 }}>
          <p>Possible issues:</p>
          <ul>
            <li>Backend server not running (check port 5000)</li>
            <li>API key expired or rate limited</li>
            <li>Network connection issues</li>
          </ul>
          <button 
            onClick={() => window.location.reload()} 
            style={{
              padding: "8px 16px",
              background: "#333",
              border: "1px solid #555",
              borderRadius: 6,
              color: "#fff",
              cursor: "pointer",
            }}
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const totalGames = games.length;
  const totalPoints = games.reduce(
    (sum, g) => sum + (g.home.score || 0) + (g.away.score || 0),
    0
  );
  const avgPoints = totalGames > 0 ? (totalPoints / totalGames).toFixed(1) : 0;

  return (
    <div style={{ padding: 24 }}>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          marginBottom: 24,
        }}
      >
        <h1
          style={{
            margin: 0,
            fontSize: 36,
            letterSpacing: 1,
            textTransform: "uppercase",
          }}
        >
          NBA
        </h1>

        <div style={{ marginTop: 8 }}>
          <SegmentedToggle
            value={tab}
            onChange={setTab}
            options={[
              { label: "Home", value: "home" },
              { label: "Stats", value: "stats" },
            ]}
          />
        </div>

        <div style={{ marginTop: 6, fontSize: 14, opacity: 0.7 }}>
          Season {new Date().getFullYear()}
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "300px 1fr 320px",
          gap: 16,
        }}
      >
        {/* Left side - Recent games */}
        <div>
          <Panel title="Recent">
            {games.length === 0 && (
              <div style={{ opacity: 0.7 }}>
                No games scheduled for {new Date(date).toLocaleDateString()}
              </div>
            )}
            <div style={{ display: "grid", gap: 10 }}>
              {games.map((g) => (
                <GameRow key={g.id} g={g} />
              ))}
            </div>
          </Panel>
        </div>

        {/* Center - News feed or stats */}
        <div>
          {tab === "home" ? (
            <Panel title="NBA News & Highlights">
              {newsLoading ? (
                <div style={{ padding: 20, textAlign: "center", opacity: 0.7 }}>
                  Loading news...
                </div>
              ) : news.length === 0 ? (
                <div
                  style={{
                    height: 220,
                    display: "grid",
                    placeItems: "center",
                    border: "1px dashed #333",
                    borderRadius: 10,
                    color: "#999",
                  }}
                >
                  No news available at the moment
                </div>
              ) : (
                <div style={{paddingRight: 4 }}>
                  {news.map((article, idx) => (
                    <NewsCard key={idx} article={article} />
                  ))}
                </div>
              )}
            </Panel>
          ) : (
            <Panel title="Today's Summary Stats">
              <div style={{ fontSize: 15, lineHeight: 1.8 }}>
                <div>
                  🕹️ Total Games: <strong>{totalGames}</strong>
                </div>
                <div>
                  🏀 Total Combined Points: <strong>{totalPoints}</strong>
                </div>
                <div>
                  📊 Average Points per Game: <strong>{avgPoints}</strong>
                </div>
              </div>
              {totalGames === 0 && (
                <div style={{ opacity: 0.6, marginTop: 12 }}>
                  No games found for today — check back later!
                </div>
              )}
            </Panel>
          )}
        </div>

        {/* Right side - Teams */}
        <div>
          <Panel title="Teams">
            {teams.length === 0 ? (
              <div style={{ opacity: 0.7 }}>No teams loaded</div>
            ) : (
              <div style={{paddingRight: 4 }}>
                <div style={{ marginBottom: 8, fontSize: 12, opacity: 0.7 }}>
                  {teams.length} NBA Teams
                </div>
                {teams.map((t, i) => (
                  <LadderRow
                    key={t.id}
                    idx={i + 1}
                    team={{
                      id: t.id,
                      name: t.name,
                      logo: t.logo,
                      city: t.city,
                    }}
                  />
                ))}
              </div>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}