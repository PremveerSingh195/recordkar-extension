/**
 * Saves a video blob to disk.
 * When askWhereToSave is true, it prompts the user with the native OS file picker
 * dialog (via File System Access API showSaveFilePicker or chrome.downloads with saveAs: true)
 * allowing the user to select the exact folder / directory and filename on their computer.
 */

export async function saveVideoFile(
  blob: Blob,
  filename: string,
  askWhereToSave: boolean = true
): Promise<boolean> {
  const ext = filename.split('.').pop()?.toLowerCase() || 'mp4';
  const MIME_BY_EXT: Record<string, string> = {
    mp4: 'video/mp4',
    webm: 'video/webm',
    mkv: 'video/x-matroska',
    mov: 'video/quicktime',
    avi: 'video/x-msvideo',
  };
  // W3C File System Access API strictly forbids parameters (like ';codecs=...') in accept keys.
  // Use a canonical, clean MIME type matching the extension.
  const mimeType = MIME_BY_EXT[ext] || (ext === 'webm' ? 'video/webm' : 'video/mp4');


  // Option 1: File System Access API (Native OS Save Dialog with Folder Browser)
  if (
    askWhereToSave &&
    typeof window !== 'undefined' &&
    typeof (window as any).showSaveFilePicker === 'function'
  ) {
    try {
      const handle = await (window as any).showSaveFilePicker({
        suggestedName: filename,
        types: [
          {
            description: `${ext.toUpperCase()} Video File (*.${ext})`,
            accept: {
              [mimeType]: [`.${ext}`],
            },
          },
        ],
      });
      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();
      return true;
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        // User deliberately clicked Cancel in the native file picker dialog
        return false;
      }
      console.warn('Native showSaveFilePicker failed, trying chrome.downloads:', err);
    }
  }

  // Option 2: Chrome Extension Downloads API with saveAs: true (prompts for destination)
  const objectUrl = URL.createObjectURL(blob);
  if (typeof chrome !== 'undefined' && chrome.downloads?.download) {
    try {
      await chrome.downloads.download({
        url: objectUrl,
        filename,
        saveAs: askWhereToSave,
      });
      setTimeout(() => URL.revokeObjectURL(objectUrl), 30000);
      return true;
    } catch (err: any) {
      console.warn('chrome.downloads failed, using anchor download:', err);
    }
  }

  // Option 3: Fallback DOM anchor download
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(objectUrl);
  }, 1000);
  return true;
}
