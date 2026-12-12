import mongoose from 'mongoose';

export const ITEM_CATEGORIES = [
  'camera',
  'camping',
  'music',
  'luggage',
  'electronics',
  'diy',
  'sports',
  'other',
];

export const ITEM_STATUSES = ['draft', 'pending', 'approved', 'hidden', 'rejected'];

const itemSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Thiếu thông tin chủ sở hữu'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Vui lòng nhập tên món đồ'],
      trim: true,
      minlength: [5, 'Tên món đồ tối thiểu 5 ký tự'],
      maxlength: [150, 'Tên món đồ tối đa 150 ký tự'],
    },
    description: {
      type: String,
      required: [true, 'Vui lòng nhập mô tả chi tiết'],
      trim: true,
      minlength: [20, 'Mô tả tối thiểu 20 ký tự'],
      maxlength: [3000, 'Mô tả tối đa 3000 ký tự'],
    },
    category: {
      type: String,
      required: [true, 'Vui lòng chọn danh mục'],
      enum: {
        values: ITEM_CATEGORIES,
        message: 'Danh mục không hợp lệ',
      },
      index: true,
    },
    pricePerDay: {
      type: Number,
      required: [true, 'Vui lòng nhập giá thuê theo ngày'],
      min: [10000, 'Giá thuê tối thiểu 10.000đ/ngày'],
    },
    depositAmount: {
      type: Number,
      required: [true, 'Vui lòng nhập tiền cọc'],
      min: [0, 'Tiền cọc không được âm'],
    },
    location: {
      type: String,
      required: [true, 'Vui lòng nhập địa điểm giao nhận'],
      trim: true,
      maxlength: [120, 'Địa điểm tối đa 120 ký tự'],
    },
    images: {
      type: [String],
      default: [],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length <= 6,
        message: 'Mỗi món đồ chỉ được tải lên tối đa 6 ảnh',
      },
    },
    status: {
      type: String,
      enum: {
        values: ITEM_STATUSES,
        message: 'Trạng thái món đồ không hợp lệ',
      },
      default: 'pending',
      index: true,
    },
    adminNote: {
      type: String,
      trim: true,
      maxlength: [500, 'Ghi chú tối đa 500 ký tự'],
      default: '',
    },
    ratingAvg: {
      type: Number,
      min: 0,
      max: 5,
      default: 0,
    },
    ratingCount: {
      type: Number,
      min: 0,
      default: 0,
    },
    rentCount: {
      type: Number,
      min: 0,
      default: 0,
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

// Index phục vụ tìm kiếm, lọc theo trạng thái, danh mục và khoảng giá
itemSchema.index({ status: 1, category: 1, pricePerDay: 1 });

const Item = mongoose.model('Item', itemSchema);

export default Item;
