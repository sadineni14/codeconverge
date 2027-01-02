import { useEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import { departmentPages } from '../pages/departmentPages';

const siteName = 'CSBS & IoT | CodeConverge';
const publicPages = new Map(departmentPages.map(page => [page.path, page]));
const workspaceTitles = {
  '/auth': 'Student sign-in', '/dashboard': 'Student dashboard', '/admin': 'Admin dashboard',
  '/sheets': 'Practice sheets', '/problems': 'Coding problems', '/roadmap': 'Learning roadmap',
  '/leaderboard': 'Leaderboard', '/notices': 'Student notices', '/courses': 'Course hub',
};
export default function RouteEffects() {
  const { pathname, hash } = useLocation();
  const navType = useNavigationType();
  const previousPath = useRef(pathname);
  useEffect(() => {
    const path = pathname.replace(/\/+$/, '').toLowerCase() || '/';
    const page = publicPages.get(path);
    const title = path === '/' ? 'Home' : page?.title || workspaceTitles[path] || 'Page not found';
    document.title = `${title} | ${siteName}`;
    const description = document.querySelector('meta[name="description"]');
    description?.setAttribute('content', page?.description || 'CSBS and IoT department learning resources and CodeConverge student workspace.');
    if (previousPath.current !== pathname) {
      previousPath.current = pathname;
      if (!hash) {
        document.getElementById('main-content')?.focus({ preventScroll: true });
        if (navType !== 'POP') window.scrollTo({ top: 0, behavior: 'instant' });
      }
    }
  }, [pathname, hash, navType]);
  return null;
}
