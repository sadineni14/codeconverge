import { Link } from 'react-router-dom';
import { departmentPages } from './departmentPages';
import { official } from './officialResources';
import { ArrowRight, Code2, Layers, Flame, Braces, Network, Sparkles, CalendarDays, ClipboardCheck, BookOpen, Bell, ArrowUpRight, GraduationCap } from 'lucide-react';

export default function Landing({ user }) {
  const portal = user ? '/dashboard' : '/auth';
  const resources = [
    { title: 'Academic resources', description: 'Explore courses and learning materials.', to: '/courses', Icon: Layers },
    { title: 'Department notices', description: 'Find announcements and academic updates.', to: '/notices', Icon: Flame },
    { title: 'Coding practice', description: 'Build problem-solving skills with curated DSA sheets.', to: '/sheets', Icon: Code2 },
  ];
  const essentials = [
    { title: 'Academic calendar', detail: 'Term dates & milestones', href: official.calendar, Icon: CalendarDays },
    { title: 'Examinations', detail: 'Exam & certificate services', href: official.exams, Icon: ClipboardCheck },
    { title: 'Regulations', detail: 'University academic rules', href: official.regulations, Icon: BookOpen },
    { title: 'Notifications', detail: 'Official university updates', href: official.notifications, Icon: Bell },
  ];
  return (
    <div className="page-frame space-y-10">
      <section className="home-hero">
        <div className="home-hero-content">
        <p className="hero-kicker">VFSTR · Department of CSBS &amp; IoT</p>
        <h1 className="home-title">Learn. Innovate. <span>Converge.</span></h1>
        <p className="home-intro">Computer Science and Business Systems &amp; Internet of Things — a digital home for academic resources, coding practice and career preparation.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/academics" className="hero-primary">Explore learning</Link>
          <Link to={portal} className="hero-secondary">CodeConverge <ArrowRight size={18}/></Link>
        </div>
        </div>
        <div className="hero-diagram" aria-hidden="true">
          <div className="diagram-orbit diagram-orbit-outer"></div>
          <div className="diagram-orbit diagram-orbit-inner"></div>
          <div className="diagram-core"><Braces size={57} strokeWidth={1.25}/></div>
          <div className="diagram-node diagram-node-csbs"><Code2 size={21}/><span>CSBS</span></div>
          <div className="diagram-node diagram-node-iot"><Network size={21}/><span>IoT</span></div>
          <div className="diagram-node diagram-node-build"><Sparkles size={18}/><span>BUILD</span></div>
          <span className="diagram-caption">COMPUTING · CONNECTIVITY · CREATION</span>
        </div>
      </section>
      <section className="essentials-section" aria-labelledby="essentials-heading">
        <div className="section-heading">
          <div><p className="eyebrow">Student essentials</p><h2 id="essentials-heading">Official resources, one click away.</h2></div>
          <a className="section-source" href={official.university} target="_blank" rel="noopener noreferrer">VFSTR website <ArrowUpRight size={15} aria-hidden="true"/></a>
        </div>
        <div className="essentials-grid">
          {essentials.map(({title,detail,href,Icon}) => <a className="essential-card" key={href} href={href} target="_blank" rel="noopener noreferrer">
            <span className="essential-icon"><Icon size={22} aria-hidden="true"/></span>
            <span className="essential-copy"><strong>{title}</strong><small>{detail}</small></span>
            <ArrowUpRight className="essential-arrow" size={17} aria-hidden="true"/>
          </a>)}
        </div>
        <p className="source-note">These links open university-published information in a new tab.</p>
      </section>
      <section aria-labelledby="programme-heading">
        <p className="eyebrow">Academic programmes</p>
        <h2 id="programme-heading" className="text-2xl font-semibold tracking-tight mt-2">Two pathways. A shared foundation.</h2>
        <div className="programme-grid">
          <article className="programme-card"><span className="programme-icon"><Code2 size={28} aria-hidden="true"/></span><p className="programme-tag">B.Tech · CSBS</p><h3>Computer Science &amp; Business Systems</h3><p>Connect software development and data-driven computing with real business problems.</p><div className="programme-tags"><span>Software</span><span>Data</span><span>Business systems</span></div></article>
          <article className="programme-card programme-iot"><span className="programme-icon"><Network size={28} aria-hidden="true"/></span><p className="programme-tag">B.Tech · CSE (IoT)</p><h3>Internet of Things</h3><p>Explore how devices, sensors, software and networks work together in connected systems.</p><div className="programme-tags"><span>Embedded systems</span><span>Networks</span><span>Sensors</span></div></article>
        </div>
        <Link className="dept-text-link" to="/academics"><GraduationCap size={19} aria-hidden="true"/> Explore academics and official curriculum <ArrowRight size={17} aria-hidden="true"/></Link>
      </section>
      <section aria-label="Explore the department">
        <div className="eyebrow">Explore the department</div>
        <h2 className="text-2xl font-semibold tracking-tight mt-2">Discover what we do</h2>
        <div className="home-department-grid">
          {departmentPages.map(page => <Link key={page.path} to={page.path} className="home-department-link"><span className="department-tile-icon"><page.icon size={22} aria-hidden="true"/></span><span className="department-tile-label">{page.title}</span><ArrowRight size={15} aria-hidden="true"/></Link>)}
        </div>
      </section>
      <section>
        <h2 className="text-2xl font-semibold tracking-tight">Department resources</h2>
        <p className="mt-2 text-slate-600 dark:text-slate-400">Your academic and technical learning in one place. Sign in to access student resources.</p>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {resources.map(({title,description,to,Icon}) => <Link key={to} to={to} className="glass-panel resource-card p-6">
            <span className="resource-icon"><Icon size={26}/></span>
            <h3 className="mt-5 font-semibold text-lg">{title}</h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{description}</p>
            <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 dark:text-indigo-400">Explore <ArrowRight size={16}/></span>
          </Link>)}
        </div>
      </section>
      <section className="glass-panel home-portal-strip p-7 md:p-10 flex flex-wrap items-center justify-between gap-6">
        <div><p className="text-xs font-semibold tracking-widest uppercase text-indigo-600 dark:text-indigo-400">Student coding platform</p><h2 className="mt-2 text-3xl font-semibold">CodeConverge</h2><p className="mt-3 text-slate-600 dark:text-slate-400">DSA sheets, LeetCode sync, daily streaks and cohort leaderboards.</p></div>
        <Link to={portal} className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 text-white px-5 py-3 font-semibold">Open coding portal <ArrowRight size={18}/></Link>
      </section>
    </div>
  );
}
