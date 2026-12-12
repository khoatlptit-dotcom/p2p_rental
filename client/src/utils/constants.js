export const ITEM_CATEGORY_OPTIONS = [
  { value: '', label: 'Tất cả danh mục' },
  { value: 'camera', label: 'Máy ảnh & Quay phim' },
  { value: 'camping', label: 'Cắm trại & Dã ngoại' },
  { value: 'music', label: 'Nhạc cụ' },
  { value: 'luggage', label: 'Vali & Du lịch' },
  { value: 'electronics', label: 'Thiết bị điện tử' },
  { value: 'diy', label: 'Dụng cụ DIY' },
  { value: 'sports', label: 'Thể thao' },
  { value: 'other', label: 'Khác' },
];

export const CATEGORY_LABELS = ITEM_CATEGORY_OPTIONS.reduce((acc, item) => {
  if (item.value) {
    return { ...acc, [item.value]: item.label };
  }
  return acc;
}, {});

export const ITEM_STATUS_LABELS = {
  draft: { label: 'Bản nháp', tone: 'neutral' },
  pending: { label: 'Chờ duyệt', tone: 'warning' },
  approved: { label: 'Đang cho thuê', tone: 'success' },
  hidden: { label: 'Tạm ẩn', tone: 'neutral' },
  rejected: { label: 'Bị từ chối', tone: 'danger' },
};

export const BOOKING_STATUS_LABELS = {
  PENDING: { label: 'Chờ chủ đồ duyệt', tone: 'warning' },
  APPROVED: { label: 'Đã duyệt · Chờ bàn giao', tone: 'info' },
  HANDED_OVER: { label: 'Đã bàn giao · Đang thuê', tone: 'accent' },
  RETURNED: { label: 'Đã trả · Chờ xác nhận', tone: 'info' },
  COMPLETED: { label: 'Hoàn tất', tone: 'success' },
  REJECTED: { label: 'Chủ đồ từ chối', tone: 'danger' },
  CANCELLED: { label: 'Đã hủy', tone: 'neutral' },
  DISPUTED: { label: 'Đang tranh chấp', tone: 'danger' },
};

export const REPORT_REASON_LABELS = {
  damage: 'Đồ bị hư hỏng / trầy xước',
  not_returned: 'Quá hạn chưa trả đồ',
  wrong_description: 'Sản phẩm sai mô tả thực tế',
  late_return: 'Trả đồ trễ lịch hẹn',
  other: 'Vấn đề khác',
};

export const RESOLUTION_ACTION_LABELS = {
  none: 'Chưa xử lý',
  refund_deposit: 'Hoàn tiền cọc cho người thuê',
  forfeit_deposit: 'Phạt cọc bồi thường chủ đồ',
  lock_user: 'Khóa tài khoản vi phạm',
};
