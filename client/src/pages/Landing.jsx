import { Link } from 'react-router-dom';
import { departmentPages } from './departmentPages';
import { ArrowRight, Code2, Layers, Flame } from 'lucide-react';

export default function Landing({ user }) {
  const portal = user ? '/dashboard' : '/auth';
  const resources = [
    { title: 'Academic resources', description: 'Explore courses and learning materials.', to: '/courses', Icon: Layers },
    { title: 'Department notices', description: 'Find announcements and academic updates.', to: '/notices', Icon: Flame },
    { title: 'Coding practice', description: 'Build problem-solving skills with curated DSA sheets.', to: '/sheets', Icon: Code2 },
  ];
  return (
    <div className="page-frame space-y-10">
      <section className="rounded-2xl bg-[#14243c] text-white px-7 py-12 md:p-16">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#e4bc75]">VFSTR · Department of CSBS &amp; IoT</p>
        <h1 className="mt-5 max-w-4xl text-4xl md:text-6xl font-semibold tracking-tight leading-tight">Learn. Innovate. Converge.</h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate-300">Computer Science and Business Systems &amp; Internet of Things — a digital home for academic resources, coding practice and career preparation.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/courses" className="rounded-lg bg-white text-[#14243c] px-5 py-3 font-semibold">Explore learning</Link>
          <Link to={portal} className="rounded-lg border border-slate-400 px-5 py-3 font-medium inline-flex items-center gap-2">CodeConverge <ArrowRight size={18}/></Link>
        </div>
      </section>
      <section aria-label="Explore the department">
        <div className="eyebrow">Explore the department</div>
        <h2 className="text-2xl font-semibold tracking-tight mt-2">Discover what we do</h2>
        <div className="home-department-grid">
          {departmentPages.map(page => <Link key={page.path} to={page.path} className="home-department-link"><page.icon size={23} aria-hidden="true"/><span>{page.title}</span><ArrowRight size={15} aria-hidden="true"/></Link>)}
        </div>
      </section>
      <section>
        <h2 className="text-2xl font-semibold tracking-tight">Department resources</h2>
        <p className="mt-2 text-slate-600 dark:text-slate-400">Your academic and technical learning in one place. Sign in to access student resources.</p>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {resources.map(({title,description,to,Icon}) => <Link key={to} to={to} className="glass-panel p-6 hover:border-indigo-400 transition-colors">
            <Icon className="text-indigo-600 dark:text-indigo-400" size={26}/>
            <h3 className="mt-5 font-semibold text-lg">{title}</h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{description}</p>
            <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 dark:text-indigo-400">Explore <ArrowRight size={16}/></span>
          </Link>)}
        </div>
      </section>
      <section className="glass-panel p-7 md:p-10 flex flex-wrap items-center justify-between gap-6">
        <div><p className="text-xs font-semibold tracking-widest uppercase text-indigo-600 dark:text-indigo-400">Student coding platform</p><h2 className="mt-2 text-3xl font-semibold">CodeConverge</h2><p className="mt-3 text-slate-600 dark:text-slate-400">DSA sheets, LeetCode sync, daily streaks and cohort leaderboards.</p></div>
        <Link to={portal} className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 text-white px-5 py-3 font-semibold">Open coding portal <ArrowRight size={18}/></Link>
      </section>
    </div>
  );
}
