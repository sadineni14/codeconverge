const crypto = require('node:crypto');
const { extractLeetCodeUsername } = require('./fetchLeetCodeStats');
const ADMIN_EMAIL = 'vucsbsiot@gmail.com';
const validYear = value => /^[1-4]$/.test(String(value ?? '').trim());
const validDept = value => ['CSBS','IOT'].includes(String(value ?? '').trim().toUpperCase());
const deptOf = u => validDept(u.dept) ? String(u.dept).toUpperCase() : String(u.batch).toUpperCase() === 'IOT' ? 'IOT' : 'CSBS';
const validPassword = value => typeof value === 'string' && value.length >= 8 && Buffer.byteLength(value) <= 72;
const temporaryPassword = () => ('Cc1!' + crypto.randomBytes(18).toString('base64url'));
const txt = (v, max) => ['string','number'].includes(typeof v) ? String(v).trim().slice(0,max) : '';
function normalizeRosterRow(input) {
  const row = input && typeof input === 'object' ? input : {};
  const name = txt(row.name,150), email = txt(row.email,254).toLowerCase(), rollNumber = txt(row.rollNumber,60).toUpperCase();
  const dept = txt(row.dept,10).toUpperCase(), batch = txt(row.batch,30), academicYear = Number(row.academicYear);
  const lc = txt(row.leetcodeUsername,500), leetcodeUsername = lc ? extractLeetCodeUsername(lc) : '';
  const errors = [];
  if (!name) errors.push('Name required');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email === ADMIN_EMAIL) errors.push('Valid student email required');
  if (!/^[A-Z0-9][A-Z0-9._/-]*$/.test(rollNumber)) errors.push('Valid roll number required');
  if (!validDept(dept)) errors.push('Department must be CSBS or IOT');
  if (!validYear(row.academicYear)) errors.push('B.Tech year must be 1–4');
  if (lc && !leetcodeUsername) errors.push('Invalid LeetCode username/profile link');
  return { student: {name,email,rollNumber,dept,batch:batch||dept,academicYear,leetcodeUsername}, errors };
}
module.exports = { ADMIN_EMAIL,validYear,validDept,deptOf,validPassword,temporaryPassword,normalizeRosterRow };
