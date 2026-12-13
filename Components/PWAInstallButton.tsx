import { useState } from 'react';
import { Download, FileArchive, Package, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'menu';
}

export function PWAInstallButton({ variant = 'header' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [showModal, setShowModal] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const isFileProtocol = typeof window !== 'undefined' && window.location.protocol === 'file:';
  const isCapacitorNative =
    typeof window !== 'undefined' &&
    Boolean((window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.());

  if (isInstalled || isFileProtocol || isCapacitorNative) {
    return null;
  }

  const handleDownloadAndroidProject = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      const res = await fetch('/Apex-Canyon-3D-Android-Project.zip');
      if (!res.ok) throw new Error('Download unavailable');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'Apex-Canyon-3D-Android-Project.zip';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch {
      const link = document.createElement('a');
      link.href = '/Apex-Canyon-3D-Android-Project.zip';
      link.download = 'Apex-Canyon-3D-Android-Project.zip';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      setDownloading(false);
    }
  };

  const handlePrimaryClick = () => {
    if (isInstallable && variant === 'header') {
      void install();
    } else {
      setShowModal(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handlePrimaryClick}
        className={
          variant === 'menu'
            ? 'flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-emerald-400/40 bg-[#081a14] px-4 py-2.5 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/20 hover:text-white whitespace-nowrap shrink-0 sm:text-sm'
            : 'flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/14 bg-[#080c14]/90 px-3.5 py-2 text-xs font-semibold text-emerald-300 shadow-lg transition-colors hover:border-emerald-400/55 hover:text-white whitespace-nowrap shrink-0'
        }
      >
        <Package className="h-4 w-4 shrink-0" />
        <span>{isInstallable && variant === 'header' ? 'Install App' : 'Android APK / AAB'}</span>
      </button>

      {variant === 'menu' && isInstallable && (
        <button
          type="button"
          onClick={() => void install()}
          className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-sky-400/35 bg-[#0a1724] px-3.5 py-2.5 text-xs font-semibold text-sky-300 transition-colors hover:bg-sky-500/20 hover:text-white shrink-0"
          title="Install on Device"
        >
          <Smartphone className="h-4 w-4" />
          <span className="hidden sm:inline">Install App</span>
        </button>
      )}

      {showModal && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-2xl border border-white/14 bg-[#080c14] p-5 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-white">Android APK &amp; Play Store AAB</h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  Complete Capacitor + Android Studio Gradle Project (`com.apexcanyon.racing3d`)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
                aria-label="Close Android project dialog"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs text-slate-300 leading-relaxed">
              <p>
                Download the complete Android project ZIP containing the native{' '}
                <strong className="text-white">android/</strong> Gradle module, Capacitor runtime, Play Store release
                config (Target SDK 35), and GitHub Actions APK/AAB builder.
              </p>

              <button
                type="button"
                disabled={downloading}
                onClick={() => void handleDownloadAndroidProject()}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-4 py-3 font-display text-sm font-bold text-slate-950 transition-colors hover:bg-emerald-300 disabled:opacity-60"
              >
                {downloading ? <Download className="h-4 w-4" /> : <FileArchive className="h-4 w-4" />}
                {downloading ? 'Preparing ZIP...' : 'Download Android Project (.zip)'}
              </button>

              <div className="rounded-xl border border-white/10 bg-[#05080f] p-3 space-y-1.5 font-mono-tabular text-[11px] text-slate-300">
                <div className="font-semibold text-amber-300">Quick APK &amp; AAB Commands:</div>
                <div>1. npm install &amp;&amp; npm run android:sync</div>
                <div>2. cd android &amp;&amp; ./gradlew assembleDebug</div>
                <div>3. ./gradlew assembleRelease bundleRelease</div>
                <div className="text-slate-400">
                  Or push to GitHub to auto-build .apk &amp; .aab via Actions.
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="mt-4 min-h-[42px] w-full rounded-xl border border-white/12 bg-[#05080f] py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/10"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="pointer-events-auto fixed bottom-4 left-4 z-40 flex items-center gap-2 rounded-xl border border-amber-400/35 bg-[#1a1309]/95 px-3.5 py-2 text-xs font-semibold text-amber-300 shadow-lg">
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>Offline Mode · Playing from local cache</span>
    </div>
  );
}
