import { RecorderError } from '../types/recording';

/**
 * Checks if screen capture API is supported.
 */
export function isScreenCaptureSupported(): boolean {
  return Boolean(
    typeof navigator !== 'undefined' &&
    navigator.mediaDevices &&
    typeof navigator.mediaDevices.getDisplayMedia === 'function'
  );
}

/**
 * Checks if camera/mic getUserMedia is supported.
 */
export function isUserMediaSupported(): boolean {
  return Boolean(
    typeof navigator !== 'undefined' &&
    navigator.mediaDevices &&
    typeof navigator.mediaDevices.getUserMedia === 'function'
  );
}

/**
 * Acquires screen capture stream for entire screen only.
 * Uses chrome.desktopCapture with only ['screen'] sources so Chrome displays
 * ONLY the "Entire Screen" option in the picker (hiding tabs and windows).
 * Falls back to getDisplayMedia configured for monitor surface.
 */
export async function getScreenMediaStream(captureSystemAudio: boolean): Promise<MediaStream> {
  // 1. Enforce Entire Screen via Chrome desktopCapture API if available
  if (
    typeof chrome !== 'undefined' &&
    chrome.desktopCapture &&
    typeof chrome.desktopCapture.chooseDesktopMedia === 'function'
  ) {
    try {
      const stream = await new Promise<MediaStream>((resolve, reject) => {
        // Supplying ONLY 'screen' removes 'window' and 'tab' options completely from Chrome's picker
        const sources = captureSystemAudio ? ['screen', 'audio'] : ['screen'];

        chrome.desktopCapture.chooseDesktopMedia(sources, async (streamId, options) => {
          if (!streamId) {
            reject(new DOMException('Permission denied', 'NotAllowedError'));
            return;
          }

          try {
            // Attempt with desktop audio if requested and permitted
            if (captureSystemAudio && options?.canRequestAudioTrack) {
              try {
                const s = await navigator.mediaDevices.getUserMedia({
                  audio: {
                    mandatory: {
                      chromeMediaSource: 'desktop',
                      chromeMediaSourceId: streamId,
                    },
                  } as any,
                  video: {
                    mandatory: {
                      chromeMediaSource: 'desktop',
                      chromeMediaSourceId: streamId,
                      maxFrameRate: 60,
                    },
                  } as any,
                });
                resolve(s);
                return;
              } catch (audioErr) {
                console.warn('Desktop audio capture not supported by system, falling back to video only:', audioErr);
              }
            }

            // Capture video stream for the selected entire screen
            const s = await navigator.mediaDevices.getUserMedia({
              audio: false,
              video: {
                mandatory: {
                  chromeMediaSource: 'desktop',
                  chromeMediaSourceId: streamId,
                  maxFrameRate: 60,
                },
              } as any,
            });
            resolve(s);
          } catch (gumErr) {
            reject(gumErr);
          }
        });
      });

      return stream;
    } catch (err: any) {
      // If user cancelled selection, rethrow immediately
      if (err instanceof DOMException && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')) {
        throw err;
      }
      console.warn('chrome.desktopCapture failed, falling back to getDisplayMedia:', err);
    }
  }

  // 2. Standard getDisplayMedia fallback: hint and require Entire Screen (monitor)
  if (!isScreenCaptureSupported()) {
    throw new Error('Screen capture is not supported in this browser environment.');
  }

  const displayMediaOptions: any = {
    video: {
      displaySurface: 'monitor',
      frameRate: { ideal: 30, max: 60 },
    },
    audio: captureSystemAudio ? { systemAudio: 'include' } : false,
    selfBrowserSurface: 'exclude',
    surfaceSwitching: 'exclude',
    systemAudio: captureSystemAudio ? 'include' : 'exclude',
  };

  const stream = await (navigator.mediaDevices as any).getDisplayMedia(displayMediaOptions);

  // Validate that the user chose Entire Screen
  const [videoTrack] = stream.getVideoTracks();
  const settings = videoTrack?.getSettings?.();
  if (settings?.displaySurface && settings.displaySurface !== 'monitor') {
    stopMediaStream(stream);
    throw new Error('Only entire screen recording is supported. Please select "Entire screen" to record.');
  }

  return stream;
}

/**
 * Acquires camera video stream.
 */
export async function getCameraMediaStream(): Promise<MediaStream> {
  if (!isUserMediaSupported()) {
    throw new Error('Camera access is not supported in this browser.');
  }

  return await navigator.mediaDevices.getUserMedia({
    video: {
      width: { ideal: 1280 },
      height: { ideal: 720 },
      facingMode: 'user',
    },
    audio: false,
  });
}

/**
 * Acquires microphone audio stream.
 */
export async function getMicrophoneMediaStream(): Promise<MediaStream> {
  if (!isUserMediaSupported()) {
    throw new Error('Microphone access is not supported in this browser.');
  }

  return await navigator.mediaDevices.getUserMedia({
    video: false,
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    },
  });
}

/**
 * Safely stops all tracks in a MediaStream.
 */
export function stopMediaStream(stream: MediaStream | null | undefined): void {
  if (!stream) return;
  stream.getTracks().forEach((track) => {
    try {
      track.stop();
    } catch (err) {
      console.warn('Error stopping track:', err);
    }
  });
}

/**
 * Translates native browser errors into friendly user-facing messages.
 */
export function parseMediaError(error: unknown, context: 'screen' | 'camera' | 'microphone' | 'recording'): RecorderError {
  if (error instanceof DOMException) {
    if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
      if (context === 'camera') {
        return {
          title: 'Camera Access Denied',
          message: 'Camera access was denied. Please allow camera access in Chrome and try again.',
        };
      }
      if (context === 'microphone') {
        return {
          title: 'Microphone Access Denied',
          message: 'Microphone access was denied. Please allow microphone access in Chrome and try again.',
        };
      }
      if (context === 'screen') {
        return {
          title: 'Screen Sharing Cancelled',
          message: 'Screen capture permission was denied or cancelled.',
        };
      }
    }

    if (error.name === 'AbortError') {
      return {
        title: 'Selection Cancelled',
        message: 'The screen or device selection was cancelled.',
      };
    }

    if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
      return {
        title: 'Device Not Found',
        message: `No ${context === 'camera' ? 'camera' : 'microphone'} device was found on your computer.`,
      };
    }

    if (error.name === 'NotReadableError' || error.name === 'TrackStartError') {
      return {
        title: 'Device In Use',
        message: `The ${context} is already in use by another application or tab.`,
      };
    }
  }

  const message = error instanceof Error ? error.message : String(error);
  return {
    title: 'Recording Error',
    message: message || 'An unexpected error occurred while preparing the recording.',
  };
}
