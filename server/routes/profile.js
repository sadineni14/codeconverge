const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Problem = require('../models/Problem');
const Progress = require('../models/Progress');
const { fetchLeetCodeStats, extractLeetCodeUsername, extractProblemSlug, LeetCodeError } = require('../utils/fetchLeetCodeStats');

const { requireAdmin } = require('../middleware/auth');
const { deptOf } = require('../utils/studentRoster');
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

function getIstDayKey(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

function getPreviousIstDayKey(dayKey) {
  const [y, m, d] = String(dayKey).split('-').map(Number);
  const utc = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  utc.setUTCDate(utc.getUTCDate() - 1);
  return utc.toISOString().slice(0, 10);
}

function applyStudyActivity(user, secondsToAdd = 0, todayKey = getIstDayKey()) {
  const safeSeconds = Math.max(0, Math.min(Math.floor(Number(secondsToAdd) || 0), 86400));
  const daily = Array.isArray(user.dailyStudy) ? [...user.dailyStudy] : [];

  if (safeSeconds > 0) {
    const idx = daily.findIndex((d) => d.day === todayKey);
    if (idx >= 0) {
      daily[idx] = { day: todayKey, seconds: (Number(daily[idx].seconds) || 0) + safeSeconds };
    } else {
      daily.push({ day: todayKey, seconds: safeSeconds });
    }
    daily.sort((a, b) => a.day.localeCompare(b.day));
    user.dailyStudy = daily.slice(-60);
    user.totalStudySeconds = (Number(user.totalStudySeconds) || 0) + safeSeconds;
  }

  const streak = user.streak || { current: 0, longest: 0, lastActiveDay: '' };
  if (streak.lastActiveDay !== todayKey) {
    const yesterdayKey = getPreviousIstDayKey(todayKey);
    const nextCurrent = streak.lastActiveDay === yesterdayKey ? (Number(streak.current) || 0) + 1 : 1;
    const nextLongest = Math.max(Number(streak.longest) || 0, nextCurrent);
    user.streak = {
      current: nextCurrent,
      longest: nextLongest,
      lastActiveDay: todayKey,
    };
  }
}

function computeWeightedScore(stats = {}, roadmapSolved = 0) {
  const easy = Number(stats.easy) || 0;
  const medium = Number(stats.medium) || 0;
  const hard = Number(stats.hard) || 0;
  return easy * 1 + medium * 3 + hard * 5 + roadmapSolved * 2;
}

function escapeCsvCell(value) {
  const raw = value == null ? '' : String(value);
  const neutralized = /^[\s]*[=+\-@]|^[\t\r\n]/.test(raw) ? `'${raw}` : raw;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

async function buildRankedLeaderboard(report = false) {
  const [students, solvedAgg] = await Promise.all([
    User.find({ role: 'student' })
      .select('name rollNumber batch dept academicYear leetcodeUsername leetcodeStats streak' + (report ? ' totalStudySeconds dailyStudy' : ''))
      .lean(),
    Progress.aggregate([
      { $match: { status: 'solved' } },
      { $group: { _id: '$user', count: { $sum: 1 } } },
    ]),
  ]);

  const solvedMap = new Map(solvedAgg.map((row) => [String(row._id), row.count]));

  return students
    .map((s) => {
      const roadmapSolved = solvedMap.get(String(s._id)) || 0;
      return {
        ...s,
        dept: deptOf(s),
        ...(report ? { lastActiveDay: s.streak?.lastActiveDay || '' } : {}),
        streak: Number(s.streak?.current ?? s.streak) || 0,
        roadmapSolved,
        weightedScore: computeWeightedScore(s.leetcodeStats, roadmapSolved),
      };
    })
    .sort((a, b) => {
      if (b.weightedScore !== a.weightedScore) return b.weightedScore - a.weightedScore;
      if (b.roadmapSolved !== a.roadmapSolved) return b.roadmapSolved - a.roadmapSolved;
      return (b.leetcodeStats?.totalSolved || 0) - (a.leetcodeStats?.totalSolved || 0);
    })
    .map((s, idx) => ({
      ...s,
      rank: idx + 1,
    }));
}

router.get('/me', requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('-passwordHash').lean();
    if (!user) return res.status(404).json({ error: 'User not found.' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/study-time', requireAuth, async (req, res) => {
  try {
    const seconds = Number(req.body?.seconds);
    if (!Number.isFinite(seconds) || seconds <= 0) {
      return res.status(400).json({ error: 'Provide positive seconds to log.' });
    }

    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    const addedSeconds = Math.min(Math.floor(seconds), 86400);
    applyStudyActivity(user, addedSeconds, getIstDayKey());
    await user.save();

    const safeUser = await User.findById(user._id).select('-passwordHash').lean();
    res.json({ addedSeconds, user: safeUser });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/sync-leetcode', requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    // Accept the canonical field and older client payloads (including saved handles).
    const input = req.body?.leetcodeInput ?? req.body?.leetcodeUsername ?? req.body?.username ?? user.leetcodeUsername;
    const username = extractLeetCodeUsername(input);
    if (!username) {
      return res.status(400).json({ error: 'Enter a valid LeetCode username or profile URL.' });
    }

    const { stats, recentAc, recentAvailable, username: syncedUsername } = await fetchLeetCodeStats(username);
    user.leetcodeUsername = syncedUsername;
    user.leetcodeStats = stats;

    const problems = recentAc.length ? await Problem.find().lean() : [];
    const slugToProblem = new Map();
    for (const p of problems) {
      const slug = extractProblemSlug(p.url);
      if (slug) slugToProblem.set(slug, p);
    }

    let matchedProblems = 0;
    let autoMarkedCount = 0;
    const seenSlugs = new Set();

    for (const sub of recentAc) {
      const slug = String(sub?.titleSlug || '').toLowerCase();
      if (!slug || seenSlugs.has(slug)) continue;
      seenSlugs.add(slug);

      const problem = slugToProblem.get(slug);
      if (!problem) continue;
      matchedProblems += 1;

      const existing = await Progress.findOne({ user: user._id, problem: problem._id }).lean();
      if (existing?.status !== 'solved') {
        await Progress.findOneAndUpdate(
          { user: user._id, problem: problem._id },
          {
            $set: {
              status: 'solved',
              source: 'leetcode-sync',
              solvedAt: Number.isFinite(Number(sub.timestamp)) && Number(sub.timestamp) > 0 ? new Date(Number(sub.timestamp) * 1000) : new Date(),
            },
          },
          { upsert: true }
        );
        autoMarkedCount += 1;
      }
    }

    applyStudyActivity(user, autoMarkedCount > 0 ? autoMarkedCount * 120 : 0, getIstDayKey());
    await user.save();

    const safeUser = await User.findById(user._id).select('-passwordHash').lean();
    res.json({
      user: safeUser,
      syncSummary: {
        recentFetched: recentAc.length,
        recentAvailable,
        matchedProblems,
        autoMarkedCount,
      },
    });
  } catch (err) {
    if (err instanceof LeetCodeError) return res.status(err.status).json({ error: err.message });
    console.error('LeetCode sync persistence failed:', err.message);
    res.status(500).json({ error: 'Could not save your LeetCode sync. Please try again.' });
  }
});

router.get('/leaderboard', requireAuth, async (req, res) => {
  try {
    const ranked = await buildRankedLeaderboard();
    res.json(ranked);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/leaderboard.csv', requireAuth, requireAdmin, async (req, res) => {
  try {
    const ranked = await buildRankedLeaderboard(true);
    const dept = String(req.query.dept || 'ALL').toUpperCase();
    const year = String(req.query.year || 'ALL');
    if (!['ALL','CSBS','IOT'].includes(dept) || !['ALL','unset','1','2','3','4'].includes(year)) return res.status(400).json({error:'Invalid filters.'});
    const search = String(req.query.q || '').trim().toLowerCase();
    const rows = ranked.filter(r => (dept === 'ALL' || r.dept === dept) &&
      (year === 'ALL' || (year === 'unset' ? !r.academicYear : String(r.academicYear) === year)) &&
      (!search || [r.name,r.rollNumber,r.leetcodeUsername,r.batch,r.dept].some(v => String(v || '').toLowerCase().includes(search))));
    const headers = ['Overall Rank','Name','Roll Number','Department','B.Tech Year','Batch','LeetCode','Easy','Medium','Hard','LeetCode Total','Roadmap Solved','Weighted Score','Current Streak (days)','Recorded Study Minutes','Recorded Active Study Days (last 60 records)','Last Activity (IST)','Last LeetCode Sync (UTC)'];
    const lines = rows.map(r => [
      r.rank,r.name,r.rollNumber,r.dept,r.academicYear || 'Not set',r.batch,r.leetcodeUsername,
      r.leetcodeStats?.easy ?? 0,r.leetcodeStats?.medium ?? 0,r.leetcodeStats?.hard ?? 0,r.leetcodeStats?.totalSolved ?? 0,
      r.roadmapSolved,r.weightedScore,r.streak,Math.round((Number(r.totalStudySeconds)||0)/60),
      (r.dailyStudy || []).filter(d=>d.seconds>0).length,r.lastActiveDay,
      r.leetcodeStats?.lastSynced ? new Date(r.leetcodeStats.lastSynced).toISOString() : '',
    ].map(escapeCsvCell).join(','));
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Content-Type','text/csv; charset=utf-8');
    res.setHeader('Content-Disposition','attachment; filename="codeconverge-student-progress.csv"');
    res.send('\uFEFF' + [headers.map(escapeCsvCell).join(','),...lines].join('\r\n'));
  } catch (err) {
    res.status(500).json({error:'Could not generate student progress report.'});
  }
});

module.exports = router;
