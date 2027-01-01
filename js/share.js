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
  passed,
  excellent,
  isExam,
  isCert,
  isCustom = false,
  receiptCode,
  url,
}) {
  const lines = [];
  if (isCert) {
    const verdict = excellent ? '特優認定' : passed ? '専門認定' : '再挑戦';
    lines.push(`【知験 CHIKEN】${genreLabel}：${verdict}`);
    lines.push(`得点: ${correct}/${total}問（正答率 ${accuracy}%）`);
    if (receiptCode) lines.push(`認定番号: ${receiptCode}`);
    lines.push(`獲得ポイント: +${earnedKp} KP / 称号: ${rankTitle}`);
    lines.push('');
    lines.push('#知験 #知験認定 #専門クイズ');
  } else if (isExam || isCustom) {
    const verdict = excellent ? '優秀合格' : passed ? '合格' : '再挑戦';
    lines.push(`【知験 CHIKEN】${genreLabel} 受験結果：${verdict}`);
    lines.push(`得点: ${correct}/${total}問（正答率 ${accuracy}%）`);
    if (receiptCode) lines.push(`結果番号: ${receiptCode}`);
    lines.push(`獲得ポイント: +${earnedKp} KP / 認定称号: ${rankTitle}`);
    lines.push('');
    lines.push('#知験 #知験検定 #知識クイズ');
  } else {
    lines.push(`【知験 CHIKEN】${genreLabel}（${modeLabel}）`);
    lines.push(`結果: ${correct}/${total}問正解（正答率 ${accuracy}% / 評価 ${grade}）`);
    lines.push(`獲得: +${earnedKp} KP / 最高連続: ${bestStreak}問 / 称号: ${rankTitle}`);
    lines.push('');
    lines.push('#知験 #知識クイズ #教養テスト');
  }
  if (url && /^https?:\/\//.test(url)) {
    lines.push(url);
  }
  return lines.join('\n');
}

export function buildXIntentUrl(text) {
  return `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
}

// 賞状・公式成績通知書スタイルのPNG記録証（完全オリジナル意匠・非公的認定の注記入り）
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
  isExam = false,
  isCert = false,
  isCustom = false,
  passed = false,
  excellent = false,
  passRate = 0,
  receiptCode = '',
}) {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 675;
  const ctx = canvas.getContext('2d');

  // 落ち着いた証書用紙ベース
  ctx.fillStyle = '#F3F4F6';
  ctx.fillRect(0, 0, 1200, 675);

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(32, 32, 1136, 611);

  // 上下の重厚な紺罫線（証書風）
  ctx.fillStyle = '#163A54';
  ctx.fillRect(32, 32, 1136, 10);
  ctx.fillRect(32, 637, 1136, 6);

  // 二重細罫線フレーム
  ctx.strokeStyle = '#163A54';
  ctx.lineWidth = 2;
  ctx.strokeRect(48, 52, 1104, 571);
  ctx.strokeStyle = '#C7CFD7';
  ctx.lineWidth = 1;
  ctx.strokeRect(58, 62, 1084, 551);

  // 隅の装飾L字（控えめな真鍮色）
  ctx.strokeStyle = '#8A6516';
  ctx.lineWidth = 2;
  const drawCorner = (x, y, dx, dy) => {
    ctx.beginPath();
    ctx.moveTo(x, y + dy * 18);
    ctx.lineTo(x, y);
    ctx.lineTo(x + dx * 18, y);
    ctx.stroke();
  };
  drawCorner(66, 70, 1, 1);
  drawCorner(1134, 70, -1, 1);
  drawCorner(66, 605, 1, -1);
  drawCorner(1134, 605, -1, -1);

  // 中央右寄りに淡いオリジナル八角紋章の透かし
  ctx.save();
  ctx.translate(930, 345);
  ctx.strokeStyle = 'rgba(22, 58, 84, 0.055)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const ang = (Math.PI / 4) * i - Math.PI / 2;
    const px = Math.cos(ang) * 145;
    const py = Math.sin(ang) * 145;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 96, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // 左上の小紋章＋名称
  ctx.save();
  ctx.translate(106, 122);
  ctx.strokeStyle = '#163A54';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const ang = (Math.PI / 4) * i - Math.PI / 2;
    const px = Math.cos(ang) * 24;
    const py = Math.sin(ang) * 24;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = '#163A54';
  ctx.font = '700 21px "Hiragino Mincho ProN", "Yu Mincho", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('知', 0, 1);
  ctx.restore();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#163A54';
  ctx.font = '700 28px "Hiragino Mincho ProN", "Yu Mincho", serif';
  ctx.fillText('知験 CHIKEN', 146, 120);
  ctx.fillStyle = '#627282';
  ctx.font = '500 16px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
  ctx.fillText('総合知識能力評価・学習アーカイブ', 146, 146);

  // 右上に記録番号と日時
  ctx.textAlign = 'right';
  ctx.fillStyle = '#3E4F60';
  ctx.font = '500 17px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
  ctx.fillText(`発行日時: ${dateStr}`, 1106, 118);
  if (receiptCode) {
    ctx.fillStyle = '#627282';
    ctx.font = '500 16px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
    ctx.fillText(`結果番号: ${receiptCode}`, 1106, 146);
  }

  // 横区切り
  ctx.strokeStyle = '#CFD6DD';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(86, 174);
  ctx.lineTo(1114, 174);
  ctx.stroke();

  // タイトル
  ctx.textAlign = 'left';
  ctx.fillStyle = '#14212E';
  ctx.font = '700 32px "Hiragino Mincho ProN", "Yu Mincho", serif';
  const docTitle = isCert
    ? (passed ? '分野別 専門認定証' : '分野別 認定審査 成績表')
    : isCustom
      ? (passed ? '自作検定 合格通知証' : '自作検定 成績通知書')
      : isExam
        ? (passed ? '模擬検定 合格通知証' : '模擬検定 成績通知書')
        : '知識クイズ 成績記録証';
  ctx.fillText(docTitle, 86, 232);

  // 区分／ジャンル名
  ctx.fillStyle = '#163A54';
  ctx.font = '700 36px "Hiragino Mincho ProN", "Yu Mincho", serif';
  const maxGenre = genreLabel.length > 22 ? genreLabel.slice(0, 22) + '…' : genreLabel;
  ctx.fillText(maxGenre, 86, 286);

  ctx.fillStyle = '#627282';
  ctx.font = '500 19px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
  const subInfo = isCert
    ? `区分: 専門認定試験（毎回シャッフル出題）/ 認定基準: 正答率 ${passRate}% 以上`
    : isCustom
      ? `区分: 自作検定（カスタム設定）/ 合格基準: 正答率 ${passRate}% 以上`
      : isExam
        ? `区分: 模擬検定 / 合格基準: 正答率 ${passRate}% 以上`
        : `出題モード: ${modeLabel}`;
  ctx.fillText(subInfo, 86, 322);

  // メイン得点
  ctx.fillStyle = '#14212E';
  ctx.font = '700 84px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
  ctx.fillText(`${correct} / ${total}`, 86, 422);

  ctx.fillStyle = '#163A54';
  ctx.font = '700 28px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
  ctx.fillText(`正答率 ${accuracy}%`, 86, 464);

  // 右側の朱印スタンプ
  const stampX = 955;
  const stampY = 360;
  const stampColor = (isExam || isCert || isCustom)
    ? (passed ? '#A83228' : '#4E6070')
    : (grade === 'S' || grade === 'A' ? '#A83228' : '#163A54');
  ctx.strokeStyle = stampColor;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(stampX, stampY, 84, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(stampX, stampY, 73, 0, Math.PI * 2);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = stampColor;
  if (isCert) {
    if (excellent) {
      ctx.font = '700 30px "Hiragino Mincho ProN", "Yu Mincho", serif';
      ctx.fillText('特優', stampX, stampY - 4);
      ctx.fillText('認定', stampX, stampY + 34);
    } else if (passed) {
      ctx.font = '700 30px "Hiragino Mincho ProN", "Yu Mincho", serif';
      ctx.fillText('専門', stampX, stampY - 4);
      ctx.fillText('認定', stampX, stampY + 34);
    } else {
      ctx.font = '700 28px "Hiragino Mincho ProN", "Yu Mincho", serif';
      ctx.fillText('再挑戦', stampX, stampY + 10);
    }
  } else if (isExam || isCustom) {
    if (excellent) {
      ctx.font = '700 32px "Hiragino Mincho ProN", "Yu Mincho", serif';
      ctx.fillText('優秀', stampX, stampY - 4);
      ctx.fillText('合格', stampX, stampY + 34);
    } else if (passed) {
      ctx.font = '700 44px "Hiragino Mincho ProN", "Yu Mincho", serif';
      ctx.fillText('合格', stampX, stampY + 14);
    } else {
      ctx.font = '700 30px "Hiragino Mincho ProN", "Yu Mincho", serif';
      ctx.fillText('再挑戦', stampX, stampY + 10);
    }
  } else {
    ctx.font = '700 68px "Hiragino Mincho ProN", "Yu Mincho", serif';
    ctx.fillText(grade, stampX, stampY + 12);
    ctx.font = '700 18px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
    ctx.fillText(gradeLabel, stampX, stampY + 46);
  }

  // 下部スタッツ罫線ボックス
  ctx.textAlign = 'left';
  ctx.strokeStyle = '#CFD6DD';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(86, 492);
  ctx.lineTo(1114, 492);
  ctx.stroke();

  const items = [
    { label: '獲得ポイント', value: `+${earnedKp} KP` },
    { label: '最高連続正解', value: `${bestStreak} 問` },
    { label: '現在の認定称号', value: rankTitle },
  ];
  items.forEach((item, idx) => {
    const x = 86 + idx * 344;
    if (idx > 0) {
      ctx.beginPath();
      ctx.moveTo(x - 24, 508);
      ctx.lineTo(x - 24, 566);
      ctx.stroke();
    }
    ctx.fillStyle = '#627282';
    ctx.font = '500 16px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
    ctx.fillText(item.label, x, 524);
    ctx.fillStyle = '#14212E';
    ctx.font = '700 26px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
    ctx.fillText(item.value, x, 558);
  });

  // 注記（非公的・独自Web認定を明確に表示して信頼性・法令遵守を担保）
  ctx.fillStyle = '#627282';
  ctx.font = '400 13.5px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
  ctx.fillText('※本証はオンライン学習サイト「知験 CHIKEN」による独自記録（全48分野・2,000問超）であり、公的資格とは関係ありません。', 86, 598);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#163A54';
  ctx.font = '600 14px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
  ctx.fillText('#知験 #知験検定', 1114, 598);

  return canvas.toDataURL('image/png');
}
