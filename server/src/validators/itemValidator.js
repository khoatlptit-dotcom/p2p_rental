import { body, param, query } from 'express-validator';
import { ITEM_CATEGORIES } from '../models/Item.js';

export const listItemsValidator = [
  query('page').optional().isInt({ min: 1 }).withMessage('Trang phải là số nguyên >= 1'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Giới hạn mỗi trang từ 1 đến 50'),
  query('category')
    .optional({ values: 'falsy' })
    .isIn(ITEM_CATEGORIES)
    .withMessage('Danh mục lọc không hợp lệ'),
  query('minPrice').optional({ values: 'falsy' }).isFloat({ min: 0 }).withMessage('Giá tối thiểu không hợp lệ'),
  query('maxPrice').optional({ values: 'falsy' }).isFloat({ min: 0 }).withMessage('Giá tối đa không hợp lệ'),
  query('startDate').optional({ values: 'falsy' }).isISO8601().withMessage('Ngày bắt đầu không hợp lệ'),
  query('endDate').optional({ values: 'falsy' }).isISO8601().withMessage('Ngày kết thúc không hợp lệ'),
];

export const createItemValidator = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Vui lòng nhập tên món đồ')
    .isLength({ min: 5, max: 150 })
    .withMessage('Tên món đồ phải từ 5 đến 150 ký tự'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Vui lòng nhập mô tả')
    .isLength({ min: 20, max: 3000 })
    .withMessage('Mô tả phải từ 20 đến 3000 ký tự'),
  body('category')
    .notEmpty()
    .withMessage('Vui lòng chọn danh mục')
    .isIn(ITEM_CATEGORIES)
    .withMessage('Danh mục không hợp lệ'),
  body('pricePerDay')
    .notEmpty()
    .withMessage('Vui lòng nhập giá thuê theo ngày')
    .isFloat({ min: 10000 })
    .withMessage('Giá thuê tối thiểu 10.000đ/ngày'),
  body('depositAmount')
    .notEmpty()
    .withMessage('Vui lòng nhập tiền cọc')
    .isFloat({ min: 0 })
    .withMessage('Tiền cọc không được âm'),
  body('location')
    .trim()
    .notEmpty()
    .withMessage('Vui lòng nhập địa điểm giao nhận')
    .isLength({ max: 120 })
    .withMessage('Địa điểm tối đa 120 ký tự'),
  body('status')
    .optional()
    .isIn(['draft', 'pending'])
    .withMessage('Trạng thái khởi tạo chỉ chấp nhận draft hoặc pending'),
];

export const updateItemValidator = [
  param('id').isMongoId().withMessage('ID món đồ không hợp lệ'),
  body('title')
    .optional()
    .trim()
    .isLength({ min: 5, max: 150 })
    .withMessage('Tên món đồ phải từ 5 đến 150 ký tự'),
  body('description')
    .optional()
    .trim()
    .isLength({ min: 20, max: 3000 })
    .withMessage('Mô tả phải từ 20 đến 3000 ký tự'),
  body('category')
    .optional()
    .isIn(ITEM_CATEGORIES)
    .withMessage('Danh mục không hợp lệ'),
  body('pricePerDay')
    .optional()
    .isFloat({ min: 10000 })
    .withMessage('Giá thuê tối thiểu 10.000đ/ngày'),
  body('depositAmount')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Tiền cọc không được âm'),
  body('location')
    .optional()
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Địa điểm tối đa 120 ký tự'),
];

export const updateItemStatusValidator = [
  param('id').isMongoId().withMessage('ID món đồ không hợp lệ'),
  body('status')
    .notEmpty()
    .withMessage('Vui lòng chọn trạng thái mới')
    .isIn(['draft', 'pending', 'hidden'])
    .withMessage('Chủ đồ chỉ được chuyển sang trạng thái draft, pending hoặc hidden'),
];

export const itemIdParamValidator = [
  param('id').isMongoId().withMessage('ID món đồ không hợp lệ'),
];
