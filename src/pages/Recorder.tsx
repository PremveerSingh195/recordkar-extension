import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  RecordingMode,
  AudioMode,
  RecordingStatus,
  RecorderError,
} from '../types/recording';
import { getStoredPreferences, saveStoredPreferences } from '../services/storage';
import { RecordingModeSelector } from '../components/RecordingModeSelector';
import { AudioSelector } from '../components/AudioSelector';
import { StartRecordingButton } from '../components/StartRecordingButton';
import { RecordingControls } from '../components/RecordingControls';
import { CameraPreview } from '../components/CameraPreview';
import { useCamera } from '../hooks/useCamera';
import { openFloatingCamera, isFloatingCameraActive } from '../services/floatingCamera';
import { CountdownView } from '../components/CountdownView';
import { AlertTriangle, AlertCircle, Upload, Loader2 } from 'lucide-react';
import { saveLatestRecording } from '../services/recordingStorage';

interface RecorderPageProps {
  status: RecordingStatus;
  recordingTime: number;
  countdown: number;
  error: RecorderError | null;
  systemNotice: string | null;
  activeCameraStream?: MediaStream | null;
  onStartRecording: (
    mode: RecordingMode,
    audio: AudioMode,
    cameraStream?: MediaStream | null
  ) => void;
  onStopRecording: () => void;
  onCancelCountdown: () => void;
}

export const RecorderPage: React.FC<RecorderPageProps> = ({
  status,
  recordingTime,
  countdown,
  error,
  systemNotice,
  activeCameraStream,
  onStartRecording,
  onStopRecording,
  onCancelCountdown,
}) => {
  const [recordingMode, setRecordingMode] = useState<RecordingMode>('screen');
  const [audioMode, setAudioMode] = useState<AudioMode>('microphone');
  const [isInitializing, setIsInitializing] = useState(true);
  const [isImporting, setIsImporting] = useState(false);
  const deviceVideoInputRef = useRef<HTMLInputElement>(null);

  const {
    cameraStream,
    isLoading: isCameraLoading,
    cameraError,
    startCamera,
    stopCamera,
  } = useCamera();

  // Load preferences from chrome.storage on initial mount
  useEffect(() => {
    let isMounted = true;
    getStoredPreferences().then((prefs) => {
      if (isMounted) {
        setRecordingMode(prefs.recordingMode);
        setAudioMode(prefs.audioMode);
        setIsInitializing(false);
      }
    });

    return () => {
      isMounted = false;
    };
  }, []);

  // Sync camera stream for preview if mode requires camera
  useEffect(() => {
    if (isInitializing) return;

    if (status === 'recording') {
      // During active recording, only stop camera if recording in screen-only mode
      if (recordingMode === 'screen') {
        stopCamera();
      }
      return;
    }

    if (recordingMode === 'screen-camera' || recordingMode === 'camera') {
      startCamera();
    } else {
      stopCamera();
    }
  }, [recordingMode, status, isInitializing, startCamera, stopCamera]);

  const handleModeChange = useCallback((mode: RecordingMode) => {
    setRecordingMode(mode);
    saveStoredPreferences({ recordingMode: mode });

    // In camera-only mode, if system audio was chosen, fall back to microphone
    if (mode === 'camera' && (audioMode === 'system' || audioMode === 'system-microphone')) {
      setAudioMode('microphone');
      saveStoredPreferences({ audioMode: 'microphone' });
    }
  }, [audioMode]);

  const handleAudioChange = useCallback((audio: AudioMode) => {
    setAudioMode(audio);
    saveStoredPreferences({ audioMode: audio });
  }, []);

  const handleDeviceVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('video/') && !/\.(mp4|webm|mov|mkv|avi|m4v|ogv)$/i.test(file.name)) {
      alert('Please select a valid video file (.mp4, .webm, .mov, .mkv, etc.).');
      return;
    }

    setIsImporting(true);
    try {
      const url = URL.createObjectURL(file);
      const tempVideo = document.createElement('video');
      tempVideo.preload = 'metadata';
      tempVideo.src = url;

      const duration = await new Promise<number>((resolve) => {
        tempVideo.onloadedmetadata = () => {
          const d = tempVideo.duration;
          resolve(d && isFinite(d) ? d : 10);
        };
        tempVideo.onerror = () => resolve(10);
        setTimeout(() => resolve(10), 2500);
      });
      URL.revokeObjectURL(url);

      const title = file.name.replace(/\.[^/.]+$/, '');

      await saveLatestRecording(file, {
        durationSeconds: Math.round(duration),
        mode: 'uploaded',
        timestamp: Date.now(),
        title,
      });

      if (typeof chrome !== 'undefined' && chrome.tabs?.create) {
        await chrome.tabs.create({ url: chrome.runtime.getURL('editor.html') });
      } else if (typeof window !== 'undefined') {
        window.open('editor.html', '_blank');
      }

      if (typeof window !== 'undefined' && window.close) {
        setTimeout(() => {
          window.close();
        }, 150);
      }
    } catch (err) {
      console.error('Failed to import device video:', err);
      alert('Failed to load video file. Please try again.');
    } finally {
      setIsImporting(false);
      if (deviceVideoInputRef.current) {
        deviceVideoInputRef.current.value = '';
      }
    }
  };

  const handleStart = async () => {
    // If running in a transient popup bubble, open persistent window so Chrome doesn't close on screen share
    try {
      if (typeof chrome !== 'undefined' && chrome.extension?.getViews) {
        const isPopup = chrome.extension.getViews({ type: 'popup' }).includes(window);
        if (isPopup && chrome.windows?.create) {
          chrome.windows.create({
            url: chrome.runtime.getURL('index.html'),
            type: 'popup',
            width: 440,
            height: 660,
            focused: true,
          });
          window.close();
          return;
        }
      }
    } catch (err) {
      console.warn('Popup check error:', err);
    }

    let streamToPass = cameraStream;

    // In Screen + Camera mode, automatically pop out the floating camera bubble by default!
    if (recordingMode === 'screen-camera') {
      if (
        !streamToPass ||
        !streamToPass.active ||
        !streamToPass.getVideoTracks().some((t) => t.readyState === 'live')
      ) {
        streamToPass = await startCamera();
      }

      if (streamToPass && !isFloatingCameraActive()) {
        try {
          await openFloatingCamera(streamToPass);
        } catch (err) {
          console.warn('Could not auto-open floating camera bubble:', err);
        }
      }
    } else if (recordingMode === 'screen') {
      stopCamera();
    }

    onStartRecording(recordingMode, audioMode, streamToPass);
  };

  // Dedicated Countdown view before recording starts
  if (status === 'countdown') {
    return <CountdownView countdown={countdown} onCancel={onCancelCountdown} />;
  }

  // Dedicated Recording view when recording is active
  if (status === 'recording') {
    return (
      <RecordingControls
        durationSeconds={recordingTime}
        mode={recordingMode}
        audioMode={audioMode}
        cameraStream={activeCameraStream}
        onStop={onStopRecording}
        systemNotice={systemNotice}
      />
    );
  }

  return (
    <div className="p-5 space-y-4">

      {/* Error Banner */}
      {error && (
        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
          <div>
            <p className="font-semibold text-rose-900">{error.title}</p>
            <p className="mt-0.5 text-rose-700 leading-normal">{error.message}</p>
          </div>
        </div>
      )}

      {/* Recording Mode Selector */}
      <RecordingModeSelector
        selectedMode={recordingMode}
        onChange={handleModeChange}
        disabled={status === 'preparing' || isInitializing}
      />

      {/* Camera Live Preview (Screen+Camera or Camera) */}
      {(recordingMode === 'screen-camera' || recordingMode === 'camera') && (
        <CameraPreview
          stream={cameraStream}
          mode={recordingMode}
          isLoading={isCameraLoading}
          error={cameraError}
          onRetry={startCamera}
        />
      )}

      {/* Audio Selector */}
      <AudioSelector
        selectedAudio={audioMode}
        recordingMode={recordingMode}
        onChange={handleAudioChange}
        disabled={status === 'preparing' || isInitializing}
      />


      {/* Start Recording Button */}
      <div className="pt-1">
        <StartRecordingButton
          onClick={handleStart}
          isLoading={status === 'preparing'}
          disabled={isInitializing || isImporting}
        />
      </div>

      {/* Or Edit Video from Device */}
      <div className="space-y-2">
        <div className="relative flex py-0.5 items-center">
          <div className="flex-grow border-t border-slate-200" />
          <span className="flex-shrink mx-2 text-[10px] uppercase font-bold text-slate-400 tracking-wider">or</span>
          <div className="flex-grow border-t border-slate-200" />
        </div>

        <button
          type="button"
          onClick={() => deviceVideoInputRef.current?.click()}
          disabled={status === 'preparing' || isImporting}
          className="w-full py-2.5 px-3 rounded-xl border border-dashed border-slate-300 hover:border-indigo-400 hover:bg-indigo-50/50 active:scale-[0.99] text-slate-700 hover:text-indigo-900 font-semibold text-xs flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
        >
          {isImporting ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600" />
              <span>Opening Video in Studio...</span>
            </>
          ) : (
            <>
              <Upload className="w-3.5 h-3.5 text-indigo-600" />
              <span>Edit Video from Device Storage</span>
            </>
          )}
        </button>
        <input
          ref={deviceVideoInputRef}
          type="file"
          accept="video/*,.mp4,.webm,.mov,.mkv,.avi,.m4v"
          onChange={handleDeviceVideoUpload}
          className="hidden"
        />
      </div>

      {/* Subtle popup hint if in small extension popup */}
      <div className="flex items-center justify-center text-center">
        <p className="text-[10px] text-slate-400 flex items-center gap-1">
          <AlertTriangle className="w-3 h-3 text-slate-400" />
          Tip: You can expand to a full tab using the icon at the top right.
        </p>
      </div>
    </div>
  );
};
