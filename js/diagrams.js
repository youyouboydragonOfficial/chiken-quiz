// 安全な許可リスト方式の図解SVGレンダラー（外部画像・任意HTML注入ゼロ）
// すべて落ち着いた学術・辞書テイスト（ネオン配色完全禁止・ライト/ダークCSS変数対応）

const SVG_ATTR = 'class="quiz-diagram-svg" viewBox="0 0 560 220" fill="none" xmlns="http://www.w3.org/2000/svg" role="img"';

export const DIAGRAMS = {
  'net-cdn-flow': () => `
    <svg ${SVG_ATTR} aria-label="ブラウザからCDNを経由してオリジンサーバーへ届く構成図">
      <rect x="20" y="76" width="110" height="68" rx="6" class="dg-box"/>
      <text x="75" y="106" text-anchor="middle" class="dg-title">ブラウザ</text>
      <text x="75" y="126" text-anchor="middle" class="dg-sub">利用者</text>

      <rect x="195" y="58" width="130" height="104" rx="6" class="dg-box-accent"/>
      <text x="260" y="96" text-anchor="middle" class="dg-title-accent">？［A］</text>
      <text x="260" y="118" text-anchor="middle" class="dg-sub">世界各拠点で</text>
      <text x="260" y="136" text-anchor="middle" class="dg-sub">キャッシュ配信</text>

      <rect x="395" y="76" width="145" height="68" rx="6" class="dg-box"/>
      <text x="467" y="106" text-anchor="middle" class="dg-title">オリジンサーバー</text>
      <text x="467" y="126" text-anchor="middle" class="dg-sub">原本データ保管</text>

      <path d="M130 110 H191" class="dg-line"/>
      <polygon points="195,110 186,105 186,115" class="dg-arrow"/>
      <text x="162" y="98" text-anchor="middle" class="dg-tiny">高速応答</text>

      <path d="M325 110 H391" class="dg-line-dash"/>
      <polygon points="395,110 386,105 386,115" class="dg-arrow"/>
      <text x="360" y="98" text-anchor="middle" class="dg-tiny">未キャッシュ時</text>
    </svg>`,

  'stack-lifo': () => `
    <svg ${SVG_ATTR} aria-label="上からのみ出し入れするデータ構造の図">
      <path d="M210 38 V178 H350 V38" class="dg-line-thick"/>
      <rect x="226" y="138" width="108" height="30" rx="3" class="dg-box"/>
      <text x="280" y="158" text-anchor="middle" class="dg-title">1番目: A</text>
      <rect x="226" y="102" width="108" height="30" rx="3" class="dg-box"/>
      <text x="280" y="122" text-anchor="middle" class="dg-title">2番目: B</text>
      <rect x="226" y="66" width="108" height="30" rx="3" class="dg-box-accent"/>
      <text x="280" y="86" text-anchor="middle" class="dg-title-accent">3番目: C（最新）</text>

      <path d="M395 46 V82 H346" class="dg-line"/>
      <polygon points="342,82 351,77 351,87" class="dg-arrow"/>
      <text x="410" y="54" class="dg-sub">PUSH（追加）</text>
      <text x="410" y="72" class="dg-sub">POP（取り出し）</text>
      <text x="280" y="202" text-anchor="middle" class="dg-sub">最後に入れた「C」が最初に取り出される</text>
    </svg>`,

  'queue-fifo': () => `
    <svg ${SVG_ATTR} aria-label="先に入れた要素から順に取り出すデータ構造の図">
      <line x1="120" y1="74" x2="440" y2="74" class="dg-line-thick"/>
      <line x1="120" y1="146" x2="440" y2="146" class="dg-line-thick"/>
      <rect x="136" y="86" width="84" height="48" rx="4" class="dg-box-accent"/>
      <text x="178" y="115" text-anchor="middle" class="dg-title-accent">先頭: A</text>
      <rect x="238" y="86" width="84" height="48" rx="4" class="dg-box"/>
      <text x="280" y="115" text-anchor="middle" class="dg-title">次: B</text>
      <rect x="340" y="86" width="84" height="48" rx="4" class="dg-box"/>
      <text x="382" y="115" text-anchor="middle" class="dg-title">最後: C</text>

      <path d="M510 110 H448" class="dg-line"/>
      <polygon points="444,110 453,105 453,115" class="dg-arrow"/>
      <text x="480" y="96" text-anchor="middle" class="dg-tiny">入る（Enqueue）</text>

      <path d="M116 110 H54" class="dg-line"/>
      <polygon points="50,110 59,105 59,115" class="dg-arrow"/>
      <text x="84" y="96" text-anchor="middle" class="dg-tiny">出る（Dequeue）</text>
      <text x="280" y="182" text-anchor="middle" class="dg-sub">レジの待ち行列と同じ「先入れ先出し」</text>
    </svg>`,

  'circuit-parallel': () => `
    <svg ${SVG_ATTR} aria-label="2つの抵抗を並列に接続した電気回路図">
      <line x1="120" y1="60" x2="440" y2="60" class="dg-line"/>
      <line x1="120" y1="160" x2="440" y2="160" class="dg-line"/>
      <line x1="120" y1="60" x2="120" y2="160" class="dg-line"/>
      <line x1="440" y1="60" x2="440" y2="160" class="dg-line"/>
      <line x1="280" y1="60" x2="280" y2="160" class="dg-line"/>

      <rect x="92" y="92" width="56" height="36" rx="4" class="dg-box"/>
      <text x="120" y="115" text-anchor="middle" class="dg-title">6V</text>

      <rect x="242" y="90" width="76" height="40" rx="4" class="dg-box-accent"/>
      <text x="280" y="115" text-anchor="middle" class="dg-title-accent">R1: 6Ω</text>

      <rect x="402" y="90" width="76" height="40" rx="4" class="dg-box-accent"/>
      <text x="440" y="115" text-anchor="middle" class="dg-title-accent">R2: 6Ω</text>

      <text x="280" y="34" text-anchor="middle" class="dg-sub">同じ電圧が各枝にかかる並列接続</text>
      <text x="280" y="196" text-anchor="middle" class="dg-sub">全体の合成抵抗はいくつになるか？</text>
    </svg>`,

  'circuit-series': () => `
    <svg ${SVG_ATTR} aria-label="2つの抵抗を直列に接続した電気回路図">
      <rect x="110" y="54" width="340" height="112" rx="4" class="dg-line-frame"/>
      <rect x="78" y="92" width="64" height="36" rx="4" class="dg-box"/>
      <text x="110" y="115" text-anchor="middle" class="dg-title">12V</text>

      <rect x="180" y="36" width="84" height="36" rx="4" class="dg-box-accent"/>
      <text x="222" y="59" text-anchor="middle" class="dg-title-accent">R1: 2Ω</text>

      <rect x="306" y="36" width="84" height="36" rx="4" class="dg-box-accent"/>
      <text x="348" y="59" text-anchor="middle" class="dg-title-accent">R2: 4Ω</text>

      <text x="280" y="198" text-anchor="middle" class="dg-sub">1本の道に2Ωと4Ωが並ぶ直列回路（流れる電流は？）</text>
    </svg>`,

  'weather-front-cold': () => `
    <svg ${SVG_ATTR} aria-label="天気図の前線記号（青い三角が片側に並ぶ記号）">
      <line x1="80" y1="115" x2="480" y2="115" class="dg-front-cold"/>
      <polygon points="150,115 168,85 186,115" class="dg-front-cold-fill"/>
      <polygon points="262,115 280,85 298,115" class="dg-front-cold-fill"/>
      <polygon points="374,115 392,85 410,115" class="dg-front-cold-fill"/>
      <text x="280" y="56" text-anchor="middle" class="dg-title">天気図のこの前線記号（尖った三角が並ぶ）はどれか</text>
      <text x="280" y="156" text-anchor="middle" class="dg-sub">三角の向きが前線の進む方向を示す</text>
    </svg>`,

  'weather-front-stationary': () => `
    <svg ${SVG_ATTR} aria-label="三角と半円が上下交互に並ぶ天気図の前線記号">
      <line x1="80" y1="115" x2="480" y2="115" class="dg-front-mixed"/>
      <polygon points="130,115 148,85 166,115" class="dg-front-cold-fill"/>
      <path d="M210 115 A19 19 0 0 0 248 115 Z" class="dg-front-warm-fill"/>
      <polygon points="292,115 310,85 328,115" class="dg-front-cold-fill"/>
      <path d="M372 115 A19 19 0 0 0 410 115 Z" class="dg-front-warm-fill"/>
      <text x="280" y="54" text-anchor="middle" class="dg-title">三角と半円が「反対向き」に交互に並ぶ前線はどれか</text>
      <text x="280" y="168" text-anchor="middle" class="dg-sub">梅雨や秋雨の時期に日本付近に長く居座る前線</text>
    </svg>`,

  'seismogram': () => `
    <svg ${SVG_ATTR} aria-label="地震波の記録図。最初に小さな揺れ、次に大きな揺れが到達している">
      <line x1="40" y1="120" x2="520" y2="120" class="dg-line"/>
      <polyline points="40,120 110,120 116,108 124,132 132,108 140,130 148,110 156,128 164,112 172,126 180,114 188,125 196,112 204,128 212,114 220,124 230,120 240,60 250,180 262,48 274,186 286,66 298,168 310,84 322,154 334,98 346,142 358,108 370,134 382,112 396,126 420,120 520,120" class="dg-wave"/>
      <line x1="112" y1="38" x2="112" y2="196" class="dg-line-dash"/>
      <line x1="234" y1="38" x2="234" y2="196" class="dg-line-dash"/>
      <text x="112" y="28" text-anchor="middle" class="dg-title-accent">波A</text>
      <text x="234" y="28" text-anchor="middle" class="dg-title-accent">波B</text>
      <text x="173" y="192" text-anchor="middle" class="dg-tiny">時間差（初期微動継続時間）</text>
    </svg>`,

  'right-triangle': () => `
    <svg ${SVG_ATTR} aria-label="底辺6cm、高さ8cmの直角三角形">
      <polygon points="150,170 390,170 390,50" class="dg-box-accent"/>
      <polyline points="370,170 370,150 390,150" class="dg-line"/>
      <text x="270" y="194" text-anchor="middle" class="dg-title">底辺 6 cm</text>
      <text x="412" y="114" class="dg-title">高さ 8 cm</text>
      <text x="242" y="96" text-anchor="middle" class="dg-title-accent">斜辺 x = ？</text>
    </svg>`,

  'skewed-dist': () => `
    <svg ${SVG_ATTR} aria-label="右に長い裾を引く偏った分布図">
      <line x1="50" y1="175" x2="510" y2="175" class="dg-line-thick"/>
      <path d="M70 175 C95 170 110 42 155 42 C205 42 225 140 310 160 C395 172 455 174 495 175 Z" class="dg-fill-soft"/>
      <path d="M70 175 C95 170 110 42 155 42 C205 42 225 140 310 160 C395 172 455 174 495 175" class="dg-wave"/>
      <line x1="155" y1="36" x2="155" y2="175" class="dg-line-dash"/>
      <line x1="200" y1="78" x2="200" y2="175" class="dg-line-dash"/>
      <line x1="268" y1="118" x2="268" y2="175" class="dg-line-dash"/>
      <text x="155" y="26" text-anchor="middle" class="dg-tiny">A</text>
      <text x="200" y="68" text-anchor="middle" class="dg-tiny">B</text>
      <text x="268" y="108" text-anchor="middle" class="dg-tiny">C（右へ引かれる）</text>
      <text x="280" y="200" text-anchor="middle" class="dg-sub">右に長い裾（高額な外れ値）がある年収分布</text>
    </svg>`,

  'music-staff-c-major': () => `
    <svg ${SVG_ATTR} aria-label="五線譜のド・ミ・ソの3音和音">
      ${[70, 90, 110, 130, 150].map((y) => `<line x1="110" y1="${y}" x2="450" y2="${y}" class="dg-line"/>`).join('')}
      <line x1="220" y1="170" x2="280" y2="170" class="dg-line-thick"/>
      <ellipse cx="250" cy="170" rx="11" ry="8" class="dg-note"/>
      <ellipse cx="250" cy="150" rx="11" ry="8" class="dg-note"/>
      <ellipse cx="250" cy="130" rx="11" ry="8" class="dg-note"/>
      <text x="250" y="200" text-anchor="middle" class="dg-sub">下から ド（C4）・ミ（E4）・ソ（G4）</text>
      <text x="156" y="116" text-anchor="middle" class="dg-title">ト音記号</text>
      <text x="365" y="116" text-anchor="middle" class="dg-title-accent">コード名 = ？</text>
    </svg>`,

  'color-wheel': () => `
    <svg ${SVG_ATTR} aria-label="色相環で赤の正反対にある色を示す図">
      <circle cx="280" cy="110" r="76" class="dg-line-dash"/>
      <circle cx="280" cy="34" r="18" fill="#B83A2D" stroke="#FFFFFF" stroke-width="2"/>
      <text x="280" y="39" text-anchor="middle" font-size="12" font-weight="700" fill="#FFFFFF">赤</text>
      <circle cx="280" cy="186" r="18" class="dg-box-accent"/>
      <text x="280" y="191" text-anchor="middle" class="dg-title-accent">？</text>
      <line x1="280" y1="54" x2="280" y2="166" class="dg-line"/>
      <text x="365" y="114" class="dg-sub">正反対（180°）＝ 補色</text>
    </svg>`,

  'moon-phase': () => `
    <svg ${SVG_ATTR} aria-label="太陽・地球・月の配置図。右側に太陽、月が地球の左（反対側）にある">
      <circle cx="490" cy="110" r="34" fill="#D4A64A" opacity="0.9"/>
      <text x="490" y="114" text-anchor="middle" font-size="13" font-weight="700" fill="#14212E">太陽</text>
      <circle cx="280" cy="110" r="24" class="dg-box-accent"/>
      <text x="280" y="115" text-anchor="middle" class="dg-title-accent">地球</text>
      <circle cx="110" cy="110" r="16" class="dg-box"/>
      <text x="110" y="148" text-anchor="middle" class="dg-title">月（？）</text>
      <path d="M446 95 H322 M446 125 H322" class="dg-line-dash"/>
      <text x="280" y="188" text-anchor="middle" class="dg-sub">太陽と月が地球をはさんで一直線に並ぶとき</text>
    </svg>`,

  'malware-chain': () => `
    <svg ${SVG_ATTR} aria-label="不審なメール添付から潜伏・暗号化・脅迫へと進む攻撃図">
      <rect x="24" y="80" width="110" height="60" rx="5" class="dg-box"/>
      <text x="79" y="106" text-anchor="middle" class="dg-title">1. 侵入</text>
      <text x="79" y="125" text-anchor="middle" class="dg-tiny">添付・脆弱性</text>

      <rect x="164" y="80" width="110" height="60" rx="5" class="dg-box"/>
      <text x="219" y="106" text-anchor="middle" class="dg-title">2. 探索・窃取</text>
      <text x="219" y="125" text-anchor="middle" class="dg-tiny">外部へデータ送信</text>

      <rect x="304" y="80" width="110" height="60" rx="5" class="dg-box-accent"/>
      <text x="359" y="106" text-anchor="middle" class="dg-title-accent">3. 暗号化</text>
      <text x="359" y="125" text-anchor="middle" class="dg-tiny">業務ファイル停止</text>

      <rect x="444" y="80" width="96" height="60" rx="5" class="dg-box-warn"/>
      <text x="492" y="106" text-anchor="middle" class="dg-title-warn">4. 脅迫</text>
      <text x="492" y="125" text-anchor="middle" class="dg-tiny">公開＆復号要求</text>

      <path d="M134 110 H160 M274 110 H300 M414 110 H440" class="dg-line"/>
      <text x="280" y="182" text-anchor="middle" class="dg-sub">データ窃取と暗号化の両方で脅すこの手口名は？</text>
    </svg>`,

  'venn-and': () => `
    <svg ${SVG_ATTR} aria-label="2つの集合AとBのベン図で重なる中央部分だけを塗った図">
      <circle cx="240" cy="110" r="68" class="dg-line-frame"/>
      <circle cx="320" cy="110" r="68" class="dg-line-frame"/>
      <path d="M280 55.4 A68 68 0 0 1 280 164.6 A68 68 0 0 1 280 55.4 Z" class="dg-fill-accent"/>
      <text x="210" y="114" text-anchor="middle" class="dg-title">A</text>
      <text x="350" y="114" text-anchor="middle" class="dg-title">B</text>
      <text x="280" y="200" text-anchor="middle" class="dg-sub">AとBの「両方」に属する塗りつぶし部分の記号は？</text>
    </svg>`,

  'binary-tree': () => `
    <svg ${SVG_ATTR} aria-label="二分探索木の構造図。根が10、左が5、右が15">
      <line x1="280" y1="52" x2="180" y2="120" class="dg-line"/>
      <line x1="280" y1="52" x2="380" y2="120" class="dg-line"/>
      <line x1="180" y1="120" x2="130" y2="178" class="dg-line"/>
      <line x1="180" y1="120" x2="230" y2="178" class="dg-line"/>
      <circle cx="280" cy="52" r="22" class="dg-box-accent"/>
      <text x="280" y="57" text-anchor="middle" class="dg-title-accent">10</text>
      <circle cx="180" cy="120" r="20" class="dg-box"/>
      <text x="180" y="125" text-anchor="middle" class="dg-title">5</text>
      <circle cx="380" cy="120" r="20" class="dg-box"/>
      <text x="380" y="125" text-anchor="middle" class="dg-title">15</text>
      <circle cx="130" cy="178" r="18" class="dg-box"/>
      <text x="130" y="183" text-anchor="middle" class="dg-title">2</text>
      <circle cx="230" cy="178" r="18" class="dg-box-warn"/>
      <text x="230" y="183" text-anchor="middle" class="dg-title-warn">？</text>
    </svg>`,

  'separation-powers': () => `
    <svg ${SVG_ATTR} aria-label="立法・行政・司法が三角形で相互に抑制し合う図">
      <line x1="280" y1="52" x2="150" y2="162" class="dg-line"/>
      <line x1="280" y1="52" x2="410" y2="162" class="dg-line"/>
      <line x1="150" y1="162" x2="410" y2="162" class="dg-line"/>
      <rect x="215" y="24" width="130" height="44" rx="6" class="dg-box-accent"/>
      <text x="280" y="51" text-anchor="middle" class="dg-title-accent">国会（立法）</text>
      <rect x="85" y="140" width="130" height="44" rx="6" class="dg-box"/>
      <text x="150" y="167" text-anchor="middle" class="dg-title">内閣（行政）</text>
      <rect x="345" y="140" width="130" height="44" rx="6" class="dg-box"/>
      <text x="410" y="167" text-anchor="middle" class="dg-title">裁判所（司法）</text>
      <text x="372" y="102" class="dg-tiny">違憲審査権</text>
    </svg>`,
};

export function renderDiagram(id) {
  const fn = DIAGRAMS[id];
  return fn ? fn() : '';
}
