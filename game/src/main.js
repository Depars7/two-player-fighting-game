// main.js — the game loop and match flow: title -> intro -> fight -> round end
// -> next round / match end. Owns the round timer, KO slow-motion, and the
// ?shot= staging used for the entry's screenshots (real renders of this code).
// ?autoplay=1 runs a simple bot for both fighters (used by the playtest).

const Game = {
  canvas: null,
  ctx: null,
  fighters: [],
  phase: 'title',        // title | intro | fight | roundEnd | matchEnd
  roundNumber: 1,
  timerFrames: CONFIG.roundTimeSeconds * 60,
  introFrames: 0,
  roundEndFrames: 0,
  roundWinner: null,
  matchWinner: null,
  roundEndReason: '',
  timeSeconds: 0,
  frame: 0,
  slowmoFrames: 0,
  shot: null,
  autoplay: false,
  aiCooldown: { p1: 0, p2: 0 },

  init() {
    this.canvas = document.getElementById('game');
    this.ctx = this.canvas.getContext('2d');
    InputSystem.init();
    const params = new URLSearchParams(window.location.search);
    this.shot = params.get('shot');
    this.autoplay = params.get('autoplay') === '1';
    this.fighters = [
      new Fighter('p1', FIGHTERS.bram, 440, 1),
      new Fighter('p2', FIGHTERS.sera, 840, -1),
    ];
    if (this.shot) this.stageShot(this.shot);
    else if (this.autoplay) this.startMatch();

    window.addEventListener('keydown', (e) => {
      AudioEngine.resume();
      if (e.code === 'KeyN') AudioEngine.toggleMute();
      if (this.phase === 'title' && (e.code === 'Enter' || e.code === 'Space')) this.startMatch();
      if (this.phase === 'matchEnd' && e.code === 'KeyR') this.resetMatch();
    });
    this.canvas.addEventListener('pointerdown', () => {
      AudioEngine.resume();
      if (this.phase === 'title') this.startMatch();
      else if (this.phase === 'matchEnd') this.resetMatch();
    });
    AudioEngine.startMusic();
    requestAnimationFrame((t) => this.loop(t));
  },

  startMatch() {
    this.roundNumber = 1;
    for (const f of this.fighters) { f.roundsWon = 0; }
    this.startRound();
  },

  resetMatch() {
    for (const f of this.fighters) { f.health = CONFIG.maxHealth; f.displayHealth = CONFIG.maxHealth; }
    this.startMatch();
  },

  startRound() {
    const [p1, p2] = this.fighters;
    p1.x = 440; p2.x = 840;
    p1.y = CONFIG.groundY; p2.y = CONFIG.groundY;
    p1.vx = 0; p2.vx = 0; p1.vy = 0; p2.vy = 0;
    p1.health = CONFIG.maxHealth; p2.health = CONFIG.maxHealth;
    p1.displayHealth = CONFIG.maxHealth; p2.displayHealth = CONFIG.maxHealth;
    p1.setState('idle'); p2.setState('idle');
    p1.facing = 1; p2.facing = -1;
    Combat.reset();
    InputSystem.clearBuffers();
    this.timerFrames = CONFIG.roundTimeSeconds * 60;
    this.phase = 'intro';
    this.introFrames = 0;
    AudioEngine.playRoundBell();
  },

  // --- staged states for screenshots: the same code path, frozen mid-moment
  stageShot(shot) {
    const [p1, p2] = this.fighters;
    this.phase = 'fight';
    // A different timer per shot — four identical "42"s read as one staged frame.
    const shotTimers = { fight: 47, special: 35, block: 28, ko: 19 };
    this.timerFrames = (shotTimers[shot] || 42) * 60;
    if (shot === 'fight') {
      // Cover: Bram's Ember Uppercut is launching Sera into the air — both
      // fighters, health bars, the uppercut's rising arc, spark + damage number.
      // The pair stands left of the sun so neither fighter is backlit by it.
      p1.x = 430; p2.x = 560;
      p1.health = 82; p1.displayHealth = 82;
      p2.health = 64; p2.displayHealth = 71;
      p1.startAttack('uppercut');
      p1.stateFrame = MOVES.uppercut.startup + 1;
      // Sera is airborne from the launcher: above the pier, hitstun, flashing.
      p2.y = CONFIG.groundY - 95;
      p2.onGround = false;
      p2.setState('hitstun'); p2.stunFrames = 40; p2.flashFrames = 5;
      Combat.spawnHitSparks(480, 400, '#ff7a1a', 16, 6);
      Combat.addPopup(520, 380, '-12', '#ffffff');
      Combat.addTrauma(0.55);
    } else if (shot === 'special') {
      // Sera threw her Frost Shard and is Frost-Stepping in behind it: the shard
      // flies mid-stage, Sera dashes with afterimages and a frost trail.
      p1.x = 380; p2.x = 900;
      p1.health = 88; p1.displayHealth = 88;
      p2.health = 76; p2.displayHealth = 76;
      p1.setState('block');
      p2.specialCooldown = 60;
      p2.extraCooldown = 60;
      p2.setState('dash');
      p2.dashFrames = 6;
      p2.facing = -1;
      Combat.projectiles.push({
        owner: 'p2', x: 640, y: 470, vx: -MOVES.special.projectileSpeed,
        color: FIGHTERS.sera.specialColor, name: 'FROST SHARD', life: 120,
      });
      for (let i = 0; i < 6; i++) {
        Combat.particles.push({
          kind: 'spark', x: 640 + i * 14, y: 470 + (i % 2 ? 8 : -8),
          vx: 1, vy: 0, life: 10, maxLife: 10, color: FIGHTERS.sera.specialColor, size: 2,
        });
      }
      // Frost trail behind the dashing Sera.
      for (let i = 0; i < 8; i++) {
        Combat.particles.push({
          kind: 'dust', x: 920 + i * 12, y: 500 + (i % 2 ? 10 : -10),
          vx: 0, vy: 0, life: 20, maxLife: 20, color: '#7df9ff', size: 3,
        });
      }
    } else if (shot === 'block') {
      // Bram's heavy kick meets Sera's guard: shield arc + BLOCK popup.
      p1.x = 400; p2.x = 560;
      p1.health = 90; p1.displayHealth = 90;
      p2.health = 71; p2.displayHealth = 71;
      p1.startAttack('heavy');
      p1.stateFrame = MOVES.heavy.startup + 1;
      p2.setState('blockstun'); p2.stunFrames = 30;
      Combat.spawnBlockSparks(530, 480);
      Combat.addPopup(530, 440, 'BLOCK', '#9fd8ff');
      Combat.addTrauma(0.12);
    } else if (shot === 'ko') {
      // The round has ended: Sera is down, Bram stands victorious, K.O. banner up.
      p1.x = 470; p2.x = 640;
      p1.health = 58; p1.displayHealth = 58;
      p2.health = 0; p2.displayHealth = 0;
      p1.setState('win');
      p2.setState('ko');
      p1.roundsWon = 1;
      this.phase = 'roundEnd';
      this.roundWinner = p1;
      this.roundEndReason = 'ko';
      this.roundEndFrames = 40;
      Combat.spawnHitSparks(640, 520, '#ff7a1a', 20, 6);
      Combat.addTrauma(0.6);
    }
  },

  // --- match flow -----------------------------------------------------------
  endRound(winner, reason) {
    this.phase = 'roundEnd';
    this.roundWinner = winner;
    this.roundEndReason = reason;
    this.roundEndFrames = 0;
    winner.roundsWon++;
    const loser = this.fighters.find((f) => f !== winner);
    if (reason === 'ko') {
      loser.knockOut();
      winner.setState('win');
      this.slowmoFrames = 45;
      AudioEngine.playKO();
      Combat.addTrauma(CONFIG.trauma.ko);
    }
    InputSystem.clearBuffers();
  },

  nextAfterRound() {
    if (this.roundWinner.roundsWon >= CONFIG.roundsToWin) {
      this.phase = 'matchEnd';
      this.matchWinner = this.roundWinner;
    } else {
      this.roundNumber++;
      this.startRound();
    }
  },

  // --- a tiny bot so the game can be playtested hands-free (?autoplay=1) ---
  runBot(fighter, opponent) {
    const key = fighter.player;
    if (this.aiCooldown[key] > 0) { this.aiCooldown[key]--; return; }
    const dist = Math.abs(opponent.x - fighter.x);
    const dirCode = fighter.player === 'p1'
      ? (opponent.x > fighter.x ? 'KeyD' : 'KeyA')
      : (opponent.x > fighter.x ? 'ArrowRight' : 'ArrowLeft');
    // Walk toward the opponent until in range.
    if (dist > 95) {
      InputSystem.keysDown.add(dirCode);
      setTimeout(() => InputSystem.keysDown.delete(dirCode), 120);
    } else {
      const roll = Math.random();
      const action = fighter.player === 'p1'
        ? (roll < 0.4 ? 'KeyF' : roll < 0.62 ? 'KeyG' : roll < 0.78 ? 'KeyH' : roll < 0.92 ? 'KeyJ' : 'KeyW')
        : (roll < 0.4 ? 'Comma' : roll < 0.62 ? 'Period' : roll < 0.78 ? 'Slash' : roll < 0.92 ? 'KeyM' : 'ArrowUp');
      InputSystem.keysDown.add(action);
      setTimeout(() => InputSystem.keysDown.delete(action), 60);
      // Buffered discrete presses go through the same buffer a human uses.
      if (['KeyF', 'KeyG', 'KeyH', 'KeyJ', 'Comma', 'Period', 'Slash', 'KeyM'].includes(action)) {
        const map = { KeyF: 'light', KeyG: 'heavy', KeyH: 'special', KeyJ: 'extra', Comma: 'light', Period: 'heavy', Slash: 'special', KeyM: 'extra' };
        InputSystem.buffers[fighter.player][map[action]] = InputSystem.frame;
      }
      if (action === 'KeyW' || action === 'ArrowUp') InputSystem.buffers[fighter.player].jump = InputSystem.frame;
      this.aiCooldown[key] = 25 + Math.floor(Math.random() * 40);
    }
  },

  // --- main loop --------------------------------------------------------------
  loop(timestamp) {
    requestAnimationFrame((t) => this.loop(t));
    this.frame++;
    InputSystem.frame = this.frame;
    this.timeSeconds = this.frame / 60;

    // Staged screenshot mode: hold the exact staged moment, render only.
    if (this.shot) {
      this.timeSeconds = 1.2; // fixed lantern sway / idle bob for a stable shot
      Render.draw(this.ctx, this);
      return;
    }
    if (this.phase === 'intro') {
      this.introFrames++;
      if (this.introFrames >= 90) this.phase = 'fight';
    } else if (this.phase === 'fight') {
      if (this.slowmoFrames > 0) {
        this.slowmoFrames--;
        // KO slow-motion: update every third frame while the banner is up.
        if (this.frame % 3 !== 0) { Render.draw(this.ctx, this); return; }
      }
      if (this.autoplay) for (const f of this.fighters) this.runBot(f, this.fighters.find((o) => o !== f));
      if (Combat.hitstopFrames <= 0) {
        for (const f of this.fighters) f.update(this.fighters.find((o) => o !== f), this);
        this.timerFrames--;
      }
      Combat.update(this.fighters, this);
      // Round end: KO or timeout.
      const [p1, p2] = this.fighters;
      if (p1.health <= 0) this.endRound(p2, 'ko');
      else if (p2.health <= 0) this.endRound(p1, 'ko');
      else if (this.timerFrames <= 0) this.endRound(p1.health >= p2.health ? p1 : p2, 'timeout');
    } else if (this.phase === 'roundEnd') {
      this.roundEndFrames++;
      // Fighters settle (loser stays down, winner holds the pose).
      for (const f of this.fighters) {
        if (f.state === 'ko' || f.state === 'win') { f.stateFrame++; continue; }
        f.update(this.fighters.find((o) => o !== f), this);
      }
      Combat.updateParticles();
      if (this.roundEndFrames >= 150) this.nextAfterRound();
    }

    Render.draw(this.ctx, this);
  },
};

// Debug hook for the headless playtest: a snapshot of the live match state.
window.__fight = {
  state() {
    return {
      phase: Game.phase,
      round: Game.roundNumber,
      timerSeconds: Math.ceil(Game.timerFrames / 60),
      p1: { x: Math.round(Game.fighters[0].x), hp: Game.fighters[0].health, state: Game.fighters[0].state, roundsWon: Game.fighters[0].roundsWon },
      p2: { x: Math.round(Game.fighters[1].x), hp: Game.fighters[1].health, state: Game.fighters[1].state, roundsWon: Game.fighters[1].roundsWon },
      projectiles: Combat.projectiles.length,
      particles: Combat.particles.length,
    };
  },
};

window.addEventListener('DOMContentLoaded', () => Game.init());
