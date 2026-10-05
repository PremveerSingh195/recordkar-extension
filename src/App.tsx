import { useState, useCallback, useEffect } from 'react';
import { Header } from './components/Header';
import { RecorderPage } from './pages/Recorder';
import { PermissionsPage } from './pages/Permissions';
import { useRecorder } from './hooks/useRecorder';
import { RecordingMode, AudioMode, ZoomRecordingStyle } from './types/recording';
import { VideoEditor } from './pages/VideoEditor';
import { centerRecorderWindow } from './services/windowManager';

export function App() {
  const [isPermissionRequest, setIsPermissionRequest] = useState(false);

  // Check if viewing the video editing route
  const isEditorRoute =
    typeof window !== 'undefined' &&
    (window.location.search.includes('route=editor') ||
      window.location.pathname.endsWith('editor.html') ||
      window.location.hash.includes('editor'));

  useEffect(() => {
    if (!isEditorRoute) {
      centerRecorderWindow();
    }
    if (typeof window !== 'undefined' && window.location.search.includes('request=camera')) {
      setIsPermissionRequest(true);
    }
  }, [isEditorRoute]);

  if (isEditorRoute) {
    return <VideoEditor />;
  }

  const {
    status,
    recordingTime,
    countdown,
    cancelCountdown,
    error,
    systemAudioNotice,
    activeCameraStream,
    startRecording,
    stopRecording,
  } = useRecorder();

  const handleStart = useCallback(
    (
      mode: RecordingMode,
      audio: AudioMode,
      initialCameraStream?: MediaStream | null,
      zoomStyle: ZoomRecordingStyle = 'zoom'
    ) => {
      startRecording(mode, audio, initialCameraStream, zoomStyle);
    },
    [startRecording]
  );

  if (isPermissionRequest) {
    return (
      <PermissionsPage
        onContinue={() => {
          setIsPermissionRequest(false);
          // Remove query parameter from URL without page reload
          window.history.replaceState({}, document.title, window.location.pathname);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-100/70 flex items-center justify-center p-0 sm:p-4">
      <main className="w-full max-w-[420px] min-h-[520px] bg-white rounded-none sm:rounded-2xl shadow-none sm:shadow-xl sm:border border-slate-200/90 overflow-hidden flex flex-col justify-between">
        <div>
          <Header isRecording={status === 'recording'} />

          {status === 'stopped' ? (
            <div className="p-10 flex flex-col items-center justify-center min-h-[400px] text-center space-y-4">
              <div className="w-10 h-10 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin" />
              <div>
                <p className="text-sm font-semibold text-slate-800">Opening Video Editor...</p>
                <p className="text-xs text-slate-400 mt-1">Directing to full studio editing page</p>
              </div>
            </div>
          ) : (
            <RecorderPage
              status={status}
              recordingTime={recordingTime}
              countdown={countdown}
              error={error}
              systemNotice={systemAudioNotice}
              activeCameraStream={activeCameraStream}
              onStartRecording={handleStart}
              onStopRecording={stopRecording}
              onCancelCountdown={cancelCountdown}
            />
          )}
        </div>

        {/* Footer info */}
        <footer className="px-5 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
          <span>v1.0.0</span>
          <span>Screen & Camera Recorder</span>
        </footer>
      </main>
    </div>
  );
}

export default App;
