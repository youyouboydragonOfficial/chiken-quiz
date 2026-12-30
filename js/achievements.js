export const ACHIEVEMENTS = [
  {
    id: 'first_answer',
    title: '知の一歩',
    desc: '初めてクイズに1問解答する',
    check: (s) => s.stats.totalAnswered >= 1,
  },
  {
    id: 'first_session',
    title: '初完走',
    desc: 'クイズセッションを1回最後まで完了する',
    check: (s) => s.history.length >= 1,
  },
  {
    id: 'answer_50',
    title: '知識の探求者',
    desc: '累計50問に解答する',
    check: (s) => s.stats.totalAnswered >= 50,
  },
  {
    id: 'answer_150',
    title: '百科事典の友',
    desc: '累計150問に解答する',
    check: (s) => s.stats.totalAnswered >= 150,
  },
  {
    id: 'streak_5',
    title: '5連続正解',
    desc: '5問連続で正解する',
    check: (s) => s.stats.bestStreak >= 5,
  },
  {
    id: 'streak_12',
    title: '連勝の知性',
    desc: '12問連続で正解する',
    check: (s) => s.stats.bestStreak >= 12,
  },
  {
    id: 'perfect_session',
    title: '満点達成',
    desc: '5問以上のセッションで正答率100%を達成する',
    check: (s) => s.history.some((h) => h.total >= 5 && h.correct === h.total),
  },
  {
    id: 'hint_user',
    title: '戦略的ヒント活用',
    desc: 'ポイントを消費して初めてヒントを解放する',
    check: (s) => s.stats.hintsUsed >= 1,
  },
  {
    id: 'hint_5',
    title: '学びの投資家',
    desc: 'ポイント消費でヒントを累計5回解放する',
    check: (s) => s.stats.hintsUsed >= 5,
  },
  {
    id: 'kp_500',
    title: '知識資産500',
    desc: '累計獲得ポイントが500 KP以上に達する',
    check: (s) => s.stats.totalEarnedKp >= 500,
  },
  {
    id: 'kp_1500',
    title: '知識資産1500',
    desc: '累計獲得ポイントが1,500 KP以上に達する',
    check: (s) => s.stats.totalEarnedKp >= 1500,
  },
  {
    id: 'genres_5',
    title: '多分野リテラシー',
    desc: '5ジャンル以上で解答を記録する',
    check: (s) => Object.keys(s.genreStats).filter((k) => s.genreStats[k].answered > 0).length >= 5,
  },
  {
    id: 'genres_12',
    title: '博覧強記',
    desc: '12ジャンル以上で解答を記録する',
    check: (s) => Object.keys(s.genreStats).filter((k) => s.genreStats[k].answered > 0).length >= 12,
  },
  {
    id: 'answer_300',
    title: '知の大図書館',
    desc: '累計300問に解答する',
    check: (s) => s.stats.totalAnswered >= 300,
  },
  {
    id: 'genres_all',
    title: '全48分野踏破',
    desc: '全48分野で1問以上解答する',
    check: (s) => Object.keys(s.genreStats).filter((k) => s.genreStats[k].answered > 0).length >= 48,
  },
  {
    id: 'answer_500',
    title: '五百問突破',
    desc: '累計500問に解答する',
    check: (s) => s.stats.totalAnswered >= 500,
  },
  {
    id: 'answer_1000',
    title: '千問達成の碩学',
    desc: '累計1,000問に解答する',
    check: (s) => s.stats.totalAnswered >= 1000,
  },
  {
    id: 'bookmark_user',
    title: 'しおりの活用',
    desc: '気になる問題をブックマーク保存する',
    check: (s) => (s.bookmarks?.length || 0) >= 1,
  },
  {
    id: 'malware_expert',
    title: '脅威アナリスト',
    desc: 'マルウェア種類当てで累計10問正解する',
    check: (s) => (s.genreStats.malware?.correct || 0) >= 10,
  },
  {
    id: 'ai_expert',
    title: 'AIリテラシー達人',
    desc: 'AI・生成AIジャンルで累計10問正解する',
    check: (s) => (s.genreStats.ai?.correct || 0) >= 10,
  },
];

export function computeRankTitle(totalCorrect, accuracy) {
  if (totalCorrect >= 220 && accuracy >= 80) return '知験マスター';
  if (totalCorrect >= 150) return '主任編纂員';
  if (totalCorrect >= 100) return '百科研究員';
  if (totalCorrect >= 60) return '博学ナビゲーター';
  if (totalCorrect >= 30) return '知の探索者';
  if (totalCorrect >= 10) return '見習い調査員';
  return '新規チャレンジャー';
}

export function computeGrade(accuracy) {
  if (accuracy >= 95) return { letter: 'S', label: '卓越' };
  if (accuracy >= 80) return { letter: 'A', label: '優秀' };
  if (accuracy >= 65) return { letter: 'B', label: '良好' };
  if (accuracy >= 45) return { letter: 'C', label: '標準' };
  return { letter: 'D', label: '復習推奨' };
}
