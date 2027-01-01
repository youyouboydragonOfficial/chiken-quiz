const STORAGE_KEY = 'chiken_quiz_state_v1';

export const HINT_COST_1 = 15;
export const HINT_COST_2 = 30;
export const INITIAL_KP = 60; // 初回から少しずつヒント機能を試せる初期ポイント

export function createDefaultState() {
  return {
    version: 1,
    kp: INITIAL_KP,
    theme: 'light',
    sound: true,
    stats: {
      totalAnswered: 0,
      totalCorrect: 0,
      totalEarnedKp: INITIAL_KP,
      totalSpentKp: 0,
      currentStreak: 0,
      bestStreak: 0,
      hintsUsed: 0,
      adPromptClicks: 0,
      dailyCompletedDates: [],
    },
    genreStats: {},
    diffStats: {
      1: { answered: 0, correct: 0 },
      2: { answered: 0, correct: 0 },
      3: { answered: 0, correct: 0 },
    },
    timingStats: { totalSec: 0, count: 0 },
    wrongIds: [],
    seenIds: [],
    ledger: [
      {
        at: new Date().toISOString(),
        delta: INITIAL_KP,
        reason: '初回登録ボーナス',
      },
    ],
    history: [],
    unlockedAchievements: [],
    dailyHeroAnswers: {},
    passedGrades: {},
    passedCerts: {},
    recentCertIds: {},
    recentUltraIds: [],
    dailyActivity: {},
    bookmarks: [],
    inProgressSession: null,
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    const base = createDefaultState();
    return {
      ...base,
      ...parsed,
      stats: { ...base.stats, ...(parsed.stats || {}) },
      genreStats: parsed.genreStats || {},
      diffStats: {
        1: { answered: 0, correct: 0, ...(parsed.diffStats?.[1] || {}) },
        2: { answered: 0, correct: 0, ...(parsed.diffStats?.[2] || {}) },
        3: { answered: 0, correct: 0, ...(parsed.diffStats?.[3] || {}) },
      },
      timingStats: {
        totalSec: Number(parsed.timingStats?.totalSec) || 0,
        count: Number(parsed.timingStats?.count) || 0,
      },
      wrongIds: Array.isArray(parsed.wrongIds) ? parsed.wrongIds : [],
      seenIds: Array.isArray(parsed.seenIds) ? parsed.seenIds : [],
      ledger: Array.isArray(parsed.ledger) ? parsed.ledger : base.ledger,
      history: Array.isArray(parsed.history) ? parsed.history : [],
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements) ? parsed.unlockedAchievements : [],
      dailyHeroAnswers: parsed.dailyHeroAnswers || {},
      passedGrades: parsed.passedGrades || {},
      passedCerts: parsed.passedCerts || {},
      recentCertIds: parsed.recentCertIds || {},
      recentUltraIds: Array.isArray(parsed.recentUltraIds) ? parsed.recentUltraIds : [],
      dailyActivity: parsed.dailyActivity || {},
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      inProgressSession: parsed.inProgressSession || null,
    };
  } catch {
    return createDefaultState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ストレージ容量超過時は無視
  }
}

export function addKp(state, amount, reason) {
  if (amount === 0) return;
  state.kp = Math.max(0, state.kp + amount);
  if (amount > 0) {
    state.stats.totalEarnedKp += amount;
  } else {
    state.stats.totalSpentKp += Math.abs(amount);
  }
  state.ledger.unshift({
    at: new Date().toISOString(),
    delta: amount,
    reason,
  });
  if (state.ledger.length > 80) {
    state.ledger.length = 80;
  }
}

export function recordQuestionResult(state, question, isCorrect, elapsedSec = 0) {
  state.stats.totalAnswered += 1;
  const today = getTodayKey();
  if (!state.dailyActivity) state.dailyActivity = {};
  state.dailyActivity[today] = (state.dailyActivity[today] || 0) + 1;
  if (!state.seenIds.includes(question.id)) {
    state.seenIds.push(question.id);
  }
  if (!state.genreStats[question.genre]) {
    state.genreStats[question.genre] = { answered: 0, correct: 0 };
  }
  state.genreStats[question.genre].answered += 1;

  if (!state.diffStats) {
    state.diffStats = { 1: { answered: 0, correct: 0 }, 2: { answered: 0, correct: 0 }, 3: { answered: 0, correct: 0 } };
  }
  const dKey = [1, 2, 3].includes(question.difficulty) ? question.difficulty : 2;
  if (!state.diffStats[dKey]) state.diffStats[dKey] = { answered: 0, correct: 0 };
  state.diffStats[dKey].answered += 1;

  if (Number.isFinite(elapsedSec) && elapsedSec > 0) {
    if (!state.timingStats) state.timingStats = { totalSec: 0, count: 0 };
    state.timingStats.totalSec += Math.min(180, Math.max(0.5, elapsedSec));
    state.timingStats.count += 1;
  }

  if (isCorrect) {
    state.stats.totalCorrect += 1;
    state.stats.currentStreak += 1;
    if (state.stats.currentStreak > state.stats.bestStreak) {
      state.stats.bestStreak = state.stats.currentStreak;
    }
    state.genreStats[question.genre].correct += 1;
    state.diffStats[dKey].correct += 1;
    state.wrongIds = state.wrongIds.filter((id) => id !== question.id);
  } else {
    state.stats.currentStreak = 0;
    if (!state.wrongIds.includes(question.id)) {
      state.wrongIds.push(question.id);
    }
  }
}

export function getTodayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function resetState() {
  const fresh = createDefaultState();
  saveState(fresh);
  return fresh;
}
