import { Link } from 'react-router-dom'
export default function NotFound() {
  return (
    <section>
      <h1>404</h1>
      <p>Not found. Go <Link to="/">home</Link>.</p>
    </section>
  )
}
