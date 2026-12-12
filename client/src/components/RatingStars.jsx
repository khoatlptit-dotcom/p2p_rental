import { Star } from 'lucide-react';

const RatingStars = ({
  rating = 0,
  count = null,
  interactive = false,
  onChange = null,
  size = 'sm',
}) => {
  const starSize = size === 'lg' ? 'h-5 w-5' : 'h-4 w-4';
  const rounded = Math.round(Number(rating) || 0);

  return (
    <div className="inline-flex items-center gap-1.5">
      <div className="flex items-center gap-0.5" aria-label={`Đánh giá ${rating} trên 5 sao`}>
        {[1, 2, 3, 4, 5].map((starValue) => {
          const filled = starValue <= (interactive ? rating : rounded);
          if (interactive) {
            return (
              <button
                key={starValue}
                type="button"
                onClick={() => onChange?.(starValue)}
                aria-label={`Chọn ${starValue} sao`}
                className="rounded p-0.5 transition-transform hover:scale-110 cursor-pointer"
              >
                <Star
                  className={`${starSize} ${
                    filled
                      ? 'fill-amber-400 text-amber-400'
                      : 'text-slate-300 dark:text-slate-600'
                  }`}
                />
              </button>
            );
          }

          return (
            <Star
              key={starValue}
              className={`${starSize} ${
                filled
                  ? 'fill-amber-400 text-amber-400'
                  : 'text-slate-300 dark:text-slate-600'
              }`}
              aria-hidden="true"
            />
          );
        })}
      </div>
      {!interactive && (
        <span className="text-xs font-medium text-slate-600 tabular-nums dark:text-slate-400">
          {Number(rating || 0).toFixed(1)}
          {count !== null && ` (${count})`}
        </span>
      )}
    </div>
  );
};

export default RatingStars;
