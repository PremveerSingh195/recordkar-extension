/**
 * Background Service Worker for RecordKar.
 * 
 * - Manages the persistent recorder window.
 * - Handles the extension action icon click:
 *    * When recording is active: stops the recording, restores the window, and clears the badge.
 *    * When idle: opens or focuses the recorder window.
 * - Automatically minimizes the window when recording starts and restores it when stopped.
 */

const RECORDING_STATE_KEY = 'is_recording_active';

async function isRecordingActive(): Promise<boolean> {
  try {
    if (typeof chrome !== 'undefined') {
      if (chrome.storage?.session) {
        const res = await chrome.storage.session.get(RECORDING_STATE_KEY);
        if (res && typeof res[RECORDING_STATE_KEY] === 'boolean') {
          return res[RECORDING_STATE_KEY];
        }
      }
      if (chrome.storage?.local) {
        const res = await chrome.storage.local.get(RECORDING_STATE_KEY);
        if (res && typeof res[RECORDING_STATE_KEY] === 'boolean') {
          return res[RECORDING_STATE_KEY];
        }
      }
    }
  } catch (err) {
    console.warn('Failed to check recording state:', err);
  }
  return false;
}

async function setRecordingActive(active: boolean): Promise<void> {
  try {
    if (typeof chrome !== 'undefined') {
      if (chrome.storage?.session) {
        await chrome.storage.session.set({ [RECORDING_STATE_KEY]: active });
      }
      if (chrome.storage?.local) {
        await chrome.storage.local.set({ [RECORDING_STATE_KEY]: active });
      }
    }
  } catch (err) {
    console.warn('Failed to set recording state in storage:', err);
  }
}


function clearRecordingBadge(): void {
  try {
    if (typeof chrome !== 'undefined' && chrome.action) {
      chrome.action.setBadgeText({ text: '' });
      chrome.action.setTitle({ title: 'RecordKar' });
    }
  } catch (err) {
    console.warn('Failed to clear badge:', err);
  }
}

let recorderWindowId: number | null = null;

chrome.action.onClicked.addListener(async () => {
  // Check if recording is currently in progress
  const active = await isRecordingActive();

  if (active) {
    // 1. Tell recorder instance to stop, finalize video, and save to IndexedDB
    chrome.runtime.sendMessage({ type: 'STOP_RECORDING' }).catch(() => { });

    // 2. Clear badge and recording state (do NOT destroy window here before it finishes saving!)
    clearRecordingBadge();
    await setRecordingActive(false);
    return;
  }

  // Not recording: if the recorder window is already open, unminimize and focus it
  if (recorderWindowId !== null) {
    try {
      const existingWindow = await chrome.windows.get(recorderWindowId);
      if (existingWindow && existingWindow.id) {
        await chrome.windows.update(existingWindow.id, { state: 'normal', focused: true });
        return;
      }
    } catch {
      recorderWindowId = null;
    }
  }

  // Open dedicated persistent recorder window centered on the display
  try {
    const width = 440;
    const height = 660;
    let left: number | undefined;
    let top: number | undefined;

    try {
      const lastFocused = await chrome.windows.getLastFocused();
      if (
        lastFocused &&
        typeof lastFocused.width === 'number' &&
        typeof lastFocused.height === 'number'
      ) {
        const winLeft = lastFocused.left ?? 0;
        const winTop = lastFocused.top ?? 0;
        left = Math.max(0, Math.round(winLeft + (lastFocused.width - width) / 2));
        top = Math.max(0, Math.round(winTop + (lastFocused.height - height) / 2));
      }
    } catch {
      // Fallback without custom coordinates
    }

    const newWindow = await chrome.windows.create({
      url: chrome.runtime.getURL('index.html'),
      type: 'popup',
      width,
      height,
      ...(left !== undefined && top !== undefined ? { left, top } : {}),
      focused: true,
    });

    recorderWindowId = newWindow.id ?? null;
  } catch (err) {
    console.error('Failed to create recorder window:', err);
    // Fallback: open in new tab if window creation fails
    chrome.tabs.create({ url: chrome.runtime.getURL('index.html') });
  }
});

let isCurrentlyRecording = false;

// Handle messages across extension contexts (recorder window, editor)
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'RECORDING_STARTED') {
    isCurrentlyRecording = true;
    setRecordingActive(true);

    // Minimize recorder window so it doesn't obstruct screen
    if (recorderWindowId !== null) {
      chrome.windows.update(recorderWindowId, { state: 'minimized' }).catch(() => { });
    }

    sendResponse?.({ status: 'ok' });
  } else if (message?.type === 'RECORDING_FINISHED_OPEN_EDITOR') {
    isCurrentlyRecording = false;
    clearRecordingBadge();
    (async () => {
      await setRecordingActive(false);
      // Directly open editor tab in full browser tab from service worker
      chrome.tabs.create({ url: chrome.runtime.getURL('editor.html'), active: true }).catch((err) => {
        console.warn('Failed to open editor tab from service worker:', err);
      });

      // Close recorder window safely now that saving is complete
      if (recorderWindowId !== null) {
        chrome.windows.remove(recorderWindowId).catch(() => { });
        recorderWindowId = null;
      }
    })();

    sendResponse?.({ status: 'ok' });
    return true;
  } else if (message?.type === 'RECORDING_STOPPED') {
    isCurrentlyRecording = false;
    setRecordingActive(false);
    clearRecordingBadge();
    if (recorderWindowId !== null) {
      chrome.windows.remove(recorderWindowId).catch(() => { });
      recorderWindowId = null;
    }
    sendResponse?.({ status: 'ok' });
    return true;
  }
  return true;
});

// Reset window ID and state when closed
chrome.windows.onRemoved.addListener(async (windowId) => {
  if (windowId === recorderWindowId) {
    recorderWindowId = null;
    isCurrentlyRecording = false;
    await setRecordingActive(false);
    clearRecordingBadge();
  }
});
