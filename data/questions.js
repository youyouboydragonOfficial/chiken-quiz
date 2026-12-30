import { QUESTIONS_TECH } from './questions-tech.js';
import { QUESTIONS_EXP_TECH } from './questions-exp-tech.js';
import { QUESTIONS_SCIENCE } from './questions-science.js';
import { QUESTIONS_EXP_SCIENCE } from './questions-exp-science.js';
import { QUESTIONS_HUMANITIES } from './questions-humanities.js';
import { QUESTIONS_EXP_HUMANITIES } from './questions-exp-humanities.js';
import { QUESTIONS_LIFE } from './questions-life.js';
import { QUESTIONS_EXP_LIFE } from './questions-exp-life.js';
import { QUESTIONS_G36_A } from './questions-g36-a.js';
import { QUESTIONS_G36_B } from './questions-g36-b.js';
import { QUESTIONS_G36_C } from './questions-g36-c.js';
import { QUESTIONS_G36_D } from './questions-g36-d.js';
import { QUESTIONS_G48_A } from './questions-g48-a.js';
import { QUESTIONS_G48_B } from './questions-g48-b.js';
import { QUESTIONS_G48_C } from './questions-g48-c.js';

export const ALL_QUESTIONS = [
  ...QUESTIONS_TECH,
  ...QUESTIONS_EXP_TECH,
  ...QUESTIONS_SCIENCE,
  ...QUESTIONS_EXP_SCIENCE,
  ...QUESTIONS_HUMANITIES,
  ...QUESTIONS_EXP_HUMANITIES,
  ...QUESTIONS_LIFE,
  ...QUESTIONS_EXP_LIFE,
  ...QUESTIONS_G36_A,
  ...QUESTIONS_G36_B,
  ...QUESTIONS_G36_C,
  ...QUESTIONS_G36_D,
  ...QUESTIONS_G48_A,
  ...QUESTIONS_G48_B,
  ...QUESTIONS_G48_C,
];

export const QUESTION_MAP = Object.fromEntries(ALL_QUESTIONS.map((q) => [q.id, q]));

export function getQuestionsByGenre(genreId) {
  return ALL_QUESTIONS.filter((q) => q.genre === genreId);
}

export function getQuestionsByField(fieldId, genreMap) {
  if (fieldId === 'all') return ALL_QUESTIONS;
  return ALL_QUESTIONS.filter((q) => genreMap[q.genre]?.field === fieldId);
}
