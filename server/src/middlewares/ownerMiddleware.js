import mongoose from 'mongoose';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';

/**
 * Middleware kiểm tra quyền sở hữu tài nguyên (Ownership Check).
 * Đảm bảo chỉ chủ sở hữu (ownerField === req.user.id) mới được sửa/xóa tài nguyên.
 */
export const checkOwnership = (Model, ownerField = 'ownerId', paramName = 'id') =>
  asyncHandler(async (req, _res, next) => {
    const resourceId = req.params[paramName];

    if (!mongoose.Types.ObjectId.isValid(resourceId)) {
      return next(new AppError('ID tài nguyên không hợp lệ', 400));
    }

    const resource = await Model.findById(resourceId);
    if (!resource) {
      return next(new AppError('Không tìm thấy tài nguyên yêu cầu', 404));
    }

    const ownerValue = resource[ownerField];
    if (!ownerValue || ownerValue.toString() !== req.user.id) {
      return next(new AppError('Bạn không có quyền truy cập hoặc chỉnh sửa tài nguyên này', 403));
    }

    req.resource = resource;
    return next();
  });
