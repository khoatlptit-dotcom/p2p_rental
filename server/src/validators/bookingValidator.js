import { body, param, query } from 'express-validator';
import { BOOKING_STATUSES } from '../models/Booking.js';

export const createBookingValidator = [
  body('itemId')
    .notEmpty()
    .withMessage('Thiếu mã món đồ')
    .isMongoId()
    .withMessage('Mã món đồ không hợp lệ'),
  body('startDate')
    .notEmpty()
    .withMessage('Vui lòng chọn ngày bắt đầu')
    .isISO8601()
    .withMessage('Ngày bắt đầu không hợp lệ'),
  body('endDate')
    .notEmpty()
    .withMessage('Vui lòng chọn ngày kết thúc')
    .isISO8601()
    .withMessage('Ngày kết thúc không hợp lệ'),
  body('note')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Ghi chú tối đa 500 ký tự'),
];

export const listBookingsValidator = [
  query('type')
    .optional()
    .isIn(['renter', 'owner', 'all'])
    .withMessage('Loại danh sách không hợp lệ'),
  query('status')
    .optional({ values: 'falsy' })
    .isIn(BOOKING_STATUSES)
    .withMessage('Trạng thái lọc không hợp lệ'),
  query('page').optional().isInt({ min: 1 }).withMessage('Trang không hợp lệ'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Giới hạn trang không hợp lệ'),
];

export const bookingIdParamValidator = [
  param('id').isMongoId().withMessage('ID đơn thuê không hợp lệ'),
];

export const rejectOrCancelValidator = [
  param('id').isMongoId().withMessage('ID đơn thuê không hợp lệ'),
  body('reason')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Lý do tối đa 500 ký tự'),
];
