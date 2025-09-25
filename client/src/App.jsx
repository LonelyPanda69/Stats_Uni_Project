import { useState } from 'react'
import './App.css'

function App() {
  return (
    <div className="app">
      <header className="header">
        <h1>Stat Nerds</h1>
        <p>Your personalised sports stats, all in one place.</p>
      </header>

      <main className="main">
        <section className="intro">
          <h2>Welcome!</h2>
          <p>
            Sign in to follow your favourite teams, view live stats, and customise your dashboard.
          </p>
          <button>Sign In</button>
        </section>
      </main>
    </div>
  )
}

export default App
