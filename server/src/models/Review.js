import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: [true, 'Thiếu thông tin đơn thuê'],
    },
    itemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Item',
      required: [true, 'Thiếu thông tin món đồ'],
      index: true,
    },
    reviewerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Thiếu thông tin người đánh giá'],
    },
    revieweeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Thiếu thông tin người được đánh giá'],
      index: true,
    },
    roleOfReviewer: {
      type: String,
      enum: ['renter', 'owner'],
      required: true,
    },
    rating: {
      type: Number,
      required: [true, 'Vui lòng chọn số sao đánh giá'],
      min: [1, 'Đánh giá tối thiểu 1 sao'],
      max: [5, 'Đánh giá tối đa 5 sao'],
    },
    comment: {
      type: String,
      required: [true, 'Vui lòng nhập nhận xét'],
      trim: true,
      minlength: [5, 'Nhận xét tối thiểu 5 ký tự'],
      maxlength: [1000, 'Nhận xét tối đa 1000 ký tự'],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Chặn trùng đánh giá ở tầng DB: mỗi người chỉ được đánh giá 1 lần trên mỗi booking
reviewSchema.index({ bookingId: 1, reviewerId: 1 }, { unique: true });
reviewSchema.index({ itemId: 1, createdAt: -1 });

const Review = mongoose.model('Review', reviewSchema);

export default Review;
