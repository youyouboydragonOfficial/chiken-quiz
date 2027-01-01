// 軽量オンデマンド読み込みハブ（初回表示では data/question-meta.js のみ読込み、
// 選択されたジャンル・出題IDのチャンクだけを dynamic import() でキャッシュ付き取得する）
import {
  TOTAL_QUESTIONS,
  GENRE_COUNTS,
  GENRE_DIFF_COUNTS,
  DIFF_TOTALS,
  QUESTION_IDS,
  ID_TO_GENRE,
  IDS_BY_DIFF,
  ULTRA_IDS,
} from './question-meta.js?v=20270101m';

export {
  TOTAL_QUESTIONS,
  GENRE_COUNTS,
  GENRE_DIFF_COUNTS,
  DIFF_TOTALS,
  QUESTION_IDS,
  ID_TO_GENRE,
  IDS_BY_DIFF,
  ULTRA_IDS,
};

const genreCache = new Map();
const inflight = new Map();
const questionCache = new Map();

export async function loadGenreQuestions(genreId) {
  if (!genreId || !GENRE_COUNTS[genreId]) return [];
  if (genreCache.has(genreId)) return genreCache.get(genreId);
  if (inflight.has(genreId)) return inflight.get(genreId);

  const p = import(`./by-genre/${genreId}.js?v=20270101m`)
    .then((mod) => {
      const list = Array.isArray(mod.QUESTIONS) ? mod.QUESTIONS : [];
      genreCache.set(genreId, list);
      for (const q of list) {
        questionCache.set(q.id, q);
      }
      inflight.delete(genreId);
      return list;
    })
    .catch((err) => {
      inflight.delete(genreId);
      throw err;
    });

  inflight.set(genreId, p);
  return p;
}

export async function loadGenresQuestions(genreIds) {
  const unique = [...new Set(genreIds.filter((id) => id && GENRE_COUNTS[id]))];
  const lists = await Promise.all(unique.map((id) => loadGenreQuestions(id)));
  return lists.flat();
}

export async function loadQuestionsByIds(ids) {
  const neededGenres = [...new Set(ids.map((id) => ID_TO_GENRE[id]).filter(Boolean))];
  await loadGenresQuestions(neededGenres);
  return ids.map((id) => questionCache.get(id)).filter(Boolean);
}

export async function loadQuestionById(id) {
  if (!id) return null;
  if (questionCache.has(id)) return questionCache.get(id);
  const genreId = ID_TO_GENRE[id];
  if (!genreId) return null;
  await loadGenreQuestions(genreId);
  return questionCache.get(id) || null;
}

export async function loadAllQuestions() {
  return loadGenresQuestions(Object.keys(GENRE_COUNTS));
}

export function getQuestionFromCache(id) {
  return questionCache.get(id) || null;
}

export function getGenreCount(genreId) {
  return GENRE_COUNTS[genreId] || 0;
}

export function getGenreDiffCount(genreId, diff) {
  return GENRE_DIFF_COUNTS[genreId]?.[diff] || 0;
}
