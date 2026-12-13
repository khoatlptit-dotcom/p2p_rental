import { MapPin, Star, User as UserIcon } from 'lucide-react';
import { useParams } from 'react-router-dom';
import EmptyState from '../../components/EmptyState';
import HexBadge from '../../components/HexBadge';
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
      <section className="console-card flex flex-col gap-6 rounded-[28px] p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          {user.avatar ? (
            <img
              src={resolveAssetUrl(user.avatar)}
              alt={user.name}
              referrerPolicy="no-referrer"
              className="h-16 w-16 rounded-full border-3 border-white object-cover shadow-md"
            />
          ) : (
            <HexBadge className="h-16 w-14">
              <UserIcon className="h-7 w-7" />
            </HexBadge>
          )}

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-black text-[var(--keyInk)]">
                {user.name}
              </h1>
              <span className="console-pill px-2.5 py-0.5 text-[11px] uppercase">GOLD</span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm font-medium console-muted">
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
              <p className="mt-2 max-w-2xl text-sm text-[var(--keyInk)]/90">
                {user.bio}
              </p>
            )}
          </div>
        </div>

        <div className="console-subcard flex items-center gap-6 rounded-2xl px-5 py-3.5">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-wider console-muted">
              Đang cho thuê
            </p>
            <p className="font-display text-xl font-black text-[var(--burnt)] tabular-nums">
              {activeItemsCount} món
            </p>
          </div>
          <div className="h-9 w-px bg-black/10" aria-hidden="true" />
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-wider console-muted">
              Độ uy tín
            </p>
            <div className="mt-0.5">
              <RatingStars rating={user.ratingAvg} count={user.ratingCount} size="lg" />
            </div>
          </div>
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-center gap-3">
          <h2 className="console-title font-display text-xl font-black">
            Đồ đang cho thuê
          </h2>
          <span className="console-pill px-2.5 py-0.5 text-xs tabular-nums">{items.length}</span>
        </div>
        <ItemGrid items={items} />
      </section>

      <section className="console-card rounded-[26px] p-6">
        <div className="mb-4 flex items-center gap-3">
          <HexBadge className="h-11 w-10">
            <Star className="h-4 w-4" aria-hidden="true" />
          </HexBadge>
          <h2 className="font-display text-xl font-black text-[var(--keyInk)]">
            Đánh giá từ cộng đồng ({reviews.length})
          </h2>
        </div>
        {reviews.length === 0 ? (
          <p className="text-sm font-medium console-muted">
            Chưa có đánh giá nào cho thành viên này.
          </p>
        ) : (
          <ul className="divide-y divide-black/10">
            {reviews.map((rev) => (
              <li key={rev._id} className="py-4 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="font-extrabold text-[var(--keyInk)]">
                      {rev.reviewerId?.name || 'Thành viên'}
                    </span>
                    {rev.itemId?.title && (
                      <>
                        <span aria-hidden="true" className="console-muted">·</span>
                        <span className="console-pill px-2 py-0.5 text-[11px]">
                          {rev.itemId.title}
                        </span>
                      </>
                    )}
                  </div>
                  <span className="text-xs font-semibold console-muted tabular-nums">
                    {formatDateVN(rev.createdAt)}
                  </span>
                </div>
                <div className="mt-1">
                  <RatingStars rating={rev.rating} count={null} />
                </div>
                <p className="mt-2 text-sm text-[var(--keyInk)]/90">{rev.comment}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};

export default UserProfilePage;
