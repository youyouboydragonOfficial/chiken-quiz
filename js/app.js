import { FIELDS, GENRES, GENRE_MAP } from '../data/genres.js?v=20270101m';
import {
  TOTAL_QUESTIONS,
  GENRE_COUNTS,
  GENRE_DIFF_COUNTS,
  QUESTION_IDS,
  ID_TO_GENRE,
  IDS_BY_DIFF,
  ULTRA_IDS,
  loadGenreQuestions,
  loadQuestionsByIds,
  loadQuestionById,
  getQuestionFromCache,
} from '../data/questions.js?v=20270101m';
import { getQuestionSource } from '../data/references.js?v=20270101m';
import { ENCYCLOPEDIA_ARTICLES } from '../data/encyclopedia.js?v=20270101m';
import { EXAM_GRADES, EXAM_GRADE_MAP, getHighestPassedGrade, generateReceiptCode } from '../data/grades.js?v=20270101m';
import { SITE_CONFIG } from '../data/config.js?v=20270101m';
import { icon, brandEmblem } from './icons.js?v=20270101m';
import { renderDiagram } from './diagrams.js?v=20270101m';
import {
  HINT_COST_1,
  HINT_COST_2,
  loadState,
  saveState,
  addKp,
  recordQuestionResult,
  getTodayKey,
  resetState,
} from './storage.js?v=20270101m';
import { ACHIEVEMENTS, computeGrade, computeRankTitle } from './achievements.js?v=20270101m';
import { buildXIntentUrl, buildXShareText, generateScoreCardDataUrl } from './share.js?v=20270101m';

const MODE_LABELS = {
  standard: '通常演習',
  study: 'じっくり解説',
  speed: '早押し20秒',
  daily: '今日の総合30問',
  weak: '弱点復習',
  bookmark: 'しおり復習',
  exam: '模擬検定',
  cert: '専門認定試験',
  custom: '自作検定',
  ultra: '極問チャレンジ',
  single: '1問チャレンジ',
};

const FLAGSHIP_CERT_IDS = ['malware', 'ai', 'cyber', 'programming', 'cloud_infra', 'science', 'space', 'economy'];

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
let selectedExamStyle = 'cbt';
let searchQuery = '';
let activeArticleId = ENCYCLOPEDIA_ARTICLES[0].id;

let session = null;
let timerInterval = null;
let audioCtx = null;
let isLoadingQuiz = false;

function makeSessionId() {
  return `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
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

function getSingleQuestionUrl(questionId) {
  const base = /^https?:\/\//.test(window.location.href)
    ? window.location.href.split('?')[0].split('#')[0]
    : 'https://youyouboydragonofficial.github.io/chiken-quiz/';
  return `${base}?q=${encodeURIComponent(questionId)}`;
}

async function copyTextSafely(text) {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    ta.remove();
    return Boolean(ok);
  } catch {
    return false;
  }
}

function openShareLinkBar(q) {
  const bar = document.getElementById('share-link-bar');
  const input = document.getElementById('share-link-url');
  const xLink = document.getElementById('btn-share-x-link');
  if (!bar || !input || !q) return;
  const url = getSingleQuestionUrl(q.id);
  input.value = url;
  if (xLink) {
    const tweetText = `【知験 CHIKEN】この1問、解ける？\n${q.question.slice(0, 70)}${q.question.length > 70 ? '…' : ''}\n${url}`;
    xLink.href = buildXIntentUrl(tweetText);
  }
  bar.hidden = false;
  input.focus();
  input.select();
}

function getRecordForCurrentQuestion(q) {
  if (!session || !q) return null;
  return session.records.find((r) => r.question && r.question.id === q.id) || null;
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

function computeDayStreaks() {
  const act = state.dailyActivity || {};
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const keyOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  let current = 0;
  const cursor = new Date(today);
  if (!act[keyOf(cursor)]) cursor.setDate(cursor.getDate() - 1);
  while (act[keyOf(cursor)] > 0) {
    current += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  const dates = Object.keys(act).filter((k) => act[k] > 0).sort();
  let best = 0;
  let run = 0;
  let prev = null;
  for (const dk of dates) {
    const cur = new Date(`${dk}T00:00:00`);
    if (prev && Math.round((cur - prev) / 86400000) === 1) run += 1;
    else run = 1;
    if (run > best) best = run;
    prev = cur;
  }
  return { current, best };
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
  const dayStreaks = computeDayStreaks();
  const heroStreak = document.getElementById('hero-day-streak');
  if (heroStreak) {
    heroStreak.textContent = `${dayStreaks.current}日`;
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
  if (qCount) qCount.textContent = `${TOTAL_QUESTIONS.toLocaleString('ja-JP')}問`;
  const leadCount = document.getElementById('hero-lead-count');
  if (leadCount) leadCount.textContent = `${TOTAL_QUESTIONS.toLocaleString('ja-JP')}問`;
  renderUltraBoxProgress();
}

function renderUltraBoxProgress() {
  const total = ULTRA_IDS.length;
  if (!total) return;
  const seenSet = new Set(state.seenIds || []);
  const seenCount = ULTRA_IDS.filter((id) => seenSet.has(id)).length;
  const unseenCount = Math.max(0, total - seenCount);
  const recentSet = new Set((state.recentUltraIds || []).filter((id) => ULTRA_IDS.includes(id)));
  const cycleRemaining = Math.max(0, total - recentSet.size);
  const pct = Math.round((seenCount / total) * 100);

  const textEl = document.getElementById('ultra-progress-text');
  if (textEl) textEl.textContent = `踏破 ${seenCount} / ${total}問（未出題 ${unseenCount}問）`;
  const cycleEl = document.getElementById('ultra-cycle-text');
  if (cycleEl) {
    cycleEl.textContent = cycleRemaining === 0 ? '全問1周完了・次回シャッフル再開' : `この周の残り ${cycleRemaining}問`;
  }
  const fillEl = document.getElementById('ultra-progress-fill');
  if (fillEl) fillEl.style.width = `${pct}%`;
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
    renderResumeBanner();
    renderExamGrid();
    renderSpecialtyControls();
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
async function renderHeroDailyQuestion() {
  const container = document.getElementById('hero-daily-card');
  if (!container) return;
  const today = getTodayKey();
  const rand = seededRandom(`hero-${today}`);
  const pickedId = QUESTION_IDS[Math.floor(rand() * QUESTION_IDS.length)];
  const rawPicked = await loadQuestionById(pickedId).catch(() => null);
  if (!rawPicked) return;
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
      return `<button type="button" class="${cls}" data-hero-choice="${idx}" ${disabled}>${escapeHtml(KEY_LABELS[idx])}. ${formatRichText(c)}</button>`;
    })
    .join('');

  let noteHtml = '';
  if (answeredRecord !== undefined) {
    const isOk = answeredRecord.selected === picked.answer;
    noteHtml = `
      <div class="daily-result-note">
        <strong>${isOk ? '正解です！' : '惜しい！不正解です。'}</strong>
        ${formatRichText(picked.explanation)}
      </div>`;
  }

  container.innerHTML = `
    <div class="daily-card-head">
      <span class="daily-badge">今日の1問</span>
      <span class="daily-genre-label">${escapeHtml(genre ? genre.shortName : '')} / ${escapeHtml(DIFF_LABELS[picked.difficulty])}</span>
    </div>
    <p class="daily-question">${formatRichText(picked.question)}</p>
    ${picked.diagram ? `<div class="quiz-diagram-wrap">${renderDiagram(picked.diagram)}</div>` : ''}
    ${picked.code ? `<pre class="quiz-code-block"><code>${escapeHtml(picked.code)}</code></pre>` : ''}
    ${picked.scenario ? `<div class="scenario-box"><p class="scenario-text">${formatRichText(picked.scenario)}</p></div>` : ''}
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
    const totalInGenre = GENRE_COUNTS[g.id] || 0;
    const matchingCount = selectedDifficulty === 'all'
      ? totalInGenre
      : (GENRE_DIFF_COUNTS[g.id]?.[selectedDifficulty] || 0);
    const gs = state.genreStats[g.id] || { answered: 0, correct: 0 };
    const seenInGenre = state.seenIds.filter((id) => ID_TO_GENRE[id] === g.id).length;
    const progressPct = totalInGenre > 0 ? Math.round((seenInGenre / totalInGenre) * 100) : 0;
    const accText = gs.answered > 0 ? `正答率 ${Math.round((gs.correct / gs.answered) * 100)}%` : '未挑戦';

    return `
      <button type="button" class="genre-card" data-start-genre="${g.id}">
        <div class="genre-card-top">
          <div class="genre-icon-box" style="color:${g.accent}">${icon(g.icon)}</div>
          <span class="genre-count">${matchingCount}問対象</span>
        </div>
        <h3 class="genre-name">${escapeHtml(g.name)}</h3>
        <p class="genre-desc">${escapeHtml(g.description)}</p>
        <div class="genre-progress-wrap">
          <div class="genre-progress-meta">
            <span>踏破 ${seenInGenre}/${totalInGenre}問</span>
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
async function buildQuestionPool(genreId, mode) {
  if (mode === 'bookmark') {
    const ids = (state.bookmarks || []).filter((id) => ID_TO_GENRE[id]);
    const maxB = selectedCount === 'all' ? ids.length : Math.min(ids.length, Number(selectedCount) || 30);
    const chosenIds = shuffle(ids).slice(0, maxB);
    const list = await loadQuestionsByIds(chosenIds);
    return list.map((q) => shuffleQuestionChoices(q));
  }

  if (mode === 'weak') {
    const ids = state.wrongIds.filter((id) => ID_TO_GENRE[id]);
    const maxW = selectedCount === 'all' ? ids.length : Math.min(ids.length, Number(selectedCount) || 30);
    const chosenIds = shuffle(ids).slice(0, maxW);
    const list = await loadQuestionsByIds(chosenIds);
    return list.map((q) => shuffleQuestionChoices(q));
  }

  if (mode === 'daily') {
    const rand = seededRandom(`daily-set-${getTodayKey()}`);
    const chosenIds = shuffle(QUESTION_IDS, rand).slice(0, 30);
    const list = await loadQuestionsByIds(chosenIds);
    return list.map((q) => shuffleQuestionChoices(q, rand));
  }

  if (genreId === 'mixed') {
    let ids = selectedDifficulty !== 'all'
      ? [...(IDS_BY_DIFF[Number(selectedDifficulty)] || [])]
      : [...QUESTION_IDS];
    if (ids.length === 0) ids = [...QUESTION_IDS];
    const unseenIds = shuffle(ids.filter((id) => !state.seenIds.includes(id)));
    const seenIds = shuffle(ids.filter((id) => state.seenIds.includes(id)));
    const orderedIds = [...unseenIds, ...seenIds];
    const count = selectedCount === 'all' ? 100 : (Number(selectedCount) || 20);
    const chosenIds = orderedIds.slice(0, Math.min(orderedIds.length, count));
    const list = await loadQuestionsByIds(chosenIds);
    return list.map((q) => shuffleQuestionChoices(q));
  }

  let pool = await loadGenreQuestions(genreId);
  if (selectedDifficulty !== 'all') {
    const filtered = pool.filter((q) => String(q.difficulty) === selectedDifficulty);
    if (filtered.length > 0) pool = filtered;
  }

  // 未解答問題を優先して並べ、各問題の選択肢順をシャッフルして偏りをなくす
  const unseen = shuffle(pool.filter((q) => !state.seenIds.includes(q.id)));
  const seen = shuffle(pool.filter((q) => state.seenIds.includes(q.id)));
  const ordered = [...unseen, ...seen];

  if (selectedCount === 'all') {
    return ordered.map((q) => shuffleQuestionChoices(q));
  }
  const count = Number(selectedCount) || 20;
  return ordered.slice(0, Math.min(ordered.length, count)).map((q) => shuffleQuestionChoices(q));
}

function getHintCosts(question) {
  if (question.difficulty === 1) return { h1: 10, h2: 20 };
  if (question.difficulty === 3) return { h1: 15, h2: 30 };
  return { h1: HINT_COST_1, h2: HINT_COST_2 };
}

async function startQuiz({ genreId, mode }) {
  if (isLoadingQuiz) return;
  isLoadingQuiz = true;
  let pool;
  try {
    pool = await buildQuestionPool(genreId, mode);
  } catch {
    isLoadingQuiz = false;
    showToast('問題データの読み込みに失敗しました。通信状況を確認してください。');
    return;
  }
  isLoadingQuiz = false;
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
    sessionId: makeSessionId(),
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
    const timeText = g.timeLimitSec > 0 ? `制限時間 ${Math.round(g.timeLimitSec / 60)}分` : '時間制限なし';
    const statusText = passed
      ? `合格（最高${rec.bestRate}%）`
      : rec?.attempts
        ? `最高 ${rec.bestRate}%`
        : '未受験';
    return `
      <button type="button" class="exam-card ${g.isSuper ? 'is-super' : ''} ${passed ? 'is-passed' : ''}" data-start-exam="${g.id}">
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

async function buildExamQuestions(examGrade) {
  const n = examGrade.questionCount;
  const c1 = Math.round(n * examGrade.diffWeights[1]);
  const c2 = Math.round(n * examGrade.diffWeights[2]);
  const c3 = Math.max(0, n - c1 - c2);

  const pickDiffIds = (diff, count, usedIds) => {
    const pool = shuffle((IDS_BY_DIFF[diff] || []).filter((id) => !usedIds.has(id)));
    const selected = pool.slice(0, count);
    selected.forEach((id) => usedIds.add(id));
    return selected;
  };

  const used = new Set();
  const pickedIds = [
    ...pickDiffIds(1, c1, used),
    ...pickDiffIds(2, c2, used),
    ...pickDiffIds(3, c3, used),
  ];
  if (pickedIds.length < n) {
    const rest = shuffle(QUESTION_IDS.filter((id) => !used.has(id))).slice(0, n - pickedIds.length);
    pickedIds.push(...rest);
  }
  const picked = await loadQuestionsByIds(shuffle(pickedIds));
  return picked.map((q) => shuffleQuestionChoices(q));
}

function persistActiveSession() {
  if (!session || session.mode === 'single') return;
  const existing = state.inProgressSession;
  const isFormal = session.mode === 'exam' || session.mode === 'cert' || session.mode === 'custom' || session.mode === 'ultra';
  const existingIsFormal = Boolean(existing && (existing.mode === 'exam' || existing.mode === 'cert' || existing.mode === 'custom' || existing.mode === 'ultra'));
  // 模擬検定・専門認定の中断データがある間は、通常練習で上書き消去しない
  if (!isFormal && existingIsFormal && existing.sessionId !== session.sessionId) {
    return;
  }
  try {
    state.inProgressSession = {
      sessionId: session.sessionId || (session.sessionId = makeSessionId()),
      genreId: session.genreId,
      genreLabel: session.genreLabel,
      mode: session.mode,
      cbtMode: Boolean(session.cbtMode),
      examId: session.exam?.id || null,
      certGenreId: session.certGenreId || null,
      certPassRate: session.certPassRate || 75,
      certBonusKp: session.certBonusKp || 120,
      customPassRate: session.customPassRate || 75,
      customConfig: session.customConfig || null,
      ultraCount: session.ultraCount || 20,
      cbtElapsedSec: session.cbtElapsedSec || 0,
      receiptCode: session.receiptCode || '',
      examRemainingSec: session.examRemainingSec || 0,
      questions: session.questions,
      index: session.index,
      selections: session.selections || {},
      reviewFlags: session.reviewFlags || {},
      records: session.records.map((r) => ({
        questionId: r.question.id,
        question: r.question,
        selectedIdx: r.selectedIdx,
        isCorrect: r.isCorrect,
        isTimeout: r.isTimeout,
        gained: r.gained,
      })),
      correctCount: session.correctCount,
      earnedKp: session.earnedKp,
      spentKp: session.spentKp,
      streak: session.streak,
      bestStreak: session.bestStreak,
      savedAt: new Date().toISOString(),
    };
    saveState(state);
  } catch {
    // ignore storage errors
  }
}

function clearSavedSession() {
  if (state.inProgressSession) {
    state.inProgressSession = null;
    saveState(state);
  }
}

function renderResumeBanner() {
  const banner = document.getElementById('resume-banner');
  const meta = document.getElementById('resume-banner-meta');
  if (!banner || !meta) return;
  const saved = state.inProgressSession;
  if (!saved || !Array.isArray(saved.questions) || saved.questions.length === 0) {
    banner.hidden = true;
    return;
  }
  const doneCount = saved.cbtMode
    ? Object.keys(saved.selections || {}).length
    : (saved.records || []).length;
  meta.textContent = `${saved.genreLabel}（${MODE_LABELS[saved.mode] || saved.mode}${saved.cbtMode ? ' / 本番CBT' : ''}）・進行 ${doneCount}/${saved.questions.length}問・保存 ${formatDate(saved.savedAt)}`;
  banner.hidden = false;
}

function resumeSavedSession() {
  const saved = state.inProgressSession;
  if (!saved || !Array.isArray(saved.questions) || saved.questions.length === 0) return;
  let resumeIdx = Number.isInteger(saved.index) ? saved.index : 0;
  if (!saved.cbtMode && Array.isArray(saved.records) && saved.records.length > resumeIdx) {
    resumeIdx = saved.records.length;
  }
  session = {
    ...saved,
    sessionId: saved.sessionId || makeSessionId(),
    sessionStartMs: Date.now(),
    index: Math.min(resumeIdx, saved.questions.length - 1),
    exam: saved.examId ? EXAM_GRADE_MAP[saved.examId] : null,
    answered: false,
    unlockedHints: { 1: false, 2: false, ad: false },
    prevAchievements: new Set(state.unlockedAchievements),
  };
  if (!saved.sessionId) {
    state.inProgressSession.sessionId = session.sessionId;
    saveState(state);
  }
  if (!session.cbtMode && Array.isArray(session.records) && session.records.length >= session.questions.length) {
    finishSession();
    showToast('解答済みの受験データを集計しました。');
    return;
  }
  navigate('quiz');
  renderCurrentQuestion();
  showToast('中断していた受験データを再開しました。');
}

function getSelectedCustomGenres() {
  return [...document.querySelectorAll('#custom-genre-list input[type="checkbox"]:checked')].map((el) => el.value);
}

function getCustomAllowedDiffs(diffVal) {
  if (diffVal === '1') return [1];
  if (diffVal === '2') return [2];
  if (diffVal === '3') return [3];
  if (diffVal === '2-3') return [2, 3];
  return [1, 2, 3];
}

function updateCustomPoolPreview() {
  const genres = getSelectedCustomGenres();
  const diffVal = document.getElementById('custom-difficulty')?.value || 'all';
  const countVal = Number(document.getElementById('custom-count')?.value) || 20;
  const diffs = getCustomAllowedDiffs(diffVal);
  let poolCount = 0;
  for (const gid of genres) {
    for (const d of diffs) {
      poolCount += GENRE_DIFF_COUNTS[gid]?.[d] || 0;
    }
  }
  const selSpan = document.getElementById('custom-selected-count');
  if (selSpan) selSpan.textContent = String(genres.length);
  const badge = document.getElementById('custom-pool-info');
  if (badge) {
    const actual = Math.min(poolCount, countVal);
    badge.textContent = poolCount > 0 ? `対象プール: ${poolCount.toLocaleString('ja-JP')}問（出題: ${actual}問）` : '対象プール: 0問（分野を選んでください）';
  }
  const startBtn = document.getElementById('btn-start-custom-exam');
  if (startBtn) startBtn.disabled = poolCount === 0;
}

function renderCustomExamBuilder() {
  const list = document.getElementById('custom-genre-list');
  if (!list) return;
  if (list.children.length === 0) {
    list.innerHTML = GENRES.map((g) => `
      <label class="custom-genre-check">
        <input type="checkbox" value="${g.id}" checked>
        <span>${escapeHtml(g.shortName)}（${GENRE_COUNTS[g.id] || 0}）</span>
      </label>
    `).join('');
    list.addEventListener('change', () => {
      document.querySelectorAll('#custom-presets .chip').forEach((c) => c.classList.remove('is-active'));
      updateCustomPoolPreview();
    });
  }
  updateCustomPoolPreview();
}

async function startCustomExam(config) {
  if (isLoadingQuiz) return;
  const genreIds = Array.isArray(config.genreIds) && config.genreIds.length > 0 ? config.genreIds : GENRES.map((g) => g.id);
  const diffs = getCustomAllowedDiffs(config.diffVal || 'all');
  const desiredCount = Number(config.count) || 20;
  const timeLimitSec = Math.max(0, Number(config.timeLimitSec) || 0);
  const passRate = Math.min(100, Math.max(10, Number(config.passRate) || 75));

  const candidateIds = QUESTION_IDS.filter((id) => genreIds.includes(ID_TO_GENRE[id])).filter((id) =>
    diffs.some((d) => IDS_BY_DIFF[d]?.includes(id)),
  );
  if (candidateIds.length === 0) {
    showToast('条件に一致する問題がありません。分野や難易度を変更してください。');
    return;
  }

  isLoadingQuiz = true;
  let picked;
  try {
    const unseen = shuffle(candidateIds.filter((id) => !state.seenIds.includes(id)));
    const seen = shuffle(candidateIds.filter((id) => state.seenIds.includes(id)));
    const chosenIds = [...unseen, ...seen].slice(0, Math.min(candidateIds.length, desiredCount));
    const loaded = await loadQuestionsByIds(chosenIds);
    picked = shuffle(loaded).map((q) => shuffleQuestionChoices(q));
  } catch {
    isLoadingQuiz = false;
    showToast('問題データの読み込みに失敗しました。通信状況を確認してください。');
    return;
  }
  isLoadingQuiz = false;

  const isCbt = selectedExamStyle === 'cbt';
  const fieldLabel = genreIds.length === GENRES.length
    ? '全48分野'
    : genreIds.length === 1
      ? (GENRE_MAP[genreIds[0]]?.shortName || '1分野')
      : `${genreIds.length}分野選択`;

  session = {
    sessionId: makeSessionId(),
    genreId: `custom:${genreIds.length === GENRES.length ? 'all' : genreIds.slice(0, 3).join('-')}`,
    genreLabel: `自作検定（${fieldLabel}・${picked.length}問）`,
    mode: 'custom',
    cbtMode: isCbt,
    customPassRate: passRate,
    customConfig: { genreIds, diffVal: config.diffVal || 'all', count: desiredCount, timeLimitSec, passRate },
    cbtElapsedSec: 0,
    sessionStartMs: Date.now(),
    receiptCode: generateReceiptCode(),
    examRemainingSec: timeLimitSec,
    questions: picked,
    index: 0,
    selections: {},
    reviewFlags: {},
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
  persistActiveSession();
  navigate('quiz');
  renderCurrentQuestion();
}

async function startUltraChallenge(count = 20) {
  if (isLoadingQuiz) return;
  const total = ULTRA_IDS.length;
  const n = Math.min(total, Math.max(1, Number(count) || 20));
  const seenSet = new Set(state.seenIds || []);
  const recentList = Array.isArray(state.recentUltraIds)
    ? state.recentUltraIds.filter((id) => ULTRA_IDS.includes(id))
    : [];
  const recentSet = new Set(recentList);

  // 未出題かつ直近未使用 → 既出だが直近未使用 → 次周期（直近使用をリセットしてシャッフル）の優先順
  const freshUnseen = shuffle(ULTRA_IDS.filter((id) => !seenSet.has(id) && !recentSet.has(id)));
  const freshSeen = shuffle(ULTRA_IDS.filter((id) => seenSet.has(id) && !recentSet.has(id)));
  const freshAll = [...freshUnseen, ...freshSeen];
  let chosenIds;
  let cycleWrapped = false;
  if (freshAll.length >= n) {
    chosenIds = freshAll.slice(0, n);
  } else {
    cycleWrapped = true;
    const leftover = freshAll;
    const leftoverSet = new Set(leftover);
    const recycled = shuffle(ULTRA_IDS.filter((id) => !leftoverSet.has(id)));
    chosenIds = [...leftover, ...recycled].slice(0, n);
  }
  const orderedIds = shuffle(chosenIds);

  // 出題履歴を更新（1周完了時は新周期として今回の出題IDのみ保持）
  state.recentUltraIds = cycleWrapped || n >= total
    ? [...orderedIds]
    : [...new Set([...recentList, ...orderedIds])];
  saveState(state);
  renderUltraBoxProgress();

  isLoadingQuiz = true;
  let picked;
  try {
    const loaded = await loadQuestionsByIds(orderedIds);
    picked = shuffle(loaded).map((q) => shuffleQuestionChoices(q));
  } catch {
    isLoadingQuiz = false;
    showToast('極問データの読み込みに失敗しました。通信状況を確認してください。');
    return;
  }
  isLoadingQuiz = false;
  const isCbt = selectedExamStyle === 'cbt';
  session = {
    sessionId: makeSessionId(),
    genreId: `ultra:${n}`,
    genreLabel: `極問チャレンジ（激ムズ${picked.length}問）`,
    mode: 'ultra',
    cbtMode: isCbt,
    ultraCount: n,
    cbtElapsedSec: 0,
    sessionStartMs: Date.now(),
    receiptCode: generateReceiptCode(),
    examRemainingSec: isCbt ? picked.length * 45 : 0,
    questions: picked,
    index: 0,
    selections: {},
    reviewFlags: {},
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
  persistActiveSession();
  navigate('quiz');
  renderCurrentQuestion();
}

function renderSpecialtyControls() {
  const sel = document.getElementById('specialty-select');
  if (sel && sel.dataset.populated !== '1') {
    sel.innerHTML = GENRES.map((g) => {
      const cnt = GENRE_COUNTS[g.id] || 0;
      return `<option value="${g.id}">${escapeHtml(g.name)}（${cnt}問プール）</option>`;
    }).join('');
    sel.dataset.populated = '1';
  }
  const wrap = document.getElementById('flagship-certs');
  if (!wrap) return;
  wrap.innerHTML = FLAGSHIP_CERT_IDS.map((id) => {
    const g = GENRE_MAP[id];
    if (!g) return '';
    const rec = state.passedCerts?.[id];
    const passed = Boolean(rec?.passed);
    return `<button type="button" class="flagship-cert-btn ${passed ? 'is-passed' : ''}" data-start-cert="${id}">
      ${icon('awardSeal')}
      <span>${escapeHtml(g.shortName)} 認定${passed ? `（合格${rec.bestRate}%）` : ''}</span>
    </button>`;
  }).join('');
  wrap.querySelectorAll('[data-start-cert]').forEach((btn) => {
    btn.addEventListener('click', () => startSpecialtyCert(btn.dataset.startCert));
  });
}

async function startSpecialtyCert(genreId) {
  const g = GENRE_MAP[genreId];
  if (!g || isLoadingQuiz) return;
  isLoadingQuiz = true;
  let fullPool;
  try {
    fullPool = await loadGenreQuestions(genreId);
  } catch {
    isLoadingQuiz = false;
    showToast('問題データの読み込みに失敗しました。通信状況を確認してください。');
    return;
  }
  isLoadingQuiz = false;
  const certCount = fullPool.length >= 40 ? 25 : Math.min(20, fullPool.length);

  // 直近の認定試験で出題したIDを避けて優先的に新鮮なセットを選ぶ（毎回違う内容＆順番）
  const recentSet = new Set(state.recentCertIds?.[genreId] || []);
  const fresh = shuffle(fullPool.filter((q) => !recentSet.has(q.id)));
  const older = shuffle(fullPool.filter((q) => recentSet.has(q.id)));
  const picked = shuffle([...fresh, ...older].slice(0, certCount)).map((q) => shuffleQuestionChoices(q));

  if (!state.recentCertIds) state.recentCertIds = {};
  state.recentCertIds[genreId] = picked.map((q) => q.id);
  saveState(state);

  const isCbt = selectedExamStyle === 'cbt';
  session = {
    sessionId: makeSessionId(),
    genreId: `cert:${genreId}`,
    genreLabel: `${g.name} 専門認定`,
    mode: 'cert',
    cbtMode: isCbt,
    certGenreId: genreId,
    certPassRate: 75,
    certBonusKp: 120,
    cbtElapsedSec: 0,
    sessionStartMs: Date.now(),
    receiptCode: generateReceiptCode(),
    examRemainingSec: isCbt ? certCount * 30 : 0,
    questions: picked,
    index: 0,
    selections: {},
    reviewFlags: {},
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
  persistActiveSession();
  navigate('quiz');
  renderCurrentQuestion();
}

async function startSingleQuestionChallenge(questionId) {
  if (isLoadingQuiz) return;
  isLoadingQuiz = true;
  let raw;
  try {
    raw = await loadQuestionById(questionId);
  } catch {
    isLoadingQuiz = false;
    showToast('問題データの読み込みに失敗しました。');
    return;
  }
  isLoadingQuiz = false;
  if (!raw) {
    showToast(`指定された問題ID（${questionId}）が見つかりませんでした。`);
    return;
  }
  const g = GENRE_MAP[raw.genre];
  const q = shuffleQuestionChoices(raw);
  session = {
    sessionId: makeSessionId(),
    genreId: raw.genre,
    genreLabel: `${g ? g.name : '知識'} 1問チャレンジ`,
    mode: 'single',
    cbtMode: false,
    questions: [q],
    index: 0,
    selections: {},
    reviewFlags: {},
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

async function startExamGrade(gradeId) {
  const exam = EXAM_GRADE_MAP[gradeId];
  if (!exam || isLoadingQuiz) return;
  isLoadingQuiz = true;
  let pool;
  try {
    pool = await buildExamQuestions(exam);
  } catch {
    isLoadingQuiz = false;
    showToast('問題データの読み込みに失敗しました。通信状況を確認してください。');
    return;
  }
  isLoadingQuiz = false;
  const isCbt = selectedExamStyle === 'cbt';
  session = {
    sessionId: makeSessionId(),
    genreId: `exam:${exam.id}`,
    genreLabel: `${exam.name}（${exam.subtitle}）`,
    mode: 'exam',
    cbtMode: isCbt,
    exam,
    cbtElapsedSec: 0,
    sessionStartMs: Date.now(),
    receiptCode: generateReceiptCode(),
    examRemainingSec: exam.timeLimitSec || 0,
    questions: pool,
    index: 0,
    selections: {},
    reviewFlags: {},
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
  persistActiveSession();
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

  if ((session.mode === 'exam' || session.mode === 'cert' || session.mode === 'custom' || session.mode === 'ultra') && session.examRemainingSec > 0) {
    timerEl.hidden = false;
    timerEl.textContent = `残り ${formatClock(session.examRemainingSec)}`;
    timerEl.classList.toggle('is-low', session.examRemainingSec <= 30);
    let tick = 0;
    timerInterval = setInterval(() => {
      session.examRemainingSec -= 1;
      session.cbtElapsedSec = (session.cbtElapsedSec || 0) + 1;
      tick += 1;
      timerEl.textContent = `残り ${formatClock(session.examRemainingSec)}`;
      timerEl.classList.toggle('is-low', session.examRemainingSec <= 30);
      if (tick % 5 === 0) persistActiveSession();
      if (session.examRemainingSec <= 0) {
        stopTimer();
        if (session.cbtMode) {
          submitCbtExam(true);
        } else {
          for (let i = session.index; i < session.questions.length; i += 1) {
            if (i === session.index && session.answered) continue;
            const q = session.questions[i];
            if (session.records.some((r) => r.question.id === q.id)) continue;
            recordQuestionResult(state, q, false);
            session.records.push({ question: q, selectedIdx: -1, isCorrect: false, isTimeout: true, gained: 0 });
          }
          finishSession();
        }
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
  timerEl.textContent = `残り ${remaining}s`;
  timerEl.classList.remove('is-low');

  timerInterval = setInterval(() => {
    remaining -= 1;
    timerEl.textContent = `残り ${remaining}s`;
    timerEl.classList.toggle('is-low', remaining <= 5);
    if (remaining <= 0) {
      stopTimer();
      handleAnswer(-1, 0);
    }
  }, 1000);
}

function renderCbtNavStrip() {
  const strip = document.getElementById('cbt-nav-strip');
  const finishBtn = document.getElementById('btn-cbt-finish');
  if (!strip || !session) return;
  if (session.cbtMode) {
    finishBtn.hidden = false;
    strip.innerHTML = session.questions.map((_, i) => {
      const hasPick = session.selections?.[i] !== undefined;
      const flagged = Boolean(session.reviewFlags?.[i]);
      let cls = 'cbt-dot';
      if (i === session.index) cls += ' is-current';
      if (hasPick) cls += ' is-answered';
      if (flagged) cls += ' is-flagged';
      return `<button type="button" class="${cls}" data-cbt-jump="${i}" aria-label="第${i + 1}問へ移動">${i + 1}</button>`;
    }).join('');
    strip.querySelectorAll('[data-cbt-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        session.index = Number(btn.dataset.cbtJump);
        persistActiveSession();
        renderCurrentQuestion();
        window.scrollTo({ top: 0, behavior: 'instant' });
      });
    });
    const status = document.getElementById('cbt-bottom-status');
    if (status) {
      status.textContent = `解答済 ${Object.keys(session.selections || {}).length} / ${session.questions.length}（提出前は何度でも修正可）`;
    }
  } else {
    finishBtn.hidden = true;
    const frontier = Math.min(session.records.length, session.questions.length - 1);
    strip.innerHTML = session.questions.map((q, i) => {
      const rec = getRecordForCurrentQuestion(q);
      const canJump = Boolean(rec) || i === frontier;
      let cls = 'cbt-dot';
      if (i === session.index) cls += ' is-current';
      if (rec) cls += rec.isCorrect ? ' is-ok' : ' is-ng';
      if (canJump) {
        cls += ' is-clickable';
        return `<button type="button" class="${cls}" data-quiz-jump="${i}" aria-label="第${i + 1}問へ移動">${i + 1}</button>`;
      }
      return `<span class="${cls}" aria-label="第${i + 1}問">${i + 1}</span>`;
    }).join('');
    strip.querySelectorAll('[data-quiz-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = Number(btn.dataset.quizJump);
        if (Number.isInteger(target) && target >= 0 && target < session.questions.length) {
          stopTimer();
          session.index = target;
          persistActiveSession();
          renderCurrentQuestion();
          window.scrollTo({ top: 0, behavior: 'instant' });
        }
      });
    });
    const status = document.getElementById('cbt-bottom-status');
    if (status) {
      status.textContent = `解答済 ${session.records.length} / ${session.questions.length}（番号ボタンで振り返り可）`;
    }
  }
}

function submitCbtExam(isTimeout = false) {
  if (!session || !session.cbtMode) return;
  const total = session.questions.length;
  const answeredCount = Object.keys(session.selections || {}).length;
  if (!isTimeout && answeredCount < total) {
    if (!window.confirm(`未解答の問題が ${total - answeredCount} 問あります。このまま提出して一括採点しますか？`)) {
      return;
    }
  }
  stopTimer();
  session.records = [];
  session.correctCount = 0;
  session.streak = 0;
  session.bestStreak = 0;

  const answeredKeys = Object.keys(session.selections || {});
  const totalElapsed = session.cbtElapsedSec > 0
    ? session.cbtElapsedSec
    : (session.sessionStartMs ? (Date.now() - session.sessionStartMs) / 1000 : 0);
  const perQuestionSec = answeredKeys.length > 0 && totalElapsed > 0
    ? Math.min(180, Math.max(0.5, totalElapsed / answeredKeys.length))
    : 0;

  for (let i = 0; i < total; i += 1) {
    const q = session.questions[i];
    const picked = session.selections?.[i];
    const hasPick = picked !== undefined;
    const isCorrect = hasPick && picked === q.answer;
    recordQuestionResult(state, q, isCorrect, hasPick ? perQuestionSec : 0);
    let gained = 0;
    if (isCorrect) {
      session.correctCount += 1;
      session.streak += 1;
      if (session.streak > session.bestStreak) session.bestStreak = session.streak;
      const baseKp = q.ultra ? 50 : (q.difficulty === 1 ? 15 : q.difficulty === 2 ? 25 : 35);
      gained = baseKp;
      addKp(state, gained, q.ultra ? `極問CBT正解（${q.id}）` : `CBT正解（${q.id}）`);
      session.earnedKp += gained;
    } else {
      session.streak = 0;
    }
    session.records.push({
      question: q,
      selectedIdx: hasPick ? picked : -1,
      isCorrect,
      isTimeout: !hasPick,
      gained,
      elapsedSec: hasPick ? perQuestionSec : 0,
    });
  }
  finishSession();
}

function updateReviewFlagButton() {
  const btn = document.getElementById('btn-review-flag');
  if (!btn || !session) return;
  if (!session.cbtMode) {
    btn.hidden = true;
    return;
  }
  btn.hidden = false;
  const flagged = Boolean(session.reviewFlags?.[session.index]);
  btn.classList.toggle('is-saved', flagged);
  btn.innerHTML = `${icon('reviewFlag')}<span>${flagged ? '見直し中' : '見直す'}</span>`;
  btn.setAttribute('aria-pressed', String(flagged));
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
  updateReviewFlagButton();
  updateBookmarkButton();

  document.getElementById('quiz-genre-label').textContent = session.genreLabel;
  document.getElementById('quiz-mode-label').textContent = `${MODE_LABELS[session.mode] || session.mode}${session.cbtMode ? '（本番CBT）' : ''}`;
  document.getElementById('quiz-progress-text').textContent = `${session.index + 1} / ${session.questions.length}`;

  const streakEl = document.getElementById('quiz-streak-text');
  if (!session.cbtMode && session.streak >= 2) {
    streakEl.hidden = false;
    streakEl.textContent = `${session.streak}連続`;
  } else {
    streakEl.hidden = true;
  }

  const pct = (session.index / session.questions.length) * 100;
  document.getElementById('quiz-progress-fill').style.transform = `scaleX(${pct / 100})`;
  document.getElementById('quiz-progress-fill').style.width = '100%';

  document.getElementById('q-difficulty').textContent = DIFF_LABELS[q.difficulty] || '標準';
  const qTypeEl = document.getElementById('q-type');
  qTypeEl.textContent = q.type || '知識';
  qTypeEl.classList.toggle('is-ultra', Boolean(q.ultra));
  document.getElementById('q-id').textContent = `ID: ${q.id}`;
  document.getElementById('q-text').innerHTML = formatRichText(q.question);

  const dgWrap = document.getElementById('q-diagram');
  if (q.diagram) {
    dgWrap.innerHTML = renderDiagram(q.diagram);
    dgWrap.hidden = false;
  } else {
    dgWrap.innerHTML = '';
    dgWrap.hidden = true;
  }

  const codeWrap = document.getElementById('q-code');
  if (q.code) {
    document.getElementById('q-code-text').textContent = q.code;
    codeWrap.hidden = false;
  } else {
    codeWrap.hidden = true;
  }

  const scenarioBox = document.getElementById('q-scenario');
  if (q.scenario) {
    scenarioBox.hidden = false;
    document.getElementById('q-scenario-text').innerHTML = formatRichText(q.scenario);
  } else {
    scenarioBox.hidden = true;
  }

  const currentPick = session.selections?.[session.index];
  const choicesGrid = document.getElementById('choices-grid');
  choicesGrid.innerHTML = q.choices.map((text, idx) => `
    <button type="button" class="choice-btn ${session.cbtMode && currentPick === idx ? 'is-cbt-selected' : ''}" data-choice="${idx}">
      <span class="choice-key">${KEY_LABELS[idx]}</span>
      <span>${formatRichText(text)}</span>
    </button>
  `).join('');

  choicesGrid.querySelectorAll('[data-choice]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.choice);
      if (session.cbtMode) {
        if (!session.selections) session.selections = {};
        session.selections[session.index] = idx;
        playTone('click');
        choicesGrid.querySelectorAll('.choice-btn').forEach((b, i) => b.classList.toggle('is-cbt-selected', i === idx));
        renderCbtNavStrip();
        persistActiveSession();
        return;
      }
      if (session.answered) return;
      const elapsedSec = (Date.now() - session.questionStartAt) / 1000;
      handleAnswer(idx, elapsedSec);
    });
  });

  const cbtBottom = document.getElementById('cbt-bottom-nav');
  if (session.cbtMode) {
    cbtBottom.hidden = false;
    document.getElementById('btn-cbt-prev').disabled = session.index === 0;
    const nextCbt = document.getElementById('btn-cbt-next');
    nextCbt.hidden = false;
    nextCbt.textContent = session.index + 1 >= session.questions.length ? '提出して一括採点' : '次の問題';
  } else if (session.index > 0 || session.records.length > 0) {
    cbtBottom.hidden = false;
    document.getElementById('btn-cbt-prev').disabled = session.index === 0;
    const nextCbt = document.getElementById('btn-cbt-next');
    const recCheck = getRecordForCurrentQuestion(q);
    nextCbt.hidden = !recCheck;
    nextCbt.textContent = session.index + 1 >= session.questions.length ? '結果レポートを見る' : '次の問題';
  } else {
    cbtBottom.hidden = true;
  }

  const shareBarReset = document.getElementById('share-link-bar');
  if (shareBarReset) shareBarReset.hidden = true;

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
  const sourceWrapReset = document.getElementById('feedback-source');
  if (sourceWrapReset) sourceWrapReset.hidden = true;

  // 逐次解説モードで既に解答済みの問題に戻った場合は、再採点せず保存済みの解説を復元
  const existingRec = !session.cbtMode ? getRecordForCurrentQuestion(q) : null;
  if (existingRec) {
    stopTimer();
    session.answered = true;
    applyFeedbackUI(q, existingRec.selectedIdx, existingRec.isCorrect, existingRec.isTimeout, existingRec.breakdown || (existingRec.gained > 0 ? `+${existingRec.gained} KP` : '+0 KP'), true);
    return;
  }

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
    saveState(state);
    updateHeaderStats();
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

  const clampedElapsed = !isTimeout && Number.isFinite(elapsedSec) && elapsedSec > 0
    ? Math.min(180, Math.max(0.5, elapsedSec))
    : 0;
  recordQuestionResult(state, q, isCorrect, clampedElapsed);

  let gained = 0;
  let breakdown = '';
  if (isCorrect) {
    session.correctCount += 1;
    session.streak += 1;
    if (session.streak > session.bestStreak) session.bestStreak = session.streak;

    const baseKp = q.ultra ? 50 : (q.difficulty === 1 ? 15 : q.difficulty === 2 ? 25 : 35);
    const streakBonus = session.streak >= 3 ? Math.min(20, (session.streak - 2) * 5) : 0;
    const speedBonus = session.mode === 'speed' && elapsedSec > 0 && elapsedSec <= 8 ? 10 : 0;
    gained = baseKp + streakBonus + speedBonus;
    addKp(state, gained, q.ultra ? `極問正解ボーナス（${q.id}）` : `正解ボーナス（${q.id}）`);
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

  if (!session.records.some((r) => r.question.id === q.id)) {
    session.records.push({
      question: q,
      selectedIdx,
      isCorrect,
      isTimeout,
      gained,
      breakdown,
      elapsedSec: clampedElapsed,
    });
  }

  checkNewAchievements();
  saveState(state);
  persistActiveSession();
  updateHeaderStats();
  renderCbtNavStrip();

  applyFeedbackUI(q, selectedIdx, isCorrect, isTimeout, breakdown, false);
}

function applyFeedbackUI(q, selectedIdx, isCorrect, isTimeout, breakdown, isRevisiting) {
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
  document.getElementById('feedback-kp').textContent = isRevisiting ? `振り返り中（${breakdown}）` : breakdown;
  document.getElementById('feedback-correct-answer').innerHTML = `正答: ${KEY_LABELS[q.answer]}. ${formatRichText(q.choices[q.answer])}`;
  document.getElementById('feedback-exp-text').innerHTML = formatRichText(q.explanation);

  const triviaWrap = document.getElementById('feedback-trivia');
  if (q.trivia) {
    triviaWrap.hidden = false;
    document.getElementById('feedback-trivia-text').textContent = q.trivia;
  } else {
    triviaWrap.hidden = true;
  }

  const sourceWrap = document.getElementById('feedback-source');
  const sourceLink = document.getElementById('feedback-source-link');
  const src = getQuestionSource(q);
  if (sourceWrap && sourceLink && src) {
    sourceLink.textContent = src.label;
    sourceLink.href = src.url;
    sourceWrap.hidden = false;
  } else if (sourceWrap) {
    sourceWrap.hidden = true;
  }

  const prevBtn = document.getElementById('btn-prev-question');
  if (prevBtn) {
    prevBtn.hidden = session.index <= 0;
  }
  const nextBtn = document.getElementById('btn-next-question');
  nextBtn.textContent = session.index + 1 >= session.questions.length ? '結果レポートを見る' : '次の問題へ';

  const bottomNav = document.getElementById('cbt-bottom-nav');
  const bottomNext = document.getElementById('btn-cbt-next');
  const bottomPrev = document.getElementById('btn-cbt-prev');
  if (bottomNav && !session.cbtMode && session.questions.length > 1) {
    bottomNav.hidden = false;
    if (bottomPrev) bottomPrev.disabled = session.index === 0;
    if (bottomNext) {
      bottomNext.hidden = false;
      bottomNext.textContent = session.index + 1 >= session.questions.length ? '結果レポートを見る' : '次の問題';
    }
  }

  const panel = document.getElementById('feedback-panel');
  panel.hidden = false;
  if (!isRevisiting) {
    panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

function advanceQuestion() {
  if (!session || !session.answered) return;
  if (session.index + 1 < session.questions.length) {
    session.index += 1;
    persistActiveSession();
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
  const saved = state.inProgressSession;
  if (saved) {
    const sameSession = Boolean(saved.sessionId && session.sessionId && saved.sessionId === session.sessionId);
    const sameLegacyReceipt = Boolean(!saved.sessionId && saved.receiptCode && saved.receiptCode === session.receiptCode);
    const sameLegacyQuiz = Boolean(!saved.sessionId && !saved.receiptCode && saved.mode === session.mode && saved.genreId === session.genreId);
    if (sameSession || sameLegacyReceipt || sameLegacyQuiz) {
      clearSavedSession();
    }
  }
  const total = session.questions.length;
  const correct = session.correctCount;
  const accuracy = Math.round((correct / total) * 100);
  const grade = computeGrade(accuracy);

  const isExam = session.mode === 'exam' && Boolean(session.exam);
  const isCert = session.mode === 'cert' && Boolean(session.certGenreId);
  const isCustom = session.mode === 'custom';
  const passThreshold = isCert
    ? (session.certPassRate || 75)
    : isCustom
      ? (session.customPassRate || 75)
      : isExam
        ? session.exam.passRate
        : 0;
  const excellentThreshold = isCert ? 88 : isCustom ? 92 : isExam ? session.exam.excellentRate : 95;
  const examPassed = (isExam || isCert || isCustom) && accuracy >= passThreshold;
  const examExcellent = (isExam || isCert || isCustom) && accuracy >= excellentThreshold;
  const receiptCode = session.receiptCode || generateReceiptCode();

  // セッション内の難易度別内訳＆平均解答時間
  const diffBreakdown = { 1: { a: 0, c: 0 }, 2: { a: 0, c: 0 }, 3: { a: 0, c: 0 } };
  let timeSum = 0;
  let timeCnt = 0;
  for (const r of session.records) {
    const dk = [1, 2, 3].includes(r.question?.difficulty) ? r.question.difficulty : 2;
    diffBreakdown[dk].a += 1;
    if (r.isCorrect) diffBreakdown[dk].c += 1;
    if (Number.isFinite(r.elapsedSec) && r.elapsedSec > 0) {
      timeSum += r.elapsedSec;
      timeCnt += 1;
    }
  }
  const avgTimeSec = timeCnt > 0 ? Number((timeSum / timeCnt).toFixed(1)) : null;

  // 前回受験との比較（同じジャンル・モードがあれば優先、なければ直前の受験記録）
  const prevSame = state.history.find((h) => h.mode === session.mode && h.genreId === session.genreId);
  const prevAny = state.history[0] || null;
  const compareTarget = prevSame || prevAny;

  if (isCert) {
    if (!state.passedCerts) state.passedCerts = {};
    const prev = state.passedCerts[session.certGenreId] || { passed: false, bestRate: 0, attempts: 0 };
    const firstPass = examPassed && !prev.passed;
    state.passedCerts[session.certGenreId] = {
      passed: prev.passed || examPassed,
      excellent: Boolean(prev.excellent || examExcellent),
      bestRate: Math.max(prev.bestRate || 0, accuracy),
      attempts: (prev.attempts || 0) + 1,
      lastAt: new Date().toISOString(),
      receiptCode: examPassed ? receiptCode : (prev.receiptCode || ''),
    };
    if (firstPass) {
      addKp(state, session.certBonusKp || 120, `${session.genreLabel} 初回認定ボーナス`);
      session.earnedKp += session.certBonusKp || 120;
    }
  } else if (isExam) {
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
    grade: isCert
      ? (examExcellent ? '特優認定' : examPassed ? '専門認定' : '再挑戦')
      : (isExam || isCustom)
        ? (examExcellent ? '優秀合格' : examPassed ? '合格' : '再挑戦')
        : grade.letter,
    earnedKp: session.earnedKp,
    spentKp: session.spentKp,
    bestStreak: session.bestStreak,
    avgTimeSec,
    diffBreakdown,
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
  document.getElementById('res-genre-title').textContent = isCert
    ? `${session.genreLabel}${examPassed ? ' 認定証' : ' 成績表'}`
    : isExam
      ? `${session.genreLabel} ${examPassed ? '合格通知証' : '成績通知書'}`
      : session.genreLabel;
  document.getElementById('res-score').textContent = `${correct} / ${total}`;
  document.getElementById('res-accuracy').textContent = `正答率 ${accuracy}%`;

  const passLine = document.getElementById('res-pass-line');
  if (isExam || isCert || isCustom) {
    passLine.hidden = false;
    passLine.textContent = examExcellent
      ? `基準 ${passThreshold}% を大きく上回り「${isCert ? '特優認定' : '優秀合格'}」を達成しました。`
      : examPassed
        ? `基準 ${passThreshold}% を達成し、${isCert ? '専門認定' : '合格'}と判定されました。`
        : `基準は ${passThreshold}% です（あと ${passThreshold - accuracy}% で${isCert ? '認定' : '合格'}）。`;
  } else {
    passLine.hidden = true;
  }

  const growthLine = document.getElementById('res-growth-line');
  if (growthLine) {
    if (compareTarget) {
      const diffPts = accuracy - compareTarget.accuracy;
      const sign = diffPts > 0 ? '+' : '';
      const label = prevSame ? '前回（同条件）' : '前回受験';
      growthLine.textContent = `${label} ${compareTarget.accuracy}点 → 今回 ${accuracy}点（${sign}${diffPts}点）`;
      growthLine.className = `result-growth-line ${diffPts > 0 ? 'is-up' : diffPts < 0 ? 'is-down' : ''}`;
      growthLine.hidden = false;
    } else {
      growthLine.hidden = true;
    }
  }

  const diffLine = document.getElementById('res-diff-line');
  if (diffLine) {
    const parts = [1, 2, 3]
      .filter((d) => diffBreakdown[d].a > 0)
      .map((d) => `${d === 1 ? '基礎' : d === 2 ? '標準' : '応用'} ${Math.round((diffBreakdown[d].c / diffBreakdown[d].a) * 100)}%（${diffBreakdown[d].c}/${diffBreakdown[d].a}）`);
    if (parts.length > 0) {
      diffLine.textContent = `難易度別: ${parts.join(' / ')}`;
      diffLine.hidden = false;
    } else {
      diffLine.hidden = true;
    }
  }

  document.getElementById('res-grade').textContent = isCert
    ? (examPassed ? '認定' : '再挑戦')
    : (isExam || isCustom)
      ? (examPassed ? '合格' : '再挑戦')
      : grade.letter;
  document.getElementById('res-grade').style.fontSize = (isExam || isCert || isCustom) ? (examPassed ? '26px' : '20px') : '';
  document.getElementById('res-grade-label').textContent = (isExam || isCert || isCustom)
    ? (examExcellent ? '特優' : examPassed ? (isCert ? '専門' : '認定') : `基準${passThreshold}%`)
    : grade.label;

  const stamp = document.getElementById('res-stamp');
  stamp.classList.toggle('is-high', (isExam || isCert || isCustom) ? examPassed : (grade.letter === 'S' || grade.letter === 'A'));

  document.getElementById('res-earned-kp').textContent = `+${session.earnedKp} KP`;
  document.getElementById('res-spent-kp').textContent = `${session.spentKp} KP`;
  document.getElementById('res-best-streak').textContent = `${session.bestStreak}問`;
  const avgTimeEl = document.getElementById('res-avg-time');
  if (avgTimeEl) avgTimeEl.textContent = avgTimeSec !== null ? `${avgTimeSec.toFixed(1)}秒/問` : '未記録';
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
    isCert,
    isCustom,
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
    isCert,
    isCustom,
    passed: examPassed,
    excellent: examExcellent,
    passRate: passThreshold,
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
        ${r.question.diagram ? `<div class="quiz-diagram-wrap">${renderDiagram(r.question.diagram)}</div>` : ''}
        ${r.question.code ? `<pre class="quiz-code-block"><code>${escapeHtml(r.question.code)}</code></pre>` : ''}
        <p><strong>正答:</strong> ${escapeHtml(KEY_LABELS[r.question.answer])}. ${formatRichText(r.question.choices[r.question.answer])}</p>
        <p><strong>あなたの回答:</strong> ${r.isTimeout ? '未解答 / 時間切れ' : `${escapeHtml(KEY_LABELS[r.selectedIdx])}. ${formatRichText(r.question.choices[r.selectedIdx])}`}</p>
        <p><strong>解説:</strong> ${formatRichText(r.question.explanation)}</p>
        ${(() => {
          const src = getQuestionSource(r.question);
          return src ? `<p><strong>参考資料:</strong> <a class="review-source-link" href="${escapeHtml(src.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(src.label)}</a></p>` : '';
        })()}
        <div class="review-actions">
          <button type="button" class="btn btn-outline-sm" data-review-copy="${escapeHtml(r.question.id)}">URLをコピー</button>
          <button type="button" class="btn btn-outline-sm" data-review-report="${escapeHtml(r.question.id)}">この問題の誤りを報告</button>
        </div>
      </div>
    </details>
  `).join('');
  reviewList.querySelectorAll('[data-review-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const url = getSingleQuestionUrl(btn.dataset.reviewCopy);
      const ok = await copyTextSafely(url);
      showToast(ok ? `URLをコピーしました: ${url}` : url);
    });
  });
  reviewList.querySelectorAll('[data-review-report]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const q = getQuestionFromCache(btn.dataset.reviewReport);
      const gId = q ? q.genre : ID_TO_GENRE[btn.dataset.reviewReport];
      const g = gId ? GENRE_MAP[gId] : null;
      navigate('contact');
      document.getElementById('contact-category').value = '問題の誤り・解説の指摘';
      const qidInput = document.getElementById('contact-qid-input');
      if (qidInput) qidInput.value = btn.dataset.reviewReport;
      document.getElementById('contact-message').value = `【問題ID: ${btn.dataset.reviewReport} / 分野: ${g ? g.name : ''}】\n該当箇所・修正内容：\n`;
      updateContactCharCounter();
      saveContactDraft();
      document.getElementById('contact-message').focus();
    });
  });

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
      articleEl.scrollIntoView({ behavior: 'instant', block: 'start' });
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

  const compLabel = (rate, ans) => {
    if (ans === 0) return '未着手';
    if (rate >= 85) return '定着';
    if (rate >= 70) return '良好';
    return '要強化';
  };
  legend.innerHTML = values.map((v) => `
    <div class="radar-legend-row">
      <span class="radar-legend-name">${escapeHtml(v.label)}</span>
      <span class="radar-legend-val">${v.answered > 0 ? `${v.rate}%（${v.correct}/${v.answered}） / ${compLabel(v.rate, v.answered)}` : '未受験'}</span>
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

function renderStreakCalendar() {
  const wrap = document.getElementById('streak-calendar');
  if (!wrap) return;
  const { current, best } = computeDayStreaks();
  document.getElementById('cal-current-streak').textContent = `${current}日`;
  document.getElementById('cal-best-streak').textContent = `${best}日`;

  const act = state.dailyActivity || {};
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const start = new Date(today);
  start.setDate(start.getDate() - 83); // 12 weeks = 84 days
  const keyOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  let html = '';
  for (let w = 0; w < 12; w += 1) {
    html += '<div class="streak-week">';
    for (let day = 0; day < 7; day += 1) {
      const cur = new Date(start);
      cur.setDate(start.getDate() + w * 7 + day);
      const key = keyOf(cur);
      const cnt = act[key] || 0;
      const lv = cnt >= 25 ? 'lv-4' : cnt >= 12 ? 'lv-3' : cnt >= 5 ? 'lv-2' : cnt >= 1 ? 'lv-1' : '';
      html += `<span class="streak-cell ${lv}" title="${key}: ${cnt}問"></span>`;
    }
    html += '</div>';
  }
  wrap.innerHTML = html;
}

function renderCertBadges() {
  const grid = document.getElementById('cert-badge-grid');
  const desc = document.getElementById('certs-summary-desc');
  if (!grid || !desc) return;
  const passedIds = Object.keys(state.passedCerts || {}).filter((id) => state.passedCerts[id]?.passed);
  desc.textContent = passedIds.length > 0
    ? `現在 ${passedIds.length} / ${GENRES.length} 分野で専門認定を取得済みです。`
    : 'まだ専門認定を取得していません。ホームの「専門認定試験」から挑戦できます。';
  grid.innerHTML = passedIds.map((id) => {
    const g = GENRE_MAP[id];
    const rec = state.passedCerts[id];
    if (!g) return '';
    return `<button type="button" class="cert-badge-card" data-cert-rechallenge="${id}">
      <div class="cert-badge-title">${escapeHtml(g.shortName)} ${rec.excellent ? '特優認定' : '専門認定'}</div>
      <div class="cert-badge-meta">最高 ${rec.bestRate}% / ${rec.attempts}回受験</div>
    </button>`;
  }).join('');
  grid.querySelectorAll('[data-cert-rechallenge]').forEach((btn) => {
    btn.addEventListener('click', () => startSpecialtyCert(btn.dataset.certRechallenge));
  });
}

function renderProficiencyReport() {
  // 1) 前回受験からの成績変化 ＋ 直近10回推移SVG
  const headEl = document.getElementById('growth-headline');
  const subEl = document.getElementById('growth-sub');
  const sparkWrap = document.getElementById('growth-spark-wrap');
  if (headEl && subEl && sparkWrap) {
    if (state.history.length >= 2) {
      const latest = state.history[0];
      const prev = state.history[1];
      const diff = latest.accuracy - prev.accuracy;
      const cls = diff > 0 ? 'delta-up' : diff < 0 ? 'delta-down' : '';
      const sign = diff > 0 ? '+' : '';
      headEl.innerHTML = `前回 ${prev.accuracy}点 → 今回 ${latest.accuracy}点 <span class="${cls}">(${sign}${diff}点)</span>`;
      subEl.textContent = `最新: ${latest.genreLabel}（${latest.correct}/${latest.total}問） / 直前: ${prev.genreLabel}（${prev.correct}/${prev.total}問）`;
    } else if (state.history.length === 1) {
      const only = state.history[0];
      headEl.textContent = `初回記録 ${only.accuracy}点（${only.correct}/${only.total}問）`;
      subEl.textContent = 'もう一度受験すると前回からの成長スコア（例: 前回72点 → 今回86点）が表示されます。';
    } else {
      headEl.textContent = '2回以上受験すると成長スコアが表示されます';
      subEl.textContent = '直近の正答率推移と平均解答時間の変化を記録します。';
    }

    const recent = state.history.slice(0, 10).reverse();
    if (recent.length >= 2) {
      const w = 320;
      const h = 76;
      const padX = 16;
      const padY = 12;
      const pts = recent.map((item, idx) => {
        const x = padX + ((w - padX * 2) * idx) / (recent.length - 1);
        const y = padY + (h - padY * 2) * (1 - item.accuracy / 100);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      }).join(' ');
      const circles = recent.map((item, idx) => {
        const x = padX + ((w - padX * 2) * idx) / (recent.length - 1);
        const y = padY + (h - padY * 2) * (1 - item.accuracy / 100);
        return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${idx === recent.length - 1 ? 4 : 2.8}" fill="${idx === recent.length - 1 ? 'var(--accent-stamp)' : 'var(--accent-primary)'}"><title>${escapeHtml(item.genreLabel)}: ${item.accuracy}%</title></circle>`;
      }).join('');
      sparkWrap.innerHTML = `
        <svg class="growth-spark-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="直近${recent.length}回の正答率推移">
          <line x1="${padX}" y1="${padY}" x2="${w - padX}" y2="${padY}" stroke="var(--border-line)" stroke-dasharray="3 3"/>
          <line x1="${padX}" y1="${h / 2}" x2="${w - padX}" y2="${h / 2}" stroke="var(--border-line)" stroke-dasharray="3 3"/>
          <line x1="${padX}" y1="${h - padY}" x2="${w - padX}" y2="${h - padY}" stroke="var(--border-line)"/>
          <polyline fill="none" stroke="var(--accent-primary)" stroke-width="2.2" points="${pts}"/>
          ${circles}
        </svg>
      `;
    } else {
      sparkWrap.innerHTML = '';
    }
  }

  // 2) 基礎 / 標準 / 応用 正答率 ＋ 平均解答時間
  const metricsWrap = document.getElementById('proficiency-metrics');
  if (metricsWrap) {
    const ds = state.diffStats || {};
    const diffCard = (d, label) => {
      const a = ds[d]?.answered || 0;
      const c = ds[d]?.correct || 0;
      const pct = a > 0 ? Math.round((c / a) * 100) : null;
      return `
        <div class="prof-tile">
          <span class="prof-tile-label">${label}の正答率</span>
          <span class="prof-tile-val">${pct !== null ? `${pct}%` : '未記録'}</span>
          <span class="prof-tile-sub">${a > 0 ? `${c} / ${a}問正解` : '解答後に集計'}</span>
          <div class="mini-bar"><div class="mini-bar-fill" style="width:${pct ?? 0}%; background:var(--accent-primary)"></div></div>
        </div>
      `;
    };
    const tc = state.timingStats?.count || 0;
    const tt = state.timingStats?.totalSec || 0;
    const avg = tc > 0 ? (tt / tc).toFixed(1) : null;
    metricsWrap.innerHTML = `
      ${diffCard(1, '基礎問題')}
      ${diffCard(2, '標準問題')}
      ${diffCard(3, '応用・難問')}
      <div class="prof-tile">
        <span class="prof-tile-label">平均解答時間</span>
        <span class="prof-tile-val">${avg !== null ? `${avg}秒` : '未記録'}</span>
        <span class="prof-tile-sub">${tc > 0 ? `計測 ${tc}問平均` : '今後の解答から自動計測'}</span>
      </div>
    `;
  }

  // 3) 得意分野 / 苦手分野 TOP3
  const swWrap = document.getElementById('strength-weakness-grid');
  if (swWrap) {
    const played = GENRES.map((g) => {
      const gs = state.genreStats[g.id];
      if (!gs || !gs.answered) return null;
      return {
        id: g.id,
        name: g.name,
        shortName: g.shortName,
        answered: gs.answered,
        correct: gs.correct,
        rate: Math.round((gs.correct / gs.answered) * 100),
      };
    }).filter(Boolean);

    const strengths = [...played].sort((a, b) => (b.rate - a.rate) || (b.answered - a.answered)).slice(0, 3);
    const weaknesses = [...played].sort((a, b) => (a.rate - b.rate) || (b.answered - a.answered)).slice(0, 3);

    const renderList = (items, emptyMsg, btnLabel) => {
      if (items.length === 0) return `<p class="prof-tile-sub">${emptyMsg}</p>`;
      return `<ul class="sw-list">${items.map((item) => `
        <li class="sw-row">
          <span>${escapeHtml(item.shortName)}</span>
          <span class="sw-row-meta">${item.rate}%（${item.correct}/${item.answered}）</span>
          <button type="button" class="sw-challenge-btn" data-sw-genre="${item.id}">${btnLabel}</button>
        </li>
      `).join('')}</ul>`;
    };

    swWrap.innerHTML = `
      <div class="sw-card">
        <h4>得意分野（正答率 上位）</h4>
        ${renderList(strengths, '分野ごとの問題に答えると得意分野が表示されます。', 'さらに挑む')}
      </div>
      <div class="sw-card">
        <h4>強化おすすめ分野（苦手・復習候補）</h4>
        ${renderList(weaknesses, '問題に答えると優先復習すべき分野が表示されます。', '克服する')}
      </div>
    `;
    swWrap.querySelectorAll('[data-sw-genre]').forEach((btn) => {
      btn.addEventListener('click', () => startQuiz({ genreId: btn.dataset.swGenre, mode: 'standard' }));
    });
  }
}

function renderRecords() {
  renderStreakCalendar();
  renderCertBadges();
  renderProficiencyReport();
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
    const totalQ = GENRE_COUNTS[g.id] || 0;
    const gs = state.genreStats[g.id] || { answered: 0, correct: 0 };
    const seen = state.seenIds.filter((id) => ID_TO_GENRE[id] === g.id).length;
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

const CONTACT_DRAFT_KEY = 'chiken_contact_draft_v1';
let lastContactReceiptText = '';

const CONTACT_TEMPLATES = {
  '問題の誤り・解説の指摘': '【問題ID: （例: ult-01）】\n該当箇所：（問題文 / 選択肢 / 正解 / 解説 / 参考資料）\n誤りの内容・修正案：\n根拠・参考URL（任意）：\n',
  '新ジャンル・問題のリクエスト': '【希望ジャンル／テーマ】\n希望する難易度：（基礎 / 標準 / 極問）\n入れたいトピック例：\n',
  '不具合・表示崩れの報告': '【発生した画面】（例: ホーム / 模擬検定 / 結果 / 成績）\n【操作手順】\n【期待した動作と実際の状態】\n',
  'その他': 'ご意見・お問い合わせ内容をご記入ください。\n',
};

function generateContactReceiptCode() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const tail = Math.floor(Math.random() * 0xffff).toString(16).toUpperCase().padStart(4, '0');
  return `CKI-${y}${m}${day}-${tail}`;
}

function updateContactCharCounter() {
  const msg = document.getElementById('contact-message');
  const ctr = document.getElementById('contact-char-counter');
  if (!msg || !ctr) return;
  const len = msg.value.length;
  ctr.textContent = `${len.toLocaleString('ja-JP')} / 1,500`;
  ctr.classList.toggle('is-near', len >= 1300);
}

function saveContactDraft() {
  try {
    const cat = document.getElementById('contact-category')?.value || '';
    const reply = document.getElementById('contact-reply')?.value || '';
    const message = document.getElementById('contact-message')?.value || '';
    if (!reply && !message) {
      localStorage.removeItem(CONTACT_DRAFT_KEY);
      return;
    }
    localStorage.setItem(CONTACT_DRAFT_KEY, JSON.stringify({ cat, reply, message }));
    const st = document.getElementById('contact-draft-state');
    if (st) st.textContent = '下書き自動保存済み';
  } catch {
    // ignore storage errors
  }
}

function loadContactDraft() {
  try {
    const raw = localStorage.getItem(CONTACT_DRAFT_KEY);
    if (!raw) return;
    const d = JSON.parse(raw);
    const catEl = document.getElementById('contact-category');
    const replyEl = document.getElementById('contact-reply');
    const msgEl = document.getElementById('contact-message');
    if (catEl && d.cat) catEl.value = d.cat;
    if (replyEl && d.reply && !replyEl.value) replyEl.value = d.reply;
    if (msgEl && d.message && !msgEl.value) msgEl.value = d.message;
    updateContactCharCounter();
  } catch {
    // ignore
  }
}

function showContactStatus(message, kind) {
  const el = document.getElementById('contact-status');
  if (!el) return;
  el.textContent = message;
  el.className = `contact-status ${kind === 'ok' ? 'is-ok' : 'is-err'}`;
  el.hidden = false;
}

/* ---------- Events & Init ---------- */
function bindEvents() {
  const setSlot = (id, html) => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = html;
  };
  setSlot('header-emblem', brandEmblem());
  setSlot('footer-emblem', brandEmblem());
  setSlot('header-coin-icon', icon('coin'));
  setSlot('hero-play-icon', icon('play'));
  setSlot('search-icon-slot', icon('search'));
  setSlot('hint-bulb-icon', icon('bulb'));
  setSlot('hint-chevron-slot', icon('chevronDown'));
  setSlot('quiz-exit-btn', `${icon('arrowLeft')}<span>一覧に戻る</span>`);
  setSlot('x-logo-slot', icon('xLogo'));
  setSlot('mobile-menu-btn', icon('menu'));
  setSlot('ad-modal-close', icon('x'));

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
    document.documentElement.classList.add('theme-switching');
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    saveState(state);
    applyTheme();
    if (currentView === 'records') renderRadarChart();
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.documentElement.classList.remove('theme-switching');
      });
    });
  });

  document.getElementById('sound-toggle').addEventListener('click', () => {
    state.sound = !state.sound;
    saveState(state);
    updateSoundButton();
    showToast(state.sound ? '効果音をオンにしました。' : '効果音をオフにしました。');
  });

  // Hero actions
  document.getElementById('btn-start-mixed').addEventListener('click', () => {
    const safeMode = ['standard', 'study', 'speed'].includes(selectedMode) ? selectedMode : 'standard';
    startQuiz({ genreId: 'mixed', mode: safeMode });
  });
  document.getElementById('btn-scroll-exams')?.addEventListener('click', () => {
    document.getElementById('exams-section')?.scrollIntoView({ behavior: 'smooth' });
  });
  document.getElementById('btn-hero-ultra')?.addEventListener('click', () => {
    startUltraChallenge(10);
  });
  document.querySelectorAll('[data-start-ultra]').forEach((btn) => {
    btn.addEventListener('click', () => startUltraChallenge(Number(btn.dataset.startUltra) || 20));
  });

  // Modes
  document.querySelectorAll('#mode-grid .pill-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const m = btn.dataset.mode;
      if (m === 'daily' || m === 'weak' || m === 'bookmark') {
        startQuiz({ genreId: 'mixed', mode: m });
        return;
      }
      selectedMode = m;
      document.querySelectorAll('#mode-grid .pill-btn').forEach((b) => b.classList.toggle('is-selected', b === btn));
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

  // Resume banner actions
  document.getElementById('btn-resume-session').addEventListener('click', resumeSavedSession);
  document.getElementById('btn-discard-session').addEventListener('click', () => {
    if (!window.confirm('中断中の受験データを破棄しますか？')) return;
    clearSavedSession();
    renderResumeBanner();
    showToast('中断データを破棄しました。');
  });

  // Exam style toggle (CBT vs instant)
  document.querySelectorAll('#exam-style-toggle .style-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedExamStyle = btn.dataset.examStyle;
      document.querySelectorAll('#exam-style-toggle .style-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
    });
  });

  // Specialty certification launcher
  document.getElementById('btn-start-specialty-cert').addEventListener('click', () => {
    const id = document.getElementById('specialty-select').value;
    if (id) startSpecialtyCert(id);
  });

  // Custom exam builder (自作検定モード)
  document.querySelectorAll('#custom-presets [data-custom-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = btn.dataset.customPreset;
      document.querySelectorAll('#custom-presets .chip').forEach((c) => c.classList.toggle('is-active', c === btn));
      document.querySelectorAll('#custom-genre-list input[type="checkbox"]').forEach((cb) => {
        if (preset === 'all') cb.checked = true;
        else if (preset === 'clear') cb.checked = false;
        else cb.checked = GENRE_MAP[cb.value]?.field === preset;
      });
      updateCustomPoolPreview();
    });
  });
  ['custom-difficulty', 'custom-count'].forEach((id) => {
    document.getElementById(id)?.addEventListener('change', updateCustomPoolPreview);
  });
  document.getElementById('btn-start-custom-exam')?.addEventListener('click', () => {
    const genreIds = getSelectedCustomGenres();
    if (genreIds.length === 0) {
      showToast('1つ以上の分野を選択してください。');
      return;
    }
    startCustomExam({
      genreIds,
      diffVal: document.getElementById('custom-difficulty').value,
      count: Number(document.getElementById('custom-count').value) || 20,
      timeLimitSec: Number(document.getElementById('custom-time').value) || 0,
      passRate: Number(document.getElementById('custom-pass').value) || 75,
    });
  });

  // CBT controls
  document.getElementById('btn-review-flag').addEventListener('click', () => {
    if (!session || !session.cbtMode) return;
    if (!session.reviewFlags) session.reviewFlags = {};
    session.reviewFlags[session.index] = !session.reviewFlags[session.index];
    updateReviewFlagButton();
    renderCbtNavStrip();
    persistActiveSession();
  });
  document.getElementById('btn-prev-question')?.addEventListener('click', () => {
    if (!session || session.index <= 0) return;
    stopTimer();
    session.index -= 1;
    persistActiveSession();
    renderCurrentQuestion();
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
  document.getElementById('btn-cbt-prev')?.addEventListener('click', () => {
    if (!session || session.index <= 0) return;
    stopTimer();
    session.index -= 1;
    persistActiveSession();
    renderCurrentQuestion();
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
  document.getElementById('btn-cbt-next')?.addEventListener('click', () => {
    if (!session) return;
    if (session.cbtMode) {
      if (session.index + 1 < session.questions.length) {
        session.index += 1;
        persistActiveSession();
        renderCurrentQuestion();
        window.scrollTo({ top: 0, behavior: 'instant' });
      } else {
        submitCbtExam(false);
      }
    } else if (session.answered) {
      advanceQuestion();
    }
  });
  document.getElementById('btn-cbt-finish')?.addEventListener('click', () => submitCbtExam(false));

  // Share single question challenge link (URL only by default + inline bar) & error report
  document.getElementById('btn-share-single-q')?.addEventListener('click', async () => {
    if (!session) return;
    const q = session.questions[session.index];
    const url = getSingleQuestionUrl(q.id);
    const ok = await copyTextSafely(url);
    openShareLinkBar(q);
    showToast(ok ? '問題URLのみをコピーしました（そのまま貼り付けて使えます）' : '下の欄からURLをコピーしてください。');
  });
  document.getElementById('btn-share-url-only')?.addEventListener('click', async () => {
    if (!session) return;
    const q = session.questions[session.index];
    const url = getSingleQuestionUrl(q.id);
    const ok = await copyTextSafely(url);
    const input = document.getElementById('share-link-url');
    if (input) { input.focus(); input.select(); }
    showToast(ok ? 'URLのみをコピーしました。' : 'URLを選択しました。Ctrl+Cでコピーしてください。');
  });
  document.getElementById('btn-share-with-text')?.addEventListener('click', async () => {
    if (!session) return;
    const q = session.questions[session.index];
    const url = getSingleQuestionUrl(q.id);
    const ok = await copyTextSafely(`【知験 CHIKEN】この1問、解ける？\n${q.question}\n${url}`);
    showToast(ok ? '問題文＋URLをコピーしました。' : 'コピーできませんでした。');
  });
  document.getElementById('share-link-url')?.addEventListener('click', (e) => {
    e.target.select();
  });
  document.getElementById('btn-report-q').addEventListener('click', () => {
    if (!session) return;
    const q = session.questions[session.index];
    const g = GENRE_MAP[q.genre];
    navigate('contact');
    document.getElementById('contact-category').value = '問題の誤り・解説の指摘';
    const qidInput = document.getElementById('contact-qid-input');
    if (qidInput) qidInput.value = q.id;
    document.getElementById('contact-message').value = `【問題ID: ${q.id} / 分野: ${g ? g.name : q.genre}】\n該当箇所・修正内容：\n`;
    updateContactCharCounter();
    saveContactDraft();
    document.getElementById('contact-message').focus();
  });

  // Result actions
  document.getElementById('btn-retry-quiz').addEventListener('click', () => {
    if (!session) return navigate('home');
    if (session.mode === 'cert' && session.certGenreId) {
      startSpecialtyCert(session.certGenreId);
    } else if (session.mode === 'ultra') {
      startUltraChallenge(session.ultraCount || 20);
    } else if (session.mode === 'custom' && session.customConfig) {
      startCustomExam(session.customConfig);
    } else if (session.mode === 'exam' && session.exam) {
      startExamGrade(session.exam.id);
    } else if (session.mode === 'single' && session.questions?.[0]?.id) {
      startSingleQuestionChallenge(session.questions[0].id);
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
          genreStats: imported.genreStats && typeof imported.genreStats === 'object' ? imported.genreStats : {},
          diffStats: {
            1: { answered: 0, correct: 0, ...(imported.diffStats?.[1] || {}) },
            2: { answered: 0, correct: 0, ...(imported.diffStats?.[2] || {}) },
            3: { answered: 0, correct: 0, ...(imported.diffStats?.[3] || {}) },
          },
          timingStats: {
            totalSec: Number(imported.timingStats?.totalSec) || 0,
            count: Number(imported.timingStats?.count) || 0,
          },
          wrongIds: Array.isArray(imported.wrongIds) ? imported.wrongIds : [],
          seenIds: Array.isArray(imported.seenIds) ? imported.seenIds : [],
          ledger: Array.isArray(imported.ledger) ? imported.ledger : [],
          history: Array.isArray(imported.history) ? imported.history : [],
          unlockedAchievements: Array.isArray(imported.unlockedAchievements) ? imported.unlockedAchievements : [],
          dailyHeroAnswers: imported.dailyHeroAnswers && typeof imported.dailyHeroAnswers === 'object' ? imported.dailyHeroAnswers : {},
          passedGrades: imported.passedGrades && typeof imported.passedGrades === 'object' ? imported.passedGrades : {},
          passedCerts: imported.passedCerts && typeof imported.passedCerts === 'object' ? imported.passedCerts : {},
          recentCertIds: imported.recentCertIds && typeof imported.recentCertIds === 'object' ? imported.recentCertIds : {},
          recentUltraIds: Array.isArray(imported.recentUltraIds) ? imported.recentUltraIds : [],
          dailyActivity: imported.dailyActivity && typeof imported.dailyActivity === 'object' ? imported.dailyActivity : {},
          bookmarks: Array.isArray(imported.bookmarks) ? imported.bookmarks : [],
          inProgressSession: imported.inProgressSession || null,
        };
        saveState(state);
        applyTheme();
        updateSoundButton();
        updateHeaderStats();
        renderResumeBanner();
        renderHeroDailyQuestion();
        renderExamGrid();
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

  // Contact form (Cloudflare Turnstile + Workers + QID Lookup + Draft + Receipt)
  loadContactDraft();
  updateContactCharCounter();

  ['contact-category', 'contact-reply', 'contact-message'].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', () => {
      updateContactCharCounter();
      saveContactDraft();
    });
    el.addEventListener('change', saveContactDraft);
  });

  document.getElementById('btn-contact-qid-lookup')?.addEventListener('click', async () => {
    const rawId = (document.getElementById('contact-qid-input')?.value || '').trim();
    const preview = document.getElementById('contact-qid-preview');
    if (!preview) return;
    if (!rawId) {
      preview.hidden = true;
      showToast('問題IDを入力してください（例: ult-01）。');
      return;
    }
    const q = await loadQuestionById(rawId).catch(() => null);
    if (!q) {
      preview.innerHTML = `<p>問題ID「<strong>${escapeHtml(rawId)}</strong>」は見つかりませんでした。</p>`;
      preview.hidden = false;
      return;
    }
    const g = GENRE_MAP[q.genre];
    preview.innerHTML = `
      <div class="qid-preview-head">
        <strong>${escapeHtml(q.id)} / ${escapeHtml(g ? g.name : q.genre)}</strong>
        <button type="button" class="btn btn-outline-sm" id="btn-contact-insert-found">本文へ差し込む</button>
      </div>
      <p>${escapeHtml(q.question.slice(0, 120))}${q.question.length > 120 ? '…' : ''}</p>
    `;
    preview.hidden = false;
    document.getElementById('btn-contact-insert-found')?.addEventListener('click', () => {
      document.getElementById('contact-category').value = '問題の誤り・解説の指摘';
      const msgEl = document.getElementById('contact-message');
      const block = `【問題ID: ${q.id} / 分野: ${g ? g.name : q.genre}】\n該当箇所：（問題文 / 選択肢 / 正解 / 解説 / 参考資料）\n誤りの内容・修正案：\n`;
      msgEl.value = msgEl.value.trim() ? `${block}\n${msgEl.value}` : block;
      updateContactCharCounter();
      saveContactDraft();
      msgEl.focus();
      showToast('問題情報を本文へ差し込みました。');
    });
  });

  document.getElementById('btn-contact-insert-tpl')?.addEventListener('click', () => {
    const cat = document.getElementById('contact-category').value;
    const tpl = CONTACT_TEMPLATES[cat] || CONTACT_TEMPLATES['その他'];
    const msgEl = document.getElementById('contact-message');
    if (msgEl.value.trim() && !window.confirm('入力欄にテンプレートを追記しますか？')) return;
    msgEl.value = msgEl.value.trim() ? `${msgEl.value.trim()}\n\n${tpl}` : tpl;
    updateContactCharCounter();
    saveContactDraft();
    msgEl.focus();
  });

  document.getElementById('btn-contact-insert-env')?.addEventListener('click', async () => {
    const msgEl = document.getElementById('contact-message');
    if (!msgEl) return;
    const ua = navigator.userAgent || '';
    let osLabel = '不明';
    let browserLabel = '不明';
    let uaDataHigh = null;
    if (navigator.userAgentData && typeof navigator.userAgentData.getHighEntropyValues === 'function') {
      try {
        uaDataHigh = await navigator.userAgentData.getHighEntropyValues([
          'platform',
          'platformVersion',
          'fullVersionList',
        ]);
      } catch {
        uaDataHigh = null;
      }
    }
    const platform = uaDataHigh?.platform || navigator.userAgentData?.platform || '';
    const platformVersion = uaDataHigh?.platformVersion || '';

    if (platform === 'Windows' && platformVersion) {
      const major = parseInt(platformVersion.split('.')[0], 10);
      osLabel = major >= 13 ? 'Windows 11' : major >= 1 ? 'Windows 10' : 'Windows';
    } else if (platform === 'macOS' && platformVersion) {
      osLabel = `macOS ${platformVersion.split('.').slice(0, 2).join('.')}`.trim();
    } else if (platform === 'Android' && platformVersion) {
      osLabel = `Android ${platformVersion.split('.')[0]}`;
    } else if (platform === 'Chrome OS') {
      osLabel = 'ChromeOS';
    } else if (/Windows NT 10\.0/.test(ua)) {
      osLabel = 'Windows 10/11';
    } else if (/Windows NT 6\.3/.test(ua)) {
      osLabel = 'Windows 8.1';
    } else if (/Windows NT 6\.1/.test(ua)) {
      osLabel = 'Windows 7';
    } else if (/iPhone|iPad|iPod/.test(ua)) {
      const m = ua.match(/OS (\d+[_.]\d+)/);
      const dev = /iPad/.test(ua) ? 'iPadOS' : 'iOS';
      osLabel = m ? `${dev} ${m[1].replace('_', '.')}` : dev;
    } else if (/Mac OS X (\d+[_.]\d+)/.test(ua)) {
      osLabel = `macOS ${ua.match(/Mac OS X (\d+[_.]\d+)/)[1].replace('_', '.')}`;
    } else if (/Android (\d+(?:\.\d+)?)/.test(ua)) {
      osLabel = `Android ${ua.match(/Android (\d+(?:\.\d+)?)/)[1]}`;
    } else if (/CrOS/.test(ua)) {
      osLabel = 'ChromeOS';
    } else if (/Linux/.test(ua)) {
      osLabel = 'Linux';
    }

    const brands = uaDataHigh?.fullVersionList || navigator.userAgentData?.brands || [];
    const pickBrand = (re) => brands.find((b) => re.test(b.brand));
    const majorOf = (v) => String(v || '').split('.')[0];
    const matchedBrand =
      pickBrand(/Microsoft Edge/i)
      || pickBrand(/Opera/i)
      || pickBrand(/Brave/i)
      || pickBrand(/Vivaldi/i)
      || pickBrand(/Google Chrome/i)
      || pickBrand(/^Chromium$/i);

    if (matchedBrand) {
      const cleanName = matchedBrand.brand
        .replace(/^Google\s+/i, '')
        .replace(/^Microsoft\s+/i, '');
      browserLabel = `${cleanName} ${majorOf(matchedBrand.version)}`.trim();
    } else if (/Edg\/(\d+)/.test(ua)) {
      browserLabel = `Edge ${ua.match(/Edg\/(\d+)/)[1]}`;
    } else if (/EdgiOS\/(\d+)/.test(ua)) {
      browserLabel = `Edge ${ua.match(/EdgiOS\/(\d+)/)[1]}`;
    } else if (/OPR\/(\d+)/.test(ua)) {
      browserLabel = `Opera ${ua.match(/OPR\/(\d+)/)[1]}`;
    } else if (/CriOS\/(\d+)/.test(ua)) {
      browserLabel = `Chrome ${ua.match(/CriOS\/(\d+)/)[1]}`;
    } else if (/FxiOS\/(\d+)/.test(ua)) {
      browserLabel = `Firefox ${ua.match(/FxiOS\/(\d+)/)[1]}`;
    } else if (/Firefox\/(\d+)/.test(ua)) {
      browserLabel = `Firefox ${ua.match(/Firefox\/(\d+)/)[1]}`;
    } else if (/SamsungBrowser\/(\d+)/.test(ua)) {
      browserLabel = `Samsung Internet ${ua.match(/SamsungBrowser\/(\d+)/)[1]}`;
    } else if (/Vivaldi\/(\d+)/.test(ua)) {
      browserLabel = `Vivaldi ${ua.match(/Vivaldi\/(\d+)/)[1]}`;
    } else if (/Chrome\/(\d+)/.test(ua)) {
      browserLabel = `Chrome ${ua.match(/Chrome\/(\d+)/)[1]}`;
    } else if (/Version\/(\d+(?:\.\d+)?).*Safari\//.test(ua)) {
      browserLabel = `Safari ${ua.match(/Version\/(\d+(?:\.\d+)?)/)[1]}`;
    } else if (/Safari\//.test(ua) && !/Chrome|Chromium|Edg|OPR/.test(ua)) {
      browserLabel = 'Safari';
    }

    let tz = '不明';
    try {
      tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '不明';
    } catch {
      // ignore
    }
    const lang = navigator.language || '不明';
    const cleanUrl = window.location.href.split('#')[0].split('?')[0];
    const envBlock = [
      '--- 自動取得した環境情報 ---',
      '',
      `OS: ${osLabel}`,
      `ブラウザ: ${browserLabel}`,
      `表示領域: ${window.innerWidth}×${window.innerHeight}`,
      `テーマ: ${state.theme || 'light'}`,
      `言語: ${lang}`,
      `タイムゾーン: ${tz}`,
      `URL: ${cleanUrl}`,
    ].join('\n');

    const sep = msgEl.value.trim() ? '\n\n' : '';
    if (msgEl.value.trimEnd().length + sep.length + envBlock.length > 1500) {
      showToast('文字数上限（1,500文字）を超えるため追記できません。');
      return;
    }
    msgEl.value = `${msgEl.value.trimEnd()}${sep}${envBlock}`;
    updateContactCharCounter();
    saveContactDraft();
    showToast('端末環境情報を本文末尾に追記しました。');
  });

  document.getElementById('btn-contact-clear')?.addEventListener('click', () => {
    if (!window.confirm('入力中の内容と下書きを削除しますか？')) return;
    document.getElementById('contact-message').value = '';
    document.getElementById('contact-reply').value = '';
    document.getElementById('contact-qid-input').value = '';
    const preview = document.getElementById('contact-qid-preview');
    if (preview) preview.hidden = true;
    localStorage.removeItem(CONTACT_DRAFT_KEY);
    const st = document.getElementById('contact-draft-state');
    if (st) st.textContent = '下書き自動保存: オン';
    updateContactCharCounter();
    showToast('入力内容をクリアしました。');
  });

  document.getElementById('btn-copy-receipt')?.addEventListener('click', async () => {
    if (!lastContactReceiptText) return;
    try {
      await navigator.clipboard.writeText(lastContactReceiptText);
      showToast('受付控えをコピーしました。');
    } catch {
      showToast('コピーできませんでした。');
    }
  });

  document.getElementById('btn-contact-copy')?.addEventListener('click', async () => {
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

  document.getElementById('contact-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const category = document.getElementById('contact-category').value;
    const contact = document.getElementById('contact-reply').value.trim();
    const rawMessage = document.getElementById('contact-message').value.trim();
    const website = document.getElementById('contact-website').value;
    const submitBtn = document.getElementById('btn-contact-submit');

    if (rawMessage.length < 5) {
      showContactStatus('内容は5文字以上で入力してください。', 'err');
      return;
    }

    const tokenInput = document.querySelector('#turnstile-widget input[name="cf-turnstile-response"]');
    const token = turnstileToken || (tokenInput ? tokenInput.value : '');
    if (!token) {
      showContactStatus('ロボット確認（Turnstile）のチェックを完了してから送信してください。', 'err');
      return;
    }

    const receiptCode = generateContactReceiptCode();
    const header = `[受付控え: ${receiptCode}]\n`;
    const message = (header.length + rawMessage.length <= 1500) ? `${header}${rawMessage}` : rawMessage;

    submitBtn.disabled = true;
    submitBtn.textContent = '送信中…';
    const receiptBox = document.getElementById('contact-receipt');
    if (receiptBox) receiptBox.hidden = true;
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
        const sentAt = formatDate(new Date().toISOString());
        lastContactReceiptText = `【知験 CHIKEN お問い合わせ控え】\n受付番号: ${receiptCode}\n送信日時: ${sentAt}\n種別: ${category}\n内容:\n${rawMessage.slice(0, 300)}${rawMessage.length > 300 ? '…' : ''}`;
        if (receiptBox) {
          document.getElementById('receipt-code-text').textContent = receiptCode;
          document.getElementById('receipt-meta-text').textContent = `送信日時: ${sentAt}\n種別: ${category}\n※この控え番号は通知側にも記録されています。`;
          receiptBox.hidden = false;
        }
        document.getElementById('contact-message').value = '';
        document.getElementById('contact-reply').value = '';
        localStorage.removeItem(CONTACT_DRAFT_KEY);
        updateContactCharCounter();
        const st = document.getElementById('contact-draft-state');
        if (st) st.textContent = '下書き自動保存: オン';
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
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
    if (e.key === 'Enter' && e.target.closest('button, a')) return;

    if (e.key === 'ArrowLeft' && session.index > 0) {
      e.preventDefault();
      stopTimer();
      session.index -= 1;
      persistActiveSession();
      renderCurrentQuestion();
      window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }
    if (e.key === 'ArrowRight') {
      if (session.cbtMode && session.index + 1 < session.questions.length) {
        e.preventDefault();
        session.index += 1;
        persistActiveSession();
        renderCurrentQuestion();
        window.scrollTo({ top: 0, behavior: 'instant' });
        return;
      }
      if (!session.cbtMode && session.answered) {
        e.preventDefault();
        advanceQuestion();
        return;
      }
    }

    if (session.cbtMode) {
      const idxMap = { '1': 0, '2': 1, '3': 2, '4': 3, a: 0, b: 1, c: 2, d: 3, A: 0, B: 1, C: 2, D: 3 };
      if (e.key in idxMap) {
        const idx = idxMap[e.key];
        if (!session.selections) session.selections = {};
        session.selections[session.index] = idx;
        playTone('click');
        document.querySelectorAll('#choices-grid .choice-btn').forEach((b, i) => b.classList.toggle('is-cbt-selected', i === idx));
        renderCbtNavStrip();
        persistActiveSession();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (session.index + 1 < session.questions.length) {
          session.index += 1;
          persistActiveSession();
          renderCurrentQuestion();
          window.scrollTo({ top: 0, behavior: 'instant' });
        }
      }
      return;
    }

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
  try {
    bindEvents();
  } catch (err) {
    console.error('bindEvents warning:', err);
  }
  updateHeaderStats();
  renderResumeBanner();
  renderHeroDailyQuestion();
  renderExamGrid();
  renderSpecialtyControls();
  renderCustomExamBuilder();
  renderFieldTabs();
  renderGenreGrid();
  renderHomeArticles();

  // Deep-link support (?q=<id>, ?genre=<id>, ?cert=<id>)
  const params = new URLSearchParams(window.location.search);
  const qParam = params.get('q');
  const gParam = params.get('genre');
  const cParam = params.get('cert');
  const mParam = params.get('mode');
  if (qParam) {
    startSingleQuestionChallenge(qParam);
  } else if (mParam === 'ultra') {
    startUltraChallenge(20);
  } else if (cParam && GENRE_MAP[cParam]) {
    startSpecialtyCert(cParam);
  } else if (gParam && GENRE_MAP[gParam]) {
    startQuiz({ genreId: gParam, mode: 'standard' });
  }
}

init();
