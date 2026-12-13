import { CalendarClock } from 'lucide-react';
import { formatDateVN, hasRangeOverlap, toDateInputValue } from '../utils/dateHelpers';
import Input from './Input';

const BookingDateRange = ({
  startDate,
  endDate,
  onStartChange,
  onEndChange,
  blockedRanges = [],
  error = '',
}) => {
  const minToday = toDateInputValue();
  const isOverlapping = hasRangeOverlap(startDate, endDate, blockedRanges);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Input
          id="booking-start-date"
          label="Ngày nhận đồ"
          type="date"
          min={minToday}
          value={startDate}
          onChange={(e) => onStartChange(e.target.value)}
          required
        />
        <Input
          id="booking-end-date"
          label="Ngày trả đồ"
          type="date"
          min={startDate || minToday}
          value={endDate}
          onChange={(e) => onEndChange(e.target.value)}
          required
        />
      </div>

      {isOverlapping && (
        <p className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
          Khoảng ngày bạn chọn đang trùng với lịch đã có người thuê. Vui lòng chọn ngày khác.
        </p>
      )}

      {!isOverlapping && error && (
        <p className="text-xs font-bold text-rose-600">{error}</p>
      )}

      {blockedRanges.length > 0 && (
        <div className="console-subcard rounded-2xl p-3">
          <div className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold text-[var(--keyInk)]">
            <CalendarClock className="h-3.5 w-3.5 text-[var(--burnt)]" aria-hidden="true" />
            <span>Lịch đã có người thuê</span>
          </div>
          <ul className="space-y-1 text-xs font-medium console-muted tabular-nums">
            {blockedRanges.map((range) => (
              <li key={range._id || `${range.startDate}-${range.endDate}`}>
                {formatDateVN(range.startDate)} – {formatDateVN(range.endDate)}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default BookingDateRange;
