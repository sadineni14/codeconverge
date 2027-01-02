const { test } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Problem = require('../models/Problem');
const Progress = require('../models/Progress');
const { extractLeetCodeUsername } = require('../utils/fetchLeetCodeStats');
const profileRoutes = require('../routes/profile');

test('username and profile URL normalization', () => {
  for (const value of ['test_user', '@test_user', 'https://leetcode.com/u/test_user/', 'www.leetcode.com/test_user/?example=1']) {
    assert.equal(extractLeetCodeUsername(value), 'test_user');
  }
  for (const value of ['', 'https://example.com/u/test_user', 'https://leetcode.com/problems/two-sum/', 'a b', { username: 'test_user' }]) {
    assert.equal(extractLeetCodeUsername(value), '');
  }
});

test('authenticated sync route saves correct stats and fails safely', async () => {
  const originalFetch = global.fetch;
  const originals = [User.findById, Problem.find, Progress.findOne, Progress.findOneAndUpdate, User.find, Progress.aggregate];
  const originalSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'test-only-key-not-used-in-production';
  const userId = 'fixture-student-id';
  let savedUser = { _id: userId, role: 'student', name: 'Fixture Student', leetcodeUsername: '', leetcodeStats: { totalSolved: 0 }, dailyStudy: [], streak: {}, totalStudySeconds: 0 };
  let marked = false;
  User.find = () => ({ select: () => ({ lean: async () => [structuredClone(savedUser), { _id:'fixture-2', name:'Other Student', batch:'IOT', leetcodeStats:{totalSolved:2,easy:2,medium:0,hard:0}, streak:2 }] }) });
  Progress.aggregate = async () => marked ? [{_id:userId,count:1}] : [];
  const requests = [];
  let responseMode = 'ok';

  User.findById = id => {
    assert.equal(id, userId);
    const model = { ...structuredClone(savedUser), async save() { const { save, ...data } = this; savedUser = structuredClone(data); } };
    return { then: (resolve, reject) => Promise.resolve(model).then(resolve, reject), select: () => ({ lean: async () => structuredClone(savedUser) }) };
  };
  Problem.find = () => ({ lean: async () => [{ _id: 'fixture-problem', url: 'https://leetcode.com/problems/two-sum/' }] });
  Progress.findOne = () => ({ lean: async () => marked ? { status: 'solved' } : null });
  Progress.findOneAndUpdate = async (_filter, update) => { assert.equal(update.$set.source, 'leetcode-sync'); marked = true; };

  global.fetch = async (url, options) => {
    if (url !== 'https://leetcode.com/graphql') return originalFetch(url, options);
    const { username } = JSON.parse(options.body).variables;
    requests.push(username);
    if (responseMode === 'rate') return new Response('', { status: 429 });
    if (responseMode === 'missing-user-error') return Response.json({
      errors: [{ message: 'That user does not exist.', path: ['matchedUser'], extensions: { handled: true, skip_sentry: true } }],
      data: { matchedUser: null, recentAcSubmissionList: [] },
    });
    if (responseMode === 'upstream-error') return Response.json({
      errors: [{ message: 'Internal server error', path: ['matchedUser'] }],
      data: { matchedUser: null },
    });
    if (responseMode === 'invalid') return Response.json({ data: { matchedUser: null } });
    const counts = responseMode === 'incomplete' ? [] : [
      { difficulty: 'All', count: 6 }, { difficulty: 'Easy', count: 3 },
      { difficulty: 'Medium', count: 2 }, { difficulty: 'Hard', count: 1 },
    ];
    return Response.json({ data: { matchedUser: { username, submitStatsGlobal: { acSubmissionNum: counts } },
      recentAcSubmissionList: responseMode === 'partial' ? null : [{ titleSlug: 'two-sum', timestamp: '1700000000' }] } });
  };
  const app = express();
  app.use(express.json());
  app.use('/api/profile', profileRoutes);
  const listener = app.listen(0, '127.0.0.1');
  await new Promise(resolve => listener.once('listening', resolve));
  const token = jwt.sign({ id: userId, role: 'student' }, process.env.JWT_SECRET);
  const endpoint = 'http://127.0.0.1:' + listener.address().port + '/api/profile/sync-leetcode';
  const post = async (body, auth = true) => {
    const response = await originalFetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(auth ? { Authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(body) });
    return { status: response.status, body: await response.json() };
  };
  try {
    assert.equal((await post({ leetcodeInput: 'first' }, false)).status, 401);
    assert.equal((await post({ leetcodeInput: 'https://example.com/u/first' })).status, 400);
    assert.equal(requests.length, 0);
    const first = await post({ leetcodeInput: 'https://leetcode.com/u/first/' });
    assert.equal(first.status, 200);
    assert.equal(first.body.user.leetcodeUsername, 'first');
    assert.equal(first.body.user.leetcodeStats.totalSolved, 6);
    assert.equal(first.body.user.leetcodeStats.easy, 3);
    assert.ok(first.body.user.leetcodeStats.lastSynced);
    assert.equal(first.body.syncSummary.autoMarkedCount, 1);
    assert.equal(savedUser.leetcodeUsername, 'first');
    const ranking = await originalFetch(endpoint.replace('sync-leetcode','leaderboard'), {headers:{Authorization:'Bearer '+token}});
    assert.equal(ranking.status,200);
    const ranked = await ranking.json();
    assert.equal(ranked[0].leetcodeStats.totalSolved,6);
    assert.equal(ranked[0].weightedScore,16); // 3 easy + 2*3 medium + 5 hard + 2 roadmap.
    assert.equal(ranked[0].streak,1);
    assert.equal(ranked[1].dept,'IOT');
    assert.equal(first.body.user.passwordHash, undefined);
    // Existing frontend payloads continue to work, and repeated solved problems are not counted twice.
    const second = await post({ leetcodeUsername: 'second', username: 'second' });
    assert.equal(second.status, 200);
    assert.equal(second.body.user.leetcodeUsername, 'second');
    assert.equal(second.body.syncSummary.autoMarkedCount, 0);
    assert.equal((await post({})).body.user.leetcodeUsername, 'second');
    responseMode = 'partial';
    const partial = await post({ username: 'third' });
    assert.equal(partial.status, 200);
    assert.equal(partial.body.syncSummary.recentAvailable, false);
    assert.equal(partial.body.user.leetcodeStats.totalSolved, 6);
    responseMode = 'incomplete';
    assert.equal((await post({ leetcodeInput: 'another' })).status, 502);
    assert.equal(savedUser.leetcodeUsername, 'third');
    assert.equal(savedUser.leetcodeStats.totalSolved, 6);
    responseMode = 'invalid';
    assert.equal((await post({ leetcodeInput: 'unknown' })).status, 404);
    responseMode = 'missing-user-error';
    const missing = await post({ leetcodeInput: 'missing_user' });
    assert.equal(missing.status, 404);
    assert.match(missing.body.error, /user not found/i);
    responseMode = 'upstream-error';
    const unavailable = await post({ leetcodeInput: 'third' });
    assert.equal(unavailable.status, 502);
    assert.equal(savedUser.leetcodeUsername, 'third');
    assert.equal(savedUser.leetcodeStats.totalSolved, 6);
    responseMode = 'rate';
    assert.equal((await post({ leetcodeInput: 'third' })).status, 503);
    assert.deepEqual(requests, ['first', 'second', 'second', 'third', 'another', 'unknown', 'missing_user', 'third', 'third']);
  } finally {
    await new Promise(resolve => listener.close(resolve));
    global.fetch = originalFetch;
    [User.findById, Problem.find, Progress.findOne, Progress.findOneAndUpdate, User.find, Progress.aggregate] = originals;
    if (originalSecret === undefined) delete process.env.JWT_SECRET; else process.env.JWT_SECRET = originalSecret;
  }
});
