import { body, param } from 'express-validator';

export const createReviewValidator = [
  body('bookingId')
    .notEmpty()
    .withMessage('Thiếu mã đơn thuê')
    .isMongoId()
    .withMessage('Mã đơn thuê không hợp lệ'),
  body('rating')
    .notEmpty()
    .withMessage('Vui lòng chọn số sao')
    .isInt({ min: 1, max: 5 })
    .withMessage('Số sao phải là số nguyên từ 1 đến 5'),
  body('comment')
    .trim()
    .notEmpty()
    .withMessage('Vui lòng nhập nội dung nhận xét')
    .isLength({ min: 5, max: 1000 })
    .withMessage('Nhận xét phải từ 5 đến 1000 ký tự'),
];

export const reviewItemParamValidator = [
  param('itemId').isMongoId().withMessage('ID món đồ không hợp lệ'),
];

export const reviewUserParamValidator = [
  param('userId').isMongoId().withMessage('ID người dùng không hợp lệ'),
];
