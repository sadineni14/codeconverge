import { Code2, ArrowUpRight } from 'lucide-react';
import { official } from '../pages/officialResources';
import { Link } from 'react-router-dom';

export default function Footer() {
  return <footer className="site-footer">
    <div className="footer-inner">
      <div className="footer-brand"><span className="brand-mark"><Code2 size={24}/></span><div><strong>CSBS &amp; IoT</strong><p>VFSTR · Learn. Innovate. Converge.</p></div></div>
      <div><h2>Department</h2><Link to="/about">About</Link><Link to="/academics">Academics</Link><Link to="/facilities">Facilities</Link><Link to="/faculty">Faculty</Link><Link to="/contact">Contact</Link></div>
      <div><h2>Explore</h2><Link to="/projects">Projects</Link><Link to="/placements">Placements</Link><Link to="/magazine">Magazine</Link></div>
      <div><h2>Resources</h2><Link to="/auth">Student portal</Link><Link to="/courses">Course hub</Link><a href={official.university} target="_blank" rel="noopener noreferrer">University website <ArrowUpRight size={14}/></a></div>
    </div>
    <div className="footer-bottom">Department of Computer Science and Business Systems &amp; Internet of Things <span>CodeConverge · University links open official VFSTR resources</span></div>
  </footer>;
}
