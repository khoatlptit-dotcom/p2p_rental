import { Booking, Item, Review } from '../models/index.js';
import { getBlockedRangesForItem, normalizeDateUTC } from '../services/bookingService.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Lấy danh sách món đang cho thuê (public), hỗ trợ tìm kiếm, lọc và phân trang server-side.
 */
export const getItems = asyncHandler(async (req, res, next) => {
  const {
    q = '',
    category = '',
    location = '',
    minPrice,
    maxPrice,
    startDate,
    endDate,
    sort = 'newest',
    page = 1,
    limit = 12,
  } = req.query;

  const filter = { status: 'approved' };

  if (q && String(q).trim()) {
    const safePattern = escapeRegex(String(q).trim());
    filter.$or = [
      { title: { $regex: safePattern, $options: 'i' } },
      { description: { $regex: safePattern, $options: 'i' } },
    ];
  }

  if (category) {
    filter.category = String(category);
  }

  if (location && String(location).trim()) {
    filter.location = { $regex: escapeRegex(String(location).trim()), $options: 'i' };
  }

  if (minPrice !== undefined && minPrice !== '') {
    filter.pricePerDay = { ...(filter.pricePerDay || {}), $gte: Number(minPrice) };
  }

  if (maxPrice !== undefined && maxPrice !== '') {
    filter.pricePerDay = { ...(filter.pricePerDay || {}), $lte: Number(maxPrice) };
  }

  // Lọc các món còn trống lịch trong khoảng startDate - endDate
  if (startDate && endDate) {
    const start = normalizeDateUTC(startDate);
    const end = normalizeDateUTC(endDate);
    if (!start || !end || end < start) {
      return next(new AppError('Khoảng ngày lọc không hợp lệ', 400));
    }

    const busyItemIds = await Booking.distinct('itemId', {
      status: { $in: ['APPROVED', 'HANDED_OVER'] },
      startDate: { $lte: end },
      endDate: { $gte: start },
    });

    if (busyItemIds.length > 0) {
      filter._id = { $nin: busyItemIds };
    }
  }

  const sortMap = {
    newest: { createdAt: -1 },
    price_asc: { pricePerDay: 1 },
    price_desc: { pricePerDay: -1 },
    rating: { ratingAvg: -1, ratingCount: -1 },
    popular: { rentCount: -1, createdAt: -1 },
  };
  const sortOption = sortMap[sort] || sortMap.newest;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [items, total] = await Promise.all([
    Item.find(filter)
      .populate('ownerId', 'name avatar ratingAvg ratingCount address')
      .sort(sortOption)
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Item.countDocuments(filter),
  ]);

  return res.status(200).json({
    success: true,
    message: 'Lấy danh sách món đồ thành công',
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
 * Lấy danh sách món của chính người dùng đang đăng nhập.
 */
export const getMyItems = asyncHandler(async (req, res) => {
  const { status = '', page = 1, limit = 20 } = req.query;
  const filter = { ownerId: req.user.id };

  if (status) {
    filter.status = String(status);
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [items, total] = await Promise.all([
    Item.find(filter).sort({ updatedAt: -1 }).skip(skip).limit(limitNum).lean(),
    Item.countDocuments(filter),
  ]);

  return res.status(200).json({
    success: true,
    message: 'Lấy danh sách món của bạn thành công',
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
 * Chi tiết món đồ kèm lịch bận và đánh giá gần đây.
 */
export const getItemById = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const item = await Item.findById(id).populate(
    'ownerId',
    'name avatar address bio ratingAvg ratingCount createdAt'
  );

  if (!item) {
    return next(new AppError('Không tìm thấy món đồ', 404));
  }

  const [blockedRanges, reviews] = await Promise.all([
    getBlockedRangesForItem(item._id),
    Review.find({ itemId: item._id, roleOfReviewer: 'renter' })
      .populate('reviewerId', 'name avatar')
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
  ]);

  return res.status(200).json({
    success: true,
    message: 'Lấy chi tiết món đồ thành công',
    data: {
      item,
      blockedRanges,
      reviews,
    },
  });
});

/**
 * Tạo món đồ mới (tối đa 6 ảnh qua Multer).
 */
export const createItem = asyncHandler(async (req, res) => {
  const { title, description, category, pricePerDay, depositAmount, location, status } = req.body;
  const uploadedImages = (req.files || []).map((file) => `/uploads/${file.filename}`);

  const item = await Item.create({
    ownerId: req.user.id,
    title,
    description,
    category,
    pricePerDay: Number(pricePerDay),
    depositAmount: Number(depositAmount),
    location,
    images: uploadedImages,
    status: status === 'draft' ? 'draft' : 'pending',
  });

  return res.status(201).json({
    success: true,
    message:
      item.status === 'draft'
        ? 'Đã lưu nháp món đồ'
        : 'Đã đăng món đồ và gửi quản trị viên duyệt',
    data: { item },
  });
});

/**
 * Cập nhật món đồ của chính chủ sở hữu (req.resource đã được gắn bởi ownerMiddleware).
 */
export const updateItem = asyncHandler(async (req, res, next) => {
  const item = req.resource;
  const { title, description, category, pricePerDay, depositAmount, location, existingImages } =
    req.body;

  let keptImages = item.images;
  if (existingImages !== undefined) {
    try {
      keptImages = Array.isArray(existingImages) ? existingImages : JSON.parse(existingImages);
    } catch {
      return next(new AppError('Danh sách ảnh giữ lại không hợp lệ', 400));
    }
  }

  const newUploadedImages = (req.files || []).map((file) => `/uploads/${file.filename}`);
  const mergedImages = [...keptImages, ...newUploadedImages];

  if (mergedImages.length > 6) {
    return next(new AppError('Mỗi món đồ chỉ được lưu tối đa 6 ảnh', 400));
  }

  if (title !== undefined) item.title = title;
  if (description !== undefined) item.description = description;
  if (category !== undefined) item.category = category;
  if (pricePerDay !== undefined) item.pricePerDay = Number(pricePerDay);
  if (depositAmount !== undefined) item.depositAmount = Number(depositAmount);
  if (location !== undefined) item.location = location;
  item.images = mergedImages;

  // Nếu món đang bị từ chối và chủ đồ chỉnh sửa lại -> chuyển về chờ duyệt
  if (item.status === 'rejected') {
    item.status = 'pending';
    item.adminNote = '';
  }

  await item.save();

  return res.status(200).json({
    success: true,
    message: 'Cập nhật món đồ thành công',
    data: { item },
  });
});

/**
 * Chủ đồ đổi trạng thái hiển thị của món (draft / pending / hidden).
 */
export const updateItemStatus = asyncHandler(async (req, res, next) => {
  const item = req.resource;
  const { status } = req.body;

  if (item.status === 'rejected' && status === 'hidden') {
    return next(new AppError('Món đồ đang bị từ chối, hãy chỉnh sửa và gửi duyệt lại', 400));
  }

  item.status = status;
  if (status === 'pending') {
    item.adminNote = '';
  }
  await item.save();

  return res.status(200).json({
    success: true,
    message: 'Đã cập nhật trạng thái món đồ',
    data: { item },
  });
});

/**
 * Xóa món đồ (chặn nếu đang có đơn thuê APPROVED hoặc HANDED_OVER).
 */
export const deleteItem = asyncHandler(async (req, res, next) => {
  const item = req.resource;

  const activeBookingCount = await Booking.countDocuments({
    itemId: item._id,
    status: { $in: ['APPROVED', 'HANDED_OVER', 'DISPUTED'] },
  });

  if (activeBookingCount > 0) {
    return next(
      new AppError('Không thể xóa món đồ đang có lịch thuê đã duyệt hoặc đang bàn giao', 409)
    );
  }

  await item.deleteOne();

  return res.status(200).json({
    success: true,
    message: 'Đã xóa món đồ thành công',
    data: null,
  });
});
