// 各分野に対応する検証済みの一次情報・公的参考資料（個別問題に source がある場合はそちらを優先）
// すべてのURLは HTTP 200 を確認済み。単一の公的機関が存在しない娯楽系ジャンルは無理に掲載しない。

export const GENRE_REFERENCES = {
  ai: { label: '総務省（AI・情報通信政策）', url: 'https://www.soumu.go.jp/' },
  malware: { label: 'IPA 情報処理推進機構（情報セキュリティ）', url: 'https://www.ipa.go.jp/security/' },
  cyber: { label: 'NIST Cybersecurity Framework / IPA', url: 'https://www.ipa.go.jp/security/' },
  programming: { label: 'IPA 情報処理推進機構', url: 'https://www.ipa.go.jp/security/' },
  cloud_infra: { label: 'NISC（内閣サイバーセキュリティセンター）', url: 'https://www.nisc.go.jp/' },
  database_sql: { label: 'IPA 情報処理推進機構', url: 'https://www.ipa.go.jp/security/' },
  gadgets: { label: '総務省（電波・通信規格）', url: 'https://www.soumu.go.jp/' },
  sns_net: { label: '総務省（情報リテラシー・メディア）', url: 'https://www.soumu.go.jp/' },

  space: { label: 'JAXA 宇宙航空研究開発機構', url: 'https://www.jaxa.jp/' },
  biology: { label: '厚生労働省（健康・医療情報）', url: 'https://www.mhlw.go.jp/' },
  medicine_drug: { label: '厚生労働省（医薬品・公衆衛生）', url: 'https://www.mhlw.go.jp/' },
  earth: { label: '気象庁（気象・地震・津波）', url: 'https://www.jma.go.jp/' },
  animals: { label: '環境省（自然環境・野生生物）', url: 'https://www.env.go.jp/' },
  plants_ecology: { label: '環境省（生物多様性・生態系）', url: 'https://www.env.go.jp/' },
  math_logic: { label: '総務省統計局（統計リテラシー）', url: 'https://www.stat.go.jp/' },

  history_jp: { label: '国立国会図書館', url: 'https://www.ndl.go.jp/' },
  history_world: { label: '国立国会図書館', url: 'https://www.ndl.go.jp/' },
  world_heritage: { label: '文化庁（文化遺産・世界遺産）', url: 'https://www.bunka.go.jp/' },
  economy: { label: '日本銀行・金融庁', url: 'https://www.boj.or.jp/' },
  economy_global: { label: '金融庁（金融・市場制度）', url: 'https://www.fsa.go.jp/' },
  constitution_jp: { label: 'e-Gov 法令検索（日本国憲法・法令）', url: 'https://elaws.e-gov.go.jp/' },
  politics_world: { label: '首相官邸（国際政策・重要課題）', url: 'https://www.kantei.go.jp/' },
  language: { label: '文化庁（国語・日本語）', url: 'https://www.bunka.go.jp/' },

  art_culture: { label: '文化庁（芸術・文化）', url: 'https://www.bunka.go.jp/' },

  daily: { label: '消費者庁（くらしの安全・表示）', url: 'https://www.caa.go.jp/' },
  food: { label: '消費者庁（食品表示）・厚生労働省', url: 'https://www.caa.go.jp/' },
  health_sleep: { label: '厚生労働省（健康づくり・睡眠）', url: 'https://www.mhlw.go.jp/' },
  disaster_survival: { label: 'JRC蘇生ガイドライン2025（日本蘇生協議会）', url: 'https://www.jrc-cpr.org/jrc-guideline-2025/' },
};

export function getQuestionSource(question) {
  if (question && question.source && question.source.url && question.source.label) {
    return question.source;
  }
  if (question && question.genre && GENRE_REFERENCES[question.genre]) {
    return GENRE_REFERENCES[question.genre];
  }
  return null;
}
