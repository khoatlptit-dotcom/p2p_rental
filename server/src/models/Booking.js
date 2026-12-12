import mongoose from 'mongoose';

export const BOOKING_STATUSES = [
  'PENDING',
  'APPROVED',
  'HANDED_OVER',
  'RETURNED',
  'COMPLETED',
  'REJECTED',
  'CANCELLED',
  'DISPUTED',
];

const bookingSchema = new mongoose.Schema(
  {
    itemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Item',
      required: [true, 'Thiếu thông tin món đồ'],
      index: true,
    },
    renterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Thiếu thông tin người thuê'],
      index: true,
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Thiếu thông tin chủ đồ'],
      index: true,
    },
    startDate: {
      type: Date,
      required: [true, 'Vui lòng chọn ngày bắt đầu'],
      index: true,
    },
    endDate: {
      type: Date,
      required: [true, 'Vui lòng chọn ngày kết thúc'],
    },
    rentalDays: {
      type: Number,
      required: true,
      min: [1, 'Thời gian thuê tối thiểu 1 ngày'],
    },
    pricePerDaySnapshot: {
      type: Number,
      required: true,
      min: 0,
    },
    rentalFee: {
      type: Number,
      required: true,
      min: 0,
    },
    depositAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    platformFee: {
      type: Number,
      required: true,
      min: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    depositPaid: {
      type: Boolean,
      default: false,
    },
    depositPaidAt: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: {
        values: BOOKING_STATUSES,
        message: 'Trạng thái đơn thuê không hợp lệ',
      },
      default: 'PENDING',
      index: true,
    },
    note: {
      type: String,
      trim: true,
      maxlength: [500, 'Ghi chú tối đa 500 ký tự'],
      default: '',
    },
    cancelReason: {
      type: String,
      trim: true,
      maxlength: [500, 'Lý do hủy/từ chối tối đa 500 ký tự'],
      default: '',
    },
    handoverImages: {
      type: [String],
      default: [],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length <= 6,
        message: 'Tối đa 6 ảnh bàn giao',
      },
    },
    returnImages: {
      type: [String],
      default: [],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length <= 6,
        message: 'Tối đa 6 ảnh trả đồ',
      },
    },
    ownerConfirmedHandover: {
      type: Boolean,
      default: false,
    },
    renterConfirmedHandover: {
      type: Boolean,
      default: false,
    },
    ownerConfirmedReturn: {
      type: Boolean,
      default: false,
    },
    renterConfirmedReturn: {
      type: Boolean,
      default: false,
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

// Index phục vụ kiểm tra trùng lịch theo món đồ & khoảng ngày
bookingSchema.index({ itemId: 1, startDate: 1, endDate: 1 });
bookingSchema.index({ renterId: 1, status: 1 });
bookingSchema.index({ ownerId: 1, status: 1 });
bookingSchema.index({ status: 1, createdAt: -1 });

const Booking = mongoose.model('Booking', bookingSchema);

export default Booking;
