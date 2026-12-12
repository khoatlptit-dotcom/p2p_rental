import { BOOKING_STATUSES, Booking, Item } from '../models/index.js';
import AppError from '../utils/AppError.js';

const MS_PER_DAY = 1000 * 60 * 60 * 24;
const BLOCKING_BOOKING_STATUSES = ['APPROVED', 'HANDED_OVER'];

// Bảng chuyển trạng thái hợp lệ cho quy trình thuê đồ (State Machine)
const ALLOWED_TRANSITIONS = {
  PENDING: ['APPROVED', 'REJECTED', 'CANCELLED'],
  APPROVED: ['HANDED_OVER', 'DISPUTED'],
  HANDED_OVER: ['RETURNED', 'DISPUTED'],
  RETURNED: ['COMPLETED', 'DISPUTED'],
  DISPUTED: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  REJECTED: [],
  CANCELLED: [],
};

/**
 * Chuẩn hóa chuỗi ngày hoặc Date về mốc 00:00:00.000Z để so sánh lịch chính xác theo ngày.
 */
export const normalizeDateUTC = (dateInput) => {
  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  return new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate()));
};

/**
 * Kiểm tra 2 khoảng ngày [startA, endA] và [startB, endB] có giao nhau hay không.
 * Áp dụng khoảng đóng để tránh đụng lịch giao nhận trong cùng ngày.
 */
export const hasDateOverlap = (startA, endA, startB, endB) => {
  const aStart = normalizeDateUTC(startA);
  const aEnd = normalizeDateUTC(endA);
  const bStart = normalizeDateUTC(startB);
  const bEnd = normalizeDateUTC(endB);
  if (!aStart || !aEnd || !bStart || !bEnd) {
    return false;
  }
  return aStart.getTime() <= bEnd.getTime() && aEnd.getTime() >= bStart.getTime();
};

/**
 * Kiểm tra chuyển trạng thái đơn thuê có hợp lệ theo workflow hay không.
 */
export const isValidStatusTransition = (fromStatus, toStatus) => {
  if (!BOOKING_STATUSES.includes(fromStatus) || !BOOKING_STATUSES.includes(toStatus)) {
    return false;
  }
  return (ALLOWED_TRANSITIONS[fromStatus] || []).includes(toStatus);
};

/**
 * Tính toán toàn bộ chi phí đơn thuê ở phía server (không tin giá do client gửi).
 * Công thức: totalAmount = số ngày * pricePerDay + depositAmount (làm tròn lên, tối thiểu 1 ngày).
 */
export const calculateRentalPricing = ({ startDate, endDate, pricePerDay, depositAmount }) => {
  const start = normalizeDateUTC(startDate);
  const end = normalizeDateUTC(endDate);

  if (!start || !end) {
    throw new AppError('Ngày bắt đầu hoặc ngày kết thúc không hợp lệ', 400);
  }

  if (end.getTime() < start.getTime()) {
    throw new AppError('Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu', 400);
  }

  const rawDiffDays = (end.getTime() - start.getTime()) / MS_PER_DAY;
  const rentalDays = Math.max(1, Math.ceil(rawDiffDays));
  const rentalFee = rentalDays * Number(pricePerDay);
  const platformFee = Math.round(rentalFee * 0.1); // Hoa hồng nền tảng 10%
  const safeDeposit = Number(depositAmount) || 0;
  const totalAmount = rentalFee + safeDeposit;

  return {
    startDate: start,
    endDate: end,
    rentalDays,
    rentalFee,
    depositAmount: safeDeposit,
    platformFee,
    totalAmount,
  };
};

/**
 * Tìm các đơn thuê đã APPROVED hoặc HANDED_OVER bị trùng khoảng ngày với yêu cầu hiện tại.
 */
export const findOverlappingBookings = async (
  itemId,
  startDate,
  endDate,
  excludeBookingId = null
) => {
  const query = {
    itemId,
    status: { $in: BLOCKING_BOOKING_STATUSES },
    startDate: { $lte: endDate },
    endDate: { $gte: startDate },
  };

  if (excludeBookingId) {
    query._id = { $ne: excludeBookingId };
  }

  const conflicts = await Booking.find(query)
    .select('startDate endDate status')
    .sort({ startDate: 1 })
    .lean();

  return conflicts.map((b) => ({
    bookingId: b._id,
    startDate: b.startDate,
    endDate: b.endDate,
    status: b.status,
  }));
};

/**
 * Lấy danh sách khoảng ngày bận của một món đồ để hiển thị lịch trên trang chi tiết.
 */
export const getBlockedRangesForItem = async (itemId) => {
  return Booking.find({
    itemId,
    status: { $in: BLOCKING_BOOKING_STATUSES },
  })
    .select('startDate endDate status')
    .sort({ startDate: 1 })
    .lean();
};

/**
 * Tạo đơn thuê mới:
 * - Chặn tự thuê đồ của chính mình
 * - Chỉ cho thuê món đang trạng thái approved
 * - Chặn trùng lịch với đơn APPROVED/HANDED_OVER (trả 409 kèm ngày bị trùng)
 * - Tự tính lại toàn bộ giá ở server
 */
export const createBookingService = async ({ itemId, renterId, startDate, endDate, note }) => {
  const item = await Item.findById(itemId);
  if (!item) {
    throw new AppError('Không tìm thấy món đồ', 404);
  }

  if (item.status !== 'approved') {
    throw new AppError('Món đồ này hiện không khả dụng để cho thuê', 400);
  }

  if (item.ownerId.toString() === renterId) {
    throw new AppError('Bạn không thể tự tạo yêu cầu thuê món đồ của chính mình', 400);
  }

  const pricing = calculateRentalPricing({
    startDate,
    endDate,
    pricePerDay: item.pricePerDay,
    depositAmount: item.depositAmount,
  });

  const todayUTC = normalizeDateUTC(new Date());
  if (pricing.startDate.getTime() < todayUTC.getTime()) {
    throw new AppError('Ngày bắt đầu thuê không được nằm trong quá khứ', 400);
  }

  const conflicts = await findOverlappingBookings(item._id, pricing.startDate, pricing.endDate);
  if (conflicts.length > 0) {
    throw new AppError(
      'Khoảng ngày bạn chọn bị trùng với lịch đã được duyệt của món đồ này',
      409,
      conflicts
    );
  }

  const booking = await Booking.create({
    itemId: item._id,
    renterId,
    ownerId: item.ownerId,
    startDate: pricing.startDate,
    endDate: pricing.endDate,
    rentalDays: pricing.rentalDays,
    pricePerDaySnapshot: item.pricePerDay,
    rentalFee: pricing.rentalFee,
    depositAmount: pricing.depositAmount,
    platformFee: pricing.platformFee,
    totalAmount: pricing.totalAmount,
    note: note || '',
    status: 'PENDING',
  });

  return booking;
};

/**
 * Chủ đồ duyệt đơn PENDING -> APPROVED.
 * Kiểm tra lại trùng lịch tại thời điểm duyệt để tránh race condition khi có nhiều yêu cầu PENDING cùng lúc.
 */
export const approveBookingService = async ({ bookingId, ownerId }) => {
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw new AppError('Không tìm thấy đơn thuê', 404);
  }

  if (booking.ownerId.toString() !== ownerId) {
    throw new AppError('Chỉ chủ đồ mới có quyền duyệt yêu cầu thuê này', 403);
  }

  if (!isValidStatusTransition(booking.status, 'APPROVED')) {
    throw new AppError(`Không thể duyệt đơn đang ở trạng thái ${booking.status}`, 400);
  }

  const conflicts = await findOverlappingBookings(
    booking.itemId,
    booking.startDate,
    booking.endDate,
    booking._id
  );
  if (conflicts.length > 0) {
    throw new AppError(
      'Không thể duyệt vì khoảng ngày này đã trùng với một đơn thuê khác đã được duyệt',
      409,
      conflicts
    );
  }

  booking.status = 'APPROVED';
  await booking.save();
  return booking;
};

/**
 * Xác nhận bàn giao đồ (APPROVED -> HANDED_OVER).
 * Chủ đồ đính kèm ảnh tình trạng lúc giao; người thuê có thể xác nhận đã nhận đồ.
 */
export const handoverBookingService = async ({ bookingId, userId, imageUrls = [] }) => {
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw new AppError('Không tìm thấy đơn thuê', 404);
  }

  const isOwner = booking.ownerId.toString() === userId;
  const isRenter = booking.renterId.toString() === userId;
  if (!isOwner && !isRenter) {
    throw new AppError('Bạn không thuộc đơn thuê này', 403);
  }

  if (booking.status !== 'APPROVED' && booking.status !== 'HANDED_OVER') {
    throw new AppError('Chỉ có thể xác nhận bàn giao khi đơn đã được duyệt', 400);
  }

  if (!booking.depositPaid) {
    throw new AppError('Người thuê cần thanh toán tiền cọc trước khi bàn giao đồ', 400);
  }

  if (imageUrls.length > 0) {
    const merged = [...booking.handoverImages, ...imageUrls];
    if (merged.length > 6) {
      throw new AppError('Tổng số ảnh bàn giao không được vượt quá 6 ảnh', 400);
    }
    booking.handoverImages = merged;
  }

  if (isOwner) {
    booking.ownerConfirmedHandover = true;
    if (booking.status === 'APPROVED') {
      booking.status = 'HANDED_OVER';
    }
  }

  if (isRenter) {
    booking.renterConfirmedHandover = true;
    if (booking.status === 'APPROVED') {
      booking.status = 'HANDED_OVER';
    }
  }

  await booking.save();
  return booking;
};

/**
 * Xác nhận trả đồ:
 * - Lần xác nhận đầu tiên chuyển HANDED_OVER -> RETURNED
 * - Chỉ khi cả chủ đồ và người thuê đều xác nhận thì mới chuyển RETURNED -> COMPLETED và tăng rentCount của món.
 */
export const returnBookingService = async ({ bookingId, userId, imageUrls = [] }) => {
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw new AppError('Không tìm thấy đơn thuê', 404);
  }

  const isOwner = booking.ownerId.toString() === userId;
  const isRenter = booking.renterId.toString() === userId;
  if (!isOwner && !isRenter) {
    throw new AppError('Bạn không thuộc đơn thuê này', 403);
  }

  if (!['HANDED_OVER', 'RETURNED'].includes(booking.status)) {
    throw new AppError('Đơn thuê chưa ở trạng thái đang thuê hoặc chờ xác nhận trả', 400);
  }

  if (imageUrls.length > 0) {
    const merged = [...booking.returnImages, ...imageUrls];
    if (merged.length > 6) {
      throw new AppError('Tổng số ảnh trả đồ không được vượt quá 6 ảnh', 400);
    }
    booking.returnImages = merged;
  }

  if (isOwner) {
    booking.ownerConfirmedReturn = true;
  }
  if (isRenter) {
    booking.renterConfirmedReturn = true;
  }

  if (booking.status === 'HANDED_OVER') {
    booking.status = 'RETURNED';
  }

  // Chỉ khi cả 2 bên xác nhận mới hoàn tất đơn thuê và mở quyền đánh giá
  if (booking.ownerConfirmedReturn && booking.renterConfirmedReturn) {
    booking.status = 'COMPLETED';
    await Item.findByIdAndUpdate(booking.itemId, { $inc: { rentCount: 1 } });
  }

  await booking.save();
  return booking;
};
