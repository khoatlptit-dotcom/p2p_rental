import { Download, Smartphone } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

const PWAInstallButton = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="console-btn-primary inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-extrabold cursor-pointer whitespace-nowrap shrink-0"
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        Cài ứng dụng
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="console-btn-outline inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-extrabold cursor-pointer whitespace-nowrap shrink-0"
        >
          <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
          Cài trên iOS
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-pwa-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-md"
          >
            <div className="console-card w-full max-w-sm rounded-[26px] p-6">
              <h3 id="ios-pwa-title" className="font-display text-lg font-black text-[var(--keyInk)]">
                Cài đặt ứng dụng trên iPhone / iPad
              </h3>
              <p className="mt-2 text-sm leading-relaxed console-muted">
                1. Nhấn nút <strong>Chia sẻ (Share)</strong> trên thanh công cụ Safari.
                <br />
                2. Cuộn xuống và chọn <strong>Thêm vào Màn hình chính (Add to Home Screen)</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="console-btn-primary mt-4 w-full rounded-full py-2.5 text-sm font-extrabold cursor-pointer"
              >
                Đã hiểu
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export default PWAInstallButton;
