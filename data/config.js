// サイト運営設定（公開してよい値のみ記載。秘密鍵やWebhook URLは絶対にここへ書かないこと）
export const SITE_CONFIG = {
  siteName: '知験 CHIKEN',
  // Cloudflare Turnstile の公開サイトキー（シークレットキーは Worker Secret に格納済み）
  turnstileSitekey: '0x4AAAAAAHJYucW54NAUWStO',
  // Cloudflare Worker お問い合わせAPIエンドポイント
  contactApiUrl: 'https://chiken-contact.northpole-eve.workers.dev/api/contact',
  // Worker ヘルスチェック（設定状況の確認用）
  contactHealthUrl: 'https://chiken-contact.northpole-eve.workers.dev/health',
  // GitHub Issues でフィードバックを受け取る場合のURL
  githubIssuesUrl: 'https://github.com/youyouboydragonOfficial/chiken-quiz/issues',
  // 将来 AdSense 導入時に変更するフラグ
  adsEnabled: false,
};
