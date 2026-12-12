/**
 * Định dạng số tiền sang chuẩn VNĐ (ví dụ: 350.000 ₫).
 */
export const formatCurrencyVND = (amount) => {
  const safeNumber = Number(amount) || 0;
  return `${new Intl.NumberFormat('vi-VN').format(safeNumber)} ₫`;
};

/**
 * Định dạng rút gọn cho biểu đồ doanh thu (ví dụ: 1,2 triệu).
 */
export const formatCompactVND = (amount) => {
  const num = Number(amount) || 0;
  if (num >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(1).replace('.0', '')} tr`;
  }
  if (num >= 1_000) {
    return `${Math.round(num / 1_000)}k`;
  }
  return `${num}đ`;
};
