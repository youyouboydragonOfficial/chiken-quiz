// 「知験 CHIKEN」独自の級位認定・模擬検定区分
// ※既存の公的資格や各種検定団体とは無関係のオリジナルWeb学習区分です。
export const EXAM_GRADES = [
  {
    id: 'g5',
    level: 5,
    name: '知験 5級',
    subtitle: '基礎入門',
    description: '日常の知恵やIT・科学の基本を幅広く押さえる入門試験。',
    questionCount: 25,
    timeLimitSec: 0, // 時間制限なし
    passRate: 60,
    excellentRate: 90,
    diffWeights: { 1: 1.0, 2: 0.0, 3: 0.0 },
    bonusKp: 60,
  },
  {
    id: 'g4',
    level: 4,
    name: '知験 4級',
    subtitle: '初級教養',
    description: '基礎から標準までを30問で測る総合教養チェック。',
    questionCount: 30,
    timeLimitSec: 0,
    passRate: 65,
    excellentRate: 90,
    diffWeights: { 1: 0.7, 2: 0.3, 3: 0.0 },
    bonusKp: 90,
  },
  {
    id: 'g3',
    level: 3,
    name: '知験 3級',
    subtitle: '標準総合',
    description: '全48分野からバランスよく出題される基準級（40問）。',
    questionCount: 40,
    timeLimitSec: 900, // 15分
    passRate: 70,
    excellentRate: 90,
    diffWeights: { 1: 0.35, 2: 0.55, 3: 0.1 },
    bonusKp: 140,
  },
  {
    id: 'g2',
    level: 2,
    name: '知験 2級',
    subtitle: '応用実務',
    description: 'IT診断や専門基礎を含む中上級の本番形式テスト（50問）。',
    questionCount: 50,
    timeLimitSec: 1080, // 18分
    passRate: 75,
    excellentRate: 92,
    diffWeights: { 1: 0.15, 2: 0.55, 3: 0.3 },
    bonusKp: 190,
  },
  {
    id: 'g1p',
    level: 1.5,
    name: '知験 準1級',
    subtitle: '発展専門',
    description: '応用・難問比率が高い本格派向けの上級試験（60問）。',
    questionCount: 60,
    timeLimitSec: 1320, // 22分
    passRate: 75,
    excellentRate: 92,
    diffWeights: { 1: 0.05, 2: 0.4, 3: 0.55 },
    bonusKp: 260,
  },
  {
    id: 'g1',
    level: 1,
    name: '知験 1級',
    subtitle: '最上位達人',
    description: '全48分野の難問を中心に挑む最高位の総合検定（80問）。',
    questionCount: 80,
    timeLimitSec: 1800, // 30分
    passRate: 80,
    excellentRate: 95,
    diffWeights: { 1: 0.0, 2: 0.25, 3: 0.75 },
    bonusKp: 360,
  },
  {
    id: 'gs',
    level: 0,
    name: '知験 特級',
    subtitle: '最上位・超難問',
    description: '1級を超える極限チャレンジ。応用・難問比率90%・全100問を制限時間35分で突破し、正答率85%以上で認定されます。',
    questionCount: 100,
    timeLimitSec: 2100, // 35分
    passRate: 85,
    excellentRate: 92,
    diffWeights: { 1: 0.0, 2: 0.1, 3: 0.9 },
    bonusKp: 500,
    isSuper: true,
  },
];

export const EXAM_GRADE_MAP = Object.fromEntries(EXAM_GRADES.map((g) => [g.id, g]));

export function getHighestPassedGrade(passedGrades = {}) {
  const order = ['gs', 'g1', 'g1p', 'g2', 'g3', 'g4', 'g5'];
  for (const id of order) {
    if (passedGrades[id]?.passed) {
      return EXAM_GRADE_MAP[id];
    }
  }
  return null;
}

export function generateReceiptCode(dateObj = new Date()) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  const tail = Math.floor(Math.random() * 0xffff)
    .toString(16)
    .toUpperCase()
    .padStart(4, '0');
  return `CK-${y}${m}${d}-${tail}`;
}
