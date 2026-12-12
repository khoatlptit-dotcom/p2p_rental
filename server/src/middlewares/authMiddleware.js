import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { verifyAccessToken } from '../utils/jwtHelper.js';

/**
 * Middleware xác thực JWT Bearer Token.
 * Gắn thông tin người dùng hiện tại vào req.user nếu hợp lệ.
 */
export const protect = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('Vui lòng đăng nhập để tiếp tục', 401));
  }

  const token = authHeader.split(' ')[1];
  if (!token) {
    return next(new AppError('Token xác thực không hợp lệ', 401));
  }

  const decoded = verifyAccessToken(token);
  const user = await User.findById(decoded.id);

  if (!user) {
    return next(new AppError('Tài khoản không còn tồn tại', 401));
  }

  if (user.isLocked) {
    return next(new AppError('Tài khoản của bạn đã bị khóa bởi quản trị viên', 403));
  }

  req.user = {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
  };

  return next();
});
