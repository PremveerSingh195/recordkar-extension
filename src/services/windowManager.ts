/**
 * Window management utilities for centering, hiding (minimizing), and restoring the extension recorder window.
 */

const WINDOW_WIDTH = 440;
const WINDOW_HEIGHT = 660;

/**
 * Centers the recorder window on the user's active display.
 */
export async function centerRecorderWindow(): Promise<void> {
  try {
    if (typeof window !== 'undefined' && typeof chrome !== 'undefined' && chrome.windows) {
      const screenW = window.screen.availWidth || window.screen.width;
      const screenH = window.screen.availHeight || window.screen.height;
      const left = Math.max(0, Math.round((screenW - WINDOW_WIDTH) / 2));
      const top = Math.max(0, Math.round((screenH - WINDOW_HEIGHT) / 2));

      const currentWin = await chrome.windows.getCurrent();
      if (currentWin?.id) {
        await chrome.windows.update(currentWin.id, {
          left,
          top,
          width: WINDOW_WIDTH,
          height: WINDOW_HEIGHT,
        });
      }
    }
  } catch (err) {
    console.warn('Failed to center recorder window:', err);
  }
}

/**
 * Minimizes the current extension window to the Dock/Taskbar so that it
 * automatically hides and does not obstruct the user's screen recording.
 */
export async function minimizeRecorderWindow(): Promise<void> {
  try {
    if (typeof chrome !== 'undefined' && chrome.windows) {
      const currentWin = await chrome.windows.getCurrent();
      if (currentWin?.id) {
        await chrome.windows.update(currentWin.id, { state: 'minimized' });
      }
    }
  } catch (err) {
    console.warn('Failed to minimize recorder window:', err);
  }
}

/**
 * Restores, centers, and focuses the extension window to normal state so that the user
 * can view their recording preview, download the file, or change settings.
 */
export async function restoreRecorderWindow(): Promise<void> {
  try {
    if (typeof chrome !== 'undefined' && chrome.windows) {
      const currentWin = await chrome.windows.getCurrent();
      if (currentWin?.id) {
        let left: number | undefined;
        let top: number | undefined;

        if (typeof window !== 'undefined') {
          const screenW = window.screen.availWidth || window.screen.width;
          const screenH = window.screen.availHeight || window.screen.height;
          left = Math.max(0, Math.round((screenW - WINDOW_WIDTH) / 2));
          top = Math.max(0, Math.round((screenH - WINDOW_HEIGHT) / 2));
        }

        await chrome.windows.update(currentWin.id, {
          state: 'normal',
          focused: true,
          ...(left !== undefined && top !== undefined ? { left, top } : {}),
        });
      }
    }
  } catch (err) {
    console.warn('Failed to restore recorder window:', err);
  }
}
