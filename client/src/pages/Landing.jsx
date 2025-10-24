/**
 * Landing
 * 
 */
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import React from 'react'
import {useState, useEffect} from 'react'

export default function Landing() {
  const { user, prefTeam } = useAuth()
  const [search, setSearch] = useState('')
  const [articles, setArticles] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchNews() {
      try {
        const res = await fetch('/api/news')
        const data = await res.json()
        setArticles(data.articles || [])
      } catch (err) {
        console.error("Error fetching news: ", err)
      } finally {
        setLoading(false)
      }
    }
    fetchNews();
  }, []);

  const filteredArticles = articles.filter((a) =>
    a.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex flex-col items-center min-h-screen">
      <header>
        <h1 className="!text-6xl font-bold pt-2">StatNerds</h1>
        <p>Your personalised sports stats, all in one place.</p>
        <div style={{ marginTop: '1rem' }}>
          <input
            type="text"
            placeholder="Search news..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="rounded-lg px-3 py-1 focus:outline-none focus:ring-2"
          />
        </div>
        <section>
          {user ? (
            <>
              <p>Welcome back! Go to <Link to="/HomePage">Home</Link> to see your personalised feed.</p>
              <div className="flex gap-4 justify-center">
                {prefTeam && (
                  <Link to={`/team/${encodeURIComponent(prefTeam)}`}><button>View my teams</button></Link>
                )}
                <Link to="/pick-team"><button>Manage favourites</button></Link>
              </div>
            </>
          ) : (
            <>
              <p>Sign in to customise your sports dashboard.</p>
              <div style={{ display: 'flex', gap: 8 }}>
                <Link to="/login"><button>Sign in</button></Link>
                <Link to="/signup"><button>Sign up</button></Link>
              </div>
            </>
          )}
        </section>
      </header>


      <main className="w-full max-w-4xl flex flex-col items-center gap-6 mt-6 px-4 overflow-y-auto pb-10">
        {loading ? (
          <p className="mt-10">Loading News...</p>
        ) : filteredArticles.length > 0 ? (
          filteredArticles.map((article, index) => (
            <a
              key={index}
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full shadow-lg rounded-2xl overflow-hidden hover:shadow-2xl transition-all duration-200 border border-white"
            >
              {article.image && (
                <img
                  src={article.image}
                  alt={article.title}
                  className="w-full h-80 object-cover"
                />
              )}
              <div className="p-5">
                <h2 className="text-xl text-white font-semibold mb-1">{article.title}</h2>
                <p className="mb-3 text-sm line-clamp-3">{article.description}</p>
                <div className="flex justify-between text-xs">
                  <span>{article.source}</span>
                  <span>{new Date(article.publishedAt).toLocaleDateString()}</span>
                </div>
              </div>
            </a>
          ))
        ) : (
          <p className="mt-10">No articles found.</p>
        )}
      </main>
    </div>
  )
}
