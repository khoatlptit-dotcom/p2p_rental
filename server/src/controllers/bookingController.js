import { Booking } from '../models/index.js';
import {
  approveBookingService,
  createBookingService,
  handoverBookingService,
  isValidStatusTransition,
  returnBookingService,
} from '../services/bookingService.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';

/**
 * Tạo yêu cầu thuê mới (tất cả giá tiền và kiểm tra trùng lịch xử lý ở service).
 */
export const createBooking = asyncHandler(async (req, res) => {
  const { itemId, startDate, endDate, note } = req.body;

  const booking = await createBookingService({
    itemId,
    renterId: req.user.id,
    startDate,
    endDate,
    note,
  });

  const populated = await Booking.findById(booking._id)
    .populate('itemId', 'title images location pricePerDay depositAmount')
    .populate('ownerId', 'name avatar phone')
    .populate('renterId', 'name avatar phone');

  return res.status(201).json({
    success: true,
    message: 'Đã gửi yêu cầu thuê thành công, vui lòng thanh toán cọc và chờ chủ đồ duyệt',
    data: { booking: populated },
  });
});

/**
 * Lấy danh sách đơn thuê của người dùng hiện tại (vai trò người thuê hoặc chủ đồ).
 */
export const getMyBookings = asyncHandler(async (req, res) => {
  const { type = 'all', status = '', page = 1, limit = 15 } = req.query;

  const filter = {};
  if (type === 'renter') {
    filter.renterId = req.user.id;
  } else if (type === 'owner') {
    filter.ownerId = req.user.id;
  } else {
    filter.$or = [{ renterId: req.user.id }, { ownerId: req.user.id }];
  }

  if (status) {
    filter.status = String(status);
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 15));
  const skip = (pageNum - 1) * limitNum;

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate('itemId', 'title images location category')
      .populate('renterId', 'name avatar phone ratingAvg')
      .populate('ownerId', 'name avatar phone ratingAvg')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Booking.countDocuments(filter),
  ]);

  return res.status(200).json({
    success: true,
    message: 'Lấy danh sách đơn thuê thành công',
    data: {
      bookings,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    },
  });
});

/**
 * Xem chi tiết một đơn thuê (chỉ renter, owner của đơn hoặc admin).
 */
export const getBookingById = asyncHandler(async (req, res, next) => {
  const booking = await Booking.findById(req.params.id)
    .populate('itemId', 'title images location pricePerDay depositAmount category')
    .populate('renterId', 'name avatar phone address ratingAvg')
    .populate('ownerId', 'name avatar phone address ratingAvg');

  if (!booking) {
    return next(new AppError('Không tìm thấy đơn thuê', 404));
  }

  const isParticipant =
    booking.renterId._id.toString() === req.user.id ||
    booking.ownerId._id.toString() === req.user.id;
  const isAdmin = req.user.role === 'admin';

  if (!isParticipant && !isAdmin) {
    return next(new AppError('Bạn không có quyền xem đơn thuê của người khác', 403));
  }

  return res.status(200).json({
    success: true,
    message: 'Lấy chi tiết đơn thuê thành công',
    data: { booking },
  });
});

/**
 * Mô phỏng thanh toán tiền cọc cho đơn thuê.
 */
export const payDeposit = asyncHandler(async (req, res, next) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    return next(new AppError('Không tìm thấy đơn thuê', 404));
  }

  if (booking.renterId.toString() !== req.user.id) {
    return next(new AppError('Chỉ người thuê mới có quyền thanh toán cọc đơn này', 403));
  }

  if (!['PENDING', 'APPROVED'].includes(booking.status)) {
    return next(new AppError('Không thể thanh toán cọc ở trạng thái hiện tại', 400));
  }

  if (booking.depositPaid) {
    return next(new AppError('Đơn thuê này đã được thanh toán cọc trước đó', 400));
  }

  booking.depositPaid = true;
  booking.depositPaidAt = new Date();
  await booking.save();

  return res.status(200).json({
    success: true,
    message: 'Thanh toán tiền cọc thành công (mô phỏng)',
    data: { booking },
  });
});

/**
 * Chủ đồ duyệt đơn thuê (PENDING -> APPROVED).
 */
export const approveBooking = asyncHandler(async (req, res) => {
  const booking = await approveBookingService({
    bookingId: req.params.id,
    ownerId: req.user.id,
  });

  return res.status(200).json({
    success: true,
    message: 'Đã duyệt yêu cầu thuê',
    data: { booking },
  });
});

/**
 * Chủ đồ từ chối đơn thuê (PENDING -> REJECTED).
 */
export const rejectBooking = asyncHandler(async (req, res, next) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    return next(new AppError('Không tìm thấy đơn thuê', 404));
  }

  if (booking.ownerId.toString() !== req.user.id) {
    return next(new AppError('Chỉ chủ đồ mới có quyền từ chối đơn thuê', 403));
  }

  if (!isValidStatusTransition(booking.status, 'REJECTED')) {
    return next(new AppError(`Không thể từ chối đơn đang ở trạng thái ${booking.status}`, 400));
  }

  booking.status = 'REJECTED';
  booking.cancelReason = req.body.reason || 'Chủ đồ từ chối yêu cầu thuê';
  await booking.save();

  return res.status(200).json({
    success: true,
    message: 'Đã từ chối yêu cầu thuê',
    data: { booking },
  });
});

/**
 * Người thuê hủy đơn khi đơn vẫn đang chờ duyệt (PENDING -> CANCELLED).
 */
export const cancelBooking = asyncHandler(async (req, res, next) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    return next(new AppError('Không tìm thấy đơn thuê', 404));
  }

  if (booking.renterId.toString() !== req.user.id) {
    return next(new AppError('Chỉ người thuê mới có quyền hủy đơn thuê này', 403));
  }

  if (!isValidStatusTransition(booking.status, 'CANCELLED')) {
    return next(new AppError('Chỉ có thể hủy đơn khi đang ở trạng thái chờ duyệt (PENDING)', 400));
  }

  booking.status = 'CANCELLED';
  booking.cancelReason = req.body.reason || 'Người thuê chủ động hủy yêu cầu';
  await booking.save();

  return res.status(200).json({
    success: true,
    message: 'Đã hủy yêu cầu thuê',
    data: { booking },
  });
});

/**
 * Xác nhận bàn giao đồ kèm ảnh tình trạng (APPROVED -> HANDED_OVER).
 */
export const handoverBooking = asyncHandler(async (req, res) => {
  const imageUrls = (req.files || []).map((file) => `/uploads/${file.filename}`);
  const booking = await handoverBookingService({
    bookingId: req.params.id,
    userId: req.user.id,
    imageUrls,
  });

  return res.status(200).json({
    success: true,
    message: 'Đã xác nhận bàn giao đồ',
    data: { booking },
  });
});

/**
 * Xác nhận trả đồ kèm ảnh tình trạng (HANDED_OVER -> RETURNED -> COMPLETED khi cả hai cùng xác nhận).
 */
export const returnBooking = asyncHandler(async (req, res) => {
  const imageUrls = (req.files || []).map((file) => `/uploads/${file.filename}`);
  const booking = await returnBookingService({
    bookingId: req.params.id,
    userId: req.user.id,
    imageUrls,
  });

  const message =
    booking.status === 'COMPLETED'
      ? 'Cả hai bên đã xác nhận trả đồ. Đơn thuê hoàn tất!'
      : 'Đã ghi nhận xác nhận trả đồ, đang chờ bên còn lại xác nhận để hoàn tất';

  return res.status(200).json({
    success: true,
    message,
    data: { booking },
  });
});
