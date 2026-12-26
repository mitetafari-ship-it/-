const config = require('./config.js');

const W = config.viewWidth;
// 结算面板刚弹出时忽略点击，防止连点误触按钮。
const PANEL_GUARD_SECONDS = 0.35;

function panelRect(game) {
  const h = game.revived ? 322 : 380;
  return { x: 32, y: Math.max(70, (game.viewHeight - h) / 2), w: W - 64, h };
}

function buttons(game, safeTop) {
  const list = [{ id: 'mute', x: 14, y: safeTop + 12, w: 38, h: 38 }];
  if (game.state !== 'over') return list;

  const panel = panelRect(game);
  const x = panel.x + 28;
  const w = panel.w - 56;
  let y = panel.y + 208;
  if (!game.revived) {
    const label = config.rewardedAdUnitId ? '看视频复活' : '免费复活一次';
    list.push({ id: 'revive', label, x, y, w, h: 48, color: '#ff8a3d' });
    y += 58;
  }
  list.push({ id: 'restart', label: '再来一局', x, y, w, h: 48, color: '#e2483d' });
  y += 58;
  const label = game.videoPath ? '分享录屏' : '喊朋友来叠';
  list.push({ id: 'share', label, x, y, w, h: 40, color: null });
  return list;
}

function hitButton(game, safeTop, x, y) {
  return buttons(game, safeTop).find(
    (b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h
  );
}

function handleTap(game, safeTop, x, y) {
  const button = hitButton(game, safeTop, x, y);
  if (button && button.id === 'mute') {
    game.sound.toggle();
  } else if (game.state !== 'over') {
    game.tap();
  } else if (button && game.stateTime > PANEL_GUARD_SECONDS) {
    if (button.id === 'revive') game.requestRevive();
    if (button.id === 'restart') game.start();
    if (button.id === 'share') game.share();
  }
}

module.exports = { buttons, panelRect, handleTap };
