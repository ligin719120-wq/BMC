import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  isDarkMode: boolean;
}

export function PWAInstallButton({ isDarkMode }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        onClick={install}
        className={`text-xs font-bold px-3 py-2 rounded-lg border transition-all flex items-center gap-1.5 shadow-sm ${
          isDarkMode
            ? 'bg-teal-950/80 hover:bg-teal-900 text-teal-300 border-teal-700'
            : 'bg-teal-50 hover:bg-teal-100 text-teal-800 border-teal-200'
        }`}
        title="Install this dashboard as an app on your phone or computer"
      >
        <Download className="w-3.5 h-3.5" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          onClick={() => setShowGuide(true)}
          className={`text-xs font-bold px-3 py-2 rounded-lg border transition-all flex items-center gap-1.5 shadow-sm ${
            isDarkMode
              ? 'bg-teal-950/80 hover:bg-teal-900 text-teal-300 border-teal-700'
              : 'bg-teal-50 hover:bg-teal-100 text-teal-800 border-teal-200'
          }`}
        >
          <Smartphone className="w-3.5 h-3.5" />
          <span>Install App</span>
        </button>

        {showGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
            <div
              className={`w-full max-w-sm rounded-2xl border p-5 shadow-2xl ${
                isDarkMode
                  ? 'bg-slate-900 border-slate-700 text-slate-100'
                  : 'bg-white border-slate-200 text-slate-900'
              }`}
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                <h3 className="text-base font-extrabold">Install on iPhone / iPad</h3>
                <button
                  onClick={() => setShowGuide(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className={`mt-3 text-xs leading-relaxed ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                1. Tap the <strong>Share</strong> button in Safari&apos;s toolbar.<br />
                2. Scroll down and tap <strong>Add to Home Screen</strong>.<br />
                3. Tap <strong>Add</strong> to launch this dashboard like a native app.
              </p>
              <button
                onClick={() => setShowGuide(false)}
                className="mt-4 w-full rounded-lg bg-sky-600 hover:bg-sky-500 text-white py-2 text-xs font-bold transition"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
