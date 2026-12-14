class SoundManager {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private getCtx(): AudioContext | null {
    if (!this.enabled) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    volume = 0.16,
    delay = 0,
    freqEnd?: number
  ) {
    const ctx = this.getCtx();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd) {
      osc.frequency.exponentialRampToValueAtTime(freqEnd, now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  move() {
    this.playTone(220, 0.075, 'triangle', 0.18, 0, 140);
  }

  capture() {
    this.playTone(320, 0.09, 'sawtooth', 0.15, 0, 110);
    this.playTone(150, 0.08, 'sine', 0.18, 0.01, 90);
  }

  castle() {
    this.playTone(240, 0.06, 'triangle', 0.16, 0, 160);
    this.playTone(280, 0.07, 'triangle', 0.16, 0.08, 180);
  }

  check() {
    this.playTone(540, 0.14, 'sine', 0.2, 0, 440);
    this.playTone(720, 0.12, 'triangle', 0.12, 0.02, 580);
  }

  promote() {
    this.playTone(440, 0.08, 'sine', 0.14, 0);
    this.playTone(554, 0.08, 'sine', 0.14, 0.07);
    this.playTone(659, 0.14, 'sine', 0.18, 0.14);
  }

  gameStart() {
    this.playTone(330, 0.09, 'sine', 0.14, 0);
    this.playTone(440, 0.14, 'sine', 0.16, 0.09);
  }

  gameEnd() {
    this.playTone(440, 0.12, 'triangle', 0.15, 0);
    this.playTone(392, 0.12, 'triangle', 0.15, 0.11);
    this.playTone(330, 0.25, 'triangle', 0.18, 0.22);
  }

  puzzleCorrect() {
    this.playTone(523.25, 0.09, 'sine', 0.15, 0);
    this.playTone(659.25, 0.15, 'sine', 0.18, 0.08);
  }

  puzzleWrong() {
    this.playTone(200, 0.14, 'sawtooth', 0.12, 0, 140);
  }

  lowTime() {
    this.playTone(880, 0.06, 'sine', 0.1, 0);
  }
}

export const sound = new SoundManager();
