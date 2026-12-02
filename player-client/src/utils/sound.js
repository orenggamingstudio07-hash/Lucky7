class SoundEffects {
  ctx = null;
  noiseBuffer = null;
  bgAudio = null;
  bgRunning = false;

  getContext() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  getNoiseBuffer(ctx) {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = ctx.sampleRate * 0.5;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  syncBgMusic(enabled) {
    if (enabled) {
      this.startBgMusic();
    } else {
      this.stopBgMusic();
    }
  }

  startBgMusic() {
    if (typeof window === 'undefined') return;
    if (!this.bgAudio) {
      const audio = new Audio('/audio/bg-music.mp3');
      audio.loop = true;
      audio.preload = 'metadata';
      audio.volume = 0.25;
      this.bgAudio = audio;
    }
    this.bgRunning = true;
    this.bgAudio.play().catch(() => {
      this.bgRunning = false;
    });
  }

  stopBgMusic() {
    this.bgRunning = false;
    if (this.bgAudio) {
      this.bgAudio.pause();
    }
  }

  playRoll(enabled) {
    if (!enabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const noiseBuf = this.getNoiseBuffer(ctx);

    // Decelerating dice clacks matching the ~1.5s natural roll
    const clackTimes = [0.04, 0.12, 0.21, 0.32, 0.45, 0.61, 0.8, 1.03, 1.29];
    clackTimes.forEach((offset, idx) => {
      const t = now + offset;
      const intensity = Math.max(0.28, 1 - idx * 0.085);

      // Ivory-on-felt click transient
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2200 - idx * 120, t);
      bp.Q.setValueAtTime(2.2, t);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.16 * intensity, t);
      nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.045);

      noise.connect(bp);
      bp.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(t);
      noise.stop(t + 0.05);

      // Subtle wooden tray resonance
      const body = ctx.createOscillator();
      const bGain = ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(380 - idx * 18, t);
      body.frequency.exponentialRampToValueAtTime(140, t + 0.04);
      bGain.gain.setValueAtTime(0.09 * intensity, t);
      bGain.gain.exponentialRampToValueAtTime(0.001, t + 0.045);

      body.connect(bGain);
      bGain.connect(ctx.destination);
      body.start(t);
      body.stop(t + 0.05);
    });

    // Soft final settle thud
    const settleTime = now + 1.42;
    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(125, settleTime);
    thud.frequency.exponentialRampToValueAtTime(58, settleTime + 0.09);
    thudGain.gain.setValueAtTime(0.11, settleTime);
    thudGain.gain.exponentialRampToValueAtTime(0.001, settleTime + 0.095);
    thud.connect(thudGain);
    thudGain.connect(ctx.destination);
    thud.start(settleTime);
    thud.stop(settleTime + 0.1);
  }

  playWin(enabled) {
    if (!enabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    fanfare.forEach((freq, idx) => {
      const t = now + idx * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx >= 3 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.13, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  playLoss(enabled) {
    if (!enabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [293.66, 233.08, 174.61];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.11;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(650, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }
}

export const soundFx = new SoundEffects();
