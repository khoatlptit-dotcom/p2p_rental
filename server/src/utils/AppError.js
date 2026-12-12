/**
 * Lớp lỗi nghiệp vụ chuẩn hóa để middleware errorHandler trả về mã HTTP chính xác.
 */
class AppError extends Error {
  constructor(message, statusCode = 500, errors = null) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

export default AppError;
