/**
 * Sound engine — restrained, professional interaction sounds (Section 13).
 *
 * All sounds are synthesised with the Web Audio API (no audio files, no assets):
 *  - `country`  : soft low ping when a country intelligence popup opens
 *  - `port`      : slightly brighter ping for destination shipment popups
 *  - `alert`    : restrained two-tone alert for maritime event popups
 *  - `ui`       : tiny tick for ordinary UI toggles
 *  - `publish`  : soft rising tone when an approved record goes live
 *
 * Rules implemented here:
 *  - No sound before the first user interaction (AudioContext stays suspended).
 *  - Global ON/OFF persisted in localStorage.
 *  - Per-sound throttling so sweeping the mouse across a marker never stacks.
 *  - Only one instance of each sound plays at a time (no overlaps).
 */

export type SoundName = 'country' | 'port' | 'alert' | 'ui' | 'publish' | 'error';

const PREF_KEY = 'opsynta-sound-enabled';
const THROTTLE_MS = 700;

class SoundEngine {
  private ctx: AudioContext | null = null;
  private lastPlayed: Record<string, number> = {};
  private active: Record<string, { stop: () => void }> = {};
  enabled: boolean;

  constructor() {
    this.enabled = (() => {
      try {
        return localStorage.getItem(PREF_KEY) !== 'off';
      } catch {
        return true;
      }
    })();
  }

  setEnabled(on: boolean) {
    this.enabled = on;
    try {
      localStorage.setItem(PREF_KEY, on ? 'on' : 'off');
    } catch { /* ignore */ }
    if (on) this.ensureCtx();
    if (!on) this.stopAll();
  }

  private ensureCtx(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      if (!AC) return null;
      try {
        this.ctx = new AC();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  /** Called on the first real user gesture so the context can unlock. */
  unlock() {
    if (!this.enabled) return;
    this.ensureCtx();
  }

  private tone(
    key: SoundName,
    freqs: number[],
    opts: { type?: OscillatorType; duration?: number; gain?: number; stagger?: number } = {}
  ) {
    if (!this.enabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    if (ctx.state !== 'running') return; // no autoplay before interaction

    const now = performance.now();
    if (this.lastPlayed[key] && now - this.lastPlayed[key] < THROTTLE_MS) return;
    this.lastPlayed[key] = now;

    // Stop any overlapping instance of the same sound
    this.active[key]?.stop();

    const duration = opts.duration ?? 0.16;
    const gainVal = opts.gain ?? 0.06;
    const stagger = opts.stagger ?? 0.07;
    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    master.gain.setValueAtTime(0, ctx.currentTime);
    master.gain.linearRampToValueAtTime(gainVal, ctx.currentTime + 0.012);
    master.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration + freqs.length * stagger);

    const oscs: OscillatorNode[] = [];
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      osc.type = opts.type ?? 'sine';
      const t0 = ctx.currentTime + i * stagger;
      osc.frequency.setValueAtTime(f, t0);
      if (opts.type === 'sine' && i > 0) {
        osc.frequency.exponentialRampToValueAtTime(f * 0.985, t0 + duration);
      }
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(1 / Math.max(1, i + 1), t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
      osc.connect(g);
      g.connect(master);
      osc.start(t0);
      osc.stop(t0 + duration + 0.05);
      oscs.push(osc);
    });

    const stop = () => {
      try {
        oscs.forEach((o) => o.stop());
        master.disconnect();
      } catch { /* already stopped */ }
    };
    this.active[key] = { stop };
  }

  play(name: SoundName) {
    switch (name) {
      case 'country':
        this.tone('country', [659.25, 987.77], { duration: 0.15, gain: 0.05 });
        break;
      case 'port':
        this.tone('port', [880, 1174.66], { duration: 0.14, gain: 0.055 });
        break;
      case 'alert':
        // Restrained two-tone: minor second, quiet, unmistakably "attention" without drama
        this.tone('alert', [523.25, 493.88], { duration: 0.2, gain: 0.07, stagger: 0.14, type: 'sine' });
        break;
      case 'ui':
        this.tone('ui', [1318.5], { duration: 0.05, gain: 0.035, type: 'triangle' });
        break;
      case 'publish':
        this.tone('publish', [587.33, 880, 1174.66], { duration: 0.13, gain: 0.05, stagger: 0.085 });
        break;
      case 'error':
        this.tone('error', [311.13, 277.18], { duration: 0.16, gain: 0.06, stagger: 0.1, type: 'triangle' });
        break;
    }
  }

  private stopAll() {
    for (const k of Object.keys(this.active)) {
      try {
        this.active[k].stop();
      } catch { /* noop */ }
    }
    this.active = {};
  }
}

export const sound = new SoundEngine();
