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
      <div className="aspect-[4/3] overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900">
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
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-100 to-stone-200 text-slate-500 dark:from-slate-800 dark:to-slate-900 dark:text-slate-400">
            <Package className="h-12 w-12 opacity-60" aria-hidden="true" />
            <span className="text-sm font-medium">{title}</span>
          </div>
        )}
      </div>

      {safeImages.length > 1 && (
        <div className="grid grid-cols-6 gap-2">
          {safeImages.map((img, idx) => {
            const thumbUrl = resolveAssetUrl(img);
            return (
              <button
                key={img}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Xem ảnh ${idx + 1}`}
                className={`aspect-square overflow-hidden rounded-lg border transition-all cursor-pointer ${
                  idx === activeIndex
                    ? 'border-emerald-600 ring-2 ring-emerald-600/30'
                    : 'border-slate-200 opacity-75 hover:opacity-100 dark:border-slate-800'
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
                  <div className="flex h-full w-full items-center justify-center bg-slate-100 dark:bg-slate-800">
                    <Package className="h-4 w-4 text-slate-400" />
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
