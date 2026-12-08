// GOLDEN HOUR DERBY — the match itself: phases, physics, AI and goals.
// 3v3 on one screen. Red is the player (nearest red outfield player to
// the ball is controlled), blue is the computer. No offside, no throw-ins:
// the ball bounces off every wall except the two goal mouths.
import {
  W, H, STEP, PHASE, PITCH, GOAL, GOAL_Y0, GOAL_Y1,
  PLAYER_R, BALL_R, FIELD_SPEED, KEEPER_SPEED, KICK_POWER,
  CLICK_KICK_POWER, SHOOT_RANGE, KICK_COOLDOWN, BALL_DRAG, BALL_STOP,
  MATCH_SECONDS, WIN_GOALS, GOAL_BANNER_SECONDS, FORMATION, TEAMS,
} from './config.js';
import { Sfx } from './audio.js';

const CX = PITCH.x + PITCH.w / 2;
const CY = PITCH.y + PITCH.h / 2;
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
const GOAL_CENTRE = { red: { x: PITCH.x + PITCH.w, y: CY }, blue: { x: PITCH.x, y: CY } };

function makePlayer(team, spec, num) {
  return {
    team, role: spec.role, num,
    x: spec.x, y: spec.y, vx: 0, vy: 0,
    homeX: spec.x, homeY: spec.y,
  };
}

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sfx = new Sfx();
    this.phase = PHASE.TITLE;
    this.paused = false;
    this.frozen = false;
    this.t = 0;
    this.resetMatch();
  }

  resetMatch() {
    this.players = [
      ...FORMATION.red.map((s, i) => makePlayer('red', s, i + 1)),
      ...FORMATION.blue.map((s, i) => makePlayer('blue', s, i + 1)),
    ];
    this.ball = { x: CX, y: CY, vx: 0, vy: 0 };
    this.score = { red: 0, blue: 0 };
    this.clock = MATCH_SECONDS;
    this.celebrate = 0;
    this.celebrateTeam = null;
    this.lastGoalText = '';
    this.kickCd = { red: 0, blue: 0 };
    this.controlled = null;
    this.shots = { red: 0, blue: 0 };
    this.result = '';
    this.resultDetail = '';
    this.goalFlash = 0;
  }

  startRun() {
    this.resetMatch();
    this.phase = PHASE.PLAY;
    this.paused = false;
    this.frozen = false;
  }

  toTitle() {
    this.resetMatch();
    this.phase = PHASE.TITLE;
    this.paused = false;
  }

  // The red outfield player nearest the ball. The keeper is never handed
  // to the player — both keepers are always computer-controlled. Control
  // is sticky: it only switches when another red outfield player is
  // clearly closer (40px), so the gold arrow does not flicker between
  // two players standing near the ball.
  controlledPlayer() {
    const fields = this.fieldOf('red');
    let nearest = null;
    let nearestD = Infinity;
    for (const p of fields) {
      const d = dist(p.x, p.y, this.ball.x, this.ball.y);
      if (d < nearestD) { nearestD = d; nearest = p; }
    }
    if (!this.controlled || !fields.includes(this.controlled)) {
      this.controlled = nearest;
    } else {
      const currentD = dist(this.controlled.x, this.controlled.y, this.ball.x, this.ball.y);
      if (nearest !== this.controlled && nearestD < currentD - 40) this.controlled = nearest;
    }
    return this.controlled;
  }

  keeperOf(team) {
    return this.players.find((p) => p.team === team && p.role === 'keeper');
  }

  fieldOf(team) {
    return this.players.filter((p) => p.team === team && p.role === 'field');
  }

  // One fixed step of the match. `input` is {up,down,left,right,shoot,
  // shootX, shootY, clickX, clickY, click} — built by the keyboard/mouse
  // layer, or by the autopilot in shots.js.
  step(input = {}) {
    this.t += STEP;
    if (this.phase !== PHASE.PLAY || this.paused) return;
    if (this.celebrate > 0) {
      this.celebrate -= STEP;
      this.goalFlash = Math.max(0, this.goalFlash - STEP);
      if (this.celebrate <= 0) {
        if (this.score.red >= WIN_GOALS || this.score.blue >= WIN_GOALS) this.endMatch();
        else this.kickoff();
      }
      return;
    }
    this.goalFlash = Math.max(0, this.goalFlash - STEP);
    this.kickCd.red = Math.max(0, this.kickCd.red - STEP);
    this.kickCd.blue = Math.max(0, this.kickCd.blue - STEP);
    this.clock = Math.max(0, this.clock - STEP);

    this.moveControlled(input);
    this.moveAi('blue');
    this.moveSupport('red');
    this.moveKeeper('red');
    this.moveKeeper('blue');
    this.moveBall();

    if (this.clock <= 0) this.endMatch();
  }

  moveControlled(input) {
    const p = this.controlledPlayer();
    if (!p) return;
    let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    const len = Math.hypot(mx, my);
    if (len > 0) { mx /= len; my /= len; }
    p.vx = mx * FIELD_SPEED;
    p.vy = my * FIELD_SPEED;
    p.x = clamp(p.x + p.vx * STEP, PITCH.x + PLAYER_R, PITCH.x + PITCH.w - PLAYER_R);
    p.y = clamp(p.y + p.vy * STEP, PITCH.y + PLAYER_R, PITCH.y + PITCH.h - PLAYER_R);

    const dBall = dist(p.x, p.y, this.ball.x, this.ball.y);
    if (dBall < SHOOT_RANGE && this.kickCd.red <= 0) {
      if (input.shoot) {
        this.kick('red', this.aimCorner('red'), KICK_POWER);
      } else if (input.click) {
        this.kick('red', { x: input.clickX, y: input.clickY }, CLICK_KICK_POWER);
      }
    }
  }

  // Aim at the far goal corner from the keeper: the corner the keeper is
  // furthest away from, so a clean shot usually beats them.
  aimCorner(team) {
    const goal = GOAL_CENTRE[team];
    const keeper = this.keeperOf(team === 'red' ? 'blue' : 'red');
    const topFar = Math.abs(keeper.y - (GOAL_Y0 + 14));
    const botFar = Math.abs(keeper.y - (GOAL_Y1 - 14));
    const y = topFar > botFar ? GOAL_Y0 + 14 : GOAL_Y1 - 14;
    return { x: goal.x, y };
  }

  kick(team, target, power) {
    const dx = target.x - this.ball.x;
    const dy = target.y - this.ball.y;
    const len = Math.hypot(dx, dy) || 1;
    this.ball.vx = (dx / len) * power;
    this.ball.vy = (dy / len) * power;
    this.kickCd[team] = KICK_COOLDOWN;
    this.shots[team]++;
    this.sfx.kick();
  }

  // Blue's outfielders: the nearest one hunts the ball, the other holds
  // a supporting spot. Close to the red goal they shoot at the far corner,
  // otherwise they dribble by pushing the ball upfield.
  moveAi(team) {
    const fields = this.fieldOf(team);
    const goal = GOAL_CENTRE[team];
    let hunter = fields[0];
    let bestD = Infinity;
    for (const p of fields) {
      const d = dist(p.x, p.y, this.ball.x, this.ball.y);
      if (d < bestD) { bestD = d; hunter = p; }
    }
    for (const p of fields) {
      let tx;
      let ty;
      if (p === hunter) {
        tx = this.ball.x;
        ty = this.ball.y;
      } else {
        tx = clamp(this.ball.x - (team === 'blue' ? -170 : 170), PITCH.x + 90, PITCH.x + PITCH.w - 90);
        ty = clamp(this.ball.y + (p.num === 2 ? -150 : 150), PITCH.y + 60, PITCH.y + PITCH.h - 60);
      }
      this.steer(p, tx, ty, FIELD_SPEED * (p === hunter ? 1 : 0.85));
      if (p === hunter && dist(p.x, p.y, this.ball.x, this.ball.y) < SHOOT_RANGE + 4) {
        const dGoal = dist(this.ball.x, this.ball.y, goal.x, goal.y);
        if (dGoal < 380) this.kick(team, this.aimCorner(team), KICK_POWER);
      }
    }
  }

  // The red outfield player who is not controlled drops into support.
  moveSupport(team) {
    const controlled = this.controlledPlayer();
    for (const p of this.fieldOf(team)) {
      if (p === controlled) continue;
      const tx = clamp(this.ball.x - 170, PITCH.x + 90, PITCH.x + PITCH.w - 90);
      const ty = clamp(this.ball.y + (p.num === 2 ? -150 : 150), PITCH.y + 60, PITCH.y + PITCH.h - 60);
      this.steer(p, tx, ty, FIELD_SPEED * 0.85);
    }
  }

  // Keepers shuffle along their goal line tracking the ball, and dive
  // out to smother it when it gets close.
  moveKeeper(team) {
    const k = this.keeperOf(team);
    const lineX = team === 'red' ? PITCH.x + 26 : PITCH.x + PITCH.w - 26;
    const dBall = dist(k.x, k.y, this.ball.x, this.ball.y);
    if (dBall < 110) {
      this.steer(k, this.ball.x, this.ball.y, KEEPER_SPEED);
      if (dBall < PLAYER_R + BALL_R + 4) {
        // Smother and clear upfield at a fixed pace.
        const up = team === 'red' ? { x: CX + 260, y: this.ball.y } : { x: CX - 260, y: this.ball.y };
        const dx = up.x - this.ball.x;
        const dy = up.y - this.ball.y;
        const len = Math.hypot(dx, dy) || 1;
        this.ball.vx = (dx / len) * 520;
        this.ball.vy = (dy / len) * 520;
        this.sfx.kick();
      }
    } else {
      const ty = clamp(this.ball.y, GOAL_Y0 + 30, GOAL_Y1 - 30);
      this.steer(k, lineX, ty, KEEPER_SPEED);
    }
  }

  steer(p, tx, ty, speed) {
    const dx = tx - p.x;
    const dy = ty - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 4) { p.vx = 0; p.vy = 0; return; }
    p.vx = (dx / d) * speed;
    p.vy = (dy / d) * speed;
    p.x = clamp(p.x + p.vx * STEP, PITCH.x + PLAYER_R, PITCH.x + PITCH.w - PLAYER_R);
    p.y = clamp(p.y + p.vy * STEP, PITCH.y + PLAYER_R, PITCH.y + PITCH.h - PLAYER_R);
  }

  moveBall() {
    const b = this.ball;
    // Players nudge the ball when they run into it (dribbling).
    for (const p of this.players) {
      const d = dist(p.x, p.y, b.x, b.y);
      const min = PLAYER_R + BALL_R;
      if (d < min && d > 0.01) {
        const nx = (b.x - p.x) / d;
        const ny = (b.y - p.y) / d;
        b.x = p.x + nx * min;
        b.y = p.y + ny * min;
        b.vx += p.vx * 0.55;
        b.vy += p.vy * 0.55;
      }
    }
    const drag = Math.exp(-BALL_DRAG * STEP);
    b.vx *= drag;
    b.vy *= drag;
    if (Math.hypot(b.vx, b.vy) < BALL_STOP) { b.vx = 0; b.vy = 0; }
    b.x += b.vx * STEP;
    b.y += b.vy * STEP;

    // Top and bottom walls always bounce.
    if (b.y - BALL_R < PITCH.y) { b.y = PITCH.y + BALL_R; b.vy = Math.abs(b.vy); this.sfx.bounce(); }
    if (b.y + BALL_R > PITCH.y + PITCH.h) { b.y = PITCH.y + PITCH.h - BALL_R; b.vy = -Math.abs(b.vy); this.sfx.bounce(); }

    // End walls: a goal only inside the mouth, otherwise a bounce.
    const inMouth = b.y > GOAL_Y0 && b.y < GOAL_Y1;
    if (b.x - BALL_R < PITCH.x) {
      if (inMouth) this.goal('blue');
      else { b.x = PITCH.x + BALL_R; b.vx = Math.abs(b.vx); this.sfx.bounce(); }
    }
    if (b.x + BALL_R > PITCH.x + PITCH.w) {
      if (inMouth) this.goal('red');
      else { b.x = PITCH.x + PITCH.w - BALL_R; b.vx = -Math.abs(b.vx); this.sfx.bounce(); }
    }
  }

  goal(team) {
    this.score[team]++;
    this.celebrate = GOAL_BANNER_SECONDS;
    this.celebrateTeam = team;
    this.goalFlash = 0.9;
    this.lastGoalText = team === 'red' ? 'RED SCORES!' : 'BLUE SCORES!';
    // Leave the ball in the net for the celebration frame.
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.sfx.goal();
  }

  kickoff() {
    for (const p of this.players) {
      p.x = p.homeX;
      p.y = p.homeY;
      p.vx = 0;
      p.vy = 0;
    }
    this.ball.x = CX;
    this.ball.y = CY;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.celebrate = 0;
    this.celebrateTeam = null;
  }

  endMatch() {
    this.phase = PHASE.FULLTIME;
    const r = this.score.red;
    const b = this.score.blue;
    const used = Math.round(MATCH_SECONDS - this.clock);
    if (r > b) { this.result = 'YOU WIN!'; this.resultDetail = `Red takes the derby ${r}–${b}.`; }
    else if (r < b) { this.result = 'YOU LOSE'; this.resultDetail = `Blue takes the derby ${b}–${r}.`; }
    else { this.result = 'DRAW'; this.resultDetail = `Honours even at ${r}–${r}.`; }
    this.matchUsed = used;
    this.sfx.fulltime();
  }

  clockText() {
    const s = Math.ceil(this.clock);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  scoreText() {
    return `${this.score.red} – ${this.score.blue}`;
  }
}
