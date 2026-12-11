import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X, CheckCircle2, Globe } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../utils/pwa';

interface PWAInstallButtonProps {
  compact?: boolean;
  lang?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  lang = 'om',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const label =
    lang === 'en'
      ? 'Download / Install App'
      : lang === 'am'
        ? 'መተግበሪያ አውርድ / ጫን'
        : 'App Download / Fe\'i';

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (isInstallable) {
            void install();
          } else {
            setShowGuide(true);
          }
        }}
        className={
          compact
            ? 'w-full py-2 px-3 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer'
            : 'px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shadow-xs cursor-pointer'
        }
      >
        {isIOS && !isInstallable ? (
          <Smartphone className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <Download className="w-3.5 h-3.5 shrink-0" />
        )}
        <span>{label}</span>
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
                <Globe className="w-4 h-4 text-emerald-700" />
                <span>Winner Country Download &amp; Offline Install</span>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <span>
                <strong>Winner Country (By Mitiku Mamo)</strong> bilbila (Android / iPhone) fi Kompiitara (Windows / Mac) irratti download gootee <strong>Data Zero (Offline)</strong> fi Online dhaan itti fayyadamuu dandeessa.
              </span>
            </div>

            <div className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <div className="font-bold text-slate-900">1. Android (Chrome / Samsung Browser):</div>
                <p className="mt-0.5">
                  Menu (<strong>⋮</strong>) gubbaa tuqiitii <strong>&quot;Install app&quot;</strong> ykn <strong>&quot;Add to Home screen&quot;</strong> filadhu.
                </p>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <div className="font-bold text-slate-900">2. iPhone / iPad (Safari):</div>
                <p className="mt-0.5">
                  Mallattoo <strong>Share</strong> tuqiitii <strong>&quot;Add to Home Screen&quot;</strong> filadhu.
                </p>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <div className="font-bold text-slate-900">3. Computer (Chrome / Edge):</div>
                <p className="mt-0.5">
                  Bakka URL mirgaa mallattoo <strong>Install App</strong> tuqi ykn Menu → <strong>Cast, save, and share → Install Winner Country</strong>.
                </p>
              </div>
            </div>

            {isInstallable && (
              <button
                type="button"
                onClick={() => {
                  void install();
                  setShowGuide(false);
                }}
                className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                Amma Install Godhi (One-Tap Download)
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              Tole
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-40 flex items-center gap-2 rounded-lg bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white shadow-lg border border-emerald-600">
      <WifiOff className="w-3.5 h-3.5 shrink-0 text-emerald-200" />
      <span>Zero Data (Offline Mode) — Winner Country Active</span>
    </div>
  );
};
