import { useState, useCallback, useRef, useEffect } from 'react';
import {
  RecordingMode,
  AudioMode,
  RecordingStatus,
  RecordingResult,
  RecorderError,
} from '../types/recording';
import {
  getScreenMediaStream,
  getCameraMediaStream,
  getMicrophoneMediaStream,
  stopMediaStream,
  parseMediaError,
} from '../services/media';
import { setupAudioTracks, AudioMixResult } from '../services/audio';
import { createRecorderService, RecorderService } from '../services/recorder';
import { getStoredPreferences, setRecordingActive } from '../services/storage';
import { closeFloatingCamera } from '../services/floatingCamera';
import { AccurateTimer } from '../services/timerWorker';
import { updateRecordingBadge, clearRecordingBadge } from '../services/badge';
import { minimizeRecorderWindow, restoreRecorderWindow } from '../services/windowManager';
import { playCountdownBeep } from '../services/audioBeep';
import { injectTabCountdown } from '../services/tabCountdown';
import { saveLatestRecording } from '../services/recordingStorage';
import { getLicenseStatus } from '../services/license';

export function useRecorder() {
  const [status, setStatus] = useState<RecordingStatus>('idle');
  const [recordingTime, setRecordingTime] = useState(0);
  const [countdown, setCountdown] = useState(3);
  const [error, setError] = useState<RecorderError | null>(null);
  const [recordingResult, setRecordingResult] = useState<RecordingResult | null>(null);
  const [systemAudioNotice, setSystemAudioNotice] = useState<string | null>(null);
  const [activeCameraStream, setActiveCameraStream] = useState<MediaStream | null>(null);

  // References to active resources for reliable cleanup
  const recorderRef = useRef<RecorderService | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const compositeStreamRef = useRef<MediaStream | null>(null);
  const audioResultRef = useRef<AudioMixResult | null>(null);
  const timerRef = useRef<AccurateTimer | null>(null);
  const cancelCountdownRef = useRef<(() => void) | null>(null);
  const isStoppingRef = useRef(false);

  const currentModeRef = useRef<RecordingMode>('screen');
  const statusRef = useRef<RecordingStatus>('idle');
  statusRef.current = status;

  // Start timer interval using Web Worker to prevent throttling when minimized
  const startTimer = useCallback(() => {
    setRecordingTime(0);
    if (timerRef.current) {
      timerRef.current.stop();
    }
    timerRef.current = new AccurateTimer((seconds) => {
      setRecordingTime(seconds);
      updateRecordingBadge(seconds);
    });
    timerRef.current.start();
  }, []);

  // Clear timer interval
  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      timerRef.current.stop();
      timerRef.current = null;
    }
  }, []);

  // Cancel countdown before recording starts
  const cancelCountdown = useCallback(() => {
    if (cancelCountdownRef.current) {
      cancelCountdownRef.current();
      cancelCountdownRef.current = null;
    }
  }, []);

  // Central stream cleanup
  const cleanupAllStreams = useCallback(() => {
    stopTimer();
    clearRecordingBadge();

    if (audioResultRef.current) {
      audioResultRef.current.cleanup();
      audioResultRef.current = null;
    }

    if (screenStreamRef.current) {
      stopMediaStream(screenStreamRef.current);
      screenStreamRef.current = null;
    }

    if (cameraStreamRef.current) {
      stopMediaStream(cameraStreamRef.current);
      cameraStreamRef.current = null;
    }
    setActiveCameraStream(null);

    if (compositeStreamRef.current) {
      stopMediaStream(compositeStreamRef.current);
      compositeStreamRef.current = null;
    }
  }, [stopTimer]);

  // Stop recording function
  const stopRecording = useCallback(async () => {
    if (isStoppingRef.current || !recorderRef.current) return;
    isStoppingRef.current = true;

    try {
      const result = await recorderRef.current.stop();
      cleanupAllStreams();
      setRecordingResult(result);
      setStatus('stopped');
      statusRef.current = 'stopped';
      clearRecordingBadge();
      await setRecordingActive(false);

      // Save recording to IndexedDB FIRST and wait for completion
      try {
        await saveLatestRecording(result.blob, {
          durationSeconds: result.durationSeconds,
          mode: currentModeRef.current || 'screen',
          timestamp: Date.now(),
          title: `Recording_${new Date().toISOString().slice(0, 10)}`,
        });
      } catch (saveErr) {
        console.warn('Failed to save to IndexedDB:', saveErr);
      }

      // Now tell background service worker to open the video editor tab and close recorder window
      try {
        if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
          await chrome.runtime.sendMessage({ type: 'RECORDING_FINISHED_OPEN_EDITOR' });
        } else if (typeof chrome !== 'undefined' && chrome.tabs?.create) {
          await chrome.tabs.create({ url: chrome.runtime.getURL('editor.html') });
        }
      } catch (openErr) {
        console.warn('Failed to notify background to open editor:', openErr);
        if (typeof chrome !== 'undefined' && chrome.tabs?.create) {
          await chrome.tabs.create({ url: chrome.runtime.getURL('editor.html') });
        }
      }

      // Close the small popup recorder window
      if (typeof window !== 'undefined' && window.close) {
        setTimeout(() => {
          window.close();
        }, 100);
      }
    } catch (err) {
      console.error('Error stopping recording:', err);
      cleanupAllStreams();
      clearRecordingBadge();
      await setRecordingActive(false);
      chrome.runtime?.sendMessage?.({ type: 'RECORDING_STOPPED' });
      await restoreRecorderWindow();
      setError({
        title: 'Recording Stop Error',
        message: 'An error occurred while saving the recording.',
      });
      setStatus('error');
    } finally {
      recorderRef.current = null;
      isStoppingRef.current = false;
    }
  }, [cleanupAllStreams]);

  // Start recording function
  const startRecording = useCallback(
    async (
      mode: RecordingMode,
      audioMode: AudioMode,
      initialCameraStream?: MediaStream | null
    ) => {
      setError(null);
      setSystemAudioNotice(null);

      // Check license / trial status
      const licenseStatus = await getLicenseStatus();
      if (licenseStatus.isExpired) {
        setStatus('idle');
        setError({
          title: `${licenseStatus.trialLabel} Free Trial Expired`,
          message: `Your ${licenseStatus.trialLabel.toLowerCase()} free trial has expired. Please activate your lifetime license key to continue recording.`,
        });
        return;
      }

      setStatus('preparing');
      currentModeRef.current = mode;

      try {
        let videoTrack: MediaStreamTrack | null = null;
        let audioTrack: MediaStreamTrack | null = null;

        const needSystemAudio = audioMode === 'system' || audioMode === 'system-microphone';

        // 1. Acquire media based on recording mode
        if (mode === 'screen') {
          const screenStream = await getScreenMediaStream(needSystemAudio);
          screenStreamRef.current = screenStream;

          videoTrack = screenStream.getVideoTracks()[0] || null;
          if (!videoTrack) {
            throw new Error('No video track found in screen capture.');
          }

          // Handle user clicking "Stop sharing" on Chrome's native bar
          videoTrack.onended = () => {
            stopRecording();
          };

          // Setup audio
          const audioResult = await setupAudioTracks(audioMode, screenStream);
          audioResultRef.current = audioResult;
          audioTrack = audioResult.audioTrack;

          if (needSystemAudio && !audioResult.hasSystemAudio) {
            setSystemAudioNotice(
              'System audio was not detected. Your system/tab might not support system audio capture, or the "Share audio" option was not checked.'
            );
          }
        } else if (mode === 'screen-camera') {
          // Capture screen
          const screenStream = await getScreenMediaStream(needSystemAudio);
          screenStreamRef.current = screenStream;

          // Capture or reuse camera
          let cameraStream = initialCameraStream;
          if (
            !cameraStream ||
            !cameraStream.active ||
            !cameraStream.getVideoTracks().some((t) => t.readyState === 'live')
          ) {
            cameraStream = await getCameraMediaStream();
          }
          cameraStreamRef.current = cameraStream;
          setActiveCameraStream(cameraStream);

          // Handle native stop sharing
          const screenVideoTrack = screenStream.getVideoTracks()[0];
          if (screenVideoTrack) {
            screenVideoTrack.onended = () => {
              stopRecording();
            };
          }

          // Setup audio
          const audioResult = await setupAudioTracks(audioMode, screenStream);
          audioResultRef.current = audioResult;
          audioTrack = audioResult.audioTrack;

          if (needSystemAudio && !audioResult.hasSystemAudio) {
            setSystemAudioNotice(
              'System audio was not detected in screen capture. Continuing with microphone audio.'
            );
          }

          // Directly record screenStream (which naturally captures the floating camera bubble anywhere on screen!)
          videoTrack = screenStream.getVideoTracks()[0] || null;

          if (!videoTrack) {
            throw new Error('Failed to create screen video track.');
          }
        } else if (mode === 'camera') {
          // Camera only
          let cameraStream = initialCameraStream;
          if (
            !cameraStream ||
            !cameraStream.active ||
            !cameraStream.getVideoTracks().some((t) => t.readyState === 'live')
          ) {
            cameraStream = await getCameraMediaStream();
          }
          cameraStreamRef.current = cameraStream;
          setActiveCameraStream(cameraStream);

          videoTrack = cameraStream.getVideoTracks()[0] || null;
          if (!videoTrack) {
            throw new Error('No camera video track available.');
          }

          if (audioMode !== 'none') {
            const micStream = await getMicrophoneMediaStream();
            audioTrack = micStream.getAudioTracks()[0] || null;
            // Store reference to clean up
            const audioResult: AudioMixResult = {
              audioTrack,
              audioContext: null,
              cleanup: () => stopMediaStream(micStream),
              hasSystemAudio: false,
            };
            audioResultRef.current = audioResult;
          }
        }

        if (!videoTrack) {
          throw new Error('Could not acquire video track for recording.');
        }

        // Combine tracks into single recorded MediaStream
        const tracksToRecord: MediaStreamTrack[] = [videoTrack];
        if (audioTrack) {
          tracksToRecord.push(audioTrack);
        }

        const recordStream = new MediaStream(tracksToRecord);
        compositeStreamRef.current = recordStream;

        // 2. Display 3, 2, 1 Countdown before recording starts
        setStatus('countdown');
        setCountdown(3);
        playCountdownBeep(false);

        const tabCountdown = await injectTabCountdown();

        await new Promise<void>((resolve, reject) => {
          let step = 3;
          let timer: number | null = null;

          cancelCountdownRef.current = () => {
            if (timer !== null) clearInterval(timer);
            tabCountdown.cancel();
            reject(new Error('COUNTDOWN_CANCELLED'));
          };

          timer = window.setInterval(() => {
            step--;
            if (step > 0) {
              setCountdown(step);
              playCountdownBeep(false);
            } else {
              if (timer !== null) clearInterval(timer);
              cancelCountdownRef.current = null;
              playCountdownBeep(true);
              resolve();
            }
          }, 1000);
        });

        // 3. Initialize and start MediaRecorder with preferred format
        const recorder = createRecorderService();
        recorderRef.current = recorder;
        const prefs = await getStoredPreferences();
        const preferredFmt = prefs.preferredFormat === 'webm' ? 'webm' : 'mp4';
        recorder.start(recordStream, preferredFmt);

        // 4. Start non-throttled accurate timer & update badge
        startTimer();
        await setRecordingActive(true);
        chrome.runtime?.sendMessage?.({
          type: 'RECORDING_STARTED',
        });

        setStatus('recording');
        statusRef.current = 'recording';

        // 5. Automatically minimize recorder window so it doesn't obstruct screen
        await minimizeRecorderWindow();
      } catch (err) {
        cleanupAllStreams();
        closeFloatingCamera();
        clearRecordingBadge();
        await setRecordingActive(false);
        await restoreRecorderWindow();

        if (err instanceof Error && err.message === 'COUNTDOWN_CANCELLED') {
          setStatus('idle');
          return;
        }

        const parsed = parseMediaError(
          err,
          mode === 'camera' ? 'camera' : 'screen'
        );
        setError(parsed);
        setStatus('idle');
      }
    },
    [cleanupAllStreams, startTimer, stopRecording]
  );

  // Listen for stop recording message from background service worker and click events from content scripts
  useEffect(() => {
    if (typeof chrome === 'undefined' || !chrome.runtime?.onMessage) return;

    const handleMessage = (message: any) => {
      if (message?.type === 'STOP_RECORDING') {
        stopRecording();
      }
    };

    chrome.runtime.onMessage.addListener(handleMessage);
    return () => {
      chrome.runtime.onMessage.removeListener(handleMessage);
    };
  }, [stopRecording]);

  // Reset to initial state for a new recording
  const resetRecording = useCallback(async () => {
    if (recordingResult?.url) {
      try {
        URL.revokeObjectURL(recordingResult.url);
      } catch (err) {
        console.warn('Failed to revoke object URL:', err);
      }
    }

    cleanupAllStreams();
    clearRecordingBadge();
    await setRecordingActive(false);
    setRecordingResult(null);
    setError(null);
    setSystemAudioNotice(null);
    setRecordingTime(0);
    setStatus('idle');
  }, [cleanupAllStreams, recordingResult]);

  // Clean up on component unmount
  useEffect(() => {
    return () => {
      cleanupAllStreams();
      clearRecordingBadge();
      setRecordingActive(false);
      if (recordingResult?.url) {
        URL.revokeObjectURL(recordingResult.url);
      }
    };
  }, [cleanupAllStreams, recordingResult]);

  return {
    status,
    recordingTime,
    countdown,
    cancelCountdown,
    error,
    recordingResult,
    systemAudioNotice,
    activeCameraStream,
    startRecording,
    stopRecording,
    resetRecording,
  };
}
