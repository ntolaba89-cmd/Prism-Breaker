const PENTATONIC_RATIOS = [
  1,
  1.125,
  1.25,
  1.5,
  1.667,
  2,
  2.25,
  2.5,
  3,
  3.333,
];

const BASS_ROOTS = [73.42, 73.42, 58.27, 65.41];

const ARP_PATTERNS = [
  [293.66, 349.23, 440.0, 523.25],
  [293.66, 440.0, 523.25, 587.33],
  [233.08, 293.66, 349.23, 440.0],
  [261.63, 329.63, 392.0, 523.25],
];

export interface MusicState {
  playing: boolean;
  combo: number;
  fever: boolean;
  boss: boolean;
  bossPhase2: boolean;
  killCam: boolean;
}

export class ArcadeAudio {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted: boolean;
  private tempMuted = false;
  private musicMuted: boolean;
  private sfxVolume: number;
  private musicVolume: number;
  private lastWallTime = 0;
  private lastBrickTime = 0;

  private stepTimer = 0;
  private stepIndex = 0;

  constructor(options?: {
    muted?: boolean;
    musicMuted?: boolean;
    sfxVolume?: number;
    musicVolume?: number;
  }) {
    this.muted = options?.muted ?? false;
    this.musicMuted = options?.musicMuted ?? false;
    this.sfxVolume = options?.sfxVolume ?? 0.85;
    this.musicVolume = options?.musicVolume ?? 0.72;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.syncGains();
  }

  public setTempMuted(muted: boolean): void {
    this.tempMuted = muted;
    this.syncGains();
  }

  public isMusicMuted(): boolean {
    return this.musicMuted;
  }

  public setMusicMuted(muted: boolean): void {
    this.musicMuted = muted;
    this.syncGains();
  }

  public setVolumes(sfxVolume: number, musicVolume: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, sfxVolume));
    this.musicVolume = Math.max(0, Math.min(1, musicVolume));
    this.syncGains();
  }

  private syncGains(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const effectivelyMuted = this.muted || this.tempMuted;
    if (this.sfxGain) {
      this.sfxGain.gain.setTargetAtTime(
        effectivelyMuted ? 0 : this.sfxVolume,
        t,
        0.02,
      );
    }
    if (this.musicGain) {
      this.musicGain.gain.setTargetAtTime(
        effectivelyMuted || this.musicMuted ? 0 : this.musicVolume,
        t,
        0.03,
      );
    }
  }

  public unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.syncGains();
      return;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    try {
      this.ctx = new AudioCtx();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain.connect(this.ctx.destination);
      this.musicGain.connect(this.ctx.destination);
      this.syncGains();
      this.createNoiseBuffer();
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    } catch {
      this.ctx = null;
    }
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * 0.5);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  private ready(): { ctx: AudioContext; out: GainNode } | null {
    if (
      this.muted ||
      this.sfxVolume <= 0.001 ||
      !this.ctx ||
      !this.sfxGain ||
      this.ctx.state !== 'running'
    ) {
      return null;
    }
    return { ctx: this.ctx, out: this.sfxGain };
  }

  private musicReady(): { ctx: AudioContext; out: GainNode } | null {
    if (
      this.muted ||
      this.musicMuted ||
      this.musicVolume <= 0.001 ||
      !this.ctx ||
      !this.musicGain ||
      this.ctx.state !== 'running'
    ) {
      return null;
    }
    return { ctx: this.ctx, out: this.musicGain };
  }

  public updateMusic(dt: number, state: MusicState): void {
    if (!state.playing || state.killCam) {
      this.stepTimer = 0;
      return;
    }
    const ready = this.musicReady();
    if (!ready) return;
    const { ctx, out } = ready;

    let bpm = 118;
    if (state.boss) bpm = state.bossPhase2 ? 138 : 130;
    else if (state.fever) bpm = 128;
    else if (state.combo >= 8) bpm = 124;

    const stepDur = 60 / bpm / 4;
    this.stepTimer -= dt;
    if (this.stepTimer > 0) return;

    this.stepTimer += stepDur;
    if (this.stepTimer < -stepDur) this.stepTimer = stepDur;

    const step = this.stepIndex % 64;
    const bar = Math.floor(step / 16) % BASS_ROOTS.length;
    const beatInBar = step % 16;
    const t0 = ctx.currentTime;

    if (beatInBar % 2 === 0) {
      const root = BASS_ROOTS[bar] * (state.boss && beatInBar === 14 ? 1.122 : 1);
      const octaveBoost = beatInBar % 4 === 2 ? 2 : 1;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(root * octaveBoost, t0);
      filter.type = 'lowpass';
      const cutoff = state.fever
        ? 980
        : state.bossPhase2
          ? 900
          : state.boss
            ? 700
            : 460 + Math.min(280, state.combo * 24);
      filter.frequency.setValueAtTime(cutoff, t0);
      filter.frequency.exponentialRampToValueAtTime(140, t0 + stepDur * 1.85);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(state.boss ? 0.05 : 0.038, t0 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + stepDur * 1.9);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      osc.start(t0);
      osc.stop(t0 + stepDur * 2.0);
    }

    if (
      beatInBar % 4 === 0 &&
      (state.boss || state.fever || state.combo >= 4)
    ) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(125, t0);
      osc.frequency.exponentialRampToValueAtTime(42, t0 + 0.11);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(
        state.bossPhase2 || state.fever ? 0.11 : 0.075,
        t0 + 0.005,
      );
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.12);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t0);
      osc.stop(t0 + 0.13);
    }

    if (
      this.noiseBuffer &&
      beatInBar % 4 === 2 &&
      (state.boss || state.fever || state.combo >= 6)
    ) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(6200, t0);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(state.fever ? 0.028 : 0.018, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.045);
      src.connect(hp);
      hp.connect(gain);
      gain.connect(out);
      src.start(t0);
      src.stop(t0 + 0.055);
    }

    const playArp =
      state.fever ||
      state.bossPhase2 ||
      (state.boss && beatInBar % 2 === 0) ||
      (state.combo >= 8 && beatInBar % 2 === 0);

    if (playArp) {
      const chord = ARP_PATTERNS[bar];
      const note =
        chord[beatInBar % chord.length] * (state.fever && beatInBar >= 8 ? 2 : 1);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = state.fever ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(note, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(state.fever ? 0.03 : 0.02, t0 + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + stepDur * 1.4);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t0);
      osc.stop(t0 + stepDur * 1.5);
    }

    this.stepIndex++;
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0,
  ): void {
    const ready = this.ready();
    if (!ready) return;
    const { ctx, out } = ready;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freq), t0);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(40, endFreq),
        t0 + duration,
      );
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(out);
    osc.start(t0);
    osc.stop(t0 + duration + 0.015);
  }

  private playNoise(
    duration: number,
    cutoff: number,
    volume: number,
    delay = 0,
  ): void {
    const ready = this.ready();
    if (!ready || !this.noiseBuffer) return;
    const { ctx, out } = ready;
    const t0 = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, t0);
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(80, cutoff * 0.25),
      t0 + duration,
    );
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(t0);
    src.stop(t0 + duration + 0.02);
  }

  public paddleHit(strength = 1): void {
    const s = Math.min(1.45, Math.max(0.7, strength));
    // Tactile low-mid thump + crisp rim click + short resonant transient
    this.playTone(155 * s, 68, 0.105, 'triangle', 0.16);
    this.playTone(460 * s, 210, 0.05, 'sine', 0.065);
    this.playNoise(0.032, 1650 * s, 0.045);
  }

  public dash(): void {
    this.playTone(340, 120, 0.13, 'sawtooth', 0.06);
    this.playNoise(0.11, 2400, 0.055);
  }

  public lightning(): void {
    this.playTone(1240, 260, 0.14, 'sawtooth', 0.05);
    this.playNoise(0.08, 4200, 0.045);
  }

  public wallHit(): void {
    const ready = this.ready();
    if (!ready) return;
    if (ready.ctx.currentTime - this.lastWallTime < 0.045) return;
    this.lastWallTime = ready.ctx.currentTime;
    this.playTone(290, 180, 0.045, 'sine', 0.045);
  }

  public shieldBounce(): void {
    this.playTone(260, 680, 0.18, 'triangle', 0.12);
    this.playTone(520, 1040, 0.14, 'sine', 0.08, 0.03);
  }

  public brickHit(combo: number, destroyed: boolean, isGold = false): void {
    const ready = this.ready();
    if (!ready) return;
    const now = ready.ctx.currentTime;
    if (now - this.lastBrickTime < 0.028) return;
    this.lastBrickTime = now;

    const idx = Math.min(
      PENTATONIC_RATIOS.length - 1,
      Math.max(0, Math.floor((combo - 1) / 2)),
    );
    const base = (isGold ? 440 : 330) * PENTATONIC_RATIOS[idx];

    if (destroyed) {
      // Punchy harmonic smash + crisp shatter noise burst
      this.playTone(base, base * 1.2, 0.1, 'triangle', 0.125);
      this.playTone(base * 1.5, base * 1.52, 0.085, 'sine', 0.055, 0.012);
      this.playTone(base * 0.5, base * 0.25, 0.08, 'sawtooth', 0.045);
      this.playNoise(0.075, isGold ? 3400 : 2500, 0.055);
    } else {
      this.playTone(base * 0.72, base * 0.54, 0.06, 'square', 0.048);
      this.playNoise(0.038, 1500, 0.032);
    }
  }

  public fireballBreak(): void {
    this.playTone(220, 75, 0.12, 'sawtooth', 0.075);
    this.playNoise(0.09, 1900, 0.06);
  }

  public prismSplit(): void {
    this.playTone(523.25, 1046.5, 0.18, 'sine', 0.09, 0);
    this.playTone(659.25, 1318.5, 0.2, 'triangle', 0.08, 0.04);
    this.playTone(783.99, 1567.98, 0.22, 'sine', 0.06, 0.08);
  }

  public feverStart(): void {
    const notes = [293.66, 369.99, 440, 587.33, 739.99, 880];
    notes.forEach((f, i) => {
      this.playTone(f, f * 1.04, 0.18, 'triangle', 0.09, i * 0.04);
    });
    this.playNoise(0.24, 3200, 0.07, 0.06);
  }

  public perkPick(): void {
    this.playTone(392, 587.33, 0.14, 'triangle', 0.1, 0);
    this.playTone(587.33, 880, 0.2, 'sine', 0.09, 0.07);
  }

  public medalUnlock(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      this.playTone(f, f, 0.18, 'triangle', 0.09, i * 0.065);
    });
  }

  public explosion(): void {
    this.playTone(135, 36, 0.28, 'sawtooth', 0.13);
    this.playNoise(0.28, 1200, 0.12);
  }

  public killCamBoom(): void {
    this.playTone(120, 28, 0.72, 'sawtooth', 0.16, 0);
    this.playNoise(0.65, 1100, 0.14, 0);
    this.playTone(180, 40, 0.45, 'triangle', 0.11, 0.28);
  }

  public laser(): void {
    // Dual-layer synth plasma pew with bright transient snap
    this.playTone(1180, 260, 0.09, 'sawtooth', 0.055);
    this.playTone(620, 180, 0.075, 'triangle', 0.038, 0.006);
    this.playNoise(0.03, 3800, 0.025);
  }

  public powerUp(): void {
    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((f, i) => {
      this.playTone(f, f * 1.035, 0.12, 'triangle', 0.095, i * 0.04);
    });
    this.playTone(880, 1318.5, 0.18, 'sine', 0.05, 0.14);
  }

  public hazardPickup(): void {
    this.playTone(300, 140, 0.15, 'sawtooth', 0.095, 0);
    this.playTone(215, 92, 0.22, 'sawtooth', 0.09, 0.08);
    this.playNoise(0.12, 620, 0.045, 0.04);
  }

  public hazardDrop(): void {
    this.playTone(520, 390, 0.075, 'triangle', 0.06, 0);
    this.playTone(390, 290, 0.09, 'triangle', 0.055, 0.075);
  }

  public launch(): void {
    this.playTone(220, 560, 0.12, 'triangle', 0.1);
  }

  public lifeLost(): void {
    this.playTone(260, 120, 0.18, 'sawtooth', 0.09, 0);
    this.playTone(180, 72, 0.28, 'sawtooth', 0.1, 0.11);
    this.playNoise(0.22, 700, 0.07, 0.04);
  }

  public bossWarning(): void {
    this.playTone(180, 260, 0.22, 'sawtooth', 0.06, 0);
    this.playTone(180, 260, 0.22, 'sawtooth', 0.06, 0.28);
    this.bossRoar(0.42);
  }

  public bossRoar(delay = 0): void {
    const ready = this.ready();
    if (!ready) return;
    const { ctx, out } = ready;
    const t0 = ctx.currentTime + delay;

    // Detuned low-frequency brass/monster growl with bandpass sweep
    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    oscA.type = 'sawtooth';
    oscB.type = 'sawtooth';
    sub.type = 'sine';

    oscA.frequency.setValueAtTime(142, t0);
    oscA.frequency.exponentialRampToValueAtTime(176, t0 + 0.16);
    oscA.frequency.exponentialRampToValueAtTime(48, t0 + 0.85);

    oscB.frequency.setValueAtTime(138, t0);
    oscB.frequency.exponentialRampToValueAtTime(169, t0 + 0.16);
    oscB.frequency.exponentialRampToValueAtTime(44, t0 + 0.85);

    sub.frequency.setValueAtTime(72, t0);
    sub.frequency.exponentialRampToValueAtTime(34, t0 + 0.85);

    filter.type = 'lowpass';
    filter.Q.setValueAtTime(5.5, t0);
    filter.frequency.setValueAtTime(260, t0);
    filter.frequency.exponentialRampToValueAtTime(1250, t0 + 0.18);
    filter.frequency.exponentialRampToValueAtTime(190, t0 + 0.85);

    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(0.14, t0 + 0.09);
    gain.gain.exponentialRampToValueAtTime(0.09, t0 + 0.42);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.9);

    oscA.connect(filter);
    oscB.connect(filter);
    sub.connect(filter);
    filter.connect(gain);
    gain.connect(out);

    oscA.start(t0);
    oscB.start(t0);
    sub.start(t0);
    oscA.stop(t0 + 0.92);
    oscB.stop(t0 + 0.92);
    sub.stop(t0 + 0.92);

    // Filtered noise breath layered under the roar
    this.playNoise(0.75, 980, 0.085, delay + 0.03);
  }

  public sfxTest(): void {
    this.unlock();
    this.playTone(440, 660, 0.09, 'triangle', 0.11, 0);
    this.playTone(660, 880, 0.11, 'sine', 0.075, 0.06);
  }

  public bossHit(): void {
    this.playTone(190, 95, 0.075, 'square', 0.06);
    this.playNoise(0.05, 1600, 0.04);
  }

  public bossShieldDeflect(): void {
    this.playTone(620, 460, 0.07, 'sine', 0.06);
  }

  public bossBeamCharge(): void {
    this.playTone(160, 620, 0.35, 'sawtooth', 0.035);
  }

  public bossBeamFire(): void {
    this.playTone(420, 90, 0.3, 'sawtooth', 0.08);
    this.playNoise(0.26, 2000, 0.08);
  }

  public bossDefeated(): void {
    this.playTone(330, 330, 0.14, 'triangle', 0.1, 0.1);
    this.playTone(440, 440, 0.14, 'triangle', 0.1, 0.22);
    this.playTone(554.37, 554.37, 0.16, 'triangle', 0.1, 0.34);
    this.playTone(659.25, 880, 0.35, 'triangle', 0.12, 0.46);
  }

  public stageClear(): void {
    const chord = [392, 493.88, 587.33, 783.99];
    chord.forEach((f, i) => {
      this.playTone(f, f * 1.01, 0.22, 'triangle', 0.09, i * 0.075);
    });
  }

  public uiClick(): void {
    this.playTone(540, 680, 0.04, 'sine', 0.05);
  }
}
