// fighter.js — one fighter's body, state machine, and move execution.
// States: idle, walk, jump, crouch, block, attack, hitstun, blockstun, ko, win.
// Attacks run on frame counts (startup -> active -> recovery) so each move's
// reach and recovery are readable in the code and in play.

class Fighter {
  constructor(player, def, x, facing) {
    this.player = player;           // 'p1' | 'p2'
    this.def = def;                 // one FIGHTERS entry (silhouette, colour, stats)
    this.x = x;
    this.y = CONFIG.groundY;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;           // 1 = faces right, -1 = faces left
    this.width = def.width;
    this.height = def.height;
    this.health = CONFIG.maxHealth;
    this.displayHealth = CONFIG.maxHealth; // trailing white damage bar, eases down
    this.state = 'idle';
    this.stateFrame = 0;            // frames spent in the current state
    this.attack = null;             // { name, move } while attacking
    this.attackHasHit = false;
    this.specialCooldown = 0;
    this.extraCooldown = 0;         // cooldown of the fighter's signature move
    this.dashFrames = 0;            // frames spent in the current dash
    this.onGround = true;
    this.blocking = false;
    this.walkBob = 0;
    this.flashFrames = 0;           // white hit flash
    this.roundsWon = 0;
  }

  get centerX() { return this.x; }
  get topY() { return this.y - this.height; }
  get isAttacking() { return this.state === 'attack'; }
  get isBlocking() { return this.state === 'block'; }
  get isBusy() { return ['attack', 'hitstun', 'blockstun', 'ko', 'dash'].includes(this.state); }

  // --- state changes ----------------------------------------------------
  setState(state) {
    this.state = state;
    this.stateFrame = 0;
    if (state !== 'attack') this.attack = null;
  }

  startAttack(name) {
    const move = MOVES[name];
    if (name === 'special' && this.specialCooldown > 0) return false;
    this.attack = { name, move };
    this.attackHasHit = false;
    this.setState('attack');
    if (name === 'special') {
      this.specialCooldown = move.cooldownFrames;
      AudioEngine.playSpecial();
    }
    return true;
  }

  // The fighter's signature move (Bram: Ember Uppercut, Sera: Frost Step).
  // An uppercut is an attack; a dash is a movement state of its own.
  startExtra() {
    const extra = this.def.extraMove.id;
    if (extra === 'dash') return this.startDash();
    return this.startAttack(extra);
  }

  startDash() {
    if (this.extraCooldown > 0) return false;
    this.extraCooldown = MOVES.dash.cooldownFrames;
    this.dashFrames = 0;
    this.setState('dash');
    AudioEngine.playDash();
    return true;
  }

  takeHit(move, tier, fromX, attackerDef) {
    if (this.state === 'ko') return 'none';
    // A dashing fighter cannot be hit at all — the attack whiffs through her.
    if (this.state === 'dash') return 'none';
    // A block only counts when the attacker is in front of the defender.
    const attackerInFront = (fromX - this.x) * this.facing > 0;
    if (this.isBlocking && attackerInFront) {
      this.health = Math.max(0, this.health - move.chip);
      this.setState('blockstun');
      this.stunFrames = tier === 'heavy' ? 12 : 8;
      this.vx = move.knockback * 0.4 * Math.sign(this.x - fromX);
      AudioEngine.playBlock();
      return 'blocked';
    }
    const damage = Math.max(1, Math.round(move.damage * (attackerDef ? attackerDef.damageMul : 1)));
    this.health = Math.max(0, this.health - damage);
    this.flashFrames = 5;
    this.stunFrames = tier === 'light' ? 12 : tier === 'heavy' ? 18 : 22;
    this.setState('hitstun');
    this.vx = move.knockback * Math.sign(this.x - fromX);
    this.vy = tier === 'heavy' ? -2.5 : 0;
    // A launcher (Bram's Ember Uppercut) throws the victim into the air with a
    // long stun, so a follow-up can be read — the juggle starter of this game.
    if (move.launcher) {
      this.vy = move.launchVy;
      this.stunFrames = move.launchStun;
    }
    if (this.vy !== 0) this.onGround = false;
    AudioEngine.playHit(tier);
    return 'hit';
  }

  knockOut() {
    this.setState('ko');
    this.vx = 6 * -this.facing;
    this.vy = -6;
    this.onGround = false;
  }

  // --- per-frame update --------------------------------------------------
  update(opponent, game) {
    this.stateFrame++;
    if (this.flashFrames > 0) this.flashFrames--;
    if (this.specialCooldown > 0) this.specialCooldown--;
    if (this.extraCooldown > 0) this.extraCooldown--;
    // Trailing damage bar eases toward real health (game-ui-ux: HUD shows change).
    if (this.displayHealth > this.health) this.displayHealth = Math.max(this.health, this.displayHealth - 0.6);

    const axis = InputSystem.moveAxis(this.player);
    const wantBlock = InputSystem.held(this.player, 'block') && this.onGround;

    switch (this.state) {
      case 'idle':
      case 'walk': {
        // Buffered discrete presses fire the moment the fighter is actionable.
        if (InputSystem.consumeBuffered(this.player, 'light')) { this.startAttack('light'); break; }
        if (InputSystem.consumeBuffered(this.player, 'heavy')) { this.startAttack('heavy'); break; }
        if (InputSystem.consumeBuffered(this.player, 'special')) { this.startAttack('special'); break; }
        if (InputSystem.consumeBuffered(this.player, 'extra')) { this.startExtra(); break; }
        if (InputSystem.consumeBuffered(this.player, 'jump') && this.onGround) {
          this.vy = CONFIG.jumpVelocity; this.onGround = false; this.setState('jump');
          AudioEngine.playJump(); break;
        }
        if (wantBlock) { this.setState('block'); this.vx = 0; break; }
        this.vx = axis * this.def.speed;
        if (axis !== 0) { this.setState('walk'); this.walkBob += 0.35; }
        else this.setState('idle');
        break;
      }
      case 'jump': {
        this.vx = axis * this.def.speed * 0.9;
        if (InputSystem.consumeBuffered(this.player, 'light')) { this.startAttack('light'); break; }
        if (InputSystem.consumeBuffered(this.player, 'extra')) { this.startExtra(); break; }
        if (this.onGround) this.setState('idle');
        break;
      }
      case 'dash': {
        // Frost Step: a fast forward burst that cannot be hit and passes through
        // the opponent. Frost trail marks the path (drawn by Combat).
        const move = MOVES.dash;
        this.dashFrames++;
        if (this.dashFrames <= move.startup + move.active) {
          this.vx = this.facing * move.dashSpeed;
          if (this.dashFrames % 2 === 0) Combat.spawnFrostTrail(this.x, this.y - this.height * 0.5, this.def.specialColor);
        } else {
          this.vx = 0;
        }
        if (this.dashFrames >= move.startup + move.active + move.recovery) this.setState('idle');
        break;
      }
      case 'block': {
        this.vx = 0;
        if (!wantBlock) this.setState('idle');
        break;
      }
      case 'attack': {
        const { name, move } = this.attack;
        const total = move.startup + move.active + move.recovery;
        // Lunge forward during a special's startup; heavy steps in slightly.
        if (name === 'special' && this.stateFrame <= move.startup) this.vx = this.facing * 2.2;
        else if (name === 'heavy' && this.stateFrame <= move.startup) this.vx = this.facing * 1.2;
        else this.vx = 0;
        if (this.stateFrame >= total) this.setState('idle');
        break;
      }
      case 'hitstun': {
        // Stun length scales with the move that landed (set by combat.js).
        if (this.stateFrame >= (this.stunFrames || 12)) this.setState('idle');
        break;
      }
      case 'blockstun': {
        if (this.stateFrame >= (this.stunFrames || 8)) this.setState('block');
        break;
      }
      case 'ko': case 'win': {
        this.vx *= 0.9;
        break;
      }
    }

    // Physics: gravity, ground, stage walls, and never walk through the opponent.
    if (!this.onGround) this.vy += CONFIG.gravity;
    this.x += this.vx;
    this.y += this.vy;
    if (this.y >= CONFIG.groundY) { this.y = CONFIG.groundY; this.vy = 0; if (!this.onGround) { this.onGround = true; if (this.state === 'jump') this.setState('idle'); } }
    const halfW = this.width / 2;
    this.x = Math.max(40 + halfW, Math.min(CONFIG.canvasWidth - 40 - halfW, this.x));
    // Face the opponent, always.
    this.facing = opponent.x >= this.x ? 1 : -1;
    // Soft push-apart so the two bodies never overlap — except while a fighter
    // is dashing: the Frost Step passes THROUGH the opponent (the cross-up).
    if (this.state === 'dash' || opponent.state === 'dash') return;
    const overlap = (this.width / 2 + opponent.width / 2) - Math.abs(this.x - opponent.x);
    if (overlap > 0 && this.y === opponent.y) {
      const push = overlap / 2 * Math.sign(this.x - opponent.x || 1);
      this.x += push;
      opponent.x -= push;
    }
  }

  // Attack hitbox while the move is in its active frames (null otherwise).
  activeHitbox() {
    if (!this.isAttacking || !this.attack) return null;
    const { name, move } = this.attack;
    if (this.stateFrame < move.startup || this.stateFrame >= move.startup + move.active) return null;
    const reach = move.range;
    // A launcher (Ember Uppercut) reaches UP to catch a jumping opponent:
    // its hitbox starts above the fighter's head instead of at chest height.
    if (move.launcher) {
      return {
        x: this.facing === 1 ? this.x + this.width / 2 - 6 : this.x - this.width / 2 - reach + 6,
        y: this.y - this.height - 30,
        w: reach,
        h: this.height + 12,
        tier: name,
        move,
      };
    }
    return {
      x: this.facing === 1 ? this.x + this.width / 2 - 6 : this.x - this.width / 2 - reach + 6,
      y: this.y - this.height + 18,
      w: reach,
      h: this.height - 30,
      tier: name,
      move,
    };
  }

  hurtbox() {
    const crouch = this.state === 'block' || this.state === 'crouch';
    const h = crouch ? this.height * 0.82 : this.height;
    return { x: this.x - this.width / 2, y: this.y - h, w: this.width, h };
  }
}
