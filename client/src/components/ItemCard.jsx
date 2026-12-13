import { ArrowRight, MapPin, Package } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CATEGORY_LABELS } from '../utils/constants';
import { resolveAssetUrl } from '../utils/dateHelpers';
import { formatCurrencyVND } from '../utils/formatCurrency';
import RatingStars from './RatingStars';

const ItemCard = ({ item }) => {
  const [imgError, setImgError] = useState(false);
  const cardRef = useRef(null);
  const rafRef = useRef(0);
  const firstImage = item?.images?.[0] ? resolveAssetUrl(item.images[0]) : '';
  const owner = item?.ownerId;

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleMouseMove = (e) => {
    const el = cardRef.current;
    if (!el) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const relX = (e.clientX - rect.left) / rect.width;
    const relY = (e.clientY - rect.top) / rect.height;
    const tiltX = (0.5 - relY) * 4.2;
    const tiltY = (relX - 0.5) * 4.2;

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      el.setAttribute('data-hovering', 'true');
      el.style.setProperty('--lg-x', `${(relX * 100).toFixed(1)}%`);
      el.style.setProperty('--lg-y', `${(relY * 100).toFixed(1)}%`);
      el.style.setProperty('--lg-rx', `${tiltX.toFixed(2)}deg`);
      el.style.setProperty('--lg-ry', `${tiltY.toFixed(2)}deg`);
    });
  };

  const handleMouseLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    el.removeAttribute('data-hovering');
    el.style.setProperty('--lg-rx', '0deg');
    el.style.setProperty('--lg-ry', '0deg');
  };

  return (
    <article
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="console-card liquid-glass-item group flex flex-col overflow-hidden rounded-[24px]"
    >
      <Link
        to={`/items/${item._id}`}
        className="relative m-2.5 mb-0 block aspect-[4/3] overflow-hidden rounded-[18px] border-2 border-white bg-[var(--disc)]"
      >
        {firstImage && !imgError ? (
          <>
            <img
              src={firstImage}
              alt={item.title}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="liquid-glass-item-media h-full w-full object-cover"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/55 via-black/15 to-transparent opacity-0 transition-opacity duration-500 ease-out group-hover:opacity-100"
            />
            <span className="console-pill pointer-events-none absolute bottom-2.5 right-2.5 px-3 py-1 text-xs opacity-0 transition-all duration-300 translate-y-2 group-hover:translate-y-0 group-hover:opacity-100">
              Xem chi tiết
              <ArrowRight className="h-3 w-3 transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          </>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[var(--disc)] px-4 text-center console-muted">
            <Package className="h-8 w-8 opacity-75" aria-hidden="true" />
            <span className="line-clamp-1 text-xs font-bold">{item.title}</span>
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div>
          <div className="flex items-center gap-1.5 text-xs">
            <span className="console-pill px-2 py-0.5 text-[10px] uppercase">
              {CATEGORY_LABELS[item.category] || 'Khác'}
            </span>
            <span className="inline-flex items-center gap-1 truncate font-medium console-muted">
              <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
              {item.location}
            </span>
          </div>

          <h3 className="mt-2 line-clamp-2 font-display text-base font-extrabold leading-snug text-[var(--keyInk)]">
            <Link
              to={`/items/${item._id}`}
              className="transition-colors hover:text-[var(--burnt)]"
            >
              {item.title}
            </Link>
          </h3>

          <div className="mt-2.5 flex items-center justify-between gap-2">
            <RatingStars rating={item.ratingAvg} count={item.ratingCount} />
            {owner?.name && (
              <Link
                to={`/users/${owner._id || owner}`}
                className="truncate text-xs font-semibold console-muted transition-colors hover:text-[var(--keyInk)] hover:underline"
              >
                {owner.name}
              </Link>
            )}
          </div>
        </div>

        <div className="mt-4 flex items-baseline justify-between border-t border-black/10 pt-3">
          <div>
            <span className="font-display text-lg font-black text-[var(--burnt)] tabular-nums">
              {formatCurrencyVND(item.pricePerDay)}
            </span>
            <span className="text-xs font-semibold console-muted"> / ngày</span>
          </div>
          <span className="text-xs font-bold console-muted tabular-nums">
            Cọc {formatCurrencyVND(item.depositAmount)}
          </span>
        </div>
      </div>
    </article>
  );
};

export default ItemCard;
