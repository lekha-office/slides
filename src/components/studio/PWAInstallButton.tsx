import React, { useState } from 'react';
import { Download, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="flex items-center gap-1.5 px-3 py-1.5 bg-[#B6975B] text-[#161B45] text-xs kh-heading font-bold hover:bg-[#c8aa6d] transition-colors cursor-pointer whitespace-nowrap shrink-0"
      >
        <Download className="w-3.5 h-3.5" />
        ដំឡើងកម្មវិធី (PWA)
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 border border-[#B6975B] text-[#F4E6C3] text-xs kh-heading font-bold hover:bg-white/10 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          ដំឡើងលើ iOS
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
            role="dialog"
            aria-modal="true"
          >
            <div className="w-full max-w-sm bg-[#F9F7F2] border-2 border-[#B6975B] p-6 shadow-2xl">
              <div className="flex items-center justify-between mb-3">
                <h3 className="kh-heading font-bold text-base text-[#161B45]">
                  ដំឡើងលើ iPhone / iPad
                </h3>
                <button
                  type="button"
                  aria-label="បិទ"
                  onClick={() => setShowIOSGuide(false)}
                  className="text-[#161B45] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="kh-body text-sm text-[#333754] leading-relaxed">
                ១. ចុចប៊ូតុង <strong>Share</strong> នៅខាងក្រោម Safari។
                <br />
                ២. អូសចុះក្រោម ហើយជ្រើសរើស <strong>Add to Home Screen</strong> ដើម្បីប្រើប្រាស់ដោយគ្មានអ៊ីនធឺណិត (Offline)។
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full py-2 bg-[#161B45] text-[#F4E6C3] kh-heading font-bold text-sm cursor-pointer"
              >
                យល់ព្រម
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 bg-[#161B45] border border-[#B6975B] px-4 py-2 text-xs kh-heading font-bold text-[#F4E6C3] shadow-lg"
    >
      <WifiOff className="w-4 h-4 text-[#B6975B]" />
      របៀបគ្មានអ៊ីនធឺណិត (Offline) — កំពុងប្រើទិន្នន័យរក្សាទុកក្នុងឧបករណ៍
    </div>
  );
};
