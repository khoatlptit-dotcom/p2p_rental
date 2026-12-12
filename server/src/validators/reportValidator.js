import { body } from 'express-validator';
import { REPORT_REASON_TYPES } from '../models/Report.js';

export const createReportValidator = [
  body('bookingId')
    .notEmpty()
    .withMessage('Thiếu mã đơn thuê')
    .isMongoId()
    .withMessage('Mã đơn thuê không hợp lệ'),
  body('reasonType')
    .notEmpty()
    .withMessage('Vui lòng chọn loại sự cố')
    .isIn(REPORT_REASON_TYPES)
    .withMessage('Loại sự cố không hợp lệ'),
  body('reason')
    .trim()
    .notEmpty()
    .withMessage('Vui lòng mô tả chi tiết tranh chấp')
    .isLength({ min: 10, max: 1500 })
    .withMessage('Mô tả tranh chấp phải từ 10 đến 1500 ký tự'),
];
