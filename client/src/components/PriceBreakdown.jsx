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
    <div className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm dark:border-slate-800 dark:bg-slate-900/70">
      <div className="flex items-center justify-between gap-3 text-slate-600 dark:text-slate-300">
        <span>
          Giá thuê ({formatCurrencyVND(pricePerDay)} × {breakdown.rentalDays} ngày)
        </span>
        <span className="shrink-0 whitespace-nowrap font-medium text-slate-900 tabular-nums dark:text-slate-100">
          {formatCurrencyVND(breakdown.rentalFee)}
        </span>
      </div>

      <div className="flex items-center justify-between gap-3 text-slate-600 dark:text-slate-300">
        <span>Tiền cọc giữ đồ (hoàn lại khi trả)</span>
        <span className="shrink-0 whitespace-nowrap font-medium text-slate-900 tabular-nums dark:text-slate-100">
          {formatCurrencyVND(breakdown.depositAmount)}
        </span>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-slate-200 pt-2.5 font-display text-base font-bold text-slate-900 dark:border-slate-700 dark:text-white">
        <span>Tổng tạm tính</span>
        <span className="shrink-0 whitespace-nowrap text-emerald-700 tabular-nums dark:text-emerald-400">
          {formatCurrencyVND(breakdown.totalAmount)}
        </span>
      </div>
    </div>
  );
};

export default PriceBreakdown;
