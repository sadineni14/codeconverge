import { useState } from 'react';
import { ExternalLink, Search, Users } from 'lucide-react';
import { facultyProfiles, facultySource } from './facultyData';

function FacultyCard({ person }) {
  const [failed, setFailed] = useState(false);
  const initials = person.name.replace(/^(Dr|Mr|Mrs|Ms)\.\s*/i, '').split(/\s+/).filter(Boolean).slice(0, 2).map(word => word[0]).join('');
  return (
    <article className="faculty-card-profile">
      <div className="faculty-portrait">
        <span className="faculty-initials" aria-hidden="true">{initials}</span>
        {person.photo && !failed && <img src={person.photo} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)}/>}
      </div>
      <div className="faculty-card-body">
        <h3>{person.name}</h3>
        <p>{person.role}</p>
      </div>
    </article>
  );
}

export default function FacultyDirectory() {
  const [query, setQuery] = useState('');
  const search = query.trim().toLowerCase();
  const visible = facultyProfiles.filter(p => (p.name + ' ' + p.role).toLowerCase().includes(search));
  return (
    <section className="faculty-directory" aria-labelledby="faculty-directory-heading">
      <div className="faculty-directory-heading">
        <div>
          <p className="eyebrow">Faculty directory · CSBS &amp; IoT</p>
          <h2 id="faculty-directory-heading">Meet our academic community</h2>
          <p>Meet the faculty supporting our Computer Science and Business Systems and Internet of Things programmes.</p>
        </div>
        <a className="outline-link" href={facultySource} target="_blank" rel="noopener noreferrer">VFSTR faculty directory <ExternalLink size={16}/></a>
      </div>
      {facultyProfiles.length > 0 && <div className="faculty-filter">
        <label className="faculty-search"><Search size={18} aria-hidden="true"/><span className="sr-only">Search faculty</span><input type="search" placeholder="Search faculty by name or role" value={query} onChange={e => setQuery(e.target.value)}/></label>
        <span className="faculty-count" aria-live="polite"><Users size={16} aria-hidden="true"/>{visible.length} {visible.length === 1 ? 'profile' : 'profiles'}</span>
      </div>}
      {!facultyProfiles.length ? <>
        <p className="faculty-approval-note">Department-approved photos and faculty details will appear here.</p>
        <div className="faculty-profile-grid" aria-hidden="true">{[1,2,3,4].map(i => <div key={i} className="faculty-card-profile faculty-placeholder"><div className="faculty-portrait"><Users size={52} strokeWidth={1.25}/></div><div className="faculty-card-body"><span className="placeholder-label">Photo pending</span><p>Faculty profile</p></div></div>)}</div>
      </> : visible.length ? <div className="faculty-profile-grid">{visible.map(person => <FacultyCard key={person.photo} person={person}/>)}</div> :
        <p className="faculty-empty" role="status">No matching faculty profiles. Try another name or role.</p>}
      <p className="faculty-source-note">The official VFSTR directory covers the wider ACSE department. Programme-specific profiles are added here after departmental confirmation.</p>
    </section>
  );
}
