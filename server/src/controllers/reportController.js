import { Booking, Report } from '../models/index.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';

const REPORTABLE_BOOKING_STATUSES = ['APPROVED', 'HANDED_OVER', 'RETURNED', 'DISPUTED'];

/**
 * Gửi báo cáo tranh chấp cho một đơn thuê đang thực hiện, đồng thời chuyển đơn sang DISPUTED.
 */
export const createReport = asyncHandler(async (req, res, next) => {
  const { bookingId, reasonType, reason } = req.body;

  const booking = await Booking.findById(bookingId);
  if (!booking) {
    return next(new AppError('Không tìm thấy đơn thuê', 404));
  }

  const isRenter = booking.renterId.toString() === req.user.id;
  const isOwner = booking.ownerId.toString() === req.user.id;
  if (!isRenter && !isOwner) {
    return next(new AppError('Bạn không thuộc đơn thuê này nên không thể báo cáo', 403));
  }

  if (!REPORTABLE_BOOKING_STATUSES.includes(booking.status)) {
    return next(
      new AppError(`Không thể mở tranh chấp cho đơn đang ở trạng thái ${booking.status}`, 400)
    );
  }

  const existingOpenReport = await Report.findOne({
    bookingId: booking._id,
    reporterId: req.user.id,
    status: 'open',
  });
  if (existingOpenReport) {
    return next(new AppError('Bạn đã gửi báo cáo đang chờ xử lý cho đơn thuê này', 409));
  }

  const reportedUserId = isRenter ? booking.ownerId : booking.renterId;
  const evidence = (req.files || []).map((file) => `/uploads/${file.filename}`);

  const report = await Report.create({
    bookingId: booking._id,
    reporterId: req.user.id,
    reportedUserId,
    reasonType,
    reason,
    evidence,
    status: 'open',
  });

  if (booking.status !== 'DISPUTED') {
    booking.status = 'DISPUTED';
    await booking.save();
  }

  return res.status(201).json({
    success: true,
    message: 'Đã gửi báo cáo tranh chấp tới quản trị viên để xử lý',
    data: { report },
  });
});

/**
 * Lấy danh sách báo cáo tranh chấp liên quan đến người dùng hiện tại.
 */
export const getMyReports = asyncHandler(async (req, res) => {
  const reports = await Report.find({
    $or: [{ reporterId: req.user.id }, { reportedUserId: req.user.id }],
  })
    .populate({
      path: 'bookingId',
      select: 'itemId startDate endDate totalAmount depositAmount status',
      populate: { path: 'itemId', select: 'title images' },
    })
    .populate('reporterId', 'name avatar')
    .populate('reportedUserId', 'name avatar')
    .sort({ createdAt: -1 })
    .lean();

  return res.status(200).json({
    success: true,
    message: 'Lấy danh sách báo cáo tranh chấp thành công',
    data: { reports },
  });
});
