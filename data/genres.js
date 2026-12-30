export const FIELDS = [
  { id: 'all', label: 'すべて' },
  { id: 'tech', label: 'IT・工学・インフラ' },
  { id: 'science', label: '科学・自然・医療' },
  { id: 'humanities', label: '歴史・社会・法' },
  { id: 'culture', label: '文化・エンタメ・心理' },
  { id: 'life', label: '日常・健康・実務' },
];

export const GENRES = [
  // ---- IT・工学・インフラ (10) ----
  { id: 'ai', field: 'tech', name: 'AI・生成AI', shortName: 'AI', icon: 'cpu', accent: '#1B4965', description: 'LLM・RAG・Transformer・機械学習。', tags: ['LLM', '機械学習', '生成AI'] },
  { id: 'malware', field: 'tech', name: 'マルウェア種類当て', shortName: 'マルウェア', icon: 'bug', accent: '#8C2F39', description: '症状や侵入経路のケースから種類を診断。', tags: ['ウイルス', '種類当て', '事例診断'] },
  { id: 'cyber', field: 'tech', name: 'サイバーセキュリティ', shortName: 'セキュリティ', icon: 'shield', accent: '#2B4C59', description: '攻撃手法・暗号化・認証・安全対策。', tags: ['暗号', '脆弱性', '認証'] },
  { id: 'programming', field: 'tech', name: 'プログラミング・CS基礎', shortName: 'CS・開発', icon: 'code', accent: '#354F52', description: 'アルゴリズム・Web・Git・OSの核。', tags: ['アルゴリズム', 'Web', 'OS'] },
  { id: 'cloud_infra', field: 'tech', name: 'クラウド・インフラ・サーバー', shortName: 'クラウド・基盤', icon: 'server', accent: '#264E6B', description: 'DNS・CDN・Linux・コンテナ・負荷分散。', tags: ['クラウド', 'Linux', 'サーバー'] },
  { id: 'database_sql', field: 'tech', name: 'データベース・SQL・分析', shortName: 'DB・SQL', icon: 'database', accent: '#2D5868', description: '正規化・インデックス・NoSQL・トランザクション。', tags: ['SQL', '設計', '分析'] },
  { id: 'gadgets', field: 'tech', name: 'デジタル・ガジェット', shortName: 'デジタル', icon: 'chip', accent: '#3D5A80', description: 'Wi-Fi・USB規格・半導体・スマホ技術。', tags: ['通信規格', '半導体', '家電IT'] },
  { id: 'robotics', field: 'tech', name: 'ロボット・機械・エネルギー', shortName: 'ロボット・工学', icon: 'bot', accent: '#3A506B', description: 'ドローン・電池・発電・機械工学。', tags: ['ロボット', '電池', 'エネルギー'] },
  { id: 'transport', field: 'tech', name: '鉄道・飛行機・自動車・船', shortName: '乗り物・交通', icon: 'train', accent: '#2F4858', description: '新幹線・航空・EV・船舶と交通インフラ。', tags: ['鉄道', '航空', '自動車'] },
  { id: 'sns_net', field: 'tech', name: 'SNS・ネット文化・メディア', shortName: 'SNS・ネット', icon: 'message', accent: '#485E74', description: 'アルゴリズム・情報リテラシー・著作権。', tags: ['SNS', 'リテラシー', 'メディア'] },

  // ---- 科学・自然・医療 (10) ----
  { id: 'science', field: 'science', name: '物理・化学・科学', shortName: '物理・化学', icon: 'flask', accent: '#1E6B4B', description: '光と音・化学反応・日常現象の法則。', tags: ['物理法則', '化学反応', '元素'] },
  { id: 'chemistry_elem', field: 'science', name: '元素・周期表・材料科学', shortName: '元素・材料', icon: 'atom', accent: '#216869', description: 'レアメタル・合金・ポリマー・化学物質。', tags: ['周期表', '合金', '材料'] },
  { id: 'space', field: 'science', name: '宇宙・天文学', shortName: '宇宙', icon: 'orbit', accent: '#263C5A', description: '惑星・恒星・ブラックホール・探査機。', tags: ['惑星', '天体', '探査'] },
  { id: 'biology', field: 'science', name: '生物・人体・医療', shortName: '生物・人体', icon: 'dna', accent: '#2D6A4F', description: '免疫・DNA・脳と睡眠・進化と健康。', tags: ['人体', '免疫', '進化'] },
  { id: 'medicine_drug', field: 'science', name: '薬・医学史・公衆衛生', shortName: '薬・公衆衛生', icon: 'pill', accent: '#366F63', description: '医療機器・疫学・薬の基礎と医学史。', tags: ['薬理', '医学史', '衛生'] },
  { id: 'earth', field: 'science', name: '気象・地学・環境', shortName: '気象・地学', icon: 'cloud', accent: '#3E6278', description: '台風・雲・地震・プレート・気候変動。', tags: ['天気', '地震', '環境'] },
  { id: 'animals', field: 'science', name: '動物・昆虫・海洋生物', shortName: '動物・海洋', icon: 'paw', accent: '#4A6B4F', description: '哺乳類・鳥類・深海生物・昆虫の生態。', tags: ['動物', '昆虫', '深海'] },
  { id: 'plants_ecology', field: 'science', name: '植物・森林・生態系', shortName: '植物・生態', icon: 'leaf', accent: '#3F6A3C', description: '樹木・菌類・食物連鎖・農業と品種改良。', tags: ['植物', '生態系', '菌類'] },
  { id: 'dinosaurs', field: 'science', name: '恐竜・古生物・進化史', shortName: '恐竜・古生物', icon: 'bone', accent: '#755B3E', description: '中生代の恐竜・化石・大量絶滅の歴史。', tags: ['恐竜', '化石', '進化'] },
  { id: 'math_logic', field: 'science', name: '数学・統計・図形トリック', shortName: '数学・統計', icon: 'sigma', accent: '#2C4F6B', description: '素数・確率・統計の罠・黄金比と数列。', tags: ['統計', '確率', '図形'] },

  // ---- 歴史・社会・法 (11) ----
  { id: 'history_jp', field: 'humanities', name: '日本史', shortName: '日本史', icon: 'scroll', accent: '#7F4F24', description: '古代〜戦国〜江戸〜近代日本の歩み。', tags: ['古代〜近世', '近代', '文化史'] },
  { id: 'history_world', field: 'humanities', name: '世界史', shortName: '世界史', icon: 'landmark', accent: '#6D4C41', description: '四大文明・ルネサンス・革命・現代史。', tags: ['文明', '革命', '思想'] },
  { id: 'world_heritage', field: 'humanities', name: '世界遺産・建築遺産・遺跡', shortName: '世界遺産', icon: 'castle', accent: '#7A543E', description: '文化遺産・自然遺産・複合遺産と歴史。', tags: ['遺産', '遺跡', '保存'] },
  { id: 'geography', field: 'humanities', name: '地理・世界の国々', shortName: '世界地理', icon: 'globe', accent: '#2A627A', description: '首都・国境・気候・地形・時差の知識。', tags: ['国・首都', '気候', '地形'] },
  { id: 'economy', field: 'humanities', name: '経済・金融・法律', shortName: '経済・法', icon: 'scale', accent: '#8F6A19', description: '金利・為替・税金・契約と知財の基礎。', tags: ['金融', '税・契約', '知財'] },
  { id: 'economy_global', field: 'humanities', name: '世界経済・企業・産業史', shortName: '世界経済', icon: 'trending', accent: '#7B6020', description: '半導体供給網・通貨体制・企業革新史。', tags: ['産業史', '企業', '貿易'] },
  { id: 'constitution_jp', field: 'humanities', name: '日本国憲法・公民・社会保障', shortName: '憲法・公民', icon: 'gavel', accent: '#4A5266', description: '三権分立・選挙・裁判員・社会保険。', tags: ['憲法', '選挙', '保障'] },
  { id: 'politics_world', field: 'humanities', name: '国際関係・政治・SDGs', shortName: '国際・政治', icon: 'flag', accent: '#3B526B', description: '国連・条約・選挙制度・世界の課題。', tags: ['国際', '政治', 'SDGs'] },
  { id: 'language', field: 'humanities', name: '言葉・漢字・敬語', shortName: '言葉・教養', icon: 'book', accent: '#5C4742', description: '慣用句・四字熟語・敬語と語源の教養。', tags: ['慣用句', '敬語', '語源'] },
  { id: 'mythology', field: 'humanities', name: '神話・伝承・宗教文化', shortName: '神話・文化', icon: 'spark', accent: '#7C5D3B', description: 'ギリシャ・北欧・日本神話と世界の信仰。', tags: ['神話', '伝承', '文化'] },
  { id: 'philosophy', field: 'humanities', name: '哲学・思想・倫理', shortName: '哲学・思考', icon: 'feather', accent: '#4C4B59', description: 'トロッコ問題などの思考実験と名言。', tags: ['思考実験', '倫理', '思想'] },

  // ---- 文化・エンタメ・心理 (8) ----
  { id: 'english_idioms', field: 'culture', name: '英語の語源・慣用表現', shortName: '英語教養', icon: 'languages', accent: '#28527A', description: '接頭辞・和製英語の罠・日常表現。', tags: ['語源', '英語', '和製英語'] },
  { id: 'art_culture', field: 'culture', name: '芸術・文学・音楽・建築', shortName: '芸術・文学', icon: 'palette', accent: '#6B4258', description: '名画・クラシック・文学・世界の名建築。', tags: ['美術', '文学', '音楽'] },
  { id: 'movies_anime', field: 'culture', name: '映画・アニメ・ゲーム史', shortName: '映画・アニメ', icon: 'film', accent: '#5A4A66', description: '映画技法・名作アニメ・名作ゲーム史。', tags: ['映画', 'アニメ', 'ゲーム'] },
  { id: 'manga_game', field: 'culture', name: '漫画・ボードゲーム', shortName: '漫画・ボドゲ', icon: 'dice', accent: '#6E4C5E', description: '漫画文化・ボードゲーム・トランプ雑学。', tags: ['漫画', 'ボドゲ', '出版'] },
  { id: 'shogi_chess_go', field: 'culture', name: '将棋・チェス・囲碁の定石', shortName: '盤上競技', icon: 'grid', accent: '#54463C', description: '戦法・駒の働き・対局マナー・名局史。', tags: ['将棋', 'チェス', '囲碁'] },
  { id: 'music_audio', field: 'culture', name: '音楽理論・楽器・音響', shortName: '音楽・音響', icon: 'music', accent: '#4F4E68', description: 'コード・民族楽器・録音技術・ジャンル史。', tags: ['理論', '楽器', '音響'] },
  { id: 'architecture_design', field: 'culture', name: '建築・デザイン・色彩', shortName: 'デザイン・建築', icon: 'ruler', accent: '#555E68', description: 'フォント・配色・名建築・UIデザイン。', tags: ['色彩', '書体', '建築'] },
  { id: 'psychology', field: 'culture', name: '心理学・行動経済学', shortName: '心理学', icon: 'brain', accent: '#36586B', description: '認知バイアス・記憶・錯覚・人の心。', tags: ['バイアス', '記憶', '心理'] },

  // ---- 日常・健康・実務 (9) ----
  { id: 'daily', field: 'life', name: '日常の雑学・生活の知恵', shortName: '日常雑学', icon: 'home', accent: '#4F6D5A', description: '掃除の化学・家電・防災・マナー。', tags: ['生活科学', '防災', 'マナー'] },
  { id: 'food', field: 'life', name: '食・料理・栄養', shortName: '食と料理', icon: 'utensils', accent: '#9C4A2D', description: '調理科学・発酵・世界の料理と栄養。', tags: ['調理科学', '発酵', '世界食'] },
  { id: 'fashion_lifestyle', field: 'life', name: '服飾・インテリア・暮らし', shortName: '服飾・住居', icon: 'lamp', accent: '#6E5A4F', description: '繊維素材・染色・家具・照明の美学。', tags: ['素材', '家具', '暮らし'] },
  { id: 'global_manners', field: 'life', name: '世界のマナー・異文化', shortName: '国際マナー', icon: 'handshake', accent: '#3D6270', description: '挨拶・食習慣・祝祭日・異文化理解。', tags: ['礼儀', '異文化', '時事'] },
  { id: 'travel_jp', field: 'life', name: '都道府県・日本の名所', shortName: '日本・地域', icon: 'mapPin', accent: '#8A5236', description: '名産・祭り・城・温泉・世界遺産。', tags: ['都道府県', '温泉', '観光'] },
  { id: 'sports_games', field: 'life', name: 'スポーツ・論理パズル', shortName: '論理・競技', icon: 'compass', accent: '#3B5978', description: '競技ルール・確率パラドックス・思考力。', tags: ['ルール', '確率', '思考力'] },
  { id: 'health_sleep', field: 'life', name: '睡眠・運動・メンタル', shortName: '健康・睡眠', icon: 'heart', accent: '#3F6E5D', description: '睡眠リズム・筋トレ科学・疲労回復。', tags: ['睡眠', '運動', '健康'] },
  { id: 'business_work', field: 'life', name: '仕事術・企画・会話', shortName: '仕事・実務', icon: 'briefcase', accent: '#3E5468', description: 'PDCA・会議・論理思考・マナー。', tags: ['思考法', '仕事術', 'マナー'] },
  { id: 'disaster_survival', field: 'life', name: '防災・救急・サバイバル', shortName: '防災・救急', icon: 'alert', accent: '#993D33', description: 'AED・応急処置・停電や水害への備え。', tags: ['防災', '救急', '備蓄'] },
];

export const GENRE_MAP = Object.fromEntries(GENRES.map((g) => [g.id, g]));
