import { validationResult } from 'express-validator';
import AppError from '../utils/AppError.js';

/**
 * Middleware gom kết quả kiểm tra từ express-validator.
 * Nếu có lỗi, trả về 400 Bad Request kèm danh sách lỗi theo từng trường.
 */
export const validateRequest = (req, _res, next) => {
  const result = validationResult(req);

  if (!result.isEmpty()) {
    const errors = result.array().map((err) => ({
      field: err.path || err.param,
      message: err.msg,
    }));
    return next(new AppError(errors[0]?.message || 'Dữ liệu đầu vào không hợp lệ', 400, errors));
  }

  return next();
};
