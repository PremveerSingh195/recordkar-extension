import { RecordingPreferences } from '../types/recording';

const STORAGE_KEY = 'screen_recorder_preferences';

const DEFAULT_PREFERENCES: RecordingPreferences = {
  recordingMode: 'screen',
  audioMode: 'microphone',
  zoomStyle: 'zoom',
  dontAskZoomAgain: false,
  preferredFormat: 'mp4',
  defaultFolder: '',
  alwaysPromptFolder: true,
};

/**
 * Loads saved user preferences from chrome.storage.local with localStorage fallback.
 */
export async function getStoredPreferences(): Promise<RecordingPreferences> {
  try {
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      const result = await chrome.storage.local.get(STORAGE_KEY);
      if (result && result[STORAGE_KEY]) {
        return {
          ...DEFAULT_PREFERENCES,
          ...result[STORAGE_KEY],
        };
      }
    } else if (typeof window !== 'undefined' && window.localStorage) {
      const item = localStorage.getItem(STORAGE_KEY);
      if (item) {
        return {
          ...DEFAULT_PREFERENCES,
          ...JSON.parse(item),
        };
      }
    }
  } catch (err) {
    console.warn('Failed to load recording preferences:', err);
  }

  return DEFAULT_PREFERENCES;
}

/**
 * Persists user preferences to chrome.storage.local with localStorage fallback.
 */
export async function saveStoredPreferences(
  prefs: Partial<RecordingPreferences>
): Promise<void> {
  try {
    const current = await getStoredPreferences();
    const updated: RecordingPreferences = {
      ...current,
      ...prefs,
    };

    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      await chrome.storage.local.set({ [STORAGE_KEY]: updated });
    } else if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    }
  } catch (err) {
    console.warn('Failed to save recording preferences:', err);
  }
}

const RECORDING_STATE_KEY = 'is_recording_active';

/**
 * Updates the global recording active state across chrome.storage.session and local.
 */
export async function setRecordingActive(active: boolean): Promise<void> {
  try {
    if (typeof chrome !== 'undefined') {
      if (chrome.storage?.session) {
        await chrome.storage.session.set({ [RECORDING_STATE_KEY]: active });
      }
      if (chrome.storage?.local) {
        await chrome.storage.local.set({ [RECORDING_STATE_KEY]: active });
      }
    } else if (typeof window !== 'undefined' && window.sessionStorage) {
      sessionStorage.setItem(RECORDING_STATE_KEY, JSON.stringify(active));
    }
  } catch (err) {
    console.warn('Failed to set recording state in storage:', err);
  }
}

/**
 * Checks whether a recording is currently active.
 */
export async function isRecordingActive(): Promise<boolean> {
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
    } else if (typeof window !== 'undefined' && window.sessionStorage) {
      const item = sessionStorage.getItem(RECORDING_STATE_KEY);
      if (item !== null) {
        return JSON.parse(item);
      }
    }
  } catch (err) {
    console.warn('Failed to check recording state:', err);
  }
  return false;
}
