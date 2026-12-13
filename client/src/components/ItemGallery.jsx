import { Package } from 'lucide-react';
import { useState } from 'react';
import { resolveAssetUrl } from '../utils/dateHelpers';

const ItemGallery = ({ images = [], title = 'Sản phẩm cho thuê' }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [failedMap, setFailedMap] = useState({});

  const safeImages = images.length > 0 ? images : [];
  const activeUrl = safeImages[activeIndex] ? resolveAssetUrl(safeImages[activeIndex]) : '';

  return (
    <div className="space-y-3">
      <div className="aspect-[4/3] overflow-hidden rounded-[26px] border-[4px] border-white/95 bg-[var(--disc)] shadow-[0_24px_48px_-16px_color-mix(in_srgb,var(--sh)_35%,transparent)]">
        {activeUrl && !failedMap[activeIndex] ? (
          <img
            src={activeUrl}
            alt={`${title} - ảnh ${activeIndex + 1}`}
            referrerPolicy="no-referrer"
            onError={() =>
              setFailedMap((prev) => ({
                ...prev,
                [activeIndex]: true,
              }))
            }
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[var(--disc)] console-muted">
            <Package className="h-12 w-12 opacity-60" aria-hidden="true" />
            <span className="text-sm font-bold">{title}</span>
          </div>
        )}
      </div>

      {safeImages.length > 1 && (
        <div className="grid grid-cols-6 gap-2.5">
          {safeImages.map((img, idx) => {
            const thumbUrl = resolveAssetUrl(img);
            return (
              <button
                key={img}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Xem ảnh ${idx + 1}`}
                className={`aspect-square overflow-hidden rounded-2xl border-2 bg-[var(--disc)] transition-all cursor-pointer ${
                  idx === activeIndex
                    ? 'border-[var(--esp)] ring-2 ring-[var(--tip)]/50 scale-[1.03]'
                    : 'border-white/90 opacity-80 hover:opacity-100'
                }`}
              >
                {!failedMap[idx] ? (
                  <img
                    src={thumbUrl}
                    alt={`${title} thu nhỏ ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedMap((prev) => ({
                        ...prev,
                        [idx]: true,
                      }))
                    }
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[var(--disc)] console-muted">
                    <Package className="h-4 w-4" />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ItemGallery;
