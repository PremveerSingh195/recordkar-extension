import React from 'react';
import { Video, ExternalLink, Crown, Sparkles, AlertCircle } from 'lucide-react';
import { LicenseStatus } from '../services/license';

interface HeaderProps {
  isRecording?: boolean;
  licenseStatus?: LicenseStatus | null;
  onOpenLicenseModal?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  isRecording,
  licenseStatus,
  onOpenLicenseModal,
}) => {
  const handleOpenInTab = () => {
    if (typeof chrome !== 'undefined' && chrome.tabs?.create) {
      chrome.tabs.create({ url: chrome.runtime.getURL('index.html') });
      window.close();
    } else {
      window.open(window.location.href, '_blank');
    }
  };

  return (
    <header className="flex items-center justify-between px-5 py-3.5 bg-white border-b border-slate-200/80">
      <div className="flex items-center space-x-2.5">
        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-rose-50 text-rose-600">
          <Video className="w-4 h-4" />
        </div>
        <div>
          <div className="flex items-center gap-1.5">
            <h1 className="text-sm font-semibold text-slate-800 leading-tight">
              RecordKar
            </h1>
            {licenseStatus?.isLifetime && (
              <button
                type="button"
                onClick={onOpenLicenseModal}
                title="Lifetime Pro License Active"
                className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[10px] font-semibold hover:bg-emerald-100 transition cursor-pointer"
              >
                <Crown className="w-2.5 h-2.5 text-emerald-600 fill-emerald-600" />
                <span>Pro</span>
              </button>
            )}
            {licenseStatus && !licenseStatus.isLifetime && licenseStatus.isTrial && (
              <button
                type="button"
                onClick={onOpenLicenseModal}
                title="Free trial active — click to view or upgrade"
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/80 text-[10px] font-medium hover:bg-indigo-100 transition cursor-pointer"
              >
                <Sparkles className="w-2.5 h-2.5 text-indigo-500" />
                <span>{licenseStatus.formattedTimeLeft} trial</span>
              </button>
            )}
            {licenseStatus && licenseStatus.isExpired && (
              <button
                type="button"
                onClick={onOpenLicenseModal}
                title="Trial expired — click to activate license"
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-semibold hover:bg-rose-100 transition cursor-pointer animate-pulse"
              >
                <AlertCircle className="w-2.5 h-2.5 text-rose-600" />
                <span>Expired</span>
              </button>
            )}
          </div>
          <p className="text-[11px] text-slate-500 font-medium">
            {isRecording ? (
              <span className="text-rose-600 font-semibold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-600 animate-pulse" />
                Live Recording
              </span>
            ) : (
              'Local & Private'
            )}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1">
        {onOpenLicenseModal && (
          <button
            type="button"
            onClick={onOpenLicenseModal}
            title={licenseStatus?.isLifetime ? 'Manage Pro License' : 'Upgrade to Lifetime License'}
            className="p-1.5 rounded-md text-slate-400 hover:text-amber-600 hover:bg-amber-50/60 transition-colors"
          >
            <Crown className="w-4 h-4" />
          </button>
        )}

        <button
          onClick={handleOpenInTab}
          title="Open in standalone tab / window"
          aria-label="Open in standalone tab or window"
          className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
        >
          <ExternalLink className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};

