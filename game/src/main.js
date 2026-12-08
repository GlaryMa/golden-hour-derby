// GOLDEN HOUR DERBY — entry point. Fixed-step loop, meta keys, button
// clicks, and the staged-screenshot mode the tests drive.
import { Game } from './game.js';
import { Input, GAME_KEYS } from './input.js';
import { KEYS, PHASE, START_BUTTON, AGAIN_BUTTON, STEP } from './config.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const game = new Game(canvas);
const input = new Input(canvas);

// Exposed for the automated play test (CDP): live state, nothing secret.
window.SOCCER = { game, version: '1.0.0' };
window.__gameReady = true;

function inButton(mx, my, b) {
  return mx >= b.x - b.w / 2 && mx <= b.x + b.w / 2 && my >= b.y - b.h / 2 && my <= b.y + b.h / 2;
}

// Buttons hovered by the mouse, for the highlight in render.js.
function trackHover() {
  game.hoverButton = null;
  if (game.phase === PHASE.TITLE && inButton(input.mouse.x, input.mouse.y, START_BUTTON)) game.hoverButton = 'start';
  if (game.phase === PHASE.FULLTIME && inButton(input.mouse.x, input.mouse.y, AGAIN_BUTTON)) game.hoverButton = 'again';
}

function handleMetaKeys() {
  if (input.hit(KEYS.mute)) { game.sfx.toggleMute(); input.consume(KEYS.mute); }
  if (input.hit(KEYS.pause) && game.phase === PHASE.PLAY) { game.paused = !game.paused; input.consume(KEYS.pause); }
  if (input.hit(KEYS.back)) { game.toTitle(); input.consume(KEYS.back); }
  const clickedStart = input.mouse.clicked && game.phase === PHASE.TITLE &&
    inButton(input.mouse.x, input.mouse.y, START_BUTTON);
  const clickedAgain = input.mouse.clicked && game.phase === PHASE.FULLTIME &&
    inButton(input.mouse.x, input.mouse.y, AGAIN_BUTTON);
  const pressedStart = input.hit(KEYS.start);
  if ((pressedStart || clickedStart || clickedAgain) &&
      (game.phase === PHASE.TITLE || game.phase === PHASE.FULLTIME)) {
    game.sfx.ensure();
    game.sfx.click();
    game.startRun();
    input.consume(KEYS.start);
    input.consumeClick();
  }
}

// Staged screenshot mode: ?shot=start|match|goal|fulltime
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot && shot !== 'start') {
  stageShot(game, shot);
} else {
  game.toTitle();
  if (shot === 'start') game.frozen = true;
}

let acc = 0;
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.25, (now - last) / 1000);
  last = now;
  handleMetaKeys();
  trackHover();
  if (game.frozen) {
    game.t += STEP;
    draw(game);
    input.endFrame();
    return;
  }
  // Edge-triggered input (a tap of Space, a mouse click) is only cleared
  // once a step has actually consumed it. Clearing it every frame would
  // drop taps on frames where the fixed-step accumulator has not yet
  // reached a whole step.
  let stepped = false;
  if (!game.paused) {
    acc += dt;
    let n = 0;
    while (acc >= STEP && n < 5) {
      game.step(input.frameInput());
      acc -= STEP;
      n++;
      stepped = true;
    }
    if (n === 5) acc = 0;
  }
  draw(game);
  if (stepped || game.paused) input.endFrame();
}
requestAnimationFrame(frame);

window.addEventListener('resize', () => { /* CSS handles scaling */ });
void GAME_KEYS;
