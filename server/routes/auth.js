const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const { ADMIN_EMAIL, validYear, validDept, validPassword } = require('../utils/studentRoster');
const router = express.Router();

function signToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not configured.');
  }
  return jwt.sign(
    { id: user._id, role: user.role },
    secret,
    { expiresIn: '7d' }
  );
}

router.post('/register', async (req, res) => {
  try {
    const { name, email, password, rollNumber, batch, dept, academicYear, leetcodeUsername } = req.body || {};
    if (!name || typeof password !== 'string' || !password.trim() || !email) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    if (normalizedEmail === ADMIN_EMAIL) return res.status(403).json({ error: 'Use your student email for registration.' });
    if (!validYear(academicYear)) return res.status(400).json({ error: 'Select your B.Tech year (1–4).' });
    const department = dept || batch || 'CSBS';
    if (!validDept(department)) return res.status(400).json({ error: 'Select CSBS or IOT.' });
    const exists = await User.findOne({ email: normalizedEmail }).lean();
    if (exists) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      passwordHash,
      rollNumber: rollNumber ? String(rollNumber).trim() : '',
      dept: String(department).toUpperCase(),
      academicYear: Number(academicYear),
      batch: batch ? String(batch).trim() : String(department).toUpperCase(),
      leetcodeUsername: leetcodeUsername ? String(leetcodeUsername).trim() : '',
      role: 'student',
    });

    const token = signToken(user);
    const safeUser = await User.findById(user._id).select('-passwordHash').lean();
    res.status(201).json({ token, user: safeUser });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password, loginAs, academicYear, newPassword } = req.body || {};
    if (!email || typeof password !== 'string' || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash +mustChangePassword');
    if (!user || typeof user.passwordHash !== 'string' || !user.passwordHash) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    if (loginAs === 'admin' && user.role !== 'admin') {
      return res.status(403).json({ error: 'This account does not have faculty/admin access.' });
    }

    if (user.role === 'student') {
      if (academicYear !== undefined && !validYear(academicYear)) return res.status(400).json({ error: 'Select your B.Tech year (1–4).' });
      if (!user.academicYear && !validYear(academicYear)) return res.status(400).json({ error: 'Select your B.Tech year (1–4).' });
      if (user.academicYear && academicYear !== undefined && Number(academicYear) !== user.academicYear) return res.status(400).json({ error: 'Year does not match your student record. Ask your department admin to update it.' });
    }
    if (user.mustChangePassword) {
      if (!validPassword(newPassword) || newPassword === password) return res.status(428).json({ code: 'CHANGE_PASSWORD', error: 'Set a new password of at least 8 characters before signing in.' });
      const changed = await User.updateOne({_id:user._id,passwordHash:user.passwordHash,mustChangePassword:true}, {$set:{passwordHash:await bcrypt.hash(newPassword,10),mustChangePassword:false,...(user.role==='student' && !user.academicYear ? {academicYear:Number(academicYear)}:{})}});
      if (!changed.matchedCount) return res.status(409).json({error:'Temporary password already changed. Sign in with the new password.'});
    } else if (user.role === 'student' && !user.academicYear) {
      user.academicYear = Number(academicYear);
      await user.save();
    }
    const token = signToken(user);
    const safeUser = await User.findById(user._id).select('-passwordHash -mustChangePassword').lean();
    res.json({ token, user: safeUser });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
