// input.js — named actions over raw keys, with a per-action press buffer.
// A discrete press that arrives a little before it is legal still fires when the
// fighter becomes actionable (input-systems: buffer in GAME time, consumed once).

const InputSystem = {
  keysDown: new Set(),
  // action -> frame number of the latest press, per player ('p1' / 'p2').
  buffers: { p1: {}, p2: {} },
  frame: 0,
  anyKeyPressed: false,

  init() {
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this.keysDown.add(e.code);
      this.anyKeyPressed = true;
      for (const player of ['p1', 'p2']) {
        const binds = CONTROLS[player];
        for (const action of ['jump', 'light', 'heavy', 'special', 'extra']) {
          if (e.code === binds[action]) this.buffers[player][action] = this.frame;
        }
      }
      // Prevent page scroll on arrows / space while playing.
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => this.keysDown.delete(e.code));
    window.addEventListener('blur', () => { this.keysDown.clear(); });
  },

  // Continuous (held) actions: movement and block.
  held(player, action) {
    return this.keysDown.has(CONTROLS[player][action]);
  },

  moveAxis(player) {
    let axis = 0;
    if (this.held(player, 'left')) axis -= 1;
    if (this.held(player, 'right')) axis += 1;
    return axis;
  },

  // Consume a buffered discrete press if it is still inside the window. One
  // press fires one action; expired presses never fire (no double fire, no
  // firing after a round ends — buffers are cleared on round change).
  consumeBuffered(player, action) {
    const pressedAt = this.buffers[player][action];
    if (pressedAt === undefined) return false;
    if (this.frame - pressedAt > CONFIG.bufferWindowFrames) {
      delete this.buffers[player][action];
      return false;
    }
    delete this.buffers[player][action];
    return true;
  },

  clearBuffers() {
    this.buffers = { p1: {}, p2: {} };
  },
};
