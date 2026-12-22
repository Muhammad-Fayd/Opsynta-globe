/**
 * frameMeter — a single shared rAF sampler that reports the real average
 * frame time (ms) of the page. Powers the "LIVE TRACKING · xx ms" indicator
 * in the header with an honest, measured number instead of a fake constant.
 *
 * It is deliberately tiny: one rAF loop, a rolling window of frame gaps and a
 * subscribe API. The loop pauses when the tab is hidden (rAF stops firing
 * anyway) and resumes automatically.
 */

type Listener = (ms: number, fps: number) => void;

class FrameMeter {
  private raf = 0;
  private lastFrame = 0;
  private gaps: number[] = [];
  private listeners = new Set<Listener>();
  private started = false;

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    this.start();
    return () => {
      this.listeners.delete(listener);
    };
  }

  private start() {
    if (this.started || typeof requestAnimationFrame !== 'function') return;
    this.started = true;
    const tick = () => {
      const now = performance.now();
      if (this.lastFrame) {
        this.gaps.push(now - this.lastFrame);
        // keep ~4 seconds of samples
        while (this.gaps.length > 240) this.gaps.shift();
        if (this.gaps.length >= 20 && this.listeners.size) this.publish();
      }
      this.lastFrame = now;
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  private publish() {
    const recent = this.gaps.slice(-120);
    const avg = recent.reduce((a, b) => a + b, 0) / recent.length;
    const ms = Math.round(avg * 10) / 10;
    const fps = Math.min(999, Math.round(1000 / Math.max(0.001, avg)));
    this.listeners.forEach((l) => l(ms, fps));
  }
}

export const frameMeter = new FrameMeter();
