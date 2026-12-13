import { useMemo } from 'react';
import { calculateDraftSummary } from '../utils/dateHelpers';
import { formatCurrencyVND } from '../utils/formatCurrency';

const PriceBreakdown = ({ startDate, endDate, pricePerDay, depositAmount }) => {
  const breakdown = useMemo(
    () =>
      calculateDraftSummary({
        startDate,
        endDate,
        pricePerDay,
        depositAmount,
      }),
    [startDate, endDate, pricePerDay, depositAmount]
  );

  return (
    <div className="console-subcard space-y-2.5 rounded-2xl p-4 text-sm">
      <div className="flex items-center justify-between gap-3 console-muted">
        <span>
          Giá thuê ({formatCurrencyVND(pricePerDay)} × {breakdown.rentalDays} ngày)
        </span>
        <span className="shrink-0 whitespace-nowrap font-bold text-[var(--keyInk)] tabular-nums">
          {formatCurrencyVND(breakdown.rentalFee)}
        </span>
      </div>

      <div className="flex items-center justify-between gap-3 console-muted">
        <span>Tiền cọc giữ đồ (hoàn lại khi trả)</span>
        <span className="shrink-0 whitespace-nowrap font-bold text-[var(--keyInk)] tabular-nums">
          {formatCurrencyVND(breakdown.depositAmount)}
        </span>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-black/10 pt-2.5 font-display text-base font-black text-[var(--keyInk)]">
        <span>Tổng tạm tính</span>
        <span className="shrink-0 whitespace-nowrap text-[var(--burnt)] tabular-nums">
          {formatCurrencyVND(breakdown.totalAmount)}
        </span>
      </div>
    </div>
  );
};

export default PriceBreakdown;
