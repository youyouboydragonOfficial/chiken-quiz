// 静的SEOページ生成スクリプト（node scripts/build-seo.mjs）
// 解説図鑑12記事・全48分野ページ・ディレクトリ一覧・sitemap.xml・robots.txt を生成
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FIELDS, GENRES, GENRE_MAP } from '../data/genres.js';
import { loadAllQuestions } from '../data/questions.js';
import { ENCYCLOPEDIA_ARTICLES } from '../data/encyclopedia.js';

const ALL_QUESTIONS = await loadAllQuestions();
const getQuestionsByGenre = (id) => ALL_QUESTIONS.filter((q) => q.genre === id);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const BASE_URL = 'https://youyouboydragonofficial.github.io/chiken-quiz';
const BEACON_TOKEN = '423bd113d54a480db0ab9e505104273a';
const TODAY = '2026-12-31';

function esc(s) {
  return String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function writeOut(relPath, content) {
  const full = path.join(ROOT, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, 'utf8');
}

function headHtml({ title, desc, canonical, relBase, jsonLd }) {
  return `<!DOCTYPE html>
<html lang="ja" data-theme="light">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}">
  <link rel="canonical" href="${esc(canonical)}">
  <link rel="icon" type="image/svg+xml" href="${relBase}assets/favicon.svg">
  <link rel="apple-touch-icon" href="${relBase}assets/apple-touch-icon.png">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:type" content="article">
  <meta property="og:url" content="${esc(canonical)}">
  <meta property="og:image" content="${BASE_URL}/assets/og-image.png">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:image" content="${BASE_URL}/assets/og-image.png">
  <meta name="theme-color" content="#163A54">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;600;700&family=Shippori+Mincho:wght@600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="${relBase}css/styles.css">
  ${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>` : ''}
  <script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "${BEACON_TOKEN}"}'></script>
</head>`;
}

function shellHtml(relBase, bodyInner) {
  return `<body>
  <div class="utility-bar">
    <div class="utility-inner">
      <span>総合知識能力評価・オンライン学習アーカイブ（独立運営・無料公開）</span>
      <span class="utility-meta">全${GENRES.length}分野 / ${ALL_QUESTIONS.length.toLocaleString('ja-JP')}問 / 図鑑${ENCYCLOPEDIA_ARTICLES.length}記事</span>
    </div>
  </div>
  <header class="site-header">
    <div class="header-inner">
      <a class="brand" href="${relBase}index.html" style="text-decoration:none">
        <span class="brand-emblem" aria-hidden="true">
          <svg class="brand-emblem-svg" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
            <polygon points="20,2.5 32.4,7.6 37.5,20 32.4,32.4 20,37.5 7.6,32.4 2.5,20 7.6,7.6"/>
            <path d="M12.5 23.5c2.6-1.4 5.2-1.4 7.5 0 2.3-1.4 4.9-1.4 7.5 0v-9c-2.6-1.2-5.2-1.2-7.5 0-2.3-1.2-4.9-1.2-7.5 0v9Z"/>
            <path d="M20 14.5v9M20 9.5v2.4M17.2 26.8h5.6"/>
          </svg>
        </span>
        <span class="brand-text">
          <span class="brand-jp">知験</span>
          <span class="brand-sub"><span class="brand-en">CHIKEN</span><span class="brand-caption">総合知識クイズ・模擬検定</span></span>
        </span>
      </a>
      <nav class="main-nav" aria-label="ナビゲーション">
        <a class="nav-link" style="text-decoration:none" href="${relBase}index.html">クイズ・検定トップ</a>
        <a class="nav-link is-active" style="text-decoration:none" href="${relBase}guide/index.html">図鑑・全分野一覧</a>
      </nav>
    </div>
  </header>
  <main class="page-main">
    <div class="container doc-shell seo-shell">
      ${bodyInner}
    </div>
  </main>
  <footer class="site-footer">
    <div class="container footer-bottom">
      <span>© 2026 知験 CHIKEN（独立運営のオンライン学習企画・公的資格ではありません）</span>
      <a href="${relBase}index.html">トップページへ戻る</a>
    </div>
  </footer>
</body>
</html>`;
}

const urls = [
  { loc: `${BASE_URL}/`, priority: '1.0' },
  { loc: `${BASE_URL}/guide/index.html`, priority: '0.9' },
];

// 1. guide/index.html（図鑑＆全48分野ディレクトリ）
const articleLinksHtml = ENCYCLOPEDIA_ARTICLES.map((a) => `
  <a class="seo-card" href="./articles/${esc(a.id)}.html">
    <span class="seo-card-meta">${esc(a.category)} / ${esc(a.readTime)}</span>
    <strong>${esc(a.title)}</strong>
    <span>${esc(a.lead)}</span>
  </a>
`).join('');

const genreGroupsHtml = FIELDS.filter((f) => f.id !== 'all').map((f) => {
  const list = GENRES.filter((g) => g.field === f.id);
  return `
    <h3 class="seo-group-heading">${esc(f.label)}（${list.length}分野）</h3>
    <div class="seo-grid">
      ${list.map((g) => {
        const cnt = getQuestionsByGenre(g.id).length;
        return `<a class="seo-card" href="../genres/${esc(g.id)}.html">
          <span class="seo-card-meta">${cnt}問収録</span>
          <strong>${esc(g.name)}</strong>
          <span>${esc(g.description)}</span>
        </a>`;
      }).join('')}
    </div>
  `;
}).join('');

writeOut(
  'guide/index.html',
  headHtml({
    title: `解説図鑑・全${GENRES.length}分野インデックス | 知験 CHIKEN`,
    desc: `知験 CHIKEN の解説図鑑${ENCYCLOPEDIA_ARTICLES.length}記事と全${GENRES.length}分野・${ALL_QUESTIONS.length.toLocaleString('ja-JP')}問の分野別学習ガイド一覧。`,
    canonical: `${BASE_URL}/guide/index.html`,
    relBase: '../',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: '知験 CHIKEN 解説図鑑・全分野一覧',
      url: `${BASE_URL}/guide/index.html`,
    },
  }) +
    shellHtml(
      '../',
      `
      <p class="seo-breadcrumb"><a href="../index.html">トップ</a> / 図鑑・全分野一覧</p>
      <h1 class="page-title">解説図鑑・全${GENRES.length}分野アーカイブ</h1>
      <p class="doc-lead">検索・復習しやすいよう、全${ENCYCLOPEDIA_ARTICLES.length}本の解説記事と全${GENRES.length}分野のガイド・例題ページを個別に整理しています。</p>
      <h2>解説図鑑（${ENCYCLOPEDIA_ARTICLES.length}記事）</h2>
      <div class="seo-grid">${articleLinksHtml}</div>
      <h2>全${GENRES.length}分野ガイド・例題集</h2>
      ${genreGroupsHtml}
      `,
    ),
);

// 2. guide/articles/<id>.html（解説図鑑12記事）
for (const a of ENCYCLOPEDIA_ARTICLES) {
  const canonical = `${BASE_URL}/guide/articles/${a.id}.html`;
  urls.push({ loc: canonical, priority: '0.8' });
  const linkedGenre = GENRE_MAP[a.genreId];
  const tableHtml = a.table
    ? `<div class="ency-table-wrap"><table class="data-table"><thead><tr>${a.table.headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${a.table.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
    : '';
  const body = `
    <p class="seo-breadcrumb"><a href="../../index.html">トップ</a> / <a href="../index.html">図鑑一覧</a> / ${esc(a.category)}</p>
    <article class="encyclopedia-article">
      <div class="ency-meta">${esc(a.category)} / 読了目安 ${esc(a.readTime)}</div>
      <h1 class="ency-title">${esc(a.title)}</h1>
      <p class="ency-lead">${esc(a.lead)}</p>
      ${a.sections.map((s) => `<div class="ency-section"><h2>${esc(s.heading)}</h2><p>${esc(s.body)}</p></div>`).join('')}
      ${tableHtml}
      <div class="ency-cta-bar">
        <span>${linkedGenre ? `「${esc(linkedGenre.name)}」の理解をクイズ・認定試験で試す` : 'クイズ一覧へ戻る'}</span>
        <a class="btn btn-primary" style="text-decoration:none" href="../../index.html${linkedGenre ? `?genre=${encodeURIComponent(linkedGenre.id)}` : ''}">演習を始める</a>
      </div>
    </article>
  `;
  writeOut(
    `guide/articles/${a.id}.html`,
    headHtml({
      title: `${a.title} | 知験 CHIKEN 解説図鑑`,
      desc: a.lead.slice(0, 140),
      canonical,
      relBase: '../../',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: a.title,
        description: a.lead,
        url: canonical,
        author: { '@type': 'Organization', name: '知験 CHIKEN' },
        dateModified: TODAY,
      },
    }) + shellHtml('../../', body),
  );
}

// 3. genres/<id>.html（全48分野の静的ランディング＆例題3問プレビュー）
for (const g of GENRES) {
  const qs = getQuestionsByGenre(g.id);
  const canonical = `${BASE_URL}/genres/${g.id}.html`;
  urls.push({ loc: canonical, priority: '0.7' });
  const fieldLabel = FIELDS.find((f) => f.id === g.field)?.label || '';
  const samples = qs.slice(0, 4);
  const faqEntities = samples.map((q) => ({
    '@type': 'Question',
    name: q.question,
    acceptedAnswer: { '@type': 'Answer', text: `正答: ${q.choices[q.answer]}。${q.explanation}` },
  }));

  const sampleHtml = samples.map((q, i) => `
    <details class="review-item" ${i === 0 ? 'open' : ''}>
      <summary><span>例題${i + 1}: ${esc(q.question)}</span></summary>
      <div class="review-body">
        ${q.scenario ? `<p><strong>状況:</strong> ${esc(q.scenario)}</p>` : ''}
        <p><strong>選択肢:</strong> ${q.choices.map((c, idx) => `${['A', 'B', 'C', 'D'][idx]}. ${esc(c)}`).join(' / ')}</p>
        <p><strong>正答:</strong> ${esc(q.choices[q.answer])}</p>
        <p><strong>解説:</strong> ${esc(q.explanation)}</p>
        <p><a href="../index.html?q=${encodeURIComponent(q.id)}">この1問だけをチャレンジ画面で開く</a></p>
      </div>
    </details>
  `).join('');

  const body = `
    <p class="seo-breadcrumb"><a href="../index.html">トップ</a> / <a href="../guide/index.html">全分野一覧</a> / ${esc(fieldLabel)}</p>
    <article class="encyclopedia-article">
      <div class="ency-meta">${esc(fieldLabel)} / 全${qs.length}問収録</div>
      <h1 class="ency-title">${esc(g.name)} クイズ・専門認定</h1>
      <p class="ency-lead">${esc(g.description)} 毎回シャッフルされるランダム出題で演習・専門認定証（PNG）の発行に対応しています。</p>
      <div class="ency-cta-bar" style="margin-top:0; margin-bottom:24px; border-top:none; padding-top:0">
        <a class="btn btn-primary" style="text-decoration:none" href="../index.html?genre=${encodeURIComponent(g.id)}">この分野のクイズに挑戦（${qs.length}問）</a>
        <a class="btn btn-secondary" style="text-decoration:none" href="../index.html?cert=${encodeURIComponent(g.id)}">専門認定試験を受ける</a>
      </div>
      <h2>収録例題プレビュー（${samples.length}問 / 全${qs.length}問）</h2>
      <div class="review-list" style="margin-top:12px">${sampleHtml}</div>
    </article>
  `;

  writeOut(
    `genres/${g.id}.html`,
    headHtml({
      title: `${g.name} クイズ（全${qs.length}問）・解説 | 知験 CHIKEN`,
      desc: `${g.name}の知識クイズ全${qs.length}問と専門認定試験。${g.description}`,
      canonical,
      relBase: '../',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqEntities,
      },
    }) + shellHtml('../', body),
  );
}

// 4. sitemap.xml & robots.txt
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${esc(u.loc)}</loc><lastmod>${TODAY}</lastmod><priority>${u.priority}</priority></url>`).join('\n')}
</urlset>
`;
writeOut('sitemap.xml', sitemap);
writeOut('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${BASE_URL}/sitemap.xml\n`);

console.log(`SEO BUILD DONE: ${urls.length} URLs generated (12 articles + ${GENRES.length} genre pages + index/guide + sitemap.xml + robots.txt)`);
