// Selected faculty requested by the department portal maintainer.
// Designations and research topics are from the public VFSTR directory.
// Local portrait assets must be approved for publication.
export const facultySource = 'https://vignan.ac.in/departments/deptpeople.php?deptid=sch3_dept2&deptnm=ACSE&school=sch3';
const universityPeople = 'https://www.vignan.ac.in/people.php';
const portraits = 'https://vignan.ac.in/Facultyprofiles/uploads/';
export const facultyProfiles = [
  {
    id: 'amar-jukuntla',
    name: 'Dr. Amar Jukuntla',
    role: 'Assistant Professor (ACSE)',
    interests: ['Wireless sensor networks', 'Multi-agent systems'],
    source: facultySource,
    photoSource: portraits + '01243/profilepic01243.webp',
  },
  {
    id: 'p-srinivasarao',
    name: 'Mr. P. Srinivasarao',
    role: 'Assistant Professor (IT)',
    interests: ['Vehicular ad hoc networks', 'Federated learning', 'Cybersecurity'],
    source: universityPeople,
    photoSource: portraits + '02512/profilepic02512.jpg',
  },
  {
    id: 'av-nageswara-rao',
    name: 'Dr. A. V. Nageswara Rao',
    role: 'Assistant Professor (ACSE)',
    interests: ['Internet of Things', 'Machine learning', 'Medical image analysis'],
    source: facultySource,
    photoSource: portraits + '02934/profilepic02934.jpeg',
  },
];
