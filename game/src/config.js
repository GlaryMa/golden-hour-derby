// GOLDEN HOUR DERBY — every tuning number in one place.
// Canvas is 1280x800. The pitch sits below the scoreboard bar.
export const W = 1280;
export const H = 800;
export const STEP = 1 / 60;

// A 90-second match, first team to 3 goals ends it early.
export const MATCH_SECONDS = 90;
export const WIN_GOALS = 3;
export const GOAL_BANNER_SECONDS = 2.6;

export const PHASE = { TITLE: 'title', PLAY: 'play', FULLTIME: 'fulltime' };

export const KEYS = {
  start: 'Enter',
  mute: 'KeyM',
  pause: 'KeyP',
  back: 'Escape',
  shoot: 'Space',
};

// The pitch rectangle. Goals sit on the left / right edges, centred.
export const PITCH = { x: 70, y: 120, w: 1140, h: 600 };
export const GOAL = { mouth: 190, depth: 34 };
export const GOAL_Y0 = 420 - GOAL.mouth / 2; // 325
export const GOAL_Y1 = 420 + GOAL.mouth / 2; // 515

export const PLAYER_R = 16;
export const BALL_R = 9;
export const FIELD_SPEED = 265;
export const KEEPER_SPEED = 205;
export const KICK_POWER = 640;
export const CLICK_KICK_POWER = 560;
export const SHOOT_RANGE = 34;
export const KICK_COOLDOWN = 0.35;

// Ball drag: velocity keeps exp(-DRAG * dt) of itself each second.
export const BALL_DRAG = 0.9;
export const BALL_STOP = 8;

export const TEAMS = {
  red: {
    name: 'RED', label: 'YOU', colour: '#e5484d', dark: '#a32e32',
    light: '#ff7a7a', attackX: PITCH.x + PITCH.w, defendX: PITCH.x,
  },
  blue: {
    name: 'BLUE', label: 'CPU', colour: '#3e7bfa', dark: '#2450ad',
    light: '#7ea8ff', attackX: PITCH.x, defendX: PITCH.x + PITCH.w,
  },
};

// Kickoff formation: keeper + two outfield players per side.
// Red attacks the right-hand goal, blue attacks the left-hand goal.
export const FORMATION = {
  red: [
    { role: 'keeper', x: 112, y: 420 },
    { role: 'field', x: 430, y: 300 },
    { role: 'field', x: 430, y: 540 },
  ],
  blue: [
    { role: 'keeper', x: 1168, y: 420 },
    { role: 'field', x: 850, y: 300 },
    { role: 'field', x: 850, y: 540 },
  ],
};

export const START_BUTTON = { x: 640, y: 618, w: 380, h: 58 };
export const AGAIN_BUTTON = { x: 640, y: 640, w: 380, h: 58 };

export const CONTROLS = [
  ['WASD / Arrow keys', 'Move your nearest player'],
  ['Space', 'Shoot at the goal'],
  ['Mouse click', 'Kick the ball toward that spot'],
  ['Enter', 'Start / play again'],
  ['P', 'Pause'],
  ['M', 'Mute'],
];

export const PALETTE = {
  surround: '#0c2418',
  grassA: '#2f8f4e',
  grassB: '#2a8146',
  line: 'rgba(255,255,255,0.92)',
  lineSoft: 'rgba(255,255,255,0.55)',
  net: 'rgba(255,255,255,0.75)',
  post: '#f5f5f5',
  ball: '#ffffff',
  ballMark: '#222222',
  hud: 'rgba(8, 26, 16, 0.92)',
  hudEdge: '#e8b64c',
  cream: '#fdf6e3',
  ink: '#20242a',
  gold: '#e8b64c',
  sunsetA: '#ff9a3d',
  sunsetB: '#e5484d',
  panel: 'rgba(10, 22, 15, 0.88)',
  shadow: 'rgba(0,0,0,0.35)',
};
