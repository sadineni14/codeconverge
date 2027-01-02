import { ArrowRight, CalendarDays, Code2, Users, FlaskConical, Images, Mail, Newspaper, BriefcaseBusiness, Compass } from 'lucide-react';

export const departmentPages = [
  { path: '/about', title: 'About', icon: Compass, group: 'Department', heading: 'Technology meets possibility.', description: 'Computer Science and Business Systems (CSBS) and Internet of Things (IoT) bring computing together with practical problem-solving.', cards: [
    {title: 'Computer Science & Business Systems', body: 'Explore programming, computing fundamentals, data and the business context of technology.'},
    {title: 'Internet of Things', body: 'Explore connected devices, networks, embedded systems and intelligent applications.'},
    {title: 'Learn by building', body: 'Develop problem-solving skills through coursework, practice and project work.', link: '/projects', label: 'Explore projects'},
  ] },
  { path: '/faculty', title: 'Faculty', icon: Users, group: 'Department', heading: 'Meet the people behind the learning.', description: 'A directory for department teaching, academic guidance and mentoring.', cards: [
    {title: 'Faculty directory', body: 'Verified faculty profiles have not been published on this portal yet.', pending: true},
    {title: 'Academic guidance', body: 'For course resources and student announcements, use the signed-in portal.', link: '/courses', label: 'Open course hub'},
  ] },
  { path: '/projects', title: 'Projects', icon: Code2, group: 'Explore', heading: 'From ideas to working solutions.', description: 'Explore the kinds of computing and connected-device projects students can build.', cards: [
    {title: 'Software & web applications', body: 'Build accessible applications with a clear problem, thoughtful interface and reliable backend.'},
    {title: 'Data & intelligent systems', body: 'Work with suitable datasets, test models and communicate findings clearly.'},
    {title: 'Connected devices', body: 'Explore sensing, device communication and useful real-world automation.'},
    {title: 'Student project showcase', body: 'Verified project entries and repository links have not been published yet.', pending: true},
  ] },
  { path: '/placements', title: 'Placements', icon: BriefcaseBusiness, group: 'Explore', heading: 'Prepare for your next opportunity.', description: 'Resources to support coding interviews, technical skills and career preparation.', cards: [
    {title: 'Coding interview preparation', body: 'Practice data structures, algorithms and common problem-solving patterns.', link: '/roadmap', label: 'Open DSA roadmap'},
    {title: 'Course resources', body: 'Revise technical fundamentals and explore learning material.', link: '/courses', label: 'Open course hub'},
    {title: 'Placement announcements', body: 'Signed-in students can check relevant department notices.', link: '/notices', label: 'View student notices'},
    {title: 'Placement outcomes', body: 'Verified placement reports have not been published on this portal yet.', pending: true},
  ] },
  { path: '/research', title: 'Research', icon: FlaskConical, group: 'Explore', heading: 'Ask better questions. Build knowledge.', description: 'Explore research directions at the intersection of computer science, systems and data.', cards: [
    {title: 'Computing & software', body: 'Study software engineering, scalable systems and secure applications.'},
    {title: 'Data & AI', body: 'Explore data-driven approaches, model evaluation and responsible technology.'},
    {title: 'IoT & networks', body: 'Explore connected systems, sensing and communication.'},
    {title: 'Publications and research groups', body: 'Verified departmental publications and group profiles are not yet listed.', pending: true},
  ] },
  { path: '/events', title: 'Events', icon: CalendarDays, group: 'Explore', heading: 'Learn together, beyond the classroom.', description: 'A home for department activities, technical sessions and student events.', cards: [
    {title: 'Event calendar', body: 'No verified public events have been listed yet.', pending: true},
    {title: 'Student announcements', body: 'Sign in for notices, upcoming student activities and relevant deadlines.', link: '/notices', label: 'Open student notices'},
  ] },
  { path: '/magazine', title: 'Magazine', icon: Newspaper, group: 'Explore', heading: 'Ideas, stories and student voices.', description: 'A home for the department magazine and its approved issues.', cards: [
    {title: 'Department magazine', body: 'A collection of technical writing, student contributions and department stories.'},
    {title: 'Issue archive', body: 'An approved issue has not been published on this portal yet.', pending: true},
  ] },
  { path: '/gallery', title: 'Gallery', icon: Images, group: 'Explore', heading: 'A look at life in the department.', description: 'A space for approved photographs from department activities.', cards: [
    {title: 'Photo collection', body: 'No approved public photos have been added yet.', pending: true},
    {title: 'Department events', body: 'Explore the events section for published event information.', link: '/events', label: 'View events'},
  ] },
  { path: '/contact', title: 'Contact', icon: Mail, group: 'Department', heading: 'Find the right point of contact.', description: 'Reach the university or find your academic resources and student portal.', cards: [
    {title: 'University information', body: 'Vignan’s Foundation for Science, Technology & Research (VFSTR). Use the university website for verified contact details.', href: 'https://vignan.ac.in/', label: 'University website'},
    {title: 'Student workspace', body: 'Sign in to access coding practice, courses and notices.', link: '/auth', label: 'Student sign-in'},
    {title: 'Department contacts', body: 'Verified department contact details are not yet listed here.', pending: true},
  ] },
];
