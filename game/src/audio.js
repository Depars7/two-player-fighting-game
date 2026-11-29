// audio.js — all sound is synthesized in code with WebAudio (audio-design:
// one small SFX bus, varied hits, music ducks under the KO boom). No audio files,
// no network. Starts on the first user gesture; N toggles mute.

const AudioEngine = {
  ctx: null,
  master: null,
  sfxBus: null,
  musicBus: null,
  muted: false,
  musicTimer: null,
  musicStep: 0,

  init() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = 0.9;
      this.sfxBus.connect(this.master);
      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = 0.16;
      this.musicBus.connect(this.master);
    } catch (e) { /* headless / no audio device: game stays silent, never crashes */ }
  },

  resume() {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  },

  // --- primitive voices -------------------------------------------------
  tone(freqStart, freqEnd, duration, type, volume, when = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t + duration);
    g.gain.setValueAtTime(volume, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(g); g.connect(this.sfxBus);
    osc.start(t); osc.stop(t + duration + 0.02);
  },

  noise(duration, filterFreq, volume, when = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + when;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = filterFreq;
    const g = this.ctx.createGain();
    g.gain.value = volume;
    src.connect(filter); filter.connect(g); g.connect(this.sfxBus);
    src.start(t);
  },

  // --- game SFX (each hit varies pitch slightly, so repeats never machine-gun)
  playHit(tier) {
    const jitter = 1 + (Math.random() - 0.5) * 0.12;
    if (tier === 'light') { this.tone(170 * jitter, 70, 0.09, 'sine', 0.7); this.noise(0.06, 900, 0.35); }
    else if (tier === 'heavy') { this.tone(130 * jitter, 45, 0.16, 'sine', 0.9); this.noise(0.12, 600, 0.55); }
    else { this.tone(110 * jitter, 35, 0.25, 'sine', 1.0); this.noise(0.2, 500, 0.7); this.tone(880, 440, 0.18, 'sawtooth', 0.12); }
  },
  playBlock() { this.tone(1250, 900, 0.07, 'square', 0.22); this.tone(1900, 1500, 0.05, 'square', 0.12); },
  playJump() { this.noise(0.14, 1400, 0.18); },
  playDash() { this.noise(0.18, 3200, 0.3); this.tone(700, 1800, 0.14, 'sine', 0.1); },
  playSpecial() { this.tone(300, 900, 0.22, 'sawtooth', 0.16); this.noise(0.25, 2400, 0.3); },
  playRoundBell() { this.tone(660, 660, 0.35, 'triangle', 0.4); this.tone(990, 990, 0.5, 'triangle', 0.35, 0.12); },
  playKO() {
    // Duck the music under the boom, then bring it back (audio-design: duck bus).
    if (this.musicBus) {
      this.musicBus.gain.setTargetAtTime(0.03, this.ctx.currentTime, 0.05);
      this.musicBus.gain.setTargetAtTime(0.16, this.ctx.currentTime + 0.9, 0.4);
    }
    this.tone(90, 28, 0.7, 'sine', 1.0); this.noise(0.5, 300, 0.8);
    this.tone(440, 440, 0.4, 'triangle', 0.25, 0.05);
  },

  // --- tiny adaptive music: a moody bass loop that steps up in the final round
  startMusic() {
    if (!this.ctx || this.musicTimer) return;
    const bassLine = [55, 0, 55, 65.4, 49, 0, 58.3, 73.4]; // A1 C2 G1 Bb1 D2, 8 steps
    this.musicTimer = setInterval(() => {
      if (this.muted || !this.ctx) return;
      const note = bassLine[this.musicStep % bassLine.length];
      this.musicStep++;
      if (note > 0) {
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = note;
        g.gain.setValueAtTime(0.5, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
        osc.connect(g); g.connect(this.musicBus);
        osc.start(t); osc.stop(t + 0.45);
      }
      // Hat tick on off-beats.
      if (this.musicStep % 2 === 0) this.noise(0.03, 6000, 0.05);
    }, 240);
  },
};
