const MS_PER_DAY = 1000 * 60 * 60 * 24;

export const formatDateVN = (dateInput) => {
  if (!dateInput) return '';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
};

export const toDateInputValue = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const addDaysToDateInput = (dateStr, days) => {
  const base = dateStr ? new Date(`${dateStr}T00:00:00Z`) : new Date();
  const next = new Date(base.getTime() + days * MS_PER_DAY);
  return next.toISOString().slice(0, 10);
};

/**
 * Tính số ngày thuê từ ngày bắt đầu và kết thúc (làm tròn lên, tối thiểu 1 ngày).
 */
export const calculateRentalDays = (startDateStr, endDateStr) => {
  if (!startDateStr || !endDateStr) return 0;
  const start = new Date(`${startDateStr}T00:00:00Z`);
  const end = new Date(`${endDateStr}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    return 0;
  }
  return Math.max(1, Math.ceil((end.getTime() - start.getTime()) / MS_PER_DAY));
};

/**
 * Tính nháp chi phí thuê phía client (server luôn tính lại để bảo mật).
 */
export const calculateDraftSummary = ({ startDate, endDate, pricePerDay, depositAmount }) => {
  const rentalDays = calculateRentalDays(startDate, endDate);
  const safePrice = Number(pricePerDay) || 0;
  const safeDeposit = Number(depositAmount) || 0;
  const rentalFee = rentalDays * safePrice;
  const totalAmount = rentalDays > 0 ? rentalFee + safeDeposit : 0;
  return {
    rentalDays,
    rentalFee,
    depositAmount: safeDeposit,
    totalAmount,
  };
};

/**
 * Kiểm tra khoảng chọn ngày có giao nhau với lịch bận đã duyệt hay không.
 */
export const hasRangeOverlap = (startStr, endStr, blockedRanges = []) => {
  if (!startStr || !endStr) return false;
  const start = new Date(`${startStr}T00:00:00Z`).getTime();
  const end = new Date(`${endStr}T00:00:00Z`).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return false;

  return blockedRanges.some((range) => {
    const rStart = new Date(range.startDate).setUTCHours(0, 0, 0, 0);
    const rEnd = new Date(range.endDate).setUTCHours(0, 0, 0, 0);
    return start <= rEnd && end >= rStart;
  });
};

export const resolveAssetUrl = (pathOrUrl) => {
  if (!pathOrUrl) return '';
  if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) {
    return pathOrUrl;
  }
  const baseUrl = import.meta?.env?.VITE_ASSET_BASE_URL || '';
  return `${baseUrl}${pathOrUrl}`;
};
