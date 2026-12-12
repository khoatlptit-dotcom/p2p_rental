import { ArrowRight, MapPin, Package } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CATEGORY_LABELS } from '../utils/constants';
import { resolveAssetUrl } from '../utils/dateHelpers';
import { formatCurrencyVND } from '../utils/formatCurrency';
import RatingStars from './RatingStars';

const ItemCard = ({ item }) => {
  const [imgError, setImgError] = useState(false);
  const firstImage = item?.images?.[0] ? resolveAssetUrl(item.images[0]) : '';
  const owner = item?.ownerId;

  return (
    <article className="card-interactive group flex flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs hover:-translate-y-1 hover:border-emerald-500/50 hover:shadow-lg hover:shadow-emerald-950/8 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-500/40 dark:hover:shadow-black/40">
      <Link
        to={`/items/${item._id}`}
        className="relative block aspect-[4/3] overflow-hidden bg-stone-100 dark:bg-slate-800"
      >
        {firstImage && !imgError ? (
          <>
            <img
              src={firstImage}
              alt={item.title}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-slate-950/35 to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100"
            />
            <span className="pointer-events-none absolute bottom-2.5 right-3 inline-flex items-center gap-1 rounded-md bg-white/95 px-2.5 py-1 text-xs font-semibold text-emerald-800 opacity-0 shadow-sm backdrop-blur-xs transition-all duration-200 translate-y-1 group-hover:translate-y-0 group-hover:opacity-100 dark:bg-slate-900/95 dark:text-emerald-300">
              Xem chi tiết
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </span>
          </>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-stone-100 via-slate-100 to-emerald-50/40 px-4 text-center text-slate-500 dark:from-slate-800 dark:to-slate-900 dark:text-slate-400">
            <Package className="h-8 w-8 opacity-75" aria-hidden="true" />
            <span className="line-clamp-1 text-xs font-medium">{item.title}</span>
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-emerald-700 dark:text-emerald-400">
              {CATEGORY_LABELS[item.category] || 'Khác'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 truncate">
              <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
              {item.location}
            </span>
          </div>

          <h3 className="mt-1.5 line-clamp-2 font-display text-base font-bold leading-snug text-slate-900 dark:text-slate-100">
            <Link
              to={`/items/${item._id}`}
              className="transition-colors hover:text-emerald-700 dark:hover:text-emerald-400"
            >
              {item.title}
            </Link>
          </h3>

          <div className="mt-2.5 flex items-center justify-between gap-2">
            <RatingStars rating={item.ratingAvg} count={item.ratingCount} />
            {owner?.name && (
              <Link
                to={`/users/${owner._id || owner}`}
                className="truncate text-xs text-slate-500 transition-colors hover:text-slate-800 hover:underline dark:text-slate-400 dark:hover:text-slate-200"
              >
                {owner.name}
              </Link>
            )}
          </div>
        </div>

        <div className="mt-4 flex items-baseline justify-between border-t border-slate-100 pt-3 dark:border-slate-800/80">
          <div>
            <span className="font-display text-base font-extrabold text-emerald-700 tabular-nums dark:text-emerald-400">
              {formatCurrencyVND(item.pricePerDay)}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400"> / ngày</span>
          </div>
          <span className="text-xs font-medium text-slate-500 tabular-nums dark:text-slate-400">
            Cọc {formatCurrencyVND(item.depositAmount)}
          </span>
        </div>
      </div>
    </article>
  );
};

export default ItemCard;
