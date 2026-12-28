/**
 * Sample-accurate Web Audio Engine + Synthesized Blacksmith Foley & Melatonin Audio Cues
 * for Kaela's Forge.
 */

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.bgmGain = null;
    this.sfxGain = null;

    this.bgmBuffers = new Map();
    this.activeBgmKey = "forge";
    this.bgmSource = null;
    this.bgmPlaying = false;
    this.bgmPaused = false;
    this.bgmStartCtxTime = 0;
    this.bgmPausedAt = 0;

    this.offsetMs = 0; // User audio calibration offset in ms
    this.volume = 0.85;
    this.bgmVolume = 0.78;
    this.sfxVolume = 0.9;
    this.noiseBuffer = null;

    // Continuous hold loop nodes (Burn & Dense Ore Vein)
    this.burnNodes = null;
    this.veinNodes = null;
  }

  ensureContext() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = this.bgmVolume;
      this.bgmGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVolume;
      this.sfxGain.connect(this.masterGain);

      this._createNoiseBuffer();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
    return this.ctx;
  }

  setBgmVolume(v01) {
    this.bgmVolume = Math.max(0, Math.min(1, Number(v01) || 0));
    if (this.ctx && this.bgmGain) {
      const t = this.ctx.currentTime;
      this.bgmGain.gain.cancelScheduledValues(t);
      this.bgmGain.gain.setTargetAtTime(this.bgmVolume, t, 0.02);
    }
  }

  setSfxVolume(v01) {
    this.sfxVolume = Math.max(0, Math.min(1, Number(v01) || 0));
    if (this.ctx && this.sfxGain) {
      const t = this.ctx.currentTime;
      this.sfxGain.gain.cancelScheduledValues(t);
      this.sfxGain.gain.setTargetAtTime(this.sfxVolume, t, 0.02);
    }
  }

  _createNoiseBuffer() {
    const sr = this.ctx.sampleRate;
    const len = sr * 2.0;
    const buf = this.ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
  }

  async loadBGM(url = "assets/audio/bgm.mp3", key = "forge") {
    if (this.bgmBuffers.has(key)) return this.bgmBuffers.get(key);
    const resp = await fetch(url);
    if (!resp.ok) throw new Error(`Failed to fetch BGM (${key}): ${resp.status}`);
    const arrayBuf = await resp.arrayBuffer();
    const ctx = this.ensureContext();
    const decoded = await ctx.decodeAudioData(arrayBuf);
    this.bgmBuffers.set(key, decoded);
    return decoded;
  }

  get bgmBuffer() {
    return this.bgmBuffers.get(this.activeBgmKey) || null;
  }

  get bgmDuration() {
    const buf = this.bgmBuffer;
    return buf ? buf.duration : 180.0;
  }

  startBGM(fromSec = 0, key = "forge") {
    const ctx = this.ensureContext();
    this.stopBGM();
    this.activeBgmKey = key;
    const buf = this.bgmBuffers.get(key);
    if (!buf) return;

    this.bgmGain.gain.cancelScheduledValues(ctx.currentTime);
    this.bgmGain.gain.setValueAtTime(this.bgmVolume, ctx.currentTime);

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(this.bgmGain);
    const startWhen = ctx.currentTime + 0.04;
    src.start(startWhen, Math.max(0, fromSec));

    this.bgmSource = src;
    this.bgmStartCtxTime = startWhen - fromSec;
    this.bgmPlaying = true;
    this.bgmPaused = false;
    this.bgmPausedAt = fromSec;
  }

  fadeOutBGM(durationSec = 1.6) {
    if (!this.ctx || !this.bgmGain) return;
    const t = this.ctx.currentTime;
    this.bgmGain.gain.cancelScheduledValues(t);
    this.bgmGain.gain.setValueAtTime(Math.max(0.001, this.bgmGain.gain.value), t);
    this.bgmGain.gain.exponentialRampToValueAtTime(0.0008, t + Math.max(0.1, durationSec));
  }

  pauseBGM() {
    if (!this.bgmPlaying || this.bgmPaused) return;
    this.bgmPausedAt = this.getSongTimeRaw();
    if (this.bgmSource) {
      try { this.bgmSource.stop(); } catch (_) {}
      this.bgmSource.disconnect();
      this.bgmSource = null;
    }
    this.stopBurnLoop();
    this.stopVeinLoop();
    this.bgmPaused = true;
    this.bgmPlaying = false;
  }

  resumeBGM() {
    if (!this.bgmPaused) return;
    this.startBGM(this.bgmPausedAt, this.activeBgmKey);
  }

  stopBGM() {
    if (this.bgmSource) {
      try { this.bgmSource.stop(); } catch (_) {}
      try { this.bgmSource.disconnect(); } catch (_) {}
      this.bgmSource = null;
    }
    this.stopBurnLoop();
    this.stopVeinLoop();
    this.bgmPlaying = false;
    this.bgmPaused = false;
    this.bgmPausedAt = 0;
  }

  getSongTimeRaw() {
    if (!this.ctx) return 0;
    if (this.bgmPaused) return this.bgmPausedAt;
    if (!this.bgmPlaying) return 0;
    return this.ctx.currentTime - this.bgmStartCtxTime;
  }

  getSongTime() {
    return this.getSongTimeRaw() + this.offsetMs / 1000;
  }

  // ==================== MELATONIN AUDIO CUES ====================

  playCue(type, step = 0) {
    const ctx = this.ensureContext();
    const t = ctx.currentTime;

    if (type === "hammer") {
      // Crisp wooden/metallic warm anticipation tick (steps up in pitch on step 1!)
      const freq = step === 0 ? 520 : 698;
      this._tone(t, freq, freq * 0.96, 0.065, "triangle", 0.14);
      this._tone(t, freq * 2.1, freq * 2.0, 0.035, "sine", 0.06);
    } else if (type === "bellows") {
      // Soft airy intake whoosh cue
      this._filteredNoise(t, 0.22, "bandpass", 520, 1100, 1.8, 0.16);
      this._tone(t, 330, 440, 0.12, "sine", 0.08);
    } else if (type === "burn_start") {
      // Warm cozy furnace glow chime signaling "HOLD NOW!"
      this._tone(t, 440, 554.37, 0.14, "triangle", 0.14);
      this._tone(t + 0.05, 659.25, 659.25, 0.16, "sine", 0.11);
    } else if (type === "burn_ding") {
      // Bright white-hot release DING cue!
      this._tone(t, 1318.5, 1318.5, 0.24, "sine", 0.18);
      this._tone(t, 2637.0, 2637.0, 0.14, "sine", 0.09);
    } else if (type === "flip") {
      // Distinct crisp bright metallic double-click glint ("get ready to FLIP!")
      this._tone(t, 987.77, 1174.66, 0.08, "triangle", 0.15);
      this._tone(t + 0.055, 1479.98, 1567.98, 0.09, "sine", 0.14);
    } else if (type === "quench") {
      // Shimmering water-drop chime cue
      const freq = step === 0 ? 587.33 : 880;
      this._tone(t, freq, freq * 1.18, 0.13, "sine", 0.15);
      this._tone(t, freq * 2, freq * 2.1, 0.08, "sine", 0.07);
    } else if (type === "mine_tick") {
      // Bouncy marimba-woodblock mining anticipation cue!
      const freq = step === 0 ? 587.33 : 783.99;
      this._tone(t, freq, freq * 0.98, 0.06, "triangle", 0.14);
      this._tone(t, freq * 2.0, freq * 1.98, 0.03, "sine", 0.06);
    } else if (type === "torch_cue") {
      // Crisp flint-and-steel spark chime signaling "Place Torch!"
      const freq = step === 0 ? 698.46 : 1046.5;
      this._filteredNoise(t, 0.07, "highpass", 2800, 4800, 1.4, 0.14);
      this._tone(t, freq, freq * 1.12, 0.11, "sine", 0.13);
    } else if (type === "vein_start") {
      // Crystalline ore shimmer cue signaling "HOLD ON DENSE VEIN!"
      this._tone(t, 523.25, 659.25, 0.12, "triangle", 0.14);
      this._tone(t + 0.045, 783.99, 987.77, 0.14, "sine", 0.12);
    } else if (type === "vein_ding") {
      // Bright diamond-crystal release DING!
      this._tone(t, 1567.98, 1567.98, 0.22, "sine", 0.18);
      this._tone(t, 2349.32, 2349.32, 0.14, "sine", 0.10);
    }
  }

  // ==================== BLACKSMITH FOLEY HIT SFX ====================

  playHammerClank(quality = "perfect") {
    const ctx = this.ensureContext();
    const t = ctx.currentTime;
    if (quality === "miss") {
      // Dull muted iron bonk!
      this._tone(t, 175, 92, 0.14, "triangle", 0.34);
      this._tone(t, 265, 140, 0.09, "sawtooth", 0.12);
      this._filteredNoise(t, 0.07, "lowpass", 650, 300, 1.0, 0.22);
      return;
    }
    const bright = quality === "perfect" ? 1.0 : 0.72;
    const pitchJitter = 0.985 + Math.random() * 0.03;
    // Iconic resonant steel anvil RING! (inharmonic metallic bell cluster)
    const freqs = [1046.5, 1662, 2489, 3420];
    const gains = [0.22 * bright, 0.18 * bright, 0.12 * bright, 0.07 * bright];
    const durs = [0.42, 0.32, 0.22, 0.14];
    for (let i = 0; i < freqs.length; i++) {
      this._tone(t, freqs[i] * pitchJitter, freqs[i] * pitchJitter * 0.996, durs[i], "sine", gains[i]);
    }
    // Punchy hammer-on-steel impact transient
    this._tone(t, 310, 120, 0.065, "triangle", 0.28);
    this._filteredNoise(t, 0.045, "highpass", 2200, 3400, 1.2, 0.22 * bright);
  }

  playBellowsPump(quality = "perfect") {
    const ctx = this.ensureContext();
    const t = ctx.currentTime;
    if (quality === "miss") {
      this._tone(t, 280, 190, 0.14, "sawtooth", 0.12);
      return;
    }
    // Juicy leather push + roaring furnace flare!
    this._filteredNoise(t, 0.36, "bandpass", 320, 1450, 1.2, 0.36);
    this._filteredNoise(t + 0.04, 0.32, "lowpass", 420, 180, 0.9, 0.28);
    this._tone(t, 120, 185, 0.18, "triangle", 0.14);
  }

  startBurnLoop() {
    const ctx = this.ensureContext();
    this.stopBurnLoop();
    if (!this.noiseBuffer) return;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 340;
    filter.Q.value = 1.4;

    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.value = 146.83;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.22, ctx.currentTime + 0.12);

    src.connect(filter);
    filter.connect(gain);
    osc.connect(gain);
    gain.connect(this.sfxGain);

    src.start();
    osc.start();
    this.burnNodes = { src, osc, filter, gain };
  }

  updateBurnPitch(progress01) {
    if (!this.burnNodes || !this.ctx) return;
    const t = this.ctx.currentTime;
    const p = Math.max(0, Math.min(1.2, progress01));
    this.burnNodes.filter.frequency.setTargetAtTime(320 + p * 1200, t, 0.04);
    this.burnNodes.osc.frequency.setTargetAtTime(146.83 + p * 220, t, 0.04);
  }

  stopBurnLoop() {
    if (!this.burnNodes) return;
    const { src, osc, gain } = this.burnNodes;
    try {
      const t = this.ctx.currentTime;
      gain.gain.cancelScheduledValues(t);
      gain.gain.setTargetAtTime(0.0001, t, 0.03);
      src.stop(t + 0.1);
      osc.stop(t + 0.1);
    } catch (_) {}
    this.burnNodes = null;
  }

  playBurnRelease(quality = "perfect") {
    this.stopBurnLoop();
    const ctx = this.ensureContext();
    const t = ctx.currentTime;
    if (quality === "miss") {
      // Sooty overheated/early fizzle
      this._filteredNoise(t, 0.24, "lowpass", 900, 260, 1.0, 0.25);
      this._tone(t, 210, 130, 0.18, "sawtooth", 0.14);
      return;
    }
    // Crisp glowing sword pull-out chime + metallic shimmer!
    this._tone(t, 880, 1318.5, 0.16, "triangle", 0.22);
    this._tone(t + 0.04, 1760, 1760, 0.24, "sine", 0.16);
    this._filteredNoise(t, 0.14, "highpass", 1800, 3200, 1.2, 0.14);
  }

  playTongsFlip(quality = "perfect") {
    const ctx = this.ensureContext();
    const t = ctx.currentTime;
    if (quality === "miss") {
      // Clumsy clatter
      this._tone(t, 340, 210, 0.12, "square", 0.12);
      this._tone(t + 0.06, 260, 160, 0.12, "triangle", 0.14);
      return;
    }
    // Stylish upward metallic SHING-SPIN + crisp catch snap!
    this._tone(t, 784, 1568, 0.12, "triangle", 0.2);
    this._tone(t + 0.05, 1175, 2349, 0.14, "sine", 0.16);
    this._tone(t + 0.14, 1480, 1420, 0.09, "sine", 0.18); // crisp catch!
    this._filteredNoise(t, 0.09, "bandpass", 3200, 5200, 2.0, 0.12);
  }

  playQuenchPlunge(quality = "perfect") {
    const ctx = this.ensureContext();
    const t = ctx.currentTime;
    if (quality === "miss") {
      // Wet awkward splash
      this._filteredNoise(t, 0.22, "bandpass", 600, 1800, 1.5, 0.26);
      this._tone(t, 240, 130, 0.16, "sine", 0.18);
      return;
    }
    // Plunge KER-PLOOSH + lush billowing TSSSSSS steam hiss + shimmering temper chord!
    this._tone(t, 280, 95, 0.15, "sine", 0.28);
    this._filteredNoise(t, 0.85, "bandpass", 2800, 1100, 0.8, 0.34);
    this._filteredNoise(t + 0.05, 0.65, "highpass", 3500, 2400, 0.7, 0.22);
    // Gleaming tempered steel chord!
    this._tone(t + 0.16, 587.33, 587.33, 0.45, "sine", 0.14);
    this._tone(t + 0.22, 880.0, 880.0, 0.45, "sine", 0.14);
    this._tone(t + 0.28, 1174.66, 1174.66, 0.55, "sine", 0.16);
  }

  playFootstep() {
    const ctx = this.ensureContext();
    const t = ctx.currentTime;
    const f = 135 + Math.random() * 25;
    this._tone(t, f, f * 0.65, 0.045, "triangle", 0.11);
    this._filteredNoise(t, 0.03, "lowpass", 600, 300, 1.0, 0.07);
  }

  playUISelect(bright = true) {
    const ctx = this.ensureContext();
    const t = ctx.currentTime;
    this._tone(t, bright ? 660 : 440, bright ? 880 : 392, 0.09, "triangle", 0.14);
  }

  playSwordComplete() {
    const ctx = this.ensureContext();
    const t = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this._tone(t + i * 0.075, n, n, 0.42, "triangle", 0.15);
      this._tone(t + i * 0.075, n * 2, n * 2, 0.28, "sine", 0.07);
    });
  }

  // ==================== CAVE MINING FOLEY SFX ====================

  playPickaxeHit(quality = "perfect", isBreak = false, isOre = false) {
    const ctx = this.ensureContext();
    const t = ctx.currentTime;
    if (quality === "miss") {
      // Clumsy dull rock scrape!
      this._tone(t, 165, 95, 0.12, "sawtooth", 0.16);
      this._filteredNoise(t, 0.09, "lowpass", 520, 220, 1.0, 0.22);
      return;
    }
    const bright = quality === "perfect" ? 1.0 : 0.78;
    const jit = 0.96 + Math.random() * 0.08;
    // Crisp Minecraft-inspired pickaxe-on-stone clink + rocky crunch!
    this._tone(t, 1380 * jit, 920 * jit, 0.065, "triangle", 0.22 * bright);
    this._tone(t, 2680 * jit, 2400 * jit, 0.045, "sine", 0.12 * bright);
    this._filteredNoise(t, 0.06, "bandpass", 1600, 900, 1.2, 0.24 * bright);

    if (isBreak) {
      // Satisfying rock shatter pop!
      this._tone(t + 0.02, 240, 110, 0.11, "triangle", 0.26);
      this._filteredNoise(t + 0.015, 0.16, "bandpass", 1100, 420, 0.9, 0.30);
      if (isOre) {
        // Sparkling Minecraft-style XP / Ore Discovery Chime!
        this._tone(t + 0.05, 880, 1174.66, 0.14, "sine", 0.18);
        this._tone(t + 0.11, 1318.5, 1760, 0.22, "sine", 0.16);
      }
    }
  }

  playTorchPlace(quality = "perfect") {
    const ctx = this.ensureContext();
    const t = ctx.currentTime;
    if (quality === "miss") {
      // Stumble in the dark!
      this._tone(t, 145, 78, 0.16, "triangle", 0.26);
      this._filteredNoise(t, 0.11, "lowpass", 420, 180, 1.0, 0.18);
      return;
    }
    // Wooden sconce slap + cozy firelight whoosh ignition!
    this._tone(t, 320, 180, 0.06, "triangle", 0.24);
    this._filteredNoise(t + 0.02, 0.28, "bandpass", 650, 2100, 1.1, 0.28);
    this._tone(t + 0.04, 587.33, 880, 0.16, "sine", 0.14);
  }

  startVeinLoop() {
    const ctx = this.ensureContext();
    this.stopVeinLoop();
    if (!this.noiseBuffer) return;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 900;
    filter.Q.value = 2.4;

    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.value = 261.63;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + 0.08);

    src.connect(filter);
    filter.connect(gain);
    osc.connect(gain);
    gain.connect(this.sfxGain);

    src.start();
    osc.start();
    this.veinNodes = { src, osc, filter, gain };
  }

  updateVeinPitch(progress01) {
    if (!this.veinNodes || !this.ctx) return;
    const t = this.ctx.currentTime;
    const p = Math.max(0, Math.min(1.2, progress01));
    this.veinNodes.filter.frequency.setTargetAtTime(900 + p * 1900, t, 0.03);
    this.veinNodes.osc.frequency.setTargetAtTime(261.63 + p * 380, t, 0.03);
  }

  stopVeinLoop() {
    if (!this.veinNodes) return;
    const { src, osc, gain } = this.veinNodes;
    try {
      const t = this.ctx.currentTime;
      gain.gain.cancelScheduledValues(t);
      gain.gain.setTargetAtTime(0.0001, t, 0.03);
      src.stop(t + 0.08);
      osc.stop(t + 0.08);
    } catch (_) {}
    this.veinNodes = null;
  }

  playVeinShatter(quality = "perfect") {
    this.stopVeinLoop();
    const ctx = this.ensureContext();
    const t = ctx.currentTime;
    if (quality === "miss") {
      this._tone(t, 190, 110, 0.16, "sawtooth", 0.16);
      this._filteredNoise(t, 0.14, "lowpass", 650, 260, 1.0, 0.22);
      return;
    }
    // Huge crystalline motherlode shatter + sparkling 3-note discovery chord!
    this._filteredNoise(t, 0.24, "bandpass", 1800, 620, 0.8, 0.30);
    this._tone(t, 783.99, 1046.5, 0.16, "triangle", 0.20);
    this._tone(t + 0.055, 1174.66, 1567.98, 0.20, "sine", 0.18);
    this._tone(t + 0.11, 1760.0, 2093.0, 0.28, "sine", 0.16);
  }

  playDoorOpen() {
    const ctx = this.ensureContext();
    const t = ctx.currentTime;
    this._tone(t, 220, 310, 0.16, "triangle", 0.18);
    this._filteredNoise(t + 0.04, 0.18, "bandpass", 520, 960, 1.8, 0.16);
    this._tone(t + 0.14, 523.25, 659.25, 0.16, "sine", 0.12);
  }

  playDoorLocked() {
    const ctx = this.ensureContext();
    const t = ctx.currentTime;
    this._tone(t, 360, 240, 0.06, "square", 0.12);
    this._tone(t + 0.07, 290, 180, 0.08, "square", 0.12);
  }

  // ==================== LOW-LEVEL SYNTH HELPERS ====================

  _tone(start, f0, f1, dur, type = "sine", vol = 0.2) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, start);
    if (f1 !== f0) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), start + dur);
    }
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(vol, start + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  _filteredNoise(start, dur, filterType, f0, f1, Q, vol) {
    if (!this.noiseBuffer) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const flt = ctx.createBiquadFilter();
    flt.type = filterType;
    flt.Q.value = Q;
    flt.frequency.setValueAtTime(f0, start);
    if (f1 !== f0) {
      flt.frequency.exponentialRampToValueAtTime(Math.max(40, f1), start + dur);
    }

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(vol, start + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    src.connect(flt);
    flt.connect(g);
    g.connect(this.sfxGain);
    src.start(start);
    src.stop(start + dur + 0.03);
  }
}
