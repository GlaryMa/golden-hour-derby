// GOLDEN HOUR DERBY — keyboard + mouse input.
// Keys are tracked as held / just-pressed (edge) sets so a tap of
// Space fires one shot even if the key is held down. Mouse positions
// are mapped into the 1280x800 canvas space. The game loop reads a
// plain input object built from this class each frame.
import { W, H } from './config.js';

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.down = new Set();
    this.pressed = new Set();
    this.mouse = { x: -1, y: -1, clicked: false, clickX: -1, clickY: -1 };
    this._onKeyDown = (e) => {
      if (GAME_KEYS.has(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.down.add(e.code);
    };
    this._onKeyUp = (e) => this.down.delete(e.code);
    this._onMouseDown = (e) => {
      const r = this.canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (W / r.width);
      this.mouse.y = (e.clientY - r.top) * (H / r.height);
      this.mouse.clickX = this.mouse.x;
      this.mouse.clickY = this.mouse.y;
      this.mouse.clicked = true;
    };
    this._onMouseMove = (e) => {
      const r = this.canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (W / r.width);
      this.mouse.y = (e.clientY - r.top) * (H / r.height);
    };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mousemove', this._onMouseMove);
  }

  held(code) { return this.down.has(code); }
  hit(code) { return this.pressed.has(code); }

  // Take an edge out of the pressed set the moment it has been acted
  // on, so one tap can never fire twice.
  consume(code) { this.pressed.delete(code); }
  consumeClick() { this.mouse.clicked = false; }

  // The shape Game.step() consumes. Arrow keys and WASD both move.
  frameInput() {
    return {
      up: this.held('ArrowUp') || this.held('KeyW'),
      down: this.held('ArrowDown') || this.held('KeyS'),
      left: this.held('ArrowLeft') || this.held('KeyA'),
      right: this.held('ArrowRight') || this.held('KeyD'),
      shoot: this.hit('Space'),
      click: this.mouse.clicked,
      clickX: this.mouse.clickX,
      clickY: this.mouse.clickY,
    };
  }

  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
  }
}

export const GAME_KEYS = new Set([
  'Enter', 'KeyM', 'KeyP', 'Escape', 'Space',
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'KeyW', 'KeyA', 'KeyS', 'KeyD',
]);
