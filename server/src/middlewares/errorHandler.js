import multer from 'multer';
import AppError from '../utils/AppError.js';

/**
 * Middleware xử lý route không tồn tại (404).
 */
export const notFoundHandler = (req, _res, next) => {
  next(new AppError(`Không tìm thấy đường dẫn API: ${req.originalUrl}`, 404));
};

/**
 * Middleware xử lý lỗi tập trung cho toàn bộ ứng dụng Express.
 */
export const errorHandler = (err, _req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Lỗi hệ thống nội bộ';
  let errors = err.errors || null;

  // Lỗi từ Multer khi upload ảnh
  if (err instanceof multer.MulterError) {
    statusCode = 400;
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'Mỗi ảnh tải lên không được vượt quá 3MB';
    } else if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
      message = 'Chỉ được tải lên tối đa 6 ảnh';
    } else {
      message = `Lỗi tải tệp lên: ${err.message}`;
    }
  }

  // Lỗi Mongoose validation
  if (err.name === 'ValidationError') {
    statusCode = 400;
    errors = Object.values(err.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }));
    message = errors[0]?.message || 'Dữ liệu đầu vào không hợp lệ';
  }

  // Lỗi ObjectId không hợp lệ
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Giá trị không hợp lệ cho trường ${err.path}`;
  }

  // Lỗi trùng khóa unique (ví dụ: email hoặc đánh giá trùng)
  if (err.code === 11000) {
    statusCode = 409;
    const duplicateFields = Object.keys(err.keyPattern || {});
    if (duplicateFields.includes('email')) {
      message = 'Email này đã được đăng ký';
    } else if (duplicateFields.includes('bookingId') && duplicateFields.includes('reviewerId')) {
      message = 'Bạn đã đánh giá đơn thuê này rồi';
    } else {
      message = 'Dữ liệu đã tồn tại trong hệ thống';
    }
  }

  // Lỗi JWT không hợp lệ hoặc hết hạn
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Token xác thực không hợp lệ';
  }

  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Phiên đăng nhập đã hết hạn, vui lòng làm mới hoặc đăng nhập lại';
  }

  if (statusCode >= 500) {
    console.error('[Server Error]', err);
  }

  const responsePayload = {
    success: false,
    message,
  };

  if (errors) {
    responsePayload.errors = errors;
  }

  res.status(statusCode).json(responsePayload);
};
