// combat.js — hit resolution, projectiles, hit-stop, sparks, damage numbers.
// Juice rules (game-feel): one feedback bundle per impact — hit-stop freezes the
// fighters, trauma shakes only the camera, sparks burst at the contact point.
// Hit-stop is counted in REAL frames and never re-triggers while one is active.

const Combat = {
  projectiles: [],
  particles: [],
  popups: [],
  hitstopFrames: 0,
  hitstopId: 0,
  trauma: 0,
  shakeT: 0,

  reset() {
    this.projectiles = [];
    this.particles = [];
    this.popups = [];
    this.hitstopFrames = 0;
    this.trauma = 0;
  },

  // Freeze the fight for a few frames (only the newest hit-stop owns the freeze).
  triggerHitstop(tier) {
    if (this.hitstopFrames > 0) return; // one per impact; never stack-lock the game
    this.hitstopFrames = CONFIG.hitstopFrames[tier] || 3;
    this.hitstopId++;
  },

  addTrauma(amount) {
    this.trauma = Math.min(1, this.trauma + amount);
  },

  spawnHitSparks(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.8);
      this.particles.push({
        kind: 'spark', x, y,
        vx: Math.cos(angle) * v, vy: Math.sin(angle) * v - 1,
        life: 14 + Math.random() * 10, maxLife: 24, color,
        size: 2 + Math.random() * 4,
      });
    }
    // A bright star flash at the exact contact point.
    this.particles.push({ kind: 'flash', x, y, life: 5, maxLife: 5, color: '#ffffff', size: 26 });
  },

  spawnBlockSparks(x, y) {
    for (let i = 0; i < 6; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.6;
      this.particles.push({
        kind: 'spark', x, y,
        vx: Math.cos(angle) * 3, vy: Math.sin(angle) * 3,
        life: 10, maxLife: 10, color: '#9fd8ff', size: 2,
      });
    }
  },

  spawnDust(x, y, count = 5) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        kind: 'dust', x: x + (Math.random() - 0.5) * 30, y,
        vx: (Math.random() - 0.5) * 2, vy: -Math.random() * 1.2,
        life: 16, maxLife: 16, color: '#8a6f4d', size: 3 + Math.random() * 3,
      });
    }
  },

  // Frost Step trail: cold blue motes that linger where Sera dashed through.
  spawnFrostTrail(x, y, color) {
    for (let i = 0; i < 3; i++) {
      this.particles.push({
        kind: 'dust', x: x + (Math.random() - 0.5) * 24, y: y + (Math.random() - 0.5) * 60,
        vx: (Math.random() - 0.5) * 0.6, vy: -Math.random() * 0.4,
        life: 22, maxLife: 22, color: color || '#7df9ff', size: 2 + Math.random() * 3,
      });
    }
  },

  addPopup(x, y, text, color) {
    this.popups.push({ x, y, text, color, life: 40, maxLife: 40 });
  },

  launchProjectile(owner) {
    const def = owner.def;
    const dir = owner.facing;
    this.projectiles.push({
      owner: owner.player,
      x: owner.x + dir * (owner.width / 2 + 14),
      y: owner.y - owner.height * 0.55,
      vx: dir * MOVES.special.projectileSpeed,
      color: def.specialColor,
      name: def.specialName,
      life: 160,
    });
  },

  // --- per-frame ----------------------------------------------------------
  update(fighters, game) {
    // Hit-stop: fighters freeze, particles and shake keep running in real time.
    if (this.hitstopFrames > 0) {
      this.hitstopFrames--;
      this.updateParticles();
      this.trauma = Math.max(0, this.trauma - 0.04);
      return;
    }
    this.trauma = Math.max(0, this.trauma - 0.03);
    this.shakeT += 0.5;

    // Melee hits: each attack lands once per swing.
    for (const attacker of fighters) {
      const defender = fighters.find((f) => f !== attacker);
      const box = attacker.activeHitbox();
      if (box && !attacker.attackHasHit) {
        const hurt = defender.hurtbox();
        const hitX = box.x + box.w / 2;
        if (this.boxesOverlap(box, hurt)) {
          attacker.attackHasHit = true;
          this.resolveHit(attacker, defender, box.move, box.tier, hitX, box.y + box.h / 2);
        }
      }
      // Special: spawn the wave once, at the end of startup.
      if (attacker.isAttacking && attacker.attack && attacker.attack.name === 'special'
          && attacker.stateFrame === attacker.attack.move.startup && !attacker.attack.projectileLaunched) {
        attacker.attack.projectileLaunched = true;
        this.launchProjectile(attacker);
      }
    }

    // Projectiles travel, die at the walls, and hit the enemy fighter.
    for (const p of this.projectiles) {
      p.x += p.vx;
      p.life--;
      if (Math.random() < 0.5) {
        this.particles.push({
          kind: 'spark', x: p.x - p.vx, y: p.y + (Math.random() - 0.5) * 14,
          vx: -p.vx * 0.2, vy: (Math.random() - 0.5) * 1,
          life: 8, maxLife: 8, color: p.color, size: 2,
        });
      }
      const target = fighters.find((f) => f.player !== p.owner);
      const hurt = target.hurtbox();
      if (p.x > hurt.x && p.x < hurt.x + hurt.w && p.y > hurt.y && p.y < hurt.y + hurt.h) {
        p.life = 0;
        this.resolveHit(
          fighters.find((f) => f.player === p.owner), target,
          MOVES.special, 'special', p.x, p.y,
        );
      }
    }
    this.projectiles = this.projectiles.filter((p) => p.life > 0 && p.x > 20 && p.x < CONFIG.canvasWidth - 20);

    this.updateParticles();
    for (const pop of this.popups) { pop.y -= 0.7; pop.life--; }
    this.popups = this.popups.filter((p) => p.life > 0);
  },

  resolveHit(attacker, defender, move, tier, hitX, hitY) {
    const result = defender.takeHit(move, tier, attacker.x, attacker.def);
    if (result === 'hit') {
      this.triggerHitstop(tier);
      this.addTrauma(CONFIG.trauma[tier] || 0.25);
      const sparkColor = tier === 'special' ? attacker.def.specialColor : '#ffd23f';
      this.spawnHitSparks(hitX, hitY, sparkColor, tier === 'light' ? 8 : tier === 'heavy' ? 14 : 20, tier === 'light' ? 4 : 6);
      const damage = Math.max(1, Math.round(move.damage * attacker.def.damageMul));
      this.addPopup(hitX, hitY - 24, `-${damage}`, tier === 'heavy' ? '#ff5a3c' : '#ffffff');
    } else if (result === 'blocked') {
      this.triggerHitstop('light');
      this.addTrauma(0.12);
      this.spawnBlockSparks(hitX, hitY);
      this.addPopup(hitX, hitY - 24, 'BLOCK', '#9fd8ff');
    }
  },

  boxesOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  },

  updateParticles() {
    for (const p of this.particles) {
      p.x += p.vx || 0;
      p.y += p.vy || 0;
      if (p.vy !== undefined) p.vy += 0.12;
      p.life--;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  },

  // Camera shake offset (visual only — never moves the bodies).
  shakeOffset() {
    const s = this.trauma * this.trauma * 12;
    return {
      x: s * Math.sin(this.shakeT * 1.7),
      y: s * Math.sin(this.shakeT * 2.3),
    };
  },
};
