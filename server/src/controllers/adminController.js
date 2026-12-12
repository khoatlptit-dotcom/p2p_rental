import { Booking, Item, Report, User } from '../models/index.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Thống kê Dashboard Admin bằng MongoDB Aggregation Pipeline:
 * - Doanh thu hoa hồng 10% & số booking theo tháng
 * - Top 5 món đồ được thuê nhiều nhất
 * - Top 5 chủ đồ uy tín nhất
 */
export const getDashboardStats = asyncHandler(async (_req, res) => {
  const [
    monthlyRevenueRaw,
    topItems,
    topOwners,
    summaryAgg,
    pendingItemsCount,
    openReportsCount,
    totalUsersCount,
    totalApprovedItemsCount,
  ] = await Promise.all([
    // Pipeline 1: Doanh thu hoa hồng nền tảng và số booking hoàn tất theo từng tháng
    Booking.aggregate([
      { $match: { status: 'COMPLETED' } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          platformRevenue: { $sum: '$platformFee' },
          rentalVolume: { $sum: '$rentalFee' },
          bookingCount: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]),

    // Pipeline 2: Top 5 món đồ có lượt thuê COMPLETED cao nhất
    Booking.aggregate([
      { $match: { status: 'COMPLETED' } },
      {
        $group: {
          _id: '$itemId',
          bookingCount: { $sum: 1 },
          totalRentalVolume: { $sum: '$rentalFee' },
          platformRevenue: { $sum: '$platformFee' },
        },
      },
      { $sort: { bookingCount: -1, totalRentalVolume: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: 'items',
          localField: '_id',
          foreignField: '_id',
          as: 'item',
        },
      },
      { $unwind: '$item' },
      {
        $project: {
          _id: 0,
          itemId: '$_id',
          title: '$item.title',
          category: '$item.category',
          pricePerDay: '$item.pricePerDay',
          images: '$item.images',
          ratingAvg: '$item.ratingAvg',
          bookingCount: 1,
          totalRentalVolume: 1,
          platformRevenue: 1,
        },
      },
    ]),

    // Pipeline 3: Top 5 người cho thuê uy tín dựa trên điểm đánh giá trung bình
    User.aggregate([
      { $match: { role: 'user', ratingCount: { $gt: 0 } } },
      { $sort: { ratingAvg: -1, ratingCount: -1 } },
      { $limit: 5 },
      {
        $project: {
          name: 1,
          avatar: 1,
          address: 1,
          ratingAvg: 1,
          ratingCount: 1,
        },
      },
    ]),

    // Pipeline 4: Tổng hợp doanh thu & tổng đơn hoàn tất
    Booking.aggregate([
      { $match: { status: 'COMPLETED' } },
      {
        $group: {
          _id: null,
          totalPlatformRevenue: { $sum: '$platformFee' },
          totalRentalVolume: { $sum: '$rentalFee' },
          totalCompletedBookings: { $sum: 1 },
        },
      },
    ]),

    Item.countDocuments({ status: 'pending' }),
    Report.countDocuments({ status: 'open' }),
    User.countDocuments({ role: 'user' }),
    Item.countDocuments({ status: 'approved' }),
  ]);

  const monthlyRevenue = monthlyRevenueRaw.map((entry) => ({
    year: entry._id.year,
    month: entry._id.month,
    label: `${String(entry._id.month).padStart(2, '0')}/${entry._id.year}`,
    platformRevenue: entry.platformRevenue,
    rentalVolume: entry.rentalVolume,
    bookingCount: entry.bookingCount,
  }));

  const summaryStats = summaryAgg[0] || {
    totalPlatformRevenue: 0,
    totalRentalVolume: 0,
    totalCompletedBookings: 0,
  };

  return res.status(200).json({
    success: true,
    message: 'Lấy thống kê dashboard thành công',
    data: {
      summary: {
        totalPlatformRevenue: summaryStats.totalPlatformRevenue,
        totalRentalVolume: summaryStats.totalRentalVolume,
        totalCompletedBookings: summaryStats.totalCompletedBookings,
        pendingItemsCount,
        openReportsCount,
        totalUsersCount,
        totalApprovedItemsCount,
      },
      monthlyRevenue,
      topItems,
      topOwners,
    },
  });
});

/**
 * Danh sách món đồ cho Admin kiểm duyệt.
 */
export const getAdminItems = asyncHandler(async (req, res) => {
  const { status = '', q = '', page = 1, limit = 15 } = req.query;
  const filter = {};

  if (status) {
    filter.status = String(status);
  }
  if (q && String(q).trim()) {
    filter.title = { $regex: escapeRegex(String(q).trim()), $options: 'i' };
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 15));
  const skip = (pageNum - 1) * limitNum;

  const [items, total] = await Promise.all([
    Item.find(filter)
      .populate('ownerId', 'name email avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Item.countDocuments(filter),
  ]);

  return res.status(200).json({
    success: true,
    message: 'Lấy danh sách kiểm duyệt món đồ thành công',
    data: {
      items,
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
 * Admin duyệt hoặc từ chối món mới đăng (pending -> approved / rejected).
 */
export const reviewItem = asyncHandler(async (req, res, next) => {
  const { decision, adminNote } = req.body;
  const item = await Item.findById(req.params.id);

  if (!item) {
    return next(new AppError('Không tìm thấy món đồ', 404));
  }

  item.status = decision;
  item.adminNote = adminNote || '';
  await item.save();

  return res.status(200).json({
    success: true,
    message: decision === 'approved' ? 'Đã duyệt món đồ lên sàn' : 'Đã từ chối món đồ',
    data: { item },
  });
});

/**
 * Danh sách báo cáo tranh chấp cho Admin xử lý.
 */
export const getAdminReports = asyncHandler(async (req, res) => {
  const { status = '', page = 1, limit = 15 } = req.query;
  const filter = {};

  if (status) {
    filter.status = String(status);
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 15));
  const skip = (pageNum - 1) * limitNum;

  const [reports, total] = await Promise.all([
    Report.find(filter)
      .populate({
        path: 'bookingId',
        select: 'itemId startDate endDate totalAmount depositAmount status',
        populate: { path: 'itemId', select: 'title images' },
      })
      .populate('reporterId', 'name email avatar')
      .populate('reportedUserId', 'name email avatar isLocked')
      .populate('resolvedBy', 'name')
      .sort({ status: 1, createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Report.countDocuments(filter),
  ]);

  return res.status(200).json({
    success: true,
    message: 'Lấy danh sách tranh chấp thành công',
    data: {
      reports,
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
 * Admin xử lý tranh chấp: hoàn cọc / phạt cọc / khóa tài khoản vi phạm.
 */
export const resolveReport = asyncHandler(async (req, res, next) => {
  const { resolutionAction, adminNote } = req.body;
  const report = await Report.findById(req.params.id);

  if (!report) {
    return next(new AppError('Không tìm thấy báo cáo tranh chấp', 404));
  }

  if (report.status === 'resolved') {
    return next(new AppError('Báo cáo tranh chấp này đã được xử lý trước đó', 400));
  }

  report.status = 'resolved';
  report.resolutionAction = resolutionAction;
  report.adminNote = adminNote;
  report.resolvedBy = req.user.id;
  report.resolvedAt = new Date();
  await report.save();

  const booking = await Booking.findById(report.bookingId);
  if (booking && booking.status === 'DISPUTED') {
    booking.status = resolutionAction === 'forfeit_deposit' ? 'COMPLETED' : 'CANCELLED';
    await booking.save();
  }

  if (resolutionAction === 'lock_user') {
    await User.findByIdAndUpdate(report.reportedUserId, {
      isLocked: true,
      refreshToken: null,
    });
  }

  return res.status(200).json({
    success: true,
    message: 'Đã xử lý tranh chấp thành công',
    data: { report },
  });
});

/**
 * Admin lấy danh sách thành viên.
 */
export const getAdminUsers = asyncHandler(async (req, res) => {
  const { q = '', page = 1, limit = 15 } = req.query;
  const filter = {};

  if (q && String(q).trim()) {
    const safePattern = escapeRegex(String(q).trim());
    filter.$or = [
      { name: { $regex: safePattern, $options: 'i' } },
      { email: { $regex: safePattern, $options: 'i' } },
    ];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 15));
  const skip = (pageNum - 1) * limitNum;

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum).lean(),
    User.countDocuments(filter),
  ]);

  return res.status(200).json({
    success: true,
    message: 'Lấy danh sách thành viên thành công',
    data: {
      users,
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
 * Admin khóa hoặc mở khóa tài khoản thành viên.
 */
export const toggleUserLock = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  if (id === req.user.id) {
    return next(new AppError('Không thể tự khóa tài khoản của chính mình', 400));
  }

  const user = await User.findById(id);
  if (!user) {
    return next(new AppError('Không tìm thấy người dùng', 404));
  }

  if (user.role === 'admin') {
    return next(new AppError('Không thể khóa tài khoản quản trị viên khác', 403));
  }

  user.isLocked = req.body.isLocked !== undefined ? Boolean(req.body.isLocked) : !user.isLocked;
  if (user.isLocked) {
    user.refreshToken = null;
  }
  await user.save();

  return res.status(200).json({
    success: true,
    message: user.isLocked ? 'Đã khóa tài khoản thành viên' : 'Đã mở khóa tài khoản thành viên',
    data: { user },
  });
});
