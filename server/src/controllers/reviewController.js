import mongoose from 'mongoose';
import { Booking, Item, Review, User } from '../models/index.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';

/**
 * Tính lại điểm đánh giá trung bình cho User và Item sau khi có đánh giá mới.
 */
const recalculateRatings = async ({ revieweeId, itemId, shouldUpdateItem }) => {
  const [userStats] = await Review.aggregate([
    { $match: { revieweeId: new mongoose.Types.ObjectId(revieweeId) } },
    {
      $group: {
        _id: '$revieweeId',
        avg: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  if (userStats) {
    await User.findByIdAndUpdate(revieweeId, {
      ratingAvg: Math.round(userStats.avg * 10) / 10,
      ratingCount: userStats.count,
    });
  }

  if (shouldUpdateItem) {
    const [itemStats] = await Review.aggregate([
      {
        $match: {
          itemId: new mongoose.Types.ObjectId(itemId),
          roleOfReviewer: 'renter',
        },
      },
      {
        $group: {
          _id: '$itemId',
          avg: { $avg: '$rating' },
          count: { $sum: 1 },
        },
      },
    ]);

    if (itemStats) {
      await Item.findByIdAndUpdate(itemId, {
        ratingAvg: Math.round(itemStats.avg * 10) / 10,
        ratingCount: itemStats.count,
      });
    }
  }
};

/**
 * Tạo đánh giá 1-5 sao sau khi đơn thuê COMPLETED (chặn trùng đánh giá cho mỗi người/đơn).
 */
export const createReview = asyncHandler(async (req, res, next) => {
  const { bookingId, rating, comment } = req.body;

  const booking = await Booking.findById(bookingId);
  if (!booking) {
    return next(new AppError('Không tìm thấy đơn thuê', 404));
  }

  if (booking.status !== 'COMPLETED') {
    return next(new AppError('Chỉ có thể đánh giá sau khi đơn thuê đã hoàn tất (COMPLETED)', 400));
  }

  const isRenter = booking.renterId.toString() === req.user.id;
  const isOwner = booking.ownerId.toString() === req.user.id;
  if (!isRenter && !isOwner) {
    return next(new AppError('Bạn không có quyền đánh giá đơn thuê này', 403));
  }

  const existingReview = await Review.findOne({
    bookingId: booking._id,
    reviewerId: req.user.id,
  });
  if (existingReview) {
    return next(new AppError('Bạn đã đánh giá đơn thuê này rồi', 409));
  }

  const roleOfReviewer = isRenter ? 'renter' : 'owner';
  const revieweeId = isRenter ? booking.ownerId : booking.renterId;

  const review = await Review.create({
    bookingId: booking._id,
    itemId: booking.itemId,
    reviewerId: req.user.id,
    revieweeId,
    roleOfReviewer,
    rating: Number(rating),
    comment,
  });

  await recalculateRatings({
    revieweeId: revieweeId.toString(),
    itemId: booking.itemId.toString(),
    shouldUpdateItem: isRenter,
  });

  const populated = await Review.findById(review._id).populate('reviewerId', 'name avatar');

  return res.status(201).json({
    success: true,
    message: 'Cảm ơn bạn đã gửi đánh giá!',
    data: { review: populated },
  });
});

/**
 * Lấy danh sách đánh giá theo món đồ (public).
 */
export const getReviewsByItem = asyncHandler(async (req, res) => {
  const { itemId } = req.params;
  const pageNum = Math.max(1, Number(req.query.page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
  const skip = (pageNum - 1) * limitNum;

  const filter = { itemId, roleOfReviewer: 'renter' };

  const [reviews, total] = await Promise.all([
    Review.find(filter)
      .populate('reviewerId', 'name avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Review.countDocuments(filter),
  ]);

  return res.status(200).json({
    success: true,
    message: 'Lấy danh sách đánh giá món đồ thành công',
    data: {
      reviews,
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
 * Lấy danh sách đánh giá về một người dùng (public).
 */
export const getReviewsByUser = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const pageNum = Math.max(1, Number(req.query.page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
  const skip = (pageNum - 1) * limitNum;

  const filter = { revieweeId: userId };

  const [reviews, total] = await Promise.all([
    Review.find(filter)
      .populate('reviewerId', 'name avatar')
      .populate('itemId', 'title images')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Review.countDocuments(filter),
  ]);

  return res.status(200).json({
    success: true,
    message: 'Lấy danh sách đánh giá người dùng thành công',
    data: {
      reviews,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    },
  });
});
