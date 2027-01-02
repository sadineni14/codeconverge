import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import FacultyDirectory from './FacultyDirectory';

export default function Department({ page }) {
  const Icon = page.icon;
  return (
    <div className="dept-page page-frame">
      <div className="breadcrumbs"><Link to="/">Home</Link><span aria-hidden="true">/</span><span>{page.title}</span></div>
      <section className="dept-hero">
        <div>
          <div className="eyebrow">CSBS &amp; IoT / {page.group}</div>
          <h1>{page.heading}</h1>
          <p>{page.description}</p>
        </div>
        <div className="dept-hero-icon"><Icon size={64} strokeWidth={1.2} aria-hidden="true"/></div>
      </section>
      {page.path === '/faculty' ? <FacultyDirectory/> : <section className="dept-grid" aria-label={page.title}>
        {page.cards.map((card, index) => <article key={card.title} className={'dept-card' + (card.pending ? ' dept-card-pending' : '')}>
          <span className="card-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
          {card.pending && <span className="content-status">Awaiting verified content</span>}
          <h2>{card.title}</h2>
          <p>{card.body}</p>
          {card.link && <Link className="dept-text-link" to={card.link}>{card.label}<ArrowRight size={17}/></Link>}
          {card.href && <a className="dept-text-link" href={card.href} rel="noopener noreferrer" target="_blank">{card.label}<ArrowUpRight size={17} aria-hidden="true"/></a>}
        </article>)}
      </section>}
      <section className="dept-next"><div><span className="eyebrow">Continue exploring</span><h2>One department. Many ways to learn.</h2></div><Link className="outline-link" to="/about">About the department <ArrowRight size={16}/></Link><Link className="solid-link" to="/auth">Student portal <ArrowRight size={16}/></Link></section>
    </div>
  );
}
