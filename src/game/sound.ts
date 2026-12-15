class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'square',
    gainPeak = 0.08,
    delay = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public jump() {
    this.playTone(230, 520, 0.11, 'square', 0.06);
  }

  public land() {
    this.playTone(120, 65, 0.06, 'triangle', 0.06);
  }

  public bounce() {
    this.playTone(260, 740, 0.16, 'sine', 0.09);
  }

  public trap() {
    this.playTone(620, 320, 0.08, 'sawtooth', 0.05);
  }

  public crusher() {
    this.playTone(140, 48, 0.14, 'sawtooth', 0.09);
  }

  public gravityFlip() {
    this.playTone(320, 640, 0.14, 'triangle', 0.07);
  }

  public doorDodge() {
    this.playTone(540, 880, 0.09, 'sine', 0.07);
    this.playTone(880, 420, 0.11, 'sine', 0.06, 0.07);
  }

  public death() {
    this.playTone(290, 75, 0.22, 'sawtooth', 0.1);
    this.playTone(190, 52, 0.26, 'square', 0.07, 0.04);
  }

  public clear() {
    this.playTone(523.25, 523.25, 0.09, 'triangle', 0.08, 0);
    this.playTone(659.25, 659.25, 0.09, 'triangle', 0.08, 0.08);
    this.playTone(783.99, 783.99, 0.11, 'triangle', 0.09, 0.16);
    this.playTone(1046.5, 1046.5, 0.22, 'triangle', 0.09, 0.25);
  }
}

export const sound = new SoundEngine();
