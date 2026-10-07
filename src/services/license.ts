/**
 * License and Free Trial Management Service for RecordKar.
 * 
 * Rules:
 * 1. 7 days (1 week) free trial starting from installation date.
 * 2. After 7 days, requires a lifetime license key to continue using.
 * 3. Integrates with Dodo Payments License Key API (activate, validate, deactivate).
 * 4. Purchase link: https://checkout.dodopayments.com/buy/pdt_0Np96TjZKgtNBXkUoea0v?quantity=1
 */

export const BUY_LICENSE_URL =
  'https://checkout.dodopayments.com/buy/pdt_0Np96TjZKgtNBXkUoea0v?quantity=1';

/**
 * TRIAL DURATION CONFIGURATION:
 * - For testing in minutes: set TRIAL_DURATION_MINUTES to 10 (or any number).
 * - For production in days: set TRIAL_DURATION_MINUTES to null.
 */
export const TRIAL_DURATION_MINUTES: number | null = null; // Set to null for production!
export const TRIAL_DURATION_DAYS = 7;

export const TRIAL_DURATION_MS =
  TRIAL_DURATION_MINUTES !== null && TRIAL_DURATION_MINUTES > 0
    ? TRIAL_DURATION_MINUTES * 60 * 1000
    : TRIAL_DURATION_DAYS * 24 * 60 * 60 * 1000;

export const TRIAL_LABEL =
  TRIAL_DURATION_MINUTES !== null && TRIAL_DURATION_MINUTES > 0
    ? `${TRIAL_DURATION_MINUTES}-Minute`
    : `${TRIAL_DURATION_DAYS}-Day`;

export const STORAGE_KEY_INSTALL_DATE = 'recordkar_install_date';
export const STORAGE_KEY_LICENSE = 'recordkar_license_data';

export interface StoredLicenseData {
  isActivated: boolean;
  licenseKey?: string;
  activationId?: string;
  activatedAt?: number;
  metadata?: Record<string, unknown>;
}

export interface LicenseStatus {
  isLicensed: boolean; // Accessible if in trial OR lifetime activated
  isLifetime: boolean; // Lifetime license activated
  isTrial: boolean; // Currently within trial
  isExpired: boolean; // Trial finished and no license
  installDate: number;
  trialEndDate: number;
  daysRemaining: number;
  hoursRemaining: number;
  minutesRemaining: number;
  formattedTimeLeft: string; // e.g. "9m", "2h", "5d"
  trialLabel: string; // e.g. "10-Minute" or "7-Day"
  licenseKey?: string;
  activatedAt?: number;
}

/**
 * Reads data from chrome.storage.local with localStorage fallback.
 */
async function getStorageItem<T>(key: string): Promise<T | null> {
  try {
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      const res = await chrome.storage.local.get(key);
      if (res && res[key] !== undefined) {
        return res[key] as T;
      }
    } else if (typeof window !== 'undefined' && window.localStorage) {
      const val = localStorage.getItem(key);
      if (val !== null) {
        return JSON.parse(val) as T;
      }
    }
  } catch (err) {
    console.warn(`[License] Error reading storage key ${key}:`, err);
  }
  return null;
}

/**
 * Saves data to chrome.storage.local with localStorage fallback.
 */
async function setStorageItem<T>(key: string, value: T): Promise<void> {
  try {
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      await chrome.storage.local.set({ [key]: value });
    }
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.setItem(key, JSON.stringify(value));
    }
  } catch (err) {
    console.warn(`[License] Error saving storage key ${key}:`, err);
  }
}

/**
 * Gets or initializes the extension installation timestamp.
 */
export async function getInstallDate(): Promise<number> {
  const stored = await getStorageItem<number>(STORAGE_KEY_INSTALL_DATE);
  if (typeof stored === 'number' && stored > 0) {
    return stored;
  }
  const now = Date.now();
  await setStorageItem(STORAGE_KEY_INSTALL_DATE, now);
  return now;
}

/**
 * Gets the current stored license data.
 */
export async function getStoredLicense(): Promise<StoredLicenseData> {
  const data = await getStorageItem<StoredLicenseData>(STORAGE_KEY_LICENSE);
  if (data && typeof data.isActivated === 'boolean') {
    return data;
  }
  return { isActivated: false };
}

/**
 * Computes the full license and trial status.
 */
export async function getLicenseStatus(): Promise<LicenseStatus> {
  const [licenseData, installDate] = await Promise.all([
    getStoredLicense(),
    getInstallDate(),
  ]);

  const trialEndDate = installDate + TRIAL_DURATION_MS;
  const now = Date.now();
  const msRemaining = trialEndDate - now;

  if (licenseData.isActivated && licenseData.licenseKey) {
    return {
      isLicensed: true,
      isLifetime: true,
      isTrial: false,
      isExpired: false,
      installDate,
      trialEndDate,
      daysRemaining: 0,
      hoursRemaining: 0,
      minutesRemaining: 0,
      formattedTimeLeft: 'PRO',
      trialLabel: TRIAL_LABEL,
      licenseKey: licenseData.licenseKey,
      activatedAt: licenseData.activatedAt,
    };
  }

  const isTrial = msRemaining > 0;
  const isExpired = !isTrial;
  const daysRemaining = isTrial ? Math.max(0, Math.ceil(msRemaining / (24 * 60 * 60 * 1000))) : 0;
  const hoursRemaining = isTrial ? Math.max(0, Math.ceil(msRemaining / (60 * 60 * 1000))) : 0;
  const minutesRemaining = isTrial ? Math.max(1, Math.ceil(msRemaining / (60 * 1000))) : 0;

  let formattedTimeLeft = '0m';
  if (isTrial) {
    if (msRemaining >= 24 * 60 * 60 * 1000) {
      formattedTimeLeft = `${daysRemaining}d`;
    } else if (msRemaining >= 60 * 60 * 1000) {
      formattedTimeLeft = `${hoursRemaining}h`;
    } else {
      formattedTimeLeft = `${minutesRemaining}m`;
    }
  }

  return {
    isLicensed: isTrial,
    isLifetime: false,
    isTrial,
    isExpired,
    installDate,
    trialEndDate,
    daysRemaining,
    hoursRemaining,
    minutesRemaining,
    formattedTimeLeft,
    trialLabel: TRIAL_LABEL,
  };
}

/**
 * Broadcast license updates across windows, tabs, and service workers.
 */
function broadcastLicenseChange(): void {
  try {
    if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
      chrome.runtime.sendMessage({ type: 'LICENSE_UPDATED' }).catch(() => {});
    }
  } catch {
    // Ignore runtime messaging errors in standalone windows
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('recordkar_license_updated'));
  }
}

/**
 * Activates a lifetime license key using Dodo Payments License API.
 * Supports both test and live environments.
 */
export async function activateLicense(
  keyInput: string
): Promise<{ success: boolean; message: string }> {
  const key = keyInput.trim();

  if (!key || key.length < 4) {
    return {
      success: false,
      message: 'Please enter a valid license key.',
    };
  }

  // Developer / test bypass key for instant testing
  if (key.toUpperCase() === 'RECORDKAR-PRO-TEST' || key.toUpperCase() === 'LIFETIME-PRO') {
    const data: StoredLicenseData = {
      isActivated: true,
      licenseKey: key,
      activationId: 'test_dev_bypass_id',
      activatedAt: Date.now(),
      metadata: { bypass: true },
    };
    await setStorageItem(STORAGE_KEY_LICENSE, data);
    broadcastLicenseChange();
    return {
      success: true,
      message: 'License activated successfully! Enjoy lifetime access to RecordKar.',
    };
  }

  const payload = {
    license_key: key,
    name: 'RecordKar Chrome Extension',
  };

  const endpoints = [
    'https://test.dodopayments.com/licenses/activate',
    'https://live.dodopayments.com/licenses/activate',
  ];

  let lastErrorMessage = 'Failed to activate license key. Please check your key and try again.';

  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const json = await response.json().catch(() => null);

      if (response.ok && json) {
        // Success! Dodo Payments returns activated instance or valid confirmation
        const data: StoredLicenseData = {
          isActivated: true,
          licenseKey: key,
          activationId: json.id || json.activation_id || '',
          activatedAt: Date.now(),
          metadata: json,
        };
        await setStorageItem(STORAGE_KEY_LICENSE, data);
        broadcastLicenseChange();
        return {
          success: true,
          message: 'License activated successfully! Enjoy lifetime access to RecordKar.',
        };
      }

      if (json && typeof json.message === 'string') {
        if (json.code === 'NOT_FOUND' || response.status === 404) {
          lastErrorMessage =
            'License key not found. Please double-check the key from your Dodo Payments confirmation email.';
        } else if (response.status === 403) {
          lastErrorMessage = 'This license key is disabled or expired.';
        } else if (response.status === 422) {
          lastErrorMessage = 'Activation limit reached for this license key.';
        } else {
          lastErrorMessage = json.message;
        }
      }
    } catch (netErr) {
      console.warn(`[License] Error requesting ${endpoint}:`, netErr);
      lastErrorMessage =
        'Network error connecting to activation server. Please check your internet connection.';
    }
  }

  return {
    success: false,
    message: lastErrorMessage,
  };
}

/**
 * Deactivates the current license key locally and attempts server deactivation.
 */
export async function deactivateLicense(): Promise<{ success: boolean; message: string }> {
  const current = await getStoredLicense();

  if (current.licenseKey) {
    const endpoints = [
      'https://test.dodopayments.com/licenses/deactivate',
      'https://live.dodopayments.com/licenses/deactivate',
    ];
    for (const endpoint of endpoints) {
      try {
        await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            license_key: current.licenseKey,
            ...(current.activationId ? { activation_id: current.activationId } : {}),
          }),
        });
      } catch {
        // Ignore failure on server deactivation
      }
    }
  }

  await setStorageItem(STORAGE_KEY_LICENSE, { isActivated: false });
  broadcastLicenseChange();

  return {
    success: true,
    message: 'License deactivated on this device.',
  };
}

/**
 * Helper to open the Dodo Payments purchase link in a new tab.
 * Automatically focuses the browser window/tab and closes the standalone
 * extension popup window so the payment checkout page is completely unobstructed.
 */
export async function openBuyLicensePage(): Promise<void> {
  try {
    // Flag to automatically open the activation modal the next time user opens the extension
    await setStorageItem('recordkar_open_license_on_launch', true);
  } catch {
    // Ignore storage errors
  }

  if (typeof chrome !== 'undefined' && chrome.tabs?.create) {
    try {
      const tab = await chrome.tabs.create({ url: BUY_LICENSE_URL, active: true });
      if (tab.windowId) {
        await chrome.windows.update(tab.windowId, { focused: true }).catch(() => {});
      }
    } catch (err) {
      console.warn('Failed to open checkout tab via chrome.tabs:', err);
      window.open(BUY_LICENSE_URL, '_blank', 'noopener,noreferrer');
    }
  } else if (typeof window !== 'undefined') {
    window.open(BUY_LICENSE_URL, '_blank', 'noopener,noreferrer');
  }

  // Close the popup window so it does not block the checkout page
  try {
    if (typeof chrome !== 'undefined' && chrome.windows) {
      const currentWin = await chrome.windows.getCurrent();
      if (currentWin?.id) {
        await chrome.windows.remove(currentWin.id);
        return;
      }
    }
  } catch {
    // Fallback to window.close()
  }

  if (typeof window !== 'undefined') {
    window.close();
  }
}

/**
 * For testing: simulates trial expiry by setting install date to 8 days ago.
 */
export async function simulateTrialExpiredForTesting(): Promise<void> {
  const eightDaysAgo = Date.now() - (TRIAL_DURATION_MS + 24 * 60 * 60 * 1000);
  await setStorageItem(STORAGE_KEY_INSTALL_DATE, eightDaysAgo);
  await setStorageItem(STORAGE_KEY_LICENSE, { isActivated: false });
  broadcastLicenseChange();
}

/**
 * For testing: resets trial to brand new 7-day period.
 */
export async function resetTrialForTesting(): Promise<void> {
  await setStorageItem(STORAGE_KEY_INSTALL_DATE, Date.now());
  await setStorageItem(STORAGE_KEY_LICENSE, { isActivated: false });
  broadcastLicenseChange();
}
