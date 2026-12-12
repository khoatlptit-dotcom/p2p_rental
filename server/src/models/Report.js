import mongoose from 'mongoose';

export const REPORT_REASON_TYPES = [
  'damage',
  'not_returned',
  'wrong_description',
  'late_return',
  'other',
];

export const REPORT_RESOLUTION_ACTIONS = [
  'none',
  'refund_deposit',
  'forfeit_deposit',
  'lock_user',
];

const reportSchema = new mongoose.Schema(
  {
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: [true, 'Thiếu thông tin đơn thuê'],
      index: true,
    },
    reporterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Thiếu thông tin người báo cáo'],
    },
    reportedUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Thiếu thông tin người bị báo cáo'],
    },
    reasonType: {
      type: String,
      enum: {
        values: REPORT_REASON_TYPES,
        message: 'Loại sự cố không hợp lệ',
      },
      required: [true, 'Vui lòng chọn loại sự cố'],
    },
    reason: {
      type: String,
      required: [true, 'Vui lòng mô tả chi tiết tranh chấp'],
      trim: true,
      minlength: [10, 'Mô tả tranh chấp tối thiểu 10 ký tự'],
      maxlength: [1500, 'Mô tả tranh chấp tối đa 1500 ký tự'],
    },
    evidence: {
      type: [String],
      default: [],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length <= 6,
        message: 'Tối đa 6 ảnh bằng chứng',
      },
    },
    status: {
      type: String,
      enum: ['open', 'resolved'],
      default: 'open',
      index: true,
    },
    resolutionAction: {
      type: String,
      enum: REPORT_RESOLUTION_ACTIONS,
      default: 'none',
    },
    adminNote: {
      type: String,
      trim: true,
      maxlength: [1000, 'Ghi chú xử lý tối đa 1000 ký tự'],
      default: '',
    },
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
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

reportSchema.index({ status: 1, createdAt: -1 });

const Report = mongoose.model('Report', reportSchema);

export default Report;
