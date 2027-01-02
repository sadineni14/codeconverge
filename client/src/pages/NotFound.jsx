import { Link } from 'react-router-dom';
import { Compass, ArrowRight, Home } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="page-frame">
      <section className="dept-hero">
        <div>
          <p className="eyebrow">404 · Page not found</p>
          <h1>Let's get you back on track.</h1>
          <p>The page you requested may have moved or the address may be incorrect.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/" className="hero-primary"><Home size={18} aria-hidden="true"/> Back to home</Link>
            <Link to="/academics" className="hero-secondary">Explore academics <ArrowRight size={18} aria-hidden="true"/></Link>
          </div>
        </div>
        <div className="dept-hero-icon"><Compass size={64} strokeWidth={1.2} aria-hidden="true"/></div>
      </section>
    </div>
  );
}
