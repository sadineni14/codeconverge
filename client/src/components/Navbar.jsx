import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Code2, Sun, Moon, LogOut, Menu, X } from 'lucide-react';

export default function Navbar({ user, onLogout, dark, onToggleDark }) {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  const isAdmin = user?.role === 'admin' || user?.email === 'vucsbsiot@gmail.com';
  const homePath = isAdmin ? '/admin' : user ? '/dashboard' : '/';

  const linkClass = (path) =>
    `px-3 py-1.5 rounded-lg text-sm font-medium transition ${
      pathname === path
        ? 'bg-indigo-600 text-white'
        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
    }`;

  return (
    <nav className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur">
      <div className="max-w-7xl mx-auto px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <Link to="/" className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
          <Code2 className="w-5 h-5 text-indigo-500" />
          <span>{pathname === '/' ? 'CSBS & IoT' : 'CodeConverge'}</span>
        </Link>

        <button type="button" className="lg:hidden p-2" aria-label="Toggle navigation" aria-expanded={open} onClick={() => setOpen(v => !v)}>{open ? <X/> : <Menu/>}</button>
        <div className={`${open ? 'flex' : 'hidden'} w-full lg:w-auto lg:flex flex-col lg:flex-row lg:items-center gap-2`}>
          <Link to="/" className={linkClass('/')}>Home</Link>
          {!user && <Link to={homePath === '/' ? '/auth' : homePath} className={linkClass('/auth')}>Student portal</Link>}
          {user && isAdmin && (
            <>
              <Link to="/admin" className={linkClass('/admin')}>Admin</Link>
              <Link to="/leaderboard" className={linkClass('/leaderboard')}>Leaderboard</Link>
              <Link to="/notices" className={linkClass('/notices')}>Notices</Link>
              <Link to="/courses" className={linkClass('/courses')}>Courses</Link>
            </>
          )}

          {user && !isAdmin && (
            <>
              <Link to="/dashboard" className={linkClass('/dashboard')}>Dashboard</Link>
              <Link to="/sheets" className={linkClass('/sheets')}>Sheets</Link>
              <Link to="/problems" className={linkClass('/problems')}>Problems</Link>
              <Link to="/leaderboard" className={linkClass('/leaderboard')}>Leaderboard</Link>
              <Link to="/notices" className={linkClass('/notices')}>Notices</Link>
              <Link to="/courses" className={linkClass('/courses')}>Courses</Link>
            </>
          )}

          <button
            onClick={onToggleDark}
            aria-label="Toggle dark mode"
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition"
          >
            {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {user ? (
            <button
              onClick={onLogout}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:opacity-90 transition"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          ) : (
            <Link
              to="/auth"
              className="px-3.5 py-1.5 rounded-lg text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-500 transition shadow-sm"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}
