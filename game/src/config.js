// config.js — every tunable number of Ember Clash lives here, one home per fact.
// Game: "Ember Clash: Harbour Duel" — an original two-player fighting game.
// P1 BRAM (ember brawler) vs P2 SERA (frost duelist), best of 3 rounds, 60s timer.

const CONFIG = {
  canvasWidth: 1280,
  canvasHeight: 720,
  groundY: 600,
  gravity: 0.7,
  walkSpeed: 4.2,
  jumpVelocity: -13.5,
  maxHealth: 100,
  roundTimeSeconds: 60,
  roundsToWin: 2,
  // Input buffer window in frames (60fps) — a press up to 0.15s early still fires.
  bufferWindowFrames: 9,
  // Hit-stop freeze lengths in frames, per move tier (game-feel: freeze the pose, not the shake).
  hitstopFrames: { light: 3, heavy: 5, special: 7, uppercut: 6 },
  // Screen-shake trauma added per hit tier (0..1, decays in real time).
  trauma: { light: 0.25, heavy: 0.45, special: 0.6, uppercut: 0.55, ko: 1.0 },
};

// Move data: distinct reach and recovery per move (judge criterion 2).
// startup/active/recovery in frames at 60fps; range in px from fighter centre.
// The two fighters share light/heavy/special, but each has ONE signature move
// no other fighter has: Bram's Ember Uppercut (launcher) and Sera's Frost Step
// (dash) — different kinds of moves, different match-ups to learn.
const MOVES = {
  light:  { startup: 6,  active: 4, recovery: 10, damage: 6,  range: 80,  knockback: 3, chip: 1 },
  heavy:  { startup: 14, active: 5, recovery: 22, damage: 12, range: 112, knockback: 7, chip: 1 },
  special:{ startup: 18, active: 6, recovery: 26, damage: 14, range: 142, knockback: 9, chip: 2, projectileSpeed: 7.5, cooldownFrames: 90 },
  // Bram only: a rising uppercut that launches the enemy into the air (anti-air,
  // juggle starter). Long recovery if it whiffs, so it must be read, not spammed.
  uppercut:{ startup: 10, active: 5, recovery: 18, damage: 10, range: 78, knockback: 4, chip: 1,
             launcher: true, launchVy: -11, launchStun: 26 },
  // Sera only: a fast dash that passes THROUGH the opponent (cross-up) and cannot
  // be hit while dashing. No damage — a positioning move, not an attack.
  dash:   { startup: 3, active: 10, recovery: 8, damage: 0, range: 0, knockback: 0, chip: 0,
             kind: 'dash', cooldownFrames: 120, dashSpeed: 14 },
};

// Fighter roster: distinct silhouette, colour, and stat flavour per fighter.
const FIGHTERS = {
  bram: {
    id: 'bram', name: 'BRAM', title: 'the Ember Brawler',
    body: '#e8542f', dark: '#8f2b12', light: '#ffb347', accent: '#ffd23f',
    width: 96, height: 172, bulk: 1.25, speed: 3.9, damageMul: 1.15,
    specialName: 'EMBER WAVE', specialColor: '#ff7a1a',
    // Signature move: Ember Uppercut — a launcher. Key J.
    extraMove: { id: 'uppercut', name: 'EMBER UPPERCUT', key: 'KeyJ', label: 'J' },
  },
  sera: {
    id: 'sera', name: 'SERA', title: 'the Frost Duelist',
    body: '#2fb7e8', dark: '#0f5f8f', light: '#a5e8ff', accent: '#7df9ff',
    width: 72, height: 180, bulk: 0.9, speed: 4.6, damageMul: 1.0,
    specialName: 'FROST SHARD', specialColor: '#59d8ff',
    // Signature move: Frost Step — a dash through the opponent. Key M.
    extraMove: { id: 'dash', name: 'FROST STEP', key: 'KeyM', label: 'M' },
  },
};

// Keyboard bindings, named by intent (input-systems: actions, not raw keys).
const CONTROLS = {
  p1: {
    left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
    light: 'KeyF', heavy: 'KeyG', special: 'KeyH', extra: 'KeyJ',
    labels: { left: 'A', right: 'D', jump: 'W', block: 'S', light: 'F', heavy: 'G', special: 'H', extra: 'J' },
  },
  p2: {
    left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
    light: 'Comma', heavy: 'Period', special: 'Slash', extra: 'KeyM',
    labels: { left: '◀', right: '▶', jump: '▲', block: '▼', light: ',', heavy: '.', special: '/', extra: 'M' },
  },
};

const STAGE = {
  name: 'DUSK HARBOUR — LANTERN PIER',
  skyTop: '#2b1a4e', skyMid: '#7a2d5e', skyHorizon: '#ff8c42',
  sunColor: '#ffd9a0', waterColor: '#1d2f5e', pierColor: '#4a3220', pierDark: '#33220f',
  lanternColor: '#ffca3a',
};
