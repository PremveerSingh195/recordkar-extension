/**
 * Background Service Worker for Screen & Camera Recorder.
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

const RECORDING_START_TIME_KEY = 'recording_start_time';
const RECORDING_CLICKS_KEY = 'recording_active_clicks';

async function getRecordingStartTime(): Promise<number> {
  try {
    if (typeof chrome !== 'undefined') {
      if (chrome.storage?.session) {
        const res = await chrome.storage.session.get(RECORDING_START_TIME_KEY);
        if (res && typeof res[RECORDING_START_TIME_KEY] === 'number') {
          return res[RECORDING_START_TIME_KEY];
        }
      }
      if (chrome.storage?.local) {
        const res = await chrome.storage.local.get(RECORDING_START_TIME_KEY);
        if (res && typeof res[RECORDING_START_TIME_KEY] === 'number') {
          return res[RECORDING_START_TIME_KEY];
        }
      }
    }
  } catch (err) {
    console.warn('Failed to get recording start time:', err);
  }
  return 0;
}

async function setRecordingStartTime(time: number): Promise<void> {
  try {
    if (typeof chrome !== 'undefined') {
      if (chrome.storage?.session) {
        await chrome.storage.session.set({ [RECORDING_START_TIME_KEY]: time });
      }
      if (chrome.storage?.local) {
        await chrome.storage.local.set({ [RECORDING_START_TIME_KEY]: time });
      }
    }
  } catch (err) {
    console.warn('Failed to set recording start time:', err);
  }
}

async function loadRecordingClicks(): Promise<Array<{ time: number; x: number; y: number }>> {
  try {
    if (typeof chrome !== 'undefined') {
      if (chrome.storage?.session) {
        const res = await chrome.storage.session.get(RECORDING_CLICKS_KEY);
        if (res && Array.isArray(res[RECORDING_CLICKS_KEY])) {
          return res[RECORDING_CLICKS_KEY];
        }
      }
      if (chrome.storage?.local) {
        const res = await chrome.storage.local.get(RECORDING_CLICKS_KEY);
        if (res && Array.isArray(res[RECORDING_CLICKS_KEY])) {
          return res[RECORDING_CLICKS_KEY];
        }
      }
    }
  } catch (err) {
    console.warn('Failed to load recording clicks from storage:', err);
  }
  return [];
}

async function saveRecordingClicks(clicks: Array<{ time: number; x: number; y: number }>): Promise<void> {
  try {
    if (typeof chrome !== 'undefined') {
      if (chrome.storage?.session) {
        await chrome.storage.session.set({ [RECORDING_CLICKS_KEY]: clicks });
      }
      if (chrome.storage?.local) {
        await chrome.storage.local.set({ [RECORDING_CLICKS_KEY]: clicks });
      }
    }
  } catch (err) {
    console.warn('Failed to save recording clicks to storage:', err);
  }
}

function clearRecordingBadge(): void {
  try {
    if (typeof chrome !== 'undefined' && chrome.action) {
      chrome.action.setBadgeText({ text: '' });
      chrome.action.setTitle({ title: 'Screen & Camera Recorder' });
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
    chrome.runtime.sendMessage({ type: 'STOP_RECORDING' }).catch(() => {});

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

// Centralized recording & click tracking state in service worker
let activeRecordingClicks: Array<{ time: number; x: number; y: number }> = [];
let recordingStartTime = 0;
let isCurrentlyRecording = false;

// Inject content script into all eligible open web tabs and their frames
async function injectContentScriptIntoAllTabs() {
  try {
    if (typeof chrome === 'undefined' || !chrome.tabs?.query || !chrome.scripting?.executeScript) {
      return;
    }
    const tabs = await chrome.tabs.query({});
    for (const tab of tabs) {
      if (
        tab.id &&
        tab.url &&
        !tab.url.startsWith('chrome://') &&
        !tab.url.startsWith('chrome-extension://') &&
        !tab.url.startsWith('https://chromewebstore.google.com') &&
        !tab.url.startsWith('https://chrome.google.com/webstore') &&
        !tab.url.startsWith('devtools://') &&
        !tab.url.startsWith('view-source:')
      ) {
        chrome.scripting
          .executeScript({
            target: { tabId: tab.id, allFrames: true },
            files: ['content.js'],
          })
          .catch(() => {
            // Ignore restricted or unscriptable tabs
          });
      }
    }
  } catch (err) {
    console.warn('Failed to inject content script into tabs:', err);
  }
}

// Track dynamically navigated or updated tabs while recording is active
if (typeof chrome !== 'undefined' && chrome.tabs?.onUpdated) {
  chrome.tabs.onUpdated.addListener(async (tabId, _changeInfo, tab) => {
    const active = isCurrentlyRecording || (await isRecordingActive());
    if (
      active &&
      tab.url &&
      !tab.url.startsWith('chrome://') &&
      !tab.url.startsWith('chrome-extension://') &&
      !tab.url.startsWith('https://chromewebstore.google.com') &&
      !tab.url.startsWith('https://chrome.google.com/webstore')
    ) {
      chrome.scripting
        ?.executeScript({
          target: { tabId, allFrames: true },
          files: ['content.js'],
        })
        .catch(() => {});
    }
  });
}

// Track newly created tabs opened while recording is active
if (typeof chrome !== 'undefined' && chrome.tabs?.onCreated) {
  chrome.tabs.onCreated.addListener(async (tab) => {
    const active = isCurrentlyRecording || (await isRecordingActive());
    if (active && tab.id) {
      setTimeout(() => {
        if (tab.id) {
          chrome.scripting
            ?.executeScript({
              target: { tabId: tab.id, allFrames: true },
              files: ['content.js'],
            })
            .catch(() => {});
        }
      }, 350);
    }
  });
}

// Handle messages across extension contexts (recorder window, editor, content scripts)
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'RECORDING_STARTED') {
    isCurrentlyRecording = true;
    recordingStartTime = message.startTime || Date.now();
    activeRecordingClicks = [];

    setRecordingActive(true);
    setRecordingStartTime(recordingStartTime);
    saveRecordingClicks([]);

    // Minimize recorder window so it doesn't obstruct screen
    if (recorderWindowId !== null) {
      chrome.windows.update(recorderWindowId, { state: 'minimized' }).catch(() => {});
    }

    // Automatically inject click tracker into all existing web tabs & child frames!
    injectContentScriptIntoAllTabs();

    sendResponse?.({ status: 'ok' });
  } else if (message?.type === 'RECORDING_CLICK_EVENT' && message.payload) {
    (async () => {
      const active = isCurrentlyRecording || (await isRecordingActive());
      if (active) {
        let startTime = recordingStartTime;
        if (!startTime || startTime <= 0) {
          startTime = await getRecordingStartTime();
          if (startTime > 0) recordingStartTime = startTime;
        }

        if (startTime > 0) {
          const timestamp = message.payload.timestamp || Date.now();
          const timeOffset = Math.max(0, (timestamp - startTime) / 1000);
          const newClick = {
            time: Number(timeOffset.toFixed(2)),
            x: Number(message.payload.x.toFixed(3)),
            y: Number(message.payload.y.toFixed(3)),
          };
          activeRecordingClicks.push(newClick);
          saveRecordingClicks(activeRecordingClicks);
        }
      }
    })();
    sendResponse?.({ status: 'ok' });
  } else if (message?.type === 'GET_RECORDED_CLICKS') {
    (async () => {
      let clicks = activeRecordingClicks;
      if (!clicks || clicks.length === 0) {
        clicks = await loadRecordingClicks();
      }
      sendResponse?.({ clicks });
    })();
    return true; // Keep channel open for async response
  } else if (message?.type === 'RECORDING_FINISHED_OPEN_EDITOR') {
    isCurrentlyRecording = false;
    setRecordingActive(false);
    clearRecordingBadge();

    // Directly open editor tab in full browser tab from service worker
    chrome.tabs.create({ url: chrome.runtime.getURL('editor.html') }).catch((err) => {
      console.warn('Failed to open editor tab from service worker:', err);
    });

    // Close recorder window safely now that saving is complete
    if (recorderWindowId !== null) {
      chrome.windows.remove(recorderWindowId).catch(() => {});
      recorderWindowId = null;
    }

    sendResponse?.({ status: 'ok' });
  } else if (message?.type === 'RECORDING_STOPPED') {
    isCurrentlyRecording = false;
    setRecordingActive(false);
    clearRecordingBadge();
    if (recorderWindowId !== null) {
      chrome.windows.remove(recorderWindowId).catch(() => {});
      recorderWindowId = null;
    }
    (async () => {
      let clicks = activeRecordingClicks;
      if (!clicks || clicks.length === 0) {
        clicks = await loadRecordingClicks();
      }
      sendResponse?.({ status: 'ok', clicks });
    })();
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
