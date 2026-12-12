import AppError from '../utils/AppError.js';

/**
 * Middleware phân quyền theo vai trò (Role-Based Access Control).
 * Ví dụ: authorizeRoles('admin')
 */
export const authorizeRoles = (...allowedRoles) => (req, _res, next) => {
  if (!req.user) {
    return next(new AppError('Vui lòng đăng nhập để tiếp tục', 401));
  }

  if (!allowedRoles.includes(req.user.role)) {
    return next(new AppError('Bạn không có quyền thực hiện thao tác này', 403));
  }

  return next();
};
