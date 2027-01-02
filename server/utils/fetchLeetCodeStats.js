class LeetCodeError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.status = status;
  }
}

function extractLeetCodeUsername(input = '') {
  if (typeof input !== 'string') return '';
  let raw = input.trim().replace(/^@/, '');
  if (/^(?:https?:\/\/)?(?:www\.)?leetcode\.com\//i.test(raw)) {
    try {
      const url = new URL(/^https?:\/\//i.test(raw) ? raw : 'https://' + raw);
      if (!['leetcode.com', 'www.leetcode.com'].includes(url.hostname) || url.username || url.password) return '';
      const parts = url.pathname.split('/').filter(Boolean);
      raw = parts.length === 2 && parts[0] === 'u' ? parts[1] : parts.length === 1 ? parts[0] : '';
      if (['u', 'problems', 'contest', 'explore', 'discuss', 'accounts'].includes(raw.toLowerCase())) return '';
    } catch { return ''; }
  }
  return /^[A-Za-z0-9_-]{1,100}$/.test(raw) ? raw : '';
}

function extractProblemSlug(url = '') {
  const match = String(url).match(/leetcode\.com\/problems\/([^/?#]+)/i);
  return match ? match[1].toLowerCase() : '';
}

async function fetchLeetCodeStats(input) {
  const username = extractLeetCodeUsername(input);
  if (!username) throw new LeetCodeError('Enter a valid LeetCode username or profile URL.', 400);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const query = `
      query getUserProfile($username: String!) {
        matchedUser(username: $username) {
          username
          submitStatsGlobal { acSubmissionNum { difficulty count } }
        }
        recentAcSubmissionList(username: $username, limit: 30) {
          titleSlug
          timestamp
        }
      }
    `;
    const response = await fetch('https://leetcode.com/graphql', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Referer: 'https://leetcode.com/',
        'User-Agent': 'Mozilla/5.0',
      },
      body: JSON.stringify({ query, variables: { username } }),
      signal: controller.signal,
    });
    if (!response.ok) {
      if (response.status === 429) throw new LeetCodeError('LeetCode is rate limiting requests. Try again in a few minutes.', 503);
      throw new LeetCodeError('LeetCode is temporarily unavailable. Please try again later.');
    }
    const payload = await response.json();
    const matched = payload?.data?.matchedUser;
    if (!matched) {
      // LeetCode can send HTTP 200 with a GraphQL error for a missing user.
      // Match only explicit, profile-specific messages; other upstream failures remain retryable.
      const userMissing = Array.isArray(payload?.errors) && payload.errors.some(error =>
        error?.path?.[0] === 'matchedUser' &&
        /^that user does not exist\.?$/i.test(String(error.message).trim())
      );
      if (userMissing) {
        throw new LeetCodeError('LeetCode user not found. Check your username or profile URL.', 404);
      }
      if (payload?.errors?.length || !payload?.data || !('matchedUser' in payload.data)) {
        throw new LeetCodeError('LeetCode did not return profile data. Please try again later.');
      }
      throw new LeetCodeError('LeetCode user not found. Check your username or profile URL.', 404);
    }
    const entries = matched.submitStatsGlobal?.acSubmissionNum;
    if (!Array.isArray(entries)) throw new LeetCodeError('LeetCode did not return solved counts. Your previous stats were kept.');
    const counts = {};
    for (const item of entries) {
      if (['All', 'Easy', 'Medium', 'Hard'].includes(item?.difficulty) && Number.isInteger(item.count) && item.count >= 0) {
        counts[item.difficulty] = item.count;
      }
    }
    if (!['All', 'Easy', 'Medium', 'Hard'].every(key => Number.isInteger(counts[key]))) {
      throw new LeetCodeError('LeetCode returned incomplete solved counts. Your previous stats were kept.');
    }
    const recentAvailable = Array.isArray(payload?.data?.recentAcSubmissionList);
    const recentAc = recentAvailable ? payload.data.recentAcSubmissionList : [];
    return {
      username: extractLeetCodeUsername(matched.username) || username,
      stats: {
        totalSolved: counts.All,
        easy: counts.Easy,
        medium: counts.Medium,
        hard: counts.Hard,
        lastSynced: new Date(),
      },
      recentAc,
      recentAvailable,
    };
  } catch (error) {
    if (error instanceof LeetCodeError) throw error;
    if (controller.signal.aborted) throw new LeetCodeError('LeetCode took too long to respond. Please try again.', 504);
    throw new LeetCodeError('Could not reach LeetCode. Please try again later.');
  } finally {
    clearTimeout(timeout);
  }
}

module.exports = { fetchLeetCodeStats, extractLeetCodeUsername, extractProblemSlug, LeetCodeError };
