/**
 * deviceProfile — adaptive rendering tiers (mobile 3D performance work).
 *
 * Detects the device class once at boot and derives conservative rendering
 * settings for globe.gl / three.js:
 *
 *   high     desktop-class hardware — full visual quality (4096 textures,
 *            antialias, DPR up to 2, full geometry detail)
 *   balanced touch devices with healthy specs — mobile textures, no MSAA,
 *            DPR capped at 1.5, reduced polygon/arc detail
 *   light    low-memory / few-core touch devices — same as balanced but DPR
 *            capped at 1.25 and coarser geometry
 *
 * A runtime FpsGovernor watches the achieved frame rate and, if it is
 * persistently poor, steps the device pixel ratio down (never up, so it
 * cannot oscillate). All knobs stay data-driven and local to the globe —
 * the rest of the application is untouched.
 */

export type QualityTier = 'high' | 'balanced' | 'light';

export interface QualityProfile {
  tier: QualityTier;
  /** device pixel ratio actually applied to the WebGL renderer */
  pixelRatio: number;
  /** hard cap for the ratio; the governor never exceeds this */
  pixelRatioCap: number;
  antialias: boolean;
  powerPreference: 'high-performance' | 'default';
  /** texture directory: '' = 4096 originals, 'mobile/' = 2K WebP set */
  textureDir: '' | 'mobile/';
  /** country polygon curvature (degrees per segment) for ConicPolygonGeometry */
  polygonCurvatureResolution: number;
  /** great-circle segments per route arc */
  arcCurveResolution: number;
  /** radial segments of each arc tube */
  arcCircularResolution: number;
  /** disable HUD backdrop blurs (composited over the animating canvas) */
  reducedBlur: boolean;
  /** markers keep their CSS pulse; light tier slows it to halve compositing */
  slowMarkerPulse: boolean;
}

export interface DeviceSignals {
  coarsePointer: boolean;
  smallScreen: boolean;
  deviceMemoryGB: number | null;
  cores: number | null;
}

function readSignals(): DeviceSignals {
  const coarse =
    typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const small =
    typeof screen !== 'undefined' && Math.min(screen.width || 9999, screen.height || 9999) <= 820;
  const nav = navigator as any;
  const deviceMemoryGB: number | null =
    typeof nav.deviceMemory === 'number' && nav.deviceMemory > 0 ? nav.deviceMemory : null;
  const cores: number | null =
    typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency > 0
      ? nav.hardwareConcurrency
      : null;
  return { coarsePointer: coarse, smallScreen: small, deviceMemoryGB, cores };
}

function detectTier(s: DeviceSignals): QualityTier {
  // A touch-first device with a large screen (tablet / touch laptop) gets
  // 'balanced', never 'light', unless memory is really constrained.
  const isTouchFirst = s.coarsePointer;
  if (!isTouchFirst && !s.smallScreen) return 'high'; // desktop
  const weakMemory = s.deviceMemoryGB != null && s.deviceMemoryGB <= 4;
  const fewCores = s.cores != null && s.cores <= 4;
  if ((weakMemory && fewCores) || (weakMemory && s.deviceMemoryGB! <= 2) || fewCores) return 'light';
  return 'balanced';
}

function basePixelRatioCap(tier: QualityTier): number {
  switch (tier) {
    case 'high':
      return 2;
    case 'balanced':
      return 1.5;
    case 'light':
      return 1.25;
  }
}

export function resolveProfile(signals: DeviceSignals = readSignals()): QualityProfile {
  // Mobile tiers engage only on touch-first devices (phones, tablets).
  // A small non-touch viewport — a laptop half-window, kiosk or headless
  // test viewport — keeps full desktop quality.
  const tier: QualityTier = signals.coarsePointer ? detectTier(signals) : 'high';
  const cap = basePixelRatioCap(tier);
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  const pixelRatio = Math.max(1, Math.min(cap, dpr));
  const shared = {
    tier,
    pixelRatio,
    pixelRatioCap: cap,
    powerPreference: 'high-performance' as const,
  };
  switch (tier) {
    case 'high':
      return {
        ...shared,
        antialias: true,
        textureDir: '',
        polygonCurvatureResolution: 5,
        arcCurveResolution: 64,
        arcCircularResolution: 6,
        reducedBlur: false,
        slowMarkerPulse: false,
      };
    case 'balanced':
      return {
        ...shared,
        antialias: false, // DPR scaling already smooths edges; MSAA is costly
        textureDir: 'mobile/',
        polygonCurvatureResolution: 8,
        arcCurveResolution: 48,
        arcCircularResolution: 4,
        reducedBlur: true,
        slowMarkerPulse: false,
      };
    case 'light':
      return {
        ...shared,
        antialias: false,
        textureDir: 'mobile/',
        polygonCurvatureResolution: 10,
        arcCurveResolution: 40,
        arcCircularResolution: 4,
        reducedBlur: true,
        slowMarkerPulse: true,
      };
  }
}

/** Live profile holder — the globe reads it once, the governor mutates
 *  only `pixelRatio`, and a tiny event tells the globe to re-apply it. */
class DeviceProfileService {
  readonly profile: QualityProfile;
  private listeners = new Set<(p: QualityProfile) => void>();
  /** exposed for tests / diagnostics */
  diagnostic: { tier: QualityTier; signals: DeviceSignals; stepsDown: number } | null = null;

  constructor() {
    const signals = readSignals();
    this.profile = resolveProfile(signals);
    this.diagnostic = { tier: this.profile.tier, signals, stepsDown: 0 };
    if (typeof document !== 'undefined') {
      const root = document.documentElement;
      if (this.profile.reducedBlur) root.classList.add('perf-reduced-blur');
      if (this.profile.slowMarkerPulse) root.classList.add('perf-slow-pulse');
    }
  }

  onPixelRatioChange(cb: (p: QualityProfile) => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  notify() {
    this.listeners.forEach((cb) => cb(this.profile));
  }

  /** Reduce rendering resolution by one step (governor only goes down). */
  stepDownPixelRatio(): boolean {
    const p = this.profile;
    if (p.pixelRatio <= 1) return false;
    p.pixelRatio = Math.max(1, Math.round((p.pixelRatio - 0.25) * 100) / 100);
    if (this.diagnostic) this.diagnostic.stepsDown++;
    this.notify();
    return true;
  }
}

export const deviceProfile = new DeviceProfileService();

/**
 * FpsGovernor — samples rAF frame gaps and lowers the device pixel ratio
 * when the frame rate is persistently poor. Degrade-only (no flapping).
 */
export class FpsGovernor {
  private raf = 0;
  private gaps: number[] = [];
  private lastFrame = 0;
  private lastAction = 0;
  private startedAt = 0;
  private readonly settleMs = 4000; // ignore the entrance animation
  private readonly windowMs = 1500;
  private readonly minFps = 38;
  private readonly cooldownMs = 2500;
  private active = false;

  start() {
    if (this.active || typeof requestAnimationFrame !== 'function') return;
    this.active = true;
    this.startedAt = performance.now();
    const tick = () => {
      if (!this.active) return;
      const now = performance.now();
      this.gaps.push(now - (this.lastFrame || now));
      this.lastFrame = now;
      // keep the last ~2s of samples
      while (this.gaps.length > 140) this.gaps.shift();
      if (
        now - this.startedAt > this.settleMs &&
        this.gaps.length >= 30 &&
        now - this.lastAction > this.cooldownMs &&
        !document.hidden
      ) {
        this.evaluate();
      }
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  stop() {
    this.active = false;
    cancelAnimationFrame(this.raf);
    this.gaps = [];
  }

  private evaluate() {
    const recent = this.gaps.slice(-90);
    const avg = recent.reduce((a, b) => a + b, 0) / recent.length;
    const fps = 1000 / avg;
    if (fps < this.minFps) {
      if (deviceProfile.stepDownPixelRatio()) {
        this.lastAction = performance.now();
        this.gaps = []; // resample at the new resolution
      }
    }
  }
}
