/**
 * Accurate Web Worker timer.
 * 
 * Standard `setInterval` on the main thread is throttled by Chrome down to once per
 * minute when a window is minimized or hidden.
 * 
 * Running `setInterval` inside a dedicated Web Worker prevents throttling because
 * Web Workers run on a separate background thread. Combining the worker ticks with
 * `Date.now() - startTime` ensures millisecond-accurate elapsed time without drift.
 */

export class AccurateTimer {
  private worker: Worker | null = null;
  private onTickCallback: (elapsedSeconds: number) => void;
  private startTime: number = 0;
  private fallbackInterval: number | null = null;

  constructor(onTick: (elapsedSeconds: number) => void) {
    this.onTickCallback = onTick;
  }

  start(): void {
    this.stop();
    this.startTime = Date.now();

    // Fire initial tick immediately
    this.onTickCallback(0);

    try {
      const workerBlob = new Blob(
        [
          `
          let timerId = null;
          self.onmessage = function(e) {
            if (e.data === 'start') {
              if (timerId) clearInterval(timerId);
              timerId = setInterval(function() {
                self.postMessage('tick');
              }, 1000);
            } else if (e.data === 'stop') {
              if (timerId) clearInterval(timerId);
              timerId = null;
            }
          };
          `,
        ],
        { type: 'application/javascript' }
      );

      const workerUrl = URL.createObjectURL(workerBlob);
      this.worker = new Worker(workerUrl);

      this.worker.onmessage = () => {
        const elapsed = Math.floor((Date.now() - this.startTime) / 1000);
        this.onTickCallback(elapsed);
      };

      this.worker.postMessage('start');
    } catch (err) {
      console.warn('Web Worker timer unavailable, falling back to window.setInterval:', err);
      this.fallbackInterval = window.setInterval(() => {
        const elapsed = Math.floor((Date.now() - this.startTime) / 1000);
        this.onTickCallback(elapsed);
      }, 1000);
    }
  }

  stop(): void {
    if (this.worker) {
      try {
        this.worker.postMessage('stop');
        this.worker.terminate();
      } catch (_) {}
      this.worker = null;
    }
    if (this.fallbackInterval !== null) {
      clearInterval(this.fallbackInterval);
      this.fallbackInterval = null;
    }
  }
}
