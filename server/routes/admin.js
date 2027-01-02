const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');
const Announcement = require('../models/Announcement');
const Course = require('../models/Course');

const { validYear, validDept, temporaryPassword, normalizeRosterRow, deptOf } = require('../utils/studentRoster');
const router = express.Router();

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.id;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token.' });
  }
}

async function requireAdmin(req, res, next) {
  try {
    const user = await User.findById(req.userId).select('email role').lean();
    if (!user) return res.status(401).json({ error: 'Unauthorized' });
    if (user.role === 'admin') {
      req.adminUser = user;
      return next();
    }
    return res.status(403).json({ error: 'Admin access required.' });
  } catch (err) {
    console.error('Admin guard error:', err);
    res.status(500).json({ error: 'Authorization check failed.' });
  }
}

router.use(requireAuth, requireAdmin);
function departmentFilter(dept) {
  const legacy = { $or: [{dept: {$exists:false}}, {dept: null}, {dept: ''}] };
  return { $or: [{dept}, {$and:[legacy, {batch: dept === 'IOT' ? /^iot$/i : {$not:/^iot$/i}}]}] };
}


router.get('/overview', async (req, res) => {
  try {
    const [totalStudents, csbsCount, iotCount, leetcodeLinked, totalNotices, totalCourses] =
      await Promise.all([
        User.countDocuments({ role: 'student' }),
        User.countDocuments({ role: 'student', ...departmentFilter('CSBS') }),
        User.countDocuments({ role: 'student', ...departmentFilter('IOT') }),
        User.countDocuments({
          role: 'student',
          leetcodeUsername: { $exists: true, $ne: '' },
        }),
        Announcement.countDocuments({}),
        Course.countDocuments({}),
      ]);
    res.json({ totalStudents, csbsCount, iotCount, leetcodeLinked, totalNotices, totalCourses });
  } catch (err) {
    console.error('Admin overview error:', err);
    res.status(500).json({ error: 'Failed to load overview.' });
  }
});

router.get('/students', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 25));
    const dept = (req.query.dept || '').toUpperCase();
    const batch = (req.query.batch || '').trim();
    const q = (req.query.q || '').trim();

    const filter = {};
    const clauses = [];
    if (validDept(dept)) clauses.push(departmentFilter(dept));
    if (validYear(req.query.year)) filter.academicYear = Number(req.query.year);
    if (req.query.year === 'unset') filter.academicYear = null;
    if (batch) filter.batch = batch;
    if (req.query.role && ['student', 'faculty', 'admin'].includes(req.query.role)) {
      filter.role = req.query.role;
    }
    if (q) {
      const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      clauses.push({ $or: [{ name: rx }, { email: rx }, { rollNumber: rx }, { leetcodeUsername: rx }] });
    }

    if (clauses.length) filter.$and = clauses;
    const [items, total] = await Promise.all([
      User.find(filter)
        .select('-passwordHash')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      User.countDocuments(filter),
    ]);
    res.json({ items: items.map(item => ({...item, dept: deptOf(item)})), total, page, limit, totalPages: Math.ceil(total / limit) || 1 });
  } catch (err) {
    console.error('Admin list students error:', err);
    res.status(500).json({ error: 'Failed to fetch students.' });
  }
});

router.post('/students/bulk', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const rows = req.body?.students;
  if (!Array.isArray(rows) || !rows.length || rows.length > 50) return res.status(400).json({ error: 'Import 1–50 rows per request.' });
  const normalized = rows.map(normalizeRosterRow);
  const emails = new Set(), rolls = new Set(), results = [];
  for (const [index, {student, errors}] of normalized.entries()) {
    const { email, rollNumber } = student;
    if (!errors.length && (emails.has(email) || rolls.has(rollNumber))) errors.push('Duplicate in this batch');
    if (errors.length) { results.push({ index, status: 'skipped', reason: errors.join('; ') }); continue; }
    emails.add(email); rolls.add(rollNumber);
    try {
      const existing = await User.findOne({ $or: [{email}, {rollNumber}] }).collation({locale:'en', strength:2}).select('_id').lean();
      if (existing) { results.push({ index, status: 'skipped', reason: 'Email or roll number already exists; no changes made' }); continue; }
      const password = temporaryPassword();
      const passwordHash = await bcrypt.hash(password, 10);
      await User.create({ ...student, passwordHash, mustChangePassword: true, role: 'student' });
      results.push({ index, status: 'created', password });
    } catch (err) {
      results.push({ index, status: 'skipped', reason: err.code === 11000 ? 'Account already exists; no changes made' : 'Could not create row; check directory before retrying' });
    }
  }
  res.json({ results });
});

router.post('/students', async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      rollNumber = '',
      dept = 'CSBS',
      batch = '',
      leetcodeUsername = '',
      role = 'student',
      academicYear,
    } = req.body || {};
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }
    if (role === 'student' && !validYear(academicYear)) return res.status(400).json({ error: 'Select B.Tech year (1–4).' });
    const normalizedEmail = email.trim().toLowerCase();
    if (await User.findOne({ email: normalizedEmail })) {
      return res.status(409).json({ error: 'A user with this email already exists.' });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const created = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      rollNumber: rollNumber.trim(),
      dept: ['CSBS', 'IOT'].includes(String(dept).toUpperCase()) ? String(dept).toUpperCase() : 'CSBS',
      batch: batch.trim(),
      academicYear: validYear(academicYear) ? Number(academicYear) : undefined,
      leetcodeUsername: leetcodeUsername.trim(),
      role: ['student', 'faculty', 'admin'].includes(role) ? role : 'student',
    });
    const safe = await User.findById(created._id).select('-passwordHash').lean();
    res.status(201).json(safe);
  } catch (err) {
    console.error('Admin create student error:', err);
    res.status(500).json({ error: 'Failed to create user.' });
  }
});

router.patch('/students/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid user ID.' });
    }
    const allowed = ['name', 'rollNumber', 'dept', 'batch', 'leetcodeUsername', 'role'];
    const update = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) update[key] = req.body[key];
    }
    if (req.body.academicYear !== undefined) {
      if (!validYear(req.body.academicYear)) return res.status(400).json({ error: 'Select B.Tech year (1–4).' });
      update.academicYear = Number(req.body.academicYear);
    }
    if (update.dept) {
      const upper = String(update.dept).toUpperCase();
      if (['CSBS', 'IOT'].includes(upper)) update.dept = upper;
      else delete update.dept;
    }
    const updated = await User.findByIdAndUpdate(
      req.params.id,
      { $set: update },
      { new: true, runValidators: true }
    )
      .select('-passwordHash')
      .lean();
    if (!updated) return res.status(404).json({ error: 'User not found.' });
    res.json(updated);
  } catch (err) {
    console.error('Admin update student error:', err);
    res.status(500).json({ error: 'Failed to update user.' });
  }
});

router.post('/students/:id/reset-password', async (req, res) => {
  try {
    const { newPassword } = req.body || {};
    if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }
    const passwordHash = await bcrypt.hash(newPassword, 10);
    const updated = await User.findByIdAndUpdate(req.params.id, { $set: { passwordHash } }, { new: true })
      .select('-passwordHash')
      .lean();
    if (!updated) return res.status(404).json({ error: 'User not found.' });
    res.json({ ok: true, user: updated });
  } catch (err) {
    console.error('Admin reset password error:', err);
    res.status(500).json({ error: 'Failed to reset password.' });
  }
});

router.delete('/students/:id', async (req, res) => {
  try {
    if (String(req.userId) === req.params.id) {
      return res.status(400).json({ error: 'You cannot delete your own admin account.' });
    }
    const deleted = await User.findByIdAndDelete(req.params.id).lean();
    if (!deleted) return res.status(404).json({ error: 'User not found.' });
    res.json({ ok: true, id: req.params.id });
  } catch (err) {
    console.error('Admin delete student error:', err);
    res.status(500).json({ error: 'Failed to delete user.' });
  }
});

module.exports = router;
