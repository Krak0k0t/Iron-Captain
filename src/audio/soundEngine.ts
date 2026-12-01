import { MUSIC_TRACKS, getNextCarouselTrackIndex, type MusicTrackMeta } from './musicTracks';

declare const __AVAILABLE_AUDIO_FILES__: string[] | undefined;

export interface MusicPlayerSnapshot {
  trackIndex: number;
  track: MusicTrackMeta;
  isPlaying: boolean;
  isAvailable: boolean;
  carouselEnabled: boolean;
  muted: boolean;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;

  private audioEl: HTMLAudioElement | null = null;
  private trackIndex = 0;
  private isMusicPlaying = false;
  private carouselEnabled = true;
  private musicListeners = new Set<(snap: MusicPlayerSnapshot) => void>();
  private availableFiles: Set<string>;
  private ambientStarted = false;
  private muted = false;

  // Subdued default music mix (22%) as requested
  private musicVol = 0.22;
  private sfxVol = 0.65;
  private ambientVol = 0.25;
  private lastSliderSfxAt = 0;
  private noiseBuffer: AudioBuffer | null = null;

  constructor() {
    const listed =
      typeof __AVAILABLE_AUDIO_FILES__ !== 'undefined' && Array.isArray(__AVAILABLE_AUDIO_FILES__)
        ? __AVAILABLE_AUDIO_FILES__
        : [];
    this.availableFiles = new Set(listed);
  }

  private getCurrentTrack(): MusicTrackMeta {
    return MUSIC_TRACKS[this.trackIndex] ?? MUSIC_TRACKS[0];
  }

  private isTrackLocallyAvailable(track: MusicTrackMeta): boolean {
    return this.availableFiles.has(track.fileName);
  }

  public getMusicSnapshot(): MusicPlayerSnapshot {
    const track = this.getCurrentTrack();
    return {
      trackIndex: this.trackIndex,
      track,
      isPlaying: this.isMusicPlaying,
      isAvailable: this.isTrackLocallyAvailable(track),
      carouselEnabled: this.carouselEnabled,
      muted: this.muted,
    };
  }

  public subscribeMusic(listener: (snap: MusicPlayerSnapshot) => void): () => void {
    this.musicListeners.add(listener);
    listener(this.getMusicSnapshot());
    return () => {
      this.musicListeners.delete(listener);
    };
  }

  private emitMusicState(): void {
    const snap = this.getMusicSnapshot();
    for (const listener of this.musicListeners) {
      listener(snap);
    }
  }

  private ensureAudioElement(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.audioEl) {
      this.audioEl = new Audio();
      this.audioEl.preload = 'metadata';
      this.audioEl.volume = this.muted ? 0 : this.getEffectiveAudioVolume();
      this.audioEl.addEventListener('ended', () => {
        if (this.carouselEnabled) {
          this.nextTrack(true);
        } else {
          this.isMusicPlaying = false;
          this.emitMusicState();
        }
      });
      this.audioEl.addEventListener('error', () => {
        const el = this.audioEl;
        const track = this.getCurrentTrack();
        if (el && el.getAttribute('data-fallback-tried') !== '1' && !el.src.includes('raw.githubusercontent.com')) {
          el.setAttribute('data-fallback-tried', '1');
          el.src = track.repoUrl;
          el.load();
          void el.play().catch(() => {
            this.isMusicPlaying = false;
            this.emitMusicState();
          });
          return;
        }
        this.isMusicPlaying = false;
        this.emitMusicState();
      });
    }
    return this.audioEl;
  }

  private getEffectiveAudioVolume(): number {
    // Keep external tracks subdued and non-intrusive
    return Math.max(0, Math.min(0.65, this.musicVol * 0.72));
  }

  private loadAndPlayCurrentTrack(forceRemoteCheck = false): void {
    const track = this.getCurrentTrack();
    const localAvailable = this.isTrackLocallyAvailable(track);
    if (!localAvailable && !forceRemoteCheck) {
      this.isMusicPlaying = false;
      this.emitMusicState();
      return;
    }

    const el = this.ensureAudioElement();
    if (!el) return;

    const targetSrc = localAvailable
      ? `/audio/${encodeURIComponent(track.fileName)}`
      : track.repoUrl;
    if (el.getAttribute('data-track-id') !== track.id || forceRemoteCheck) {
      el.setAttribute('data-track-id', track.id);
      el.removeAttribute('data-fallback-tried');
      el.src = targetSrc;
      el.load();
    }
    el.volume = this.muted ? 0 : this.getEffectiveAudioVolume();
    void el
      .play()
      .then(() => {
        this.isMusicPlaying = true;
        this.emitMusicState();
      })
      .catch(() => {
        this.isMusicPlaying = false;
        this.emitMusicState();
      });
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 1;
      this.masterGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVol;
      this.sfxGain.connect(this.masterGain);

      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = this.ambientVol;
      this.ambientGain.connect(this.masterGain);

      // Shared 1-second white noise buffer (zero runtime GC across all SFX)
      const len = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    this.startAmbient();

    // Auto-start subdued carousel music once user interacts (only if tracks exist locally)
    if (!this.isMusicPlaying && this.isTrackLocallyAvailable(this.getCurrentTrack())) {
      this.loadAndPlayCurrentTrack(false);
    }
  }

  public selectTrack(index: number, forcePlay = true): void {
    this.trackIndex = ((index % MUSIC_TRACKS.length) + MUSIC_TRACKS.length) % MUSIC_TRACKS.length;
    if (forcePlay) {
      this.loadAndPlayCurrentTrack(false);
    } else {
      this.emitMusicState();
    }
  }

  public nextTrack(forcePlay = true): void {
    this.trackIndex = getNextCarouselTrackIndex(this.trackIndex, MUSIC_TRACKS.length, 1);
    if (forcePlay) {
      this.loadAndPlayCurrentTrack(false);
    } else {
      this.emitMusicState();
    }
  }

  public prevTrack(forcePlay = true): void {
    this.trackIndex = getNextCarouselTrackIndex(this.trackIndex, MUSIC_TRACKS.length, -1);
    if (forcePlay) {
      this.loadAndPlayCurrentTrack(false);
    } else {
      this.emitMusicState();
    }
  }

  public toggleMusicPlayback(forceRemoteRetry = false): void {
    const el = this.ensureAudioElement();
    if (this.isMusicPlaying && el && !el.paused) {
      el.pause();
      this.isMusicPlaying = false;
      this.emitMusicState();
      return;
    }
    this.loadAndPlayCurrentTrack(forceRemoteRetry);
  }

  public setCarouselEnabled(enabled: boolean): void {
    this.carouselEnabled = enabled;
    this.emitMusicState();
  }

  public setVolumes(music: number, sfx: number, ambient: number): void {
    this.musicVol = Math.max(0, Math.min(1, music));
    this.sfxVol = Math.max(0, Math.min(1, sfx));
    this.ambientVol = Math.max(0, Math.min(1, ambient));
    if (this.audioEl) {
      this.audioEl.volume = this.muted ? 0 : this.getEffectiveAudioVolume();
    }
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.sfxGain) this.sfxGain.gain.setTargetAtTime(this.sfxVol, now, 0.05);
    if (this.ambientGain) this.ambientGain.gain.setTargetAtTime(this.ambientVol, now, 0.08);
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.audioEl) {
      this.audioEl.volume = this.muted ? 0 : this.getEffectiveAudioVolume();
    }
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, this.ctx.currentTime, 0.05);
    }
    this.emitMusicState();
    return this.muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private startAmbient(): void {
    if (this.ambientStarted || !this.ctx || !this.ambientGain) return;
    this.ambientStarted = true;
    const bufferSize = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 2.8;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 260;
    filter.Q.value = 0.7;

    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.14;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 110;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    const amp = this.ctx.createGain();
    amp.gain.value = 0.14;

    noise.connect(filter);
    filter.connect(amp);
    amp.connect(this.ambientGain);
    noise.start();
    lfo.start();
  }

  public playUiClick(soft = false): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = soft ? 'sine' : 'triangle';
    const base = soft ? 520 : 680;
    osc.frequency.setValueAtTime(base * (0.94 + Math.random() * 0.12), now);
    osc.frequency.exponentialRampToValueAtTime(soft ? 320 : 410, now + 0.06);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playSliderRustle(): void {
    const nowMs = performance.now();
    if (nowMs - this.lastSliderSfxAt < 65) return;
    this.lastSliderSfxAt = nowMs;
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280 + Math.random() * 90, now);
    gain.gain.setValueAtTime(0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  public playStartHorn(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    [110, 164.81, 220].forEach((freq) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(520, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.12, now + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.95);
    });
  }

  public playCraneWarningHorn(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    [124, 185].forEach((freq) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq * 1.04, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.92, now + 0.34);
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(480, now);
      filter.Q.value = 1.6;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.095, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.38);
    });
  }

  public playOwlBeakClick(softFirst = false): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const offsets = softFirst ? [0.02] : [0.04, 0.14];
    offsets.forEach((delay, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const f = idx === 0 ? 2250 : 1920;
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(680, t + 0.028);
      gain.gain.setValueAtTime(softFirst ? 0.045 : 0.068, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.032);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.036);
      this.playNoiseBurst(0.022, 3100, softFirst ? 0.035 : 0.055, delay);
    });
  }

  private playNoiseBurst(durationSec: number, filterFreq: number, peakGain: number, delaySec = 0): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime + delaySec;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.playbackRate.value = 0.85 + Math.random() * 0.35;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.value = 1.4;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(peakGain, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
    src.stop(now + durationSec + 0.02);
  }

  public playCraneImpact(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(155, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + 0.44);
    gain.gain.setValueAtTime(0.46, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.48);

    const ring = this.ctx.createOscillator();
    const ringGain = this.ctx.createGain();
    ring.type = 'triangle';
    ring.frequency.setValueAtTime(560, now);
    ring.frequency.exponentialRampToValueAtTime(280, now + 0.36);
    ringGain.gain.setValueAtTime(0.2, now);
    ringGain.gain.exponentialRampToValueAtTime(0.001, now + 0.37);
    ring.connect(ringGain);
    ringGain.connect(this.sfxGain);
    ring.start(now);
    ring.stop(now + 0.39);
    this.playNoiseBurst(0.24, 1400, 0.22, 0.02);
  }

  public playGrapple(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.11);
    osc.frequency.exponentialRampToValueAtTime(260, now + 0.22);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.25);
    this.playNoiseBurst(0.14, 2200, 0.12);
  }

  public playSlam(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(44, now + 0.34);
    gain.gain.setValueAtTime(0.36, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.38);
    this.playNoiseBurst(0.2, 850, 0.18);
  }

  public playJump(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(175 * (0.94 + Math.random() * 0.12), now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.13);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.15);
    this.playNoiseBurst(0.09, 1800, 0.08);
  }

  public playHeavyLand(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(115 * (0.94 + Math.random() * 0.12), now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.13);
    this.playNoiseBurst(0.07, 480, 0.1);
  }

  public playRelaySwitch(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const clack = this.ctx.createOscillator();
    const clackGain = this.ctx.createGain();
    clack.type = 'square';
    clack.frequency.setValueAtTime(320, now);
    clack.frequency.setValueAtTime(640, now + 0.045);
    clackGain.gain.setValueAtTime(0.14, now);
    clackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    clack.connect(clackGain);
    clackGain.connect(this.sfxGain);
    clack.start(now);
    clack.stop(now + 0.13);
    this.playNoiseBurst(0.15, 2100, 0.12, 0.03);
  }

  public playHurt(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.18);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  public playInteractChime(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      gain.gain.setValueAtTime(0.14, now + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.24);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.26);
    });
  }

  public playGauntletSwing(comboStep: number, hit = false): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const pitchBase = 180 + comboStep * 45;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = hit ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(pitchBase * (0.95 + Math.random() * 0.1), now);
    osc.frequency.exponentialRampToValueAtTime(hit ? 65 : 95, now + 0.12);
    gain.gain.setValueAtTime(hit ? 0.24 : 0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.14);
    this.playNoiseBurst(0.08, hit ? 950 : 1900, hit ? 0.16 : 0.08);
  }

  public playDash(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.18);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.2);
    this.playNoiseBurst(0.16, 2400, 0.14);
  }

  public playEnemyTelegraph(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.14);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playPickup(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    [587.33, 880].forEach((f, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.05);
      gain.gain.setValueAtTime(0.13, now + i * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.18);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + i * 0.05);
      osc.stop(now + i * 0.05 + 0.2);
    });
  }

  public playOrdnanceShot(ammo: 'round' | 'chain' | 'grape' | 'beacon'): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = ammo === 'chain' ? 'sawtooth' : ammo === 'beacon' ? 'sine' : 'square';
    const startF = ammo === 'grape' ? 320 : ammo === 'chain' ? 760 : ammo === 'beacon' ? 620 : 480;
    osc.frequency.setValueAtTime(startF, now);
    osc.frequency.exponentialRampToValueAtTime(85, now + 0.14);
    gain.gain.setValueAtTime(0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.16);
    this.playNoiseBurst(0.08, ammo === 'grape' ? 1200 : 2300, 0.1);
  }

  public playCutlassSlash(comboStep: number): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    const base = 520 + comboStep * 90;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.13);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.15);
    this.playNoiseBurst(0.09, 2800 + comboStep * 350, 0.09);
  }

  public playWaterSplash(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    this.playNoiseBurst(0.16, 950, 0.11);
  }
}

export const soundEngine = new SoundEngine();
