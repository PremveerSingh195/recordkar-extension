/**
 * Content Script for Screen & Camera Recorder
 * Captures user click coordinates across all web pages and iframes
 * for automatic Screen Studio / Recordly style zoom animations.
 */

(() => {
  // Prevent duplicate listener registration in same frame context
  if ((window as any).__OPEN_RECORD_CONTENT_INJECTED__) return;
  (window as any).__OPEN_RECORD_CONTENT_INJECTED__ = true;

  let lastHandledTime = 0;
  let lastHandledX = 0;
  let lastHandledY = 0;

  function handleInteraction(e: MouseEvent | PointerEvent) {
    try {
      // Only capture primary button (left click)
      if (e.button !== 0) return;

      const now = Date.now();
      // Deduplicate: If an event (e.g. pointerdown followed by mousedown) happened within 90ms, skip
      if (now - lastHandledTime < 90) {
        return;
      }

      // Screen monitor dimensions (logical CSS pixels of the physical monitor)
      const screenW = Math.max(320, window.screen.width || window.innerWidth || 1920);
      const screenH = Math.max(240, window.screen.height || window.innerHeight || 1080);

      let screenPosX = e.screenX;
      let screenPosY = e.screenY;

      // Fallback if screenX / screenY are 0 or unavailable (e.g. inside sandboxed iframes or custom canvas)
      if (!screenPosX && !screenPosY) {
        const winX = window.screenX || window.screenLeft || 0;
        const winY = window.screenY || window.screenTop || 0;
        // Compensate for browser chrome (tabs bar, address bar) above the page content area
        const browserChromeHeight = Math.max(
          0,
          (window.outerHeight || window.innerHeight) - window.innerHeight
        );
        screenPosX = winX + (e.clientX || 0);
        screenPosY = winY + browserChromeHeight + (e.clientY || 0);
      }

      // Normalize to 0..1 scale relative to the screen dimensions with safety margins
      const normX = Math.max(0.02, Math.min(0.98, screenPosX / screenW));
      const normY = Math.max(0.02, Math.min(0.98, screenPosY / screenH));

      // Avoid duplicate clicks at identical locations within 200ms
      if (
        now - lastHandledTime < 200 &&
        Math.abs(normX - lastHandledX) < 0.02 &&
        Math.abs(normY - lastHandledY) < 0.02
      ) {
        return;
      }

      lastHandledTime = now;
      lastHandledX = normX;
      lastHandledY = normY;

      // Safely send event to background service worker and active recorder window
      if (typeof chrome !== 'undefined' && chrome.runtime?.id && chrome.runtime?.sendMessage) {
        chrome.runtime
          .sendMessage({
            type: 'RECORDING_CLICK_EVENT',
            payload: {
              x: Number(normX.toFixed(3)),
              y: Number(normY.toFixed(3)),
              timestamp: now,
            },
          })
          .catch(() => {
            // Silently catch if extension context invalidated or idle
          });
      }
    } catch {
      // Silently catch unexpected DOM errors
    }
  }

  // Register on both window and document in capture phase
  // 'pointerdown' triggers first on modern web apps, 'mousedown' catches classic/shadow DOM events
  const listenerOpts: AddEventListenerOptions = { capture: true, passive: true };

  window.addEventListener('pointerdown', handleInteraction, listenerOpts);
  window.addEventListener('mousedown', handleInteraction, listenerOpts);
  document.addEventListener('pointerdown', handleInteraction, listenerOpts);
  document.addEventListener('mousedown', handleInteraction, listenerOpts);
})();
