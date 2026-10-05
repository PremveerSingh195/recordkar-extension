/**
 * Chrome Action Badge and Title helper for recording timer display.
 */

/**
 * Formats elapsed seconds into a compact string suitable for Chrome extension badge:
 * - 0-59s: "0:00", "0:05", "0:59"
 * - 1-9m: "1:05", "9:59" (<= 4 chars)
 * - 10-59m: "10m", "59m" (<= 3 chars)
 * - 60m+: "1h", "2h"
 */
export function formatBadgeTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;

  if (mins < 10) {
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }
  if (mins < 60) {
    return `${mins}m`;
  }
  const hours = Math.floor(mins / 60);
  return `${hours}h`;
}

/**
 * Formats elapsed seconds into full time for action hover tooltip:
 * - < 1h: "MM:SS" (e.g. "02:15")
 * - >= 1h: "H:MM:SS" (e.g. "1:05:30")
 */
export function formatTooltipTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (hours > 0) {
    return `${hours}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Updates extension action badge text, background color, and tooltip title.
 */
export function updateRecordingBadge(seconds: number): void {
  try {
    if (typeof chrome !== 'undefined' && chrome.action) {
      chrome.action.setBadgeBackgroundColor({ color: '#EF4444' });

      // setBadgeTextColor is supported in Chrome 102+
      const actionWithTextColor = chrome.action as unknown as {
        setBadgeTextColor?: (details: { color: string }) => void;
      };
      if (typeof actionWithTextColor.setBadgeTextColor === 'function') {
        actionWithTextColor.setBadgeTextColor({ color: '#FFFFFF' });
      }

      chrome.action.setBadgeText({ text: formatBadgeTime(seconds) });
      chrome.action.setTitle({
        title: `Recording: ${formatTooltipTime(seconds)} (Click extension icon to stop)`,
      });
    }
  } catch (err) {
    console.warn('Failed to update extension action badge:', err);
  }
}

/**
 * Clears extension action badge text and restores the default title.
 */
export function clearRecordingBadge(): void {
  try {
    if (typeof chrome !== 'undefined' && chrome.action) {
      chrome.action.setBadgeText({ text: '' });
      chrome.action.setTitle({ title: 'Screen & Camera Recorder' });
    }
  } catch (err) {
    console.warn('Failed to clear extension action badge:', err);
  }
}
