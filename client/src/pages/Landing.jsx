/**
 * Landing
 */

import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import React, { useState, useEffect, useMemo, useRef } from "react";
import { getApiUrl } from "../lib/api.js";

function SectionTitle({ children }) {
  return <h2 className="text-lg font-bold mb-2">{children}</h2>;
}

function CardShell({ children, pad = true, className = "" }) {
  return (
    <div
      className={`rounded-2xl ${pad ? "p-4" : ""} ${className}`}
      style={{ background: "var(--panel)", border: "1px solid var(--line)" }}
    >
      {children}
    </div>
  );
}

function PlaceholderRow({ height = 64, lines = 2 }) {
  return (
    <div className="mb-3">
      <div
        className="rounded-2xl overflow-hidden"
        style={{ background: "var(--panel)", border: "1px solid var(--line)" }}
      >
        <div className="flex items-center gap-3 p-3" style={{ height }}>
          <div
            className="w-10 h-10 rounded-md"
            style={{ background: "var(--card)" }}
          />
          <div className="flex-1">
            {Array.from({ length: lines }).map((_, i) => (
              <div
                key={i}
                className="h-3 mb-2 rounded"
                style={{ background: "var(--card)" }}
              />
            ))}
          </div>
          <div
            className="w-12 h-6 rounded"
            style={{ background: "var(--card)" }}
          />
        </div>
      </div>
    </div>
  );
}

export default function Landing() {
  const { user, prefTeam } = useAuth();
  const [search, setSearch] = useState("");
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);

  // --- NEW: keep logo width ≤ header text width
  const titleRef = useRef(null);
  const [logoMaxPx, setLogoMaxPx] = useState(0);

  useEffect(() => {
    function update() {
      if (titleRef.current) {
        setLogoMaxPx(titleRef.current.offsetWidth || 0);
      }
    }
    update();

    // Track changes to the title width
    let ro;
    if ("ResizeObserver" in window && titleRef.current) {
      ro = new ResizeObserver(update);
      ro.observe(titleRef.current);
    }
    window.addEventListener("resize", update);

    return () => {
      window.removeEventListener("resize", update);
      if (ro && titleRef.current) ro.disconnect();
    };
  }, []);

  useEffect(() => {
    async function fetchNews() {
      try {
        const res = await fetch(getApiUrl("/api/news"));
        const data = await res.json();
        setArticles(data.articles || []);
      } catch (err) {
        console.error("Error fetching news: ", err);
      } finally {
        setLoading(false);
      }
    }
    fetchNews();
  }, []);

  const filteredArticles = useMemo(() => {
    if (!search) return articles;
    return articles.filter((a) =>
      a.title?.toLowerCase().includes(search.toLowerCase())
    );
  }, [articles, search]);

  return (
    <div className="min-h-screen w-full">
      {/* Full-width header */}
      <header className="w-full pt-6 pb-3">
        <header className="w-full pt-6 pb-3">
          <CardShell className="mx-0">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              {/* left block: logo + text */}
              <div className="flex items-start gap-4">
                <img
                  src="StatnerdsLogo.png"
                  alt="StatNerds"
                  className="block flex-shrink-0"
                  style={{
                    width: "auto", // smaller logo (tweak if needed)
                    maxWidth: "100px",
                    height: "auto",
                    objectFit: "contain",
                  }}
                />

                <div>
                  <div className="text-sm" style={{ color: "var(--muted)" }}>
                    {new Date().toLocaleDateString(undefined, {
                      weekday: "long",
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </div>
                  <h1 className="text-2xl font-extrabold">Today in Sports</h1>
                  <p className="text-sm" style={{ color: "var(--muted)" }}>
                    Mixed results on the left · Headlines in the middle · Top
                    performers on the right.
                  </p>
                </div>
              </div>

              {/* right block: auth buttons */}
              <div className="flex items-center gap-2">
                {user ? (
                  <>
                    {prefTeam && (
                      <Link to={`/team/${encodeURIComponent(prefTeam)}`}>
                        <button>My Teams</button>
                      </Link>
                    )}
                    <Link to="/HomePage">
                      <button>Go to Dashboard</button>
                    </Link>
                  </>
                ) : (
                  <>
                    <Link to="/login">
                      <button>Sign in</button>
                    </Link>
                    <Link to="/signup">
                      <button>Sign up</button>
                    </Link>
                  </>
                )}
              </div>
            </div>
          </CardShell>
        </header>
      </header>

      {/* Full-width 12-col grid */}
      <div className="w-full grid grid-cols-12 gap-6">
        {/* Left rail: Recent Results */}
        <aside className="col-span-12 md:col-span-4 lg:col-span-3 px-3 md:px-4">
          <SectionTitle>Recent Results</SectionTitle>
          <PlaceholderRow />
          <PlaceholderRow />
          <PlaceholderRow />
          <PlaceholderRow />
          <div className="text-xs mt-1" style={{ color: "var(--muted)" }}>
            Wire this to your NFL recent round first, then merge AFL/NBA/F1 by
            date.
          </div>
        </aside>

        {/* Middle: Latest News */}
        <main className="col-span-12 md:col-span-8 lg:col-span-6 px-3 md:px-4">
          <SectionTitle>Latest News</SectionTitle>

          <div className="flex flex-col gap-6">
            {loading ? (
              <>
                <div
                  className="w-full h-64 rounded-2xl"
                  style={{
                    background: "var(--panel)",
                    border: "1px solid var(--line)",
                  }}
                />
                <div
                  className="w-full h-64 rounded-2xl"
                  style={{
                    background: "var(--panel)",
                    border: "1px solid var(--line)",
                  }}
                />
                <div
                  className="w-full h-64 rounded-2xl"
                  style={{
                    background: "var(--panel)",
                    border: "1px solid var(--line)",
                  }}
                />
              </>
            ) : filteredArticles.length > 0 ? (
              filteredArticles.map((article, index) => (
                <a
                  key={index}
                  href={article.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full shadow-lg rounded-2xl overflow-hidden hover:shadow-2xl transition-all duration-200"
                  style={{
                    border: "1px solid var(--line)",
                    background: "var(--card)",
                  }}
                >
                  {article.image && (
                    <img
                      src={article.image}
                      alt={article.title}
                      className="w-full h-80 object-cover"
                    />
                  )}
                  <div className="p-5">
                    <h2 className="text-xl font-semibold mb-1">
                      {article.title}
                    </h2>
                    {article.description && (
                      <p
                        className="mb-3 text-sm"
                        style={{ color: "var(--muted)" }}
                      >
                        {article.description}
                      </p>
                    )}
                    <div
                      className="flex justify-between text-xs"
                      style={{ color: "var(--muted)" }}
                    >
                      <span>{article.source}</span>
                      <span>
                        {article.publishedAt
                          ? new Date(article.publishedAt).toLocaleDateString()
                          : ""}
                      </span>
                    </div>
                  </div>
                </a>
              ))
            ) : (
              <p className="mt-2 text-sm" style={{ color: "var(--muted)" }}>
                No articles found.
              </p>
            )}
          </div>
        </main>

        {/* Right rail: Top Performers */}
        <aside className="col-span-12 lg:col-span-3 px-3 md:px-4">
          <SectionTitle>Top Performers</SectionTitle>
          <PlaceholderRow height={72} />
          <PlaceholderRow height={72} />
          <PlaceholderRow height={72} />
          <PlaceholderRow height={72} />
          <div className="text-xs mt-1" style={{ color: "var(--muted)" }}>
            Later plug in leaders (e.g., NFL Passing/Rushing, NBA PPG/AST, AFL
            Disposals/Goals, F1 WDC).
          </div>
        </aside>
      </div>
      <div className="h-10" />
    </div>
  );
}
