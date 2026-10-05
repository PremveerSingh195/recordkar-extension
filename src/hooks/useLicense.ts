import { useState, useEffect, useCallback } from 'react';
import {
  LicenseStatus,
  getLicenseStatus,
  activateLicense,
  deactivateLicense,
  openBuyLicensePage,
  simulateTrialExpiredForTesting,
  resetTrialForTesting,
} from '../services/license';

export function useLicense() {
  const [status, setStatus] = useState<LicenseStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const s = await getLicenseStatus();
      setStatus(s);
    } catch (err) {
      console.warn('Failed to load license status:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();

    // Listen for custom window event
    const handleCustomEvent = () => {
      refresh();
    };
    window.addEventListener('recordkar_license_updated', handleCustomEvent);

    // Listen for chrome.runtime messages
    const handleRuntimeMessage = (message: any) => {
      if (message?.type === 'LICENSE_UPDATED') {
        refresh();
      }
    };
    if (typeof chrome !== 'undefined' && chrome.runtime?.onMessage) {
      chrome.runtime.onMessage.addListener(handleRuntimeMessage);
    }

    // Listen for storage changes
    const handleStorageChange = (changes: Record<string, chrome.storage.StorageChange>, areaName: string) => {
      if (areaName === 'local' && (changes.recordkar_license_data || changes.recordkar_install_date)) {
        refresh();
      }
    };
    if (typeof chrome !== 'undefined' && chrome.storage?.onChanged) {
      chrome.storage.onChanged.addListener(handleStorageChange);
    }

    // Periodic refresh for real-time countdown updates
    const timer = setInterval(() => {
      refresh();
    }, 3000);

    return () => {
      clearInterval(timer);
      window.removeEventListener('recordkar_license_updated', handleCustomEvent);
      if (typeof chrome !== 'undefined' && chrome.runtime?.onMessage) {
        chrome.runtime.onMessage.removeListener(handleRuntimeMessage);
      }
      if (typeof chrome !== 'undefined' && chrome.storage?.onChanged) {
        chrome.storage.onChanged.removeListener(handleStorageChange);
      }
    };
  }, [refresh]);

  const activate = useCallback(
    async (key: string) => {
      setIsLoading(true);
      try {
        const result = await activateLicense(key);
        await refresh();
        return result;
      } finally {
        setIsLoading(false);
      }
    },
    [refresh]
  );

  const deactivate = useCallback(async () => {
    setIsLoading(true);
    try {
      await deactivateLicense();
      await refresh();
    } finally {
      setIsLoading(false);
    }
  }, [refresh]);

  const simulateExpired = useCallback(async () => {
    await simulateTrialExpiredForTesting();
    await refresh();
  }, [refresh]);

  const resetTrial = useCallback(async () => {
    await resetTrialForTesting();
    await refresh();
  }, [refresh]);

  return {
    status,
    isLoading,
    activate,
    deactivate,
    refresh,
    openBuyPage: openBuyLicensePage,
    simulateExpired,
    resetTrial,
  };
}
