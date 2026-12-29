import { QUESTIONS_TECH } from './questions-tech.js';
import { QUESTIONS_EXP_TECH } from './questions-exp-tech.js';
import { QUESTIONS_SCIENCE } from './questions-science.js';
import { QUESTIONS_EXP_SCIENCE } from './questions-exp-science.js';
import { QUESTIONS_HUMANITIES } from './questions-humanities.js';
import { QUESTIONS_EXP_HUMANITIES } from './questions-exp-humanities.js';
import { QUESTIONS_LIFE } from './questions-life.js';
import { QUESTIONS_EXP_LIFE } from './questions-exp-life.js';

export const ALL_QUESTIONS = [
  ...QUESTIONS_TECH,
  ...QUESTIONS_EXP_TECH,
  ...QUESTIONS_SCIENCE,
  ...QUESTIONS_EXP_SCIENCE,
  ...QUESTIONS_HUMANITIES,
  ...QUESTIONS_EXP_HUMANITIES,
  ...QUESTIONS_LIFE,
  ...QUESTIONS_EXP_LIFE,
];

export const QUESTION_MAP = Object.fromEntries(ALL_QUESTIONS.map((q) => [q.id, q]));

export function getQuestionsByGenre(genreId) {
  return ALL_QUESTIONS.filter((q) => q.genre === genreId);
}

export function getQuestionsByField(fieldId, genreMap) {
  if (fieldId === 'all') return ALL_QUESTIONS;
  return ALL_QUESTIONS.filter((q) => genreMap[q.genre]?.field === fieldId);
}
