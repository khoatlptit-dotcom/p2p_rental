import { body, param } from 'express-validator';

export const registerValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Vui lòng nhập họ tên')
    .isLength({ min: 2, max: 80 })
    .withMessage('Họ tên phải từ 2 đến 80 ký tự'),
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Vui lòng nhập email')
    .isEmail()
    .withMessage('Email không đúng định dạng')
    .normalizeEmail(),
  body('password')
    .notEmpty()
    .withMessage('Vui lòng nhập mật khẩu')
    .isLength({ min: 6, max: 100 })
    .withMessage('Mật khẩu phải có ít nhất 6 ký tự'),
  body('phone')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 20 })
    .withMessage('Số điện thoại tối đa 20 ký tự'),
  body('address')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 200 })
    .withMessage('Địa chỉ tối đa 200 ký tự'),
];

export const loginValidator = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Vui lòng nhập email')
    .isEmail()
    .withMessage('Email không hợp lệ')
    .normalizeEmail(),
  body('password').notEmpty().withMessage('Vui lòng nhập mật khẩu'),
];

export const refreshTokenValidator = [
  body('refreshToken').trim().notEmpty().withMessage('Thiếu refresh token'),
];

export const updateProfileValidator = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage('Họ tên phải từ 2 đến 80 ký tự'),
  body('phone')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 20 })
    .withMessage('Số điện thoại tối đa 20 ký tự'),
  body('address')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 200 })
    .withMessage('Địa chỉ tối đa 200 ký tự'),
  body('bio')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Giới thiệu tối đa 500 ký tự'),
];

export const userIdParamValidator = [
  param('id').isMongoId().withMessage('ID người dùng không hợp lệ'),
];
