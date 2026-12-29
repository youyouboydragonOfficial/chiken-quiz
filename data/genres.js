export const FIELDS = [
  { id: 'all', label: 'すべて' },
  { id: 'tech', label: 'IT・工学・乗り物' },
  { id: 'science', label: '科学・自然・生き物' },
  { id: 'humanities', label: '歴史・社会・思想' },
  { id: 'culture', label: '文化・エンタメ・心理' },
  { id: 'life', label: '日常・健康・実務' },
];

export const GENRES = [
  // ---- IT・工学・乗り物 (8) ----
  { id: 'ai', field: 'tech', name: 'AI・生成AI', shortName: 'AI', icon: 'cpu', accent: '#1B4965', description: 'LLM・RAG・Transformer・機械学習の仕組み。', tags: ['LLM', '機械学習', '生成AI'] },
  { id: 'malware', field: 'tech', name: 'マルウェア種類当て', shortName: 'マルウェア', icon: 'bug', accent: '#8C2F39', description: '症状や侵入経路のケースから種類を診断。', tags: ['ウイルス', '種類当て', '事例診断'] },
  { id: 'cyber', field: 'tech', name: 'サイバーセキュリティ', shortName: 'セキュリティ', icon: 'shield', accent: '#2B4C59', description: '攻撃手法・暗号化・認証・安全対策。', tags: ['暗号', '脆弱性', '認証'] },
  { id: 'programming', field: 'tech', name: 'プログラミング・CS基礎', shortName: 'CS・開発', icon: 'code', accent: '#354F52', description: 'アルゴリズム・Web・Git・OSの核。', tags: ['アルゴリズム', 'Web', 'OS'] },
  { id: 'gadgets', field: 'tech', name: 'デジタル・ガジェット', shortName: 'デジタル', icon: 'chip', accent: '#3D5A80', description: 'Wi-Fi・USB規格・半導体・スマホ技術。', tags: ['通信規格', '半導体', '家電IT'] },
  { id: 'robotics', field: 'tech', name: 'ロボット・機械・エネルギー', shortName: 'ロボット・工学', icon: 'bot', accent: '#3A506B', description: 'ドローン・電池・発電・機械工学の基礎。', tags: ['ロボット', '電池', 'エネルギー'] },
  { id: 'transport', field: 'tech', name: '鉄道・飛行機・自動車・船', shortName: '乗り物・交通', icon: 'train', accent: '#2F4858', description: '新幹線・航空・EV・船舶と交通インフラ。', tags: ['鉄道', '航空', '自動車'] },
  { id: 'sns_net', field: 'tech', name: 'SNS・ネット文化・メディア', shortName: 'SNS・ネット', icon: 'message', accent: '#485E74', description: 'アルゴリズム・情報リテラシー・著作権。', tags: ['SNS', 'リテラシー', 'メディア'] },

  // ---- 科学・自然・生き物 (7) ----
  { id: 'science', field: 'science', name: '物理・化学・科学', shortName: '物理・化学', icon: 'flask', accent: '#1E6B4B', description: '光と音・化学反応・日常現象の法則。', tags: ['物理法則', '化学反応', '元素'] },
  { id: 'space', field: 'science', name: '宇宙・天文学', shortName: '宇宙', icon: 'orbit', accent: '#263C5A', description: '惑星・恒星・ブラックホール・探査機。', tags: ['惑星', '天体', '探査'] },
  { id: 'biology', field: 'science', name: '生物・人体・医療', shortName: '生物・人体', icon: 'dna', accent: '#2D6A4F', description: '免疫・DNA・脳と睡眠・進化と健康。', tags: ['人体', '免疫', '進化'] },
  { id: 'earth', field: 'science', name: '気象・地学・環境', shortName: '気象・地学', icon: 'cloud', accent: '#3E6278', description: '台風・雲・地震・プレート・気候変動。', tags: ['天気', '地震', '環境'] },
  { id: 'animals', field: 'science', name: '動物・昆虫・海洋生物', shortName: '動物・海洋', icon: 'paw', accent: '#4A6B4F', description: '哺乳類・鳥類・深海生物・昆虫の生態。', tags: ['動物', '昆虫', '深海'] },
  { id: 'dinosaurs', field: 'science', name: '恐竜・古生物・進化史', shortName: '恐竜・古生物', icon: 'bone', accent: '#755B3E', description: '中生代の恐竜・化石・大量絶滅の歴史。', tags: ['恐竜', '化石', '進化'] },
  { id: 'math_logic', field: 'science', name: '数学・統計・図形トリック', shortName: '数学・統計', icon: 'sigma', accent: '#2C4F6B', description: '素数・確率・統計の罠・黄金比と数列。', tags: ['統計', '確率', '図形'] },

  // ---- 歴史・社会・思想 (8) ----
  { id: 'history_jp', field: 'humanities', name: '日本史', shortName: '日本史', icon: 'scroll', accent: '#7F4F24', description: '古代〜戦国〜江戸〜近代日本の歩み。', tags: ['古代〜近世', '近代', '文化史'] },
  { id: 'history_world', field: 'humanities', name: '世界史', shortName: '世界史', icon: 'landmark', accent: '#6D4C41', description: '四大文明・ルネサンス・革命・現代史。', tags: ['文明', '革命', '思想'] },
  { id: 'geography', field: 'humanities', name: '地理・世界の国々', shortName: '世界地理', icon: 'globe', accent: '#2A627A', description: '首都・国境・気候・地形・時差の知識。', tags: ['国・首都', '気候', '地形'] },
  { id: 'economy', field: 'humanities', name: '経済・金融・法律', shortName: '経済・法', icon: 'scale', accent: '#8F6A19', description: '金利・為替・税金・契約と知財の基礎。', tags: ['金融', '税・契約', '知財'] },
  { id: 'politics_world', field: 'humanities', name: '国際関係・政治・SDGs', shortName: '国際・政治', icon: 'flag', accent: '#3B526B', description: '国連・条約・選挙制度・世界の課題。', tags: ['国際', '政治', 'SDGs'] },
  { id: 'language', field: 'humanities', name: '言葉・漢字・敬語', shortName: '言葉・教養', icon: 'book', accent: '#5C4742', description: '慣用句・四字熟語・敬語と語源の教養。', tags: ['慣用句', '敬語', '語源'] },
  { id: 'mythology', field: 'humanities', name: '神話・伝承・宗教文化', shortName: '神話・文化', icon: 'spark', accent: '#7C5D3B', description: 'ギリシャ・北欧・日本神話と世界の信仰。', tags: ['神話', '伝承', '文化'] },
  { id: 'philosophy', field: 'humanities', name: '哲学・思想・倫理', shortName: '哲学・思考', icon: 'feather', accent: '#4C4B59', description: 'トロッコ問題などの思考実験と名言。', tags: ['思考実験', '倫理', '思想'] },

  // ---- 文化・エンタメ・心理 (6) ----
  { id: 'art_culture', field: 'culture', name: '芸術・文学・音楽・建築', shortName: '芸術・文学', icon: 'palette', accent: '#6B4258', description: '名画・クラシック・文学・世界の名建築。', tags: ['美術', '文学', '音楽'] },
  { id: 'movies_anime', field: 'culture', name: '映画・アニメ・ゲーム史', shortName: '映画・アニメ', icon: 'film', accent: '#5A4A66', description: '映画技法・名作アニメ・名作ゲーム史。', tags: ['映画', 'アニメ', 'ゲーム'] },
  { id: 'manga_game', field: 'culture', name: '漫画・ボードゲーム', shortName: '漫画・ボドゲ', icon: 'dice', accent: '#6E4C5E', description: '漫画文化・将棋・囲碁・トランプ雑学。', tags: ['漫画', 'ボドゲ', '将棋'] },
  { id: 'music_audio', field: 'culture', name: '音楽理論・楽器・音響', shortName: '音楽・音響', icon: 'music', accent: '#4F4E68', description: 'コード・民族楽器・録音技術・ジャンル史。', tags: ['理論', '楽器', '音響'] },
  { id: 'architecture_design', field: 'culture', name: '建築・デザイン・色彩', shortName: 'デザイン・建築', icon: 'ruler', accent: '#555E68', description: 'フォント・配色・名建築・UIデザイン。', tags: ['色彩', '書体', '建築'] },
  { id: 'psychology', field: 'culture', name: '心理学・行動経済学', shortName: '心理学', icon: 'brain', accent: '#36586B', description: '認知バイアス・記憶・錯覚・人の心。', tags: ['バイアス', '記憶', '心理'] },

  // ---- 日常・健康・実務 (7) ----
  { id: 'daily', field: 'life', name: '日常の雑学・生活の知恵', shortName: '日常雑学', icon: 'home', accent: '#4F6D5A', description: '掃除の化学・家電・防災・マナー。', tags: ['生活科学', '防災', 'マナー'] },
  { id: 'food', field: 'life', name: '食・料理・栄養', shortName: '食と料理', icon: 'utensils', accent: '#9C4A2D', description: '調理科学・発酵・世界の料理と栄養。', tags: ['調理科学', '発酵', '世界食'] },
  { id: 'travel_jp', field: 'life', name: '都道府県・日本の名所', shortName: '日本・地域', icon: 'mapPin', accent: '#8A5236', description: '名産・祭り・城・温泉・世界遺産。', tags: ['都道府県', '温泉', '観光'] },
  { id: 'sports_games', field: 'life', name: 'スポーツ・論理パズル', shortName: '論理・競技', icon: 'compass', accent: '#3B5978', description: '競技ルール・将棋やチェス・確率問題。', tags: ['ルール', '確率', '思考力'] },
  { id: 'health_sleep', field: 'life', name: '睡眠・運動・メンタル', shortName: '健康・睡眠', icon: 'heart', accent: '#3F6E5D', description: '睡眠リズム・筋トレ科学・疲労回復。', tags: ['睡眠', '運動', '健康'] },
  { id: 'business_work', field: 'life', name: '仕事術・企画・会話', shortName: '仕事・実務', icon: 'briefcase', accent: '#3E5468', description: 'PDCA・会議・論理思考・マナー。', tags: ['思考法', '仕事術', 'マナー'] },
  { id: 'disaster_survival', field: 'life', name: '防災・救急・サバイバル', shortName: '防災・救急', icon: 'alert', accent: '#993D33', description: 'AED・応急処置・停電や水害への備え。', tags: ['防災', '救急', '備蓄'] },
];

export const GENRE_MAP = Object.fromEntries(GENRES.map((g) => [g.id, g]));
