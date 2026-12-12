import { MapPin, User as UserIcon } from 'lucide-react';
import { useParams } from 'react-router-dom';
import EmptyState from '../../components/EmptyState';
import ItemGrid from '../../components/ItemGrid';
import LoadingSpinner from '../../components/LoadingSpinner';
import RatingStars from '../../components/RatingStars';
import useFetch from '../../hooks/useFetch';
import api from '../../services/api';
import { formatDateVN, resolveAssetUrl } from '../../utils/dateHelpers';

const UserProfilePage = () => {
  const { id } = useParams();

  const { data, loading, error } = useFetch(
    async (signal) => {
      const res = await api.get(`/users/${id}`, { signal });
      return res.data.data;
    },
    [id]
  );

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <LoadingSpinner label="Đang tải hồ sơ người cho thuê..." />
      </div>
    );
  }

  if (error || !data?.user) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <EmptyState title="Không tìm thấy hồ sơ" description={error} />
      </div>
    );
  }

  const { user, activeItemsCount = 0, items = [], reviews = [] } = data;

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6">
      <section className="flex flex-col gap-6 rounded-xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start gap-4">
          {user.avatar ? (
            <img
              src={resolveAssetUrl(user.avatar)}
              alt={user.name}
              referrerPolicy="no-referrer"
              className="h-16 w-16 rounded-full object-cover"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-300">
              <UserIcon className="h-8 w-8" />
            </div>
          )}

          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              {user.name}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
              {user.address && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                  {user.address}
                </span>
              )}
              <span aria-hidden="true">·</span>
              <span>Tham gia từ {formatDateVN(user.createdAt)}</span>
            </div>
            {user.bio && (
              <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
                {user.bio}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-6 border-t border-slate-200 pt-4 sm:border-t-0 sm:pt-0 dark:border-slate-800">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Đang cho thuê</p>
            <p className="font-display text-xl font-bold text-slate-900 tabular-nums dark:text-white">
              {activeItemsCount} món
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Độ uy tín</p>
            <div className="mt-0.5">
              <RatingStars rating={user.ratingAvg} count={user.ratingCount} size="lg" />
            </div>
          </div>
        </div>
      </section>

      <section>
        <h2 className="mb-4 font-display text-xl font-bold text-slate-900 dark:text-white">
          Đồ đang cho thuê ({items.length})
        </h2>
        <ItemGrid items={items} />
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-4 font-display text-xl font-bold text-slate-900 dark:text-white">
          Đánh giá từ cộng đồng ({reviews.length})
        </h2>
        {reviews.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Chưa có đánh giá nào cho thành viên này.
          </p>
        ) : (
          <ul className="divide-y divide-slate-200 dark:divide-slate-800">
            {reviews.map((rev) => (
              <li key={rev._id} className="py-4 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {rev.reviewerId?.name || 'Thành viên'}
                    </span>
                    {rev.itemId?.title && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {rev.itemId.title}
                        </span>
                      </>
                    )}
                  </div>
                  <span className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                    {formatDateVN(rev.createdAt)}
                  </span>
                </div>
                <div className="mt-1">
                  <RatingStars rating={rev.rating} count={null} />
                </div>
                <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">{rev.comment}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};

export default UserProfilePage;
