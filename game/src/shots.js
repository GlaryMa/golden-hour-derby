// Deterministic staged screenshots. Each shot plays the real game through
// the same step() the keyboard drives — the autopilot below only builds
// the input object a player would produce — then freezes on the frame
// worth showing. Nothing here draws a fake scene: the goal on the
// scoreboard, the GOAL! banner and the full-time screen are all states
// the game reached by playing itself.
import { PHASE, PITCH, SHOOT_RANGE } from './config.js';

// Drive the red team like a player would: chase the ball with the
// controlled player, dribble upfield, and shoot at the far corner once
// in range. Returns the same input shape Game.step() expects.
function autoInput(game) {
  const p = game.controlledPlayer();
  const b = game.ball;
  const input = { up: false, down: false, left: false, right: false, shoot: false, click: false };
  if (!p) return input;
  const dBall = Math.hypot(p.x - b.x, p.y - b.y);
  const goalX = PITCH.x + PITCH.w;
  const dGoal = Math.hypot(b.x - goalX, b.y - 420);
  let tx;
  let ty;
  if (dBall < SHOOT_RANGE && game.kickCd.red <= 0 && dGoal < 380) {
    input.shoot = true;
    return input;
  }
  if (dBall < 30) {
    // Dribbling: push the ball toward the blue goal.
    tx = goalX;
    ty = 420;
  } else {
    tx = b.x;
    ty = b.y;
  }
  const dx = tx - p.x;
  const dy = ty - p.y;
  if (dx > 8) input.right = true;
  if (dx < -8) input.left = true;
  if (dy > 8) input.down = true;
  if (dy < -8) input.up = true;
  return input;
}

function runSteps(game, maxSteps, done) {
  for (let i = 0; i < maxSteps; i++) {
    game.step(autoInput(game));
    if (done(game)) return i;
  }
  return maxSteps;
}

export function stageShot(game, kind) {
  game.startRun();
  game.phase = PHASE.PLAY;

  if (kind === 'match') {
    // The cover: red has scored, the clock has run, and the ball is back
    // in open play near the middle — pitch, both goals, both teams, ball,
    // scoreboard and clock all in one frame.
    runSteps(game, 60 * 150, (g) =>
      g.score.red >= 1 && g.clock <= 72 && g.celebrate <= 0 &&
      Math.abs(g.ball.x - 640) < 280);
    // A little open play after the kickoff so the frame is alive, not a
    // kickoff still-life — but stop while the ball is still in the
    // middle third, so the whole pitch reads in one frame.
    runSteps(game, 60 * 10, (g) =>
      g.celebrate <= 0 && Math.abs(g.ball.x - 640) < 300);
  }

  if (kind === 'goal') {
    // Freeze the instant a goal lands, while the GOAL! banner is up and
    // the ball is still in the net.
    runSteps(game, 60 * 150, (g) => g.celebrate > 0);
  }

  if (kind === 'fulltime') {
    // Play the whole match out — clock expiry or first to 3 — and freeze
    // on the results screen.
    runSteps(game, 60 * 240, (g) => g.phase === PHASE.FULLTIME);
  }

  game.frozen = true;
}
