import { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Code2, Sun, Moon, LogOut, Menu, X, ArrowRight, LayoutDashboard, Layers, ListChecks, Compass, Trophy, Bell, BookOpen, Shield } from 'lucide-react';

import { departmentPages } from '../pages/departmentPages';

const publicLinks = [['/', 'Home'], ...departmentPages.map(({path, title}) => [path, title])];
const portalLinks = [['/dashboard','Dashboard',LayoutDashboard], ['/sheets','Sheets',Layers], ['/problems','Problems',ListChecks], ['/roadmap','Roadmap',Compass], ['/leaderboard','Leaderboard',Trophy], ['/notices','Notices',Bell], ['/courses','Courses',BookOpen]];
const adminLinks = [['/admin','Admin',Shield], ...portalLinks.slice(4)];
const portalPaths = new Set(['/auth', '/admin', ...portalLinks.map(([url]) => url)]);

export default function Navbar({ user, onLogout, dark, onToggleDark }) {
  const { pathname } = useLocation();
  const menuButton = useRef(null);
  const [openPath, setOpenPath] = useState(null);
  const open = openPath === pathname;
  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape' && open) { setOpenPath(null); menuButton.current?.focus(); } }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);
  const isAdmin = user?.role === 'admin' || user?.email === 'vucsbsiot@gmail.com';
  const homePath = isAdmin ? '/admin' : user ? '/dashboard' : '/auth';
  const workspace = portalPaths.has(pathname);
  return (
    <>
      <a className="skip-nav" href="#main-content">Skip to content</a>
      <header className="site-header">
        <div className="header-main">
          <Link to="/" onClick={() => setOpenPath(null)} className="site-brand">
            <span className="brand-mark"><Code2 size={24}/></span>
            <span><strong>CSBS &amp; IoT</strong><small>VFSTR · Department portal</small></span>
          </Link>
          <div className="header-tools">
            <button type="button" onClick={onToggleDark} aria-label={dark ? 'Use light mode' : 'Use dark mode'} className="icon-button">{dark ? <Sun size={20}/> : <Moon size={20}/>}</button>
            <Link to={homePath} onClick={() => setOpenPath(null)} className="portal-button"><span>{user ? 'My workspace' : 'Student sign-in'}</span><ArrowRight size={16}/></Link>
            {user && <button type="button" onClick={onLogout} className="icon-button" aria-label="Log out" title="Log out"><LogOut size={19}/></button>}
            <button ref={menuButton} type="button" onClick={() => setOpenPath(open ? null : pathname)} className="icon-button mobile-menu" aria-label={open ? 'Close navigation' : 'Open navigation'} aria-expanded={open} aria-controls="public-navigation">{open ? <X size={24}/> : <Menu size={24}/>}</button>
          </div>
        </div>
        <nav id="public-navigation" aria-label="Department" className={'department-nav' + (open ? ' is-open' : '')}>
          <div className="nav-inner">
            {publicLinks.map(([path,label]) => <NavLink onClick={() => setOpenPath(null)} key={path} to={path} end={path === '/'} className={({isActive}) => 'nav-item' + (isActive ? ' nav-current' : '')}>{label}</NavLink>)}
            <Link onClick={() => setOpenPath(null)} className="nav-item mobile-portal-link" to={homePath}>{user ? 'My workspace' : 'Student sign-in'}</Link>
          </div>
        </nav>
      </header>
      {workspace && user && <nav aria-label={isAdmin ? 'Admin workspace' : 'Student workspace'} className="workspace-navigation">
        <div className="workspace-nav-inner">
          <span className="workspace-label">{isAdmin ? 'Administration' : 'CodeConverge'}</span>
          {(isAdmin ? adminLinks : portalLinks).map(([url,label,Icon]) => <NavLink key={url} to={url} className={({isActive}) => 'workspace-link' + (isActive ? ' workspace-current' : '')}><Icon size={17}/><span>{label}</span></NavLink>)}
        </div>
      </nav>}
    </>
  );
}
