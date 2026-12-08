// GOLDEN HOUR DERBY — everything drawn on one canvas.
// Sunset pitch, striped grass, two goals with nets, the players, the
// ball, the scoreboard bar, and the title / goal / full-time overlays.
import {
  W, H, PHASE, PITCH, GOAL, GOAL_Y0, GOAL_Y1, PLAYER_R, BALL_R,
  TEAMS, START_BUTTON, AGAIN_BUTTON, CONTROLS, PALETTE, MATCH_SECONDS,
} from './config.js';

const CX = PITCH.x + PITCH.w / 2;
const CY = PITCH.y + PITCH.h / 2;

export function draw(game) {
  const c = game.ctx;
  c.clearRect(0, 0, W, H);
  drawSurround(c);
  drawPitch(c);
  drawGoals(c);
  if (game.phase !== PHASE.TITLE) drawPlayers(c, game);
  drawBall(c, game);
  drawScoreboard(c, game);
  if (game.phase === PHASE.TITLE) drawTitle(c, game);
  if (game.phase === PHASE.PLAY && game.celebrate > 0) drawGoalBanner(c, game);
  if (game.phase === PHASE.FULLTIME) drawFulltime(c, game);
  if (game.phase === PHASE.PLAY && game.paused) drawPaused(c);
}

function drawSurround(c) {
  c.fillStyle = PALETTE.surround;
  c.fillRect(0, 0, W, H);
  // A warm sunset band above the pitch, like floodlights at dusk.
  const g = c.createLinearGradient(0, 0, 0, PITCH.y);
  g.addColorStop(0, '#3a1c2e');
  g.addColorStop(1, PALETTE.surround);
  c.fillStyle = g;
  c.fillRect(0, 0, W, PITCH.y);
  // Faint crowd dots along the top and bottom edges.
  c.fillStyle = 'rgba(255,255,255,0.10)';
  for (let x = 30; x < W; x += 26) {
    c.beginPath(); c.arc(x, 104, 3, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(x + 13, 758, 3, 0, Math.PI * 2); c.fill();
  }
}

function drawPitch(c) {
  // Mowing stripes.
  const stripes = 10;
  for (let i = 0; i < stripes; i++) {
    c.fillStyle = i % 2 === 0 ? PALETTE.grassA : PALETTE.grassB;
    c.fillRect(PITCH.x + (PITCH.w / stripes) * i, PITCH.y, PITCH.w / stripes + 1, PITCH.h);
  }
  c.strokeStyle = PALETTE.line;
  c.lineWidth = 3;
  c.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  // Halfway line and centre circle.
  c.beginPath(); c.moveTo(CX, PITCH.y); c.lineTo(CX, PITCH.y + PITCH.h); c.stroke();
  c.beginPath(); c.arc(CX, CY, 80, 0, Math.PI * 2); c.stroke();
  c.fillStyle = PALETTE.line;
  c.beginPath(); c.arc(CX, CY, 5, 0, Math.PI * 2); c.fill();
  // Penalty boxes and six-yard boxes, both ends.
  c.lineWidth = 2.5;
  c.strokeRect(PITCH.x, CY - 150, 150, 300);
  c.strokeRect(PITCH.x + PITCH.w - 150, CY - 150, 150, 300);
  c.strokeRect(PITCH.x, CY - 90, 60, 180);
  c.strokeRect(PITCH.x + PITCH.w - 60, CY - 90, 60, 180);
  // Penalty spots and corner arcs.
  c.beginPath(); c.arc(PITCH.x + 105, CY, 4, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(PITCH.x + PITCH.w - 105, CY, 4, 0, Math.PI * 2); c.fill();
  for (const [ax, ay, a0] of [
    [PITCH.x, PITCH.y, 0], [PITCH.x + PITCH.w, PITCH.y, Math.PI / 2],
    [PITCH.x + PITCH.w, PITCH.y + PITCH.h, Math.PI], [PITCH.x, PITCH.y + PITCH.h, -Math.PI / 2],
  ]) {
    c.beginPath(); c.arc(ax, ay, 18, a0, a0 + Math.PI / 2); c.stroke();
  }
}

function drawGoals(c) {
  for (const side of ['left', 'right']) {
    const gx = side === 'left' ? PITCH.x - GOAL.depth : PITCH.x + PITCH.w;
    // Net: pale fill with a crosshatch.
    c.fillStyle = 'rgba(255,255,255,0.10)';
    c.fillRect(gx, GOAL_Y0, GOAL.depth, GOAL_Y1 - GOAL_Y0);
    c.strokeStyle = PALETTE.net;
    c.lineWidth = 1;
    for (let y = GOAL_Y0 + 12; y < GOAL_Y1; y += 14) {
      c.beginPath(); c.moveTo(gx, y); c.lineTo(gx + GOAL.depth, y); c.stroke();
    }
    for (let x = gx + 8; x < gx + GOAL.depth; x += 10) {
      c.beginPath(); c.moveTo(x, GOAL_Y0); c.lineTo(x, GOAL_Y1); c.stroke();
    }
    // Posts and crossbar.
    c.strokeStyle = PALETTE.post;
    c.lineWidth = 5;
    c.strokeRect(gx, GOAL_Y0, GOAL.depth, GOAL_Y1 - GOAL_Y0);
    c.fillStyle = '#ffffff';
    c.beginPath(); c.arc(side === 'left' ? PITCH.x : PITCH.x + PITCH.w, GOAL_Y0, 6, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(side === 'left' ? PITCH.x : PITCH.x + PITCH.w, GOAL_Y1, 6, 0, Math.PI * 2); c.fill();
  }
}

function drawPlayers(c, game) {
  const controlled = game.phase === PHASE.PLAY ? game.controlledPlayer() : null;
  for (const p of game.players) {
    const team = TEAMS[p.team];
    // Shadow.
    c.fillStyle = PALETTE.shadow;
    c.beginPath(); c.ellipse(p.x + 3, p.y + 5, PLAYER_R, PLAYER_R * 0.55, 0, 0, Math.PI * 2); c.fill();
    // Body.
    c.fillStyle = team.colour;
    c.beginPath(); c.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2); c.fill();
    c.strokeStyle = team.dark;
    c.lineWidth = 3;
    c.beginPath(); c.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2); c.stroke();
    // Jersey number.
    c.fillStyle = '#ffffff';
    c.font = 'bold 15px Trebuchet MS, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(String(p.num), p.x, p.y + 1);
    if (p.role === 'keeper') {
      c.fillStyle = PALETTE.gold;
      c.font = 'bold 10px Trebuchet MS, sans-serif';
      c.fillText('GK', p.x, p.y - PLAYER_R - 10);
    }
    // The controlled player gets a ring and a bouncing marker.
    if (p === controlled) {
      c.strokeStyle = '#ffffff';
      c.lineWidth = 3;
      c.beginPath(); c.arc(p.x, p.y, PLAYER_R + 6, 0, Math.PI * 2); c.stroke();
      const bob = Math.sin(game.t * 5) * 3;
      c.fillStyle = PALETTE.gold;
      c.beginPath();
      c.moveTo(p.x, p.y - PLAYER_R - 16 + bob);
      c.lineTo(p.x - 8, p.y - PLAYER_R - 28 + bob);
      c.lineTo(p.x + 8, p.y - PLAYER_R - 28 + bob);
      c.closePath(); c.fill();
    }
  }
}

function drawBall(c, game) {
  const b = game.ball;
  c.fillStyle = PALETTE.shadow;
  c.beginPath(); c.ellipse(b.x + 2, b.y + 4, BALL_R, BALL_R * 0.55, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = PALETTE.ball;
  c.beginPath(); c.arc(b.x, b.y, BALL_R, 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(0,0,0,0.35)';
  c.lineWidth = 1.5;
  c.beginPath(); c.arc(b.x, b.y, BALL_R, 0, Math.PI * 2); c.stroke();
  c.fillStyle = PALETTE.ballMark;
  c.beginPath(); c.arc(b.x, b.y, 2.5, 0, Math.PI * 2); c.fill();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + game.t * 2;
    c.beginPath(); c.arc(b.x + Math.cos(a) * 5.5, b.y + Math.sin(a) * 5.5, 1.4, 0, Math.PI * 2); c.fill();
  }
}

function drawScoreboard(c, game) {
  const bar = { x: 330, y: 14, w: 620, h: 74 };
  c.fillStyle = PALETTE.hud;
  roundRect(c, bar.x, bar.y, bar.w, bar.h, 12);
  c.fill();
  c.strokeStyle = PALETTE.hudEdge;
  c.lineWidth = 2;
  roundRect(c, bar.x, bar.y, bar.w, bar.h, 12);
  c.stroke();

  c.textAlign = 'center';
  c.textBaseline = 'middle';
  // Team chips.
  chip(c, bar.x + 92, bar.y + bar.h / 2, 'RED · YOU', TEAMS.red.colour);
  chip(c, bar.x + bar.w - 92, bar.y + bar.h / 2, 'BLUE · CPU', TEAMS.blue.colour);
  // Score in the middle.
  c.fillStyle = PALETTE.cream;
  c.font = 'bold 34px Trebuchet MS, sans-serif';
  c.fillText(game.scoreText(), 640, bar.y + 26);
  // Clock under the score, with the match shape beneath it.
  c.fillStyle = game.clock <= 10 && game.phase === PHASE.PLAY ? '#ff6b6b' : PALETTE.cream;
  c.font = 'bold 22px Trebuchet MS, sans-serif';
  c.fillText(game.clockText(), 640, bar.y + 58);
  c.fillStyle = 'rgba(253,246,227,0.65)';
  c.font = '15px Trebuchet MS, sans-serif';
  c.fillText(`First to ${3} · ${MATCH_SECONDS}s match`, 640, bar.y + bar.h + 16);
  // Mute state, top right.
  c.textAlign = 'right';
  c.fillStyle = 'rgba(253,246,227,0.8)';
  c.font = '15px Trebuchet MS, sans-serif';
  c.fillText(game.sfx.muted ? 'MUTED — press M' : 'SOUND ON — press M', W - 24, 30);
}

function chip(c, x, y, text, colour) {
  c.fillStyle = colour;
  roundRect(c, x - 72, y - 18, 144, 36, 18);
  c.fill();
  c.fillStyle = '#ffffff';
  c.font = 'bold 16px Trebuchet MS, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, x, y + 1);
}

function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function drawGoalBanner(c, game) {
  const team = TEAMS[game.celebrateTeam];
  const pulse = 1 + Math.sin(game.t * 8) * 0.03;
  c.save();
  c.translate(640, 330);
  c.scale(pulse, pulse);
  c.fillStyle = 'rgba(8, 20, 13, 0.72)';
  roundRect(c, -300, -72, 600, 144, 16);
  c.fill();
  c.strokeStyle = team.colour;
  c.lineWidth = 3;
  roundRect(c, -300, -72, 600, 144, 16);
  c.stroke();
  c.fillStyle = team.colour;
  c.font = 'bold 64px Trebuchet MS, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('GOAL!', 0, -12);
  c.fillStyle = PALETTE.cream;
  c.font = 'bold 24px Trebuchet MS, sans-serif';
  c.fillText(`${game.lastGoalText}   ${game.scoreText()}`, 0, 38);
  c.restore();
}

function drawTitle(c, game) {
  c.fillStyle = 'rgba(10, 18, 13, 0.62)';
  c.fillRect(0, 0, W, H);
  // Kickoff formation stays visible behind the panel. The ball is left
  // out: at the centre spot it would sit under the subtitle text.
  drawPlayers(c, game);

  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = PALETTE.gold;
  c.font = 'bold 30px Trebuchet MS, sans-serif';
  c.fillText('3 v 3 · STREET SOCCER AT DUSK', 640, 150);
  const grad = c.createLinearGradient(240, 0, 1040, 0);
  grad.addColorStop(0, PALETTE.sunsetA);
  grad.addColorStop(0.5, '#ffd166');
  grad.addColorStop(1, PALETTE.sunsetB);
  c.fillStyle = grad;
  c.font = 'bold 84px Trebuchet MS, sans-serif';
  c.fillText('GOLDEN HOUR', 640, 232);
  c.fillText('DERBY', 640, 318);
  c.fillStyle = PALETTE.cream;
  c.font = '20px Trebuchet MS, sans-serif';
  c.fillText('You are RED. Chase the ball, shoot at the blue goal,', 640, 392);
  c.fillText('and win the derby before the 90-second clock runs out.', 640, 420);

  // Controls table.
  c.fillStyle = PALETTE.panel;
  roundRect(c, 390, 448, 500, 132, 12);
  c.fill();
  c.textAlign = 'left';
  c.fillStyle = PALETTE.cream;
  c.font = '17px Trebuchet MS, sans-serif';
  CONTROLS.forEach(([k, v], i) => {
    const y = 470 + i * 20;
    c.fillStyle = PALETTE.gold;
    c.fillText(k, 410, y);
    c.fillStyle = PALETTE.cream;
    c.fillText(v, 600, y);
  });

  drawButton(c, START_BUTTON, '▶  KICK OFF', game.hoverButton === 'start');
  c.textAlign = 'center';
  c.fillStyle = 'rgba(253,246,227,0.7)';
  c.font = '15px Trebuchet MS, sans-serif';
  c.fillText('First to 3 goals wins · or the best score at full time', 640, 700);
}

function drawFulltime(c, game) {
  c.fillStyle = 'rgba(10, 18, 13, 0.72)';
  c.fillRect(0, 0, W, H);
  c.fillStyle = PALETTE.panel;
  roundRect(c, 340, 150, 600, 420, 18);
  c.fill();
  c.strokeStyle = PALETTE.hudEdge;
  c.lineWidth = 2;
  roundRect(c, 340, 150, 600, 420, 18);
  c.stroke();

  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = game.result === 'YOU WIN!' ? '#7ee787' : game.result === 'DRAW' ? PALETTE.gold : '#ff7a7a';
  c.font = 'bold 58px Trebuchet MS, sans-serif';
  c.fillText(game.result, 640, 220);
  c.fillStyle = PALETTE.cream;
  c.font = '22px Trebuchet MS, sans-serif';
  c.fillText(game.resultDetail, 640, 272);
  c.font = 'bold 64px Trebuchet MS, sans-serif';
  c.fillText(`RED ${game.score.red}  –  ${game.score.blue} BLUE`, 640, 350);
  c.font = '20px Trebuchet MS, sans-serif';
  c.fillStyle = 'rgba(253,246,227,0.85)';
  c.fillText(`Match time ${Math.floor(game.matchUsed / 60)}:${String(game.matchUsed % 60).padStart(2, '0')}  ·  Shots: you ${game.shots.red}, CPU ${game.shots.blue}`, 640, 420);
  c.fillText('First to 3 goals, or the best score when the clock hits 0:00.', 640, 452);
  drawButton(c, AGAIN_BUTTON, '↻  PLAY AGAIN', game.hoverButton === 'again');
  c.fillStyle = 'rgba(253,246,227,0.7)';
  c.font = '15px Trebuchet MS, sans-serif';
  c.fillText('Press Enter to play again', 640, 700);
}

function drawPaused(c) {
  c.fillStyle = 'rgba(10, 18, 13, 0.6)';
  c.fillRect(0, 0, W, H);
  c.fillStyle = PALETTE.cream;
  c.font = 'bold 56px Trebuchet MS, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('PAUSED', 640, 380);
  c.font = '20px Trebuchet MS, sans-serif';
  c.fillText('Press P to resume', 640, 430);
}

function drawButton(c, b, label, hovered) {
  c.fillStyle = hovered ? '#f2c96b' : PALETTE.gold;
  roundRect(c, b.x - b.w / 2, b.y - b.h / 2, b.w, b.h, 12);
  c.fill();
  c.strokeStyle = 'rgba(0,0,0,0.25)';
  c.lineWidth = 2;
  roundRect(c, b.x - b.w / 2, b.y - b.h / 2, b.w, b.h, 12);
  c.stroke();
  c.fillStyle = '#20242a';
  c.font = 'bold 24px Trebuchet MS, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(label, b.x, b.y + 1);
}
