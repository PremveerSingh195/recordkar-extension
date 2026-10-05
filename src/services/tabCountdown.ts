/**
 * Displays a 3, 2, 1 countdown overlay directly in the center of the user's active browser tab.
 */

export async function injectTabCountdown(): Promise<{ cancel: () => void }> {
  let targetTabId: number | null = null;

  try {
    if (typeof chrome === 'undefined' || !chrome.tabs || !chrome.scripting) {
      return { cancel: () => {} };
    }

    // Find the currently active web tab in the browser
    const tabs = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    const tab = tabs[0];

    if (!tab || !tab.id || !tab.url || tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://')) {
      return { cancel: () => {} };
    }

    targetTabId = tab.id;

    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: renderCountdownInTab,
    });
  } catch (err) {
    console.debug('Tab overlay injection not available for this tab:', err);
  }

  return {
    cancel: () => {
      if (targetTabId !== null && typeof chrome !== 'undefined' && chrome.scripting) {
        chrome.scripting
          .executeScript({
            target: { tabId: targetTabId },
            func: () => {
              const el = document.getElementById('open-record-countdown-overlay');
              el?.remove();
            },
          })
          .catch(() => {});
      }
    },
  };
}

/**
 * Injected script executed in the target tab context.
 */
function renderCountdownInTab(): void {
  const existing = document.getElementById('open-record-countdown-overlay');
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.id = 'open-record-countdown-overlay';
  overlay.style.cssText = `
    position: fixed !important;
    top: 0 !important;
    left: 0 !important;
    width: 100vw !important;
    height: 100vh !important;
    z-index: 2147483647 !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    background: rgba(15, 23, 42, 0.35) !important;
    backdrop-filter: blur(5px) !important;
    -webkit-backdrop-filter: blur(5px) !important;
    pointer-events: none !important;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
  `;

  const numberCircle = document.createElement('div');
  numberCircle.style.cssText = `
    width: 170px !important;
    height: 170px !important;
    border-radius: 50% !important;
    background: linear-gradient(135deg, #f43f5e, #e11d48) !important;
    box-shadow: 0 25px 60px rgba(0, 0, 0, 0.5), 0 0 0 12px rgba(244, 63, 94, 0.3) !important;
    display: flex !important;
    flex-direction: column !important;
    align-items: center !important;
    justify-content: center !important;
    color: #ffffff !important;
    font-size: 84px !important;
    font-weight: 900 !important;
    line-height: 1 !important;
    transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.2s ease !important;
    transform: scale(0.6) !important;
    opacity: 0 !important;
  `;

  overlay.appendChild(numberCircle);
  document.documentElement.appendChild(overlay);

  let current = 3;
  function display(num: number): void {
    numberCircle.textContent = String(num);
    numberCircle.style.transform = 'scale(1.1)';
    numberCircle.style.opacity = '1';
    setTimeout(() => {
      numberCircle.style.transform = 'scale(1)';
    }, 150);
  }

  display(current);

  const timer = setInterval(() => {
    current--;
    if (current > 0) {
      numberCircle.style.transform = 'scale(0.75)';
      numberCircle.style.opacity = '0.4';
      setTimeout(() => {
        display(current);
      }, 100);
    } else {
      clearInterval(timer);
      numberCircle.textContent = 'GO!';
      numberCircle.style.background = 'linear-gradient(135deg, #10b981, #059669)';
      numberCircle.style.boxShadow =
        '0 25px 60px rgba(0, 0, 0, 0.5), 0 0 0 12px rgba(16, 185, 129, 0.3)';
      numberCircle.style.fontSize = '50px';
      numberCircle.style.transform = 'scale(1.15)';
      setTimeout(() => {
        overlay.remove();
      }, 500);
    }
  }, 1000);
}
