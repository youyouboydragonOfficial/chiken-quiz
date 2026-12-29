export function buildXShareText({
  modeLabel,
  genreLabel,
  correct,
  total,
  accuracy,
  grade,
  earnedKp,
  bestStreak,
  rankTitle,
  url,
}) {
  const lines = [
    `【知験 CHIKEN】${genreLabel}（${modeLabel}）に挑戦！`,
    `結果: ${correct}/${total}問正解（正答率 ${accuracy}% / 判定 ${grade}）`,
    `獲得ポイント: +${earnedKp} KP / 最高連続: ${bestStreak}問`,
    `現在の称号: ${rankTitle}`,
    '',
    '#知験クイズ #知識クイズ #教養テスト',
  ];
  if (url && /^https?:\/\//.test(url)) {
    lines.push(url);
  }
  return lines.join('\n');
}

export function buildXIntentUrl(text) {
  return `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
}

export function generateScoreCardDataUrl({
  genreLabel,
  modeLabel,
  correct,
  total,
  accuracy,
  grade,
  gradeLabel,
  earnedKp,
  bestStreak,
  rankTitle,
  dateStr,
}) {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 675;
  const ctx = canvas.getContext('2d');

  // 落ち着いた紙面背景（ネオン完全排除）
  ctx.fillStyle = '#F6F7F8';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // 外枠の罫線
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(36, 36, canvas.width - 72, canvas.height - 72);
  ctx.strokeStyle = '#14212E';
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, canvas.width - 72, canvas.height - 72);
  ctx.strokeStyle = '#D5DCE2';
  ctx.lineWidth = 1;
  ctx.strokeRect(48, 48, canvas.width - 96, canvas.height - 96);

  // 上部の藍帯
  ctx.fillStyle = '#1B4965';
  ctx.fillRect(36, 36, canvas.width - 72, 12);

  // ヘッダー
  ctx.fillStyle = '#1B4965';
  ctx.font = '700 34px "Hiragino Mincho ProN", "Yu Mincho", serif';
  ctx.fillText('知験  CHIKEN', 86, 120);

  ctx.fillStyle = '#6C7A89';
  ctx.font = '500 20px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
  ctx.fillText('大規模知識クイズ 記録証', 86, 155);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#485868';
  ctx.font = '500 20px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
  ctx.fillText(dateStr, canvas.width - 86, 120);
  ctx.fillText(`モード: ${modeLabel}`, canvas.width - 86, 155);

  // 区切り線
  ctx.textAlign = 'left';
  ctx.strokeStyle = '#D5DCE2';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(86, 185);
  ctx.lineTo(canvas.width - 86, 185);
  ctx.stroke();

  // ジャンル名
  ctx.fillStyle = '#14212E';
  ctx.font = '700 38px "Hiragino Mincho ProN", "Yu Mincho", serif';
  const maxGenre = genreLabel.length > 22 ? genreLabel.slice(0, 22) + '…' : genreLabel;
  ctx.fillText(maxGenre, 86, 260);

  // 判定スタンプ（左下に大きく）
  const stampX = canvas.width - 230;
  const stampY = 340;
  ctx.strokeStyle = grade === 'S' || grade === 'A' ? '#B83A2D' : '#1B4965';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(stampX, stampY, 82, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(stampX, stampY, 72, 0, Math.PI * 2);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = grade === 'S' || grade === 'A' ? '#B83A2D' : '#1B4965';
  ctx.font = '700 72px "Hiragino Mincho ProN", "Yu Mincho", serif';
  ctx.fillText(grade, stampX, stampY + 14);
  ctx.font = '600 18px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
  ctx.fillText(gradeLabel, stampX, stampY + 46);

  // メインスコア数値
  ctx.textAlign = 'left';
  ctx.fillStyle = '#14212E';
  ctx.font = '700 92px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
  ctx.fillText(`${correct} / ${total}`, 86, 380);
  ctx.fillStyle = '#485868';
  ctx.font = '500 28px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
  ctx.fillText(`正答率 ${accuracy}%`, 86, 428);

  // 下部スタッツ
  const boxY = 478;
  const items = [
    { label: '獲得ポイント', value: `+${earnedKp} KP` },
    { label: 'セッション最高連続', value: `${bestStreak} 問` },
    { label: '現在の称号', value: rankTitle },
  ];
  items.forEach((item, idx) => {
    const x = 86 + idx * 340;
    ctx.strokeStyle = '#D5DCE2';
    ctx.lineWidth = 1;
    if (idx > 0) {
      ctx.beginPath();
      ctx.moveTo(x - 24, boxY + 8);
      ctx.lineTo(x - 24, boxY + 76);
      ctx.stroke();
    }
    ctx.fillStyle = '#6C7A89';
    ctx.font = '500 18px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
    ctx.fillText(item.label, x, boxY + 26);
    ctx.fillStyle = '#14212E';
    ctx.font = '700 30px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
    ctx.fillText(item.value, x, boxY + 68);
  });

  // フッター
  ctx.strokeStyle = '#D5DCE2';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(86, 586);
  ctx.lineTo(canvas.width - 86, 586);
  ctx.stroke();

  ctx.fillStyle = '#6C7A89';
  ctx.font = '500 18px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
  ctx.fillText('全36ジャンル・1,104問の総合知識クイズメディア「知験 CHIKEN」', 86, 616);

  ctx.textAlign = 'right';
  ctx.fillText('#知験クイズ', canvas.width - 86, 616);

  return canvas.toDataURL('image/png');
}
