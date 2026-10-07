import { useState, useCallback, useEffect } from 'react';
import { Header } from './components/Header';
import { RecorderPage } from './pages/Recorder';
import { PermissionsPage } from './pages/Permissions';
import { useRecorder } from './hooks/useRecorder';
import { useLicense } from './hooks/useLicense';
import { LicenseGate } from './components/LicenseGate';
import { LicenseModal } from './components/LicenseModal';
import { RecordingMode, AudioMode } from './types/recording';
import { VideoEditor } from './pages/VideoEditor';
import { ErrorBoundary } from './components/ErrorBoundary';
import { centerRecorderWindow } from './services/windowManager';
import { Loader2 } from 'lucide-react';

export function App() {
  const [isPermissionRequest, setIsPermissionRequest] = useState(false);
  const [isLicenseModalOpen, setIsLicenseModalOpen] = useState(false);

  const {
    status: licenseStatus,
    isLoading: isLicenseLoading,
    activate,
    deactivate,
    simulateExpired,
    resetTrial,
  } = useLicense();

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

  // Check if user recently opened checkout and reopened extension to enter key
  useEffect(() => {
    const checkOpenLicenseOnLaunch = async () => {
      try {
        if (typeof chrome !== 'undefined' && chrome.storage?.local) {
          const res = await chrome.storage.local.get('recordkar_open_license_on_launch');
          if (res?.recordkar_open_license_on_launch) {
            setIsLicenseModalOpen(true);
            await chrome.storage.local.remove('recordkar_open_license_on_launch');
          }
        } else if (typeof window !== 'undefined') {
          if (localStorage.getItem('recordkar_open_license_on_launch') === 'true') {
            setIsLicenseModalOpen(true);
            localStorage.removeItem('recordkar_open_license_on_launch');
          }
        }
      } catch (err) {
        console.warn('Failed to check license on launch flag:', err);
      }
    };

    checkOpenLicenseOnLaunch();
  }, []);

  if (isEditorRoute) {
    return (
      <ErrorBoundary>
        <VideoEditor />
      </ErrorBoundary>
    );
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
      initialCameraStream?: MediaStream | null
    ) => {
      // Guard against starting recording if trial expired and not activated
      if (licenseStatus && licenseStatus.isExpired) {
        setIsLicenseModalOpen(true);
        return;
      }
      startRecording(mode, audio, initialCameraStream);
    },
    [startRecording, licenseStatus]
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

  const isExpired = licenseStatus ? licenseStatus.isExpired : false;

  return (
    <div className="min-h-screen bg-slate-100/70 flex items-center justify-center p-0 sm:p-4">
      <main className="w-full max-w-[420px] min-h-[520px] bg-white rounded-none sm:rounded-2xl shadow-none sm:shadow-xl sm:border border-slate-200/90 overflow-hidden flex flex-col justify-between">
        <div>
          <Header
            isRecording={status === 'recording'}
            licenseStatus={licenseStatus}
            onOpenLicenseModal={() => setIsLicenseModalOpen(true)}
          />

          {isLicenseLoading && !licenseStatus ? (
            <div className="p-10 flex flex-col items-center justify-center min-h-[400px] text-center space-y-3">
              <Loader2 className="w-8 h-8 text-rose-500 animate-spin" />
              <p className="text-xs text-slate-400">Loading RecordKar...</p>
            </div>
          ) : isExpired ? (
            <LicenseGate
              onActivate={activate}
              onResetTrialForTesting={resetTrial}
            />
          ) : status === 'stopped' ? (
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

        <footer className="px-5 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
          <span>v1.0.4</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsLicenseModalOpen(true)}
              className="hover:text-slate-600 transition cursor-pointer underline text-[10px]"
            >
              {licenseStatus?.isLifetime
                ? 'License Active'
                : licenseStatus?.isTrial
                ? `${licenseStatus.formattedTimeLeft} trial left`
                : 'Activate License'}
            </button>
            <span>•</span>
            <span>RecordKar</span>
          </div>
        </footer>
      </main>

      {/* License / Activation Modal */}
      <LicenseModal
        isOpen={isLicenseModalOpen}
        onClose={() => setIsLicenseModalOpen(false)}
        status={licenseStatus}
        onActivate={activate}
        onDeactivate={deactivate}
        onSimulateExpired={simulateExpired}
        onResetTrial={resetTrial}
      />
    </div>
  );
}

export default App;
