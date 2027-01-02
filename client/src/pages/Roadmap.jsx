import PageHeader from '../components/PageHeader';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Compass, ArrowRight, CheckCircle2 } from 'lucide-react';
import api from '../api';

const STAGE_ORDER = [
  { stage: 'Stage 1 · Foundations', topics: ['Arrays', 'Two Pointers', 'Binary Search', 'Strings', 'Matrix', 'Bit Manipulation'] },
  { stage: 'Stage 2 · Core Patterns', topics: ['Sliding Window', 'Stacks', 'Linked Lists', 'Intervals'] },
  { stage: 'Stage 3 · Non-Linear DSA', topics: ['Trees', 'Tries', 'Heaps', 'Graphs'] },
  { stage: 'Stage 4 · Placement Mastery', topics: ['Greedy', 'Backtracking', 'Dynamic Programming'] },
];

export default function Roadmap({ user }) {
  const [problems, setProblems] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/api/problems')
      .then(({ data }) => setProblems(Array.isArray(data) ? data : data?.problems || []))
      .catch((err) => setError(err.response?.data?.error || 'Failed to load roadmap patterns.'))
      .finally(() => setLoading(false));
  }, [user]);

  const topicStats = useMemo(() => {
    const map = new Map();
    for (const p of problems) {
      const entry = map.get(p.topic) || { topic: p.topic, total: 0, solved: 0 };
      entry.total += 1;
      if (p.solved || p.status === 'solved') entry.solved += 1;
      map.set(p.topic, entry);
    }
    return map;
  }, [problems]);

  const groupedStages = useMemo(() => {
    const used = new Set();
    const sections = STAGE_ORDER.map((s) => {
      const cards = s.topics
        .filter((t) => topicStats.has(t))
        .map((t) => {
          used.add(t);
          return topicStats.get(t);
        });
      return { stage: s.stage, cards };
    }).filter((s) => s.cards.length > 0);

    const remaining = Array.from(topicStats.values()).filter((t) => !used.has(t.topic));
    if (remaining.length > 0) {
      sections.push({ stage: 'Additional Patterns', cards: remaining });
    }
    return sections;
  }, [topicStats]);

  const totalSolved = problems.filter((p) => p.solved || p.status === 'solved').length;

  return (
    <div className="workspace-content space-y-8">
      <PageHeader icon={Compass} badge="Practice pathway" title="DSA Pattern Roadmap" subtitle={`${totalSolved} / ${problems.length} solved · Select a pattern to practice.`} action={<Link to="/problems" className="solid-link">All problems <ArrowRight size={16}/></Link>} />
      {error && <p className="text-sm text-rose-500">{error}</p>}

      {loading && <div className="glass-panel p-6" role="status">Loading practice patterns…</div>}
      {!loading && !error && groupedStages.length === 0 && <div className="glass-panel p-6">Roadmap patterns will appear as problems become available.</div>}
      <div className="space-y-8">
        {groupedStages.map((section) => (
          <section key={section.stage} className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
              {section.stage}
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {section.cards.map((t) => {
                const pct = t.total ? Math.round((t.solved / t.total) * 100) : 0;
                const done = t.total > 0 && t.solved === t.total;
                return (
                  <Link
                    key={t.topic}
                    to={`/problems?topic=${encodeURIComponent(t.topic)}`}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-indigo-500 transition space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-base flex items-center gap-2">
                        {done && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                        {t.topic}
                      </span>
                      <span className="text-xs font-semibold text-slate-500">
                        {t.solved}/{t.total}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full transition-all ${done ? 'bg-emerald-500' : 'bg-indigo-600'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="text-xs text-indigo-500 font-medium">Open {t.topic} problems →</p>
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
