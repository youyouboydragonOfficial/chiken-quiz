import { FIELDS, GENRES, GENRE_MAP } from '../data/genres.js';
import { ALL_QUESTIONS, QUESTION_MAP, getQuestionsByGenre } from '../data/questions.js';
import { ENCYCLOPEDIA_ARTICLES } from '../data/encyclopedia.js';
import { EXAM_GRADES, EXAM_GRADE_MAP, getHighestPassedGrade, generateReceiptCode } from '../data/grades.js';
import { SITE_CONFIG } from '../data/config.js';
import { icon, brandEmblem } from './icons.js';
import {
  HINT_COST_1,
  HINT_COST_2,
  loadState,
  saveState,
  addKp,
  recordQuestionResult,
  getTodayKey,
  resetState,
} from './storage.js';
import { ACHIEVEMENTS, computeGrade, computeRankTitle } from './achievements.js';
import { buildXIntentUrl, buildXShareText, generateScoreCardDataUrl } from './share.js';

const MODE_LABELS = {
  standard: '通常演習',
  study: 'じっくり解説',
  speed: '早押し20秒',
  daily: '今日の総合30問',
  weak: '弱点復習',
  bookmark: 'しおり復習',
  exam: '模擬検定',
};

const DIFF_LABELS = {
  1: '基礎',
  2: '標準',
  3: '応用・難問',
};

const KEY_LABELS = ['A', 'B', 'C', 'D'];

let state = loadState();
let currentView = 'home';
let selectedField = 'all';
let selectedDifficulty = 'all';
let selectedMode = 'standard';
let selectedCount = '20';
let searchQuery = '';
let activeArticleId = ENCYCLOPEDIA_ARTICLES[0].id;

let session = null;
let timerInterval = null;
let audioCtx = null;
let lastResultDataUrl = '';
let turnstileWidgetId = null;
let turnstileToken = '';

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// バッククォート囲みだけを安全に <code> へ変換（XSS対策のため先に escapeHtml）
function formatRichText(str) {
  return escapeHtml(str).replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>');
}

function seededRandom(seedStr) {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i += 1) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(arr, rand = Math.random) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function playTone(type) {
  if (!state.sound) return;
  try {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.type = 'triangle';

    if (type === 'correct') {
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.08);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.start(now);
      osc.stop(now + 0.29);
    } else if (type === 'wrong') {
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.setValueAtTime(185, now + 0.1);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.start(now);
      osc.stop(now + 0.29);
    } else {
      osc.frequency.setValueAtTime(440, now);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.13);
    }
  } catch {
    // 効果音非対応環境は無視
  }
}

function showToast(message) {
  const region = document.getElementById('toast-region');
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  region.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 3000);
}

function formatDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${d.getFullYear()}/${m}/${day} ${hh}:${mm}`;
}

function applyTheme() {
  document.documentElement.setAttribute('data-theme', state.theme || 'light');
  const btn = document.getElementById('theme-toggle');
  if (btn) {
    btn.innerHTML = icon(state.theme === 'dark' ? 'sun' : 'moon');
    btn.setAttribute('title', state.theme === 'dark' ? 'ライトテーマへ切替' : 'ダークテーマへ切替');
  }
}

function updateSoundButton() {
  const btn = document.getElementById('sound-toggle');
  if (!btn) return;
  btn.innerHTML = icon(state.sound ? 'volumeOn' : 'volumeOff');
  btn.setAttribute('title', state.sound ? '効果音をオフにする' : '効果音をオンにする');
}

function updateHeaderStats() {
  const kpEl = document.getElementById('header-kp');
  if (kpEl) kpEl.textContent = state.kp.toLocaleString('ja-JP');
  const quizBalance = document.getElementById('quiz-kp-balance');
  if (quizBalance) quizBalance.textContent = state.kp.toLocaleString('ja-JP');

  const acc = state.stats.totalAnswered > 0
    ? Math.round((state.stats.totalCorrect / state.stats.totalAnswered) * 100)
    : null;
  const highest = getHighestPassedGrade(state.passedGrades);
  const heroGrade = document.getElementById('hero-passed-grade');
  if (heroGrade) {
    heroGrade.textContent = highest ? `${highest.name} 合格` : '未取得';
  }
  const heroAcc = document.getElementById('hero-accuracy');
  if (heroAcc) {
    heroAcc.textContent = acc !== null ? `${acc}%` : '未記録';
  }
  const weakBadge = document.getElementById('weak-count-badge');
  if (weakBadge) {
    weakBadge.textContent = String(state.wrongIds.length);
  }
  const bmBadge = document.getElementById('bookmark-count-badge');
  if (bmBadge) {
    bmBadge.textContent = String((state.bookmarks || []).length);
  }
  const recordsBmCount = document.getElementById('records-bm-count');
  if (recordsBmCount) {
    recordsBmCount.textContent = String((state.bookmarks || []).length);
  }
  const gCount = document.getElementById('stat-genre-count');
  if (gCount) gCount.textContent = `${GENRES.length}分野`;
  const qCount = document.getElementById('stat-question-count');
  if (qCount) qCount.textContent = `${ALL_QUESTIONS.length.toLocaleString('ja-JP')}問`;
  const leadCount = document.getElementById('hero-lead-count');
  if (leadCount) leadCount.textContent = `${ALL_QUESTIONS.length.toLocaleString('ja-JP')}問`;
}

function stopTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function shuffleQuestionChoices(q, rand = Math.random) {
  // 「どれも同じ」など末尾に置くべき選択肢がある場合は位置を維持
  if (q.choices.some((c) => /^どれも/.test(c))) {
    return q;
  }
  const indexed = q.choices.map((text, idx) => ({ text, isCorrect: idx === q.answer }));
  const mixed = shuffle(indexed, rand);
  return {
    ...q,
    choices: mixed.map((item) => item.text),
    answer: mixed.findIndex((item) => item.isCorrect),
  };
}

function navigate(viewName) {
  stopTimer();
  currentView = viewName;
  document.querySelectorAll('.view').forEach((v) => {
    const active = v.id === `view-${viewName}`;
    v.hidden = !active;
    v.classList.toggle('is-active', active);
  });

  document.querySelectorAll('.nav-link').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.nav === viewName);
  });

  const drawer = document.getElementById('mobile-drawer');
  const menuBtn = document.getElementById('mobile-menu-btn');
  if (drawer && !drawer.hidden) {
    drawer.hidden = true;
    menuBtn?.setAttribute('aria-expanded', 'false');
  }

  if (viewName === 'home') {
    updateHeaderStats();
    renderExamGrid();
    renderGenreGrid();
  } else if (viewName === 'encyclopedia') {
    renderEncyclopedia();
  } else if (viewName === 'records') {
    renderRecords();
  } else if (viewName === 'contact') {
    ensureTurnstileWidget();
  }

  window.scrollTo({ top: 0, behavior: 'instant' });
}

/* ---------- Home Rendering ---------- */
function renderHeroDailyQuestion() {
  const container = document.getElementById('hero-daily-card');
  if (!container) return;
  const today = getTodayKey();
  const rand = seededRandom(`hero-${today}`);
  const rawPicked = ALL_QUESTIONS[Math.floor(rand() * ALL_QUESTIONS.length)];
  const picked = shuffleQuestionChoices(rawPicked, rand);
  const genre = GENRE_MAP[picked.genre];
  const answeredRecord = state.dailyHeroAnswers[today];

  const choicesHtml = picked.choices
    .map((c, idx) => {
      let cls = 'daily-choice-btn';
      let disabled = '';
      if (answeredRecord !== undefined) {
        disabled = 'disabled';
        if (idx === picked.answer) cls += ' is-correct';
        else if (idx === answeredRecord.selected) cls += ' is-wrong';
      }
      return `<button type="button" class="${cls}" data-hero-choice="${idx}" ${disabled}>${escapeHtml(KEY_LABELS[idx])}. ${escapeHtml(c)}</button>`;
    })
    .join('');

  let noteHtml = '';
  if (answeredRecord !== undefined) {
    const isOk = answeredRecord.selected === picked.answer;
    noteHtml = `
      <div class="daily-result-note">
        <strong>${isOk ? '正解です！' : '惜しい！不正解です。'}</strong>
        ${escapeHtml(picked.explanation)}
      </div>`;
  }

  container.innerHTML = `
    <div class="daily-card-head">
      <span class="daily-badge">今日の1問</span>
      <span class="daily-genre-label">${escapeHtml(genre ? genre.shortName : '')} / ${escapeHtml(DIFF_LABELS[picked.difficulty])}</span>
    </div>
    <p class="daily-question">${escapeHtml(picked.question)}</p>
    ${picked.scenario ? `<div class="scenario-box"><p class="scenario-text">${escapeHtml(picked.scenario)}</p></div>` : ''}
    <div class="daily-choices">${choicesHtml}</div>
    ${noteHtml}
  `;

  if (answeredRecord === undefined) {
    container.querySelectorAll('[data-hero-choice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.heroChoice);
        const isCorrect = idx === picked.answer;
        state.dailyHeroAnswers[today] = { questionId: picked.id, selected: idx };
        recordQuestionResult(state, picked, isCorrect);
        if (isCorrect) {
          addKp(state, 15, `今日の1問 正解（${picked.id}）`);
          playTone('correct');
          showToast('今日の1問に正解！ +15 KP を獲得しました。');
        } else {
          playTone('wrong');
        }
        checkNewAchievements();
        saveState(state);
        updateHeaderStats();
        renderGenreGrid();
        renderHeroDailyQuestion();
      });
    });
  }
}

function renderFieldTabs() {
  const tabs = document.getElementById('field-tabs');
  if (!tabs) return;
  tabs.innerHTML = FIELDS.map((f) => {
    const cnt = f.id === 'all' ? GENRES.length : GENRES.filter((g) => g.field === f.id).length;
    return `
    <button type="button" role="tab" aria-selected="${selectedField === f.id}" class="filter-tab ${selectedField === f.id ? 'is-active' : ''}" data-field="${f.id}">
      ${escapeHtml(f.label)} <span class="tab-count">${cnt}</span>
    </button>
  `;
  }).join('');

  tabs.querySelectorAll('[data-field]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedField = btn.dataset.field;
      renderFieldTabs();
      renderGenreGrid();
    });
  });
}

function renderGenreGrid() {
  const grid = document.getElementById('genre-grid');
  const empty = document.getElementById('genre-empty');
  if (!grid || !empty) return;

  const q = searchQuery.trim().toLowerCase();
  const filtered = GENRES.filter((g) => {
    if (selectedField !== 'all' && g.field !== selectedField) return false;
    if (q) {
      const hay = `${g.name} ${g.shortName} ${g.description} ${g.tags.join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (filtered.length === 0) {
    grid.innerHTML = '';
    empty.hidden = false;
    return;
  }
  empty.hidden = true;

  grid.innerHTML = filtered.map((g) => {
    const genreQs = getQuestionsByGenre(g.id);
    const matchingQs = selectedDifficulty === 'all'
      ? genreQs
      : genreQs.filter((item) => String(item.difficulty) === selectedDifficulty);
    const gs = state.genreStats[g.id] || { answered: 0, correct: 0 };
    const seenInGenre = genreQs.filter((item) => state.seenIds.includes(item.id)).length;
    const progressPct = genreQs.length > 0 ? Math.round((seenInGenre / genreQs.length) * 100) : 0;
    const accText = gs.answered > 0 ? `正答率 ${Math.round((gs.correct / gs.answered) * 100)}%` : '未挑戦';

    return `
      <button type="button" class="genre-card" data-start-genre="${g.id}">
        <div class="genre-card-top">
          <div class="genre-icon-box" style="color:${g.accent}">${icon(g.icon)}</div>
          <span class="genre-count">${matchingQs.length}問対象</span>
        </div>
        <h3 class="genre-name">${escapeHtml(g.name)}</h3>
        <p class="genre-desc">${escapeHtml(g.description)}</p>
        <div class="genre-progress-wrap">
          <div class="genre-progress-meta">
            <span>踏破 ${seenInGenre}/${genreQs.length}問</span>
            <span>${accText}</span>
          </div>
          <div class="mini-bar"><div class="mini-bar-fill" style="width:${progressPct}%; background:${g.accent}"></div></div>
        </div>
      </button>
    `;
  }).join('');

  grid.querySelectorAll('[data-start-genre]').forEach((btn) => {
    btn.addEventListener('click', () => {
      startQuiz({ genreId: btn.dataset.startGenre, mode: selectedMode });
    });
  });
}

function renderHomeArticles() {
  const grid = document.getElementById('home-article-grid');
  if (!grid) return;
  grid.innerHTML = ENCYCLOPEDIA_ARTICLES.slice(0, 3).map((a) => `
    <button type="button" class="article-card" data-open-article="${a.id}">
      <div class="article-card-meta">
        <span>${escapeHtml(a.category)}</span>
        <span>${escapeHtml(a.readTime)}</span>
      </div>
      <h3 class="article-card-title">${escapeHtml(a.title)}</h3>
      <p class="article-card-lead">${escapeHtml(a.lead)}</p>
    </button>
  `).join('');

  grid.querySelectorAll('[data-open-article]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeArticleId = btn.dataset.openArticle;
      navigate('encyclopedia');
    });
  });
}

/* ---------- Quiz Engine ---------- */
function buildQuestionPool(genreId, mode) {
  if (mode === 'bookmark') {
    const list = (state.bookmarks || []).map((id) => QUESTION_MAP[id]).filter(Boolean);
    const maxB = selectedCount === 'all' ? list.length : Math.min(list.length, Number(selectedCount) || 30);
    return shuffle(list).slice(0, maxB).map((q) => shuffleQuestionChoices(q));
  }

  if (mode === 'weak') {
    const list = state.wrongIds.map((id) => QUESTION_MAP[id]).filter(Boolean);
    const maxW = selectedCount === 'all' ? list.length : Math.min(list.length, Number(selectedCount) || 30);
    return shuffle(list).slice(0, maxW).map((q) => shuffleQuestionChoices(q));
  }

  if (mode === 'daily') {
    const rand = seededRandom(`daily-set-${getTodayKey()}`);
    return shuffle(ALL_QUESTIONS, rand).slice(0, 30).map((q) => shuffleQuestionChoices(q, rand));
  }

  let pool = genreId === 'mixed' ? [...ALL_QUESTIONS] : getQuestionsByGenre(genreId);
  if (selectedDifficulty !== 'all') {
    const filtered = pool.filter((q) => String(q.difficulty) === selectedDifficulty);
    if (filtered.length > 0) pool = filtered;
  }

  // 未解答問題を優先して並べ、各問題の選択肢順をシャッフルして偏りをなくす
  const unseen = shuffle(pool.filter((q) => !state.seenIds.includes(q.id)));
  const seen = shuffle(pool.filter((q) => state.seenIds.includes(q.id)));
  const ordered = [...unseen, ...seen];

  if (selectedCount === 'all') {
    // 総合（mixed）の全問は最大100問までに抑えてブラウザ負荷を安定化
    const cap = genreId === 'mixed' ? 100 : ordered.length;
    return ordered.slice(0, cap).map((q) => shuffleQuestionChoices(q));
  }
  const count = Number(selectedCount) || 20;
  return ordered.slice(0, Math.min(ordered.length, count)).map((q) => shuffleQuestionChoices(q));
}

function getHintCosts(question) {
  if (question.difficulty === 1) return { h1: 10, h2: 20 };
  if (question.difficulty === 3) return { h1: 15, h2: 30 };
  return { h1: HINT_COST_1, h2: HINT_COST_2 };
}

function startQuiz({ genreId, mode }) {
  const pool = buildQuestionPool(genreId, mode);
  if (pool.length === 0) {
    if (mode === 'weak') {
      showToast('復習する誤答問題がまだありません。先にクイズへ挑戦しましょう。');
      return;
    }
    if (mode === 'bookmark') {
      showToast('しおり保存した問題がまだありません。クイズ画面右上から保存できます。');
      return;
    }
    showToast('該当する問題が見つかりませんでした。');
    return;
  }

  const genreLabel = mode === 'weak'
    ? '弱点復習セレクション'
    : mode === 'bookmark'
      ? 'しおり復習セレクション'
      : mode === 'daily'
      ? `今日の総合テスト（${getTodayKey()}）`
      : genreId === 'mixed'
        ? `全${GENRES.length}ジャンル総合テスト`
        : GENRE_MAP[genreId]?.name || 'クイズ';

  session = {
    genreId,
    genreLabel,
    mode,
    questions: pool,
    index: 0,
    correctCount: 0,
    earnedKp: 0,
    spentKp: 0,
    streak: 0,
    bestStreak: 0,
    answered: false,
    unlockedHints: { 1: false, 2: false, ad: false },
    records: [],
    prevAchievements: new Set(state.unlockedAchievements),
  };

  navigate('quiz');
  renderCurrentQuestion();
}

function renderExamGrid() {
  const grid = document.getElementById('exam-grid');
  if (!grid) return;
  grid.innerHTML = EXAM_GRADES.map((g) => {
    const rec = state.passedGrades?.[g.id];
    const passed = Boolean(rec?.passed);
    const timeText = g.timeLimitSec > 0 ? `目安 ${Math.round(g.timeLimitSec / 60)}分` : '時間制限なし';
    const statusText = passed
      ? `合格（最高${rec.bestRate}%）`
      : rec?.attempts
        ? `最高 ${rec.bestRate}%`
        : '未受験';
    return `
      <button type="button" class="exam-card ${passed ? 'is-passed' : ''}" data-start-exam="${g.id}">
        <div class="exam-card-head">
          <span class="exam-name">${escapeHtml(g.name)}</span>
          <span class="exam-status ${passed ? 'is-passed' : ''}">${escapeHtml(statusText)}</span>
        </div>
        <div class="exam-subtitle">${escapeHtml(g.subtitle)}</div>
        <p class="exam-desc">${escapeHtml(g.description)}</p>
        <div class="exam-specs">
          <span>${g.questionCount}問</span>
          <span>${timeText}</span>
          <span>合格 ${g.passRate}%以上</span>
        </div>
      </button>
    `;
  }).join('');

  grid.querySelectorAll('[data-start-exam]').forEach((btn) => {
    btn.addEventListener('click', () => startExamGrade(btn.dataset.startExam));
  });
}

function buildExamQuestions(examGrade) {
  const n = examGrade.questionCount;
  const c1 = Math.round(n * examGrade.diffWeights[1]);
  const c2 = Math.round(n * examGrade.diffWeights[2]);
  const c3 = Math.max(0, n - c1 - c2);

  const pickDiff = (diff, count, usedIds) => {
    const pool = shuffle(ALL_QUESTIONS.filter((q) => q.difficulty === diff && !usedIds.has(q.id)));
    const selected = pool.slice(0, count);
    selected.forEach((q) => usedIds.add(q.id));
    return selected;
  };

  const used = new Set();
  const picked = [
    ...pickDiff(1, c1, used),
    ...pickDiff(2, c2, used),
    ...pickDiff(3, c3, used),
  ];
  if (picked.length < n) {
    const rest = shuffle(ALL_QUESTIONS.filter((q) => !used.has(q.id))).slice(0, n - picked.length);
    picked.push(...rest);
  }
  return shuffle(picked).map((q) => shuffleQuestionChoices(q));
}

function startExamGrade(gradeId) {
  const exam = EXAM_GRADE_MAP[gradeId];
  if (!exam) return;
  const pool = buildExamQuestions(exam);
  session = {
    genreId: `exam:${exam.id}`,
    genreLabel: `${exam.name}（${exam.subtitle}）`,
    mode: 'exam',
    exam,
    receiptCode: generateReceiptCode(),
    examRemainingSec: exam.timeLimitSec || 0,
    questions: pool,
    index: 0,
    correctCount: 0,
    earnedKp: 0,
    spentKp: 0,
    streak: 0,
    bestStreak: 0,
    answered: false,
    unlockedHints: { 1: false, 2: false, ad: false },
    records: [],
    prevAchievements: new Set(state.unlockedAchievements),
  };
  navigate('quiz');
  renderCurrentQuestion();
}

function formatClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function startTimerIfNeeded() {
  stopTimer();
  const timerEl = document.getElementById('quiz-timer');
  if (!session) {
    if (timerEl) timerEl.hidden = true;
    return;
  }

  if (session.mode === 'exam' && session.exam && session.exam.timeLimitSec > 0) {
    timerEl.hidden = false;
    timerEl.textContent = formatClock(session.examRemainingSec);
    timerEl.classList.toggle('is-low', session.examRemainingSec <= 30);
    timerInterval = setInterval(() => {
      session.examRemainingSec -= 1;
      timerEl.textContent = formatClock(session.examRemainingSec);
      timerEl.classList.toggle('is-low', session.examRemainingSec <= 30);
      if (session.examRemainingSec <= 0) {
        stopTimer();
        // 時間終了時は残り未解答を不正解として採点終了
        for (let i = session.index; i < session.questions.length; i += 1) {
          if (i === session.index && session.answered) continue;
          const q = session.questions[i];
          recordQuestionResult(state, q, false);
          session.records.push({ question: q, selectedIdx: -1, isCorrect: false, isTimeout: true, gained: 0 });
        }
        finishSession();
      }
    }, 1000);
    return;
  }

  if (session.mode !== 'speed') {
    if (timerEl) timerEl.hidden = true;
    return;
  }
  let remaining = 20;
  timerEl.hidden = false;
  timerEl.textContent = `${remaining}s`;
  timerEl.classList.remove('is-low');

  timerInterval = setInterval(() => {
    remaining -= 1;
    timerEl.textContent = `${remaining}s`;
    timerEl.classList.toggle('is-low', remaining <= 5);
    if (remaining <= 0) {
      stopTimer();
      handleAnswer(-1, 0);
    }
  }, 1000);
}

function renderCbtNavStrip() {
  const strip = document.getElementById('cbt-nav-strip');
  if (!strip || !session) return;
  strip.innerHTML = session.questions.map((_, i) => {
    const rec = session.records[i];
    let cls = 'cbt-dot';
    if (rec) cls += rec.isCorrect ? ' is-ok' : ' is-ng';
    else if (i === session.index) cls += ' is-current';
    return `<span class="${cls}" aria-label="第${i + 1}問">${i + 1}</span>`;
  }).join('');
}

function updateBookmarkButton() {
  const btn = document.getElementById('btn-toggle-bookmark');
  if (!btn || !session) return;
  const q = session.questions[session.index];
  const saved = (state.bookmarks || []).includes(q.id);
  btn.classList.toggle('is-saved', saved);
  btn.innerHTML = `${icon(saved ? 'bookmarkFilled' : 'bookmark')}<span>${saved ? '保存済み' : 'しおり'}</span>`;
  btn.setAttribute('aria-pressed', String(saved));
}

function toggleCurrentBookmark() {
  if (!session) return;
  if (!Array.isArray(state.bookmarks)) state.bookmarks = [];
  const q = session.questions[session.index];
  const idx = state.bookmarks.indexOf(q.id);
  if (idx >= 0) {
    state.bookmarks.splice(idx, 1);
    showToast('しおりを解除しました。');
  } else {
    state.bookmarks.push(q.id);
    showToast('この問題をしおりに保存しました。');
  }
  checkNewAchievements();
  saveState(state);
  updateHeaderStats();
  updateBookmarkButton();
}

function renderCurrentQuestion() {
  if (!session) return;
  const q = session.questions[session.index];
  session.answered = false;
  session.unlockedHints = { 1: false, 2: false, ad: false };
  session.questionStartAt = Date.now();

  renderCbtNavStrip();
  updateBookmarkButton();

  document.getElementById('quiz-genre-label').textContent = session.genreLabel;
  document.getElementById('quiz-mode-label').textContent = MODE_LABELS[session.mode] || session.mode;
  document.getElementById('quiz-progress-text').textContent = `${session.index + 1} / ${session.questions.length}`;

  const streakEl = document.getElementById('quiz-streak-text');
  if (session.streak >= 2) {
    streakEl.hidden = false;
    streakEl.textContent = `${session.streak}連続`;
  } else {
    streakEl.hidden = true;
  }

  const pct = (session.index / session.questions.length) * 100;
  document.getElementById('quiz-progress-fill').style.transform = `scaleX(${pct / 100})`;
  document.getElementById('quiz-progress-fill').style.width = '100%';

  document.getElementById('q-difficulty').textContent = DIFF_LABELS[q.difficulty] || '標準';
  document.getElementById('q-type').textContent = q.type || '知識';
  document.getElementById('q-id').textContent = `ID: ${q.id}`;
  document.getElementById('q-text').innerHTML = formatRichText(q.question);

  const scenarioBox = document.getElementById('q-scenario');
  if (q.scenario) {
    scenarioBox.hidden = false;
    document.getElementById('q-scenario-text').innerHTML = formatRichText(q.scenario);
  } else {
    scenarioBox.hidden = true;
  }

  const choicesGrid = document.getElementById('choices-grid');
  choicesGrid.innerHTML = q.choices.map((text, idx) => `
    <button type="button" class="choice-btn" data-choice="${idx}">
      <span class="choice-key">${KEY_LABELS[idx]}</span>
      <span>${formatRichText(text)}</span>
    </button>
  `).join('');

  choicesGrid.querySelectorAll('[data-choice]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (session.answered) return;
      const elapsedSec = (Date.now() - session.questionStartAt) / 1000;
      handleAnswer(Number(btn.dataset.choice), elapsedSec);
    });
  });

  // Reset Hint Panel
  const costs = getHintCosts(q);
  document.getElementById('quiz-kp-balance').textContent = state.kp.toLocaleString('ja-JP');
  document.getElementById('hint-cost-1-label').textContent = `${costs.h1} KP で解放`;
  document.getElementById('hint-cost-2-label').textContent = `${costs.h2} KP で解放`;

  const h1Btn = document.getElementById('btn-unlock-hint-1');
  const h2Btn = document.getElementById('btn-unlock-hint-2');
  const hAdBtn = document.getElementById('btn-unlock-hint-ad');
  h1Btn.style.display = '';
  h1Btn.hidden = false;
  h1Btn.disabled = false;
  h1Btn.textContent = '解放する';
  h2Btn.style.display = '';
  h2Btn.hidden = false;
  h2Btn.disabled = false;
  h2Btn.textContent = '解放する';
  hAdBtn.style.display = '';
  hAdBtn.hidden = false;
  hAdBtn.disabled = false;
  hAdBtn.textContent = '広告枠を見る';

  document.getElementById('hint-text-1').hidden = true;
  document.getElementById('hint-text-2').hidden = true;
  document.getElementById('hint-text-ad').hidden = true;
  document.getElementById('hint-list').hidden = true;
  document.getElementById('hint-toggle-btn').setAttribute('aria-expanded', 'false');
  document.getElementById('hint-panel').hidden = false;

  document.getElementById('feedback-panel').hidden = true;

  startTimerIfNeeded();
}

function unlockHint(level) {
  if (!session || session.answered) return;
  const q = session.questions[session.index];
  if (session.unlockedHints[level]) return;

  if (level === 1 || level === 2) {
    const costs = getHintCosts(q);
    const cost = level === 1 ? costs.h1 : costs.h2;
    if (state.kp < cost) {
      showToast(`ポイントが足りません（必要: ${cost} KP / 保有: ${state.kp} KP）。正解するとポイントが貯まります。`);
      return;
    }
    addKp(state, -cost, `ヒント${level}解放（${q.id}）`);
    state.stats.hintsUsed += 1;
    session.spentKp += cost;
    session.unlockedHints[level] = true;
    saveState(state);
    updateHeaderStats();
    playTone('click');

    const textEl = document.getElementById(`hint-text-${level}`);
    textEl.innerHTML = formatRichText(level === 1 ? q.hint1 : q.hint2);
    textEl.hidden = false;
    const btn = document.getElementById(`btn-unlock-hint-${level}`);
    btn.style.display = 'none';
    checkNewAchievements();
  }
}

function openAdModal() {
  if (!session || session.answered) return;
  if (session.unlockedHints.ad) return;
  const modal = document.getElementById('ad-modal');
  modal.hidden = false;
  document.getElementById('ad-modal-preview').focus();
}

function closeAdModal() {
  document.getElementById('ad-modal').hidden = true;
}

function revealAdPreviewHint() {
  closeAdModal();
  if (!session || session.answered) return;
  const q = session.questions[session.index];
  session.unlockedHints.ad = true;
  state.stats.adPromptClicks += 1;
  saveState(state);

  const textEl = document.getElementById('hint-text-ad');
  textEl.innerHTML = `【確認用プレビュー】${formatRichText(q.hintDeep)}`;
  textEl.hidden = false;
  document.getElementById('btn-unlock-hint-ad').style.display = 'none';
  showToast('広告機能は実装未定のため、確認用プレビューを表示しました。');
}

function handleAnswer(selectedIdx, elapsedSec) {
  if (!session || session.answered) return;
  stopTimer();
  session.answered = true;

  const q = session.questions[session.index];
  const isCorrect = selectedIdx === q.answer;
  const isTimeout = selectedIdx === -1;

  recordQuestionResult(state, q, isCorrect);

  let gained = 0;
  let breakdown = '';
  if (isCorrect) {
    session.correctCount += 1;
    session.streak += 1;
    if (session.streak > session.bestStreak) session.bestStreak = session.streak;

    const baseKp = q.difficulty === 1 ? 15 : q.difficulty === 2 ? 25 : 35;
    const streakBonus = session.streak >= 3 ? Math.min(20, (session.streak - 2) * 5) : 0;
    const speedBonus = session.mode === 'speed' && elapsedSec > 0 && elapsedSec <= 8 ? 10 : 0;
    gained = baseKp + streakBonus + speedBonus;
    addKp(state, gained, `正解ボーナス（${q.id}）`);
    session.earnedKp += gained;

    const parts = [`基本+${baseKp}`];
    if (streakBonus) parts.push(`連続+${streakBonus}`);
    if (speedBonus) parts.push(`早押し+${speedBonus}`);
    breakdown = `+${gained} KP（${parts.join(' / ')}）`;
    playTone('correct');
  } else {
    session.streak = 0;
    breakdown = '+0 KP';
    playTone('wrong');
  }

  session.records.push({
    question: q,
    selectedIdx,
    isCorrect,
    isTimeout,
    gained,
  });

  checkNewAchievements();
  saveState(state);
  updateHeaderStats();
  renderCbtNavStrip();

  // Choice visual state
  document.querySelectorAll('#choices-grid .choice-btn').forEach((btn, idx) => {
    btn.disabled = true;
    if (idx === q.answer) {
      btn.classList.add('is-correct');
    } else if (idx === selectedIdx && !isCorrect) {
      btn.classList.add('is-wrong');
    } else {
      btn.classList.add('is-dimmed');
    }
  });

  // Hide hint action buttons after answering
  document.getElementById('btn-unlock-hint-1').disabled = true;
  document.getElementById('btn-unlock-hint-2').disabled = true;
  document.getElementById('btn-unlock-hint-ad').disabled = true;

  // Feedback
  const verdictEl = document.getElementById('feedback-verdict');
  verdictEl.textContent = isTimeout ? '時間切れ（不正解）' : isCorrect ? '正解' : '不正解';
  verdictEl.className = `feedback-verdict ${isCorrect ? 'is-correct' : 'is-wrong'}`;
  document.getElementById('feedback-kp').textContent = breakdown;
  document.getElementById('feedback-correct-answer').innerHTML = `正答: ${KEY_LABELS[q.answer]}. ${formatRichText(q.choices[q.answer])}`;
  document.getElementById('feedback-exp-text').innerHTML = formatRichText(q.explanation);

  const triviaWrap = document.getElementById('feedback-trivia');
  if (q.trivia) {
    triviaWrap.hidden = false;
    document.getElementById('feedback-trivia-text').textContent = q.trivia;
  } else {
    triviaWrap.hidden = true;
  }

  const nextBtn = document.getElementById('btn-next-question');
  nextBtn.textContent = session.index + 1 >= session.questions.length ? '結果レポートを見る' : '次の問題へ';

  const panel = document.getElementById('feedback-panel');
  panel.hidden = false;
  panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function advanceQuestion() {
  if (!session || !session.answered) return;
  if (session.index + 1 < session.questions.length) {
    session.index += 1;
    renderCurrentQuestion();
    window.scrollTo({ top: 0, behavior: 'instant' });
  } else {
    finishSession();
  }
}

function checkNewAchievements() {
  const newly = [];
  for (const a of ACHIEVEMENTS) {
    if (!state.unlockedAchievements.includes(a.id) && a.check(state)) {
      state.unlockedAchievements.push(a.id);
      newly.push(a);
      addKp(state, 40, `実績達成「${a.title}」`);
    }
  }
  return newly;
}

function finishSession() {
  stopTimer();
  const total = session.questions.length;
  const correct = session.correctCount;
  const accuracy = Math.round((correct / total) * 100);
  const grade = computeGrade(accuracy);

  const isExam = session.mode === 'exam' && Boolean(session.exam);
  const examPassed = isExam && accuracy >= session.exam.passRate;
  const examExcellent = isExam && accuracy >= session.exam.excellentRate;
  const receiptCode = session.receiptCode || generateReceiptCode();

  if (isExam) {
    if (!state.passedGrades) state.passedGrades = {};
    const prev = state.passedGrades[session.exam.id] || { passed: false, bestRate: 0, attempts: 0 };
    const firstPass = examPassed && !prev.passed;
    state.passedGrades[session.exam.id] = {
      passed: prev.passed || examPassed,
      excellent: Boolean(prev.excellent || examExcellent),
      bestRate: Math.max(prev.bestRate || 0, accuracy),
      attempts: (prev.attempts || 0) + 1,
      lastAt: new Date().toISOString(),
    };
    if (firstPass) {
      addKp(state, session.exam.bonusKp, `${session.exam.name} 初回合格ボーナス`);
      session.earnedKp += session.exam.bonusKp;
    }
  }

  // Daily completion bonus
  if (session.mode === 'daily') {
    const today = getTodayKey();
    if (!state.stats.dailyCompletedDates.includes(today)) {
      state.stats.dailyCompletedDates.push(today);
      addKp(state, 50, '今日の総合テスト 完走ボーナス');
      session.earnedKp += 50;
    }
  }

  const record = {
    at: new Date().toISOString(),
    genreId: session.genreId,
    genreLabel: session.genreLabel,
    mode: session.mode,
    correct,
    total,
    accuracy,
    grade: isExam ? (examExcellent ? '優秀合格' : examPassed ? '合格' : '再挑戦') : grade.letter,
    earnedKp: session.earnedKp,
    spentKp: session.spentKp,
    bestStreak: session.bestStreak,
    receiptCode,
  };
  state.history.unshift(record);
  if (state.history.length > 50) state.history.length = 50;

  checkNewAchievements();
  const newlyUnlocked = ACHIEVEMENTS.filter(
    (a) => state.unlockedAchievements.includes(a.id) && !session.prevAchievements.has(a.id),
  );

  saveState(state);
  updateHeaderStats();

  const overallAcc = state.stats.totalAnswered > 0
    ? Math.round((state.stats.totalCorrect / state.stats.totalAnswered) * 100)
    : 0;
  const rankTitle = computeRankTitle(state.stats.totalCorrect, overallAcc);

  document.getElementById('res-meta').textContent = `${MODE_LABELS[session.mode] || session.mode} / 結果番号 ${receiptCode} / ${formatDate(record.at)}`;
  document.getElementById('res-genre-title').textContent = isExam
    ? `${session.genreLabel} ${examPassed ? '合格通知証' : '成績通知書'}`
    : session.genreLabel;
  document.getElementById('res-score').textContent = `${correct} / ${total}`;
  document.getElementById('res-accuracy').textContent = `正答率 ${accuracy}%`;

  const passLine = document.getElementById('res-pass-line');
  if (isExam) {
    passLine.hidden = false;
    passLine.textContent = examExcellent
      ? `合格基準 ${session.exam.passRate}% を大きく上回り「優秀合格」を達成しました。`
      : examPassed
        ? `合格基準 ${session.exam.passRate}% を達成し、合格と判定されました。`
        : `合格基準は ${session.exam.passRate}% です（あと ${session.exam.passRate - accuracy}% で合格）。`;
  } else {
    passLine.hidden = true;
  }

  document.getElementById('res-grade').textContent = isExam
    ? (examPassed ? '合格' : '再挑戦')
    : grade.letter;
  document.getElementById('res-grade').style.fontSize = isExam ? (examPassed ? '26px' : '20px') : '';
  document.getElementById('res-grade-label').textContent = isExam
    ? (examExcellent ? '優秀' : examPassed ? '認定' : `基準${session.exam.passRate}%`)
    : grade.label;

  const stamp = document.getElementById('res-stamp');
  stamp.classList.toggle('is-high', isExam ? examPassed : (grade.letter === 'S' || grade.letter === 'A'));

  document.getElementById('res-earned-kp').textContent = `+${session.earnedKp} KP`;
  document.getElementById('res-spent-kp').textContent = `${session.spentKp} KP`;
  document.getElementById('res-best-streak').textContent = `${session.bestStreak}問`;
  document.getElementById('res-rank-title').textContent = rankTitle;

  const achBanner = document.getElementById('res-new-achievements');
  if (newlyUnlocked.length > 0) {
    achBanner.hidden = false;
    achBanner.innerHTML = `<strong>新しい実績を解除しました（各+40 KP）:</strong> ${newlyUnlocked.map((a) => escapeHtml(a.title)).join('、')}`;
  } else {
    achBanner.hidden = true;
  }

  const weakBtn = document.getElementById('btn-result-weak');
  weakBtn.hidden = session.records.every((r) => r.isCorrect);

  // X share text & Canvas card
  const pageUrl = /^https?:\/\//.test(window.location.href) ? window.location.href.split('#')[0] : '';
  const shareText = buildXShareText({
    modeLabel: MODE_LABELS[session.mode] || session.mode,
    genreLabel: session.genreLabel,
    correct,
    total,
    accuracy,
    grade: grade.letter,
    earnedKp: session.earnedKp,
    bestStreak: session.bestStreak,
    rankTitle,
    isExam,
    passed: examPassed,
    excellent: examExcellent,
    receiptCode,
    url: pageUrl,
  });
  const textarea = document.getElementById('share-textarea');
  textarea.value = shareText;
  document.getElementById('btn-post-x').href = buildXIntentUrl(shareText);

  lastResultDataUrl = generateScoreCardDataUrl({
    genreLabel: session.genreLabel,
    modeLabel: MODE_LABELS[session.mode] || session.mode,
    correct,
    total,
    accuracy,
    grade: grade.letter,
    gradeLabel: grade.label,
    earnedKp: session.earnedKp,
    bestStreak: session.bestStreak,
    rankTitle,
    dateStr: formatDate(record.at),
    isExam,
    passed: examPassed,
    excellent: examExcellent,
    passRate: isExam ? session.exam.passRate : 0,
    receiptCode,
  });
  document.getElementById('score-card-img').src = lastResultDataUrl;

  // Review list
  const reviewList = document.getElementById('res-review-list');
  reviewList.innerHTML = session.records.map((r, i) => `
    <details class="review-item">
      <summary>
        <span class="review-status ${r.isCorrect ? 'ok' : 'ng'}">${r.isCorrect ? '正解' : '不正解'}</span>
        <span>第${i + 1}問: ${escapeHtml(r.question.question)}</span>
      </summary>
      <div class="review-body">
        <p><strong>正答:</strong> ${escapeHtml(KEY_LABELS[r.question.answer])}. ${escapeHtml(r.question.choices[r.question.answer])}</p>
        <p><strong>あなたの回答:</strong> ${r.isTimeout ? '時間切れ' : `${escapeHtml(KEY_LABELS[r.selectedIdx])}. ${escapeHtml(r.question.choices[r.selectedIdx])}`}</p>
        <p><strong>解説:</strong> ${escapeHtml(r.question.explanation)}</p>
      </div>
    </details>
  `).join('');

  navigate('result');
}

/* ---------- Encyclopedia ---------- */
function renderEncyclopedia() {
  const nav = document.getElementById('encyclopedia-nav');
  const articleEl = document.getElementById('encyclopedia-article');
  if (!nav || !articleEl) return;

  nav.innerHTML = ENCYCLOPEDIA_ARTICLES.map((a) => `
    <button type="button" class="ency-nav-btn ${a.id === activeArticleId ? 'is-active' : ''}" data-article-id="${a.id}">
      <span class="ency-nav-cat">${escapeHtml(a.category)} / ${escapeHtml(a.readTime)}</span>
      <span class="ency-nav-title">${escapeHtml(a.title)}</span>
    </button>
  `).join('');

  nav.querySelectorAll('[data-article-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeArticleId = btn.dataset.articleId;
      renderEncyclopedia();
    });
  });

  const article = ENCYCLOPEDIA_ARTICLES.find((a) => a.id === activeArticleId) || ENCYCLOPEDIA_ARTICLES[0];
  const sectionsHtml = article.sections.map((s) => `
    <div class="ency-section">
      <h3>${escapeHtml(s.heading)}</h3>
      <p>${escapeHtml(s.body)}</p>
    </div>
  `).join('');

  let tableHtml = '';
  if (article.table) {
    tableHtml = `
      <div class="ency-table-wrap">
        <table class="data-table">
          <thead>
            <tr>${article.table.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr>
          </thead>
          <tbody>
            ${article.table.rows.map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  const linkedGenre = GENRE_MAP[article.genreId];
  articleEl.innerHTML = `
    <div class="ency-meta">${escapeHtml(article.category)} / 読了目安 ${escapeHtml(article.readTime)}</div>
    <h2 class="ency-title">${escapeHtml(article.title)}</h2>
    <p class="ency-lead">${escapeHtml(article.lead)}</p>
    ${sectionsHtml}
    ${tableHtml}
    ${linkedGenre ? `
      <div class="ency-cta-bar">
        <span>この分野の理解をクイズで確認しませんか？</span>
        <button type="button" class="btn btn-primary" id="ency-start-quiz">「${escapeHtml(linkedGenre.shortName)}」に挑戦する</button>
      </div>
    ` : ''}
  `;

  document.getElementById('ency-start-quiz')?.addEventListener('click', () => {
    startQuiz({ genreId: linkedGenre.id, mode: 'standard' });
  });
}

/* ---------- Records View ---------- */
function renderRadarChart() {
  const canvas = document.getElementById('radar-canvas');
  const legend = document.getElementById('radar-legend');
  if (!canvas || !legend) return;
  const ctx = canvas.getContext('2d');
  const isDark = state.theme === 'dark';

  const fieldList = FIELDS.filter((f) => f.id !== 'all');
  const values = fieldList.map((f) => {
    let ans = 0;
    let cor = 0;
    for (const g of GENRES) {
      if (g.field === f.id && state.genreStats[g.id]) {
        ans += state.genreStats[g.id].answered;
        cor += state.genreStats[g.id].correct;
      }
    }
    const rate = ans > 0 ? Math.round((cor / ans) * 100) : 0;
    return { id: f.id, label: f.label, answered: ans, correct: cor, rate };
  });

  legend.innerHTML = values.map((v) => `
    <div class="radar-legend-row">
      <span class="radar-legend-name">${escapeHtml(v.label)}</span>
      <span class="radar-legend-val">${v.answered > 0 ? `${v.rate}%（${v.correct}/${v.answered}）` : '未受験'}</span>
    </div>
  `).join('');

  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const cx = w / 2;
  const cy = h / 2 + 8;
  const r = 122;
  const n = values.length;
  const gridStroke = isDark ? '#324150' : '#D2DAE2';
  const labelInk = isDark ? '#C5D0DA' : '#2C3D4D';
  const accent = isDark ? '#6FA6CA' : '#163A54';
  const fillCol = isDark ? 'rgba(111, 166, 202, 0.24)' : 'rgba(22, 58, 84, 0.16)';

  // Concentric pentagons (20/40/60/80/100%)
  for (let ring = 1; ring <= 5; ring += 1) {
    const rr = (r * ring) / 5;
    ctx.beginPath();
    for (let i = 0; i < n; i += 1) {
      const ang = -Math.PI / 2 + (Math.PI * 2 * i) / n;
      const x = cx + Math.cos(ang) * rr;
      const y = cy + Math.sin(ang) * rr;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.strokeStyle = gridStroke;
    ctx.lineWidth = ring === 5 ? 1.4 : 1;
    ctx.stroke();
  }

  // Axis lines & labels
  ctx.font = '600 13px "Noto Sans JP", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < n; i += 1) {
    const ang = -Math.PI / 2 + (Math.PI * 2 * i) / n;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r);
    ctx.strokeStyle = gridStroke;
    ctx.lineWidth = 1;
    ctx.stroke();

    const lx = cx + Math.cos(ang) * (r + 30);
    const ly = cy + Math.sin(ang) * (r + 24);
    ctx.fillStyle = labelInk;
    ctx.fillText(values[i].label.split('・')[0], lx, ly);
  }

  // Data polygon
  ctx.beginPath();
  values.forEach((v, i) => {
    const ang = -Math.PI / 2 + (Math.PI * 2 * i) / n;
    const dist = (r * Math.max(v.answered > 0 ? 4 : 0, v.rate)) / 100;
    const x = cx + Math.cos(ang) * dist;
    const y = cy + Math.sin(ang) * dist;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fillStyle = fillCol;
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Data vertices
  values.forEach((v, i) => {
    if (v.answered === 0) return;
    const ang = -Math.PI / 2 + (Math.PI * 2 * i) / n;
    const dist = (r * Math.max(4, v.rate)) / 100;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(ang) * dist, cy + Math.sin(ang) * dist, 4, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();
  });
}

function renderRecords() {
  renderRadarChart();
  const acc = state.stats.totalAnswered > 0
    ? Math.round((state.stats.totalCorrect / state.stats.totalAnswered) * 100)
    : 0;
  const rank = computeRankTitle(state.stats.totalCorrect, acc);

  document.getElementById('records-overview').innerHTML = `
    <div class="stat-tile">
      <div class="stat-tile-label">現在の称号</div>
      <div class="stat-tile-value" style="font-size:20px">${escapeHtml(rank)}</div>
    </div>
    <div class="stat-tile">
      <div class="stat-tile-label">保有ポイント</div>
      <div class="stat-tile-value">${state.kp.toLocaleString('ja-JP')} KP</div>
    </div>
    <div class="stat-tile">
      <div class="stat-tile-label">累計解答 / 正答率</div>
      <div class="stat-tile-value">${state.stats.totalAnswered}問 / ${acc}%</div>
    </div>
    <div class="stat-tile">
      <div class="stat-tile-label">最高連続正解</div>
      <div class="stat-tile-value">${state.stats.bestStreak}問</div>
    </div>
  `;

  document.getElementById('mastery-list').innerHTML = GENRES.map((g) => {
    const totalQ = getQuestionsByGenre(g.id).length;
    const gs = state.genreStats[g.id] || { answered: 0, correct: 0 };
    const seen = getQuestionsByGenre(g.id).filter((q) => state.seenIds.includes(q.id)).length;
    const pct = totalQ > 0 ? Math.round((seen / totalQ) * 100) : 0;
    const gAcc = gs.answered > 0 ? `${Math.round((gs.correct / gs.answered) * 100)}%` : '—';
    return `
      <div>
        <div class="mastery-row-head">
          <span class="mastery-name">${escapeHtml(g.shortName)}</span>
          <span class="mastery-nums">踏破 ${seen}/${totalQ}・正答率 ${gAcc}</span>
        </div>
        <div class="mini-bar"><div class="mini-bar-fill" style="width:${pct}%; background:${g.accent}"></div></div>
      </div>
    `;
  }).join('');

  document.getElementById('ledger-list').innerHTML = state.ledger.slice(0, 20).map((item) => `
    <li class="ledger-item">
      <span class="ledger-reason">${escapeHtml(item.reason)}<span class="ledger-date">${escapeHtml(formatDate(item.at))}</span></span>
      <span class="ledger-delta ${item.delta >= 0 ? 'plus' : 'minus'}">${item.delta >= 0 ? `+${item.delta}` : item.delta} KP</span>
    </li>
  `).join('') || '<li class="ledger-item"><span class="ledger-reason">履歴はまだありません</span></li>';

  document.getElementById('achievements-grid').innerHTML = ACHIEVEMENTS.map((a) => {
    const unlocked = state.unlockedAchievements.includes(a.id);
    return `
      <div class="ach-card ${unlocked ? 'is-unlocked' : ''}">
        <div class="ach-title">${escapeHtml(a.title)}</div>
        <p class="ach-desc">${escapeHtml(a.desc)}</p>
      </div>
    `;
  }).join('');

  const tbody = document.getElementById('history-tbody');
  if (state.history.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" style="color:var(--ink-muted)">まだセッション記録がありません。クイズを完了するとここに記録されます。</td></tr>';
  } else {
    tbody.innerHTML = state.history.slice(0, 20).map((h) => `
      <tr>
        <td>${escapeHtml(formatDate(h.at))}</td>
        <td>${escapeHtml(h.genreLabel)}</td>
        <td>${escapeHtml(MODE_LABELS[h.mode] || h.mode)}</td>
        <td>${h.correct}/${h.total} (${h.accuracy}%)</td>
        <td><strong>${escapeHtml(h.grade)}</strong></td>
        <td>+${h.earnedKp} KP</td>
      </tr>
    `).join('');
  }
}

function ensureTurnstileWidget() {
  const container = document.getElementById('turnstile-widget');
  if (!container || !SITE_CONFIG.turnstileSitekey) return;
  if (turnstileWidgetId !== null) return;

  const tryRender = (retries = 20) => {
    if (window.turnstile && typeof window.turnstile.render === 'function') {
      turnstileWidgetId = window.turnstile.render('#turnstile-widget', {
        sitekey: SITE_CONFIG.turnstileSitekey,
        action: 'contact',
        theme: state.theme === 'dark' ? 'dark' : 'light',
        callback: (token) => {
          turnstileToken = token;
        },
        'expired-callback': () => {
          turnstileToken = '';
        },
        'error-callback': () => {
          turnstileToken = '';
        },
      });
    } else if (retries > 0) {
      setTimeout(() => tryRender(retries - 1), 250);
    }
  };
  tryRender();
}

function resetTurnstileWidget() {
  turnstileToken = '';
  if (window.turnstile && turnstileWidgetId !== null) {
    try {
      window.turnstile.reset(turnstileWidgetId);
    } catch {
      // ignore
    }
  }
}

function showContactStatus(message, kind) {
  const el = document.getElementById('contact-status');
  if (!el) return;
  el.textContent = message;
  el.className = `contact-status ${kind === 'ok' ? 'is-ok' : 'is-err'}`;
  el.hidden = false;
}

function renderContactLinks() {
  const ghLink = document.getElementById('btn-github-issues');
  if (ghLink && SITE_CONFIG.githubIssuesUrl) {
    ghLink.href = SITE_CONFIG.githubIssuesUrl;
  }
}

/* ---------- Events & Init ---------- */
function bindEvents() {
  document.getElementById('header-emblem').innerHTML = brandEmblem();
  document.getElementById('footer-emblem').innerHTML = brandEmblem();
  document.getElementById('header-coin-icon').innerHTML = icon('coin');
  document.getElementById('hero-play-icon').innerHTML = icon('play');
  document.getElementById('search-icon-slot').innerHTML = icon('search');
  document.getElementById('hint-bulb-icon').innerHTML = icon('bulb');
  document.getElementById('hint-chevron-slot').innerHTML = icon('chevronDown');
  document.getElementById('quiz-exit-btn').innerHTML = `${icon('arrowLeft')}<span>一覧に戻る</span>`;
  document.getElementById('x-logo-slot').innerHTML = icon('xLogo');
  document.getElementById('mobile-menu-btn').innerHTML = icon('menu');
  document.getElementById('ad-modal-close').innerHTML = icon('x');
  document.getElementById('contact-ext-icon').innerHTML = icon('external');

  document.getElementById('hint-toggle-btn').addEventListener('click', () => {
    const list = document.getElementById('hint-list');
    const btn = document.getElementById('hint-toggle-btn');
    const willOpen = list.hidden;
    list.hidden = !willOpen;
    btn.setAttribute('aria-expanded', String(willOpen));
  });

  // Navigation buttons
  document.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => navigate(btn.dataset.nav));
  });

  // Mobile menu
  document.getElementById('mobile-menu-btn').addEventListener('click', () => {
    const drawer = document.getElementById('mobile-drawer');
    const isHidden = drawer.hidden;
    drawer.hidden = !isHidden;
    document.getElementById('mobile-menu-btn').setAttribute('aria-expanded', String(isHidden));
  });

  // Theme & sound toggles
  document.getElementById('theme-toggle').addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    saveState(state);
    applyTheme();
    if (currentView === 'records') renderRadarChart();
  });

  document.getElementById('sound-toggle').addEventListener('click', () => {
    state.sound = !state.sound;
    saveState(state);
    updateSoundButton();
    showToast(state.sound ? '効果音をオンにしました。' : '効果音をオフにしました。');
  });

  // Hero actions
  document.getElementById('btn-start-mixed').addEventListener('click', () => {
    startQuiz({ genreId: 'mixed', mode: selectedMode === 'weak' ? 'standard' : selectedMode });
  });
  document.getElementById('btn-scroll-exams')?.addEventListener('click', () => {
    document.getElementById('exams-section')?.scrollIntoView({ behavior: 'smooth' });
  });

  // Modes
  document.querySelectorAll('#mode-grid .pill-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedMode = btn.dataset.mode;
      document.querySelectorAll('#mode-grid .pill-btn').forEach((b) => b.classList.toggle('is-selected', b === btn));
      if (selectedMode === 'daily') {
        startQuiz({ genreId: 'mixed', mode: 'daily' });
      } else if (selectedMode === 'weak') {
        startQuiz({ genreId: 'mixed', mode: 'weak' });
      } else if (selectedMode === 'bookmark') {
        startQuiz({ genreId: 'mixed', mode: 'bookmark' });
      }
    });
  });

  // Search, Count & Difficulty
  document.getElementById('genre-search').addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderGenreGrid();
  });

  document.querySelectorAll('#count-chips .chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      selectedCount = chip.dataset.count;
      document.querySelectorAll('#count-chips .chip').forEach((c) => c.classList.toggle('is-active', c === chip));
    });
  });

  document.querySelectorAll('#difficulty-chips .chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      selectedDifficulty = chip.dataset.diff;
      document.querySelectorAll('#difficulty-chips .chip').forEach((c) => c.classList.toggle('is-active', c === chip));
      renderGenreGrid();
    });
  });

  // Quiz actions
  document.getElementById('quiz-exit-btn').addEventListener('click', () => navigate('home'));
  document.getElementById('btn-toggle-bookmark').addEventListener('click', toggleCurrentBookmark);
  document.getElementById('btn-start-bookmark-from-records').addEventListener('click', () => {
    startQuiz({ genreId: 'mixed', mode: 'bookmark' });
  });
  document.getElementById('btn-unlock-hint-1').addEventListener('click', () => unlockHint(1));
  document.getElementById('btn-unlock-hint-2').addEventListener('click', () => unlockHint(2));
  document.getElementById('btn-unlock-hint-ad').addEventListener('click', openAdModal);
  document.getElementById('btn-next-question').addEventListener('click', advanceQuestion);

  // Ad modal
  document.getElementById('ad-modal-close').addEventListener('click', closeAdModal);
  document.getElementById('ad-modal-cancel').addEventListener('click', closeAdModal);
  document.getElementById('ad-modal-preview').addEventListener('click', revealAdPreviewHint);
  document.getElementById('ad-modal').addEventListener('click', (e) => {
    if (e.target.id === 'ad-modal') closeAdModal();
  });

  // Result actions
  document.getElementById('btn-retry-quiz').addEventListener('click', () => {
    if (!session) return navigate('home');
    if (session.mode === 'exam' && session.exam) {
      startExamGrade(session.exam.id);
    } else {
      startQuiz({ genreId: session.genreId, mode: session.mode });
    }
  });
  document.getElementById('btn-result-weak').addEventListener('click', () => {
    startQuiz({ genreId: 'mixed', mode: 'weak' });
  });

  // X share sync
  document.getElementById('share-textarea').addEventListener('input', (e) => {
    document.getElementById('btn-post-x').href = buildXIntentUrl(e.target.value);
  });
  document.getElementById('btn-copy-share').addEventListener('click', async () => {
    const text = document.getElementById('share-textarea').value;
    try {
      await navigator.clipboard.writeText(text);
      showToast('投稿テキストをコピーしました。');
    } catch {
      document.getElementById('share-textarea').select();
      document.execCommand('copy');
      showToast('投稿テキストをコピーしました。');
    }
  });
  document.getElementById('btn-download-card').addEventListener('click', () => {
    if (!lastResultDataUrl) return;
    const a = document.createElement('a');
    a.href = lastResultDataUrl;
    a.download = `chiken-record-${getTodayKey()}.png`;
    a.click();
    showToast('PNG記録証をダウンロードしました。');
  });

  // Data management
  document.getElementById('btn-export-data').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chiken-backup-${getTodayKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('バックアップJSONを書き出しました。');
  });

  document.getElementById('input-import-data').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = JSON.parse(String(reader.result));
        if (!imported || typeof imported.kp !== 'number' || !imported.stats) {
          throw new Error('invalid');
        }
        state = {
          ...state,
          ...imported,
          stats: { ...state.stats, ...imported.stats },
        };
        saveState(state);
        applyTheme();
        updateSoundButton();
        updateHeaderStats();
        renderRecords();
        showToast('記録データを読み込みました。');
      } catch {
        showToast('JSONファイルの形式が正しくありません。');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  });

  document.getElementById('btn-reset-data').addEventListener('click', () => {
    if (!window.confirm('ポイント・正答履歴・実績をすべて初期化しますか？この操作は取り消せません。')) return;
    state = resetState();
    applyTheme();
    updateSoundButton();
    updateHeaderStats();
    renderHeroDailyQuestion();
    renderRecords();
    showToast('全データを初期化しました。');
  });

  // Contact form (Cloudflare Turnstile + Workers)
  document.getElementById('btn-contact-copy').addEventListener('click', async () => {
    const cat = document.getElementById('contact-category').value;
    const msg = document.getElementById('contact-message').value.trim();
    const draft = `【知験 CHIKEN お問い合わせ】\n種別: ${cat}\n\n${msg || '（内容を記入してください）'}`;
    try {
      await navigator.clipboard.writeText(draft);
      showToast('問い合わせ文をクリップボードにコピーしました。');
    } catch {
      showToast('コピーできませんでした。手動で選択してください。');
    }
  });

  document.getElementById('contact-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const category = document.getElementById('contact-category').value;
    const contact = document.getElementById('contact-reply').value.trim();
    const message = document.getElementById('contact-message').value.trim();
    const website = document.getElementById('contact-website').value;
    const submitBtn = document.getElementById('btn-contact-submit');

    if (message.length < 5) {
      showContactStatus('内容は5文字以上で入力してください。', 'err');
      return;
    }

    const tokenInput = document.querySelector('#turnstile-widget input[name="cf-turnstile-response"]');
    const token = turnstileToken || (tokenInput ? tokenInput.value : '');
    if (!token) {
      showContactStatus('ロボット確認（Turnstile）のチェックを完了してから送信してください。', 'err');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = '送信中…';
    try {
      const res = await fetch(SITE_CONFIG.contactApiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category,
          contact,
          message,
          website,
          'cf-turnstile-response': token,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        showContactStatus(data.message || 'お問い合わせを送信しました。ありがとうございます！', 'ok');
        document.getElementById('contact-message').value = '';
        document.getElementById('contact-reply').value = '';
      } else {
        showContactStatus(data.error || '送信に失敗しました。時間をおいて再度お試しください。', 'err');
      }
    } catch {
      showContactStatus('通信エラーが発生しました。接続状態を確認して再度お試しください。', 'err');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = '安全に送信する';
      resetTurnstileWidget();
    }
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!document.getElementById('ad-modal').hidden) {
        closeAdModal();
      }
      return;
    }
    if (currentView !== 'quiz' || !session) return;
    if (!document.getElementById('ad-modal').hidden) return;
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

    if (!session.answered) {
      const idxMap = { '1': 0, '2': 1, '3': 2, '4': 3, a: 0, b: 1, c: 2, d: 3, A: 0, B: 1, C: 2, D: 3 };
      if (e.key in idxMap) {
        const elapsedSec = (Date.now() - session.questionStartAt) / 1000;
        handleAnswer(idxMap[e.key], elapsedSec);
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      advanceQuestion();
    }
  });
}

function init() {
  applyTheme();
  updateSoundButton();
  bindEvents();
  renderContactLinks();
  updateHeaderStats();
  renderHeroDailyQuestion();
  renderExamGrid();
  renderFieldTabs();
  renderGenreGrid();
  renderHomeArticles();
}

init();
