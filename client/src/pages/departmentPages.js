import { BookOpen, Monitor, CalendarDays, Code2, Users, FlaskConical, Images, Mail, Newspaper, BriefcaseBusiness, Compass } from 'lucide-react';
import { official } from './officialResources';

export const departmentPages = [
  { path: '/about', title: 'About', icon: Compass, group: 'Department', heading: 'Technology meets possibility.', description: 'Computer Science and Business Systems (CSBS) and Internet of Things (IoT) bring computing together with practical problem-solving.', cards: [
    {title: 'Computer Science & Business Systems', body: 'Explore programming, computing fundamentals, data and the business context of technology.'},
    {title: 'Internet of Things', body: 'Explore connected devices, networks, embedded systems and intelligent applications.'},
    {title: 'Explore the official department', body: 'Find university-published information about CSBS and CSE (IoT) in the ACSE department.', href: official.department, label: 'Official ACSE overview'},
    {title: 'Learn by building', body: 'Develop problem-solving skills through coursework, practice and project work.', link: '/projects', label: 'Explore projects'},
  ] },
  { path: '/academics', title: 'Academics', icon: BookOpen, group: 'Department', heading: 'Your academic journey, made clearer.', description: 'Find programme information, academic documents and learning resources from VFSTR in one place.', cards: [
    {title: 'Programmes & curriculum', body: 'Explore the CSBS and CSE (IoT) programmes and Board of Studies documents for the applicable regulation year.', href: official.curriculum, label: 'Official curriculum documents'},
    {title: 'Academic calendar', body: 'Check the university calendar for term dates and academic milestones.', href: official.calendar, label: 'Official academic calendar'},
    {title: 'Examinations & certificates', body: 'Find examination information and university services for marks and certificates.', href: official.exams, label: 'Official examination services'},
    {title: 'Academic regulations', body: 'Read the regulations for your admission year and programme before making academic decisions.', href: official.regulations, label: 'Official regulations'},
    {title: 'Department e-content', body: 'Explore learning resources published by the ACSE department.', href: official.econtent, label: 'Official e-content'},
    {title: 'Course hub', body: 'Access CodeConverge course resources and practice from your student account.', link: '/courses', label: 'Open course hub'},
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
    {title: 'Training & placement curriculum', body: 'Explore university-published training and placement Board of Studies documents.', href: official.placementCurriculum, label: 'Official T&P resources'},
  ] },
  { path: '/research', title: 'Research', icon: FlaskConical, group: 'Explore', heading: 'Ask better questions. Build knowledge.', description: 'Explore research directions at the intersection of computer science, systems and data.', cards: [
    {title: 'Computing & software', body: 'Study software engineering, scalable systems and secure applications.'},
    {title: 'Data & AI', body: 'Explore data-driven approaches, model evaluation and responsible technology.'},
    {title: 'IoT & networks', body: 'Explore connected systems, sensing and communication.'},
    {title: 'Department research directory', body: 'Visit the official ACSE research page for university-published research information.', href: official.research, label: 'Official research information'},
  ] },
  { path: '/facilities', title: 'Facilities', icon: Monitor, group: 'Explore', heading: 'Spaces for hands-on learning.', description: 'Discover the university’s department facilities and explore how practical learning complements coursework.', cards: [
    {title: 'Department infrastructure', body: 'Visit the official ACSE facilities directory for current information about labs and learning infrastructure.', href: official.facilities, label: 'Official department facilities'},
    {title: 'Software & computing practice', body: 'Use programming exercises, projects and experiments to turn computing concepts into practical skills.', link: '/projects', label: 'Explore project ideas'},
    {title: 'Connected systems practice', body: 'Explore useful IoT learning directions: sensors, embedded programming, networks and data collection.', link: '/academics', label: 'Find academic resources'},
  ] },
  { path: '/events', title: 'Events', icon: CalendarDays, group: 'Explore', heading: 'Learn together, beyond the classroom.', description: 'A home for department activities, technical sessions and student events.', cards: [
    {title: 'Department events', body: 'Find activities and event information published by the ACSE department.', href: official.events, label: 'Official department events'},
    {title: 'University notifications', body: 'Check official announcements, deadlines and notices.', href: official.notifications, label: 'Official university notifications'},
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
    {title: 'University information', body: 'Vignan’s Foundation for Science, Technology & Research (VFSTR). Use the university website for verified contact details.', href: official.university, label: 'University website'},
    {title: 'Student workspace', body: 'Sign in to access coding practice, courses and notices.', link: '/auth', label: 'Student sign-in'},
    {title: 'Department contacts', body: 'Use the university-published contact directory for the current department contact information.', href: official.contact, label: 'Official department contacts'},
  ] },
];
